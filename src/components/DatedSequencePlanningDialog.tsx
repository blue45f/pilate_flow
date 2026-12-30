import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { APPARATUS_LABELS } from '../data/pilatesCatalog';
import { isScheduleDate } from '../schemas/instructorScheduleSchema';
import { DATED_PLAN_PRIOR_VERSION_LIMIT } from '../schemas/datedSequencePlanningSchema';
import type {
  DatedPlanOccurrenceSnapshot,
  DatedSequencePlanningData,
  DatedSequencePlanState,
} from '../types/datedSequencePlanning';
import type {
  InstructorScheduleData,
  InstructorScheduleOccurrence,
} from '../types/instructorSchedule';
import type { PilatesExercise, SavedSequence, SequenceStep } from '../types/pilates';
import {
  getDatedPlanKey,
  getDatedPlanWarnings,
  getDatedPlanSourceFingerprint,
  resolveDatedPlanOccurrence,
} from '../utils/datedSequencePlanning';
import type {
  DatedWeekCopyProposal,
  DatedWeekCopySkip,
  previewDatedPlanWeekCopy,
} from '../utils/datedSequencePlanning';
import {
  addScheduleDays,
  expandInstructorSchedule,
  formatScheduleDate,
  formatScheduleTime,
  getSchedulePlanWarnings,
  localScheduleDate,
  scheduleWeekStart,
  SCHEDULE_WEEKDAYS,
} from '../utils/instructorSchedule';
import {
  formatSecondsToMMSS,
  getStepSideLabels,
  getStepTiming,
  isRestStep,
} from '../utils/sequenceEngine';
import {
  computeSessionChainAndTransitionAnalytics,
  evaluateSequenceCarryoverCompensationFit,
  resolveScheduledGroupChainCarryoverBadge,
  type FourWeekChainEfficiencyLogLike,
  type SequenceCarryoverCompensationFit,
  type SessionChainBalanceFocus,
  type SessionChainTransitionAnalytics,
} from '../utils/sessionChainTransitionAnalytics';
import { LightDismissDialog } from './LightDismissDialog';
import '../styles/dated-sequence-planning.css';
import '../styles/schedule-planning-calendar.css';
import {
  describePlanningCalendarDay,
  emptyPlanningCalendarDay,
  planningCalendarKeyDate,
  planningCalendarMonth,
  shiftPlanningCalendarMonth,
  summarizePlanningCalendar,
} from '../utils/schedulePlanningCalendar';

type ActionResult = { success: boolean; message: string };
type WeekCopyActionResult = ActionResult & {
  readonly added?: number;
  readonly skipped?: readonly DatedWeekCopySkip[];
  readonly conflicts?: number;
};
type OccurrenceIdentity = Pick<InstructorScheduleOccurrence, 'classId' | 'originalDate'>;
type CopyPreview = ReturnType<typeof previewDatedPlanWeekCopy>;
type ViewMode = 'day' | 'week' | 'month';
type OccurrenceFilter = 'all' | 'unassigned';
type CopyOutcomeStatus = 'pending-props' | 'all-copied' | 'partial-copied' | 'zero-copied';

interface VerifiedCopiedItem {
  key: string;
  classId: string;
  originalDate: string;
  date: string;
  startTime: string;
  locationId: string;
  sequenceTitle: string;
  createdAt: string;
}

interface UnconfirmedCopyProposal {
  key: string;
  classId: string;
  originalDate: string;
  date: string;
  startTime: string;
  locationId: string;
  sequenceTitle: string;
}

interface EffectiveCopySummary {
  status: CopyOutcomeStatus;
  copied: VerifiedCopiedItem[];
  skipped: DatedWeekCopySkip[];
  unconfirmed: UnconfirmedCopyProposal[];
}

interface LastWeekCopyOutcome {
  source: string;
  target: string;
  targetEnd: string;
  message: string;
  committedProposals: readonly DatedWeekCopyProposal[];
  skipped: readonly DatedWeekCopySkip[];
  reportedAdded: number | null;
  reportedSkipped?: readonly DatedWeekCopySkip[];
  preCopyAssignments: NonNullable<DatedSequencePlanningData['assignments']>;
  preCopyIds: ReadonlySet<string>;
  preCopyKeys: ReadonlySet<string>;
}

function parseReportedWeekCopyCount(message: string): number | null {
  const match = /^(\d+)개\s*다음 주 계획/.exec(message.trim());
  return match ? Number(match[1]) : null;
}

interface WeekCopyPreviewChainEfficiencySummary {
  readonly proposalCount: number;
  readonly avgAnteriorPct: number;
  readonly avgPosteriorPct: number;
  readonly avgEfficiencyScore: number;
  readonly totalSwitches: number;
  readonly weeklyChainFocus: SessionChainBalanceFocus;
  readonly weeklyBalanceLabelKo: string;
  readonly weeklyEfficiencyGradeKo: SessionChainTransitionAnalytics['efficiencyGradeKo'];
  readonly byKey: ReadonlyMap<string, SessionChainTransitionAnalytics>;
}

function summarizeWeekCopyProposalsChainEfficiency(
  proposals: readonly DatedWeekCopyProposal[],
  exercisesById: ReadonlyMap<string, PilatesExercise>,
): WeekCopyPreviewChainEfficiencySummary | null {
  if (proposals.length === 0) return null;
  const byKey = new Map<string, SessionChainTransitionAnalytics>();
  let sumAnt = 0;
  let sumEff = 0;
  let totalSwitches = 0;
  for (const proposal of proposals) {
    const analytics = computeSessionChainAndTransitionAnalytics({
      steps: proposal.sequenceSnapshot.steps,
      exercisesById,
    });
    byKey.set(getDatedPlanKey(proposal.classId, proposal.originalDate), analytics);
    sumAnt += analytics.anteriorRatioPct;
    sumEff += analytics.transitionEfficiencyScore;
    totalSwitches += analytics.totalTransitionCount;
  }
  const proposalCount = proposals.length;
  const avgAnteriorPct = Math.max(0, Math.min(100, Math.round(sumAnt / proposalCount)));
  const avgPosteriorPct = 100 - avgAnteriorPct;
  const avgEfficiencyScore = Math.max(20, Math.min(100, Math.round(sumEff / proposalCount)));
  const weeklyChainFocus: SessionChainBalanceFocus =
    avgAnteriorPct >= 62
      ? 'anterior-dominant'
      : avgPosteriorPct >= 62
        ? 'posterior-dominant'
        : 'balanced';
  const weeklyBalanceLabelKo =
    weeklyChainFocus === 'anterior-dominant'
      ? `전면 우세 (${avgAnteriorPct}:${avgPosteriorPct})`
      : weeklyChainFocus === 'posterior-dominant'
        ? `후면 우세 (${avgAnteriorPct}:${avgPosteriorPct})`
        : `전·후면 균형 (${avgAnteriorPct}:${avgPosteriorPct})`;
  const weeklyEfficiencyGradeKo: SessionChainTransitionAnalytics['efficiencyGradeKo'] =
    avgEfficiencyScore >= 88
      ? '최적 흐름'
      : avgEfficiencyScore >= 74
        ? '안정 흐름'
        : '전환 개선 권장';

  return {
    proposalCount,
    avgAnteriorPct,
    avgPosteriorPct,
    avgEfficiencyScore,
    totalSwitches,
    weeklyChainFocus,
    weeklyBalanceLabelKo,
    weeklyEfficiencyGradeKo,
    byKey,
  };
}

interface LastReplaceOutcome {
  classId: string;
  originalDate: string;
  previousTitle: string;
  requestedTitle: string;
  wasContextRebound: boolean;
}

export interface DatedSequencePlanningDialogProps {
  readonly onClose: () => void;
  readonly initialDate: string;
  readonly initialMode?: ViewMode;
  readonly onOpenScheduleDate?: (date: string) => void;
  readonly initialOccurrence?: OccurrenceIdentity;
  readonly schedule: InstructorScheduleData;
  readonly savedSequences: readonly SavedSequence[];
  readonly exercises: readonly PilatesExercise[];
  readonly classGroups?: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly type: 'group' | 'private';
  }>;
  readonly historyLogs?: readonly FourWeekChainEfficiencyLogLike[];
  readonly sampleHistoryIds?: ReadonlySet<string>;
  readonly planning?: DatedSequencePlanningData;
  readonly onAssign: (input: {
    sequenceId: string;
    classId: string;
    originalDate: string;
    state?: DatedSequencePlanState;
  }) => ActionResult;
  readonly onSetState: (
    assignmentId: string,
    state: DatedSequencePlanState,
    expectedUpdatedAt?: string,
  ) => ActionResult;
  readonly onPreviewWeekCopy: (sourceStartDate: string, targetStartDate: string) => CopyPreview;
  readonly onCopyWeek: (sourceStartDate: string, targetStartDate: string) => WeekCopyActionResult;
  readonly onLoadDraft: (assignmentId: string, expectedUpdatedAt?: string) => ActionResult;
  readonly onLoadSuccess?: () => void;
  readonly onReplaceSnapshot: (input: {
    assignmentId: string;
    sequenceId: string;
    expectedUpdatedAt: string;
    expectedOccurrenceSnapshot: DatedPlanOccurrenceSnapshot;
    expectedSourceFingerprint: string;
  }) => ActionResult;
}

const EMPTY_ASSIGNMENTS: NonNullable<DatedSequencePlanningData['assignments']> = [];
const STATUS_LABELS = {
  scheduled: '예정',
  cancelled: '취소',
  closed: '휴무',
  moved: '이동',
};
const SKIP_LABELS = {
  'source-inactive': '원본 회차가 취소·휴무이거나 없음',
  'target-missing': '다음 주에 해당 회차 없음',
  'target-inactive': '대상 회차가 취소·휴무',
  'target-outside-week': '변경된 회차가 대상 7일 밖에 있음',
  'already-assigned': '기존 계획 있음 · 그대로 유지',
};

function focusLessonDetails(detail: HTMLElement) {
  const target = detail.querySelector<HTMLElement>(
    'select:not(:disabled), button.dated-planning-primary-btn:not(:disabled), button:not(.dated-planning-close-detail):not(:disabled), summary',
  );
  (target ?? detail).focus({ preventScroll: true });
  detail.scrollIntoView?.({ behavior: getScrollBehavior(), block: 'start' });
}

function getScrollBehavior(): ScrollBehavior {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return 'auto';
  }
  return 'smooth';
}

function describePlanSteps(steps: readonly SequenceStep[], exercises: readonly PilatesExercise[]) {
  return steps.map((step) => {
    const exercise = exercises.find((item) => item.id === step.exerciseId);
    const rest = isRestStep(step);
    return {
      step,
      rest,
      timing: getStepTiming(step, exercise),
      name: rest ? '휴식' : (exercise?.nameKo ?? '동작 정보 없음'),
      sides: rest
        ? []
        : !exercise && !step.sideMode
          ? ['좌우 정보 없음']
          : getStepSideLabels(step, exercise),
    };
  });
}

const STEP_LAYER_LABELS = {
  easy: '쉬운 변형',
  standard: '기본 변형',
  hard: '어려운 변형',
};

function apparatusLabel(apparatus: SavedSequence['apparatus']) {
  return apparatus === 'mixed' ? '혼합 기구' : APPARATUS_LABELS[apparatus].ko;
}

function ReadonlyPlanSnapshot({
  snapshot,
  exercises,
}: {
  snapshot: NonNullable<DatedSequencePlanningData['assignments'][number]>['sequenceSnapshot'];
  exercises: readonly PilatesExercise[];
}) {
  const rows = describePlanSteps(snapshot.steps, exercises);
  return (
    <div className="dated-planning-readonly-snapshot">
      <p>
        <strong>{snapshot.title}</strong>
        {snapshot.subtitle ? ` · ${snapshot.subtitle}` : ''}
      </p>
      <p>
        저장 목표 {snapshot.targetMinutes}분 · 난이도 {snapshot.level} ·{' '}
        {apparatusLabel(snapshot.apparatus)} · 중점 {snapshot.focusTags?.join(' · ') || '미지정'}
      </p>
      <ol className="dated-planning-steps">
        {rows.map(({ step, name, rest, sides, timing }, index) => (
          <li key={`${step.stepId}-${index}`}>
            <strong>{name}</strong> · {formatSecondsToMMSS(timing.totalSec)}
            {!rest && (
              <span>
                {STEP_LAYER_LABELS[step.selectedLayer]} · {sides.join(' → ')} ·{' '}
                {step.repetitions === undefined ? '횟수 미지정' : `${step.repetitions}회`}
                {step.sets === undefined ? '' : ` × ${step.sets}세트`} · 설명{' '}
                {timing.explanationSec}초 · 전환 {timing.transitionSec}초
                {step.customSpringOverride ? ` · 스프링 메모 ${step.customSpringOverride}` : ''}
                {step.locked ? ' · 단계 고정' : ''}
              </span>
            )}
            {step.instructorNote && <p>{step.instructorNote}</p>}
          </li>
        ))}
      </ol>
      {snapshot.criteriaSnapshot && (
        <details>
          <summary>저장한 수업 조건</summary>
          <dl className="dated-planning-condition-record">
            {Object.entries(snapshot.criteriaSnapshot)
              .filter(([, value]) => value !== undefined)
              .map(([key, value]) => {
                const labels: Record<string, string> = {
                  apparatus: '기구 분류',
                  ownedApparatus: '보유 기구',
                  availableEquipment: '사용 가능 기구',
                  planningGoals: '수업 목표',
                  instructorObservations: '강사 관찰 항목',
                  level: '선택 난이도',
                  focusPreset: '운동 부위',
                  preferredProps: '선택 소도구',
                  excludeDaysWindow: '최근 수업 제외 일수',
                  targetGroupId: '연결한 반',
                  targetMinutes: '목표 시간(분)',
                  restMinutes: '휴식 시간(분)',
                  defaultLayer: '기본 변형',
                };
                return (
                  <div key={key}>
                    <dt>{labels[key] ?? key}</dt>
                    <dd>{Array.isArray(value) ? value.join(' · ') || '없음' : String(value)}</dd>
                  </div>
                );
              })}
          </dl>
        </details>
      )}
    </div>
  );
}

