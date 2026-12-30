import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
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
  scale,
  spine,
  symmetric,
  unit,
  type Pair,
  type Pose,
  type Track,
} from './pose';
import { SEAT, pedalAt } from './chair';

// The stance faces the back of the seat. Its right foot presses the
// negative-Y pedal; the left sole and optional grips stay on the frame.
type StepAction = 'down' | 'squat' | 'climb';
const stepLabels = {
  down: '앞발로 시트를 딛고 뒷발을 페달과 함께 천천히 내리기',
  squat: '시트 위 한 발에 중심을 두고 골반을 뒤로 보내며 앉기',
  climb: '두 팔을 들어 균형을 잡으며 앞발로 시트를 밀어 올라가기',
};

function step(t: number, action: StepAction): Pose {
  const climb = action === 'climb';
  const supported = action === 'down';
  const p = climb ? 1 - Math.sin(2.5 * Math.PI * t ** 1.21) ** 2 : ease(t);
  const pedalDeg = blend(climb ? 28 : 30, supported ? 7 : 13, p);
  const heelAxis = unit([-1, 0, -0.7]);
  const back = end(
    plus(pedalAt(pedalDeg, -0.105, 0.013), scale(heelAxis, -0.139)),
    [-0.91, -0.16, 0.03],
    heelAxis,
  );
  const front = end(
    [supported ? -0.063 : -0.034, 0.103, SEAT + 0.062],
    [-1, 0.18, 0],
    [-1, 0, -0.29],
  );
  const x = 0.184 + (supported ? 0.112 : 0.133) * p;
  const z = (supported ? 1.19 : 1.204) - (supported ? 0.184 : 0.166) * p;
  const hinge = rad((climb ? 19 : 13) + (supported ? 11 : 15) * p);
  const torso = spine(
    [x, 0, z],
    [x - 0.425 * Math.sin(hinge), 0, z + 0.425 * Math.cos(hinge)],
    [-Math.cos(hinge), 0, -Math.sin(hinge)],
  );
  const arms = supported
    ? symmetric(end([-0.039, -0.286, 1.275], [1, -0.29, -0.21], [-1, 0, -0.19]))
    : symmetric(
        longArm(
          bodyFrame(torso).shoulder(1),
          climb ? [-0.36, -0.15, 1] : [-1, -0.09, -0.39 + 0.47 * p],
          [0.05, -1, -0.12],
        ),
      );
  return {
    ...pose(stepLabels[action], 'pelvis', ['glutes', 'quads', 'core'], torso, [front, back], arms),
    pedalDeg,
    withChairHandles: supported,
  };
}

function sideFoot(t: number): Pose {
  const pedalDeg = blend(26, 8, ease(t));
  const torso = spine([0.049, 0.023, SEAT + 0.153], [-0.371, 0.023, SEAT + 0.197], [0, -1, 0]);
  const { hip } = bodyFrame(torso);
  const axis = unit([0.31, 0, -1]);
  const top = end(
    plus(pedalAt(pedalDeg, -0.104, 0.013), scale(axis, -0.139)),
    [0.73, -0.89, 0.19],
    axis,
  );
  const free = longLeg(hip(-1), [1, 0.19, 0.044], [0, -1, 0.07]);
  const hands: Pair = [
    end([-0.576, 0.054, SEAT + 0.113], [-0.18, -1, 0.05], [-0.46, 0.36, 0.82]),
    end([-0.17, -0.197, SEAT + 0.035], [0.85, -0.8, 0.1], [1, 0, -0.18]),
  ];
  return {
    ...pose(
      '골반을 겹쳐 옆으로 누운 채 위쪽 발로 페달 누르기',
      'rFoot',
      ['glutes', 'adductors', 'obliques'],
      torso,
      [free, top],
      hands,
    ),
    pedalDeg,
  };
}

function stretch(t: number): Pose {
  const p = ease(t);
  const pulse = Math.sin(3 * Math.PI * ease(t, 0.36, 1)) ** 2;
  const pedalDeg = 28 - 10 * p - 5 * pulse;
  const torso = spine(
    [0.927 - 0.033 * p, 0, 0.798],
    [0.512 - 0.012 * p, 0, 0.759 - 0.072 * p - 0.014 * pulse],
    [0.141 + 0.21 * p, 0, -1],
    [0.705, 0, 0.88 - 0.051 * p],
  );
  const feet = symmetric(end([0.783, -0.105, 0.061], [-1, 0, 0], [-1, 0, -0.31]));
  const hands = symmetric(
    end(pedalAt(pedalDeg, -0.142, 0.034), [0.76, -0.37, -0.17], [-1, 0, -0.29]),
  );
  return {
    ...pose(
      '두 발은 바닥에 두고 등을 말아 페달을 짧게 세 번 누르기',
      'rHand',
      ['core', 'back', 'shoulders'],
      torso,
      feet,
      hands,
    ),
    pedalDeg,
  };
}

