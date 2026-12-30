import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ALL_INTERNALIZED_BY_ID as catalog } from '../../../data/completePilatesSpecialtyRepertoire';
import { ConceptFigure } from '../ConceptFigure';
import { comparisonFor } from '../contextModel';
import { studioSetupKind } from '../equipment';
import { lessonFor, topicsFor } from '../theory';
import { StudioDrawing } from './StudioDrawing';
import { comparisons, studioIllustration, type Scene } from './comparisons';

const views = Object.keys(comparisons) as Scene[];
afterEach(() => vi.unstubAllGlobals());

describe('기구별 두 장면', () => {
  it('등록 동작과 그 변형이 같은 기구의 서로 다른 두 장면을 보여 준다', () => {
    expect(views).toHaveLength(78);
    expect(new Set(views.map((k) => comparisons[k].id)).size).toBe(views.length);
    for (const scene of views) {
      const { id, topic, states, observations } = comparisons[scene];
      const exercise = catalog.get(id)!;
      expect(exercise, id).toBeDefined();
      expect(lessonFor(exercise)?.concept, id).toBe(topic);
      expect(studioIllustration(id, topic), id).toBe(scene);
      expect(studioIllustration('my-' + id, topic)).toBeUndefined();
      for (const pair of [states, observations]) {
        expect(pair[0], scene).not.toBe(pair[1]);
        for (const text of pair) expect(text, scene).toMatch(/[가-힣]/);
      }
      const [a, b] = [false, true].map((changed) =>
        renderToStaticMarkup(
          <svg>
            <StudioDrawing scene={scene} changed={changed} />
          </svg>,
        ),
      );
      expect(a, scene).not.toBe(b);
      expect(a + b, scene).not.toMatch(/NaN|Infinity|undefined|\[object|\bnull\b/);
      expect(a, scene).toContain('<text');
    }
    for (const ex of catalog.values()) {
      const setup = studioSetupKind(ex.id);
      if (!setup) continue;
      const topic = lessonFor(ex)!.concept;
      const pair = comparisonFor(topic, ex);
      if (setup === 'hang') expect(topic).toBe('suspension');
      else if (setup === 'neck' || setup === 'tower' || setup === 'monkey')
        expect(pair.kind, ex.id).toBe(setup);
      else expect(pair.scene, ex.id).toBeTruthy();
      if (['bodhi', 'chair', 'hang', 'tower', 'neck', 'monkey', 'short'].includes(setup)) {
        expect(topicsFor(ex), ex.id).not.toContain('spring');
      }
    }
  });

  it('동작 줄이기 설정에서는 한 번 누르면 그림과 설명이 바로 바뀐다', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { id, topic, states, observations } = comparisons.landing;
    render(<ConceptFigure exercise={catalog.get(id)} topic={topic} />);
    const image = screen.getByRole('img');
    const initial = image.innerHTML;
    const next = screen.getByRole('button', { name: states[1] });
    expect(next).toHaveAttribute('aria-controls', image.id);
    fireEvent.click(next);
    expect(next).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(observations[1])).toBeVisible();
    expect(image.innerHTML).not.toBe(initial);
    fireEvent.click(screen.getByRole('button', { name: states[0] }));
    expect(image.innerHTML).toBe(initial);
    expect(screen.getByText(observations[0])).toBeVisible();
  });
});
