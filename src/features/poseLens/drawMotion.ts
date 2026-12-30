import {
  drawTelestrationShapesOnCanvas,
  type TelestrationPoint,
  type TelestrationShape,
  type WebcamPrivacyFilterMode,
} from '../../utils/telePilatesAndCoPilotEngine';
import {
  type Joint,
  type Motion,
  type Skeleton,
  sideIndices,
  sides,
  visible,
  recentTrail,
} from './motion';
import { containedImage, screenAngle, type Size } from './projection';
import { drawJointAngle, jointInk, type LabelBox } from './jointOverlay';

const links = [
  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],
  [11, 13],
  [13, 15],
  [15, 19],
  [15, 17],
  [17, 19],
  [15, 21],
  [12, 14],
  [14, 16],
  [16, 20],
  [16, 18],
  [18, 20],
  [16, 22],
  [23, 25],
  [25, 27],
  [27, 29],
  [29, 31],
  [31, 27],
  [24, 26],
  [26, 28],
  [28, 30],
  [30, 32],
  [32, 28],
];
const outline = '#122d29';
type Position = TelestrationPoint;

interface PaintOptions {
  readonly source: Size;
  readonly viewport: Size;
  readonly mirrored: boolean;
  readonly motion: Motion | null;
  readonly reference: Motion | null;
  readonly joint: Joint;
  readonly privacy: WebcamPrivacyFilterMode;
  readonly showTrace: boolean;
  readonly showAngles: boolean;
  readonly inspect?: boolean;
  readonly showGuide: boolean;
  readonly annotations: readonly TelestrationShape[];
  readonly partial: readonly Position[];
}

export function paintMotion(
  canvas: HTMLCanvasElement,
  {
    motion,
    reference,
    source,
    viewport,
    mirrored,
    joint,
    privacy,
    showTrace,
    showAngles,
    inspect,
    showGuide,
    annotations,
    partial,
  }: PaintOptions,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const image = containedImage(viewport, source);
  const { width, height } = image;
  const scale = Math.min(1.1, Math.max(0.35, Math.min(width, height) / 435));
  const px = (p: Position) => p.x * width;
  const py = (p: Position) => p.y * height;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(canvas.width / viewport.width, canvas.height / viewport.height);
  ctx.translate(image.x, image.y);
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.clip();
  const labels: LabelBox[] = [];
  const avoid = motion?.points.filter(visible).map((p) => ({ x: px(p), y: py(p) })) ?? [];
  const overlay = { bounds: image, labels, avoid, mirrored };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  function line(a: Position, b: Position, color: string, size: number) {
    if (!ctx) return;
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = size * scale;
    ctx.moveTo(px(a), py(a));
    ctx.lineTo(px(b), py(b));
    ctx.stroke();
  }

  function dot(p: Position, radius: number, color: string) {
    if (!ctx) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px(p), py(p), radius * scale, 0, 2 * Math.PI);
    ctx.fill();
  }

  function skeleton(points: Skeleton, color: string, size: number) {
    for (const [a, b] of links) {
      if (visible(points[a]) && visible(points[b])) line(points[a], points[b], color, size);
    }
  }

  if (showGuide) {
    ctx.strokeStyle = '#fff9';
    ctx.lineWidth = 1.5 * scale;
    ctx.setLineDash([8 * scale, 10 * scale]);
    ctx.strokeRect(width * 0.045, height * 0.045, width * 0.91, height * 0.91);
    ctx.setLineDash([]);
  }
  if (
    reference &&
    motion &&
    sides.some((side) => motion.comparable[side] && reference.comparable[side])
  ) {
    ctx.setLineDash([7 * scale, 8 * scale]);
    skeleton(reference.points, '#ffe3aa', 3.5);
    ctx.setLineDash([]);
  }
  if (motion) {
    const { points } = motion;
    if (privacy === 'silhouette') {
      // A geometric silhouette with no source pixels or background segmentation.
      const a = points[11],
        b = points[12],
        c = points[24],
        d = points[23];
      if ([a, b, c, d].every(visible)) {
        ctx.beginPath();
        ctx.moveTo(px(a), py(a));
        for (const p of [b, c, d]) ctx.lineTo(px(p), py(p));
        ctx.fillStyle = '#638779';
        ctx.fill();
      }
      skeleton(points, '#638779', 20);
      if (visible(points[0])) dot(points[0], 23, '#638779');
    }
    skeleton(points, '#102c2ac9', 5);
    skeleton(points, '#fff9e9', 2);
    for (let i = 11; i <= 28; i++) {
      const point = points[i];
      if (!visible(point)) continue;
      dot(point, 4, outline);
      dot(point, 2.2, '#fff9e9');
    }
    for (const side of sides) {
      const angle = motion[side].angle;
      if (angle === null) continue;
      const color = jointInk[side];
      if (showTrace) {
        const trail = recentTrail(motion, side);
        for (const [ink, weight] of [
          [outline, 6.5],
          [color, 3.8],
        ] as const) {
          for (let i = 1; i < trail.length; i++) {
            const previous = trail[i - 1].point;
            const { point, alpha } = trail[i];
            ctx.globalAlpha = alpha;
            line(previous, point, ink, weight);
          }
        }
        ctx.globalAlpha = 1;
      }
      const trio = sideIndices(joint, side).map((i) => points[i]);
      if (!trio.every(visible)) continue;
      const geometry = screenAngle(trio, image);
      if (showAngles && geometry) {
        drawJointAngle(ctx, geometry, {
          ...overlay,
          side,
          angle: !annotations.length && !partial.length ? angle : null,
          inspect,
        });
      } else {
        dot(trio[1], 8, outline);
        dot(trio[1], 5.2, color);
      }
    }
  }
  // Manual and tracked angles must use the same minor arc in both tap orders.
  drawTelestrationShapesOnCanvas(
    ctx,
    width,
    height,
    annotations.filter((shape) => shape.kind !== 'angle-arc'),
  );
  for (const shape of annotations) {
    if (shape.kind !== 'angle-arc') continue;
    const geometry = screenAngle(shape.points, image);
    if (geometry) drawJointAngle(ctx, geometry, { ...overlay, angle: geometry.degrees });
  }
  for (const point of partial) {
    dot(point, 6, outline);
    dot(point, 4, '#fee3a1');
  }
  ctx.restore();
}
