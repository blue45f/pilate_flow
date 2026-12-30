/** Contact is a constraint on the clothed surface, not on the ankle/hip pivots.
 * Sweep between the three atlas stills on every shipped instructor. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { withStudioGuide } from './export-guide-frames.mjs';

const seated = [
  'original-mat-seated-arm-reach',
  'original-mat-band-row',
  'world-mat-theraband-external-rotation',
  'world-mat-miniball-oblique-twist',
  'world-mat-fusion-mobility-9090-hip-switch',
  'crawled-mat-neck-pull',
  'crawled-mat-spine-stretch-forward',
  'expanded-mat-half-roll-back',
  'world-mat-circle-roll-up',
];

function contactVertices(asset, names) {
  const set = new Set(names.map(name => asset.jointIndexByName.get(name)));
  assert(!set.has(undefined));
  const out = [];
  for (let v = 0; v < asset.vertexCount; v++) {
    let main = v * 4;
    for (let slot = main + 1; slot < v * 4 + 4; slot++) {
      if (asset.weights[slot] > asset.weights[main]) main = slot;
    }
    if (set.has(asset.joints[main])) out.push(v * 3 + 2);
  }
  assert(out.length > 0, names.join(', '));
  return out;
}

function gapMm(positions, indices, top) {
  let min = Infinity;
  for (const i of indices) min = Math.min(min, positions[i]);
  return (min - top) * 1_000;
}

await withStudioGuide(async ({ server, skin, resolveStudio3DGuide }) => {
  const { ALL_INTERNALIZED_BY_ID: catalog } = await server.ssrLoadModule('/src/data/completePilatesSpecialtyRepertoire.ts');
  const { STUDIO_INSTRUCTORS } = await server.ssrLoadModule('/src/data/blenderStudioGlbManifest.ts');
  const { sampleStudio3DMotionRig: sample } = await server.ssrLoadModule('/src/utils/studio3dMotionTrack.ts');
  const failures = [];
  let frames = 0;
  for (const instructor of Object.values(STUDIO_INSTRUCTORS)) {
    const bytes = await readFile(new URL('../../public' + instructor.url, import.meta.url));
    const asset = skin.parseSkinnedHumanoidGlb(Uint8Array.from(bytes).buffer);
    const surfaces = {
      seat: contactVertices(asset, ['Pelvis', 'Thigh_L', 'Thigh_R']),
      left: contactVertices(asset, ['Foot_L']),
      right: contactVertices(asset, ['Foot_R']),
      shin: contactVertices(asset, ['Shin_L', 'Shin_R']),
    };
    const ranges = {};
    for (const id of seated) {
      const ex = catalog.get(id);
      assert.equal(ex?.apparatus, 'mat', id);
      for (let frame = 0; frame <= 24; frame++) {
        const t = frame / 24;
        const guide = resolveStudio3DGuide(sample(ex, t), undefined,
          1 + .022 * Math.sin(t * Math.PI), ex.apparatus, ex.headrest);
        assert.equal(guide.pad?.bed, .046);
        const { positions } = skin.skinHumanoidVertices(asset, guide);
        frames++;
        for (const [name, vertices] of Object.entries(surfaces)) {
          const distance = gapMm(positions, vertices, guide.pad.bed);
          const range = ranges[name] ??= [Infinity, -Infinity];
          range[0] = Math.min(range[0], distance);
          range[1] = Math.max(range[1], distance);
          const max = name === 'shin' ? Infinity : 4.0;
          if (!Number.isFinite(distance) || distance < -.5 || distance > max) {
            failures.push(`${instructor.fileName} ${id} ${frame}/24 ${name} ${distance.toFixed(2)} mm`);
          }
        }
      }
    }
    console.log(instructor.fileName, JSON.stringify(ranges, (_, n) => typeof n === 'number' ? Number(n.toFixed(3)) : n));
  }
  assert.equal(failures.length, 0, failures.slice(0, 15).join('\n'));
  console.log('Verified', frames, 'seated poses across', Object.keys(STUDIO_INSTRUCTORS).length, 'instructors.');
});
