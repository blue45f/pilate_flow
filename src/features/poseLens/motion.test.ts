import { describe, expect, it } from 'vitest';
import { annotation } from './annotations';
import {
  MotionTracker,
  formatObservation,
  projectedAngle,
  recentTrail,
  sideIndices,
  visible,
  type Frame,
  type Joint,
  type Motion,
  type Point,
} from './motion';

const point = (x: number, y: number, visibility = 1): Point => ({ x, y, visibility });

function landmarks(leftAngle: number, rightAngle: number, joint: Joint = 'knee') {
  const row = Array.from({ length: 33 }, () => point(0, 0, 0));
  for (const side of ['left', 'right'] as const) {
    const [start, center, end] = sideIndices(joint, side);
    const angle = ((side === 'left' ? leftAngle : rightAngle) * Math.PI) / 180;
    const x = side === 'left' ? 0.35 : 0.65;
    row[start] = point(x, 0.32);
    row[center] = point(x, 0.5);
    row[end] = point(x + Math.sin(angle) * 0.18, 0.5 - Math.cos(angle) * 0.18);
  }
  return row;
}

function frame(t: number, left: number, right = 160): Frame {
  return { t, width: 640, height: 640, people: [landmarks(left, right)] };
}

describe('화면에서 두 각도를 뺄 수 있는 조건', () => {
  function testPose(update: (row: Point[]) => void) {
    const points = landmarks(160, 90);
    update(points);
    return new MotionTracker('knee').push({ ...frame(0, 160), people: [points] });
  }

  it('분명히 보이는 각도만 화면의 반올림값을 기준으로 비교하고 0°도 남긴다', () => {
    const tracker = new MotionTracker('knee');
    expect(tracker.push(frame(0, 160, 160)).sideDifference).toBe(0);
    const measured = new MotionTracker('knee').push(frame(0, 160.4, 89.6));
    expect(measured.sideDifference).toBe(70);
    expect(measured.comparable).toEqual({ left: true, right: true });
  });

  it('점 위치와 좌우가 불확실할 때 각도부터 숨기고 길이만 차이 날 때 좌우 비교를 숨긴다', () => {
    const cases = [
      testPose((p) => {
        p[25] = { ...p[25], visibility: 0.79 };
      }),
      testPose((p) => {
        p[27] = { ...p[27], presence: 0.7 };
      }),
      testPose((p) => {
        p[23] = point(0.01, 0.32);
      }),
      testPose((p) => {
        p[23] = point(0.35, 0.46);
      }),
      testPose((p) => {
        p[23] = point(0.35, 0.43);
      }),
      testPose((p) => {
        p[26] = point(0.36, 0.5);
      }),
    ];
    for (const sample of cases) {
      expect(sample.sideDifference).toBeNull();
    }
    expect(cases.map((x) => x.visibility)).toEqual([
      'right',
      'right',
      'right',
      'right',
      'both',
      'hidden',
    ]);
    expect(cases.map((x) => x.issues.left?.kind)).toEqual([
      'unclear',
      'unclear',
      'edge',
      'short',
      undefined,
      'overlap',
    ]);
    for (const item of cases.slice(0, 4)) {
      expect(item.left.angle).toBeNull();
      expect(item.left.speed).toBeNull();
      expect(item.left.min).toBeNull();
      expect(item.history[0].left).toBeNull();
      expect(item.history[0].centers?.left).toBeUndefined();
      expect(formatObservation('연습', 'knee', item)).not.toContain('왼쪽');
    }
    expect(cases[0].comparable).toEqual({ left: false, right: true });
    expect(cases[5].comparable).toEqual({ left: false, right: false });
  });

  it('미검출과 다인, 급격한 회전이나 평활화 지연을 차이로 해석하지 않는다', () => {
    const tracker = new MotionTracker('knee');
    const visibleSample = frame(0, 90, 90);
    tracker.push(visibleSample);
    expect(tracker.push(frame(0.05, 120, 90)).sideDifference).toBeNull();
    expect(tracker.push(frame(0.08, 20, 90)).sideDifference).toBeNull();
    expect(tracker.push({ ...frame(0.14, 90), people: [] }).sideDifference).toBeNull();
    expect(
      tracker.push({
        ...frame(0.28, 90),
        people: [...visibleSample.people, ...visibleSample.people],
      }).sideDifference,
    ).toBeNull();
  });
});

