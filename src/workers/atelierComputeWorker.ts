/**
 * Off-Main-Thread Compute Web Worker for Pilates Flow Atelier.
 * Executes batch SoA bitmask filtering, Forme spring optimization, and WASM64 SIMD128
 * 1:4 Phong-curved PBR quad mesh tessellation off the UI main thread with zero-copy
 * Transferable `ArrayBuffer` transfers (including pre-assembled 16-float-stride
 * WebGPU `GPUBuffer` vertex streams so the main thread skips `StudioQuadFace[]` unpacking).
 */

import {
  filterSoaBitmaskViaWasm64,
  initPilatesWasm64Bridge,
  optimizeSpringOrderViaWasm64,
  tessellatePackedPbrQuadsViaWasm64Simd,
} from '../wasm/pilatesWasm64Bridge';

const GPU_FLOATS_PER_VERTEX = 16;
const CORNER_UV_U = [0, 1, 1, 0] as const;
const CORNER_UV_V = [0, 0, 1, 1] as const;

export type AtelierWorkerRequest =
  | {
      readonly id: number;
      readonly kind: 'soa-bitmask-filter';
      readonly masks: Uint32Array;
      readonly requiredAll: number;
      readonly groupAMask: number;
      readonly groupBMask: number;
      readonly groupCMask: number;
    }
  | {
      readonly id: number;
      readonly kind: 'optimize-springs';
      readonly springs: readonly string[];
    }
  | {
      readonly id: number;
      readonly kind: 'simd-tessellate-pbr-quads';
      readonly cacheKey: string;
      readonly packedQuadsIn: Float32Array;
      /** Optional 4 floats per source quad: `[alpha, roleId, enhancedSpec, emissive]`. */
      readonly quadMatIn?: Float32Array;
      readonly quadCount: number;
      readonly curvatureStrength?: number;
      readonly aoIntensity?: number;
    };

export type AtelierWorkerResponse =
  | {
      readonly id: number;
      readonly kind: 'soa-bitmask-filter';
      readonly matchedIndices: Uint32Array;
      readonly tier: string;
    }
  | {
      readonly id: number;
      readonly kind: 'optimize-springs';
      readonly order: number[];
      readonly beforeTransitions: number;
      readonly afterTransitions: number;
      readonly tier: string;
    }
  | {
      readonly id: number;
      readonly kind: 'simd-tessellate-pbr-quads';
      readonly cacheKey: string;
      readonly packedQuadsOut: Float32Array;
      readonly outQuadCount: number;
      /** Pre-assembled 16-float-stride (`64` B/vertex) WebGPU/WebGL2 vertex buffer for direct `queue.writeBuffer`. */
      readonly gpuOpaqueVerticesOut: Float32Array;
      readonly gpuOpaqueVertexCount: number;
      readonly gpuOpaqueTriangleCount: number;
      readonly tier: string;
      readonly workerComputeMs: number;
    };

/**
 * Converts 36-float-per-quad SIMD tessellation output directly into the 16-float-per-vertex
 * (`64`-byte stride) hardware WebGPU `GPUBuffer` layout inside the worker thread so the main
 * thread never allocates `StudioQuadFace[]` objects or re-packs vertices.
 */
