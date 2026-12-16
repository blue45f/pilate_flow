// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { BreathingPelvicDiagramFigure } from '../components/BreathingPelvicDiagramFigure';
import { MotionPhaseCard } from '../components/MotionPhaseCard';

afterEach(cleanup);

it('도해 카드를 이름과 선택 상태가 있는 기본 버튼으로 조작한다', () => {
  render(<BreathingPelvicDiagramFigure />);
  const grid = screen.getByTestId('breathing-pelvic-triptych-breathing-supine-diaphragmatic');
  const buttons = within(grid).getAllByRole('button');
  expect(buttons).toHaveLength(3);
  expect(buttons[1]).toHaveAttribute('aria-pressed', 'true');
  const first = buttons[0]!;
  expect(first).toHaveAccessibleName(/시작/);
  first.focus();
  expect(first).toHaveFocus();
  fireEvent.click(first);
  expect(first).toHaveAttribute('aria-pressed', 'true');
  expect(buttons[1]).toHaveAttribute('aria-pressed', 'false');
});

it('선택 기능이 없는 도해는 내용만 표시하고 비활성 조작 요소를 만들지 않는다', () => {
  render(
    <MotionPhaseCard label="시작" phase="start" selected={false} style={{}}>
      <p>도해 설명</p>
    </MotionPhaseCard>,
  );
  expect(screen.getByText('도해 설명')).toBeVisible();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
