/**
 * Continuous velocity with a constant-speed middle. Stacking smoothsteps
 * over a short leg exchange or stride would accelerate the knees and wrists
 * sharply halfway through. Both limits are stationary for holds and seeks.
 */
export function travel(t: number, from = 0, to = 1): number {
  const edge = 0.095;
  const p = Math.min(1, Math.max(0, (t - from) / (to - from)));
  if (p < edge) return (p * p) / (2 * edge * (1 - edge));
  if (p > 1 - edge) return 1 - ((1 - p) * (1 - p)) / (2 * edge * (1 - edge));
  return (p - edge / 2) / (1 - edge);
}
