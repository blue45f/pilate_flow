import { ALL_INTERNALIZED_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import type { PilatesExercise } from '../../types/pilates';
import { reviewedScopes } from './scope';
import { studies, type PilatesStudy, type StudyId } from './studies';

export type { PilatesStudy } from './studies';
export const PILATES_STUDIES: readonly PilatesStudy[] = studies;

export interface ExerciseStudy {
  readonly study: PilatesStudy;
  readonly relation: 'direct' | 'family';
}

const studyById = new Map<StudyId, PilatesStudy>(studies.map((s) => [s.id, s]));

function createIndex() {
  const entries = new Map<string, Map<StudyId, ExerciseStudy>>();
  for (const scope of reviewedScopes) {
    for (const relation of ['direct', 'family'] as const) {
      for (const id of scope[relation] ?? []) {
        const matches = entries.get(id) ?? new Map<StudyId, ExerciseStudy>();
        for (const studyId of scope.studies) {
          const study = studyById.get(studyId);
          if (!study) throw new Error('Unknown study ' + studyId);
          if (relation === 'direct' || !matches.has(studyId))
            matches.set(studyId, { study, relation });
        }
        entries.set(id, matches);
      }
    }
  }
  return new Map(
    Array.from(entries, ([id, found]) => {
      const matches = [...found.values()].sort(
        (a, b) => Number(a.relation === 'family') - Number(b.relation === 'family'),
      );
      return [
        id,
        {
          matches,
          variations: matches.map(({ study }): ExerciseStudy => ({ study, relation: 'family' })),
        },
      ];
    }),
  );
}

const byRoot = createIndex();

function sameItems(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

// Imported catalog rows may themselves be marked isCustom. Identity comes from
// the reviewed catalog record, not a search term, the display language or a prefix.
function matchesCatalog(exercise: PilatesExercise, canonical: PilatesExercise) {
  const equipment = exercise.requiredEquipment ?? [exercise.apparatus];
  return (
    equipment.length > 0 &&
    sameItems(equipment, canonical.requiredEquipment ?? [canonical.apparatus]) &&
    sameItems(exercise.props, canonical.props) &&
    exercise.apparatus === canonical.apparatus &&
    exercise.bodyPosition === canonical.bodyPosition &&
    exercise.box === canonical.box &&
    exercise.footbar === canonical.footbar &&
    exercise.headrest === canonical.headrest &&
    exercise.springs === canonical.springs &&
    exercise.isUnilateral === canonical.isUnilateral &&
    exercise.nameKo === canonical.nameKo &&
    exercise.nameEn === canonical.nameEn &&
    Boolean(exercise.isCustom) === Boolean(canonical.isCustom)
  );
}

export function findExerciseStudies(exercise: PilatesExercise): readonly ExerciseStudy[] {
  const root = exercise.id.split('--', 1)[0];
  const link = byRoot.get(root);
  if (!link) return [];
  const canonical = ALL_INTERNALIZED_BY_ID.get(exercise.id);
  if (!canonical || !matchesCatalog(exercise, canonical)) return [];
  if (exercise.id === root) return link.matches;

  const original = ALL_INTERNALIZED_BY_ID.get(root);
  if (original?.apparatus !== exercise.apparatus || original.bodyPosition !== exercise.bodyPosition)
    return [];
  return link.variations;
}
