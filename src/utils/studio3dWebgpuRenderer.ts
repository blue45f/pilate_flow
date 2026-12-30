/**
 * Zero-dependency Hardware WebGPU Studio PBR / SSS / Fresnel Rim Renderer
 * (Priority 1 backend for Pilates Flow Atelier realtime 3D viewport).
 *
 * Rendering Priority Pipeline:
 *   1. WebGPU (`navigator.gpu` + WGSL `@compute` 1:4 Phong Tessellation + PBR/SSS/Rim + 4x MSAA + `depth24plus`)
 *   2. WebGL2 (`Studio3DWebGL2Renderer`) — fallback for browsers without WebGPU
 *   3. Canvas 2D — safe fallback for jsdom/headless tests & software-only devices
 *
 * Declares minimal self-contained WebGPU TypeScript interfaces so `@webgpu/types`
 * is not required and `tsc --noEmit` / `eslint` remain 0-error clean.
 */

import { characterShading } from '../features/studioSurfaces/characterShading';
import { getStudioSurfaceMaps } from '../features/studioSurfaces/studioSurfaceMaps';
import { STUDIO_SURFACE_OFFSET } from '../features/studioSurfaces/studioSurfaceFrame';
import { studioSurfaceWgsl } from '../features/studioSurfaces/surfaceShaders';
import {
  FLOATS_PER_VERTEX,
  MeshPackerScratch,
  Studio3DWebGL2Renderer,
  packSimdTessellatedBufferDirectToGpuScratch,
  triangulateAndWeldQuads,
  type Studio3DGpuRenderer,
  type Studio3DRenderBackend,
  type StudioComputeRigKinematics,
  type StudioContactShadowKinematics,
  type StudioGpuUploadMode,
  type StudioQuadFace,
  type StudioWebGLRenderParams,
  type StudioWebGLShaderMode,
} from './studio3dWebgl2Renderer';

// Standard WebGPU bitflag constants (spec-defined values; no global dependency required)
const GPU_BUFFER_USAGE_COPY_DST = 0x0008;
const GPU_BUFFER_USAGE_VERTEX = 0x0020;
const GPU_BUFFER_USAGE_UNIFORM = 0x0040;
const GPU_BUFFER_USAGE_STORAGE = 0x0080;
const GPU_TEXTURE_USAGE_COPY_SRC = 0x0001;
const GPU_TEXTURE_USAGE_COPY_DST = 0x0002;
const GPU_TEXTURE_USAGE_TEXTURE_BINDING = 0x0004;
const GPU_TEXTURE_USAGE_RENDER_ATTACHMENT = 0x0010;

export const WGSL_COMPUTE_WORKGROUP_SIZE = 64;
export const WGSL_DEFORM_TAG_STATIC = 0;
export const WGSL_DEFORM_TAG_CARRIAGE_X = 1;
export const WGSL_DEFORM_TAG_SPRING_COIL = 2;
export const WGSL_DEFORM_TAG_MANNEQUIN = 3;
export const WGSL_DEFORM_TAG_ROTARY_PIVOT_Y = 4;
export const WGSL_DEFORM_TAG_STRIDE = 32;
const VERTICES_PER_TESSELLATED_QUAD = 24; // 4 sub-quads * 2 triangles * 3 vertices
const COMPUTE_PARAMS_BYTES = 64; // 16 x 32-bit uniform slots (4 x 16B aligned rows: tess params + live rig kinematics)

export interface MinimalGPUAdapter {
  requestDevice(descriptor?: Record<string, unknown>): Promise<MinimalGPUDevice>;
}

export interface MinimalGPUDeviceLostInfo {
  readonly reason?: string;
  readonly message?: string;
}

export interface MinimalGPUBuffer {
  destroy(): void;
}

export interface MinimalGPUTextureView {
  readonly label?: string;
}

export interface MinimalGPUTexture {
  createView(): MinimalGPUTextureView;
  destroy(): void;
}

export interface MinimalGPUShaderModule {
  readonly label?: string;
}

export interface MinimalGPUBindGroupLayout {
  readonly label?: string;
}

export interface MinimalGPUBindGroup {
  readonly label?: string;
}

export interface MinimalGPURenderPipeline {
  getBindGroupLayout(index: number): MinimalGPUBindGroupLayout;
}

export interface MinimalGPUComputePipeline {
  getBindGroupLayout(index: number): MinimalGPUBindGroupLayout;
}

export interface MinimalGPURenderPassEncoder {
  setPipeline(pipeline: MinimalGPURenderPipeline): void;
  setBindGroup(index: number, bindGroup: MinimalGPUBindGroup): void;
  setVertexBuffer(slot: number, buffer: MinimalGPUBuffer): void;
  draw(vertexCount: number, instanceCount?: number, firstVertex?: number, firstInstance?: number): void;
  end(): void;
}

export interface MinimalGPUComputePassEncoder {
  setPipeline(pipeline: MinimalGPUComputePipeline): void;
  setBindGroup(index: number, bindGroup: MinimalGPUBindGroup): void;
  dispatchWorkgroups(
    workgroupCountX: number,
    workgroupCountY?: number,
    workgroupCountZ?: number,
  ): void;
  end(): void;
}

export interface MinimalGPUCommandBuffer {
  readonly label?: string;
}

export interface MinimalGPUCommandEncoder {
  beginComputePass?(descriptor?: Record<string, unknown>): MinimalGPUComputePassEncoder;
  beginRenderPass(descriptor: Record<string, unknown>): MinimalGPURenderPassEncoder;
  finish(): MinimalGPUCommandBuffer;
}

export interface MinimalGPUQueue {
  writeTexture?(
    destination: { texture: MinimalGPUTexture; mipLevel: number },
    data: Uint8Array<ArrayBuffer>,
    layout: { bytesPerRow: number },
    size: { width: number; height: number },
  ): void;
  writeBuffer(
    buffer: MinimalGPUBuffer,
    bufferOffset: number,
    data: ArrayBufferView,
    dataOffset?: number,
    size?: number,
  ): void;
  submit(commandBuffers: readonly MinimalGPUCommandBuffer[]): void;
}

export interface MinimalGPUDevice {
  readonly queue: MinimalGPUQueue;
  readonly lost?: Promise<MinimalGPUDeviceLostInfo>;
  createSampler?(descriptor: Record<string, unknown>): { readonly label?: string };
  pushErrorScope?(filter: 'validation' | 'out-of-memory'): void;
  popErrorScope?(): Promise<{ readonly message: string } | null>;
  createShaderModule(descriptor: { readonly code: string; readonly label?: string }): MinimalGPUShaderModule;
  createBuffer(descriptor: {
    readonly size: number;
    readonly usage: number;
    readonly mappedAtCreation?: boolean;
    readonly label?: string;
  }): MinimalGPUBuffer;
  createTexture(descriptor: {
    readonly size: readonly [number, number] | { readonly width: number; readonly height: number };
    readonly sampleCount?: number;
    readonly mipLevelCount?: number;
    readonly format: string;
    readonly usage: number;
    readonly label?: string;
  }): MinimalGPUTexture;
  createRenderPipeline(descriptor: Record<string, unknown>): MinimalGPURenderPipeline;
  createComputePipeline?(descriptor: Record<string, unknown>): MinimalGPUComputePipeline;
  createBindGroup(descriptor: Record<string, unknown>): MinimalGPUBindGroup;
  createCommandEncoder(descriptor?: Record<string, unknown>): MinimalGPUCommandEncoder;
  destroy(): void;
}

export interface MinimalGPUCanvasContext {
  configure(configuration: {
    readonly device: MinimalGPUDevice;
    readonly format: string;
    readonly alphaMode?: 'opaque' | 'premultiplied';
    readonly usage?: number;
  }): void;
  unconfigure?(): void;
  getCurrentTexture(): MinimalGPUTexture;
}

export interface MinimalNavigatorGPU {
  requestAdapter(options?: { readonly powerPreference?: 'high-performance' | 'low-power' }): Promise<MinimalGPUAdapter | null>;
  getPreferredCanvasFormat?(): string;
}

const SHADER_MODE_TO_F32: Record<StudioWebGLShaderMode, number> = {
  'studio-pbr': 0,
  'biomech-xray': 1,
  'game-arena': 2,
  'clay-wire': 3,
  'matte-sculpt': 4,
  'studio-ultra-aniso-pbr': 5,
};

const NEAR_PLANE = 0.12;
const FAR_PLANE = 24.0;
const MSAA_SAMPLE_COUNT = 4;
const UNIFORM_FLOATS = 28; // 7 x vec4<f32> = 112 bytes (16-byte aligned)

/**
 * Hardware WebGPU WGSL `@compute` 1:4 Phong-Curved Tessellation Kernel.
 *
 * Reads compact 1x base quads (`36` floats/quad) + material metadata (`vec4<f32>`/quad),
 * reducing CPU-to-GPU upload bandwidth by `9.6x` (`40` floats vs. `384` floats per quad),
 * and writes `24` Phong-displaced `16`-float (`64` B) `VertexInput` vertices per base quad
 * straight into `opaqueVbo` on GPU without CPU tessellation or GPU->CPU readback.
 */
