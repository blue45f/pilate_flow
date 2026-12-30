import type { Vec3 } from '../universal3dExerciseRigs';
import { SEAT, pedalAt } from '../../features/motionEvidenceReview/kinematics/chair';
import { xz } from '../../features/motionEvidenceReview/kinematics/ground';
import {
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
  rad,
  scale,
  spine,
  symmetric,
  unit,
  type End,
  type Pair,
  type Pose,
  type Spine,
} from '../../features/motionEvidenceReview/kinematics/pose';

// The cushion runs from -0.42 m to +0.16 m in studio X. The pedal and
// springs are on the +X side, so floor-supported work uses the opposite edge.
// These are movement guides, not changes to the spring or equipment setup.
const seatX = -0.358;
const hipZ = SEAT + 0.096;
const heelZ = 0.067;
const palmZ = SEAT + 0.038;
const seatedFeetX = -0.704;
const backRight: Vec3 = [0, -1, 0];
const seatedHips: Vec3 = [seatX, 0, hipZ];

function rearSeat(
  chest: Vec3,
  mid?: Vec3,
  pelvis = seatedHips,
  anterior: Vec3 = [-1, 0, 0],
): Spine {
  // In particular, do not inherit a rotating shoulder line at the hips.
  return spine(pelvis, chest, anterior, mid, backRight);
}

function groundedFeet(lift = 0): Pair {
  const right = end(
    [seatedFeetX - 0.009 * lift, -0.111, heelZ + 0.064 * lift],
    [-1, -0.05, 0],
    [-1, -0.045, -0.317],
  );
  const left = end([seatedFeetX, 0.111, heelZ], [-1, 0.05, 0], [-1, 0.045, -0.317]);
  return [left, right];
}

function seatHands(x = -0.253): Pair {
  return symmetric(end([x, -0.219, palmZ], [1, -0.39, 0], [-1, 0, -0.205]));
}

function seatedBreath(t: number): Pose {
  const p = ease(t);
  const torso = rearSeat([seatX, 0, hipZ + 0.412 + 0.012 * p]);
  const palms = symmetric(
    end(
      [seatX - 0.086, -0.117 - 0.022 * p, hipZ + 0.221 + 0.012 * p],
      [0.65, -0.91, -0.25],
      [-1, 0.73, -0.135],
    ),
  );
  return pose(
    '두 발을 바닥에 두고 손으로 옆 갈비뼈의 움직임 느끼기',
    'rHand',
    ['core'],
    torso,
    groundedFeet(),
    palms,
  );
}

function pelvicRock(t: number): Pose {
  const p = ease(t);
  const pelvis: Vec3 = [seatX + 0.011 * p, 0, hipZ];
  const torso = rearSeat(
    [seatX + 0.046 * p, 0, hipZ + 0.418 - 0.017 * p],
    [seatX + 0.071 * p, 0, hipZ + 0.19],
    pelvis,
  );
  return pose(
    '두 발을 짚고 골반을 작게 뒤로 굴리기',
    'chest',
    ['core', 'back'],
    torso,
    groundedFeet(),
    seatHands(),
  );
}

function kneeLift(t: number): Pose {
  const torso = rearSeat([seatX - 0.009, 0, hipZ + 0.418]);
  return pose(
    '한 발은 바닥에 두고 반대쪽 무릎만 살짝 들기',
    'rFoot',
    ['core', 'quads'],
    torso,
    groundedFeet(ease(t)),
    seatHands(),
  );
}

function arc(torso: Spine, degrees: number): Pair {
  const a = rad(degrees);
  const { shoulder } = bodyFrame(torso);
  return symmetric(longArm(shoulder(1), [-Math.cos(a), -0.124, Math.sin(a)], [0.04, -1, -0.26]));
}

function armArc(t: number): Pose {
  const torso = rearSeat([seatX, 0, hipZ + 0.418]);
  return pose(
    '두 발과 골반을 지지하고 양팔을 앞으로 들어 올리기',
    'rHand',
    ['shoulders', 'core'],
    torso,
    groundedFeet(),
    arc(torso, blend(-49, 62, ease(t))),
  );
}

function chestReach(t: number): Pose {
  const p = ease(t);
  const torso = rearSeat(
    [seatX - 0.042 * p, 0, hipZ + 0.402 + 0.024 * p],
    [seatX - 0.04 * p, 0, hipZ + 0.201],
    seatedHips,
    [-1, 0, 0.104 * p],
  );
  return pose(
    '좌면에 손을 짚고 가슴을 앞과 위로 길게 열기',
    'chest',
    ['back', 'shoulders'],
    torso,
    groundedFeet(),
    seatHands(-0.204),
  );
}

