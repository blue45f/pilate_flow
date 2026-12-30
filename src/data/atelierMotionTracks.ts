import type { WorldPilatesExercise } from './worldPilatesRepertoire1000';
import type {
  ApparatusType,
  BodyPosition,
  BoxState,
  FootbarState,
  HeadrestState,
  PilatesExercise,
  PropType,
} from '../types/pilates';

type MotionIdentity = Pick<PilatesExercise, 'id' | 'apparatus' | 'bodyPosition'> &
  Partial<Pick<PilatesExercise, 'box' | 'props' | 'footbar' | 'headrest'>>;

function profile(
  apparatus: ApparatusType,
  bodyPosition: BodyPosition,
  box: BoxState = 'none',
  prop: PropType = 'none',
  footbar: FootbarState = 'none',
  headrest: HeadrestState = 'flat',
) {
  return { apparatus, bodyPosition, box, prop, footbar, headrest };
}

// Keep the atlas filter independent of the 3D engine. An edited setup should not
// advertise the same contacts as the original just because the ID was retained.
const barrelSeated = profile('barrel', 'seated');
const barrelProne = profile('barrel', 'prone');
const barrelSideLying = profile('barrel', 'side-lying');
const barrelSupine = profile('barrel', 'supine');
const barrelStanding = profile('barrel', 'standing');
const barrelKneeling = profile('barrel', 'kneeling');

const cadillacSeated = profile('cadillac', 'seated');
const cadillacSupine = profile('cadillac', 'supine');
const cadillacProne = profile('cadillac', 'prone');
const cadillacSideLying = profile('cadillac', 'side-lying');
const cadillacKneeling = profile('cadillac', 'kneeling');
const cadillacStanding = profile('cadillac', 'standing');
const cadillacQuadruped = profile('cadillac', 'quadruped');

const chairSeated = profile('chair', 'seated');
const chairStanding = profile('chair', 'standing');
const chairKneeling = profile('chair', 'kneeling');
const chairSupine = profile('chair', 'supine');
const chairProne = profile('chair', 'prone');
const chairSideLying = profile('chair', 'side-lying');
const chairQuadruped = profile('chair', 'quadruped');

const matSupine = profile('mat', 'supine');
const matSeated = profile('mat', 'seated');
const matSideLying = profile('mat', 'side-lying');
const matProne = profile('mat', 'prone');
const matQuadruped = profile('mat', 'quadruped');
const matStanding = profile('mat', 'standing');
const matSupineFoamRoller = profile('mat', 'supine', 'none', 'foam-roller');
const matKneeling = profile('mat', 'kneeling');
const matSeatedMagicCircle = profile('mat', 'seated', 'none', 'magic-circle');
const matSupineMagicCircle = profile('mat', 'supine', 'none', 'magic-circle');
const matStandingDumbbell = profile('mat', 'standing', 'none', 'dumbbell');

const reformerSupineHighUp = profile('reformer', 'supine', 'none', 'none', 'high', 'up');
const reformerSupineDownUp = profile('reformer', 'supine', 'none', 'none', 'down', 'up');
const reformerSupineDown = profile('reformer', 'supine', 'none', 'none', 'down');
const reformerSeatedShortBoxDown = profile('reformer', 'seated', 'short-box', 'none', 'down');
const reformerProneLongBoxDown = profile('reformer', 'prone', 'long-box', 'none', 'down');
const reformerSeatedDown = profile('reformer', 'seated', 'none', 'none', 'down');
const reformerKneelingDown = profile('reformer', 'kneeling', 'none', 'none', 'down');
const reformerSideLyingDown = profile('reformer', 'side-lying', 'none', 'none', 'down');
const reformerProneShortBoxHigh = profile('reformer', 'prone', 'short-box', 'none', 'high');
const reformerProneLongBoxHigh = profile('reformer', 'prone', 'long-box', 'none', 'high');
const reformerSupineLongBoxDown = profile('reformer', 'supine', 'long-box', 'none', 'down');
const reformerQuadrupedHigh = profile('reformer', 'quadruped', 'none', 'none', 'high');
const reformerKneelingHigh = profile('reformer', 'kneeling', 'none', 'none', 'high');
const reformerSeatedHigh = profile('reformer', 'seated', 'none', 'none', 'high');
const reformerStandingHigh = profile('reformer', 'standing', 'none', 'none', 'high');
const reformerStandingDown = profile('reformer', 'standing', 'none', 'none', 'down');
const reformerProneHigh = profile('reformer', 'prone', 'none', 'none', 'high');