export const STUDIO_3D_WGSL_TESSELLATION_COMPUTE_SHADER = /* wgsl */ `
struct TessComputeParams {
  baseQuadCount: u32,
  vertexBaseOffset: u32,
  curvatureStrength: f32,
  aoIntensity: f32,
  carriageTravelM: f32,
  springStretchRatio: f32,
  springAnchorX: f32,
  pivotThetaRad: f32,
  mannequinOffsetX: f32,
  mannequinOffsetZ: f32,
  mannequinPitchRad: f32,
  mannequinRollRad: f32,
  mannequinPivotX: f32,
  mannequinPivotZ: f32,
  rotaryPivotX: f32,
  rotaryPivotZ: f32,
};

struct TessVert {
  pos: vec3<f32>,
  norm: vec3<f32>,
  rgb255: vec3<f32>,
  restXZ: vec2<f32>,
};

@group(0) @binding(0) var<uniform> params: TessComputeParams;
@group(0) @binding(1) var<storage, read> baseQuadsIn: array<f32>;
@group(0) @binding(2) var<storage, read> baseQuadMatIn: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> verticesOut: array<f32>;

fn readDeformedCorner(quadIdx: u32, cornerIdx: u32, deformTag: u32) -> TessVert {
  let off = quadIdx * 36u + cornerIdx * 9u;
  var pos = vec3<f32>(baseQuadsIn[off], baseQuadsIn[off + 1u], baseQuadsIn[off + 2u]);
  let rawN = vec3<f32>(baseQuadsIn[off + 3u], baseQuadsIn[off + 4u], baseQuadsIn[off + 5u]);
  let nLen = length(rawN);
  var unitN = select(vec3<f32>(0.0, 0.0, 1.0), rawN / nLen, nLen > 1e-7);

  let restXZ = select(vec2<f32>(0.0), pos.xz + vec2<f32>(${STUDIO_SURFACE_OFFSET}.0), deformTag == 1u || deformTag == 4u);
  if (deformTag == 1u) {
    // Reformer carriage & mounted box translation along +X rail
    pos.x = pos.x + params.carriageTravelM;
  } else if (deformTag == 2u) {
    // Reformer spring coil dynamic stretch from anchor X + inverse-transpose coil normal
    let rel = pos.x - params.springAnchorX;
    let stretch = max(0.25, params.springStretchRatio);
    if (rel > 0.0) {
      pos.x = params.springAnchorX + rel * stretch;
      let scaledN = vec3<f32>(unitN.x / stretch, unitN.y, unitN.z);
      let sLen = length(scaledN);
      unitN = select(unitN, scaledN / sLen, sLen > 1e-7);
    }
  } else if (deformTag == 3u) {
    // Articulated porcelain mannequin pelvis roll + pitch + carriage-coupled translation
    let cosR = cos(params.mannequinRollRad);
    let sinR = sin(params.mannequinRollRad);
    let cosP = cos(params.mannequinPitchRad);
    let sinP = sin(params.mannequinPitchRad);
    let lx = pos.x - params.mannequinPivotX;
    let ly = pos.y;
    let lz = pos.z - params.mannequinPivotZ;
    let ry = ly * cosR - lz * sinR;
    let rz = ly * sinR + lz * cosR;
    pos = vec3<f32>(
      params.mannequinPivotX + lx * cosP + rz * sinP + params.mannequinOffsetX,
      ry,
      params.mannequinPivotZ - lx * sinP + rz * cosP + params.mannequinOffsetZ,
    );
    let rny = unitN.y * cosR - unitN.z * sinR;
    let rnz = unitN.y * sinR + unitN.z * cosR;
    let rotN = vec3<f32>(unitN.x * cosP + rnz * sinP, rny, -unitN.x * sinP + rnz * cosP);
    let rLen = length(rotN);
    unitN = select(unitN, rotN / rLen, rLen > 1e-7);
  } else if (deformTag == 4u) {
    // Chair pedal & Cadillac push-through-bar rotary Y-axis pivot
    let cosY = cos(params.pivotThetaRad);
    let sinY = sin(params.pivotThetaRad);
    let lx = pos.x - params.rotaryPivotX;
    let lz = pos.z - params.rotaryPivotZ;
    pos = vec3<f32>(
      params.rotaryPivotX + lx * cosY + lz * sinY,
      pos.y,
      params.rotaryPivotZ - lx * sinY + lz * cosY,
    );
    let rotN = vec3<f32>(unitN.x * cosY + unitN.z * sinY, unitN.y, -unitN.x * sinY + unitN.z * cosY);
    let rLen = length(rotN);
    unitN = select(unitN, rotN / rLen, rLen > 1e-7);
  }

  var v: TessVert;
  v.pos = pos;
  v.restXZ = restXZ;
  v.norm = unitN;
  v.rgb255 = vec3<f32>(baseQuadsIn[off + 6u], baseQuadsIn[off + 7u], baseQuadsIn[off + 8u]);
  return v;
}

fn midEdge(a: TessVert, b: TessVert, scaleCurv: f32, ao: f32) -> TessVert {
  let d = b.pos - a.pos;
  let dotA = dot(d, a.norm);
  let dotB = dot(d, b.norm);
  let disp = -0.18 * scaleCurv;
  let p = 0.5 * (a.pos + b.pos) + disp * (dotA * a.norm - dotB * b.norm);

  let sumN = a.norm + b.norm;
  let nLen = length(sumN);
  let unitN = select(vec3<f32>(0.0, 0.0, 1.0), sumN / nLen, nLen > 1e-7);

  let nCos = clamp(dot(a.norm, b.norm), -1.0, 1.0);
  let ridge = (1.0 - nCos) * 0.5;
  let skyAo = clamp(0.5 + 0.5 * unitN.z, 0.15, 1.0);
  let gain = clamp(1.0 - ao * (1.0 - skyAo) * 0.22 + ridge * 0.08, 0.76, 1.12);
  let rgb255 = clamp(0.5 * (a.rgb255 + b.rgb255) * gain, vec3<f32>(0.0), vec3<f32>(255.0));

  var out: TessVert;
  out.pos = p;
  out.restXZ = 0.5 * (a.restXZ + b.restXZ);
  out.norm = unitN;
  out.rgb255 = rgb255;
  return out;
}

fn writeGpuVertex(vertIdx: u32, v: TessVert, mat: vec4<f32>, uv: vec2<f32>) {
  let base = vertIdx * 16u;
  let srgb = v.rgb255 * (1.0 / 255.0);
  verticesOut[base] = v.pos.x;
  verticesOut[base + 1u] = v.pos.y;
  verticesOut[base + 2u] = v.pos.z;
  verticesOut[base + 3u] = v.norm.x;
  verticesOut[base + 4u] = v.norm.y;
  verticesOut[base + 5u] = v.norm.z;
  verticesOut[base + 6u] = srgb.x;
  verticesOut[base + 7u] = srgb.y;
  verticesOut[base + 8u] = srgb.z;
  verticesOut[base + 9u] = mat.x;
  verticesOut[base + 10u] = mat.y;
  verticesOut[base + 11u] = mat.z;
  verticesOut[base + 12u] = mat.w;
  verticesOut[base + 13u] = 0.0;
  let anchored = v.restXZ.x > 1.5 && (mat.y == 4.0 || mat.y == 5.0);
  let surface = select(uv, (uv * 2.0 - vec2<f32>(1.0)) * v.restXZ, anchored);
  verticesOut[base + 14u] = surface.x;
  verticesOut[base + 15u] = surface.y;
}

fn emitSubQuad(
  firstVertIdx: u32,
  c0: TessVert,
  c1: TessVert,
  c2: TessVert,
  c3: TessVert,
  mat: vec4<f32>,
) {
  writeGpuVertex(firstVertIdx, c0, mat, vec2<f32>(0.0, 0.0));
  writeGpuVertex(firstVertIdx + 1u, c1, mat, vec2<f32>(1.0, 0.0));
  writeGpuVertex(firstVertIdx + 2u, c2, mat, vec2<f32>(1.0, 1.0));
  writeGpuVertex(firstVertIdx + 3u, c0, mat, vec2<f32>(0.0, 0.0));
  writeGpuVertex(firstVertIdx + 4u, c2, mat, vec2<f32>(1.0, 1.0));
  writeGpuVertex(firstVertIdx + 5u, c3, mat, vec2<f32>(0.0, 1.0));
}

@compute @workgroup_size(64)
fn csTessellateMain(@builtin(global_invocation_id) gid: vec3<u32>) {
  let qi = gid.x;
  if (qi >= params.baseQuadCount) {
    return;
  }
  let curv = clamp(params.curvatureStrength, 0.0, 1.5);
  let ao = clamp(params.aoIntensity, 0.0, 1.0);

  let rawMat = baseQuadMatIn[qi];
  let rawRole = max(0.0, rawMat.y);
  let deformTag = u32(floor(rawRole / 32.0));
  let cleanRole = rawRole - f32(deformTag) * 32.0;
  let cleanMat = vec4<f32>(rawMat.x, cleanRole, rawMat.z, rawMat.w);

  let v0 = readDeformedCorner(qi, 0u, deformTag);
  let v1 = readDeformedCorner(qi, 1u, deformTag);
  let v2 = readDeformedCorner(qi, 2u, deformTag);
  let v3 = readDeformedCorner(qi, 3u, deformTag);

  let e01 = midEdge(v0, v1, curv, ao);
  let e12 = midEdge(v1, v2, curv, ao);
  let e23 = midEdge(v2, v3, curv, ao);
  let e30 = midEdge(v3, v0, curv, ao);

  let cH = midEdge(e30, e12, curv, ao);
  let cV = midEdge(e01, e23, curv, ao);
  let center = midEdge(cH, cV, curv * 0.5, ao);

  let outVert0 = params.vertexBaseOffset + qi * 24u;
  emitSubQuad(outVert0, v0, e01, center, e30, cleanMat);
  emitSubQuad(outVert0 + 6u, e01, v1, e12, center, cleanMat);
  emitSubQuad(outVert0 + 12u, center, e12, v2, e23, cleanMat);
  emitSubQuad(outVert0 + 18u, e30, center, e23, v3, cleanMat);
}
`;

/**
 * Deterministic CPU reference mirror of `STUDIO_3D_WGSL_TESSELLATION_COMPUTE_SHADER` (`csTessellateMain`)
 * for exact numerical verification against the WASM64 SIMD128 worker VBO output.
 */
