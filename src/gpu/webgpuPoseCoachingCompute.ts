/**
 * WebGPU 64-Workgroup Real-Time Webcam Pose Coaching Joint Angles & Bilateral Symmetry Compute Engine
 * (`@compute @workgroup_size(64)`).
 *
 * - Evaluates 1 to 1,024+ pose landmark frames in parallel on GPU shader cores (live webcam stream,
 *   multi-frame recorded motion timeline analysis, and multi-participant tele-Pilates studio grids).
 * - Uses 16-byte aligned `array<vec4<f32>>` storage buffers (`4 x vec4<f32> = 64 bytes` per input frame,
 *   `3 x vec4<f32> = 48 bytes` per output frame) with power-of-two persistent VRAM pooling (zero per-frame
 *   buffer allocations!) and deterministic `dispose()` cleanup.
 * - Cascades seamlessly to WASM64 (`wasm64-unknown-unknown` + SIMD128) -> WASM32 -> zero-alloc TypedArray
 *   with `< 0.05 deg` angle parity and `0` balanceScore drift.
 */

import {
  POSE_FRAME_INPUT_FLOATS,
  POSE_FRAME_OUTPUT_FLOATS,
  analyzePoseBatchViaWasm64,
  type WasmComputeTier,
} from '../wasm/pilatesWasm64Bridge';
import { WORKGROUP_SIZE_GPU } from './webgpuComputeSkinningEngine';

export type PoseComputeAcceleratorBackend = 'webgpu-compute-64' | WasmComputeTier;

/**
 * Validated WGSL `@compute @workgroup_size(64)` shader computing:
 * - Signed shoulder & pelvis horizontal tilt (`shoulderTiltDeg`, `pelvisTiltDeg`)
 * - Plumb-line anatomical midline offset (`midlineOffsetPct`)
 * - Spine vertical inclination (`spineVerticalDeg`)
 * - Left & right 3-point hip joint protractor angles (`leftHipAngleDeg`, `rightHipAngleDeg`)
 * - Bilateral hip angle symmetry delta (`hipSymmetryDeltaDeg`)
 * - Rib-pelvis stack delta (`ribPelvisStackDeltaDeg`) & bilateral knee level tilt (`kneeSymmetryTiltDeg`)
 * - Alignment reference `balanceScore` (`0..100`), `airGestureRaised`, and `statusCode` (`0 | 1 | 2`).
 */
