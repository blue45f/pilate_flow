import { collectStudioSurfaceSpans, type StudioSurfaceSpan } from '../features/studioSurfaces/studioSurfaceFrame';
import { packStudioSpecular } from '../features/studioSurfaces/characterShading';
import type { MovementSnapshot } from '../types/hierarchy';
import type { ApparatusType, PilatesExercise, SequenceStep } from '../types/pilates';
import {
  ATELIER_SPRING_ANCHOR_X,
  computeSpringStretchRatio,
  evaluateAtelierMotionPresetAtMs,
  getCachedAtelierApparatusSuiteGlb,
  matchExerciseToAtelierMotionProfile,
  type AtelierMotionViewApparatus,
  type SpringToken,
} from './atelierSchematic3dOverlay';
import {
  DEFAULT_APPARATUS_PIVOTS,
  buildDynamicApparatusQuads,
  type ApparatusDynamicAsset,
  type ApparatusDynamicNode,
  type ApparatusPivotMetadata,
} from './apparatusDynamicGlbLoader';
import {
  hasPrefetchedTessellation,
  prefetchSimdTessellatedMeshOffThread,
} from './atelierWorkerClient';
import type {
  StudioComputeRigKinematics,
  StudioMaterialRole,
  StudioQuadFace,
  Vec3,
} from './studio3dWebgl2Renderer';
import {
  WGSL_DEFORM_TAG_CARRIAGE_X,
  WGSL_DEFORM_TAG_MANNEQUIN,
  WGSL_DEFORM_TAG_ROTARY_PIVOT_Y,
  WGSL_DEFORM_TAG_SPRING_COIL,
  WGSL_DEFORM_TAG_STATIC,
  WGSL_DEFORM_TAG_STRIDE,
} from './studio3dWebgpuRenderer';

export interface MannequinArticulatedPose {
  readonly offsetX: number;
  readonly offsetZ: number;
  readonly pitchDeg: number;
  readonly rollDeg: number;
}

export const ATELIER_MANNEQUIN_PIVOT_X = -0.04;
export const ATELIER_MANNEQUIN_PIVOT_Z = 0.46;
export const ATELIER_AUTOPLAY_INITIAL_SEED_MS = 1500;

const MATERIAL_ROLE_TO_GPU_ID: Readonly<Record<StudioMaterialRole, number>> = {
  skin: 1,
  hair: 2,
  fabric: 3,
  wood: 4,
  leather: 5,
  chrome: 6,
  brass: 7,
  gloss: 8,
  'floor-shadow': 10,
};

function resolveGpuRoleIdForQuad(q: StudioQuadFace): number {
  if (q.materialRole) return MATERIAL_ROLE_TO_GPU_ID[q.materialRole];
  if (q.spec >= 0.55) {
    return q.baseRgb[0] > q.baseRgb[2] + 35 ? 7 : 6;
  }
  if (q.spec <= 0.06) return 3;
  return 0;
}

export function activeCoilCountForToken(token: SpringToken): number {
  switch (token) {
    case '1Y':
    case '1B':
    case '1R':
      return 1;
    case '2R':
      return 2;
    case '2R1B':
    case '3R':
      return 3;
    default:
      return 2;
  }
}

export function buildStretchedSpringPositions(
  positionsZup: Float32Array,
  stretchRatio: number,
): Float32Array {
  const out = new Float32Array(positionsZup.length);
  for (let i = 0; i < positionsZup.length; i += 3) {
    const x = positionsZup[i]!;
    const rel = x - ATELIER_SPRING_ANCHOR_X;
    out[i] = rel <= 0 ? x : ATELIER_SPRING_ANCHOR_X + rel * stretchRatio;
    out[i + 1] = positionsZup[i + 1]!;
    out[i + 2] = positionsZup[i + 2]!;
  }
  return out;
}

export function buildRotatedPivotBuffers(
  positionsZup: Float32Array,
  normalsZup: Float32Array,
  pivotMeta: ApparatusPivotMetadata,
  angleDeg: number,
): { readonly positions: Float32Array; readonly normals: Float32Array } {
  const [pivX, pivY, pivZ] = pivotMeta.pivot;
  const subX = pivotMeta.localOrigin === 'world' ? pivX : 0;
  const subY = pivotMeta.localOrigin === 'world' ? pivY : 0;
  const subZ = pivotMeta.localOrigin === 'world' ? pivZ : 0;
  const axisSign = pivotMeta.axis === '-Y' ? -1 : 1;
  const thetaRad = (axisSign * (angleDeg - pivotMeta.restAngleDeg) * Math.PI) / 180;
  const cosT = Math.cos(thetaRad);
  const sinT = Math.sin(thetaRad);

  const positions = new Float32Array(positionsZup.length);
  const normals = new Float32Array(normalsZup.length);
  for (let i = 0; i < positionsZup.length; i += 3) {
    const lx = positionsZup[i]! - subX;
    const ly = positionsZup[i + 1]! - subY;
    const lz = positionsZup[i + 2]! - subZ;
    positions[i] = pivX + lx * cosT + lz * sinT;
    positions[i + 1] = pivY + ly;
    positions[i + 2] = pivZ - lx * sinT + lz * cosT;

    const nx = normalsZup[i]!;
    const ny = normalsZup[i + 1]!;
    const nz = normalsZup[i + 2]!;
    normals[i] = nx * cosT + nz * sinT;
    normals[i + 1] = ny;
    normals[i + 2] = -nx * sinT + nz * cosT;
  }
  return { positions, normals };
}

