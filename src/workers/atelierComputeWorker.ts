/**
 * Off-Main-Thread Compute Web Worker for Pilates Flow Atelier.
 * Executes batch SoA bitmask filtering, Forme spring optimization, and WASM64 SIMD128
 * 1:4 Phong-curved PBR quad mesh tessellation off the UI main thread with zero-copy
 * Transferable `ArrayBuffer` transfers.
 */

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
      readonly tier: string;
      readonly workerComputeMs: number;
    };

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
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      id: req.id,
      kind: 'simd-tessellate-pbr-quads',
      cacheKey: req.cacheKey,
      packedQuadsOut: tess.packedQuadsOut,
      outQuadCount: tess.outQuadCount,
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
        workerSelf.postMessage(resp, [resp.packedQuadsOut.buffer]);
      } else {
        workerSelf.postMessage(resp);
      }
    });
  };
}
