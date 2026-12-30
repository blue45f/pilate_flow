import type { PilatesExercise } from '../../types/pilates';
import type { Universal3DPoseRig, Vec3 } from '../universal3dExerciseRigs';
import { WORLD_PILATES_BY_ID } from '../worldPilatesRepertoire1000';
import {
  MAT_TOP,
  cradleHead,
  prone,
  xz,
} from '../../features/motionEvidenceReview/kinematics/ground';
import { matMobilityTracks } from '../../features/motionEvidenceReview/kinematics/matMobility';
import { matTracks } from '../../features/motionEvidenceReview/kinematics/mat';
import { BOX, withStraps } from '../../features/motionEvidenceReview/kinematics/reformer';
import { PAD } from '../../features/motionEvidenceReview/kinematics/reformerFeet';
import {
  bentArm,
  bentLeg,
  blend,
  bodyFrame,
  ease,
  mix,
  headFrame,
  end,
  longArm,
  longLeg,
  minus,
  plus,
  pose,
  rad,
  sagittalHinge,
  scale,
  spine,
  symmetric,
  unit,
  type End,
  type Pair,
  type Pose,
  type Track,
} from '../../features/motionEvidenceReview/kinematics/pose';
import { sampleClassicalMatCorrection } from './classicalMat';
import { sampleSideSupportCorrection } from './sideSupport';
import { sampleClearanceCorrection } from './clearance';
import { lessonContacts, hasLessonReturnPath } from './lessonContacts';
import {
  contactRefinements,
  hasCyclingReturnPath,
  withArms,
  withLegs,
  type Contact,
} from './contactRefinements';

const across: Vec3 = [0, 1, 0];
const sideways: Vec3 = [0, -1, 0];

function drawFromCarriage(action: 'chest' | 'turn' | 'hips' | 'offer'): Track {
  const build: Track = (t) => {
    const hips = action === 'hips';
    const offer = action === 'offer';
    const push = ease(t, 0, offer ? 0.39 : action === 'turn' ? 0.63 : 1);
    const spread = offer ? rad(59 * ease(t, 0.78, 1)) : 0;
    const turn = rad(
      action === 'turn'
        ? 11 * ease(t, 0.63, 1)
        : offer
          ? 10 * Math.sin(Math.PI * ease(t, 0.4, 0.78)) ** 2
          : 0,
    );
    const incline = hips ? rad(21 * (1 - push)) : 0;
    const pelvis: Vec3 = [-0.026, 0, PAD + 0.0874 - (hips ? 0.014 * (1 - push) : 0)];
    const torso = spine(
      pelvis,
      plus(pelvis, scale(xz(Math.PI / 2 - incline), 0.418)),
      [Math.cos(turn), Math.sin(turn), 0],
      undefined,
      across,
    );
    const { hip, shoulder } = bodyFrame(torso);
    const foot = longLeg(hip(1), [1, -0.012, -0.035], [0, 0.12, 1], [0.15, 0.16, 1]);
    function hand(s: number): End {
      if (hips) {
        // Pass outside both legs before sweeping up. The hand sweeps a
        // continuous arc around the shoulder as the spine comes upright.
        const a = rad(blend(-111, 70, push));
        const length = blend(0.415, 0.525, push);
        const slope = unit([Math.cos(a), s * blend(0.27, 0.142, push), Math.sin(a)]);
        const at = plus(shoulder(s), scale(slope, length));
        return end(at, [-0.71, s, -0.28], [Math.cos(a + 0.16), -s * 0.15, Math.sin(a + 0.16)]);
      }
      const width = offer ? 0.184 + 0.431 * Math.sin(spread) : blend(0.201, 0.151, push);
      const extension = offer
        ? blend(0.248, 0.451, push) * Math.cos(spread)
        : blend(0.197, 0.452, push);
      const reach: Vec3 = [
        extension,
        s * width + 0.35 * Math.sin(turn),
        offer ? blend(-0.21, 0.048, push) : blend(-0.093, 0.155, push),
      ];
      return end(
        plus(torso.chest, reach),
        [-0.45, s * 0.7, -1],
        offer ? [Math.cos(spread), s * Math.sin(spread), 0.32] : [1, -s * 0.19, 0.53],
      );
    }
    const label = hips
      ? '손을 골반 옆에서 낮게 내밀며 등을 세워 머리 위로 뻗기'
      : offer
        ? '양손을 내밀어 가슴을 살짝 돌리고 정면으로 돌아와 팔 벌리기'
        : action === 'turn'
          ? '가슴 옆에서 두 손을 사선으로 밀고 가슴만 살짝 돌리기'
          : '손잡이를 가슴 옆에서 사선 위로 나란히 밀기';
    return pose(label, 'rHand', ['shoulders', 'back', 'core'], torso, symmetric(foot), [
      hand(-1),
      hand(1),
    ]);
  };
  const home = 0.067;
  const strapped = withStraps(build, false, home);
  if (action === 'chest' || action === 'hips') return strapped;

  // Each loop has a fixed length. A small change in Y as the chest turns
  // requires a separate X coordinate on each pulley's sphere.
  const origin = build(0).rHand;
  const rope = home + Math.hypot(origin[0] + home + 1.095, origin[1] - 0.275, origin[2] - 0.64);
  return (t) => {
    const r = strapped(t);
    const segment = rope - r.carriageX!;
    const grip = (p: Vec3, s: number): Vec3 => [
      Math.sqrt(segment ** 2 - (p[1] - s * 0.275) ** 2 - (p[2] - 0.64) ** 2) - 1.095,
      p[1],
      p[2],
    ];
    return { ...r, lHand: grip(r.lHand, -1), rHand: grip(r.rHand, 1) };
  };
}

const fromChest = drawFromCarriage('chest');
const rotatingChest = drawFromCarriage('turn');
const fromHips = drawFromCarriage('hips');
const offering = drawFromCarriage('offer');

// Keep both forefeet in contact with the mid bar during the extension.
// Use the travelling carriage from the round-back press, before its heel
// dip. The new torso stays tall while the right arm opens to the back.
function stomachTwist(t: number): Pose {
  const p = ease(t);
  const round = sampleClearanceCorrection(
    WORLD_PILATES_BY_ID.get('crawled-reformer-stomach-massage-round')!,
    0.7 * t,
  )!;
  const angle = rad(33 * p);
  const carriageX = round.carriageX! - 0.062 * (1 - p);
  const pelvis: Vec3 = [carriageX + 0.236, 0, PAD + 0.0758 + 0.002 * p];
  const torso = spine(
    pelvis,
    plus(pelvis, [0, 0, 0.419]),
    [Math.cos(angle), Math.sin(angle), 0],
    undefined,
    across,
  );
  const { shoulder } = bodyFrame(torso);
  const reach = rad(139 * p);
  const left = longArm(shoulder(-1), [1, -0.103, 0.344 - 0.19 * p], [0, -1, -1]);
  const right = longArm(
    shoulder(1),
    [Math.cos(reach), Math.sin(reach) + 0.09, 0.344 - 0.19 * p],
    [-0.4, 1, -0.67],
  );
  return {
    ...pose(
      '앞꿈치로 풋바를 밀며 가슴을 돌려 두 팔을 앞뒤로 펼치기',
      'rHand',
      ['core', 'obliques', 'quads'],
      torso,
      [
        end(plus(round.lFoot, [0, -0.032, 0]), [0, -0.19, 1], round.lFootForward),
        end(plus(round.rFoot, [0, 0.032, 0]), [0, 0.19, 1], round.rFootForward),
      ],
      [left, right],
    ),
    carriageX,
  };
}

