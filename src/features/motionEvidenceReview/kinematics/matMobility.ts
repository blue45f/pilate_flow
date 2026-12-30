import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  bentArm,
  bentLeg,
  blend,
  bodyFrame,
  ease,
  end,
  longArm,
  longLeg,
  minus,
  mix,
  plus,
  pose,
  sagittalHinge,
  rad,
  sagittalLeg,
  scale,
  spine,
  supine,
  symmetric,
  type Pair,
  type Pose,
  type Track,
} from './pose';
import { MAT_TOP as mat, prone, quadruped, xz } from './ground';

function scissors(t: number): Pose {
  const p = ease(t);
  const torso = supine(0.026, mat, 1);
  const { hip } = bodyFrame(torso);
  const legs: Pair = [
    sagittalLeg(hip(-1), rad(91 - 66 * p)),
    sagittalLeg(hip(1), rad(25 + 66 * p)),
  ];
  // The leading hand releases before the knees cross. Both hands meet the
  // new high shin from opposite sides rather than passing through it.
  const transfer = ease(t, 0.12, 0.88);
  const x = 0.031 - 0.012 * Math.sin(Math.PI * transfer);
  const reach = (side: number) =>
    end(
      [
        x,
        blend(-0.086, 0.086, transfer) + side * 0.078,
        mat + 0.455 + 0.036 * (1 - Math.sin(Math.PI * transfer)),
      ],
      [-0.18, side, -0.64],
      [-0.16, -0.47 * side, 1],
    );
  return pose(
    '가슴 높이를 유지하고 위로 뻗은 다리를 바꿔 잡기',
    'rFoot',
    ['core', 'quads'],
    torso,
    legs,
    [reach(-1), reach(1)],
  );
}

function swanDive(t: number): Pose {
  const p = ease(t);
  const torso = prone(0.078 - 0.066 * p, mat, 1 - 0.91 * p);
  const { hip, shoulder } = bodyFrame(torso);
  const legs = symmetric(longLeg(hip(1), xz(rad(5 + 19 * p)), [0, -0.07, -1]));
  const arms = symmetric(longArm(shoulder(1), [-1, -0.105, 0.17 - 0.23 * p], [0.03, -0.9, 0.32]));
  return pose(
    '양팔을 앞으로 뻗고 가슴이 내려올 때 두 다리 들어 올리기',
    'rFoot',
    ['back', 'glutes', 'shoulders'],
    torso,
    legs,
    arms,
  );
}

function roll(t: number, action: 'roll' | 'teaser' | 'circle'): Pose {
  const ring = action !== 'teaser';
  const legsUp = action !== 'roll';
  const p = ease(t, 0, action === 'circle' ? 0.73 : 1);
  const incline = rad(3.1 + (legsUp ? 51 : 86) * p);
  const curl = Math.sin(p * Math.PI);
  const pelvis: Vec3 = [-0.145, 0, mat + 0.071];
  const torso = spine(
    pelvis,
    plus(pelvis, [-0.421 * Math.cos(incline), 0, 0.019 + 0.414 * Math.sin(incline)]),
    [Math.sin(incline), 0, Math.cos(incline)],
    plus(pelvis, [
      -0.214 * Math.cos(incline) - 0.061 * curl,
      0,
      Math.max(0.013, 0.201 * Math.sin(incline) - 0.044 * curl),
    ]),
  );
  const { hip, shoulder } = bodyFrame(torso);
  const angle = rad(-2.75 + (legsUp ? 44 * p : 0));
  const leg = longLeg(
    hip(1),
    xz(angle),
    [-Math.sin(angle), 0.03, Math.cos(angle)],
    [Math.cos(angle + 0.34 * (1 - p)), 0, Math.sin(angle) + (legsUp ? 0.05 : 0.94)],
  );
  const pump = action === 'circle' ? Math.sin(3 * Math.PI * ease(t, 0.73, 1)) ** 2 : 0;
  const elevation = rad(112 - (action === 'circle' ? 83 : legsUp ? 104 : 122) * p);
  const arm = ring
    ? end(
        plus(shoulder(1), [
          0.512 * Math.cos(elevation),
          0.011 - 0.014 * pump,
          0.512 * Math.sin(elevation),
        ]),
        [-0.3, 0.83, -0.56],
        [0.7, -0.12, 0.66],
      )
    : longArm(shoulder(1), xz(elevation), [-0.15, 1, -0.25]);
  return pose(
    action === 'roll'
      ? '뒤꿈치는 고정하고 링을 앞으로 보내며 일어나기'
      : ring
        ? '상체와 다리를 들어 올려 링을 세 번 눌렀다 풀기'
        : '팔과 다리를 함께 들어 균형 잡고 같은 속도로 내려오기',
    'chest',
    ['core', 'quads', 'adductors'],
    torso,
    symmetric(leg),
    symmetric(arm),
  );
}

