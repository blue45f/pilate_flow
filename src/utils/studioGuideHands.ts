import type { Universal3DPoseRig, Vec3 } from '../data/universal3dExerciseRigs';
import { cadillacPushThroughBarPos, cross, minus, mix, plus, scale, unit } from '../features/motionEvidenceReview/kinematics/pose';
import type { SkinnedHumanoidAsset } from './skinnedHumanoidRetargeter';

export interface Grip {
  readonly strength: number;
  readonly center: Vec3;
  /** Axis from little finger towards thumb. A movable strap turns with the wrist. */
  readonly axis?: Vec3;
}

type ContactPose = Pick<Universal3DPoseRig,
  'lHand' | 'rHand' | 'lGrip' | 'rGrip' | 'ropeToHand' | 'ropeToHands' | 'withDumbbells' | 'toningBallCenters' |
  'armSpringsFrom' | 'pushthroughDeg' | 'pushthroughPivot' | 'rolldownBar' | 'withChairHandles'>;

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function smooth(a: number, b: number, x: number) {
  const p = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return p * p * (3 - 2 * p);
}

export function handGrip(p: ContactPose, side: 'left' | 'right', bodyRight: Vec3): Grip | undefined {
  const left = side === 'left';
  const center = left ? p.lHand : p.rHand;
  if (p.toningBallCenters) return;
  const grip = left ? p.lGrip : p.rGrip;
  const sign = left ? -1 : 1;
  if (grip === 'post') return { center, strength: 1, axis: [0, 0, 1] };
  if (grip === 'handle' || (p.withChairHandles && Math.abs(center[2] - 1.27) < 0.033 &&
    Math.abs(Math.abs(center[1]) - 0.286) < 0.02 && Math.abs(center[0] + 0.04) < 0.08))
    return { center, strength: 1, axis: [1, 0, 0] };
  if (grip === 'bar')
    return { center, strength: 1, axis: [0, (bodyRight[1] < -0.5 ? sign : -sign), 0] };
  if (p.ropeToHands || p.ropeToHand === side || p.armSpringsFrom || p.withDumbbells ||
      grip === 'strap' || grip === 'ankle')
    return { center, strength: 1 };

  const rod = p.rolldownBar ?? (p.pushthroughDeg === undefined ? null : cadillacPushThroughBarPos(p.pushthroughDeg, p.pushthroughPivot));
  if (!rod) return;
  const d = Math.hypot(center[0] - rod[0], center[2] - rod[1], Math.max(0, Math.abs(center[1]) - 0.28));
  if (d >= 0.126) return;
  const strength = 1 - smooth(0.008, 0.126, d);
  return {
    strength,
    center: mix(center, [rod[0], center[1], rod[1]], strength),
    axis: [0, bodyRight[1] < -0.5 ? sign : -sign, 0],
  };
}

// Metres from the wrist pivot to the handle centre in each hand's bind frame.
// Keep the same values in the curl and the wrist placement solver.
const palmDepth = 0.037;
const knuckle = 0.066;

export function gripFrame(
  grip: Grip, head: Vec3, free: Vec3, thumb: Vec3, sign: number,
) {
  const axis = grip.axis ?? thumb;
  const across = minus(free, scale(axis, dot(axis, free)));
  const direction = Math.hypot(...across) > 0.001 ? unit(across) : unit(cross(axis, thumb));
  const dir = unit(mix(free, direction, grip.strength));
  // Turn at a steady angular rate during release, even when the thumb
  // starts on the far side of the rail. A linear blend can snap at 90°.
  const around = unit(cross(dir, thumb));
  const initial = cross(around, dir);
  const turn = Math.atan2(dot(axis, around), dot(axis, initial)) * grip.strength;
  const hint = plus(scale(initial, Math.cos(turn)), scale(around, Math.sin(turn)));
  const normal = scale(cross(dir, hint), sign);
  const offset = plus(scale(dir, knuckle), scale(normal, palmDepth));
  return { head: mix(head, minus(grip.center, offset), grip.strength), dir, hint };
}

export interface FingerMorph {
  readonly vertices: Uint32Array;
  readonly positions: Float32Array;
  readonly normals: Float32Array;
}

const read = (values: Float32Array, at: number): Vec3 =>
  [values[3 * at]!, values[3 * at + 1]!, values[3 * at + 2]!];

