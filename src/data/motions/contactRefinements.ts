import type { Universal3DPoseRig as Rig, Vec3 } from '../universal3dExerciseRigs';
import {
  bentArm,
  bentLeg,
  blend,
  bodyFrame,
  cadillacPushThroughBarPos,
  ease,
  end,
  longArm,
  longLeg,
  minus,
  plus,
  pose,
  rad,
  scale,
  spine,
  symmetric,
  unit,
  type Pair,
} from '../../features/motionEvidenceReview/kinematics/pose';
import {
  MAT_TOP,
  armsOnBed,
  cradleHead,
  prone,
  xz,
} from '../../features/motionEvidenceReview/kinematics/ground';
import { BED } from '../../features/motionEvidenceReview/kinematics/cadillac';
import { ladderSwan } from '../../features/motionEvidenceReview/kinematics/barrel';
import { pedalAt, SEAT } from '../../features/motionEvidenceReview/kinematics/chair';
import { withStraps, BOX } from '../../features/motionEvidenceReview/kinematics/reformer';
import { PAD } from '../../features/motionEvidenceReview/kinematics/reformerFeet';
import { sampleChairCorrection } from './chair';
import { supportedTable } from './supportedTable';

export type Contact = (r: Rig, p: number, id: string, returning: boolean, t: number) => Rig;

export function withArms(r: Rig, [left, right]: Pair): Rig {
  return {
    ...r,
    lHand: left.at,
    rHand: right.at,
    lElbowPole: left.pole,
    rElbowPole: right.pole,
    lHandForward: left.forward,
    rHandForward: right.forward,
  };
}

export function withLegs(r: Rig, [left, right]: Pair): Rig {
  return {
    ...r,
    lFoot: left.at,
    rFoot: right.at,
    lKneePole: left.pole,
    rKneePole: right.pole,
    lFootForward: left.forward,
    rFootForward: right.forward,
  };
}

// Both hands and both forefeet share the moving bar. Keep the elbows
// outboard of the knees throughout the bend, including the return.
function monkey(r: Rig, p: number): Rig {
  const pushthroughPivot = [1.05, 1.2] as const;
  const pushthroughDeg = blend(99, 116.1, p);
  const [x, z] = cadillacPushThroughBarPos(pushthroughDeg, pushthroughPivot);
  const torso = spine(
    [0.6, 0, BED + 0.094],
    [0.369 + 0.052 * p, 0, 0.934 + 0.085 * p],
    [0.68, 0, 0.72],
    [0.406 + 0.033 * p, 0, 0.763 + 0.014 * p],
  );
  const toe = xz(rad(144 + 20 * p));
  // Keep the knees centered on the foot lanes and bend the elbows out and
  // slightly forward so the upper arms clear the shins. Bar contacts stay fixed.
  const foot = end(minus([x, 0.09, z], scale(toe, 0.151)), [-1, 0, 0.49], toe);
  const grip = end([x, 0.236, z], [0.37, 1, 0.09], [0.43, 0, 1]);
  return withArms(
    withLegs(
      {
        ...r,
        ...torso,
        pushthroughDeg,
        pushthroughPivot,
        lGrip: 'bar',
        rGrip: 'bar',
        poseFeatureKo: '손은 바 바깥쪽에, 두 발은 가운데에 두고 다리 펴기',
      },
      symmetric(foot),
    ),
    symmetric(grip),
  );
}

function plantedArms(r: Rig): Rig {
  // As the shoulders roll with the bridge, the hand frame rotates too.
  // Keep the fingertips level with the padding without moving the wrist.
  const [, hand] = armsOnBed(r, BED, 0.236);
  const lift = r.pelvis[2] - (BED + 0.093);
  return withArms(r, symmetric(end(hand.at, hand.pole, [1, 0, 0.095 - 0.9 * lift])));
}