// Keep the head cradle of the unassisted double leg lower. Spread the
// ankles at constant distance instead of moving the ring to the hands.
function legRing(t: number): Pose {
  const base = matTracks['world-mat-double-straight-leg-stretch'](t);
  const a = rad(83 - 49 * ease(t));
  const direction = xz(a);
  const ankle = plus(
    bodyFrame(base).hip(1),
    plus(scale(direction, Math.sqrt(0.78 ** 2 - 0.099 ** 2)), [0, 0.099, 0]),
  );
  const foot = end(ankle, [-Math.sin(a), 0.1, Math.cos(a)], [Math.cos(a), 0.18, Math.sin(a)]);
  const [left] = symmetric(foot);
  return {
    ...base,
    poseFeatureKo: '뒤통수를 받치고 발목 사이의 링을 유지하며 두 다리 내리기',
    lFoot: left.at,
    rFoot: foot.at,
    lFootForward: left.forward,
    rFootForward: foot.forward,
    lKneePole: left.pole,
    rKneePole: foot.pole,
    propPlacement: 'ankles',
  };
}

// Solve the lower shoulder on the circle around the stationary palm or
// elbow, then undo the 150 mm lateral shoulder offset to obtain the spine.
// The two arcs can be scrubbed in either direction without sliding a hand.
function sideBrace(t: number, dome: boolean, kneeling: boolean): Pose {
  const p = ease(t);
  const height = blend(dome ? 0.244 : kneeling ? 0.216 : 0.2, kneeling ? 0.421 : 0.572, p);
  const lateral = unit(
    kneeling ? [0.13, 0.2, 1] : [blend(0.17, 0.67, ease(t, 0.5, 0.98)), 0.15, 1],
  );
  const knee: Vec3 = [0.383, 0, 0.1 - 0.011 * p];
  const x = kneeling
    ? knee[0] -
      Math.sqrt(
        0.4 ** 2 - (0.086 * lateral[1]) ** 2 - (height - 0.086 * lateral[2] - knee[2]) ** 2,
      ) +
      0.086 * lateral[0]
    : 0.011 * p;
  const pelvis: Vec3 = [x, 0, height];
  const elbow: Vec3 = [-0.447, 0, 0.288];
  const palm: Vec3 = [-0.61, 0, MAT_TOP + 0.047];
  const spineLength = 0.421,
    offset = 0.15;
  const span = Math.hypot(spineLength, offset);
  const lower = sagittalHinge(pelvis, dome ? elbow : palm, span, dome ? 0.28 : 0.522, -1);
  const v = minus(lower, pelvis);
  const up: Vec3 = [
    (spineLength * v[0] + offset * v[2]) / span ** 2,
    0,
    (spineLength * v[2] - offset * v[0]) / span ** 2,
  ];
  const torso = spine(pelvis, plus(pelvis, scale(up, spineLength)), sideways, undefined, lateral);
  const { hip, shoulder } = bodyFrame(torso);
  const support = dome
    ? bentArm(lower, minus(elbow, lower), [0, -1, -0.16], [-0.09, -1, -0.46])
    : end(palm, [0.17, -1, 0.36], [-1, -0.13, -0.14]);
  const a = rad(blend(-18, dome ? 88 : kneeling ? 115 : 159, p));
  const upper = longArm(shoulder(1), [Math.cos(a), -0.31, Math.sin(a)], [0, -1, 0.248]);
  const leg = kneeling
    ? bentLeg(
        hip(-1),
        minus(knee, hip(-1)),
        [-0.68, 0.74, 0.024 + 0.006 * p],
        [-0.78, 0.71, -0.116],
      )
    : end([0.6356, 0.021, 0.1105], [0, -1, 0.25], [1, 0.13, -0.13 + 0.096 * ease(t, 0.48, 0.97)]);
  const high = kneeling
    ? end([0.692, -0.079, 0.1144], [0, -0.63, 1.13], [1, -0.105, -0.148])
    : end(
        [0.6918, -0.019, 0.2 - 0.008 * ease(t, 0.53, 0.88)],
        [0, -0.63, 1.13],
        [1, -0.105, -0.21],
      );
  const label = dome
    ? '돔에 아래 팔꿈치를 대고 골반을 들어 위팔 뻗기'
    : kneeling
      ? '아래쪽 손과 무릎을 짚고 옆구리를 조금 들어 올리기'
      : '손바닥과 발을 딛고 골반을 들어 위팔을 귀 옆으로 뻗기';
  return {
    ...pose(
      label,
      'pelvis',
      ['obliques', 'shoulders', 'glutes'],
      torso,
      [leg, high],
      [support, upper],
    ),
    ...(dome ? { bosuCenter: [elbow[0], elbow[1], MAT_TOP] as Vec3 } : {}),
  };
}

// The lower thigh folds across the cushion. The upper heel stays in the
// fixed short-box strap, never the moving ropes running to the pulleys.
function boxSide(t: number, prep: boolean): Pose {
  const p = ease(t);
  const a = rad(blend(38, prep ? 18 : -2, p));
  const pelvis: Vec3 = [0.088, 0, BOX + 0.166];
  const up: Vec3 = [-Math.cos(a), 0, Math.sin(a)];
  const torso = spine(
    pelvis,
    plus(pelvis, scale(up, 0.422)),
    sideways,
    plus(pelvis, plus(scale(up, 0.213), [0, 0, 0.024 * p])),
    unit([0.275, 0.075, 1]),
  );
  const { hip, right } = bodyFrame(torso);
  const legs: Pair = [
    bentLeg(hip(-1), [0.844, -0.534, -0.057], [-0.386, 0.924, 0.016], [-0.48, 0.93, -0.12]),
    end([0.807, -0.006, 0.537], [0.31, 0.22, 1], [0.54, -0.064, 1]),
  ];
  const hand = (side: number) =>
    end(
      plus(plus(torso.chest, scale(right, side * 0.141)), [0, -0.214, 0]),
      minus(scale(right, side * 0.53), up),
      minus(up, scale(right, side * 0.71)),
    );
  const hands: Pair = prep ? [hand(-1), hand(1)] : cradleHead(torso);
  return {
    ...pose(
      prep
        ? '가슴 앞에 두 손을 모아 옆으로 조금 기울이기'
        : '위쪽 발을 고리에 걸고 뒤통수를 받쳐 옆구리 길게 내리기',
      'chest',
      ['obliques', 'glutes'],
      torso,
      legs,
      hands,
    ),
    withShortbox: true,
    shortBoxStrapFoot: 'right',
    carriageX: 0.134,
  };
}

