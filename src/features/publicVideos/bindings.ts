import { ALL_INTERNALIZED_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import type { PilatesExercise } from '../../types/pilates';
import { reviewedBindings } from './reviewedBindings';
import type { PublicVideo } from './types';

const byPage = new Map<string, { id: string; nameEn: string }[]>();
for (const [page, id, nameEn] of reviewedBindings) {
  const checks = byPage.get(page) ?? [];
  checks.push({ id, nameEn });
  byPage.set(page, checks);
}

export function directBinding(
  id: string,
  kind: PublicVideo['kind'],
  apparatus: PublicVideo['apparatus'],
): readonly string[] {
  const checks = byPage.get(id);
  if (!checks || kind !== 'exercise' || apparatus.length !== 1) return [];
  return checks.flatMap((check) => {
    const canonical = ALL_INTERNALIZED_BY_ID.get(check.id);
    return canonical && canonical.nameEn === check.nameEn && canonical.apparatus === apparatus[0]
      ? [check.id]
      : [];
  });
}

function sameList(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

// A local edit can retain the catalogue ID, and some imported canonical rows also carry
// isCustom. Keep the binding only while the name, setup and movement context still agree.
export function matchesReviewedExercise(exercise: PilatesExercise) {
  const base = ALL_INTERNALIZED_BY_ID.get(exercise.id);
  return (
    !!base &&
    base.nameKo === exercise.nameKo &&
    base.nameEn === exercise.nameEn &&
    base.apparatus === exercise.apparatus &&
    base.bodyPosition === exercise.bodyPosition &&
    base.box === exercise.box &&
    base.headrest === exercise.headrest &&
    base.springs === exercise.springs &&
    base.footbar === exercise.footbar &&
    base.isUnilateral === exercise.isUnilateral &&
    Boolean(base.isCustom) === Boolean(exercise.isCustom) &&
    sameList(base.props, exercise.props) &&
    sameList(
      base.requiredEquipment ?? [base.apparatus],
      exercise.requiredEquipment ?? [exercise.apparatus],
    )
  );
}
