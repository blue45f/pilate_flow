import type {
  ActiveMuscleZone3D,
  Universal3DPoseRig,
  Vec3,
} from '../../../data/universal3dExerciseRigs';

// Studio coordinates are metres, +Z up. The renderer solves towards wrists and ankles,
// not palms or toe tips. Forward vectors preserve hand and foot placement on props.
export type Pose = Omit<Universal3DPoseRig, 'rigId' | 'rigScope'>;
export type Track = (t: number) => Pose;
export type Focus = Pose['trajectoryFocus'];
export type Zones = readonly ActiveMuscleZone3D[];
export type Spine = Pick<Pose, 'pelvis' | 'spineMid' | 'chest' | 'antHint' | 'pelvisRight'>;
export type End = { readonly at: Vec3; readonly pole: Vec3; readonly forward?: Vec3 };
export type Pair = readonly [End, End];

export const blend = (a: number, b: number, t: number) => a + (b - a) * t;
export function ease(t: number, from = 0, to = 1): number {
  const p = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return p * p * (3 - 2 * p);
}

export const rad = (degrees: number) => (degrees * Math.PI) / 180;

// Use the same pivots as the articulated GLB parts. Contacts are expressed in
// world metres in the XZ plane; Y identifies the individual pedal or grip.
export function chairPedalPos(deg: number): readonly [number, number] {
  const a = rad(deg);
  return [
    -0.2 + Math.cos(a) * 0.54 - Math.sin(a) * 0.036,
    0.088 + Math.sin(a) * 0.54 + Math.cos(a) * 0.036,
  ];
}

export function cadillacPushThroughBarPos(
  deg: number,
  [pivotX, pivotZ]: readonly [number, number] = [0.62, 1.94],
): readonly [number, number] {
  const a = rad(deg);
  return [pivotX - Math.sin(a) * 0.66, pivotZ - Math.cos(a) * 0.66];
}

export const plus = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (p: Vec3, k: number): Vec3 => [p[0] * k, p[1] * k, p[2] * k];
export const mix = (a: Vec3, b: Vec3, t: number): Vec3 => plus(a, scale(minus(b, a), t));
export const unit = (p: Vec3): Vec3 => scale(p, 1 / Math.max(1e-9, Math.hypot(...p)));
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

// Intersect two circles in the sagittal plane. Fixed wrist / ankle contacts
// remain at the same point while the intermediate support travels on its arc.
export function sagittalHinge(
  from: Vec3,
  to: Vec3,
  first: number,
  second: number,
  bend: -1 | 1,
): Vec3 {
  const delta: Vec3 = [to[0] - from[0], 0, to[2] - from[2]];
  const d = Math.hypot(...delta);
  const axis = unit(delta);
  const along = (first * first + d * d - second * second) / (2 * d);
  const normal: Vec3 = [-axis[2], 0, axis[0]];
  return plus(
    plus(from, scale(axis, along)),
    scale(normal, bend * Math.sqrt(first * first - along * along)),
  );
}

export function spine(
  pelvis: Vec3,
  chest: Vec3,
  antHint: Vec3,
  spineMid = mix(pelvis, chest, 0.5),
  pelvisRight?: Vec3,
): Spine {
  return { pelvis, chest, antHint, spineMid, pelvisRight };
}

export function supine(x: number, surface: number, curl = 0): Spine {
  const pelvis: Vec3 = [x, 0, surface + 0.093];
  return spine(
    pelvis,
    [x - 0.43 + 0.052 * curl, 0, surface + 0.113 + 0.153 * curl],
    [0.48 * curl, 0, 1],
    [x - 0.22, 0, surface + 0.092 + 0.02 * curl],
  );
}

export function bodyFrame(s: Spine) {
  const up = unit(minus(s.chest, s.pelvis));
  const right = unit(cross(up, s.antHint));
  const front = cross(right, up);
  const shoulder = (side: number) => plus(s.chest, scale(right, side * 0.15));
  const hip = (side: number) => plus(s.pelvis, scale(s.pelvisRight ?? right, side * 0.086));
  return { up, front, right, shoulder, hip };
}