describe('화면 각도', () => {
  it.each(['knee', 'elbow', 'ankle', 'shoulder', 'hip'] as const)(
    '%s의 좌우를 독립적으로 추정한다',
    (joint) => {
      const points = landmarks(47, 162, joint);
      expect(projectedAngle(points, joint, 'left', 480, 480)).toBeCloseTo(47);
      expect(projectedAngle(points, joint, 'right', 480, 480)).toBeCloseTo(162);
    },
  );

  it.each([
    [1920, 1080],
    [1080, 1920],
    [360, 360],
  ])('%d×%d의 비율을 보정한 후 45도를 읽는다', (w, h) => {
    const points = landmarks(0, 0);
    points[23] = point(0.5, 0.25);
    points[25] = point(0.5, 0.5);
    points[27] = point(0.5 + 80 / w, 0.5 - 80 / h);
    expect(projectedAngle(points, 'knee', 'left', w, h)).toBeCloseTo(45);
    const manual = annotation('angle-arc', [points[23], points[25], points[27]], 0, w, h);
    expect(manual?.computedAngleDeg).toBeCloseTo(45);
  });

  it('가려진 지점, 짧은 선분, 화면 밖 좌표를 해석하지 않는다', () => {
    const points = landmarks(90, 130);
    expect(visible(point(0.4, 0.4, 0.64))).toBe(false);
    expect(visible({ ...point(0.4, 0.4), presence: 0.1 })).toBe(false);
    expect(visible(point(0.2, Number.NaN))).toBe(false);
    expect(visible(point(1.01, 0.4))).toBe(false);
    expect(visible(point(-0.1, 0.4))).toBe(false);
    expect(visible(undefined)).toBe(false);
    points[27] = point(points[25].x, points[25].y + 0.01);
    expect(projectedAngle(points, 'knee', 'left', 640, 640)).toBeNull();
    expect(projectedAngle(points, 'knee', 'right', 0, 640)).toBeNull();
    expect(annotation('angle-arc', [points[25], points[25], points[25]], 0, 320, 320)).toBeNull();
  });

  it('기준선의 두 점 순서를 뒤집어도 기울기가 같다', () => {
    for (const b of [point(0.8, 0.4), point(0.2, 0.7)]) {
      const a = point(0.12, 0.14);
      const forward = annotation('plumb-line', [a, b], 0, 1080, 1920);
      const reverse = annotation('plumb-line', [b, a], 0, 1080, 1920);
      expect(forward?.computedAngleDeg).toBe(reverse?.computedAngleDeg);
    }
  });
});

function twoCycles(fps: number, withOcclusion = false) {
  const tracker = new MotionTracker('knee');
  const samples: Motion[] = [];
  for (let i = 0; i <= fps * 6; i++) {
    const t = i / fps;
    const angle = 150 - 35 * (1 - Math.cos((t * 2 * Math.PI) / 3));
    const points = landmarks(angle, angle);
    if (withOcclusion && t >= 1 && t <= 2.6) points[25] = point(0.35, 0.5, 0.06);
    samples.push(tracker.push({ ...frame(t, angle), people: [points] }));
  }
  return samples;
}

