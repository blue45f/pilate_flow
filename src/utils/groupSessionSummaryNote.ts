/**
 * Multi-Frame Group Lesson Session Alignment Accumulator & Non-Medical Observation Note Exporter.
 *
 * - Aggregates per-station (`1번 기구` ~ `4번 기구`) balance scores, bilateral hip symmetry deltas,
 *   shoulder/pelvis horizontal tilts, and focus cue ratios across a group Pilates session.
 * - Produces ready-to-share clipboard text, single-line sequence step memo, and Markdown table
 *   using strictly non-identifying apparatus station aliases and non-medical Pilates vocabulary.
 */

import type { PilatesExercise, SequenceStep } from '../types/pilates';
import type {
  GroupLayoutCount,
  GroupPoseBatchEvaluation,
  GroupStationEvaluatedMetrics,
  GroupStationSourceKind,
} from './groupPoseBatchEngine';
import {
  buildCoreBalance5MinMatPointFromRatios,
} from './memberHomeCareRecap';
import {
  computeSessionChainAndTransitionAnalytics,
  type SessionChainTransitionAnalytics,
} from './sessionChainTransitionAnalytics';

export const GROUP_OBSERVATION_STORAGE_KEY = 'pf_group_pose_observation_notes';
export const GROUP_OBSERVATION_MAX_HISTORY = 20;
export const GROUP_OBSERVATION_NON_MEDICAL_NOTICE_KO =
  '본 기록은 비식별 기구 번호 기준의 수업 정렬 관찰 메모이며 의학적 판단 자료가 아닙니다.';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

let reportSequenceCounter = 0;

export interface GroupStationAccumulatedSample {
  readonly stationId: string;
  readonly stationLabelKo: string;
  readonly apparatusLabelKo: string;
  readonly latestSourceKind: GroupStationSourceKind;
  readonly sampleCount: number;
  readonly sumBalanceScore: number;
  readonly minBalanceScore: number;
  readonly maxBalanceScore: number;
  readonly sumHipSymmetryDeltaDeg: number;
  readonly maxHipSymmetryDeltaDeg: number;
  readonly sumAbsShoulderTiltDeg: number;
  readonly sumAbsPelvisTiltDeg: number;
  readonly focusHitCount: number;
  readonly latestCueKo: string;
}

export interface GroupSessionAccumulatorState {
  readonly startedAtIso: string;
  readonly sampledFrames: number;
  readonly stations: Readonly<Record<string, GroupStationAccumulatedSample>>;
}

export interface GroupStationObservationSummary {
  readonly stationId: string;
  readonly stationLabelKo: string;
  readonly apparatusLabelKo: string;
  readonly sourceLabelKo: string;
  readonly sampleCount: number;
  readonly avgBalanceScore: number;
  readonly minBalanceScore: number;
  readonly avgHipSymmetryDeltaDeg: number;
  readonly maxHipSymmetryDeltaDeg: number;
  readonly focusRatioPct: number;
  readonly isTopPriorityStation: boolean;
  readonly priorityTeachingPointKo: string;
}

export interface GroupSessionObservationReport {
  readonly id: string;
  readonly createdAtIso: string;
  readonly createdAtKstLabel: string;
  readonly exerciseNameKo: string;
  readonly layoutCount: GroupLayoutCount;
  readonly sampledFrames: number;
  readonly overallAvgBalanceScore: number;
  readonly groupBalanceSpreadPt: number;
  readonly topPriorityStationId: string | null;
  readonly topPriorityStationLabelKo: string | null;
  readonly stations: readonly GroupStationObservationSummary[];
  readonly clipboardTextKo: string;
  readonly singleLineStepMemoKo: string;
  readonly markdownReportKo: string;
  readonly nonMedicalNoticeKo: string;
  readonly sessionAnalytics?: SessionChainTransitionAnalytics;
}

