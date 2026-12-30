import type { PilatesExercise } from '../../types/pilates';
import { ALL_INTERNALIZED_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import { WORLD_PILATES_BY_ID } from '../../data/worldPilatesRepertoire1000';
import { hasSameInstructions, localReferenceFor } from '../../utils/exercisePracticeGuide';
import { basicDemonstrationIds } from './basicDemonstrations';

export { basicDemonstrationIds };

/** Saved copies keep their own instructions, even if the exercise ID hasn't changed. */
export function matchesRegisteredInstructions(exercise: PilatesExercise): boolean {
  return [localReferenceFor(exercise.id), ALL_INTERNALIZED_BY_ID.get(exercise.id)].some(
    (reference) =>
      !!reference &&
      Boolean(reference.isCustom) === Boolean(exercise.isCustom) &&
      exercise.movementFamily === reference.movementFamily &&
      exercise.spinalPlanes.join('|') === reference.spinalPlanes.join('|') &&
      hasSameInstructions(exercise, reference),
  );
}

/** Restrict the demonstration, never rewrite the selected exercise, class or saved notes. */
export function demonstrationFor(exercise: PilatesExercise): PilatesExercise {
  if (!basicDemonstrationIds.has(exercise.id)) return exercise;
  const source = WORLD_PILATES_BY_ID.get(exercise.id);
  if (
    !source ||
    source.tier !== 'variation' ||
    Boolean(source.isCustom) !== Boolean(exercise.isCustom) ||
    source.movementFamily !== exercise.movementFamily ||
    source.spinalPlanes.join('|') !== exercise.spinalPlanes.join('|') ||
    !hasSameInstructions(exercise, source)
  )
    return exercise;
  const parent = WORLD_PILATES_BY_ID.get(source.parentArchetypeId);
  return parent?.apparatus === exercise.apparatus ? parent : exercise;
}