export const WGSL_POSE_COACHING_COMPUTE_SHADER = /* wgsl */ `
const RAD2DEG: f32 = 57.295779513;

struct PoseParams {
  frame_count: u32,
  aspect_ratio: f32,
  _pad0: u32,
  _pad1: u32,
};

@group(0) @binding(0) var<uniform> params: PoseParams;
@group(0) @binding(1) var<storage, read> frames_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> metrics_out: array<vec4<f32>>;

fn angle_between_three_points(a: vec2<f32>, vertex: vec2<f32>, c: vec2<f32>) -> f32 {
  let v1: vec2<f32> = a - vertex;
  let v2: vec2<f32> = c - vertex;
  let mag: f32 = sqrt(dot(v1, v1)) * sqrt(dot(v2, v2));
  if (mag < 0.00001) {
    return 180.0;
  }
  let cos_theta: f32 = clamp(dot(v1, v2) / mag, -1.0, 1.0);
  return acos(cos_theta) * RAD2DEG;
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx: u32 = gid.x;
  if (idx >= params.frame_count) {
    return;
  }

  let aspect: f32 = select(1.3333334, params.aspect_ratio, params.aspect_ratio > 0.1);

  let base_in: u32 = idx * 4u;
  let in0: vec4<f32> = frames_in[base_in];
  let in1: vec4<f32> = frames_in[base_in + 1u];
  let in2: vec4<f32> = frames_in[base_in + 2u];
  let in3: vec4<f32> = frames_in[base_in + 3u];

  let head: vec2<f32> = in0.xy;
  let ls: vec2<f32> = in0.zw;
  let rs: vec2<f32> = in1.xy;
  let sm: vec2<f32> = in1.zw;
  let lh: vec2<f32> = in2.xy;
  let rh: vec2<f32> = in2.zw;
  let lk: vec2<f32> = in3.xy;
  let rk: vec2<f32> = in3.zw;

  let sh_dx: f32 = max(0.02, (rs.x - ls.x) * aspect);
  let sh_dy: f32 = ls.y - rs.y;
  let shoulder_tilt_deg: f32 = clamp(atan2(sh_dy, sh_dx) * RAD2DEG, -45.0, 45.0);

  let pel_dx: f32 = max(0.02, (rh.x - lh.x) * aspect);
  let pel_dy: f32 = lh.y - rh.y;
  let pelvis_tilt_deg: f32 = clamp(atan2(pel_dy, pel_dx) * RAD2DEG, -45.0, 45.0);

  let knees_cx: f32 = (lk.x + rk.x) * 0.5;
  let plumb_ref_x: f32 = (head.x + knees_cx) * 0.5;
  let pelvis_cx: f32 = (lh.x + rh.x) * 0.5;
  let body_width_ref: f32 = max(0.14, rs.x - ls.x);
  let signed_shift: f32 = (pelvis_cx - plumb_ref_x) * 0.72 + (sm.x - plumb_ref_x) * 0.28;
  let midline_offset_pct: f32 = clamp((signed_shift / body_width_ref) * 100.0, -50.0, 50.0);

  let sh_mid: vec2<f32> = (ls + rs) * 0.5;
  let hip_mid: vec2<f32> = (lh + rh) * 0.5;
  let spine_dy: f32 = max(0.05, hip_mid.y - sh_mid.y);
  let spine_dx: f32 = hip_mid.x - sh_mid.x;
  let spine_vertical_deg: f32 = abs(atan2(spine_dx, spine_dy) * RAD2DEG);

  let left_hip_angle_deg: f32 = angle_between_three_points(ls, lh, lk);
  let right_hip_angle_deg: f32 = angle_between_three_points(rs, rh, rk);
  let hip_symmetry_delta_deg: f32 = abs(left_hip_angle_deg - right_hip_angle_deg);
  let rib_pelvis_stack_delta_deg: f32 = abs(shoulder_tilt_deg - pelvis_tilt_deg);

  let knee_dx: f32 = max(0.02, abs(rk.x - lk.x) * aspect);
  let knee_dy: f32 = lk.y - rk.y;
  let knee_symmetry_tilt_deg: f32 = abs(atan2(knee_dy, knee_dx) * RAD2DEG);

  let abs_sh: f32 = abs(shoulder_tilt_deg);
  let abs_pel: f32 = abs(pelvis_tilt_deg);
  let abs_mid: f32 = abs(midline_offset_pct);
  let sh_pen: f32 = max(0.0, abs_sh - 0.8) * 4.0;
  let pel_pen: f32 = max(0.0, abs_pel - 0.8) * 4.2;
  let mid_pen: f32 = max(0.0, abs_mid - 1.5) * 1.8;
  let balance_score: f32 = clamp(floor((100.0 - (sh_pen + pel_pen + mid_pen)) + 0.5), 0.0, 100.0);

  let raised_cond: bool = (ls.y < 0.19) || (rs.y < 0.19) || (abs_sh >= 13.5);
  let air_gesture_raised: f32 = select(0.0, 1.0, raised_cond);

  var status_code: f32 = 0.0;
  if (abs_sh >= 6.0 || abs_pel >= 5.5 || abs_mid >= 11.5 || balance_score < 68.0) {
    status_code = 2.0;
  } else if (abs_sh >= 2.8 || abs_pel >= 2.8 || abs_mid >= 5.0 || balance_score < 86.0) {
    status_code = 1.0;
  }

  let base_out: u32 = idx * 3u;
  metrics_out[base_out] = vec4<f32>(
    shoulder_tilt_deg,
    pelvis_tilt_deg,
    midline_offset_pct,
    spine_vertical_deg
  );
  metrics_out[base_out + 1u] = vec4<f32>(
    left_hip_angle_deg,
    right_hip_angle_deg,
    hip_symmetry_delta_deg,
    rib_pelvis_stack_delta_deg
  );
  metrics_out[base_out + 2u] = vec4<f32>(
    knee_symmetry_tilt_deg,
    balance_score,
    air_gesture_raised,
    status_code
  );
}
`;

interface MinimalGpuBuffer {
  readonly size: number;
  destroy(): void;
  mapAsync(mode: number): Promise<void>;
  getMappedRange(): ArrayBuffer;
  unmap(): void;
}

