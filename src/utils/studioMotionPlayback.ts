/** These durations describe the preview at 1×. The live class timer is independent. */
export const STUDIO_MOTION_CYCLE_MS = 8000;

interface StudioMotionTiming {
  readonly settleMs: number;
  readonly travelMs: number;
  readonly returnMs?: number;
  readonly peakMs: number;
  readonly peakPose: number;
  readonly pulses: number;
  readonly pulseDepth?: number;
  readonly peakLabel?: string;
}
const standard: StudioMotionTiming = {
  settleMs: 960,
  travelMs: 2400,
  peakMs: 1280,
  peakPose: 1,
  pulses: 0,
};
// Leave time for the walkout and the exchange of legs. Preserve the same
// normalized setup, turn and return positions used by the phase controls.
function longerPreview(rate: number) {
  return {
    ...standard,
    settleMs: standard.settleMs * rate,
    travelMs: standard.travelMs * rate,
    peakMs: standard.peakMs * rate,
  };
}
const longSequence = longerPreview(1.5);
const fourSteps = longerPreview(1.75);
const pulse = { ...standard, peakMs: 3000, pulses: 3 };
const walkingPulse = { ...fourSteps, peakMs: pulse.peakMs, pulses: pulse.pulses };
const hold = { ...standard, peakMs: 5000, peakLabel: '5초 머무르기' };
const prep = { ...standard, travelMs: 3000, peakPose: 0.65 };
const lightSpring = { ...standard, travelMs: 3000 };
const eccentric = {
  ...standard,
  travelMs: 3000,
  peakMs: 2000,
  returnMs: 4000,
  peakLabel: '2초 머무르기',
};
const microPulse = { ...pulse, pulseDepth: 0.08 };

export function getStudioMotionTiming(exerciseId: string): StudioMotionTiming {
  // IDs survive saving a world variation as a regular exercise in the class store.
  if (
    exerciseId === 'world-mat-loopband-monster-walk' ||
    exerciseId === 'world-mat-loopband-monster-walk--var-circle' ||
    exerciseId === 'world-mat-loopband-monster-walk--var-rotation'
  )
    return fourSteps;
  if (
    exerciseId === 'crawled-mat-pilates-pushup' ||
    exerciseId === 'crawled-mat-boomerang' ||
    exerciseId === 'world-mat-fusion-athletic-toningball-upper-combo' ||
    exerciseId === 'world-mat-fusion-athletic-bosu-single-leg-reach'
  )
    return longSequence;
  if (exerciseId === 'world-mat-loopband-monster-walk--var-pulse') return walkingPulse;
  if (exerciseId.endsWith('--var-pulse')) return pulse;
  if (exerciseId.endsWith('--var-hold')) return hold;
  if (exerciseId.endsWith('--var-prep')) return prep;
  if (exerciseId.endsWith('--var-light-spring')) return lightSpring;
  if (exerciseId.startsWith('specialty-')) {
    if (exerciseId.endsWith('--gentle-prep')) return prep;
    if (exerciseId.endsWith('--eccentric-hold')) return eccentric;
    if (exerciseId.endsWith('--micro-pulse')) return microPulse;
  }
  return standard;
}

export function getStudioMotionDuration(timing: StudioMotionTiming) {
  return (
    2 * timing.settleMs + timing.travelMs + (timing.returnMs ?? timing.travelMs) + timing.peakMs
  );
}

// Join a hold with zero velocity and acceleration. Match linear progress,
// velocity and acceleration again after the first tenth of the travel.
function easeIntoTravel(progress: number): number {
  const ramp = 0.1;
  const edge = Math.min(progress, 1 - progress);
  if (edge >= ramp) return progress;
  const u = Math.max(0, edge) / ramp;
  const eased = ramp * u ** 3 * (6 - 8 * u + 3 * u ** 2);
  return progress < 0.5 ? eased : 1 - eased;
}

/** A seek, a live frame and a paused preview always resolve the same posture. */
export function sampleStudioMotionCycle(progress: number, timing = standard) {
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  // Compare normalized phase boundaries directly. Multiplying 0.58 by a
  // 12-second duration is slightly below 6960 in binary floating point.
  const duration = getStudioMotionDuration(timing);
  const time = p * duration;
  const {
    settleMs,
    travelMs,
    returnMs = travelMs,
    peakMs,
    peakPose,
    pulses,
    pulseDepth = 0.18,
  } = timing;
  const peakStart = settleMs + travelMs;
  const returnStart = peakStart + peakMs;
  if (p < settleMs / duration) return { id: 'setup' as const, label: '준비', pose: 0 };
  if (p < peakStart / duration) {
    const fraction = (time - settleMs) / travelMs;
    return { id: 'move' as const, label: '움직이기', pose: peakPose * easeIntoTravel(fraction) };
  }
  if (p < returnStart / duration) {
    const fraction = (time - peakStart) / peakMs;
    const dip = pulses ? pulseDepth * Math.sin(Math.PI * pulses * fraction) ** 2 : 0;
    const label = timing.peakLabel ?? (pulses ? '작게 세 번 움직이기' : '잠깐 머무르기');
    return { id: 'turn' as const, label, pose: peakPose - dip };
  }
  if (p < (returnStart + returnMs) / duration) {
    const fraction = (time - returnStart) / returnMs;
    return {
      id: 'return' as const,
      label: '돌아오기',
      pose: peakPose * (1 - easeIntoTravel(fraction)),
    };
  }
  return { id: 'finish' as const, label: '시작 자세로 마무리', pose: 0 };
}