// The preparation uses the ball of the foot. During the bridge the bar
// sits on the arch, 91 mm along the foot and 37 mm below its long axis.
function tower(r: Rig, p: number, id: string): Rig {
  const single = id === 'world-cadillac-pushthrough-single-leg-tower';
  const prep = id !== 'ex-bridging-02';
  const kneesOnly = id.endsWith('--var-prep');
  const lift = (kneesOnly ? 0 : prep ? 0.116 : 0.202) * ease(p, 0.12, 1);
  const chest: Vec3 = [single ? -0.16 : -0.015, 0, BED + 0.11];
  const pelvis: Vec3 = [
    chest[0] + Math.sqrt(0.43 ** 2 - (lift - 0.017) ** 2),
    0,
    BED + 0.093 + lift,
  ];
  const torso = spine(
    pelvis,
    chest,
    [-lift, 0, 1],
    [(pelvis[0] + chest[0]) / 2, 0, BED + 0.093 + lift * 0.44],
  );
  // The bottom-loaded bar rotates upward from the sliding hinge on the
  // upright. As the legs reach, it moves slightly away from the shoulders.
  const pushthroughPivot = [1.05, 1.24] as const;
  const pushthroughDeg = blend(96, kneesOnly ? 112 : single ? 127 : prep ? 131 : 133, p);
  const [x, z] = cadillacPushThroughBarPos(pushthroughDeg, pushthroughPivot);
  const angle = rad(prep ? 103 - 11 * p : 142 - 15 * p);
  const toe = xz(angle);
  const ankle = prep
    ? minus([x, 0.097, z], scale(toe, 0.151))
    : plus(minus([x, 0.112, z], scale(toe, 0.091)), scale(xz(angle + Math.PI / 2), 0.037));
  const foot = end(ankle, [-1, 0.058, 0.52], toe);
  if (single) {
    const free = longLeg(
      bodyFrame(torso).hip(-1),
      [-0.124, -0.055, 1],
      [-1, -0.054, 0],
      [-0.28, 0, 1],
    );
    return plantedArms(
      withLegs(
        {
          ...r,
          ...torso,
          pushthroughDeg,
          pushthroughPivot,
          poseFeatureKo: '한 발로 바를 받치고 반대쪽 다리를 위로 뻗은 모습',
        },
        [free, foot],
      ),
    );
  }
  return plantedArms(
    withLegs(
      {
        ...r,
        ...torso,
        pushthroughDeg,
        pushthroughPivot,
        trajectoryFocus: kneesOnly ? 'rFoot' : 'pelvis',
        poseFeatureKo: kneesOnly
          ? '등과 골반을 테이블에 두고 두 무릎 조금 펴기'
          : prep
            ? '발볼로 바를 받치고 골반을 조금씩 들기'
            : '발아치를 바에 걸고 골반을 들어 등부터 내려오기',
      },
      symmetric(foot),
    ),
  );
}

// Lying with the head toward the uprights reverses the two hand lanes.
function chestPress(r: Rig, p: number): Rig {
  const pushthroughPivot = [1.05, 1.01] as const;
  const pushthroughDeg = blend(91, 109, p);
  const [x, z] = cadillacPushThroughBarPos(pushthroughDeg, pushthroughPivot);
  const torso = spine([0, 0, BED + 0.093], [0.43, 0, BED + 0.113], [0, 0, 1], [0.22, 0, BED + 0.092]);
  const feet = symmetric(end([-0.455, -0.107, BED + 0.061], [-0.25, -0.04, 1], [-0.98, 0, -0.17]));
  const hands = symmetric(end([x, -0.18, z], [-0.55, -1, -0.24], [0, 0, 1]));
  return {
    ...r,
    ...pose('등을 테이블에 둔 채 양손으로 바를 위로 밀기', 'rHand', ['shoulders', 'core'], torso, feet, hands),
    pushthroughPivot,
    pushthroughDeg,
    lGrip: 'bar',
    rGrip: 'bar',
  };
}

