// Timestamps refer to the clip, not wall time or playback speed. Some variable
// rate files report a duration that differs from the next presentation time.
export interface PresentedFrame {
  start: number;
  duration: number | null;
}
export type Direction = -1 | 1;
export type FrameTarget = number | 'first' | 'last' | null;
type ReadAt = (seconds: number) => Promise<PresentedFrame>;
const inset = 0.0005;

export function frameInteriorTime(start: number) {
  return start === 0 ? start : start + inset;
}

function frameTime(video: HTMLVideoElement): PresentedFrame {
  const frame = new VideoFrame(video);
  try {
    const start = frame.timestamp / 1e6;
    if (!Number.isFinite(start) || start < 0)
      throw new RangeError('Unusable presentation timestamp');
    return { start, duration: frame.duration && frame.duration > 0 ? frame.duration / 1e6 : null };
  } finally {
    frame.close();
  }
}

// Seek just inside each frame, away from the decoder's rounding at an edge.
// A bounded check of the preceding sample avoids skipping frames when a
// container overstates the duration. Inconclusive clocks get time controls.
export async function adjacentFrame(
  frame: PresentedFrame,
  direction: Direction,
  duration: number,
  readAt: ReadAt,
): Promise<FrameTarget> {
  const { start } = frame;
  if (!Number.isFinite(duration + start) || start < 0 || start >= duration) return null;
  const verified = async (stamp: number) => {
    const target = frameInteriorTime(stamp);
    return (await readAt(target)).start === stamp ? target : null;
  };
  if (direction === -1) {
    if (start <= inset) return 'first';
    const before = await readAt(start - inset);
    if (before.start < 0 || before.start + inset >= start) return null;
    return verified(before.start);
  }
  let span = frame.duration || 1 / 30;
  let next: PresentedFrame | undefined;
  for (let attempt = 0; attempt < 7; attempt++) {
    const target = Math.min(start + span + inset, duration - inset);
    if (target <= start) return 'last';
    const candidate = await readAt(target);
    if (candidate.start > start + inset) {
      next = candidate;
      break;
    }
    if (candidate.start !== start) return null;
    if (target >= duration - inset) return 'last';
    span *= 2;
  }
  if (!next) return null;
  for (let attempt = 0; attempt < 8; attempt++) {
    if (next.start + inset >= duration) return null;
    const before = await readAt(next.start - inset);
    if (before.start === start) return verified(next.start);
    if (before.start <= start || before.start >= next.start - inset) return null;
    next = before;
  }
  return null;
}

function waitFor(
  video: HTMLVideoElement,
  event: 'loadedmetadata' | 'seeked',
  signal: AbortSignal,
  update: () => void,
) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    function finish() {
      cleanup();
      resolve();
    }
    function fail() {
      cleanup();
      reject(new Error('Frame probe interrupted'));
    }
    function cleanup() {
      video.removeEventListener(event, finish);
      video.removeEventListener('error', fail);
      signal.removeEventListener('abort', fail);
    }
    video.addEventListener(event, finish);
    video.addEventListener('error', fail);
    signal.addEventListener('abort', fail);
    try {
      update();
    } catch {
      fail();
    }
  });
}

// Use a short-lived, non-playing decoder for the local blob. Seeking on the
// displayed video during the probe would feed transient frames to the tracker.
export async function stepTarget(
  video: HTMLVideoElement,
  direction: Direction,
  duration: number,
  signal: AbortSignal,
): Promise<FrameTarget> {
  const url = video.currentSrc || video.src;
  if (signal.aborted || !url.startsWith('blob:') || typeof VideoFrame !== 'function') return null;
  const probe = document.createElement('video');
  const pending = new AbortController();
  const stop = () => pending.abort();
  signal.addEventListener('abort', stop, { once: true });
  const timer = setTimeout(stop, 2400);
  try {
    const cursor = video.currentTime;
    probe.muted = true;
    probe.playsInline = true;
    probe.preload = 'auto';
    await waitFor(probe, 'loadedmetadata', pending.signal, () => {
      probe.src = url;
    });
    const at: ReadAt = async (time) => {
      await waitFor(probe, 'seeked', pending.signal, () => {
        probe.currentTime = time;
      });
      const stamp = frameTime(probe);
      if (stamp.start > time + inset) throw new RangeError('Inconsistent frame clock');
      return stamp;
    };
    const here = await at(cursor);
    if (
      Math.abs(here.start - cursor) > inset &&
      (await at(here.start + inset)).start !== here.start
    )
      return null;
    return await adjacentFrame(here, direction, duration, at);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
    probe.removeAttribute('src');
    probe.load();
  }
}

export interface PauseMark {
  time: number;
  visits: number;
}

// This list lives for a single clip, independently of the automatic motion pins.
export function rememberPause(previous: readonly PauseMark[], time: number): readonly PauseMark[] {
  if (!Number.isFinite(time) || time < 0) return previous;
  const match = previous.find((entry) => Math.abs(entry.time - time) < 0.12);
  return [
    { time, visits: (match?.visits ?? 0) + 1 },
    ...previous.filter((entry) => entry !== match),
  ]
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 6);
}
