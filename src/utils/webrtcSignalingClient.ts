/**
 * Cross-Network HTTP WebRTC Signaling & ICE Candidate Relay Client.
 *
 * Bridges a member smartphone on cellular (LTE/5G) and an instructor tablet on studio Wi-Fi
 * through `/api/v1/webrtc/signal` on `pilates-rust-server` (via Firebase Hosting rewrite)
 * so room-code & QR joins complete WebRTC SDP offer/answer and ICE candidate pairing
 * automatically with zero manual SDP copy-paste.
 *
 * Offline-resilient: in headless tests or air-gapped studio LANs without `/api/v1/webrtc/signal`,
 * network errors are silently absorbed so `BroadcastChannel` and manual 1-tap SDP fallback
 * continue operating without interruption.
 */

export type RelaySignalType = 'sender-ready' | 'offer' | 'answer' | 'ice-candidate';

export interface RelaySignalEnvelope {
  readonly seq: number;
  readonly type: RelaySignalType;
  readonly sdp: string;
  readonly candidateJson?: string;
  readonly roomCode: string;
  readonly stationId: string;
  readonly senderId: string;
  readonly createdUnixSec?: number;
}

export interface WebRtcHttpSignalingRelayOptions {
  readonly roomCode: string;
  readonly stationId: string;
  readonly peerId: string;
  readonly endpointBaseUrl?: string;
  readonly pollIntervalMs?: number;
  readonly customFetch?: typeof fetch | null;
  readonly autoStartPolling?: boolean;
  readonly onEnvelope: (envelope: RelaySignalEnvelope, rawJson: string) => void;
}

const DEFAULT_SIGNAL_PATH = '/api/v1/webrtc/signal';

export const DEFAULT_CROSS_NETWORK_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
];

function isJsdomWithoutCustomFetch(customFetch?: typeof fetch | null): boolean {
  if (typeof customFetch === 'function') {
    return false;
  }
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
}

function resolveFetch(customFetch?: typeof fetch | null): typeof fetch | null {
  if (customFetch === null) return null;
  if (typeof customFetch === 'function') return customFetch;
  if (isJsdomWithoutCustomFetch(customFetch)) return null;
  if (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function') {
    return globalThis.fetch.bind(globalThis);
  }
  return null;
}

export class WebRtcHttpSignalingRelay {
  private readonly roomCode: string;

  private readonly stationId: string;

  private readonly peerId: string;

  private readonly endpointUrl: string;

  private readonly pollIntervalMs: number;

  private readonly fetchImpl: typeof fetch | null;

  private readonly onEnvelope: (envelope: RelaySignalEnvelope, rawJson: string) => void;

  private afterSeq = 0;

  private timerId: ReturnType<typeof setInterval> | null = null;

  private disposed = false;

  private pollInFlight = false;

  public constructor(options: WebRtcHttpSignalingRelayOptions) {
    this.roomCode = options.roomCode.trim() || 'ATELIER-1';
    this.stationId = options.stationId.trim() || 'station-1';
    this.peerId = options.peerId.trim();
    const base = (options.endpointBaseUrl ?? '').trim().replace(/\/+$/, '');
    this.endpointUrl = base ? `${base}${DEFAULT_SIGNAL_PATH}` : DEFAULT_SIGNAL_PATH;
    this.pollIntervalMs = Math.max(250, options.pollIntervalMs ?? 950);
    this.fetchImpl = resolveFetch(options.customFetch);
    this.onEnvelope = options.onEnvelope;

    if (options.autoStartPolling) {
      this.startPolling();
    }
  }

  public isActive(): boolean {
    return !this.disposed && this.fetchImpl !== null;
  }

  public getCursorSeq(): number {
    return this.afterSeq;
  }

  public startPolling(): void {
    if (this.disposed || this.timerId !== null || !this.fetchImpl) {
      return;
    }
    void this.pollOnce();
    this.timerId = setInterval(() => {
      void this.pollOnce();
    }, this.pollIntervalMs);
  }

  public async publish(payload: {
    readonly type: RelaySignalType;
    readonly sdp?: string;
    readonly candidateJson?: string;
  }): Promise<boolean> {
    if (this.disposed || !this.fetchImpl) {
      return false;
    }
    try {
      const response = await this.fetchImpl(this.endpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          roomCode: this.roomCode,
          stationId: this.stationId,
          senderId: this.peerId,
          type: payload.type,
          sdp: payload.sdp ?? '',
          candidateJson: payload.candidateJson ?? '',
        }),
      });
      if (!response.ok) {
        return false;
      }
      const data = (await response.json()) as { ok?: boolean; seq?: number };
      if (typeof data.seq === 'number' && data.seq > this.afterSeq) {
        this.afterSeq = data.seq;
      }
      return Boolean(data.ok);
    } catch {
      return false;
    }
  }

  public async pollOnce(): Promise<number> {
    if (this.disposed || this.pollInFlight || !this.fetchImpl) {
      return 0;
    }
    this.pollInFlight = true;
    try {
      const qs = new URLSearchParams({
        room: this.roomCode,
        station: this.stationId,
        peerId: this.peerId,
        afterSeq: String(this.afterSeq),
      });
      const response = await this.fetchImpl(`${this.endpointUrl}?${qs.toString()}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!response.ok) {
        return 0;
      }
      const data = (await response.json()) as {
        ok?: boolean;
        latestSeq?: number;
        messages?: readonly RelaySignalEnvelope[];
      };
      if (!data.ok || !Array.isArray(data.messages)) {
        return 0;
      }
      if (typeof data.latestSeq === 'number' && data.latestSeq > this.afterSeq) {
        this.afterSeq = data.latestSeq;
      }
      let delivered = 0;
      for (const msg of data.messages) {
        if (this.disposed) break;
        if (!msg || msg.senderId === this.peerId) continue;
        if (typeof msg.seq === 'number' && msg.seq > this.afterSeq) {
          this.afterSeq = msg.seq;
        }
        this.onEnvelope(
          msg,
          JSON.stringify({
            type: msg.type,
            sdp: msg.sdp ?? '',
            candidateJson: msg.candidateJson ?? '',
            stationId: msg.stationId,
            roomCode: msg.roomCode,
            senderId: msg.senderId,
          }),
        );
        delivered += 1;
      }
      return delivered;
    } catch {
      return 0;
    } finally {
      this.pollInFlight = false;
    }
  }

  public async clearRemoteSlot(): Promise<void> {
    if (!this.fetchImpl) return;
    try {
      const qs = new URLSearchParams({
        room: this.roomCode,
        station: this.stationId,
      });
      await this.fetchImpl(`${this.endpointUrl}?${qs.toString()}`, {
        method: 'DELETE',
      });
    } catch {
      // Ignore offline cleanup errors
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }
}
