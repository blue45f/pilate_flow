import { describe, expect, it } from 'vitest';
import {
  getStudioMotionDuration,
  getStudioMotionTiming,
  sampleStudioMotionCycle,
} from './studioMotionPlayback';

const walk = 'world-mat-loopband-monster-walk';
const combo = 'world-mat-fusion-athletic-toningball-upper-combo';
const reach = 'world-mat-fusion-athletic-bosu-single-leg-reach';

describe('여러 동작을 연결한 시범의 재생 시간', () => {
  it.each([
    [walk, 14000],
    [walk + '--var-circle', 14000],
    [walk + '--var-rotation', 14000],
    [combo, 12000],
    [reach, 12000],
  ] as const)('%s의 순서와 구간 경계는 보존하면서 시간을 늘린다', (id, ms) => {
    const timing = getStudioMotionTiming(id);
    expect(getStudioMotionDuration(timing)).toBe(ms);
    for (const t of [0, 0.12, 0.185, 0.34, 0.42, 0.5, 0.58, 0.71, 0.88, 1]) {
      const p = sampleStudioMotionCycle(t, timing),
        original = sampleStudioMotionCycle(t);
      expect(p.id).toBe(original.id);
      expect(p.pose).toBeCloseTo(original.pose, 10);
    }
  });
  it('제자리에서 작게 밀기·머무르기·준비 동작은 별도 시간표를 유지한다', () => {
    for (const id of [walk + '--var-pulse', combo + '--var-pulse'])
      expect(getStudioMotionTiming(id).pulses).toBe(3);
    for (const id of [combo, reach]) {
      expect(getStudioMotionTiming(id + '--var-prep').peakPose).toBe(0.65);
      expect(getStudioMotionTiming(id + '--var-hold').peakMs).toBe(5000);
    }
    expect(getStudioMotionDuration(getStudioMotionTiming(walk + '--unknown'))).toBe(8000);
  });
});
