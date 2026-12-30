import type { Vec3 } from '../universal3dExerciseRigs';
import { BED } from '../../features/motionEvidenceReview/kinematics/cadillac';
import { armsOnBed, dart, xz } from '../../features/motionEvidenceReview/kinematics/ground';
import { boxing } from '../../features/motionEvidenceReview/kinematics/springArms';
import {
  blend, bodyFrame, ease, end, longArm, longLeg, mix, plus, pose, rad, sagittalLeg, spine,
  supine, symmetric, type Pair, type Pose, type Spine,
} from '../../features/motionEvidenceReview/kinematics/pose';

const aboveBed = (p: Pose): Pose => ({ ...p, supportZ: BED });
const via = (x: number, z: number): Vec3 => [x, 0, BED + z];
const deckFeet = symmetric(end([0.495, 0.112, BED + 0.071], [0, 0.052, 1], [1, 0, -0.158]));
const labels = {
  breath: '스프링 없이 등을 테이블에 대고 호흡하기',
  rock: '발을 둔 채 골반을 앞뒤로 작게 기울이기',
  fold: '한쪽 발은 그대로 두고 반대쪽 무릎 접기',
  ankle: '다리를 내려놓고 두 발끝 당겼다 뻗기',
  bridge: '발과 윗등으로 테이블을 누르며 골반 조금 들기',
  press: '발바닥을 붙이고 양쪽 손잡이를 허벅지 옆으로 내리기',
};

// Grounded arms and legs are solved in table coordinates. No springs are
// attached unless the catalogue actually uses a handle, bar or foot loop.
function table(t: number, action: keyof typeof labels): Pose {
  const p = ease(t);
  const breath = action === 'breath' ? p : 0;
  const lift = action === 'bridge' ? 0.137 * p : 0;
  const tilt = action === 'rock' ? blend(-0.55, 1, p) : 0;
  const torso = spine(
    via(0.021 - 0.129 * lift - 0.022 * tilt, 0.094 + lift + 0.01 * tilt),
    via(-0.409, 0.107 + 0.009 * breath),
    [0, 0, 1],
    via(-0.195, 0.097 + lift * 0.39 - 0.012 * tilt + 0.005 * breath),
  );
  const { hip, shoulder } = bodyFrame(torso);
  let legs = deckFeet;
  if (action === 'fold') {
    const folded = plus(hip(1), [-0.019, 0.015, 0.398]);
    const ankle = plus(folded, [0.389, 0, -0.019]);
    legs = [deckFeet[0], end(
      mix(deckFeet[1].at, ankle, p),
      [-0.49 * p, 0.052, 1],
      [1, 0, -0.158 + 0.11 * p],
    )];
  }
  if (action === 'ankle') {
    legs = symmetric(end(
      plus(hip(1), [0.78, 0, -0.016]), [0, 0.045, 1], xz(rad(blend(101, 12, p))),
    ));
  }
  const press = action === 'press';
  const angle = rad(blend(89, -2, p));
  const arms = press
    ? symmetric(longArm(shoulder(1), [Math.cos(angle), 0.18, Math.sin(angle)], [0, 1, -0.04]))
    : armsOnBed(torso, BED, 0.227);
  const focus = press ? 'rHand' : action === 'fold' || action === 'ankle' ? 'rFoot' :
    action === 'breath' ? 'chest' : 'pelvis';
  const base = aboveBed(pose(labels[action], focus,
    press ? ['shoulders', 'back'] : action === 'bridge' ? ['core', 'glutes'] : ['core'],
    torso, legs, arms));
  return press ? { ...base, armSpringsFrom: [-1.05, 1.268] } : base;
}

function sideReach(t: number): Pose {
  const p = ease(t);
  const torso = spine(via(-0.025, 0.158), via(-0.45, 0.197), [0, -1, 0]);
  const { hip, shoulder } = bodyFrame(torso);
  const arms: Pair = [
    longArm(shoulder(-1), [-1, -0.128, -0.04], [0, -1, 0.08], [-1, -0.06, 0]),
    end([-0.312, -0.251, BED + 0.032], [-0.18, -0.72, 0.32], [0.98, 0.1, 0]),
  ];
  const legs: Pair = [
    longLeg(hip(-1), [1, -0.07, -0.012], [0, -1, 0]),
    longLeg(hip(1), [1, 0, 0.025 + 0.326 * p], [0, -1, 0]),
  ];
  return aboveBed(pose('아래쪽 팔을 길게 놓고 위쪽 다리만 뻗어 들기',
    'rFoot', ['core', 'glutes'], torso, legs, arms));
}

