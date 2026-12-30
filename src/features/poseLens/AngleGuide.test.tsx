import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { INITIAL_EXERCISES } from '../../data/pilatesCatalog';
import { AngleGuide } from './AngleGuide';
import { guideShape } from './jointOverlay';
import { formatObservation, MotionTracker, sideIndices, type Joint, type Point } from './motion';
import { PoseLens } from './PoseLens';
import { useCoachMedia } from './useCoachMedia';
import { observeVideo } from './vision';

vi.mock('./vision', () => ({ observeVideo: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

const joints = ['knee', 'elbow', 'hip', 'shoulder', 'ankle'] as const;
function pose(joint: Joint, width = 640, height = 640) {
  const points: Point[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  const scale = Math.min(width, height) * 0.19;
  for (const side of ['left', 'right'] as const) {
    const [from, center, to] = sideIndices(joint, side);
    const x = side === 'left' ? 0.26 : 0.68;
    points[from] = { x, y: 0.5 - scale / height, visibility: 1 };
    points[center] = { x, y: 0.5, visibility: 1 };
    points[to] = { x: x + scale / width, y: 0.5 + scale / height, visibility: 1 };
  }
  return points;
}

describe('현재 프레임에서 확대해 보는 관절', () => {
  it.each(joints)('%s 가로·세로 원본과 셀카 반전에서 양쪽 각도와 방향을 지킨다', (joint) => {
    for (const [width, height] of [
      [1920, 1080],
      [1080, 1920],
      [640, 640],
    ]) {
      const tracker = new MotionTracker(joint);
      const current = tracker.push({ t: 1, width, height, people: [pose(joint, width, height)] });
      for (const side of ['left', 'right'] as const) {
        const a = guideShape(current, joint, side, false);
        const b = guideShape(current, joint, side, true);
        if (!a || !b) throw Error('세 점을 잃었어요.');
        expect(a.degrees).toBeCloseTo(135);
        expect(b.degrees).toBeCloseTo(135);
        expect(a.degrees).toBeCloseTo(current[side].angle!);
        expect(a.sweep).toBeCloseTo(-b.sweep);
        expect(a.to.end.x).toBeGreaterThan(a.center.x);
        expect(b.to.end.x).toBeLessThan(b.center.x);
        expect(a.to.length / a.from.length).toBeCloseTo(Math.SQRT2);
        for (const p of [a.from.end, a.center, a.to.end, b.from.end, b.center, b.to.end]) {
          expect(p.x).toBeGreaterThanOrEqual(12);
          expect(p.x).toBeLessThanOrEqual(124);
          expect(p.y).toBeGreaterThanOrEqual(10);
          expect(p.y).toBeLessThanOrEqual(82);
        }
      }
    }
  });

  it.each(joints)(
    '%s 세 점 중 한 곳만 불분명해도 그쪽 수치, 속도, 궤적, 기록을 비운다',
    (joint) => {
      for (const [position, id] of sideIndices(joint, 'left').entries()) {
        for (const weak of [{ visibility: 0.7999 }, { presence: 0.79 }, { x: 0.001 }]) {
          const points = pose(joint);
          points[id] = { ...points[id], ...weak };
          const observed = new MotionTracker(joint).push({
            t: 1,
            width: 640,
            height: 640,
            people: [points],
          });
          expect(observed.visibility).toBe('right');
          expect(observed.issues.left?.point).toBe(position);
          expect(observed.sideDifference).toBeNull();
          expect(observed.left).toMatchObject({
            angle: null,
            speed: null,
            min: null,
            max: null,
            count: 0,
          });
          expect(observed.right.angle).toBeCloseTo(135);
          expect(observed.history[0].centers?.left).toBeUndefined();
          expect(guideShape(observed, joint, 'left', false)).toBeNull();
          expect(formatObservation('연습', joint, observed)).not.toContain('왼쪽');
        }
      }
    },
  );

  it('관절 각도는 바로 그 프레임을 쓰고 급격한 이동 중에는 좌우 차이를 표시하지 않는다', () => {
    const tracker = new MotionTracker('knee');
    const points = pose('knee');
    tracker.push({ t: 0, width: 640, height: 640, people: [points] });
    const move = [...points];
    move[27] = { ...points[27], y: 0.5 };
    const current = tracker.push({ t: 0.06, width: 640, height: 640, people: [move] });
    expect(current.left.angle).toBeCloseTo(90);
    expect(guideShape(current, 'knee', 'left', false)?.degrees).toBeCloseTo(90);
    expect(current.sideDifference).toBeNull();
    expect(current.comparable.left).toBe(false);
    const { rerender } = render(<AngleGuide motion={current} joint="knee" mirrored={false} />);
    expect(screen.getByTestId('pose-angle-guide')).toHaveTextContent('차이를 숨겼어요.');
    const overlapping = pose('knee');
    overlapping[26] = overlapping[25];
    const lost = tracker.push({ t: 0.12, width: 640, height: 640, people: [overlapping] });
    rerender(<AngleGuide motion={lost} joint="knee" mirrored={false} />);
    expect(screen.getByTestId('pose-angle-guide')).toHaveTextContent('양쪽 무릎 위치가 겹쳐요.');
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });

  it('가린 동안 범위와 왕복을 만들지 않고 다시 보이는 두 장부터 이어 간다', () => {
    const tracker = new MotionTracker('knee');
    const feed = (t: number, points: Point[]) =>
      tracker.push({ t, people: [points], width: 640, height: 640 });
    const visible = pose('knee');
    feed(0, visible);
    const weak = pose('knee');
    weak[27] = { x: 0.26, y: 0.7, visibility: 0.79 };
    for (const t of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6]) expect(feed(t, weak).left.angle).toBeNull();
    expect(feed(0.7, visible).left.angle).toBeNull();
    const returned = feed(0.8, visible);
    expect(returned.left.count).toBe(0);
    expect(returned.left.speed).toBeNull();
    expect(returned.left.max).toBeCloseTo(135);
    expect(returned.left.min).toBeCloseTo(135);
    expect(returned.markers).toHaveLength(0);
  });
});

it('분석 화면에서 불분명한 점의 안내·기준·내보내기·수치를 숨기고 양쪽이 안정되면 다시 연다', async () => {
  const release = vi.fn();
  vi.mocked(observeVideo).mockReturnValue(release);
  const save = vi.fn(() => '저장했어요.');
  function FileReview() {
    const media = useCoachMedia(() => {});
    return (
      <PoseLens
        media={{ ...media, clip: { url: 'blob:synthetic' } }}
        cameraMode={false}
        exercise={INITIAL_EXERCISES[0]}
        joint="knee"
        setJoint={vi.fn()}
        privacy="mirror"
        setPrivacy={vi.fn()}
        onSave={save}
      />
    );
  }
  const { unmount } = render(<FileReview />);
  const [, frame, setState, seek] = vi.mocked(observeVideo).mock.calls[0];
  const measure = (people: Point[][]) =>
    act(() => {
      seek();
      frame({ t: 0, width: 640, height: 640, people });
    });
  const blocked = () => {
    expect(screen.queryByTestId('pose-observation-cue')).toBeNull();
    expect(screen.getByTestId('pose-reference')).toBeDisabled();
    expect(screen.getByTestId('ai-coach-save-log-btn')).toBeDisabled();
    expect(screen.getByTestId('ai-coach-export-gemini-video-review')).toBeDisabled();
    expect(screen.getByTestId('pose-chart')).not.toHaveTextContent(/\d+[°회초]/);
  };
  act(() => setState('worker'));
  const row = pose('knee');
  measure([row]);
  expect(screen.getByTestId('pose-observation-cue')).toBeVisible();
  expect(screen.getByTestId('pose-reference')).toBeEnabled();
  fireEvent.click(screen.getByTestId('pose-angle-right'));
  const guide = await screen.findByTestId('pose-angle-guide');
  expect(within(guide).getAllByRole('img')).toHaveLength(2);
  const weak = pose('knee');
  for (const id of [27, 28]) weak[id] = { ...weak[id], visibility: 0.76 };
  measure([weak]);
  blocked();
  expect(guide).toHaveTextContent('발목 위치가 불분명해요.');
  expect(within(guide).queryAllByRole('img')).toHaveLength(0);
  measure([row, row]);
  blocked();
  measure([]);
  blocked();
  const one = pose('knee');
  one[25] = { ...one[25], visibility: 0.5 };
  measure([one]);
  expect(screen.queryByTestId('pose-observation-cue')).toBeNull();
  expect(screen.getByTestId('pose-angle-left')).toHaveTextContent('—');
  expect(screen.getByTestId('pose-angle-right')).toHaveTextContent('135°');
  fireEvent.click(screen.getByTestId('ai-coach-save-log-btn'));
  expect(save).toHaveBeenCalledWith(expect.stringContaining('오른쪽'), expect.anything());
  expect(save).not.toHaveBeenCalledWith(expect.stringContaining('왼쪽'), expect.anything());
  measure([row]);
  expect(screen.getByTestId('pose-observation-cue')).toBeVisible();
  expect(screen.getByTestId('ai-coach-export-gemini-video-review')).toBeEnabled();
  unmount();
  expect(release).toHaveBeenCalledOnce();
});
