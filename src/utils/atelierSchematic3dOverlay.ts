/**
 * Pilates Flow Atelier — Zero-Texture Diagrammatic 3D Vector & Spring Schematic Overlay Engine
 * + Binary glTF 2.0 (`pilates_atelier_apparatus_suite.glb`) Loader Bridge
 * + 3-Signature-Movement Continuous 3-1-3s Keyframe Kinematics Engine.
 */

import {
  parseApparatusDynamicGlb,
  type ApparatusDynamicAsset,
} from './apparatusDynamicGlbLoader';

export const ATELIER_APPARATUS_SUITE_GLB_URL =
  '/models/atelier/pilates_atelier_apparatus_suite.glb';

export const ATELIER_SPRING_ANCHOR_X = -0.92;
export const ATELIER_SPRING_REST_HOOK_X = -0.48;
export const ATELIER_SPRING_REST_SPAN_M =
  ATELIER_SPRING_REST_HOOK_X - ATELIER_SPRING_ANCHOR_X;

export type SpringToken = '1Y' | '1B' | '1R' | '2R' | '2R1B' | '3R';
export type ProjectionMode = 'orthographic-side' | 'editorial-55mm';

export type AtelierMotionViewApparatus =
  | 'reformer'
  | 'cadillac'
  | 'chair'
  | 'barrel'
  | 'spine-corrector'
  | 'mat';

export type AtelierMotionPresetId =
  | 'reformer-footwork'
  | 'spine-corrector-swan'
  | 'chair-pike';

export type AtelierMotionPhase = 'extend' | 'hold' | 'return';

