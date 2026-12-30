import {
  bentLeg,
  bodyFrame,
  ease,
  end,
  headFrame,
  longArm,
  longLeg,
  plus,
  scale,
  pose,
  rad,
  sagittalLeg,
  spine,
  symmetric,
  type Pair,
  type Pose,
  type Track,
} from './pose';
import {
  cradleHead,
  heelClosures,
  helicopter,
  plantedFeet,
  prone,
  reachForLegs,
  separatedLegs,
  swimming,
  xz,
} from './ground';
import { shortBox } from './shortBox';

// The ladder tilts slightly towards the barrel; each rung has its own X.
export const rungX = (z: number) => 0.52 - (z - 0.035) * 0.039;
export const ladder = symmetric(
  end([rungX(0.76) - 0.056, 0.108, 0.76], [0, 0.08, 1], [0.28, 0, 1]),
);

export function ladderSwan(t: number, overhead: boolean, full = false): Pose {
  const p = ease(t);
  const torso = spine(
    [-0.178, 0, 0.973],
    [-0.591, 0, full ? .883 + .199 * p : overhead ? 1.042 + 0.097 * p : 0.865 + 0.128 * p],
    [0, 0, -1],
    [-0.394, 0, 0.998],
  );
  const { shoulder, up, front, right } = bodyFrame(torso);
  const { headPos, neckUp, headAnt } = headFrame(torso, up, front, right);
  const forehead = plus(headPos, plus(scale(neckUp, .038), scale(headAnt, .143)));
  const feet = symmetric(
    end([rungX(0.58) - 0.055, -0.119, 0.581], [0, -1, -0.56], [0.88, 0, -0.31]),
  );
  const a = rad(24 + 59 * p);
  const hand = overhead
    ? longArm(shoulder(1), [-Math.sin(a), -Math.cos(a), -.17 + (full ? .49 : .37) * p], [0, -.19, -1])
    : end(plus(forehead, scale(right, .169)), [.17, -1, -.13],
      plus(scale(right, -.75), scale(neckUp, .6)));
  return pose(
    overhead
      ? '등을 길게 펴며 두 팔을 귀 옆까지 뻗기'
      : '아래 봉에 발을 대고 가슴을 수평까지 들어 올리기',
    overhead ? 'rHand' : 'chest',
    ['back', 'glutes', 'shoulders'],
    torso,
    feet,
    symmetric(hand),
  );
}

function ladderBeats(t: number): Pose {
  const torso = spine([-0.309, 0, 0.981], [0.118, 0, 1.024], [0, 0, -1]);
  const grip = symmetric(end([rungX(1.01), 0.178, 1.01], [-0.04, 1, -0.47], [1, 0, -0.32]));
  const lift = ease(t, 0, 0.39);
  const beat = heelClosures(t);
  const leg = longLeg(
    bodyFrame(torso).hip(1),
    [-1, 0.094 - 0.154 * beat, -0.226 + 0.277 * lift],
    [0, 0.13, -1],
    [-1, 0.21, 0.01],
  );
  return pose(
    '윗봉을 잡고 다리를 수평으로 들며 뒤꿈치 모으기',
    'rFoot',
    ['glutes', 'adductors', 'back'],
    torso,
    symmetric(leg),
    grip,
  );
}

function ladderSide(t: number, circle: boolean): Pose {
  const torso = spine([-0.304, 0, 1.038], [0.123, 0, 1.092], [0, 1, 0], [-0.086, 0, 1.083]);
  const { hip, shoulder } = bodyFrame(torso);
  const a = Math.PI * 1.84 * ease(t);
  const legs: Pair = [
    longLeg(hip(-1), [-1, 0.025, -0.155], [0, 1, 0.13]),
    circle
      ? longLeg(hip(1), [-1, 0.4 * Math.sin(a), 0.274 - 0.232 * Math.cos(a)], [0, 1, 0])
      : longLeg(hip(1), [-1, 0.04, -0.118 + 0.751 * ease(t)], [0, 1, 0]),
  ];
  const arms: Pair = [
    end([rungX(0.91), -0.08, 0.91], [0, -1, 0.13], [1, 0.2, -0.22]),
    circle
      ? end([rungX(1.01), 0.138, 1.01], [0.28, 0.84, 0.48], [1, 0.09, -0.26])
      : longArm(shoulder(1), [0.12, 0.05, 1], [0, -1, 0]),
  ];
  return pose(
    circle
      ? '두 손으로 봉을 잡고 위 다리로 원 그리기'
      : '아래 손으로 봉을 잡고 위 다리 들어 올리기',
    'rFoot',
    ['glutes', 'obliques'],
    torso,
    legs,
    arms,
  );
}