// The instructor asset has one weighted hand bone per side. Author two sparse
// bind-space morphs so all three rendering backends use exactly the same grip.
// Studio right corresponds to the GLB's positive-X Hand_L.
function buildMorph(asset: SkinnedHumanoidAsset, sign: number): FingerMorph {
  const vertices: number[] = [], positions: number[] = [], normals: number[] = [];
  const joint = asset.jointIndexByName.get(sign > 0 ? 'Hand_L' : 'Hand_R');
  if (asset.hasGuideBindPose && joint !== undefined) {
    const origin = read(asset.bindHeadPos, joint);
    const forward = read(asset.bindDir, joint);
    const lateral = unit(cross(forward, [0, 0, 1]));
    const thumb = cross(lateral, forward);
    const inward = scale(lateral, sign);
    const expand = (x: number, y: number, z: number) =>
      plus(plus(scale(inward, x), scale(forward, y)), scale(thumb, z));
    for (let k = 0; k < asset.joints.length; k++) {
      if (asset.joints[k] !== joint || asset.weights[k]! < 0.62) continue;
      const i = Math.floor(k / 4);
      const xyz = minus(read(asset.positions, i), origin);
      const x = dot(xyz, inward), y = dot(xyz, forward), z = dot(xyz, thumb);
      if (y <= 0.027) continue;
      // Flatten the little-finger side before wrapping the four fingertips.
      const roll = smooth(0.027, knuckle, y);
      const pad = x - roll * 0.019 * smooth(0.007, 0.037, -z);
      const angle = Math.max(0, y - knuckle) / 0.034;
      const c = Math.cos(angle), s = Math.sin(angle);
      const radius = Math.max(0.019, palmDepth - pad);
      const ring: Vec3 = [palmDepth - radius * c, Math.min(y, knuckle) + radius * s, z];
      // The thumb opposes the other fingers along the near side of the rod.
      const opposition = smooth(0.038, 0.058, z);
      const fold = smooth(0.032, 0.096, y);
      const opposed: Vec3 = [x + 0.032 * fold, y - 0.051 * fold, z - 0.043 * fold];
      const finger = mix(ring, opposed, opposition);
      const centerDistance = Math.hypot(finger[0] - palmDepth, finger[1] - knuckle);
      const project = Math.max(1, 0.018 / Math.max(0.0001, centerDistance));
      const target = expand(
        palmDepth + project * (finger[0] - palmDepth),
        knuckle + project * (finger[1] - knuckle), finger[2],
      );
      const n = read(asset.normals, i);
      const nx = dot(n, inward), ny = dot(n, forward), nz = dot(n, thumb);
      const curled = expand(nx * c + ny * s, -nx * s + ny * c, nz);
      const tip = 0.81 * fold;
      const opposedNormal = expand(nx, ny * Math.cos(tip) + nz * Math.sin(tip),
        -ny * Math.sin(tip) + nz * Math.cos(tip));
      vertices.push(i);
      positions.push(...minus(target, xyz));
      normals.push(...minus(unit(mix(curled, opposedNormal, opposition)), n));
    }
  }
  return { vertices: new Uint32Array(vertices), positions: new Float32Array(positions), normals: new Float32Array(normals) };
}

function createGripCache(asset: SkinnedHumanoidAsset) {
  const positions = asset.positions.slice();
  const normals = asset.normals.slice();
  const left = buildMorph(asset, -1), right = buildMorph(asset, 1);
  const update = (shape: FingerMorph, amount: number) => {
    for (let k = 0; k < shape.vertices.length; k++) {
      const start = shape.vertices[k]! * 3;
      for (let j = 0; j < 3; j++) {
        const v = start + j;
        positions[v] = asset.positions[v]! + amount * shape.positions[k * 3 + j]!;
        normals[v] = asset.normals[v]! + amount * shape.normals[k * 3 + j]!;
      }
    }
  };
  let previousL = 0, previousR = 0;
  return {
    left, right, positions, normals,
    pose(l: number, r: number) {
      if (l !== previousL) update(left, l);
      if (r !== previousR) update(right, r);
      previousL = l;
      previousR = r;
    },
  };
}

const grips = new WeakMap<SkinnedHumanoidAsset, ReturnType<typeof createGripCache>>();
export function gripMorphs(asset: SkinnedHumanoidAsset) {
  let result = grips.get(asset);
  if (!result) {
    result = createGripCache(asset);
    grips.set(asset, result);
  }
  return result;
}

export function handPose(asset: SkinnedHumanoidAsset, l = 0, r = 0) {
  if (!asset.hasGuideBindPose || (!l && !r)) return asset;
  const cache = gripMorphs(asset);
  cache.pose(l, r);
  return cache;
}
