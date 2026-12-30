import type { Vec3 } from '../universal3dExerciseRigs';
import {
  bentLeg, bodyFrame, ease, end, longArm, longLeg, mix, plus, pose, rad, scale, spine, symmetric,
  type Pose,
} from '../../features/motionEvidenceReview/kinematics/pose';

import { ballet } from '../../features/motionEvidenceReview/kinematics/barrelBalance';
import { ladder, ladderSwan, rungX, seatedInWell } from '../../features/motionEvidenceReview/kinematics/barrel';
import { xz } from '../../features/motionEvidenceReview/kinematics/ground';

// Same top rung as LbOakSlatRung_5 in the Blender and glTF ladder barrels.
// The instructor stands OUTSIDE the ladder facing the barrel. Both feet stay down.
const rung = [rungX(1.01), 0.158, 1.01] as const;
const feet = symmetric(end([0.83, -0.119, 0.072], [-1, -0.04, 0], [-1, -0.065, -0.15]));
const grip = end(rung, [0.2, 0.52, -1], [-1, 0, -0.16]);
const labels = {
  breathe: '양손은 사다리에 가볍게 두고 양발로 바닥을 느끼기',
  reach: '왼손을 고정하고 오른팔을 앞으로 뻗기',
  rotate: '두 발과 골반을 그대로 두고 가슴만 조금 돌리기',
  bend: '왼손을 짚고 오른팔을 길게 뻗어 옆구리 늘이기',
};

function standing(t: number, action: keyof typeof labels): Pose {
  const p = ease(t);
  const turn = action === 'rotate' ? rad(22 * p) : 0;
  const bend = action === 'bend' ? ease(t, 0.51, 1) : 0;
  const breath = action === 'breathe' ? p : 0;
  const front: Vec3 = [-Math.cos(turn), -Math.sin(turn), 0];
  const torso = spine(
    [0.826, 0, 0.846],
    [0.803 - 0.008 * breath, 0.084 * bend, 1.273 - 0.012 * bend + 0.007 * breath],
    front,
    [0.82, 0.012 * bend, 1.067],
    [0, -1, 0],
  );
  const { shoulder } = bodyFrame(torso);
  const angle = action === 'bend' ? rad(-78 + 165 * ease(t, 0, 0.78)) :
    action === 'reach' ? rad(-78 + 80 * p) : rad(-75);
  const direction: Vec3 = [
    -Math.cos(angle) * Math.cos(turn),
    -0.146 - Math.sin(turn) + 0.46 * bend,
    Math.sin(angle),
  ];
  const right = action === 'breathe'
    ? symmetric(grip)[0]
    : longArm(shoulder(1), direction, [0.16, -1, -0.16]);
  return {
    ...pose(
      labels[action],
      action === 'breathe' || action === 'rotate' ? 'chest' : 'rHand',
      action === 'breathe' ? ['core'] : ['obliques', 'shoulders'],
      torso, feet, [grip, right],
    ),
    lGrip: 'bar', rGrip: action === 'breathe' ? 'bar' : undefined,
  };
}

function ladderHeelRaise(t: number): Pose {
  // Pivot around both forefeet. Keep the top rung fixed as the ankles travel.
  const angle = rad(19 + 24 * ease(t));
  const foot: Vec3 = [-Math.cos(angle), -0.026, -Math.sin(angle)];
  const ankle = plus([0.681, -0.109, 0.022], scale(foot, -0.139));
  const raised = symmetric(end(ankle, [-1, -0.06, 0], foot));
  const pelvis: Vec3 = [ankle[0] - .012, 0, ankle[2] + .774];
  const torso = spine(pelvis, plus(pelvis, [-.054, 0, .42]), [-1, 0, -.13]);
  return {
    ...pose('고정된 가로대를 짚고 양쪽 뒤꿈치를 함께 들기', 'rFoot',
      ['glutes', 'core'], torso, raised, [grip, symmetric(grip)[0]]),
    lGrip: 'bar', rGrip: 'bar',
  };
}

export function climbTree(t: number, box = false): Pose {
  const p = ease(t);
  const a = rad(8 + 67 * p);
  const pelvis: Vec3 = box ? [0.162, 0, 0.737] : [-0.163, 0, 0.962];
  const chest = plus(pelvis, [-0.426 * Math.sin(a), 0, 0.426 * Math.cos(a)]);
  const torso = spine(pelvis, chest, [Math.cos(a), 0, Math.sin(a)],
    plus(mix(pelvis, chest, 0.5), [-0.026 * (1 - p), 0, -0.028 * p]));
  const { hip } = bodyFrame(torso);
  const thigh = xz(rad(67 + 31 * p));
  const shin = xz(rad(47 + 35 * p));
  const leg = bentLeg(hip(1), thigh, shin, shin);
  const knee = plus(hip(1), scale(thigh, 0.4));
  // Alternate hands instead of moving both at once. Each hand follows its
  // own side of the leg, passing the knee rather than crossing the thigh.
  const hand = (side: number) => {
    const start = side < 0 ? 0 : 0.22;
    const distance = 0.629 - 0.194 * ease(t, start, start + 0.29)
      - 0.165 * ease(t, start + 0.47, start + 0.76);
    const at = distance > 0.4
      ? plus(knee, scale(shin, distance - 0.4))
      : plus(hip(1), scale(thigh, distance));
    return end(plus(at, [-0.042, side * (.148 + .014 * ease(t, .39, .85) + .018 * Math.sin(Math.PI * ease(t, .225, .58)) ** 2), 0]), [-.1, side, -.68], [1, -side * .028, .14]);
  };
  const support = box ? end([0.858, -0.083, 0.443], [0, -0.03, 1], [-0.13, 0, 1]) : ladder[0];
  const tree = pose(box
    ? '한쪽 발을 줄에 고정하고 들어 올린 다리를 따라 두 손을 번갈아 옮기기'
    : '한쪽 발을 사다리에 걸고 들어 올린 다리를 따라 손을 번갈아 옮기기',
    'chest', ['core', 'back'], torso, [support, leg], [hand(-1), hand(1)]);
  return box ? { ...tree, shortBoxStrapFoot: 'left' } : tree;
}

