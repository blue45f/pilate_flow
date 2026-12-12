/**
 * Multi-Camera (`enumerateDevices`) & WebRTC Remote Feed Per-Station Slot Registry.
 *
 * Maps `station-1`..`station-4` (`1번 기구` ~ `4번 기구`) individually to:
 * - `'simulation'`: zero-permission synthetic rehearsal pose stream
 * - `'local-camera'`: specific USB/continuity/built-in camera via `deviceId` (`enumerateDevices`)
 * - `'webrtc-remote'`: peer-to-peer WebRTC video receiver (`RTCPeerConnection` + optional
 *   same-origin `BroadcastChannel` auto-signaling or JSON SDP offer/answer handshake)
 *
 * Privacy guarantee: all video frames stay strictly in local memory / peer media tracks;
 * zero frames are uploaded to external storage servers.
 */

import {
  DEFAULT_CROSS_NETWORK_ICE_SERVERS,
  WebRtcHttpSignalingRelay,
} from './webrtcSignalingClient';

export type StationFeedMode = 'simulation' | 'local-camera' | 'webrtc-remote';

export interface VideoInputDeviceOption {
  readonly deviceId: string;
  readonly labelKo: string;
  readonly groupId: string;
}

export type WebRtcFeedConnectionState = 'idle' | 'waiting-answer' | 'connected' | 'error';

export interface StationFeedAssignment {
  readonly stationId: string;
  readonly mode: StationFeedMode;
  readonly deviceId: string | null;
  readonly roomCode: string;
  readonly rtcState: WebRtcFeedConnectionState;
  readonly statusLabelKo: string;
}

export interface LocalCameraAssignmentResult {
  readonly ok: boolean;
  readonly videoEl: HTMLVideoElement | null;
  readonly errorKo?: string;
}

export interface WebRtcSignalApplyResult {
  readonly ok: boolean;
  readonly rtcState: WebRtcFeedConnectionState;
  readonly answerPayloadJson: string | null;
  readonly errorKo?: string;
}

interface ParsedSdpSignalPayload {
  readonly type: 'offer' | 'answer';
  readonly sdp: string;
  readonly stationId?: string;
  readonly roomCode?: string;
  readonly senderId?: string;
}

const WEBRTC_CHANNEL_PREFIX = 'pilates-group-webrtc-';

export function createDefaultStationFeedAssignments(
  stationIds: readonly string[] = ['station-1', 'station-2', 'station-3', 'station-4'],
): Record<string, StationFeedAssignment> {
  const assignments: Record<string, StationFeedAssignment> = {};
  stationIds.forEach((stationId, index) => {
    assignments[stationId] = {
      stationId,
      mode: 'simulation',
      deviceId: null,
      roomCode: `ATELIER-${index + 1}`,
      rtcState: 'idle',
      statusLabelKo: '리허설 시뮬레이션 활성',
    };
  });
  return assignments;
}

export async function enumerateLocalVideoDevices(
  mediaDevices?: Pick<MediaDevices, 'enumerateDevices'> | null,
): Promise<VideoInputDeviceOption[]> {
  const targetMediaDevices =
    mediaDevices !== undefined
      ? mediaDevices
      : typeof navigator !== 'undefined' && navigator.mediaDevices
        ? navigator.mediaDevices
        : null;

  if (!targetMediaDevices || typeof targetMediaDevices.enumerateDevices !== 'function') {
    return [];
  }

  try {
    const rawDevices = await targetMediaDevices.enumerateDevices();
    if (!Array.isArray(rawDevices)) {
      return [];
    }

    const videoInputs = rawDevices.filter(
      (device): device is MediaDeviceInfo => Boolean(device && device.kind === 'videoinput'),
    );

    return videoInputs.map((device, index) => {
      const rawLabel = typeof device.label === 'string' ? device.label.trim() : '';
      const rawId = typeof device.deviceId === 'string' && device.deviceId.trim().length > 0
        ? device.deviceId.trim()
        : `camera-${index + 1}`;
      return {
        deviceId: rawId,
        labelKo: rawLabel.length > 0 ? rawLabel : `카메라 장치 ${index + 1}`,
        groupId: typeof device.groupId === 'string' ? device.groupId : '',
      };
    });
  } catch {
    return [];
  }
}

