import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { WebGpuPoseCoachingComputeEngine } from '../gpu/webgpuPoseCoachingCompute';
import { analyzePoseBatchViaWasm64 } from '../wasm/pilatesWasm64Bridge';
import {
  POSE_ANALYSIS_HEIGHT,
  POSE_ANALYSIS_WIDTH,
  analyzeSilhouetteRgbaFrame,
  createSyntheticPoseFrame,
} from '../utils/onDevicePoseAnalyzer';
import {
  DEFAULT_GROUP_STATIONS,
  evaluateGroupPoseBatch,
} from '../utils/groupPoseBatchEngine';
import {
  GroupFeedStreamRegistry,
  enumerateLocalVideoDevices,
} from '../utils/groupFeedSourceManager';
import { encodeQrMatrix, renderQrSvgPathData } from '../utils/qrMatrixEncoder';
import {
  GroupWebRtcTrackSender,
  buildGroupSenderJoinUrl,
  resolveGroupSenderLaunchFromSearch,
} from '../utils/groupWebRtcSender';
import {
  buildGroupSessionObservationReport,
  createEmptyGroupSessionAccumulator,
  loadGroupObservationLocalHistory,
  saveGroupObservationToLocalHistory,
} from '../utils/groupSessionSummaryNote';
import {
  validateSnapshotFilename,
  parseSnapshotFilenameMeta,
} from '../utils/walAdminClient';
import { usePilatesStore } from '../store/usePilatesStore';
import { App } from '../App';
import { ClassBinderView } from '../components/ClassBinderView';
import { GroupPoseCoachView } from '../components/GroupPoseCoachView';
import { MemberGroupFeedSenderView } from '../components/MemberGroupFeedSenderView';
import { RealTimeAiCoachStudio } from '../components/RealTimeAiCoachStudio';
import { WalBackupAdminCard } from '../components/WalBackupAdminCard';
import { PilatesSettingsPage } from '../components/PilatesSettingsPage';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';

const PROJECT_ROOT = path.resolve(__dirname, '../..');

describe('Track A & Bootstrap: GitHub Actions Workload Identity, Cloud Run Job & Bootstrap Script', () => {
  it('verifies deploy-rust-cloudrun job, Cloud Run Gen2 GCS WAL volume, and versionless bootstrap-gcp-wif-and-wal.mjs', () => {
    const wf = fs.readFileSync(
      path.join(PROJECT_ROOT, '.github/workflows/deploy-production.yml'),
      'utf8',
    );
    expect(wf).toContain('deploy-rust-cloudrun:');
    expect(wf).toContain('id-token: write');
    expect(wf).toContain('GCP_WORKLOAD_IDENTITY_PROVIDER');
    expect(wf).toContain('GCP_SERVICE_ACCOUNT');
    expect(wf).toContain('GCP_SA_KEY');
    expect(wf).toContain('/api/v1/ready');
    expect(wf).toContain('cargo test --workspace');

    const cb = fs.readFileSync(path.join(PROJECT_ROOT, 'cloudbuild.rust.yaml'), 'utf8');
    expect(cb).toContain('_WAL_GCS_BUCKET');
    expect(cb).toContain('PILATES_WAL_SNAPSHOT_DIR');
    expect(cb).toContain('--add-volume=name=wal-gcs,type=cloud-storage');

    const bootstrapMjs = fs.readFileSync(
      path.join(PROJECT_ROOT, 'scripts/bootstrap-gcp-wif-and-wal.mjs'),
      'utf8',
    );
    expect(bootstrapMjs).toContain('deskcloud-fleet-auth');
    expect(bootstrapMjs).toContain('roles/storage.objectAdmin');
    expect(bootstrapMjs).toContain('--uniform-bucket-level-access');
    expect(bootstrapMjs).toContain('assertion.repository==');
  });
});

