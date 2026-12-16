import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Award,
  Bell,
  Camera,
  Check,
  ChevronDown,
  Copy,
  Crosshair,
  Download,
  Eye,
  Film,
  Hand,
  Maximize2,
  Orbit,
  Pause,
  PenTool,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Video,
  Volume2,
  VolumeX,
  Users,
} from 'lucide-react';
import { ExerciseMotionArtwork } from './ExerciseMotionArtwork';
import { AtelierGlbApparatusViewport } from './AtelierGlbApparatusViewport';
import { GroupPoseCoachView } from './GroupPoseCoachView';
import { LightDismissDialog } from './LightDismissDialog';
import { CoachKineticSchematicStrip } from './StudioVisualIntelligenceCharts';
import { APPARATUS_LABELS, INITIAL_EXERCISES } from '../data/pilatesCatalog';
import {
  ALL_INTERNALIZED_BY_ID,
  resolveFullUnifiedExercisePool,
} from '../data/completePilatesSpecialtyRepertoire';
import type { VisualPhaseId } from '../data/movementVisualRigCatalog';
import { usePilatesStore } from '../store/usePilatesStore';
import type { LayerMode, PilatesExercise } from '../types/pilates';
import { matchesDiscoverySearch } from '../utils/discoverySearch';
import { isImeComposing } from '../utils/imeGuard';
import {
  POSE_ANALYSIS_HEIGHT,
  POSE_ANALYSIS_WIDTH,
  analyzePoseLandmarksBatchGpuOrWasm,
  analyzeSilhouetteRgbaFrame,
  analyzeVideoFrameToPose,
  computePoseProtractorAngles,
  createSyntheticPoseFrame,
  drawPoseLandmarksOnCanvas,
  drawPoseProtractorAndFramingOverlay,
  evaluatePoseFramingCalibration,
  renderPrivacyPoseBackdropOnCanvas,
  type EstimatedPoseLandmarks,
  type PoseFramingCalibrationResult,
  type PoseProtractorAngles,
} from '../utils/onDevicePoseAnalyzer';
import {
  WebGpuPoseCoachingComputeEngine,
  type PoseComputeAcceleratorBackend,
} from '../gpu/webgpuPoseCoachingCompute';
import { initPilatesWasm64Bridge } from '../wasm/pilatesWasm64Bridge';
import { getOrBuildUltraFastSoaIndex } from '../utils/ultraFastSoaIndex';
import {
  AI_COACH_NON_MEDICAL_NOTICE_KO,
  COACH_SIM_FAULT_PRESETS,
  LandmarkExcursionNormalizer,
  RealTimeKinematicCoachSession,
  TEMPO_CADENCE_PRESETS,
  analyzeRecordedMotionTimeline,
  buildExerciseAiCoachProfile,
  buildInstantSampleRecordedReport,
  buildNonMedicalCoachObservationNote,
  evaluateSimulatedKinematicFrame,
  loadAiCoachPracticeLogs,
  saveAiCoachPracticeLog,
  type AiCoachPracticeLogEntry,
  type CoachSimFaultId,
  type LiveCoachSnapshot,
  type RecordedMotionFaultPin,
  type RecordedMotionSample,
  type RecordedVideoAnalysisReport,
  type TempoPresetId,
} from '../utils/realtimeAiCoachEngine';
import {
  loadSkillMasteryMap,
  playStudioBreathMetronomeChime,
  recordSkillMasteryAttempt,
} from '../utils/competitorStudioOpsAndMastery';
import {
  buildTelestrationFeedbackKakaoText,
  computeLineTiltDeg,
  computeThreePointAngleDeg,
  drawTelestrationShapesOnCanvas,
  type TelestrationPoint,
  type TelestrationShape,
  type TelestrationToolKind,
  type WebcamPrivacyFilterMode,
} from '../utils/telePilatesAndCoPilotEngine';
import type { MemberCoreBalance5MinMatPoint } from '../utils/memberHomeCareRecap';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import '../styles/realtime-ai-coach.css';
import '../styles/tele-pilates-copilot.css';

export type CoachMode = 'simulator' | 'camera' | 'recorded';

export interface RealTimeAiCoachStudioProps {
  readonly initialExercise?: PilatesExercise | null;
  readonly initialMode?: CoachMode;
  readonly initialPrivacyMode?: WebcamPrivacyFilterMode;
  readonly activeStepIndex?: number;
  readonly audienceMode?: 'instructor' | 'member';
  readonly homeCareCoreBalancePoint?: MemberCoreBalance5MinMatPoint | null;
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

function downloadMarkdownReport(filename: string, content: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // Ignore in headless test runners
  }
}

function drawKineticMotionTrailOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  excursion01: number,
): void {
  const clamped = Math.max(0.08, Math.min(0.96, excursion01));
  const startX = width * 0.18;
  const endX = width * 0.82;
  const baseY = height * 0.68;
  const archH = height * 0.34;

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 24; i += 1) {
    const u = i / 24;
    const x = startX + u * (endX - startX);
    const y = baseY - Math.sin(u * Math.PI) * archH;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(200, 157, 84, 0.36)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 4]);
  ctx.stroke();

  ctx.setLineDash([]);
  const activeSteps = Math.max(2, Math.round(clamped * 24));
  ctx.beginPath();
  for (let i = 0; i <= activeSteps; i += 1) {
    const u = i / 24;
    const x = startX + u * (endX - startX);
    const y = baseY - Math.sin(u * Math.PI) * archH;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(200, 157, 84, 0.32)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.strokeStyle = '#C89D54';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  const headU = activeSteps / 24;
  const headX = startX + headU * (endX - startX);
  const headY = baseY - Math.sin(headU * Math.PI) * archH;

  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.strokeStyle = '#355441';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(headX, headY, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#9C4A32';
  ctx.fill();
  ctx.restore();
}

export const RealTimeAiCoachStudio: React.FC<RealTimeAiCoachStudioProps> = ({
  initialExercise,
  initialMode = 'simulator',
  initialPrivacyMode = 'mirror',
  activeStepIndex,
  audienceMode = 'instructor',
  homeCareCoreBalancePoint = null,
  onApplyLayerToStep,
  onAppendNoteToStep,
  onSelectExercise,
}) => {
  const storeExercises = usePilatesStore((s) => s.exercises);
  const storeActiveSteps = usePilatesStore((s) => s.activeSteps);
  const appendExerciseToSequence = usePilatesStore((s) => s.appendExerciseToSequence);

  const unifiedPool = useMemo(
    () => resolveFullUnifiedExercisePool(storeExercises),
    [storeExercises],
  );
  const unifiedPoolById = useMemo(
    () => new Map(unifiedPool.map((ex) => [ex.id, ex])),
    [unifiedPool],
  );

  const [selectedExercise, setSelectedExercise] = useState<PilatesExercise>(
    () => initialExercise ?? storeExercises[0] ?? INITIAL_EXERCISES[0]!,
  );

  const profile = useMemo(
    () => buildExerciseAiCoachProfile(selectedExercise),
    [selectedExercise],
  );

  const [coachMode, setCoachMode] = useState<CoachMode>(initialMode);
  const [privacyMode, setPrivacyMode] = useState<WebcamPrivacyFilterMode>(initialPrivacyMode);
  const [showProtractor, setShowProtractor] = useState<boolean>(true);
  const [framingGateEnabled, setFramingGateEnabled] = useState<boolean>(true);
  const [airGestureEnabled, setAirGestureEnabled] = useState<boolean>(false);
  const [pipHudOpen, setPipHudOpen] = useState<boolean>(false);
  const [groupSplitOpen, setGroupSplitOpen] = useState<boolean>(false);
  const [atelierGlbOpen, setAtelierGlbOpen] = useState<boolean>(false);

  const [framingInfo, setFramingInfo] = useState<PoseFramingCalibrationResult>(() => ({
    status: 'ready',
    readinessPct: 96,
    labelKo: '프레임 정렬 완료 · 바로 실시간 자세 코칭을 진행할 수 있어요',
    guideBox: { x: 0.18, y: 0.06, width: 0.64, height: 0.88 },
  }));
  const [protractorAngles, setProtractorAngles] = useState<PoseProtractorAngles>({
    spineVerticalDeg: 0.6,
    leftHipAngleDeg: 176,
    rightHipAngleDeg: 176,
    ribPelvisStackDeltaDeg: 0.8,
    hipSymmetryDeltaDeg: 0,
    kneeSymmetryTiltDeg: 0,
    airGestureRaised: false,
  });
  const [poseComputeBackend, setPoseComputeBackend] =
    useState<PoseComputeAcceleratorBackend>('js-typedarray');
  const gpuPoseEngineRef = useRef<WebGpuPoseCoachingComputeEngine | null>(null);
  const livePoseLandmarksRef = useRef<EstimatedPoseLandmarks[]>([]);

  // Video Telestration state (Future / Kinovea style async frame drawing)
  const [telestrationTool, setTelestrationTool] = useState<TelestrationToolKind>('plumb-line');
  const [telestrationShapes, setTelestrationShapes] = useState<TelestrationShape[]>([]);
  const pendingPointsRef = useRef<TelestrationPoint[]>([]);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(false);
  const [metronomeEnabled, setMetronomeEnabled] = useState<boolean>(false);
  const [masteryMap, setMasteryMap] = useState(() => loadSkillMasteryMap());
  const [tempoId, setTempoId] = useState<TempoPresetId>(profile.defaultTempoId);
  const [targetReps, setTargetReps] = useState<number>(profile.recommendedReps);
  const [targetSets, setTargetSets] = useState<number>(profile.recommendedSets);
  const [simFaultId, setSimFaultId] = useState<CoachSimFaultId>('ideal');

  const [showGhostGuide, setShowGhostGuide] = useState<boolean>(true);
  const [showTrailRibbon, setShowTrailRibbon] = useState<boolean>(true);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.25 | 0.5 | 1>(0.5);
  const [recordedCursorSec, setRecordedCursorSec] = useState<number>(0);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [customRecordedReport, setCustomRecordedReport] =
    useState<RecordedVideoAnalysisReport | null>(null);
  const [isRecordingCameraClip, setIsRecordingCameraClip] = useState<boolean>(false);

  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [practiceLogs, setPracticeLogs] = useState<readonly AiCoachPracticeLogEntry[]>(() =>
    loadAiCoachPracticeLogs(),
  );

  const defaultSampleReport = useMemo(
    () => buildInstantSampleRecordedReport(profile, TEMPO_CADENCE_PRESETS[tempoId]),
    [profile, tempoId],
  );
  const activeRecordedReport = customRecordedReport ?? defaultSampleReport;

  const sessionRef = useRef<RealTimeKinematicCoachSession>(
    new RealTimeKinematicCoachSession(profile, {
      tempoId: profile.defaultTempoId,
      targetReps: profile.recommendedReps,
      targetSets: profile.recommendedSets,
    }),
  );
  const normalizerRef = useRef<LandmarkExcursionNormalizer>(new LandmarkExcursionNormalizer());
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recordedVideoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const liveRecordedSamplesRef = useRef<RecordedMotionSample[]>([]);
  const recordClipStartMsRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const simStartMsRef = useRef<number | null>(null);
  const simElapsedOffsetSecRef = useRef<number>(0);
  const lastUiSyncMsRef = useRef<number>(0);
  const lastAirGestureMsRef = useRef<number>(0);
  const voiceEnabledRef = useRef<boolean>(voiceEnabled);
  const metronomeEnabledRef = useRef<boolean>(metronomeEnabled);
  const telestrationShapesRef = useRef<TelestrationShape[]>(telestrationShapes);
  const prevPhaseRef = useRef<string>('setup');

  useEffect(() => {
    const isJsdom =
      typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
    const hasWebGpu =
      typeof navigator !== 'undefined' &&
      Boolean((navigator as unknown as { gpu?: unknown }).gpu);
    if (isJsdom && !hasWebGpu) {
      return;
    }

    let mounted = true;
    void (async () => {
      const [wasmStatus, gpuEngine] = await Promise.all([
        initPilatesWasm64Bridge(),
        WebGpuPoseCoachingComputeEngine.create(),
      ]);
      if (!mounted) {
        gpuEngine?.dispose();
        return;
      }
      const nextBackend: PoseComputeAcceleratorBackend = gpuEngine
        ? 'webgpu-compute-64'
        : wasmStatus.tier;
      if (gpuEngine) {
        gpuPoseEngineRef.current = gpuEngine;
      }
      setPoseComputeBackend((prev) => (prev === nextBackend ? prev : nextBackend));
    })();
    return () => {
      mounted = false;
      gpuPoseEngineRef.current?.dispose();
      gpuPoseEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  useEffect(() => {
    metronomeEnabledRef.current = metronomeEnabled;
  }, [metronomeEnabled]);

  useEffect(() => {
    telestrationShapesRef.current = telestrationShapes;
  }, [telestrationShapes]);

  const [snapshot, setSnapshot] = useState<LiveCoachSnapshot>(() =>
    new RealTimeKinematicCoachSession(profile, {
      tempoId: profile.defaultTempoId,
      targetReps: profile.recommendedReps,
      targetSets: profile.recommendedSets,
    }).getSnapshot(0.08),
  );

  useEffect(() => {
    if (!isRunning || !metronomeEnabledRef.current) return;
    if (prevPhaseRef.current !== snapshot.phase) {
      prevPhaseRef.current = snapshot.phase;
      playStudioBreathMetronomeChime(snapshot.phase);
    }
  }, [isRunning, snapshot.phase]);

  const cameraRequestEpochRef = useRef(0);
  const stopCameraTracks = useCallback(() => {
    cameraRequestEpochRef.current += 1;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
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

  useEffect(() => {
    return () => {
      if (recordedVideoUrl) {
        try {
          URL.revokeObjectURL(recordedVideoUrl);
        } catch {
          // ignore
        }
      }
    };
  }, [recordedVideoUrl]);

  const startCameraStream = useCallback(async () => {
    setCameraError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraError(
        '이 기기에서는 카메라에 연결할 수 없어 3D 모범 동작 모드로 전환했습니다.',
      );
      setCoachMode('simulator');
      return false;
    }
    stopCameraTracks();
    const requestEpoch = cameraRequestEpochRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 400 },
        },
        audio: false,
      });
      if (requestEpoch !== cameraRequestEpochRef.current) {
        for (const track of stream.getTracks()) track.stop();
        return false;
      }
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      if (requestEpoch !== cameraRequestEpochRef.current) return false;
      normalizerRef.current.reset();
      return true;
    } catch {
      if (requestEpoch !== cameraRequestEpochRef.current) return false;
      setCameraError(
        '카메라 권한이 꺼져 있거나 연결된 카메라가 없습니다. 카메라 없이도 3D 모범 동작과 녹화 영상 분석을 바로 쓸 수 있습니다.',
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

  // Paint initial static pose + protractor + telestration on overlay canvas when paused
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas || isRunning) return;
    const ctx = safeGet2dContext(canvas);
    if (!ctx) return;

    const timeSec =
      coachMode === 'recorded' ? recordedCursorSec : simElapsedOffsetSecRef.current;
    const sim = evaluateSimulatedKinematicFrame(
      timeSec,
      TEMPO_CADENCE_PRESETS[tempoId],
      simFaultId,
    );
    const frame = createSyntheticPoseFrame(POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT, {
      shoulderTiltDeg: sim.shoulderTiltDeg,
      pelvisTiltDeg: sim.pelvisTiltDeg,
      midlineShift: sim.midlineShift,
    });
    const pose = analyzeSilhouetteRgbaFrame(frame, POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT);
    const angles = computePoseProtractorAngles(pose.landmarks, pose.metrics);
    const framing = evaluatePoseFramingCalibration(pose.landmarks);

    if (privacyMode !== 'mirror') {
      renderPrivacyPoseBackdropOnCanvas(
        ctx,
        canvas.width,
        canvas.height,
        privacyMode,
        coachMode === 'camera' ? videoRef.current : null,
        scratchCanvasRef.current,
      );
      // Draw landmarks without clearing backdrop
      const tmp = typeof document !== 'undefined' ? document.createElement('canvas') : null;
      if (tmp) {
        tmp.width = canvas.width;
        tmp.height = canvas.height;
        const tctx = tmp.getContext('2d');
        if (tctx) {
          drawPoseLandmarksOnCanvas(tctx, tmp.width, tmp.height, pose.landmarks, pose.metrics);
          ctx.drawImage(tmp, 0, 0);
        }
      }
    } else {
      drawPoseLandmarksOnCanvas(ctx, canvas.width, canvas.height, pose.landmarks, pose.metrics);
    }

    drawPoseProtractorAndFramingOverlay(
      ctx,
      canvas.width,
      canvas.height,
      pose.landmarks,
      angles,
      framingGateEnabled ? framing : null,
      showProtractor,
    );

    if (showTrailRibbon) {
      drawKineticMotionTrailOverlay(ctx, canvas.width, canvas.height, sim.excursion01);
    }
    if (coachMode === 'recorded' && telestrationShapes.length > 0) {
      drawTelestrationShapesOnCanvas(ctx, canvas.width, canvas.height, telestrationShapes);
    }
  }, [
    coachMode,
    privacyMode,
    showProtractor,
    framingGateEnabled,
    isRunning,
    tempoId,
    simFaultId,
    selectedExercise.id,
    recordedCursorSec,
    showTrailRibbon,
    telestrationShapes,
  ]);

  // Real-time coaching loop across simulator, live camera, and recorded video playback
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

    const renderFrameOverlays = (
      ctx: CanvasRenderingContext2D | null,
      canvas: HTMLCanvasElement | null,
      pose: ReturnType<typeof analyzeSilhouetteRgbaFrame>,
      excursion01: number,
      nowMs: number,
    ) => {
      const angles = computePoseProtractorAngles(pose.landmarks, pose.metrics);
      const framing = evaluatePoseFramingCalibration(pose.landmarks);

      if (airGestureEnabled && angles.airGestureRaised && nowMs - lastAirGestureMsRef.current > 2200) {
        lastAirGestureMsRef.current = nowMs;
        setStatusMessage('손들기 에어 제스처를 감지해 호흡 템포 북마크를 기록했습니다.');
      }

      if (ctx && canvas) {
        if (privacyMode !== 'mirror') {
          renderPrivacyPoseBackdropOnCanvas(
            ctx,
            canvas.width,
            canvas.height,
            privacyMode,
            coachMode === 'camera' ? videoRef.current : null,
            scratchCanvasRef.current,
          );
          const tmp = typeof document !== 'undefined' ? document.createElement('canvas') : null;
          if (tmp) {
            tmp.width = canvas.width;
            tmp.height = canvas.height;
            const tctx = tmp.getContext('2d');
            if (tctx) {
              drawPoseLandmarksOnCanvas(tctx, tmp.width, tmp.height, pose.landmarks, pose.metrics);
              ctx.drawImage(tmp, 0, 0);
            }
          }
        } else {
          drawPoseLandmarksOnCanvas(ctx, canvas.width, canvas.height, pose.landmarks, pose.metrics);
        }

        drawPoseProtractorAndFramingOverlay(
          ctx,
          canvas.width,
          canvas.height,
          pose.landmarks,
          angles,
          framingGateEnabled ? framing : null,
          showProtractor,
        );

        if (showTrailRibbon) {
          drawKineticMotionTrailOverlay(ctx, canvas.width, canvas.height, excursion01);
        }
        if (coachMode === 'recorded' && telestrationShapesRef.current.length > 0) {
          drawTelestrationShapesOnCanvas(
            ctx,
            canvas.width,
            canvas.height,
            telestrationShapesRef.current,
          );
        }
      }

      return { angles, framing };
    };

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
          const exc = normalizerRef.current.pushLandmarks(pose.landmarks);
          const { angles, framing } = renderFrameOverlays(ctx, canvas, pose, exc, nowMs);
          if (recordClipStartMsRef.current > 0) {
            if (livePoseLandmarksRef.current.length < 1024) {
              livePoseLandmarksRef.current.push(pose.landmarks);
            }
            liveRecordedSamplesRef.current.push({
              timestampSec: Number(((nowMs - recordClipStartMsRef.current) / 1000).toFixed(2)),
              excursion01: exc,
              shoulderTiltDeg: pose.metrics.shoulderTiltDeg,
              pelvisTiltDeg: pose.metrics.pelvisTiltDeg,
              symmetryScore: pose.metrics.balanceScore,
            });
          }
          const outcome = sessionRef.current.stepFrame(exc, nowMs, pose);
          if (outcome.repJustCompleted && voiceEnabledRef.current) {
            speakKoreanCoachCue(outcome.snapshot.primaryFeedbackKo);
          } else if (outcome.sideSwitched && voiceEnabledRef.current) {
            speakKoreanCoachCue(profile.voiceScript.sideSwitchKo);
          }
          if (nowMs - lastUiSyncMsRef.current >= 85 || outcome.repJustCompleted) {
            lastUiSyncMsRef.current = nowMs;
            setFramingInfo(framing);
            setProtractorAngles(angles);
            setSnapshot(outcome.snapshot);
          }
        }
      } else if (coachMode === 'recorded' && recordedVideoUrl && recordedVideoRef.current) {
        if (!scratchCanvasRef.current && typeof document !== 'undefined') {
          scratchCanvasRef.current = document.createElement('canvas');
        }
        const vid = recordedVideoRef.current;
        vid.playbackRate = playbackSpeed;
        const pose = analyzeVideoFrameToPose(vid, scratchCanvasRef.current ?? undefined);
        const curSec = vid.currentTime || 0;
        if (pose) {
          const exc = normalizerRef.current.pushLandmarks(pose.landmarks);
          const { angles, framing } = renderFrameOverlays(ctx, canvas, pose, exc, nowMs);
          const outcome = sessionRef.current.stepFrame(exc, nowMs, pose);
          if (nowMs - lastUiSyncMsRef.current >= 85 || outcome.repJustCompleted) {
            lastUiSyncMsRef.current = nowMs;
            setRecordedCursorSec(Number(curSec.toFixed(1)));
            setFramingInfo(framing);
            setProtractorAngles(angles);
            setSnapshot(outcome.snapshot);
          }
        }
      } else {
        const startMs = simStartMsRef.current ?? nowMs;
        const speedFactor = coachMode === 'recorded' ? playbackSpeed : 1;
        const elapsedSec =
          simElapsedOffsetSecRef.current + ((nowMs - startMs) / 1000) * speedFactor;
        const activeFault: CoachSimFaultId =
          coachMode === 'recorded'
            ? elapsedSec % 12 < 4
              ? 'ideal'
              : elapsedSec % 12 < 8
                ? 'shoulder-shrug'
                : 'rushed-return'
            : simFaultId;
        const sim = evaluateSimulatedKinematicFrame(
          elapsedSec,
          TEMPO_CADENCE_PRESETS[tempoId],
          activeFault,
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
        const { angles, framing } = renderFrameOverlays(
          ctx,
          canvas,
          pose,
          sim.excursion01,
          nowMs,
        );
        const outcome = sessionRef.current.stepFrame(sim.excursion01, nowMs, pose);
        if (outcome.repJustCompleted && voiceEnabledRef.current) {
          speakKoreanCoachCue(outcome.snapshot.primaryFeedbackKo);
        } else if (outcome.sideSwitched && voiceEnabledRef.current) {
          speakKoreanCoachCue(profile.voiceScript.sideSwitchKo);
        }
        if (nowMs - lastUiSyncMsRef.current >= 85 || outcome.repJustCompleted) {
          lastUiSyncMsRef.current = nowMs;
          if (coachMode === 'recorded') {
            setRecordedCursorSec(Number((elapsedSec % activeRecordedReport.durationSec).toFixed(1)));
          }
          setFramingInfo(framing);
          setProtractorAngles(angles);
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
  }, [
    isRunning,
    coachMode,
    privacyMode,
    showProtractor,
    framingGateEnabled,
    airGestureEnabled,
    tempoId,
    simFaultId,
    profile,
    recordedVideoUrl,
    playbackSpeed,
    showTrailRibbon,
    activeRecordedReport.durationSec,
  ]);

  const handleSwitchMode = async (nextMode: CoachMode) => {
    if (nextMode === coachMode) return;
    setIsRunning(false);
    setIsRecordingCameraClip(false);
    recordClipStartMsRef.current = 0;

    if (nextMode === 'camera') {
      setCoachMode('camera');
      const ok = await startCameraStream();
      if (ok) {
        setIsRunning(true);
      }
    } else if (nextMode === 'recorded') {
      stopCameraTracks();
      setCoachMode('recorded');
      setCameraError(null);
      setRecordedCursorSec(0);
      setStatusMessage(
        '녹화 영상 분석 모드입니다. 화면 위에 정렬선·관절각·포커스 서클을 그리거나 흔들림 핀을 눌러 슬로우 모션으로 비교해 보세요.',
      );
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
      if (coachMode === 'recorded' && recordedVideoRef.current && recordedVideoUrl) {
        recordedVideoRef.current.playbackRate = playbackSpeed;
        await recordedVideoRef.current.play().catch(() => undefined);
      }
      setIsRunning(true);
    } else {
      if (coachMode === 'recorded' && recordedVideoRef.current) {
        recordedVideoRef.current.pause();
      }
      setIsRunning(false);
    }
  };

  const handleCanvasPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (coachMode !== 'recorded') return;
    const cv = overlayCanvasRef.current;
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const nx = rect.width > 0 ? Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) : 0.5;
    const ny = rect.height > 0 ? Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) : 0.5;

    const nextPts = [...pendingPointsRef.current, { x: nx, y: ny }];
    if (telestrationTool === 'focus-circle') {
      const shape: TelestrationShape = {
        id: `tele-circle-${Date.now()}`,
        kind: 'focus-circle',
        timestampSec: recordedCursorSec,
        points: [{ x: nx, y: ny }, { x: Math.min(0.95, nx + 0.08), y: ny }],
        labelKo: `정렬 체크 포인트 (${recordedCursorSec.toFixed(1)}초)`,
      };
      pendingPointsRef.current = [];
      setTelestrationShapes((prev) => [...prev, shape]);
      setStatusMessage('영상 프레임에 원형 포커스 마커를 표시했습니다.');
      return;
    }

    if (telestrationTool === 'plumb-line') {
      if (nextPts.length < 2) {
        pendingPointsRef.current = nextPts;
        setStatusMessage('기준선 끝점을 한 번 더 클릭해 주세요.');
        return;
      }
      const tilt = computeLineTiltDeg(nextPts[0]!, nextPts[1]!);
      const shape: TelestrationShape = {
        id: `tele-line-${Date.now()}`,
        kind: 'plumb-line',
        timestampSec: recordedCursorSec,
        points: nextPts.slice(0, 2),
        labelKo: `수평·수직 편차 ${tilt >= 0 ? `+${tilt}` : tilt}°`,
        computedAngleDeg: tilt,
      };
      pendingPointsRef.current = [];
      setTelestrationShapes((prev) => [...prev, shape]);
      setStatusMessage(`정렬 기준선을 추가했습니다 (${shape.labelKo}).`);
      return;
    }

    // angle-arc requires 3 clicks (A -> vertex B -> C)
    if (nextPts.length < 3) {
      pendingPointsRef.current = nextPts;
      setStatusMessage(
        nextPts.length === 1
          ? '관절 꼭짓점(중심 관절)을 클릭해 주세요.'
          : '마지막 연결 지점을 클릭하면 관절 각도가 계산됩니다.',
      );
      return;
    }
    const deg = computeThreePointAngleDeg(nextPts[0]!, nextPts[1]!, nextPts[2]!);
    const shape: TelestrationShape = {
      id: `tele-angle-${Date.now()}`,
      kind: 'angle-arc',
      timestampSec: recordedCursorSec,
      points: nextPts.slice(0, 3),
      labelKo: `관절각 ${deg}°`,
      computedAngleDeg: deg,
    };
    pendingPointsRef.current = [];
    setTelestrationShapes((prev) => [...prev, shape]);
    setStatusMessage(`관절 각도기를 표시했습니다 (${deg}°).`);
  };

  const handleAddSampleTelestrationStamp = () => {
    const lineShape: TelestrationShape = {
      id: `stamp-line-${Date.now()}`,
      kind: 'plumb-line',
      timestampSec: recordedCursorSec,
      points: [
        { x: 0.34, y: 0.28 },
        { x: 0.66, y: 0.3 },
      ],
      labelKo: '어깨 수평선 +2.1°',
      computedAngleDeg: 2.1,
    };
    const angleShape: TelestrationShape = {
      id: `stamp-ang-${Date.now() + 1}`,
      kind: 'angle-arc',
      timestampSec: recordedCursorSec,
      points: [
        { x: 0.42, y: 0.3 },
        { x: 0.44, y: 0.55 },
        { x: 0.46, y: 0.78 },
      ],
      labelKo: `고관절 정렬 ${Math.round(protractorAngles.leftHipAngleDeg)}°`,
      computedAngleDeg: protractorAngles.leftHipAngleDeg,
    };
    setTelestrationShapes((prev) => [...prev, lineShape, angleShape]);
    setStatusMessage('어깨 수평 기준선과 고관절 각도기 가이드를 프레임에 자동 배치했습니다.');
  };

  const handleCopyTelestrationKakao = async () => {
    const text = buildTelestrationFeedbackKakaoText({
      memberCallNameKo: '회원님',
      exerciseNameKo: selectedExercise.nameKo,
      symmetryScore: snapshot.symmetryScore,
      tempoScore: snapshot.tempoScore,
      shapes: telestrationShapes,
      primaryCueKo: snapshot.primaryFeedbackKo,
    });
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text).catch(() => undefined);
    }
    setStatusMessage('프레임 주석과 자세 피드백 카카오톡 노트를 클립보드에 복사했습니다.');
  };

  const handleToggleCameraClipRecord = () => {
    if (!mediaStreamRef.current) return;
    if (isRecordingCameraClip) {
      setIsRecordingCameraClip(false);
      const durationSec = Math.max(
        3,
        (performance.now() - recordClipStartMsRef.current) / 1000,
      );
      recordClipStartMsRef.current = 0;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (livePoseLandmarksRef.current.length > 0) {
        void analyzePoseLandmarksBatchGpuOrWasm(
          livePoseLandmarksRef.current,
          gpuPoseEngineRef.current,
        ).then((batchRes) => {
          setPoseComputeBackend(batchRes.backend);
        });
      }
      const report = analyzeRecordedMotionTimeline(
        profile,
        liveRecordedSamplesRef.current,
        durationSec,
        TEMPO_CADENCE_PRESETS[tempoId],
        '방금 촬영한 내 동작 클립',
      );
      setCustomRecordedReport(report);
      stopCameraTracks();
      setIsRunning(false);
      setCoachMode('recorded');
      setStatusMessage('방금 녹화한 내 동작을 시간대별로 분석했습니다. 아래 핀과 텔레스테이션 도구를 사용해 보세요.');
      return;
    }

    livePoseLandmarksRef.current = [];
    liveRecordedSamplesRef.current = [];
    recordedChunksRef.current = [];
    recordClipStartMsRef.current = performance.now();
    setIsRecordingCameraClip(true);

    if (typeof MediaRecorder !== 'undefined') {
      try {
        const rec = new MediaRecorder(mediaStreamRef.current);
        rec.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            recordedChunksRef.current.push(ev.data);
          }
        };
        rec.onstop = () => {
          if (recordedChunksRef.current.length > 0) {
            const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
            const nextUrl = URL.createObjectURL(blob);
            setRecordedVideoUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return nextUrl;
            });
          }
        };
        rec.start(250);
        mediaRecorderRef.current = rec;
      } catch {
        // Fallback: pose samples are still captured in liveRecordedSamplesRef
      }
    }
    setStatusMessage('내 동작을 녹화 중입니다. 1~2회 반복한 뒤 ‘녹화 마치고 분석’을 눌러 주세요.');
  };

  const handleUploadVideoFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    stopCameraTracks();
    setIsRecordingCameraClip(false);
    recordClipStartMsRef.current = 0;
    setIsRunning(false);
    const nextUrl = URL.createObjectURL(file);
    setRecordedVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    const report = buildInstantSampleRecordedReport(
      profile,
      TEMPO_CADENCE_PRESETS[tempoId],
      file.name,
    );
    setCustomRecordedReport(report);
    setRecordedCursorSec(0);
    setSelectedPinId(report.pins[0]?.id ?? null);
    setCoachMode('recorded');
    setStatusMessage(
      `‘${file.name}’ 영상을 불러왔습니다. 0.25배·0.5배 슬로우 모션과 텔레스테이션 정렬선을 활용해 보세요.`,
    );
  };

  const seekRecordedToSec = (targetSec: number, pin?: RecordedMotionFaultPin) => {
    const clamped = Math.max(0, Math.min(activeRecordedReport.durationSec, targetSec));
    setIsRunning(false);
    setRecordedCursorSec(Number(clamped.toFixed(1)));
    simElapsedOffsetSecRef.current = clamped;
    if (recordedVideoRef.current && recordedVideoUrl) {
      try {
        recordedVideoRef.current.pause();
        recordedVideoRef.current.currentTime = clamped;
      } catch {
        // ignore in jsdom
      }
    }
    const matchingSample =
      activeRecordedReport.samples.find((s) => Math.abs(s.timestampSec - clamped) <= 0.3) ??
      null;
    const exc = pin ? pin.excursionPct / 100 : matchingSample?.excursion01 ?? 0.5;
    const nextSnap = sessionRef.current.getSnapshot(exc);
    setSnapshot(
      pin
        ? {
            ...nextSnap,
            excursionPct: pin.excursionPct,
            symmetryScore: pin.symmetryScore,
            primaryFeedbackKo: pin.titleKo,
            secondaryFeedbackKo: pin.cueKo,
          }
        : nextSnap,
    );
    if (pin) {
      setSelectedPinId(pin.id);
    }
  };

  const handleSelectPhaseCut = (phaseCut: VisualPhaseId) => {
    const targetExc = phaseCut === 'start' ? 0.08 : phaseCut === 'middle' ? 0.88 : 0.22;
    setIsRunning(false);
    setSnapshot(sessionRef.current.getSnapshot(targetExc));
  };

  const handleResetSession = () => {
    setIsRunning(false);
    sessionRef.current.reset();
    normalizerRef.current.reset();
    simStartMsRef.current = null;
    simElapsedOffsetSecRef.current = 0;
    pendingPointsRef.current = [];
    setRecordedCursorSec(0);
    setSelectedPinId(null);
    setSnapshot(sessionRef.current.getSnapshot(0.08));
    setStatusMessage('횟수와 속도 기록을 처음 상태로 돌렸습니다.');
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
    setCustomRecordedReport(null);
    setTelestrationShapes([]);
    pendingPointsRef.current = [];
    setSelectedPinId(null);
    setRecordedCursorSec(0);
    sessionRef.current = nextSession;
    normalizerRef.current.reset();
    simStartMsRef.current = null;
    simElapsedOffsetSecRef.current = 0;
    setSnapshot(nextSession.getSnapshot(0.08));
    setPickerOpen(false);
    setSearchQuery('');
    onSelectExercise?.(nextExercise);
  };

  const handleAddCurrentToSequence = () => {
    ensureWorldExercisesInStore([selectedExercise]);
    const beforeLen = usePilatesStore.getState().activeSteps.length;
    appendExerciseToSequence(selectedExercise.id, selectedExercise.blockCategory);
    const afterState = usePilatesStore.getState();
    if (afterState.activeSteps.length === beforeLen + 1) {
      setStatusMessage(`‘${selectedExercise.nameKo}’ 동작을 현재 수업안 끝에 담았습니다.`);
    } else {
      setStatusMessage(
        afterState.generationError ??
          `‘${selectedExercise.nameKo}’ 추가 전 현재 수업의 기구·난이도 설정을 확인해 주세요.`,
      );
    }
  };

  const handleSavePracticeRecord = () => {
    const note = buildNonMedicalCoachObservationNote(profile, snapshot);
    const saved = saveAiCoachPracticeLog({
      exerciseId: selectedExercise.id,
      exerciseNameKo: selectedExercise.nameKo,
      apparatusKo: profile.apparatusKo,
      mode: coachMode,
      completedReps:
        coachMode === 'recorded'
          ? activeRecordedReport.detectedReps
          : Math.max(1, snapshot.completedReps.length),
      completedSets: snapshot.currentSet,
      avgFormScore: coachMode === 'recorded' ? activeRecordedReport.overallScore : snapshot.formScore,
      avgSymmetryScore:
        coachMode === 'recorded' ? activeRecordedReport.avgSymmetryScore : snapshot.symmetryScore,
      avgTempoScore:
        coachMode === 'recorded' ? activeRecordedReport.avgTempoScore : snapshot.tempoScore,
      recommendedLayer: snapshot.recommendedLayer,
      summaryNoteKo: note,
    });
    setPracticeLogs((prev) => [saved, ...prev].slice(0, 30));
    const masteryRes = recordSkillMasteryAttempt(selectedExercise, saved.avgFormScore);
    setMasteryMap(masteryRes.nextMap);
    if (activeStepIndex !== undefined && onAppendNoteToStep) {
      onAppendNoteToStep(activeStepIndex, note);
      setStatusMessage('현재 수업 단계 메모에 자세 관찰 기록을 남겼습니다.');
    } else if (masteryRes.newlyMastered) {
      setStatusMessage(
        `‘${selectedExercise.nameKo}’ 85점 이상 2회 통과로 스킬 마스터 인증을 획득했습니다!`,
      );
    } else {
      setStatusMessage(
        `연습 기록을 저장했습니다 (스킬 인증 ${Math.min(2, masteryRes.entry.passCount)}/2회 통과).`,
      );
    }
  };

  const bestAndCautionReps = useMemo(() => {
    if (snapshot.completedReps.length === 0) return null;
    const sorted = [...snapshot.completedReps].sort(
      (a, b) => b.symmetryScore + b.tempoScore - (a.symmetryScore + a.tempoScore),
    );
    return {
      best: sorted[0]!,
      caution: sorted[sorted.length - 1]!,
    };
  }, [snapshot.completedReps]);

  const soaCatalogIndex = useMemo(
    () => getOrBuildUltraFastSoaIndex(unifiedPool),
    [unifiedPool],
  );

  const matchedExercises = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) {
      return unifiedPool.slice(0, 36);
    }
    const qLower = q.toLowerCase();
    const results: PilatesExercise[] = [];
    for (let idx = 0; idx < unifiedPool.length; idx += 1) {
      const item = unifiedPool[idx]!;
      const fastHit = qLower.length >= 2 && soaCatalogIndex.normalizedBlob[idx]?.includes(qLower);
      const matched =
        fastHit ||
        matchesDiscoverySearch(
          [
            item.nameKo,
            item.nameEn,
            APPARATUS_LABELS[item.apparatus].ko,
            ...item.targetMuscles,
            ...item.cues,
          ],
          q,
        );
      if (matched) {
        results.push(item);
        if (results.length >= 48) break;
      }
    }
    return results;
  }, [unifiedPool, soaCatalogIndex, searchQuery]);

  const easierExercise = profile.easierAlternativeId
    ? ALL_INTERNALIZED_BY_ID.get(profile.easierAlternativeId) ?? null
    : null;
  const harderExercise = profile.harderAlternativeId
    ? ALL_INTERNALIZED_BY_ID.get(profile.harderAlternativeId) ?? null
    : null;

  const recommendedLayerLabelKo =
    snapshot.recommendedLayer === 'easy'
      ? '완화 (Easy)'
      : snapshot.recommendedLayer === 'hard'
        ? '심화 (Hard)'
        : '기본 (Standard)';

  const sideBadgeKo =
    snapshot.activeSide === 'left'
      ? ' · 왼쪽'
      : snapshot.activeSide === 'right'
        ? ' · 오른쪽'
        : '';

  return (
    <section
      className="pf-ai-coach"
      aria-label="실시간 AI 자세 및 녹화 영상 분석 코치"
      data-testid="realtime-ai-coach-studio"
    >
      {/* Top Mode & Privacy Bar */}
      <div className="pf-ai-coach__topbar">
        <div className="pf-ai-coach__mode-group" role="group" aria-label="코칭 방식 선택">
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
            <span>3D 모범 동작</span>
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
            <span>실시간 카메라</span>
          </button>
          <button
            type="button"
            className={`pf-ai-coach__mode-btn ${coachMode === 'recorded' ? 'is-active' : ''}`.trim()}
            data-testid="ai-coach-mode-recorded"
            aria-pressed={coachMode === 'recorded'}
            onClick={() => {
              void handleSwitchMode('recorded');
            }}
          >
            <Film size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>녹화 영상 분석</span>
          </button>
        </div>

        <span className="pf-ai-coach__privacy-tag">
          <ShieldCheck size={14} strokeWidth={1.6} aria-hidden="true" />
          <span>기기 내 즉시 분석 · 영상 외부 전송 없음</span>
        </span>
      </div>

      {homeCareCoreBalancePoint && (
        <div
          data-testid="ai-coach-member-core-balance-banner"
          data-chain-focus={homeCareCoreBalancePoint.focusKind}
          data-anterior-pct={String(homeCareCoreBalancePoint.anteriorPct)}
          data-posterior-pct={String(homeCareCoreBalancePoint.posteriorPct)}
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            background:
              homeCareCoreBalancePoint.focusKind === 'balanced' ? '#EEF3ED' : '#FAF4EF',
            border:
              homeCareCoreBalancePoint.focusKind === 'balanced'
                ? '1px solid rgba(30, 70, 54, 0.22)'
                : '1px solid rgba(156, 74, 50, 0.24)',
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
            fontVariantNumeric: 'tabular-nums',
            wordBreak: 'keep-all',
          }}
        >
          <strong
            style={{
              fontSize: '0.82rem',
              color:
                homeCareCoreBalancePoint.focusKind === 'balanced' ? '#1E4636' : '#9C4A32',
            }}
          >
            {homeCareCoreBalancePoint.badgeKo} · {homeCareCoreBalancePoint.durationKo}
          </strong>
          <span style={{ fontSize: '0.79rem', color: '#3F3A32', lineHeight: 1.45 }}>
            {homeCareCoreBalancePoint.routineTitleKo} — {homeCareCoreBalancePoint.pointSummaryKo}
          </span>
          <small
            data-testid="ai-coach-member-core-balance-mat-cue"
            style={{ fontSize: '0.76rem', color: '#1E4636', lineHeight: 1.42, fontWeight: 500 }}
          >
            {homeCareCoreBalancePoint.complementaryFocusKo} · 연결 동작:{' '}
            {homeCareCoreBalancePoint.matchedMatExerciseNameKo} (
            {homeCareCoreBalancePoint.matchedMatBreathCueKo})
          </small>
        </div>
      )}

      {/* Benchmarked Vision HUD Bar: Privacy Silhouette Mode, Joint Protractor, Framing Gate & PiP */}
      <div className="pf-ai-coach__vision-strip" data-testid="ai-coach-vision-benchmark-strip">
        <div className="pf-tele-chip-row" role="group" aria-label="웹캠 프라이버시 및 비전 도구">
          {(
            [
              ['mirror', '미러 원본'],
              ['silhouette', '실루엣 보호 (배경 0%)'],
              ['skeleton-only', '스켈레톤 전용'],
            ] as const
          ).map(([modeId, labelKo]) => (
            <button
              key={modeId}
              type="button"
              data-testid={`ai-coach-privacy-${modeId}`}
              className={`pf-ai-coach__chip ${privacyMode === modeId ? 'is-active' : ''}`.trim()}
              aria-pressed={privacyMode === modeId}
              onClick={() => setPrivacyMode(modeId)}
            >
              {labelKo}
            </button>
          ))}

          <button
            type="button"
            data-testid="ai-coach-protractor-toggle"
            className={`pf-ai-coach__chip ${showProtractor ? 'is-active' : ''}`.trim()}
            aria-pressed={showProtractor}
            onClick={() => setShowProtractor((v) => !v)}
          >
            <Crosshair size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>관절 각도기</span>
          </button>

          <button
            type="button"
            data-testid="ai-coach-framing-toggle"
            className={`pf-ai-coach__chip ${framingGateEnabled ? 'is-active' : ''}`.trim()}
            aria-pressed={framingGateEnabled}
            onClick={() => setFramingGateEnabled((v) => !v)}
          >
            <span>프레임 가이드 ({framingInfo.readinessPct}%)</span>
          </button>

          <button
            type="button"
            data-testid="ai-coach-air-gesture-toggle"
            className={`pf-ai-coach__chip ${airGestureEnabled ? 'is-active' : ''}`.trim()}
            aria-pressed={airGestureEnabled}
            onClick={() => setAirGestureEnabled((v) => !v)}
          >
            <Hand size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>손들기 북마크</span>
          </button>

          <button
            type="button"
            data-testid="ai-coach-pip-hud-toggle"
            className={`pf-ai-coach__chip ${pipHudOpen ? 'is-active' : ''}`.trim()}
            aria-pressed={pipHudOpen}
            onClick={() => setPipHudOpen((v) => !v)}
          >
            <Maximize2 size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>미니 PiP HUD</span>
          </button>

          <button
            type="button"
            data-testid="ai-coach-group-split-toggle"
            className={`pf-ai-coach__chip ${groupSplitOpen ? 'is-active' : ''}`.trim()}
            aria-pressed={groupSplitOpen}
            onClick={() => setGroupSplitOpen((v) => !v)}
          >
            <Users size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>4인 그룹 분할 비교</span>
          </button>

          <button
            type="button"
            data-testid="ai-coach-atelier-glb-toggle"
            className={`pf-ai-coach__chip ${atelierGlbOpen ? 'is-active' : ''}`.trim()}
            aria-pressed={atelierGlbOpen}
            onClick={() => setAtelierGlbOpen((v) => !v)}
          >
            <Orbit size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>3D 기구 GLB 회전</span>
          </button>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span data-testid="ai-coach-angle-summary">
            척추축 {protractorAngles.spineVerticalDeg.toFixed(1)}° · 고관절{' '}
            {Math.round(protractorAngles.leftHipAngleDeg)}°/{Math.round(protractorAngles.rightHipAngleDeg)}° · 대칭 편차{' '}
            {(protractorAngles.hipSymmetryDeltaDeg ?? 0).toFixed(1)}°
          </span>
          <span
            data-testid="ai-coach-gpu-pose-badge"
            data-backend={poseComputeBackend}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '2px 8px',
              borderRadius: '8px',
              border: '1px solid rgba(30, 70, 54, 0.22)',
              background: '#eef3ed',
              color: '#1e4636',
              fontSize: '0.8125rem',
              fontWeight: 500,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {poseComputeBackend === 'webgpu-compute-64'
              ? 'WebGPU 64-WG'
              : poseComputeBackend === 'wasm64'
                ? 'WASM64 SIMD'
                : poseComputeBackend === 'wasm32'
                  ? 'WASM32 SIMD'
                  : 'TypedArray'}
          </span>
        </div>
      </div>

      {atelierGlbOpen && (
        <AtelierGlbApparatusViewport
          exercise={selectedExercise}
          coachTempoId={tempoId}
          liveExcursionPct={snapshot.excursionPct}
          compact
          dataTestId="ai-coach-atelier-glb-viewport"
        />
      )}

      {groupSplitOpen && (
        <GroupPoseCoachView
          exerciseNameKo={selectedExercise.nameKo}
          initialPrivacyMode={privacyMode}
          executedSteps={storeActiveSteps.length > 0 ? storeActiveSteps : undefined}
          exercisesById={unifiedPoolById}
          onSaveGroupObservationNote={(groupReport) => {
            const saved = saveAiCoachPracticeLog({
              exerciseId: selectedExercise.id,
              exerciseNameKo: `${selectedExercise.nameKo} (${groupReport.layoutCount}인 그룹)`,
              apparatusKo: profile.apparatusKo,
              mode: coachMode,
              completedReps: Math.max(1, groupReport.sampledFrames),
              completedSets: snapshot.currentSet,
              avgFormScore: Math.round(groupReport.overallAvgBalanceScore),
              avgSymmetryScore: Math.round(groupReport.overallAvgBalanceScore),
              avgTempoScore: snapshot.tempoScore,
              recommendedLayer: snapshot.recommendedLayer,
              summaryNoteKo: groupReport.singleLineStepMemoKo,
            });
            setPracticeLogs((prev) => [saved, ...prev].slice(0, 30));
            if (activeStepIndex !== undefined && onAppendNoteToStep) {
              onAppendNoteToStep(activeStepIndex, groupReport.singleLineStepMemoKo);
              setStatusMessage('현재 수업 단계 메모에 그룹 기구별 정렬 관찰 노트를 추가했습니다.');
            } else {
              setStatusMessage('그룹 레슨 기구별 평균 균형 및 우선 티칭 관찰 기록을 저장했습니다.');
            }
          }}
        />
      )}

      {/* Unified 3,000+ Exercise Switcher */}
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
            <span
              data-testid="ai-coach-mastery-badge"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                marginTop: '3px',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: (masteryMap[selectedExercise.id]?.passCount ?? 0) >= 2 ? '#355441' : '#843923',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <Award size={13} strokeWidth={1.7} aria-hidden="true" />
              {(masteryMap[selectedExercise.id]?.passCount ?? 0) >= 2
                ? '스킬 마스터 완료 (2/2)'
                : `스킬 마스터 ${masteryMap[selectedExercise.id]?.passCount ?? 0}/2 통과`}
            </span>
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
              <span className="sr-only">전체 필라테스 동작 검색</span>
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
                placeholder="동작명, 기구(리포머·체어·페드오풀·코넥터), 타겟 부위, 산전·손목 편안 검색"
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

      {/* Recorded Video Upload, Slow-Motion, Telestration Drawing & Fault Timestamp Pins */}
      {coachMode === 'recorded' && (
        <div className="pf-ai-coach__recorded-bar" data-testid="ai-coach-recorded-panel">
          <div className="pf-ai-coach__recorded-top">
            <strong>
              {activeRecordedReport.sourceLabelKo} · {recordedCursorSec.toFixed(1)}초 /{' '}
              {activeRecordedReport.durationSec.toFixed(1)}초 (감지 {activeRecordedReport.detectedReps}회)
            </strong>

            <div className="pf-ai-coach__recorded-actions">
              <label className="pf-ai-coach__upload-label">
                <Upload size={14} strokeWidth={1.7} aria-hidden="true" />
                <span>운동 영상 올리기</span>
                <input
                  type="file"
                  accept="video/*"
                  data-testid="ai-coach-upload-video-input"
                  onChange={handleUploadVideoFile}
                />
              </label>

              {([0.25, 0.5, 1] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  data-testid={`ai-coach-recorded-speed-${spd}`}
                  className={`pf-ai-coach__chip ${playbackSpeed === spd ? 'is-active' : ''}`.trim()}
                  aria-pressed={playbackSpeed === spd}
                  onClick={() => {
                    setPlaybackSpeed(spd);
                    if (recordedVideoRef.current) {
                      recordedVideoRef.current.playbackRate = spd;
                    }
                  }}
                >
                  {spd}배속
                </button>
              ))}

              <button
                type="button"
                className="pf-ai-coach__btn-secondary"
                data-testid="ai-coach-step-prev"
                onClick={() => seekRecordedToSec(recordedCursorSec - 0.2)}
              >
                <span>-0.2초</span>
              </button>
              <button
                type="button"
                className="pf-ai-coach__btn-secondary"
                data-testid="ai-coach-step-next"
                onClick={() => seekRecordedToSec(recordedCursorSec + 0.2)}
              >
                <span>+0.2초</span>
              </button>

              <button
                type="button"
                className="pf-ai-coach__btn-secondary"
                data-testid="ai-coach-export-gemini-video-review"
                onClick={() => {
                  const safe = selectedExercise.nameKo.replace(/[^\w가-힣-]+/g, '-').slice(0, 32);
                  downloadMarkdownReport(
                    `${safe}-video-review.md`,
                    activeRecordedReport.geminiReviewMarkdown,
                  );
                  setStatusMessage('Gemini Pro 심층 상담용 영상 분석 리포트(.md)를 저장했습니다.');
                }}
              >
                <Download size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>Gemini 영상 리포트</span>
              </button>
            </div>
          </div>

          {/* Interactive Video Telestration Toolbar (Future / Kinovea Benchmark) */}
          <div className="pf-ai-coach__telestration-bar" data-testid="ai-coach-telestration-toolbar">
            <span style={{ fontWeight: 600, color: '#1e4636' }}>
              <PenTool size={13} strokeWidth={1.7} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '4px' }} />
              영상 텔레스테이션 첨삭:
            </span>
            {(
              [
                ['plumb-line', '정렬 기준선'],
                ['angle-arc', '3점 각도기'],
                ['focus-circle', '원형 포커스'],
              ] as const
            ).map(([toolId, labelKo]) => (
              <button
                key={toolId}
                type="button"
                data-testid={`ai-coach-tele-tool-${toolId}`}
                className={`pf-ai-coach__chip ${telestrationTool === toolId ? 'is-active' : ''}`.trim()}
                aria-pressed={telestrationTool === toolId}
                onClick={() => {
                  pendingPointsRef.current = [];
                  setTelestrationTool(toolId);
                }}
              >
                {labelKo}
              </button>
            ))}

            <button
              type="button"
              className="pf-ai-coach__btn-secondary"
              data-testid="ai-coach-tele-auto-stamp"
              onClick={handleAddSampleTelestrationStamp}
            >
              <span>자동 정렬선 스탬프</span>
            </button>

            {telestrationShapes.length > 0 && (
              <button
                type="button"
                className="pf-ai-coach__btn-secondary"
                data-testid="ai-coach-tele-clear"
                onClick={() => {
                  pendingPointsRef.current = [];
                  setTelestrationShapes([]);
                  setStatusMessage('프레임 위 텔레스테이션 주석을 모두 지웠습니다.');
                }}
              >
                <Trash2 size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>주석 지우기 ({telestrationShapes.length})</span>
              </button>
            )}

            <button
              type="button"
              className="pf-ai-coach__btn-secondary"
              data-testid="ai-coach-tele-copy-kakao"
              onClick={() => {
                void handleCopyTelestrationKakao();
              }}
            >
              <Copy size={14} strokeWidth={1.6} aria-hidden="true" />
              <span>첨삭 피드백 카톡 복사</span>
            </button>
          </div>

          <p className="pf-ai-coach__recorded-summary">{activeRecordedReport.summaryKo}</p>

          <div
            className="pf-ai-coach__pins-grid"
            role="group"
            aria-label="시간대별 자세 체크 핀"
            data-testid="ai-coach-recorded-pins"
          >
            {activeRecordedReport.pins.map((pin) => (
              <button
                key={pin.id}
                type="button"
                data-testid={`ai-coach-pin-${pin.id}`}
                className={`pf-ai-coach__pin-chip ${pin.severity === 'good' ? 'is-good' : ''} ${
                  selectedPinId === pin.id ? 'is-selected' : ''
                }`.trim()}
                onClick={() => seekRecordedToSec(pin.timestampSec, pin)}
              >
                <span>{pin.badgeKo}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="pf-ai-coach__grid">
        {/* Left: Live Vision / Recorded Video / 3D Stage */}
        <div className="pf-ai-coach__stage">
          <div className="pf-ai-coach__viewport">
            {coachMode === 'camera' ? (
              <video
                ref={videoRef}
                className={`pf-ai-coach__video ${
                  privacyMode !== 'mirror' ? 'pf-tele-stage-video is-hidden-for-privacy' : ''
                }`.trim()}
                playsInline
                muted
                aria-label="실시간 자세 관찰 카메라 화면"
              />
            ) : coachMode === 'recorded' && recordedVideoUrl ? (
              <video
                ref={recordedVideoRef}
                src={recordedVideoUrl}
                className={`pf-ai-coach__video ${
                  privacyMode !== 'mirror' ? 'pf-tele-stage-video is-hidden-for-privacy' : ''
                }`.trim()}
                playsInline
                muted
                loop
                aria-label="녹화 동작 슬로우 모션 분석 화면"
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

            {(coachMode === 'camera' || (coachMode === 'recorded' && Boolean(recordedVideoUrl))) &&
              showGhostGuide && (
                <div className="pf-ai-coach__ghost-layer" data-testid="ai-coach-ghost-layer">
                  <ExerciseMotionArtwork
                    exercise={selectedExercise}
                    phase={snapshot.artworkPhase}
                    decorative
                    className="pf-ai-coach__artwork-img"
                  />
                </div>
              )}

            <canvas
              ref={overlayCanvasRef}
              width={480}
              height={300}
              data-testid="ai-coach-overlay-canvas"
              className={`pf-ai-coach__overlay-canvas ${
                coachMode === 'camera' && privacyMode === 'mirror' ? 'is-mirrored' : ''
              }`.trim()}
              style={coachMode === 'recorded' ? { pointerEvents: 'auto', cursor: 'crosshair' } : undefined}
              onPointerDown={handleCanvasPointerDown}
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
                  ? '코로 들숨'
                  : snapshot.breathAction === 'exhale'
                    ? '길게 날숨'
                    : '호흡 유지'}
              </span>
            </div>
          </div>

          <div className="pf-ai-coach__excursion-track">
            <div className="pf-ai-coach__excursion-meta">
              <span>{snapshot.breathPromptKo}</span>
              <strong>동작 진행도 {snapshot.excursionPct}%</strong>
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
                  <span>{coachMode === 'recorded' ? '슬로우 재생' : '코칭 시작'}</span>
                </>
              )}
            </button>

            {coachMode === 'camera' && (
              <button
                type="button"
                className={`pf-ai-coach__btn-secondary ${isRecordingCameraClip ? 'is-active' : ''}`.trim()}
                data-testid="ai-coach-record-camera-clip"
                onClick={handleToggleCameraClipRecord}
              >
                <Video size={15} strokeWidth={1.6} aria-hidden="true" />
                <span>{isRecordingCameraClip ? '녹화 마치고 분석' : '내 동작 녹화'}</span>
              </button>
            )}

            <button
              type="button"
              className={`pf-ai-coach__btn-secondary ${showTrailRibbon ? 'is-active' : ''}`.trim()}
              data-testid="ai-coach-trail-ribbon-toggle"
              aria-pressed={showTrailRibbon}
              onClick={() => setShowTrailRibbon((v) => !v)}
            >
              <Orbit size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>궤적 리본</span>
            </button>

            {(coachMode === 'camera' || coachMode === 'recorded') && (
              <button
                type="button"
                className={`pf-ai-coach__btn-secondary ${showGhostGuide ? 'is-active' : ''}`.trim()}
                data-testid="ai-coach-ghost-overlay-toggle"
                aria-pressed={showGhostGuide}
                onClick={() => setShowGhostGuide((v) => !v)}
              >
                <Eye size={15} strokeWidth={1.6} aria-hidden="true" />
                <span>모범 자세 겹치기</span>
              </button>
            )}

            <button
              type="button"
              className="pf-ai-coach__btn-secondary"
              data-testid="ai-coach-reset-btn"
              onClick={handleResetSession}
            >
              <RotateCcw size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>처음으로</span>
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
              <span>{voiceEnabled ? '음성 안내 켜짐' : '음성 안내'}</span>
            </button>

            <button
              type="button"
              className={`pf-ai-coach__btn-secondary ${metronomeEnabled ? 'is-active' : ''}`.trim()}
              data-testid="ai-coach-metronome-toggle"
              aria-pressed={metronomeEnabled}
              onClick={() => {
                const next = !metronomeEnabled;
                setMetronomeEnabled(next);
                if (next) {
                  playStudioBreathMetronomeChime(snapshot.phase);
                }
              }}
            >
              <Bell size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>{metronomeEnabled ? '호흡 차임 켜짐' : '호흡 차임'}</span>
            </button>

            <button
              type="button"
              className="pf-ai-coach__btn-secondary"
              data-testid="ai-coach-save-log-btn"
              onClick={handleSavePracticeRecord}
            >
              <Check size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>{activeStepIndex !== undefined ? '수업 메모에 남기기' : '기록 저장'}</span>
            </button>
          </div>
        </div>

        {/* Right: Real-Time Readouts, Best vs Caution Rep Cards, Checkpoints & Difficulty */}
        <div className="pf-ai-coach__inspector">
          <div className="pf-ai-coach__metrics-strip">
            <div className="pf-ai-coach__metric-cell">
              <span className="pf-ai-coach__metric-label">반복 횟수{sideBadgeKo}</span>
              <strong className="pf-ai-coach__metric-val" data-testid="ai-coach-rep-readout">
                {snapshot.currentRep} / {snapshot.targetReps}
              </strong>
              <span className="pf-ai-coach__metric-sub">
                {snapshot.currentSet}세트 / 총 {snapshot.targetSets}세트 (누적{' '}
                {snapshot.completedReps.length}회)
              </span>
            </div>

            <div className="pf-ai-coach__metric-cell">
              <span className="pf-ai-coach__metric-label">좌우 균형</span>
              <strong
                className={`pf-ai-coach__metric-val ${
                  snapshot.symmetryScore >= 85 ? 'is-sage' : 'is-warn'
                }`.trim()}
                data-testid="ai-coach-symmetry-readout"
              >
                {snapshot.symmetryScore}점
              </strong>
              <span className="pf-ai-coach__metric-sub">어깨·골반 수평 유지</span>
            </div>

            <div className="pf-ai-coach__metric-cell">
              <span className="pf-ai-coach__metric-label">돌아오는 속도</span>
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
                  ? `방금 복귀 ${snapshot.lastRepEccentricSec.toFixed(1)}초`
                  : `목표 복귀 ${TEMPO_CADENCE_PRESETS[tempoId].eccentricSec}초`}
              </span>
            </div>
          </div>

          <div className="pf-ai-coach__cue-box" role="status" aria-live="polite">
            <div className="pf-ai-coach__cue-kicker">
              <span>지금 집중할 한 가지</span>
              <span>종합 {snapshot.formScore}점</span>
            </div>
            <p className="pf-ai-coach__cue-primary" data-testid="ai-coach-primary-cue">
              {snapshot.primaryFeedbackKo}
            </p>
            <p className="pf-ai-coach__cue-secondary">{snapshot.secondaryFeedbackKo}</p>
          </div>

          {/* Best Rep vs Caution Rep Automatic Snapshot Summary (Zing / Onyx Benchmark) */}
          {bestAndCautionReps && (
            <div className="pf-ai-coach__rep-snapshots" data-testid="ai-coach-rep-comparison">
              <div className="pf-ai-coach__rep-card">
                <strong style={{ color: '#1e4636' }}>
                  베스트 반복 · {bestAndCautionReps.best.repNumber}회차
                </strong>
                <span>
                  균형 {bestAndCautionReps.best.symmetryScore}점 · 복귀{' '}
                  {bestAndCautionReps.best.eccentricSec.toFixed(1)}초
                </span>
              </div>
              <div className="pf-ai-coach__rep-card">
                <strong style={{ color: '#8a341e' }}>
                  점검할 반복 · {bestAndCautionReps.caution.repNumber}회차
                </strong>
                <span>
                  균형 {bestAndCautionReps.caution.symmetryScore}점 · 복귀{' '}
                  {bestAndCautionReps.caution.eccentricSec.toFixed(1)}초
                </span>
              </div>
            </div>
          )}

          <div className="pf-ai-coach__checkpoints" aria-label="자세 체크 포인트">
            {profile.checkpoints.map((cp) => (
              <div key={cp.id} className="pf-ai-coach__checkpoint-row">
                <strong>{cp.labelKo}</strong>
                <p>{cp.detailKo}</p>
              </div>
            ))}
          </div>

          <div className="pf-ai-coach__adapt-panel" data-testid="ai-coach-adaptive-panel">
            <div className="pf-ai-coach__adapt-head">
              <strong>내 속도에 맞춘 난이도 추천</strong>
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
                      `현재 수업 단계의 난이도를 ‘${recommendedLayerLabelKo}’로 맞췄습니다.`,
                    );
                  }}
                >
                  <Sparkles size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>이 난이도로 적용</span>
                </button>
              )}
              {easierExercise && (
                <button
                  type="button"
                  className="pf-ai-coach__btn-secondary"
                  onClick={() => handleChangeExercise(easierExercise)}
                >
                  <span>부담 적은 동작 보기</span>
                  <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
                </button>
              )}
              {harderExercise && (
                <button
                  type="button"
                  className="pf-ai-coach__btn-secondary"
                  onClick={() => handleChangeExercise(harderExercise)}
                >
                  <span>한 단계 높은 동작 보기</span>
                  <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <details className="pf-ai-coach__drawer">
            <summary>
              <span>호흡 속도 · 목표 횟수 · 흔들림 예시</span>
              <ChevronDown size={15} strokeWidth={1.6} aria-hidden="true" />
            </summary>
            <div className="pf-ai-coach__drawer-body">
              <div>
                <span className="pf-ai-coach__metric-label">왕복 호흡 속도</span>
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
                  <span>목표 횟수 (회)</span>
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
                  <span>목표 세트</span>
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
                  <span className="pf-ai-coach__metric-label">자주 흔들리는 자세 미리 보기</span>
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

          {practiceLogs.length > 0 && (
            <details className="pf-ai-coach__drawer">
              <summary>
                <span>최근 연습 기록 ({practiceLogs.length}건 · 이 기기에만 보관)</span>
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
                        균형 {log.avgSymmetryScore}점 · 속도 {log.avgTempoScore}점
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          )}
        </div>
      </div>

      {/* Floating Mini Picture-in-Picture (PiP) Coach HUD Dock */}
      {pipHudOpen && (
        <aside
          className="pf-ai-coach__pip-dock"
          data-testid="ai-coach-pip-hud-dock"
          aria-label="플로팅 미니 코치 HUD"
        >
          <div className="pf-tele-row-between">
            <strong>{selectedExercise.nameKo}</strong>
            <button
              type="button"
              className="pf-ai-coach__chip"
              onClick={() => setPipHudOpen(false)}
            >
              닫기
            </button>
          </div>
          <div>
            반복 {snapshot.currentRep}/{snapshot.targetReps}회 · 균형 {snapshot.symmetryScore}점 · 템포{' '}
            {snapshot.tempoScore}점
          </div>
          <div>
            {snapshot.breathAction === 'inhale'
              ? '코로 들숨'
              : snapshot.breathAction === 'exhale'
                ? '길게 날숨'
                : '정점 유지'}{' '}
            · {snapshot.primaryFeedbackKo}
          </div>
        </aside>
      )}

      {/* Geometric Breath Dial, Return Velocity Waveform, Spring Force Vector & 3-Cut Filmstrip */}
      <CoachKineticSchematicStrip
        exercise={selectedExercise}
        excursionPct={snapshot.excursionPct}
        artworkPhase={snapshot.artworkPhase}
        breathAction={snapshot.breathAction}
        symmetryScore={snapshot.symmetryScore}
        tempoScore={snapshot.tempoScore}
        onSelectPhaseCut={handleSelectPhaseCut}
      />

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
      title="실시간 AI 웹캠 자세 코칭 · 텔레스테이션 슬로우 분석"
      subtitle="방 배경 0% 노출 실루엣 프라이버시 모드, 관절 각도기, 3D 모범 자세 겹쳐보기 및 영상 첨삭을 지원합니다"
      maxWidth="1040px"
    >
      <RealTimeAiCoachStudio
        key={`${studioProps.initialExercise?.id ?? 'default'}-${studioProps.initialMode ?? 'sim'}`}
        {...studioProps}
      />
    </LightDismissDialog>
  );
};
