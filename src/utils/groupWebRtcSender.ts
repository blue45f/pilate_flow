/**
 * Lightweight Mobile QR / Room-Code WebRTC Outbound Camera Track Sender Engine.
 *
 * Connects a member smartphone directly to `GroupPoseCoachView`'s `1번 기구` ~ `4번 기구` slots
 * using WebRTC peer-to-peer media tracks (`RTCPeerConnection.addTrack`), automatic same-origin
 * `BroadcastChannel` signaling (`pilates-group-webrtc-<roomCode>`), or 1-tap SDP offer/answer JSON.
 *
 * Privacy guarantee: non-identifying apparatus station IDs only; zero server video storage.
 */

import {
  DEFAULT_CROSS_NETWORK_ICE_SERVERS,
  WebRtcHttpSignalingRelay,
} from './webrtcSignalingClient';

export const GROUP_STATION_OPTIONS = [
  { stationId: 'station-1', labelKo: '1번 기구', defaultRoomCode: 'ATELIER-1' },
  { stationId: 'station-2', labelKo: '2번 기구', defaultRoomCode: 'ATELIER-2' },
  { stationId: 'station-3', labelKo: '3번 기구', defaultRoomCode: 'ATELIER-3' },
  { stationId: 'station-4', labelKo: '4번 기구', defaultRoomCode: 'ATELIER-4' },
] as const;

export type GroupStationId = 'station-1' | 'station-2' | 'station-3' | 'station-4';

export type CameraFacingPreference = 'environment' | 'user';

export type SenderConnectionPhase =
  | 'idle'
  | 'camera-ready'
  | 'signaling'
  | 'streaming'
  | 'error';

export interface GroupSenderLaunchParams {
  readonly stationId: GroupStationId;
  readonly roomCode: string;
}

const WEBRTC_CHANNEL_PREFIX = 'pilates-group-webrtc-';

function isHeadlessJsdom(): boolean {
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
}

export function normalizeGroupStationId(raw: string | null | undefined): GroupStationId {
  const cleaned = (raw ?? '').trim().toLowerCase();
  if (cleaned === 'station-2' || cleaned === '2') return 'station-2';
  if (cleaned === 'station-3' || cleaned === '3') return 'station-3';
  if (cleaned === 'station-4' || cleaned === '4') return 'station-4';
  return 'station-1';
}

export function sanitizeGroupRoomCode(
  raw: string | null | undefined,
  fallbackStationId: GroupStationId = 'station-1',
): string {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, 24);
  if (cleaned.length > 0) {
    return cleaned;
  }
  const match = GROUP_STATION_OPTIONS.find((item) => item.stationId === fallbackStationId);
  return match?.defaultRoomCode ?? 'ATELIER-1';
}

export function resolveGroupSenderLaunchFromSearch(
  search: string,
): GroupSenderLaunchParams | null {
  if (!search || typeof search !== 'string') {
    return null;
  }
  const params = new URLSearchParams(search);
  const mode = (params.get('mode') ?? '').trim().toLowerCase();
  const flag = (params.get('groupSender') ?? '').trim();
  if (mode !== 'group-sender' && flag !== '1' && flag !== 'true') {
    return null;
  }
  const stationId = normalizeGroupStationId(params.get('station'));
  const roomCode = sanitizeGroupRoomCode(params.get('room'), stationId);
  return { stationId, roomCode };
}

export function buildGroupSenderJoinUrl(params: {
  readonly origin?: string;
  readonly pathname?: string;
  readonly stationId: string;
  readonly roomCode: string;
}): string {
  const stationId = normalizeGroupStationId(params.stationId);
  const roomCode = sanitizeGroupRoomCode(params.roomCode, stationId);
  const rawOrigin =
    params.origin?.trim() ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://pilates-flow-atelier.web.app');

  let baseOrigin: string;
  let basePath = params.pathname?.trim() || '/';
  try {
    const parsed = new URL(rawOrigin);
    baseOrigin = parsed.origin;
    if (!params.pathname && parsed.pathname) {
      basePath = parsed.pathname;
    }
  } catch {
    baseOrigin = rawOrigin.replace(/\/+$/, '');
  }
  if (!basePath.startsWith('/')) {
    basePath = `/${basePath}`;
  }

  return `${baseOrigin}${basePath}?mode=group-sender&station=${encodeURIComponent(stationId)}&room=${encodeURIComponent(roomCode)}`;
}

