import { parseSpringVisualChips } from '../utils/springVisualParser';
import { useManagedRaf } from '../hooks/useManagedRaf';
import {
  Fragment,
  lazy,
  Suspense,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type DragEvent,
} from 'react';
import {
  ArrowDown,
  ArrowDownUp,
  ArrowLeft,
  ArrowUp,
  Bookmark,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Copy,
  GripVertical,
  Heart,
  LockKeyhole,
  MapPin,
  MoreHorizontal,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Shuffle,
  Sparkles,
  Trash2,
  Undo2,
  UnlockKeyhole,
  X,
} from 'lucide-react';
import {
  createSequenceSnapshot,
  downloadEmergencyBackupJson,
  getActiveSequencePlanningCriteria,
  getActiveSequenceSaveState,
  detectSequenceSaveConflict,
  saveConfirmedSequenceCopy,
  getLastStorageError,
  getPassiveExternalTabConflict,
  isSavedSequencePersistedOnDisk,
  subscribeExternalTabConflict,
  usePilatesStore,
} from '../store/usePilatesStore';
import { APPARATUS_LABELS, PROP_LABELS } from '../data/pilatesCatalog';
import { EQUIPMENT_OPTIONS, getEquipmentFamilies, getExerciseEquipment } from '../data/equipmentCatalog';
import type {
  ApparatusType,
  AutoGenerateCriteria,
  BoxState,
  FootbarState,
  HeadrestState,
  PilatesExercise,
  PropType,
  SequenceStep,
  StepSideMode,
} from '../types/pilates';
import type { ClassSectionRole } from '../types/sequenceMotion';
import { getExercisePracticeGuide } from '../utils/exercisePracticeGuide';
import { matchesDiscoverySearch } from '../utils/discoverySearch';
import { isImeComposing } from '../utils/imeGuard';
import {
  findNextPreparingOccurrence,
  formatScheduleDate,
  getSchedulePlanWarnings,
  localScheduleDate,
  scheduleMinutes,
} from '../utils/instructorSchedule';
import { getDatedPlanWarnings } from '../utils/datedSequencePlanning';
import {
  buildSafeTransitionOptimization,
  describeStepTransitionFromPrevious,
  resolveStepSetup,
  type SafeTransitionOptimizationPlan,
} from '../utils/transitionSummary';
import {
  exerciseMatchesCriteria,
  fitSequenceDuration,
  formatSequenceAsStudioSheet,
  formatSecondsToMMSS,
  getStepSideLabels,
  getStepTiming,
  isRestStep,
  proposeBlockAlternatives,
} from '../utils/sequenceEngine';
import {
  applySequenceGapFill,
  planSequenceGapFill,
  summarizeGapFillHarmony,
} from '../utils/sequenceGapFill';
import { getSequenceStepClassSection } from '../utils/sequenceMotionBinding';
import { TodayStudioHomeCard } from './TodayStudioHomeCard';
import { StepQuickActionSheet } from './StepQuickActionSheet';
import { buildSequenceSimulation } from '../utils/sequenceSimulation';
import {
  resolveSequenceInsertion,
  type SequenceInsertionPlacement,
} from '../utils/sequenceInsertion';
import { AiQuickSequenceBar } from './AiQuickSequenceBar';
import { ExerciseMotionArtwork } from './ExerciseMotionArtwork';
import { LightDismissDialog } from './LightDismissDialog';
import { StudioSpringHorizon } from './StudioBrandMark';
import { CountUp } from '../motion';
import { SpringVisualPills } from './SpringVisualPills';
import { BRAND_SPRING_OPTIONS } from '../utils/brandSpringConverter';
import { ExerciseKinesiologyCard } from './ExerciseKinesiologyCard';
import { IntuitiveAnatomyGuideCard } from './IntuitiveAnatomyGuideCard';
import { ZeroTransitionNextStrip } from './ZeroTransitionNextStrip';
import { QuickRemixSheet } from './QuickRemixSheet';
import { MobileSimpleSequenceBar } from './MobileSimpleSequenceBar';
import { RoutineTagInlineStrip, RoutineTagSheetDialog } from './RoutineTagManagerDialog';
import {
  ACTIVE_DRAFT_TAG_TARGET_ID,
  copyDraftRoutineTagsToSavedSequence,
} from '../utils/studioRoutineTags';
import {
  recommendZeroSwitchChainOrUnilateralInsertion,
  recommendZeroSwitchMissingSpinalPlaneInsertion,
  summarizeSequenceSpinalAndFlowBalance,
} from '../utils/pilatesKinesiologyIntelligence';
import {
  DIFFICULTY_FILTER_OPTIONS,
  DIFFICULTY_META,
  formatDifficultyMeta,
} from '../utils/instructorUxHelpers';
import {
  inferMovementCareTags,
  resolveFullUnifiedExercisePool,
} from '../data/completePilatesSpecialtyRepertoire';
import { getStudioTrackAdapters } from '../utils/studioTrackSlots';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import { StudioQuickFlowBar } from './StudioQuickFlowBar';
import { ApparatusLoadDiagramCard } from './ApparatusLoadDiagramCard';
import { GroupStationWorkbenchSetupCard } from './GroupStationWorkbenchSetupCard';
import {
  analyzeSequenceQualityViaRustGrid,
  evaluateSequenceQualityLocalGridSync,
  getRustBackendTransportConfig,
  type RustGridBoostReport,
} from '../lib/rustBackendClient';
import '../styles/sequence-studio.css';

const StudioSmartToolsRail = lazy(() =>
  import('./StudioSmartToolsRail').then((module) => ({ default: module.StudioSmartToolsRail })),
);
const AdvancedWorkbench = lazy(() =>
  import('./SequenceWorkbench').then((m) => ({ default: m.SequenceWorkbench })),
);
const PresetPicker = lazy(() =>
  import('./OfflinePresetPicker').then((m) => ({ default: m.OfflinePresetPicker })),
);
const LazyStep3DViewport = lazy(() =>
  import('./StudioInteractive3DViewport').then((m) => ({
    default: m.StudioInteractive3DViewport,
  })),
);
const LazyQuickPlanRehearsal = lazy(() =>
  import('./SequencePlanPreview').then((m) => ({
    default: m.SequencePlanPreview,
  })),
);
const LazyRealTimeAiCoachDialog = lazy(() =>
  import('./RealTimeAiCoachStudio').then((m) => ({ default: m.RealTimeAiCoachDialog })),
);
const LazyStrategyAnalyticsPanel = lazy(() =>
  import('./StudioStrategyAndAnalyticsPanel').then((m) => ({
    default: m.StudioStrategyAndAnalyticsPanel,
  })),
);
const LazySpecialtyExplorerModal = lazy(() =>
  import('./SpecialtyRepertoireExplorerModal').then((m) => ({
    default: m.SpecialtyRepertoireExplorerModal,
  })),
);
const LazyStartupEcosystemMegaHub = lazy(() =>
  import('./StartupEcosystemMegaHub').then((m) => ({
    default: m.StartupEcosystemMegaHub,
  })),
);
const LazySequenceGlbRehearsalStudio = lazy(() =>
  import('./SequenceGlbRehearsalStudio').then((m) => ({
    default: m.SequenceGlbRehearsalStudio,
  })),
);

interface Props {
  onOpenYouTubePreview: (exercise: PilatesExercise) => void;
  onOpenIdeaSheet?: (exercise?: PilatesExercise | null) => void;
  onOpenClipper: () => void;
  onOpenLibrary?: () => void;
  onOpenLogModal: (sequenceId: string) => void;
  onOpenInventory: () => void;
  onStartClass: () => void;
  sourceDetailOpen?: boolean;
  onRegisterDetailAddHandler?: (
    handler: ((exerciseId: string) => { success: boolean; message?: string }) | null,
  ) => void;
}

const SECTIONS: { id: ClassSectionRole; label: string }[] = [
  { id: 'preparation', label: '준비' },
  { id: 'main', label: '본운동' },
  { id: 'cooldown', label: '마무리' },
];
const CATEGORY_FILTERS = [
  { id: 'all', label: '전체' },
  { id: 'favorites', label: '즐겨찾기' },
  { id: 'warmup', label: '준비' },
  { id: 'core', label: '코어' },
  { id: 'lower-body', label: '하체' },
  { id: 'upper-body', label: '상체' },
  { id: 'cooldown', label: '마무리' },
];
const LAYER_OPTIONS = [
  { id: 'easy' as const, label: '완화' },
  { id: 'standard' as const, label: '기본' },
  { id: 'hard' as const, label: '심화' },
];
const minutes = (seconds: number) =>
  `${Math.floor(seconds / 60)}분${seconds % 60 ? ` ${Math.round(seconds % 60)}초` : ''}`;
