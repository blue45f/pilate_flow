/**
 * Pilates Flow Atelier — Zero-Texture Diagrammatic 3D Vector & Spring Schematic Overlay Engine
 * + Binary glTF 2.0 (`pilates_atelier_apparatus_suite.glb`) Loader Bridge.
 */

import {
  parseApparatusDynamicGlb,
  type ApparatusDynamicAsset,
} from './apparatusDynamicGlbLoader';

export const ATELIER_APPARATUS_SUITE_GLB_URL =
  '/models/atelier/pilates_atelier_apparatus_suite.glb';

export type SpringToken = '1Y' | '1B' | '1R' | '2R' | '2R1B' | '3R';
export type ProjectionMode = 'orthographic-side' | 'editorial-55mm';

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
  Record<SpringToken, { readonly loadPct: number; readonly baseN: number; readonly rateNPerMeter: number }>
> = {
  '1Y': { loadPct: 22, baseN: 42, rateNPerMeter: 75 },
  '1B': { loadPct: 38, baseN: 68, rateNPerMeter: 105 },
  '1R': { loadPct: 58, baseN: 104, rateNPerMeter: 145 },
  '2R': { loadPct: 78, baseN: 162, rateNPerMeter: 210 },
  '2R1B': { loadPct: 88, baseN: 194, rateNPerMeter: 245 },
  '3R': { loadPct: 98, baseN: 236, rateNPerMeter: 285 },
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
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