export function buildArticulatedMannequinBuffers(
  positionsZup: Float32Array,
  normalsZup: Float32Array,
  pose: MannequinArticulatedPose,
): { readonly positions: Float32Array; readonly normals: Float32Array } {
  const rollRad = (pose.rollDeg * Math.PI) / 180;
  const cosR = Math.cos(rollRad);
  const sinR = Math.sin(rollRad);

  const theta = (pose.pitchDeg * Math.PI) / 180;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  const positions = new Float32Array(positionsZup.length);
  const normals = new Float32Array(normalsZup.length);
  for (let i = 0; i < positionsZup.length; i += 3) {
    const lx = positionsZup[i]! - ATELIER_MANNEQUIN_PIVOT_X;
    const ly = positionsZup[i + 1]!;
    const lz = positionsZup[i + 2]! - ATELIER_MANNEQUIN_PIVOT_Z;

    const ry = ly * cosR - lz * sinR;
    const rz = ly * sinR + lz * cosR;

    positions[i] = ATELIER_MANNEQUIN_PIVOT_X + lx * cosT + rz * sinT + pose.offsetX;
    positions[i + 1] = ry;
    positions[i + 2] = ATELIER_MANNEQUIN_PIVOT_Z - lx * sinT + rz * cosT + pose.offsetZ;

    const nx = normalsZup[i]!;
    const ny = normalsZup[i + 1]!;
    const nz = normalsZup[i + 2]!;
    const rny = ny * cosR - nz * sinR;
    const rnz = ny * sinR + nz * cosR;

    normals[i] = nx * cosT + rnz * sinT;
    normals[i + 1] = rny;
    normals[i + 2] = -nx * sinT + rnz * cosT;
  }
  return { positions, normals };
}

export function appendDynamicSpringCoilQuads(
  springNode: ApparatusDynamicNode | undefined,
  travelMeters: number,
  springToken: SpringToken,
  out: StudioQuadFace[],
): void {
  if (!springNode) return;
  const stretchRatio = computeSpringStretchRatio(travelMeters);
  const activeCoils = activeCoilCountForToken(springToken);
  const activeBrassRgb: readonly [number, number, number] = [184, 96, 62];
  const passiveSteelRgb: readonly [number, number, number] = [186, 192, 196];

  for (const prim of springNode.primitives) {
    const stretchedPos = buildStretchedSpringPositions(prim.positionsZup, stretchRatio);
    const norm = prim.normalsZup;
    const idx = prim.indices;
    const tc = prim.triangleCount;
    for (let ti = 0; ti < tc; ti += 1) {
      const i0 = idx[ti * 3]! * 3;
      const i1 = idx[ti * 3 + 1]! * 3;
      const i2 = idx[ti * 3 + 2]! * 3;
      const v0: Vec3 = [stretchedPos[i0]!, stretchedPos[i0 + 1]!, stretchedPos[i0 + 2]!];
      const v1: Vec3 = [stretchedPos[i1]!, stretchedPos[i1 + 1]!, stretchedPos[i1 + 2]!];
      const v2: Vec3 = [stretchedPos[i2]!, stretchedPos[i2 + 1]!, stretchedPos[i2 + 2]!];
      const n0: Vec3 = [norm[i0]!, norm[i0 + 1]!, norm[i0 + 2]!];
      const n1: Vec3 = [norm[i1]!, norm[i1 + 1]!, norm[i1 + 2]!];
      const n2: Vec3 = [norm[i2]!, norm[i2 + 1]!, norm[i2 + 2]!];
      const meanAbsY = Math.abs((v0[1] + v1[1] + v2[1]) / 3);
      const isEngaged =
        activeCoils >= 3
          ? meanAbsY <= 0.105
          : activeCoils === 2
            ? meanAbsY >= 0.035 && meanAbsY <= 0.105
            : meanAbsY < 0.035;
      const coilColor = isEngaged ? activeBrassRgb : passiveSteelRgb;
      out.push({
        verts: [v0, v1, v2, v2],
        vNormals: [n0, n1, n2, n2],
        vColors: [coilColor, coilColor, coilColor, coilColor],
        baseRgb: coilColor,
        alpha: 1,
        spec: 0.58,
        materialRole: isEngaged ? 'brass' : 'chrome',
      });
    }
  }
}

export function appendMannequinNodeQuads(
  node: ApparatusDynamicNode | undefined,
  pose: MannequinArticulatedPose,
  out: StudioQuadFace[],
): void {
  if (!node) return;
  const porcelain: readonly [number, number, number] = [238, 233, 224];
  const meridianSage: readonly [number, number, number] = [91, 112, 101];
  for (const prim of node.primitives) {
    const { positions: pos, normals: norm } = buildArticulatedMannequinBuffers(
      prim.positionsZup,
      prim.normalsZup,
      pose,
    );
    const idx = prim.indices;
    const tc = prim.triangleCount;
    const isRing = prim.materialRole === 'gloss';
    const tint = isRing ? meridianSage : porcelain;
    for (let ti = 0; ti < tc; ti += 1) {
      const i0 = idx[ti * 3]! * 3;
      const i1 = idx[ti * 3 + 1]! * 3;
      const i2 = idx[ti * 3 + 2]! * 3;
      const v0: Vec3 = [pos[i0]!, pos[i0 + 1]!, pos[i0 + 2]!];
      const v1: Vec3 = [pos[i1]!, pos[i1 + 1]!, pos[i1 + 2]!];
      const v2: Vec3 = [pos[i2]!, pos[i2 + 1]!, pos[i2 + 2]!];
      const n0: Vec3 = [norm[i0]!, norm[i0 + 1]!, norm[i0 + 2]!];
      const n1: Vec3 = [norm[i1]!, norm[i1 + 1]!, norm[i1 + 2]!];
      const n2: Vec3 = [norm[i2]!, norm[i2 + 1]!, norm[i2 + 2]!];
      out.push({
        verts: [v0, v1, v2, v2],
        vNormals: [n0, n1, n2, n2],
        vColors: [tint, tint, tint, tint],
        baseRgb: tint,
        alpha: 1,
        spec: isRing ? 0.28 : 0.12,
        materialRole: isRing ? 'gloss' : 'skin',
      });
    }
  }
}

