import { useShallow } from 'zustand/react/shallow';
import { TeachingScheduleContext } from './TeachingScheduleContext';
import { matchingTeachingScheduleContext } from '../utils/teachingScheduleContext';
import { getActiveWorkspaceOwner } from '../lib/accountStorage';
import {
  clearTeachingRecovery,
  readTeachingRecovery,
  readCompletionOverrides,
  type RecoverableTeachingClock,
  teachingDraftFingerprint,
  teachingRecoveryKey,
  writeTeachingRecovery,
} from '../utils/teachingSessionRecovery';
import { stepSchema } from '../schemas/cloudBackupSchema';
import React, { Suspense, lazy, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Contrast,
  Copy,
  Expand,
  Flag,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Video,
  Volume2,
} from 'lucide-react';
import {
  APPARATUS_LABELS,
  CANONICAL_BLOCKS,
  POSITION_LABELS,
  PROP_LABELS,
} from '../data/pilatesCatalog';
import { ClassCueSheetPreview } from '../features/classCueSheet/ClassCueSheetPreview';
import { usePilatesStore } from '../store/usePilatesStore';
import type { ActiveWorkspaceTab } from '../store/usePilatesStore';
import type { PilatesExercise, SequenceStep } from '../types/pilates';
import {
  formatSecondsToMMSS,
  getMovementKey,
  getSequenceDurations,
  getStepTiming,
  getStepSideLabels,
  isRestStep,
} from '../utils/sequenceEngine';
import { isExerciseAutoEligible } from '../utils/exerciseReview';
import { isExerciseAuthoringEligible } from '../utils/exerciseAuthoring';
import { isMovementIdeaExercise } from '../utils/movementIdeaDraft';
import {
  findLivePlanBAlternatives,
  formatDifficultyMeta,
  LIVE_PLAN_B_OPTIONS,
} from '../utils/instructorUxHelpers';
import { getStudioTrackAdapters, type PlanBConstraint } from '../utils/studioTrackSlots';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import { triggerSubtleHapticPulse, useScreenWakeLock } from '../hooks/useScreenWakeLock';
import { MobilePoseCameraGuide } from './MobilePoseCameraGuide';
import { DualScreenNfcPanel } from './DualScreenNfcPanel';
import { MemberFeedbackCardModal } from './MemberFeedbackCardModal';
import { TeachingVoiceCoachPanel } from './TeachingVoiceCoachPanel';
import { LightDismissDialog } from './LightDismissDialog';
import { ExerciseThumbnailBadge } from './ExerciseThumbnailBadge';
import { LiveStageKinematicDiagram } from './LiveStageKinematicDiagram';
import { ApparatusIconBadge } from './ApparatusStudioArtwork';
import { ApparatusVisualGuideRibbon } from './ApparatusVisualGuideRibbon';
import { SpringVisualPills } from './SpringVisualPills';
import { Studio3DMotionHeroCard } from './Studio3DMotionHeroCard';
import { MobileSubPageBar } from './MobileSubPageBar';
import { VisualBreathPacerRing, VisualSequenceFilmstrip } from './VisualFlowComponents';
import {
  LIVE_HANDSFREE_COMMAND_GUIDE,
  parseLiveRemoteKey,
  parseLiveVoiceCommand,
  type ParsedLiveCommand,
} from '../utils/liveHandsfreeController';
import type { TeachingLogContext } from './LogSessionModal';
import '../styles/teaching.css';
import '../styles/class-voice.css';
import '../styles/live-stage-design.css';
import './LiveStageView.css';
import '../styles/live-stage-summary.css';
import { useClassVoiceGuidance } from '../hooks/useClassVoiceGuidance';
import {
  computeSpringTransitionDelta,
  silenceLiveSensoryCue,
  triggerLiveSensoryCue,
} from '../utils/liveStageSensoryCueEngine';
import { ExerciseMotionArtwork } from './ExerciseMotionArtwork';
import { getExerciseArtworkFrame, hasDirectExerciseArtwork } from '../utils/exerciseArtworkCache';
import { BRAND_SPRING_OPTIONS, formatBrandSpringEquivalent } from '../utils/brandSpringConverter';
import {
  describeStepTransitionFromPrevious,
  resolveStepSetup,
} from '../utils/transitionSummary';
import {
  computeBilateralStageProgress,
  summarizeStageSections,
} from '../utils/liveStageBilateralTracker';
import {
  buildGroupStationWorkbenchRecommendations,
  buildLiveStageNextSpringVoiceBriefingKo,
  buildLiveStageTvGroupStationHudModel,
  speakLiveStageNextSpringBriefing,
} from '../utils/groupStationSetupRecommender';
import { copyTextToClipboardSafe } from '../utils/groupSessionSummaryNote';
import {
  buildCoreBalance5MinMatPointFromRatios,
  formatInstructor5MinMatClosingBriefKo,
} from '../utils/memberHomeCareRecap';
import {
  computeSessionChainAndTransitionAnalytics,
  describeStepMuscleChainTag,
} from '../utils/sessionChainTransitionAnalytics';
import { analyzeExerciseKinesiology } from '../utils/pilatesKinesiologyIntelligence';
import {
  ATELIER_CAMERA_ANGLE_PRESETS,
  type AtelierCameraAnglePresetId,
} from '../utils/atelierSchematic3dOverlay';
import { buildViewportMeshPrefetchPayload } from '../utils/atelierGlbViewportGeometry';
import { prefetchSimdTessellatedMeshOffThread } from '../utils/atelierWorkerClient';

const LazyRealTimeAiCoachDialog = lazy(() =>
  import('./RealTimeAiCoachStudio').then((m) => ({ default: m.RealTimeAiCoachDialog })),
);
const LazyTeleCoPilotHub = lazy(() =>
  import('./TelePilatesAndClassCoPilotHub').then((m) => ({
    default: m.TelePilatesAndClassCoPilotHub,
  })),
);
const LazyLiveStageGlbMotionPip = lazy(() =>
  import('./LiveStageGlbMotionPip').then((m) => ({
    default: m.LiveStageGlbMotionPip,
  })),
);
const LazyAtelierGlbApparatusViewport = lazy(() =>
  import('./AtelierGlbApparatusViewport').then((m) => ({
    default: m.AtelierGlbApparatusViewport,
  })),
);

export const LIVE_STAGE_CHECKPOINT_KEY = 'pf_live_stage_checkpoint_v1';

interface LiveStageSessionCheckpoint extends RecoverableTeachingClock {
  readonly owner?: string | null;
  readonly sequenceId: string;
  readonly sourceSignature: string;
  readonly steps: SequenceStep[];
}

export interface LiveStageNavigationHandle {
  /** True means Stage owns the pending exit; keep it mounted until a decision. */
  requestExit: (destination: ActiveWorkspaceTab, label?: string) => boolean;
}
interface LiveStageViewProps {
  onOpenLogModal: (
    sequenceId: string,
    context?: TeachingLogContext,
    destination?: ActiveWorkspaceTab,
  ) => void;
  navigationRef?: React.Ref<LiveStageNavigationHandle>;
  onNavigate?: (destination: ActiveWorkspaceTab) => void;
  onNavigationCancelled?: () => void;
}

interface TeachingClock extends RecoverableTeachingClock {
  running: boolean;
  sampledAt: number;
}

type StageUndoState =
  | {
      readonly kind: 'step-jump';
      readonly fromIndex: number;
      readonly fromStepNumber: number;
      readonly fromTitle: string;
      readonly previousRemainingMs: number;
      readonly wasRunning: boolean;
      readonly capturedAtMs: number;
      readonly targetElapsedBaselineMs: number;
    }
  | {
      readonly kind: 'add-minute';
      readonly stepIndex: number;
      readonly stepNumber: number;
      readonly stepTitle: string;
      readonly baseDurationMin: number;
      readonly addedMinutes: number;
    }
  | {
      readonly kind: 'trim-half-minute';
      readonly stepIndex: number;
      readonly stepNumber: number;
      readonly stepTitle: string;
      readonly previousDurationMin: number;
      readonly previousRemainingMs: number;
    }
  | {
      readonly kind: 'micro-adjust-15s';
      readonly stepIndex: number;
      readonly stepNumber: number;
      readonly stepTitle: string;
      readonly previousDurationMin: number;
      readonly previousRemainingMs: number;
      readonly deltaSec: -15 | 15;
    }
  | {
      readonly kind: 'step-reorder';
      readonly fromIndex: number;
      readonly toIndex: number;
      readonly stepTitle: string;
    };

function computeStepDurationsMs(stepList: readonly SequenceStep[]): number[] {
  return stepList.map((step) => Math.max(1, Math.round(step.durationMin * 60000)));
}

function resolveInitialStepPhase(
  step: SequenceStep | undefined,
  ex: PilatesExercise | undefined,
): string {
  if (!step) return '';
  if (isRestStep(step)) return '휴식';
  const stepTiming = getStepTiming(step, ex);
  const stepSides = getStepSideLabels(step, ex);
  if (stepTiming.explanationSec > 0) return '설명 · 세팅';
  if (stepTiming.sides === 2 || step.sideMode) return `수행 · ${stepSides[0]}`;
  return '수행';
}

// Absolute timestamps keep the timer accurate when a browser delays a frame or tab.
function sampleClock(
  clock: TeachingClock,
  now: number,
  durations: number[],
  autoAdvance: boolean,
): TeachingClock {
  if (!clock.running) return { ...clock, sampledAt: now };
  let remaining = clock.remainingMs;
  let index = clock.index;
  let delta = Math.max(0, now - clock.sampledAt);
  let consumed = 0;
  const elapsedByStep = { ...clock.elapsedByStep };
  while (delta >= remaining) {
    consumed += remaining;
    elapsedByStep[index] = (elapsedByStep[index] ?? 0) + remaining;
    delta -= remaining;
    if (!autoAdvance || index >= durations.length - 1)
      return {
        ...clock,
        index,
        remainingMs: 0,
        elapsedMs: clock.elapsedMs + consumed,
        running: false,
        sampledAt: now,
        elapsedByStep,
      };
    index += 1;
    remaining = durations[index];
  }
  elapsedByStep[index] = (elapsedByStep[index] ?? 0) + delta;
  return {
    ...clock,
    index,
    remainingMs: remaining - delta,
    elapsedMs: clock.elapsedMs + consumed + delta,
    running: true,
    sampledAt: now,
    elapsedByStep,
  };
}

const formatSideSeconds = (seconds: number) =>
  `${formatSecondsToMMSS(seconds)}${seconds % 1 ? '.5' : ''}`;

const LAYER_LABELS = { easy: '가볍게', standard: '기본', hard: '도전' };
const BOX_LABELS = { none: '없음', 'long-box': '롱박스', 'short-box': '숏박스' };
const FOOTBAR_LABELS = {
  none: '해당 없음',
  down: '내림',
  low: '낮음',
  mid: '중간',
  high: '높음',
} as const;
const HEADREST_LABELS = {
  flat: '평평하게',
  up: '올림',
  down: '내림',
} as const;
const CANONICAL_BLOCK_BY_CATEGORY = new Map(
  CANONICAL_BLOCKS.map((value) => [value.category, value]),
);

