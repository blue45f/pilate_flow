import { arrowHead, screenAngle, type ScreenAngle, type Point2D, type Size } from './projection';
import { type Side, type Motion, type Joint, sideIndices, sideLabels } from './motion';

export const jointInk = { left: '#9af5d8', right: '#ffba85' };
const outline = '#0d302b';
const manualInk = '#ffe9a7';

export type LabelBox = Size & Point2D;
interface OverlayStyle {
  side?: Side;
  inspect?: boolean;
  mirrored: boolean;
  bounds: Size;
  labels: LabelBox[];
  angle: number | null;
  avoid: readonly Point2D[];
}

// Crop only the detected coordinates, never the camera image. A single scale
// and the source aspect ratio preserve the angles, lengths and orientation.
export function guideShape(sample: Motion, joint: Joint, side: Side, mirrored: boolean) {
  if (sample[side].angle === null) return null;
  const projected = sideIndices(joint, side).map((index) => sample.points[index]);
  if (projected.some((p) => !p)) return null;
  const points = projected.map(({ x, y }) => ({
    x: (mirrored ? 1 - x : x) * sample.aspectRatio,
    y,
  }));
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const left = Math.min(...xs),
    top = Math.min(...ys);
  const width = Math.max(...xs) - left,
    height = Math.max(...ys) - top;
  const scale = Math.min(108 / width, 68 / height);
  if (!Number.isFinite(scale)) return null;
  return screenAngle(
    points.map((p) => ({
      x: 68 + (p.x - left - width / 2) * scale,
      y: 46 + (p.y - top - height / 2) * scale,
    })),
    { width: 1, height: 1 },
  );
}

export function arcRadius(shape: ScreenAngle, scale: number) {
  return Math.min(28 * scale, Math.min(shape.from.length, shape.to.length) * 0.45);
}

// Try the outward side first. Keep labels out of the letterbox and other
// labels. On a crowded frame, the readout remains available below the video.
function labelPosition(shape: ScreenAngle, style: OverlayStyle, size: Size, radius: number) {
  const { bounds, labels, avoid } = style;
  const { x, y } = shape.center;
  const sign = x < bounds.width / 2 ? -1 : 1;
  const gap = radius + 8;
  const ox = sign * (size.width / 2 + gap);
  const oy = size.height / 2 + gap;
  const options = [
    [ox, 0],
    [0, -oy],
    [0, oy],
    [-ox, 0],
    [ox, -oy],
    [ox, oy],
    [-ox, -oy],
    [-ox, oy],
  ];
  for (const [dx, dy] of options) {
    const box = { x: x + dx - size.width / 2, y: y + dy - size.height / 2, ...size };
    const endX = box.x + size.width,
      endY = box.y + size.height;
    if (box.x < 3 || box.y < 3 || endX > bounds.width - 3 || endY > bounds.height - 3) continue;
    if (
      labels.some(
        (other) =>
          other.x < endX + 4 &&
          other.x + other.width > box.x - 4 &&
          other.y < endY + 4 &&
          other.y + other.height > box.y - 4,
      )
    )
      continue;
    const covers = (p: Point2D) =>
      p.x > box.x - 5 && p.x < endX + 5 && p.y > box.y - 5 && p.y < endY + 5;
    if (avoid.some(covers)) continue;
    const coversRay = [shape.from, shape.to].some((ray) => {
      for (let d = 0; d < ray.length; d += 8) {
        if (covers({ x: x + d * Math.cos(ray.angle), y: y + d * Math.sin(ray.angle) })) return true;
      }
      return covers(ray.end);
    });
    if (coversRay) continue;
    return box;
  }
  return null;
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  shape: ScreenAngle,
  style: OverlayStyle,
  ink: string,
  radius: number,
) {
  const { side, bounds, mirrored, angle } = style;
  if (angle === null || (side && (bounds.width < 254 || bounds.height < 145))) return;
  const text =
    (side ? sideLabels[side] + ' ' + Math.round(angle) : Math.round(angle * 10) / 10) + '°';
  ctx.font = '650 12px Pretendard, sans-serif';
  const size = { width: Math.ceil(ctx.measureText(text).width) + 14, height: 23 };
  const box = labelPosition(shape, style, size, radius);
  if (!box) return;
  style.labels.push(box);
  const x = box.x + size.width / 2,
    y = box.y + size.height / 2;
  const bearing = Math.atan2(y - shape.center.y, x - shape.center.x);
  const offset = bearing - shape.from.angle;
  const turn = Math.atan2(Math.sin(offset), Math.cos(offset));
  const onArc = turn * shape.sweep >= 0 && Math.abs(turn) <= Math.abs(shape.sweep);
  const start = onArc ? radius : Math.min(radius, 6);
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(
    shape.center.x + Math.cos(bearing) * start,
    shape.center.y + Math.sin(bearing) * start,
  );
  ctx.lineTo(x, y);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.translate(x, y);
  // The camera mirrors its video and canvas together. Only text is unmirrored.
  if (mirrored) ctx.scale(-1, 1);
  ctx.fillStyle = '#0d2926f0';
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function')
    ctx.roundRect(-size.width / 2, -size.height / 2, size.width, size.height, 6);
  else ctx.rect(-size.width / 2, -size.height / 2, size.width, size.height);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.fillText(text, 0, 1);
}

export function drawJointAngle(
  ctx: CanvasRenderingContext2D,
  shape: ScreenAngle,
  style: OverlayStyle,
) {
  const { center, from, to, sweep } = shape;
  const { side, bounds } = style;
  const ink = side ? jointInk[side] : manualInk;
  const scale = Math.min(1.15, Math.max(0.55, Math.min(bounds.width, bounds.height) / 410));
  const radius = arcRadius(shape, scale);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(center.x, center.y);
  ctx.arc(center.x, center.y, radius, from.angle, from.angle + sweep, sweep < 0);
  ctx.closePath();
  ctx.fillStyle = ink + '54';
  ctx.fill();
  // The ray heads show the two measured directions, never a target pose.
  for (const ray of [from, to]) {
    ctx.beginPath();
    ctx.moveTo(center.x, center.y);
    ctx.lineTo(ray.end.x, ray.end.y);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.6 * scale;
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.55 * scale;
    if (side === 'right') ctx.setLineDash([5 * scale, 3.5 * scale]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (ray.length < 12 || shape.degrees < 11) continue;
    const [a, tip, b] = arrowHead(center, ray, 7.5 * scale);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5 * scale;
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.7 * scale;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, from.angle, from.angle + sweep, sweep < 0);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 4.5 * scale;
  ctx.stroke();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5 * scale;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(center.x, center.y, Math.min(5.4 * scale, radius * 0.48), 0, 2 * Math.PI);
  ctx.fillStyle = ink;
  ctx.fill();
  ctx.lineWidth = 2.5 * scale;
  ctx.strokeStyle = outline;
  ctx.stroke();
  if (style.inspect && side) {
    // Match the outline square / center dot / diamond on the expanded readout.
    const half = Math.min(6 * scale, radius * 0.55);
    ctx.beginPath();
    ctx.rect(from.end.x - half, from.end.y - half, half * 2, half * 2);
    const { x, y } = to.end;
    ctx.moveTo(x - half, y);
    ctx.lineTo(x, y - half);
    ctx.lineTo(x + half, y);
    ctx.lineTo(x, y + half);
    ctx.closePath();
    ctx.fillStyle = outline;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5 * scale;
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5 * scale;
    ctx.stroke();
  }
  drawLabel(ctx, shape, style, ink, radius);
  ctx.restore();
}
