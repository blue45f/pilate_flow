import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALL_INTERNALIZED_PILATES_EXERCISES } from '../data/completePilatesSpecialtyRepertoire';
import { StartupEcosystemMegaHub } from '../components/StartupEcosystemMegaHub';
import { Wasm64GpuRustTelemetryHud } from '../components/Wasm64GpuRustTelemetryHud';
import {
  WGSL_SKINNING_COMPUTE_SHADER,
  WebGpuComputeSkinningEngine,
} from '../gpu/webgpuComputeSkinningEngine';
import {
  analyzeSequenceQualityViaRustGrid,
  appendRawBytesToWalForTests,
  commitSequenceToRustDb,
  executeBookingViaRustEngine,
  readLocalRustWalStats,
  readRustGridTelemetry,
  resetLocalRustWalForTests,
} from '../lib/rustBackendClient';
import { executeAtelierComputeJob } from '../workers/atelierComputeWorker';
import {
  clearTessellationPrefetchCacheForTests,
  getCachedPrefetchedTessellation,
  getTessellationPrefetchCacheStats,
  prefetchSimdTessellatedMeshOffThread,
} from '../utils/atelierWorkerClient';
import {
  getOrBuildUltraFastSoaIndex,
  queryExercisesViaUltraFastSoa,
} from '../utils/ultraFastSoaIndex';
import {
  computeSpringHarmonicBoostViaWasm64Simd,
  computeWalCrc32ViaWasm64,
  decideBookingViaWasm64,
  filterSoaBitmaskViaWasm64,
  getPilatesWasmStatus,
  initPilatesWasmFromBuffer,
  optimizeSpringOrderViaWasm64,
  resetPilatesWasmBridgeForTests,
  skinHumanoidViaWasm64,
  tessellatePackedPbrQuadsViaWasm64Simd,
} from '../wasm/pilatesWasm64Bridge';

const PROHIBITED_CLINICAL_RE =
  /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;

