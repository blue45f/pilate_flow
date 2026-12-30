import type { Vec3 } from '../universal3dExerciseRigs';
import { MAT_TOP, armsOnBed, xz } from '../../features/motionEvidenceReview/kinematics/ground';
import {
  bentArm,
  bentLeg,
  blend,
  bodyFrame,
  ease,
  end,
  mix,
  minus,
  plus,
  pose,
  rad,
  scale,
  spine,
  supine,
  symmetric,
  unit,
  type End,
  type Pose,
  type Spine,
} from '../../features/motionEvidenceReview/kinematics/pose';
import { boomerang, neckPull, seal } from './classicalRolling';
import { standingPushUp } from './classicalPushUp';
import { travel } from './classicalPhase';

// These are individual interpretations of existing catalogue exercises, not new IDs.
// Travel is sampled in both directions. A return can have a different limb path
// without relying on which frame the viewer requested previously.
type Stroke = (t: number, returning: boolean) => Pose;

function doubleLegStretch(t: number, returning: boolean): Pose {
  const p = ease(t);
  const torso = supine(0.066, MAT_TOP, 0.9);
  const { hip, shoulder } = bodyFrame(torso);
  const shin = xz(rad(blend(-15, 32, p)));
  const leg = bentLeg(hip(1), xz(rad(blend(115, 49, p))), shin, shin);

  // On the way out the arms travel over the shoulders. On the way back
  // they open sideways, then encircle the two shins at the same time.
  const lift = xz(rad(blend(17, 133, p)));
  const sweep = plus(mix(xz(rad(17)), xz(rad(133)), p), [0, 1.08 * Math.sin(Math.PI * p), 0]);
  const direction = unit(returning ? sweep : lift);
  const hand = end(
    plus(shoulder(1), scale(direction, blend(0.476, 0.532, ease(t, 0, 0.45)))),
    [-0.08, 1, -0.52],
    mix([1, -0.24, -0.2], direction, ease(t, 0, 0.38)),
  );
  return pose(
    '윗등을 든 채 양팔과 두 다리를 함께 뻗기',
    'rHand',
    ['core', 'shoulders'],
    torso,
    symmetric(leg),
    symmetric(hand),
  );
}

function corkscrew(t: number, returning: boolean): Pose {
  // One half of an oval on each stroke. The shoulders and wrists stay grounded
  // while a small pelvic rotation follows the joined legs. No high rollover here.
  const phase = Math.PI * t;
  const side = (returning ? -1 : 1) * Math.sin(phase);
  const tilt = rad(-8 * side);
  const torso: Spine = {
    ...supine(0.012, MAT_TOP),
    pelvisRight: [0, Math.cos(tilt), Math.sin(tilt)],
  };
  const { hip } = bodyFrame(torso);
  const angle = rad(91 - 23 * (1 - Math.cos(phase)));
  const leg = (sign: number) => {
    const axis = unit([Math.cos(angle), 0.28 * side - sign * 0.055, Math.sin(angle)]);
    return end(plus(hip(sign), scale(axis, 0.78)), xz(angle + Math.PI / 2), axis);
  };
  return pose(
    '양쪽 어깨를 두고 모은 다리로 원 그리기',
    'rFoot',
    ['obliques', 'core', 'adductors'],
    torso,
    [leg(-1), leg(1)],
    armsOnBed(torso, MAT_TOP),
  );
}

function singleLegKick(t: number): Pose {
  // Forearms rest on the mat. Alternating lower legs fold at two fixed knees;
  // the small release between pulses does not lift the thigh off the mat.
  const elbowZ = MAT_TOP + 0.044;
  const chestZ = elbowZ + Math.sqrt(0.28 ** 2 - 0.045 ** 2);
  const pelvisZ = MAT_TOP + 0.099;
  const x = 0.094;
  const cx = x - Math.sqrt(0.427 ** 2 - (chestZ - pelvisZ) ** 2);
  const torso = spine(
    [x, 0, pelvisZ],
    [cx, 0, chestZ],
    [-0.53, 0, -0.85],
    [x - 0.213, 0, pelvisZ + 0.043],
  );
  const { hip, shoulder } = bodyFrame(torso);
  const arm = bentArm(
    shoulder(1),
    [-0.045, 0, elbowZ - chestZ],
    [-0.25, 0.071, -0.006],
    [-1, 0.12, -0.11],
  );
  const leg = (sign: number, u: number): End => {
    const second = Math.sin(Math.PI * ease(u, 0.75, 1)) ** 2;
    const lift = ease(u, 0.5, 0.75) * (1 - 0.16 * second);
    const angle = rad(7.7 + 101 * lift);
    return bentLeg(hip(sign), [1, 0, -0.123], xz(angle), xz(angle - rad(41 - 36 * lift)));
  };
  return pose(
    '두 팔꿈치를 짚고 한쪽씩 뒤꿈치를 두 번 당기기',
    'lFoot',
    ['back', 'glutes'],
    torso,
    [leg(-1, 1 - t), leg(1, t)],
    symmetric(arm),
  );
}