export const LiveStageView: React.FC<LiveStageViewProps> = ({
  onOpenLogModal,
  navigationRef,
  onNavigate,
  onNavigationCancelled,
}) => {
  const {
    activeSequenceId,
    activeScheduleContext,
    instructorSchedule,
    activeTitle,
    activeSteps,
    activeTargetMinutes,
    activeTargetGroupId,
    classGroups,
    reformerBrand,
    setReformerBrand,
    exercises,
    setActiveTab,
  } = usePilatesStore(
    useShallow((s) => ({
      activeSequenceId: s.activeSequenceId,
      activeScheduleContext: s.activeScheduleContext,
      instructorSchedule: s.instructorSchedule,
      activeTitle: s.activeTitle,
      activeSteps: s.activeSteps,
      activeTargetMinutes: s.activeTargetMinutes,
      activeTargetGroupId: s.activeTargetGroupId,
      classGroups: s.classGroups,
      reformerBrand: s.reformerBrand,
      setReformerBrand: s.setReformerBrand,
      exercises: s.exercises,
      setActiveTab: s.setActiveTab,
    })),
  );
  const [session] = useState(() => ({ id: activeSequenceId, title: activeTitle }));
  const [scheduleContext] = useState(() =>
    matchingTeachingScheduleContext(activeScheduleContext, activeSequenceId),
  );
  const [recoveryIdentity] = useState(() => ({
    owner: getActiveWorkspaceOwner(),
    key: teachingRecoveryKey(getActiveWorkspaceOwner(), activeSequenceId),
    fingerprint: teachingDraftFingerprint(
      activeSequenceId,
      activeTitle,
      activeSteps,
      scheduleContext,
    ),
    originalSteps: JSON.stringify(activeSteps),
    historyIds: new Set(usePilatesStore.getState().historyLogs.map((log) => log.id)),
  }));
  const sourceSignature = useMemo(
    () =>
      `${activeSequenceId}:${activeSteps
        .map((s) => `${s.stepId}:${s.exerciseId}:${s.durationMin}`)
        .join('|')}`,
    [activeSequenceId, activeSteps],
  );
  const [initialCheckpoint] = useState<LiveStageSessionCheckpoint | null>(() => {
    try {
      const raw = window.sessionStorage.getItem(LIVE_STAGE_CHECKPOINT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as LiveStageSessionCheckpoint;
      if (
        !parsed ||
        (parsed.owner ?? null) !== (getActiveWorkspaceOwner() ?? null) ||
        parsed.sequenceId !== activeSequenceId ||
        parsed.sourceSignature !==
          `${activeSequenceId}:${activeSteps
            .map((s) => `${s.stepId}:${s.exerciseId}:${s.durationMin}`)
            .join('|')}` ||
        !Array.isArray(parsed.steps) ||
        !parsed.steps.length ||
        parsed.steps.some((st) => !stepSchema.safeParse(st).success) ||
        typeof parsed.index !== 'number' ||
        parsed.index < 0 ||
        parsed.index >= parsed.steps.length
      ) {
        return null;
      }
      const completionOverrides = readCompletionOverrides(parsed.completionOverrides, parsed.steps);
      if ((parsed.elapsedMs ?? 0) <= 0 && parsed.index === 0 && !completionOverrides) return null;
      window.sessionStorage.removeItem(LIVE_STAGE_CHECKPOINT_KEY);
      return { ...parsed, completionOverrides };
    } catch {
      return null;
    }
  });
  const [restoredFromReload, setRestoredFromReload] = useState(() => initialCheckpoint !== null);
  const unloadingPageRef = useRef(false);
  const [pendingRecovery, setPendingRecovery] = useState(() =>
    initialCheckpoint ? null : readTeachingRecovery(recoveryIdentity.key, recoveryIdentity.fingerprint),
  );
  const pendingRecoveryRef = useRef(pendingRecovery);
  const recoveryFinished = useRef(false);
  const recordingRequested = useRef(false);
  const lastRecoveryWrite = useRef(0);
  const [recoveryStatus, setRecoveryStatus] = useState('');
  const sameRecoveryOwner = recoveryIdentity.owner === getActiveWorkspaceOwner();
  const clearSessionRecovery = () => {
    recoveryFinished.current = true;
    if (recoveryIdentity.owner === getActiveWorkspaceOwner()) {
      clearTeachingRecovery(recoveryIdentity.key);
      try {
        window.sessionStorage.removeItem(LIVE_STAGE_CHECKPOINT_KEY);
      } catch {
        // Ignore sessionStorage restrictions
      }
    }
  };
  const [steps, setSteps] = useState(() =>
    initialCheckpoint
      ? initialCheckpoint.steps.map((step) => ({ ...step }))
      : activeSteps.map((step) => ({ ...step })),
  );
  const durations = useMemo(() => computeStepDurationsMs(steps), [steps]);
  const [clock, setClock] = useState<TeachingClock>(() =>
    initialCheckpoint
      ? {
          completionOverrides: initialCheckpoint.completionOverrides,
          index: initialCheckpoint.index,
          remainingMs: Math.max(0, initialCheckpoint.remainingMs),
          elapsedMs: Math.max(0, initialCheckpoint.elapsedMs),
          running: false,
          sampledAt: Date.now(),
          elapsedByStep: initialCheckpoint.elapsedByStep ?? {},
        }
      : {
          index: 0,
          remainingMs: durations[0] ?? 0,
          elapsedMs: 0,
          running: false,
          sampledAt: Date.now(),
          elapsedByStep: {},
        },
  );
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [presentationMode, setPresentationMode] = useState<'focused' | 'reference'>('focused');
  const [liveChromeOpen, setLiveChromeOpen] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [screenOn, setScreenOn] = useState(true);
  const screenLock = useScreenWakeLock(screenOn && clock.running);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [showAllCues, setShowAllCues] = useState(false);
  const [showCueSheet, setShowCueSheet] = useState(false);
  const [orbitDrawerOpen, setOrbitDrawerOpen] = useState(false);
  const [kinematicDrawerOpen, setKinematicDrawerOpen] = useState(false);
  const [undoState, setUndoState] = useState<StageUndoState | null>(null);
  const [outlineInitiallyOpen] = useState(() => window.innerWidth > 1000);

  const stepsRef = useRef(steps);
  const durationsRef = useRef(durations);
  const clockRef = useRef(clock);
  const autoAdvanceRef = useRef(autoAdvance);
  const undoRef = useRef<StageUndoState | null>(undoState);
  const wroteCheckpoint = useRef(false);

  useEffect(() => {
    stepsRef.current = steps;
    durationsRef.current = durations;
    clockRef.current = clock;
    autoAdvanceRef.current = autoAdvance;
    undoRef.current = undoState;
    try {
      if (recoveryIdentity.owner !== getActiveWorkspaceOwner()) return;
      if (clock.elapsedMs > 0 || clock.index > 0 || clock.completionOverrides) {
        const checkpoint: LiveStageSessionCheckpoint = {
          owner: recoveryIdentity.owner,
          sequenceId: session.id,
          sourceSignature,
          steps,
          index: clock.index,
          remainingMs: clock.remainingMs,
          elapsedMs: clock.elapsedMs,
          elapsedByStep: clock.elapsedByStep,
          completionOverrides: clock.completionOverrides,
        };
        window.sessionStorage.setItem(LIVE_STAGE_CHECKPOINT_KEY, JSON.stringify(checkpoint));
        wroteCheckpoint.current = true;
      } else if (wroteCheckpoint.current) {
        window.sessionStorage.removeItem(LIVE_STAGE_CHECKPOINT_KEY);
        wroteCheckpoint.current = false;
      }
    } catch {
      // Ignore sessionStorage restrictions
    }
  }, [
    steps,
    durations,
    clock,
    autoAdvance,
    undoState,
    session.id,
    sourceSignature,
    recoveryIdentity.owner,
  ]);

  useEffect(() => {
    const markUnloading = () => {
      unloadingPageRef.current = true;
    };
    window.addEventListener('beforeunload', markUnloading);
    return () => {
      window.removeEventListener('beforeunload', markUnloading);
      if (!unloadingPageRef.current) {
        try {
          window.sessionStorage.removeItem(LIVE_STAGE_CHECKPOINT_KEY);
        } catch {
          // Ignore sessionStorage restrictions
        }
      }
    };
  }, []);

  const applyClock = (updater: (prev: TeachingClock) => TeachingClock) => {
    const nextClock = updater(clockRef.current);
    clockRef.current = nextClock;
    setClock(nextClock);
  };
  const applySteps = (updater: (prev: SequenceStep[]) => SequenceStep[]) => {
    const nextSteps = updater(stepsRef.current);
    stepsRef.current = nextSteps;
    durationsRef.current = computeStepDurationsMs(nextSteps);
    setSteps(nextSteps);
  };
  const applyUndo = (nextUndo: StageUndoState | null) => {
    undoRef.current = nextUndo;
    setUndoState(nextUndo);
  };

  useEffect(() => {
    let active = true;
    const save = (force = false) => {
      if (
        pendingRecoveryRef.current ||
        recoveryFinished.current ||
        recoveryIdentity.owner !== getActiveWorkspaceOwner()
      )
        return;
      const now = Date.now();
      const sampled = sampleClock(
        clockRef.current,
        now,
        durationsRef.current,
        autoAdvanceRef.current,
      );
      const modified = JSON.stringify(stepsRef.current) !== recoveryIdentity.originalSteps;
      if (
        !sampled.running &&
        sampled.elapsedMs === 0 &&
        sampled.index === 0 &&
        !modified &&
        !sampled.completionOverrides
      ) {
        if (lastRecoveryWrite.current) clearTeachingRecovery(recoveryIdentity.key);
        lastRecoveryWrite.current = 0;
        return;
      }
      if (!force && now - lastRecoveryWrite.current < 1000) return;
      lastRecoveryWrite.current = now;
      const { index, remainingMs, elapsedMs, elapsedByStep } = sampled;
      const saved = writeTeachingRecovery(recoveryIdentity.key, {
        version: 1,
        fingerprint: recoveryIdentity.fingerprint,
        savedAt: now,
        steps: stepsRef.current.map((step) => ({ ...step })),
        clock: {
          index,
          remainingMs,
          elapsedMs,
          elapsedByStep: { ...elapsedByStep },
          completionOverrides: sampled.completionOverrides,
        },
      });
      if (!saved && active)
        setRecoveryStatus(
          '이 탭에 진행 상태를 보관하지 못했습니다. 화면을 닫기 전에 수업 기록을 남겨 주세요.',
        );
    };
    const flush = () => save(true);
    const interval = window.setInterval(() => save(), 1000);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    const unsubscribe = usePilatesStore.subscribe((state) => {
      if (recoveryIdentity.owner !== getActiveWorkspaceOwner()) return;
      const recorded =
        !pendingRecoveryRef.current &&
        recordingRequested.current &&
        state.historyLogs.some(
          (log) =>
            !recoveryIdentity.historyIds.has(log.id) &&
            log.sequenceId === session.id &&
            log.actualDurationSec !== undefined &&
            JSON.stringify(log.stepsSnapshot) === JSON.stringify(stepsRef.current),
        );
      if (recorded) {
        recoveryFinished.current = true;
        clearTeachingRecovery(recoveryIdentity.key);
      }
    });
    return () => {
      active = false;
      save(true);
      window.clearInterval(interval);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
      unsubscribe();
    };
    // Identity is captured once per mounted teaching session; refs hold the current clock.
  }, [recoveryIdentity, session.id]);

  const boardRef = useRef<HTMLDivElement>(null);
  const applyPresentationMode = (mode: 'focused' | 'reference') => {
    setPresentationMode(mode);
    // Native disclosures can be toggled independently. Reapply even the current
    // preset without replacing any timer, session, or voice controls.
    boardRef.current
      ?.querySelectorAll<HTMLDetailsElement>('[data-presentation-disclosure]')
      .forEach((details) => {
        details.open = mode === 'reference';
      });
    if (mode === 'focused') {
      setOrbitDrawerOpen(false);
      setKinematicDrawerOpen(false);
    }
  };
  const exitContentRef = useRef<HTMLParagraphElement>(null);
  const reviewContentRef = useRef<HTMLDivElement>(null);
  const [exitTarget, setExitTarget] = useState<ActiveWorkspaceTab | null>(null);
  const [reviewTarget, setReviewTarget] = useState<ActiveWorkspaceTab | null>(null);
  const [requestedDestinationLabel, setRequestedDestinationLabel] = useState<string | null>(null);
  const navigate = onNavigate ?? setActiveTab;
  const targetLabel = (target: ActiveWorkspaceTab | null) =>
    requestedDestinationLabel ??
    {
      workbench: '오늘의 수업',
      history: '수업 기록',
      schedule: '강사 일정',
      binder: '저장한 수업',
      atlas: '동작 라이브러리',
      stage: '수업 진행',
    }[target ?? 'workbench'];
  const closeNative = (content: HTMLElement | null) => {
    const dialog = content?.closest<HTMLDialogElement>('dialog');
    if (dialog?.open) dialog.close();
  };
  const closeExit = () => {
    closeNative(exitContentRef.current);
    setExitTarget(null);
    setExitOpen(false);
  };
  const [finishHomeCareCopied, setFinishHomeCareCopied] = useState(false);
  const [finishHomeCareFallbackText, setFinishHomeCareFallbackText] = useState<string | null>(
    null,
  );
  const [finishHomeCareStatusKo, setFinishHomeCareStatusKo] = useState<string | null>(null);
  const resetFinishHomeCareCopyState = () => {
    setFinishHomeCareCopied(false);
    setFinishHomeCareFallbackText(null);
    setFinishHomeCareStatusKo(null);
  };
  const closeReview = () => {
    closeNative(reviewContentRef.current);
    setReviewTarget(null);
    setReviewOpen(false);
    resetFinishHomeCareCopyState();
  };
  const exerciseMap = useMemo(
    () => new Map(exercises.map((exercise) => [exercise.id, exercise])),
    [exercises],
  );
  const resolveStepDisplayName = (stepIndex: number): string => {
    const target = stepsRef.current[stepIndex];
    if (!target) return `${stepIndex + 1}번 순서`;
    if (isRestStep(target)) return '휴식';
    return exerciseMap.get(target.exerciseId)?.nameKo ?? `${stepIndex + 1}번 동작`;
  };

  const current = steps[clock.index];
  const currentIsRest = !!current && isRestStep(current);
  const exercise = current ? exerciseMap.get(current.exerciseId) : undefined;
  const next = steps[clock.index + 1];
  const nextExercise = next ? exerciseMap.get(next.exerciseId) : undefined;
  const activeGroupProfile = useMemo(
    () => classGroups.find((g) => g.id === activeTargetGroupId) ?? null,
    [activeTargetGroupId, classGroups],
  );
  const [tvWidescreenMode, setTvWidescreenMode] = useState(false);
  const [tvBoard3dOpen, setTvBoard3dOpen] = useState(false);
  const [tvBoard3dTimerSync, setTvBoard3dTimerSync] = useState(false);
  const [tvBoard3dUltraBoost, setTvBoard3dUltraBoost] = useState(false);
  const [tvBoard3dAngle, setTvBoard3dAngle] = useState<AtelierCameraAnglePresetId>('auto');
  const [tvGroupStationGridOverride, setTvGroupStationGridOverride] = useState<boolean | null>(
    null,
  );
  const tvGroupStationGridOpen =
    tvGroupStationGridOverride ?? (activeGroupProfile?.type !== 'private');
  const tvStationSetupBundle = useMemo(() => buildGroupStationWorkbenchRecommendations(), []);
  const [lastSpringTtsBriefingKo, setLastSpringTtsBriefingKo] = useState('');
  const [springTtsTriggerCount, setSpringTtsTriggerCount] = useState(0);
  const [glbPipOpen, setGlbPipOpen] = useState(false);

  const upcomingNonRest3dTargets = useMemo(() => {
    const targets: { readonly step: SequenceStep; readonly exercise: PilatesExercise }[] = [];
    for (let idx = clock.index + 1; idx < steps.length && targets.length < 2; idx += 1) {
      const candStep = steps[idx];
      if (!candStep || isRestStep(candStep)) continue;
      const candEx = exerciseMap.get(candStep.exerciseId);
      if (!candEx) continue;
      targets.push({ step: candStep, exercise: candEx });
    }
    return targets;
  }, [clock.index, exerciseMap, steps]);

  useEffect(() => {
    if (!(tvWidescreenMode && tvBoard3dOpen) || upcomingNonRest3dTargets.length === 0) return;
    for (const target of upcomingNonRest3dTargets) {
      const payload = buildViewportMeshPrefetchPayload({
        exercise: target.exercise,
        springOverride: target.step.customSpringOverride,
        autoPlay: true,
      });
      if (payload.quadCount > 0) {
        void prefetchSimdTessellatedMeshOffThread({
          cacheKey: payload.cacheKey,
          packedQuadsIn: payload.packedQuadsIn,
          quadMatIn: payload.quadMatIn,
          quadCount: payload.quadCount,
          curvatureStrength: 0.76,
          aoIntensity: 0.52,
        });
      }
    }
  }, [tvBoard3dOpen, tvWidescreenMode, upcomingNonRest3dTargets]);
  const [standMode, setStandMode] = useState(false);
  const [poseMirrorOpen, setPoseMirrorOpen] = useState(false);
  const [aiCoachOpen, setAiCoachOpen] = useState(false);
  const [teleCoPilotOpen, setTeleCoPilotOpen] = useState(false);
  const [dualScreenOpen, setDualScreenOpen] = useState(false);
  const [voiceCoachOpen, setVoiceCoachOpen] = useState(false);
  const [feedbackCardOpen, setFeedbackCardOpen] = useState(false);
  const [activePlanB, setActivePlanB] = useState<PlanBConstraint | null>(null);
  const [planBNotice, setPlanBNotice] = useState('');
  const planBSuggestion = useMemo(() => {
    if (!activePlanB || !exercise || currentIsRest) return null;
    const usedIds = new Set(steps.map((item) => item.exerciseId));
    return findLivePlanBAlternatives(exercise, activePlanB, exercises, usedIds);
  }, [activePlanB, exercise, currentIsRest, steps, exercises]);
  const applyPlanBAlternative = (alternative: PilatesExercise) => {
    ensureWorldExercisesInStore([alternative]);
    triggerSubtleHapticPulse(28);
    const idx = clockRef.current.index;
    applySteps((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              exerciseId: alternative.id,
              blockCategory: alternative.blockCategory,
              customSpringOverride: undefined,
            }
          : item,
      ),
    );
    setActivePlanB(null);
    setPlanBNotice(`‘${alternative.nameKo}’ 동작으로 바로 바꿨어요. (원본 시퀀스는 그대로 유지)`);
  };
  const applyPlanBLayerShift = (layer: 'easy' | 'hard') => {
    const idx = clockRef.current.index;
    applySteps((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, selectedLayer: layer } : item)),
    );
    setActivePlanB(null);
    setPlanBNotice(
      layer === 'easy'
        ? '현재 동작을 완화 레이어로 낮춰 안내합니다.'
        : '현재 동작을 심화 레이어로 높여 안내합니다.',
    );
  };
  const [checklistOpen, setChecklistOpen] = useState(false);
  const checkedStepIds = useMemo(() => {
    const checked = new Set<string>();
    steps.forEach((step, index) => {
      const manuallyChecked = clock.completionOverrides?.[step.stepId];
      const timedToEnd = (clock.elapsedByStep[index] ?? 0) >= durations[index];
      if (typeof manuallyChecked === 'boolean' ? manuallyChecked : timedToEnd) {
        checked.add(step.stepId);
      }
    });
    return checked;
  }, [clock.completionOverrides, clock.elapsedByStep, durations, steps]);
  const stageSectionSummaries = useMemo(
    () => summarizeStageSections(steps, checkedStepIds),
    [steps, checkedStepIds],
  );
  const bilateralProgress = useMemo(
    () =>
      computeBilateralStageProgress({
        step: current,
        exercise,
        remainingMs: clock.remainingMs,
        stepDurationMs: durations[clock.index] ?? 1,
      }),
    [current, exercise, clock.remainingMs, durations, clock.index],
  );

  useEffect(() => {
    if (!clock.running) return;
    const tick = () =>
      applyClock((value) =>
        sampleClock(value, Date.now(), durationsRef.current, autoAdvanceRef.current),
      );
    const interval = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [clock.running, durations, autoAdvance]);

  const timerSwipeRef = useRef<{ active: boolean; startX: number; startY: number }>({
    active: false,
    startX: 0,
    startY: 0,
  });

  const requiresRecoveryChoice = () => {
    if (!pendingRecoveryRef.current || !sameRecoveryOwner) return false;
    setRecoveryStatus('중단 지점을 복구하거나 새로 시작을 선택해 주세요.');
    return true;
  };
  const toggleRunning = () => {
    if (requiresRecoveryChoice()) return;
    const liveClock = clockRef.current;
    const liveDurations = durationsRef.current;
    if (liveClock.running) {
      classVoice.pause();
      applyClock((value) => ({
        ...sampleClock(value, Date.now(), liveDurations, autoAdvanceRef.current),
        running: false,
      }));
    } else {
      const activeStep = stepsRef.current[liveClock.index];
      const activeEx = activeStep ? exerciseMap.get(activeStep.exerciseId) : undefined;
      const startRemainingMs = liveClock.remainingMs || liveDurations[liveClock.index] || 0;
      classVoice.start(
        startRemainingMs / 1000,
        liveClock.remainingMs > 0 ? phase : resolveInitialStepPhase(activeStep, activeEx),
      );
      applyClock((value) => ({
        ...value,
        remainingMs: value.remainingMs || liveDurations[value.index] || 0,
        running: true,
        sampledAt: Date.now(),
      }));
    }
  };

  const selectStep = (index: number) => {
    const liveSteps = stepsRef.current;
    const liveDurations = durationsRef.current;
    if (index < 0 || index >= liveSteps.length) return;

    applyClock((value) => sampleClock(value, Date.now(), liveDurations, autoAdvanceRef.current));
    const sampled = clockRef.current;
    const sampledAtMs = sampled.sampledAt;

    if (index !== sampled.index) {
      const prevUndo = undoRef.current;
      const isRapidBurstContinuation =
        prevUndo?.kind === 'step-jump' &&
        sampledAtMs - prevUndo.capturedAtMs < 1500 &&
        (sampled.elapsedByStep[sampled.index] ?? 0) - prevUndo.targetElapsedBaselineMs < 1000;

      if (isRapidBurstContinuation && prevUndo.fromIndex === index) {
        if (
          prevUndo.previousRemainingMs < liveDurations[index] ||
          prevUndo.wasRunning !== sampled.running
        ) {
          applyUndo({
            ...prevUndo,
            capturedAtMs: sampledAtMs,
            targetElapsedBaselineMs: sampled.elapsedByStep[index] ?? 0,
          });
        } else {
          applyUndo(null);
        }
      } else if (isRapidBurstContinuation) {
        applyUndo({
          ...prevUndo,
          capturedAtMs: sampledAtMs,
          targetElapsedBaselineMs: sampled.elapsedByStep[index] ?? 0,
        });
      } else {
        applyUndo({
          kind: 'step-jump',
          fromIndex: sampled.index,
          fromStepNumber: sampled.index + 1,
          fromTitle: resolveStepDisplayName(sampled.index),
          previousRemainingMs: sampled.remainingMs,
          wasRunning: sampled.running,
          capturedAtMs: sampledAtMs,
          targetElapsedBaselineMs: sampled.elapsedByStep[index] ?? 0,
        });
      }
    }

    applyClock((value) => ({
      ...value,
      index,
      remainingMs: liveDurations[index],
    }));
    setShowAllCues(false);
  };

  const startNextStepImmediately = () => {
    const liveSteps = stepsRef.current;
    const liveDurations = durationsRef.current;
    applyClock((value) => sampleClock(value, Date.now(), liveDurations, autoAdvanceRef.current));
    const sampled = clockRef.current;
    const nextIndex = sampled.index + 1;
    if (nextIndex >= liveSteps.length) return;

    applyUndo({
      kind: 'step-jump',
      fromIndex: sampled.index,
      fromStepNumber: sampled.index + 1,
      fromTitle: resolveStepDisplayName(sampled.index),
      previousRemainingMs: sampled.remainingMs,
      wasRunning: sampled.running,
      capturedAtMs: sampled.sampledAt,
      targetElapsedBaselineMs: sampled.elapsedByStep[nextIndex] ?? 0,
    });

    applyClock((value) => ({
      ...value,
      index: nextIndex,
      remainingMs: liveDurations[nextIndex],
      running: true,
    }));
    setShowAllCues(false);
  };

  const extendStepBySeconds = (deltaSeconds: 15 | 30 | 60) => {
    const prevDurations = durationsRef.current;
    applyClock((value) => sampleClock(value, Date.now(), prevDurations, autoAdvanceRef.current));
    const sampled = clockRef.current;
    const targetIndex = sampled.index;
    const currentStep = stepsRef.current[targetIndex];
    if (!currentStep) return;

    const deltaMinutes = deltaSeconds === 60 ? 1 : deltaSeconds / 60;
    const nextDurationMin = Math.min(120, currentStep.durationMin + deltaMinutes);
    const addedMs = Math.max(
      0,
      Math.round((nextDurationMin - currentStep.durationMin) * 60) * 1000,
    );
    if (addedMs <= 0) {
      return;
    }

    const prevUndo = undoRef.current;
    const baseDurationMin =
      prevUndo?.kind === 'add-minute' && prevUndo.stepIndex === targetIndex
        ? prevUndo.baseDurationMin
        : currentStep.durationMin;
    const addedMinutes =
      prevUndo?.kind === 'add-minute' && prevUndo.stepIndex === targetIndex
        ? prevUndo.addedMinutes + deltaMinutes
        : deltaMinutes;

    applySteps((prev) =>
      prev.map((step, index) =>
        index === targetIndex ? { ...step, durationMin: nextDurationMin } : step,
      ),
    );
    applyClock((value) => ({
      ...value,
      remainingMs: value.remainingMs + addedMs,
    }));
    applyUndo({
      kind: 'add-minute',
      stepIndex: targetIndex,
      stepNumber: targetIndex + 1,
      stepTitle: resolveStepDisplayName(targetIndex),
      baseDurationMin,
      addedMinutes,
    });
  };

  const addMinute = () => extendStepBySeconds(60);

  const trimHalfMinute = () => {
    const prevDurations = durationsRef.current;
    applyClock((value) => sampleClock(value, Date.now(), prevDurations, autoAdvanceRef.current));
    const sampled = clockRef.current;
    const targetIndex = sampled.index;
    const currentStep = stepsRef.current[targetIndex];
    if (!currentStep || currentStep.durationMin <= 0.5 || sampled.remainingMs <= 30000) return;

    const nextDurationMin = Math.max(0.5, Number((currentStep.durationMin - 0.5).toFixed(4)));
    const trimmedMs = Math.max(
      0,
      Math.round((currentStep.durationMin - nextDurationMin) * 60) * 1000,
    );
    if (trimmedMs <= 0) return;

    const prevRemainingMs = sampled.remainingMs;
    applySteps((prev) =>
      prev.map((step, index) =>
        index === targetIndex ? { ...step, durationMin: nextDurationMin } : step,
      ),
    );
    applyClock((value) => ({
      ...value,
      remainingMs: Math.max(5000, value.remainingMs - trimmedMs),
    }));
    applyUndo({
      kind: 'trim-half-minute',
      stepIndex: targetIndex,
      stepNumber: targetIndex + 1,
      stepTitle: resolveStepDisplayName(targetIndex),
      previousDurationMin: currentStep.durationMin,
      previousRemainingMs: prevRemainingMs,
    });
  };

  const adjustFifteenSeconds = (deltaSec: -15 | 15) => {
    const prevDurations = durationsRef.current;
    applyClock((value) => sampleClock(value, Date.now(), prevDurations, autoAdvanceRef.current));
    const sampled = clockRef.current;
    const targetIndex = sampled.index;
    const currentStep = stepsRef.current[targetIndex];
    if (!currentStep) return;
    if (deltaSec < 0 && (currentStep.durationMin <= 0.5 || sampled.remainingMs <= 15000)) {
      return;
    }
    const nextDurationMin = Math.min(
      120,
      Math.max(0.5, Number((currentStep.durationMin + deltaSec / 60).toFixed(4))),
    );
    const actualDeltaMs = Math.round((nextDurationMin - currentStep.durationMin) * 60000);
    if (actualDeltaMs === 0) return;
    const prevRemainingMs = sampled.remainingMs;
    applySteps((prev) =>
      prev.map((step, index) =>
        index === targetIndex ? { ...step, durationMin: nextDurationMin } : step,
      ),
    );
    applyClock((value) => ({
      ...value,
      remainingMs: Math.max(5000, value.remainingMs + actualDeltaMs),
    }));
    applyUndo({
      kind: 'micro-adjust-15s',
      stepIndex: targetIndex,
      stepNumber: targetIndex + 1,
      stepTitle: resolveStepDisplayName(targetIndex),
      previousDurationMin: currentStep.durationMin,
      previousRemainingMs: prevRemainingMs,
      deltaSec,
    });
  };

  const moveUpcomingStep = (fromIndex: number, direction: 'up' | 'down') => {
    const prevDurations = durationsRef.current;
    applyClock((value) => sampleClock(value, Date.now(), prevDurations, autoAdvanceRef.current));
    const sampled = clockRef.current;
    const liveSteps = stepsRef.current;
    const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
    if (
      fromIndex <= sampled.index ||
      toIndex <= sampled.index ||
      toIndex < 0 ||
      toIndex >= liveSteps.length
    ) {
      return;
    }
    const stepTitle = resolveStepDisplayName(fromIndex);
    applySteps((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      if (!moved) return prev;
      copy.splice(toIndex, 0, moved);
      return copy.map((st, idx) => ({ ...st, order: idx + 1 }));
    });
    applyClock((value) => {
      const nextElapsed = { ...value.elapsedByStep };
      const a = nextElapsed[fromIndex];
      const b = nextElapsed[toIndex];
      if (b === undefined) delete nextElapsed[fromIndex];
      else nextElapsed[fromIndex] = b;
      if (a === undefined) delete nextElapsed[toIndex];
      else nextElapsed[toIndex] = a;
      return { ...value, elapsedByStep: nextElapsed };
    });
    applyUndo({
      kind: 'step-reorder',
      fromIndex,
      toIndex,
      stepTitle,
    });
  };

  const undoLastStageAction = () => {
    const undo = undoRef.current;
    if (!undo) return;
    const prevDurations = durationsRef.current;
    applyClock((value) => sampleClock(value, Date.now(), prevDurations, autoAdvanceRef.current));
    const sampled = clockRef.current;

    if (undo.kind === 'step-jump') {
      if (undo.fromIndex < 0 || undo.fromIndex >= stepsRef.current.length) {
        applyUndo(null);
        return;
      }
      const maxStepMs = prevDurations[undo.fromIndex] ?? 0;
      const restoredRemainingMs = Math.min(maxStepMs, Math.max(0, undo.previousRemainingMs));
      const shouldRun = undo.wasRunning && restoredRemainingMs > 0;

      if (!shouldRun) {
        classVoice.pause();
      } else if (sampled.index === undo.fromIndex && !sampled.running) {
        const restoredStep = stepsRef.current[undo.fromIndex];
        const restoredEx = restoredStep ? exerciseMap.get(restoredStep.exerciseId) : undefined;
        classVoice.start(
          restoredRemainingMs / 1000,
          resolveInitialStepPhase(restoredStep, restoredEx),
        );
      }

      applyClock((value) => ({
        ...value,
        index: undo.fromIndex,
        remainingMs: restoredRemainingMs,
        running: shouldRun,
      }));
      setShowAllCues(false);
      applyUndo(null);
      return;
    }

    if (undo.kind === 'trim-half-minute') {
      const targetStep = stepsRef.current[undo.stepIndex];
      if (!targetStep) {
        applyUndo(null);
        return;
      }
      const addedBackMs = Math.max(
        0,
        Math.round((undo.previousDurationMin - targetStep.durationMin) * 60) * 1000,
      );
      applySteps((prev) =>
        prev.map((step, index) =>
          index === undo.stepIndex ? { ...step, durationMin: undo.previousDurationMin } : step,
        ),
      );
      if (sampled.index === undo.stepIndex) {
        applyClock((value) => ({
          ...value,
          remainingMs: Math.min(
            Math.round(undo.previousDurationMin * 60000),
            value.remainingMs + addedBackMs,
          ),
        }));
      }
      applyUndo(null);
      return;
    }

    if (undo.kind === 'micro-adjust-15s') {
      const targetStep = stepsRef.current[undo.stepIndex];
      if (!targetStep) {
        applyUndo(null);
        return;
      }
      applySteps((prev) =>
        prev.map((step, index) =>
          index === undo.stepIndex ? { ...step, durationMin: undo.previousDurationMin } : step,
        ),
      );
      if (sampled.index === undo.stepIndex) {
        applyClock((value) => ({
          ...value,
          remainingMs: Math.min(
            Math.round(undo.previousDurationMin * 60000),
            Math.max(0, undo.previousRemainingMs),
          ),
        }));
      }
      applyUndo(null);
      return;
    }

    if (undo.kind === 'step-reorder') {
      const liveSteps = stepsRef.current;
      if (
        undo.toIndex < 0 ||
        undo.toIndex >= liveSteps.length ||
        undo.fromIndex < 0 ||
        undo.fromIndex >= liveSteps.length
      ) {
        applyUndo(null);
        return;
      }
      applySteps((prev) => {
        const copy = [...prev];
        const [moved] = copy.splice(undo.toIndex, 1);
        if (!moved) return prev;
        copy.splice(undo.fromIndex, 0, moved);
        return copy.map((st, idx) => ({ ...st, order: idx + 1 }));
      });
      applyClock((value) => {
        const nextElapsed = { ...value.elapsedByStep };
        const a = nextElapsed[undo.toIndex];
        const b = nextElapsed[undo.fromIndex];
        if (b === undefined) delete nextElapsed[undo.toIndex];
        else nextElapsed[undo.toIndex] = b;
        if (a === undefined) delete nextElapsed[undo.fromIndex];
        else nextElapsed[undo.fromIndex] = a;
        return { ...value, elapsedByStep: nextElapsed };
      });
      applyUndo(null);
      return;
    }

    const targetStep = stepsRef.current[undo.stepIndex];
    if (!targetStep) {
      applyUndo(null);
      return;
    }
    const revertedDurationMin =
      undo.addedMinutes <= 1
        ? undo.baseDurationMin
        : Math.max(undo.baseDurationMin, Number((targetStep.durationMin - 1).toFixed(4)));
    const removedMs = Math.max(
      0,
      Math.round((targetStep.durationMin - revertedDurationMin) * 60) * 1000,
    );

    applySteps((prev) =>
      prev.map((step, index) =>
        index === undo.stepIndex ? { ...step, durationMin: revertedDurationMin } : step,
      ),
    );

    if (sampled.index === undo.stepIndex) {
      const nextRemainingMs = Math.max(0, sampled.remainingMs - removedMs);
      const shouldKeepRunning =
        nextRemainingMs === 0 && !autoAdvanceRef.current ? false : sampled.running;
      if (sampled.running && !shouldKeepRunning) {
        classVoice.pause();
      }
      applyClock((value) => ({
        ...value,
        remainingMs: nextRemainingMs,
        running: shouldKeepRunning,
      }));
    }

    if (undo.addedMinutes > 1 && revertedDurationMin > undo.baseDurationMin) {
      applyUndo({
        ...undo,
        addedMinutes: undo.addedMinutes - 1,
      });
    } else {
      applyUndo(null);
    }
  };

  const pauseForReview = () => {
    if (requiresRecoveryChoice()) return;
    classVoice.pause();
    setReviewTarget(null);
    resetFinishHomeCareCopyState();
    applyClock((value) => ({
      ...sampleClock(value, Date.now(), durationsRef.current, autoAdvanceRef.current),
      running: false,
    }));
    setReviewOpen(true);
  };
  const pauseForExit = () => {
    if (requiresRecoveryChoice()) return;
    const liveClock = clockRef.current;
    const liveSteps = stepsRef.current;
    const hasSessionData =
      liveClock.running ||
      liveClock.elapsedMs > 0 ||
      liveClock.completionOverrides ||
      liveClock.index > 0 ||
      JSON.stringify(liveSteps) !== JSON.stringify(activeSteps);
    classVoice.pause();
    if (!hasSessionData) {
      navigate('workbench');
      return;
    }
    setExitTarget(null);
    applyClock((value) => ({
      ...sampleClock(value, Date.now(), durationsRef.current, autoAdvanceRef.current),
      running: false,
    }));
    setExitOpen(true);
  };

  const unavailable = steps.filter((step) => {
    if (isRestStep(step)) return false;
    const item = exerciseMap.get(step.exerciseId);
    return !item || !isExerciseAuthoringEligible(item);
  });
  const invalidStepData =
    steps.some((step) => !stepSchema.safeParse(step).success) ||
    new Set(steps.map((step) => step.stepId)).size !== steps.length;
  const movementKeys = steps
    .filter((step) => !isRestStep(step))
    .flatMap((step) => {
      const item = exerciseMap.get(step.exerciseId);
      return item ? [getMovementKey(item)] : [];
    });
  const timing = current ? getStepTiming(current, exercise) : null;
  const sideLabels = current ? getStepSideLabels(current, exercise) : [];
  const secondSideLabel = sideLabels[1];
  const stepElapsedSec = Math.max(0, (durations[clock.index] - clock.remainingMs) / 1000);
  const movementPhase =
    timing?.sides === 2
      ? stepElapsedSec - timing.explanationSec < timing.perSideSec
        ? `수행 · ${sideLabels[0]}`
        : `수행 · ${sideLabels[1]}`
      : current?.sideMode
        ? `수행 · ${sideLabels[0]}`
        : '수행';
  const phase =
    !current || !timing
      ? ''
      : currentIsRest
        ? '휴식'
        : stepElapsedSec < timing.explanationSec ||
            (timing.movementSec === 0 && timing.transitionSec === 0)
          ? '설명 · 세팅'
          : stepElapsedSec < timing.explanationSec + timing.movementSec ||
              timing.transitionSec === 0
            ? movementPhase
            : '다음 동작 전환';
  const classVoice = useClassVoiceGuidance({
    stepKey: current?.stepId ?? '',
    title: currentIsRest ? '휴식' : (exercise?.nameKo ?? ''),
    breath:
      !currentIsRest &&
      exercise &&
      (isExerciseAutoEligible(exercise) || isMovementIdeaExercise(exercise))
        ? exercise.breathPattern ||
          (isMovementIdeaExercise(exercise) ? (exercise.cues?.[0] ?? '') : '')
        : '',
    phase,
    remainingSec: Math.max(0, clock.remainingMs / 1000),
    nextTitle: next && isRestStep(next) ? '휴식' : (nextExercise?.nameKo ?? ''),
    running: clock.running,
    eligible:
      !!current &&
      (!!exercise || currentIsRest) &&
      movementKeys.length > 0 &&
      unavailable.length === 0 &&
      !invalidStepData &&
      !exitOpen &&
      !reviewOpen,
  });
  const [sensoryCueEnabled, setSensoryCueEnabled] = useState(false);
  const [lastSensoryStatus, setLastSensoryStatus] = useState<string | null>(null);
  const firedSensoryKeysRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    firedSensoryKeysRef.current.clear();
  }, [current?.stepId]);
  useEffect(() => {
    if (!sensoryCueEnabled) return;
    const stopSensory = () => silenceLiveSensoryCue();
    const onVisibility = () => {
      if (document.hidden || document.visibilityState === 'hidden') stopSensory();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', stopSensory);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', stopSensory);
      stopSensory();
    };
  }, [sensoryCueEnabled]);
  useEffect(() => {
    if (!sensoryCueEnabled || !current || exitOpen || reviewOpen) return;
    const stepId = current.stepId;
    const remSec = Math.ceil(clock.remainingMs / 1000);
    if (!clock.running) {
      if (clock.remainingMs === 0 && clock.elapsedMs > 0) {
        const doneKey = `${stepId}:step-complete`;
        if (!firedSensoryKeysRef.current.has(doneKey)) {
          firedSensoryKeysRef.current.add(doneKey);
          triggerLiveSensoryCue('step-complete');
          setLastSensoryStatus('전환 알림: 현재 순서 완료 차임·진동');
        }
      }
      return;
    }
    if (timing?.sides === 2 && secondSideLabel && phase === `수행 · ${secondSideLabel}`) {
      const sideKey = `${stepId}:side-switch`;
      if (!firedSensoryKeysRef.current.has(sideKey)) {
        firedSensoryKeysRef.current.add(sideKey);
        triggerLiveSensoryCue('side-switch');
        setLastSensoryStatus(`전환 알림: 반대쪽(${secondSideLabel}) 교대 차임·진동`);
      }
    } else if (phase.startsWith('수행') && (timing?.explanationSec ?? 0) > 0) {
      const activeKey = `${stepId}:phase-active`;
      if (!firedSensoryKeysRef.current.has(activeKey)) {
        firedSensoryKeysRef.current.add(activeKey);
        triggerLiveSensoryCue('phase-active');
        setLastSensoryStatus('전환 알림: 본 수행 구간 시작 차임·진동');
      }
    }
    if (remSec > 0 && remSec <= 10) {
      const warnKey = `${stepId}:countdown-10s`;
      if (!firedSensoryKeysRef.current.has(warnKey)) {
        firedSensoryKeysRef.current.add(warnKey);
        triggerLiveSensoryCue('countdown-10s');
        setLastSensoryStatus('전환 알림: 종료 10초 전 다음 세팅 예고');
      }
    }
  }, [
    sensoryCueEnabled,
    current,
    clock.running,
    clock.remainingMs,
    clock.elapsedMs,
    phase,
    timing?.sides,
    timing?.explanationSec,
    secondSideLabel,
    exitOpen,
    reviewOpen,
  ]);
  const [voiceCommandEnabled, setVoiceCommandEnabled] = useState(false);
  const [lastVoiceCommandStatus, setLastVoiceCommandStatus] = useState<string | null>(null);
  const speechRecognitionCtor =
    typeof window !== 'undefined'
      ? (((window as unknown as Record<string, unknown>).SpeechRecognition ??
          (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as
          | (new () => {
              lang: string;
              continuous: boolean;
              interimResults: boolean;
              onresult:
                | ((event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void)
                | null;
              onerror: ((event: { error?: string }) => void) | null;
              onend: (() => void) | null;
              start: () => void;
              stop: () => void;
              abort?: () => void;
            })
          | null)
      : null;
  const voiceCommandActionRef = useRef<(transcript: string) => void>(() => undefined);
  const dispatchParsedLiveCommand = (parsed: ParsedLiveCommand): boolean => {
    const prefix = parsed.source === 'voice' ? '음성 명령 실행' : '리모컨·단축키 실행';
    const suffix = ` (“${parsed.rawTrigger}”)`;
    switch (parsed.kind) {
      case 'pause': {
        if (clockRef.current.running) {
          toggleRunning();
        }
        setLastVoiceCommandStatus(`${prefix}: 일시정지${suffix}`);
        return true;
      }
      case 'resume': {
        if (!clockRef.current.running) {
          toggleRunning();
        }
        setLastVoiceCommandStatus(`${prefix}: 타이머 시작${suffix}`);
        return true;
      }
      case 'toggle-play': {
        toggleRunning();
        setLastVoiceCommandStatus(`${prefix}: ${parsed.labelKo}${suffix}`);
        return true;
      }
      case 'next-step': {
        if (clockRef.current.index === stepsRef.current.length - 1) {
          if (parsed.source === 'voice') {
            pauseForReview();
            setLastVoiceCommandStatus(`${prefix}: 마지막 구간 점검${suffix}`);
            return true;
          }
          return false;
        }
        selectStep(clockRef.current.index + 1);
        setLastVoiceCommandStatus(`${prefix}: ${parsed.labelKo}${suffix}`);
        return true;
      }
      case 'prev-step': {
        if (clockRef.current.index <= 0 && parsed.source === 'remote-key') {
          return false;
        }
        selectStep(Math.max(0, clockRef.current.index - 1));
        setLastVoiceCommandStatus(`${prefix}: ${parsed.labelKo}${suffix}`);
        return true;
      }
      case 'extend-15s': {
        extendStepBySeconds(15);
        setLastVoiceCommandStatus(`${prefix}: 15초 연장${suffix}`);
        return true;
      }
      case 'extend-30s': {
        extendStepBySeconds(30);
        setLastVoiceCommandStatus(`${prefix}: 30초 연장${suffix}`);
        return true;
      }
      case 'extend-60s': {
        addMinute();
        setLastVoiceCommandStatus(`${prefix}: 1분 추가${suffix}`);
        return true;
      }
      case 'trim-30s': {
        trimHalfMinute();
        setLastVoiceCommandStatus(`${prefix}: 30초 단축${suffix}`);
        return true;
      }
      case 'undo': {
        if (!undoRef.current) return false;
        undoLastStageAction();
        setLastVoiceCommandStatus(`${prefix}: 직전 조작 복구${suffix}`);
        return true;
      }
      case 'toggle-cuesheet': {
        setShowCueSheet((v) => !v);
        setLastVoiceCommandStatus(`${prefix}: 전체 큐시트 전환${suffix}`);
        return true;
      }
      case 'jump-main': {
        const mainIdx = stepsRef.current.findIndex(
          (st) =>
            !isRestStep(st) && st.blockCategory !== 'warmup' && st.blockCategory !== 'cooldown',
        );
        if (mainIdx < 0) return false;
        selectStep(mainIdx);
        setLastVoiceCommandStatus(`${prefix}: 본운동 구간 이동${suffix}`);
        return true;
      }
      case 'jump-cooldown': {
        const coolIdx = stepsRef.current.findIndex(
          (st) => !isRestStep(st) && st.blockCategory === 'cooldown',
        );
        if (coolIdx < 0) return false;
        selectStep(coolIdx);
        setLastVoiceCommandStatus(`${prefix}: 마무리 구간 이동${suffix}`);
        return true;
      }
      case 'toggle-tv-station-hud': {
        if (!tvWidescreenMode) {
          setTvWidescreenMode(true);
          setTvGroupStationGridOverride(true);
          setLastVoiceCommandStatus(`${prefix}: TV 전광판 4스테이션 HUD 펼치기${suffix}`);
        } else {
          const nextOpen = !tvGroupStationGridOpen;
          setTvGroupStationGridOverride(nextOpen);
          setLastVoiceCommandStatus(
            `${prefix}: TV 4스테이션 HUD ${nextOpen ? '펼치기' : '접기'}${suffix}`,
          );
        }
        return true;
      }
      case 'speak-next-spring': {
        return triggerInstantNextSpringTtsBriefing(prefix, suffix);
      }
    }
  };

  const triggerInstantNextSpringTtsBriefing = (sourcePrefixKo: string, suffixKo = ''): boolean => {
    const isRestPreview = currentIsRest && upcomingNonRest3dTargets.length > 0;
    const activeStepForHud = isRestPreview ? upcomingNonRest3dTargets[0]!.step : current;
    const activeExForHud = isRestPreview ? upcomingNonRest3dTargets[0]!.exercise : exercise;
    if (!activeStepForHud || !activeExForHud) return false;
    const upcomingTarget = isRestPreview
      ? upcomingNonRest3dTargets[1]
      : upcomingNonRest3dTargets[0];
    const hud = buildLiveStageTvGroupStationHudModel({
      activeStep: activeStepForHud,
      activeExercise: activeExForHud,
      upcomingStep: upcomingTarget?.step,
      upcomingExercise: upcomingTarget?.exercise,
      remainingSec: Math.ceil(clock.remainingMs / 1000),
      stationBundle: tvStationSetupBundle,
    });
    const briefingKo = buildLiveStageNextSpringVoiceBriefingKo(hud);
    const speechRes = speakLiveStageNextSpringBriefing(briefingKo);
    setLastSpringTtsBriefingKo(briefingKo);
    setSpringTtsTriggerCount((prev) => prev + 1);
    setLastVoiceCommandStatus(
      `${sourcePrefixKo}: ${briefingKo}${speechRes.spoken ? '' : ' (화면 자막 안내)'}${suffixKo}`,
    );
    return true;
  };

  useEffect(() => {
    voiceCommandActionRef.current = (rawTranscript: string) => {
      const normalized = rawTranscript.replace(/\s+/g, ' ').trim();
      if (!normalized) return;
      const parsed = parseLiveVoiceCommand(normalized);
      if (parsed && dispatchParsedLiveCommand(parsed)) {
        return;
      }
      setLastVoiceCommandStatus(
        `인식된 음성: “${normalized}” (시작·일시정지·다음·이전·15초/30초/1분 추가·4스테이션·다음 스프링 안내 지원)`,
      );
    };
  });
  const keyboardActionRef = useRef<(event: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    keyboardActionRef.current = (event: KeyboardEvent) => {
      if (
        exitOpen ||
        reviewOpen ||
        unavailable.length > 0 ||
        invalidStepData ||
        steps.length === 0 ||
        !current ||
        !timing ||
        (!exercise && !currentIsRest) ||
        movementKeys.length === 0
      ) {
        return;
      }
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const isInteractive = (node: EventTarget | Element | null) =>
        node instanceof Element &&
        Boolean(
          node.closest(
            'input, textarea, select, button, summary, a, dialog, [contenteditable="true"], [contenteditable=""]',
          ),
        );
      if (isInteractive(event.target) || isInteractive(document.activeElement)) return;
      if (tvWidescreenMode && tvBoard3dOpen) {
        const directPresetMap: Readonly<Record<string, AtelierCameraAnglePresetId>> = {
          '1': 'auto',
          '2': 'front',
          '3': 'side',
          '4': 'top',
        };
        const directAngle = directPresetMap[event.key];
        if (directAngle) {
          event.preventDefault();
          setTvBoard3dAngle(directAngle);
          return;
        }
        if (event.key === 'v' || event.key === 'V' || event.key === 'b' || event.key === 'B') {
          event.preventDefault();
          const cycleOrder: readonly AtelierCameraAnglePresetId[] = ['auto', 'front', 'side', 'top'];
          setTvBoard3dAngle((prev) => {
            const idx = cycleOrder.indexOf(prev);
            return cycleOrder[(idx + 1) % cycleOrder.length] ?? 'auto';
          });
          return;
        }
      }
      const parsed = parseLiveRemoteKey({ key: event.key, code: event.code });
      if (!parsed) return;
      if (parsed.kind === 'undo' && !undoRef.current) return;
      event.preventDefault();
      dispatchParsedLiveCommand(parsed);
    };
  });
  useEffect(() => {
    if (exitOpen || reviewOpen || unavailable.length > 0 || invalidStepData || steps.length === 0) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      keyboardActionRef.current(event);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [exitOpen, reviewOpen, unavailable.length, invalidStepData, steps.length]);
  const toggleVoiceCommand = () => {
    if (voiceCommandEnabled) {
      setVoiceCommandEnabled(false);
      setLastVoiceCommandStatus('핸즈프리 음성 명령을 껐습니다.');
      return;
    }
    if (typeof speechRecognitionCtor !== 'function') {
      setVoiceCommandEnabled(false);
      setLastVoiceCommandStatus(
        '이 브라우저는 음성 명령 인식(SpeechRecognition)을 지원하지 않습니다. 화면 터치 또는 키보드(Space/화살표)를 사용해 주세요.',
      );
      return;
    }
    setVoiceCommandEnabled(true);
    setLastVoiceCommandStatus(
      '핸즈프리 음성 명령 대기 중 · “시작”, “일시정지”, “다음”, “이전”, “1분 추가”, “큐시트”라고 말씀해 보세요.',
    );
  };
  useEffect(() => {
    if (!voiceCommandEnabled || typeof speechRecognitionCtor !== 'function') return;
    let active = true;
    let instance: InstanceType<typeof speechRecognitionCtor> | null = null;
    const stopInstance = () => {
      if (!instance) return;
      try {
        instance.onresult = null;
        instance.onerror = null;
        instance.onend = null;
        instance.stop();
      } catch {
        try {
          instance.abort?.();
        } catch {
          // Ignore cleanup errors.
        }
      }
      instance = null;
    };
    try {
      instance = new speechRecognitionCtor();
      instance.lang = 'ko-KR';
      instance.continuous = true;
      instance.interimResults = false;
      instance.onresult = (event) => {
        if (!active || !event?.results) return;
        const len = event.results.length;
        if (len <= 0) return;
        const lastResult = event.results[len - 1];
        const transcript = lastResult?.[0]?.transcript ?? '';
        if (transcript) {
          voiceCommandActionRef.current(transcript);
        }
      };
      instance.onerror = () => {
        if (!active) return;
        setVoiceCommandEnabled(false);
        setLastVoiceCommandStatus(
          '음성 명령 인식을 중단했습니다. 마이크 권한을 확인하거나 화면 터치를 사용해 주세요.',
        );
      };
      instance.start();
    } catch {
      queueMicrotask(() => {
        if (!active) return;
        setVoiceCommandEnabled(false);
        setLastVoiceCommandStatus(
          '음성 명령 인식을 시작하지 못했습니다. 마이크 권한을 확인하거나 화면 터치를 사용해 주세요.',
        );
      });
      return;
    }
    const handleVisibility = () => {
      if (document.hidden || document.visibilityState === 'hidden') {
        active = false;
        stopInstance();
        setVoiceCommandEnabled(false);
        setLastVoiceCommandStatus('화면이 숨겨져 핸즈프리 음성 명령을 자동으로 중지했습니다.');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      stopInstance();
    };
  }, [voiceCommandEnabled, speechRecognitionCtor]);
  useImperativeHandle(navigationRef, () => ({
    requestExit(destination, label) {
      const liveClock = clockRef.current;
      const liveSteps = stepsRef.current;
      const hasSessionData =
        liveClock.running ||
        liveClock.elapsedMs > 0 ||
        liveClock.completionOverrides ||
        JSON.stringify(liveSteps) !== JSON.stringify(activeSteps);
      if (!hasSessionData) return false;
      if (reviewOpen) {
        closeReview();
      }
      classVoice.pause();
      setExitTarget(destination);
      setRequestedDestinationLabel(label ?? null);
      applyClock((value) => ({
        ...sampleClock(value, Date.now(), durationsRef.current, autoAdvanceRef.current),
        running: false,
      }));
      setExitOpen(true);
      return true;
    },
  }));
  const totalMin = steps.reduce((sum, step) => sum + step.durationMin, 0);
  const remainingFollowingMs = durations
    .slice(clock.index + 1)
    .reduce((sum, stepMs) => sum + stepMs, 0);
  const remainingTotalPlanSec = Math.max(
    0,
    Math.ceil((clock.remainingMs + remainingFollowingMs) / 1000),
  );
  const plannedTiming = getSequenceDurations(steps);
  const trackedRestSec = steps.reduce(
    (sum, step, index) => sum + (isRestStep(step) ? (clock.elapsedByStep[index] ?? 0) / 1000 : 0),
    0,
  );
  const taughtStepIdsKey = steps
    .filter((step, index) => (clock.elapsedByStep[index] ?? 0) > 0 || checkedStepIds.has(step.stepId))
    .map((step) => step.stepId)
    .join('\u0000');
  const taughtStepIds = useMemo(
    () => (taughtStepIdsKey ? taughtStepIdsKey.split('\u0000') : []),
    [taughtStepIdsKey],
  );
  const plannedMovementStepCount = useMemo(
    () => steps.filter((step) => !isRestStep(step)).length,
    [steps],
  );
  const taughtMovementStepCount = useMemo(() => {
    if (!taughtStepIds.length) return 0;
    const taughtSet = new Set(taughtStepIds);
    return steps.filter((step) => !isRestStep(step) && taughtSet.has(step.stepId)).length;
  }, [steps, taughtStepIds]);
  const finishSessionAnalytics = useMemo(
    () =>
      computeSessionChainAndTransitionAnalytics({
        steps,
        exercisesById: exerciseMap,
        taughtStepIds: taughtStepIds.length > 0 ? taughtStepIds : undefined,
      }),
    [exerciseMap, steps, taughtStepIds],
  );
  const finishMatPoint = useMemo(
    () =>
      buildCoreBalance5MinMatPointFromRatios(
        {
          anteriorPct: finishSessionAnalytics.anteriorRatioPct,
          posteriorPct: finishSessionAnalytics.posteriorRatioPct,
        },
        { exercises },
      ),
    [
      exercises,
      finishSessionAnalytics.anteriorRatioPct,
      finishSessionAnalytics.posteriorRatioPct,
    ],
  );
  const copyFinish5MinHomeCareBrief = async () => {
    const todayLabelKo = new Date().toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    const titleKo = (session.title || activeTitle || '오늘 필라테스 수업').trim();
    const text = formatInstructor5MinMatClosingBriefKo({
      sequenceTitleKo: titleKo,
      dateLabelKo: todayLabelKo,
      point: finishMatPoint,
    });
    const ok = await copyTextToClipboardSafe(text);
    setFinishHomeCareCopied(true);
    setFinishHomeCareFallbackText(ok ? null : text);
    setFinishHomeCareStatusKo(
      ok
        ? taughtMovementStepCount > 0
          ? `실제 진행 ${taughtMovementStepCount}개 동작 기준 5분 매트 복습 안내문을 복사했습니다.`
          : `계획 ${plannedMovementStepCount}개 동작 기준 5분 매트 복습 안내문을 복사했습니다.`
        : '클립보드 권한이 제한되어 아래 미리보기 상자에 5분 매트 복습 안내문을 열었습니다.',
    );
  };
  const plannedStageAnalytics = useMemo(
    () => computeSessionChainAndTransitionAnalytics({ steps, exercisesById: exerciseMap }),
    [exerciseMap, steps],
  );
  const activeConsoleChainTag = useMemo(
    () =>
      current && !currentIsRest
        ? describeStepMuscleChainTag({
            exercise,
            blockCategory: current.blockCategory,
            isUnilateralHint: Boolean(current.sideMode) && current.sideMode !== 'together',
          })
        : null,
    [current, currentIsRest, exercise],
  );
  const logContext: TeachingLogContext = {
    actualDurationSec: Math.round(clock.elapsedMs / 1000),
    actualRestDurationSec: Math.round(trackedRestSec),
    stepsSnapshot: steps.map((step) => ({ ...step })),
    sequenceTitle: session.title,
    taughtStepIds,
    sessionAnalytics: finishSessionAnalytics,
  };

  useEffect(() => {
    if (reviewOpen) {
      void import('./LogSessionModal');
    }
  }, [reviewOpen]);

  const exitDialogs = (
    <>
      <LightDismissDialog
        open={reviewOpen}
        onBeforeClose={() => {
          onNavigationCancelled?.();
          return true;
        }}
        onClose={() => {
          if (reviewContentRef.current?.closest('dialog')?.open) return;
          setReviewTarget(null);
          setReviewOpen(false);
          resetFinishHomeCareCopyState();
        }}
        title="수업 진행을 마칠까요?"
        subtitle="기록하기 전에 실제 진행 내용을 확인해 주세요."
      >
        {reviewOpen ? (
          <>
        <div
          ref={reviewContentRef}
          className="teaching-finish-summary"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          <span>타이머가 진행된 시간</span>
          <strong>{formatSecondsToMMSS(clock.elapsedMs / 1000)}</strong>
          <p className="muted">
            일시정지를 제외한 타이머 시간입니다. 실제 수업 시간은 다음 기록 화면에서 수정할 수
            있어요.
          </p>
          <p>
            {clock.index + 1} / {steps.length}번째 동작에서 종료 · 계획 합계{' '}
            {Number(totalMin.toFixed(2))}분
          </p>
          <div
            data-testid="live-stage-finish-chain-efficiency-summary"
            data-anterior-pct={String(finishSessionAnalytics.anteriorRatioPct)}
            data-posterior-pct={String(finishSessionAnalytics.posteriorRatioPct)}
            data-efficiency-score={String(finishSessionAnalytics.transitionEfficiencyScore)}
            style={{
              marginTop: '8px',
              padding: '8px 10px',
              borderRadius: '8px',
              background: '#EEF3ED',
              color: '#1E4636',
              fontSize: '0.8125rem',
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            자동 집계 · {finishSessionAnalytics.summaryLineKo}
          </div>
          <div
            data-testid="live-stage-finish-homecare-5min-mat"
            data-chain-focus={finishMatPoint.focusKind}
            data-basis={taughtMovementStepCount > 0 ? 'executed-steps' : 'planned-fallback'}
            data-executed-movement-count={String(taughtMovementStepCount)}
            data-planned-movement-count={String(plannedMovementStepCount)}
            data-anterior-pct={String(finishMatPoint.anteriorPct)}
            data-posterior-pct={String(finishMatPoint.posteriorPct)}
            style={{
              marginTop: '6px',
              padding: '10px 12px',
              borderRadius: '8px',
              background: finishMatPoint.focusKind === 'balanced' ? '#FAF8F3' : '#FAF4EF',
              border: '1px solid rgba(30, 70, 54, 0.18)',
              color: '#1C1B18',
              fontSize: '0.78125rem',
              fontWeight: 500,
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
              }}
            >
              <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                  <strong
                    style={{
                      color: finishMatPoint.focusKind === 'balanced' ? '#1E4636' : '#9C4A32',
                    }}
                  >
                    귀가 전 5분 매트 복습 안내 · {finishMatPoint.shortSummaryPillKo}
                  </strong>
                  <span
                    data-testid="live-stage-finish-homecare-basis-pill"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      padding: '2px 7px',
                      borderRadius: '6px',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      background: '#EEF3ED',
                      color: '#1E4636',
                    }}
                  >
                    {taughtMovementStepCount > 0
                      ? `실제 진행 ${taughtMovementStepCount}/${plannedMovementStepCount}동작 기준`
                      : `계획 ${plannedMovementStepCount}동작 기준`}
                  </span>
                </div>
                <span
                  style={{
                    display: 'block',
                    marginTop: '3px',
                    fontSize: '0.75rem',
                    color: '#3F3A32',
                  }}
                >
                  {finishMatPoint.routineTitleKo} (연결 매트 동작:{' '}
                  {finishMatPoint.matchedMatExerciseNameKo})
                </span>
              </div>
              <button
                type="button"
                className="btn-secondary"
                data-testid="live-stage-finish-copy-homecare-btn"
                data-copied={String(finishHomeCareCopied)}
                data-basis={taughtMovementStepCount > 0 ? 'executed-steps' : 'planned-fallback'}
                aria-label="방금 진행한 수업 기준 5분 매트 복습 안내 복사"
                style={{
                  minHeight: '44px',
                  minWidth: '44px',
                  padding: '8px 12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                  wordBreak: 'keep-all',
                }}
                onClick={() => {
                  void copyFinish5MinHomeCareBrief();
                }}
              >
                {finishHomeCareCopied ? (
                  <Check size={15} aria-hidden="true" />
                ) : (
                  <Copy size={15} aria-hidden="true" />
                )}
                <span>{finishHomeCareCopied ? '5분 복습 복사됨' : '5분 복습 복사'}</span>
              </button>
            </div>
            {finishHomeCareStatusKo && (
              <p
                role="status"
                data-testid="live-stage-finish-homecare-copy-status"
                style={{
                  margin: '6px 0 0',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: '#1E4636',
                }}
              >
                {finishHomeCareStatusKo}
              </p>
            )}
            {finishHomeCareFallbackText && (
              <textarea
                readOnly
                rows={4}
                data-testid="live-stage-finish-homecare-copy-preview"
                aria-label="수업 종료 요약 5분 매트 복습 안내문 미리보기"
                value={finishHomeCareFallbackText}
                style={{
                  width: '100%',
                  marginTop: '6px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(30, 70, 54, 0.22)',
                  background: '#FFFFFF',
                  color: '#1C1B18',
                  fontSize: '0.75rem',
                  lineHeight: 1.45,
                  resize: 'vertical',
                }}
              />
            )}
          </div>
          {reviewTarget && <p>기록을 마친 뒤 이동할 화면: {targetLabel(reviewTarget)}</p>}
        </div>
        <div className="teaching-form-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              onNavigationCancelled?.();
              closeReview();
            }}
          >
            계속 확인하기
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              if (requiresRecoveryChoice()) {
                closeReview();
                return;
              }
              const destination = reviewTarget;
              const targetSequenceId = session.id || activeSequenceId || 'draft-live-session';
              recordingRequested.current = true;
              closeReview();
              if (destination) onOpenLogModal(targetSequenceId, logContext, destination);
              else onOpenLogModal(targetSequenceId, logContext);
            }}
          >
            <Check size={16} strokeWidth={1.5} /> 검토하고 기록하기
          </button>
        </div>
        <button
          type="button"
          className="teaching-log-link"
          onClick={() => {
            const destination = reviewTarget ?? 'workbench';
            clearSessionRecovery();
            closeReview();
            navigate(destination);
          }}
        >
          {reviewTarget ? '기록 없이 선택한 화면으로 이동' : '기록 없이 계획으로 돌아가기'}
        </button>
          </>
        ) : (
          <div ref={reviewContentRef} />
        )}
      </LightDismissDialog>
      <LightDismissDialog
        open={exitOpen}
        onBeforeClose={() => {
          onNavigationCancelled?.();
          return true;
        }}
        onClose={() => {
          if (exitContentRef.current?.closest('dialog')?.open) return;
          setExitTarget(null);
          setExitOpen(false);
        }}
        title="수업 화면을 나갈까요?"
        subtitle="진행 중인 타이머는 일시정지되었습니다."
      >
        <p ref={exitContentRef}>기록하지 않고 나가면 이번 타이머 진행 시간은 보관되지 않아요.</p>
        {exitTarget && <p>이동할 화면: {targetLabel(exitTarget)}</p>}
        <div className="teaching-form-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              onNavigationCancelled?.();
              closeExit();
            }}
          >
            수업 화면 유지
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setReviewTarget(exitTarget);
              resetFinishHomeCareCopyState();
              closeExit();
              setReviewOpen(true);
            }}
          >
            종료 내용 검토
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              const destination = exitTarget ?? 'workbench';
              clearSessionRecovery();
              closeExit();
              navigate(destination);
            }}
          >
            기록 없이 나가기
          </button>
        </div>
      </LightDismissDialog>
    </>
  );
  if (unavailable.length > 0)
    return (
      <>
        <section className="panel teaching-empty" aria-label="수업 동작 정보 필요">
          <Flag size={32} />
          <h1 id="workspace-main-heading" tabIndex={-1}>
            동작 정보를 확인해 주세요
          </h1>
          <p>
            현재 구성에서 찾을 수 없거나 형식이 올바르지 않은 동작이 {unavailable.length}개
            있습니다. 해당 동작을 다시 추가하거나 수업안에서 빼 주세요.
          </p>
          <p className="muted">
            강사가 출처·기구·난이도·설명과 전체 수업의 적합성을 확인해야 합니다. 앱은 개인별
            안전성을 판단하지 않습니다.
          </p>
          <div className="button-row">
            <button className="btn-primary" onClick={() => setActiveTab('atlas')}>
              동작 정보로 이동
            </button>
            <button className="btn-secondary" onClick={() => setActiveTab('workbench')}>
              계획으로 돌아가기
            </button>
          </div>
        </section>
        {exitDialogs}
      </>
    );

  if (invalidStepData)
    return (
      <>
        <section className="panel teaching-empty" aria-label="수업 항목 정보 확인">
          <Flag size={32} />
          <h1 id="workspace-main-heading" tabIndex={-1}>
            수업 항목 정보를 확인해 주세요
          </h1>
          <p>
            항목 식별자가 겹치거나 시간 형식이 올바르지 않습니다. 해당 항목을 다시 추가해 주세요.
            같은 동작을 서로 다른 항목으로 반복하는 것은 가능합니다.
          </p>
          <button type="button" className="btn-primary" onClick={() => setActiveTab('workbench')}>
            계획으로 돌아가기
          </button>
        </section>
        {exitDialogs}
      </>
    );

  if (!current || !timing || (!exercise && !currentIsRest) || movementKeys.length === 0)
    return (
      <>
        <div className="panel teaching-empty">
          <Flag size={32} />
          <h1 id="workspace-main-heading" tabIndex={-1}>
            진행할 동작이 없어요
          </h1>
          <p className="muted">계획에서 동작을 추가하거나 삭제된 동작을 교체해 주세요.</p>
          <button type="button" className="btn-primary" onClick={() => setActiveTab('workbench')}>
            계획으로 돌아가기
          </button>
        </div>
        {exitDialogs}
      </>
    );

  const progress = Math.min(
    100,
    Math.max(0, (1 - clock.remainingMs / durations[clock.index]) * 100),
  );
  const block = CANONICAL_BLOCK_BY_CATEGORY.get(current.blockCategory);
  const nextTaskLabel = next
    ? isRestStep(next)
      ? '중간 휴식 진행'
      : `${nextExercise?.nameKo ?? '다음 동작'} 준비`
    : '마무리 후 종료 · 기록';

  const currentSpringRaw = (current.customSpringOverride || exercise?.springs || '').trim();
  const currentBoxRaw =
    exercise && !currentIsRest && exercise.box !== 'none' ? BOX_LABELS[exercise.box] : '';
  const currentSetupQuickSummary = [currentSpringRaw, currentBoxRaw].filter(Boolean).join(' · ');

  const nextSpring = nextExercise ? (next?.customSpringOverride || nextExercise.springs || '').trim() : '';
  const nextSetupGlance = nextExercise
    ? [
        APPARATUS_LABELS[nextExercise.apparatus].ko,
        nextSpring === 'Bodyweight' ? '맨몸' : nextSpring,
        nextExercise.box !== 'none' ? BOX_LABELS[nextExercise.box] : '',
      ].filter(Boolean).join(' · ')
    : '';

  const nextStartArtwork = next && !isRestStep(next) && nextExercise && hasDirectExerciseArtwork(nextExercise)
    ? getExerciseArtworkFrame(nextExercise, 'start')
    : undefined;

  const isStepCompleted = !clock.running && clock.remainingMs === 0;
  const isPausedMidStep = !clock.running && clock.elapsedMs > 0 && clock.remainingMs > 0;
  const isLastStep = clock.index === steps.length - 1;
  const showNextActionBar =
    isStepCompleted || isPausedMidStep || (isLastStep && clock.elapsedMs > 0);

  return (
    <div
      ref={boardRef}
      className={`teaching-stage live-stage live-stage-shell ${tvWidescreenMode ? 'is-tv-widescreen' : ''} ${standMode ? 'is-stand-mode' : ''} ${highContrast ? 'teaching-high-contrast' : ''} ${clock.running ? 'is-stage-running' : ''} ${liveChromeOpen ? 'is-chrome-open' : 'is-chrome-collapsed'}`.trim()}
      data-presentation={presentationMode}
      data-tv-widescreen={tvWidescreenMode ? 'true' : undefined}
      data-stand-mode={standMode ? 'true' : undefined}
      data-stage-running={clock.running ? 'true' : undefined}
    >
      {pendingRecovery && sameRecoveryOwner && (
        <section className="panel teaching-recovery-notice" aria-label="중단된 수업 복구">
          <strong>이 탭에서 중단된 수업이 있어요</strong>
          <p>
            {pendingRecovery.clock.index + 1}번째 순서 · 진행{' '}
            {formatSecondsToMMSS(pendingRecovery.clock.elapsedMs / 1000)}. 복구해도 타이머와 음성은
            자동 시작하지 않습니다. 탭을 닫거나 다른 기기에서는 복구되지 않을 수 있어요.
          </p>
          <div className="button-row">
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                const recovered = readTeachingRecovery(
                  recoveryIdentity.key,
                  recoveryIdentity.fingerprint,
                );
                if (!recovered || recoveryIdentity.owner !== getActiveWorkspaceOwner()) {
                  setRecoveryStatus(
                    '복구 자료가 변경되었거나 만료되었습니다. 새로 시작을 선택해 주세요.',
                  );
                  return;
                }
                classVoice.pause();
                applySteps(() => recovered.steps.map((step) => ({ ...step })));
                applyClock(() => ({
                  ...recovered.clock,
                  elapsedByStep: { ...recovered.clock.elapsedByStep },
                  running: false,
                  sampledAt: Date.now(),
                }));
                applyUndo(null);
                pendingRecoveryRef.current = null;
                setPendingRecovery(null);
                setRecoveryStatus(
                  '중단 지점을 일시정지 상태로 복구했습니다. 계속하려면 아래 재생 버튼을 눌러 주세요.',
                );
              }}
            >
              중단 지점 복구
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                if (recoveryIdentity.owner !== getActiveWorkspaceOwner()) return;
                clearTeachingRecovery(recoveryIdentity.key);
                applySteps(() => JSON.parse(recoveryIdentity.originalSteps) as SequenceStep[]);
                applyClock(() => ({
                  index: 0,
                  remainingMs: durationsRef.current[0] ?? 0,
                  elapsedMs: 0,
                  elapsedByStep: {},
                  running: false,
                  sampledAt: Date.now(),
                }));
                applyUndo(null);
                pendingRecoveryRef.current = null;
                setPendingRecovery(null);
                setRecoveryStatus(
                  '이전 중단 지점을 지우고 새 수업을 준비합니다. 타이머는 아직 시작하지 않았습니다.',
                );
              }}
            >
              중단 기록 버리고 새로 시작
            </button>
          </div>
        </section>
      )}
      {recoveryStatus && sameRecoveryOwner && (
        <p role="status" className="muted">
          {recoveryStatus}
        </p>
      )}
      <button
        type="button"
        className="pf-live-chrome-toggle"
        data-testid="live-stage-chrome-toggle"
        aria-expanded={liveChromeOpen}
        aria-controls="live-stage-chrome"
        onClick={() => setLiveChromeOpen((value) => !value)}
      >
        {liveChromeOpen ? '수업 도구 접기' : '수업 도구 열기'}
      </button>
      <div id="live-stage-chrome" className="pf-live-chrome">
      <header className="teaching-stage-header">
        <div>
          <button type="button" className="teaching-back" onClick={pauseForExit}>
            <ArrowLeft size={16} strokeWidth={1.5} />
            계획으로
          </button>
          <div className="teaching-stage-kicker-row">
            <span className="eyebrow">
              실제 수업 진행
            </span>
            <span
              className={`teaching-live-pill ${clock.running ? 'is-live' : ''}`.trim()}
              data-testid="live-stage-status-pill"
            >
              <i aria-hidden="true" />
              {clock.running ? '진행 중' : isPausedMidStep ? '일시정지' : '진행 대기'}
            </span>
          </div>
          <h1 id="workspace-main-heading" tabIndex={-1}>
            {session.title}
          </h1>
          <p className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
            계획 {Number(totalMin.toFixed(2))}분 · 타이머 진행{' '}
            <strong>{formatSecondsToMMSS(clock.elapsedMs / 1000)}</strong>{' '}
            <span>일시정지 시간 제외</span>
            <span
              className="teaching-remaining-plan-pill"
              data-testid="live-stage-remaining-class-time"
            >
              남은 수업 {formatSecondsToMMSS(remainingTotalPlanSec)}
            </span>
          </p>
          {restoredFromReload && (
            <div
              className="teaching-reload-recovery-banner"
              role="status"
              data-testid="live-stage-reload-recovery-banner"
            >
              <span>
                새로고침 전 진행 위치({clock.index + 1}번 · 경과{' '}
                {formatSecondsToMMSS(clock.elapsedMs / 1000)})를 일시정지 상태로 복구했습니다. 원본
                수업 계획은 변경되지 않았습니다.
              </span>
              <button
                type="button"
                className="btn-secondary"
                data-testid="live-stage-reset-from-start"
                onClick={() => {
                  const freshSteps = activeSteps.map((st) => ({ ...st }));
                  const freshDurations = computeStepDurationsMs(freshSteps);
                  clearSessionRecovery();
                  recoveryFinished.current = false;
                  setRestoredFromReload(false);
                  applyUndo(null);
                  applySteps(() => freshSteps);
                  applyClock(() => ({
                    index: 0,
                    remainingMs: freshDurations[0] ?? 0,
                    elapsedMs: 0,
                    running: false,
                    sampledAt: Date.now(),
                    elapsedByStep: {},
                  }));
                }}
              >
                <RotateCcw size={15} strokeWidth={1.5} aria-hidden="true" /> 처음부터 다시 시작
              </button>
            </div>
          )}
          <TeachingScheduleContext
            context={sameRecoveryOwner ? scheduleContext : undefined}
            steps={steps}
            schedule={instructorSchedule}
            exercises={exercises}
          />
          <details className="teaching-time-details" style={{ fontVariantNumeric: 'tabular-nums' }}>
            <summary>운동·휴식 시간 상세</summary>
            <p className="muted">
              계획 운동 {formatSecondsToMMSS(plannedTiming.exerciseSec)} · 휴식{' '}
              {formatSecondsToMMSS(plannedTiming.restSec)} · 휴식은 전체 수업 시간에 포함됩니다.
            </p>
            <p className="muted">
              타이머 운동{' '}
              {formatSecondsToMMSS(Math.max(0, clock.elapsedMs / 1000 - trackedRestSec))} · 휴식{' '}
              {formatSecondsToMMSS(trackedRestSec)}
            </p>
            <p className="muted">
              새로고침하면 일시정지 상태로 복구됩니다.
            </p>
          </details>
        </div>
        <div className="teaching-stage-utility">
          <button
            type="button"
            className="icon-btn"
            aria-label="수업 화면 고대비"
            aria-pressed={highContrast}
            onClick={() => setHighContrast((value) => !value)}
          >
            <Contrast size={18} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            className="icon-btn teaching-fullscreen"
            aria-label="수업 화면 전체 화면"
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
              else void boardRef.current?.requestFullscreen?.().catch(() => undefined);
            }}
          >
            <Expand size={18} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            className="btn-secondary"
            data-testid="live-stage-checklist-toggle"
            aria-expanded={checklistOpen}
            aria-controls={checklistOpen ? 'live-stage-checklist' : undefined}
            onClick={() => setChecklistOpen((value) => !value)}
          >
            진행 체크표 ({checkedStepIds.size}/{steps.length})
          </button>
          <button
            type="button"
            className="btn-secondary"
            aria-expanded={showCueSheet}
            onClick={() => setShowCueSheet((value) => !value)}
          >
            {showCueSheet ? '큐시트 닫기' : '큐시트 보기'}
          </button>
          <button type="button" className="btn-secondary" onClick={pauseForReview}>
            <Flag size={16} strokeWidth={1.5} />
            종료 / 기록
          </button>
        </div>
      </header>
      <div className="teaching-presentation-switch" role="group" aria-label="진행 화면 보기">
        <span>진행 화면</span>
        <button
          type="button"
          aria-pressed={presentationMode === 'focused'}
          onClick={() => applyPresentationMode('focused')}
        >
          집중 진행
        </button>
        <button
          type="button"
          aria-pressed={presentationMode === 'reference'}
          onClick={() => applyPresentationMode('reference')}
        >
          자료 함께 보기
        </button>
        <button
          type="button"
          data-testid="live-stage-stand-mode-toggle"
          aria-pressed={standMode}
          onClick={() => {
            triggerSubtleHapticPulse(20);
            setStandMode((prev) => !prev);
          }}
        >
          거치대 뷰
        </button>
        <button
          type="button"
          data-testid="live-stage-ai-coach-toggle"
          aria-pressed={aiCoachOpen}
          onClick={() => setAiCoachOpen(true)}
        >
          <Activity size={14} strokeWidth={1.6} aria-hidden="true" /> 자세 확인
        </button>
        <button
          type="button"
          data-testid="live-stage-tele-copilot-toggle"
          aria-pressed={teleCoPilotOpen}
          onClick={() => setTeleCoPilotOpen(true)}
        >
          <Video size={14} strokeWidth={1.6} aria-hidden="true" /> 원격 수업
        </button>
        <button
          type="button"
          data-testid="live-stage-pose-mirror-toggle"
          aria-pressed={poseMirrorOpen}
          onClick={() => setPoseMirrorOpen(true)}
        >
          정렬 거울
        </button>
        <button
          type="button"
          data-testid="live-stage-dual-screen-toggle"
          aria-pressed={dualScreenOpen}
          onClick={() => setDualScreenOpen(true)}
        >
          듀얼 화면 · NFC
        </button>
        <button
          type="button"
          data-testid="live-stage-voice-coach-toggle"
          aria-pressed={voiceCoachOpen}
          onClick={() => setVoiceCoachOpen(true)}
        >
          티칭 코치
        </button>
        <button
          type="button"
          data-testid="live-stage-feedback-card-toggle"
          aria-pressed={feedbackCardOpen}
          onClick={() => setFeedbackCardOpen(true)}
        >
          피드백 카드
        </button>
        <button
          type="button"
          data-testid="live-stage-tv-mode-toggle"
          aria-pressed={tvWidescreenMode}
          onClick={() => setTvWidescreenMode((prev) => !prev)}
        >
          TV 와이드 모드
        </button>
        {tvWidescreenMode && (
          <button
            type="button"
            data-testid="live-stage-tv-switch-3d-toggle"
            aria-pressed={tvBoard3dOpen}
            onClick={() => setTvBoard3dOpen((prev) => !prev)}
          >
            전광판 3D
          </button>
        )}
        <button
          type="button"
          data-testid="live-stage-glb-pip-toggle"
          aria-pressed={glbPipOpen}
          onClick={() => setGlbPipOpen((prev) => !prev)}
        >
          3D 기구 PIP
        </button>
        <span
          data-testid="live-stage-console-chain-efficiency-pill"
          data-active-chain={activeConsoleChainTag?.chainKind ?? 'rest'}
          data-anterior-pct={String(plannedStageAnalytics.anteriorRatioPct)}
          data-posterior-pct={String(plannedStageAnalytics.posteriorRatioPct)}
          data-efficiency-score={String(plannedStageAnalytics.transitionEfficiencyScore)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '4px 10px',
            borderRadius: '999px',
            background:
              activeConsoleChainTag?.chainKind === 'anterior' ? '#FAF4EF' : '#EEF3ED',
            color: activeConsoleChainTag?.chainKind === 'anterior' ? '#9C4A32' : '#1E4636',
            fontSize: '0.76rem',
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {activeConsoleChainTag ? `${activeConsoleChainTag.shortTagKo} · ` : '휴식 · '}전·후면{' '}
          {plannedStageAnalytics.anteriorRatioPct}:{plannedStageAnalytics.posteriorRatioPct} · 전환
          효율 {plannedStageAnalytics.transitionEfficiencyScore}점
        </span>
      </div>
      </div>
      <div
        className="teaching-step-progress-banner"
        data-testid="live-stage-step-progress"
        aria-label="현재 동작 진행 및 다음 할 일"
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        <strong className="teaching-step-progress-count">
          현재 동작 {clock.index + 1} / 전체 {steps.length}
        </strong>
        <span className="teaching-meta-dot" aria-hidden="true">
          ·
        </span>
        <span className="teaching-step-progress-next">다음 할 일: {nextTaskLabel}</span>
        {steps.length > 1 && (
          <div className="teaching-phase-jump-bar" role="group" aria-label="구간 빠른 이동">
            {(
              [
                {
                  key: 'warmup',
                  label: '준비',
                  index: steps.findIndex((st) => !isRestStep(st) && st.blockCategory === 'warmup'),
                },
                {
                  key: 'main',
                  label: '본운동',
                  index: steps.findIndex(
                    (st) =>
                      !isRestStep(st) &&
                      st.blockCategory !== 'warmup' &&
                      st.blockCategory !== 'cooldown',
                  ),
                },
                {
                  key: 'cooldown',
                  label: '마무리',
                  index: steps.findIndex(
                    (st) => !isRestStep(st) && st.blockCategory === 'cooldown',
                  ),
                },
              ] as const
            )
              .filter((phaseItem) => phaseItem.index >= 0)
              .map((phaseItem) => (
                <button
                  key={phaseItem.key}
                  type="button"
                  className={`teaching-phase-jump-chip ${
                    clock.index === phaseItem.index ? 'is-active' : ''
                  }`}
                  onClick={() => selectStep(phaseItem.index)}
                  aria-label={`${phaseItem.label} 구간 첫 동작(${phaseItem.index + 1}번)으로 이동`}
                >
                  {phaseItem.label} ({phaseItem.index + 1}번)
                </button>
              ))}
          </div>
        )}
      </div>
      {checklistOpen && (
        <section
          className="pf-stage-checklist-drawer"
          data-testid="live-stage-checklist-drawer"
          id="live-stage-checklist"
          aria-label="실시간 수업 진행 체크표"
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <strong>동작별 완료 확인</strong>
            <div className="pf-stage-checklist-sections">
              {stageSectionSummaries.map((sec) => (
                <button
                  key={sec.role}
                  type="button"
                  className="pf-routine-tag-chip pf-routine-tag-chip--compact"
                  aria-label={`${sec.labelKo} 구간으로 이동 · ${sec.stepCount}개 중 ${sec.completedCount}개 완료`}
                  disabled={clock.index === sec.firstStepIndex}
                  onClick={() => selectStep(sec.firstStepIndex)}
                >
                  {sec.labelKo} {sec.completedCount}/{sec.stepCount}
                </button>
              ))}
            </div>
          </div>
          <div className="pf-stage-checklist-items">
            {steps.map((stepItem, idx) => {
              const exItem = !isRestStep(stepItem)
                ? exerciseMap.get(stepItem.exerciseId)
                : undefined;
              const titleKo = isRestStep(stepItem) ? '중간 휴식' : (exItem?.nameKo ?? '동작');
              const isChecked = checkedStepIds.has(stepItem.stepId);
              const isCurrent = idx === clock.index;
              return (
                <div
                  key={stepItem.stepId}
                  className={`pf-stage-checklist-row ${isCurrent ? 'is-current' : ''} ${
                    isChecked ? 'is-checked' : ''
                  }`}
                >
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      minHeight: '44px',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      aria-label={`${idx + 1}번 ${titleKo} 완료 표시`}
                      onChange={(e) => {
                        if (requiresRecoveryChoice()) return;
                        const checked = e.target.checked;
                        applyClock((value) => {
                          const overrides = { ...value.completionOverrides };
                          const timedToEnd = (value.elapsedByStep[idx] ?? 0) >= durations[idx];
                          if (timedToEnd === checked) delete overrides[stepItem.stepId];
                          else overrides[stepItem.stepId] = checked;
                          return {
                            ...value,
                            completionOverrides: Object.keys(overrides).length ? overrides : undefined,
                          };
                        });
                      }}
                    />
                    <strong>
                      {String(idx + 1).padStart(2, '0')}. {titleKo}
                    </strong>
                  </label>
                  <button
                    type="button"
                    className="flow-text-button"
                    disabled={isCurrent}
                    onClick={() => selectStep(idx)}
                  >
                    {isCurrent ? '현재 진행 중' : '이 순서로 이동'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
      {showCueSheet && (
        <section className="panel teaching-cue-sheet-panel" aria-label="수업 진행 큐시트">
          <ClassCueSheetPreview
            sourceInput={{
              title: session.title,
              steps,
              exercises,
              targetMinutes: activeTargetMinutes,
            }}
            initialStepIndex={clock.index}
          />
        </section>
      )}
      <LiveStageMobileSubPageToggle stepCount={steps.length} />
      <div className="teaching-stage-layout">
        <section
          className={`panel teaching-current-panel ${currentIsRest ? 'is-rest' : ''} ${
            isPausedMidStep ? 'is-paused' : ''
          }`.trim()}
          aria-label={currentIsRest ? '현재 휴식' : '현재 동작'}
        >
          <div
            data-testid="live-stage-timer-touch-zone"
            className={`teaching-timer-area pf-p09-timer-hero ${
              clock.running && clock.remainingMs > 0 && clock.remainingMs <= 10000
                ? 'is-final-countdown'
                : ''
            }`.trim()}
            onPointerDown={(event) => {
              if (event.pointerType !== 'touch') return;
              if (
                event.target instanceof HTMLElement &&
                event.target.closest('button,a,input,select,textarea,summary')
              ) {
                return;
              }
              timerSwipeRef.current = {
                active: true,
                startX: event.clientX,
                startY: event.clientY,
              };
            }}
            onPointerUp={(event) => {
              if (!timerSwipeRef.current.active || event.pointerType !== 'touch') return;
              timerSwipeRef.current.active = false;
              const dx = event.clientX - timerSwipeRef.current.startX;
              const dy = event.clientY - timerSwipeRef.current.startY;
              if (Math.abs(dx) >= 64 && Math.abs(dx) > Math.abs(dy) * 1.6) {
                if (dx < 0 && clockRef.current.index < stepsRef.current.length - 1) {
                  selectStep(clockRef.current.index + 1);
                } else if (dx > 0 && clockRef.current.index > 0) {
                  selectStep(clockRef.current.index - 1);
                }
              }
            }}
            onPointerCancel={() => {
              timerSwipeRef.current.active = false;
            }}
          >
            <span
              className="teaching-timer-eyebrow"
              style={{
                display: 'block',
                fontSize: '0.75rem',
                fontWeight: 500,
                letterSpacing: '0',
                opacity: 0.82,
                marginBottom: 4,
              }}
            >
              현재 동작 타이머
            </span>
            <span
              className={`teaching-timer-status ${clock.running ? 'running' : ''} ${
                isPausedMidStep ? 'paused' : ''
              } ${isStepCompleted ? 'completed' : ''}`.trim()}
              role="status"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              ● {String(clock.index + 1).padStart(2, '0')}/{String(steps.length).padStart(2, '0')}
              단계 ·{' '}
              {clock.running
                ? '진행 중'
                : clock.remainingMs === 0
                  ? '항목 시간 완료'
                  : clock.elapsedMs === 0
                    ? '준비되면 시작하세요'
                    : '일시정지'}
              <span> · {phase}</span>
            </span>
            <div className="pf-live-stage-heading-row">
              <h2 className="teaching-current-name pf-p09-hero-title">
                {currentIsRest ? '휴식' : exercise?.nameKo}
              </h2>
              {!currentIsRest && exercise && (
                <span
                  className={`pf-difficulty-badge pf-live-stage-diff is-${formatDifficultyMeta(exercise.level).tone}`}
                  aria-label={formatDifficultyMeta(exercise.level).ariaLabel}
                >
                  {formatDifficultyMeta(exercise.level).fullLabel}
                </span>
              )}
            </div>
            <div
              className="teaching-timer-digits"
              role="timer"
              aria-live="off"
              aria-label={`${currentIsRest ? '현재 휴식' : '현재 동작'} 남은 시간`}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formatSecondsToMMSS(Math.ceil(clock.remainingMs / 1000))}
            </div>
            <p className="teaching-timer-sub" style={{ fontVariantNumeric: 'tabular-nums' }}>
              남은 전체 수업 {formatSecondsToMMSS(remainingTotalPlanSec)}
              {currentSpringRaw
                ? ` · ${currentSpringRaw === 'Bodyweight' ? '맨몸' : currentSpringRaw}`
                : ''}
            </p>
            <div className="teaching-next-glance" data-testid="live-stage-timer-next-glance">
              <div className="teaching-next-glance__copy">
                <span>{next ? '다음 순서' : '마지막 순서'}</span>
                <strong>
                  {next
                    ? isRestStep(next) ? '중간 휴식' : (nextExercise?.nameKo ?? '동작 정보 확인 필요')
                    : '수업 종료 및 기록'}
                </strong>
                {next && isRestStep(next) ? (
                  <small>{formatSecondsToMMSS(getStepTiming(next).totalSec)}</small>
                ) : nextSetupGlance ? <small>{nextSetupGlance}</small> : null}
              </div>
              {nextStartArtwork && (
                <img
                  src={nextStartArtwork.src}
                  className="teaching-next-glance__art"
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width={nextStartArtwork.width}
                  height={nextStartArtwork.height}
                />
              )}
            </div>
            <details
              className="teaching-presentation-details teaching-secondary-timing"
              data-presentation-disclosure
              open={presentationMode === 'reference'}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              <summary>이 동작 시간 구성</summary>
              <div className="teaching-timing-breakdown">
                <span>전체 {formatSecondsToMMSS(timing.totalSec)}</span>
                {!currentIsRest && (
                  <>
                    <span>설명 {timing.explanationSec}초</span>
                    <span>수행 {formatSecondsToMMSS(timing.movementSec)}</span>
                    {timing.sides === 2 && (
                      <span>
                        한쪽 {Number.isInteger(timing.perSideSec) ? '' : '약 '}
                        {formatSideSeconds(timing.perSideSec)}
                      </span>
                    )}
                    <span>전환 {timing.transitionSec}초</span>
                  </>
                )}
              </div>
            </details>
            {!currentIsRest && exercise?.breathPattern && (
              <p
                className="teaching-breath-glance-pill"
                data-testid="live-stage-breath-callout"
              >
                호흡 · {exercise.breathPattern}
              </p>
            )}
            <div
              className="teaching-timer-progress"
              role="progressbar"
              aria-label="현재 동작 진행"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
          </div>
          <div className="teaching-current-meta" style={{ fontVariantNumeric: 'tabular-nums' }}>
            <span>
              {String(clock.index + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
              <span className="teaching-meta-dot">·</span>
              {currentIsRest ? '중간 휴식' : (block?.nameKo ?? '수업 동작')}
            </span>
            <span data-testid="live-stage-current-setup-summary">
              {exercise && !currentIsRest
                ? `${APPARATUS_LABELS[exercise.apparatus].ko} · ${POSITION_LABELS[exercise.bodyPosition].ko}${
                    currentSetupQuickSummary ? ` · ${currentSetupQuickSummary}` : ''
                  }`
                : '전체 수업 시간에 포함'}
            </span>
          </div>
          {glbPipOpen && (
            <Suspense fallback={<p role="status">3D 기구 PIP 뷰어를 여는 중…</p>}>
              <LazyLiveStageGlbMotionPip
                currentStep={current}
                currentExercise={exercise}
                currentIsRest={currentIsRest}
                nextStep={next}
                nextExercise={nextExercise}
                upcomingTargets={upcomingNonRest3dTargets}
                stepIndex={clock.index}
                totalSteps={steps.length}
                stageRunning={clock.running}
                stagePhaseKo={phase}
                reformerBrand={reformerBrand}
                onClose={() => setGlbPipOpen(false)}
              />
            </Suspense>
          )}
          {tvWidescreenMode &&
            (() => {
              const isTvRestPreview =
                currentIsRest && !!next && !isRestStep(next) && !!nextExercise;
              const tvTargetExercise = !currentIsRest
                ? exercise
                : isTvRestPreview
                  ? nextExercise
                  : undefined;
              const tvTargetStep = !currentIsRest ? current : isTvRestPreview ? next : undefined;
              if (!tvTargetExercise) return null;
              const tvTargetSpringRaw = (
                tvTargetStep?.customSpringOverride ||
                tvTargetExercise.springs ||
                ''
              ).trim();
              const activeLayer = tvTargetStep?.selectedLayer ?? 'standard';
              const layerLabelKo =
                activeLayer === 'easy'
                  ? '완화 레이어'
                  : activeLayer === 'hard'
                    ? '심화 레이어'
                    : '기본 레이어';
              const layerGuideKo = tvTargetExercise.layers[activeLayer]?.trim() ?? '';
              const primaryCoachCue = isTvRestPreview
                ? `휴식 구간 · 다음 동작(${tvTargetExercise.nameKo}) 기구·스프링 세팅을 미리 확인해 주세요.`
                : current?.instructorNote?.trim() ||
                  tvTargetExercise.cues[0] ||
                  '정렬과 호흡 리듬을 일정하게 유지하세요.';
              const activePhaseSlot: 'start' | 'middle' | 'end' = isTvRestPreview
                ? 'start'
                : progress < 34
                  ? 'start'
                  : progress < 68
                    ? 'middle'
                    : 'end';
              const upcomingForTvHud = isTvRestPreview
                ? upcomingNonRest3dTargets[1]
                : upcomingNonRest3dTargets[0];
              const tvGroupHud = buildLiveStageTvGroupStationHudModel({
                activeStep: tvTargetStep ?? current,
                activeExercise: tvTargetExercise,
                upcomingStep: upcomingForTvHud?.step,
                upcomingExercise: upcomingForTvHud?.exercise,
                remainingSec: Math.ceil(clock.remainingMs / 1000),
                stationBundle: tvStationSetupBundle,
              });
              return (
                <section
                  className={`pf-live-tv-companion-board ${tvBoard3dOpen ? 'is-3d-split' : ''}`.trim()}
                  data-testid="live-stage-tv-companion-board"
                  data-tv-3d-split={tvBoard3dOpen ? 'true' : 'false'}
                  data-tv-rest-preview={isTvRestPreview ? 'next-step' : 'active-step'}
                  data-tv-group-hud={tvGroupStationGridOpen ? 'expanded' : 'compact'}
                  aria-label="스튜디오 TV 미러링 전광판 및 실시간 코칭 자막"
                >
                  <div className="pf-live-tv-companion-board__top">
                    <strong>
                      {isTvRestPreview
                        ? `TV 미러링 전광판 · 휴식 중 다음 동작 예고 (${tvTargetExercise.nameKo})`
                        : 'TV 미러링 전광판 · 실시간 동작 가이드'}
                    </strong>
                    <div className="pf-live-tv-companion-board__controls">
                      <span className="pf-live-tv-setup-pills">
                        <span>{APPARATUS_LABELS[tvTargetExercise.apparatus].ko}</span>
                        {tvTargetSpringRaw && <span>스프링 {tvTargetSpringRaw}</span>}
                        <span>{layerLabelKo}</span>
                      </span>
                      <button
                        type="button"
                        className={`pf-live-tv-action-chip ${tvGroupStationGridOpen ? 'is-active' : ''}`.trim()}
                        data-testid="live-stage-tv-group-hud-toggle"
                        data-shortcut-key="H"
                        aria-keyshortcuts="H F5"
                        aria-pressed={tvGroupStationGridOpen}
                        title="단축키 H 또는 블루투스 프레젠터 F5로 4스테이션 HUD 접기·펼치기"
                        onClick={() => setTvGroupStationGridOverride(!tvGroupStationGridOpen)}
                      >
                        {tvGroupStationGridOpen ? '그룹 4스테이션 HUD 켜짐 (H)' : '그룹 4스테이션 HUD (H)'}
                      </button>
                      <button
                        type="button"
                        className={`pf-live-tv-action-chip ${tvBoard3dOpen ? 'is-active' : ''}`.trim()}
                        data-testid="live-stage-tv-3d-toggle"
                        aria-pressed={tvBoard3dOpen}
                        onClick={() => setTvBoard3dOpen((prev) => !prev)}
                      >
                        {tvBoard3dOpen ? '전광판 3D 켜짐' : '전광판 3D 병렬 보기'}
                      </button>
                      {tvBoard3dOpen && (
                        <>
                          <button
                            type="button"
                            className={`pf-live-tv-action-chip ${tvBoard3dUltraBoost ? 'is-active' : ''}`.trim()}
                            data-testid="live-stage-tv-3d-ultra-boost-toggle"
                            aria-pressed={tvBoard3dUltraBoost}
                            title="백그라운드 워커 4x 곡면 메시 프리페치 및 WebGPU 제로카피 PBR 부스트"
                            onClick={() => setTvBoard3dUltraBoost((prev) => !prev)}
                          >
                            {tvBoard3dUltraBoost ? '4x PBR 켜짐' : '4x PBR 부스트'}
                          </button>
                          <button
                            type="button"
                            className={`pf-live-tv-action-chip ${tvBoard3dTimerSync ? 'is-active' : ''}`.trim()}
                            data-testid="live-stage-tv-3d-timer-sync"
                            aria-pressed={tvBoard3dTimerSync}
                            onClick={() => setTvBoard3dTimerSync((prev) => !prev)}
                          >
                            {tvBoard3dTimerSync ? '타이머 연동 켜짐' : '타이머 연동'}
                          </button>
                          <div
                            role="group"
                            aria-label="전광판 3D 회원 시야 카메라 앵글"
                            data-testid="live-stage-tv-3d-angle-group"
                            data-shortcut-keys="1,2,3,4,v,b"
                            style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '4px' }}
                          >
                            {ATELIER_CAMERA_ANGLE_PRESETS.map((anglePreset, presetIdx) => {
                              const isSel = tvBoard3dAngle === anglePreset.id;
                              const shortcutKey = String(presetIdx + 1);
                              return (
                                <button
                                  key={anglePreset.id}
                                  type="button"
                                  className={`pf-live-tv-action-chip ${isSel ? 'is-active' : ''}`.trim()}
                                  data-testid={`live-stage-tv-3d-angle-${anglePreset.id}`}
                                  data-shortcut-key={shortcutKey}
                                  aria-keyshortcuts={shortcutKey}
                                  aria-pressed={isSel}
                                  title={`${anglePreset.memberSightlineHintKo} (단축키 ${shortcutKey} 또는 리모컨 B/V 순환)`}
                                  onClick={() => setTvBoard3dAngle(anglePreset.id)}
                                >
                                  {anglePreset.labelKo}
                                </button>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  <div
                    data-testid="live-stage-tv-group-station-hud"
                    data-chain-kind={tvGroupHud.chainKind}
                    data-next-spring-changed={String(tvGroupHud.nextSwitchChanged)}
                    data-last-spring-tts={lastSpringTtsBriefingKo}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: '#F8F6F0',
                      border: '1px solid rgba(28, 27, 24, 0.08)',
                      marginBottom: '10px',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                        <span
                          data-testid="live-stage-tv-active-chain-badge"
                          data-chain-kind={tvGroupHud.chainKind}
                          data-unilateral={String(tvGroupHud.isUnilateral)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: '0.8125rem',
                            fontWeight: 600,
                            background:
                              tvGroupHud.chainKind === 'anterior'
                                ? '#F6EAE4'
                                : '#EEF3ED',
                            color:
                              tvGroupHud.chainKind === 'anterior'
                                ? '#9C4A32'
                                : '#1E4636',
                          }}
                        >
                          <span>{tvGroupHud.chainBadgeKo}</span>
                          <span style={{ opacity: 0.84, fontWeight: 500 }}>
                            · {tvGroupHud.targetMusclesSummaryKo}
                          </span>
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                        <span
                          data-testid="live-stage-tv-next-spring-hud"
                          data-switch-changed={String(tvGroupHud.nextSwitchChanged)}
                          data-switch-urgent={String(tvGroupHud.nextSwitchUrgent)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 10px',
                            borderRadius: '8px',
                            fontSize: '0.8125rem',
                            fontWeight: 600,
                            background: tvGroupHud.nextSwitchUrgent
                              ? '#9C4A32'
                              : tvGroupHud.nextSwitchChanged
                                ? '#F6EAE4'
                                : '#EEF3ED',
                            color: tvGroupHud.nextSwitchUrgent
                              ? '#FFFFFF'
                              : tvGroupHud.nextSwitchChanged
                                ? '#9C4A32'
                                : '#1E4636',
                          }}
                        >
                          {tvGroupHud.nextSwitchHeadlineKo}
                        </span>
                        <button
                          type="button"
                          className="pf-live-tv-action-chip"
                          data-testid="live-stage-tv-next-spring-tts-btn"
                          data-shortcut-key="S"
                          data-tts-count={String(springTtsTriggerCount)}
                          aria-keyshortcuts="S BracketLeft F8"
                          title="단축키 S 또는 블루투스 프레젠터 [/F8로 다음 스프링 전환 음성 안내(TTS) 즉시 재생"
                          onClick={() => {
                            triggerInstantNextSpringTtsBriefing('전광판 버튼');
                          }}
                        >
                          <Volume2
                            size={13}
                            strokeWidth={1.7}
                            aria-hidden="true"
                            style={{ verticalAlign: 'middle', marginRight: '4px' }}
                          />
                          다음 스프링 음성 안내 (S)
                        </button>
                      </div>
                    </div>
                    {lastSpringTtsBriefingKo && (
                      <div
                        role="status"
                        aria-live="polite"
                        data-testid="live-stage-tv-last-spring-tts"
                        style={{
                          fontSize: '0.78125rem',
                          color: '#1E4636',
                          fontWeight: 500,
                          wordBreak: 'keep-all',
                        }}
                      >
                        음성 송출 · {lastSpringTtsBriefingKo}
                      </div>
                    )}
                    {tvGroupStationGridOpen && (
                      <div
                        data-testid="live-stage-tv-group-4station-grid"
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                          gap: '8px',
                        }}
                      >
                        {tvGroupHud.stations.map((st) => (
                          <div
                            key={st.stationId}
                            data-testid={`live-stage-tv-station-card-${st.stationId}`}
                            data-station-layer={st.recommendedLayer}
                            style={{
                              padding: '8px 10px',
                              borderRadius: '8px',
                              background: '#FFFFFF',
                              border: '1px solid rgba(28, 27, 24, 0.08)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '3px',
                              fontSize: '0.78125rem',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              <strong style={{ color: '#1C1B18', fontWeight: 600 }}>
                                {st.stationLabelKo}
                              </strong>
                              <span
                                style={{
                                  color:
                                    st.recommendedLayer === 'easy'
                                      ? '#9C4A32'
                                      : '#1E4636',
                                  fontWeight: 600,
                                }}
                              >
                                {st.activeChainBadgeKo}
                              </span>
                            </div>
                            <div style={{ color: '#1C1B18', fontWeight: 500 }}>
                              현재: {st.activeSpringKo} · {st.layerBadgeKo}
                            </div>
                            <div style={{ color: '#585248' }}>{st.nextSpringReadinessKo}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="pf-live-tv-companion-board__body">
                    <div className="pf-live-tv-companion-board__main">
                      <div
                        className="pf-live-tv-frames"
                        role="list"
                        aria-label="동작 단계별 시각 전광판"
                      >
                        <div
                          role="listitem"
                          className={`pf-live-tv-frame ${
                            activePhaseSlot === 'start' ? 'is-active-phase' : ''
                          }`}
                        >
                          <ExerciseMotionArtwork exercise={tvTargetExercise} phase="start" />
                          <span>1 · 시작 셋업</span>
                        </div>
                        <div
                          role="listitem"
                          className={`pf-live-tv-frame ${
                            activePhaseSlot === 'middle' ? 'is-active-phase' : ''
                          }`}
                        >
                          <ExerciseMotionArtwork exercise={tvTargetExercise} phase="middle" />
                          <span>2 · 정점 유지</span>
                        </div>
                        <div
                          role="listitem"
                          className={`pf-live-tv-frame ${
                            activePhaseSlot === 'end' ? 'is-active-phase' : ''
                          }`}
                        >
                          <ExerciseMotionArtwork exercise={tvTargetExercise} phase="end" />
                          <span>3 · 복귀·전환</span>
                        </div>
                      </div>
                      <p
                        className="pf-live-tv-coach-subtitle"
                        data-testid="live-stage-tv-coach-subtitle"
                      >
                        <strong>실시간 코칭 자막</strong> · [{phase}] {primaryCoachCue}
                        {tvTargetExercise.breathPattern
                          ? ` · 호흡: ${tvTargetExercise.breathPattern}`
                          : ''}
                        {layerGuideKo ? ` · (${layerLabelKo}: ${layerGuideKo})` : ''}
                      </p>
                    </div>
                    {tvBoard3dOpen && (
                      <div
                        className="pf-live-tv-3d-pane"
                        data-testid="live-stage-tv-3d-pane"
                        data-exercise-id={tvTargetExercise.id}
                        data-rest-preview={isTvRestPreview ? 'next-step' : 'active-step'}
                        data-camera-angle={tvBoard3dAngle}
                        data-quality-tier={tvBoard3dUltraBoost ? 'ultra-simd-pbr' : 'standard'}
                        data-worker-prefetched-steps={String(upcomingNonRest3dTargets.length)}
                      >
                        <div
                          data-testid="live-stage-tv-3d-sightline-hint"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            padding: '4px 10px',
                            fontSize: '0.75rem',
                            color: '#355441',
                            fontWeight: 600,
                            background: '#EEF3ED',
                            borderRadius: '8px',
                            marginBottom: '6px',
                          }}
                        >
                          <span>
                            회원 시야 ·{' '}
                            {
                              (ATELIER_CAMERA_ANGLE_PRESETS.find((p) => p.id === tvBoard3dAngle) ??
                                ATELIER_CAMERA_ANGLE_PRESETS[0]!)
                                .labelKo
                            }
                          </span>
                          <span style={{ color: '#585248', fontWeight: 500 }}>
                            {
                              (ATELIER_CAMERA_ANGLE_PRESETS.find((p) => p.id === tvBoard3dAngle) ??
                                ATELIER_CAMERA_ANGLE_PRESETS[0]!)
                                .memberSightlineHintKo
                            }
                          </span>
                        </div>
                        <Suspense fallback={<p role="status">전광판 3D 기구 모션을 불러오는 중…</p>}>
                          <LazyAtelierGlbApparatusViewport
                            exercise={tvTargetExercise}
                            springOverride={tvTargetStep?.customSpringOverride}
                            defaultAutoPlay
                            externalAutoPlay={tvBoard3dTimerSync ? clock.running : undefined}
                            ultraQualityBoost={tvBoard3dUltraBoost}
                            onUltraQualityBoostChange={setTvBoard3dUltraBoost}
                            pipMode
                            cameraAnglePreset={tvBoard3dAngle}
                            onCameraAnglePresetChange={setTvBoard3dAngle}
                            dataTestId="live-stage-tv-3d-viewport"
                          />
                        </Suspense>
                      </div>
                    )}
                  </div>
                </section>
              );
            })()}
          {!currentIsRest &&
            exercise &&
            (() => {
              return (
                <details
                  className="teaching-presentation-details teaching-reference-materials"
                  data-presentation-disclosure
                  open={presentationMode === 'reference'}
                >
                  <summary>동작 참고 자료 · 자세·호흡</summary>
                  <div
                    className="pf-live-3d-companion is-three-frames"
                    data-testid="live-stage-3d-companion"
                    aria-label={`${exercise.nameKo} 시작·정점·종료 도해`}
                    data-motion-sync="reference-only"
                  >
                    <div className="pf-live-3d-companion__card">
                      <ExerciseMotionArtwork exercise={exercise} phase="start" />
                      <span className="pf-live-3d-companion__badge">● 1. 시작 셋업</span>
                    </div>
                    <div className="pf-live-3d-companion__card">
                      <ExerciseMotionArtwork exercise={exercise} phase="middle" />
                      <span className="pf-live-3d-companion__badge is-mid">◆ 2. 정점 자세</span>
                    </div>
                    <div className="pf-live-3d-companion__card">
                      <ExerciseMotionArtwork exercise={exercise} phase="end" />
                      <span className="pf-live-3d-companion__badge is-peak">3. 종료 자세</span>
                    </div>
                  </div>
                  <details
                    className="teaching-stage-details pf-live-3d-orbit-drawer"
                    open={orbitDrawerOpen}
                    onToggle={(event) => setOrbitDrawerOpen(event.currentTarget.open)}
                  >
                    <summary>동작 확대 · 자세와 중간 구간 살펴보기</summary>
                    {orbitDrawerOpen && (
                      <Studio3DMotionHeroCard
                        exercise={exercise}
                        compact
                        active={orbitDrawerOpen}
                      />
                    )}
                  </details>
                  <div className="pf-live-breath-strip">
                    <VisualBreathPacerRing
                      running={clock.running}
                      progressPct={progress}
                      phaseLabel={phase}
                      breathLabel={exercise.breathPattern}
                      size={62}
                    />
                  </div>
                </details>
              );
            })()}
          {bilateralProgress.isBilateral && (
            <div
              className={`pf-live-bilateral-bar ${
                bilateralProgress.isSwitchAlertWindow ? 'is-switch-alert' : ''
              }`}
              data-testid="live-stage-bilateral-bar"
              role="region"
              aria-label="양측 좌우 대칭 타이머 진행"
            >
              <div className="pf-live-bilateral-bar__head">
                <span>
                  {bilateralProgress.switchBannerKo ??
                    `${bilateralProgress.firstSideLabelKo} · ${bilateralProgress.secondSideLabelKo} 대칭 진행`}
                </span>
                <small>
                  한쪽 기준 약 {bilateralProgress.perSideTotalSec ?? 0}초
                </small>
              </div>
              <div className="pf-live-bilateral-bar__track" aria-hidden="true">
                <div className="pf-live-bilateral-bar__half">
                  <div
                    className="pf-live-bilateral-bar__fill"
                    style={{
                      width: `${Math.min(100, Math.round(bilateralProgress.sideProgressRatio * 200))}%`,
                    }}
                  />
                </div>
                <div className="pf-live-bilateral-bar__half">
                  <div
                    className="pf-live-bilateral-bar__fill"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, Math.round((bilateralProgress.sideProgressRatio - 0.5) * 200)),
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}
          {timing.sides === 2 && (
            <p
              className={`teaching-side-note ${stepElapsedSec >= timing.explanationSec + timing.perSideSec ? 'switch-side' : ''}`}
              role="status"
            >
              {stepElapsedSec >= timing.explanationSec + timing.perSideSec
                ? `${sideLabels[1]}을 진행할 차례입니다.`
                : '양쪽 수행이 전체 시간에 포함되어 있어요.'}
            </p>
          )}
          {timing.sides === 2 && stepElapsedSec >= timing.explanationSec + timing.perSideSec && (
            <div
              className="pf-live-bilateral-alert"
              data-testid="live-stage-bilateral-switch-alert"
              role="status"
            >
              <span>⇄ 반대쪽 전환 시점 · 지금 {sideLabels[1]} 수행</span>
              <small>양쪽 균형 수행 확인</small>
            </div>
          )}
          {standMode && (
            <section
              className="pf-live-stand-card"
              data-testid="live-stage-stand-card"
              aria-label="거치대 수업 집중 뷰"
            >
              <div className="pf-live-stand-card__head">
                <div className="pf-live-stand-card__title">
                  <span className="pf-live-stand-card__step">
                    {String(clock.index + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
                  </span>
                  <strong>{currentIsRest ? '중간 휴식' : exercise?.nameKo}</strong>
                  {!currentIsRest && exercise && (
                    <span
                      className={`pf-difficulty-badge is-${formatDifficultyMeta(exercise.level).tone}`}
                    >
                      {formatDifficultyMeta(exercise.level).fullLabel}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="btn-secondary pf-live-stand-card__exit"
                  onClick={() => setStandMode(false)}
                >
                  일반 뷰로
                </button>
              </div>
              {!currentIsRest && exercise && (
                <div className="pf-live-stand-card__visual">
                  <ExerciseMotionArtwork
                    exercise={exercise}
                    phase={progress < 34 ? 'start' : progress < 68 ? 'middle' : 'end'}
                    decorative={false}
                  />
                </div>
              )}
              <div className="pf-live-stand-card__cue-row">
                <span className="pf-live-stand-card__cue-kicker">핵심 큐 1줄</span>
                <p className="pf-live-stand-card__cue-text">
                  {currentIsRest
                    ? '호흡을 고르고 다음 동작 기구 세팅을 가볍게 확인해 주세요.'
                    : current?.instructorNote?.trim() ||
                      exercise?.cues[0] ||
                      '정렬과 호흡 리듬을 편안하게 유지하세요.'}
                </p>
              </div>
              <div className="pf-live-stand-card__springs">
                <div className="pf-live-stand-card__spring-box">
                  <span>현재 스프링</span>
                  {currentSpringRaw && currentSpringRaw !== 'Bodyweight' ? (
                    <SpringVisualPills springs={currentSpringRaw} />
                  ) : (
                    <strong>{currentIsRest ? '휴식' : '맨몸'}</strong>
                  )}
                </div>
                <div className="pf-live-stand-card__spring-box is-next">
                  <span>다음 동작 · 스프링</span>
                  <strong>
                    {next
                      ? isRestStep(next)
                        ? '중간 휴식'
                        : `${nextExercise?.nameKo ?? '다음 동작'}${
                            nextExercise?.springs && nextExercise.springs !== 'Bodyweight'
                              ? ` · ${next.customSpringOverride || nextExercise.springs}`
                              : ''
                          }`
                      : '마지막 동작'}
                  </strong>
                </div>
              </div>
            </section>
          )}
          <div className="pf-p09-cue-summary-card">
            <div className="pf-p09-cue-summary-card__head">
              <strong>핵심 티칭 큐 · 다음 순서 요약</strong>
              {!currentIsRest && exercise && (
                <div
                  style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}
                >
                  {getStudioTrackAdapters().renderNaturalVoiceSpeakButton?.({
                    exercise,
                    compact: true,
                  })}
                  <ApparatusIconBadge
                    apparatus={exercise.apparatus}
                    bodyPosition={exercise.bodyPosition}
                    size="xs"
                    showLabel
                    decorative
                  />
                  {currentSpringRaw && <SpringVisualPills springs={currentSpringRaw} />}
                </div>
              )}
            </div>
            {!currentIsRest &&
              exercise &&
              currentSpringRaw &&
              (() => {
                const converted = formatBrandSpringEquivalent(
                  currentSpringRaw,
                  reformerBrand,
                  exercise.apparatus,
                );
                if (converted.isNonSpringApparatus) return null;
                return (
                  <div
                    className="pf-live-brand-spring-bar"
                    data-testid="live-stage-brand-spring-bar"
                    role="group"
                    aria-label="기구 브랜드별 스프링 환산"
                  >
                    <span
                      className="pf-brand-spring-pill"
                      data-testid="live-stage-brand-spring-equiv"
                    >
                      {converted.brandShortLabelKo}: {converted.equivalentLabelKo}
                    </span>
                    <details
                      className="teaching-presentation-details teaching-brand-settings"
                      data-presentation-disclosure
                      open={presentationMode === 'reference'}
                    >
                      <summary>브랜드별 스프링 기준 설정</summary>
                      <span className="pf-live-brand-spring-chips">
                        {BRAND_SPRING_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`pf-live-brand-mini-btn ${
                              reformerBrand === opt.id ? 'is-active' : ''
                            }`.trim()}
                            data-testid={`live-stage-brand-btn-${opt.id}`}
                            aria-pressed={reformerBrand === opt.id}
                            aria-label={`라이브 스프링 기준 ${opt.shortLabelKo}`}
                            onClick={() => setReformerBrand(opt.id)}
                          >
                            {opt.shortLabelKo}
                          </button>
                        ))}
                      </span>
                    </details>
                  </div>
                );
              })()}
            {!currentIsRest && exercise && exercise.cues.length > 0 && (
              <div
                className="teaching-glance-cues-strip"
                data-testid="live-stage-glance-cues"
                role="region"
                aria-label="현재 동작 핵심 티칭 큐"
              >
                <span className="teaching-glance-cues-badge">핵심 큐</span>
                {exercise.cues.slice(0, 2).map((cue, cueIdx) => (
                  <span key={cueIdx} className="teaching-glance-cue-chip">
                    {cueIdx > 0 ? '· ' : ''}
                    {cue}
                  </span>
                ))}
              </div>
            )}
            {!currentIsRest &&
              (current.repetitions !== undefined ||
                current.sets !== undefined ||
                current.sideMode) && (
                <p className="muted teaching-practice-summary" style={{ margin: 0 }}>
                  강사 계획{' '}
                  {current.repetitions !== undefined ? `${current.repetitions}회` : '횟수 미지정'}
                  {current.sets !== undefined ? ` × ${current.sets}세트` : ''}
                  {current.sideMode ? ` · ${sideLabels.join(' → ')}` : ''}
                </p>
              )}
          </div>
          {(phase === '다음 동작 전환' || (clock.running && clock.remainingMs <= 15000)) &&
            next &&
            nextExercise &&
            !isRestStep(next) &&
            (() => {
              const delta = computeSpringTransitionDelta(
                currentSpringRaw,
                next.customSpringOverride || nextExercise.springs || '',
                exercise?.apparatus,
                nextExercise.apparatus,
              );
              return (
                <div
                  className="teaching-transition-setup-banner"
                  role="status"
                  aria-label="다음 동작 기구 세팅 안내"
                >
                  <div className="teaching-transition-setup-header">
                    <span className="teaching-transition-setup-badge">
                      다음 세팅
                    </span>
                    <ExerciseThumbnailBadge exercise={nextExercise} size="xs" decorative />
                    <strong className="teaching-transition-setup-title">
                      다음: {nextExercise.nameKo}
                    </strong>
                    <span
                      className={`pf-live-spring-delta-pill ${
                        delta.changed ? 'is-changed' : 'is-same'
                      }`}
                      data-testid="live-stage-spring-delta-badge"
                    >
                      {delta.summaryKo}
                    </span>
                  </div>
                  <div className="teaching-transition-setup-chips">
                    <span className="teaching-transition-chip is-apparatus">
                      기구 · {APPARATUS_LABELS[nextExercise.apparatus].ko}
                    </span>
                    <span className="teaching-transition-chip is-spring">
                      스프링 ·{' '}
                      {(next.customSpringOverride || nextExercise.springs) === 'Bodyweight'
                        ? '맨몸'
                        : next.customSpringOverride || nextExercise.springs || '기구 세팅 확인'}
                    </span>
                    {nextExercise.box !== 'none' && (
                      <span className="teaching-transition-chip is-box">
                        박스 · {BOX_LABELS[nextExercise.box]}
                      </span>
                    )}
                    {nextExercise.footbar !== 'none' && (
                      <span className="teaching-transition-chip is-footbar">
                        풋바/헤드 · {FOOTBAR_LABELS[nextExercise.footbar]} /{' '}
                        {HEADREST_LABELS[nextExercise.headrest]}
                      </span>
                    )}
                  </div>
                </div>
              );
            })()}
          {!currentIsRest && exercise && (
            <section
              className="pf-live-plan-b-bar"
              data-testid="live-stage-plan-b-bar"
              aria-label="수업 중 즉석 플랜 B"
            >
              <div className="pf-live-plan-b-bar__head">
                <strong>수업 중 즉석 플랜 B</strong>
                <span>회원 컨디션에 맞춰 1탭 대체 제안</span>
              </div>
              <div className="pf-live-plan-b-chips" role="group" aria-label="즉석 플랜 B 선택">
                {LIVE_PLAN_B_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`pf-live-plan-b-chip ${activePlanB === opt.id ? 'is-active' : ''}`}
                    data-testid={`live-plan-b-btn-${opt.id}`}
                    aria-pressed={activePlanB === opt.id}
                    onClick={() => {
                      setPlanBNotice('');
                      setActivePlanB((prev) => (prev === opt.id ? null : opt.id));
                    }}
                  >
                    {opt.labelKo}
                  </button>
                ))}
              </div>
              {planBNotice && (
                <p className="pf-live-plan-b-notice" role="status">
                  {planBNotice}
                </p>
              )}
              {planBSuggestion && (
                <div
                  className="pf-live-plan-b-panel"
                  data-testid="live-stage-plan-b-suggestions"
                  role="region"
                  aria-label={`${planBSuggestion.labelKo} 즉석 대체 제안`}
                >
                  <p className="pf-live-plan-b-tip">{planBSuggestion.instantTipKo}</p>
                  {planBSuggestion.recommendedLayer && (
                    <div className="pf-live-plan-b-layer-row">
                      <button
                        type="button"
                        className="btn-secondary"
                        data-testid={`live-plan-b-layer-${planBSuggestion.recommendedLayer}`}
                        onClick={() =>
                          applyPlanBLayerShift(planBSuggestion.recommendedLayer as 'easy' | 'hard')
                        }
                      >
                        {planBSuggestion.recommendedLayer === 'easy'
                          ? '이 동작 그대로 완화 레이어 적용'
                          : '이 동작 그대로 심화 레이어 적용'}
                      </button>
                    </div>
                  )}
                  {planBSuggestion.alternatives.length > 0 && (
                    <div className="pf-live-plan-b-alts">
                      {planBSuggestion.alternatives.map((alt) => {
                        const altDiff = formatDifficultyMeta(alt.level);
                        return (
                          <div key={alt.id} className="pf-live-plan-b-alt-card">
                            <div className="pf-live-plan-b-alt-card__info">
                              <strong>{alt.nameKo}</strong>
                              <span className="pf-live-plan-b-alt-card__meta">
                                <span className={`pf-difficulty-badge is-${altDiff.tone}`}>
                                  {altDiff.fullLabel}
                                </span>
                                <span>
                                  {APPARATUS_LABELS[alt.apparatus].short}
                                  {alt.springs && alt.springs !== 'Bodyweight'
                                    ? ` · ${alt.springs}`
                                    : ''}
                                </span>
                              </span>
                            </div>
                            <button
                              type="button"
                              className="btn-primary pf-live-plan-b-swap-btn"
                              data-testid={`live-plan-b-swap-${alt.id}`}
                              onClick={() => applyPlanBAlternative(alt)}
                            >
                              바로 바꾸기
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
          {!currentIsRest && exercise && (
            <details
              className="teaching-stage-details pf-p09-kinematic-drawer"
              open={kinematicDrawerOpen}
              onToggle={(event) => setKinematicDrawerOpen(event.currentTarget.open)}
            >
              <summary>2D 기구학 보조 다이어그램 열기 (선택)</summary>
              <LiveStageKinematicDiagram
                exercise={exercise}
                running={clock.running && kinematicDrawerOpen}
                stepProgressRatio={progress / 100}
                springsLabel={currentSpringRaw || undefined}
              />
              <ExerciseThumbnailBadge exercise={exercise} showPhaseStrip decorative />
            </details>
          )}
          <div className="teaching-play-controls">
            <button
              type="button"
              className="btn-secondary teaching-step-control"
              aria-label="이전 동작"
              disabled={clock.index === 0}
              onClick={() => selectStep(clockRef.current.index - 1)}
            >
              <ChevronLeft size={18} strokeWidth={1.5} />
              <span>이전</span>
            </button>
            <button
              type="button"
              className={`btn-primary teaching-play ${
                isPausedMidStep ? 'is-resume-ready' : ''
              }`.trim()}
              onClick={toggleRunning}
            >
              {clock.running ? (
                <>
                  <Pause size={18} strokeWidth={1.5} />
                  일시정지
                </>
              ) : (
                <>
                  <Play size={18} strokeWidth={1.5} />
                  {clock.elapsedMs === 0
                    ? currentIsRest
                      ? '휴식 시작'
                      : '수업 시작'
                    : clock.remainingMs === 0
                      ? '현재 동작 다시 시작'
                      : '이어서 진행'}
                </>
              )}
            </button>
            <button
              type="button"
              className="btn-secondary teaching-step-control"
              aria-label={currentIsRest ? '휴식 건너뛰기' : '다음 동작'}
              disabled={clock.index === steps.length - 1 && !currentIsRest}
              onClick={() =>
                clockRef.current.index === stepsRef.current.length - 1
                  ? pauseForReview()
                  : selectStep(clockRef.current.index + 1)
              }
            >
              <span>{currentIsRest ? '휴식 건너뛰기' : '다음'}</span>
              <ChevronRight size={18} strokeWidth={1.5} />
            </button>
          </div>
          <div
            className="teaching-inline-next-strip"
            data-testid="live-stage-inline-next-preview"
            role="region"
            aria-label="다음 순서 준비 요약"
          >
            <span className="teaching-inline-next-label">다음 순서</span>
            {next ? (
              isRestStep(next) ? (
                <span className="teaching-inline-next-value">
                  중간 휴식 ({formatSecondsToMMSS(getStepTiming(next).totalSec)})
                </span>
              ) : nextExercise ? (
                (() => {
                  const inlineDelta = computeSpringTransitionDelta(
                    currentSpringRaw,
                    next.customSpringOverride || nextExercise.springs || '',
                    exercise?.apparatus,
                    nextExercise.apparatus,
                  );
                  return (
                    <div className="teaching-inline-next-content">
                      <strong>{nextExercise.nameKo}</strong>
                      <span
                        className={`pf-live-spring-delta-pill ${
                          inlineDelta.changed ? 'is-changed' : 'is-same'
                        }`}
                        data-testid="live-stage-spring-delta-badge"
                      >
                        {inlineDelta.summaryKo}
                      </span>
                      {(next.customSpringOverride || nextExercise.springs) && (
                        <SpringVisualPills
                          springs={next.customSpringOverride || nextExercise.springs}
                        />
                      )}
                      {(next.customSpringOverride || nextExercise.springs) &&
                        (() => {
                          const nextConv = formatBrandSpringEquivalent(
                            next.customSpringOverride || nextExercise.springs,
                            reformerBrand,
                            nextExercise.apparatus,
                          );
                          if (nextConv.isNonSpringApparatus) return null;
                          return (
                            <span
                              className="pf-brand-spring-pill"
                              data-testid="live-stage-next-brand-spring"
                            >
                              {nextConv.brandShortLabelKo}: {nextConv.equivalentLabelKo}
                            </span>
                          );
                        })()}
                      <span className="teaching-inline-next-meta">
                        {APPARATUS_LABELS[nextExercise.apparatus].ko}
                        {(next.customSpringOverride || nextExercise.springs) &&
                          ` · ${
                            (next.customSpringOverride || nextExercise.springs) === 'Bodyweight'
                              ? '맨몸'
                              : next.customSpringOverride || nextExercise.springs
                          }`}
                        {nextExercise.box !== 'none' && ` · ${BOX_LABELS[nextExercise.box]}`}
                      </span>
                    </div>
                  );
                })()
              ) : (
                <span className="teaching-inline-next-value">다음 동작 확인</span>
              )
            ) : (
              <span className="teaching-inline-next-value">
                마지막 순서 · 종료 후 수업 기록 가능
              </span>
            )}
          </div>
          {showNextActionBar && (
            <div
              className={`teaching-next-action-bar ${
                isStepCompleted ? 'is-completed' : isPausedMidStep ? 'is-paused' : 'is-final'
              }`}
              data-testid="live-stage-next-action-bar"
              role="status"
            >
              <span className="teaching-next-action-text">
                {isStepCompleted
                  ? next
                    ? `현재 순서 완료 · 다음은 ${
                        isRestStep(next) ? '중간 휴식' : (nextExercise?.nameKo ?? '다음 동작')
                      }입니다.`
                    : '마지막 순서까지 완료했어요 · 진행 내용을 확인하고 기록을 남겨 보세요.'
                  : isPausedMidStep
                    ? `잠시 멈춤 · ‘이어서 진행’(Space)을 누르면 남은 ${formatSecondsToMMSS(
                        Math.ceil(clock.remainingMs / 1000),
                      )}부터 바로 이어갑니다.`
                    : '마지막 순서 진행 중 · 마친 뒤 바로 종료 내용을 확인할 수 있어요.'}
              </span>
              <div className="teaching-next-action-buttons">
                {isStepCompleted && next && (
                  <button
                    type="button"
                    className="btn-primary teaching-next-action-cta"
                    data-testid="live-stage-start-next-btn"
                    onClick={startNextStepImmediately}
                  >
                    <Play size={16} aria-hidden="true" />
                    <span>다음 순서 바로 시작</span>
                  </button>
                )}
                {isLastStep && (isStepCompleted || clock.elapsedMs > 0) && (
                  <button
                    type="button"
                    className={
                      isStepCompleted
                        ? 'btn-primary teaching-next-action-cta'
                        : 'btn-secondary teaching-next-action-cta'
                    }
                    data-testid="live-stage-finish-cta-btn"
                    onClick={pauseForReview}
                  >
                    <Flag size={16} aria-hidden="true" />
                    <span>종료</span>
                  </button>
                )}
              </div>
            </div>
          )}
          {undoState && (
            <div
              className="teaching-undo-banner"
              data-testid="live-stage-undo-banner"
              role="status"
            >
              <span className="teaching-undo-text">
                {undoState.kind === 'step-jump'
                  ? `실수로 이동했나요? 직전 ${String(undoState.fromStepNumber).padStart(
                      2,
                      '0',
                    )}번(${undoState.fromTitle} · 남은 ${formatSecondsToMMSS(
                      Math.ceil(undoState.previousRemainingMs / 1000),
                    )}) 위치를 보관 중입니다.`
                  : undoState.kind === 'trim-half-minute'
                    ? `${String(undoState.stepNumber).padStart(2, '0')}번(${
                        undoState.stepTitle
                      }) 시간을 30초 줄였어요.`
                    : undoState.kind === 'micro-adjust-15s'
                      ? `${String(undoState.stepNumber).padStart(2, '0')}번(${
                          undoState.stepTitle
                        }) 시간을 15초 ${undoState.deltaSec > 0 ? '늘렸어요' : '줄였어요'}.`
                      : undoState.kind === 'step-reorder'
                        ? `‘${undoState.stepTitle}’ 순서를 ${undoState.toIndex + 1}번 위치로 조정했어요.`
                        : `${String(undoState.stepNumber).padStart(2, '0')}번(${
                            undoState.stepTitle
                          }) 시간을 +${undoState.addedMinutes}분 늘렸어요.`}
              </span>
              <div className="teaching-undo-actions">
                <button
                  type="button"
                  className="btn-secondary teaching-undo-btn"
                  data-testid="live-stage-undo-btn"
                  onClick={undoLastStageAction}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>
                    {undoState.kind === 'step-jump'
                      ? '방금 이동 되돌리기'
                      : undoState.kind === 'trim-half-minute'
                        ? '방금 30초 줄이기 취소'
                        : undoState.kind === 'micro-adjust-15s'
                          ? '방금 15초 조정 취소'
                          : undoState.kind === 'step-reorder'
                            ? '방금 순서 변경 되돌리기'
                            : '방금 1분 추가 취소'}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn-ghost teaching-undo-dismiss"
                  data-testid="live-stage-undo-dismiss"
                  aria-label="복구 안내 닫기"
                  onClick={() => applyUndo(null)}
                >
                  유지
                </button>
              </div>
            </div>
          )}
          <div className="teaching-timer-options" style={{ fontVariantNumeric: 'tabular-nums' }}>
            <button
              type="button"
              className="btn-ghost"
              data-testid="live-stage-trim-30s-btn"
              disabled={(current?.durationMin ?? 0) <= 0.5 || clock.remainingMs <= 30000}
              onClick={trimHalfMinute}
            >
              <Minus size={16} strokeWidth={1.5} />
              {currentIsRest ? '현재 휴식 30초 줄이기' : '현재 동작 30초 줄이기'}
            </button>
            <button
              type="button"
              className="btn-ghost"
              data-testid="live-stage-extend-15s-btn"
              onClick={() => extendStepBySeconds(15)}
            >
              <Plus size={16} strokeWidth={1.5} /> +15초
            </button>
            <button
              type="button"
              className="btn-ghost"
              data-testid="live-stage-extend-30s-btn"
              onClick={() => extendStepBySeconds(30)}
            >
              <Plus size={16} strokeWidth={1.5} /> +30초
            </button>
            <button type="button" className="btn-ghost" onClick={addMinute}>
              <Plus size={16} strokeWidth={1.5} />
              {currentIsRest ? '현재 휴식 1분 추가' : '현재 동작 1분 추가'}
            </button>
            <label className="teaching-switch">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(event) => {
                  const nextAutoAdvance = event.target.checked;
                  autoAdvanceRef.current = nextAutoAdvance;
                  applyClock((value) =>
                    sampleClock(value, Date.now(), durationsRef.current, nextAutoAdvance),
                  );
                  setAutoAdvance(nextAutoAdvance);
                }}
              />
              <span>시간 종료 시 다음 동작</span>
            </label>
          </div>
          <p className="teaching-keyboard-shortcut-hint" aria-label="키보드 단축키 안내">
            <kbd>Space</kbd> 시작·일시정지 <span>·</span> <kbd>←</kbd>
            <kbd>→</kbd> 이전·다음 동작
            {undoState && (
              <>
                {' '}
                <span>·</span> <kbd>⌫</kbd> 방금 조작 복구
              </>
            )}
          </p>
          <p className="teaching-safety">
            실제 수행 전 몸 상태와 기구 설정을 확인하세요.
          </p>
          <section
            className="teaching-cue-section teaching-voice-section"
            aria-label="수업 음성 안내 설정"
          >
            <h3>
              <Volume2 size={18} /> 기기 음성 안내
            </h3>
            <div className="button-row">
              <button
                type="button"
                className="btn-secondary"
                aria-pressed={classVoice.enabled}
                disabled={!classVoice.available}
                onClick={classVoice.toggleEnabled}
              >
                {classVoice.enabled ? '음성 안내 끄기' : '음성 안내 켜기'}
              </button>
              <button
                type="button"
                className="btn-ghost"
                disabled={!classVoice.enabled}
                onClick={classVoice.stop}
              >
                음성 즉시 중지
              </button>
            </div>
            <details className="teaching-voice-details">
              <summary>음성 안내 내용과 설정</summary>
              <p className="muted">
                이 수업에서 켠 뒤 타이머를 시작하면 검토한 동작·호흡 메모와 계획 시간을 읽습니다.
                무료 기기 한국어 음성만 사용하며, 호흡 속도나 새 운동 지침을 만들지 않습니다.
              </p>
              <fieldset className="teaching-voice-options" disabled={!classVoice.available}>
                <legend>읽어 줄 내용</legend>
                {(
                  [
                    ['movement', '동작·구간 안내'],
                    ['breath', '검토한 호흡 메모'],
                    ['time', '남은 시간·종료 안내'],
                  ] as const
                ).map(([key, label]) => (
                  <label className="teaching-switch" key={key}>
                    <input
                      type="checkbox"
                      checked={classVoice.preferences[key]}
                      onChange={(event) => classVoice.changePreference(key, event.target.checked)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </fieldset>
            </details>
            <p className="muted" role="status">
              {classVoice.error ||
                (!classVoice.available
                  ? '이 브라우저에서 기기 한국어 음성을 찾지 못했어요. 음성 없이도 수업을 진행할 수 있습니다.'
                  : classVoice.enabled
                    ? '음성 켜짐 · 일시정지·화면 이탈·탭 숨김 시 소리를 멈춥니다.'
                    : '음성 꺼짐 · 수업마다 직접 켜 주세요.')}
            </p>
            <details className="teaching-voice-details">
              <summary>
                전환 벨 · 핸즈프리 명령 · 리모컨 설정
                {sensoryCueEnabled || voiceCommandEnabled ? ' (켜짐)' : ''}
              </summary>
              <div className="teaching-voice-command-box">
                <div className="button-row">
                  <button
                    type="button"
                    className="btn-secondary"
                    data-testid="live-sensory-cue-toggle"
                    aria-pressed={sensoryCueEnabled}
                    onClick={() => {
                      const nextEnabled = !sensoryCueEnabled;
                      setSensoryCueEnabled(nextEnabled);
                      if (!nextEnabled) {
                        silenceLiveSensoryCue();
                        setLastSensoryStatus('구간 전환 차임·진동 알림을 껐습니다.');
                      } else {
                        setLastSensoryStatus(
                          '구간 전환·반대쪽 교대·10초 전 세팅 예고 시 로컬 차임과 진동으로 알려드립니다.',
                        );
                      }
                    }}
                  >
                    <Bell size={16} strokeWidth={1.5} aria-hidden="true" />{' '}
                    {sensoryCueEnabled ? '진동·차임 전환 알림 끄기' : '진동·차임 전환 알림 켜기'}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    data-testid="live-sensory-cue-test-btn"
                    onClick={() => {
                      triggerLiveSensoryCue('manual-test');
                      setLastSensoryStatus('벨·진동 미리듣기를 실행했습니다.');
                    }}
                  >
                    벨·진동 미리듣기
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    data-testid="live-voice-command-toggle"
                    aria-pressed={voiceCommandEnabled}
                    onClick={toggleVoiceCommand}
                  >
                    <Volume2 size={16} strokeWidth={1.5} aria-hidden="true" />{' '}
                    {voiceCommandEnabled
                      ? '음성 명령으로 타이머 제어 끄기'
                      : '음성 명령으로 타이머 제어 (핸즈프리)'}
                  </button>
                </div>
                <div className="pf-handsfree-remote-strip" data-testid="live-remote-ready-strip">
                  <span className="pf-handsfree-remote-badge">블루투스 리모컨·풋페달 상시 활성</span>
                  <span className="pf-handsfree-remote-keys">
                    PageDown/→ 다음 · PageUp/← 이전 · Space 재생 · ] +15초 · H/F5 4스테이션 HUD · S/[ 다음 스프링 TTS · C 큐시트
                  </span>
                </div>
                {lastSensoryStatus && (
                  <p className="muted" data-testid="live-sensory-cue-status">
                    {lastSensoryStatus}
                  </p>
                )}
                {lastVoiceCommandStatus && (
                  <p
                    className="pf-handsfree-live-status"
                    data-testid="live-voice-command-status"
                    role="status"
                  >
                    {lastVoiceCommandStatus}
                  </p>
                )}
                <details
                  className="pf-handsfree-guide-drawer"
                  data-testid="live-handsfree-guide-drawer"
                >
                  <summary>음성 명령어·블루투스 포인터/풋페달 단축키 표 보기</summary>
                  <div className="pf-handsfree-guide-grid">
                    {LIVE_HANDSFREE_COMMAND_GUIDE.map((item) => (
                      <div key={item.effectKo} className="pf-handsfree-guide-item">
                        <span className="pf-handsfree-guide-cat">{item.categoryKo}</span>
                        <strong>{item.effectKo}</strong>
                        <span>음성: {item.voicePhrasesKo}</span>
                        <span>리모컨/키: {item.remoteKeysKo}</span>
                      </div>
                    ))}
                  </div>
                </details>
              </div>
            </details>
          </section>
          {exercise && !currentIsRest ? (
            <details className="teaching-cue-section teaching-stage-details">
              <summary>티칭 큐와 메모</summary>
              <h3>
                <Volume2 size={18} />
                지금 전할 큐
              </h3>
              <p className="teaching-breath">{exercise.breathPattern}</p>
              <ul>
                {(showAllCues ? exercise.cues : exercise.cues.slice(0, 2)).map((cue, index) => (
                  <li key={index}>{cue}</li>
                ))}
              </ul>
              {exercise.cues.length > 2 && (
                <button
                  type="button"
                  className="teaching-log-link"
                  onClick={() => setShowAllCues((value) => !value)}
                  aria-expanded={showAllCues}
                >
                  {showAllCues ? '핵심 큐만 보기' : `전체 큐 ${exercise.cues.length}개 보기`}
                </button>
              )}
              <div className="teaching-layer">
                <strong>{LAYER_LABELS[current.selectedLayer]}</strong>
                <span>{exercise.layers[current.selectedLayer]}</span>
              </div>
              {(() => {
                const kin = analyzeExerciseKinesiology(exercise);
                return (
                  <div
                    className="teaching-kinesiology-cue"
                    data-testid="live-stage-kinesiology-cue"
                    style={{
                      marginTop: '10px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: '#F3F5EE',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      fontSize: '0.84rem',
                      lineHeight: 1.5,
                      wordBreak: 'keep-all',
                      overflowWrap: 'break-word',
                    }}
                  >
                    <span>
                      <strong style={{ color: '#355441' }}>심부 안정화</strong> ·{' '}
                      {kin.stabilizersKo.slice(0, 2).join(' · ')}
                    </span>
                    <span>
                      <strong style={{ color: '#9C4A32' }}>주의 보상</strong> · {kin.commonFaultKo}
                    </span>
                    <span>
                      <strong style={{ color: '#1F2420' }}>즉각 교정 큐</strong> · {kin.correctionCueKo}
                    </span>
                  </div>
                );
              })()}
              {current.instructorNote && (
                <p className="teaching-instructor-note">
                  <strong>내 메모</strong> {current.instructorNote}
                </p>
              )}
            </details>
          ) : (
            <section className="teaching-rest-note">
              <p>휴식 중에는 동작 큐나 기구 설정을 표시하지 않습니다.</p>
              {current.instructorNote && <p>{current.instructorNote}</p>}
            </section>
          )}
          {exercise && !currentIsRest && (
            <details className="panel teaching-setup-panel teaching-stage-details">
              <summary>현재 세팅 · 주의사항</summary>
              <dl>
                <div>
                  <dt>스프링 원문</dt>
                  <dd>
                    {(current.customSpringOverride || exercise.springs) === 'Bodyweight'
                      ? '맨몸'
                      : current.customSpringOverride || exercise.springs || '기구 세팅 확인'}
                  </dd>
                </div>
                <div>
                  <dt>박스</dt>
                  <dd>{BOX_LABELS[exercise.box]}</dd>
                </div>
                <div>
                  <dt>풋바 / 헤드레스트</dt>
                  <dd>
                    {FOOTBAR_LABELS[exercise.footbar]} / {HEADREST_LABELS[exercise.headrest]}
                  </dd>
                </div>
                <div>
                  <dt>소도구</dt>
                  <dd>
                    {exercise.props
                      .filter((prop) => prop !== 'none')
                      .map((prop) => PROP_LABELS[prop].ko)
                      .join(', ') || '없음'}
                  </dd>
                </div>
              </dl>
              <p className="teaching-safety">
                <strong>강사 확인</strong>
                {exercise.precautions}
                <span>
                  기구마다 스프링 장력이 다릅니다. 원문 표기를 참고해 실제 기구와 회원 상태를
                  확인하세요.
                </span>
              </p>
            </details>
          )}
          {exercise && !currentIsRest && (
            <details className="panel teaching-stage-details">
              <summary>기구 스프링·셋업 도해 가이드 열기 (선택)</summary>
              <ApparatusVisualGuideRibbon activeApparatusId={exercise.apparatus} mode="stage" />
            </details>
          )}
        </section>
        <aside className="teaching-stage-aside">
          <VisualSequenceFilmstrip
            steps={steps}
            exercises={exercises}
            activeStepIndex={clock.index}
            compact
          />
          <section className="panel teaching-next-panel">
            <span className="eyebrow">다음 동작</span>
            {next && isRestStep(next) ? (
              <>
                <h2>휴식</h2>
                <p className="muted">
                  전체 {formatSecondsToMMSS(getStepTiming(next).totalSec)} · 전체 수업 시간에 포함
                </p>
              </>
            ) : next && nextExercise ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ExerciseThumbnailBadge exercise={nextExercise} size="sm" decorative />
                  <h2>{nextExercise.nameKo}</h2>
                </div>
                <p className="muted">
                  전체 {formatSecondsToMMSS(getStepTiming(next, nextExercise).totalSec)} ·{' '}
                  {POSITION_LABELS[nextExercise.bodyPosition].ko}
                </p>
                {(() => {
                  const nextSetup = resolveStepSetup(next, nextExercise, reformerBrand);
                  const nextTransition = describeStepTransitionFromPrevious(
                    steps,
                    clock.index + 1,
                    exerciseMap,
                    reformerBrand,
                  );
                  return (
                    <p
                      className="muted teaching-next-quick-setup"
                      data-testid="live-stage-next-quick-setup"
                    >
                      다음 세팅: {nextSetup.apparatusLabelKo} · {nextSetup.springLabelKo}
                      {nextSetup.box !== 'none' ? ` · ${nextSetup.boxLabelKo}` : ''}
                      {nextTransition && nextTransition.changes.length > 0
                        ? ` (${nextTransition.changes.slice(0, 2).join(', ')})`
                        : ''}
                    </p>
                  );
                })()}
                {(next.repetitions !== undefined || next.sets !== undefined || next.sideMode) && (
                  <p className="muted">
                    {next.repetitions !== undefined ? `${next.repetitions}회` : '횟수 미지정'}
                    {next.sets !== undefined ? ` × ${next.sets}세트` : ''}
                    {next.sideMode ? ` · ${getStepSideLabels(next, nextExercise).join(' → ')}` : ''}
                  </p>
                )}
                <details className="teaching-next-details">
                  <summary>다음 동작 세팅과 큐</summary>
                  <div className="teaching-next-setup">
                    <span>스프링 원문</span>
                    <strong>
                      {(next.customSpringOverride || nextExercise.springs) === 'Bodyweight'
                        ? '맨몸'
                        : next.customSpringOverride || nextExercise.springs || '별도 세팅 확인'}
                    </strong>
                    <span>박스 · 풋바 · 헤드레스트</span>
                    <strong>
                      {BOX_LABELS[nextExercise.box]} · {FOOTBAR_LABELS[nextExercise.footbar]} ·{' '}
                      {HEADREST_LABELS[nextExercise.headrest]}
                    </strong>
                  </div>
                  <p className="teaching-next-cue">{nextExercise.cues[0]}</p>
                </details>
              </>
            ) : (
              <>
                <h2>마지막 동작이에요</h2>
                <p className="muted">마무리한 뒤 진행 내용을 확인하고 기록을 남겨 주세요.</p>
              </>
            )}
          </section>
          <details
            className="panel teaching-stage-outline teaching-stage-details"
            open={outlineInitiallyOpen}
          >
            <summary>오늘의 흐름</summary>
            <div className="teaching-outline-heading">
              <span className="muted">선택하면 해당 동작의 타이머가 다시 시작됩니다.</span>
            </div>
            <ol style={{ fontVariantNumeric: 'tabular-nums' }}>
              {steps.map((step, index) => {
                const isTaughtStep = index !== clock.index && (clock.elapsedByStep[index] ?? 0) > 0;
                const isUpcomingStep = index > clock.index;
                return (
                  <li key={step.stepId} className="teaching-outline-row">
                    <button
                      type="button"
                      className={`${index === clock.index ? 'current' : ''} ${
                        isTaughtStep ? 'is-taught' : ''
                      }`.trim()}
                      data-taught={isTaughtStep ? 'true' : undefined}
                      aria-current={index === clock.index ? 'step' : undefined}
                      onClick={() => selectStep(index)}
                    >
                      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {!isRestStep(step) && exerciseMap.get(step.exerciseId) && (
                        <ExerciseThumbnailBadge
                          exercise={exerciseMap.get(step.exerciseId)!}
                          size="xs"
                          decorative
                        />
                      )}
                      <strong>
                        {isRestStep(step)
                          ? '휴식'
                          : (exerciseMap.get(step.exerciseId)?.nameKo ?? '삭제된 동작')}
                      </strong>
                      {isTaughtStep && (
                        <Check
                          size={16}
                          strokeWidth={1.5}
                          className="teaching-outline-done-icon"
                          aria-hidden="true"
                        />
                      )}
                      <small style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatSecondsToMMSS(
                          getStepTiming(step, exerciseMap.get(step.exerciseId)).totalSec,
                        )}
                      </small>
                    </button>
                    {isUpcomingStep && (
                      <span
                        className="teaching-outline-reorder-group"
                        role="group"
                        aria-label={`${index + 1}번 다음 순서 위치 조정`}
                      >
                        <button
                          type="button"
                          className="teaching-outline-reorder-btn"
                          aria-label={`${index + 1}번 순서 위로 이동`}
                          disabled={index <= clock.index + 1}
                          onClick={() => moveUpcomingStep(index, 'up')}
                        >
                          <ArrowUp size={16} strokeWidth={1.5} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="teaching-outline-reorder-btn"
                          aria-label={`${index + 1}번 순서 아래로 이동`}
                          disabled={index >= steps.length - 1}
                          onClick={() => moveUpcomingStep(index, 'down')}
                        >
                          <ArrowDown size={16} strokeWidth={1.5} aria-hidden="true" />
                        </button>
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </details>
        </aside>
      </div>
      <nav
        className="pf-live-thumb-dock"
        data-testid="live-stage-thumb-dock"
        aria-label="모바일 한 손 엄지 조작 도크"
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        <div className="pf-live-thumb-dock__primary">
          <button
            type="button"
            className="pf-live-thumb-dock__btn"
            data-testid="live-thumb-prev-step"
            aria-label="한 손 도크 이전 동작"
            disabled={clock.index === 0}
            onClick={() => selectStep(clockRef.current.index - 1)}
          >
            <span>이전</span>
          </button>
          <button
            type="button"
            className="pf-live-thumb-dock__btn"
            data-testid="live-thumb-minus-15s"
            aria-label="한 손 도크 15초 줄이기"
            disabled={(current?.durationMin ?? 0) <= 0.5 || clock.remainingMs <= 15000}
            onClick={() => adjustFifteenSeconds(-15)}
          >
            -15초
          </button>
          <button
            type="button"
            className="pf-live-thumb-dock__btn is-primary"
            data-testid="live-thumb-play-toggle"
            aria-label={
              clock.running
                ? '한 손 도크 수업 일시정지'
                : clock.elapsedMs > 0
                  ? '한 손 도크 수업 이어서 진행'
                  : '한 손 도크 수업 시작'
            }
            onClick={toggleRunning}
          >
            {clock.running ? (
              <>
                <Pause size={16} strokeWidth={1.5} aria-hidden="true" /> 일시정지
              </>
            ) : (
              <>
                <Play size={16} strokeWidth={1.5} aria-hidden="true" />{' '}
                {clock.elapsedMs > 0 ? '이어서 진행' : '수업 시작'}
              </>
            )}
          </button>
          <button
            type="button"
            className="pf-live-thumb-dock__btn"
            data-testid="live-thumb-plus-15s"
            aria-label="한 손 도크 15초 늘리기"
            onClick={() => adjustFifteenSeconds(15)}
          >
            +15초
          </button>
          <button
            type="button"
            className="pf-live-thumb-dock__btn"
            data-testid="live-thumb-next-step"
            aria-label="한 손 도크 다음 동작"
            disabled={clock.index === steps.length - 1 && !currentIsRest}
            onClick={() =>
              clockRef.current.index === stepsRef.current.length - 1
                ? pauseForReview()
                : selectStep(clockRef.current.index + 1)
            }
          >
            <span>다음 동작</span>
          </button>
        </div>
        <div className="pf-live-thumb-dock__secondary">
          <button
            type="button"
            className={`pf-live-thumb-dock__btn ${
              classVoice.enabled ? 'is-active-toggle' : ''
            }`.trim()}
            data-testid="live-thumb-voice-toggle"
            aria-label="한 손 도크 음성 토글"
            aria-pressed={classVoice.enabled}
            disabled={!classVoice.available}
            onClick={classVoice.toggleEnabled}
          >
            <Volume2 size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>{classVoice.enabled ? '음성 켜짐' : '음성 꺼짐'}</span>
          </button>
          <button
            type="button"
            className={`pf-live-thumb-dock__btn ${
              sensoryCueEnabled ? 'is-active-toggle' : ''
            }`.trim()}
            data-testid="live-thumb-sensory-toggle"
            aria-label="한 손 도크 진동·차임 토글"
            aria-pressed={sensoryCueEnabled}
            onClick={() => {
              const nextEnabled = !sensoryCueEnabled;
              setSensoryCueEnabled(nextEnabled);
              if (!nextEnabled) silenceLiveSensoryCue();
            }}
          >
            <Bell size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>{sensoryCueEnabled ? '벨·진동 켜짐' : '벨·진동 꺼짐'}</span>
          </button>
          {undoState && (
            <button
              type="button"
              className="pf-live-thumb-dock__btn"
              data-testid="live-thumb-undo-btn"
              aria-label="한 손 도크 직전 조작 복구"
              onClick={undoLastStageAction}
            >
              <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>직전 복구</span>
            </button>
          )}
        </div>
      </nav>
      <div className="teaching-stage-footer">
        <label className="teaching-switch">
          <input
            type="checkbox"
            checked={screenOn && screenLock.supported}
            disabled={!screenLock.supported}
            onChange={(event) => setScreenOn(event.target.checked)}
          />
          <Sun size={15} />
          <span>수업 중 화면 켜 두기</span>
        </label>
        <span className="muted" role="status">
          {screenOn ? screenLock.message : '화면 유지 꺼짐'}
        </span>
        <span className="muted">추가 시간은 이번 진행에만 적용됩니다.</span>
      </div>
      {poseMirrorOpen && (
        <LightDismissDialog
          open={poseMirrorOpen}
          onClose={() => setPoseMirrorOpen(false)}
          title="수업 중 정렬 거울 & AI 균형 분석"
          className="pf-pose-camera-dialog"
        >
          <MobilePoseCameraGuide exercise={exercise ?? null} />
        </LightDismissDialog>
      )}
      {dualScreenOpen && (
        <LightDismissDialog
          open={dualScreenOpen}
          onClose={() => setDualScreenOpen(false)}
          title="폰 ↔ 큰 화면 듀얼 연동 & 기구 NFC"
          className="pf-smart-tool-dialog"
        >
          <DualScreenNfcPanel
            activeApparatus={exercise?.apparatus ?? 'reformer'}
            snapshot={{
              sequenceTitle: activeTitle || '실시간 필라테스 수업',
              stepIndex: clock.index,
              totalSteps: Math.max(1, steps.length),
              exerciseId: exercise?.id ?? '',
              exerciseNameKo: currentIsRest ? '휴식 · 호흡 정리' : exercise?.nameKo ?? '현재 동작',
              apparatus: exercise?.apparatus ?? 'reformer',
              springs: (() => {
                const s = current?.customSpringOverride?.trim() || exercise?.springs?.trim() || '';
                return !s || s === 'Bodyweight' ? '맨몸' : s;
              })(),
              nextExerciseNameKo: nextExercise?.nameKo ?? '수업 마무리',
              nextSprings: (() => {
                const s =
                  next?.customSpringOverride?.trim() || nextExercise?.springs?.trim() || '';
                return !s || s === 'Bodyweight' ? '맨몸' : s;
              })(),
              cueLine: currentIsRest
                ? '물 한 모금 마시고 다음 기구 세팅을 준비해 주세요.'
                : exercise?.cues[0] ?? '편안한 호흡으로 척추 정렬을 유지합니다.',
              timerRemainingSec: Math.max(0, Math.ceil(clock.remainingMs / 1000)),
              running: clock.running,
              phaseLabelKo: clock.running ? '진행 중' : '대기 중',
            }}
            onRemoteCommand={(cmd) => {
              if (cmd.type === 'toggle-play') {
                toggleRunning();
              } else if (cmd.type === 'prev' && clockRef.current.index > 0) {
                selectStep(clockRef.current.index - 1);
              } else if (
                cmd.type === 'next' &&
                clockRef.current.index < stepsRef.current.length - 1
              ) {
                selectStep(clockRef.current.index + 1);
              } else if (
                cmd.type === 'jump-step' &&
                typeof cmd.stepIndex === 'number' &&
                cmd.stepIndex >= 0 &&
                cmd.stepIndex < stepsRef.current.length
              ) {
                selectStep(cmd.stepIndex);
              }
            }}
          />
        </LightDismissDialog>
      )}
      {voiceCoachOpen && (
        <LightDismissDialog
          open={voiceCoachOpen}
          onClose={() => setVoiceCoachOpen(false)}
          title="온디바이스 강사 티칭 습관 AI 코치"
          className="pf-smart-tool-dialog"
        >
          <TeachingVoiceCoachPanel
            sequenceTitle={activeTitle || '실시간 필라테스 수업'}
            currentExerciseNameKo={exercise?.nameKo}
          />
        </LightDismissDialog>
      )}
      {aiCoachOpen && (
        <Suspense fallback={null}>
          <LazyRealTimeAiCoachDialog
            open={aiCoachOpen}
            onClose={() => setAiCoachOpen(false)}
            initialExercise={exercise ?? exercises[0] ?? null}
            activeStepIndex={clock.index}
            onApplyLayerToStep={(stepIdx, layer) => {
              applySteps((prev) =>
                prev.map((item, idx) =>
                  idx === stepIdx ? { ...item, selectedLayer: layer } : item,
                ),
              );
              setPlanBNotice(
                layer === 'easy'
                  ? '완화 레이어로 바꿨어요.'
                  : layer === 'hard'
                    ? '심화 레이어로 바꿨어요.'
                    : '표준 레이어로 바꿨어요.',
              );
            }}
            onAppendNoteToStep={(stepIdx, noteLine) => {
              applySteps((prev) =>
                prev.map((item, idx) =>
                  idx === stepIdx
                    ? {
                        ...item,
                        instructorNote: item.instructorNote
                          ? `${item.instructorNote} · ${noteLine}`
                          : noteLine,
                      }
                    : item,
                ),
              );
            }}
          />
        </Suspense>
      )}
      {teleCoPilotOpen && (
        <LightDismissDialog
          open={teleCoPilotOpen}
          onClose={() => setTeleCoPilotOpen(false)}
          title="웹캠 동작 코칭 · 원격 라이브 룸 · 수업 보조 코파일럿"
          maxWidth="1120px"
        >
          <Suspense fallback={null}>
            <LazyTeleCoPilotHub
              initialSubTab="copilot"
              activeStepIndexOverride={clock.index}
              onStepChange={(idx) => selectStep(idx)}
              onApplyLayerToActiveStep={(stepIdx, layer) => {
                applySteps((prev) =>
                  prev.map((item, idx) =>
                    idx === stepIdx ? { ...item, selectedLayer: layer } : item,
                  ),
                );
              }}
            />
          </Suspense>
        </LightDismissDialog>
      )}
      {feedbackCardOpen && (
        <MemberFeedbackCardModal
          open={feedbackCardOpen}
          onClose={() => setFeedbackCardOpen(false)}
          sequenceTitle={activeTitle || '오늘의 필라테스 수업'}
          steps={steps}
          exercises={exercises}
          apparatus={exercise?.apparatus ?? 'reformer'}
        />
      )}
      {exitDialogs}
    </div>
  );
};

function LiveStageMobileSubPageToggle({ stepCount }: { stepCount: number }) {
  const [tab, setTab] = useState<'timer' | 'flow'>('timer');
  useEffect(() => {
    const root = document.querySelector('.teaching-stage');
    if (!root) return;
    root.setAttribute('data-mobile-stage-tab', tab);
    return () => root.removeAttribute('data-mobile-stage-tab');
  }, [tab]);

  return (
    <div className="pf-auto-mobile-only pf-live-stage-subbar">
      <MobileSubPageBar
        ariaLabel="라이브 스테이지 보기 전환"
        activeId={tab}
        options={[
          { id: 'timer', label: '현재 동작·타이머' },
          { id: 'flow', label: '오늘의 흐름', badge: stepCount },
        ]}
        onSelect={setTab}
      />
    </div>
  );
}