export function evaluateWgslComputeTessellationCpuReference(params: {
  readonly baseQuadsIn: Float32Array;
  readonly baseQuadMatIn?: Float32Array;
  readonly baseQuadCount: number;
  readonly curvatureStrength?: number;
  readonly aoIntensity?: number;
  readonly kinematics?: StudioComputeRigKinematics;
}): Float32Array {
  const safeCount = Math.max(
    0,
    Math.min(params.baseQuadCount | 0, Math.floor(params.baseQuadsIn.length / 36)),
  );
  const curv = Math.max(0, Math.min(1.5, params.curvatureStrength ?? 0.76));
  const ao = Math.max(0, Math.min(1, params.aoIntensity ?? 0.52));
  const kin = params.kinematics;
  const carriageTravelM = kin?.carriageTravelM ?? 0;
  const springStretchRatio = Math.max(0.25, kin?.springStretchRatio ?? 1);
  const springAnchorX = kin?.springAnchorX ?? -0.98;
  const pivotThetaRad = kin?.pivotThetaRad ?? 0;
  const mannequinOffsetX = kin?.mannequinOffsetX ?? 0;
  const mannequinOffsetZ = kin?.mannequinOffsetZ ?? 0;
  const mannequinPitchRad = kin?.mannequinPitchRad ?? 0;
  const mannequinRollRad = kin?.mannequinRollRad ?? 0;
  const mannequinPivotX = kin?.mannequinPivotX ?? -0.04;
  const mannequinPivotZ = kin?.mannequinPivotZ ?? 0.46;
  const rotaryPivotX = kin?.rotaryPivotX ?? 0;
  const rotaryPivotZ = kin?.rotaryPivotZ ?? 0;
  const out = new Float32Array(safeCount * VERTICES_PER_TESSELLATED_QUAD * FLOATS_PER_VERTEX);

  interface CpuTessVert {
    readonly px: number;
    readonly py: number;
    readonly pz: number;
    readonly restX: number;
    readonly restZ: number;
    readonly nx: number;
    readonly ny: number;
    readonly nz: number;
    readonly r: number;
    readonly g: number;
    readonly b: number;
  }

  const readDeformedCorner = (qi: number, ci: number, deformTag: number): CpuTessVert => {
    const off = qi * 36 + ci * 9;
    let px = params.baseQuadsIn[off]!;
    let py = params.baseQuadsIn[off + 1]!;
    let pz = params.baseQuadsIn[off + 2]!;
    const rnx = params.baseQuadsIn[off + 3]!;
    const rny = params.baseQuadsIn[off + 4]!;
    const rnz = params.baseQuadsIn[off + 5]!;
    const nLen = Math.hypot(rnx, rny, rnz);
    const inv = nLen > 1e-7 ? 1 / nLen : 0;
    let nx = nLen > 1e-7 ? rnx * inv : 0;
    let ny = nLen > 1e-7 ? rny * inv : 0;
    let nz = nLen > 1e-7 ? rnz * inv : 1;

    const rigid = deformTag === WGSL_DEFORM_TAG_CARRIAGE_X || deformTag === WGSL_DEFORM_TAG_ROTARY_PIVOT_Y;
    const restX = rigid ? px + STUDIO_SURFACE_OFFSET : 0;
    const restZ = rigid ? pz + STUDIO_SURFACE_OFFSET : 0;
    if (deformTag === WGSL_DEFORM_TAG_CARRIAGE_X) {
      px += carriageTravelM;
    } else if (deformTag === WGSL_DEFORM_TAG_SPRING_COIL) {
      const rel = px - springAnchorX;
      if (rel > 0) {
        px = springAnchorX + rel * springStretchRatio;
        const sx = nx / springStretchRatio;
        const sLen = Math.hypot(sx, ny, nz);
        if (sLen > 1e-7) {
          nx = sx / sLen;
          ny /= sLen;
          nz /= sLen;
        }
      }
    } else if (deformTag === WGSL_DEFORM_TAG_MANNEQUIN) {
      const cosR = Math.cos(mannequinRollRad);
      const sinR = Math.sin(mannequinRollRad);
      const cosP = Math.cos(mannequinPitchRad);
      const sinP = Math.sin(mannequinPitchRad);
      const lx = px - mannequinPivotX;
      const ly = py;
      const lz = pz - mannequinPivotZ;
      const ry = ly * cosR - lz * sinR;
      const rz = ly * sinR + lz * cosR;
      px = mannequinPivotX + lx * cosP + rz * sinP + mannequinOffsetX;
      py = ry;
      pz = mannequinPivotZ - lx * sinP + rz * cosP + mannequinOffsetZ;
      const rny = ny * cosR - nz * sinR;
      const rnz = ny * sinR + nz * cosR;
      const rotX = nx * cosP + rnz * sinP;
      const rotZ = -nx * sinP + rnz * cosP;
      const rLen = Math.hypot(rotX, rny, rotZ);
      if (rLen > 1e-7) {
        nx = rotX / rLen;
        ny = rny / rLen;
        nz = rotZ / rLen;
      }
    } else if (deformTag === WGSL_DEFORM_TAG_ROTARY_PIVOT_Y) {
      const cosY = Math.cos(pivotThetaRad);
      const sinY = Math.sin(pivotThetaRad);
      const lx = px - rotaryPivotX;
      const lz = pz - rotaryPivotZ;
      px = rotaryPivotX + lx * cosY + lz * sinY;
      pz = rotaryPivotZ - lx * sinY + lz * cosY;
      const rotX = nx * cosY + nz * sinY;
      const rotZ = -nx * sinY + nz * cosY;
      const rLen = Math.hypot(rotX, ny, rotZ);
      if (rLen > 1e-7) {
        nx = rotX / rLen;
        ny /= rLen;
        nz = rotZ / rLen;
      }
    }

    return {
      px,
      py,
      pz,
      restX,
      restZ,
      nx,
      ny,
      nz,
      r: params.baseQuadsIn[off + 6]!,
      g: params.baseQuadsIn[off + 7]!,
      b: params.baseQuadsIn[off + 8]!,
    };
  };

  const midEdge = (a: CpuTessVert, b: CpuTessVert, scaleCurv: number): CpuTessVert => {
    const dx = b.px - a.px;
    const dy = b.py - a.py;
    const dz = b.pz - a.pz;
    const dotA = dx * a.nx + dy * a.ny + dz * a.nz;
    const dotB = dx * b.nx + dy * b.ny + dz * b.nz;
    const disp = -0.18 * scaleCurv;
    const px = 0.5 * (a.px + b.px) + disp * (dotA * a.nx - dotB * b.nx);
    const py = 0.5 * (a.py + b.py) + disp * (dotA * a.ny - dotB * b.ny);
    const pz = 0.5 * (a.pz + b.pz) + disp * (dotA * a.nz - dotB * b.nz);

    const snx = a.nx + b.nx;
    const sny = a.ny + b.ny;
    const snz = a.nz + b.nz;
    const nLen = Math.hypot(snx, sny, snz);
    const nx = nLen > 1e-7 ? snx / nLen : 0;
    const ny = nLen > 1e-7 ? sny / nLen : 0;
    const nz = nLen > 1e-7 ? snz / nLen : 1;

    const nCos = Math.max(-1, Math.min(1, a.nx * b.nx + a.ny * b.ny + a.nz * b.nz));
    const ridge = (1 - nCos) * 0.5;
    const skyAo = Math.max(0.15, Math.min(1, 0.5 + 0.5 * nz));
    const gain = Math.max(0.76, Math.min(1.12, 1 - ao * (1 - skyAo) * 0.22 + ridge * 0.08));

    return {
      px,
      py,
      pz,
      restX: (a.restX + b.restX) * 0.5,
      restZ: (a.restZ + b.restZ) * 0.5,
      nx,
      ny,
      nz,
      r: Math.max(0, Math.min(255, 0.5 * (a.r + b.r) * gain)),
      g: Math.max(0, Math.min(255, 0.5 * (a.g + b.g) * gain)),
      b: Math.max(0, Math.min(255, 0.5 * (a.b + b.b) * gain)),
    };
  };

  const inv255 = 1 / 255;
  const writeVert = (
    vertIdx: number,
    v: CpuTessVert,
    m0: number,
    m1: number,
    m2: number,
    m3: number,
    u: number,
    vv: number,
  ) => {
    const base = vertIdx * FLOATS_PER_VERTEX;
    out[base] = v.px;
    out[base + 1] = v.py;
    out[base + 2] = v.pz;
    out[base + 3] = v.nx;
    out[base + 4] = v.ny;
    out[base + 5] = v.nz;
    out[base + 6] = v.r * inv255;
    out[base + 7] = v.g * inv255;
    out[base + 8] = v.b * inv255;
    out[base + 9] = m0;
    out[base + 10] = m1;
    out[base + 11] = m2;
    out[base + 12] = m3;
    out[base + 13] = 0;
    const anchored = v.restX > 1.5 && (m1 === 4 || m1 === 5);
    out[base + 14] = anchored ? (u * 2 - 1) * v.restX : u;
    out[base + 15] = anchored ? (vv * 2 - 1) * v.restZ : vv;
  };

  const emitSubQuad = (
    firstVert: number,
    c0: CpuTessVert,
    c1: CpuTessVert,
    c2: CpuTessVert,
    c3: CpuTessVert,
    m0: number,
    m1: number,
    m2: number,
    m3: number,
  ) => {
    writeVert(firstVert, c0, m0, m1, m2, m3, 0, 0);
    writeVert(firstVert + 1, c1, m0, m1, m2, m3, 1, 0);
    writeVert(firstVert + 2, c2, m0, m1, m2, m3, 1, 1);
    writeVert(firstVert + 3, c0, m0, m1, m2, m3, 0, 0);
    writeVert(firstVert + 4, c2, m0, m1, m2, m3, 1, 1);
    writeVert(firstVert + 5, c3, m0, m1, m2, m3, 0, 1);
  };

  for (let qi = 0; qi < safeCount; qi += 1) {
    const matOff = qi * 4;
    const hasMeta = Boolean(params.baseQuadMatIn && matOff + 3 < params.baseQuadMatIn.length);
    const m0 = hasMeta ? params.baseQuadMatIn![matOff]! : 1;
    const rawRole = Math.max(0, hasMeta ? params.baseQuadMatIn![matOff + 1]! : 0);
    const deformTag = Math.floor(rawRole / WGSL_DEFORM_TAG_STRIDE);
    const cleanRole = rawRole - deformTag * WGSL_DEFORM_TAG_STRIDE;
    const m2 = hasMeta ? params.baseQuadMatIn![matOff + 2]! : 0.38;
    const m3 = hasMeta ? params.baseQuadMatIn![matOff + 3]! : 0;

    const v0 = readDeformedCorner(qi, 0, deformTag);
    const v1 = readDeformedCorner(qi, 1, deformTag);
    const v2 = readDeformedCorner(qi, 2, deformTag);
    const v3 = readDeformedCorner(qi, 3, deformTag);

    const e01 = midEdge(v0, v1, curv);
    const e12 = midEdge(v1, v2, curv);
    const e23 = midEdge(v2, v3, curv);
    const e30 = midEdge(v3, v0, curv);

    const cH = midEdge(e30, e12, curv);
    const cV = midEdge(e01, e23, curv);
    const center = midEdge(cH, cV, curv * 0.5);

    const outVert0 = qi * VERTICES_PER_TESSELLATED_QUAD;
    emitSubQuad(outVert0, v0, e01, center, e30, m0, cleanRole, m2, m3);
    emitSubQuad(outVert0 + 6, e01, v1, e12, center, m0, cleanRole, m2, m3);
    emitSubQuad(outVert0 + 12, center, e12, v2, e23, m0, cleanRole, m2, m3);
    emitSubQuad(outVert0 + 18, e30, center, e23, v3, m0, cleanRole, m2, m3);
  }

  return out;
}

export interface DynamicContactShadowProfile {
  readonly centerShiftX: number;
  readonly lightShiftScale: number;
  readonly majorRadiusScale: number;
  readonly minorRadiusScale: number;
  readonly penumbraSpread: number;
  readonly liftAttenuation: number;
}

/**
 * Exact closed-form profile of WGSL & WebGL2 `role == 10` ground-plane Contact Soft Shadow
 * coupled in real time to carriage travel, spring stretch, and mannequin torso pitch/lift.
 */
export function evaluateDynamicContactShadowProfile(
  kin?: StudioContactShadowKinematics,
): DynamicContactShadowProfile {
  const shadowTravelM = Math.max(-0.35, Math.min(0.75, kin?.carriageTravelM ?? 0));
  const shadowPitchRad = Math.max(-1.05, Math.min(1.05, kin?.mannequinPitchRad ?? 0));
  const shadowStretchDelta = Math.max(-0.35, Math.min(1.25, kin?.springStretchDelta ?? 0));
  const shadowLiftZ = Math.max(-0.15, Math.min(0.45, kin?.mannequinLiftZ ?? 0));
  const posLift = Math.max(0, shadowLiftZ);
  const absPitch = Math.abs(Math.sin(shadowPitchRad));

  const centerShiftX = shadowTravelM * 0.46 + Math.sin(shadowPitchRad) * 0.14;
  const lightShiftScale = 0.14 + posLift * 0.22;
  const majorRadiusScale = Math.max(
    0.78,
    Math.min(1.58, 1 + shadowTravelM * 0.34 + shadowStretchDelta * 0.12 + absPitch * 0.22),
  );
  const minorRadiusScale = Math.max(
    0.82,
    Math.min(1.28, 1 - absPitch * 0.08 + posLift * 0.14),
  );
  const penumbraSpread = 1 + posLift * 0.36 + absPitch * 0.12;
  const liftAttenuation = Math.max(0.62, Math.min(1, 1 - posLift * 0.42));

  return {
    centerShiftX,
    lightShiftScale,
    majorRadiusScale,
    minorRadiusScale,
    penumbraSpread,
    liftAttenuation,
  };
}

