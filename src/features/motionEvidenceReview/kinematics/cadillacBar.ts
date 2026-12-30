import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  blend,
  bodyFrame,
  cadillacPushThroughBarPos,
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
import { armsOnBed } from './ground';
import { BED } from './cadillac';

const floor = 0.061;
function standingBar(t: number, roll: boolean): Pose {
  const p = ease(t);
  const angle = rad(roll ? 4 + 44 * p : 1);
  const x = -1.38 - (roll ? 0.049 * p : 0);
  const z = 0.836 - (roll ? 0.047 * p : 0);
  const torso = spine(
    [x, 0, z],
    [x + 0.423 * Math.sin(angle), 0, z + 0.423 * Math.cos(angle)],
    [Math.cos(angle), 0, -Math.sin(angle)],
    [x + 0.104 * Math.sin(angle), 0, z + 0.209 * Math.cos(angle)],
  );
  const feet = symmetric(
    end(
      [-1.367, roll ? 0.115 : 0.048, floor],
      [1, roll ? 0.03 : 0.34, 0],
      [1, roll ? 0.037 : 0.472, -0.28],
    ),
  );
  const theta = rad(roll ? 17 + 55 * p : 19 + 58 * p);
  const hand = longArm(
    bodyFrame(torso).shoulder(1),
    [Math.cos(theta), 0.066, -Math.sin(theta)],
    [-0.29, 1, -0.35],
    [0.9, 0, -0.25],
  );
  return {
    ...pose(
      roll
        ? '바를 누르며 등 위쪽부터 천천히 말아 내리기'
        : '두 발을 V자로 두고 바를 허벅지 쪽으로 당기기',
      'rHand',
      roll ? ['back', 'core'] : ['shoulders', 'back'],
      torso,
      feet,
      symmetric(hand),
    ),
    rolldownBar: [hand.at[0], hand.at[2]],
    rolldownBarAnchorX: -1.05,
  };
}

function cat(t: number): Pose {
  const p = ease(t);
  const curve = ease(t, 0, 0.52) - ease(t, 0.52, 1);
  const pelvis: Vec3 = [0.033, 0, BED + 0.448];
  const torso = spine(
    pelvis,
    [0.046 + 0.279 * p, 0, BED + 0.868 - 0.132 * p - 0.038 * curve],
    [1, 0, -0.86 * p],
    [0.04 + 0.135 * p - 0.087 * curve, 0, BED + 0.651 - 0.05 * p],
  );
  const pushthroughDeg = blend(23, -9, p);
  const [x, z] = cadillacPushThroughBarPos(pushthroughDeg);
  const feet = symmetric(end([-0.356, 0.086, BED + 0.059], [1, 0, -1], [-1, 0, -0.16]));
  const hands = symmetric(end([x, 0.158, z], [-0.05, 0.83, -0.74], [0.94, 0, -0.21]));
  return {
    ...pose(
      '무릎 위에 골반을 둔 채 등을 둥글게 말고 바 밀어내기',
      'rHand',
      ['core', 'back', 'shoulders'],
      torso,
      feet,
      hands,
    ),
    pushthroughDeg,
  };
}

function mermaid(t: number): Pose {
  const p = ease(t);
  const torso = spine(
    [0.152, 0.075, BED + 0.099],
    [0.152 + 0.138 * p, 0.075, BED + 0.527 - 0.053 * p],
    [0, -1, 0],
    [0.153 + 0.027 * p, 0.075, BED + 0.31 - 0.021 * p],
    [1, 0, 0],
  );
  const { shoulder } = bodyFrame(torso);
  const pushthroughDeg = blend(1, -17, p);
  const [x, z] = cadillacPushThroughBarPos(pushthroughDeg);
  const legs: Pair = [
    end([0.06, -0.225, BED + 0.064], [-1, -0.044, 0.4], [0.52, -0.26, 0.65]),
    end([0.257, -0.222, BED + 0.064], [1, -0.044, 0.4], [-0.52, -0.26, 0.65]),
  ];
  const angle = rad(16 + 96 * p);
  const free = longArm(shoulder(-1), [-Math.cos(angle), -0.09, Math.sin(angle)], [0, 1, 0.15]);
  const grip = end([x, 0.058, z], [0.34, 0.58, -1], [1, 0, -0.14]);
  return {
    ...pose(
      '한 손으로 바를 밀어 올리며 반대쪽 팔을 머리 위로 길게 넘기기',
      'lHand',
      ['obliques', 'shoulders'],
      torso,
      legs,
      [free, grip],
    ),
    pushthroughDeg,
  };
}