function sidePlank(t: number): Pose {
  const p = ease(t);
  const pedalDeg = 3;
  const theta = rad(34 + 2.3 * p);
  const along: Vec3 = [-Math.cos(theta), 0, Math.sin(theta)];
  const vertical: Vec3 = [Math.sin(theta), 0, Math.cos(theta)];
  const ankle: Vec3 = [1.346, -0.073, 0.052];
  const pelvis = plus(plus(ankle, scale(along, 0.778)), scale(vertical, 0.086));
  const torso = spine(pelvis, plus(pelvis, scale(along, 0.424)), [0, -1, 0]);
  const { hip, shoulder } = bodyFrame(torso);
  const legs: Pair = [
    end(ankle, [0, -1, 0], [0.23, -1, -0.14]),
    longLeg(hip(1), [Math.cos(theta), -0.074, -Math.sin(theta)], [0, -1, 0], [0.23, -1, -0.14]),
  ];
  const hands: Pair = [
    end(pedalAt(pedalDeg, -0.073, 0.034), [0.67, 0.73, 0.14], [-0.14, -1, -0.21]),
    longArm(shoulder(1), [0.18, -0.91 * (1 - p), 0.72 + 0.28 * p], [0, 1, 0.09]),
  ];
  return {
    ...pose(
      '아래 손으로 페달을 고정하고 위팔을 천장으로 길게 펼치기',
      'rHand',
      ['obliques', 'shoulders', 'glutes'],
      torso,
      legs,
      hands,
    ),
    pedalDeg,
  };
}

function triceps(t: number): Pose {
  const p = ease(t);
  const pedalDeg = blend(16, 2, p);
  const torso = spine([0.674, 0, 0.098], [0.669, 0, 0.524], [1, 0, 0]);
  const legs = symmetric(
    longLeg(bodyFrame(torso).hip(1), [1, 0.032, -0.052], [0, 0.05, 1], [0.18, 0, 1]),
  );
  const hands = symmetric(end(pedalAt(pedalDeg, 0.151, 0.034), [-1, 0.19, -0.09], [-1, 0, -0.31]));
  return {
    ...pose(
      '가슴을 열고 팔꿈치를 뒤로 접었다 펴며 페달 누르기',
      'rHand',
      ['shoulders', 'back', 'core'],
      torso,
      legs,
      hands,
    ),
    pedalDeg,
  };
}

function sidePress(t: number, kneel: boolean): Pose {
  const p = ease(t);
  const pedalDeg = kneel ? blend(34, 25, p) : blend(25, 5, p);
  const x = kneel ? 0.599 : 0.686,
    y = 0.087,
    z = kneel ? 0.449 : 0.098;
  const torso = spine([x, y, z], [x - 0.014 * p, y, z + 0.413], [0, -1, 0]);
  const { shoulder } = bodyFrame(torso);
  const foot = (side: number) =>
    kneel
      ? end([x + side * 0.086, y + 0.39, 0.059], [0, -1, -1], [0, 1, -0.15])
      : end([x + side * 0.046, y - 0.593, 0.061], [side, -0.21, 0.067], [0, -0.3, 1]);
  const press = end(pedalAt(pedalDeg, 0.105, 0.034), [-0.2, 0.99, -0.117], [-1, 0, -0.34]);
  const free = longArm(shoulder(1), [1, -0.063, kneel ? 0.33 : -0.063], [0, 1, -0.13]);
  return {
    ...pose(
      kneel
        ? '무릎을 세우고 몸통은 곧게 유지하며 한 손으로 페달 누르기'
        : '체어 옆 바닥에 앉아 양쪽 좌골을 두고 한 손으로 페달 누르기',
      'lHand',
      ['core', 'obliques', 'shoulders'],
      torso,
      [foot(-1), foot(1)],
      [press, free],
    ),
    pedalDeg,
  };
}

function twist(t: number): Pose {
  const p = ease(t);
  const turn = rad(51 * p);
  const pedalDeg = blend(25, 11, p);
  const torso = spine(
    [-0.121, 0, SEAT + 0.154],
    [0.292, -0.064 * p, SEAT + 0.238 - 0.089 * p],
    [0, Math.cos(turn), -Math.sin(turn)],
    [0.09, -0.022 * p, SEAT + 0.221 - 0.058 * p],
    [0, 0, 1],
  );
  const { hip, shoulder } = bodyFrame(torso);
  const legs: Pair = [
    longLeg(hip(-1), [-1, 0.022, 0.055], [0, 1, -0.16]),
    longLeg(hip(1), [-1, -0.089, 0.034], [0, 1, 0.11]),
  ];
  const grip = end(pedalAt(pedalDeg, -0.097, 0.034), [0.36, -0.91, 0.13], [1, 0.53, -0.27]);
  const angle = rad(15 + 77 * p);
  const free = longArm(shoulder(1), [0.228, Math.sin(angle), Math.cos(angle)], [-1, 0, 0.16]);
  return {
    ...pose(
      '한 손으로 페달을 누르며 가슴을 바닥 쪽으로 돌리기',
      'rHand',
      ['obliques', 'shoulders', 'core'],
      torso,
      legs,
      [grip, free],
    ),
    pedalDeg,
  };
}

