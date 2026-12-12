import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Eye, Orbit, RotateCcw } from 'lucide-react';
import type { ApparatusType, PilatesExercise } from '../types/pilates';
import {
  ATELIER_APPARATUS_SUITE_GLB_URL,
  buildAtelierSchematicOverlay,
  getCachedAtelierApparatusSuiteGlb,
  loadAtelierApparatusSuiteGlb,
  normalizeSpringTextToToken,
  type SpringToken,
} from '../utils/atelierSchematic3dOverlay';
import {
  buildDynamicApparatusQuads,
  type ApparatusDynamicAsset,
  type ApparatusDynamicNode,
} from '../utils/apparatusDynamicGlbLoader';
import {
  Studio3DWebGL2Renderer,
  type StudioQuadFace,
  type StudioWebGLCameraParams,
  type Vec3,
} from '../utils/studio3dWebgl2Renderer';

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

export type AtelierGlbViewApparatus = ApparatusType | 'spine-corrector';

export interface AtelierGlbApparatusViewportProps {
  readonly exercise?: PilatesExercise | null;
  readonly initialApparatus?: AtelierGlbViewApparatus;
  readonly liveExcursionPct?: number;
  readonly compact?: boolean;
  readonly customGlbAsset?: ApparatusDynamicAsset | null;
  readonly customFetch?: typeof fetch;
  readonly threeRuntime?: MinimalThreeRuntime | null;
  readonly dataTestId?: string;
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
const SPRING_ANCHOR_X = -0.92;
const SPRING_REST_HOOK_X = -0.48;
const SPRING_REST_SPAN_M = SPRING_REST_HOOK_X - SPRING_ANCHOR_X; // 0.44m

function inferViewApparatusFromExercise(
  exercise: PilatesExercise | null | undefined,
  fallback?: AtelierGlbViewApparatus,
): AtelierGlbViewApparatus {
  if (exercise) {
    const hay = `${exercise.id} ${exercise.nameKo} ${exercise.nameEn}`.toLowerCase();
    if (
      hay.includes('스파인 코렉터') ||
      hay.includes('스파인코렉터') ||
      hay.includes('아크 바렐') ||
      hay.includes('spine corrector') ||
      hay.includes('spine-corrector') ||
      hay.includes('step barrel') ||
      hay.includes('arc barrel')
    ) {
      return 'spine-corrector';
    }
    return exercise.apparatus;
  }
  return fallback ?? 'reformer';
}

// eslint-disable-next-line react-refresh/only-export-components
export function computeSpringStretchRatio(travelMeters: number): number {
  const stretchedSpan = Math.max(0.24, SPRING_REST_SPAN_M + travelMeters * 0.88);
  return Math.round((stretchedSpan / SPRING_REST_SPAN_M) * 1000) / 1000;
}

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
    const rel = x - SPRING_ANCHOR_X;
    out[i] = rel <= 0 ? x : SPRING_ANCHOR_X + rel * stretchRatio;
    out[i + 1] = positionsZup[i + 1]!;
    out[i + 2] = positionsZup[i + 2]!;
  }
  return out;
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
  // Active coils glow warm terracotta-brass under load; passive coils stay brushed steel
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

function buildOrbitalCamera(
  yawDeg: number,
  pitchDeg: number,
  zoomScale: number,
  width: number,
  height: number,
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
    dpr: 1,
  };
}

