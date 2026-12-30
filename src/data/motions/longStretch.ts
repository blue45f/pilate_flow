import type { Vec3 } from '../universal3dExerciseRigs';
import {
  bodyFrame, ease, end, longLeg, mix, plus, pose, rad, sagittalHinge, spine, symmetric,
  type Pair, type Pose,
} from '../../features/motionEvidenceReview/kinematics/pose';
import { PAD } from '../../features/motionEvidenceReview/kinematics/reformerFeet';

const bar: Vec3 = [0.825, 0, 0.575];
const hands = symmetric(end([bar[0], 0.193, bar[2]], [-0.82, 0.36, 0.08], [0.922, 0, -0.42]));
const grip = { lGrip: 'bar', rGrip: 'bar' } as const;
const femurAndShin = 0.779;
const arm = 0.529;

// Hold the shoulders over the same point and solve the hip from the ankle
// on the sliding pad. The back can round without the arms or knees folding.
function elephant(t: number, single: boolean): Pose {
  const p = ease(t);
  const carriageX = 0.17 - (single ? 0.139 : 0.178) * p;
  const ankle: Vec3 = [carriageX - 0.086, 0, PAD + 0.073];
  const shoulderX = 0.623;
  const chest: Vec3 = [shoulderX, 0, bar[2] + Math.sqrt(arm ** 2 - (bar[0] - shoulderX) ** 2)];
  const pelvis = sagittalHinge(ankle, chest, femurAndShin, 0.418, 1);
  const torso = spine(pelvis, chest, [-0.39, 0, -1], plus(mix(pelvis, chest, 0.5), [0.031, 0, 0.064]));
  const stance = symmetric(end(plus(ankle, [0, 0.113, 0]), [1, 0.069, 0.42], [1, 0.04, 0.059]));
  const back = longLeg(bodyFrame(torso).hip(1), [-1, 0.068, -0.19 + p * 0.142], [0.077, 0.093, -1]);
  const legs: Pair = single ? [stance[0], back] : stance;
  return {
    ...pose(single ? '골반을 나란히 두고 한 다리를 뒤로 뻗어 지지하는 발로 판을 밀기' :
      '양손으로 바를 짚고 뒤꿈치를 붙인 채 다리로 판을 짧게 밀기',
    'lFoot', ['core', 'glutes', 'shoulders'], torso, legs, hands),
    carriageX, supportZ: PAD, ...grip,
  };
}

function stretch(t: number, startFolded: boolean, headrestUp: boolean): Pose {
  const p = ease(t);
  const carriageX = startFolded ? 0.17 - 0.477 * p : 0.112 - 0.232 * p;
  const ankle: Vec3 = startFolded
    ? [carriageX - 0.085, 0, PAD + 0.123]
    : [carriageX - 0.385, 0, PAD + 0.156 + (headrestUp ? 0.034 : 0)];
  const legs = symmetric(end(plus(ankle, [0, startFolded ? 0.118 : 0.053, 0]),
    [0.52, 0.065, -1], startFolded ? [0.92, 0, -0.48] : [0.14, 0, -1]));
  const back = 0.425;
  // The ankle–shoulder chord grows as the hip unfolds. Keep a small bend at
  // the apex so the two arcs meet on the same side during a reverse seek.
  const angle = rad(startFolded ? 101 - 95 * p : 4);
  const chord = Math.sqrt(femurAndShin ** 2 + back ** 2 + 2 * femurAndShin * back * Math.cos(angle));
  const chest = sagittalHinge(ankle, bar, chord, arm, 1);
  const pelvis = sagittalHinge(ankle, chest, femurAndShin, back, 1);
  const bend = startFolded ? 1 - p : 0;
  const torso = spine(pelvis, chest, [chest[2] - pelvis[2], 0, pelvis[0] - chest[0]],
    plus(mix(pelvis, chest, 0.5), [0.021 * bend, 0, 0.044 * bend]));
  return {
    ...pose(startFolded ? '판을 밀며 고관절을 펴고 골반을 다시 높여 돌아오기' :
      '두 손과 발끝으로 지지한 채 어깨부터 발목까지 한 줄로 움직이기',
    startFolded ? 'pelvis' : 'chest', ['core', 'shoulders', 'glutes'], torso, legs, hands),
    carriageX, ...grip,
  };
}

export const longStretchSeries = {
  'expanded-reformer-elephant': (t) => elephant(t, false),
  'expanded-reformer-single-leg-elephant': (t) => elephant(t, true),
  'expanded-reformer-up-stretch': (t) => stretch(t, true, false),
  'expanded-reformer-long-stretch': (t) => stretch(t, false, false),
  'ex-plank-01': (t) => stretch(t, false, true),
} satisfies Record<string, (t: number) => Pose>;
