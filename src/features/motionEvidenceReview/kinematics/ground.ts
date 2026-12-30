import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  bentLeg,
  blend,
  bodyFrame,
  ease,
  end,
  headFrame,
  longArm,
  longLeg,
  minus,
  plus,
  pose,
  rad,
  scale,
  spine,
  symmetric,
  type End,
  type Pair,
  type Pose,
  type Spine,
} from './pose';

export const MAT_TOP = 0.046;
export const ROLLER_TOP = 0.181;

// Four heel closures. Accelerate gently so the atlas return frame does not
// show the same closed ankles as the turn at the end of the stroke.
export const heelClosures = (t: number) => Math.sin(3.5 * Math.PI * t ** 1.32) ** 2;

// The studio labels left/right anatomically. In prone, the right arm is on the
// negative Y side. Build from the shoulder/hip frame rather than from world Y.
export const xz = (angle: number): Vec3 => [Math.cos(angle), 0, Math.sin(angle)];

export function foldedLeg(hip: Vec3, lift: number, knee = 90): End {
  const shin = xz(rad(lift - knee));
  return bentLeg(hip, xz(rad(lift)), shin, shin);
}

export function plantedFeet(x: number, z: number, span = 0.115): Pair {
  const mat = z === MAT_TOP;
  return symmetric(
    end([x, span, z + (mat ? 0.038 : 0.067)], [0, 0.045, 1], [1, 0.06, mat ? -0.17 : -0.32]),
  );
}

export function armsOnBed(torso: Spine, top: number, span = 0.215): Pair {
  const dz = torso.chest[2] - top - 0.035;
  const dx = Math.sqrt(0.518 ** 2 - (span - 0.15) ** 2 - dz * dz);
  return symmetric(end([torso.chest[0] + dx, span, top + 0.035], [0, 1, -0.17], [1, 0, -0.18]));
}

export function cradleHead(torso: Spine, elbowLift = 0.36, wristDepth = .103, wristSpan = .159, belowEar = .018): Pair {
  const { front, up, right } = bodyFrame(torso);
  const { headPos, headAnt, neckUp } = headFrame(torso, up, front, right);
  // Approach the back of the skull from behind the ears. The fingers rest on
  // separate sides of the nape, and follow the head through spinal rotation.
  const nape = minus(minus(headPos, scale(headAnt, wristDepth)), scale(neckUp, belowEar));
  const hand = (side: number) =>
    end(
      plus(nape, scale(right, wristSpan * side)),
      plus(scale(right, side), scale(front, elbowLift)),
      plus(scale(right, -.72 * side), minus(scale(neckUp, .39), scale(headAnt, .42))),
    );
  return [hand(-1), hand(1)];
}

export function prone(x: number, z: number, lift: number): Spine {
  const a = rad(4 + lift * 17);
  return spine(
    [x, 0, z + 0.099],
    [x - 0.43 * Math.cos(a), 0, z + 0.099 + 0.43 * Math.sin(a)],
    [-Math.sin(a), 0, -Math.cos(a)],
    [x - 0.224, 0, z + 0.1 + lift * 0.017],
  );
}

export function restingLeg(hip: Vec3, direction = 1): End {
  return bentLeg(hip, [direction, 0, -0.12], [direction, 0, 0.147], [direction, 0, -0.58]);
}

export function dart(x: number, z: number, t: number): Pose {
  const p = ease(t);
  const torso = prone(x, z, p);
  const { hip, shoulder } = bodyFrame(torso);
  const legs = symmetric(restingLeg(hip(1)));
  const arms = symmetric(longArm(shoulder(1), [1, -0.13, -0.078 - 0.16 * p], [0, -1, 0.5]));
  return pose(
    '골반을 받치고 양팔을 뒤로 뻗으며 가슴 들기',
    'chest',
    ['back', 'shoulders'],
    torso,
    legs,
    arms,
  );
}

export function swimming(torso: Spine, t: number, frequency = 1): Pose {
  const beat = Math.sin((0.5 + 2 * frequency) * Math.PI * t);
  const { shoulder, hip } = bodyFrame(torso);
  const leg = (side: number) =>
    longLeg(hip(side), [1, -side * 0.035, 0.12 + 0.102 * beat * side], [0, -side * 0.12, -1]);
  const arm = (side: number) =>
    longArm(shoulder(side), [-1, -side * 0.08, 0.13 - 0.17 * beat * side], [0, -side, 0.3]);
  return pose(
    '가슴 높이를 지키며 대각선 팔과 다리 교차',
    'rHand',
    ['back', 'glutes', 'shoulders'],
    torso,
    [leg(-1), leg(1)],
    [arm(-1), arm(1)],
  );
}