function isMediaStreamLive(stream: MediaStream): boolean {
  const streamRecord = stream as unknown as Record<string, unknown>;
  if (typeof streamRecord.active === 'boolean' && !streamRecord.active) {
    return false;
  }
  if (typeof stream.getTracks !== 'function') {
    return true;
  }
  const tracks = stream.getTracks();
  if (!Array.isArray(tracks) || tracks.length === 0) {
    return true;
  }
  return tracks.some((track) => track.readyState !== 'ended');
}

function setVideoElementStreamSafe(videoEl: HTMLVideoElement, stream: MediaStream | null): void {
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

function isHeadlessJsdom(): boolean {
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
}

async function playVideoElementSafe(videoEl: HTMLVideoElement): Promise<void> {
  if (isHeadlessJsdom() || typeof videoEl.play !== 'function') {
    return;
  }
  try {
    const maybePromise = videoEl.play();
    if (maybePromise && typeof maybePromise.catch === 'function') {
      await maybePromise.catch(() => undefined);
    }
  } catch {
    // Headless or JSDOM environments may throw synchronously on HTMLMediaElement.play
  }
}

function parseSdpSignalPayload(rawPayloadJson: string): ParsedSdpSignalPayload | null {
  const trimmed = rawPayloadJson.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }
    const type = parsed.type;
    const sdp = parsed.sdp;
    if ((type !== 'offer' && type !== 'answer') || typeof sdp !== 'string') {
      return null;
    }
    return {
      type,
      sdp,
      stationId: typeof parsed.stationId === 'string' ? parsed.stationId : undefined,
      roomCode: typeof parsed.roomCode === 'string' ? parsed.roomCode : undefined,
      senderId: typeof parsed.senderId === 'string' ? parsed.senderId : undefined,
    };
  } catch {
    return null;
  }
}

function createFallbackStreamFromTrack(track: MediaStreamTrack): MediaStream {
  if (typeof MediaStream !== 'undefined') {
    return new MediaStream([track]);
  }
  return {
    id: `fallback-rtc-stream-${track.id ?? 'video'}`,
    active: true,
    getTracks: () => [track],
    getVideoTracks: () => [track],
    getAudioTracks: () => [],
  } as unknown as MediaStream;
}

export class GroupFeedStreamRegistry {
  private readonly instanceId = `registry-${Math.random().toString(36).slice(2, 10)}`;

  private readonly stationStreams = new Map<string, MediaStream>();

  private readonly ownedStreams = new Set<MediaStream>();

  private readonly deviceStreamCache = new Map<string, MediaStream>();

  private readonly videoElements = new Map<string, HTMLVideoElement>();

  private readonly peerConnections = new Map<string, RTCPeerConnection>();

  private readonly broadcastChannels = new Map<string, BroadcastChannel>();

  private readonly httpRelays = new Map<string, WebRtcHttpSignalingRelay>();

  private readonly customSignalingFetch?: typeof fetch | null;

  private readonly signalingPollIntervalMs?: number;

  private readonly rtcStates = new Map<string, WebRtcFeedConnectionState>();

  public constructor(options?: {
    readonly customSignalingFetch?: typeof fetch | null;
    readonly signalingPollIntervalMs?: number;
  }) {
    this.customSignalingFetch = options?.customSignalingFetch;
    this.signalingPollIntervalMs = options?.signalingPollIntervalMs;
  }

  private readonly stateListeners = new Set<
    (stationId: string, rtcState: WebRtcFeedConnectionState) => void
  >();

