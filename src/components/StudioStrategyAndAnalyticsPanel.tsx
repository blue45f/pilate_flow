import { useMemo, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ClipboardList,
  CircleAlert,
  Download,
  FileText,
  LayoutList,
  ListChecks,
  NotebookPen,
  SlidersHorizontal,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { CompetitorStudioOpsHubPanel } from './CompetitorStudioOpsHubPanel';
import { SequenceVisualDiagramsBoard } from './StudioVisualIntelligenceCharts';
import { APPARATUS_LABELS } from '../data/pilatesCatalog';
import { resolveFullUnifiedExercisePool } from '../data/completePilatesSpecialtyRepertoire';
import { useStudioActions } from '../features/classJourney/StudioActions';
import { stepSchema } from '../schemas/cloudBackupSchema';
import { usePilatesStore } from '../store/usePilatesStore';
import type {
  ApparatusType,
  DifficultyLevel,
  PilatesExercise,
  SequenceStep,
} from '../types/pilates';
import {
  analyzeSequenceCompetitorTelemetry,
  buildAutoBalancedUnilateralSteps,
  buildSequenceSrtSubtitles,
  buildStudioPrintableCueSheetMarkdown,
  evaluateFiveAdvisorSequencePanel,
  findJointCareSwapsForSequence,
  formatPlanTime,
  generateFiveOrthogonalClassAngles,
  type FreshRemixAngle,
  type SwapCare,
} from '../utils/competitorIntelligenceSuite';
import { studioMovementAllowed, type StudioCare } from '../utils/competitorStudioOpsAndMastery';
import {
  AUTO_SEQUENCE_GOAL_LABELS,
  GOOGLE_AI_PRO_CAPABILITY_CARDS,
  buildAutoSequenceBlueprint,
  buildGeminiLiveVoiceScript,
  buildGeminiNotebookLessonPackMarkdown,
  buildNanoBananaFlowStoryboardPacket,
  parseExternalAiSequenceJson,
  type AutoSequenceFocusGoal,
  type AutoSequenceBlueprintRequest,
} from '../utils/googleAiProSequenceArchitect';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import {
  getRecentlyTaughtExerciseIds,
  getSequenceDurations,
  isRestStep,
  optimizeSequenceTransitions,
} from '../utils/sequenceEngine';
import {
  isHighRpeExtensionOrInversionStep,
  isPreparationMovement,
} from '../utils/sequenceFlowAnalytics';
import '../styles/competitor-intelligence-suite.css';

export type StrategyPanelView = 'telemetry' | 'auto-sequence' | 'studio-ops' | 'remix' | 'advisors';
export interface StudioStrategyAndAnalyticsPanelProps {
  readonly defaultView?: StrategyPanelView;
}

type Store = ReturnType<typeof usePilatesStore.getState>;
type Draft = Parameters<Store['applyPresetDraft']>[0];

const tabs: readonly [StrategyPanelView, string, string, LucideIcon][] = [
  ['telemetry', '수업 분석', '분석', ChartNoAxesCombined],
  ['auto-sequence', '자동 구성', '구성', LayoutList],
  ['studio-ops', '수업 운영', '운영', ClipboardList],
  ['remix', '변형과 자막', '변형', SlidersHorizontal],
  ['advisors', '수업 점검', '점검', ListChecks],
];
const careOptions: readonly [SwapCare, string][] = [
  ['wrist-friendly', '손 짚는 동작 줄이기'],
  ['neck-friendly', '머리 드는 동작 줄이기'],
  ['low-back-neutral', '허리 중립 유지'],
];
const button = 'pf-intel-suite__btn';
const primary = button + ' is-primary';

function useClassPlan() {
  const state = usePilatesStore(
    useShallow((s) => ({
      title: s.activeTitle,
      subtitle: s.activeSubtitle,
      apparatus: s.activeApparatus,
      level: s.activeLevel,
      minutes: s.activeTargetMinutes,
      steps: s.activeSteps,
      exercises: s.exercises,
      criteria: s.draftCriteria ?? s.lastCriteria,
      group: s.activeTargetGroupId,
      history: s.historyLogs,
      ownedApparatus: s.ownedApparatus,
      ownedEquipment: s.ownedEquipment,
      ownedProps: s.ownedProps,
    })),
  );
  const { exercises, steps, history, criteria, group, ownedApparatus, ownedEquipment, ownedProps } =
    state;
  const pool = useMemo(() => resolveFullUnifiedExercisePool(exercises), [exercises]);
  const byId = useMemo(() => new Map(pool.map((item) => [item.id, item])), [pool]);
  const telemetry = useMemo(() => analyzeSequenceCompetitorTelemetry(steps, pool), [steps, pool]);
  const inventory = useMemo(
    () => ({
      ownedApparatus,
      ownedEquipment,
      ownedProps,
      excludedExerciseIds: getRecentlyTaughtExerciseIds(
        history,
        criteria?.excludeDaysWindow ?? 0,
        criteria?.targetGroupId ?? group,
      ),
    }),
    [ownedApparatus, ownedEquipment, ownedProps, history, criteria, group],
  );
  return { ...state, pool, byId, telemetry, inventory };
}
type Plan = ReturnType<typeof useClassPlan>;

function Fold({
  title,
  meta,
  children,
  testId,
}: {
  title: string;
  meta?: string;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <details className="pf-study-fold" data-testid={testId}>
      <summary>
        <span>{title}</span>
        {meta && <small>{meta}</small>}
        <ChevronDown size={18} aria-hidden />
      </summary>
      <div className="pf-study-stack">{children}</div>
    </details>
  );
}

function unpreparedIndex(steps: SequenceStep[], byId: Map<string, PilatesExercise>) {
  for (const [index, step] of steps.entries()) {
    const ex = byId.get(step.exerciseId);
    if (!ex || isRestStep(step)) continue;
    if (isPreparationMovement(step, ex)) return -1;
    if (isHighRpeExtensionOrInversionStep(step, ex)) return index;
  }
  return -1;
}

function Analysis({ plan }: { plan: Plan }) {
  const { steps, pool, telemetry, criteria, inventory, level } = plan;
  const { feedback, notify } = useStudioActions();
  const [care, setCare] = useState<SwapCare>();
  const pairs = useMemo(() => buildAutoBalancedUnilateralSteps(steps, pool), [steps, pool]);
  const changes = useMemo(() => {
    if (!care) return [];
    return findJointCareSwapsForSequence(steps, pool, care, {
      ...inventory,
      maxLevel: level,
      criteria: criteria ?? undefined,
    });
  }, [care, steps, pool, inventory, level, criteria]);

  function pairSides() {
    const current = usePilatesStore.getState();
    if (current.activeSteps !== steps)
      return notify('수업이 바뀌었어요. 좌우 순서를 다시 확인해 주세요.');
    let count = 0;
    pairs.nextSteps.forEach((step, index) => {
      if (
        step.sideMode !== steps[index].sideMode &&
        current.setStepPracticeOptions(index, { sideMode: step.sideMode }).success
      )
        count++;
    });
    notify(
      count ? `${count}개 동작을 왼쪽부터 양쪽으로 설정했어요.` : '좌우를 설정할 동작이 없어요.',
    );
  }
  function replace({
    stepIndex,
    currentExerciseId,
    replacementExercise: next,
  }: (typeof changes)[number]) {
    const current = usePilatesStore.getState();
    const previous = current.activeSteps[stepIndex];
    if (
      !care ||
      current.activeSteps !== steps ||
      current.exercises !== plan.exercises ||
      !previous ||
      previous.exerciseId !== currentExerciseId ||
      !studioMovementAllowed(next, current, current.activeLevel, care)
    ) {
      return notify('동작과 기구 조건을 다시 확인해 주세요.');
    }
    ensureWorldExercisesInStore([next]);
    current.replaceStepExercise(stepIndex, next.id);
    const result = usePilatesStore.getState();
    if (result.activeSteps[stepIndex]?.exerciseId !== next.id)
      return notify(result.generationError || '동작을 바꾸지 못했어요.');
    if (next.isUnilateral) {
      const paired = result.setStepPracticeOptions(stepIndex, {
        sideMode: previous.sideMode ?? 'left-then-right',
      });
      if (!paired.success) return notify('동작을 바꿨어요. 좌우 순서를 확인해 주세요.');
    }
    notify(`${stepIndex + 1}번째 동작을 ‘${next.nameKo}’로 바꿨어요.`);
  }
  return (
    <>
      <SequenceVisualDiagramsBoard telemetry={telemetry} targetMinutes={plan.minutes} />
      {telemetry.exerciseStepCount > 0 && (
        <Fold
          title={telemetry.unilateralTotalCount ? '좌우 설정과 동작 교체' : '움직임과 동작 교체'}
          meta={`척추 ${telemetry.coveredPlanes.length} / 4방향`}
        >
          <ul className="pf-study-directions">
            {(
              [
                ['flexion', '굽히기'],
                ['extension', '펴기'],
                ['lateral', '옆으로 굽히기'],
                ['rotation', '돌리기'],
              ] as const
            ).map(([id, label]) => {
              const found = telemetry.coveredPlanes.includes(id);
              return (
                <li key={id} data-selected={found}>
                  <span>{label}</span>
                  <small>{found ? '포함' : '없음'}</small>
                </li>
              );
            })}
          </ul>
          <p>
            중립을 유지하는 동작은 {telemetry.hasNeutral ? '포함돼 있어요.' : '없어요.'} 수업 목표에
            맞춰 필요한 방향을 골라 주세요.
          </p>
          {telemetry.unilateralTotalCount > 0 && (
            <>
              <strong>좌우 순서</strong>
              <ul className="pf-study-rows">
                {telemetry.timeline.map(
                  ({ movement, stepId }, index) =>
                    movement?.isUnilateral && (
                      <li key={stepId}>
                        <span>
                          {movement.order}. {movement.exerciseNameKo}
                        </span>
                        <small>
                          {steps[index].locked ? '잠금 · ' : ''}
                          {steps[index].sideMode ? sideNames[steps[index].sideMode] : '미지정'}
                        </small>
                      </li>
                    ),
                )}
              </ul>
              {pairs.updatedCount > 0 && (
                <button
                  className={button}
                  type="button"
                  data-testid="intel-auto-pair-unilateral"
                  onClick={pairSides}
                >
                  미지정 {pairs.updatedCount}개 · 왼쪽부터 양쪽
                </button>
              )}
            </>
          )}
          <strong>동작 바꾸기</strong>
          <div role="group" aria-label="교체 조건" className="pf-intel-suite__actions">
            {careOptions.map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-testid={'intel-swap-' + id}
                aria-pressed={care === id}
                className={button}
                onClick={() => setCare(id)}
              >
                {label}
              </button>
            ))}
          </div>
          {care &&
            (!changes.length ? (
              <p role="status">
                같은 기구로 바꿀 수 있는 동작이 없어요. 잠근 동작과 메모가 있는 동작은 그대로 둬요.
              </p>
            ) : (
              changes.map((change) => (
                <button
                  type="button"
                  className="pf-study-change"
                  key={change.stepIndex}
                  onClick={() => replace(change)}
                >
                  <span>
                    {change.stepIndex + 1}. {change.currentNameKo}
                  </span>
                  <ArrowRight size={16} aria-hidden />
                  <strong>{change.replacementExercise.nameKo}</strong>
                  <span>바꾸기</span>
                </button>
              ))
            ))}
        </Fold>
      )}
      {feedback}
    </>
  );
}
const sideNames: Record<NonNullable<SequenceStep['sideMode']>, string> = {
  together: '양쪽 함께',
  left: '왼쪽',
  right: '오른쪽',
  'left-then-right': '왼쪽부터',
  'right-then-left': '오른쪽부터',
};

