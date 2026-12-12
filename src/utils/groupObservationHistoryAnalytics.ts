/**
 * Group Observation Note History Filter & Session-over-Session Balance Delta Engine.
 *
 * Powers ClassBinderView's history tab so instructors can review saved non-medical
 * group alignment observation notes filtered by KST date and apparatus slot (`1번 기구` ~ `4번 기구`),
 * compare average balance score and hip symmetry changes against each station's prior session,
 * and inject priority teaching cues directly into the active Workbench class draft.
 */

import type {
  GroupSessionObservationReport,
  GroupStationObservationSummary,
} from './groupSessionSummaryNote';

export type StationFilterOption =
  | 'all'
  | 'station-1'
  | 'station-2'
  | 'station-3'
  | 'station-4';

export type BalanceTrendDirection = 'improved' | 'steady' | 'focus-needed' | 'first-session';

export interface StationBalanceDeltaComparison {
  readonly stationId: string;
  readonly stationLabelKo: string;
  readonly apparatusLabelKo: string;
  readonly currentAvgBalanceScore: number;
  readonly previousAvgBalanceScore: number | null;
  readonly deltaBalanceScore: number | null;
  readonly currentHipSymmetryDeltaDeg: number;
  readonly previousHipSymmetryDeltaDeg: number | null;
  readonly deltaHipSymmetryDeg: number | null;
  readonly trend: BalanceTrendDirection;
  readonly trendBadgeKo: string;
  readonly priorityTeachingPointKo: string;
  readonly isTopPriorityStation: boolean;
}

export interface EnrichedGroupObservationHistoryEntry {
  readonly report: GroupSessionObservationReport;
  readonly kstDateKey: string;
  readonly previousReportId: string | null;
  readonly previousCreatedAtKstLabel: string | null;
  readonly deltaOverallAvgBalanceScore: number | null;
  readonly overallTrend: BalanceTrendDirection;
  readonly overallTrendBadgeKo: string;
  readonly stationComparisons: readonly StationBalanceDeltaComparison[];
}

export interface StationLongitudinalSummary {
  readonly stationId: string;
  readonly stationLabelKo: string;
  readonly sessionCount: number;
  readonly latestAvgBalanceScore: number;
  readonly earliestAvgBalanceScore: number;
  readonly cumulativeDeltaScore: number;
  readonly meanBalanceScore: number;
}

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function roundOneDecimal(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10) / 10;
}

