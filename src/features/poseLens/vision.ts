import type { PoseLandmarkerOptions } from '@mediapipe/tasks-vision';
import type { InferenceRequest, InferenceResponse } from './inference.worker';
import type { Frame, Poses } from './motion';

const root = '/models/pose/wasm';
const bundle = root + '/vision_bundle.mjs';
const options: PoseLandmarkerOptions = {
  baseOptions: { modelAssetPath: '/models/pose/pose_landmarker_lite.task', delegate: 'CPU' },
  runningMode: 'VIDEO',
  // Detect a second person so we can withhold single-subject metrics.
  numPoses: 2,
  minPoseDetectionConfidence: 0.55,
  minPosePresenceConfidence: 0.55,
  minTrackingConfidence: 0.55,
  outputSegmentationMasks: false,
};

interface Detector {
  kind: 'worker' | 'main';
  read: (video: HTMLVideoElement, timestamp: number) => Promise<Poses>;
  close: () => void;
}

export type VisionState = 'loading' | Detector['kind'] | 'unavailable';

async function openWorker(signal: AbortSignal): Promise<Detector> {
  const worker = new Worker(new URL('./inference.worker.ts', import.meta.url));
  let rejectPending: (() => void) | undefined;
  let closed = false;
  const close = () => {
    // An abort during startup can also reach the rejected open request.
    if (closed) return;
    closed = true;
    signal.removeEventListener('abort', close);
    rejectPending?.();
    worker.terminate();
  };
  signal.addEventListener('abort', close, { once: true });

  const ask = (request: InferenceRequest) =>
    new Promise<Poses>((resolve, reject) => {
      const fail = () => {
        clearTimeout(timer);
        rejectPending = undefined;
        reject(new Error('Pose worker unavailable'));
      };
      const timer = setTimeout(fail, request.kind === 'open' ? 30000 : 5000);
      rejectPending = fail;
      worker.onmessage = ({ data }: MessageEvent<InferenceResponse>) => {
        clearTimeout(timer);
        rejectPending = undefined;
        if (data.kind === 'unavailable') fail();
        else resolve(data.kind === 'result' ? data.people : []);
      };
      worker.onerror = fail;
      worker.onmessageerror = fail;
      try {
        worker.postMessage(request, request.kind === 'sample' ? [request.bitmap] : []);
      } catch {
        if (request.kind === 'sample') request.bitmap.close();
        fail();
      }
    });

  try {
    await ask({ kind: 'open', bundle, root, options });
    return {
      kind: 'worker',
      async read(video, timestamp) {
        const ratio = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
        const bitmap = await createImageBitmap(video, {
          resizeWidth: Math.max(1, Math.round(video.videoWidth * ratio)),
          resizeHeight: Math.max(1, Math.round(video.videoHeight * ratio)),
        });
        if (signal.aborted) {
          bitmap.close();
          return [];
        }
        return ask({ kind: 'sample', bitmap, timestamp });
      },
      close,
    };
  } catch (error) {
    close();
    throw error;
  }
}

async function openMain(signal: AbortSignal): Promise<Detector> {
  const vision: typeof import('@mediapipe/tasks-vision') = await import(/* @vite-ignore */ bundle);
  const files = await vision.FilesetResolver.forVisionTasks(root);
  signal.throwIfAborted();
  const landmarker = await vision.PoseLandmarker.createFromOptions(files, options);
  return {
    kind: 'main',
    async read(video, timestamp) {
      const result = landmarker.detectForVideo(video, timestamp);
      try {
        return result.landmarks;
      } finally {
        result.close();
      }
    },
    close: () => landmarker.close(),
  };
}

