import {
  createSequenceSnapshot,
  getActiveSequencePlanningCriteria,
  usePilatesStore,
  type PilatesStudioState,
} from '../store/usePilatesStore';
import type { BoxState, PilatesExercise, SequenceStep, SpinalPlane } from '../types/pilates';
import { isExerciseAuthoringEligible } from './exerciseAuthoring';
import {
  exerciseMatchesCriteria,
  getMovementKey,
  getSequenceDurations,
  isRestStep,
} from './sequenceEngine';

export interface SequenceGapFillPlan {
  candidates: PilatesExercise[];
  addedSec: number;
  remainingSec: number;
}

export interface SequenceGapFillHarmonySummary {
  readonly coveredMissingPlanesKo: readonly string[];
  readonly preservesTrailingSpring: boolean;
  readonly trailingSpringLabel: string | null;
  readonly unilateralCount: number;
  readonly harmonyBadgesKo: readonly string[];
}

const ACTIVE_SPINAL_PLANES: ReadonlyArray<{ readonly plane: SpinalPlane; readonly labelKo: string }> = [
  { plane: 'flexion', labelKo: '굴곡' },
  { plane: 'extension', labelKo: '신전' },
  { plane: 'lateral', labelKo: '측굴' },
  { plane: 'rotation', labelKo: '회전' },
];

interface TrailingSetupContext {
  readonly missingPlanes: ReadonlySet<SpinalPlane>;
  readonly trailingSpring: string | null;
  readonly trailingBox: BoxState | null;
  readonly trailingBodyPosition: PilatesExercise['bodyPosition'] | null;
}

function buildTrailingSetupContext(state: PilatesStudioState): TrailingSetupContext {
  const byId = new Map(state.exercises.map((ex) => [ex.id, ex]));
  const coveredPlanes = new Set<SpinalPlane>();
  let trailingSpring: string | null = null;
  let trailingBox: BoxState | null = null;
  let trailingBodyPosition: PilatesExercise['bodyPosition'] | null = null;

  for (const step of state.activeSteps) {
    if (isRestStep(step)) continue;
    const ex = byId.get(step.exerciseId);
    if (!ex) continue;
    for (const plane of ex.spinalPlanes) {
      coveredPlanes.add(plane);
    }
    const spring = (step.customSpringOverride ?? ex.springs ?? '').trim();
    trailingSpring = spring || null;
    trailingBox = step.boxOverride ?? ex.box;
    trailingBodyPosition = ex.bodyPosition;
  }

  const missingPlanes = new Set<SpinalPlane>(
    ACTIVE_SPINAL_PLANES.filter((item) => !coveredPlanes.has(item.plane)).map((item) => item.plane),
  );

  return {
    missingPlanes,
    trailingSpring,
    trailingBox,
    trailingBodyPosition,
  };
}