function setVideoStreamSafe(videoEl: HTMLVideoElement, stream: MediaStream | null): void {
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

export class GroupWebRtcTrackSender {
  private readonly senderId = `sender-${Math.random().toString(36).slice(2, 10)}`;

  private stream: MediaStream | null = null;

  private previewVideoEl: HTMLVideoElement | null = null;

  private peerConnection: RTCPeerConnection | null = null;

  private channel: BroadcastChannel | null = null;

  private httpRelay: WebRtcHttpSignalingRelay | null = null;

  private phase: SenderConnectionPhase = 'idle';

  private readonly listeners = new Set<(phase: SenderConnectionPhase) => void>();

  public getPhase(): SenderConnectionPhase {
    return this.phase;
  }

  public getStream(): MediaStream | null {
    return this.stream;
  }

  public subscribePhase(listener: (phase: SenderConnectionPhase) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public async startCamera(options?: {
    readonly facingMode?: CameraFacingPreference;
    readonly deviceId?: string | null;
    readonly mediaDevices?: Pick<MediaDevices, 'getUserMedia'> | null;
  }): Promise<{
    readonly ok: boolean;
    readonly stream: MediaStream | null;
    readonly videoEl: HTMLVideoElement | null;
    readonly errorKo?: string;
  }> {
    const targetMediaDevices =
      options?.mediaDevices !== undefined
        ? options.mediaDevices
        : typeof navigator !== 'undefined' && navigator.mediaDevices
          ? navigator.mediaDevices
          : null;

    if (!targetMediaDevices || typeof targetMediaDevices.getUserMedia !== 'function') {
      this.setPhase('error');
      return {
        ok: false,
        stream: null,
        videoEl: null,
        errorKo: '이 기기에서 카메라 장치에 연결할 수 없습니다.',
      };
    }

    try {
      this.stopCameraStreamOnly();
      const trimmedDevice = (options?.deviceId ?? '').trim();
      const facing = options?.facingMode ?? 'environment';

      const constraints: MediaStreamConstraints = {
        video: trimmedDevice
          ? {
              deviceId: { exact: trimmedDevice },
              width: { ideal: 640 },
              height: { ideal: 400 },
            }
          : {
              facingMode: { ideal: facing },
              width: { ideal: 640 },
              height: { ideal: 400 },
            },
        audio: false,
      };

      const nextStream = await targetMediaDevices.getUserMedia(constraints);
      this.stream = nextStream;

      if (!this.previewVideoEl && typeof document !== 'undefined') {
        const vid = document.createElement('video');
        vid.playsInline = true;
        vid.muted = true;
        vid.autoplay = true;
        this.previewVideoEl = vid;
      }
      if (this.previewVideoEl) {
        setVideoStreamSafe(this.previewVideoEl, nextStream);
        if (!isHeadlessJsdom() && typeof this.previewVideoEl.play === 'function') {
          await this.previewVideoEl.play().catch(() => undefined);
        }
      }

      this.setPhase('camera-ready');
      return {
        ok: true,
        stream: nextStream,
        videoEl: this.previewVideoEl,
      };
    } catch {
      this.setPhase('error');
      return {
        ok: false,
        stream: null,
        videoEl: null,
        errorKo: '카메라 권한이 거부되었거나 선택한 렌즈를 열 수 없습니다.',
      };
    }
  }

  public async connectToRoom(options: {
    readonly stationId: GroupStationId;
    readonly roomCode: string;
    readonly PeerConnectionCtor?: typeof RTCPeerConnection;
    readonly customSignalingFetch?: typeof fetch | null;
    readonly signalingPollIntervalMs?: number;
  }): Promise<{
    readonly ok: boolean;
    readonly offerPayloadJson: string | null;
    readonly errorKo?: string;
  }> {
    this.closePeerAndChannelOnly();

    const ResolvedPeerCtor =
      options.PeerConnectionCtor ??
      (typeof globalThis !== 'undefined' ? globalThis.RTCPeerConnection : undefined);

    if (typeof ResolvedPeerCtor !== 'function') {
      this.setPhase('error');
      return {
        ok: false,
        offerPayloadJson: null,
        errorKo: '현재 브라우저 환경에서 WebRTC 송출을 지원하지 않습니다.',
      };
    }

    const cleanRoom = sanitizeGroupRoomCode(options.roomCode, options.stationId);

    try {
      const pc = new ResolvedPeerCtor({
        iceServers: isHeadlessJsdom() ? [] : DEFAULT_CROSS_NETWORK_ICE_SERVERS,
      });
      this.peerConnection = pc;
      this.attachActiveTracksToPeer(pc);

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          this.setPhase('streaming');
        } else if (pc.connectionState === 'failed') {
          this.setPhase('error');
        }
      };
      pc.onicecandidate = (ev: RTCPeerConnectionIceEvent) => {
        if (!ev.candidate || !this.httpRelay) return;
        void this.httpRelay.publish({
          type: 'ice-candidate',
          candidateJson: JSON.stringify(ev.candidate),
        });
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const localDesc = pc.localDescription ?? offer;

      const offerPayloadJson = JSON.stringify({
        type: 'offer' as const,
        sdp: localDesc.sdp ?? '',
        stationId: options.stationId,
        roomCode: cleanRoom,
        senderId: this.senderId,
      });

      this.setPhase('signaling');
      this.openHttpSignalingRelay(
        options.stationId,
        cleanRoom,
        localDesc.sdp ?? '',
        ResolvedPeerCtor,
        options.customSignalingFetch,
        options.signalingPollIntervalMs,
      );
      this.openRoomBroadcastChannel(
        options.stationId,
        cleanRoom,
        offerPayloadJson,
        ResolvedPeerCtor,
      );

      return {
        ok: true,
        offerPayloadJson,
      };
    } catch {
      this.setPhase('error');
      return {
        ok: false,
        offerPayloadJson: null,
        errorKo: '기구 슬롯 송출 세션을 시작하는 중 연결 오류가 발생했습니다.',
      };
    }
  }

  public async acceptInstructorOfferAndCreateAnswer(
    offerPayloadJson: string,
    options: {
      readonly stationId: GroupStationId;
      readonly roomCode: string;
      readonly PeerConnectionCtor?: typeof RTCPeerConnection;
    },
  ): Promise<{
    readonly ok: boolean;
    readonly answerPayloadJson: string | null;
    readonly errorKo?: string;
  }> {
    let parsedSdp: string;
    try {
      const parsed = JSON.parse(offerPayloadJson.trim()) as Record<string, unknown>;
      if (parsed.type !== 'offer' || typeof parsed.sdp !== 'string') {
        throw new Error('invalid offer');
      }
      parsedSdp = parsed.sdp;
    } catch {
      this.setPhase('error');
      return {
        ok: false,
        answerPayloadJson: null,
        errorKo: '유효한 강사 초대 SDP JSON 코드를 입력해 주세요.',
      };
    }

    const ResolvedPeerCtor =
      options.PeerConnectionCtor ??
      (typeof globalThis !== 'undefined' ? globalThis.RTCPeerConnection : undefined);

    if (typeof ResolvedPeerCtor !== 'function') {
      this.setPhase('error');
      return {
        ok: false,
        answerPayloadJson: null,
        errorKo: '현재 브라우저에서 WebRTC 응답을 생성할 수 없습니다.',
      };
    }

    const cleanRoom = sanitizeGroupRoomCode(options.roomCode, options.stationId);

    try {
      if (this.peerConnection) {
        try {
          this.peerConnection.close();
        } catch {
          // ignore
        }
      }

      const pc = new ResolvedPeerCtor({ iceServers: [] });
      this.peerConnection = pc;
      this.attachActiveTracksToPeer(pc);

      await pc.setRemoteDescription({ type: 'offer', sdp: parsedSdp });
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      const localAnswer = pc.localDescription ?? answer;

      const answerPayloadJson = JSON.stringify({
        type: 'answer' as const,
        sdp: localAnswer.sdp ?? '',
        stationId: options.stationId,
        roomCode: cleanRoom,
        senderId: this.senderId,
      });

      if (typeof BroadcastChannel !== 'undefined') {
        try {
          const ch = new BroadcastChannel(`${WEBRTC_CHANNEL_PREFIX}${cleanRoom}`);
          ch.postMessage(answerPayloadJson);
          ch.close();
        } catch {
          // ignore
        }
      }

      this.setPhase('streaming');
      return {
        ok: true,
        answerPayloadJson,
      };
    } catch {
      this.setPhase('error');
      return {
        ok: false,
        answerPayloadJson: null,
        errorKo: '강사 초대 코드를 수락하는 중 WebRTC 오류가 발생했습니다.',
      };
    }
  }

  public async applyInstructorAnswer(
    answerPayloadJson: string,
  ): Promise<{ readonly ok: boolean; readonly errorKo?: string }> {
    if (!this.peerConnection) {
      this.setPhase('error');
      return { ok: false, errorKo: '먼저 송출 세션을 시작한 뒤 응답 코드를 적용해 주세요.' };
    }
    try {
      const parsed = JSON.parse(answerPayloadJson.trim()) as Record<string, unknown>;
      if (parsed.type !== 'answer' || typeof parsed.sdp !== 'string') {
        throw new Error('invalid answer');
      }
      await this.peerConnection.setRemoteDescription({
        type: 'answer',
        sdp: parsed.sdp,
      });
      this.setPhase('streaming');
      return { ok: true };
    } catch {
      this.setPhase('error');
      return { ok: false, errorKo: '유효한 SDP 응답 JSON이 아닙니다.' };
    }
  }

  public dispose(): void {
    this.closePeerAndChannelOnly();
    this.stopCameraStreamOnly();
    if (this.previewVideoEl) {
      if (!isHeadlessJsdom() && typeof this.previewVideoEl.pause === 'function') {
        try {
          this.previewVideoEl.pause();
        } catch {
          // ignore
        }
      }
      setVideoStreamSafe(this.previewVideoEl, null);
      this.previewVideoEl = null;
    }
    this.setPhase('idle');
  }

  private setPhase(next: SenderConnectionPhase): void {
    this.phase = next;
    for (const listener of this.listeners) {
      listener(next);
    }
  }

  private attachActiveTracksToPeer(pc: RTCPeerConnection): void {
    if (this.stream && typeof this.stream.getTracks === 'function' && typeof pc.addTrack === 'function') {
      const tracks = this.stream.getTracks();
      if (tracks.length > 0) {
        for (const track of tracks) {
          pc.addTrack(track, this.stream);
        }
        return;
      }
    }
    if (typeof pc.addTransceiver === 'function') {
      pc.addTransceiver('video', { direction: 'sendonly' });
    }
  }

  private openRoomBroadcastChannel(
    stationId: GroupStationId,
    roomCode: string,
    offerPayloadJson: string,
    PeerConnectionCtor: typeof RTCPeerConnection,
  ): void {
    if (typeof BroadcastChannel === 'undefined') {
      return;
    }
    try {
      const ch = new BroadcastChannel(`${WEBRTC_CHANNEL_PREFIX}${roomCode}`);
      this.channel = ch;

      ch.onmessage = (event: MessageEvent<unknown>) => {
        const raw =
          typeof event.data === 'string'
            ? event.data
            : event.data && typeof event.data === 'object'
              ? JSON.stringify(event.data)
              : '';
        if (!raw) return;
        try {
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          if (parsed.senderId === this.senderId) return;

          if (parsed.type === 'answer' && typeof parsed.sdp === 'string') {
            void this.applyInstructorAnswer(raw);
          } else if (parsed.type === 'offer' && typeof parsed.sdp === 'string') {
            void this.acceptInstructorOfferAndCreateAnswer(raw, {
              stationId,
              roomCode,
              PeerConnectionCtor,
            });
          }
        } catch {
          // ignore malformed messages
        }
      };

      ch.postMessage(
        JSON.stringify({
          type: 'sender-ready',
          stationId,
          roomCode,
          senderId: this.senderId,
        }),
      );
      ch.postMessage(offerPayloadJson);
    } catch {
      // Ignore BroadcastChannel unavailability
    }
  }

  public async pollSignalingRelayOnce(): Promise<number> {
    if (!this.httpRelay) return 0;
    return this.httpRelay.pollOnce();
  }

  private openHttpSignalingRelay(
    stationId: GroupStationId,
    roomCode: string,
    offerSdp: string,
    PeerConnectionCtor: typeof RTCPeerConnection,
    customSignalingFetch?: typeof fetch | null,
    signalingPollIntervalMs?: number,
  ): void {
    const relay = new WebRtcHttpSignalingRelay({
      roomCode,
      stationId,
      peerId: this.senderId,
      customFetch: customSignalingFetch,
      pollIntervalMs: signalingPollIntervalMs,
      onEnvelope: (env, rawJson) => {
        if (env.type === 'answer' && env.sdp) {
          void this.applyInstructorAnswer(rawJson);
        } else if (env.type === 'offer' && env.sdp) {
          void this.acceptInstructorOfferAndCreateAnswer(rawJson, {
            stationId,
            roomCode,
            PeerConnectionCtor,
          }).then((res) => {
            if (res.ok && res.answerPayloadJson) {
              try {
                const ansObj = JSON.parse(res.answerPayloadJson) as { sdp?: string };
                void relay.publish({ type: 'answer', sdp: ansObj.sdp ?? '' });
              } catch {
                // ignore
              }
            }
          });
        } else if (
          env.type === 'ice-candidate' &&
          env.candidateJson &&
          this.peerConnection &&
          typeof this.peerConnection.addIceCandidate === 'function'
        ) {
          try {
            const cand = JSON.parse(env.candidateJson) as RTCIceCandidateInit;
            void this.peerConnection.addIceCandidate(cand).catch(() => undefined);
          } catch {
            // ignore malformed ICE candidate
          }
        }
      },
    });
    if (!relay.isActive()) {
      return;
    }
    this.httpRelay = relay;
    void relay.publish({ type: 'sender-ready' });
    if (offerSdp) {
      void relay.publish({ type: 'offer', sdp: offerSdp });
    }
    relay.startPolling();
  }

  private closePeerAndChannelOnly(): void {
    if (this.httpRelay) {
      this.httpRelay.dispose();
      this.httpRelay = null;
    }
    if (this.channel) {
      try {
        this.channel.onmessage = null;
        this.channel.close();
      } catch {
        // ignore
      }
      this.channel = null;
    }
    if (this.peerConnection) {
      try {
        this.peerConnection.onconnectionstatechange = null;
        this.peerConnection.close();
      } catch {
        // ignore
      }
      this.peerConnection = null;
    }
  }

  private stopCameraStreamOnly(): void {
    if (!this.stream) return;
    if (typeof this.stream.getTracks === 'function') {
      for (const track of this.stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
    }
    this.stream = null;
  }
}
