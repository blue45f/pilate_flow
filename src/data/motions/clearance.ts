import type { PilatesExercise } from '../../types/pilates';
import { WORLD_PILATES_BY_ID } from '../worldPilatesRepertoire1000';
import type { Universal3DPoseRig, Vec3 } from '../universal3dExerciseRigs';
import { MAT_TOP, xz } from '../../features/motionEvidenceReview/kinematics/ground';
import { withStraps } from '../../features/motionEvidenceReview/kinematics/reformer';
import { PAD } from '../../features/motionEvidenceReview/kinematics/reformerFeet';
import { springArms } from '../../features/motionEvidenceReview/kinematics/springArms';
import {
  blend,
  bodyFrame,
  ease,
  end,
  minus,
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
  type Spine,
  type Track,
} from '../../features/motionEvidenceReview/kinematics/pose';

const forward: Vec3 = [1, 0, 0];
const right: Vec3 = [0, 1, 0];
const sideFacing: Vec3 = [0, -1, 0];
const hipZ = PAD + 0.0775;

// Set each thigh in the seated person's frame. One shin rests in front of
// the other, so the ankles never occupy the same point. Keep both knees
// clear of the forearms as the upper body turns independently.
function foldedShins(pelvis: Vec3, front: Vec3, across: Vec3): Pair {
  function leg(side: number): End {
    const outer = scale(across, side);
    const hip = plus(pelvis, scale(outer, 0.086));
    const thigh = unit(plus(plus(scale(front, 0.815), scale(outer, 0.58)), [0, 0, 0.238]));
    const knee = plus(hip, scale(thigh, 0.4));
    const dz = PAD + 0.074 - knee[2];
    const offset = side * 0.066;
    const width = Math.sqrt(0.39 ** 2 - offset ** 2 - dz ** 2);
    const shin = plus(plus(scale(front, offset), scale(outer, -width)), [0, 0, dz]);
    return end(plus(knee, shin), minus(thigh, unit(shin)), plus(scale(outer, -1), [0, 0, -0.18]));
  }
  return [leg(-1), leg(1)];
}

function circleHands(torso: Spine, reach: number): Pair {
  const { front, right: across } = bodyFrame(torso);
  const center = plus(plus(torso.chest, scale(front, reach)), [0, 0, -0.04]);
  const hand = (side: number) =>
    end(
      plus(center, scale(across, side * 0.15)),
      plus(scale(across, side), [0, 0, -0.36]),
      minus(front, scale(across, side * 0.41)),
    );
  return [hand(-1), hand(1)];
}

function rowingHug(t: number, action: 'base' | 'turn' | 'ring'): Pose {
  const pelvis: Vec3 = [0.025, 0, hipZ];
  const turn = action === 'turn' ? rad(14 * ease(t, 0.65, 1)) : 0;
  const torso = spine(
    pelvis,
    plus(pelvis, [0, 0, 0.42]),
    [Math.cos(turn), Math.sin(turn), 0],
    undefined,
    right,
  );
  const ring = action === 'ring';
  const grip = springArms(torso, 'hug', t)[1];
  // Preserve a small space for the fingers inside the closing strap loops.
  const arms = ring
    ? circleHands(torso, blend(0.31, 0.46, ease(t)))
    : symmetric({ ...grip, at: plus(grip.at, [0, 0.036 * ease(t), 0]) });
  return {
    ...pose(
      ring
        ? '링을 가슴 앞에 두고 둥근 팔을 앞으로 뻗기'
        : action === 'turn'
          ? '두 팔을 둥글게 모으며 가슴만 살짝 돌리기'
          : '정강이를 포개 앉아 두 팔로 큰 원을 그리며 모으기',
      'rHand',
      ['shoulders', 'core'],
      torso,
      foldedShins(pelvis, forward, right),
      arms,
    ),
    ...(ring ? { propPlacement: 'hands' as const, carriageX: 0.09 } : {}),
  };
}

