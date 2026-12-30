import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  bentArm,
  bentLeg,
  blend,
  bodyFrame,
  ease,
  end,
  longArm,
  pose,
  rad,
  sagittalLeg,
  supine,
  symmetric,
  type End,
  type Pair,
  type Pose,
  type Track,
} from './pose';
import {
  armsOnBed,
  foldedLeg,
  prone,
  reachForLegs,
  separatedLegs,
  swimming,
  teaserPose,
  xz,
} from './ground';
import { armLabels, springArms, supineArmArc, upright } from './springArms';
import { shortBox } from './shortBox';
import { PAD, PELVIS_X, reformerFeetTracks } from './reformerFeet';

export const BOX = 0.638;
const feetInStrap = symmetric(end([0.858, 0.065, 0.443], [0, 0.039, 1], [-0.13, 0, 1]));

// For a fixed rope length, the change in the free segment from the pulley to
// the grip equals the opposite change in carriage position. Solve the scalar
// equation directly so hand travel drives the carriage, including on seeks.
const across = (p: Vec3) => (Math.abs(p[1]) - 0.275) ** 2 + (p[2] - 0.64) ** 2;
function ropeLength(p: Vec3, cx: number): number {
  return cx + Math.sqrt((p[0] + cx + 1.095) ** 2 + across(p));
}

function carriageFor(p: Vec3, length: number): number {
  const dx = p[0] + 1.095;
  return (length ** 2 - dx ** 2 - across(p)) / (2 * (length + dx));
}

export function withStraps(
  build: Track,
  feet = false,
  home = 0.112,
  single?: 'left' | 'right',
): Track {
  const start = build(0);
  const left = feet ? 'lFoot' : 'lHand';
  const right = feet ? 'rFoot' : 'rHand';
  const l = ropeLength(start[left], home);
  const r = ropeLength(start[right], home);
  return (t: number) => {
    const frame = build(t);
    const fromLeft = carriageFor(frame[left], l);
    const fromRight = carriageFor(frame[right], r);
    const carriageX = single === 'left' ? fromLeft : single === 'right' ? fromRight : (fromLeft + fromRight) / 2;
    const shift = (v: Vec3): Vec3 => [v[0] + carriageX, v[1], v[2]];
    return {
      ...frame,
      carriageX,
      ropeToFeet: feet && !single,
      ropeToFoot: feet ? single : undefined,
      ropeToHands: !feet && !single,
      ropeToHand: feet ? undefined : single,
      pelvis: shift(frame.pelvis),
      spineMid: shift(frame.spineMid),
      chest: shift(frame.chest),
      lFoot: shift(frame.lFoot),
      rFoot: shift(frame.rFoot),
      lHand: shift(frame.lHand),
      rHand: shift(frame.rHand),
    };
  };
}

function tictoc(t: number): Pose {
  const carriageX = 0.118;
  const a = rad(31 * ease(t));
  const hipLine: Vec3 = [0, Math.cos(a), -Math.sin(a)];
  const torso = {
    ...supine(carriageX + PELVIS_X, PAD),
    pelvis: [carriageX + PELVIS_X, 0, PAD + 0.093 + 0.022 * ease(t)] as Vec3,
    pelvisRight: hipLine,
  };
  const { hip } = bodyFrame(torso);
  const leg = (s: number) =>
    bentLeg(
      hip(s),
      [0, Math.sin(a) - s * 0.078 * Math.cos(a), Math.cos(a) + s * 0.078 * Math.sin(a)],
      [1, 0, 0],
      [1, 0, -0.18],
    );
  return {
    ...pose(
      '두 무릎을 모은 채 어깨는 두고 골반만 옆으로 기울이기',
      'rFoot',
      ['obliques', 'core'],
      torso,
      [leg(-1), leg(1)],
      armsOnBed(torso, PAD),
    ),
    carriageX,
  };
}

function boxSeries(action: Parameters<typeof shortBox>[3]): Track {
  return (t) => ({
    ...shortBox(t, [0.162, 0, BOX + 0.099], feetInStrap, action),
    withShortbox: true,
    carriageX: 0.082,
  });
}