function studioWgslShader(withSurface: boolean): string {
  const character = characterShading('wgsl');
  return /* wgsl */ `
struct Uniforms {
  camPos: vec4<f32>,
  camFwd: vec4<f32>,
  camRight: vec4<f32>,
  camUp: vec4<f32>,
  proj: vec4<f32>,
  keyDir: vec4<f32>,
  fillDir: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: Uniforms;
${withSurface ? studioSurfaceWgsl : ''}

struct VertexInput {
  @location(0) pos: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) color: vec3<f32>,
  @location(3) mat: vec4<f32>,
  @location(4) extra: vec3<f32>,
};

struct VertexOutput {
  @builtin(position) clipPos: vec4<f32>,
  @location(0) worldPos: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) color: vec3<f32>,
  @location(3) mat: vec4<f32>,
  @location(4) quadUv: vec2<f32>,
  @location(5) surfacePos: vec3<f32>,
};

@vertex
fn vsMain(in: VertexInput) -> VertexOutput {
  var out: VertexOutput;
  out.worldPos = in.pos;
  out.normal = in.normal;
  out.color = in.color;
  out.mat = in.mat;
  out.quadUv = in.extra.yz;
  out.surfacePos = in.pos;
  if (abs(in.extra.y) > 1.5) {
    out.quadUv = step(vec2<f32>(0.0), in.extra.yz);
    out.surfacePos.x = abs(in.extra.y) - ${STUDIO_SURFACE_OFFSET}.0;
    out.surfacePos.z = abs(in.extra.z) - ${STUDIO_SURFACE_OFFSET}.0;
  }

  let rel = in.pos - u.camPos.xyz;
  let zCam = dot(rel, u.camFwd.xyz);
  let xCam = dot(rel, u.camRight.xyz);
  let yCam = dot(rel, u.camUp.xyz);

  let nearP = u.proj.z;
  let farP = u.proj.w;
  // WebGPU clip-space depth is [0.0, 1.0]
  var clipZ = (farP / (farP - nearP)) * (zCam - nearP);
  clipZ = clipZ + in.extra.x * 0.025 * max(0.0, zCam);

  out.clipPos = vec4<f32>(
    xCam * u.proj.x,
    yCam * u.proj.y - 0.08 * zCam,
    clipZ,
    zCam
  );
  return out;
}

fn dGgx(NdotH: f32, roughness: f32) -> f32 {
  let a = roughness * roughness;
  let a2 = a * a;
  let d = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
  return a2 / max(3.14159265 * d * d, 0.0001);
}

fn dAnisotropicGgx(NdotH: f32, TdotH: f32, BdotH: f32, ax: f32, ay: f32) -> f32 {
  let tx = TdotH / max(ax, 0.02);
  let by = BdotH / max(ay, 0.02);
  let d = tx * tx + by * by + NdotH * NdotH;
  return 1.0 / max(3.14159265 * ax * ay * d * d, 0.0001);
}

fn gSchlickGgx(NdotX: f32, roughness: f32) -> f32 {
  let r = roughness + 1.0;
  let k = (r * r) * 0.125;
  return NdotX / max(NdotX * (1.0 - k) + k, 0.0005);
}

fn fresnelSchlick(cosTheta: f32, F0: vec3<f32>) -> vec3<f32> {
  return F0 + (vec3<f32>(1.0) - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}

fn ggxSpecular(
  NdotV: f32,
  NdotL: f32,
  NdotH: f32,
  VdotH: f32,
  roughness: f32,
  F0: vec3<f32>,
) -> vec3<f32> {
  if (NdotL <= 0.0001 || NdotV <= 0.0001) {
    return vec3<f32>(0.0);
  }
  let D = dGgx(NdotH, roughness);
  let G = gSchlickGgx(NdotV, roughness) * gSchlickGgx(NdotL, roughness);
  let F = fresnelSchlick(VdotH, F0);
  let denom = max(4.0 * NdotV * NdotL, 0.004);
  return min((D * G * F / denom) * NdotL, vec3<f32>(2.4));
}

fn filmicAgxRolloff(c: vec3<f32>) -> vec3<f32> {
  let x = max(c, vec3<f32>(0.0));
  let luma = dot(x, vec3<f32>(0.2126, 0.7152, 0.0722));
  // Soft AgX-inspired purity attenuation on bright highlights above 0.76
  let shoulder = max(luma - 0.76, 0.0);
  let desat = clamp(shoulder * 0.24, 0.0, 0.28);
  let inset = mix(x, vec3<f32>(luma), desat);
  // C1-smooth ACES/AgX soft-shoulder highlight rolloff preserving midtone calibration
  let knee = vec3<f32>(0.78);
  let head = vec3<f32>(0.22);
  let over = max(inset - knee, vec3<f32>(0.0));
  let rolled = min(inset, knee) + (head * over) / (head + over);
  return clamp(rolled, vec3<f32>(0.0), vec3<f32>(1.0));
}

@fragment
fn fsMain(in: VertexOutput) -> @location(0) vec4<f32> {
  // Compute derivatives unconditionally in uniform control flow for strict WGSL compliance
  let quadFw = max(fwidth(in.quadUv), vec2<f32>(0.0005));
  ${withSurface ? 'let texDx = dpdx(in.surfacePos); let texDy = dpdy(in.surfacePos);' : ''}

  var N = normalize(in.normal);
  let V = normalize(u.camPos.xyz - in.worldPos);
  if (dot(N, V) < 0.0) {
    N = -N;
  }

  let NdotV = max(0.0, dot(N, V));
  let keyDir = normalize(u.keyDir.xyz);
  let fillDir = normalize(u.fillDir.xyz);
  // Camera-tracked 3/4 overhead studio backlight rim light for sculptural silhouette glow
  let rimDir = normalize(-u.camFwd.xyz * 0.56 + u.camUp.xyz * 0.66 - u.camRight.xyz * 0.44);
  // Broad camera-side bounce, offset to preserve lateral relief.
  let portraitDir = normalize(-u.camFwd.xyz * 0.88 + u.camUp.xyz * 0.53 - u.camRight.xyz * 0.46);
  let portrait = max(0.0, dot(N, portraitDir));
  let softbox = portrait * vec3<f32>(0.97, 1.0, 1.03);
  let softSheen = (portrait * portrait) * softbox;

  let rawNdl = dot(N, keyDir);
  ${character.lighting}
  let diffKey = max(0.0, rawNdl);
  let diffFill = max(0.0, dot(N, fillDir));
  let diffBounce = max(0.0, dot(N, vec3<f32>(0.0, 0.0, -1.0))) * 0.11;

  let shaderMode = i32(floor(u.camPos.w + 0.5));

  // Enhanced vertical + hemisphere contact ambient occlusion (deeper floor contact soft occlusion in mode 5)
  let zPos = max(0.0, in.worldPos.z);
  let floorAo = mix(select(0.76, 0.64, shaderMode == 5), 1.0, smoothstep(0.0, 0.28, zPos));
  let hemiAo = mix(0.84, 1.0, clamp(N.z * 0.5 + 0.5, 0.0, 1.0));
  let underContact = 1.0 - (1.0 - smoothstep(0.0, 0.32, zPos)) * max(0.0, -N.z) * select(0.22, 0.34, shaderMode == 5);
  let ao = clamp(floorAo * hemiAo * underContact, select(0.62, 0.54, shaderMode == 5), 1.0);

  let H = normalize(keyDir + V);
  let NdotH = max(0.0, dot(N, H));
  let VdotH = max(0.0, dot(V, H));
  let fillH = normalize(fillDir + V);
  let fillNdotH = max(0.0, dot(N, fillH));
  let fillVdotH = max(0.0, dot(V, fillH));

  var alpha = clamp(in.mat.x, 0.0, 1.0);
  let role = i32(floor(in.mat.y + 0.5));
  let specW = abs(in.mat.z);
  let emissive = max(0.0, in.mat.w);
  let emissiveLift = emissive * 0.24;
  let bodyEmissiveLift = emissive * 0.08;

  let base = in.color;
  let keyTint = vec3<f32>(1.03, 0.99, 0.94);
  let fillTint = vec3<f32>(0.91, 0.95, 1.00);
  let bounceTint = vec3<f32>(0.98, 0.94, 0.87);

  var col: vec3<f32>;

  if (role == 10) {
    // Dynamic carriage-travel & mannequin-pitch coupled Ground-plane Contact Soft Shadow (role 10)
    let shadowTravelM = clamp(u.camFwd.w, -0.35, 0.75);
    let shadowPitchRad = clamp(u.camRight.w, -1.05, 1.05);
    let shadowStretchDelta = clamp(u.camUp.w, -0.35, 1.25);
    let shadowLiftZ = clamp(u.keyDir.w, -0.15, 0.45);
    let absPitch = abs(sin(shadowPitchRad));
    let dynamicShiftX = shadowTravelM * 0.46 + sin(shadowPitchRad) * 0.14;
    let uvCentered = (in.quadUv - vec2<f32>(0.5)) * 2.0 - vec2<f32>(dynamicShiftX, 0.0);
    let lightShift = -keyDir.xy * (0.14 + max(0.0, shadowLiftZ) * 0.22);
    let majorRadiusScale = clamp(1.0 + shadowTravelM * 0.34 + shadowStretchDelta * 0.12 + absPitch * 0.22, 0.78, 1.58);
    let minorRadiusScale = clamp(1.0 - absPitch * 0.08 + max(0.0, shadowLiftZ) * 0.14, 0.82, 1.28);
    let invRadii = vec2<f32>(1.0 / majorRadiusScale, 1.0 / minorRadiusScale);
    let penumbraSpread = 1.0 + max(0.0, shadowLiftZ) * 0.36 + absPitch * 0.12;
    let pUmbra = (uvCentered - lightShift * 0.45) * vec2<f32>(1.04, 1.28) * invRadii;
    let pPenumbra = (uvCentered - lightShift) * vec2<f32>(0.88, 1.06) * (invRadii / penumbraSpread);
    let liftAtten = clamp(1.0 - max(0.0, shadowLiftZ) * 0.42, 0.62, 1.0);
    let umbra = (1.0 - smoothstep(0.12, 0.68, length(pUmbra))) * 0.62 * liftAtten;
    let penumbra = (1.0 - smoothstep(0.24, 0.98, length(pPenumbra))) * (0.38 + (1.0 - liftAtten) * 0.18);
    let shadowMask = clamp(umbra + penumbra, 0.0, 1.0);
    col = base;
    alpha = clamp(alpha * shadowMask * select(1.0, 1.18, shaderMode == 5), 0.0, 0.52);
  } else if (role == 9) {
    // Physical 3D springs, ropes & piping ribbons with GGX glint
    let ribSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.28, vec3<f32>(0.08)).x;
    let ribShade = 0.76 + diffKey * 0.24 + ribSpec * 0.85;
    col = base * ribShade * mix(0.88, 1.0, ao);
  } else if (shaderMode == 4) {
    // Zero-texture Matte Architectural Porcelain-Clay Sculpture (zero wireframe noise, pure form & shadow)
    let wrapKey = clamp((rawNdl + 0.34) / 1.34, 0.0, 1.0);
    let fresnel = pow(max(0.0, 1.0 - NdotV), 2.6);
    let backMask = smoothstep(-0.20, 0.85, dot(N, rimDir) * 0.68 + 0.32);
    let rimCol = vec3<f32>(0.99, 0.96, 0.90) * fresnel * (0.14 + 0.22 * backMask);
    let softSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.58, vec3<f32>(0.028)) * 0.55;
    let diffuse = (vec3<f32>(0.46)
      + wrapKey * 0.44 * keyTint
      + diffFill * 0.22 * fillTint
      + diffBounce * bounceTint
      + vec3<f32>(bodyEmissiveLift)) * ao;
    col = base * diffuse + rimCol + softSpec;
  } else if (shaderMode == 3) {
    // Clay-wire sculptural mode with GGX sheen & anti-aliased quad edges
    let rim = pow(max(0.0, 1.0 - NdotV), 2.5) * 0.20;
    let spec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.44, vec3<f32>(0.04)) * max(0.5, specW * 3.0);
    let shade = (0.46 + diffKey * 0.42 + diffFill * 0.22 + diffBounce + rim) * ao;
    col = base * shade + spec;

    let edgeDist = min(in.quadUv, vec2<f32>(1.0) - in.quadUv);
    let edgeAlpha = vec2<f32>(1.0) - smoothstep(vec2<f32>(0.0), quadFw * 1.15, edgeDist);
    let wire = max(edgeAlpha.x, edgeAlpha.y) * 0.22;
    col = mix(col, vec3<f32>(0.16, 0.23, 0.20), wire);
  } else if (shaderMode == 1) {
    // Biomech X-Ray holographic mode
    let rim = pow(max(0.0, 1.0 - NdotV), 2.1);
    let shade = (0.42 + diffKey * 0.36 + diffFill * 0.20 + emissiveLift) * ao;
    let holoSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.34, vec3<f32>(0.06)) * max(0.4, specW * 2.4);
    col = base * shade
      + vec3<f32>(0.32, 0.92, 0.74) * rim * 0.52
      + holoSpec;
    alpha = clamp(alpha + rim * 0.28, 0.18, 0.96);
  } else if (${character.condition}) {
    ${character.shade}
  } else if (role == 1) {
    // The GLB supplies display RGB. Apply a square-root light response before
    // the filmic shoulder, and keep the face legible on the unlit side.
    let wrapKey = clamp((rawNdl + 0.38) / 1.38, 0.0, 1.0);
    let wrapFill = clamp((dot(N, fillDir) + 0.32) / 1.32, 0.0, 1.0);
    let sssShift = (rawNdl + 0.08) * 2.35;
    let scatterBand = exp(-(sssShift * sssShift));
    let sssGlow = vec3<f32>(0.98, 0.55, 0.47) * scatterBand * 0.066;
    let fresnel = fresnelSchlick(NdotV, vec3<f32>(0.028)).x;
    let backMask = smoothstep(-0.22, 0.85, dot(N, rimDir) * 0.68 + 0.32);
    let rimCol = vec3<f32>(1.00, 0.94, 0.87) * (fresnel * 0.30 + pow(max(0.0, 1.0 - NdotV), 2.8) * 0.085) * (0.45 + 0.85 * backMask);
    let dermalSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.47, vec3<f32>(0.032)) * (0.62 + min(specW, 0.18) * 2.8)
      + ggxSpecular(NdotV, diffFill, fillNdotH, fillVdotH, 0.54, vec3<f32>(0.026)) * 0.35;
    let diffuse = (vec3<f32>(0.32 + bodyEmissiveLift) + wrapKey * 0.61 * keyTint + wrapFill * 0.24 * fillTint
      + softbox * 0.44 + diffBounce * bounceTint) * ao;
    col = base * (sqrt(diffuse) + sssGlow) + rimCol + vec3<f32>(1.00, 0.96, 0.92) * dermalSpec + softSheen * 0.036;
  } else if (role == 2) {
    // Broad sheen on dark hair keeps the silhouette clear as the model turns.
    let fresnel = fresnelSchlick(NdotV, vec3<f32>(0.046)).x;
    let backMask = smoothstep(-0.25, 0.88, dot(N, rimDir) * 0.72 + 0.28);
    let shiftN1 = normalize(N + u.camUp.xyz * 0.14);
    let shiftN2 = normalize(N - u.camUp.xyz * 0.10);
    let primarySilk = dGgx(max(0.0, dot(shiftN1, H)), 0.29) * fresnel * diffKey * 0.21;
    let secondarySilk = dGgx(max(0.0, dot(shiftN2, H)), 0.46) * fresnel * diffKey * 0.30;
    let fillSilk = dGgx(max(0.0, dot(shiftN1, fillH)), 0.34) * fresnel * diffFill * 0.12;
    let diffuse = (vec3<f32>(0.48) + diffKey * 0.52 * keyTint + diffFill * 0.24 * fillTint + diffBounce * bounceTint) * ao;
    let silkHighlight = vec3<f32>(0.95, 0.83, 0.73) * min(primarySilk + fillSilk, 0.40) + vec3<f32>(0.72, 0.48, 0.34) * min(secondarySilk, 0.27);
    let hairRim = vec3<f32>(0.98, 0.90, 0.80) * pow(max(0.0, 1.0 - NdotV), 2.4) * (0.16 + 0.34 * backMask);
    col = base * sqrt(diffuse) + silkHighlight + hairRim + softSheen * vec3<f32>(0.076, 0.059, 0.052);
  } else if (role == 3) {
    // Soft directional sheen outlines the shoulder, elbow and knee on dark fabric.
    let fresnel = pow(max(0.0, 1.0 - NdotV), 2.75);
    let backMask = smoothstep(-0.20, 0.85, dot(N, rimDir) * 0.65 + 0.35);
    let velvetSheen = mix(base, vec3<f32>(0.84, 0.89, 0.85), 0.42) * fresnel * (0.17 + 0.18 * backMask);
    let microSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.74, vec3<f32>(0.025)) * 0.85;
    let diffuse = (vec3<f32>(0.31 + bodyEmissiveLift) + diffKey * 0.68 * keyTint + diffFill * 0.26 * fillTint
      + softbox * 0.41 + diffBounce * bounceTint) * ao;
    col = base * sqrt(diffuse) + velvetSheen + vec3<f32>(0.88, 0.90, 0.88) * microSpec + softSheen * 0.055;
  } else if (role == 4) {
    // Oak grain and a broad satin reflection on the frame.
    let oak = ${withSurface ? 'sampleStudioSurface(in.surfacePos, texDx, texDy, vec2<f32>(0.78, 8.8)).r' : '0.0'};
    let coatRim = fresnelSchlick(NdotV, vec3<f32>(0.04)).x * 0.16;
    let baseSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.43 - oak * 0.14, vec3<f32>(0.042)) * (0.95 + specW * 1.2);
    let coatSpec = ggxSpecular(NdotV, diffFill, fillNdotH, fillVdotH, 0.32, vec3<f32>(0.048)) * 0.31;
    let diffuse = (vec3<f32>(0.33 + coatRim + emissiveLift) + diffKey * 0.56 * keyTint + diffFill * 0.24 * fillTint
      + softbox * 0.25 + diffBounce * bounceTint) * ao;
    let grain = vec3<f32>(1.0) + oak * vec3<f32>(0.36, 0.42, 0.49);
    col = base * grain * sqrt(diffuse) + vec3<f32>(0.99, 0.96, 0.90) * (baseSpec + coatSpec);
  } else if (role == 5) {
    // Reuse the cover's fine relief in diffuse and GGX roughness.
    let hide = ${withSurface ? 'sampleStudioSurface(in.surfacePos, texDx, texDy, vec2<f32>(1.72, 6.88)).g' : '0.0'};
    let edgeCatch = fresnelSchlick(NdotV, vec3<f32>(0.04)).x * 0.22;
    let spec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.53 + hide * 0.22, vec3<f32>(0.042)) * (0.90 + min(specW, 0.28) * 1.4);
    let diffuse = (vec3<f32>(0.35 + emissiveLift) + diffKey * 0.53 * keyTint + diffFill * 0.24 * fillTint
      + softbox * 0.26 + diffBounce * bounceTint) * ao;
    col = base * sqrt(diffuse) * (1.0 + hide * 0.45) + vec3<f32>(0.68, 0.74, 0.69) * edgeCatch
      + vec3<f32>(0.94, 0.95, 0.92) * spec + softSheen * 0.028;
  } else if (role == 6 || role == 7) {
    // Brushed Chrome (6) & Satin Champagne Brass (7) with Conductor GGX + Ward-GGX Anisotropic Coil Highlight
    let refl = reflect(-V, N);
    let skyT = clamp(N.z * 0.55 + refl.z * 0.45, -1.0, 1.0);
    let envCol = select(
      mix(vec3<f32>(0.84, 0.82, 0.79), vec3<f32>(0.54, 0.52, 0.48), -skyT),
      mix(vec3<f32>(0.84, 0.82, 0.79), vec3<f32>(0.99, 0.97, 0.94), skyT),
      skyT >= 0.0
    );
    let metalF0 = clamp(base * 1.05, vec3<f32>(0.55), vec3<f32>(1.0));
    let metalRough = select(0.22, 0.25, role == 7);
    let keyMetal = ggxSpecular(NdotV, diffKey, NdotH, VdotH, metalRough, metalF0) * 0.34;
    let fillMetal = ggxSpecular(NdotV, diffFill, fillNdotH, fillVdotH, metalRough + 0.06, metalF0) * 0.14;
    let fEnv = fresnelSchlick(NdotV, metalF0);
    let dirBoost = (0.64 + diffKey * 0.36 + diffFill * 0.18) * ao;
    let metalSpecTint = select(vec3<f32>(0.97, 0.98, 1.00), vec3<f32>(1.00, 0.93, 0.76), role == 7);
    var anisoAdd = vec3<f32>(0.0);
    if (shaderMode == 5 && diffKey > 0.0001 && NdotV > 0.0001) {
      let coilAxis = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(N.x) < 0.92);
      let T = normalize(cross(coilAxis, N));
      let B = cross(N, T);
      let ax = select(0.11, 0.085, role == 7);
      let ay = select(0.28, 0.34, role == 7);
      let dAniso = dAnisotropicGgx(NdotH, dot(T, H), dot(B, H), ax, ay);
      let gAniso = gSchlickGgx(NdotV, 0.22) * gSchlickGgx(diffKey, 0.22);
      let fAniso = fresnelSchlick(VdotH, metalF0);
      let anisoSpec = min((dAniso * gAniso * fAniso / max(4.0 * NdotV * diffKey, 0.004)) * diffKey, vec3<f32>(2.8));
      let coilSheenTint = select(vec3<f32>(0.95, 0.98, 1.00), vec3<f32>(1.00, 0.88, 0.64), role == 7);
      anisoAdd = coilSheenTint * anisoSpec * select(0.28, 0.42, role == 7);
    }
    col = (base / 0.92) * envCol * dirBoost + fEnv * envCol * 0.16 * ao + metalSpecTint * (keyMetal + fillMetal) + anisoAdd;
  } else if (role == 8) {
    // Glossy Eye Iris, Catchlight Pearls & Hydrated MLBB Rose Lips with Crisp Clearcoat GGX
    let sparkle = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.12, vec3<f32>(0.055)) * 0.48
      + ggxSpecular(NdotV, diffFill, fillNdotH, fillVdotH, 0.16, vec3<f32>(0.05)) * 0.18;
    let rim = fresnelSchlick(NdotV, vec3<f32>(0.05)).x * 0.18;
    let diffuse = (vec3<f32>(0.52)
      + diffKey * 0.40 * keyTint
      + diffFill * 0.22 * fillTint
      + vec3<f32>(emissiveLift)) * ao;
    col = base * diffuse + vec3<f32>(1.0, 0.98, 0.95) * (sparkle + vec3<f32>(rim));
  } else {
    let rim = fresnelSchlick(NdotV, vec3<f32>(0.04)).x * 0.18;
    let spec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.40, vec3<f32>(0.04)) * max(0.4, specW * 2.5);
    let diffuse = (vec3<f32>(0.45)
      + diffKey * 0.43 * keyTint
      + diffFill * 0.21 * fillTint
      + diffBounce * bounceTint
      + vec3<f32>(rim + emissiveLift)) * ao;
    col = base * diffuse + vec3<f32>(0.96, 0.95, 0.92) * spec;
  }

  if (emissive > 0.05 && (role == 1 || role == 3)) {
    // Fresnel-contoured warm botanical terracotta-gold anatomical rim & gentle subsurface lift
    let anatMask = smoothstep(0.05, 0.14, emissive);
    let anatFresnel = pow(max(0.0001, 1.0 - max(dot(N, V), 0.0)), 1.8);
    let anatActivation = emissive * (0.38 + 0.62 * anatFresnel) * anatMask;
    let anatTerracotta = vec3<f32>(0.92, 0.48, 0.28) * anatActivation;
    col = col + anatTerracotta * 0.78 + base * vec3<f32>(0.96, 0.56, 0.34) * (emissive * 0.24 * anatMask);
  }

  if (shaderMode == 2) {
    let arenaRim = pow(max(0.0, 1.0 - NdotV), 2.4) * 0.26;
    col = col + vec3<f32>(0.18, 0.78, 0.58) * arenaRim;
  }

  // Soft ACES/AgX-inspired filmic highlight rolloff for creamy, non-clipping studio luminance
  col = filmicAgxRolloff(col);

  // Premultiplied alpha output for clean Canvas2D drawImage compositing
  return vec4<f32>(col * alpha, alpha);
}
`;

}
export const STUDIO_3D_WGSL_SHADER = studioWgslShader(true);