type Support = 'cat' | 'hover' | 'kick' | 'hydrant' | 'reach' | 'scapula';
const supportLabels = {
  cat: '두 손과 무릎을 고정하고 꼬리뼈부터 등까지 둥글게',
  hover: '손바닥과 발끝으로 버티며 두 무릎 띄우기',
  kick: '무릎 각도를 유지하며 발바닥을 천장으로 밀기',
  hydrant: '골반 높이를 지키며 굽힌 무릎을 옆으로 열기',
  reach: '한쪽 무릎을 펴면서 뒤꿈치를 뒤로 보내기',
  scapula: '양손을 짚고 날개뼈 사이를 밀어 올리기',
};

export function quadruped(top: number, action: Support, t: number): Pose {
  const p = ease(t);
  const hover = action === 'hover' ? p : 0;
  const arch = action === 'cat' ? ease(t, 0.12, 1) : 0;
  const glide = action === 'scapula' ? p : 0;
  const px = 0.145;
  const cx = px - 0.422;
  const torso = spine(
    [px, 0, top + 0.45 + 0.031 * hover],
    [cx, 0, top + 0.545 + 0.023 * arch - 0.028 * (action === 'scapula' ? 1 - glide : 0)],
    [0, 0, -1],
    [px - 0.206, 0, top + 0.464 + 0.134 * arch + 0.03 * hover + 0.03 * glide],
  );
  const { hip } = bodyFrame(torso);
  const toeStand = action === 'hover';
  const grounded = symmetric(
    end(
      [px + 0.39, -0.086, top + (toeStand ? 0.145 : 0.06)],
      [-0.15, 0, -1],
      toeStand ? [0.35, 0, -1] : [1, 0, -0.18],
    ),
  );
  let moving = grounded[1];
  if (action === 'kick') {
    const a = rad(88 * p);
    moving = bentLeg(
      hip(1),
      [Math.sin(a), 0, -Math.cos(a)],
      [Math.cos(a), 0, Math.sin(a)],
      [1, 0, 0],
    );
  }
  if (action === 'hydrant') {
    const a = rad(57 * p);
    moving = bentLeg(hip(1), [0, -Math.sin(a), -Math.cos(a)], [1, 0, 0], [1, 0, -0.14]);
  }
  if (action === 'reach') {
    const a = rad(-90 + 86 * p);
    const shin = xz(rad(12 * p));
    moving = bentLeg(hip(1), xz(a), shin, shin);
  }
  const hands = symmetric(end([cx, -0.158, top + 0.035], [1, -0.36, 0], [-1, 0, -0.18]));
  const focus =
    action === 'hover' ? 'pelvis' : action === 'cat' || action === 'scapula' ? 'chest' : 'rFoot';
  return pose(
    supportLabels[action],
    focus,
    action === 'cat' ? ['core', 'back'] : ['core', 'glutes', 'shoulders'],
    torso,
    [grounded[0], moving],
    hands,
  );
}

export function teaserPose(x: number, top: number, lean: number): Spine {
  const angle = rad(lean);
  const z = top + (top === MAT_TOP ? 0.071 : 0.098);
  return spine(
    [x, 0, z],
    [x - 0.409 * Math.sin(angle), 0, z + 0.409 * Math.cos(angle)],
    [Math.cos(angle), 0, Math.sin(angle)],
    [x - 0.17, 0, z + 0.12],
  );
}

export function reachForLegs(torso: Spine, angle: number): Pair {
  return symmetric(longArm(bodyFrame(torso).shoulder(1), xz(rad(angle)), [0, 1, -0.35]));
}

export function separatedLegs(torso: Spine, angle: number, spread: number): Pair {
  const { hip } = bodyFrame(torso);
  const r = rad(angle);
  const leg = longLeg(hip(1), [Math.cos(r), spread, Math.sin(r)], [-Math.sin(r), 0, Math.cos(r)]);
  return symmetric(leg);
}

export function helicopter(torso: Spine, t: number, diameter: number): Pair {
  const { hip } = bodyFrame(torso);
  // A split turns through an open second position; the opposite leg now leads.
  const a = Math.PI * ease(t);
  const leg = (side: number) => {
    const e = rad(blend(68, 68 + side * diameter, Math.cos(a)));
    const s = rad(26 * side * Math.sin(a));
    return longLeg(
      hip(side),
      [Math.cos(e) * Math.cos(s), Math.sin(s), Math.sin(e) * Math.cos(s)],
      [-Math.sin(e), 0, Math.cos(e)],
    );
  };
  return [leg(-1), leg(1)];
}