function seatedTwist(t: number): Pose {
  const turn = rad(24 * ease(t));
  const front: Vec3 = [-Math.cos(turn), -Math.sin(turn), 0];
  const torso = rearSeat([seatX, 0, hipZ + 0.422], undefined, seatedHips, front);
  const { shoulder, right } = bodyFrame(torso);
  const arm = (side: number) =>
    longArm(
      shoulder(side),
      plus(scale(right, side), plus(scale(front, 0.105), [0, 0, -0.09])),
      [0, 0, -1],
    );
  return pose(
    '골반을 정면에 두고 가슴과 두 팔을 함께 돌리기',
    'rHand',
    ['obliques', 'core'],
    torso,
    groundedFeet(),
    [arm(-1), arm(1)],
  );
}

function mermaid(t: number): Pose {
  const p = ease(t);
  const tilt = rad(15 * ease(t, 0.24, 1));
  const torso = rearSeat(
    [seatX, 0.415 * Math.sin(tilt), hipZ + 0.415 * Math.cos(tilt)],
    [seatX, 0.026 * p, hipZ + 0.212],
  );
  const fixed = seatHands(-0.267)[0];
  const angle = rad(blend(18, 111, p));
  const moving = longArm(
    bodyFrame(torso).shoulder(1),
    [-0.083, -Math.cos(angle), Math.sin(angle)],
    [-0.85, -0.25, -0.05],
  );
  return pose(
    '한 손으로 좌면을 짚고 반대 팔을 머리 위로 길게 뻗기',
    'rHand',
    ['obliques', 'back'],
    torso,
    groundedFeet(),
    [fixed, moving],
  );
}

function sitToStand(t: number): Pose {
  // First bring the chest over the feet, then leave the seat. The heels
  // and forefeet never follow the pelvis or move with the pedal.
  const transfer = ease(t, 0, 0.358);
  const lift = ease(t, 0.26, 1);
  const x = blend(seatX, -0.695, ease(t, 0.09, 0.91));
  const pelvis: Vec3 = [x, 0, blend(hipZ, 0.849, lift)];
  const lean = rad(3 + 36 * transfer - 38 * ease(t, 0.36, 1));
  const chest = plus(pelvis, scale(xz(Math.PI / 2 + lean), 0.421));
  const torso = rearSeat(chest, undefined, pelvis);
  return pose(
    '두 발 위치를 지키며 몸을 앞으로 기울여 일어서기',
    'pelvis',
    ['quads', 'glutes', 'core'],
    torso,
    groundedFeet(),
    arc(torso, -47 + 42 * transfer - 74 * lift),
  );
}

function supportedCalfRaise(t: number): Pose {
  const p = ease(t);
  const foot = xz(-rad(19 + 24 * p));
  const ankle = minus([-0.459, 0.109, 0.022], scale(foot, 0.139));
  const legs = symmetric(end(ankle, [1, 0.043, 0], foot));
  const pelvis: Vec3 = [ankle[0] + 0.009, 0, ankle[2] + 0.778];
  const torso = spine(pelvis, plus(pelvis, [0.072, 0, 0.415]), [1, 0, -0.17]);
  const hands = symmetric(end([-0.07, 0.286, 1.275], [-0.18, 0.48, -1], [1, 0, -0.11]));
  return {
    ...pose(
      '고정 손잡이를 잡고 발볼을 지지하며 뒤꿈치 들기',
      'rFoot',
      ['glutes', 'core'],
      torso,
      legs,
      hands,
    ),
    withChairHandles: true,
  };
}

function inclineSupport(t: number): Pose {
  // One small step at a time, with the opposite forefoot in contact. The
  // hand targets stay fixed on the back edge, clear of both moving pedals.
  const a = ease(t, 0, 0.5);
  const b = ease(t, 0.5, 1);
  const p = (a + b) * 0.5;
  const foot = (side: number, u: number): End => {
    const height = blend(heelZ, 0.13, u);
    const toeAngle = Math.asin((height - 0.022) / 0.139);
    const ankle: Vec3 = [
      blend(-0.882, -1.094, u),
      side * 0.111,
      height + 0.049 * Math.sin(Math.PI * u) ** 2,
    ];
    return end(ankle, [1, side * 0.047, -0.44], xz(-toeAngle));
  };
  const pelvis = mix([-0.889, 0, 0.838], [-0.692, 0, 0.798], p);
  const pitch = rad(39 + 20 * p);
  const chest = plus(pelvis, scale(xz(pitch), 0.421));
  const torso = spine(pelvis, chest, xz(pitch - Math.PI / 2));
  const hands = symmetric(end([-0.353, 0.179, palmZ], [-1, 0.42, 0], [1, 0, -0.195]));
  return pose(
    '두 손은 좌면에 두고 한 발씩 뒤로 옮겨 몸을 길게 펴기',
    'pelvis',
    ['shoulders', 'core'],
    torso,
    [foot(-1, a), foot(1, b)],
    hands,
  );
}

