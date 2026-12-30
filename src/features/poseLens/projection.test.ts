import { describe, expect, it, vi } from 'vitest';
import { annotation } from './annotations';
import { paintMotion } from './drawMotion';
import { arcRadius } from './jointOverlay';
import { MotionTracker, type Point } from './motion';
import { arrowHead, containedImage, imagePoint, screenAngle } from './projection';

const square = { width: 320, height: 320 };
const wide = { width: 1280, height: 720 };
const tall = { width: 720, height: 1280 };
const trio = [
  { x: 0.25, y: 0.5 },
  { x: 0.5, y: 0.5 },
  { x: 0.5, y: 0.75 },
];

describe('영상 좌표와 여백', () => {
  it('세로, 가로 레터박스를 제외하고 영상 모서리를 원점으로 둔다', () => {
    expect(containedImage(square, wide)).toEqual({ x: 0, y: 70, width: 320, height: 180 });
    expect(containedImage(square, tall)).toEqual({ x: 70, y: 0, width: 180, height: 320 });
    expect(imagePoint({ x: 24, y: 69 }, square, wide)).toBeNull();
    expect(imagePoint({ x: 24, y: 251 }, square, wide)).toBeNull();
    expect(imagePoint({ x: 69, y: 25 }, square, tall)).toBeNull();
    expect(imagePoint({ x: 251, y: 25 }, square, tall)).toBeNull();
    expect(imagePoint({ x: 70, y: 0 }, square, tall)).toEqual({ x: 0, y: 0 });
    expect(imagePoint({ x: 250, y: 320 }, square, tall)).toEqual({ x: 1, y: 1 });
    expect(imagePoint({ x: 70, y: 0 }, { width: 0, height: 0 }, tall)).toBeNull();
  });

  it('반전한 화면의 좌우는 한 번만 뒤집는다', () => {
    expect(imagePoint({ x: 80, y: 115 }, square, wide, true)).toEqual({ x: 0.75, y: 0.25 });
    expect(imagePoint({ x: 80, y: 115 }, square, wide, false)).toEqual({ x: 0.25, y: 0.25 });
    expect(imagePoint({ x: 115, y: 80 }, square, tall, true)).toEqual({ x: 0.75, y: 0.25 });
  });

  it.each([wide, tall, square])(
    '영상 비율 $width×$height에서 원본과 축소한 화면의 각도가 일치한다',
    (source) => {
      const points = [
        { x: 0.4, y: 0.3 },
        { x: 0.5, y: 0.5 },
        { x: 0.65, y: 0.4 },
      ];
      const shape = screenAngle(points, source);
      const resized = screenAngle(points, containedImage(square, source));
      expect(shape?.degrees).toBeCloseTo(resized?.degrees ?? -1, 8);
      expect(shape?.degrees).toBeCloseTo(
        annotation('angle-arc', points, 0, source.width, source.height)?.computedAngleDeg ?? -1,
        1,
      );
    },
  );
});