const hug = withStraps((t) => rowingHug(t, 'base'));
const rotatingHug = withStraps((t) => rowingHug(t, 'turn'));

// In the guide's fixed curled pose these are the outer points of the
// pelvis and upper back in its sagittal plane. Project them onto vertical
// as the body rolls. Blend the support change over 4 mm so neither the
// hip nor the shoulder has to float while the contact passes between them.
const curvedBack = [
  [0.2568, 0.243],
  [0.2734, 0.2291],
  [0.2822, 0.2141],
  [0.2831, 0.2118],
  [0.2871, 0.1946],
  [0.2925, 0.1482],
  [0.2935, 0.127],
  [0.2861, -0.1184],
  [0.2825, -0.1383],
  [0.2788, -0.1499],
] as const;
function rolledHeight(front: Vec3, up: Vec3): number {
  let height = 0;
  for (const [depth, offset] of curvedBack) {
    const projected = depth * front[2] + offset * up[2];
    const overlap = Math.max(0, 0.004 - Math.abs(projected - height));
    height = Math.max(height, projected) + (overlap * overlap) / 0.016;
  }
  return MAT_TOP + height + 0.0004;
}

// Roll the folded legs, forearms and rounded back together. The wrists stay
// outside the lower shins. The open space between the knees carries a prop
// only in the corresponding catalogue variations.
function rollingBall(t: number, prop?: 'circle' | 'ball'): Pose {
  const p = ease(t);
  const angle = rad(34 + 74 * p);
  const front = xz(angle);
  const up = xz(angle + Math.PI / 2);
  const center: Vec3 = [0.143 - 0.335 * rad(74) * p, 0, rolledHeight(front, up)];
  const pelvis = minus(minus(center, scale(front, 0.173)), scale(up, 0.17));
  const torso = spine(
    pelvis,
    plus(pelvis, scale(up, 0.34)),
    front,
    minus(center, scale(front, 0.294)),
  );
  const kneeY = prop === 'circle' ? 0.179 : prop === 'ball' ? 0.133 : 0.12;
  const hip = bodyFrame(torso).hip(1);
  const widen = kneeY - hip[1];
  const thigh = plus(
    scale(unit(plus(scale(front, 0.63), scale(up, 0.78))), Math.sqrt(0.4 ** 2 - widen ** 2)),
    [0, widen, 0],
  );
  const knee = plus(hip, thigh);
  const tuck = 0.066 - kneeY;
  const shin = plus(scale(unit(minus(scale(front, 0.22), up)), Math.sqrt(0.39 ** 2 - tuck ** 2)), [
    0,
    tuck,
    0,
  ]);
  const leg = end(plus(knee, shin), minus(unit(thigh), unit(shin)), minus(scale(front, 0.38), up));
  const wrist = plus(plus(knee, scale(shin, 0.61)), plus(scale(front, 0.084), [0, 0.081, 0]));
  const arm = end(
    wrist,
    minus(right, scale(up, 0.172)),
    plus(plus(scale(front, 0.124), [0, -0.84, 0]), scale(up, -0.47)),
  );
  return {
    ...pose(
      '손으로 정강이를 감싸고 등 모양을 유지하며 어깨뼈 아래까지 구르기',
      'pelvis',
      ['core'],
      torso,
      symmetric(leg),
      symmetric(arm),
    ),
    ...(prop ? { propPlacement: 'knees' as const } : {}),
  };
}

