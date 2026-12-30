import { frameInteriorTime } from './frameNavigation';
import { sides, type Cycle, type Motion, type Side } from './motion';

export type Direction = 'closing' | 'opening';
export type Moment = 'start' | 'turn' | 'end';

interface Measure {
  readonly t: number;
  readonly angle: number;
}

export interface Attempt extends Record<Moment, Measure> {
  readonly side: Side;
  readonly direction: Direction;
  readonly trace: readonly Measure[];
}

type Sample = { t: number; anchor: number } & Record<
  Side,
  { angle: number; steady: boolean } | null
>;

// These are conservative replay filters, not thresholds for exercise performance.
// An attempted rep can count on the live timer without qualifying for review.
const longestStep = 0.25;
const epsilon = 1e-6;
const capacity = 6;

function sample(motion: Motion, side: Side) {
  const { angle, steady } = motion[side];
  return angle === null ? null : { angle, steady };
}

function completedAttempt(window: readonly Sample[], cycle: Cycle, side: Side): Attempt | null {
  const from = cycle.completed - cycle.seconds;
  const frames = window.filter(({ t }) => t >= from - epsilon && t <= cycle.completed + epsilon);
  if (frames.length < 7 || Math.abs(frames[0].t - from) > epsilon) return null;
  const trace: Measure[] = [];
  const useFrames = frames.every((point, i) => !i || point.anchor > frames[i - 1].anchor);
  for (const frame of frames) {
    const value = frame[side];
    const previous = trace.at(-1);
    const t = useFrames ? frame.anchor : frame.t;
    if (!value || (previous && t - previous.t > longestStep + epsilon)) return null;
    trace.push({ t, angle: value.angle });
  }

  // The live counter's peak is smoothed. Replay a real, supported observation
  // near that event, never a reconstructed angle or a timestamp between frames.
  const start = trace[0];
  const end = trace[trace.length - 1];
  const peak = trace[frames.findIndex((frame) => frame.t === cycle.peak)];
  if (!peak) return null;
  const sign = Math.sign(peak.angle - start.angle);
  const change = (point: Measure) => sign * (point.angle - start.angle);
  // A single large sample cannot define a turn. Find the largest excursion
  // supported by two consecutive frames. A brief hold often contains several
  // comparable frames; use the middle observed one, not the first small wobble.
  const depth = trace.map(change);
  let supported = 0;
  for (let i = 1; i < depth.length; i++) {
    supported = Math.max(supported, Math.min(depth[i - 1], depth[i]));
  }
  if (supported < 25 || Math.max(...depth) - supported > 8) return null;
  const candidates = trace.filter(
    (point, i) =>
      i >= 2 &&
      i < trace.length - 2 &&
      frames[i][side]?.steady &&
      Math.abs(depth[i] - supported) <= 3 &&
      depth[i] >= 25 &&
      point.t - start.t >= 0.18 &&
      end.t - point.t >= 0.18 &&
      Math.abs(depth[i] - depth[i - 1]) <= 8 &&
      Math.abs(depth[i] - depth[i + 1]) <= 8,
  );
  if (!candidates.some((point) => Math.abs(point.t - peak.t) <= longestStep)) return null;
  const turn = candidates[Math.floor((candidates.length - 1) / 2)];

  // Reject incomplete returns and multiple reversals that would put two
  // different movements in one start–turn–return diagram.
  const band = Math.max(12, 0.3 * change(turn));
  if (Math.abs(change(end)) > band) return null;
  let progress = 0;
  for (const point of trace) {
    const distance = point.t < turn.t ? change(point) : change(turn) - change(point);
    if (point === turn) progress = 0;
    if (progress - distance > band) return null;
    progress = Math.max(progress, distance);
  }

  const stride = Math.ceil(trace.length / 80);
  return {
    side,
    direction: sign > 0 ? 'opening' : 'closing',
    start,
    turn,
    end,
    trace: trace.filter((p, i) => i % stride === 0 || p === turn || p === end),
  };
}

function remember(list: readonly Attempt[], next: Attempt) {
  const sameSide = list.filter(({ side }) => side === next.side);
  // A loop or a second pass over the same source frames isn't a new attempt.
  const unique = sameSide.filter((row) => {
    if (row.direction !== next.direction) return true;
    const overlap = Math.min(row.end.t, next.end.t) - Math.max(row.start.t, next.start.t);
    const shorter = Math.min(row.end.t - row.start.t, next.end.t - next.start.t);
    return Math.abs(row.turn.t - next.turn.t) > 0.35 && overlap < shorter / 2;
  });
  return [...list.filter(({ side }) => side !== next.side), ...unique.slice(1 - capacity), next];
}

// Per source and joint. Store time and projected angles only, no frames or landmarks.
export class AttemptHistory {
  private window: Sample[] = [];
  private recorded: readonly Attempt[] = [];
  private ratio = 0;

  get attempts() {
    return this.recorded;
  }

  interrupt() {
    this.window = [];
  }

  clear() {
    this.interrupt();
    this.recorded = [];
    this.ratio = 0;
  }

  observe(motion: Motion, presentedAt?: number) {
    if (this.ratio !== motion.aspectRatio) this.clear();
    this.ratio = motion.aspectRatio;
    const { t } = motion;
    const last = this.window.at(-1);
    if (last?.t === t) return this.recorded;
    if (last && (last.t > t || t - last.t > longestStep + epsilon)) this.interrupt();
    const anchor = presentedAt === undefined ? t : frameInteriorTime(presentedAt);
    this.window.push({ t, anchor, left: sample(motion, 'left'), right: sample(motion, 'right') });
    // The counter accepts at most 20 source seconds. At 0.25× playback the
    // worker can supply at most 1,482 samples in that interval.
    while (this.window.length > 1600 || this.window[0].t < t - 20 - epsilon) this.window.shift();
    for (const side of sides) {
      const cycle = motion[side].last;
      if (cycle?.completed !== t) continue;
      const attempt = completedAttempt(this.window, cycle, side);
      if (attempt) this.recorded = remember(this.recorded, attempt);
    }
    return this.recorded;
  }
}

export function reviewState(attempt: Attempt, current: Motion | null) {
  const reading = current?.[attempt.side];
  if (!reading?.steady || reading.angle === null || !current) return 'unclear';
  if (
    Math.abs(current.t - attempt.turn.t) <= 0.001 &&
    Math.abs(reading.angle - attempt.turn.angle) > 5
  )
    return 'changed';
  return 'ready';
}
