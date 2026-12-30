/**
 * Zero-dependency Hardware WebGL2 Studio PBR / SSS / Fresnel Rim Renderer
 * for Pilates Flow Atelier realtime 3D viewport.
 *
 * Features:
 * - Numeric spatial-hash smooth vertex normal welding (zero string-allocation GC churn)
 * - Hardware 24-bit Z-buffer (`DEPTH_TEST`) + MSAA + DPR supersampling
 * - Per-pixel GLSL ES 3.00 3-point atelier lighting:
 *   warm morning sun key + cool-ivory sky fill + camera-tracked champagne backlight Fresnel rim
 * - Dedicated material shaders:
 *   porcelain-peach SSS wrap skin, anisotropic dual-band silk hair, matte velvet athleisure fabric,
 *   satin white-oak grain wood, supple sage leather, studio-env chrome/brass, sparkling eye/lip gloss
 * - Graceful automatic fallback to Canvas2D in headless/jsdom or WebGL2-unavailable environments
 */

import { characterShading, packStudioSpecular } from '../features/studioSurfaces/characterShading';
import { getStudioSurfaceMaps } from '../features/studioSurfaces/studioSurfaceMaps';
import {
  writeStudioCorner, STUDIO_SURFACE_OFFSET, type StudioSurfaceFrame, type StudioSurfaceSpan,
} from '../features/studioSurfaces/studioSurfaceFrame';
import { studioSurfaceGlsl } from '../features/studioSurfaces/surfaceShaders';
import { FLOATS_PER_VERTEX, writePackedStudioVertices } from '../features/studioSurfaces/packSurfaceVertices';

export type Vec3 = readonly [number, number, number];
export type Rgb = readonly [number, number, number];

export type StudioMaterialRole =
  | 'skin'
  | 'hair'
  | 'fabric'
  | 'wood'
  | 'leather'
  | 'chrome'
  | 'brass'
  | 'gloss'
  | 'floor-shadow';

export type StudioWebGLShaderMode =
  | 'studio-pbr'
  | 'studio-ultra-aniso-pbr'
  | 'matte-sculpt'
  | 'biomech-xray'
  | 'game-arena'
  | 'clay-wire';

export interface StudioQuadFace {
  readonly verts: readonly [Vec3, Vec3, Vec3, Vec3];
  readonly vNormals?: readonly [Vec3, Vec3, Vec3, Vec3];
  readonly vColors?: readonly [Rgb, Rgb, Rgb, Rgb];
  /** Optional per-vertex emissive intensity (`[0..1]`) for smooth anatomical heatmap interpolation. */
  readonly vEmissive?: readonly [number, number, number, number];
  readonly cullBackface?: boolean;
  readonly depthBias?: number;
  readonly baseRgb: Rgb;
  readonly alpha: number;
  readonly spec: number;
  readonly shininess?: number;
  readonly emissive?: number;
  readonly materialRole?: StudioMaterialRole;
  /** Optional inverse transform for wood and leather on a moving GLB part. */
  readonly surfaceFrame?: StudioSurfaceFrame;
  /** Distinguish instructor clothing from apparatus textiles without changing material roles. */
  readonly characterSurface?: boolean;
}

export interface StudioRibbonLine {
  readonly pts: readonly Vec3[];
  readonly stroke: string;
  readonly width: number;
  readonly dash?: readonly number[];
  readonly overlay?: boolean;
  readonly depthBias?: number;
}

export interface StudioWebGLCameraParams {
  readonly camPos: Vec3;
  readonly camFwd: Vec3;
  readonly camRight: Vec3;
  readonly camUp: Vec3;
  readonly focal: number;
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
}

export type StudioGpuUploadMode =
  | 'wgsl-compute-tessellation'
  | 'zero-copy-worker-vbo'
  | 'direct-packed-quads'
  | 'welded-quads';

export interface StudioComputeRigKinematics {
  readonly carriageTravelM?: number;
  readonly springStretchRatio?: number;
  readonly springAnchorX?: number;
  readonly pivotThetaRad?: number;
  readonly mannequinOffsetX?: number;
  readonly mannequinOffsetZ?: number;
  readonly mannequinPitchRad?: number;
  readonly mannequinRollRad?: number;
  readonly mannequinPivotX?: number;
  readonly mannequinPivotZ?: number;
  readonly rotaryPivotX?: number;
  readonly rotaryPivotZ?: number;
}

export interface StudioContactShadowKinematics {
  readonly carriageTravelM?: number;
  readonly mannequinPitchRad?: number;
  readonly springStretchDelta?: number;
  readonly mannequinLiftZ?: number;
}

export interface StudioWebGLRenderParams {
  readonly quads: readonly StudioQuadFace[];
  readonly physicalLines?: readonly StudioRibbonLine[];
  /**
   * Compact 1x base quads (`36` floats/quad) + material metadata (`4` floats/quad)
   * dispatched straight into `Studio3DWebGPURenderer`'s WGSL `@compute` 1:4 Phong
   * curved tessellation pass so 4x curved vertices are generated 100% on the GPU.
   */
  readonly computeBaseQuadsIn?: Float32Array;
  readonly computeBaseQuadMatIn?: Float32Array;
  readonly computeBaseQuadCount?: number;
  readonly computeCurvatureStrength?: number;
  readonly computeAoIntensity?: number;
  readonly computeStaticRigKey?: string;
  readonly computeKinematics?: StudioComputeRigKinematics;
  readonly contactShadowKinematics?: StudioContactShadowKinematics;
  /**
   * Zero-copy pre-assembled 16-float-stride (`64` B/vertex) hardware VBO stream
   * transferred from `atelierComputeWorker` (`gpuOpaqueVerticesOut`). Uploaded straight
   * to `GPUBuffer` / WebGL2 `ARRAY_BUFFER` without unpacking `StudioQuadFace[]`.
   */
  readonly prepackedOpaqueVertices?: Float32Array;
  readonly prepackedOpaqueVertexCount?: number;
  readonly prepackedOpaqueTriangles?: number;
  /**
   * Direct 36-float-per-quad SIMD tessellation buffer (`packedQuadsOut`) + 4-float-per-source-quad
   * material metadata (`[alpha, roleId, enhancedSpec, emissive]`) streamed straight into reusable
   * GPU scratch memory without allocating `StudioQuadFace[]`.
   */
  readonly packedTessellatedQuads?: Float32Array;
  readonly packedTessellatedQuadCount?: number;
  readonly packedSourceQuadMeta?: Float32Array;
  readonly packedSurfaceSpans?: readonly StudioSurfaceSpan[];
  readonly camera: StudioWebGLCameraParams;
  readonly keyDir: Vec3;
  readonly fillDir: Vec3;
  readonly shader: StudioWebGLShaderMode;
}

export interface WeldedMeshBuffers {
  readonly opaqueData: Float32Array;
  readonly opaqueVertexCount: number;
  readonly translucentData: Float32Array;
  readonly translucentVertexCount: number;
  readonly weldedVertexBuckets: number;
  readonly totalTriangles: number;
}

export { FLOATS_PER_VERTEX };

const ROLE_TO_ID: Record<StudioMaterialRole, number> = {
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

const SHADER_MODE_TO_ID: Record<StudioWebGLShaderMode, number> = {
  'studio-pbr': 0,
  'biomech-xray': 1,
  'game-arena': 2,
  'clay-wire': 3,
  'matte-sculpt': 4,
  'studio-ultra-aniso-pbr': 5,
};

const NEAR_PLANE = 0.12;
const FAR_PLANE = 24.0;

function resolveRoleId(q: StudioQuadFace): number {
  if (q.materialRole) return ROLE_TO_ID[q.materialRole];
  if (q.spec >= 0.55) {
    return q.baseRgb[0] > q.baseRgb[2] + 35 ? ROLE_TO_ID.brass : ROLE_TO_ID.chrome;
  }
  if (q.spec <= 0.06) return ROLE_TO_ID.fabric;
  return 0;
}

/**
 * Spatial hash key packing quantized 0.5mm coordinates + smooth group into an exact
 * 49-bit IEEE-754 integer (< 2^53) with zero string allocation.
 */
function spatialWeldKey(x: number, y: number, z: number, roleId: number): number {
  const qx = Math.max(0, Math.min(32767, Math.round(x * 2000) + 16384));
  const qy = Math.max(0, Math.min(32767, Math.round(y * 2000) + 16384));
  const qz = Math.max(0, Math.min(32767, Math.round(z * 2000) + 16384));
  return (((roleId & 15) * 32768 + qx) * 32768 + qy) * 32768 + qz;
}

export function parseCssColorToRgb01(stroke: string): readonly [number, number, number, number] {
  const trimmed = stroke.trim();
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      const r = Number.parseInt(hex[0]! + hex[0]!, 16) / 255;
      const g = Number.parseInt(hex[1]! + hex[1]!, 16) / 255;
      const b = Number.parseInt(hex[2]! + hex[2]!, 16) / 255;
      return [r, g, b, 1];
    }
    if (hex.length >= 6) {
      const r = Number.parseInt(hex.slice(0, 2), 16) / 255;
      const g = Number.parseInt(hex.slice(2, 4), 16) / 255;
      const b = Number.parseInt(hex.slice(4, 6), 16) / 255;
      return [r, g, b, 1];
    }
  }
  const rgbaMatch = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(
    trimmed,
  );
  if (rgbaMatch) {
    return [
      Math.max(0, Math.min(1, Number(rgbaMatch[1]) / 255)),
      Math.max(0, Math.min(1, Number(rgbaMatch[2]) / 255)),
      Math.max(0, Math.min(1, Number(rgbaMatch[3]) / 255)),
      rgbaMatch[4] !== undefined ? Math.max(0, Math.min(1, Number(rgbaMatch[4]))) : 1,
    ];
  }
  return [0.35, 0.42, 0.38, 1];
}