export function buildFallbackProceduralQuads(
  apparatus: AtelierMotionViewApparatus,
  carriageMeters: number,
  pedalDeg: number,
  ptbDeg: number,
): StudioQuadFace[] {
  const oak: readonly [number, number, number] = [216, 195, 165];
  const sage: readonly [number, number, number] = [56, 88, 72];
  const steel: readonly [number, number, number] = [196, 202, 206];
  const terracotta: readonly [number, number, number] = [184, 96, 62];

  const boxQuads = (
    cx: number,
    cy: number,
    cz: number,
    hx: number,
    hy: number,
    hz: number,
    rgb: readonly [number, number, number],
  ): StudioQuadFace[] => {
    const x0 = cx - hx;
    const x1 = cx + hx;
    const y0 = cy - hy;
    const y1 = cy + hy;
    const z0 = cz - hz;
    const z1 = cz + hz;
    return [
      {
        verts: [
          [x0, y0, z1],
          [x1, y0, z1],
          [x1, y1, z1],
          [x0, y1, z1],
        ],
        baseRgb: rgb,
        alpha: 1,
        spec: 0.2,
      },
      {
        verts: [
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y0, z1],
          [x0, y0, z1],
        ],
        baseRgb: rgb,
        alpha: 1,
        spec: 0.2,
      },
      {
        verts: [
          [x1, y0, z0],
          [x1, y1, z0],
          [x1, y1, z1],
          [x1, y0, z1],
        ],
        baseRgb: rgb,
        alpha: 1,
        spec: 0.2,
      },
    ];
  };

  if (apparatus === 'chair') {
    const pedalLift01 = Math.max(0, Math.min(1, (18 - pedalDeg) / 38));
    return [
      ...boxQuads(0.1, 0, 0.27, 0.36, 0.3, 0.27, oak),
      ...boxQuads(0.1, 0, 0.57, 0.34, 0.29, 0.03, sage),
      ...boxQuads(-0.24, 0, 0.14 + pedalLift01 * 0.28, 0.18, 0.24, 0.024, steel),
    ];
  }
  if (apparatus === 'cadillac') {
    const ptbRad = (ptbDeg * Math.PI) / 180;
    const barX = -0.62 - 0.52 * Math.sin(ptbRad);
    const barZ = 1.94 - 0.52 * Math.cos(ptbRad);
    return [
      ...boxQuads(0, 0, 0.48, 1.06, 0.38, 0.05, oak),
      ...boxQuads(0, 0, 0.56, 1.02, 0.36, 0.035, sage),
      ...boxQuads(0, 0, 1.96, 1.04, 0.35, 0.025, steel),
      ...boxQuads(barX, 0, barZ, 0.035, 0.32, 0.035, terracotta),
    ];
  }
  if (apparatus === 'spine-corrector') {
    return [
      ...boxQuads(0, 0, 0.045, 0.42, 0.24, 0.045, oak),
      ...boxQuads(0.15, 0, 0.23, 0.26, 0.23, 0.16, sage),
      ...boxQuads(-0.24, 0, 0.14, 0.14, 0.22, 0.05, sage),
    ];
  }
  if (apparatus === 'barrel') {
    return [
      ...boxQuads(0, 0, 0.03, 0.58, 0.31, 0.03, oak),
      ...boxQuads(-0.5, 0, 0.48, 0.04, 0.28, 0.46, oak),
      ...boxQuads(0.24, 0, 0.46, 0.28, 0.29, 0.26, sage),
    ];
  }
  if (apparatus === 'mat') {
    return [...boxQuads(0, 0, 0.018, 0.94, 0.33, 0.018, sage)];
  }
  const springSpan = 0.22 + carriageMeters * 0.44;
  return [
    ...boxQuads(0, 0, 0.28, 1.12, 0.34, 0.06, oak),
    ...boxQuads(-0.92 + springSpan, 0, 0.27, springSpan, 0.12, 0.016, terracotta),
    ...boxQuads(-0.2 + carriageMeters, 0, 0.35, 0.44, 0.3, 0.04, sage),
    ...boxQuads(0.92, 0, 0.48, 0.03, 0.31, 0.14, steel),
  ];
}

export function computeManualMannequinPose(
  apparatus: AtelierMotionViewApparatus,
  travelMeters: number,
): MannequinArticulatedPose {
  const ratio01 = Math.max(0, Math.min(1, travelMeters / 0.56));
  if (apparatus === 'cadillac') {
    return {
      offsetX: Math.round((-0.08 - ratio01 * 0.1) * 1000) / 1000,
      offsetZ: Math.round((0.14 + ratio01 * 0.04) * 1000) / 1000,
      pitchDeg: Math.round((-4 - ratio01 * 22) * 100) / 100,
      rollDeg: 0,
    };
  }
  if (apparatus === 'barrel') {
    return {
      offsetX: Math.round((0.24 + ratio01 * 0.02) * 1000) / 1000,
      offsetZ: Math.round((0.24 + ratio01 * 0.06) * 1000) / 1000,
      pitchDeg: Math.round((14 - ratio01 * 32) * 100) / 100,
      rollDeg: 82,
    };
  }
  if (apparatus === 'spine-corrector') {
    return {
      offsetX: Math.round((0.14 + ratio01 * 0.04) * 1000) / 1000,
      offsetZ: Math.round((-0.05 + ratio01 * 0.06) * 1000) / 1000,
      pitchDeg: Math.round((8 - ratio01 * 30) * 100) / 100,
      rollDeg: 0,
    };
  }
  if (apparatus === 'chair') {
    return {
      offsetX: Math.round((0.02 + ratio01 * 0.06) * 1000) / 1000,
      offsetZ: Math.round((0.14 + ratio01 * 0.22) * 1000) / 1000,
      pitchDeg: Math.round((10 + ratio01 * 18) * 100) / 100,
      rollDeg: 0,
    };
  }
  if (apparatus === 'mat') {
    return {
      offsetX: Math.round((0.02 + ratio01 * 0.03) * 1000) / 1000,
      offsetZ: Math.round((-0.32 + ratio01 * 0.05) * 1000) / 1000,
      pitchDeg: Math.round((-2 - ratio01 * 22) * 100) / 100,
      rollDeg: 0,
    };
  }
  if (apparatus === 'reformer') {
    return {
      offsetX: Math.round(travelMeters * 0.88 * 1000) / 1000,
      offsetZ: 0,
      pitchDeg: 0,
      rollDeg: 0,
    };
  }
  return { offsetX: 0, offsetZ: 0, pitchDeg: 0, rollDeg: 0 };
}

