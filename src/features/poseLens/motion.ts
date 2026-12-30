import type { PilatesExercise } from '../../types/pilates';
import { exerciseFocus } from './exerciseFocus';
import { screenAngle } from './projection';

// Indices follow MediaPipe's anatomical left/right labels, before mirroring the display.
export const joints = {
  knee: { label: '무릎', points: [23, 25, 27], rays: ['고관절', '발목'] },
  hip: { label: '고관절', points: [11, 23, 25], rays: ['어깨', '무릎'] },
  shoulder: { label: '어깨', points: [23, 11, 13], rays: ['고관절', '팔꿈치'] },
  elbow: { label: '팔꿈치', points: [11, 13, 15], rays: ['어깨', '손목'] },
  ankle: { label: '발목', points: [25, 27, 31], rays: ['무릎', '발 앞쪽'] },
} as const;
export type Joint = keyof typeof joints;
export const sides = ['left', 'right'] as const;
export type Side = (typeof sides)[number];
export const sideLabels = { left: '왼쪽', right: '오른쪽' } as const;
export interface Point {
  readonly x: number;
  readonly y: number;
  readonly visibility: number;
  readonly presence?: number;
}
export type Skeleton = readonly Point[];
export type Poses = readonly Skeleton[];
export interface Frame {
  readonly t: number; // seconds on the source video clock, independent of playback speed
  /** Presentation timestamp of a decoded local file frame, when the browser provides it. */
  readonly presentedAt?: number;
  readonly width: number;
  readonly height: number;
  readonly people: Poses;
}
export type Visibility = 'none' | 'multiple' | 'hidden' | 'unstable' | 'left' | 'right' | 'both';

export function suggestedJoint(exercise: PilatesExercise): Joint {
  return exerciseFocus(exercise).joint;
}

export function visible(p?: Point): p is Point {
  return (
    !!p &&
    Number.isFinite(p.visibility) &&
    p.visibility >= 0.8 &&
    (p.presence === undefined || (Number.isFinite(p.presence) && p.presence >= 0.8)) &&
    p.x >= 0 &&
    p.x <= 1 &&
    p.y >= 0 &&
    p.y <= 1
  );
}

export function sideIndices(joint: Joint, side: Side): number[] {
  return joints[joint].points.map((i) => (side === 'right' ? i + 1 : i));
}

export interface ReadingIssue {
  readonly kind: 'unclear' | 'edge' | 'short' | 'overlap' | 'unstable';
  // Position in the joint's named triplet, not a global landmark index.
  readonly point: number;
}

interface Projection {
  angle: number | null;
  issue: ReadingIssue | null;
  trio: Point[];
  lengths: number[];
}

// The same reliability gate precedes labels, range, speed, trails and cycles.
function projection(
  points: Skeleton,
  joint: Joint,
  side: Side,
  width: number,
  height: number,
): Projection {
  const trio = sideIndices(joint, side).map((index) => points[index]);
  const blocked = (kind: ReadingIssue['kind'], point: number): Projection => ({
    trio,
    lengths: [],
    angle: null,
    issue: { kind, point },
  });
  const unclear = trio.findIndex((p) => !visible(p));
  if (unclear !== -1) return blocked('unclear', unclear);
  const edge = trio.findIndex((p) => Math.min(p.x, 1 - p.x, p.y, 1 - p.y) < 0.015);
  if (edge !== -1) return blocked('edge', edge);
  const shape = screenAngle(trio, { width, height });
  if (!shape) return blocked('short', trio[0].x === trio[1].x && trio[0].y === trio[1].y ? 0 : 2);
  const lengths = [shape.from.length, shape.to.length];
  const shortSegment = lengths.findIndex((length) => length < Math.min(width, height) * 0.05);
  if (shortSegment !== -1) return blocked('short', shortSegment === 0 ? 0 : 2);
  return { trio, lengths, angle: shape.degrees, issue: null };
}

function projections(points: Skeleton, joint: Joint, width: number, height: number) {
  const left = projection(points, joint, 'left', width, height);
  const right = projection(points, joint, 'right', width, height);
  if (left.angle !== null && right.angle !== null) {
    const point = left.trio.findIndex(
      (p, i) =>
        Math.hypot((p.x - right.trio[i].x) * width, (p.y - right.trio[i].y) * height) <
        Math.min(width, height) * 0.035,
    );
    if (point !== -1) {
      left.issue = right.issue = { kind: 'overlap', point };
      left.angle = right.angle = null;
    }
  }
  return { left, right };
}

export function projectedAngle(
  points: Skeleton,
  joint: Joint,
  side: Side,
  width: number,
  height: number,
): number | null {
  return projections(points, joint, width, height)[side].angle;
}

