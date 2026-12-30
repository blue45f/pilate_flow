import type { PilatesExercise } from '../../types/pilates';
import type { Universal3DPoseRig, Vec3 } from '../universal3dExerciseRigs';
import { WORLD_PILATES_BY_ID } from '../worldPilatesRepertoire1000';
import { MAT_TOP } from '../../features/motionEvidenceReview/kinematics/ground';
import { SEAT, pedalAt } from '../../features/motionEvidenceReview/kinematics/chair';
import {
  bentArm,
  blend,
  bodyFrame,
  ease,
  end,
  minus,
  plus,
  pose,
  rad,
  scale,
  spine,
  unit,
  type Pair,
  type Pose,
  type Spine,
} from '../../features/motionEvidenceReview/kinematics/pose';

function bearing(yaw: number, pitch: number): Vec3 {
  const a = rad(yaw),
    v = rad(pitch);
  return [Math.cos(a) * Math.cos(v), Math.sin(a) * Math.cos(v), Math.sin(v)];
}

const upright: Vec3 = [0, 0, 1];
const forward: Vec3 = [0, -1, 0];
const matAnkleSpacing = 0.26;
// The inclined pedal needs space under the ball. Offset the free ankle
// outward and slightly upward, preserving a constant 285 mm diagonally.
const chairAnkleOffset: Vec3 = [0.24, Math.sqrt(0.285 ** 2 - 0.24 ** 2 - 0.13 ** 2), 0.13];
const legReach = 0.783;

// On the mat, extend the lower arm to rest the temple over its sleeve. On the
// narrower seat, bend the supporting elbow instead and cradle the head.
function sideRest(chair: boolean, hipHeight: number): { torso: Spine; arms: Pair } {
  const z = chair ? SEAT : MAT_TOP;
  const torso = spine(
    [chair ? 0.073 : 0.049, 0.068, z + hipHeight],
    [chair ? -0.335 : -0.363, 0.068, z + (chair ? 0.198 : 0.19)],
    forward,
    [chair ? -0.132 : -0.154, 0.068, z + (chair ? 0.219 : 0.228)],
    upright,
  );
  const rest = chair
    ? bentArm(
        bodyFrame(torso).shoulder(-1),
        [-0.01, -1, 0.024],
        [-0.62, 0.78, -0.078],
        [0.02, 1, -0.15],
      )
    : end([-0.885, -0.062, z + 0.048], [0, 1, 0.31], [-1, -0.28, -0.08]);
  const brace = chair
    ? end([-0.128, -0.191, z + 0.041], [0.25, -1, 0.37], [1, 0.02, -0.18])
    : end([-0.276, -0.224, z + 0.048], [1, -0.37, 0.15], [-1, 0.09, -0.15]);
  return { torso, arms: [rest, brace] };
}

function legLift(t: number, ball: boolean): Pose {
  const p = ease(t);
  // Raising both legs transfers support toward the pelvis. These offsets
  // follow the guide's outer thigh, keeping the actual skin on the pad.
  const { torso, arms } = sideRest(false, ball ? 0.1695 - 0.01 * p : 0.1695);
  const { hip } = bodyFrame(torso);
  const bottom = hip(-1);
  const top = hip(1);
  const base = Math.asin((MAT_TOP + 0.053 - bottom[2]) / legReach);
  const lower = ball ? base + rad(9 * p) : base;
  const direction = (angle: number) => unit([Math.cos(angle), -0.054, Math.sin(angle)]);
  const low = plus(bottom, scale(direction(lower), legReach));
  // The ball travels with both legs. Intersect the sphere around the
  // bottom ankle with the arc traced by the top ankle around its hip.
  const dx = low[0] - top[0],
    dz = low[2] - top[2];
  const d = Math.hypot(dx, dz);
  const reach = Math.hypot(low[0] - bottom[0], low[2] - bottom[2]);
  const topAngle = ball
    ? Math.atan2(dz, dx) +
      Math.acos((d * d + reach * reach - matAnkleSpacing ** 2) / (2 * d * reach))
    : rad(blend(-7, 16, p));
  const high = plus(top, scale(direction(topAngle), legReach));
  const legs: Pair = [
    end(low, forward, [Math.cos(lower), -0.44, Math.sin(lower)]),
    end(high, forward, [Math.cos(topAngle), -0.44, Math.sin(topAngle)]),
  ];
  return {
    ...pose(
      ball
        ? '두 발목 사이에 볼을 끼우고 두 다리를 함께 들기'
        : '골반을 포개고 위쪽 다리를 길게 뻗어 살짝 들기',
      'rFoot',
      ['glutes', 'obliques'],
      torso,
      legs,
      arms,
    ),
    ...(ball ? { propPlacement: 'ankles' as const } : {}),
  };
}

