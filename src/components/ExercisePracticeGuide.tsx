import { lazy, Suspense, useRef, useState } from 'react';
import { demonstrationStages, teachingView } from '../features/exerciseTheory/presentation';
import { Studio3DMotionHeroCard } from './Studio3DMotionHeroCard';
import { ArrowDown, ChevronRight, ScanLine } from 'lucide-react';
import { getExercisePracticeGuide } from '../utils/exercisePracticeGuide';
import type { MovementLesson } from '../features/exerciseTheory/types';
import type { PilatesExercise } from '../types/pilates';
import '../styles/exercise-practice-guide.css';

const TeachingIllustration = lazy(() => import('../features/exerciseTheory/TeachingIllustration'));

export function ExercisePracticeGuide({
  exercise,
  showDemo = false,
  lesson,
  onTheory,
}: {
  exercise: PilatesExercise;
  showDemo?: boolean;
  lesson?: MovementLesson;
  onTheory?: () => void;
}) {
  const { demo, observe, illustrate, setup } = teachingView(exercise);
  const guide = getExercisePracticeGuide(demo);
  const stages = lesson && demonstrationStages(lesson, !observe ? setup?.note : undefined);
  const stageLabel = observe ? '시범에서 볼 순서' : '따라 하는 순서';
  const introduction = observe && lesson ? lesson.check : guide.benefit;
  const instructionHeading = useRef<HTMLHeadingElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const jump = useRef<((stage: number) => void) | null>(null);
  const [currentStage, setStage] = useState<number | null>(null);
  if (!showDemo) return <p className="practice-guide-benefit">{introduction}</p>;

  function showStage(index: number) {
    jump.current?.(index);
    const canvas = figure.current?.querySelector('canvas');
    if (canvas && canvas.getBoundingClientRect().top < 0) {
      canvas.scrollIntoView?.({ block: 'center' });
    }
  }
  return (
    <section
      className="practice-guide"
      aria-label={`${exercise.nameKo} ${observe ? '시범 보기' : '따라 하기'}`}
    >
      <div className="practice-guide-layout">
        <button
          type="button"
          className="practice-guide-skip"
          onClick={() => instructionHeading.current?.focus()}
        >
          {stageLabel} <ArrowDown size={15} aria-hidden="true" />
        </button>
        <div ref={figure} className="practice-guide-figure">
          {illustrate && lesson ? (
            <Suspense fallback={<p role="status">그림을 불러오는 중이에요.</p>}>
              <TeachingIllustration exercise={exercise} lesson={lesson} />
            </Suspense>
          ) : (
            <Studio3DMotionHeroCard
              exercise={exercise}
              practiceView
              observation={observe}
              practiceStages={stages ? { phases: stages, jump, onChange: setStage } : undefined}
              segment={lesson?.segment}
            />
          )}
        </div>
        <div className="practice-guide-instructions">
          {setup && !observe && (
            <p className="practice-kit">
              <strong>{setup.name}</strong> {setup.note}
            </p>
          )}
          <p className="practice-guide-benefit">{introduction}</p>
          <h3 ref={instructionHeading} tabIndex={-1}>
            {observe ? '여기를 봐 주세요' : '이렇게 해 보세요'}
          </h3>
          <ol aria-label={stageLabel}>
            {(stages ?? guide.steps).map((step, index) => (
              <li key={index} data-current={currentStage === index || undefined}>
                {currentStage === null ? (
                  step
                ) : (
                  <button
                    type="button"
                    aria-pressed={currentStage === index}
                    onClick={() => showStage(index)}
                  >
                    {step}
                  </button>
                )}
              </li>
            ))}
          </ol>
          {observe && lesson ? (
            !illustrate && (
              <dl>
                <div>
                  <dt>기준이 되는 곳</dt>
                  <dd>{lesson.anchor}</dd>
                </div>
                <div>
                  <dt>움직이는 곳</dt>
                  <dd>{lesson.moving}</dd>
                </div>
              </dl>
            )
          ) : (
            <dl>
              <div>
                <dt>숨은 이렇게</dt>
                <dd>{guide.breath}</dd>
              </div>
              <div>
                <dt>주로 쓰는 곳</dt>
                <dd>{guide.focus}</dd>
              </div>
            </dl>
          )}
          {onTheory && (
            <button type="button" className="practice-guide-question" onClick={onTheory}>
              <ScanLine size={19} aria-hidden />
              <span>{lesson?.question ?? '그림으로 원리 살펴보기'}</span>
              <ChevronRight size={17} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
