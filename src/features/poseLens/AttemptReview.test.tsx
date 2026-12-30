import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AttemptReview } from './AttemptReview';
import { AttemptHistory } from './attempts';
import { MotionTracker, type Point, type Joint, sideIndices, sides } from './motion';

function pose(degrees: number, joint: Joint = 'knee', hideLeft = false) {
  const points: Point[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  for (const side of sides) {
    const [p, q, r] = sideIndices(joint, side);
    const x = side === 'left' ? 0.32 : 0.68;
    const radians = (degrees * Math.PI) / 180;
    points[p] = { x, y: 0.33, visibility: 1 };
    points[q] = { x, y: 0.5, visibility: hideLeft && side === 'left' ? 0.4 : 1 };
    points[r] = {
      x: x + 0.17 * Math.sin(radians),
      y: 0.5 - 0.17 * Math.cos(radians),
      visibility: 1,
    };
  }
  return points;
}

interface Options {
  fps?: number;
  start?: number;
  duration?: number;
  rest?: number;
  turn?: number;
  joint?: Joint;
  problem?: 'left' | 'multiple' | 'slow' | 'noise';
  history?: AttemptHistory;
  frameOffset?: number;
  hold?: boolean;
}

function observe({
  fps = 15,
  start = 0,
  duration = 3,
  rest = 155,
  turn = 85,
  joint = 'knee',
  problem,
  history = new AttemptHistory(),
  frameOffset,
  hold,
}: Options = {}) {
  const tracker = new MotionTracker(joint);
  const count = Math.round(duration * fps);
  for (let i = 0; i < count; i++) {
    const distance = Math.abs(i - count / 2) / fps;
    if (problem === 'slow' && distance < 0.13) continue;
    const angle =
      hold && distance <= 0.45
        ? turn
        : rest + ((turn - rest) * (1 - Math.cos((2 * Math.PI * i) / count))) / 2;
    const row = pose(
      angle - (problem === 'noise' && i === count / 2 ? 30 : 0),
      joint,
      problem === 'left' && distance < 0.12,
    );
    const people = problem === 'multiple' && distance < 0.12 ? [row, row] : [row];
    const t = start + i / fps;
    history.observe(
      tracker.push({ t, width: 700, height: 700, people }),
      frameOffset ? t - frameOffset : undefined,
    );
  }
  const current = tracker.push({
    t: start + duration,
    width: 700,
    height: 700,
    people: [pose(rest, joint)],
  });
  return { history, current, attempts: history.observe(current) };
}

function repetitions() {
  const one = observe();
  const two = observe({ start: 4, duration: 4, turn: 95, history: one.history });
  return { primary: two.attempts, joint: 'knee' as const, current: two.current, other: null };
}

afterEach(cleanup);

describe('관찰한 장면에서 왕복 구간 찾기', () => {
  it.each([8, 15, 24, 60])('초당 %i장에서도 전환 전후에 확인된 원본 시각과 각도를 쓴다', (fps) => {
    const { attempts } = observe({ fps, start: 5 });
    expect(attempts.map((a) => a.side)).toEqual(['left', 'right']);
    for (const attempt of attempts) {
      expect(attempt.direction).toBe('closing');
      expect(attempt.turn.t).toBeCloseTo(6.5, 0);
      expect(attempt.turn.t * fps).toBeCloseTo(Math.round(attempt.turn.t * fps));
      expect(attempt.turn.angle).toBeCloseTo(85, 0);
      expect(attempt.trace[0]).toEqual(attempt.start);
      expect(attempt.trace.at(-1)).toEqual(attempt.end);
      expect(attempt.trace).toContainEqual(attempt.turn);
      expect(Object.keys(attempt.turn)).toEqual(['t', 'angle']);
    }
  });

  it('방향을 바꾸기 전 잠시 머문 구간에서는 가운데 프레임의 표시 시각을 쓴다', () => {
    const original = observe({ fps: 30, start: 2, hold: true }).attempts[0];
    const decoded = observe({ fps: 30, start: 2, hold: true, frameOffset: 0.023 }).attempts[0];
    expect(original.turn.t).toBeCloseTo(3.5, 1);
    expect(decoded.turn.t).toBeCloseTo(original.turn.t - 0.023 + 0.0005, 5);
    expect(decoded.turn.angle).toBeCloseTo(85, 2);
  });

  it('그래프의 12초보다 오래 걸린 왕복과 반대 방향도 구분한다', () => {
    for (const joint of ['knee', 'elbow', 'hip', 'ankle', 'shoulder'] as const) {
      const attempt = observe({ rest: 80, turn: 150, duration: 17, fps: 25, joint }).attempts[0];
      expect(attempt.direction).toBe('opening');
      expect(attempt.end.t - attempt.start.t).toBeGreaterThan(12);
      expect(attempt.trace.length).toBeLessThanOrEqual(82);
      expect(attempt.turn.angle).toBeCloseTo(150, 0);
    }
  });

  it('한쪽 가림은 해당 쪽만 빼고 다인, 간격이 긴 장면, 한 프레임 급변은 비교에 쓰지 않는다', () => {
    expect(observe({ problem: 'left' }).attempts.map((r) => r.side)).toEqual(['right']);
    expect(observe({ problem: 'multiple' }).attempts).toEqual([]);
    const missed = observe({ fps: 10, problem: 'slow' });
    expect(missed.current.left.count).toBe(1);
    expect(missed.attempts).toEqual([]);
    expect(observe({ fps: 20, problem: 'noise' }).attempts).toEqual([]);
    expect(observe({ turn: 145 }).attempts).toEqual([]);
  });

  it('반복 재생한 구간은 중복 없이 보관하고, 좌우 각 여섯 번까지만 남긴다', () => {
    const history = new AttemptHistory();
    for (let i = 0; i < 9; i++) {
      history.interrupt();
      observe({ start: i * 4, history });
    }
    expect(history.attempts.length).toBe(12);
    history.interrupt();
    const pass = observe({ start: 32, history, fps: 24 });
    expect(pass.attempts.length).toBe(12);
    expect(pass.attempts.every((a) => a.start.t >= 12)).toBe(true);
    expect(history.observe({ ...pass.current, aspectRatio: 1.5, t: 37 })).toEqual([]);
    observe({ start: 40, history });
    history.clear();
    expect(history.attempts).toEqual([]);
  });
});

describe('두 시도 비교', () => {
  it('카메라에서는 녹화나 이동 없이 같은 쪽의 전환 각도와 왕복 시간을 겹쳐 본다', () => {
    const props = repetitions();
    render(<AttemptReview {...props} />);
    const summary = screen.getByText('주요 장면 · 두 시도 비교');
    expect(screen.getByTestId('pose-attempt-gap')).not.toBeVisible();
    fireEvent.click(summary);
    expect(
      screen.getByRole('img', { name: /왼쪽 무릎/ }).querySelectorAll('polyline'),
    ).toHaveLength(2);
    const gap = screen.getByTestId('pose-attempt-gap');
    expect(gap).toHaveTextContent('전환 각도 차이 10°');
    expect(gap).toHaveTextContent('왕복 시간 차이');
    expect(screen.getByText(/작은 차이는 추적 오차/)).toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'right-closing' } });
    expect(screen.getByRole('img', { name: /오른쪽 무릎/ })).toBeVisible();
  });

  it('하나의 영상에서 서로 다른 왕복을 고르고 시작·전환·복귀 실제 시각으로 이동한다', () => {
    const history = new AttemptHistory();
    for (const start of [0, 3, 6]) observe({ start, history });
    const jump = vi.fn();
    render(<AttemptReview {...repetitions()} primary={history.attempts} jump={jump} />);
    fireEvent.click(screen.getByText(/주요 장면/));
    const left = history.attempts.filter((a) => a.side === 'left');
    const dropdown = screen.getByRole('combobox', { name: /실선 시도/ });
    expect(dropdown).toHaveValue(String(left[1].turn.t));
    fireEvent.change(dropdown, { target: { value: String(left[0].turn.t) } });
    const actions = within(screen.getByRole('group', { name: /실선 장면/ }));
    for (const name of ['시작', '굽혔을 때', '복귀'])
      fireEvent.click(actions.getByRole('button', { name }));
    expect(jump.mock.calls).toEqual([
      [left[0].start.t, undefined],
      [left[0].turn.t, undefined],
      [left[0].end.t, undefined],
    ]);
    expect(screen.getAllByRole('button')).toHaveLength(6);
  });

  it('A·B를 서로 다른 실제 전환 시점에 맞추고 재인식이 불확실하면 비교값을 숨긴다', () => {
    const a = observe();
    const b = observe({ turn: 105, start: 4, duration: 4 });
    const props = {
      joint: 'knee' as const,
      primary: a.attempts,
      secondary: b.attempts,
      current: a.current,
      other: b.current,
      jump: vi.fn(),
    };
    const { rerender } = render(<AttemptReview {...props} />);
    fireEvent.click(screen.getByText(/주요 장면/));
    expect(screen.getByTestId('pose-attempt-gap')).toHaveTextContent('20°');
    fireEvent.click(screen.getByRole('button', { name: '굽혔을 때' }));
    expect(props.jump).toHaveBeenCalledWith(a.attempts[0].turn.t, b.attempts[0].turn.t);
    const turn = (attempt: (typeof a.attempts)[number]) =>
      new MotionTracker('knee').push({
        t: attempt.turn.t,
        width: 700,
        height: 700,
        people: [pose(attempt.turn.angle)],
      });
    rerender(
      <AttemptReview {...props} current={turn(a.attempts[0])} other={turn(b.attempts[0])} />,
    );
    expect(screen.getByRole('button', { name: '굽혔을 때' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('button', { name: '복귀' })).not.toHaveAttribute('aria-current');
    const lost = new MotionTracker('knee').push({
      t: 4,
      width: 700,
      height: 700,
      people: [pose(145, 'knee', true)],
    });
    for (const other of [null, lost, { ...b.current, t: b.attempts[0].turn.t }]) {
      rerender(<AttemptReview {...props} other={other} />);
      expect(screen.queryByRole('img')).toBeNull();
      expect(screen.getByTestId('pose-attempt-gap')).not.toHaveTextContent(/\d/);
      expect(screen.queryByText(/\d+°/)).toBeNull();
      expect(screen.getByRole('button', { name: '굽혔을 때' })).toBeEnabled();
    }
    expect(screen.getByText(/다시 읽은 각도/)).toBeVisible();
    rerender(<AttemptReview {...props} />);
    expect(screen.getByTestId('pose-attempt-gap')).toHaveTextContent('20°');
  });

  it('서로 반대 방향인 시도나 다른 쪽은 하나의 차이로 묶지 않는다', () => {
    const a = observe({ problem: 'left' });
    const b = observe({ rest: 80, turn: 155 });
    render(
      <AttemptReview
        joint="knee"
        primary={a.attempts}
        secondary={b.attempts}
        current={a.current}
        other={b.current}
        jump={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText(/주요 장면/));
    expect(screen.queryByTestId('pose-attempt-gap')).toBeNull();
    expect(screen.getByText(/두 영상에서 같은 쪽/)).toBeVisible();
    expect(screen.getByRole('img').querySelectorAll('polyline')).toHaveLength(1);
  });
});