type Well = 'lift' | 'teaser' | 'extension';
export function seatedInWell(t: number, action: Well, miniBall = false): Pose {
  const teaser = action === 'teaser';
  const open = action === 'extension';
  const p = ease(t);
  const lift = open ? 1 - p : p;
  const torso = spine(
    [0.155, 0, 0.309],
    [-0.245 + (teaser ? 0.193 : 0.089) * lift, 0, 0.475 + (teaser ? 0.187 : 0.126) * lift],
    [0.48 + 0.41 * lift, 0, 1],
    [-0.038 + 0.042 * lift, 0, 0.537 + 0.031 * lift],
  );
  const legs = teaser ? separatedLegs(torso, 3 + 42 * p, miniBall ? .056 : -.048) : plantedFeet(0.578, 0);
  const arms = teaser
    ? reachForLegs(torso, 12 + 7 * p)
    : open
      ? reachForLegs(torso, 83 + 93 * p)
      : cradleHead(torso, -.09, .068 + .005 * ease(p, .52, .9), .136, -.003);
  return {
    ...pose(
      teaser
        ? '홈에 골반을 두고 양다리와 가슴을 함께 V자로 들어 올리기'
        : open
          ? '팔을 귀 옆으로 넘기며 등 위쪽을 아크에 펴기'
          : '아크에 기댄 윗등을 둥글게 말아 올리기',
      teaser ? 'rFoot' : open ? 'rHand' : 'chest',
      open ? ['back', 'shoulders'] : ['core', 'quads'],
      torso,
      legs,
      arms,
    ),
    isSpineCorrector: true,
  };
}

type ArchLegs = 'circle' | 'scissors' | 'pedal' | 'helicopter';
const archLabels = {
  circle: '아크에 골반을 기대고 두 다리로 바깥 원 그리기',
  scissors: '어깨를 지지하고 앞뒤로 벌린 두 다리 교차',
  pedal: '무릎을 번갈아 접어 발끝으로 큰 페달 밟기',
  helicopter: '아크에 골반을 둔 채 양다리로 반원을 그려 앞뒤 교대',
};

function archLegs(t: number, action: ArchLegs): Pose {
  // The quadratic spine skirts the convex pad, meeting the floor at the
  // shoulder blades. Hands remain at the same two rails throughout the arc.
  const torso = spine([-0.224, 0, 0.461], [-0.565, 0, 0.122], [-1, 0, 1], [-0.548, 0, 0.468]);
  const grip = symmetric(end([-0.227, 0.268, 0.18], [-0.62, 1, -0.14], [1, 0, -0.17]));
  const { hip } = bodyFrame(torso);
  const p = ease(t);
  let legs: Pair;
  switch (action) {
    case 'circle': {
      const a = 1.843 * Math.PI * p;
      legs = symmetric(sagittalLeg(hip(1), rad(53 + 31 * Math.cos(a)), rad(18 - 19 * Math.cos(a))));
      break;
    }
    case 'scissors': {
      const split = 37 * (2 * ease(t, 0.23, 0.83) - 1) - 3 * Math.sin(5 * Math.PI * t) ** 2;
      legs = [sagittalLeg(hip(-1), rad(49 - split)), sagittalLeg(hip(1), rad(49 + split))];
      break;
    }
    case 'pedal': {
      const pedal = (side: number, a: number) => {
        const thigh = 54 + 31 * Math.sin(a);
        const shin = xz(rad(thigh - 52 + 31 * Math.cos(a)));
        return bentLeg(hip(side), xz(rad(thigh)), shin, shin);
      };
      const a = 1.74 * Math.PI * p;
      legs = [pedal(-1, a), pedal(1, a + Math.PI)];
      break;
    }
    case 'helicopter':
      legs = helicopter(torso, t, 39);
      break;
  }
  return {
    ...pose(archLabels[action], 'rFoot', ['glutes', 'core', 'adductors'], torso, legs, grip),
    isSpineCorrector: true,
  };
}