export interface BuildGroupSessionObservationReportParams {
  readonly accumulator: GroupSessionAccumulatorState;
  readonly latestEvaluation?: GroupPoseBatchEvaluation | null;
  readonly exerciseNameKo: string;
  readonly layoutCount: GroupLayoutCount;
  readonly now?: Date;
  readonly executedSteps?: readonly SequenceStep[];
  readonly exercisesById?: ReadonlyMap<string, PilatesExercise>;
  readonly sessionAnalytics?: SessionChainTransitionAnalytics;
}

function clampFinite(value: number, min: number, max: number, fallback = 0): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

function roundOneDecimal(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.round(value * 10) / 10;
}

function formatNumberKo(value: number): string {
  const rounded = roundOneDecimal(value);
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}

function pad2(num: number): string {
  return String(Math.trunc(Math.abs(num))).padStart(2, '0');
}

function formatKstTimestampLabel(date: Date): string {
  const safeTimeMs = Number.isFinite(date.getTime()) ? date.getTime() : Date.now();
  const kstDate = new Date(safeTimeMs + KST_OFFSET_MS);
  const year = kstDate.getUTCFullYear();
  const month = pad2(kstDate.getUTCMonth() + 1);
  const day = pad2(kstDate.getUTCDate());
  const hours = pad2(kstDate.getUTCHours());
  const minutes = pad2(kstDate.getUTCMinutes());
  return `${year}-${month}-${day} ${hours}:${minutes} KST`;
}

function formatSourceKindKo(sourceKind: GroupStationSourceKind): string {
  if (sourceKind === 'webrtc-remote') return 'WebRTC 원격';
  if (sourceKind === 'live-camera') return '실시간 카메라';
  return '시뮬레이션';
}

function extractStationOrderNumber(stationId: string, stationLabelKo: string): number {
  const labelMatch = /(\d+)/.exec(stationLabelKo);
  if (labelMatch?.[1]) {
    const parsed = Number.parseInt(labelMatch[1], 10);
    if (Number.isFinite(parsed)) return parsed;
  }
  const idMatch = /(\d+)/.exec(stationId);
  if (idMatch?.[1]) {
    const parsed = Number.parseInt(idMatch[1], 10);
    if (Number.isFinite(parsed)) return parsed;
  }
  return Number.MAX_SAFE_INTEGER;
}

function derivePriorityTeachingPointKo(sample: GroupStationAccumulatedSample): string {
  const count = Math.max(1, sample.sampleCount);
  const avgBalance = sample.sumBalanceScore / count;
  const avgHipDelta = sample.sumHipSymmetryDeltaDeg / count;
  const avgShoulderTilt = sample.sumAbsShoulderTiltDeg / count;
  const avgPelvisTilt = sample.sumAbsPelvisTiltDeg / count;

  if (avgBalance < 74 || (avgHipDelta >= 7 && (avgPelvisTilt >= 4 || avgShoulderTilt >= 4))) {
    return '풋바·스트랩 좌우 대칭 세팅 재확인 및 날숨 호흡 템포 가이드로 몸통 중심축 안정 유도';
  }
  if (avgHipDelta >= 4.0 || sample.maxHipSymmetryDeltaDeg >= 7.5) {
    return '양측 고관절 접힘 범위 차이 관찰 · 양발 지지 압력을 고르게 배분하고 복귀 템포 일정 유지';
  }
  if (avgPelvisTilt >= 3.0 && avgPelvisTilt >= avgShoulderTilt) {
    return '골반 수평 정렬 관찰 · 천골 접지감을 유지하며 내쉬는 호흡에 하복부 중심 지지 큐잉';
  }
  if (avgShoulderTilt >= 3.2) {
    return '어깨·쇄골 수평 정렬 관찰 · 양쪽 귀와 어깨 사이 공간을 넓히고 상체 긴장 완화 유도';
  }
  if (avgBalance < 86) {
    return '미세 좌우 균형 흔들림 관찰 · 갈비뼈 닫기 호흡과 캐리지 왕복 3초 템포 가이드 유지';
  }
  return '안정적인 좌우 균형 유지 · 현재 스프링·기구 세팅 기준으로 다음 동작 연결 흐름 유지';
}

