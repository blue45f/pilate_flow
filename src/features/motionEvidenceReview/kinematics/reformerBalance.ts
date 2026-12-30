import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  bentLeg,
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
  sagittalHinge,
  scale,
  spine,
  supine,
  symmetric,
  unit,
  type Pair,
  type Pose,
  type Track,
} from './pose';
import { foldedLeg, heelClosures, prone, xz } from './ground';
import { BOX, withStraps } from './reformer';
import { PAD } from './reformerFeet';

// High bar centre (0.825, y, 0.575), padded radius 22mm. The wrist is
// above and slightly behind the grip, with the fingers pointing forward.
const grip: Vec3 = [0.798, 0.171, 0.612];
const onBar = symmetric(end(grip, [-0.64, 1, -0.19], [1, 0, -0.45]));

function sideJump(t: number): Pose {
  const contact: Vec3 = [0.922, -0.036, 0.674];
  const roll = ease(t, 0.32, 0.711);
  const flight = ease(t, 0.711, 1);
  const theta = rad(17 + 56 * roll + 12 * flight);
  const toe: Vec3 = [Math.sin(theta), -Math.cos(theta), 0];
  const ankle = plus(plus(contact, scale(toe, -0.141)), [-0.104 * flight, 0, 0]);
  const carriageX = blend(0.046, -0.247, ease(t, 0, 0.711)) - 0.104 * flight;
  const torso = spine(
    [carriageX + 0.269, 0.109, PAD + 0.153],
    [carriageX - 0.141, 0.084, PAD + 0.204],
    [0, -1, 0],
  );
  const { hip } = bodyFrame(torso);
  const folded = bentLeg(
    hip(-1),
    [-0.515, -0.857, -0.04],
    [0.99, 0.139, 0.036],
    [0.55, 0.81, 0.018],
  );
  const launch = end(ankle, [0, -1, 0.08], toe);
  const arms: Pair = [
    end([carriageX - 0.396, 0.081, PAD + 0.081], [0, -0.98, 0.31], [-1, 0, 0.22]),
    end([carriageX - 0.042, -0.202, PAD + 0.035], [0.8, -0.93, 0.31], [1, -0.03, -0.15]),
  ];
  return {
    ...pose(
      '아래 다리를 접고 위쪽 발로 보드를 밀었다가 부드럽게 착지',
      'pelvis',
      ['glutes', 'quads', 'obliques'],
      torso,
      [folded, launch],
      arms,
    ),
    carriageX,
    withJumpboard: true,
  };
}

function boxSwan(t: number, dive: boolean): Pose {
  const press = ease(t, 0, dive ? 0.57 : 1);
  const float = dive ? ease(t, 0.57, 1) : 0;
  const lift = rad(5 + 16 * press);
  const angle = lift - rad(13 * float);
  const top = BOX + 0.098;
  const dz = top + 0.426 * Math.sin(lift) - grip[2];
  const reach = 0.323 + 0.204 * press;
  const carriageX =
    grip[0] - Math.sqrt(reach ** 2 - dz ** 2) - 0.426 * Math.cos(lift) - 0.056 + 0.069 * float;
  const pelvis: Vec3 = [carriageX + 0.056, 0, top];
  const torso = spine(
    pelvis,
    plus(pelvis, scale(xz(angle), 0.426)),
    [Math.sin(angle), 0, -Math.cos(angle)],
    [pelvis[0] + 0.214, 0, top + 0.041 * press - 0.028 * float],
  );
  const { hip, shoulder } = bodyFrame(torso);
  const legs = symmetric(
    longLeg(hip(1), [-1, 0.052, 0.035 + 0.045 * press + 0.24 * float], [0, 0.052, -1]),
  );
  const hands = dive
    ? symmetric(
        end(
          mix(grip, plus(shoulder(1), [0.525, 0.052, 0.011]), float),
          [-0.54, 1, -0.12],
          [1, 0, -0.45 + 0.45 * float],
        ),
      )
    : onBar;
  return {
    ...pose(
      dive
        ? '풋바를 밀어 가슴을 들고 양팔을 뻗어 다이브'
        : '숏박스에 골반을 대고 풋바를 밀며 가슴 들기',
      'chest',
      ['back', 'glutes', 'shoulders'],
      torso,
      legs,
      hands,
    ),
    carriageX,
    withLongbox: dive,
    withShortbox: !dive,
  };
}