function standingBoxing(t: number): Pose {
  const p = ease(t);
  const turn = rad(17 - 34 * p);
  const x = 1.424;
  const torso = spine(
    [x, 0, 0.846], [x + 0.037, 0, 1.274], [Math.cos(turn), Math.sin(turn), -0.087],
    [x + 0.019, 0, 1.061], [0, 1, 0],
  );
  return {
    ...pose(
      '기둥을 등지고 서서 골반은 그대로 두고 두 팔 번갈아 밀기',
      'rHand', ['core', 'shoulders', 'obliques'], torso,
      symmetric(end([x, 0.127, 0.072], [1, 0.036, 0], [1, 0.078, -0.15])),
      boxing(torso, p),
    ),
    armSpringsFrom: [1.05, 1.212],
  };
}

function bridgeAt(x: number, height: number): Spine {
  const dy = height - 0.013;
  const pelvis = via(x, 0.095 + height);
  const chest = via(x - Math.sqrt(0.43 ** 2 - dy ** 2), 0.108);
  return spine(pelvis, chest, [0, 0, 1], plus(mix(pelvis, chest, 0.5), [0, 0, -0.012]));
}

function breathingBridge(t: number): Pose {
  // Only the breathing sequence of this multi-part lesson is shown.
  // Support both heels and let the sling swing as the hips rise. The upper back stays on the table.
  const p = ease(t);
  const angle = rad(blend(95, 26, p));
  const lift = 0.158 * p;
  const torso = bridgeAt(-0.435 + Math.sqrt(0.43 ** 2 - (lift - 0.013) ** 2), lift);
  const ankle = torso.pelvis[0] + Math.sqrt(0.779 ** 2 - (1.115 - torso.pelvis[2]) ** 2);
  const feet = symmetric(end([ankle, 0.072, 1.115], [-0.39, 0.038, 1], [0.64, 0, 1]));
  const hand = longArm(bodyFrame(torso).shoulder(1), [Math.cos(angle), 0.159, Math.sin(angle)], [0, 1, -0.09]);
  return {
    ...aboveBed(pose('발뒤꿈치를 매달린 띠에 놓고 바를 내리며 골반 들기',
      'pelvis', ['glutes', 'core', 'back'], torso, feet, symmetric(hand))),
    rolldownBar: [hand.at[0], hand.at[2]], rolldownBarAnchorX: -1.05, trapezeStrap: true,
  };
}

function magician(t: number): Pose {
  const p = ease(t, 0, 0.54);
  const wave = ease(t, 0.42, 1);
  const torso = bridgeAt(-0.122 - 0.026 * p, 0.153 * p);
  const arm = end([-1.05, 0.31, BED + 0.17], [0, 1, 0.54], [-1, 0, 0.07]);
  const leg = sagittalLeg(bodyFrame(torso).hip(1),
    rad(42 - 18 * p + 3 * Math.sin(wave * Math.PI * 2)),
    rad(-1.8 + 9 * Math.sin(2.5 * Math.PI * wave) ** 2));
  return {
    ...aboveBed(pose('기둥을 잡고 골반을 들어 두 다리를 짧게 벌렸다 모으기',
      'rFoot', ['core', 'glutes', 'adductors'], torso, symmetric(leg), symmetric(arm))),
    legSprings: true, lGrip: 'post', rGrip: 'post',
  };
}

function circles(t: number, returning: boolean): Pose {
  const torso = supine(0.029, BED);
  const a = Math.PI * ease(t);
  const leg = sagittalLeg(bodyFrame(torso).hip(1), rad(53 + 26 * Math.cos(a)),
    rad(-1.6 + (returning ? 24 : 0) * Math.sin(a) ** 2));
  return {
    ...aboveBed(pose('골반을 그대로 두고 두 다리를 모아 내린 뒤 바깥으로 원 그리기',
      'rFoot', ['core', 'adductors', 'glutes'], torso, symmetric(leg), armsOnBed(torso, BED))),
    legSprings: true,
  };
}

function butterfly(t: number): Pose {
  const p = ease(t);
  const x = 1.556;
  const torso = spine([x, 0, 0.845], [x, -0.107 * p, 1.274 - 0.017 * p], [1, 0, 0],
    [x, -0.012 * p, 1.062], [0, 1, 0]);
  const { shoulder } = bodyFrame(torso);
  const a = rad(blend(2, 110, p));
  const b = rad(blend(1, -69, p));
  const arms: Pair = [
    longArm(shoulder(-1), [0.28 - 0.78 * p, -Math.cos(b), Math.sin(b)], [-1, -0.08, 0.05]),
    longArm(shoulder(1), [0.28 - 0.17 * p, Math.cos(a), Math.sin(a)], [-1, 0.19, 0.03]),
  ];
  return {
    ...pose('한쪽 팔은 뒤로 내리고 반대 팔은 머리 위로 넘겨 옆구리 늘이기',
      'rHand', ['obliques', 'shoulders'], torso,
      symmetric(end([x, 0.145, 0.072], [1, 0.03, 0], [1, 0.11, -0.15])), arms),
    armSpringsFrom: [1.05, 1.44],
  };
}