function proneOnArch(t: number, beats: boolean): Pose {
  const p = ease(t);
  const torso = spine(
    [-0.112, 0, 0.472],
    [-0.53, 0, beats ? 0.345 : 0.334 + 0.213 * p],
    [0, 0, -1],
    [-0.31, 0, 0.479],
  );
  const { hip } = bodyFrame(torso);
  const palms = symmetric(end([-0.633, -0.182, 0.039], [-0.31, -1, 0.07], [-1, 0, -0.23]));
  const beat = heelClosures(t);
  const leg = beats
    ? longLeg(
        hip(1),
        [1, -0.096 + 0.157 * beat, -0.068 + 0.342 * ease(t, 0, 0.37)],
        [0, -0.14, -1],
        [1, -0.24, 0.08],
      )
    : end([0.56, -0.258, 0.142], [0, -1, 0.61], [0.66, 0, -0.76]);
  return {
    ...pose(
      beats
        ? '두 손을 짚고 다리를 들어 뒤꿈치 리듬 맞추기'
        : '발끝과 손바닥을 지지하며 가슴 들어 올리기',
      beats ? 'rFoot' : 'chest',
      ['glutes', 'back', 'shoulders'],
      torso,
      symmetric(leg),
      palms,
    ),
    isSpineCorrector: true,
  };
}

export const barrelTracks = {
  'world-barrel-barrel-shortbox-flat-back': (t) => shortBox(t, [-0.212, 0, 0.966], ladder, 'flat'),
  'world-barrel-barrel-shortbox-twist': (t) => shortBox(t, [-0.212, 0, 0.966], ladder, 'twist'),
  'world-barrel-barrel-shortbox-around-world': (t) =>
    shortBox(t, [-0.212, 0, 0.966], ladder, 'around'),
  'world-barrel-barrel-prone-swan-prep': (t) => ladderSwan(t, false),
  'world-barrel-barrel-prone-leg-beats': ladderBeats,
  'world-barrel-barrel-side-leg-lift': (t) => ladderSide(t, false),
  'world-barrel-barrel-side-leg-circles': (t) => ladderSide(t, true),
  'world-barrel-barrel-swan-arms-overhead': (t) => ladderSwan(t, true),
  'world-barrel-spine-corrector-chest-lift': (t) => seatedInWell(t, 'lift'),
  'world-barrel-spine-corrector-leg-circles': (t) => archLegs(t, 'circle'),
  'world-barrel-spine-corrector-scissors': (t) => archLegs(t, 'scissors'),
  'world-barrel-spine-corrector-bicycle': (t) => archLegs(t, 'pedal'),
  'world-barrel-spine-corrector-helicopter': (t) => archLegs(t, 'helicopter'),
  'world-barrel-spine-corrector-teaser': (t) => seatedInWell(t, 'teaser'),
  'world-barrel-spine-corrector-swan': (t) => proneOnArch(t, false),
  'world-barrel-spine-corrector-swimming': (t) => ({
    ...swimming(prone(-0.126, 0.37, 0.12), t),
    isSpineCorrector: true,
  }),
  'world-barrel-arc-barrel-thoracic-extension': (t) => seatedInWell(t, 'extension'),
  'world-barrel-spine-corrector-grasshopper': (t) => proneOnArch(t, true),
} satisfies Record<string, Track>;