export function packQuadsForSimdTessellation(quads: readonly StudioQuadFace[]): Float32Array {
  const buf = new Float32Array(quads.length * 36);
  for (let qi = 0; qi < quads.length; qi += 1) {
    const q = quads[qi]!;
    const e1x = q.verts[1][0] - q.verts[0][0];
    const e1y = q.verts[1][1] - q.verts[0][1];
    const e1z = q.verts[1][2] - q.verts[0][2];
    const e2x = q.verts[2][0] - q.verts[0][0];
    const e2y = q.verts[2][1] - q.verts[0][1];
    const e2z = q.verts[2][2] - q.verts[0][2];
    const fnx = e1y * e2z - e1z * e2y;
    const fny = e1z * e2x - e1x * e2z;
    const fnz = e1x * e2y - e1y * e2x;
    const fnl = Math.hypot(fnx, fny, fnz) || 1;
    const flatNorm: Vec3 = [fnx / fnl, fny / fnl, fnz / fnl];
    const base = qi * 36;
    for (let vi = 0; vi < 4; vi += 1) {
      const v = q.verts[vi]!;
      const n = q.vNormals?.[vi] ?? flatNorm;
      const c = q.vColors?.[vi] ?? q.baseRgb;
      const off = base + vi * 9;
      buf[off] = v[0];
      buf[off + 1] = v[1];
      buf[off + 2] = v[2];
      buf[off + 3] = n[0];
      buf[off + 4] = n[1];
      buf[off + 5] = n[2];
      buf[off + 6] = c[0];
      buf[off + 7] = c[1];
      buf[off + 8] = c[2];
    }
  }
  return buf;
}

/**
 * Packs `[alpha, roleId, enhancedSpec, emissive]` (`4` floats per base quad) so
 * `atelierComputeWorker` and `studio3dWebgpuRenderer` can stream 4x tessellated
 * vertices straight into `GPUBuffer` without unpacking `StudioQuadFace[]`.
 */
export function packQuadMaterialMetaForSimd(quads: readonly StudioQuadFace[]): Float32Array {
  const meta = new Float32Array(quads.length * 4);
  for (let qi = 0; qi < quads.length; qi += 1) {
    const q = quads[qi]!;
    const off = qi * 4;
    meta[off] = q.alpha;
    meta[off + 1] = resolveGpuRoleIdForQuad(q);
    const spec = Math.min(0.92, (q.spec ?? 0.24) * 1.28 + 0.08);
    meta[off + 2] = packStudioSpecular(spec, q.characterSurface);
    meta[off + 3] = q.emissive ?? 0;
  }
  return meta;
}

export function unpackSimdTessellatedQuads(
  packedOut: Float32Array,
  sourceQuads: readonly StudioQuadFace[],
): StudioQuadFace[] {
  const out: StudioQuadFace[] = [];
  for (let qi = 0; qi < sourceQuads.length; qi += 1) {
    const src = sourceQuads[qi]!;
    const enhancedSpec = Math.min(0.92, (src.spec ?? 0.24) * 1.28 + 0.08);
    for (let sq = 0; sq < 4; sq += 1) {
      const base = (qi * 4 + sq) * 36;
      const readV = (vi: number): Vec3 => [
        packedOut[base + vi * 9]!,
        packedOut[base + vi * 9 + 1]!,
        packedOut[base + vi * 9 + 2]!,
      ];
      const readN = (vi: number): Vec3 => [
        packedOut[base + vi * 9 + 3]!,
        packedOut[base + vi * 9 + 4]!,
        packedOut[base + vi * 9 + 5]!,
      ];
      const readC = (vi: number): readonly [number, number, number] => [
        Math.round(packedOut[base + vi * 9 + 6]!),
        Math.round(packedOut[base + vi * 9 + 7]!),
        Math.round(packedOut[base + vi * 9 + 8]!),
      ];
      const c0 = readC(0);
      const c1 = readC(1);
      const c2 = readC(2);
      const c3 = readC(3);
      out.push({
        verts: [readV(0), readV(1), readV(2), readV(3)],
        vNormals: [readN(0), readN(1), readN(2), readN(3)],
        vColors: [c0, c1, c2, c3],
        baseRgb: c0,
        alpha: src.alpha,
        spec: enhancedSpec,
        materialRole: src.materialRole,
        surfaceFrame: src.surfaceFrame,
        characterSurface: src.characterSurface,
      });
    }
  }
  return out;
}

