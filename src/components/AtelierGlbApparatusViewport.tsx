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

export interface AtelierGlbApparatusViewportProps {
  readonly exercise?: PilatesExercise | null;
  readonly initialApparatus?: ApparatusType;
  readonly liveExcursionPct?: number;
  readonly compact?: boolean;
  readonly customGlbAsset?: ApparatusDynamicAsset | null;
  readonly customFetch?: typeof fetch;
  readonly threeRuntime?: MinimalThreeRuntime | null;
  readonly dataTestId?: string;
}

const APPARATUS_TABS: readonly { readonly id: ApparatusType; readonly labelKo: string }[] = [
  { id: 'reformer', labelKo: '리포머' },
  { id: 'cadillac', labelKo: '캐딜락' },
  { id: 'chair', labelKo: '운다 체어' },
  { id: 'barrel', labelKo: '래더 바렐' },
  { id: 'mat', labelKo: '매트' },
];

const SPRING_TOKENS: readonly SpringToken[] = ['1Y', '1B', '1R', '2R', '2R1B', '3R'];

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

  // World up = +Z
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
    focal: Math.min(width, height) * 1.48, // 55mm low-distortion editorial lens
    width,
    height,
    dpr: 1,
  };
}

function appendMannequinNodeQuads(
  node: ApparatusDynamicNode | undefined,
  offsetX: number,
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
      const v0: Vec3 = [pos[i0]! + offsetX, pos[i0 + 1]!, pos[i0 + 2]!];
      const v1: Vec3 = [pos[i1]! + offsetX, pos[i1 + 1]!, pos[i1 + 2]!];
      const v2: Vec3 = [pos[i2]! + offsetX, pos[i2 + 1]!, pos[i2 + 2]!];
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
  apparatus: ApparatusType,
  carriageMeters: number,
): StudioQuadFace[] {
  const oak: readonly [number, number, number] = [216, 195, 165];
  const sage: readonly [number, number, number] = [56, 88, 72];
  const steel: readonly [number, number, number] = [196, 202, 206];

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
  if (apparatus === 'barrel') {
    return [
      ...boxQuads(-0.34, 0, 0.48, 0.28, 0.32, 0.36, sage),
      ...boxQuads(0.38, 0, 0.55, 0.06, 0.32, 0.52, oak),
    ];
  }
  if (apparatus === 'mat') {
    return [...boxQuads(0, 0, 0.03, 0.96, 0.34, 0.025, sage)];
  }
  return [
    ...boxQuads(0, 0, 0.28, 1.12, 0.34, 0.06, oak),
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
    pts: readonly [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]];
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
  const defaultApparatus: ApparatusType = exercise?.apparatus ?? initialApparatus ?? 'reformer';
  const [manualApparatus, setManualApparatus] = useState<{
    readonly forExerciseId: string;
    readonly apparatus: ApparatusType;
  } | null>(null);

  const exerciseKey = exercise?.id ?? '__standalone__';
  const activeApparatus: ApparatusType =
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
  const dragRef = useRef<{ startX: number; startY: number; baseYaw: number; basePitch: number } | null>(
    null,
  );

  useEffect(() => {
    if (customGlbAsset) return;
    let active = true;
    void loadAtelierApparatusSuiteGlb(ATELIER_APPARATUS_SUITE_GLB_URL, customFetch).then((parsed) => {
      if (!active || !parsed) return;
      setLoadedGlb(parsed);
    });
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
    const travelMeters = effectiveTravelCm / 100;
    if (!activeAsset) {
      return buildFallbackProceduralQuads(activeApparatus, travelMeters);
    }
    const built = buildDynamicApparatusQuads(activeAsset, {
      apparatus: activeApparatus,
      carriageX: travelMeters,
      pedalDeg: 10 + travelMeters * 35,
      ptbDeg: -12 + travelMeters * 36,
      showPtb: true,
      shader: 'studio-pbr',
    });
    if (showMannequin) {
      appendMannequinNodeQuads(
        activeAsset.nodes.get('mannequin_porcelain'),
        activeApparatus === 'reformer' ? travelMeters * 0.85 : 0,
        built,
      );
    }
    return built;
  }, [activeApparatus, activeAsset, effectiveTravelCm, showMannequin]);

  const schematic = useMemo(
    () =>
      buildAtelierSchematicOverlay({
        viewWidth: 520,
        viewHeight: 140,
        projection: 'editorial-55mm',
        carriageTravelMeters: effectiveTravelCm / 100,
        springToken: activeSpringToken,
      }),
    [activeSpringToken, effectiveTravelCm],
  );

  // Paint 3D viewport whenever camera orbit, apparatus, GLB asset, or carriage travel updates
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
          if (!nodeName.startsWith(activeApparatus) && nodeName !== 'mannequin_porcelain') continue;
          if (nodeName === 'mannequin_porcelain' && !showMannequin) continue;
          const node = activeAsset.nodes.get(nodeName);
          if (!node) continue;
          for (const prim of node.primitives) {
            const geom = new THREE.BufferGeometry();
            geom.setAttribute(
              'position',
              new THREE.Float32BufferAttribute(prim.positionsZup, 3),
            );
            geom.setAttribute('normal', new THREE.Float32BufferAttribute(prim.normalsZup, 3));
            const colF32 = new Float32Array(prim.colorsSrgb.length);
            for (let i = 0; i < prim.colorsSrgb.length; i += 1) {
              colF32[i] = (prim.colorsSrgb[i] ?? 200) / 255;
            }
            geom.setAttribute('color', new THREE.Float32BufferAttribute(colF32, 3));
            geom.setIndex(Array.from(prim.indices));
            const mat = new THREE.MeshStandardMaterial({
              vertexColors: true,
              roughness: 0.68,
              metalness: 0.12,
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

      {/* Apparatus Tabs & Porcelain Alignment Mannequin Toggle */}
      <div
        style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}
      >
        <div role="group" aria-label="3D 기구 종류 선택" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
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

      {/* Interactive 3D Canvas + Vector HUD Overlay */}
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
            {activeSpringToken} ({schematic.estimatedForceNewtons} N) · 이동 {effectiveTravelCm} cm ·{' '}
            {schematic.tempoRingArcs.labelKo}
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
          <span>캐리지·페달 가동 ({effectiveTravelCm} cm)</span>
          <input
            type="range"
            min={0}
            max={56}
            step={1}
            aria-label="캐리지 및 페달 가동 거리 조절"
            data-testid={`${dataTestId}-travel-slider`}
            value={effectiveTravelCm}
            onChange={(e) => setManualTravelCm(Number(e.target.value))}
            style={{ flex: 1, accentColor: '#1E4636' }}
          />
        </label>

        <div role="group" aria-label="스프링 장력 단계" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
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
