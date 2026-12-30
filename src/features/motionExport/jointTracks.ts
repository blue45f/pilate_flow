import type { Vec3 } from '../../data/universal3dExerciseRigs';
import type { SkinnedHumanoidAsset } from '../../utils/skinnedHumanoidRetargeter';
import { cross, scale, unit } from '../motionEvidenceReview/kinematics/pose';
import type { MotionFile } from './glb';

type Columns = readonly [Vec3, Vec3, Vec3];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Invert the linear part once per joint. The parser already recovered each
// inverse's translation as bindHeadPos. Preserve the original skin and IBMs.
function bindAxes(m: Float32Array, o: number): Columns {
  const col = (i: number): Vec3 => [m[o + i], m[o + i + 1], m[o + i + 2]];
  const a = col(0),
    b = col(4),
    c = col(8);
  const r = cross(b, c),
    s = cross(c, a),
    t = cross(a, b);
  const det = dot(a, r);
  if (!(det > 1e-8)) throw new Error('강사 모델의 관절 기준축을 확인할 수 없어요.');
  const axis = (i: number) => scale([r[i], s[i], t[i]], 1 / det);
  return [axis(0), axis(1), axis(2)];
}

// Matrix columns to a unit quaternion (xyzw). Choose the largest component
// so a half turn is as stable as a neutral pose. Keep adjacent keys in the
// same quaternion hemisphere, including when a joint crosses 180 degrees.
function rotationKey(q: Float32Array, k: number, x: Vec3, y: Vec3, z: Vec3) {
  const trace = x[0] + y[1] + z[2];
  let a, b, c, d;
  if (trace > 0) {
    a = y[2] - z[1];
    b = z[0] - x[2];
    c = x[1] - y[0];
    d = 1 + trace;
  } else if (x[0] >= y[1] && x[0] >= z[2]) {
    a = 1 + x[0] - y[1] - z[2];
    b = y[0] + x[1];
    c = z[0] + x[2];
    d = y[2] - z[1];
  } else if (y[1] >= z[2]) {
    a = y[0] + x[1];
    b = 1 + y[1] - x[0] - z[2];
    c = z[1] + y[2];
    d = z[0] - x[2];
  } else {
    a = z[0] + x[2];
    b = z[1] + y[2];
    c = 1 + z[2] - x[0] - y[1];
    d = x[1] - y[0];
  }
  const flip = k > 0 && q[k - 4] * a + q[k - 3] * b + q[k - 2] * c + q[k - 1] * d < 0;
  const f = (flip ? -1 : 1) / Math.hypot(a, b, c, d);
  q[k] = a * f;
  q[k + 1] = b * f;
  q[k + 2] = c * f;
  q[k + 3] = d * f;
}

function jointTrack(asset: SkinnedHumanoidAsset, joint: number, frames: number) {
  const offset = joint * 16;
  const axes = bindAxes(asset.inverseBindMatrices, offset);
  const b = asset.bindHeadPos;
  const origin: Vec3 = [b[joint * 3], b[joint * 3 + 1], b[joint * 3 + 2]];
  const translation = new Float32Array(3 * frames);
  const rotation = new Float32Array(4 * frames);
  const scaling = new Float32Array(3 * frames);

  function sample(m: Float32Array, i: number) {
    // World = skin * inverse(IBM). Change only the output frame, not the
    // Y-up bind coordinates: studio (x,y,z) -> glTF (x,z,-y), in metres.
    const transform = (p: Vec3, w = 0): Vec3 => {
      const row = (r: number) =>
        m[offset + r] * p[0] +
        m[offset + r + 4] * p[1] +
        m[offset + r + 8] * p[2] +
        m[offset + r + 12] * w;
      return [row(0), row(2), -row(1)];
    };
    const x = transform(axes[0]),
      y = transform(axes[1]),
      z = transform(axes[2]);
    const u = unit(x),
      v = unit(y),
      n = unit(z);
    // A future rig with a skewed bind axis needs a different decomposition.
    // Never silently bake a reflection, singular joint or shear into a TRS.
    if (
      !(dot(cross(u, v), n) > 0.99999) ||
      Math.max(Math.abs(dot(u, v)), Math.abs(dot(u, n)), Math.abs(dot(v, n))) > 0.00002
    )
      throw new Error('관절 변환을 회전과 크기로 나눌 수 없어요.');
    translation.set(transform(origin, 1), i * 3);
    scaling.set([Math.hypot(...x), Math.hypot(...y), Math.hypot(...z)], i * 3);
    rotationKey(rotation, 4 * i, u, v, n);
  }

  function attach(file: MotionFile) {
    const parent = asset.parentIndices[joint];
    const id = file.node(
      {
        name: asset.jointNames[joint],
        extras: parent >= 0 ? { sourceParent: asset.jointNames[parent] } : undefined,
      },
      false,
    );
    file.channel(id, 'translation', translation);
    file.channel(id, 'rotation', rotation);
    file.channel(id, 'scale', scaling);
    return id;
  }
  return { sample, attach };
}

export function jointTracks(asset: SkinnedHumanoidAsset, frames: number) {
  const tracks = asset.jointNames.map((_, j) => jointTrack(asset, j, frames));
  return {
    sample(m: Float32Array, i: number) {
      for (const track of tracks) track.sample(m, i);
    },
    attach(file: MotionFile) {
      // The viewer applies non-uniform axial scale independently. Parenting
      // joints to other animated joints would introduce non-representable shear.
      const skin = file.doc.skins[0];
      skin.joints = tracks.map((track) => track.attach(file));
      skin.skeleton = file.node({ name: 'Armature_Instructor', children: skin.joints });
    },
  };
}
