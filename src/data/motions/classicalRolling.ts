import type { Vec3 } from '../universal3dExerciseRigs';
import { MAT_TOP, plantedFeet, xz } from '../../features/motionEvidenceReview/kinematics/ground';
import {
  blend,
  bodyFrame,
  ease,
  end,
  minus,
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
  type Spine,
} from '../../features/motionEvidenceReview/kinematics/pose';
import { travel } from './classicalPhase';

const seatZ = MAT_TOP + 0.071;
const heelZ = MAT_TOP + 0.038;
const handZ = MAT_TOP + 0.036;

function supportedHead(torso: Spine): Pair {
  // Track the upper back as it curls, not the chord from hips to shoulders.
  // The palms stay behind the ears with a small gap between the wrists.
  const { up } = bodyFrame(torso);
  const neck = unit(mix(up, unit(minus(torso.chest, torso.spineMid)), 0.65));
  const front: Vec3 = [neck[2], 0, -neck[0]];
  const upright = ease(torso.chest[2], 0.18, 0.32);
  const nape = plus(
    torso.chest,
    minus(scale(neck, 0.151), scale(front, blend(0.017, 0.066, upright))),
  );
  return symmetric(
    end(
      [nape[0], 0.094, nape[2]],
      plus([0, 1, 0], scale(front, 0.38)),
      minus([0, -1, 0], scale(front, blend(0.58, 0.11, upright))),
    ),
  );
}

export function neckPull(t: number, returning: boolean): Pose {
  // Roll up in flexion. On descent, first stack the back and hinge as a unit;
  // round the lumbar curve again only as the back approaches the mat.
  const lean = returning
    ? -34 + 55 * ease(1 - t, 0, 0.49) + 66 * ease(1 - t, 0.49, 1)
    : 87 - 121 * ease(t);
  const bend = returning
    ? ease(t, 0, 0.234) - ease(t, 0.234, 0.49) + ease(t, 0.56, 1)
    : ease(t, 0, 0.28);
  const a = rad(lean);
  const pelvis: Vec3 = [-0.103, 0, seatZ + 0.022 * ease(lean, 61, 87)];
  const front = xz(a);
  const chest = plus(pelvis, scale(xz(a + Math.PI / 2), 0.421 - 0.045 * bend));
  const mid = minus(mix(pelvis, chest, 0.5), scale(front, 0.078 * bend));
  const torso = spine(pelvis, chest, front, [mid[0], 0, Math.max(MAT_TOP + 0.09, mid[2])]);
  return pose(
    '손으로 뒤통수를 받치고 등을 말아 일어나기',
    'chest',
    ['core', 'back'],
    torso,
    plantedFeet(0.675, MAT_TOP, 0.108),
    supportedHead(torso),
  );
}

export function seal(t: number): Pose {
  const roll = ease(t, 0.265, 1);
  const angle = rad(39 + 74 * roll);
  const front = xz(angle);
  const up = xz(angle + Math.PI / 2);
  // Move the centre of the curved back along the mat, rotating the folded
  // legs and arms with it. Only the hips open and close during the three taps.
  const center: Vec3 = [0.086 - 0.245 * rad(74) * roll, 0, 0.356 + 0.025 * roll];
  const pelvis = minus(minus(center, scale(front, 0.175)), scale(up, 0.168));
  const chest = plus(pelvis, scale(up, 0.336));
  const torso = spine(pelvis, chest, front, minus(center, scale(front, 0.302)));
  const tap = Math.sin(3 * Math.PI * Math.min(1, t / 0.265)) ** 2;
  const ankle = plus(pelvis, minus(scale(front, 0.331), scale(up, 0.098)));
  const span = 0.093 - 0.049 * tap;
  const leg = end(
    [ankle[0], span, ankle[2]],
    plus(up, [0, 1.08 - 0.175 * tap, 0]),
    minus(plus(scale(front, 0.285), [0, -0.085, 0]), up),
  );
  const wrist = plus(leg.at, plus(scale(up, 0.042), [0, 0.055, 0]));
  const arm = end(
    wrist,
    plus(plus(up, scale(front, 0.66)), [0, -0.25, 0]),
    minus([0, -0.42, 0], up),
  );
  return pose(
    '발을 세 번 맞대고 둥근 등으로 구르기',
    'rFoot',
    ['core', 'adductors'],
    torso,
    symmetric(leg),
    symmetric(arm),
  );
}

