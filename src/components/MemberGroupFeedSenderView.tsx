import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Copy,
  Eye,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Square,
  Wifi,
} from 'lucide-react';
import { encodeQrSvgCached } from '../utils/qrMatrixEncoder';
import {
  GROUP_STATION_OPTIONS,
  GroupWebRtcTrackSender,
  buildGroupSenderJoinUrl,
  sanitizeGroupRoomCode,
  type CameraFacingPreference,
  type GroupStationId,
  type SenderConnectionPhase,
} from '../utils/groupWebRtcSender';
import {
  enumerateLocalVideoDevices,
  type VideoInputDeviceOption,
} from '../utils/groupFeedSourceManager';
import { copyTextToClipboardSafe } from '../utils/groupSessionSummaryNote';

export interface MemberGroupFeedSenderViewProps {
  readonly initialStationId?: GroupStationId;
  readonly initialRoomCode?: string;
  readonly customMediaDevices?: Pick<MediaDevices, 'enumerateDevices' | 'getUserMedia'> | null;
  readonly customPeerConnectionCtor?: typeof RTCPeerConnection;
  readonly onExitSender?: () => void;
}

const SENDER_STYLES = `
.pf-member-sender {
  min-height: 100%;
  background: #F8F6F0;
  color: #1F1B16;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-width: 640px;
  margin: 0 auto;
  font-variant-numeric: tabular-nums;
  word-break: keep-all;
}
.pf-member-sender__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.pf-member-sender__title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #1E4636;
}
.pf-member-sender__sub {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 400;
  color: #4E473E;
  line-height: 1.45;
}
.pf-member-sender__badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(30, 70, 54, 0.22);
  background: #EEF3ED;
  color: #1E4636;
  font-size: 0.8125rem;
  font-weight: 500;
}
.pf-member-sender__badge.is-live {
  background: #1E4636;
  border-color: #1E4636;
  color: #FFFFFF;
}
.pf-member-sender__badge.is-error {
  background: #F7ECE7;
  border-color: rgba(156, 74, 50, 0.28);
  color: #9C4A32;
}
.pf-member-sender__card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border-radius: 16px;
  background: #FFFFFF;
  border: 1px solid rgba(31, 27, 22, 0.12);
}
.pf-member-sender__stations {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.pf-member-sender__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  padding: 8px 14px;
  border-radius: 12px;
  border: 1px solid rgba(31, 27, 22, 0.16);
  background: #FFFFFF;
  color: #1F1B16;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}
.pf-member-sender__btn.is-active,
.pf-member-sender__btn--primary {
  background: #1E4636;
  border-color: #1E4636;
  color: #FFFFFF;
}
.pf-member-sender__btn--stop {
  background: #9C4A32;
  border-color: #9C4A32;
  color: #FFFFFF;
}
.pf-member-sender__input,
.pf-member-sender__select {
  min-height: 44px;
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid rgba(31, 27, 22, 0.18);
  background: #FFFFFF;
  color: #1F1B16;
  font-size: 0.875rem;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}
.pf-member-sender__preview-box {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 12px;
  overflow: hidden;
  background: #17231D;
  border: 1px solid rgba(30, 70, 54, 0.18);
}
.pf-member-sender__video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.pf-member-sender__video.is-silhouette {
  opacity: 0.24;
}
.pf-member-sender__preview-label {
  position: absolute;
  left: 10px;
  bottom: 10px;
  padding: 4px 10px;
  border-radius: 8px;
  background: rgba(248, 246, 240, 0.92);
  color: #1E4636;
  font-size: 0.8125rem;
  font-weight: 500;
}
.pf-member-sender__row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.pf-member-sender__qr-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px;
  border-radius: 12px;
  background: #F8F6F0;
}
`;

function formatPhaseBadgeKo(phase: SenderConnectionPhase): string {
  switch (phase) {
    case 'camera-ready':
      return '카메라 준비됨';
    case 'signaling':
      return '룸 교신 중';
    case 'streaming':
      return '실시간 송출 중';
    case 'error':
      return '연결 확인 필요';
    default:
      return '연결 대기';
  }
}

function setPreviewVideoSrcSafe(videoEl: HTMLVideoElement, stream: MediaStream | null): void {
  try {
    videoEl.srcObject = stream;
  } catch {
    Object.defineProperty(videoEl, 'srcObject', {
      configurable: true,
      writable: true,
      value: stream,
    });
  }
}