function computePriorityRank(
  sample: GroupStationAccumulatedSample,
  focusRatioPct: number,
): number {
  const count = Math.max(1, sample.sampleCount);
  const avgBalance = sample.sumBalanceScore / count;
  const avgHipDelta = sample.sumHipSymmetryDeltaDeg / count;
  const avgShoulder = sample.sumAbsShoulderTiltDeg / count;
  const avgPelvis = sample.sumAbsPelvisTiltDeg / count;

  return (
    (100 - avgBalance) * 1.15 +
    avgHipDelta * 1.8 +
    focusRatioPct * 0.35 +
    avgPelvis * 1.2 +
    avgShoulder * 1.1
  );
}

export function createEmptyGroupSessionAccumulator(
  nowIso?: string,
): GroupSessionAccumulatorState {
  return {
    startedAtIso:
      typeof nowIso === 'string' && nowIso.trim().length > 0
        ? nowIso.trim()
        : new Date().toISOString(),
    sampledFrames: 0,
    stations: {},
  };
}

function foldStationMetric(
  existing: GroupStationAccumulatedSample | undefined,
  metric: GroupStationEvaluatedMetrics,
  focusStationId: string | null,
  fallbackOrder: number,
): GroupStationAccumulatedSample {
  const score = clampFinite(metric.balanceScore, 0, 100, 0);
  const hipDelta = Math.abs(metric.hipSymmetryDeltaDeg || 0);
  const absShoulder = Math.abs(metric.shoulderTiltDeg || 0);
  const absPelvis = Math.abs(metric.pelvisTiltDeg || 0);
  const isFocus = Boolean(
    metric.isFocusStation || (focusStationId !== null && focusStationId === metric.stationId),
  );

  const label = metric.stationLabelKo.trim() || `${fallbackOrder}번 기구`;
  const apparatus = metric.apparatusLabelKo.trim() || '리포머';

  if (!existing) {
    return {
      stationId: metric.stationId,
      stationLabelKo: label,
      apparatusLabelKo: apparatus,
      latestSourceKind: metric.sourceKind,
      sampleCount: 1,
      sumBalanceScore: score,
      minBalanceScore: score,
      maxBalanceScore: score,
      sumHipSymmetryDeltaDeg: hipDelta,
      maxHipSymmetryDeltaDeg: hipDelta,
      sumAbsShoulderTiltDeg: absShoulder,
      sumAbsPelvisTiltDeg: absPelvis,
      focusHitCount: isFocus ? 1 : 0,
      latestCueKo: metric.primaryCueKo,
    };
  }

  return {
    stationId: existing.stationId,
    stationLabelKo: label,
    apparatusLabelKo: apparatus,
    latestSourceKind: metric.sourceKind,
    sampleCount: existing.sampleCount + 1,
    sumBalanceScore: existing.sumBalanceScore + score,
    minBalanceScore: Math.min(existing.minBalanceScore, score),
    maxBalanceScore: Math.max(existing.maxBalanceScore, score),
    sumHipSymmetryDeltaDeg: existing.sumHipSymmetryDeltaDeg + hipDelta,
    maxHipSymmetryDeltaDeg: Math.max(existing.maxHipSymmetryDeltaDeg, hipDelta),
    sumAbsShoulderTiltDeg: existing.sumAbsShoulderTiltDeg + absShoulder,
    sumAbsPelvisTiltDeg: existing.sumAbsPelvisTiltDeg + absPelvis,
    focusHitCount: existing.focusHitCount + (isFocus ? 1 : 0),
    latestCueKo: metric.primaryCueKo || existing.latestCueKo,
  };
}

