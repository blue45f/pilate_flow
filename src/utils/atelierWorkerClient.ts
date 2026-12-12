/**
 * Zero-Copy Off-Main-Thread Worker Pool Client with automatic inline fallback for SSR / jsdom.
 */

import {
  executeAtelierComputeJob,
  type AtelierWorkerRequest,
  type AtelierWorkerResponse,
} from '../workers/atelierComputeWorker';

let sharedWorker: Worker | null = null;
let workerFailed = false;
let nextReqId = 1;
const pending = new Map<number, (res: AtelierWorkerResponse) => void>();

function getOrSpawnWorker(): Worker | null {
  if (workerFailed || typeof Worker === 'undefined' || typeof window === 'undefined') {
    return null;
  }
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    return null;
  }
  if (sharedWorker) return sharedWorker;

  try {
    sharedWorker = new Worker(
      new URL('../workers/atelierComputeWorker.ts', import.meta.url),
      { type: 'module' },
    );
    sharedWorker.onmessage = (ev: MessageEvent<AtelierWorkerResponse>) => {
      const resolver = pending.get(ev.data.id);
      if (resolver) {
        pending.delete(ev.data.id);
        resolver(ev.data);
      }
    };
    sharedWorker.onerror = () => {
      workerFailed = true;
      sharedWorker?.terminate();
      sharedWorker = null;
    };
    return sharedWorker;
  } catch {
    workerFailed = true;
    return null;
  }
}

export async function dispatchOffThreadSpringOptimization(springs: readonly string[]): Promise<{
  readonly order: number[];
  readonly beforeTransitions: number;
  readonly afterTransitions: number;
  readonly tier: string;
}> {
  const id = nextReqId++;
  const req: AtelierWorkerRequest = { id, kind: 'optimize-springs', springs };
  const worker = getOrSpawnWorker();
  if (!worker) {
    const res = await executeAtelierComputeJob(req);
    if (res.kind !== 'optimize-springs') {
      throw new Error('Unexpected compute response');
    }
    return res;
  }

  return new Promise((resolve) => {
    pending.set(id, (resp) => {
      if (resp.kind === 'optimize-springs') {
        resolve(resp);
      }
    });
    worker.postMessage(req);
  });
}