function proneLegSprings(r: Rig): Rig {
  const palm = end([0.669, 0.182, BED + 0.054], [0.1, 1, -0.13], [0.34, -1, -0.13]);
  return withArms(r, symmetric(palm));
}

// The seated pedal press and the standing pump face opposite directions.
function pump(r: Rig): Rig {
  const torso = spine([0.56, 0, 0.858], [0.56, 0, 1.289], [-1, 0, 0]);
  const hand = bentArm(
    bodyFrame(torso).shoulder(1),
    [-0.28, -0.37, -1],
    [-1, 0.1, 0.46],
    [-1, 0, 0.28],
  );
  const toe = unit([-0.9, 0, -1]);
  const right = end(
    minus(pedalAt(r.pedalDeg!, -0.09, 0.013), scale(toe, 0.139)),
    [-1, -0.15, 0.55],
    toe,
  );
  const left = end([0.58, 0.12, 0.082], [-1, 0.14, 0.35], [-1, 0, -0.28]);
  return withArms(
    withLegs(
      { ...r, ...torso, poseFeatureKo: '한 발로 서서 몸통을 세우고 반대 발로 페달 누르기' },
      [left, right],
    ),
    symmetric(hand),
  );
}

function backPress(r: Rig): Rig {
  const deg = r.pedalDeg!;
  const hand = end(
    pedalAt(deg, 0.202, 0.035),
    [-0.83, 0.65, 0.14],
    plus(xz(rad(180 + deg)), [0, -0.55, 0]),
  );
  return withArms(
    { ...r, poseFeatureKo: '두 발을 바닥에 두고 등 뒤 페달을 양손으로 누르기' },
    symmetric(hand),
  );
}

function kneelingMermaid(r: Rig, p: number): Rig {
  const pedalDeg = blend(30, 12, p);
  const tilt = rad(38 * p);
  const axis = xz(Math.PI / 2 + tilt);
  const pelvis: Vec3 = [0.6, 0.035, 0.449];
  const torso = spine(
    pelvis,
    plus(pelvis, scale(axis, 0.417)),
    [0, -1, 0],
    plus(pelvis, scale(xz(Math.PI / 2 + tilt * 0.72), 0.21)),
    [1, 0, 0],
  );
  const { hip, shoulder } = bodyFrame(torso);
  const leg = (s: number) => bentLeg(hip(s), [0, -0.055, -1], [0, 1, 0.06], [0, 1, -0.24]);
  const low = end(
    pedalAt(pedalDeg, 0.029, 0.035),
    [-0.14, -1, -0.13],
    plus(xz(rad(180 + pedalDeg)), [0, 0.36, 0]),
  );
  const arc = rad(15 + 109 * p);
  const high = longArm(shoulder(1), [Math.cos(arc), -0.13, Math.sin(arc)], [0.42, 0.62, 0.1]);
  return withArms(
    withLegs(
      {
        ...r,
        ...torso,
        pedalDeg,
        poseFeatureKo: '두 무릎을 바닥에 대고 페달을 누르며 옆구리 늘리기',
      },
      [leg(-1), leg(1)],
    ),
    [low, high],
  );
}

function oneHandPress(r: Rig): Rig {
  const deg = r.pedalDeg!;
  const low = end(pedalAt(deg, 0.092, 0.035), [0.54, 1, 0.29], xz(rad(180 + deg)));
  // Keep the bun and forehead outside the front edge of the seat.
  // Both feet stay planted while the supporting elbow follows the pedal.
  // Move the pelvis 37 mm back over the planted feet, rather than moving
  // the head/hand toward the seat. The original contact fit compressed the
  // pelvis-to-chest distance below 305 mm during the first half of the press.
  const base = spine([0.800, 0, 0.858], [r.chest[0] + 0.14, 0, r.chest[2]], r.antHint, [
    0.632,
    0,
    r.spineMid[2] - 0.022,
  ]);
  const side = longArm(bodyFrame(base).shoulder(1), [0.29, -1, 0.05], [0.2, -0.1, 1]);
  const foot = end([0.769, -0.109, 0.082], [-0.87, -0.14, 0.35], [-1, 0, -0.28]);
  return withArms(
    withLegs(
      { ...r, ...base, poseFeatureKo: '한 팔을 옆으로 뻗고 반대 손으로 페달 누르기' },
      symmetric(foot),
    ),
    [low, side],
  );
}

