import type { PilatesExercise } from '../../types/pilates';
import { ConceptFigure } from './ConceptFigure';
import type { MovementLesson } from './types';
import './theory.css';

export default function TeachingIllustration({
  exercise,
  lesson,
}: {
  exercise: PilatesExercise;
  lesson: MovementLesson;
}) {
  return (
    <div className="exercise-theory practice-illustration">
      <p className="practice-guide-scope">
        {lesson.segment ? lesson.segment + ' · ' : ''}원리 그림
      </p>
      <ConceptFigure topic={lesson.concept} exercise={exercise} />
      <dl className="practice-guide-points">
        <div>
          <dt>기준</dt>
          <dd>{lesson.anchor}</dd>
        </div>
        <div>
          <dt>움직임</dt>
          <dd>{lesson.moving}</dd>
        </div>
      </dl>
    </div>
  );
}
