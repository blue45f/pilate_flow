export interface Point2D {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Ray {
  end: Point2D;
  angle: number;
  length: number;
}

export interface ScreenAngle {
  center: Point2D;
  from: Ray;
  to: Ray;
  // Canvas y increases downwards. The sign picks which way to draw the minor arc.
  sweep: number;
  degrees: number;
}

// Use the exact same centered "contain" rectangle for video, drawing and picks.
export function containedImage(box: Size, source: Size) {
  const scale = Math.min(box.width / source.width, box.height / source.height);
  const width = source.width * scale;
  const height = source.height * scale;
  return { x: (box.width - width) / 2, y: (box.height - height) / 2, width, height };
}

export function imagePoint(
  position: Point2D,
  box: Size,
  source: Size,
  mirrored = false,
): Point2D | null {
  if (Math.min(box.width, box.height, source.width, source.height) <= 0) return null;
  const image = containedImage(box, source);
  const x = (position.x - image.x) / image.width;
  const y = (position.y - image.y) / image.height;
  if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return null;
  return { x: mirrored ? 1 - x : x, y };
}

export function screenAngle(
  points: readonly Point2D[],
  { width, height }: Size,
): ScreenAngle | null {
  if (points.length < 3 || !(width > 0 && height > 0 && Number.isFinite(width + height)))
    return null;
  const [a, center, b] = points.map(({ x, y }) => ({ x: x * width, y: y * height }));
  const ray = (end: Point2D): Ray => {
    const dx = end.x - center.x,
      dy = end.y - center.y;
    return { end, angle: Math.atan2(dy, dx), length: Math.hypot(dx, dy) };
  };
  const from = ray(a),
    to = ray(b);
  if (!(from.length > 0 && to.length > 0 && Number.isFinite(from.length + to.length))) return null;
  const turn = to.angle - from.angle;
  const sweep = Math.atan2(Math.sin(turn), Math.cos(turn));
  return { center, from, to, sweep, degrees: (Math.abs(sweep) * 180) / Math.PI };
}

// Place the tip on the segment and both wings behind it, even on diagonal limbs.
export function arrowHead(center: Point2D, ray: Ray, size: number) {
  const length = Math.min(ray.length * 0.22, size);
  const dx = Math.cos(ray.angle),
    dy = Math.sin(ray.angle);
  const reach = ray.length * 0.88;
  const tip = { x: center.x + reach * dx, y: center.y + reach * dy };
  const base = { x: tip.x - length * dx, y: tip.y - length * dy };
  return [
    { x: base.x - dy * length * 0.58, y: base.y + dx * length * 0.58 },
    tip,
    { x: base.x + dy * length * 0.58, y: base.y - dx * length * 0.58 },
  ] as const;
}