/**
 * Reusable zero-GC scratch buffers & O(1)-reset open-addressing spatial hash table
 * for locked 60fps vertex packing and smooth normal welding.
 */
export class MeshPackerScratch {
  opaque = new Float32Array(262144);
  translucent = new Float32Array(65536);

  // Power-of-two flat spatial hash table (zero heap allocations, O(1) generation clear)
  private tableCap = 32768;
  private tableMask = 32767;
  private keys = new Float64Array(32768);
  private stamps = new Uint32Array(32768);
  private nx = new Float32Array(32768);
  private ny = new Float32Array(32768);
  private nz = new Float32Array(32768);
  private gen = 1;
  bucketCount = 0;

  ensureOpaque(minFloats: number): Float32Array {
    if (this.opaque.length < minFloats) {
      let cap = this.opaque.length;
      while (cap < minFloats) cap *= 2;
      const next = new Float32Array(cap);
      next.set(this.opaque);
      this.opaque = next;
    }
    return this.opaque;
  }

  ensureTranslucent(minFloats: number): Float32Array {
    if (this.translucent.length < minFloats) {
      let cap = this.translucent.length;
      while (cap < minFloats) cap *= 2;
      const next = new Float32Array(cap);
      next.set(this.translucent);
      this.translucent = next;
    }
    return this.translucent;
  }

  resetNormals(expectedVertices = 8192): void {
    const needed = Math.max(32768, expectedVertices * 2);
    if (needed > this.tableCap) {
      let cap = this.tableCap;
      while (cap < needed) cap *= 2;
      this.tableCap = cap;
      this.tableMask = cap - 1;
      this.keys = new Float64Array(cap);
      this.stamps = new Uint32Array(cap);
      this.nx = new Float32Array(cap);
      this.ny = new Float32Array(cap);
      this.nz = new Float32Array(cap);
      this.gen = 1;
    } else {
      this.gen += 1;
      if (this.gen >= 0xfffffffe) {
        this.stamps.fill(0);
        this.gen = 1;
      }
    }
    this.bucketCount = 0;
  }

  private hashSlot(key: number): number {
    // Mix low & high bits of the 49-bit integer key into [0..tableMask]
    const lo = key | 0;
    const hi = Math.floor(key / 4294967296) | 0;
    let h = (Math.imul(lo, 0x9e3779b1) ^ Math.imul(hi, 0x85ebca77)) | 0;
    h ^= h >>> 16;
    return h & this.tableMask;
  }

  addNormal(key: number, x: number, y: number, z: number): void {
    const gen = this.gen;
    const mask = this.tableMask;
    const stamps = this.stamps;
    const keys = this.keys;
    let slot = this.hashSlot(key);
    while (stamps[slot] === gen) {
      if (keys[slot] === key) {
        this.nx[slot] = this.nx[slot]! + x;
        this.ny[slot] = this.ny[slot]! + y;
        this.nz[slot] = this.nz[slot]! + z;
        return;
      }
      slot = (slot + 1) & mask;
    }
    stamps[slot] = gen;
    keys[slot] = key;
    this.nx[slot] = x;
    this.ny[slot] = y;
    this.nz[slot] = z;
    this.bucketCount += 1;
  }

  findSlot(key: number): number {
    const gen = this.gen;
    const mask = this.tableMask;
    const stamps = this.stamps;
    const keys = this.keys;
    let slot = this.hashSlot(key);
    while (stamps[slot] === gen) {
      if (keys[slot] === key) return slot;
      slot = (slot + 1) & mask;
    }
    return -1;
  }

  getNx(slot: number): number {
    return this.nx[slot]!;
  }
  getNy(slot: number): number {
    return this.ny[slot]!;
  }
  getNz(slot: number): number {
    return this.nz[slot]!;
  }
}

const DEFAULT_SCRATCH = new MeshPackerScratch();

/**
 * Triangulates `StudioQuadFace[]` and computes area-weighted shared-position smooth welded
 * vertex normals with material-aware crease protection, plus optional camera-billboarded
 * physical 3D ribbon lines (springs, ropes, piping) for true Z-buffered hardware occlusion.
 */