function appendMannequinNodeQuads(
  node: ApparatusDynamicNode | undefined,
  offsetX: number,
  offsetZ: number,
  out: StudioQuadFace[],
): void {
  if (!node) return;
  for (const prim of node.primitives) {
    const pos = prim.positionsZup;
    const norm = prim.normalsZup;
    const idx = prim.indices;
    const tc = prim.triangleCount;
    for (let ti = 0; ti < tc; ti += 1) {
      const i0 = idx[ti * 3]! * 3;
      const i1 = idx[ti * 3 + 1]! * 3;
      const i2 = idx[ti * 3 + 2]! * 3;
      const v0: Vec3 = [pos[i0]! + offsetX, pos[i0 + 1]!, pos[i0 + 2]! + offsetZ];
      const v1: Vec3 = [pos[i1]! + offsetX, pos[i1 + 1]!, pos[i1 + 2]! + offsetZ];
      const v2: Vec3 = [pos[i2]! + offsetX, pos[i2 + 1]!, pos[i2 + 2]! + offsetZ];
      const n0: Vec3 = [norm[i0]!, norm[i0 + 1]!, norm[i0 + 2]!];
      const n1: Vec3 = [norm[i1]!, norm[i1 + 1]!, norm[i1 + 2]!];
      const n2: Vec3 = [norm[i2]!, norm[i2 + 1]!, norm[i2 + 2]!];
      const porcelain: readonly [number, number, number] = [238, 233, 224];
      out.push({
        verts: [v0, v1, v2, v2],
        vNormals: [n0, n1, n2, n2],
        vColors: [porcelain, porcelain, porcelain, porcelain],
        baseRgb: porcelain,
        alpha: 1,
        spec: 0.12,
        materialRole: 'skin',
      });
    }
  }
}

