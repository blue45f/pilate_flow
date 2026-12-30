import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  blend,
  bodyFrame,
  chairPedalPos,
  ease,
  end,
  longArm,
  longLeg,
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
  type Track,
} from './pose';

export const SEAT = 0.611;

export function pedalAt(deg: number, y: number, offset = 0): Vec3 {
  const [x, z] = chairPedalPos(deg);
  return [x - offset * Math.sin(rad(deg)), y, z + offset * Math.cos(rad(deg))];
}

function ballOfFoot(deg: number, lane: number, turnout = false): End {
  const toe = unit([0.72, turnout ? 0.45 * Math.sign(lane) : 0, -0.96]);
  const ankle = plus(pedalAt(deg, lane, 0.013), scale(toe, -0.139));
  return end(ankle, [1, turnout ? 0.39 * Math.sign(lane) : 0.052 * Math.sign(lane), 0.15], toe);
}

function heel(deg: number, lane: number): End {
  return end(
    pedalAt(deg, lane, 0.068),
    [1, lane * 0.42, 0.09],
    [0.8, 0, 0.47 + Math.sin(rad(deg))],
  );
}

// The knee stays on the same point in space. Solve the ankle as the intersection
// of the shin arc and the metatarsal arc instead of pumping the whole thigh.
function anklePress(deg: number, hip: Vec3): End {
  const knee = plus(hip, [0.4, 0, 0]);
  const [x, , z] = pedalAt(deg, knee[1], 0.011);
  const dx = x - knee[0];
  const dz = z - knee[2];
  const distance = Math.hypot(dx, dz);
  const along = (0.39 ** 2 - 0.139 ** 2 + distance ** 2) / (2 * distance);
  const normal = Math.sqrt(0.39 ** 2 - along ** 2);
  const a = (dx * along + dz * normal) / distance;
  const b = (dz * along - dx * normal) / distance;
  return end(plus(knee, [a, 0, b]), [1, 0, 0], [dx - a, 0, dz - b]);
}

type Seated = 'toes' | 'heels' | 'v' | 'single' | 'ankle' | 'reciprocal';
const seatedLabels = {
  toes: '발볼을 나란히 얹고 두 페달 함께 누르기',
  heels: '발끝을 들어 뒤꿈치로 페달 누르기',
  v: '뒤꿈치를 모으고 무릎을 열어 V자로 누르기',
  single: '한 다리를 앞으로 뻗어 두고 반대 발볼로 누르기',
  ankle: '무릎 높이를 고정하고 발목만 움직여 누르기',
  reciprocal: '골반을 고정하고 양발로 분리 페달 번갈아 누르기',
};

export function chairFootwork(t: number, action: Seated, oneLeg = action === 'single'): Pose {
  const p = ease(t);
  const split = action === 'reciprocal';
  const deg = action === 'ankle' ? blend(24, 11, p) : blend(23, 2, p);
  const x = action === 'ankle' ? -0.105 : action === 'v' ? 0.043 : 0.015;
  const torso = spine([x, 0, SEAT + 0.097], [x + 0.004, 0, SEAT + 0.525], [1, 0, 0]);
  const { hip } = bodyFrame(torso);
  const arms = symmetric(
    end([-0.043, 0.225, SEAT + 0.038], [-1, 0.3, 0], [action === 'ankle' ? 1 : -1, 0, -0.23]),
  );
  const working =
    action === 'ankle'
      ? anklePress(deg, hip(1))
      : action === 'heels'
        ? heel(deg, 0.108)
        : ballOfFoot(deg, 0.104, action === 'v');
  let rest = symmetric(working)[0];
  if (oneLeg) {
    rest = longLeg(
      hip(-1),
      [1, -0.064, action === 'single' ? 0.024 : 0.11],
      [0, -0.05, 1],
      [1, 0, 0.2],
    );
  } else if (split) {
    rest = ballOfFoot(25 - deg, -0.104);
  }
  return {
    ...pose(
      oneLeg && action !== 'single'
        ? '반대 다리를 들어 둔 채 한 발로 페달 누르기'
        : seatedLabels[action],
      'rFoot',
      action === 'v' ? ['quads', 'adductors'] : ['quads', 'core'],
      torso,
      [rest, working],
      arms,
    ),
    ...(split ? { lPedalDeg: 25 - deg, rPedalDeg: deg } : { pedalDeg: deg }),
  };
}

function standingPump(t: number, side: boolean): Pose {
  const p = ease(t);
  const pedalDeg = blend(side ? 28 : 24, 4, p);
  const x = side ? 0.312 : 0.57;
  const y = side ? 0.402 : 0;
  const torso = spine([x, y, 0.842], [x + 0.026, y, 1.271], [1, 0, 0]);
  const { hip, shoulder } = bodyFrame(torso);
  const fixed = (s: number) => end([hip(s)[0] + 0.012, hip(s)[1], 0.067], [1, 0, 0], [1, 0, -0.32]);
  const feet: Pair = side
    ? [ballOfFoot(pedalDeg, 0.164), fixed(1)]
    : [fixed(-1), ballOfFoot(pedalDeg, 0.106)];
  const hands: Pair = side
    ? [
        longArm(shoulder(-1), [0.13, -1, -0.18], [-0.16, 0, -1]),
        longArm(shoulder(1), [0.13, 1, -0.18], [-0.16, 0, -1]),
      ]
    : symmetric(longArm(shoulder(1), [1, 0.12, -0.11], [0, 0.4, -1]));
  return {
    ...pose(
      side ? '옆에 서서 안쪽 발로 페달 누르기' : '앞다리로 서서 뒤쪽 발볼로 페달 누르기',
      side ? 'lFoot' : 'rFoot',
      ['glutes', 'core', 'quads'],
      torso,
      feet,
      hands,
    ),
    pedalDeg,
  };
}

