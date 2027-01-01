/**
 * Pilates Flow Atelier — Zero-Texture Diagrammatic 3D Vector & Spring Schematic Overlay Engine
 * + Binary glTF 2.0 (`pilates_atelier_apparatus_suite.glb`) Loader Bridge
 * + 6-Apparatus Signature Continuous 3-1-3s Keyframe Kinematics & Catalog Auto-Matcher.
 */

import type { PilatesExercise } from '../types/pilates';
import {
  parseApparatusDynamicGlb,
  type ApparatusDynamicAsset,
} from './apparatusDynamicGlbLoader';

export const ATELIER_APPARATUS_SUITE_GLB_URL =
  '/models/atelier/pilates_atelier_apparatus_suite.glb';

export const ATELIER_SPLIT_APPARATUS_GLB_URLS: Readonly<
  Record<AtelierMotionViewApparatus, string>
> = {
  reformer: '/models/atelier/apparatus/reformer.glb',
  cadillac: '/models/atelier/apparatus/cadillac.glb',
  chair: '/models/atelier/apparatus/chair.glb',
  barrel: '/models/atelier/apparatus/barrel.glb',
  'spine-corrector': '/models/atelier/apparatus/spine-corrector.glb',
  mat: '/models/atelier/apparatus/mat.glb',
};

const ATELIER_APPARATUS_PRIMARY_NODE: Readonly<Record<AtelierMotionViewApparatus, string>> = {
  reformer: 'reformer_frame',
  cadillac: 'cadillac_frame',
  chair: 'chair_frame',
  barrel: 'barrel_ladder',
  'spine-corrector': 'barrel_spine_corrector',
  mat: 'mat_studio',
};

export const ATELIER_SPRING_ANCHOR_X = -0.92;
export const ATELIER_SPRING_REST_HOOK_X = -0.48;
export const ATELIER_SPRING_REST_SPAN_M =
  ATELIER_SPRING_REST_HOOK_X - ATELIER_SPRING_ANCHOR_X;

export const ATELIER_START_SNAP_ELAPSED_MS = 0;
export const ATELIER_HOLD_SNAP_ELAPSED_MS = 3500;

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
  | 'cadillac-push-through'
  | 'chair-pike'
  | 'barrel-side-bend'
  | 'spine-corrector-swan'
  | 'mat-hundred-curl';

export type AtelierMotionPhase = 'extend' | 'hold' | 'return';

export type AtelierPlaybackRate = 0.5 | 1 | 1.5;

export type AtelierKeyframeSnapTarget = 'start' | 'hold';

export type AtelierCameraAnglePresetId = 'auto' | 'front' | 'side' | 'top';

export interface AtelierCameraAnglePresetSpec {
  readonly id: AtelierCameraAnglePresetId;
  readonly labelKo: string;
  readonly memberSightlineHintKo: string;
  readonly orbit: {
    readonly yawDeg: number;
    readonly pitchDeg: number;
    readonly zoomScale: number;
  } | null;
}

export type AtelierCoachTempoBridgeId =
  | 'slow-313'
  | 'flow-212'
  | 'deep-424'
  | 'pulse-151';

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
  readonly ptbDeg: number;
  readonly mannequinOffsetX: number;
  readonly mannequinOffsetZ: number;
  readonly mannequinPitchDeg: number;
  readonly mannequinRollDeg: number;
  readonly lateralBendDeg: number;
  readonly cueKo: string;
  readonly camera: {
    readonly yawDeg: number;
    readonly pitchDeg: number;
    readonly zoomScale: number;
  };
}