function circlePress(t: number): Pose {
  const p = ease(t);
  const torso = spine([-0.12, 0, mat + 0.071], [-0.12, 0, mat + 0.504], [1, 0, 0]);
  const feet = symmetric(end([0.468, 0.042, mat + 0.037], [0, 1, 0.07], [0.27, -0.3, 1]));
  const hands = symmetric(
    end(
      [0.163 + 0.148 * p, 0.166 - 0.019 * p, mat + 0.477 + 0.033 * p],
      [-0.13, 1, -0.51],
      [0.89, -0.08, 0.36],
    ),
  );
  return pose(
    '두 손바닥으로 링을 누르며 가슴 앞에서 팔 뻗기',
    'rHand',
    ['shoulders', 'core'],
    torso,
    feet,
    hands,
  );
}

// Solve the shoulder at the intersection of the torso and arm reaches. The
// wrist and toe supports stay fixed through the plank, pike and spinal wave.
function pike(t: number, wave: boolean): Pose {
  const p = wave ? 1 - ease(t) : ease(t);
  const ripple = wave ? Math.sin(Math.PI * t) ** 2 : 0;
  const foot: Vec3 = [0.588, -0.086, mat + 0.136];
  const hand: Vec3 = [-0.55, -0.15, mat + 0.035];
  const incline = rad(20 + 28 * p);
  const pelvis: Vec3 = [
    foot[0] - 0.778 * Math.cos(incline),
    0,
    foot[2] + 0.778 * Math.sin(incline),
  ];
  const chest = sagittalHinge(pelvis, hand, 0.425 - ripple * 0.018, 0.531, -1);
  const torso = spine(
    pelvis,
    chest,
    [0, 0, -1],
    plus(mix(pelvis, chest, 0.5), [0, 0, 0.062 * ripple]),
  );
  const feet = symmetric(end(foot, [-0.6, 0, -1], [0.31, 0, -1]));
  const hands = symmetric(end(hand, [0.8, -0.61, -0.29], [-1, 0, -0.19]));
  return pose(
    wave
      ? '골반부터 등을 차례로 굴려 어깨를 손목 위로 보내기'
      : '손과 발끝을 짚고 골반을 천장으로 밀어 올리기',
    'pelvis',
    ['core', 'back', 'shoulders'],
    torso,
    feet,
    hands,
  );
}

function shell(t: number): Pose {
  const p = ease(t);
  const knee: Vec3 = [0.038, -0.103, mat + 0.05];
  const theta = rad(5 + 40 * p);
  // Reserve the lateral difference between the hip and the planted knee.
  const thigh = Math.sqrt(0.4 ** 2 - (knee[1] + 0.086) ** 2);
  const pelvis: Vec3 = [knee[0] + thigh * Math.sin(theta), 0, knee[2] + thigh * Math.cos(theta)];
  const chest: Vec3 = [pelvis[0] - 0.419, 0, pelvis[2] + 0.086 - 0.116 * p];
  const torso = spine(pelvis, chest, [0, 0, -1], plus(mix(pelvis, chest, 0.5), [0, 0, 0.066 * p]));
  const hip = bodyFrame(torso).hip(1);
  const shin: Vec3 = [Math.sqrt(0.39 ** 2 - 0.01 ** 2), 0, 0.01];
  const legs = symmetric(bentLeg(hip, minus(knee, hip), shin, [1, 0, -0.14]));
  // Let the palms slide along the mat while the hips move back.
  const dy = 0.011;
  const z = mat + 0.035;
  const reach = Math.sqrt(0.523 ** 2 - (chest[2] - z) ** 2 - dy ** 2);
  const arms = symmetric(end([chest[0] - reach, -0.15 - dy, z], [0.4, -1, 0.4], [-1, 0, -0.21]));
  return pose(
    '무릎을 대고 엉덩이를 뒤로 보내며 양팔 길게 뻗기',
    'pelvis',
    ['back', 'shoulders'],
    torso,
    legs,
    arms,
  );
}