describe('관절에서 양쪽으로 뻗은 선과 작은 원호', () => {
  it('두 끝점 순서가 반대면 방향만 바꾸고 90도를 유지한다', () => {
    const forward = screenAngle(trio, wide);
    const reverse = screenAngle([...trio].reverse(), wide);
    expect(forward?.degrees).toBeCloseTo(90);
    expect(reverse?.degrees).toBeCloseTo(90);
    expect(forward?.sweep).toBeCloseTo(-Math.PI / 2);
    expect(reverse?.sweep).toBeCloseTo(Math.PI / 2);
  });

  it('±180도 경계를 건너는 벡터와 좌우 반전 모두 작은 각을 택한다', () => {
    const points = [
      { x: 0.1, y: 0.51 },
      { x: 0.5, y: 0.5 },
      { x: 0.1, y: 0.49 },
    ];
    const shape = screenAngle(points, square);
    const mirrored = screenAngle(
      points.map((p) => ({ ...p, x: 1 - p.x })),
      square,
    );
    expect(shape?.degrees).toBeCloseTo(2.86419, 3);
    expect(mirrored?.degrees).toBeCloseTo(2.86419, 3);
    expect(Math.sign(shape?.sweep ?? 0)).toBe(-Math.sign(mirrored?.sweep ?? 0));
    expect(screenAngle([], wide)).toBeNull();
    expect(screenAngle(trio, { width: 0, height: 20 })).toBeNull();
    expect(screenAngle([trio[0], trio[0], trio[2]], wide)).toBeNull();
    expect(screenAngle([{ x: Infinity, y: 0 }, trio[0], trio[2]], wide)).toBeNull();
  });
  it('화살촉은 중심에서 벗어나는 방향을 가리키고 원호는 짧은 선 안에 들어간다', () => {
    const shape = screenAngle(
      [
        { x: 0.1, y: 0.6 },
        { x: 0.5, y: 0.5 },
        { x: 0.54, y: 0.46 },
      ],
      square,
    );
    expect(shape).toBeTruthy();
    if (!shape) return;
    const { center, from, to } = shape;
    expect(arcRadius(shape, 1)).toBeLessThan(Math.min(from.length, to.length));
    for (const ray of [from, to]) {
      const [a, tip, b] = arrowHead(center, ray, 7);
      const along = (p: typeof tip) =>
        Math.cos(ray.angle) * (p.x - center.x) + Math.sin(ray.angle) * (p.y - center.y);
      expect(along(tip)).toBeGreaterThan(along(a));
      expect(along(tip)).toBeGreaterThan(along(b));
      expect(along(tip)).toBeLessThan(ray.length);
    }
  });
});

function paint(mirrored: boolean, occluded: boolean, showAngles = true) {
  const context = {
    clearRect: vi.fn(),
    clip: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    scale: vi.fn(),
    translate: vi.fn(),
    rect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    measureText: vi.fn().mockReturnValue({ width: 58 }),
    fillText: vi.fn(),
    setLineDash: vi.fn(),
  };
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 640;
  Object.defineProperty(canvas, 'getContext', { value: () => context });
  const pose: Point[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  for (const [index, p] of trio.entries()) pose[23 + index * 2] = { ...p, visibility: 1 };
  if (occluded) pose[25] = { ...pose[25], visibility: 0.5 };
  const motion = new MotionTracker('knee').push({ t: 0, ...wide, people: [pose] });
  paintMotion(canvas, {
    motion,
    mirrored,
    viewport: square,
    source: wide,
    joint: 'knee',
    reference: null,
    privacy: 'skeleton-only',
    showTrace: true,
    showAngles,
    showGuide: false,
    partial: [],
    annotations: [],
  });
  return context;
}

describe('화면 렌더링', () => {
  it('두 배 해상도에서 레터박스까지 클리핑하고 셀카 글자만 반전 보정한다', () => {
    const mirrored = paint(true, false);
    expect(mirrored.scale).toHaveBeenCalledWith(2, 2);
    expect(mirrored.translate).toHaveBeenCalledWith(0, 70);
    expect(mirrored.rect).toHaveBeenCalledWith(0, 0, 320, 180);
    expect(mirrored.clip).toHaveBeenCalledTimes(1);
    expect(mirrored.scale).toHaveBeenCalledWith(-1, 1);
    expect(mirrored.fillText).toHaveBeenCalledWith('왼쪽 90°', 0, 1);
    expect(mirrored.arc.mock.calls.some((args) => args.length === 6 && args[5] === true)).toBe(
      true,
    );
    expect(mirrored.save.mock.calls.length).toBe(mirrored.restore.mock.calls.length);
    const original = paint(false, false);
    expect(original.scale).not.toHaveBeenCalledWith(-1, 1);
  });
  it.each([
    [true, true],
    [false, false],
  ])('가림 또는 각도 숨김 시 원호와 숫자를 숨긴다', (occluded, showAngles) => {
    const context = paint(false, occluded, showAngles);
    expect(context.arc.mock.calls.some((args) => args.length === 6)).toBe(false);
    expect(context.fillText).not.toHaveBeenCalled();
  });
});