// Keep the neck and occipital support in one frame for the live guide,
// the offline skin and rotations with both hands behind the head.
export function headFrame(
  torso: Pick<Spine, 'chest' | 'spineMid'>, up: Vec3, front: Vec3, right: Vec3,
) {
  const tangent = unit(minus(torso.chest, torso.spineMid));
  const overPad = ease(front[2], .24, .46) * (1 - ease(tangent[2], -.06, .099));
  // Blend into the resting orientation so lifting the chest never snaps
  // the skull (and the hands cradling it) at a single threshold.
  let neckUp = unit(mix(
    mix(up, tangent, .65),
    [tangent[0], tangent[1], Math.max(-.02, tangent[2] * .15)],
    overPad,
  ));
  function faceNormal(axis: Vec3, fallback: Vec3) {
    const dot = axis[0] * front[0] + axis[1] * front[1] + axis[2] * front[2];
    const projected = minus(front, scale(axis, dot));
    return Math.hypot(...projected) > 1e-4 ? unit(projected) : fallback;
  }
  let headAnt = faceNormal(neckUp, unit(cross(right, neckUp)));
  const center = plus(torso.chest, plus(scale(neckUp, .158), scale(headAnt, .012)));
  const headPos: Vec3 = [center[0], center[1], Math.max(.115, center[2])];
  if (center[2] < .115) {
    neckUp = unit(minus(minus(headPos, scale(headAnt, .012)), torso.chest));
    headAnt = faceNormal(neckUp, headAnt);
  }
  return { headPos, headAnt, neckUp };
}

export function end(at: Vec3, pole: Vec3, forward?: Vec3): End {
  return { at, pole: unit(pole), forward: forward && unit(forward) };
}

const reflect = ([x, y, z]: Vec3): Vec3 => [x, -y, z];
export function symmetric(r: End): Pair {
  return [
    { at: reflect(r.at), pole: reflect(r.pole), forward: r.forward && reflect(r.forward) },
    r,
  ];
}

// Pick the bend direction from the two desired segments. The renderer projects
// that vector normal to the reach again, reconstructing the same joint via IK.
export function bentLeg(hip: Vec3, thigh: Vec3, shin: Vec3, forward?: Vec3): End {
  const a = unit(thigh);
  const b = unit(shin);
  return end(plus(hip, plus(scale(a, 0.4), scale(b, 0.39))), minus(a, b), forward);
}

export function bentArm(shoulder: Vec3, upper: Vec3, lower: Vec3, forward?: Vec3): End {
  const a = unit(upper);
  const b = unit(lower);
  return end(plus(shoulder, plus(scale(a, 0.28), scale(b, 0.26))), minus(a, b), forward);
}

// Retain a small bend at full reach. The studio IK chain clamps at 99.2%.
export function longLeg(hip: Vec3, direction: Vec3, pole: Vec3, forward: Vec3 = direction): End {
  return end(plus(hip, scale(unit(direction), 0.78)), pole, forward);
}

export function longArm(
  shoulder: Vec3,
  direction: Vec3,
  pole: Vec3,
  forward: Vec3 = direction,
): End {
  return end(plus(shoulder, scale(unit(direction), 0.532)), pole, forward);
}

export function sagittalLeg(hip: Vec3, elevation: number, spread = 0): End {
  const axis: Vec3 = [
    Math.cos(elevation) * Math.cos(spread),
    Math.sin(spread),
    Math.sin(elevation) * Math.cos(spread),
  ];
  return longLeg(hip, axis, [-Math.sin(elevation), 0, Math.cos(elevation)]);
}

export function pose(
  poseFeatureKo: string,
  trajectoryFocus: Focus,
  activeZones: Zones,
  torso: Spine,
  [lf, rf]: Pair,
  [lh, rh]: Pair,
): Pose {
  return {
    poseFeatureKo,
    trajectoryFocus,
    activeZones,
    ...torso,
    lFoot: lf.at,
    rFoot: rf.at,
    lKneePole: lf.pole,
    rKneePole: rf.pole,
    lHand: lh.at,
    rHand: rh.at,
    lElbowPole: lh.pole,
    rElbowPole: rh.pole,
    lFootForward: lf.forward,
    rFootForward: rf.forward,
    lHandForward: lh.forward,
    rHandForward: rh.forward,
  };
}
