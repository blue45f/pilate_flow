import type { PilatesExercise } from '../../types/pilates';
import type { Universal3DPoseRig, Vec3 } from '../universal3dExerciseRigs';
import { WORLD_PILATES_BY_ID } from '../worldPilatesRepertoire1000';
import { MAT_TOP, xz } from '../../features/motionEvidenceReview/kinematics/ground';
import { withStraps } from '../../features/motionEvidenceReview/kinematics/reformer';
import { reformerBalanceTracks } from '../../features/motionEvidenceReview/kinematics/reformerBalance';
import { PAD } from '../../features/motionEvidenceReview/kinematics/reformerFeet';
import { upright } from '../../features/motionEvidenceReview/kinematics/springArms';
import {
  bentArm,
  blend,
  bodyFrame,
  ease,
  end,
  longArm,
  minus,
  mix,
  plus,
  pose,
  rad,
  scale,
  spine,
  unit,
  type End,
  type Pair,
  type Pose,
} from '../../features/motionEvidenceReview/kinematics/pose';
import { sampleClearanceCorrection, type ClearanceCorrectionId } from './clearance';

const ahead: Vec3 = [1, 0, 0];
const across: Vec3 = [0, 1, 0];
const sq = (length: number) => length * length;
const leg = (hip: Vec3, knee: Vec3, ankle: Vec3, forward: Vec3) =>
  end(ankle, minus(unit(minus(knee, hip)), unit(minus(ankle, knee))), forward);

// Both shins form a Z. Fix the two knee centres first. The pelvis centre
// lies on the intersection of the two thigh spheres, offset for hip width.
// Travel on that circle so neither shin skates during the transition.
function zSeat(t: number, lift: boolean, twist: boolean, returning: boolean): Pose {
  const p = ease(t);
  const rise = lift ? p : 0;
  // As the thighs become upright the knee rolls from its side onto the
  // kneecap. Preserve skin contact with the pad, not just joint height.
  const kneeZ = MAT_TOP + 0.066 - 0.015 * rise;
  const origin: Vec3 = [0, -0.145, MAT_TOP + (lift ? 0.09 : 0.087) - 0.015 * rise];
  const reach = Math.sqrt(sq(0.4) - sq(origin[2] - kneeZ));
  const fixedKnee: Vec3 = [reach, origin[1] - 0.086, kneeZ];
  const frontDz = MAT_TOP + 0.0635 - kneeZ;
  const fixedAnkle = plus(fixedKnee, [
    -0.042,
    Math.sqrt(sq(0.39) - sq(0.042) - sq(frontDz)),
    frontDz,
  ]);
  const radius = Math.sqrt(sq(0.4) - sq(reach) / 2);
  const angle = blend(Math.asin((origin[2] - kneeZ) / radius), rad(67), lift ? p : 0);
  const travel = 0.5 * reach - (radius * Math.cos(angle)) / Math.SQRT2;
  const pelvis: Vec3 = [travel, origin[1] + travel, kneeZ + radius * Math.sin(angle)];
  const hinge = rad(lift ? blend(18, 6, p) : 32);
  const yaw = rad(twist ? 13 * p : 0);
  const torso = spine(
    pelvis,
    plus(pelvis, scale(xz(Math.PI / 2 - hinge), 0.42)),
    [Math.cos(yaw), Math.sin(yaw), 0],
    undefined,
    across,
  );
  const { hip, shoulder } = bodyFrame(torso);
  const back = !lift && returning && t < 1 ? 0.053 * Math.sin(Math.PI * ease(t, 0.28, 1)) ** 2 : 0;
  const high = lift ? 0 : 0.063 * p;
  const height = kneeZ + high - 0.003;
  const slide = Math.sqrt(sq(0.4) - sq(height - pelvis[2]) - sq(back + travel));
  const rearKnee: Vec3 = [-back, pelvis[1] + 0.086 + slide, height];
  const rearDz = MAT_TOP + (lift ? 0.054 : 0.051) + high - height;
  const lateral = origin[1] + 0.086 + reach - 0.033 - rearKnee[1];
  const rearAnkle = plus(rearKnee, [
    -Math.sqrt(sq(0.39) - sq(lateral) - sq(rearDz)),
    lateral,
    rearDz,
  ]);
  const legs: Pair = [
    leg(hip(-1), fixedKnee, fixedAnkle, [-0.16, 1, -0.13]),
    leg(hip(1), rearKnee, rearAnkle, [-1, -0.16, -0.11]),
  ];
  function arm(side: number): End {
    if (lift) return longArm(shoulder(side), [1, side * 0.098, -0.43 + 0.19 * p], [0, side, -1]);
    return end(
      [0.525, origin[1] + side * 0.171, MAT_TOP + 0.142],
      [-1, 0.72 * side, 0.1],
      [0.67, side * 0.18, -1],
    );
  }
  return {
    ...pose(
      lift
        ? '두 정강이를 딛고 골반을 앞쪽 위로 들어 올리기'
        : twist
          ? '접은 뒷다리를 들고 가슴만 살짝 돌리기'
          : '뒷무릎과 발목을 함께 들어 뒤로 짧게 밀기',
      lift ? 'pelvis' : 'rFoot',
      ['glutes', 'core'],
      torso,
      legs,
      [arm(-1), arm(1)],
    ),
    traceJoint: lift ? undefined : 'rKnee',
  };
}