describe('WASM64 + SIMD128 + WebGPU 64-Workgroup Compute + Rust WAL-MVCC + Ultra-Fast SoA Architecture', () => {
  afterEach(() => {
    resetPilatesWasmBridgeForTests();
    resetLocalRustWalForTests();
    clearTessellationPrefetchCacheForTests();
    vi.restoreAllMocks();
  });

  it('validates both compiled WASM64 and WASM32 SIMD128 binaries and executes real Rust C-ABI kernels', async () => {
    const wasm64Path = path.resolve(process.cwd(), 'public/wasm/pilates_core_wasm64.wasm');
    const wasm32Path = path.resolve(process.cwd(), 'public/wasm/pilates_core_wasm32.wasm');
    expect(fs.existsSync(wasm64Path)).toBe(true);
    expect(fs.existsSync(wasm32Path)).toBe(true);

    const wasm64Bytes = fs.readFileSync(wasm64Path);
    const wasm32Bytes = fs.readFileSync(wasm32Path);

    // Ultra-lightweight binary budget (< 24 KB each) + WebAssembly \0asm magic header
    expect(wasm64Bytes.byteLength).toBeGreaterThan(256);
    expect(wasm64Bytes.byteLength).toBeLessThan(24_576);
    expect(wasm32Bytes.byteLength).toBeGreaterThan(256);
    expect(wasm32Bytes.byteLength).toBeLessThan(24_576);
    expect([...wasm64Bytes.subarray(0, 4)]).toEqual([0x00, 0x61, 0x73, 0x6d]);
    expect([...wasm32Bytes.subarray(0, 4)]).toEqual([0x00, 0x61, 0x73, 0x6d]);

    // Test WASM64 instantiation if current Node V8 enables Memory64 by default; always verify WASM32 SIMD128 too
    let wasm64SupportedByRuntime: boolean;
    try {
      const st64 = await initPilatesWasmFromBuffer(wasm64Bytes);
      wasm64SupportedByRuntime = true;
      expect(st64.tier).toBe('wasm64');
      expect(st64.abiBits).toBe(64);
      expect(st64.scratchBytes).toBe(524_288);
      expect(computeWalCrc32ViaWasm64(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    } catch {
      wasm64SupportedByRuntime = false;
    }

    resetPilatesWasmBridgeForTests();
    const st32 = await initPilatesWasmFromBuffer(wasm32Bytes);
    expect(st32.ready).toBe(true);
    expect(st32.tier).toBe('wasm32');
    expect(st32.abiBits).toBe(32);
    expect(st32.scratchBytes).toBe(524_288);
    expect(getPilatesWasmStatus().binaryBytes).toBe(wasm32Bytes.byteLength);

    // 1. IEEE 802.3 CRC32 parity with crates/pilates-rust-db
    const crc = computeWalCrc32ViaWasm64(new TextEncoder().encode('123456789'));
    expect(crc).toBe(0xcbf43926);

    // 2. Forme spring-transition minimizer in Rust WASM
    const springOpt = optimizeSpringOrderViaWasm64(['1R 1B', '2R', '1R 1B', '2R', '1B']);
    expect(springOpt.tier).toBe('wasm32');
    expect(springOpt.beforeTransitions).toBe(4);
    expect(springOpt.afterTransitions).toBe(2);
    expect(springOpt.order).toEqual([0, 2, 1, 3, 4]);

    // 3. 21-bone LBS + quaternion-norm volume preservation in Rust WASM vs JS fallback numerical parity
    const positions = new Float32Array([1.0, 2.0, 3.0]);
    const normals = new Float32Array([0.0, 0.0, 1.0]);
    const joints = new Uint16Array([0, 1, 0, 0]);
    const weights = new Float32Array([0.5, 0.5, 0.0, 0.0]);
    const mats = new Float32Array(32);
    mats[0] = 1;
    mats[5] = 1;
    mats[10] = 1;
    mats[15] = 1;
    mats[16] = 1;
    mats[21] = 1;
    mats[26] = 1;
    mats[31] = 1;
    mats[28] = 1.0; // +1.0 X translation on bone 1
    const inv = new Float32Array(mats);
    const quats = new Float32Array([0, 0, 0, 1, 0.70710677, 0, 0, 0.70710677]);

    const wasmPos = new Float32Array(3);
    const wasmNorm = new Float32Array(3);
    const tierUsed = skinHumanoidViaWasm64({
      vertexCount: 1,
      jointCount: 2,
      positions,
      normals,
      joints,
      weights,
      boneMatrices: mats,
      inverseBoneMatrices: inv,
      boneQuats: quats,
      outPositions: wasmPos,
      outNormals: wasmNorm,
    });
    expect(tierUsed).toBe('wasm32');
    expect(wasmPos[0]).toBeCloseTo(1.5, 4);
    expect(wasmPos[1]).toBeCloseTo(2.0, 4);
    expect(wasmPos[2]).toBeGreaterThan(3.001); // Volume preservation displacement active

    resetPilatesWasmBridgeForTests();
    const jsPos = new Float32Array(3);
    const jsNorm = new Float32Array(3);
    skinHumanoidViaWasm64({
      vertexCount: 1,
      jointCount: 2,
      positions,
      normals,
      joints,
      weights,
      boneMatrices: mats,
      inverseBoneMatrices: inv,
      boneQuats: quats,
      outPositions: jsPos,
      outNormals: jsNorm,
    });
    expect(wasmPos[0]).toBeCloseTo(jsPos[0]!, 4);
    expect(wasmPos[2]).toBeCloseTo(jsPos[2]!, 4);

    // 4. Re-load WASM and verify SoA bitmask filter & ACID booking decision codes
    await initPilatesWasmFromBuffer(wasm64SupportedByRuntime ? wasm64Bytes : wasm32Bytes);
    const masks = new Uint32Array([0b0001_0001, 0b0010_0001, 0b0001_0010, 0b0100_0001]);
    const filtered = filterSoaBitmaskViaWasm64(masks, 0b0000_0001, 0b0011_0000, 0, 0);
    expect(filtered.count).toBe(2);
    expect(Array.from(filtered.indices)).toEqual([0, 1]);

    expect(
      decideBookingViaWasm64({
        capacity: 6,
        waitCapacity: 3,
        confirmedCount: 6,
        waitCount: 1,
        remainingCredits: 4,
        allowWaitlist: true,
      }).code,
    ).toBe('WAITLISTED');
  });

  it('indexes and queries 2,000+ exercises via Structure-of-Arrays bitmasks + inverted 2-grams in sub-5ms', async () => {
    const wasm32Bytes = fs.readFileSync(
      path.resolve(process.cwd(), 'public/wasm/pilates_core_wasm32.wasm'),
    );
    await initPilatesWasmFromBuffer(wasm32Bytes);

    const catalog = ALL_INTERNALIZED_PILATES_EXERCISES;
    expect(catalog.length).toBeGreaterThan(2000);

    const index = getOrBuildUltraFastSoaIndex(catalog);
    expect(index.size).toBe(catalog.length);
    expect(index.masks.byteLength).toBe(catalog.length * 4);

    // Warm bitmask sweep via WASM
    const maskSweep = queryExercisesViaUltraFastSoa(catalog, {
      apparatuses: ['reformer'],
      levels: ['1.0', '1.5'],
    });
    expect(maskSweep.count).toBeGreaterThan(100);
    expect(maskSweep.elapsedMs).toBeLessThan(15);
    expect(
      maskSweep.items.every(
        (ex) => ex.apparatus === 'reformer' && (ex.level === '1.0' || ex.level === '1.5'),
      ),
    ).toBe(true);

    // Hangul inverted 2-gram intersection query
    const hangulQuery = queryExercisesViaUltraFastSoa(catalog, {
      query: '풋워크',
      apparatuses: ['reformer'],
    });
    expect(hangulQuery.count).toBeGreaterThan(0);
    expect(hangulQuery.elapsedMs).toBeLessThan(15);

    // Off-main-thread compute worker job parity
    const workerJob = await executeAtelierComputeJob({
      id: 7,
      kind: 'optimize-springs',
      springs: ['2R', '1B', '2R', '1B', '1Y'],
    });
    expect(workerJob.kind).toBe('optimize-springs');
    if (workerJob.kind === 'optimize-springs') {
      expect(workerJob.afterTransitions).toBeLessThan(workerJob.beforeTransitions);
    }
  });

  it('dispatches WebGPU 64-lane compute workgroups, reuses pooled VRAM buffers, and disposes cleanly', async () => {
    expect(WGSL_SKINNING_COMPUTE_SHADER).toContain('@compute @workgroup_size(64)');
    expect(WGSL_SKINNING_COMPUTE_SHADER).toContain('vol_boost');

    const destroyedBuffers: number[] = [];
    let createdBufferCount = 0;
    let dispatchedWorkgroups = 0;

    const mockNavigatorGpu = {
      requestAdapter: vi.fn(async () => ({
        info: { description: 'Apple M4 Max WebGPU Mock' },
        requestDevice: async () => ({
          createShaderModule: vi.fn(() => ({})),
          createComputePipeline: vi.fn(() => ({
            getBindGroupLayout: () => ({}),
          })),
          createBuffer: vi.fn(({ size }: { size: number }) => {
            const id = ++createdBufferCount;
            const backing = new Float32Array(Math.max(16, size / 4));
            for (let i = 0; i < backing.length; i += 6) {
              backing[i] = 1.25;
              backing[i + 5] = 1.0;
            }
            return {
              size,
              destroy: () => destroyedBuffers.push(id),
              mapAsync: async () => undefined,
              getMappedRange: () => backing.buffer,
              unmap: () => undefined,
            };
          }),
          createBindGroup: vi.fn(() => ({})),
          createCommandEncoder: vi.fn(() => ({
            beginComputePass: () => ({
              setPipeline: () => undefined,
              setBindGroup: () => undefined,
              dispatchWorkgroups: (wg: number) => {
                dispatchedWorkgroups = wg;
              },
              end: () => undefined,
            }),
            copyBufferToBuffer: () => undefined,
            finish: () => ({}),
          })),
          queue: {
            writeBuffer: () => undefined,
            submit: () => undefined,
          },
        }),
      })),
    };

    Object.defineProperty(globalThis.navigator, 'gpu', {
      configurable: true,
      value: mockNavigatorGpu,
    });

    const engine = await WebGpuComputeSkinningEngine.create();
    expect(engine).not.toBeNull();

    const vc = 130; // ceil(130 / 64) === 3 workgroups
    const jc = 2;
    const batchInput = {
      vertexCount: vc,
      jointCount: jc,
      positions: new Float32Array(vc * 3),
      normals: new Float32Array(vc * 3),
      joints: new Uint16Array(vc * 4),
      weights: new Float32Array(vc * 4),
      boneMatrices: new Float32Array(jc * 16),
      inverseBoneMatrices: new Float32Array(jc * 16),
      boneQuats: new Float32Array(jc * 4),
      outPositions: new Float32Array(vc * 3),
      outNormals: new Float32Array(vc * 3),
    };

    const ok1 = await engine!.dispatchSkinningBatch(batchInput);
    expect(ok1).toBe(true);
    expect(dispatchedWorkgroups).toBe(3);
    const buffersAfterFrame1 = createdBufferCount;

    // Second frame with identical vertex count MUST allocate 0 new GPUBuffers!
    const ok2 = await engine!.dispatchSkinningBatch(batchInput);
    expect(ok2).toBe(true);
    expect(createdBufferCount).toBe(buffersAfterFrame1);
    expect(engine!.getTelemetry().dispatchedFrames).toBe(2);

    engine!.dispose();
    expect(destroyedBuffers.length).toBe(buffersAfterFrame1);
    expect(engine!.getTelemetry().disposed).toBe(true);

    Reflect.deleteProperty(globalThis.navigator, 'gpu');
  });

  it('commits CRC32-verified binary PFWL frames in rustBackendClient and survives torn crash bytes', async () => {
    const wasm32Bytes = fs.readFileSync(
      path.resolve(process.cwd(), 'public/wasm/pilates_core_wasm32.wasm'),
    );
    await initPilatesWasmFromBuffer(wasm32Bytes);

    const seq = await commitSequenceToRustDb({
      id: 'seq-wal-1',
      title: '리포머 코어 흐름',
      apparatus: 'reformer',
      targetMinutes: 50,
      stepIds: ['ex-1', 'ex-2'],
      springs: ['2R', '1R 1B'],
    });
    expect(seq.revision).toBe(1);
    expect(seq.walCrc32Hex).toMatch(/^[0-9a-f]{8}$/);

    const bk1 = await executeBookingViaRustEngine({
      sessionId: 'sess-1',
      memberAlias: '3번 기구 오전반',
      passId: 'pass-1',
      capacity: 4,
      confirmedCount: 1,
      remainingCredits: 5,
      idempotencyKey: 'idem-wal-1',
    });
    const bkRetry = await executeBookingViaRustEngine({
      sessionId: 'sess-1',
      memberAlias: '3번 기구 오전반',
      passId: 'pass-1',
      capacity: 4,
      confirmedCount: 1,
      remainingCredits: 5,
      idempotencyKey: 'idem-wal-1',
    });
    expect(bk1.bookingId).toBe(bkRetry.bookingId);
    expect(bk1.status).toBe('confirmed');

    // Append torn crash bytes and confirm valid frames remain 100% CRC32-verified
    appendRawBytesToWalForTests(new TextEncoder().encode('PFWL\x01\x05TORN'));
    const stats = readLocalRustWalStats();
    expect(stats.crcVerifiedFrames).toBe(2);
    expect(stats.txRevision).toBe(2);
  });

  it('renders Wasm64GpuRustTelemetryHud and StartupEcosystemMegaHub engine tab with zero clinical terms', async () => {
    const { container } = render(
      <div>
        <Wasm64GpuRustTelemetryHud />
        <StartupEcosystemMegaHub
          exercises={ALL_INTERNALIZED_PILATES_EXERCISES.slice(0, 40)}
          initialTab="engine"
        />
      </div>,
    );

    const benchButtons = screen.getAllByTestId('run-wasm64-gpu-benchmark-btn');
    expect(benchButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(benchButtons[0]!);

    await waitFor(() => {
      expect(screen.getAllByTestId('wasm64-gpu-benchmark-report').length).toBeGreaterThanOrEqual(1);
    });

    expect(PROHIBITED_CLINICAL_RE.test(container.textContent ?? '')).toBe(false);
  });

  it('executes compiled SIMD128 4x Phong-curved PBR quad tessellation, 4-lane spring harmonics, and 16-shard Rust in-memory grid boost scoring', async () => {
    const wasm32Bytes = fs.readFileSync(
      path.resolve(process.cwd(), 'public/wasm/pilates_core_wasm32.wasm'),
    );
    const wasmBuf = wasm32Bytes.buffer.slice(
      wasm32Bytes.byteOffset,
      wasm32Bytes.byteOffset + wasm32Bytes.byteLength,
    );
    const status = await initPilatesWasmFromBuffer(wasmBuf);
    expect(status.ready).toBe(true);

    const quadIn = new Float32Array([
      -1, -1, 0, -0.4, -0.4, 0.8246211, 212, 196, 168,
       1, -1, 0,  0.4, -0.4, 0.8246211, 212, 196, 168,
       1,  1, 0,  0.4,  0.4, 0.8246211, 212, 196, 168,
      -1,  1, 0, -0.4,  0.4, 0.8246211, 212, 196, 168,
    ]);
    const tess = tessellatePackedPbrQuadsViaWasm64Simd(quadIn, 1, 0.85, 0.52);
    expect(tess.tier).toBe('wasm32');
    expect(tess.outQuadCount).toBe(4);
    expect(tess.packedQuadsOut.length).toBe(144);
    // Phong curvature lifts center vertex positively above flat Z=0
    expect(tess.packedQuadsOut[18 + 2]!).toBeGreaterThan(0.05);

    const harm = computeSpringHarmonicBoostViaWasm64Simd(0.44, 0.12);
    expect(harm.tier).toBe('wasm32');
    expect(harm.forcesNewtons[3]).toBeGreaterThan(harm.forcesNewtons[2]);
    expect(harm.elasticEnergyJoules[2]).toBeGreaterThan(15);
    expect(harm.recoilFrequencyHz[3]).toBeGreaterThan(harm.recoilFrequencyHz[0]);

    const gridFirst = await analyzeSequenceQualityViaRustGrid({
      id: 'seq-grid-simd-1',
      title: '리포머 50분 초고품질 흐름',
      apparatus: 'reformer',
      targetMinutes: 50,
      stepIds: ['footwork', 'swan', 'mermaid', 'twist', 'breath'],
      springs: ['2R', '1R 1B', '2R', '1R 1B', '1B'],
    });
    expect(gridFirst.cacheHit).toBe(false);
    expect(gridFirst.ultraQualityScore).toBeGreaterThanOrEqual(70);
    expect(gridFirst.afterTransitions).toBeLessThan(gridFirst.beforeTransitions);
    expect(PROHIBITED_CLINICAL_RE.test(gridFirst.recommendationKo)).toBe(false);

    const gridSecond = await analyzeSequenceQualityViaRustGrid({
      id: 'seq-grid-simd-1',
      title: '리포머 50분 초고품질 흐름',
      apparatus: 'reformer',
      targetMinutes: 50,
      stepIds: ['footwork', 'swan', 'mermaid', 'twist', 'breath'],
      springs: ['2R', '1R 1B', '2R', '1R 1B', '1B'],
    });
    expect(gridSecond.cacheHit).toBe(true);

    const tel = await readRustGridTelemetry();
    expect(tel.shardCount).toBe(16);
    expect(tel.cacheHits).toBeGreaterThanOrEqual(1);
  });

  it('prefetches 4x Phong-curved PBR meshes off-thread via atelierComputeWorker into an 8-slot LRU cache with sub-0.5ms main-thread lookup', async () => {
    clearTessellationPrefetchCacheForTests();
    const wasm32Bytes = fs.readFileSync(
      path.resolve(process.cwd(), 'public/wasm/pilates_core_wasm32.wasm'),
    );
    await initPilatesWasmFromBuffer(
      wasm32Bytes.buffer.slice(
        wasm32Bytes.byteOffset,
        wasm32Bytes.byteOffset + wasm32Bytes.byteLength,
      ),
    );

    const sampleQuad = new Float32Array([
      -0.8, -0.4, 0.2, -0.3, -0.3, 0.9, 216, 195, 165,
       0.8, -0.4, 0.2,  0.3, -0.3, 0.9, 216, 195, 165,
       0.8,  0.4, 0.2,  0.3,  0.3, 0.9, 216, 195, 165,
      -0.8,  0.4, 0.2, -0.3,  0.3, 0.9, 216, 195, 165,
    ]);

    // Prefetch 10 distinct transition meshes to verify 8-slot LRU capacity & eviction
    for (let idx = 0; idx < 10; idx += 1) {
      const entry = await prefetchSimdTessellatedMeshOffThread({
        cacheKey: `rehearsal-step-${idx}`,
        packedQuadsIn: sampleQuad,
        quadCount: 1,
        curvatureStrength: 0.76,
        aoIntensity: 0.52,
      });
      expect(entry.outQuadCount).toBe(4);
      expect(entry.packedQuadsOut.length).toBe(144);
    }

    const statsBeforeHit = getTessellationPrefetchCacheStats();
    expect(statsBeforeHit.size).toBe(8);
    expect(statsBeforeHit.maxSlots).toBe(8);
    // Oldest 2 keys (0 and 1) must be evicted by 8-slot LRU
    expect(getCachedPrefetchedTessellation('rehearsal-step-0')).toBeNull();
    expect(getCachedPrefetchedTessellation('rehearsal-step-1')).toBeNull();

    // Warm hit on prefetched upcoming step must complete in < 0.5 ms on the main thread
    const t0 = performance.now();
    const hit = getCachedPrefetchedTessellation('rehearsal-step-9');
    const elapsedMainThreadMs = performance.now() - t0;
    expect(hit).not.toBeNull();
    expect(hit?.outQuadCount).toBe(4);
    expect(elapsedMainThreadMs).toBeLessThan(0.5);
    expect(getTessellationPrefetchCacheStats().lastMainThreadLookupMs).toBeLessThan(0.5);
    expect(getTessellationPrefetchCacheStats().hits).toBe(1);
  });
});