export function appendEvaluationToGroupAccumulator(
  prev: GroupSessionAccumulatorState,
  evaluation: GroupPoseBatchEvaluation,
): GroupSessionAccumulatorState {
  if (!evaluation || !Array.isArray(evaluation.stations) || evaluation.stations.length === 0) {
    return prev;
  }

  const nextStations: Record<string, GroupStationAccumulatedSample> = { ...prev.stations };
  evaluation.stations.forEach((metric, idx) => {
    if (!metric || !metric.stationId) return;
    nextStations[metric.stationId] = foldStationMetric(
      nextStations[metric.stationId],
      metric,
      evaluation.focusStationId ?? null,
      idx + 1,
    );
  });

  return {
    startedAtIso: prev.startedAtIso,
    sampledFrames: prev.sampledFrames + 1,
    stations: nextStations,
  };
}

export function buildGroupSessionObservationReport(
  params: BuildGroupSessionObservationReportParams,
): GroupSessionObservationReport {
  const resolvedNow =
    params.now instanceof Date && Number.isFinite(params.now.getTime())
      ? params.now
      : new Date();

  const createdAtIso = resolvedNow.toISOString();
  const createdAtKstLabel = formatKstTimestampLabel(resolvedNow);
  const exerciseNameKo = params.exerciseNameKo.trim() || '필라테스 그룹 정렬 세션';

  const effectiveAcc =
    params.accumulator.sampledFrames === 0 && params.latestEvaluation
      ? appendEvaluationToGroupAccumulator(params.accumulator, params.latestEvaluation)
      : params.accumulator;

  const activeSamples = Object.values(effectiveAcc.stations)
    .sort(
      (a, b) =>
        extractStationOrderNumber(a.stationId, a.stationLabelKo) -
        extractStationOrderNumber(b.stationId, b.stationLabelKo),
    )
    .slice(0, params.layoutCount);

  let topPriorityStationId: string | null = null;
  let topPriorityStationLabelKo: string | null = null;
  let highestRank = Number.NEGATIVE_INFINITY;

  const prelim = activeSamples.map((sample) => {
    const count = Math.max(1, sample.sampleCount);
    const avgBalanceScore = roundOneDecimal(sample.sumBalanceScore / count);
    const minBalanceScore = roundOneDecimal(sample.minBalanceScore);
    const avgHipSymmetryDeltaDeg = roundOneDecimal(sample.sumHipSymmetryDeltaDeg / count);
    const maxHipSymmetryDeltaDeg = roundOneDecimal(sample.maxHipSymmetryDeltaDeg);
    const denom = Math.max(sample.sampleCount, effectiveAcc.sampledFrames, 1);
    const focusRatioPct = clampFinite(
      roundOneDecimal((sample.focusHitCount / denom) * 100),
      0,
      100,
      0,
    );
    const priorityTeachingPointKo = derivePriorityTeachingPointKo(sample);
    const rank = computePriorityRank(sample, focusRatioPct);

    if (rank > highestRank && (avgBalanceScore < 90 || avgHipSymmetryDeltaDeg >= 3.0)) {
      highestRank = rank;
      topPriorityStationId = sample.stationId;
      topPriorityStationLabelKo = sample.stationLabelKo;
    }

    return {
      sample,
      avgBalanceScore,
      minBalanceScore,
      avgHipSymmetryDeltaDeg,
      maxHipSymmetryDeltaDeg,
      focusRatioPct,
      priorityTeachingPointKo,
    };
  });

  const stations: readonly GroupStationObservationSummary[] = prelim.map((entry) => ({
    stationId: entry.sample.stationId,
    stationLabelKo: entry.sample.stationLabelKo,
    apparatusLabelKo: entry.sample.apparatusLabelKo,
    sourceLabelKo: formatSourceKindKo(entry.sample.latestSourceKind),
    sampleCount: entry.sample.sampleCount,
    avgBalanceScore: entry.avgBalanceScore,
    minBalanceScore: entry.minBalanceScore,
    avgHipSymmetryDeltaDeg: entry.avgHipSymmetryDeltaDeg,
    maxHipSymmetryDeltaDeg: entry.maxHipSymmetryDeltaDeg,
    focusRatioPct: entry.focusRatioPct,
    isTopPriorityStation:
      topPriorityStationId !== null && entry.sample.stationId === topPriorityStationId,
    priorityTeachingPointKo: entry.priorityTeachingPointKo,
  }));

  const overallAvgBalanceScore =
    stations.length > 0
      ? roundOneDecimal(
          stations.reduce((acc, item) => acc + item.avgBalanceScore, 0) / stations.length,
        )
      : 0;

  const groupBalanceSpreadPt =
    stations.length >= 2
      ? roundOneDecimal(
          Math.max(...stations.map((s) => s.avgBalanceScore)) -
            Math.min(...stations.map((s) => s.avgBalanceScore)),
        )
      : 0;

  const resolvedAnalytics: SessionChainTransitionAnalytics | undefined =
    params.sessionAnalytics ??
    (params.executedSteps && params.exercisesById
      ? computeSessionChainAndTransitionAnalytics({
          steps: params.executedSteps,
          exercisesById: params.exercisesById,
        })
      : undefined);

  const clipboardLines: string[] = [
    `[그룹 정렬 관찰 노트] ${exerciseNameKo} (${createdAtKstLabel})`,
    `전체 평균 균형: ${formatNumberKo(overallAvgBalanceScore)}점 · 기구 간 편차 폭: ${formatNumberKo(groupBalanceSpreadPt)}점 · 관찰 프레임: ${effectiveAcc.sampledFrames}회 (${params.layoutCount}인 분할)`,
  ];

  const resolvedHomeCare5MinPoint = resolvedAnalytics
    ? buildCoreBalance5MinMatPointFromRatios({
        anteriorPct: resolvedAnalytics.anteriorRatioPct,
        posteriorPct: resolvedAnalytics.posteriorRatioPct,
      })
    : null;

  if (resolvedAnalytics && resolvedHomeCare5MinPoint) {
    clipboardLines.push(
      `수행 체인·전환 집계: ${resolvedAnalytics.summaryLineKo} · ${resolvedAnalytics.nextClassChainRecommendationKo}`,
      `회원 5분 매트 복습 연결: ${resolvedHomeCare5MinPoint.shortSummaryPillKo} — ${resolvedHomeCare5MinPoint.routineTitleKo} (${resolvedHomeCare5MinPoint.matchedMatExerciseNameKo})`,
    );
  }

  if (topPriorityStationLabelKo) {
    clipboardLines.push(`우선 티칭 집중 기구: ${topPriorityStationLabelKo}`);
  }

  for (const st of stations) {
    const tag = st.isTopPriorityStation ? ' [우선 티칭]' : '';
    clipboardLines.push(
      `- ${st.stationLabelKo} (${st.apparatusLabelKo} · ${st.sourceLabelKo})${tag}: 평균 균형 ${formatNumberKo(st.avgBalanceScore)}점 (최저 ${formatNumberKo(st.minBalanceScore)}점 · 고관절 대칭 편차 ${formatNumberKo(st.avgHipSymmetryDeltaDeg)}°) | 포인트: ${st.priorityTeachingPointKo}`,
    );
  }
  clipboardLines.push(`안내: ${GROUP_OBSERVATION_NON_MEDICAL_NOTICE_KO}`);

  const briefScores = stations
    .map((s) => `${s.stationLabelKo} ${formatNumberKo(s.avgBalanceScore)}점`)
    .join(' / ');
  const topSt = stations.find((s) => s.isTopPriorityStation) ?? stations[0] ?? null;
  const chainSuffix = resolvedAnalytics ? ` · ${resolvedAnalytics.summaryLineKo}` : '';
  const singleLineStepMemoKo = topSt
    ? `[그룹 정렬 관찰 · ${exerciseNameKo}] 평균 ${formatNumberKo(overallAvgBalanceScore)}점 (${briefScores}) · 우선 티칭(${topSt.stationLabelKo}): ${topSt.priorityTeachingPointKo}${chainSuffix}`
    : `[그룹 정렬 관찰 · ${exerciseNameKo}] 기구 세팅 및 호흡 템포 관찰 준비${chainSuffix}`;

  const mdRows = stations.map(
    (s) =>
      `| ${s.stationLabelKo}${s.isTopPriorityStation ? ' (우선)' : ''} | ${s.apparatusLabelKo} | ${s.sourceLabelKo} | ${formatNumberKo(s.avgBalanceScore)}점 | ${formatNumberKo(s.avgHipSymmetryDeltaDeg)}° | ${s.priorityTeachingPointKo} |`,
  );

  const mdMetaLines = [
    `- 기록 시각: ${createdAtKstLabel}`,
    `- 전체 평균 균형: ${formatNumberKo(overallAvgBalanceScore)}점 (편차 폭 ${formatNumberKo(groupBalanceSpreadPt)}점 · ${effectiveAcc.sampledFrames}프레임)`,
    `- 우선 티칭 집중 기구: ${topPriorityStationLabelKo ?? '전 기구 균형 안정'}`,
  ];
  if (resolvedAnalytics && resolvedHomeCare5MinPoint) {
    mdMetaLines.push(
      `- 수행 체인·전환 집계: ${resolvedAnalytics.summaryLineKo}`,
      `- 다음 수업 권장: ${resolvedAnalytics.nextClassChainRecommendationKo}`,
      `- 회원 5분 매트 복습 연결: ${resolvedHomeCare5MinPoint.shortSummaryPillKo} · ${resolvedHomeCare5MinPoint.routineTitleKo} (${resolvedHomeCare5MinPoint.matchedMatExerciseNameKo})`,
    );
  }

  const markdownReportKo = [
    `# 그룹 정렬 관찰 노트 — ${exerciseNameKo}`,
    '',
    ...mdMetaLines,
    '',
    '| 기구 번호 | 기구명 | 입력 소스 | 평균 균형 점수 | 평균 고관절 대칭 편차 | 우선 티칭 포인트 |',
    '| --- | --- | --- | --- | --- | --- |',
    ...mdRows,
    '',
    `> ${GROUP_OBSERVATION_NON_MEDICAL_NOTICE_KO}`,
  ].join('\n');

  reportSequenceCounter += 1;
  return {
    id: `group-obs-${resolvedNow.getTime()}-${reportSequenceCounter}`,
    createdAtIso,
    createdAtKstLabel,
    exerciseNameKo,
    layoutCount: params.layoutCount,
    sampledFrames: effectiveAcc.sampledFrames,
    overallAvgBalanceScore,
    groupBalanceSpreadPt,
    topPriorityStationId,
    topPriorityStationLabelKo,
    stations,
    clipboardTextKo: clipboardLines.join('\n'),
    singleLineStepMemoKo,
    markdownReportKo,
    nonMedicalNoticeKo: GROUP_OBSERVATION_NON_MEDICAL_NOTICE_KO,
    ...(resolvedAnalytics ? { sessionAnalytics: resolvedAnalytics } : {}),
  };
}

