import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  bentLeg,
  blend,
  bodyFrame,
  cadillacPushThroughBarPos,
  ease,
  end,
  longArm,
  longLeg,
  plus,
  pose,
  rad,
  sagittalLeg,
  spine,
  supine,
  symmetric,
  type Pair,
  type Pose,
  type Spine,
  type Track,
} from './pose';
import { armsOnBed, dart, helicopter, quadruped, restingLeg } from './ground';
import { armLabels, boxing, springArms, supineArmArc, upright } from './springArms';

export const BED = 0.578;
const braced = symmetric(end([0.987, 0.254, BED + 0.067], [0, 0.09, 1], [0.27, 0, 1]));

function rollback(t: number, twist: boolean): Pose {
  const curve = twist ? ease(t, 0, 0.68) : 0;
  const sweep = twist ? ease(t, 0.34, 1) : 0;
  const yaw = rad(-39 * sweep);
  const torso = spine(
    [0.235, 0, BED + 0.097],
    [0.235 - 0.224 * curve, 0, BED + 0.527 - 0.104 * curve],
    [Math.cos(yaw), Math.sin(yaw), 0.64 * curve],
    [0.235 - 0.207 * curve, 0, BED + 0.317 - 0.052 * curve],
    [0, 1, 0],
  );
  const { shoulder } = bodyFrame(torso);
  const x = shoulder(1)[0] + (twist ? 0.487 : blend(0.506, 0.174, ease(t)));
  const z = torso.chest[2] + (twist ? 0.054 + 0.062 * curve : 0.034 - 0.078 * ease(t));
  const right = end([x, 0.151, z], [-0.32, 0.53, -1], [0.87, 0, -0.3]);
  const a = Math.PI * 0.89 * sweep;
  const left = twist
    ? end(
        plus(shoulder(-1), [0.487 * Math.cos(a), -0.47 * Math.sin(a), 0.054 + 0.062 * curve]),
        [-0.32, -0.53, -1],
        [Math.cos(a), -Math.sin(a), -0.18],
      )
    : symmetric(right)[0];
  return {
    ...pose(
      twist
        ? '등을 반쯤 말아 한 손으로 바를 잡고 반대 팔 뒤로 열기'
        : '두 손으로 바를 가슴 앞까지 당기기',
      twist ? 'lHand' : 'rHand',
      twist ? ['core', 'obliques'] : ['back', 'shoulders'],
      torso,
      braced,
      [left, right],
    ),
    rolldownBar: [x, z],
  };
}

function latBar(t: number): Pose {
  const torso = supine(0.032, BED);
  const a = rad(91 - 94 * ease(t));
  const arm = longArm(
    bodyFrame(torso).shoulder(1),
    [Math.cos(a), 0.148, Math.sin(a)],
    [0, 1, -0.28],
  );
  return {
    ...pose(
      '양팔을 펴고 바를 천장에서 허벅지 쪽으로 내리기',
      'rHand',
      ['back', 'shoulders'],
      torso,
      symmetric(end([0.524, 0.111, BED + 0.067], [0, 0, 1], [1, 0, -0.33])),
      symmetric(arm),
    ),
    rolldownBar: [arm.at[0], arm.at[2]],
    rolldownBarAnchorX: -1.05,
  };
}