function frontFrog(r: Rig): Rig {
  const hand = end([0.134, -0.224, SEAT + 0.035], [-0.56, -0.74, 0.86], [-1, 0, -0.16]);
  // The heels travel 65 mm above the pedal. Compensate for its changing
  // slope at the ball of the foot without changing the height of the squat.
  const drop = (0.065 - 0.013 * Math.cos(rad(r.pedalDeg!))) / 0.139;
  const turnout = 0.298;
  const toe: Vec3 = [-Math.sqrt(1 - drop * drop - turnout * turnout), -turnout, -drop];
  const foot = end(
    minus(pedalAt(r.pedalDeg!, -0.109, 0.013), scale(toe, 0.139)),
    [-0.48, -1, 0.17],
    toe,
  );
  return withArms(withLegs(r, symmetric(foot)), symmetric(hand));
}

function reversePike(r: Rig, p: number): Rig {
  // Keep a small press behind the hips while the legs extend out of
  // the tuck. The triceps exercise uses the same seat facing -X.
  const seat = sampleChairCorrection('crawled-chair-teaser-tricep-press', 0)!;
  const elevation = rad(blend(57, 44, p)),
    shin = rad(blend(-14, 26, p));
  const leg = bentLeg(
    bodyFrame(seat).hip(1),
    [-Math.cos(elevation), -0.02, Math.sin(elevation)],
    [-Math.cos(shin), 0.02, Math.sin(shin)],
    [-Math.cos(shin), 0, Math.sin(shin)],
  );
  return withLegs(
    {
      ...r,
      ...seat,
      trajectoryFocus: 'rFoot',
      poseFeatureKo: '두 손으로 뒤쪽 페달을 지지하고 양다리를 사선으로 펴기',
    },
    symmetric(leg),
  );
}

function shortBox(r: Rig): Rig {
  const { shoulder, front, right, up } = bodyFrame(r);
  const arm = (s: number) =>
    bentArm(
      shoulder(s),
      plus(front, plus(scale(right, 0.51 * s), scale(up, -0.77))),
      plus(front, plus(scale(right, -0.69 * s), scale(up, 0.58))),
      plus(front, scale(right, -0.52 * s)),
    );
  return withArms(
    {
      ...r,
      shortBoxStrapFoot: 'both',
      poseFeatureKo: '발을 스트랩에 걸고 팔을 둥글게 모아 몸통을 뒤로 기울이기',
    },
    [arm(-1), arm(1)],
  );
}

function seatedReach(r: Rig, p: number): Rig {
  const left = end([-0.217, -0.245, MAT_TOP + 0.036], [-1, -0.48, -0.12], [0.58, -1, -0.24]);
  const right = bentArm(
    bodyFrame(r).shoulder(1),
    [0.62, 0.38, -0.91 + 1.31 * p],
    [1, -0.29, 0.67 - 0.19 * p],
    [1, 0, 0.48],
  );
  return withArms({ ...r, poseFeatureKo: '왼손으로 바닥을 짚고 오른팔만 앞으로 뻗기' }, [
    left,
    right,
  ]);
}

function obliqueCurl(r: Rig, p: number): Rig {
  const chest = plus(r.chest, [0, 0, 0.02 * (1 - p)]);
  const torso = { ...r, chest };
  return withArms(torso, cradleHead(torso, 0.36, 0.105, 0.159, 0.009));
}