describe('Track B: WebGPU 64-Workgroup 4-Split Group Pose, Multi-Camera, QR Mobile WebRTC Sender & Observation Note', () => {
  it('evaluates 4 group stations in ONE 64-workgroup WebGPU compute pass with zero extra VRAM allocations', async () => {
    const dispatchedWorkgroups: number[] = [];
    const createdBuffers: Array<{ size: number; destroyed: boolean; backing: ArrayBuffer }> = [];
    let latestFrames = new Float32Array(0);
    let latestCount = 0;

    const mockGpu = {
      async requestAdapter() {
        return {
          info: { description: 'Quad Group 64-WG Mock GPU' },
          async requestDevice() {
            return {
              createShaderModule: ({ code }: { code: string }) => ({ code }),
              createComputePipeline: () => ({ getBindGroupLayout: () => ({}) }),
              createBuffer: ({ size }: { size: number }) => {
                const entry = { size, destroyed: false, backing: new ArrayBuffer(size) };
                createdBuffers.push(entry);
                return {
                  get size() {
                    return entry.size;
                  },
                  destroy() {
                    entry.destroyed = true;
                  },
                  async mapAsync() {},
                  getMappedRange() {
                    return entry.backing;
                  },
                  unmap() {},
                };
              },
              createBindGroup: () => ({}),
              createCommandEncoder: () => ({
                beginComputePass: () => ({
                  setPipeline() {},
                  setBindGroup() {},
                  dispatchWorkgroups(x: number) {
                    dispatchedWorkgroups.push(x);
                  },
                  end() {},
                }),
                copyBufferToBuffer(
                  _s: unknown,
                  _so: number,
                  dst: { getMappedRange: () => ArrayBuffer },
                  _do: number,
                  byteLen: number,
                ) {
                  const sim = analyzePoseBatchViaWasm64(latestFrames, latestCount);
                  new Float32Array(dst.getMappedRange(), 0, byteLen / 4).set(sim.metrics);
                },
                finish: () => ({}),
              }),
              queue: {
                writeBuffer(_b: unknown, _o: number, data: ArrayBufferView) {
                  if (data.byteLength === 16 && data instanceof Uint32Array) {
                    latestCount = data[0]!;
                  } else if (data instanceof Float32Array) {
                    latestFrames = new Float32Array(data);
                  }
                },
                submit() {},
              },
            };
          },
        };
      },
    };

    const engine = await WebGpuPoseCoachingComputeEngine.create(
      mockGpu as unknown as Parameters<typeof WebGpuPoseCoachingComputeEngine.create>[0],
    );
    expect(engine).not.toBeNull();

    const stations = DEFAULT_GROUP_STATIONS.map((preset) => {
      const rgba = createSyntheticPoseFrame(
        POSE_ANALYSIS_WIDTH,
        POSE_ANALYSIS_HEIGHT,
        preset.poseOptions,
      );
      const pose = analyzeSilhouetteRgbaFrame(rgba, POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT);
      return {
        stationId: preset.stationId,
        stationLabelKo: preset.stationLabelKo,
        apparatusLabelKo: preset.apparatusLabelKo,
        landmarks: pose.landmarks,
      };
    });

    const eval1 = await evaluateGroupPoseBatch({ stations, engine });
    expect(eval1.backend).toBe('webgpu-compute-64');
    expect(eval1.stations).toHaveLength(4);
    expect(eval1.workgroupCount).toBe(1);
    expect(dispatchedWorkgroups).toEqual([1]);
    expect(eval1.focusStationId).not.toBeNull();
    const firstAllocs = createdBuffers.length;

    const eval2 = await evaluateGroupPoseBatch({ stations, engine });
    expect(eval2.stations).toHaveLength(4);
    expect(dispatchedWorkgroups).toEqual([1, 1]);
    expect(createdBuffers.length).toBe(firstAllocs);

    engine!.dispose();
    expect(createdBuffers.every((b) => b.destroyed)).toBe(true);
  });

  it('enumerates multiple local cameras, renders ISO QR join code, connects MemberGroupFeedSenderView, and exports non-medical group observation note', async () => {
    window.localStorage.clear();

    // 1. Verify ISO/IEC 18004 QR Matrix Encoder & deep-link URL round-trip
    const joinUrl = buildGroupSenderJoinUrl({
      origin: 'https://pilates-flow-atelier.web.app',
      pathname: '/',
      stationId: 'station-3',
      roomCode: 'ATELIER-3',
    });
    expect(joinUrl).toBe(
      'https://pilates-flow-atelier.web.app/?mode=group-sender&station=station-3&room=ATELIER-3',
    );
    const parsedLaunch = resolveGroupSenderLaunchFromSearch(new URL(joinUrl).search);
    expect(parsedLaunch).toEqual({ stationId: 'station-3', roomCode: 'ATELIER-3' });
    expect(resolveGroupSenderLaunchFromSearch('?tab=atlas')).toBeNull();

    const qr = encodeQrMatrix(joinUrl);
    expect(qr.size).toBe(qr.version * 4 + 17);
    // Top-left, top-right, bottom-left 7x7 finder corners & centers must be dark (true)
    expect(qr.modules[0]![0]).toBe(true);
    expect(qr.modules[3]![3]).toBe(true);
    expect(qr.modules[0]![qr.size - 1]).toBe(true);
    expect(qr.modules[qr.size - 1]![0]).toBe(true);
    const svgData = renderQrSvgPathData(qr, 3);
    expect(svgData.viewBoxSize).toBe(qr.size + 6);
    expect(svgData.pathD).toContain('M3 3h1v1h-1z');

    // 2. Verify multi-camera auto-mapping + QR rendering + group session finish observation note export
    const requestedConstraints: MediaStreamConstraints[] = [];
    const stoppedTracks: string[] = [];
    const addedSenderTracks: string[] = [];

    const mockMediaDevices = {
      async enumerateDevices(): Promise<MediaDeviceInfo[]> {
        return [
          {
            deviceId: 'usb-cam-reformer-1',
            groupId: 'g1',
            kind: 'videoinput',
            label: '전면 리포머 1번 광각 캠',
            toJSON: () => ({}),
          },
          {
            deviceId: 'usb-cam-reformer-2',
            groupId: 'g2',
            kind: 'videoinput',
            label: '',
            toJSON: () => ({}),
          },
        ] as MediaDeviceInfo[];
      },
      async getUserMedia(constraints: MediaStreamConstraints): Promise<MediaStream> {
        requestedConstraints.push(constraints);
        const idx = requestedConstraints.length;
        return {
          id: `stream-${idx}`,
          active: true,
          getTracks: () => [
            {
              id: `trk-${idx}`,
              kind: 'video',
              readyState: 'live',
              stop() {
                stoppedTracks.push(`trk-${idx}`);
              },
            } as unknown as MediaStreamTrack,
          ],
        } as unknown as MediaStream;
      },
    };

    const devices = await enumerateLocalVideoDevices(mockMediaDevices);
    expect(devices).toHaveLength(2);

    class FakePeerConnection {
      public localDescription: RTCSessionDescriptionInit | null = null;
      public remoteDescription: RTCSessionDescriptionInit | null = null;
      public connectionState: RTCPeerConnectionState = 'new';
      public ontrack: ((ev: RTCTrackEvent) => void) | null = null;
      public onconnectionstatechange: (() => void) | null = null;
      addTransceiver() {}
      addTrack(track: MediaStreamTrack) {
        addedSenderTracks.push(track.id);
      }
      async createOffer(): Promise<RTCSessionDescriptionInit> {
        return { type: 'offer', sdp: 'v=0-atelier-offer' };
      }
      async createAnswer(): Promise<RTCSessionDescriptionInit> {
        return { type: 'answer', sdp: 'v=0-atelier-answer' };
      }
      async setLocalDescription(desc: RTCSessionDescriptionInit) {
        this.localDescription = desc;
      }
      async setRemoteDescription(desc: RTCSessionDescriptionInit) {
        this.remoteDescription = desc;
        this.connectionState = 'connected';
        this.onconnectionstatechange?.();
      }
      close() {
        this.connectionState = 'closed';
      }
    }

    const savedNotes: string[] = [];
    const { unmount } = render(
      <GroupPoseCoachView
        initialLayout={4}
        customMediaDevices={mockMediaDevices}
        customPeerConnectionCtor={FakePeerConnection as unknown as typeof RTCPeerConnection}
        onSaveGroupObservationNote={(rep) => savedNotes.push(rep.singleLineStepMemoKo)}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('group-pose-summary-bar')).toHaveTextContent('4명');
    });

    fireEvent.click(screen.getByTestId('group-pose-feed-mapper-toggle'));
    fireEvent.click(screen.getByTestId('group-pose-auto-map-cameras'));
    await waitFor(() => {
      expect(screen.getByTestId('group-pose-source-badge-station-1')).toHaveTextContent(
        '실시간 카메라',
      );
    });

    // Switch station-3 to WebRTC remote feed -> QR card opens automatically with scannable SVG
    fireEvent.change(screen.getByTestId('group-pose-feed-mode-station-3'), {
      target: { value: 'webrtc-remote' },
    });
    await waitFor(() => {
      expect(screen.getByTestId('group-pose-rtc-qr-svg-station-3')).toBeInTheDocument();
      expect(screen.getByTestId('group-pose-rtc-join-url-station-3')).toHaveTextContent(
        'mode=group-sender&station=station-3&room=ATELIER-3',
      );
    });

    fireEvent.click(screen.getByTestId('group-pose-rtc-offer-btn-station-3'));
    await waitFor(() => {
      const offerOut = screen.getByTestId(
        'group-pose-rtc-offer-out-station-3',
      ) as HTMLInputElement;
      expect(offerOut.value).toContain('v=0-atelier-offer');
    });

    // Finish session & open non-medical group observation summary card
    fireEvent.click(screen.getByTestId('group-pose-step-frame'));
    fireEvent.click(screen.getByTestId('group-pose-finish-summary-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('group-pose-observation-card')).toBeInTheDocument();
      expect(screen.getByTestId('group-pose-obs-row-station-1')).toHaveTextContent('1번 기구');
      expect(screen.getByTestId('group-pose-obs-row-station-4')).toHaveTextContent('4번 기구');
    });

    fireEvent.click(screen.getByTestId('group-pose-copy-note-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('group-pose-observation-notice')).toHaveTextContent(
        '클립보드에 복사',
      );
    });

    fireEvent.click(screen.getByTestId('group-pose-save-note-btn'));
    expect(savedNotes).toHaveLength(1);
    expect(savedNotes[0]).toContain('1번 기구');
    expect(loadGroupObservationLocalHistory().length).toBe(1);

    unmount();

    // 3. Verify standalone MemberGroupFeedSenderView smartphone camera track sender + manual offer acceptance
    const { unmount: unmountSender } = render(
      <MemberGroupFeedSenderView
        initialStationId="station-3"
        initialRoomCode="ATELIER-3"
        customMediaDevices={mockMediaDevices}
        customPeerConnectionCtor={FakePeerConnection as unknown as typeof RTCPeerConnection}
      />,
    );

    expect(screen.getByTestId('group-sender-room-input')).toHaveValue('ATELIER-3');
    fireEvent.click(screen.getByTestId('group-sender-start-btn'));

    await waitFor(() => {
      expect(addedSenderTracks.length).toBeGreaterThanOrEqual(1);
      expect(screen.getByTestId('group-sender-phase-badge')).toHaveTextContent('룸 교신 중');
    });

    // Test manual cross-network offer acceptance inside sender drawer
    fireEvent.change(screen.getByTestId('group-sender-offer-input'), {
      target: { value: JSON.stringify({ type: 'offer', sdp: 'v=0-instructor-offer' }) },
    });
    fireEvent.click(screen.getByTestId('group-sender-accept-offer-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('group-sender-phase-badge')).toHaveTextContent('실시간 송출 중');
      const ansEl = screen.getByTestId('group-sender-answer-output') as HTMLInputElement;
      expect(ansEl.value).toContain('v=0-atelier-answer');
    });

    unmountSender();

    const reg = new GroupFeedStreamRegistry();
    reg.disposeAll();
    window.localStorage.clear();

    // 4. Verify RealTimeAiCoachStudio integration with step memo callback
    const appendedStepNotes: Array<{ step: number; line: string }> = [];
    render(
      <RealTimeAiCoachStudio
        initialExercise={INITIAL_EXERCISES[0]!}
        activeStepIndex={0}
        onAppendNoteToStep={(stepIndex, noteLine) =>
          appendedStepNotes.push({ step: stepIndex, line: noteLine })
        }
      />,
    );
    fireEvent.click(screen.getByTestId('ai-coach-group-split-toggle'));
    await waitFor(() => {
      expect(screen.getByTestId('group-pose-coach-view')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId('group-pose-finish-summary-btn'));
    fireEvent.click(screen.getByTestId('group-pose-save-note-btn'));
    expect(appendedStepNotes).toHaveLength(1);
    expect(appendedStepNotes[0]!.line).toContain('그룹 정렬 관찰');
    window.localStorage.clear();
  });

  it('routes App directly into MemberGroupFeedSenderView when launched via ?mode=group-sender deep link and exits cleanly', async () => {
    const prevUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.history.replaceState(
      null,
      '',
      '/?mode=group-sender&station=station-2&room=ATELIER-2',
    );

    const { unmount } = render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId('member-group-feed-sender-view')).toBeInTheDocument();
      expect(screen.getByTestId('group-sender-room-input')).toHaveValue('ATELIER-2');
      expect(screen.getByTestId('group-sender-station-station-2')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    fireEvent.click(screen.getByTestId('group-sender-exit-btn'));
    await waitFor(() => {
      expect(screen.queryByTestId('member-group-feed-sender-view')).not.toBeInTheDocument();
      expect(window.location.search).toBe('');
    });

    unmount();
    window.history.replaceState(null, '', prevUrl || '/');
  });
});