export interface Vec3Meters {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface ProjectedPoint2D {
  readonly u: number;
  readonly v: number;
  readonly depth: number;
}

export interface BreathingCadenceSpec {
  readonly extendSeconds: number;
  readonly holdSeconds: number;
  readonly returnSeconds: number;
}

export interface AtelierMotionPresetSpec {
  readonly id: AtelierMotionPresetId;
  readonly labelKo: string;
  readonly subtitleKo: string;
  readonly apparatus: AtelierMotionViewApparatus;
  readonly springToken: SpringToken;
  readonly cycleDurationMs: number;
  readonly cadence: BreathingCadenceSpec;
  readonly camera: {
    readonly yawDeg: number;
    readonly pitchDeg: number;
    readonly zoomScale: number;
  };
}

export interface AtelierMotionKeyframeSample {
  readonly presetId: AtelierMotionPresetId;
  readonly labelKo: string;
  readonly apparatus: AtelierMotionViewApparatus;
  readonly springToken: SpringToken;
  readonly cycleProgress01: number;
  readonly phase: AtelierMotionPhase;
  readonly phaseBadgeKo: string;
  readonly envelope01: number;
  readonly travelCm: number;
  readonly pedalDeg: number;
  readonly mannequinOffsetX: number;
  readonly mannequinOffsetZ: number;
  readonly mannequinPitchDeg: number;
  readonly cueKo: string;
  readonly camera: {
    readonly yawDeg: number;
    readonly pitchDeg: number;
    readonly zoomScale: number;
  };
}

export interface SchematicOverlayInput {
  readonly viewWidth?: number;
  readonly viewHeight?: number;
  readonly projection?: ProjectionMode;
  readonly carriageTravelMeters: number;
  readonly maxTravelMeters?: number;
  readonly springToken: SpringToken;
  readonly pelvisTiltDeg?: number;
  readonly spineLandmarksMeters?: ReadonlyArray<Vec3Meters>;
  readonly cadence?: BreathingCadenceSpec;
}

export interface SchematicOverlaySvgBundle {
  readonly viewBox: string;
  readonly springLoadPercent: number;
  readonly estimatedForceNewtons: number;
  readonly carriageVectorPathD: string;
  readonly spineMeridianPathD: string;
  readonly pelvisHorizonLine: {
    readonly x1: number;
    readonly y1: number;
    readonly x2: number;
    readonly y2: number;
  };
  readonly tempoRingArcs: {
    readonly extendPathD: string;
    readonly holdPathD: string;
    readonly returnPathD: string;
    readonly labelKo: string;
  };
  readonly svgMarkup: string;
}

const SPRING_FORCE_TABLE: Readonly<
  Record<
    SpringToken,
    { readonly loadPct: number; readonly baseN: number; readonly rateNPerMeter: number }
  >
> = {
  '1Y': { loadPct: 22, baseN: 42, rateNPerMeter: 75 },
  '1B': { loadPct: 38, baseN: 68, rateNPerMeter: 105 },
  '1R': { loadPct: 58, baseN: 104, rateNPerMeter: 145 },
  '2R': { loadPct: 78, baseN: 162, rateNPerMeter: 210 },
  '2R1B': { loadPct: 88, baseN: 194, rateNPerMeter: 245 },
  '3R': { loadPct: 98, baseN: 236, rateNPerMeter: 285 },
};

export const ATELIER_MOTION_KEYFRAME_PRESETS: readonly AtelierMotionPresetSpec[] = [
  {
    id: 'reformer-footwork',
    labelKo: '리포머 풋워크',
    subtitleKo: '캐리지 활주 · 헬리컬 코일 신축',
    apparatus: 'reformer',
    springToken: '2R1B',
    cycleDurationMs: 7000,
    cadence: { extendSeconds: 3, holdSeconds: 1, returnSeconds: 3 },
    camera: { yawDeg: -38, pitchDeg: 20, zoomScale: 1.05 },
  },
  {
    id: 'spine-corrector-swan',
    labelKo: '스파인 코렉터 스완',
    subtitleKo: '아크 배럴 흉추 신전 · 분절 복귀',
    apparatus: 'spine-corrector',
    springToken: '1B',
    cycleDurationMs: 7000,
    cadence: { extendSeconds: 3, holdSeconds: 1, returnSeconds: 3 },
    camera: { yawDeg: -52, pitchDeg: 18, zoomScale: 1.16 },
  },
  {
    id: 'chair-pike',
    labelKo: '체어 파이크',
    subtitleKo: '운다 체어 페달 힌지 · 골반 파이크 상승',
    apparatus: 'chair',
    springToken: '2R',
    cycleDurationMs: 7000,
    cadence: { extendSeconds: 3, holdSeconds: 1, returnSeconds: 3 },
    camera: { yawDeg: -44, pitchDeg: 22, zoomScale: 1.14 },
  },
];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

export function computeSpringStretchRatio(travelMeters: number): number {
  const stretchedSpan = Math.max(0.24, ATELIER_SPRING_REST_SPAN_M + travelMeters * 0.88);
  return round3(stretchedSpan / ATELIER_SPRING_REST_SPAN_M);
}

export function inferDefaultMotionPresetForApparatus(
  apparatus: AtelierMotionViewApparatus,
): AtelierMotionPresetId {
  if (apparatus === 'spine-corrector' || apparatus === 'barrel') {
    return 'spine-corrector-swan';
  }
  if (apparatus === 'chair') {
    return 'chair-pike';
  }
  return 'reformer-footwork';
}

/**
 * Evaluates deterministic C1-smooth `3s extend - 1s hold - 3s return` (`7,000 ms`)
 * carriage, helical coil, spine-arc, and chair-pedal kinematics for the 3 signature presets.
 */
export function evaluateAtelierMotionPresetAtMs(
  presetId: AtelierMotionPresetId,
  elapsedMs: number,
): AtelierMotionKeyframeSample {
  const spec =
    ATELIER_MOTION_KEYFRAME_PRESETS.find((item) => item.id === presetId) ??
    ATELIER_MOTION_KEYFRAME_PRESETS[0]!;

  const extendMs = spec.cadence.extendSeconds * 1000;
  const holdMs = spec.cadence.holdSeconds * 1000;
  const returnMs = spec.cadence.returnSeconds * 1000;
  const totalMs = Math.max(1000, extendMs + holdMs + returnMs);

  const safeElapsed = Number.isFinite(elapsedMs) ? elapsedMs : 0;
  const wrappedMs = ((safeElapsed % totalMs) + totalMs) % totalMs;
  const cycleProgress01 = round4(wrappedMs / totalMs);

  let phase: AtelierMotionPhase;
  let phaseBadgeKo: string;
  let envelope01: number;

  if (wrappedMs < extendMs) {
    phase = 'extend';
    phaseBadgeKo = `신장 ${spec.cadence.extendSeconds}초`;
    const u = wrappedMs / extendMs;
    envelope01 = round4(0.5 * (1 - Math.cos(Math.PI * u)));
  } else if (wrappedMs < extendMs + holdMs) {
    phase = 'hold';
    phaseBadgeKo = `정점 유지 ${spec.cadence.holdSeconds}초`;
    envelope01 = 1;
  } else {
    phase = 'return';
    phaseBadgeKo = `제어 복귀 ${spec.cadence.returnSeconds}초`;
    const u = (wrappedMs - extendMs - holdMs) / returnMs;
    envelope01 = round4(0.5 * (1 + Math.cos(Math.PI * u)));
  }

  if (spec.id === 'spine-corrector-swan') {
    const travelCm = Math.round(8 + envelope01 * 34);
    const mannequinOffsetX = round3(0.14 + envelope01 * 0.04);
    const mannequinOffsetZ = round3(-0.05 + envelope01 * 0.06);
    const mannequinPitchDeg = round2(8 - envelope01 * 30);
    const cueKo =
      phase === 'extend'
        ? '아크 배럴 곡선을 따라 흉추 마디를 길게 늘이며 상체를 부드럽게 신전합니다'
        : phase === 'hold'
          ? '어깨와 귀 사이 공간을 넓히고 하부 갈비뼈 정렬을 안정적으로 유지합니다'
          : '복부 중심 지지력을 유지하며 배럴 아크 위에 척추를 분절해 내려놓습니다';

    return {
      presetId: spec.id,
      labelKo: spec.labelKo,
      apparatus: spec.apparatus,
      springToken: spec.springToken,
      cycleProgress01,
      phase,
      phaseBadgeKo,
      envelope01,
      travelCm,
      pedalDeg: 14,
      mannequinOffsetX,
      mannequinOffsetZ,
      mannequinPitchDeg,
      cueKo,
      camera: spec.camera,
    };
  }

  if (spec.id === 'chair-pike') {
    const travelCm = Math.round(10 + envelope01 * 36);
    const pedalDeg = round2(18 - envelope01 * 38);
    const mannequinOffsetX = round3(0.02 + envelope01 * 0.06);
    const mannequinOffsetZ = round3(0.14 + envelope01 * 0.22);
    const mannequinPitchDeg = round2(12 + envelope01 * 22);
    const cueKo =
      phase === 'extend'
        ? '내쉬는 숨에 복부 중심을 깊게 끌어올려 골반과 페달을 수직 상승시킵니다'
        : phase === 'hold'
          ? '손바닥으로 시트를 수직 지지하며 견갑골 안정성과 파이크 정점을 유지합니다'
          : '스프링 상승력을 통제하며 발뒤꿈치 정렬을 유지한 채 페달을 천천히 내립니다';

    return {
      presetId: spec.id,
      labelKo: spec.labelKo,
      apparatus: spec.apparatus,
      springToken: spec.springToken,
      cycleProgress01,
      phase,
      phaseBadgeKo,
      envelope01,
      travelCm,
      pedalDeg,
      mannequinOffsetX,
      mannequinOffsetZ,
      mannequinPitchDeg,
      cueKo,
      camera: spec.camera,
    };
  }

  // Default: 'reformer-footwork'
  const travelCm = Math.round(6 + envelope01 * 42);
  const travelMeters = travelCm / 100;
  const cueKo =
    phase === 'extend'
      ? '호흡을 내쉬며 발바닥 삼각 지지대를 유지한 채 캐리지를 밀어냅니다'
      : phase === 'hold'
        ? '무릎 과신전 없이 중립 골반과 코어 중심 연결을 1초간 유지합니다'
        : '들이마시는 숨에 스프링 코일 저항을 조절하며 스토퍼 직전까지 복귀합니다';

  return {
    presetId: spec.id,
    labelKo: spec.labelKo,
    apparatus: spec.apparatus,
    springToken: spec.springToken,
    cycleProgress01,
    phase,
    phaseBadgeKo,
    envelope01,
    travelCm,
    pedalDeg: 18,
    mannequinOffsetX: round3(travelMeters * 0.88),
    mannequinOffsetZ: 0,
    mannequinPitchDeg: 0,
    cueKo,
    camera: spec.camera,
  };
}

export function normalizeSpringTextToToken(rawSprings?: string): SpringToken {
  const clean = (rawSprings ?? '').toUpperCase().replace(/\s+/g, '');
  if (clean.includes('3R')) return '3R';
  if (clean.includes('2R') && clean.includes('1B')) return '2R1B';
  if (clean.includes('2R')) return '2R';
  if (clean.includes('1R')) return '1R';
  if (clean.includes('1B')) return '1B';
  if (clean.includes('1Y')) return '1Y';
  return '1R';
}

export function projectAtelierPoint3D(
  pt: Vec3Meters,
  mode: ProjectionMode = 'editorial-55mm',
  viewWidth = 560,
  viewHeight = 220,
): ProjectedPoint2D {
  const cx = viewWidth * 0.5;
  const cy = viewHeight * 0.72;
  const scale = viewWidth * 0.36;

  if (mode === 'orthographic-side') {
    return {
      u: round2(cx + pt.x * scale),
      v: round2(cy - pt.z * scale),
      depth: round2(pt.y),
    };
  }

  const yaw = (14 * Math.PI) / 180;
  const pitch = (11 * Math.PI) / 180;
  const rx = pt.x * Math.cos(yaw) - pt.y * Math.sin(yaw);
  const ry = pt.x * Math.sin(yaw) + pt.y * Math.cos(yaw);
  const rz = pt.z * Math.cos(pitch) - ry * Math.sin(pitch);
  const camDist = 4.6 + ry * Math.cos(pitch);
  const focalFactor = 4.6 / Math.max(1.2, camDist);

  return {
    u: round2(cx + rx * scale * focalFactor),
    v: round2(cy - rz * scale * focalFactor),
    depth: round2(camDist),
  };
}

function polarArcPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
): string {
  const sRad = ((startDeg - 90) * Math.PI) / 180;
  const eRad = ((endDeg - 90) * Math.PI) / 180;
  const x1 = round2(cx + r * Math.cos(sRad));
  const y1 = round2(cy + r * Math.sin(sRad));
  const x2 = round2(cx + r * Math.cos(eRad));
  const y2 = round2(cy + r * Math.sin(eRad));
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
}