function fencing(t: number): Pose {
  const p = ease(t);
  const x = 1.5065 + 0.179 * p;
  const z = 0.072 + Math.sqrt(0.777 ** 2 - (x - 0.086 - 1.196) ** 2);
  const torso = spine([x, 0, z], [x + 0.038 * p, -0.012 - 0.067 * p, z + 0.429 - 0.01 * p],
    [0.16 * p, -1, -0.09 * p], [x + 0.016 * p, -0.033 * p, z + 0.213], [1, 0, 0]);
  const { shoulder } = bodyFrame(torso);
  const arm = (side: number) => end(plus(shoulder(side),
    [0.069 * p, -0.203 - 0.317 * p, 0.074 * p - 0.044]),
    [0.39 * side, 0.07, -1], [0.22, -1, 0.09]);
  return {
    ...pose('바깥쪽 발로 무게를 옮기며 두 손을 나란히 앞으로 밀기',
      'rHand', ['glutes', 'quads', 'shoulders'], torso, [
        end([1.196, 0, 0.072], [-0.12, -1, 0], [-0.12, -1, -0.14]),
        end([1.817, 0, 0.072], [0.32, -1, 0], [0.32, -1, -0.14]),
      ], [arm(-1), arm(1)]),
    armSpringsFrom: [1.05, 1.42],
  };
}

function sideArm(t: number, returning = false): Pose {
  // On the downstroke press first, then reach toward the tower. Come
  // back along the other two edges of the rectangle, still on one hand.
  const down = returning ? ease(t, 0.42, 1) : ease(t, 0, 0.58);
  const out = returning ? ease(t, 0, 0.56) : ease(t, 0.44, 1);
  const bx = 1.239 - out * 0.128;
  const bz = 1.206 - down * 0.304;
  const torso = spine([1.548, 0.016, 0.846], [1.548, 0, 1.275], [0, -1, 0]);
  return {
    ...pose('한 손으로 바를 내려 바깥으로 보낸 뒤 위로 돌아오기',
      'lHand', ['obliques', 'shoulders'], torso, [
        end([1.43, 0.016, 0.072], [-0.03, -1, 0], [-0.07, -1, -0.165]),
        end([1.666, 0.016, 0.072], [0.03, -1, 0], [0.07, -1, -0.165]),
      ], [
        end([bx, 0, bz], [-0.25, 0.85, -0.74], [-1, -0.12, -0.44]),
        longArm(bodyFrame(torso).shoulder(1), [0.14, -0.06, -1], [1, 0.39, 0]),
      ]),
    rolldownBar: [bx, bz], rolldownBarAnchorX: 1.05,
  };
}

// Observe only the supported part of a half hang. The ankle cuffs stay
// directly below their rail, and the upper back remains on the mat.
function halfHang(t: number): Pose {
  const breath = ease(t);
  const ankle: Vec3 = [.633, .145, 1.391];
  const z = .86 + .011 * breath;
  const dx = Math.sqrt(.78 ** 2 - (ankle[2] - z) ** 2 - (ankle[1] - .086) ** 2);
  const pelvis: Vec3 = [ankle[0] - dx, 0, z];
  const chest: Vec3 = [-.323, 0, BED + .107 + .003 * breath];
  const torso = spine(pelvis, chest, [0, 0, 1],
    [-.105, 0, BED + .149 + .005 * breath]);
  const feet = symmetric(end(ankle, [-.78, .09, 1], [.34, .06, 1]));
  return {
    ...pose('하프 행잉에서 양 발목과 윗등이 지지되는 구간 관찰', 'pelvis',
      ['core', 'back'], torso, feet, armsOnBed(torso, BED, .223)),
    supportZ: BED,
    ankleLoops: true,
  };
}

export const supportedTable = {
  'crawled-cadillac-hanging-pullups': halfHang,
  'expanded-cadillac-standing-butterfly': butterfly,
  'expanded-cadillac-standing-fencing': fencing,
  'expanded-cadillac-roll-back-side-arm': sideArm,
  'original-cadillac-table-breath': (t) => table(t, 'breath'),
  'original-cadillac-pelvic-rock': (t) => table(t, 'rock'),
  'original-cadillac-table-knee-fold': (t) => table(t, 'fold'),
  'original-cadillac-table-ankle': (t) => table(t, 'ankle'),
  'original-cadillac-table-bridge': (t) => table(t, 'bridge'),
  'original-cadillac-prone-back-reach': (t) => aboveBed(dart(0.024, BED, 0.62 * t)),
  'original-cadillac-arm-spring-press': (t) => table(t, 'press'),
  'original-cadillac-side-leg-reach': sideReach,
  'ex-upper-03': standingBoxing,
  'crawled-cadillac-9-essential-flow': breathingBridge,
  'crawled-cadillac-airplane-magician': magician,
  'crawled-cadillac-hip-opener-legspring': circles,
} satisfies Record<string, (t: number, returning: boolean) => Pose>;
