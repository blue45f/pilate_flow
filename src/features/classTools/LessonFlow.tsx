import { useState } from 'react';
import { ArrowUpRight, ChevronDown, ListFilter, Route } from 'lucide-react';
import { SpringVisualPills } from '../../components/SpringVisualPills';
import type { PilatesExercise, SequenceStep } from '../../types/pilates';
import { getStepTiming, isRestStep, formatSecondsToMMSS } from '../../utils/sequenceEngine';
import type { SequenceSpinalBalanceSummary } from '../../utils/pilatesKinesiologyIntelligence';
import { parseSpringVisualChips } from '../../utils/springVisualParser';
import { getExerciseEquipment } from '../../data/equipmentCatalog';
import { studioSetup } from '../exerciseTheory/equipment';
import { directions, directionKeys, type MovementDirection } from './directions';
import { reformerCode } from './settings';
import './lesson-flow.css';

interface LessonFlowProps {
  steps: readonly SequenceStep[];
  byId: ReadonlyMap<string, PilatesExercise>;
  summary: SequenceSpinalBalanceSummary;
  onReveal: (id: string) => void;
  onFind: (direction: MovementDirection) => void;
}

function writtenSetting(step: SequenceStep, exercise?: PilatesExercise) {
  if (
    !exercise ||
    exercise.apparatus === 'mat' ||
    exercise.apparatus === 'barrel' ||
    studioSetup(exercise.id)
  )
    return;
  const raw = (step.customSpringOverride ?? exercise.springs ?? '').trim();
  if (!raw || /^(?:Bodyweight|맨몸|스프링\s*(?:사용\s*)?없음|없음|무스프링)$/i.test(raw)) return;
  return raw;
}

// Time is measured in the class, including transitions and rests. Filtering
// highlights a direction without renumbering steps or shifting their start times.
export function LessonFlow({ steps, byId, summary, onReveal, onFind }: LessonFlowProps) {
  const [direction, setDirection] = useState<MovementDirection | null>(null);
  let elapsed = 0;
  const rows = [];
  for (const [index, step] of steps.entries()) {
    const rest = isRestStep(step);
    const exercise = rest ? undefined : byId.get(step.exerciseId);
    const start = elapsed;
    const duration = getStepTiming(step).totalSec;
    elapsed += duration;
    const spring = writtenSetting(step, exercise);
    const chips =
      spring &&
      exercise?.apparatus === 'reformer' &&
      getExerciseEquipment(exercise).requiredEquipment.join() === 'reformer' &&
      reformerCode(spring)
        ? parseSpringVisualChips(spring)
        : [];
    rows.push({
      step,
      index,
      start,
      duration,
      rest,
      exercise,
      spring,
      tone: chips.length === 1 ? 'is-' + chips[0].key : 'is-sage',
      showChips: chips.length > 0,
      matches: !direction || exercise?.spinalPlanes.includes(direction),
    });
  }
  const matches = rows.filter((row) => row.matches);
  return (
    <details open className="lesson-flow" data-testid="workbench-spinal-balance-strip">
      <summary>
        <Route size={18} aria-hidden />
        <strong>수업 흐름</strong>
        <span>척추 움직임 {summary.coveredPlanesCount}/4</span>
        <ChevronDown size={16} aria-hidden />
      </summary>
      <div className="lesson-flow__map">
        <p>
          양측 수행 {summary.unilateralStepCount}개 · 스프링 변경 {summary.springChangeCount}회
        </p>
        {summary.missingPlaneHintKo && <p>{summary.missingPlaneHintKo}</p>}
        <div className="lesson-flow__directions" role="group" aria-label="방향별 동작 보기">
          {directionKeys.map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={key === direction}
              onClick={() => setDirection(key === direction ? null : key)}
            >
              {directions[key]} <b>{summary.planeCounts[key]}개</b>
            </button>
          ))}
        </div>
        <div className="lesson-flow__timeline" aria-hidden="true">
          {rows.map((row) => (
            <i
              key={row.step.stepId}
              style={{ flexGrow: row.duration }}
              data-tone={!row.matches ? 'dim' : row.rest ? 'rest' : 'active'}
            />
          ))}
        </div>
        <div className="lesson-flow__range">
          <span>00:00</span>
          <span>{formatSecondsToMMSS(elapsed)}</span>
        </div>
        {direction && (
          <div className="lesson-flow__filter">
            <span role="status">
              {matches.length
                ? directions[direction] + ' · ' + matches.length + '개'
                : '이 방향의 동작은 아직 없어요.'}
            </span>
            <button type="button" onClick={() => onFind(direction)}>
              <ListFilter size={15} aria-hidden /> {directions[direction]} 찾기
            </button>
          </div>
        )}
        {matches.length > 0 && (
          <section data-testid="spring-timeline-ribbon" aria-label="시작 시간별 수업 순서">
            {matches.map(
              ({ step, index, start, duration, rest, exercise, spring, tone, showChips }) => {
                const name = rest ? '중간 휴식' : (exercise?.nameKo ?? '동작 확인 필요');
                const content = (
                  <>
                    <time dateTime={'PT' + start + 'S'}>{formatSecondsToMMSS(start)}</time>
                    <span className="lesson-flow__name">
                      {name}
                      {spring && (
                        <span className="lesson-flow__setting">
                          {showChips && <SpringVisualPills springs={spring} />}
                          <span>{spring}</span>
                        </span>
                      )}
                    </span>
                    <small>{formatSecondsToMMSS(duration)}</small>
                    {!rest && <ArrowUpRight size={15} aria-hidden />}
                  </>
                );
                const className = 'pf-spring-ribbon-block ' + tone;
                return rest ? (
                  <div className={className} key={step.stepId}>
                    {content}
                  </div>
                ) : (
                  <button
                    type="button"
                    key={step.stepId}
                    className={className}
                    onClick={() => onReveal(step.stepId)}
                    aria-label={`${index + 1}번 ${name} 위치로 이동`}
                    aria-description={`${formatSecondsToMMSS(start)} 시작, ${formatSecondsToMMSS(duration)} 진행${spring ? ', ' + spring : ''}`}
                  >
                    {content}
                  </button>
                );
              },
            )}
            <p>색은 기록한 스프링을 구분하며 장력의 강약을 뜻하지 않습니다.</p>
            <details>
              <summary>스프링 표기 범례 보기 (실제 장력은 수업 전 기구에서 확인)</summary>
              <p>Y 노랑 · B 파랑 · R 빨강 · G 초록 · W 하양 · 혼합·기타 표기</p>
              <p>
                제조사·모델이 확인되지 않은 표기에서 장력을 추정하지 않습니다. 실제 장력과 세팅은
                수업 전 현장 기구에서 확인해 주세요.
              </p>
            </details>
          </section>
        )}
      </div>
    </details>
  );
}