export function buildContactSoftShadowFloorQuad(
  apparatus: AtelierMotionViewApparatus,
): StudioQuadFace {
  const [hx, hy]: readonly [number, number] =
    apparatus === 'reformer'
      ? [1.34, 0.58]
      : apparatus === 'cadillac'
        ? [1.3, 0.6]
        : apparatus === 'chair'
          ? [0.64, 0.52]
          : apparatus === 'barrel'
            ? [0.84, 0.54]
            : apparatus === 'spine-corrector'
              ? [0.68, 0.46]
              : [1.18, 0.54];
  const z = 0.002;
  const up: Vec3 = [0, 0, 1];
  const shadowTint: readonly [number, number, number] = [34, 42, 37];
  return {
    verts: [
      [-hx, -hy, z],
      [hx, -hy, z],
      [hx, hy, z],
      [-hx, hy, z],
    ],
    vNormals: [up, up, up, up],
    vColors: [shadowTint, shadowTint, shadowTint, shadowTint],
    baseRgb: shadowTint,
    alpha: 0.44,
    spec: 0,
    depthBias: 0.012,
    materialRole: 'floor-shadow',
  };
}

export function buildAtelierTessellationCacheKey(params: {
  readonly apparatus: AtelierMotionViewApparatus;
  readonly springToken: SpringToken;
  readonly travelCm: number;
  readonly pedalDeg: number;
  readonly ptbDeg: number;
  readonly showMannequin: boolean;
  readonly hasGlbAsset: boolean;
}): string {
  return [
    params.apparatus,
    params.springToken,
    params.travelCm,
    params.pedalDeg.toFixed(1),
    params.ptbDeg.toFixed(1),
    params.showMannequin ? 'm1' : 'm0',
    params.hasGlbAsset ? 'glb' : 'proc',
  ].join('|');
}

/**
 * Zero-allocation O(1) cache-key resolver matching `buildViewportMeshPrefetchPayload`
 * so repeated `onPointerEnter` / `onFocus` card hover checks avoid building geometry
 * when `atelierComputeWorker` already holds or is computing the 4x Phong mesh.
 */
export function resolveViewportPrefetchCacheKeyFast(params: {
  readonly exercise?: PilatesExercise | null;
  readonly initialApparatus?: AtelierMotionViewApparatus;
  readonly springOverride?: string;
  readonly customGlbAsset?: ApparatusDynamicAsset | null;
  readonly autoPlay?: boolean;
  readonly elapsedMs?: number;
  readonly showMannequin?: boolean;
}): string {
  const effectiveEx =
    params.exercise && params.springOverride?.trim()
      ? { ...params.exercise, springs: params.springOverride.trim() }
      : (params.exercise ?? null);
  const match = matchExerciseToAtelierMotionProfile(
    effectiveEx,
    params.initialApparatus ?? 'reformer',
  );
  const isKeyframe = params.autoPlay !== false;
  const sample = evaluateAtelierMotionPresetAtMs(
    match.presetId,
    params.elapsedMs ?? ATELIER_AUTOPLAY_INITIAL_SEED_MS,
  );
  const travelCm = isKeyframe ? sample.travelCm : 24;
  const travelMeters = travelCm / 100;
  const ratio01 = Math.max(0, Math.min(1, travelMeters / 0.56));
  const pedalDeg = isKeyframe
    ? sample.pedalDeg
    : Math.round((18 - ratio01 * 38) * 100) / 100;
  const ptbDeg = isKeyframe
    ? sample.ptbDeg
    : Math.round((-18 + ratio01 * 54) * 100) / 100;
  const showMannequin = params.showMannequin ?? true;
  const asset = params.customGlbAsset ?? getCachedAtelierApparatusSuiteGlb();
  return buildAtelierTessellationCacheKey({
    apparatus: match.apparatus,
    springToken: match.springToken,
    travelCm,
    pedalDeg,
    ptbDeg,
    showMannequin,
    hasGlbAsset: Boolean(asset),
  });
}

export function buildViewportMeshPrefetchPayload(params: {
  readonly exercise?: PilatesExercise | null;
  readonly initialApparatus?: AtelierMotionViewApparatus;
  readonly springOverride?: string;
  readonly customGlbAsset?: ApparatusDynamicAsset | null;
  readonly autoPlay?: boolean;
  readonly elapsedMs?: number;
  readonly showMannequin?: boolean;
}): {
  readonly cacheKey: string;
  readonly packedQuadsIn: Float32Array;
  readonly quadMatIn: Float32Array;
  readonly surfaceSpans?: readonly StudioSurfaceSpan[];
  readonly quadCount: number;
} {
  const effectiveEx =
    params.exercise && params.springOverride?.trim()
      ? { ...params.exercise, springs: params.springOverride.trim() }
      : (params.exercise ?? null);
  const match = matchExerciseToAtelierMotionProfile(
    effectiveEx,
    params.initialApparatus ?? 'reformer',
  );
  const isKeyframe = params.autoPlay !== false;
  const sample = evaluateAtelierMotionPresetAtMs(
    match.presetId,
    params.elapsedMs ?? ATELIER_AUTOPLAY_INITIAL_SEED_MS,
  );
  const travelCm = isKeyframe ? sample.travelCm : 24;
  const travelMeters = travelCm / 100;
  const ratio01 = Math.max(0, Math.min(1, travelMeters / 0.56));
  const pedalDeg = isKeyframe
    ? sample.pedalDeg
    : Math.round((18 - ratio01 * 38) * 100) / 100;
  const ptbDeg = isKeyframe
    ? sample.ptbDeg
    : Math.round((-18 + ratio01 * 54) * 100) / 100;
  const showMannequin = params.showMannequin ?? true;
  const pose: MannequinArticulatedPose = isKeyframe
    ? {
        offsetX: sample.mannequinOffsetX,
        offsetZ: sample.mannequinOffsetZ,
        pitchDeg: sample.mannequinPitchDeg,
        rollDeg: sample.mannequinRollDeg,
      }
    : computeManualMannequinPose(match.apparatus, travelMeters);
  const asset = params.customGlbAsset ?? getCachedAtelierApparatusSuiteGlb();
  let builtQuads: StudioQuadFace[];
  if (!asset) {
    builtQuads = buildFallbackProceduralQuads(match.apparatus, travelMeters, pedalDeg, ptbDeg);
  } else {
    const baseApparatus: ApparatusType =
      match.apparatus === 'spine-corrector' ? 'barrel' : match.apparatus;
    builtQuads = buildDynamicApparatusQuads(asset, {
      apparatus: baseApparatus,
      useSpineCorrector: match.apparatus === 'spine-corrector',
      carriageX: travelMeters,
      pedalDeg,
      ptbDeg,
      showPtb: true,
      shader: 'studio-pbr',
    });
    if (match.apparatus === 'reformer') {
      appendDynamicSpringCoilQuads(
        asset.nodes.get('reformer_springs'),
        travelMeters,
        match.springToken,
        builtQuads,
      );
    }
    if (showMannequin) {
      appendMannequinNodeQuads(asset.nodes.get('mannequin_porcelain'), pose, builtQuads);
    }
  }
  const cacheKey = buildAtelierTessellationCacheKey({
    apparatus: match.apparatus,
    springToken: match.springToken,
    travelCm,
    pedalDeg,
    ptbDeg,
    showMannequin,
    hasGlbAsset: Boolean(asset),
  });
  return {
    cacheKey,
    packedQuadsIn: packQuadsForSimdTessellation(builtQuads),
    quadMatIn: packQuadMaterialMetaForSimd(builtQuads),
    surfaceSpans: collectStudioSurfaceSpans(builtQuads),
    quadCount: builtQuads.length,
  };
}