// Hold the same input, catalogue and store snapshot from preview to confirmation.
type Candidate = {
  draft: Draft;
  snapshot: Store;
  request: AutoSequenceBlueprintRequest;
  source: 'auto' | 'import';
};

function AutoSequence({
  plan,
  raw,
  setRaw,
  onApplied,
}: {
  plan: Plan;
  raw: string;
  setRaw: (value: string) => void;
  onApplied: () => void;
}) {
  const { title, subtitle, minutes, steps, pool, byId, inventory, telemetry } = plan;
  const [apparatus, setApparatus] = useState(plan.apparatus);
  const [level, setLevel] = useState(plan.level);
  const initialSec = Math.round(minutes * 60);
  const [duration, setDuration] = useState(String(Math.floor(initialSec / 60)));
  const [seconds, setSeconds] = useState(String(initialSec % 60));
  const [goal, setGoal] = useState<AutoSequenceFocusGoal>('balanced-flow');
  const [care, setCare] = useState<StudioCare>('none');
  const [showInput, setShowInput] = useState(Boolean(raw));
  const [pending, setPending] = useState<Candidate>();
  const [error, setError] = useState('');
  const [errorSource, setErrorSource] = useState<Candidate['source']>();
  const { feedback, notify, download } = useStudioActions();
  const validTime =
    Number.isInteger(Number(duration)) &&
    Number.isInteger(Number(seconds)) &&
    Number(seconds) >= 0 &&
    Number(seconds) <= 59;
  const request = useMemo<AutoSequenceBlueprintRequest>(
    () => ({
      ...inventory,
      apparatus,
      level,
      targetMinutes: validTime ? (Number(duration) * 60 + Number(seconds)) / 60 : 0,
      focusGoal: goal,
      careFilter: care,
    }),
    [inventory, apparatus, level, duration, seconds, validTime, goal, care],
  );
  const proposal = useMemo(() => buildAutoSequenceBlueprint(request, pool), [request, pool]);
  const ladderAvailable = plan.ownedEquipment.includes('ladder-barrel');
  const confirmLadder =
    apparatus === 'barrel' &&
    !ladderAvailable &&
    plan.ownedEquipment.includes('barrel') &&
    plan.ownedApparatus.includes('barrel');

  function resetPreview() {
    setPending(undefined);
    setError('');
  }
  function addLadder() {
    const state = usePilatesStore.getState();
    if (
      state.ownedEquipment.includes('barrel') &&
      !state.ownedEquipment.includes('ladder-barrel')
    ) {
      state.toggleOwnedEquipment('ladder-barrel');
      resetPreview();
      notify('보유 기구에 래더 바렐을 추가했어요.');
    }
  }
  function commit(candidate: Candidate) {
    setErrorSource(candidate.source);
    const current = usePilatesStore.getState();
    const { draft, snapshot } = candidate;
    resetPreview();
    if (
      snapshot !== current ||
      candidate.request !== request ||
      current.activeSteps !== steps ||
      current.exercises !== plan.exercises
    ) {
      return setError('수업이나 설정이 바뀌었어요. 내용을 다시 확인해 주세요.');
    }
    const exercises: PilatesExercise[] = [];
    for (const step of draft.steps) {
      const item = byId.get(step.exerciseId);
      if (
        !item ||
        !stepSchema.safeParse(step).success ||
        (apparatus !== 'mixed' && item.apparatus !== apparatus) ||
        !studioMovementAllowed(item, request, level, care)
      ) {
        return setError('보유 기구와 동작 조건을 확인해 주세요.');
      }
      exercises.push(item);
    }
    if (
      !exercises.length ||
      unpreparedIndex(draft.steps, byId) >= 0 ||
      getSequenceDurations(draft.steps).totalSec !== Math.round(draft.targetMinutes * 60)
    ) {
      return setError('수업 시간과 준비 운동을 확인해 주세요.');
    }
    ensureWorldExercisesInStore(exercises);
    const ready = usePilatesStore.getState();
    const result = ready.applyPresetDraft(draft, 'replace', ready);
    if (!result.success) return setError(result.message);
    if (candidate.source === 'import') setRaw('');
    onApplied();
  }

  function chooseAuto() {
    resetPreview();
    const snapshot = usePilatesStore.getState();
    const candidate: Candidate = {
      snapshot,
      request,
      source: 'auto',
      draft: {
        title: proposal.titleKo,
        subtitle: proposal.subtitleKo,
        targetMinutes: proposal.targetMinutes,
        steps: proposal.steps,
      },
    };
    if (snapshot.activeSteps.length) setPending(candidate);
    else commit(candidate);
  }

  function readImport() {
    setErrorSource('import');
    resetPreview();
    const parsed = parseExternalAiSequenceJson(raw, pool, request);
    if (!parsed.success || !parsed.steps) return setError(parsed.messageKo);
    const targetMinutes = getSequenceDurations(parsed.steps).totalSec / 60;
    setPending({
      snapshot: usePilatesStore.getState(),
      request,
      source: 'import',
      draft: {
        title: parsed.titleKo || '가져온 수업',
        subtitle: '',
        targetMinutes,
        steps: parsed.steps,
      },
    });
  }
  function confirmation(candidate: Candidate) {
    const { source, draft, snapshot } = candidate;
    return (
      <div className="pf-study-stack pf-study-preview" role="group" aria-label="수업 구성 확인">
        {source === 'import' && (
          <>
            <strong>
              {draft.title} · {formatPlanTime(Math.round(draft.targetMinutes * 60))}
            </strong>
            <ol className="pf-study-rows">
              {draft.steps.map((step, index) => (
                <li key={step.stepId}>
                  <span>
                    {index + 1}. {byId.get(step.exerciseId)?.nameKo}
                  </span>
                  <small>{formatPlanTime(Math.round(step.durationMin * 60))}</small>
                </li>
              ))}
            </ol>
          </>
        )}
        {snapshot.activeSteps.length > 0 && (
          <p>‘{snapshot.activeTitle || '작성 중인 수업'}’의 구성을 새 수업으로 바꿀까요?</p>
        )}
        <div className="pf-intel-suite__actions">
          <button type="button" className={button} onClick={resetPreview}>
            취소
          </button>
          <button
            type="button"
            className={primary}
            data-testid={'confirm-' + source + '-sequence-btn'}
            onClick={() => commit(candidate)}
          >
            {snapshot.activeSteps.length ? '바꾸기' : '수업에 담기'}
          </button>
        </div>
      </div>
    );
  }

  const files = [
    {
      id: 'export-gemini-live-script-btn',
      name: '대본',
      text: () => buildGeminiLiveVoiceScript(title, steps, pool),
    },
    {
      id: 'export-gemini-notebook-pack-btn',
      name: '수업 노트',
      text: () => buildGeminiNotebookLessonPackMarkdown(title, subtitle, minutes, steps, pool),
    },
    {
      id: 'export-nanobanana-flow-btn',
      name: '장면 설명',
      text: () => buildNanoBananaFlowStoryboardPacket(title, steps, pool),
    },
  ];
  return (
    <div className="pf-study-stack" data-testid="google-ai-pro-sequence-architect">
      <Fold
        title="수업 조건"
        meta={[
          { '1.0': '초급', '1.5': '중급', '2.0': '상급' }[level],
          care === 'none'
            ? '기본'
            : (careOptions.find(([id]) => id === care)?.[1] ??
              (care === 'prenatal-friendly' ? '산전' : '산후')),
        ].join(' · ')}
        testId="intel-auto-controls"
      >
        <div className="pf-study-criteria" onChange={resetPreview}>
          <label className="pf-intel-suite__field">
            목표
            <select value={goal} onChange={(e) => setGoal(e.target.value as AutoSequenceFocusGoal)}>
              {Object.entries(AUTO_SEQUENCE_GOAL_LABELS).map(([key, option]) => (
                <option key={key} value={key}>
                  {option.labelKo}
                </option>
              ))}
            </select>
          </label>
          <label className="pf-intel-suite__field">
            기구
            <select
              value={apparatus}
              onChange={(e) => setApparatus(e.target.value as ApparatusType | 'mixed')}
            >
              <option value="mixed">여러 기구</option>
              {Object.entries(APPARATUS_LABELS).map(([id, option]) => (
                <option key={id} value={id}>
                  {option.short}
                </option>
              ))}
            </select>
          </label>
          <label className="pf-intel-suite__field">
            최대 난이도
            <select value={level} onChange={(e) => setLevel(e.target.value as DifficultyLevel)}>
              <option value="1.0">초급</option>
              <option value="1.5">중급</option>
              <option value="2.0">상급</option>
            </select>
          </label>
          <label className="pf-intel-suite__field">
            시간(분)
            <input
              type="number"
              min={10}
              max={120}
              inputMode="numeric"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </label>
          <label className="pf-intel-suite__field">
            추가(초)
            <input
              type="number"
              min={0}
              max={59}
              inputMode="numeric"
              value={seconds}
              onChange={(e) => setSeconds(e.target.value)}
            />
          </label>
          <label className="pf-intel-suite__field">
            동작 조건
            <select value={care} onChange={(e) => setCare(e.target.value as StudioCare)}>
              <option value="none">따로 없음</option>
              {careOptions.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
              <option value="prenatal-friendly">산전 수업</option>
              <option value="postnatal-core">산후 수업</option>
            </select>
          </label>
        </div>
        {inventory.excludedExerciseIds.size > 0 && (
          <p>최근 {plan.criteria?.excludeDaysWindow}일 동안 진행한 동작은 제외해요.</p>
        )}
      </Fold>
      {proposal.problemKo ? (
        <div className="pf-study-stack">
          <p className="pf-study-warning" role="status">
            {validTime
              ? proposal.problemKo
              : '분과 초를 정수로 입력해 주세요. 초는 0~59 사이로 정해요.'}
          </p>
          {confirmLadder && (
            <button type="button" className={button} onClick={addLadder}>
              래더 바렐 있음
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="pf-study-schedule">
            <ol className="pf-study-timebar">
              {proposal.stages.map((stage) => (
                <li key={stage.stageOrder}>
                  <span>{stage.stageLabelKo}</span>
                  <i aria-hidden>
                    <b
                      style={{
                        width:
                          (stage.minutes /
                            Math.max(...proposal.stages.map((item) => item.minutes))) *
                            100 +
                          '%',
                      }}
                    />
                  </i>
                  <small>{formatPlanTime(stage.minutes * 60)}</small>
                </li>
              ))}
            </ol>
            <Fold title={proposal.titleKo} meta={proposal.steps.length + '개 동작 보기'}>
              <ol className="pf-study-phases">
                {proposal.stages.map((stage) => (
                  <li key={stage.stageOrder}>
                    <strong>{stage.stageLabelKo}</strong>
                    <span>{stage.exerciseNamesKo.join(' · ')}</span>
                  </li>
                ))}
              </ol>
            </Fold>
          </div>
          {pending?.source === 'auto'
            ? confirmation(pending)
            : !pending && (
                <button
                  type="button"
                  className={primary}
                  data-testid="apply-auto-sequence-btn"
                  onClick={chooseAuto}
                >
                  수업에 담기 <ArrowRight size={17} aria-hidden />
                </button>
              )}
        </>
      )}
      {error && errorSource === 'auto' && (
        <p role="alert" className="pf-study-warning">
          {error}
        </p>
      )}
      <Fold title="수업 자료" meta="저장 · 가져오기" testId="google-ai-pro-benefit-hub">
        {telemetry.exerciseStepCount > 0 && (
          <>
            <p>
              현재 수업 ‘{title || '제목 없음'}’의 자료를 이 기기에 저장해요. 외부 서비스에 전송하지
              않아요.
            </p>
            {files.map(({ id, name, text }, index) => {
              const card = GOOGLE_AI_PRO_CAPABILITY_CARDS[index];
              return (
                <button
                  key={id}
                  type="button"
                  className="pf-study-file"
                  data-testid={id}
                  onClick={() => download(name + '.md', text(), 'text/markdown;charset=utf-8')}
                >
                  <Download size={17} aria-hidden />
                  <span>{card.actionLabelKo}</span>
                  <small>{card.badgeKo}</small>
                </button>
              );
            })}
          </>
        )}
        <button
          type="button"
          className={button}
          data-testid="toggle-gemini-json-import-btn"
          aria-expanded={showInput}
          onClick={() => {
            resetPreview();
            setShowInput(!showInput);
          }}
        >
          <Upload size={17} aria-hidden />
          {showInput ? '입력창 닫기' : '수업안 가져오기'}
        </button>
        {showInput && (
          <div className="pf-study-stack" data-testid="gemini-json-import-box">
            <label className="pf-intel-suite__field">
              수업안 붙여넣기 (JSON)
              <textarea
                rows={5}
                value={raw}
                spellCheck={false}
                placeholder={'[{"exerciseId":"…","durationMin":5}]'}
                onChange={(e) => {
                  resetPreview();
                  setRaw(e.target.value);
                }}
              />
            </label>
            <p>
              동작 번호(exerciseId)나 정확한 이름(nameKo, nameEn)과 시간(durationMin)을 순서대로
              적어 주세요. 위의 기구·난이도·동작 조건을 확인하고, 시간은 입력한 합계로 정해요.
            </p>
            {error && errorSource === 'import' && (
              <p role="alert" className="pf-study-warning">
                {error}
              </p>
            )}
            {pending?.source === 'import' ? (
              confirmation(pending)
            ) : (
              <button
                className={button}
                type="button"
                data-testid="import-gemini-json-sequence-btn"
                onClick={readImport}
              >
                동작과 시간 확인
              </button>
            )}
          </div>
        )}
      </Fold>
      {feedback}
    </div>
  );
}

type Mode = FreshRemixAngle['applyMode'];

function editableIndexes(plan: Plan, mode: Mode): number[] {
  const { steps, byId, level } = plan;
  const ready = steps.findIndex((step) => {
    const item = byId.get(step.exerciseId);
    return (
      item &&
      !isRestStep(step) &&
      studioMovementAllowed(item, plan, level) &&
      isPreparationMovement(step, item)
    );
  });
  const hard = mode === 'eccentric-sculpt';
  if (hard && (level !== '2.0' || ready < 0)) return [];
  const result: number[] = [];
  for (const [index, step] of steps.entries()) {
    const item = byId.get(step.exerciseId);
    if (
      !item ||
      isRestStep(step) ||
      step.locked ||
      step.instructorNote?.trim() ||
      step.motionStudy ||
      (step.classSection && step.classSection !== 'main') ||
      item.blockCategory === 'warmup' ||
      item.blockCategory === 'cooldown' ||
      !studioMovementAllowed(item, plan, level)
    )
      continue;
    if (mode === 'cardio-pulse') {
      if (item.id.endsWith('--var-pulse')) result.push(index);
      continue;
    }
    const layer = hard ? 'hard' : 'easy';
    if (step.selectedLayer !== layer && item.layers[layer]?.trim() && (!hard || index > ready))
      result.push(index);
  }
  return result;
}

function Remix({ plan }: { plan: Plan }) {
  const { steps, pool, byId, title, subtitle, minutes, telemetry, level, apparatus } = plan;
  const { feedback, notify, copy, download } = useStudioActions();
  const angles = generateFiveOrthogonalClassAngles(title, apparatus, level, telemetry);
  const slug =
    title
      .trim()
      .replace(/[^\w가-힣-]+/g, '-')
      .slice(0, 50) || '수업';
  function optimize() {
    const state = usePilatesStore.getState();
    if (state.activeSteps !== steps || state.exercises !== plan.exercises)
      return notify('수업이 바뀌었어요. 순서를 다시 확인해 주세요.');
    const map = new Map(state.exercises.map((item) => [item.id, item]));
    if (steps.some((step) => !isRestStep(step) && !map.has(step.exerciseId)))
      return notify('목록에서 찾을 수 없는 동작을 먼저 확인해 주세요.');
    const reordered = optimizeSequenceTransitions(steps, map);
    if (unpreparedIndex(reordered, map) >= 0)
      return notify('준비 운동이 먼저 오도록 순서를 확인해 주세요.');
    state.optimizeActiveTransitions();
    const after = usePilatesStore.getState();
    if (after.activeSteps === steps && after.generationError) return notify(after.generationError);
    const changed = after.activeSteps.some(
      (step, index) =>
        step.stepId !== steps[index].stepId ||
        step.durationMin !== steps[index].durationMin ||
        step.transitionSec !== steps[index].transitionSec,
    );
    notify(changed ? '동작 순서와 시간을 조정했어요.' : '지금 순서와 시간을 유지했어요.');
  }
  function apply(mode: Mode) {
    const state = usePilatesStore.getState();
    if (state.activeSteps !== steps || state.exercises !== plan.exercises)
      return notify('수업 내용을 다시 확인해 주세요.');
    const indexes = editableIndexes(plan, mode);
    const layer = mode === 'eccentric-sculpt' ? 'hard' : 'easy';
    const pulse = mode === 'cardio-pulse';
    const note = '작은 범위에서 반복하는 동작이에요.';
    for (const index of indexes) {
      if (pulse) state.updateStepNote(index, note);
      else state.setStepLayer(index, layer);
    }
    const updated = usePilatesStore.getState().activeSteps;
    const count = indexes.filter((i) =>
      pulse ? updated[i]?.instructorNote === note : updated[i]?.selectedLayer === layer,
    ).length;
    notify(
      count
        ? `${count}개 동작의 ${pulse ? '메모를 추가' : '설명을 변경'}했어요.`
        : '바꿀 동작이 없어요.',
    );
  }
  function copyPlan() {
    const summary = telemetry.timeline.map(
      (entry, i) => `${i + 1}. ${entry.title} · ${formatPlanTime(entry.durationSec)}`,
    );
    void copy([title + ' · ' + formatPlanTime(telemetry.totalSec), ...summary].join('\n'));
  }
  return (
    <div className="pf-study-stack">
      <div className="pf-intel-suite__actions">
        <button
          type="button"
          className={button}
          data-testid="intel-export-srt-btn"
          onClick={() =>
            download(
              slug + '.srt',
              buildSequenceSrtSubtitles(title, steps, pool),
              'application/x-subrip;charset=utf-8',
            )
          }
        >
          <Download size={16} aria-hidden />
          자막 저장
        </button>
        <button
          type="button"
          className={button}
          data-testid="intel-export-cuesheet-btn"
          onClick={() =>
            download(
              slug + '-수업안.md',
              buildStudioPrintableCueSheetMarkdown(title, subtitle, minutes, steps, pool),
              'text/markdown;charset=utf-8',
            )
          }
        >
          <FileText size={16} aria-hidden />
          수업안 저장
        </button>
      </div>
      <Fold title="순서와 설명 바꾸기" meta="순서 · 단계 · 메모">
        <div>
          {angles
            .filter((angle) => angle.applyMode !== 'home-bridge')
            .map((angle) => {
              const { id, titleKo, applyMode: mode, transformationSummaryKo } = angle;
              const testId = 'apply-remix-' + id;
              const order = mode === 'optimize-flow';
              const indexes = order ? [] : editableIndexes(plan, mode);
              return (
                <Fold
                  key={id}
                  title={titleKo}
                  meta={
                    order
                      ? '목표 ' + formatPlanTime(Math.round(minutes * 60))
                      : indexes.length + '개'
                  }
                >
                  <p>{transformationSummaryKo}</p>
                  {indexes.length > 0 && (
                    <p>{indexes.map((i) => byId.get(steps[i].exerciseId)?.nameKo).join(' · ')}</p>
                  )}
                  {order || indexes.length > 0 ? (
                    <button
                      type="button"
                      className={button}
                      data-testid={testId}
                      onClick={() => (order ? optimize() : apply(mode))}
                    >
                      {order ? '순서와 시간 조정' : indexes.length + '개 동작에 적용'}
                    </button>
                  ) : (
                    <p>조건에 맞는 동작이 없어요. 잠근 동작과 메모가 있는 동작은 유지해요.</p>
                  )}
                </Fold>
              );
            })}
        </div>
      </Fold>
      {angles
        .filter((angle) => angle.applyMode === 'home-bridge')
        .map(({ id, titleKo }) => (
          <button
            key={id}
            type="button"
            className="pf-study-file"
            data-testid={'apply-remix-' + id}
            onClick={copyPlan}
          >
            <NotebookPen size={17} aria-hidden />
            <span>{titleKo}</span>
            <small>{formatPlanTime(telemetry.totalSec)}</small>
          </button>
        ))}
      {feedback}
    </div>
  );
}

function Review({ plan }: { plan: Plan }) {
  const { steps, byId, minutes, level, telemetry } = plan;
  const warning = unpreparedIndex(steps, byId);
  const checks = evaluateFiveAdvisorSequencePanel(minutes, level, telemetry);
  const catalog = checks.advisors.find((row) => row.id === 'catalog');
  return (
    <div data-testid="five-advisor-verdict-box">
      {warning >= 0 && (
        <p className="pf-study-warning" role="status">
          {warning + 1}번째 ‘{byId.get(steps[warning].exerciseId)?.nameKo}’ 앞에 준비 운동이
          필요해요.
        </p>
      )}
      {catalog && (
        <div className="pf-study-catalog">
          <strong>{catalog.headlineKo}</strong>
          <span>{catalog.rationaleKo}</span>
        </div>
      )}
      {checks.advisors
        .filter((row) => row.id !== 'catalog')
        .map((row) => (
          <details key={row.id} className="pf-study-fold pf-study-check">
            <summary>
              {row.vote === 'caution' ? (
                <CircleAlert size={17} aria-label="확인할 내용" />
              ) : (
                <Check size={17} aria-hidden />
              )}
              <span>{row.roleBadgeKo}</span>
              <strong>{row.headlineKo}</strong>
              <ChevronDown size={17} aria-hidden />
            </summary>
            <p>{row.rationaleKo}</p>
          </details>
        ))}
    </div>
  );
}

export function StudioStrategyAndAnalyticsPanel({
  defaultView = 'telemetry',
}: StudioStrategyAndAnalyticsPanelProps) {
  const [view, setView] = useState(defaultView);
  const [raw, setRaw] = useState('');
  const { feedback, notify } = useStudioActions();
  const plan = useClassPlan();
  const { title, apparatus, level, pool, telemetry } = plan;
  const dominant = [...telemetry.muscleDistribution].sort((a, b) => b.minutes - a.minutes)[0];
  const empty = !telemetry.timeline.length;
  function show(next: StrategyPanelView) {
    setView(next);
    notify('');
  }
  return (
    <section
      className="pf-intel-suite"
      data-testid="studio-strategy-analytics-panel"
      aria-label="수업 도구"
    >
      <div className="pf-intel-suite__tabs" role="group" aria-label="수업 도구 선택">
        {tabs.map(([id, name, short, Icon]) => (
          <button
            key={id}
            type="button"
            className="pf-intel-suite__tab"
            aria-label={name}
            aria-pressed={view === id}
            onClick={() => show(id)}
            data-testid={'intel-tab-' + id}
          >
            <Icon size={18} aria-hidden />
            <span>{name}</span>
            <span>{short}</span>
          </button>
        ))}
      </div>
      <div key={view} className="pf-study-page">
        {view === 'studio-ops' ? (
          <CompetitorStudioOpsHubPanel
            grouped
            classTitle={title}
            apparatus={apparatus}
            level={level}
            dominantZone={dominant?.zone ?? 'core'}
            unifiedExercises={pool}
            onNotify={notify}
          />
        ) : view === 'auto-sequence' ? (
          <AutoSequence
            plan={plan}
            raw={raw}
            setRaw={setRaw}
            onApplied={() => {
              setView('telemetry');
              notify('수업 만들기에 담았어요.');
            }}
          />
        ) : empty ? (
          <div className="pf-study-empty">
            <p>수업에 동작을 먼저 담아 주세요.</p>
            <button type="button" className={button} onClick={() => show('auto-sequence')}>
              자동 구성 열기 <ArrowRight size={17} aria-hidden />
            </button>
          </div>
        ) : view === 'telemetry' ? (
          <Analysis plan={plan} />
        ) : view === 'remix' ? (
          <Remix plan={plan} />
        ) : (
          <Review plan={plan} />
        )}
        {feedback}
      </div>
    </section>
  );
}