function blockTwist(r: Rig, p: number): Rig {
  const supportZ = MAT_TOP + 0.105;
  const yogaBlockCenter: Vec3 = [-0.14, 0, MAT_TOP + 0.0525];
  const angle = rad(34 * p);
  const torso = spine(
    [-0.14, 0, supportZ + 0.093],
    [-0.14, 0, supportZ + 0.517],
    [Math.cos(angle), Math.sin(angle), 0],
    undefined,
    [0, 1, 0],
  );
  const foot = end([0.613, 0.163, MAT_TOP + 0.038], [0, 0.083, 1], [0.65, 0, 1]);
  const { front, right, up } = bodyFrame(torso);
  const palm = (s: number) =>
    end(
      plus(torso.chest, plus(scale(front, 0.22), plus(scale(right, 0.066 * s), scale(up, -0.131)))),
      plus(scale(right, s), scale(up, -0.82)),
      plus(scale(front, 0.16), plus(up, scale(right, -0.14 * s))),
    );
  return withArms(
    withLegs(
      {
        ...r,
        ...torso,
        supportZ,
        yogaBlockCenter,
        poseFeatureKo: '블록에 앉아 손을 가슴 앞에 모으고 몸통 돌리기',
      },
      symmetric(foot),
    ),
    [palm(-1), palm(1)],
  );
}

function freeArms(r: Rig, p: number): Rig {
  const carriageX = 0.131 - 0.318 * p;
  const pelvis: Vec3 = [0.436 - 0.209 * p, 0, 1.058 - 0.138 * p];
  const torso = spine(pelvis, plus(pelvis, [0.084, 0, 0.418]), [1, 0, -0.2]);
  const hand = longArm(bodyFrame(torso).shoulder(1), [0.12, 1, -0.09], [0.12, 0, -1]);
  // Match the supported front split at the high bar setting (+45 mm
  // in height and 25 mm closer to the carriage than the middle setting).
  const front = end([0.713, -0.061, 0.652], [0.98, 0.086, 0.55], [1, 0, -0.196]);
  const rear = end([carriageX - 0.108, 0.123, 0.486], [0.8, 0.25, -0.83], [0.29, 0.92, -0.29]);
  return withArms(
    withLegs(
      { ...r, ...torso, carriageX, poseFeatureKo: '팔을 양옆으로 벌려 상체를 세운 모습 관찰하기' },
      [front, rear],
    ),
    symmetric(hand),
  );
}

// A short, independent arc for each handle. The sternum remains between
// the two straps as the carriage moves and the elbows open out.
const sternum = withStraps(
  (t) => {
    const p = ease(t),
      lean = rad(29 * p);
    const pelvis: Vec3 = [0.178, 0, PAD + 0.097];
    const axis = xz(Math.PI / 2 - lean);
    const torso = spine(
      pelvis,
      plus(pelvis, scale(axis, 0.424)),
      [-Math.cos(lean), 0, Math.sin(lean)],
      plus(pelvis, plus(scale(axis, 0.205), [0.043 * p, 0, 0])),
    );
    const { front, right, up, hip } = bodyFrame(torso);
    const reach = plus(
      scale(front, 0.194 - 0.086 * p),
      plus(scale(right, 0.119 + 0.241 * p), scale(up, -0.066 - 0.053 * p)),
    );
    const grip = end(plus(torso.chest, reach), [0.63, -1, -0.67], [-1, 0.21, 0.43]);
    // The upper calves pass just over the two 108 mm shoulder blocks.
    const leg = end(plus(hip(1), [-0.762, 0.014, -0.035]), [0, -0.097, 1], [-0.15, 0, 1]);
    return pose(
      '등을 둥글게 말며 가슴 앞 손잡이를 양옆으로 벌리기',
      'rHand',
      ['core', 'back', 'shoulders'],
      torso,
      symmetric(leg),
      symmetric(grip),
    );
  },
  false,
  0.052,
);