const corrections = {
  'ex-upper-02': fromChest,
  'expanded-reformer-rowing-from-chest': fromChest,
  'expanded-reformer-rowing-from-hips': fromHips,
  'world-reformer-seated-offering--var-rotation': offering,
  'crawled-reformer-stomach-massage-reach-twist': stomachTwist,
  'expanded-mat-side-bend': (t) => sideBrace(t, false, false),
  'world-mat-bosu-side-plank': (t) => sideBrace(t, true, false),
  'world-reformer-shortbox-side-situp': (t) => boxSide(t, false),
  'world-mat-double-straight-leg-stretch--var-circle': legRing,
  'ex-upper-02--var-rotation': rotatingChest,
  'expanded-mat-side-bend--var-hold': (t) => sideBrace(t, false, false),
  'expanded-mat-side-bend--var-prep': (t) => sideBrace(t, false, true),
  'expanded-reformer-rowing-from-chest--var-rotation': rotatingChest,
  'crawled-reformer-stomach-massage-reach-twist--var-pulse': stomachTwist,
  'crawled-reformer-stomach-massage-reach-twist--var-hold': stomachTwist,
  'world-mat-bosu-side-plank--var-hold': (t) => sideBrace(t, true, false),
  'world-mat-bosu-side-plank--var-prep': (t) => sideBrace(t, true, true),
  'world-reformer-shortbox-side-situp--var-hold': (t) => boxSide(t, false),
  'world-reformer-shortbox-side-situp--var-pulse': (t) => boxSide(t, false),
  'world-reformer-shortbox-side-situp--var-prep': (t) => boxSide(t, true),
  'expanded-reformer-rowing-from-hips--var-pulse': fromHips,
} satisfies Record<string, Track>;

export type UpperSupportCorrectionId = keyof typeof corrections;
export function isUpperSupportCorrection(id: string): id is UpperSupportCorrectionId {
  return Object.hasOwn(corrections, id);
}

// Preserve the five dedicated catalog IDs. A separate prop or a change
// in timing is still a variation and must not increase the original count.
const dedicated = new Set<string>([
  'ex-upper-02',
  'expanded-reformer-rowing-from-chest',
  'expanded-reformer-rowing-from-hips',
  'crawled-reformer-stomach-massage-reach-twist',
  'expanded-mat-side-bend',
]);

type Profile = Pick<
  PilatesExercise,
  'id' | 'apparatus' | 'bodyPosition' | 'blockCategory' | 'box' | 'props'
> &
  Partial<Pick<PilatesExercise, 'footbar'>> & { readonly parentArchetypeId?: string };

function matches(exercise: Profile) {
  const source = WORLD_PILATES_BY_ID.get(exercise.id);
  return (
    source &&
    source.apparatus === exercise.apparatus &&
    source.bodyPosition === exercise.bodyPosition &&
    source.blockCategory === exercise.blockCategory &&
    source.box === exercise.box &&
    (exercise.footbar === undefined || source.footbar === exercise.footbar) &&
    (!exercise.parentArchetypeId || exercise.parentArchetypeId === source.parentArchetypeId) &&
    source.props.length === exercise.props.length &&
    source.props.every((p, i) => p === exercise.props[i])
  );
}

export function sampleUpperSupportCorrection(
  exercise: Profile,
  rawT: number,
): Universal3DPoseRig | undefined {
  const { id } = exercise;
  if (!isUpperSupportCorrection(id) || !matches(exercise)) return;
  const t = Math.min(1, Math.max(0, Number.isFinite(rawT) ? rawT : 0));
  return {
    ...corrections[id](t),
    rigId: id,
    rigScope: dedicated.has(id) ? 'dedicated-3d-rig' : 'procedural-3d-synthesis',
    surfaceAligned: id !== 'world-mat-double-straight-leg-stretch--var-circle',
  };
}

type Rig = Universal3DPoseRig;
// Two independent wrists follow the actual occiput. A small posterior
// offset leaves the fingers near the nape even when the chest is low.
function atNape(r: Rig): Rig {
  return withArms(r, cradleHead(r, 0.36, 0.105, 0.159, 0.009));
}

// Keep the knees over the planted feet. The pole, not the ankle, moves
// as the two pads of the ring come closer together or spread apart.
function bentKnees(r: Rig, width = 0.103, side = 0.021) {
  const pair = symmetric(end([0.54, width, 0.079], [0.24, side, 0.65], [1, 0.038, -0.155]));
  return withLegs(r, pair);
}

function downArms(r: Rig) {
  const dz = r.chest[2] - 0.088;
  const dx = Math.sqrt(0.513 ** 2 - 0.075 ** 2 - dz ** 2);
  return withArms(
    r,
    symmetric(end([r.chest[0] + dx, 0.225, 0.088], [0.09, 1, -0.13], [1, 0.028, -0.105])),
  );
}

// In neck pull the wrists sit closer to the ears. The head starts
// supported on the hands, so the upper back rises just enough to leave
// room for the palms between the occiput and the mat.
const neckGrip: Contact = (r, _p, _id, _returning, t) => {
  const cushion = 1 - ease(t, 0, 0.22);
  const rock = 0.009 * Math.sin(Math.PI * t) ** 2;
  const base = {
    ...r,
    pelvis: plus(r.pelvis, [0, 0, rock]),
    spineMid: plus(r.spineMid, [0, 0, 0.016 * cushion]),
    chest: plus(r.chest, [0, 0, 0.031 * cushion]),
  };
  const { up, front, right } = bodyFrame(base);
  const { neckUp, headAnt } = headFrame(base, up, front, right);
  const [l, h] = cradleHead(base, 0.46, 0.103, 0.121, 0.024);
  const palm = (s: number, w: End) =>
    end(
      w.at,
      w.pole,
      plus(scale(right, -0.61 * s), minus(scale(neckUp, 0.48), scale(headAnt, 0.95))),
    );
  return withArms(base, [palm(-1, l), palm(1, h)]);
};

function forehead(r: Rig) {
  const [a, b] = symmetric(end([-0.619, 0.17, 0.092], [0.06, 1, -0.04], [-0.27, -1, -0.028]));
  return withArms(r, [b, a]);
}

function chestLift(r: Rig, p: number, id: string) {
  const ring = id.endsWith('--var-circle');
  const base = ring ? bentKnees({ ...r, propPlacement: 'knees' }, 0.159, 0.126) : bentKnees(r);
  return atNape({ ...base, chest: [-0.36, 0, blend(0.179, 0.306, p)] });
}

function supportedCurl(r: Rig, p: number, id: string) {
  const dome = id.includes('bosu');
  const yaw = id.endsWith('--var-rotation') ? rad(13 * p) : 0;
  const pelvis: Vec3 = dome ? [0.054, 0, 0.329] : [0.04, 0, 0.137];
  const pitch = rad(blend(-3, 23, p));
  const up = xz(Math.PI - pitch);
  const chest: Vec3 = dome
    ? plus([0.054, 0, 0.321], scale(up, 0.412))
    : [-0.359 + 0.03 * p, 0, 0.263 + 0.056 * p];
  const middle: Vec3 = dome ? [-0.149, 0, 0.357 + 0.027 * p] : [-0.166, 0, 0.248 - 0.081 * p];
  const torso = spine(
    pelvis,
    chest,
    [dome ? Math.sin(pitch) : 0.4, Math.sin(yaw), Math.cos(pitch)],
    middle,
    across,
  );
  const prop: Partial<Rig> = dome
    ? { bosuCenter: [-0.151, 0, MAT_TOP] }
    : { miniBallCenter: [-0.245, 0, 0.113] };
  return atNape(
    bentKnees({
      ...r,
      ...torso,
      ...prop,
      poseFeatureKo: dome
        ? id.endsWith('--var-rotation')
          ? '돔에 허리를 대고 가슴을 들어 한쪽으로 조금 돌리기'
          : '돔에 허리를 대고 뒤통수를 받쳐 가슴 말아 올리기'
        : '날개뼈 아래 공을 대고 뒤통수를 받쳐 가슴 말아 올리기',
    }),
  );
}