function boxTeaser(t: number): Pose {
  const p = ease(t);
  const torso = teaserPose(0.166, BOX, 57 - 24 * p);
  const legs = separatedLegs(torso, 13 + 32 * p, -0.047);
  return {
    ...pose(
      '박스 중앙에서 V자로 올라와 두 팔을 머리 위로 열기',
      'rHand',
      ['core', 'quads', 'shoulders'],
      torso,
      legs,
      reachForLegs(torso, 12 + 99 * ease(t, 0.38, 1)),
    ),
    withShortbox: true,
    carriageX: 0.086,
  };
}

function doubleKick(t: number): Pose {
  const extend = ease(t, 0.602, 1);
  const beat = Math.sin(Math.PI * 3 * Math.min(1, t / 0.602)) ** 2;
  const torso = prone(0.115, BOX, extend);
  const { hip, shoulder } = bodyFrame(torso);
  const shin = xz(rad(69 + 43 * beat - 48 * extend));
  const legs = symmetric(bentLeg(hip(1), xz(rad(2 + 3 * extend)), shin, shin));
  const angle = rad(-105 + 107 * extend);
  const arms = symmetric(
    longArm(shoulder(1), [Math.cos(angle), -0.47, Math.sin(angle)], [0, -1, 0.33]),
  );
  return {
    ...pose(
      '뒤꿈치를 세 번 접은 뒤 스트랩을 당기며 가슴과 다리 펴기',
      'rFoot',
      ['glutes', 'back', 'shoulders'],
      torso,
      legs,
      arms,
    ),
    withLongbox: true,
  };
}

type ArmAction = 'hundred' | 'triceps' | 'circles' | 'lat';
const supineLabels = {
  hundred: '상체와 두 다리를 든 채 스트랩을 짧게 펌핑',
  triceps: '위팔을 캐리지에 두고 팔꿈치 펴기',
  circles: '양손으로 스트랩을 누르고 옆으로 큰 원 그리기',
  lat: '가슴을 말아 올리며 양팔을 골반 옆까지 내리기',
};

function supineArms(action: ArmAction): Track {
  return withStraps(
    (t) => {
      const p = ease(t);
      const torso = supine(PELVIS_X, PAD, action === 'hundred' ? 0.92 : action === 'lat' ? p : 0);
      const { shoulder, hip } = bodyFrame(torso);
      const legs =
        action === 'hundred' ? separatedLegs(torso, 41, -0.048) : symmetric(foldedLeg(hip(1), 90));
      let arms: Pair;
      switch (action) {
        case 'hundred':
          arms = symmetric(
            longArm(
              shoulder(1),
              [1, 0.16, -0.246 + 0.1 * Math.sin(5.5 * Math.PI * t)],
              [0, 1, 0.06],
            ),
          );
          break;
        case 'triceps': {
          const lower = xz(rad(88 - 84 * p));
          arms = symmetric(bentArm(shoulder(1), [1, 0.286, -0.236], lower, lower));
          break;
        }
        case 'lat': {
          const [x, , z] = xz(rad(88 - 106 * p));
          arms = symmetric(longArm(shoulder(1), [x, 0.157, z], [0, 1, -0.13]));
          break;
        }
        case 'circles':
          arms = supineArmArc(torso, t);
          break;
      }
      return pose(supineLabels[action], 'rHand', ['core', 'back', 'shoulders'], torso, legs, arms);
    },
    false,
    action === 'hundred' ? -0.101 : 0.107,
  );
}

type UprightAction = Exclude<Parameters<typeof springArms>[1], 'triceps'>;
function uprightArms(action: UprightAction, kneeling: boolean): Track {
  const tower = action === 'row' || action === 'curl' || action === 'expansion';
  const facing = tower ? -1 : 1;
  const x = kneeling ? (tower ? 0.027 : 0.382) : tower ? 0.283 : 0.041;
  const { torso, feet } = upright(x, PAD, facing, kneeling);
  return withStraps((t) =>
    pose(
      armLabels[action],
      'rHand',
      ['core', 'shoulders', 'back'],
      torso,
      feet,
      springArms(torso, action, t),
    ),
  );
}

