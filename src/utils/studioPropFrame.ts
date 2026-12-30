import type { Vec3 } from '../data/universal3dExerciseRigs';
import type { StudioQuadFace } from './studio3dWebgl2Renderer';
import { cross, minus, mix, plus, scale, unit } from '../features/motionEvidenceReview/kinematics/pose';

/** Fit the two pads to the actual line between hands, including oblique views. */
export function alignCircle(
  quads: readonly StudioQuadFace[], a: Vec3, b: Vec3, normal?: Vec3,
): StudioQuadFace[] {
  const center = mix(a, b, 0.5);
  const y = unit(minus(b, a));
  const up: Vec3 = normal && Math.hypot(...normal) > 1e-5 ? normal
    : Math.abs(y[2]) > .98 ? [0, 1, 0] : [0, 0, 1];
  const x = unit(cross(y, up));
  const z = cross(x, y);
  function rotate([u, v, w]: Vec3): Vec3 {
    return [
      u * x[0] + v * y[0] + w * z[0],
      u * x[1] + v * y[1] + w * z[1],
      u * x[2] + v * y[2] + w * z[2],
    ];
  }
  const place = (point: Vec3) => plus(center, rotate(minus(point, center)));
  return quads.map(({ verts: v, vNormals: n, ...face }) => ({
    ...face,
    verts: [place(v[0]), place(v[1]), place(v[2]), place(v[3])],
    vNormals: n && [rotate(n[0]), rotate(n[1]), rotate(n[2]), rotate(n[3])],
  }));
}

/** A ring outside the thighs engages its inner pads. Between the legs it
 * engages the outer pads. Place the rim in the plane across the thigh axes. */
export function legCircle(
  lh: Vec3, rh: Vec3, lk: Vec3, rk: Vec3, outside: boolean,
) {
  const left = mix(lh, lk, .85);
  const right = mix(rh, rk, .85);
  const offset = outside ? .076 : -.072;
  const radius = Math.max(.091, Math.min(.206, Math.hypot(...minus(right, left)) / 2 + offset));
  const across = minus(right, left);
  const along = minus(mix(lk, rk, .5), mix(lh, rh, .5));
  return { left, right, center: mix(left, right, .5), radius, normal: cross(along, across) };
}

export function kneeBall(lh: Vec3, rh: Vec3, lk: Vec3, rk: Vec3) {
  const left = mix(lh, lk, .86);
  const right = mix(rh, rk, .86);
  const halfWidth = Math.hypot(...minus(right, left)) / 2;
  const radiusY = Math.min(.1, Math.max(.044, halfWidth - .048));
  return { center: mix(left, right, .5), radiusY, radius: Math.max(.079, radiusY) };
}

/** A closed, flat loop running around both thighs, a hand-width above the knees. */
export function thighBand(
  lh: Vec3, rh: Vec3, lk: Vec3, rk: Vec3, alpha: number, clay: boolean,
): StudioQuadFace[] {
  const left = mix(lh, lk, 0.76);
  const right = mix(rh, rk, 0.76);
  const span = unit(minus(right, left));
  const along = minus(mix(lk, rk, 0.5), mix(lh, rh, 0.5));
  const normal = unit(cross(along, span));
  const width = scale(unit(cross(span, normal)), 0.022);
  if (Math.hypot(...width) < 0.01) return [];
  const path: Vec3[] = [];
  for (const center of [right, left]) {
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (i / 12 + (center === right ? 0 : 1));
      const offset = plus(scale(span, Math.sin(a)), scale(normal, Math.cos(a)));
      path.push(plus(center, scale(offset, 0.071)));
    }
  }
  return path.map((p, i) => {
    const q = path[(i + 1) % path.length]!;
    return {
      verts: [minus(p, width), minus(q, width), plus(q, width), plus(p, width)],
      baseRgb: clay ? [148, 154, 148] : [180, 120, 94],
      cullBackface: false, materialRole: 'fabric', alpha, spec: 0.15,
    };
  });
}