export function assembleGpuOpaqueVerticesFromPackedQuads(
  packedQuadsOut: Float32Array,
  outQuadCount: number,
  quadMatIn?: Float32Array,
): {
  readonly gpuOpaqueVerticesOut: Float32Array;
  readonly gpuOpaqueVertexCount: number;
  readonly gpuOpaqueTriangleCount: number;
} {
  const safeQuads = Math.max(0, Math.min(outQuadCount, Math.floor(packedQuadsOut.length / 36)));
  if (safeQuads === 0) {
    return {
      gpuOpaqueVerticesOut: new Float32Array(0),
      gpuOpaqueVertexCount: 0,
      gpuOpaqueTriangleCount: 0,
    };
  }

  const outBuf = new Float32Array(safeQuads * 6 * GPU_FLOATS_PER_VERTEX);
  let vertCursor = 0;
  let triCount = 0;
  const inv255 = 1 / 255;

  const writeCorner = (
    quadBase: number,
    ci: 0 | 1 | 2 | 3,
    alpha: number,
    roleId: number,
    spec: number,
    emissive: number,
  ) => {
    const src = quadBase + ci * 9;
    const dst = vertCursor * GPU_FLOATS_PER_VERTEX;
    outBuf[dst] = packedQuadsOut[src]!;
    outBuf[dst + 1] = packedQuadsOut[src + 1]!;
    outBuf[dst + 2] = packedQuadsOut[src + 2]!;

    const rnx = packedQuadsOut[src + 3]!;
    const rny = packedQuadsOut[src + 4]!;
    const rnz = packedQuadsOut[src + 5]!;
    const nl = Math.hypot(rnx, rny, rnz);
    if (nl > 1e-7) {
      const invNl = 1 / nl;
      outBuf[dst + 3] = rnx * invNl;
      outBuf[dst + 4] = rny * invNl;
      outBuf[dst + 5] = rnz * invNl;
    } else {
      outBuf[dst + 3] = 0;
      outBuf[dst + 4] = 0;
      outBuf[dst + 5] = 1;
    }

    outBuf[dst + 6] = packedQuadsOut[src + 6]! * inv255;
    outBuf[dst + 7] = packedQuadsOut[src + 7]! * inv255;
    outBuf[dst + 8] = packedQuadsOut[src + 8]! * inv255;
    outBuf[dst + 9] = alpha;
    outBuf[dst + 10] = roleId;
    outBuf[dst + 11] = spec;
    outBuf[dst + 12] = emissive;
    outBuf[dst + 13] = 0;
    outBuf[dst + 14] = CORNER_UV_U[ci]!;
    outBuf[dst + 15] = CORNER_UV_V[ci]!;
    vertCursor += 1;
  };

  const matQuadCap = quadMatIn ? Math.floor(quadMatIn.length / 4) : 0;

  for (let sqIdx = 0; sqIdx < safeQuads; sqIdx += 1) {
    const srcQi = sqIdx >> 2;
    let alpha = 1;
    let roleId = 0;
    let spec = 0.38;
    let emissive = 0;
    if (quadMatIn && srcQi < matQuadCap) {
      const mOff = srcQi * 4;
      alpha = quadMatIn[mOff]!;
      roleId = quadMatIn[mOff + 1]!;
      spec = quadMatIn[mOff + 2]!;
      emissive = quadMatIn[mOff + 3]!;
    }
    if (alpha < 0.995) continue;

    const qb = sqIdx * 36;
    const v0x = packedQuadsOut[qb]!;
    const v0y = packedQuadsOut[qb + 1]!;
    const v0z = packedQuadsOut[qb + 2]!;
    const e1x = packedQuadsOut[qb + 9]! - v0x;
    const e1y = packedQuadsOut[qb + 10]! - v0y;
    const e1z = packedQuadsOut[qb + 11]! - v0z;
    const e2x = packedQuadsOut[qb + 18]! - v0x;
    const e2y = packedQuadsOut[qb + 19]! - v0y;
    const e2z = packedQuadsOut[qb + 20]! - v0z;
    const e4x = packedQuadsOut[qb + 27]! - v0x;
    const e4y = packedQuadsOut[qb + 28]! - v0y;
    const e4z = packedQuadsOut[qb + 29]! - v0z;

    const cAx = e1y * e2z - e1z * e2y;
    const cAy = e1z * e2x - e1x * e2z;
    const cAz = e1x * e2y - e1y * e2x;
    const cBx = e2y * e4z - e2z * e4y;
    const cBy = e2z * e4x - e2x * e4z;
    const cBz = e2x * e4y - e2y * e4x;

    if (cAx * cAx + cAy * cAy + cAz * cAz > 1e-18) {
      writeCorner(qb, 0, alpha, roleId, spec, emissive);
      writeCorner(qb, 1, alpha, roleId, spec, emissive);
      writeCorner(qb, 2, alpha, roleId, spec, emissive);
      triCount += 1;
    }
    if (cBx * cBx + cBy * cBy + cBz * cBz > 1e-18) {
      writeCorner(qb, 0, alpha, roleId, spec, emissive);
      writeCorner(qb, 2, alpha, roleId, spec, emissive);
      writeCorner(qb, 3, alpha, roleId, spec, emissive);
      triCount += 1;
    }
  }

  return {
    gpuOpaqueVerticesOut: outBuf,
    gpuOpaqueVertexCount: vertCursor,
    gpuOpaqueTriangleCount: triCount,
  };
}