function buildFallbackProceduralQuads(
  apparatus: AtelierGlbViewApparatus,
  carriageMeters: number,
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
    return [
      ...boxQuads(0, 0, 0.28, 0.36, 0.32, 0.26, oak),
      ...boxQuads(0, 0, 0.56, 0.34, 0.3, 0.04, sage),
      ...boxQuads(-0.24, 0, 0.16 + carriageMeters * 0.3, 0.18, 0.26, 0.025, steel),
    ];
  }
  if (apparatus === 'cadillac') {
    return [
      ...boxQuads(0, 0, 0.52, 1.05, 0.38, 0.06, oak),
      ...boxQuads(0, 0, 0.6, 1.0, 0.35, 0.04, sage),
      ...boxQuads(0, 0, 1.88, 1.04, 0.37, 0.03, steel),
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
      ...boxQuads(-0.34, 0, 0.48, 0.28, 0.32, 0.36, sage),
      ...boxQuads(0.38, 0, 0.55, 0.06, 0.32, 0.52, oak),
    ];
  }
  if (apparatus === 'mat') {
    return [...boxQuads(0, 0, 0.03, 0.96, 0.34, 0.025, sage)];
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

export const AtelierGlbApparatusViewport: React.FC<AtelierGlbApparatusViewportProps> = ({
  exercise,
  initialApparatus,
  liveExcursionPct,
  compact = false,
  customGlbAsset,
  customFetch,
  threeRuntime,
  dataTestId = 'atelier-glb-apparatus-viewport',
}) => {
  const defaultApparatus = inferViewApparatusFromExercise(exercise, initialApparatus);
  const [manualApparatus, setManualApparatus] = useState<{
    readonly forExerciseId: string;
    readonly apparatus: AtelierGlbViewApparatus;
  } | null>(null);

  const exerciseKey = exercise?.id ?? '__standalone__';
  const activeApparatus: AtelierGlbViewApparatus =
    manualApparatus && manualApparatus.forExerciseId === exerciseKey
      ? manualApparatus.apparatus
      : defaultApparatus;

  const [manualSpring, setManualSpring] = useState<{
    readonly forExerciseId: string;
    readonly token: SpringToken;
  } | null>(null);

  const activeSpringToken: SpringToken =
    manualSpring && manualSpring.forExerciseId === exerciseKey
      ? manualSpring.token
      : normalizeSpringTextToToken(exercise?.springs);

  const [manualTravelCm, setManualTravelCm] = useState<number>(24);
  const effectiveTravelCm =
    typeof liveExcursionPct === 'number'
      ? Math.round(Math.max(0, Math.min(100, liveExcursionPct)) * 0.56)
      : manualTravelCm;

  const travelMeters = effectiveTravelCm / 100;
  const springStretchRatio = useMemo(
    () => computeSpringStretchRatio(travelMeters),
    [travelMeters],
  );
  const springStretchPct = Math.round((springStretchRatio - 1) * 100);

  const [yawDeg, setYawDeg] = useState<number>(-38);
  const [pitchDeg, setPitchDeg] = useState<number>(20);
  const [zoomScale, setZoomScale] = useState<number>(1.05);
  const [showMannequin, setShowMannequin] = useState<boolean>(true);
  const [loadedGlb, setLoadedGlb] = useState<ApparatusDynamicAsset | null>(
    () => customGlbAsset ?? getCachedAtelierApparatusSuiteGlb(),
  );

  const activeAsset = customGlbAsset ?? loadedGlb;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const webglRendererRef = useRef<Studio3DWebGL2Renderer | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    baseYaw: number;
    basePitch: number;
  } | null>(null);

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
    return () => {
      webglRendererRef.current?.dispose();
      webglRendererRef.current = null;
    };
  }, []);

  const resolvedThree: MinimalThreeRuntime | null = useMemo(() => {
    if (threeRuntime) return threeRuntime;
    const globalThree = (globalThis as unknown as { THREE?: MinimalThreeRuntime }).THREE;
    return globalThree ?? null;
  }, [threeRuntime]);

  const activeBackendLabel = useMemo(() => {
    if (resolvedThree) return 'Three.js GLB WebGL';
    if (activeAsset) return 'GLB 2.0 WebGL2 3D';
    return '3D 스키매틱 프리뷰';
  }, [activeAsset, resolvedThree]);

  const quads = useMemo(() => {
    if (!activeAsset) {
      return buildFallbackProceduralQuads(activeApparatus, travelMeters);
    }
    const baseApparatus: ApparatusType =
      activeApparatus === 'spine-corrector' ? 'barrel' : activeApparatus;
    const built = buildDynamicApparatusQuads(activeAsset, {
      apparatus: baseApparatus,
      useSpineCorrector: activeApparatus === 'spine-corrector',
      carriageX: travelMeters,
      pedalDeg: 10 + travelMeters * 35,
      ptbDeg: -12 + travelMeters * 36,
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
        activeApparatus === 'reformer'
          ? travelMeters * 0.88
          : activeApparatus === 'spine-corrector'
            ? 0.12
            : 0,
        activeApparatus === 'spine-corrector' ? -0.08 : 0,
        built,
      );
    }
    return built;
  }, [activeApparatus, activeAsset, activeSpringToken, showMannequin, travelMeters]);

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

  // Paint 3D viewport whenever camera orbit, apparatus, GLB asset, or carriage/coil stretch updates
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
            if (nodeName === 'reformer_springs') {
              positions = buildStretchedSpringPositions(prim.positionsZup, springStretchRatio);
            } else if (
              (nodeName === 'reformer_carriage' ||
                (nodeName === 'mannequin_porcelain' && activeApparatus === 'reformer')) &&
              travelMeters > 0
            ) {
              const shifted = new Float32Array(prim.positionsZup.length);
              const dx = nodeName === 'reformer_carriage' ? travelMeters : travelMeters * 0.88;
              for (let i = 0; i < prim.positionsZup.length; i += 3) {
                shifted[i] = prim.positionsZup[i]! + dx;
                shifted[i + 1] = prim.positionsZup[i + 1]!;
                shifted[i + 2] = prim.positionsZup[i + 2]!;
              }
              positions = shifted;
            }
            geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geom.setAttribute('normal', new THREE.Float32BufferAttribute(prim.normalsZup, 3));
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

    const camera = buildOrbitalCamera(yawDeg, pitchDeg, zoomScale, width, height);
    if (!webglRendererRef.current) {
      webglRendererRef.current = Studio3DWebGL2Renderer.create(canvas);
    }
    if (webglRendererRef.current && webglRendererRef.current.isAvailable()) {
      const res = webglRendererRef.current.render({
        quads,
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
        paintSoftware2dProjection(ctx2d, quads, camera);
      }
    } catch {
      // Safe headless fallback
    }
  }, [
    activeApparatus,
    activeAsset,
    compact,
    pitchDeg,
    quads,
    resolvedThree,
    showMannequin,
    springStretchRatio,
    travelMeters,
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
      };
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore in synthetic test events
      }
    },
    [pitchDeg, yawDeg],
  );

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    setYawDeg(Math.round((drag.baseYaw + dx * 0.55) * 10) / 10);
    setPitchDeg(Math.max(-4, Math.min(72, Math.round((drag.basePitch + dy * 0.35) * 10) / 10)));
  }, []);

  const handlePointerUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  const handleWheel = useCallback((event: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = event.deltaY > 0 ? -0.08 : 0.08;
    setZoomScale((prev) => Math.max(0.7, Math.min(1.65, Math.round((prev + delta) * 100) / 100)));
  }, []);

  return (
    <section
      className="pf-atelier-card"
      data-testid={dataTestId}
      aria-label="아틀리에 3D 기구 GLB 인터랙티브 회전 관찰 뷰포트"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        padding: '14px 16px',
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
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <Box size={16} strokeWidth={1.6} aria-hidden="true" color="#1E4636" />
          <strong style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#1C1B18' }}>
            {exercise ? `${exercise.nameKo} · 3D 기구 GLB 관찰` : '아틀리에 3D 기구 스위트'}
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
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          <button
            type="button"
            className="pf-atelier-btn-secondary"
            data-testid={`${dataTestId}-preset-side`}
            style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
            onClick={() => {
              setYawDeg(-90);
              setPitchDeg(8);
              setZoomScale(1.08);
            }}
          >
            <span>측면 정렬</span>
          </button>
          <button
            type="button"
            className="pf-atelier-btn-secondary"
            data-testid={`${dataTestId}-preset-editorial`}
            style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
            onClick={() => {
              setYawDeg(-38);
              setPitchDeg(20);
              setZoomScale(1.05);
            }}
          >
            <Orbit size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>55mm 에디토리얼</span>
          </button>
          <button
            type="button"
            className="pf-atelier-btn-secondary"
            data-testid={`${dataTestId}-reset-orbit`}
            style={{ minHeight: '36px', padding: '5px 10px', fontSize: '0.8125rem' }}
            onClick={() => {
              setYawDeg(-38);
              setPitchDeg(20);
              setZoomScale(1.05);
              setManualTravelCm(24);
            }}
          >
            <RotateCcw size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>시점 초기화</span>
          </button>
        </div>
      </div>

      {/* Apparatus Tabs (6 modes incl. Spine Corrector) & Porcelain Alignment Mannequin Toggle */}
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
                onClick={() =>
                  setManualApparatus({ forExerciseId: exerciseKey, apparatus: tab.id })
                }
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

      {/* Interactive 3D Canvas + Vector & Coil Stretch HUD Overlay */}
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
        <canvas
          ref={canvasRef}
          width={560}
          height={compact ? 236 : 292}
          data-testid={`${dataTestId}-canvas`}
          data-yaw={yawDeg}
          data-pitch={pitchDeg}
          data-zoom={zoomScale}
          data-apparatus={activeApparatus}
          data-spring-stretch-ratio={springStretchRatio.toFixed(3)}
          aria-label="드래그하여 360도 회전 및 확대 관찰할 수 있는 3D 필라테스 기구 뷰포트"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          style={{
            display: 'block',
            width: '100%',
            height: compact ? '236px' : '292px',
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
            회전 {yawDeg}° / 고도 {pitchDeg}° · 배율 {zoomScale.toFixed(2)}x
          </span>
          <span style={{ color: '#1E4636', fontWeight: 600 }}>
            {activeSpringToken} ({schematic.estimatedForceNewtons} N) · 코일 신축 +{springStretchPct}%
            {' · '}이동 {effectiveTravelCm} cm · {schematic.tempoRingArcs.labelKo}
          </span>
        </div>
      </div>

      {/* Carriage / Pedal Travel Scrubber & Spring Load Selector */}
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
          <span>캐리지·코일 가동 ({effectiveTravelCm} cm)</span>
          <input
            type="range"
            min={0}
            max={56}
            step={1}
            aria-label="캐리지 및 스프링 코일 신축 거리 조절"
            data-testid={`${dataTestId}-travel-slider`}
            value={effectiveTravelCm}
            onChange={(e) => setManualTravelCm(Number(e.target.value))}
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
    </section>
  );
};
