import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  bentLeg,
  blend,
  bodyFrame,
  ease,
  end,
  longArm,
  longLeg,
  mix,
  plus,
  pose,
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
import {
  armsOnBed,
  cradleHead,
  dart,
  foldedLeg,
  heelClosures,
  MAT_TOP as mat,
  plantedFeet,
  prone,
  quadruped,
  restingLeg,
  ROLLER_TOP as roller,
  separatedLegs,
  teaserPose,
  xz,
} from './ground';

function obliqueLift(t: number, cycling: boolean): Pose {
  const p = ease(t);
  const base = supine(0.035, mat, cycling ? 1 : ease(t, 0, 0.82));
  const turn = rad(cycling ? blend(-23, 23, p) : 23 * ease(t, 0.25, 1));
  const torso = {
    ...base,
    antHint: [base.antHint[0], Math.sin(turn), Math.cos(turn)] as Vec3,
    pelvisRight: [0, 1, 0] as Vec3,
  };
  const { hip } = bodyFrame(torso);
  const legs: Pair = cycling
    ? [
        foldedLeg(hip(-1), blend(111, 32, p), blend(105, 18, p)),
        foldedLeg(hip(1), blend(32, 111, p), blend(18, 105, p)),
      ]
    : plantedFeet(0.508, mat);
  return pose(
    cycling
      ? '굽힌 무릎 쪽으로 흉곽 돌리며 반대 다리 뻗기'
      : '두 발을 짚고 가슴을 들어 대각선 회전',
    cycling ? 'rFoot' : 'chest',
    ['obliques', 'core'],
    torso,
    legs,
    cradleHead(torso),
  );
}

function doubleStraight(t: number): Pose {
  const torso = supine(0.01, mat, 0.91);
  const angle = rad(83 - 49 * ease(t));
  const leg = longLeg(
    bodyFrame(torso).hip(1),
    [Math.cos(angle), -0.061, Math.sin(angle)],
    [-Math.sin(angle), 0.22, Math.cos(angle)],
    [Math.cos(angle), 0.25, Math.sin(angle)],
  );
  return pose(
    '뒤꿈치를 모아 양다리를 나란히 내리기',
    'rFoot',
    ['core', 'adductors'],
    torso,
    symmetric(leg),
    cradleHead(torso),
  );
}

function bridgeKick(t: number): Pose {
  const torso = spine(
    [0, 0, mat + 0.32],
    [-0.383, 0, mat + 0.112],
    [-0.46, 0, 1],
    [-0.19, 0, mat + 0.198],
  );
  const [support] = plantedFeet(0.408, mat);
  const leg = sagittalLeg(bodyFrame(torso).hip(1), rad(8 + 74 * ease(t)));
  return pose(
    '한 발로 골반 높이를 지키며 반대 다리 차올리기',
    'rFoot',
    ['glutes', 'core'],
    torso,
    [support, leg],
    armsOnBed(torso, mat),
  );
}

function seatedSpiral(t: number, saw: boolean): Pose {
  const rot = rad(saw ? 51 * ease(t, 0, 0.68) : 41 * ease(t));
  const flex = saw ? ease(t, 0.32, 1) : 0;
  const torso = spine(
    [-0.23, 0, mat + 0.071],
    [-0.23 + 0.191 * flex, 0.108 * flex, mat + 0.505 - 0.112 * flex],
    [Math.cos(rot), Math.sin(rot), -0.54 * flex],
    [-0.23 + 0.038 * flex, 0.025 * flex, mat + 0.319],
    [0, 1, 0],
  );
  const { hip, right, front, shoulder } = bodyFrame(torso);
  const legs = symmetric(
    longLeg(hip(1), [1, saw ? 0.213 : -0.057, -0.043], [0, 0.03, 1], [0.1, 0, 1]),
  );
  const arm = (side: number) => {
    if (!saw) {
      // Keep a soft elbow in the horizontal plane while the ribcage turns.
      const along = scale(right, side);
      return end(plus(shoulder(side), scale(along, 0.53535)), [-front[0], -front[1], -0.23], along);
    }
    const axis = mix(scale(right, side), [-side, 0.008 * side, 0.64 * side], flex);
    return longArm(shoulder(side), axis, [0, side * 0.24, -1]);
  };
  return pose(
    saw ? '몸통 회전 뒤 반대 손을 발 바깥으로 뻗기' : '뒤꿈치를 나란히 두고 양팔과 가슴 함께 회전',
    'lHand',
    ['core', 'obliques', 'back'],
    torso,
    legs,
    [arm(-1), arm(1)],
  );
}

