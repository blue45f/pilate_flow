import { matchesRegisteredInstructions } from './demonstration';
import { studioSetupKind } from './equipment';
import { withInstructorStages } from './instructorStages';
import type { PilatesExercise } from '../../types/pilates';
import { apparatusLessons } from './apparatus';
import { buildApparatusVariations } from './apparatus/variants';

import { classicalLessons } from './classical';
import { buildMatVariations, extraMatLessons } from './extraMat';
import { matLessons } from './mat';
import { matPropLessons } from './matProps';
import { otherApparatusLessons } from './otherApparatus';
import { specialtyLessons } from './specialty';
import type { Concept, MovementLesson } from './types';

const matSeries = {
  ...matLessons,
  ...matPropLessons,
  ...classicalLessons,
  ...extraMatLessons,
};

export const movementLessons = withInstructorStages({
  ...matSeries,
  ...buildMatVariations(matSeries),
  ...apparatusLessons,
  ...buildApparatusVariations(apparatusLessons),
  ...otherApparatusLessons,
  ...specialtyLessons,
});

export function lessonFor(exercise: PilatesExercise): MovementLesson | undefined {
  if (!Object.hasOwn(movementLessons, exercise.id)) return;
  if (!matchesRegisteredInstructions(exercise)) return;
  return movementLessons[exercise.id];
}

const secondary: Partial<Record<Concept, Concept>> = {
  'pelvic-tilt': 'articulation',
  heel: 'balance',
  hinge: 'lever',
  slide: 'hinge',
  flexion: 'breath',
  extension: 'breath',
  reach: 'support',
  articulation: 'hinge',
  'side-bend': 'breath',
  balance: 'support',
  rotation: 'support',
  roller: 'support',
  ring: 'reach',
  scapula: 'reach',
  spring: 'lever',
  support: 'balance',
  lever: 'support',
};

// These are topics to explore, never inferred exercise instructions or machine settings.
export function topicsFor(exercise: PilatesExercise, lesson = lessonFor(exercise)): Concept[] {
  if (lesson?.concept === 'suspension') return ['suspension', 'breath'];
  const candidates = new Set<Concept>();
  const { apparatus, props, blockCategory, bodyPosition, spinalPlanes } = exercise;
  if (lesson) candidates.add(lesson.concept);
  const setup = studioSetupKind(exercise.id);
  const fixedSupport =
    (setup && ['chair', 'bodhi', 'hang', 'neck', 'tower', 'monkey'].includes(setup)) ||
    (exercise.id.startsWith('original-chair-') && !exercise.id.includes('pedal')) ||
    (exercise.id.startsWith('original-cadillac-') &&
      !/(?:arm-spring-press|seated-roll-back)/.test(exercise.id)) ||
    /체중 (저항|지지)|캐리지 고정|시트 고정|기둥 고정|스프링 없이|발목 고리|서스펜션|상단 캐노피|[가-힣] 고정 지지|시범만/.test(
      exercise.springs,
    );
  const hasElastic = props.some((prop) => prop.endsWith('band'));
  const hasSpring =
    ['reformer', 'chair', 'cadillac'].includes(apparatus) &&
    exercise.springs &&
    !/none|bodyweight|맨몸|없음|미사용/i.test(exercise.springs);
  if ((hasElastic && ['mat', 'barrel'].includes(apparatus)) || (!fixedSupport && hasSpring)) {
    candidates.add('spring');
  }
  if (props.includes('magic-circle')) candidates.add('ring');
  if (
    props.includes('foam-roller') &&
    bodyPosition === 'supine' &&
    /세로|spine|angel|marching|dead.bug|암써클/i.test(exercise.nameKo + exercise.nameEn)
  ) {
    candidates.add('roller');
  }
  if (spinalPlanes.includes('lateral')) candidates.add('side-bend');
  if (spinalPlanes.includes('rotation')) candidates.add('rotation');
  if (blockCategory === 'bridging') candidates.add('articulation');
  if (spinalPlanes.includes('extension')) candidates.add('extension');
  if (spinalPlanes.includes('flexion')) candidates.add('flexion');
  const other = lesson && secondary[lesson.concept];
  if (other) candidates.add(other);
  if (bodyPosition === 'standing') candidates.add('balance');
  if (blockCategory === 'plank' || bodyPosition === 'quadruped') candidates.add('support');
  if (['footwork', 'feet-in-straps', 'lower-body'].includes(blockCategory)) candidates.add('hinge');
  if (['core', 'upper-body', 'plank'].includes(blockCategory)) candidates.add('lever');
  candidates.add('breath');
  candidates.add('support');
  return Array.from(candidates).slice(0, 3);
}
