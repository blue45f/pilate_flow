import type { Vec3 } from '../universal3dExerciseRigs';
import type { LessonTrack } from './lessonContacts';
import {
  bentArm,
  blend,
  cross,
  ease,
  end,
  bodyFrame,
  longArm,
  longLeg,
  plus,
  pose,
  rad,
  scale,
  spine,
  unit,
  type End,
  type Pair,
  type Pose,
} from '../../features/motionEvidenceReview/kinematics/pose';
import { PAD } from '../../features/motionEvidenceReview/kinematics/reformerFeet';

type Tether = { pose: Pose; anchor: Vec3 };
type Loop = (t: number, returning: boolean) => Tether;

const sideways = (p: Vec3) => (Math.abs(p[1]) - 0.275) ** 2 + (p[2] - 0.64) ** 2;

// A single loop follows the arch or a shared grip, not the ankle or one
// wrist. The free segment and the segment under the carriage share a fixed
// length. Solve for the carriage offset before placing the lower foot.
function movingLoop(draw: Loop, home: number, target: 'foot' | 'hand') {
  const initial = draw(0, false).anchor;
  const length = home + Math.sqrt((initial[0] + 1.095 + home) ** 2 + sideways(initial));
  return (t: number, returning: boolean): Pose => {
    const { pose: p, anchor } = draw(t, returning);
    const x = anchor[0] + 1.095;
    const carriageX = (length ** 2 - x ** 2 - sideways(anchor)) / (2 * (x + length));
    const shift = (point: Vec3) => plus(point, [carriageX, 0, 0]);
    return {
      ...p,
      carriageX,
      pelvis: shift(p.pelvis),
      chest: shift(p.chest),
      spineMid: shift(p.spineMid),
      lHand: shift(p.lHand),
      rHand: shift(p.rHand),
      lFoot: shift(p.lFoot),
      rFoot: shift(p.rFoot),
      ...(target === 'foot'
        ? { ropeToFoot: 'right', ropeFootAnchor: shift(anchor) }
        : { ropeToHand: 'right', ropeHandAnchor: shift(anchor) }),
    };
  };
}

const deck = 0.3885;
const stacked = spine(
  [0.304, -0.005, PAD + 0.177],
  [-0.108, -0.005, PAD + 0.2],
  [0, -1, 0],
  [0.095, -0.005, PAD + 0.218],
  [0, 0, 1],
);
const rest = end([-0.62, -0.109, 0.498], [0, 1, 0.384], [-0.69, -0.6, -0.12]);
const lower = end([0.865, 0.078, deck + 0.0485], [0, -1, -0.0275], [0.85, -0.48, 0]);

// The guide's arch is 88 mm along the shoe. Its centre shifts slightly as
// the heel rolls. Keep the loop on the cross-section normal to the toes.
function atArch(foot: End, lateral: number, rise: number) {
  const toes = foot.forward!;
  const normal = unit(cross(toes, [0, 0, 1]));
  return plus(
    foot.at,
    plus(scale(toes, 0.088), plus(scale(normal, lateral), scale(cross(normal, toes), rise))),
  );
}

// Pilates Anytime, Side-Lying Flow (5854). Forward and up on the first
// half, then behind and down. Keep the active loop on the same pulley.
const drawCircle = movingLoop(
  (t, returning) => {
    const arc = Math.PI * ease(t);
    const yaw = rad(27 + (returning ? -12 : 12) * Math.sin(arc));
    const lift = rad(4 - 10 * Math.cos(arc));
    const direction = (a: number): Vec3 => [
      Math.cos(a) * Math.cos(lift),
      -Math.sin(a) * Math.cos(lift),
      Math.sin(lift),
    ];
    const top = longLeg(
      bodyFrame(stacked).hip(1),
      direction(yaw),
      [-Math.sin(yaw), -Math.cos(yaw), 0.044],
      direction(yaw + 0.46),
    );
    const brace = end([0.196, -0.065, 0.843], [0, -1, 0.29], [1, 0.27, -0.04]);
    return {
      pose: pose(
        '골반을 포개고 위쪽 발로 앞에서 위로 원 그리기',
        'rFoot',
        ['glutes', 'core', 'obliques'],
        stacked,
        [lower, top],
        [rest, brace],
      ),
      anchor: atArch(top, -0.0113, 0.008),
    };
  },
  0.07,
  'foot',
);