type SideKick = 'bicycle' | 'circle' | 'inner' | 'beats';

function sideKick(t: number, action: SideKick): Pose {
  const torso = spine(
    [0.092, 0, mat + 0.153],
    [-0.34, 0, mat + 0.196],
    [0, -1, 0],
    [-0.137, 0, mat + 0.183],
  );
  const { hip, shoulder } = bodyFrame(torso);
  const arms: Pair = [
    longArm(shoulder(-1), [-1, 0, 0.014], [0, -1, 0.1]),
    end([-0.282, -0.283, mat + 0.035], [0.74, -1, 0.32], [-1, 0.02, -0.21]),
  ];
  const p = ease(t);
  let lower = longLeg(hip(-1), [1, -0.09, -0.002], [0, -1, 0.12]);
  let upper;
  let label: string;
  switch (action) {
    case 'bicycle': {
      // Sweep the femur forward, fold the heel, then extend behind the hip.
      const a = rad(11 + 47 * ease(t, 0, 0.32) - 74 * ease(t, 0.38, 0.88));
      const b = a - rad(18 + 89 * (ease(t, 0.27, 0.58) - ease(t, 0.63, 1)));
      const shin: Vec3 = [Math.cos(b), -Math.sin(b), 0.025];
      upper = bentLeg(hip(1), [Math.cos(a), -Math.sin(a), 0.11], shin, shin);
      label = '위 다리로 앞을 쓸고 뒤꿈치를 접어 뒤로 밀기';
      break;
    }
    case 'circle': {
      const a = 1.66 * Math.PI * p;
      upper = longLeg(
        hip(1),
        [1, -0.68 * Math.sin(a) - 0.31, 0.42 - 0.39 * Math.cos(a)],
        [0, -1, 0],
      );
      label = '앞에서 위로, 다시 뒤로 위 다리 크게 돌리기';
      break;
    }
    case 'inner':
      upper = end([0.385, -0.32, mat + 0.064], [0.42, -0.46, 1], [0.32, -1, -0.32]);
      lower = longLeg(hip(-1), [1, 0.018, 0.017 + 0.206 * p], [0, -1, 0], [0.03, -1, 0]);
      label = '위 발을 앞에 세우고 아래 다리 안쪽 들어 올리기';
      break;
    case 'beats': {
      const lift = 0.155 * ease(t, 0, 0.38);
      const close = 0.062 * (1 - Math.cos(5 * Math.PI * t)) * 0.5;
      upper = longLeg(hip(1), [1, -0.064, lift - close], [0, -1, 0.12]);
      lower = longLeg(hip(-1), [1, -0.064, lift + close], [0, -1, 0.12]);
      label = '두 다리를 띄운 채 안쪽 허벅지 모았다 열기';
      break;
    }
  }
  return pose(
    label,
    action === 'inner' ? 'lFoot' : 'rFoot',
    ['adductors', 'glutes', 'obliques'],
    torso,
    [lower, upper],
    arms,
  );
}

function teaserTwo(t: number): Pose {
  const torso = teaserPose(-0.055, mat, 34);
  const arms = symmetric(longArm(bodyFrame(torso).shoulder(1), [1, 0.071, 0.158], [0, 1, -0.35]));
  return pose(
    'V자 균형을 지키며 두 다리만 함께 내리기',
    'rFoot',
    ['core', 'quads'],
    torso,
    separatedLegs(torso, 48 - 32 * ease(t), -0.04),
    arms,
  );
}