const tracks = {
  'world-barrel-barrel-ballet-stretch-front': barrelStanding,
  'world-barrel-barrel-ballet-stretch-side': barrelStanding,
  'world-barrel-barrel-ballet-stretch-back': barrelStanding,
  'world-barrel-barrel-standing-rolldown': barrelStanding,
  'world-barrel-barrel-chest-opener-kneeling': barrelKneeling,
  'world-barrel-barrel-glute-kickback': barrelStanding,
  'world-barrel-fusion-barre-barrel-attitude-pulse': barrelStanding,
  'world-barrel-fusion-athletic-barrel-bulgarian-squat': barrelStanding,
  'world-barrel-fusion-mobility-barrel-pigeon-release': barrelStanding,
  'world-barrel-barrel-layback-stretch': barrelSupine,
  'world-barrel-barrel-teaser': barrelSeated,
  'world-barrel-barrel-corkscrew': barrelSupine,
  'world-barrel-spine-corrector-shoulder-bridge': barrelSupine,
  'world-barrel-spine-corrector-side-situp': barrelSideLying,
  'world-barrel-spine-corrector-mermaid': barrelSeated,
  'world-barrel-arc-barrel-hundred': barrelSupine,
  'world-barrel-barrel-layout-extension': barrelSupine,
  'world-barrel-barrel-shortbox-flat-back': barrelSeated,
  'world-barrel-barrel-shortbox-twist': barrelSeated,
  'world-barrel-barrel-shortbox-around-world': barrelSeated,
  'world-barrel-barrel-prone-swan-prep': barrelProne,
  'world-barrel-barrel-prone-leg-beats': barrelProne,
  'world-barrel-barrel-side-leg-lift': barrelSideLying,
  'world-barrel-spine-corrector-chest-lift': barrelSupine,
  'world-barrel-spine-corrector-leg-circles': barrelSupine,
  'world-barrel-spine-corrector-scissors': barrelSupine,
  'world-barrel-spine-corrector-bicycle': barrelSupine,
  'world-barrel-spine-corrector-helicopter': barrelSupine,
  'world-barrel-spine-corrector-teaser': barrelSupine,
  'world-barrel-spine-corrector-swan': barrelProne,
  'world-barrel-spine-corrector-swimming': barrelProne,
  'world-barrel-arc-barrel-thoracic-extension': barrelSupine,
  'world-barrel-spine-corrector-grasshopper': barrelProne,
  'world-barrel-barrel-side-leg-circles': barrelSideLying,
  'world-barrel-barrel-swan-arms-overhead': barrelProne,

  'world-cadillac-rollback-standing-chest-expansion': cadillacStanding,
  'world-cadillac-pushthrough-cat-stretch': cadillacKneeling,
  'world-cadillac-pushthrough-mermaid': cadillacSeated,
  'world-cadillac-pushthrough-standing-squat': cadillacStanding,
  'world-cadillac-pushthrough-parakeet': cadillacSupine,
  'world-cadillac-pushthrough-swan-dive': cadillacProne,
  'world-cadillac-cadillac-standing-rolldown': cadillacStanding,
  'world-cadillac-fusion-barre-cadillac-plie-releve': cadillacStanding,
  'world-cadillac-fusion-barre-cadillac-arabesque-pulse': cadillacStanding,
  'world-cadillac-fusion-barre-cadillac-attitude-passe': cadillacStanding,
  'world-cadillac-fusion-athletic-cadillac-single-leg-hinge-row': cadillacStanding,
  'world-cadillac-fusion-mobility-cadillac-spinal-wave': cadillacStanding,
  'world-cadillac-rollback-single-arm-twist': cadillacSeated,
  'world-cadillac-rollback-chest-opener': cadillacSeated,
  'world-cadillac-rollback-supine-lat-press': cadillacSupine,
  'world-cadillac-pushthrough-seated-forward': cadillacSeated,
  'world-cadillac-pushthrough-supine-footwork': cadillacSupine,
  'world-cadillac-legsprings-frog': cadillacSupine,
  'world-cadillac-legsprings-circles': cadillacSupine,
  'world-cadillac-legsprings-walking': cadillacSupine,
  'world-cadillac-legsprings-scissors': cadillacSupine,
  'world-cadillac-legsprings-prone-hamstring-curl': cadillacProne,
  'world-cadillac-legsprings-side-circles': cadillacSideLying,
  'world-cadillac-legsprings-side-clam': cadillacSideLying,
  'world-cadillac-armsprings-supine-circles': cadillacSupine,
  'world-cadillac-armsprings-triceps-press': cadillacKneeling,
  'world-cadillac-armsprings-hug-a-tree': cadillacStanding,
  'world-cadillac-armsprings-kneeling-rowing': cadillacKneeling,
  'world-cadillac-armsprings-boxing': cadillacStanding,
  'world-cadillac-cadillac-prone-dart': cadillacProne,
  'world-cadillac-cadillac-quadruped-hip-extension': cadillacQuadruped,
  'world-cadillac-cadillac-kneeling-chest-expansion': cadillacKneeling,
  'world-cadillac-cadillac-armsprings-salute': cadillacSeated,
  'world-cadillac-cadillac-prone-legspring-glute-lift': cadillacProne,
  'specialty-cadillac-cadillac-leg-spring-helicopter-scissors': cadillacSupine,

  'world-chair-chair-backward-step-down': chairStanding,
  'world-chair-chair-side-lying-pedal-press': chairSideLying,
  'world-chair-chair-hamstring-stretch-1': chairStanding,
  'world-chair-chair-side-plank-pedal': chairSideLying,
  'world-chair-chair-tricep-sit': chairSeated,
  'world-chair-chair-seated-one-arm-press': chairSeated,
  'world-chair-chair-side-body-twist': chairSideLying,
  'world-chair-chair-single-leg-squat': chairStanding,
  'world-chair-chair-bear-hover-pedal': chairQuadruped,
  'world-chair-chair-swan-one-arm': chairProne,
  'world-chair-chair-kneeling-one-arm-press': chairKneeling,
  'world-chair-chair-one-arm-pushup': chairProne,
  'world-chair-chair-mountain-climber-handsfree': chairStanding,
  'world-chair-fusion-mobility-chair-spinal-wave': chairKneeling,
  'world-chair-chair-footwork-toes': chairSeated,
  'world-chair-chair-footwork-heels': chairSeated,
  'world-chair-chair-footwork-pilates-v': chairSeated,
  'world-chair-chair-single-leg-pump-seated': chairSeated,
  'world-chair-chair-achilles-stretch': chairSeated,
  'world-chair-chair-standing-pump-side': chairStanding,
  'world-chair-chair-kneeling-cat': chairKneeling,
  'world-chair-chair-supine-bridge-pedal': chairSupine,
  'world-chair-chair-scapular-isolations': chairProne,
  'world-chair-chair-prone-press-up': chairProne,
  'world-chair-chair-standing-pump-back': chairStanding,
  'specialty-chair-split-chair-reciprocal-seated-footwork': chairSeated,
  'specialty-chair-split-chair-prone-reciprocal-swimming': chairProne,
  'specialty-chair-split-chair-supine-bridge-alternating-heel-press': chairSupine,

  'world-mat-single-straight-leg-stretch': matSupine,
  'world-mat-swan-dive': matProne,
  'world-mat-teaser-three': matSupine,
  'world-mat-star-side-plank': matSideLying,
  'world-mat-shell-stretch': matKneeling,
  'world-mat-inverted-v-pike': matProne,
  'world-mat-side-plank-thread-needle': matSideLying,
  'world-mat-standing-curtsy-lunge': matStanding,
  'world-mat-seated-mermaid-rotation': matSeated,
  'world-mat-figure-four-piriformis-stretch': matSupine,
  'world-mat-circle-chest-press': matSeatedMagicCircle,
  'world-mat-circle-roll-up': matSupineMagicCircle,
  'world-mat-circle-teaser': matSupineMagicCircle,
  'world-mat-dumbbell-standing-row-hinge': matStandingDumbbell,
  'world-mat-fusion-mobility-thread-the-needle': matQuadruped,
  'world-mat-fusion-mobility-spinal-wave': matProne,
  'world-mat-criss-cross': matSupine,
  'world-mat-double-straight-leg-stretch': matSupine,
  'world-mat-shoulder-bridge-classic': matSupine,
  'world-mat-spine-twist-classic': matSeated,
  'world-mat-side-kick-bicycle': matSideLying,
  'world-mat-side-kick-ronde-de-jambe': matSideLying,
  'world-mat-side-kick-inner-thigh-lift': matSideLying,
  'world-mat-side-kick-beats': matSideLying,
  'world-mat-teaser-two': matSeated,
  'world-mat-breast-stroke': matProne,
  'world-mat-cat-cow-articulation': matQuadruped,
  'world-mat-dead-bug-core': matSupine,
  'world-mat-toe-taps': matSupine,
  'world-mat-oblique-chest-lift': matSupine,
  'world-mat-prone-dart': matProne,
  'world-mat-prone-heel-beats': matProne,
  'world-mat-bear-hover': matQuadruped,
  'world-mat-quadruped-donkey-kick': matQuadruped,
  'world-mat-quadruped-fire-hydrant': matQuadruped,
  'world-mat-standing-pilates-squat': matStanding,
  'world-mat-standing-pilates-v-calf-raise': matStanding,
  'world-mat-roller-angel-arms': matSupineFoamRoller,
  'world-mat-roller-marching': matSupineFoamRoller,
  'world-mat-roller-dead-bug': matSupineFoamRoller,
  'world-mat-fusion-mobility-scapular-pushup': matQuadruped,
  'world-mat-fusion-mobility-deep-squat-thoracic-reach': matStanding,
  'specialty-mat-classical-one-leg-circle-control': matSupine,
  'specialty-mat-classical-the-saw-spiral-reach': matSeated,
  'specialty-mat-home-prop-foamroller-vertical-spine-angel-toetap': matSupineFoamRoller,

  'world-reformer-jumpboard-side-lying-jump': reformerSideLyingDown,
  'world-reformer-shortbox-swan': reformerProneShortBoxHigh,
  'world-reformer-longbox-swan-dive': reformerProneLongBoxHigh,
  'world-reformer-longbox-overhead-press': reformerSupineLongBoxDown,
  'world-reformer-reformer-bear-crawl': reformerQuadrupedHigh,
  'world-reformer-reformer-wheelbarrow': reformerKneelingHigh,
  'world-reformer-reformer-knee-stretch-flat': reformerKneelingHigh,
  'world-reformer-reformer-stomach-massage-flat': reformerSeatedHigh,
  'world-reformer-reformer-standing-lunge': reformerStandingHigh,
  'world-reformer-reformer-reverse-lunge': reformerStandingDown,
  'world-reformer-reformer-skating': reformerStandingDown,
  'world-reformer-reformer-side-splits-heavy': reformerStandingDown,
  'world-reformer-reformer-eves-lunge-stretch': reformerStandingHigh,
  'world-reformer-longbox-grasshopper': reformerProneLongBoxDown,
  'world-reformer-longbox-rocking': reformerProneLongBoxDown,
  'world-reformer-fusion-mobility-reformer-scapular-pushup': reformerProneHigh,
  'world-reformer-footwork-toes-parallel': reformerSupineHighUp,
  'world-reformer-footwork-arches': reformerSupineHighUp,
  'world-reformer-footwork-heels': reformerSupineHighUp,
  'world-reformer-footwork-pilates-v': reformerSupineHighUp,
  'world-reformer-footwork-second-wide': reformerSupineHighUp,
  'world-reformer-footwork-single-leg': reformerSupineHighUp,
  'world-reformer-footwork-running-prancing': reformerSupineHighUp,
  'world-reformer-jumpboard-parallel-jump': reformerSupineDownUp,
  'world-reformer-jumpboard-pilates-v': reformerSupineDownUp,
  'world-reformer-jumpboard-single-leg-hop': reformerSupineDownUp,
  'world-reformer-jumpboard-wide-frog': reformerSupineDownUp,
  'world-reformer-reformer-hundred-classic': reformerSupineDownUp,
  'world-reformer-reformer-tictoc': reformerSupineDown,
  'world-reformer-shortbox-flat-back': reformerSeatedShortBoxDown,
  'world-reformer-shortbox-side-to-side': reformerSeatedShortBoxDown,
  'world-reformer-shortbox-twist-reach': reformerSeatedShortBoxDown,
  'world-reformer-shortbox-around-the-world': reformerSeatedShortBoxDown,
  'world-reformer-longbox-swimming': reformerProneLongBoxDown,
  'world-reformer-longbox-double-leg-kick': reformerProneLongBoxDown,
  'world-reformer-supine-triceps-press': reformerSupineDownUp,
  'world-reformer-supine-arm-circles': reformerSupineDownUp,
  'world-reformer-seated-biceps-curl-tower': reformerSeatedDown,
  'world-reformer-seated-midback-row': reformerSeatedDown,
  'world-reformer-seated-offering': reformerSeatedDown,
  'world-reformer-seated-hug-a-tree': reformerSeatedDown,
  'world-reformer-seated-salute': reformerSeatedDown,
  'world-reformer-kneeling-chest-expansion': reformerKneelingDown,
  'world-reformer-kneeling-reverse-chest-expansion': reformerKneelingDown,
  'world-reformer-reformer-straps-leg-lowers': reformerSupineDown,
  'world-reformer-reformer-straps-peter-pan': reformerSupineDown,
  'world-reformer-reformer-straps-scissors-beats': reformerSupineDown,
  'world-reformer-reformer-kneeling-hug-a-tree': reformerKneelingDown,
  'world-reformer-reformer-kneeling-salute': reformerKneelingDown,
  'world-reformer-reformer-supine-lat-pulldown': reformerSupineDownUp,
  'world-reformer-reformer-shortbox-teaser': reformerSeatedShortBoxDown,
} as const;

