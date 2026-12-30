import { describe, expect, it } from 'vitest';
import { shortBoxStrap } from './shortBoxStrap';

describe('숏박스에서 발등을 지나는 스트랩', () => {
  const left = [0.8, -0.09, 0.39] as const;
  const right = [0.82, 0.08, 0.4] as const;
  it('두 발을 받칠 때는 발 사이를 직선으로 잇고, 좌우 반전에서도 순서가 꼬이지 않는다', () => {
    const points = shortBoxStrap('both', left, right);
    expect(points).toEqual(shortBoxStrap('both', right, left));
    expect(points).toHaveLength(16);
    expect(points[7]![1]).toBeCloseTo(-0.09);
    expect(points[7]![2]).toBeCloseTo(0.432, 5);
    expect(points[8]![1]).toBeCloseTo(0.08);
    expect(points[8]![2]).toBeCloseTo(0.442, 5);
    expect(points.every((p, i) => !i || p[1] > points[i - 1]![1])).toBe(true);
  });
  it('한 발만 고정하는 동작은 반대발의 높이를 따라가지 않는다', () => {
    const points = shortBoxStrap('left', left, right);
    expect(points).toHaveLength(15);
    expect(shortBoxStrap('left', left, [0.73, 0.34, 0.92])).toEqual(points);
    expect(shortBoxStrap('right', right, left)).toEqual(points);
  });
});