describe('관절 중심의 짧은 이동 궤적', () => {
  it('가려진 관절이 다시 보이면 이전 시점까지 선을 잇지 않는다', () => {
    const frames = twoCycles(10, true);
    expect(recentTrail(frames[15], 'left')).toHaveLength(0);
    expect(recentTrail(frames[15], 'right').length).toBeGreaterThan(5);
    expect(recentTrail(frames[27], 'left')).toHaveLength(0);
    expect(recentTrail(frames[28], 'left')).toHaveLength(1);
    expect(recentTrail(frames[29], 'left')).toHaveLength(2);
    const latest = recentTrail(frames[60], 'right');
    expect(latest.length).toBeLessThanOrEqual(17);
    expect(latest.at(-1)?.alpha).toBe(1);
    expect(latest[0].alpha).toBeLessThan(0.1);
  });
  it('궤적만 지운 뒤 양쪽의 각도 기록과 왕복, 직전 참조는 유지한다', () => {
    const tracker = new MotionTracker('knee');
    expect(tracker.clearTrails()).toBeNull();
    for (let i = 0; i < 30; i++) {
      const angle = 150 - 35 * (1 - Math.cos((i * 2 * Math.PI) / 30));
      tracker.push(frame(i / 10, angle, angle));
    }
    const previous = tracker.push(frame(3, 150, 150));
    expect(previous.left.count).toBe(1);
    const cleared = tracker.clearTrails();
    expect(cleared).toBeTruthy();
    if (!cleared) return;
    expect(cleared.left).toEqual(previous.left);
    expect(cleared.right).toEqual(previous.right);
    expect(cleared.markers).toEqual(previous.markers);
    expect(cleared.history.map((s) => [s.t, s.left, s.right])).toEqual(
      previous.history.map((s) => [s.t, s.left, s.right]),
    );
    expect(recentTrail(previous, 'left').length).toBeGreaterThan(1);
    expect(recentTrail(cleared, 'left')).toEqual([]);
    expect(recentTrail(cleared, 'right')).toEqual([]);
    expect(recentTrail(tracker.push(frame(3.1, 150)), 'right')).toHaveLength(1);
    expect(recentTrail(tracker.push(frame(3.2, 150)), 'right')).toHaveLength(2);
  });
});

describe('관절 왕복 추적', () => {
  it.each([8, 15, 24, 60])(
    '초당 %d회 관찰한 두 번의 왕복에서 각도와 방향 전환 시간을 찾는다',
    (fps) => {
      const all = twoCycles(fps);
      const latest = all.at(-1)!;
      expect(latest.left.count).toBe(2);
      expect(latest.right.count).toBe(2);
      expect(latest.markers).toHaveLength(4);
      expect(latest.left.last?.peak).toBeCloseTo(4.55, 0);
      expect(latest.left.last!.range).toBeGreaterThan(48);
      expect(latest.left.min).toBeCloseTo(80, -1);
      expect(latest.left.max).toBeCloseTo(150, 0);
      expect(all[fps].left.speed).toBeGreaterThan(42);
      expect(formatObservation('연습', 'knee', latest)).toContain('왕복');
      expect(formatObservation('연습', 'knee', latest)).not.toMatch(/점수|진단|통과|개선|정상/);
    },
  );

  it('한쪽을 놓치면 해당 각도와 속도를 비우고 반대쪽은 계속 관찰한다', () => {
    const all = twoCycles(15, true);
    expect(all[21].visibility).toBe('right');
    expect(all[21].left.angle).toBeNull();
    expect(all[21].left.speed).toBeNull();
    expect(all.at(-1)?.left.count).toBe(1);
    expect(all.at(-1)?.right.count).toBe(2);
  });

  it('사람이 없거나 여러 명이면 새로 측정하지 않는다', () => {
    const tracker = new MotionTracker('knee');
    const empty = tracker.push({ ...frame(0, 90), people: [] });
    expect(empty.visibility).toBe('none');
    expect(formatObservation('연습', 'knee', empty)).toBe('');
    const group = tracker.push({
      ...frame(1, 90),
      people: [landmarks(90, 90), landmarks(110, 110)],
    });
    expect(group.visibility).toBe('multiple');
    expect(group.points).toHaveLength(0);
    expect(group.left.angle).toBeNull();
    expect(group.right.angle).toBeNull();
  });

  it('화면 정지, 중복 프레임, 미세한 변화에서는 횟수를 만들지 않는다', () => {
    const tracker = new MotionTracker('knee');
    for (let i = 0; i < 200; i++) tracker.push(frame(i / 15, 120 + 3 * Math.cos(i)));
    const current = tracker.push(frame(14, 120));
    expect(current.left.count).toBe(0);
    expect(current.right.count).toBe(0);
    expect(current.right.speed).toBeNull();
    expect(tracker.push(frame(14, 80))).toBe(current);
    expect(tracker.push(frame(0, 60))).toBe(current);
    expect(() => tracker.push(frame(NaN, 60))).toThrow(RangeError);
  });

  it('시점 도약이나 오래 끊긴 관찰을 왕복으로 연결하지 않는다', () => {
    const tracker = new MotionTracker('knee');
    tracker.push(frame(0, 150));
    expect(tracker.push(frame(0.03, 70)).left.angle).toBeNull();
    for (let i = 1; i <= 8; i++) tracker.push(frame(i / 10, 150 - i * 8));
    const resumed = tracker.push(frame(3, 150));
    expect(resumed.left.count).toBe(0);
    expect(resumed.left.speed).toBeNull();
    expect(resumed.history.at(-2)?.left).toBeNull();
  });

  it.each([8, 15, 60])('초당 %d프레임에서도 느린 왕복과 반대 방향 왕복을 한 번씩만 센다', (fps) => {
    const tracker = new MotionTracker('knee');
    let sample = tracker.push(frame(0, 90, 90));
    for (let i = 1; i <= fps * 36; i++) {
      const delta = 20 * (1 - Math.cos(((i / fps) * Math.PI) / 6));
      sample = tracker.push(frame(i / fps, 90 + delta, 90 - delta));
    }
    expect(sample.left.count).toBe(3);
    expect(sample.right.count).toBe(3);
  });

  it('오랜 촬영에서도 좌표 이력과 방향 전환 지점을 제한한다', () => {
    const tracker = new MotionTracker('knee');
    let latest = tracker.push(frame(0, 150));
    for (let i = 1; i <= 2400; i++)
      latest = tracker.push(frame(i / 40, 115 + 35 * Math.cos((i * Math.PI) / 60)));
    expect(latest.left.count).toBe(20);
    expect(latest.markers).toHaveLength(12);
    expect(latest.history.length).toBeLessThanOrEqual(481);
    expect(latest.history[0].t).toBeGreaterThanOrEqual(48);
  });
});

