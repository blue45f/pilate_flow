import type { PilatesExercise } from '../../types/pilates';
import { Drawing } from './ConceptFigure';
import { StudioDrawing } from './illustrations/StudioDrawing';
import { ContextDrawing } from './contextDrawing';
import { comparisonFor } from './contextModel';
import { lessonFor } from './theory';

// A concept has two examples, not the three phases of an authored motion.
export default function ConceptPreview({
  exercise,
  alternate,
}: {
  exercise: PilatesExercise;
  alternate: boolean;
}) {
  const lesson = lessonFor(exercise);
  if (!lesson) return null;
  const { kind, label, scene } = comparisonFor(lesson.concept, exercise);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 186"
      className="pf-concept-preview"
      data-principle={scene ?? kind ?? lesson.concept}
      textAnchor="middle"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="#285540"
    >
      <title>{label}</title>
      {scene ? (
        <StudioDrawing scene={scene} changed={alternate} />
      ) : kind ? (
        <ContextDrawing kind={kind} changed={alternate} />
      ) : (
        <Drawing topic={lesson.concept} changed={alternate} />
      )}
    </svg>
  );
}
