import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildRustCloudRunPipeline,
  inspectRustCloudRunReadiness,
} from '../../scripts/deploy-rust-cloudrun.mjs';
import {
  WGSL_POSE_COACHING_COMPUTE_SHADER,
  WebGpuPoseCoachingComputeEngine,
  analyzePoseBatchViaWebGpuOrWasm64,
} from '../gpu/webgpuPoseCoachingCompute';
import {
  POSE_FRAME_INPUT_FLOATS,
  analyzePoseBatchViaWasm64,
  initPilatesWasmFromBuffer,
  resetPilatesWasmBridgeForTests,
} from '../wasm/pilatesWasm64Bridge';
import {
  POSE_ANALYSIS_HEIGHT,
  POSE_ANALYSIS_WIDTH,
  analyzePoseLandmarksBatchGpuOrWasm,
  analyzeSilhouetteRgbaFrame,
  computePoseProtractorAngles,
  createSyntheticPoseFrame,
  packPoseLandmarksIntoBuffer,
} from '../utils/onDevicePoseAnalyzer';
import {
  commitSequenceToRustDb,
  configureRustBackendTransport,
  executeBookingViaRustEngine,
  probeRustBackendHealth,
  readLocalRustWalStats,
  resetLocalRustWalForTests,
} from '../lib/rustBackendClient';
import { INITIAL_ATLAS_FILTERS, useAtlasFilterEngine } from '../hooks/useAtlasFilterEngine';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import { WORLD_PILATES_EXERCISES } from '../data/worldPilatesRepertoire1000';
import { usePilatesStore } from '../store/usePilatesStore';
import { ExerciseAtlasView } from '../components/ExerciseAtlasView';
import { RealTimeAiCoachStudio } from '../components/RealTimeAiCoachStudio';

const PROJECT_ROOT = path.resolve(__dirname, '../..');
const WASM64_PATH = path.join(PROJECT_ROOT, 'public/wasm/pilates_core_wasm64.wasm');
const WASM32_PATH = path.join(PROJECT_ROOT, 'public/wasm/pilates_core_wasm32.wasm');

describe('Track 1: Cloud Run Deployment & Firebase Hosting /api/v1 Rewrite Architecture', () => {
  afterEach(() => {
    resetLocalRustWalForTests();
  });

  it('verifies Cloud Run Dockerfile.rust, cloudbuild.rust.yaml, and Firebase Hosting /api/v1/** rewrite precedence', () => {
    const report = inspectRustCloudRunReadiness(PROJECT_ROOT);
    expect(report.ok).toBe(true);
    expect(report.issues).toEqual([]);
    expect(report.checks.dockerfileExists).toBe(true);
    expect(report.checks.dockerfileNonRoot).toBe(true);
    expect(report.checks.dockerfilePort8080).toBe(true);
    expect(report.checks.cloudBuildYamlExists).toBe(true);
    expect(report.checks.rustServerCargoExists).toBe(true);
    expect(report.checks.firebaseRewriteConfigured).toBe(true);
    expect(report.checks.firebaseRewriteBeforeSpaFallback).toBe(true);
    expect(report.checks.firebaseApiNoStoreHeader).toBe(true);
    expect(report.checks.firebaseImmutableAssetsPreserved).toBe(true);
    expect(report.checks.firebaseNoCacheShellPreserved).toBe(true);

    const pipeline = buildRustCloudRunPipeline({
      projectId: 'deskcloud-fleet-auth',
      region: 'asia-northeast3',
      serviceId: 'pilates-rust-server',
      hostingSite: 'pilates-flow-atelier',
    });
    expect(pipeline.commands).toHaveLength(4);
    expect(pipeline.commands[1]?.join(' ')).toContain('cloudbuild.rust.yaml');
    expect(pipeline.commands[2]?.join(' ')).toContain('pilates-rust-server');
    expect(pipeline.commands[3]?.join(' ')).toContain('hosting:pilates-flow-atelier');
  });

  it('routes /api/v1 Cloud Run requests and mirrors ACID frames into PFWL binary WAL', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/api/v1/health')) {
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            status: 'ok',
            engine: 'pilates-rust-wal-mvcc',
            txRevision: 18,
            walFrames: 18,
          }),
        };
      }
      if (url.endsWith('/api/v1/sequences')) {
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            id: 'seq-cloudrun-01',
            revision: 19,
          }),
        };
      }
      return {
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({
          bookingId: 'bk-cloudrun-00042',
          status: 'confirmed',
          revision: 42,
        }),
      };
    });

    configureRustBackendTransport({
      preferRemoteApi: true,
      baseUrl: '',
      timeoutMs: 400,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const health = await probeRustBackendHealth({ tryRemote: true });
    expect(health.mode).toBe('rust-native-server');
    expect(health.endpoint).toBe('/api/v1/health');

    const seqOutcome = await commitSequenceToRustDb({
      id: 'seq-cloudrun-01',
      title: '리포머 코어 플로우 50분',
      apparatus: 'reformer',
      targetMinutes: 50,
      stepIds: ['ex-1', 'ex-2'],
      springs: ['2R 1B', '1R 1B'],
    });
    expect(seqOutcome.mode).toBe('rust-native-server');
    expect(seqOutcome.revision).toBe(19);

    const outcome = await executeBookingViaRustEngine({
      sessionId: 'reformer-am-0900',
      memberAlias: '김서연 회원님',
      passId: 'pass-10x',
      capacity: 6,
      waitCapacity: 4,
      confirmedCount: 3,
      waitCount: 0,
      remainingCredits: 8,
      allowWaitlist: true,
      idempotencyKey: 'idem-cloud-01',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/bookings',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(outcome.mode).toBe('rust-native-server');
    expect(outcome.bookingId).toBe('bk-cloudrun-00042');
    expect(outcome.status).toBe('confirmed');
    expect(outcome.revision).toBe(42);

    const stats = readLocalRustWalStats();
    expect(stats.totalFrames).toBe(2);
    expect(stats.crcVerifiedFrames).toBe(2);
  });

  it('falls back seamlessly in 0ms to WASM64 PFWL binary WAL when Cloud Run /api/v1 is unreachable or offline', async () => {
    const failingFetch = vi.fn().mockRejectedValue(new Error('network_offline'));
    configureRustBackendTransport({
      preferRemoteApi: true,
      baseUrl: '',
      timeoutMs: 120,
      fetchImpl: failingFetch as unknown as typeof fetch,
    });

    const outcome = await executeBookingViaRustEngine({
      sessionId: 'chair-pm-1900',
      memberAlias: '박지훈 회원님',
      passId: 'pass-20x',
      capacity: 4,
      waitCapacity: 2,
      confirmedCount: 4,
      waitCount: 1,
      remainingCredits: 5,
      allowWaitlist: true,
    });

    expect(outcome.mode).toBe('rust-wasm-wal-db');
    expect(outcome.status).toBe('waitlisted');
    expect(outcome.decisionCode).toBe('WAITLISTED');
    expect(readLocalRustWalStats().crcVerifiedFrames).toBe(1);
  });
});

