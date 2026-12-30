import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { MotionChart } from './MotionChart';
import { MotionTracker, type Point } from './motion';

afterEach(cleanup);

function sample(left: number, right: number, visibility = 1) {
  const points: Point[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  for (const [index, degrees] of [left, right].entries()) {
    const x = index === 0 ? 0.25 : 0.65;
    const angle = (degrees * Math.PI) / 180;
    points[23 + index] = { x, y: 0.3, visibility: 1 };
    points[25 + index] = { x, y: 0.5, visibility: index === 0 ? visibility : 1 };
    points[27 + index] = {
      x: x + 0.2 * Math.sin(angle),
      y: 0.5 - 0.2 * Math.cos(angle),
      visibility: 1,
    };
  }
  return new MotionTracker('knee').push({ t: 0, width: 640, height: 640, people: [points] });
}

it('직접 맞춘 구간을 멈췄을 때만 같은 쪽 관절을 영상끼리 비교한다', () => {
  const primary = sample(120, 125);
  const other = sample(114, 125);
  const props = {
    joint: 'knee' as const,
    motion: primary,
    comparison: other,
    reference: null,
    idle: false,
  };
  const { rerender } = render(<MotionChart {...props} />);
  expect(screen.getByTestId('pose-clips-gap-left').textContent).toContain('—');
  expect(screen.getByTestId('pose-side-gap').textContent).toContain('A 5°');
  expect(screen.getByTestId('pose-side-gap').textContent).toContain('B 11°');
  rerender(<MotionChart {...props} alignedPause />);
  expect(screen.getByTestId('pose-clips-gap-left').textContent).toContain('6°');
  expect(screen.getByTestId('pose-clips-gap-right').textContent).toContain('0°');
  rerender(<MotionChart {...props} comparison={null} alignedPause />);
  expect(screen.getByTestId('pose-clips-gap-right').textContent).toContain('—');
});

it('가려진 쪽의 수치와 차이를 숨기고 선명한 반대쪽은 관찰을 계속한다', () => {
  const reference = sample(120, 125);
  const weak = sample(110, 119, 0.72);
  render(
    <MotionChart
      joint="knee"
      motion={weak}
      comparison={reference}
      reference={reference}
      alignedPause
      idle={false}
    />,
  );
  expect(screen.getByTestId('pose-angle-left').textContent).toContain('—');
  expect(screen.getByTestId('pose-chart')).not.toHaveTextContent('110°');
  expect(screen.getByTestId('pose-clips-gap-left').textContent).toContain('—');
  expect(screen.getByTestId('pose-clips-gap-right').textContent).toContain('6°');
  expect(screen.getByTestId('pose-side-gap').textContent).toContain('A —');
  expect(screen.getByText('기준 대비 —')).toBeTruthy();
  expect(screen.getByText('기준 대비 -6°')).toBeTruthy();
  expect(screen.getByText(/촬영 방향과 가림/)).toBeTruthy();
});

it('숫자를 한 번 누르면 좌우 실제 지점과 각도가 열리고 다른 쪽을 잃으면 이유만 남긴다', async () => {
  const motion = sample(112, 89);
  const { rerender } = render(
    <MotionChart joint="knee" motion={motion} reference={null} idle={false} mirrored />,
  );
  expect(screen.queryByTestId('pose-angle-guide')).toBeNull();
  fireEvent.click(screen.getByTestId('pose-angle-left'));
  const guide = await screen.findByTestId('pose-angle-guide');
  expect(within(guide).getByRole('img', { name: '왼쪽 무릎 화면 각도 112도' })).toBeVisible();
  expect(within(guide).getByRole('img', { name: '오른쪽 무릎 화면 각도 89도' })).toBeVisible();
  for (const text of ['고관절', '무릎', '발목'])
    expect(within(guide).getByText(text)).toBeVisible();
  rerender(
    <MotionChart
      joint="knee"
      motion={sample(112, 89, 0.79)}
      reference={null}
      idle={false}
      mirrored
    />,
  );
  expect(guide).toHaveTextContent('무릎 위치가 불분명해요.');
  expect(within(guide).queryByTestId('pose-guide-A-left')).toBeNull();
  expect(screen.getByTestId('pose-chart')).not.toHaveTextContent('112');
  expect(within(guide).getByTestId('pose-guide-A-right')).toBeVisible();
  rerender(<MotionChart joint="knee" motion={null} reference={null} idle={false} mirrored />);
  expect(within(guide).queryAllByRole('img')).toHaveLength(0);
  expect(screen.getByTestId('pose-chart')).not.toHaveTextContent(/\d+°|\d+회|\d+초/);
});

it('두 영상을 나란히 보면 고른 관절과 같은 쪽에서 읽은 장면만 표시한다', async () => {
  const motion = sample(150, 104);
  const other = sample(120, 101, 0.75);
  render(
    <MotionChart
      joint="knee"
      motion={motion}
      comparison={other}
      reference={null}
      idle={false}
      alignedPause
    />,
  );
  fireEvent.click(screen.getByTestId('pose-other-angle-left'));
  const guide = await screen.findByTestId('pose-angle-guide');
  expect(within(guide).getByTestId('pose-guide-A-left')).toHaveAccessibleName(
    'A 왼쪽 무릎 화면 각도 150도',
  );
  expect(within(guide).queryByTestId('pose-guide-B-left')).toBeNull();
  expect(within(guide).getByTestId('pose-guide-B-right')).toHaveAccessibleName(
    'B 오른쪽 무릎 화면 각도 101도',
  );
  expect(guide).not.toHaveTextContent('120°');
});