// Angle the front shin instead of forcing it parallel to the mat edge.
// Both hands remain outside the forward leg throughout the hip hinge.
function pigeon(t: number): Pose {
  const pelvis: Vec3 = [0.085, 0, MAT_TOP + 0.079];
  const tilt = rad(blend(63, 43, ease(t)));
  const torso = spine(pelvis, plus(pelvis, scale(xz(tilt), 0.427)), ahead, undefined, across);
  const { hip } = bodyFrame(torso);
  const knee = plus(hip(-1), [Math.sqrt(sq(0.4) - sq(0.113) - sq(0.007)), -0.113, -0.007]);
  const ankle = plus(knee, [-0.204, Math.sqrt(sq(0.39) - sq(0.204) - sq(0.002)), 0.002]);
  const rearAnkle = plus(hip(1), [-0.777, 0.057, -0.012]);
  const hand = (side: number) =>
    end([0.544, side * 0.279, MAT_TOP + 0.046], [-1, side * 1.12, 0.25], [1, side * 0.16, -0.14]);
  return pose(
    '앞다리를 편하게 접고 뒷다리를 뻗은 채 몸통을 앞으로 기울이기',
    'chest',
    ['glutes', 'core'],
    torso,
    [leg(hip(-1), knee, ankle, [-0.68, 1, -0.15]), end(rearAnkle, [0, 1, 0.35], [-1, 0.34, -0.19])],
    [hand(-1), hand(1)],
  );
}

