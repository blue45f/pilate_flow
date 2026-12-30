import { ALL_INTERNALIZED_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import { basicDemonstrationIds } from './basicDemonstrations';
import { observationIds } from './observation';
import type { MovementLesson } from './types';

// Some preparations can be practised even when their parent is observation-only.
// Match the complete ID and read the three reviewed cues at registration time.
// Saved or imported exercises still pass through matchesRegisteredInstructions.
export function withInstructorStages(
  lessons: Readonly<Record<string, MovementLesson>>,
): Readonly<Record<string, MovementLesson>> {
  const registered = { ...lessons };
  for (const id of observationIds) {
    if (!id.startsWith('world-') || !Object.hasOwn(lessons, id)) continue;
    const source = ALL_INTERNALIZED_BY_ID.get(id);
    if (!source || source.apparatus === 'mat' || source.cues.length !== 3) continue;
    const [setup, movement, finish] = source.cues;
    const prefix = basicDemonstrationIds.has(id) ? '기본 동작 · ' : '';
    registered[id] = {
      ...lessons[id],
      phases: [prefix + setup, prefix + movement, prefix + finish],
    };
  }
  return registered;
}