export function MemberGroupFeedSenderView({
  initialStationId = 'station-1',
  initialRoomCode,
  customMediaDevices,
  customPeerConnectionCtor,
  onExitSender,
}: MemberGroupFeedSenderViewProps): React.ReactElement {
  const defaultRoomForInitial =
    GROUP_STATION_OPTIONS.find((item) => item.stationId === initialStationId)?.defaultRoomCode ??
    'ATELIER-1';

  const [stationId, setStationId] = useState<GroupStationId>(initialStationId);
  const [roomCode, setRoomCode] = useState<string>(() =>
    sanitizeGroupRoomCode(initialRoomCode ?? defaultRoomForInitial, initialStationId),
  );
  const [roomCustomized, setRoomCustomized] = useState<boolean>(
    Boolean(initialRoomCode && initialRoomCode !== defaultRoomForInitial),
  );
  const [facingMode, setFacingMode] = useState<CameraFacingPreference>('environment');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [videoDevices, setVideoDevices] = useState<readonly VideoInputDeviceOption[]>([]);
  const [privacyDimmed, setPrivacyDimmed] = useState<boolean>(true);
  const [phase, setPhase] = useState<SenderConnectionPhase>('idle');
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);
  const [statusMessageKo, setStatusMessageKo] = useState<string | null>(null);
  const [offerInputJson, setOfferInputJson] = useState<string>('');
  const [answerOutputJson, setAnswerOutputJson] = useState<string>('');
  const [isBusy, setIsBusy] = useState<boolean>(false);

  const [sender] = useState<GroupWebRtcTrackSender>(() => new GroupWebRtcTrackSender());
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const unsub = sender.subscribePhase((nextPhase) => {
      setPhase(nextPhase);
    });
    return () => {
      unsub();
      sender.dispose();
    };
  }, [sender]);

  useEffect(() => {
    let active = true;
    void enumerateLocalVideoDevices(customMediaDevices).then((list) => {
      if (!active) return;
      setVideoDevices(list);
    });
    return () => {
      active = false;
    };
  }, [customMediaDevices]);

  useEffect(() => {
    const el = previewVideoRef.current;
    if (!el) return;
    setPreviewVideoSrcSafe(el, activeStream);
    if (
      activeStream &&
      typeof navigator !== 'undefined' &&
      !/jsdom/i.test(navigator.userAgent) &&
      typeof el.play === 'function'
    ) {
      void el.play().catch(() => undefined);
    }
  }, [activeStream]);

  const joinUrl = useMemo(
    () =>
      buildGroupSenderJoinUrl({
        stationId,
        roomCode,
      }),
    [roomCode, stationId],
  );

  const qrSvgData = useMemo(() => encodeQrSvgCached(joinUrl, 3), [joinUrl]);

  const activeStationLabelKo =
    GROUP_STATION_OPTIONS.find((opt) => opt.stationId === stationId)?.labelKo ?? '1번 기구';

  const handleSelectStation = (nextStation: GroupStationId) => {
    setStationId(nextStation);
    if (!roomCustomized) {
      const matching = GROUP_STATION_OPTIONS.find((opt) => opt.stationId === nextStation);
      if (matching) {
        setRoomCode(matching.defaultRoomCode);
      }
    }
  };

  const handleStartStreaming = async () => {
    setIsBusy(true);
    setStatusMessageKo(null);
    try {
      const camRes = await sender.startCamera({
        facingMode,
        deviceId: selectedDeviceId || null,
        mediaDevices: customMediaDevices,
      });
      if (!camRes.ok) {
        setStatusMessageKo(camRes.errorKo ?? '카메라를 시작할 수 없습니다.');
        return;
      }
      setActiveStream(camRes.stream);

      const rtcRes = await sender.connectToRoom({
        stationId,
        roomCode,
        PeerConnectionCtor: customPeerConnectionCtor,
      });
      if (!rtcRes.ok) {
        setStatusMessageKo(rtcRes.errorKo ?? '룸 연결을 시작하지 못했습니다.');
        return;
      }
      setStatusMessageKo(
        `${activeStationLabelKo} (${roomCode}) 슬롯으로 비디오 트랙 송출을 시작했습니다.`,
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleStopStreaming = () => {
    sender.dispose();
    setActiveStream(null);
    setAnswerOutputJson('');
    setStatusMessageKo('카메라와 WebRTC 송출 연결을 안전하게 종료했습니다.');
  };

  const handleAcceptManualOffer = async () => {
    setIsBusy(true);
    setStatusMessageKo(null);
    try {
      if (!sender.getStream()) {
        const camRes = await sender.startCamera({
          facingMode,
          deviceId: selectedDeviceId || null,
          mediaDevices: customMediaDevices,
        });
        if (camRes.ok) {
          setActiveStream(camRes.stream);
        }
      }
      const res = await sender.acceptInstructorOfferAndCreateAnswer(offerInputJson, {
        stationId,
        roomCode,
        PeerConnectionCtor: customPeerConnectionCtor,
      });
      if (!res.ok || !res.answerPayloadJson) {
        setStatusMessageKo(res.errorKo ?? '초대 코드를 확인해 주세요.');
        return;
      }
      setAnswerOutputJson(res.answerPayloadJson);
      setStatusMessageKo(
        '강사 초대를 수락하고 응답 코드를 생성했습니다. 동일 스튜디오 네트워크는 자동 연결되며, 외부 망은 응답 코드를 복사해 전달하세요.',
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleCopyAnswer = async () => {
    if (!answerOutputJson) return;
    await copyTextToClipboardSafe(answerOutputJson);
    setStatusMessageKo('응답 SDP JSON 코드를 클립보드에 복사했습니다.');
  };

  return (
    <main
      className="pf-member-sender"
      data-testid="member-group-feed-sender-view"
      aria-label="회원 스마트폰 그룹 기구 슬롯 WebRTC 카메라 송출 화면"
    >
      <style>{SENDER_STYLES}</style>

      <header className="pf-member-sender__header">
        <div>
          <h1 className="pf-member-sender__title">
            Pilates Flow · 그룹 기구 카메라 송출
          </h1>
          <p className="pf-member-sender__sub">
            <ShieldCheck
              size={13}
              strokeWidth={1.6}
              aria-hidden="true"
              style={{ verticalAlign: 'middle', marginRight: '4px' }}
            />
            비식별 기구 번호로만 연결 · 외부 서버 영상 저장 없음
          </p>
        </div>

        <div className="pf-member-sender__row">
          <span
            data-testid="group-sender-phase-badge"
            className={`pf-member-sender__badge ${
              phase === 'streaming' ? 'is-live' : phase === 'error' ? 'is-error' : ''
            }`.trim()}
          >
            <Wifi size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>{formatPhaseBadgeKo(phase)}</span>
          </span>

          {onExitSender && (
            <button
              type="button"
              className="pf-member-sender__btn"
              data-testid="group-sender-exit-btn"
              onClick={onExitSender}
            >
              <ArrowLeft size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>스튜디오 화면으로 돌아가기</span>
            </button>
          )}
        </div>
      </header>

      <section className="pf-member-sender__card" aria-label="기구 슬롯 및 룸 코드 선택">
        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1E4636' }}>
          1. 내 기구 자리 번호와 룸 코드 확인
        </div>
        <div className="pf-member-sender__stations" role="group" aria-label="기구 슬롯 번호">
          {GROUP_STATION_OPTIONS.map((opt) => (
            <button
              key={opt.stationId}
              type="button"
              data-testid={`group-sender-station-${opt.stationId}`}
              className={`pf-member-sender__btn ${
                stationId === opt.stationId ? 'is-active' : ''
              }`.trim()}
              aria-pressed={stationId === opt.stationId}
              onClick={() => handleSelectStation(opt.stationId)}
            >
              <span>{opt.labelKo}</span>
            </button>
          ))}
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8125rem' }}>
          <span>그룹 룸 코드</span>
          <input
            type="text"
            data-testid="group-sender-room-input"
            className="pf-member-sender__input"
            value={roomCode}
            onChange={(event) => {
              setRoomCustomized(true);
              setRoomCode(sanitizeGroupRoomCode(event.target.value, stationId));
            }}
          />
        </label>
      </section>

      <section className="pf-member-sender__card" aria-label="카메라 미리보기 및 송출 제어">
        <div className="pf-member-sender__preview-box">
          <video
            ref={previewVideoRef}
            data-testid="group-sender-preview-video"
            className={`pf-member-sender__video ${privacyDimmed ? 'is-silhouette' : ''}`.trim()}
            playsInline
            muted
          />
          <span className="pf-member-sender__preview-label">
            {activeStationLabelKo} · {roomCode} ·{' '}
            {privacyDimmed ? '실루엣 프라이버시 보호' : '미러 원본 미리보기'}
          </span>
        </div>

        <div className="pf-member-sender__row">
          <button
            type="button"
            className="pf-member-sender__btn"
            data-testid="group-sender-facing-toggle"
            onClick={() =>
              setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
            }
          >
            <RefreshCw size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>
              {facingMode === 'environment' ? '후면 광각 카메라' : '전면 셀프 카메라'}
            </span>
          </button>

          <button
            type="button"
            className={`pf-member-sender__btn ${privacyDimmed ? 'is-active' : ''}`.trim()}
            data-testid="group-sender-privacy-toggle"
            aria-pressed={privacyDimmed}
            onClick={() => setPrivacyDimmed((v) => !v)}
          >
            <Eye size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>실루엣 보호 화면</span>
          </button>

          {videoDevices.length > 0 && (
            <select
              aria-label="송출 카메라 렌즈 선택"
              data-testid="group-sender-device-select"
              className="pf-member-sender__select"
              value={selectedDeviceId}
              onChange={(event) => setSelectedDeviceId(event.target.value)}
            >
              <option value="">자동 렌즈 선택</option>
              {videoDevices.map((dev) => (
                <option key={dev.deviceId} value={dev.deviceId}>
                  {dev.labelKo}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="pf-member-sender__row">
          <button
            type="button"
            className="pf-member-sender__btn pf-member-sender__btn--primary"
            data-testid="group-sender-start-btn"
            disabled={isBusy}
            onClick={() => {
              void handleStartStreaming();
            }}
            style={{ flex: '1 1 220px' }}
          >
            <Camera size={16} strokeWidth={1.6} aria-hidden="true" />
            <span>카메라 켜고 기구 슬롯 송출 시작</span>
          </button>

          {activeStream && (
            <button
              type="button"
              className="pf-member-sender__btn pf-member-sender__btn--stop"
              data-testid="group-sender-stop-btn"
              onClick={handleStopStreaming}
            >
              <Square size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>송출 중지</span>
            </button>
          )}
        </div>

        {statusMessageKo && (
          <p className="pf-member-sender__sub" role="status" data-testid="group-sender-status-note">
            <Check
              size={13}
              strokeWidth={1.7}
              aria-hidden="true"
              style={{ verticalAlign: 'middle', marginRight: '4px', color: '#1E4636' }}
            />
            {statusMessageKo}
          </p>
        )}
      </section>

      <details
        className="pf-member-sender__card"
        data-testid="group-sender-manual-sdp-drawer"
      >
        <summary
          style={{
            fontSize: '0.875rem',
            fontWeight: 600,
            color: '#1E4636',
            cursor: 'pointer',
          }}
        >
          <QrCode
            size={15}
            strokeWidth={1.6}
            aria-hidden="true"
            style={{ verticalAlign: 'middle', marginRight: '6px' }}
          />
          원격 망 수동 초대 코드 수락 · QR 입장 주소 확인
        </summary>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
          <div className="pf-member-sender__qr-wrap">
            <svg
              width="96"
              height="96"
              viewBox={`0 0 ${qrSvgData.viewBoxSize} ${qrSvgData.viewBoxSize}`}
              data-testid="group-sender-join-qr-svg"
              aria-label={`${activeStationLabelKo} QR 입장 코드`}
              style={{ background: '#FFFFFF', borderRadius: '8px', flexShrink: 0 }}
            >
              <rect
                x="0"
                y="0"
                width={qrSvgData.viewBoxSize}
                height={qrSvgData.viewBoxSize}
                fill="#FFFFFF"
              />
              <path d={qrSvgData.pathD} fill="#1F1B16" />
            </svg>
            <div style={{ flex: '1 1 180px', fontSize: '0.8125rem', color: '#4E473E' }}>
              <div style={{ fontWeight: 600, color: '#1F1B16' }}>
                {activeStationLabelKo} 직접 입장 주소
              </div>
              <div style={{ wordBreak: 'break-all', marginTop: '4px' }}>{joinUrl}</div>
            </div>
          </div>

          <input
            type="text"
            aria-label="강사 초대 SDP JSON 입력"
            data-testid="group-sender-offer-input"
            className="pf-member-sender__input"
            placeholder="강사 화면의 원격 초대 SDP JSON 붙여넣기"
            value={offerInputJson}
            onChange={(event) => setOfferInputJson(event.target.value)}
          />

          <button
            type="button"
            className="pf-member-sender__btn"
            data-testid="group-sender-accept-offer-btn"
            disabled={isBusy || offerInputJson.trim().length === 0}
            onClick={() => {
              void handleAcceptManualOffer();
            }}
          >
            <span>강사 초대 수락 · 응답 생성</span>
          </button>

          {answerOutputJson && (
            <div className="pf-member-sender__row">
              <input
                type="text"
                readOnly
                aria-label="생성된 응답 SDP JSON"
                data-testid="group-sender-answer-output"
                className="pf-member-sender__input"
                value={answerOutputJson}
                style={{ flex: '1 1 200px' }}
              />
              <button
                type="button"
                className="pf-member-sender__btn"
                data-testid="group-sender-copy-answer-btn"
                onClick={() => {
                  void handleCopyAnswer();
                }}
              >
                <Copy size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>응답 복사</span>
              </button>
            </div>
          )}
        </div>
      </details>
    </main>
  );
}