function ringLegs(r: Rig, p: number, id: string) {
  const outer = id.includes('outer');
  const base = bentKnees(
    {
      ...r,
      trajectoryFocus: 'pelvis',
      traceJoint: 'rKnee',
      poseFeatureKo: outer
        ? '발바닥을 딛고 링을 허벅지 바깥쪽으로 밀기'
        : '발바닥을 딛고 무릎 위쪽으로 링을 가볍게 누르기',
      propPlacement: outer ? 'thighs' : 'knees',
      ...spine([0.04, 0, 0.135], [-0.386, 0, 0.163], [0, 0, 1], [-0.183, 0, 0.143]),
    },
    outer ? 0.086 : 0.156,
    outer ? blend(-0.011, 0.061, p) : blend(0.126, 0.063, p),
  );
  return downArms(base);
}

function sacrumScissors(r: Rig, p: number) {
  const base = spine([0.032, 0, 0.302], [-0.375, 0, 0.166], [0, 0, 1], [-0.177, 0, 0.175]);
  const { hip } = bodyFrame(base);
  const foot = (s: number) =>
    longLeg(hip(s), xz(rad(62 + s * 26 * (1 - 2 * p))), [-1, s * 0.079, 0.15]);
  return downArms(
    withLegs(
      {
        ...r,
        ...base,
        poseFeatureKo: '엉치뼈 아래 공을 대고 두 팔로 매트를 누르며 다리 교대하기',
        miniBallCenter: [0.032, 0, 0.113],
        trajectoryFocus: 'rFoot',
      },
      [foot(-1), foot(1)],
    ),
  );
}

function sideSupport(id: string, t: number) {
  return sampleSideSupportCorrection(WORLD_PILATES_BY_ID.get(id)!, t)!;
}

const clamSupport: Contact = (r, _p, _id, _back, t) => ({
  ...sideSupport('original-mat-clam--var-loopband', t),
  rigId: r.rigId,
  rigScope: r.rigScope,
});

function kickArc(t: number, prep: boolean) {
  const sweep = t < 0.5 ? -28 * ease(t, 0, 0.5) : blend(-28, 14, ease(t, 0.5, 1));
  const a = rad(sweep * (prep ? 0.57 : 1));
  return [Math.cos(a), Math.sin(a), 0.017] as Vec3;
}

const sideKick: Contact = (r, _p, id, _back, t) => {
  const base = sideSupport('original-mat-side-leg-lift', 0);
  const { hip } = bodyFrame(base);
  const leg = longLeg(hip(1), kickArc(t, id.endsWith('--var-prep')), [0, -1, 0.13]);
  return {
    ...base,
    rigId: r.rigId,
    rigScope: r.rigScope,
    poseFeatureKo: '아래팔로 머리를 받치고 위쪽 다리를 앞뒤로 길게 뻗기',
    rFoot: leg.at,
    rFootForward: leg.forward,
    rKneePole: leg.pole,
    propPlacement: id.endsWith('--var-loopband') ? 'thighs' : undefined,
  };
};

const kneelingKick: Contact = (r, _p, id, _back, t) => {
  const pelvis: Vec3 = [0.017, 0.012, 0.576];
  const torso = spine(pelvis, [-0.387, 0.012, 0.701], [0, -1, 0], undefined, [0, 0, 1]);
  const { hip } = bodyFrame(torso);
  const low = bentLeg(hip(-1), [0, 0, -1], [0.033, 1, 0.014], [0.143, 1, -0.146]);
  const [, head] = cradleHead(torso, 0.36, 0.105, 0.159, 0.009);
  const base = end([-0.52, 0.012, 0.092], [0.36, 0.64, 0.08], [-0.91, -0.38, -0.143]);
  const small = id.endsWith('prep'),
    rainbow = id.includes('rainbow');
  const arc = kickArc(t, small);
  const a = rad(blend(-24, 14, ease(t, 0, 0.76)));
  const tilt = rad(-16 + 23 * Math.sin(Math.PI * ease(t, 0, 0.76)) + 15 * ease(t, 0.53, 0.76));
  const finish = ease(t, 0.76, 1);
  const goal = rainbow
    ? bentLeg(
        hip(1),
        [Math.cos(a), Math.sin(a), Math.tan(tilt)],
        [
          Math.cos(a + 0.14 + 0.42 * finish),
          Math.sin(a + 0.14 + 0.42 * finish),
          Math.tan(tilt) + 0.058 * Math.sin(2 * Math.PI * finish),
        ],
        [1, 0.32, -0.12],
      )
    : longLeg(hip(1), [arc[0], arc[1], -0.073], [0, -1, 0.27]);
  const foot = rainbow
    ? longLeg(hip(1), minus(goal.at, hip(1)), [0, -1, 0.15], goal.forward)
    : goal;
  return {
    ...r,
    ...pose(
      rainbow
        ? '손과 무릎을 짚고 위쪽 다리로 호를 그린 뒤 무릎 살짝 굽히기'
        : '손과 무릎을 짚고 머리를 받친 채 위쪽 다리를 앞뒤로 뻗기',
      'rFoot',
      r.activeZones,
      torso,
      [low, foot],
      [base, head],
    ),
  };
};

function halfKneel(r: Rig, p: number, id: string) {
  const q = id.endsWith('prep') ? p * 0.62 : p;
  const pelvis: Vec3 = [0.02 + 0.034 * q, 0, 0.486];
  const yaw = rad(-19 * q);
  const torso = spine(
    pelvis,
    plus(pelvis, [-0.017 * q, -0.064 * q, 0.424]),
    [Math.cos(yaw), Math.sin(yaw), 0],
    undefined,
    across,
  );
  const { hip, shoulder } = bodyFrame(torso);
  const a = rad(blend(-54, 109, q));
  const rear = bentLeg(hip(1), [-0.21, 0.08, -1], [-1, 0.048, 0.026], [-1, 0.07, -0.135]);
  const lead = end([0.446, -0.177, 0.081], [1, -0.05, 0.36], [1, -0.05, -0.15]);
  const lift = longArm(shoulder(1), [Math.cos(a), 0.22 - 0.39 * q, Math.sin(a)], [-0.13, 1, 0.22]);
  const rest = end([0.35, -0.224, 0.577], [-0.52, -1, -0.26], [1, -0.074, -0.31]);
  return {
    ...r,
    ...pose(
      '한쪽 무릎을 대고 반대쪽으로 가슴을 돌리며 팔을 귀 옆으로 올리기',
      'rHand',
      r.activeZones,
      torso,
      [lead, rear],
      [rest, lift],
    ),
  };
}

function openPalms(r: Rig, p: number, id: string) {
  const torso = {
    ...r,
    pelvis: [0.06, 0.04, 0.214] as Vec3,
    spineMid: [-0.16, 0.04, 0.205] as Vec3,
  };
  const { shoulder } = bodyFrame(torso);
  const sweep = id.includes('windmill');
  const a = blend(-0.316, Math.PI - 0.11, p);
  const start = unit([0, -Math.cos(a), Math.sin(a)]);
  const path = sweep
    ? unit([
        -0.943 * Math.sin(Math.PI * p),
        -Math.cos(Math.PI * p),
        -0.31 + 0.41 * Math.sin(Math.PI * p) + 0.407 * p,
      ])
    : start;
  const upper = longArm(
    shoulder(1),
    path,
    [0.84, 0.05, 0.23],
    unit(mix([0, -1, 0.028], path, ease(p, 0, 0.22))),
  );
  const low = end([-0.38, -0.474, 0.092], [1, -0.15, 0.1], [0, -1, -0.131]);
  return withArms(torso, [low, upper]);
}

