import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  bentLeg,
  bodyFrame,
  ease,
  end,
  longArm,
  longLeg,
  mix,
  plus,
  pose,
  rad,
  scale,
  spine,
  symmetric,
  type Pair,
  type Pose,
  type Track,
} from './pose';
import { xz } from './ground';

// Position each support in the actual barrel's circular section. Positive
// angles run towards the clear end of the frame, away from the ladder.
function arch(angle: number, clearance: number, lane: number): Vec3 {
  return [
    -0.3 - (0.33 + clearance) * Math.sin(angle),
    lane,
    0.55 + (0.33 + clearance) * Math.cos(angle),
  ];
}

export function ballet(t: number, side: boolean): Pose {
  const p = ease(t);
  const a = rad(3 + (side ? 35 : 47) * p);
  const bend = side ? 0 : ease(t, 0.61, 1);
  const x = side ? -1.15 : -1.064;
  const pelvis: Vec3 = [x, 0, 0.836];
  const chest = plus(pelvis, [0.423 * Math.sin(a), 0, 0.423 * Math.cos(a) - 0.042 * bend]);
  const torso = spine(
    pelvis,
    chest,
    side ? [0, -1, 0] : [Math.cos(a), 0, -Math.sin(a)],
    plus(mix(pelvis, chest, 0.5), [-0.071 * bend, 0, 0.03 * bend]),
    side ? [1, 0, 0] : [0, 1, 0],
  );
  const { hip, shoulder } = bodyFrame(torso);
  const planted = end(
    [hip(-1)[0], hip(-1)[1], 0.061],
    side ? [0, -1, 0] : [1, 0, 0],
    side ? [0, -1, -0.23] : [1, 0, -0.23],
  );
  const heel = end(
    arch(0, 0.062, side ? 0 : 0.086),
    side ? [0, -1, 0.12] : [-0.17, 0.04, 1],
    side ? [0, -0.88, 0.41] : [0.16, 0, 1],
  );
  const sweep = rad(118 - 67 * p);
  const reach = rad(-42 + 25 * p);
  const arms: Pair = side
    ? [
        longArm(shoulder(-1), xz(sweep), [0, 1, 0.16]),
        longArm(shoulder(1), [1, -.64, -.61 + .52 * p], [0, -.8, .13], [1, -.37, -.11]),
      ]
    : symmetric(longArm(shoulder(1), plus(xz(reach), [0, .18, 0]), [-.07, 1, -.21], [1, .023, -.16]));
  return pose(
    side
      ? '옆으로 뻗은 다리를 바렐에 대고 반대쪽 팔을 귀 옆으로 넘기기'
      : '뒤꿈치를 바렐 위에 올리고 등부터 길게 뻗어 상체 숙이기',
    'chest',
    side ? ['adductors', 'obliques'] : ['glutes', 'back'],
    torso,
    [planted, heel],
    arms,
  );
}

function backFoot(t: number, squat: boolean): Pose {
  const p = ease(t);
  const x = squat ? -1.167 + 0.068 * p : -0.991 - 0.035 * p;
  const z = squat ? 0.801 - 0.212 * p : 0.81 - 0.068 * p;
  const hinge = rad(squat ? 4 + 16 * p : 6 - 3 * p);
  const torso = spine(
    [x, 0, z],
    [x - 0.428 * Math.sin(hinge), 0, z + 0.428 * Math.cos(hinge)],
    [-Math.cos(hinge), 0, -Math.sin(hinge)],
  );
  const planted = end([squat ? -1.343 : -1.098, 0.086, 0.061], [-1, 0, 0], [-1, 0, -0.29]);
  const angle = rad(squat ? 58 : 43);
  const tangent = xz(angle);
  const ankle = plus(arch(angle, 0.038, -0.086), scale(tangent, -0.086));
  const raised = end(ankle, [-0.071, -0.06, -1], tangent);
  const arms = symmetric(
    longArm(
      bodyFrame(torso).shoulder(1),
      squat ? [-0.49 - 0.51 * p, -0.12, -0.88 + 0.92 * p] : [-0.24, -1, 0.075 + 0.168 * p],
      [0, -0.69, -0.74],
    ),
  );
  return pose(
    squat
      ? '뒷발등을 낮은 곡면에 대고 앞발로 버티며 천천히 앉기'
      : '발등을 뒤쪽 곡면에 얹고 앞무릎을 굽히며 가슴 열기',
    'pelvis',
    ['glutes', 'quads', 'core'],
    torso,
    [planted, raised],
    arms,
  );
}

function rollDown(t: number): Pose {
  const p = ease(t);
  const bow = Math.sin(Math.PI * p);
  const a = rad(78 * p);
  const pelvis: Vec3 = [-1.192, 0, 0.836];
  const chest = plus(pelvis, [0.421 * Math.sin(a), 0, 0.421 * Math.cos(a)]);
  const torso = spine(
    pelvis,
    chest,
    [Math.cos(a), 0, -Math.sin(a)],
    plus(mix(pelvis, chest, 0.5), [-0.071 * bow, 0, 0.083 * p]),
  );
  const legs = symmetric(end([-1.192, 0.086, 0.061], [1, 0, 0], [1, 0, -0.27]));
  const d = 0.529 - 0.076 * p;
  const arm = rad(-79 * (1 - p) + 17 * bow - 1.1 * p);
  const hand = plus(bodyFrame(torso).shoulder(1), plus(scale(xz(arm), d), [0, .062, 0]));
  const arms = symmetric(
    end(hand, [0, 1, 0.24], [0.29 + 0.71 * p, 0, -1 + 0.92 * ease(p, 0, 0.56)]),
  );
  return pose(
    '발바닥을 고정하고 등을 위에서부터 말아 양손으로 바렐 짚기',
    'rHand',
    ['core', 'back'],
    torso,
    legs,
    arms,
  );
}

