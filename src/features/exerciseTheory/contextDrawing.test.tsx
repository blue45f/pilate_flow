import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ALL_INTERNALIZED_BY_ID as catalog } from '../../data/completePilatesSpecialtyRepertoire';
import { ContextDrawing } from './contextDrawing';
import { comparisonFor, type IllustrationKind } from './contextModel';
import { lessonFor, topicsFor } from './theory';

describe('힘과 지지점 비교', () => {
  it('같은 탄성 원리 안에서도 밴드, 풋 코렉터, 체어, 링의 설명과 그림을 구분한다', () => {
    const kinds = new Set<IllustrationKind>();
    for (const ex of catalog.values()) {
      for (const topic of topicsFor(ex)) {
        const pair = comparisonFor(topic, ex);
        if (pair.kind && !pair.scene) kinds.add(pair.kind);
        if (topic === 'spring' && ex.apparatus === 'mat') {
          expect(pair.kind, ex.id).toBe('band');
          expect(pair.reason, ex.id).not.toMatch(/스프링|용수철/);
        }
      }
    }
    for (const kind of [
      'band',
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
      const [a, b] = [false, true].map((changed) =>
        renderToStaticMarkup(
          <svg>
            <ContextDrawing kind={kind} changed={changed} />
          </svg>,
        ),
      );
      expect(a, kind).not.toBe(b);
      expect(a + b, kind).not.toMatch(/NaN|undefined|Infinity/);
    }
    const outside = catalog.get('world-mat-circle-outer-thigh-abduction')!;
    expect(lessonFor(outside)?.concept).toBe('ring');
    expect(comparisonFor('ring', outside).kind).toBe('outside');
  });
});