function pushThrough(t: number, feet: boolean): Pose {
  const p = ease(t);
  const pushthroughPivot = feet ? [1.05, 1.245] as const : undefined;
  const pushthroughDeg = feet ? blend(95, 120.5, p) : blend(5, -19, p);
  const [x, z] = cadillacPushThroughBarPos(pushthroughDeg, pushthroughPivot);
  if (feet) {
    const torso = supine(0.425, BED);
    const legs = symmetric(end([x + 0.04, 0.097, z - 0.146], [-1, 0.074, 0.05], [-0.31, 0, 1]));
    return {
      ...pose(
        '안전 스트랩 체결 후 양발볼로 바를 위로 밀기',
        'rFoot',
        ['quads', 'core'],
        torso,
        legs,
        armsOnBed(torso, BED),
      ),
      pushthroughDeg,
      pushthroughPivot,
    };
  }
  const torso = spine(
    [0.235, 0, BED + 0.097],
    [0.235 + 0.224 * p, 0, BED + 0.527 - 0.092 * p],
    [1, 0, -0.52 * p],
    [0.235 + 0.038 * p, 0, BED + 0.315],
  );
  const arms = symmetric(end([x, 0.141, z], [0.25, 1, -0.83], [0.81, 0, -0.18]));
  return {
    ...pose(
      '두 발로 기둥을 지지하며 바를 앞으로 밀기',
      'chest',
      ['core', 'back', 'shoulders'],
      torso,
      braced,
      arms,
    ),
    pushthroughDeg,
  };
}

type Springs = 'frog' | 'circles' | 'walk' | 'scissors' | 'helicopter';
const springLabels = {
  frog: '뒤꿈치를 붙이고 벌린 무릎을 사선으로 펴기',
  circles: '양발을 나란히 내리고 바깥으로 원 그리기',
  walk: '두 다리를 길게 뻗어 번갈아 작은 걸음 걷기',
  scissors: '두 다리를 가위처럼 길게 교차하기',
  helicopter: '앞뒤로 벌린 다리를 좌우로 돌려 위치 바꾸기',
};

function springLegs(torso: Spine, t: number, action: Springs): Pair {
  const { hip } = bodyFrame(torso);
  const p = ease(t);
  switch (action) {
    case 'frog': {
      const a = rad(39 + 5 * p);
      const reach = 0.371 + 0.407 * p;
      const leg = end(
        plus(hip(1), [reach * Math.cos(a), -0.049, reach * Math.sin(a)]),
        [-Math.sin(a), 1.04, Math.cos(a)],
        [0.44, 0.42, 0.83],
      );
      return symmetric(leg);
    }
    case 'circles': {
      const a = 1.89 * Math.PI * p;
      const angle = rad(54 + 30 * Math.cos(a));
      const width = rad(29 * Math.sin(Math.PI * p) ** 2 * ease(t, 0.34, 0.665) - 1.85);
      return symmetric(sagittalLeg(hip(1), angle, width));
    }
    case 'walk':
    case 'scissors': {
      const delta = action === 'walk' ? 19 * Math.sin(2.5 * Math.PI * t) : 41 * (2 * p - 1);
      return [sagittalLeg(hip(-1), rad(55 - delta)), sagittalLeg(hip(1), rad(55 + delta))];
    }
    case 'helicopter':
      return helicopter(torso, t, 35);
  }
}

function legSprings(t: number, action: Springs): Pose {
  const held = action === 'helicopter';
  const torso = supine(held ? -0.114 : 0.027, BED);
  const arms = held
    ? symmetric(end([-1.022, 0.255, BED + 0.157], [0, 1, 0.12], [-1, 0, 0.19]))
    : armsOnBed(torso, BED);
  return {
    ...pose(
      springLabels[action],
      'rFoot',
      ['core', 'adductors', 'glutes'],
      torso,
      springLegs(torso, t, action),
      arms,
    ),
    legSprings: true,
  };
}

function proneSprings(t: number, curl: boolean): Pose {
  // Feet towards the spring tower. The palms stay under the forehead.
  const torso = spine(
    [0.012, 0, BED + 0.1],
    [0.442, 0, BED + 0.135],
    [0, 0, -1],
    [0.23, 0, BED + 0.105],
  );
  const { hip } = bodyFrame(torso);
  const hands = symmetric(end([0.607, 0.083, BED + 0.039], [-0.18, 1, 0.1], [0, -1, -0.02]));
  const a = rad(14 + 92 * ease(t));
  const shin: Vec3 = [-Math.cos(a), 0, Math.sin(a)];
  if (curl) {
    const leg = bentLeg(hip(1), [-1, 0, -0.051], shin, shin);
    return {
      ...pose(
        '넓적다리를 테이블에 두고 양뒤꿈치 당기기',
        'rFoot',
        ['glutes', 'back'],
        torso,
        symmetric(leg),
        hands,
      ),
      legSprings: true,
    };
  }
  const legs: Pair = [
    restingLeg(hip(-1), -1),
    longLeg(hip(1), [-1, 0, 0.04 + 0.262 * ease(t)], [0, 0, -1]),
  ];
  return {
    ...pose(
      '골반을 고정하고 스프링을 건 다리만 길게 들기',
      'rFoot',
      ['glutes', 'core'],
      torso,
      legs,
      hands,
    ),
    sideLegSpring: 'right',
  };
}