interface MinimalGpuDevice {
  readonly lost?: Promise<unknown>;
  createShaderModule(desc: { code: string }): unknown;
  createComputePipeline(desc: unknown): { getBindGroupLayout(index: number): unknown };
  createBuffer(desc: { size: number; usage: number }): MinimalGpuBuffer;
  createBindGroup(desc: unknown): unknown;
  createCommandEncoder(): {
    beginComputePass(): {
      setPipeline(pipeline: unknown): void;
      setBindGroup(index: number, group: unknown): void;
      dispatchWorkgroups(x: number): void;
      end(): void;
    };
    copyBufferToBuffer(
      src: MinimalGpuBuffer,
      srcOffset: number,
      dst: MinimalGpuBuffer,
      dstOffset: number,
      size: number,
    ): void;
    finish(): unknown;
  };
  readonly queue: {
    writeBuffer(
      buffer: MinimalGpuBuffer,
      bufferOffset: number,
      data: ArrayBufferView,
      dataOffset?: number,
      size?: number,
    ): void;
    submit(commands: unknown[]): void;
  };
}

interface MinimalGpuNavigator {
  readonly gpu?: {
    requestAdapter(opts?: { powerPreference?: string }): Promise<{
      info?: { description?: string; vendor?: string; architecture?: string };
      requestDevice(): Promise<MinimalGpuDevice>;
    } | null>;
  };
}

const GPU_USAGE_MAP_READ = 0x0001;
const GPU_USAGE_COPY_SRC = 0x0004;
const GPU_USAGE_COPY_DST = 0x0008;
const GPU_USAGE_UNIFORM = 0x0040;
const GPU_USAGE_STORAGE = 0x0080;
const GPU_MAP_READ_MODE = 0x0001;

function nextPow2Bytes(minBytes: number): number {
  let cap = 256;
  while (cap < minBytes) cap *= 2;
  return cap;
}

export interface DecodedPoseBatchFrameMetrics {
  readonly shoulderTiltDeg: number;
  readonly pelvisTiltDeg: number;
  readonly midlineOffsetPct: number;
  readonly spineVerticalDeg: number;
  readonly leftHipAngleDeg: number;
  readonly rightHipAngleDeg: number;
  readonly hipSymmetryDeltaDeg: number;
  readonly ribPelvisStackDeltaDeg: number;
  readonly kneeSymmetryTiltDeg: number;
  readonly balanceScore: number;
  readonly airGestureRaised: boolean;
  readonly statusLevel: 'balanced' | 'mild-shift' | 'noticeable-shift';
}

export function decodePoseBatchMetricsBuffer(
  rawMetrics: Float32Array,
  frameCount: number,
): DecodedPoseBatchFrameMetrics[] {
  const safeCount = Math.min(frameCount, Math.floor(rawMetrics.length / POSE_FRAME_OUTPUT_FLOATS));
  const decoded = new Array<DecodedPoseBatchFrameMetrics>(safeCount);
  const round1 = (v: number) => {
    const r = Math.round(v * 10) / 10;
    return Object.is(r, -0) ? 0 : r;
  };

  for (let i = 0; i < safeCount; i++) {
    const b = i * POSE_FRAME_OUTPUT_FLOATS;
    const statusRaw = rawMetrics[b + 11]!;
    decoded[i] = {
      shoulderTiltDeg: round1(rawMetrics[b]!),
      pelvisTiltDeg: round1(rawMetrics[b + 1]!),
      midlineOffsetPct: round1(rawMetrics[b + 2]!),
      spineVerticalDeg: round1(rawMetrics[b + 3]!),
      leftHipAngleDeg: round1(rawMetrics[b + 4]!),
      rightHipAngleDeg: round1(rawMetrics[b + 5]!),
      hipSymmetryDeltaDeg: round1(rawMetrics[b + 6]!),
      ribPelvisStackDeltaDeg: round1(rawMetrics[b + 7]!),
      kneeSymmetryTiltDeg: round1(rawMetrics[b + 8]!),
      balanceScore: Math.round(rawMetrics[b + 9]!),
      airGestureRaised: rawMetrics[b + 10]! >= 0.5,
      statusLevel:
        statusRaw >= 1.5 ? 'noticeable-shift' : statusRaw >= 0.5 ? 'mild-shift' : 'balanced',
    };
  }

  return decoded;
}

export interface WebGpuPoseComputeTelemetry {
  readonly available: boolean;
  readonly adapterLabel: string;
  readonly workgroupSize: number;
  readonly dispatchedBatches: number;
  readonly processedFrames: number;
  readonly lastComputeMs: number;
  readonly allocatedBuffers: number;
  readonly bufferAllocationsCount: number;
  readonly disposed: boolean;
}

export class WebGpuPoseCoachingComputeEngine {
  private readonly device: MinimalGpuDevice;
  private readonly pipeline: { getBindGroupLayout(index: number): unknown };
  private readonly uniformBuffer: MinimalGpuBuffer;
  private readonly uniformScratch = new ArrayBuffer(16);
  private readonly uniformU32 = new Uint32Array(this.uniformScratch);
  private readonly uniformF32 = new Float32Array(this.uniformScratch);