// Rotation is around the shoulder girdle, so the neck and the upper arms
// stay in place while the hips turn through the rollover.
function shoulderSupport(x: number, degrees: number): Spine {
  const angle = rad(degrees);
  const chest: Vec3 = [x, 0, MAT_TOP + 0.115];
  const pelvis = plus(chest, scale(xz(angle), 0.414));
  const front = xz(angle + Math.PI / 2);
  const curve = 0.058 * ease(degrees, -2, 46);
  return spine(pelvis, chest, front, minus(mix(pelvis, chest, 0.5), scale(front, curve)));
}

function jackKnife(t: number): Pose {
  const torso = shoulderSupport(-0.282, blend(-3, 62, ease(t, 0, 0.84)));
  const angle = rad(88 + 69 * ease(t, 0.02, 0.565) - 65 * ease(t, 0.565, 1));
  const axis = unit([Math.cos(angle), -0.053, Math.sin(angle)]);
  const leg = end(plus(bodyFrame(torso).hip(1), scale(axis, 0.78)), xz(angle + Math.PI / 2), axis);
  return pose(
    '윗등을 짚고 골반을 말아 두 발을 위로 세우기',
    'rFoot',
    ['core', 'glutes'],
    torso,
    symmetric(leg),
    armsOnBed(torso, MAT_TOP),
  );
}

function controlBalance(t: number): Pose {
  // Start in the supported inversion. The free arm waits overhead until
  // its own ankle is in reach. There is no hand transfer across the face.
  const torso = shoulderSupport(-0.045, 54);
  const { hip } = bodyFrame(torso);
  const limb = (sign: number, u: number) => {
    const rise = travel(u, 0.5, 1);
    const angle = rad(190 - 99 * rise);
    const axis = xz(angle);
    const leg = end(plus(hip(sign), scale(axis, 0.78)), xz(angle + Math.PI / 2), axis);
    const ankleAtCatch = plus(hip(sign), scale(xz(rad(190)), 0.78));
    const contact = plus(ankleAtCatch, [0.076, sign * 0.052, -0.018]);
    const away: Vec3 = [-0.548, sign * 0.207, MAT_TOP + 0.111];
    const rest = ease(u, 0.5, 0.741);
    const arm = end(
      mix(contact, away, rest),
      [0, sign, -0.24],
      mix([-1, -sign * 0.45, 0.27], [-1, 0, -0.126], rest),
    );
    return { leg, arm };
  };
  const left = limb(-1, 1 - t);
  const right = limb(1, t);
  return pose(
    '윗등으로 지지하고 발목을 짚으며 두 다리 교대',
    'lFoot',
    ['core', 'glutes', 'back'],
    torso,
    [left.leg, right.leg],
    [left.arm, right.arm],
  );
}

const corrections = {
  'crawled-mat-double-leg-stretch': doubleLegStretch,
  'crawled-mat-corkscrew': corkscrew,
  'crawled-mat-single-leg-kick': singleLegKick,
  'crawled-mat-neck-pull': neckPull,
  'crawled-mat-jack-knife': jackKnife,
  'crawled-mat-boomerang': boomerang,
  'crawled-mat-seal': seal,
  'crawled-mat-control-balance': controlBalance,
  'crawled-mat-pilates-pushup': standingPushUp,
} as const satisfies Readonly<Record<string, Stroke>>;

export type ClassicalMatCorrectionId = keyof typeof corrections;

export function isClassicalMatCorrection(id: string): id is ClassicalMatCorrectionId {
  return Object.hasOwn(corrections, id);
}

export function sampleClassicalMatCorrection(
  id: string,
  t: number,
  returning = false,
): Pose | undefined {
  if (!isClassicalMatCorrection(id)) return undefined;
  const progress = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  return corrections[id](progress, returning && progress > 0 && progress < 1);
}