function standingPush(t: number, wave: boolean): Pose {
  const p = ease(t);
  const curve = wave ? Math.sin(Math.PI * p) : 0;
  const x = 1.308 + (wave ? 0.067 : 0.079) * p;
  const z = 0.828 - (wave ? 0.074 : 0.206) * p;
  const hinge = rad(4 + (wave ? 39 : 34) * p);
  const torso = spine(
    [x, 0, z],
    [x - 0.422 * Math.sin(hinge), 0, z + 0.422 * Math.cos(hinge) - 0.047 * curve],
    [-Math.cos(hinge), 0, -Math.sin(hinge)],
    [x - 0.176 * Math.sin(hinge) + 0.067 * curve, 0, z + 0.214 * Math.cos(hinge)],
  );
  const feet = symmetric(end([1.307, -0.128, floor], [-1, -0.13, 0], [-1, 0, -0.32]));
  const pushthroughDeg = blend(-26, wave ? -8 : -17, p);
  const [bx, bz] = cadillacPushThroughBarPos(pushthroughDeg);
  const hands = symmetric(end([bx, -0.154, bz], [0.33, -1, -0.62], [-1, 0, -0.25]));
  return {
    ...pose(
      wave
        ? '등을 둥글게 말아 바를 밀고 가슴을 길게 펴기'
        : '두 발은 바닥에 두고 바를 누르며 엉덩이를 뒤로 보내기',
      'pelvis',
      wave ? ['back', 'core'] : ['quads', 'glutes', 'shoulders'],
      torso,
      feet,
      hands,
    ),
    pushthroughDeg,
  };
}

function swan(t: number): Pose {
  const p = ease(t);
  const first = ease(t, 0, 0.303) - ease(t, 0.322, 0.615);
  const second = ease(t, 0.651, 1);
  const torso = spine(
    [-0.042, 0, BED + 0.096],
    [0.339 + 0.031 * p, 0, BED + 0.286 - 0.056 * p],
    [0.32, 0, -1],
    [0.167, 0, BED + 0.119],
  );
  const { hip, shoulder } = bodyFrame(torso);
  const legs = symmetric(longLeg(hip(1), [-1, 0.058, 0.057 + 0.17 * p], [0, 0.1, -1]));
  const pushthroughDeg = blend(3, 11, p);
  const [x, z] = cadillacPushThroughBarPos(pushthroughDeg);
  const reach = (s: number, open: number) =>
    end(
      mix([x, s * 0.148, z], plus(shoulder(s), [0.031, s * 0.524, 0.029]), open),
      [-0.77, s * 0.18, 0.24],
      [1 - open, s * open, 0.027],
    );
  return {
    ...pose(
      '한 손은 바에 두고 반대쪽 팔을 옆으로 번갈아 펼치기',
      'lHand',
      ['back', 'shoulders', 'glutes'],
      torso,
      legs,
      [reach(-1, second), reach(1, first)],
    ),
    pushthroughDeg,
  };
}

function parakeet(t: number): Pose {
  const p = ease(t);
  const pushthroughDeg = blend(21, -24, p);
  const [x, z] = cadillacPushThroughBarPos(pushthroughDeg);
  const torso = spine(
    [0.139, 0, BED + 0.364],
    [-0.189, 0, BED + 0.109],
    [-0.61, 0, 1],
    [-0.031, 0, BED + 0.226],
  );
  const angle = rad(-18 + 46 * p);
  const forward: Vec3 = [Math.cos(angle), 0, Math.sin(angle)];
  const up: Vec3 = [-Math.sin(angle), 0, Math.cos(angle)];
  // Top spring, arches cupping the bar. The point on the sole is 91mm
  // forward of the ankle and 37mm below its local longitudinal axis.
  const ankle = plus([x, 0.112, z], plus(scale(forward, -0.091), scale(up, 0.037)));
  const legs = symmetric(end(ankle, [-0.54, 0.039, 1], forward));
  return {
    ...pose(
      '발바닥으로 바를 감싸고 골반 높이를 유지하며 무릎 펴기',
      'rFoot',
      ['glutes', 'back', 'core'],
      torso,
      legs,
      armsOnBed(torso, BED),
    ),
    pushthroughDeg,
  };
}

function framePlie(t: number): Pose {
  const p = ease(t);
  const torso = spine(
    [1.449, -0.129, 0.909 - 0.196 * p],
    [1.449, -0.136, 1.335 - 0.196 * p],
    [0, -1, 0],
  );
  const { shoulder } = bodyFrame(torso);
  const foot = (s: number) =>
    end([1.449 + s * 0.163, -0.126, 0.141], [s * 0.92, -0.6, 0], [s * 0.31, -0.37, -1]);
  const grip = end([1.05, -0.31, 1.183], [0.23, 0.21, -1], [-1, -0.18, 0.14]);
  const free = longArm(shoulder(1), [1, -0.082, -0.13], [0, 0.96, -0.26]);
  return pose(
    '한 손은 기둥에 두고 뒤꿈치를 든 채 양 무릎을 열어 앉기',
    'pelvis',
    ['adductors', 'glutes', 'quads'],
    torso,
    [foot(-1), foot(1)],
    [grip, free],
  );
}

