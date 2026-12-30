import type { Vec3 } from '../universal3dExerciseRigs';
import { armsOnBed, foldedLeg, xz } from '../../features/motionEvidenceReview/kinematics/ground';
import { withStraps } from '../../features/motionEvidenceReview/kinematics/reformer';
import { PAD, PELVIS_X } from '../../features/motionEvidenceReview/kinematics/reformerFeet';
import {
  bentLeg, blend, bodyFrame, ease, end, longArm, mix, plus, pose, rad, sagittalHinge,
  spine, supine, symmetric, type End, type Pair, type Pose, type Spine,
} from '../../features/motionEvidenceReview/kinematics/pose';

type Stroke = (t: number, returning: boolean) => Pose;
const midBar = symmetric(end([0.772, 0.108, 0.55], [0, 0.045, 1], [-0.19, 0, 1]));
const heelBar = symmetric(end([0.742, 0.127, 0.59], [0, 0.097, 1], [-0.215, 0, 1]));

function pressArms(torso: Spine, amount: number, curl: number): Pair {
  const a = rad(blend(83, -2 - curl * 14, amount));
  return symmetric(longArm(bodyFrame(torso).shoulder(1),
    [Math.cos(a), 0.166, Math.sin(a)], [0, 1, -0.137]));
}

const press = withStraps((t) => {
  const torso = supine(PELVIS_X, PAD);
  return pose('양발은 바에 두고 양팔만 허벅지 옆으로 내리기',
    'rHand', ['shoulders', 'back'], torso, midBar, pressArms(torso, ease(t), 0));
}, false, 0.074);

function footSupportedPress(t: number): Pose {
  // Only the support under the upper body travels with the reel.
  const rig = press(t);
  return { ...rig, lFoot: midBar[0].at, rFoot: midBar[1].at };
}

function strapCoordination(diagonal: boolean, returning: boolean) {
  return withStraps((t) => {
    const high = diagonal ? ease(t) : returning ? ease(t, 0, 0.5) : ease(t, 0, 0.68);
    const reach = diagonal ? high : returning ? ease(t, 0.45, 1) : high;
    const open = diagonal || returning ? 0 : Math.sin(Math.PI * ease(t, 0.61, 1)) ** 2;
    const torso = supine(PELVIS_X, PAD, high * 0.88);
    const { hip } = bodyFrame(torso);
    const leg = (side: number): End => {
      const shin = xz(rad(33 * reach));
      const thigh = xz(rad(blend(90, 50, reach)));
      const out = 0.226 * open * side;
      return bentLeg(hip(side), plus(thigh, [0, out, 0]), plus(shin, [0, out, 0]), shin);
    };
    const arms = pressArms(torso, high, 0.88);
    const right = diagonal ? foldedLeg(hip(1), 90) : leg(1);
    const hands: Pair = diagonal
      ? [pressArms(torso, 0.32 * high, 0)[0], arms[1]]
      : arms;
    return pose(diagonal ? '오른팔을 누르며 왼쪽 다리를 사선으로 뻗기' :
      '함께 뻗고 다리를 벌렸다 모은 뒤 무릎부터 접기',
    diagonal ? 'lFoot' : 'rFoot', ['core', 'shoulders', 'adductors'], torso, [leg(-1), right], hands);
  }, false, 0.09, diagonal ? 'right' : undefined);
}

const coordinationOut = strapCoordination(false, false);
const coordinationIn = strapCoordination(false, true);
const diagonalReach = strapCoordination(true, false);

function bridgeTorso(shoulderX: number, lift: number, roll: number): Spine {
  const chest: Vec3 = [shoulderX, 0, PAD + 0.105];
  const height = lift - 0.012;
  const pelvis = plus(chest, [Math.sqrt(0.429 ** 2 - height ** 2), 0, height]);
  return spine(pelvis, chest, [0, 0, 1],
    plus(mix(pelvis, chest, 0.5), [0, 0, -0.008 - 0.027 * roll]));
}

function pelvicClock(t: number): Pose {
  const tilt = blend(-.38, 1, ease(t));
  const carriageX = .061;
  const torso = spine(
    [.398 - .014 * tilt, 0, PAD + .096 + .009 * tilt],
    [-.032, 0, PAD + .108],
    [0, 0, 1],
    [.169, 0, PAD + .102 - .018 * tilt],
  );
  return {
    ...pose('발을 풋바에 두고 무릎 사이 공을 가볍게 유지하며 골반을 기울이기',
      'pelvis', ['core', 'adductors'], torso, heelBar, armsOnBed(torso, PAD, .21)),
    propPlacement: 'knees', carriageX, supportZ: PAD,
  };
}