// Keep the rear knee and the opposing palm down. Only once the reaching
// hand is back on the mat does the pelvis shift over the rear knee.
function lunge(t: number, returning: boolean): Pose {
  const reach = returning ? ease(t, 0.47, 1) : ease(t, 0.31, 1);
  const dip = returning ? 0 : ease(t, 0, 0.3) * (1 - ease(t, 0.3, 0.64));
  const resting = returning && t > 0 && t < 0.47;
  const rock = resting ? Math.sin(Math.PI * ease(t, 0, 0.47)) ** 2 : 0;
  const rearKnee: Vec3 = [-0.281, -0.157, MAT_TOP + 0.048];
  const rearAnkle: Vec3 = [-0.281 - Math.sqrt(sq(0.39) - sq(0.023)), -0.157, rearKnee[2] + 0.023];
  const angle = rad(44 + 21 * rock);
  const pelvis = plus(rearKnee, plus(scale(xz(angle), 0.4), [0, 0.086, 0]));
  const twist = rad(61 * reach);
  const tilt = rad(18 - 14 * dip - 6 * reach - 7 * rock);
  const torso = spine(
    pelvis,
    plus(pelvis, scale(xz(tilt), 0.425)),
    [0, Math.sin(twist), -Math.cos(twist)],
    undefined,
    across,
  );
  const { hip, shoulder } = bodyFrame(torso);
  const left = end([0.513, -0.202, MAT_TOP + 0.045], [-1, -0.69, 0.15], [1, -0.03, -0.15]);
  const open = 0.244 * Math.sin(Math.PI * reach) ** 2;
  const upper = plus(xz(rad(-104 + 14 * dip + 171 * reach)), [0, open, 0]);
  const forearm = xz(rad(-32 + 29 * dip + 116 * reach));
  const rightShoulder = shoulder(1);
  // During the final hinge the palm stays on its original contact point.
  const handAnchor = resting
    ? plus(plus(rearKnee, [0, 0.236, 0]), plus(scale(xz(rad(44)), 0.4), scale(xz(rad(18)), 0.425)))
    : rightShoulder;
  const right = bentArm(handAnchor, upper, forearm, mix([1, 0, -0.14], forearm, reach));
  return {
    ...pose(
      '앞발 안쪽으로 팔꿈치를 내리고 가슴을 열었다가 손을 짚고 뒤로 앉기',
      'rHand',
      ['core', 'obliques', 'glutes'],
      torso,
      [
        leg(hip(-1), rearKnee, rearAnkle, [-1, -0.16, -0.23]),
        end([0.47, 0.238, MAT_TOP + 0.0744], [1, 0.79, 0.45], [1, 0.13, 0]),
      ],
      [left, right],
    ),
    traceJoint: 'rElbow',
  };
}

// These source profiles already solve their contact surfaces against the
// instructor mesh. Reuse them without inheriting another exercise's ID.
function profile(id: ClearanceCorrectionId, t: number): Pose {
  return sampleClearanceCorrection(WORLD_PILATES_BY_ID.get(id)!, t)!;
}

// Only the base Crab rolls. The ring and preparation entries rehearse the
// exchange in sitting. The ankles separate before trading depth, closing
// in the new order. Exchange again in sitting so a repeated loop can join.
function crab(t: number, returning: boolean, mode: 'roll' | 'ring' | 'prep'): Pose {
  const rolling = mode === 'roll';
  const ring = mode === 'ring';
  const roll = rolling ? ease(t, 0, 0.79) : 0;
  const base = profile('crawled-mat-rolling-like-a-ball', roll);
  const torso = spine(base.pelvis, base.chest, base.antHint, base.spineMid);
  const { hip, front, up } = bodyFrame(torso);
  const swap = !rolling ? ease(t) : returning ? ease(t, 0, 0.38) : ease(t, 0.49, 1);
  const opening = Math.sin(Math.PI * swap) ** 2;
  const local = (depth: number, y: number, height: number) =>
    plus(plus(scale(front, depth), scale(up, height)), [0, y, 0]);
  function side(sign: number) {
    const width = (ring ? 0.177 : 0.172) - 0.086;
    const kneeAngle = rad(rolling ? 51 : 39);
    const thigh = plus(
      scale(local(Math.cos(kneeAngle), 0, Math.sin(kneeAngle)), Math.sqrt(sq(0.4) - sq(width))),
      [0, sign * width, 0],
    );
    const knee = plus(hip(sign), thigh);
    const tuck = sign * (-0.052 + 0.164 * opening) - knee[1];
    const depth = sign * Math.cos(Math.PI * swap);
    const shinAxis = unit(
      local(rolling ? 0.239 + 0.302 * depth : -0.06 + 0.22 * opening + 0.27 * depth, 0, -1),
    );
    const shin = plus(scale(shinAxis, Math.sqrt(sq(0.39) - sq(tuck))), [0, tuck, 0]);
    const foot = end(
      plus(knee, shin),
      minus(unit(thigh), unit(shin)),
      local(
        rolling
          ? 0.39 + 0.15 * depth
          : (ring ? 0.079 : 0.11) + 0.29 * depth + 0.54 * Math.sin(Math.PI * swap),
        -sign * 0.16,
        -1,
      ),
    );
    const wrist = plus(plus(knee, scale(shin, 0.35)), local(0.112, sign * 0.125, 0));
    const hand = end(wrist, local(-0.25, sign, -0.17), local(0.04, -sign * 0.68, -0.84));
    return { foot, hand };
  }
  const l = side(-1),
    r = side(1);
  return {
    ...pose(
      rolling
        ? '어깨뼈까지 굴러 발목 교차를 바꾸고 앉은 균형으로 돌아오기'
        : ring
          ? '앉은 채 허벅지 사이에 링을 두고 발목 교차 바꾸기'
          : '앉아서 발을 매트 가까이 두고 발목 교차 바꾸기',
      rolling ? 'pelvis' : 'rFoot',
      ['core'],
      torso,
      [l.foot, r.foot],
      [l.hand, r.hand],
    ),
    propPlacement: ring ? 'knees' : undefined,
  };
}