function snapshotToPrefetchExercise(snapshot: MovementSnapshot): PilatesExercise {
  return {
    id: snapshot.id,
    nameKo: snapshot.nameKo,
    nameEn: snapshot.nameEn,
    apparatus: snapshot.apparatus,
    props: [...snapshot.props],
    blockCategory: snapshot.blockCategory,
    spinalPlanes: [...snapshot.spinalPlanes],
    bodyPosition: snapshot.bodyPosition,
    level: snapshot.level,
    defaultDurationMin: snapshot.defaultDurationMin,
    isUnilateral: snapshot.isUnilateral,
    springs: snapshot.springs,
    box: snapshot.box,
    footbar: snapshot.footbar,
    headrest: snapshot.headrest,
    targetMuscles: [...snapshot.targetMuscles],
    breathPattern: snapshot.breathPattern,
    cues: [...snapshot.cues],
    precautions: snapshot.precautions,
    layers: {
      easy: snapshot.layers.easy,
      standard: snapshot.layers.standard,
      hard: snapshot.layers.hard,
    },
    youtube: {
      videoId: '',
      channelName: '',
      videoTitle: snapshot.nameKo,
      startSec: 0,
      url: '',
    },
    favoriteTag: 'none',
  };
}

/**
 * Proactively prefetches the first `maxLeadSteps` (default `2`) non-rest movements'
 * 4x Phong-curved meshes + 16-float-stride WebGPU `GPUBuffer` streams off-thread via
 * `atelierComputeWorker` when hovering/focusing class binder or schedule cards or right
 * before opening the 3D rehearsal modal.
 */
export function prefetchSequenceLeadMeshesOffThread(params: {
  readonly steps: readonly SequenceStep[];
  readonly exercisesById: ReadonlyMap<string, PilatesExercise>;
  readonly maxLeadSteps?: number;
  readonly customGlbAsset?: ApparatusDynamicAsset | null;
}): string[] {
  const cap = Math.max(1, Math.min(4, params.maxLeadSteps ?? 2));
  const scheduledKeys: string[] = [];
  let matchedSteps = 0;

  for (const step of params.steps) {
    if (matchedSteps >= cap) break;
    if (step.kind === 'rest' || (!step.exerciseId && !step.exerciseSnapshot)) {
      continue;
    }
    const exercise =
      params.exercisesById.get(step.exerciseId) ??
      (step.exerciseSnapshot ? snapshotToPrefetchExercise(step.exerciseSnapshot) : undefined);
    if (!exercise) continue;

    matchedSteps += 1;
    const fastKey = resolveViewportPrefetchCacheKeyFast({
      exercise,
      springOverride: step.customSpringOverride,
      customGlbAsset: params.customGlbAsset,
      autoPlay: true,
    });
    if (!scheduledKeys.includes(fastKey)) {
      scheduledKeys.push(fastKey);
    }
    if (hasPrefetchedTessellation(fastKey)) {
      continue;
    }
    const payload = buildViewportMeshPrefetchPayload({
      exercise,
      springOverride: step.customSpringOverride,
      customGlbAsset: params.customGlbAsset,
      autoPlay: true,
    });
    if (payload.quadCount > 0) {
      void prefetchSimdTessellatedMeshOffThread({
        cacheKey: payload.cacheKey,
        packedQuadsIn: payload.packedQuadsIn,
        quadMatIn: payload.quadMatIn,
        surfaceSpans: payload.surfaceSpans,
        quadCount: payload.quadCount,
        curvatureStrength: 0.76,
        aoIntensity: 0.52,
      });
    }
  }

  return scheduledKeys;
}

export interface StaticGpuRigComputePayload {
  readonly staticRigKey: string;
  readonly baseQuadsIn: Float32Array;
  readonly baseQuadMatIn: Float32Array;
  readonly baseQuadCount: number;
  readonly translucentQuads: readonly StudioQuadFace[];
  readonly rotaryPivotX: number;
  readonly rotaryPivotZ: number;
  readonly rotaryRestAngleDeg: number;
  readonly rotaryAxisSign: number;
}

