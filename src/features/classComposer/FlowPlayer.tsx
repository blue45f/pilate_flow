import { useState } from 'react';
import { ChevronLeft, ChevronRight, Pin, PinOff } from 'lucide-react';
import { demonstrationFor } from '../exerciseTheory/demonstration';
import { LightDismissDialog } from '../../components/LightDismissDialog';
import { StudioInteractive3DViewport } from '../../components/StudioInteractive3DViewport';
import type { PilatesExercise, SequenceStep } from '../../types/pilates';

interface Props {
  movements: { step: SequenceStep; exercise: PilatesExercise }[];
  from: string;
  onClose: () => void;
  keepId?: string;
  onKeep?: (id?: string) => void;
}

export default function FlowPlayer({ movements, from, onClose, keepId, onKeep }: Props) {
  const [cursor, setCursor] = useState(() => Math.max(0, movements.findIndex(({ step }) => step.stepId === from)));
  const [auto, setAuto] = useState(true);
  const index = Math.min(movements.length - 1, cursor);
  const { step, exercise } = movements[index];
  const demo = demonstrationFor(exercise);
  const showSetup = demo === exercise;
  const fixed = exercise.id === keepId;
  const next = () => setCursor((current) => Math.min(current + 1, movements.length - 1));
  return (
    <LightDismissDialog open onClose={onClose} title="동작 이어 보기" className="class-flow-player">
      <div className="class-player">
        <div className="class-player__head">
          <button type="button" aria-label="이전 동작" disabled={!index} onClick={() => setCursor(index - 1)}>
            <ChevronLeft size={20} aria-hidden />
          </button>
          <strong aria-live="polite">
            <small>{index + 1} / {movements.length}</small>{exercise.nameKo}
          </strong>
          <button type="button" aria-label="다음 동작" disabled={index + 1 === movements.length} onClick={next}>
            <ChevronRight size={20} aria-hidden />
          </button>
        </div>
        {!showSetup && <p>기본 동작 · {demo.nameKo}</p>}
        <StudioInteractive3DViewport
          key={step.stepId}
          exercise={demo}
          practiceView
          playOnOpen
          onCycleComplete={auto ? (index + 1 < movements.length ? next : () => setAuto(false)) : undefined}
          initialSpringOverride={showSetup ? step.customSpringOverride : undefined}
          initialBoxOverride={showSetup ? step.boxOverride : undefined}
          initialFootbarOverride={showSetup ? step.footbarOverride : undefined}
          initialHeadrestOverride={showSetup ? step.headrestOverride : undefined}
          initialPropOverride={showSetup ? step.propOverride : undefined}
        />
        <div className="class-player__controls">
          <label><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
            다음 동작 자동 재생
          </label>
          {onKeep && (
            <button type="button" aria-pressed={fixed} onClick={() => onKeep(fixed ? undefined : exercise.id)}>
              {fixed ? <PinOff size={16} /> : <Pin size={16} />}
              {fixed ? '고정 풀기' : '이 동작 고정'}
            </button>
          )}
        </div>
        {step.instructorNote || demo.cues[0] ? <p>{step.instructorNote || demo.cues[0]}</p> : null}
      </div>
    </LightDismissDialog>
  );
}
