import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../data/completePilatesSpecialtyRepertoire';
import type { SequenceStep } from '../types/pilates';
import { analyzeSequenceCompetitorTelemetry } from '../utils/competitorIntelligenceSuite';
import { SequenceVisualDiagramsBoard } from './StudioVisualIntelligenceCharts';

const reformer = ALL_INTERNALIZED_BY_ID.get('original-reformer-parallel-footwork')!;
const arms = ALL_INTERNALIZED_BY_ID.get('original-reformer-supine-arm-press')!;
const pool = [reformer, arms];
const first: SequenceStep = {
  stepId: 'start',
  order: 1,
  exerciseId: reformer.id,
  blockCategory: reformer.blockCategory,
  durationMin: 1.5,
  selectedLayer: 'standard',
  customSpringOverride: '1R',
};
const rest: SequenceStep = {
  ...first,
  stepId: 'pause',
  order: 2,
  exerciseId: '',
  kind: 'rest',
  durationMin: 0.25,
};
const last: SequenceStep = {
  ...first,
  stepId: 'finish',
  order: 3,
  exerciseId: arms.id,
  blockCategory: arms.blockCategory,
  customSpringOverride: '1B',
  durationMin: 2,
};

function show(steps: SequenceStep[]) {
  const telemetry = analyzeSequenceCompetitorTelemetry(steps, pool);
  render(<SequenceVisualDiagramsBoard targetMinutes={5} telemetry={telemetry} />);
  return telemetry;
}

describe('실제 배정 시간과 기구 메모', () => {
  it('비어 있는 수업에 움직임 그래프와 강도를 만들지 않는다', () => {
    const stats = show([]);
    expect(stats.timeline).toEqual([]);
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByTestId('studio-visual-diagrams-board').textContent).toContain(
      '동작을 담으면',
    );
  });
  it('시간 막대와 이전·다음 버튼으로 휴식과 실제 동작을 오간다', () => {
    const stats = show([first, rest, last]);
    expect(stats.totalSec).toBe(225);
    expect(stats.restSec).toBe(15);
    expect(stats.totalActiveMinutes).toBe(3.5);
    expect(stats.coveredPlanes).toEqual([]);
    expect(stats.hasNeutral).toBe(true);
    expect(stats.springChangeCount).toBe(1);
    const board = screen.getByTestId('studio-visual-diagrams-board');
    expect(board.textContent).toContain('3분 45초');
    expect(board.textContent).toContain('스프링 · 1R (직접 입력)');
    expect(board.textContent).not.toMatch(/강도|에너지|저항|장력|완벽/);
    fireEvent.click(screen.getByRole('button', { name: '다음 구간' }));
    expect(board.textContent).toContain('01:30–01:45');
    expect(screen.queryByRole('img')).toBeNull();
    fireEvent.change(screen.getByRole('slider'), { target: { value: 105 } });
    expect(board.textContent).toContain(arms.nameKo);
    expect(board.textContent).toContain('스프링 · 1B (직접 입력)');
    expect(screen.getByRole('button', { name: '다음 구간' })).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('button', { name: '이전 구간' }));
    expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toContain('01:30 · 휴식');
    const bars = Array.from(board.querySelectorAll<HTMLElement>('.pf-plan-zone-bar i'));
    expect(bars.filter((bar) => bar.style.width === '0%')).toHaveLength(4);
  });
  it('휴식뿐인 경우 신체 부위별 배정과 기구 변경 횟수를 임의로 보이지 않는다', () => {
    const stats = show([rest]);
    expect(stats.totalSec).toBe(15);
    expect(stats.springChangeCount).toBe(0);
    expect(screen.queryByTestId('studio-hex-radar-diagram')).toBeNull();
    expect(screen.getByTestId('studio-energy-wave-diagram').textContent).not.toMatch(
      /스프링|어깨|코어/,
    );
  });
  it('사라진 동작은 원래 시간을 유지하되 부위와 스프링 통계에서 제외한다', () => {
    const missing = {
      ...first,
      stepId: 'unknown',
      exerciseId: 'missing-id',
      historicalStepLabel: '이전 동작',
      durationMin: 0.1,
    };
    const stats = show([first, missing, last]);
    expect(stats.timeline.map((item) => item.startSec)).toEqual([0, 90, 96]);
    expect(stats.springChangeCount).toBe(0);
    expect(stats.flowRibbon).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: '다음 구간' }));
    expect(screen.getByText('이전 동작')).toBeTruthy();
    expect(screen.getByText('동작 목록에서 다시 골라 주세요.')).toBeTruthy();
  });
});
