import type { Vec3 } from '../universal3dExerciseRigs';
import { MAT_TOP } from '../../features/motionEvidenceReview/kinematics/ground';
import {
  bentArm,
  bodyFrame,
  cross,
  ease,
  end,
  plus,
  pose,
  rad,
  scale,
  spine,
  symmetric,
  unit,
  type Pose,
} from '../../features/motionEvidenceReview/kinematics/pose';
import type { LessonTrack } from './lessonContacts';

const ankle = MAT_TOP + 0.074;
const upright = spine([0, 0, ankle + 0.777], [0, 0, ankle + 1.202], [1, 0, 0]);
const feet = symmetric(end([0, 0.113, ankle], [1, 0.08, 0], [1, 0, 0]));
const rightShoulder = bodyFrame(upright).shoulder(1);
function toningBalls(label: string, upperDirection: Vec3, fold = 19.5): Pose {
  // Rotate the elbow in the plane of the palm, so the wrist, fingers and
  // ball always turn together. The lateral axis is never inverted here.
  const upper = unit(upperDirection);
  const across = plus([1, 0, 0], scale(plus([0, 1, 0], upper), -upper[0] / (1 + upper[1])));
  const palm = cross(upper, across);
  const b = rad(fold);
  const lower = plus(scale(upper, Math.cos(b)), scale(across, Math.sin(b)));
  const thumb = cross(palm, lower);
  const arm = bentArm(rightShoulder, upper, lower, lower);
  // Fit the 48 mm ball between the heel of the palm and the open thumb.
  const center = plus(
    arm.at,
    plus(scale(lower, 0.076), plus(scale(palm, 0.0604), scale(thumb, 0.024))),
  );
  return {
    ...pose(label, 'rHand', ['shoulders', 'core'], upright, feet, symmetric(arm)),
    toningBallCenters: [[center[0], -center[1], center[2]], center],
  };
}

// Sweep up in front, then out to the sides with just a small posterior arc.
// The return must not retrace the front half of the circle.
function armCircle(t: number, back: boolean): Pose {
  const a = Math.PI * ease(t);
  const sweep = Math.sin(a);
  return toningBalls('두 공을 앞으로 올리고 옆으로 넓게 원 그리기', [
    (back ? -0.24 : 1) * sweep - 0.146,
    0.275 + (back ? 0.78 : 0.13) * sweep,
    -Math.cos(a),
  ]);
}

function raise(label: string, lift: number, fold: number): Pose {
  const a = rad(lift);
  return toningBalls(label, [0, Math.sin(a), -Math.cos(a)], fold);
}
function combo(t: number, back: boolean): Pose {
  const curl = ease(t, 0, 0.31) - ease(t, 0.31, 0.88);
  const press = ease(t, 0, 0.59) - ease(t, 0.59, 1);
  const lift = back ? 13 + 61 * ease(t, 0, 0.59) + 82 * press : 13 + 61 * ease(t, 0.31, 1);
  const fold = back ? 24 + 16 * press : 24 + 95 * curl;
  return raise('팔꿈치를 접고 두 팔을 옆으로 연 뒤 위로 뻗기', lift, fold);
}
function lowCircle(t: number, back: boolean): Pose {
  const p = ease(t);
  const a = rad(13 + 49 * p);
  const side = rad(18 + 66 * ease(t, 0.08, 1) + (back ? 40 * Math.sin(Math.PI * p) : 0));
  const direction: Vec3 = [
    Math.sin(a) * Math.cos(side),
    Math.sin(a) * Math.sin(side),
    -Math.cos(a),
  ];
  return toningBalls('어깨 아래에서 두 공으로 짧은 호 그리기', direction);
}

function shortLift(t: number, back: boolean): Pose {
  const curl = back ? 0 : ease(t, 0, 0.24) - ease(t, 0.24, 0.65);
  const lift = 13 + 32 * (back ? ease(t, 0, 0.65) : ease(t, 0.24, 0.65));
  return raise('팔꿈치를 굽혀 어깨 아래로 짧게 열기', lift, 43 + 48 * curl);
}