export function triangulateAndWeldQuads(
  quads: readonly StudioQuadFace[],
  options?: {
    readonly physicalLines?: readonly StudioRibbonLine[];
    readonly camera?: StudioWebGLCameraParams;
    readonly scratch?: MeshPackerScratch;
  },
): WeldedMeshBuffers {
  const scratch = options?.scratch ?? DEFAULT_SCRATCH;
  const quadCount = quads.length;
  scratch.resetNormals(quadCount * 2);

  // Pass 1: Accumulate area-weighted smooth normals per spatial vertex bucket & material group
  for (let qi = 0; qi < quadCount; qi++) {
    const q = quads[qi]!;
    // Imported split normals and analytic loft normals already encode intentional creases.
    if (q.vNormals) continue;
    const v0 = q.verts[0];
    const v1 = q.verts[1];
    const v2 = q.verts[2];
    const v3 = q.verts[3];
    const roleId = resolveRoleId(q);

    const e1x = v1[0] - v0[0];
    const e1y = v1[1] - v0[1];
    const e1z = v1[2] - v0[2];
    const e2x = v2[0] - v0[0];
    const e2y = v2[1] - v0[1];
    const e2z = v2[2] - v0[2];
    const cAx = e1y * e2z - e1z * e2y;
    const cAy = e1z * e2x - e1x * e2z;
    const cAz = e1x * e2y - e1y * e2x;

    const e4x = v3[0] - v0[0];
    const e4y = v3[1] - v0[1];
    const e4z = v3[2] - v0[2];
    const cBx = e2y * e4z - e2z * e4y;
    const cBy = e2z * e4x - e2x * e4z;
    const cBz = e2x * e4y - e2y * e4x;

    const qNx = cAx + cBx;
    const qNy = cAy + cBy;
    const qNz = cAz + cBz;
    if (qNx * qNx + qNy * qNy + qNz * qNz > 1e-18) {
      // Weight each distinct corner of the quad symmetrically (1x quad area, zero diagonal 2:1 bias)
      const k0 = spatialWeldKey(v0[0], v0[1], v0[2], roleId);
      const k1 = spatialWeldKey(v1[0], v1[1], v1[2], roleId);
      const k2 = spatialWeldKey(v2[0], v2[1], v2[2], roleId);
      const k3 = spatialWeldKey(v3[0], v3[1], v3[2], roleId);
      scratch.addNormal(k0, qNx, qNy, qNz);
      if (k1 !== k0) scratch.addNormal(k1, qNx, qNy, qNz);
      if (k2 !== k0 && k2 !== k1) scratch.addNormal(k2, qNx, qNy, qNz);
      if (k3 !== k0 && k3 !== k1 && k3 !== k2) scratch.addNormal(k3, qNx, qNy, qNz);
    }
  }

  let opaqueV = 0;
  let transV = 0;
  let totalTriangles = 0;

  const cornerUvU = [0, 1, 1, 0] as const;
  const cornerUvV = [0, 0, 1, 1] as const;

  const pushVertex = (
    translucent: boolean,
    vx: number,
    vy: number,
    vz: number,
    nx: number,
    ny: number,
    nz: number,
    cr: number,
    cg: number,
    cb: number,
    alpha: number,
    roleId: number,
    spec: number,
    emissive: number,
    depthBias: number,
    uvU: number,
    uvV: number,
    surfaceFrame?: StudioSurfaceFrame,
  ) => {
    const baseOffset = (translucent ? transV : opaqueV) * FLOATS_PER_VERTEX;
    const buf = translucent
      ? scratch.ensureTranslucent(baseOffset + FLOATS_PER_VERTEX)
      : scratch.ensureOpaque(baseOffset + FLOATS_PER_VERTEX);
    buf[baseOffset] = vx;
    buf[baseOffset + 1] = vy;
    buf[baseOffset + 2] = vz;
    buf[baseOffset + 3] = nx;
    buf[baseOffset + 4] = ny;
    buf[baseOffset + 5] = nz;
    buf[baseOffset + 6] = cr;
    buf[baseOffset + 7] = cg;
    buf[baseOffset + 8] = cb;
    buf[baseOffset + 9] = alpha;
    buf[baseOffset + 10] = roleId;
    buf[baseOffset + 11] = spec;
    buf[baseOffset + 12] = emissive;
    buf[baseOffset + 13] = depthBias;
    writeStudioCorner(buf, baseOffset + 14, uvU, uvV, vx, vz, surfaceFrame);
    if (translucent) {
      transV += 1;
    } else {
      opaqueV += 1;
    }
  };

  // Pass 2: Emit smooth welded triangles with organic/architectural crease protection
  const cNx = [0, 0, 0, 0];
  const cNy = [0, 0, 0, 0];
  const cNz = [0, 0, 0, 0];

  for (let qi = 0; qi < quadCount; qi++) {
    const q = quads[qi]!;
    const v0 = q.verts[0];
    const v1 = q.verts[1];
    const v2 = q.verts[2];
    const v3 = q.verts[3];
    const roleId = resolveRoleId(q);
    const isOrganic =
      roleId === ROLE_TO_ID.skin ||
      roleId === ROLE_TO_ID.hair ||
      roleId === ROLE_TO_ID.fabric ||
      roleId === ROLE_TO_ID.leather ||
      roleId === ROLE_TO_ID.gloss;
    const creaseDot = isOrganic ? 0.28 : 0.72;

    const e1x = v1[0] - v0[0];
    const e1y = v1[1] - v0[1];
    const e1z = v1[2] - v0[2];
    const e2x = v2[0] - v0[0];
    const e2y = v2[1] - v0[1];
    const e2z = v2[2] - v0[2];
    const e4x = v3[0] - v0[0];
    const e4y = v3[1] - v0[1];
    const e4z = v3[2] - v0[2];

    const cAx = e1y * e2z - e1z * e2y;
    const cAy = e1z * e2x - e1x * e2z;
    const cAz = e1x * e2y - e1y * e2x;
    const cBx = e2y * e4z - e2z * e4y;
    const cBy = e2z * e4x - e2x * e4z;
    const cBz = e2x * e4y - e2y * e4x;

    const hasA = cAx * cAx + cAy * cAy + cAz * cAz > 1e-18;
    const hasB = cBx * cBx + cBy * cBy + cBz * cBz > 1e-18;
    if (!hasA && !hasB) continue;

    let fnX = cAx + cBx;
    let fnY = cAy + cBy;
    let fnZ = cAz + cBz;
    const fnLen = Math.hypot(fnX, fnY, fnZ);
    if (fnLen > 1e-9) {
      fnX /= fnLen;
      fnY /= fnLen;
      fnZ /= fnLen;
    } else {
      fnX = 0;
      fnY = 0;
      fnZ = 1;
    }

    for (let ci = 0; ci < 4; ci++) {
      const v = q.verts[ci]!;
      const authored = q.vNormals?.[ci];
      if (authored) {
        const length = Math.hypot(...authored);
        if (length > 1e-7) {
          cNx[ci] = authored[0] / length;
          cNy[ci] = authored[1] / length;
          cNz[ci] = authored[2] / length;
          continue;
        }
      }
      cNx[ci] = fnX;
      cNy[ci] = fnY;
      cNz[ci] = fnZ;
      const slot = scratch.findSlot(spatialWeldKey(v[0], v[1], v[2], roleId));
      if (slot < 0) continue;
      const ax = scratch.getNx(slot);
      const ay = scratch.getNy(slot);
      const az = scratch.getNz(slot);
      const length = Math.hypot(ax, ay, az);
      if (length > 1e-9 && fnX * ax + fnY * ay + fnZ * az >= creaseDot * length) {
        cNx[ci] = ax / length;
        cNy[ci] = ay / length;
        cNz[ci] = az / length;
      }
    }

    const translucent = q.alpha < 0.995;
    const depthBias = q.depthBias ?? 0;
    const emissive = q.emissive ?? 0;
    const specular = packStudioSpecular(q.spec, q.characterSurface);
    const emitCorner = (ci: 0 | 1 | 2 | 3) => {
      const v = q.verts[ci]!;
      const rgb = q.vColors ? q.vColors[ci]! : q.baseRgb;
      const vEmissive = q.vEmissive ? q.vEmissive[ci]! : emissive;
      pushVertex(
        translucent,
        v[0],
        v[1],
        v[2],
        cNx[ci]!,
        cNy[ci]!,
        cNz[ci]!,
        rgb[0] / 255,
        rgb[1] / 255,
        rgb[2] / 255,
        q.alpha,
        roleId,
        specular,
        vEmissive,
        depthBias,
        cornerUvU[ci]!,
        cornerUvV[ci]!,
        roleId === ROLE_TO_ID.wood || roleId === ROLE_TO_ID.leather ? q.surfaceFrame : undefined,
      );
    };

    if (hasA) {
      emitCorner(0);
      emitCorner(1);
      emitCorner(2);
      totalTriangles += 1;
    }
    if (hasB) {
      emitCorner(0);
      emitCorner(2);
      emitCorner(3);
      totalTriangles += 1;
    }
  }

  // Pass 3: Convert physical 3D lines (springs, ropes, piping) to camera-facing Z-buffered ribbons
  if (options?.physicalLines && options.camera) {
    const { camPos, camFwd, focal } = options.camera;
    for (const ln of options.physicalLines) {
      if (ln.overlay || ln.dash || ln.pts.length < 2) continue;
      const [lr, lg, lb, la] = parseCssColorToRgb01(ln.stroke);
      const translucent = la < 0.995;
      const lineDepthBias = (ln.depthBias ?? 0) - 0.008;
      for (let i = 0; i < ln.pts.length - 1; i++) {
        const a = ln.pts[i]!;
        const b = ln.pts[i + 1]!;
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const dz = b[2] - a[2];
        const segLen = Math.hypot(dx, dy, dz);
        if (segLen < 1e-6) continue;
        const mx = (a[0] + b[0]) * 0.5;
        const my = (a[1] + b[1]) * 0.5;
        const mz = (a[2] + b[2]) * 0.5;
        const rx = mx - camPos[0];
        const ry = my - camPos[1];
        const rz = mz - camPos[2];
        const zCam = rx * camFwd[0] + ry * camFwd[1] + rz * camFwd[2];
        if (zCam <= NEAR_PLANE) continue;
        // View vector from segment toward camera
        let px = dy * -rz - dz * -ry;
        let py = dz * -rx - dx * -rz;
        let pz = dx * -ry - dy * -rx;
        const plen = Math.hypot(px, py, pz);
        if (plen < 1e-6) continue;
        const halfWorld = Math.max(0.0014, (ln.width * 0.46 * zCam) / Math.max(1, focal));
        px = (px / plen) * halfWorld;
        py = (py / plen) * halfWorld;
        pz = (pz / plen) * halfWorld;

        // Outward normal facing camera for crisp ribbon visibility
        const vLen = Math.hypot(rx, ry, rz) || 1;
        const nx = -rx / vLen;
        const ny = -ry / vLen;
        const nz = -rz / vLen;

        const p0x = a[0] - px;
        const p0y = a[1] - py;
        const p0z = a[2] - pz;
        const p1x = a[0] + px;
        const p1y = a[1] + py;
        const p1z = a[2] + pz;
        const p2x = b[0] + px;
        const p2y = b[1] + py;
        const p2z = b[2] + pz;
        const p3x = b[0] - px;
        const p3y = b[1] - py;
        const p3z = b[2] - pz;

        // Role 9 = physical 3D ribbon line (spring/rope/piping)
        pushVertex(translucent, p0x, p0y, p0z, nx, ny, nz, lr, lg, lb, la, 9, 0.2, 0.25, lineDepthBias, 0.5, 0.5);
        pushVertex(translucent, p1x, p1y, p1z, nx, ny, nz, lr, lg, lb, la, 9, 0.2, 0.25, lineDepthBias, 0.5, 0.5);
        pushVertex(translucent, p2x, p2y, p2z, nx, ny, nz, lr, lg, lb, la, 9, 0.2, 0.25, lineDepthBias, 0.5, 0.5);

        pushVertex(translucent, p0x, p0y, p0z, nx, ny, nz, lr, lg, lb, la, 9, 0.2, 0.25, lineDepthBias, 0.5, 0.5);
        pushVertex(translucent, p2x, p2y, p2z, nx, ny, nz, lr, lg, lb, la, 9, 0.2, 0.25, lineDepthBias, 0.5, 0.5);
        pushVertex(translucent, p3x, p3y, p3z, nx, ny, nz, lr, lg, lb, la, 9, 0.2, 0.25, lineDepthBias, 0.5, 0.5);
        totalTriangles += 2;
      }
    }
  }

  return {
    opaqueData: scratch.opaque.subarray(0, opaqueV * FLOATS_PER_VERTEX),
    opaqueVertexCount: opaqueV,
    translucentData: scratch.translucent.subarray(0, transV * FLOATS_PER_VERTEX),
    translucentVertexCount: transV,
    weldedVertexBuckets: scratch.bucketCount,
    totalTriangles,
  };
}

