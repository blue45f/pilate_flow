import { directionKeys } from './composition';
import { classToolLimits } from '../../store/applyClassTool';
import type { PilatesStudioState } from '../../store/usePilatesStore';
import type { AutoGenerateCriteria, PilatesExercise, SequenceStep } from '../../types/pilates';
import { isAutomaticMovement } from '../../utils/exerciseAuthoring';
import { recommendZeroTransitionNext } from '../../utils/zeroTransitionRecommendation';
import {
  exerciseMatchesCriteria,
  getMovementKey,
  getSequenceDurations,
  getStepTiming,
  isRestStep,
} from '../../utils/sequenceEngine';
import {
  isHighRpeExtensionOrInversionStep,
  isPreparationMovement,
} from '../../utils/sequenceFlowAnalytics';
import { planAddedStep, resolveSequenceInsertion } from '../../utils/sequenceInsertion';
import { getSequenceStepClassSection } from '../../utils/sequenceMotionBinding';
import { getStudioTrackAdapters } from '../../utils/studioTrackSlots';

export type LessonCatalog = ReadonlyMap<string, PilatesExercise>;

export interface LessonSuggestion {
  moves: readonly PilatesExercise[];
  steps: SequenceStep[];
  addedSec: number;
  totalSec: number;
}

export function lessonInsertion(
  state: PilatesStudioState,
  current: AutoGenerateCriteria,
  catalog: LessonCatalog,
) {
  const { availableEquipment, availableProps, maxLevel } = classToolLimits(state, current);
  const criteria = {
    ...current,
    availableEquipment,
    preferredProps: availableProps,
    level: maxLevel,
  };
  const { activeSteps } = state;
  let index = activeSteps.length;
  while (
    index > 0 &&
    getSequenceStepClassSection(activeSteps[index - 1], activeSteps) === 'cooldown'
  )
    index--;
  const anchor = activeSteps[index - 1];
  const placement = resolveSequenceInsertion(
    activeSteps,
    anchor ? { kind: 'step', stepId: anchor.stepId } : { kind: 'start' },
  );
  const local = new Map(state.exercises.map((move) => [move.id, move]));
  const lookup = (id: string) => local.get(id) ?? catalog.get(id);
  const used = new Set<string>();
  const ids = new Set<string>();
  const missing = new Set(directionKeys);
  let previous: PilatesExercise | undefined;
  let prepared = false;
  let hasMain = false;
  activeSteps.forEach((step, i) => {
    if (isRestStep(step)) return;
    ids.add(step.exerciseId);
    const move = lookup(step.exerciseId);
    if (!move) return;
    used.add(getMovementKey(move));
    for (const key of missing) {
      if (move.spinalPlanes.includes(key)) missing.delete(key);
    }
    if (i >= index) return;
    previous = move;
    if (getSequenceStepClassSection(step, activeSteps) === 'main') hasMain = true;
    if (
      isPreparationMovement(step, move) &&
      getStepTiming(step).movementSec > 0 &&
      isAutomaticMovement(move)
    )
      prepared = true;
  });
  const beforeSec = getSequenceDurations(activeSteps).totalSec;
  const allowed = (move: PilatesExercise) =>
    lookup(move.id) === move &&
    !ids.has(move.id) &&
    !used.has(getMovementKey(move)) &&
    move.blockCategory !== 'cooldown' &&
    !(hasMain && move.blockCategory === 'warmup') &&
    exerciseMatchesCriteria(move, criteria) &&
    Number.isFinite(move.defaultDurationMin) &&
    move.defaultDurationMin > 0 &&
    isAutomaticMovement(move);
  function preview(moves: readonly PilatesExercise[]): LessonSuggestion | undefined {
    if (!placement.success || !moves.length) return;
    const distinct = new Set<string>();
    const steps: SequenceStep[] = [];
    let warm = prepared;
    for (const [offset, move] of moves.entries()) {
      const key = getMovementKey(move);
      if (!allowed(move) || distinct.has(key)) return;
      distinct.add(key);
      const step = planAddedStep(
        move,
        offset ? moves[offset - 1] : previous,
        index + offset,
        criteria.defaultLayer,
        `preview-${offset}`,
      );
      if (!warm && isHighRpeExtensionOrInversionStep(step, move)) return;
      if (isPreparationMovement(step, move)) warm = true;
      steps.push(step);
    }
    const addedSec = getSequenceDurations(steps).totalSec;
    return { moves, steps, addedSec, totalSec: beforeSec + addedSec };
  }
  return { index, previous, placement, ids, criteria, preview, missing, hasMain };
}

