import { getExerciseEquipment } from '../../data/equipmentCatalog';
import type {
  AutoGenerateCriteria, ClassHistoryLog, PilatesExercise, SequenceStep, SpinalPlane,
} from '../../types/pilates';
import { isAutomaticMovement } from '../../utils/exerciseAuthoring';
import {
  applyTransitionAllowances, exerciseMatchesCriteria, fitSequenceDuration,
  generateOptimal50MinSequence, getMovementKey, getRecentlyTaughtExerciseIds, isRestStep,
} from '../../utils/sequenceEngine';
import {
  isHighRpeExtensionOrInversionStep, isPreparationMovement,
} from '../../utils/sequenceFlowAnalytics';
import { buildSafeTransitionOptimization } from '../../utils/transitionSummary';

export const classThemes = {
  'full-body': '전신 균형',
  'core-sculpt': '복부와 허리',
  'glute-lower': '골반과 다리',
  'posture-upper': '등과 어깨',
  'mobility-rehab': '몸통 돌리기와 옆으로 굽히기',
} satisfies Record<AutoGenerateCriteria['focusPreset'], string>;

export type ClassTheme = keyof typeof classThemes;
export interface ClassIdea {
  theme: ClassTheme;
  take: number;
  /** A movement fixed by the instructor when trying another sequence. */
  keepId?: string;
}

const planes: SpinalPlane[] = ['flexion', 'extension', 'lateral', 'rotation'];
const opening = (e: PilatesExercise) => e.blockCategory === 'warmup' || e.blockCategory === 'footwork';
const closing = (e: PilatesExercise) => e.blockCategory === 'cooldown';
const phase = (e: PilatesExercise) => opening(e) ? 'open' : closing(e) ? 'close' : 'body';

function themed(e: PilatesExercise, theme: ClassTheme) {
  switch (theme) {
    case 'core-sculpt': return e.blockCategory === 'core' || e.blockCategory === 'plank';
    case 'glute-lower': return e.blockCategory === 'lower-body' || e.blockCategory === 'bridging';
    case 'posture-upper': return e.blockCategory === 'upper-body' || e.blockCategory === 'extension';
    case 'mobility-rehab': return e.spinalPlanes.some((p) => p === 'lateral' || p === 'rotation');
    case 'full-body': return false;
  }
}

function buildStep(ex: PilatesExercise, index: number, layer: SequenceStep['selectedLayer']): SequenceStep {
  return {
    stepId: `flow-${index + 1}-${ex.id}`, exerciseId: ex.id, order: index + 1,
    blockCategory: ex.blockCategory, selectedLayer: layer, explanationSec: 20,
    durationMin: ex.defaultDurationMin,
  };
}

function hasOpeningBeforeChallenge(moves: PilatesExercise[], layer: SequenceStep['selectedLayer']) {
  for (const move of moves) {
    const step = buildStep(move, 0, layer);
    if (isPreparationMovement(step, move)) return true;
    if (isHighRpeExtensionOrInversionStep(step, move)) return false;
  }
  return true;
}

/**
 * 늦게 등장하는 기구별 준비 동작은 앞뒤 동작이 서로 건너가지 못하는 경계다.
 * 경계 자체를 두 구간에 포함하면 진입·이탈 세팅도 기존 최적화 비용에 반영된다.
 */
function optimizeWithinOpeningBoundaries(steps: SequenceStep[], exercises: ReadonlyMap<string, PilatesExercise>) {
  const boundaries: number[] = [];
  let sawNonOpening = false;
  for (const [index, step] of steps.entries()) {
    if (isRestStep(step)) continue;
    const move = exercises.get(step.exerciseId);
    if (!move) continue;
    if (opening(move)) {
      if (sawNonOpening) boundaries.push(index);
    } else {
      sawNonOpening = true;
    }
  }
  const result: SequenceStep[] = [];
  let start = 0;
  for (const boundary of boundaries) {
    const segment = buildSafeTransitionOptimization(steps.slice(start, boundary + 1), exercises);
    result.push(...segment.afterSteps.slice(0, -1));
    start = boundary;
  }
  result.push(...buildSafeTransitionOptimization(steps.slice(start), exercises).afterSteps);
  return result.map((step, index) => ({ ...step, order: index + 1 }));
}