function sideSprings(t: number, clam: boolean): Pose {
  const torso = spine([-0.167, 0, BED + 0.155], [-0.588, 0, BED + 0.196], [0, -1, 0]);
  const { hip, shoulder } = bodyFrame(torso);
  const arms: Pair = [
    longArm(shoulder(-1), [-1, -0.079, 0.006], [0, -1, 0.17]),
    end([-1.023, -0.244, BED + 0.397], [0.19, -0.49, 1], [-1, 0, 0.22]),
  ];
  const p = ease(t);
  let legs: Pair;
  if (clam) {
    const pivot = rad(41 * p);
    legs = [
      end([0.39, 0.013, BED + 0.065], [0, -1, 0.005], [1, 0.11, 0]),
      end(
        [0.39, 0.013 + 0.068 * Math.sin(pivot), BED + 0.065 + 0.076 * Math.cos(pivot)],
        [0, -Math.cos(pivot), Math.sin(pivot)],
        [1, 0.11, 0],
      ),
    ];
  } else {
    const a = 1.79 * Math.PI * p;
    legs = [
      longLeg(hip(-1), [1, 0, -0.003], [0, -1, 0]),
      longLeg(hip(1), [1, -0.414 * Math.sin(a), 0.216 - 0.208 * Math.cos(a)], [0, -1, 0]),
    ];
  }
  return {
    ...pose(
      clam
        ? '뒤꿈치가 맞닿도록 두고 위쪽 무릎 열기'
        : '아래 다리를 두고 위 발에 건 스프링으로 원 그리기',
      'rFoot',
      ['glutes', 'obliques'],
      torso,
      legs,
      arms,
    ),
    sideLegSpring: 'right',
  };
}

function tabletopExtension(t: number): Pose {
  // Leave the spring a clear lane beside the shoulder on the way to the
  // working foot. The other hand and knee remain inside the bed's near edge.
  const base = quadruped(BED, 'reach', t);
  const shift = (v: Vec3): Vec3 => plus(v, [0, 0.115, 0]);
  const hip = shift(bodyFrame(base).hip(1));
  const distance = base.rFoot[0] - hip[0];
  const swing = -Math.asin(0.197 / distance);
  return {
    ...base,
    pelvis: shift(base.pelvis),
    spineMid: shift(base.spineMid),
    chest: shift(base.chest),
    lHand: shift(base.lHand),
    rHand: shift(base.rHand),
    lFoot: shift(base.lFoot),
    rFoot: [hip[0] + distance * Math.cos(swing), hip[1] - 0.197, base.rFoot[2]],
    rKneePole: [
      base.rKneePole[0] * Math.cos(swing),
      base.rKneePole[0] * Math.sin(swing),
      base.rKneePole[2],
    ],
    sideLegSpring: 'right',
  };
}

function kneelingOrSeated(t: number, action: 'triceps' | 'row' | 'expansion' | 'salute'): Pose {
  const seated = action === 'salute';
  const { torso, feet } = upright(-0.055, BED, seated ? 1 : -1, !seated);
  const arms = springArms(torso, action, t);
  return {
    ...pose(armLabels[action], 'rHand', ['back', 'shoulders', 'core'], torso, feet, arms),
    armSpringsFrom: [-1.05, action === 'triceps' ? 1.68 : seated ? 1.03 : 1.386],
  };
}

