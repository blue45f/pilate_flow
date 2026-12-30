import { describe, expect, it } from 'vitest';
import {
  packQuadMaterialMetaForSimd,
  packQuadsForSimdTessellation,
  unpackSimdTessellatedQuads,
} from '../../utils/atelierGlbViewportGeometry';
import {
  FLOATS_PER_VERTEX,
  STUDIO_3D_FRAGMENT_SHADER,
  triangulateAndWeldQuads,
  type StudioQuadFace,
} from '../../utils/studio3dWebgl2Renderer';
import {
  evaluateWgslComputeTessellationCpuReference,
  STUDIO_3D_WGSL_SHADER,
} from '../../utils/studio3dWebgpuRenderer';
import { assembleGpuOpaqueVerticesFromPackedQuads } from '../../workers/atelierComputeWorker';
import { characterShading, packStudioSpecular } from './characterShading';

const shared: StudioQuadFace = {
  baseRgb: [108, 138, 118],
  alpha: 1,
  materialRole: 'fabric',
  spec: 0.032,
  emissive: 0.3,
  verts: [
    [0, 0, 0],
    [0.1, 0, 0],
    [0.1, 0.1, 0],
    [0, 0.1, 0],
  ],
};
const pair: StudioQuadFace[] = [{ ...shared, characterSurface: true }, shared];

function compareCharacterWithApparatus(data: Float32Array, count: number) {
  expect(data.length).toBe(count * 2 * FLOATS_PER_VERTEX);
  for (let vertex = 0; vertex < count; ++vertex) {
    const i = vertex * FLOATS_PER_VERTEX;
    const j = i + count * FLOATS_PER_VERTEX;
    expect(data[i + 11]).toBeLessThan(0);
    expect(data[i + 11]).toBe(-data[j + 11]);
    expect(data[i + 10]).toBe(3);
    expect(data[i + 12]).toBeCloseTo(0.3, 6);
    for (let k = 0; k < FLOATS_PER_VERTEX; ++k) {
      if (k !== 11) expect(data[i + k]).toBe(data[j + k]);
    }
  }
}

describe('instructor-only three-tone studio shading', () => {
  it('separates clothing from straps without changing the role, heatmap, wire, depth or vertex stride', () => {
    compareCharacterWithApparatus(triangulateAndWeldQuads(pair).opaqueData, 6);
    expect(packStudioSpecular(0, true)).toBeLessThan(0);
    expect(packStudioSpecular(0)).toBe(0);
    expect(packStudioSpecular(-1, false)).toBe(0);
  });

  it.each([
    ['skin', 1],
    ['hair', 2],
    ['fabric', 3],
    ['gloss', 8],
  ] as const)(
    'keeps the source colours of %s in the vertex buffer',
    (materialRole, expectedRole) => {
      const { opaqueData } = triangulateAndWeldQuads([
        { ...shared, materialRole, characterSurface: true },
      ]);
      expect(opaqueData[10]).toBe(expectedRole);
      expect(opaqueData[11]).toBeCloseTo(-shared.spec, 6);
      shared.baseRgb.forEach((value, channel) => {
        expect(opaqueData[6 + channel]).toBeCloseTo(value / 255, 6);
      });
    },
  );

  it('preserves the same flag through worker tessellation and reconstruction', () => {
    const baseQuadMatIn = packQuadMaterialMetaForSimd(pair);
    const packed = packQuadsForSimdTessellation(pair.flatMap((q) => Array(4).fill(q)));
    const worker = assembleGpuOpaqueVerticesFromPackedQuads(packed, 8, baseQuadMatIn);
    compareCharacterWithApparatus(worker.gpuOpaqueVerticesOut, 24);
    const unpacked = unpackSimdTessellatedQuads(packed, pair);
    expect(unpacked.map((q) => Boolean(q.characterSurface))).toEqual([
      true,
      true,
      true,
      true,
      false,
      false,
      false,
      false,
    ]);
    const compute = evaluateWgslComputeTessellationCpuReference({
      baseQuadsIn: packQuadsForSimdTessellation(pair),
      baseQuadMatIn,
      baseQuadCount: pair.length,
    });
    compareCharacterWithApparatus(compute, 24);
  });

  it.each([
    ['glsl', STUDIO_3D_FRAGMENT_SHADER, 'uShaderMode', 'vMat.z'],
    ['wgsl', STUDIO_3D_WGSL_SHADER, 'shaderMode', 'in.mat.z'],
  ] as const)(
    'applies the same two soft transitions and inner reflection in %s',
    (backend, source, mode, flag) => {
      const { lighting, condition, shade } = characterShading(backend);
      expect(source).toContain(lighting);
      expect(source).toContain(condition);
      expect(source).toContain(shade);
      expect(condition).toContain(mode + ' == 0 && ' + flag + ' < 0.0');
      expect(condition).toContain('(role == 1 || role == 2 || role == 3 || role == 8)');
      expect(source).toContain('specW = abs(' + flag + ')');
      expect(source.indexOf('fwidth(toonLight)')).toBeLessThan(source.indexOf('if (role == 10)'));
      expect(shade).toContain('mix(mix(shadowTone, middleTone, middle), lightTone, high)');
      expect(shade).toContain('outline * facing');
      expect(shade).toMatch(/role == 8\)[\s\S]*outline = 0\.0/);
      expect(shade).not.toMatch(/ggxSpecular|textureSample|textureGrad/);
      const xray = source.indexOf('else if (' + mode + ' == 1)');
      expect(xray).toBeGreaterThan(0);
      expect(source.indexOf(condition)).toBeGreaterThan(xray);
      expect(source.indexOf(shade)).toBeLessThan(source.indexOf('anatTerracotta'));
    },
  );
});
