/**
 * WASM64 (`wasm64-unknown-unknown` Memory64 + SIMD128) -> WASM32 (`wasm32-unknown-unknown` + SIMD128)
 * -> Zero-Allocation TypedArray Cascade Bridge for Pilates Flow Atelier.
 *
 * Architecture:
 * - Zero heap allocations in hot loops: writes inputs directly into the 16-byte aligned 512 KB
 *   static scratch arena (`pf_scratch_base()`) inside linear memory and reads outputs in-place.
 * - Handles 64-bit WebAssembly Memory64 `BigInt` (`i64`) pointer ABI seamlessly alongside 32-bit
 *   WebAssembly `number` (`i32`) pointer ABI via `toAbiPtr` / `fromAbiPtr`.
 * - Exposes `initPilatesWasmFromBuffer()` so Node/Vitest tests and preloaded workers can instantiate
 *   compiled `.wasm` binaries directly without network fetches.
 */

export type WasmComputeTier = 'wasm64' | 'wasm32' | 'js-typedarray';

type AbiPtr = number | bigint;

interface PilatesWasmRawExports {
  readonly memory: WebAssembly.Memory;
  readonly pf_abi_version: () => number;
  readonly pf_scratch_base: () => AbiPtr;
  readonly pf_scratch_capacity_bytes: () => AbiPtr;
  readonly pf_pose_analyze_batch_v1?: (
    frameCount: number,
    aspectRatio: number,
    framesInPtr: AbiPtr,
    metricsOutPtr: AbiPtr,
  ) => number;
  readonly pf_skin_humanoid_lbs_v1: (
    vertexCount: number,
    jointCount: number,
    posPtr: AbiPtr,
    normPtr: AbiPtr,
    jointsPtr: AbiPtr,
    weightsPtr: AbiPtr,
    boneMatsPtr: AbiPtr,
    invMatsPtr: AbiPtr,
    boneQuatsPtr: AbiPtr,
    outPosPtr: AbiPtr,
    outNormPtr: AbiPtr,
  ) => number;
  readonly pf_taubin_fair_mesh_v1: (
    vertexCount: number,
    triCount: number,
    posPtr: AbiPtr,
    indicesPtr: AbiPtr,
    pinnedPtr: AbiPtr,
    tempSumPtr: AbiPtr,
    tempCntPtr: AbiPtr,
    lambda: number,
    mu: number,
  ) => number;
  readonly pf_optimize_spring_order_v1: (
    stepCount: number,
    springHashesPtr: AbiPtr,
    outOrderPtr: AbiPtr,
  ) => number;
  readonly pf_soa_filter_bitmask_v1: (
    itemCount: number,
    masksPtr: AbiPtr,
    requiredAll: number,
    groupAMask: number,
    groupBMask: number,
    groupCMask: number,
    outIndicesPtr: AbiPtr,
  ) => number;
  readonly pf_booking_decide_v1: (
    capacity: number,
    waitCapacity: number,
    confirmedCount: number,
    waitCount: number,
    remainingCredits: number,
    allowWaitlist: number,
  ) => number;
  readonly pf_crc32_ieee: (dataPtr: AbiPtr, byteLen: number) => number;
  readonly pf_simd_tessellate_pbr_quads?: (
    quadCount: number,
    curvatureStrength: number,
    aoIntensity: number,
    quadsInPtr: AbiPtr,
    quadsOutPtr: AbiPtr,
  ) => number;
  readonly pf_simd_spring_harmonic_boost?: (
    travelMeters: number,
    velocityMps: number,
    stiffnessInPtr: AbiPtr,
    outMetricsPtr: AbiPtr,
  ) => number;
}

export interface PilatesWasmStatus {
  readonly tier: WasmComputeTier;
  readonly abiBits: 64 | 32 | 0;
  readonly binaryBytes: number;
  readonly scratchBytes: number;
  readonly ready: boolean;
}

export interface WasmSkinningInput {
  readonly vertexCount: number;
  readonly jointCount: number;
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly joints: Uint16Array;
  readonly weights: Float32Array;
  readonly boneMatrices: Float32Array;
  readonly inverseBoneMatrices: Float32Array;
  readonly boneQuats: Float32Array;
  readonly outPositions: Float32Array;
  readonly outNormals: Float32Array;
}

export interface WasmSpringOptimizationResult {
  readonly order: number[];
  readonly beforeTransitions: number;
  readonly afterTransitions: number;
  readonly tier: WasmComputeTier;
}

export type WasmBookingDecisionCode =
  | 'CONFIRMED'
  | 'WAITLISTED'
  | 'INSUFFICIENT_CREDITS'
  | 'CAPACITY_EXCEEDED'
  | 'WAITLIST_FULL';

/** Stride constants for batch pose kinematics (`16 x f32` in -> `12 x f32` out per frame). */
export const POSE_FRAME_INPUT_FLOATS = 16;
export const POSE_FRAME_OUTPUT_FLOATS = 12;

let activeExports: PilatesWasmRawExports | null = null;
let activeTier: WasmComputeTier = 'js-typedarray';
let activeAbiBits: 64 | 32 | 0 = 0;
let activeBinaryBytes = 0;
let activeScratchBase = 0;
let activeScratchCapacity = 0;
let bootPromise: Promise<PilatesWasmStatus> | null = null;

