import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Camera,
  Check,
  ClipboardList,
  Copy,
  Download,
  ExternalLink,
  Pause,
  Play,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Users,
  Wifi,
} from 'lucide-react';
import {
  WebGpuPoseCoachingComputeEngine,
  type PoseComputeAcceleratorBackend,
} from '../gpu/webgpuPoseCoachingCompute';
import { initPilatesWasm64Bridge } from '../wasm/pilatesWasm64Bridge';
import {
  POSE_ANALYSIS_HEIGHT,
  POSE_ANALYSIS_WIDTH,
  analyzeSilhouetteRgbaFrame,
  analyzeVideoFrameToPose,
  createSyntheticPoseFrame,
  drawPoseLandmarksOnCanvas,
  formatSignedDeg,
  renderPrivacyPoseBackdropOnCanvas,
  type PoseAnalysisResult,
} from '../utils/onDevicePoseAnalyzer';
import {
  DEFAULT_GROUP_STATIONS,
  evaluateGroupPoseBatch,
  type GroupLayoutCount,
  type GroupPoseBatchEvaluation,
  type GroupStationSourceKind,
} from '../utils/groupPoseBatchEngine';
import {
  GroupFeedStreamRegistry,
  createDefaultStationFeedAssignments,
  enumerateLocalVideoDevices,
  type StationFeedAssignment,
  type StationFeedMode,
  type VideoInputDeviceOption,
} from '../utils/groupFeedSourceManager';
import { encodeQrSvgCached } from '../utils/qrMatrixEncoder';
import {
  buildGroupSenderJoinUrl,
  normalizeGroupStationId,
  type GroupStationId,
} from '../utils/groupWebRtcSender';
import {
  appendEvaluationToGroupAccumulator,
  buildGroupSessionObservationReport,
  copyTextToClipboardSafe,
  createEmptyGroupSessionAccumulator,
  downloadGroupObservationMarkdown,
  saveGroupObservationToLocalHistory,
  type GroupSessionAccumulatorState,
  type GroupSessionObservationReport,
} from '../utils/groupSessionSummaryNote';
import type { PilatesExercise, SequenceStep } from '../types/pilates';
import { MemberGroupFeedSenderView } from './MemberGroupFeedSenderView';
import type { WebcamPrivacyFilterMode } from '../utils/telePilatesAndCoPilotEngine';

export interface GroupPoseCoachViewProps {
  readonly exerciseNameKo?: string;
  readonly initialLayout?: GroupLayoutCount;
  readonly initialPrivacyMode?: WebcamPrivacyFilterMode;
  readonly customGpuEngine?: WebGpuPoseCoachingComputeEngine | null;
  readonly liveStationOneVideo?: HTMLVideoElement | null;
  readonly customMediaDevices?: Pick<MediaDevices, 'enumerateDevices' | 'getUserMedia'> | null;
  readonly customPeerConnectionCtor?: typeof RTCPeerConnection;
  readonly initialFeedMapperOpen?: boolean;
  readonly executedSteps?: readonly SequenceStep[];
  readonly exercisesById?: ReadonlyMap<string, PilatesExercise>;
  readonly onSaveGroupObservationNote?: (report: GroupSessionObservationReport) => void;
}

const GROUP_POSE_STYLES = `
.pf-group-pose {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: 16px;
  border: 1px solid rgba(31, 27, 22, 0.12);
  background: #F8F6F0;
  color: #1F1B16;
  font-variant-numeric: tabular-nums;
}
.pf-group-pose__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.pf-group-pose__title-wrap {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.pf-group-pose__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.35;
  color: #1F1B16;
  word-break: keep-all;
}
.pf-group-pose__badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid rgba(30, 70, 54, 0.22);
  background: #EEF3ED;
  color: #1E4636;
  font-size: 0.8125rem;
  font-weight: 500;
}
.pf-group-pose__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}
.pf-group-pose__btn-group {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.pf-group-pose__chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 38px;
  padding: 6px 12px;
  border-radius: 10px;
  border: 1px solid rgba(31, 27, 22, 0.14);
  background: #FFFFFF;
  color: #4E473E;
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.3;
  word-break: keep-all;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}
.pf-group-pose__chip.is-active {
  background: #1E4636;
  border-color: #1E4636;
  color: #FFFFFF;
}
.pf-group-pose__mapper-panel,
.pf-group-pose__obs-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: 12px;
  background: #FFFFFF;
  border: 1px solid rgba(30, 70, 54, 0.18);
}
.pf-group-pose__mapper-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}
.pf-group-pose__mapper-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: #1E4636;
}
.pf-group-pose__mapper-rows {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.pf-group-pose__mapper-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px;
  border-radius: 10px;
  background: #F8F6F0;
  border: 1px solid rgba(31, 27, 22, 0.10);
}
.pf-group-pose__mapper-row-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}
.pf-group-pose__select,
.pf-group-pose__input {
  min-height: 36px;
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid rgba(31, 27, 22, 0.18);
  background: #FFFFFF;
  color: #1F1B16;
  font-size: 0.8125rem;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}
.pf-group-pose__rtc-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.pf-group-pose__qr-card {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 8px;
  border-radius: 10px;
  background: #FFFFFF;
  border: 1px solid rgba(30, 70, 54, 0.16);
}
.pf-group-pose__status-note {
  font-size: 0.8125rem;
  font-weight: 400;
  color: #4E473E;
  word-break: keep-all;
}
.pf-group-pose__summary-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 10px 12px;
  border-radius: 12px;
  background: #FFFFFF;
  border: 1px solid rgba(31, 27, 22, 0.10);
  font-size: 0.8125rem;
  line-height: 1.45;
}
.pf-group-pose__obs-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.pf-group-pose__obs-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #F8F6F0;
  border: 1px solid rgba(31, 27, 22, 0.10);
  font-size: 0.8125rem;
}
.pf-group-pose__obs-row.is-focus {
  border-color: #9C4A32;
  background: #FCF9F5;
}
.pf-group-pose__grid {
  display: grid;
  gap: 12px;
  min-width: 0;
}
.pf-group-pose__grid.is-layout-1 {
  grid-template-columns: minmax(0, 1fr);
}
.pf-group-pose__grid.is-layout-2,
.pf-group-pose__grid.is-layout-4 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.pf-group-pose__card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 14px;
  border: 1px solid rgba(31, 27, 22, 0.12);
  background: #FFFFFF;
  min-width: 0;
}
.pf-group-pose__card.is-priority {
  border-color: #9C4A32;
  background: #FCF9F5;
}
.pf-group-pose__card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}
.pf-group-pose__station-head-left {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.pf-group-pose__station-name {
  font-size: 0.875rem;
  font-weight: 600;
  color: #1F1B16;
}
.pf-group-pose__source-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 6px;
  background: #F8F6F0;
  border: 1px solid rgba(31, 27, 22, 0.12);
  color: #4E473E;
  font-size: 0.8125rem;
  font-weight: 500;
}
.pf-group-pose__source-tag.is-live {
  background: #EEF3ED;
  border-color: rgba(30, 70, 54, 0.24);
  color: #1E4636;
}
.pf-group-pose__priority-pill {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.8125rem;
  font-weight: 500;
}
.pf-group-pose__priority-pill.is-alert {
  background: #F7ECE7;
  color: #9C4A32;
}
.pf-group-pose__priority-pill.is-stable {
  background: #EEF3ED;
  color: #1E4636;
}
.pf-group-pose__canvas-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 10px;
  overflow: hidden;
  background: #FAF8F4;
  border: 1px solid rgba(30, 70, 54, 0.10);
}
.pf-group-pose__canvas {
  display: block;
  width: 100%;
  height: 100%;
}
.pf-group-pose__metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  font-size: 0.8125rem;
}
.pf-group-pose__metric-box {
  padding: 6px 8px;
  border-radius: 8px;
  background: #F8F6F0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.pf-group-pose__metric-label {
  color: #585046;
  font-size: 0.8125rem;
  font-weight: 400;
}
.pf-group-pose__metric-val {
  color: #1F1B16;
  font-size: 0.875rem;
  font-weight: 600;
}
.pf-group-pose__cue {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 400;
  line-height: 1.45;
  color: #4E473E;
  word-break: keep-all;
}
@media (max-width: 719px) {
  .pf-group-pose__mapper-rows,
  .pf-group-pose__grid.is-layout-2,
  .pf-group-pose__grid.is-layout-4 {
    grid-template-columns: minmax(0, 1fr);
  }
}
`;