interface StudioPasses {
  readonly opaquePipeline: MinimalGPURenderPipeline;
  readonly translucentPipeline: MinimalGPURenderPipeline;
  readonly opaqueBindGroup: MinimalGPUBindGroup;
  readonly translucentBindGroup: MinimalGPUBindGroup;
  readonly surface: MinimalGPUTexture | null;
}

/** Request validation results at creation only. A driver can reject WGSL or an
 * allocation asynchronously even if createRenderPipeline returned an object. */
async function createStudioPasses(
  device: MinimalGPUDevice,
  format: string,
  uniformBuffer: MinimalGPUBuffer,
  withSurface: boolean,
): Promise<StudioPasses | null> {
  let surface: MinimalGPUTexture | null = null;
  let passes: StudioPasses | null = null;
  let scopes = 0;
  try {
    if (device.pushErrorScope && device.popErrorScope) {
      device.pushErrorScope('validation');
      scopes++;
      device.pushErrorScope('out-of-memory');
      scopes++;
    }
    const entries: { binding: number; resource: object }[] = [
      { binding: 0, resource: { buffer: uniformBuffer } },
    ];
    if (withSurface) {
      if (!device.createSampler || !device.queue.writeTexture) return null;
      const levels = getStudioSurfaceMaps();
      const { width, height } = levels[0];
      surface = device.createTexture({
        label: 'studio3d-oak-leather',
        size: { width, height },
        mipLevelCount: levels.length,
        format: 'rg8unorm',
        usage: GPU_TEXTURE_USAGE_COPY_DST | GPU_TEXTURE_USAGE_TEXTURE_BINDING,
      });
      for (const [mipLevel, mip] of levels.entries()) {
        device.queue.writeTexture(
          { texture: surface, mipLevel }, mip.data,
          { bytesPerRow: mip.width * 2 }, { width: mip.width, height: mip.height },
        );
      }
      const sampler = device.createSampler({
        addressModeU: 'repeat', addressModeV: 'repeat',
        magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear',
      });
      entries.push({ binding: 1, resource: surface.createView() }, { binding: 2, resource: sampler });
    }

    const module = device.createShaderModule({
      label: 'studio3d-pbr-sss-wgsl',
      code: withSurface ? STUDIO_3D_WGSL_SHADER : studioWgslShader(false),
    });
    const layout = {
      arrayStride: FLOATS_PER_VERTEX * 4,
      attributes: [
        { shaderLocation: 0, offset: 0, format: 'float32x3' },
        { shaderLocation: 1, offset: 12, format: 'float32x3' },
        { shaderLocation: 2, offset: 24, format: 'float32x3' },
        { shaderLocation: 3, offset: 36, format: 'float32x4' },
        { shaderLocation: 4, offset: 52, format: 'float32x3' },
      ],
    };
    const over = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' };
    const pass = (name: 'opaque' | 'translucent') => {
      const opaque = name === 'opaque';
      const pipeline = device.createRenderPipeline({
        label: `studio3d-${name}-msaa4`,
        layout: 'auto',
        vertex: { module, entryPoint: 'vsMain', buffers: [layout] },
        fragment: {
          module, entryPoint: 'fsMain',
          targets: [opaque ? { format } : { format, blend: { color: over, alpha: over } }],
        },
        primitive: { topology: 'triangle-list', cullMode: 'none' },
        depthStencil: { format: 'depth24plus', depthWriteEnabled: opaque, depthCompare: 'less-equal' },
        multisample: { count: MSAA_SAMPLE_COUNT },
      });
      const bindGroup = device.createBindGroup({
        label: `studio3d-${name}-uniform-bindgroup`,
        layout: pipeline.getBindGroupLayout(0),
        entries,
      });
      return { pipeline, bindGroup };
    };
    const opaque = pass('opaque');
    const translucent = pass('translucent');
    passes = {
      opaquePipeline: opaque.pipeline, opaqueBindGroup: opaque.bindGroup,
      translucentPipeline: translucent.pipeline, translucentBindGroup: translucent.bindGroup,
      surface,
    };
  } catch {
    passes = null;
  } finally {
    while (scopes > 0) {
      scopes--;
      try {
        if (await device.popErrorScope?.()) passes = null;
      } catch {
        passes = null;
      }
    }
    if (!passes) surface?.destroy();
  }
  return passes;
}

