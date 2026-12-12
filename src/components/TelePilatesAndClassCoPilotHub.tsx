import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Ear,
  Mic,
  Pause,
  Play,
  Radio,
  Share2,
  ShieldCheck,
  Sun,
  Users,
  Video,
  Volume2,
} from 'lucide-react';
import { ExerciseMotionArtwork } from './ExerciseMotionArtwork';
import { RealTimeAiCoachStudio, type CoachMode } from './RealTimeAiCoachStudio';
import { SpringVisualPills } from './SpringVisualPills';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import { useScreenWakeLock } from '../hooks/useScreenWakeLock';
import { usePilatesStore } from '../store/usePilatesStore';
import type { LayerMode, PilatesExercise } from '../types/pilates';
import { loadStudioSpotProfiles } from '../utils/competitorStudioOpsAndMastery';
import { parseLiveVoiceCommand } from '../utils/liveHandsfreeController';
import { isRestStep } from '../utils/sequenceEngine';
import {
  POSE_ANALYSIS_HEIGHT,
  POSE_ANALYSIS_WIDTH,
  analyzeSilhouetteRgbaFrame,
  analyzeVideoFrameToPose,
  computePoseProtractorAngles,
  createSyntheticPoseFrame,
  drawPoseLandmarksOnCanvas,
  drawPoseProtractorAndFramingOverlay,
  renderPrivacyPoseBackdropOnCanvas,
} from '../utils/onDevicePoseAnalyzer';
import {
  DoubleClapImpulseTracker,
  TELE_MEMBER_SIGNAL_PRESETS,
  WEBCAM_REMOTE_COPILOT_BENCHMARKS,
  buildLiveSpotCareMatrixForExercise,
  buildPostClassCoPilotSummaryKakao,
  buildTeleRoomShareUrl,
  createTelePilatesRoomChannel,
  normalizeTeleRoomCode,
  translateApparatusToHomePropSetup,
  type TeleMemberSignalKind,
  type TeleMemberSignalPayload,
  type TelePilatesRole,
  type TelePilatesRoomChannel,
  type WebcamPrivacyFilterMode,
} from '../utils/telePilatesAndCoPilotEngine';
import '../styles/tele-pilates-copilot.css';

export type TeleCoPilotSubTab = 'webcam' | 'tele-room' | 'copilot';

function formatCleanSpringBadgeKo(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '기구 기본 스프링';
  if (trimmed === 'Bodyweight' || trimmed.includes('스프링 사용 없음')) return '맨몸 · 스프링 없음';
  if (trimmed.includes('강사가 기구별 설정')) return '기구별 맞춤 스프링';
  return trimmed.startsWith('스프링') ? trimmed : `스프링 ${trimmed}`;
}

export interface TelePilatesAndClassCoPilotHubProps {
  readonly initialSubTab?: TeleCoPilotSubTab;
  readonly initialRole?: TelePilatesRole;
  readonly initialRoomCode?: string;
  readonly activeStepIndexOverride?: number;
  readonly onStepChange?: (nextStepIndex: number) => void;
  readonly onApplyLayerToActiveStep?: (stepIndex: number, layer: LayerMode) => void;
}

