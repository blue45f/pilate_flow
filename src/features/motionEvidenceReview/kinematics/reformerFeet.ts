import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  blend,
  bodyFrame,
  ease,
  end,
  plus,
  pose,
  rad,
  scale,
  supine,
  symmetric,
  unit,
  type End,
  type Pair,
  type Pose,
  type Track,
} from './pose';
import { armsOnBed, foldedLeg } from './ground';

export const PAD = 0.418;
export const PELVIS_X = 0.32;

// The footbar and jumpboard are fixed in world space. Solve carriage travel
// from the available leg length after subtracting height and lateral offset.
function travelLimit(ankle: Vec3, reach: number): number {
  const dy = ankle[1] - 0.086;
  const dz = ankle[2] - (PAD + 0.093);
  return ankle[0] - Math.sqrt(reach ** 2 - dy ** 2 - dz ** 2) - PELVIS_X;
}

type Stance = 'toes' | 'arches' | 'heels' | 'v' | 'wide' | 'single' | 'run';
const footworkLabels = {
  toes: '발볼을 평행하게 두고 캐리지 밀기',
  arches: '발바닥 아치로 바를 감싼 채 두 다리 펴기',
  heels: '발끝을 당기고 뒤꿈치로 바 밀기',
  v: '뒤꿈치를 모으고 무릎을 열어 바 밀기',
  wide: '바 양끝에 두 발을 벌리고 같은 방향으로 무릎 펴기',
  single: '반대 무릎을 세워 두고 한 발로 바 밀기',
  run: '발볼은 바에 두고 뒤꿈치 번갈아 내리기',
};

// The grip pad has a 22 mm radius. The ankle marker lies behind the
// contact patch by a different amount for the heel, arch and metatarsals.
function footbar(stance: Stance, angle = 27): End {
  const v = stance === 'v';
  const wide = stance === 'wide';
  const lane = wide ? 0.228 : v ? 0.101 : 0.104;
  const knee: Vec3 = [0, v ? 0.58 : wide ? 0.46 : 0.041, 1];
  if (stance === 'heels') return end([0.739, lane, 0.599], knee, [-0.26, 0, 1]);
  if (stance === 'arches') return end([0.758, lane, 0.512], knee, [0.33, 0, 1]);
  const forward = unit([Math.sin(rad(angle)), v ? 0.48 : wide ? 0.26 : 0, Math.cos(rad(angle))]);
  return end(plus([0.792, lane, 0.575], scale(forward, -0.14)), knee, forward);
}

export function footwork(t: number, stance: Stance, oneLeg = stance === 'single'): Pose {
  const running = stance === 'run';
  const phase = Math.cos(3 * Math.PI * t);
  const pressing = footbar(stance, running ? 31 + 20 * phase : 27);
  const carriageX = running
    ? travelLimit(footbar('run', 11).at, 0.78)
    : blend(0.047, travelLimit(pressing.at, 0.779), ease(t));
  const torso = supine(carriageX + PELVIS_X, PAD);
  const other = oneLeg
    ? foldedLeg(bodyFrame(torso).hip(-1), 90)
    : symmetric(running ? footbar('run', 31 - 20 * phase) : pressing)[0];
  return {
    ...pose(
      oneLeg ? footworkLabels.single : footworkLabels[stance],
      running ? 'rFoot' : 'pelvis',
      stance === 'v' || stance === 'wide' ? ['quads', 'glutes', 'adductors'] : ['quads', 'glutes'],
      torso,
      [other, pressing],
      armsOnBed(torso, PAD),
    ),
    carriageX,
  };
}

type Jump = 'parallel' | 'v' | 'hop' | 'frog';
const jumpLabels = {
  parallel: '두 발로 보드 밀고 발끝부터 부드럽게 착지',
  v: 'V자로 밀어 공중에서 두 뒤꿈치 모으기',
  hop: '한 발로 도약하며 반대 다리 테이블탑 유지',
  frog: '넓게 도약해 공중에서 다리를 모으고 다시 펼쳐 착지',
};

function jumpPoint(action: Jump, roll: number, flight: number): End {
  const open = action === 'v' || action === 'frog';
  const lane = action === 'frog' ? 0.225 : action === 'hop' ? 0.072 : action === 'v' ? 0.105 : 0.12;
  const a = rad(19 + 50 * roll + 12 * flight);
  const turnout = action === 'frog' ? 0.24 : action === 'v' ? 0.47 : 0;
  const toe = unit([Math.sin(a), turnout * (1 - 0.51 * flight), Math.cos(a)]);
  const contact: Vec3 = [0.922, lane, 0.672];
  const [x, y, z] = plus(contact, scale(toe, -0.141));
  const ankle: Vec3 = [x - 0.117 * flight, blend(y, open ? 0.045 : y, flight), z - 0.036 * flight];
  return end(ankle, [0, open ? 0.63 - 0.41 * flight : 0.07, 1], toe);
}

function jump(t: number, action: Jump): Pose {
  const roll = ease(t, 0.38, 0.712);
  const flight = ease(t, 0.712, 1);
  const launch = travelLimit(jumpPoint(action, 1, 0).at, 0.764);
  const working = jumpPoint(action, roll, flight);
  const carriageX = blend(0.142, launch, ease(t, 0, 0.712)) - 0.121 * flight;
  const torso = supine(carriageX + PELVIS_X, PAD);
  const legs: Pair =
    action === 'hop' ? [foldedLeg(bodyFrame(torso).hip(-1), 93), working] : symmetric(working);
  return {
    ...pose(
      jumpLabels[action],
      'pelvis',
      ['quads', 'glutes', 'core'],
      torso,
      legs,
      armsOnBed(torso, PAD),
    ),
    carriageX,
    withJumpboard: true,
  };
}

export const reformerFeetTracks = {
  'world-reformer-footwork-toes-parallel': (t) => footwork(t, 'toes'),
  'world-reformer-footwork-arches': (t) => footwork(t, 'arches'),
  'world-reformer-footwork-heels': (t) => footwork(t, 'heels'),
  'world-reformer-footwork-pilates-v': (t) => footwork(t, 'v'),
  'world-reformer-footwork-second-wide': (t) => footwork(t, 'wide'),
  'world-reformer-footwork-single-leg': (t) => footwork(t, 'single'),
  'world-reformer-footwork-running-prancing': (t) => footwork(t, 'run'),
  'world-reformer-jumpboard-parallel-jump': (t) => jump(t, 'parallel'),
  'world-reformer-jumpboard-pilates-v': (t) => jump(t, 'v'),
  'world-reformer-jumpboard-single-leg-hop': (t) => jump(t, 'hop'),
  'world-reformer-jumpboard-wide-frog': (t) => jump(t, 'frog'),
} satisfies Record<string, Track>;
