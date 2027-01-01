import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ALL_INTERNALIZED_BY_ID as catalog } from '../../data/completePilatesSpecialtyRepertoire';
import { pushThroughLoad } from '../../utils/pushThroughAttachment';
import { ContextDrawing } from './contextDrawing';
import { comparisonFor, type IllustrationKind } from './contextModel';
import { lessonFor, topicsFor } from './theory';

function illustration(kind: IllustrationKind, changed: boolean) {
  return renderToStaticMarkup(
    <svg>
      <ContextDrawing kind={kind} changed={changed} />
    </svg>,
  );
}

function arrows(kind: IllustrationKind, changed: boolean) {
  const drawing = illustration(kind, changed);
  return Array.from(drawing.matchAll(/rotate\((-?\d+)\)/g), ([, angle]) => Number(angle));
}

describe('힘과 지지점 비교', () => {
  it('같은 탄성 원리 안에서도 밴드, 풋 코렉터, 체어, 링의 설명과 그림을 구분한다', () => {
    const kinds = new Set<IllustrationKind>();
    for (const ex of catalog.values()) {
      for (const topic of topicsFor(ex)) {
        const pair = comparisonFor(topic, ex);
        if (pair.kind && !pair.scene) kinds.add(pair.kind);
        if (topic === 'spring' && ['mat', 'barrel'].includes(ex.apparatus)) {
          expect(pair.kind, ex.id).toBe(ex.props.includes('loop-band') ? 'loop' : 'band');
          expect(pair.reason, ex.id).not.toMatch(/스프링|용수철/);
        }
      }
    }
    for (const kind of [
      'band',
      'loop',
      'upperSpring',
      'lowerSpring',
      'center',
      'singlePedal',
      'footSpring',
      'split',
      'chair',
      'inside',
      'outside',
      'brace',
      'back',
      'bridge',
      'knees',
      'elbows',
      'plank',
      'seated',
      'shins',
      'side',
      'sideArm',
      'front',
      'neck',
      'tower',
      'monkey',
    ] as const) {
      expect(kinds.has(kind), kind).toBe(true);
    }
    for (const kind of kinds) {
      const [a, b] = [illustration(kind, false), illustration(kind, true)];
      expect(a, kind).not.toBe(b);
      expect(a + b, kind).not.toMatch(/NaN|undefined|Infinity/);
    }
    const outside = catalog.get('world-mat-circle-outer-thigh-abduction')!;
    expect(lessonFor(outside)?.concept).toBe('ring');
    expect(comparisonFor('ring', outside).kind).toBe('outside');
  });

  it('실제 동작 시작 자세와 이동 뒤 지지점이 다른 두 매트 동작을 구분한다', () => {
    for (const id of ['crawled-mat-teaser-classic', 'world-mat-teaser-three']) {
      const exercise = catalog.get(id)!;
      const comparison = comparisonFor('support', exercise);
      expect(comparison.kind).toBe('teaserMat');
      expect(comparison.reason).toContain('측정한 값은 아니에요');
      expect(illustration('teaserMat', false)).toContain('윗등과 골반');
      expect(illustration('teaserMat', true)).toContain('골반 뒤쪽');
      expect(illustration('teaserMat', true)).not.toContain('윗등과 골반');
      expect(comparisonFor('support', { ...exercise, id: id + '--unverified' }).kind).not.toBe('teaserMat');
    }
    const rolling = catalog.get('crawled-mat-rolling-like-a-ball')!;
    expect(comparisonFor('support', rolling).kind).toBe('rollingMat');
    expect(illustration('rollingMat', false)).toContain('골반 뒤쪽');
    expect(illustration('rollingMat', true)).toContain('둥근 등 쪽');
  });

  it('푸시스루 바의 연결 위치가 확인된 경우에만 위아래를 구분한다', () => {
    for (const exercise of catalog.values()) {
      if (exercise.apparatus !== 'cadillac' || !topicsFor(exercise).includes('spring')) continue;
      const { kind } = comparisonFor('spring', exercise);
      const load = pushThroughLoad(exercise.id);
      if (load) expect(kind, exercise.id).toBe(load === 'upper' ? 'upperSpring' : 'lowerSpring');
      else expect(['upperSpring', 'lowerSpring'], exercise.id).not.toContain(kind);
    }
    const parakeet = catalog.get('world-cadillac-pushthrough-parakeet')!;
    const unverified = { ...parakeet, id: 'user-pushthrough-parakeet' };
    expect(comparisonFor('spring', unverified).kind).toBeUndefined();
    expect(comparisonFor('spring', { ...parakeet, apparatus: 'reformer' }).kind).toBeUndefined();
  });

  it.each([
    ['world-cadillac-pushthrough-parakeet', 'upperSpring', '위로', -90],
    ['ex-bridging-02', 'lowerSpring', '아래로', 90],
  ] as const)(
    '%s에서 바가 방향을 바꿔도 스프링은 고정점 쪽으로 당긴다',
    (id, kind, direction, angle) => {
      const pair = comparisonFor('spring', catalog.get(id)!);
      expect(pair.kind).toBe(kind);
      expect(pair.observations.every((text) => text.endsWith(direction + ' 당겨요.'))).toBe(true);
      // First arrow follows the pull, second the moving bar. Positive y points down.
      expect(arrows(kind, false)).toEqual([angle, -angle]);
      expect(arrows(kind, true)).toEqual([angle, angle]);
    },
  );

  it.each(['band', 'loop'] as const)(
    '%s 그림의 밴드는 벌어질 때와 모일 때 모두 안쪽으로 당긴다',
    (kind) => {
      // Motion and pull on the left, followed by motion and pull on the right.
      expect(arrows(kind, false)).toEqual([180, 0, 0, 180]);
      expect(arrows(kind, true)).toEqual([0, 0, 180, 180]);
    },
  );

  it('분리 페달은 번갈아 누르는 동작과 한쪽만 내리는 동작을 구별한다', () => {
    const examples = [
      ['standing-running-pump', 'split'],
      ['seated-mermaid-bicycle-arms--gentle-prep', 'split'],
      ['kneeling-thread-the-needle', 'singlePedal'],
      ['side-lying-split-oblique-press--eccentric-hold', 'singlePedal'],
    ] as const;
    for (const [id, kind] of examples) {
      const exercise = catalog.get('specialty-chair-split-chair-' + id)!;
      expect(topicsFor(exercise), id).toContain('spring');
      expect(comparisonFor('spring', exercise).kind, id).toBe(kind);
    }
    expect(arrows('singlePedal', false)).toEqual([90]);
    expect(arrows('singlePedal', true)).toEqual([-90]);
    expect(arrows('split', false)).toEqual([90]);
    expect(arrows('split', true)).toEqual([90]);
  });
});