type LessonInsertion = ReturnType<typeof lessonInsertion>;
type RankedMoves = ReturnType<typeof recommendZeroTransitionNext>;

function eligiblePool(catalog: LessonCatalog, preview: LessonInsertion['preview']) {
  const pool: PilatesExercise[] = [];
  const families = new Set<string>();
  for (const move of catalog.values()) {
    const key = getMovementKey(move);
    if (families.has(key) || !preview([move])) continue;
    families.add(key);
    pool.push(move);
  }
  return pool;
}

function rankLessonMoves(
  insertion: LessonInsertion,
  pool: PilatesExercise[],
  criteria: AutoGenerateCriteria,
) {
  const { previous, ids, missing, hasMain } = insertion;
  const ranked = [...recommendZeroTransitionNext(previous, pool, ids, criteria.apparatus)];
  if (!hasMain || !missing.size) return ranked;
  const addsDirection = pool.filter((move) =>
    [...missing].some((key) => move.spinalPlanes.includes(key)),
  );
  const [alternative] = recommendZeroTransitionNext(
    previous,
    addsDirection,
    ids,
    criteria.apparatus,
  );
  if (alternative && !ranked.some((item) => item.exercise.id === alternative.exercise.id)) {
    ranked.splice(2, 1, alternative);
  }
  return ranked;
}

function groupSuggestions(
  insertion: LessonInsertion,
  pool: PilatesExercise[],
  apparatus: AutoGenerateCriteria['apparatus'],
  ranked: RankedMoves,
) {
  const { preview } = insertion;
  const groups: LessonSuggestion[] = [];
  const curated = getStudioTrackAdapters().getGoldenCombos?.(apparatus, pool) ?? [];
  for (const group of curated) {
    if (
      group.exercises.length < 2 ||
      group.exercises.some((move) => apparatus !== 'mixed' && move.apparatus !== apparatus)
    )
      continue;
    const suggestion = preview(group.exercises);
    if (suggestion) groups.push(suggestion);
    if (groups.length === 2) break;
  }
  return groups.length ? groups : fallbackPositionPair(preview, pool, ranked);
}

// When no complete lesson excerpt fits, offer a clearly identified pair in the same position.
function fallbackPositionPair(
  preview: LessonInsertion['preview'],
  pool: PilatesExercise[],
  ranked: RankedMoves,
): LessonSuggestion[] {
  for (const { exercise: first } of ranked) {
    const next = pool.find(
      (move) =>
        move.apparatus === first.apparatus &&
        move.bodyPosition === first.bodyPosition &&
        move.blockCategory !== 'warmup' &&
        move.id !== first.id,
    );
    if (!next) continue;
    const pair = preview([first, next]);
    return pair ? [pair] : [];
  }
  return [];
}

/** Candidate order is advisory. Every displayed row is timed with the same rules as insertion. */
export function lessonSuggestions(
  state: PilatesStudioState,
  criteria: AutoGenerateCriteria,
  catalog: LessonCatalog,
) {
  const insertion = lessonInsertion(state, criteria, catalog);
  const singles: LessonSuggestion[] = [];
  if (!insertion.placement.success)
    return { ...insertion, singles, groups: [] as LessonSuggestion[] };
  const pool = eligiblePool(catalog, insertion.preview);
  const ranked = rankLessonMoves(insertion, pool, criteria);
  for (const { exercise } of ranked) {
    const suggestion = insertion.preview([exercise]);
    if (suggestion) singles.push(suggestion);
  }
  const apparatus = insertion.previous?.apparatus ?? criteria.apparatus;
  return { ...insertion, singles, groups: groupSuggestions(insertion, pool, apparatus, ranked) };
}