function switchSeat(r: Rig, p: number, id: string): Rig {
  const band = id.endsWith('--var-band');
  const z = 0.135;
  const torso = spine([0, 0, z], [0, 0.067, 0.547], [0, -1, 0], undefined, [1, 0, 0]);
  const swing = rad(blend(2, 178, p));
  const foot = (s: number) =>
    end(
      [s * 0.463, -0.405, 0.103],
      [Math.cos(swing), 0, Math.sin(swing)],
      [-0.44 * Math.cos(swing), -1, -0.168],
    );
  const hand = (s: number) =>
    band
      ? end([s * 0.212, -0.328, 0.649], [s, 0.31, -0.44], [0.12 * s, -1, 0.22])
      : end([s * 0.292, 0.23, 0.093], [s, 0.49, -0.03], [s * 0.55, 1, -0.146]);
  return {
    ...r,
    ...pose(
      '발뒤꿈치를 두고 세운 무릎을 함께 반대쪽으로 넘기기',
      'pelvis',
      r.activeZones,
      torso,
      [foot(-1), foot(1)],
      [hand(-1), hand(1)],
    ),
    traceJoint: 'rKnee',
    propPlacement: band ? 'hands' : undefined,
  };
}

function boardBrace(r: Rig) {
  return {
    ...r,
    rHand: plus(r.rHand, [-0.12, -0.014, 0.008]),
    rElbowPole: unit([1, -0.75, 0.25]),
    rHandForward: unit([-1, -0.17, -0.115]),
  };
}
function barElbow(r: Rig) {
  return { ...r, lElbowPole: unit([-0.56, -0.7, -0.29]) };
}

// A prone exercise has the studio's left side at positive Y.
function pronePair(hand: End): Pair {
  const [right, left] = symmetric(hand);
  return [left, right];
}

function swanPrep(r: Rig, p: number, id: string): Rig {
  const a = rad(blend(4, id.endsWith('--var-prep') ? 13 : 21, p));
  const pelvis: Vec3 = [0.188, 0, BOX + 0.099];
  const torso = spine(
    pelvis,
    plus(pelvis, scale([-Math.cos(a), 0, Math.sin(a)], 0.426)),
    [-Math.sin(a), 0, -Math.cos(a)],
    [-0.023, 0, BOX + 0.105 + 0.042 * p],
  );
  const { hip } = bodyFrame(torso);
  const leg = longLeg(hip(-1), [1, 0.013, 0.041 + 0.047 * p], [0, 0.053, -1], [1, 0.09, -0.24]);
  const hand = end([-0.084, 0.229, BOX + 0.046], [1.7, 1, 0.96], [-1, -0.31, -0.145]);
  return {
    ...r,
    ...pose(
      '두 손을 박스 양옆에 대고 가슴을 길게 내밀며 조금 들기',
      'chest',
      r.activeZones,
      torso,
      pronePair(leg),
      pronePair(hand),
    ),
    withLongbox: true,
    ropeToHands: false,
    carriageX: 0.113,
  };
}

function carriageArms(r: Rig) {
  const dz = r.chest[2] - (PAD + 0.041);
  const dx = Math.sqrt(0.53 ** 2 - 0.086 ** 2 - dz ** 2);
  return withArms(
    r,
    symmetric(end([r.chest[0] + dx, 0.236, PAD + 0.041], [0, 1, -0.17], [1, 0, -0.132])),
  );
}

function rollerArms(r: Rig, p: number) {
  const { shoulder } = bodyFrame(r);
  const yaw = Math.PI * p;
  const upper = longArm(
    shoulder(1),
    [Math.cos(yaw), 0.219 + 0.73 * Math.sin(yaw), 0.27],
    [0, 0.9, 0.15],
  );
  return withArms(
    { ...r, poseFeatureKo: '등을 롤러에 대고 손끝으로 옆에 큰 반원 그리기' },
    symmetric(upper),
  );
}

// For a row the band passes around the feet. During external rotation
// both upper arms stay close to the ribs and the band spans the hands.
function seatedBand(r: Rig, p: number, id: string) {
  const rotate = id.includes('external-rotation'),
    turn = id.endsWith('--var-rotation') ? rad(12 * p) : 0;
  const torso = spine(
    [-0.14, 0, 0.13],
    [-0.13, 0, 0.55],
    [Math.cos(turn), Math.sin(turn), 0],
    undefined,
    across,
  );
  const { shoulder } = bodyFrame(torso);
  const hand = (s: number) => {
    if (rotate) {
      const a = rad(blend(-17, 50, p));
      const forward: Vec3 = [Math.cos(a), s * Math.sin(a), 0.16];
      return bentArm(shoulder(s), [-0.013, s * 0.238, -1], forward, forward);
    }
    return end(
      plus(shoulder(s), [blend(0.423, 0.124, p), s * 0.105 + 0.22 * Math.sin(turn), -0.165]),
      [-0.97, s * 0.46, -0.84],
      [1, 0.13 * s, 0.064],
    );
  };
  return withArms(
    {
      ...r,
      ...torso,
      propPlacement: rotate ? 'hands' : undefined,
      poseFeatureKo: rotate
        ? '팔꿈치를 옆구리에 두고 두 손을 벌려 밴드 당기기'
        : '발에 건 밴드를 잡고 팔꿈치를 옆구리 쪽으로 당기기',
    },
    [hand(-1), hand(1)],
  );
}

function obliqueBall(r: Rig, p: number, id: string) {
  const ring = id.endsWith('--var-circle');
  const a = rad(39 * p);
  const torso = spine(
    [-0.14, 0, 0.13],
    [-0.197, 0, 0.542],
    [Math.cos(a), Math.sin(a), 0.14],
    undefined,
    across,
  );
  const { right, front } = bodyFrame(torso);
  const center = plus(plus(torso.chest, scale(front, 0.332)), [0, 0, 0.026]);
  const hand = (s: number) =>
    end(
      plus(center, scale(right, s * 0.122)),
      [-0.23, s, -0.11],
      minus(front, scale(right, s * 0.326)),
    );
  const foot = end(
    [0.383, ring ? 0.155 : 0.103, 0.082],
    [0.04, ring ? 0.147 : 0.03, 1],
    [1, 0.031, -0.152],
  );
  return {
    ...r,
    ...pose(
      '공을 가슴 앞에 두고 좌골을 붙인 채 가슴을 돌리기',
      'rHand',
      r.activeZones,
      torso,
      symmetric(foot),
      [hand(-1), hand(1)],
    ),
    miniBallCenter: plus(center, scale(front, 0.108)),
    propPlacement: ring ? ('knees' as const) : ('hands' as const),
  };
}

// The roller axis is shared with the breaststroke demonstration.
// The centre of the shin stays tangent to the roller plus the shin radius.
function rollerAngle(knee: Vec3) {
  const dx = 0.664 - knee[0],
    dz = knee[2] - 0.113;
  return Math.asin(0.11 / Math.hypot(dx, dz)) - Math.atan2(dz, dx);
}

