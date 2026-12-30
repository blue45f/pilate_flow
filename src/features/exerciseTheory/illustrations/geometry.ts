/** All diagrams use the same 360 × 186 orthographic frame. */
export type Point = readonly [number, number];
export type Phase = { phase: number };
export const pine = '#244d40';
export const coral = '#ad4434';
export const sage = '#8dad99';
export const sand = '#dab891';
export const paper = '#fffaf3';
export const rope = '#72594a';

export function between(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export function offset(point: Point, x: number, y: number): Point {
  return [point[0] + x, point[1] + y];
}

export function swing(point: Point, length: number, degrees: number): Point {
  const angle = (degrees * Math.PI) / 180;
  return offset(point, Math.cos(angle) * length, Math.sin(angle) * length);
}

// The elbow or knee stays on a consistent side of the line joining the two contacts.
export function bend(a: Point, b: Point, first: number, second: number, side: -1 | 1): Point {
  const x = b[0] - a[0],
    y = b[1] - a[1];
  const distance = Math.hypot(x, y);
  if (distance < 0.001) return offset(a, side * first, 0);
  if (distance >= first + second) return between(a, b, first / (first + second));
  const run = (distance ** 2 + first ** 2 - second ** 2) / (2 * distance);
  const width = side * Math.sqrt(Math.max(0, first ** 2 - run ** 2));
  return offset(a, (x * run - y * width) / distance, (y * run + x * width) / distance);
}