  private framesInBuf: MinimalGpuBuffer | null = null;
  private metricsOutBuf: MinimalGpuBuffer | null = null;
  private readbackBuf: MinimalGpuBuffer | null = null;

  private disposed = false;
  private deviceLost = false;
  private bufferAllocationsCount = 1; // uniformBuffer

  public readonly adapterLabel: string;
  public readonly workgroupSize = WORKGROUP_SIZE_GPU;
  public dispatchedBatches = 0;
  public processedFrames = 0;
  public lastComputeMs = 0;

  private constructor(
    device: MinimalGpuDevice,
    pipeline: { getBindGroupLayout(index: number): unknown },
    adapterLabel: string,
  ) {
    this.device = device;
    this.pipeline = pipeline;
    this.adapterLabel = adapterLabel;
    this.uniformBuffer = device.createBuffer({
      size: 16,
      usage: GPU_USAGE_UNIFORM | GPU_USAGE_COPY_DST,
    });

    if (device.lost) {
      void device.lost.then(() => {
        this.deviceLost = true;
      });
    }
  }

  static async create(customGpu?: MinimalGpuNavigator['gpu']): Promise<WebGpuPoseCoachingComputeEngine | null> {
    const gpuApi =
      customGpu ??
      (typeof navigator !== 'undefined' ? (navigator as unknown as MinimalGpuNavigator).gpu : undefined);
    if (!gpuApi || typeof gpuApi.requestAdapter !== 'function') {
      return null;
    }

    try {
      const adapter = await gpuApi.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) return null;
      const device = await adapter.requestDevice();
      const shaderModule = device.createShaderModule({ code: WGSL_POSE_COACHING_COMPUTE_SHADER });
      const pipeline = device.createComputePipeline({
        layout: 'auto',
        compute: {
          module: shaderModule,
          entryPoint: 'main',
        },
      });
      const label =
        adapter.info?.description ||
        [adapter.info?.vendor, adapter.info?.architecture].filter(Boolean).join(' ') ||
        'WebGPU 64-Workgroup Pose Accelerator';
      return new WebGpuPoseCoachingComputeEngine(device, pipeline, label);
    } catch {
      return null;
    }
  }

  private ensureStorageBuffer(
    current: MinimalGpuBuffer | null,
    minBytes: number,
    usage: number,
  ): MinimalGpuBuffer {
    const aligned = Math.max(256, nextPow2Bytes(minBytes));
    if (current && current.size >= aligned) {
      return current;
    }
    if (current) {
      current.destroy();
    }
    this.bufferAllocationsCount += 1;
    return this.device.createBuffer({ size: aligned, usage });
  }

  async dispatchPoseBatch(params: {
    readonly frameCount: number;
    readonly framesIn: Float32Array;
    readonly outMetrics: Float32Array;
    readonly aspectRatio?: number;
  }): Promise<boolean> {
    const fc = params.frameCount;
    if (
      this.disposed ||
      this.deviceLost ||
      fc <= 0 ||
      params.framesIn.length < fc * POSE_FRAME_INPUT_FLOATS ||
      params.outMetrics.length < fc * POSE_FRAME_OUTPUT_FLOATS
    ) {
      return false;
    }

    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const inBytes = fc * POSE_FRAME_INPUT_FLOATS * 4;
    const outBytes = fc * POSE_FRAME_OUTPUT_FLOATS * 4;

    this.framesInBuf = this.ensureStorageBuffer(
      this.framesInBuf,
      inBytes,
      GPU_USAGE_STORAGE | GPU_USAGE_COPY_DST,
    );
    this.metricsOutBuf = this.ensureStorageBuffer(
      this.metricsOutBuf,
      outBytes,
      GPU_USAGE_STORAGE | GPU_USAGE_COPY_SRC,
    );
    this.readbackBuf = this.ensureStorageBuffer(
      this.readbackBuf,
      outBytes,
      GPU_USAGE_MAP_READ | GPU_USAGE_COPY_DST,
    );

    this.uniformU32[0] = fc >>> 0;
    this.uniformF32[1] = params.aspectRatio && params.aspectRatio > 0.1 ? params.aspectRatio : 96 / 72;
    this.uniformU32[2] = 0;
    this.uniformU32[3] = 0;

    this.device.queue.writeBuffer(this.uniformBuffer, 0, this.uniformU32);
    this.device.queue.writeBuffer(
      this.framesInBuf,
      0,
      params.framesIn.subarray(0, fc * POSE_FRAME_INPUT_FLOATS),
    );

    const bindGroup = this.device.createBindGroup({
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: this.uniformBuffer } },
        { binding: 1, resource: { buffer: this.framesInBuf } },
        { binding: 2, resource: { buffer: this.metricsOutBuf } },
      ],
    });

    const encoder = this.device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(Math.ceil(fc / WORKGROUP_SIZE_GPU));
    pass.end();

    encoder.copyBufferToBuffer(this.metricsOutBuf, 0, this.readbackBuf, 0, outBytes);
    this.device.queue.submit([encoder.finish()]);

    await this.readbackBuf.mapAsync(GPU_MAP_READ_MODE);
    const mapped = new Float32Array(
      this.readbackBuf.getMappedRange(),
      0,
      fc * POSE_FRAME_OUTPUT_FLOATS,
    );
    params.outMetrics.set(mapped, 0);
    this.readbackBuf.unmap();

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.dispatchedBatches += 1;
    this.processedFrames += fc;
    this.lastComputeMs = Math.max(0.01, Math.round((t1 - t0) * 1000) / 1000);
    return true;
  }

  getTelemetry(): WebGpuPoseComputeTelemetry {
    const allocated = [
      this.uniformBuffer,
      this.framesInBuf,
      this.metricsOutBuf,
      this.readbackBuf,
    ].filter(Boolean).length;
    return {
      available: !this.disposed && !this.deviceLost,
      adapterLabel: this.adapterLabel,
      workgroupSize: this.workgroupSize,
      dispatchedBatches: this.dispatchedBatches,
      processedFrames: this.processedFrames,
      lastComputeMs: this.lastComputeMs,
      allocatedBuffers: this.disposed ? 0 : allocated,
      bufferAllocationsCount: this.bufferAllocationsCount,
      disposed: this.disposed,
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const buf of [this.uniformBuffer, this.framesInBuf, this.metricsOutBuf, this.readbackBuf]) {
      try {
        buf?.destroy();
      } catch {
        // Ignore already-destroyed buffers on device loss
      }
    }
    this.framesInBuf = null;
    this.metricsOutBuf = null;
    this.readbackBuf = null;
  }
}

