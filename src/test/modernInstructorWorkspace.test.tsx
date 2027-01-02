import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { TodayStudioHomeCard } from '../components/TodayStudioHomeCard';
import { ClassStoryboard } from '../features/classComposer/ClassStoryboard';
import { syntheticPlanningExercise } from './planningFixtures';
import type { PilatesExercise, SequenceStep } from '../types/pilates';
import { getStepTiming, formatSecondsToMMSS } from '../utils/sequenceEngine';

describe('현대화된 강사 수업 작업실', () => {
  it('미리보기 구간은 중첩 테두리를 없애고 클리핑 안쪽에 키보드 초점을 표시한다', () => {
    const css = readFileSync('src/styles/atelier-modern-workspace.css', 'utf8');
    const preview = 'html body #root .atelier-shell .atelier-desk .class-story[data-preview=true] .class-story__cut';
    const tile = css.split(`${preview} {`)[1]?.split('}')[0];
    const focus = css.split(`${preview} button:focus-visible {`)[1]?.split('}')[0];
    expect(tile).toMatch(/border:\s*0;/);
    expect(tile).toMatch(/overflow:\s*hidden;/);
    expect(focus).toMatch(/outline-offset:\s*-3px;/);
  });

  it('목표 시간이 정확히 채워진 수업에서도 실제 구성 시간과 동작 수를 표시한다', () => {
    const onStart = vi.fn();
    const onToggle = vi.fn();
    render(<TodayStudioHomeCard apparatus="mat" apparatusLabel="매트" levelLabel="입문"
      activeTitle="골반 안정" plannedMinutes={50} targetMinutes={50} exerciseCount={7}
      canStartNow hasSteps expanded={false} onStartOrQuickPrepare={onStart}
      onAutoGenerate={vi.fn()} onResumeRecent={vi.fn()} onToggleBrief={onToggle}>
      <label>수업 이름<input /></label>
    </TodayStudioHomeCard>);
    const card = screen.getByTestId('today-studio-home-card');
    expect(card).toHaveTextContent('동작 7개');
    expect(card).toHaveTextContent('구성 50분 / 목표 50분');
    expect(card.querySelector('video')).toBeNull();
    fireEvent.click(within(card).getByRole('button', { name: '바로 진행' }));
    fireEvent.click(within(card).getByRole('button', { name: '수업 설정 · 매트 · 입문 · 50분' }));
    expect(onStart).toHaveBeenCalledOnce();
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('수업을 확정하기 전 실제 척추 방향의 누락과 재구성 시 변경을 알린다', () => {
    const sample = syntheticPlanningExercise('mat', 'core');
    const move = { ...sample, spinalPlanes: ['flexion', 'extension'] as PilatesExercise['spinalPlanes'] };
    const completed = { ...move, spinalPlanes: ['flexion', 'extension', 'lateral', 'rotation'] as PilatesExercise['spinalPlanes'] };
    const step: SequenceStep = { stepId: 'preview-move', exerciseId: move.id, order: 1,
      blockCategory: move.blockCategory, selectedLayer: 'standard', durationMin: 4 };
    const idea = { theme: 'full-body', take: 0 } as const;
    const { rerender } = render(<ClassStoryboard steps={[step]} byId={new Map([[move.id, move]])} idea={idea} />);
    const preview = screen.getByRole('region', { name: '자동 구성 미리보기' });
    expect(preview).toHaveTextContent('척추 움직임 2/4 방향');
    expect(preview).toHaveTextContent('포함되지 않은 방향: 옆으로 굽히기, 돌리기');
    rerender(<ClassStoryboard steps={[step]} byId={new Map([[completed.id, completed]])} idea={idea} />);
    expect(preview).toHaveTextContent('척추 움직임 4/4 방향');
    expect(preview).not.toHaveTextContent('포함되지 않은 방향:');
  });

  it('편집 전 미리보기 카드의 실제 구간 시간 합계와 이동·주제 선택을 보존한다', () => {
    const moves = [
      syntheticPlanningExercise('mat', 'warmup'),
      syntheticPlanningExercise('mat', 'core'),
      syntheticPlanningExercise('mat', 'cooldown'),
    ];
    const steps: SequenceStep[] = moves.map((exercise, index) => ({
      stepId: `step-${index}`, order: index + 1, exerciseId: exercise.id,
      blockCategory: exercise.blockCategory, selectedLayer: 'standard', durationMin: index + 2,
      instructorNote: '',
    }));
    const byId = new Map(moves.map((exercise) => [exercise.id, exercise]));
    const onTry = vi.fn();
    const { rerender } = render(<ClassStoryboard steps={steps} byId={byId}
      idea={{ theme: 'full-body', take: 0 }} onTry={onTry} />);
    const story = screen.getByRole('region', { name: '자동 구성 미리보기' });
    expect(story).toHaveTextContent(formatSecondsToMMSS(steps.reduce((sum, step) => sum + getStepTiming(step).totalSec, 0)));
    expect(story).toHaveTextContent('동작 3개');
    fireEvent.change(within(story).getByRole('combobox', { name: '수업 주제' }), { target: { value: 'core-sculpt' } });
    expect(onTry).toHaveBeenCalledWith({ theme: 'core-sculpt', take: 0 });
    const onReveal = vi.fn();
    rerender(<ClassStoryboard steps={steps} byId={byId} onReveal={onReveal} />);
    fireEvent.click(screen.getByRole('button', { name: /준비 .*구간으로 이동/ }));
    expect(onReveal).toHaveBeenCalledWith(steps[0].stepId);
  });
});