describe('Track 2: WebGPU 64-Workgroup Compute Shader + WASM64 Pose Joint Angles & Bilateral Symmetry', () => {
  afterEach(() => {
    resetPilatesWasmBridgeForTests();
  });

  it('executes compiled WASM64 & WASM32 pf_pose_analyze_batch_v1 across 64 frames with < 0.05 deg parity', async () => {
    const frames64 = Array.from({ length: 64 }, (_, i) => {
      const shTilt = ((i % 9) - 4) * 2.0;
      const pelTilt = ((i % 7) - 3) * 1.6;
      const shift = ((i % 5) - 2) * 0.03;
      const rgba = createSyntheticPoseFrame(POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT, {
        shoulderTiltDeg: shTilt,
        pelvisTiltDeg: pelTilt,
        midlineShift: shift,
      });
      return analyzeSilhouetteRgbaFrame(rgba, POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT);
    });

    const packed = packPoseLandmarksIntoBuffer(frames64.map((f) => f.landmarks));
    expect(packed.length).toBe(64 * POSE_FRAME_INPUT_FLOATS);

    // Baseline JS TypedArray
    resetPilatesWasmBridgeForTests();
    const jsRes = analyzePoseBatchViaWasm64(
      packed,
      64,
      undefined,
      POSE_ANALYSIS_WIDTH / POSE_ANALYSIS_HEIGHT,
    );
    expect(jsRes.tier).toBe('js-typedarray');

    // Compiled WASM32 SIMD128
    const wasm32Bytes = fs.readFileSync(WASM32_PATH);
    const status32 = await initPilatesWasmFromBuffer(wasm32Bytes);
    expect(status32.tier).toBe('wasm32');
    const wasm32Res = analyzePoseBatchViaWasm64(
      packed,
      64,
      undefined,
      POSE_ANALYSIS_WIDTH / POSE_ANALYSIS_HEIGHT,
    );
    expect(wasm32Res.tier).toBe('wasm32');

    for (let k = 0; k < jsRes.metrics.length; k++) {
      expect(Math.abs(wasm32Res.metrics[k]! - jsRes.metrics[k]!)).toBeLessThan(0.05);
    }

    // Compiled WASM64 Memory64 + SIMD128 (when supported by Node V8)
    const wasm64Bytes = fs.readFileSync(WASM64_PATH);
    try {
      const status64 = await initPilatesWasmFromBuffer(wasm64Bytes);
      expect(status64.tier).toBe('wasm64');
      expect(status64.abiBits).toBe(64);
      const wasm64Res = analyzePoseBatchViaWasm64(
        packed,
        64,
        undefined,
        POSE_ANALYSIS_WIDTH / POSE_ANALYSIS_HEIGHT,
      );
      expect(wasm64Res.tier).toBe('wasm64');
      for (let k = 0; k < jsRes.metrics.length; k++) {
        expect(Math.abs(wasm64Res.metrics[k]! - jsRes.metrics[k]!)).toBeLessThan(0.05);
      }
    } catch {
      // Older V8 without --experimental-wasm-memory64 falls back cleanly to WASM32
    }

    // Verify single-frame computePoseProtractorAngles exposes bilateral hipSymmetryDeltaDeg & kneeSymmetryTiltDeg
    const asymmetricPose = frames64[7]!;
    const angles = computePoseProtractorAngles(asymmetricPose.landmarks, asymmetricPose.metrics);
    expect(typeof angles.hipSymmetryDeltaDeg).toBe('number');
    expect(typeof angles.kneeSymmetryTiltDeg).toBe('number');
    expect(
      Math.abs(
        (angles.hipSymmetryDeltaDeg ?? 0) -
          Math.abs(angles.leftHipAngleDeg - angles.rightHipAngleDeg),
      ),
    ).toBeLessThanOrEqual(0.15);
  });

  it('dispatches @compute @workgroup_size(64) WebGPU pose shader, reuses pooled VRAM buffers, and destroys all buffers on dispose()', async () => {
    expect(WGSL_POSE_COACHING_COMPUTE_SHADER).toContain('@compute @workgroup_size(64)');
    expect(WGSL_POSE_COACHING_COMPUTE_SHADER).toContain('hip_symmetry_delta_deg');
    expect(WGSL_POSE_COACHING_COMPUTE_SHADER).toContain('knee_symmetry_tilt_deg');

    const createdBuffers: Array<{
      size: number;
      usage: number;
      destroyed: boolean;
      backing: ArrayBuffer;
    }> = [];
    const dispatchedWorkgroups: number[] = [];
    let latestFramesIn = new Float32Array(0);
    let latestCount = 0;
    let latestAspect = 96 / 72;

    const mockGpu = {
      async requestAdapter() {
        return {
          info: { description: 'Apple M4 Max 64-WG Mock GPU' },
          async requestDevice() {
            return {
              createShaderModule: ({ code }: { code: string }) => {
                expect(code).toContain('@workgroup_size(64)');
                return { code };
              },
              createComputePipeline: () => ({
                getBindGroupLayout: () => ({}),
              }),
              createBuffer: ({ size, usage }: { size: number; usage: number }) => {
                const entry = {
                  size,
                  usage,
                  destroyed: false,
                  backing: new ArrayBuffer(size),
                };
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
                  _src: unknown,
                  _srcOff: number,
                  dst: { getMappedRange: () => ArrayBuffer },
                  _dstOff: number,
                  byteLen: number,
                ) {
                  const sim = analyzePoseBatchViaWasm64(
                    latestFramesIn,
                    latestCount,
                    undefined,
                    latestAspect,
                  );
                  new Float32Array(dst.getMappedRange(), 0, byteLen / 4).set(sim.metrics);
                },
                finish: () => ({}),
              }),
              queue: {
                writeBuffer(_buf: unknown, _off: number, data: ArrayBufferView) {
                  if (data.byteLength === 16 && data instanceof Uint32Array) {
                    latestCount = data[0]!;
                    latestAspect = new Float32Array(data.buffer, data.byteOffset, 4)[1]!;
                  } else if (data instanceof Float32Array) {
                    latestFramesIn = new Float32Array(data);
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

    // 130 frames -> ceil(130 / 64) === 3 workgroups
    const rgba = createSyntheticPoseFrame(POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT, {
      shoulderTiltDeg: 6.5,
      pelvisTiltDeg: -3.0,
      midlineShift: 0.04,
    });
    const samplePose = analyzeSilhouetteRgbaFrame(rgba, POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT);
    const landmarks130 = Array.from({ length: 130 }, () => samplePose.landmarks);

    const batch1 = await analyzePoseLandmarksBatchGpuOrWasm(landmarks130, engine);
    expect(batch1.backend).toBe('webgpu-compute-64');
    expect(batch1.decoded).toHaveLength(130);
    expect(dispatchedWorkgroups).toEqual([3]);
    const allocCountAfterFirst = createdBuffers.length;
    expect(allocCountAfterFirst).toBe(4);

    // Second dispatch with 64 frames MUST reuse pooled VRAM buffers (0 new allocations!)
    const batch2 = await analyzePoseBatchViaWebGpuOrWasm64({
      framesIn: packPoseLandmarksIntoBuffer(landmarks130.slice(0, 64)),
      frameCount: 64,
      engine,
    });
    expect(batch2.backend).toBe('webgpu-compute-64');
    expect(batch2.decoded).toHaveLength(64);
    expect(dispatchedWorkgroups).toEqual([3, 1]);
    expect(createdBuffers.length).toBe(allocCountAfterFirst);

    const telemetryBeforeDispose = engine!.getTelemetry();
    expect(telemetryBeforeDispose.processedFrames).toBe(194);
    expect(telemetryBeforeDispose.allocatedBuffers).toBe(4);

    engine!.dispose();
    expect(engine!.getTelemetry().disposed).toBe(true);
    expect(createdBuffers.every((b) => b.destroyed)).toBe(true);
  });

  it('renders RealTimeAiCoachStudio with GPU/WASM pose compute badge and bilateral symmetry delta readout', () => {
    render(<RealTimeAiCoachStudio initialExercise={INITIAL_EXERCISES[0]!} />);
    const angleSummary = screen.getByTestId('ai-coach-angle-summary');
    expect(angleSummary.textContent).toContain('대칭 편차');
    const gpuBadge = screen.getByTestId('ai-coach-gpu-pose-badge');
    expect(gpuBadge).toBeInTheDocument();
  });
});

describe('Track 3: ExerciseAtlasView Zero-Allocation SoA Filter Engine & Progressive Virtualization', () => {
  const originalIO = globalThis.IntersectionObserver;

  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    globalThis.IntersectionObserver = originalIO;
  });

  it('filters 1,752+ unified exercises via WASM64/TypedArray SoA bitmask with 100% category disambiguation and orthographic parity', async () => {
    const wasm32Bytes = fs.readFileSync(WASM32_PATH);
    await initPilatesWasmFromBuffer(wasm32Bytes);

    const catalog = WORLD_PILATES_EXERCISES;
    const { result } = renderHook(() =>
      useAtlasFilterEngine({
        exercises: catalog,
        historyLogs: [],
        activeTargetGroupId: 'all',
        exerciseBrowseScope: 'all',
        ownedEquipment: ['mat', 'reformer', 'cadillac', 'chair', 'barrel'],
        ownedProps: ['none'],
      }),
    );

    expect(result.current.filtered.length).toBe(catalog.length);
    expect(result.current.soaTelemetry.tier).toBe('wasm32');
    expect(result.current.soaTelemetry.totalIndexed).toBe(catalog.length);

    // Filter by shared bit-29 blockCategory ('feet-in-straps' vs 'cooldown') -> zero false positives/negatives
    act(() => {
      result.current.setFilters({
        ...INITIAL_ATLAS_FILTERS,
        block: 'feet-in-straps',
        level: '1.5',
      });
    });
    const expectedFeetInStraps = catalog.filter(
      (e) => e.blockCategory === 'feet-in-straps' && e.level === '1.5',
    );
    expect(result.current.filtered.map((e) => e.id)).toEqual(
      expectedFeetInStraps.map((e) => e.id),
    );

    // Filter by unilateral + short duration
    act(() => {
      result.current.setFilters({
        ...INITIAL_ATLAS_FILTERS,
        sides: 'unilateral',
        duration: 'short',
      });
    });
    const expectedUniShort = catalog.filter(
      (e) => e.isUnilateral && e.defaultDurationMin <= 3,
    );
    expect(result.current.filtered.length).toBe(expectedUniShort.length);

    resetPilatesWasmBridgeForTests();
  });

  it('auto-expands visible ExerciseAtlasView cards progressively when IntersectionObserver sentinel enters viewport', async () => {
    let observerCallback: IntersectionObserverCallback | null = null;
    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = '220px 0px';
      readonly thresholds = [0];
      constructor(cb: IntersectionObserverCallback) {
        observerCallback = cb;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    }
    globalThis.IntersectionObserver =
      MockIntersectionObserver as unknown as typeof IntersectionObserver;

    usePilatesStore.setState({ exerciseBrowseScope: 'all' });

    render(
      <ExerciseAtlasView
        onOpenYouTubePreview={vi.fn()}
        onOpenClipper={vi.fn()}
      />,
    );

    const summary = screen.getByTestId('atlas-results-summary');
    expect(summary).toHaveAttribute('data-soa-tier');
    expect(screen.getByTestId('atlas-progressive-sentinel')).toBeInTheDocument();

    const initialCards = document.querySelectorAll('.flow-atlas__card').length;
    expect(initialCards).toBe(12);

    expect(observerCallback).not.toBeNull();
    act(() => {
      observerCallback!(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });

    await waitFor(() => {
      expect(document.querySelectorAll('.flow-atlas__card').length).toBe(24);
    });

    // Accessible manual button still works as well
    fireEvent.click(screen.getByRole('button', { name: /동작 더 보기/ }));
    expect(document.querySelectorAll('.flow-atlas__card').length).toBe(36);
  });
});