export function buildAtelierSchematicOverlay(
  input: SchematicOverlayInput,
): SchematicOverlaySvgBundle {
  const width = input.viewWidth ?? 560;
  const height = input.viewHeight ?? 220;
  const mode = input.projection ?? 'editorial-55mm';
  const maxTravel = Math.max(0.2, input.maxTravelMeters ?? 0.65);
  const clampedTravel = Math.min(maxTravel, Math.max(0, input.carriageTravelMeters));
  const springSpec = SPRING_FORCE_TABLE[input.springToken] ?? SPRING_FORCE_TABLE['1R'];

  const estimatedForceNewtons = Math.round(
    springSpec.baseN + clampedTravel * springSpec.rateNPerMeter,
  );

  const startCarriage = projectAtelierPoint3D({ x: -0.25, y: 0, z: 0.36 }, mode, width, height);
  const endCarriage = projectAtelierPoint3D(
    { x: -0.25 + clampedTravel, y: 0, z: 0.36 },
    mode,
    width,
    height,
  );
  const carriageVectorPathD = `M ${startCarriage.u} ${startCarriage.v} L ${endCarriage.u} ${endCarriage.v}`;

  const defaultSpine: ReadonlyArray<Vec3Meters> = [
    { x: -0.34 + clampedTravel, y: 0, z: 0.44 },
    { x: -0.14 + clampedTravel, y: 0, z: 0.455 },
    { x: 0.08 + clampedTravel, y: 0, z: 0.45 },
    { x: 0.28 + clampedTravel, y: 0, z: 0.465 },
  ];
  const landmarks =
    input.spineLandmarksMeters && input.spineLandmarksMeters.length >= 2
      ? input.spineLandmarksMeters
      : defaultSpine;
  const projectedSpine = landmarks.map((pt) => projectAtelierPoint3D(pt, mode, width, height));
  const spineMeridianPathD = projectedSpine
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.u} ${pt.v}`)
    .join(' ');

  const pelvisCenter = projectedSpine[0]!;
  const tiltRad = ((input.pelvisTiltDeg ?? 0) * Math.PI) / 180;
  const halfSpan = 34;
  const pelvisHorizonLine = {
    x1: round2(pelvisCenter.u - halfSpan * Math.cos(tiltRad)),
    y1: round2(pelvisCenter.v - halfSpan * Math.sin(tiltRad)),
    x2: round2(pelvisCenter.u + halfSpan * Math.cos(tiltRad)),
    y2: round2(pelvisCenter.v + halfSpan * Math.sin(tiltRad)),
  };

  const cadence = input.cadence ?? { extendSeconds: 3, holdSeconds: 1, returnSeconds: 3 };
  const totalSec = Math.max(
    1,
    cadence.extendSeconds + cadence.holdSeconds + cadence.returnSeconds,
  );
  const gapDeg = 8;
  const usableDeg = 360 - gapDeg * 3;
  const extSpan = (cadence.extendSeconds / totalSec) * usableDeg;
  const holdSpan = (cadence.holdSeconds / totalSec) * usableDeg;
  const retSpan = (cadence.returnSeconds / totalSec) * usableDeg;

  const ringCx = width - 58;
  const ringCy = 56;
  const ringR = 28;
  const a0 = 0;
  const a1 = a0 + extSpan;
  const a2 = a1 + gapDeg;
  const a3 = a2 + holdSpan;
  const a4 = a3 + gapDeg;
  const a5 = a4 + retSpan;

  const tempoRingArcs = {
    extendPathD: polarArcPath(ringCx, ringCy, ringR, a0, a1),
    holdPathD: polarArcPath(ringCx, ringCy, ringR, a2, a3),
    returnPathD: polarArcPath(ringCx, ringCy, ringR, a4, a5),
    labelKo: `${cadence.extendSeconds}초 신장 - ${cadence.holdSeconds}초 유지 - ${cadence.returnSeconds}초 복귀`,
  };

  const barWidth = Math.round((springSpec.loadPct / 100) * 132);
  const svgMarkup = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">`,
    `  <rect x="0" y="0" width="${width}" height="${height}" rx="12" fill="#F8F6F0" />`,
    `  <line x1="28" y1="${round2(height * 0.78)}" x2="${width - 28}" y2="${round2(height * 0.78)}" stroke="#D8C3A5" stroke-width="3" stroke-linecap="round" />`,
    `  <path d="${carriageVectorPathD}" fill="none" stroke="#9C4A32" stroke-width="2.2" stroke-linecap="round" />`,
    `  <path d="${spineMeridianPathD}" fill="none" stroke="#1E4636" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />`,
    `  <line x1="${pelvisHorizonLine.x1}" y1="${pelvisHorizonLine.y1}" x2="${pelvisHorizonLine.x2}" y2="${pelvisHorizonLine.y2}" stroke="#5B7065" stroke-width="1.6" stroke-dasharray="4 3" />`,
    `  <rect x="24" y="22" width="132" height="8" rx="4" fill="#E3DFD3" />`,
    `  <rect x="24" y="22" width="${barWidth}" height="8" rx="4" fill="#9C4A32" />`,
    `  <text x="24" y="46" fill="#1E2A24" font-size="13" font-weight="500">${input.springToken} · ${estimatedForceNewtons} N</text>`,
    `  <path d="${tempoRingArcs.extendPathD}" fill="none" stroke="#1E4636" stroke-width="3" stroke-linecap="round" />`,
    `  <path d="${tempoRingArcs.holdPathD}" fill="none" stroke="#9C4A32" stroke-width="3" stroke-linecap="round" />`,
    `  <path d="${tempoRingArcs.returnPathD}" fill="none" stroke="#5B7065" stroke-width="3" stroke-linecap="round" />`,
    `</svg>`,
  ].join('\n');

  return {
    viewBox: `0 0 ${width} ${height}`,
    springLoadPercent: springSpec.loadPct,
    estimatedForceNewtons,
    carriageVectorPathD,
    spineMeridianPathD,
    pelvisHorizonLine,
    tempoRingArcs,
    svgMarkup,
  };
}