/**
 * Streams a 36-float-per-quad SIMD tessellated `Float32Array` buffer directly into the
 * reusable 16-float-per-vertex (`64`-byte stride) GPU scratch buffer without unpacking
 * `StudioQuadFace[]` objects or running spatial normal hash passes.
 */
export function packSimdTessellatedBufferDirectToGpuScratch(
  packedQuadsOut: Float32Array,
  outQuadCount: number,
  quadMatIn?: Float32Array,
  options?: {
    readonly scratch?: MeshPackerScratch;
    readonly startVertexOffset?: number;
    readonly surfaceSpans?: readonly StudioSurfaceSpan[];
  },
): {
  readonly opaqueData: Float32Array;
  readonly opaqueVertexCount: number;
  readonly addedTriangles: number;
} {
  const scratch = options?.scratch ?? DEFAULT_SCRATCH;
  const startV = Math.max(0, options?.startVertexOffset ?? 0);
  const safeQuads = Math.max(0, Math.min(outQuadCount, Math.floor(packedQuadsOut.length / 36)));
  if (safeQuads === 0) {
    return {
      opaqueData: scratch.opaque.subarray(0, startV * FLOATS_PER_VERTEX),
      opaqueVertexCount: startV,
      addedTriangles: 0,
    };
  }

  const outBuf = scratch.ensureOpaque((startV + safeQuads * 6) * FLOATS_PER_VERTEX);
  const { vertexCount, addedTriangles } = writePackedStudioVertices(
    outBuf, startV, packedQuadsOut, safeQuads, quadMatIn, options?.surfaceSpans,
  );
  return {
    opaqueData: outBuf.subarray(0, vertexCount * FLOATS_PER_VERTEX),
    opaqueVertexCount: vertexCount,
    addedTriangles,
  };
}

export const STUDIO_3D_VERTEX_SHADER = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec4 aMat;
layout(location = 4) in vec3 aExtra;

uniform vec3 uCamPos;
uniform vec3 uCamFwd;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform vec4 uProj;

out vec3 vWorldPos;
out vec3 vNormal;
out vec3 vColor;
out vec4 vMat;
out vec2 vQuadUv;
out vec3 vSurfacePos;

void main() {
  vWorldPos = aPos;
  vNormal = aNormal;
  vColor = aColor;
  vMat = aMat;
  vQuadUv = aExtra.yz;
  vSurfacePos = aPos;
  if (abs(aExtra.y) > 1.5) {
    vQuadUv = step(vec2(0.0), aExtra.yz);
    vSurfacePos.xz = abs(aExtra.yz) - ${STUDIO_SURFACE_OFFSET}.0;
  }

  vec3 rel = aPos - uCamPos;
  float zCam = dot(rel, uCamFwd);
  float xCam = dot(rel, uCamRight);
  float yCam = dot(rel, uCamUp);

  float nearP = uProj.z;
  float farP = uProj.w;
  float clipZ = ((farP + nearP) * zCam - 2.0 * farP * nearP) / (farP - nearP);
  clipZ += aExtra.x * 0.045 * max(0.0, zCam);

  gl_Position = vec4(
    xCam * uProj.x,
    yCam * uProj.y - 0.08 * zCam,
    clipZ,
    zCam
  );
}
`;

function studioFragmentShader(withSurface: boolean): string {
  const character = characterShading('glsl');
  return `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vNormal;
in vec3 vColor;
in vec4 vMat;
in vec2 vQuadUv;
in vec3 vSurfacePos;
${withSurface ? studioSurfaceGlsl : ''}

uniform vec3 uCamPos;
uniform vec3 uCamFwd;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform vec3 uKeyDir;
uniform vec3 uFillDir;
uniform vec4 uShadowKinematics;
uniform int uShaderMode;

out vec4 fragColor;

float dGgx(float NdotH, float roughness) {
  float a = roughness * roughness;
  float a2 = a * a;
  float d = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
  return a2 / max(3.14159265 * d * d, 0.0001);
}

float dAnisotropicGgx(float NdotH, float TdotH, float BdotH, float ax, float ay) {
  float tx = TdotH / max(ax, 0.02);
  float by = BdotH / max(ay, 0.02);
  float d = tx * tx + by * by + NdotH * NdotH;
  return 1.0 / max(3.14159265 * ax * ay * d * d, 0.0001);
}

float gSchlickGgx(float NdotX, float roughness) {
  float r = roughness + 1.0;
  float k = (r * r) * 0.125;
  return NdotX / max(NdotX * (1.0 - k) + k, 0.0005);
}