function stepSignature(step?: Readonly<SequenceStep>) {
  if (!step) return '';
  return JSON.stringify([
    step.kind,
    step.exerciseId,
    step.durationMin,
    step.selectedLayer,
    step.customSpringOverride,
    step.explanationSec,
    step.transitionSec,
    step.repetitions,
    step.sets,
    step.sideMode,
    step.instructorNote,
    step.locked,
  ]);
}

export const DATED_PLANNING_DRAFT_STORAGE_KEY = 'pf_dated_planning_draft_v1';

interface DatedPlanningDraftEntry {
  classId: string;
  originalDate: string;
  sequenceId: string;
  revisionSequenceId: string;
}

type DatedPlanningDraftMap = Record<string, DatedPlanningDraftEntry>;

function readDatedPlanningDraftMap(): DatedPlanningDraftMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(DATED_PLANNING_DRAFT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as DatedPlanningDraftMap;
  } catch {
    return {};
  }
}

function readDatedPlanningDraft(
  target: OccurrenceIdentity | null,
  savedSequences: readonly SavedSequence[],
): { sequenceId: string; revisionSequenceId: string } | null {
  if (!target) return null;
  const map = readDatedPlanningDraftMap();
  const planKey = getDatedPlanKey(target.classId, target.originalDate);
  const colonKey = `${target.classId}:${target.originalDate}`;
  const plusKey = `${target.classId}+${target.originalDate}`;
  const direct =
    map[planKey] ??
    map[colonKey] ??
    map[plusKey] ??
    Object.values(map).find(
      (item) =>
        item &&
        typeof item === 'object' &&
        item.classId === target.classId &&
        item.originalDate === target.originalDate,
    );
  if (!direct || typeof direct !== 'object') return null;
  const validSequenceId =
    typeof direct.sequenceId === 'string' &&
    savedSequences.some((item) => item.id === direct.sequenceId)
      ? direct.sequenceId
      : '';
  const validRevisionSequenceId =
    typeof direct.revisionSequenceId === 'string' &&
    savedSequences.some((item) => item.id === direct.revisionSequenceId)
      ? direct.revisionSequenceId
      : '';
  if (!validSequenceId && !validRevisionSequenceId) return null;
  return {
    sequenceId: validSequenceId,
    revisionSequenceId: validRevisionSequenceId,
  };
}