let cachedSuiteAsset: ApparatusDynamicAsset | null = null;
let inflightSuitePromise: Promise<ApparatusDynamicAsset | null> | null = null;

export function getCachedAtelierApparatusSuiteGlb(): ApparatusDynamicAsset | null {
  return cachedSuiteAsset;
}

export function setCachedAtelierApparatusSuiteGlb(asset: ApparatusDynamicAsset | null): void {
  cachedSuiteAsset = asset;
  inflightSuitePromise = null;
}

export async function loadAtelierApparatusSuiteGlb(
  url = ATELIER_APPARATUS_SUITE_GLB_URL,
  fetchImpl?: typeof fetch,
): Promise<ApparatusDynamicAsset | null> {
  if (cachedSuiteAsset) return cachedSuiteAsset;
  const isJsdom =
    !fetchImpl && typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
  if (isJsdom) return null;
  const fn = fetchImpl ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  if (!fn) return null;
  if (inflightSuitePromise && !fetchImpl) return inflightSuitePromise;

  const task = fn(url)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((buf) => {
      if (!buf) return null;
      const parsed = parseApparatusDynamicGlb(buf);
      if (!fetchImpl) {
        cachedSuiteAsset = parsed;
      }
      return parsed;
    })
    .catch(() => null)
    .finally(() => {
      if (!cachedSuiteAsset && !fetchImpl) {
        inflightSuitePromise = null;
      }
    });

  if (!fetchImpl) {
    inflightSuitePromise = task;
  }
  return task;
}