const staticGpuRigPayloadCache = new Map<string, StaticGpuRigComputePayload>();
const MAX_STATIC_GPU_RIG_CACHE_SLOTS = 8;

export function clearStaticGpuRigCacheForTests(): void {
  staticGpuRigPayloadCache.clear();
}

/**
 * Builds and caches a rest-pose 1x base quad + tagged deformation material payload ONCE per
 * `(asset, apparatus, springToken, showMannequin)` so carriage travel, spring coil stretching,
 * porcelain mannequin articulation, and pedal/PTB pivots execute 100% inside WGSL `@compute`
 * with zero CPU per-frame vertex recalculation and zero per-frame base-quad GPUBuffer upload.
 */
export function buildStaticGpuRigComputePayload(params: {
  readonly asset: ApparatusDynamicAsset | null;
  readonly apparatus: AtelierMotionViewApparatus;
  readonly springToken: SpringToken;
  readonly showMannequin: boolean;
}): StaticGpuRigComputePayload {
  const staticRigKey = `rig|${params.apparatus}|${params.springToken}|${params.showMannequin ? 'm1' : 'm0'}|${params.asset ? 'glb' : 'proc'}`;
  const cached = staticGpuRigPayloadCache.get(staticRigKey);
  if (cached) {
    return cached;
  }

  const taggedQuads: StudioQuadFace[] = [];
  const deformTags: number[] = [];
  const translucentQuads: StudioQuadFace[] = [];

  const pushTaggedRange = (quadsSlice: readonly StudioQuadFace[], tag: number) => {
    for (let i = 0; i < quadsSlice.length; i += 1) {
      const q = quadsSlice[i]!;
      if (q.alpha >= 0.995) {
        taggedQuads.push(q);
        deformTags.push(tag);
      } else {
        translucentQuads.push(q);
      }
    }
  };

  let rotaryPivotX = 0;
  let rotaryPivotZ = 0;
  let rotaryRestAngleDeg = 0;
  let rotaryAxisSign = 1;

  if (!params.asset) {
    const procRest = buildFallbackProceduralQuads(params.apparatus, 0, 18, -18);
    for (const q of procRest) {
      const isCarriageOrSpring =
        params.apparatus === 'reformer' && q.verts[0]![2] >= 0.3 && q.verts[0]![0] > -0.95;
      pushTaggedRange(
        [q],
        isCarriageOrSpring ? WGSL_DEFORM_TAG_CARRIAGE_X : WGSL_DEFORM_TAG_STATIC,
      );
    }
  } else {
    const asset = params.asset;
    if (params.apparatus === 'reformer') {
      const carriageOnly = buildDynamicApparatusQuads(asset, {
        apparatus: 'reformer',
        carriageX: 0,
        footbar: 'high',
        shader: 'studio-pbr',
      });
      const carriageShiftedProbe = buildDynamicApparatusQuads(asset, {
        apparatus: 'reformer',
        carriageX: 1,
        footbar: 'high',
        shader: 'studio-pbr',
      });
      for (let qi = 0; qi < carriageOnly.length; qi += 1) {
        const restQ = carriageOnly[qi]!;
        const probeQ = carriageShiftedProbe[qi];
        const movesWithCarriage =
          Boolean(probeQ) && Math.abs(probeQ!.verts[0]![0] - restQ.verts[0]![0] - 1) < 1e-3;
        pushTaggedRange(
          [restQ],
          movesWithCarriage ? WGSL_DEFORM_TAG_CARRIAGE_X : WGSL_DEFORM_TAG_STATIC,
        );
      }
      const restSprings: StudioQuadFace[] = [];
      appendDynamicSpringCoilQuads(
        asset.nodes.get('reformer_springs'),
        0,
        params.springToken,
        restSprings,
      );
      // Compute rest-pose (travel = 0 -> stretchRatio = computeSpringStretchRatio(0) = 1.0) coil quads
      pushTaggedRange(restSprings, WGSL_DEFORM_TAG_SPRING_COIL);
    } else if (params.apparatus === 'chair') {
      const pedalNode = asset.nodes.get('chair_pedal');
      const pedalPivot =
        pedalNode?.pivotMeta ??
        asset.pivots.get('chair_pedal') ??
        DEFAULT_APPARATUS_PIVOTS.chair_pedal!;
      rotaryPivotX = pedalPivot.pivot[0];
      rotaryPivotZ = pedalPivot.pivot[2];
      rotaryRestAngleDeg = pedalPivot.restAngleDeg;
      rotaryAxisSign = pedalPivot.axis === '-Y' ? -1 : 1;

      const restChair = buildDynamicApparatusQuads(asset, {
        apparatus: 'chair',
        pedalDeg: rotaryRestAngleDeg,
        shader: 'studio-pbr',
      });
      const rotatedChairProbe = buildDynamicApparatusQuads(asset, {
        apparatus: 'chair',
        pedalDeg: rotaryRestAngleDeg + 20,
        shader: 'studio-pbr',
      });
      for (let qi = 0; qi < restChair.length; qi += 1) {
        const restQ = restChair[qi]!;
        const probeQ = rotatedChairProbe[qi];
        const movesWithPedal =
          Boolean(probeQ) &&
          (Math.abs(probeQ!.verts[0]![0] - restQ.verts[0]![0]) > 1e-4 ||
            Math.abs(probeQ!.verts[0]![2] - restQ.verts[0]![2]) > 1e-4);
        pushTaggedRange(
          [restQ],
          movesWithPedal ? WGSL_DEFORM_TAG_ROTARY_PIVOT_Y : WGSL_DEFORM_TAG_STATIC,
        );
      }
    } else if (params.apparatus === 'cadillac') {
      const ptbNode = asset.nodes.get('cadillac_ptb');
      const ptbPivot =
        ptbNode?.pivotMeta ??
        asset.pivots.get('cadillac_ptb') ??
        DEFAULT_APPARATUS_PIVOTS.cadillac_ptb!;
      rotaryPivotX = ptbPivot.pivot[0];
      rotaryPivotZ = ptbPivot.pivot[2];
      rotaryRestAngleDeg = ptbPivot.restAngleDeg;
      rotaryAxisSign = ptbPivot.axis === '-Y' ? -1 : 1;

      const restCad = buildDynamicApparatusQuads(asset, {
        apparatus: 'cadillac',
        ptbDeg: rotaryRestAngleDeg,
        showPtb: true,
        shader: 'studio-pbr',
      });
      const rotatedCadProbe = buildDynamicApparatusQuads(asset, {
        apparatus: 'cadillac',
        ptbDeg: rotaryRestAngleDeg + 20,
        showPtb: true,
        shader: 'studio-pbr',
      });
      for (let qi = 0; qi < restCad.length; qi += 1) {
        const restQ = restCad[qi]!;
        const probeQ = rotatedCadProbe[qi];
        const movesWithPtb =
          Boolean(probeQ) &&
          (Math.abs(probeQ!.verts[0]![0] - restQ.verts[0]![0]) > 1e-4 ||
            Math.abs(probeQ!.verts[0]![2] - restQ.verts[0]![2]) > 1e-4);
        pushTaggedRange(
          [restQ],
          movesWithPtb ? WGSL_DEFORM_TAG_ROTARY_PIVOT_Y : WGSL_DEFORM_TAG_STATIC,
        );
      }
    } else {
      const baseApparatus: ApparatusType =
        params.apparatus === 'spine-corrector' ? 'barrel' : params.apparatus;
      const staticBuilt = buildDynamicApparatusQuads(asset, {
        apparatus: baseApparatus,
        useSpineCorrector: params.apparatus === 'spine-corrector',
        shader: 'studio-pbr',
      });
      pushTaggedRange(staticBuilt, WGSL_DEFORM_TAG_STATIC);
    }

    if (params.showMannequin) {
      const restMannequin: StudioQuadFace[] = [];
      appendMannequinNodeQuads(
        asset.nodes.get('mannequin_porcelain'),
        { offsetX: 0, offsetZ: 0, pitchDeg: 0, rollDeg: 0 },
        restMannequin,
      );
      pushTaggedRange(restMannequin, WGSL_DEFORM_TAG_MANNEQUIN);
    }
  }

  const baseQuadsIn = packQuadsForSimdTessellation(taggedQuads);
  const baseQuadMatIn = packQuadMaterialMetaForSimd(taggedQuads);
  for (let qi = 0; qi < taggedQuads.length; qi += 1) {
    const roleId = baseQuadMatIn[qi * 4 + 1]!;
    const tag = deformTags[qi] ?? WGSL_DEFORM_TAG_STATIC;
    baseQuadMatIn[qi * 4 + 1] = roleId + tag * WGSL_DEFORM_TAG_STRIDE;
  }

  const payload: StaticGpuRigComputePayload = {
    staticRigKey,
    baseQuadsIn,
    baseQuadMatIn,
    baseQuadCount: taggedQuads.length,
    translucentQuads,
    rotaryPivotX,
    rotaryPivotZ,
    rotaryRestAngleDeg,
    rotaryAxisSign,
  };

  if (staticGpuRigPayloadCache.size >= MAX_STATIC_GPU_RIG_CACHE_SLOTS) {
    const oldest = staticGpuRigPayloadCache.keys().next().value;
    if (oldest !== undefined) {
      staticGpuRigPayloadCache.delete(oldest);
    }
  }
  staticGpuRigPayloadCache.set(staticRigKey, payload);
  return payload;
}

