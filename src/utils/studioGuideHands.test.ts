import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../data/completePilatesSpecialtyRepertoire';
import { sampleStudio3DMotionRig } from './studio3dMotionTrack';
import { resolveStudio3DGuide } from './realtimeStudio3dEngine';
import { gripMorphs, handPose } from './studioGuideHands';
import { parseSkinnedHumanoidGlb, skinHumanoidVertices } from './skinnedHumanoidRetargeter';

function guideFor(id: string, t: number) {
  const ex = ALL_INTERNALIZED_BY_ID.get(id)!;
  return resolveStudio3DGuide(sampleStudio3DMotionRig(ex, t), undefined, 1, ex.apparatus, ex.headrest);
}

describe.each(['guide', 'mint', 'oat'])('손과 받침 표면 · %s', (model) => {
  const bytes = readFileSync('public/models/pilates-studio/atelier-' + model + '-v6.glb');
  const asset = parseSkinnedHumanoidGlb(Uint8Array.from(bytes).buffer);

  function lowest(positions: Float32Array, segment: string) {
    let low = Infinity;
    const joint = asset.jointIndexByName.get(segment);
    for (let v = 0; v < asset.vertexCount; v++) {
      let k = 4 * v;
      for (let j = k + 1; j < 4 * v + 4; j++) if (asset.weights[j]! > asset.weights[k]!) k = j;
      if (asset.joints[k] === joint) low = Math.min(low, positions[3 * v + 2]!);
    }
    return low;
  }

  it('never writes into the shared rest mesh or curls the idle hand', () => {
    const initial = asset.positions.slice();
    const morph = gripMorphs(asset);
    const posed = handPose(asset, 0, 1);
    const delta = (vertices: Uint32Array) => {
      let shift = 0;
      for (const i of vertices)
        for (const j of [0, 1, 2]) shift = Math.max(shift, Math.abs(posed.positions[3 * i + j]! - initial[3 * i + j]!));
      return shift;
    };
    expect(delta(morph.right.vertices)).toBeGreaterThan(0.06);
    expect(delta(morph.left.vertices)).toBe(0);
    handPose(asset, 1, 0);
    expect(delta(morph.right.vertices)).toBeLessThan(1e-6);
    expect(delta(morph.left.vertices)).toBeGreaterThan(0.06);
    expect(asset.positions.every((v, i) => v === initial[i])).toBe(true);
    expect(handPose(asset).positions).toBe(asset.positions);
  });

  it('wraps the fingers around the Cadillac posts without crossing their 16 mm radius', () => {
    const cache = gripMorphs(asset);
    for (const t of [0, 0.45, 1]) {
      const g = guideFor('crawled-cadillac-airplane-magician', t);
      const { positions } = skinHumanoidVertices(asset, g);
      for (const [side, shape] of [['lGrip', cache.left], ['rGrip', cache.right]] as const) {
        const { center } = g[side]!;
        let distance = Infinity;
        for (const i of shape.vertices)
          distance = Math.min(distance, Math.hypot(
            positions[3 * i]! - center[0], positions[3 * i + 1]! - center[1],
          ));
        expect(distance).toBeGreaterThanOrEqual(0.016);
        expect(distance).toBeLessThanOrEqual(0.021);
      }
    }
    const single = guideFor('ex-kr-reformer-04', 0.3);
    expect(single.rGrip?.strength).toBe(1);
    expect(single.lGrip).toBeUndefined();
  });

  it('keeps the toes against the floor or pad while rolling up onto the forefoot', () => {
    for (const [id, surface] of [
      ['original-barrel-supported-ankle', 0],
      ['original-chair-supported-calf-raise', 0],
      ['world-barrel-spine-corrector-swan', 0],
      ['world-mat-standing-pilates-v-calf-raise', 0.046],
    ] as const) {
      for (const t of [0, .25, .5, .75, 1]) {
        const { positions } = skinHumanoidVertices(asset, guideFor(id, t));
        for (const segment of ['Foot_L', 'Foot_R']) {
          const gap = lowest(positions, segment) - surface;
          expect(gap, id + ' ' + segment + ' ' + t).toBeGreaterThan(-.004);
          expect(gap, id + ' ' + segment + ' ' + t).toBeLessThan(.006);
        }
      }
    }
  });

  it('respects the asymmetric Z seat and the seated start of a rolling exercise', () => {
    for (const id of ['world-mat-crab', 'crawled-mat-rolling-like-a-ball']) {
      const { positions } = skinHumanoidVertices(asset, guideFor(id, 0));
      expect(Math.abs(lowest(positions, 'Pelvis') - .046)).toBeLessThan(.006);
    }
    const id = 'world-mat-fusion-barre-mat-pretzel-glute';
    for (const t of [0, .25, .5, .75, 1]) {
      const { positions } = skinHumanoidVertices(asset, guideFor(id, t));
      expect(Math.abs(lowest(positions, 'Pelvis') - .046)).toBeLessThan(.01);
      expect(Math.abs(lowest(positions, 'Foot_R') - .046)).toBeLessThan(.005);
      if (t === 1) expect(lowest(positions, 'Foot_L')).toBeGreaterThan(.094);
    }
  });

  it('keeps the back of the head on the right cushion, preserves an intentional head lift and clears the mat', () => {
    for (const [id, z] of [['original-mat-bridge', 0.046], ['original-reformer-supported-bridge', 0.418],
      ['original-cadillac-table-bridge', 0.578]] as const) {
      const { positions } = skinHumanoidVertices(asset, guideFor(id, 0));
      for (const segment of ['Head', 'Chest', 'Pelvis']) {
        const gap = lowest(positions, segment) - z;
        expect(gap, id + segment).toBeGreaterThan(-0.003);
        expect(gap, id + segment).toBeLessThan(0.009);
      }
      const lifted = skinHumanoidVertices(asset, guideFor(id, 1)).positions;
      expect(lowest(lifted, 'Pelvis') - z).toBeGreaterThan(0.065);
      expect(Math.abs(lowest(lifted, 'Head') - z)).toBeLessThan(0.01);
    }
    const high = skinHumanoidVertices(asset, guideFor('ex-footwork-02', 0.35)).positions;
    expect(lowest(high, 'Head')).toBeCloseTo(0.453, 2);
    const curl = skinHumanoidVertices(asset, guideFor('original-mat-chest-lift', 1)).positions;
    expect(lowest(curl, 'Head')).toBeGreaterThan(0.21);
  });
});
