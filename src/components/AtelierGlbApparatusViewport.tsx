import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Crosshair, Eye, Gauge, Orbit, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import type { ApparatusType, PilatesExercise } from '../types/pilates';
import {
  ATELIER_APPARATUS_SUITE_GLB_URL,
  ATELIER_CAMERA_ANGLE_PRESETS,
  ATELIER_HOLD_SNAP_ELAPSED_MS,
  ATELIER_MOTION_KEYFRAME_PRESETS,
  ATELIER_SPRING_ANCHOR_X,
  ATELIER_START_SNAP_ELAPSED_MS,
  buildAtelierSchematicOverlay,
  computeSpringStretchRatio,
  evaluateAtelierMotionPresetAtMs,
  getCachedAtelierApparatusSuiteGlb,
  inferDefaultMotionPresetForApparatus,
  loadAtelierApparatusSuiteGlb,
  matchExerciseToAtelierMotionProfile,
  resolveAtelierCameraAngleOrbit,
  type AtelierCameraAnglePresetId,
  type AtelierCoachTempoBridgeId,
  type AtelierKeyframeSnapTarget,
  type AtelierMotionPresetId,
  type AtelierMotionPresetSpec,
  type AtelierMotionViewApparatus,
  type AtelierPlaybackRate,
  type SpringToken,
} from '../utils/atelierSchematic3dOverlay';
import {
  DEFAULT_APPARATUS_PIVOTS,
  buildDynamicApparatusQuads,
  type ApparatusDynamicAsset,
  type ApparatusDynamicNode,
  type ApparatusPivotMetadata,
} from '../utils/apparatusDynamicGlbLoader';
import {
  Studio3DWebGL2Renderer,
  type Studio3DGpuRenderer,
  type StudioQuadFace,
  type StudioWebGLCameraParams,
  type Vec3,
} from '../utils/studio3dWebgl2Renderer';
import { Studio3DWebGPURenderer } from '../utils/studio3dWebgpuRenderer';
import {
  computeSpringHarmonicBoostViaWasm64Simd,
  initPilatesWasm64Bridge,
  tessellatePackedPbrQuadsViaWasm64Simd,
} from '../wasm/pilatesWasm64Bridge';

/**
 * Optional runtime Three.js WebGL bridge contract so externally injected `window.THREE`
 * (or test/host runtime Three.js instances) mounts real `THREE.Scene` + `THREE.BufferGeometry`
 * from `pilates_atelier_apparatus_suite.glb` without adding bundle bloat or offline CDN failures.
 */
export interface MinimalThreeRuntime {
  readonly Scene: new () => {
    add(obj: unknown): void;
  };
  readonly Group: new () => {
    rotation: { x: number; y: number; z: number };
    add(obj: unknown): void;
  };
  readonly PerspectiveCamera: new (
    fov: number,
    aspect: number,
    near: number,
    far: number,
  ) => {
    position: { set(x: number, y: number, z: number): void };
    lookAt(x: number, y: number, z: number): void;
    aspect: number;
    updateProjectionMatrix(): void;
  };
  readonly DirectionalLight: new (color: number, intensity: number) => {
    position: { set(x: number, y: number, z: number): void };
  };
  readonly AmbientLight: new (color: number, intensity: number) => unknown;
  readonly BufferGeometry: new () => {
    setAttribute(name: string, attr: unknown): void;
    setIndex(indices: number[]): void;
    dispose(): void;
  };
  readonly Float32BufferAttribute: new (array: Float32Array, itemSize: number) => unknown;
  readonly MeshStandardMaterial: new (params: {
    vertexColors?: boolean;
    roughness?: number;
    metalness?: number;
  }) => { dispose(): void };
  readonly Mesh: new (geometry: unknown, material: unknown) => unknown;
  readonly WebGLRenderer: new (params: {
    canvas: HTMLCanvasElement;
    antialias?: boolean;
    alpha?: boolean;
  }) => {
    setSize(w: number, h: number, updateStyle?: boolean): void;
    render(scene: unknown, camera: unknown): void;
    dispose(): void;
  };
}

export type AtelierGlbViewApparatus = AtelierMotionViewApparatus;

export interface AtelierGlbApparatusViewportProps {
  readonly exercise?: PilatesExercise | null;
  readonly initialApparatus?: AtelierGlbViewApparatus;
  readonly springOverride?: string;
  readonly defaultAutoPlay?: boolean;
  readonly externalAutoPlay?: boolean;
  readonly pipMode?: boolean;
  readonly cameraAnglePreset?: AtelierCameraAnglePresetId;
  readonly onCameraAnglePresetChange?: (preset: AtelierCameraAnglePresetId) => void;
  readonly showPipCameraChips?: boolean;
  readonly defaultUltraQualityBoost?: boolean;
  readonly coachTempoId?: AtelierCoachTempoBridgeId | null;
  readonly liveExcursionPct?: number;
  readonly compact?: boolean;
  readonly customGlbAsset?: ApparatusDynamicAsset | null;
  readonly customFetch?: typeof fetch;
  readonly threeRuntime?: MinimalThreeRuntime | null;
  readonly dataTestId?: string;
}

interface MannequinArticulatedPose {
  readonly offsetX: number;
  readonly offsetZ: number;
  readonly pitchDeg: number;
  readonly rollDeg: number;
}

const APPARATUS_TABS: readonly {
  readonly id: AtelierGlbViewApparatus;
  readonly labelKo: string;
}[] = [
  { id: 'reformer', labelKo: '리포머' },
  { id: 'cadillac', labelKo: '캐딜락' },
  { id: 'chair', labelKo: '운다 체어' },
  { id: 'barrel', labelKo: '래더 바렐' },
  { id: 'spine-corrector', labelKo: '스파인 코렉터' },
  { id: 'mat', labelKo: '매트' },
];

const SPRING_TOKENS: readonly SpringToken[] = ['1Y', '1B', '1R', '2R', '2R1B', '3R'];
const MANNEQUIN_PIVOT_X = -0.04;
const MANNEQUIN_PIVOT_Z = 0.46;
const AUTOPLAY_INITIAL_SEED_MS = 1500;

