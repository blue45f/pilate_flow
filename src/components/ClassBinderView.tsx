import { LessonStrip, LessonTimeline } from '../features/classJourney/LessonTimeline';
import { cueParts, historyParts } from '../features/classJourney/lessonSegments';
import { getAccessibleScrollBehavior } from '../utils/scrollBehavior';
import { MovementWorkspaceCover } from './EditorialApparatusCard';
import { StudioMotionImage } from './StudioMotionImage';
import { useManagedTimeouts } from '../hooks/useManagedTimeouts';
import { useManagedRaf } from '../hooks/useManagedRaf';
import { ExerciseMotionArtwork } from './ExerciseMotionArtwork';
import {
  formatActualDurationDetailText,
  formatActualDurationSummaryPill,
  formatWholeSecondsToMMSS,
} from '../utils/durationFormat';
import { isImeComposing } from '../utils/imeGuard';
import {
  compareTeachingHistoryDates,
  getTeachingHistoryDateSource,
} from '../utils/teachingHistoryDate';
import React, { Suspense, lazy, useId, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Clock3,
  Copy,
  Eye,
  FileText,
  FolderHeart,
  History,
  Orbit,
  Play,
  Plus,
  Printer,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  APPARATUS_LABELS,
  INITIAL_HISTORY_LOGS,
  INITIAL_SAVED_SEQUENCES,
} from '../data/pilatesCatalog';
import {
  ClassCueSheetPreview,
  type CueSheetTimelineProps,
} from '../features/classCueSheet/ClassCueSheetPreview';
import {
  PfAiStatusBadge,
  PfBadge,
  PfBlockPill,
  PfButton,
  PfCard,
  PfEmptyState,
  PfField,
  PfFormError,
  PfInput,
  PfMovementCard,
  PfSearchField,
  PfSelect,
  PfStatusBanner,
} from '../design-system';
import { useCloudSession } from '../lib/cloudSync';
import {
  downloadEmergencyBackupJson,
  getLastStorageError,
  getRecoveryStorageStatus,
  isSavedSequencePersistedOnDisk,
  usePilatesStore,
} from '../store/usePilatesStore';
import { useWorkspaceBrowseState } from '../hooks/useWorkspaceBrowseState';
import type {
  ApparatusType,
  ClassHistoryLog,
  DifficultyLevel,
  PilatesExercise,
  SavedSequence,
  SequenceStep,
} from '../types/pilates';
import type {
  ClassHistoryLogWithSnapshot,
  ResolvedTeachingHistoryView,
} from '../types/teachingHistorySnapshot';
import { OFFLINE_BLOCK_PRESETS } from '../data/classBlockPresets';
import { formatDifficultyBadgeKo, resolveClassCardVisualMeta } from '../utils/memberBookingBridge';
import {
  getSavedHumanMovementDrafts,
  getSavedReusableBlocks,
  insertIdeaReusableBlockToCurrentClass,
  isMovementIdeaExercise,
} from '../utils/movementIdeaDraft';
import {
  formatSequenceAsMarkdownCueSheet,
  formatSequenceAsPortableJson,
} from '../utils/portableSequenceExport';
import {
  formatSecondsToMMSS,
  formatSequenceAsStudioSheet,
  getSequenceDurations,
  isRestStep,
} from '../utils/sequenceEngine';
import { prefetchSequenceLeadMeshesOffThread } from '../utils/atelierGlbViewportGeometry';
import { getApparatusPrimary3DThumb } from '../utils/studio3dMotionCatalog';
import * as teachingHistorySnapshot from '../utils/teachingHistorySnapshot';
import { LightDismissDialog } from './LightDismissDialog';
import { MobileSubPageBar } from './MobileSubPageBar';
import { ExerciseThumbnailBadge } from './ExerciseThumbnailBadge';
import { ApparatusVisualGuideRibbon } from './ApparatusVisualGuideRibbon';
import { OnePageVisual3DCueSheet } from './OnePageVisual3DCueSheet';
import { SequenceQrShareDialog } from './SequenceQrShareDialog';
import { SpringVisualPills } from './SpringVisualPills';
import { TeachingBalanceInsightCard } from './TeachingBalanceInsightCard';
import { VisualSequenceFilmstrip } from './VisualFlowComponents';
import { CurriculumProgressionSheet } from './CurriculumProgressionSheet';
import { RoutineTagInlineStrip, RoutineTagSheetDialog } from './RoutineTagManagerDialog';
import {
  getRoutineTagsForId,
  routineTagCanonicalKey,
  useStudioRoutineTags,
} from '../utils/studioRoutineTags';
import {
  buildAdaptiveNextClassDraft,
  type AdaptiveNextClassPrescription,
} from '../utils/historyAdaptiveBridge';
import {
  copyTextToClipboardSafe,
  loadGroupObservationLocalHistory,
} from '../utils/groupSessionSummaryNote';
import {
  buildCoreBalance5MinMatPointFromRatios,
  formatInstructor5MinMatClosingBriefKo,
} from '../utils/memberHomeCareRecap';
import {
  BINDER_FLOW_FILTER_RELAY_EVENT,
  computeSessionChainAndTransitionAnalytics,
  consumePendingBinderSavedFlowFilter,
  type BinderSavedFlowFilterRelay,
  type SessionChainTransitionAnalytics,
} from '../utils/sessionChainTransitionAnalytics';
import { FourWeekChainEfficiencyTrendCard } from './FourWeekChainEfficiencyTrendCard';
import { GroupObservationHistoryPanel } from './GroupObservationHistoryPanel';
import type { TeachingLogContext } from './LogSessionModal';
import '../styles/design-tokens.css';
import '../styles/teaching.css';
import '../styles/rest.css';
import './ClassBinderView.css';
import './FlowBinder.css';

const LazySequenceGlbRehearsalDialog = lazy(() =>
  import('./SequenceGlbRehearsalDialog').then((m) => ({
    default: m.SequenceGlbRehearsalDialog,
  })),
);
const LazySequenceGlbRehearsalStudio = lazy(() =>
  import('./SequenceGlbRehearsalStudio').then((m) => ({
    default: m.SequenceGlbRehearsalStudio,
  })),
);

interface BinderRehearsalTarget {
  readonly sequenceTitle: string;
  readonly sequenceSubtitle?: string;
  readonly steps: readonly SequenceStep[];
  readonly exercises: readonly PilatesExercise[];
  readonly targetMinutes: number;
  readonly savedSequence?: SavedSequence;
  readonly historyLogId?: string;
  readonly canCopyHistory?: boolean;
}

function buildHistoryRehearsalPayload(
  log: ClassHistoryLog,
  resolved: ResolvedTeachingHistoryView,
  liveExercises: readonly PilatesExercise[],
): { steps: SequenceStep[]; exercises: PilatesExercise[]; targetMinutes: number } {
  // Resolve the original setup before consulting today's catalog. Previews never insert exercises.
  const recorded = teachingHistorySnapshot.collectMissingSnapshotExercises(log, []);
  const recordedIds = new Set(recorded.map((exercise) => exercise.id));
  const preservedSteps = log.stepsSnapshot?.length
    ? log.stepsSnapshot
    : teachingHistorySnapshot.reconstructStepsSnapshotFromHistoryLog(log);
  const steps: SequenceStep[] = preservedSteps?.length
    ? preservedSteps.map((step, idx) => ({
        ...step,
        order: idx + 1,
        exerciseId: isRestStep(step) ? '' : step.exerciseId,
      }))
    : resolved.steps
        .filter((step) => step.kind === 'rest' || !step.isMissingUnrecoverable)
        .map((step, idx) =>
          step.kind === 'rest'
            ? {
                kind: 'rest',
                stepId: step.stepId || `hist-rest-${idx + 1}`,
                order: idx + 1,
                exerciseId: '',
                blockCategory: step.blockCategory,
                durationMin: Math.max(0.5, step.durationMin),
                explanationSec: 0,
                transitionSec: 0,
                selectedLayer: 'standard',
                instructorNote: step.instructorNote,
              }
            : {
                kind: 'exercise',
                stepId: step.stepId || `hist-step-${idx + 1}`,
                order: idx + 1,
                exerciseId: step.exerciseId,
                blockCategory: step.blockCategory,
                durationMin: Math.max(0.5, step.durationMin),
                explanationSec: step.explanationSec,
                transitionSec: step.transitionSec,
                selectedLayer: step.selectedLayer,
                customSpringOverride: step.effectiveSprings || undefined,
                repetitions: step.repetitions,
                sets: step.sets,
                sideMode: step.sideMode,
                instructorNote: step.instructorNote,
              },
        );
  const plannedMin = Math.max(1, Math.round(resolved.timing.plannedTotalSec / 60));
  return {
    steps,
    exercises: [...recorded, ...liveExercises.filter((exercise) => !recordedIds.has(exercise.id))],
    targetMinutes: plannedMin,
  };
}

function SavedLessonTimeline({
  items,
  exercises,
  currentIndex,
  selectStep,
  focusCurrentStep,
}: CueSheetTimelineProps) {
  return (
    <LessonTimeline
      steps={cueParts(items, exercises)}
      currentIndex={currentIndex}
      onChange={selectStep}
      onInspect={focusCurrentStep}
      inspectLabel="큐시트 보기"
    />
  );
}

interface ClassBinderViewProps {
  onOpenLogModal: (sequenceId: string, context?: TeachingLogContext) => void;
  view?: 'saved' | 'history';
}

type SavedQuickFilter = 'all' | 'taught' | ApparatusType | 'mixed';
type SavedFlowEfficiencyFilter = 'all' | 'high-efficiency' | 'balanced-chain';

const SAVED_HIGH_EFFICIENCY_THRESHOLD = 85;

function computeSavedSequencesAnalyticsMap(
  savedSequences: readonly SavedSequence[],
  exercisesById: ReadonlyMap<string, PilatesExercise>,
): ReadonlyMap<string, SessionChainTransitionAnalytics> {
  const map = new Map<string, SessionChainTransitionAnalytics>();
  for (const seq of savedSequences) {
    map.set(
      seq.id,
      computeSessionChainAndTransitionAnalytics({
        steps: seq.steps,
        exercisesById,
      }),
    );
  }
  return map;
}

function matchesSavedFlowEfficiencyFilter(
  analytics: SessionChainTransitionAnalytics | undefined,
  filter: SavedFlowEfficiencyFilter,
): boolean {
  if (filter === 'all') return true;
  if (!analytics) return false;
  if (filter === 'high-efficiency') {
    return analytics.transitionEfficiencyScore >= SAVED_HIGH_EFFICIENCY_THRESHOLD;
  }
  return analytics.chainBalanceFocus === 'balanced';
}

function countSavedSequencesByFlowFilter(
  savedSequences: readonly SavedSequence[],
  analyticsById: ReadonlyMap<string, SessionChainTransitionAnalytics>,
): { readonly highEfficiencyCount: number; readonly balancedChainCount: number } {
  let highEfficiencyCount = 0;
  let balancedChainCount = 0;
  for (const seq of savedSequences) {
    const analytics = analyticsById.get(seq.id);
    if (!analytics) continue;
    if (analytics.transitionEfficiencyScore >= SAVED_HIGH_EFFICIENCY_THRESHOLD) {
      highEfficiencyCount += 1;
    }
    if (analytics.chainBalanceFocus === 'balanced') {
      balancedChainCount += 1;
    }
  }
  return { highEfficiencyCount, balancedChainCount };
}

function computeBlockItemsChainAnalytics(
  items: ReadonlyArray<{
    readonly exerciseId: string;
    readonly blockCategory: SequenceStep['blockCategory'];
    readonly durationMin: number;
    readonly selectedLayer: SequenceStep['selectedLayer'];
    readonly customSpringOverride?: string;
    readonly sideMode?: SequenceStep['sideMode'];
    readonly exerciseSnapshot?: SequenceStep['exerciseSnapshot'];
  }>,
  exercisesById: ReadonlyMap<string, PilatesExercise>,
): SessionChainTransitionAnalytics {
  const steps: SequenceStep[] = items.map((item, idx) => ({
    stepId: `block-item-${idx}`,
    order: idx + 1,
    exerciseId: item.exerciseId,
    blockCategory: item.blockCategory,
    durationMin: item.durationMin,
    selectedLayer: item.selectedLayer,
    ...(item.customSpringOverride ? { customSpringOverride: item.customSpringOverride } : {}),
    ...(item.sideMode ? { sideMode: item.sideMode } : {}),
    ...(item.exerciseSnapshot ? { exerciseSnapshot: item.exerciseSnapshot } : {}),
  }));
  return computeSessionChainAndTransitionAnalytics({ steps, exercisesById });
}

interface SavedSequencePreviewState {
  sequence: SavedSequence;
  expectedState: ReturnType<typeof usePilatesStore.getState>;
  confirmCopy: boolean;
  initialStepIndex?: number;
}

const INITIAL_VISIBLE_DATE_CHIPS = 3;
const INITIAL_VISIBLE_GROUP_CHIPS = 2;
const INITIAL_VISIBLE_HISTORY_LOGS = 30;
const HISTORY_LOGS_PAGE_SIZE = 30;
interface HistoryBrowseState {
  query: string;
  group: string;
  date: string;
  visibleCount: number;
}
const INITIAL_HISTORY_BROWSE: HistoryBrowseState = {
  query: '',
  group: 'all',
  date: 'all',
  visibleCount: INITIAL_VISIBLE_HISTORY_LOGS,
};
const parseHistoryBrowseState = (
  value: unknown,
  defaults: HistoryBrowseState,
): HistoryBrowseState => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaults;
  const saved = value as Partial<HistoryBrowseState>;
  return {
    query:
      typeof saved.query === 'string' && saved.query.length <= 500 ? saved.query : defaults.query,
    group:
      typeof saved.group === 'string' && saved.group.length > 0 && saved.group.length <= 1024
        ? saved.group
        : defaults.group,
    date:
      typeof saved.date === 'string' && /^(all|unknown|\d{4}-\d{2}-\d{2})$/.test(saved.date)
        ? saved.date
        : defaults.date,
    visibleCount:
      typeof saved.visibleCount === 'number' && Number.isInteger(saved.visibleCount)
        ? Math.min(10_000, Math.max(INITIAL_VISIBLE_HISTORY_LOGS, saved.visibleCount))
        : defaults.visibleCount,
  };
};
const SAVED_APPARATUS_ORDER: ReadonlyArray<ApparatusType | 'mixed'> = [
  'reformer',
  'mat',
  'cadillac',
  'chair',
  'barrel',
  'mixed',
];

const sampleSequenceIds = new Set(INITIAL_SAVED_SEQUENCES.map((sequence) => sequence.id));
const sampleHistoryIds = new Set(INITIAL_HISTORY_LOGS.map((log) => log.id));
const getApparatusLabelKo = (apparatus: ApparatusType | 'mixed') =>
  apparatus === 'mixed' ? '여러 기구' : APPARATUS_LABELS[apparatus].ko;
const getApparatusSearchTerms = (apparatus: ApparatusType | 'mixed') =>
  apparatus === 'mixed'
    ? '여러 기구 복합 mixed'
    : `${APPARATUS_LABELS[apparatus].ko} ${APPARATUS_LABELS[apparatus].short} ${APPARATUS_LABELS[apparatus].en} ${apparatus}`;
const isValidSnapshotApparatus = (value: unknown): value is ApparatusType | 'mixed' =>
  value === 'mixed' ||
  (typeof value === 'string' && Object.prototype.hasOwnProperty.call(APPARATUS_LABELS, value));
const isValidSnapshotLevel = (value: unknown): value is DifficultyLevel =>
  value === '1.0' || value === '1.5' || value === '2.0';
const getHistorySnapshotApparatusAndLevel = (
  log: ClassHistoryLog | undefined,
  resolved?: ResolvedTeachingHistoryView | null,
): { apparatus: ApparatusType | 'mixed'; level: DifficultyLevel } => {
  const withSnap = log as ClassHistoryLogWithSnapshot | undefined;
  const seqSnap = withSnap?.sequenceSnapshot ?? withSnap?.programSnapshot?.sequenceSnapshot;
  return {
    apparatus: isValidSnapshotApparatus(seqSnap?.apparatus)
      ? seqSnap.apparatus
      : (resolved?.apparatus ?? log?.apparatus ?? 'reformer'),
    level: isValidSnapshotLevel(seqSnap?.level)
      ? seqSnap.level
      : (resolved?.level ?? log?.level ?? '1.5'),
  };
};
const historyMovementIds = (log: ClassHistoryLog) =>
  log.stepsSnapshot
    ? log.stepsSnapshot.filter((step) => !isRestStep(step)).map((step) => step.exerciseId)
    : log.exerciseIds.filter(Boolean);
const movementCount = (steps: SequenceStep[]) => steps.filter((step) => !isRestStep(step)).length;
const minutesLabel = (seconds: number) => Number((seconds / 60).toFixed(2));
// Fixed-width UTF-16 encoding accepts every recoverable ID, including lone surrogates.
const savedCardDomKey = (id: string) =>
  id
    .split('')
    .map((unit) => unit.charCodeAt(0).toString(16).padStart(4, '0'))
    .join('');

const findSavedOpenButton = (id: string) =>
  document.querySelector<HTMLButtonElement>(
    `[data-saved-sequence-id="${savedCardDomKey(id)}"] [data-open-saved="true"]`,
  );

const EMPTY_REUSABLE_BLOCKS: ReturnType<typeof getSavedReusableBlocks> = [];
const EMPTY_HUMAN_DRAFTS: ReturnType<typeof getSavedHumanMovementDrafts> = [];

const areStepsEquivalentForDraftCheck = (
  savedSteps: SequenceStep[],
  currentSteps: SequenceStep[],
) => {
  if (savedSteps === currentSteps) return true;
  if (savedSteps.length !== currentSteps.length) return false;
  for (let i = 0; i < savedSteps.length; i += 1) {
    const a = savedSteps[i]!;
    const b = currentSteps[i]!;
    if (
      a.stepId !== b.stepId ||
      a.kind !== b.kind ||
      a.exerciseId !== b.exerciseId ||
      a.blockCategory !== b.blockCategory ||
      a.durationMin !== b.durationMin ||
      a.explanationSec !== b.explanationSec ||
      a.transitionSec !== b.transitionSec ||
      a.selectedLayer !== b.selectedLayer ||
      a.customSpringOverride !== b.customSpringOverride ||
      a.repetitions !== b.repetitions ||
      a.sets !== b.sets ||
      a.sideMode !== b.sideMode ||
      a.instructorNote !== b.instructorNote ||
      a.locked !== b.locked
    ) {
      return false;
    }
  }
  return (
    JSON.stringify(savedSteps.map((step, index) => ({ ...step, order: index + 1 }))) ===
    JSON.stringify(currentSteps.map((step, index) => ({ ...step, order: index + 1 })))
  );
};

const hasUnsavedClassDraft = (
  state: Pick<
    ReturnType<typeof usePilatesStore.getState>,
    | 'activeSteps'
    | 'savedSequences'
    | 'activeSequenceId'
    | 'activeTitle'
    | 'activeSubtitle'
    | 'activeApparatus'
    | 'activeLevel'
    | 'activeTargetMinutes'
  >,
) => {
  if (state.activeSteps.length === 0) return false;
  const saved = state.savedSequences.find((sequence) => sequence.id === state.activeSequenceId);
  if (!saved) return true;
  return !(
    saved.title === state.activeTitle &&
    saved.subtitle === state.activeSubtitle &&
    saved.apparatus === state.activeApparatus &&
    saved.level === state.activeLevel &&
    saved.targetMinutes === state.activeTargetMinutes &&
    areStepsEquivalentForDraftCheck(saved.steps, state.activeSteps)
  );
};

const parseHistoryDate = (date: string): Date | null => {
  const trimmed = date.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(trimmed + 'T00:00:00.000Z');
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? null : new Date(parsed);
};

const formatDate = (date: string) => {
  const dt = parseHistoryDate(date);
  return !dt
    ? '날짜 미상'
    : dt.toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        ...(/^\d{4}-\d{2}-\d{2}$/.test(date.trim()) ? { timeZone: 'UTC' } : {}),
      });
};