/**
 * Evaluates a batch of pose frames on WebGPU 64-workgroup shader cores when an active engine
 * is supplied or available, seamlessly cascading to WASM64/WASM32 SIMD128 when offline/unavailable.
 */
export async function analyzePoseBatchViaWebGpuOrWasm64(params: {
  readonly framesIn: Float32Array;
  readonly frameCount: number;
  readonly aspectRatio?: number;
  readonly engine?: WebGpuPoseCoachingComputeEngine | null;
  readonly outMetrics?: Float32Array;
}): Promise<{
  readonly decoded: DecodedPoseBatchFrameMetrics[];
  readonly rawMetrics: Float32Array;
  readonly backend: PoseComputeAcceleratorBackend;
  readonly elapsedMs: number;
}> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const fc = Math.max(
    0,
    Math.min(params.frameCount, Math.floor(params.framesIn.length / POSE_FRAME_INPUT_FLOATS)),
  );
  const outBuf =
    params.outMetrics && params.outMetrics.length >= fc * POSE_FRAME_OUTPUT_FLOATS
      ? params.outMetrics
      : new Float32Array(fc * POSE_FRAME_OUTPUT_FLOATS);

  if (fc === 0) {
    return {
      decoded: [],
      rawMetrics: outBuf.subarray(0, 0),
      backend: 'js-typedarray',
      elapsedMs: 0,
    };
  }

  if (params.engine) {
    const gpuOk = await params.engine.dispatchPoseBatch({
      frameCount: fc,
      framesIn: params.framesIn,
      outMetrics: outBuf,
      aspectRatio: params.aspectRatio,
    });
    if (gpuOk) {
      const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
      return {
        decoded: decodePoseBatchMetricsBuffer(outBuf, fc),
        rawMetrics: outBuf.subarray(0, fc * POSE_FRAME_OUTPUT_FLOATS),
        backend: 'webgpu-compute-64',
        elapsedMs: Math.round(elapsed * 1000) / 1000,
      };
    }
  }

  const wasmRes = analyzePoseBatchViaWasm64(
    params.framesIn,
    fc,
    outBuf,
    params.aspectRatio ?? 96 / 72,
  );
  const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
  return {
    decoded: decodePoseBatchMetricsBuffer(wasmRes.metrics, fc),
    rawMetrics: wasmRes.metrics,
    backend: wasmRes.tier,
    elapsedMs: Math.round(elapsed * 1000) / 1000,
  };
}