export async function executeAtelierComputeJob(
  req: AtelierWorkerRequest,
): Promise<AtelierWorkerResponse> {
  await initPilatesWasm64Bridge();
  if (req.kind === 'soa-bitmask-filter') {
    const res = filterSoaBitmaskViaWasm64(
      req.masks,
      req.requiredAll,
      req.groupAMask,
      req.groupBMask,
      req.groupCMask,
    );
    const copy = new Uint32Array(res.count);
    copy.set(res.indices);
    return {
      id: req.id,
      kind: 'soa-bitmask-filter',
      matchedIndices: copy,
      tier: res.tier,
    };
  }
  if (req.kind === 'simd-tessellate-pbr-quads') {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const tess = tessellatePackedPbrQuadsViaWasm64Simd(
      req.packedQuadsIn,
      req.quadCount,
      req.curvatureStrength ?? 0.76,
      req.aoIntensity ?? 0.52,
    );
    const gpuPacked = assembleGpuOpaqueVerticesFromPackedQuads(
      tess.packedQuadsOut,
      tess.outQuadCount,
      req.quadMatIn,
    );
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      id: req.id,
      kind: 'simd-tessellate-pbr-quads',
      cacheKey: req.cacheKey,
      packedQuadsOut: tess.packedQuadsOut,
      outQuadCount: tess.outQuadCount,
      gpuOpaqueVerticesOut: gpuPacked.gpuOpaqueVerticesOut,
      gpuOpaqueVertexCount: gpuPacked.gpuOpaqueVertexCount,
      gpuOpaqueTriangleCount: gpuPacked.gpuOpaqueTriangleCount,
      tier: tess.tier,
      workerComputeMs: Math.round(Math.max(0, t1 - t0) * 1000) / 1000,
    };
  }
  const opt = optimizeSpringOrderViaWasm64(req.springs);
  return {
    id: req.id,
    kind: 'optimize-springs',
    order: opt.order,
    beforeTransitions: opt.beforeTransitions,
    afterTransitions: opt.afterTransitions,
    tier: opt.tier,
  };
}

// Attach message handler only when running inside a dedicated Web Worker global scope
if (
  typeof self !== 'undefined' &&
  typeof (self as unknown as { postMessage?: unknown }).postMessage === 'function' &&
  typeof document === 'undefined'
) {
  const workerSelf = self as unknown as {
    onmessage: ((ev: MessageEvent<AtelierWorkerRequest>) => void) | null;
    postMessage: (msg: AtelierWorkerResponse, transfer?: Transferable[]) => void;
  };
  workerSelf.onmessage = (ev: MessageEvent<AtelierWorkerRequest>) => {
    void executeAtelierComputeJob(ev.data).then((resp) => {
      if (resp.kind === 'soa-bitmask-filter') {
        workerSelf.postMessage(resp, [resp.matchedIndices.buffer]);
      } else if (resp.kind === 'simd-tessellate-pbr-quads') {
        const transfers: Transferable[] = [resp.packedQuadsOut.buffer];
        if (
          resp.gpuOpaqueVerticesOut.buffer !== resp.packedQuadsOut.buffer &&
          resp.gpuOpaqueVerticesOut.byteLength > 0
        ) {
          transfers.push(resp.gpuOpaqueVerticesOut.buffer);
        }
        workerSelf.postMessage(resp, transfers);
      } else {
        workerSelf.postMessage(resp);
      }
    });
  };
}