// Use the tangent from the fixed knee to the crosswise roller. The clear
// radius includes the 68 mm cylinder and 42 mm for the lower-leg surface.
function shinOnRoller(hip: Vec3) {
  const thigh = xz(rad(-3));
  const knee = plus(hip, scale(thigh, 0.4));
  const dx = 0.664 - knee[0];
  const dz = knee[2] - 0.113;
  const angle = Math.asin(0.11 / Math.hypot(dx, dz)) - Math.atan2(dz, dx);
  return bentLeg(hip, thigh, xz(angle), xz(angle - rad(18)));
}

export function breaststroke(t: number, onRoller = false): Pose {
  const lift = ease(t, 0.31, 1);
  const torso = prone(0.056, mat, lift);
  const { hip, shoulder } = bodyFrame(torso);
  const a = Math.PI * ease(t, 0.25, 1);
  const wrist = plus(
    shoulder(1),
    scale([-0.98 * Math.cos(a), -0.98 * Math.sin(a) - 0.08, 0.02 - 0.11 * lift], 0.496),
  );
  const r = end(
    mix([-0.557, -0.211, mat + 0.078], wrist, ease(t, 0, 0.28)),
    [Math.sin(a), -Math.cos(a), 0.36],
    [-Math.cos(a), -Math.sin(a), 0.03],
  );
  const leg = onRoller ? shinOnRoller(hip(1)) : restingLeg(hip(1));
  const base = pose(
    onRoller
      ? '정강이를 롤러에 올리고 양팔을 옆으로 쓸며 가슴 들기'
      : '팔을 길게 뻗어 양옆으로 쓸며 윗등 들기',
    'rHand',
    ['back', 'shoulders'],
    torso,
    symmetric(leg),
    symmetric(r),
  );
  const support = onRoller ? { withFoamRollerUnderShins: true } : {};
  return { ...base, ...support };
}

function heelBeats(t: number): Pose {
  const torso = prone(0.074, mat, 0);
  const { hip } = bodyFrame(torso);
  const s = heelClosures(t);
  const leg = longLeg(hip(1), [1, -0.122 + 0.184 * s, 0.125], [0, -0.22, -1], [1, -0.28, 0.085]);
  const arms = symmetric(end([-0.536, -0.081, mat + 0.037], [0.18, -1, 0.09], [0, 1, -0.05]));
  return pose(
    '이마를 받치고 두 다리를 띄워 뒤꿈치 모으기',
    'rFoot',
    ['adductors', 'glutes'],
    torso,
    symmetric(leg),
    arms,
  );
}

function deadBug(t: number, onRoller: boolean): Pose {
  const top = onRoller ? roller : mat;
  const torso = supine(0.048, top);
  const { hip, shoulder } = bodyFrame(torso);
  const p = ease(t);
  const angle = rad(90 + 77 * p);
  const arms: Pair = [
    longArm(shoulder(-1), xz(angle), [0, -1, 0]),
    onRoller ? armsOnBed(torso, mat)[1] : longArm(shoulder(1), [0, 0, 1], [0, 1, 0]),
  ];
  const legs: Pair = [
    onRoller ? plantedFeet(0.54, mat)[0] : foldedLeg(hip(-1), 90),
    foldedLeg(hip(1), 90 - 61 * p, 90 - 72 * p),
  ];
  return {
    ...pose(
      onRoller
        ? '한 손과 반대 발을 짚고 대각선으로 뻗기'
        : '테이블탑에서 반대 팔과 다리 멀리 보내기',
      'rFoot',
      ['core', 'obliques'],
      torso,
      legs,
      arms,
    ),
    withFoamRollerUnderSpine: onRoller,
  };
}

export function toeTaps(t: number, onRoller: boolean): Pose {
  const torso = supine(0.048, onRoller ? roller : mat);
  const { hip } = bodyFrame(torso);
  const bottom = onRoller ? 33 : 46;
  return {
    ...pose(
      '무릎 각도를 유지하며 한쪽 발끝 내리기',
      'rFoot',
      ['core'],
      torso,
      [foldedLeg(hip(-1), 90), foldedLeg(hip(1), 90 - (90 - bottom) * ease(t))],
      armsOnBed(torso, mat),
    ),
    withFoamRollerUnderSpine: onRoller,
  };
}