function stomachMassage(t: number, action: 'base' | 'turn' | 'toning'): Pose {
  // First push the carriage out with the heels raised. Next pivot around
  // the padded mid footbar. The reverse stroke raises the heels before
  // the knees fold. The sole is tangent to the grip throughout.
  const press = ease(t, 0, 0.7);
  const heel = ease(t, 0.7, 1);
  const angle = rad(blend(-14, 26, heel));
  const forward = unit([Math.cos(angle), 0.36, Math.sin(angle)]);
  const contact: Vec3 = [0.85 - 0.033 * Math.sin(angle), 0.087, 0.53 + 0.033 * Math.cos(angle)];
  const ankle = minus(contact, scale(forward, 0.14));
  const legs = symmetric(end(ankle, [0, 0.12, 1], forward));
  // A small amount of carriage travel follows the heel arc so the
  // knees stay extended instead of folding with every change of angle.
  // As the thighs straighten, the guide rolls a little farther back on
  // the sitting bones. Keep the seat on the moving pad in both positions.
  const seatZ =
    PAD +
    0.078 +
    0.001 * press +
    0.004 * ease(t, 0.39, 0.56) +
    0.01 * ease(t, 0.515, 0.7) +
    0.0035 * heel;
  const extended =
    ankle[0] - 0.236 - Math.sqrt(0.778 ** 2 - (ankle[1] - 0.086) ** 2 - (ankle[2] - seatZ) ** 2);
  const carriageX = blend(0.135, extended, press);
  const pelvis: Vec3 = [carriageX + 0.236, 0, seatZ];
  const turn = action === 'turn' ? rad(11 * ease(t, 0.67, 1)) : 0;
  const torso = spine(
    pelvis,
    plus(pelvis, [0.008, 0, 0.38]),
    [Math.cos(turn), Math.sin(turn), -0.33],
    plus(pelvis, [-0.082, 0, 0.199]),
    right,
  );
  const toning = action === 'toning';
  const arms = symmetric(
    toning
      ? end(
          [carriageX + 0.551, 0.344, 0.627 + 0.268 * press],
          [-0.31, 0.98, -0.63],
          [1, -0.16, 0.18],
        )
      : end([carriageX + 0.443, 0.246, PAD + 0.032], [-0.07, 0.97, -0.11], [1, 0, -0.34]),
  );
  return {
    ...pose(
      toning
        ? '두 손에 볼을 들고 캐리지를 밀며 팔을 앞으로 들어 올리기'
        : action === 'turn'
          ? '캐리지를 밀고 가슴을 살짝 돌리며 뒤꿈치 내렸다 올리기'
          : '등을 둥글게 말고 캐리지를 민 뒤 뒤꿈치 내렸다 올리기',
      'pelvis',
      ['core', 'quads'],
      torso,
      legs,
      arms,
    ),
    carriageX,
    ...(toning ? { withDumbbells: true } : {}),
  };
}

function sidePress(t: number) {
  const p = ease(t);
  const turn = rad(30 * p);
  const anterior: Vec3 = [Math.sin(turn), -Math.cos(turn), 0];
  const lateral: Vec3 = [Math.cos(turn), Math.sin(turn), 0];
  const left = plus(plus(scale(anterior, 0.294 + 0.151 * p), scale(lateral, -0.035)), [
    0.143,
    0.129,
    hipZ + 0.359,
  ]);
  return { anterior, lateral, left };
}

// The free rope runs from the negative-Y pulley to the working hand only.
// Hold its length plus the under-carriage segment constant while turning.
const home = 0.112;
const pulleyDistance = (hand: Vec3) => (hand[1] + 0.275) ** 2 + (hand[2] - 0.64) ** 2;
const initial = sidePress(0).left;
const rope = home + Math.sqrt((initial[0] + home + 1.095) ** 2 + pulleyDistance(initial));
function sideArm(t: number, ring = false): Pose {
  const { anterior, lateral, left } = sidePress(t);
  const dx = left[0] + 1.095;
  const carriageX = ring ? home : (rope ** 2 - dx ** 2 - pulleyDistance(left)) / (2 * (rope + dx));
  const pelvis: Vec3 = [carriageX + 0.143, 0.129, hipZ];
  const torso = spine(pelvis, plus(pelvis, [0, 0, 0.418]), anterior, undefined, forward);
  const arms: Pair = ring
    ? circleHands(torso, 0.328 + 0.059 * ease(t))
    : [
        end(
          plus(left, [carriageX, 0, 0]),
          plus(scale(lateral, -1), [0, 0, -0.77]),
          plus(anterior, scale(lateral, 0.61)),
        ),
        end([carriageX + 0.428, 0.185, PAD + 0.039], [-0.12, 0.83, 0], [1, -0.35, -0.18]),
      ];
  return {
    ...pose(
      ring
        ? '링을 양손에 들고 골반을 고정한 채 가슴 돌리기'
        : '옆으로 앉아 가슴을 돌리며 한 손으로 스트랩 밀기',
      'lHand',
      ['core', 'obliques', 'shoulders'],
      torso,
      foldedShins(pelvis, sideFacing, forward),
      arms,
    ),
    carriageX,
    ...(ring ? { propPlacement: 'hands' as const } : { ropeToHand: 'left' as const }),
  };
}