export type AtelierMotionTrackId = keyof typeof tracks;
export const ATELIER_MOTION_TRACK_IDS: readonly AtelierMotionTrackId[] = Object.freeze(
  Object.keys(tracks) as AtelierMotionTrackId[],
);

/** Test the resolved source rig, including catalog variations that explicitly
 * reuse its continuous kinematics. Never use a saved exercise ID as a rig ID. */
export function isAtelierMotionTrackId(rigId: string): rigId is AtelierMotionTrackId {
  return Object.hasOwn(tracks, rigId);
}

export function hasAtelierMotionTrack(
  exercise: MotionIdentity,
): exercise is MotionIdentity & { id: AtelierMotionTrackId } {
  if (!isAtelierMotionTrackId(exercise.id)) return false;
  const setup = tracks[exercise.id];
  const { props } = exercise;
  return (
    setup.apparatus === exercise.apparatus &&
    setup.bodyPosition === exercise.bodyPosition &&
    (exercise.box === undefined || setup.box === exercise.box) &&
    (exercise.footbar === undefined || setup.footbar === exercise.footbar) &&
    (exercise.headrest === undefined || setup.headrest === exercise.headrest) &&
    (props === undefined ||
      (props.length === 0 ? setup.prop === 'none' : props.length === 1 && setup.prop === props[0]))
  );
}