export const TelePilatesAndClassCoPilotHub: React.FC<TelePilatesAndClassCoPilotHubProps> = ({
  initialSubTab = 'webcam',
  initialRole = 'instructor',
  initialRoomCode,
  activeStepIndexOverride,
  onStepChange,
  onApplyLayerToActiveStep,
}) => {
  const storeTitle = usePilatesStore((s) => s.activeTitle);
  const storeSteps = usePilatesStore((s) => s.activeSteps);
  const storeExercises = usePilatesStore((s) => s.exercises);
  const setStepLayer = usePilatesStore((s) => s.setStepLayer);

  const [subTab, setSubTab] = useState<TeleCoPilotSubTab>(initialSubTab);
  const [coachPreset, setCoachPreset] = useState<{
    mode: CoachMode;
    privacy: WebcamPrivacyFilterMode;
    nonce: number;
  }>({ mode: 'simulator', privacy: 'mirror', nonce: 0 });
  const [toastKo, setToastKo] = useState<string>('');

  // Active sequence exercise list fallback to INITIAL_EXERCISES so hub always works immediately
  const playableExercises = useMemo<PilatesExercise[]>(() => {
    const byId = new Map(storeExercises.map((e) => [e.id, e]));
    const mapped = storeSteps
      .filter((st) => !isRestStep(st))
      .map((st) => byId.get(st.exerciseId))
      .filter((e): e is PilatesExercise => Boolean(e));
    return mapped.length > 0 ? mapped : INITIAL_EXERCISES.slice(0, 6);
  }, [storeSteps, storeExercises]);

  const [localStepIdx, setLocalStepIdx] = useState<number>(activeStepIndexOverride ?? 0);
  const effectiveStepIdx = Math.min(
    Math.max(0, activeStepIndexOverride ?? localStepIdx),
    Math.max(0, playableExercises.length - 1),
  );
  const currentExercise = playableExercises[effectiveStepIdx] ?? INITIAL_EXERCISES[0]!;
  const nextExercise = playableExercises[effectiveStepIdx + 1] ?? null;

  // Remote & Hybrid Tele-Pilates Live Room State
  const [roomCode, setRoomCode] = useState<string>(() => {
    if (initialRoomCode) return normalizeTeleRoomCode(initialRoomCode);
    if (typeof window !== 'undefined') {
      const fromUrl = new URLSearchParams(window.location.search).get('teleRoom');
      if (fromUrl) return normalizeTeleRoomCode(fromUrl);
    }
    return 'ATELIER-01';
  });
  const [teleRole, setTeleRole] = useState<TelePilatesRole>(() => {
    if (typeof window !== 'undefined') {
      const fromUrl = new URLSearchParams(window.location.search).get('teleRole');
      if (fromUrl === 'member') return 'member';
    }
    return initialRole;
  });
  const [teleRunning, setTeleRunning] = useState<boolean>(false);
  const [teleRemainingSec, setTeleRemainingSec] = useState<number>(180);
  const [teleSideKo, setTeleSideKo] = useState<'양쪽' | '왼쪽' | '오른쪽'>('양쪽');
  const [teleBreathKo, setTeleBreathKo] = useState<'코로 들숨' | '길게 날숨' | '정점 유지'>('길게 날숨');
  const [teleLayer, setTeleLayer] = useState<LayerMode>('standard');
  const [liveCueTickerKo, setLiveCueTickerKo] = useState<string>(
    () => currentExercise.cues[0] ?? '내쉬는 숨에 갈비뼈를 부드럽게 모아 중심축을 길게 유지합니다.',
  );
  const [memberAliasKo, setMemberAliasKo] = useState<string>('재택 참여 회원님');
  const [memberPrivacyMode, setMemberPrivacyMode] =
    useState<WebcamPrivacyFilterMode>('silhouette');
  const [memberCamActive, setMemberCamActive] = useState<boolean>(false);
  const [memberLiveBalanceScore, setMemberLiveBalanceScore] = useState<number>(94);
  const [receivedSignals, setReceivedSignals] = useState<TeleMemberSignalPayload[]>([]);
  const channelReady = typeof BroadcastChannel !== 'undefined';

  // Co-Pilot Hands-Free Voice + Double-Clap Audio Detector + WakeLock State
  const [wakeLockDesired, setWakeLockDesired] = useState<boolean>(true);
  const wakeLock = useScreenWakeLock(wakeLockDesired && teleRunning);
  const [voicePilotOn, setVoicePilotOn] = useState<boolean>(false);
  const [clapPilotOn, setClapPilotOn] = useState<boolean>(false);
  const [lastPilotEventKo, setLastPilotEventKo] = useState<string>(
    '대기 중 · 한국어 음성 명령(“다음”, “일시정지”, “좌우 전환”, “30초 추가”) 또는 박수 2번으로 손을 쓰지 않고 제어합니다.',
  );
  const [benchmarkFilter, setBenchmarkFilter] = useState<
    'all' | 'webcam-ai' | 'remote-hybrid' | 'class-copilot'
  >('all');
  const [postClassAttendeeKo, setPostClassAttendeeKo] = useState<string>('회원님');

  const channelRef = useRef<TelePilatesRoomChannel | null>(null);
  const teleVideoRef = useRef<HTMLVideoElement | null>(null);
  const teleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const teleScratchRef = useRef<HTMLCanvasElement | null>(null);
  const teleStreamRef = useRef<MediaStream | null>(null);
  const clapAudioCtxRef = useRef<AudioContext | null>(null);
  const clapMicStreamRef = useRef<MediaStream | null>(null);
  const clapRafRef = useRef<number | null>(null);
  const clapTrackerRef = useRef<DoubleClapImpulseTracker>(new DoubleClapImpulseTracker());

  const spots = useMemo(() => {
    const base = [...loadStudioSpotProfiles()];
    while (base.length < 8) {
      const n = base.length + 1;
      base.push({
        spotNumber: n,
        memberAliasKo: `${n}번 기구 회원님`,
        springLoadPref: 'standard',
        headrestPref: 'standard',
        propPadNoteKo: '표준 논슬립 패드',
        careFocus: n === 2 ? 'wrist-friendly' : n === 4 ? 'neck-friendly' : 'none',
      });
    }
    return base;
  }, []);

  const spotCareMatrix = useMemo(
    () => buildLiveSpotCareMatrixForExercise(spots, currentExercise),
    [spots, currentExercise],
  );

  const homeTranslation = useMemo(
    () => translateApparatusToHomePropSetup(currentExercise),
    [currentExercise],
  );

  const postClassKakaoText = useMemo(
    () =>
      buildPostClassCoPilotSummaryKakao({
        classTitleKo: storeTitle || '아틀리에 하이브리드 필라테스 50분',
        attendeeCallNameKo: postClassAttendeeKo,
        completedExerciseNamesKo: playableExercises.slice(0, 4).map((e) => e.nameKo),
        avgSymmetryScore: memberLiveBalanceScore,
        nextClassFocusKo: nextExercise?.nameKo ?? '흉추 가동성과 좌우 하지 균형',
      }),
    [storeTitle, postClassAttendeeKo, playableExercises, memberLiveBalanceScore, nextExercise],
  );

  const selectStepIndex = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(playableExercises.length - 1, nextIdx));
      setLocalStepIdx(clamped);
      onStepChange?.(clamped);
      const nextEx = playableExercises[clamped];
      if (nextEx) {
        setLiveCueTickerKo(
          nextEx.cues[0] ?? '호흡과 함께 척추 중심축을 길게 유지하며 움직여 보세요.',
        );
        setTeleSideKo(nextEx.isUnilateral ? '왼쪽' : '양쪽');
        setTeleRemainingSec(Math.max(60, Math.round((nextEx.defaultDurationMin || 3) * 60)));
      }
    },
    [playableExercises, onStepChange],
  );

  // Real-time BroadcastChannel Room Sync
  useEffect(() => {
    const ch = createTelePilatesRoomChannel(roomCode);
    channelRef.current = ch;

    const offSnap = ch.onInstructorSnapshot((snap) => {
      if (teleRole === 'member') {
        setTeleRunning(snap.running);
        setTeleRemainingSec(snap.timerRemainingSec);
        setTeleSideKo(snap.activeSideKo);
        setTeleBreathKo(snap.breathPhaseKo);
        setTeleLayer(snap.activeLayer);
        setLiveCueTickerKo(snap.liveCueTickerKo);
        const foundIdx = playableExercises.findIndex((e) => e.id === snap.exerciseId);
        if (foundIdx >= 0) setLocalStepIdx(foundIdx);
      }
    });

    const offSig = ch.onMemberSignal((sig) => {
      setReceivedSignals((prev) => [sig, ...prev].slice(0, 8));
      setToastKo(`[원격 신호] ${sig.memberAliasKo}: ${sig.labelKo} (균형 ${sig.liveBalanceScore}점)`);
    });

    return () => {
      offSnap();
      offSig();
      ch.close();
      channelRef.current = null;
    };
  }, [roomCode, teleRole, playableExercises]);

  const broadcastRoomState = useCallback(
    (overrides?: Partial<{
      running: boolean;
      remainingSec: number;
      sideKo: '양쪽' | '왼쪽' | '오른쪽';
      breathKo: '코로 들숨' | '길게 날숨' | '정점 유지';
      layer: LayerMode;
      cueKo: string;
    }>) => {
      const ch = channelRef.current;
      if (!ch) return;
      ch.publishInstructorSnapshot({
        classTitleKo: storeTitle || '아틀리에 원격 · 하이브리드 클래스',
        stepIndex: effectiveStepIdx,
        totalSteps: playableExercises.length,
        exerciseId: currentExercise.id,
        exerciseNameKo: currentExercise.nameKo,
        apparatus: currentExercise.apparatus,
        studioSpringsKo: currentExercise.springs || '기본 세팅',
        homeTranslation,
        activeLayer: overrides?.layer ?? teleLayer,
        activeSideKo: overrides?.sideKo ?? teleSideKo,
        breathPhaseKo: overrides?.breathKo ?? teleBreathKo,
        timerRemainingSec: overrides?.remainingSec ?? teleRemainingSec,
        running: overrides?.running ?? teleRunning,
        liveCueTickerKo: overrides?.cueKo ?? liveCueTickerKo,
      });
    },
    [
      storeTitle,
      effectiveStepIdx,
      playableExercises.length,
      currentExercise,
      homeTranslation,
      teleLayer,
      teleSideKo,
      teleBreathKo,
      teleRemainingSec,
      teleRunning,
      liveCueTickerKo,
    ],
  );

  // Live timer countdown + automatic unilateral halfway switch alert
  useEffect(() => {
    if (!teleRunning) return;
    const timer = window.setInterval(() => {
      setTeleRemainingSec((prev) => {
        const next = Math.max(0, prev - 1);
        const nextBreath: '코로 들숨' | '길게 날숨' | '정점 유지' =
          next % 8 >= 5 ? '코로 들숨' : next % 8 === 4 ? '정점 유지' : '길게 날숨';
        setTeleBreathKo(nextBreath);

        if (currentExercise.isUnilateral && next === 90 && teleSideKo === '왼쪽') {
          setTeleSideKo('오른쪽');
          setToastKo('편측 동작 반환점 도달 · 지금 오른쪽 수행으로 전환합니다.');
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [teleRunning, currentExercise.isUnilateral, teleSideKo]);

  // Privacy Silhouette / Skeleton Canvas Preview for Remote Room
  const stopTeleMemberCamera = useCallback(() => {
    if (teleStreamRef.current) {
      for (const t of teleStreamRef.current.getTracks()) t.stop();
      teleStreamRef.current = null;
    }
    if (teleVideoRef.current) {
      teleVideoRef.current.srcObject = null;
    }
    setMemberCamActive(false);
  }, []);

  const stopClapPilotAudio = useCallback(() => {
    if (clapRafRef.current !== null) {
      cancelAnimationFrame(clapRafRef.current);
      clapRafRef.current = null;
    }
    if (clapMicStreamRef.current) {
      for (const t of clapMicStreamRef.current.getTracks()) t.stop();
      clapMicStreamRef.current = null;
    }
    if (clapAudioCtxRef.current) {
      void clapAudioCtxRef.current.close().catch(() => undefined);
      clapAudioCtxRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopTeleMemberCamera();
      stopClapPilotAudio();
    };
  }, [stopTeleMemberCamera, stopClapPilotAudio]);

  useEffect(() => {
    if (subTab !== 'tele-room') return;
    const cv = teleCanvasRef.current;
    if (!cv || (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = cv.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    let active = true;
    let rafId: number | null = null;

    const paint = () => {
      if (!active || !ctx) return;
      let pose =
        memberCamActive && teleVideoRef.current
          ? analyzeVideoFrameToPose(
              teleVideoRef.current,
              teleScratchRef.current ??
                (teleScratchRef.current = document.createElement('canvas')),
            )
          : null;

      if (!pose) {
        const phaseAngle = Math.sin(Date.now() / 1100) * 1.4;
        const synth = createSyntheticPoseFrame(POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT, {
          shoulderTiltDeg: phaseAngle,
          pelvisTiltDeg: phaseAngle * 0.4,
          midlineShift: 0,
        });
        pose = analyzeSilhouetteRgbaFrame(synth, POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT);
      }

      const modeForBackdrop =
        memberPrivacyMode === 'mirror' ? 'silhouette' : memberPrivacyMode;
      renderPrivacyPoseBackdropOnCanvas(
        ctx,
        cv.width,
        cv.height,
        modeForBackdrop,
        memberCamActive ? teleVideoRef.current : null,
        teleScratchRef.current,
      );

      const tmp = document.createElement('canvas');
      tmp.width = cv.width;
      tmp.height = cv.height;
      const tctx = tmp.getContext('2d');
      if (tctx) {
        drawPoseLandmarksOnCanvas(tctx, tmp.width, tmp.height, pose.landmarks, pose.metrics);
        ctx.drawImage(tmp, 0, 0);
      }
      const angles = computePoseProtractorAngles(pose.landmarks, pose.metrics);
      drawPoseProtractorAndFramingOverlay(
        ctx,
        cv.width,
        cv.height,
        pose.landmarks,
        angles,
        null,
        true,
      );
      setMemberLiveBalanceScore(pose.metrics.balanceScore);

      if (memberCamActive || teleRunning) {
        rafId = requestAnimationFrame(paint);
      }
    };

    paint();
    return () => {
      active = false;
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [subTab, memberCamActive, memberPrivacyMode, teleRunning]);

  const handleToggleTeleWebcam = async () => {
    if (memberCamActive) {
      stopTeleMemberCamera();
      setToastKo('원격 참여 카메라를 끄고 아틀리에 실루엣 아바타 모드로 전환했습니다.');
      return;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setToastKo('카메라가 없는 환경이므로 프라이버시 스켈레톤 시뮬레이션으로 참여합니다.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 320 } },
        audio: false,
      });
      teleStreamRef.current = stream;
      if (teleVideoRef.current) {
        teleVideoRef.current.srcObject = stream;
        await teleVideoRef.current.play().catch(() => undefined);
      }
      setMemberCamActive(true);
      setToastKo('프라이버시 보호 필터가 적용된 실시간 웹캠을 연결했습니다.');
    } catch {
      setToastKo('카메라 권한 없이 온디바이스 스켈레톤 아바타 모드로 안전하게 참여합니다.');
    }
  };

  const handleSendMemberSignal = (kind: TeleMemberSignalKind) => {
    const preset =
      TELE_MEMBER_SIGNAL_PRESETS.find((p) => p.kind === kind) ?? TELE_MEMBER_SIGNAL_PRESETS[0]!;
    const sent = channelRef.current?.sendMemberSignal({
      memberAliasKo,
      spotOrLocationKo: '원격 홈 매트',
      privacyMode: memberPrivacyMode,
      kind,
      labelKo: preset.labelKo,
      liveBalanceScore: memberLiveBalanceScore,
      completedReps: 6,
    });
    if (sent) {
      setReceivedSignals((prev) => [sent, ...prev].slice(0, 8));
    }
    setToastKo(`강사에게 ‘${preset.labelKo}’ 무음 시그널을 보냈습니다.`);
  };

  // Co-Pilot Command Executor (shared by Voice, Double-Clap, and 1-tap test buttons)
  const executeCoPilotCommand = useCallback(
    (phraseOrKind: 'toggle-play' | 'next' | 'prev' | 'switch-side' | 'add-30s' | string) => {
      if (phraseOrKind === 'toggle-play') {
        setTeleRunning((prev) => {
          const next = !prev;
          setLastPilotEventKo(
            next
              ? '핸즈프리 실행: 수업 타이머 재생 시작'
              : '핸즈프리 실행: 수업 타이머 일시정지',
          );
          return next;
        });
        return;
      }
      if (phraseOrKind === 'next') {
        selectStepIndex(effectiveStepIdx + 1);
        setLastPilotEventKo('핸즈프리 실행: 다음 동작으로 전환 완료');
        return;
      }
      if (phraseOrKind === 'prev') {
        selectStepIndex(effectiveStepIdx - 1);
        setLastPilotEventKo('핸즈프리 실행: 이전 동작으로 복귀 완료');
        return;
      }
      if (phraseOrKind === 'switch-side') {
        setTeleSideKo((prev) => (prev === '왼쪽' ? '오른쪽' : '왼쪽'));
        setLastPilotEventKo('핸즈프리 실행: 좌우 수행 방향 즉시 전환');
        return;
      }
      if (phraseOrKind === 'add-30s') {
        setTeleRemainingSec((prev) => prev + 30);
        setLastPilotEventKo('핸즈프리 실행: 현재 동작 +30초 연장');
        return;
      }

      const parsed = parseLiveVoiceCommand(phraseOrKind);
      if (parsed) {
        if (parsed.kind === 'next-step') selectStepIndex(effectiveStepIdx + 1);
        else if (parsed.kind === 'prev-step') selectStepIndex(effectiveStepIdx - 1);
        else if (parsed.kind === 'extend-30s' || parsed.kind === 'extend-60s') {
          setTeleRemainingSec((p) => p + 30);
        } else {
          setTeleRunning((p) => !p);
        }
        setLastPilotEventKo(`한국어 음성 명령 실행: “${phraseOrKind}” → ${parsed.labelKo}`);
      }
    },
    [effectiveStepIdx, selectStepIndex],
  );

  const resolveSpeechCtor = useCallback(() => {
    if (typeof window === 'undefined') return undefined;
    return ((window as unknown as Record<string, unknown>).SpeechRecognition ??
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as
      | (new () => {
          lang: string;
          continuous: boolean;
          interimResults: boolean;
          onresult: ((ev: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
          onerror: (() => void) | null;
          start: () => void;
          stop: () => void;
        })
      | undefined;
  }, []);

  const handleToggleVoicePilot = () => {
    if (voicePilotOn) {
      setVoicePilotOn(false);
      setLastPilotEventKo('한국어 음성 명령 제어를 껐습니다.');
      return;
    }
    const ctor = resolveSpeechCtor();
    if (typeof ctor !== 'function') {
      setLastPilotEventKo(
        '현재 브라우저는 음성 인식을 지원하지 않아 박수 2번 감지기 또는 아래 핸즈프리 버튼으로 제어할 수 있습니다.',
      );
      return;
    }
    setVoicePilotOn(true);
    setLastPilotEventKo('한국어 음성 명령 대기 중 · “다음”, “일시정지”, “좌우 전환”, “30초 추가”라고 말씀해 보세요.');
  };

  // Web Speech API Korean Hands-Free Listener
  useEffect(() => {
    if (!voicePilotOn) return;
    const ctor = resolveSpeechCtor();
    if (typeof ctor !== 'function') return;

    let active = true;
    const rec = new ctor();
    rec.lang = 'ko-KR';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      if (!active || !ev.results) return;
      const last = ev.results[ev.results.length - 1];
      const text = last?.[0]?.transcript?.trim() ?? '';
      if (!text) return;
      if (/좌우|반대쪽/.test(text)) {
        executeCoPilotCommand('switch-side');
      } else {
        executeCoPilotCommand(text);
      }
    };
    rec.onerror = () => {
      if (!active) return;
      setVoicePilotOn(false);
    };
    try {
      rec.start();
    } catch {
      queueMicrotask(() => {
        if (active) setVoicePilotOn(false);
      });
    }

    return () => {
      active = false;
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.stop();
      } catch {
        // ignore
      }
    };
  }, [voicePilotOn, resolveSpeechCtor, executeCoPilotCommand]);

  // Web Audio Double-Clap Impulse Detector
  const handleToggleClapPilot = async () => {
    if (clapPilotOn) {
      stopClapPilotAudio();
      setClapPilotOn(false);
      setLastPilotEventKo('박수 2번 사운드 감지기를 껐습니다.');
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof AudioContext === 'undefined'
    ) {
      setLastPilotEventKo(
        '마이크 권한 없이 우측 ‘박수 2번 시뮬레이션’ 버튼으로 핸즈프리 동작을 즉시 검증할 수 있습니다.',
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      clapMicStreamRef.current = stream;
      clapAudioCtxRef.current = audioCtx;
      clapTrackerRef.current.reset();
      setClapPilotOn(true);
      setLastPilotEventKo('박수 2번 감지기 켜짐 · 기구 옆에서 박수를 두 번 치면 재생/일시정지됩니다.');

      const loop = () => {
        analyser.getFloatTimeDomainData(buf);
        let sumSq = 0;
        for (let i = 0; i < buf.length; i += 1) {
          sumSq += buf[i]! * buf[i]!;
        }
        const rms = Math.sqrt(sumSq / buf.length);
        if (clapTrackerRef.current.pushRmsSample(rms, performance.now())) {
          executeCoPilotCommand('toggle-play');
        }
        clapRafRef.current = requestAnimationFrame(loop);
      };
      clapRafRef.current = requestAnimationFrame(loop);
    } catch {
      setLastPilotEventKo(
        '마이크 연결이 차단되어 있습니다. ‘박수 2번 시뮬레이션’ 또는 화면 버튼으로 제어하세요.',
      );
    }
  };

  const copyText = async (text: string, labelKo: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text).catch(() => undefined);
    }
    setToastKo(`${labelKo} 클립보드에 복사되었습니다.`);
  };

  const mmss = `${String(Math.floor(teleRemainingSec / 60)).padStart(2, '0')}:${String(
    teleRemainingSec % 60,
  ).padStart(2, '0')}`;

  return (
    <section
      className="pf-tele-hub"
      data-testid="tele-pilates-copilot-hub"
      aria-label="웹캠 실시간 동작 코칭 · 원격 하이브리드 수업 · 수업 보조 코파일럿"
    >
      {/* Top 3-Pillar Switcher */}
      <div className="pf-tele-hub__subnav" role="group" aria-label="웹캠·원격·수업 보조 모드 선택">
        <button
          type="button"
          className="pf-tele-hub__subbtn"
          data-testid="tele-subtab-webcam"
          aria-pressed={subTab === 'webcam'}
          onClick={() => setSubTab('webcam')}
        >
          <Camera size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>웹캠 코칭 · 텔레스테이션</span>
        </button>
        <button
          type="button"
          className="pf-tele-hub__subbtn"
          data-testid="tele-subtab-room"
          aria-pressed={subTab === 'tele-room'}
          onClick={() => setSubTab('tele-room')}
        >
          <Radio size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>원격 · 하이브리드 라이브 룸</span>
        </button>
        <button
          type="button"
          className="pf-tele-hub__subbtn"
          data-testid="tele-subtab-copilot"
          aria-pressed={subTab === 'copilot'}
          onClick={() => setSubTab('copilot')}
        >
          <Ear size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>수업 보조 코파일럿 · 16개 벤치마크</span>
        </button>
      </div>

      {toastKo && (
        <div className="pf-tele-well" role="status" aria-live="polite" data-testid="tele-hub-toast">
          <div className="pf-tele-row-between">
            <span>{toastKo}</span>
            <button type="button" className="pf-tele-btn" onClick={() => setToastKo('')}>
              확인
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUBTAB 1: REAL-TIME WEBCAM VISION & VIDEO TELESTRATION              */}
      {/* =================================================================== */}
      {subTab === 'webcam' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="pf-tele-card">
            <div className="pf-tele-row-between">
              <div>
                <span className="pf-tele-pill">온디바이스 웹캠 비전 3종 프리셋</span>
                <div style={{ fontSize: '0.9375rem', fontWeight: 600, marginTop: '6px' }}>
                  Kemtai · Tempo · Peloton Guide · Kinovea 핵심 기능 1탭 실행
                </div>
              </div>
              <div className="pf-tele-chip-row">
                <button
                  type="button"
                  className="pf-tele-btn"
                  data-testid="tele-preset-webcam-live"
                  onClick={() =>
                    setCoachPreset((p) => ({
                      mode: 'camera',
                      privacy: 'mirror',
                      nonce: p.nonce + 1,
                    }))
                  }
                >
                  <Video size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>실시간 웹캠 각도 코칭</span>
                </button>
                <button
                  type="button"
                  className="pf-tele-btn"
                  data-testid="tele-preset-privacy-silhouette"
                  onClick={() =>
                    setCoachPreset((p) => ({
                      mode: 'simulator',
                      privacy: 'silhouette',
                      nonce: p.nonce + 1,
                    }))
                  }
                >
                  <ShieldCheck size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>방 배경 0% 실루엣 보호</span>
                </button>
                <button
                  type="button"
                  className="pf-tele-btn"
                  data-testid="tele-preset-telestration"
                  onClick={() =>
                    setCoachPreset((p) => ({
                      mode: 'recorded',
                      privacy: 'mirror',
                      nonce: p.nonce + 1,
                    }))
                  }
                >
                  <Activity size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>슬로우 영상 텔레스테이션 첨삭</span>
                </button>
              </div>
            </div>
          </div>

          <RealTimeAiCoachStudio
            key={`hub-coach-${currentExercise.id}-${coachPreset.nonce}`}
            initialExercise={currentExercise}
            initialMode={coachPreset.mode}
            initialPrivacyMode={coachPreset.privacy}
            activeStepIndex={effectiveStepIdx}
            onApplyLayerToStep={onApplyLayerToActiveStep}
          />
        </div>
      )}

      {/* =================================================================== */}
      {/* SUBTAB 2: REMOTE & HYBRID TELE-PILATES LIVE ROOM                    */}
      {/* =================================================================== */}
      {subTab === 'tele-room' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="pf-tele-card">
            <div className="pf-tele-row-between">
              <div className="pf-tele-chip-row">
                <span className="pf-tele-pill">
                  {channelReady ? '실시간 다중 창 동기화 ON' : '로컬 하이브리드 룸 준비'}
                </span>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem' }}>
                  <span>룸 코드</span>
                  <input
                    type="text"
                    aria-label="원격 수업 룸 코드"
                    data-testid="tele-room-code-input"
                    className="pf-tele-input"
                    style={{ width: '136px' }}
                    value={roomCode}
                    onChange={(e) => setRoomCode(normalizeTeleRoomCode(e.target.value))}
                  />
                </label>
                <button
                  type="button"
                  className="pf-tele-btn"
                  data-testid="tele-copy-room-url-btn"
                  onClick={() => {
                    const url = buildTeleRoomShareUrl(roomCode);
                    void copyText(url, `원격 수업 초대 링크(${roomCode})가`);
                  }}
                >
                  <Share2 size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>원격 초대 링크 복사</span>
                </button>
              </div>

              <div className="pf-tele-chip-row" role="group" aria-label="원격 룸 역할 전환">
                <button
                  type="button"
                  className="pf-tele-btn"
                  data-testid="tele-role-instructor-btn"
                  aria-pressed={teleRole === 'instructor'}
                  onClick={() => setTeleRole('instructor')}
                >
                  강사 방송 송출 뷰
                </button>
                <button
                  type="button"
                  className="pf-tele-btn"
                  data-testid="tele-role-member-btn"
                  aria-pressed={teleRole === 'member'}
                  onClick={() => setTeleRole('member')}
                >
                  원격 회원 참여 뷰
                </button>
              </div>
            </div>
          </div>

          <div className="pf-tele-split-grid">
            {/* Left: Synchronized Instructor 3D Guide + Cue Ticker + Broadcast Controls */}
            <div className="pf-tele-card">
              <div className="pf-tele-row-between">
                <div>
                  <span className="pf-tele-pill">
                    {effectiveStepIdx + 1} / {playableExercises.length} 순서 · {teleSideKo}
                  </span>
                  <h2 style={{ margin: '6px 0 0', fontSize: '1.0625rem', fontWeight: 600 }}>
                    {currentExercise.nameKo}
                  </h2>
                </div>
                <strong style={{ fontSize: '1.35rem', fontWeight: 600, color: '#1e4636' }}>
                  {mmss}
                </strong>
              </div>

              <div className="pf-tele-stage-frame">
                <ExerciseMotionArtwork
                  exercise={currentExercise}
                  phase={teleBreathKo === '코로 들숨' ? 'start' : teleBreathKo === '정점 유지' ? 'middle' : 'end'}
                  decorative={false}
                />
                <div className="pf-tele-stage-hud">
                  <span className="pf-tele-pill">{teleBreathKo}</span>
                  <span className="pf-tele-pill pf-tele-pill--gold">
                    {formatCleanSpringBadgeKo(currentExercise.springs)}
                  </span>
                </div>
              </div>

              <div className="pf-tele-ticker" data-testid="tele-live-cue-ticker">
                <span style={{ fontSize: '0.8125rem', opacity: 0.86 }}>
                  실시간 강사 티칭 자막 송출 ({teleLayer === 'easy' ? '완화' : teleLayer === 'hard' ? '심화' : '표준'} 레이어)
                </span>
                <span>{liveCueTickerKo}</span>
              </div>

              {teleRole === 'instructor' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div className="pf-tele-chip-row">
                    <button
                      type="button"
                      className="pf-tele-btn"
                      disabled={effectiveStepIdx === 0}
                      onClick={() => {
                        selectStepIndex(effectiveStepIdx - 1);
                        broadcastRoomState();
                      }}
                    >
                      <ChevronLeft size={15} strokeWidth={1.6} aria-hidden="true" />
                      <span>이전</span>
                    </button>
                    <button
                      type="button"
                      className="pf-tele-btn pf-tele-btn--primary"
                      data-testid="tele-broadcast-toggle-play"
                      onClick={() => {
                        const nextRun = !teleRunning;
                        setTeleRunning(nextRun);
                        broadcastRoomState({ running: nextRun });
                      }}
                    >
                      {teleRunning ? (
                        <>
                          <Pause size={15} strokeWidth={1.7} aria-hidden="true" />
                          <span>일시정지 송출</span>
                        </>
                      ) : (
                        <>
                          <Play size={15} strokeWidth={1.7} aria-hidden="true" />
                          <span>원격 룸에 라이브 송출</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      className="pf-tele-btn"
                      disabled={effectiveStepIdx >= playableExercises.length - 1}
                      onClick={() => {
                        selectStepIndex(effectiveStepIdx + 1);
                        broadcastRoomState();
                      }}
                    >
                      <span>다음</span>
                      <ChevronRight size={15} strokeWidth={1.6} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="pf-tele-btn"
                      data-testid="tele-switch-side-btn"
                      onClick={() => {
                        const nextSide =
                          teleSideKo === '양쪽' ? '왼쪽' : teleSideKo === '왼쪽' ? '오른쪽' : '양쪽';
                        setTeleSideKo(nextSide);
                        broadcastRoomState({ sideKo: nextSide });
                      }}
                    >
                      좌우 전환 ({teleSideKo})
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      aria-label="송출할 실시간 티칭 큐"
                      className="pf-tele-input"
                      style={{ flex: 1 }}
                      value={liveCueTickerKo}
                      onChange={(e) => setLiveCueTickerKo(e.target.value)}
                    />
                    <button
                      type="button"
                      className="pf-tele-btn"
                      data-testid="tele-push-cue-btn"
                      onClick={() => {
                        broadcastRoomState({ cueKo: liveCueTickerKo });
                        setToastKo('원격 참여자 화면에 새 티칭 자막을 즉시 송출했습니다.');
                      }}
                    >
                      자막 송출
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Privacy Silhouette Webcam + Studio-to-Home Prop Translator + Silent Signals */}
            <div className="pf-tele-card">
              <div className="pf-tele-row-between">
                <div>
                  <span className="pf-tele-pill">
                    <ShieldCheck size={13} strokeWidth={1.7} aria-hidden="true" />
                    <span>프라이버시 카메라 · 균형 {memberLiveBalanceScore}점</span>
                  </span>
                </div>
                <div className="pf-tele-chip-row">
                  {(
                    [
                      ['silhouette', '실루엣 보호'],
                      ['skeleton-only', '스켈레톤 전용'],
                      ['mirror', '원본 미러'],
                    ] as const
                  ).map(([mId, mLabel]) => (
                    <button
                      key={mId}
                      type="button"
                      className="pf-tele-btn"
                      aria-pressed={memberPrivacyMode === mId}
                      onClick={() => setMemberPrivacyMode(mId)}
                    >
                      {mLabel}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="pf-tele-btn"
                    data-testid="tele-member-webcam-toggle"
                    aria-pressed={memberCamActive}
                    onClick={() => {
                      void handleToggleTeleWebcam();
                    }}
                  >
                    <Camera size={14} strokeWidth={1.6} aria-hidden="true" />
                    <span>{memberCamActive ? '카메라 끄기' : '내 웹캠 연결'}</span>
                  </button>
                </div>
              </div>

              <div className="pf-tele-stage-frame">
                <video
                  ref={teleVideoRef}
                  playsInline
                  muted
                  className={`pf-tele-stage-video ${
                    !memberCamActive || memberPrivacyMode !== 'mirror'
                      ? 'is-hidden-for-privacy'
                      : ''
                  }`.trim()}
                />
                {(!memberCamActive || memberPrivacyMode !== 'mirror') && (
                  <canvas
                    ref={teleCanvasRef}
                    width={420}
                    height={240}
                    className="pf-tele-stage-canvas"
                    data-testid="tele-privacy-canvas"
                  />
                )}
              </div>

              {/* Studio Apparatus -> Home Mat & Small-Prop Automatic Translator (Arketa Benchmark) */}
              <div className="pf-tele-home-prop-card" data-testid="tele-home-prop-translator">
                <div className="pf-tele-row-between">
                  <strong style={{ color: '#1e4636' }}>
                    하이브리드 기구 → 홈 소도구 자동 변환
                  </strong>
                  {currentExercise.springs && (
                    <SpringVisualPills springs={currentExercise.springs} />
                  )}
                </div>
                <div>
                  <strong>홈 대체 동작:</strong> {homeTranslation.homeSetupTitleKo}
                </div>
                <div>
                  <strong>권장 소도구:</strong> {homeTranslation.primaryPropKo}
                </div>
                <div>
                  <strong>기구 없을 때:</strong> {homeTranslation.zeroPropFallbackKo}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#4f473e' }}>
                  {homeTranslation.resistanceEquivKo} · {homeTranslation.alignmentSafetyKo}
                </div>
              </div>

              {/* Silent 1-Tap Member Signals (Zoom Fitness Mode Benchmark) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="pf-tele-row-between">
                  <strong style={{ fontSize: '0.875rem' }}>
                    수업 흐름을 끊지 않는 원격 무음 컨디션 시그널
                  </strong>
                  <input
                    type="text"
                    aria-label="원격 참여 호칭"
                    className="pf-tele-input"
                    style={{ width: '150px', minHeight: '38px' }}
                    value={memberAliasKo}
                    onChange={(e) => setMemberAliasKo(e.target.value)}
                  />
                </div>
                <div className="pf-tele-spot-grid">
                  {TELE_MEMBER_SIGNAL_PRESETS.map((sig) => (
                    <button
                      key={sig.kind}
                      type="button"
                      data-testid={`tele-signal-btn-${sig.kind}`}
                      className="pf-tele-btn pf-tele-btn--signal"
                      onClick={() => handleSendMemberSignal(sig.kind)}
                    >
                      <span>{sig.labelKo}</span>
                    </button>
                  ))}
                </div>
              </div>

              {receivedSignals.length > 0 && (
                <div className="pf-tele-well" data-testid="tele-received-signals-log">
                  <strong style={{ fontSize: '0.875rem', color: '#1e4636' }}>
                    실시간 수신 시그널 ({receivedSignals.length}건)
                  </strong>
                  {receivedSignals.slice(0, 3).map((item) => {
                    const matched = TELE_MEMBER_SIGNAL_PRESETS.find((p) => p.kind === item.kind);
                    return (
                      <div key={item.id} style={{ fontSize: '0.8125rem' }}>
                        <strong>{item.memberAliasKo}:</strong> {item.labelKo} →{' '}
                        <span style={{ color: '#4f473e' }}>{matched?.instructorHintKo}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUBTAB 3: LIVE CLASS-ASSIST CO-PILOT & 16 GLOBAL BENCHMARKS         */}
      {/* =================================================================== */}
      {subTab === 'copilot' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Hands-Free Voice, Double-Clap Detector & WakeLock Co-Pilot Console */}
          <div className="pf-tele-card">
            <div className="pf-tele-row-between">
              <div>
                <span className="pf-tele-pill">핸즈프리 수업 보조 코파일럿</span>
                <h2 style={{ margin: '6px 0 0', fontSize: '1.05rem', fontWeight: 600 }}>
                  음성 명령 · 박수 2번(Double-Clap) 감지 · 화면 꺼짐 방지 · 다음 세팅 예고
                </h2>
              </div>

              <div className="pf-tele-chip-row">
                <button
                  type="button"
                  className="pf-tele-btn"
                  data-testid="copilot-voice-toggle"
                  aria-pressed={voicePilotOn}
                  onClick={handleToggleVoicePilot}
                >
                  <Mic size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>{voicePilotOn ? '음성 명령 대기 중' : '한국어 음성 제어 켜기'}</span>
                </button>
                <button
                  type="button"
                  className="pf-tele-btn"
                  data-testid="copilot-clap-toggle"
                  aria-pressed={clapPilotOn}
                  onClick={() => {
                    void handleToggleClapPilot();
                  }}
                >
                  <Volume2 size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>{clapPilotOn ? '박수 2번 감지 ON' : '박수 2번 감지기 켜기'}</span>
                </button>
                <button
                  type="button"
                  className="pf-tele-btn"
                  data-testid="copilot-simulate-clap-btn"
                  onClick={() => executeCoPilotCommand('toggle-play')}
                >
                  <Bell size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>박수 2번 시뮬레이션</span>
                </button>
                <button
                  type="button"
                  className="pf-tele-btn"
                  aria-pressed={wakeLockDesired}
                  onClick={() => setWakeLockDesired((v) => !v)}
                >
                  <Sun size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>{wakeLockDesired ? '화면 상시 켜짐 ON' : '화면 유지 꺼짐'}</span>
                </button>
              </div>
            </div>

            <div className="pf-tele-well" data-testid="copilot-last-event-banner">
              <div className="pf-tele-row-between">
                <span>{lastPilotEventKo}</span>
                <span style={{ fontSize: '0.8125rem', color: '#4f473e' }}>{wakeLock.message}</span>
              </div>
              <div className="pf-tele-chip-row" style={{ marginTop: '4px' }}>
                <button
                  type="button"
                  className="pf-tele-btn"
                  onClick={() => executeCoPilotCommand('다음 동작')}
                >
                  “다음 동작” 실행
                </button>
                <button
                  type="button"
                  className="pf-tele-btn"
                  onClick={() => executeCoPilotCommand('switch-side')}
                >
                  “좌우 전환” 실행
                </button>
                <button
                  type="button"
                  className="pf-tele-btn"
                  onClick={() => executeCoPilotCommand('add-30s')}
                >
                  “30초 추가” 실행
                </button>
              </div>
            </div>

            {/* Current vs Next Zero-Delay Spring & Bilateral Lookahead */}
            <div className="pf-tele-three-grid">
              <div className="pf-tele-well">
                <span style={{ fontSize: '0.8125rem', color: '#4f473e' }}>현재 진행 동작</span>
                <strong style={{ fontSize: '0.9375rem' }}>
                  {effectiveStepIdx + 1}. {currentExercise.nameKo} ({mmss})
                </strong>
                <span>
                  방향: {teleSideKo} · 호흡: {teleBreathKo}
                </span>
              </div>
              <div className="pf-tele-well">
                <span style={{ fontSize: '0.8125rem', color: '#4f473e' }}>
                  15초 전 다음 기구 세팅 예고
                </span>
                <strong style={{ fontSize: '0.9375rem' }}>
                  {nextExercise ? `다음: ${nextExercise.nameKo}` : '마지막 마무리 단계'}
                </strong>
                <span>
                  {nextExercise
                    ? `${formatCleanSpringBadgeKo(nextExercise.springs)} · 박스 ${
                        nextExercise.box === 'none'
                          ? '없음'
                          : nextExercise.box === 'long-box'
                            ? '롱박스'
                            : '숏박스'
                      }`
                    : '호흡 정리 후 수업 알림장 발송'}
                </span>
              </div>
              <div className="pf-tele-well">
                <span style={{ fontSize: '0.8125rem', color: '#4f473e' }}>편측 대칭 페이서</span>
                <strong style={{ fontSize: '0.9375rem', color: '#1e4636' }}>
                  {currentExercise.isUnilateral
                    ? `편측 동작 · 현재 ${teleSideKo} (반환점 자동 알림)`
                    : '양측 대칭 동작 · 좌우 동시 지지'}
                </strong>
                <span>좌우 시간 불균형 0초 유지 가이드</span>
              </div>
            </div>
          </div>

          {/* 8-Spot Real-Time Tactile & Verbal Care Matrix */}
          <div className="pf-tele-card" data-testid="copilot-8spot-care-matrix">
            <div className="pf-tele-row-between">
              <div>
                <strong style={{ fontSize: '1rem', fontWeight: 600 }}>
                  <Users size={15} strokeWidth={1.6} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                  1~8번 기구 회원별 실시간 맞춤 큐 &amp; 레이어 보조 보드
                </strong>
                <div style={{ fontSize: '0.8125rem', color: '#4f473e' }}>
                  기구 자리 세팅 메모리(손목·목·허리·산전 배려)와 현재 동작(‘{currentExercise.nameKo}’)을 자동 결합했습니다
                </div>
              </div>
            </div>

            <div className="pf-tele-spot-grid">
              {spotCareMatrix.map((sp) => (
                <div key={sp.spotNumber} className="pf-tele-well">
                  <div className="pf-tele-row-between">
                    <strong>
                      Spot {sp.spotNumber} · {sp.memberAliasKo}
                    </strong>
                    <span
                      className={`pf-tele-pill ${
                        sp.recommendedLayer === 'easy'
                          ? 'pf-tele-pill--terra'
                          : sp.recommendedLayer === 'hard'
                            ? 'pf-tele-pill--gold'
                            : ''
                      }`.trim()}
                    >
                      {sp.careBadgeKo}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#4f473e' }}>{sp.setupReminderKo}</div>
                  <div style={{ fontSize: '0.875rem' }}>{sp.liveVerbalCueKo}</div>
                  <div className="pf-tele-chip-row">
                    <button
                      type="button"
                      className="pf-tele-btn"
                      data-testid={`copilot-spot-cue-btn-${sp.spotNumber}`}
                      onClick={() => {
                        setLiveCueTickerKo(`[Spot ${sp.spotNumber} 배려 큐] ${sp.liveVerbalCueKo}`);
                        broadcastRoomState({
                          cueKo: `[Spot ${sp.spotNumber} 배려 큐] ${sp.liveVerbalCueKo}`,
                        });
                        setToastKo(`Spot ${sp.spotNumber} 맞춤 언어 큐를 티칭 자막에 반영했습니다.`);
                      }}
                    >
                      이 자리 큐 송출
                    </button>
                    {sp.recommendedLayer !== 'standard' && (
                      <button
                        type="button"
                        className="pf-tele-btn"
                        onClick={() => {
                          setTeleLayer(sp.recommendedLayer);
                          setStepLayer(effectiveStepIdx, sp.recommendedLayer);
                          onApplyLayerToActiveStep?.(effectiveStepIdx, sp.recommendedLayer);
                          setToastKo(
                            `현재 동작을 ‘${
                              sp.recommendedLayer === 'easy' ? '완화' : '심화'
                            }’ 레이어로 전환했습니다.`,
                          );
                        }}
                      >
                        <Check size={14} strokeWidth={1.6} aria-hidden="true" />
                        <span>{sp.recommendedLayer === 'easy' ? '완화 적용' : '심화 적용'}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Post-Class 1-Tap Auto Note & 5-Min Homework Kakao Generator */}
          <div className="pf-tele-card" data-testid="copilot-postclass-kakao-card">
            <div className="pf-tele-row-between">
              <div>
                <strong style={{ fontSize: '1rem', fontWeight: 600 }}>
                  수업 종료 1탭 오늘 흐름 요약 &amp; 5분 홈케어 카카오톡 알림장
                </strong>
                <div style={{ fontSize: '0.8125rem', color: '#4f473e' }}>
                  수업 직후 10초 만에 오늘 진행한 동작과 잠들기 전 5분 호흡 숙제를 전달합니다
                </div>
              </div>
              <div className="pf-tele-chip-row">
                <input
                  type="text"
                  aria-label="알림장 수신 회원 호칭"
                  className="pf-tele-input"
                  style={{ width: '140px' }}
                  value={postClassAttendeeKo}
                  onChange={(e) => setPostClassAttendeeKo(e.target.value)}
                />
                <button
                  type="button"
                  className="pf-tele-btn pf-tele-btn--primary"
                  data-testid="copilot-copy-postclass-kakao"
                  onClick={() => {
                    void copyText(postClassKakaoText, '수업 요약 & 홈케어 카카오톡 알림장이');
                  }}
                >
                  <Copy size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>알림장 카톡 복사</span>
                </button>
              </div>
            </div>
            <div
              className="pf-tele-well"
              style={{ whiteSpace: 'pre-wrap', fontSize: '0.875rem', lineHeight: 1.55 }}
            >
              {postClassKakaoText}
            </div>
          </div>

          {/* 16 Global Webcam / Remote / Class-Assist Competitor Benchmark Matrix */}
          <div className="pf-tele-card" data-testid="copilot-16-benchmark-matrix">
            <div className="pf-tele-row-between">
              <div>
                <strong style={{ fontSize: '1rem', fontWeight: 600 }}>
                  글로벌 웹캠 코칭 · 원격 수업 · 코파일럿 16개 벤치마크 내재화 매트릭스
                </strong>
                <div style={{ fontSize: '0.8125rem', color: '#4f473e' }}>
                  모든 벤치마크 항목이 실제 작동하는 온디바이스 모듈로 내재화되어 즉시 실행됩니다
                </div>
              </div>
              <div className="pf-tele-chip-row" role="group" aria-label="벤치마크 영역 필터">
                {(
                  [
                    ['all', '전체 16개'],
                    ['webcam-ai', '웹캠 코칭 6개'],
                    ['remote-hybrid', '원격·하이브리드 4개'],
                    ['class-copilot', '수업 보조 6개'],
                  ] as const
                ).map(([fId, fLabel]) => (
                  <button
                    key={fId}
                    type="button"
                    className="pf-tele-btn"
                    aria-pressed={benchmarkFilter === fId}
                    onClick={() => setBenchmarkFilter(fId)}
                  >
                    {fLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="pf-tele-benchmark-grid">
              {WEBCAM_REMOTE_COPILOT_BENCHMARKS.filter((b) =>
                benchmarkFilter === 'all' ? true : b.pillar === benchmarkFilter,
              ).map((item) => (
                <div key={item.id} className="pf-tele-well">
                  <div className="pf-tele-row-between">
                    <div>
                      <span className="pf-tele-pill">{item.pillarLabelKo}</span>
                      <strong style={{ display: 'block', fontSize: '0.9375rem', marginTop: '4px' }}>
                        {item.serviceNameKo}
                      </strong>
                    </div>
                    <button
                      type="button"
                      className="pf-tele-btn"
                      data-testid={`launch-bench-${item.id}`}
                      onClick={() => setSubTab(item.targetSubTab)}
                    >
                      바로 실행
                    </button>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#4f473e' }}>
                    {item.benchmarkStrengthKo}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#1e4636', fontWeight: 600 }}>
                    → {item.internalizedFeatureKo}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
