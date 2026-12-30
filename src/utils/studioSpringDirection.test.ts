import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../data/completePilatesSpecialtyRepertoire';
import { sampleStudio3DMotionRig } from './studio3dMotionTrack';
import { springChange, springLength, springLines, springText } from './studioSpringDirection';

function lines(id: string, t = 0) {
  const ex = ALL_INTERNALIZED_BY_ID.get(id)!;
  return springLines(ex.apparatus, sampleStudio3DMotionRig(ex, t));
}

describe('시범 속 스프링 고정점과 당기는 방향', () => {
  it('발로 밀 때와 스프링이 되당길 때를 같은 색 조합에서도 구별한다', () => {
    const a = lines('world-reformer-footwork-toes-parallel');
    const b = lines('world-reformer-footwork-toes-parallel', 0.7);
    expect(springLength(b[0]!)).toBeGreaterThan(springLength(a[0]!));
    expect(springChange(a[0]!, b[0]!)).toBe('resist');
    expect(springChange(b[0]!, a[0]!)).toBe('assist');
    expect(springChange(a[0]!, a[0]!)).toBe('steady');
    expect(springText(b, a)?.detail).toContain('도와요');
  });

  it('스프링과 연결되지 않은 몸과 고정 지지면에는 힘을 표시하지 않는다', () => {
    for (const id of [
      'original-cadillac-table-bridge', 'original-cadillac-side-leg-reach',
      'original-barrel-standing-breath', 'original-mat-swan-prep',
    ]) {
      expect(lines(id, 0.68)).toEqual([]);
      expect(springText(lines(id), lines(id, 1))).toBeUndefined();
    }
  });

  it('캐딜락 바와 손잡이는 연결된 끝을 향한다', () => {
    const bar = lines('crawled-cadillac-9-essential-flow', 0.75);
    expect(bar[0]!.anchor[0]).toBe(-1.05);
    const grips = lines('ex-upper-03', 0.2);
    expect(grips.map((line) => line.anchor)).toEqual([[1.05, -0.26, 1.212], [1.05, 0.26, 1.212]]);
    expect(springText(grips, lines('ex-upper-03', 0.95))?.label).toContain('양쪽');
    expect(springText(lines('original-cadillac-arm-spring-press'),
      lines('original-cadillac-arm-spring-press', 1))?.label).toContain('늘어나는 중');
  });

  it('가동 페달이 없는 체어 자세에서는 연결을 추정하지 않는다', () => {
    const mat = ALL_INTERNALIZED_BY_ID.get('original-mat-swan-prep')!;
    expect(springLines('chair', sampleStudio3DMotionRig(mat, 0))).toEqual([]);
    const pedals = lines('world-chair-chair-footwork-heels', 0);
    expect(pedals).toHaveLength(2);
    expect(pedals[0]!.anchor).toEqual([-0.34, -0.075, 0.4]);
  });
});