function barrelReach(r: Rig, p: number): Rig {
  // Match the surface of the 330 mm vault, allowing for the thickness
  // of the pelvis and shoulder blades instead of resting joint centres on it.
  const torso = spine(
    [-0.06, 0, 0.931],
    [-0.494, 0, 0.936 + 0.095 * (1 - p)],
    [0.11, 0, 1],
    [-0.286, 0, 0.971 - 0.009 * (1 - p)],
  );
  const foot = end([0.439, 0.1, 0.418], r.rKneePole, [1, 0, -0.12]);
  return arcingReach(
    withLegs(
      { ...r, ...torso, poseFeatureKo: '두 발을 가로대에 걸고 등을 기대며 팔 뻗기' },
      symmetric(foot),
    ),
    rad(blend(72, 178, p)),
    0.24,
  );
}

function classicTeaser(r: Rig, p: number): Rig {
  const angle = rad(blend(3, 43, p));
  const direction = xz(angle);
  const foot = longLeg(
    bodyFrame(r).hip(1),
    direction,
    xz(angle + Math.PI / 2),
    xz(angle + rad(12)),
  );
  return arcingReach(
    withLegs(
      { ...r, poseFeatureKo: '두 다리와 가슴을 함께 들며 손을 발끝 쪽으로 뻗기' },
      symmetric(foot),
    ),
    rad(blend(123, 21, p)),
    0.173,
  );
}

function arcingReach(r: Rig, a: number, spread: number): Rig {
  const arm = longArm(
    bodyFrame(r).shoulder(1),
    [Math.cos(a), spread, Math.sin(a)],
    [-Math.sin(a), 0.34, Math.cos(a)],
  );
  return withArms(r, symmetric(arm));
}

function turnUnderArm(r: Rig, t: number): Rig {
  const { shoulder } = bodyFrame(r);
  // As the ribs turn, sweep in front of the forehead. Keep the supporting
  // palm and hip direction fixed. Allow enough room for both heels.
  const arc = ease(t, 0.26, 0.61) * (1 - ease(t, 0.68, 0.95));
  const direction = plus(r.lHandForward!, [0.56 * arc, -0.13 * arc, 0]);
  const arm = longArm(shoulder(-1), direction, [-1, -0.13, 0.02]);
  return {
    ...r,
    lHand: arm.at,
    lElbowPole: arm.pole,
    lHandForward: arm.forward,
    lFoot: [r.lFoot[0], -0.075, r.lFoot[2]],
    rFoot: [r.rFoot[0], 0.075, r.rFoot[2]],
  };
}

const plow = withStraps(
  (t) => {
    const p = ease(t),
      torso = prone(0.116, BOX, 1.12 * p);
    const { shoulder, hip } = bodyFrame(torso);
    const angle = rad(blend(-98, -12, p));
    // Below the pad the handles must clear the rails. Draw them in only
    // once the hands have passed above the moving box.
    const close = ease(t, 0.52, 0.88);
    const length = blend(0.425, 0.483, close);
    const pull: Vec3 = [
      length * Math.cos(angle),
      blend(-0.247, -0.095, close),
      length * Math.sin(angle),
    ];
    const grip = end(plus(shoulder(1), pull), [-Math.sin(angle), -0.52, Math.cos(angle)], pull);
    const foot = longLeg(hip(1), [1, 0, 0.061 + 0.018 * p], [0, -0.095, -1], [1, 0, -0.13]);
    return {
      ...pose(
        '두 팔을 내려 스트랩을 잡고 엉덩이 옆으로 당기기',
        'rHand',
        ['back', 'shoulders', 'core'],
        torso,
        symmetric(foot),
        symmetric(grip),
      ),
      withLongbox: true,
    };
  },
  false,
  0.095,
);