function hugOne(t: number): Pose {
  const base = profile('expanded-reformer-rowing-hug', t);
  return {
    ...base,
    poseFeatureKo: '왼손은 캐리지에 짚고 오른팔만 둥글게 모으기',
    lHand: [base.carriageX! - 0.077, -0.226, PAD + 0.047],
    lHandForward: unit([1, -0.12, -0.18]),
    lElbowPole: unit([-1, -0.78, -0.12]),
    supportZ: PAD,
    ropeToHand: 'right',
    ropeToHands: false,
  };
}

// The outside hand takes the near loop across the body. Keep the free
// hand behind the knees. With a ring, hold both edges instead of attaching
// straps and keep the carriage at home.
function sword(t: number, ring: boolean): Pose {
  const base = profile('crawled-reformer-side-arm-rotation', 0);
  const local = (v: Vec3): Vec3 => [v[0] - base.carriageX!, v[1], v[2]];
  const p = ease(t);
  const turn = rad(blend(-7, 18, p));
  const front: Vec3 = [Math.sin(turn), -Math.cos(turn), 0];
  const outer: Vec3 = [Math.cos(turn), Math.sin(turn), 0];
  const torso = spine(local(base.pelvis), local(base.chest), front, undefined, ahead);
  const center = plus(plus(torso.chest, scale(front, 0.327)), [
    blend(-0.079, 0.114, p),
    0,
    blend(-0.124, 0.148, p),
  ]);
  const grip = (side: number) =>
    end(
      plus(center, scale(outer, side * 0.15)),
      plus(scale(outer, side), [0, 0, -0.33]),
      minus(front, scale(outer, side * 0.48)),
    );
  const draw = end(
    [
      blend(0.059, 0.667, p),
      -0.174 - 0.083 * Math.sin(Math.PI * p) + 0.082 * p,
      blend(0.731, 1.167, p),
    ],
    [1, 0.13, -0.69],
    mix([-0.85, -0.56, -0.21], [1, -0.29, 0.63], p),
  );
  const hold = end([-0.107, 0.198, PAD + 0.047], [-0.32, 1, 0.1], [0.15, -1, -0.09]);
  const feet: Pair = [
    end(local(base.lFoot), base.lKneePole, base.lFootForward),
    end(local(base.rFoot), base.rKneePole, base.rFootForward),
  ];
  return {
    ...pose(
      ring
        ? '링을 두 손에 쥐고 가슴과 함께 대각선으로 들기'
        : '왼쪽 골반 앞에서 오른손을 사선 위로 뻗으며 가슴 열기',
      'rHand',
      ['back', 'shoulders', 'obliques'],
      torso,
      feet,
      ring ? [grip(-1), grip(1)] : [hold, draw],
    ),
    supportZ: PAD,
    ...(ring ? { propPlacement: 'hands' as const, carriageX: 0.12 } : {}),
  };
}
const drawSword = withStraps((t) => sword(t, false), false, 0.138, 'right');

