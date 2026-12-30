import type { Universal3DPoseRig, Vec3 } from '../data/universal3dExerciseRigs';

/** On the short box a single strap crosses the insteps, anchored at the frame. */
export function shortBoxStrap(
  foot: NonNullable<Universal3DPoseRig['shortBoxStrapFoot']>,
  left: Vec3,
  right: Vec3,
): Vec3[] {
  const first =
    foot === 'both' ? (left[1] < right[1] ? left : right) : foot === 'left' ? left : right;
  const second = foot === 'both' ? (first === left ? right : left) : first;
  const rise = foot === 'both' ? 0.042 : 0.061;
  const path: Vec3[] = [[0.905, -0.225, 0.355]];
  function arc(ankle: Vec3, start: number, end: number) {
    for (let i = start; i <= end; i++) {
      const angle = (Math.PI * i) / 12;
      path.push([
        ankle[0] + 0.024,
        ankle[1] - 0.073 * Math.cos(angle),
        ankle[2] + rise * Math.sin(angle),
      ]);
    }
  }
  arc(first, 0, 6);
  if (second !== first && Math.abs(second[1] - first[1]) > 0.001) arc(second, 6, 6);
  arc(second, 7, 12);
  path.push([0.905, 0.225, 0.355]);
  return path;
}