function bridge(action: 'supported' | 'curl' | 'sequence', t: number, returning: boolean): Pose {
  const prep = action === 'supported';
  const sequence = action === 'sequence';
  const lift = prep ? ease(t) : sequence ? (returning ? ease(t, 0.05, 0.81) : ease(t, 0.57, 1))
    : returning ? ease(t, 0.07, 0.62) : ease(t, 0, 0.55);
  const travel = prep ? 0 : sequence
    ? (returning ? 0 : 0.263 * Math.sin(Math.PI * ease(t, 0, 0.5)) ** 2)
    : 0.15 * (returning ? ease(t, 0.59, 1) : ease(t, 0.6, 1));
  const carriageX = 0.061 - travel;
  const torso = bridgeTorso(carriageX - 0.093, (prep ? 0.118 : 0.207) * lift, 4 * lift * (1 - lift));
  return {
    ...pose(prep ? '캐리지를 멈추고 골반을 조금 들었다 내리기' : sequence
      ? '머리 받침을 내리고 풋워크를 한 뒤 판을 멈춰 브리지로 이어가기'
      : '골반을 먼저 들어 캐리지를 밀었다 당긴 뒤 등부터 내려놓기',
    'pelvis', ['glutes', 'core', 'adductors'], torso, prep ? midBar : heelBar,
    armsOnBed(torso, PAD, 0.208)),
    carriageX,
    flatHeadrest: true,
    supportZ: PAD,
  };
}

function semicircle(t: number, returning: boolean): Pose {
  // Both shoulder rests move with the carriage. A fixed-world grip here
  // would inadvertently let go of the shoulder blocks during extension.
  const slide = returning ? ease(t, 0, 0.58) : ease(t, 0.45, 1);
  const high = returning ? ease(t, 0.49, 1) : ease(t, 0, 0.44);
  const carriageX = -0.148 - 0.192 * slide;
  const torso = bridgeTorso(carriageX + 0.306, -0.043 + 0.26 * high, 4 * high * (1 - high));
  const hands = symmetric(end([carriageX - 0.143, 0.158, 0.51], [0.05, 0.44, 1], [-1, 0, 0.23]));
  const feet = symmetric(end([0.79, 0.094, 0.429], [0, 0.088, 1], [0.45, 0, 1]));
  return {
    ...pose('숄더 블록을 잡고 골반을 들어 판을 민 뒤, 등을 내려 판을 당기기',
      'pelvis', ['core', 'glutes', 'back'], torso, feet, hands),
    carriageX, flatHeadrest: true,
  };
}

function tendonStretch(t: number): Pose {
  // Face the moving pad. Intersect the shoulder-to-hip and ankle-to-hip
  // arcs so both hands remain on the footbar as the feet move under the arms.
  const p = ease(t);
  const carriageX = 0.17 - 0.232 * p;
  const hand: Vec3 = [0.85, -0.206, 0.53];
  const foot: Vec3 = [carriageX + 0.47, -0.097, 0.48 - 0.047 * p];
  const a = rad(127 - 19 * p);
  const chest: Vec3 = [hand[0] + 0.527 * Math.cos(a), 0, hand[2] + 0.527 * Math.sin(a)];
  const midFoot: Vec3 = [foot[0], 0, foot[2]];
  const pelvis = sagittalHinge(midFoot, chest, 0.781, 0.401, -1);
  const torso = spine(pelvis, chest, [pelvis[2] - chest[2], 0, chest[0] - pelvis[0]],
    plus(mix(pelvis, chest, 0.5), [-0.027, 0, 0.076]), [0, -1, 0]);
  const arms = symmetric(end(hand, [0.29, -1, 0.16], [-0.36, 0, -1]));
  const legs = symmetric(end(foot, [-1, -0.05, 0.48], [-1, 0, -0.19 + p * 0.44]));
  return {
    ...pose('풋바를 짚은 채 발로 판을 보내고 골반을 들어 돌아오기',
      'pelvis', ['core', 'shoulders', 'quads'], torso, legs, arms),
    carriageX, lGrip: 'bar', rGrip: 'bar',
  };
}

export const reformerControl = {
  'ex-warmup-01': pelvicClock,
  'original-reformer-supine-arm-press': footSupportedPress,
  'crawled-reformer-semicircle': semicircle,
  'crawled-reformer-tendon-stretch': tendonStretch,
  'crawled-reformer-arms-in-straps-coordination': (t, back) =>
    (back ? coordinationIn : coordinationOut)(t),
  'ex-kr-reformer-04': diagonalReach,
  'ex-bridging-01': (t, back) => bridge('curl', t, back),
  'original-reformer-supported-bridge': (t, back) => bridge('supported', t, back),
  'ex-kr-reformer-01': (t, back) => bridge('sequence', t, back),
} satisfies Record<string, Stroke>;