describe('Track C & Admin UI: Rust WAL Snapshot Backup/Restore & WalBackupAdminCard Integration', () => {
  it('verifies versionless wal_snapshot.rs, wal_backup_scheduler.rs, and WalBackupAdminCard status/snapshot/2-step-restore flows', async () => {
    const snapRs = fs.readFileSync(
      path.join(PROJECT_ROOT, 'crates/pilates-rust-db/src/wal_snapshot.rs'),
      'utf8',
    );
    expect(snapRs).toContain('PFWS_MAGIC');
    expect(snapRs).toContain('compact_pfwl_frames_raw');
    expect(snapRs).toContain('restore_latest_snapshot_if_wal_empty');

    const schedRs = fs.readFileSync(
      path.join(PROJECT_ROOT, 'crates/pilates-rust-server/src/wal_backup_scheduler.rs'),
      'utf8',
    );
    expect(schedRs).toContain('/api/v1/wal/status');
    expect(schedRs).toContain('/api/v1/wal/snapshot');
    expect(schedRs).toContain('/api/v1/wal/restore');

    expect(() => validateSnapshotFilename('../etc/passwd')).toThrow();
    const parsedMeta = parseSnapshotFilenameMeta('wal-rev0000000042-ts1797050700.pfws');
    expect(parsedMeta?.txRevision).toBe(42);

    let currentRev = 42;
    let snapshots = [
      'wal-rev0000000040-ts1797050100.pfws',
      'wal-rev0000000042-ts1797050400.pfws',
    ];

    const mockWalFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      const token = headers.get('x-pilates-admin-token') ?? '';

      if (token !== 'atelier-admin-secret') {
        return new Response(JSON.stringify({ ok: false, error: '인증 토큰이 필요합니다.' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.endsWith('/api/v1/wal/status')) {
        return new Response(
          JSON.stringify({
            ok: true,
            engine: 'pilates-rust-wal-pfws',
            txRevision: currentRev,
            activeWalBytes: 16384,
            snapshotDir: '/mnt/wal-archive',
            compactIntervalSec: 300,
            maxWalBytesBeforeCompact: 8388608,
            keepLatest: 12,
            adminTokenRequired: true,
            snapshots,
            latestExists: true,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      if (url.endsWith('/api/v1/wal/snapshot')) {
        currentRev = 43;
        const createdName = 'wal-rev0000000043-ts1797050700.pfws';
        snapshots = [...snapshots, createdName];
        return new Response(
          JSON.stringify({
            ok: true,
            snapshotFile: createdName,
            txRevision: 43,
            createdUnixSec: 1797050700,
            walPayloadBytes: 4096,
            envelopeBytes: 4128,
            framesBefore: 18,
            framesAfter: 6,
            crc32Hex: 'a1b2c3d4',
            retainedSnapshots: snapshots.length,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      if (url.endsWith('/api/v1/wal/restore')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { snapshotFile?: string };
        currentRev = 40;
        return new Response(
          JSON.stringify({
            ok: true,
            restoredFrom: body.snapshotFile ?? 'latest.pfws',
            txRevision: 40,
            createdUnixSec: 1797050100,
            verifiedInnerFrames: 5,
            crc32Hex: 'ff00aa11',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      return new Response('not found', { status: 404 });
    }) as unknown as typeof fetch;

    const restoredRevisions: number[] = [];
    const { unmount } = render(
      <WalBackupAdminCard
        customFetch={mockWalFetch}
        onRestored={(rev) => restoredRevisions.push(rev)}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('wal-admin-connection-badge')).toHaveTextContent(
        '인증 토큰 필요',
      );
    });

    fireEvent.change(screen.getByTestId('wal-admin-token-input'), {
      target: { value: 'atelier-admin-secret' },
    });
    fireEvent.click(screen.getByTestId('wal-admin-refresh-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('wal-admin-connection-badge')).toHaveTextContent(
        'Cloud Run 연결됨',
      );
      expect(screen.getByTestId('wal-admin-metric-revision')).toHaveTextContent('rev 42');
    });

    fireEvent.click(screen.getByTestId('wal-admin-create-snapshot-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('wal-admin-last-action-banner')).toHaveTextContent(
        '18 → 6 프레임',
      );
      expect(screen.getByTestId('wal-admin-metric-revision')).toHaveTextContent('rev 43');
    });

    const restoreBtn = screen.getByTestId('wal-admin-restore-btn') as HTMLButtonElement;
    expect(restoreBtn.disabled).toBe(true);

    fireEvent.change(screen.getByTestId('wal-admin-restore-select'), {
      target: { value: 'wal-rev0000000040-ts1797050100.pfws' },
    });
    fireEvent.click(screen.getByTestId('wal-admin-restore-confirm-check'));
    expect(restoreBtn.disabled).toBe(false);

    fireEvent.click(restoreBtn);
    await waitFor(() => {
      expect(screen.getByTestId('wal-admin-last-action-banner')).toHaveTextContent(
        '시점 복원 완료',
      );
      expect(restoredRevisions).toEqual([40]);
    });
    expect(window.localStorage.length).toBe(0);
    unmount();

    render(
      <PilatesSettingsPage
        initialActiveGroup="data"
        walAdminFetch={mockWalFetch}
      />,
    );
    fireEvent.click(screen.getByTestId('settings-wal-admin-summary'));
    await waitFor(() => {
      expect(screen.getByTestId('wal-backup-admin-card')).toBeInTheDocument();
    });
  });
});

describe('Track D: Cross-Network HTTP WebRTC Signaling Relay & ClassBinderView Longitudinal Observation Comparison', () => {
  it('completes automatic LTE smartphone to Wi-Fi tablet WebRTC offer/answer and ICE trickling via /api/v1/webrtc/signal with BroadcastChannel disabled', async () => {
    const savedBC = globalThis.BroadcastChannel;
    // Simulate separate LTE and studio Wi-Fi networks where BroadcastChannel cannot bridge peers
    Object.defineProperty(globalThis, 'BroadcastChannel', {
      configurable: true,
      writable: true,
      value: undefined,
    });

    try {
      let nextSeq = 1;
      const relayQueue: Array<{
        seq: number;
        type: string;
        sdp: string;
        candidateJson: string;
        roomCode: string;
        stationId: string;
        senderId: string;
      }> = [];

      const mockSignalFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const rawUrl = String(input);
        const method = (init?.method ?? 'GET').toUpperCase();
        if (method === 'POST' && rawUrl.endsWith('/api/v1/webrtc/signal')) {
          const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, string>;
          const env = {
            seq: nextSeq++,
            type: body.type ?? '',
            sdp: body.sdp ?? '',
            candidateJson: body.candidateJson ?? '',
            roomCode: body.roomCode ?? 'ATELIER-2',
            stationId: body.stationId ?? 'station-2',
            senderId: body.senderId ?? '',
          };
          relayQueue.push(env);
          return new Response(JSON.stringify({ ok: true, seq: env.seq, envelope: env }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (method === 'GET' && rawUrl.includes('/api/v1/webrtc/signal')) {
          const parsed = new URL(rawUrl, 'https://pilates-flow-atelier.web.app');
          const room = parsed.searchParams.get('room') ?? '';
          const station = parsed.searchParams.get('station') ?? '';
          const peerId = parsed.searchParams.get('peerId') ?? '';
          const afterSeq = Number(parsed.searchParams.get('afterSeq') ?? '0');
          const matched = relayQueue.filter(
            (m) =>
              m.roomCode === room &&
              m.stationId === station &&
              m.seq > afterSeq &&
              m.senderId !== peerId,
          );
          const latestSeq = relayQueue.reduce((mx, m) => Math.max(mx, m.seq), afterSeq);
          return new Response(JSON.stringify({ ok: true, latestSeq, messages: matched }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }) as unknown as typeof fetch;

      const receivedTabletIce: RTCIceCandidateInit[] = [];

      class CrossNetworkPeerConnection {
        public localDescription: RTCSessionDescriptionInit | null = null;
        public remoteDescription: RTCSessionDescriptionInit | null = null;
        public connectionState: RTCPeerConnectionState = 'new';
        public ontrack: ((ev: RTCTrackEvent) => void) | null = null;
        public onicecandidate: ((ev: RTCPeerConnectionIceEvent) => void) | null = null;
        public onconnectionstatechange: (() => void) | null = null;
        addTransceiver() {}
        addTrack() {}
        async createOffer(): Promise<RTCSessionDescriptionInit> {
          return { type: 'offer', sdp: 'v=0-lte-mobile-offer' };
        }
        async createAnswer(): Promise<RTCSessionDescriptionInit> {
          return { type: 'answer', sdp: 'v=0-wifi-tablet-answer' };
        }
        async setLocalDescription(desc: RTCSessionDescriptionInit) {
          this.localDescription = desc;
          if (desc.type === 'offer') {
            setTimeout(() => {
              this.onicecandidate?.({
                candidate: {
                  candidate: 'candidate:1 1 UDP 2122252543 203.0.113.7 50000 typ srflx',
                  sdpMid: '0',
                  sdpMLineIndex: 0,
                } as RTCIceCandidate,
              } as RTCPeerConnectionIceEvent);
            }, 0);
          }
        }
        async setRemoteDescription(desc: RTCSessionDescriptionInit) {
          this.remoteDescription = desc;
          this.connectionState = 'connected';
          this.onconnectionstatechange?.();
        }
        async addIceCandidate(cand: RTCIceCandidateInit) {
          receivedTabletIce.push(cand);
        }
        close() {
          this.connectionState = 'closed';
        }
      }

      const tabletRegistry = new GroupFeedStreamRegistry({
        customSignalingFetch: mockSignalFetch,
        signalingPollIntervalMs: 60_000,
      });
      tabletRegistry.listenWebRtcRoomAutoJoin(
        'station-2',
        'ATELIER-2',
        CrossNetworkPeerConnection as unknown as typeof RTCPeerConnection,
      );

      const mobileSender = new GroupWebRtcTrackSender();
      await mobileSender.connectToRoom({
        stationId: 'station-2',
        roomCode: 'ATELIER-2',
        PeerConnectionCtor: CrossNetworkPeerConnection as unknown as typeof RTCPeerConnection,
        customSignalingFetch: mockSignalFetch,
        signalingPollIntervalMs: 60_000,
      });

      await new Promise((r) => setTimeout(r, 15));
      await tabletRegistry.pollStationSignalingOnce('station-2');
      await new Promise((r) => setTimeout(r, 15));
      await mobileSender.pollSignalingRelayOnce();

      expect(tabletRegistry.getStationRtcState('station-2')).toBe('connected');
      expect(mobileSender.getPhase()).toBe('streaming');
      expect(receivedTabletIce.length).toBeGreaterThanOrEqual(1);

      mobileSender.dispose();
      tabletRegistry.disposeAll();
    } finally {
      Object.defineProperty(globalThis, 'BroadcastChannel', {
        configurable: true,
        writable: true,
        value: savedBC,
      });
    }
  });

  it('compares session-over-session station balance deltas in ClassBinderView history tab and injects priority cue into Workbench draft', async () => {
    window.localStorage.clear();

    const makeReport = (iso: string, score1: number, score2: number) =>
      buildGroupSessionObservationReport({
        accumulator: createEmptyGroupSessionAccumulator(iso),
        latestEvaluation: {
          stations: [
            {
              stationId: 'station-1',
              stationLabelKo: '1번 기구',
              apparatusLabelKo: '리포머',
              sourceKind: 'webrtc-remote',
              balanceScore: score1,
              shoulderTiltDeg: 1.5,
              pelvisTiltDeg: 1.4,
              leftHipAngleDeg: 95,
              rightHipAngleDeg: 96,
              hipSymmetryDeltaDeg: 1.8,
              kneeSymmetryTiltDeg: 1.1,
              midlineOffsetPct: 1.2,
              spineVerticalDeg: 2.0,
              ribPelvisStackDeltaDeg: 1.1,
              airGestureRaised: false,
              statusLevel: 'balanced',
              priorityScore: 100 - score1,
              isFocusStation: false,
              primaryCueKo: '안정 유지',
            },
            {
              stationId: 'station-2',
              stationLabelKo: '2번 기구',
              apparatusLabelKo: '리포머',
              sourceKind: 'webrtc-remote',
              balanceScore: score2,
              shoulderTiltDeg: 4.8,
              pelvisTiltDeg: 4.6,
              leftHipAngleDeg: 88,
              rightHipAngleDeg: 97,
              hipSymmetryDeltaDeg: 8.5,
              kneeSymmetryTiltDeg: 3.1,
              midlineOffsetPct: 3.4,
              spineVerticalDeg: 4.2,
              ribPelvisStackDeltaDeg: 3.4,
              airGestureRaised: false,
              statusLevel: 'noticeable-shift',
              priorityScore: 100 - score2,
              isFocusStation: true,
              primaryCueKo: '골반 수평 정렬 관찰',
            },
          ],
          focusStationId: 'station-2',
          avgBalanceScore: (score1 + score2) / 2,
          maxHipSymmetryDeltaDeg: 8.5,
          groupSymmetrySpreadPt: Math.abs(score1 - score2),
          workgroupCount: 1,
          backend: 'webgpu-compute-64',
          elapsedMs: 0.4,
        },
        exerciseNameKo: '풋워크 패러렐',
        layoutCount: 2,
        now: new Date(iso),
      });

    const repEarlier = makeReport('2026-12-10T02:00:00.000Z', 82, 74);
    const repLater = makeReport('2026-12-12T02:00:00.000Z', 86, 83);
    saveGroupObservationToLocalHistory(repEarlier);
    saveGroupObservationToLocalHistory(repLater);

    usePilatesStore.setState({
      activeSteps: [
        {
          kind: 'exercise',
          stepId: 'step-obs-bridge-1',
          order: 1,
          exerciseId: INITIAL_EXERCISES[0]!.id,
          blockCategory: 'warmup',
          selectedLayer: 'standard',
          durationMin: 5,
          explanationSec: 20,
          transitionSec: 15,
          instructorNote: '',
        },
      ],
    });

    const { unmount } = render(<ClassBinderView view="history" onOpenLogModal={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId('binder-group-observation-history-panel')).toBeInTheDocument();
      expect(screen.getByTestId('binder-obs-kpi-station-2')).toHaveTextContent('+9.0점');
      expect(
        screen.getByTestId(`binder-obs-overall-delta-${repLater.id}`),
      ).toHaveTextContent('+6.5점');
    });

    fireEvent.click(screen.getByTestId('binder-obs-station-tab-station-2'));
    expect(
      screen.queryByTestId(`binder-obs-row-${repLater.id}-station-1`),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId(`binder-obs-row-${repLater.id}-station-2`)).toHaveTextContent(
      '+9.0점',
    );

    fireEvent.click(screen.getByTestId(`binder-obs-apply-workbench-${repLater.id}`));
    const updatedNote = usePilatesStore.getState().activeSteps[0]?.instructorNote ?? '';
    expect(updatedNote).toContain('그룹 정렬 관찰');
    expect(updatedNote).toContain('2번 기구');

    unmount();
    window.localStorage.clear();
  });
});
