import { useId, useState } from 'react';
import { ArrowUpRight, ChevronDown, MessageCircle, Play } from 'lucide-react';
import type { PilatesExercise } from '../../types/pilates';
import { ConceptFigure } from './ConceptFigure';
import { MotionFigure } from './MotionFigure';
import { observationIds } from './observation';
import { comparisonFor } from './contextModel';
import { concepts } from './concepts';
import { lessonFor, topicsFor } from './theory';
import type { Concept, LessonSource } from './types';
import './theory.css';

const scopeLabels = { exercise: '동작', principle: '원리', equipment: '기구' };

function References({ sources }: { sources: readonly LessonSource[] }) {
  const unique = [...new Map(sources.map((source) => [source.url, source])).values()];
  return (
    <details className="theory-reading">
      <summary>
        참고한 자료 <ChevronDown size={17} aria-hidden />
      </summary>
      {unique.map(({ label, scope, url }) => (
        <a href={url} key={url} target="_blank" rel="noopener noreferrer">
          <small>{scopeLabels[scope]}</small>
          <span>
            {label}
            <span className="sr-only"> 새 창</span>
          </span>
          <ArrowUpRight size={16} aria-hidden />
        </a>
      ))}
    </details>
  );
}

export default function ExerciseTheory({
  exercise,
  onPractice,
}: {
  exercise: PilatesExercise;
  onPractice?: () => void;
}) {
  const heading = useId();
  const lesson = lessonFor(exercise);
  const observe = lesson && observationIds.has(exercise.id);
  const topics = topicsFor(exercise, lesson);
  const [selected, setSelected] = useState<Concept>();
  const topic = selected && topics.includes(selected) ? selected : topics[0];
  const principle = comparisonFor(topic, lesson ? exercise : undefined);
  const specific = lesson?.concept === topic ? lesson : undefined;

  return (
    <section aria-label="그림으로 보는 동작 원리" className="exercise-theory">
      <div role="group" className="theory-topics" aria-label="원리 고르기">
        {topics.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={item === topic}
            aria-controls={heading}
            onClick={() => setSelected(item)}
          >
            {concepts[item].label}
          </button>
        ))}
      </div>
      <div className="theory-content" key={topic}>
        <div className="theory-title">
          {!specific && <small>여러 동작에 쓰이는 원리</small>}
          {specific?.segment && <small>{specific.segment}</small>}
          <h3 id={heading}>{specific?.question ?? principle.title}</h3>
        </div>
        {specific ? (
          <MotionFigure exercise={exercise} topic={topic} />
        ) : (
          <ConceptFigure topic={topic} exercise={lesson ? exercise : undefined} />
        )}
        <div className="theory-intro">
          <p>{specific?.explanation ?? principle.reason}</p>
          {specific && (
            <dl className="theory-points">
              <div>
                <dt>기준이 되는 곳</dt>
                <dd>{specific.anchor}</dd>
              </div>
              <div>
                <dt>움직이는 곳</dt>
                <dd>{specific.moving}</dd>
              </div>
            </dl>
          )}
        </div>
        {specific && (
          <div className="theory-lesson">
            <h4>{observe ? '시범을 볼 때' : '이렇게 확인해 보세요'}</h4>
            <p>{specific.check}</p>
            <blockquote>
              <MessageCircle size={17} aria-hidden /> <span>{specific.cue}</span>
            </blockquote>
            <details className="theory-reading">
              <summary>
                {principle.title}
                <ChevronDown size={17} aria-hidden />
              </summary>
              <p>{principle.reason}</p>
            </details>
          </div>
        )}
      </div>
      <div className="theory-footer">
        <References key={topic} sources={[...(specific?.sources ?? []), principle.source]} />
        {onPractice && (
          <button type="button" onClick={onPractice} className="theory-back">
            <Play size={16} aria-hidden /> {observe ? '시범 보기' : '동작 보기'}
          </button>
        )}
      </div>
    </section>
  );
}
