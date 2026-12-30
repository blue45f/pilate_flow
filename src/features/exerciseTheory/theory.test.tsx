import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import { INITIAL_EXERCISES } from '../../data/pilatesCatalog';
import { YouTubePreviewModal } from '../../components/YouTubePreviewModal';
import { localReferenceFor } from '../../utils/exercisePracticeGuide';
import type { Concept } from './types';
import { concepts } from './concepts';
import { lessonFor, movementLessons, topicsFor } from './theory';
import ExerciseTheory from './ExerciseTheory';
import { ConceptFigure } from './ConceptFigure';

const bridge = INITIAL_EXERCISES.find((x) => x.id === 'original-mat-bridge')!;
afterEach(cleanup);

describe('동작 설명과 그림의 범위', () => {
  it('원본과 수업용 목록의 검토한 동작에만 각 단계 설명과 출처를 붙인다', () => {
    for (const [id, lesson] of Object.entries(movementLessons)) {
      const master = ALL_INTERNALIZED_BY_ID.get(id);
      const original = localReferenceFor(id);
      expect(master, id).toBeDefined();
      expect(lessonFor(structuredClone(master!)), id).toEqual(lesson);
      if (original) expect(lessonFor(structuredClone(original)), id).toEqual(lesson);
      expect(topicsFor(master!)[0], id).toBe(lesson.concept);
      expect(lesson.question.endsWith('?'), id).toBe(true);
      expect(lesson.phases, id).toHaveLength(3);
      expect(new Set(lesson.phases).size, id).toBe(3);
      const copy = [
        lesson.anchor, lesson.moving, lesson.check, lesson.explanation, lesson.cue, ...lesson.phases,
      ];
      for (const line of copy) {
        expect(line.trim(), id).toMatch(/[가-힣]/);
        expect(line, id).not.toMatch(/통증을 치료|완치|진단해|무조건|부상 방지 보장|100%/);
      }
      expect(lesson.sources.length, id).toBeGreaterThan(0);
      for (const source of lesson.sources) {
        expect(source.label.trim(), id).not.toBe('');
        expect(new URL(source.url).protocol, id).toBe('https:');
        expect(['equipment', 'principle', 'exercise']).toContain(source.scope);
      }
    }
  });

  it('지도자가 고친 자세, 도구, 호흡, 주의점과 새 동작에 기존 설명을 덮어쓰지 않는다', () => {
    for (const edit of [
      { id: 'original-mat-bridge--var-circle' }, { id: '__proto__' }, { nameKo: '내 준비 동작' },
      { props: ['mini-ball'] as const }, { springs: 'A' }, { breathPattern: '편하게' },
      { precautions: '직접 확인' }, { cues: ['내가 적은 설명'] }, { isCustom: true },
      { spinalPlanes: ['rotation'] as const }, { bodyPosition: 'seated' as const },
    ]) {
      expect(lessonFor({ ...bridge, ...edit, props: 'props' in edit && edit.props ? [...edit.props] : bridge.props,
        spinalPlanes: 'spinalPlanes' in edit && edit.spinalPlanes ? [...edit.spinalPlanes] : bridge.spinalPlanes,
      })).toBeUndefined();
    }
    expect(lessonFor({ ...bridge, defaultDurationMin: 6 })).toEqual(lessonFor(bridge));
  });

  it('스프링이 걸리지 않은 체어나 캐딜락 바닥 연습에는 스프링을 추천하지 않는다', () => {
    for (const id of ['original-cadillac-table-knee-fold', 'original-chair-seated-breath']) {
      expect(topicsFor(ALL_INTERNALIZED_BY_ID.get(id)!)).not.toContain('spring');
    }
    expect(topicsFor(ALL_INTERNALIZED_BY_ID.get('original-cadillac-arm-spring-press')!)).toContain('spring');
  });

  it('모든 등록 동작은 중복 없이 두세 가지 원리만 보여 준다', () => {
    const failures = [...ALL_INTERNALIZED_BY_ID.values()].filter((exercise) => {
      const list = topicsFor(exercise);
      return list.length < 2 || list.length > 3 || new Set(list).size !== list.length ||
        list.some((key) => !Object.hasOwn(concepts, key));
    });
    expect(failures.map(({ id }) => id)).toEqual([]);
  });

  it.each(Object.keys(concepts) as Concept[])('%s 그림과 설명이 두 상태에 맞춰 함께 바뀐다', (topic) => {
    const { states, observations } = concepts[topic];
    render(<ConceptFigure topic={topic} />);
    const figure = screen.getByRole('figure');
    const diagram = screen.getByRole('img');
    const before = diagram.innerHTML;
    expect(within(figure).getByText(observations[0])).toBeVisible();
    const second = within(figure).getByRole('button', { name: states[1] });
    fireEvent.click(second);
    expect(second).toHaveAttribute('aria-pressed', 'true');
    expect(within(figure).getByText(observations[1])).toBeVisible();
    expect(diagram.innerHTML).not.toBe(before);
    fireEvent.click(within(figure).getByRole('button', { name: states[0] }));
    expect(diagram.innerHTML).toEqual(before);
  });

  it('공통 원리로 바꾸면 개별 동작의 지시나 자료가 따라오지 않는다', () => {
    const lesson = lessonFor(bridge)!;
    render(<ExerciseTheory exercise={bridge} />);
    expect(screen.getByText(lesson.explanation)).toBeVisible();
    expect(screen.getByText(lesson.cue)).toBeVisible();
    const buttons = within(screen.getByRole('group', { name: '원리 고르기' })).getAllByRole('button');
    fireEvent.click(buttons[1]);
    expect(screen.getByText('여러 동작에 쓰이는 원리')).toBeVisible();
    expect(screen.queryByText(lesson.check)).toBeNull();
    fireEvent.click(buttons[0]);
    fireEvent.click(screen.getByText('참고한 자료'));
    const urls = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
    expect(urls).toContain(lesson.sources[0].url);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('시범에서 선택한 단계의 안내를 읽고 원리 그림과 동작 화면을 오간다', async () => {
    const lesson = lessonFor(bridge)!;
    render(<YouTubePreviewModal exercise={bridge} onClose={vi.fn()} />);
    const viewport = screen.getByTestId('studio-interactive-3d-viewport');
    const snaps = within(viewport).getByRole('group', { name: '세 단계로 나눠 보기' });
    for (const [index, button] of within(snaps).getAllByRole('button').entries()) {
      fireEvent.click(button);
      expect(button).toHaveAttribute('aria-pressed', 'true');
      expect(within(viewport).getByText(lesson.phases[index])).toBeVisible();
    }
    const guide = screen.getByRole('list', { name: '따라 하는 순서' });
    for (const index of [1, 0, 2]) {
      const step = within(guide).getByRole('button', { name: lesson.phases[index] });
      fireEvent.click(step);
      expect(step).toHaveAttribute('aria-pressed', 'true');
      expect(within(snaps).getAllByRole('button')[index]).toHaveAttribute('aria-pressed', 'true');
      expect(viewport).toHaveAttribute('data-motion-playing', 'false');
    }
    fireEvent.click(screen.getByRole('button', { name: lesson.question }));
    expect(await screen.findByRole('heading', { name: lesson.question }, { timeout: 5000 })).toBeVisible();
    expect(screen.queryByTestId('studio-interactive-3d-viewport')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '동작 보기' }));
    expect(screen.getByTestId('studio-interactive-3d-viewport')).toBeVisible();
  });
});