export function resolveStaticGpuRigKinematics(params: {
  readonly rigPayload: StaticGpuRigComputePayload;
  readonly apparatus: AtelierMotionViewApparatus;
  readonly travelMeters: number;
  readonly springStretchRatio: number;
  readonly pedalDeg: number;
  readonly ptbDeg: number;
  readonly mannequinPose: MannequinArticulatedPose;
}): StudioComputeRigKinematics {
  const baseSpringRatio = Math.max(0.25, computeSpringStretchRatio(0));
  const relativeSpringStretch = params.springStretchRatio / baseSpringRatio;
  const activeAngleDeg =
    params.apparatus === 'chair'
      ? params.pedalDeg
      : params.apparatus === 'cadillac'
        ? params.ptbDeg
        : params.rigPayload.rotaryRestAngleDeg;
  const pivotThetaRad =
    (params.rigPayload.rotaryAxisSign *
      (activeAngleDeg - params.rigPayload.rotaryRestAngleDeg) *
      Math.PI) /
    180;

  return {
    carriageTravelM: params.apparatus === 'reformer' ? params.travelMeters : 0,
    springStretchRatio: params.apparatus === 'reformer' ? relativeSpringStretch : 1,
    springAnchorX: ATELIER_SPRING_ANCHOR_X,
    pivotThetaRad,
    mannequinOffsetX: params.mannequinPose.offsetX,
    mannequinOffsetZ: params.mannequinPose.offsetZ,
    mannequinPitchRad: (params.mannequinPose.pitchDeg * Math.PI) / 180,
    mannequinRollRad: (params.mannequinPose.rollDeg * Math.PI) / 180,
    mannequinPivotX: ATELIER_MANNEQUIN_PIVOT_X,
    mannequinPivotZ: ATELIER_MANNEQUIN_PIVOT_Z,
    rotaryPivotX: params.rigPayload.rotaryPivotX,
    rotaryPivotZ: params.rigPayload.rotaryPivotZ,
  };
}
