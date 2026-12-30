import { equipmentRequirementsSatisfied, getExerciseEquipment } from '../data/equipmentCatalog';
import type { ApparatusType, PilatesExercise } from '../types/pilates';
import { isAutomaticMovement } from './exerciseAuthoring';
import { isHighRpeExtensionOrInversionStep } from './sequenceFlowAnalytics';

function requiresPreparation(move: PilatesExercise) {
  return isHighRpeExtensionOrInversionStep(
    {
      stepId: 'candidate',
      exerciseId: move.id,
      order: 1,
      selectedLayer: 'standard',
      blockCategory: move.blockCategory,
      durationMin: move.defaultDurationMin,
    },
    move,
  );
}

// An alternative is offered outside a prepared sequence. It must work with the
// chosen apparatus alone and must not assume a warm-up or an extra attachment.
export function findBusyApparatusSwap(
  currentExercise: PilatesExercise,
  allExercises: readonly PilatesExercise[],
  targetApparatus: ApparatusType = 'mat',
): PilatesExercise | null {
  if (currentExercise.apparatus === targetApparatus || !isAutomaticMovement(currentExercise))
    return null;

  const targets = new Set(
    currentExercise.targetMuscles.map((m) => m.trim().toLowerCase()).filter(Boolean),
  );
  let best: PilatesExercise | null = null;
  let bestScore = -1;
  for (const move of allExercises) {
    if (
      move.id === currentExercise.id ||
      move.apparatus !== targetApparatus ||
      Number(move.level) > Number(currentExercise.level)
    )
      continue;
    const sameFamily =
      !!currentExercise.movementFamily && move.movementFamily === currentExercise.movementFamily;
    const sameBlock = currentExercise.blockCategory === move.blockCategory;
    if (!sameFamily && !sameBlock) continue;
    const samePosition = move.bodyPosition === currentExercise.bodyPosition;
    const sharedMuscles = new Set(
      move.targetMuscles.map((m) => m.trim().toLowerCase()).filter((m) => targets.has(m)),
    );
    const sameDirection = move.spinalPlanes.some((plane) =>
      currentExercise.spinalPlanes.includes(plane),
    );
    if (!sameFamily && (!sharedMuscles.size || (!samePosition && !sameDirection))) continue;

    const needs = getExerciseEquipment(move);
    if (
      needs.requiredProps.length > 0 ||
      !equipmentRequirementsSatisfied(needs.requiredEquipment, [targetApparatus]) ||
      !isAutomaticMovement(move) ||
      requiresPreparation(move)
    )
      continue;
    const score =
      Number(sameFamily) * 40 +
      Number(samePosition) * 10 +
      Math.min(3, sharedMuscles.size) * 5 +
      Number(sameBlock) * 4 +
      Number(sameDirection) * 3 +
      Number(move.level === currentExercise.level) * 2 +
      Number(move.isUnilateral === currentExercise.isUnilateral);
    if (score > bestScore) {
      best = move;
      bestScore = score;
    }
  }
  return best;
}