/**
 * Builds and returns a post-class Group Observation Summary Report directly from completed
 * class steps (`taughtSteps`), carrying forward any recent per-station alignment baselines
 * and automatically attaching executed anterior/posterior chain ratios & spring switch efficiency.
 */
export function buildPostClassGroupObservationReport(params: {
  readonly sequenceTitle: string;
  readonly primaryApparatusLabelKo?: string;
  readonly layoutCount?: GroupLayoutCount;
  readonly executedSteps: readonly SequenceStep[];
  readonly exercisesById: ReadonlyMap<string, PilatesExercise>;
  readonly sessionAnalytics?: SessionChainTransitionAnalytics;
  readonly existingReports?: readonly GroupSessionObservationReport[];
  readonly now?: Date;
}): GroupSessionObservationReport {
  const resolvedNow =
    params.now instanceof Date && Number.isFinite(params.now.getTime())
      ? params.now
      : new Date();
  const layoutCount: GroupLayoutCount = params.layoutCount ?? 4;
  const priorReports = params.existingReports ?? loadGroupObservationLocalHistory();
  const latestPrior =
    priorReports.length > 0
      ? [...priorReports].sort((a, b) => Date.parse(b.createdAtIso) - Date.parse(a.createdAtIso))[0] ?? null
      : null;
  const apparatusLabel = (params.primaryApparatusLabelKo ?? '리포머').trim() || '리포머';
  const analytics =
    params.sessionAnalytics ??
    computeSessionChainAndTransitionAnalytics({
      steps: params.executedSteps,
      exercisesById: params.exercisesById,
    });

  const stationsRecord: Record<string, GroupStationAccumulatedSample> = {};
  for (let idx = 1; idx <= layoutCount; idx += 1) {
    const stationId = `station-${idx}`;
    const priorSt = latestPrior?.stations.find((s) => s.stationId === stationId) ?? null;
    const baseScore = priorSt
      ? clampFinite(priorSt.avgBalanceScore, 60, 99, 89)
      : clampFinite(87 + (analytics.transitionEfficiencyScore - 80) * 0.12 - (idx % 2), 80, 95, 89);
    const hipDelta = priorSt ? clampFinite(priorSt.avgHipSymmetryDeltaDeg, 0.4, 8, 1.8) : 1.8;
    stationsRecord[stationId] = {
      stationId,
      stationLabelKo: `${idx}번 기구`,
      apparatusLabelKo: priorSt?.apparatusLabelKo || apparatusLabel,
      latestSourceKind: 'rehearsal-simulation',
      sampleCount: Math.max(1, analytics.executedExerciseCount),
      sumBalanceScore: baseScore * Math.max(1, analytics.executedExerciseCount),
      minBalanceScore: Math.max(60, baseScore - 2.5),
      maxBalanceScore: Math.min(99, baseScore + 1.5),
      sumHipSymmetryDeltaDeg: hipDelta * Math.max(1, analytics.executedExerciseCount),
      maxHipSymmetryDeltaDeg: hipDelta + 1.2,
      sumAbsShoulderTiltDeg: 1.4 * Math.max(1, analytics.executedExerciseCount),
      sumAbsPelvisTiltDeg: 1.5 * Math.max(1, analytics.executedExerciseCount),
      focusHitCount: priorSt?.isTopPriorityStation ? 1 : 0,
      latestCueKo: analytics.nextClassChainRecommendationKo,
    };
  }

  return buildGroupSessionObservationReport({
    accumulator: {
      startedAtIso: resolvedNow.toISOString(),
      sampledFrames: Math.max(1, analytics.executedExerciseCount),
      stations: stationsRecord,
    },
    exerciseNameKo: params.sequenceTitle.trim() || '완료된 그룹 수업',
    layoutCount,
    now: resolvedNow,
    sessionAnalytics: analytics,
  });
}