function mountainClimber(t: number): Pose {
  const pedalDeg = blend(28, 13, ease(t));
  const torso = spine([0.336, 0, 1.097], [-0.078, 0, 1.134], [-0.08, 0, -1], [0.129, 0, 1.17]);
  const front = end([-0.062, 0.142, SEAT + 0.065], [-1, 0.47, 0], [-1, 0.218, -0.323]);
  const direction = unit([-1, 0, -0.77]);
  const ankle = minus(pedalAt(pedalDeg, -0.105, 0.013), scale(direction, 0.139));
  const back = end(ankle, [-0.96, -0.44, 0], direction);
  const arms = symmetric(end([-0.273, -0.182, palmZ], [-0.96, -0.14, 0.04], [-1, 0, -0.126]));
  return {
    ...pose(
      '두 손과 앞발을 좌면에 두고 뒷발로만 페달 누르기',
      'rFoot',
      ['quads', 'glutes', 'core'],
      torso,
      [front, back],
      arms,
    ),
    pedalDeg,
  };
}

function seatedSpineStretch(t: number): Pose {
  const p = ease(t);
  const pedalDeg = blend(32, 11, p);
  const pelvis: Vec3 = [0.779, 0, 0.088];
  const lean = rad(7 + 22 * p);
  const chest = plus(pelvis, scale(xz(Math.PI / 2 + lean), 0.42 - 0.025 * p));
  const torso = rearSeat(chest, [0.758 - 0.025 * p, 0, 0.281], pelvis);
  const legs = symmetric(end([0.119, -0.494, 0.052], [0, -0.045, 1], [-0.21, 0, 1]));
  const dir = xz(rad(180 + pedalDeg));
  const hands = symmetric(end(pedalAt(pedalDeg, -0.113, 0.035), [0.23, -0.86, 0.13], dir));
  return {
    ...pose(
      '바닥에 앉아 다리를 벌리고 등을 말며 양손으로 페달 누르기',
      'rHand',
      ['core', 'back', 'shoulders'],
      torso,
      legs,
      hands,
    ),
    pedalDeg,
  };
}

// The knees stay over the cushion while the hips travel on a thigh-length
// arc. The pedal begins within reach, with both knees already supported.
function kneelingPushDown(t: number): Pose {
  const p = ease(t);
  const pedalDeg = blend(32, 18, p);
  const knee: Vec3 = [0.058, 0.086, SEAT + 0.055];
  const thigh = xz(-rad(49 - 3 * p));
  const pelvis = minus([knee[0], 0, knee[2]], scale(thigh, 0.4));
  const torso = spine(
    pelvis,
    plus(pelvis, [0.393 - 0.012 * p, 0, -0.078 - 0.035 * p]),
    [0, 0, -1],
    plus(pelvis, [0.201, 0, 0.035 - 0.012 * p]),
  );
  const shin = unit([-1, 0, 0.014]);
  const legs = symmetric(end(plus(knee, scale(shin, 0.39)), minus(thigh, shin), [-1, 0, -0.215]));
  const arms = symmetric(
    end(pedalAt(pedalDeg, 0.129, 0.035), [0.38, 0.93, -0.15], xz(rad(180 + pedalDeg))),
  );
  return {
    ...pose(
      '강사의 도움을 받아 좌면에 무릎을 대고 등을 말며 페달 누르기',
      'rHand',
      ['core', 'shoulders', 'back'],
      torso,
      legs,
      arms,
    ),
    pedalDeg,
  };
}

