import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildDynamicApparatusQuads,
  parseApparatusDynamicGlb,
  type DynamicApparatusRenderOptions,
} from '../../utils/apparatusDynamicGlbLoader';
import {
  buildViewportMeshPrefetchPayload,
  packQuadMaterialMetaForSimd,
  packQuadsForSimdTessellation,
} from '../../utils/atelierGlbViewportGeometry';
import {
  clearTessellationPrefetchCacheForTests,
  prefetchSimdTessellatedMeshOffThread,
} from '../../utils/atelierWorkerClient';
import {
  FLOATS_PER_VERTEX,
  MeshPackerScratch,
  packSimdTessellatedBufferDirectToGpuScratch,
  triangulateAndWeldQuads,
  type StudioQuadFace,
} from '../../utils/studio3dWebgl2Renderer';
import {
  evaluateWgslComputeTessellationCpuReference,
  WGSL_DEFORM_TAG_CARRIAGE_X,
  WGSL_DEFORM_TAG_ROTARY_PIVOT_Y,
  WGSL_DEFORM_TAG_STRIDE,
} from '../../utils/studio3dWebgpuRenderer';
import { assembleGpuOpaqueVerticesFromPackedQuads } from '../../workers/atelierComputeWorker';
import { collectStudioSurfaceSpans, STUDIO_SURFACE_OFFSET } from './studioSurfaceFrame';

const raw = readFileSync('public/models/pilates-studio/apparatus-dynamic-parts-v1.glb');
const asset = parseApparatusDynamicGlb(
  raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
);

function surfaceAt(data: Float32Array, i: number) {
  const u = data[i + 14];
  const v = data[i + 15];
  return Math.abs(u) > 1.5
    ? [Math.abs(u) - STUDIO_SURFACE_OFFSET, data[i + 1], Math.abs(v) - STUDIO_SURFACE_OFFSET]
    : [data[i], data[i + 1], data[i + 2]];
}

function verifyAnchor(before: Float32Array, after: Float32Array) {
  expect(before.length).toBe(after.length);
  let moved = 0;
  let maxSlip = 0;
  let maxWireError = 0;
  let maxCoordinate = 0;
  for (let i = 0; i < before.length; i += FLOATS_PER_VERTEX) {
    if (before[i + 10] !== 4 && before[i + 10] !== 5) continue;
    const rest = surfaceAt(before, i);
    const pose = surfaceAt(after, i);
    for (let k = 0; k < 3; ++k) {
      maxCoordinate = Math.max(maxCoordinate, Math.abs(pose[k]));
      maxSlip = Math.max(maxSlip, Math.abs(pose[k] - rest[k]));
    }
    if (Math.hypot(before[i] - after[i], before[i + 2] - after[i + 2]) > 0.004) moved++;
    for (const corner of [i + 14, i + 15]) {
      maxWireError = Math.max(
        maxWireError,
        Math.abs(Number(before[corner] > 0) - Number(after[corner] > 0)),
      );
    }
  }
  expect(moved).toBeGreaterThan(0);
  expect(maxCoordinate).toBeLessThan(6);
  expect(maxSlip).toBeLessThan(0.000002);
  expect(maxWireError).toBe(0);
}

const pairs: readonly [string, DynamicApparatusRenderOptions, DynamicApparatusRenderOptions][] = [
  [
    'carriage and long box',
    { apparatus: 'reformer', carriageX: 0, box: 'long' },
    { apparatus: 'reformer', carriageX: 0.52, box: 'long' },
  ],
  [
    'footbar and short box',
    { apparatus: 'reformer', footbar: 'high', box: 'short' },
    { apparatus: 'reformer', footbar: 'low', carriageX: -0.27, box: 'short' },
  ],
  ['linked pedals', { apparatus: 'chair', pedalDeg: 0 }, { apparatus: 'chair', pedalDeg: 38 }],
  [
    'split pedals',
    { apparatus: 'chair', lPedalDeg: 4, rPedalDeg: -2 },
    { apparatus: 'chair', lPedalDeg: -14, rPedalDeg: 18 },
  ],
  [
    'push-through bar',
    { apparatus: 'cadillac', ptbDeg: 0 },
    { apparatus: 'cadillac', ptbDeg: -36 },
  ],
];