const overheadPress = withStraps(
  (t) => {
    const torso = supine(0.306, BOX);
    const { hip, shoulder } = bodyFrame(torso);
    const legs = symmetric(foldedLeg(hip(1), 91));
    const theta = rad(104 - 99 * ease(t));
    const arms = symmetric(
      longArm(shoulder(1), [Math.cos(theta), 0.177, Math.sin(theta)], [0, 1, -0.22]),
    );
    return {
      ...pose(
        '무릎은 고정하고 두 팔을 머리 위에서 허벅지 옆으로 내리기',
        'rHand',
        ['core', 'shoulders', 'back'],
        torso,
        legs,
        arms,
      ),
      withLongbox: true,
    };
  },
  false,
  0.116,
);

function boxBack(t: number, rock: boolean): Pose {
  const p = ease(t);
  const carriageX = 0.029;
  const px = carriageX + (rock ? 0.051 : 0.297);
  const torso = prone(px, BOX, rock ? 0.37 + 0.63 * p : 0.53 + 0.22 * p);
  const { hip } = bodyFrame(torso);
  const shin = xz(rad(146 - 5 * p));
  const tap = rock ? 0 : heelClosures(t);
  const leg = rock
    ? bentLeg(hip(1), xz(rad(8 + 10 * p)), shin, shin)
    : longLeg(hip(1), [1, -0.085 + 0.144 * tap, 0.077 + 0.25 * p], [0, 0, -1]);
  const arm = rock
    ? end(plus(leg.at, [0, -0.043, 0]), [0, -1, -0.31], [0.58, 0.25, 0.81])
    : end([carriageX - 0.279, -0.179, BOX + 0.017], [0.25, -1, 0.05], [-0.89, 0.31, -0.43]);
  return {
    ...pose(
      rock
        ? '양손으로 발목을 잡고 발등을 밀어 가슴과 허벅지 들어 올리기'
        : '박스 앞 모서리를 잡고 두 다리를 들어 뒤꿈치 가볍게 맞대기',
      'rFoot',
      ['glutes', 'back', 'adductors'],
      torso,
      symmetric(leg),
      symmetric(arm),
    ),
    carriageX,
    withLongbox: true,
  };
}

type KneeAction = 'flat' | 'bear' | 'wheel';
const labels = {
  flat: '가슴을 고정하고 등을 곧게 편 채 무릎으로 캐리지 밀기',
  bear: '두 손은 풋바에 두고 무릎을 살짝 띄운 채 캐리지 밀기',
  wheel: '무릎부터 어깨를 일직선으로 세워 캐리지 밀기',
};

function kneeSeries(t: number, action: KneeAction): Pose {
  const p = ease(t);
  const hover = action === 'bear';
  const kneeX =
    action === 'wheel' ? 0.321 - 0.245 * p : hover ? 0.366 - 0.126 * p : 0.285 - 0.174 * p;
  const knee: Vec3 = [kneeX, 0, PAD + 0.049 + (hover ? 0.03 : 0)];
  const heelZ = PAD + 0.137;
  const carriageX = kneeX - Math.sqrt(0.39 ** 2 - (heelZ - knee[2]) ** 2) + 0.103;
  const ankle: Vec3 = [carriageX - 0.103, 0.086, heelZ];
  let pelvis: Vec3, chest: Vec3;
  if (action === 'wheel') {
    chest = sagittalHinge(knee, grip, 0.822, 0.531, 1);
    pelvis = mix(knee, chest, 0.4 / 0.822);
  } else if (hover) {
    pelvis = plus(knee, [-0.252, 0, Math.sqrt(0.4 ** 2 - 0.252 ** 2)]);
    chest = plus(pelvis, [0.414, 0, 0.106]);
  } else {
    chest = [0.449, 0, 1.005];
    pelvis = sagittalHinge(knee, chest, 0.4, 0.426, 1);
  }
  const torso = spine(pelvis, chest, [chest[2] - pelvis[2], 0, pelvis[0] - chest[0]]);
  const thigh = minus(knee, pelvis);
  const shin = minus(ankle, plus(knee, [0, 0.086, 0]));
  const legs = symmetric(end(ankle, minus(unit(thigh), unit(shin)), [0.13, 0, -1]));
  return {
    ...pose(
      labels[action],
      action === 'wheel' ? 'chest' : 'rFoot',
      ['core', 'shoulders', 'quads'],
      torso,
      legs,
      onBar,
    ),
    carriageX,
  };
}