function thread(t: number): Pose {
  const p = ease(t);
  const base = quadruped(mat, 'cat', 0);
  const turn = rad(43 * p);
  const torso = spine(
    base.pelvis,
    [-0.252, 0.042 * p, mat + 0.543 - 0.177 * p],
    [0, Math.sin(turn), -Math.cos(turn)],
    [-0.059, 0, mat + 0.476 - 0.039 * p],
    [0, -1, 0],
  );
  const moving = end(
    [blend(-0.255, -0.116, p), blend(-0.161, 0.28, p), mat + 0.035 + 0.025 * Math.sin(Math.PI * p)],
    [0.85, -0.54, -0.112],
    [-(1 - p), p, -0.16],
  );
  const fixed = end([-0.277, 0.158, mat + 0.035], [0.71, 0.87, 0.1], [-1, 0, -0.18]);
  return pose(
    '무릎과 왼손을 짚고 오른손을 반대쪽 팔 아래로 밀기',
    'rHand',
    ['obliques', 'shoulders'],
    torso,
    symmetric(end(base.rFoot, base.rKneePole, base.rFootForward)),
    [fixed, moving],
  );
}

function figureFour(t: number): Pose {
  const p = ease(t);
  const torso = supine(0.016, mat);
  const { hip } = bodyFrame(torso);
  const angle = rad(90 + 23 * p);
  const thigh = xz(angle);
  const shin = xz(angle - rad(97));
  const bent = bentLeg(hip(-1), thigh, shin, shin);
  const across = plus(hip(-1), plus(scale(thigh, 0.329), scale(xz(angle - Math.PI / 2), 0.063)));
  const crossed = end(across, [0.38, 1, 0.52], [-0.09, -0.76, 0.6]);
  const anchor = plus(hip(-1), plus(scale(thigh, 0.25), scale(xz(angle + Math.PI / 2), 0.047)));
  const grip = (side: number) =>
    end(plus(anchor, [0, side * 0.065, 0]), [0.05, side, -0.71], [0.9, -0.26 * side, 0.31]);
  return pose(
    '발목을 반대 허벅지에 얹고 두 손으로 허벅지 당기기',
    'lFoot',
    ['glutes', 'core'],
    torso,
    [bent, crossed],
    [grip(-1), grip(1)],
  );
}

function curtsy(t: number): Pose {
  const p = ease(t);
  const step = ease(t, 0, 0.72);
  const hipTravel = ease(t, 0.1, 1);
  const x = -0.047 - 0.089 * hipTravel;
  const z = mat + 0.814 - 0.208 * hipTravel;
  const torso = spine(
    [x, -0.047 * p, z],
    [x + 0.101 * hipTravel, -0.047 * p, z + 0.419 - 0.021 * p],
    [1, 0, -0.2 * p],
  );
  const { shoulder } = bodyFrame(torso);
  const foot = end([0, -0.092, mat + 0.045], [1, -0.062, 0], [1, 0, -0.21]);
  const cross = end(
    [
      -0.011 - 0.443 * step,
      0.115 - 0.362 * step,
      mat + 0.046 + 0.092 * step + 0.097 * Math.sin(step * Math.PI),
    ],
    [1, 0.83, 0],
    [1 - 0.59 * step, 0.14 * step, -0.23 - 0.77 * step],
  );
  const arm = (side: number) =>
    bentArm(
      shoulder(side),
      [0.134 + 0.22 * p, side * 0.28, -1],
      [0.53 + 0.55 * p, -0.257 * side, -0.79 + 1.44 * p],
      [0.72, 0.1 * side, -0.46 + 0.75 * p],
    );
  return pose(
    '앞발을 고정하고 반대 발을 대각선 뒤로 보내며 앉기',
    'pelvis',
    ['glutes', 'quads', 'core'],
    torso,
    [foot, cross],
    [arm(-1), arm(1)],
  );
}

function hingeRow(t: number): Pose {
  const p = ease(t, 0, 0.54);
  const sweep = ease(t, 0.56, 1);
  const torso = spine([-0.124, 0, mat + 0.76], [0.178, 0, mat + 1.062], [1, 0, -1]);
  const { shoulder } = bodyFrame(torso);
  const feet = symmetric(end([0, 0.117, mat + 0.048], [1, 0.03, 0], [1, 0, -0.24]));
  const hands = symmetric(
    bentArm(
      shoulder(1),
      [-0.22 - 0.78 * p, 0.24, -1 + 0.77 * p],
      [-0.04 - 0.81 * sweep, 0.021, -1 + 0.51 * sweep],
      [0.61 - 0.86 * sweep, 0, -1],
    ),
  );
  return {
    ...pose(
      '상체를 기울여 덤벨을 당긴 뒤 두 팔을 뒤로 펴기',
      'rHand',
      ['back', 'shoulders', 'core'],
      torso,
      feet,
      hands,
    ),
    withDumbbells: true,
  };
}