function clam(t: number, band: boolean): Pose {
  const { torso, arms } = sideRest(false, 0.172);
  const p = ease(t);
  const swing = rad(blend(4.65, 19, p));
  const tip = bearing(-26, 24 + 2 * p);
  const lower = end([0.608, 0.076, MAT_TOP + 0.0485], [0, -1, -0.0275], [0.85, -0.48, 0]);
  // The curved shoe surfaces roll over one another. Keeping the ankle
  // centres within 66 mm had allowed a 4.1 mm overlap at full rotation on v6.
  // Keep their horizontal coordinates fixed and test the actual skins.
  const open = Math.max(0, (p - 0.4) / 0.6);
  const upper = end(
    plus(lower.at, [0, 0, blend(0.0548, 0.071, open * open)]),
    [0, -Math.cos(swing), Math.sin(swing)],
    tip,
  );
  return {
    ...pose(
      '뒤꿈치를 모으고 위쪽 무릎만 열었다 닫기',
      'rFoot',
      ['glutes', 'obliques'],
      torso,
      [lower, upper],
      arms,
    ),
    traceJoint: 'rKnee',
    ...(band ? { propPlacement: 'thighs' as const } : {}),
  };
}

function footPress(t: number, ball: boolean): Pose {
  const p = ease(t);
  const { torso, arms } = sideRest(true, ball ? 0.161 + 0.01 * p : 0.1655);
  const { hip } = bodyFrame(torso);
  // Aim across the tread. A vertical toe axis can put the forefoot
  // marker on the pedal while driving the tip of the shoe through it.
  const pedalDeg = blend(11, 1, p);
  const axis = bearing(-55, -18 - 4 * p);
  const ankle = minus(pedalAt(pedalDeg, -0.104, 0.013), scale(axis, 0.139));
  const lower = ball
    ? end(plus(ankle, chairAnkleOffset), [2.5, -1, 0.06], plus(axis, [0, 0, -0.22]))
    : end(plus(hip(-1), scale(unit([1, 0.15, 0.015]), legReach)), forward, [1, -0.14, 0]);
  const upper = end(ankle, [0.64 + 0.35 * p, -1, 0.2], axis);
  return {
    ...pose(
      ball
        ? '발목 사이에 볼을 끼운 채 위쪽 발로 페달 누르기'
        : '시트에 옆으로 누워 위쪽 발로 페달 누르기',
      'rFoot',
      ['glutes', 'adductors', 'obliques'],
      torso,
      [lower, upper],
      arms,
    ),
    pedalDeg,
    ...(ball ? { propPlacement: 'ankles' as const } : {}),
  };
}