describe('material coordinates on real rigid GLB parts', () => {
  it.each(pairs)('retains the rest coordinates and wire corners on %s', (_, start, end) => {
    const pack = (pose: DynamicApparatusRenderOptions) => {
      const quads = buildDynamicApparatusQuads(asset, pose);
      expect(
        quads.every(
          (q) => !q.surfaceFrame || q.materialRole === 'wood' || q.materialRole === 'leather',
        ),
      ).toBe(true);
      return triangulateAndWeldQuads(quads, { scratch: new MeshPackerScratch() }).opaqueData;
    };
    verifyAnchor(pack(start), pack(end));
  });

  it('keeps prefetch, direct packed and worker vertex streams identical without copying the atlas into jobs', async () => {
    clearTessellationPrefetchCacheForTests();
    const payload = buildViewportMeshPrefetchPayload({
      initialApparatus: 'reformer',
      customGlbAsset: asset,
      showMannequin: false,
      autoPlay: false,
    });
    expect(payload.surfaceSpans!.length).toBeGreaterThan(0);
    expect(payload.surfaceSpans!.length).toBeLessThan(20);
    expect(payload.quadMatIn.length).toBe(payload.quadCount * 4);
    const entry = await prefetchSimdTessellatedMeshOffThread(payload);
    const packed = packSimdTessellatedBufferDirectToGpuScratch(
      entry.packedQuadsOut,
      entry.outQuadCount,
      payload.quadMatIn,
      {
        surfaceSpans: payload.surfaceSpans,
        startVertexOffset: 3,
        scratch: new MeshPackerScratch(),
      },
    );
    expect(packed.addedTriangles).toBe(entry.gpuOpaqueTriangleCount);
    expect(packed.opaqueVertexCount).toBe(entry.gpuOpaqueVertexCount + 3);
    const direct = packed.opaqueData.subarray(3 * FLOATS_PER_VERTEX);
    let anchored = 0;
    let maxDelta = 0;
    for (let i = 0; i < direct.length; ++i) {
      maxDelta = Math.max(maxDelta, Math.abs(direct[i] - entry.gpuOpaqueVerticesOut[i]));
      if (i % FLOATS_PER_VERTEX === 14 && Math.abs(direct[i]) > 1.5) anchored++;
    }
    expect(maxDelta).toBe(0);
    expect(anchored).toBeGreaterThan(100);
    clearTessellationPrefetchCacheForTests();
  });

  it.each([WGSL_DEFORM_TAG_CARRIAGE_X, WGSL_DEFORM_TAG_ROTARY_PIVOT_Y])(
    'retains rest coordinates for all 24 tessellated vertices with deformation tag %i',
    (tag) => {
      const base: StudioQuadFace[] = [
        {
          baseRgb: [96, 132, 116],
          spec: 0.2,
          alpha: 1,
          materialRole: 'leather',
          verts: [
            [0, 0, 0],
            [0.4, 0, 0],
            [0.4, 0.3, 0],
            [0, 0.3, 0],
          ],
        },
      ];
      const baseQuadMatIn = packQuadMaterialMetaForSimd(base);
      baseQuadMatIn[1] += tag * WGSL_DEFORM_TAG_STRIDE;
      const evaluate = (amount: number) =>
        evaluateWgslComputeTessellationCpuReference({
          baseQuadsIn: packQuadsForSimdTessellation(base),
          baseQuadMatIn,
          baseQuadCount: 1,
          kinematics: { carriageTravelM: amount, pivotThetaRad: amount, rotaryPivotZ: 0.25 },
        });
      const start = evaluate(0);
      expect(start.length).toBe(24 * FLOATS_PER_VERTEX);
      verifyAnchor(start, evaluate(0.48));
    },
  );

  it('skips hidden faces without shifting later ranges or assigning texture coordinates to brass', () => {
    const frame = { cos: 1, sin: 0, dx: -0.35, dz: 0 };
    const q: StudioQuadFace = {
      baseRgb: [160, 122, 74],
      spec: 0.25,
      alpha: 1,
      materialRole: 'wood',
      verts: [
        [0.35, 0, 0],
        [0.55, 0, 0],
        [0.55, 0.2, 0],
        [0.35, 0.2, 0],
      ],
    };
    const quads: StudioQuadFace[] = [
      { ...q, alpha: 0.5 },
      { ...q, surfaceFrame: frame },
      { ...q, surfaceFrame: frame, materialRole: 'brass' },
      q,
    ];
    expect(collectStudioSurfaceSpans([q])).toBeUndefined();
    const spans = collectStudioSurfaceSpans(quads);
    expect(spans).toEqual([{ start: 1, end: 3, frame }]);
    const { gpuOpaqueVerticesOut: vbo } = assembleGpuOpaqueVerticesFromPackedQuads(
      packQuadsForSimdTessellation(quads.flatMap((face) => Array(4).fill(face))),
      16,
      packQuadMaterialMetaForSimd(quads),
      spans,
    );
    expect(surfaceAt(vbo, 0)[0]).toBeCloseTo(0, 6);
    expect(vbo[24 * FLOATS_PER_VERTEX + 14]).toBe(0);
    expect(vbo[48 * FLOATS_PER_VERTEX + 14]).toBe(0);
  });
});