vec3 fresnelSchlick(float cosTheta, vec3 F0) {
  return F0 + (vec3(1.0) - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}

vec3 ggxSpecular(float NdotV, float NdotL, float NdotH, float VdotH, float roughness, vec3 F0) {
  if (NdotL <= 0.0001 || NdotV <= 0.0001) {
    return vec3(0.0);
  }
  float D = dGgx(NdotH, roughness);
  float G = gSchlickGgx(NdotV, roughness) * gSchlickGgx(NdotL, roughness);
  vec3 F = fresnelSchlick(VdotH, F0);
  float denom = max(4.0 * NdotV * NdotL, 0.004);
  return min((D * G * F / denom) * NdotL, vec3(2.4));
}

vec3 filmicAgxRolloff(vec3 c) {
  vec3 x = max(c, vec3(0.0));
  float luma = dot(x, vec3(0.2126, 0.7152, 0.0722));
  // Soft AgX-inspired purity attenuation on bright highlights above 0.76
  float shoulder = max(luma - 0.76, 0.0);
  float desat = clamp(shoulder * 0.24, 0.0, 0.28);
  vec3 inset = mix(x, vec3(luma), desat);
  // C1-smooth ACES/AgX soft-shoulder highlight rolloff preserving midtone calibration
  vec3 knee = vec3(0.78);
  vec3 head = vec3(0.22);
  vec3 over = max(inset - knee, vec3(0.0));
  vec3 rolled = min(inset, knee) + (head * over) / (head + over);
  return clamp(rolled, 0.0, 1.0);
}

void main() {
  ${withSurface ? 'vec3 texDx = dFdx(vSurfacePos); vec3 texDy = dFdy(vSurfacePos);' : ''}
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorldPos);
  if (dot(N, V) < 0.0) {
    N = -N;
  }

  float NdotV = max(0.0, dot(N, V));
  vec3 keyDir = normalize(uKeyDir);
  vec3 fillDir = normalize(uFillDir);
  // Camera-tracked 3/4 overhead studio backlight rim light for sculptural silhouette separation
  vec3 rimDir = normalize(-uCamFwd * 0.56 + uCamUp * 0.66 - uCamRight * 0.44);
  // Broad camera-side bounce, offset to preserve lateral relief.
  vec3 portraitDir = normalize(-uCamFwd * 0.88 + uCamUp * 0.53 - uCamRight * 0.46);
  float portrait = max(0.0, dot(N, portraitDir));
  vec3 softbox = portrait * vec3(0.97, 1.0, 1.03);
  vec3 softSheen = (portrait * portrait) * softbox;

  float rawNdl = dot(N, keyDir);
  ${character.lighting}
  float diffKey = max(0.0, rawNdl);
  float diffFill = max(0.0, dot(N, fillDir));
  float diffBounce = max(0.0, dot(N, vec3(0.0, 0.0, -1.0))) * 0.11;

  // Enhanced vertical + hemisphere contact ambient occlusion (deeper floor contact soft occlusion in mode 5)
  float zPos = max(0.0, vWorldPos.z);
  float floorAo = mix(uShaderMode == 5 ? 0.64 : 0.76, 1.0, smoothstep(0.0, 0.28, zPos));
  float hemiAo = mix(0.84, 1.0, clamp(N.z * 0.5 + 0.5, 0.0, 1.0));
  float underContact = 1.0 - (1.0 - smoothstep(0.0, 0.32, zPos)) * max(0.0, -N.z) * (uShaderMode == 5 ? 0.34 : 0.22);
  float ao = clamp(floorAo * hemiAo * underContact, uShaderMode == 5 ? 0.54 : 0.62, 1.0);

  vec3 H = normalize(keyDir + V);
  float NdotH = max(0.0, dot(N, H));
  float VdotH = max(0.0, dot(V, H));
  vec3 fillH = normalize(fillDir + V);
  float fillNdotH = max(0.0, dot(N, fillH));
  float fillVdotH = max(0.0, dot(V, fillH));

  float alpha = clamp(vMat.x, 0.0, 1.0);
  int role = int(floor(vMat.y + 0.5));
  float specW = abs(vMat.z);
  float emissive = max(0.0, vMat.w);
  float emissiveLift = emissive * 0.24;
  float bodyEmissiveLift = emissive * 0.08;

  vec3 base = vColor;
  vec3 keyTint = vec3(1.03, 0.99, 0.94);
  vec3 fillTint = vec3(0.91, 0.95, 1.00);
  vec3 bounceTint = vec3(0.98, 0.94, 0.87);

  vec3 col;

  if (role == 10) {
    // Dynamic carriage-travel & mannequin-pitch coupled Ground-plane Contact Soft Shadow (role 10)
    float shadowTravelM = clamp(uShadowKinematics.x, -0.35, 0.75);
    float shadowPitchRad = clamp(uShadowKinematics.y, -1.05, 1.05);
    float shadowStretchDelta = clamp(uShadowKinematics.z, -0.35, 1.25);
    float shadowLiftZ = clamp(uShadowKinematics.w, -0.15, 0.45);
    float absPitch = abs(sin(shadowPitchRad));
    float dynamicShiftX = shadowTravelM * 0.46 + sin(shadowPitchRad) * 0.14;
    vec2 uvCentered = (vQuadUv - vec2(0.5)) * 2.0 - vec2(dynamicShiftX, 0.0);
    vec2 lightShift = -keyDir.xy * (0.14 + max(0.0, shadowLiftZ) * 0.22);
    float majorRadiusScale = clamp(1.0 + shadowTravelM * 0.34 + shadowStretchDelta * 0.12 + absPitch * 0.22, 0.78, 1.58);
    float minorRadiusScale = clamp(1.0 - absPitch * 0.08 + max(0.0, shadowLiftZ) * 0.14, 0.82, 1.28);
    vec2 invRadii = vec2(1.0 / majorRadiusScale, 1.0 / minorRadiusScale);
    float penumbraSpread = 1.0 + max(0.0, shadowLiftZ) * 0.36 + absPitch * 0.12;
    vec2 pUmbra = (uvCentered - lightShift * 0.45) * vec2(1.04, 1.28) * invRadii;
    vec2 pPenumbra = (uvCentered - lightShift) * vec2(0.88, 1.06) * (invRadii / penumbraSpread);
    float liftAtten = clamp(1.0 - max(0.0, shadowLiftZ) * 0.42, 0.62, 1.0);
    float umbra = (1.0 - smoothstep(0.12, 0.68, length(pUmbra))) * 0.62 * liftAtten;
    float penumbra = (1.0 - smoothstep(0.24, 0.98, length(pPenumbra))) * (0.38 + (1.0 - liftAtten) * 0.18);
    float shadowMask = clamp(umbra + penumbra, 0.0, 1.0);
    col = base;
    alpha = clamp(alpha * shadowMask * (uShaderMode == 5 ? 1.18 : 1.0), 0.0, 0.52);
  } else if (role == 9) {
    // Physical 3D springs, ropes & piping ribbons with GGX glint
    float ribSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.28, vec3(0.08)).x;
    float ribShade = 0.76 + diffKey * 0.24 + ribSpec * 0.85;
    col = base * ribShade * mix(0.88, 1.0, ao);
  } else if (uShaderMode == 4) {
    // Zero-texture Matte Architectural Porcelain-Clay Sculpture (zero wireframe noise, pure form & shadow)
    float wrapKey = clamp((rawNdl + 0.34) / 1.34, 0.0, 1.0);
    float fresnel = pow(max(0.0, 1.0 - NdotV), 2.6);
    float backMask = smoothstep(-0.2, 0.85, dot(N, rimDir) * 0.68 + 0.32);
    vec3 rimCol = vec3(0.99, 0.96, 0.90) * fresnel * (0.14 + 0.22 * backMask);
    vec3 softSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.58, vec3(0.028)) * 0.55;
    vec3 diffuse = (vec3(0.46) + wrapKey * 0.44 * keyTint + diffFill * 0.22 * fillTint + diffBounce * bounceTint + vec3(bodyEmissiveLift)) * ao;
    col = base * diffuse + rimCol + softSpec;
  } else if (uShaderMode == 3) {
    // Clay-wire sculptural mode with GGX sheen & anti-aliased quad edges (diagonal suppressed)
    float rim = pow(1.0 - NdotV, 2.5) * 0.20;
    vec3 spec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.44, vec3(0.04)) * max(0.5, specW * 3.0);
    float shade = (0.46 + diffKey * 0.42 + diffFill * 0.22 + diffBounce + rim) * ao;
    col = base * shade + spec;

    vec2 edgeDist = min(vQuadUv, vec2(1.0) - vQuadUv);
    vec2 fw = max(fwidth(vQuadUv), vec2(0.0005));
    vec2 edgeAlpha = vec2(1.0) - smoothstep(vec2(0.0), fw * 1.15, edgeDist);
    float wire = max(edgeAlpha.x, edgeAlpha.y) * 0.22;
    col = mix(col, vec3(0.16, 0.23, 0.20), wire);
  } else if (uShaderMode == 1) {
    // Biomech X-Ray holographic mode
    float rim = pow(1.0 - NdotV, 2.1);
    float shade = (0.42 + diffKey * 0.36 + diffFill * 0.20 + emissiveLift) * ao;
    vec3 holoSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.34, vec3(0.06)) * max(0.4, specW * 2.4);
    col = base * shade + vec3(0.32, 0.92, 0.74) * rim * 0.52 + holoSpec;
    alpha = clamp(alpha + rim * 0.28, 0.18, 0.96);
  } else if (${character.condition}) {
    ${character.shade}
  } else if (role == 1) {
    // The GLB supplies display RGB. Apply a square-root light response before
    // the filmic shoulder, and keep the face legible on the unlit side.
    float wrapKey = clamp((rawNdl + 0.38) / 1.38, 0.0, 1.0);
    float wrapFill = clamp((dot(N, fillDir) + 0.32) / 1.32, 0.0, 1.0);
    float sssShift = (rawNdl + 0.08) * 2.35;
    float scatterBand = exp(-(sssShift * sssShift));
    vec3 sssGlow = vec3(0.98, 0.55, 0.47) * scatterBand * 0.066;
    float fresnel = fresnelSchlick(NdotV, vec3(0.028)).x;
    float backMask = smoothstep(-0.22, 0.85, dot(N, rimDir) * 0.68 + 0.32);
    vec3 rimCol = vec3(1.00, 0.94, 0.87) * (fresnel * 0.30 + pow(max(0.0, 1.0 - NdotV), 2.8) * 0.085) * (0.45 + 0.85 * backMask);
    vec3 dermalSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.47, vec3(0.032)) * (0.62 + min(specW, 0.18) * 2.8)
      + ggxSpecular(NdotV, diffFill, fillNdotH, fillVdotH, 0.54, vec3(0.026)) * 0.35;
    vec3 diffuse = (vec3(0.32 + bodyEmissiveLift) + wrapKey * 0.61 * keyTint + wrapFill * 0.24 * fillTint
      + softbox * 0.44 + diffBounce * bounceTint) * ao;
    col = base * (sqrt(diffuse) + sssGlow) + rimCol + vec3(1.00, 0.96, 0.92) * dermalSpec + softSheen * 0.036;
  } else if (role == 2) {
    // Broad sheen on dark hair keeps the silhouette clear as the model turns.
    float fresnel = fresnelSchlick(NdotV, vec3(0.046)).x;
    float backMask = smoothstep(-0.25, 0.88, dot(N, rimDir) * 0.72 + 0.28);
    vec3 shiftN1 = normalize(N + uCamUp * 0.14);
    vec3 shiftN2 = normalize(N - uCamUp * 0.10);
    float primarySilk = dGgx(max(0.0, dot(shiftN1, H)), 0.29) * fresnel * diffKey * 0.21;
    float secondarySilk = dGgx(max(0.0, dot(shiftN2, H)), 0.46) * fresnel * diffKey * 0.30;
    float fillSilk = dGgx(max(0.0, dot(shiftN1, fillH)), 0.34) * fresnel * diffFill * 0.12;
    vec3 diffuse = (vec3(0.48) + diffKey * 0.52 * keyTint + diffFill * 0.24 * fillTint + diffBounce * bounceTint) * ao;
    vec3 silkHighlight = vec3(0.95, 0.83, 0.73) * min(primarySilk + fillSilk, 0.40) + vec3(0.72, 0.48, 0.34) * min(secondarySilk, 0.27);
    vec3 hairRim = vec3(0.98, 0.90, 0.80) * pow(max(0.0, 1.0 - NdotV), 2.4) * (0.16 + 0.34 * backMask);
    col = base * sqrt(diffuse) + silkHighlight + hairRim + softSheen * vec3(0.076, 0.059, 0.052);
  } else if (role == 3) {
    // Soft directional sheen outlines the shoulder, elbow and knee on dark fabric.
    float fresnel = pow(max(0.0, 1.0 - NdotV), 2.75);
    float backMask = smoothstep(-0.20, 0.85, dot(N, rimDir) * 0.65 + 0.35);
    vec3 velvetSheen = mix(base, vec3(0.84, 0.89, 0.85), 0.42) * fresnel * (0.17 + 0.18 * backMask);
    vec3 microSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.74, vec3(0.025)) * 0.85;
    vec3 diffuse = (vec3(0.31 + bodyEmissiveLift) + diffKey * 0.68 * keyTint + diffFill * 0.26 * fillTint
      + softbox * 0.41 + diffBounce * bounceTint) * ao;
    col = base * sqrt(diffuse) + velvetSheen + vec3(0.88, 0.90, 0.88) * microSpec + softSheen * 0.055;
  } else if (role == 4) {
    // Oak grain and a broad satin reflection on the frame.
    float oak = ${withSurface ? 'sampleStudioSurface(vSurfacePos, texDx, texDy, vec2(0.78, 8.8)).r' : '0.0'};
    float coatRim = fresnelSchlick(NdotV, vec3(0.04)).x * 0.16;
    vec3 baseSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.43 - oak * 0.14, vec3(0.042)) * (0.95 + specW * 1.2);
    vec3 coatSpec = ggxSpecular(NdotV, diffFill, fillNdotH, fillVdotH, 0.32, vec3(0.048)) * 0.31;
    vec3 diffuse = (vec3(0.33 + coatRim + emissiveLift) + diffKey * 0.56 * keyTint + diffFill * 0.24 * fillTint
      + softbox * 0.25 + diffBounce * bounceTint) * ao;
    vec3 grain = vec3(1.0) + oak * vec3(0.36, 0.42, 0.49);
    col = base * grain * sqrt(diffuse) + vec3(0.99, 0.96, 0.90) * (baseSpec + coatSpec);
  } else if (role == 5) {
    // Reuse the cover's fine relief in diffuse and GGX roughness.
    float hide = ${withSurface ? 'sampleStudioSurface(vSurfacePos, texDx, texDy, vec2(1.72, 6.88)).g' : '0.0'};
    float edgeCatch = fresnelSchlick(NdotV, vec3(0.04)).x * 0.22;
    vec3 spec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.53 + hide * 0.22, vec3(0.042)) * (0.90 + min(specW, 0.28) * 1.4);
    vec3 diffuse = (vec3(0.35 + emissiveLift) + diffKey * 0.53 * keyTint + diffFill * 0.24 * fillTint
      + softbox * 0.26 + diffBounce * bounceTint) * ao;
    col = base * sqrt(diffuse) * (1.0 + hide * 0.45) + vec3(0.68, 0.74, 0.69) * edgeCatch
      + vec3(0.94, 0.95, 0.92) * spec + softSheen * 0.028;
  } else if (role == 6 || role == 7) {
    // Brushed Chrome (6) & Satin Champagne Brass (7) with Conductor GGX + Ward-GGX Anisotropic Coil Highlight
    vec3 refl = reflect(-V, N);
    float skyT = clamp(N.z * 0.55 + refl.z * 0.45, -1.0, 1.0);
    vec3 envCol = skyT >= 0.0
      ? mix(vec3(0.84, 0.82, 0.79), vec3(0.99, 0.97, 0.94), skyT)
      : mix(vec3(0.84, 0.82, 0.79), vec3(0.54, 0.52, 0.48), -skyT);
    vec3 metalF0 = clamp(base * 1.05, vec3(0.55), vec3(1.0));
    float metalRough = role == 7 ? 0.25 : 0.22;
    vec3 keyMetal = ggxSpecular(NdotV, diffKey, NdotH, VdotH, metalRough, metalF0) * 0.34;
    vec3 fillMetal = ggxSpecular(NdotV, diffFill, fillNdotH, fillVdotH, metalRough + 0.06, metalF0) * 0.14;
    vec3 fEnv = fresnelSchlick(NdotV, metalF0);
    float dirBoost = (0.64 + diffKey * 0.36 + diffFill * 0.18) * ao;
    vec3 metalSpecTint = role == 7 ? vec3(1.00, 0.93, 0.76) : vec3(0.97, 0.98, 1.00);
    vec3 anisoAdd = vec3(0.0);
    if (uShaderMode == 5 && diffKey > 0.0001 && NdotV > 0.0001) {
      vec3 coilAxis = abs(N.x) < 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
      vec3 T = normalize(cross(coilAxis, N));
      vec3 B = cross(N, T);
      float ax = role == 7 ? 0.085 : 0.11;
      float ay = role == 7 ? 0.34 : 0.28;
      float dAniso = dAnisotropicGgx(NdotH, dot(T, H), dot(B, H), ax, ay);
      float gAniso = gSchlickGgx(NdotV, 0.22) * gSchlickGgx(diffKey, 0.22);
      vec3 fAniso = fresnelSchlick(VdotH, metalF0);
      vec3 anisoSpec = min((dAniso * gAniso * fAniso / max(4.0 * NdotV * diffKey, 0.004)) * diffKey, vec3(2.8));
      vec3 coilSheenTint = role == 7 ? vec3(1.00, 0.88, 0.64) : vec3(0.95, 0.98, 1.00);
      anisoAdd = coilSheenTint * anisoSpec * (role == 7 ? 0.42 : 0.28);
    }
    col = (base / 0.92) * envCol * dirBoost + fEnv * envCol * 0.16 * ao + metalSpecTint * (keyMetal + fillMetal) + anisoAdd;
  } else if (role == 8) {
    // Glossy Eye Iris, Catchlight Pearls & Hydrated MLBB Rose Lips with Crisp Clearcoat GGX
    vec3 sparkle = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.12, vec3(0.055)) * 0.48
      + ggxSpecular(NdotV, diffFill, fillNdotH, fillVdotH, 0.16, vec3(0.05)) * 0.18;
    float rim = fresnelSchlick(NdotV, vec3(0.05)).x * 0.18;
    vec3 diffuse = (vec3(0.52) + diffKey * 0.40 * keyTint + diffFill * 0.22 * fillTint + vec3(emissiveLift)) * ao;
    col = base * diffuse + vec3(1.0, 0.98, 0.95) * (sparkle + vec3(rim));
  } else {
    float rim = fresnelSchlick(NdotV, vec3(0.04)).x * 0.18;
    vec3 spec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.40, vec3(0.04)) * max(0.4, specW * 2.5);
    vec3 diffuse = (vec3(0.45) + diffKey * 0.43 * keyTint + diffFill * 0.21 * fillTint + diffBounce * bounceTint + vec3(rim + emissiveLift)) * ao;
    col = base * diffuse + vec3(0.96, 0.95, 0.92) * spec;
  }

  if (emissive > 0.05 && (role == 1 || role == 3)) {
    // Fresnel-contoured warm botanical terracotta-gold anatomical rim & gentle subsurface lift
    float anatMask = smoothstep(0.05, 0.14, emissive);
    float anatFresnel = pow(max(0.0001, 1.0 - max(dot(N, V), 0.0)), 1.8);
    float anatActivation = emissive * (0.38 + 0.62 * anatFresnel) * anatMask;
    vec3 anatTerracotta = vec3(0.92, 0.48, 0.28) * anatActivation;
    col += anatTerracotta * 0.78 + base * vec3(0.96, 0.56, 0.34) * (emissive * 0.24 * anatMask);
  }

  if (uShaderMode == 2) {
    // Game-arena emerald rim accent
    float arenaRim = pow(1.0 - NdotV, 2.4) * 0.26;
    col += vec3(0.18, 0.78, 0.58) * arenaRim;
  }

  // Soft ACES/AgX-inspired filmic highlight rolloff for creamy, non-clipping studio luminance
  col = filmicAgxRolloff(col);

  // Premultiplied alpha output for clean Canvas2D drawImage compositing
  fragColor = vec4(col * alpha, alpha);
}
`;

}
export const STUDIO_3D_FRAGMENT_SHADER = studioFragmentShader(true);

interface ProgramUniforms {
  readonly uCamPos: WebGLUniformLocation | null;
  readonly uCamFwd: WebGLUniformLocation | null;
  readonly uCamRight: WebGLUniformLocation | null;
  readonly uCamUp: WebGLUniformLocation | null;
  readonly uProj: WebGLUniformLocation | null;
  readonly uKeyDir: WebGLUniformLocation | null;
  readonly uFillDir: WebGLUniformLocation | null;
  readonly uShadowKinematics: WebGLUniformLocation | null;
  readonly uShaderMode: WebGLUniformLocation | null;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  try {
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  } catch {
    // Sandboxed or partial implementations may reject a shader synchronously.
  }
  gl.deleteShader(shader);
  return null;
}

function linkProgram(gl: WebGL2RenderingContext, source: string): WebGLProgram | null {
  const vert = compileShader(gl, gl.VERTEX_SHADER, STUDIO_3D_VERTEX_SHADER);
  if (!vert) return null;
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, source);
  let program: WebGLProgram | null = null;
  try {
    if (!frag) return null;
    program = gl.createProgram();
    if (!program) return null;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  } catch {
    // The caller can retry the smaller sampler-free fragment program.
  } finally {
    gl.deleteShader(vert);
    if (frag) gl.deleteShader(frag);
  }
  if (program) gl.deleteProgram(program);
  return null;
}

function uploadStudioSurface(gl: WebGL2RenderingContext): WebGLTexture | null {
  if (typeof gl.createTexture !== 'function' || typeof gl.texImage2D !== 'function') return null;
  let texture: WebGLTexture | null = null;
  try {
    const levels = getStudioSurfaceMaps();
    texture = gl.createTexture();
    if (!texture) return null;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const alignment = gl.getParameter(gl.UNPACK_ALIGNMENT);
    try {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      for (const [level, { width, height, data }] of levels.entries()) {
        gl.texImage2D(gl.TEXTURE_2D, level, gl.RG8, width, height, 0, gl.RG, gl.UNSIGNED_BYTE, data);
      }
    } finally {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, alignment);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
    // Once at setup only, never force a driver round-trip from the render loop.
    if (gl.getError() === gl.NO_ERROR) return texture;
  } catch {
    // Texture allocation or upload is optional, including when atob is unavailable.
  }
  if (texture) gl.deleteTexture?.(texture);
  return null;
}

interface GlResources {
  readonly program: WebGLProgram;
  readonly vao: WebGLVertexArrayObject | null;
  readonly vbo: WebGLBuffer;
  readonly uniforms: ProgramUniforms;
  readonly surface: WebGLTexture | null;
}

function createGlResources(gl: WebGL2RenderingContext): GlResources | null {
  let surface = uploadStudioSurface(gl);
  let program = surface ? linkProgram(gl, STUDIO_3D_FRAGMENT_SHADER) : null;
  if (surface && !program) {
    gl.deleteTexture(surface);
    surface = null;
  }
  program ??= linkProgram(gl, studioFragmentShader(false));
  if (!program) return null;
  const vbo = gl.createBuffer();
  if (!vbo) {
    gl.deleteProgram(program);
    if (surface) gl.deleteTexture(surface);
    return null;
  }
  if (surface) {
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, 'uStudioSurface'), 0);
  }
  const vao = typeof gl.createVertexArray === 'function' ? gl.createVertexArray() : null;
  if (vao) gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);

  const stride = FLOATS_PER_VERTEX * 4;
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 24);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 36);
  gl.enableVertexAttribArray(4);
  gl.vertexAttribPointer(4, 3, gl.FLOAT, false, stride, 52);

  if (vao) gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  const uniforms: ProgramUniforms = {
    uCamPos: gl.getUniformLocation(program, 'uCamPos'),
    uCamFwd: gl.getUniformLocation(program, 'uCamFwd'),
    uCamRight: gl.getUniformLocation(program, 'uCamRight'),
    uCamUp: gl.getUniformLocation(program, 'uCamUp'),
    uProj: gl.getUniformLocation(program, 'uProj'),
    uKeyDir: gl.getUniformLocation(program, 'uKeyDir'),
    uFillDir: gl.getUniformLocation(program, 'uFillDir'),
    uShadowKinematics: gl.getUniformLocation(program, 'uShadowKinematics'),
    uShaderMode: gl.getUniformLocation(program, 'uShaderMode'),
  };
  return { program, vao, vbo, uniforms, surface };
}

export type Studio3DRenderBackend = 'webgpu' | 'webgl2' | 'canvas2d';

export interface Studio3DGpuRenderer {
  readonly backend: 'webgpu' | 'webgl2';
  readonly canvas: HTMLCanvasElement;
  isAvailable(): boolean;
  render(params: StudioWebGLRenderParams): {
    readonly ok: boolean;
    readonly triangles: number;
    readonly pixelWidth: number;
    readonly pixelHeight: number;
  };
  dispose(): void;
}

export class Studio3DWebGL2Renderer implements Studio3DGpuRenderer {
  readonly backend = 'webgl2' as const;
  readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private resources: GlResources;
  private readonly scratch = new MeshPackerScratch();
  private disposed = false;
  private contextLost = false;
  private vboCapacityBytes = 0;
  private lastUploadMode: StudioGpuUploadMode = 'welded-quads';

  getLastUploadMode(): StudioGpuUploadMode {
    return this.lastUploadMode;
  }

  private constructor(
    canvas: HTMLCanvasElement,
    gl: WebGL2RenderingContext,
    resources: GlResources,
  ) {
    this.canvas = canvas;
    this.gl = gl;
    this.resources = resources;
    canvas.addEventListener?.('webglcontextlost', this.onContextLost);
    canvas.addEventListener?.('webglcontextrestored', this.onContextRestored);
  }

  private readonly onContextLost = (event: Event) => {
    event.preventDefault();
    this.contextLost = true;
  };

  private readonly onContextRestored = () => {
    if (this.disposed || !this.contextLost) return;
    // A restored context invalidates every old handle, including the VAO.
    const resources = createGlResources(this.gl);
    if (!resources) return;
    this.resources = resources;
    this.vboCapacityBytes = 0;
    this.contextLost = false;
  };

  hasSurfaceDetail(): boolean {
    return this.isAvailable() && this.resources.surface !== null;
  }

  /**
   * Attempts to initialize a hardware WebGL2 renderer on the provided (or an unmounted offscreen)
   * canvas. Returns `null` cleanly when WebGL2 is unavailable (e.g. jsdom tests or legacy GPUs).
   */
  static create(targetCanvas?: HTMLCanvasElement): Studio3DWebGL2Renderer | null {
    if (
      !targetCanvas &&
      (typeof document === 'undefined' || typeof document.createElement !== 'function')
    ) {
      return null;
    }
    const canvas = targetCanvas ?? document.createElement('canvas');
    if (typeof canvas.getContext !== 'function') return null;
    if (
      !targetCanvas &&
      typeof navigator !== 'undefined' &&
      /jsdom/i.test(navigator.userAgent) &&
      !('mock' in canvas.getContext)
    ) {
      return null;
    }

    let gl: WebGL2RenderingContext | null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
        depth: true,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return null;
    }
    if (
      !gl ||
      typeof gl.createShader !== 'function' ||
      typeof gl.createProgram !== 'function' ||
      typeof gl.createBuffer !== 'function'
    ) {
      return null;
    }

    const resources = createGlResources(gl);
    return resources ? new Studio3DWebGL2Renderer(canvas, gl, resources) : null;
  }

  isAvailable(): boolean {
    if (this.disposed || this.contextLost) return false;
    if (typeof this.gl.isContextLost === 'function' && this.gl.isContextLost()) {
      return false;
    }
    return true;
  }

  private uploadBuffer(data: Float32Array): void {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.resources.vbo);
    if (data.byteLength > this.vboCapacityBytes) {
      this.vboCapacityBytes = Math.max(data.byteLength, this.vboCapacityBytes * 2);
      gl.bufferData(gl.ARRAY_BUFFER, this.vboCapacityBytes, gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
  }

  render(params: StudioWebGLRenderParams): {
    readonly ok: boolean;
    readonly triangles: number;
    readonly pixelWidth: number;
    readonly pixelHeight: number;
  } {
    if (!this.isAvailable()) {
      return { ok: false, triangles: 0, pixelWidth: 0, pixelHeight: 0 };
    }
    const { camera, quads, physicalLines, keyDir, fillDir, shader } = params;
    const clampedDpr = Math.max(1, Math.min(2.5, camera.dpr || 1));
    const pixelWidth = Math.max(1, Math.round(camera.width * clampedDpr));
    const pixelHeight = Math.max(1, Math.round(camera.height * clampedDpr));

    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }

    const hasAuxQuads = quads.length > 0 || Boolean(physicalLines && physicalLines.length > 0);
    const auxPacked = hasAuxQuads
      ? triangulateAndWeldQuads(quads, {
          physicalLines,
          camera,
          scratch: this.scratch,
        })
      : {
          opaqueData: this.scratch.opaque.subarray(0, 0),
          opaqueVertexCount: 0,
          translucentData: this.scratch.translucent.subarray(0, 0),
          translucentVertexCount: 0,
          weldedVertexBuckets: 0,
          totalTriangles: 0,
        };

    let directWorkerOpaque: Float32Array | null = null;
    let directWorkerVertexCount = 0;
    let totalTriangles = auxPacked.totalTriangles;
    let opaqueDataToUpload = auxPacked.opaqueData;
    let opaqueVertexCountToDraw = auxPacked.opaqueVertexCount;

    if (params.prepackedOpaqueVertices && (params.prepackedOpaqueVertexCount ?? 0) > 0) {
      this.lastUploadMode = 'zero-copy-worker-vbo';
      directWorkerVertexCount = Math.min(
        params.prepackedOpaqueVertexCount!,
        Math.floor(params.prepackedOpaqueVertices.length / FLOATS_PER_VERTEX),
      );
      const directFloats = directWorkerVertexCount * FLOATS_PER_VERTEX;
      directWorkerOpaque =
        params.prepackedOpaqueVertices.length === directFloats
          ? params.prepackedOpaqueVertices
          : params.prepackedOpaqueVertices.subarray(0, directFloats);
      totalTriangles += params.prepackedOpaqueTriangles ?? Math.floor(directWorkerVertexCount / 3);
    } else if (params.packedTessellatedQuads && (params.packedTessellatedQuadCount ?? 0) > 0) {
      this.lastUploadMode = 'direct-packed-quads';
      const streamed = packSimdTessellatedBufferDirectToGpuScratch(
        params.packedTessellatedQuads,
        params.packedTessellatedQuadCount!,
        params.packedSourceQuadMeta,
        {
          scratch: this.scratch,
          startVertexOffset: auxPacked.opaqueVertexCount,
          surfaceSpans: params.packedSurfaceSpans,
        },
      );
      opaqueDataToUpload = streamed.opaqueData;
      opaqueVertexCountToDraw = streamed.opaqueVertexCount;
      totalTriangles += streamed.addedTriangles;
    } else {
      this.lastUploadMode = 'welded-quads';
    }

    const gl = this.gl;
    gl.viewport(0, 0, pixelWidth, pixelHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(1.0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);

    const { program, vao, uniforms, surface } = this.resources;
    gl.useProgram(program);
    if (surface) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, surface);
    }
    if (vao) {
      gl.bindVertexArray(vao);
    }

    gl.uniform3f(uniforms.uCamPos, camera.camPos[0], camera.camPos[1], camera.camPos[2]);
    gl.uniform3f(uniforms.uCamFwd, camera.camFwd[0], camera.camFwd[1], camera.camFwd[2]);
    gl.uniform3f(
      uniforms.uCamRight,
      camera.camRight[0],
      camera.camRight[1],
      camera.camRight[2],
    );
    gl.uniform3f(uniforms.uCamUp, camera.camUp[0], camera.camUp[1], camera.camUp[2]);
    gl.uniform4f(
      uniforms.uProj,
      (2 * camera.focal) / Math.max(1, camera.width),
      (2 * camera.focal) / Math.max(1, camera.height),
      NEAR_PLANE,
      FAR_PLANE,
    );
    gl.uniform3f(uniforms.uKeyDir, keyDir[0], keyDir[1], keyDir[2]);
    gl.uniform3f(uniforms.uFillDir, fillDir[0], fillDir[1], fillDir[2]);
    const shadowKin = params.contactShadowKinematics;
    const fallbackKin = params.computeKinematics;
    gl.uniform4f(
      uniforms.uShadowKinematics,
      shadowKin?.carriageTravelM ?? fallbackKin?.carriageTravelM ?? 0,
      shadowKin?.mannequinPitchRad ?? fallbackKin?.mannequinPitchRad ?? 0,
      shadowKin?.springStretchDelta ??
        (typeof fallbackKin?.springStretchRatio === 'number'
          ? fallbackKin.springStretchRatio - 1
          : 0),
      shadowKin?.mannequinLiftZ ?? fallbackKin?.mannequinOffsetZ ?? 0,
    );
    gl.uniform1i(uniforms.uShaderMode, SHADER_MODE_TO_ID[shader]);

    // Pass 1: Opaque geometry with hardware depth writes (zero-copy direct upload when prepacked)
    if (directWorkerOpaque && directWorkerVertexCount > 0) {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      this.uploadBuffer(directWorkerOpaque);
      gl.drawArrays(gl.TRIANGLES, 0, directWorkerVertexCount);
    }
    if (opaqueVertexCountToDraw > 0) {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      this.uploadBuffer(opaqueDataToUpload);
      gl.drawArrays(gl.TRIANGLES, 0, opaqueVertexCountToDraw);
    }

    // Pass 2: Translucent geometry (X-Ray / contact soft shadow) with premultiplied alpha blending
    if (auxPacked.translucentVertexCount > 0) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      this.uploadBuffer(auxPacked.translucentData);
      gl.drawArrays(gl.TRIANGLES, 0, auxPacked.translucentVertexCount);
      gl.depthMask(true);
    }

    if (vao) gl.bindVertexArray(null);

    return {
      ok: true,
      triangles: totalTriangles,
      pixelWidth,
      pixelHeight,
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener?.('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener?.('webglcontextrestored', this.onContextRestored);
    const gl = this.gl;
    const { vao, vbo, program, surface } = this.resources;
    try {
      if (surface) gl.deleteTexture(surface);
      if (vao && typeof gl.deleteVertexArray === 'function') {
        gl.deleteVertexArray(vao);
      }
      gl.deleteBuffer(vbo);
      gl.deleteProgram(program);
    } catch {
      // Context may already be lost during unmount teardown
    }
    this.canvas.width = 0;
    this.canvas.height = 0;
  }
}

let sharedOffscreenRenderer: Studio3DWebGL2Renderer | null | undefined;

/**
 * Lazily provides a shared offscreen WebGL2 renderer for direct `renderRealtimeStudio3DFrame`
 * callers (such as `LiveStageKinematicDiagram`) while returning `null` in non-WebGL2 environments.
 */
export function getSharedStudio3DWebGL2Renderer(): Studio3DWebGL2Renderer | null {
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    return null;
  }
  if (sharedOffscreenRenderer === undefined) {
    sharedOffscreenRenderer = Studio3DWebGL2Renderer.create();
  }
  if (sharedOffscreenRenderer && !sharedOffscreenRenderer.isAvailable()) {
    sharedOffscreenRenderer.dispose();
    sharedOffscreenRenderer = Studio3DWebGL2Renderer.create();
  }
  return sharedOffscreenRenderer;
}

export function resetSharedStudio3DWebGL2RendererForTests(): void {
  if (sharedOffscreenRenderer) {
    sharedOffscreenRenderer.dispose();
  }
  sharedOffscreenRenderer = undefined;
}
