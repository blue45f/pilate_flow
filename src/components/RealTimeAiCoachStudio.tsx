import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Camera,
  Check,
  ChevronDown,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ExerciseMotionArtwork } from './ExerciseMotionArtwork';
import { LightDismissDialog } from './LightDismissDialog';
import { APPARATUS_LABELS, INITIAL_EXERCISES } from '../data/pilatesCatalog';
import {
  ALL_INTERNALIZED_BY_ID,
  resolveFullUnifiedExercisePool,
} from '../data/completePilatesSpecialtyRepertoire';
import { usePilatesStore } from '../store/usePilatesStore';
import type { LayerMode, PilatesExercise } from '../types/pilates';
import { matchesDiscoverySearch } from '../utils/discoverySearch';
import { isImeComposing } from '../utils/imeGuard';
import {
  POSE_ANALYSIS_HEIGHT,
  POSE_ANALYSIS_WIDTH,
  analyzeSilhouetteRgbaFrame,
  analyzeVideoFrameToPose,
  createSyntheticPoseFrame,
  drawPoseLandmarksOnCanvas,
} from '../utils/onDevicePoseAnalyzer';
import {
  AI_COACH_NON_MEDICAL_NOTICE_KO,
  COACH_SIM_FAULT_PRESETS,
  LandmarkExcursionNormalizer,
  RealTimeKinematicCoachSession,
  TEMPO_CADENCE_PRESETS,
  buildExerciseAiCoachProfile,
  buildNonMedicalCoachObservationNote,
  evaluateSimulatedKinematicFrame,
  loadAiCoachPracticeLogs,
  saveAiCoachPracticeLog,
  type AiCoachPracticeLogEntry,
  type CoachSimFaultId,
  type LiveCoachSnapshot,
  type TempoPresetId,
} from '../utils/realtimeAiCoachEngine';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import '../styles/realtime-ai-coach.css';

export interface RealTimeAiCoachStudioProps {
  readonly initialExercise?: PilatesExercise | null;
  readonly activeStepIndex?: number;
  readonly audienceMode?: 'instructor' | 'member';
  readonly onApplyLayerToStep?: (stepIndex: number, layer: LayerMode) => void;
  readonly onAppendNoteToStep?: (stepIndex: number, noteLine: string) => void;
  readonly onSelectExercise?: (exercise: PilatesExercise) => void;
}

function speakKoreanCoachCue(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ko-KR';
    utterance.rate = 0.98;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on restricted browsers
  }
}