function standing(t: number, punch: boolean): Pose {
  const p = ease(t);
  const turn = punch ? rad(17 - 34 * p) : 0;
  const x = 1.461;
  const torso = spine(
    [x, 0, 0.814],
    [x, 0, 1.244],
    [Math.cos(turn), Math.sin(turn), 0],
    [x, 0, 1.029],
    [0, 1, 0],
  );
  const feet: Pair = punch
    ? symmetric(end([x, 0.235, 0.067], [1, 0.2, 0], [1, 0.16, -0.28]))
    : [
        end([x + 0.188, -0.115, 0.067], [1, -0.08, 0], [1, 0, -0.26]),
        end([x - 0.188, 0.115, 0.067], [1, 0.08, 0], [1, 0, -0.26]),
      ];
  return {
    ...pose(
      punch ? '골반을 고정하고 가슴을 돌려 양팔 번갈아 밀기' : '두 발을 앞뒤로 두고 양팔 모으기',
      'rHand',
      ['core', 'shoulders', 'obliques'],
      torso,
      feet,
      punch ? boxing(torso, p) : springArms(torso, 'hug', t),
    ),
    armSpringsFrom: [1.05, 1.212],
  };
}

export const cadillacTracks = {
  'world-cadillac-rollback-single-arm-twist': (t) => rollback(t, true),
  'world-cadillac-rollback-chest-opener': (t) => rollback(t, false),
  'world-cadillac-rollback-supine-lat-press': latBar,
  'world-cadillac-pushthrough-seated-forward': (t) => pushThrough(t, false),
  'world-cadillac-pushthrough-supine-footwork': (t) => pushThrough(t, true),
  'world-cadillac-legsprings-frog': (t) => legSprings(t, 'frog'),
  'world-cadillac-legsprings-circles': (t) => legSprings(t, 'circles'),
  'world-cadillac-legsprings-walking': (t) => legSprings(t, 'walk'),
  'world-cadillac-legsprings-scissors': (t) => legSprings(t, 'scissors'),
  'world-cadillac-legsprings-prone-hamstring-curl': (t) => proneSprings(t, true),
  'world-cadillac-legsprings-side-circles': (t) => sideSprings(t, false),
  'world-cadillac-legsprings-side-clam': (t) => sideSprings(t, true),
  'world-cadillac-armsprings-supine-circles': (t) => {
    const torso = supine(0.039, BED);
    const legs = symmetric(end([0.515, 0.121, BED + 0.067], [0, 0.08, 1], [1, 0, -0.27]));
    return {
      ...pose(
        '양팔을 허벅지 쪽으로 누른 뒤 옆으로 큰 원 그리기',
        'rHand',
        ['shoulders', 'back'],
        torso,
        legs,
        supineArmArc(torso, t),
      ),
      armSpringsFrom: [-1.05, 1.268],
    };
  },
  'world-cadillac-armsprings-triceps-press': (t) => kneelingOrSeated(t, 'triceps'),
  'world-cadillac-armsprings-hug-a-tree': (t) => standing(t, false),
  'world-cadillac-armsprings-kneeling-rowing': (t) => kneelingOrSeated(t, 'row'),
  'world-cadillac-armsprings-boxing': (t) => standing(t, true),
  'world-cadillac-cadillac-prone-dart': (t) => ({
    ...dart(0.034, BED, t),
    armSpringsFrom: [-1.05, 1.138],
  }),
  'world-cadillac-cadillac-quadruped-hip-extension': tabletopExtension,
  'world-cadillac-cadillac-kneeling-chest-expansion': (t) => kneelingOrSeated(t, 'expansion'),
  'world-cadillac-cadillac-armsprings-salute': (t) => kneelingOrSeated(t, 'salute'),
  'world-cadillac-cadillac-prone-legspring-glute-lift': (t) => proneSprings(t, false),
  'specialty-cadillac-cadillac-leg-spring-helicopter-scissors': (t) => legSprings(t, 'helicopter'),
} satisfies Record<string, Track>;
