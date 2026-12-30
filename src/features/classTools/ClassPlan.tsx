import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, LockKeyhole } from 'lucide-react';
import { EQUIPMENT_OPTION_BY_ID } from '../../data/equipmentCatalog';
import { PROP_LABELS } from '../../data/pilatesCatalog';
import type { DifficultyLevel, PilatesExercise, PropType, SequenceStep } from '../../types/pilates';
import { formatSecondsToMMSS, getSequenceDurations, getStepTiming, isRestStep } from '../../utils/sequenceEngine';
import { CLASS_DURATION_MINUTES, classFocus, type ClassDraft, type ClassDuration, type ClassFocus } from './composition';
import { PageNav } from './PageNav';
import { describeClass } from './settings';

const levels = { '1.0': '기초', '1.5': '중급까지', '2.0': '상급까지' } as const;
export interface Choices {
  equipment: string;
  level: DifficultyLevel;
  duration: ClassDuration;
  restMinutes: number;
  focus: ClassFocus;
  prop: PropType;
}

type Preview = (movement: PilatesExercise) => void;
export type ApplyClass = (
  picked: PilatesExercise[],
  title: string,
  durationMinutes: Choices['duration'],
  restMinutes?: number,
) => { success: boolean; message: string } | void;
interface Props {
  plan: ClassDraft;
  choices: Choices;
  change: (value: Choices) => void;
  equipment: readonly string[];
  props: readonly PropType[];
  maxLevel: DifficultyLevel;
  current: readonly SequenceStep[];
  preview?: Preview;
  apply?: ApplyClass;
}

function timelineLabel(step: SequenceStep): '준비' | '본운동' | '휴식' | '마무리' {
  if (isRestStep(step)) return '휴식';
  if (step.blockCategory === 'warmup' || step.blockCategory === 'footwork') return '준비';
  if (step.blockCategory === 'cooldown') return '마무리';
  return '본운동';
}

