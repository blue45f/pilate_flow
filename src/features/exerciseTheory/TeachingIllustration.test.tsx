import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ALL_INTERNALIZED_BY_ID as catalog } from '../../data/completePilatesSpecialtyRepertoire';
import TeachingIllustration from './TeachingIllustration';
import { comparisons } from './illustrations/comparisons';
import { lessonFor } from './theory';

afterEach(() => vi.unstubAllGlobals());

describe('연습 화면의 기구 도해', () => {
  it('같은 두 그림을 오가며 고정된 곳과 움직인 곳을 구별한다', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { id, states, observations } = comparisons.heelBridge;
    const exercise = catalog.get(id)!;
    const lesson = lessonFor(exercise)!;
    render(<TeachingIllustration exercise={exercise} lesson={lesson} />);
    const svg = screen.getByRole('img');
    const original = svg.innerHTML;
    expect(screen.getAllByText(lesson.anchor).length).toBeGreaterThan(0);
    expect(screen.getAllByText(lesson.moving).length).toBeGreaterThan(0);
    expect(svg.getAttribute('aria-label')).toContain(states[0]);
    fireEvent.click(screen.getByRole('button', { name: states[1] }));
    expect(svg.getAttribute('aria-label')).toContain(states[1]);
    expect(svg.innerHTML).not.toBe(original);
    expect(screen.getByText(observations[1])).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: states[0] }));
    expect(svg.innerHTML).toBe(original);
    expect(screen.getByText(observations[0])).toBeVisible();
  });
});