const drawClam = movingLoop(
  (t) => {
    const p = ease(t);
    const swing = rad(blend(6.5, 19, p));
    const pitch = rad(24 + 2 * p),
      yaw = rad(-16);
    // The shoes roll on their heel edges. This profile keeps the deformed
    // surfaces within 3 mm of each other while clearing the shins.
    const roll = Math.max(0, (p - 0.4) / 0.6);
    const gap = blend(0.054, 0.071, blend(roll ** 2, ease(roll), 0.65));
    const top = end(
      plus(lower.at, [0, 0, gap]),
      [0, -Math.cos(swing), Math.sin(swing)],
      [Math.cos(yaw) * Math.cos(pitch), Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)],
    );
    const touch = end([0.243, -0.063, 0.828], [0, -1, 0.29], [1, 0.15, -0.04]);
    return {
      pose: {
        ...pose(
          '뒤꿈치를 모으고 골반에 손을 얹어 위쪽 무릎만 열기',
          'rFoot',
          ['glutes', 'obliques'],
          stacked,
          [lower, top],
          [rest, touch],
        ),
        traceJoint: 'rKnee',
      },
      anchor: atArch(top, blend(-0.0136, -0.0174, p), blend(0.003, -0.0096, p * p)),
    };
  },
  0.126,
  'foot',
);

function sideLoop(clam: boolean, t: number, back: boolean): Pose {
  const p = clam ? drawClam(t, false) : drawCircle(t, back);
  return {
    ...p,
    lFoot: [clam ? 0.991 : 0.999, 0.078, deck + 0.0485],
    supportZ: deck,
    surfaceAligned: true,
  };
}

// A shared vertical handle keeps the fingers on either side of the pull
// line. The centre, not the higher hand, determines cable travel.
function stackedHands(anchor: Vec3, facing: -1 | 1): Pair {
  const hand = (s: -1 | 1) =>
    end(
      plus(anchor, [0, 0, s * facing * 0.061]),
      [-s * facing * 0.44, -facing * 0.22, -1],
      [s * facing * 0.23, facing, 0],
    );
  return [hand(-1), hand(1)];
}

// ACE Standing Anti-Rotation Press (332), adapted to the catalogue's
// kneeling and floor setups. A one-arm pull crosses the torso instead.
const kneel = spine([0.085, -0.168, PAD + 0.442], [0.085, -0.168, PAD + 0.867], [0, -1, 0]);
const shin = (side: number) =>
  end([0.085 + side * 0.1, 0.221, PAD + 0.062], [0, -1, -1], [side * 0.24, 1, -0.24]);
const kneeling: Pair = [shin(-1), shin(1)];
const pullArm = movingLoop(
  (t) => {
    const p = ease(t),
      anchor: Vec3 = [
        blend(-0.134, 0.364, p),
        -0.475 - 0.063 * Math.sin(Math.PI * p),
        1.117 + 0.048 * p,
      ];
    const hand = end(anchor, [0.47, 0.23, -1], [-0.83 + 0.64 * p, -0.78, 0]);
    const rest = end([-0.151, -0.225, 0.872], [-1, 0.45, 0.2], [0.38, -0.29, -1]);
    return {
      anchor,
      pose: {
        ...pose(
          '가슴은 정면에 두고 오른손으로 고리 당기기',
          'rHand',
          ['back', 'obliques', 'shoulders'],
          kneel,
          kneeling,
          [rest, hand],
        ),
        rGrip: 'post',
        surfaceAligned: true,
      },
    };
  },
  0.172,
  'hand',
);

const pressKneeling = movingLoop(
  (t) => {
    const anchor: Vec3 = [0.085, -0.387 - 0.271 * ease(t), 1.262];
    return {
      anchor,
      pose: {
        ...pose(
          '두 무릎을 대고 고리를 가슴 앞에서 똑바로 내밀기',
          'rHand',
          ['core', 'obliques', 'shoulders'],
          kneel,
          kneeling,
          stackedHands(anchor, -1),
        ),
        lGrip: 'post',
        rGrip: 'post',
        surfaceAligned: true,
      },
    };
  },
  0.127,
  'hand',
);

const pulleyDistance = (p: Vec3) => Math.sqrt((p[0] + 1.095) ** 2 + sideways(p));