const forearmKick: Contact = (r, _p, id, _back, t) => {
  const roller = id.endsWith('--var-roller');
  const source = roller
    ? { ...r, ...sampleClassicalMatCorrection('crawled-mat-single-leg-kick', t)! }
    : r;
  const { shoulder, hip } = bodyFrame(source);
  const hand = bentArm(
    shoulder(-1),
    [-0.045, 0, -0.276],
    [-0.25, -0.042, -0.003],
    [-1, -0.049, -0.107],
  );
  const arms = withArms(source, pronePair(hand));
  const kick = (u: number) =>
    ease(u, 0.5, 0.75) * (1 - 0.16 * Math.sin(Math.PI * ease(u, 0.75, 1)) ** 2);
  if (!roller) {
    // Keep the resting toes down without snapping the instep up on each beat.
    const toes = (u: number) => xz(rad(blend(-33.3, 92, kick(u))));
    return { ...arms, lFootForward: toes(1 - t), rFootForward: toes(t) };
  }
  const leg = (sign: number, u: number) => {
    const thigh = xz(rad(-3));
    const knee = plus(hip(sign), scale(thigh, 0.4));
    const fold = kick(u);
    const a = blend(rollerAngle(knee), rad(108.7), fold);
    return bentLeg(hip(sign), thigh, xz(a), xz(a - rad(19 - 14 * fold)));
  };
  return withLegs(
    {
      ...arms,
      withFoamRollerUnderShins: true,
      poseFeatureKo: '정강이를 롤러에 대고 한쪽씩 뒤꿈치를 두 번 당기기',
    },
    [leg(-1, 1 - t), leg(1, t)],
  );
};

const threading: Contact = (r, p, id, _back, t) => {
  const roller = id.endsWith('--var-roller');
  const base = roller
    ? { ...r, ...matMobilityTracks['world-mat-fusion-mobility-thread-the-needle'](t) }
    : r;
  const offset = roller ? 0.214 : 0;
  const shift = (v: Vec3) => plus(v, [offset, 0, 0]);
  const hands: Pair = [
    end(shift([-0.301, 0.168, 0.088]), [0.71, 0.87, 0.1], [-1, 0, -0.148]),
    end(
      shift([
        blend(-0.239, -0.097, p) + 0.026 * Math.sin(Math.PI * p),
        blend(-0.165, 0.28, p),
        0.088 + 0.029 * Math.sin(Math.PI * p),
      ]),
      [0.85, -0.54, -0.112],
      [-((1 - p) ** 2), p, -0.16],
    ),
  ];
  const arms = withArms(base, hands);
  if (!roller) return arms;
  const torso = {
    ...arms,
    pelvis: shift(arms.pelvis),
    spineMid: shift(arms.spineMid),
    chest: shift(arms.chest),
    withFoamRollerUnderShins: true,
  };
  const { hip } = bodyFrame(torso);
  const a = rollerAngle(plus(hip(-1), [0, 0, -0.4]));
  const leg = bentLeg(hip(-1), [0, 0, -1], xz(a), xz(a - rad(19)));
  return withLegs(torso, pronePair(leg));
};

function armsOut(r: Rig, _p: number, id: string) {
  const { shoulder } = bodyFrame(r);
  function hand(s: number) {
    const at = s < 0 ? r.lHand : r.rHand;
    const pole = s < 0 ? r.lElbowPole : r.rElbowPole;
    const delta = minus(at, shoulder(s));
    const direction = unit(plus(delta, [0, s * 0.057, 0]));
    return end(plus(shoulder(s), scale(direction, Math.hypot(...delta))), pole, direction);
  }
  const open = withArms(r, [hand(-1), hand(1)]);
  if (!id.startsWith('world-mat-teaser-two')) return open;
  // Keep the thighs parallel, just touching above the patella as the
  // feet lower. The original narrow vee crossed the inner thigh surface.
  return {
    ...open,
    lFoot: [r.lFoot[0], -0.069, r.lFoot[2]] as Vec3,
    rFoot: [r.rFoot[0], 0.069, r.rFoot[2]] as Vec3,
  };
}

// A palm approaches the underside of its own ankle and lets go before
// this leg opens away from the floor. Keep the free hand away from the face.
const balanceGrip: Contact = (r, _p, _id, _back, t) => {
  const hand = (s: number, u: number) => {
    const release = ease(u, 0.5, 0.741);
    const at = mix([-0.542, 0.131 * s, 0.28], [-0.548, 0.207 * s, 0.157], release);
    return end(at, [0, s, -0.24], mix([-1, 0, -0.21], [-1, 0, -0.126], release));
  };
  return withArms(r, [hand(-1, 1 - t), hand(1, t)]);
};

const weightedStretch = 'crawled-mat-double-leg-stretch--var-toningball';

const circleShins: Contact = (r, _p, id, returning, t) => {
  const ball = id === weightedStretch;
  const base = ball
    ? { ...r, ...sampleClassicalMatCorrection('crawled-mat-double-leg-stretch', t, returning)! }
    : r;
  const spread = 1 - ease(t, 0.08, 0.39);
  const wrist = plus(base.rHand, [0, (ball ? 0.105 : 0.067) * spread, 0]);
  const hand = end(
    wrist,
    base.rElbowPole,
    mix([1, -0.02, -0.17], base.rHandForward!, ease(t, 0, 0.35)),
  );
  return withArms(base, symmetric(hand));
};

function rockerGrip(r: Rig) {
  const { hip, shoulder } = bodyFrame(r);
  const direction = unit(minus(r.rFoot, hip(1)));
  const contact = plus(r.rFoot, minus([0, 0.105, 0], scale(direction, 0.08)));
  const target = minus(contact, shoulder(1));
  const wrist = plus(shoulder(1), scale(unit(target), Math.min(0.533, Math.hypot(...target))));
  const hand = end(wrist, [0, 1, -0.11], plus(direction, [0, 0.045, 0]));
  return withArms(r, symmetric(hand));
}

// Pass above the foot on the way across, then reach outside the toes.
const sawReach: Contact = (r, p, _id, _back, t) => {
  const { shoulder } = bodyFrame(r);
  const top =
    0.154 * Math.sin(Math.PI * ease(t, 0.568, 1)) ** 2 +
    0.073 * Math.sin(Math.PI * ease(t, 0.77, 1)) ** 2;
  const leg = end([0.604, 0.31, MAT_TOP + 0.036], [0, 0.08, 1], [0.24, 0.12, 1]);
  const goal = plus(r.rHand, plus(scale([-0.089, -0.142, 0.043], p), [0, 0, top]));
  const d = minus(goal, shoulder(1));
  const elbow = mix([-0.25, 0.895, -0.63], [0.56, 0.4, 0.28], p);
  const right = end(plus(shoulder(1), scale(unit(d), Math.min(0.527, Math.hypot(...d)))), elbow, [
    p,
    1 - 1.17 * p,
    -0.328 * p,
  ]);
  const left = end(r.lHand, r.lElbowPole, minus(r.lHand, shoulder(-1)));
  return withArms(withLegs(r, symmetric(leg)), [left, right]);
};

function supportedScissors(r: Rig, p: number) {
  const torso = {
    ...r,
    antHint: unit([-0.8, 0, 0.588]),
    pelvisRight: across,
    poseFeatureKo: '윗등과 팔꿈치를 대고 두 손으로 골반을 받쳐 다리 교대하기',
  };
  const { hip } = bodyFrame(torso);
  const foot = (s: number) => {
    const a = Math.PI / 2 + s * blend(-0.62, 0.62, p);
    // With the pelvis lifted the anterior knee faces toward the head.
    // Rotate the hinge with the leg so the patella stays on that side.
    return longLeg(hip(s), xz(a), xz(a + Math.PI / 2));
  };
  const hand = end([-0.09, 0.172, 0.341], [0.93, 0.28, -1], [-0.093, -0.08, 1]);
  return withArms(withLegs(torso, [foot(-1), foot(1)]), symmetric(hand));
}