function boomerangSpine(t: number, returning: boolean): Spine {
  const lean = returning
    ? -12 - 8 * ease(t, 0, 0.139) + 59 * travel(t, 0.139, 0.396) + 102 * travel(t, 0.396, 1)
    : -12 + 153 * travel(t);
  const a = rad(lean);
  const tilt = ease(lean, 63, 110);
  const length = 0.409 - 0.029 * Math.sin(Math.PI * tilt);
  const front = xz(a);
  const up = xz(a + Math.PI / 2);
  const lift = length * Math.max(0, -Math.cos(a));
  const pelvis: Vec3 = [
    -0.08 - 0.14 * ease(lean, 61, 141),
    0,
    seatZ + 0.044 * ease(lean, 64, 90) + lift,
  ];
  const chest = plus(pelvis, scale(up, length));
  const curve = 0.041 + 0.047 * Math.sin(Math.PI * tilt);
  const mid = minus(mix(pelvis, chest, 0.5), scale(front, curve));
  return spine(pelvis, chest, front, [mid[0], 0, Math.max(MAT_TOP + 0.086, mid[2])]);
}

function crossedLegs(torso: Spine, t: number, returning: boolean): Pair {
  const { hip } = bodyFrame(torso);
  const startAngle = Math.asin((heelZ - seatZ) / 0.78);
  const pitch = returning
    ? startAngle + (rad(42) - startAngle) * ease(t, 0.102, 0.36) + rad(117) * travel(t, 0.36, 1)
    : blend(startAngle, rad(159), travel(t));
  // Pass above and below one another, opening in between. The signed
  // height difference stays nonzero whenever the two ankles cross in Y.
  const cross = returning ? ease(t, 0.12, 0.29) : ease(t, 0.01, 0.207);
  const exchange = returning ? 1 : ease(t, 0.735, 1);
  const depth = rad(5.95) * cross * (1 - 2 * exchange);
  // Only the ankles exchange sides. Keep each kneecap on its own side
  // of the midline so the shins do not pass through one another.
  const span = 0.086 - 0.102 * cross + 0.172 * Math.sin(Math.PI * exchange) ** 2;
  const leg = (sign: number) => {
    const angle = pitch + sign * depth;
    const dy = (span - 0.086) * sign;
    const direction = xz(angle);
    const reach = Math.sqrt(0.78 ** 2 - dy ** 2);
    const ankle = plus(hip(sign), plus(scale(direction, reach), [0, dy, 0]));
    const pole = plus(xz(angle + Math.PI / 2), [0, sign * 0.92 * cross, 0]);
    return end(ankle, pole, mix([0.84, 0, 0.55], direction, ease(t, 0, 0.24)));
  };
  return [leg(-1), leg(1)];
}

function boomerangArms(torso: Spine, t: number, returning: boolean): Pair {
  const { shoulder } = bodyFrame(torso);
  const root = shoulder(1);
  const dz = handZ - root[2];
  const ground: Vec3 = [-0.037 - root[0], 0.098, dz];
  let offset = ground;
  let forward = xz(rad(-7));
  let pole: Vec3 = [-0.32, 1, -0.17];
  if (returning) {
    // Reach towards the legs in teaser, circle the arms behind the back,
    // and pass beside the hips for the next roll.
    const sweep = travel(t, 0.169, 0.538);
    const raised = travel(t, 0, 0.211) * (1 - ease(t, 0.545, 0.795));
    const open = Math.sin(Math.PI * sweep);
    const behind: Vec3 = [-0.372, -0.097, -0.214];
    const reached: Vec3 = [0.505, 0.037, 0.056];
    const target = plus(mix(behind, reached, sweep), [0.082 * open * open, 0.427 * open, 0]);
    // Keep the fingers outside the hips until the palms clear the pelvis.
    const around = 0.107 * ease(t, 0.005, 0.062) * (1 - ease(t, 0.14, 0.202));
    offset = plus(mix(ground, target, raised), [0, around, 0]);
    const angle = rad(-7 - 112 * raised * (1 - sweep) + 13 * raised * sweep);
    forward = plus(xz(angle), [0, 1.04 * open, 0]);
    pole = mix(pole, [0, 1, 0.42], raised);
  }
  return symmetric(end(plus(root, offset), pole, forward));
}

export function boomerang(t: number, returning: boolean): Pose {
  const torso = boomerangSpine(t, returning);
  return pose(
    '등으로 굴러 다리를 바꿔 꼬고 티저로 돌아오기',
    'rFoot',
    ['core', 'back', 'adductors'],
    torso,
    crossedLegs(torso, t, returning),
    boomerangArms(torso, t, returning),
  );
}
