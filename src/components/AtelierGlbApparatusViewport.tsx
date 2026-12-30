import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Crosshair, Eye, Gauge, Orbit, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { collectStudioSurfaceSpans } from '../features/studioSurfaces/studioSurfaceFrame';
import type { ApparatusType, PilatesExercise } from '../types/pilates';
import {
  ATELIER_CAMERA_ANGLE_PRESETS,
  ATELIER_HOLD_SNAP_ELAPSED_MS,
  ATELIER_MOTION_KEYFRAME_PRESETS,
  ATELIER_START_SNAP_ELAPSED_MS,
  buildAtelierSchematicOverlay,
  computeSpringStretchRatio,
  evaluateAtelierMotionPresetAtMs,
  getCachedAtelierApparatusSuiteGlb,
  hasLoadedApparatusInAsset,
  inferDefaultMotionPresetForApparatus,
  loadAtelierApparatusForView,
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
} from '../utils/apparatusDynamicGlbLoader';
import {
  ATELIER_AUTOPLAY_INITIAL_SEED_MS,
  appendDynamicSpringCoilQuads,
  appendMannequinNodeQuads,
  buildArticulatedMannequinBuffers,
  buildAtelierTessellationCacheKey,
  buildContactSoftShadowFloorQuad,
  buildFallbackProceduralQuads,
  buildRotatedPivotBuffers,
  buildStaticGpuRigComputePayload,
  buildStretchedSpringPositions,
  computeManualMannequinPose,
  packQuadMaterialMetaForSimd,
  packQuadsForSimdTessellation,
  resolveStaticGpuRigKinematics,
  unpackSimdTessellatedQuads,
  type MannequinArticulatedPose,
} from '../utils/atelierGlbViewportGeometry';
import {
  Studio3DWebGL2Renderer,
  type Studio3DGpuRenderer,
  type StudioContactShadowKinematics,
  type StudioQuadFace,
  type StudioWebGLCameraParams,
  type StudioWebGLShaderMode,
  type Vec3,
} from '../utils/studio3dWebgl2Renderer';
import {
  Studio3DWebGPURenderer,
  evaluateDynamicContactShadowProfile,
} from '../utils/studio3dWebgpuRenderer';
import {
  getCachedPrefetchedTessellation,
  prefetchSimdTessellatedMeshOffThread,
} from '../utils/atelierWorkerClient';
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
  readonly ultraQualityBoost?: boolean;
  readonly onUltraQualityBoostChange?: (next: boolean) => void;
  readonly coachTempoId?: AtelierCoachTempoBridgeId | null;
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
const AUTOPLAY_INITIAL_SEED_MS = ATELIER_AUTOPLAY_INITIAL_SEED_MS;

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
  springOverride,
  defaultAutoPlay = false,
  externalAutoPlay,
  pipMode = false,
  cameraAnglePreset,
  onCameraAnglePresetChange,
  showPipCameraChips = false,
  defaultUltraQualityBoost = false,
  ultraQualityBoost: controlledUltraQualityBoost,
  onUltraQualityBoostChange,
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

  const [animClock, setAnimClock] = useState<{
    readonly forExerciseKey: string;
    readonly elapsedMs: number;
  }>({
    forExerciseKey: exerciseKey,
    elapsedMs: AUTOPLAY_INITIAL_SEED_MS,
  });
  const animElapsedMs =
    animClock.forExerciseKey === exerciseKey ? animClock.elapsedMs : AUTOPLAY_INITIAL_SEED_MS;
  const setAnimElapsedMs = useCallback(
    (next: number | ((prev: number) => number)) => {
      setAnimClock((cur) => {
        const base =
          cur.forExerciseKey === exerciseKey ? cur.elapsedMs : AUTOPLAY_INITIAL_SEED_MS;
        const resolved = typeof next === 'function' ? next(base) : next;
        return { forExerciseKey: exerciseKey, elapsedMs: resolved };
      });
    },
    [exerciseKey],
  );
  const lastRafTimestampRef = useRef<number | null>(null);
  const playbackRateRef = useRef<AtelierPlaybackRate>(activePlaybackRate);

  useEffect(() => {
    playbackRateRef.current = activePlaybackRate;
  }, [activePlaybackRate]);

  const [manualTravelCm, setManualTravelCm] = useState<number>(24);
  const [showMannequin, setShowMannequin] = useState<boolean>(true);
  const [internalUltraQualityBoost, setInternalUltraQualityBoost] = useState<boolean>(
    defaultUltraQualityBoost,
  );
  const ultraQualityBoost =
    typeof controlledUltraQualityBoost === 'boolean'
      ? controlledUltraQualityBoost
      : internalUltraQualityBoost;
  const toggleUltraQualityBoost = useCallback(() => {
    const next = !ultraQualityBoost;
    setInternalUltraQualityBoost(next);
    onUltraQualityBoostChange?.(next);
  }, [onUltraQualityBoostChange, ultraQualityBoost]);
  const [gpuBackendTier, setGpuBackendTier] = useState<'webgpu' | 'webgl2' | 'canvas2d'>('webgl2');
  const [webgpuHasCompute, setWebgpuHasCompute] = useState<boolean>(false);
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
  }, [activeMotionPreset, exerciseKey, isAutoPlaying, setAnimElapsedMs]);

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
    [exerciseKey, setAnimElapsedMs, setIsAutoPlaying],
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
    [activeApparatus, activeMotionPreset, exerciseKey, setAnimElapsedMs, setIsAutoPlaying],
  );

  const handleToggleSlow05x = useCallback(() => {
    const nextRate: AtelierPlaybackRate = activePlaybackRate === 0.5 ? 1 : 0.5;
    setManualPlaybackRate({ forContextKey: tempoContextKey, rate: nextRate });
  }, [activePlaybackRate, tempoContextKey]);

  useEffect(() => {
    if (customGlbAsset) return;
    if (!customFetch && hasLoadedApparatusInAsset(loadedGlb, activeApparatus)) return;
    let active = true;
    void loadAtelierApparatusForView(activeApparatus, customFetch).then((parsed) => {
      if (!active || !parsed) return;
      setLoadedGlb((prev) => {
        if (!prev || prev === parsed) return parsed;
        const mergedNodes = new Map(prev.nodes);
        for (const [name, node] of parsed.nodes.entries()) {
          mergedNodes.set(name, node);
        }
        const mergedPivots = new Map(prev.pivots);
        for (const [name, pivot] of parsed.pivots.entries()) {
          mergedPivots.set(name, pivot);
        }
        let totalVertices = 0;
        let totalTriangles = 0;
        for (const node of mergedNodes.values()) {
          totalVertices += node.vertexCount;
          totalTriangles += node.triangleCount;
        }
        return {
          nodes: mergedNodes,
          nodeNames: Array.from(mergedNodes.keys()),
          pivots: mergedPivots,
          totalVertices,
          totalTriangles,
        };
      });
    });
    return () => {
      active = false;
    };
  }, [activeApparatus, customFetch, customGlbAsset, loadedGlb]);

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
            setWebgpuHasCompute(false);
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
          setWebgpuHasCompute(webgpu.hasComputeTessellation());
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

  const gpuComputeRigActive =
    ultraQualityBoost && gpuBackendTier === 'webgpu' && webgpuHasCompute && !resolvedThree;

  const staticGpuRigPayload = useMemo(
    () =>
      gpuComputeRigActive
        ? buildStaticGpuRigComputePayload({
            asset: activeAsset,
            apparatus: activeApparatus,
            springToken: activeSpringToken,
            showMannequin,
          })
        : null,
    [activeApparatus, activeAsset, activeSpringToken, gpuComputeRigActive, showMannequin],
  );

  const computeKinematics = useMemo(
    () =>
      staticGpuRigPayload
        ? resolveStaticGpuRigKinematics({
            rigPayload: staticGpuRigPayload,
            apparatus: activeApparatus,
            travelMeters,
            springStretchRatio,
            pedalDeg: effectivePedalDeg,
            ptbDeg: effectivePtbDeg,
            mannequinPose,
          })
        : undefined,
    [
      activeApparatus,
      effectivePedalDeg,
      effectivePtbDeg,
      mannequinPose,
      springStretchRatio,
      staticGpuRigPayload,
      travelMeters,
    ],
  );

  const contactShadowKinematics = useMemo<StudioContactShadowKinematics>(
    () => ({
      carriageTravelM: activeApparatus === 'reformer' ? travelMeters : 0,
      mannequinPitchRad: (mannequinPose.pitchDeg * Math.PI) / 180,
      springStretchDelta: activeApparatus === 'reformer' ? springStretchRatio - 1 : 0,
      mannequinLiftZ: mannequinPose.offsetZ,
    }),
    [activeApparatus, mannequinPose.offsetZ, mannequinPose.pitchDeg, springStretchRatio, travelMeters],
  );

  const contactShadowProfile = useMemo(
    () => evaluateDynamicContactShadowProfile(contactShadowKinematics),
    [contactShadowKinematics],
  );

  const quads = useMemo(() => {
    if (staticGpuRigPayload) {
      // Zero CPU per-frame vertex recalculation: carriage, spring coil & mannequin deform in WGSL @compute
      return staticGpuRigPayload.translucentQuads;
    }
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
    staticGpuRigPayload,
    travelMeters,
  ]);

  const activeShaderMode: StudioWebGLShaderMode = ultraQualityBoost
    ? 'studio-ultra-aniso-pbr'
    : 'studio-pbr';

  const meshCacheKey = useMemo(
    () =>
      buildAtelierTessellationCacheKey({
        apparatus: activeApparatus,
        springToken: activeSpringToken,
        travelCm: effectiveTravelCm,
        pedalDeg: effectivePedalDeg,
        ptbDeg: effectivePtbDeg,
        showMannequin,
        hasGlbAsset: Boolean(activeAsset),
      }),
    [
      activeApparatus,
      activeAsset,
      activeSpringToken,
      effectivePedalDeg,
      effectivePtbDeg,
      effectiveTravelCm,
      showMannequin,
    ],
  );

  const tessellatedMeshState = useMemo(() => {
    if (staticGpuRigPayload && staticGpuRigPayload.baseQuadCount > 0) {
      return {
        cacheSource: 'gpu-compute' as const,
        uploadPath: 'wgsl-compute-tessellation' as const,
        tessellatedQuadCount: staticGpuRigPayload.baseQuadCount * 4,
        prepackedOpaqueVertices: undefined,
        prepackedOpaqueVertexCount: 0,
        prepackedOpaqueTriangles: 0,
        packedTessellatedQuads: undefined,
        packedTessellatedQuadCount: 0,
        packedSourceQuadMeta: undefined,
        computeBaseQuadsIn: staticGpuRigPayload.baseQuadsIn,
        computeBaseQuadMatIn: staticGpuRigPayload.baseQuadMatIn,
        computeBaseQuadCount: staticGpuRigPayload.baseQuadCount,
        computeStaticRigKey: staticGpuRigPayload.staticRigKey,
      };
    }
    if (!ultraQualityBoost || quads.length === 0) {
      return {
        cacheSource: 'bypass' as const,
        uploadPath: 'standard-quads' as const,
        tessellatedQuadCount: quads.length,
        prepackedOpaqueVertices: undefined,
        prepackedOpaqueVertexCount: 0,
        prepackedOpaqueTriangles: 0,
        packedTessellatedQuads: undefined,
        packedTessellatedQuadCount: 0,
        packedSourceQuadMeta: undefined,
        computeBaseQuadsIn: undefined,
        computeBaseQuadMatIn: undefined,
        computeBaseQuadCount: 0,
        computeStaticRigKey: undefined,
      };
    }
    const prefetched = getCachedPrefetchedTessellation(meshCacheKey);
    if (prefetched && prefetched.outQuadCount === quads.length * 4) {
      if (prefetched.gpuOpaqueVertexCount > 0) {
        return {
          cacheSource: 'worker-hit' as const,
          uploadPath: 'zero-copy-worker-vbo' as const,
          tessellatedQuadCount: prefetched.outQuadCount,
          prepackedOpaqueVertices: prefetched.gpuOpaqueVerticesOut,
          prepackedOpaqueVertexCount: prefetched.gpuOpaqueVertexCount,
          prepackedOpaqueTriangles: prefetched.gpuOpaqueTriangleCount,
          packedTessellatedQuads: prefetched.packedQuadsOut,
          packedTessellatedQuadCount: prefetched.outQuadCount,
          packedSourceQuadMeta: undefined,
          computeBaseQuadsIn: undefined,
          computeBaseQuadMatIn: undefined,
          computeBaseQuadCount: 0,
          computeStaticRigKey: undefined,
        };
      }
      return {
        cacheSource: 'worker-hit' as const,
        uploadPath: 'zero-copy-packed-f32' as const,
        tessellatedQuadCount: prefetched.outQuadCount,
        prepackedOpaqueVertices: undefined,
        prepackedOpaqueVertexCount: 0,
        prepackedOpaqueTriangles: 0,
        packedTessellatedQuads: prefetched.packedQuadsOut,
        packedTessellatedQuadCount: prefetched.outQuadCount,
        packedSourceQuadMeta: packQuadMaterialMetaForSimd(quads),
        packedSurfaceSpans: collectStudioSurfaceSpans(quads),
        computeBaseQuadsIn: undefined,
        computeBaseQuadMatIn: undefined,
        computeBaseQuadCount: 0,
        computeStaticRigKey: undefined,
      };
    }
    const packedIn = packQuadsForSimdTessellation(quads);
    const quadMatIn = packQuadMaterialMetaForSimd(quads);
    const surfaceSpans = collectStudioSurfaceSpans(quads);
    void prefetchSimdTessellatedMeshOffThread({
      cacheKey: meshCacheKey,
      packedQuadsIn: packedIn,
      quadMatIn,
      surfaceSpans,
      quadCount: quads.length,
      curvatureStrength: 0.76,
      aoIntensity: 0.52,
    });
    const { packedQuadsOut, outQuadCount } = tessellatePackedPbrQuadsViaWasm64Simd(
      packedIn,
      quads.length,
      0.76,
      0.52,
    );
    if (outQuadCount !== quads.length * 4) {
      return {
        cacheSource: 'inline' as const,
        uploadPath: 'standard-quads' as const,
        tessellatedQuadCount: quads.length,
        prepackedOpaqueVertices: undefined,
        prepackedOpaqueVertexCount: 0,
        prepackedOpaqueTriangles: 0,
        packedTessellatedQuads: undefined,
        packedTessellatedQuadCount: 0,
        packedSourceQuadMeta: undefined,
        computeBaseQuadsIn: undefined,
        computeBaseQuadMatIn: undefined,
        computeBaseQuadCount: 0,
        computeStaticRigKey: undefined,
      };
    }
    return {
      cacheSource: 'inline' as const,
      uploadPath: 'zero-copy-packed-f32' as const,
      tessellatedQuadCount: outQuadCount,
      prepackedOpaqueVertices: undefined,
      prepackedOpaqueVertexCount: 0,
      prepackedOpaqueTriangles: 0,
      packedTessellatedQuads: packedQuadsOut,
      packedTessellatedQuadCount: outQuadCount,
      packedSourceQuadMeta: quadMatIn,
      packedSurfaceSpans: surfaceSpans,
      computeBaseQuadsIn: undefined,
      computeBaseQuadMatIn: undefined,
      computeBaseQuadCount: 0,
      computeStaticRigKey: undefined,
    };
  }, [meshCacheKey, quads, staticGpuRigPayload, ultraQualityBoost]);

  const gpuAuxQuads = useMemo(() => {
    if (tessellatedMeshState.uploadPath === 'standard-quads') {
      if (!ultraQualityBoost || quads.length === 0) return quads;
      return [...quads, buildContactSoftShadowFloorQuad(activeApparatus)];
    }
    const translucentBase = quads.filter((q) => q.alpha < 0.995);
    return [...translucentBase, buildContactSoftShadowFloorQuad(activeApparatus)];
  }, [activeApparatus, quads, tessellatedMeshState.uploadPath, ultraQualityBoost]);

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
        quads: gpuAuxQuads,
        computeBaseQuadsIn: tessellatedMeshState.computeBaseQuadsIn,
        computeBaseQuadMatIn: tessellatedMeshState.computeBaseQuadMatIn,
        computeBaseQuadCount: tessellatedMeshState.computeBaseQuadCount,
        computeStaticRigKey: tessellatedMeshState.computeStaticRigKey,
        computeKinematics,
        contactShadowKinematics,
        computeCurvatureStrength: 0.76,
        computeAoIntensity: 0.52,
        prepackedOpaqueVertices: tessellatedMeshState.prepackedOpaqueVertices,
        prepackedOpaqueVertexCount: tessellatedMeshState.prepackedOpaqueVertexCount,
        prepackedOpaqueTriangles: tessellatedMeshState.prepackedOpaqueTriangles,
        packedTessellatedQuads:
          tessellatedMeshState.uploadPath === 'zero-copy-packed-f32'
            ? tessellatedMeshState.packedTessellatedQuads
            : undefined,
        packedTessellatedQuadCount:
          tessellatedMeshState.uploadPath === 'zero-copy-packed-f32'
            ? tessellatedMeshState.packedTessellatedQuadCount
            : undefined,
        packedSourceQuadMeta: tessellatedMeshState.packedSourceQuadMeta,
        packedSurfaceSpans: tessellatedMeshState.uploadPath === 'zero-copy-packed-f32'
          ? tessellatedMeshState.packedSurfaceSpans
          : undefined,
        camera,
        keyDir: [0.44, -0.38, 0.81],
        fillDir: [-0.52, 0.42, 0.74],
        shader: activeShaderMode,
      });
      if (res.ok) return;
    }

    try {
      const ctx2d = canvas.getContext('2d');
      if (ctx2d) {
        const softwareQuads =
          tessellatedMeshState.packedTessellatedQuads &&
          tessellatedMeshState.packedTessellatedQuadCount === quads.length * 4
            ? [
                ...unpackSimdTessellatedQuads(tessellatedMeshState.packedTessellatedQuads, quads),
                buildContactSoftShadowFloorQuad(activeApparatus),
              ]
            : gpuAuxQuads;
        paintSoftware2dProjection(ctx2d, softwareQuads, camera);
      }
    } catch {
      // Safe headless fallback
    }
  }, [
    activeApparatus,
    activeAsset,
    activeShaderMode,
    compact,
    computeKinematics,
    contactShadowKinematics,
    effectivePedalDeg,
    effectivePtbDeg,
    gpuAuxQuads,
    gpuBackendTier,
    mannequinPose,
    quads,
    tessellatedMeshState,
    pitchDeg,
    resolvedThree,
    showMannequin,
    springStretchRatio,
    travelMeters,
    ultraQualityBoost,
    yawDeg,
    zoomScale,
  ]);

  const [touchOrbitUnlocked, setTouchOrbitUnlocked] = useState(false);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (event.pointerType === 'touch' && !touchOrbitUnlocked) {
        return;
      }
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
    [pitchDeg, touchOrbitUnlocked, yawDeg, zoomScale],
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
      data-shader-mode={activeShaderMode}
      data-contact-shadow={ultraQualityBoost ? 'wgsl-soft-umbra-penumbra' : 'ambient-ao'}
      data-shadow-coupling="wgsl-carriage-pitch-ellipse"
      data-shadow-shift-x={contactShadowProfile.centerShiftX.toFixed(3)}
      data-shadow-major-scale={contactShadowProfile.majorRadiusScale.toFixed(3)}
      data-prefetch-cache={tessellatedMeshState.cacheSource}
      data-gpu-upload-path={tessellatedMeshState.uploadPath}
      data-gpu-deform-mode={staticGpuRigPayload ? 'wgsl-compute-rig' : 'cpu-rig'}
      data-tessellated-quads={String(tessellatedMeshState.tessellatedQuadCount)}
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
                onClick={toggleUltraQualityBoost}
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
                    minHeight: '36px',
                    padding: '4px 10px',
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
            touchAction: touchOrbitUnlocked ? 'none' : 'pan-y',
          }}
        />

        <div
          className="pf-glb-hud-caption"
          data-testid={`${dataTestId}-hud-readout`}
        >
          <span style={{ color: '#1E4636', fontWeight: 600 }}>
            {activeSpringToken} ({schematic.estimatedForceNewtons} N
            {ultraQualityBoost ? ` · 탄성 ${activeSpringElasticJoules.toFixed(1)} J` : ''}) · {kinematicDetailReadout}
            {' · '}이동 {effectiveTravelCm} cm · {schematic.tempoRingArcs.labelKo}
          </span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ color: '#585248', fontSize: '0.75rem' }}>
              회전 {yawDeg}° / 고도 {pitchDeg}° · 배율 {zoomScale.toFixed(2)}x · 배속 {activePlaybackRate}x
            </span>
            {!pipMode && (
              <button
                type="button"
                className={
                  touchOrbitUnlocked
                    ? 'pf-atelier-btn-primary pf-glb-orbit-lock-btn'
                    : 'pf-atelier-btn-secondary pf-glb-orbit-lock-btn'
                }
                aria-pressed={touchOrbitUnlocked}
                data-testid={`${dataTestId}-touch-orbit-toggle`}
                onClick={() => setTouchOrbitUnlocked((v) => !v)}
              >
                <Orbit size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>{touchOrbitUnlocked ? '터치 회전 켜짐' : '터치 회전'}</span>
              </button>
            )}
          </div>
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