function standingLegReach(t: number): Pose {
  const p = ease(t);
  const shift = .066 * ease(t, 0, .55);
  const angle = rad(3 + 29 * ease(t, .17, 1));
  const pelvis: Vec3 = [.829 - shift, 0, .842];
  const torso = spine(pelvis, plus(pelvis, [-.027, 0, .424]), [0, 1, 0]);
  const { hip, shoulder } = bodyFrame(torso);
  const planted = end([.728, .007, .073], [0, 1, .04], [0, 1, -.16]);
  const lifted = longLeg(hip(-1), [Math.sin(angle), 0, -Math.cos(angle)],
    [0, 1, 0], [.033, 1, -.18 - .293 * p]);
  const fixed = end([rungX(1.01), .136, 1.01], [-.86, -.61, .12], [-.1, 1, -.17]);
  const outside = longArm(shoulder(-1), [.97, .094, -.22], [.1, -.5, -.83]);
  return {
    ...pose('래더를 짚은 쪽으로 중심을 옮겨 반대쪽 다리를 옆으로 뻗기', 'lFoot',
      ['glutes', 'core'], torso, [lifted, planted], [outside, fixed]),
    rGrip: 'bar',
  };
}

function armCircles(t: number, returning: boolean): Pose {
  // One orbit across both halves. At 0 the hands are vertical and at 1
  // they point to the sides. A backward seek reproduces either arc.
  const torso = spine([-.163, 0, .96], [-.586, 0, .866], [0, 0, 1], [-.38, 0, .982]);
  const a = Math.PI * (returning ? 2 - t : t);
  const open = (1 - Math.cos(a)) * .5;
  const direction: Vec3 = [-.89 * Math.sin(a), .11 + .92 * open ** 2, 1 - .92 * open - .43 * Math.sin(a) ** 2];
  const arm = longArm(bodyFrame(torso).shoulder(1), direction, [0, 1, -.47]);
  return {
    ...pose('천장으로 뻗은 팔을 머리 너머로 보내고 크게 벌려 골반 쪽으로 돌리기',
      'rHand', ['shoulders', 'back'], torso, ladder, symmetric(arm)),
    withDumbbells: true, lGrip: 'bar', rGrip: 'bar',
  };
}

export function ladderRoundBack(t: number): Pose {
  const p = ease(t);
  const a = rad(4 + 61 * p);
  const pelvis: Vec3 = [-.179, 0, .974];
  const chest = plus(pelvis, [-.393 * Math.sin(a), 0, .422 * Math.cos(a)]);
  const torso = spine(pelvis, chest, [Math.cos(a), 0, Math.sin(a)],
    plus(mix(pelvis, chest, .5), [-.055 * Math.cos(a), 0, -.061 * Math.sin(a)]));
  const { shoulder } = bodyFrame(torso);
  const hand = longArm(shoulder(1), [1, .252, -.14 + .48 * p], [0, 1, -.31]);
  return pose('가로대에 두 발을 고정하고 등을 둥글게 말아 바렐 쪽으로 기울이기', 'chest',
    ['core', 'back'], torso, ladder, symmetric(hand));
}

export const standingLadder = {
  'original-barrel-standing-side-reach': standingLegReach,
  'expanded-barrel-arm-circles': armCircles,
  'crawled-barrel-arc-thoracic-opener': (t) => seatedInWell(t, 'extension'),
  'crawled-barrel-shortbox-roundback': ladderRoundBack,
  'crawled-barrel-fullbody-ladder-flow': (t) => ballet(t, false),
  'crawled-barrel-swan-dive-full': (t) => ladderSwan(t, true, true),
  'original-barrel-supported-swan': (t) => ladderSwan(t, false),
  'crawled-barrel-climb-a-tree': (t) => climbTree(t),
  'original-barrel-standing-breath': (t) => standing(t, 'breathe'),
  'original-barrel-supported-ankle': ladderHeelRaise,
  'original-barrel-supported-arm-reach': (t) => standing(t, 'reach'),
  'original-barrel-standing-rotation': (t) => standing(t, 'rotate'),
  'original-barrel-standing-side-stretch': (t) => standing(t, 'bend'),
} satisfies Record<string, (t: number, returning: boolean) => Pose>;
