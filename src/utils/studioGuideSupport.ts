import type { SkinnedHumanoidAsset, SkinnedHumanoidRigJoints } from './skinnedHumanoidRetargeter';

export interface PaddedContact {
  readonly bed: number;
  readonly raisedHeadrest: boolean;
  readonly carriage?: number;
  readonly box?: boolean;
  readonly seatZ?: number;
}

// Skin folds at the hip can turn interior vertices into contact points.
// Keep the full set for mixed joints, and just the hull for rigid regions.
const envelopes = new WeakMap<SkinnedHumanoidAsset, ReadonlyMap<string, Uint32Array>>();
function buildEnvelope(asset: SkinnedHumanoidAsset) {
  const directions = 132;
  const groups = new Map<string, number[]>();
  for (const name of ['Head', 'Chest', 'Pelvis', 'SpineLower', 'SpineUpper', 'Thigh_L', 'Thigh_R', 'Shin_L', 'Shin_R', 'Foot_L', 'Foot_R']) {
    groups.set(name, []);
  }
  for (let v = 0; v < asset.vertexCount; v++) {
    let j = v * 4;
    for (let k = j + 1; k < v * 4 + 4; k++) if (asset.weights[k]! > asset.weights[j]!) j = k;
    groups.get(asset.jointNames[asset.joints[j]!]!)?.push(v);
  }
  const envelope = new Map<string, Uint32Array>();
  const p = asset.positions;
  for (const [name, group] of groups) {
    if (!group.length) continue;
    if (name === 'Pelvis' || name.startsWith('Thigh_') || name.startsWith('Shin_') || name.startsWith('Foot_')) {
      envelope.set(name, new Uint32Array(group));
      continue;
    }
    const extreme = new Set<number>();
    for (let d = 0; d < directions; d++) {
      const phi = Math.PI * (3 - Math.sqrt(5)) * d;
      const z = 2 * d / (directions - 1) - 1;
      const radius = Math.sqrt(1 - z * z);
      const x = radius * Math.cos(phi);
      const y = radius * Math.sin(phi);
      let best = -Infinity, vertex = 0;
      for (const v of group) {
        const score = x * p[v * 3]! + y * p[v * 3 + 1]! + z * p[v * 3 + 2]!;
        if (score > best) { best = score; vertex = v; }
      }
      extreme.add(vertex);
    }
    envelope.set(name, new Uint32Array(extreme));
  }
  envelopes.set(asset, envelope);
  return envelope;
}

