import type { Universal3DPoseRig, Vec3 } from '../data/universal3dExerciseRigs';

type GripRig = Pick<
  Universal3DPoseRig,
  | 'ropeToHands'
  | 'ropeToHand'
  | 'ropeToFeet'
  | 'ropeToFoot'
  | 'ropeHandAnchor'
  | 'ropeFootAnchor'
  | 'lHand'
  | 'rHand'
  | 'lFoot'
  | 'rFoot'
>;

// A unilateral pull uses the closest pulley. The unused loop stays on
// the carriage. Side labels follow the instructor, not the camera.
export function reformerRopes(rig: GripRig, carriageX: number) {
  const feet = !!(rig.ropeToFeet || rig.ropeToFoot);
  const left = feet ? rig.lFoot : rig.lHand;
  const right = feet ? rig.rFoot : rig.rHand;
  const single = feet ? rig.ropeToFoot : rig.ropeToHand;
  const anchor = feet ? rig.ropeFootAnchor : rig.ropeHandAnchor;
  const one = single ? (anchor ?? (single === 'left' ? left : right)) : null;
  const pair = left[1] <= right[1] ? [left, right] : [right, left];
  return ([-1, 1] as const).map((sy, index) => {
    const active = one
      ? (one[1] < 0 ? -1 : 1) === sy
        ? one
        : null
      : rig.ropeToHands || rig.ropeToFeet
        ? pair[index]!
        : null;
    const pulley: Vec3 = [-1.095, 0.275 * sy, 0.64];
    const end: Vec3 = active ?? [carriageX - 0.238, 0.179 * sy, 0.448];
    return { pulley, end, inHand: !!active && !feet, onFoot: !!active && feet };
  });
}

// The end of a single long strap encircles the arch. Stop the visible lead
// at the closest point on the ring. Rig travel still uses the arch centre.
export function archLoop(center: Vec3, pulley: Vec3, forward: Vec3) {
  const size = Math.hypot(...forward);
  if (size < 1e-6) return;
  const normal: Vec3 = [forward[0] / size, forward[1] / size, forward[2] / size];
  const nearest = (a: Vec3): Vec3 => {
    const dot = normal[0] * a[0] + normal[1] * a[1] + normal[2] * a[2];
    return [a[0] - normal[0] * dot, a[1] - normal[1] * dot, a[2] - normal[2] * dot];
  };
  let radial = nearest([pulley[0] - center[0], pulley[1] - center[1], pulley[2] - center[2]]);
  if (Math.hypot(...radial) < 1e-6)
    radial = nearest(Math.abs(normal[2]) < 0.99 ? [0, 0, 1] : [0, 1, 0]);
  const radius = 0.0436;
  const k = radius / Math.hypot(...radial);
  const eye: Vec3 = [
    center[0] + k * radial[0],
    center[1] + k * radial[1],
    center[2] + k * radial[2],
  ];
  return { radius, normal, eye };
}

/** The attachment uses a single loop, held with one hand or two stacked hands. */
export function verticalHandle(
  rig: Pick<Universal3DPoseRig, 'ropeToHand' | 'ropeHandAnchor' | 'lGrip' | 'rGrip'>,
  pulley: Vec3,
) {
  const center = rig.ropeHandAnchor;
  if (!center || !rig.ropeToHand) return;
  const left = rig.lGrip === 'post',
    right = rig.rGrip === 'post';
  if (!(rig.ropeToHand === 'left' ? left : right)) return;
  const shared = left && right;
  const halfLength = shared ? 0.117 : 0.073;
  const top: Vec3 = [center[0], center[1], center[2] + halfLength];
  const bottom: Vec3 = [center[0], center[1], center[2] - halfLength];
  const dx = pulley[0] - center[0],
    dy = pulley[1] - center[1],
    dz = pulley[2] - center[2];
  const scale = shared ? 0 : 0.165 / Math.max(0.165, Math.hypot(dx, dy, dz));
  const eye: Vec3 = [center[0] + dx * scale, center[1] + dy * scale, center[2] + dz * scale];
  return { eye, top, bottom, shared, radius: 0.019 };
}