function scapularGlide(t: number): Pose {
  const p = ease(t);
  const carriageX = -0.279;
  const heel: Vec3 = [carriageX - 0.106, 0.086, PAD + 0.136];
  const chest: Vec3 = [0.679, 0, 1.074 + 0.043 * p];
  const spineAxis = unit([chest[0] - heel[0], 0, chest[2] - heel[2]]);
  const pelvis = plus([heel[0], 0, heel[2]], scale(spineAxis, 0.779));
  const torso = spine(pelvis, chest, [spineAxis[2], 0, -spineAxis[0]]);
  const legs = symmetric(end(heel, [1, 0, -1], [0.15, 0, -1]));
  return {
    ...pose(
      '캐리지와 골반을 안정시킨 채 풋바를 밀어 날개뼈 사이 넓히기',
      'chest',
      ['shoulders', 'core'],
      torso,
      legs,
      onBar,
    ),
    carriageX,
  };
}

function flatMassage(t: number): Pose {
  const p = ease(t, 0, 0.69);
  const lower = ease(t, 0.69, 1);
  const theta = rad(48 - 29 * lower);
  const toe = unit([Math.cos(theta), 0.13, Math.sin(theta)]);
  const ankle = plus([0.792, 0.128, 0.575], scale(toe, -0.14));
  const carriageX = ankle[0] - blend(0.448, 0.765, p) - 0.136;
  const torso = spine(
    [carriageX + 0.136, 0, PAD + 0.098],
    [carriageX + 0.119, 0, PAD + 0.52],
    [1, 0, 0],
  );
  const legs = symmetric(end(ankle, [0, 0.34, 1], toe));
  const arms = symmetric(
    end([carriageX - 0.186, 0.138, PAD + 0.148], [-1, 0.82, -0.04], [-1, 0, -0.33]),
  );
  return {
    ...pose(
      '어깨받침을 짚고 등을 길게 세운 채 두 다리를 펴 발목 움직이기',
      'pelvis',
      ['quads', 'adductors', 'core'],
      torso,
      legs,
      arms,
    ),
    carriageX,
  };
}

// Deck and carriage are at different elevations. The ankle is above the
// support, and the toe direction is expressed in the current stance.
const deck = 0.388;
function skate(t: number, splits: boolean): Pose {
  const p = ease(t);
  const carriageX = 0.198 - (splits ? 0.282 : 0.22) * p;
  const freeX = carriageX + 0.321;
  const fixedX = 1.04;
  const center = (fixedX + freeX) * 0.5;
  const sideTravel = (fixedX - freeX) * 0.5 - 0.086;
  const z = splits ? deck + 0.056 + Math.sqrt(0.771 ** 2 - sideTravel ** 2) : 1.076;
  const x = splits ? center : 0.816;
  const pelvis: Vec3 = [x, splits ? 0 : 0.064, z];
  const chest: Vec3 = plus(pelvis, splits ? [0, -0.024, 0.424] : [0, -0.187, 0.38]);
  const torso = spine(pelvis, chest, [0, -1, splits ? -0.056 : -0.48]);
  const foot = (x: number, z: number) => end([x, -0.055, z + 0.056], [0, -1, 0], [0, -1, -0.29]);
  const legs: Pair = [foot(freeX, PAD), foot(fixedX, deck)];
  const { shoulder } = bodyFrame(torso);
  const arm = (side: number) =>
    longArm(
      shoulder(side),
      splits ? [side, -0.07, -0.052] : [0.036 * side, -1, -0.036],
      [0, 0.71, -0.54],
    );
  return {
    ...pose(
      splits
        ? '플랫폼과 캐리지를 딛고 중심을 유지하며 양다리 벌리기'
        : '앞을 향한 두 발을 나란히 두고 캐리지 쪽 다리만 옆으로 밀기',
      'lFoot',
      ['adductors', 'glutes', 'quads'],
      torso,
      legs,
      [arm(-1), arm(1)],
    ),
    carriageX,
  };
}