export interface AtelierExerciseMotionMatch {
  readonly apparatus: AtelierMotionViewApparatus;
  readonly presetId: AtelierMotionPresetId;
  readonly recommendedPlaybackRate: AtelierPlaybackRate;
  readonly springToken: SpringToken;
  readonly patternLabelKo: string;
  readonly speedReasonKo: string;
  readonly matchBadgeKo: string;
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

export const ATELIER_PLAYBACK_RATE_OPTIONS: readonly {
  readonly rate: AtelierPlaybackRate;
  readonly labelKo: string;
}[] = [
  { rate: 0.5, labelKo: '0.5x 슬로우' },
  { rate: 1, labelKo: '1.0x 표준' },
  { rate: 1.5, labelKo: '1.5x 리듬' },
];

export const ATELIER_CAMERA_ANGLE_PRESETS: readonly AtelierCameraAnglePresetSpec[] = [
  {
    id: 'auto',
    labelKo: '기본 55mm',
    memberSightlineHintKo: '기구별 입체 표준 시야',
    orbit: null,
  },
  {
    id: 'front',
    labelKo: '정면',
    memberSightlineHintKo: '좌우 어깨·골반 대칭 시야',
    orbit: { yawDeg: 0, pitchDeg: 14, zoomScale: 1.04 },
  },
  {
    id: 'side',
    labelKo: '측면',
    memberSightlineHintKo: '척추 분절·캐리지 가동 시야',
    orbit: { yawDeg: -90, pitchDeg: 10, zoomScale: 1.08 },
  },
  {
    id: 'top',
    labelKo: '상단',
    memberSightlineHintKo: '매트·기구 중심축 조감 시야',
    orbit: { yawDeg: -90, pitchDeg: 68, zoomScale: 1.02 },
  },
];

export function resolveAtelierCameraAngleOrbit(
  presetId: AtelierCameraAnglePresetId,
  fallbackOrbit: {
    readonly yawDeg: number;
    readonly pitchDeg: number;
    readonly zoomScale: number;
  },
): {
  readonly yawDeg: number;
  readonly pitchDeg: number;
  readonly zoomScale: number;
} {
  const found = ATELIER_CAMERA_ANGLE_PRESETS.find((item) => item.id === presetId);
  return found?.orbit ?? fallbackOrbit;
}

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
    id: 'cadillac-push-through',
    labelKo: '캐딜락 푸시스루 바',
    subtitleKo: '타워 PTB 아크 스윙 · C-커브 분절',
    apparatus: 'cadillac',
    springToken: '1B',
    cycleDurationMs: 7000,
    cadence: { extendSeconds: 3, holdSeconds: 1, returnSeconds: 3 },
    camera: { yawDeg: -42, pitchDeg: 19, zoomScale: 0.96 },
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
  {
    id: 'barrel-side-bend',
    labelKo: '래더 바렐 사이드 벤드',
    subtitleKo: '래더 발 고정 · 측와위 측면 신전',
    apparatus: 'barrel',
    springToken: '1Y',
    cycleDurationMs: 7000,
    cadence: { extendSeconds: 3, holdSeconds: 1, returnSeconds: 3 },
    camera: { yawDeg: -56, pitchDeg: 20, zoomScale: 1.04 },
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
    id: 'mat-hundred-curl',
    labelKo: '매트 헌드레드 컬',
    subtitleKo: '매트 상복부 흉추 컬 · 호흡 펌핑',
    apparatus: 'mat',
    springToken: '1Y',
    cycleDurationMs: 7000,
    cadence: { extendSeconds: 3, holdSeconds: 1, returnSeconds: 3 },
    camera: { yawDeg: -48, pitchDeg: 19, zoomScale: 1.12 },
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
  if (apparatus === 'cadillac') {
    return 'cadillac-push-through';
  }
  if (apparatus === 'chair') {
    return 'chair-pike';
  }
  if (apparatus === 'barrel') {
    return 'barrel-side-bend';
  }
  if (apparatus === 'spine-corrector') {
    return 'spine-corrector-swan';
  }
  if (apparatus === 'mat') {
    return 'mat-hundred-curl';
  }
  return 'reformer-footwork';
}

export function mapCoachTempoToAtelierPlaybackRate(
  coachTempoId?: AtelierCoachTempoBridgeId | null,
): AtelierPlaybackRate | null {
  if (!coachTempoId) return null;
  if (coachTempoId === 'deep-424') return 0.5;
  if (coachTempoId === 'pulse-151') return 1.5;
  return 1;
}

/**
 * Deterministically matches any catalog or custom `PilatesExercise` to its optimal
 * 3D apparatus view, signature motion keyframe preset, spring load, and playback rate
 * (`0.5x` slow observation, `1.0x` standard 3-1-3s, or `1.5x` rhythmic flow).
 */
export function matchExerciseToAtelierMotionProfile(
  exercise?: PilatesExercise | null,
  fallbackApparatus: AtelierMotionViewApparatus = 'reformer',
  coachTempoId?: AtelierCoachTempoBridgeId | null,
): AtelierExerciseMotionMatch {
  const tempoOverrideRate = mapCoachTempoToAtelierPlaybackRate(coachTempoId);

  if (!exercise) {
    const presetId = inferDefaultMotionPresetForApparatus(fallbackApparatus);
    const spec =
      ATELIER_MOTION_KEYFRAME_PRESETS.find((p) => p.id === presetId) ??
      ATELIER_MOTION_KEYFRAME_PRESETS[0]!;
    const rate: AtelierPlaybackRate = tempoOverrideRate ?? 1;
    const speedReasonKo =
      rate === 0.5 ? '0.5x 슬로우 관찰' : rate === 1.5 ? '1.5x 리듬 템포' : '1.0x 표준 템포';
    return {
      apparatus: spec.apparatus,
      presetId: spec.id,
      recommendedPlaybackRate: rate,
      springToken: spec.springToken,
      patternLabelKo: spec.subtitleKo,
      speedReasonKo,
      matchBadgeKo: `${spec.labelKo} · ${speedReasonKo}`,
    };
  }

  const equipBlob = (exercise.requiredEquipment ?? []).join(' ').toLowerCase();
  const titleHay = [
    exercise.id,
    exercise.nameKo,
    exercise.nameEn,
    exercise.movementFamily ?? '',
    equipBlob,
  ]
    .join(' ')
    .toLowerCase();
  const hay = `${titleHay} ${(exercise.breathPattern ?? '').toLowerCase()}`;

  let apparatus: AtelierMotionViewApparatus = exercise.apparatus;
  if (
    titleHay.includes('스파인 코렉터') ||
    titleHay.includes('스파인코렉터') ||
    titleHay.includes('아크 바렐') ||
    titleHay.includes('spine corrector') ||
    titleHay.includes('spine-corrector') ||
    titleHay.includes('arc-barrel') ||
    titleHay.includes('arc barrel') ||
    titleHay.includes('step barrel')
  ) {
    apparatus = 'spine-corrector';
  }

  const presetId = inferDefaultMotionPresetForApparatus(apparatus);
  const spec =
    ATELIER_MOTION_KEYFRAME_PRESETS.find((p) => p.id === presetId) ??
    ATELIER_MOTION_KEYFRAME_PRESETS[0]!;

  let patternLabelKo = spec.subtitleKo;
  if (apparatus === 'reformer') {
    patternLabelKo =
      exercise.blockCategory === 'footwork' || /풋워크|footwork|레그|프레스|런지/.test(titleHay)
        ? '풋워크 캐리지 활주'
        : exercise.spinalPlanes.includes('extension')
          ? '코일 저항 신전 제어'
          : '캐리지·코일 정렬';
  } else if (apparatus === 'cadillac') {
    patternLabelKo = /푸시|push|ptb|타워|tower|티저|teaser/.test(titleHay)
      ? '푸시스루 아크 분절'
      : '타워 스프링 정렬';
  } else if (apparatus === 'chair') {
    patternLabelKo =
      /파이크|pike|풀업|pull|마운틴|플랭크/.test(titleHay) ||
      exercise.blockCategory === 'core' ||
      exercise.blockCategory === 'plank'
        ? '페달 파이크 거상'
        : '페달 힌지 프레스';
  } else if (apparatus === 'barrel') {
    patternLabelKo =
      exercise.spinalPlanes.includes('lateral') ||
      exercise.bodyPosition === 'side-lying' ||
      /사이드|side|머메이드|mermaid/.test(titleHay)
        ? '측와위 측면 신전'
        : '래더 바렐 아크 분절';
  } else if (apparatus === 'spine-corrector') {
    patternLabelKo = exercise.spinalPlanes.includes('extension')
      ? '아크 배럴 흉추 신전'
      : '아크 배럴 척추 분절';
  } else if (apparatus === 'mat') {
    patternLabelKo = /헌드레드|hundred|펌핑|컬|curl|롤업|roll/.test(hay)
      ? '상복부 컬 · 호흡 펌핑'
      : '매트 중심 코어 정렬';
  }

  let recommendedPlaybackRate: AtelierPlaybackRate = 1;
  let speedReasonKo = '1.0x 표준 템포';

  if (tempoOverrideRate !== null) {
    recommendedPlaybackRate = tempoOverrideRate;
    speedReasonKo =
      tempoOverrideRate === 0.5
        ? '0.5x 코치 저속 동기화'
        : tempoOverrideRate === 1.5
          ? '1.5x 코치 리듬 동기화'
          : '1.0x 코치 표준 동기화';
  } else if (
    exercise.tempo === 'slow-precise' ||
    exercise.blockCategory === 'cooldown' ||
    /(4초|저속|슬로우|slow|분절|아티큘|articula|숏스파인|short[\s-]*spine|롤업|롤다운|roll[\s-]*(?:up|down)|관절 배려|산전|시니어)/.test(
      titleHay,
    )
  ) {
    recommendedPlaybackRate = 0.5;
    speedReasonKo = '0.5x 슬로우 정밀 관찰';
  } else if (
    exercise.tempo === 'athletic-burn' ||
    exercise.favoriteTag === 'burn-sculpt' ||
    /(헌드레드|hundred|점프|jump|펄스|pulse|비츠|beat|바레|barre|서킷|circuit|카디오|cardio|펌핑|러닝|running|마운틴)/.test(
      titleHay,
    )
  ) {
    recommendedPlaybackRate = 1.5;
    speedReasonKo = '1.5x 리듬·다이내믹';
  }

  const rawSprings = (exercise.springs ?? '').trim();
  const springToken =
    rawSprings.length > 0 && rawSprings.toLowerCase() !== 'bodyweight'
      ? normalizeSpringTextToToken(rawSprings)
      : spec.springToken;

  return {
    apparatus,
    presetId: spec.id,
    recommendedPlaybackRate,
    springToken,
    patternLabelKo,
    speedReasonKo,
    matchBadgeKo: `자동 매칭 · ${spec.labelKo} (${patternLabelKo}) · ${speedReasonKo}`,
  };
}

/**
 * Evaluates deterministic C1-smooth `3s extend - 1s hold - 3s return` (`7,000 ms`)
 * carriage, helical coil, Cadillac Push-Through Bar, Wunda Chair pedal, Ladder Barrel
 * lateral side-bend, Spine Corrector thoracic arc, and Mat Hundred curl kinematics.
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

  if (spec.id === 'cadillac-push-through') {
    const travelCm = Math.round(8 + envelope01 * 42);
    const ptbDeg = round2(-18 + envelope01 * 54);
    const mannequinOffsetX = round3(-0.08 - envelope01 * 0.1);
    const mannequinOffsetZ = round3(0.14 + envelope01 * 0.04);
    const mannequinPitchDeg = round2(-4 - envelope01 * 22);
    const cueKo =
      phase === 'extend'
        ? '내쉬는 숨에 복부 중심을 등 쪽으로 당기며 푸시스루 바를 아치 궤적으로 밀어냅니다'
        : phase === 'hold'
          ? '견갑골 하각을 안정시키고 정수리부터 꼬리뼈까지 긴 C-커브 정렬을 유지합니다'
          : '상단 스프링 복원력을 통제하며 아랫배부터 척추를 한 마디씩 수직으로 세워 복귀합니다';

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
      ptbDeg,
      mannequinOffsetX,
      mannequinOffsetZ,
      mannequinPitchDeg,
      mannequinRollDeg: 0,
      lateralBendDeg: 0,
      cueKo,
      camera: spec.camera,
    };
  }

  if (spec.id === 'barrel-side-bend') {
    const travelCm = Math.round(9 + envelope01 * 34);
    const lateralBendDeg = round2(-14 + envelope01 * 32);
    const mannequinOffsetX = round3(0.24 + envelope01 * 0.02);
    const mannequinOffsetZ = round3(0.24 + envelope01 * 0.06);
    const mannequinPitchDeg = round2(14 - envelope01 * 32);
    const cueKo =
      phase === 'extend'
        ? '사다리 가로대에 발을 고정하고 옆구리 호를 길게 늘이며 상체를 측면으로 들어올립니다'
        : phase === 'hold'
          ? '양쪽 골반을 수직으로 쌓은 채 정수리부터 발끝까지 긴 사선 측면 정렬을 유지합니다'
          : '아래쪽 옆구리 지지력을 유지하며 바렐 곡선을 따라 상체를 부드럽게 분절해 내려놓습니다';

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
      ptbDeg: -12,
      mannequinOffsetX,
      mannequinOffsetZ,
      mannequinPitchDeg,
      mannequinRollDeg: 82,
      lateralBendDeg,
      cueKo,
      camera: spec.camera,
    };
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
      ptbDeg: -12,
      mannequinOffsetX,
      mannequinOffsetZ,
      mannequinPitchDeg,
      mannequinRollDeg: 0,
      lateralBendDeg: 0,
      cueKo,
      camera: spec.camera,
    };
  }

  if (spec.id === 'chair-pike') {
    const travelCm = Math.round(10 + envelope01 * 36);
    const pedalDeg = round2(18 - envelope01 * 38);
    const mannequinOffsetX = round3(0.02 + envelope01 * 0.06);
    const mannequinOffsetZ = round3(0.14 + envelope01 * 0.22);
    const mannequinPitchDeg = round2(10 + envelope01 * 18);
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
      ptbDeg: -12,
      mannequinOffsetX,
      mannequinOffsetZ,
      mannequinPitchDeg,
      mannequinRollDeg: 0,
      lateralBendDeg: 0,
      cueKo,
      camera: spec.camera,
    };
  }

  if (spec.id === 'mat-hundred-curl') {
    const holdPumpDeg =
      phase === 'hold' ? Math.sin(((wrappedMs - extendMs) / holdMs) * Math.PI * 4) * 1.5 : 0;
    const travelCm = Math.round(6 + envelope01 * 30);
    const mannequinOffsetX = round3(0.02 + envelope01 * 0.03);
    const mannequinOffsetZ = round3(-0.32 + envelope01 * 0.05);
    const mannequinPitchDeg = round2(-2 - envelope01 * 22 + holdPumpDeg);
    const cueKo =
      phase === 'extend'
        ? '내쉬는 숨에 날개뼈 하각까지 매트에서 부드럽게 들어올려 상복부 컬을 만듭니다'
        : phase === 'hold'
          ? '시선을 복부 중심에 두고 턱과 가슴 사이 공간을 유지한 채 호흡 펌핑을 이어갑니다'
          : '복부 중심 긴장을 풀지 않고 등 상부부터 뒤통수까지 매트에 분절해 내려놓습니다';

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
      ptbDeg: -12,
      mannequinOffsetX,
      mannequinOffsetZ,
      mannequinPitchDeg,
      mannequinRollDeg: 0,
      lateralBendDeg: 0,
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
    ptbDeg: -12,
    mannequinOffsetX: round3(travelMeters * 0.88),
    mannequinOffsetZ: 0,
    mannequinPitchDeg: 0,
    mannequinRollDeg: 0,
    lateralBendDeg: 0,
    cueKo,
    camera: spec.camera,
  };
}

/** A literal supported setting, with no fallback or partial-code guesses. */
export function recordedSpringToken(rawSprings?: string): SpringToken | undefined {
  const text = (rawSprings ?? '').trim().toUpperCase();
  switch (text) {
    case '1Y':
    case '1B':
    case '1R':
    case '2R':
    case '3R':
      return text;
    default:
      return /^2R(?:\s+|\s*\+\s*)?1B$/.test(text) ? '2R1B' : undefined;
  }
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
let cachedSplitMergedAsset: ApparatusDynamicAsset | null = null;
const inflightSplitPromises = new Map<
  AtelierMotionViewApparatus,
  Promise<ApparatusDynamicAsset | null>
>();

function mergeApparatusDynamicAssets(
  base: ApparatusDynamicAsset | null,
  incoming: ApparatusDynamicAsset,
): ApparatusDynamicAsset {
  if (!base) return incoming;
  const mergedNodes = new Map(base.nodes);
  for (const [name, node] of incoming.nodes.entries()) {
    mergedNodes.set(name, node);
  }
  const mergedPivots = new Map(base.pivots);
  for (const [name, pivot] of incoming.pivots.entries()) {
    mergedPivots.set(name, pivot);
  }
  const mergedNodeNames = Array.from(mergedNodes.keys());
  let totalVertices = 0;
  let totalTriangles = 0;
  for (const node of mergedNodes.values()) {
    totalVertices += node.vertexCount;
    totalTriangles += node.triangleCount;
  }
  return {
    nodes: mergedNodes,
    nodeNames: mergedNodeNames,
    pivots: mergedPivots,
    totalVertices,
    totalTriangles,
  };
}

export function getCachedAtelierApparatusSuiteGlb(): ApparatusDynamicAsset | null {
  return cachedSuiteAsset ?? cachedSplitMergedAsset;
}

export function setCachedAtelierApparatusSuiteGlb(asset: ApparatusDynamicAsset | null): void {
  cachedSuiteAsset = asset;
  inflightSuitePromise = null;
  cachedSplitMergedAsset = null;
  inflightSplitPromises.clear();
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

export function hasLoadedApparatusInAsset(
  asset: ApparatusDynamicAsset | null,
  apparatus: AtelierMotionViewApparatus,
): boolean {
  if (!asset) return false;
  return asset.nodes.has(ATELIER_APPARATUS_PRIMARY_NODE[apparatus]);
}

/**
 * Lazy-loads the lightweight 1-draw-call split GLB for the requested apparatus and
 * progressively merges it into the in-memory asset cache, falling back seamlessly
 * to the full suite GLB if a split asset is unavailable or mocked out.
 */
export async function loadAtelierApparatusForView(
  apparatus: AtelierMotionViewApparatus,
  fetchImpl?: typeof fetch,
): Promise<ApparatusDynamicAsset | null> {
  if (cachedSuiteAsset) return cachedSuiteAsset;
  if (!fetchImpl && hasLoadedApparatusInAsset(cachedSplitMergedAsset, apparatus)) {
    return cachedSplitMergedAsset;
  }

  const isJsdom =
    !fetchImpl && typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
  if (isJsdom) return null;

  const fn = fetchImpl ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  if (!fn) return null;

  if (!fetchImpl) {
    const existing = inflightSplitPromises.get(apparatus);
    if (existing) return existing;
  }

  const splitUrl = ATELIER_SPLIT_APPARATUS_GLB_URLS[apparatus];
  const task = fn(splitUrl)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((buf) => {
      if (!buf) return null;
      const parsed = parseApparatusDynamicGlb(buf);
      if (!fetchImpl) {
        cachedSplitMergedAsset = mergeApparatusDynamicAssets(cachedSplitMergedAsset, parsed);
        return cachedSplitMergedAsset;
      }
      return parsed;
    })
    .catch(() => null)
    .then((loaded) => loaded ?? loadAtelierApparatusSuiteGlb(ATELIER_APPARATUS_SUITE_GLB_URL, fetchImpl))
    .finally(() => {
      if (!fetchImpl) {
        inflightSplitPromises.delete(apparatus);
      }
    });

  if (!fetchImpl) {
    inflightSplitPromises.set(apparatus, task);
  }
  return task;
}