export function readNavigatorGpu(): MinimalNavigatorGPU | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & { gpu?: MinimalNavigatorGPU };
  if (!nav.gpu || typeof nav.gpu.requestAdapter !== 'function') {
    return null;
  }
  return nav.gpu;
}

export class Studio3DWebGPURenderer implements Studio3DGpuRenderer {
  readonly backend = 'webgpu' as const;
  readonly canvas: HTMLCanvasElement;
  readonly sampleCount = MSAA_SAMPLE_COUNT;
  readonly depthFormat = 'depth24plus' as const;

  private readonly device: MinimalGPUDevice;
  private readonly context: MinimalGPUCanvasContext;
  private readonly format: string;
  private readonly opaquePipeline: MinimalGPURenderPipeline;
  private readonly translucentPipeline: MinimalGPURenderPipeline;
  private readonly computeTessellationPipeline: MinimalGPUComputePipeline | null;
  private readonly computeParamsBuffer: MinimalGPUBuffer | null;
  private readonly uniformBuffer: MinimalGPUBuffer;
  private readonly opaqueBindGroup: MinimalGPUBindGroup;
  private readonly translucentBindGroup: MinimalGPUBindGroup;
  private readonly surface: MinimalGPUTexture | null;
  private readonly uniformScratch = new Float32Array(UNIFORM_FLOATS);
  private readonly computeParamsScratch = new ArrayBuffer(COMPUTE_PARAMS_BYTES);
  private readonly computeParamsU32 = new Uint32Array(this.computeParamsScratch);
  private readonly computeParamsF32 = new Float32Array(this.computeParamsScratch);
  private readonly packerScratch = new MeshPackerScratch();

  private opaqueVbo: MinimalGPUBuffer | null = null;
  private opaqueVboBytes = 0;
  private opaqueVboHasStorageUsage = false;
  private translucentVbo: MinimalGPUBuffer | null = null;
  private translucentVboBytes = 0;

  private computeQuadInBuf: MinimalGPUBuffer | null = null;
  private computeQuadInBytes = 0;
  private computeMatInBuf: MinimalGPUBuffer | null = null;
  private computeMatInBytes = 0;
  private computeBindGroup: MinimalGPUBindGroup | null = null;
  private computeBindGroupKey = '';

  private msaaColorTex: MinimalGPUTexture | null = null;
  private msaaColorView: MinimalGPUTextureView | null = null;
  private depthTex: MinimalGPUTexture | null = null;
  private depthView: MinimalGPUTextureView | null = null;
  private targetWidth = 0;
  private targetHeight = 0;

  private disposed = false;
  private deviceLost = false;
  private lastUploadMode: StudioGpuUploadMode = 'welded-quads';
  private lastComputeWorkgroups = 0;
  private uploadedStaticRigKey = '';
  private uploadedStaticRigQuadCount = 0;
  private staticRigUploadCount = 0;
  private staticRigReuseFrameCount = 0;

  getLastUploadMode(): StudioGpuUploadMode {
    return this.lastUploadMode;
  }

  getLastComputeWorkgroups(): number {
    return this.lastComputeWorkgroups;
  }

  getComputeStaticRigStats(): {
    readonly uploads: number;
    readonly reusedFrames: number;
    readonly activeKey: string;
  } {
    return {
      uploads: this.staticRigUploadCount,
      reusedFrames: this.staticRigReuseFrameCount,
      activeKey: this.uploadedStaticRigKey,
    };
  }

  hasComputeTessellation(): boolean {
    return (
      !this.disposed &&
      !this.deviceLost &&
      this.computeTessellationPipeline !== null &&
      this.computeParamsBuffer !== null
    );
  }

  /**
   * Direct WGSL `@compute` 1:4 Phong curved tessellation entry point.
   * Uploads only 1x base quads (`36` floats/quad) + material metadata (`4` floats/quad)
   * and executes `csTessellateMain` on GPU directly into `opaqueVbo` before `beginRenderPass`.
   */
  renderComputeTessellatedQuads(
    params: Omit<
      StudioWebGLRenderParams,
      | 'quads'
      | 'computeBaseQuadsIn'
      | 'computeBaseQuadMatIn'
      | 'computeBaseQuadCount'
      | 'computeCurvatureStrength'
      | 'computeAoIntensity'
    > & {
      readonly baseQuadsIn: Float32Array;
      readonly baseQuadMatIn: Float32Array;
      readonly baseQuadCount: number;
      readonly curvatureStrength?: number;
      readonly aoIntensity?: number;
      readonly translucentQuads?: readonly StudioQuadFace[];
    },
  ): {
    readonly ok: boolean;
    readonly triangles: number;
    readonly pixelWidth: number;
    readonly pixelHeight: number;
  } {
    return this.render({
      camera: params.camera,
      keyDir: params.keyDir,
      fillDir: params.fillDir,
      shader: params.shader,
      physicalLines: params.physicalLines,
      quads: params.translucentQuads ?? [],
      computeBaseQuadsIn: params.baseQuadsIn,
      computeBaseQuadMatIn: params.baseQuadMatIn,
      computeBaseQuadCount: params.baseQuadCount,
      computeCurvatureStrength: params.curvatureStrength,
      computeAoIntensity: params.aoIntensity,
    });
  }

  /**
   * Direct zero-copy entry point uploading a pre-assembled 16-float-stride (`64` B/vertex)
   * worker `Float32Array` straight into `GPUBuffer` via `device.queue.writeBuffer` without
   * unpacking `StudioQuadFace[]`.
   */
  renderPackedGpuBuffer(
    params: Omit<
      StudioWebGLRenderParams,
      'quads' | 'prepackedOpaqueVertices' | 'prepackedOpaqueVertexCount' | 'prepackedOpaqueTriangles'
    > & {
      readonly gpuOpaqueVertices: Float32Array;
      readonly gpuOpaqueVertexCount: number;
      readonly gpuOpaqueTriangles?: number;
      readonly translucentQuads?: readonly StudioQuadFace[];
    },
  ): {
    readonly ok: boolean;
    readonly triangles: number;
    readonly pixelWidth: number;
    readonly pixelHeight: number;
  } {
    return this.render({
      camera: params.camera,
      keyDir: params.keyDir,
      fillDir: params.fillDir,
      shader: params.shader,
      physicalLines: params.physicalLines,
      quads: params.translucentQuads ?? [],
      prepackedOpaqueVertices: params.gpuOpaqueVertices,
      prepackedOpaqueVertexCount: params.gpuOpaqueVertexCount,
      prepackedOpaqueTriangles: params.gpuOpaqueTriangles,
    });
  }

  private constructor(
    canvas: HTMLCanvasElement,
    device: MinimalGPUDevice,
    context: MinimalGPUCanvasContext,
    format: string,
    opaquePipeline: MinimalGPURenderPipeline,
    translucentPipeline: MinimalGPURenderPipeline,
    computeTessellationPipeline: MinimalGPUComputePipeline | null,
    computeParamsBuffer: MinimalGPUBuffer | null,
    uniformBuffer: MinimalGPUBuffer,
    opaqueBindGroup: MinimalGPUBindGroup,
    translucentBindGroup: MinimalGPUBindGroup,
    surface: MinimalGPUTexture | null,
  ) {
    this.canvas = canvas;
    this.device = device;
    this.context = context;
    this.format = format;
    this.opaquePipeline = opaquePipeline;
    this.translucentPipeline = translucentPipeline;
    this.computeTessellationPipeline = computeTessellationPipeline;
    this.computeParamsBuffer = computeParamsBuffer;
    this.uniformBuffer = uniformBuffer;
    this.opaqueBindGroup = opaqueBindGroup;
    this.translucentBindGroup = translucentBindGroup;
    this.surface = surface;
  }

  /**
   * Creates a Priority-1 WebGPU renderer with 4x MSAA + `depth24plus` depth testing
   * and optional WGSL `@compute` 1:4 Phong curved tessellation pipeline.
   * Returns `null` cleanly when WebGPU or an adapter/device is unavailable.
   */
  static async create(options?: {
    readonly targetCanvas?: HTMLCanvasElement;
    readonly gpu?: MinimalNavigatorGPU | null;
    readonly onDeviceLost?: (info: MinimalGPUDeviceLostInfo) => void;
  }): Promise<Studio3DWebGPURenderer | null> {
    const gpu = options?.gpu !== undefined ? options.gpu : readNavigatorGpu();
    if (!gpu) return null;

    if (
      !options?.targetCanvas &&
      (typeof document === 'undefined' || typeof document.createElement !== 'function')
    ) {
      return null;
    }
    const canvas = options?.targetCanvas ?? document.createElement('canvas');
    if (typeof canvas.getContext !== 'function') return null;

    let adapter: MinimalGPUAdapter | null;
    try {
      adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
    } catch {
      return null;
    }
    if (!adapter) return null;

    let device: MinimalGPUDevice;
    try {
      device = await adapter.requestDevice();
    } catch {
      return null;
    }
    if (!device) return null;

    let context: MinimalGPUCanvasContext | null;
    try {
      context = canvas.getContext('webgpu') as unknown as MinimalGPUCanvasContext | null;
    } catch {
      device.destroy();
      return null;
    }
    if (!context || typeof context.configure !== 'function') {
      device.destroy();
      return null;
    }

    const format =
      typeof gpu.getPreferredCanvasFormat === 'function'
        ? gpu.getPreferredCanvasFormat()
        : 'bgra8unorm';

    try {
      context.configure({
        device,
        format,
        alphaMode: 'premultiplied',
        usage: GPU_TEXTURE_USAGE_RENDER_ATTACHMENT | GPU_TEXTURE_USAGE_COPY_SRC,
      });

      // Compute and render pipelines use separate auto-layouts.

      let computeTessellationPipeline: MinimalGPUComputePipeline | null = null;
      let computeParamsBuffer: MinimalGPUBuffer | null = null;
      if (typeof device.createComputePipeline === 'function') {
        try {
          const computeModule = device.createShaderModule({
            label: 'studio3d-phong-tessellation-compute-wgsl',
            code: STUDIO_3D_WGSL_TESSELLATION_COMPUTE_SHADER,
          });
          computeTessellationPipeline = device.createComputePipeline({
            label: 'studio3d-phong-tessellation-compute',
            layout: 'auto',
            compute: {
              module: computeModule,
              entryPoint: 'csTessellateMain',
            },
          });
          computeParamsBuffer = device.createBuffer({
            label: 'studio3d-tess-compute-params',
            size: COMPUTE_PARAMS_BYTES,
            usage: GPU_BUFFER_USAGE_UNIFORM | GPU_BUFFER_USAGE_COPY_DST,
          });
        } catch {
          computeTessellationPipeline = null;
          computeParamsBuffer?.destroy();
          computeParamsBuffer = null;
        }
      }

      const uniformBuffer = device.createBuffer({
        label: 'studio3d-uniforms',
        size: UNIFORM_FLOATS * 4,
        usage: GPU_BUFFER_USAGE_UNIFORM | GPU_BUFFER_USAGE_COPY_DST,
      });

      const textured = device.createSampler && device.queue.writeTexture
        ? await createStudioPasses(device, format, uniformBuffer, true)
        : null;
      const passes = textured ?? await createStudioPasses(device, format, uniformBuffer, false);
      if (!passes) {
        uniformBuffer.destroy();
        computeParamsBuffer?.destroy();
        context.unconfigure?.();
        device.destroy();
        return null;
      }

      const instance = new Studio3DWebGPURenderer(
        canvas,
        device,
        context,
        format,
        passes.opaquePipeline,
        passes.translucentPipeline,
        computeTessellationPipeline,
        computeParamsBuffer,
        uniformBuffer,
        passes.opaqueBindGroup,
        passes.translucentBindGroup,
        passes.surface,
      );

      if (device.lost && typeof device.lost.then === 'function') {
        void device.lost.then((info) => {
          instance.deviceLost = true;
          if (!instance.disposed) {
            options?.onDeviceLost?.(info);
          }
        });
      }

      return instance;
    } catch {
      try {
        device.destroy();
      } catch {
        // Ignore teardown failure on broken driver
      }
      return null;
    }
  }

