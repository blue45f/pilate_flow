/**
 * Recommends per-station (`1번 기구` ~ `4번 기구`) movement intensity layers (`easy | standard | hard`),
 * spring adjustments, and supportive prop setups from longitudinal non-medical group alignment observation history.
 */

import type { LayerMode } from '../types/pilates';
import {
  loadGroupObservationLocalHistory,
  type GroupSessionObservationReport,
} from './groupSessionSummaryNote';

export interface StationWorkbenchSetupRecommendation {
  readonly stationId: 'station-1' | 'station-2' | 'station-3' | 'station-4';
  readonly stationNumber: 1 | 2 | 3 | 4;
  readonly stationLabelKo: string;
  readonly recommendedLayer: LayerMode;
  readonly layerBadgeKo: string;
  readonly springHintKo: string;
  readonly propSetupKo: string;
  readonly latestBalanceScore: number | null;
  readonly deltaBalanceScore: number | null;
  readonly focusCueKo: string;
}

export interface GroupWorkbenchSetupBundle {
  readonly hasHistory: boolean;
  readonly latestSessionLabelKo: string;
  readonly overallAvgBalanceScore: number | null;
  readonly overallDeltaScore: number | null;
  readonly stations: readonly StationWorkbenchSetupRecommendation[];
  readonly oneLineStepMemoKo: string;
}

const CANONICAL_STATIONS = [
  { stationId: 'station-1', stationNumber: 1, stationLabelKo: '1번 기구' },
  { stationId: 'station-2', stationNumber: 2, stationLabelKo: '2번 기구' },
  { stationId: 'station-3', stationNumber: 3, stationLabelKo: '3번 기구' },
  { stationId: 'station-4', stationNumber: 4, stationLabelKo: '4번 기구' },
] as const;

export function buildGroupStationWorkbenchRecommendations(
  customReports?: readonly GroupSessionObservationReport[],
): GroupWorkbenchSetupBundle {
  const reports = customReports ?? loadGroupObservationLocalHistory();
  if (reports.length === 0) {
    const fallbackStations: StationWorkbenchSetupRecommendation[] = CANONICAL_STATIONS.map((st) => ({
      stationId: st.stationId,
      stationNumber: st.stationNumber,
      stationLabelKo: st.stationLabelKo,
      recommendedLayer: 'standard',
      layerBadgeKo: 'standard · 표준 진행',
      springHintKo: '기본 표준 스프링 (1R + 1B)',
      propSetupKo: '기본 논슬립 패드',
      latestBalanceScore: null,
      deltaBalanceScore: null,
      focusCueKo: '3-1-3초 호흡 리듬과 골반 수평 정렬 유지',
    }));
    return {
      hasHistory: false,
      latestSessionLabelKo: '저장된 그룹 관찰 기록 없음 · 표준 세팅 적용',
      overallAvgBalanceScore: null,
      overallDeltaScore: null,
      stations: fallbackStations,
      oneLineStepMemoKo: '[1~4번 기구 표준 세팅] 1R+1B 기본 스프링 · 3-1-3초 호흡 템포 유지',
    };
  }

  const sorted = [...reports].sort((a, b) => Date.parse(b.createdAtIso) - Date.parse(a.createdAtIso));
  const latest = sorted[0]!;
  const previous = sorted[1] ?? null;

  const overallDeltaScore =
    previous !== null
      ? Math.round((latest.overallAvgBalanceScore - previous.overallAvgBalanceScore) * 10) / 10
      : null;

  const stations: StationWorkbenchSetupRecommendation[] = CANONICAL_STATIONS.map((canon) => {
    const cur = latest.stations.find((s) => s.stationId === canon.stationId) ?? null;
    const prev = previous?.stations.find((s) => s.stationId === canon.stationId) ?? null;
    const score = cur ? Math.round(cur.avgBalanceScore * 10) / 10 : null;
    const delta =
      cur && prev ? Math.round((cur.avgBalanceScore - prev.avgBalanceScore) * 10) / 10 : null;
    const hipAsym = cur ? Math.abs(cur.avgHipSymmetryDeltaDeg) : 0;

    let recommendedLayer: LayerMode = 'standard';
    let layerBadgeKo = 'standard · 표준 진행';
    let springHintKo = '표준 스프링 (1R + 1B)';
    let propSetupKo = '기본 헤드레스트 · 논슬립 패드';

    if (score !== null && (score < 82 || hipAsym >= 3.2 || (delta !== null && delta <= -2.0))) {
      recommendedLayer = 'easy';
      layerBadgeKo = 'easy · 완화 템포';
      springHintKo = '보조 지지 스프링 (1B + 1Y · 복귀 저항 완화)';
      propSetupKo = '무릎 사이 미니볼 또는 골반 아래 시트 패드 보조';
    } else if (score !== null && score >= 91 && hipAsym <= 1.5 && (delta === null || delta >= 0)) {
      recommendedLayer = 'hard';
      layerBadgeKo = 'hard · 심화 제어';
      springHintKo = '정밀 코어 제어 스프링 (1R 단독 또는 가동범위 확장)';
      propSetupKo = '써클링 내전 피드백 추가 가능';
    }

    return {
      stationId: canon.stationId,
      stationNumber: canon.stationNumber,
      stationLabelKo: canon.stationLabelKo,
      recommendedLayer,
      layerBadgeKo,
      springHintKo,
      propSetupKo,
      latestBalanceScore: score,
      deltaBalanceScore: delta,
      focusCueKo: cur?.priorityTeachingPointKo ?? '골반 수평 및 3초 복귀 템포 관찰',
    };
  });

  const summaryTokens = stations
    .map((s) => `${s.stationLabelKo}:${s.recommendedLayer}(${s.springHintKo.split(' ')[0]})`)
    .join(' · ');

  return {
    hasHistory: true,
    latestSessionLabelKo: `${latest.createdAtKstLabel} · ${latest.exerciseNameKo}`,
    overallAvgBalanceScore: Math.round(latest.overallAvgBalanceScore * 10) / 10,
    overallDeltaScore,
    stations,
    oneLineStepMemoKo: `[기구별 맞춤 레이어] ${summaryTokens}`,
  };
}
