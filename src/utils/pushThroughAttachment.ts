import type { Vec3 } from '../data/universal3dExerciseRigs';
import { cadillacPushThroughBarPos } from '../features/motionEvidenceReview/kinematics/pose';

const lower = new Set([
  'ex-bridging-02',
  'crawled-cadillac-monkey',
  'crawled-cadillac-tower-prep',
  'world-cadillac-pushthrough-supine-footwork',
  'world-cadillac-pushthrough-single-leg-tower',
  'world-cadillac-pushthrough-press-up',
  'world-cadillac-cadillac-guillotine',
  'specialty-cadillac-cadillac-tower-prep-hip-decompression',
  'specialty-cadillac-classical-cadillac-pushthrough-monkey-and-tower',
]);
const upper = new Set([
  'ex-kr-cadillac-01',
  'expanded-cadillac-kneeling-side-bend',
  'crawled-cadillac-teaser-pushthrough',
  'crawled-cadillac-prone-scapula-swan',
  'world-cadillac-pushthrough-seated-forward',
  'world-cadillac-pushthrough-cat-stretch',
  'world-cadillac-pushthrough-mermaid',
  'world-cadillac-pushthrough-standing-squat',
  'world-cadillac-pushthrough-parakeet',
  'world-cadillac-pushthrough-swan-dive',
  'world-cadillac-cadillac-reverse-pushthrough',
  'world-cadillac-cadillac-teaser-top-rollup',
  'world-cadillac-fusion-mobility-cadillac-spinal-wave',
]);
const otherEquipment = new Set([
  'original-cadillac-table-bridge--var-loopband',
  'crawled-cadillac-9-essential-flow--var-miniball',
  'world-cadillac-trapeze-breathing--var-single-leg',
]);

export function pushThroughLoad(id: string) {
  if (otherEquipment.has(id)) return;
  const base = id.split('--', 1)[0];
  if (lower.has(base)) return 'lower';
  if (upper.has(base)) return 'upper';
}

export interface PushThroughSpring {
  from: Vec3;
  anchor: Vec3;
  finish: 'spring_red' | 'spring_blue' | 'steel';
}

// The safety strap has a fixed length, independent of the spring.
// Model its two hanging spans around the buckle as the bar rises.
function safety(hingeZ: number, x: number, z: number, y: number): readonly [Vec3, Vec3, Vec3] {
  const dx = 1.05 - x,
    dz = 1.94 - z;
  const distance = Math.hypot(dx, dz);
  const limit = Math.hypot(0.66, 1.94 - hingeZ);
  const sag =
    Math.sqrt(Math.max(0, limit * limit - distance * distance)) / (2 * Math.max(0.001, distance));
  return [
    [1.05, y, 1.94],
    [(1.05 + x) / 2 + dz * sag, y, (1.94 + z) / 2 - dx * sag],
    [x, y, z],
  ];
}

/** An unreviewed connection has no illustrated force direction. */
export function pushThroughConnections(
  id: string,
  deg: number,
  pivot: readonly [number, number] | undefined,
  springs: string | undefined,
) {
  const load = pushThroughLoad(id);
  if (!load || !springs?.trim() || /맨몸|없음|bodyweight/i.test(springs)) return {};
  if (load === 'lower' && (!pivot || /^(상단|top)/i.test(springs))) return {};
  if (load === 'upper' && /^(하단|bottom)/i.test(springs)) return {};
  const [x, z] = cadillacPushThroughBarPos(deg, pivot);
  const bottom = load === 'lower';
  const pair = /^2\s*(?:R|Red)\b/i.test(springs);
  const finish = /또는 1|~|기구별|강사/.test(springs)
    ? 'steel'
    : /Red|\d\s*R\b/i.test(springs)
      ? 'spring_red'
      : /Blue|\d\s*B\b/i.test(springs)
        ? 'spring_blue'
        : 'steel';
  const lanes = pair ? [-0.216, 0.216] : [bottom ? 0 : 0.12];
  const pushthroughSprings = lanes.map((y): PushThroughSpring => ({
    from: [x, y, z + (bottom ? -0.018 : 0.018)],
    anchor: [1.05, y, bottom ? 0.69 : 1.94],
    finish,
  }));
  const pushthroughSafety =
    bottom && pivot
      ? safety(pivot[1], x, z, id.startsWith('crawled-cadillac-monkey') ? -0.156 : -0.257)
      : undefined;
  return { pushthroughLoad: load, pushthroughSprings, pushthroughSafety } as const;
}