const corrections = {
  'expanded-reformer-rowing-hug': hug,
  'expanded-reformer-rowing-hug--var-rotation': rotatingHug,
  'expanded-reformer-rowing-hug--var-circle': (t) => rowingHug(t, 'ring'),
  'expanded-reformer-rowing-hug--var-hold': hug,
  'crawled-mat-rolling-like-a-ball': (t) => rollingBall(t),
  'crawled-mat-rolling-like-a-ball--var-miniball': (t) => rollingBall(t, 'ball'),
  'crawled-mat-rolling-like-a-ball--var-circle': (t) => rollingBall(t, 'circle'),
  'crawled-reformer-stomach-massage-round': (t) => stomachMassage(t, 'base'),
  'crawled-reformer-stomach-massage-round--var-rotation': (t) => stomachMassage(t, 'turn'),
  'crawled-reformer-stomach-massage-round--var-toningball': (t) => stomachMassage(t, 'toning'),
  'crawled-reformer-stomach-massage-round--var-prep': (t) => stomachMassage(t, 'base'),
  'crawled-reformer-side-arm-rotation': (t) => sideArm(t),
  'crawled-reformer-side-arm-rotation--var-pulse': (t) => sideArm(t),
  'crawled-reformer-side-arm-rotation--var-hold': (t) => sideArm(t),
  'crawled-reformer-side-arm-rotation--var-circle': (t) => sideArm(t, true),
} satisfies Record<string, Track>;

export type ClearanceCorrectionId = keyof typeof corrections;
export function isClearanceCorrection(id: string): id is ClearanceCorrectionId {
  return Object.hasOwn(corrections, id);
}

type Profile = Pick<
  PilatesExercise,
  'id' | 'apparatus' | 'bodyPosition' | 'blockCategory' | 'box' | 'props'
> &
  Partial<Pick<PilatesExercise, 'footbar'>> & { readonly parentArchetypeId?: string };

export function sampleClearanceCorrection(
  exercise: Profile,
  rawT: number,
): Universal3DPoseRig | undefined {
  const { id } = exercise;
  if (!isClearanceCorrection(id)) return;
  const entry = WORLD_PILATES_BY_ID.get(id);
  if (
    !entry ||
    entry.apparatus !== exercise.apparatus ||
    entry.bodyPosition !== exercise.bodyPosition ||
    entry.blockCategory !== exercise.blockCategory ||
    entry.box !== exercise.box ||
    (exercise.footbar !== undefined && entry.footbar !== exercise.footbar) ||
    (exercise.parentArchetypeId && exercise.parentArchetypeId !== entry.parentArchetypeId) ||
    entry.props.length !== exercise.props.length ||
    !entry.props.every((p, i) => p === exercise.props[i])
  )
    return;
  const t = Math.max(0, Math.min(1, Number.isFinite(rawT) ? rawT : 0));
  return {
    rigId: id, surfaceAligned: true,
    rigScope: entry.tier === 'variation' ? 'procedural-3d-synthesis' : 'dedicated-3d-rig',
    ...corrections[id](t),
  };
}
