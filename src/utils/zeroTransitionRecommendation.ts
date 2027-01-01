import { APPARATUS_LABELS, POSITION_LABELS } from '../data/pilatesCatalog';
import type { ApparatusType, ClassBlockCategory, PilatesExercise } from '../types/pilates';
import { recordedSpringToken } from './atelierSchematic3dOverlay';
import { getStudioTrackAdapters, type ZeroTransitionRecommendation } from './studioTrackSlots';

const NEXT_BLOCK_FLOW: Readonly<Record<ClassBlockCategory, readonly ClassBlockCategory[]>> = {
  warmup: ['footwork', 'bridging', 'core'],
  footwork: ['bridging', 'core', 'feet-in-straps'],
  bridging: ['core', 'feet-in-straps', 'lower-body'],
  core: ['upper-body', 'lower-body', 'plank'],
  'upper-body': ['lower-body', 'extension', 'core'],
  'lower-body': ['plank', 'extension', 'feet-in-straps'],
  plank: ['extension', 'feet-in-straps', 'cooldown'],
  extension: ['feet-in-straps', 'cooldown', 'core'],
  'feet-in-straps': ['cooldown', 'bridging', 'core'],
  cooldown: ['cooldown', 'warmup'],
};

export function recommendZeroTransitionNext(
  lastExercise: PilatesExercise | undefined,
  pool: readonly PilatesExercise[],
  existingIds: ReadonlySet<string>,
  targetApparatus: ApparatusType | 'mixed' = 'mixed',
): readonly ZeroTransitionRecommendation[] {
  const candidates = pool.filter((move) =>
    !existingIds.has(move.id) &&
    (targetApparatus === 'mixed' || move.apparatus === targetApparatus) &&
    (!lastExercise || move.apparatus === lastExercise.apparatus),
  );
  if (candidates.length === 0) return [];

  if (!lastExercise) {
    const sorted = [...candidates].sort((a, b) => {
      const aWarm = a.blockCategory === 'warmup' || a.blockCategory === 'footwork' ? 1 : 0;
      const bWarm = b.blockCategory === 'warmup' || b.blockCategory === 'footwork' ? 1 : 0;
      return bWarm - aWarm || Number(a.level) - Number(b.level);
    });
    return sorted.slice(0, 3).map((exercise) => ({
      exercise,
      reasonKo: `${APPARATUS_LABELS[exercise.apparatus].short} · ${POSITION_LABELS[exercise.bodyPosition].ko}`,
      keepsPosition: false,
      keepsSpring: false,
    }));
  }

  const nextCategories = NEXT_BLOCK_FLOW[lastExercise.blockCategory] ?? [];
  const lastSpring = lastExercise.apparatus === 'reformer'
    ? recordedSpringToken(lastExercise.springs)
    : undefined;
  const ranked = getStudioTrackAdapters().recommendZeroTransitionNext?.(lastExercise, candidates, existingIds);
  const priority = new Map(ranked?.slice(0, 3).map(({ exercise }, i) => [exercise.id, 3 - i]));

  const scored = candidates.map((ex) => {
    let score = (priority.get(ex.id) ?? 0) * 200;
    const keepsPosition = ex.bodyPosition === lastExercise.bodyPosition;
    const keepsSpring = Boolean(lastSpring && lastSpring === recordedSpringToken(ex.springs));
    const keepsBox = ex.box === lastExercise.box;
    const keepsFootbar = ex.footbar === lastExercise.footbar;

    if (keepsPosition) score += 38;
    if (keepsSpring) score += 32;
    if (keepsBox) score += 14;
    if (keepsFootbar) score += 8;
    if (nextCategories.includes(ex.blockCategory)) score += 16;
    if (ex.blockCategory === lastExercise.blockCategory) score += 6;

    const posKo = POSITION_LABELS[ex.bodyPosition]?.ko ?? ex.bodyPosition;
    const reasonKo = keepsPosition ? `${posKo} 유지` : `${posKo}로 이동`;

    return { exercise: ex, score, reasonKo, keepsPosition, keepsSpring };
  });

  scored.sort((a, b) => b.score - a.score || Number(a.exercise.level) - Number(b.exercise.level));
  return scored.slice(0, 3).map(({ exercise, reasonKo, keepsPosition, keepsSpring }) => ({
    exercise,
    reasonKo,
    keepsPosition,
    keepsSpring,
  }));
}