function Timeline({ steps }: { steps: SequenceStep[] }) {
  const totals = { 준비: 0, 본운동: 0, 휴식: 0, 마무리: 0 };
  for (const step of steps) {
    totals[timelineLabel(step)] += getStepTiming(step).totalSec;
  }
  const parts = Object.entries(totals).filter(([key, seconds]) => key !== '휴식' || seconds > 0);
  return (
    <div className="ct-flow">
      <div className="ct-track" aria-hidden>
        {parts.map(([key, seconds]) => (
          <i key={key} data-rest={key === '휴식' || undefined} style={{ flexGrow: seconds }} />
        ))}
      </div>
      <dl aria-label="구간별 시간">
        {parts.map(([key, seconds]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{formatSecondsToMMSS(seconds)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function ApplyPlan({
  apply,
  plan,
  choices,
  current,
}: Pick<Props, 'apply' | 'plan' | 'choices' | 'current'>) {
  const [confirmed, setConfirmed] = useState<{
    plan: ClassDraft;
    current: readonly SequenceStep[];
  } | null>(null);
  const [receipt, setReceipt] = useState<{ success: boolean; message: string } | null>(null);
  const action = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const confirming = confirmed?.plan === plan && confirmed.current === current;
  const returnFocus = useRef(false);
  useEffect(() => {
    const focus = confirming ? cancel.current : returnFocus.current ? action.current : null;
    if (!focus) return;
    focus.focus({ preventScroll: true });
    focus.scrollIntoView?.({ block: 'nearest' });
    returnFocus.current = confirming;
  }, [confirming]);
  if (!apply) return null;
  if (current.some((step) => step.locked))
    return (
      <p className="ct-note">
        <LockKeyhole size={16} aria-hidden />
        잠근 단계가 있어 지금 수업은 바꾸지 않아요.
      </p>
    );
  const { duration, restMinutes, equipment, focus } = choices;
  const oldRest = getSequenceDurations(current).restSec;
  const nextRest = getSequenceDurations(plan.steps).restSec;
  const selected = EQUIPMENT_OPTION_BY_ID.get(equipment);
  const title = selected?.labelKo + ' · ' + classFocus[focus] + ' ' + duration + '분';
  const submit = () => {
    setConfirmed(null);
    const result = apply(plan.moves, title, duration, restMinutes);
    setReceipt(result ?? null);
  };
  if (confirming) {
    return (
      <div className="ct-confirm">
        <p role="status">
          지금 수업의 제목과 {current.length}단계를 모두 바꿀까요? 기존 메모와 휴식 위치도 함께 바뀌어요.
          {(oldRest > 0 || nextRest > 0) && (
            <> 휴식 합계 {formatSecondsToMMSS(oldRest)} → {formatSecondsToMMSS(nextRest)}{nextRest > 0 ? ' (수업 중간에 한 번)' : ' (휴식 없음)'}.</>
          )}
        </p>
        <div className="ct-actions">
          <button ref={cancel} type="button" onClick={() => setConfirmed(null)}>
            취소
          </button>
          <button type="button" className="ct-primary" onClick={submit}>
            수업 바꾸기
          </button>
        </div>
      </div>
    );
  }
  return (
    <>
      <button
        type="button"
        className="ct-primary"
        ref={action}
        data-testid="apply-downdog-composed-flow-btn"
        onClick={() => {
          setReceipt(null);
          if (current.length) setConfirmed({ plan, current });
          else submit();
        }}
      >
        {duration}분 수업{current.length ? '으로 바꾸기' : ' 만들기'}
      </button>
      {receipt && (
        <p
          className={receipt.success ? 'ct-result' : 'ct-note'}
          role={receipt.success ? 'status' : 'alert'}
        >
          {receipt.message}
        </p>
      )}
    </>
  );
}

export function ClassPlan({
  plan,
  choices,
  change,
  equipment,
  props,
  maxLevel,
  current,
  preview,
  apply,
}: Props) {
  const { moves, steps, issue } = plan;
  if (!equipment.length) return <p role="status">수업에서 쓸 기구와 종류를 먼저 등록해 주세요.</p>;
  return (
    <>
      <div className="ct-fields ct-composer-fields">
        <label>
          기구
          <select
            value={choices.equipment}
            onChange={(e) => change({ ...choices, equipment: e.target.value })}
          >
            {equipment.map((id) => (
              <option key={id} value={id}>
                {EQUIPMENT_OPTION_BY_ID.get(id)?.labelKo}
              </option>
            ))}
          </select>
        </label>
        <label>
          수업 시간
          <select
            value={choices.duration}
            onChange={(e) =>
              change({ ...choices, duration: Number(e.target.value) as Choices['duration'] })
            }
          >
            {CLASS_DURATION_MINUTES.map((min) => (
              <option key={min} value={min}>
                {min}분
              </option>
            ))}
          </select>
        </label>
        <label>
          최대 난이도
          <select
            value={choices.level}
            onChange={(e) => change({ ...choices, level: e.target.value as DifficultyLevel })}
          >
            {Object.entries(levels)
              .filter(([key]) => Number(key) <= Number(maxLevel))
              .map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
          </select>
        </label>
        <label>
          주제
          <select
            value={choices.focus}
            onChange={(e) => change({ ...choices, focus: e.target.value as ClassFocus })}
          >
            {Object.entries(classFocus).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="ct-wide">
          <span>휴식 시간(분)</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={choices.duration}
            step="any"
            value={choices.restMinutes}
            onChange={(e) => change({ ...choices, restMinutes: Number(e.target.value) })}
          />
          <small>전체 시간에 포함해 중간에 한 번 쉬어요. 0분은 휴식 없음이에요.</small>
        </label>
        {props.length > 0 && (
          <label className="ct-wide">
            쓸 수 있는 소도구
            <select
              value={choices.prop}
              onChange={(e) => change({ ...choices, prop: e.target.value as PropType })}
            >
              {(['none', ...props] as PropType[]).map((id) => (
                <option key={id} value={id}>
                  {PROP_LABELS[id].ko}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {issue ? (
        <p className="ct-note" role="status">
          {issue}
        </p>
      ) : (
        <>
          <Timeline steps={steps} />
          <details className="ct-details">
            <summary>
              기본 동작 {moves.length}개
              <span>
                순서 보기 <ChevronDown size={16} aria-hidden />
              </span>
            </summary>
            <p>양쪽을 움직이는 시간과 설명, 다음 동작을 준비하는 시간까지 포함해요.</p>
            <ol className="ct-list">
              {steps.map((step, i) => {
                if (isRestStep(step)) return (
                  <li key={step.stepId}>
                    <div><span className="ct-no">{i + 1}</span><span>휴식</span><time>{formatSecondsToMMSS(getStepTiming(step).totalSec)}</time></div>
                  </li>
                );
                const move = moves.find((item) => item.id === step.exerciseId)!;
                const timing = getStepTiming(step, move);
                const content = (
                  <>
                    <span className="ct-no">{i + 1}</span>
                    <span>
                      {move.nameKo}
                      {timing.sides === 2 && <small>양쪽 합계</small>}
                    </span>
                    <time>{formatSecondsToMMSS(timing.totalSec)}</time>
                    {preview && <ChevronRight size={15} aria-hidden />}
                  </>
                );
                return (
                  <li key={step.stepId}>
                    {preview ? (
                      <button type="button" onClick={() => preview(move)}>
                        {content}
                      </button>
                    ) : (
                      <div>{content}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          </details>
          <ApplyPlan
            key={Object.values(choices).join('|')}
            {...{ apply, plan, choices, current }}
          />
        </>
      )}
    </>
  );
}

export function ClassCheck({
  steps,
  byId,
  preview,
}: {
  steps: readonly SequenceStep[];
  byId: ReadonlyMap<string, PilatesExercise>;
  preview?: Preview;
}) {
  const report = useMemo(() => describeClass(steps, byId), [steps, byId]);
  const [page, setPage] = useState(0);
  const pageSize = 4;
  const offset =
    Math.max(0, Math.min(page, Math.ceil(report.rows.length / pageSize) - 1)) * pageSize;
  const count = report.rows.filter((row) => row.exercise).length;
  if (!steps.length)
    return <p role="status">수업을 만들면 여기서 동작 순서와 기구 설정을 확인할 수 있어요.</p>;
  const hasSprings = report.rows.some(
    (row) => row.exercise && row.exercise.apparatus === 'reformer',
  );
  return (
    <>
      {count > 0 && (
        <div>
          <h3>몸통 움직임</h3>
          <p>동작 {count}개에 표시된 방향을 셌어요. 한 동작에 여러 방향이 있을 수 있어요.</p>
          <dl className="ct-planes">
            {report.planes.map((item) => (
              <div key={item.key}>
                <dt>{item.label}</dt>
                <dd>
                  <i aria-hidden>
                    <i style={{ width: (item.count / count) * 100 + '%' }} />
                  </i>
                  {item.count}회
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {hasSprings && (
        <div>
          <h3>리포머 스프링 표기 변경 {report.springChanges}곳</h3>
          <p>
            연속한 리포머 동작에서 설정이 분명한 경우만 셌어요. 스프링은 동작에 따라 몸을 받치거나
            저항을 줘요.
          </p>
        </div>
      )}
      <div>
        <h3>수업 순서와 준비물</h3>
        <ol className="ct-list" start={offset + 1}>
          {report.rows
            .slice(offset, offset + pageSize)
            .map(({ step, exercise, title, summary, springNote, changed, notice }, index) => {
              const open = exercise && preview;
              const content = (
                <>
                  <span className="ct-no">{offset + index + 1}</span>
                  <span>
                    {step.locked && <span className="ct-lock">잠금 </span>}
                    {title}
                    {summary.length > 0 && <small>{summary.join(' · ')}</small>}
                    {springNote && (
                      <small data-changed={changed}>
                        {changed && '스프링 표기 변경 · '}
                        {springNote}
                      </small>
                    )}
                    {notice && <small data-changed>{notice}</small>}
                  </span>
                  <time>{formatSecondsToMMSS(getStepTiming(step).totalSec)}</time>
                  {open && <ChevronRight size={15} aria-hidden />}
                </>
              );
              return (
                <li key={step.stepId}>
                  {open ? (
                    <button type="button" onClick={() => preview(exercise)}>
                      {content}
                    </button>
                  ) : (
                    <div>{content}</div>
                  )}
                </li>
              );
            })}
        </ol>
        {report.rows.length > pageSize && (
          <PageNav
            noun="단계"
            {...{ offset, setPage }}
            size={pageSize}
            count={report.rows.length}
          />
        )}
        {report.rows.some((row) => !row.exercise && !isRestStep(row.step)) && (
          <p>찾을 수 없는 동작은 집계에서 뺐어요.</p>
        )}
      </div>
      <details className="ct-details">
        <summary>
          확인 기준과 출처
          <ChevronDown size={16} aria-hidden />
        </summary>
        <p>
          준비 운동과 마무리를 구분하고, 기본 동작 중 네 방향을 갖춘 순서만 만들어요. 앞서 준비하지
          않은 고난도 뒤로 펴기나 거꾸로 드는 동작은 따로 표시해요.
        </p>
        <a
          href="https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down"
          target="_blank"
          rel="noopener noreferrer"
        >
          미국심장협회 · 준비 운동과 마무리 ↗
        </a>
        {hasSprings && (
          <>
            <p>
              표기가 같아도 스프링이 늘어나는 길이에 따라 저항이 달라져요. 기구의 연결 위치와 강도는
              강사가 현장에서 확인해 주세요.
            </p>
            <a
              href="https://www.pilates.com/all-about-reformer-pilates"
              target="_blank"
              rel="noopener noreferrer"
            >
              Balanced Body · 리포머의 역할 ↗
            </a>
            <a
              href="https://www.merrithew.com/blog/post/2019-01-21/ask-the-expert-why-is-spring-tension-on-a-pilates-reformer-treated-differently-than-conventional-weight-training"
              target="_blank"
              rel="noopener noreferrer"
            >
              Merrithew · 스프링 길이와 저항 ↗
            </a>
          </>
        )}
      </details>
    </>
  );
}
