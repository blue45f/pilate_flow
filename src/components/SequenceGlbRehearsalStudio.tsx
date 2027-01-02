import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  Edit3,
  ExternalLink,
  FileText,
  MapPin,
  Orbit,
  Pause,
  Play,
  Printer,
  Repeat,
  Share2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { observationIds } from '../features/exerciseTheory/observation';
import type { PilatesExercise, ReformerBrand, SequenceStep } from '../types/pilates';
import type { ApparatusDynamicAsset } from '../utils/apparatusDynamicGlbLoader';
import {
  REHEARSAL_DWELL_OPTIONS,
  REHEARSAL_VOICE_RATE_OPTIONS,
  buildRehearsalStepVoiceBriefingKo,
  buildSequenceGlbRehearsalPlan,
  buildTransitionCheatSheetModel,
  createBrowserRehearsalSpeechBridge,
  filterRehearsalFramesByMode,
  formatRehearsalTimestampMMSS,
  formatTransitionCheatSheetTextKo,
  resolveNextRehearsalFrameIndex,
  type RehearsalDwellSec,
  type RehearsalFilterMode,
  type RehearsalSpeechBridge,
  type RehearsalVoiceRate,
  type SequenceGlbRehearsalFrame,
} from '../utils/sequenceGlbRehearsalEngine';
import {
  computeSessionChainAndTransitionAnalytics,
  describeStepMuscleChainTag,
} from '../utils/sessionChainTransitionAnalytics';
import { prefetchSimdTessellatedMeshOffThread } from '../utils/atelierWorkerClient';
import { buildViewportMeshPrefetchPayload } from '../utils/atelierGlbViewportGeometry';
import {
  AtelierGlbApparatusViewport,
  type MinimalThreeRuntime,
} from './AtelierGlbApparatusViewport';

const observationNotice = '따라 하지 않고 강사 시범만 봐요.';
const captionsOnly = '이 브라우저에서는 자막으로 안내해요.';

// Preparation variants may be practised even when their parent is for observation only.
// Saved steps can restore an exercise from a snapshot under a different identifier.
function isObservation(frame: SequenceGlbRehearsalFrame) {
  return observationIds.has(frame.step.exerciseId) || observationIds.has(frame.exercise.id);
}

export interface SequenceGlbRehearsalStudioProps {
  readonly sequenceTitle: string;
  readonly steps: readonly SequenceStep[];
  readonly exercisesById: ReadonlyMap<string, PilatesExercise>;
  readonly reformerBrand: ReformerBrand;
  readonly targetMinutes: number;
  readonly defaultVoiceEnabled?: boolean;
  readonly defaultFilterMode?: RehearsalFilterMode;
  readonly defaultUltraQualityBoost?: boolean;
  readonly customGlbAsset?: ApparatusDynamicAsset | null;
  readonly threeRuntime?: MinimalThreeRuntime | null;
  readonly speechBridge?: RehearsalSpeechBridge | null;
  readonly onEditStep?: (stepId: string) => void;
  readonly onRevealStep?: (stepId: string) => void;
  readonly onOpenExerciseDetail?: (exercise: PilatesExercise) => void;
  readonly onOpenCopyInWorkbench?: () => void;
  readonly onStartLiveStage?: () => void;
  readonly onClose?: () => void;
  readonly dataTestId?: string;
}

