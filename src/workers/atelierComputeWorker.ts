/**
 * Off-Main-Thread Compute Web Worker for Pilates Flow Atelier.
 * Executes batch SoA bitmask filtering, Forme spring optimization, and KST schedule expansion
 * off the UI main thread with zero-copy `ArrayBuffer` transfers.
 */

import {
  filterSoaBitmaskViaWasm64,
  initPilatesWasm64Bridge,
  optimizeSpringOrderViaWasm64,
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
      } else {
        workerSelf.postMessage(resp);
      }
    });
  };
}