function angel(t: number, withTap: boolean): Pose {
  const torso = supine(0.03, roller);
  const { hip, shoulder } = bodyFrame(torso);
  const a = rad(23 + 138 * ease(t, 0, withTap ? 0.6 : 1));
  const arms = symmetric(longArm(shoulder(1), [Math.cos(a), Math.sin(a), -0.08], [0, 0, 1]));
  const grounded = plantedFeet(0.524, mat);
  const legs: Pair = withTap
    ? [grounded[0], foldedLeg(hip(1), 34 + 55 * ease(t, 0.43, 1))]
    : grounded;
  return {
    ...pose(
      withTap
        ? '팔을 머리 위로 열며 한 발씩 들어 올리기'
        : '롤러 중심을 지키며 양팔로 큰 반원 그리기',
      'rHand',
      ['core', 'shoulders'],
      torso,
      legs,
      arms,
    ),
    withFoamRollerUnderSpine: true,
  };
}

function marching(t: number): Pose {
  const torso = supine(0.044, roller);
  const { hip } = bodyFrame(torso);
  const march = (side: number) => {
    const p = side > 0 ? ease(t, 0.245, 1) : 1 - ease(t, 0, 0.245);
    return end(
      mix([0.541, 0.116 * side, mat + 0.038], foldedLeg(hip(side), 89).at, p),
      [-0.88 * p, side * 0.04, 1],
      [1, side * 0.05, -0.17 * (1 - p)],
    );
  };
  return {
    ...pose(
      '롤러 위에서 양손을 짚고 무릎 번갈아 들기',
      'rFoot',
      ['core', 'glutes'],
      torso,
      [march(-1), march(1)],
      armsOnBed(torso, mat),
    ),
    withFoamRollerUnderSpine: true,
  };
}

function singleCircle(t: number): Pose {
  const torso = supine(0.059, mat);
  const { hip } = bodyFrame(torso);
  const a = Math.PI * 1.8 * ease(t);
  const moving = sagittalLeg(hip(1), rad(71 + 18 * Math.cos(a)), rad(-14 * Math.sin(a)));
  const support = longLeg(hip(-1), [1, 0, -0.071], [0, 0, 1], [0.15, 0, 1]);
  return pose(
    '한쪽 뒤꿈치로 매트를 누르고 반대 다리 원 그리기',
    'rFoot',
    ['core', 'adductors'],
    torso,
    [support, moving],
    armsOnBed(torso, mat),
  );
}

function squat(t: number, reach: boolean): Pose {
  const p = ease(t);
  const s = reach ? 1 : p;
  const yaw = reach ? rad(43 * p) : 0;
  const torso = spine(
    [-0.256 * s, 0, mat + 0.84 - (reach ? 0.432 : 0.31) * s],
    [-0.022 * s, 0.076 * Math.sin(yaw), mat + 1.27 - (reach ? 0.518 : 0.391) * s],
    [Math.cos(yaw), Math.sin(yaw), -0.71 * s],
    [-0.151 * s, 0, mat + 1.052 - (reach ? 0.464 : 0.344) * s],
    [0, 1, 0],
  );
  const { shoulder } = bodyFrame(torso);
  const legs = symmetric(
    end(
      [0, reach ? 0.236 : 0.141, mat + 0.067],
      [1, reach ? 0.68 : 0.19, 0.06],
      [1, reach ? 0.46 : 0.13, -0.32],
    ),
  );
  const arms: Pair = reach
    ? [
        end([0.18, -0.143, mat + 0.336], [0.2, -1, 0], [0.8, 0.52, -0.29]),
        longArm(shoulder(1), [0.55 - 0.58 * p, 0.61, -0.84 + 1.85 * p], [0, 1, -0.42]),
      ]
    : symmetric(
        longArm(
          shoulder(1),
          [Math.cos(rad(-81 + 86 * p)), 0.063, Math.sin(rad(-81 + 86 * p))],
          [-1, 0.43, -1],
        ),
      );
  return pose(
    reach
      ? '낮게 앉아 한 손을 짚듯 내리고 반대 팔을 위로 열기'
      : '골반을 뒤로 접으며 두 팔을 앞으로 뻗기',
    reach ? 'rHand' : 'pelvis',
    reach ? ['quads', 'obliques', 'glutes'] : ['quads', 'glutes', 'core'],
    torso,
    legs,
    arms,
  );
}