function align16(byteOffset: number): number {
  return (byteOffset + 15) & ~15;
}

function toAbiPtr(byteAddress: number, isWasm64: boolean): AbiPtr {
  return isWasm64 ? BigInt(byteAddress) : byteAddress;
}

function fromAbiPtr(raw: AbiPtr): number {
  return typeof raw === 'bigint' ? Number(raw) : raw >>> 0;
}

function resolveWasmUrl(fileName: string): string {
  try {
    const base =
      typeof import.meta !== 'undefined' &&
      (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL;
    if (base && base !== '/' && base !== './') {
      const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
      return `${cleanBase}/wasm/${fileName}`;
    }
  } catch {
    // Default relative asset resolution
  }
  return `./wasm/${fileName}`;
}

export function getPilatesWasmStatus(): PilatesWasmStatus {
  return {
    tier: activeTier,
    abiBits: activeAbiBits,
    binaryBytes: activeBinaryBytes,
    scratchBytes: activeScratchCapacity,
    ready: activeExports !== null,
  };
}

export function isPilatesWasmReady(): boolean {
  return activeExports !== null;
}

/** Resets active WASM instance (useful for deterministic tier-cascade tests). */
export function resetPilatesWasmBridgeForTests(): void {
  activeExports = null;
  activeTier = 'js-typedarray';
  activeAbiBits = 0;
  activeBinaryBytes = 0;
  activeScratchBase = 0;
  activeScratchCapacity = 0;
  bootPromise = null;
}

/** Instantiates a compiled `.wasm` binary directly from an `ArrayBuffer` or `Uint8Array`. */
export async function initPilatesWasmFromBuffer(
  wasmBytes: ArrayBuffer | Uint8Array,
): Promise<PilatesWasmStatus> {
  const bytes =
    wasmBytes instanceof Uint8Array
      ? wasmBytes
      : new Uint8Array(wasmBytes);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);

  const instantiated = await WebAssembly.instantiate(copy.buffer, {});
  const instance =
    'instance' in instantiated ? instantiated.instance : (instantiated as WebAssembly.Instance);
  const exp = instance.exports as unknown as PilatesWasmRawExports;
  const abi = exp.pf_abi_version();
  const is64 = abi === 64;

  activeExports = exp;
  activeAbiBits = is64 ? 64 : 32;
  activeTier = is64 ? 'wasm64' : 'wasm32';
  activeBinaryBytes = copy.byteLength;
  activeScratchBase = fromAbiPtr(exp.pf_scratch_base());
  activeScratchCapacity = fromAbiPtr(exp.pf_scratch_capacity_bytes());

  return getPilatesWasmStatus();
}

/**
 * Browser boot cascade:
 * 1. Attempt 64-bit Memory64 + SIMD128 (`pilates_core_wasm64.wasm`)
 * 2. Fallback to 32-bit SIMD128 (`pilates_core_wasm32.wasm`)
 * 3. Fallback to zero-allocation JS TypedArray engine
 */
export function initPilatesWasm64Bridge(): Promise<PilatesWasmStatus> {
  if (activeExports) {
    return Promise.resolve(getPilatesWasmStatus());
  }
  if (bootPromise) {
    return bootPromise;
  }
  if (
    typeof window === 'undefined' ||
    typeof fetch !== 'function' ||
    (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))
  ) {
    return Promise.resolve(getPilatesWasmStatus());
  }

  bootPromise = (async () => {
    const candidates = ['pilates_core_wasm64.wasm', 'pilates_core_wasm32.wasm'] as const;
    for (const file of candidates) {
      try {
        const res = await fetch(resolveWasmUrl(file));
        if (!res.ok) continue;
        const buf = await res.arrayBuffer();
        return await initPilatesWasmFromBuffer(buf);
      } catch {
        // Memory64 unsupported on older runtime or offline cache miss -> try next tier
      }
    }
    return getPilatesWasmStatus();
  })();

  return bootPromise;
}

function interiorAngle2dDeg(
  ax: number,
  ay: number,
  vx: number,
  vy: number,
  cx: number,
  cy: number,
): number {
  const v1x = ax - vx;
  const v1y = ay - vy;
  const v2x = cx - vx;
  const v2y = cy - vy;
  const mag = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
  if (mag < 1e-5) return 180;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / mag));
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * Executes zero-allocation batch webcam pose joint angle & bilateral symmetry kinematics
 * via WASM64/WASM32 (`pf_pose_analyze_v1`) with exact TypedArray fallback parity.
 *
 * Input (`frameCount * 16` floats):
 * `[headX, headY, lsX, lsY, rsX, rsY, smX, smY, lhX, lhY, rhX, rhY, lkX, lkY, rkX, rkY]`
 *
 * Output (`frameCount * 12` floats):
 * `[shoulderTiltDeg, pelvisTiltDeg, midlineOffsetPct, spineVerticalDeg, leftHipAngleDeg,
 *   rightHipAngleDeg, hipSymmetryDeltaDeg, ribPelvisStackDeltaDeg, kneeSymmetryTiltDeg,
 *   balanceScore, airGestureRaised, statusCode]`
 */