function mermaid(t: number): Pose {
  const bend = ease(t, 0, 0.69);
  const turn = ease(t, 0.58, 1);
  const pelvis: Vec3 = [0, 0, mat + 0.071];
  const torso = spine(
    pelvis,
    [0.045 * turn, 0.158 * bend, mat + 0.491 - 0.049 * bend - 0.059 * turn],
    [1, 0.63 * turn, -0.37 * turn],
    [0, 0.046 * bend, mat + 0.278 - 0.038 * turn],
    [0, 1, 0],
  );
  const { shoulder } = bodyFrame(torso);
  const feet = symmetric(end([0.622, 0.045, mat + 0.037], [0.3, 1, 0.074], [-0.27, -0.37, 1]));
  const support = end([0.062, 0.282, mat + 0.035], [-0.14, 0.95, -0.07], [1, 0.12, -0.17]);
  const arm = longArm(
    shoulder(-1),
    [0.12 + 0.83 * turn, -0.4 + 1.22 * bend, 1 - 0.21 * bend - 0.88 * turn],
    [-1, -0.13, 0.02],
  );
  return pose(
    '두 좌골을 두고 옆으로 기울인 뒤 가슴을 바닥 쪽으로 돌리기',
    'lHand',
    ['obliques', 'back', 'shoulders'],
    torso,
    feet,
    [arm, support],
  );
}

function sideSupport(t: number, star: boolean): Pose {
  const p = ease(t);
  const turn = star ? 0 : rad(49 * p);
  const pelvicTilt = rad(star ? 32.4 : 17);
  const right: Vec3 = [Math.sin(pelvicTilt), 0, Math.cos(pelvicTilt)];
  const pelvis: Vec3 = [-0.084, 0, mat + (star ? 0.462 + 0.004 * p : 0.339)];
  const chest: Vec3 = [
    -0.084 - 0.428 * Math.cos(pelvicTilt),
    -0.083 * Math.sin(turn),
    pelvis[2] + 0.428 * Math.sin(pelvicTilt) - 0.045 * Math.sin(turn),
  ];
  const torso = spine(
    pelvis,
    chest,
    [-Math.sin(turn) * right[0], -Math.cos(turn), -Math.sin(turn) * right[2]],
    mix(pelvis, chest, 0.5),
    right,
  );
  const { shoulder, hip } = bodyFrame(torso);
  const base = end([star ? 0.57 : 0.637, 0.015, mat + 0.05], [0, -1, -0.08], [0.29, -1, -0.18]);
  const lift = star
    ? longLeg(hip(1), [1, -0.097, -0.524 + 0.77 * p], [0, -1, 0.1])
    : end([0.636, -0.084, mat + 0.14], [0, -1, 0.11], [0.27, -1, -0.17]);
  const hand = star
    ? end([-0.536, 0.004, mat + 0.035], [0.7, 0.59, -0.14], [-0.1, -1, -0.16])
    : end([-0.574, -0.256, mat + 0.035], [0.021, 0.78, -1], [0, -1, -0.13]);
  const theta = rad(17 + 178 * p);
  const reach = star
    ? longArm(shoulder(1), [-0.04, -0.2, 1], [0.05, 1, 0.07])
    : longArm(shoulder(1), [0.18 + 0.24 * p, -Math.sin(theta), Math.cos(theta)], [0.97, 0, -0.22]);
  return pose(
    star
      ? '손바닥과 아래쪽 발로 버티며 위 다리를 길게 들기'
      : '골반은 정면에 두고 위팔을 몸 아래로 뻗기',
    star ? 'rFoot' : 'rHand',
    ['glutes', 'obliques', 'shoulders'],
    torso,
    [base, lift],
    [hand, reach],
  );
}

export const matMobilityTracks = {
  'world-mat-single-straight-leg-stretch': scissors,
  'world-mat-swan-dive': swanDive,
  'world-mat-teaser-three': (t) => roll(t, 'teaser'),
  'world-mat-star-side-plank': (t) => sideSupport(t, true),
  'world-mat-shell-stretch': shell,
  'world-mat-inverted-v-pike': (t) => pike(t, false),
  'world-mat-side-plank-thread-needle': (t) => sideSupport(t, false),
  'world-mat-standing-curtsy-lunge': curtsy,
  'world-mat-seated-mermaid-rotation': mermaid,
  'world-mat-figure-four-piriformis-stretch': figureFour,
  'world-mat-circle-chest-press': circlePress,
  'world-mat-circle-roll-up': (t) => roll(t, 'roll'),
  'world-mat-circle-teaser': (t) => roll(t, 'circle'),
  'world-mat-dumbbell-standing-row-hinge': hingeRow,
  'world-mat-fusion-mobility-thread-the-needle': thread,
  'world-mat-fusion-mobility-spinal-wave': (t) => pike(t, true),
} satisfies Record<string, Track>;