function normalizeSpringKey(raw: string | undefined | null): string {
  return (raw ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
}

function scoreCandidateFromContext(
  exercise: PilatesExercise,
  ctx: TrailingSetupContext,
): number {
  let score = 0;
  for (const plane of exercise.spinalPlanes) {
    if (ctx.missingPlanes.has(plane)) {
      score += 24;
    }
  }
  const candSpring = normalizeSpringKey(exercise.springs);
  const prevSpring = normalizeSpringKey(ctx.trailingSpring);
  if (prevSpring && candSpring && prevSpring === candSpring) {
    score += 14;
  }
  if (ctx.trailingBox !== null && exercise.box === ctx.trailingBox) {
    score += 10;
  }
  if (ctx.trailingBodyPosition !== null && exercise.bodyPosition === ctx.trailingBodyPosition) {
    score += 4;
  }
  return score;
}

function scorePlanHarmony(
  picks: readonly PilatesExercise[],
  ctx: TrailingSetupContext,
): number {
  if (picks.length === 0) return 0;
  const first = picks[0]!;
  let score = scoreCandidateFromContext(first, ctx);

  if (picks.length > 1) {
    const firstPlanes = new Set(first.spinalPlanes);
    const second = picks[1]!;
    for (const plane of second.spinalPlanes) {
      if (ctx.missingPlanes.has(plane) && !firstPlanes.has(plane)) {
        score += 24;
      }
    }
    const firstSpring = normalizeSpringKey(first.springs);
    const secondSpring = normalizeSpringKey(second.springs);
    if (firstSpring && secondSpring && firstSpring === secondSpring) {
      score += 10;
    }
    if (first.box === second.box) {
      score += 6;
    }
    if (first.bodyPosition === second.bodyPosition) {
      score += 3;
    }
  }

  return score;
}

export function planSequenceGapFill(state: PilatesStudioState): SequenceGapFillPlan {
  const budget =
    Math.round(state.activeTargetMinutes * 60) - getSequenceDurations(state.activeSteps).totalSec;
  const empty: SequenceGapFillPlan = {
    candidates: [],
    addedSec: 0,
    remainingSec: Math.max(0, budget),
  };
  const slots = 1000 - state.activeSteps.length;
  if (!state.activeSteps.length || budget <= 0 || slots <= 0) return empty;

  const criteria = getActiveSequencePlanningCriteria(state);
  criteria.availableEquipment = criteria.availableEquipment?.filter((id) =>
    state.ownedEquipment.includes(id),
  );
  const usedIds = new Set(state.activeSteps.map((step) => step.exerciseId));
  const usedMovements = new Set(
    state.exercises.filter((ex) => usedIds.has(ex.id)).map(getMovementKey),
  );
  const setupCtx = buildTrailingSetupContext(state);

  interface ScoredCandidate {
    readonly exercise: PilatesExercise;
    readonly seconds: number;
    readonly key: string;
    readonly singleHarmony: number;
    readonly catalogIndex: number;
  }

  // Keep the highest-harmony representative per (duration, movementFamily), then retain
  // up to 4 distinct movement families per duration in catalog order for fast pair search.
  const bestByDurationAndFamily = new Map<string, ScoredCandidate>();
  state.exercises.forEach((exercise, catalogIndex) => {
    const seconds = Math.round(exercise.defaultDurationMin * 60);
    if (seconds < 1 || seconds > budget) return;
    if (!isExerciseAuthoringEligible(exercise) || !exerciseMatchesCriteria(exercise, criteria)) {
      return;
    }
    const key = getMovementKey(exercise);
    if (usedMovements.has(key)) return;
    const singleHarmony = scoreCandidateFromContext(exercise, setupCtx);
    const mapKey = `${seconds}::${key}`;
    const existing = bestByDurationAndFamily.get(mapKey);
    if (!existing || singleHarmony > existing.singleHarmony) {
      bestByDurationAndFamily.set(mapKey, {
        exercise,
        seconds,
        key,
        singleHarmony,
        catalogIndex,
      });
    }
  });

  const groupedByDuration = new Map<number, ScoredCandidate[]>();
  for (const cand of bestByDurationAndFamily.values()) {
    const list = groupedByDuration.get(cand.seconds);
    if (list) list.push(cand);
    else groupedByDuration.set(cand.seconds, [cand]);
  }

  const candidates: ScoredCandidate[] = [];
  for (const list of groupedByDuration.values()) {
    list.sort(
      (a, b) => b.singleHarmony - a.singleHarmony || a.catalogIndex - b.catalogIndex,
    );
    candidates.push(...list.slice(0, 4));
  }
  candidates.sort((a, b) => a.catalogIndex - b.catalogIndex);

  let best: SequenceGapFillPlan = empty;
  let bestHarmony = -1;

  // Priority 1: closest total duration (`addedSec`).
  // Priority 2: single movement wins over a pair of equal total duration.
  // Priority 3: higher biomechanical spinal-plane + setup-continuity harmony score.
  // Priority 4: catalog order tie-breaker.
  for (const candidate of candidates) {
    const harmony = scorePlanHarmony([candidate.exercise], setupCtx);
    if (
      candidate.seconds > best.addedSec ||
      (candidate.seconds === best.addedSec &&
        best.candidates.length === 1 &&
        harmony > bestHarmony)
    ) {
      best = {
        candidates: [candidate.exercise],
        addedSec: candidate.seconds,
        remainingSec: budget - candidate.seconds,
      };
      bestHarmony = harmony;
    }
  }
  if (slots === 1) return best;

  for (const [index, first] of candidates.entries()) {
    for (let secondIndex = index + 1; secondIndex < candidates.length; secondIndex++) {
      const second = candidates[secondIndex]!;
      const seconds = first.seconds + second.seconds;
      if (first.key === second.key || seconds > budget) continue;
      if (seconds < best.addedSec) continue;
      if (seconds === best.addedSec && best.candidates.length === 1) continue;
      const harmony = scorePlanHarmony([first.exercise, second.exercise], setupCtx);
      if (seconds > best.addedSec || harmony > bestHarmony) {
        best = {
          candidates: [first.exercise, second.exercise],
          addedSec: seconds,
          remainingSec: budget - seconds,
        };
        bestHarmony = harmony;
      }
    }
  }
  return best;
}

export function summarizeGapFillHarmony(
  state: PilatesStudioState,
  plan: SequenceGapFillPlan,
): SequenceGapFillHarmonySummary {
  if (!plan.candidates.length) {
    return {
      coveredMissingPlanesKo: [],
      preservesTrailingSpring: false,
      trailingSpringLabel: null,
      unilateralCount: 0,
      harmonyBadgesKo: [],
    };
  }
  const setupCtx = buildTrailingSetupContext(state);
  const newlyCovered = new Set<SpinalPlane>();
  for (const ex of plan.candidates) {
    for (const plane of ex.spinalPlanes) {
      if (setupCtx.missingPlanes.has(plane)) {
        newlyCovered.add(plane);
      }
    }
  }
  const coveredMissingPlanesKo = ACTIVE_SPINAL_PLANES.filter((item) =>
    newlyCovered.has(item.plane),
  ).map((item) => item.labelKo);

  const first = plan.candidates[0]!;
  const trailingSpringNorm = normalizeSpringKey(setupCtx.trailingSpring);
  const firstSpringNorm = normalizeSpringKey(first.springs);
  const preservesTrailingSpring = Boolean(
    trailingSpringNorm &&
      firstSpringNorm &&
      trailingSpringNorm !== 'BODYWEIGHT' &&
      trailingSpringNorm === firstSpringNorm,
  );
  const unilateralCount = plan.candidates.filter((ex) => ex.isUnilateral).length;

  const harmonyBadgesKo: string[] = [];
  if (coveredMissingPlanesKo.length > 0) {
    harmonyBadgesKo.push(`미포함 ${coveredMissingPlanesKo.join('·')} 방향 보강`);
  }
  if (preservesTrailingSpring && setupCtx.trailingSpring) {
    harmonyBadgesKo.push(`직전 스프링(${setupCtx.trailingSpring}) 유지`);
  } else if (setupCtx.trailingBox !== null && first.box === setupCtx.trailingBox && first.box !== 'none') {
    harmonyBadgesKo.push('박스 세팅 연속 유지');
  }
  if (unilateralCount > 0) {
    harmonyBadgesKo.push(`양측 수행 ${unilateralCount}동작 포함`);
  }

  return {
    coveredMissingPlanesKo,
    preservesTrailingSpring,
    trailingSpringLabel: setupCtx.trailingSpring,
    unilateralCount,
    harmonyBadgesKo,
  };
}

export function applySequenceGapFill(
  expected: PilatesStudioState,
  plan: SequenceGapFillPlan,
): string {
  if (usePilatesStore.getState() !== expected || !plan.candidates.length) {
    return '수업 구성이 바뀌었습니다. 현재 남은 시간의 추천을 다시 확인해 주세요.';
  }
  const layer = getActiveSequencePlanningCriteria(expected).defaultLayer;
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const steps: SequenceStep[] = plan.candidates.map((exercise, index) => ({
    stepId: `gap-fill-${stamp}-${index}`,
    order: expected.activeSteps.length + index + 1,
    exerciseId: exercise.id,
    blockCategory: exercise.blockCategory,
    durationMin: exercise.defaultDurationMin,
    selectedLayer: layer,
  }));
  const message = `추천 동작 ${steps.length}개를 수업표 끝에 추가했어요. 되돌리기로 복구할 수 있습니다.`;
  usePilatesStore.setState({
    activeSteps: [...expected.activeSteps, ...steps],
    undoStack: [...expected.undoStack.slice(-19), createSequenceSnapshot(expected)],
    redoStack: [],
    generationError: null,
    saveFeedback: message,
  });
  return message;
}