export function analyzePoseBatchViaWasm64(
  framesIn: Float32Array,
  frameCount: number,
  outMetrics?: Float32Array,
  aspectRatio = 96 / 72,
): { readonly metrics: Float32Array; readonly tier: WasmComputeTier } {
  const n = Math.max(0, Math.min(frameCount, Math.floor(framesIn.length / POSE_FRAME_INPUT_FLOATS)));
  const target =
    outMetrics && outMetrics.length >= n * POSE_FRAME_OUTPUT_FLOATS
      ? outMetrics
      : new Float32Array(n * POSE_FRAME_OUTPUT_FLOATS);

  if (n === 0) {
    return { metrics: target.subarray(0, 0), tier: activeTier };
  }

  const aspect = aspectRatio > 0.1 ? aspectRatio : 96 / 72;
  const inBytes = n * POSE_FRAME_INPUT_FLOATS * 4;
  const outOff = align16(inBytes);
  const totalBytes = align16(outOff + n * POSE_FRAME_OUTPUT_FLOATS * 4);

  if (
    activeExports &&
    typeof activeExports.pf_pose_analyze_batch_v1 === 'function' &&
    totalBytes <= activeScratchCapacity
  ) {
    const base = activeScratchBase;
    new Float32Array(activeExports.memory.buffer, base, n * POSE_FRAME_INPUT_FLOATS).set(
      framesIn.subarray(0, n * POSE_FRAME_INPUT_FLOATS),
    );
    const is64 = activeAbiBits === 64;
    activeExports.pf_pose_analyze_batch_v1(
      n,
      aspect,
      toAbiPtr(base, is64),
      toAbiPtr(base + outOff, is64),
    );
    target.set(
      new Float32Array(activeExports.memory.buffer, base + outOff, n * POSE_FRAME_OUTPUT_FLOATS),
      0,
    );
    return {
      metrics: target.subarray(0, n * POSE_FRAME_OUTPUT_FLOATS),
      tier: activeTier,
    };
  }

  const RAD2DEG = 180 / Math.PI;
  for (let idx = 0; idx < n; idx++) {
    const bIn = idx * POSE_FRAME_INPUT_FLOATS;
    const headX = framesIn[bIn]!;
    const lsX = framesIn[bIn + 2]!;
    const lsY = framesIn[bIn + 3]!;
    const rsX = framesIn[bIn + 4]!;
    const rsY = framesIn[bIn + 5]!;
    const smX = framesIn[bIn + 6]!;
    const lhX = framesIn[bIn + 8]!;
    const lhY = framesIn[bIn + 9]!;
    const rhX = framesIn[bIn + 10]!;
    const rhY = framesIn[bIn + 11]!;
    const lkX = framesIn[bIn + 12]!;
    const lkY = framesIn[bIn + 13]!;
    const rkX = framesIn[bIn + 14]!;
    const rkY = framesIn[bIn + 15]!;

    const shDx = Math.max(0.02, (rsX - lsX) * aspect);
    const shDy = lsY - rsY;
    const shoulderTiltDeg = Math.max(-45, Math.min(45, Math.atan2(shDy, shDx) * RAD2DEG));

    const pelDx = Math.max(0.02, (rhX - lhX) * aspect);
    const pelDy = lhY - rhY;
    const pelvisTiltDeg = Math.max(-45, Math.min(45, Math.atan2(pelDy, pelDx) * RAD2DEG));

    const kneesCx = (lkX + rkX) * 0.5;
    const plumbRefX = (headX + kneesCx) * 0.5;
    const pelvisCx = (lhX + rhX) * 0.5;
    const bodyWidthRef = Math.max(0.14, rsX - lsX);
    const signedShift = (pelvisCx - plumbRefX) * 0.72 + (smX - plumbRefX) * 0.28;
    const midlineOffsetPct = Math.max(-50, Math.min(50, (signedShift / bodyWidthRef) * 100));

    const shMidX = (lsX + rsX) * 0.5;
    const shMidY = (lsY + rsY) * 0.5;
    const hipMidY = (lhY + rhY) * 0.5;
    const spineDy = Math.max(0.05, hipMidY - shMidY);
    const spineDx = pelvisCx - shMidX;
    const spineVerticalDeg = Math.abs(Math.atan2(spineDx, spineDy) * RAD2DEG);

    const leftHipAngleDeg = interiorAngle2dDeg(lsX, lsY, lhX, lhY, lkX, lkY);
    const rightHipAngleDeg = interiorAngle2dDeg(rsX, rsY, rhX, rhY, rkX, rkY);
    const hipSymmetryDeltaDeg = Math.abs(leftHipAngleDeg - rightHipAngleDeg);
    const ribPelvisStackDeltaDeg = Math.abs(shoulderTiltDeg - pelvisTiltDeg);

    const kneeDx = Math.max(0.02, Math.abs(rkX - lkX) * aspect);
    const kneeDy = lkY - rkY;
    const kneeSymmetryTiltDeg = Math.abs(Math.atan2(kneeDy, kneeDx) * RAD2DEG);

    const absSh = Math.abs(shoulderTiltDeg);
    const absPel = Math.abs(pelvisTiltDeg);
    const absMid = Math.abs(midlineOffsetPct);
    const shPen = Math.max(0, absSh - 0.8) * 4.0;
    const pelPen = Math.max(0, absPel - 0.8) * 4.2;
    const midPen = Math.max(0, absMid - 1.5) * 1.8;
    const balanceScore = Math.max(
      0,
      Math.min(100, Math.floor(100 - (shPen + pelPen + midPen) + 0.5)),
    );

    const airGestureRaised = lsY < 0.19 || rsY < 0.19 || absSh >= 13.5 ? 1 : 0;
    const statusCode =
      absSh >= 6.0 || absPel >= 5.5 || absMid >= 11.5 || balanceScore < 68
        ? 2
        : absSh >= 2.8 || absPel >= 2.8 || absMid >= 5.0 || balanceScore < 86
          ? 1
          : 0;

    const bOut = idx * POSE_FRAME_OUTPUT_FLOATS;
    target[bOut] = shoulderTiltDeg;
    target[bOut + 1] = pelvisTiltDeg;
    target[bOut + 2] = midlineOffsetPct;
    target[bOut + 3] = spineVerticalDeg;
    target[bOut + 4] = leftHipAngleDeg;
    target[bOut + 5] = rightHipAngleDeg;
    target[bOut + 6] = hipSymmetryDeltaDeg;
    target[bOut + 7] = ribPelvisStackDeltaDeg;
    target[bOut + 8] = kneeSymmetryTiltDeg;
    target[bOut + 9] = balanceScore;
    target[bOut + 10] = airGestureRaised;
    target[bOut + 11] = statusCode;
  }

  return {
    metrics: target.subarray(0, n * POSE_FRAME_OUTPUT_FLOATS),
    tier: 'js-typedarray',
  };
}