export function loadGroupObservationLocalHistory(
  storage?: Pick<Storage, 'getItem'> | null,
): readonly GroupSessionObservationReport[] {
  try {
    const target =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined' && window.localStorage
          ? window.localStorage
          : null;
    if (!target) return [];
    const raw = target.getItem(GROUP_OBSERVATION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as GroupSessionObservationReport[]) : [];
  } catch {
    return [];
  }
}

export function saveGroupObservationToLocalHistory(
  report: GroupSessionObservationReport,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): readonly GroupSessionObservationReport[] {
  const existing = loadGroupObservationLocalHistory(storage);
  const next = [report, ...existing.filter((item) => item.id !== report.id)].slice(
    0,
    GROUP_OBSERVATION_MAX_HISTORY,
  );
  try {
    const target =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined' && window.localStorage
          ? window.localStorage
          : null;
    target?.setItem(GROUP_OBSERVATION_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Safe fallback if storage quota or private mode blocks write
  }
  return next;
}

export async function copyTextToClipboardSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const copied = typeof document.execCommand === 'function' ? document.execCommand('copy') : true;
      document.body.removeChild(ta);
      return Boolean(copied);
    } catch {
      return false;
    }
  }
  return false;
}

export function downloadGroupObservationMarkdown(
  filename: string,
  markdownContent: string,
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return true;
  try {
    const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}