function pressStanding(t: number): Pose {
  // Press first. Then descend without folding the arms, and retrace
  // these two stages as the carriage returns.
  const reach = ease(t, 0, 0.424),
    lower = ease(t, 0.424, 1);
  const y = -0.926 - 0.135 * lower,
    z = 0.836 - 0.159 * lower;
  const tilt = rad(19 * lower);
  const chest: Vec3 = [-0.16, y + 0.425 * Math.sin(tilt), z + 0.425 * Math.cos(tilt)];
  const torso = spine([-0.16, y, z], chest, [0, Math.cos(tilt), -Math.sin(tilt)]);
  const anchor = plus(chest, [0, 0.219 + 0.271 * reach, -0.031]);
  const stand = (s: number) =>
    end([-0.16 - 0.14 * s, -0.926, 0.074], [-s * 0.073, 1, 0], [-s * 0.082, 1, -0.18]);
  return {
    ...pose(
      '두 손을 내민 채 무릎과 골반 접기',
      'pelvis',
      ['obliques', 'glutes', 'quads'],
      torso,
      [stand(-1), stand(1)],
      stackedHands(anchor, 1),
    ),
    carriageX: 0.02 + pulleyDistance([-0.16, -0.707, 1.23]) - pulleyDistance(anchor),
    ropeToHand: 'right',
    ropeHandAnchor: anchor,
    lGrip: 'post',
    rGrip: 'post',
    supportZ: 0,
  };
}

// A floor stance beside the long rail. Keep the rear foot on the fixed
// cushion for a split squat, or travel across the stance for a curtsy.
function splitStance(t: number, style: 'rear' | 'cross' | 'turn'): Pose {
  const fixed = style === 'rear',
    twist = style === 'turn';
  const p = ease(t, 0, twist ? 0.68 : 1),
    turn = twist ? rad(21 * ease(t, 0.68, 1)) : 0;
  const yaw = rad(fixed ? 0 : -14);
  const facing: Vec3 = [Math.sin(yaw), -Math.cos(yaw), 0],
    right: Vec3 = [Math.cos(yaw), Math.sin(yaw), 0];
  const tilt = rad(6 + 13 * p);
  const axis = plus(scale(facing, Math.sin(tilt)), [0, 0, Math.cos(tilt)]);
  const chestDir = plus(scale(cross(right, axis), Math.cos(turn)), scale(right, -Math.sin(turn)));
  const pelvis: Vec3 = fixed
    ? [0.085, -0.889 + 0.093 * p, 0.828 - 0.171 * p]
    : [0.082 - 0.048 * p, -0.81 + 0.055 * p, 0.825 - 0.138 * p];
  const torso = spine(pelvis, plus(pelvis, scale(axis, 0.425)), chestDir, undefined, right);
  const carriageX = fixed ? 0.098 : 0.228 - 0.299 * p;
  const front = end(
    fixed ? [0.005, -1.023, 0.074] : [-0.031, -0.9, 0.074],
    facing,
    plus(facing, [0, 0, -0.18]),
  );
  const back = fixed
    ? end([0.17, -0.224, 0.514], [0, -1, -1], [0, 1, -0.39])
    : end([carriageX - 0.13865, -0.138, 0.6157], [0.473 + 0.354 * p, -1, -1], [0.097, 0.14, -1]);
  const frame = bodyFrame(torso);
  const arm = (s: number) =>
    bentArm(
      frame.shoulder(s),
      plus(
        plus(scale(frame.right, s * 0.19), scale(frame.front, 0.22 + 0.22 * p)),
        scale(frame.up, -1),
      ),
      plus(plus(scale(frame.right, -s * 0.54), frame.front), scale(frame.up, 0.46 + 0.42 * p)),
    );
  return {
    ...pose(
      fixed
        ? '뒷발등을 패드에 얹고 앞무릎과 골반 접기'
        : twist
          ? '뒷발이 멈춘 뒤 가슴만 앞다리 쪽으로 돌리기'
          : '앞무릎은 발끝 쪽으로 두고 뒷발만 사선으로 밀기',
      'pelvis',
      ['glutes', 'quads', 'core'],
      torso,
      [front, back],
      [arm(-1), arm(1)],
    ),
    supportZ: 0,
    carriageX,
  };
}