/**
 * Executes 21-bone 4-weight Linear Blend Skinning + inverse-transpose normal transform +
 * quaternion-norm analytical joint volume preservation via WASM64/WASM32 scratch arena.
 */
export function skinHumanoidViaWasm64(input: WasmSkinningInput): WasmComputeTier {
  const {
    vertexCount: vc,
    jointCount: jc,
    positions,
    normals,
    joints,
    weights,
    boneMatrices,
    inverseBoneMatrices,
    boneQuats,
    outPositions,
    outNormals,
  } = input;

  if (vc <= 0 || jc <= 0) return activeTier;

  if (activeExports) {
    const posBytes = vc * 3 * 4;
    const normBytes = vc * 3 * 4;
    const jointsBytes = vc * 4 * 2;
    const weightsBytes = vc * 4 * 4;
    const matsBytes = jc * 16 * 4;
    const invBytes = jc * 16 * 4;
    const quatsBytes = jc * 4 * 4;

    let cursor = 0;
    const posOff = cursor;
    cursor = align16(cursor + posBytes);
    const normOff = cursor;
    cursor = align16(cursor + normBytes);
    const jointsOff = cursor;
    cursor = align16(cursor + jointsBytes);
    const weightsOff = cursor;
    cursor = align16(cursor + weightsBytes);
    const matsOff = cursor;
    cursor = align16(cursor + matsBytes);
    const invOff = cursor;
    cursor = align16(cursor + invBytes);
    const quatsOff = cursor;
    cursor = align16(cursor + quatsBytes);
    const outPosOff = cursor;
    cursor = align16(cursor + posBytes);
    const outNormOff = cursor;
    const totalNeeded = align16(cursor + normBytes);

    if (totalNeeded <= activeScratchCapacity) {
      const buf = activeExports.memory.buffer;
      const base = activeScratchBase;
      new Float32Array(buf, base + posOff, vc * 3).set(positions.subarray(0, vc * 3));
      new Float32Array(buf, base + normOff, vc * 3).set(normals.subarray(0, vc * 3));
      new Uint16Array(buf, base + jointsOff, vc * 4).set(joints.subarray(0, vc * 4));
      new Float32Array(buf, base + weightsOff, vc * 4).set(weights.subarray(0, vc * 4));
      new Float32Array(buf, base + matsOff, jc * 16).set(boneMatrices.subarray(0, jc * 16));
      new Float32Array(buf, base + invOff, jc * 16).set(inverseBoneMatrices.subarray(0, jc * 16));
      new Float32Array(buf, base + quatsOff, jc * 4).set(boneQuats.subarray(0, jc * 4));

      const is64 = activeAbiBits === 64;
      activeExports.pf_skin_humanoid_lbs_v1(
        vc,
        jc,
        toAbiPtr(base + posOff, is64),
        toAbiPtr(base + normOff, is64),
        toAbiPtr(base + jointsOff, is64),
        toAbiPtr(base + weightsOff, is64),
        toAbiPtr(base + matsOff, is64),
        toAbiPtr(base + invOff, is64),
        toAbiPtr(base + quatsOff, is64),
        toAbiPtr(base + outPosOff, is64),
        toAbiPtr(base + outNormOff, is64),
      );

      const postBuf = activeExports.memory.buffer;
      outPositions.set(new Float32Array(postBuf, base + outPosOff, vc * 3), 0);
      outNormals.set(new Float32Array(postBuf, base + outNormOff, vc * 3), 0);
      return activeTier;
    }
  }

  const maxJoint = jc - 1;
  for (let vi = 0; vi < vc; vi++) {
    const v3 = vi * 3;
    const v4 = vi * 4;
    const px = positions[v3]!;
    const py = positions[v3 + 1]!;
    const pz = positions[v3 + 2]!;
    const nx = normals[v3]!;
    const ny = normals[v3 + 1]!;
    const nz = normals[v3 + 2]!;

    const j0 = Math.min(maxJoint, joints[v4]!);
    const w0 = weights[v4]!;
    const m0 = j0 * 16;

    let sx =
      (boneMatrices[m0]! * px +
        boneMatrices[m0 + 4]! * py +
        boneMatrices[m0 + 8]! * pz +
        boneMatrices[m0 + 12]!) *
      w0;
    let sy =
      (boneMatrices[m0 + 1]! * px +
        boneMatrices[m0 + 5]! * py +
        boneMatrices[m0 + 9]! * pz +
        boneMatrices[m0 + 13]!) *
      w0;
    let sz =
      (boneMatrices[m0 + 2]! * px +
        boneMatrices[m0 + 6]! * py +
        boneMatrices[m0 + 10]! * pz +
        boneMatrices[m0 + 14]!) *
      w0;

    let snx =
      (inverseBoneMatrices[m0]! * nx +
        inverseBoneMatrices[m0 + 1]! * ny +
        inverseBoneMatrices[m0 + 2]! * nz) *
      w0;
    let sny =
      (inverseBoneMatrices[m0 + 4]! * nx +
        inverseBoneMatrices[m0 + 5]! * ny +
        inverseBoneMatrices[m0 + 6]! * nz) *
      w0;
    let snz =
      (inverseBoneMatrices[m0 + 8]! * nx +
        inverseBoneMatrices[m0 + 9]! * ny +
        inverseBoneMatrices[m0 + 10]! * nz) *
      w0;

    let volBoost = 0;
    if (w0 < 0.999) {
      const q0Off = j0 * 4;
      const q0x = boneQuats[q0Off]!;
      const q0y = boneQuats[q0Off + 1]!;
      const q0z = boneQuats[q0Off + 2]!;
      const q0w = boneQuats[q0Off + 3]!;
      let bqx = q0x * w0;
      let bqy = q0y * w0;
      let bqz = q0z * w0;
      let bqw = q0w * w0;

      for (let k = 1; k < 4; k++) {
        const wk = weights[v4 + k]!;
        if (wk <= 1e-5) continue;
        const jk = Math.min(maxJoint, joints[v4 + k]!);
        const mk = jk * 16;
        sx +=
          (boneMatrices[mk]! * px +
            boneMatrices[mk + 4]! * py +
            boneMatrices[mk + 8]! * pz +
            boneMatrices[mk + 12]!) *
          wk;
        sy +=
          (boneMatrices[mk + 1]! * px +
            boneMatrices[mk + 5]! * py +
            boneMatrices[mk + 9]! * pz +
            boneMatrices[mk + 13]!) *
          wk;
        sz +=
          (boneMatrices[mk + 2]! * px +
            boneMatrices[mk + 6]! * py +
            boneMatrices[mk + 10]! * pz +
            boneMatrices[mk + 14]!) *
          wk;

        snx +=
          (inverseBoneMatrices[mk]! * nx +
            inverseBoneMatrices[mk + 1]! * ny +
            inverseBoneMatrices[mk + 2]! * nz) *
          wk;
        sny +=
          (inverseBoneMatrices[mk + 4]! * nx +
            inverseBoneMatrices[mk + 5]! * ny +
            inverseBoneMatrices[mk + 6]! * nz) *
          wk;
        snz +=
          (inverseBoneMatrices[mk + 8]! * nx +
            inverseBoneMatrices[mk + 9]! * ny +
            inverseBoneMatrices[mk + 10]! * nz) *
          wk;

        const qkOff = jk * 4;
        const qkx = boneQuats[qkOff]!;
        const qky = boneQuats[qkOff + 1]!;
        const qkz = boneQuats[qkOff + 2]!;
        const qkw = boneQuats[qkOff + 3]!;
        const sign = q0x * qkx + q0y * qky + q0z * qkz + q0w * qkw < 0 ? -wk : wk;
        bqx += qkx * sign;
        bqy += qky * sign;
        bqz += qkz * sign;
        bqw += qkw * sign;
      }

      const qNorm = Math.hypot(bqx, bqy, bqz, bqw);
      if (qNorm < 0.985) {
        volBoost = Math.min(0.0075, (1 - Math.max(0.76, qNorm)) * 0.042);
      }
    }

    const nLen = Math.hypot(snx, sny, snz);
    if (nLen > 1e-6) {
      snx /= nLen;
      sny /= nLen;
      snz /= nLen;
    } else {
      snx = 0;
      sny = 0;
      snz = 1;
    }

    if (volBoost > 0) {
      sx += snx * volBoost;
      sy += sny * volBoost;
      sz += snz * volBoost;
    }

    outPositions[v3] = sx;
    outPositions[v3 + 1] = sy;
    outPositions[v3 + 2] = sz;
    outNormals[v3] = snx;
    outNormals[v3 + 1] = sny;
    outNormals[v3 + 2] = snz;
  }

  return 'js-typedarray';
}