// At the last wide stance both feet stay planted throughout all three
// pulses. On the way back the trailing foot catches up before reversing.
function pulseSteps(t: number, back: boolean) {
  if (back && t > 0.77) return 4 - 0.5 * ease(t, 0.77, 0.92);
  if (back) return (4 * t) / 0.77;
  // Ease out the lateral weight transfer before the first pulse.
  const phase = 3.59 * Math.min(1, t / 0.8);
  return phase - Math.max(0, phase - 3.41) ** 2 / 0.36;
}
type Walk = 'walk' | 'ring' | 'turn' | 'pulse';
function walk(t: number, mode: Walk, back = false): Pose {
  const pulse = mode === 'pulse',
    ring = mode === 'ring',
    turn = mode === 'turn';
  const n = 4;
  const stride = 0.144,
    width = 0.108;
  const phase = pulse ? pulseSteps(t, back) : n * Math.min(1, turn ? t / 0.8 : t);
  const step = Math.min(n - 1, Math.floor(phase));
  const u = phase - step;
  const start = (step - n / 2) * stride;
  const leading = ease(u, 0.145, 0.43);
  const trailing = ease(u, 0.57, 0.855);
  const press = pulse ? ease(t, back ? 0.928 : 0.81, 1) : 0;
  // Shift the weight onto the stationary foot before lifting the other.
  const x =
    start -
    0.064 * ease(u, 0, 0.19) +
    (stride + 0.128) * ease(u, 0.28, 0.72) -
    0.064 * ease(u, 0.81, 1);
  const yaw = turn ? rad(19) * ease(t, 0.8, 1) : 0;
  const torso = spine(
    [x, 0.106, 0.811],
    [x, -0.005, 1.22],
    [Math.sin(yaw), -Math.cos(yaw), -0.27],
    [x, 0.052, 1.017],
    [1, 0, 0],
  );
  const { front, right, hip } = bodyFrame(torso);
  const foot = (sign: -1 | 1, progress: number) => {
    const place = start + sign * width + stride * progress;
    const height = ankle + 0.036 * Math.sin(Math.PI * progress) ** 2;
    const knee = (place - hip(sign)[0]) * 1.85 + sign * (0.045 + 0.125 * press);
    return end([place, 0, height], [knee, -1, 0.19], [0, -1, 0]);
  };
  const center = plus(torso.chest, scale(front, ring ? 0.365 : 0.281));
  const hand = (sign: -1 | 1) =>
    end(
      plus(center, scale(right, sign * (ring ? 0.15 : 0.103))),
      [sign * 0.34, 0, -1],
      plus(front, scale(right, -sign * 0.08)),
    );
  const label = ring
    ? '가슴 앞에 링을 들고 옆으로 네 걸음'
    : turn
      ? '옆으로 네 걸음 간 뒤 가슴만 살짝 돌리기'
      : pulse
        ? '옆으로 딛고 두 무릎으로 밴드를 작게 밀기'
        : '밴드를 유지하며 옆으로 네 걸음 갔다 돌아오기';
  return {
    ...pose(
      label,
      'rFoot',
      ['glutes', 'quads', 'core'],
      torso,
      [foot(-1, trailing), foot(1, leading)],
      [hand(-1), hand(1)],
    ),
    lGrip: ring ? 'post' : undefined,
    rGrip: ring ? 'post' : undefined,
    propPlacement: ring ? 'hands' : 'thighs',
    ...(pulse ? { traceJoint: 'rKnee' as const } : {}),
  };
}
export const matStandingTracks = {
  'world-mat-loopband-monster-walk': { draw: (t) => walk(t, 'walk') },
  'world-mat-loopband-monster-walk--var-circle': { draw: (t) => walk(t, 'ring') },
  'world-mat-loopband-monster-walk--var-rotation': { draw: (t) => walk(t, 'turn') },
  'world-mat-loopband-monster-walk--var-pulse': {
    draw: (t, b) => walk(t, 'pulse', b),
    alternateReturn: true,
  },
  'world-mat-toningball-standing-arm-circles': { draw: armCircle, alternateReturn: true },
  'world-mat-toningball-standing-arm-circles--var-pulse': {
    draw: lowCircle,
    alternateReturn: true,
  },
  'world-mat-fusion-athletic-toningball-upper-combo': {
    draw: combo,
    alternateReturn: true,
    timing: ['pulse', 'hold'],
  },
  'world-mat-fusion-athletic-toningball-upper-combo--var-prep': {
    draw: shortLift,
    alternateReturn: true,
  },
} satisfies Record<string, LessonTrack>;
