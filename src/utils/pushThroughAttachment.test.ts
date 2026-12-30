import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../data/completePilatesSpecialtyRepertoire';
import { cadillacPushThroughBarPos } from '../features/motionEvidenceReview/kinematics/pose';
import { pushThroughConnections, pushThroughLoad } from './pushThroughAttachment';
import { sampleStudio3DMotionRig } from './studio3dMotionTrack';
import { springLength, springLines } from './studioSpringDirection';
import type { Vec3 } from '../data/universal3dExerciseRigs';

const at = (id: string, t: number) => sampleStudio3DMotionRig(ALL_INTERNALIZED_BY_ID.get(id)!, t);
const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('캐딜락 푸시스루 바의 고정점', () => {
  it.each([
    'crawled-cadillac-monkey',
    'crawled-cadillac-tower-prep',
    'crawled-cadillac-tower-prep--var-hold',
    'ex-bridging-02',
    'ex-bridging-02--var-hold',
    'world-cadillac-pushthrough-supine-footwork',
    'world-cadillac-pushthrough-press-up',
    'world-cadillac-pushthrough-single-leg-tower',
    'world-cadillac-cadillac-guillotine',
    'world-cadillac-cadillac-guillotine--var-prep',
  ])('%s에서 바를 올리면 하단 스프링만 늘어나며 안전 스트랩의 총길이는 그대로다', (id) => {
    let priorZ = 0,
      previousLength = 0;
    let limit = 0;
    for (let i = 0; i <= 32; i++) {
      const rig = at(id, i / 32);
      expect(rig.pushthroughPivot?.[0]).toBe(1.05);
      const [x, z] = cadillacPushThroughBarPos(rig.pushthroughDeg!, rig.pushthroughPivot);
      expect(z).toBeGreaterThanOrEqual(priorZ);
      priorZ = z;
      expect(rig.pushthroughLoad).toBe('lower');
      const lines = springLines('cadillac', rig);
      expect(lines).toHaveLength(id.startsWith('ex-bridging-02') ? 2 : 1);
      for (const line of lines) {
        expect(line.anchor[2]).toBeLessThan(line.from[2]);
        expect(line.from[0]).toBeCloseTo(x);
        expect(line.from[2]).toBeCloseTo(z - 0.018);
        expect(springLength(line)).toBeGreaterThanOrEqual(previousLength - 1e-7);
      }
      previousLength = springLength(lines[0]);
      const [top, buckle, bottom] = rig.pushthroughSafety!;
      const length = dist(top, buckle) + dist(buckle, bottom);
      if (!i) limit = length;
      expect(length).toBeCloseTo(limit, 6);
      expect(top[2]).toBeGreaterThan(bottom[2]);
      expect(bottom[2]).toBeCloseTo(z);
    }
  });

  it('상단 패러킷과 몸 뒤에서 잡는 바는 고정점이 다르고 힘은 둘 다 위로 향한다', () => {
    const a = at('world-cadillac-pushthrough-parakeet', 0.5);
    const b = at('world-cadillac-cadillac-reverse-pushthrough', 0.5);
    expect(a.pushthroughPivot).not.toEqual(b.pushthroughPivot);
    for (const rig of [a, b]) {
      const [line] = springLines('cadillac', rig);
      expect(rig.pushthroughLoad).toBe('upper');
      expect(line.anchor[2]).toBeGreaterThan(line.from[2]);
      expect(rig.pushthroughSafety).toBeUndefined();
    }
  });

  it('기구가 다르거나 연결점이 확인되지 않은 경우 화살표를 그리지 않는다', () => {
    for (const id of [
      'specialty-cadillac-guillotine-tower-monkey-articulation-stretch',
      'specialty-cadillac-guillotine-tower-supine-vertical-leg-press',
      'specialty-cadillac-bodhi-suspension-supine-floating-bridge-hamstring',
      'custom-cadillac-tower',
      'original-cadillac-table-bridge--var-loopband',
    ]) {
      expect(pushThroughLoad(id)).toBeUndefined();
      expect(pushThroughConnections(id, 15, undefined, '1 Blue')).toEqual({});
    }
    for (const spring of ['상단 1 Blue', '없음', '']) {
      expect(pushThroughConnections('crawled-cadillac-monkey', 100, [1.05, 1.2], spring)).toEqual(
        {},
      );
    }
  });
});
