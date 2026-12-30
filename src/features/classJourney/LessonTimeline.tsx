import { ArrowDown, ChevronLeft, ChevronRight, Pause } from 'lucide-react';
import { useState } from 'react';
import { ExerciseMotionArtwork } from '../../components/ExerciseMotionArtwork';
import type { SequenceStep } from '../../types/pilates';
import { formatSecondsToMMSS, getStepTiming } from '../../utils/sequenceEngine';
import { durationLabel } from './lessonTime';
import { type LessonPart, lessonScale, stepAt } from './lessonSegments';
import './classJourney.css';

export function LessonStrip({ steps }: { steps: readonly SequenceStep[] }) {
  const weights = steps.map((step) => getStepTiming(step).totalSec);
  if (!weights.length || weights.some((seconds) => !seconds)) return null;
  return (
    <span className="lesson-strip" aria-hidden="true">
      {steps.map((step, index) => (
        <span
          key={step.stepId}
          data-preview-step={step.stepId}
          data-kind={step.kind ?? 'exercise'}
          data-section={step.classSection}
          style={{ flexGrow: weights[index] }}
        />
      ))}
    </span>
  );
}

interface LessonTimelineProps {
  steps: readonly LessonPart[];
  currentIndex?: number;
  onChange?: (index: number) => void;
  onInspect: (index: number) => void;
  inspectLabel: string;
}

export function LessonTimeline({
  steps,
  currentIndex,
  onChange,
  onInspect,
  inspectLabel,
}: LessonTimelineProps) {
  const [cursor, setCursor] = useState(0);
  const scale = lessonScale(steps);
  const index = currentIndex ?? stepAt(scale, cursor);
  const selected = scale.segments[index];
  if (!selected || !scale.total) return null;

  const position = cursor >= selected.start && cursor < selected.end ? cursor : selected.start;
  const stepNumber = `${index + 1} / ${steps.length}`;
  const elapsed = scale.timed ? formatSecondsToMMSS(position) : '';
  const select = (value: number) => {
    const next = stepAt(scale, value);
    setCursor(value);
    if (next !== index) onChange?.(next);
  };
  const move = (target: number) => {
    const part = scale.segments[target];
    if (part) select(part.start);
  };

  return (
    <section className="lesson-timeline cue-sheet-no-print" aria-label="수업 구간 탐색">
      <div className="lesson-timeline__head">
        <span>
          {scale.timed ? `${elapsed} / ${formatSecondsToMMSS(scale.total)}` : '진행 순서'}
        </span>
        <span>{stepNumber}</span>
      </div>
      <div className="lesson-timeline__track">
        <span className="lesson-strip" aria-hidden="true">
          {scale.segments.map((part, order) => (
            <span
              key={part.id}
              data-kind={part.kind}
              data-current={order === index}
              style={{ flexGrow: part.end - part.start }}
            />
          ))}
        </span>
        <span
          className="lesson-timeline__pin"
          aria-hidden="true"
          style={{ left: `${(position / scale.total) * 100}%` }}
        />
        <input
          aria-label={scale.timed ? '수업 시간 탐색' : '수업 순서 탐색'}
          aria-valuetext={`${selected.name} · ${stepNumber} ${elapsed}`}
          type="range"
          min={0}
          max={Math.max(0, scale.total - 1)}
          value={position}
          onChange={(event) => select(event.currentTarget.valueAsNumber)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
              event.preventDefault();
              move(index + 1);
            } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
              event.preventDefault();
              move(index - 1);
            } else if (event.key === 'Home' || event.key === 'End') {
              event.preventDefault();
              move(event.key === 'Home' ? 0 : steps.length - 1);
            }
          }}
        />
      </div>
      <div className="lesson-timeline__controls">
        <button
          type="button"
          aria-label="이전 구간"
          disabled={index === 0}
          onClick={() => move(index - 1)}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <div key={selected.id} className="lesson-timeline__selection">
          {selected.exercise && (
            <ExerciseMotionArtwork
              exercise={selected.exercise}
              className="lesson-timeline__art"
              decorative
            />
          )}
          {selected.kind === 'rest' && <Pause size={22} aria-hidden="true" />}
          <span aria-live="polite" aria-atomic="true">
            <strong>
              {String(index + 1).padStart(2, '0')} · {selected.name}
            </strong>
            {scale.timed && <small>{durationLabel(selected.end - selected.start)}</small>}
          </span>
        </div>
        <button
          type="button"
          aria-label="다음 구간"
          disabled={index >= steps.length - 1}
          onClick={() => move(index + 1)}
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <button className="lesson-timeline__jump" type="button" onClick={() => onInspect(index)}>
          {inspectLabel} <ArrowDown size={15} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
