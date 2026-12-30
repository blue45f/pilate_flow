/** Export the same skinned vertices used by the interactive viewport for Cycles. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { endianness } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const script = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(script), '../..');
const checksum = (input) => createHash('sha256').update(input).digest('hex');

export async function withStudioGuide(run) {
  const server = await createServer({
    root,
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, watch: null, hmr: false },
    esbuild: { jsx: 'automatic' },
    logLevel: 'error',
  });
  try {
    const skin = await server.ssrLoadModule('/src/utils/skinnedHumanoidRetargeter.ts');
    const { resolveStudio3DGuide } = await server.ssrLoadModule('/src/utils/realtimeStudio3dEngine.ts');
    const bytes = await readFile(path.join(root, 'public', skin.DEFAULT_SKINNED_HUMANOID_GLB_URL));
    const asset = skin.parseSkinnedHumanoidGlb(Uint8Array.from(bytes).buffer);
    return await run({ server, skin, resolveStudio3DGuide, asset, modelSha256: checksum(bytes) });
  } finally {
    await server.close();
  }
}

async function exportGuideFrames(outDir, source) {
  assert.equal(endianness(), 'LE');
  const exercises = JSON.parse(await readFile(source, 'utf8'));
  await mkdir(outDir, { recursive: true });
  await withStudioGuide(async ({ asset, skin, modelSha256, resolveStudio3DGuide }) => {
    const { vertexCount, triangleCount, colorsSrgb, indices } = asset;
    const processed = new Set();
    const frames = {};
    const count = vertexCount * 3;
    const buffer = new Float32Array(count * 2);
    for (const { id, phases, apparatus, headrest } of exercises) {
      for (const [phase, rig] of Object.entries(phases)) {
        const guide = resolveStudio3DGuide(rig, undefined, 1, apparatus, headrest);
        const key = checksum(JSON.stringify(guide));
        frames[id + '.' + phase] = key;
        if (processed.has(key)) continue;
        const { positions, normals } = skin.skinHumanoidVertices(asset, guide);
        buffer.set(positions.subarray(0, count));
        buffer.set(normals.subarray(0, count), count);
        assert(buffer.every(Number.isFinite), 'Non-finite geometry in ' + id + '/' + phase);
        await writeFile(path.join(outDir, key + '.bin'), new Uint8Array(buffer.buffer));
        processed.add(key);
      }
    }
    const groups = new Uint8Array(vertexCount);
    assert(asset.jointNames.length <= 256);
    for (let index = 0; index < vertexCount; index++) {
      let slot = index * 4;
      for (let offset = 1; offset < 4; offset++) {
        const other = index * 4 + offset;
        if (asset.weights[other] > asset.weights[slot]) slot = other;
      }
      groups[index] = asset.joints[slot];
    }
    await writeFile(path.join(outDir, 'groups.bin'), groups);
    await writeFile(path.join(outDir, 'indices.bin'), new Uint8Array(indices.buffer, indices.byteOffset, indices.byteLength));
    await writeFile(path.join(outDir, 'colors.bin'), colorsSrgb);
    await writeFile(path.join(outDir, 'guide.json'), JSON.stringify({
      vertexCount, triangleCount, modelSha256, jointNames: asset.jointNames, frames, posesSha256: checksum(await readFile(source)),
    }));
    console.log({ modelSha256, vertexCount, triangleCount, frames: Object.keys(frames).length, unique: processed.size });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === script) {
  const [, , outDir, source = path.join(path.dirname(script), 'poses_studio_canonical_620.json')] = process.argv;
  assert(outDir, 'Use node scripts/blender/export-guide-frames.mjs <output-dir> [poses.json]');
  await exportGuideFrames(outDir, source);
}