export function extractKstDateKey(
  report: Pick<GroupSessionObservationReport, 'createdAtKstLabel' | 'createdAtIso'>,
): string {
  const labelMatch = /^(\d{4}-\d{2}-\d{2})/.exec((report.createdAtKstLabel ?? '').trim());
  if (labelMatch && labelMatch[1]) {
    return labelMatch[1];
  }
  const parsedMs = Date.parse(report.createdAtIso);
  if (Number.isFinite(parsedMs)) {
    const kst = new Date(parsedMs + KST_OFFSET_MS);
    const y = kst.getUTCFullYear();
    const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
    const d = String(kst.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return '날짜 미상';
}

function classifyBalanceDelta(delta: number | null): {
  readonly trend: BalanceTrendDirection;
  readonly badgeKo: string;
} {
  if (delta === null) {
    return { trend: 'first-session', badgeKo: '첫 관찰 기준점' };
  }
  if (delta >= 1.5) {
    return { trend: 'improved', badgeKo: `이전 대비 +${delta.toFixed(1)}점 안정` };
  }
  if (delta <= -1.5) {
    return { trend: 'focus-needed', badgeKo: `이전 대비 ${delta.toFixed(1)}점 집중 관찰` };
  }
  const signed = delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1);
  return { trend: 'steady', badgeKo: `균형 흐름 유지 (${signed}점)` };
}

export function buildGroupObservationComparisonTimeline(
  reports: readonly GroupSessionObservationReport[],
  filters?: {
    readonly kstDate?: string | 'all';
    readonly stationId?: StationFilterOption;
  },
): {
  readonly availableDates: readonly string[];
  readonly entries: readonly EnrichedGroupObservationHistoryEntry[];
  readonly stationSummaries: readonly StationLongitudinalSummary[];
} {
  const chronological = [...reports].sort((a, b) => {
    const ta = Date.parse(a.createdAtIso);
    const tb = Date.parse(b.createdAtIso);
    if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) {
      return ta - tb;
    }
    return a.id.localeCompare(b.id);
  });

  const dateSet = new Set<string>();
  const lastSeenStationById = new Map<string, GroupStationObservationSummary>();
  const longitudinalBuckets = new Map<string, { labelKo: string; scores: number[] }>();
  let previousReport: GroupSessionObservationReport | null = null;

  const enrichedChronological: EnrichedGroupObservationHistoryEntry[] = [];

  for (const report of chronological) {
    const kstDateKey = extractKstDateKey(report);
    dateSet.add(kstDateKey);

    const deltaOverall =
      previousReport !== null
        ? roundOneDecimal(report.overallAvgBalanceScore - previousReport.overallAvgBalanceScore)
        : null;
    const overallClass = classifyBalanceDelta(deltaOverall);

    const stationComparisons: StationBalanceDeltaComparison[] = report.stations.map((st) => {
      const prevStation = lastSeenStationById.get(st.stationId) ?? null;
      const deltaScore =
        prevStation !== null
          ? roundOneDecimal(st.avgBalanceScore - prevStation.avgBalanceScore)
          : null;
      const deltaHip =
        prevStation !== null
          ? roundOneDecimal(st.avgHipSymmetryDeltaDeg - prevStation.avgHipSymmetryDeltaDeg)
          : null;
      const trendMeta = classifyBalanceDelta(deltaScore);

      lastSeenStationById.set(st.stationId, st);

      const bucket = longitudinalBuckets.get(st.stationId) ?? {
        labelKo: st.stationLabelKo,
        scores: [],
      };
      bucket.scores.push(st.avgBalanceScore);
      longitudinalBuckets.set(st.stationId, bucket);

      return {
        stationId: st.stationId,
        stationLabelKo: st.stationLabelKo,
        apparatusLabelKo: st.apparatusLabelKo,
        currentAvgBalanceScore: st.avgBalanceScore,
        previousAvgBalanceScore: prevStation ? prevStation.avgBalanceScore : null,
        deltaBalanceScore: deltaScore,
        currentHipSymmetryDeltaDeg: st.avgHipSymmetryDeltaDeg,
        previousHipSymmetryDeltaDeg: prevStation ? prevStation.avgHipSymmetryDeltaDeg : null,
        deltaHipSymmetryDeg: deltaHip,
        trend: trendMeta.trend,
        trendBadgeKo: trendMeta.badgeKo,
        priorityTeachingPointKo: st.priorityTeachingPointKo,
        isTopPriorityStation: st.isTopPriorityStation,
      };
    });

    enrichedChronological.push({
      report,
      kstDateKey,
      previousReportId: previousReport ? previousReport.id : null,
      previousCreatedAtKstLabel: previousReport ? previousReport.createdAtKstLabel : null,
      deltaOverallAvgBalanceScore: deltaOverall,
      overallTrend: overallClass.trend,
      overallTrendBadgeKo: overallClass.badgeKo,
      stationComparisons,
    });

    previousReport = report;
  }

  const targetDate = filters?.kstDate ?? 'all';
  const targetStation = filters?.stationId ?? 'all';

  const filteredNewestFirst = enrichedChronological
    .reverse()
    .filter((entry) => (targetDate === 'all' ? true : entry.kstDateKey === targetDate))
    .filter((entry) =>
      targetStation === 'all'
        ? true
        : entry.stationComparisons.some((st) => st.stationId === targetStation),
    )
    .map((entry) =>
      targetStation === 'all'
        ? entry
        : {
            ...entry,
            stationComparisons: entry.stationComparisons.filter(
              (st) => st.stationId === targetStation,
            ),
          },
    );

  const stationSummaries: StationLongitudinalSummary[] = Array.from(
    longitudinalBuckets.entries(),
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([stationId, bucket]) => {
      const first = bucket.scores[0] ?? 0;
      const last = bucket.scores[bucket.scores.length - 1] ?? 0;
      const sum = bucket.scores.reduce((acc, v) => acc + v, 0);
      return {
        stationId,
        stationLabelKo: bucket.labelKo,
        sessionCount: bucket.scores.length,
        latestAvgBalanceScore: roundOneDecimal(last),
        earliestAvgBalanceScore: roundOneDecimal(first),
        cumulativeDeltaScore: roundOneDecimal(last - first),
        meanBalanceScore:
          bucket.scores.length > 0 ? roundOneDecimal(sum / bucket.scores.length) : 0,
      };
    });

  const availableDates = Array.from(dateSet).sort((a, b) => b.localeCompare(a));

  return {
    availableDates,
    entries: filteredNewestFirst,
    stationSummaries,
  };
}