// ACE Single-Arm Single-Leg Romanian Deadlift (127). Pivot around the
// supporting hip as the chest and free heel approach the same height.
function hinge(t: number): Pose {
  const p = ease(t),
    theta = rad(4 + 77 * p),
    rear = rad(22 + 59 * p);
  const pelvis: Vec3 = [-2.04 - 0.126 * p, 0.082, 0.842 - 0.053 * p];
  const torso = spine(pelvis, plus(pelvis, [0.425 * Math.sin(theta), 0, 0.425 * Math.cos(theta)]), [
    Math.cos(theta),
    0,
    -Math.sin(theta),
  ]);
  const { hip, shoulder } = bodyFrame(torso);
  const stand = end([-2.04, 0, 0.075], [1, 0, 0], [1, 0, -0.18]);
  const free = longLeg(
    hip(1),
    [-Math.sin(rear), 0.033, -Math.cos(rear)],
    [Math.cos(rear), 0, -Math.sin(rear)],
    [Math.cos(rear), 0, -Math.sin(rear)],
  );
  const balance = longArm(shoulder(-1), [0.04, -0.41 - 0.5 * p, -1], [-1, 0, 0]);
  const hand = end(
    plus(shoulder(1), [0.23 - 0.085 * p, 0.058, -0.375 - 0.081 * p]),
    [-1, 0.4, -0.05],
    [1, 0.46, 0],
  );
  const start: Vec3 = [
    -2.04 + 0.425 * Math.sin(rad(4)) + 0.23,
    0.29,
    0.842 + 0.425 * Math.cos(rad(4)) - 0.375,
  ];
  return {
    ...pose(
      '한 발로 서서 가슴은 앞으로, 반대쪽 뒤꿈치는 뒤로 보내기',
      'rFoot',
      ['glutes', 'core', 'back'],
      torso,
      [stand, free],
      [balance, hand],
    ),
    ropeToHand: 'right',
    ropeHandAnchor: hand.at,
    rGrip: 'post',
    carriageX: -0.14 + pulleyDistance(start) - pulleyDistance(hand.at),
    supportZ: 0,
  };
}

// First slide into the lunge. Only the upper torso turns as the outside
// arm opens. Release the rotation before the carriage moves back.
function openLunge(t: number): Pose {
  const reach = ease(t, 0, 0.49),
    open = ease(t, 0.49, 1);
  const carriageX = -0.253 - 0.101 * reach;
  const pelvis: Vec3 = [0.323 - 0.052 * reach, -0.326, 0.724 - 0.077 * reach];
  const angle = rad(44 + 9 * reach),
    rotation = rad(67 * open);
  const axis: Vec3 = [Math.sin(angle), 0, Math.cos(angle)];
  const front: Vec3 = [
    Math.cos(angle) * Math.cos(rotation),
    -Math.sin(rotation),
    -Math.sin(angle) * Math.cos(rotation),
  ];
  const torso = spine(pelvis, plus(pelvis, scale(axis, 0.425)), front, undefined, [0, 1, 0]);
  const stance = end([0.603, -0.484, 0.075], [1, -0.1, 0], [1, -0.08, -0.18]);
  const rear = end([carriageX - 0.133, -0.138, 0.6137], [0.76, 0, -1], [0.04, 0, -1]);
  const arc = rad(19 + 152 * open);
  const outside = longArm(
    bodyFrame(torso).shoulder(-1),
    [0.06, -Math.sin(arc), -Math.cos(arc)],
    [-1, 0, 0],
  );
  const brace = end([0.825, -0.188, 0.575], [-1, 0.18, -0.22], [1, 0, -0.74]);
  return {
    ...pose(
      '런지 깊이를 유지하며 바깥 팔을 천장으로 열기',
      'lHand',
      ['obliques', 'glutes', 'back'],
      torso,
      [stance, rear],
      [outside, brace],
    ),
    rGrip: 'bar',
    carriageX,
    supportZ: 0,
  };
}

export const reformerLessonTracks = {
  'world-reformer-fusion-athletic-reformer-bulgarian-squat': {
    draw: (t) => splitStance(t, 'rear'),
    timing: ['pulse', 'prep'],
  },
  'world-reformer-reformer-curtsy-lunge': {
    draw: (t) => splitStance(t, 'cross'),
    timing: ['pulse'],
  },
  'world-reformer-reformer-curtsy-lunge--var-rotation': { draw: (t) => splitStance(t, 'turn') },
  'world-reformer-fusion-athletic-reformer-single-leg-hinge': {
    draw: hinge,
    timing: ['light-spring'],
  },
  'world-reformer-fusion-mobility-reformer-wgs-twist': { draw: openLunge, timing: ['prep'] },
  'world-reformer-kneeling-side-arm-pull': { draw: pullArm, timing: ['hold', 'pulse', 'prep'] },
  'world-reformer-fusion-athletic-reformer-pallof-press': {
    draw: pressKneeling,
    timing: ['pulse', 'prep'],
  },
  'world-reformer-fusion-athletic-reformer-standing-pallof': {
    draw: pressStanding,
    timing: ['pulse'],
  },
  'world-reformer-reformer-side-lying-circles': {
    draw: (t, back) => sideLoop(false, t, back),
    timing: ['light-spring', 'pulse'],
    alternateReturn: true,
  },
  'world-reformer-reformer-side-lying-clam': {
    draw: (t) => sideLoop(true, t, false),
    timing: ['pulse', 'hold'],
  },
} satisfies Record<string, LessonTrack>;