function armCircle(returning: boolean) {
  const { torso, feet } = upright(0.278, PAD - 0.008, 1, true);
  const kneel = (foot: End) => ({ ...foot, at: plus(foot.at, [0, 0, 0.014]) });
  const { shoulder } = bodyFrame(torso);
  const free = longArm(shoulder(-1), [0.086, -0.121, -1], [-1, -0.26, -0.03]);
  return withStraps(
    (t) => {
      const p = ease(t);
      const a = rad(blend(-70, 73, p));
      const sweep = returning ? 1.395 * Math.sin(Math.PI * p) ** 2 : 0;
      const working = longArm(
        shoulder(1),
        [Math.cos(a) * Math.cos(sweep), 0.129 + Math.cos(a) * Math.sin(sweep), Math.sin(a)],
        [-0.68, 0.52, -0.179],
      );
      return pose(
        '무릎을 고정하고 오른팔을 앞으로 들어 옆으로 원 그리기',
        'rHand',
        ['core', 'shoulders', 'back'],
        torso,
        [kneel(feet[0]), kneel(feet[1])],
        [free, working],
      );
    },
    false,
    0.104,
    'right',
  );
}
const frontArc = armCircle(false);
const sideArc = armCircle(true);

// Keep the original shoulder blocks and high bar. Intersect the projected
// thigh and shin arcs in a plane tangent to each side of the ball.
function flatBall(t: number): Pose {
  const original = reformerBalanceTracks['world-reformer-reformer-stomach-massage-flat'](t);
  const sink: Vec3 = [0, 0, 0.0215 - 0.009 * ease(t, 0.51, 0.667) + 0.004 * ease(t, 0.69, 1)];
  const base = {
    ...original,
    pelvis: minus(original.pelvis, sink),
    chest: minus(original.chest, sink),
    spineMid: minus(original.spineMid, sink),
  };
  const hip = bodyFrame(base).hip(1);
  const ankle = base.rFoot;
  const half = 0.138;
  const a2 = sq(0.4) - sq(half - hip[1]);
  const b2 = sq(0.39) - sq(half - ankle[1]);
  const span: Vec3 = [ankle[0] - hip[0], 0, ankle[2] - hip[2]];
  const d = Math.hypot(...span);
  const along = (a2 - b2 + d * d) / (2 * d);
  const axis = unit(span);
  const hinge = plus(
    plus(hip, scale(axis, along)),
    scale([-axis[2], 0, axis[0]], Math.sqrt(a2 - sq(along))),
  );
  const pole = leg(hip, [hinge[0], half, hinge[2]], ankle, base.rFootForward!).pole;
  return {
    ...base,
    poseFeatureKo: '어깨받침을 짚고 무릎 사이에 공을 둔 채 다리 펴기',
    rKneePole: pole,
    lKneePole: [pole[0], -pole[1], pole[2]],
    propPlacement: 'knees',
  };
}