function fnv1aHash32(raw: string): number {
  const normalized = raw.trim().toUpperCase() || 'BODYWEIGHT';
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function optimizeSpringOrderViaWasm64(
  springSignatures: readonly string[],
): WasmSpringOptimizationResult {
  const n = springSignatures.length;
  if (n === 0) {
    return { order: [], beforeTransitions: 0, afterTransitions: 0, tier: activeTier };
  }
  const hashes = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    hashes[i] = fnv1aHash32(springSignatures[i] ?? '');
  }

  let beforeTransitions = 0;
  for (let i = 1; i < n; i++) {
    if (hashes[i] !== hashes[i - 1]) beforeTransitions++;
  }

  if (n <= 3) {
    return {
      order: Array.from({ length: n }, (_, idx) => idx),
      beforeTransitions,
      afterTransitions: beforeTransitions,
      tier: activeTier,
    };
  }

  if (activeExports && n <= 256 && n * 8 + 32 <= activeScratchCapacity) {
    const base = activeScratchBase;
    const hashesOff = 0;
    const outOff = align16(n * 4);
    const buf = activeExports.memory.buffer;
    new Uint32Array(buf, base + hashesOff, n).set(hashes);
    const is64 = activeAbiBits === 64;
    const afterTransitions = activeExports.pf_optimize_spring_order_v1(
      n,
      toAbiPtr(base + hashesOff, is64),
      toAbiPtr(base + outOff, is64),
    );
    const outSlice = new Uint32Array(activeExports.memory.buffer, base + outOff, n);
    return {
      order: Array.from(outSlice),
      beforeTransitions,
      afterTransitions,
      tier: activeTier,
    };
  }

  const firstHash = hashes[0]!;
  const lastHash = hashes[n - 1]!;
  const distinct: number[] = [];
  const buckets = new Map<number, number[]>();
  for (let i = 1; i < n - 1; i++) {
    const h = hashes[i]!;
    const existing = buckets.get(h);
    if (existing) {
      existing.push(i);
    } else {
      distinct.push(h);
      buckets.set(h, [i]);
    }
  }

  const orderedBuckets: number[] = [];
  if (buckets.has(firstHash)) orderedBuckets.push(firstHash);
  for (const h of distinct) {
    if (h !== firstHash && h !== lastHash) orderedBuckets.push(h);
  }
  if (lastHash !== firstHash && buckets.has(lastHash)) {
    orderedBuckets.push(lastHash);
  }

  const order: number[] = [0];
  for (const b of orderedBuckets) {
    const indices = buckets.get(b);
    if (indices) order.push(...indices);
  }
  order.push(n - 1);

  let afterTransitions = 0;
  for (let i = 1; i < n; i++) {
    if (hashes[order[i]!] !== hashes[order[i - 1]!]) afterTransitions++;
  }

  return {
    order,
    beforeTransitions,
    afterTransitions,
    tier: 'js-typedarray',
  };
}