function sealGrip(r: Rig) {
  const { up, front } = bodyFrame(r);
  const wrist = plus(r.rFoot, plus(minus(scale(up, 0.01), scale(front, 0.0877)), [0, 0.035, 0]));
  const hand = end(
    wrist,
    plus(plus(up, scale(front, 0.8)), [0, -0.45, 0]),
    plus(scale(up, -1), plus(scale(front, 0.21), [0, 0.68, 0])),
  );
  return withArms(r, symmetric(hand));
}

const backClasp: Contact = (r, _p, id, _back, t) => {
  const lift = ease(t, 0.31, 1);
  const beat = Math.sin(2 * Math.PI * ease(t, 0, 0.38)) ** 2;
  const torso = prone(0.02, MAT_TOP, lift * (id.endsWith('prep') ? 0.57 : 1));
  const { hip } = bodyFrame(torso);
  const shin = xz(rad(blend(99 + 12 * beat, 20, lift)));
  const leg = bentLeg(hip(-1), xz(rad(blend(-3, 3, lift))), shin, shin);
  const hand = end(
    [blend(-0.108, 0.065, lift), 0.064, blend(0.362, 0.452, lift)],
    [0.05, 1, 0.23],
    [1, -0.06, -0.031],
  );
  return {
    ...r,
    ...pose(
      '등 뒤로 손을 모아 두 번 발차기한 뒤 팔다리를 펴며 가슴 들기',
      'chest',
      r.activeZones,
      torso,
      pronePair(leg),
      pronePair(hand),
    ),
  };
};

function ankleHold(r: Rig): Rig {
  if (r.withLongbox) {
    // This is the contact point between the ankle and curled fingers.
    // The instructor's grip frame solves the wrist behind it.
    const center = plus(r.lFoot, scale(unit([-0.17615, 0.85717, 0.48398]), 0.043));
    const fingers = end(center, [0, 1, -0.27], [0.17365, 0.05, 0.98481]);
    return withArms({ ...r, lGrip: 'ankle', rGrip: 'ankle' }, pronePair(fingers));
  }
  const hand = end(plus(r.lFoot, [-0.057, 0.097, -0.033]), [0.1, 1, -0.38], [0.61, -0.03, 0.76]);
  return withArms(r, pronePair(hand));
}

const changingShins: Contact = (r, p, id, _back, t) => {
  const yaw = id.endsWith('--var-rotation') ? rad(blend(-9, 9, p)) : 0;
  const base = {
    ...r,
    antHint: unit([0.5, Math.sin(yaw), 0.86]),
    pelvisRight: across,
    poseFeatureKo: '한쪽 무릎을 당기고 반대쪽 다리를 뻗으며 손 바꿔 잡기',
  };
  const hand = (s: number) => {
    const outer: Vec3 = [0.039, s * 0.227, 0.532],
      middle: Vec3 = [-0.029, s * 0.196, 0.588],
      inner: Vec3 = [-0.122, -s * 0.031, 0.557];
    const wrist =
      p < 0.5
        ? mix(s < 0 ? outer : inner, middle, ease(t, 0, 0.5))
        : mix(middle, s > 0 ? outer : inner, ease(t, 0.5, 1));
    const release = Math.sin(Math.PI * p) ** 2;
    return end(
      plus(wrist, [-0.013 * release, 0, 0.05 * release]),
      [-0.34, s, -0.47],
      [1, -s * 0.023, -0.17 + 0.35 * release],
    );
  };
  // Match the two-bone solve limit when the opposite leg lengthens.
  const { hip } = bodyFrame(base);
  const ankle = (s: number, v: Vec3) => {
    const origin = hip(s);
    const d = minus(v, origin);
    const reach = (0.4 + 0.39) * 0.992;
    return Math.hypot(...d) > reach ? plus(origin, scale(unit(d), reach)) : v;
  };
  return withArms({ ...base, lFoot: ankle(-1, r.lFoot), rFoot: ankle(1, r.rFoot) }, [
    hand(-1),
    hand(1),
  ]);
};

function thighHold(r: Rig, p: number) {
  // The crossed ankle rests on the supporting thigh, just above its knee.
  // Move with the thigh's 23° arc and pass one hand through the opening.
  const hip = bodyFrame(r).hip(-1);
  const angle = rad(90 + 23 * p);
  const thigh = xz(angle);
  const back = xz(angle - Math.PI / 2);
  const point = (along: number, away: number, side: number) =>
    plus(hip, plus(scale(thigh, along), plus(scale(back, away), [0, side, 0])));
  const foot = point(0.36, -0.133 + 0.006 * p, -0.009 * p);
  const pole = unit(plus(across, plus(scale(back, 0.63), scale(thigh, 0.42))));
  const flex = unit(plus(plus(thigh, scale(back, -0.16)), [0, -0.1, 0]));
  const inner = end(
    point(0.212, -0.076 + 0.013 * p, 0.1565 - 0.011 * p),
    [-0.24, 0.75, -0.54],
    plus(back, plus(scale(thigh, 0.55), [0, 0.03, 0])),
  );
  const outer = end(
    plus(r.lHand, [-0.01 - 0.016 * p, -0.055 - 0.011 * p, 0]),
    [0.06, -1, -0.59],
    [0.28, 0.21, 1],
  );
  return withArms({ ...r, rFoot: foot, rKneePole: pole, rFootForward: flex }, [outer, inner]);
}

function calfHold(r: Rig) {
  const hand = (s: number) =>
    end(
      plus(s < 0 ? r.lHand : r.rHand, [-0.078, s * 0.027, 0]),
      [0.06, s, -0.59],
      [-0.025, -s * 0.18, 1],
    );
  return withArms(r, [hand(-1), hand(1)]);
}

