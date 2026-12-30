import { useEffect, useRef, useState } from 'react';

// Interpolate only the driver of each diagram. Joints and contacts are solved
// again on every frame, including when the viewer reverses the comparison.
export function useChange(changed: boolean) {
  const value = useRef(changed ? 1 : 0);
  const [phase, setPhase] = useState<number>(changed ? 1 : 0);
  const [media] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined,
  );
  const instant = typeof window === 'undefined' || !window.requestAnimationFrame || !!media?.matches;
  useEffect(() => {
    const to = changed ? 1 : 0;
    const from = value.current;
    if (to === from) return;
    if (instant) {
      value.current = to;
      return;
    }
    const start = performance.now();
    const duration = 460 * Math.abs(to - from);
    let frame: number;
    const tick = (now: number) => {
      const t = media?.matches ? 1 : Math.min(1, Math.max(0, now - start) / duration);
      const progress = t * t * (3 - 2 * t);
      value.current = t === 1 ? to : from + (to - from) * progress;
      setPhase(value.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [changed, instant, media]);
  return instant ? Number(changed) : phase;
}