function movementCoverage(moves: PilatesExercise[]) {
  const hits = new Set(moves.flatMap((m) => m.spinalPlanes));
  return planes.filter((plane) => hits.has(plane)).length;
}

/** Build on the regular planner so equipment, rest and time constraints have one source. */
export function composeClass(
  request: AutoGenerateCriteria,
  exercises: PilatesExercise[],
  history: ClassHistoryLog[],
  idea: ClassIdea,
): SequenceStep[] {
  const criteria = { ...request, focusPreset: idea.theme };
  const pool = exercises.filter((e) => isAutomaticMovement(e) && exerciseMatchesCriteria(e, criteria));
  const byId = new Map(pool.map((e) => [e.id, e]));
  const recent = getRecentlyTaughtExerciseIds(history, criteria.excludeDaysWindow, criteria.targetGroupId);
  const seed = generateOptimal50MinSequence(criteria, pool, history);
  const selected = seed.flatMap((step) => {
    const record = byId.get(step.exerciseId);
    return record && !isRestStep(step) ? [record] : [];
  });
  const equipment = new Map(pool.map((move) => [
    move.id, [...getExerciseEquipment(move).requiredEquipment].sort().join('|'),
  ]));
  const slots = selected.map((move, index) => ({ move, index }));
  const matching = (move: PilatesExercise, reference: PilatesExercise) =>
    phase(move) === phase(reference) && equipment.get(move.id) === equipment.get(reference.id);
  if (idea.keepId && !selected.some((e) => e.id === idea.keepId)) {
    const keep = byId.get(idea.keepId);
    if (!keep) throw new Error('고정한 동작이 현재 조건과 맞지 않아요. 고정을 풀어 주세요.');
    const same = selected.findIndex((e) => getMovementKey(e) === getMovementKey(keep));
    const index = same >= 0 ? same : selected.findIndex((e) => matching(e, keep));
    const at = selected[index];
    if (!at || !matching(at, keep)) {
      throw new Error('고정한 동작을 유지할 자리가 없어요. 고정을 풀거나 시간을 늘려 주세요.');
    }
    selected[index] = keep;
  }

  // Rotate compatible candidates without changing the selected equipment or class phase.
  const take = Math.max(0, Math.floor(idea.take));
  const ordered = [...slots].sort((a, b) => Number(themed(a.move, idea.theme)) - Number(themed(b.move, idea.theme)));
  for (const { index, move } of ordered) {
    if (selected[index].id === idea.keepId) continue;
    const others = selected.filter((_, i) => i !== index);
    const used = new Set(others.map(getMovementKey));
    const candidates = pool.filter((e) => matching(e, move) && !used.has(getMovementKey(e)));
    const scores = candidates.flatMap((candidate, i) => {
      const proposal = [...selected];
      proposal[index] = candidate;
      if (!hasOpeningBeforeChallenge(proposal, criteria.defaultLayer)) return [];
      const categories = new Set(proposal.map((e) => e.blockCategory)).size;
      const highlights = proposal.filter((e) => themed(e, idea.theme)).length;
      const variation = (i + 1 + take * (index + 1)) % candidates.length;
      const neighbours = [selected[index-1], selected[index+1]].filter(Boolean);
      const transitions = neighbours.reduce((sum, e) => sum +
        Number(e.bodyPosition === candidate.bodyPosition) * 4 +
        Number(e.springs === candidate.springs && e.box === candidate.box) * 5, 0);
      // Planner preferences, never a score of the instructor or student.
      const score = 130 * movementCoverage(proposal) + 17 * categories +
        Math.min(3, highlights) * 27 + transitions -
        (recent.has(candidate.id) ? 42 : 0) +
        (take === 0 ? (candidate.id === move.id ? 12 : 0) : variation * 25 / candidates.length);
      return [{ candidate, score }];
    });
    const best = scores.sort((a, b) => b.score - a.score || a.candidate.id.localeCompare(b.candidate.id))[0];
    if (best) selected[index] = best.candidate;
  }
  // A missing direction can have no compatible main slot when both of the relevant
  // movements are catalogued as cooldown. Extend only the contiguous cooldown tail,
  // preserving the warmup, at least one main movement, equipment, and any pin.
  const firstClose = selected.findIndex(closing);
  if (firstClose > 0 && selected.slice(firstClose).every(closing)) {
    const index = firstClose - 1;
    const previous = selected[index];
    if (phase(previous) === 'body' && previous.id !== idea.keepId &&
        selected.filter((move) => phase(move) === 'body').length > 1) {
      const used = new Set(selected.filter((_, i) => i !== index).map(getMovementKey));
      const score = movementCoverage(selected);
      const options = pool.flatMap((candidate) => {
        if (!closing(candidate) || equipment.get(candidate.id) !== equipment.get(previous.id) ||
            used.has(getMovementKey(candidate))) return [];
        const proposal = [...selected];
        proposal[index] = candidate;
        const gain = movementCoverage(proposal) - score;
        if (gain <= 0 || !hasOpeningBeforeChallenge(proposal, criteria.defaultLayer)) return [];
        return [{ candidate, gain }];
      });
      const best = options.sort((a, b) => b.gain - a.gain ||
        Number(recent.has(a.candidate.id)) - Number(recent.has(b.candidate.id)) ||
        a.candidate.id.localeCompare(b.candidate.id))[0];
      if (best) selected[index] = best.candidate;
    }
  }
  if (!hasOpeningBeforeChallenge(selected, criteria.defaultLayer)) {
    throw new Error('준비 운동이 부족해요. 수업 기구나 난이도를 바꿔 주세요.');
  }
  let next = 0;
  const rearranged = seed.map((step, i) => {
    if (isRestStep(step)) return step;
    const move = selected[next++];
    const result = buildStep(move, i, criteria.defaultLayer);
    if (themed(move, idea.theme)) result.durationMin *= 1.25;
    if (move.id === idea.keepId) result.locked = true;
    return result;
  });
  // Keep both warmup and footwork pinned in the opening section during transition optimization.
  const taggedForOptimization = rearranged.map((step) => {
    const move = byId.get(step.exerciseId);
    if (!isRestStep(step) && move && opening(move) && !step.classSection) {
      return { ...step, classSection: 'preparation' as const };
    }
    return step;
  });
  const optimized = optimizeWithinOpeningBoundaries(taggedForOptimization, byId);
  const candidateOrder = optimized.map((step) => {
    const original = rearranged.find((item) => item.stepId === step.stepId);
    return original ? { ...original, order: step.order } : step;
  });
  const candidateMoves = candidateOrder.flatMap((step) => {
    const move = byId.get(step.exerciseId);
    return !isRestStep(step) && move ? [move] : [];
  });
  // Setup changes are a convenience metric, not a safety certification.
  // 준비 운동 전 도전을 만들지 않으며, 기구별 준비 경계를 건너는 재배치는 하지 않는다.
  const keepsOpeningPositions = rearranged.every((step, index) => {
    const move = byId.get(step.exerciseId);
    return !move || !opening(move) || candidateOrder[index]?.stepId === step.stepId;
  });
  const orderedSteps = hasOpeningBeforeChallenge(candidateMoves, criteria.defaultLayer) &&
    keepsOpeningPositions ? candidateOrder : rearranged;
  // Apply locks only after distributing the available time and setup allowances.
  const timed = fitSequenceDuration(
    applyTransitionAllowances(orderedSteps.map((step) => ({ ...step, locked: false })), byId),
    criteria.targetMinutes,
  );
  return timed.map((step, index) => ({ ...step, locked: orderedSteps[index].locked }));
}