export interface Cycle {
  readonly peak: number;
  readonly completed: number;
  readonly seconds: number;
  readonly range: number;
}
export interface Reading {
  /** This frame's actual projection. Only velocity and cycle timing use smoothed angles. */
  readonly steady: boolean;
  readonly angle: number | null;
  readonly speed: number | null;
  readonly min: number | null;
  readonly max: number | null;
  readonly count: number;
  readonly last: Cycle | null;
}
export interface Sample {
  readonly t: number;
  readonly left: number | null;
  readonly right: number | null;
  readonly centers?: Partial<Record<Side, Point>>;
}
export interface Motion {
  readonly t: number;
  readonly visibility: Visibility;
  readonly aspectRatio: number;
  readonly points: Skeleton;
  readonly left: Reading;
  readonly right: Reading;
  readonly issues: Readonly<Record<Side, ReadingIssue | null>>;
  readonly comparable: Readonly<Record<Side, boolean>>;
  readonly sideDifference: number | null;
  readonly history: readonly Sample[];
  readonly markers: readonly (Cycle & { side: Side })[];
}
function comparisonQuality(
  left: Reading,
  right: Reading,
  projected: ReturnType<typeof projections>,
) {
  const problem = (side: Side, reading: Reading): ReadingIssue | null =>
    projected[side].issue ?? (reading.angle === null ? { kind: 'unstable', point: 1 } : null);
  const comparable = { left: left.steady, right: right.steady };
  const balancedView =
    left.steady &&
    right.steady &&
    projected.left.lengths.every((length, i) => {
      const other = projected.right.lengths[i];
      return Math.min(length, other) >= 0.5 * Math.max(length, other);
    });
  const sideDifference =
    balancedView && left.angle !== null && right.angle !== null
      ? Math.abs(Math.round(left.angle) - Math.round(right.angle))
      : null;
  return {
    comparable,
    sideDifference,
    issues: { left: problem('left', left), right: problem('right', right) },
  };
}

export const traceSeconds = 12;
const maxGap = 0.45;
const minimumExcursion = 25;
export const trailSeconds = 1.6;

export function recentTrail(motion: Motion, side: Side) {
  const trail: { point: Point; alpha: number }[] = [];
  if (motion[side].angle === null) return trail;
  let later = motion.t;
  for (let i = motion.history.length - 1; i >= 0; i--) {
    const sample = motion.history[i];
    const point = sample.centers?.[side];
    const age = motion.t - sample.t;
    if (!point || age >= trailSeconds || later - sample.t > maxGap) break;
    trail.push({ point, alpha: 1 - age / trailSeconds });
    later = sample.t;
  }
  return trail.reverse();
}

type Detection = { t: number; angle: number; center: Point };

function abruptChange(from: Detection, to: Detection) {
  const dt = to.t - from.t;
  const rotation = Math.abs(to.angle - from.angle);
  const jump = Math.hypot(to.center.x - from.center.x, to.center.y - from.center.y);
  return (rotation > 45 && rotation / dt > 850) || (jump > 0.22 && jump / dt > 1.7);
}

class SideTracker {
  private previous: Detection | null = null;
  private provisional: Detection | null = null;
  private recovering = false;
  private origin: { t: number; angle: number } | null = null;
  private peak: { t: number; delta: number } | null = null;
  private returningFrom = 0;
  private count = 0;
  private last: Cycle | null = null;
  private min: number | null = null;
  private max: number | null = null;
  private speed: number | null = null;

  private stop() {
    this.previous = this.origin = this.peak = null;
    this.returningFrom = 0;
    this.speed = null;
  }

  read(t: number, angle: number | null, center?: Point): Reading {
    const dt = this.previous ? t - this.previous.t : 0;
    const detection = center && angle !== null ? { t, angle, center } : null;
    if (!detection || (this.previous && (dt > maxGap || abruptChange(this.previous, detection)))) {
      this.recovering ||= this.previous !== null;
      this.provisional = null;
      this.stop();
      angle = null;
    }
    if (detection && this.recovering) {
      const candidate = this.provisional;
      if (!candidate || t - candidate.t > maxGap || abruptChange(candidate, detection)) {
        this.provisional = detection;
        angle = null;
      } else {
        this.recovering = false;
        this.provisional = null;
      }
    }
    const currentAngle = angle;
    if (this.previous && angle !== null) {
      const difference = angle - this.previous.angle;
      const alpha = 1 - Math.exp(-dt / 0.075);
      angle = this.previous.angle + alpha * difference;
      this.speed =
        (this.speed ?? 0) +
        (1 - Math.exp(-dt / 0.12)) *
          (Math.abs(angle - this.previous.angle) / dt - (this.speed ?? 0));
    }
    if (angle !== null && currentAngle !== null && center) {
      this.previous = { t, angle, center };
      this.min = Math.min(this.min ?? currentAngle, currentAngle);
      this.max = Math.max(this.max ?? currentAngle, currentAngle);
      this.detectCycle(t, angle);
    }
    return {
      steady: currentAngle !== null && angle !== null && Math.abs(currentAngle - angle) <= 5,
      angle: currentAngle,
      speed: this.speed,
      min: this.min,
      max: this.max,
      count: this.count,
      last: this.last,
    };
  }

