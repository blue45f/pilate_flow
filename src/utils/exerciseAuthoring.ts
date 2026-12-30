import type { PilatesExercise } from '../types/pilates';
import { exerciseSchema } from '../schemas/cloudBackupSchema';
import { observationIds } from '../features/exerciseTheory/observation';
import { basicDemonstrationIds } from '../features/exerciseTheory/basicDemonstrations';
import { studioSetupKind } from '../features/exerciseTheory/equipment';

/** Valid planning data can be composed without changing its independent review record. */
export function isExerciseAuthoringEligible(exercise: PilatesExercise): boolean {
  return exerciseSchema.safeParse(exercise).success;
}
/** Catalog video classes include several movements. Keep them available as
 * references, but don't give a whole class a single movement's time slot. */
export function isReferenceClass(exercise: Pick<PilatesExercise, 'id'>): boolean {
  return /^ex-(?:kr|global)-/.test(exercise.id);
}

export function isAutomaticMovement(exercise: PilatesExercise): boolean {
  // A shared apparatus name cannot confirm a special attachment, and a
  // review-only lesson cannot stand in for an independently taught variation.
  return (
    !isReferenceClass(exercise) &&
    // This series uses a bottom-loaded push-through bar with hands-on assistance.
    exercise.id.split('--', 1)[0] !== 'world-cadillac-cadillac-guillotine' &&
    !observationIds.has(exercise.id) &&
    !basicDemonstrationIds.has(exercise.id) &&
    !studioSetupKind(exercise.id) &&
    isExerciseAuthoringEligible(exercise)
  );
}