export function filterSoaBitmaskViaWasm64(
  masks: Uint32Array,
  requiredAll: number,
  groupAMask: number,
  groupBMask: number,
  groupCMask: number,
  outIndices?: Uint32Array,
): { readonly indices: Uint32Array; readonly count: number; readonly tier: WasmComputeTier } {
  const n = masks.length;
  const target = outIndices && outIndices.length >= n ? outIndices : new Uint32Array(n);
  if (n === 0) {
    return { indices: target.subarray(0, 0), count: 0, tier: activeTier };
  }

  const masksBytes = n * 4;
  const outOff = align16(masksBytes);
  const totalBytes = align16(outOff + masksBytes);

  if (activeExports && totalBytes <= activeScratchCapacity) {
    const base = activeScratchBase;
    new Uint32Array(activeExports.memory.buffer, base, n).set(masks);
    const is64 = activeAbiBits === 64;
    const count = activeExports.pf_soa_filter_bitmask_v1(
      n,
      toAbiPtr(base, is64),
      requiredAll >>> 0,
      groupAMask >>> 0,
      groupBMask >>> 0,
      groupCMask >>> 0,
      toAbiPtr(base + outOff, is64),
    );
    target.set(new Uint32Array(activeExports.memory.buffer, base + outOff, count), 0);
    return { indices: target.subarray(0, count), count, tier: activeTier };
  }

  const req = requiredAll >>> 0;
  const ga = groupAMask >>> 0;
  const gb = groupBMask >>> 0;
  const gc = groupCMask >>> 0;
  let count = 0;
  for (let i = 0; i < n; i++) {
    const m = masks[i]!;
    if (
      (m & req) === req &&
      (ga === 0 || (m & ga) !== 0) &&
      (gb === 0 || (m & gb) !== 0) &&
      (gc === 0 || (m & gc) !== 0)
    ) {
      target[count++] = i;
    }
  }
  return { indices: target.subarray(0, count), count, tier: 'js-typedarray' };
}

export function decideBookingViaWasm64(params: {
  readonly capacity: number;
  readonly waitCapacity: number;
  readonly confirmedCount: number;
  readonly waitCount: number;
  readonly remainingCredits: number;
  readonly allowWaitlist: boolean;
}): { readonly code: WasmBookingDecisionCode; readonly rawCode: number; readonly tier: WasmComputeTier } {
  let rawCode: number;
  let tier: WasmComputeTier = 'js-typedarray';
  if (activeExports) {
    rawCode = activeExports.pf_booking_decide_v1(
      params.capacity >>> 0,
      params.waitCapacity >>> 0,
      params.confirmedCount >>> 0,
      params.waitCount >>> 0,
      params.remainingCredits >>> 0,
      params.allowWaitlist ? 1 : 0,
    );
    tier = activeTier;
  } else if (params.remainingCredits <= 0) {
    rawCode = 10;
  } else if (params.confirmedCount < params.capacity) {
    rawCode = 1;
  } else if (!params.allowWaitlist) {
    rawCode = 11;
  } else if (params.waitCount < params.waitCapacity) {
    rawCode = 2;
  } else {
    rawCode = 12;
  }

  const codeMap: Record<number, WasmBookingDecisionCode> = {
    1: 'CONFIRMED',
    2: 'WAITLISTED',
    10: 'INSUFFICIENT_CREDITS',
    11: 'CAPACITY_EXCEEDED',
    12: 'WAITLIST_FULL',
  };
  return {
    code: codeMap[rawCode] ?? 'WAITLIST_FULL',
    rawCode,
    tier,
  };
}