  isAvailable(): boolean {
    return !this.disposed && !this.deviceLost;
  }

  hasSurfaceDetail(): boolean {
    return this.isAvailable() && this.surface !== null;
  }

  private ensureAttachments(width: number, height: number): void {
    if (
      this.targetWidth === width &&
      this.targetHeight === height &&
      this.msaaColorView &&
      this.depthView
    ) {
      return;
    }
    this.msaaColorTex?.destroy();
    this.depthTex?.destroy();

    this.targetWidth = width;
    this.targetHeight = height;

    this.msaaColorTex = this.device.createTexture({
      label: 'studio3d-msaa4-color',
      size: [width, height],
      sampleCount: MSAA_SAMPLE_COUNT,
      format: this.format,
      usage: GPU_TEXTURE_USAGE_RENDER_ATTACHMENT,
    });
    this.msaaColorView = this.msaaColorTex.createView();

    this.depthTex = this.device.createTexture({
      label: 'studio3d-msaa4-depth24plus',
      size: [width, height],
      sampleCount: MSAA_SAMPLE_COUNT,
      format: 'depth24plus',
      usage: GPU_TEXTURE_USAGE_RENDER_ATTACHMENT,
    });
    this.depthView = this.depthTex.createView();
  }

  private ensureVertexBuffer(
    kind: 'opaque' | 'translucent',
    byteLength: number,
    requireStorage = false,
  ): MinimalGPUBuffer {
    const aligned = Math.max(256, Math.ceil(byteLength / 4) * 4);
    if (kind === 'opaque') {
      const wantStorage = requireStorage || this.computeTessellationPipeline !== null;
      if (
        !this.opaqueVbo ||
        aligned > this.opaqueVboBytes ||
        (wantStorage && !this.opaqueVboHasStorageUsage)
      ) {
        this.opaqueVbo?.destroy();
        this.opaqueVboBytes = Math.max(aligned, this.opaqueVboBytes * 2);
        this.opaqueVboHasStorageUsage = wantStorage;
        this.opaqueVbo = this.device.createBuffer({
          label: 'studio3d-opaque-vbo',
          size: this.opaqueVboBytes,
          usage:
            GPU_BUFFER_USAGE_VERTEX |
            GPU_BUFFER_USAGE_COPY_DST |
            (wantStorage ? GPU_BUFFER_USAGE_STORAGE : 0),
        });
        this.computeBindGroup = null;
        this.computeBindGroupKey = '';
      }
      return this.opaqueVbo;
    }
    if (!this.translucentVbo || aligned > this.translucentVboBytes) {
      this.translucentVbo?.destroy();
      this.translucentVboBytes = Math.max(aligned, this.translucentVboBytes * 2);
      this.translucentVbo = this.device.createBuffer({
        label: 'studio3d-translucent-vbo',
        size: this.translucentVboBytes,
        usage: GPU_BUFFER_USAGE_VERTEX | GPU_BUFFER_USAGE_COPY_DST,
      });
    }
    return this.translucentVbo;
  }