// A decode callback schedules at most one pending inference. Media time drives
// kinematics, while the model itself requires a strictly increasing clock even on seeks.
export function observeVideo(
  video: HTMLVideoElement,
  onFrame: (frame: Frame) => void,
  onState: (state: VisionState) => void,
  onSeek: () => void,
  onInterrupted: () => void = () => {},
): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  let detector: Detector | undefined;
  let pending = false;
  let lastMediaTime = -1;
  let lastRead = -Infinity;
  let lastTimestamp = 0;
  let seekId = 0;
  let callback = 0;
  let watchdog: ReturnType<typeof setTimeout> | undefined;
  function clearWatchdog() {
    clearTimeout(watchdog);
    watchdog = undefined;
  }
  function armWatchdog() {
    clearWatchdog();
    if (video.paused || video.ended || signal.aborted) return;
    watchdog = setTimeout(() => {
      if (!signal.aborted && !video.paused && !video.ended && !video.seeking) onInterrupted();
    }, 680);
  }
  const useVideoFrames = typeof video.requestVideoFrameCallback === 'function';

  function unschedule() {
    if (useVideoFrames) video.cancelVideoFrameCallback(callback);
    else cancelAnimationFrame(callback);
  }

  function close() {
    if (signal.aborted) return;
    unschedule();
    clearWatchdog();
    controller.abort();
    if (detector?.kind === 'main') detector.close();
    detector = undefined;
  }

  function unavailable() {
    if (signal.aborted) return;
    close();
    onState('unavailable');
  }

  async function start(preferWorker: boolean) {
    try {
      const next = preferWorker ? await openWorker(signal) : await openMain(signal);
      if (signal.aborted) {
        next.close();
        return;
      }
      detector = next;
      onState(next.kind);
      armWatchdog();
      sample();
    } catch {
      if (signal.aborted) return;
      if (preferWorker) void start(false);
      else unavailable();
    }
  }

  function sample(presentation?: Event | number) {
    if (
      !detector ||
      pending ||
      signal.aborted ||
      video.readyState < 2 ||
      !video.videoWidth ||
      !video.videoHeight ||
      video.seeking ||
      document.hidden
    )
      return;
    const now = performance.now();
    const t = video.currentTime;
    if (!Number.isFinite(t) || t < 0 || t === lastMediaTime) return;
    if (!video.paused && now - lastRead < (detector.kind === 'worker' ? 54 : 100)) return;
    // A local video's playback clock may be one frame ahead of the picture.
    // Keep the callback's presentation time as a separate replay anchor.
    // Live stream clocks can have a different origin, and a pause or seek
    // must always be checked against the actual stopped cursor.
    const presentedAt =
      typeof presentation === 'number' &&
      !video.srcObject &&
      !video.paused &&
      presentation >= 0 &&
      Math.abs(presentation - t) <= 0.12
        ? presentation
        : undefined;
    const width = video.videoWidth;
    const height = video.videoHeight;
    const epoch = seekId;
    lastTimestamp = Math.max(lastTimestamp + 1, Math.round(now));
    lastRead = now;
    lastMediaTime = t;
    pending = true;
    void detector
      .read(video, lastTimestamp)
      .then((people) => {
        if (signal.aborted || epoch !== seekId) return;
        // Discard detector output that's visibly behind the playing footage.
        // When paused, request the actual stopped frame instead of stale data.
        if (Math.abs(video.currentTime - t) > (video.paused ? 0.001 : 0.45)) return;
        armWatchdog();
        onFrame({ t, width, height, people, presentedAt });
      })
      .catch(() => {
        if (signal.aborted || epoch !== seekId) return;
        if (detector?.kind === 'worker') {
          detector.close();
          detector = undefined;
          lastMediaTime = -1;
          lastRead = -Infinity;
          clearWatchdog();
          onState('loading');
          void start(false);
        } else unavailable();
      })
      .finally(() => {
        pending = false;
        if (epoch !== seekId || video.paused) sample();
      });
  }

  function tick(_now?: number, metadata?: VideoFrameCallbackMetadata) {
    if (signal.aborted) return;
    sample(metadata?.mediaTime);
    if (useVideoFrames) callback = video.requestVideoFrameCallback(tick);
    else if (!video.paused) callback = requestAnimationFrame(tick);
  }

  video.addEventListener(
    'seeking',
    () => {
      clearWatchdog();
      seekId++;
      lastMediaTime = -1;
      lastRead = -Infinity;
      onSeek();
    },
    { signal },
  );
  video.addEventListener('play', armWatchdog, { signal });
  video.addEventListener(
    'pause',
    () => {
      clearWatchdog();
      sample();
    },
    { signal },
  );
  video.addEventListener(
    'seeked',
    () => {
      armWatchdog();
      sample();
    },
    { signal },
  );
  video.addEventListener('loadeddata', sample, { signal });
  video.addEventListener('ended', sample, { signal });
  if (!useVideoFrames)
    video.addEventListener(
      'play',
      () => {
        unschedule();
        tick();
      },
      { signal },
    );
  tick();
  void start(
    typeof Worker !== 'undefined' &&
      typeof createImageBitmap === 'function' &&
      typeof OffscreenCanvas !== 'undefined',
  );
  return close;
}