type Path = (t: number, returning: boolean) => Pose;
const profiles = {
  'world-mat-crab': (t, back) => crab(t, back, 'roll'),
  'world-reformer-seated-draw-a-sword': drawSword,
  'world-mat-fusion-barre-mat-pretzel-glute': (t, back) => zSeat(t, false, false, back),
  'world-mat-fusion-mobility-9090-shinbox-lift': (t) => zSeat(t, true, false, false),
  'world-mat-fusion-mobility-worlds-greatest-stretch': lunge,
  'world-mat-fusion-mobility-pigeon-hip-release': pigeon,
  'expanded-reformer-arm-circles--var-one-arm': (t, back) => (back ? sideArc : frontArc)(t),
  'world-mat-crab--var-circle': (t) => crab(t, false, 'ring'),
  'world-mat-crab--var-prep': (t) => crab(t, false, 'prep'),
  'world-reformer-seated-hug-a-tree--var-circle': (t) =>
    profile('expanded-reformer-rowing-hug--var-circle', t),
  'world-reformer-seated-hug-a-tree--var-rotation': (t) =>
    profile('expanded-reformer-rowing-hug--var-rotation', t),
  'world-reformer-seated-hug-a-tree--var-one-arm': hugOne,
  'world-reformer-seated-draw-a-sword--var-circle': (t) => sword(t, true),
  'world-reformer-seated-draw-a-sword--var-pulse': drawSword,
  'world-reformer-seated-draw-a-sword--var-hold': drawSword,
  'world-reformer-reformer-stomach-massage-flat--var-miniball': flatBall,
  'world-mat-fusion-barre-mat-pretzel-glute--var-rotation': (t, back) =>
    zSeat(t, false, true, back),
  'world-mat-fusion-barre-mat-pretzel-glute--var-pulse': (t, back) => zSeat(t, false, false, back),
  'world-mat-fusion-barre-mat-pretzel-glute--var-prep': (t) => zSeat(t, false, false, false),
  'world-mat-fusion-mobility-9090-shinbox-lift--var-prep': (t) => zSeat(t, true, false, false),
} satisfies Record<string, Path>;

export type SeatedSupportCorrectionId = keyof typeof profiles;
export function isSeatedSupportCorrection(id: string): id is SeatedSupportCorrectionId {
  return Object.hasOwn(profiles, id);
}

type Profile = Pick<
  PilatesExercise,
  'id' | 'apparatus' | 'bodyPosition' | 'blockCategory' | 'box' | 'props'
> &
  Partial<Pick<PilatesExercise, 'footbar'>> & { readonly parentArchetypeId?: string };

function match(exercise: Profile) {
  const { id } = exercise;
  if (!isSeatedSupportCorrection(id)) return;
  const entry = WORLD_PILATES_BY_ID.get(id);
  if (
    !entry ||
    entry.apparatus !== exercise.apparatus ||
    entry.bodyPosition !== exercise.bodyPosition ||
    entry.blockCategory !== exercise.blockCategory ||
    entry.box !== exercise.box ||
    (exercise.footbar !== undefined && entry.footbar !== exercise.footbar) ||
    (exercise.parentArchetypeId && exercise.parentArchetypeId !== entry.parentArchetypeId) ||
    entry.props.length !== exercise.props.length ||
    !entry.props.every((p, i) => p === exercise.props[i])
  )
    return;
  return id;
}

const asymmetric = new Set<SeatedSupportCorrectionId>([
  'world-mat-crab',
  'world-mat-fusion-barre-mat-pretzel-glute',
  'world-mat-fusion-mobility-worlds-greatest-stretch',
  'expanded-reformer-arm-circles--var-one-arm',
  'world-mat-fusion-barre-mat-pretzel-glute--var-rotation',
  'world-mat-fusion-barre-mat-pretzel-glute--var-pulse',
]);
export function hasSeatedSupportReturnPath(exercise: Profile): boolean {
  const id = match(exercise);
  return !!id && asymmetric.has(id);
}

export function sampleSeatedSupportCorrection(
  exercise: Profile,
  rawT: number,
  returning = false,
): Universal3DPoseRig | undefined {
  const id = match(exercise);
  if (!id) return;
  const t = Math.min(1, Math.max(0, Number.isFinite(rawT) ? rawT : 0));
  return {
    ...profiles[id](t, returning),
    rigId: id,
    rigScope: 'procedural-3d-synthesis',
    surfaceAligned: true,
  };
}