function arabesque(t: number): Pose {
  const p = ease(t);
  const pulse = Math.sin(Math.PI * 3 * ease(t, 0.48, 1)) ** 2;
  const torso = spine([1.47, 0, 0.806], [1.264, 0, 1.178], [-1, 0, -0.56]);
  const { hip } = bodyFrame(torso);
  const support = end([1.419, 0.086, floor], [-1, 0, 0], [-1, 0, -0.31]);
  const kick = longLeg(hip(1), [1, -0.05, -0.76 + 0.938 * p + 0.063 * pulse], [-0.71, -0.08, -1]);
  const hands = symmetric(end([1.05, -0.31, 1.161], [0.031, -0.249, -1], [-1, -0.05, -0.12]));
  return pose(
    '양손으로 기둥을 잡고 한 다리를 뒤로 들어 짧게 세 번 더 뻗기',
    'rFoot',
    ['glutes', 'back', 'core'],
    torso,
    [support, kick],
    hands,
  );
}

function attitude(t: number): Pose {
  const p = ease(t);
  const torso = spine([1.449, -0.129, 0.83], [1.449, -0.129, 1.254], [0, -1, 0]);
  const { hip, shoulder } = bodyFrame(torso);
  const support = end([1.363, -0.129, floor], [0.024, -1, 0], [0, -1, -0.29]);
  const radius = 0.319 + 0.219 * p;
  const arc = rad(-99 + 105 * p);
  const sweep = end(
    plus(hip(1), [0.005 + 0.122 * p, radius * Math.cos(arc), radius * Math.sin(arc)]),
    [1, -0.28, -0.68 * p],
    [-0.88 + 0.98 * p, -0.12 + 1.046 * p, -0.46 + 0.791 * p],
  );
  const grip = end([1.05, -0.31, 1.177], [0, 0.11, -1], [-1, 0, 0.13]);
  const angle = rad(64 - 55 * p);
  const reach = longArm(shoulder(1), [Math.cos(angle), -0.218, Math.sin(angle)], [0, 1, -0.28]);
  return pose(
    '발끝을 무릎 안쪽에서 뒤로 보내며 굽힌 다리 들기',
    'rFoot',
    ['glutes', 'adductors', 'core'],
    torso,
    [support, sweep],
    [grip, reach],
  );
}

function standingRow(t: number): Pose {
  const p = ease(t);
  const angle = rad(39 - 35 * p);
  const pelvis: Vec3 = [-1.736 + 0.019 * p, 0, 0.799 + 0.037 * p];
  const torso = spine(pelvis, plus(pelvis, [0.424 * Math.sin(angle), 0, 0.424 * Math.cos(angle)]), [
    Math.cos(angle),
    0,
    -Math.sin(angle),
  ]);
  const { hip, shoulder } = bodyFrame(torso);
  const support = end([-1.708, -0.086, floor], [1, 0, 0], [1, 0, -0.31]);
  const leg = longLeg(
    hip(1),
    [-0.89 + 0.34 * p, 0, -0.56 - 0.36 * p],
    [1, 0, -0.48],
    [0.46 + 0.34 * p, 0, -0.71],
  );
  const hands = symmetric(
    end(
      plus(shoulder(1), [0.309 - 0.153 * p, 0.076, -0.224 + 0.15 * p]),
      [-1, 0.45, -0.76],
      [1, 0, -0.124],
    ),
  );
  return {
    ...pose(
      '한 발로 균형을 잡고 몸을 세우며 두 팔꿈치를 뒤로 당기기',
      'rHand',
      ['back', 'core', 'glutes'],
      torso,
      [support, leg],
      hands,
    ),
    armSpringsFrom: [-1.05, 1.227],
  };
}

export const cadillacBarTracks = {
  'world-cadillac-rollback-standing-chest-expansion': (t) => standingBar(t, false),
  'world-cadillac-pushthrough-cat-stretch': cat,
  'world-cadillac-pushthrough-mermaid': mermaid,
  'world-cadillac-pushthrough-standing-squat': (t) => standingPush(t, false),
  'world-cadillac-pushthrough-parakeet': parakeet,
  'world-cadillac-pushthrough-swan-dive': swan,
  'world-cadillac-cadillac-standing-rolldown': (t) => standingBar(t, true),
  'world-cadillac-fusion-barre-cadillac-plie-releve': framePlie,
  'world-cadillac-fusion-barre-cadillac-arabesque-pulse': arabesque,
  'world-cadillac-fusion-barre-cadillac-attitude-passe': attitude,
  'world-cadillac-fusion-athletic-cadillac-single-leg-hinge-row': standingRow,
  'world-cadillac-fusion-mobility-cadillac-spinal-wave': (t) => standingPush(t, true),
} satisfies Record<string, Track>;