const JS_CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let b = 0; b < 8; b++) {
      c = (c & 1) !== 0 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeWalCrc32ViaWasm64(bytes: Uint8Array): number {
  if (activeExports && bytes.byteLength <= activeScratchCapacity) {
    const base = activeScratchBase;
    if (bytes.byteLength > 0) {
      new Uint8Array(activeExports.memory.buffer, base, bytes.byteLength).set(bytes);
    }
    const is64 = activeAbiBits === 64;
    return activeExports.pf_crc32_ieee(toAbiPtr(base, is64), bytes.byteLength) >>> 0;
  }

  let crc = 0xffffffff;
  for (let i = 0; i < bytes.byteLength; i++) {
    const idx = (crc ^ bytes[i]!) & 0xff;
    crc = (crc >>> 8) ^ JS_CRC32_TABLE[idx]!;
  }
  return (~crc) >>> 0;
}

export interface SimdSpringHarmonicBoostMetrics {
  readonly forcesNewtons: readonly [number, number, number, number];
  readonly elasticEnergyJoules: readonly [number, number, number, number];
  readonly shearStressRatio01: readonly [number, number, number, number];
  readonly recoilFrequencyHz: readonly [number, number, number, number];
  readonly tier: WasmComputeTier;
}

const DEFAULT_FOUR_LANE_STIFFNESS = new Float32Array([95, 145, 240, 480]);

export function computeSpringHarmonicBoostViaWasm64Simd(
  travelMeters: number,
  velocityMps = 0,
  stiffnessNPerM: Float32Array = DEFAULT_FOUR_LANE_STIFFNESS,
): SimdSpringHarmonicBoostMetrics {
  const clampedX = Math.max(0, Math.min(1.2, travelMeters));
  const clampedV = Math.max(-3.5, Math.min(3.5, velocityMps));

  if (
    activeExports?.pf_simd_spring_harmonic_boost &&
    activeScratchCapacity >= 256
  ) {
    const inOff = align16(activeScratchBase);
    const outOff = align16(inOff + 32);
    const kView = new Float32Array(activeExports.memory.buffer, inOff, 4);
    for (let i = 0; i < 4; i += 1) {
      kView[i] = stiffnessNPerM[i] ?? DEFAULT_FOUR_LANE_STIFFNESS[i]!;
    }
    const is64 = activeAbiBits === 64;
    activeExports.pf_simd_spring_harmonic_boost(
      clampedX,
      clampedV,
      toAbiPtr(inOff, is64),
      toAbiPtr(outOff, is64),
    );
    const out = new Float32Array(activeExports.memory.buffer, outOff, 16);
    return {
      forcesNewtons: [out[0]!, out[1]!, out[2]!, out[3]!],
      elasticEnergyJoules: [out[4]!, out[5]!, out[6]!, out[7]!],
      shearStressRatio01: [out[8]!, out[9]!, out[10]!, out[11]!],
      recoilFrequencyHz: [out[12]!, out[13]!, out[14]!, out[15]!],
      tier: activeTier,
    };
  }

  const nonlinF = 1 + 0.18 * clampedX * clampedX;
  const nonlinE = 1 + 0.09 * clampedX * clampedX;
  const dampN = 14.5 * clampedV;
  const forces: [number, number, number, number] = [0, 0, 0, 0];
  const energy: [number, number, number, number] = [0, 0, 0, 0];
  const stress: [number, number, number, number] = [0, 0, 0, 0];
  const freq: [number, number, number, number] = [0, 0, 0, 0];
  for (let i = 0; i < 4; i += 1) {
    const k = Math.max(1, stiffnessNPerM[i] ?? DEFAULT_FOUR_LANE_STIFFNESS[i]!);
    const f = Math.max(0, k * clampedX * nonlinF + dampN);
    forces[i] = f;
    energy[i] = 0.5 * k * clampedX * clampedX * nonlinE;
    stress[i] = Math.min(1, f / 420);
    freq[i] = Math.sqrt(k / 62) / (2 * Math.PI);
  }
  return {
    forcesNewtons: forces,
    elasticEnergyJoules: energy,
    shearStressRatio01: stress,
    recoilFrequencyHz: freq,
    tier: 'js-typedarray',
  };
}

export function tessellatePackedPbrQuadsViaWasm64Simd(
  packedQuadsIn: Float32Array,
  quadCount: number,
  curvatureStrength = 0.72,
  aoIntensity = 0.48,
): { readonly packedQuadsOut: Float32Array; readonly outQuadCount: number; readonly tier: WasmComputeTier } {
  if (quadCount <= 0 || packedQuadsIn.length < quadCount * 36) {
    return { packedQuadsOut: new Float32Array(0), outQuadCount: 0, tier: activeTier };
  }

  const result = new Float32Array(quadCount * 144);

  if (
    activeExports?.pf_simd_tessellate_pbr_quads &&
    activeScratchCapacity >= 65_536
  ) {
    const maxBatch = Math.max(1, Math.floor((activeScratchCapacity - 128) / 720));
    const is64 = activeAbiBits === 64;
    let processed = 0;
    while (processed < quadCount) {
      const batch = Math.min(maxBatch, quadCount - processed);
      const inBytes = batch * 36 * 4;
      const inOff = align16(activeScratchBase);
      const outOff = align16(inOff + inBytes);
      new Float32Array(activeExports.memory.buffer, inOff, batch * 36).set(
        packedQuadsIn.subarray(processed * 36, (processed + batch) * 36),
      );
      activeExports.pf_simd_tessellate_pbr_quads(
        batch,
        curvatureStrength,
        aoIntensity,
        toAbiPtr(inOff, is64),
        toAbiPtr(outOff, is64),
      );
      result.set(
        new Float32Array(activeExports.memory.buffer, outOff, batch * 144),
        processed * 144,
      );
      processed += batch;
    }
    return { packedQuadsOut: result, outQuadCount: quadCount * 4, tier: activeTier };
  }

  const curv = Math.max(0, Math.min(1.5, curvatureStrength));
  const ao = Math.max(0, Math.min(1, aoIntensity));
  const midEdge = (aOff: number, bOff: number, src: Float32Array, scaleCurv: number): number[] => {
    const ax = src[aOff]!, ay = src[aOff + 1]!, az = src[aOff + 2]!;
    const anx = src[aOff + 3]!, any = src[aOff + 4]!, anz = src[aOff + 5]!;
    const ar = src[aOff + 6]!, ag = src[aOff + 7]!, ab = src[aOff + 8]!;
    const bx = src[bOff]!, by = src[bOff + 1]!, bz = src[bOff + 2]!;
    const bnx = src[bOff + 3]!, bny = src[bOff + 4]!, bnz = src[bOff + 5]!;
    const br = src[bOff + 6]!, bg = src[bOff + 7]!, bb = src[bOff + 8]!;
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const dotA = dx * anx + dy * any + dz * anz;
    const dotB = dx * bnx + dy * bny + dz * bnz;
    const disp = -0.18 * scaleCurv;
    const px = 0.5 * (ax + bx) + disp * (dotA * anx - dotB * bnx);
    const py = 0.5 * (ay + by) + disp * (dotA * any - dotB * bny);
    const pz = 0.5 * (az + bz) + disp * (dotA * anz - dotB * bnz);
    const rnx = anx + bnx, rny = any + bny, rnz = anz + bnz;
    const nl = Math.hypot(rnx, rny, rnz) || 1;
    const nx = rnx / nl, ny = rny / nl, nz = rnz / nl;
    const nCos = Math.max(-1, Math.min(1, anx * bnx + any * bny + anz * bnz));
    const ridge = (1 - nCos) * 0.5;
    const skyAo = Math.max(0.15, Math.min(1, 0.5 + 0.5 * nz));
    const gain = Math.max(0.76, Math.min(1.12, 1 - ao * (1 - skyAo) * 0.22 + ridge * 0.08));
    return [
      px, py, pz, nx, ny, nz,
      Math.min(255, Math.max(0, 0.5 * (ar + br) * gain)),
      Math.min(255, Math.max(0, 0.5 * (ag + bg) * gain)),
      Math.min(255, Math.max(0, 0.5 * (ab + bb) * gain)),
    ];
  };
  const midArr = (va: readonly number[], vb: readonly number[], scaleCurv: number): number[] => {
    const tmp = new Float32Array(18);
    tmp.set(va, 0);
    tmp.set(vb, 9);
    return midEdge(0, 9, tmp, scaleCurv);
  };
  const writeSub = (dstOff: number, vA: ArrayLike<number>, vB: ArrayLike<number>, vC: ArrayLike<number>, vD: ArrayLike<number>) => {
    result.set(vA, dstOff);
    result.set(vB, dstOff + 9);
    result.set(vC, dstOff + 18);
    result.set(vD, dstOff + 27);
  };

  for (let qi = 0; qi < quadCount; qi += 1) {
    const base = qi * 36;
    const v0 = packedQuadsIn.subarray(base, base + 9);
    const v1 = packedQuadsIn.subarray(base + 9, base + 18);
    const v2 = packedQuadsIn.subarray(base + 18, base + 27);
    const v3 = packedQuadsIn.subarray(base + 27, base + 36);
    const e01 = midEdge(base, base + 9, packedQuadsIn, curv);
    const e12 = midEdge(base + 9, base + 18, packedQuadsIn, curv);
    const e23 = midEdge(base + 18, base + 27, packedQuadsIn, curv);
    const e30 = midEdge(base + 27, base, packedQuadsIn, curv);
    const cH = midArr(e30, e12, curv);
    const cV = midArr(e01, e23, curv);
    const center = midArr(cH, cV, curv * 0.5);
    const outBase = qi * 144;
    writeSub(outBase, v0, e01, center, e30);
    writeSub(outBase + 36, e01, v1, e12, center);
    writeSub(outBase + 72, center, e12, v2, e23);
    writeSub(outBase + 108, e30, center, e23, v3);
  }
  return { packedQuadsOut: result, outQuadCount: quadCount * 4, tier: 'js-typedarray' };
}