  public subscribeRtcState(
    listener: (stationId: string, rtcState: WebRtcFeedConnectionState) => void,
  ): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public getStationRtcState(stationId: string): WebRtcFeedConnectionState {
    return this.rtcStates.get(stationId) ?? 'idle';
  }

  public hasActiveStream(stationId: string): boolean {
    const stream = this.stationStreams.get(stationId);
    return Boolean(stream && isMediaStreamLive(stream));
  }

  public getVideoElement(stationId: string): HTMLVideoElement | null {
    return this.videoElements.get(stationId) ?? null;
  }

  public getReadyVideoElement(stationId: string): HTMLVideoElement | null {
    const videoEl = this.videoElements.get(stationId);
    if (!videoEl || videoEl.videoWidth <= 0) {
      return null;
    }
    return videoEl;
  }

  public assignSimulation(stationId: string): void {
    this.closeStationPeerAndChannel(stationId);
    this.releaseStationStream(stationId);
    this.setStationRtcState(stationId, 'idle');
  }

  public async assignLocalCamera(
    stationId: string,
    deviceId: string | null,
    mediaDevices?: Pick<MediaDevices, 'getUserMedia'> | null,
  ): Promise<LocalCameraAssignmentResult> {
    this.closeStationPeerAndChannel(stationId);
    this.setStationRtcState(stationId, 'idle');

    const normalizedDeviceId = typeof deviceId === 'string' ? deviceId.trim() : '';

    if (normalizedDeviceId.length > 0) {
      const cachedStream = this.deviceStreamCache.get(normalizedDeviceId);
      if (cachedStream && isMediaStreamLive(cachedStream)) {
        if (this.stationStreams.get(stationId) !== cachedStream) {
          this.releaseStationStream(stationId);
          this.stationStreams.set(stationId, cachedStream);
        }
        const videoEl = this.ensureStationVideoElement(stationId);
        if (videoEl) {
          setVideoElementStreamSafe(videoEl, cachedStream);
          await playVideoElementSafe(videoEl);
        }
        return { ok: true, videoEl };
      }
      this.deviceStreamCache.delete(normalizedDeviceId);
    }

    const targetMediaDevices =
      mediaDevices !== undefined
        ? mediaDevices
        : typeof navigator !== 'undefined' && navigator.mediaDevices
          ? navigator.mediaDevices
          : null;

    if (!targetMediaDevices || typeof targetMediaDevices.getUserMedia !== 'function') {
      this.releaseStationStream(stationId);
      return {
        ok: false,
        videoEl: null,
        errorKo: '브라우저 카메라 장치 인터페이스에 접근할 수 없습니다.',
      };
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: normalizedDeviceId
          ? {
              deviceId: { exact: normalizedDeviceId },
              width: { ideal: 640 },
              height: { ideal: 400 },
            }
          : {
              width: { ideal: 640 },
              height: { ideal: 400 },
            },
        audio: false,
      };

      const stream = await targetMediaDevices.getUserMedia(constraints);
      this.releaseStationStream(stationId);

      this.ownedStreams.add(stream);
      this.stationStreams.set(stationId, stream);
      if (normalizedDeviceId.length > 0) {
        this.deviceStreamCache.set(normalizedDeviceId, stream);
      }

      const videoEl = this.ensureStationVideoElement(stationId);
      if (videoEl) {
        setVideoElementStreamSafe(videoEl, stream);
        await playVideoElementSafe(videoEl);
      }

      return { ok: true, videoEl };
    } catch {
      this.releaseStationStream(stationId);
      return {
        ok: false,
        videoEl: null,
        errorKo: '카메라 권한이 거부되었거나 선택한 장치를 연결할 수 없습니다.',
      };
    }
  }

  public attachExternalMediaStream(
    stationId: string,
    stream: MediaStream,
  ): HTMLVideoElement | null {
    this.closeStationPeerAndChannel(stationId);
    this.releaseStationStream(stationId);

    this.stationStreams.set(stationId, stream);
    const videoEl = this.ensureStationVideoElement(stationId);
    if (videoEl) {
      setVideoElementStreamSafe(videoEl, stream);
      void playVideoElementSafe(videoEl);
    }
    return videoEl;
  }

  public async createWebRtcStationOffer(
    stationId: string,
    roomCode: string,
    PeerConnectionCtor?: typeof RTCPeerConnection,
  ): Promise<string> {
    this.closeStationPeerAndChannel(stationId);
    this.releaseStationStream(stationId);

    const ResolvedPeerCtor =
      PeerConnectionCtor ??
      (typeof globalThis !== 'undefined' ? globalThis.RTCPeerConnection : undefined);

    if (typeof ResolvedPeerCtor !== 'function') {
      this.setStationRtcState(stationId, 'error');
      throw new Error('현재 브라우저 환경에서 WebRTC 원격 피드 연결을 지원하지 않습니다.');
    }

    const normalizedRoom = roomCode.trim() || 'ATELIER-1';
    const pc = new ResolvedPeerCtor({
      iceServers: isHeadlessJsdom() ? [] : DEFAULT_CROSS_NETWORK_ICE_SERVERS,
    });
    this.peerConnections.set(stationId, pc);
    this.bindPeerConnectionHandlers(stationId, pc);

    if (typeof pc.addTransceiver === 'function') {
      pc.addTransceiver('video', { direction: 'recvonly' });
    }

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    const localDescription = pc.localDescription ?? offer;
    this.setStationRtcState(stationId, 'waiting-answer');

    const offerPayload: ParsedSdpSignalPayload = {
      type: 'offer',
      sdp: localDescription.sdp ?? '',
      stationId,
      roomCode: normalizedRoom,
      senderId: this.instanceId,
    };
    const encodedOfferJson = JSON.stringify(offerPayload);

    this.openSignalingChannelIfAvailable(
      stationId,
      normalizedRoom,
      encodedOfferJson,
      PeerConnectionCtor,
    );

    return encodedOfferJson;
  }

  public async applyWebRtcRemoteAnswerOrOffer(
    stationId: string,
    sdpPayloadJson: string,
    PeerConnectionCtor?: typeof RTCPeerConnection,
  ): Promise<WebRtcSignalApplyResult> {
    const parsed = parseSdpSignalPayload(sdpPayloadJson);
    if (!parsed) {
      this.setStationRtcState(stationId, 'error');
      return {
        ok: false,
        rtcState: 'error',
        answerPayloadJson: null,
        errorKo: '유효한 SDP 시그널링 JSON 문자열을 입력해 주세요.',
      };
    }

    if (parsed.type === 'answer') {
      const existingPc = this.peerConnections.get(stationId);
      if (!existingPc) {
        this.setStationRtcState(stationId, 'error');
        return {
          ok: false,
          rtcState: 'error',
          answerPayloadJson: null,
          errorKo: '원격 초대를 먼저 생성한 뒤 응답 코드를 확정해 주세요.',
        };
      }

      try {
        await existingPc.setRemoteDescription({
          type: 'answer',
          sdp: parsed.sdp,
        });
        this.setStationRtcState(stationId, 'connected');
        return {
          ok: true,
          rtcState: 'connected',
          answerPayloadJson: null,
        };
      } catch {
        this.setStationRtcState(stationId, 'error');
        return {
          ok: false,
          rtcState: 'error',
          answerPayloadJson: null,
          errorKo: '원격 SDP 응답을 적용하는 중 연결 오류가 발생했습니다.',
        };
      }
    }

    const ResolvedPeerCtor =
      PeerConnectionCtor ??
      (typeof globalThis !== 'undefined' ? globalThis.RTCPeerConnection : undefined);

    if (typeof ResolvedPeerCtor !== 'function') {
      this.setStationRtcState(stationId, 'error');
      return {
        ok: false,
        rtcState: 'error',
        answerPayloadJson: null,
        errorKo: '현재 브라우저 환경에서 WebRTC 원격 피드 연결을 지원하지 않습니다.',
      };
    }

    try {
      const existingRelay = this.httpRelays.get(stationId);
      this.closeStationPeerOnly(stationId);
      this.releaseStationStream(stationId);

      const pc = new ResolvedPeerCtor({
        iceServers: isHeadlessJsdom() ? [] : DEFAULT_CROSS_NETWORK_ICE_SERVERS,
      });
      this.peerConnections.set(stationId, pc);
      this.bindPeerConnectionHandlers(stationId, pc);
      if (existingRelay) {
        this.httpRelays.set(stationId, existingRelay);
      }

      await pc.setRemoteDescription({
        type: 'offer',
        sdp: parsed.sdp,
      });

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      const localAnswer = pc.localDescription ?? answer;

      this.setStationRtcState(stationId, 'connected');

      const answerPayloadJson = JSON.stringify({
        type: 'answer' as const,
        sdp: localAnswer.sdp ?? '',
        stationId,
        roomCode: parsed.roomCode,
        senderId: this.instanceId,
      });

      if (parsed.roomCode && typeof BroadcastChannel !== 'undefined') {
        try {
          const replyChannel = new BroadcastChannel(
            `${WEBRTC_CHANNEL_PREFIX}${parsed.roomCode.trim()}`,
          );
          replyChannel.postMessage(answerPayloadJson);
          replyChannel.close();
        } catch {
          // Ignore BroadcastChannel limitations in restricted contexts
        }
      }

      return {
        ok: true,
        rtcState: 'connected',
        answerPayloadJson,
      };
    } catch {
      this.setStationRtcState(stationId, 'error');
      return {
        ok: false,
        rtcState: 'error',
        answerPayloadJson: null,
        errorKo: '원격 SDP 초대를 수락하는 중 연결 오류가 발생했습니다.',
      };
    }
  }

  public async pollStationSignalingOnce(stationId: string): Promise<number> {
    const relay = this.httpRelays.get(stationId);
    if (!relay) return 0;
    return relay.pollOnce();
  }

  public disposeAll(): void {
    for (const relay of this.httpRelays.values()) {
      relay.dispose();
    }
    this.httpRelays.clear();

    for (const channel of this.broadcastChannels.values()) {
      try {
        channel.onmessage = null;
        channel.close();
      } catch {
        // Ignore already closed channel
      }
    }
    this.broadcastChannels.clear();

    for (const pc of this.peerConnections.values()) {
      try {
        pc.ontrack = null;
        pc.onconnectionstatechange = null;
        pc.close();
      } catch {
        // Ignore already closed RTCPeerConnection
      }
    }
    this.peerConnections.clear();

    for (const videoEl of this.videoElements.values()) {
      try {
        if (!isHeadlessJsdom() && typeof videoEl.pause === 'function') {
          videoEl.pause();
        }
      } catch {
        // Headless safe
      }
      setVideoElementStreamSafe(videoEl, null);
    }
    this.videoElements.clear();

    for (const ownedStream of this.ownedStreams.values()) {
      this.stopOwnedStreamTracks(ownedStream);
    }
    this.ownedStreams.clear();
    this.stationStreams.clear();
    this.deviceStreamCache.clear();
    this.rtcStates.clear();
    this.stateListeners.clear();
  }

  private setStationRtcState(stationId: string, nextState: WebRtcFeedConnectionState): void {
    this.rtcStates.set(stationId, nextState);
    for (const listener of this.stateListeners) {
      listener(stationId, nextState);
    }
  }

  private ensureStationVideoElement(stationId: string): HTMLVideoElement | null {
    const existing = this.videoElements.get(stationId);
    if (existing) {
      return existing;
    }
    if (typeof document === 'undefined') {
      return null;
    }
    const videoEl = document.createElement('video');
    videoEl.playsInline = true;
    videoEl.muted = true;
    videoEl.autoplay = true;
    videoEl.setAttribute('playsinline', 'true');
    videoEl.setAttribute('muted', 'true');
    this.videoElements.set(stationId, videoEl);
    return videoEl;
  }

  private bindPeerConnectionHandlers(stationId: string, pc: RTCPeerConnection): void {
    pc.ontrack = (event: RTCTrackEvent) => {
      const incomingStream =
        event.streams && event.streams.length > 0 && event.streams[0]
          ? event.streams[0]
          : event.track
            ? createFallbackStreamFromTrack(event.track)
            : null;

      if (!incomingStream) {
        return;
      }

      this.releaseStationStream(stationId);
      this.stationStreams.set(stationId, incomingStream);

      const videoEl = this.ensureStationVideoElement(stationId);
      if (videoEl) {
        setVideoElementStreamSafe(videoEl, incomingStream);
        void playVideoElementSafe(videoEl);
      }

      this.setStationRtcState(stationId, 'connected');
    };

    pc.onicecandidate = (ev: RTCPeerConnectionIceEvent) => {
      const relay = this.httpRelays.get(stationId);
      if (!ev.candidate || !relay) return;
      void relay.publish({
        type: 'ice-candidate',
        candidateJson: JSON.stringify(ev.candidate),
      });
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        this.setStationRtcState(stationId, 'connected');
      } else if (pc.connectionState === 'failed') {
        this.setStationRtcState(stationId, 'error');
      }
    };
  }

  public listenWebRtcRoomAutoJoin(
    stationId: string,
    roomCode: string,
    PeerConnectionCtor?: typeof RTCPeerConnection,
  ): void {
    this.closeStationPeerAndChannel(stationId);
    this.releaseStationStream(stationId);
    const normalizedRoom = roomCode.trim() || 'ATELIER-1';
    this.openSignalingChannelIfAvailable(stationId, normalizedRoom, null, PeerConnectionCtor);
  }

  private openHttpRelayIfAvailable(
    stationId: string,
    roomCode: string,
    encodedOfferJson: string | null,
    PeerConnectionCtor?: typeof RTCPeerConnection,
  ): void {
    this.httpRelays.get(stationId)?.dispose();
    this.httpRelays.delete(stationId);

    const relay = new WebRtcHttpSignalingRelay({
      roomCode,
      stationId,
      peerId: this.instanceId,
      customFetch: this.customSignalingFetch,
      pollIntervalMs: this.signalingPollIntervalMs,
      onEnvelope: (env, rawJson) => {
        if (env.type === 'sender-ready' && encodedOfferJson) {
          try {
            const offerObj = JSON.parse(encodedOfferJson) as { sdp?: string };
            void relay.publish({ type: 'offer', sdp: offerObj.sdp ?? '' });
          } catch {
            // ignore
          }
          return;
        }
        if (env.type === 'offer' || env.type === 'answer') {
          void this.applyWebRtcRemoteAnswerOrOffer(stationId, rawJson, PeerConnectionCtor).then(
            (res) => {
              if (res.ok && res.answerPayloadJson) {
                try {
                  const ansObj = JSON.parse(res.answerPayloadJson) as { sdp?: string };
                  void relay.publish({ type: 'answer', sdp: ansObj.sdp ?? '' });
                } catch {
                  // ignore
                }
              }
            },
          );
          return;
        }
        if (env.type === 'ice-candidate' && env.candidateJson) {
          const activePc = this.peerConnections.get(stationId);
          if (activePc && typeof activePc.addIceCandidate === 'function') {
            try {
              const cand = JSON.parse(env.candidateJson) as RTCIceCandidateInit;
              void activePc.addIceCandidate(cand).catch(() => undefined);
            } catch {
              // ignore malformed ICE candidate
            }
          }
        }
      },
    });

    if (!relay.isActive()) {
      return;
    }
    this.httpRelays.set(stationId, relay);
    if (encodedOfferJson) {
      try {
        const offerObj = JSON.parse(encodedOfferJson) as { sdp?: string };
        if (offerObj.sdp) {
          void relay.publish({ type: 'offer', sdp: offerObj.sdp });
        }
      } catch {
        // ignore
      }
    }
    relay.startPolling();
  }

  private openSignalingChannelIfAvailable(
    stationId: string,
    roomCode: string,
    encodedOfferJson: string | null,
    PeerConnectionCtor?: typeof RTCPeerConnection,
  ): void {
    this.openHttpRelayIfAvailable(stationId, roomCode, encodedOfferJson, PeerConnectionCtor);
    if (typeof BroadcastChannel === 'undefined') {
      return;
    }
    try {
      const existing = this.broadcastChannels.get(stationId);
      if (existing) {
        try {
          existing.onmessage = null;
          existing.close();
        } catch {
          // ignore
        }
      }

      const channel = new BroadcastChannel(`${WEBRTC_CHANNEL_PREFIX}${roomCode}`);
      this.broadcastChannels.set(stationId, channel);

      channel.onmessage = (event: MessageEvent<unknown>) => {
        const rawText =
          typeof event.data === 'string'
            ? event.data
            : event.data && typeof event.data === 'object'
              ? JSON.stringify(event.data)
              : '';
        if (!rawText) {
          return;
        }
        let rawObj: Record<string, unknown> | null;
        try {
          rawObj = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          rawObj = null;
        }
        if (rawObj && rawObj.senderId === this.instanceId) {
          return;
        }
        if (rawObj && rawObj.type === 'sender-ready' && encodedOfferJson) {
          try {
            channel.postMessage(encodedOfferJson);
          } catch {
            // ignore
          }
          return;
        }
        const parsed = parseSdpSignalPayload(rawText);
        if (!parsed || parsed.senderId === this.instanceId) {
          return;
        }
        if (parsed.type === 'answer' || parsed.type === 'offer') {
          void this.applyWebRtcRemoteAnswerOrOffer(stationId, rawText, PeerConnectionCtor);
        }
      };

      if (encodedOfferJson) {
        channel.postMessage(encodedOfferJson);
      }
    } catch {
      // Ignore BroadcastChannel unavailability in restricted browser sandboxes
    }
  }

  private closeStationPeerOnly(stationId: string): void {
    const pc = this.peerConnections.get(stationId);
    if (pc) {
      try {
        pc.ontrack = null;
        pc.onicecandidate = null;
        pc.onconnectionstatechange = null;
        pc.close();
      } catch {
        // ignore
      }
      this.peerConnections.delete(stationId);
    }
  }

  private closeStationPeerAndChannel(stationId: string): void {
    const relay = this.httpRelays.get(stationId);
    if (relay) {
      relay.dispose();
      this.httpRelays.delete(stationId);
    }
    const ch = this.broadcastChannels.get(stationId);
    if (ch) {
      try {
        ch.onmessage = null;
        ch.close();
      } catch {
        // ignore
      }
      this.broadcastChannels.delete(stationId);
    }
    this.closeStationPeerOnly(stationId);
  }

  private releaseStationStream(stationId: string): void {
    const prev = this.stationStreams.get(stationId);
    this.stationStreams.delete(stationId);

    const videoEl = this.videoElements.get(stationId);
    if (videoEl) {
      setVideoElementStreamSafe(videoEl, null);
    }

    if (!prev || !this.ownedStreams.has(prev)) {
      return;
    }

    const stillUsedElsewhere = Array.from(this.stationStreams.values()).includes(prev);
    if (!stillUsedElsewhere) {
      this.stopOwnedStreamTracks(prev);
      this.ownedStreams.delete(prev);
      for (const [deviceId, cached] of this.deviceStreamCache.entries()) {
        if (cached === prev) {
          this.deviceStreamCache.delete(deviceId);
        }
      }
    }
  }

  private stopOwnedStreamTracks(stream: MediaStream): void {
    if (typeof stream.getTracks !== 'function') {
      return;
    }
    for (const track of stream.getTracks()) {
      try {
        track.stop();
      } catch {
        // ignore
      }
    }
  }
}