  private ensureComputeInputBuffers(
    quadByteLength: number,
    matByteLength: number,
    targetOpaqueVbo: MinimalGPUBuffer,
  ): {
    readonly quadBuf: MinimalGPUBuffer;
    readonly matBuf: MinimalGPUBuffer;
    readonly bindGroup: MinimalGPUBindGroup;
    readonly reallocatedInputBuffers: boolean;
  } {
    const alignedQuad = Math.max(256, Math.ceil(quadByteLength / 16) * 16);
    const alignedMat = Math.max(64, Math.ceil(matByteLength / 16) * 16);
    let invalidated = false;

    if (!this.computeQuadInBuf || alignedQuad > this.computeQuadInBytes) {
      this.computeQuadInBuf?.destroy();
      this.computeQuadInBytes = Math.max(alignedQuad, this.computeQuadInBytes * 2);
      this.computeQuadInBuf = this.device.createBuffer({
        label: 'studio3d-tess-base-quads-storage',
        size: this.computeQuadInBytes,
        usage: GPU_BUFFER_USAGE_STORAGE | GPU_BUFFER_USAGE_COPY_DST,
      });
      invalidated = true;
    }

    if (!this.computeMatInBuf || alignedMat > this.computeMatInBytes) {
      this.computeMatInBuf?.destroy();
      this.computeMatInBytes = Math.max(alignedMat, this.computeMatInBytes * 2);
      this.computeMatInBuf = this.device.createBuffer({
        label: 'studio3d-tess-base-mat-storage',
        size: this.computeMatInBytes,
        usage: GPU_BUFFER_USAGE_STORAGE | GPU_BUFFER_USAGE_COPY_DST,
      });
      invalidated = true;
    }

    const nextKey = `${this.computeQuadInBytes}:${this.computeMatInBytes}:${this.opaqueVboBytes}`;
    if (invalidated || !this.computeBindGroup || this.computeBindGroupKey !== nextKey) {
      this.computeBindGroupKey = nextKey;
      this.computeBindGroup = this.device.createBindGroup({
        label: 'studio3d-tess-compute-bindgroup',
        layout: this.computeTessellationPipeline!.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: this.computeParamsBuffer! } },
          { binding: 1, resource: { buffer: this.computeQuadInBuf } },
          { binding: 2, resource: { buffer: this.computeMatInBuf } },
          { binding: 3, resource: { buffer: targetOpaqueVbo } },
        ],
      });
    }

    return {
      quadBuf: this.computeQuadInBuf,
      matBuf: this.computeMatInBuf,
      bindGroup: this.computeBindGroup,
      reallocatedInputBuffers: invalidated,
    };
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

    try {
      this.ensureAttachments(pixelWidth, pixelHeight);
      const hasAuxQuads = quads.length > 0 || Boolean(physicalLines && physicalLines.length > 0);
      const auxPacked = hasAuxQuads
        ? triangulateAndWeldQuads(quads, {
            physicalLines,
            camera,
            scratch: this.packerScratch,
          })
        : {
            opaqueData: this.packerScratch.opaque.subarray(0, 0),
            opaqueVertexCount: 0,
            translucentData: this.packerScratch.translucent.subarray(0, 0),
            translucentVertexCount: 0,
            weldedVertexBuckets: 0,
            totalTriangles: 0,
          };

      const shadowKin = params.contactShadowKinematics;
      const fallbackKin = params.computeKinematics;
      const shadowTravelM = shadowKin?.carriageTravelM ?? fallbackKin?.carriageTravelM ?? 0;
      const shadowPitchRad = shadowKin?.mannequinPitchRad ?? fallbackKin?.mannequinPitchRad ?? 0;
      const shadowStretchDelta =
        shadowKin?.springStretchDelta ??
        (typeof fallbackKin?.springStretchRatio === 'number'
          ? fallbackKin.springStretchRatio - 1
          : 0);
      const shadowLiftZ = shadowKin?.mannequinLiftZ ?? fallbackKin?.mannequinOffsetZ ?? 0;

      const u = this.uniformScratch;
      u[0] = camera.camPos[0];
      u[1] = camera.camPos[1];
      u[2] = camera.camPos[2];
      u[3] = SHADER_MODE_TO_F32[shader];
      u[4] = camera.camFwd[0];
      u[5] = camera.camFwd[1];
      u[6] = camera.camFwd[2];
      u[7] = shadowTravelM;
      u[8] = camera.camRight[0];
      u[9] = camera.camRight[1];
      u[10] = camera.camRight[2];
      u[11] = shadowPitchRad;
      u[12] = camera.camUp[0];
      u[13] = camera.camUp[1];
      u[14] = camera.camUp[2];
      u[15] = shadowStretchDelta;
      u[16] = (2 * camera.focal) / Math.max(1, camera.width);
      u[17] = (2 * camera.focal) / Math.max(1, camera.height);
      u[18] = NEAR_PLANE;
      u[19] = FAR_PLANE;
      u[20] = keyDir[0];
      u[21] = keyDir[1];
      u[22] = keyDir[2];
      u[23] = shadowLiftZ;
      u[24] = fillDir[0];
      u[25] = fillDir[1];
      u[26] = fillDir[2];
      u[27] = 0;

      this.device.queue.writeBuffer(this.uniformBuffer, 0, u);

      let opaqueBuf: MinimalGPUBuffer | null = null;
      let totalOpaqueVertexCount = 0;
      let totalTriangles = auxPacked.totalTriangles;
      let pendingComputeDispatch: {
        readonly bindGroup: MinimalGPUBindGroup;
        readonly workgroups: number;
      } | null = null;
      this.lastComputeWorkgroups = 0;

      const requestedComputeQuads =
        params.computeBaseQuadsIn && (params.computeBaseQuadCount ?? 0) > 0
          ? Math.min(
              params.computeBaseQuadCount!,
              Math.floor(params.computeBaseQuadsIn.length / 36),
            )
          : 0;

      if (
        requestedComputeQuads > 0 &&
        this.computeTessellationPipeline &&
        this.computeParamsBuffer
      ) {
        this.lastUploadMode = 'wgsl-compute-tessellation';
        const computeVertCount = requestedComputeQuads * VERTICES_PER_TESSELLATED_QUAD;
        const computeVertBytes =
          computeVertCount * FLOATS_PER_VERTEX * Float32Array.BYTES_PER_ELEMENT;
        const auxOpaqueBytes =
          auxPacked.opaqueVertexCount > 0 ? auxPacked.opaqueData.byteLength : 0;
        const totalOpaqueBytes = auxOpaqueBytes + computeVertBytes;

        opaqueBuf = this.ensureVertexBuffer('opaque', totalOpaqueBytes, true);
        if (auxOpaqueBytes > 0) {
          this.device.queue.writeBuffer(opaqueBuf, 0, auxPacked.opaqueData);
        }

        const quadFloats = requestedComputeQuads * 36;
        const quadSlice =
          params.computeBaseQuadsIn!.length === quadFloats
            ? params.computeBaseQuadsIn!
            : params.computeBaseQuadsIn!.subarray(0, quadFloats);

        const matFloats = requestedComputeQuads * 4;
        let matSlice: Float32Array;
        if (params.computeBaseQuadMatIn && params.computeBaseQuadMatIn.length >= matFloats) {
          matSlice =
            params.computeBaseQuadMatIn.length === matFloats
              ? params.computeBaseQuadMatIn
              : params.computeBaseQuadMatIn.subarray(0, matFloats);
        } else {
          matSlice = new Float32Array(matFloats);
          for (let qi = 0; qi < requestedComputeQuads; qi += 1) {
            matSlice[qi * 4] = 1;
            matSlice[qi * 4 + 2] = 0.38;
          }
        }

        const computeIo = this.ensureComputeInputBuffers(
          quadSlice.byteLength,
          matSlice.byteLength,
          opaqueBuf,
        );
        const rigKey = params.computeStaticRigKey?.trim() ?? '';
        const canReuseStaticRigBuffers =
          rigKey.length > 0 &&
          !computeIo.reallocatedInputBuffers &&
          this.uploadedStaticRigKey === rigKey &&
          this.uploadedStaticRigQuadCount === requestedComputeQuads;

        if (canReuseStaticRigBuffers) {
          this.staticRigReuseFrameCount += 1;
        } else {
          this.device.queue.writeBuffer(computeIo.quadBuf, 0, quadSlice);
          this.device.queue.writeBuffer(computeIo.matBuf, 0, matSlice);
          this.uploadedStaticRigKey = rigKey;
          this.uploadedStaticRigQuadCount = requestedComputeQuads;
          if (rigKey.length > 0) {
            this.staticRigUploadCount += 1;
          }
        }

        const kin = params.computeKinematics;
        this.computeParamsU32[0] = requestedComputeQuads >>> 0;
        this.computeParamsU32[1] = auxPacked.opaqueVertexCount >>> 0;
        this.computeParamsF32[2] = params.computeCurvatureStrength ?? 0.76;
        this.computeParamsF32[3] = params.computeAoIntensity ?? 0.52;
        this.computeParamsF32[4] = kin?.carriageTravelM ?? 0;
        this.computeParamsF32[5] = kin?.springStretchRatio ?? 1;
        this.computeParamsF32[6] = kin?.springAnchorX ?? -0.98;
        this.computeParamsF32[7] = kin?.pivotThetaRad ?? 0;
        this.computeParamsF32[8] = kin?.mannequinOffsetX ?? 0;
        this.computeParamsF32[9] = kin?.mannequinOffsetZ ?? 0;
        this.computeParamsF32[10] = kin?.mannequinPitchRad ?? 0;
        this.computeParamsF32[11] = kin?.mannequinRollRad ?? 0;
        this.computeParamsF32[12] = kin?.mannequinPivotX ?? -0.04;
        this.computeParamsF32[13] = kin?.mannequinPivotZ ?? 0.46;
        this.computeParamsF32[14] = kin?.rotaryPivotX ?? 0;
        this.computeParamsF32[15] = kin?.rotaryPivotZ ?? 0;
        this.device.queue.writeBuffer(this.computeParamsBuffer, 0, this.computeParamsF32);

        const workgroups = Math.ceil(requestedComputeQuads / WGSL_COMPUTE_WORKGROUP_SIZE);
        pendingComputeDispatch = {
          bindGroup: computeIo.bindGroup,
          workgroups,
        };
        this.lastComputeWorkgroups = workgroups;
        totalOpaqueVertexCount = auxPacked.opaqueVertexCount + computeVertCount;
        totalTriangles += requestedComputeQuads * 8;
      } else if (requestedComputeQuads > 0) {
        // Device without compute shader pipeline support: run deterministic CPU reference into VBO
        this.lastUploadMode = 'zero-copy-worker-vbo';
        const refVertices = evaluateWgslComputeTessellationCpuReference({
          baseQuadsIn: params.computeBaseQuadsIn!,
          baseQuadMatIn: params.computeBaseQuadMatIn,
          baseQuadCount: requestedComputeQuads,
          curvatureStrength: params.computeCurvatureStrength,
          aoIntensity: params.computeAoIntensity,
          kinematics: params.computeKinematics,
        });
        const auxOpaqueBytes =
          auxPacked.opaqueVertexCount > 0 ? auxPacked.opaqueData.byteLength : 0;
        const totalOpaqueBytes = refVertices.byteLength + auxOpaqueBytes;
        opaqueBuf = this.ensureVertexBuffer('opaque', totalOpaqueBytes);
        this.device.queue.writeBuffer(opaqueBuf, 0, refVertices);
        if (auxOpaqueBytes > 0) {
          this.device.queue.writeBuffer(opaqueBuf, refVertices.byteLength, auxPacked.opaqueData);
        }
        totalOpaqueVertexCount =
          requestedComputeQuads * VERTICES_PER_TESSELLATED_QUAD + auxPacked.opaqueVertexCount;
        totalTriangles += requestedComputeQuads * 8;
      } else if (params.prepackedOpaqueVertices && (params.prepackedOpaqueVertexCount ?? 0) > 0) {
        // True Zero-Copy Worker Float32Array -> WebGPU GPUBuffer upload (`queue.writeBuffer`)
        this.lastUploadMode = 'zero-copy-worker-vbo';
        const directVertCount = Math.min(
          params.prepackedOpaqueVertexCount!,
          Math.floor(params.prepackedOpaqueVertices.length / FLOATS_PER_VERTEX),
        );
        const directFloats = directVertCount * FLOATS_PER_VERTEX;
        const directSlice =
          params.prepackedOpaqueVertices.length === directFloats
            ? params.prepackedOpaqueVertices
            : params.prepackedOpaqueVertices.subarray(0, directFloats);
        const totalOpaqueBytes =
          directSlice.byteLength +
          (auxPacked.opaqueVertexCount > 0 ? auxPacked.opaqueData.byteLength : 0);
        if (totalOpaqueBytes > 0) {
          opaqueBuf = this.ensureVertexBuffer('opaque', totalOpaqueBytes);
          if (directSlice.byteLength > 0) {
            this.device.queue.writeBuffer(opaqueBuf, 0, directSlice);
          }
          if (auxPacked.opaqueVertexCount > 0) {
            this.device.queue.writeBuffer(opaqueBuf, directSlice.byteLength, auxPacked.opaqueData);
          }
          totalOpaqueVertexCount = directVertCount + auxPacked.opaqueVertexCount;
        }
        totalTriangles += params.prepackedOpaqueTriangles ?? Math.floor(directVertCount / 3);
      } else if (params.packedTessellatedQuads && (params.packedTessellatedQuadCount ?? 0) > 0) {
        // Direct packed Float32Array -> scratch VBO streamer (zero `StudioQuadFace[]` allocation)
        this.lastUploadMode = 'direct-packed-quads';
        const streamed = packSimdTessellatedBufferDirectToGpuScratch(
          params.packedTessellatedQuads,
          params.packedTessellatedQuadCount!,
          params.packedSourceQuadMeta,
          {
            scratch: this.packerScratch,
            startVertexOffset: auxPacked.opaqueVertexCount,
            surfaceSpans: params.packedSurfaceSpans,
          },
        );
        if (streamed.opaqueVertexCount > 0) {
          opaqueBuf = this.ensureVertexBuffer('opaque', streamed.opaqueData.byteLength);
          this.device.queue.writeBuffer(opaqueBuf, 0, streamed.opaqueData);
          totalOpaqueVertexCount = streamed.opaqueVertexCount;
        }
        totalTriangles += streamed.addedTriangles;
      } else {
        this.lastUploadMode = 'welded-quads';
        if (auxPacked.opaqueVertexCount > 0) {
          opaqueBuf = this.ensureVertexBuffer('opaque', auxPacked.opaqueData.byteLength);
          this.device.queue.writeBuffer(opaqueBuf, 0, auxPacked.opaqueData);
          totalOpaqueVertexCount = auxPacked.opaqueVertexCount;
        }
      }

      let translucentBuf: MinimalGPUBuffer | null = null;
      if (auxPacked.translucentVertexCount > 0) {
        translucentBuf = this.ensureVertexBuffer(
          'translucent',
          auxPacked.translucentData.byteLength,
        );
        this.device.queue.writeBuffer(translucentBuf, 0, auxPacked.translucentData);
      }

      const resolveView = this.context.getCurrentTexture().createView();
      const encoder = this.device.createCommandEncoder({ label: 'studio3d-frame-encoder' });

      if (
        pendingComputeDispatch &&
        this.computeTessellationPipeline &&
        typeof encoder.beginComputePass === 'function'
      ) {
        const computePass = encoder.beginComputePass({
          label: 'studio3d-phong-tessellation-compute-pass',
        });
        computePass.setPipeline(this.computeTessellationPipeline);
        computePass.setBindGroup(0, pendingComputeDispatch.bindGroup);
        computePass.dispatchWorkgroups(pendingComputeDispatch.workgroups);
        computePass.end();
      }

      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: this.msaaColorView,
            resolveTarget: resolveView,
            clearValue: { r: 0, g: 0, b: 0, a: 0 },
            loadOp: 'clear',
            storeOp: 'discard',
          },
        ],
        depthStencilAttachment: {
          view: this.depthView,
          depthClearValue: 1.0,
          depthLoadOp: 'clear',
          depthStoreOp: 'discard',
        },
      });

      if (opaqueBuf && totalOpaqueVertexCount > 0) {
        pass.setPipeline(this.opaquePipeline);
        pass.setBindGroup(0, this.opaqueBindGroup);
        pass.setVertexBuffer(0, opaqueBuf);
        pass.draw(totalOpaqueVertexCount);
      }

      if (translucentBuf && auxPacked.translucentVertexCount > 0) {
        pass.setPipeline(this.translucentPipeline);
        pass.setBindGroup(0, this.translucentBindGroup);
        pass.setVertexBuffer(0, translucentBuf);
        pass.draw(auxPacked.translucentVertexCount);
      }

      pass.end();
      this.device.queue.submit([encoder.finish()]);

      return {
        ok: true,
        triangles: totalTriangles,
        pixelWidth,
        pixelHeight,
      };
    } catch {
      return { ok: false, triangles: 0, pixelWidth: 0, pixelHeight: 0 };
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    try {
      this.surface?.destroy();
      this.msaaColorTex?.destroy();
      this.depthTex?.destroy();
      this.opaqueVbo?.destroy();
      this.translucentVbo?.destroy();
      this.computeQuadInBuf?.destroy();
      this.computeMatInBuf?.destroy();
      this.computeParamsBuffer?.destroy();
      this.uniformBuffer.destroy();
      this.context.unconfigure?.();
      this.device.destroy();
    } catch {
      // Ignore teardown errors if device already lost
    }
    this.msaaColorTex = null;
    this.msaaColorView = null;
    this.depthTex = null;
    this.depthView = null;
    this.opaqueVbo = null;
    this.translucentVbo = null;
    this.computeQuadInBuf = null;
    this.computeMatInBuf = null;
    this.computeBindGroup = null;
    this.canvas.width = 0;
    this.canvas.height = 0;
  }
}

export interface Studio3DBackendAcquisitionResult {
  readonly backend: Studio3DRenderBackend;
  readonly renderer: Studio3DGpuRenderer | null;
}

/**
 * Resolves the highest-priority available 3D rendering backend:
 * 1. WebGPU (`webgpu`) — always preferred whenever `navigator.gpu` & adapter/device succeed
 * 2. WebGL2 (`webgl2`) — automatic fallback when WebGPU is unavailable
 * 3. Canvas 2D (`canvas2d`) — safe fallback when neither GPU API is available
 */
export async function acquirePreferredStudio3DBackend(options?: {
  readonly webgpuCanvas?: HTMLCanvasElement;
  readonly webgl2Canvas?: HTMLCanvasElement;
  readonly gpu?: MinimalNavigatorGPU | null;
  readonly onDeviceLost?: (info: MinimalGPUDeviceLostInfo) => void;
}): Promise<Studio3DBackendAcquisitionResult> {
  const webgpu = await Studio3DWebGPURenderer.create({
    targetCanvas: options?.webgpuCanvas,
    gpu: options?.gpu,
    onDeviceLost: options?.onDeviceLost,
  });
  if (webgpu) {
    return { backend: 'webgpu', renderer: webgpu };
  }

  const webgl2 = Studio3DWebGL2Renderer.create(options?.webgl2Canvas);
  if (webgl2) {
    return { backend: 'webgl2', renderer: webgl2 };
  }

  return { backend: 'canvas2d', renderer: null };
}

let sharedWebgpuRenderer: Studio3DWebGPURenderer | null | undefined;
let sharedWebgpuInitPromise: Promise<Studio3DWebGPURenderer | null> | null = null;

/**
 * Non-blocking shared Priority-1 WebGPU accessor for direct `renderRealtimeStudio3DFrame`
 * callers (e.g. `LiveStageKinematicDiagram`). Initiates WebGPU asynchronously on first call
 * and serves WebGPU immediately on every subsequent frame once ready.
 */
export function getSharedStudio3DWebGPURenderer(): Studio3DWebGPURenderer | null {
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    return null;
  }
  if (sharedWebgpuRenderer && sharedWebgpuRenderer.isAvailable()) {
    return sharedWebgpuRenderer;
  }
  if (sharedWebgpuRenderer === null) {
    return null;
  }
  if (!sharedWebgpuInitPromise && readNavigatorGpu()) {
    sharedWebgpuInitPromise = Studio3DWebGPURenderer.create({
      onDeviceLost: () => {
        sharedWebgpuRenderer?.dispose();
        sharedWebgpuRenderer = undefined;
        sharedWebgpuInitPromise = null;
      },
    }).then((renderer) => {
      sharedWebgpuRenderer = renderer;
      sharedWebgpuInitPromise = null;
      return renderer;
    });
  }
  return null;
}

export function resetSharedStudio3DWebGPURendererForTests(): void {
  if (sharedWebgpuRenderer) {
    sharedWebgpuRenderer.dispose();
  }
  sharedWebgpuRenderer = undefined;
  sharedWebgpuInitPromise = null;
}