// Keep the thighs and pelvis steady. Only the single-arm version rotates
// the upper body and releases the opposite hand from the rear pedal.
function rearPedalPress(t: number, twist: boolean): Pose {
  const p = ease(t);
  const pedalDeg = twist ? blend(32, 21, p) : blend(33, 17, p);
  const tilt = rad(twist ? 57 + 8 * p : 63 + 9 * p);
  const turn = rad(twist ? 22 * p : 0);
  const pelvis: Vec3 = [-0.064, 0, hipZ];
  const axis = xz(Math.PI / 2 - tilt);
  const front: Vec3 = [
    -Math.cos(tilt) * Math.cos(turn),
    -Math.sin(turn),
    Math.sin(tilt) * Math.cos(turn),
  ];
  const torso = rearSeat(
    plus(pelvis, scale(axis, 0.415)),
    plus(pelvis, plus(scale(axis, 0.205), [0.011, 0, -0.029])),
    pelvis,
    front,
  );
  const { hip, shoulder, right } = bodyFrame(torso);
  const height = rad(twist ? 5 : 34);
  const legs = symmetric(longLeg(hip(1), [-Math.cos(height), 0.052, Math.sin(height)], [0, 0, 1]));
  const grip = end(pedalAt(pedalDeg, -0.128, 0.035), [1, -0.32, 0], xz(rad(180 + pedalDeg)));
  const arms: Pair = twist
    ? [longArm(shoulder(-1), plus(axis, scale(right, -0.22)), scale(right, -1)), grip]
    : symmetric(grip);
  return {
    ...pose(
      twist
        ? '다리를 모아 길게 뻗고 가슴을 돌리며 뒷손으로 페달 누르기'
        : '다리를 사선에 두고 등 뒤 페달을 양손으로 누르며 팔꿈치 펴기',
      'rHand',
      twist ? ['obliques', 'core', 'shoulders'] : ['core', 'quads', 'shoulders'],
      torso,
      legs,
      arms,
    ),
    pedalDeg,
  };
}

function frogPress(t: number): Pose {
  const pedalDeg = blend(24, 5, ease(t));
  const torso = spine([0.026, 0, hipZ], [0.026, 0, hipZ + 0.426], [1, 0, 0]);
  // The heels meet behind the two separate tread pads, not in the gap.
  const direction = unit([0.77, 0.357, -0.94]);
  const ankle = minus(pedalAt(pedalDeg, 0.081, 0.013), scale(direction, 0.139));
  const legs = symmetric(end(ankle, [1, 0.61, 0.1], direction));
  const arms = symmetric(end([-0.067, 0.221, palmZ], [-1, 0.45, 0], [1, 0, -0.19]));
  return {
    ...pose(
      '뒤꿈치를 모아 발끝을 V자로 열고 두 발볼로 페달 누르기',
      'rFoot',
      ['adductors', 'quads', 'core'],
      torso,
      legs,
      arms,
    ),
    pedalDeg,
  };
}

function table(t: number): Pose {
  // Lift first, then press. In reverse the pedal returns completely before
  // the pelvis starts its descent, on the same two planted forefeet.
  const lift = ease(t, 0, 0.62);
  const pedalDeg = blend(25, 16, ease(t, 0.62, 1));
  const pelvis = mix([-0.032, 0, hipZ], [0.058, 0, 0.965], lift);
  const up = xz(rad(106 + 47 * lift));
  const torso = spine(pelvis, plus(pelvis, scale(up, 0.418)), [up[2], 0, -up[0]]);
  const arms = symmetric(end([-0.336, 0.207, palmZ], [-1, 0.29, 0], [1, 0, -0.212]));
  const direction = unit([0.6, 0.357, -1.04]);
  const ankle = minus(pedalAt(pedalDeg, 0.081, 0.013), scale(direction, 0.139));
  const legs = symmetric(end(ankle, [1, 0.28, 0.45], direction));
  return {
    ...pose(
      '골반을 들어 높이를 유지한 채 발볼로 페달만 작게 누르기',
      'pelvis',
      ['glutes', 'shoulders', 'core'],
      torso,
      legs,
      arms,
    ),
    pedalDeg,
  };
}

const corrections = {
  'original-chair-seated-breath': seatedBreath,
  'original-chair-seated-pelvic-rock': pelvicRock,
  'original-chair-seated-knee-lift': kneeLift,
  'original-chair-seated-arm-arc': armArc,
  'original-chair-seated-back-reach': chestReach,
  'original-chair-seated-spine-twist': seatedTwist,
  'original-chair-seated-mermaid': mermaid,
  'original-chair-sit-to-stand': sitToStand,
  'original-chair-supported-calf-raise': supportedCalfRaise,
  'original-chair-incline-support': inclineSupport,
  'crawled-chair-mountain-climber': mountainClimber,
  'crawled-chair-spine-stretch-forward': seatedSpineStretch,
  'expanded-chair-kneeling-push-down': kneelingPushDown,
  'expanded-chair-single-arm-twist': (t: number) => rearPedalPress(t, true),
  'crawled-chair-teaser-tricep-press': (t: number) => rearPedalPress(t, false),
  'crawled-chair-achilles-frogs': frogPress,
  'expanded-chair-table': table,
} as const;

export type ChairCorrectionId = keyof typeof corrections;

export function isChairCorrection(id: string): id is ChairCorrectionId {
  return Object.hasOwn(corrections, id);
}

export function sampleChairCorrection(id: string, t: number, returning = false): Pose | undefined {
  if (!isChairCorrection(id)) return undefined;
  const stroke: (t: number, returning: boolean) => Pose = corrections[id];
  return stroke(Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0)), returning);
}