export const SINGLE_LEG_TRACKS = [
  'world-reformer-footwork-toes-parallel',
  'world-reformer-footwork-arches',
  'world-reformer-footwork-heels',
  'world-reformer-footwork-pilates-v',
  'world-reformer-footwork-second-wide',
  'world-chair-chair-footwork-toes',
  'world-chair-chair-footwork-heels',
  'world-chair-chair-footwork-pilates-v',
  'world-chair-chair-achilles-stretch',
] as const satisfies readonly AtelierMotionTrackId[];

type SingleLegId = (typeof SINGLE_LEG_TRACKS)[number];
const singleLegIds: ReadonlySet<string> = new Set(SINGLE_LEG_TRACKS);
const isSingleLeg = (id: AtelierMotionTrackId): id is SingleLegId => singleLegIds.has(id);

// A specialty entry's parentArchetypeId is a broad coaching family. Its
// numbered pedal or prop contacts belong to the specialty entry itself.
const specialtyParents = new Map<string, AtelierMotionTrackId>();
for (const id of ATELIER_MOTION_TRACK_IDS) {
  if (!id.startsWith('specialty-')) continue;
  specialtyParents.set(id + '--gentle-prep', id);
  specialtyParents.set(id + '--eccentric-hold', id);
  if (
    id === 'specialty-chair-split-chair-prone-reciprocal-swimming' ||
    id === 'specialty-mat-home-prop-foamroller-vertical-spine-angel-toetap'
  ) {
    specialtyParents.set(id + '--micro-pulse', id);
  }
}