function writeDatedPlanningDraft(
  target: OccurrenceIdentity,
  draft: { sequenceId: string; revisionSequenceId: string },
) {
  if (typeof window === 'undefined') return;
  try {
    const map = readDatedPlanningDraftMap();
    const planKey = getDatedPlanKey(target.classId, target.originalDate);
    const colonKey = `${target.classId}:${target.originalDate}`;
    const plusKey = `${target.classId}+${target.originalDate}`;
    if (!draft.sequenceId && !draft.revisionSequenceId) {
      delete map[planKey];
      delete map[colonKey];
      delete map[plusKey];
    } else {
      map[planKey] = {
        classId: target.classId,
        originalDate: target.originalDate,
        sequenceId: draft.sequenceId,
        revisionSequenceId: draft.revisionSequenceId,
      };
    }
    if (Object.keys(map).length === 0) {
      window.sessionStorage.removeItem(DATED_PLANNING_DRAFT_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(DATED_PLANNING_DRAFT_STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore sessionStorage errors in restricted environments.
  }
}

function clearDatedPlanningDraft(target: OccurrenceIdentity | null) {
  if (!target || typeof window === 'undefined') return;
  try {
    const map = readDatedPlanningDraftMap();
    const planKey = getDatedPlanKey(target.classId, target.originalDate);
    const colonKey = `${target.classId}:${target.originalDate}`;
    const plusKey = `${target.classId}+${target.originalDate}`;
    delete map[planKey];
    delete map[colonKey];
    delete map[plusKey];
    for (const [key, value] of Object.entries(map)) {
      if (
        value &&
        typeof value === 'object' &&
        value.classId === target.classId &&
        value.originalDate === target.originalDate
      ) {
        delete map[key];
      }
    }
    if (Object.keys(map).length === 0) {
      window.sessionStorage.removeItem(DATED_PLANNING_DRAFT_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(DATED_PLANNING_DRAFT_STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore sessionStorage errors in restricted environments.
  }
}

/** One bounded local planner. All writes are explicit callbacks owned by the schedule view. */
export function DatedSequencePlanningDialog(props: DatedSequencePlanningDialogProps) {
  const {
    onClose,
    schedule,
    savedSequences,
    exercises,
    planning,
    onAssign,
    onSetState,
    onPreviewWeekCopy,
    onCopyWeek,
    onLoadDraft,
  } = props;
  const assignments = planning?.assignments ?? EMPTY_ASSIGNMENTS;
  const initialRestoredDraft = useMemo(() => {
    const target = props.initialOccurrence ?? null;
    if (!target) return null;
    const restored = readDatedPlanningDraft(target, savedSequences);
    if (!restored) return null;
    const hasExistingAssignment = assignments.some(
      (item) => item.classId === target.classId && item.originalDate === target.originalDate,
    );
    const nextSequenceId = !hasExistingAssignment ? restored.sequenceId : '';
    const nextRevisionSequenceId = hasExistingAssignment ? restored.revisionSequenceId : '';
    if (!nextSequenceId && !nextRevisionSequenceId) return null;
    return {
      sequenceId: nextSequenceId,
      revisionSequenceId: nextRevisionSequenceId,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [selectedDate, setSelectedDate] = useState(
    isScheduleDate(props.initialDate) ? props.initialDate : localScheduleDate(),
  );
  const [mode, setMode] = useState<ViewMode>(props.initialMode ?? 'week');
  const [occurrenceFilter, setOccurrenceFilter] = useState<OccurrenceFilter>('all');
  const [identity, setIdentity] = useState<OccurrenceIdentity | null>(
    props.initialOccurrence ?? null,
  );
  const [sequenceId, setSequenceId] = useState(() => initialRestoredDraft?.sequenceId ?? '');
  const [feedback, setFeedback] = useState<ActionResult | null>(null);
  const [loadConfirmed, setLoadConfirmed] = useState(false);
  const [revisionSequenceId, setRevisionSequenceId] = useState(
    () => initialRestoredDraft?.revisionSequenceId ?? '',
  );
  const [draftRestored, setDraftRestored] = useState(() => Boolean(initialRestoredDraft));
  const [planningStep, setPlanningStep] = useState<1 | 2 | 3>(() =>
    props.initialOccurrence ? 3 : 1,
  );
  const [lastCopyOutcome, setLastCopyOutcome] = useState<LastWeekCopyOutcome | null>(null);
  const [lastReplaceOutcome, setLastReplaceOutcome] = useState<LastReplaceOutcome | null>(null);
  const hasUserChangedDraftRef = useRef(false);
  const pendingDetailFocusRef = useRef(!!props.initialOccurrence);
  const inFlightActionRef = useRef(false);
  const lastCommittedKeyRef = useRef<string | null>(null);
  const occurrenceTriggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const assignSelectRef = useRef<HTMLSelectElement | null>(null);
  const editDraftBtnRef = useRef<HTMLButtonElement | null>(null);
  const revisionDiffBtnRef = useRef<HTMLButtonElement | null>(null);
  const previewCopyBtnRef = useRef<HTMLButtonElement | null>(null);
  const [revisionPreview, setRevisionPreview] = useState<{
    assignmentId: string;
    sequenceId: string;
    expectedUpdatedAt: string;
    expectedOccurrenceSnapshot: DatedPlanOccurrenceSnapshot;
    expectedSourceFingerprint: string;
    context: string;
    snapshot: SavedSequence;
    warnings: string[];
  } | null>(null);
  const [priorVersionIndex, setPriorVersionIndex] = useState<number | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const calendarScrollRef = useRef<HTMLDivElement>(null);
  const occurrencesRef = useRef<HTMLElement>(null);
  const detailRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDetailsElement>(null);
  const calendarFocusTarget = useRef<string | null>(null);
  const calendarHelpId = useId();

  useEffect(() => {
    const date = calendarFocusTarget.current;
    if (mode !== 'month' || !date) return;
    const button = contentRef.current?.querySelector<HTMLButtonElement>(
      `[data-planning-date="${date}"]`,
    );
    if (button) {
      calendarFocusTarget.current = null;
      button.focus();
      button.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  }, [selectedDate, mode]);

  useEffect(() => {
    if (!identity || !hasUserChangedDraftRef.current) return;
    writeDatedPlanningDraft(identity, {
      sequenceId,
      revisionSequenceId,
    });
  }, [identity, sequenceId, revisionSequenceId]);

  useEffect(() => {
    if (!pendingDetailFocusRef.current || !identity || !detailRef.current) return;
    pendingDetailFocusRef.current = false;
    focusLessonDetails(detailRef.current);
  }, [identity]);

  const closing = useRef(false);
  const [copyPreview, setCopyPreview] = useState<{
    result: CopyPreview;
    context: string;
    source: string;
    target: string;
  } | null>(null);

  const month = planningCalendarMonth(selectedDate);
  const start =
    mode === 'month'
      ? month.start
      : mode === 'week'
        ? scheduleWeekStart(selectedDate)
        : selectedDate;
  const rawEnd = mode === 'month' ? month.end : mode === 'week' ? addScheduleDays(start, 6) : start;
  const end = rawEnd > '2199-12-31' ? '2199-12-31' : rawEnd;
  const rows = useMemo(
    () => expandInstructorSchedule(schedule, start, end),
    [schedule, start, end],
  );
  const byKey = useMemo(
    () =>
      new Map(assignments.map((item) => [getDatedPlanKey(item.classId, item.originalDate), item])),
    [assignments],
  );
  const calendarDays = useMemo<ReturnType<typeof summarizePlanningCalendar>>(
    () =>
      mode === 'month'
        ? summarizePlanningCalendar({
            monthDate: month.start,
            rows,
            schedule,
            planning,
            sequences: savedSequences,
            exercises,
          })
        : new Map(),
    [mode, month.start, rows, schedule, planning, savedSequences, exercises],
  );
  const context = useMemo(() => JSON.stringify([schedule, planning]), [schedule, planning]);
  const currentKey = identity ? getDatedPlanKey(identity.classId, identity.originalDate) : null;
  const assignment = currentKey ? byKey.get(currentKey) : undefined;
  const selectedSequence = useMemo(
    () => savedSequences.find((item) => item.id === sequenceId),
    [savedSequences, sequenceId],
  );
  const revisionCandidate = savedSequences.find((item) => item.id === revisionSequenceId);
  const revisionContext = useMemo(
    () => JSON.stringify([assignment, revisionCandidate, schedule, exercises]),
    [assignment, revisionCandidate, schedule, exercises],
  );
  const revisionStale =
    !!revisionPreview &&
    (revisionPreview.context !== revisionContext ||
      revisionPreview.assignmentId !== assignment?.id ||
      revisionPreview.sequenceId !== revisionSequenceId);
  const priorVersions = assignment?.priorVersions ?? [];
  const resolved = identity
    ? resolveDatedPlanOccurrence(schedule, identity.classId, identity.originalDate)
    : null;
  const occurrence = resolved?.occurrence;
  const exercisesById = useMemo(
    () => new Map(exercises.map((exercise) => [exercise.id, exercise])),
    [exercises],
  );
  const assignmentAnalytics = useMemo(
    () =>
      assignment
        ? computeSessionChainAndTransitionAnalytics({
            steps: assignment.sequenceSnapshot.steps,
            exercisesById,
          })
        : null,
    [assignment, exercisesById],
  );
  const revisionPreviewAnalytics = useMemo(
    () =>
      revisionPreview
        ? computeSessionChainAndTransitionAnalytics({
            steps: revisionPreview.snapshot.steps,
            exercisesById,
          })
        : null,
    [revisionPreview, exercisesById],
  );
  const copyPreviewWeeklyAnalytics = useMemo(() => {
    if (!copyPreview || !copyPreview.result.success) return null;
    return summarizeWeekCopyProposalsChainEfficiency(copyPreview.result.proposals, exercisesById);
  }, [copyPreview, exercisesById]);
  const occurrenceCarryover = useMemo(() => {
    if (!identity || !occurrence) return null;
    if (!props.historyLogs || props.historyLogs.length === 0) return null;
    const baseClass = schedule.classes.find((cls) => cls.id === identity.classId);
    return resolveScheduledGroupChainCarryoverBadge({
      classTitle: baseClass?.title ?? occurrence.title,
      participantAlias: baseClass?.participantAlias ?? occurrence.participantAlias,
      linkedSequenceId: baseClass?.linkSavedSequenceId,
      classGroups: props.classGroups ?? [],
      historyLogs: props.historyLogs,
      exercisesById,
      sampleHistoryIds: props.sampleHistoryIds,
    });
  }, [
    identity,
    occurrence,
    props.historyLogs,
    props.classGroups,
    props.sampleHistoryIds,
    schedule.classes,
    exercisesById,
  ]);
  const fitBySequenceId = useMemo(() => {
    const map = new Map<string, SequenceCarryoverCompensationFit>();
    if (!occurrenceCarryover) return map;
    for (const seq of savedSequences) {
      const seqAnalytics = computeSessionChainAndTransitionAnalytics({
        steps: seq.steps,
        exercisesById,
      });
      map.set(
        seq.id,
        evaluateSequenceCarryoverCompensationFit({
          carryover: occurrenceCarryover,
          sequenceAnalytics: seqAnalytics,
        }),
      );
    }
    return map;
  }, [occurrenceCarryover, savedSequences, exercisesById]);
  const selectedSequenceFit = sequenceId ? (fitBySequenceId.get(sequenceId) ?? null) : null;
  const revisionCandidateFit = revisionSequenceId
    ? (fitBySequenceId.get(revisionSequenceId) ?? null)
    : null;
  const selectedSequenceWarnings = useMemo(() => {
    if (!selectedSequence || !occurrence || resolved?.status !== 'scheduled') return [];
    return getSchedulePlanWarnings(
      {
        ...occurrence,
        linkSavedSequenceId: selectedSequence.id,
      },
      schedule,
      [selectedSequence],
      exercises,
    );
  }, [selectedSequence, occurrence, resolved?.status, schedule, exercises]);
  const contextMatches =
    !!assignment &&
    !!occurrence &&
    assignment.occurrenceSnapshot.date === occurrence.date &&
    assignment.occurrenceSnapshot.startTime === occurrence.startTime &&
    assignment.occurrenceSnapshot.endTime === occurrence.endTime &&
    assignment.occurrenceSnapshot.locationId === occurrence.locationId;
  const canUseAssignment = resolved?.status === 'scheduled' && contextMatches;
  const canReviseAssignment =
    resolved?.status === 'scheduled' &&
    !!occurrence &&
    priorVersions.length < DATED_PLAN_PRIOR_VERSION_LIMIT;
  const warnings = useMemo(
    () => (assignment ? getDatedPlanWarnings({ assignment, schedule, exercises }) : []),
    [assignment, schedule, exercises],
  );
  const unresolved = useMemo(
    () =>
      assignments.filter(
        (item) =>
          resolveDatedPlanOccurrence(schedule, item.classId, item.originalDate).status ===
          'missing',
      ),
    [assignments, schedule],
  );
  const sourceStart = scheduleWeekStart(selectedDate);
  const sourceEndRaw = addScheduleDays(sourceStart, 6);
  const sourceEnd = sourceEndRaw > '2199-12-31' ? '2199-12-31' : sourceEndRaw;
  const targetStart = addScheduleDays(sourceStart, 7);
  const targetEnd = addScheduleDays(targetStart, 6);
  const copyRangeValid =
    isScheduleDate(sourceStart) && isScheduleDate(targetStart) && isScheduleDate(targetEnd);
  const previewStale =
    !!copyPreview &&
    (copyPreview.context !== context ||
      copyPreview.source !== sourceStart ||
      copyPreview.target !== targetStart);

  const sourceWeekRows = useMemo(
    () =>
      mode === 'week'
        ? rows
        : isScheduleDate(sourceStart) && isScheduleDate(sourceEnd)
          ? expandInstructorSchedule(schedule, sourceStart, sourceEnd)
          : [],
    [mode, rows, schedule, sourceStart, sourceEnd],
  );
  const sourceWeekScheduledCount = useMemo(
    () => sourceWeekRows.filter((row) => row.status === 'scheduled').length,
    [sourceWeekRows],
  );
  const sourceWeekPlannedCount = useMemo(
    () =>
      sourceWeekRows.filter(
        (row) =>
          row.status === 'scheduled' && byKey.has(getDatedPlanKey(row.classId, row.originalDate)),
      ).length,
    [sourceWeekRows, byKey],
  );
  const targetWeekExistingCount = useMemo(() => {
    if (!copyRangeValid) return 0;
    const targetRows = expandInstructorSchedule(schedule, targetStart, targetEnd);
    return targetRows.filter((row) => byKey.has(getDatedPlanKey(row.classId, row.originalDate)))
      .length;
  }, [copyRangeValid, schedule, targetStart, targetEnd, byKey]);

  const shownRows = mode === 'month' ? rows.filter((row) => row.date === selectedDate) : rows;
  const unassignedScheduledCount = useMemo(
    () =>
      shownRows.filter(
        (row) =>
          row.status === 'scheduled' && !byKey.has(getDatedPlanKey(row.classId, row.originalDate)),
      ).length,
    [shownRows, byKey],
  );
  const showOccurrenceFilter =
    shownRows.length > 1 &&
    (occurrenceFilter === 'unassigned' ||
      (unassignedScheduledCount > 0 && unassignedScheduledCount < shownRows.length));
  const visibleRows = useMemo(
    () =>
      occurrenceFilter === 'unassigned'
        ? shownRows.filter(
            (row) =>
              row.status === 'scheduled' &&
              !byKey.has(getDatedPlanKey(row.classId, row.originalDate)),
          )
        : shownRows,
    [shownRows, occurrenceFilter, byKey],
  );

  const stepDetails = useMemo(
    () =>
      assignment?.sequenceSnapshot.steps.map((step) => {
        const exercise = exercises.find((item) => item.id === step.exerciseId);
        const rest = isRestStep(step);
        return {
          step,
          rest,
          timing: getStepTiming(step, exercise),
          name: exercise?.nameKo ?? '동작 정보 없음',
          sides: rest
            ? []
            : !exercise && !step.sideMode
              ? ['좌우 정보 없음']
              : getStepSideLabels(step, exercise),
        };
      }) ?? [],
    [assignment, exercises],
  );
  const snapshotTotal = stepDetails.reduce((sum, row) => sum + row.timing.totalSec, 0);
  const snapshotRest = stepDetails.reduce(
    (sum, row) => sum + (row.rest ? row.timing.totalSec : 0),
    0,
  );
  const revisedSteps = useMemo(
    () => (revisionPreview ? describePlanSteps(revisionPreview.snapshot.steps, exercises) : []),
    [revisionPreview, exercises],
  );
  const revisedTotal = revisedSteps.reduce((sum, row) => sum + row.timing.totalSec, 0);
  const revisedRest = revisedSteps.reduce(
    (sum, row) => sum + (row.rest ? row.timing.totalSec : 0),
    0,
  );
  const changedStepPositions = Array.from(
    { length: Math.max(stepDetails.length, revisedSteps.length) },
    (_, index) => index,
  ).filter(
    (index) => stepSignature(stepDetails[index]?.step) !== stepSignature(revisedSteps[index]?.step),
  );
  const locationName = (id: string) =>
    schedule.locations.find((item) => item.id === id)?.alias ?? '장소 정보 없음';

  const activeCopyOutcome =
    !copyPreview &&
    lastCopyOutcome &&
    lastCopyOutcome.source === sourceStart &&
    lastCopyOutcome.target === targetStart
      ? lastCopyOutcome
      : null;

  const effectiveCopySummary = useMemo<EffectiveCopySummary>(() => {
    if (!activeCopyOutcome) {
      return {
        status: 'zero-copied',
        copied: [],
        skipped: [],
        unconfirmed: [],
      };
    }
    const didPlanningUpdate = assignments !== activeCopyOutcome.preCopyAssignments;
    const baseSkippedList = activeCopyOutcome.reportedSkipped ?? activeCopyOutcome.skipped;
    const seenSkipPairs = new Set<string>();
    const skippedKeys = new Set<string>();
    const mergedSkipped: DatedWeekCopySkip[] = [];
    for (const item of baseSkippedList) {
      const pair = `${item.key}::${item.code}`;
      if (seenSkipPairs.has(pair)) continue;
      seenSkipPairs.add(pair);
      skippedKeys.add(item.key);
      mergedSkipped.push(item);
    }

    if (!didPlanningUpdate && activeCopyOutcome.reportedAdded !== 0) {
      return {
        status: 'pending-props',
        copied: [],
        skipped: mergedSkipped,
        unconfirmed: activeCopyOutcome.committedProposals.map((proposal) => ({
          key: getDatedPlanKey(proposal.classId, proposal.originalDate),
          classId: proposal.classId,
          originalDate: proposal.originalDate,
          date: proposal.occurrenceSnapshot.date,
          startTime: proposal.occurrenceSnapshot.startTime,
          locationId: proposal.occurrenceSnapshot.locationId,
          sequenceTitle: proposal.sequenceSnapshot.title,
        })),
      };
    }

    const candidateCopied: VerifiedCopiedItem[] = [];
    if (didPlanningUpdate && activeCopyOutcome.reportedAdded !== 0) {
      for (const proposal of activeCopyOutcome.committedProposals) {
        const proposalInTargetRange =
          proposal.occurrenceSnapshot.date >= activeCopyOutcome.target &&
          proposal.occurrenceSnapshot.date <= activeCopyOutcome.targetEnd;
        if (!proposalInTargetRange) continue;
        const key = getDatedPlanKey(proposal.classId, proposal.originalDate);
        if (activeCopyOutcome.preCopyKeys.has(key) || skippedKeys.has(key)) continue;
        const actual = byKey.get(key);
        if (!actual || activeCopyOutcome.preCopyIds.has(actual.id)) continue;
        const actualMatchesProposal =
          actual.classId === proposal.classId &&
          actual.originalDate === proposal.originalDate &&
          actual.occurrenceSnapshot.date >= activeCopyOutcome.target &&
          actual.occurrenceSnapshot.date <= activeCopyOutcome.targetEnd &&
          actual.sourceSequenceId === proposal.sourceSequenceId &&
          actual.sourceSequenceUpdatedAt === proposal.sourceSequenceUpdatedAt;
        if (!actualMatchesProposal) continue;
        candidateCopied.push({
          key,
          classId: actual.classId,
          originalDate: actual.originalDate,
          date: actual.occurrenceSnapshot.date,
          startTime: actual.occurrenceSnapshot.startTime,
          locationId: actual.occurrenceSnapshot.locationId,
          sequenceTitle: actual.sequenceSnapshot.title,
          createdAt: actual.createdAt,
        });
      }
    }

    const verifiedCopied =
      activeCopyOutcome.reportedAdded !== null &&
      candidateCopied.length > activeCopyOutcome.reportedAdded
        ? [...candidateCopied]
            .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
            .slice(0, activeCopyOutcome.reportedAdded)
        : candidateCopied;
    const verifiedCopiedKeys = new Set(verifiedCopied.map((item) => item.key));
    const unconfirmed: UnconfirmedCopyProposal[] = [];

    for (const proposal of activeCopyOutcome.committedProposals) {
      const key = getDatedPlanKey(proposal.classId, proposal.originalDate);
      if (verifiedCopiedKeys.has(key) || skippedKeys.has(key)) continue;
      const targetResolution = resolveDatedPlanOccurrence(
        schedule,
        proposal.classId,
        proposal.originalDate,
      );
      if (byKey.has(key)) {
        skippedKeys.add(key);
        mergedSkipped.push({ key, code: 'already-assigned' });
      } else if (!targetResolution.occurrence) {
        skippedKeys.add(key);
        mergedSkipped.push({ key, code: 'target-missing' });
      } else if (targetResolution.status !== 'scheduled') {
        skippedKeys.add(key);
        mergedSkipped.push({ key, code: 'target-inactive' });
      } else if (
        targetResolution.occurrence.date < activeCopyOutcome.target ||
        targetResolution.occurrence.date > activeCopyOutcome.targetEnd
      ) {
        skippedKeys.add(key);
        mergedSkipped.push({ key, code: 'target-outside-week' });
      } else {
        unconfirmed.push({
          key,
          classId: proposal.classId,
          originalDate: proposal.originalDate,
          date: proposal.occurrenceSnapshot.date,
          startTime: proposal.occurrenceSnapshot.startTime,
          locationId: proposal.occurrenceSnapshot.locationId,
          sequenceTitle: proposal.sequenceSnapshot.title,
        });
      }
    }

    const status: CopyOutcomeStatus =
      verifiedCopied.length === 0
        ? 'zero-copied'
        : verifiedCopied.length < activeCopyOutcome.committedProposals.length
          ? 'partial-copied'
          : 'all-copied';

    return {
      status,
      copied: verifiedCopied,
      skipped: mergedSkipped,
      unconfirmed,
    };
  }, [activeCopyOutcome, assignments, byKey, schedule]);

  const activeReplaceOutcome =
    identity &&
    lastReplaceOutcome &&
    lastReplaceOutcome.classId === identity.classId &&
    lastReplaceOutcome.originalDate === identity.originalDate
      ? lastReplaceOutcome
      : null;

  function runSingleCommit<T extends ActionResult>(commitKey: string, action: () => T): T | null {
    if (inFlightActionRef.current || lastCommittedKeyRef.current === commitKey) {
      return null;
    }
    inFlightActionRef.current = true;
    try {
      const result = action();
      if (result.success) {
        lastCommittedKeyRef.current = commitKey;
      }
      return result;
    } finally {
      inFlightActionRef.current = false;
    }
  }

  function closeOnce() {
    if (closing.current) return;
    closing.current = true;
    onClose();
  }

  function navigatePlanningStep(nextStep: 1 | 2 | 3) {
    setPlanningStep(nextStep);
    const behavior = getScrollBehavior();
    if (nextStep === 1) {
      if (mode === 'month' && calendarScrollRef.current) {
        calendarScrollRef.current.scrollIntoView?.({ behavior, block: 'nearest' });
        const activeDateBtn =
          calendarScrollRef.current.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
        (activeDateBtn ?? calendarScrollRef.current).focus();
        return;
      }
      if (toolbarRef.current) {
        toolbarRef.current.scrollIntoView?.({ behavior, block: 'nearest' });
        const focusTarget = toolbarRef.current.querySelector<HTMLElement>('input[type="date"]');
        (focusTarget ?? toolbarRef.current).focus();
      }
      return;
    }
    if (nextStep === 2) {
      if (occurrencesRef.current) {
        occurrencesRef.current.scrollIntoView?.({ behavior, block: 'nearest' });
        const firstOccurrenceBtn =
          occurrencesRef.current.querySelector<HTMLButtonElement>(
            `article[data-date="${selectedDate}"] button:not(:disabled)`,
          ) ??
          occurrencesRef.current.querySelector<HTMLButtonElement>(
            'article button:not(:disabled)',
          ) ??
          occurrencesRef.current.querySelector<HTMLButtonElement>('button:not(:disabled)');
        (firstOccurrenceBtn ?? occurrencesRef.current).focus();
      }
      return;
    }
    if (detailRef.current) {
      focusLessonDetails(detailRef.current);
      return;
    }
    if (copyRef.current) {
      copyRef.current.scrollIntoView?.({ behavior, block: 'nearest' });
      const copySummary = copyRef.current.querySelector<HTMLElement>(
        'summary, button:not(:disabled)',
      );
      (copySummary ?? copyRef.current).focus();
    }
  }

  function selectDate(date: string) {
    if (!isScheduleDate(date)) {
      setFeedback({
        success: false,
        message: '날짜는 1900년부터 2199년까지 선택해 주세요.',
      });
      return;
    }
    hasUserChangedDraftRef.current = false;
    lastCommittedKeyRef.current = null;
    setDraftRestored(false);
    setSelectedDate(date);
    setPlanningStep(2);
    setOccurrenceFilter('all');
    setIdentity(null);
    setSequenceId('');
    setLoadConfirmed(false);
    setRevisionSequenceId('');
    setRevisionPreview(null);
    setPriorVersionIndex(null);
    setLastReplaceOutcome(null);
    setFeedback(null);
  }

  function switchMode(nextMode: ViewMode) {
    setMode(nextMode);
    setOccurrenceFilter('all');
    setFeedback(null);
  }

  function navigate(direction: -1 | 1) {
    if (mode !== 'month')
      return selectDate(addScheduleDays(selectedDate, direction * (mode === 'week' ? 7 : 1)));
    const next = shiftPlanningCalendarMonth(selectedDate, direction);
    if (next) selectDate(next);
    else
      setFeedback({
        success: false,
        message: '날짜는 1900년부터 2199년까지 선택해 주세요.',
      });
  }

  function openSelectedScheduleDate() {
    if (!props.onOpenScheduleDate || closing.current) return;
    const dialog = contentRef.current?.closest<HTMLDialogElement>('dialog');
    // Native close restores the opener while it is still mounted. The parent focuses the day after rendering it.
    if (dialog?.open) dialog.close();
    closeOnce();
    props.onOpenScheduleDate(selectedDate);
  }

  function selectOccurrence(row: OccurrenceIdentity) {
    const current = resolveDatedPlanOccurrence(schedule, row.classId, row.originalDate).occurrence;
    if (current) setSelectedDate(current.date);
    const existing = byKey.get(getDatedPlanKey(row.classId, row.originalDate));
    const restored = readDatedPlanningDraft(row, savedSequences);
    const restoredSequenceId = !existing ? (restored?.sequenceId ?? '') : '';
    const restoredRevisionSequenceId = existing ? (restored?.revisionSequenceId ?? '') : '';
    hasUserChangedDraftRef.current = false;
    pendingDetailFocusRef.current = true;
    lastCommittedKeyRef.current = null;
    setIdentity({ classId: row.classId, originalDate: row.originalDate });
    setSequenceId(restoredSequenceId);
    setLoadConfirmed(false);
    setRevisionSequenceId(restoredRevisionSequenceId);
    setDraftRestored(Boolean(restoredSequenceId || restoredRevisionSequenceId));
    setPlanningStep(3);
    setRevisionPreview(null);
    setPriorVersionIndex(null);
    setLastReplaceOutcome(null);
    setFeedback(null);
  }

  function closeOccurrenceDetail() {
    const triggerKey = identity ? getDatedPlanKey(identity.classId, identity.originalDate) : null;
    hasUserChangedDraftRef.current = false;
    setIdentity(null);
    setSequenceId('');
    setLoadConfirmed(false);
    setRevisionSequenceId('');
    setRevisionPreview(null);
    setPriorVersionIndex(null);
    setLastReplaceOutcome(null);
    setDraftRestored(false);
    setPlanningStep(2);
    if (triggerKey) {
      const triggerBtn = occurrenceTriggerRefs.current.get(triggerKey);
      if (triggerBtn?.isConnected) {
        triggerBtn.focus();
      }
    }
  }

  function cancelSequenceDraftSelection() {
    hasUserChangedDraftRef.current = false;
    lastCommittedKeyRef.current = null;
    setSequenceId('');
    setDraftRestored(false);
    clearDatedPlanningDraft(identity);
    assignSelectRef.current?.focus();
  }

  function describeKey(key: string) {
    try {
      const [classId, originalDate] = JSON.parse(key) as [string, string];
      return `${schedule.classes.find((item) => item.id === classId)?.title ?? '원본 수업 없음'} · ${originalDate}`;
    } catch {
      return '회차 정보 확인 필요';
    }
  }

  const nextActionText =
    planningStep === 1
      ? '기간과 날짜를 고르세요.'
      : planningStep === 2
        ? '준비할 수업을 고르세요.'
        : identity
          ? assignment
            ? '이 날짜에 저장한 수업안을 확인하세요.'
            : '저장한 수업을 선택해 사본을 만드세요.'
          : '다음 주로 복사할 내용을 확인하세요.';

  return (
    <LightDismissDialog
      open
      onClose={closeOnce}
      title="주간·월간 수업 계획"
      maxWidth="920px"
      className="dated-planning-dialog"
    >
      <div className="dated-planning" ref={contentRef}>
        <nav
          className="dated-planning-step-guide"
          aria-label="수업 준비 순서"
          data-testid="dated-planning-step-guide"
        >
          <button
            type="button"
            className="pf-step-nav-btn"
            aria-label="이전 단계"
            disabled={planningStep === 1}
            onClick={() => navigatePlanningStep(planningStep === 3 ? 2 : 1)}
          >
            <ChevronLeft size={18} aria-hidden />
          </button>
          <ol className="pf-step-guide-list">
            {(
              [
                { step: 1, label: '날짜' },
                { step: 2, label: '수업' },
                { step: 3, label: identity ? '수업안' : '주간 복사' },
              ] as const
            ).map((item) => (
              <li key={item.step}>
                <button
                  type="button"
                  aria-current={planningStep === item.step ? 'step' : undefined}
                  aria-label={item.step + ' ' + item.label}
                  className="pf-step-guide-chip"
                  onClick={() => navigatePlanningStep(item.step)}
                >
                  <span aria-hidden>{item.step}</span>
                  {item.label}
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="pf-step-nav-btn"
            aria-label="다음 단계"
            disabled={planningStep === 3}
            onClick={() => navigatePlanningStep(planningStep === 1 ? 2 : 3)}
          >
            <ChevronRight size={18} aria-hidden />
          </button>
          <span className="sr-only" data-testid="dated-planning-next-action" aria-live="polite">
            {nextActionText}
          </span>
        </nav>

        <div className="dated-planning-toolbar" ref={toolbarRef} tabIndex={-1}>
          <div role="group" aria-label="계획 기간 보기" className="dated-planning-modes">
            {(['day', 'week', 'month'] as const).map((value) => (
              <button
                type="button"
                key={value}
                aria-pressed={mode === value}
                onClick={() => switchMode(value)}
              >
                {{ day: '일간', week: '주간', month: '월간' }[value]}
              </button>
            ))}
          </div>
          <select
            className="planning-view-picker"
            aria-label="보기 단위"
            value={mode}
            onChange={(event) => switchMode(event.target.value as ViewMode)}
          >
            <option value="day">일간</option>
            <option value="week">주간</option>
            <option value="month">월간</option>
          </select>
          <div className="dated-planning-date-nav">
            <button type="button" aria-label="계획 이전 기간" onClick={() => navigate(-1)}>
              <ChevronLeft size={18} />
            </button>
            <label>
              <span className="sr-only">계획 기준 날짜</span>
              <input
                type="date"
                min="1900-01-01"
                max="2199-12-31"
                value={selectedDate}
                onChange={(event) => selectDate(event.target.value)}
              />
            </label>
            <button type="button" aria-label="계획 다음 기간" onClick={() => navigate(1)}>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        <p className="dated-planning-range">
          {start} – {end} · 예정 {rows.filter((row) => row.status === 'scheduled').length}회
        </p>
        {feedback && (
          <p role={feedback.success ? 'status' : 'alert'} className="dated-planning-feedback">
            {feedback.message}
          </p>
        )}

        {mode === 'month' && (
          <p id={calendarHelpId} className="sr-only">
            날짜에서 방향키로 이동하고 Home·End로 주의 처음·끝, PageUp·PageDown으로 월을 바꿉니다.
          </p>
        )}
        {mode === 'month' && (
          <div
            className="dated-planning-calendar-scroll"
            role="region"
            aria-label="월간 계획 날짜 선택"
            tabIndex={0}
            ref={calendarScrollRef}
          >
            <div
              className="dated-planning-calendar"
              aria-label={`${selectedDate.slice(0, 4)}년 ${Number(selectedDate.slice(5, 7))}월`}
            >
              {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                <span key={day} className="dated-planning-weekday">
                  {SCHEDULE_WEEKDAYS[day]}
                </span>
              ))}
              {Array.from({ length: month.leadingDays }, (_, index) => (
                <span key={`blank-${index}`} aria-hidden="true" />
              ))}
              {month.dates.map((date) => {
                const day = calendarDays.get(date) ?? emptyPlanningCalendarDay();
                const planCount = day.prepared + day.draft;
                const statusId = `${calendarHelpId}-${date}`;
                const exceptions = day.cancelled + day.closed + day.moved + day.closures;
                const compactStatus =
                  day.warnings + day.conflicts > 0
                    ? '확인'
                    : exceptions > 0
                      ? '변경'
                      : day.unassigned > 0
                        ? '미정'
                        : day.draft > 0
                          ? '작성'
                          : day.prepared > 0
                            ? '준비'
                            : '';
                return (
                  <button
                    type="button"
                    key={date}
                    data-planning-date={date}
                    data-needs-attention={day.warnings + day.conflicts > 0 || undefined}
                    tabIndex={date === selectedDate ? 0 : -1}
                    aria-pressed={date === selectedDate}
                    aria-current={date === localScheduleDate() ? 'date' : undefined}
                    aria-label={`${date} 예정 ${day.scheduled}회 계획 ${planCount}개`}
                    aria-describedby={`${calendarHelpId} ${statusId}`}
                    aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home End PageUp PageDown"
                    onClick={() => selectDate(date)}
                    onKeyDown={(event) => {
                      const next = planningCalendarKeyDate(date, event.key);
                      if (!next) return;
                      event.preventDefault();
                      calendarFocusTarget.current = next;
                      if (next === selectedDate) {
                        event.currentTarget.focus();
                        calendarFocusTarget.current = null;
                      } else selectDate(next);
                    }}
                  >
                    <strong>{Number(date.slice(8))}</strong>
                    <span className="planning-calendar-count" aria-hidden="true">
                      {day.scheduled > 0
                        ? `${day.scheduled}회`
                        : planCount > 0
                          ? `${planCount}안`
                          : '\u00a0'}
                    </span>
                    {compactStatus && (
                      <span
                        className="planning-calendar-compact-status"
                        data-status={compactStatus}
                        aria-hidden="true"
                      >
                        {compactStatus}
                      </span>
                    )}
                    <span id={statusId} className="sr-only">
                      {describePlanningCalendarDay(day)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <section
          aria-label="계획할 수업 회차"
          className="dated-planning-occurrences"
          ref={occurrencesRef}
          tabIndex={-1}
        >
          <div className="planning-selected-date-heading">
            <h3>{mode === 'month' ? formatScheduleDate(selectedDate) : '수업 목록'}</h3>
            <div className="dated-planning-occurrence-controls">
              {showOccurrenceFilter && (
                <div
                  role="group"
                  aria-label="회차 계획 필터"
                  className="dated-planning-filter-pills"
                >
                  <button
                    type="button"
                    aria-pressed={occurrenceFilter === 'all'}
                    onClick={() => setOccurrenceFilter('all')}
                  >
                    전체 ({shownRows.length})
                  </button>
                  <button
                    type="button"
                    aria-pressed={occurrenceFilter === 'unassigned'}
                    onClick={() => setOccurrenceFilter('unassigned')}
                  >
                    미지정 ({unassignedScheduledCount})
                  </button>
                </div>
              )}
              {props.onOpenScheduleDate && (
                <button type="button" onClick={openSelectedScheduleDate}>
                  일정 보기
                </button>
              )}
            </div>
          </div>
          {mode === 'month' && (
            <p className="planning-selected-summary" aria-label="선택 날짜 준비 요약">
              {describePlanningCalendarDay(
                calendarDays.get(selectedDate) ?? emptyPlanningCalendarDay(),
              )}
            </p>
          )}
          {!shownRows.length && (
            <div className="dated-planning-empty">
              <p>예정된 수업이 없어요. 수업 일정에서 먼저 등록하세요.</p>
              {mode === 'day' && sourceWeekScheduledCount > 0 && (
                <button type="button" onClick={() => switchMode('week')}>
                  이번 주 수업 보기 ({sourceWeekScheduledCount}회)
                </button>
              )}
            </div>
          )}
          {shownRows.length > 0 && visibleRows.length === 0 && (
            <div className="dated-planning-empty">
              <p>이 기간에 예정된 수업은 모두 사본이 있어요.</p>
              <button type="button" onClick={() => setOccurrenceFilter('all')}>
                전체 수업 보기
              </button>
            </div>
          )}
          {visibleRows.map((row) => {
            const rowKey = getDatedPlanKey(row.classId, row.originalDate);
            const existing = byKey.get(rowKey);
            const isSelected =
              identity?.classId === row.classId && identity?.originalDate === row.originalDate;
            return (
              <article
                className={`dated-planning-occurrence dated-planning-occurrence-${row.status}`}
                data-date={row.date}
                data-selected={isSelected ? 'true' : undefined}
                key={row.id}
                aria-label={`${row.date} ${row.title} ${STATUS_LABELS[row.status]}`}
              >
                <div>
                  <div className="dated-planning-title-row">
                    <h4>{row.title}</h4>
                    {isSelected && <span className="dated-planning-selected-badge">선택됨</span>}
                  </div>
                  <p>
                    {formatScheduleDate(row.date)} · {formatScheduleTime(row.startTime)}–
                    {formatScheduleTime(row.endTime)} · {locationName(row.locationId)}
                  </p>
                  {(row.status !== 'scheduled' || row.movedFrom || row.reason) && (
                    <p>
                      {STATUS_LABELS[row.status]}
                      {row.movedFrom ? ` · 원래 ${row.originalDate} 회차` : ''}
                      {row.reason ? ` · ${row.reason}` : ''}
                    </p>
                  )}
                  <p className="dated-planning-occurrence-plan-line">
                    <span
                      className={`dated-planning-state-pill dated-planning-state-pill-${
                        existing ? existing.state : 'unassigned'
                      }`}
                    >
                      {existing
                        ? existing.state === 'prepared'
                          ? '준비 표시'
                          : '작성 중'
                        : '수업안 미정'}
                    </span>
                    {existing ? ` · ${existing.sequenceSnapshot.title}` : ''}
                  </p>
                </div>
                {row.status === 'moved' && row.movedTo ? (
                  <button
                    type="button"
                    ref={(node) => {
                      if (node) occurrenceTriggerRefs.current.set(rowKey, node);
                      else occurrenceTriggerRefs.current.delete(rowKey);
                    }}
                    onClick={() => {
                      selectDate(row.movedTo!);
                      selectOccurrence(row);
                    }}
                  >
                    변경 날짜로 보기
                  </button>
                ) : (
                  <button
                    type="button"
                    ref={(node) => {
                      if (node) occurrenceTriggerRefs.current.set(rowKey, node);
                      else occurrenceTriggerRefs.current.delete(rowKey);
                    }}
                    disabled={row.status !== 'scheduled' && !existing}
                    onClick={() => selectOccurrence(row)}
                  >
                    {existing
                      ? '사본 보기'
                      : row.status === 'scheduled'
                        ? '수업안 선택'
                        : '선택 불가'}
                  </button>
                )}
              </article>
            );
          })}
        </section>

        {identity && (
          <section
            className="dated-planning-detail"
            aria-label="선택한 회차 계획"
            ref={detailRef}
            tabIndex={-1}
          >
            <div className="dated-planning-detail-header">
              <h3>{occurrence?.title ?? '원래 일정이 없는 수업안'}</h3>
              <button
                type="button"
                className="dated-planning-close-detail"
                onClick={closeOccurrenceDetail}
              >
                목록으로
              </button>
            </div>
            <p>
              {occurrence
                ? `${formatScheduleDate(occurrence.date)} · ${occurrence.startTime}–${occurrence.endTime} · ${locationName(occurrence.locationId)}`
                : identity.originalDate}
              {occurrence &&
                identity.originalDate !== occurrence.date &&
                ` · 변경 전 ${identity.originalDate}`}
            </p>
            {draftRestored && (
              <p
                className="dated-planning-draft-restored"
                data-testid="dated-planning-draft-restored"
                aria-live="polite"
              >
                저장하기 전에 고른 수업을 불러왔어요.
              </p>
            )}
            {activeReplaceOutcome && (
              <div
                className="dated-planning-replace-outcome"
                data-testid="dated-planning-replace-outcome"
              >
                <strong>수업안을 바꿨어요</strong>
                <p>
                  ‘{activeReplaceOutcome.previousTitle}’ → ‘
                  {assignment?.sequenceSnapshot.title ?? activeReplaceOutcome.requestedTitle}’ ·
                  이전 수업안은 변경 기록에 남아 있어요. 현재 상태는{' '}
                  {assignment?.state === 'prepared' ? '준비 표시' : '작성 중'}입니다.
                  {activeReplaceOutcome.wasContextRebound
                    ? ' 바뀐 시간과 장소에 맞춰 다시 연결했어요.'
                    : ''}
                </p>
              </div>
            )}
            {resolved?.status !== 'scheduled' && (
              <p className="dated-planning-warning">
                이 수업은{' '}
                {resolved?.status === 'cancelled'
                  ? '취소'
                  : resolved?.status === 'closed'
                    ? '휴무'
                    : '확인 불가'}{' '}
                상태여서 수업안을 수정할 수 없어요.
              </p>
            )}
            {!assignment && resolved?.status === 'scheduled' && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!sequenceId) return;
                  const commitKey = `assign:${identity.classId}:${identity.originalDate}:${sequenceId}:${context}`;
                  const result = runSingleCommit(commitKey, () =>
                    onAssign({
                      sequenceId,
                      classId: identity.classId,
                      originalDate: identity.originalDate,
                      state: 'draft',
                    }),
                  );
                  if (!result) return;
                  setFeedback(result);
                  if (result.success) {
                    hasUserChangedDraftRef.current = false;
                    setDraftRestored(false);
                    clearDatedPlanningDraft(identity);
                  }
                }}
              >
                {occurrenceCarryover && (
                  <div
                    data-testid="dated-planning-prior-chain-banner"
                    data-today-focus-chain={occurrenceCarryover.todayFocusChain}
                    data-prior-anterior-pct={String(occurrenceCarryover.priorAnteriorPct)}
                    data-prior-posterior-pct={String(occurrenceCarryover.priorPosteriorPct)}
                    style={{
                      margin: '8px 0 10px',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      background:
                        occurrenceCarryover.todayFocusChain !== 'balanced' ? '#FDF7F4' : '#EEF3ED',
                      border:
                        occurrenceCarryover.todayFocusChain !== 'balanced'
                          ? '1px solid rgba(156, 74, 50, 0.28)'
                          : '1px solid rgba(30, 70, 54, 0.22)',
                      fontSize: '0.82rem',
                      color:
                        occurrenceCarryover.todayFocusChain !== 'balanced' ? '#9C4A32' : '#1E4636',
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {occurrenceCarryover.matchedGroupName} · {occurrenceCarryover.fullLabelKo}
                  </div>
                )}
                <label>
                  저장한 수업 선택
                  <select
                    ref={assignSelectRef}
                    required
                    disabled={savedSequences.length === 0}
                    value={sequenceId}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      hasUserChangedDraftRef.current = true;
                      lastCommittedKeyRef.current = null;
                      setSequenceId(nextValue);
                      setDraftRestored(false);
                      writeDatedPlanningDraft(identity, {
                        sequenceId: nextValue,
                        revisionSequenceId,
                      });
                    }}
                  >
                    <option value="">수업을 고르세요</option>
                    {savedSequences.map((sequence) => (
                      <option key={sequence.id} value={sequence.id}>
                        {sequence.title} ({sequence.targetMinutes}분 ·{' '}
                        {apparatusLabel(sequence.apparatus)} · Lv {sequence.level})
                      </option>
                    ))}
                  </select>
                </label>
                {occurrenceCarryover && savedSequences.length > 0 && (
                  <div
                    data-testid="dated-planning-sequence-fit-list"
                    role="group"
                    aria-label="지난 수업과 비교한 동작 구성"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      margin: '8px 0 10px',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {savedSequences.map((sequence) => {
                      const fit = fitBySequenceId.get(sequence.id);
                      if (!fit) return null;
                      const picked = sequenceId === sequence.id;
                      return (
                        <button
                          key={sequence.id}
                          type="button"
                          data-testid={`dated-planning-seq-fit-option-${sequence.id}`}
                          aria-pressed={picked}
                          onClick={() => {
                            hasUserChangedDraftRef.current = true;
                            lastCommittedKeyRef.current = null;
                            setSequenceId(sequence.id);
                            setDraftRestored(false);
                            writeDatedPlanningDraft(identity, {
                              sequenceId: sequence.id,
                              revisionSequenceId,
                            });
                          }}
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            padding: '8px 11px',
                            borderRadius: '10px',
                            textAlign: 'left',
                            cursor: 'pointer',
                            background: picked ? '#F4F7F4' : '#FAF8F3',
                            border: picked
                              ? '1.5px solid #1E4636'
                              : '1px solid rgba(28, 27, 24, 0.12)',
                          }}
                        >
                          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1C1B18' }}>
                            {sequence.title}{' '}
                            <small style={{ fontWeight: 500, color: '#585248' }}>
                              (전·후면 {fit.candidateChainRatioKo} · 전환{' '}
                              {fit.candidateEfficiencyScore}점)
                            </small>
                          </span>
                          <span
                            data-testid={`dated-planning-seq-fit-badge-${sequence.id}`}
                            data-fit-score={String(fit.fitScore)}
                            data-fit-grade={fit.fitGrade}
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              padding: '3px 9px',
                              borderRadius: '999px',
                              background:
                                fit.fitGrade === 'optimal'
                                  ? '#EEF3ED'
                                  : fit.fitGrade === 'good'
                                    ? '#F4EFE6'
                                    : '#F6EAE4',
                              color:
                                fit.fitGrade === 'optimal'
                                  ? '#1E4636'
                                  : fit.fitGrade === 'good'
                                    ? '#5B4631'
                                    : '#9C4A32',
                            }}
                          >
                            {fit.fitBadgeKo}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {!savedSequences.length && (
                  <p className="dated-planning-note">수업 만들기에서 수업을 먼저 저장하세요.</p>
                )}
                {selectedSequence && (
                  <div
                    className="dated-planning-candidate-summary"
                    data-testid="dated-planning-candidate-summary"
                  >
                    <p>
                      <strong>{selectedSequence.title}</strong> · 목표{' '}
                      {selectedSequence.targetMinutes}분 · 난이도 {selectedSequence.level} ·{' '}
                      {apparatusLabel(selectedSequence.apparatus)} · 단계{' '}
                      {selectedSequence.steps.length}개
                    </p>
                    {selectedSequenceFit && (
                      <p
                        data-testid="dated-planning-selected-fit-badge"
                        data-fit-score={String(selectedSequenceFit.fitScore)}
                        data-fit-grade={selectedSequenceFit.fitGrade}
                        style={{
                          margin: '6px 0',
                          padding: '6px 10px',
                          borderRadius: '8px',
                          background:
                            selectedSequenceFit.fitGrade === 'optimal'
                              ? '#EEF3ED'
                              : selectedSequenceFit.fitGrade === 'good'
                                ? '#F4EFE6'
                                : '#F6EAE4',
                          color:
                            selectedSequenceFit.fitGrade === 'optimal'
                              ? '#1E4636'
                              : selectedSequenceFit.fitGrade === 'good'
                                ? '#5B4631'
                                : '#9C4A32',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {selectedSequenceFit.fitBadgeKo} · {selectedSequenceFit.summaryKo}
                      </p>
                    )}
                    {selectedSequenceWarnings.length > 0 ? (
                      selectedSequenceWarnings.map((warning) => (
                        <p className="dated-planning-warning" key={warning}>
                          {warning}
                        </p>
                      ))
                    ) : (
                      <p className="dated-planning-note">등록한 시간과 준비물에 맞아요.</p>
                    )}
                  </div>
                )}
                <p className="dated-planning-note">
                  원본을 수정해도 이 날짜에 저장한 사본은 그대로 남아요.
                </p>
                <div className="dated-planning-form-actions">
                  <button
                    type="submit"
                    className="dated-planning-primary-btn"
                    disabled={!sequenceId}
                  >
                    이 날짜에 사본 저장
                  </button>
                  {sequenceId && (
                    <button type="button" onClick={cancelSequenceDraftSelection}>
                      선택 취소
                    </button>
                  )}
                </div>
              </form>
            )}

            {assignment && (
              <>
                <h4>{assignment.sequenceSnapshot.title}</h4>
                <p>
                  <strong>{assignment.state === 'prepared' ? '준비 표시' : '작성 중'}</strong> ·
                  계획 {formatSecondsToMMSS(snapshotTotal)} · 그 안의 휴식{' '}
                  {formatSecondsToMMSS(snapshotRest)}
                </p>
                {assignmentAnalytics && (
                  <p
                    data-testid="dated-planning-assigned-chain-efficiency"
                    data-anterior-pct={String(assignmentAnalytics.anteriorRatioPct)}
                    data-posterior-pct={String(assignmentAnalytics.posteriorRatioPct)}
                    data-efficiency-score={String(assignmentAnalytics.transitionEfficiencyScore)}
                    style={{
                      fontVariantNumeric: 'tabular-nums',
                      fontSize: '0.82rem',
                      color: '#1E4636',
                      fontWeight: 600,
                    }}
                  >
                    예상 전·후면 {assignmentAnalytics.anteriorRatioPct}:
                    {assignmentAnalytics.posteriorRatioPct} · 기구·스프링 전환 효율{' '}
                    {assignmentAnalytics.transitionEfficiencyScore}점 (
                    {assignmentAnalytics.efficiencyGradeKo} · 전환{' '}
                    {assignmentAnalytics.totalTransitionCount}회)
                  </p>
                )}
                <p className="dated-planning-note">
                  준비 완료는 강사가 남긴 표시예요. 동작의 적합성과 리허설 가능 여부는 따로
                  확인하고, 수업을 마친 뒤 진행 기록을 남기세요.
                </p>
                {!contextMatches && (
                  <p>
                    저장 당시 회차: {assignment.occurrenceSnapshot.date}{' '}
                    {assignment.occurrenceSnapshot.startTime}–
                    {assignment.occurrenceSnapshot.endTime} ·{' '}
                    {locationName(assignment.occurrenceSnapshot.locationId)}
                  </p>
                )}
                {!savedSequences.some((sequence) => sequence.id === assignment.sourceSequenceId) ? (
                  <p className="dated-planning-note">
                    원본을 찾지 못했어요. 이 날짜의 사본은 그대로 남아 있어요.
                  </p>
                ) : (
                  savedSequences.some(
                    (sequence) =>
                      sequence.id === assignment.sourceSequenceId &&
                      sequence.updatedAt !== assignment.sourceSequenceUpdatedAt,
                  ) && (
                    <p className="dated-planning-note">
                      원본을 나중에 수정했어요. 여기서는 연결할 때 저장한 사본을 보여 줘요.
                    </p>
                  )
                )}
                {warnings.map((warning) => (
                  <p className="dated-planning-warning" key={warning}>
                    {warning}
                  </p>
                ))}
                <div className="dated-planning-detail-actions">
                  <button
                    type="button"
                    className={
                      assignment.state === 'draft' && canUseAssignment
                        ? 'dated-planning-primary-btn'
                        : undefined
                    }
                    disabled={assignment.state === 'draft' && !canUseAssignment}
                    onClick={() => {
                      const nextState = assignment.state === 'prepared' ? 'draft' : 'prepared';
                      const commitKey = `state:${assignment.id}:${assignment.updatedAt}:${nextState}`;
                      const result = runSingleCommit(commitKey, () =>
                        onSetState(assignment.id, nextState, assignment.updatedAt),
                      );
                      if (result) setFeedback(result);
                    }}
                  >
                    {assignment.state === 'prepared' ? '작성 중으로 변경' : '준비 완료'}
                  </button>
                  <button
                    type="button"
                    ref={editDraftBtnRef}
                    disabled={!canUseAssignment}
                    onClick={() => setLoadConfirmed((value) => !value)}
                    aria-expanded={loadConfirmed}
                  >
                    사본 편집
                  </button>
                </div>
                {loadConfirmed && canUseAssignment && (
                  <div
                    className="dated-planning-confirm"
                    role="group"
                    aria-label="사본 열기 확인"
                    onKeyDown={(event) => {
                      if (event.key !== 'Escape') return;
                      event.preventDefault();
                      event.stopPropagation();
                      setLoadConfirmed(false);
                      editDraftBtnRef.current?.focus();
                    }}
                  >
                    <p>
                      작성 중인 초안이 이 수업으로 바뀌어요. 이전 초안은 ‘되돌리기’로 복구할 수
                      있어요.
                    </p>
                    <p>
                      수업을 시작하면 날짜와 장소, 기구, 시간을 확인할 수 있어요. 초안을 편집해도
                      원래 일정과 수업안, 진행 기록은 그대로예요.
                    </p>
                    {warnings.length > 0 && (
                      <div aria-label="현재 장소·시간 확인 사항">
                        {warnings.map((warning) => (
                          <p className="dated-planning-warning" key={warning}>
                            {warning}
                          </p>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      className="dated-planning-primary-btn"
                      onClick={() => {
                        const commitKey = `load:${assignment.id}:${assignment.updatedAt}`;
                        const result = runSingleCommit(commitKey, () =>
                          onLoadDraft(assignment.id, assignment.updatedAt),
                        );
                        if (!result) return;
                        setFeedback(result);
                        if (result.success) {
                          const dialog = contentRef.current?.closest<HTMLDialogElement>('dialog');
                          if (dialog?.open) dialog.close();
                          closeOnce();
                          props.onLoadSuccess?.();
                        }
                      }}
                    >
                      사본 열기
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoadConfirmed(false);
                        editDraftBtnRef.current?.focus();
                      }}
                    >
                      돌아가기
                    </button>
                  </div>
                )}
                <details>
                  <summary>저장한 계획 단계 {stepDetails.length}개 보기</summary>
                  <ol className="dated-planning-steps">
                    {stepDetails.map(({ step, rest, timing, name, sides }, index) => (
                      <li key={`${step.stepId}-${index}`}>
                        <strong>{rest ? '휴식' : name}</strong> ·{' '}
                        {formatSecondsToMMSS(timing.totalSec)}
                        {!rest && (
                          <span>
                            {sides.join(' → ')} ·{' '}
                            {step.repetitions === undefined
                              ? '횟수 미지정'
                              : `${step.repetitions}회`}
                            {step.sets === undefined ? '' : ` × ${step.sets}세트`} · 설명{' '}
                            {timing.explanationSec}초 · 전환 {timing.transitionSec}초
                          </span>
                        )}
                        {step.instructorNote && <p>{step.instructorNote}</p>}
                      </li>
                    ))}
                  </ol>
                  <p className="dated-planning-note">
                    시간과 횟수는 저장 당시 기준이에요. 동작 이름은 현재 목록에서 가져왔어요.
                  </p>
                </details>
                <details className="dated-planning-version-history">
                  <summary>계획 변경 이력 {priorVersions.length}개 · 실제 수업 기록과 별개</summary>
                  <p className="dated-planning-note">
                    현재 수업안은 {priorVersions.length + 1}번째 사본이에요. 이전에 저장한 내용과
                    당시의 준비 상태를 확인할 수 있어요.
                  </p>
                  {!priorVersions.length && <p>이전 수업안이 없어요.</p>}
                  {priorVersions.map((version, index) => (
                    <details
                      key={`${version.id}-${version.updatedAt}-${index}`}
                      open={priorVersionIndex === index}
                    >
                      <summary
                        onClick={(event) => {
                          event.preventDefault();
                          setPriorVersionIndex((current) => (current === index ? null : index));
                        }}
                      >
                        이전 버전 {index + 1} · {version.sequenceSnapshot.title}
                      </summary>
                      {priorVersionIndex === index && (
                        <div>
                          <p>
                            당시 상태: {version.state === 'prepared' ? '준비 표시' : '작성 중'} ·
                            저장 {version.updatedAt}
                          </p>
                          <p>
                            당시 회차: {version.occurrenceSnapshot.date}{' '}
                            {version.occurrenceSnapshot.startTime}–
                            {version.occurrenceSnapshot.endTime} ·{' '}
                            {locationName(version.occurrenceSnapshot.locationId)}
                          </p>
                          <ReadonlyPlanSnapshot
                            snapshot={version.sequenceSnapshot}
                            exercises={exercises}
                          />
                        </div>
                      )}
                    </details>
                  ))}
                </details>
                <details className="dated-planning-revision">
                  <summary>수정한 수업으로 교체</summary>
                  <p className="dated-planning-note">
                    수업 만들기에서 수정한 내용을 먼저 저장하세요. 아래에서 저장본을 고르면 이번
                    수업만 바꿀 수 있어요.
                  </p>
                  <label>
                    수정한 수업 선택
                    <select
                      value={revisionSequenceId}
                      disabled={!canReviseAssignment || savedSequences.length === 0}
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        hasUserChangedDraftRef.current = true;
                        lastCommittedKeyRef.current = null;
                        setRevisionSequenceId(nextValue);
                        setRevisionPreview(null);
                        setLastReplaceOutcome(null);
                        setDraftRestored(false);
                        writeDatedPlanningDraft(identity, {
                          sequenceId,
                          revisionSequenceId: nextValue,
                        });
                      }}
                    >
                      <option value="">수정한 수업을 고르세요</option>
                      {savedSequences.map((sequence) => (
                        <option value={sequence.id} key={sequence.id}>
                          {sequence.title} ({sequence.targetMinutes}분 ·{' '}
                          {apparatusLabel(sequence.apparatus)} · Lv {sequence.level})
                        </option>
                      ))}
                    </select>
                  </label>
                  {revisionCandidateFit && (
                    <p
                      data-testid="dated-planning-revision-fit-badge"
                      data-fit-score={String(revisionCandidateFit.fitScore)}
                      data-fit-grade={revisionCandidateFit.fitGrade}
                      style={{
                        margin: '6px 0',
                        padding: '6px 10px',
                        borderRadius: '8px',
                        background:
                          revisionCandidateFit.fitGrade === 'optimal'
                            ? '#EEF3ED'
                            : revisionCandidateFit.fitGrade === 'good'
                              ? '#F4EFE6'
                              : '#F6EAE4',
                        color:
                          revisionCandidateFit.fitGrade === 'optimal'
                            ? '#1E4636'
                            : revisionCandidateFit.fitGrade === 'good'
                              ? '#5B4631'
                              : '#9C4A32',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {revisionCandidateFit.fitBadgeKo} · {revisionCandidateFit.summaryKo}
                    </p>
                  )}
                  {!savedSequences.length && (
                    <p className="dated-planning-note">
                      수업 만들기에서 수정한 수업을 먼저 저장하세요.
                    </p>
                  )}
                  {priorVersions.length >= DATED_PLAN_PRIOR_VERSION_LIMIT && (
                    <p className="dated-planning-warning">
                      이전 계획 {DATED_PLAN_PRIOR_VERSION_LIMIT}개 보존 한도에 도달했습니다. 보존한
                      버전은 삭제하지 않습니다.
                    </p>
                  )}
                  {!contextMatches && resolved?.status === 'scheduled' && (
                    <p className="dated-planning-warning">
                      저장한 뒤 날짜나 시간, 장소가 바뀌었어요. 바뀐 일정을 확인한 뒤 다시
                      연결하세요.
                    </p>
                  )}
                  <button
                    type="button"
                    ref={revisionDiffBtnRef}
                    disabled={!canReviseAssignment || !revisionCandidate}
                    onClick={() => {
                      if (!revisionCandidate || !occurrence) return;
                      setLoadConfirmed(false);
                      setLastReplaceOutcome(null);
                      lastCommittedKeyRef.current = null;
                      try {
                        setRevisionPreview({
                          assignmentId: assignment.id,
                          sequenceId: revisionCandidate.id,
                          expectedUpdatedAt: assignment.updatedAt,
                          expectedOccurrenceSnapshot: {
                            date: occurrence.date,
                            startTime: occurrence.startTime,
                            endTime: occurrence.endTime,
                            locationId: occurrence.locationId,
                          },
                          expectedSourceFingerprint:
                            getDatedPlanSourceFingerprint(revisionCandidate),
                          context: revisionContext,
                          snapshot: structuredClone(revisionCandidate),
                          warnings: getSchedulePlanWarnings(
                            {
                              ...occurrence,
                              linkSavedSequenceId: revisionCandidate.id,
                            },
                            schedule,
                            [revisionCandidate],
                            exercises,
                          ),
                        });
                      } catch {
                        setFeedback({
                          success: false,
                          message: '수정한 수업을 읽지 못했어요. 기존 수업안은 그대로예요.',
                        });
                      }
                    }}
                  >
                    변경 내용 비교
                  </button>
                  {revisionPreview && (
                    <div
                      className="dated-planning-revision-preview"
                      role="group"
                      aria-label="이 회차 계획 수정 미리보기"
                      onKeyDown={(event) => {
                        if (event.key !== 'Escape') return;
                        event.preventDefault();
                        event.stopPropagation();
                        setRevisionPreview(null);
                        revisionDiffBtnRef.current?.focus();
                      }}
                    >
                      <h4>이 회차의 변경 내용</h4>
                      <div
                        className="dated-planning-revision-table-scroll"
                        role="region"
                        aria-label="이전 계획과 수정본 비교 표"
                        tabIndex={0}
                      >
                        <table>
                          <caption>원래 회차 {assignment.originalDate}의 계획·일정 비교</caption>
                          <thead>
                            <tr>
                              <th scope="col">항목</th>
                              <th scope="col">현재 회차 사본</th>
                              <th scope="col">선택한 저장 수정본</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <th scope="row">제목</th>
                              <td>{assignment.sequenceSnapshot.title}</td>
                              <td>{revisionPreview.snapshot.title}</td>
                            </tr>
                            <tr>
                              <th scope="row">전체 계획 · 휴식 포함</th>
                              <td>{formatSecondsToMMSS(snapshotTotal)}</td>
                              <td>{formatSecondsToMMSS(revisedTotal)}</td>
                            </tr>
                            <tr>
                              <th scope="row">그 안의 휴식</th>
                              <td>{formatSecondsToMMSS(snapshotRest)}</td>
                              <td>{formatSecondsToMMSS(revisedRest)}</td>
                            </tr>
                            <tr>
                              <th scope="row">계획 단계</th>
                              <td>{stepDetails.length}개</td>
                              <td>{revisedSteps.length}개</td>
                            </tr>
                            <tr>
                              <th scope="row">저장 목표·난이도·기구 분류</th>
                              <td>
                                {assignment.sequenceSnapshot.targetMinutes}분 ·{' '}
                                {assignment.sequenceSnapshot.level} ·{' '}
                                {apparatusLabel(assignment.sequenceSnapshot.apparatus)}
                              </td>
                              <td>
                                {revisionPreview.snapshot.targetMinutes}분 ·{' '}
                                {revisionPreview.snapshot.level} ·{' '}
                                {apparatusLabel(revisionPreview.snapshot.apparatus)}
                              </td>
                            </tr>
                            <tr>
                              <th scope="row">회차 날짜·시각·장소</th>
                              <td>
                                {assignment.occurrenceSnapshot.date}{' '}
                                {assignment.occurrenceSnapshot.startTime}–
                                {assignment.occurrenceSnapshot.endTime} ·{' '}
                                {locationName(assignment.occurrenceSnapshot.locationId)}
                              </td>
                              <td>
                                {revisionPreview.expectedOccurrenceSnapshot.date}{' '}
                                {revisionPreview.expectedOccurrenceSnapshot.startTime}–
                                {revisionPreview.expectedOccurrenceSnapshot.endTime} ·{' '}
                                {locationName(
                                  revisionPreview.expectedOccurrenceSnapshot.locationId,
                                )}
                              </td>
                            </tr>
                            {assignmentAnalytics && revisionPreviewAnalytics && (
                              <tr data-testid="dated-planning-revision-chain-efficiency-row">
                                <th scope="row">전·후면 체인 · 전환 효율</th>
                                <td>
                                  전·후면 {assignmentAnalytics.anteriorRatioPct}:
                                  {assignmentAnalytics.posteriorRatioPct} · 전환 효율{' '}
                                  {assignmentAnalytics.transitionEfficiencyScore}점 (전환{' '}
                                  {assignmentAnalytics.totalTransitionCount}회)
                                </td>
                                <td>
                                  전·후면 {revisionPreviewAnalytics.anteriorRatioPct}:
                                  {revisionPreviewAnalytics.posteriorRatioPct} · 전환 효율{' '}
                                  {revisionPreviewAnalytics.transitionEfficiencyScore}점 (전환{' '}
                                  {revisionPreviewAnalytics.totalTransitionCount}회)
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                      <p>계획 값이 달라진 단계 {changedStepPositions.length}개</p>
                      {!!changedStepPositions.length && (
                        <ul>
                          {changedStepPositions.map((index) => (
                            <li key={index}>
                              {index + 1}번째 단계:{' '}
                              {stepDetails[index]
                                ? `${stepDetails[index].name} ${formatSecondsToMMSS(stepDetails[index].timing.totalSec)}`
                                : '단계 없음'}{' '}
                              →{' '}
                              {revisedSteps[index]
                                ? `${revisedSteps[index].name} ${formatSecondsToMMSS(revisedSteps[index].timing.totalSec)}`
                                : '단계 없음'}{' '}
                              · 동작·시간·횟수·세트·좌우·메모 등의 계획 값 비교
                            </li>
                          ))}
                        </ul>
                      )}
                      <details>
                        <summary>현재 회차 사본의 전체 계획 단계 보기</summary>
                        <ReadonlyPlanSnapshot
                          snapshot={assignment.sequenceSnapshot}
                          exercises={exercises}
                        />
                      </details>
                      <details>
                        <summary>선택한 수정본의 전체 계획 단계 보기</summary>
                        <ReadonlyPlanSnapshot
                          snapshot={revisionPreview.snapshot}
                          exercises={exercises}
                        />
                      </details>
                      <h4>현재 사본의 장소·시간 확인 사항</h4>
                      {warnings.length ? (
                        warnings.map((warning) => (
                          <p className="dated-planning-warning" key={warning}>
                            {warning}
                          </p>
                        ))
                      ) : (
                        <p className="dated-planning-note">추가로 확인할 항목이 없어요.</p>
                      )}
                      <h4>선택한 수정본의 장소·시간 확인 사항</h4>
                      {revisionPreview.warnings.length ? (
                        revisionPreview.warnings.map((warning) => (
                          <p className="dated-planning-warning" key={warning}>
                            {warning}
                          </p>
                        ))
                      ) : (
                        <p className="dated-planning-note">추가로 확인할 항목이 없어요.</p>
                      )}
                      <p className="dated-planning-note">
                        수업 전 기구와 소도구를 직접 확인하세요.
                      </p>
                      <p>
                        <strong>
                          원래 회차 {assignment.originalDate}의 이 계획만 수정본으로 바꿉니다.
                        </strong>{' '}
                        이전 수업안은 변경 기록에 남겨요. 준비 표시는 작성 중으로 돌아갑니다. 다른
                        날짜와 저장한 원본, 진행 기록은 바뀌지 않아요.
                      </p>
                      {revisionStale && (
                        <p className="dated-planning-warning">
                          계획·저장 수정본·현재 일정 또는 준비물 정보가 바뀌었습니다. 수정본 차이를
                          다시 확인해 주세요.
                        </p>
                      )}
                      <button
                        type="button"
                        className="dated-planning-primary-btn"
                        disabled={revisionStale || !canReviseAssignment}
                        onClick={() => {
                          const commitKey = `replace:${revisionPreview.assignmentId}:${revisionPreview.expectedUpdatedAt}:${revisionPreview.sequenceId}:${revisionPreview.expectedSourceFingerprint}`;
                          const previousTitle = assignment.sequenceSnapshot.title;
                          const requestedTitle = revisionPreview.snapshot.title;
                          const wasContextRebound = !contextMatches;
                          const result = runSingleCommit(commitKey, () =>
                            props.onReplaceSnapshot({
                              assignmentId: revisionPreview.assignmentId,
                              sequenceId: revisionPreview.sequenceId,
                              expectedUpdatedAt: revisionPreview.expectedUpdatedAt,
                              expectedOccurrenceSnapshot:
                                revisionPreview.expectedOccurrenceSnapshot,
                              expectedSourceFingerprint: revisionPreview.expectedSourceFingerprint,
                            }),
                          );
                          if (!result) return;
                          setFeedback(result);
                          if (result.success) {
                            hasUserChangedDraftRef.current = false;
                            setDraftRestored(false);
                            clearDatedPlanningDraft(identity);
                            setLastReplaceOutcome({
                              classId: identity.classId,
                              originalDate: identity.originalDate,
                              previousTitle,
                              requestedTitle,
                              wasContextRebound,
                            });
                            setRevisionPreview(null);
                            setRevisionSequenceId('');
                            setPriorVersionIndex(null);
                          }
                        }}
                      >
                        이번 수업만 교체
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRevisionPreview(null);
                          revisionDiffBtnRef.current?.focus();
                        }}
                      >
                        교체 취소
                      </button>
                    </div>
                  )}
                </details>
              </>
            )}
          </section>
        )}

        {!!unresolved.length && (
          <details className="dated-planning-unresolved">
            <summary>원본 회차를 찾을 수 없는 저장 계획 {unresolved.length}개</summary>
            {unresolved.map((item) => (
              <button type="button" key={item.id} onClick={() => selectOccurrence(item)}>
                {item.originalDate} · {item.sequenceSnapshot.title} · 사본 확인
              </button>
            ))}
          </details>
        )}

        <details className="dated-planning-copy" ref={copyRef}>
          <summary>선택한 주를 다음 주로 복사</summary>
          <p>
            {sourceStart}–{addScheduleDays(sourceStart, 6)} → {targetStart}–{targetEnd}
          </p>
          {copyRangeValid && (
            <p className="dated-planning-copy-meta">
              이번 주 연결 계획 {sourceWeekPlannedCount}개
              {targetWeekExistingCount > 0
                ? ` · 다음 주 기존 계획 ${targetWeekExistingCount}개 그대로 유지`
                : ' · 다음 주 연결된 계획 없음'}
              {sourceWeekPlannedCount === 0 ? ' · 이번 주에 수업안을 먼저 저장하세요.' : ''}
            </p>
          )}
          <p className="dated-planning-note">
            다음 주에 같은 수업이 있을 때만 사본을 만들어요. 이미 수업안이 있거나 취소·휴무인 날짜는
            건너뛰어요. 새 사본은 ‘작성 중’으로 저장해요.
          </p>
          <button
            type="button"
            ref={previewCopyBtnRef}
            disabled={!copyRangeValid}
            onClick={() => {
              lastCommittedKeyRef.current = null;
              setLastCopyOutcome(null);
              setCopyPreview({
                result: onPreviewWeekCopy(sourceStart, targetStart),
                context,
                source: sourceStart,
                target: targetStart,
              });
            }}
          >
            다음 주 복사 미리보기
          </button>
          {copyPreview && (
            <div
              className="dated-planning-copy-preview"
              aria-label="주간 복사 미리보기"
              onKeyDown={(event) => {
                if (event.key !== 'Escape') return;
                event.preventDefault();
                event.stopPropagation();
                setCopyPreview(null);
                previewCopyBtnRef.current?.focus();
              }}
            >
              <p role={copyPreview.result.success ? 'status' : 'alert'}>
                {copyPreview.result.message}
              </p>
              {previewStale && (
                <p className="dated-planning-warning">
                  날짜·일정·계획이 바뀌었습니다. 복사 미리보기를 다시 확인해 주세요.
                </p>
              )}
              {copyPreview.result.success && (
                <>
                  <p>
                    새 사본 {copyPreview.result.proposals.length}개 · 제외{' '}
                    {copyPreview.result.skipped.length}개 · 기존 계획 충돌{' '}
                    {copyPreview.result.conflicts}개
                  </p>
                  {copyPreviewWeeklyAnalytics && (
                    <div
                      data-testid="dated-planning-copy-weekly-chain-summary"
                      data-proposal-count={String(copyPreviewWeeklyAnalytics.proposalCount)}
                      data-avg-anterior-pct={String(copyPreviewWeeklyAnalytics.avgAnteriorPct)}
                      data-avg-posterior-pct={String(copyPreviewWeeklyAnalytics.avgPosteriorPct)}
                      data-avg-efficiency-score={String(
                        copyPreviewWeeklyAnalytics.avgEfficiencyScore,
                      )}
                      data-weekly-chain-focus={copyPreviewWeeklyAnalytics.weeklyChainFocus}
                      style={{
                        margin: '8px 0 10px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background:
                          copyPreviewWeeklyAnalytics.weeklyChainFocus === 'balanced'
                            ? '#EEF3ED'
                            : '#FAF4EF',
                        border:
                          copyPreviewWeeklyAnalytics.weeklyChainFocus === 'balanced'
                            ? '1px solid rgba(30, 70, 54, 0.22)'
                            : '1px solid rgba(156, 74, 50, 0.26)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        fontVariantNumeric: 'tabular-nums',
                        wordBreak: 'keep-all',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          fontSize: '0.81rem',
                        }}
                      >
                        <strong
                          style={{
                            color:
                              copyPreviewWeeklyAnalytics.weeklyChainFocus === 'balanced'
                                ? '#1E4636'
                                : '#9C4A32',
                          }}
                        >
                          다음 주 수업 구성 ({copyPreviewWeeklyAnalytics.proposalCount}회) · 평균
                          전·후면 {copyPreviewWeeklyAnalytics.avgAnteriorPct}:
                          {copyPreviewWeeklyAnalytics.avgPosteriorPct} (
                          {copyPreviewWeeklyAnalytics.weeklyBalanceLabelKo})
                        </strong>
                        <span
                          style={{
                            fontSize: '0.77rem',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background:
                              copyPreviewWeeklyAnalytics.avgEfficiencyScore >= 85
                                ? 'rgba(30, 70, 54, 0.12)'
                                : 'rgba(156, 74, 50, 0.12)',
                            color:
                              copyPreviewWeeklyAnalytics.avgEfficiencyScore >= 85
                                ? '#1E4636'
                                : '#9C4A32',
                          }}
                        >
                          평균 전환 효율 {copyPreviewWeeklyAnalytics.avgEfficiencyScore}점 (
                          {copyPreviewWeeklyAnalytics.weeklyEfficiencyGradeKo} · 총 전환{' '}
                          {copyPreviewWeeklyAnalytics.totalSwitches}회)
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        style={{
                          display: 'flex',
                          width: '100%',
                          height: '6px',
                          borderRadius: '999px',
                          overflow: 'hidden',
                          background: '#E8E3D9',
                        }}
                      >
                        <span
                          style={{
                            width: `${copyPreviewWeeklyAnalytics.avgAnteriorPct}%`,
                            background: '#9C4A32',
                          }}
                        />
                        <span
                          style={{
                            width: `${copyPreviewWeeklyAnalytics.avgPosteriorPct}%`,
                            background: '#1E4636',
                          }}
                        />
                      </div>
                    </div>
                  )}
                  {copyPreview.result.proposals.length === 0 && (
                    <p className="dated-planning-note">
                      다음 주에 복사할 빈 수업이 없어요. 기존 수업안과 취소·휴무 일정은 그대로예요.
                    </p>
                  )}
                  {copyPreview.result.proposals.length > 0 && (
                    <div className="dated-planning-copy-group">
                      <strong>새로 복사할 빈 회차 ({copyPreview.result.proposals.length}개)</strong>
                      <ul>
                        {copyPreview.result.proposals.map((proposal) => {
                          const proposalKey = getDatedPlanKey(
                            proposal.classId,
                            proposal.originalDate,
                          );
                          const itemAnalytics =
                            copyPreviewWeeklyAnalytics?.byKey.get(proposalKey) ?? null;
                          return (
                            <li key={proposalKey}>
                              {schedule.classes.find((item) => item.id === proposal.classId)
                                ?.title ?? '수업'}{' '}
                              · 원래 {proposal.originalDate} → 실제{' '}
                              {proposal.occurrenceSnapshot.date}{' '}
                              {proposal.occurrenceSnapshot.startTime} ·{' '}
                              {locationName(proposal.occurrenceSnapshot.locationId)} ·{' '}
                              {proposal.sequenceSnapshot.title}
                              {itemAnalytics && (
                                <small
                                  data-testid={`dated-planning-copy-proposal-metrics-${proposal.classId}-${proposal.originalDate}`}
                                  style={{
                                    marginLeft: '6px',
                                    color: '#585248',
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  (전·후면 {itemAnalytics.anteriorRatioPct}:
                                  {itemAnalytics.posteriorRatioPct} · 전환{' '}
                                  {itemAnalytics.transitionEfficiencyScore}점)
                                </small>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                  {copyPreview.result.skipped.length > 0 && (
                    <div className="dated-planning-copy-group">
                      <strong>제외·유지 항목 ({copyPreview.result.skipped.length}개)</strong>
                      <ul>
                        {copyPreview.result.skipped.map((skip) => (
                          <li key={`${skip.key}-${skip.code}`}>
                            {describeKey(skip.key)} · {SKIP_LABELS[skip.code]}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="dated-planning-copy-actions">
                    <button
                      type="button"
                      className="dated-planning-primary-btn"
                      disabled={previewStale || copyPreview.result.proposals.length === 0}
                      onClick={() => {
                        if (!copyPreview.result.success) return;
                        const commitKey = `copy:${copyPreview.source}:${copyPreview.target}:${copyPreview.context}`;
                        const preCopyAssignments = assignments;
                        const preCopyIds = new Set(assignments.map((item) => item.id));
                        const preCopyKeys = new Set(
                          assignments.map((item) =>
                            getDatedPlanKey(item.classId, item.originalDate),
                          ),
                        );
                        const committedProposals = copyPreview.result.proposals;
                        const skipped = copyPreview.result.skipped;
                        const source = copyPreview.source;
                        const target = copyPreview.target;
                        const result = runSingleCommit(commitKey, () => onCopyWeek(source, target));
                        if (!result) return;
                        setFeedback(result);
                        if (result.success) {
                          const reportedAdded =
                            typeof result.added === 'number'
                              ? result.added
                              : parseReportedWeekCopyCount(result.message);
                          setLastCopyOutcome({
                            source,
                            target,
                            targetEnd: addScheduleDays(target, 6),
                            message: result.message,
                            committedProposals,
                            skipped,
                            reportedAdded,
                            reportedSkipped: result.skipped,
                            preCopyAssignments,
                            preCopyIds,
                            preCopyKeys,
                          });
                          setCopyPreview(null);
                        }
                      }}
                    >
                      표시한 빈 회차에만 복사
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCopyPreview(null);
                        previewCopyBtnRef.current?.focus();
                      }}
                    >
                      미리보기 닫기
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
          {activeCopyOutcome && (
            <div
              className="dated-planning-copy-outcome"
              data-testid="dated-planning-copy-outcome"
              data-copy-status={effectiveCopySummary.status}
              aria-label="주간 복사 결과 요약"
            >
              <strong>
                {effectiveCopySummary.status === 'pending-props'
                  ? `복사 확인 중 · 저장된 사본 0개 (선택한 수업 ${activeCopyOutcome.committedProposals.length}개) · 건너뜀·유지 ${effectiveCopySummary.skipped.length}개`
                  : effectiveCopySummary.status === 'zero-copied'
                    ? `추가한 수업안 없음 · 새 사본 0개 · 건너뜀·유지 ${effectiveCopySummary.skipped.length}개${effectiveCopySummary.unconfirmed.length > 0 ? ` · 저장 안 됨 ${effectiveCopySummary.unconfirmed.length}개` : ''}`
                    : effectiveCopySummary.status === 'partial-copied'
                      ? `일부만 복사됨 · 새 사본 ${effectiveCopySummary.copied.length}개 (선택한 수업 ${activeCopyOutcome.committedProposals.length}개 중) · 건너뜀·유지 ${effectiveCopySummary.skipped.length}개${effectiveCopySummary.unconfirmed.length > 0 ? ` · 저장 안 됨 ${effectiveCopySummary.unconfirmed.length}개` : ''}`
                      : `복사 완료 · 새 사본 ${effectiveCopySummary.copied.length}개 · 건너뜀·유지 ${effectiveCopySummary.skipped.length}개`}
              </strong>
              <p className="dated-planning-note">
                {effectiveCopySummary.status === 'pending-props'
                  ? '목록에 저장된 사본만 집계해요.'
                  : effectiveCopySummary.status === 'zero-copied'
                    ? effectiveCopySummary.unconfirmed.length > 0
                      ? `${activeCopyOutcome.message} · 목록에서 새 사본을 확인하고 있어요.`
                      : `${activeCopyOutcome.message} · 다음 주 수업안은 바뀌지 않았어요.`
                    : effectiveCopySummary.status === 'partial-copied'
                      ? `${activeCopyOutcome.message} · 선택한 수업 ${activeCopyOutcome.committedProposals.length}개 중 저장된 ${effectiveCopySummary.copied.length}개만 새 사본으로 표시해요.`
                      : activeCopyOutcome.message}
              </p>
              {effectiveCopySummary.copied.length > 0 && (
                <div className="dated-planning-copy-group">
                  <span>복사된 다음 주 회차</span>
                  <ul>
                    {effectiveCopySummary.copied.map((item) => (
                      <li key={item.key}>
                        {schedule.classes.find((cls) => cls.id === item.classId)?.title ?? '수업'} ·{' '}
                        {item.date} {item.startTime} · {locationName(item.locationId)} ·{' '}
                        {item.sequenceTitle} (작성 중)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {effectiveCopySummary.unconfirmed.length > 0 && (
                <div className="dated-planning-copy-group">
                  <span>
                    {effectiveCopySummary.status === 'pending-props'
                      ? '저장 여부를 확인 중인 수업'
                      : '저장되지 않은 수업'}
                  </span>
                  <ul>
                    {effectiveCopySummary.unconfirmed.map((item) => (
                      <li key={item.key}>
                        {schedule.classes.find((cls) => cls.id === item.classId)?.title ?? '수업'} ·{' '}
                        {item.date} {item.startTime} · {locationName(item.locationId)} ·{' '}
                        {item.sequenceTitle}{' '}
                        {effectiveCopySummary.status === 'pending-props'
                          ? '(저장 확인 중)'
                          : '(실제 추가 미확인)'}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {effectiveCopySummary.skipped.length > 0 && (
                <div className="dated-planning-copy-group">
                  <span>건너뛰고 그대로 둔 항목</span>
                  <ul>
                    {effectiveCopySummary.skipped.map((skip) => (
                      <li key={`${skip.key}-${skip.code}`}>
                        {describeKey(skip.key)} · {SKIP_LABELS[skip.code]}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="dated-planning-copy-actions">
                <button
                  type="button"
                  className="dated-planning-primary-btn"
                  onClick={() => {
                    const nextWeekDate = activeCopyOutcome.target;
                    setLastCopyOutcome(null);
                    selectDate(nextWeekDate);
                  }}
                >
                  다음 주 회차 보기 ({activeCopyOutcome.target})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLastCopyOutcome(null);
                    previewCopyBtnRef.current?.focus();
                  }}
                >
                  요약 닫기
                </button>
              </div>
            </div>
          )}
        </details>
        <p className="dated-planning-note muted">수업을 마친 뒤 진행 기록을 따로 남기세요.</p>
      </div>
    </LightDismissDialog>
  );
}
