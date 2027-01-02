import { lazy, Suspense, useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, Clock3, Play, Shuffle } from 'lucide-react';
import { ExerciseMotionArtwork } from '../../components/ExerciseMotionArtwork';
import type { PilatesExercise, SequenceStep } from '../../types/pilates';
import { formatSecondsToMMSS, getStepTiming, isRestStep } from '../../utils/sequenceEngine';
import { getSequenceStepClassSection } from '../../utils/sequenceMotionBinding';
import { directions, directionKeys } from '../classTools/directions';
import { classThemes, type ClassIdea, type ClassTheme } from './compose';

const FlowPlayer = lazy(() => import('./FlowPlayer'));
const labels = { preparation: '준비', main: '본운동', cooldown: '마무리' } as const;

interface Props {
  steps: SequenceStep[];
  byId: ReadonlyMap<string, PilatesExercise>;
  idea?: ClassIdea;
  onTry?: (idea: ClassIdea) => void;
  error?: string;
  onAdjust?: () => void;
  onReveal?: (id: string) => void;
}

export function ClassStoryboard({ steps, byId, idea, onTry, error, onAdjust, onReveal }: Props) {
  const [playingFrom, setPlayingFrom] = useState<string | null>(null);
  const sections = useMemo(() => {
    const groups: { role: keyof typeof labels; example: SequenceStep; seconds: number; moves: SequenceStep[] }[] = [];
    for (const step of steps) {
      const role = getSequenceStepClassSection(step, steps);
      const last = groups.at(-1);
      const group = last?.role === role ? last : { role, example: step, seconds: 0, moves: [] };
      if (group !== last) groups.push(group);
      group.seconds += getStepTiming(step).totalSec;
      if (!isRestStep(step)) group.moves.push(step);
    }
    for (const group of groups) {
      const keep = group.moves.find((step) => step.exerciseId === idea?.keepId);
      const index = group.role === 'main' ? Math.floor(group.moves.length / 2) : 0;
      group.example = keep ?? group.moves[index] ?? group.example;
    }
    return groups;
  }, [steps, idea?.keepId]);
  const movements = useMemo(() => steps.flatMap((step) => {
    const exercise = !isRestStep(step) && byId.get(step.exerciseId);
    return exercise ? [{ exercise, step }] : [];
  }), [steps, byId]);
  const missingDirections = directionKeys.filter((direction) =>
    !movements.some(({ exercise }) => exercise.spinalPlanes.includes(direction)));
  if (!movements.length && !idea) return null;
  return (
    <section className="class-story" aria-label={idea ? '자동 구성 미리보기' : '수업 흐름'} data-preview={Boolean(idea)}>
      <header>
        <h2>{idea ? '구성 미리보기' : '수업 흐름'}</h2>
        {idea && onTry && (
          <div className="class-story__selector">
            <label>
              <select aria-label="수업 주제" value={idea.theme}
                onChange={(event) => onTry({ ...idea, theme: event.target.value as ClassTheme, take: 0 })}>
                {Object.entries(classThemes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
              <ChevronDown size={15} aria-hidden />
            </label>
            <button type="button" onClick={() => onTry({ ...idea, take: idea.take + 1 })}
              title="다른 흐름 보기" aria-label="다른 흐름 보기">
              <Shuffle size={17} aria-hidden />
            </button>
          </div>
        )}
        {movements.length > 0 && (
          <button type="button" className="class-story__play" onClick={() => setPlayingFrom(movements[0].step.stepId)}>
            <Play size={15} aria-hidden /> 3D로 보기
          </button>
        )}
      </header>
      {error && <div className="class-story__error">
        <span>{error}</span>
        {idea?.keepId && onTry && <button type="button" onClick={() => onTry({ ...idea, keepId: undefined })}>고정 풀기</button>}
        <button type="button" onClick={onAdjust}>조건 바꾸기</button>
      </div>}
      {movements.length > 0 && <>
        <div className="class-story__rail" key={steps.map((step) => step.exerciseId).join('-')}>
          {sections.map(({ role, example, seconds, moves }, i) => {
            const exercise = byId.get(example.exerciseId);
            const open = onReveal ? moves[0]?.stepId ?? example.stepId : example.stepId;
            return (
              <div key={example.stepId} className="class-story__cut" data-section={role}>
                {i > 0 && <ArrowRight className="class-story__link" size={16} aria-hidden />}
                <button type="button" disabled={!onReveal && !exercise}
                  onClick={() => onReveal ? onReveal(open) : setPlayingFrom(open)}
                  aria-label={`${labels[role]} · ${exercise?.nameKo ?? '휴식'} · ${onReveal ? '구간으로 이동' : '시범 보기'}`}>
                  {idea && exercise && <ExerciseMotionArtwork exercise={exercise} decorative />}
                  <span className="class-story__duration"><b>{labels[role]}</b> {formatSecondsToMMSS(seconds)}</span>
                  {idea && <span className="class-story__name">{exercise?.nameKo ?? '휴식'}</span>}
                </button>
              </div>
            );
          })}
        </div>
        {idea && <div className="class-story__foot" aria-live="polite">
          <span className="class-story__totals">
            <Clock3 size={15} aria-hidden /> {formatSecondsToMMSS(sections.reduce((sum, section) => sum + section.seconds, 0))}
            <span aria-hidden="true">·</span>
            동작 {movements.length}개{steps.length > movements.length && ` · 휴식 ${steps.length - movements.length}회`}
          </span>
          {idea.keepId && onTry && (
            <button type="button" onClick={() => onTry({ ...idea, keepId: undefined })}>
              {byId.get(idea.keepId)?.nameKo} 고정 풀기
            </button>
          )}
        </div>}
        {idea && <p className="class-story__coverage" aria-live="polite">
          <strong>척추 움직임 <span>{directionKeys.length - missingDirections.length}/{directionKeys.length}</span> 방향</strong>
          {missingDirections.length > 0 && <span>
            포함되지 않은 방향: {missingDirections.map((direction) => directions[direction]).join(', ')}
          </span>}
        </p>}
      </>}
      {playingFrom && movements.length > 0 && (
        <Suspense fallback={<p aria-live="polite">시범을 준비하고 있어요.</p>}>
          <FlowPlayer movements={movements} from={playingFrom} onClose={() => setPlayingFrom(null)}
            keepId={idea?.keepId}
            onKeep={idea && onTry ? (keepId) => onTry({ ...idea, keepId }) : undefined} />
        </Suspense>
      )}
    </section>
  );
}