function splitPress(t: number): Pose {
  const p = ease(t);
  // With the legs pointing towards -X the lower arm is on the +Y
  // pedal. The opposite shoulder rotates forward to move only -Y.
  const turn = rad(33 + 20 * p);
  const torso = spine(
    [-0.104, 0, SEAT + 0.164],
    [0.316, 0, SEAT + 0.122 - 0.016 * p],
    [0, -Math.cos(turn), -Math.sin(turn)],
    [0.1, 0, SEAT + 0.207],
    [0, 0, -1],
  );
  const { hip } = bodyFrame(torso);
  const lPedalDeg = 34 - 10 * p;
  const rPedalDeg = 22;
  const arms: Pair = [
    end(pedalAt(lPedalDeg, -0.139, 0.034), [-0.27, -1, -0.12], bearing(160, -49 + 7 * p)),
    end(pedalAt(rPedalDeg, 0.139, 0.034), [0.11, 1, -0.3], bearing(-160, -41 + 2 * p)),
  ];
  const leg = (side: number) => {
    const dir = unit([-1, -0.05, 0.044 * side - 0.015]);
    return end(plus(hip(side), scale(dir, legReach)), forward, [-1, -0.36, dir[2]]);
  };
  return {
    ...pose(
      '아래쪽 손으로 뒤 페달을 받치고 가슴을 돌리며 앞 페달 누르기',
      'lHand',
      ['core', 'obliques', 'shoulders'],
      torso,
      [leg(-1), leg(1)],
      arms,
    ),
    pedalDeg: rPedalDeg,
    lPedalDeg,
    rPedalDeg,
  };
}

const liftId = 'original-mat-side-leg-lift';
const clamId = 'original-mat-clam';
const chairId = 'world-chair-chair-side-lying-pedal-press';
const splitId = 'specialty-chair-split-chair-side-lying-split-oblique-press';

const profiles = {
  [liftId]: liftId,
  [`${liftId}--var-miniball`]: liftId,
  [`${liftId}--var-hold`]: liftId,
  [`${liftId}--var-pulse`]: liftId,
  [clamId]: clamId,
  [`${clamId}--var-loopband`]: clamId,
  [`${clamId}--var-hold`]: clamId,
  [`${clamId}--var-pulse`]: clamId,
  [chairId]: chairId,
  [`${chairId}--var-miniball`]: chairId,
  [`${chairId}--var-pulse`]: chairId,
  [`${chairId}--var-prep`]: chairId,
  [splitId]: splitId,
  [`${splitId}--gentle-prep`]: splitId,
  [`${splitId}--eccentric-hold`]: splitId,
  [`${splitId}--micro-pulse`]: splitId,
} as const;

export type SideSupportCorrectionId = keyof typeof profiles;
export function isSideSupportCorrection(id: string): id is SideSupportCorrectionId {
  return Object.hasOwn(profiles, id);
}

type Profile = Pick<
  PilatesExercise,
  'id' | 'apparatus' | 'bodyPosition' | 'blockCategory' | 'box' | 'props'
> & { readonly parentArchetypeId?: string };

export function sampleSideSupportCorrection(
  exercise: Profile,
  rawT: number,
): Universal3DPoseRig | undefined {
  const { id } = exercise;
  if (!isSideSupportCorrection(id)) return;
  const base = profiles[id];
  const split = base === splitId;
  // The split-chair specialty is an extension of the chair entry, not
  // a new base exercise. Its cues put both hands on independent pedals.
  const catalog = WORLD_PILATES_BY_ID.get(split ? chairId : id);
  if (
    !catalog ||
    exercise.bodyPosition !== catalog.bodyPosition ||
    exercise.apparatus !== catalog.apparatus ||
    exercise.box !== catalog.box ||
    exercise.blockCategory !== (split ? 'core' : catalog.blockCategory) ||
    (exercise.parentArchetypeId && exercise.parentArchetypeId !== catalog.parentArchetypeId) ||
    exercise.props.length !== 1 ||
    exercise.props[0] !== catalog.props[0]
  )
    return;
  const t = Math.min(1, Math.max(0, Number.isFinite(rawT) ? rawT : 0));
  const ball = exercise.props[0] === 'mini-ball';
  const track =
    base === liftId
      ? legLift(t, ball)
      : base === clamId
        ? clam(t, exercise.props[0] === 'loop-band')
        : split
          ? splitPress(t)
          : footPress(t, ball);
  return {
    ...track,
    rigId: base,
    surfaceAligned: true,
    rigScope: id === base && !split ? 'dedicated-3d-rig' : 'procedural-3d-synthesis',
  };
}
