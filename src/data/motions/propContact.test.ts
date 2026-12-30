import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../completePilatesSpecialtyRepertoire';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { resolveStudio3DBody } from '../../utils/realtimeStudio3dEngine';
import { kneeBall, legCircle, thighBand } from '../../utils/studioPropFrame';
import { propContactFor } from './propContact';

const reviewed = [
  'world-reformer-footwork-toes-parallel--var-loopband',
  'world-cadillac-pushthrough-standing-squat--var-loopband',
  'world-chair-chair-supine-bridge-pedal--var-loopband',
  'world-barrel-spine-corrector-shoulder-bridge--var-loopband',
  'original-reformer-parallel-footwork--var-circle',
  'original-reformer-supported-bridge--var-circle',
  'crawled-barrel-shortbox-roundback--var-circle',
  'world-barrel-spine-corrector-teaser--var-miniball',
  'crawled-barrel-arc-thoracic-opener--var-miniball',
  'world-barrel-arc-barrel-thoracic-extension--var-miniball',
  'ex-warmup-01',
  'ex-footwork-02',
  'ex-bridging-01',
  'ex-kr-reformer-01',
  'ex-global-reformer-01',
  'ex-footwork-02--var-pulse',
  'ex-bridging-01--var-pulse',
  'ex-bridging-01--var-hold',
  'ex-kr-reformer-01--var-pulse',
  'ex-global-reformer-01--var-hold',
  'ex-global-reformer-01--var-prep'
];
const times = Array.from({ length: 41 }, (_, i) => i / 40);

describe('소도구 위치와 몸이 닿는 곳', () => {
  it.each(reviewed)('%s에서 손이 가까워져도 소도구가 옮겨 가지 않는다', (id) => {
    const exercise = ALL_INTERNALIZED_BY_ID.get(id)!;
    const prop = exercise.props[0];
    const outside = prop === 'loop-band' || id.startsWith('ex-footwork-02');
    for (const t of times) {
      const rig = sampleStudio3DMotionRig(exercise, t);
      const { lHip, rHip, lKnee, rKnee } = resolveStudio3DBody(rig);
      expect(rig.propPlacement).toBe(outside ? 'thighs' : 'knees');
      if (prop === 'magic-circle') {
        const fit = legCircle(lHip, rHip, lKnee, rKnee, outside);
        const half = Math.abs(fit.left[1] - fit.right[1]) / 2;
        const clearance = (outside ? fit.radius - half : half - fit.radius);
        expect(clearance).toBeCloseTo(outside ? .076 : .072, 3);
        expect(Math.hypot(...fit.normal)).toBeGreaterThan(.06);
      } else if (prop === 'loop-band') {
        expect(thighBand(lHip, rHip, lKnee, rKnee, 1, false)).toHaveLength(26);
      } else {
        expect(prop).toBe('mini-ball');
        const ball = kneeBall(lHip, rHip, lKnee, rKnee);
        expect(ball.radiusY).toBeGreaterThan(.048);
        expect(ball.center[2]).toBeGreaterThan(.3);
        if (id.includes('thoracic')) {
          expect(rig.lFoot[2]).toBeLessThan(.08);
          expect(rig.rFoot[2]).toBeLessThan(.08);
        }
      }
    }
    expect(propContactFor({ ...exercise, props: ['none'] })).toBeUndefined();
    expect(propContactFor({ ...exercise, apparatus: 'mat' })).toBeUndefined();
  });

  it('하프 행잉은 양 발목 고리와 매트 지지를 관찰하는 구간만 보여 준다', () => {
    const exercise = ALL_INTERNALIZED_BY_ID.get('crawled-cadillac-hanging-pullups')!;
    expect(exercise.bodyPosition).toBe('supine');
    for (const t of times) {
      const rig = sampleStudio3DMotionRig(exercise, t);
      expect(rig.ankleLoops).toBe(true);
      const b = resolveStudio3DBody(rig);
      expect(b.rAnkle[2]).toBeCloseTo(1.391, 4);
      expect(b.lAnkle[2]).toBeCloseTo(1.391, 4);
      expect(b.rWr[2]).toBeCloseTo(.613, 4);
      expect(b.lWr[2]).toBeCloseTo(.613, 4);
      expect(rig.chest[2]).toBeLessThan(.693);
      expect(rig.pelvis[2]).toBeGreaterThan(rig.chest[2]);
    }
  });
});