function hover(t: number): Pose {
  const p = ease(t);
  const pedalDeg = 3;
  const kneeZ = 0.049 + 0.03 * p;
  const foot: Vec3 = [1.277, -0.086, 0.138];
  const kneeX = foot[0] - Math.sqrt(0.39 ** 2 - (foot[2] - kneeZ) ** 2);
  const torso = spine([kneeX, 0, kneeZ + 0.4], [kneeX - 0.411, 0, 0.581 + 0.022 * p], [0, 0, -1]);
  const legs = symmetric(end(foot, [-1, 0, -1], [0.19, 0, -1]));
  const hands = symmetric(end(pedalAt(pedalDeg, -0.144, 0.034), [1, -0.47, -0.1], [-1, 0, -0.12]));
  return {
    ...pose(
      '페달을 고정하고 발끝으로 버티며 무릎을 살짝 띄우기',
      'pelvis',
      ['core', 'shoulders', 'quads'],
      torso,
      legs,
      hands,
    ),
    pedalDeg,
  };
}

function oneArm(t: number, swan: boolean): Pose {
  const p = ease(t);
  const extend = swan ? ease(t, 0.233, 1) : 1;
  const pedalDeg = swan ? blend(21, 19, p) : blend(28, 12, p);
  const torso = spine(
    [-0.134, 0, SEAT + 0.102],
    [0.281, 0, swan ? 0.798 + 0.038 * p : 0.719 + 0.061 * p],
    [0, 0, -1],
    [0.076, 0, SEAT + 0.102],
  );
  const { hip, shoulder } = bodyFrame(torso);
  const legs = symmetric(longLeg(hip(1), [-1, 0.018, swan ? 0.108 : 0.046], [0, 0, -1]));
  const grip = end(
    pedalAt(pedalDeg, swan ? blend(0.14, 0.062, ease(t, 0, 0.215)) : 0.062, 0.034),
    [-0.16, 1, 0.093],
    [1, 0, -0.24],
  );
  const free = end(
    mix(
      pedalAt(pedalDeg, -0.14, 0.034),
      plus(shoulder(-1), swan ? [0.519, -0.081, 0.034] : [0.03, -0.527, 0.021]),
      extend,
    ),
    [-0.18, -1, -0.045],
    swan ? [1, 0, -0.18 * (1 - extend)] : [0, -1, 0.04],
  );
  return {
    ...pose(
      swan
        ? '한 손을 페달 안쪽으로 옮긴 뒤 반대팔을 귀 옆으로 뻗기'
        : '옆으로 뻗은 팔과 어깨 높이를 맞추며 한 손으로 페달 누르기',
      swan ? 'lHand' : 'rHand',
      ['core', 'back', 'shoulders'],
      torso,
      legs,
      [free, grip],
    ),
    pedalDeg,
  };
}

function wave(t: number): Pose {
  const p = ease(t);
  const bow = ease(t, 0, 0.48) - ease(t, 0.48, 1);
  const pedalDeg = blend(29, 7, p);
  const torso = spine(
    [0.858 + 0.045 * p, 0, 0.448],
    [0.6 - 0.109 * p, 0, 0.786 - 0.231 * p],
    [-0.67 + 0.36 * p, 0, -0.78],
    [0.76 - 0.072 * p + 0.084 * bow, 0, 0.619 - 0.135 * p + 0.095 * bow],
  );
  const feet = symmetric(end([1.248, -0.086, 0.057], [-0.2, 0, -1], [1, 0, -0.16]));
  const hands = symmetric(end(pedalAt(pedalDeg, -0.127, 0.034), [0.96, -0.36, 0], [-1, 0, -0.19]));
  return {
    ...pose(
      '등을 둥글게 말아 페달을 누른 뒤 가슴을 앞으로 길게 펴기',
      'chest',
      ['core', 'shoulders', 'back'],
      torso,
      feet,
      hands,
    ),
    pedalDeg,
  };
}

export const chairControlTracks = {
  'world-chair-chair-backward-step-down': (t) => step(t, 'down'),
  'world-chair-chair-side-lying-pedal-press': sideFoot,
  'world-chair-chair-hamstring-stretch-1': stretch,
  'world-chair-chair-side-plank-pedal': sidePlank,
  'world-chair-chair-tricep-sit': triceps,
  'world-chair-chair-seated-one-arm-press': (t) => sidePress(t, false),
  'world-chair-chair-side-body-twist': twist,
  'world-chair-chair-single-leg-squat': (t) => step(t, 'squat'),
  'world-chair-chair-bear-hover-pedal': hover,
  'world-chair-chair-swan-one-arm': (t) => oneArm(t, true),
  'world-chair-chair-kneeling-one-arm-press': (t) => sidePress(t, true),
  'world-chair-chair-one-arm-pushup': (t) => oneArm(t, false),
  'world-chair-chair-mountain-climber-handsfree': (t) => step(t, 'climb'),
  'world-chair-fusion-mobility-chair-spinal-wave': wave,
} satisfies Record<string, Track>;