describe('불연속 관측과 회복', () => {
  it('가림 뒤 한 장만 보인 관절은 점검 중으로 두고 연속 두 장에서 회복한다', () => {
    const tracker = new MotionTracker('knee');
    tracker.push(frame(0, 130, 110));
    const lost = tracker.push({ ...frame(0.1, 120), people: [] });
    expect(lost.left.angle).toBeNull();
    expect(formatObservation('연습', 'knee', lost)).toBe('');
    const first = tracker.push(frame(0.2, 100, 90));
    expect(first.visibility).toBe('unstable');
    expect(first.points).toHaveLength(0);
    expect(first.right.angle).toBeNull();
    const next = tracker.push(frame(0.3, 101, 94));
    expect(next.visibility).toBe('both');
    expect(next.right.angle).toBeCloseTo(94);
    expect(next.right.speed).toBeNull();
    expect(next.left.count).toBe(0);
  });

  it('화면에서 관절 위치가 갑자기 바뀌면 그쪽의 궤적만 끊는다', () => {
    const tracker = new MotionTracker('knee');
    tracker.push(frame(0, 150, 110));
    const shifted = landmarks(150, 110);
    for (const i of sideIndices('knee', 'left'))
      shifted[i] = { ...shifted[i], x: shifted[i].x + 0.35 };
    const moved = tracker.push({ ...frame(0.07, 150), people: [shifted] });
    expect(moved.visibility).toBe('right');
    expect(moved.left.angle).toBeNull();
    expect(moved.history.at(-1)?.centers?.left).toBeUndefined();
    expect(moved.right.angle).toBeCloseTo(110);
    expect(formatObservation('연습', 'knee', moved)).not.toContain('왼쪽');
  });

  it('불안정한 연속 급변을 왕복이나 범위로 계산하지 않는다', () => {
    const tracker = new MotionTracker('knee');
    tracker.push(frame(0, 160));
    for (let idx = 1; idx < 10; idx++) {
      const row = tracker.push(frame(idx * 0.04, idx % 2 ? 60 : 162));
      expect(row.left.angle).toBeNull();
      expect(row.left.min).toBeCloseTo(160);
      expect(row.left.count).toBe(0);
    }
  });
});