export const RealTimeAiCoachStudio: React.FC<RealTimeAiCoachStudioProps> = ({
  initialExercise,
  activeStepIndex,
  audienceMode = 'instructor',
  onApplyLayerToStep,
  onAppendNoteToStep,
  onSelectExercise,
}) => {
  const storeExercises = usePilatesStore((s) => s.exercises);
  const appendExerciseToSequence = usePilatesStore((s) => s.appendExerciseToSequence);

  const unifiedPool = useMemo(
    () => resolveFullUnifiedExercisePool(storeExercises),
    [storeExercises],
  );

  const [selectedExercise, setSelectedExercise] = useState<PilatesExercise>(
    () => initialExercise ?? storeExercises[0] ?? INITIAL_EXERCISES[0]!,
  );

  const profile = useMemo(
    () => buildExerciseAiCoachProfile(selectedExercise),
    [selectedExercise],
  );

  const [coachMode, setCoachMode] = useState<'simulator' | 'camera'>('simulator');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(false);
  const [tempoId, setTempoId] = useState<TempoPresetId>(profile.defaultTempoId);
  const [targetReps, setTargetReps] = useState<number>(profile.recommendedReps);
  const [targetSets, setTargetSets] = useState<number>(profile.recommendedSets);
  const [simFaultId, setSimFaultId] = useState<CoachSimFaultId>('ideal');

  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [practiceLogs, setPracticeLogs] = useState<readonly AiCoachPracticeLogEntry[]>(() =>
    loadAiCoachPracticeLogs(),
  );

  const sessionRef = useRef<RealTimeKinematicCoachSession>(
    new RealTimeKinematicCoachSession(profile, {
      tempoId: profile.defaultTempoId,
      targetReps: profile.recommendedReps,
      targetSets: profile.recommendedSets,
    }),
  );
  const normalizerRef = useRef<LandmarkExcursionNormalizer>(new LandmarkExcursionNormalizer());
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const simStartMsRef = useRef<number | null>(null);
  const simElapsedOffsetSecRef = useRef<number>(0);
  const lastUiSyncMsRef = useRef<number>(0);
  const voiceEnabledRef = useRef<boolean>(voiceEnabled);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  const [snapshot, setSnapshot] = useState<LiveCoachSnapshot>(() =>
    new RealTimeKinematicCoachSession(profile, {
      tempoId: profile.defaultTempoId,
      targetReps: profile.recommendedReps,
      targetSets: profile.recommendedSets,
    }).getSnapshot(0.08),
  );

  const stopCameraTracks = useCallback(() => {
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Strict cleanup of RAF, WebRTC camera stream, and Web Speech TTS on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      stopCameraTracks();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [stopCameraTracks]);

  const startCameraStream = useCallback(async () => {
    setCameraError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraError(
        '이 브라우저 환경에서는 카메라 장치에 연결할 수 없어 3D 기구학 코치 모드로 안전하게 전환했습니다.',
      );
      setCoachMode('simulator');
      return false;
    }
    try {
      stopCameraTracks();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 400 },
        },
        audio: false,
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      normalizerRef.current.reset();
      return true;
    } catch {
      setCameraError(
        '카메라 권한이 허용되지 않았거나 사용 중인 카메라가 없습니다. 카메라 없이도 3D 코치 시뮬레이터에서 모든 호흡·템포 코칭을 바로 사용할 수 있습니다.',
      );
      setCoachMode('simulator');
      return false;
    }
  }, [stopCameraTracks]);

  const safeGet2dContext = (canvas: HTMLCanvasElement | null): CanvasRenderingContext2D | null => {
    if (!canvas) return null;
    if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return null;
    try {
      return canvas.getContext('2d');
    } catch {
      return null;
    }
  };

  // Paint initial static pose guide on overlay canvas when paused in simulator mode
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas || coachMode !== 'simulator' || isRunning) return;
    const ctx = safeGet2dContext(canvas);
    if (!ctx) return;
    const sim = evaluateSimulatedKinematicFrame(
      simElapsedOffsetSecRef.current,
      TEMPO_CADENCE_PRESETS[tempoId],
      simFaultId,
    );
    const frame = createSyntheticPoseFrame(POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT, {
      shoulderTiltDeg: sim.shoulderTiltDeg,
      pelvisTiltDeg: sim.pelvisTiltDeg,
      midlineShift: sim.midlineShift,
    });
    const pose = analyzeSilhouetteRgbaFrame(frame, POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT);
    drawPoseLandmarksOnCanvas(ctx, canvas.width, canvas.height, pose.landmarks, pose.metrics);
  }, [coachMode, isRunning, tempoId, simFaultId, selectedExercise.id]);

  // Ref-driven real-time coaching loop (throttles React state updates to ~14fps while keeping 60fps Canvas HUD)
  useEffect(() => {
    if (!isRunning) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (simStartMsRef.current !== null) {
        simElapsedOffsetSecRef.current += (performance.now() - simStartMsRef.current) / 1000;
        simStartMsRef.current = null;
      }
      return;
    }

    let active = true;
    simStartMsRef.current = performance.now();

    if (voiceEnabledRef.current) {
      speakKoreanCoachCue(profile.voiceScript.setupKo);
    }

    const tick = (nowMs: number) => {
      if (!active) return;

      const canvas = overlayCanvasRef.current;
      const ctx = safeGet2dContext(canvas);

      if (coachMode === 'camera' && videoRef.current) {
        if (!scratchCanvasRef.current && typeof document !== 'undefined') {
          scratchCanvasRef.current = document.createElement('canvas');
        }
        const pose = analyzeVideoFrameToPose(
          videoRef.current,
          scratchCanvasRef.current ?? undefined,
        );
        if (pose) {
          if (ctx && canvas) {
            drawPoseLandmarksOnCanvas(
              ctx,
              canvas.width,
              canvas.height,
              pose.landmarks,
              pose.metrics,
            );
          }
          const exc = normalizerRef.current.pushLandmarks(pose.landmarks);
          const outcome = sessionRef.current.stepFrame(exc, nowMs, pose);
          if (outcome.repJustCompleted && voiceEnabledRef.current) {
            speakKoreanCoachCue(outcome.snapshot.primaryFeedbackKo);
          } else if (outcome.sideSwitched && voiceEnabledRef.current) {
            speakKoreanCoachCue(profile.voiceScript.sideSwitchKo);
          }
          if (nowMs - lastUiSyncMsRef.current >= 75 || outcome.repJustCompleted) {
            lastUiSyncMsRef.current = nowMs;
            setSnapshot(outcome.snapshot);
          }
        }
      } else {
        // 3D & Kinematic Simulator Mode
        const startMs = simStartMsRef.current ?? nowMs;
        const elapsedSec = simElapsedOffsetSecRef.current + (nowMs - startMs) / 1000;
        const sim = evaluateSimulatedKinematicFrame(
          elapsedSec,
          TEMPO_CADENCE_PRESETS[tempoId],
          simFaultId,
        );
        const synth = createSyntheticPoseFrame(POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT, {
          shoulderTiltDeg: sim.shoulderTiltDeg,
          pelvisTiltDeg: sim.pelvisTiltDeg,
          midlineShift: sim.midlineShift,
        });
        const pose = analyzeSilhouetteRgbaFrame(
          synth,
          POSE_ANALYSIS_WIDTH,
          POSE_ANALYSIS_HEIGHT,
        );
        if (ctx && canvas) {
          drawPoseLandmarksOnCanvas(
            ctx,
            canvas.width,
            canvas.height,
            pose.landmarks,
            pose.metrics,
          );
        }
        const outcome = sessionRef.current.stepFrame(sim.excursion01, nowMs, pose);
        if (outcome.repJustCompleted && voiceEnabledRef.current) {
          speakKoreanCoachCue(outcome.snapshot.primaryFeedbackKo);
        } else if (outcome.sideSwitched && voiceEnabledRef.current) {
          speakKoreanCoachCue(profile.voiceScript.sideSwitchKo);
        }
        if (nowMs - lastUiSyncMsRef.current >= 75 || outcome.repJustCompleted) {
          lastUiSyncMsRef.current = nowMs;
          setSnapshot(outcome.snapshot);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      active = false;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isRunning, coachMode, tempoId, simFaultId, profile]);

  const handleSwitchMode = async (nextMode: 'simulator' | 'camera') => {
    if (nextMode === coachMode) return;
    setIsRunning(false);
    if (nextMode === 'camera') {
      setCoachMode('camera');
      const ok = await startCameraStream();
      if (ok) {
        setIsRunning(true);
      }
    } else {
      stopCameraTracks();
      setCoachMode('simulator');
      setCameraError(null);
    }
  };

  const handleToggleRun = async () => {
    if (!isRunning) {
      if (coachMode === 'camera' && !mediaStreamRef.current) {
        const ok = await startCameraStream();
        if (!ok) return;
      }
      setIsRunning(true);
    } else {
      setIsRunning(false);
    }
  };

  const handleResetSession = () => {
    setIsRunning(false);
    sessionRef.current.reset();
    normalizerRef.current.reset();
    simStartMsRef.current = null;
    simElapsedOffsetSecRef.current = 0;
    setSnapshot(sessionRef.current.getSnapshot(0.08));
    setStatusMessage('횟수와 템포 카운터를 초기화했습니다.');
  };

  const handleChangeExercise = (nextExercise: PilatesExercise) => {
    const nextProfile = buildExerciseAiCoachProfile(nextExercise);
    const nextSession = new RealTimeKinematicCoachSession(nextProfile, {
      tempoId: nextProfile.defaultTempoId,
      targetReps: nextProfile.recommendedReps,
      targetSets: nextProfile.recommendedSets,
    });
    setIsRunning(false);
    setSelectedExercise(nextExercise);
    setTempoId(nextProfile.defaultTempoId);
    setTargetReps(nextProfile.recommendedReps);
    setTargetSets(nextProfile.recommendedSets);
    sessionRef.current = nextSession;
    normalizerRef.current.reset();
    simStartMsRef.current = null;
    simElapsedOffsetSecRef.current = 0;
    setSnapshot(nextSession.getSnapshot(0.08));
    setPickerOpen(false);
    onSelectExercise?.(nextExercise);
    setStatusMessage(`‘${nextExercise.nameKo}’ AI 코칭 프로파일로 전환했습니다.`);
  };

  const matchedExercises = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      return unifiedPool.slice(0, 12);
    }
    const matches: PilatesExercise[] = [];
    for (const ex of unifiedPool) {
      if (
        matchesDiscoverySearch(
          [
            ex.nameKo,
            ex.nameEn,
            APPARATUS_LABELS[ex.apparatus].ko,
            ex.springs,
            ...ex.targetMuscles,
            ex.precautions,
          ],
          trimmed,
        )
      ) {
        matches.push(ex);
        if (matches.length >= 18) break;
      }
    }
    return matches;
  }, [unifiedPool, searchQuery]);

  const handleAddCurrentToSequence = () => {
    ensureWorldExercisesInStore([selectedExercise]);
    const beforeLen = usePilatesStore.getState().activeSteps.length;
    appendExerciseToSequence(selectedExercise.id, selectedExercise.blockCategory);
    const afterState = usePilatesStore.getState();
    if (afterState.activeSteps.length === beforeLen + 1) {
      setStatusMessage(`‘${selectedExercise.nameKo}’ 동작을 현재 수업안에 추가했습니다.`);
    } else {
      setStatusMessage(
        afterState.generationError ??
          '현재 수업안의 기구·난이도 조건 또는 중복 여부를 확인해 주세요.',
      );
    }
  };

  const handleSavePracticeRecord = () => {
    const noteLine = buildNonMedicalCoachObservationNote(profile, snapshot);
    const saved = saveAiCoachPracticeLog({
      exerciseId: selectedExercise.id,
      exerciseNameKo: selectedExercise.nameKo,
      apparatusKo: profile.apparatusKo,
      mode: coachMode,
      completedReps: snapshot.completedReps.length,
      completedSets: snapshot.currentSet,
      avgFormScore: snapshot.formScore,
      avgSymmetryScore: snapshot.symmetryScore,
      avgTempoScore: snapshot.tempoScore,
      recommendedLayer: snapshot.recommendedLayer,
      summaryNoteKo: noteLine,
    });
    setPracticeLogs([saved, ...practiceLogs.slice(0, 19)]);
    if (activeStepIndex !== undefined && onAppendNoteToStep) {
      onAppendNoteToStep(activeStepIndex, noteLine);
      setStatusMessage('이번 단계의 강사 관찰 메모와 로컬 연습 기록에 함께 저장했습니다.');
    } else {
      setStatusMessage('이 기기의 AI 코치 연습 기록에 저장했습니다.');
    }
  };

  const easierExercise = profile.easierAlternativeId
    ? ALL_INTERNALIZED_BY_ID.get(profile.easierAlternativeId) ??
      unifiedPool.find((item) => item.id === profile.easierAlternativeId) ??
      null
    : null;
  const harderExercise = profile.harderAlternativeId
    ? ALL_INTERNALIZED_BY_ID.get(profile.harderAlternativeId) ??
      unifiedPool.find((item) => item.id === profile.harderAlternativeId) ??
      null
    : null;

  const sideBadgeKo =
    snapshot.activeSide === 'left'
      ? ' · 좌측'
      : snapshot.activeSide === 'right'
        ? ' · 우측'
        : '';

  const recommendedLayerLabelKo =
    snapshot.recommendedLayer === 'easy'
      ? '완화 (Easy)'
      : snapshot.recommendedLayer === 'hard'
        ? '심화 (Hard)'
        : '표준 (Standard)';

  return (
    <section
      className="pf-ai-coach"
      aria-label="실시간 AI 동작·템포·호흡 코치"
      data-testid="realtime-ai-coach-studio"
    >
      <div className="pf-ai-coach__topbar">
        <div
          className="pf-ai-coach__mode-track"
          role="group"
          aria-label="실시간 AI 코치 모드 선택"
        >
          <button
            type="button"
            className={`pf-ai-coach__mode-btn ${coachMode === 'simulator' ? 'is-active' : ''}`.trim()}
            data-testid="ai-coach-mode-simulator"
            aria-pressed={coachMode === 'simulator'}
            onClick={() => {
              void handleSwitchMode('simulator');
            }}
          >
            <Activity size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>3D·기구학 코치</span>
          </button>
          <button
            type="button"
            className={`pf-ai-coach__mode-btn ${coachMode === 'camera' ? 'is-active' : ''}`.trim()}
            data-testid="ai-coach-mode-camera"
            aria-pressed={coachMode === 'camera'}
            onClick={() => {
              void handleSwitchMode('camera');
            }}
          >
            <Camera size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>실시간 카메라 비전</span>
          </button>
        </div>

        <span className="pf-ai-coach__privacy-tag">
          <ShieldCheck size={14} strokeWidth={1.6} aria-hidden="true" />
          <span>온디바이스 즉시 분석 · 영상 외부 전송 0건</span>
        </span>
      </div>

      {/* Unified 2,100+ Exercise Switcher */}
      <div className="pf-ai-coach__switcher">
        <div className="pf-ai-coach__switcher-head">
          <div className="pf-ai-coach__ex-summary">
            <strong data-testid="ai-coach-active-exercise-name">{selectedExercise.nameKo}</strong>
            <small>
              {profile.apparatusKo} · {profile.positionKo} · Lv {selectedExercise.level} ·{' '}
              {TEMPO_CADENCE_PRESETS[tempoId].badgeKo}
              {profile.careTagLabelsKo.length > 0
                ? ` · ${profile.careTagLabelsKo.slice(0, 2).join(' · ')}`
                : ''}
            </small>
          </div>

          <div className="pf-ai-coach__switcher-actions">
            <button
              type="button"
              className="pf-ai-coach__btn-secondary"
              data-testid="ai-coach-open-exercise-picker"
              aria-expanded={pickerOpen}
              onClick={() => setPickerOpen((prev) => !prev)}
            >
              <Search size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>전 동작 선택 ({unifiedPool.length.toLocaleString('ko-KR')}종)</span>
            </button>
            {audienceMode === 'instructor' && (
              <button
                type="button"
                className="pf-ai-coach__btn-secondary"
                data-testid="ai-coach-add-to-sequence"
                onClick={handleAddCurrentToSequence}
              >
                <Plus size={15} strokeWidth={1.6} aria-hidden="true" />
                <span>수업안 담기</span>
              </button>
            )}
          </div>
        </div>

        {pickerOpen && (
          <div className="pf-ai-coach__picker-panel" data-testid="ai-coach-exercise-picker">
            <label className="pf-ai-coach__search-label">
              <Search size={15} strokeWidth={1.6} aria-hidden="true" />
              <span className="sr-only">내재화된 전체 필라테스 동작 검색</span>
              <input
                type="search"
                data-testid="ai-coach-exercise-search-input"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (isImeComposing(event)) return;
                  if (event.key === 'Enter' && matchedExercises[0]) {
                    event.preventDefault();
                    handleChangeExercise(matchedExercises[0]);
                  }
                }}
                placeholder="동작명, 기구(리포머·체어·아크·점프보드), 근육, 산전·손목 배려 검색"
              />
            </label>
            <div className="pf-ai-coach__picker-results" role="listbox" aria-label="동작 검색 결과">
              {matchedExercises.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={item.id === selectedExercise.id}
                  className={`pf-ai-coach__picker-item ${
                    item.id === selectedExercise.id ? 'is-selected' : ''
                  }`.trim()}
                  onClick={() => handleChangeExercise(item)}
                >
                  <strong>{item.nameKo}</strong>
                  <small>
                    {APPARATUS_LABELS[item.apparatus].ko} · Lv {item.level} ·{' '}
                    {item.targetMuscles.slice(0, 2).join('·')}
                  </small>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {cameraError && (
        <p className="pf-ai-coach__error-banner" role="alert">
          {cameraError}
        </p>
      )}
      {statusMessage && (
        <p className="pf-ai-coach__status-banner" role="status" aria-live="polite">
          {statusMessage}
        </p>
      )}

      <div className="pf-ai-coach__grid">
        {/* Left: Live Vision / 3D Stage */}
        <div className="pf-ai-coach__stage">
          <div className="pf-ai-coach__viewport">
            {coachMode === 'camera' ? (
              <video
                ref={videoRef}
                className="pf-ai-coach__video"
                playsInline
                muted
                aria-label="실시간 온디바이스 자세 코칭 카메라 화면"
              />
            ) : (
              <div className="pf-ai-coach__artwork-wrap">
                <ExerciseMotionArtwork
                  exercise={selectedExercise}
                  phase={snapshot.artworkPhase}
                  decorative={false}
                  className="pf-ai-coach__artwork-img"
                />
              </div>
            )}

            <canvas
              ref={overlayCanvasRef}
              width={480}
              height={300}
              className={`pf-ai-coach__overlay-canvas ${
                coachMode === 'camera' ? 'is-mirrored' : ''
              }`.trim()}
              aria-hidden="true"
            />

            <div className="pf-ai-coach__hud-top">
              <span className="pf-ai-coach__phase-chip" data-testid="ai-coach-phase-chip">
                <i
                  className={`pf-ai-coach__phase-dot ${
                    snapshot.tempoQuality === 'rushed' ? 'is-warning' : ''
                  }`.trim()}
                  aria-hidden="true"
                />
                <span>{profile.phaseLabelsKo[snapshot.phase]}</span>
              </span>
              <span className="pf-ai-coach__breath-badge">
                {snapshot.breathAction === 'inhale'
                  ? '들숨 (Inhale)'
                  : snapshot.breathAction === 'exhale'
                    ? '날숨 (Exhale)'
                    : '호흡 유지·정돈'}
              </span>
            </div>
          </div>

          <div className="pf-ai-coach__excursion-track">
            <div className="pf-ai-coach__excursion-meta">
              <span>{snapshot.breathPromptKo}</span>
              <strong>가동 궤적 {snapshot.excursionPct}%</strong>
            </div>
            <div
              className="pf-ai-coach__excursion-bar"
              role="progressbar"
              aria-label="현재 반복 가동 범위 진행률"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={snapshot.excursionPct}
            >
              <div
                className="pf-ai-coach__excursion-fill"
                style={{ transform: `scaleX(${snapshot.excursionPct / 100})` }}
              />
            </div>
          </div>

          <div className="pf-ai-coach__controls">
            <button
              type="button"
              className="pf-ai-coach__btn-primary"
              data-testid="ai-coach-toggle-run"
              onClick={() => {
                void handleToggleRun();
              }}
            >
              {isRunning ? (
                <>
                  <Pause size={16} strokeWidth={1.7} aria-hidden="true" />
                  <span>일시정지</span>
                </>
              ) : (
                <>
                  <Play size={16} strokeWidth={1.7} aria-hidden="true" />
                  <span>실시간 코칭 시작</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="pf-ai-coach__btn-secondary"
              data-testid="ai-coach-reset-btn"
              onClick={handleResetSession}
            >
              <RotateCcw size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>리셋</span>
            </button>

            <button
              type="button"
              className={`pf-ai-coach__btn-secondary ${voiceEnabled ? 'is-active' : ''}`.trim()}
              data-testid="ai-coach-voice-toggle"
              aria-pressed={voiceEnabled}
              onClick={() => {
                const next = !voiceEnabled;
                setVoiceEnabled(next);
                if (next) {
                  speakKoreanCoachCue(snapshot.primaryFeedbackKo);
                } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
              }}
            >
              {voiceEnabled ? (
                <Volume2 size={15} strokeWidth={1.6} aria-hidden="true" />
              ) : (
                <VolumeX size={15} strokeWidth={1.6} aria-hidden="true" />
              )}
              <span>{voiceEnabled ? '음성 코칭 켜짐' : '음성 코칭 끔'}</span>
            </button>

            <button
              type="button"
              className="pf-ai-coach__btn-secondary"
              data-testid="ai-coach-save-log-btn"
              onClick={handleSavePracticeRecord}
            >
              <Check size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>{activeStepIndex !== undefined ? '관찰 메모 반영' : '연습 기록 저장'}</span>
            </button>
          </div>
        </div>

        {/* Right: Real-Time Telemetry, Checkpoints & Dynamic Adaptation */}
        <div className="pf-ai-coach__inspector">
          <div className="pf-ai-coach__metrics-strip">
            <div className="pf-ai-coach__metric-cell">
              <span className="pf-ai-coach__metric-label">반복 횟수{sideBadgeKo}</span>
              <strong className="pf-ai-coach__metric-val" data-testid="ai-coach-rep-readout">
                {snapshot.currentRep} / {snapshot.targetReps}
              </strong>
              <span className="pf-ai-coach__metric-sub">
                세트 {snapshot.currentSet} / {snapshot.targetSets} (누적{' '}
                {snapshot.completedReps.length}회)
              </span>
            </div>

            <div className="pf-ai-coach__metric-cell">
              <span className="pf-ai-coach__metric-label">좌우 정렬 대칭</span>
              <strong
                className={`pf-ai-coach__metric-val ${
                  snapshot.symmetryScore >= 85 ? 'is-sage' : 'is-warn'
                }`.trim()}
                data-testid="ai-coach-symmetry-readout"
              >
                {snapshot.symmetryScore}점
              </strong>
              <span className="pf-ai-coach__metric-sub">어깨·골반 수평 참고</span>
            </div>

            <div className="pf-ai-coach__metric-cell">
              <span className="pf-ai-coach__metric-label">편심성 템포 제어</span>
              <strong
                className={`pf-ai-coach__metric-val ${
                  snapshot.tempoQuality === 'rushed' ? 'is-warn' : 'is-sage'
                }`.trim()}
                data-testid="ai-coach-tempo-readout"
              >
                {snapshot.tempoScore}점
              </strong>
              <span className="pf-ai-coach__metric-sub">
                {snapshot.lastRepEccentricSec !== null
                  ? `직전 복귀 ${snapshot.lastRepEccentricSec.toFixed(1)}초`
                  : `목표 복귀 ${TEMPO_CADENCE_PRESETS[tempoId].eccentricSec}초`}
              </span>
            </div>
          </div>

          <div className="pf-ai-coach__cue-box" role="status" aria-live="polite">
            <div className="pf-ai-coach__cue-kicker">
              <span>실시간 AI 자세·호흡 큐</span>
              <span>종합 컨트롤 {snapshot.formScore}점</span>
            </div>
            <p className="pf-ai-coach__cue-primary" data-testid="ai-coach-primary-cue">
              {snapshot.primaryFeedbackKo}
            </p>
            <p className="pf-ai-coach__cue-secondary">{snapshot.secondaryFeedbackKo}</p>
          </div>

          <div className="pf-ai-coach__checkpoints" aria-label="생체역학 정렬 체크포인트">
            {profile.checkpoints.map((cp) => (
              <div key={cp.id} className="pf-ai-coach__checkpoint-row">
                <strong>{cp.labelKo}</strong>
                <p>{cp.detailKo}</p>
              </div>
            ))}
          </div>

          {/* Zing / ReformerFlow Dynamic Layer & Variation Adaptation */}
          <div className="pf-ai-coach__adapt-panel" data-testid="ai-coach-adaptive-panel">
            <div className="pf-ai-coach__adapt-head">
              <strong>실시간 적응형 난이도 제안</strong>
              <span className="pf-ai-coach__adapt-badge">{recommendedLayerLabelKo}</span>
            </div>
            <p className="pf-ai-coach__adapt-reason">{snapshot.layerReasonKo}</p>
            <div className="pf-ai-coach__adapt-actions">
              {activeStepIndex !== undefined && onApplyLayerToStep && (
                <button
                  type="button"
                  className="pf-ai-coach__btn-secondary"
                  onClick={() => {
                    onApplyLayerToStep(activeStepIndex, snapshot.recommendedLayer);
                    setStatusMessage(
                      `현재 수업 단계의 레이어를 ‘${recommendedLayerLabelKo}’로 업데이트했습니다.`,
                    );
                  }}
                >
                  <Sparkles size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>현재 단계 레이어 적용</span>
                </button>
              )}
              {easierExercise && (
                <button
                  type="button"
                  className="pf-ai-coach__btn-secondary"
                  onClick={() => handleChangeExercise(easierExercise)}
                >
                  <span>완화 동작으로 전환</span>
                  <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
                </button>
              )}
              {harderExercise && (
                <button
                  type="button"
                  className="pf-ai-coach__btn-secondary"
                  onClick={() => handleChangeExercise(harderExercise)}
                >
                  <span>심화 변형 도전</span>
                  <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Progressive Disclosure 1: Tempo, Reps/Sets & Simulator Fault Tester */}
          <details className="pf-ai-coach__drawer">
            <summary>
              <span>템포 리듬 · 목표 횟수 · 보상 패턴 시뮬레이션</span>
              <ChevronDown size={15} strokeWidth={1.6} aria-hidden="true" />
            </summary>
            <div className="pf-ai-coach__drawer-body">
              <div>
                <span className="pf-ai-coach__metric-label">편심성·동심성 템포 케이던스</span>
                <div className="pf-ai-coach__chip-row" style={{ marginTop: '6px' }}>
                  {(Object.keys(TEMPO_CADENCE_PRESETS) as TempoPresetId[]).map((id) => {
                    const preset = TEMPO_CADENCE_PRESETS[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`pf-ai-coach__chip ${tempoId === id ? 'is-active' : ''}`.trim()}
                        aria-pressed={tempoId === id}
                        onClick={() => {
                          setTempoId(id);
                          sessionRef.current.setTempo(id);
                        }}
                      >
                        {preset.labelKo}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pf-ai-coach__target-inputs">
                <label>
                  <span>목표 반복 횟수 (회)</span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={targetReps}
                    onChange={(event) => {
                      const next = Math.max(1, Math.min(50, Number(event.target.value) || 1));
                      setTargetReps(next);
                      sessionRef.current.setTargets(next, targetSets);
                      setSnapshot(sessionRef.current.getSnapshot());
                    }}
                  />
                </label>
                <label>
                  <span>목표 세트 수 (세트)</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={targetSets}
                    onChange={(event) => {
                      const next = Math.max(1, Math.min(10, Number(event.target.value) || 1));
                      setTargetSets(next);
                      sessionRef.current.setTargets(targetReps, next);
                      setSnapshot(sessionRef.current.getSnapshot());
                    }}
                  />
                </label>
              </div>

              {coachMode === 'simulator' && (
                <div>
                  <span className="pf-ai-coach__metric-label">
                    보상 움직임 감지 시연 프리셋 (강사 리허설·회원 자가 학습용)
                  </span>
                  <div className="pf-ai-coach__chip-row" style={{ marginTop: '6px' }}>
                    {COACH_SIM_FAULT_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`ai-coach-fault-${preset.id}`}
                        className={`pf-ai-coach__chip ${
                          simFaultId === preset.id ? 'is-active' : ''
                        }`.trim()}
                        aria-pressed={simFaultId === preset.id}
                        onClick={() => setSimFaultId(preset.id)}
                      >
                        {preset.labelKo}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </details>

          {/* Progressive Disclosure 2: Local Device Practice History */}
          {practiceLogs.length > 0 && (
            <details className="pf-ai-coach__drawer">
              <summary>
                <span>최근 AI 코치 연습 기록 ({practiceLogs.length}건 · 기기 내 보관)</span>
                <ChevronDown size={15} strokeWidth={1.6} aria-hidden="true" />
              </summary>
              <div className="pf-ai-coach__drawer-body">
                <ul className="pf-ai-coach__history-list">
                  {practiceLogs.slice(0, 6).map((log) => (
                    <li key={log.id} className="pf-ai-coach__history-item">
                      <span>
                        <strong>{log.exerciseNameKo}</strong> · {log.completedReps}회
                      </span>
                      <span>
                        정렬 {log.avgSymmetryScore}점 · 템포 {log.avgTempoScore}점
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          )}
        </div>
      </div>

      <p className="pf-ai-coach__disclaimer">{AI_COACH_NON_MEDICAL_NOTICE_KO}</p>
    </section>
  );
};

export interface RealTimeAiCoachDialogProps extends RealTimeAiCoachStudioProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export const RealTimeAiCoachDialog: React.FC<RealTimeAiCoachDialogProps> = ({
  open,
  onClose,
  ...studioProps
}) => {
  if (!open) return null;
  return (
    <LightDismissDialog
      open={open}
      onClose={onClose}
      title="실시간 AI 동작 · 호흡 · 템포 코치"
      subtitle="온디바이스 자세 정렬 관찰, 편심성 복귀 속도 체크, 자동 횟수 카운트, 한국어 음성 큐를 한 화면에서 지원합니다"
      maxWidth="1040px"
    >
      <RealTimeAiCoachStudio
        key={studioProps.initialExercise?.id ?? 'default'}
        {...studioProps}
      />
    </LightDismissDialog>
  );
};