function calfRaise(t: number): Pose {
  const a = rad(20 + 36 * ease(t));
  // Keep the forefoot fixed while the ankle describes a small arc around it.
  const foot: Vec3 = [Math.cos(a) * 0.94, Math.cos(a) * 0.34, -Math.sin(a)];
  const ankle: Vec3 = plus([0.134, 0.085, mat + 0.016], scale(foot, -0.149));
  const torso = spine(
    [ankle[0] + 0.014, 0, ankle[2] + 0.775],
    [ankle[0] + 0.014, 0, ankle[2] + 1.205],
    [1, 0, 0],
  );
  const arms = symmetric(
    longArm(bodyFrame(torso).shoulder(1), [0.04, 0.235, -1], [-1, 0.36, 0.04]),
  );
  return pose(
    '발볼을 고정하고 V자 뒤꿈치 함께 올리기',
    'pelvis',
    ['glutes', 'adductors'],
    torso,
    symmetric(end(ankle, [1, 0.32, 0], foot)),
    arms,
  );
}

export const matTracks = {
  'world-mat-criss-cross': (t) => obliqueLift(t, true),
  'world-mat-double-straight-leg-stretch': doubleStraight,
  'world-mat-shoulder-bridge-classic': bridgeKick,
  'world-mat-spine-twist-classic': (t) => seatedSpiral(t, false),
  'world-mat-side-kick-bicycle': (t) => sideKick(t, 'bicycle'),
  'world-mat-side-kick-ronde-de-jambe': (t) => sideKick(t, 'circle'),
  'world-mat-side-kick-inner-thigh-lift': (t) => sideKick(t, 'inner'),
  'world-mat-side-kick-beats': (t) => sideKick(t, 'beats'),
  'world-mat-teaser-two': teaserTwo,
  'world-mat-breast-stroke': breaststroke,
  'world-mat-cat-cow-articulation': (t) => quadruped(mat, 'cat', t),
  'world-mat-dead-bug-core': (t) => deadBug(t, false),
  'world-mat-toe-taps': (t) => toeTaps(t, false),
  'world-mat-oblique-chest-lift': (t) => obliqueLift(t, false),
  'world-mat-prone-dart': (t) => dart(0.064, mat, t),
  'world-mat-prone-heel-beats': heelBeats,
  'world-mat-bear-hover': (t) => quadruped(mat, 'hover', t),
  'world-mat-quadruped-donkey-kick': (t) => quadruped(mat, 'kick', t),
  'world-mat-quadruped-fire-hydrant': (t) => quadruped(mat, 'hydrant', t),
  'world-mat-standing-pilates-squat': (t) => squat(t, false),
  'world-mat-standing-pilates-v-calf-raise': calfRaise,
  'world-mat-roller-angel-arms': (t) => angel(t, false),
  'world-mat-roller-marching': marching,
  'world-mat-roller-dead-bug': (t) => deadBug(t, true),
  'world-mat-fusion-mobility-scapular-pushup': (t) => quadruped(mat, 'scapula', t),
  'world-mat-fusion-mobility-deep-squat-thoracic-reach': (t) => squat(t, true),
  'specialty-mat-classical-one-leg-circle-control': singleCircle,
  'specialty-mat-classical-the-saw-spiral-reach': (t) => seatedSpiral(t, true),
  'specialty-mat-home-prop-foamroller-vertical-spine-angel-toetap': (t) => angel(t, true),
} satisfies Record<string, Track>;
