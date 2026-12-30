import { hasDedicated3DExerciseRig } from '../../data/universal3dExerciseRigs';
import type { PilatesExercise } from '../../types/pilates';
import { demonstrationFor, matchesRegisteredInstructions } from './demonstration';
import { studioSetup } from './equipment';
import { observationIds } from './observation';
import type { MovementLesson } from './types';

export function hasOwnMotion(exercise: PilatesExercise): boolean {
  return hasDedicated3DExerciseRig(exercise) && matchesRegisteredInstructions(exercise);
}

export function teachingView(exercise: PilatesExercise) {
  const registered = matchesRegisteredInstructions(exercise);
  const demo = demonstrationFor(exercise);
  const dedicated = registered && hasDedicated3DExerciseRig(exercise);
  const observe = registered && observationIds.has(exercise.id);
  const setup = registered ? studioSetup(exercise.id) : undefined;
  // A shared artwork parent doesn't imply matching equipment or support points.
  const illustrate =
    registered &&
    !dedicated &&
    demo === exercise &&
    (exercise.id.startsWith('specialty-') || observe);
  return { demo, dedicated, observe, setup, illustrate };
}

export function demonstrationStages(
  lesson: MovementLesson,
  displayedSetup?: string,
): MovementLesson['phases'] {
  const strip = (text: string) => text.replace(/^기본 동작 · /, '');
  const first = strip(lesson.phases[0]);
  // A setup warning appears above the instructions, or inline if that block isn't shown.
  const start = displayedSetup
    ? first.replace(displayedSetup, '').replace(/ {2,}/g, ' ').trim()
    : first;
  return [start || first, strip(lesson.phases[1]), strip(lesson.phases[2])];
}