type VariantIdentity = MotionIdentity &
  Partial<Pick<WorldPilatesExercise, 'tier' | 'variationKind' | 'parentArchetypeId'>>;

const variationTokens: Partial<Record<WorldPilatesExercise['variationKind'], string>> = {
  'tempo-pulse': 'pulse',
  'isometric-hold': 'hold',
  'spring-light-control': 'light-spring',
  'regression-supported': 'prep',
  'single-leg': 'single-leg',
  'prop-foam-roller': 'roller',
  'prop-magic-circle': 'circle',
};

export type AtelierMotionVariation =
  | { readonly parentId: AtelierMotionTrackId; readonly adaptation: 'timing' }
  | { readonly parentId: SingleLegId; readonly adaptation: 'single-leg' }
  | { readonly parentId: 'world-barrel-barrel-layout-extension'; readonly adaptation: 'circle' }
  | {
      readonly parentId: 'world-mat-toe-taps' | 'world-mat-breast-stroke';
      readonly adaptation: 'roller';
    };

/** For atlas entries pass the catalog exercise. Saved classes may supply the
 * original catalog record separately if variation metadata was not persisted. */
export function getAtelierMotionVariation(
  exercise: VariantIdentity,
  catalog: VariantIdentity = exercise,
): AtelierMotionVariation | undefined {
  if (catalog.id !== exercise.id || (exercise.tier && exercise.tier !== 'variation')) return;
  const specialty = specialtyParents.get(exercise.id);
  if (specialty && hasAtelierMotionTrack({ ...exercise, id: specialty })) {
    return { parentId: specialty, adaptation: 'timing' };
  }
  const { parentArchetypeId: id, variationKind } = catalog;
  if (catalog.tier !== 'variation' || !id || !variationKind) return;
  const token = variationTokens[variationKind];
  if (!token || exercise.id !== id + '--var-' + token) return;
  if (exercise.parentArchetypeId && exercise.parentArchetypeId !== id) return;
  if (
    variationKind === 'prop-magic-circle' &&
    id === 'world-barrel-barrel-layout-extension' &&
    exercise.props?.length === 1 &&
    exercise.props[0] === 'magic-circle' &&
    hasAtelierMotionTrack({ ...exercise, id, props: ['none'] })
  ) {
    return { parentId: id, adaptation: 'circle' };
  }
  if (
    variationKind === 'prop-foam-roller' &&
    (id === 'world-mat-toe-taps' || id === 'world-mat-breast-stroke') &&
    exercise.props?.length === 1 &&
    exercise.props[0] === 'foam-roller' &&
    hasAtelierMotionTrack({ ...exercise, id, props: ['none'] })
  ) {
    return { parentId: id, adaptation: 'roller' };
  }
  const parent = { ...exercise, id };
  if (!hasAtelierMotionTrack(parent)) return;
  if (variationKind === 'single-leg' && isSingleLeg(parent.id)) {
    return { parentId: parent.id, adaptation: 'single-leg' };
  }
  if (
    variationKind === 'tempo-pulse' ||
    variationKind === 'isometric-hold' ||
    variationKind === 'spring-light-control' ||
    variationKind === 'regression-supported'
  ) {
    return { parentId: parent.id, adaptation: 'timing' };
  }
}