// The set is explicit. Never guess the support from a title or inherit
// a prop placement across unrelated modifications of an exercise.
const contacts: Readonly<Record<string, Contact>> = {
  ...contactRefinements,
  ...lessonContacts,
  'crawled-mat-neck-pull': neckGrip,
  'ex-global-reformer-02': chestLift,
  'ex-global-reformer-02--var-circle': chestLift,
  'ex-global-reformer-02--var-hold': chestLift,
  'ex-global-reformer-02--var-pulse': chestLift,
  'original-mat-chest-lift': chestLift,
  'original-mat-chest-lift--var-circle': chestLift,
  'original-mat-chest-lift--var-hold': chestLift,
  'original-mat-chest-lift--var-pulse': chestLift,
  'world-mat-bosu-supine-crunch': supportedCurl,
  'world-mat-bosu-supine-crunch--var-pulse': supportedCurl,
  'world-mat-bosu-supine-crunch--var-rotation': supportedCurl,
  'world-mat-miniball-thoracic-curl': supportedCurl,
  'world-mat-miniball-thoracic-curl--var-hold': supportedCurl,
  'world-mat-circle-inner-thigh-press': ringLegs,
  'world-mat-circle-inner-thigh-press--var-hold': ringLegs,
  'world-mat-circle-inner-thigh-press--var-pulse': ringLegs,
  'world-mat-circle-outer-thigh-abduction': ringLegs,
  'world-mat-circle-outer-thigh-abduction--var-hold': ringLegs,
  'world-mat-miniball-sacrum-scissors': sacrumScissors,
  'world-mat-prone-heel-beats': forehead,
  'expanded-mat-side-kicks': sideKick,
  'expanded-mat-side-kicks--var-hold': sideKick,
  'expanded-mat-side-kicks--var-loopband': sideKick,
  'expanded-mat-side-kicks--var-prep': sideKick,
  'world-mat-fusion-athletic-loopband-clamshell': clamSupport,
  'world-mat-fusion-athletic-loopband-clamshell--var-hold': clamSupport,
  'world-mat-fusion-athletic-loopband-clamshell--var-pulse': clamSupport,
  'expanded-mat-kneeling-side-kicks': kneelingKick,
  'expanded-mat-kneeling-side-kicks--var-hold': kneelingKick,
  'expanded-mat-kneeling-side-kicks--var-prep': kneelingKick,
  'expanded-mat-kneeling-side-kicks--var-pulse': kneelingKick,
  'specialty-mat-barre-mat-side-kneeling-rainbow-attitude-tap': kneelingKick,
  'specialty-mat-barre-mat-side-kneeling-rainbow-attitude-tap--eccentric-hold': kneelingKick,
  'specialty-mat-barre-mat-side-kneeling-rainbow-attitude-tap--gentle-prep': kneelingKick,
  'specialty-mat-barre-mat-side-kneeling-rainbow-attitude-tap--micro-pulse': kneelingKick,
  'specialty-mat-classical-side-kick-kneeling-star': kneelingKick,
  'specialty-mat-classical-side-kick-kneeling-star--eccentric-hold': kneelingKick,
  'specialty-mat-classical-side-kick-kneeling-star--gentle-prep': kneelingKick,
  'specialty-mat-classical-side-kick-kneeling-star--micro-pulse': kneelingKick,
  'specialty-mat-spiral-wave-kneeling-hip-opener-spiral-arc': halfKneel,
  'specialty-mat-spiral-wave-kneeling-hip-opener-spiral-arc--eccentric-hold': halfKneel,
  'specialty-mat-spiral-wave-kneeling-hip-opener-spiral-arc--gentle-prep': halfKneel,
  'original-mat-open-book': openPalms,
  'world-mat-fusion-mobility-thoracic-windmill': openPalms,
  'world-mat-fusion-mobility-9090-hip-switch': switchSeat,
  'world-mat-fusion-mobility-9090-hip-switch--var-band': switchSeat,
  'world-reformer-jumpboard-side-lying-jump': boardBrace,
  'world-reformer-jumpboard-side-lying-jump--var-prep': boardBrace,
  'world-reformer-reformer-eves-lunge-stretch': barElbow,
  'world-reformer-reformer-standing-lunge': barElbow,
  'world-reformer-reformer-standing-lunge--var-light-spring': barElbow,
  'original-reformer-box-swan-prep': swanPrep,
  'original-reformer-box-swan-prep--var-hold': swanPrep,
  'original-reformer-box-swan-prep--var-prep': swanPrep,
  'world-reformer-footwork-second-wide': carriageArms,
  'world-reformer-footwork-second-wide--var-pulse': carriageArms,
  'world-reformer-footwork-second-wide--var-single-leg': carriageArms,
  'original-reformer-parallel-footwork--var-circle': carriageArms,
  'ex-warmup-03': rollerArms,
  'original-mat-band-row': seatedBand,
  'original-mat-band-row--var-rotation': seatedBand,
  'world-mat-theraband-external-rotation': seatedBand,
  'world-mat-theraband-external-rotation--var-hold': seatedBand,
  'world-mat-miniball-oblique-twist': obliqueBall,
  'world-mat-miniball-oblique-twist--var-circle': obliqueBall,
  'world-mat-miniball-oblique-twist--var-hold': obliqueBall,
  'world-mat-miniball-oblique-twist--var-pulse': obliqueBall,
  'crawled-mat-single-leg-kick': forearmKick,
  'crawled-mat-single-leg-kick--var-pulse': forearmKick,
  'crawled-mat-single-leg-kick--var-roller': forearmKick,
  'world-mat-fusion-mobility-thread-the-needle': threading,
  'world-mat-fusion-mobility-thread-the-needle--var-roller': threading,
  'world-mat-standing-pilates-squat': armsOut,
  'world-mat-standing-pilates-squat--var-pulse': armsOut,
  'world-mat-teaser-two': armsOut,
  'world-mat-teaser-two--var-hold': armsOut,
  'world-mat-teaser-two--var-pulse': armsOut,
  'crawled-mat-control-balance': balanceGrip,
  'crawled-mat-control-balance--var-prep': balanceGrip,
  'crawled-mat-double-leg-stretch': circleShins,
  'crawled-mat-double-leg-stretch--var-prep': circleShins,
  [weightedStretch]: circleShins,
  'crawled-mat-open-leg-rocker': rockerGrip,
  'crawled-mat-open-leg-rocker--var-prep': rockerGrip,
  'crawled-mat-saw': sawReach,
  'crawled-mat-scissors-high': supportedScissors,
  'crawled-mat-seal': sealGrip,
  'expanded-mat-double-leg-kick': backClasp,
  'expanded-mat-double-leg-kick--var-hold': backClasp,
  'expanded-mat-double-leg-kick--var-prep': backClasp,
  'expanded-mat-rocking': ankleHold,
  'expanded-mat-rocking--var-prep': ankleHold,
  'world-reformer-longbox-rocking': ankleHold,
  'world-reformer-longbox-rocking--var-prep': ankleHold,
  'world-reformer-longbox-rocking--var-hold': ankleHold,
  'original-mat-single-leg-stretch': changingShins,
  'original-mat-single-leg-stretch--var-rotation': changingShins,
  'world-mat-figure-four-piriformis-stretch': thighHold,
  'world-mat-single-straight-leg-stretch': calfHold,
  'world-mat-single-straight-leg-stretch--var-prep': calfHold,
};

export function isUpperContactExercise(id: string): boolean {
  return Object.hasOwn(contacts, id);
}

// Include the return arc when framing the camera and drawing the trajectory.
export function hasUpperContactReturnPath(exercise: Profile): boolean {
  return (
    (exercise.id === weightedStretch ||
      hasCyclingReturnPath(exercise.id) ||
      hasLessonReturnPath(exercise.id)) &&
    !!matches(exercise)
  );
}

export function correctionForUpperContact(
  exercise: Profile,
  r: Rig,
  rawT: number,
  returning = false,
): Rig {
  const { id } = exercise;
  if (!isUpperContactExercise(id)) return r;
  if (id.startsWith('specialty-mat-')) {
    if (
      exercise.apparatus !== 'mat' ||
      exercise.bodyPosition !== 'kneeling' ||
      exercise.box !== 'none' ||
      exercise.blockCategory !== (id.includes('spiral-wave') ? 'warmup' : 'lower-body') ||
      (exercise.footbar !== undefined && exercise.footbar !== 'none') ||
      (exercise.parentArchetypeId &&
        exercise.parentArchetypeId !== 'expanded-mat-kneeling-side-kicks') ||
      exercise.props.length !== 1 ||
      exercise.props[0] !== 'none'
    )
      return r;
  } else if (!matches(exercise)) return r;
  const t = Math.min(1, Math.max(0, Number.isFinite(rawT) ? rawT : 0));
  return contacts[id](r, ease(t), id, returning, t);
}