function strapLegs(action: 'lowers' | 'beats' | 'peterPan'): Track {
  const torso = supine(PELVIS_X, PAD);
  const arms = armsOnBed(torso, PAD);
  const { hip } = bodyFrame(torso);
  const label =
    action === 'lowers'
      ? '발끈을 밀어 두 다리 함께 사선으로 내리기'
      : action === 'beats'
        ? '두 다리를 사선에 두고 옆으로 벌렸다 모으기'
        : '한쪽 무릎을 접고 반대 다리를 옆으로 뻗어 교대';
  return withStraps((t) => {
    const p = ease(t);
    let legs: Pair;
    if (action === 'peterPan') {
      // The spread leg sets the free length. The bent leg traces a shorter
      // arc around the opposite pulley, keeping the two straps equally taut.
      const open = ease(Math.abs(2 * t - 1));
      const side = t < 0.5 ? -1 : 1;
      const reach = sagittalLeg(hip(side), rad(51), side * rad(3 + 43 * open));
      const dz = blend(reach.at[2], 0.796, open);
      const y = -side * blend(Math.abs(reach.at[1]), 0.081, open);
      const start = sagittalLeg(hip(1), rad(51), rad(46));
      const pulley = 1.095 + carriageFor(reach.at, ropeLength(start.at, 0.112));
      const span = (reach.at[0] + pulley) ** 2 + across(reach.at) - across([0, y, dz]);
      const fold: End = end(
        [Math.sqrt(span) - pulley, y, dz],
        [-0.777, -side * 0.82 * open, 0.629],
        [0.628, -side * blend(Math.sin(rad(3)), 0.127, open), 0.776],
      );
      legs = side > 0 ? [fold, reach] : [reach, fold];
    } else if (action === 'beats') {
      legs = symmetric(sagittalLeg(hip(1), rad(51), rad(32 - 35 * p)));
    } else {
      legs = separatedLegs(torso, 88 - 43 * p, -0.047);
    }
    return pose(label, 'rFoot', ['adductors', 'core', 'glutes'], torso, legs, arms);
  }, true);
}

export const reformerTracks = {
  ...reformerFeetTracks,
  'world-reformer-reformer-hundred-classic': supineArms('hundred'),
  'world-reformer-reformer-tictoc': tictoc,
  'world-reformer-shortbox-flat-back': boxSeries('flat'),
  'world-reformer-shortbox-side-to-side': boxSeries('side'),
  'world-reformer-shortbox-twist-reach': boxSeries('twist'),
  'world-reformer-shortbox-around-the-world': boxSeries('around'),
  'world-reformer-reformer-shortbox-teaser': boxTeaser,
  'world-reformer-longbox-swimming': (t) => ({
    ...swimming(prone(0.179, BOX, 0.297), t, 2),
    withLongbox: true,
    carriageX: 0.056,
  }),
  'world-reformer-longbox-double-leg-kick': withStraps(doubleKick),
  'world-reformer-supine-triceps-press': supineArms('triceps'),
  'world-reformer-supine-arm-circles': supineArms('circles'),
  'world-reformer-seated-biceps-curl-tower': uprightArms('curl', false),
  'world-reformer-seated-midback-row': uprightArms('row', false),
  'world-reformer-seated-offering': uprightArms('offer', false),
  'world-reformer-seated-hug-a-tree': uprightArms('hug', false),
  'world-reformer-seated-salute': uprightArms('salute', false),
  'world-reformer-kneeling-chest-expansion': uprightArms('expansion', true),
  'world-reformer-kneeling-reverse-chest-expansion': uprightArms('reverse', true),
  'world-reformer-reformer-straps-leg-lowers': strapLegs('lowers'),
  'world-reformer-reformer-straps-peter-pan': strapLegs('peterPan'),
  'world-reformer-reformer-straps-scissors-beats': strapLegs('beats'),
  'world-reformer-reformer-kneeling-hug-a-tree': uprightArms('hug', true),
  'world-reformer-reformer-kneeling-salute': uprightArms('salute', true),
  'world-reformer-reformer-supine-lat-pulldown': supineArms('lat'),
} satisfies Record<string, Track>;