export const SequenceGlbRehearsalStudio: React.FC<SequenceGlbRehearsalStudioProps> = ({
  sequenceTitle,
  steps,
  exercisesById,
  reformerBrand,
  targetMinutes,
  defaultVoiceEnabled = false,
  defaultFilterMode = 'all',
  defaultUltraQualityBoost = false,
  customGlbAsset,
  threeRuntime,
  speechBridge,
  onEditStep,
  onRevealStep,
  onOpenExerciseDetail,
  onOpenCopyInWorkbench,
  onStartLiveStage,
  onClose,
  dataTestId = 'sequence-glb-rehearsal-studio',
}) => {
  const plan = useMemo(
    () => buildSequenceGlbRehearsalPlan(steps, exercisesById, reformerBrand),
    [exercisesById, reformerBrand, steps],
  );

  const resolvedSpeechBridge = useMemo(
    () => speechBridge ?? createBrowserRehearsalSpeechBridge(),
    [speechBridge],
  );

  const [filterMode, setFilterMode] = useState<RehearsalFilterMode>(defaultFilterMode);
  const visibleFrames = useMemo(
    () => filterRehearsalFramesByMode(plan, filterMode),
    [filterMode, plan],
  );

  const [selectedStepId, setSelectedStepId] = useState<string | null>(
    () => visibleFrames[0]?.step.stepId ?? plan.frames[0]?.step.stepId ?? null,
  );
  const [isSequencePlaying, setIsSequencePlaying] = useState<boolean>(true);
  const [dwellSec, setDwellSec] = useState<RehearsalDwellSec>(7);
  const [loopEnabled, setLoopEnabled] = useState<boolean>(true);
  const [stepElapsedMs, setStepElapsedMs] = useState<number>(0);
  const [voiceRehearsalEnabled, setVoiceRehearsalEnabled] =
    useState<boolean>(defaultVoiceEnabled);
  const [voiceRate, setVoiceRate] = useState<RehearsalVoiceRate>(1.02);
  const [voiceFeedbackNoticeKo, setVoiceFeedbackNoticeKo] = useState<string>(() =>
    defaultVoiceEnabled && !resolvedSpeechBridge.isAvailable()
      ? captionsOnly
      : '',
  );
  const [cheatSheetOpen, setCheatSheetOpen] = useState<boolean>(false);
  const [cheatSheetFeedbackKo, setCheatSheetFeedbackKo] = useState<string>('');
  const cheatSheetModel = useMemo(() => {
    const sheet = buildTransitionCheatSheetModel(sequenceTitle, plan, targetMinutes);
    const observationSteps = new Set(plan.frames.filter(isObservation).map((frame) => frame.stepNumber));
    if (observationSteps.size === 0) return sheet;
    return {
      ...sheet,
      rows: sheet.rows.map((row) =>
        observationSteps.has(row.stepNumber)
          ? { ...row, primaryCueKo: observationNotice }
          : row,
      ),
    };
  }, [plan, sequenceTitle, targetMinutes]);
  const rehearsalChainAnalytics = useMemo(
    () => computeSessionChainAndTransitionAnalytics({ steps, exercisesById }),
    [exercisesById, steps],
  );

  const handlePrintCheatSheet = useCallback(() => {
    setCheatSheetOpen(true);
    setCheatSheetFeedbackKo('1페이지 기구·스프링 전환 요약표 인쇄 창을 열었습니다.');
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      try {
        window.print();
      } catch {
        // Ignore headless print errors in test environments
      }
    }
  }, []);

  const handleShareOrCopyCheatSheet = useCallback(async () => {
    const text = `${formatTransitionCheatSheetTextKo(cheatSheetModel)}\n전·후면 체인 ${rehearsalChainAnalytics.anteriorRatioPct}:${rehearsalChainAnalytics.posteriorRatioPct} · 전환 효율 ${rehearsalChainAnalytics.transitionEfficiencyScore}점 (${rehearsalChainAnalytics.efficiencyGradeKo})`;
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    if (nav && typeof nav.share === 'function') {
      try {
        await nav.share({
          title: `${cheatSheetModel.titleKo} · 기구·스프링 전환 치트시트`,
          text,
        });
        setCheatSheetFeedbackKo('기구·스프링 전환 치트시트를 공유했습니다.');
        return;
      } catch {
        // Fall back to clipboard copy when share sheet is dismissed or unsupported
      }
    }
    if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
      try {
        await nav.clipboard.writeText(text);
        setCheatSheetFeedbackKo('기구·스프링 전환 치트시트를 클립보드에 복사했습니다.');
        return;
      } catch {
        // Fall back to visible status
      }
    }
    setCheatSheetOpen(true);
    setCheatSheetFeedbackKo('아래 1페이지 전환 요약표를 직접 선택해 복사하거나 인쇄할 수 있습니다.');
  }, [cheatSheetModel, rehearsalChainAnalytics]);

  const activeVisibleIndex = useMemo(() => {
    if (visibleFrames.length === 0) return 0;
    if (!selectedStepId) return 0;
    const found = visibleFrames.findIndex((item) => item.step.stepId === selectedStepId);
    return found >= 0 ? found : 0;
  }, [selectedStepId, visibleFrames]);

  const activeFrame = visibleFrames[activeVisibleIndex] ?? null;
  const activeFrameIndex = activeFrame?.frameIndex ?? 0;
  const activeStepChainTag = useMemo(
    () =>
      activeFrame
        ? describeStepMuscleChainTag({
            exercise: activeFrame.effectiveExercise,
            blockCategory: activeFrame.step.blockCategory,
            isUnilateralHint:
              Boolean(activeFrame.step.sideMode) && activeFrame.step.sideMode !== 'together',
          })
        : null,
    [activeFrame],
  );

  const observing = !!activeFrame && isObservation(activeFrame);
  const activeVoiceScriptKo = useMemo(() => {
    if (!activeFrame) return '';
    return observing
      ? `${activeFrame.stepNumber}번 ${activeFrame.exercise.nameKo}. ${observationNotice}`
      : buildRehearsalStepVoiceBriefingKo(activeFrame);
  }, [activeFrame, observing]);

  const jumpToFrameIndex = useCallback(
    (planFrameIndex: number) => {
      const target = plan.frames[planFrameIndex];
      if (!target) return;
      setSelectedStepId(target.step.stepId);
      setStepElapsedMs(0);
    },
    [plan.frames],
  );

  const jumpToVisibleIndex = useCallback(
    (visIndex: number) => {
      const target = visibleFrames[visIndex];
      if (!target) return;
      setSelectedStepId(target.step.stepId);
      setStepElapsedMs(0);
    },
    [visibleFrames],
  );

  const handleToggleTransitionFilter = useCallback(() => {
    const nextMode: RehearsalFilterMode =
      filterMode === 'transitions-only' ? 'all' : 'transitions-only';
    const nextVisible = filterRehearsalFramesByMode(plan, nextMode);
    setFilterMode(nextMode);
    setStepElapsedMs(0);
    if (
      nextVisible.length > 0 &&
      (!selectedStepId || !nextVisible.some((item) => item.step.stepId === selectedStepId))
    ) {
      setSelectedStepId(nextVisible[0]!.step.stepId);
    }
  }, [filterMode, plan, selectedStepId]);

  const handleStepDirection = useCallback(
    (direction: 'next' | 'prev') => {
      const { nextIndex } = resolveNextRehearsalFrameIndex(
        activeVisibleIndex,
        visibleFrames.length,
        direction,
        true,
      );
      jumpToVisibleIndex(nextIndex);
    },
    [activeVisibleIndex, jumpToVisibleIndex, visibleFrames.length],
  );

  const handleToggleVoiceRehearsal = useCallback(() => {
    setVoiceRehearsalEnabled((enabled) => !enabled);
  }, []);

  // Captions, speed changes, replay and automatic advances share the same reviewed text.
  const handleReplayVoiceBriefing = useCallback(() => {
    if (!activeVoiceScriptKo) return;
    const spoken =
      resolvedSpeechBridge.isAvailable() &&
      resolvedSpeechBridge.speak(activeVoiceScriptKo, voiceRate);
    setVoiceFeedbackNoticeKo(spoken ? '' : captionsOnly);
  }, [activeVoiceScriptKo, resolvedSpeechBridge, voiceRate]);

  useEffect(() => {
    if (!voiceRehearsalEnabled || !activeVoiceScriptKo) return;
    const spoken =
      resolvedSpeechBridge.isAvailable() &&
      resolvedSpeechBridge.speak(activeVoiceScriptKo, voiceRate);
    let owned = true;
    queueMicrotask(() => {
      if (owned) setVoiceFeedbackNoticeKo(spoken ? '' : captionsOnly);
    });
    return () => {
      owned = false;
      resolvedSpeechBridge.cancel();
    };
  }, [activeVoiceScriptKo, resolvedSpeechBridge, voiceRate, voiceRehearsalEnabled]);

  // Silence TTS immediately when tab hides, page unloads, or rehearsal studio unmounts
  useEffect(() => {
    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        resolvedSpeechBridge.cancel();
      }
    };
    const handlePageHide = () => {
      resolvedSpeechBridge.cancel();
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', handlePageHide);
    }
    return () => {
      resolvedSpeechBridge.cancel();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('pagehide', handlePageHide);
      }
    };
  }, [resolvedSpeechBridge]);

  // Automatic step-to-step rehearsal progression timer
  useEffect(() => {
    if (!isSequencePlaying || visibleFrames.length === 0) return;
    const dwellMs = dwellSec * 1000;
    const tickMs = 200;

    const timerId = window.setInterval(() => {
      setStepElapsedMs((prev) => {
        const nextMs = prev + tickMs;
        if (nextMs < dwellMs) {
          return nextMs;
        }
        const { nextIndex, reachedEnd } = resolveNextRehearsalFrameIndex(
          activeVisibleIndex,
          visibleFrames.length,
          'next',
          loopEnabled,
        );
        if (reachedEnd && !loopEnabled) {
          setIsSequencePlaying(false);
          return dwellMs;
        }
        const nextFrame = visibleFrames[nextIndex];
        if (nextFrame) {
          setSelectedStepId(nextFrame.step.stepId);
        }
        return 0;
      });
    }, tickMs);

    return () => {
      window.clearInterval(timerId);
    };
  }, [activeVisibleIndex, dwellSec, isSequencePlaying, loopEnabled, visibleFrames]);

  const upcomingPrefetchFrames = useMemo(() => {
    if (visibleFrames.length === 0) return [];
    const targets = [];
    const seen = new Set<string>();
    const lookahead = Math.min(3, visibleFrames.length);
    for (let offset = 1; offset <= lookahead; offset += 1) {
      const idx = (activeVisibleIndex + offset) % visibleFrames.length;
      const candidate = visibleFrames[idx];
      if (candidate && !isObservation(candidate) && !seen.has(candidate.step.stepId)) {
        seen.add(candidate.step.stepId);
        targets.push(candidate);
      }
    }
    return targets;
  }, [activeVisibleIndex, visibleFrames]);

  useEffect(() => {
    if (upcomingPrefetchFrames.length === 0) return;
    for (const nextFrame of upcomingPrefetchFrames) {
      const payload = buildViewportMeshPrefetchPayload({
        exercise: nextFrame.effectiveExercise,
        springOverride: nextFrame.step.customSpringOverride,
        customGlbAsset,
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
  }, [customGlbAsset, upcomingPrefetchFrames]);

  if (!activeFrame) {
    return (
      <section
        className="pf-atelier-card"
        data-testid={dataTestId}
        aria-label="시퀀스 3D 연속 리허설"
        style={{ padding: '14px 16px', marginBottom: '12px' }}
      >
        <p style={{ margin: 0, fontSize: '0.875rem', color: '#585248' }}>
          수업 순서에 동작을 1개 이상 추가하면 50분 시퀀스 3D 기구 리허설을 바로 재생할 수 있습니다.
        </p>
      </section>
    );
  }

  const dwellProgressPct = Math.min(
    100,
    Math.round((stepElapsedMs / Math.max(1, dwellSec * 1000)) * 100),
  );

  return (
    <section
      className="pf-atelier-card"
      data-testid={dataTestId}
      data-active-step-index={activeFrame.stepIndex}
      data-active-apparatus={activeFrame.viewApparatus}
      data-sequence-playing={isSequencePlaying ? 'playing' : 'paused'}
      data-rehearsal-filter={filterMode}
      data-visible-frame-count={String(visibleFrames.length)}
      data-worker-prefetched-steps={String(upcomingPrefetchFrames.length)}
      data-voice-rehearsal={voiceRehearsalEnabled ? 'on' : 'off'}
      data-voice-rate={String(voiceRate)}
      aria-label="50분 수업 시퀀스 3D 기구 전환 및 키프레임 연속 리허설"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        padding: '16px 18px',
        marginBottom: '14px',
        border: '1.5px solid rgba(30, 70, 54, 0.24)',
        background: '#FAF8F3',
      }}
    >
      {/* Top Rehearsal Header & Transport Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px 16px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <Orbit size={16} strokeWidth={1.7} aria-hidden="true" color="#1E4636" />
            <strong style={{ fontSize: '1rem', fontWeight: 600, color: '#1C1B18' }}>
              {sequenceTitle || '50분 정규 시퀀스'} · 3D 연속 리허설
            </strong>
            <span
              data-testid={`${dataTestId}-step-counter`}
              style={{
                padding: '3px 9px',
                borderRadius: '8px',
                background: filterMode === 'transitions-only' ? '#9C4A32' : '#1E4636',
                color: '#F8F6F0',
                fontSize: '0.8125rem',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {filterMode === 'transitions-only' && plan.apparatusOrSpringSwitchCount > 0
                ? `${activeVisibleIndex + 1} / ${visibleFrames.length}전환 · ${activeFrame.stepNumber}번 (${activeFrame.sectionLabelKo})`
                : `${activeFrameIndex + 1} / ${plan.frames.length}단계 (${activeFrame.sectionLabelKo})`}
            </span>
            <span
              data-testid={`${dataTestId}-timeline-pill`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '3px 9px',
                borderRadius: '8px',
                background: '#EEF3ED',
                color: '#1E4636',
                fontSize: '0.8125rem',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <Clock3 size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>
                {formatRehearsalTimestampMMSS(activeFrame.cumulativeStartSec)}–
                {formatRehearsalTimestampMMSS(activeFrame.cumulativeEndSec)} / 총{' '}
                {formatRehearsalTimestampMMSS(plan.totalPlannedSec)} (목표 {targetMinutes}분)
              </span>
            </span>
            <span
              data-testid={`${dataTestId}-switch-summary`}
              style={{
                padding: '3px 9px',
                borderRadius: '8px',
                background: '#F4EFE4',
                color: '#5B4631',
                fontSize: '0.75rem',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              기구 전환 {plan.apparatusSwitchCount}회 · 스프링 전환 {plan.springSwitchCount}회 · 세팅 전환{' '}
              {plan.setupTransitionCount}회
            </span>
            <span
              data-testid={`${dataTestId}-chain-efficiency-pill`}
              data-anterior-pct={String(rehearsalChainAnalytics.anteriorRatioPct)}
              data-posterior-pct={String(rehearsalChainAnalytics.posteriorRatioPct)}
              data-efficiency-score={String(rehearsalChainAnalytics.transitionEfficiencyScore)}
              style={{
                padding: '3px 9px',
                borderRadius: '8px',
                background:
                  rehearsalChainAnalytics.chainBalanceFocus === 'balanced' ? '#EEF3ED' : '#FAF4EF',
                color:
                  rehearsalChainAnalytics.chainBalanceFocus === 'balanced' ? '#1E4636' : '#9C4A32',
                fontSize: '0.75rem',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              예상 전·후면 {rehearsalChainAnalytics.anteriorRatioPct}:
              {rehearsalChainAnalytics.posteriorRatioPct} · 전환 효율{' '}
              {rehearsalChainAnalytics.transitionEfficiencyScore}점
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            className="pf-atelier-btn-secondary"
            data-testid={`${dataTestId}-prev-step-btn`}
            style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
            onClick={() => handleStepDirection('prev')}
          >
            <ChevronLeft size={14} strokeWidth={1.7} aria-hidden="true" />
            <span>이전 단계</span>
          </button>

          <button
            type="button"
            className={isSequencePlaying ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
            data-testid={`${dataTestId}-sequence-play-toggle`}
            aria-pressed={isSequencePlaying}
            style={{ minHeight: '36px', padding: '5px 12px', fontSize: '0.8125rem' }}
            onClick={() => {
              setIsSequencePlaying((prev) => {
                if (prev) {
                  resolvedSpeechBridge.cancel();
                }
                return !prev;
              });
            }}
          >
            {isSequencePlaying ? (
              <Pause size={13} strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <Play size={13} strokeWidth={1.8} aria-hidden="true" />
            )}
            <span>{isSequencePlaying ? '연속 전환 일시정지' : '시퀀스 연속 재생'}</span>
          </button>

          <button
            type="button"
            className="pf-atelier-btn-secondary"
            data-testid={`${dataTestId}-next-step-btn`}
            style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
            onClick={() => handleStepDirection('next')}
          >
            <span>다음 단계</span>
            <ChevronRight size={14} strokeWidth={1.7} aria-hidden="true" />
          </button>

          <div
            role="group"
            aria-label="단계별 미리보기 체류 시간"
            style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '4px' }}
          >
            {REHEARSAL_DWELL_OPTIONS.map((opt) => (
              <button
                key={opt.sec}
                type="button"
                data-testid={`${dataTestId}-dwell-${opt.sec}s`}
                aria-pressed={dwellSec === opt.sec}
                className={
                  dwellSec === opt.sec ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'
                }
                style={{ minHeight: '36px', padding: '5px 9px', fontSize: '0.8125rem' }}
                onClick={() => {
                  setDwellSec(opt.sec);
                  setStepElapsedMs(0);
                }}
              >
                {opt.labelKo}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={
              filterMode === 'transitions-only'
                ? 'pf-atelier-btn-primary'
                : 'pf-atelier-btn-secondary'
            }
            data-testid={`${dataTestId}-transition-filter-toggle`}
            aria-pressed={filterMode === 'transitions-only'}
            style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
            onClick={handleToggleTransitionFilter}
          >
            <ArrowLeftRight size={13} strokeWidth={1.7} aria-hidden="true" />
            <span>
              {filterMode === 'transitions-only'
                ? `전환 집중 켜짐 (${plan.apparatusOrSpringSwitchCount})`
                : `전환 집중 (${plan.apparatusOrSpringSwitchCount})`}
            </span>
          </button>

          <button
            type="button"
            className={cheatSheetOpen ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
            data-testid={`${dataTestId}-cheatsheet-toggle`}
            aria-expanded={cheatSheetOpen}
            style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
            onClick={() => setCheatSheetOpen((prev) => !prev)}
          >
            <FileText size={13} strokeWidth={1.7} aria-hidden="true" />
            <span>1페이지 전환 치트시트</span>
          </button>

          <button
            type="button"
            className={loopEnabled ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
            data-testid={`${dataTestId}-loop-toggle`}
            aria-pressed={loopEnabled}
            style={{ minHeight: '36px', padding: '5px 9px', fontSize: '0.8125rem' }}
            onClick={() => setLoopEnabled((v) => !v)}
          >
            <Repeat size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>루프</span>
          </button>

          <button
            type="button"
            className={
              voiceRehearsalEnabled ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'
            }
            data-testid={`${dataTestId}-voice-toggle`}
            aria-pressed={voiceRehearsalEnabled}
            style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
            onClick={handleToggleVoiceRehearsal}
          >
            {voiceRehearsalEnabled ? (
              <Volume2 size={14} strokeWidth={1.7} aria-hidden="true" />
            ) : (
              <VolumeX size={14} strokeWidth={1.7} aria-hidden="true" />
            )}
            <span>{voiceRehearsalEnabled ? '음성 리허설 켜짐' : '음성 리허설'}</span>
          </button>

          {voiceRehearsalEnabled && (
            <>
              <div
                role="group"
                aria-label="안내 속도"
                style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '3px' }}
              >
                {REHEARSAL_VOICE_RATE_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    data-testid={`${dataTestId}-voice-rate-${opt.key}`}
                    aria-pressed={voiceRate === opt.rate}
                    className={
                      voiceRate === opt.rate
                        ? 'pf-atelier-btn-primary'
                        : 'pf-atelier-btn-secondary'
                    }
                    style={{ minHeight: '36px', padding: '4px 8px', fontSize: '0.75rem' }}
                    onClick={() => setVoiceRate(opt.rate)}
                  >
                    {opt.labelKo}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="pf-atelier-btn-secondary"
                data-testid={`${dataTestId}-voice-replay-btn`}
                style={{ minHeight: '36px', padding: '5px 9px', fontSize: '0.8125rem' }}
                onClick={handleReplayVoiceBriefing}
              >
                <Volume2 size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>다시 듣기</span>
              </button>
            </>
          )}

          {onClose && (
            <button
              type="button"
              className="pf-atelier-btn-secondary"
              data-testid={`${dataTestId}-close-btn`}
              aria-label="3D 시퀀스 리허설 닫기"
              style={{ minHeight: '36px', padding: '5px 9px', fontSize: '0.8125rem' }}
              onClick={() => {
                resolvedSpeechBridge.cancel();
                onClose();
              }}
            >
              <X size={14} strokeWidth={1.7} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Web Speech TTS Live Voice Briefing Caption Strip */}
      {voiceRehearsalEnabled && (
        <div
          role="status"
          aria-live="polite"
          data-testid={`${dataTestId}-voice-caption`}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px 12px',
            padding: '8px 12px',
            borderRadius: '10px',
            background: '#EEF3ED',
            border: '1px solid rgba(30, 70, 54, 0.22)',
            fontSize: '0.8125rem',
            color: '#1E4636',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
            <Volume2 size={14} strokeWidth={1.7} aria-hidden="true" />
            <span style={{ color: '#1C1B18' }}>{activeVoiceScriptKo}</span>
          </span>
          {voiceFeedbackNoticeKo && (
            <small style={{ color: '#5B4631', fontWeight: 500 }}>{voiceFeedbackNoticeKo}</small>
          )}
        </div>
      )}

      {/* Horizontal 50-Minute Step Filmstrip with Apparatus-Switch Markers */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div
          role="progressbar"
          aria-label="현재 단계 미리보기 전환 진행률"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={dwellProgressPct}
          style={{
            height: '4px',
            width: '100%',
            borderRadius: '4px',
            background: '#E5E1D5',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${dwellProgressPct}%`,
              background: '#1E4636',
              transition: 'width 180ms linear',
            }}
          />
        </div>

        {filterMode === 'transitions-only' && plan.apparatusOrSpringSwitchCount === 0 && (
          <p
            role="status"
            data-testid={`${dataTestId}-no-transitions-notice`}
            style={{
              margin: 0,
              padding: '6px 10px',
              borderRadius: '8px',
              background: '#F4EFE4',
              color: '#5B4631',
              fontSize: '0.75rem',
              fontWeight: 500,
            }}
          >
            이 시퀀스는 기구·스프링 변경이 없는 단일 세팅 흐름입니다 (시작 세팅 1단계 표시).
          </p>
        )}

        <div
          role="list"
          aria-label="수업 시퀀스 단계 필름스트립"
          data-testid={`${dataTestId}-filmstrip`}
          style={{
            display: 'flex',
            gap: '6px',
            overflowX: 'auto',
            paddingBottom: '4px',
            overscrollBehavior: 'contain',
          }}
        >
          {visibleFrames.map((frame, visibleIdx) => {
            const isCurrent = frame.step.stepId === activeFrame.step.stepId;
            return (
              <button
                key={frame.step.stepId}
                type="button"
                role="listitem"
                data-testid={`${dataTestId}-step-chip-${frame.frameIndex}`}
                data-visible-index={visibleIdx}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => jumpToFrameIndex(frame.frameIndex)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: '3px',
                  minWidth: '148px',
                  minHeight: '58px',
                  padding: '8px 10px',
                  borderRadius: '10px',
                  border: isCurrent
                    ? '1.5px solid #1E4636'
                    : frame.hasApparatusSwitch
                      ? '1px solid rgba(156, 74, 50, 0.45)'
                      : frame.hasSpringSwitch
                        ? '1px solid rgba(30, 70, 54, 0.36)'
                        : '1px solid rgba(28, 27, 24, 0.1)',
                  background: isCurrent ? '#EEF3ED' : '#FFFFFF',
                  color: '#1C1B18',
                  textAlign: 'left',
                  cursor: 'pointer',
                  flexShrink: 0,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    width: '100%',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '4px',
                    fontSize: '0.75rem',
                  }}
                >
                  <span style={{ fontWeight: 600, color: isCurrent ? '#1E4636' : '#585248' }}>
                    {String(frame.stepNumber).padStart(2, '0')} · {frame.viewApparatusLabelKo}
                  </span>
                  {frame.hasApparatusSwitch ? (
                    <span
                      style={{
                        padding: '1px 5px',
                        borderRadius: '4px',
                        background: '#FAEAE5',
                        color: '#9C4A32',
                        fontSize: '0.6875rem',
                        fontWeight: 700,
                      }}
                    >
                      기구 전환
                    </span>
                  ) : frame.hasSpringSwitch ? (
                    <span
                      style={{
                        padding: '1px 5px',
                        borderRadius: '4px',
                        background: '#E8F0EA',
                        color: '#1E4636',
                        fontSize: '0.6875rem',
                        fontWeight: 700,
                      }}
                    >
                      스프링 전환
                    </span>
                  ) : null}
                </div>
                <strong
                  style={{
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    lineHeight: 1.25,
                    display: '-webkit-box',
                    WebkitLineClamp: 1,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {frame.exercise.nameKo}
                </strong>
                <span style={{ fontSize: '0.75rem', color: '#585248' }}>
                  {isObservation(frame) ? '시범 관찰' : frame.setup.springLabelKo} ·{' '}
                  {Math.round(frame.plannedDurationSec / 60)}분
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Apparatus & Setup Transition Briefing Strip */}
      <div
        data-testid={`${dataTestId}-transition-banner`}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px 14px',
          padding: '10px 12px',
          borderRadius: '10px',
          background: activeFrame.hasApparatusSwitch ? '#FDF3EF' : '#F4F1E8',
          border: activeFrame.hasApparatusSwitch
            ? '1px solid rgba(156, 74, 50, 0.32)'
            : '1px solid rgba(28, 27, 24, 0.08)',
          fontSize: '0.8125rem',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '2px 8px',
                borderRadius: '6px',
                background: activeFrame.hasApparatusSwitch ? '#9C4A32' : '#1E4636',
                color: '#F8F6F0',
                fontWeight: 600,
                fontSize: '0.75rem',
              }}
            >
              <ArrowLeftRight size={12} strokeWidth={1.7} aria-hidden="true" />
              <span>
                {activeFrame.hasApparatusSwitch
                  ? `기구 전환 · ${activeFrame.previousApparatusLabelKo} → ${activeFrame.viewApparatusLabelKo}`
                  : activeFrame.transitionChangesKo.length > 0
                    ? '기구 유지 · 세팅 전환'
                    : activeFrameIndex === 0
                      ? '오프닝 시작 세팅'
                      : '무전환 연속 흐름'}
              </span>
            </span>

            <strong style={{ color: '#1C1B18', fontWeight: 600 }}>
              {activeFrame.stepNumber}번 · {activeFrame.exercise.nameKo}{' '}
              ({observing ? '시범 관찰' : activeFrame.layerLabelKo})
            </strong>
            {activeStepChainTag && (
              <span
                data-testid={`${dataTestId}-active-step-chain-pill`}
                data-chain-kind={activeStepChainTag.chainKind}
                style={{
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background:
                    activeStepChainTag.chainKind === 'anterior' ? '#FAF4EF' : '#EEF3ED',
                  color: activeStepChainTag.chainKind === 'anterior' ? '#9C4A32' : '#1E4636',
                  fontSize: '0.73rem',
                  fontWeight: 600,
                }}
              >
                {activeStepChainTag.shortTagKo}
              </span>
            )}

            {activeFrame.precedingRestSec > 0 && (
              <span style={{ color: '#585248', fontWeight: 500 }}>
                (직전 휴식 {Math.round(activeFrame.precedingRestSec / 60)}분 포함)
              </span>
            )}
          </div>

          <div style={{ color: '#3C3A34' }}>
            {activeFrame.transitionChangesKo.length > 0
              ? `전환 체크: ${activeFrame.transitionChangesKo.join(' · ')}`
              : `세팅 요약: ${activeFrame.viewApparatusLabelKo} · ${activeFrame.setup.springLabelKo} · ${activeFrame.setup.boxLabelKo} · ${activeFrame.setup.footbarLabelKo}`}
            {activeFrame.unknownSetupNoticeKo ? ` · ${activeFrame.unknownSetupNoticeKo}` : ''}
          </div>

          {!observing && (activeFrame.step.instructorNote || activeFrame.layerCueKo) && (
            <div style={{ color: '#1E4636', fontWeight: 500 }}>
              티칭 메모: {activeFrame.step.instructorNote || activeFrame.layerCueKo}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {onRevealStep && (
            <button
              type="button"
              className="pf-atelier-btn-secondary"
              data-testid={`${dataTestId}-reveal-step-btn`}
              style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.8125rem' }}
              onClick={() => onRevealStep(activeFrame.step.stepId)}
            >
              <MapPin size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>순서 위치 보기</span>
            </button>
          )}
          {onEditStep && (
            <button
              type="button"
              className="pf-atelier-btn-secondary"
              data-testid={`${dataTestId}-edit-step-btn`}
              style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.8125rem' }}
              onClick={() => onEditStep(activeFrame.step.stepId)}
            >
              <Edit3 size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>이 단계 세팅 편집</span>
            </button>
          )}
          {onOpenExerciseDetail && (
            <button
              type="button"
              className="pf-atelier-btn-secondary"
              data-testid={`${dataTestId}-open-detail-btn`}
              style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.8125rem' }}
              onClick={() => onOpenExerciseDetail(activeFrame.exercise)}
            >
              <ExternalLink size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>동작 상세 카드</span>
            </button>
          )}
          {onOpenCopyInWorkbench && (
            <button
              type="button"
              className="pf-atelier-btn-secondary"
              data-testid={`${dataTestId}-open-copy-btn`}
              style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.8125rem' }}
              onClick={() => {
                resolvedSpeechBridge.cancel();
                onOpenCopyInWorkbench();
              }}
            >
              <Copy size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>사본으로 열기</span>
            </button>
          )}
          {onStartLiveStage && (
            <button
              type="button"
              className="pf-atelier-btn-primary"
              data-testid={`${dataTestId}-start-stage-btn`}
              style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.8125rem' }}
              onClick={() => {
                resolvedSpeechBridge.cancel();
                onStartLiveStage();
              }}
            >
              <Play size={13} strokeWidth={1.7} aria-hidden="true" />
              <span>바로 수업 시작</span>
            </button>
          )}
        </div>
      </div>

      {/* 1-Page Printable & Shareable Instructor Apparatus-Spring Transition Cheat Sheet */}
      {cheatSheetOpen && (
        <div
          className="pf-rehearsal-transition-cheatsheet"
          data-testid={`${dataTestId}-cheatsheet-panel`}
          role="region"
          aria-label="강사용 1페이지 기구 및 스프링 전환 치트시트"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            padding: '14px 16px',
            borderRadius: '12px',
            background: '#FFFFFF',
            border: '1px solid rgba(30, 70, 54, 0.22)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <style>{`
            @media print {
              body * { visibility: hidden; }
              .pf-rehearsal-transition-cheatsheet,
              .pf-rehearsal-transition-cheatsheet * { visibility: visible; }
              .pf-rehearsal-transition-cheatsheet {
                position: fixed;
                inset: 0;
                z-index: 99999;
                border: none !important;
                padding: 16mm !important;
                background: #FFFFFF !important;
              }
              .pf-rehearsal-cheatsheet-no-print { display: none !important; }
            }
          `}</style>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px 12px',
            }}
          >
            <div>
              <strong style={{ fontSize: '0.9375rem', color: '#1C1B18', fontWeight: 600 }}>
                {cheatSheetModel.titleKo} · 1페이지 기구·스프링 전환 치트시트
              </strong>
              <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#585248' }}>
                총 계획 {cheatSheetModel.totalPlannedMMSS} (목표 {cheatSheetModel.targetMinutes}분) · 기구 전환{' '}
                {cheatSheetModel.apparatusSwitchCount}회 · 스프링 전환 {cheatSheetModel.springSwitchCount}회 · 핵심 전환{' '}
                {cheatSheetModel.rows.length}개 구간
              </p>
              <p
                data-testid={`${dataTestId}-cheatsheet-chain-summary`}
                data-anterior-pct={String(rehearsalChainAnalytics.anteriorRatioPct)}
                data-posterior-pct={String(rehearsalChainAnalytics.posteriorRatioPct)}
                data-efficiency-score={String(rehearsalChainAnalytics.transitionEfficiencyScore)}
                style={{
                  margin: '2px 0 0',
                  fontSize: '0.79rem',
                  color: '#1E4636',
                  fontWeight: 600,
                }}
              >
                전·후면 체인 {rehearsalChainAnalytics.anteriorRatioPct}:
                {rehearsalChainAnalytics.posteriorRatioPct} · 기구·스프링 전환 효율{' '}
                {rehearsalChainAnalytics.transitionEfficiencyScore}점 (
                {rehearsalChainAnalytics.efficiencyGradeKo})
              </p>
            </div>
            <div
              className="pf-rehearsal-cheatsheet-no-print"
              style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}
            >
              <button
                type="button"
                className="pf-atelier-btn-primary"
                data-testid={`${dataTestId}-cheatsheet-print-btn`}
                style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.8125rem' }}
                onClick={handlePrintCheatSheet}
              >
                <Printer size={13} strokeWidth={1.7} aria-hidden="true" />
                <span>1페이지 인쇄</span>
              </button>
              <button
                type="button"
                className="pf-atelier-btn-secondary"
                data-testid={`${dataTestId}-cheatsheet-share-btn`}
                style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.8125rem' }}
                onClick={() => void handleShareOrCopyCheatSheet()}
              >
                <Share2 size={13} strokeWidth={1.7} aria-hidden="true" />
                <span>요약 복사·공유</span>
              </button>
            </div>
          </div>

          {cheatSheetFeedbackKo && (
            <p
              role="status"
              aria-live="polite"
              data-testid={`${dataTestId}-cheatsheet-status`}
              className="pf-rehearsal-cheatsheet-no-print"
              style={{
                margin: 0,
                padding: '6px 10px',
                borderRadius: '8px',
                background: '#EEF3ED',
                color: '#1E4636',
                fontSize: '0.8125rem',
                fontWeight: 500,
              }}
            >
              {cheatSheetFeedbackKo}
            </p>
          )}

          <div style={{ overflowX: 'auto' }}>
            <table
              data-testid={`${dataTestId}-cheatsheet-table`}
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '0.8125rem',
                color: '#1C1B18',
                wordBreak: 'keep-all',
              }}
            >
              <thead>
                <tr style={{ borderBottom: '1.5px solid rgba(28, 27, 24, 0.16)', textAlign: 'left' }}>
                  <th style={{ padding: '6px 8px' }}>순서 · 시각</th>
                  <th style={{ padding: '6px 8px' }}>전환 구분 · 동작명</th>
                  <th style={{ padding: '6px 8px' }}>기구 · 스프링 세팅</th>
                  <th style={{ padding: '6px 8px' }}>박스 · 풋바 · 호흡 큐</th>
                </tr>
              </thead>
              <tbody>
                {cheatSheetModel.rows.map((row) => (
                  <tr
                    key={`${row.stepNumber}-${row.timeWindowMMSS}`}
                    style={{ borderBottom: '1px solid rgba(28, 27, 24, 0.08)' }}
                  >
                    <td style={{ padding: '6px 8px', whiteSpace: 'nowrap', fontWeight: 600 }}>
                      #{row.stepNumber} · {row.timeWindowMMSS}
                    </td>
                    <td style={{ padding: '6px 8px' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          marginRight: '6px',
                          padding: '1px 6px',
                          borderRadius: '5px',
                          background: row.transitionBadgeKo.includes('기구') ? '#9C4A32' : '#1E4636',
                          color: '#F8F6F0',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                        }}
                      >
                        {row.transitionBadgeKo}
                      </span>
                      <strong>{row.exerciseNameKo}</strong>
                    </td>
                    <td style={{ padding: '6px 8px', fontWeight: 500 }}>
                      {row.apparatusSummaryKo} · {row.springSummaryKo}
                    </td>
                    <td style={{ padding: '6px 8px', color: '#3C3A34' }}>
                      {row.accessorySummaryKo} — {row.primaryCueKo}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* A generic apparatus animation is not an instructor demonstration. */}
      {observing ? (
        !voiceRehearsalEnabled && (
          <p role="status" style={{ margin: 0, color: '#1E4636' }}>
            {observationNotice}
          </p>
        )
      ) : (
        <AtelierGlbApparatusViewport
          exercise={activeFrame.effectiveExercise}
          springOverride={activeFrame.step.customSpringOverride}
          defaultAutoPlay
          defaultUltraQualityBoost={defaultUltraQualityBoost}
          compact
          customGlbAsset={customGlbAsset}
          threeRuntime={threeRuntime}
          dataTestId={`${dataTestId}-viewport`}
        />
      )}
    </section>
  );
};