// The catalogue keeps an old "side-bend-trapeze" slug. The lesson is the
// side-lying bicycle, with the top hand gripping the upright. Keep the knee
// and ankle at hip height as the heel folds in, then extend on the return.
// https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-side-leg-springs-bicycle/
const sideBicycle: Contact = (r, _p, _id, returning, t) => {
  const torso = spine(
    [0.183, 0.092, BED + 0.1695],
    [0.595, 0.092, BED + 0.19],
    [0, -1, 0],
    [0.392, 0.092, BED + 0.228],
    [0, 0, -1],
  );
  const { hip } = bodyFrame(torso);
  const forward = ease(t, 0, 0.455);
  const thigh = returning
    ? 11 - 14 * ease(t, 0, 0.38) + 35 * ease(t, 0.2, 1)
    : 11 + 39 * forward - 18 * ease(t, 0.54, 1);
  const shin = returning
    ? -5 - 66 * ease(t, 0, 0.682) + 12 * ease(t, 0.63, 1)
    : -5 + 39 * forward - 93 * ease(t, 0.35, 1);
  const axis = (a: number): Vec3 => [-Math.cos(rad(a)), -Math.sin(rad(a)), 0];
  const top = bentLeg(hip(-1), axis(thigh), axis(shin), axis(shin + 34));
  const angle = Math.asin((BED + 0.053 - hip(1)[2]) / 0.783);
  const lower = end(
    plus(hip(1), scale(unit([-Math.cos(angle), -0.054, Math.sin(angle)]), 0.783)),
    [0, -1, 0],
    [-Math.cos(angle), -0.44, Math.sin(angle)],
  );
  const post = end([1.05, 0.31, 0.946], [0, 0.74, 0.86], [1, 0.22, 0]);
  const rest = end([1.012, -0.172, BED + 0.048], [0, 1, 0.098], [0.62, -0.76, -0.09]);
  return {
    ...r,
    ...pose(
      '옆으로 누워 위쪽 다리를 앞으로 뻗고 무릎을 접어 뒤로 밀기',
      'lFoot',
      ['glutes', 'core', 'obliques'],
      torso,
      [top, lower],
      [post, rest],
    ),
    sideLegSpring: 'left',
    lGrip: 'post',
    surfaceAligned: true,
    supportZ: BED,
  };
};

const cyclingContacts = {
  'world-cadillac-cadillac-side-bend-trapeze': sideBicycle,
  'world-cadillac-cadillac-side-bend-trapeze--var-hold': sideBicycle,
  'world-cadillac-cadillac-side-bend-trapeze--var-pulse': sideBicycle,
};

export function hasCyclingReturnPath(id: string): boolean {
  return Object.hasOwn(cyclingContacts, id);
}

// Keep the source id and classification, including observation-only
// examples. A corrected contact does not grant a new dedicated lesson.
const originalContacts = {
  'expanded-reformer-rowing-sternum': (r, _p, _id, _back, t) => ({ ...r, ...sternum(t) }),
  'expanded-barrel-back-stretch': barrelReach,
  'crawled-mat-teaser-classic': classicTeaser,
  'world-mat-seated-mermaid-rotation': (r, _p, _id, _back, t) => turnUnderArm(r, t),
  'world-reformer-longbox-pulling-straps-plow': (r, _p, _id, _back, t) => ({ ...r, ...plow(t) }),
  'crawled-cadillac-monkey': monkey,
  'crawled-cadillac-tower-prep': tower,
  'crawled-chair-standing-leg-pump': pump,
  'ex-bridging-02': tower,
  'ex-core-02': shortBox,
  'ex-extension-02': (r, _p, _id, _back, t) => ({ ...r, ...ladderSwan(t, true, true) }),
  'expanded-chair-long-back-arm': backPress,
  'expanded-chair-mermaid-kneeling': kneelingMermaid,
  'expanded-chair-push-down-one-arm': oneHandPress,
  'original-mat-seated-arm-reach--var-one-arm': seatedReach,
  'world-cadillac-cadillac-guillotine': tower,
  'world-cadillac-cadillac-prone-legspring-glute-lift': proneLegSprings,
  'world-cadillac-legsprings-prone-hamstring-curl': proneLegSprings,
  'world-cadillac-pushthrough-single-leg-tower': tower,
  'world-cadillac-pushthrough-press-up': chestPress,
  'world-cadillac-trapeze-breathing': (r, _p, _id, _back, t) => ({
    ...r,
    pushthroughDeg: undefined,
    ...supportedTable['crawled-cadillac-9-essential-flow'](t),
  }),
  'world-chair-chair-frog-facing-front': frontFrog,
  'world-chair-chair-reverse-pike': reversePike,
  'world-mat-oblique-chest-lift': obliqueCurl,
  'world-mat-yogablock-seated-posture-twist': blockTwist,
  'world-reformer-reformer-front-splits-hands-free': freeArms,
} satisfies Record<string, Contact>;

