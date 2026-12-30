// Times belong to the original clips, independent of wall time or the selected speed.
export interface ClipTimes {
  a: number;
  b: number;
}

export interface Selection {
  start: ClipTimes;
  end?: ClipTimes;
}

export interface PlaybackSection extends Selection {
  end: ClipTimes;
  ratio: number;
}

export const beginning: ClipTimes = { a: 0, b: 0 };
export const wholeClip: Selection = { start: beginning };
export const minSection = 0.15;

export function limitTime(value: number, duration: number) {
  return Number.isFinite(value) && Number.isFinite(duration)
    ? Math.max(0, Math.min(value, duration))
    : 0;
}

export function sectionFor(
  length: ClipTimes,
  selection: Selection,
  comparing: boolean,
): PlaybackSection {
  const start = {
    a: limitTime(selection.start.a, length.a),
    b: comparing ? limitTime(selection.start.b, length.b) : 0,
  };
  const span = Math.min(length.a - start.a, comparing ? length.b - start.b : Infinity);
  const end = selection.end
    ? {
        a: limitTime(selection.end.a, length.a),
        b: comparing ? limitTime(selection.end.b, length.b) : 0,
      }
    : { a: start.a + span, b: comparing ? start.b + span : 0 };
  const ratio = comparing && end.a > start.a ? (end.b - start.b) / (end.a - start.a) : 1;
  return { start, end, ratio };
}

export function usableSpan(start: ClipTimes, end: ClipTimes, comparing: boolean) {
  // The scrubbers are accurate to hundredths. Ignore floating point subtraction noise.
  const minimum = minSection - 1e-8;
  return end.a - start.a >= minimum && (!comparing || end.b - start.b >= minimum);
}

export function alignedTime(section: PlaybackSection, a: number, durationB: number) {
  return limitTime(section.start.b + (a - section.start.a) * section.ratio, durationB);
}

// The primary clock never changes to accommodate the second clip. With one anchor
// both advance in real time; two anchors map the same fraction of each section.
export function correctDrift(
  follower: HTMLVideoElement,
  section: PlaybackSection,
  primaryTime: number,
  speed: number,
  force = false,
) {
  if (follower.readyState < 1 || (!force && follower.seeking)) return;
  const target = alignedTime(
    section,
    primaryTime,
    Number.isFinite(follower.duration) ? follower.duration : section.end.b,
  );
  const delta = target - follower.currentTime;
  const rate = section.ratio * speed;
  // Decoders have different playback-rate limits. For extreme ratios use the
  // primary clock to step the follower in small jumps instead of letting it drift.
  if (rate < 0.1 || rate > 8) {
    if (!follower.paused) follower.pause();
    if (force || Math.abs(delta) > 0.04) follower.currentTime = target;
    return;
  }
  if (force || Math.abs(delta) > 0.095) {
    if (Math.abs(delta) > 0.003) follower.currentTime = target;
    if (follower.playbackRate !== rate) follower.playbackRate = rate;
  } else {
    const requestedRate = rate * (1 + Math.max(-0.05, Math.min(delta * 0.6, 0.05)));
    if (Math.abs(requestedRate - follower.playbackRate) > 0.008)
      follower.playbackRate = requestedRate;
  }
}