function activeCoilCountForToken(token: SpringToken): number {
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

function buildStretchedSpringPositions(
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

function buildRotatedPivotBuffers(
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

function buildArticulatedMannequinBuffers(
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
    const lx = positionsZup[i]! - MANNEQUIN_PIVOT_X;
    const ly = positionsZup[i + 1]!;
    const lz = positionsZup[i + 2]! - MANNEQUIN_PIVOT_Z;

    const ry = ly * cosR - lz * sinR;
    const rz = ly * sinR + lz * cosR;

    positions[i] = MANNEQUIN_PIVOT_X + lx * cosT + rz * sinT + pose.offsetX;
    positions[i + 1] = ry;
    positions[i + 2] = MANNEQUIN_PIVOT_Z - lx * sinT + rz * cosT + pose.offsetZ;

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

function appendDynamicSpringCoilQuads(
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

function packQuadsForSimdTessellation(quads: readonly StudioQuadFace[]): Float32Array {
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

function unpackSimdTessellatedQuads(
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
      });
    }
  }
  return out;
}

function buildOrbitalCamera(
  yawDeg: number,
  pitchDeg: number,
  zoomScale: number,
  width: number,
  height: number,
  dpr = 1,
): StudioWebGLCameraParams {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (Math.max(-5, Math.min(72, pitchDeg)) * Math.PI) / 180;
  const radius = 3.55 / Math.max(0.65, Math.min(1.85, zoomScale));
  const target: Vec3 = [0, 0, 0.52];

  const cx = target[0] + radius * Math.cos(pitch) * Math.cos(yaw);
  const cy = target[1] + radius * Math.cos(pitch) * Math.sin(yaw);
  const cz = target[2] + radius * Math.sin(pitch);

  let fx = target[0] - cx;
  let fy = target[1] - cy;
  let fz = target[2] - cz;
  const fl = Math.hypot(fx, fy, fz) || 1;
  fx /= fl;
  fy /= fl;
  fz /= fl;

  let rx = fy * 1 - fz * 0;
  let ry = fz * 0 - fx * 1;
  let rz = fx * 0 - fy * 0;
  const rl = Math.hypot(rx, ry, rz) || 1;
  rx /= rl;
  ry /= rl;
  rz /= rl;

  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;

  return {
    camPos: [cx, cy, cz],
    camFwd: [fx, fy, fz],
    camRight: [rx, ry, rz],
    camUp: [ux, uy, uz],
    focal: Math.min(width, height) * 1.48,
    width,
    height,
    dpr,
  };
}

function appendMannequinNodeQuads(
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

function buildFallbackProceduralQuads(
  apparatus: AtelierGlbViewApparatus,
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

function paintSoftware2dProjection(
  ctx: CanvasRenderingContext2D,
  quads: readonly StudioQuadFace[],
  camera: StudioWebGLCameraParams,
): void {
  const { width, height, camPos, camFwd, camRight, camUp, focal } = camera;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#F8F6F0';
  ctx.fillRect(0, 0, width, height);

  const projected: {
    depth: number;
    pts: readonly [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ];
    fill: string;
  }[] = [];

  for (const q of quads) {
    let sumDepth = 0;
    let behind = false;
    const screenPts: [number, number][] = [];

    for (let i = 0; i < 4; i += 1) {
      const v = q.verts[i]!;
      const rx = v[0] - camPos[0];
      const ry = v[1] - camPos[1];
      const rz = v[2] - camPos[2];
      const zCam = rx * camFwd[0] + ry * camFwd[1] + rz * camFwd[2];
      if (zCam <= 0.15) {
        behind = true;
        break;
      }
      const xCam = rx * camRight[0] + ry * camRight[1] + rz * camRight[2];
      const yCam = rx * camUp[0] + ry * camUp[1] + rz * camUp[2];
      const sx = width * 0.5 + (xCam * focal) / zCam;
      const sy = height * 0.54 - (yCam * focal) / zCam;
      screenPts.push([sx, sy]);
      sumDepth += zCam;
    }

    if (behind || screenPts.length < 4) continue;
    const e1x = q.verts[1][0] - q.verts[0][0];
    const e1y = q.verts[1][1] - q.verts[0][1];
    const e1z = q.verts[1][2] - q.verts[0][2];
    const e2x = q.verts[2][0] - q.verts[0][0];
    const e2y = q.verts[2][1] - q.verts[0][1];
    const e2z = q.verts[2][2] - q.verts[0][2];
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    const nl = Math.hypot(nx, ny, nz) || 1;
    const lightDot = Math.abs((nx * 0.45 - ny * 0.35 + nz * 0.82) / nl);
    const shade = 0.66 + lightDot * 0.36;
    const r = Math.min(255, Math.round(q.baseRgb[0] * shade));
    const g = Math.min(255, Math.round(q.baseRgb[1] * shade));
    const b = Math.min(255, Math.round(q.baseRgb[2] * shade));

    projected.push({
      depth: sumDepth * 0.25,
      pts: [screenPts[0]!, screenPts[1]!, screenPts[2]!, screenPts[3]!],
      fill: `rgb(${r}, ${g}, ${b})`,
    });
  }

  projected.sort((a, b) => b.depth - a.depth);

  ctx.lineWidth = 0.65;
  ctx.strokeStyle = 'rgba(28, 27, 24, 0.14)';
  for (const poly of projected) {
    ctx.beginPath();
    ctx.moveTo(poly.pts[0][0], poly.pts[0][1]);
    ctx.lineTo(poly.pts[1][0], poly.pts[1][1]);
    ctx.lineTo(poly.pts[2][0], poly.pts[2][1]);
    ctx.lineTo(poly.pts[3][0], poly.pts[3][1]);
    ctx.closePath();
    ctx.fillStyle = poly.fill;
    ctx.fill();
    ctx.stroke();
  }
}

function shouldIncludeNodeInThreeScene(
  nodeName: string,
  apparatus: AtelierGlbViewApparatus,
  showMannequin: boolean,
): boolean {
  if (nodeName === 'mannequin_porcelain') return showMannequin;
  if (apparatus === 'spine-corrector') return nodeName === 'barrel_spine_corrector';
  if (apparatus === 'barrel') return nodeName === 'barrel_ladder';
  if (apparatus === 'mat') return nodeName === 'mat_studio';
  return nodeName.startsWith(apparatus);
}

function computeManualMannequinPose(
  apparatus: AtelierGlbViewApparatus,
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

export const AtelierGlbApparatusViewport: React.FC<AtelierGlbApparatusViewportProps> = ({
  exercise,
  initialApparatus,
  springOverride,
  defaultAutoPlay = false,
  externalAutoPlay,
  pipMode = false,
  cameraAnglePreset,
  onCameraAnglePresetChange,
  showPipCameraChips = false,
  defaultUltraQualityBoost = false,
  coachTempoId,
  liveExcursionPct,
  compact = false,
  customGlbAsset,
  customFetch,
  threeRuntime,
  dataTestId = 'atelier-glb-apparatus-viewport',
}) => {
  const effectiveExercise = useMemo(() => {
    if (!exercise) return null;
    if (!springOverride || !springOverride.trim()) return exercise;
    return {
      ...exercise,
      springs: springOverride.trim(),
    };
  }, [exercise, springOverride]);

  const autoMatch = useMemo(
    () =>
      matchExerciseToAtelierMotionProfile(
        effectiveExercise,
        initialApparatus ?? 'reformer',
        coachTempoId,
      ),
    [coachTempoId, effectiveExercise, initialApparatus],
  );

  const exerciseKey = `${effectiveExercise?.id ?? '__standalone__'}::${springOverride?.trim() ?? ''}`;
  const tempoContextKey = `${exerciseKey}::${coachTempoId ?? 'auto'}`;

  const [manualApparatus, setManualApparatus] = useState<{
    readonly forExerciseId: string;
    readonly apparatus: AtelierGlbViewApparatus;
  } | null>(null);

  const activeApparatus: AtelierGlbViewApparatus =
    manualApparatus && manualApparatus.forExerciseId === exerciseKey
      ? manualApparatus.apparatus
      : autoMatch.apparatus;

  const [manualSpring, setManualSpring] = useState<{
    readonly forExerciseId: string;
    readonly token: SpringToken;
  } | null>(null);

  const activeSpringToken: SpringToken =
    manualSpring && manualSpring.forExerciseId === exerciseKey
      ? manualSpring.token
      : autoMatch.springToken;

  const [manualPlayOverride, setManualPlayOverride] = useState<{
    readonly forSyncKey: string;
    readonly playing: boolean;
  } | null>(null);
  const playSyncKey = `${exerciseKey}::${typeof externalAutoPlay === 'boolean' ? String(externalAutoPlay) : 'free'}`;
  const isAutoPlaying =
    manualPlayOverride && manualPlayOverride.forSyncKey === playSyncKey
      ? manualPlayOverride.playing
      : typeof externalAutoPlay === 'boolean'
        ? externalAutoPlay
        : defaultAutoPlay;
  const setIsAutoPlaying = useCallback(
    (nextPlaying: boolean) => {
      setManualPlayOverride({ forSyncKey: playSyncKey, playing: nextPlaying });
    },
    [playSyncKey],
  );
  const [manualMotionPreset, setManualMotionPreset] = useState<{
    readonly forExerciseId: string;
    readonly presetId: AtelierMotionPresetId;
  } | null>(null);

  const activeMotionPreset: AtelierMotionPresetId =
    manualMotionPreset && manualMotionPreset.forExerciseId === exerciseKey
      ? manualMotionPreset.presetId
      : manualApparatus && manualApparatus.forExerciseId === exerciseKey
        ? inferDefaultMotionPresetForApparatus(manualApparatus.apparatus)
        : autoMatch.presetId;

  const matchedPresetSpec = useMemo(
    () =>
      ATELIER_MOTION_KEYFRAME_PRESETS.find((item) => item.id === activeMotionPreset) ??
      ATELIER_MOTION_KEYFRAME_PRESETS[0]!,
    [activeMotionPreset],
  );

  const [internalCameraPreset, setInternalCameraPreset] =
    useState<AtelierCameraAnglePresetId>('auto');
  const effectiveCameraPreset: AtelierCameraAnglePresetId =
    cameraAnglePreset ?? internalCameraPreset;

  const orbitContextKey = `${exerciseKey}::${activeMotionPreset}::${effectiveCameraPreset}`;
  const [manualOrbit, setManualOrbit] = useState<{
    readonly forContextKey: string;
    readonly yawDeg: number;
    readonly pitchDeg: number;
    readonly zoomScale: number;
  } | null>(null);

  const selectCameraAnglePreset = useCallback(
    (nextPreset: AtelierCameraAnglePresetId) => {
      setInternalCameraPreset(nextPreset);
      setManualOrbit(null);
      onCameraAnglePresetChange?.(nextPreset);
    },
    [onCameraAnglePresetChange],
  );

  const presetResolvedOrbit = useMemo(
    () => resolveAtelierCameraAngleOrbit(effectiveCameraPreset, matchedPresetSpec.camera),
    [effectiveCameraPreset, matchedPresetSpec.camera],
  );

  const yawDeg =
    manualOrbit && manualOrbit.forContextKey === orbitContextKey
      ? manualOrbit.yawDeg
      : presetResolvedOrbit.yawDeg;
  const pitchDeg =
    manualOrbit && manualOrbit.forContextKey === orbitContextKey
      ? manualOrbit.pitchDeg
      : presetResolvedOrbit.pitchDeg;
  const zoomScale =
    manualOrbit && manualOrbit.forContextKey === orbitContextKey
      ? manualOrbit.zoomScale
      : presetResolvedOrbit.zoomScale;

  const [manualPlaybackRate, setManualPlaybackRate] = useState<{
    readonly forContextKey: string;
    readonly rate: AtelierPlaybackRate;
  } | null>(null);

  const activePlaybackRate: AtelierPlaybackRate =
    manualPlaybackRate && manualPlaybackRate.forContextKey === tempoContextKey
      ? manualPlaybackRate.rate
      : autoMatch.recommendedPlaybackRate;

  const [snappedTarget, setSnappedTarget] = useState<{
    readonly forExerciseId: string;
    readonly target: AtelierKeyframeSnapTarget;
  } | null>(null);

  const activeSnappedTarget: AtelierKeyframeSnapTarget | null =
    !isAutoPlaying && snappedTarget && snappedTarget.forExerciseId === exerciseKey
      ? snappedTarget.target
      : null;

  const [animElapsedMs, setAnimElapsedMs] = useState<number>(AUTOPLAY_INITIAL_SEED_MS);
  const lastRafTimestampRef = useRef<number | null>(null);
  const playbackRateRef = useRef<AtelierPlaybackRate>(activePlaybackRate);

  useEffect(() => {
    playbackRateRef.current = activePlaybackRate;
  }, [activePlaybackRate]);

  const [manualTravelCm, setManualTravelCm] = useState<number>(24);
  const [showMannequin, setShowMannequin] = useState<boolean>(true);
  const [ultraQualityBoost, setUltraQualityBoost] = useState<boolean>(defaultUltraQualityBoost);
  const [gpuBackendTier, setGpuBackendTier] = useState<'webgpu' | 'webgl2' | 'canvas2d'>('webgl2');
  const [loadedGlb, setLoadedGlb] = useState<ApparatusDynamicAsset | null>(
    () => customGlbAsset ?? getCachedAtelierApparatusSuiteGlb(),
  );

  const isKeyframePoseActive = isAutoPlaying || activeSnappedTarget !== null;

  const liveKeyframeSample = useMemo(
    () => evaluateAtelierMotionPresetAtMs(activeMotionPreset, animElapsedMs),
    [activeMotionPreset, animElapsedMs],
  );

  const effectiveTravelCm = isKeyframePoseActive
    ? liveKeyframeSample.travelCm
    : typeof liveExcursionPct === 'number'
      ? Math.round(Math.max(0, Math.min(100, liveExcursionPct)) * 0.56)
      : manualTravelCm;

  const travelMeters = effectiveTravelCm / 100;

  const effectivePedalDeg = useMemo(() => {
    if (isKeyframePoseActive) return liveKeyframeSample.pedalDeg;
    const ratio01 = Math.max(0, Math.min(1, travelMeters / 0.56));
    return Math.round((18 - ratio01 * 38) * 100) / 100;
  }, [isKeyframePoseActive, liveKeyframeSample.pedalDeg, travelMeters]);

  const effectivePtbDeg = useMemo(() => {
    if (isKeyframePoseActive) return liveKeyframeSample.ptbDeg;
    const ratio01 = Math.max(0, Math.min(1, travelMeters / 0.56));
    return Math.round((-18 + ratio01 * 54) * 100) / 100;
  }, [isKeyframePoseActive, liveKeyframeSample.ptbDeg, travelMeters]);

  const mannequinPose: MannequinArticulatedPose = useMemo(() => {
    if (isKeyframePoseActive) {
      return {
        offsetX: liveKeyframeSample.mannequinOffsetX,
        offsetZ: liveKeyframeSample.mannequinOffsetZ,
        pitchDeg: liveKeyframeSample.mannequinPitchDeg,
        rollDeg: liveKeyframeSample.mannequinRollDeg,
      };
    }
    return computeManualMannequinPose(activeApparatus, travelMeters);
  }, [
    activeApparatus,
    isKeyframePoseActive,
    liveKeyframeSample.mannequinOffsetX,
    liveKeyframeSample.mannequinOffsetZ,
    liveKeyframeSample.mannequinPitchDeg,
    liveKeyframeSample.mannequinRollDeg,
    travelMeters,
  ]);

  const springStretchRatio = useMemo(
    () => computeSpringStretchRatio(travelMeters),
    [travelMeters],
  );
  const springStretchPct = Math.round((springStretchRatio - 1) * 100);

  const activeAsset = customGlbAsset ?? loadedGlb;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gpuRendererRef = useRef<Studio3DGpuRenderer | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    baseYaw: number;
    basePitch: number;
    baseZoom: number;
  } | null>(null);

  // Continuous 60fps delta-accumulated 3s-1s-3s keyframe loop (zero jump on 0.5x/1x/1.5x switch)
  useEffect(() => {
    if (!isAutoPlaying) {
      lastRafTimestampRef.current = null;
      return;
    }
    if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
      return;
    }

    let rafId = 0;
    let active = true;
    lastRafTimestampRef.current = null;

    const step = (timestamp: number) => {
      if (!active) return;
      const now = Number.isFinite(timestamp) ? timestamp : Date.now();
      const prev = lastRafTimestampRef.current;
      lastRafTimestampRef.current = now;
      if (prev !== null) {
        const dtMs = Math.max(0, Math.min(120, now - prev));
        const scaledDelta = dtMs * playbackRateRef.current;
        setAnimElapsedMs((cur) => ((cur + scaledDelta) % 7000 + 7000) % 7000);
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => {
      active = false;
      lastRafTimestampRef.current = null;
      if (typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [activeMotionPreset, exerciseKey, isAutoPlaying]);

  const applyMotionPreset = useCallback(
    (
      spec: AtelierMotionPresetSpec,
      startPlaying: boolean,
      targetElapsedMs = AUTOPLAY_INITIAL_SEED_MS,
    ) => {
      setManualMotionPreset({ forExerciseId: exerciseKey, presetId: spec.id });
      setManualApparatus({ forExerciseId: exerciseKey, apparatus: spec.apparatus });
      setManualSpring({ forExerciseId: exerciseKey, token: spec.springToken });
      setManualOrbit(null);
      setShowMannequin(true);
      setSnappedTarget(null);
      setAnimElapsedMs(targetElapsedMs);
      setIsAutoPlaying(startPlaying);
    },
    [exerciseKey, setIsAutoPlaying],
  );

  const handleToggleAutoPlay = useCallback(() => {
    if (isAutoPlaying) {
      setManualTravelCm(liveKeyframeSample.travelCm);
      setIsAutoPlaying(false);
      return;
    }
    setSnappedTarget(null);
    const currentSpec =
      ATELIER_MOTION_KEYFRAME_PRESETS.find((item) => item.id === activeMotionPreset) ??
      ATELIER_MOTION_KEYFRAME_PRESETS[0]!;
    if (currentSpec.apparatus !== activeApparatus) {
      const matchedId = inferDefaultMotionPresetForApparatus(activeApparatus);
      const matchedSpec =
        ATELIER_MOTION_KEYFRAME_PRESETS.find((item) => item.id === matchedId) ?? currentSpec;
      applyMotionPreset(matchedSpec, true);
      return;
    }
    setShowMannequin(true);
    setIsAutoPlaying(true);
  }, [
    activeApparatus,
    activeMotionPreset,
    applyMotionPreset,
    isAutoPlaying,
    liveKeyframeSample.travelCm,
    setIsAutoPlaying,
  ]);

  const handleSnapToPhase = useCallback(
    (target: AtelierKeyframeSnapTarget) => {
      const targetMs =
        target === 'hold' ? ATELIER_HOLD_SNAP_ELAPSED_MS : ATELIER_START_SNAP_ELAPSED_MS;
      const currentSpec =
        ATELIER_MOTION_KEYFRAME_PRESETS.find((item) => item.id === activeMotionPreset) ??
        ATELIER_MOTION_KEYFRAME_PRESETS[0]!;
      const resolvedSpec =
        currentSpec.apparatus === activeApparatus
          ? currentSpec
          : (ATELIER_MOTION_KEYFRAME_PRESETS.find(
              (item) => item.id === inferDefaultMotionPresetForApparatus(activeApparatus),
            ) ?? currentSpec);

      const snappedSample = evaluateAtelierMotionPresetAtMs(resolvedSpec.id, targetMs);
      setIsAutoPlaying(false);
      setManualMotionPreset({ forExerciseId: exerciseKey, presetId: resolvedSpec.id });
      setManualApparatus({ forExerciseId: exerciseKey, apparatus: resolvedSpec.apparatus });
      setShowMannequin(true);
      setAnimElapsedMs(targetMs);
      setManualTravelCm(snappedSample.travelCm);
      setSnappedTarget({ forExerciseId: exerciseKey, target });
    },
    [activeApparatus, activeMotionPreset, exerciseKey, setIsAutoPlaying],
  );

  const handleToggleSlow05x = useCallback(() => {
    const nextRate: AtelierPlaybackRate = activePlaybackRate === 0.5 ? 1 : 0.5;
    setManualPlaybackRate({ forContextKey: tempoContextKey, rate: nextRate });
  }, [activePlaybackRate, tempoContextKey]);

  useEffect(() => {
    if (customGlbAsset) return;
    let active = true;
    void loadAtelierApparatusSuiteGlb(ATELIER_APPARATUS_SUITE_GLB_URL, customFetch).then(
      (parsed) => {
        if (!active || !parsed) return;
        setLoadedGlb(parsed);
      },
    );
    return () => {
      active = false;
    };
  }, [customFetch, customGlbAsset]);

  useEffect(() => {
    if (!ultraQualityBoost) return;
    void initPilatesWasm64Bridge();
  }, [ultraQualityBoost]);

  useEffect(() => {
    const isJsdom = typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
    if (isJsdom) return;
    let cancelled = false;
    const canvas = canvasRef.current;
    if (canvas && typeof navigator !== 'undefined' && 'gpu' in navigator) {
      void Studio3DWebGPURenderer.create({
        targetCanvas: canvas,
        onDeviceLost: () => {
          if (!cancelled) {
            gpuRendererRef.current?.dispose();
            gpuRendererRef.current = null;
            setGpuBackendTier('webgl2');
          }
        },
      }).then((webgpu) => {
        if (cancelled) {
          webgpu?.dispose();
          return;
        }
        if (webgpu && webgpu.isAvailable()) {
          gpuRendererRef.current?.dispose();
          gpuRendererRef.current = webgpu;
          setGpuBackendTier('webgpu');
        }
      });
    }
    return () => {
      cancelled = true;
      gpuRendererRef.current?.dispose();
      gpuRendererRef.current = null;
    };
  }, []);

  const resolvedThree: MinimalThreeRuntime | null = useMemo(() => {
    if (threeRuntime) return threeRuntime;
    const globalThree = (globalThis as unknown as { THREE?: MinimalThreeRuntime }).THREE;
    return globalThree ?? null;
  }, [threeRuntime]);

  const activeBackendLabel = useMemo(() => {
    if (resolvedThree) return 'Three.js GLB WebGL';
    if (ultraQualityBoost) {
      return gpuBackendTier === 'webgpu'
        ? 'WebGPU · SIMD128 4x PBR 부스트'
        : 'SIMD128 4x 폴리곤 · PBR 부스트';
    }
    if (gpuBackendTier === 'webgpu') return 'GLB 2.0 WebGPU 4x MSAA';
    if (activeAsset) return 'GLB 2.0 WebGL2 3D';
    return '3D 스키매틱 프리뷰';
  }, [activeAsset, gpuBackendTier, resolvedThree, ultraQualityBoost]);

  const quads = useMemo(() => {
    if (!activeAsset) {
      return buildFallbackProceduralQuads(
        activeApparatus,
        travelMeters,
        effectivePedalDeg,
        effectivePtbDeg,
      );
    }
    const baseApparatus: ApparatusType =
      activeApparatus === 'spine-corrector' ? 'barrel' : activeApparatus;
    const built = buildDynamicApparatusQuads(activeAsset, {
      apparatus: baseApparatus,
      useSpineCorrector: activeApparatus === 'spine-corrector',
      carriageX: travelMeters,
      pedalDeg: effectivePedalDeg,
      ptbDeg: effectivePtbDeg,
      showPtb: true,
      shader: 'studio-pbr',
    });
    if (activeApparatus === 'reformer') {
      appendDynamicSpringCoilQuads(
        activeAsset.nodes.get('reformer_springs'),
        travelMeters,
        activeSpringToken,
        built,
      );
    }
    if (showMannequin) {
      appendMannequinNodeQuads(
        activeAsset.nodes.get('mannequin_porcelain'),
        mannequinPose,
        built,
      );
    }
    return built;
  }, [
    activeApparatus,
    activeAsset,
    activeSpringToken,
    effectivePedalDeg,
    effectivePtbDeg,
    mannequinPose,
    showMannequin,
    travelMeters,
  ]);

  const renderedQuads = useMemo(() => {
    if (!ultraQualityBoost || quads.length === 0) return quads;
    const packedIn = packQuadsForSimdTessellation(quads);
    const { packedQuadsOut, outQuadCount } = tessellatePackedPbrQuadsViaWasm64Simd(
      packedIn,
      quads.length,
      0.76,
      0.52,
    );
    if (outQuadCount !== quads.length * 4) return quads;
    return unpackSimdTessellatedQuads(packedQuadsOut, quads);
  }, [quads, ultraQualityBoost]);

  const simdSpringHarmonics = useMemo(
    () => computeSpringHarmonicBoostViaWasm64Simd(travelMeters),
    [travelMeters],
  );

  const activeSpringElasticJoules = useMemo(() => {
    const laneIdx =
      activeSpringToken === '1Y'
        ? 0
        : activeSpringToken === '1B'
          ? 1
          : activeSpringToken === '1R'
            ? 2
            : 3;
    return Math.round((simdSpringHarmonics.elasticEnergyJoules[laneIdx] ?? 0) * 10) / 10;
  }, [activeSpringToken, simdSpringHarmonics.elasticEnergyJoules]);

  const schematic = useMemo(
    () =>
      buildAtelierSchematicOverlay({
        viewWidth: 520,
        viewHeight: 140,
        projection: 'editorial-55mm',
        carriageTravelMeters: travelMeters,
        springToken: activeSpringToken,
      }),
    [activeSpringToken, travelMeters],
  );

  // Paint 3D viewport whenever camera orbit, apparatus, GLB asset, or articulated keyframe updates
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const isJsdom = typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
    const width = canvas.width || 560;
    const height = canvas.height || (compact ? 240 : 300);

    if (resolvedThree && activeAsset) {
      try {
        const THREE = resolvedThree;
        const scene = new THREE.Scene();
        const group = new THREE.Group();
        for (const nodeName of activeAsset.nodeNames) {
          if (!shouldIncludeNodeInThreeScene(nodeName, activeApparatus, showMannequin)) continue;
          const node = activeAsset.nodes.get(nodeName);
          if (!node) continue;
          for (const prim of node.primitives) {
            const geom = new THREE.BufferGeometry();
            let positions = prim.positionsZup;
            let normals = prim.normalsZup;

            if (nodeName === 'reformer_springs') {
              positions = buildStretchedSpringPositions(prim.positionsZup, springStretchRatio);
            } else if (nodeName === 'reformer_carriage' && travelMeters > 0) {
              const shifted = new Float32Array(prim.positionsZup.length);
              for (let i = 0; i < prim.positionsZup.length; i += 3) {
                shifted[i] = prim.positionsZup[i]! + travelMeters;
                shifted[i + 1] = prim.positionsZup[i + 1]!;
                shifted[i + 2] = prim.positionsZup[i + 2]!;
              }
              positions = shifted;
            } else if (nodeName === 'chair_pedal') {
              const pedalPivot =
                node.pivotMeta ??
                activeAsset.pivots.get('chair_pedal') ??
                DEFAULT_APPARATUS_PIVOTS.chair_pedal!;
              const rotated = buildRotatedPivotBuffers(
                prim.positionsZup,
                prim.normalsZup,
                pedalPivot,
                effectivePedalDeg,
              );
              positions = rotated.positions;
              normals = rotated.normals;
            } else if (nodeName === 'reformer_footbar') {
              const fbPivot =
                node.pivotMeta ??
                activeAsset.pivots.get('reformer_footbar') ??
                DEFAULT_APPARATUS_PIVOTS.reformer_footbar!;
              const rotated = buildRotatedPivotBuffers(
                prim.positionsZup,
                prim.normalsZup,
                fbPivot,
                0,
              );
              positions = rotated.positions;
              normals = rotated.normals;
            } else if (nodeName === 'cadillac_ptb') {
              const ptbPivot =
                node.pivotMeta ??
                activeAsset.pivots.get('cadillac_ptb') ??
                DEFAULT_APPARATUS_PIVOTS.cadillac_ptb!;
              const rotated = buildRotatedPivotBuffers(
                prim.positionsZup,
                prim.normalsZup,
                ptbPivot,
                effectivePtbDeg,
              );
              positions = rotated.positions;
              normals = rotated.normals;
            } else if (nodeName === 'mannequin_porcelain') {
              const articulated = buildArticulatedMannequinBuffers(
                prim.positionsZup,
                prim.normalsZup,
                mannequinPose,
              );
              positions = articulated.positions;
              normals = articulated.normals;
            }

            geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
            const colF32 = new Float32Array(prim.colorsSrgb.length);
            for (let i = 0; i < prim.colorsSrgb.length; i += 1) {
              colF32[i] = (prim.colorsSrgb[i] ?? 200) / 255;
            }
            geom.setAttribute('color', new THREE.Float32BufferAttribute(colF32, 3));
            geom.setIndex(Array.from(prim.indices));
            const mat = new THREE.MeshStandardMaterial({
              vertexColors: true,
              roughness: nodeName === 'reformer_springs' ? 0.3 : 0.68,
              metalness: nodeName === 'reformer_springs' ? 0.78 : 0.12,
            });
            group.add(new THREE.Mesh(geom, mat));
          }
        }
        group.rotation.z = (yawDeg * Math.PI) / 180;
        group.rotation.x = ((pitchDeg - 90) * Math.PI) / 180;
        scene.add(group);
        const keyLight = new THREE.DirectionalLight(0xfff8ee, 1.15);
        keyLight.position.set(2.4, -2.2, 3.4);
        scene.add(keyLight);
        scene.add(new THREE.AmbientLight(0xf4f0e8, 0.72));

        const cam = new THREE.PerspectiveCamera(36, width / Math.max(1, height), 0.1, 25);
        cam.position.set(0, -3.5 / zoomScale, 1.4 / zoomScale);
        cam.lookAt(0, 0, 0.48);
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
        renderer.setSize(width, height, false);
        renderer.render(scene, cam);
        renderer.dispose();
        return;
      } catch {
        // Fall through to Studio3DWebGL2Renderer / software projection
      }
    }

    if (isJsdom) return;

    const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const targetDpr = ultraQualityBoost
      ? Math.min(3, Math.max(2, nativeDpr * 1.5))
      : Math.min(2, Math.max(1, nativeDpr));
    const camera = buildOrbitalCamera(yawDeg, pitchDeg, zoomScale, width, height, targetDpr);
    if (!gpuRendererRef.current && gpuBackendTier !== 'webgpu') {
      gpuRendererRef.current = Studio3DWebGL2Renderer.create(canvas);
    }
    if (gpuRendererRef.current && gpuRendererRef.current.isAvailable()) {
      const res = gpuRendererRef.current.render({
        quads: renderedQuads,
        camera,
        keyDir: [0.44, -0.38, 0.81],
        fillDir: [-0.52, 0.42, 0.74],
        shader: 'studio-pbr',
      });
      if (res.ok) return;
    }

    try {
      const ctx2d = canvas.getContext('2d');
      if (ctx2d) {
        paintSoftware2dProjection(ctx2d, renderedQuads, camera);
      }
    } catch {
      // Safe headless fallback
    }
  }, [
    activeApparatus,
    activeAsset,
    compact,
    effectivePedalDeg,
    effectivePtbDeg,
    gpuBackendTier,
    mannequinPose,
    pitchDeg,
    renderedQuads,
    resolvedThree,
    showMannequin,
    springStretchRatio,
    travelMeters,
    ultraQualityBoost,
    yawDeg,
    zoomScale,
  ]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      dragRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        baseYaw: yawDeg,
        basePitch: pitchDeg,
        baseZoom: zoomScale,
      };
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore in synthetic test events
      }
    },
    [pitchDeg, yawDeg, zoomScale],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      setManualOrbit({
        forContextKey: orbitContextKey,
        yawDeg: Math.round((drag.baseYaw + dx * 0.55) * 10) / 10,
        pitchDeg: Math.max(-4, Math.min(72, Math.round((drag.basePitch + dy * 0.35) * 10) / 10)),
        zoomScale: drag.baseZoom,
      });
    },
    [orbitContextKey],
  );

  const handlePointerUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  const handleWheel = useCallback(
    (event: React.WheelEvent<HTMLCanvasElement>) => {
      const delta = event.deltaY > 0 ? -0.08 : 0.08;
      setManualOrbit({
        forContextKey: orbitContextKey,
        yawDeg,
        pitchDeg,
        zoomScale: Math.max(0.7, Math.min(1.65, Math.round((zoomScale + delta) * 100) / 100)),
      });
    },
    [orbitContextKey, pitchDeg, yawDeg, zoomScale],
  );

  const kinematicDetailReadout = useMemo(() => {
    if (activeApparatus === 'cadillac') {
      const ptbSweepDeg = Math.round((effectivePtbDeg + 18) * 10) / 10;
      const signedPtb = `${effectivePtbDeg >= 0 ? '+' : ''}${effectivePtbDeg.toFixed(1)}°`;
      return `푸시스루 바 ${signedPtb} (스윕 +${Math.max(0, ptbSweepDeg).toFixed(1)}°)`;
    }
    if (activeApparatus === 'barrel') {
      const lateralLiftDeg = Math.round((14 - mannequinPose.pitchDeg) * 10) / 10;
      return `측면 신전 +${Math.max(0, lateralLiftDeg).toFixed(1)}° (측와위 ${Math.round(mannequinPose.rollDeg)}°)`;
    }
    if (activeApparatus === 'chair') {
      const pedalLiftDeg = Math.round((18 - effectivePedalDeg) * 10) / 10;
      return `페달 상승 +${Math.max(0, pedalLiftDeg).toFixed(1)}° (힌지 ${effectivePedalDeg.toFixed(1)}°)`;
    }
    if (activeApparatus === 'spine-corrector') {
      return `흉추 신전각 ${Math.abs(Math.round(mannequinPose.pitchDeg))}°`;
    }
    if (activeApparatus === 'mat') {
      return `상복부 컬 ${Math.abs(Math.round(mannequinPose.pitchDeg))}°`;
    }
    return `코일 신축 +${springStretchPct}%`;
  }, [
    activeApparatus,
    effectivePedalDeg,
    effectivePtbDeg,
    mannequinPose.pitchDeg,
    mannequinPose.rollDeg,
    springStretchPct,
  ]);

  const phaseStatusBadgeKo = useMemo(() => {
    if (isAutoPlaying) {
      return `${liveKeyframeSample.phaseBadgeKo} · ${activePlaybackRate}x`;
    }
    if (activeSnappedTarget === 'hold') {
      return '정점 유지(Hold) 고정';
    }
    if (activeSnappedTarget === 'start') {
      return '시작 정렬 고정';
    }
    return '수동 스크럽';
  }, [activePlaybackRate, activeSnappedTarget, isAutoPlaying, liveKeyframeSample.phaseBadgeKo]);

  const canvasHeightPx = pipMode ? 186 : compact ? 236 : 292;

  return (
    <section
      className="pf-atelier-card"
      data-testid={dataTestId}
      data-pip-mode={pipMode ? 'true' : 'false'}
      data-camera-preset={effectiveCameraPreset}
      data-quality-tier={ultraQualityBoost ? 'ultra-simd-pbr' : 'standard'}
      data-tessellated-quads={String(renderedQuads.length)}
      aria-label="아틀리에 3D 기구 GLB 인터랙티브 회전 관찰 뷰포트"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: pipMode ? '6px' : '10px',
        padding: pipMode ? '8px 10px' : '14px 16px',
      }}
    >
      {!pipMode && (
        <>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <Box size={16} strokeWidth={1.6} aria-hidden="true" color="#1E4636" />
              <strong style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#1C1B18' }}>
                {effectiveExercise
                  ? `${effectiveExercise.nameKo} · 3D 기구 GLB 관찰`
                  : '아틀리에 3D 기구 스위트'}
              </strong>
              <span
                data-testid={`${dataTestId}-backend-badge`}
                style={{
                  padding: '3px 9px',
                  borderRadius: '8px',
                  background: '#EEF3ED',
                  color: '#1E4636',
                  fontSize: '0.8125rem',
                  fontWeight: 500,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {activeBackendLabel}
                {activeAsset ? ` · ${activeAsset.totalTriangles.toLocaleString('ko-KR')} tris` : ''}
              </span>
              {effectiveExercise && (
                <span
                  data-testid={`${dataTestId}-auto-match-badge`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 9px',
                    borderRadius: '8px',
                    background: '#F4EFE4',
                    color: '#5B4631',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  <Sparkles size={12} strokeWidth={1.7} aria-hidden="true" />
                  <span>{autoMatch.matchBadgeKo}</span>
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <button
                type="button"
                aria-pressed={effectiveCameraPreset === 'front' && !manualOrbit}
                className={
                  effectiveCameraPreset === 'front' && !manualOrbit
                    ? 'pf-atelier-btn-primary'
                    : 'pf-atelier-btn-secondary'
                }
                data-testid={`${dataTestId}-preset-front`}
                style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
                onClick={() => selectCameraAnglePreset('front')}
              >
                <span>정면 정렬</span>
              </button>
              <button
                type="button"
                aria-pressed={effectiveCameraPreset === 'side' && !manualOrbit}
                className={
                  effectiveCameraPreset === 'side' && !manualOrbit
                    ? 'pf-atelier-btn-primary'
                    : 'pf-atelier-btn-secondary'
                }
                data-testid={`${dataTestId}-preset-side`}
                style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
                onClick={() => selectCameraAnglePreset('side')}
              >
                <span>측면 정렬</span>
              </button>
              <button
                type="button"
                aria-pressed={effectiveCameraPreset === 'top' && !manualOrbit}
                className={
                  effectiveCameraPreset === 'top' && !manualOrbit
                    ? 'pf-atelier-btn-primary'
                    : 'pf-atelier-btn-secondary'
                }
                data-testid={`${dataTestId}-preset-top`}
                style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
                onClick={() => selectCameraAnglePreset('top')}
              >
                <span>상단 조감</span>
              </button>
              <button
                type="button"
                aria-pressed={effectiveCameraPreset === 'auto' && !manualOrbit}
                className={
                  effectiveCameraPreset === 'auto' && !manualOrbit
                    ? 'pf-atelier-btn-primary'
                    : 'pf-atelier-btn-secondary'
                }
                data-testid={`${dataTestId}-preset-editorial`}
                style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
                onClick={() => selectCameraAnglePreset('auto')}
              >
                <Orbit size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>55mm 에디토리얼</span>
              </button>
              <button
                type="button"
                aria-pressed={ultraQualityBoost}
                className={ultraQualityBoost ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
                data-testid={`${dataTestId}-ultra-boost-toggle`}
                style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
                onClick={() => setUltraQualityBoost((prev) => !prev)}
              >
                <Sparkles size={13} strokeWidth={1.7} aria-hidden="true" />
                <span>{ultraQualityBoost ? 'SIMD 4x · PBR 부스트 켜짐' : '초고화질 SIMD · PBR 부스트'}</span>
              </button>
              <button
                type="button"
                className="pf-atelier-btn-secondary"
                data-testid={`${dataTestId}-reset-orbit`}
                style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
                onClick={() => {
                  setIsAutoPlaying(false);
                  setSnappedTarget(null);
                  selectCameraAnglePreset('auto');
                  setManualTravelCm(24);
                }}
              >
                <RotateCcw size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>시점 초기화</span>
              </button>
            </div>
          </div>

          {/* Apparatus Tabs (6 modes incl. Spine Corrector & Mat) & Porcelain Alignment Mannequin Toggle */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div
              role="group"
              aria-label="3D 기구 종류 선택"
              style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}
            >
              {APPARATUS_TABS.map((tab) => {
                const isSel = activeApparatus === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`${dataTestId}-apparatus-${tab.id}`}
                    aria-pressed={isSel}
                    className={isSel ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
                    style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
                    onClick={() => {
                      setManualApparatus({ forExerciseId: exerciseKey, apparatus: tab.id });
                      const matchedPreset = inferDefaultMotionPresetForApparatus(tab.id);
                      setManualMotionPreset({
                        forExerciseId: exerciseKey,
                        presetId: matchedPreset,
                      });
                      setManualOrbit(null);
                      setSnappedTarget(null);
                      const currentSpec = ATELIER_MOTION_KEYFRAME_PRESETS.find(
                        (item) => item.id === activeMotionPreset,
                      );
                      if (isAutoPlaying && currentSpec && currentSpec.apparatus !== tab.id) {
                        setIsAutoPlaying(false);
                      }
                    }}
                  >
                    {tab.labelKo}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-testid={`${dataTestId}-mannequin-toggle`}
              aria-pressed={showMannequin}
              className={showMannequin ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
              style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
              onClick={() => setShowMannequin((v) => !v)}
            >
              <Eye size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>포슬린 정렬 마네킹</span>
            </button>
          </div>
        </>
      )}

      {/* 6-Apparatus Continuous Keyframe Auto-Play, 0.5x/1x/1.5x Speed & Start/Hold Snap Bar */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          padding: '10px 12px',
          borderRadius: '10px',
          background: '#F4F1E8',
          border: '1px solid rgba(28, 27, 24, 0.08)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              data-testid={`${dataTestId}-autoplay-toggle`}
              aria-pressed={isAutoPlaying}
              className={isAutoPlaying ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
              style={{
                minHeight: pipMode ? '32px' : '36px',
                padding: pipMode ? '4px 9px' : '5px 12px',
                fontSize: pipMode ? '0.75rem' : '0.8125rem',
              }}
              onClick={handleToggleAutoPlay}
            >
              {isAutoPlaying ? (
                <Pause size={13} strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <Play size={13} strokeWidth={1.8} aria-hidden="true" />
              )}
              <span>
                {pipMode
                  ? isAutoPlaying
                    ? '3D 모션 정지'
                    : '3D 모션 재생'
                  : isAutoPlaying
                    ? '키프레임 일시정지'
                    : '모션 자동 재생'}
              </span>
            </button>

            <div
              role="group"
              aria-label="키프레임 재생 배속"
              style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '4px' }}
            >
              <button
                type="button"
                data-testid={`${dataTestId}-slow-05x-toggle`}
                aria-pressed={activePlaybackRate === 0.5}
                className={
                  activePlaybackRate === 0.5 ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'
                }
                style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
                onClick={handleToggleSlow05x}
              >
                <Gauge size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>0.5x 슬로우</span>
              </button>
              <button
                type="button"
                data-testid={`${dataTestId}-speed-1x`}
                aria-pressed={activePlaybackRate === 1}
                className={
                  activePlaybackRate === 1 ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'
                }
                style={{ minHeight: '36px', padding: '5px 9px', fontSize: '0.8125rem' }}
                onClick={() =>
                  setManualPlaybackRate({ forContextKey: tempoContextKey, rate: 1 })
                }
              >
                1.0x
              </button>
              <button
                type="button"
                data-testid={`${dataTestId}-speed-1.5x`}
                aria-pressed={activePlaybackRate === 1.5}
                className={
                  activePlaybackRate === 1.5 ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'
                }
                style={{ minHeight: '36px', padding: '5px 9px', fontSize: '0.8125rem' }}
                onClick={() =>
                  setManualPlaybackRate({ forContextKey: tempoContextKey, rate: 1.5 })
                }
              >
                1.5x
              </button>
            </div>

            <div
              role="group"
              aria-label="구간 스냅 고정 관찰"
              style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '4px' }}
            >
              <button
                type="button"
                data-testid={`${dataTestId}-snap-start-btn`}
                aria-pressed={activeSnappedTarget === 'start'}
                className={
                  activeSnappedTarget === 'start'
                    ? 'pf-atelier-btn-primary'
                    : 'pf-atelier-btn-secondary'
                }
                style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
                onClick={() => handleSnapToPhase('start')}
              >
                <span>시작 정렬 스냅</span>
              </button>
              <button
                type="button"
                data-testid={`${dataTestId}-snap-hold-btn`}
                aria-pressed={activeSnappedTarget === 'hold'}
                className={
                  activeSnappedTarget === 'hold'
                    ? 'pf-atelier-btn-primary'
                    : 'pf-atelier-btn-secondary'
                }
                style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
                onClick={() => handleSnapToPhase('hold')}
              >
                <Crosshair size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>정점 유지(Hold) 스냅</span>
              </button>
            </div>
          </div>
        </div>

        {!pipMode && (
          <div
            role="group"
            aria-label="대표 동작 모션 키프레임 프리셋"
            style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}
          >
            {ATELIER_MOTION_KEYFRAME_PRESETS.map((preset) => {
              const isPresetSelected =
                activeMotionPreset === preset.id && activeApparatus === preset.apparatus;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`${dataTestId}-motion-preset-${preset.id}`}
                  aria-pressed={isPresetSelected && isKeyframePoseActive}
                  className={
                    isPresetSelected && isKeyframePoseActive
                      ? 'pf-atelier-btn-primary'
                      : 'pf-atelier-btn-secondary'
                  }
                  style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.8125rem' }}
                  onClick={() => applyMotionPreset(preset, true)}
                >
                  {preset.labelKo}
                </button>
              );
            })}
          </div>
        )}

        <div
          data-testid={`${dataTestId}-keyframe-cue-banner`}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px 12px',
            fontSize: '0.8125rem',
            color: '#1C1B18',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <strong style={{ color: '#1E4636', fontWeight: 600 }}>
              {liveKeyframeSample.labelKo}
            </strong>
            <span
              style={{
                padding: '2px 7px',
                borderRadius: '6px',
                background: isKeyframePoseActive ? '#1E4636' : '#E5E1D5',
                color: isKeyframePoseActive ? '#F8F6F0' : '#3C3A34',
                fontSize: '0.75rem',
                fontWeight: 600,
              }}
            >
              {phaseStatusBadgeKo}
            </span>
          </span>
          <span style={{ color: '#3C3A34' }}>{liveKeyframeSample.cueKo}</span>
        </div>
      </div>

      {/* Interactive 3D Canvas + Vector & Articulated Kinematics HUD Overlay */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          borderRadius: '12px',
          overflow: 'hidden',
          border: '1px solid rgba(28, 27, 24, 0.1)',
          background: '#F8F6F0',
        }}
      >
        {pipMode && showPipCameraChips && (
          <div
            role="group"
            aria-label="회원 시야 카메라 앵글 선택"
            data-testid={`${dataTestId}-pip-angle-bar`}
            style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              zIndex: 2,
              display: 'inline-flex',
              flexWrap: 'wrap',
              gap: '4px',
              padding: '3px',
              borderRadius: '8px',
              background: 'rgba(248, 246, 240, 0.92)',
              border: '1px solid rgba(28, 27, 24, 0.1)',
            }}
          >
            {ATELIER_CAMERA_ANGLE_PRESETS.map((preset) => {
              const isActivePreset = effectiveCameraPreset === preset.id && !manualOrbit;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`${dataTestId}-angle-${preset.id}`}
                  aria-pressed={isActivePreset}
                  title={preset.memberSightlineHintKo}
                  className={
                    isActivePreset ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'
                  }
                  style={{
                    minHeight: '28px',
                    padding: '2px 8px',
                    fontSize: '0.75rem',
                  }}
                  onClick={() => selectCameraAnglePreset(preset.id)}
                >
                  {preset.labelKo}
                </button>
              );
            })}
          </div>
        )}
        <canvas
          ref={canvasRef}
          width={560}
          height={canvasHeightPx}
          data-testid={`${dataTestId}-canvas`}
          data-camera-preset={effectiveCameraPreset}
          data-yaw={yawDeg}
          data-pitch={pitchDeg}
          data-zoom={zoomScale}
          data-apparatus={activeApparatus}
          data-spring-stretch-ratio={springStretchRatio.toFixed(3)}
          data-autoplay={isAutoPlaying ? 'playing' : 'paused'}
          data-playback-rate={String(activePlaybackRate)}
          data-snapped-target={activeSnappedTarget ?? 'none'}
          data-motion-preset={activeMotionPreset}
          data-motion-phase={liveKeyframeSample.phase}
          data-pedal-deg={effectivePedalDeg.toFixed(1)}
          data-ptb-deg={effectivePtbDeg.toFixed(1)}
          data-mannequin-pitch-deg={mannequinPose.pitchDeg.toFixed(1)}
          data-mannequin-roll-deg={mannequinPose.rollDeg.toFixed(1)}
          aria-label="드래그하여 360도 회전 및 확대 관찰할 수 있는 3D 필라테스 기구 뷰포트"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          style={{
            display: 'block',
            width: '100%',
            height: `${canvasHeightPx}px`,
            cursor: 'grab',
            touchAction: 'none',
          }}
        />

        <div
          data-testid={`${dataTestId}-hud-readout`}
          style={{
            position: 'absolute',
            left: '10px',
            bottom: '10px',
            right: '10px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px 12px',
            padding: '6px 10px',
            borderRadius: '8px',
            background: 'rgba(248, 246, 240, 0.92)',
            border: '1px solid rgba(28, 27, 24, 0.08)',
            fontSize: '0.8125rem',
            color: '#1C1B18',
            pointerEvents: 'none',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span>
            회전 {yawDeg}° / 고도 {pitchDeg}° · 배율 {zoomScale.toFixed(2)}x · 배속{' '}
            {activePlaybackRate}x
          </span>
          <span style={{ color: '#1E4636', fontWeight: 600 }}>
            {activeSpringToken} ({schematic.estimatedForceNewtons} N
            {ultraQualityBoost ? ` · 탄성 ${activeSpringElasticJoules.toFixed(1)} J` : ''}) · {kinematicDetailReadout}
            {' · '}이동 {effectiveTravelCm} cm · {schematic.tempoRingArcs.labelKo}
          </span>
        </div>
      </div>

      {/* Carriage / Pedal / PTB Travel Scrubber & Spring Load Selector */}
      {!pipMode && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px 16px',
            fontSize: '0.8125rem',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flex: '1 1 220px',
              color: '#1C1B18',
              fontWeight: 500,
            }}
          >
            <span>캐리지·코일·바·페달 가동 ({effectiveTravelCm} cm)</span>
            <input
              type="range"
              min={0}
              max={56}
              step={1}
              aria-label="캐리지 및 스프링 코일 신축 거리 조절"
              data-testid={`${dataTestId}-travel-slider`}
              value={effectiveTravelCm}
              onChange={(e) => {
                setIsAutoPlaying(false);
                setSnappedTarget(null);
                setManualTravelCm(Number(e.target.value));
              }}
              style={{ flex: 1, accentColor: '#1E4636' }}
            />
          </label>

          <div
            role="group"
            aria-label="스프링 장력 단계"
            style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}
          >
            {SPRING_TOKENS.map((tok) => {
              const isSel = activeSpringToken === tok;
              return (
                <button
                  key={tok}
                  type="button"
                  data-testid={`${dataTestId}-spring-${tok}`}
                  aria-pressed={isSel}
                  className={isSel ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
                  style={{ minHeight: '34px', padding: '4px 9px', fontSize: '0.8125rem' }}
                  onClick={() => setManualSpring({ forExerciseId: exerciseKey, token: tok })}
                >
                  {tok}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