const minutesTweened = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ''}`;
};

/** Color identifies a written setup only, never resistance or a brand/model. */
type SpringTone = 'is-red' | 'is-blue' | 'is-green' | 'is-yellow' | 'is-white' | 'is-sage';
const SPRING_TONE_STYLES: Record<SpringTone, { background: string; borderColor: string }> = {
  'is-red': { background: '#faeae5', borderColor: '#e4b6a9' },
  'is-blue': { background: '#e6eff7', borderColor: '#b5cde2' },
  'is-green': { background: '#e6f2e9', borderColor: '#a9cbb4' },
  'is-yellow': { background: '#fbf3e2', borderColor: '#e2cb9c' },
  'is-white': { background: '#f8fafc', borderColor: '#cbd5e1' },
  'is-sage': { background: '#edf4f0', borderColor: '#bfd3c6' },
};
function springToneClass(rawSprings: string | undefined): SpringTone {
  const chips = parseSpringVisualChips(rawSprings);
  const color = chips.length === 1 ? chips[0].key : '';
  switch (color) {
    case 'red':
      return 'is-red';
    case 'blue':
      return 'is-blue';
    case 'green':
      return 'is-green';
    case 'yellow':
      return 'is-yellow';
    case 'white':
      return 'is-white';
    default:
      return 'is-sage';
  }
}

const SPRING_COLOR_LEGEND = [
  { swatch: '#D9A426', label: '노랑 (Y)' },
  { swatch: '#2E6F9E', label: '파랑 (B)' },
  { swatch: '#C84B31', label: '빨강 (R)' },
  { swatch: '#2F855A', label: '초록 (G)' },
  { swatch: '#CBD5E1', label: '하양 (W)' },
  { swatch: '#94A39B', label: '혼합·기타 표기' },
] as const;

/** Valid keystrokes persist immediately. Incomplete number/title input stays local. */
function PlanningInput({
  value,
  label,
  kind,
  onCommit,
  onInvalid,
}: {
  value: string;
  label: string;
  kind: 'title' | 'minutes';
  onCommit: (value: string) => boolean;
  onInvalid: () => void;
}) {
  const [draft, setDraft] = useState({ source: value, text: value, rejected: false });
  const text = draft.source === value ? draft.text : value;
  const rejected = draft.source === value && draft.rejected;
  const valid = (next: string) =>
    kind === 'title'
      ? Boolean(next.trim())
      : next.trim() !== '' &&
        Number.isInteger(Number(next)) &&
        Number(next) >= 10 &&
        Number(next) <= 120;
  return (
    <input
      aria-label={label}
      aria-invalid={rejected || undefined}
      value={text}
      type={kind === 'minutes' ? 'number' : 'text'}
      min={kind === 'minutes' ? 10 : undefined}
      max={kind === 'minutes' ? 120 : undefined}
      step={kind === 'minutes' ? 1 : undefined}
      maxLength={kind === 'title' ? 200 : undefined}
      onChange={(event) => {
        const next = event.target.value;
        const normalized = kind === 'minutes' ? String(Number(next)) : next;
        const complete = valid(next);
        const accepted = complete && onCommit(normalized);
        // Keep typing possible (10 may be on the way to 100). A store rejection
        // is marked invalid and is restored to the applied value on blur.
        setDraft({
          source: accepted ? normalized : value,
          text: next,
          rejected: complete && !accepted,
        });
      }}
      onBlur={() => {
        if (rejected) {
          setDraft({ source: value, text: value, rejected: false });
        } else if (!valid(text)) {
          setDraft({ source: value, text: value, rejected: false });
          onInvalid();
        } else if (kind === 'title' && text !== text.trim()) onCommit(text.trim());
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && isImeComposing(event)) {
          event.preventDefault();
        }
      }}
    />
  );
}

function StepEditor({
  step,
  exercise,
  onClose,
  onNotice,
}: {
  step: SequenceStep;
  exercise?: PilatesExercise;
  onClose: () => void;
  onNotice: (message: string) => void;
}) {
  const [openedStep] = useState(step);
  const [duration, setDuration] = useState(String(step.durationMin));
  const [explanation, setExplanation] = useState(String(step.explanationSec ?? 0));
  const [transition, setTransition] = useState(String(step.transitionSec ?? 0));
  const [repetitions, setRepetitions] = useState(step.repetitions ? String(step.repetitions) : '');
  const [sideMode, setSideMode] = useState<StepSideMode | 'auto'>(step.sideMode ?? 'auto');
  const [section, setSection] = useState(getSequenceStepClassSection(step));
  const [note, setNote] = useState(step.instructorNote ?? '');
  const [customSpring, setCustomSpring] = useState(step.customSpringOverride ?? '');
  const [footbarOverride, setFootbarOverride] = useState<FootbarState | 'default'>(
    step.footbarOverride ?? 'default',
  );
  const [headrestOverride, setHeadrestOverride] = useState<HeadrestState | 'default'>(
    step.headrestOverride ?? 'default',
  );
  const [boxOverride, setBoxOverride] = useState<BoxState | 'default'>(
    step.boxOverride ?? 'default',
  );
  const [propOverride, setPropOverride] = useState<PropType | 'default'>(
    step.propOverride ?? 'default',
  );
  const [preview3DOpen, setPreview3DOpen] = useState(false);
  const [pendingDiscardClose, setPendingDiscardClose] = useState<(() => void) | null>(null);
  const [error, setError] = useState('');
  const rest = isRestStep(step);
  const movementSeconds = Math.max(
    0,
    Math.round(Number(duration) * 60) - Number(explanation) - Number(transition),
  );
  const initialSection = getSequenceStepClassSection(openedStep);
  const isDraftDirty = rest
    ? Number(duration) !== openedStep.durationMin
    : Number(duration) !== openedStep.durationMin ||
      Number(explanation) !== (openedStep.explanationSec ?? 0) ||
      Number(transition) !== (openedStep.transitionSec ?? 0) ||
      repetitions.trim() !== (openedStep.repetitions ? String(openedStep.repetitions) : '') ||
      sideMode !== (openedStep.sideMode ?? 'auto') ||
      section !== initialSection ||
      note !== (openedStep.instructorNote ?? '') ||
      customSpring.trim() !== (openedStep.customSpringOverride ?? '') ||
      footbarOverride !== (openedStep.footbarOverride ?? 'default') ||
      headrestOverride !== (openedStep.headrestOverride ?? 'default') ||
      boxOverride !== (openedStep.boxOverride ?? 'default') ||
      propOverride !== (openedStep.propOverride ?? 'default');
  const springDraftChanged = customSpring.trim() !== (openedStep.customSpringOverride ?? '');
  return (
    <LightDismissDialog
      open
      onClose={onClose}
      onBeforeClose={({ close }) => {
        if (isDraftDirty) {
          setPendingDiscardClose(() => close);
          return false;
        }
        return true;
      }}
      title={rest ? '휴식 시간' : (exercise?.nameKo ?? '동작 편집')}
      subtitle="변경 적용을 누르기 전까지 원본 수업은 바뀌지 않아요"
      maxWidth="600px"
      variant="sheet"
    >
      <form
        className="flow-step-editor"
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' &&
            event.target instanceof HTMLInputElement &&
            isImeComposing(event)
          ) {
            event.preventDefault();
          }
        }}
        onSubmit={(event) => {
          event.preventDefault();
          const state = usePilatesStore.getState();
          const index = state.activeSteps.findIndex((item) => item.stepId === step.stepId);
          if (index < 0 || state.activeSteps[index] !== openedStep) {
            setError('이 동작이 다른 곳에서 변경되었습니다. 닫은 뒤 다시 열어 주세요.');
            return;
          }
          const trimmedSpring = customSpring.trim();
          const springChanged = trimmedSpring !== (step.customSpringOverride ?? '');
          const timingOrPracticeEdited =
            Number(duration) !== openedStep.durationMin ||
            Number(explanation) !== (openedStep.explanationSec ?? 0) ||
            Number(transition) !== (openedStep.transitionSec ?? 0) ||
            repetitions.trim() !== (openedStep.repetitions ? String(openedStep.repetitions) : '') ||
            sideMode !== (openedStep.sideMode ?? 'auto');
          const result = rest
            ? state.setRestDuration(index, Number(duration))
            : state.setStepBlockOptions(
                index,
                {
                  durationMin: Number(duration),
                  explanationSec: Number(explanation),
                  transitionSec: Number(transition),
                  repetitions: repetitions.trim() ? Number(repetitions) : undefined,
                  sideMode: sideMode === 'auto' ? undefined : sideMode,
                  classSection: section,
                  instructorNote: note,
                  ...(openedStep.timeEstimate && timingOrPracticeEdited
                    ? { timeEstimate: null }
                    : {}),
                  ...(springChanged ? { customSpringOverride: trimmedSpring || undefined } : {}),
                  footbarOverride: footbarOverride === 'default' ? null : footbarOverride,
                  headrestOverride: headrestOverride === 'default' ? null : headrestOverride,
                  boxOverride: boxOverride === 'default' ? null : boxOverride,
                  propOverride: propOverride === 'default' ? null : propOverride,
                },
                openedStep,
              );
          if (!result.success) {
            setError(result.message);
            return;
          }
          setPendingDiscardClose(null);
          onNotice(result.message);
          onClose();
        }}
      >
        {exercise && (
          <ExerciseMotionArtwork exercise={exercise} className="flow-step-editor__art" />
        )}
        <label className="flow-field">
          전체 시간 · 분
          <input
            aria-label="동작 전체 시간"
            type="number"
            min={rest ? 0.1 : 0.5}
            max={rest ? 120 : 20}
            step="any"
            required
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
        </label>
        {!rest && (
          <>
            <p className="flow-hint">양쪽 수행, 설명, 기구 전환을 모두 포함한 시간입니다</p>
            <div className="flow-form-grid">
              <label className="flow-field">
                설명 · 초
                <input
                  type="number"
                  min="0"
                  max="1200"
                  required
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                />
              </label>
              <label className="flow-field">
                다음 동작 준비 · 초
                <input
                  type="number"
                  min="0"
                  max="1200"
                  required
                  value={transition}
                  onChange={(e) => setTransition(e.target.value)}
                />
              </label>
            </div>
            <p className="flow-time-equation">
              실제 동작 {minutes(movementSeconds)} + 설명 {explanation || 0}초 + 전환{' '}
              {transition || 0}초
            </p>
            <div className="flow-form-grid">
              <label className="flow-field">
                횟수 · 선택
                <input
                  type="number"
                  min="1"
                  max="1000"
                  placeholder="미지정"
                  value={repetitions}
                  onChange={(e) => setRepetitions(e.target.value)}
                />
              </label>
              <label className="flow-field">
                좌우 수행
                <select
                  value={sideMode}
                  onChange={(e) => setSideMode(e.target.value as typeof sideMode)}
                >
                  <option value="auto">
                    {exercise?.isUnilateral ? '양쪽 · 순서 미지정' : '기본 · 좌우 미지정'}
                  </option>
                  <option value="together">양쪽 함께</option>
                  <option value="left-then-right">왼쪽 → 오른쪽</option>
                  <option value="right-then-left">오른쪽 → 왼쪽</option>
                  <option value="left">왼쪽만</option>
                  <option value="right">오른쪽만</option>
                </select>
              </label>
            </div>
            <div className="flow-form-grid">
              <label className="flow-field">
                수업 구간
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value as ClassSectionRole)}
                >
                  {SECTIONS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flow-field">
                맞춤 스프링 · 선택
                <input
                  type="text"
                  maxLength={80}
                  value={customSpring}
                  onChange={(e) => setCustomSpring(e.target.value)}
                  placeholder={exercise?.springs ? `기본 ${exercise.springs}` : '기본 권장 스프링'}
                />
              </label>
            </div>
            {exercise && (
              <details className="flow-step-3d-disclosure" data-testid="step-editor-setup-disclosure">
                <summary className="flow-step-3d-disclosure__summary">
                  <span>기구 세부 세팅 (박스 · 풋바 · 헤드레스트 · 소도구)</span>
                  <small>
                    {footbarOverride !== 'default' ||
                    headrestOverride !== 'default' ||
                    boxOverride !== 'default' ||
                    propOverride !== 'default'
                      ? '맞춤 세팅 선택됨'
                      : '기본 카탈로그 세팅 사용'}
                  </small>
                </summary>
                <div className="flow-step-3d-disclosure__body flow-form-grid">
                  <label className="flow-field">
                    박스 세팅
                    <select
                      aria-label="단계별 박스 세팅"
                      value={boxOverride}
                      onChange={(e) => setBoxOverride(e.target.value as BoxState | 'default')}
                    >
                      <option value="default">기본 ({exercise.box === 'none' ? '없음' : exercise.box})</option>
                      <option value="none">박스 없음</option>
                      <option value="short-box">숏박스</option>
                      <option value="long-box">롱박스</option>
                    </select>
                  </label>
                  <label className="flow-field">
                    풋바 높이
                    <select
                      aria-label="단계별 풋바 높이"
                      value={footbarOverride}
                      onChange={(e) =>
                        setFootbarOverride(e.target.value as FootbarState | 'default')
                      }
                    >
                      <option value="default">기본 ({exercise.footbar})</option>
                      <option value="high">높음</option>
                      <option value="mid">중간</option>
                      <option value="low">낮음</option>
                      <option value="down">내림</option>
                      <option value="none">없음</option>
                    </select>
                  </label>
                  <label className="flow-field">
                    헤드레스트
                    <select
                      aria-label="단계별 헤드레스트"
                      value={headrestOverride}
                      onChange={(e) =>
                        setHeadrestOverride(e.target.value as HeadrestState | 'default')
                      }
                    >
                      <option value="default">기본 ({exercise.headrest})</option>
                      <option value="flat">평평하게</option>
                      <option value="up">올림</option>
                      <option value="down">내림</option>
                    </select>
                  </label>
                  <label className="flow-field">
                    소도구 지정
                    <select
                      aria-label="단계별 소도구"
                      value={propOverride}
                      onChange={(e) => setPropOverride(e.target.value as PropType | 'default')}
                    >
                      <option value="default">기본 카탈로그 소도구</option>
                      <option value="none">소도구 없음</option>
                      <option value="mini-ball">미니볼</option>
                      <option value="magic-circle">써클링</option>
                      <option value="foam-roller">폼롤러</option>
                      <option value="theraband">탄력 밴드</option>
                    </select>
                  </label>
                </div>
              </details>
            )}
            {exercise && (
              <details
                className="flow-step-3d-disclosure"
                data-testid="step-editor-3d-disclosure"
                open={preview3DOpen}
                onToggle={(event) => setPreview3DOpen(event.currentTarget.open)}
              >
                <summary className="flow-step-3d-disclosure__summary">
                  <span>3D 자세 설명 · 스프링 시뮬레이션 보기</span>
                  <small>
                    {customSpring.trim()
                      ? springDraftChanged
                        ? `초안 미적용: ${customSpring.trim()}`
                        : `단계 지정: ${customSpring.trim()}`
                      : '시작·중간·끝 · 시점 리셋 · 정적 폴백'}
                  </small>
                </summary>
                {preview3DOpen && (
                  <div className="flow-step-3d-disclosure__body">
                    <Suspense
                      fallback={
                        <p className="flow-hint">실시간 3D 설명 패널을 불러오는 중입니다...</p>
                      }
                    >
                      <LazyStep3DViewport
                        exercise={exercise}
                        compact
                        initialSpringOverride={customSpring.trim() || undefined}
                        initialFootbarOverride={
                          footbarOverride === 'default' ? undefined : footbarOverride
                        }
                        initialHeadrestOverride={
                          headrestOverride === 'default' ? undefined : headrestOverride
                        }
                        initialBoxOverride={boxOverride === 'default' ? undefined : boxOverride}
                        initialPropOverride={propOverride === 'default' ? undefined : propOverride}
                        onApplySpringToStep={(springVal) => setCustomSpring(springVal)}
                        onApplySetupToStep={(patch) => {
                          if (patch.springOverride !== undefined) {
                            setCustomSpring(patch.springOverride);
                          }
                          if (patch.footbarOverride !== undefined) {
                            setFootbarOverride(patch.footbarOverride ?? 'default');
                          }
                          if (patch.headrestOverride !== undefined) {
                            setHeadrestOverride(patch.headrestOverride ?? 'default');
                          }
                          if (patch.boxOverride !== undefined) {
                            setBoxOverride(patch.boxOverride ?? 'default');
                          }
                          if (patch.propOverride !== undefined) {
                            setPropOverride(patch.propOverride ?? 'default');
                          }
                        }}
                      />
                    </Suspense>
                  </div>
                )}
              </details>
            )}
            <label className="flow-field">
              수업 메모
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="회원에게 전달할 큐, 변형, 준비물"
              />
            </label>
            {exercise && (
              <details className="flow-step-3d-disclosure">
                <summary>쓰는 근육과 자세를 알려 주는 말</summary>
                <div className="flow-step-3d-disclosure__body">
                  <IntuitiveAnatomyGuideCard
                    exercise={exercise}
                    compact
                    showFundamentalsDrawer={false}
                    onInsertCue={(cueText) => {
                      setNote((prev) =>
                        prev.includes(cueText)
                          ? prev
                          : prev.trim()
                            ? `${prev.trim()}\n${cueText}`
                            : cueText,
                      );
                    }}
                  />
                  <ExerciseKinesiologyCard
                    exercise={exercise}
                    compact
                    onInsertCorrectionCueToNote={(cueText) => {
                      setNote((prev) =>
                        prev.includes(cueText)
                          ? prev
                          : prev.trim()
                            ? `${prev.trim()}\n${cueText}`
                            : cueText,
                      );
                    }}
                  />
                </div>
              </details>
            )}
          </>
        )}
        {pendingDiscardClose && (
          <div
            role="alert"
            className="flow-discard-guard"
            data-testid="step-editor-discard-guard"
          >
            <p>적용하지 않은 편집 초안이 있습니다. 원래 상태로 취소하고 닫을까요?</p>
            <div className="flow-dialog-actions">
              <button
                type="button"
                className="flow-button"
                onClick={() => setPendingDiscardClose(null)}
              >
                계속 편집
              </button>
              <button
                type="button"
                className="flow-button"
                onClick={() => {
                  const proceed = pendingDiscardClose;
                  setPendingDiscardClose(null);
                  proceed();
                }}
              >
                변경 버리고 닫기
              </button>
              <button type="submit" className="flow-button flow-button--primary">
                변경 적용
              </button>
            </div>
          </div>
        )}
        {error && (
          <p role="alert" className="flow-error">
            {error}
          </p>
        )}
        <div className="flow-dialog-actions">
          <button
            type="button"
            className="flow-button"
            onClick={() => {
              setPendingDiscardClose(null);
              onClose();
            }}
          >
            취소
          </button>
          <button className="flow-button flow-button--primary" type="submit">
            변경 적용
          </button>
        </div>
      </form>
    </LightDismissDialog>
  );
}

/** A single persistent canvas. Advanced authoring tools share the same store and remain optional. */
export function SequenceStudioWorkbench(props: Props) {
  const { scheduleRaf } = useManagedRaf();
  const s = usePilatesStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | '1.0' | '1.5' | '2.0'>('all');
  const [eligibleOnly, setEligibleOnly] = useState(true);
  const [remixTarget, setRemixTarget] = useState<PilatesExercise | null>(null);
  const [mobilePane, setMobilePane] = useState<'library' | 'plan'>('plan');
  const [notice, setNotice] = useState('');
  const [insertion, setInsertion] = useState<{
    sequenceId: string;
    placement: SequenceInsertionPlacement;
  }>({
    sequenceId: s.activeSequenceId,
    placement: { kind: 'end' },
  });
  const [recentAddition, setRecentAddition] = useState<{
    sequenceId: string;
    stepId: string;
  } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [quickSheetStepId, setQuickSheetStepId] = useState<string | null>(null);
  const rowSwipeRef = useRef<{ stepId: string; startX: number; startY: number } | null>(null);
  const [touchDragStepId, setTouchDragStepId] = useState<string | null>(null);
  const [touchDropStepId, setTouchDropStepId] = useState<string | null>(null);
  const longPressRef = useRef<{
    stepId: string;
    startX: number;
    startY: number;
    timer: number;
    active: boolean;
  } | null>(null);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [briefExpanded, setBriefExpanded] = useState(false);
  const [conditionsOpen, setConditionsOpen] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [newClassOpen, setNewClassOpen] = useState(false);
  const [fitPreview, setFitPreview] = useState<{
    steps: SequenceStep[];
    target: number;
    fitted: SequenceStep[];
  } | null>(null);
  const [fitImpossibleInfo, setFitImpossibleInfo] = useState<{
    targetMin: number;
    lockedAndRestSec: number;
    adjustableCount: number;
    minPossibleSec: number;
    maxPossibleSec: number;
    reasonMessage: string;
  } | null>(null);
  const [gapFillOpen, setGapFillOpen] = useState(false);
  const [transitionDiffPlan, setTransitionDiffPlan] =
    useState<SafeTransitionOptimizationPlan | null>(null);
  const [quickRehearsalOpen, setQuickRehearsalOpen] = useState(false);
  const [glbRehearsalOpen, setGlbRehearsalOpen] = useState(false);
  const [repertoireScope, setRepertoireScope] = useState<'studio' | 'all-2130' | 'care-gentle'>(
    'studio',
  );
  const [aiCoachOpen, setAiCoachOpen] = useState(false);
  const [aiCoachTarget, setAiCoachTarget] = useState<PilatesExercise | null>(null);
  const [specialtyExplorerOpen, setSpecialtyExplorerOpen] = useState(false);
  const [strategyDrawerOpen, setStrategyDrawerOpen] = useState(false);
  const [startupSuiteDrawerOpen, setStartupSuiteDrawerOpen] = useState(false);
  const [replacingStepIndex, setReplacingStepIndex] = useState<number | null>(null);
  const [selectedLocationCopyId, setSelectedLocationCopyId] = useState<string>('');
  const [tagSheetTarget, setTagSheetTarget] = useState<{ id: string; title: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const passiveConflict = useSyncExternalStore(
    subscribeExternalTabConflict,
    getPassiveExternalTabConflict,
    getPassiveExternalTabConflict,
  );
  const activeTabConflict = s.externalTabConflict ?? passiveConflict;
  const savingLockRef = useRef(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const planHeadingRef = useRef<HTMLHeadingElement>(null);
  const mobilePreflightRef = useRef<HTMLDivElement>(null);
  const toolsSummaryRef = useRef<HTMLElement>(null);
  const advancedReturnRef = useRef<HTMLButtonElement>(null);
  const dragStep = useRef<string | null>(null);
  // Share the insertion policy. Unapplied advanced-generator drafts must not
  // replace the conditions of the class currently being edited.
  const criteria = getActiveSequencePlanningCriteria(s);
  const unifiedExercisePool = useMemo(
    () => (s.exercises.length >= 100 ? resolveFullUnifiedExercisePool(s.exercises) : s.exercises),
    [s.exercises],
  );
  const byId = useMemo(() => {
    const map = new Map<string, PilatesExercise>();
    for (const exercise of unifiedExercisePool) map.set(exercise.id, exercise);
    for (const exercise of s.exercises) map.set(exercise.id, exercise);
    return map;
  }, [unifiedExercisePool, s.exercises]);
  const included = useMemo(
    () => new Set(s.activeSteps.map((step) => step.exerciseId)),
    [s.activeSteps],
  );
  const placement: SequenceInsertionPlacement =
    insertion.sequenceId === s.activeSequenceId ? insertion.placement : { kind: 'end' };
  const insertionResolution = resolveSequenceInsertion(s.activeSteps, placement);
  const insertionValue = placement.kind === 'step' ? `step:${placement.stepId}` : placement.kind;
  const insertionOptions: {
    value: string;
    label: string;
    placement: SequenceInsertionPlacement;
  }[] = [
    { value: 'end', label: '수업 맨 뒤', placement: { kind: 'end' } },
    { value: 'start', label: '수업 맨 앞', placement: { kind: 'start' } },
    ...s.activeSteps.map((step, index) => ({
      value: `step:${step.stepId}`,
      label: `${index + 1}번 ${isRestStep(step) ? '휴식' : (byId.get(step.exerciseId)?.nameKo ?? '동작')} 뒤`,
      placement: { kind: 'step' as const, stepId: step.stepId },
    })),
  ];
  const recentIndex =
    recentAddition && recentAddition.sequenceId === s.activeSequenceId
      ? s.activeSteps.findIndex((step) => step.stepId === recentAddition.stepId)
      : -1;
  const recentStep = recentIndex >= 0 ? s.activeSteps[recentIndex] : undefined;
  const recentName = recentStep ? (byId.get(recentStep.exerciseId)?.nameKo ?? '동작') : '';
  const simulation = useMemo(
    () => buildSequenceSimulation(s.activeSteps, s.exercises, s.activeTargetMinutes),
    [s.activeSteps, s.exercises, s.activeTargetMinutes],
  );
  const sectionTotals = useMemo(
    () =>
      Object.fromEntries(
        SECTIONS.map(({ id }) => [
          id,
          s.activeSteps
            .filter((step) => getSequenceStepClassSection(step, s.activeSteps) === id)
            .reduce((sum, step) => sum + getStepTiming(step).totalSec, 0),
        ]),
      ) as Record<ClassSectionRole, number>,
    [s.activeSteps],
  );
  const eligible = (exercise: PilatesExercise) => {
    const needs = getExerciseEquipment(exercise);
    return (
      exerciseMatchesCriteria(exercise, criteria) &&
      needs.requiredEquipment.every((id) => s.ownedEquipment.includes(id)) &&
      needs.requiredProps.every((prop) => s.ownedProps.includes(prop))
    );
  };
  const scopedPickerPool = useMemo(() => {
    if (repertoireScope === 'all-2130') return unifiedExercisePool;
    if (repertoireScope === 'care-gentle') {
      return unifiedExercisePool.filter((ex) => inferMovementCareTags(ex).length > 0);
    }
    return s.exercises;
  }, [repertoireScope, unifiedExercisePool, s.exercises]);
  const filteredPickerResults = scopedPickerPool.filter(
    (exercise) =>
      (criteria.apparatus === 'mixed' || exercise.apparatus === criteria.apparatus) &&
      (difficultyFilter === 'all' || exercise.level === difficultyFilter) &&
      (category === 'all' ||
        (category === 'favorites' && exercise.favoriteTag !== 'none') ||
        exercise.blockCategory === category ||
        (category === 'lower-body' &&
          ['footwork', 'bridging', 'feet-in-straps'].includes(exercise.blockCategory))) &&
      (!eligibleOnly || eligible(exercise)) &&
      matchesDiscoverySearch(
        [
          exercise.nameKo,
          exercise.nameEn,
          ...exercise.targetMuscles,
          query.trim() ? getExercisePracticeGuide(exercise).focus : '',
          APPARATUS_LABELS[exercise.apparatus].ko,
        ],
        query,
      ),
  );
  const results =
    repertoireScope === 'studio' || query.trim()
      ? filteredPickerResults.slice(0, 240)
      : filteredPickerResults.slice(0, 180);
  const lastExerciseInPlan = useMemo(() => {
    for (let idx = s.activeSteps.length - 1; idx >= 0; idx -= 1) {
      const candidateStep = s.activeSteps[idx];
      if (!candidateStep || isRestStep(candidateStep)) continue;
      const found = byId.get(candidateStep.exerciseId);
      if (found) return found;
    }
    return undefined;
  }, [s.activeSteps, byId]);
  const studioTrackAdapters = getStudioTrackAdapters();
  const editingStep = s.activeSteps.find((step) => step.stepId === editingId);
  const total = simulation.totals.totalSec;
  const target = s.activeTargetMinutes * 60;
  const difference = target - total;
  const exerciseCount = s.activeSteps.filter((step) => !isRestStep(step)).length;
  const startBlockersId = useId();
  const timeProgress = target > 0 ? Math.max(0, Math.min(total / target, 1)) : 0;
  const timeRelation = Math.round(difference) === 0
    ? '목표에 맞아요'
    : difference > 0
      ? `${minutesTweened(difference)} 남음`
      : `${minutesTweened(-difference)} 초과`;
  const startBlockers =
    s.activeSteps.length && !simulation.gate.canRehearse
      ? simulation.gate.reasons.filter(
          (reason) => reason.code !== 'target-mismatch' && reason.code !== 'duplicate-movement',
        )
      : [];

  const startBlockerDescription = startBlockers
    .map(({ code }) => `${startBlockersId}-${code}`)
    .join(' ');

  const gapFill = useMemo(() => planSequenceGapFill(s), [s]);
  const gapFillHarmony = useMemo(() => summarizeGapFillHarmony(s, gapFill), [s, gapFill]);

  const updateConditions = (patch: Partial<AutoGenerateCriteria>) => {
    const result = usePilatesStore.getState().updateSequencePlanningConditions(patch);
    setNotice(result.message);
  };
  const addExercise = (
    exercise: PilatesExercise,
    override?: SequenceInsertionPlacement,
    allowDuplicate = false,
  ) => {
    ensureWorldExercisesInStore([exercise]);
    const result = usePilatesStore
      .getState()
      .insertExerciseIntoSequence(exercise.id, override ?? placement, undefined, {
        allowDuplicate,
      });
    setNotice(result.message);
    if (result.success && result.stepId) {
      setRecentAddition({ sequenceId: s.activeSequenceId, stepId: result.stepId });
      if (!override && placement.kind !== 'end') {
        setInsertion({
          sequenceId: s.activeSequenceId,
          placement: { kind: 'step', stepId: result.stepId },
        });
      }
    }
    return result;
  };

  const applyGapFill = () => {
    setNotice(applySequenceGapFill(s, gapFill));
    setGapFillOpen(false);
  };

  /** Appends a curated golden 10-min combo in one undoable edit without overwriting existing steps. */
  const insertGoldenCombo = (comboTitle: string, comboExercises: readonly PilatesExercise[]) => {
    ensureWorldExercisesInStore(comboExercises);
    const current = usePilatesStore.getState();
    const existingIds = new Set(current.activeSteps.map((step) => step.exerciseId));
    const freshExercises = comboExercises.filter((ex) => !existingIds.has(ex.id));
    const toInsert = freshExercises.length > 0 ? freshExercises : comboExercises;
    if (toInsert.length === 0) return;

    const appendedSteps: SequenceStep[] = toInsert.map((candidate, index) => ({
      stepId: `golden-combo-${Date.now()}-${index}`,
      order: current.activeSteps.length + index + 1,
      exerciseId: candidate.id,
      blockCategory: candidate.blockCategory,
      durationMin: candidate.defaultDurationMin || 3,
      selectedLayer: 'standard',
      instructorNote: '',
    }));
    const message = `‘${comboTitle}’ ${toInsert.length}개 동작을 수업표 뒤에 추가했어요. 되돌리기로 복구할 수 있습니다.`;
    usePilatesStore.setState({
      undoStack: [...current.undoStack.slice(-19), createSequenceSnapshot(current)],
      redoStack: [],
      activeSteps: [...current.activeSteps, ...appendedSteps],
      generationError: null,
      saveFeedback: message,
    });
    setMobilePane('plan');
    setNotice(message);
  };

  const handleCreateAndAddRemix = (remixedExercise: PilatesExercise) => {
    const store = usePilatesStore.getState();
    store.addCustomExercise(remixedExercise);
    const inserted = addExercise(remixedExercise, { kind: 'end' }, true);
    if (inserted.success) {
      setMobilePane('plan');
      setNotice(`‘${remixedExercise.nameKo}’ 변형 동작을 만들어 시퀀스에 담았어요.`);
    }
  };

  useEffect(() => {
    if (!props.onRegisterDetailAddHandler) return undefined;
    props.onRegisterDetailAddHandler((exerciseId: string) => {
      const targetEx = usePilatesStore
        .getState()
        .exercises.find((item) => item.id === exerciseId);
      if (!targetEx) {
        return {
          success: false,
          message: '동작 정보가 바뀌었습니다. 현재 정보를 다시 확인해 주세요.',
        };
      }
      const res = addExercise(targetEx);
      return { success: res.success, message: res.message };
    });
    return () => {
      props.onRegisterDetailAddHandler?.(null);
    };
  });

  const saveStatus = getActiveSequenceSaveState(s, isSaving);
  const showSaveWarning = saveStatus === 'save-failed' || saveStatus === 'cross-tab-conflict';
  const transitionOptimization = useMemo(
    () => buildSafeTransitionOptimization(s.activeSteps, byId),
    [s.activeSteps, byId],
  );
  const spinalBalanceSummary = useMemo(
    () => summarizeSequenceSpinalAndFlowBalance(s.activeSteps, byId),
    [s.activeSteps, byId],
  );
  const missingPlaneRecommendation =
    spinalBalanceSummary.totalExerciseCount === 0 || spinalBalanceSummary.coveredPlanesCount >= 4
      ? null
      : (recommendZeroSwitchMissingSpinalPlaneInsertion({
          steps: s.activeSteps,
          exercisesById: byId,
          candidatePool: s.exercises,
          isEligible: eligible,
        }) ??
        recommendZeroSwitchMissingSpinalPlaneInsertion({
          steps: s.activeSteps,
          exercisesById: byId,
          candidatePool: unifiedExercisePool,
          isEligible: eligible,
        }));
  const excludedForChain = missingPlaneRecommendation
    ? new Set<string>([missingPlaneRecommendation.exercise.id])
    : undefined;
  const chainBalanceRecommendation =
    spinalBalanceSummary.totalExerciseCount < 3 ||
    spinalBalanceSummary.chainImbalanceKind === 'balanced'
      ? null
      : (recommendZeroSwitchChainOrUnilateralInsertion({
          steps: s.activeSteps,
          exercisesById: byId,
          candidatePool: s.exercises,
          isEligible: eligible,
          excludeExerciseIds: excludedForChain,
        }) ??
        recommendZeroSwitchChainOrUnilateralInsertion({
          steps: s.activeSteps,
          exercisesById: byId,
          candidatePool: unifiedExercisePool,
          isEligible: eligible,
          excludeExerciseIds: excludedForChain,
        }));
  const nonRestGridSteps = s.activeSteps.filter((st) => !isRestStep(st));
  const rustGridPayload =
    nonRestGridSteps.length === 0
      ? null
      : {
          id: s.activeSequenceId || 'active-draft',
          title: s.activeTitle || '수업 시퀀스',
          apparatus: criteria.apparatus,
          targetMinutes: s.activeTargetMinutes,
          stepIds: nonRestGridSteps.map((st) => st.exerciseId),
          springs: nonRestGridSteps.map((st) => {
            const custom = st.customSpringOverride?.trim();
            if (custom) return custom;
            const ex = byId.get(st.exerciseId);
            return ex?.springs?.trim() || '2R';
          }),
        };
  const localRustGridReport = rustGridPayload
    ? evaluateSequenceQualityLocalGridSync(rustGridPayload)
    : null;
  const [remoteRustGridOverlay, setRemoteRustGridOverlay] = useState<{
    readonly fingerprintKey: string;
    readonly report: RustGridBoostReport;
  } | null>(null);
  const rustGridFingerprintKey = rustGridPayload
    ? `${rustGridPayload.id}::${rustGridPayload.stepIds.join(',')}::${rustGridPayload.springs.join(',')}`
    : '';
  useEffect(() => {
    if (!rustGridFingerprintKey || !getRustBackendTransportConfig().preferRemoteApi) return;
    const nonRest = s.activeSteps.filter((st) => !isRestStep(st));
    if (nonRest.length === 0) return;
    const payload = {
      id: s.activeSequenceId || 'active-draft',
      title: s.activeTitle || '수업 시퀀스',
      apparatus: criteria.apparatus,
      targetMinutes: s.activeTargetMinutes,
      stepIds: nonRest.map((st) => st.exerciseId),
      springs: nonRest.map((st) => {
        const custom = st.customSpringOverride?.trim();
        if (custom) return custom;
        const ex = byId.get(st.exerciseId);
        return ex?.springs?.trim() || '2R';
      }),
    };
    let cancelled = false;
    void analyzeSequenceQualityViaRustGrid(payload).then((report) => {
      if (!cancelled) {
        setRemoteRustGridOverlay({ fingerprintKey: rustGridFingerprintKey, report });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    byId,
    criteria.apparatus,
    rustGridFingerprintKey,
    s.activeSequenceId,
    s.activeSteps,
    s.activeTargetMinutes,
    s.activeTitle,
  ]);
  const activeRustGridReport =
    remoteRustGridOverlay && remoteRustGridOverlay.fingerprintKey === rustGridFingerprintKey
      ? remoteRustGridOverlay.report
      : localRustGridReport;
  const [scheduleMinute, setScheduleMinute] = useState(() => Math.floor(Date.now() / 60_000));
  const [pendingPreparation, setPendingPreparation] = useState<{
    occurrenceId: string;
    title: string;
    workspace: ReturnType<typeof usePilatesStore.getState>;
  } | null>(null);
  const hasSchedule = s.instructorSchedule.classes.length > 0;
  useEffect(() => {
    if (!hasSchedule) return;
    const refresh = () => setScheduleMinute(Math.floor(Date.now() / 60_000));
    refresh();
    const timer = window.setTimeout(refresh, 60_000 - (Date.now() % 60_000));
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [hasSchedule, scheduleMinute]);

  const nextScheduledContext = useMemo(() => {
    const now = new Date(scheduleMinute * 60_000);
    const occurrence = findNextPreparingOccurrence(s.instructorSchedule, now);
    if (!occurrence) return null;
    const location = s.instructorSchedule.locations.find((loc) => loc.id === occurrence.locationId);
    const assignment = s.datedSequencePlanning?.assignments.find(
      (item) =>
        item.classId === occurrence.classId && item.originalDate === occurrence.originalDate,
    );
    const warnings = assignment
      ? getDatedPlanWarnings({ assignment, schedule: s.instructorSchedule, exercises: s.exercises })
      : getSchedulePlanWarnings(occurrence, s.instructorSchedule, s.savedSequences, s.exercises);
    const slotMinutes = scheduleMinutes(occurrence.endTime) - scheduleMinutes(occurrence.startTime);
    const inProgress =
      occurrence.date === localScheduleDate(now) &&
      scheduleMinutes(occurrence.startTime) <= now.getHours() * 60 + now.getMinutes();
    return { occurrence, location, assignment, warnings, slotMinutes, inProgress };
  }, [
    scheduleMinute,
    s.instructorSchedule,
    s.datedSequencePlanning,
    s.savedSequences,
    s.exercises,
  ]);

  const continueNextScheduledClass = (confirmation: typeof pendingPreparation = null) => {
    setPendingPreparation(null);
    const store = usePilatesStore.getState();
    const current = findNextPreparingOccurrence(store.instructorSchedule, new Date());
    if (
      s !== store ||
      !nextScheduledContext ||
      !current ||
      current.id !== nextScheduledContext.occurrence.id ||
      (confirmation &&
        (confirmation.workspace !== store || confirmation.occurrenceId !== current.id))
    ) {
      setScheduleMinute(Math.floor(Date.now() / 60_000));
      setNotice('수업이나 초안이 변경되었습니다. 최신 일정을 확인해 주세요.');
      return;
    }
    const { occurrence, location, assignment, slotMinutes } = nextScheduledContext;
    const opened = store.activeScheduleContext;
    if (
      opened &&
      opened.draftSequenceId === store.activeSequenceId &&
      opened.classId === occurrence.classId &&
      opened.originalDate === occurrence.originalDate &&
      opened.date === occurrence.date &&
      opened.startTime === occurrence.startTime &&
      opened.endTime === occurrence.endTime &&
      opened.locationId === occurrence.locationId
    ) {
      setMobilePane('plan');
      setNotice('이 회차를 준비하고 있습니다. 현재 작성한 초안을 이어서 편집하세요.');
      return;
    }
    if (
      !confirmation &&
      saveStatus !== 'saved-local' &&
      (store.activeSteps.length || store.undoStack.length)
    ) {
      setPendingPreparation({ occurrenceId: current.id, title: current.title, workspace: store });
      return;
    }
    let assignmentId = assignment?.id;
    if (!assignmentId && occurrence.linkSavedSequenceId) {
      const linked = store.savedSequences.find(
        (saved) => saved.id === occurrence.linkSavedSequenceId,
      );
      if (linked && (linked.targetMinutes < 10 || linked.targetMinutes > 120)) {
        setNotice(
          '연결한 수업의 목표 시간이 작성 가능한 범위(10–120분)를 벗어났습니다. 일정에서 계획을 확인해 주세요.',
        );
        return;
      }
      const assigned = store.assignSequenceToOccurrence({
        sequenceId: occurrence.linkSavedSequenceId,
        classId: occurrence.classId,
        originalDate: occurrence.originalDate,
        state: 'draft',
      });
      if (!assigned.success || !assigned.assignmentId) {
        setNotice(assigned.message);
        return;
      }
      assignmentId = assigned.assignmentId;
    }
    if (assignmentId) {
      const loaded = store.loadDatedSequencePlanAsDraft(assignmentId, assignment?.updatedAt);
      setNotice(loaded.message);
      if (loaded.success) setMobilePane('plan');
      return;
    }

    const availableEquipment = location?.equipmentIds.length
      ? location.equipmentIds.filter((id) => store.ownedEquipment.includes(id))
      : store.ownedEquipment;
    const families = getEquipmentFamilies(availableEquipment);
    const result = store.startBlankSequence({
      apparatus: families.length === 1 ? families[0] : 'mixed',
      availableEquipment,
      preferredProps: location?.propIds.filter((id) => store.ownedProps.includes(id)) ?? [],
      targetMinutes: Math.max(10, Math.min(120, slotMinutes)),
      targetGroupId: '',
      instructorObservations: [],
      planningGoals: [],
      focusPreset: 'full-body',
      restMinutes: 0,
    });
    if (!result.success || !result.sequenceId) {
      setNotice(result.message);
      return;
    }
    // startBlankSequence captures the previous plan for a single undo. Attach the occurrence to that new draft.
    usePilatesStore.setState({
      activeTitle: occurrence.title,
      activeScheduleContext: {
        draftSequenceId: result.sequenceId,
        classId: occurrence.classId,
        originalDate: occurrence.originalDate,
        date: occurrence.date,
        startTime: occurrence.startTime,
        endTime: occurrence.endTime,
        locationId: occurrence.locationId,
        locationAlias: location?.alias ?? '',
        classTitle: occurrence.title,
      },
    });
    setNotice(
      `‘${occurrence.title}’ 회차의 새 초안을 열었습니다. 되돌리기로 이전 수업을 복원할 수 있어요.`,
    );
    setMobilePane('plan');
  };
  const revealStep = (stepId: string) => {
    setMobilePane('plan');
    scheduleRaf(() => {
      const title = document.getElementById(`flow-step-${stepId}`);
      title?.closest('article')?.scrollIntoView?.({ behavior: 'instant', block: 'nearest' });
      const focusTarget = title?.matches(':disabled')
        ? title.closest('article')?.querySelector<HTMLElement>('button:not(:disabled)')
        : title;
      (focusTarget ?? planHeadingRef.current)?.focus({ preventScroll: true });
    });
  };
  const showLibrary = () => {
    setMobilePane('library');
    scheduleRaf(() => {
      const search = searchRef.current;
      if (window.matchMedia?.('(max-width: 767px)').matches) {
        search?.closest('.flow-picker')?.scrollIntoView?.({ behavior: 'instant', block: 'start' });
      } else {
        search?.scrollIntoView?.({ behavior: 'instant', block: 'nearest' });
      }
      search?.focus({ preventScroll: true });
    });
  };
  const showPlan = () => {
    setMobilePane('plan');
    scheduleRaf(() => {
      planHeadingRef.current?.scrollIntoView?.({ behavior: 'instant', block: 'center' });
      planHeadingRef.current?.focus({ preventScroll: true });
    });
  };
  const renderTimeMeter = (label: string) => target > 0 ? (
    <div
      className="flow-actionbar__time-meter"
      data-over={difference < 0 || undefined}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={target}
      aria-valuenow={Math.round(timeProgress * target)}
      aria-valuetext={`현재 ${minutesTweened(total)}, 목표 ${minutesTweened(target)}, ${timeRelation}`}
    >
      <span style={{ width: `${timeProgress * 100}%` }} />
    </div>
  ) : null;
  const renderStartBlockers = (prefix: string, label: string) => startBlockers.length > 0 ? (
    <ul className="flow-start-blockers" aria-label={label}>
      {startBlockers.map((reason) => {
        const affected = reason.stepIndices.flatMap((index) => {
          const step = s.activeSteps[index];
          return step ? [{ step, index }] : [];
        });
        return (
          <li key={reason.code}>
            <span id={`${prefix}-${reason.code}`}>
              {affected.length > 0 && (
                <span>{affected.map(({ index }) => index + 1).join(', ')}번 항목 · </span>
              )}
              {reason.message}
            </span>
            {(affected.length > 0 || reason.code === 'invalid-target' || reason.code === 'no-exercises') && (
              <div className="flow-start-blockers__actions">
                {affected.map(({ step, index }) => (
                  <button
                    key={step.stepId}
                    type="button"
                    className="flow-start-blockers__action"
                    aria-describedby={`${prefix}-${reason.code}`}
                    onClick={() => revealStep(step.stepId)}
                  >
                    {index + 1}번 항목으로 이동
                  </button>
                ))}
                {reason.code === 'invalid-target' && (
                  <button type="button" className="flow-start-blockers__action" onClick={() => setConditionsOpen(true)}>
                    수업 조건 열기
                  </button>
                )}
                {reason.code === 'no-exercises' && (
                  <button type="button" className="flow-start-blockers__action" onClick={showLibrary}>
                    동작 찾기 열기
                  </button>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  ) : null;
  const showMobilePreflight = () => {
    setMobilePane('plan');
    scheduleRaf(() => {
      const panel = mobilePreflightRef.current;
      panel?.scrollIntoView?.({ behavior: 'instant', block: 'center' });
      panel?.focus({ preventScroll: true });
    });
  };
  const save = async (overwriteExternal = false) => {
    if (savingLockRef.current) return false;
    const conflict = !overwriteExternal && detectSequenceSaveConflict();
    if (conflict) {
      setNotice(conflict.message);
      return false;
    }
    const state = usePilatesStore.getState();
    if (!state.activeSteps.some((step) => !isRestStep(step))) {
      setNotice('동작을 추가한 뒤 저장해 주세요.');
      return false;
    }
    savingLockRef.current = true;
    setIsSaving(true);
    try {
      state.saveCurrentSequenceToBinder(false, { overwriteExternal });
      await Promise.resolve();
      const next = usePilatesStore.getState();
      if (next.activeSequenceId) {
        copyDraftRoutineTagsToSavedSequence(next.activeSequenceId);
      }
      const savedObj = next.savedSequences.find((item) => item.id === next.activeSequenceId);
      const persistedOk =
        Boolean(savedObj) && isSavedSequencePersistedOnDisk(savedObj!, next.persistenceError);
      const err =
        getLastStorageError() ??
        next.persistenceError ??
        (persistedOk ? null : '브라우저 저장을 아직 확인하지 못했습니다. 다시 저장해 주세요.');
      setNotice(err ?? '저장한 수업에 보관했습니다.');
      return !err;
    } finally {
      savingLockRef.current = false;
      setIsSaving(false);
    }
  };
  const start = () => {
    const state = usePilatesStore.getState();
    const check = buildSequenceSimulation(
      state.activeSteps,
      state.exercises,
      state.activeTargetMinutes,
    );
    if (!check.gate.canRehearse) {
      setNotice(check.gate.reasons.map((reason) => reason.message).join(' '));
      return;
    }
    props.onStartClass();
  };
  const drop = (event: DragEvent, targetStepId?: string) => {
    event.preventDefault();
    event.stopPropagation();
    const stepId = event.dataTransfer.getData('application/x-pilates-step') || dragStep.current;
    if (stepId) {
      const targetId = targetStepId ?? usePilatesStore.getState().activeSteps.at(-1)?.stepId;
      if (targetId && targetId !== stepId) {
        const moved = usePilatesStore.getState().reorderStep(stepId, targetId);
        setNotice(moved ? '동작 순서를 변경했습니다.' : '잠긴 동작의 위치는 바꿀 수 없습니다.');
      }
    } else {
      const exercise = byId.get(event.dataTransfer.getData('application/x-pilates-exercise'));
      if (exercise)
        addExercise(
          exercise,
          targetStepId ? { kind: 'step', stepId: targetStepId } : { kind: 'end' },
        );
    }
    dragStep.current = null;
  };

  if (advanced)
    return (
      <section className="flow-advanced-workbench">
        <button
          ref={advancedReturnRef}
          className="flow-button"
          onClick={() => {
            setAdvanced(false);
            scheduleRaf(() => toolsSummaryRef.current?.focus());
          }}
        >
          <ArrowLeft size={16} strokeWidth={1.5} /> 간편 작성으로 돌아가기
        </button>
        <Suspense fallback={<p role="status">고급 작성 도구를 여는 중…</p>}>
          <AdvancedWorkbench {...props} />
        </Suspense>
      </section>
    );

  return (
    <section className="flow-studio" data-testid="sequence-studio" data-mobile-pane={mobilePane}>
      <header className="flow-authoring-toolbar">
        <h1 id="workspace-main-heading" tabIndex={-1}>수업 만들기</h1>
        <div className="flow-authoring-toolbar__actions">
          <button
            className="flow-button"
            onClick={() =>
              s.activeSteps.length
                ? setNewClassOpen(true)
                : setNotice(s.startBlankSequence().message)
            }
          >
            <Plus size={16} strokeWidth={1.5} /> 새 수업
          </button>
          <details
            className="flow-tools"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                event.currentTarget.open = false;
                event.currentTarget.querySelector('summary')?.focus();
              }
            }}
          >
            <summary ref={toolsSummaryRef} aria-label="수업 작성 도구 더보기">
              <MoreHorizontal size={18} strokeWidth={1.5} aria-hidden="true" /> 도구
            </summary>
            <div>
              <button
                onClick={() => {
                  setAdvanced(true);
                  scheduleRaf(() => advancedReturnRef.current?.focus());
                }}
              >
                자동 구성 · 고급 편집
              </button>
              <button
                onClick={() => {
                  const menu = toolsSummaryRef.current?.closest('details');
                  if (menu) menu.open = false;
                  toolsSummaryRef.current?.focus();
                  setToolsOpen(true);
                }}
              >
                강사 도구
              </button>
              {props.onOpenLibrary && (
                <button type="button" onClick={props.onOpenLibrary}>전체 동작 라이브러리</button>
              )}
              {s.savedSequences.length > 0 && (
                <button type="button" onClick={() => setPresetsOpen(true)}>수업 템플릿</button>
              )}
              {s.exercises.length >= 100 && (
                <>
                  <button type="button" data-testid="workbench-open-specialty-btn" onClick={() => setSpecialtyExplorerOpen(true)}>
                    20영역 도감
                  </button>
                  <button type="button" data-testid="workbench-open-ai-coach-btn" onClick={() => {
                    setAiCoachTarget(lastExerciseInPlan ?? s.exercises[0] ?? null);
                    setAiCoachOpen(true);
                  }}>
                    실시간 AI 코치
                  </button>
                </>
              )}
              <button onClick={props.onOpenClipper}>영상에서 동작 가져오기</button>
              <button onClick={() => props.onOpenIdeaSheet?.()}>내 동작 만들기</button>
              <button onClick={props.onOpenInventory}>기구 · 소도구 관리</button>
              {exerciseCount > 0 && (
                <button
                  type="button"
                  data-testid="flow-copy-cuesheet-btn"
                  onClick={async () => {
                    const sheet = formatSequenceAsStudioSheet(
                      s.activeTitle || '수업 시퀀스',
                      s.activeSubtitle || `목표 ${s.activeTargetMinutes}분 클래스`,
                      s.activeSteps,
                      new Map(s.exercises.map((ex) => [ex.id, ex])),
                      s.reformerBrand,
                    );
                    try {
                      await navigator.clipboard.writeText(sheet);
                      setNotice('수업 진행 메모를 복사했어요.');
                    } catch {
                      setNotice('복사하지 못했어요. 저장한 수업에서 메모를 확인해 주세요.');
                    }
                  }}
                >
                  수업 진행 메모 복사
                </button>
              )}
            </div>
          </details>
        </div>
      </header>

      <TodayStudioHomeCard
        apparatus={exerciseCount > 0 ? s.activeApparatus : criteria.apparatus}
        activeTitle={s.activeTitle}
        plannedMinutes={Math.round(total / 60)}
        targetMinutes={s.activeTargetMinutes}
        exerciseCount={exerciseCount}
        canStartNow={simulation.gate.canRehearse}
        recentSaved={
          s.savedSequences[0]
            ? {
                id: s.savedSequences[0].id,
                title: s.savedSequences[0].title,
                durationMinutes: s.savedSequences[0].targetMinutes,
              }
            : null
        }
        onStartOrQuickPrepare={() => {
          if (simulation.gate.canRehearse) {
            start();
            return;
          }
          if (exerciseCount > 0) {
            setNotice(simulation.gate.reasons.map((reason) => reason.message).join(' '));
            showPlan();
          } else {
            showLibrary();
          }
        }}
        onAutoGenerate50m={() => {
          s.autoGenerateSequence({ ...criteria, targetMinutes: 50 });
          setMobilePane('plan');
          setNotice('척추 균형을 맞춘 50분 수업을 자동 구성했어요.');
        }}
        onResumeRecent={() => {
          const latest = s.savedSequences[0];
          if (latest) {
            s.loadSequenceIntoWorkbench(latest.id);
            setMobilePane('plan');
            setNotice(`최근 수업 ‘${latest.title}’을 불러왔어요.`);
          } else {
            setPresetsOpen(true);
          }
        }}
      />

      {nextScheduledContext && (
        <section
          className="flow-next-class-card"
          aria-label="다음 예정 수업 준비"
          data-testid="flow-next-scheduled-class-card"
        >
          <div className="flow-next-class-card__info">
            <span className="flow-next-class-badge">
              <CalendarDays size={13} strokeWidth={1.6} aria-hidden="true" /> {nextScheduledContext.inProgress ? '현재 시간대 수업' : '다음 수업'}
            </span>
            <strong>{nextScheduledContext.occurrence.title}</strong>
            <span>
              {formatScheduleDate(nextScheduledContext.occurrence.date)}{' '}
              {nextScheduledContext.occurrence.startTime}–{nextScheduledContext.occurrence.endTime} (
              {nextScheduledContext.slotMinutes}분)
            </span>
            {nextScheduledContext.location && (
              <span>
                <MapPin size={13} strokeWidth={1.5} aria-hidden="true" />{' '}
                {nextScheduledContext.location.alias} ·{' '}
                {nextScheduledContext.location.equipmentIds
                  .map((id) => EQUIPMENT_OPTIONS.find((opt) => opt.id === id)?.labelKo ?? id)
                  .join(', ') || '기구 미지정'}
              </span>
            )}
            <span
              className={`flow-next-prep-pill is-${
                nextScheduledContext.assignment?.state ??
                (nextScheduledContext.occurrence.linkSavedSequenceId ? 'linked' : 'unassigned')
              }`}
              data-testid="flow-next-class-prep-status"
            >
              {nextScheduledContext.assignment
                ? nextScheduledContext.assignment.state === 'prepared'
                  ? '준비 완료 표시됨'
                  : '회차 초안 작성 중'
                : nextScheduledContext.occurrence.linkSavedSequenceId
                  ? '기본 시퀀스 연결됨'
                  : '회차 계획 미연결'}
            </span>
            {nextScheduledContext.warnings.length > 0 && (
              <small className="flow-next-class-warning">
                {nextScheduledContext.warnings[0]}
              </small>
            )}
          </div>
          <div className="flow-next-class-card__actions">
            <button
              type="button"
              className="flow-button flow-button--primary"
              data-testid="flow-continue-next-class-btn"
              onClick={() => continueNextScheduledClass()}
              disabled={isSaving || Boolean(activeTabConflict)}
            >
              예정 수업 준비
            </button>
          </div>
        </section>
      )}


      {activeTabConflict && (
        <div
          className="flow-conflict-banner"
          role="alert"
          data-testid="flow-cross-tab-conflict-banner"
        >
          <div>
            <strong>다른 탭 변경 감지</strong>
            <p>{activeTabConflict.message}</p>
          </div>
          <div className="flow-conflict-banner__actions">
            <button
              type="button"
              className="flow-button"
              onClick={() => {
                const res = usePilatesStore.getState().reloadFromExternalTabStorage();
                setNotice(res.message);
              }}
            >
              최신 저장본 불러오기
            </button>
            <button
              type="button"
              className="flow-button"
              onClick={() => {
                const requested = downloadEmergencyBackupJson();
                setNotice(
                  requested
                    ? '현재 초안을 포함한 JSON 백업 파일의 다운로드를 요청했습니다.'
                    : '백업 파일을 만들지 못했습니다. 브라우저의 다운로드 권한을 확인해 주세요.',
                );
              }}
            >
              현재 작업 JSON 백업
            </button>
            <button
              type="button"
              className="flow-button flow-button--primary"
              disabled={!exerciseCount}
              onClick={() => {
                void save(true);
              }}
            >
              현재 내용으로 덮어쓰기
            </button>
          </div>
        </div>
      )}

      {s.instructorSchedule.locations.length > 0 && s.activeSteps.length > 0 && (
        <div className="flow-location-copy-bar" data-testid="flow-location-copy-bar">
          <span>
            <MapPin size={14} strokeWidth={1.5} aria-hidden="true" /> 다른 장소 기구에 맞춰 사본
            만들기
          </span>
          <div className="flow-location-copy-bar__controls">
            <select
              aria-label="사본을 만들 수업 장소 선택"
              data-testid="flow-location-copy-select"
              value={selectedLocationCopyId || s.instructorSchedule.locations[0]!.id}
              onChange={(e) => setSelectedLocationCopyId(e.target.value)}
            >
              {s.instructorSchedule.locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.alias} (
                  {loc.equipmentIds
                    .map((id) => EQUIPMENT_OPTIONS.find((opt) => opt.id === id)?.labelKo ?? id)
                    .join('·') || '기구 미등록'}
                  )
                </option>
              ))}
            </select>
            <button
              type="button"
              className="flow-button"
              data-testid="flow-location-copy-btn"
              onClick={() => {
                const locId =
                  selectedLocationCopyId || s.instructorSchedule.locations[0]?.id || '';
                const res = usePilatesStore.getState().copyActiveSequenceForLocation(locId);
                setNotice(res.message);
                setMobilePane('plan');
              }}
            >
              <Copy size={14} strokeWidth={1.5} aria-hidden="true" /> 장소 변경 사본 열기
            </button>
          </div>
        </div>
      )}

      {toolsOpen && (
        <LightDismissDialog open onClose={() => setToolsOpen(false)} title="강사 도구" variant="sheet">
          <Suspense fallback={<p role="status">강사 도구를 불러오는 중…</p>}>
            <StudioSmartToolsRail />
          </Suspense>
        </LightDismissDialog>
      )}

      <button
        type="button"
        className="flow-mobile-brief-toggle"
        aria-expanded={briefExpanded}
        aria-controls="flow-class-brief"
        onClick={() => setBriefExpanded((expanded) => !expanded)}
      >
        <span>
          <strong>{s.activeTitle}</strong>
          <small>
            {criteria.apparatus === 'mixed' ? '여러 기구' : APPARATUS_LABELS[criteria.apparatus].short}
            {' · '}{formatDifficultyMeta(criteria.level).labelKo} · 목표 {s.activeTargetMinutes}분
          </small>
        </span>
        <span className="flow-mobile-brief-toggle__action">
          {briefExpanded ? '접기' : '수업 설정'}
          <ChevronDown size={16} aria-hidden="true" />
        </span>
      </button>
      <div className="flow-class-brief" id="flow-class-brief" data-expanded={briefExpanded}>
        <label className="flow-field flow-class-title">
          수업 이름
          <PlanningInput
            key={`title-${s.activeSequenceId}`}
            label="수업 이름"
            kind="title"
            value={s.activeTitle}
            onCommit={(title) => {
              if (title !== s.activeTitle) s.setActiveSequenceMeta({ title });
              return usePilatesStore.getState().activeTitle === title;
            }}
            onInvalid={() => setNotice('수업 이름을 비워 둘 수 없어 이전 이름을 유지했습니다.')}
          />
        </label>
        <label className="flow-field">
          기구
          <select
            aria-label="수업 기구"
            value={criteria.apparatus}
            onChange={(e) =>
              updateConditions({ apparatus: e.target.value as ApparatusType | 'mixed' })
            }
          >
            {(Object.keys(APPARATUS_LABELS) as ApparatusType[]).map((id) => (
              <option key={id} value={id}>
                {APPARATUS_LABELS[id].short}
              </option>
            ))}
            <option value="mixed">여러 기구</option>
          </select>
        </label>
        <label className="flow-field">
          가장 어려운 단계
          <select
            aria-label="수업 최대 난이도"
            value={criteria.level}
            onChange={(e) =>
              updateConditions({ level: e.target.value as AutoGenerateCriteria['level'] })
            }
          >
            {Object.values(DIFFICULTY_META).map(({ code, labelKo }) => (
              <option key={code} value={code}>
                {labelKo}
              </option>
            ))}
          </select>
        </label>
        <label className="flow-field">
          수업 시간(분)
          <PlanningInput
            key={`minutes-${s.activeSequenceId}`}
            label="수업 목표 시간"
            kind="minutes"
            value={String(s.activeTargetMinutes)}
            onCommit={(value) => {
              const result = s.updateSequencePlanningConditions({ targetMinutes: Number(value) });
              setNotice(result.success ? '' : result.message);
              return result.success;
            }}
            onInvalid={() => setNotice('목표 시간은 10–120분 사이 정수로 입력해 주세요.')}
          />
        </label>
        <button
          className="flow-button flow-condition-button"
          onClick={() => setConditionsOpen(true)}
        >
          <Settings2 size={16} strokeWidth={1.5} />
          <span>수업 조건</span>
        </button>
      </div>

      <div className="flow-mobile-panes" role="group" aria-label="작성 화면 선택">
        <button aria-pressed={mobilePane === 'plan'} onClick={showPlan}>
          내 수업 순서 <span>{exerciseCount}</span>
        </button>
        <button aria-pressed={mobilePane === 'library'} onClick={showLibrary}>
          <Plus size={16} strokeWidth={1.5} /> 동작 찾기
        </button>
      </div>

      <div className="flow-studio-grid">
        <aside className="flow-picker" aria-label="수업에 추가할 동작">
          <div className="flow-panel-heading">
            <div>
              <h2>
                {criteria.apparatus === 'mixed'
                  ? '동작 찾기'
                  : `${APPARATUS_LABELS[criteria.apparatus].short} 동작`}
              </h2>
            </div>
            <span className="flow-count">{filteredPickerResults.length}개</span>
          </div>
          <label className="flow-search">
            <Search size={16} strokeWidth={1.5} aria-hidden="true" />
            <input
              ref={searchRef}
              aria-label="수업 동작 검색"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(event) => {
                if (isImeComposing(event)) return;
                if (event.key === 'Escape' && query) {
                  event.preventDefault();
                  setQuery('');
                }
              }}
              placeholder="동작 이름이나 몸 부위 찾기"
            />
            {query && (
              <button onClick={() => setQuery('')} aria-label="동작 검색 지우기">
                <X size={15} strokeWidth={1.5} />
              </button>
            )}
          </label>
          {s.exercises.length >= 100 && (
            <div
              className="pf-difficulty-filter-row"
              role="group"
              aria-label="통합 레퍼토리 범위 선택"
              data-testid="workbench-repertoire-scope-row"
            >
              <button
                type="button"
                className={`pf-difficulty-filter-chip ${repertoireScope === 'studio' ? 'is-active' : ''}`}
                data-testid="workbench-scope-studio"
                aria-pressed={repertoireScope === 'studio'}
                onClick={() => setRepertoireScope('studio')}
              >
                기본 {s.exercises.length.toLocaleString('ko-KR')}
              </button>
              <button
                type="button"
                className={`pf-difficulty-filter-chip ${repertoireScope === 'all-2130' ? 'is-active' : ''}`}
                data-testid="workbench-scope-all-2130"
                aria-pressed={repertoireScope === 'all-2130'}
                onClick={() => setRepertoireScope('all-2130')}
              >
                전 동작 {unifiedExercisePool.length.toLocaleString('ko-KR')}
              </button>
              <button
                type="button"
                className={`pf-difficulty-filter-chip ${repertoireScope === 'care-gentle' ? 'is-active' : ''}`}
                data-testid="workbench-scope-care"
                aria-pressed={repertoireScope === 'care-gentle'}
                onClick={() => setRepertoireScope('care-gentle')}
              >
                관절·산전 배려
              </button>
            </div>
          )}
          <div className="flow-chips" aria-label="동작 부위와 구간">
            {CATEGORY_FILTERS.map((item) => (
              <button
                key={item.id}
                aria-label={item.id === 'favorites' ? '♥ 즐겨찾기' : undefined}
                aria-pressed={category === item.id}
                onClick={() => setCategory(item.id)}
              >
                {item.id === 'favorites' && (
                  <Heart size={14} strokeWidth={1.5} aria-hidden="true" />
                )}
                {item.label}
              </button>
            ))}
          </div>
          <div
            className="pf-difficulty-filter-row"
            role="group"
            aria-label="난이도 빠른 선택"
            data-testid="workbench-difficulty-filter-row"
          >
            {DIFFICULTY_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`pf-difficulty-filter-chip ${difficultyFilter === opt.id ? 'is-active' : ''}`}
                aria-pressed={difficultyFilter === opt.id}
                onClick={() => setDifficultyFilter(opt.id)}
              >
                {opt.labelKo}
              </button>
            ))}
          </div>
          <div className="flow-picker-controls">
            <label className="flow-checkbox">
              <input
                type="checkbox"
                checked={eligibleOnly}
                onChange={(e) => setEligibleOnly(e.target.checked)}
              />{' '}
              수업 조건에 맞는 동작만
            </label>
            <div className="flow-insertion-control">
              <label htmlFor="flow-insertion-position">추가 위치</label>
              <select
                id="flow-insertion-position"
                value={insertionValue}
                aria-describedby={!insertionResolution.success ? 'flow-insertion-error' : undefined}
                onChange={(event) => {
                  const selected = insertionOptions.find(
                    (option) => option.value === event.target.value,
                  );
                  if (selected)
                    setInsertion({ sequenceId: s.activeSequenceId, placement: selected.placement });
                }}
              >
                {!insertionOptions.some((option) => option.value === insertionValue) && (
                  <option value={insertionValue} disabled>
                    기준 항목 없음 · 위치를 다시 선택하세요
                  </option>
                )}
                {insertionOptions.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                    disabled={!resolveSequenceInsertion(s.activeSteps, option.placement).success}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {!insertionResolution.success && (
            <p id="flow-insertion-error" className="flow-insertion-error" role="alert">
              {insertionResolution.message}
            </p>
          )}
          {recentStep && (
            <div className="flow-added-receipt" aria-live="polite">
              <span>
                <Check size={15} strokeWidth={1.5} aria-hidden="true" /> {recentIndex + 1}번 ·{' '}
                {recentName} 추가됨
              </span>
              <button type="button" onClick={() => revealStep(recentStep.stepId)}>
                시퀀스에서 보기
              </button>
            </div>
          )}
          <div className="flow-picker-list">
            {results.length ? (
              results.map((exercise) => (
                <article
                  className={`flow-pick-card ${included.has(exercise.id) ? 'is-added' : ''}`}
                  key={exercise.id}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData('application/x-pilates-exercise', exercise.id);
                    event.dataTransfer.effectAllowed = 'copy';
                  }}
                >
                  <button
                    className="flow-pick-card__preview"
                    onClick={() => props.onOpenYouTubePreview(exercise)}
                    aria-label={`${exercise.nameKo} 자세와 자료 보기`}
                  >
                    <ExerciseMotionArtwork exercise={exercise} />
                  </button>
                  <div className="flow-pick-card__info">
                    <button
                      className="flow-name-button"
                      onClick={() => props.onOpenYouTubePreview(exercise)}
                    >
                      {exercise.nameKo}
                    </button>
                    <span className="pf-pick-card-meta-line">
                      <em
                        className={`pf-difficulty-badge is-${formatDifficultyMeta(exercise.level).tone}`}
                      >
                        {formatDifficultyMeta(exercise.level).fullLabel}
                      </em>
                      {' · '}
                      {exercise.defaultDurationMin}분
                      {exercise.isUnilateral ? ' · 양쪽' : ''}
                      {exercise.springs && !exercise.springs.includes('기구별 설정')
                        ? ` · ${exercise.springs === 'Bodyweight' ? '맨몸' : exercise.springs}`
                        : ''}
                    </span>
                    {!eligible(exercise) && <small>기구·소도구·난이도 조건 확인</small>}
                  </div>
                  <div className="flow-pick-card__actions">
                    <button
                      type="button"
                      className={`flow-fav-button ${exercise.favoriteTag !== 'none' ? 'is-favorited' : ''}`}
                      aria-label={`${exercise.nameKo} 즐겨찾기 ${exercise.favoriteTag !== 'none' ? '해제' : '등록'}`}
                      aria-pressed={exercise.favoriteTag !== 'none'}
                      onClick={() =>
                        s.setExerciseFavoriteTag(
                          exercise.id,
                          exercise.favoriteTag !== 'none' ? 'none' : 'signature',
                        )
                      }
                    >
                      <Heart
                        size={15}
                        strokeWidth={1.5}
                        fill={exercise.favoriteTag !== 'none' ? 'currentColor' : 'none'}
                      />
                    </button>
                    <button
                      className="flow-add-button"
                      aria-label={`${exercise.nameKo} ${included.has(exercise.id) ? '추가됨' : '추가'}`}
                      disabled={included.has(exercise.id) || !insertionResolution.success}
                      aria-describedby={
                        !insertionResolution.success ? 'flow-insertion-error' : undefined
                      }
                      onClick={() => addExercise(exercise)}
                    >
                      {included.has(exercise.id) ? (
                        <Check size={17} strokeWidth={1.5} />
                      ) : (
                        <Plus size={17} strokeWidth={1.5} />
                      )}
                    </button>
                    {included.has(exercise.id) && (
                      <button
                        type="button"
                        className="flow-add-again-button"
                        aria-label={`${exercise.nameKo} 한 번 더 추가`}
                        disabled={!insertionResolution.success}
                        onClick={() => addExercise(exercise, undefined, true)}
                      >
                        +1
                      </button>
                    )}
                  </div>
                </article>
              ))
            ) : (
              <div className="flow-no-results">
                <Search size={24} strokeWidth={1.5} />
                <strong>조건에 맞는 동작이 없어요</strong>
                <p>
                  {eligibleOnly
                    ? "현재 '내 보유 장비만 보기' 조건이 켜져 있어 표시할 동작이 없어요."
                    : '검색어를 줄이거나 수업 조건을 확인해 주세요'}
                </p>
                <button
                  type="button"
                  className="flow-button flow-button--primary"
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                    setDifficultyFilter('all');
                    setEligibleOnly(false);
                  }}
                >
                  검색 범위 넓히기
                </button>
                <button
                  type="button"
                  className="flow-text-button"
                  onClick={() => setConditionsOpen(true)}
                >
                  기구·소도구 조건 보기
                </button>
              </div>
            )}
          </div>
        </aside>

        <div className="flow-plan-column">
          <div className="flow-plan" aria-label="내 수업 시퀀스">
            <div className="flow-panel-heading">
              <div>
                <h2 ref={planHeadingRef} tabIndex={-1}>
                  내 수업 순서
                </h2>
                <span className="flow-count">동작 {exerciseCount}개</span>
              </div>
              <button
                className="flow-icon-button"
                disabled={!s.undoStack.length}
                onClick={() => {
                  s.undoSequence();
                  setNotice('마지막 편집을 되돌렸습니다.');
                }}
                aria-label="마지막 편집 되돌리기"
              >
                <Undo2 size={17} strokeWidth={1.5} />
              </button>
            </div>
            <div className="flow-time-overview" data-empty={s.activeSteps.length === 0}>
              <div>
                <strong className="pf-hero-duration">
                  <CountUp value={total} format={minutesTweened} />
                </strong>
                <span> / 목표 {s.activeTargetMinutes}분</span>
                <span className="pf-studio-spring-meter" aria-hidden="true">
                  <StudioSpringHorizon ratio={target ? total / target : 0} />
                </span>
                <button
                  className="flow-text-button"
                  disabled={!exerciseCount}
                  onClick={() => {
                    try {
                      setFitPreview({
                        steps: s.activeSteps,
                        target: s.activeTargetMinutes,
                        fitted: fitSequenceDuration(s.activeSteps, s.activeTargetMinutes),
                      });
                    } catch (error) {
                      const lockedAndRestSec = s.activeSteps
                        .filter((step) => step.locked || isRestStep(step))
                        .reduce((sum, step) => sum + getStepTiming(step).totalSec, 0);
                      const adjustable = s.activeSteps.filter(
                        (step) => !step.locked && !isRestStep(step),
                      );
                      const minFloorSec = adjustable.reduce(
                        (sum, step) =>
                          sum +
                          Math.ceil(
                            Math.max(60, (step.explanationSec ?? 0) + (step.transitionSec ?? 0) + 30),
                          ),
                        0,
                      );
                      const maxCapSec = adjustable.length * 20 * 60;
                      const message =
                        error instanceof Error ? error.message : '시간을 맞출 수 없습니다.';
                      setFitImpossibleInfo({
                        targetMin: s.activeTargetMinutes,
                        lockedAndRestSec,
                        adjustableCount: adjustable.length,
                        minPossibleSec: lockedAndRestSec + minFloorSec,
                        maxPossibleSec: lockedAndRestSec + maxCapSec,
                        reasonMessage: message,
                      });
                      setNotice(message);
                    }
                  }}
                >
                  시간 맞추기
                </button>
                {s.activeSteps.length > 0 && difference > 0 && gapFill.candidates.length > 0 && (
                  <button
                    type="button"
                    className="flow-text-button"
                    data-testid="smart-gap-fill-toggle"
                    aria-expanded={gapFillOpen}
                    onClick={() => setGapFillOpen((v) => !v)}
                  >
                    <Sparkles size={14} strokeWidth={1.5} aria-hidden="true" /> 빈 시간 채우기 추천
                  </button>
                )}
                {transitionOptimization.savedTransitionCount > 0 && (
                  <button
                    type="button"
                    className="flow-text-button"
                    data-testid="flow-open-transition-diff-btn"
                    onClick={() => setTransitionDiffPlan(transitionOptimization)}
                  >
                    <ArrowDownUp size={14} strokeWidth={1.5} aria-hidden="true" /> 전환{' '}
                    {transitionOptimization.savedTransitionCount}회 줄이기 미리보기
                  </button>
                )}
                {exerciseCount > 0 && (
                  <>
                    <button
                      type="button"
                      className="flow-text-button"
                      data-testid="flow-open-quick-rehearsal-btn"
                      onClick={() => setQuickRehearsalOpen(true)}
                    >
                      수업 미리 연습하기
                    </button>
                    <button
                      type="button"
                      className="flow-text-button"
                      data-testid="flow-open-3d-glb-rehearsal-btn"
                      aria-pressed={glbRehearsalOpen}
                      onClick={() => setGlbRehearsalOpen((v) => !v)}
                    >
                      {glbRehearsalOpen ? '3D 기구 리허설 닫기' : '3D 기구 연속 리허설'}
                    </button>
                  </>
                )}
              </div>
              <div
                className="flow-time-bar"
                role="img"
                aria-label={`현재 ${minutes(total)}, 목표 ${s.activeTargetMinutes}분`}
              >
                {SECTIONS.map((section) => (
                  <span
                    key={section.id}
                    data-section={section.id}
                    style={{
                      width: `${target ? Math.min(100, (sectionTotals[section.id] / Math.max(total, target)) * 100) : 0}%`,
                    }}
                  />
                ))}
              </div>
              {total > 0 && <div className="flow-section-legend">
                {SECTIONS.map((section) => (
                  <span key={section.id} data-section={section.id}>
                    <i />
                    {section.label} <b>{minutes(sectionTotals[section.id])}</b>
                  </span>
                ))}
              </div>}
              {total > 0 && (
                <p className="flow-time-budget-formula" data-testid="flow-time-budget-formula">
                  구성 합계: 수행 {minutes(simulation.totals.movementSec)} (양쪽 포함) · 설명·전환{' '}
                  {minutes(simulation.totals.teachingSec + simulation.totals.transitionSec)}
                  {simulation.totals.restSec > 0
                    ? ` · 휴식 ${minutes(simulation.totals.restSec)}`
                    : ''}
                </p>
              )}
              <p>
                {!total
                  ? '동작을 추가하면 수업 시간이 채워집니다'
                  : difference > 0
                    ? `목표까지 ${minutes(difference)} 남았어요`
                    : difference < 0
                      ? `목표보다 ${minutes(-difference)} 길어요 · 시간을 조정하거나 그대로 진행할 수 있어요`
                      : '목표 시간에 맞게 구성했어요'}
              </p>
            </div>
            {gapFillOpen &&
              s.activeSteps.length > 0 &&
              difference > 0 &&
              gapFill.candidates.length > 0 && (
                <div
                  className="pf-gap-fill-drawer"
                  data-testid="smart-gap-fill-drawer"
                  role="region"
                  aria-label="부족한 시간 채우기 추천 미리보기"
                  style={{
                    margin: '12px 0 16px',
                    padding: '16px 18px',
                    borderRadius: '16px',
                    border: '1.5px dashed #355441',
                    background: '#eef5f0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div
                    className="pf-gap-fill-drawer__head"
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <strong>
                      <Sparkles size={15} aria-hidden="true" /> 부족한{' '}
                      {formatSecondsToMMSS(difference)} 채우기 후보
                    </strong>
                    <span style={{ fontSize: '0.78rem', color: '#355441', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      {formatSecondsToMMSS(gapFill.addedSec)} 추가 ·{' '}
                      {gapFill.remainingSec
                        ? `목표까지 ${formatSecondsToMMSS(gapFill.remainingSec)} 남음`
                        : '목표 시간과 일치'}
                    </span>
                  </div>
                  {gapFillHarmony.harmonyBadgesKo.length > 0 && (
                    <div
                      data-testid="smart-gap-fill-harmony"
                      style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}
                    >
                      {gapFillHarmony.harmonyBadgesKo.map((badge) => (
                        <span
                          key={badge}
                          style={{
                            padding: '3px 8px',
                            borderRadius: '6px',
                            background: '#e3ebe5',
                            color: '#2e4a3a',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                            wordBreak: 'keep-all',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  )}
                  <div
                    className="pf-gap-fill-drawer__items"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '8px',
                    }}
                  >
                    {gapFill.candidates.map((candidate) => (
                      <div
                        key={candidate.id}
                        className="pf-gap-fill-card"
                        style={{
                          padding: '10px 12px',
                          borderRadius: '12px',
                          background: '#ffffff',
                          border: '1px solid #cdd9d0',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                        }}
                      >
                        <strong>{candidate.nameKo}</strong>
                        <span style={{ fontSize: '0.8rem', color: '#56685f' }}>
                          기본 {formatSecondsToMMSS(Math.round(candidate.defaultDurationMin * 60))} ·{' '}
                          {candidate.targetMuscles.slice(0, 2).join('·') || '체간 정렬'}
                        </span>
                        {candidate.springs && <SpringVisualPills springs={candidate.springs} />}
                      </div>
                    ))}
                  </div>
                  <div
                    className="pf-gap-fill-drawer__actions"
                    style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}
                  >
                    <button
                      type="button"
                      className="flow-button flow-button--primary"
                      data-testid="smart-gap-fill-apply"
                      onClick={applyGapFill}
                    >
                      수업표 끝에 추가하기
                    </button>
                    <button
                      type="button"
                      className="flow-button"
                      onClick={() => setGapFillOpen(false)}
                    >
                      닫기
                    </button>
                  </div>
                </div>
              )}
            <div
              className="flow-sequence-list"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => drop(e)}
            >
              {!s.activeSteps.length ? (
                <div className="flow-empty-plan">
                  <span className="flow-empty-icon">
                    <Plus size={24} strokeWidth={1.5} />
                  </span>
                  <h3>첫 동작부터 시작해 볼까요?</h3>
                  <button className="flow-button flow-button--primary" onClick={showLibrary}>
                    <Plus size={16} strokeWidth={1.5} /> 동작 고르기
                  </button>
                  {s.savedSequences.length > 0 && (
                    <div className="flow-recent-plans">
                      <span>최근 수업에서 이어가기</span>
                      {s.savedSequences.slice(0, 2).map((sequence) => (
                        <button
                          key={sequence.id}
                          onClick={() => {
                            const current = usePilatesStore.getState();
                            const result = current.openSavedSequenceCopy(sequence.id, current);
                            setNotice(result.message);
                          }}
                        >
                          <Copy size={15} strokeWidth={1.5} />
                          <strong>{sequence.title}</strong>
                          <small>{sequence.targetMinutes}분</small>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                s.activeSteps.map((step, index) => {
                  const exercise = byId.get(step.exerciseId);
                  const section = getSequenceStepClassSection(step, s.activeSteps);
                  const previousSection = index
                    ? getSequenceStepClassSection(s.activeSteps[index - 1], s.activeSteps)
                    : null;
                  const title = isRestStep(step)
                    ? '휴식'
                    : (exercise?.nameKo ?? '동작을 찾을 수 없음');
                  const resolvedSetup =
                    exercise && !isRestStep(step)
                      ? resolveStepSetup(step, exercise, s.reformerBrand)
                      : null;
                  const stepTransition = describeStepTransitionFromPrevious(
                    s.activeSteps,
                    index,
                    byId,
                    s.reformerBrand,
                  );
                  const sideLabels = getStepSideLabels(step, exercise);
                  const stepEquipmentNeeds =
                    exercise && !isRestStep(step) ? getExerciseEquipment(exercise) : null;
                  const activeEquipPool =
                    criteria.availableEquipment ??
                    (criteria.apparatus === 'mixed' ? s.ownedEquipment : [criteria.apparatus]);
                  const stepNeedsReplacement = Boolean(
                    exercise &&
                      !isRestStep(step) &&
                      stepEquipmentNeeds &&
                      ((criteria.apparatus !== 'mixed' &&
                        exercise.apparatus !== criteria.apparatus) ||
                        !stepEquipmentNeeds.requiredEquipment.every(
                          (id) => activeEquipPool.includes(id) && s.ownedEquipment.includes(id),
                        )),
                  );
                  return (
                    <Fragment key={step.stepId}>
                      {section !== previousSection && (
                        <div className="flow-section-heading" data-section={section}>
                          <i />
                          <h3>{SECTIONS.find((item) => item.id === section)?.label}</h3>
                          <span>{minutes(sectionTotals[section])}</span>
                          <button
                            type="button"
                            className="flow-section-copy-btn"
                            aria-label={`${SECTIONS.find((item) => item.id === section)?.label} 구간 독립 복제`}
                            onClick={() => {
                              const res = usePilatesStore.getState().duplicateSectionSteps(section);
                              setNotice(res.message);
                            }}
                          >
                            <Copy size={12} strokeWidth={1.5} aria-hidden="true" /> 구간 복제
                          </button>
                        </div>
                      )}
                      <article
                        className={`flow-sequence-row ${step.locked ? 'is-locked' : ''} ${recentStep?.stepId === step.stepId ? 'is-recently-added' : ''} ${touchDragStepId === step.stepId ? 'is-touch-dragging' : ''} ${touchDropStepId === step.stepId ? 'is-touch-drop-target' : ''}`}
                        data-testid="sequence-studio-row"
                        data-step-id={step.stepId}
                        draggable={!step.locked}
                        onTouchStart={(event) => {
                          const touch = event.touches[0];
                          if (!touch) return;
                          rowSwipeRef.current = {
                            stepId: step.stepId,
                            startX: touch.clientX,
                            startY: touch.clientY,
                          };
                        }}
                        onTouchEnd={(event) => {
                          const origin = rowSwipeRef.current;
                          rowSwipeRef.current = null;
                          if (!origin || origin.stepId !== step.stepId) return;
                          const touch = event.changedTouches[0];
                          if (!touch) return;
                          const dx = touch.clientX - origin.startX;
                          const dy = touch.clientY - origin.startY;
                          if (dx < -54 && Math.abs(dx) > Math.abs(dy) * 1.8) {
                            setQuickSheetStepId(step.stepId);
                          }
                        }}
                        onDragStart={(event) => {
                          dragStep.current = step.stepId;
                          event.dataTransfer.setData('application/x-pilates-step', step.stepId);
                          event.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          dragStep.current = null;
                        }}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => drop(e, step.stepId)}
                      >
                        <span
                          className="flow-drag-handle"
                          role="button"
                          aria-label={`${title} 길게 눌러 순서 바꾸기`}
                          aria-disabled={step.locked || undefined}
                          data-testid="sequence-long-press-handle"
                          onPointerDown={(event) => {
                            if (step.locked || event.pointerType === 'mouse') return;
                            const stepId = step.stepId;
                            const timer = window.setTimeout(() => {
                              if (longPressRef.current?.stepId !== stepId) return;
                              longPressRef.current.active = true;
                              setTouchDragStepId(stepId);
                              navigator.vibrate?.(15);
                            }, 350);
                            longPressRef.current = {
                              stepId,
                              startX: event.clientX,
                              startY: event.clientY,
                              timer,
                              active: false,
                            };
                            event.currentTarget.setPointerCapture?.(event.pointerId);
                          }}
                          onPointerMove={(event) => {
                            const press = longPressRef.current;
                            if (!press || press.stepId !== step.stepId) return;
                            if (!press.active) {
                              if (
                                Math.abs(event.clientX - press.startX) > 10 ||
                                Math.abs(event.clientY - press.startY) > 10
                              ) {
                                window.clearTimeout(press.timer);
                                longPressRef.current = null;
                              }
                              return;
                            }
                            event.preventDefault();
                            const target = document
                              .elementFromPoint(event.clientX, event.clientY)
                              ?.closest<HTMLElement>('[data-step-id]');
                            setTouchDropStepId(target?.dataset.stepId ?? null);
                          }}
                          onPointerUp={() => {
                            const press = longPressRef.current;
                            longPressRef.current = null;
                            if (!press) return;
                            window.clearTimeout(press.timer);
                            if (press.active && touchDropStepId && touchDropStepId !== step.stepId) {
                              const moved = usePilatesStore
                                .getState()
                                .reorderStep(step.stepId, touchDropStepId);
                              setNotice(
                                moved
                                  ? '동작 순서를 변경했습니다.'
                                  : '잠긴 동작의 위치는 바꿀 수 없습니다.',
                              );
                            }
                            setTouchDragStepId(null);
                            setTouchDropStepId(null);
                          }}
                          onPointerCancel={() => {
                            if (longPressRef.current) {
                              window.clearTimeout(longPressRef.current.timer);
                              longPressRef.current = null;
                            }
                            setTouchDragStepId(null);
                            setTouchDropStepId(null);
                          }}
                          onContextMenu={(event) => event.preventDefault()}
                        >
                          <GripVertical size={15} strokeWidth={1.5} />
                        </span>
                        <span className="flow-row-number">{index + 1}</span>
                        {exercise ? (
                          <button
                            className="flow-row-art"
                            aria-label={`${title} 자세와 자료 보기`}
                            onClick={() => props.onOpenYouTubePreview(exercise)}
                          >
                            <ExerciseMotionArtwork exercise={exercise} />
                          </button>
                        ) : (
                          <span className="flow-row-rest">
                            <Clock3 size={20} strokeWidth={1.5} />
                          </span>
                        )}
                        <div className="flow-row-content">
                          <button
                            id={`flow-step-${step.stepId}`}
                            className="flow-name-button"
                            disabled={step.locked}
                            onClick={() => setEditingId(step.stepId)}
                          >
                            {title}
                          </button>
                          <div className="flow-row-meta">
                            {exercise && (
                              <span
                                className={`pf-difficulty-badge is-${formatDifficultyMeta(exercise.level).tone}`}
                              >
                                {formatDifficultyMeta(exercise.level).fullLabel}
                              </span>
                            )}
                            {exercise && <span>{APPARATUS_LABELS[exercise.apparatus].short}</span>}
                            {resolvedSetup && (
                              <span
                                className={`flow-row-spring-pill ${
                                  resolvedSetup.springUnknown ? 'is-unknown' : ''
                                }`}
                                title={`스튜디오 스프링 기준 (${s.reformerBrand})`}
                              >
                                {resolvedSetup.springLabelKo}
                              </span>
                            )}
                            {step.boxOverride && resolvedSetup && (
                              <span>{resolvedSetup.boxLabelKo}</span>
                            )}
                            {step.footbarOverride && resolvedSetup && (
                              <span>{resolvedSetup.footbarLabelKo}</span>
                            )}
                            {step.headrestOverride && resolvedSetup && (
                              <span>{resolvedSetup.headrestLabelKo}</span>
                            )}
                            {step.propOverride && resolvedSetup && (
                              <span>{resolvedSetup.propsLabelKo}</span>
                            )}
                            {(step.sideMode || sideLabels.length > 1) && (
                              <span>
                                {step.sideMode === 'left-then-right'
                                  ? '왼쪽 → 오른쪽'
                                  : step.sideMode === 'right-then-left'
                                    ? '오른쪽 → 왼쪽'
                                    : step.sideMode === 'left'
                                      ? '왼쪽만'
                                      : step.sideMode === 'right'
                                        ? '오른쪽만'
                                        : step.sideMode === 'together'
                                          ? '양쪽 함께'
                                          : '양쪽 수행'}
                              </span>
                            )}
                            {step.repetitions && <span>{step.repetitions}회</span>}
                            <span className="pf-step-compact-duration">
                              {minutes(getStepTiming(step).totalSec)}
                            </span>
                            {step.locked && (
                              <span>
                                <LockKeyhole size={12} strokeWidth={1.5} /> 잠김
                              </span>
                            )}
                          </div>
                          {exercise && !isRestStep(step) && (
                            <div
                              className="flow-row-layers"
                              role="group"
                              aria-label={`${title} 난이도 레이어 선택`}
                            >
                              {LAYER_OPTIONS.map((opt) => {
                                const currentLayer = step.selectedLayer ?? 'standard';
                                const isActiveLayer = currentLayer === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    className={`flow-layer-pill ${isActiveLayer ? 'is-active' : ''}`}
                                    aria-pressed={isActiveLayer}
                                    disabled={step.locked}
                                    onClick={() => {
                                      s.setStepLayer(index, opt.id);
                                      setNotice(
                                        `${title} 레이어를 ‘${opt.label}’으로 변경했습니다.`,
                                      );
                                    }}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                          {exercise &&
                            step.selectedLayer &&
                            step.selectedLayer !== 'standard' &&
                            exercise.layers[step.selectedLayer] && (
                              <p className="flow-row-layer-cue">
                                <i className="flow-row-layer-dot" aria-hidden="true" />
                                {exercise.layers[step.selectedLayer]}
                              </p>
                            )}
                          {stepTransition && stepTransition.changes.length > 0 && (
                            <span
                              className="flow-setup-change"
                              data-testid="flow-step-transition-badge"
                            >
                              전환 · {stepTransition.changes.join(' · ')}
                            </span>
                          )}
                          {stepTransition?.unknownNoticeKo && (
                            <span
                              className="flow-setup-change is-unknown"
                              data-testid="flow-step-unknown-setup-badge"
                            >
                              {stepTransition.unknownNoticeKo}
                            </span>
                          )}
                          {stepNeedsReplacement && !step.locked && (
                            <div className="flow-row-incompatible-bar">
                              <small>현재 장소·기구 조건과 다름</small>
                              <button
                                type="button"
                                className="flow-text-button"
                                data-testid={`flow-replace-step-${step.stepId}`}
                                onClick={() => setReplacingStepIndex(index)}
                              >
                                <RefreshCw size={13} strokeWidth={1.5} aria-hidden="true" /> 대체 동작
                                고르기
                              </button>
                            </div>
                          )}
                          {step.instructorNote && (
                            <p className="flow-row-note">{step.instructorNote}</p>
                          )}
                        </div>
                        <div className="flow-row-time-group">
                          <button
                            type="button"
                            className="flow-time-nudge"
                            disabled={step.locked || step.durationMin <= 1}
                            aria-label={`${title} 30초 줄이기`}
                            onClick={() => s.adjustStepDuration(index, -0.5)}
                          >
                            -30초
                          </button>
                          <button
                            className="flow-row-time"
                            disabled={step.locked}
                            onClick={() => setEditingId(step.stepId)}
                            aria-label={`${title} 시간과 메모 편집`}
                          >
                            <Clock3 size={14} strokeWidth={1.5} />
                            {minutes(getStepTiming(step).totalSec)}
                          </button>
                          <button
                            type="button"
                            className="flow-time-nudge"
                            disabled={step.locked || step.durationMin >= 20}
                            aria-label={`${title} 30초 늘리기`}
                            onClick={() => s.adjustStepDuration(index, 0.5)}
                          >
                            +30초
                          </button>
                        </div>
                        <div className="flow-row-actions">
                          {exercise && !isRestStep(step) && (
                            <button
                              type="button"
                              className="flow-icon-button pf-row-remix-btn"
                              aria-label={`${title} 10초 변형 만들기`}
                              title="10초 변형 만들기"
                              onClick={() => setRemixTarget(exercise)}
                            >
                              <Shuffle size={15} strokeWidth={1.5} />
                            </button>
                          )}
                          <button
                            className="flow-icon-button"
                            aria-label={`${index + 1}번 ${title} 위로`}
                            disabled={
                              index === 0 || step.locked || s.activeSteps[index - 1]?.locked
                            }
                            onClick={() => {
                              s.moveStep(index, 'up');
                              setNotice(`${title}을 위로 이동했습니다.`);
                            }}
                          >
                            <ArrowUp size={16} strokeWidth={1.5} />
                          </button>
                          <button
                            className="flow-icon-button"
                            aria-label={`${index + 1}번 ${title} 아래로`}
                            disabled={
                              index === s.activeSteps.length - 1 ||
                              step.locked ||
                              s.activeSteps[index + 1]?.locked
                            }
                            onClick={() => {
                              s.moveStep(index, 'down');
                              setNotice(`${title}을 아래로 이동했습니다.`);
                            }}
                          >
                            <ArrowDown size={16} strokeWidth={1.5} />
                          </button>
                          <button
                            className="flow-icon-button"
                            aria-label={`${index + 1}번 ${title} 복제`}
                            onClick={() => {
                              const res = usePilatesStore
                                .getState()
                                .duplicateSequenceStep(step.stepId);
                              setNotice(res.message);
                              if (res.success && res.stepId) {
                                setRecentAddition({
                                  sequenceId: s.activeSequenceId,
                                  stepId: res.stepId,
                                });
                              }
                            }}
                          >
                            <Copy size={15} strokeWidth={1.5} />
                          </button>
                          <button
                            className="flow-icon-button"
                            aria-label={`${title} ${step.locked ? '잠금 해제' : '잠그기'}`}
                            onClick={() => s.toggleStepLock(index)}
                          >
                            {step.locked ? (
                              <UnlockKeyhole size={16} strokeWidth={1.5} />
                            ) : (
                              <LockKeyhole size={16} strokeWidth={1.5} />
                            )}
                          </button>
                          <button
                            className="flow-icon-button"
                            aria-label={`${index + 1}번 ${title} 삭제`}
                            disabled={step.locked}
                            onClick={() => {
                              const nextId =
                                s.activeSteps[index + 1]?.stepId ??
                                s.activeSteps[index - 1]?.stepId;
                              s.removeStep(index);
                              setNotice(`${title}을 삭제했습니다. 되돌리기로 복원할 수 있어요.`);
                              scheduleRaf(() => {
                                const titleButton = nextId
                                  ? document.getElementById(`flow-step-${nextId}`)
                                  : null;
                                const focusTarget = titleButton?.matches(':disabled')
                                  ? titleButton
                                      .closest('article')
                                      ?.querySelector<HTMLElement>('button:not(:disabled)')
                                  : titleButton;
                                (focusTarget ?? planHeadingRef.current)?.focus();
                              });
                            }}
                          >
                            <Trash2 size={16} strokeWidth={1.5} />
                          </button>
                        </div>
                        <button
                          type="button"
                          className="pf-step-more-trigger"
                          data-testid={`step-quick-actions-btn-${step.stepId}`}
                          aria-label={`${title} 빠른 편집 시트 열기`}
                          title="빠른 편집"
                          onClick={() => setQuickSheetStepId(step.stepId)}
                        >
                          <MoreHorizontal size={18} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </article>
                    </Fragment>
                  );
                })
              )}
            </div>
            {s.activeSteps.length > 0 && (
              <div className="flow-plan-additions">
                <button className="flow-button" onClick={showLibrary}>
                  <Plus size={16} strokeWidth={1.5} /> 동작 추가
                </button>
                <button
                  className="flow-text-button"
                  onClick={() => setNotice(s.addRestStep(1).message)}
                >
                  <Clock3 size={15} strokeWidth={1.5} /> 휴식 1분 추가
                </button>
                {studioTrackAdapters.renderSequenceAudioRehearsalTrigger?.({
                  title: s.activeTitle || '수업 시퀀스',
                  steps: s.activeSteps,
                  exercises: s.exercises,
                })}
              </div>
            )}
            <ZeroTransitionNextStrip
              lastExercise={lastExerciseInPlan}
              exercises={s.exercises}
              includedExerciseIds={included}
              targetApparatus={criteria.apparatus}
              onAddExercise={(exercise) => {
                addExercise(exercise, { kind: 'end' });
              }}
              onInsertCombo={insertGoldenCombo}
              onOpenRemix={(baseEx) => setRemixTarget(baseEx)}
            />
            {studioTrackAdapters.renderLessonModeSlot?.({
              steps: s.activeSteps,
              exercises: s.exercises,
            })}
            {s.activeSteps.length > 0 && spinalBalanceSummary.totalExerciseCount > 0 && (
              <section
                className="pf-class-balance-mini-strip"
                data-testid="workbench-spinal-balance-strip"
                aria-label="수업 척추 움직임 및 양측 대칭 요약"
              >
                <div className="pf-class-balance-mini-strip__pills">
                  <strong style={{ fontSize: '0.78rem', color: '#1f4435' }}>
                    척추 4면 {spinalBalanceSummary.coveredPlanesCount}/4
                  </strong>
                  {(
                    [
                      ['flexion', '굴곡'],
                      ['extension', '신전'],
                      ['lateral', '측굴'],
                      ['rotation', '회전'],
                    ] as const
                  ).map(([plane, labelKo]) => {
                    const count = spinalBalanceSummary.planeCounts[plane];
                    return (
                      <span
                        key={plane}
                        className={`pf-plane-chip ${count > 0 ? 'is-covered' : ''}`}
                      >
                        {labelKo} {count}
                      </span>
                    );
                  })}
                  <span className="pf-plane-chip">
                    양측 수행 {spinalBalanceSummary.unilateralStepCount}개
                  </span>
                  <span className="pf-plane-chip">
                    스프링 변경 {spinalBalanceSummary.springChangeCount}회
                  </span>
                </div>
                {spinalBalanceSummary.missingPlaneHintKo && (
                  <small style={{ color: '#55685e', fontWeight: 600 }}>
                    {spinalBalanceSummary.missingPlaneHintKo}
                  </small>
                )}
              </section>
            )}
            {s.activeSteps.length > 0 && (
              <section
                className="pf-spring-ribbon-board"
                data-testid="spring-timeline-ribbon"
                role="region"
                aria-label="타임라인 및 스프링 흐름 보드"
                style={{
                  margin: '10px 0 12px',
                  padding: '14px 16px',
                  borderRadius: '16px',
                  background: '#fcfbf8',
                  border: '1px solid rgba(31, 27, 22, 0.08)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px',
                    marginBottom: '4px',
                  }}
                >
                  <span className="pf-step-kicker-badge">스프링 흐름 · 시간 비율</span>
                  <small style={{ fontSize: '0.78rem', color: '#56685f' }}>
                    카드를 누르면 해당 순서로 이동합니다
                  </small>
                </div>
                <p style={{ margin: '0 0 8px', fontSize: '0.82rem', color: '#56685f' }}>
                  가로 블록 너비는 소요 시간에 비례합니다. 색상은 입력된 스프링 표기를 구분하며,
                  장력의 강약을 뜻하지 않습니다.
                </p>
                <div
                  className="pf-spring-ribbon-track"
                  style={{
                    display: 'flex',
                    gap: '8px',
                    overflowX: 'auto',
                    overscrollBehavior: 'contain',
                    padding: '6px 0 4px',
                  }}
                >
                  {s.activeSteps.map((step, index) => {
                    const exercise = !isRestStep(step) ? byId.get(step.exerciseId) : undefined;
                    const rawSpring = step.customSpringOverride || exercise?.springs || '';
                    const tone = isRestStep(step) ? 'is-sage' : springToneClass(rawSpring);
                    const toneStyle = SPRING_TONE_STYLES[tone];
                    const durationSec = getStepTiming(step).totalSec;
                    const blockStyle: CSSProperties = {
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '6px',
                      minHeight: '76px',
                      padding: '8px 12px',
                      borderRadius: '12px',
                      border: '1px solid',
                      borderColor: toneStyle.borderColor,
                      background: toneStyle.background,
                      textAlign: 'left',
                      flexShrink: 0,
                      color: '#1d201c',
                      width: `${Math.max(128, Math.round((durationSec / 60) * 24))}px`,
                    };
                    const inner = (
                      <>
                        <small style={{ fontSize: '0.8125rem', opacity: 0.8 }}>
                          {String(index + 1).padStart(2, '0')} · {minutes(durationSec)}
                        </small>
                        <strong style={{ fontSize: '0.86rem', lineHeight: 1.3 }}>
                          {isRestStep(step) ? '중간 휴식' : (exercise?.nameKo ?? '동작')}
                        </strong>
                        {!isRestStep(step) && rawSpring && (
                          <>
                            <SpringVisualPills springs={rawSpring} />
                            <span style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>
                              {rawSpring}
                            </span>
                          </>
                        )}
                      </>
                    );
                    return isRestStep(step) ? (
                      <span
                        key={step.stepId}
                        className={`pf-spring-ribbon-block ${tone}`}
                        style={{ ...blockStyle, cursor: 'default' }}
                      >
                        {inner}
                      </span>
                    ) : (
                      <button
                        key={step.stepId}
                        type="button"
                        className={`pf-spring-ribbon-block ${tone}`}
                        style={{ ...blockStyle, cursor: 'pointer' }}
                        onClick={() => revealStep(step.stepId)}
                        aria-label={`${index + 1}번 ${exercise?.nameKo ?? '동작'} 위치로 이동`}
                      >
                        {inner}
                      </button>
                    );
                  })}
                </div>
                <details
                  style={{
                    marginTop: '10px',
                    borderTop: '1px solid rgba(31, 27, 22, 0.08)',
                    paddingTop: '8px',
                  }}
                >
                  <summary
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      minHeight: '44px',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: 500,
                      color: '#4c6155',
                    }}
                  >
                    스프링 표기 범례 보기 (실제 장력은 수업 전 기구에서 확인)
                  </summary>
                  <ul
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px 14px',
                      listStyle: 'none',
                      margin: '8px 0 0',
                      padding: 0,
                    }}
                  >
                    {SPRING_COLOR_LEGEND.map((item) => (
                      <li
                        key={item.label}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '0.8rem',
                        }}
                      >
                        <i
                          aria-hidden="true"
                          style={{
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            background: item.swatch,
                            border: '1px solid rgba(0,0,0,0.15)',
                            display: 'inline-block',
                          }}
                        />
                        {item.label}
                      </li>
                    ))}
                  </ul>
                  <p style={{ margin: '6px 0 0', fontSize: '0.78rem', color: '#56685f' }}>
                    제조사·모델이 확인되지 않은 표기에서 장력을 추정하지 않습니다. 실제 장력과
                    세팅은 수업 전 현장 기구에서 확인해 주세요.
                  </p>
                </details>
              </section>
            )}
            <div className="flow-plan-footer">
              <span>
                <i />
                {s.persistenceError
                  ? '지금은 이 화면에만 남아 있어요. 닫기 전에 백업해 주세요.'
                  : '작성 중인 수업은 이 브라우저에 보관돼요.'}
              </span>
              {s.persistenceError ? (
                <div className="flow-footer-recovery-actions">
                  <button
                    type="button"
                    className="flow-text-button"
                    data-testid="flow-retry-save-btn"
                    onClick={() => {
                      void save();
                    }}
                  >
                    <RefreshCw size={13} strokeWidth={1.5} aria-hidden="true" /> 다시 저장 시도
                  </button>
                  <button
                    type="button"
                    className="flow-text-button"
                    data-testid="flow-footer-backup-btn"
                    onClick={() => {
                      const ok = downloadEmergencyBackupJson();
                      setNotice(
                        ok
                          ? '메모리 작업본을 포함한 JSON 백업 파일을 내려받았습니다. 저장 공간 확보 후 저장을 다시 눌러 주세요.'
                          : '백업 파일을 만들지 못했습니다. 브라우저 다운로드 권한을 확인해 주세요.',
                      );
                    }}
                  >
                    JSON 백업 내보내기
                  </button>
                </div>
              ) : s.activeSteps.length > 1 ? (
                <span>···를 눌러 순서·시간 편집</span>
              ) : null}
            </div>
          </div>

          {startBlockers.length > 0 && (
            <div
              ref={mobilePreflightRef}
              id={`${startBlockersId}-mobile-panel`}
              className="flow-mobile-preflight"
              role="region"
              aria-label="모바일 시작 전 확인"
              tabIndex={-1}
            >
              <h3>수업 시작 전 확인</h3>
              {renderStartBlockers(`${startBlockersId}-mobile`, '모바일 점검 목록')}
            </div>
          )}
          <div className="flow-actionbar">
            <div className="flow-actionbar__summary">
              <div className="flow-actionbar__time">
                <strong>{exerciseCount}개 동작 · {minutesTweened(total)}</strong>
                {target > 0 && (
                  <span className="flow-actionbar__time-goal">
                    목표 {minutesTweened(target)} · {timeRelation}
                  </span>
                )}
              </div>
              {renderTimeMeter('수업 목표 시간 대비 현재 구성')}
              {renderStartBlockers(startBlockersId, '수업 시작 전 확인')}
              {(startBlockers.length === 0 || showSaveWarning) && (
                <small
                  data-testid="flow-actionbar-save-hint"
                  data-save-status={saveStatus}
                  className={
                    saveStatus === 'save-failed' || saveStatus === 'cross-tab-conflict'
                      ? 'is-persistence-warning'
                      : saveStatus === 'dirty'
                        ? 'is-dirty-hint'
                        : undefined
                  }
                >
                  {saveStatus === 'save-failed'
                    ? '기기 저장 미완료 · 메모리 작업본 유지 중 (JSON 백업 후 여유 공간을 확보해 다시 저장하세요)'
                    : saveStatus === 'cross-tab-conflict'
                      ? '다른 탭 변경 감지 · 자동 덮어쓰기 중단됨 (위 배너에서 최신 저장본 불러오기 또는 JSON 백업 선택)'
                      : saveStatus === 'saving'
                        ? '이 브라우저에 저장하는 중…'
                        : saveStatus === 'saved-local'
                          ? s.saveFeedback || '이 브라우저에 수업을 저장했습니다.'
                          : saveStatus === 'dirty'
                            ? '저장 후 수정됨 (미저장 초안) · 저장을 눌러 이 브라우저에 반영하세요'
                            : exerciseCount === 0
                              ? '첫 동작을 담으면 수업을 저장할 수 있어요.'
                              : '수업을 저장하거나 바로 시작할 수 있어요.'}
                </small>
              )}
            </div>
            <button
              className="flow-button"
              disabled={!exerciseCount || isSaving}
              onClick={() => {
                void save();
              }}
            >
              <Bookmark size={16} strokeWidth={1.5} /> {isSaving ? '저장 중…' : '저장'}
            </button>
            <button
              className="flow-button flow-button--primary"
              disabled={!simulation.gate.canRehearse}
              aria-describedby={startBlockerDescription || undefined}
              onClick={start}
            >
              <Play size={16} strokeWidth={1.5} fill="currentColor" /> 수업 시작
            </button>
          </div>

          <div className="flow-studio-status" role="status" aria-live="polite">
            {s.persistenceError &&
            (notice.includes('저장한 수업에 보관했습니다') || notice.includes('저장했습니다'))
              ? s.persistenceError
              : notice || s.persistenceError || ''}
          </div>
        </div>
      </div>

      <section className="pf-workbench-secondary-tools" aria-label="수업 분석과 맞춤 도구">
        <p className="pf-workbench-secondary-heading">수업 분석 · 맞춤 도구</p>
      <AiQuickSequenceBar
        compact
        onApplied={(composed) => {
          const current = usePilatesStore.getState();
          const preUndoSnapshot = createSequenceSnapshot(current);
          const nextAvailableEquipment = EQUIPMENT_OPTIONS.filter(
            (opt) =>
              current.ownedEquipment.includes(opt.id) &&
              (composed.intent.apparatus === 'mixed' ||
                opt.apparatusFamily === composed.intent.apparatus),
          ).map((opt) => opt.id);
          if (nextAvailableEquipment.length === 0) {
            setEligibleOnly(false);
          }
          const baseCriteria = getActiveSequencePlanningCriteria(current);
          const nextCriteria: AutoGenerateCriteria = {
            ...baseCriteria,
            apparatus: composed.intent.apparatus,
            availableEquipment:
              nextAvailableEquipment.length > 0
                ? nextAvailableEquipment
                : EQUIPMENT_OPTIONS.filter(
                    (opt) =>
                      composed.intent.apparatus === 'mixed' ||
                      opt.apparatusFamily === composed.intent.apparatus,
                  ).map((opt) => opt.id),
            level: composed.intent.level,
            targetMinutes: composed.intent.targetMinutes,
            focusPreset: composed.intent.focusPreset,
          };
          usePilatesStore.setState({
            undoStack: [...current.undoStack.slice(-19), preUndoSnapshot],
            redoStack: [],
            activeTitle: composed.title,
            activeSubtitle: composed.subtitle,
            activeApparatus: composed.intent.apparatus,
            activeLevel: composed.intent.level,
            activeTargetMinutes: composed.intent.targetMinutes,
            activeSteps: composed.steps,
            lastCriteria: nextCriteria,
            draftCriteria: nextCriteria,
            generationError: null,
            saveFeedback: null,
          });
          setMobilePane('plan');
          setNotice(composed.summaryKo);
        }}
        onError={(msg) => setNotice(msg)}
      />

      <details
        className="pf-detail-progressive-drawer"
        data-testid="workbench-strategy-intel-drawer"
        open={strategyDrawerOpen || undefined}
        onToggle={(event) => setStrategyDrawerOpen(event.currentTarget.open)}
      >
        <summary>
          <span>
            수업 균형 점검 · 큐시트 리믹스
          </span>
          <ChevronDown size={15} strokeWidth={1.5} aria-hidden="true" />
        </summary>
        {strategyDrawerOpen && (
          <Suspense fallback={<p role="status">수업 흐름 분석을 준비하는 중…</p>}>
            <LazyStrategyAnalyticsPanel />
          </Suspense>
        )}
      </details>

      <details
        className="pf-detail-progressive-drawer"
        data-testid="workbench-startup-suite-drawer"
        open={startupSuiteDrawerOpen || undefined}
        onToggle={(event) => setStartupSuiteDrawerOpen(event.currentTarget.open)}
      >
        <summary>
          <span>
            추천 · 스프링 전환 · 호흡
          </span>
          <ChevronDown size={15} strokeWidth={1.5} aria-hidden="true" />
        </summary>
        {startupSuiteDrawerOpen && (
          <Suspense fallback={<p role="status">여는 중…</p>}>
            <LazyStartupEcosystemMegaHub
              compactInline
              exercises={s.exercises}
              currentSequenceSteps={s.activeSteps}
              onSelectExercisePreview={(ex) => props.onOpenYouTubePreview(ex)}
              onApplyComposedExercises={(picked, summaryTitle) => {
                ensureWorldExercisesInStore(picked);
                const current = usePilatesStore.getState();
                const nextSteps: SequenceStep[] = picked.map((ex, idx) => ({
                  stepId: `composed-${Date.now()}-${idx}`,
                  order: idx + 1,
                  exerciseId: ex.id,
                  blockCategory: ex.blockCategory,
                  durationMin: ex.defaultDurationMin || 5,
                  selectedLayer: 'standard',
                }));
                usePilatesStore.setState({
                  undoStack: [...current.undoStack.slice(-19), createSequenceSnapshot(current)],
                  redoStack: [],
                  activeTitle: summaryTitle,
                  activeSteps: nextSteps,
                });
                setMobilePane('plan');
                setNotice(`‘${summaryTitle}’ (${picked.length}개 동작)를 수업 순서에 담았습니다.`);
              }}
              onApplyMinimizedSpringSteps={(reordered) => {
                const current = usePilatesStore.getState();
                usePilatesStore.setState({
                  undoStack: [...current.undoStack.slice(-19), createSequenceSnapshot(current)],
                  redoStack: [],
                  activeSteps: reordered,
                });
                setMobilePane('plan');
                setNotice('첫 준비와 마지막 마무리를 보존하고 스프링 교체 횟수를 줄였습니다.');
              }}
            />
          </Suspense>
        )}
      </details>

      {activeRustGridReport && (
        <section
          className="pf-atelier-card"
          data-testid="workbench-rust-grid-quality-bar"
          data-grid-mode={activeRustGridReport.mode}
          data-grid-cache-hit={activeRustGridReport.cacheHit ? 'true' : 'false'}
          aria-label="Rust 16샤드 그리드 실시간 시퀀스 품질 및 전환 최소화"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px 14px',
            padding: '10px 14px',
            marginBottom: '10px',
            borderRadius: '12px',
            background: '#FAF8F3',
            border: '1px solid rgba(30, 70, 54, 0.2)',
            fontVariantNumeric: 'tabular-nums',
            wordBreak: 'keep-all',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <span
              data-testid="workbench-rust-grid-total-score"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 10px',
                borderRadius: '8px',
                background: '#1E4636',
                color: '#F8F6F0',
                fontSize: '0.8125rem',
                fontWeight: 600,
              }}
            >
              <Sparkles size={13} strokeWidth={1.7} aria-hidden="true" />
              <span>시퀀스 품질 {activeRustGridReport.ultraQualityScore.toFixed(1)}점</span>
            </span>
            <span
              data-testid="workbench-rust-grid-plane-score"
              style={{
                padding: '4px 9px',
                borderRadius: '8px',
                background: '#EEF3ED',
                color: '#1E4636',
                fontSize: '0.8125rem',
                fontWeight: 600,
              }}
            >
              다평면 균형 {activeRustGridReport.spinalPlaneBalanceScore.toFixed(1)} ({spinalBalanceSummary.coveredPlanesCount}/4면)
            </span>
            <span
              data-testid="workbench-rust-grid-harmonic-score"
              style={{
                padding: '4px 9px',
                borderRadius: '8px',
                background: '#F4EFE4',
                color: '#5B4631',
                fontSize: '0.8125rem',
                fontWeight: 600,
              }}
            >
              스프링 하모닉 매끄러움 {activeRustGridReport.springHarmonicSmoothnessScore.toFixed(1)}
            </span>
            <span
              data-testid="workbench-rust-grid-chain-pill"
              data-chain-imbalance={spinalBalanceSummary.chainImbalanceKind}
              style={{
                padding: '4px 9px',
                borderRadius: '8px',
                background:
                  spinalBalanceSummary.chainImbalanceKind === 'balanced' ? '#EEF3ED' : '#FDF7F4',
                color:
                  spinalBalanceSummary.chainImbalanceKind === 'balanced' ? '#1E4636' : '#9C4A32',
                fontSize: '0.8125rem',
                fontWeight: 600,
              }}
            >
              전·후면 {spinalBalanceSummary.anteriorChainCount}:{spinalBalanceSummary.posteriorChainCount} · 편측{' '}
              {spinalBalanceSummary.unilateralStepCount}
            </span>
            <span
              data-testid="workbench-rust-grid-cache-pill"
              style={{
                padding: '3px 8px',
                borderRadius: '7px',
                background: '#FFFFFF',
                border: '1px solid rgba(28, 27, 24, 0.1)',
                color: '#585248',
                fontSize: '0.75rem',
                fontWeight: 500,
              }}
            >
              {activeRustGridReport.mode === 'rust-native-server'
                ? '고속 서버 분석'
                : '실시간 흐름 분석'}
              <span className="sr-only"> (16샤드)</span> ·{' '}
              {activeRustGridReport.cacheHit ? '즉시 반영' : '새로 계산됨'}
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            {chainBalanceRecommendation && (
              <button
                type="button"
                className="pf-atelier-btn-secondary"
                data-testid="workbench-rust-grid-fill-chain-btn"
                data-imbalance-kind={chainBalanceRecommendation.imbalanceKind}
                data-recommended-exercise-id={chainBalanceRecommendation.exercise.id}
                data-insert-index={String(chainBalanceRecommendation.insertIndex)}
                data-spring-delta={String(
                  chainBalanceRecommendation.afterSpringChanges -
                    chainBalanceRecommendation.beforeSpringChanges,
                )}
                style={{
                  minHeight: '36px',
                  padding: '5px 11px',
                  fontSize: '0.8125rem',
                  borderColor: 'rgba(30, 70, 54, 0.34)',
                  background: '#EEF3ED',
                  color: '#1E4636',
                  fontWeight: 600,
                }}
                onClick={() => {
                  ensureWorldExercisesInStore([chainBalanceRecommendation.exercise]);
                  const current = usePilatesStore.getState();
                  usePilatesStore.setState({
                    undoStack: [...current.undoStack.slice(-19), createSequenceSnapshot(current)],
                    redoStack: [],
                    activeSteps: chainBalanceRecommendation.afterSteps,
                    generationError: null,
                    saveFeedback: null,
                  });
                  setRecentAddition({
                    sequenceId: current.activeSequenceId,
                    stepId: chainBalanceRecommendation.insertedStepId,
                  });
                  setMobilePane('plan');
                  const savedDelta =
                    chainBalanceRecommendation.beforeSpringChanges -
                    chainBalanceRecommendation.afterSpringChanges;
                  setNotice(
                    `${chainBalanceRecommendation.focusLabelKo} 균형을 보완하는 ‘${chainBalanceRecommendation.exercise.nameKo}’(${chainBalanceRecommendation.matchedSpringLabelKo}) 동작을 ${chainBalanceRecommendation.insertIndex + 1}번 순서에 삽입했습니다 (${savedDelta > 0 ? `스프링 전환 ${savedDelta}회 감소` : '스프링 전환 +0회 유지'} · 되돌리기 가능).`,
                  );
                }}
              >
                <Plus size={13} strokeWidth={1.8} aria-hidden="true" />
                <span>
                  {chainBalanceRecommendation.focusLabelKo} 1탭 보완 ·{' '}
                  {chainBalanceRecommendation.exercise.nameKo} (
                  {chainBalanceRecommendation.matchedSpringLabelKo} · 전환 +0)
                </span>
              </button>
            )}
            {missingPlaneRecommendation && (
              <button
                type="button"
                className="pf-atelier-btn-secondary"
                data-testid="workbench-rust-grid-fill-plane-btn"
                data-missing-planes={missingPlaneRecommendation.missingPlanes.join(',')}
                data-covered-planes={missingPlaneRecommendation.coveredMissingPlanes.join(',')}
                data-recommended-exercise-id={missingPlaneRecommendation.exercise.id}
                data-insert-index={String(missingPlaneRecommendation.insertIndex)}
                data-spring-delta={String(
                  missingPlaneRecommendation.afterSpringChanges -
                    missingPlaneRecommendation.beforeSpringChanges,
                )}
                style={{
                  minHeight: '36px',
                  padding: '5px 11px',
                  fontSize: '0.8125rem',
                  borderColor: 'rgba(156, 74, 50, 0.36)',
                  background: '#FDF7F4',
                  color: '#9C4A32',
                  fontWeight: 600,
                }}
                onClick={() => {
                  ensureWorldExercisesInStore([missingPlaneRecommendation.exercise]);
                  const current = usePilatesStore.getState();
                  usePilatesStore.setState({
                    undoStack: [...current.undoStack.slice(-19), createSequenceSnapshot(current)],
                    redoStack: [],
                    activeSteps: missingPlaneRecommendation.afterSteps,
                    generationError: null,
                    saveFeedback: null,
                  });
                  setRecentAddition({
                    sequenceId: current.activeSequenceId,
                    stepId: missingPlaneRecommendation.insertedStepId,
                  });
                  setMobilePane('plan');
                  const savedDelta =
                    missingPlaneRecommendation.beforeSpringChanges -
                    missingPlaneRecommendation.afterSpringChanges;
                  setNotice(
                    `누락된 척추 ${missingPlaneRecommendation.coveredMissingPlanesLabelKo} 평면을 보완하는 ‘${missingPlaneRecommendation.exercise.nameKo}’(${missingPlaneRecommendation.matchedSpringLabelKo}) 동작을 ${missingPlaneRecommendation.insertIndex + 1}번 순서에 삽입했습니다 (${savedDelta > 0 ? `스프링 전환 ${savedDelta}회 감소` : '스프링 전환 +0회 유지'} · 되돌리기 가능).`,
                  );
                }}
              >
                <Plus size={13} strokeWidth={1.8} aria-hidden="true" />
                <span>
                  {missingPlaneRecommendation.coveredMissingPlanesLabelKo} 1탭 보완 ·{' '}
                  {missingPlaneRecommendation.exercise.nameKo} (
                  {missingPlaneRecommendation.matchedSpringLabelKo} · 전환 +0)
                </span>
              </button>
            )}
            {transitionOptimization.savedTransitionCount > 0 ? (
              <button
                type="button"
                className="pf-atelier-btn-primary"
                data-testid="workbench-rust-grid-optimize-btn"
                style={{ minHeight: '36px', padding: '5px 12px', fontSize: '0.8125rem' }}
                onClick={() => {
                  const current = usePilatesStore.getState();
                  usePilatesStore.setState({
                    undoStack: [...current.undoStack.slice(-19), createSequenceSnapshot(current)],
                    redoStack: [],
                    activeSteps: transitionOptimization.afterSteps,
                    generationError: null,
                    saveFeedback: null,
                  });
                  setMobilePane('plan');
                  setNotice(
                    `준비·마무리와 잠금·휴식을 보존하고 스프링 전환을 ${transitionOptimization.savedTransitionCount}회 줄였습니다. 되돌리기로 복원할 수 있어요.`,
                  );
                }}
              >
                <ArrowDownUp size={13} strokeWidth={1.7} aria-hidden="true" />
                <span>스프링 전환 {transitionOptimization.savedTransitionCount}회 즉시 줄이기</span>
              </button>
            ) : (
              <span
                data-testid="workbench-rust-grid-optimal-pill"
                style={{
                  padding: '4px 9px',
                  borderRadius: '8px',
                  background: '#EEF3ED',
                  color: '#1E4636',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                }}
              >
                전환 동선 최적화됨
              </span>
            )}
          </div>
        </section>
      )}

      <StudioQuickFlowBar
        sequenceTitle={s.activeTitle}
        activeStepCount={exerciseCount}
        plannedMinutes={Math.round(total / 60)}
        targetMinutes={s.activeTargetMinutes}
        springSwitchCount={spinalBalanceSummary.springChangeCount}
        canStartLiveStage={simulation.gate.canRehearse}
        onStartLiveStage={start}
        is3dRehearsalOpen={glbRehearsalOpen}
        onToggle3dRehearsal={() => setGlbRehearsalOpen((v) => !v)}
      />

      {glbRehearsalOpen && (
        <Suspense fallback={<p role="status">3D 시퀀스 리허설을 준비하는 중…</p>}>
          <LazySequenceGlbRehearsalStudio
            sequenceTitle={s.activeTitle}
            steps={s.activeSteps}
            exercisesById={byId}
            reformerBrand={s.reformerBrand}
            targetMinutes={s.activeTargetMinutes}
            onEditStep={(stepId) => setEditingId(stepId)}
            onRevealStep={(stepId) => revealStep(stepId)}
            onOpenExerciseDetail={(ex) => props.onOpenYouTubePreview(ex)}
            onClose={() => setGlbRehearsalOpen(false)}
          />
        </Suspense>
      )}

      {lastExerciseInPlan && (
        <ApparatusLoadDiagramCard
          exerciseTitleKo={lastExerciseInPlan.nameKo}
          rawSprings={lastExerciseInPlan.springs}
          carriageTravelMeters={0.38}
        />
      )}

      <GroupStationWorkbenchSetupCard
        activeSteps={s.activeSteps}
        exercisesById={byId}
        candidatePool={unifiedExercisePool}
        preferredApparatus={s.activeApparatus === 'mixed' ? undefined : s.activeApparatus}
        onApplyCarryoverChainFill={(rec) => {
          ensureWorldExercisesInStore([rec.exercise]);
          const cur = usePilatesStore.getState();
          usePilatesStore.setState({
            undoStack: [...cur.undoStack.slice(-19), createSequenceSnapshot(cur)],
            redoStack: [],
            activeSteps: rec.afterSteps,
            generationError: null,
            saveFeedback: null,
          });
          setMobilePane('plan');
          setNotice(
            `직전 수업 부족 ${rec.focusLabelKo} 보완 동작 ‘${rec.exercise.nameKo}’을(를) 스프링 전환 증가 없이(+0회) 추가했습니다 (되돌리기 가능).`,
          );
        }}
        onApplyJointChainSpringReorder={(plan) => {
          const cur = usePilatesStore.getState();
          usePilatesStore.setState({
            undoStack: [...cur.undoStack.slice(-19), createSequenceSnapshot(cur)],
            redoStack: [],
            activeSteps: plan.optimizedSteps,
            generationError: null,
            saveFeedback: null,
          });
          setMobilePane('plan');
          setNotice(
            `그룹 스테이션 체인·스프링 동시 재배치를 적용했습니다 (${plan.improvementHintKo} · 균형 ${plan.afterJointScore}점 · 되돌리기 가능).`,
          );
        }}
        onApplyRecommendedLayerToActiveSteps={(dominantLayer, oneLineMemoKo) => {
          const cur = usePilatesStore.getState();
          const firstIdx = cur.activeSteps.findIndex((st) => !isRestStep(st));
          if (firstIdx >= 0) {
            const targetStep = cur.activeSteps[firstIdx]!;
            const prevNote = targetStep.instructorNote?.trim() ?? '';
            const mergedNote = prevNote.includes(oneLineMemoKo)
              ? prevNote
              : prevNote
                ? `${prevNote}\n${oneLineMemoKo}`
                : oneLineMemoKo;
            cur.setStepLayer(firstIdx, dominantLayer);
            cur.setStepBlockOptions(firstIdx, { instructorNote: mergedNote }, targetStep);
            setNotice('1번~4번 기구별 맞춤 레이어·세팅 메모를 첫 동작에 반영했습니다.');
          }
        }}
      />
      </section>

      {editingStep && (
        <StepEditor
          key={editingStep.stepId}
          step={editingStep}
          exercise={byId.get(editingStep.exerciseId)}
          onClose={() => setEditingId(null)}
          onNotice={setNotice}
        />
      )}
      {presetsOpen && (
        <LightDismissDialog
          open
          onClose={() => setPresetsOpen(false)}
          title="템플릿으로 시작"
          subtitle="수업 전체 또는 필요한 구간을 골라 수정할 수 있어요"
          maxWidth="1080px"
        >
          <Suspense fallback={<p role="status">템플릿을 불러오는 중…</p>}>
            <PresetPicker
              onApplied={(message) => {
                setNotice(message);
                setPresetsOpen(false);
                setMobilePane('plan');
              }}
            />
          </Suspense>
        </LightDismissDialog>
      )}
      {conditionsOpen && (
        <LightDismissDialog
          open
          onClose={() => setConditionsOpen(false)}
          title="수업 조건"
          subtitle="기구와 소도구를 선택하면 추가할 수 있는 동작에 반영됩니다"
          maxWidth="600px"
          variant="sheet"
        >
          <div className="flow-conditions">
            <fieldset>
              <legend>이 수업에서 사용할 기구</legend>
              <div className="flow-choice-grid">
                {EQUIPMENT_OPTIONS.filter(
                  (item) =>
                    criteria.apparatus === 'mixed' || item.apparatusFamily === criteria.apparatus,
                ).map((item) => (
                  <label key={item.id} className="flow-checkbox">
                    <input
                      type="checkbox"
                      disabled={!s.ownedEquipment.includes(item.id)}
                      checked={criteria.availableEquipment?.includes(item.id) ?? false}
                      onChange={() =>
                        updateConditions({
                          availableEquipment: criteria.availableEquipment?.includes(item.id)
                            ? criteria.availableEquipment.filter((id) => id !== item.id)
                            : [...(criteria.availableEquipment ?? []), item.id],
                        })
                      }
                    />
                    {item.labelKo}
                    {!s.ownedEquipment.includes(item.id) ? ' · 미보유' : ''}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>소도구 · 여러 개 선택 가능</legend>
              <div className="flow-choice-grid">
                {s.ownedProps
                  .filter((prop) => prop !== 'none')
                  .map((prop) => (
                    <label key={prop} className="flow-checkbox">
                      <input
                        type="checkbox"
                        checked={criteria.preferredProps.includes(prop)}
                        onChange={() =>
                          updateConditions({
                            preferredProps: criteria.preferredProps.includes(prop)
                              ? criteria.preferredProps.filter((id) => id !== prop)
                              : [...criteria.preferredProps, prop],
                          })
                        }
                      />
                      {PROP_LABELS[prop].ko}
                    </label>
                  ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>내 스튜디오 리포머 스프링 기준</legend>
              <div
                className="flow-choice-grid"
                role="radiogroup"
                aria-label="스튜디오 리포머 스프링 브랜드"
              >
                {BRAND_SPRING_OPTIONS.map((brandOpt) => (
                  <label key={brandOpt.id} className="flow-checkbox">
                    <input
                      type="radio"
                      name="studio-reformer-brand"
                      checked={s.reformerBrand === brandOpt.id}
                      onChange={() => {
                        s.setReformerBrand(brandOpt.id);
                        setNotice(
                          `리포머 스프링 표기를 ‘${brandOpt.shortLabelKo}’ 기준으로 맞췄습니다.`,
                        );
                      }}
                    />
                    {brandOpt.shortLabelKo}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>수업 태그</legend>
              <RoutineTagInlineStrip
                routineId={s.activeSequenceId || ACTIVE_DRAFT_TAG_TARGET_ID}
                routineTitle={s.activeTitle || '현재 수업 초안'}
                onOpenTagSheet={(id, title) => setTagSheetTarget({ id, title })}
              />
            </fieldset>
            <p className="flow-hint">기존에 담은 동작은 조건을 바꿔도 유지됩니다</p>
            <button
              className="flow-text-button"
              onClick={() => {
                setConditionsOpen(false);
                props.onOpenInventory();
              }}
            >
              보유 기구·소도구 수정
            </button>
            <div className="flow-dialog-actions">
              <button
                className="flow-button flow-button--primary"
                onClick={() => setConditionsOpen(false)}
              >
                완료
              </button>
            </div>
          </div>
        </LightDismissDialog>
      )}
      {pendingPreparation && (
        <LightDismissDialog
          open
          onClose={() => setPendingPreparation(null)}
          title="다른 회차의 수업을 준비할까요?"
          subtitle={`현재 초안 대신 ‘${pendingPreparation.title}’ 회차를 엽니다. 이전 초안은 되돌리기로 복원할 수 있어요.`}
        >
          <div className="flow-dialog-actions">
            <button className="flow-button" onClick={() => setPendingPreparation(null)}>계속 편집</button>
            <button className="flow-button flow-button--primary" onClick={() => continueNextScheduledClass(pendingPreparation)}>
              회차 준비하기
            </button>
          </div>
        </LightDismissDialog>
      )}
      {newClassOpen && (
        <LightDismissDialog
          open
          onClose={() => setNewClassOpen(false)}
          title="새 수업을 만들까요?"
          subtitle="지금 작성한 수업을 저장해 두면 언제든 다시 사용할 수 있어요"
        >
          <div className="flow-dialog-actions">
            <button className="flow-button" onClick={() => setNewClassOpen(false)}>
              계속 편집
            </button>
            <button
              className="flow-button"
              onClick={() => {
                setNotice(s.startBlankSequence().message);
                setNewClassOpen(false);
              }}
            >
              저장 없이 새로 만들기
            </button>
            <button
              className="flow-button flow-button--primary"
              onClick={async () => {
                if (await save()) {
                  setNotice(usePilatesStore.getState().startBlankSequence().message);
                  setNewClassOpen(false);
                }
              }}
            >
              저장하고 새로 만들기
            </button>
          </div>
        </LightDismissDialog>
      )}
      {fitPreview && (
        <LightDismissDialog
          open
          onClose={() => setFitPreview(null)}
          title={`목표 ${fitPreview.target}분에 맞추기`}
          subtitle="잠긴 동작과 휴식은 고정 보존하고, 나머지 동작 시간만 조정합니다"
        >
          <p className="flow-hint" data-testid="flow-fit-preserved-summary">
            보존 항목: 잠금 {fitPreview.steps.filter((st) => st.locked).length}개 · 휴식{' '}
            {fitPreview.steps.filter((st) => isRestStep(st)).length}개 고정 유지 (원본은 적용 전까지
            변경되지 않음)
          </p>
          <div className="flow-fit-preview">
            {fitPreview.fitted.map((step, index) => {
              const beforeSec = getStepTiming(fitPreview.steps[index]).totalSec;
              const afterSec = getStepTiming(step).totalSec;
              const deltaSec = afterSec - beforeSec;
              const deltaText =
                deltaSec === 0
                  ? fitPreview.steps[index].locked
                    ? '잠금 보존'
                    : isRestStep(step)
                      ? '휴식 보존'
                      : '변동 없음'
                  : `${deltaSec > 0 ? '+' : '-'}${minutes(Math.abs(deltaSec))}`;
              return (
                <div key={step.stepId}>
                  <span>{isRestStep(step) ? '휴식' : byId.get(step.exerciseId)?.nameKo}</span>
                  <small>
                    {minutes(beforeSec)} → <b>{minutes(afterSec)}</b> ({deltaText})
                  </small>
                </div>
              );
            })}
          </div>
          <div className="flow-dialog-actions">
            <button className="flow-button" onClick={() => setFitPreview(null)}>
              취소
            </button>
            <button
              className="flow-button flow-button--primary"
              onClick={() => {
                const current = usePilatesStore.getState();
                if (
                  current.activeSteps !== fitPreview.steps ||
                  current.activeTargetMinutes !== fitPreview.target
                )
                  setNotice('수업이 변경되었습니다. 시간 미리보기를 다시 열어 주세요.');
                else {
                  current.fitActiveDuration();
                  setNotice(
                    usePilatesStore.getState().generationError ?? '동작 시간을 목표에 맞췄습니다.',
                  );
                }
                setFitPreview(null);
              }}
            >
              이 시간으로 적용
            </button>
          </div>
        </LightDismissDialog>
      )}
      {fitImpossibleInfo && (
        <LightDismissDialog
          open
          onClose={() => setFitImpossibleInfo(null)}
          title={`목표 ${fitImpossibleInfo.targetMin}분 자동 맞춤 안내`}
          subtitle="무리하게 동작 시간을 깎지 않고 현재 구성을 그대로 보존했습니다"
        >
          <div className="flow-fit-impossible" data-testid="flow-fit-impossible-dialog">
            <p className="flow-error" role="status">
              {fitImpossibleInfo.reasonMessage}
            </p>
            <dl className="flow-fit-impossible__stats">
              <div>
                <dt>고정 보존 시간 (잠금·휴식)</dt>
                <dd>{minutes(fitImpossibleInfo.lockedAndRestSec)}</dd>
              </div>
              <div>
                <dt>조정 가능 동작 수</dt>
                <dd>{fitImpossibleInfo.adjustableCount}개</dd>
              </div>
              <div>
                <dt>안전 최소 ~ 최대 가능 총시간</dt>
                <dd>
                  {minutes(fitImpossibleInfo.minPossibleSec)} ~{' '}
                  {minutes(fitImpossibleInfo.maxPossibleSec)}
                </dd>
              </div>
              <div>
                <dt>목표 시간과의 차이</dt>
                <dd>
                  {fitImpossibleInfo.targetMin * 60 < fitImpossibleInfo.minPossibleSec
                    ? `최소 보장 시간보다 ${minutes(
                        fitImpossibleInfo.minPossibleSec - fitImpossibleInfo.targetMin * 60,
                      )} 짧음`
                    : fitImpossibleInfo.targetMin * 60 > fitImpossibleInfo.maxPossibleSec
                      ? `최대 배분 한도보다 ${minutes(
                          fitImpossibleInfo.targetMin * 60 - fitImpossibleInfo.maxPossibleSec,
                        )} 김`
                      : '조정 가능 동작 없음'}
                </dd>
              </div>
            </dl>
            <div className="flow-dialog-actions">
              <button
                type="button"
                className="flow-button flow-button--primary"
                onClick={() => setFitImpossibleInfo(null)}
              >
                현재 시간 유지하고 닫기
              </button>
            </div>
          </div>
        </LightDismissDialog>
      )}
      {transitionDiffPlan && (
        <LightDismissDialog
          open
          onClose={() => setTransitionDiffPlan(null)}
          title="기구·자세 전환 줄이기 전후 비교"
          subtitle={`준비·마무리 구간, 잠긴 단계(${transitionDiffPlan.preservedLockedCount}개), 휴식(${transitionDiffPlan.preservedRestCount}개), 좌우 쌍(${transitionDiffPlan.preservedPairCount}쌍)을 보존합니다`}
        >
          <div className="flow-transition-diff" data-testid="flow-transition-diff-dialog">
            <p className="flow-hint">
              예상 세팅 전환: <strong>{transitionDiffPlan.beforeTransitionCount}회</strong> →{' '}
              <strong>{transitionDiffPlan.afterTransitionCount}회</strong> (
              {transitionDiffPlan.savedTransitionCount}회 감소)
            </p>
            <div className="flow-fit-preview">
              {transitionDiffPlan.diffRows.map((row) => (
                <div key={row.position}>
                  <span>
                    {row.position}번 · {row.beforeTitleKo}
                  </span>
                  <small>
                    {row.changed ? (
                      <>
                        → <b>{row.afterTitleKo}</b>
                      </>
                    ) : row.preservedReason === 'locked' ? (
                      '잠금 보존'
                    ) : row.preservedReason === 'rest' ? (
                      '휴식 보존'
                    ) : row.preservedReason === 'bilateral-pair' ? (
                      '좌우 쌍 보존'
                    ) : row.preservedReason === 'section-boundary' ? (
                      '구간 고정'
                    ) : (
                      '위치 유지'
                    )}
                  </small>
                </div>
              ))}
            </div>
            <p className="flow-hint">{transitionDiffPlan.disclaimerKo}</p>
            <div className="flow-dialog-actions">
              <button
                type="button"
                className="flow-button"
                onClick={() => setTransitionDiffPlan(null)}
              >
                취소
              </button>
              <button
                type="button"
                className="flow-button flow-button--primary"
                data-testid="flow-apply-transition-diff-btn"
                onClick={() => {
                  const current = usePilatesStore.getState();
                  if (current.activeSteps !== transitionDiffPlan.beforeSteps) {
                    setNotice('시퀀스가 변경되었습니다. 미리보기를 다시 열어 확인해 주세요.');
                  } else {
                    usePilatesStore.setState({
                      undoStack: [...current.undoStack.slice(-19), createSequenceSnapshot(current)],
                      redoStack: [],
                      activeSteps: transitionDiffPlan.afterSteps,
                      generationError: null,
                      saveFeedback: null,
                    });
                    setNotice(
                      `본운동 순서를 정돈해 기구·자세 전환을 ${transitionDiffPlan.savedTransitionCount}회 줄였습니다. 되돌리기로 복원할 수 있어요.`,
                    );
                  }
                  setTransitionDiffPlan(null);
                }}
              >
                순서 변경 적용
              </button>
            </div>
          </div>
        </LightDismissDialog>
      )}
      {replacingStepIndex !== null && s.activeSteps[replacingStepIndex] && (
        <LightDismissDialog
          open
          onClose={() => setReplacingStepIndex(null)}
          title="현재 장소·기구 조건에 맞는 대체 동작"
          subtitle="선택한 동작만 교체하며, 원본 저장 시퀀스는 변경되지 않습니다"
        >
          {(() => {
            const targetStep = s.activeSteps[replacingStepIndex]!;
            const proposals = proposeBlockAlternatives(
              targetStep.blockCategory,
              replacingStepIndex,
              s.activeSteps,
              s.exercises,
              s.historyLogs,
              s.activeTargetGroupId,
              criteria,
            );
            const fallbackPool = proposals.length
              ? proposals.map((p) => p.exercise)
              : s.exercises.filter((ex) => eligible(ex)).slice(0, 6);
            return (
              <div className="flow-replace-picker" data-testid="flow-replace-picker-dialog">
                {fallbackPool.length ? (
                  <div className="flow-fit-preview">
                    {fallbackPool.map((candidate) => (
                      <div key={candidate.id}>
                        <span>
                          <strong>{candidate.nameKo}</strong> ·{' '}
                          {APPARATUS_LABELS[candidate.apparatus].short} ·{' '}
                          {formatDifficultyMeta(candidate.level).fullLabel}
                        </span>
                        <button
                          type="button"
                          className="flow-button flow-button--primary"
                          data-testid={`flow-confirm-replace-${candidate.id}`}
                          onClick={() => {
                            usePilatesStore
                              .getState()
                              .replaceStepExercise(replacingStepIndex, candidate.id);
                            const err = usePilatesStore.getState().generationError;
                            setNotice(
                              err ??
                                `${replacingStepIndex + 1}번 항목을 ‘${candidate.nameKo}’ 동작으로 교체했습니다.`,
                            );
                            if (!err) setReplacingStepIndex(null);
                          }}
                        >
                          이 동작으로 교체
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="flow-hint">
                    현재 기구·소도구 조건에 맞는 미중복 동작이 없습니다. 수업 조건에서 사용 가능
                    기구·소도구를 확인해 주세요.
                  </p>
                )}
                <div className="flow-dialog-actions">
                  <button
                    type="button"
                    className="flow-button"
                    onClick={() => setReplacingStepIndex(null)}
                  >
                    닫기
                  </button>
                </div>
              </div>
            );
          })()}
        </LightDismissDialog>
      )}
      {quickRehearsalOpen && (
        <Suspense fallback={<p role="status">수업 미리 연습하기을 여는 중…</p>}>
          <LazyQuickPlanRehearsal
            onClose={() => setQuickRehearsalOpen(false)}
            onSave={saveConfirmedSequenceCopy}
            onStart={() => {
              setQuickRehearsalOpen(false);
              start();
            }}
            canStartClass={simulation.gate.canRehearse}
          />
        </Suspense>
      )}
      <RoutineTagSheetDialog
        open={Boolean(tagSheetTarget)}
        targetRoutineId={tagSheetTarget?.id ?? null}
        targetRoutineTitle={tagSheetTarget?.title ?? ''}
        onClose={() => setTagSheetTarget(null)}
        onFeedback={(msg) => setNotice(msg)}
      />
      <QuickRemixSheet
        key={remixTarget?.id ?? 'remix-closed'}
        open={Boolean(remixTarget)}
        baseExercise={remixTarget}
        onClose={() => setRemixTarget(null)}
        onCreateAndAdd={handleCreateAndAddRemix}
      />
      {(() => {
        const sheetIndex = quickSheetStepId
          ? s.activeSteps.findIndex((st) => st.stepId === quickSheetStepId)
          : -1;
        const sheetStep = sheetIndex >= 0 ? (s.activeSteps[sheetIndex] ?? null) : null;
        const sheetExercise =
          sheetStep && !isRestStep(sheetStep) ? (byId.get(sheetStep.exerciseId) ?? null) : null;
        const sheetIsRest = sheetStep ? isRestStep(sheetStep) : false;
        const sheetTitle = sheetStep
          ? sheetIsRest
            ? '중간 휴식'
            : (sheetExercise?.nameKo ?? '동작')
          : '';
        const sheetSetup =
          sheetStep && sheetExercise && !sheetIsRest
            ? resolveStepSetup(sheetStep, sheetExercise, s.reformerBrand)
            : null;
        const sheetNeedsReplacement =
          Boolean(sheetStep && sheetExercise && !sheetIsRest && !eligible(sheetExercise));

        return (
          <StepQuickActionSheet
            open={Boolean(sheetStep)}
            onClose={() => setQuickSheetStepId(null)}
            step={sheetStep}
            exercise={sheetExercise}
            index={Math.max(0, sheetIndex)}
            total={s.activeSteps.length}
            title={sheetTitle}
            apparatusLabel={sheetExercise ? APPARATUS_LABELS[sheetExercise.apparatus].short : undefined}
            springLabel={sheetSetup?.springLabelKo}
            durationLabel={sheetStep ? minutes(getStepTiming(sheetStep).totalSec) : ''}
            isRest={sheetIsRest}
            canMoveUp={
              sheetIndex > 0 &&
              !sheetStep?.locked &&
              !s.activeSteps[sheetIndex - 1]?.locked
            }
            canMoveDown={
              sheetIndex >= 0 &&
              sheetIndex < s.activeSteps.length - 1 &&
              !sheetStep?.locked &&
              !s.activeSteps[sheetIndex + 1]?.locked
            }
            needsReplacement={sheetNeedsReplacement}
            onChangeLayer={(layer) => {
              if (sheetIndex < 0) return;
              s.setStepLayer(sheetIndex, layer);
              const layerKo =
                layer === 'easy' ? '완화' : layer === 'hard' ? '심화' : '기본';
              setNotice(`${sheetTitle} 단계를 ‘${layerKo}’으로 바꿨어요.`);
            }}
            onAdjustDuration={(deltaMin) => {
              if (sheetIndex < 0) return;
              s.adjustStepDuration(sheetIndex, deltaMin);
            }}
            onOpenDetailEdit={() => {
              if (!sheetStep) return;
              setEditingId(sheetStep.stepId);
            }}
            onMoveUp={() => {
              if (sheetIndex <= 0) return;
              s.moveStep(sheetIndex, 'up');
              setNotice(`${sheetTitle}을 위로 이동했어요.`);
            }}
            onMoveDown={() => {
              if (sheetIndex < 0 || sheetIndex >= s.activeSteps.length - 1) return;
              s.moveStep(sheetIndex, 'down');
              setNotice(`${sheetTitle}을 아래로 이동했어요.`);
            }}
            onRemix={() => {
              if (sheetExercise) setRemixTarget(sheetExercise);
            }}
            onDuplicate={() => {
              if (!sheetStep) return;
              const res = usePilatesStore.getState().duplicateSequenceStep(sheetStep.stepId);
              setNotice(res.message);
              if (res.success && res.stepId) {
                setRecentAddition({ sequenceId: s.activeSequenceId, stepId: res.stepId });
              }
            }}
            onToggleLock={() => {
              if (sheetIndex < 0) return;
              s.toggleStepLock(sheetIndex);
            }}
            onReplace={() => {
              if (sheetIndex < 0) return;
              setReplacingStepIndex(sheetIndex);
            }}
            onDelete={() => {
              if (sheetIndex < 0) return;
              s.removeStep(sheetIndex);
              setNotice(`${sheetTitle}을 삭제했어요. 되돌리기로 복원할 수 있어요.`);
            }}
          />
        );
      })()}
      {aiCoachOpen && (
        <Suspense fallback={null}>
          <LazyRealTimeAiCoachDialog
            open={aiCoachOpen}
            onClose={() => setAiCoachOpen(false)}
            initialExercise={aiCoachTarget ?? lastExerciseInPlan ?? s.exercises[0] ?? null}
          />
        </Suspense>
      )}
      {specialtyExplorerOpen && (
        <Suspense fallback={null}>
          <LazySpecialtyExplorerModal
            open={specialtyExplorerOpen}
            onClose={() => setSpecialtyExplorerOpen(false)}
            onOpenExerciseDetail={(ex) => {
              setSpecialtyExplorerOpen(false);
              props.onOpenYouTubePreview(ex);
            }}
            onOpenAiCoachForExercise={(ex) => {
              setSpecialtyExplorerOpen(false);
              setAiCoachTarget(ex);
              setAiCoachOpen(true);
            }}
          />
        </Suspense>
      )}
      {s.activeSteps.length > 0 && (
        <MobileSimpleSequenceBar
          exerciseCount={exerciseCount}
          totalMinutesLabel={minutes(total)}
          targetMinutes={s.activeTargetMinutes}
          canStartClass={simulation.gate.canRehearse}
          isSaving={isSaving}
          activeMobilePane={mobilePane}
          onSwitchPane={(pane) => {
            if (pane === 'library') showLibrary();
            else showPlan();
          }}
          onSave={() => {
            void save();
          }}
          onStartClass={start}
          onStartBlocked={startBlockers.length > 0 ? showMobilePreflight : undefined}
          preflightPanelId={startBlockers.length > 0 ? `${startBlockersId}-mobile-panel` : undefined}
          timeMeter={renderTimeMeter('모바일 수업 목표 시간 대비 현재 구성')}
          timeRelation={target > 0 ? timeRelation : undefined}
          saveWarning={showSaveWarning ? (
            saveStatus === 'cross-tab-conflict' ? '다른 탭의 수정이 있어 자동 덮어쓰기를 멈췄어요.' : '이 기기에 저장하지 못했어요. 닫기 전에 백업해 주세요.'
          ) : undefined}
          sequenceTitle={s.activeTitle || '수업 시퀀스'}
          steps={s.activeSteps}
          exercises={s.exercises}
        />
      )}
    </section>
  );
}
