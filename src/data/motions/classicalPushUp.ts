import type { Vec3 } from '../universal3dExerciseRigs';
import { MAT_TOP, xz } from '../../features/motionEvidenceReview/kinematics/ground';
import {
  blend,
  ease,
  end,
  minus,
  mix,
  plus,
  pose,
  rad,
  sagittalHinge,
  scale,
  spine,
  symmetric,
  unit,
  type End,
  type Pose,
} from '../../features/motionEvidenceReview/kinematics/pose';
import { travel } from './classicalPhase';

const heelX = -0.602;
const handZ = MAT_TOP + 0.037;
const toeZ = MAT_TOP + 0.024;
const toeRadius = 0.131;
const toeX = heelX + toeRadius * Math.cos(rad(7));
const legLength = 0.7828;
const trunkLength = 0.413;
const firstX = -0.153;
const plankHeel = rad(70);
const plankFoot = minus([toeX, 0, toeZ], scale(xz(-plankHeel), toeRadius));
const plankHip = plus(plankFoot, scale(xz(rad(22)), legLength));
const plankChest = plus(plankHip, scale(xz(rad(14)), trunkLength));
const stride = (plankChest[0] - firstX) / 3;

function stepDistance(step: number, side: number) {
  const a = travel(step - (side < 0 ? 0 : 1));
  const b = travel(step - (side < 0 ? 2 : 3));
  return {
    x: firstX + stride * (side < 0 ? a + 2 * b : 2 * a + b),
    lift: 0.043 * Math.sin(Math.PI * (a + b)) ** 2,
  };
}

export function standingPushUp(t: number): Pose {
  const foldEnd = 0.263;
  const pressStart = 0.855;
  const fold = travel(t, 0, foldEnd);
  const walk = Math.max(0, Math.min(4, ((t - foldEnd) * 4) / (pressStart - foldEnd)));
  const press = ease(t, pressStart, 1);
  // Roll from heel to forefoot around a single planted toe contact.
  const left = stepDistance(walk, -1);
  const right = stepDistance(walk, 1);
  const cx = (left.x + right.x) / 2;
  const amount = (cx - firstX) / (plankChest[0] - firstX);
  const footAxis = xz(-blend(rad(7), plankHeel, ease(amount, 0.035, 0.96)));
  const ankle = minus([toeX, 0, toeZ], scale(footAxis, toeRadius));
  const hipRaised = plus(plankFoot, scale(xz(rad(22 - 17 * press)), legLength));
  const chestRaised = plus(hipRaised, scale(xz(rad(14 - 9 * press)), trunkLength));
  const firstChest: Vec3 = [firstX, 0, 0.555];
  const firstFoot = minus([toeX, 0, toeZ], scale(xz(rad(-7)), toeRadius));
  const firstHip = sagittalHinge(firstFoot, firstChest, legLength, trunkLength, 1);
  let pelvis: Vec3;
  let chest: Vec3;
  if (t < foldEnd) {
    const knee = blend(
      Math.PI / 2,
      Math.atan2(firstHip[2] - firstFoot[2], firstHip[0] - firstFoot[0]),
      fold,
    );
    pelvis = plus(ankle, scale(xz(knee), legLength));
    const slope = Math.atan2(firstChest[2] - firstHip[2], firstChest[0] - firstHip[0]);
    chest = plus(pelvis, scale(xz(blend(Math.PI / 2, slope, fold)), trunkLength));
  } else if (t < pressStart) {
    // While a palm travels, solve the pelvis from the planted foot and
    // the midpoint between the wrists. Both arms remain within reach.
    chest = [cx, 0, blend(firstChest[2], plankChest[2], amount)];
    pelvis = sagittalHinge(ankle, chest, legLength, trunkLength, 1);
  } else {
    pelvis = hipRaised;
    chest = chestRaised;
  }
  const up = unit(minus(chest, pelvis));
  const anterior: Vec3 = [up[2], 0, -up[0]];
  const mid = minus(mix(pelvis, chest, 0.5), scale(anterior, 0.059 * fold * (1 - amount)));
  const torso = spine(pelvis, chest, anterior, mid);
  const legAxis = unit(minus(pelvis, ankle));
  const leg = end([ankle[0], 0.086, ankle[2]], [legAxis[2], 0, -legAxis[0]], footAxis);
  const arm = (side: number): End => {
    const hand = side < 0 ? left : right;
    const x = t < foldEnd ? chest[0] + 0.066 * (1 - fold) : hand.x;
    const z =
      t < foldEnd ? chest[2] - blend(0.517, firstChest[2] - handZ, fold) : handZ + hand.lift;
    const direction = xz(rad(-86 + 77 * ease(t, 0.067, foldEnd)));
    return end([x, 0.184 * side, z], [-1, side * 0.42, 0], direction);
  };
  return pose(
    '서서 등을 말고 네 걸음 걸어 나가 팔꿈치 접기',
    'chest',
    ['core', 'shoulders'],
    torso,
    symmetric(leg),
    [arm(-1), arm(1)],
  );
}