// Face the side of the arch to clear its timber base. The supported shins
// keep the same knee and ankle contacts throughout the posterior hip shift.
function opening(t: number): Pose {
  const p = ease(t);
  const a = rad(2 + 23 * p),
    b = rad(34 + 32 * p);
  const pelvis: Vec3 = [-0.3, -0.879 - 0.4 * Math.sin(a), 0.05 + 0.4 * Math.cos(a)];
  const torso = spine(pelvis, plus(pelvis, [0, 0.423 * Math.sin(b), 0.423 * Math.cos(b)]), [
    0,
    Math.cos(b),
    -Math.sin(b),
  ]);
  const leg = (side: number) =>
    end(
      [-0.3 - side * 0.086, -0.879 - Math.sqrt(0.39 ** 2 - 0.009 ** 2), 0.059],
      [0, 1, -1],
      [0, -1, -0.16],
    );
  const arm = (side: number) =>
    end(arch(side * rad(23), 0.038, -0.259), [-side, -0.09, 0.24], [-side * 0.085, 1, -0.14]);
  return pose(
    '손은 바렐에 두고 엉덩이를 뒤꿈치 쪽으로 보내 가슴 열기',
    'pelvis',
    ['back', 'shoulders', 'core'],
    torso,
    [leg(-1), leg(1)],
    [arm(-1), arm(1)],
  );
}

function glute(t: number, pulse: boolean): Pose {
  const p = ease(t);
  const torso = spine([-0.738, 0, 0.825], [-0.343, 0, 0.979], [0.34, 0, -1], [-0.56, 0, 0.952]);
  const { hip } = bodyFrame(torso);
  const support = end([-0.827, -0.086, 0.061], [1, 0, 0], [1, 0, -0.29]);
  const beat = Math.sin(3.5 * Math.PI * ease(t, 0.19, 1)) ** 2;
  const a = rad(180 + (pulse ? 29 - 27 * ease(t, 0, 0.36) - 6 * beat : 57 - 64 * p));
  const working = pulse
    ? bentLeg(hip(1), [Math.cos(a), 0.28, Math.sin(a)], xz(a - rad(30)), xz(a - rad(21)))
    : longLeg(hip(1), xz(a), [0, 0.12, -1]);
  const hands = symmetric(end(arch(rad(31), 0.003, 0.306), [-0.53, 1, 0.09], [0.17, -0.055, -1]));
  return pose(
    pulse
      ? '무릎을 굽혀 바깥으로 열고 뒤꿈치를 천장 쪽으로 짧게 들기'
      : '바렐을 양손으로 잡고 한쪽 다리를 뒤로 길게 들어 올리기',
    'rFoot',
    ['glutes', 'core', 'back'],
    torso,
    [support, working],
    hands,
  );
}

function pigeon(t: number): Pose {
  const a = rad(15 + 31 * ease(t));
  const pelvis: Vec3 = [-0.3, -0.524, 0.827];
  const torso = spine(pelvis, plus(pelvis, [0, 0.428 * Math.sin(a), 0.428 * Math.cos(a)]), [
    0,
    Math.cos(a),
    -Math.sin(a),
  ]);
  const legs: Pair = [
    end([-0.214, -0.608, 0.061], [0, 1, 0], [0, 1, -0.29]),
    bentLeg(
      bodyFrame(torso).hip(1),
      [-0.139, 0.353, 0.126],
      [0.384, 0.037, -0.049],
      [1, 0.079, 0.12],
    ),
  ];
  const arm = (side: number) =>
    end(arch(side * rad(side === -1 ? 54 : 42), 0.036, -0.223), [-side, -0.25, 0.09], [0, 1, -0.066]);
  return pose(
    '정강이를 곡면에 가로로 대고 골반을 수평으로 두며 가슴 내밀기',
    'chest',
    ['glutes', 'adductors', 'back'],
    torso,
    legs,
    [arm(-1), arm(1)],
  );
}

export const barrelBalanceTracks = {
  'world-barrel-barrel-ballet-stretch-front': (t) => ballet(t, false),
  'world-barrel-barrel-ballet-stretch-side': (t) => ballet(t, true),
  'world-barrel-barrel-ballet-stretch-back': (t) => backFoot(t, false),
  'world-barrel-barrel-standing-rolldown': rollDown,
  'world-barrel-barrel-chest-opener-kneeling': opening,
  'world-barrel-barrel-glute-kickback': (t) => glute(t, false),
  'world-barrel-fusion-barre-barrel-attitude-pulse': (t) => glute(t, true),
  'world-barrel-fusion-athletic-barrel-bulgarian-squat': (t) => backFoot(t, true),
  'world-barrel-fusion-mobility-barrel-pigeon-release': pigeon,
} satisfies Record<string, Track>;