// Timing is applied by the player before sampling. Bind only reviewed
// variants to the source track and retain the selected exercise's scope.
function timed(parent: keyof typeof originalContacts, ...kinds: Array<'hold' | 'pulse' | 'prep'>) {
  const motion: Contact = originalContacts[parent];
  const share: Contact = (r, p, _id, back, t) => motion(r, p, parent, back, t);
  return Object.fromEntries(kinds.map((k) => [parent + '--var-' + k, share] as const));
}

export const contactRefinements = {
  ...originalContacts,
  ...cyclingContacts,
  ...timed('ex-bridging-02', 'hold'),
  ...timed('ex-core-02', 'hold', 'prep'),
  ...timed('ex-extension-02', 'prep'),
  ...timed('expanded-reformer-rowing-sternum', 'pulse', 'hold'),
  ...timed('expanded-chair-push-down-one-arm', 'hold', 'prep'),
  ...timed('expanded-chair-long-back-arm', 'pulse', 'hold'),
  ...timed('expanded-chair-mermaid-kneeling', 'prep'),
  ...timed('expanded-barrel-back-stretch', 'prep'),
  ...timed('crawled-mat-teaser-classic', 'hold', 'prep'),
  ...timed('crawled-cadillac-tower-prep', 'hold'),
  ...timed('crawled-chair-standing-leg-pump', 'pulse'),
  ...timed('world-mat-oblique-chest-lift', 'pulse', 'hold'),
  ...timed('world-reformer-longbox-pulling-straps-plow', 'hold', 'prep'),
  ...timed('world-cadillac-legsprings-prone-hamstring-curl', 'hold', 'pulse', 'prep'),
  ...timed('world-cadillac-trapeze-breathing', 'hold'),
  ...timed('world-chair-chair-frog-facing-front', 'pulse', 'hold'),
  'world-cadillac-cadillac-guillotine--var-prep': tower,
  ...timed('world-cadillac-cadillac-prone-legspring-glute-lift', 'hold', 'prep'),
  ...timed('world-chair-chair-reverse-pike', 'prep'),
  ...timed('world-reformer-reformer-front-splits-hands-free', 'prep'),
  'world-cadillac-trapeze-breathing--var-miniball': (r, p, id, back, t) => ({
    ...originalContacts['world-cadillac-trapeze-breathing'](r, p, id, back, t),
    propPlacement: 'knees',
  }),
  'world-chair-chair-frog-facing-front--var-loopband': (r) => ({
    ...frontFrog(r),
    propPlacement: 'thighs',
  }),
  'world-chair-chair-reverse-pike--var-miniball': (r, p) => ({
    ...reversePike(r, p),
    propPlacement: 'knees',
  }),
  'world-mat-yogablock-seated-posture-twist--var-miniball': (r, p) => ({
    ...blockTwist(r, p),
    propPlacement: 'knees',
  }),
} satisfies Record<string, Contact>;