  private detectCycle(t: number, angle: number) {
    // Arm near the starting position, require a meaningful turn and a return to the same band.
    // Each side is independent; losing sight of one joint invalidates that side's partial cycle.
    if (!this.origin || t - this.origin.t > 20) {
      this.origin = { t, angle };
      this.returningFrom = 0;
      this.peak = null;
      return;
    }
    const delta = angle - this.origin.angle;
    if (!this.peak) {
      // Returning to the tolerance band closes a rep before reaching the
      // actual extremum. Follow it to that extremum so the anchor cannot drift
      // towards mid-range and count each half of the following rep.
      if (this.returningFrom && delta * this.returningFrom <= 0) {
        this.origin = { t, angle };
      } else if (Math.abs(delta) < 3) {
        this.origin.t = t;
      } else if (Math.abs(delta) >= minimumExcursion) {
        this.returningFrom = 0;
        this.peak = { t, delta };
      }
      return;
    }
    if (delta * Math.sign(this.peak.delta) > Math.abs(this.peak.delta)) {
      this.peak = { t, delta };
    } else if (Math.abs(delta) <= Math.max(8, Math.abs(this.peak.delta) * 0.2)) {
      const seconds = t - this.origin.t;
      if (seconds >= 0.55 && this.peak.t - this.origin.t >= 0.18 && t - this.peak.t >= 0.18) {
        this.count++;
        this.last = { peak: this.peak.t, completed: t, seconds, range: Math.abs(this.peak.delta) };
      }
      this.returningFrom = Math.sign(this.peak.delta);
      this.peak = null;
      this.origin = { t, angle };
    } else if (delta * this.peak.delta < 0) {
      // Motion crossed the start band between frames. Don't invent a return in the missing data.
      this.origin = { t, angle };
      this.peak = null;
    }
  }
}

export class MotionTracker {
  private readonly left = new SideTracker();
  private readonly right = new SideTracker();
  private readonly history: Sample[] = [];
  private readonly markers: (Cycle & { side: Side })[] = [];
  private current: Motion | null = null;

  constructor(readonly joint: Joint) {}

  // Preserve readings, completed cycles and the angle graph when erasing paths.
  clearTrails(): Motion | null {
    if (!this.current) return null;
    for (let i = 0; i < this.history.length; i++) {
      const sample = this.history[i];
      if (sample.centers) this.history[i] = { ...sample, centers: undefined };
    }
    this.current = { ...this.current, history: [...this.history] };
    return this.current;
  }

  push({ t, width, height, people }: Frame): Motion {
    if (!Number.isFinite(t) || t < 0) throw new RangeError('Invalid frame time');
    if (this.current && t <= this.current.t) return this.current;
    const points = people.length === 1 ? people[0] : [];
    const center = joints[this.joint].points[1];
    const projected = projections(points, this.joint, width, height);
    const rawLeft = projected.left.angle;
    const rawRight = projected.right.angle;
    const left = this.left.read(t, rawLeft, points[center]);
    const right = this.right.read(t, rawRight, points[center + 1]);
    const visibility =
      people.length > 1
        ? 'multiple'
        : !points.length
          ? 'none'
          : left.angle !== null && right.angle !== null
            ? 'both'
            : left.angle !== null
              ? 'left'
              : right.angle !== null
                ? 'right'
                : rawLeft !== null || rawRight !== null
                  ? 'unstable'
                  : 'hidden';
    const last = this.history.at(-1);
    if (last && t - last.t > maxGap) this.history.push({ t: t - 0.001, left: null, right: null });
    this.history.push({
      t,
      left: left.angle,
      right: right.angle,
      centers: {
        left: left.angle === null ? undefined : points[center],
        right: right.angle === null ? undefined : points[center + 1],
      },
    });
    // At 0.25× playback a 12 s source-time window can hold up to 890 samples.
    while (this.history.length > 900 || this.history[0].t < t - traceSeconds) this.history.shift();
    for (const side of sides) {
      const cycle = (side === 'left' ? left : right).last;
      if (cycle?.completed === t) this.markers.push({ ...cycle, side });
    }
    if (this.markers.length > 12) this.markers.splice(0, this.markers.length - 12);
    this.current = {
      t,
      visibility,
      aspectRatio: width / height,
      points: visibility === 'unstable' ? [] : points,
      left,
      right,
      ...comparisonQuality(left, right, projected),
      history: [...this.history],
      markers: [...this.markers],
    };
    return this.current;
  }
}

export function formatObservation(name: string, joint: Joint, motion: Motion): string {
  const lines = sides.flatMap((s) => {
    const { count, last, min, max } = motion[s];
    if (motion[s].angle === null || min === null || max === null) return [];
    return [
      sideLabels[s] +
        ' ' +
        Math.round(min) +
        '–' +
        Math.round(max) +
        '° · ' +
        count +
        '회' +
        (last ? ' · 마지막 왕복 ' + last.seconds.toFixed(1) + '초' : ''),
    ];
  });
  if (!lines.length) return '';
  return [
    name + ' · ' + joints[joint].label + ' 화면 각도',
    ...lines,
    '한 대의 카메라로 추정한 값입니다. 촬영 각도와 가림에 따라 달라집니다.',
  ].join('\n');
}
