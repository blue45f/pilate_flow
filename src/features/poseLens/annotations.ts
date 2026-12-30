import { useState, type PointerEvent } from 'react';
import {
  computeLineTiltDeg,
  computeThreePointAngleDeg,
  type TelestrationPoint as Point,
  type TelestrationShape as Shape,
  type TelestrationToolKind as Tool,
} from '../../utils/telePilatesAndCoPilotEngine';
import { type Joint, type Motion, sideIndices } from './motion';
import { imagePoint, type Size } from './projection';

export function annotation(
  kind: Tool,
  points: readonly Point[],
  time: number,
  width: number,
  height: number,
): Shape | null {
  const [a, b, c] = points.map(({ x, y }) => ({ x: x * width, y: y * height }));
  if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) < 2) return null;
  let angle: number | undefined;
  let label = '관찰 지점';
  if (kind === 'angle-arc') {
    if (!c || Math.hypot(b.x - c.x, b.y - c.y) < 2) return null;
    angle = computeThreePointAngleDeg(a, b, c);
    label = angle + '°';
  } else if (kind === 'plumb-line') {
    const horizontal = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
    const forward = horizontal ? a.x <= b.x : a.y >= b.y;
    angle = forward ? computeLineTiltDeg(a, b) : computeLineTiltDeg(b, a);
    label = (horizontal ? '수평선 기준 ' : '수직선 기준 ') + angle + '°';
  }
  return {
    id: kind + '-' + time + '-' + points.map((p) => p.x + ',' + p.y).join('/'),
    kind,
    timestampSec: time,
    points,
    labelKo: label,
    computedAngleDeg: angle,
  };
}

export function useAnnotations() {
  const [tool, setTool] = useState<Tool>('plumb-line');
  const [partial, setPartial] = useState<Point[]>([]);
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [notice, setNotice] = useState('');

  function choose(next: Tool) {
    setTool(next);
    setPartial([]);
    setNotice('');
  }

  function clear() {
    setShapes([]);
    choose(tool);
  }

  function add(shape: Shape | null) {
    setPartial([]);
    if (!shape) {
      setNotice('점을 조금 더 떨어뜨려 찍어 주세요.');
      return;
    }
    setShapes((previous) => [...previous.filter((p) => p.id !== shape.id), shape]);
    setNotice(shape.timestampSec.toFixed(1) + '초 · ' + shape.labelKo);
  }

  function place(
    event: PointerEvent<HTMLCanvasElement>,
    time: number,
    source?: Size,
    mirrored = false,
  ) {
    const canvas = event.currentTarget;
    const box = canvas.getBoundingClientRect();
    const point = imagePoint(
      { x: event.clientX - box.left, y: event.clientY - box.top },
      box,
      source ?? box,
      mirrored,
    );
    if (!point) return;
    const points = [...partial, point];
    if (tool === 'focus-circle') {
      points.push({ ...point, x: point.x + (point.x > 0.9 ? -0.07 : 0.07) });
    } else if (points.length < (tool === 'angle-arc' ? 3 : 2)) {
      setPartial(points);
      setNotice(
        tool === 'angle-arc' && points.length === 1
          ? '관절의 중심을 찍으세요.'
          : '끝점을 찍으세요.',
      );
      return;
    }
    const { width, height } = source ?? canvas;
    add(annotation(tool, points, time, width, height));
  }

  function stamp(
    time: number,
    current?: { motion: Motion; joint: Joint; width: number; height: number },
  ) {
    if (!current) {
      add(
        annotation(
          'plumb-line',
          [
            { x: 0.33, y: 0.33 },
            { x: 0.67, y: 0.33 },
          ],
          time,
          480,
          300,
        ),
      );
      return;
    }
    const { motion, joint, width, height } = current;
    const side = motion.left.angle !== null ? 'left' : 'right';
    if (motion[side].angle === null) return;
    const points = sideIndices(joint, side).map((i) => motion.points[i]);
    add(annotation('angle-arc', points, time, width, height));
  }

  const notes = shapes.map((s) => s.timestampSec.toFixed(1) + '초 · ' + s.labelKo).join('\n');
  async function copy() {
    if (!notes) return;
    try {
      await navigator.clipboard.writeText(notes);
      setNotice('표시한 시간과 각도를 복사했습니다.');
    } catch {
      setNotice('복사 권한을 확인하세요.');
    }
  }

  return { tool, partial, shapes, notice, notes, choose, clear, add, place, stamp, copy };
}