let sharedGroupScratchCanvas: HTMLCanvasElement | null = null;
function getGroupScratchCanvas(): HTMLCanvasElement | undefined {
  if (typeof document === 'undefined') return undefined;
  if (!sharedGroupScratchCanvas) {
    sharedGroupScratchCanvas = document.createElement('canvas');
  }
  return sharedGroupScratchCanvas;
}

function resolveSourceBadgeLabelKo(
  mode: StationFeedMode,
  sourceKind: GroupStationSourceKind,
): string {
  if (mode === 'webrtc-remote' || sourceKind === 'webrtc-remote') {
    return 'WebRTC 원격';
  }
  if (mode === 'local-camera' || sourceKind === 'live-camera') {
    return '실시간 카메라';
  }
  return '시뮬레이션';
}

export const GroupPoseCoachView: React.FC<GroupPoseCoachViewProps> = ({
  exerciseNameKo = '리포머 풋워크 · 그룹 정렬 세션',
  initialLayout = 4,
  initialPrivacyMode = 'silhouette',
  customGpuEngine = null,
  liveStationOneVideo = null,
  customMediaDevices,
  customPeerConnectionCtor,
  initialFeedMapperOpen = false,
  executedSteps,
  exercisesById,
  onSaveGroupObservationNote,
}) => {
  const [layoutCount, setLayoutCount] = useState<GroupLayoutCount>(initialLayout);
  const [privacyMode, setPrivacyMode] = useState<WebcamPrivacyFilterMode>(initialPrivacyMode);
  const [isPlayingCadence, setIsPlayingCadence] = useState<boolean>(false);
  const [phaseStep, setPhaseStep] = useState<number>(0);
  const [backend, setBackend] = useState<PoseComputeAcceleratorBackend>(
    customGpuEngine ? 'webgpu-compute-64' : 'js-typedarray',
  );
  const [evaluation, setEvaluation] = useState<GroupPoseBatchEvaluation | null>(null);

  const [feedMapperOpen, setFeedMapperOpen] = useState<boolean>(initialFeedMapperOpen);
  const [videoDevices, setVideoDevices] = useState<readonly VideoInputDeviceOption[]>([]);
  const [assignments, setAssignments] = useState<Record<string, StationFeedAssignment>>(() =>
    createDefaultStationFeedAssignments(DEFAULT_GROUP_STATIONS.map((s) => s.stationId)),
  );
  const [rtcOfferDrafts, setRtcOfferDrafts] = useState<Record<string, string>>({});
  const [rtcAnswerInputs, setRtcAnswerInputs] = useState<Record<string, string>>({});
  const [qrOpenStations, setQrOpenStations] = useState<Record<string, boolean>>({});
  const [inlineSenderPreviewStation, setInlineSenderPreviewStation] =
    useState<GroupStationId | null>(null);
  const [mapperNoticeKo, setMapperNoticeKo] = useState<string | null>(null);
  const [feedRevision, setFeedRevision] = useState<number>(0);

  const [sessionAccumulator, setSessionAccumulator] = useState<GroupSessionAccumulatorState>(() =>
    createEmptyGroupSessionAccumulator(),
  );
  const [observationPanelOpen, setObservationPanelOpen] = useState<boolean>(false);
  const [observationNoticeKo, setObservationNoticeKo] = useState<string | null>(null);

  const [feedRegistry] = useState<GroupFeedStreamRegistry>(() => new GroupFeedStreamRegistry());
  const ownedGpuRef = useRef<WebGpuPoseCoachingComputeEngine | null>(null);
  const canvasRefs = useRef<Record<string, HTMLCanvasElement | null>>({});

  const effectiveBackend: PoseComputeAcceleratorBackend = customGpuEngine
    ? 'webgpu-compute-64'
    : backend;

  const activePresets = useMemo(
    () => DEFAULT_GROUP_STATIONS.slice(0, layoutCount),
    [layoutCount],
  );

  useEffect(() => {
    const unsubscribe = feedRegistry.subscribeRtcState((stationId, rtcState) => {
      setAssignments((prev) => {
        const cur = prev[stationId];
        if (!cur || cur.rtcState === rtcState) {
          return prev;
        }
        const statusLabelKo =
          rtcState === 'connected'
            ? 'WebRTC 원격 스트림 연결됨'
            : rtcState === 'waiting-answer'
              ? '원격 응답 코드 대기 중'
              : rtcState === 'error'
                ? '원격 피드 연결 확인 필요'
                : cur.statusLabelKo;
        return {
          ...prev,
          [stationId]: {
            ...cur,
            rtcState,
            statusLabelKo,
          },
        };
      });
      setFeedRevision((r) => r + 1);
    });

    return () => {
      unsubscribe();
      feedRegistry.disposeAll();
    };
  }, [feedRegistry]);

  const handleRefreshVideoDevices = useCallback(async () => {
    const discovered = await enumerateLocalVideoDevices(customMediaDevices);
    setVideoDevices(discovered);
    setMapperNoticeKo(
      discovered.length > 0
        ? `카메라 장치 ${discovered.length}개를 감지했습니다. 기구 슬롯별로 개별 매핑할 수 있습니다.`
        : '연결된 카메라 장치가 없거나 권한 확인 전입니다. 리허설 시뮬레이션과 WebRTC 원격 피드는 바로 사용할 수 있습니다.',
    );
    return discovered;
  }, [customMediaDevices]);

  useEffect(() => {
    if (!feedMapperOpen) return;
    let active = true;
    void enumerateLocalVideoDevices(customMediaDevices).then((discovered) => {
      if (!active) return;
      setVideoDevices(discovered);
    });
    return () => {
      active = false;
    };
  }, [customMediaDevices, feedMapperOpen]);

  const handleChangeStationMode = async (stationId: string, nextMode: StationFeedMode) => {
    if (nextMode === 'simulation') {
      feedRegistry.assignSimulation(stationId);
      setAssignments((prev) => ({
        ...prev,
        [stationId]: {
          ...prev[stationId]!,
          mode: 'simulation',
          deviceId: null,
          rtcState: 'idle',
          statusLabelKo: '리허설 시뮬레이션 활성',
        },
      }));
      setFeedRevision((r) => r + 1);
      return;
    }

    if (nextMode === 'local-camera') {
      const available =
        videoDevices.length > 0 ? videoDevices : await handleRefreshVideoDevices();
      const firstDevice = available[0]?.deviceId ?? null;
      const result = await feedRegistry.assignLocalCamera(
        stationId,
        firstDevice,
        customMediaDevices,
      );
      setAssignments((prev) => ({
        ...prev,
        [stationId]: {
          ...prev[stationId]!,
          mode: 'local-camera',
          deviceId: firstDevice,
          rtcState: 'idle',
          statusLabelKo: result.ok
            ? `${available[0]?.labelKo ?? '기본 카메라'} 연결됨`
            : (result.errorKo ?? '카메라 대기 중 (시뮬레이션 보조)'),
        },
      }));
      setFeedRevision((r) => r + 1);
      return;
    }

    const activeRoom = assignments[stationId]?.roomCode ?? 'ATELIER-1';
    feedRegistry.listenWebRtcRoomAutoJoin(stationId, activeRoom, customPeerConnectionCtor);
    setQrOpenStations((prev) => ({ ...prev, [stationId]: true }));
    setAssignments((prev) => ({
      ...prev,
      [stationId]: {
        ...prev[stationId]!,
        mode: 'webrtc-remote',
        deviceId: null,
        rtcState: 'idle',
        statusLabelKo: 'QR 스캔 또는 WebRTC 룸 입장 대기',
      },
    }));
    setFeedRevision((r) => r + 1);
  };

  const handleSelectStationCamera = async (stationId: string, deviceId: string) => {
    const chosen = videoDevices.find((d) => d.deviceId === deviceId);
    const result = await feedRegistry.assignLocalCamera(
      stationId,
      deviceId || null,
      customMediaDevices,
    );
    setAssignments((prev) => ({
      ...prev,
      [stationId]: {
        ...prev[stationId]!,
        mode: 'local-camera',
        deviceId: deviceId || null,
        rtcState: 'idle',
        statusLabelKo: result.ok
          ? `${chosen?.labelKo ?? '선택 카메라'} 연결됨`
          : (result.errorKo ?? '선택 카메라 연결 실패'),
      },
    }));
    setFeedRevision((r) => r + 1);
  };

  const handleAutoMapCamerasSequentially = async () => {
    const discovered =
      videoDevices.length > 0 ? videoDevices : await handleRefreshVideoDevices();
    if (discovered.length === 0) {
      setMapperNoticeKo('자동 매핑할 로컬 카메라 장치가 감지되지 않았습니다.');
      return;
    }

    const nextUpdates: Record<string, StationFeedAssignment> = {};
    const limit = Math.min(activePresets.length, discovered.length);
    for (let i = 0; i < limit; i += 1) {
      const preset = activePresets[i]!;
      const cam = discovered[i]!;
      const res = await feedRegistry.assignLocalCamera(
        preset.stationId,
        cam.deviceId,
        customMediaDevices,
      );
      nextUpdates[preset.stationId] = {
        stationId: preset.stationId,
        mode: 'local-camera',
        deviceId: cam.deviceId,
        roomCode: assignments[preset.stationId]?.roomCode ?? `ATELIER-${i + 1}`,
        rtcState: 'idle',
        statusLabelKo: res.ok
          ? `${cam.labelKo} 자동 매핑됨`
          : (res.errorKo ?? '카메라 연결 대기'),
      };
    }

    setAssignments((prev) => ({ ...prev, ...nextUpdates }));
    setMapperNoticeKo(`감지된 카메라 ${limit}대를 1번~${limit}번 기구 슬롯에 순차 매핑했습니다.`);
    setFeedRevision((r) => r + 1);
  };

  const handleCreateWebRtcOffer = async (stationId: string) => {
    const roomCode = assignments[stationId]?.roomCode ?? 'ATELIER-1';
    try {
      const offerJson = await feedRegistry.createWebRtcStationOffer(
        stationId,
        roomCode,
        customPeerConnectionCtor,
      );
      setRtcOfferDrafts((prev) => ({ ...prev, [stationId]: offerJson }));
      setAssignments((prev) => ({
        ...prev,
        [stationId]: {
          ...prev[stationId]!,
          mode: 'webrtc-remote',
          rtcState: 'waiting-answer',
          statusLabelKo: `룸 ${roomCode} 원격 초대 생성됨 · 응답 대기`,
        },
      }));
      setMapperNoticeKo(
        `룸 ${roomCode} 원격 피드 초대 코드를 생성했습니다. 회원 스마트폰에서 QR 코드로 입장하거나 SDP 응답을 붙여넣어 연결할 수 있습니다.`,
      );
      setFeedRevision((r) => r + 1);
    } catch (err: unknown) {
      setAssignments((prev) => ({
        ...prev,
        [stationId]: {
          ...prev[stationId]!,
          rtcState: 'error',
          statusLabelKo:
            err instanceof Error ? err.message : 'WebRTC 초대를 생성할 수 없습니다.',
        },
      }));
    }
  };

  const handleApplyWebRtcSignal = async (stationId: string) => {
    const rawInput = rtcAnswerInputs[stationId] ?? '';
    const res = await feedRegistry.applyWebRtcRemoteAnswerOrOffer(
      stationId,
      rawInput,
      customPeerConnectionCtor,
    );
    if (res.answerPayloadJson) {
      setRtcOfferDrafts((prev) => ({ ...prev, [stationId]: res.answerPayloadJson! }));
    }
    setAssignments((prev) => ({
      ...prev,
      [stationId]: {
        ...prev[stationId]!,
        mode: 'webrtc-remote',
        rtcState: res.rtcState,
        statusLabelKo: res.ok
          ? 'WebRTC 원격 피드 연결 완료'
          : (res.errorKo ?? 'SDP 시그널링 확인 필요'),
      },
    }));
    setFeedRevision((r) => r + 1);
  };

  const stationPoses = useMemo<
    readonly {
      stationId: string;
      pose: PoseAnalysisResult;
      sourceKind: GroupStationSourceKind;
    }[]
  >(() => {
    void feedRevision;
    return activePresets.map((preset, idx) => {
      const assign = assignments[preset.stationId];
      const assignedMode = assign?.mode ?? 'simulation';

      const mappedVideo =
        assignedMode !== 'simulation'
          ? feedRegistry.getReadyVideoElement(preset.stationId)
          : idx === 0 && liveStationOneVideo && liveStationOneVideo.videoWidth > 0
            ? liveStationOneVideo
            : null;

      if (mappedVideo) {
        const livePose = analyzeVideoFrameToPose(mappedVideo, getGroupScratchCanvas());
        if (livePose) {
          return {
            stationId: preset.stationId,
            pose: livePose,
            sourceKind: assignedMode === 'webrtc-remote' ? 'webrtc-remote' : 'live-camera',
          };
        }
      }

      const sourceKind: GroupStationSourceKind =
        assignedMode === 'webrtc-remote' && assign?.rtcState === 'connected'
          ? 'webrtc-remote'
          : assignedMode === 'local-camera' && feedRegistry.hasActiveStream(preset.stationId)
            ? 'live-camera'
            : 'rehearsal-simulation';

      const wave = Math.sin((phaseStep + idx) * 0.65) * 0.85;
      const rgba = createSyntheticPoseFrame(POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT, {
        shoulderTiltDeg: (preset.poseOptions.shoulderTiltDeg ?? 0) + wave,
        pelvisTiltDeg: (preset.poseOptions.pelvisTiltDeg ?? 0) - wave * 0.5,
        midlineShift: preset.poseOptions.midlineShift ?? 0,
      });
      return {
        stationId: preset.stationId,
        pose: analyzeSilhouetteRgbaFrame(rgba, POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT),
        sourceKind,
      };
    });
  }, [activePresets, assignments, feedRegistry, feedRevision, liveStationOneVideo, phaseStep]);

  useEffect(() => {
    if (customGpuEngine) {
      return;
    }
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
      const [wasmStatus, engine] = await Promise.all([
        initPilatesWasm64Bridge(),
        WebGpuPoseCoachingComputeEngine.create(),
      ]);
      if (!mounted) {
        engine?.dispose();
        return;
      }
      if (engine) {
        ownedGpuRef.current = engine;
        setBackend('webgpu-compute-64');
      } else {
        setBackend((prev) => (prev === wasmStatus.tier ? prev : wasmStatus.tier));
      }
    })();
    return () => {
      mounted = false;
      ownedGpuRef.current?.dispose();
      ownedGpuRef.current = null;
    };
  }, [customGpuEngine]);

  const runSingleGpuBatch = useCallback(async () => {
    const activeEngine = customGpuEngine ?? ownedGpuRef.current;
    const res = await evaluateGroupPoseBatch({
      stations: activePresets.map((preset, idx) => ({
        stationId: preset.stationId,
        stationLabelKo: preset.stationLabelKo,
        apparatusLabelKo: preset.apparatusLabelKo,
        landmarks: stationPoses[idx]!.pose.landmarks,
        sourceKind: stationPoses[idx]!.sourceKind,
      })),
      engine: activeEngine,
    });
    setEvaluation(res);
    setSessionAccumulator((prev) => appendEvaluationToGroupAccumulator(prev, res));
    setBackend((prev) => (prev === res.backend ? prev : res.backend));
  }, [activePresets, customGpuEngine, stationPoses]);

  useEffect(() => {
    void runSingleGpuBatch();
  }, [runSingleGpuBatch]);

  useEffect(() => {
    if (!isPlayingCadence) return;
    let rafId: number | null = null;
    let lastTick = performance.now();
    const loop = (now: number) => {
      if (now - lastTick >= 180) {
        lastTick = now;
        setPhaseStep((s) => s + 1);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isPlayingCadence]);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return;
    for (const item of stationPoses) {
      const canvas = canvasRefs.current[item.stationId];
      if (!canvas) continue;
      try {
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        if (privacyMode !== 'mirror') {
          renderPrivacyPoseBackdropOnCanvas(ctx, canvas.width, canvas.height, privacyMode);
        }
        drawPoseLandmarksOnCanvas(
          ctx,
          canvas.width,
          canvas.height,
          item.pose.landmarks,
          item.pose.metrics,
        );
      } catch {
        // Safe headless fallback
      }
    }
  }, [privacyMode, stationPoses]);

  const activeObservationReport = useMemo(
    () =>
      buildGroupSessionObservationReport({
        accumulator: sessionAccumulator,
        latestEvaluation: evaluation,
        exerciseNameKo,
        layoutCount,
        executedSteps,
        exercisesById,
      }),
    [evaluation, executedSteps, exerciseNameKo, exercisesById, layoutCount, sessionAccumulator],
  );

  const handleToggleFinishObservationSummary = () => {
    setIsPlayingCadence(false);
    setObservationNoticeKo(null);
    setObservationPanelOpen((prev) => !prev);
  };

  const handleCopyObservationNote = async () => {
    await copyTextToClipboardSafe(activeObservationReport.clipboardTextKo);
    setObservationNoticeKo(
      '1번~4번 기구별 평균 균형 점수와 우선 티칭 포인트를 클립보드에 복사했습니다.',
    );
  };

  const handleSaveObservationNote = () => {
    saveGroupObservationToLocalHistory(activeObservationReport);
    onSaveGroupObservationNote?.(activeObservationReport);
    setObservationNoticeKo(
      '그룹 정렬 관찰 노트를 수업 기록에 저장했습니다.',
    );
  };

  const handleDownloadObservationMarkdown = () => {
    const safeStem = exerciseNameKo.replace(/[^\w가-힣-]+/g, '-').slice(0, 28) || 'group-pose';
    downloadGroupObservationMarkdown(
      `${safeStem}-group-observation.md`,
      activeObservationReport.markdownReportKo,
    );
    setObservationNoticeKo('그룹 정렬 관찰 노트 마크다운(.md) 파일을 내보냈습니다.');
  };

  const backendLabel =
    effectiveBackend === 'webgpu-compute-64'
      ? 'WebGPU 64-WG 단일 배치'
      : effectiveBackend === 'wasm64'
        ? 'WASM64 SIMD 배치'
        : effectiveBackend === 'wasm32'
          ? 'WASM32 SIMD 배치'
          : 'TypedArray 배치';

  return (
    <section
      className="pf-group-pose"
      aria-label="그룹 레슨 최대 4인 분할 동시 정렬 및 좌우 대칭 비교 뷰"
      data-testid="group-pose-coach-view"
    >
      <style>{GROUP_POSE_STYLES}</style>

      <header className="pf-group-pose__header">
        <div className="pf-group-pose__title-wrap">
          <Users size={17} strokeWidth={1.6} aria-hidden="true" />
          <h3 className="pf-group-pose__title">{exerciseNameKo} · 그룹 동시 정렬 비교</h3>
          <span
            className="pf-group-pose__badge"
            data-testid="group-pose-backend-badge"
            data-backend={effectiveBackend}
          >
            <Activity size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>{backendLabel}</span>
          </span>
        </div>

        <span className="pf-group-pose__badge">
          <ShieldCheck size={13} strokeWidth={1.6} aria-hidden="true" />
          <span>비식별 기구 번호 기준 · 영상 외부 전송 없음</span>
        </span>
      </header>

      <div className="pf-group-pose__toolbar">
        <div className="pf-group-pose__btn-group" role="group" aria-label="그룹 분할 화면 수">
          {([1, 2, 4] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              data-testid={`group-pose-layout-${cnt}`}
              className={`pf-group-pose__chip ${layoutCount === cnt ? 'is-active' : ''}`.trim()}
              aria-pressed={layoutCount === cnt}
              onClick={() => setLayoutCount(cnt)}
            >
              {cnt === 1 ? '1인 집중' : cnt === 2 ? '2인 듀엣 분할' : '4인 그룹 분할'}
            </button>
          ))}

          <button
            type="button"
            data-testid="group-pose-toggle-play"
            className={`pf-group-pose__chip ${isPlayingCadence ? 'is-active' : ''}`.trim()}
            aria-pressed={isPlayingCadence}
            onClick={() => setIsPlayingCadence((v) => !v)}
          >
            {isPlayingCadence ? (
              <>
                <Pause size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>일시정지</span>
              </>
            ) : (
              <>
                <Play size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>실시간 비교 재생</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="group-pose-step-frame"
            className="pf-group-pose__chip"
            onClick={() => setPhaseStep((s) => s + 1)}
          >
            <span>다음 호흡 프레임</span>
          </button>

          <button
            type="button"
            data-testid="group-pose-feed-mapper-toggle"
            className={`pf-group-pose__chip ${feedMapperOpen ? 'is-active' : ''}`.trim()}
            aria-expanded={feedMapperOpen}
            onClick={() => setFeedMapperOpen((v) => !v)}
          >
            <Camera size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>기구별 카메라 · WebRTC 매핑</span>
          </button>

          <button
            type="button"
            data-testid="group-pose-finish-summary-btn"
            className={`pf-group-pose__chip ${observationPanelOpen ? 'is-active' : ''}`.trim()}
            aria-expanded={observationPanelOpen}
            onClick={handleToggleFinishObservationSummary}
          >
            <ClipboardList size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>세션 마감 · 관찰 노트</span>
          </button>
        </div>

        <div className="pf-group-pose__btn-group" role="group" aria-label="그룹 프라이버시 필터">
          {(
            [
              ['silhouette', '실루엣 보호 (배경 0%)'],
              ['skeleton-only', '스켈레톤 전용'],
              ['mirror', '미러 원본'],
            ] as const
          ).map(([modeId, labelKo]) => (
            <button
              key={modeId}
              type="button"
              data-testid={`group-pose-privacy-${modeId}`}
              className={`pf-group-pose__chip ${privacyMode === modeId ? 'is-active' : ''}`.trim()}
              aria-pressed={privacyMode === modeId}
              onClick={() => setPrivacyMode(modeId)}
            >
              {labelKo}
            </button>
          ))}
        </div>
      </div>

      {feedMapperOpen && (
        <div
          className="pf-group-pose__mapper-panel"
          data-testid="group-pose-feed-mapper-panel"
        >
          <div className="pf-group-pose__mapper-head">
            <span className="pf-group-pose__mapper-title">
              1번~{layoutCount}번 기구 슬롯 개별 비디오 입력 매핑 (로컬 USB·연속성 카메라 / QR WebRTC 원격)
            </span>
            <div className="pf-group-pose__btn-group">
              <button
                type="button"
                className="pf-group-pose__chip"
                data-testid="group-pose-refresh-devices"
                onClick={() => {
                  void handleRefreshVideoDevices();
                }}
              >
                <RefreshCw size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>카메라 장치 새로고침 ({videoDevices.length})</span>
              </button>
              <button
                type="button"
                className="pf-group-pose__chip"
                data-testid="group-pose-auto-map-cameras"
                onClick={() => {
                  void handleAutoMapCamerasSequentially();
                }}
              >
                <Camera size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>순차 자동 매핑</span>
              </button>
            </div>
          </div>

          {mapperNoticeKo && (
            <p className="pf-group-pose__status-note" role="status">
              {mapperNoticeKo}
            </p>
          )}

          <div className="pf-group-pose__mapper-rows">
            {activePresets.map((preset) => {
              const assign = assignments[preset.stationId]!;
              const stationJoinUrl = buildGroupSenderJoinUrl({
                stationId: preset.stationId,
                roomCode: assign.roomCode,
              });
              const qrOpen = Boolean(qrOpenStations[preset.stationId]);
              const qrSvg = qrOpen ? encodeQrSvgCached(stationJoinUrl, 3) : null;

              return (
                <div
                  key={preset.stationId}
                  className="pf-group-pose__mapper-row"
                  data-testid={`group-pose-mapper-row-${preset.stationId}`}
                >
                  <div className="pf-group-pose__mapper-row-top">
                    <strong className="pf-group-pose__station-name">
                      {preset.stationLabelKo} · {preset.apparatusLabelKo}
                    </strong>
                    <select
                      aria-label={`${preset.stationLabelKo} 입력 소스 방식`}
                      data-testid={`group-pose-feed-mode-${preset.stationId}`}
                      className="pf-group-pose__select"
                      value={assign.mode}
                      onChange={(event) => {
                        void handleChangeStationMode(
                          preset.stationId,
                          event.target.value as StationFeedMode,
                        );
                      }}
                    >
                      <option value="simulation">리허설 시뮬레이션</option>
                      <option value="local-camera">로컬 카메라 장치</option>
                      <option value="webrtc-remote">WebRTC 원격 피드</option>
                    </select>
                  </div>

                  {assign.mode === 'local-camera' && (
                    <select
                      aria-label={`${preset.stationLabelKo} 로컬 카메라 선택`}
                      data-testid={`group-pose-camera-select-${preset.stationId}`}
                      className="pf-group-pose__select"
                      value={assign.deviceId ?? ''}
                      onChange={(event) => {
                        void handleSelectStationCamera(preset.stationId, event.target.value);
                      }}
                    >
                      <option value="">기본 카메라 장치</option>
                      {videoDevices.map((dev) => (
                        <option key={dev.deviceId} value={dev.deviceId}>
                          {dev.labelKo}
                        </option>
                      ))}
                    </select>
                  )}

                  {assign.mode === 'webrtc-remote' && (
                    <>
                      <div className="pf-group-pose__rtc-controls">
                        <input
                          type="text"
                          aria-label={`${preset.stationLabelKo} WebRTC 룸 코드`}
                          data-testid={`group-pose-rtc-room-${preset.stationId}`}
                          className="pf-group-pose__input"
                          value={assign.roomCode}
                          onChange={(event) => {
                            const nextRoom = event.target.value;
                            setAssignments((prev) => ({
                              ...prev,
                              [preset.stationId]: {
                                ...prev[preset.stationId]!,
                                roomCode: nextRoom,
                              },
                            }));
                            feedRegistry.listenWebRtcRoomAutoJoin(
                              preset.stationId,
                              nextRoom,
                              customPeerConnectionCtor,
                            );
                          }}
                        />
                        <button
                          type="button"
                          className={`pf-group-pose__chip ${qrOpen ? 'is-active' : ''}`.trim()}
                          data-testid={`group-pose-rtc-qr-toggle-${preset.stationId}`}
                          onClick={() =>
                            setQrOpenStations((prev) => ({
                              ...prev,
                              [preset.stationId]: !prev[preset.stationId],
                            }))
                          }
                        >
                          <QrCode size={13} strokeWidth={1.6} aria-hidden="true" />
                          <span>QR 입장</span>
                        </button>
                        <button
                          type="button"
                          className="pf-group-pose__chip"
                          data-testid={`group-pose-rtc-offer-btn-${preset.stationId}`}
                          onClick={() => {
                            void handleCreateWebRtcOffer(preset.stationId);
                          }}
                        >
                          <Wifi size={13} strokeWidth={1.6} aria-hidden="true" />
                          <span>원격 초대 생성</span>
                        </button>
                        <input
                          type="text"
                          aria-label={`${preset.stationLabelKo} SDP 응답 또는 초대 코드`}
                          data-testid={`group-pose-rtc-sdp-input-${preset.stationId}`}
                          className="pf-group-pose__input"
                          placeholder="원격 SDP 응답 JSON 붙여넣기"
                          value={rtcAnswerInputs[preset.stationId] ?? ''}
                          onChange={(event) => {
                            const val = event.target.value;
                            setRtcAnswerInputs((prev) => ({
                              ...prev,
                              [preset.stationId]: val,
                            }));
                          }}
                        />
                        <button
                          type="button"
                          className="pf-group-pose__chip"
                          data-testid={`group-pose-rtc-apply-btn-${preset.stationId}`}
                          onClick={() => {
                            void handleApplyWebRtcSignal(preset.stationId);
                          }}
                        >
                          <span>연결 확정</span>
                        </button>
                        {rtcOfferDrafts[preset.stationId] && (
                          <input
                            type="text"
                            readOnly
                            aria-label={`${preset.stationLabelKo} 생성된 초대 SDP`}
                            data-testid={`group-pose-rtc-offer-out-${preset.stationId}`}
                            className="pf-group-pose__input"
                            value={rtcOfferDrafts[preset.stationId]}
                          />
                        )}
                      </div>

                      {qrOpen && qrSvg && (
                        <div
                          className="pf-group-pose__qr-card"
                          data-testid={`group-pose-rtc-qr-card-${preset.stationId}`}
                        >
                          <svg
                            width="84"
                            height="84"
                            viewBox={`0 0 ${qrSvg.viewBoxSize} ${qrSvg.viewBoxSize}`}
                            data-testid={`group-pose-rtc-qr-svg-${preset.stationId}`}
                            aria-label={`${preset.stationLabelKo} 스마트폰 송출 입장 QR`}
                            style={{ background: '#FFFFFF', borderRadius: '6px', flexShrink: 0 }}
                          >
                            <rect
                              x="0"
                              y="0"
                              width={qrSvg.viewBoxSize}
                              height={qrSvg.viewBoxSize}
                              fill="#FFFFFF"
                            />
                            <path d={qrSvg.pathD} fill="#1F1B16" />
                          </svg>

                          <div style={{ flex: '1 1 170px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <div
                              style={{ fontSize: '0.8125rem', color: '#4E473E', wordBreak: 'break-all' }}
                              data-testid={`group-pose-rtc-join-url-${preset.stationId}`}
                            >
                              {stationJoinUrl}
                            </div>
                            <div className="pf-group-pose__btn-group">
                              <button
                                type="button"
                                className="pf-group-pose__chip"
                                data-testid={`group-pose-rtc-copy-url-${preset.stationId}`}
                                onClick={() => {
                                  void copyTextToClipboardSafe(stationJoinUrl).then(() => {
                                    setMapperNoticeKo(
                                      `${preset.stationLabelKo} 스마트폰 카메라 송출 입장 주소를 복사했습니다.`,
                                    );
                                  });
                                }}
                              >
                                <Copy size={13} strokeWidth={1.6} aria-hidden="true" />
                                <span>입장 주소 복사</span>
                              </button>
                              <button
                                type="button"
                                className="pf-group-pose__chip"
                                data-testid={`group-pose-open-sender-preview-${preset.stationId}`}
                                onClick={() =>
                                  setInlineSenderPreviewStation(
                                    normalizeGroupStationId(preset.stationId),
                                  )
                                }
                              >
                                <ExternalLink size={13} strokeWidth={1.6} aria-hidden="true" />
                                <span>회원 송신 화면 열기</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  <span
                    className="pf-group-pose__status-note"
                    data-testid={`group-pose-feed-status-${preset.stationId}`}
                  >
                    {assign.statusLabelKo}
                  </span>
                </div>
              );
            })}
          </div>

          {inlineSenderPreviewStation && (
            <div
              style={{
                marginTop: '8px',
                borderRadius: '14px',
                border: '1px solid rgba(30, 70, 54, 0.22)',
                overflow: 'hidden',
              }}
              data-testid="group-pose-inline-sender-preview"
            >
              <MemberGroupFeedSenderView
                initialStationId={inlineSenderPreviewStation}
                initialRoomCode={
                  assignments[inlineSenderPreviewStation]?.roomCode ?? 'ATELIER-1'
                }
                customMediaDevices={customMediaDevices}
                customPeerConnectionCtor={customPeerConnectionCtor}
                onExitSender={() => setInlineSenderPreviewStation(null)}
              />
            </div>
          )}
        </div>
      )}

      {observationPanelOpen && (
        <div
          className="pf-group-pose__obs-panel"
          data-testid="group-pose-observation-card"
        >
          <div className="pf-group-pose__mapper-head">
            <div>
              <strong className="pf-group-pose__mapper-title">
                그룹 레슨 마감 · 1번~{layoutCount}번 기구별 비의료 수업 정렬 관찰 노트
              </strong>
              <div className="pf-group-pose__status-note">
                전체 평균 균형 <strong>{activeObservationReport.overallAvgBalanceScore}점</strong> ·
                기구 간 편차 폭 <strong>{activeObservationReport.groupBalanceSpreadPt}점</strong> ·
                누적 관찰 <strong>{activeObservationReport.sampledFrames}프레임</strong>
                {activeObservationReport.sessionAnalytics
                  ? ` · ${activeObservationReport.sessionAnalytics.summaryLineKo}`
                  : ''}
                {activeObservationReport.topPriorityStationLabelKo
                  ? ` · 우선 티칭 기구: ${activeObservationReport.topPriorityStationLabelKo}`
                  : ''}
              </div>
            </div>

            <div className="pf-group-pose__btn-group">
              <button
                type="button"
                className="pf-group-pose__chip"
                data-testid="group-pose-copy-note-btn"
                onClick={() => {
                  void handleCopyObservationNote();
                }}
              >
                <Copy size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>관찰 노트 복사</span>
              </button>
              <button
                type="button"
                className="pf-group-pose__chip is-active"
                data-testid="group-pose-save-note-btn"
                onClick={handleSaveObservationNote}
              >
                <Check size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>수업 기록 저장</span>
              </button>
              <button
                type="button"
                className="pf-group-pose__chip"
                data-testid="group-pose-download-note-btn"
                onClick={handleDownloadObservationMarkdown}
              >
                <Download size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>마크다운 내보내기</span>
              </button>
            </div>
          </div>

          {observationNoticeKo && (
            <p
              className="pf-group-pose__status-note"
              role="status"
              data-testid="group-pose-observation-notice"
            >
              {observationNoticeKo}
            </p>
          )}

          <div className="pf-group-pose__obs-list">
            {activeObservationReport.stations.map((st) => (
              <div
                key={st.stationId}
                className={`pf-group-pose__obs-row ${st.isTopPriorityStation ? 'is-focus' : ''}`.trim()}
                data-testid={`group-pose-obs-row-${st.stationId}`}
              >
                <div className="pf-group-pose__mapper-row-top">
                  <strong>
                    {st.stationLabelKo} · {st.apparatusLabelKo} ({st.sourceLabelKo})
                  </strong>
                  <span>
                    평균 균형 <strong>{st.avgBalanceScore}점</strong> (최저 {st.minBalanceScore}점 ·
                    고관절 편차 {st.avgHipSymmetryDeltaDeg}°)
                  </span>
                </div>
                <div className="pf-group-pose__status-note">
                  우선 티칭 포인트: {st.priorityTeachingPointKo}
                </div>
              </div>
            ))}
          </div>

          <p className="pf-group-pose__status-note" style={{ margin: 0 }}>
            {activeObservationReport.nonMedicalNoticeKo}
          </p>
        </div>
      )}

      {evaluation && (
        <div className="pf-group-pose__summary-bar" data-testid="group-pose-summary-bar">
          <span>
            동시 평가 <strong>{evaluation.stations.length}명</strong> · 평균 정렬{' '}
            <strong>{evaluation.avgBalanceScore}점</strong> · 그룹 편차 폭{' '}
            <strong>{evaluation.groupSymmetrySpreadPt}점</strong> · 최대 고관절 대칭 편차{' '}
            <strong>{evaluation.maxHipSymmetryDeltaDeg.toFixed(1)}°</strong>
          </span>
          <span data-testid="group-pose-priority-target">
            {evaluation.focusStationId
              ? `우선 티칭 권장: ${
                  evaluation.stations.find((s) => s.stationId === evaluation.focusStationId)
                    ?.stationLabelKo ?? ''
                }`
              : '전 기구 좌우 균형 안정'}
          </span>
        </div>
      )}

      <div
        className={`pf-group-pose__grid is-layout-${layoutCount}`}
        data-testid="group-pose-grid"
      >
        {(evaluation?.stations ?? []).map((st) => {
          const assignMode = assignments[st.stationId]?.mode ?? 'simulation';
          const sourceBadgeKo = resolveSourceBadgeLabelKo(assignMode, st.sourceKind);
          const isLiveSource = sourceBadgeKo !== '시뮬레이션';
          return (
            <article
              key={st.stationId}
              className={`pf-group-pose__card ${st.isFocusStation ? 'is-priority' : ''}`.trim()}
              data-testid={`group-pose-card-${st.stationId}`}
              data-priority={st.isFocusStation ? 'true' : 'false'}
            >
              <div className="pf-group-pose__card-head">
                <div className="pf-group-pose__station-head-left">
                  <span className="pf-group-pose__station-name">
                    {st.stationLabelKo} · {st.apparatusLabelKo}
                  </span>
                  <span
                    className={`pf-group-pose__source-tag ${isLiveSource ? 'is-live' : ''}`.trim()}
                    data-testid={`group-pose-source-badge-${st.stationId}`}
                  >
                    {sourceBadgeKo}
                  </span>
                </div>
                <span
                  className={`pf-group-pose__priority-pill ${
                    st.isFocusStation ? 'is-alert' : 'is-stable'
                  }`}
                >
                  {st.isFocusStation ? '우선 큐잉 권장' : `균형 ${st.balanceScore}점`}
                </span>
              </div>

              <div className="pf-group-pose__canvas-wrap">
                <canvas
                  ref={(el) => {
                    canvasRefs.current[st.stationId] = el;
                  }}
                  width={320}
                  height={200}
                  className="pf-group-pose__canvas"
                  aria-label={`${st.stationLabelKo} 실시간 정렬 캔버스`}
                />
              </div>

              <div className="pf-group-pose__metrics">
                <div className="pf-group-pose__metric-box">
                  <span className="pf-group-pose__metric-label">어깨·골반 기울기</span>
                  <strong className="pf-group-pose__metric-val">
                    {formatSignedDeg(st.shoulderTiltDeg)} / {formatSignedDeg(st.pelvisTiltDeg)}
                  </strong>
                </div>
                <div className="pf-group-pose__metric-box">
                  <span className="pf-group-pose__metric-label">좌·우 고관절각</span>
                  <strong className="pf-group-pose__metric-val">
                    {Math.round(st.leftHipAngleDeg)}° / {Math.round(st.rightHipAngleDeg)}°
                  </strong>
                </div>
                <div className="pf-group-pose__metric-box">
                  <span className="pf-group-pose__metric-label">좌우 대칭 편차</span>
                  <strong
                    className="pf-group-pose__metric-val"
                    data-testid={`group-pose-sym-${st.stationId}`}
                  >
                    {st.hipSymmetryDeltaDeg.toFixed(1)}°
                  </strong>
                </div>
              </div>

              <p className="pf-group-pose__cue">{st.primaryCueKo}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
};