function kneelingCat(t: number): Pose {
  const p = ease(t);
  const pedalDeg = blend(28, 5, p);
  const torso = spine(
    [0.833 + 0.03 * p, 0, 0.446],
    [0.576 - 0.112 * p, 0, 0.781 - 0.171 * p],
    [-0.83, 0, -0.76],
    [0.847 - 0.066 * p, 0, 0.688 + 0.09 * p],
  );
  const legs = symmetric(end([1.224, -0.089, 0.057], [-0.17, 0, -1], [1, 0, -0.22]));
  const arms = symmetric(end(pedalAt(pedalDeg, -0.148, 0.034), [1, -0.41, 0], [-1, 0, -0.28]));
  return {
    ...pose(
      '바닥에 무릎을 대고 등을 말아 양손으로 페달 누르기',
      'chest',
      ['core', 'back', 'shoulders'],
      torso,
      legs,
      arms,
    ),
    pedalDeg,
  };
}

function bridge(t: number, split: boolean): Pose {
  const lift = split ? 1 : ease(t);
  const rPedalDeg = split ? blend(7, 24, ease(t)) : 9;
  const lPedalDeg = split ? 31 - rPedalDeg : 9;
  const torso = spine(
    [0.838 + 0.055 * lift, 0, 0.096 + 0.245 * lift],
    [1.264, 0, 0.12],
    [0.61 * lift, 0, 1],
    [1.05, 0, 0.09 + 0.108 * lift],
  );
  // Facing the opposite way on the floor reverses the two anatomical lanes.
  const foot = (deg: number, y: number) =>
    end(pedalAt(deg, y, 0.067), [-0.083, 0, 1], [-0.72, 0, 0.48]);
  const arms = symmetric(end([0.762, -0.238, 0.038], [0, -1, -0.03], [-1, 0, -0.16]));
  return {
    ...pose(
      split
        ? '어깨와 골반을 고정하고 두 뒤꿈치 번갈아 누르기'
        : '양발로 페달을 고정하고 골반 말아 올리기',
      split ? 'rFoot' : 'pelvis',
      ['glutes', 'core', 'back'],
      torso,
      [foot(rPedalDeg, 0.105), foot(lPedalDeg, -0.105)],
      arms,
    ),
    ...(split ? { lPedalDeg, rPedalDeg } : { pedalDeg: lPedalDeg }),
  };
}

type Prone = 'glide' | 'press' | 'swim';
function pronePress(t: number, action: Prone): Pose {
  const p = ease(t);
  const split = action === 'swim';
  const glide = action === 'glide';
  const rPedalDeg = split ? blend(26, 10, p) : glide ? blend(11, 7.5, p) : blend(28, 11, p);
  const lPedalDeg = split ? 36 - rPedalDeg : rPedalDeg;
  const shoulderZ = glide
    ? pedalAt(rPedalDeg, 0, 0.034)[2] + 0.527
    : split
      ? 0.756
      : 0.708 + 0.063 * p;
  const torso = spine(
    [-0.15, 0, SEAT + 0.1],
    [0.277, 0, shoulderZ],
    [0, split ? 0.14 * (1 - 2 * p) : 0, -1],
    [0.067, 0, 0.706],
    [0, 1, 0],
  );
  const { hip } = bodyFrame(torso);
  const legs = symmetric(longLeg(hip(1), [-1, 0.015, 0.038], [0, 0.02, -1]));
  const hand = (deg: number, y: number) =>
    end(pedalAt(deg, y, 0.034), [-0.275, 7 * y, 0.18], [1, 0, 0.03]);
  const arms: Pair = [hand(lPedalDeg, -0.139), hand(rPedalDeg, 0.139)];
  return {
    ...pose(
      split
        ? '양손으로 분리 페달을 교대로 누르며 가슴 회전'
        : glide
          ? '팔 길이를 지키고 어깨뼈를 움직여 페달 누르기'
          : '팔꿈치를 몸 옆으로 굽혔다 펴며 윗등 들기',
      'rHand',
      ['back', 'shoulders', 'core'],
      torso,
      legs,
      arms,
    ),
    ...(split ? { lPedalDeg, rPedalDeg } : { pedalDeg: rPedalDeg }),
  };
}

export const chairTracks = {
  'world-chair-chair-footwork-toes': (t) => chairFootwork(t, 'toes'),
  'world-chair-chair-footwork-heels': (t) => chairFootwork(t, 'heels'),
  'world-chair-chair-footwork-pilates-v': (t) => chairFootwork(t, 'v'),
  'world-chair-chair-single-leg-pump-seated': (t) => chairFootwork(t, 'single'),
  'world-chair-chair-achilles-stretch': (t) => chairFootwork(t, 'ankle'),
  'world-chair-chair-standing-pump-side': (t) => standingPump(t, true),
  'world-chair-chair-standing-pump-back': (t) => standingPump(t, false),
  'world-chair-chair-kneeling-cat': kneelingCat,
  'world-chair-chair-supine-bridge-pedal': (t) => bridge(t, false),
  'world-chair-chair-scapular-isolations': (t) => pronePress(t, 'glide'),
  'world-chair-chair-prone-press-up': (t) => pronePress(t, 'press'),
  'specialty-chair-split-chair-reciprocal-seated-footwork': (t) => chairFootwork(t, 'reciprocal'),
  'specialty-chair-split-chair-prone-reciprocal-swimming': (t) => pronePress(t, 'swim'),
  'specialty-chair-split-chair-supine-bridge-alternating-heel-press': (t) => bridge(t, true),
} satisfies Record<string, Track>;