const getHistoryDateKey = (date: string) => {
  const trimmed = date.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dt = parseHistoryDate(trimmed);
  return !dt
    ? 'unknown'
    : `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

const isDateOnlyTimestampString = (date: string) => {
  const trimmed = date.trim();
  return !trimmed || (!trimmed.includes('T') && !/\d{1,2}:\d{2}/.test(trimmed));
};

const hasExplicitDateOnlyMetadata = (log?: ClassHistoryLog): boolean => {
  if (!log) return false;
  if (isDateOnlyTimestampString(log.taughtAt)) return true;
  const raw = log as ClassHistoryLogWithSnapshot & {
    timestamps?: unknown;
    dateOnly?: unknown;
    isDateOnly?: unknown;
    timeRecorded?: unknown;
    recoveredDraftOrigin?: { timestamps?: unknown };
  };
  if (
    raw.timestamps === 'unrecorded' ||
    raw.recoveredDraftOrigin?.timestamps === 'unrecorded' ||
    raw.dateOnly === true ||
    raw.isDateOnly === true ||
    raw.timeRecorded === false
  )
    return true;
  const snap = raw.programSnapshot as
    | (NonNullable<ClassHistoryLogWithSnapshot['programSnapshot']> & {
        timestamps?: unknown;
        dateOnly?: unknown;
        isDateOnly?: unknown;
        timeRecorded?: unknown;
      })
    | undefined;
  if (!snap) return false;
  return (
    (typeof snap.taughtAt === 'string' && isDateOnlyTimestampString(snap.taughtAt)) ||
    snap.timestamps === 'unrecorded' ||
    snap.dateOnly === true ||
    snap.isDateOnly === true ||
    snap.timeRecorded === false
  );
};

const formatHistoryTimeOfDay = (date: string, log?: ClassHistoryLog) => {
  const dt = parseHistoryDate(date);
  if (!dt || isDateOnlyTimestampString(date) || hasExplicitDateOnlyMetadata(log)) return null;
  return dt.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
};

const formatDateWithWeekday = (date: string) => {
  const dt = parseHistoryDate(date);
  return !dt
    ? '날짜 미상'
    : dt.toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        weekday: 'short',
        ...(/^\d{4}-\d{2}-\d{2}$/.test(date.trim()) ? { timeZone: 'UTC' } : {}),
      });
};

const normalizeSearchToken = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');
const normalizeCompactSearch = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[\s.\-/년월일&·,()[\]]+/g, '');
const INTENSITY_LABELS: Record<'relaxed' | 'moderate' | 'intense', string> = {
  relaxed: '여유롭게',
  moderate: '적당하게',
  intense: '집중해서',
};

export const ClassBinderView: React.FC<ClassBinderViewProps> = ({
  onOpenLogModal,
  view = 'saved',
}) => {
  const { scheduleTimeout } = useManagedTimeouts();
  const { scheduleRaf } = useManagedRaf();
  const prefersReduced = useReducedMotion();
  const storeState = usePilatesStore();
  const {
    savedSequences,
    classGroups,
    historyLogs,
    exercises,
    ownedEquipment,
    activeSteps,
    activeSequenceId,
    activeTitle,
    activeSubtitle,
    activeApparatus,
    activeLevel,
    activeTargetMinutes,
    reformerBrand,
    conditionTemplates,
    persistenceError,
    loadSequenceIntoWorkbench,
    duplicateSavedSequence,
    deleteSavedSequence,
    deletedSavedSequences,
    restoreDeletedSequence,
    purgeDeletedSequence,
    applyConditionTemplate,
    addClassGroup,
    applyPresetDraft,
    setActiveTab,
  } = storeState;
  const cloudPhase = useCloudSession((state) => state.phase);
  const cloudUser = useCloudSession((state) => state.user);
  const cloudBackup = useCloudSession((state) => state.backup);
  const [query, setQuery] = useState('');
  const [savedFilter, setSavedFilter] = useState<SavedQuickFilter>('all');
  const [durationLimit, setDurationLimit] = useState(0);
  const [savedFlowFilter, setSavedFlowFilter] = useState<SavedFlowEfficiencyFilter>(
    () => consumePendingBinderSavedFlowFilter() ?? 'all',
  );
  const [p12SavedSection, setP12SavedSection] = useState<'sequences' | 'blocks'>('sequences');

  React.useEffect(() => {
    const handleFlowRelay = (event: Event) => {
      const custom = event as CustomEvent<BinderSavedFlowFilterRelay>;
      const nextFilter = custom.detail ?? consumePendingBinderSavedFlowFilter();
      if (nextFilter) {
        consumePendingBinderSavedFlowFilter();
        setP12SavedSection('sequences');
        setDurationLimit(0);
        setSavedFlowFilter(nextFilter);
      }
    };
    window.addEventListener(BINDER_FLOW_FILTER_RELAY_EVENT, handleFlowRelay);
    return () => {
      window.removeEventListener(BINDER_FLOW_FILTER_RELAY_EVENT, handleFlowRelay);
    };
  }, []);
  const [historyBrowse, setHistoryBrowse] = useWorkspaceBrowseState(
    'history',
    INITIAL_HISTORY_BROWSE,
    parseHistoryBrowseState,
  );
  const historyQuery = historyBrowse.query;
  const selectedGroup =
    historyBrowse.group === 'all' || classGroups.some((group) => group.id === historyBrowse.group)
      ? historyBrowse.group
      : 'all';
  const selectedDate = historyBrowse.date;
  const visibleHistoryCount = historyBrowse.visibleCount;
  const setHistoryQuery = (query: string) =>
    setHistoryBrowse((previous) => ({ ...previous, query }));
  const setSelectedGroup = (group: string) =>
    setHistoryBrowse((previous) => ({ ...previous, group }));
  const setSelectedDate = (date: string) => setHistoryBrowse((previous) => ({ ...previous, date }));
  const setVisibleHistoryCount = (count: React.SetStateAction<number>) =>
    setHistoryBrowse((previous) => ({
      ...previous,
      visibleCount: typeof count === 'function' ? count(previous.visibleCount) : count,
    }));
  const [showAllGroupChips, setShowAllGroupChips] = useState(false);
  const [showAllDateChips, setShowAllDateChips] = useState(false);
  const [logSequenceId, setLogSequenceId] = useState('');
  const logSequence = savedSequences.find((sequence) => sequence.id === logSequenceId);
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupSchedule, setGroupSchedule] = useState('');
  const [groupLevel, setGroupLevel] = useState<DifficultyLevel>('1.5');
  const [groupFormError, setGroupFormError] = useState('');
  const [message, setMessage] = useState('');
  const [copiedBinderHomeCareId, setCopiedBinderHomeCareId] = useState<string | null>(null);
  const [binderHomeCareFallbackText, setBinderHomeCareFallbackText] = useState<string | null>(null);
  const [historyCopyError, setHistoryCopyError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<SavedSequence | null>(null);
  const [purgeId, setPurgeId] = useState<string | null>(null);
  const purgeEntry = deletedSavedSequences.find((entry) => entry.trashId === purgeId);
  const trashSummaryRef = useRef<HTMLElement>(null);
  const focusAfterTrashAction = (sequenceId?: string) =>
    scheduleRaf(() => {
      const restored = sequenceId ? findSavedOpenButton(sequenceId) : null;
      (restored ?? trashSummaryRef.current ?? savedSearchInputRef.current)?.focus();
    });
  const [pendingOverwrite, setPendingOverwrite] = useState<{
    sequenceId: string;
    mode: 'workbench' | 'stage';
  } | null>(null);
  const [expandedSavedIds, setExpandedSavedIds] = useState<Set<string>>(() => new Set());
  const [printSequence, setPrintSequence] = useState<SavedSequence | null>(null);
  const [savedPreview, setSavedPreview] = useState<SavedSequencePreviewState | null>(null);
  const [savedPreviewError, setSavedPreviewError] = useState('');
  const [preview3dRehearsalOpen, setPreview3dRehearsalOpen] = useState(false);
  const [rehearsalTarget, setRehearsalTarget] = useState<BinderRehearsalTarget | null>(null);
  const rehearsalTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [qrShareSequence, setQrShareSequence] = useState<SavedSequence | null>(null);
  const [showBinderCueSheet, setShowBinderCueSheet] = useState(false);
  const [showBinderVisual3dSheet, setShowBinderVisual3dSheet] = useState(true);
  const [groupObsDrawerOpen, setGroupObsDrawerOpen] = useState(
    () => loadGroupObservationLocalHistory().length > 0,
  );
  const [reopenedHistoryId, setReopenedHistoryId] = useState<string | null>(null);
  const savedSearchInputRef = useRef<HTMLInputElement | null>(null);
  const historyStepsRef = useRef<HTMLOListElement>(null);
  const historySearchInputRef = useRef<HTMLInputElement | null>(null);
  const savedFilterNoopToggleRef = useRef<HTMLButtonElement | null>(null);
  const overwriteTriggerRef = useRef<HTMLButtonElement | null>(null);
  const overwriteConfirmBtnRef = useRef<HTMLButtonElement | null>(null);
  const groupNameInputRef = useRef<HTMLInputElement | null>(null);
  const allGroupsChipRef = useRef<HTMLButtonElement | null>(null);
  const groupMoreToggleRef = useRef<HTMLButtonElement | null>(null);
  const allDatesChipRef = useRef<HTMLButtonElement | null>(null);
  const dateMoreToggleRef = useRef<HTMLButtonElement | null>(null);
  const reopenedTriggerRef = useRef<HTMLButtonElement | null>(null);
  const printTriggerRef = useRef<HTMLButtonElement | null>(null);
  const savedPreviewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const savedPreviewCopyActionRef = useRef<HTMLButtonElement | null>(null);
  const savedPreviewConfirmRef = useRef<HTMLButtonElement | null>(null);
  const openingCopyRef = useRef(false);
  const groupErrorId = useId();
  const savedMorePrefix = useId();

  const toggleSavedDetails = (id: string) => {
    setPendingDelete(null);
    setPendingOverwrite(null);
    setExpandedSavedIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const exercisesMap = useMemo(() => new Map(exercises.map((ex) => [ex.id, ex])), [exercises]);
  const draftMovementCount = useMemo(() => movementCount(activeSteps), [activeSteps]);
  const hasUnsavedWorkbenchDraft = useMemo(
    () =>
      hasUnsavedClassDraft({
        activeSteps,
        savedSequences,
        activeSequenceId,
        activeTitle,
        activeSubtitle,
        activeApparatus,
        activeLevel,
        activeTargetMinutes,
      }),
    [
      activeSteps,
      savedSequences,
      activeSequenceId,
      activeTitle,
      activeSubtitle,
      activeApparatus,
      activeLevel,
      activeTargetMinutes,
    ],
  );

  const actualLogsBySequenceId = useMemo(() => {
    const map = new Map<string, ClassHistoryLog[]>();
    const sortedActual = historyLogs
      .filter((log) => !sampleHistoryIds.has(log.id))
      .sort(compareTeachingHistoryDates);
    for (const log of sortedActual) {
      const list = map.get(log.sequenceId);
      if (list) list.push(log);
      else map.set(log.sequenceId, [log]);
    }
    return map;
  }, [historyLogs]);

  const savedApparatusOptions = useMemo(() => {
    const counts = new Map<ApparatusType | 'mixed', number>();
    for (const seq of savedSequences) {
      counts.set(seq.apparatus, (counts.get(seq.apparatus) ?? 0) + 1);
    }
    return SAVED_APPARATUS_ORDER.filter((apparatus) => (counts.get(apparatus) ?? 0) > 0).map(
      (apparatus) => ({
        id: apparatus,
        label: getApparatusLabelKo(apparatus),
        count: counts.get(apparatus) ?? 0,
      }),
    );
  }, [savedSequences]);

  const taughtSavedCount = useMemo(
    () =>
      savedSequences.filter(
        (seq) => (actualLogsBySequenceId.get(seq.id)?.length ?? 0) > 0 || Boolean(seq.lastTaughtAt),
      ).length,
    [savedSequences, actualLogsBySequenceId],
  );

  const effectiveSavedFilter: SavedQuickFilter = useMemo(() => {
    if (savedFilter === 'all') return 'all';
    if (savedFilter === 'taught') return taughtSavedCount > 0 ? 'taught' : 'all';
    return savedApparatusOptions.some((opt) => opt.id === savedFilter) ? savedFilter : 'all';
  }, [savedFilter, taughtSavedCount, savedApparatusOptions]);

  const showSavedQuickFilters =
    savedSequences.length > 0 && (savedApparatusOptions.length > 1 || taughtSavedCount > 0);
  const trimmedSavedQuery = normalizeSearchToken(query);
  const compactSavedQuery = normalizeCompactSearch(query);
  const routineTagState = useStudioRoutineTags();
  const [selectedRoutineTag, setSelectedRoutineTag] = useState<string | null>(null);
  const [tagSheetTarget, setTagSheetTarget] = useState<{
    id: string | null;
    title: string;
  } | null>(null);
  const activeRoutineTagCounts = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    for (const seq of savedSequences) {
      const assigned = getRoutineTagsForId(routineTagState, seq.id);
      for (const tag of assigned) {
        const key = routineTagCanonicalKey(tag);
        const existing = counts.get(key);
        if (existing) existing.count += 1;
        else counts.set(key, { label: tag, count: 1 });
      }
    }
    return [...counts.values()].sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label, 'ko'),
    );
  }, [savedSequences, routineTagState]);
  const effectiveSelectedRoutineTag = useMemo(() => {
    if (!selectedRoutineTag) return null;
    const key = routineTagCanonicalKey(selectedRoutineTag);
    return activeRoutineTagCounts.some((item) => routineTagCanonicalKey(item.label) === key)
      ? selectedRoutineTag
      : null;
  }, [selectedRoutineTag, activeRoutineTagCounts]);

  const savedAnalyticsById = useMemo(
    () => computeSavedSequencesAnalyticsMap(savedSequences, exercisesMap),
    [savedSequences, exercisesMap],
  );
  const durationMatches = useMemo(
    () =>
      durationLimit > 0
        ? savedSequences.filter(
            (sequence) => getSequenceDurations(sequence.steps).totalSec <= durationLimit * 60,
          )
        : savedSequences,
    [durationLimit, savedSequences],
  );
  const savedFlowCounts = useMemo(
    () => countSavedSequencesByFlowFilter(durationMatches, savedAnalyticsById),
    [durationMatches, savedAnalyticsById],
  );

  const advancedFilterLabel = [
    durationLimit > 0 && `${durationLimit}분 이내`,
    savedFlowFilter === 'high-efficiency' && '전환 85점 이상',
    savedFlowFilter === 'balanced-chain' && '전후 균형',
  ]
    .filter(Boolean)
    .join(' · ');
  const hasActiveSavedFilter =
    Boolean(trimmedSavedQuery) ||
    effectiveSavedFilter !== 'all' ||
    durationLimit > 0 ||
    savedFlowFilter !== 'all' ||
    Boolean(effectiveSelectedRoutineTag);

  const resetSavedFilters = (focusInput = false) => {
    setQuery('');
    setSavedFilter('all');
    setSavedFlowFilter('all');
    setDurationLimit(0);
    setSelectedRoutineTag(null);
    if (focusInput) savedSearchInputRef.current?.focus();
  };

  const rawReusableBlocks = getSavedReusableBlocks();
  const reusableBlocksKey =
    rawReusableBlocks.length === 0 ? '[]' : JSON.stringify(rawReusableBlocks);
  const reusableBlocks = useMemo(
    () =>
      reusableBlocksKey === '[]'
        ? EMPTY_REUSABLE_BLOCKS
        : (JSON.parse(reusableBlocksKey) as typeof rawReusableBlocks),
    [reusableBlocksKey],
  );
  const rawHumanDrafts = getSavedHumanMovementDrafts();
  const humanDraftsKey = rawHumanDrafts.length === 0 ? '[]' : JSON.stringify(rawHumanDrafts);
  const humanDrafts = useMemo(
    () =>
      humanDraftsKey === '[]'
        ? EMPTY_HUMAN_DRAFTS
        : (JSON.parse(humanDraftsKey) as typeof rawHumanDrafts),
    [humanDraftsKey],
  );
  const resolvedHistoryMap = useMemo(() => {
    const map = new Map<string, ResolvedTeachingHistoryView>();
    for (const log of historyLogs)
      map.set(
        log.id,
        teachingHistorySnapshot.resolveTeachingHistoryView(log, exercisesMap, savedSequences, {
          reusableBlocks,
          humanDrafts,
        }),
      );
    return map;
  }, [historyLogs, exercisesMap, savedSequences, reusableBlocks, humanDrafts]);

  const sequences = useMemo(() => {
    const targetTagKey = effectiveSelectedRoutineTag
      ? routineTagCanonicalKey(effectiveSelectedRoutineTag)
      : null;
    const matched: { readonly seq: SavedSequence; readonly updatedMs: number }[] = [];
    for (const s of durationMatches) {
      if (effectiveSavedFilter === 'taught') {
        const isTaught =
          (actualLogsBySequenceId.get(s.id)?.length ?? 0) > 0 || Boolean(s.lastTaughtAt);
        if (!isTaught) continue;
      } else if (effectiveSavedFilter !== 'all' && s.apparatus !== effectiveSavedFilter) {
        continue;
      }
      if (!matchesSavedFlowEfficiencyFilter(savedAnalyticsById.get(s.id), savedFlowFilter)) {
        continue;
      }
      if (targetTagKey !== null) {
        const assigned = getRoutineTagsForId(routineTagState, s.id);
        if (!assigned.some((item) => routineTagCanonicalKey(item) === targetTagKey)) {
          continue;
        }
      }
      if (trimmedSavedQuery) {
        const stepTerms = s.steps
          .map((step) => {
            if (isRestStep(step)) return '휴식 rest';
            const ex = exercisesMap.get(step.exerciseId);
            return ex ? `${ex.nameKo} ${ex.nameEn}` : '';
          })
          .join(' ');
        const latestGroup = actualLogsBySequenceId.get(s.id)?.[0]?.groupName ?? '';
        const customTags = getRoutineTagsForId(routineTagState, s.id).join(' ');
        const searchable = normalizeSearchToken(
          `${s.title} ${s.subtitle} ${getApparatusSearchTerms(s.apparatus)} lv ${s.level} ${s.level} ${s.focusTags?.join(' ')} ${customTags} ${stepTerms} ${latestGroup}`,
        );
        const queryHit =
          searchable.includes(trimmedSavedQuery) ||
          (Boolean(compactSavedQuery) &&
            normalizeCompactSearch(searchable).includes(compactSavedQuery));
        if (!queryHit) continue;
      }
      matched.push({ seq: s, updatedMs: Date.parse(s.updatedAt) });
    }
    matched.sort((a, b) => b.updatedMs - a.updatedMs);
    return matched.map((entry) => entry.seq);
  }, [
    durationMatches,
    effectiveSavedFilter,
    savedFlowFilter,
    savedAnalyticsById,
    effectiveSelectedRoutineTag,
    routineTagState,
    trimmedSavedQuery,
    compactSavedQuery,
    exercisesMap,
    actualLogsBySequenceId,
  ]);

  const totalActualLogsCount = useMemo(
    () => historyLogs.filter((log) => !sampleHistoryIds.has(log.id)).length,
    [historyLogs],
  );
  const groupAndQueryLogs = useMemo(() => {
    const trimmed = normalizeSearchToken(historyQuery);
    const compactQuery = trimmed ? normalizeCompactSearch(historyQuery) : '';
    const matched: ClassHistoryLog[] = [];
    for (const log of historyLogs) {
      if (selectedGroup !== 'all' && log.groupId !== selectedGroup) continue;
      if (trimmed) {
        const resolved = resolvedHistoryMap.get(log.id);
        const snapshotMeta = getHistorySnapshotApparatusAndLevel(log, resolved);
        const stepNames =
          resolved?.steps
            .map(
              (s) =>
                `${s.nameKo} ${s.nameEn} ${s.blockNameKo} ${s.sourceBlockTitle ?? ''} ${s.ideaLineSnapshot ?? ''}`,
            )
            .join(' ') ?? '';
        const dateSource = getTeachingHistoryDateSource(log);
        const searchable = normalizeSearchToken(
          `${resolved?.sequenceTitle ?? log.sequenceTitle} ${resolved?.groupName ?? log.groupName} ${log.instructorReflection} ${getApparatusSearchTerms(snapshotMeta.apparatus)} lv ${snapshotMeta.level} ${snapshotMeta.level} ${INTENSITY_LABELS[log.intensity]} ${getHistoryDateKey(dateSource)} ${dateSource.trim().slice(0, 10)} ${formatDate(dateSource)} ${stepNames}`,
        );
        const queryHit =
          searchable.includes(trimmed) ||
          (Boolean(compactQuery) && normalizeCompactSearch(searchable).includes(compactQuery));
        if (!queryHit) continue;
      }
      matched.push(log);
    }
    return matched.sort(compareTeachingHistoryDates);
  }, [historyLogs, selectedGroup, historyQuery, resolvedHistoryMap]);

  const visibleGroupFilterOptions = useMemo(() => {
    if (showAllGroupChips || classGroups.length <= INITIAL_VISIBLE_GROUP_CHIPS) return classGroups;
    const primarySlice = classGroups.slice(0, INITIAL_VISIBLE_GROUP_CHIPS);
    if (selectedGroup !== 'all' && !primarySlice.some((g) => g.id === selectedGroup)) {
      const activeGroup = classGroups.find((g) => g.id === selectedGroup);
      if (activeGroup) return [...primarySlice, activeGroup];
    }
    return primarySlice;
  }, [classGroups, showAllGroupChips, selectedGroup]);
  const hiddenGroupChipCount = Math.max(0, classGroups.length - visibleGroupFilterOptions.length);
  const hasCollapsibleGroupChips = showAllGroupChips
    ? classGroups.length > INITIAL_VISIBLE_GROUP_CHIPS
    : hiddenGroupChipCount > 0;

  const dateFilterOptions = useMemo(() => {
    const map = new Map<
      string,
      { dateKey: string; label: string; count: number; sampleLogTaughtAt: string }
    >();
    for (const log of groupAndQueryLogs) {
      const dateKey = getHistoryDateKey(getTeachingHistoryDateSource(log));
      const existing = map.get(dateKey);
      if (existing) existing.count += 1;
      else
        map.set(dateKey, {
          dateKey,
          label: formatDate(getTeachingHistoryDateSource(log)),
          count: 1,
          sampleLogTaughtAt: getTeachingHistoryDateSource(log),
        });
    }
    return [...map.values()].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [groupAndQueryLogs]);

  const effectiveSelectedDate = useMemo(
    () =>
      selectedDate !== 'all' && dateFilterOptions.some((o) => o.dateKey === selectedDate)
        ? selectedDate
        : 'all',
    [selectedDate, dateFilterOptions],
  );

  const busiestDateCount = dateFilterOptions.reduce(
    (max, option) => Math.max(max, option.count),
    1,
  );
  const visibleDateFilterOptions = useMemo(() => {
    if (showAllDateChips || dateFilterOptions.length <= INITIAL_VISIBLE_DATE_CHIPS)
      return dateFilterOptions;
    const recentSlice = dateFilterOptions.slice(0, INITIAL_VISIBLE_DATE_CHIPS);
    if (
      effectiveSelectedDate !== 'all' &&
      !recentSlice.some((o) => o.dateKey === effectiveSelectedDate)
    ) {
      const selectedOption = dateFilterOptions.find((o) => o.dateKey === effectiveSelectedDate);
      if (selectedOption) return [...recentSlice, selectedOption];
    }
    return recentSlice;
  }, [dateFilterOptions, showAllDateChips, effectiveSelectedDate]);

  const hiddenDateChipCount = Math.max(
    0,
    dateFilterOptions.length - visibleDateFilterOptions.length,
  );
  const hasCollapsibleDateChips = showAllDateChips
    ? dateFilterOptions.length > INITIAL_VISIBLE_DATE_CHIPS
    : hiddenDateChipCount > 0;

  const logs = useMemo(
    () =>
      effectiveSelectedDate === 'all'
        ? groupAndQueryLogs
        : groupAndQueryLogs.filter(
            (log) => getHistoryDateKey(getTeachingHistoryDateSource(log)) === effectiveSelectedDate,
          ),
    [groupAndQueryLogs, effectiveSelectedDate],
  );
  const visibleLogs = useMemo(
    () => logs.slice(0, visibleHistoryCount),
    [logs, visibleHistoryCount],
  );
  const remainingHistoryCount = Math.max(0, logs.length - visibleLogs.length);

  const groupedLogsByDate = useMemo(() => {
    const groups: Array<{
      dateKey: string;
      dateLabel: string;
      weekdayLabel: string;
      items: ClassHistoryLog[];
    }> = [];
    for (const log of visibleLogs) {
      const dateKey = getHistoryDateKey(getTeachingHistoryDateSource(log));
      const last = groups[groups.length - 1];
      if (last && last.dateKey === dateKey) last.items.push(log);
      else
        groups.push({
          dateKey,
          dateLabel: formatDate(getTeachingHistoryDateSource(log)),
          weekdayLabel: formatDateWithWeekday(getTeachingHistoryDateSource(log)),
          items: [log],
        });
    }
    return groups;
  }, [visibleLogs]);

  const actualLogs = useMemo(() => logs.filter((log) => !sampleHistoryIds.has(log.id)), [logs]);
  const trimmedHistoryQuery = normalizeSearchToken(historyQuery);
  const hasActiveHistoryFilter =
    Boolean(trimmedHistoryQuery) || selectedGroup !== 'all' || effectiveSelectedDate !== 'all';
  const resetHistoryFilters = (focusInput = false) => {
    setHistoryQuery('');
    setSelectedGroup('all');
    setSelectedDate('all');
    setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
    if (focusInput) historySearchInputRef.current?.focus();
  };
  const recent = useMemo(() => actualLogs.slice(0, 3), [actualLogs]);
  const draftIds = useMemo(
    () => new Set(activeSteps.filter((step) => !isRestStep(step)).map((step) => step.exerciseId)),
    [activeSteps],
  );
  const { snapshotExerciseNames, mostUsed } = useMemo(() => {
    const nextCounts = new Map<string, number>();
    const nextNames = new Map<string, string>();
    for (const log of actualLogs.slice(0, 5)) {
      const resolved = resolvedHistoryMap.get(log.id);
      if (resolved) {
        for (const step of resolved.steps) {
          if (step.kind === 'exercise' && step.exerciseId && step.fromSnapshot)
            nextNames.set(step.exerciseId, step.nameKo);
        }
      }
      for (const id of new Set(historyMovementIds(log)))
        nextCounts.set(id, (nextCounts.get(id) ?? 0) + 1);
    }
    return {
      snapshotExerciseNames: nextNames,
      mostUsed: [...nextCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
    };
  }, [actualLogs, resolvedHistoryMap]);

  const reopenedLog = reopenedHistoryId
    ? historyLogs.find((item) => item.id === reopenedHistoryId)
    : undefined;
  const reopenedView = reopenedHistoryId
    ? (resolvedHistoryMap.get(reopenedHistoryId) ?? null)
    : null;
  const reopenedHasTimes = Boolean(
    reopenedLog?.stepsSnapshot?.length || reopenedView?.hasPreservedSnapshot,
  );
  const reopenedSnapshotMeta = reopenedView
    ? getHistorySnapshotApparatusAndLevel(reopenedLog, reopenedView)
    : null;
  const storageStatus = getRecoveryStorageStatus();
  const hasStorageIssue = Boolean(persistenceError) || !storageStatus.ok;
  const unpersistedRamCount = useMemo(
    () =>
      hasStorageIssue
        ? savedSequences.filter(
            (seq) =>
              !sampleSequenceIds.has(seq.id) &&
              !isSavedSequencePersistedOnDisk(seq, persistenceError, storageStatus.ok),
          ).length
        : 0,
    [hasStorageIssue, savedSequences, persistenceError, storageStatus.ok],
  );
  const handleEmergencyBackupExport = () => {
    const ok = downloadEmergencyBackupJson();
    setMessage(
      ok
        ? '이 창의 변경 내용까지 JSON 파일로 백업했어요.'
        : '백업 파일을 만들지 못했습니다. 브라우저 다운로드 권한을 확인해 주세요.',
    );
  };

  const loadingSequenceRef = useRef(false);
  const executeLoadSavedSequence = (sequenceId: string, mode: 'workbench' | 'stage') => {
    if (loadingSequenceRef.current) return;
    loadingSequenceRef.current = true;
    try {
      setPendingOverwrite(null);
      setPendingDelete(null);
      if (!hasUnsavedWorkbenchDraft && activeSteps.length > 0 && activeSequenceId === sequenceId) {
        setActiveTab(mode);
        return;
      }
      loadSequenceIntoWorkbench(sequenceId);
      if (mode === 'stage') setActiveTab('stage');
    } finally {
      scheduleTimeout(() => {
        loadingSequenceRef.current = false;
      }, 0);
    }
  };

  const requestOpenSavedSequence = (
    sequence: SavedSequence,
    mode: 'workbench' | 'stage',
    triggerEl?: HTMLButtonElement | null,
  ) => {
    if (hasUnsavedWorkbenchDraft) {
      overwriteTriggerRef.current = triggerEl ?? null;
      setPendingDelete(null);
      setPendingOverwrite({ sequenceId: sequence.id, mode });
      scheduleRaf(() => {
        overwriteConfirmBtnRef.current?.focus();
      });
      return;
    }
    executeLoadSavedSequence(sequence.id, mode);
  };

  const cancelPendingOverwrite = () => {
    const trigger = overwriteTriggerRef.current;
    setPendingOverwrite(null);
    if (trigger?.isConnected) {
      trigger.focus();
    }
  };

  const sheetFor = (sequence: SavedSequence) => {
    const durations = getSequenceDurations(sequence.steps);
    return `시간 구성: 총 ${minutesLabel(durations.totalSec)}분 · 동작·설명·전환 ${minutesLabel(durations.exerciseSec)}분 · 휴식 ${minutesLabel(durations.restSec)}분\n\n${formatSequenceAsStudioSheet(sequence.title, sequence.subtitle, sequence.steps, exercisesMap, reformerBrand)}`;
  };
  const downloadTxt = (filename: string, content: string, bannerMsg: string) => {
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    scheduleTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage(bannerMsg);
  };
  const exportText = (sequence: SavedSequence) =>
    downloadTxt(
      `${sequence.title.replace(/[\\/:*?"<>|]/g, '-') || 'pilates-sequence'}.txt`,
      `동작 시간에는 양쪽 운동과 설명, 동작을 바꾸는 시간이 들어가요. 전체 수업 시간에는 휴식도 포함돼요.\n스프링은 실제 기구에서 확인하세요.\n\n${sheetFor(sequence)}`,
      '텍스트 파일을 내보냈습니다.',
    );
  const exportMarkdown = (sequence: SavedSequence) =>
    downloadTxt(
      `${sequence.title.replace(/[\\/:*?"<>|]/g, '-') || 'pilates-sequence'}.md`,
      formatSequenceAsMarkdownCueSheet(sequence, exercisesMap),
      '수업 진행표를 마크다운 파일로 저장했어요.',
    );
  const exportJson = (sequence: SavedSequence) =>
    downloadTxt(
      `${sequence.title.replace(/[\\/:*?"<>|]/g, '-') || 'pilates-sequence'}.json`,
      formatSequenceAsPortableJson(sequence),
      '수업을 JSON 파일로 저장했어요.',
    );
  const exportHistorySnapshotText = (viewItem: ResolvedTeachingHistoryView) =>
    downloadTxt(
      `${viewItem.sequenceTitle.replace(/[\\/:*?"<>|]/g, '-') || 'pilates-history'}-${getTeachingHistoryDateSource(viewItem).slice(0, 10)}.txt`,
      teachingHistorySnapshot.formatTeachingHistorySnapshotText(viewItem),
      '수업 기록 파일을 만들었어요.',
    );
  const createGroup = (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedName = normalizeSearchToken(groupName);
    if (!normalizedName) {
      setGroupFormError('수업 그룹 별칭을 입력해 주세요.');
      groupNameInputRef.current?.focus();
      return;
    }
    if (classGroups.some((g) => normalizeSearchToken(g.name) === normalizedName)) {
      setGroupFormError('이미 같은 이름의 수업 그룹이 있습니다.');
      groupNameInputRef.current?.focus();
      return;
    }
    setGroupFormError('');
    addClassGroup({
      name: groupName.trim(),
      type: 'group',
      defaultLevel: groupLevel,
      scheduleLabel: groupSchedule.trim(),
      notes: '',
    });
    setGroupName('');
    setGroupSchedule('');
    setShowGroupForm(false);
    const groupErr = getLastStorageError() ?? usePilatesStore.getState().persistenceError;
    setMessage(
      groupErr
        ? '저장 공간이 부족해 그룹 정보가 이 창에만 남아 있어요. 닫기 전에 JSON 백업을 저장하세요.'
        : '수업 그룹을 추가했어요.',
    );
  };
  const duplicatingRef = useRef(false);
  const duplicateSequence = (sequenceId: string) => {
    if (duplicatingRef.current) return;
    duplicatingRef.current = true;
    try {
      if (duplicateSavedSequence(sequenceId)) {
        const dupErr = getLastStorageError() ?? usePilatesStore.getState().persistenceError;
        setMessage(
          dupErr
            ? '저장 공간이 부족해 복사본이 이 창에만 남아 있어요. 닫기 전에 JSON 백업을 저장하세요.'
            : '복사본을 저장했습니다. 원본의 기록은 그대로 유지됩니다.',
        );
      }
    } finally {
      scheduleTimeout(() => {
        duplicatingRef.current = false;
      }, 0);
    }
  };
  const duplicateAndOpenInWorkbench = (
    sequence: SavedSequence,
    triggerEl?: HTMLButtonElement | null,
  ) => {
    if (openingCopyRef.current) return;
    const expectedState = usePilatesStore.getState();
    if (hasUnsavedClassDraft(expectedState)) {
      openSavedPreview(sequence, triggerEl, true);
      return;
    }
    executeOpenCopy(sequence.id, expectedState);
  };

  const prefetchHistoryLogLeadMeshes = (
    log: ClassHistoryLog,
    resolved: ResolvedTeachingHistoryView,
  ) => {
    const payload = buildHistoryRehearsalPayload(log, resolved, exercises);
    if (payload.steps.length === 0) return;
    prefetchSequenceLeadMeshesOffThread({
      steps: payload.steps,
      exercisesById: new Map(payload.exercises.map((ex) => [ex.id, ex])),
    });
  };

  const openSavedPreview = (
    sequence: SavedSequence,
    triggerEl?: HTMLButtonElement | null,
    confirmCopy = false,
    initialStepId?: string,
  ) => {
    if (openingCopyRef.current) return;
    const expectedState = usePilatesStore.getState();
    const currentSource = expectedState.savedSequences.find((item) => item.id === sequence.id);
    if (!currentSource) {
      setMessage('저장한 수업을 찾을 수 없어요. 목록에서 다시 선택해 주세요.');
      return;
    }
    prefetchSequenceLeadMeshesOffThread({
      steps: currentSource.steps,
      exercisesById: exercisesMap,
    });
    savedPreviewTriggerRef.current = triggerEl ?? null;
    setPendingDelete(null);
    setPendingOverwrite(null);
    setSavedPreviewError('');
    setPreview3dRehearsalOpen(false);
    setSavedPreview({
      sequence: currentSource,
      expectedState,
      confirmCopy,
      initialStepIndex: initialStepId
        ? Math.max(
            0,
            currentSource.steps.findIndex((step) => step.stepId === initialStepId),
          )
        : 0,
    });
    if (confirmCopy) {
      scheduleRaf(() => savedPreviewConfirmRef.current?.focus());
    }
  };

  const closeSavedPreview = () => {
    const trigger = savedPreviewTriggerRef.current;
    setSavedPreview(null);
    setSavedPreviewError('');
    setPreview3dRehearsalOpen(false);
    scheduleRaf(() => {
      (trigger?.isConnected ? trigger : savedSearchInputRef.current)?.focus();
    });
  };

  const openSaved3dRehearsal = (sequence: SavedSequence, triggerEl?: HTMLButtonElement | null) => {
    prefetchSequenceLeadMeshesOffThread({
      steps: sequence.steps,
      exercisesById: exercisesMap,
    });
    rehearsalTriggerRef.current = triggerEl ?? null;
    setRehearsalTarget({
      sequenceTitle: sequence.title,
      sequenceSubtitle: sequence.subtitle,
      steps: sequence.steps,
      exercises,
      targetMinutes: sequence.targetMinutes,
      savedSequence: sequence,
    });
  };

  const openHistory3dRehearsal = (
    log: ClassHistoryLog,
    resolved: ResolvedTeachingHistoryView,
    triggerEl?: HTMLButtonElement | null,
  ) => {
    const payload = buildHistoryRehearsalPayload(log, resolved, exercises);
    if (payload.steps.length === 0) return;
    prefetchSequenceLeadMeshesOffThread({
      steps: payload.steps,
      exercisesById: new Map(payload.exercises.map((ex) => [ex.id, ex])),
    });
    rehearsalTriggerRef.current = triggerEl ?? null;
    setRehearsalTarget({
      sequenceTitle: resolved.sequenceTitle,
      sequenceSubtitle: `${resolved.groupName} · ${formatDate(getTeachingHistoryDateSource(resolved))} 기록`,
      steps: payload.steps,
      exercises: payload.exercises,
      targetMinutes: payload.targetMinutes,
      historyLogId: log.id,
      canCopyHistory: resolved.canCopyToNextClass,
    });
  };

  const close3dRehearsal = () => {
    const trigger = rehearsalTriggerRef.current;
    setRehearsalTarget(null);
    if (trigger?.isConnected) {
      scheduleRaf(() => trigger.focus());
    }
  };

  const executeOpenCopy = (
    sequenceId: string,
    expectedState: ReturnType<typeof usePilatesStore.getState>,
  ) => {
    if (openingCopyRef.current) return;
    openingCopyRef.current = true;
    const result = usePilatesStore.getState().openSavedSequenceCopy(sequenceId, expectedState);
    if (!result.success) {
      openingCopyRef.current = false;
      if (savedPreview) setSavedPreviewError(result.message);
      else setMessage(result.message);
      return;
    }
    // Navigation unmounts the binder. Keep this request consumed until then.
    setSavedPreview(null);
    setSavedPreviewError('');
    setMessage(result.message);
  };

  const requestPreviewCopy = () => {
    if (!savedPreview || openingCopyRef.current) return;
    if (hasUnsavedWorkbenchDraft && !savedPreview.confirmCopy) {
      setSavedPreview({ ...savedPreview, confirmCopy: true });
      scheduleRaf(() => savedPreviewConfirmRef.current?.focus());
      return;
    }
    executeOpenCopy(savedPreview.sequence.id, savedPreview.expectedState);
  };

  const refreshSavedPreview = () => {
    if (!savedPreview) return;
    const current = usePilatesStore.getState();
    const sequence = current.savedSequences.find((item) => item.id === savedPreview.sequence.id);
    if (!sequence) {
      setSavedPreviewError('저장한 수업에서 삭제됐어요. 닫고 다른 수업을 선택해 주세요.');
      return;
    }
    setSavedPreviewError('');
    setSavedPreview({ sequence, expectedState: current, confirmCopy: false });
    scheduleRaf(() => savedPreviewCopyActionRef.current?.focus());
  };
  const copyingRef = useRef(false);
  const copyHistory = (logId: string) => {
    if (copyingRef.current) return;
    copyingRef.current = true;
    try {
      const stateBeforeLoad = usePilatesStore.getState();
      teachingHistorySnapshot.copyHistoryLogIntoWorkbenchSafely(logId, usePilatesStore);
      const after = usePilatesStore.getState();
      setHistoryCopyError(after === stateBeforeLoad ? '' : (after.generationError ?? ''));
    } finally {
      copyingRef.current = false;
    }
  };

  const applyAdaptivePrescription = (prescription: AdaptiveNextClassPrescription | null) => {
    if (!prescription) return;
    const expected = usePilatesStore.getState();
    const result = applyPresetDraft(
      {
        steps: prescription.steps,
        title: prescription.draftTitle,
        subtitle: prescription.draftSubtitle,
        targetMinutes: prescription.targetMinutes,
      },
      'replace',
      expected,
    );
    if (result.success) {
      setHistoryCopyError('');
      setMessage(result.message);
      setActiveTab('workbench');
    } else {
      setHistoryCopyError(result.message);
    }
  };

  const applySingleLogAdaptive = (log: ClassHistoryLog) => {
    if (sampleHistoryIds.has(log.id)) return;
    const singlePrescription = buildAdaptiveNextClassDraft({
      logs: [log],
      exercises,
      ownedEquipment,
      fallbackTargetMinutes: activeTargetMinutes || 50,
    });
    applyAdaptivePrescription(singlePrescription);
  };

  const copyBinder5MinHomeCareBrief = async (params: {
    readonly targetId: string;
    readonly sequenceTitleKo: string;
    readonly dateLabelKo?: string;
    readonly anteriorPct: number;
    readonly posteriorPct: number;
  }) => {
    const point = buildCoreBalance5MinMatPointFromRatios(
      {
        anteriorPct: params.anteriorPct,
        posteriorPct: params.posteriorPct,
      },
      { exercises },
    );
    const text = formatInstructor5MinMatClosingBriefKo({
      sequenceTitleKo: params.sequenceTitleKo,
      dateLabelKo: params.dateLabelKo,
      point,
    });
    const ok = await copyTextToClipboardSafe(text);
    setCopiedBinderHomeCareId(params.targetId);
    setBinderHomeCareFallbackText(ok ? null : text);
    setMessage(
      ok
        ? `'${params.sequenceTitleKo}' 수업 후 5분 매트 복습 안내문을 복사했습니다.`
        : `'${params.sequenceTitleKo}' 5분 매트 복습 안내문을 아래 미리보기 상자에 열었습니다.`,
    );
  };

  const handleRovingKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
    selector: string,
    isExpanded: boolean,
    setExpanded: React.Dispatch<React.SetStateAction<boolean>>,
    toggleRef: React.RefObject<HTMLButtonElement | null>,
    activateOnNavigate = false,
  ) => {
    if (event.key === 'Escape' && isExpanded) {
      event.preventDefault();
      setExpanded(false);
      toggleRef.current?.focus();
      return;
    }
    if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key))
      return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(selector));
    const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (currentIndex === -1 || buttons.length === 0) return;
    event.preventDefault();
    const nextIndex =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? buttons.length - 1
          : event.key === 'ArrowRight' || event.key === 'ArrowDown'
            ? (currentIndex + 1) % buttons.length
            : (currentIndex - 1 + buttons.length) % buttons.length;
    const nextButton = buttons[nextIndex];
    nextButton?.focus();
    if (activateOnNavigate) nextButton?.click();
  };

  const closePrintModal = () => {
    const trigger = printTriggerRef.current;
    setPrintSequence(null);
    if (trigger?.isConnected) {
      trigger.focus();
      scheduleTimeout(() => {
        if (trigger.isConnected) trigger.focus();
      }, 0);
    }
  };

  const continueFromPrintModal = () => {
    if (!printSequence) return;
    const target = printSequence;
    const cardOpenBtn = findSavedOpenButton(target.id);
    setPrintSequence(null);
    requestOpenSavedSequence(target, 'workbench', cardOpenBtn ?? printTriggerRef.current);
  };

  const closeReopenedModal = () => {
    const trigger = reopenedTriggerRef.current;
    setReopenedHistoryId(null);
    if (trigger?.isConnected) {
      trigger.focus();
      scheduleTimeout(() => {
        if (trigger.isConnected) trigger.focus();
      }, 0);
    }
  };

  const selectedGroupLabel =
    selectedGroup === 'all'
      ? '전체 그룹'
      : (classGroups.find((group) => group.id === selectedGroup)?.name ?? '선택 그룹');
  const selectedDateLabel =
    effectiveSelectedDate === 'all'
      ? '전체 날짜'
      : (dateFilterOptions.find((date) => date.dateKey === effectiveSelectedDate)?.label ??
        effectiveSelectedDate);
  const savedPreviewIsStale = Boolean(savedPreview && savedPreview.expectedState !== storeState);
  const savedPreviewDurations = savedPreview
    ? getSequenceDurations(savedPreview.sequence.steps)
    : null;
  const previewCurrentDraft = savedPreview?.expectedState;
  const previewCurrentDurations = previewCurrentDraft
    ? getSequenceDurations(previewCurrentDraft.activeSteps)
    : null;

  return (
    <div
      className={`teaching-collection flow-binder ${view === 'history' ? 'teaching-collection--history' : 'teaching-collection--saved'}`}
    >
      <MovementWorkspaceCover
        notebook
        title={
          <>
            {view === 'saved' ? '저장한 수업' : '진행 기록'}{' '}
            <PfBadge
              tone="neutral"
              shape="rect"
              className="teaching-count"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {view === 'saved' ? savedSequences.length : totalActualLogsCount}
            </PfBadge>
          </>
        }
        description={
          view === 'saved'
            ? savedSequences.length
              ? '수업 준비와 리허설'
              : '저장한 수업이 여기에 모입니다.'
            : '날짜별 수업과 강사 메모'
        }
      >
        <PfButton
          className="cover-primary-action"
          variant={view === 'saved' ? 'primary' : 'secondary'}
          aria-expanded={view === 'history' ? showGroupForm : undefined}
          onClick={() => {
            if (view === 'saved') setActiveTab('workbench');
            else {
              setGroupFormError('');
              setShowGroupForm((v) => !v);
            }
          }}
        >
          {view === 'saved' ? (
            <>
              <Plus size={17} /> 수업 만들기
            </>
          ) : (
            <>
              <Users size={17} /> 수업 그룹 추가
            </>
          )}
        </PfButton>
      </MovementWorkspaceCover>
      {view === 'history' || persistenceError || !storageStatus.ok ? (
        <div
          className="teaching-separation-banner"
          aria-label={view === 'saved' ? '계획 및 템플릿 구분 안내' : '수업 기록 저장 안내'}
        >
          <span
            className={`teaching-record-kind-badge ${view === 'saved' ? 'is-plan' : 'is-history'}`}
          >
            <ShieldCheck size={14} />
            {view === 'saved' ? '수업 계획 · 수정하고 다시 사용' : '진행한 수업 · 당시 내용 보존'}
          </span>
          <span
            className="teaching-contract-status"
            role={persistenceError || !storageStatus.ok ? 'alert' : undefined}
          >
            {persistenceError || !storageStatus.ok
              ? `기기 저장 확인 필요: ${persistenceError ?? (!storageStatus.ok ? storageStatus.message : '')}`
              : '이 기기 저장 사용 중'}
            {' · '}
            {cloudPhase === 'signed-in'
              ? `계정 연결됨 (${cloudUser?.email ?? '강사 계정'}${cloudBackup?.exists ? ' · 백업 있음' : ' · 계정 백업 미연결'})`
              : cloudPhase === 'unavailable'
                ? '계정 백업 미연결'
                : cloudPhase === 'checking'
                  ? '계정 확인 중 · 기기 자료 사용 중'
                  : '로그아웃 상태 · 기기 자료 사용 중'}
          </span>
        </div>
      ) : null}
      {hasStorageIssue && (
        <div
          className="pf-binder-backup-guidance"
          data-testid="binder-emergency-backup-strip"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            margin: '0 0 12px',
            padding: '10px 14px',
            borderRadius: '12px',
            background: '#fff8ee',
            border: '1px solid #e7c294',
            color: '#6b3b10',
            fontSize: '0.84rem',
          }}
        >
          <span>
            변경 내용이 이 창에만 남아 있어요. 새로고침 전에 JSON 백업을 저장하고 기기 공간을 확보한 뒤 다시 저장하세요.
          </span>
          <PfButton variant="secondary" onClick={handleEmergencyBackupExport}>
            <ArrowDownToLine size={15} aria-hidden="true" /> 전체 JSON 백업 내보내기
          </PfButton>
        </div>
      )}
      {message && (
        <PfStatusBanner tone={hasStorageIssue ? 'warning' : 'success'}>{message}</PfStatusBanner>
      )}
      {binderHomeCareFallbackText && (
        <textarea
          readOnly
          rows={4}
          data-testid="binder-homecare-copy-preview"
          aria-label="수업 후 5분 매트 코어 밸런스 복습 안내문 미리보기"
          value={binderHomeCareFallbackText}
          style={{
            width: '100%',
            margin: '0 0 12px',
            padding: '8px 10px',
            borderRadius: '10px',
            border: '1px solid rgba(30, 70, 54, 0.22)',
            background: '#FAF8F3',
            color: '#1C1B18',
            fontSize: '0.76rem',
            lineHeight: 1.45,
            resize: 'vertical',
          }}
        />
      )}
      {view === 'history' && historyCopyError && <PfFormError>{historyCopyError}</PfFormError>}
      {view === 'saved' ? (
        <>
          <MobileSubPageBar
            ariaLabel="수업과 동작 묶음 전환"
            activeId={p12SavedSection}
            options={[
              { id: 'sequences', label: '전체 수업', badge: savedSequences.length },
              {
                id: 'blocks',
                label: '동작 묶음',
                badge: reusableBlocks.length + OFFLINE_BLOCK_PRESETS.slice(0, 6).length,
              },
            ]}
            onSelect={setP12SavedSection}
          />
          <div
            className="flow-binder-browser"
            data-subpage-hidden={p12SavedSection === 'blocks' ? 'true' : undefined}
          >
            <div className="teaching-collection-toolbar">
              <div className="teaching-search-row">
                <PfSearchField
                  ref={savedSearchInputRef}
                  label="저장한 수업 검색"
                  wrapperClassName="teaching-search"
                  placeholder="제목, 기구, 동작, 반 이름"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (isImeComposing(e)) return;
                    if (e.key === 'Escape' && query.length > 0) {
                      e.preventDefault();
                      e.stopPropagation();
                      setQuery('');
                    }
                  }}
                />
                {query.length > 0 && (
                  <button
                    type="button"
                    className="teaching-search-clear"
                    aria-label="저장한 수업 검색어 지우기"
                    onClick={() => {
                      setQuery('');
                      savedSearchInputRef.current?.focus();
                    }}
                  >
                    <X size={15} aria-hidden="true" />
                    <span>지우기</span>
                  </button>
                )}
              </div>
              <span
                className="muted"
                data-testid="binder-browser-save-caption"
                style={hasStorageIssue ? { color: '#8a4214', fontWeight: 650 } : undefined}
              >
                {hasStorageIssue
                  ? unpersistedRamCount > 0
                    ? `최근 수정 순 · 이 창에만 있는 수업 ${unpersistedRamCount}개 포함 (JSON 백업 권장)`
                    : '최근 수정 순 · 기기 저장 확인 필요 (JSON 백업 권장)'
                  : '최근 수정 순 · 이 브라우저에 저장됨'}
              </span>
              {savedSequences.length > 0 && (
                <details
                  className="lesson-search-tools"
                  onKeyDown={(event) => {
                    if (event.key !== 'Escape' || !event.currentTarget.open) return;
                    event.preventDefault();
                    event.stopPropagation();
                    event.currentTarget.open = false;
                    event.currentTarget.querySelector('summary')?.focus();
                  }}
                >
                  <summary data-active={Boolean(advancedFilterLabel)}>
                    <SlidersHorizontal size={16} aria-hidden="true" />
                    필터 {advancedFilterLabel && <span>{sequences.length}개</span>}
                  </summary>
                  <div className="lesson-search-body">
                    <select
                      value={durationLimit}
                      aria-label="수업 길이"
                      onChange={(event) => setDurationLimit(Number(event.target.value))}
                    >
                      <option value={0}>전체 시간</option>
                      {[15, 30, 45, 50, 60, 90].map((minutes) => (
                        <option key={minutes} value={minutes}>
                          {minutes}분 이내
                        </option>
                      ))}
                    </select>
                    <div
                      data-testid="binder-saved-chain-efficiency-filter-bar"
                      role="group"
                      aria-label="전·후면 체인 균형 및 전환 효율 필터"
                    >
                      <button
                        type="button"
                        data-testid="binder-saved-flow-filter-all"
                        aria-pressed={savedFlowFilter === 'all'}
                        onClick={() => setSavedFlowFilter('all')}
                      >
                        전체 흐름 {durationMatches.length}
                      </button>
                      <button
                        type="button"
                        data-testid="binder-saved-flow-filter-high-efficiency"
                        aria-pressed={savedFlowFilter === 'high-efficiency'}
                        onClick={() =>
                          setSavedFlowFilter((prev) =>
                            prev === 'high-efficiency' ? 'all' : 'high-efficiency',
                          )
                        }
                      >
                        전환 85점 이상 ({savedFlowCounts.highEfficiencyCount})
                      </button>
                      <button
                        type="button"
                        data-testid="binder-saved-flow-filter-balanced-chain"
                        aria-pressed={savedFlowFilter === 'balanced-chain'}
                        onClick={() =>
                          setSavedFlowFilter((prev) =>
                            prev === 'balanced-chain' ? 'all' : 'balanced-chain',
                          )
                        }
                      >
                        전·후면 균형 ({savedFlowCounts.balancedChainCount})
                      </button>
                    </div>
                    {activeRoutineTagCounts.length === 0 && (
                      <button
                        type="button"
                        className="pf-binder-quiet-tag-btn"
                        data-testid="binder-open-tag-manager-btn"
                        onClick={() =>
                          setTagSheetTarget({ id: null, title: '스튜디오 루틴 태그 관리' })
                        }
                      >
                        태그 관리
                      </button>
                    )}
                  </div>
                </details>
              )}
            </div>
            {deletedSavedSequences.length > 0 && (
              <details className="binder-trash">
                <summary ref={trashSummaryRef}>휴지통 ({deletedSavedSequences.length})</summary>
                <p>휴지통은 이 브라우저에 보관됩니다. 백업에 담으려면 먼저 수업을 복구하세요.</p>
                <ul>
                  {deletedSavedSequences.map(({ trashId, deletedAt, sequence }) => {
                    const asCopy = savedSequences.some((saved) => saved.id === sequence.id);
                    const restoreLabel = asCopy ? '사본으로 복구' : '복구';
                    return (
                      <li key={trashId}>
                        <div>
                          <strong>{sequence.title}</strong>
                          <small>
                            {getApparatusLabelKo(sequence.apparatus)} · {formatDate(deletedAt)} 삭제
                            {asCopy && ' · 같은 ID의 수업이 저장되어 있습니다.'}
                          </small>
                        </div>
                        <PfButton
                          variant="secondary"
                          aria-label={`${sequence.title} ${restoreLabel}`}
                          onClick={() => {
                            const result = restoreDeletedSequence(trashId, asCopy);
                            setMessage(result.message);
                            if (result.success) focusAfterTrashAction(result.sequenceId);
                          }}
                        >
                          {restoreLabel}
                        </PfButton>
                        <PfButton
                          variant="ghost"
                          aria-label={`${sequence.title} 영구 삭제`}
                          onClick={() => setPurgeId(trashId)}
                        >
                          영구 삭제
                        </PfButton>
                      </li>
                    );
                  })}
                </ul>
              </details>
            )}
            {purgeEntry && (
              <LightDismissDialog
                open
                title="휴지통에서 영구 삭제"
                onClose={() => setPurgeId(null)}
                maxWidth="440px"
              >
                <p>
                  ‘{purgeEntry.sequence.title}’ 수업을 영구 삭제하면 이 휴지통에서 복구할 수
                  없습니다.
                </p>
                <div className="teaching-form-actions">
                  <PfButton variant="secondary" onClick={() => setPurgeId(null)}>
                    취소
                  </PfButton>
                  <PfButton
                    variant="danger"
                    onClick={() => {
                      const result = purgeDeletedSequence(purgeEntry.trashId);
                      setMessage(result.message);
                      setPurgeId(null);
                      focusAfterTrashAction();
                    }}
                  >
                    영구 삭제 확인
                  </PfButton>
                </div>
              </LightDismissDialog>
            )}
            {showSavedQuickFilters && (
              <div
                className="pf-tabs pf-tabs--pills teaching-saved-quick-filters"
                role="group"
                aria-label="저장한 수업 빠른 필터"
                onKeyDown={(e) =>
                  handleRovingKeyDown(
                    e,
                    'button.teaching-saved-filter-pill:not(:disabled)',
                    false,
                    () => undefined,
                    savedFilterNoopToggleRef,
                    true,
                  )
                }
              >
                <button
                  type="button"
                  aria-pressed={effectiveSavedFilter === 'all'}
                  className={`pf-tab teaching-saved-filter-pill ${effectiveSavedFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setSavedFilter('all')}
                >
                  {effectiveSavedFilter === 'all' && (
                    <motion.span
                      layoutId={prefersReduced ? undefined : 'pf-binder-filter-pill'}
                      className="pf-seg-pill"
                      aria-hidden="true"
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { type: 'spring', duration: 0.24, bounce: 0 }
                      }
                    />
                  )}
                  <span>전체</span>{' '}
                  <span className="teaching-saved-filter-count">{savedSequences.length}</span>
                </button>
                {savedApparatusOptions.length > 1 &&
                  savedApparatusOptions.map((opt) => (
                    <button
                      type="button"
                      key={opt.id}
                      aria-pressed={effectiveSavedFilter === opt.id}
                      className={`pf-tab teaching-saved-filter-pill ${effectiveSavedFilter === opt.id ? 'active' : ''}`}
                      onClick={() => setSavedFilter(opt.id)}
                    >
                      {effectiveSavedFilter === opt.id && (
                        <motion.span
                          layoutId={prefersReduced ? undefined : 'pf-binder-filter-pill'}
                          className="pf-seg-pill"
                          aria-hidden="true"
                          transition={
                            prefersReduced
                              ? { duration: 0 }
                              : { type: 'spring', duration: 0.24, bounce: 0 }
                          }
                        />
                      )}
                      <span>{opt.label}</span>{' '}
                      <span className="teaching-saved-filter-count">{opt.count}</span>
                    </button>
                  ))}
                {taughtSavedCount > 0 && (
                  <button
                    type="button"
                    aria-pressed={effectiveSavedFilter === 'taught'}
                    className={`pf-tab teaching-saved-filter-pill ${effectiveSavedFilter === 'taught' ? 'active' : ''}`}
                    onClick={() => setSavedFilter('taught')}
                  >
                    {effectiveSavedFilter === 'taught' && (
                      <motion.span
                        layoutId={prefersReduced ? undefined : 'pf-binder-filter-pill'}
                        className="pf-seg-pill"
                        aria-hidden="true"
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { type: 'spring', duration: 0.24, bounce: 0 }
                        }
                      />
                    )}
                    <span>최근 수업 있음</span>{' '}
                    <span className="teaching-saved-filter-count">{taughtSavedCount}</span>
                  </button>
                )}
              </div>
            )}
            {savedSequences.length > 0 && activeRoutineTagCounts.length > 0 && (
              <div
                className="pf-routine-tag-filter-bar"
                data-testid="binder-routine-tag-filter-bar"
                role="region"
                aria-label="내 루틴 태그 필터"
              >
                <span className="pf-routine-tag-filter-bar__label">내 태그</span>
                {activeRoutineTagCounts.map((item) => {
                  const isSelected =
                    Boolean(effectiveSelectedRoutineTag) &&
                    routineTagCanonicalKey(effectiveSelectedRoutineTag!) ===
                      routineTagCanonicalKey(item.label);
                  return (
                    <button
                      key={item.label}
                      type="button"
                      className={`pf-routine-tag-chip ${isSelected ? 'is-active' : ''}`}
                      aria-pressed={isSelected}
                      data-testid={`binder-filter-tag-${item.label}`}
                      onClick={() =>
                        setSelectedRoutineTag((prev) =>
                          prev &&
                          routineTagCanonicalKey(prev) === routineTagCanonicalKey(item.label)
                            ? null
                            : item.label,
                        )
                      }
                    >
                      <span>#{item.label}</span>
                      <span>{item.count}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  className="pf-routine-tag-add-trigger"
                  data-testid="binder-open-tag-manager-btn"
                  onClick={() => setTagSheetTarget({ id: null, title: '스튜디오 루틴 태그 관리' })}
                >
                  태그 관리
                </button>
              </div>
            )}
            {hasActiveSavedFilter && (
              <div className="teaching-saved-filter-status">
                <p
                  className="muted"
                  role="status"
                  aria-label="저장한 수업 검색 결과"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {advancedFilterLabel && <span>{advancedFilterLabel} · </span>}
                  <strong>조건에 맞는 수업 {sequences.length}개</strong>
                  <span> / 전체 {savedSequences.length}개</span>
                </p>
                <PfButton variant="secondary" onClick={() => resetSavedFilters(true)}>
                  조건 해제
                </PfButton>
              </div>
            )}
            {sequences.length === 0 ? (
              <PfEmptyState
                icon={<FolderHeart size={28} />}
                title={
                  hasActiveSavedFilter
                    ? '조건에 맞는 수업이 없어요'
                    : '첫 수업의 흐름을 저장해 보세요'
                }
                description={
                  hasActiveSavedFilter
                    ? '다른 이름·동작·기구로 검색하거나 적용된 조건을 지워 전체 목록을 확인해 보세요.'
                    : '수업 만들기에서 동작을 골라 저장하면 여기서 다시 열 수 있어요.'
                }
                action={
                  <PfButton
                    variant="secondary"
                    onClick={() =>
                      hasActiveSavedFilter ? resetSavedFilters(true) : setActiveTab('workbench')
                    }
                  >
                    {hasActiveSavedFilter
                      ? trimmedSavedQuery &&
                        effectiveSavedFilter === 'all' &&
                        !durationLimit &&
                        !effectiveSelectedRoutineTag &&
                        savedFlowFilter === 'all'
                        ? '검색 지우기'
                        : '필터 초기화'
                      : '수업 계획하기'}
                    <ArrowRight size={16} />
                  </PfButton>
                }
              />
            ) : (
              <div className="teaching-saved-grid">
                {sequences.map((sequence, index) => {
                  const seqActualLogs = actualLogsBySequenceId.get(sequence.id) ?? [];
                  const latestTaughtLog =
                    seqActualLogs[0] ??
                    historyLogs.find(
                      (log) =>
                        log.sequenceId === sequence.id && log.taughtAt === sequence.lastTaughtAt,
                    );
                  const lastTaughtDate = latestTaughtLog
                    ? getTeachingHistoryDateSource(latestTaughtLog)
                    : sequence.lastTaughtAt;
                  const durations = getSequenceDurations(sequence.steps);
                  const exerciseCount = movementCount(sequence.steps);
                  const restCount = sequence.steps.length - exerciseCount;
                  const domKey = savedCardDomKey(sequence.id);
                  const moreId = `${savedMorePrefix}-panel-${domKey}`;
                  const toggleId = `${savedMorePrefix}-toggle-${domKey}`;
                  const detailsExpanded = expandedSavedIds.has(sequence.id);
                  const isLoadedInWorkbench =
                    activeSteps.length > 0 && activeSequenceId === sequence.id;
                  const isPersistedOnDisk =
                    sampleSequenceIds.has(sequence.id) ||
                    isSavedSequencePersistedOnDisk(sequence, persistenceError, storageStatus.ok);
                  const isOverwriteOpen = pendingOverwrite?.sequenceId === sequence.id;
                  const apparatusLabel = getApparatusLabelKo(sequence.apparatus);
                  const recencySummary = lastTaughtDate
                    ? `최근 수업 ${formatDate(lastTaughtDate)}${latestTaughtLog?.groupName ? ` · ${latestTaughtLog.groupName}` : ''}${seqActualLogs.length > 0 ? ` (${seqActualLogs.length}회)` : ''}`
                    : `수정 ${formatDate(sequence.updatedAt)}`;
                  const savedVisualExercise = sequence.steps
                    .map((step) =>
                      isRestStep(step) ? undefined : exercisesMap.get(step.exerciseId),
                    )
                    .find((item) => item !== undefined);
                  const savedVisualMeta = resolveClassCardVisualMeta({
                    sequence,
                    exercises,
                    title: sequence.title,
                    fallbackLevel: sequence.level,
                  });
                  const savedSeqAnalytics = savedAnalyticsById.get(sequence.id);
                  return (
                    <PfCard
                      as="article"
                      variant="interactive"
                      className={`teaching-sequence-card flow-binder-card ${isLoadedInWorkbench ? 'is-active-plan' : ''}`}
                      data-saved-sequence-id={domKey}
                      data-pf-reveal=""
                      data-pf-tilt=""
                      key={sequence.id}
                      onPointerEnter={() =>
                        prefetchSequenceLeadMeshesOffThread({
                          steps: sequence.steps,
                          exercisesById: exercisesMap,
                        })
                      }
                    >
                      <div
                        className="pf-binder-card-3d-strip"
                        data-testid="binder-saved-card-3d-preview"
                      >
                        {savedVisualExercise ? (
                          <ExerciseMotionArtwork
                            exercise={savedVisualExercise}
                            className="pf-binder-card-3d-thumb"
                          />
                        ) : (
                          <StudioMotionImage
                            src={savedVisualMeta.studio3dThumbUrl}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            className="pf-binder-card-3d-thumb"
                          />
                        )}
                        <div className="pf-binder-card-3d-meta">
                          <div className="teaching-saved-card-header" style={{ flexWrap: 'wrap' }}>
                            <div
                              className="teaching-saved-card-title-row"
                              style={{
                                flex: !isPersistedOnDisk ? '1 1 100%' : '1 1 180px',
                                minWidth: 0,
                              }}
                            >
                              <h2>{sequence.title}</h2>
                            </div>
                            {(!isPersistedOnDisk || isLoadedInWorkbench) && (
                              <div
                                className="teaching-saved-card-badges"
                                style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}
                              >
                                {!isPersistedOnDisk && (
                                  <PfBadge
                                    tone="warning"
                                    shape="rect"
                                    className="teaching-unsaved-ram-badge"
                                    data-testid="binder-card-unsaved-ram-badge"
                                  >
                                    이 창에만 있어요
                                  </PfBadge>
                                )}
                                {isLoadedInWorkbench && (
                                  <PfBadge
                                    tone={
                                      hasUnsavedWorkbenchDraft || !isPersistedOnDisk
                                        ? 'warning'
                                        : 'neutral'
                                    }
                                    shape="rect"
                                    className="teaching-active-plan-badge"
                                  >
                                    {hasUnsavedWorkbenchDraft
                                      ? '현재 초안 수정 중'
                                      : !isPersistedOnDisk
                                        ? '현재 계획 열림 (기기 미저장)'
                                        : '현재 계획 열림'}
                                  </PfBadge>
                                )}
                              </div>
                            )}
                          </div>
                          <div className="pf-class-badges-strip" style={{ gap: '4px' }}>
                            <PfBadge tone="neutral" shape="rect">
                              {savedVisualMeta.apparatusLabelKo}
                            </PfBadge>
                            <PfBadge tone="neutral" shape="rect">
                              {savedVisualMeta.levelBadgeKo}
                            </PfBadge>
                            {sampleSequenceIds.has(sequence.id) && (
                              <span className="teaching-saved-sample-label">예시 수업</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <p
                        className="teaching-saved-glance"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        <span className="flow-binder-time">
                          <Clock3 size={16} strokeWidth={1.5} aria-hidden="true" /> 총{' '}
                          {minutesLabel(durations.totalSec)}분
                        </span>
                        <span className="flow-binder-moves">
                          동작 {exerciseCount}
                          {restCount > 0 ? ` · 휴식 ${restCount}` : ''}
                        </span>
                        <span className="flow-binder-recency">{recencySummary}</span>
                      </p>
                      {sequence.recoveredDraftOrigin && (
                        <p className="muted" data-recovered-draft="true">
                          이전 편집 초안에서 복구한 자료 · 수업 전 조건을 확인해 주세요.
                        </p>
                      )}
                      <PfButton
                        variant="ghost"
                        className="teaching-saved-preview-action"
                        aria-label={`${sequence.title} 미리보기`}
                        onPointerEnter={() =>
                          prefetchSequenceLeadMeshesOffThread({
                            steps: sequence.steps,
                            exercisesById: exercisesMap,
                          })
                        }
                        onFocus={() =>
                          prefetchSequenceLeadMeshesOffThread({
                            steps: sequence.steps,
                            exercisesById: exercisesMap,
                          })
                        }
                        onClick={(e) => {
                          const step =
                            e.target instanceof HTMLElement
                              ? e.target.closest<HTMLElement>('[data-preview-step]')
                              : null;
                          openSavedPreview(
                            sequence,
                            e.currentTarget,
                            false,
                            step?.dataset.previewStep,
                          );
                        }}
                      >
                        <LessonStrip steps={sequence.steps} />
                        <Eye size={16} aria-hidden="true" /> 미리보기
                      </PfButton>
                      <div className="teaching-card-main-actions teaching-saved-primary-actions">
                        <PfButton
                          variant="primary"
                          data-open-saved="true"
                          onClick={(e) =>
                            requestOpenSavedSequence(sequence, 'workbench', e.currentTarget)
                          }
                        >
                          <BookOpen size={16} /> 불러오기
                        </PfButton>
                        <PfButton
                          variant="secondary"
                          className="teaching-saved-quick-stage"
                          aria-label={`${sequence.title} 수업 시작`}
                          onClick={(e) =>
                            requestOpenSavedSequence(sequence, 'stage', e.currentTarget)
                          }
                        >
                          <Play size={15} aria-hidden="true" /> 수업 시작
                        </PfButton>
                      </div>
                      <div className="flow-binder-secondary-actions">
                        <PfButton
                          variant="ghost"
                          data-testid={`binder-saved-3d-rehearsal-btn-${sequence.id}`}
                          aria-label={`${sequence.title} 3D·음성 리허설`}
                          onPointerEnter={() =>
                            prefetchSequenceLeadMeshesOffThread({
                              steps: sequence.steps,
                              exercisesById: exercisesMap,
                            })
                          }
                          onFocus={() =>
                            prefetchSequenceLeadMeshesOffThread({
                              steps: sequence.steps,
                              exercisesById: exercisesMap,
                            })
                          }
                          onClick={(e) => openSaved3dRehearsal(sequence, e.currentTarget)}
                        >
                          <Orbit size={15} /> 3D 리허설
                        </PfButton>
                        <PfButton
                          variant="ghost"
                          aria-label={`${sequence.title} 사본으로 열기`}
                          onClick={(e) => duplicateAndOpenInWorkbench(sequence, e.currentTarget)}
                        >
                          <Copy size={15} /> 사본 열기
                        </PfButton>
                        <PfButton
                          variant="ghost"
                          id={toggleId}
                          aria-expanded={detailsExpanded}
                          aria-controls={moreId}
                          aria-label={`${sequence.title} ${detailsExpanded ? '접기' : '더보기'}`}
                          onClick={() => toggleSavedDetails(sequence.id)}
                        >
                          {detailsExpanded ? '접기' : '더보기'}
                        </PfButton>
                      </div>
                      {isOverwriteOpen && pendingOverwrite && (
                        <div
                          className="teaching-overwrite-confirm"
                          role="region"
                          aria-label="현재 초안 덮어쓰기 확인"
                          onKeyDown={(event) => {
                            if (event.key !== 'Escape') return;
                            event.preventDefault();
                            event.stopPropagation();
                            cancelPendingOverwrite();
                          }}
                        >
                          <p>
                            현재 작성 중인 초안(‘{activeTitle || '이름 없는 초안'}’, 동작{' '}
                            {draftMovementCount}개)에 저장하지 않은 변경이 있습니다.{' '}
                            {isLoadedInWorkbench
                              ? '마지막으로 저장한 수업을 불러올까요?'
                              : `‘${sequence.title}’ 수업으로 덮어쓸까요?`}{' '}
                            ‘수업 만들기’에서 되돌릴 수 있어요.
                          </p>
                          <div className="teaching-overwrite-actions">
                            <PfButton
                              variant="ghost"
                              onClick={() => {
                                setPendingOverwrite(null);
                                setActiveTab('workbench');
                              }}
                            >
                              현재 초안 먼저 보기
                            </PfButton>
                            <PfButton variant="secondary" onClick={cancelPendingOverwrite}>
                              취소
                            </PfButton>
                            <PfButton
                              ref={overwriteConfirmBtnRef}
                              variant="primary"
                              onClick={() =>
                                executeLoadSavedSequence(sequence.id, pendingOverwrite.mode)
                              }
                            >
                              {pendingOverwrite.mode === 'stage'
                                ? '초안 덮어쓰고 수업 시작'
                                : '초안 덮어쓰고 불러오기'}
                            </PfButton>
                          </div>
                        </div>
                      )}
                      <div
                        id={moreId}
                        className="teaching-saved-more"
                        role="region"
                        aria-label={`${sequence.title} 추가 정보와 도구`}
                        hidden={!detailsExpanded}
                        onKeyDown={(event) => {
                          if (event.key !== 'Escape') return;
                          event.preventDefault();
                          event.stopPropagation();
                          toggleSavedDetails(sequence.id);
                          document.getElementById(toggleId)?.focus();
                        }}
                      >
                        {sequence.subtitle && (
                          <p className="muted teaching-sequence-subtitle">{sequence.subtitle}</p>
                        )}
                        <RoutineTagInlineStrip
                          routineId={sequence.id}
                          routineTitle={sequence.title}
                          activeFilterTag={effectiveSelectedRoutineTag}
                          onOpenTagSheet={(id, title) => setTagSheetTarget({ id, title })}
                          onSelectFilterTag={(tag) =>
                            setSelectedRoutineTag((prev) =>
                              prev && routineTagCanonicalKey(prev) === routineTagCanonicalKey(tag)
                                ? null
                                : tag,
                            )
                          }
                        />
                        {savedSeqAnalytics && (
                          <div
                            className="lesson-metrics"
                            data-testid={`binder-saved-flow-badges-${sequence.id}`}
                          >
                            <span
                              data-testid={`binder-saved-chain-badge-${sequence.id}`}
                              data-anterior-pct={String(savedSeqAnalytics.anteriorRatioPct)}
                              data-posterior-pct={String(savedSeqAnalytics.posteriorRatioPct)}
                              data-chain-focus={savedSeqAnalytics.chainBalanceFocus}
                            >
                              예상 전·후면 {savedSeqAnalytics.anteriorRatioPct}:
                              {savedSeqAnalytics.posteriorRatioPct}
                              {savedSeqAnalytics.chainBalanceFocus === 'balanced'
                                ? ' · 균형'
                                : savedSeqAnalytics.chainBalanceFocus === 'anterior-dominant'
                                  ? ' · 전면 우세'
                                  : ' · 후면 우세'}
                            </span>
                            <span
                              data-testid={`binder-saved-efficiency-badge-${sequence.id}`}
                              data-efficiency-score={String(
                                savedSeqAnalytics.transitionEfficiencyScore,
                              )}
                              data-total-transitions={String(
                                savedSeqAnalytics.totalTransitionCount,
                              )}
                              data-high-efficiency={String(
                                savedSeqAnalytics.transitionEfficiencyScore >=
                                  SAVED_HIGH_EFFICIENCY_THRESHOLD,
                              )}
                            >
                              전환 효율 {savedSeqAnalytics.transitionEfficiencyScore}점 · 전환{' '}
                              {savedSeqAnalytics.totalTransitionCount}회
                            </span>
                          </div>
                        )}
                        <div className="teaching-card-top">
                          <span className="teaching-card-label">
                            {String(index + 1).padStart(2, '0')} · {apparatusLabel}
                            {sampleSequenceIds.has(sequence.id) && ' · 예시'}
                          </span>
                          <PfBadge tone="neutral" shape="rect" className="teaching-level">
                            Lv {sequence.level}
                          </PfBadge>
                        </div>
                        {detailsExpanded && (
                          <VisualSequenceFilmstrip
                            steps={sequence.steps}
                            exercises={exercises}
                            compact
                          />
                        )}
                        <div className="flow-binder-setup">
                          <span>첫 동작 셋업</span>
                          <SpringVisualPills springs={savedVisualMeta.springs} />
                        </div>
                        <div
                          className="teaching-card-stats"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          <span>
                            <Clock3 size={16} strokeWidth={1.5} />
                            {minutesLabel(durations.totalSec)}분
                          </span>
                          <span>{exerciseCount}개 동작</span>
                          {restCount > 0 && <span>휴식 {restCount}개</span>}
                          <span>기록 {seqActualLogs.length}회</span>
                        </div>
                        {restCount > 0 && (
                          <p className="teaching-rest-summary" aria-label="저장 수업 시간 구성">
                            동작·설명·전환 {formatSecondsToMMSS(durations.exerciseSec)} · 휴식{' '}
                            {formatSecondsToMMSS(durations.restSec)}
                          </p>
                        )}
                        <ol className="teaching-flow-preview">
                          {sequence.steps.slice(0, 4).map((step) => {
                            const ex = exercisesMap.get(step.exerciseId);
                            return (
                              <PfBlockPill
                                as="li"
                                key={step.stepId}
                                kind={
                                  isRestStep(step)
                                    ? 'rest'
                                    : ex && isMovementIdeaExercise(ex)
                                      ? 'memo'
                                      : 'movement'
                                }
                              >
                                {!isRestStep(step) && ex && (
                                  <ExerciseThumbnailBadge exercise={ex} size="xs" decorative />
                                )}
                                {isRestStep(step)
                                  ? `휴식 ${formatSecondsToMMSS(step.durationMin * 60)}`
                                  : (ex?.nameKo ?? '삭제된 동작')}
                              </PfBlockPill>
                            );
                          })}
                          {sequence.steps.length > 4 && (
                            <PfBlockPill as="li" className="muted">
                              외 {sequence.steps.length - 4}개 항목
                            </PfBlockPill>
                          )}
                        </ol>
                        <p className="teaching-card-date">
                          {lastTaughtDate
                            ? `최근 수업 ${formatDate(lastTaughtDate)}${latestTaughtLog?.groupName ? ` · ${latestTaughtLog.groupName}` : ''}`
                            : `수정 ${formatDate(sequence.updatedAt)}`}
                        </p>
                        <div className="teaching-card-main-actions teaching-saved-stage-action">
                          <PfButton
                            variant="secondary"
                            onClick={(e) =>
                              requestOpenSavedSequence(sequence, 'stage', e.currentTarget)
                            }
                          >
                            <Play size={16} /> 수업 시작
                          </PfButton>
                        </div>
                        <div className="teaching-card-tools">
                          <PfButton
                            variant="ghost"
                            data-testid={`binder-saved-copy-homecare-btn-${sequence.id}`}
                            aria-label={`${sequence.title} 5분 매트 복습 안내 복사`}
                            onClick={() => {
                              void copyBinder5MinHomeCareBrief({
                                targetId: `saved:${sequence.id}`,
                                sequenceTitleKo: sequence.title,
                                anteriorPct: savedSeqAnalytics?.anteriorRatioPct ?? 50,
                                posteriorPct: savedSeqAnalytics?.posteriorRatioPct ?? 50,
                              });
                            }}
                          >
                            {copiedBinderHomeCareId === `saved:${sequence.id}` ? (
                              <Check size={15} />
                            ) : (
                              <Copy size={15} />
                            )}{' '}
                            {copiedBinderHomeCareId === `saved:${sequence.id}`
                              ? '5분 복습 복사됨'
                              : '5분 복습'}
                          </PfButton>
                          <PfButton variant="ghost" onClick={() => duplicateSequence(sequence.id)}>
                            <Copy size={15} /> 복제
                          </PfButton>
                          <PfButton
                            variant="ghost"
                            data-testid="binder-saved-qr-share-btn"
                            aria-label={`${sequence.title} 로컬 QR 공유`}
                            onClick={() => setQrShareSequence(sequence)}
                          >
                            <QrCode size={15} /> QR 공유
                          </PfButton>
                          <PfButton
                            variant="ghost"
                            onClick={(e) => {
                              printTriggerRef.current = e.currentTarget;
                              setPrintSequence(sequence);
                            }}
                          >
                            <Printer size={15} /> 인쇄
                          </PfButton>
                          <PfButton variant="ghost" onClick={() => exportText(sequence)}>
                            <ArrowDownToLine size={15} /> 텍스트
                          </PfButton>
                          <PfButton variant="ghost" onClick={() => exportMarkdown(sequence)}>
                            <FileText size={15} /> 마크다운
                          </PfButton>
                          <PfButton variant="ghost" onClick={() => exportJson(sequence)}>
                            <ArrowDownToLine size={15} /> JSON
                          </PfButton>
                          <PfButton
                            variant="icon"
                            className="teaching-delete"
                            aria-label={`${sequence.title} 삭제`}
                            onClick={() => {
                              setPendingOverwrite(null);
                              setPendingDelete(sequence);
                            }}
                          >
                            <Trash2 size={16} />
                          </PfButton>
                        </div>
                        <button
                          type="button"
                          className="teaching-log-link"
                          onClick={() =>
                            onOpenLogModal(sequence.id, {
                              stepsSnapshot: sequence.steps,
                              sequenceTitle: sequence.title,
                            })
                          }
                        >
                          <CalendarDays size={15} /> 이미 진행한 수업 기록하기
                        </button>
                        {pendingDelete === sequence && (
                          <div
                            className="teaching-delete-confirm"
                            role="region"
                            aria-label="저장한 수업 삭제 확인"
                          >
                            <p>
                              이 수업을 휴지통으로 옮길까요? 진행 기록은 그대로 남고, 수업안은
                              나중에 복구할 수 있습니다.
                            </p>
                            <PfButton
                              variant="secondary"
                              onClick={(event) => {
                                const trigger = event.currentTarget
                                  .closest('.teaching-saved-more')
                                  ?.querySelector<HTMLButtonElement>('.teaching-delete');
                                setPendingDelete(null);
                                trigger?.focus();
                              }}
                            >
                              취소
                            </PfButton>
                            <PfButton
                              variant="danger"
                              onClick={(event) => {
                                const card = event.currentTarget.closest('article');
                                const next =
                                  card?.nextElementSibling?.querySelector<HTMLButtonElement>(
                                    '[data-open-saved]',
                                  ) ??
                                  card?.previousElementSibling?.querySelector<HTMLButtonElement>(
                                    '[data-open-saved]',
                                  ) ??
                                  savedSearchInputRef.current ??
                                  card
                                    ?.closest('.teaching-collection')
                                    ?.querySelector<HTMLInputElement>('input');
                                const trigger =
                                  card?.querySelector<HTMLButtonElement>('.teaching-delete');
                                const result = deleteSavedSequence(sequence.id);
                                setPendingDelete(null);
                                setMessage(result.message);
                                if (result.success) toggleSavedDetails(sequence.id);
                                scheduleRaf(() => (trigger?.isConnected ? trigger : next)?.focus());
                              }}
                            >
                              삭제 확인
                            </PfButton>
                          </div>
                        )}
                      </div>
                    </PfCard>
                  );
                })}
              </div>
            )}
          </div>
          <PfCard
            as="section"
            className="pf-binder-blocks-shelf"
            data-testid="binder-reusable-blocks-shelf"
            data-subpage-hidden={p12SavedSection === 'sequences' ? 'true' : undefined}
            aria-label="다시 쓸 동작 묶음"
          >
            <div className="pf-binder-blocks-shelf__head">
              <div>
                <span className="eyebrow">반복해서 쓰는 흐름</span>
                <h2 className="section-heading">
                  다시 쓸 동작 묶음{' '}
                  <PfBadge
                    tone="neutral"
                    shape="rect"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {reusableBlocks.length + OFFLINE_BLOCK_PRESETS.slice(0, 6).length}
                  </PfBadge>
                </h2>
                <p className="muted">
                  웜업·메인·쿨다운 흐름을 현재 수업안에 사본으로 추가하고, 수업에 맞게 조정하세요.
                </p>
              </div>
            </div>
            <div className="pf-binder-blocks-grid">
              {reusableBlocks.map((block) => {
                const firstItemEx = block.items[0]?.exerciseId
                  ? exercisesMap.get(block.items[0].exerciseId)
                  : undefined;
                const blockThumb = getApparatusPrimary3DThumb(block.apparatus);
                const blockSprings =
                  block.items[0]?.customSpringOverride || firstItemEx?.springs || '2R 1B';
                const blockAnalytics = computeBlockItemsChainAnalytics(block.items, exercisesMap);
                return (
                  <div
                    key={block.id}
                    className="pf-binder-block-card"
                    data-testid={`binder-user-block-${block.id}`}
                  >
                    {firstItemEx ? (
                      <ExerciseMotionArtwork
                        exercise={firstItemEx}
                        className="pf-binder-block-card__img"
                      />
                    ) : (
                      <StudioMotionImage
                        src={blockThumb}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        className="pf-binder-block-card__img"
                      />
                    )}
                    <div className="pf-binder-block-card__body">
                      <div className="pf-class-badges-strip" style={{ gap: '4px' }}>
                        <PfBadge tone="neutral" shape="rect">
                          내 저장 블록 v{block.version}
                        </PfBadge>
                        <SpringVisualPills springs={blockSprings} />
                      </div>
                      <strong>{block.title}</strong>
                      <span className="muted">
                        {block.items.length}개 동작 · {getApparatusLabelKo(block.apparatus)}
                      </span>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '4px',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        <span
                          data-testid={`binder-block-chain-badge-${block.id}`}
                          data-anterior-pct={String(blockAnalytics.anteriorRatioPct)}
                          data-posterior-pct={String(blockAnalytics.posteriorRatioPct)}
                          data-chain-focus={blockAnalytics.chainBalanceFocus}
                          style={{
                            fontSize: '0.73rem',
                            fontWeight: 600,
                            padding: '2px 7px',
                            borderRadius: '999px',
                            background:
                              blockAnalytics.chainBalanceFocus === 'balanced'
                                ? '#EEF3ED'
                                : '#FAF4EF',
                            color:
                              blockAnalytics.chainBalanceFocus === 'balanced'
                                ? '#1E4636'
                                : '#9C4A32',
                          }}
                        >
                          전·후면 {blockAnalytics.anteriorRatioPct}:
                          {blockAnalytics.posteriorRatioPct}
                        </span>
                        <span
                          data-testid={`binder-block-efficiency-badge-${block.id}`}
                          data-efficiency-score={String(blockAnalytics.transitionEfficiencyScore)}
                          style={{
                            fontSize: '0.73rem',
                            fontWeight: 600,
                            padding: '2px 7px',
                            borderRadius: '999px',
                            background:
                              blockAnalytics.transitionEfficiencyScore >= 85
                                ? '#EEF3ED'
                                : '#FAF4EF',
                            color:
                              blockAnalytics.transitionEfficiencyScore >= 85
                                ? '#1E4636'
                                : '#9C4A32',
                          }}
                        >
                          전환 효율 {blockAnalytics.transitionEfficiencyScore}점
                        </span>
                      </div>
                      <PfButton
                        variant="secondary"
                        aria-label={`${block.title} 현재 수업안에 블록 넣기`}
                        onClick={() => {
                          const res = insertIdeaReusableBlockToCurrentClass(block.id);
                          setMessage(res.message);
                          if (res.ok) setActiveTab('workbench');
                        }}
                      >
                        <Plus size={15} /> 현재 수업안에 블록 넣기
                      </PfButton>
                    </div>
                  </div>
                );
              })}
              {OFFLINE_BLOCK_PRESETS.slice(0, 6).map((preset) => {
                const firstPresetEx = preset.items[0]?.exerciseId
                  ? exercisesMap.get(preset.items[0].exerciseId)
                  : undefined;
                const presetThumb = getApparatusPrimary3DThumb(preset.apparatus);
                const presetSprings =
                  preset.items[0]?.customSpringOverride || firstPresetEx?.springs || '2R 1B';
                const presetAnalytics = computeBlockItemsChainAnalytics(preset.items, exercisesMap);
                return (
                  <div
                    key={preset.id}
                    className="pf-binder-block-card"
                    data-testid={`binder-preset-block-${preset.id}`}
                  >
                    {firstPresetEx ? (
                      <ExerciseMotionArtwork
                        exercise={firstPresetEx}
                        className="pf-binder-block-card__img"
                      />
                    ) : (
                      <StudioMotionImage
                        src={presetThumb}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        className="pf-binder-block-card__img"
                      />
                    )}
                    <div className="pf-binder-block-card__body">
                      <div className="pf-class-badges-strip" style={{ gap: '4px' }}>
                        <PfBadge tone="neutral" shape="rect">
                          {getApparatusLabelKo(preset.apparatus)}
                        </PfBadge>
                        <PfBadge tone="neutral" shape="rect">
                          {formatDifficultyBadgeKo(preset.level)}
                        </PfBadge>
                        <SpringVisualPills springs={presetSprings} />
                      </div>
                      <strong>{preset.title}</strong>
                      <span className="muted">
                        {preset.items.length}개 동작 · {preset.durationMin}분
                      </span>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '4px',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        <span
                          data-testid={`binder-block-chain-badge-${preset.id}`}
                          data-anterior-pct={String(presetAnalytics.anteriorRatioPct)}
                          data-posterior-pct={String(presetAnalytics.posteriorRatioPct)}
                          data-chain-focus={presetAnalytics.chainBalanceFocus}
                          style={{
                            fontSize: '0.73rem',
                            fontWeight: 600,
                            padding: '2px 7px',
                            borderRadius: '999px',
                            background:
                              presetAnalytics.chainBalanceFocus === 'balanced'
                                ? '#EEF3ED'
                                : '#FAF4EF',
                            color:
                              presetAnalytics.chainBalanceFocus === 'balanced'
                                ? '#1E4636'
                                : '#9C4A32',
                          }}
                        >
                          전·후면 {presetAnalytics.anteriorRatioPct}:
                          {presetAnalytics.posteriorRatioPct}
                        </span>
                        <span
                          data-testid={`binder-block-efficiency-badge-${preset.id}`}
                          data-efficiency-score={String(presetAnalytics.transitionEfficiencyScore)}
                          style={{
                            fontSize: '0.73rem',
                            fontWeight: 600,
                            padding: '2px 7px',
                            borderRadius: '999px',
                            background:
                              presetAnalytics.transitionEfficiencyScore >= 85
                                ? '#EEF3ED'
                                : '#FAF4EF',
                            color:
                              presetAnalytics.transitionEfficiencyScore >= 85
                                ? '#1E4636'
                                : '#9C4A32',
                          }}
                        >
                          전환 효율 {presetAnalytics.transitionEfficiencyScore}점
                        </span>
                      </div>
                      <PfButton
                        variant="secondary"
                        aria-label={`${preset.title} 현재 수업안에 블록 넣기`}
                        onClick={() => {
                          const current = usePilatesStore.getState();
                          const instanceId = `preset-inst-${Date.now()}`;
                          const nextOrderStart = current.activeSteps.length;
                          const appended: SequenceStep[] = preset.items.map((it, idx) => ({
                            kind: 'exercise',
                            stepId: `${instanceId}-${idx + 1}`,
                            order: nextOrderStart + idx + 1,
                            exerciseId: it.exerciseId,
                            blockCategory: it.blockCategory,
                            classSection: preset.sectionRole,
                            durationMin: it.durationMin,
                            explanationSec: it.explanationSec,
                            transitionSec: it.transitionSec,
                            repetitions: it.repetitions,
                            sets: it.sets,
                            sideMode: it.sideMode,
                            selectedLayer: it.selectedLayer,
                            customSpringOverride: it.customSpringOverride,
                            instructorNote: it.instructorNote,
                            sourceBlockId: preset.id,
                            sourceBlockTitle: preset.title,
                            sourceBlockVersion: preset.version,
                            blockInstanceId: instanceId,
                            exerciseSnapshot: it.exerciseSnapshot,
                          }));
                          usePilatesStore.setState({
                            activeSteps: [...current.activeSteps, ...appended],
                            saveFeedback: `‘${preset.title}’ 블록(${appended.length}동작)을 수업안에 추가했습니다.`,
                          });
                          setMessage(`‘${preset.title}’ 블록을 현재 수업안에 추가했습니다.`);
                          setActiveTab('workbench');
                        }}
                      >
                        <Plus size={15} /> 현재 수업안에 블록 넣기
                      </PfButton>
                    </div>
                  </div>
                );
              })}
            </div>
          </PfCard>
          <details className="flow-binder-utilities" data-testid="binder-library-tools">
            <summary>
              <span>
                <FolderHeart size={18} aria-hidden="true" /> 라이브러리 도구
              </span>
              <small>저장 상태 · 수업 조건 · 커리큘럼</small>
            </summary>
            <div className="flow-binder-utilities-content">
              {!persistenceError && storageStatus.ok && (
                <div className="teaching-separation-banner" aria-label="계획 및 템플릿 구분 안내">
                  <span className="teaching-record-kind-badge is-plan">
                    <ShieldCheck size={14} />
                    수업 계획 · 수정하고 다시 사용
                  </span>
                  <span className="teaching-contract-status">
                    이 기기 저장 사용 중{' · '}
                    {cloudPhase === 'signed-in'
                      ? `계정 연결됨 (${cloudUser?.email ?? '강사 계정'}${cloudBackup?.exists ? ' · 백업 있음' : ' · 계정 백업 미연결'})`
                      : cloudPhase === 'unavailable'
                        ? '계정 백업 미연결'
                        : cloudPhase === 'checking'
                          ? '계정 확인 중 · 기기 자료 사용 중'
                          : '로그아웃 상태 · 기기 자료 사용 중'}
                  </span>
                </div>
              )}
              {conditionTemplates.length > 0 && (
                <PfCard as="section" className="teaching-template-panel">
                  <div>
                    <span className="eyebrow">다시 쓰는 조건</span>
                    <h2 className="section-heading">저장한 수업 조건</h2>
                    <p className="muted">조건을 불러온 뒤 계획에서 초안을 생성할 수 있어요.</p>
                  </div>
                  <div className="teaching-template-list">
                    {conditionTemplates.map((template) => (
                      <PfButton
                        variant="secondary"
                        key={template.id}
                        onClick={() => {
                          applyConditionTemplate(template.id);
                          setActiveTab('workbench');
                        }}
                      >
                        {template.name}
                        <ArrowRight size={16} />
                      </PfButton>
                    ))}
                  </div>
                </PfCard>
              )}
              <details className="pf-detail-progressive-drawer" style={{ marginBottom: '12px' }}>
                <summary>
                  <span>기구별 스프링·셋업 가이드 펼쳐보기 (선택)</span>
                </summary>
                <ApparatusVisualGuideRibbon activeApparatusId="reformer" mode="binder" />
              </details>
              <details
                className="pf-detail-progressive-drawer"
                data-testid="binder-4week-curriculum-drawer"
                style={{ marginBottom: '12px' }}
              >
                <summary>
                  <span>4주 점진 클래스 커리큘럼 자동 편성·일괄 보관 열기 (1~4주차)</span>
                </summary>
                <CurriculumProgressionSheet
                  onSavedBatch={(msg) => setMessage(msg)}
                  onOpenedWeekInWorkbench={(msg) => setMessage(msg)}
                />
              </details>
            </div>
          </details>
        </>
      ) : (
        <>
          {showGroupForm && (
            <form className="panel pf-card teaching-group-form" noValidate onSubmit={createGroup}>
              <h2 className="section-heading">수업 그룹 추가</h2>
              <p className="muted">실명과 건강 정보 없이 반 번호나 별칭을 사용해 주세요.</p>
              <div className="teaching-form-grid">
                <PfField label="그룹 별칭 *" error={groupFormError} errorId={groupErrorId}>
                  <PfInput
                    ref={groupNameInputRef}
                    required
                    maxLength={60}
                    hasError={Boolean(groupFormError)}
                    aria-describedby={groupFormError ? groupErrorId : undefined}
                    placeholder="예: 저녁 A반, 개인 01"
                    value={groupName}
                    onChange={(e) => {
                      setGroupName(e.target.value);
                      if (groupFormError) setGroupFormError('');
                    }}
                  />
                </PfField>
                <PfField label="일정 (선택)">
                  <PfInput
                    placeholder="예: 화·목 저녁"
                    value={groupSchedule}
                    onChange={(e) => setGroupSchedule(e.target.value)}
                  />
                </PfField>
                <PfField label="기본 난이도">
                  <PfSelect
                    value={groupLevel}
                    onChange={(e) => setGroupLevel(e.target.value as DifficultyLevel)}
                  >
                    <option value="1.0">Lv 1.0</option>
                    <option value="1.5">Lv 1.5</option>
                    <option value="2.0">Lv 2.0</option>
                  </PfSelect>
                </PfField>
              </div>
              <div className="teaching-form-actions">
                <PfButton
                  variant="secondary"
                  onClick={() => {
                    setGroupFormError('');
                    setShowGroupForm(false);
                  }}
                >
                  취소
                </PfButton>
                <PfButton type="submit" variant="primary">
                  그룹 추가
                </PfButton>
              </div>
            </form>
          )}
          {(historyLogs.length > 0 || hasActiveHistoryFilter) && (
            <div className="teaching-collection-toolbar">
              <div className="teaching-search-row">
                <PfSearchField
                  ref={historySearchInputRef}
                  label="수업 기록 검색"
                  wrapperClassName="teaching-search"
                  placeholder="수업, 동작, 날짜, 반 이름"
                  value={historyQuery}
                  onChange={(e) => {
                    setHistoryQuery(e.target.value);
                    setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                  }}
                  onKeyDown={(e) => {
                    if (isImeComposing(e)) return;
                    if (e.key === 'Escape' && historyQuery.length > 0) {
                      e.preventDefault();
                      e.stopPropagation();
                      setHistoryQuery('');
                      setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                    }
                  }}
                />
                {historyQuery.length > 0 && (
                  <button
                    type="button"
                    className="teaching-search-clear"
                    aria-label="수업 기록 검색어 지우기"
                    onClick={() => {
                      setHistoryQuery('');
                      setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                      historySearchInputRef.current?.focus();
                    }}
                  >
                    <X size={15} aria-hidden="true" />
                    <span>지우기</span>
                  </button>
                )}
              </div>
            </div>
          )}
          {(historyLogs.length > 0 || hasActiveHistoryFilter || classGroups.length > 0) && (
            <details className="teaching-history-filters">
              <summary>
                날짜·그룹 필터
                {selectedGroup !== 'all' || effectiveSelectedDate !== 'all' ? ' · 선택 중' : ''}
              </summary>
              <div
                className={`pf-tabs pf-tabs--pills teaching-group-filters ${showAllGroupChips ? 'is-expanded' : 'is-collapsed'}`}
                role="group"
                aria-label="수업 그룹 필터"
                onKeyDown={(e) =>
                  handleRovingKeyDown(
                    e,
                    'button.teaching-filter:not(:disabled)',
                    showAllGroupChips,
                    setShowAllGroupChips,
                    groupMoreToggleRef,
                    true,
                  )
                }
              >
                <div className="teaching-group-chip-list">
                  <button
                    type="button"
                    ref={allGroupsChipRef}
                    data-tab-id="all"
                    aria-pressed={selectedGroup === 'all'}
                    className={`pf-tab teaching-filter teaching-group-pill ${selectedGroup === 'all' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedGroup('all');
                      setSelectedDate('all');
                      setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                    }}
                  >
                    전체 기록
                  </button>
                  {visibleGroupFilterOptions.map((group) => (
                    <button
                      type="button"
                      key={group.id}
                      data-tab-id={group.id}
                      aria-pressed={selectedGroup === group.id}
                      className={`pf-tab teaching-filter teaching-group-pill ${selectedGroup === group.id ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedGroup(group.id);
                        setSelectedDate('all');
                        setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                      }}
                    >
                      {group.name}
                    </button>
                  ))}
                </div>
                {hasCollapsibleGroupChips && (
                  <button
                    type="button"
                    ref={groupMoreToggleRef}
                    className="teaching-date-reset teaching-group-more-toggle"
                    aria-expanded={showAllGroupChips}
                    onClick={() => {
                      setShowAllGroupChips((prev) => !prev);
                      groupMoreToggleRef.current?.focus();
                    }}
                  >
                    {showAllGroupChips ? '그룹 접기' : `그룹 더보기 (+${hiddenGroupChipCount}개)`}
                  </button>
                )}
                {selectedGroup !== 'all' && (
                  <button
                    type="button"
                    className="teaching-date-reset teaching-group-reset"
                    onClick={() => {
                      setSelectedGroup('all');
                      setSelectedDate('all');
                      setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                      allGroupsChipRef.current?.focus();
                    }}
                  >
                    전체 그룹 보기
                  </button>
                )}
              </div>
              {dateFilterOptions.length > 0 && (
                <div
                  className={`teaching-date-nav ${showAllDateChips ? 'is-expanded' : 'is-collapsed'}`}
                  role="group"
                  aria-label="날짜별 기록 탐색"
                  onKeyDown={(e) =>
                    handleRovingKeyDown(
                      e,
                      'button.teaching-date-chip:not(:disabled)',
                      showAllDateChips,
                      setShowAllDateChips,
                      dateMoreToggleRef,
                    )
                  }
                >
                  <span className="teaching-date-nav-label">
                    <CalendarDays size={14} aria-hidden="true" />
                    날짜별 탐색
                  </span>
                  <div className="teaching-date-chip-list">
                    <button
                      type="button"
                      ref={allDatesChipRef}
                      className={`teaching-date-chip ${effectiveSelectedDate === 'all' ? 'is-active' : ''}`}
                      aria-pressed={effectiveSelectedDate === 'all'}
                      onClick={() => {
                        setSelectedDate('all');
                        setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                      }}
                    >
                      전체 날짜
                      <span className="teaching-date-chip-count">{groupAndQueryLogs.length}</span>
                    </button>
                    {visibleDateFilterOptions.map((option) => (
                      <button
                        type="button"
                        key={option.dateKey}
                        className={`teaching-date-chip ${effectiveSelectedDate === option.dateKey ? 'is-active' : ''}`}
                        aria-pressed={effectiveSelectedDate === option.dateKey}
                        onClick={() => {
                          setSelectedDate(option.dateKey);
                          setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                        }}
                      >
                        {option.label}
                        <span className="teaching-date-chip-count">{option.count}</span>
                        <span
                          aria-hidden="true"
                          className="lesson-day-load"
                          style={{ transform: `scaleX(${option.count / busiestDateCount})` }}
                        />
                      </button>
                    ))}
                  </div>
                  {hasCollapsibleDateChips && (
                    <button
                      type="button"
                      ref={dateMoreToggleRef}
                      className="teaching-date-reset teaching-date-more-toggle"
                      aria-expanded={showAllDateChips}
                      onClick={() => {
                        setShowAllDateChips((prev) => !prev);
                        dateMoreToggleRef.current?.focus();
                      }}
                    >
                      {showAllDateChips
                        ? '날짜 접기'
                        : `이전 날짜 더보기 (+${hiddenDateChipCount}일)`}
                    </button>
                  )}
                  {effectiveSelectedDate !== 'all' && (
                    <button
                      type="button"
                      className="teaching-date-reset"
                      onClick={() => {
                        setSelectedDate('all');
                        setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                        allDatesChipRef.current?.focus();
                      }}
                    >
                      전체 날짜 보기
                    </button>
                  )}
                </div>
              )}
            </details>
          )}
          {hasActiveHistoryFilter && (
            <div className="teaching-history-filter-status">
              <div className="teaching-history-active-chips">
                {Boolean(trimmedHistoryQuery) && (
                  <button
                    type="button"
                    className="teaching-active-filter-chip"
                    aria-label={`검색어 필터 해제: ${historyQuery.trim()}`}
                    onClick={() => {
                      setHistoryQuery('');
                      setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                      historySearchInputRef.current?.focus();
                    }}
                  >
                    <span>검색: “{historyQuery.trim()}”</span>
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
                {selectedGroup !== 'all' && (
                  <button
                    type="button"
                    className="teaching-active-filter-chip"
                    aria-label={`그룹 필터 해제: ${selectedGroupLabel}`}
                    onClick={() => {
                      setSelectedGroup('all');
                      setSelectedDate('all');
                      setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                      historySearchInputRef.current?.focus();
                    }}
                  >
                    <span>그룹: {selectedGroupLabel}</span>
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
                {effectiveSelectedDate !== 'all' && (
                  <button
                    type="button"
                    className="teaching-active-filter-chip"
                    aria-label={`날짜 필터 해제: ${selectedDateLabel}`}
                    onClick={() => {
                      setSelectedDate('all');
                      setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                      historySearchInputRef.current?.focus();
                    }}
                  >
                    <span>날짜: {selectedDateLabel}</span>
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
              <PfButton variant="secondary" onClick={() => resetHistoryFilters(true)}>
                선택 해제
              </PfButton>
            </div>
          )}
          {hasUnsavedWorkbenchDraft && (
            <div
              className="teaching-history-draft-notice"
              role="region"
              aria-label="현재 작성 중인 초안 안내"
            >
              <span>
                현재 작성 중인 초안(‘{activeTitle || '이름 없는 초안'}’, 동작 {draftMovementCount}
                개)이 있어요. 기록을 복사해도 ‘수업 만들기’에서 이전 초안으로 되돌릴 수 있어요.
              </span>
              <PfButton variant="secondary" onClick={() => setActiveTab('workbench')}>
                현재 초안 보기
              </PfButton>
            </div>
          )}
          <p
            className="muted"
            role="status"
            aria-label="수업 기록 검색 결과"
            hidden={!historyLogs.length && !hasActiveHistoryFilter}
            aria-live="polite"
            aria-atomic="true"
          >
            <strong>내 수업 {actualLogs.length}개</strong>
            {logs.length > actualLogs.length && (
              <span> · 예시 {logs.length - actualLogs.length}개 (분석 제외)</span>
            )}
          </p>
          {actualLogs.length > 0 && (
            <details className="lesson-history-report">
              <summary>최근 4주 분석</summary>
              <FourWeekChainEfficiencyTrendCard
                logs={actualLogs}
                classGroups={classGroups}
                exercisesById={exercisesMap}
                selectedGroup={selectedGroup}
                onSelectGroup={(nextGroupId) => {
                  setSelectedGroup(nextGroupId);
                  setSelectedDate('all');
                  setVisibleHistoryCount(INITIAL_VISIBLE_HISTORY_LOGS);
                }}
                onCopySummaryReport={(_reportText, groupLabelKo) => {
                  setMessage(`'${groupLabelKo}' 최근 4주 분석을 복사했어요.`);
                }}
              />
            </details>
          )}
          {(() => {
            const adaptiveDraft =
              actualLogs.length > 0
                ? buildAdaptiveNextClassDraft({
                    logs: actualLogs,
                    exercises,
                    ownedEquipment,
                    targetGroupId: selectedGroup,
                    fallbackTargetMinutes: activeTargetMinutes || 50,
                  })
                : null;
            if (!adaptiveDraft) return null;
            return (
              <section
                data-testid="binder-adaptive-bridge-card"
                aria-label="수업 기록 기반 다음 수업 자동 보정 제안"
              >
                <details className="lesson-history-report">
                  <summary>다음 수업 제안</summary>
                  <div className="pf-v70-adaptive-banner">
                    <div className="pf-v70-adaptive-main">
                      <div className="pf-v70-adaptive-badges">
                        <PfBadge tone="neutral" shape="rect">
                          권장 Lv {adaptiveDraft.signal.recommendedLevel}
                        </PfBadge>
                        {adaptiveDraft.signal.cautionLabelsKo.map((lbl) => (
                          <PfBadge key={lbl} tone="warning" shape="rect">
                            {lbl}
                          </PfBadge>
                        ))}
                      </div>
                      <h3>{adaptiveDraft.signal.headlineKo}</h3>
                      <ul className="pf-v70-adaptive-bullets">
                        {adaptiveDraft.signal.rationaleBulletsKo.slice(0, 2).map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                      {adaptiveDraft.substitutions.length > 0 && (
                        <p className="pf-v70-adaptive-subs">
                          바꾼 동작 {adaptiveDraft.substitutions.length}개 ·{' '}
                          {adaptiveDraft.substitutions
                            .slice(0, 2)
                            .map((sub) => `${sub.fromNameKo} → ${sub.toNameKo}`)
                            .join(', ')}
                        </p>
                      )}
                      <small className="pf-v70-honest-caption">
                        {adaptiveDraft.honestDisclaimerKo}
                      </small>
                    </div>
                    <div className="pf-v70-adaptive-cta">
                      <PfButton
                        variant="primary"
                        data-testid="binder-apply-adaptive-next-btn"
                        onClick={() => applyAdaptivePrescription(adaptiveDraft)}
                      >
                        제안한 수업 열기 <ArrowRight size={15} />
                      </PfButton>
                    </div>
                  </div>
                </details>
              </section>
            );
          })()}
          <div className="teaching-history-layout" data-empty={actualLogs.length === 0}>
            <section className="teaching-history-feed" aria-label="수업 기록 목록">
              {(logs.length === 0 || (!hasActiveHistoryFilter && actualLogs.length === 0)) && (
                <PfEmptyState
                  icon={<History size={28} />}
                  title={
                    hasActiveHistoryFilter
                      ? trimmedHistoryQuery &&
                        selectedGroup === 'all' &&
                        effectiveSelectedDate === 'all'
                        ? '검색한 수업 완료 기록이 없어요'
                        : effectiveSelectedDate !== 'all'
                          ? '선택한 날짜에 남긴 수업 기록이 없어요'
                          : '선택한 그룹에 남긴 수업 기록이 없어요'
                      : '아직 남긴 수업 기록이 없어요'
                  }
                  description={
                    hasActiveHistoryFilter
                      ? '다른 날짜나 그룹을 선택해 보세요.'
                      : savedSequences.length
                        ? '진행한 수업을 선택해 날짜와 메모를 남기세요.'
                        : '수업을 마치면 날짜와 메모를 여기에서 다시 볼 수 있어요.'
                  }
                  action={
                    !hasActiveHistoryFilter && savedSequences.length > 0 ? (
                      <form
                        className="lesson-quick-log"
                        onSubmit={(event) => {
                          event.preventDefault();
                          if (logSequence)
                            onOpenLogModal(logSequence.id, {
                              stepsSnapshot: logSequence.steps,
                              sequenceTitle: logSequence.title,
                            });
                        }}
                      >
                        <select
                          aria-label="진행한 수업"
                          required
                          value={logSequence?.id ?? ''}
                          onChange={(event) => setLogSequenceId(event.target.value)}
                        >
                          <option value="">저장한 수업 선택</option>
                          {savedSequences.map((sequence) => (
                            <option key={sequence.id} value={sequence.id}>
                              {sampleSequenceIds.has(sequence.id) ? '예시 · ' : ''}
                              {sequence.title}
                            </option>
                          ))}
                        </select>
                        <PfButton type="submit" variant="primary" disabled={!logSequence}>
                          기록하기 <ArrowRight size={16} />
                        </PfButton>
                      </form>
                    ) : (
                      <PfButton
                        variant="secondary"
                        onClick={() =>
                          hasActiveHistoryFilter
                            ? resetHistoryFilters(true)
                            : setActiveTab('workbench')
                        }
                      >
                        {hasActiveHistoryFilter
                          ? trimmedHistoryQuery &&
                            selectedGroup === 'all' &&
                            effectiveSelectedDate === 'all'
                            ? '검색 지우기'
                            : '필터 초기화'
                          : '오늘 수업 계획하기'}
                        <ArrowRight size={16} />
                      </PfButton>
                    )
                  }
                />
              )}
              {groupedLogsByDate.map((dateGroup) => (
                <div
                  className="teaching-history-date-group"
                  key={dateGroup.dateKey}
                  data-date-group={dateGroup.dateKey}
                >
                  <div className="teaching-history-date-header">
                    <div className="teaching-history-date-title">
                      <CalendarDays size={15} aria-hidden="true" />
                      <strong>{dateGroup.weekdayLabel}</strong>
                    </div>
                    <span className="teaching-history-date-count">
                      수업 기록 {dateGroup.items.length}건
                    </span>
                  </div>
                  {dateGroup.items.map((log) => {
                    const isSample = sampleHistoryIds.has(log.id);
                    const resolved = resolvedHistoryMap.get(log.id)!;
                    const snapshotMeta = getHistorySnapshotApparatusAndLevel(log, resolved);
                    const hasStepTimings = Boolean(
                      log.stepsSnapshot?.length || resolved.hasPreservedSnapshot,
                    );
                    const missingExercise = !resolved.canCopyToNextClass;
                    const timeOfDay = formatHistoryTimeOfDay(resolved.taughtAt, log);
                    const plannedMinutes = Math.max(
                      1,
                      Math.round(resolved.timing.plannedTotalSec / 60),
                    );
                    const validPreviewSteps = resolved.steps.filter(
                      (s) => s.kind === 'exercise' && !s.isMissingUnrecoverable,
                    );
                    const previewNames = validPreviewSteps.slice(0, 2).map((s) => s.nameKo);
                    const extraMovementCount = Math.max(
                      0,
                      validPreviewSteps.length - previewNames.length,
                    );
                    const movementPreviewSuffix =
                      previewNames.length > 0
                        ? ` · ${previewNames.join(', ')}${extraMovementCount > 0 ? ` 외 ${extraMovementCount}개` : ''}`
                        : '';
                    const lead = validPreviewSteps[0];
                    const firstLogExId =
                      lead &&
                      !lead.isCatalogModified &&
                      !lead.isCatalogDeleted &&
                      lead.sourceOrigin !== 'human-created'
                        ? lead.exerciseId
                        : undefined;
                    const canRehearse =
                      validPreviewSteps.length > 0 &&
                      !resolved.steps.some((step) => step.isMissingUnrecoverable);
                    const firstLogEx = firstLogExId ? exercisesMap.get(firstLogExId) : undefined;
                    const logThumb = getApparatusPrimary3DThumb(snapshotMeta.apparatus);
                    const logPrimarySprings =
                      validPreviewSteps[0]?.effectiveSprings || firstLogEx?.springs || '';
                    return (
                      <PfCard
                        as="article"
                        key={log.id}
                        variant={isSample ? 'sample' : 'default'}
                        className="teaching-history-card"
                        data-pf-reveal=""
                        data-pf-tilt=""
                        onPointerEnter={() => prefetchHistoryLogLeadMeshes(log, resolved)}
                      >
                        <div
                          className="pf-binder-card-3d-strip"
                          data-testid="binder-history-card-3d-preview"
                        >
                          {firstLogEx ? (
                            <ExerciseMotionArtwork
                              exercise={firstLogEx}
                              className="pf-binder-card-3d-thumb"
                            />
                          ) : (
                            <StudioMotionImage
                              src={logThumb}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              className="pf-binder-card-3d-thumb"
                            />
                          )}
                          <div className="pf-binder-card-3d-meta">
                            <h2>{resolved.sequenceTitle}</h2>
                            <div className="pf-class-badges-strip" style={{ gap: '4px' }}>
                              {logPrimarySprings && (
                                <SpringVisualPills springs={logPrimarySprings} />
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="teaching-card-top">
                          <div className="teaching-history-datetime">
                            <time
                              className="teaching-history-card-date"
                              dateTime={getTeachingHistoryDateSource(resolved)}
                            >
                              {formatDate(getTeachingHistoryDateSource(resolved))}
                            </time>
                            {timeOfDay && (
                              <span className="teaching-history-time-of-day">{timeOfDay}</span>
                            )}
                            <span className="teaching-history-time-pill">
                              <Clock3 size={12} aria-hidden="true" />
                              {log.actualDurationSec !== undefined
                                ? formatActualDurationSummaryPill(log.actualDurationSec)
                                : hasStepTimings
                                  ? `계획 ${plannedMinutes}분`
                                  : '시간 미기록'}
                            </span>
                            <span className="teaching-history-meta-pill">
                              {getApparatusLabelKo(snapshotMeta.apparatus)} · Lv{' '}
                              {snapshotMeta.level}
                            </span>
                          </div>
                          <span className="teaching-history-group">
                            <Users size={14} aria-hidden="true" />
                            {resolved.groupName}
                          </span>
                        </div>
                        {isSample && (
                          <PfAiStatusBadge kind="sample-data" className="teaching-sample-label" />
                        )}
                        {log.instructorReflection &&
                          log.instructorReflection !== '별도 메모 없음' && (
                            <p className="teaching-reflection">{log.instructorReflection}</p>
                          )}
                        {resolved.hasCatalogDrift && (
                          <span className="teaching-drift-badge" data-snapshot-preserved="true">
                            원본이 바뀌어도 수업 기록은 그대로예요.
                          </span>
                        )}
                        <div className="teaching-history-bottom">
                          {missingExercise ? (
                            <span className="muted">
                              삭제된 동작이 있어 복사할 수 없어요. 기록은 그대로 볼 수 있어요.
                            </span>
                          ) : (
                            !hasStepTimings && (
                              <span className="muted">복사하면 동작별 기본 시간이 적용돼요.</span>
                            )
                          )}
                          <div className="teaching-history-actions">
                            <PfButton
                              variant="primary"
                              onClick={(e) => {
                                reopenedTriggerRef.current = e.currentTarget;
                                setReopenedHistoryId(log.id);
                              }}
                            >
                              <Eye size={15} />
                              기록 보기
                            </PfButton>
                            <PfButton
                              variant="secondary"
                              disabled={missingExercise}
                              onClick={() => copyHistory(log.id)}
                            >
                              <Copy size={15} />
                              복사해 새 수업 만들기
                            </PfButton>
                          </div>
                          <details className="lesson-history-tools">
                            <summary>리허설·복습{!isSample && '·다음 수업'}</summary>
                            <div className="teaching-history-secondary-actions">
                              {canRehearse && (
                                <PfButton
                                  variant="ghost"
                                  data-testid={`binder-history-3d-rehearsal-btn-${log.id}`}
                                  aria-label={`${resolved.sequenceTitle} 당시 3D·음성 리허설`}
                                  onPointerEnter={() => prefetchHistoryLogLeadMeshes(log, resolved)}
                                  onFocus={() => prefetchHistoryLogLeadMeshes(log, resolved)}
                                  onClick={(e) =>
                                    openHistory3dRehearsal(log, resolved, e.currentTarget)
                                  }
                                >
                                  <Orbit size={15} />
                                  3D 리허설
                                </PfButton>
                              )}
                              <PfButton
                                variant="ghost"
                                disabled={!canRehearse && !log.sessionAnalytics}
                                data-testid={`binder-history-copy-homecare-btn-${log.id}`}
                                aria-label={`${resolved.sequenceTitle} 5분 매트 복습 안내 복사`}
                                onClick={() => {
                                  const fallbackAnalytics = log.sessionAnalytics
                                    ? null
                                    : (() => {
                                        const payload = buildHistoryRehearsalPayload(
                                          log,
                                          resolved,
                                          exercises,
                                        );
                                        return computeSessionChainAndTransitionAnalytics({
                                          steps: payload.steps,
                                          exercisesById: new Map(
                                            payload.exercises.map((ex) => [ex.id, ex]),
                                          ),
                                        });
                                      })();
                                  void copyBinder5MinHomeCareBrief({
                                    targetId: `history:${log.id}`,
                                    sequenceTitleKo: resolved.sequenceTitle,
                                    dateLabelKo: formatDate(getTeachingHistoryDateSource(resolved)),
                                    anteriorPct:
                                      log.sessionAnalytics?.anteriorRatioPct ??
                                      fallbackAnalytics?.anteriorRatioPct ??
                                      50,
                                    posteriorPct:
                                      log.sessionAnalytics?.posteriorRatioPct ??
                                      fallbackAnalytics?.posteriorRatioPct ??
                                      50,
                                  });
                                }}
                              >
                                {copiedBinderHomeCareId === `history:${log.id}` ? (
                                  <Check size={15} />
                                ) : (
                                  <Copy size={15} />
                                )}
                                {copiedBinderHomeCareId === `history:${log.id}`
                                  ? '5분 복습 복사됨'
                                  : '5분 복습 복사'}
                              </PfButton>
                              {!isSample && (
                                <>
                                  <PfButton
                                    variant="ghost"
                                    data-testid={`history-apply-next-draft-btn-${log.id}`}
                                    onClick={() => {
                                      const res = usePilatesStore
                                        .getState()
                                        .applyHistoryChangesToNextDraft(log.id, {
                                          includeDurations: true,
                                          includeNotes: true,
                                        });
                                      setMessage(res.message);
                                    }}
                                  >
                                    진행 시간·메모 반영
                                  </PfButton>
                                  <PfButton
                                    variant="ghost"
                                    data-testid={`history-adaptive-btn-${log.id}`}
                                    onClick={() => applySingleLogAdaptive(log)}
                                  >
                                    강도 조정안 보기
                                  </PfButton>
                                </>
                              )}
                            </div>
                          </details>
                        </div>
                        <details className="teaching-history-details">
                          <summary>
                            수업 구성 · {resolved.movementCount}개 동작 보기{movementPreviewSuffix}
                          </summary>
                          {log.sessionAnalytics && (
                            <div
                              data-testid="binder-history-chain-efficiency-badge"
                              data-anterior-pct={String(log.sessionAnalytics.anteriorRatioPct)}
                              data-posterior-pct={String(log.sessionAnalytics.posteriorRatioPct)}
                              data-efficiency-score={String(
                                log.sessionAnalytics.transitionEfficiencyScore,
                              )}
                              style={{
                                display: 'inline-flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '4px 10px',
                                borderRadius: '8px',
                                background: '#EEF3ED',
                                color: '#1E4636',
                                fontSize: '0.78125rem',
                                fontWeight: 600,
                                fontVariantNumeric: 'tabular-nums',
                                marginBottom: '6px',
                              }}
                            >
                              <span>{log.sessionAnalytics.summaryLineKo}</span>
                            </div>
                          )}
                          <div className="teaching-card-stats">
                            <span>{resolved.movementCount}개 동작</span>
                            {resolved.restCount > 0 && <span>휴식 {resolved.restCount}개</span>}
                            <span>
                              {log.actualDurationSec !== undefined
                                ? `타이머/입력 시간 ${formatActualDurationDetailText(log.actualDurationSec)}`
                                : '실제 진행 시간 미기록'}
                            </span>
                            <span>강사 평가 {log.rating}/5</span>
                          </div>
                          {hasStepTimings && (
                            <p
                              className="teaching-rest-summary"
                              aria-label="기록한 수업 계획 시간 구성"
                            >
                              계획 총 {formatSecondsToMMSS(resolved.timing.plannedTotalSec)} ·
                              동작·설명·전환{' '}
                              {formatSecondsToMMSS(resolved.timing.plannedExerciseSec)} · 휴식{' '}
                              {formatSecondsToMMSS(resolved.timing.plannedRestSec)}
                            </p>
                          )}
                          <div className="teaching-history-badges">
                            <span className="teaching-record-kind-badge is-history">수업 완료</span>
                            <span className="teaching-record-source-badge">
                              {resolved.sourceKind === 'saved-sequence'
                                ? '저장한 수업'
                                : '수업 초안 기반'}
                            </span>
                            {resolved.hasPreservedSnapshot && (
                              <span className="teaching-snapshot-badge">수업 당시 동작과 시간</span>
                            )}
                            {resolved.blockSnapshots.length > 0 && (
                              <span className="teaching-snapshot-badge">
                                저장한 구성 {resolved.blockSnapshots.length}개
                              </span>
                            )}
                          </div>
                          <div className="teaching-history-exercises">
                            {resolved.steps.map((step) => (
                              <PfBlockPill
                                as="span"
                                key={step.stepId}
                                kind={
                                  step.kind === 'rest'
                                    ? 'rest'
                                    : step.exerciseId?.startsWith('ex-custom-idea-')
                                      ? 'memo'
                                      : 'movement'
                                }
                                title={
                                  step.kind === 'rest'
                                    ? `휴식 (${step.durationMin}분)`
                                    : `${String(step.order).padStart(2, '0')}. [${step.sourceBlockTitle ? `${step.blockNameKo} · ${step.sourceBlockTitle}` : step.blockNameKo}] ${step.nameKo} (${step.durationMin}분)`
                                }
                              >
                                {step.kind === 'rest'
                                  ? `휴식 ${formatSecondsToMMSS(step.durationMin * 60)}`
                                  : step.isMissingUnrecoverable
                                    ? '삭제된 동작'
                                    : step.nameKo}
                              </PfBlockPill>
                            ))}
                          </div>
                        </details>
                      </PfCard>
                    );
                  })}
                </div>
              ))}
              {remainingHistoryCount > 0 && (
                <div className="teaching-history-load-more">
                  <PfButton
                    variant="secondary"
                    className="teaching-history-load-more-btn"
                    onClick={() => setVisibleHistoryCount((prev) => prev + HISTORY_LOGS_PAGE_SIZE)}
                  >
                    이전 수업 기록 더 보기 ({visibleLogs.length} / {logs.length}건 표시 중 · 남은{' '}
                    {remainingHistoryCount}건)
                  </PfButton>
                </div>
              )}
            </section>
            {logs.length > 0 && (
              <aside className="teaching-memory-aside">
                <details className="lesson-history-report">
                  <summary>최근 수업 비교</summary>
                  <TeachingBalanceInsightCard
                    actualLogs={actualLogs}
                    resolvedHistoryMap={resolvedHistoryMap}
                    exercisesMap={exercisesMap}
                    onJumpToWorkbench={() => setActiveTab('workbench')}
                  />
                  {recent.length > 0 && draftIds.size > 0 && (
                    <PfCard as="section" className="teaching-memory-card">
                      <h2 className="section-heading">현재 초안과 최근 수업</h2>
                      <p className="muted">
                        최근 세 수업에서 초안과 겹치는 동작을 세었어요.
                      </p>
                      {recent.map((log) => {
                        const resolvedOverlap = resolvedHistoryMap.get(log.id);
                        const shared = [...draftIds].filter((id) =>
                          historyMovementIds(log).includes(id),
                        ).length;
                        return (
                          <div className="teaching-overlap-row" key={log.id}>
                            <div>
                              <strong>{resolvedOverlap?.groupName ?? log.groupName}</strong>
                              <span>
                                {formatDate(getTeachingHistoryDateSource(log))} ·{' '}
                                {resolvedOverlap?.sequenceTitle ?? log.sequenceTitle}
                              </span>
                            </div>
                            <b>
                              {shared}
                              <small> / {draftIds.size}개</small>
                            </b>
                          </div>
                        );
                      })}
                    </PfCard>
                  )}
                  {mostUsed.length > 0 && (
                    <PfCard as="section" className="teaching-memory-card">
                      <FileText size={20} />
                      <h2 className="section-heading">최근 5회에 포함된 동작</h2>
                      <ul className="teaching-frequency-list">
                        {mostUsed.map(([id, count]) => (
                          <li key={id}>
                            <span>
                              {snapshotExerciseNames.get(id) ??
                                exercisesMap.get(id)?.nameKo ??
                                '삭제된 동작'}
                            </span>
                            <strong>{count}회</strong>
                          </li>
                        ))}
                      </ul>
                    </PfCard>
                  )}
                </details>
              </aside>
            )}
          </div>
        </>
      )}
      {view === 'history' && (
        <>
          <details className="pf-detail-progressive-drawer" style={{ marginBottom: '12px' }}>
            <summary>
              <span>기구별 스프링과 세팅</span>
            </summary>
            <ApparatusVisualGuideRibbon activeApparatusId="reformer" mode="binder" />
          </details>
          <details
            className="pf-detail-progressive-drawer"
            data-testid="binder-group-observation-drawer"
            open={groupObsDrawerOpen}
            onToggle={(e) => setGroupObsDrawerOpen(e.currentTarget.open)}
            style={{ marginBottom: '12px' }}
          >
            <summary data-testid="binder-group-observation-summary">
              <span>그룹별 관찰 노트 · 이전 수업 비교</span>
            </summary>
            {groupObsDrawerOpen && (
              <GroupObservationHistoryPanel
                onApplyMemoToWorkbench={(memoLine) => {
                  const cur = usePilatesStore.getState();
                  const firstExerciseIdx = cur.activeSteps.findIndex((s) => !isRestStep(s));
                  if (firstExerciseIdx >= 0) {
                    const updatedSteps = cur.activeSteps.map((s, idx) => {
                      if (idx !== firstExerciseIdx) return s;
                      const prevNote = (s.instructorNote ?? '').trim();
                      const nextNote = prevNote ? `${prevNote}\n${memoLine}` : memoLine;
                      return { ...s, instructorNote: nextNote };
                    });
                    usePilatesStore.setState({ activeSteps: updatedSteps });
                  } else {
                    const prevSub = (cur.activeSubtitle ?? '').trim();
                    usePilatesStore.setState({
                      activeSubtitle: prevSub ? `${prevSub} · ${memoLine}` : memoLine,
                    });
                  }
                  setMessage('관찰 노트를 현재 초안에 담았어요.');
                }}
              />
            )}
          </details>
        </>
      )}
      <p className="teaching-local-note" data-testid="binder-footer-local-note">
        {hasStorageIssue
          ? '아직 저장하지 못한 변경 내용이 있어요. 새로고침 전에 JSON 백업을 저장하고 기기 공간을 확보한 뒤 다시 저장하세요.'
          : '수업은 이 브라우저에 저장됩니다. 수업 하나는 더보기에서 링크나 QR로 공유하고, 전체 자료는 설정에서 백업할 수 있습니다.'}
      </p>
      <LightDismissDialog
        open={Boolean(savedPreview)}
        onClose={closeSavedPreview}
        onBeforeClose={() => true}
        title="저장 수업 미리보기"
        subtitle={savedPreview?.sequence.title}
        className="teaching-saved-preview-dialog"
        maxWidth="960px"
      >
        {savedPreview &&
          savedPreviewDurations &&
          previewCurrentDraft &&
          previewCurrentDurations && (
            <div className="teaching-saved-preview-content">
              <section className="teaching-saved-preview-summary" aria-label="불러올 수업 요약">
                <details>
                  <summary>
                    {getApparatusLabelKo(savedPreview.sequence.apparatus)} ·{' '}
                    {formatSecondsToMMSS(savedPreviewDurations.totalSec)} · 동작{' '}
                    {movementCount(savedPreview.sequence.steps)}개 · 휴식{' '}
                    {savedPreview.sequence.steps.filter(isRestStep).length}개
                  </summary>
                  <dl>
                    <div>
                      <dt>난이도 · 목표</dt>
                      <dd>
                        Lv {savedPreview.sequence.level} · {savedPreview.sequence.targetMinutes}분
                      </dd>
                    </div>
                    {(() => {
                      const previewChainAnalytics = computeSessionChainAndTransitionAnalytics({
                        steps: savedPreview.sequence.steps,
                        exercisesById: new Map(
                          savedPreview.expectedState.exercises.map((item) => [item.id, item]),
                        ),
                      });
                      return (
                        <div>
                          <dt>체인 균형 · 전환 효율</dt>
                          <dd
                            data-testid="binder-preview-chain-efficiency-dd"
                            data-anterior-pct={String(previewChainAnalytics.anteriorRatioPct)}
                            data-posterior-pct={String(previewChainAnalytics.posteriorRatioPct)}
                            data-efficiency-score={String(
                              previewChainAnalytics.transitionEfficiencyScore,
                            )}
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            전·후면 {previewChainAnalytics.anteriorRatioPct}:
                            {previewChainAnalytics.posteriorRatioPct} · 전환 효율{' '}
                            {previewChainAnalytics.transitionEfficiencyScore}점 (전환{' '}
                            {previewChainAnalytics.totalTransitionCount}회)
                          </dd>
                        </div>
                      );
                    })()}
                  </dl>
                  <p>양쪽 수행·설명·전환·휴식 포함</p>
                </details>
              </section>
              <div className="teaching-saved-preview-actions">
                {previewCurrentDraft.activeSteps.length > 0 && (
                  <p className="teaching-saved-preview-current" aria-label="현재 작성 중인 수업">
                    현재 수업 <strong>{previewCurrentDraft.activeTitle || '이름 없는 초안'}</strong>
                    <span>
                      동작 {movementCount(previewCurrentDraft.activeSteps)}개 ·{' '}
                      {formatSecondsToMMSS(previewCurrentDurations.totalSec)}
                    </span>
                  </p>
                )}
                {(savedPreviewError || savedPreviewIsStale) && (
                  <div className="teaching-saved-preview-stale" role="alert">
                    <p>
                      {savedPreviewError ||
                        '초안이나 저장한 수업이 바뀌었어요. 최신 내용을 다시 확인해 주세요.'}
                    </p>
                    <PfButton variant="secondary" onClick={refreshSavedPreview}>
                      다시 확인
                    </PfButton>
                  </div>
                )}
                {savedPreview.confirmCopy ? (
                  <section className="teaching-overwrite-confirm" aria-label="사본 열기 확인">
                    <p>
                      현재 작성 중인 ‘{previewCurrentDraft.activeTitle || '이름 없는 초안'}’에
                      저장하지 않은 변경이 있어요. ‘{savedPreview.sequence.title}’의 새 사본으로
                      이어서 만들까요? ‘수업 만들기’에서 이전 초안으로 되돌릴 수 있어요.
                    </p>
                    <div className="teaching-overwrite-actions">
                      <PfButton variant="secondary" onClick={closeSavedPreview}>
                        취소
                      </PfButton>
                      <PfButton
                        ref={savedPreviewConfirmRef}
                        variant="primary"
                        disabled={savedPreviewIsStale}
                        onClick={requestPreviewCopy}
                      >
                        사본 만들고 열기
                      </PfButton>
                    </div>
                  </section>
                ) : (
                  <div className="teaching-saved-preview-action-row">
                    <PfButton
                      variant="ghost"
                      data-testid="binder-preview-3d-rehearsal-toggle"
                      aria-pressed={preview3dRehearsalOpen}
                      onPointerEnter={() => {
                        if (savedPreview) {
                          prefetchSequenceLeadMeshesOffThread({
                            steps: savedPreview.sequence.steps,
                            exercisesById: exercisesMap,
                          });
                        }
                      }}
                      onFocus={() => {
                        if (savedPreview) {
                          prefetchSequenceLeadMeshesOffThread({
                            steps: savedPreview.sequence.steps,
                            exercisesById: exercisesMap,
                          });
                        }
                      }}
                      onClick={() => {
                        if (savedPreview && !preview3dRehearsalOpen) {
                          prefetchSequenceLeadMeshesOffThread({
                            steps: savedPreview.sequence.steps,
                            exercisesById: exercisesMap,
                          });
                        }
                        setPreview3dRehearsalOpen((prev) => !prev);
                      }}
                    >
                      <Orbit size={15} />
                      {preview3dRehearsalOpen ? '리허설 접기' : '3D 리허설'}
                    </PfButton>
                    <PfButton
                      ref={savedPreviewCopyActionRef}
                      variant="primary"
                      disabled={savedPreviewIsStale}
                      onClick={requestPreviewCopy}
                    >
                      <Copy size={16} /> 사본으로 열기
                    </PfButton>
                  </div>
                )}
              </div>
              {preview3dRehearsalOpen && (
                <Suspense fallback={<p role="status">3D 연속 리허설을 준비하는 중…</p>}>
                  <LazySequenceGlbRehearsalStudio
                    sequenceTitle={savedPreview.sequence.title}
                    steps={savedPreview.sequence.steps}
                    exercisesById={
                      new Map(savedPreview.expectedState.exercises.map((item) => [item.id, item]))
                    }
                    reformerBrand={savedPreview.expectedState.reformerBrand}
                    targetMinutes={savedPreview.sequence.targetMinutes}
                    defaultVoiceEnabled
                    onClose={() => setPreview3dRehearsalOpen(false)}
                    dataTestId="binder-preview-glb-rehearsal"
                  />
                </Suspense>
              )}
              <ClassCueSheetPreview
                key={savedPreview.sequence.id}
                sourceInput={savedPreview.sequence}
                initialStepIndex={savedPreview.initialStepIndex}
                timeline={SavedLessonTimeline}
                projectionOptions={{ exercises: savedPreview.expectedState.exercises }}
                initialFullListOpen
                showFixtureSwitcher={false}
              />
            </div>
          )}
      </LightDismissDialog>
      <LightDismissDialog
        open={Boolean(printSequence)}
        onClose={closePrintModal}
        title="수업 계획 인쇄"
        subtitle="동작의 양쪽 수행·설명·전환과 별도 휴식을 포함한 전체 수업 시간입니다."
      >
        <div className="teaching-print-sheet">
          <p>교차 검증 완료 계획 · 권장 스프링과 세팅은 실제 기구에서 확인해 주세요.</p>
          <pre>{printSequence ? sheetFor(printSequence) : ''}</pre>
          {printSequence && (
            <>
              <details
                className="teaching-cue-sheet-disclosure"
                data-testid="binder-print-visual-3d-cuesheet-drawer"
                open={showBinderVisual3dSheet}
                onToggle={(e) => setShowBinderVisual3dSheet(e.currentTarget.open)}
              >
                <summary>3D 동작 요약 · A4 한 장</summary>
                {showBinderVisual3dSheet && (
                  <OnePageVisual3DCueSheet
                    title={printSequence.title}
                    subtitle={printSequence.subtitle}
                    apparatus={printSequence.apparatus}
                    level={printSequence.level}
                    targetMinutes={printSequence.targetMinutes}
                    steps={printSequence.steps}
                    exercises={exercises}
                    showPrintButton={false}
                  />
                )}
              </details>
              <details
                className="teaching-cue-sheet-disclosure"
                open={showBinderCueSheet}
                onToggle={(e) => setShowBinderCueSheet(e.currentTarget.open)}
              >
                <summary>수업 진행표 보기</summary>
                {showBinderCueSheet && (
                  <ClassCueSheetPreview
                    sourceInput={printSequence}
                    projectionOptions={{ exercises }}
                  />
                )}
              </details>
            </>
          )}
        </div>
        <div className="teaching-form-actions">
          <PfButton variant="secondary" onClick={closePrintModal}>
            닫기
          </PfButton>
          {printSequence && (
            <PfButton variant="ghost" onClick={continueFromPrintModal}>
              <BookOpen size={16} /> 이 계획 불러오기
            </PfButton>
          )}
          <PfButton variant="primary" onClick={() => window.print()}>
            <Printer size={16} /> 인쇄하기
          </PfButton>
        </div>
      </LightDismissDialog>
      {qrShareSequence && (
        <SequenceQrShareDialog
          open={Boolean(qrShareSequence)}
          onClose={() => setQrShareSequence(null)}
          title={qrShareSequence.title}
          subtitle={qrShareSequence.subtitle}
          apparatus={qrShareSequence.apparatus}
          level={qrShareSequence.level}
          targetMinutes={qrShareSequence.targetMinutes}
          reformerBrand={reformerBrand}
          steps={qrShareSequence.steps}
          exercises={exercises}
        />
      )}
      <LightDismissDialog
        open={Boolean(reopenedView)}
        onClose={closeReopenedModal}
        title="수업 기록 상세"
        subtitle={
          reopenedView
            ? `${reopenedView.sequenceTitle} · ${formatDate(getTeachingHistoryDateSource(reopenedView))}`
            : ''
        }
        maxWidth="760px"
      >
        {reopenedView && (
          <div className="teaching-history-detail-modal">
            <details className="lesson-history-meta">
              <summary>
                <span>
                  {reopenedView.groupName} ·{' '}
                  {getApparatusLabelKo(reopenedSnapshotMeta?.apparatus ?? reopenedView.apparatus)} ·
                  Lv. {reopenedSnapshotMeta?.level ?? reopenedView.level}
                </span>
              </summary>
              <div className="teaching-history-detail-meta">
                <div className="teaching-history-badges">
                  <span className="teaching-record-kind-badge is-history">
                    <ShieldCheck size={13} /> 수업안과 별도로 저장한 기록
                  </span>
                  <span className="teaching-record-source-badge">
                    {reopenedView.sourceKind === 'saved-sequence'
                      ? '저장한 수업'
                      : '작성 중이던 수업'}
                  </span>
                  {reopenedView.blockSnapshots.map((b) => (
                    <span key={b.blockInstanceId} className="teaching-snapshot-badge">
                      저장한 구성 · {b.sourceBlockTitle} (v{b.sourceBlockVersion})
                    </span>
                  ))}
                  {reopenedView.hasCatalogDrift && (
                    <span className="teaching-drift-badge" data-snapshot-preserved="true">
                      동작이나 구성을 수정해도 이 기록은 바뀌지 않아요.
                    </span>
                  )}
                </div>
                <dl className="teaching-history-detail-grid">
                  <div>
                    <dt>진행 일시</dt>
                    <dd>
                      {formatDate(getTeachingHistoryDateSource(reopenedView))} (
                      {getHistoryDateKey(getTeachingHistoryDateSource(reopenedView))})
                    </dd>
                  </div>
                  {reopenedHasTimes && (
                    <div>
                      <dt>계획 시간</dt>
                      <dd>
                        총 {formatSecondsToMMSS(reopenedView.timing.plannedTotalSec)}{' '}
                        (동작·설명·전환{' '}
                        {formatSecondsToMMSS(reopenedView.timing.plannedExerciseSec)} · 휴식{' '}
                        {formatSecondsToMMSS(reopenedView.timing.plannedRestSec)})
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt>실제 진행 시간 · 평가</dt>
                    <dd>
                      {reopenedView.timing.actualDurationSec !== undefined
                        ? `실제 ${formatWholeSecondsToMMSS(reopenedView.timing.actualDurationSec)}${reopenedView.timing.actualRestDurationSec ? ` (휴식 ${formatWholeSecondsToMMSS(reopenedView.timing.actualRestDurationSec)})` : ''}`
                        : '실제 진행 시간 미기록'}{' '}
                      · 평가 {reopenedView.rating}/5 · {INTENSITY_LABELS[reopenedView.intensity]}
                    </dd>
                  </div>
                </dl>
                {reopenedView.instructorReflection &&
                  reopenedView.instructorReflection !== '별도 메모 없음' && (
                    <p className="teaching-reflection">
                      <strong>당시 강사 메모:</strong> {reopenedView.instructorReflection}
                    </p>
                  )}
              </div>
            </details>
            <section
              className="teaching-history-snapshot-section"
              aria-label="당시 수업 블록 및 동작 순서"
            >
              <h3 className="section-heading">
                동작 {reopenedView.movementCount}개
                {reopenedView.restCount > 0 ? ` · 휴식 ${reopenedView.restCount}개` : ''}
                {!reopenedHasTimes && ' · 구간별 시간 미기록'}
              </h3>
              <LessonTimeline
                key={reopenedHistoryId}
                steps={historyParts(reopenedView.steps, exercisesMap, reopenedHasTimes)}
                inspectLabel="선택한 동작 보기"
                onInspect={(index) => {
                  const item = historyStepsRef.current?.children.item(index);
                  if (!(item instanceof HTMLElement)) return;
                  item.focus({ preventScroll: true });
                  item.scrollIntoView?.({
                    block: 'center',
                    behavior: getAccessibleScrollBehavior(),
                  });
                }}
              />
              <ol ref={historyStepsRef} className="teaching-history-snapshot-list">
                {reopenedView.steps.map((step) => (
                  <PfMovementCard
                    as="li"
                    variant="step"
                    key={step.stepId}
                    tabIndex={-1}
                    className={`teaching-history-snapshot-item ${step.kind === 'rest' ? 'is-rest' : ''}`}
                  >
                    <div className="teaching-history-snapshot-row">
                      <span className="teaching-step-order">
                        {String(step.order).padStart(2, '0')}
                      </span>
                      {step.kind === 'exercise' &&
                        !step.isCatalogModified &&
                        !step.isCatalogDeleted &&
                        step.exerciseId &&
                        exercisesMap.get(step.exerciseId) && (
                          <ExerciseThumbnailBadge
                            exercise={exercisesMap.get(step.exerciseId)!}
                            size="xs"
                            decorative
                          />
                        )}
                      <PfBlockPill
                        kind={step.kind === 'rest' ? 'rest' : 'movement'}
                        className="teaching-step-block-badge"
                      >
                        {step.kind === 'rest'
                          ? `휴식 · ${step.classSectionLabelKo}`
                          : `${step.blockNameKo} · ${step.classSectionLabelKo}`}
                      </PfBlockPill>
                      {step.sourceBlockTitle && (
                        <span className="teaching-step-block-badge">
                          블록: {step.sourceBlockTitle} v{step.sourceBlockVersion ?? 1}
                        </span>
                      )}
                      {step.sourceOrigin === 'human-created' && (
                        <span className="teaching-step-block-badge">
                          내 동작 초안 · 버전 {step.humanDraftRevision ?? 1}
                        </span>
                      )}
                      <strong>
                        {step.kind === 'rest'
                          ? '휴식'
                          : step.isMissingUnrecoverable
                            ? '삭제된 동작'
                            : step.nameKo}
                      </strong>
                      {step.nameEn && step.kind !== 'rest' && (
                        <small className="muted">({step.nameEn})</small>
                      )}
                      {step.isCatalogModified && (
                        <PfBadge tone="warning" className="teaching-step-drift-tag">
                          수정 전 동작
                        </PfBadge>
                      )}
                      {step.isCatalogDeleted && (
                        <PfBadge tone="warning" className="teaching-step-drift-tag">
                          삭제된 동작 · 기록에서 복원 가능
                        </PfBadge>
                      )}
                      {step.isBlockTemplateModified && (
                        <span className="teaching-step-drift-tag">수정 전 구성</span>
                      )}
                      {step.isBlockTemplateDeleted && (
                        <span className="teaching-step-drift-tag">삭제 전 구성</span>
                      )}
                      {reopenedHasTimes && (
                        <span className="teaching-step-duration">
                          {formatSecondsToMMSS(step.durationMin * 60)} ({step.durationMin}분)
                        </span>
                      )}
                    </div>
                    {step.kind === 'exercise' ? (
                      <div className="teaching-history-snapshot-details">
                        {reopenedHasTimes && (
                          <span>
                            수행 {formatSecondsToMMSS(step.movementSec)} · 설명{' '}
                            {step.explanationSec}초 · 전환 {step.transitionSec}초
                          </span>
                        )}
                        <span>
                          난이도 {step.selectedLayerLabelKo}
                          {step.selectedLayerDescription
                            ? ` — ${step.selectedLayerDescription}`
                            : ''}
                        </span>
                        {step.effectiveSprings && <span>당시 스프링: {step.effectiveSprings}</span>}
                        {step.repetitions !== undefined && step.sets !== undefined && (
                          <span>
                            반복·세트: {step.repetitions}회 × {step.sets}세트
                          </span>
                        )}
                        {step.ideaLineSnapshot && (
                          <span>당시 창작 아이디어: {step.ideaLineSnapshot}</span>
                        )}
                        {step.cues[0] && <span>당시 핵심 큐: {step.cues[0]}</span>}
                        {step.precautions && (
                          <p
                            className="binder-history-step-note"
                            data-testid="history-snapshot-step-precautions"
                          >
                            당시 주의·느낌 메모: {step.precautions}
                          </p>
                        )}
                        {step.instructorNote && <span>당시 메모: {step.instructorNote}</span>}
                      </div>
                    ) : (
                      step.instructorNote && (
                        <div className="teaching-history-snapshot-details">
                          <span>당시 휴식 메모: {step.instructorNote}</span>
                        </div>
                      )
                    )}
                  </PfMovementCard>
                ))}
              </ol>
            </section>
            <div className="lesson-history-dialog-actions">
              {reopenedLog &&
                reopenedView.movementCount > 0 &&
                !reopenedView.steps.some((step) => step.isMissingUnrecoverable) && (
                  <PfButton
                    variant="ghost"
                    data-testid="binder-history-modal-3d-rehearsal-btn"
                    onPointerEnter={() => prefetchHistoryLogLeadMeshes(reopenedLog, reopenedView)}
                    onFocus={() => prefetchHistoryLogLeadMeshes(reopenedLog, reopenedView)}
                    onClick={(e) =>
                      openHistory3dRehearsal(reopenedLog, reopenedView, e.currentTarget)
                    }
                  >
                    <Orbit size={16} /> 3D 리허설
                  </PfButton>
                )}
              <PfButton variant="ghost" onClick={() => exportHistorySnapshotText(reopenedView)}>
                <ArrowDownToLine size={16} /> 기록 저장
              </PfButton>
              <PfButton
                variant="primary"
                disabled={!reopenedView.canCopyToNextClass}
                onClick={() => {
                  copyHistory(reopenedView.logId);
                  setReopenedHistoryId(null);
                }}
              >
                <Copy size={16} /> 복사해 다음 수업 만들기
              </PfButton>
            </div>
          </div>
        )}
      </LightDismissDialog>
      {rehearsalTarget && (
        <Suspense fallback={null}>
          <LazySequenceGlbRehearsalDialog
            open={Boolean(rehearsalTarget)}
            onClose={close3dRehearsal}
            sequenceTitle={rehearsalTarget.sequenceTitle}
            sequenceSubtitle={rehearsalTarget.sequenceSubtitle}
            steps={rehearsalTarget.steps}
            exercises={rehearsalTarget.exercises}
            reformerBrand={reformerBrand}
            targetMinutes={rehearsalTarget.targetMinutes}
            defaultVoiceEnabled
            onOpenCopyInWorkbench={
              rehearsalTarget.savedSequence
                ? () => {
                    const seq = rehearsalTarget.savedSequence!;
                    const trigger = rehearsalTriggerRef.current;
                    setRehearsalTarget(null);
                    duplicateAndOpenInWorkbench(seq, trigger);
                  }
                : rehearsalTarget.historyLogId && rehearsalTarget.canCopyHistory
                  ? () => {
                      const logId = rehearsalTarget.historyLogId!;
                      setRehearsalTarget(null);
                      setReopenedHistoryId(null);
                      copyHistory(logId);
                    }
                  : undefined
            }
            onStartLiveStage={
              rehearsalTarget.savedSequence
                ? () => {
                    const seq = rehearsalTarget.savedSequence!;
                    const trigger = rehearsalTriggerRef.current;
                    setRehearsalTarget(null);
                    requestOpenSavedSequence(seq, 'stage', trigger);
                  }
                : undefined
            }
            dataTestId="binder-sequence-glb-rehearsal"
          />
        </Suspense>
      )}
      <RoutineTagSheetDialog
        open={Boolean(tagSheetTarget)}
        targetRoutineId={tagSheetTarget?.id ?? null}
        targetRoutineTitle={tagSheetTarget?.title ?? ''}
        onClose={() => setTagSheetTarget(null)}
        onFeedback={(msg) => setMessage(msg)}
      />
    </div>
  );
};