function reverseLunge(t: number): Pose {
  const p = ease(t);
  const carriageX = 0.198 - 0.285 * p;
  const x = 0.89 - 0.109 * p;
  const z = 1.176 - 0.226 * p;
  const torso = spine([x, 0, z], [x + 0.138 * p, 0, z + 0.427 - 0.028 * p], [1, 0, -0.31 * p]);
  const front = end([0.979, -0.086, deck + 0.056], [1, 0, 0], [1, 0, -0.27]);
  const back = end([carriageX + 0.24, 0.086, PAD + 0.137], [0.54, 0, -1], [0.25, 0, -1]);
  const theta = rad(-66 + 69 * p);
  const arms = symmetric(longArm(bodyFrame(torso).shoulder(1), xz(theta), [0, 1, -0.28]));
  return {
    ...pose(
      '앞발은 플랫폼에 두고 뒷발로 캐리지를 밀며 천천히 앉기',
      'pelvis',
      ['glutes', 'quads', 'core'],
      torso,
      [front, back],
      arms,
    ),
    carriageX,
  };
}

function lunge(t: number, eves: boolean): Pose {
  const p = ease(t);
  const z = 0.777 - (eves ? 0.117 : 0.161) * p;
  const x = 0.489 - 0.062 * p;
  const y = -0.302;
  const pelvis: Vec3 = [x, y, z];
  const torso = spine(pelvis, [x + 0.311, y, z + 0.285], [0.694, 0, -0.721]);
  const { hip } = bodyFrame(torso);
  const front = end([0.665, -0.452, 0.063], [1, -0.11, 0], [1, 0, -0.34]);
  const kneeY = -0.162,
    kneeZ = PAD + 0.049;
  const kneeX = x - Math.sqrt(0.4 ** 2 - (hip(1)[1] - kneeY) ** 2 - (z - kneeZ) ** 2);
  const rearReach = 0.701 + 0.076 * p;
  const stride = Math.sqrt(rearReach ** 2 - (hip(1)[1] - kneeY) ** 2 - (z - PAD - 0.135) ** 2);
  const carriageX = eves ? kneeX - Math.sqrt(0.39 ** 2 - 0.086 ** 2) + 0.103 : x - stride + 0.103;
  const heel: Vec3 = [carriageX - 0.103, kneeY, PAD + 0.135];
  const knee: Vec3 = [kneeX, kneeY, kneeZ];
  const rear = end(
    heel,
    eves ? minus(unit(minus(knee, hip(1))), unit(minus(heel, knee))) : [0.71, 0, -1],
    [0.129, 0, -1],
  );
  const outer = end([grip[0], -0.234, grip[2]], [-0.94, -0.44, -0.31], [1, 0, -0.45]);
  const inner = end([grip[0], 0.076, grip[2]], [-1, 0.3, -0.17], [1, 0, -0.45]);
  return {
    ...pose(
      eves
        ? '뒷무릎으로 패드를 밀며 골반 앞쪽 길게 늘이기'
        : '한 발은 바닥에 두고 뒷발로 캐리지를 밀며 골반 낮추기',
      'pelvis',
      ['glutes', 'quads', 'core'],
      torso,
      [front, rear],
      [outer, inner],
    ),
    carriageX,
  };
}

export const reformerBalanceTracks = {
  'world-reformer-jumpboard-side-lying-jump': sideJump,
  'world-reformer-shortbox-swan': (t) => boxSwan(t, false),
  'world-reformer-longbox-swan-dive': (t) => boxSwan(t, true),
  'world-reformer-longbox-overhead-press': overheadPress,
  'world-reformer-reformer-bear-crawl': (t) => kneeSeries(t, 'bear'),
  'world-reformer-reformer-wheelbarrow': (t) => kneeSeries(t, 'wheel'),
  'world-reformer-reformer-knee-stretch-flat': (t) => kneeSeries(t, 'flat'),
  'world-reformer-reformer-stomach-massage-flat': flatMassage,
  'world-reformer-reformer-standing-lunge': (t) => lunge(t, false),
  'world-reformer-reformer-reverse-lunge': reverseLunge,
  'world-reformer-reformer-skating': (t) => skate(t, false),
  'world-reformer-reformer-side-splits-heavy': (t) => skate(t, true),
  'world-reformer-reformer-eves-lunge-stretch': (t) => lunge(t, true),
  'world-reformer-longbox-grasshopper': (t) => boxBack(t, false),
  'world-reformer-longbox-rocking': (t) => boxBack(t, true),
  'world-reformer-fusion-mobility-reformer-scapular-pushup': scapularGlide,
} satisfies Record<string, Track>;
