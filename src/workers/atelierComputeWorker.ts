/**
 * Off-Main-Thread Compute Web Worker for Pilates Flow Atelier.
 * Executes batch SoA bitmask filtering, Forme spring optimization, and WASM64 SIMD128
 * 1:4 Phong-curved PBR quad mesh tessellation off the UI main thread with zero-copy
 * Transferable `ArrayBuffer` transfers (including pre-assembled 16-float-stride
 * WebGPU `GPUBuffer` vertex streams so the main thread skips `StudioQuadFace[]` unpacking).
 */

import { FLOATS_PER_VERTEX, writePackedStudioVertices } from '../features/studioSurfaces/packSurfaceVertices';
import type { StudioSurfaceSpan } from '../features/studioSurfaces/studioSurfaceFrame';
import {
  filterSoaBitmaskViaWasm64,
  initPilatesWasm64Bridge,
  optimizeSpringOrderViaWasm64,
  tessellatePackedPbrQuadsViaWasm64Simd,
} from '../wasm/pilatesWasm64Bridge';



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
      readonly surfaceSpans?: readonly StudioSurfaceSpan[];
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
  surfaceSpans?: readonly StudioSurfaceSpan[],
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

  const outBuf = new Float32Array(safeQuads * 6 * FLOATS_PER_VERTEX);
  const { vertexCount, addedTriangles } = writePackedStudioVertices(
    outBuf, 0, packedQuadsOut, safeQuads, quadMatIn, surfaceSpans,
  );
  return {
    gpuOpaqueVerticesOut: outBuf,
    gpuOpaqueVertexCount: vertexCount,
    gpuOpaqueTriangleCount: addedTriangles,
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
      req.surfaceSpans,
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