function ramp(a: number, b: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const MAX_JOINT_OFFSET = .0075;

// The contact solver and CPU skinning use the same joint radius. A folded hip
// or an ankle may extend up to 7.5 mm past the linearly blended surface.
export function jointRadiusOffset(asset: SkinnedHumanoidAsset, quats: Float32Array, v4: number) {
  const { weights: wArr, joints: jIdx } = asset;
  const j0 = jIdx[v4]!, w0 = wArr[v4]!;
  if (w0 >= .999) return 0;
  const q0Off = j0 * 4;
  const q0x = quats[q0Off]!;
  const q0y = quats[q0Off + 1]!;
  const q0z = quats[q0Off + 2]!;
  const q0w = quats[q0Off + 3]!;
  let bqx = q0x * w0;
  let bqy = q0y * w0;
  let bqz = q0z * w0;
  let bqw = q0w * w0;

  for (let k = 1; k < 4; k++) {
    const wk = wArr[v4 + k]!;
    if (wk <= 1e-5) continue;
    const jk = jIdx[v4 + k]!;
    const qkOff = jk * 4;
    const qkx = quats[qkOff]!;
    const qky = quats[qkOff + 1]!;
    const qkz = quats[qkOff + 2]!;
    const qkw = quats[qkOff + 3]!;
    const sign = q0x * qkx + q0y * qky + q0z * qkz + q0w * qkw < 0 ? -wk : wk;
    bqx += qkx * sign;
    bqy += qky * sign;
    bqz += qkz * sign;
    bqw += qkw * sign;
  }
  const qNorm = Math.hypot(bqx, bqy, bqz, bqw);
  return qNorm < .985 ? Math.min(MAX_JOINT_OFFSET, (1 - Math.max(.76, qNorm)) * .042) : 0;
}

function volumeHeight(asset: SkinnedHumanoidAsset, quats: Float32Array, inverse: Float32Array, i: number) {
  const offset = jointRadiusOffset(asset, quats, i * 4);
  if (!offset) return 0;
  const { normals: n, joints, weights } = asset;
  const x = n[i * 3]!, y = n[i * 3 + 1]!, z = n[i * 3 + 2]!;
  let dx = 0, dy = 0, dz = 0;
  for (let c = i * 4; c < i * 4 + 4; c++) {
    const w = weights[c]!;
    if (w <= 1e-5) continue;
    const j = joints[c]! * 16;
    dx += w * (inverse[j]! * x + inverse[j + 1]! * y + inverse[j + 2]! * z);
    dy += w * (inverse[j + 4]! * x + inverse[j + 5]! * y + inverse[j + 6]! * z);
    dz += w * (inverse[j + 8]! * x + inverse[j + 9]! * y + inverse[j + 10]! * z);
  }
  return offset * dz / Math.max(1e-6, Math.hypot(dx, dy, dz));
}

export function settleOnPad(
  asset: SkinnedHumanoidAsset, mats: Float32Array, rig: SkinnedHumanoidRigJoints,
  anteriorZ: number, spineZ: number, quats?: Float32Array, inverse?: Float32Array,
) {
  if (!asset.hasGuideBindPose) return;
  // A standing instructor can be beside the equipment. The body stays
  // unconstrained but the feet still have to respect the studio floor.
  const pad = rig.pad;
  const bed = pad?.bed ?? rig.supportZ ?? 0;
  const carriage = pad?.carriage;
  const envelope = envelopes.get(asset) ?? buildEnvelope(asset);
  const { positions: p, weights, joints } = asset;

  function height(name: string): number {
    const ids = envelope.get(name);
    if (!ids) return Infinity;
    let lowest = Infinity;
    for (const i of ids) {
      let z = 0;
      const ix = 3 * i;
      for (let c = 4 * i; c < 4 * i + 4; c++) {
        if (weights[c]! <= 0) continue;
        const j = joints[c]! * 16 + 2;
        z += weights[c]! * (mats[j]! * p[ix]! + mats[j + 4]! * p[ix + 1]! +
          mats[j + 8]! * p[ix + 2]! + mats[j + 12]!);
      }
      if (z > lowest + MAX_JOINT_OFFSET) continue;
      if (quats && inverse) z += volumeHeight(asset, quats, inverse, i);
      if (z < lowest) lowest = z;
    }
    return lowest - bed;
  }
  function move(name: string, amount: number) {
    const id = asset.jointIndexByName.get(name);
    if (id === undefined) return;
    const j = id * 16 + 14;
    mats[j] = mats[j]! + amount;
  }

  const onBed = (x: number) => carriage === undefined ? 1
    : ramp(-0.42, -0.3, x - carriage) * ramp(0.51, 0.427, x - carriage);
  if (!pad?.box) {
    for (const suffix of ['L', 'R']) {
      const ankle = suffix === 'L' ? rig.rAnkle : rig.lAnkle;
      const relative = ankle[2] - bed;
      const nearby = ramp(.212, .154, relative) * onBed(ankle[0]);
      if (!nearby || relative < -.011) continue;
      const gap = height('Foot_' + suffix);
      if (gap > .05) continue;
      // A raised heel still has a grounded forefoot. Only close a small
      // positive gap when the foot is low, leaving a deliberate lift intact.
      const settle = ramp(.151, .088, relative);
      const lift = Math.min(.046, Math.max(-.009 * settle, .001 - gap)) * nearby;
      move('Foot_' + suffix, lift);
      move('Shin_' + suffix, lift * .38);
    }
  }
  if (!pad) return;
  const lying = ramp(0.55, 0.84, anteriorZ);
  const back = lying * onBed(rig.chest[0]) * ramp(0.183, 0.115, rig.chest[2] - bed);
  const seatZ = pad.seatZ ?? bed;
  const base = onBed(rig.pelvis[0]) * ramp(.186, .12, rig.pelvis[2] - seatZ);
  const prone = ramp(-0.52, -0.88, anteriorZ);
  const upright = ramp(0.35, 0.82, spineZ);
  if (base) {
    const balance = Math.max(lying, upright, prone, ramp(.5, .82, Math.hypot(anteriorZ, spineZ)));
    const seated = ramp(.26, .64, spineZ) * ramp(.114, .095, rig.pelvis[2] - seatZ);
    const clearance = seatZ - bed + .0016;
    // Move across the skin seam, maintaining continuity through a roll-up.
    let remaining = .068;
    for (let pass = 0; pass < 4; pass++) {
      const z = height('Pelvis');
      const dp = Math.min(remaining, Math.max(-.012 * seated, clearance - z)) * base * balance;
      if (Math.abs(dp) < .0001) break;
      move('Pelvis', dp);
      move('SpineLower', dp * .53);
      move('Thigh_L', dp * .37);
      move('Thigh_R', dp * .37);
      remaining -= Math.abs(dp);
    }
    if (carriage === undefined && !pad.box && bed === .046) {
      // A knee close to the mat may touch on either side of the skin seam,
      // including the supporting leg during swimming or the mermaid.
      for (const side of ['L', 'R']) {
        const thigh = 'Thigh_' + side, shin = 'Shin_' + side;
        const foot = 'Foot_' + side;
        let budget = .050;
        for (let pass = 0; pass < 4; pass++) {
          const lift = Math.min(budget, .001 - Math.min(height(thigh), height(shin))) * base;
          if (lift < .0001) break;
          move(thigh, lift);
          move(shin, lift);
          budget -= lift;
        }
        const ankle = side === 'L' ? rig.rAnkle : rig.lAnkle;
        const nearMat = ramp(.118, .083, ankle[2] - bed);
        if (nearMat && budget < .050) {
          const correction = Math.min(.012, .050 - budget, Math.max(0, height(foot) - .001));
          move(foot, -correction * nearMat);
        }
      }
    }
  }

  if (back) {
    const gap = Math.min(height('Chest'), height('SpineUpper'));
    const dz = Math.min(0.04, Math.max(-0.051, 0.002 - gap)) * back;
    move('Chest', dz);
    move('SpineUpper', dz * 0.81);
    move('Shoulder_L', dz * 0.84);
    move('Shoulder_R', dz * 0.84);
    move('UpperArm_L', dz * 0.45);
    move('UpperArm_R', dz * 0.45);

    const neckLoad = ramp(0.65, 0.2, rig.neckUp[2]);
    const top = pad.raisedHeadrest ? 0.035 : 0.001;
    const dh = Math.min(0.046, Math.max(-0.055, top - height('Head'))) * back * neckLoad;
    move('Head', dh);
    move('Ponytail', dh);
    move('Neck', (dh + dz) / 2);
  }
  if (prone) {
    const lift = prone * Math.min(0.03, Math.max(0, 0.001 - height('Chest')));
    move('Chest', lift);
    move('SpineUpper', lift * 0.58);
  }
}
