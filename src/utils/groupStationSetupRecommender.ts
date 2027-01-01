/**
 * Recommends per-station (`1번 기구` ~ `4번 기구`) movement intensity layers (`easy | standard | hard`),
 * spring adjustments, and supportive prop setups from longitudinal non-medical group alignment observation history.
 */

import { EQUIPMENT_OPTION_BY_ID } from '../data/equipmentCatalog';
import { studioSetup } from '../features/exerciseTheory/equipment';
import type { ApparatusType, LayerMode, PilatesExercise, SequenceStep } from '../types/pilates';
import {
  loadGroupObservationLocalHistory,
  type GroupSessionObservationReport,
} from './groupSessionSummaryNote';
import { classifyExerciseMuscleChains } from './pilatesKinesiologyIntelligence';
import { isRestStep } from './sequenceEngine';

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
  readonly latestChainRatioLabelKo: string | null;
  readonly latestTransitionEfficiencyScore: number | null;
  readonly nextClassCarryoverRecommendationKo: string | null;
  readonly carryoverDeficitChain: 'posterior' | 'anterior' | null;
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
      latestChainRatioLabelKo: null,
      latestTransitionEfficiencyScore: null,
      nextClassCarryoverRecommendationKo: null,
      carryoverDeficitChain: null,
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

  const latestAnalytics = latest.sessionAnalytics ?? null;
  const carryoverDeficitChain: 'posterior' | 'anterior' | null =
    latestAnalytics?.chainBalanceFocus === 'anterior-dominant'
      ? 'posterior'
      : latestAnalytics?.chainBalanceFocus === 'posterior-dominant'
        ? 'anterior'
        : null;
  return {
    hasHistory: true,
    latestSessionLabelKo: `${latest.createdAtKstLabel} · ${latest.exerciseNameKo}`,
    overallAvgBalanceScore: Math.round(latest.overallAvgBalanceScore * 10) / 10,
    overallDeltaScore,
    latestChainRatioLabelKo: latestAnalytics ? latestAnalytics.chainBalanceLabelKo : null,
    latestTransitionEfficiencyScore: latestAnalytics
      ? latestAnalytics.transitionEfficiencyScore
      : null,
    nextClassCarryoverRecommendationKo: latestAnalytics
      ? latestAnalytics.nextClassChainRecommendationKo
      : null,
    carryoverDeficitChain,
    stations,
    oneLineStepMemoKo: latestAnalytics
      ? `[기구별 맞춤 레이어] ${summaryTokens} · 직전 ${latestAnalytics.summaryLineKo}`
      : `[기구별 맞춤 레이어] ${summaryTokens}`,
  };
}

export interface GroupStationJointReorderPlan {
  readonly canOptimize: boolean;
  readonly beforeApparatusSwitches: number;
  readonly afterApparatusSwitches: number;
  readonly beforeSpringSwitches: number;
  readonly afterSpringSwitches: number;
  readonly beforeTotalSwitches: number;
  readonly afterTotalSwitches: number;
  readonly beforeChainStreakCount: number;
  readonly afterChainStreakCount: number;
  readonly beforeJointScore: number;
  readonly afterJointScore: number;
  readonly anteriorCount: number;
  readonly posteriorCount: number;
  readonly unilateralCount: number;
  readonly summaryBadgeKo: string;
  readonly improvementHintKo: string;
  readonly optimizedSteps: SequenceStep[];
}

type StepChainPolarity = 'anterior' | 'posterior' | 'balanced';

interface EvaluatedStepMeta {
  readonly step: SequenceStep;
  readonly apparatus: ApparatusType | 'unknown';
  readonly springKey: string;
  readonly polarity: StepChainPolarity;
  readonly anterior: boolean;
  readonly posterior: boolean;
  readonly unilateral: boolean;
}

function normalizeSpringSwitchKey(raw: string | undefined, apparatus: ApparatusType | 'unknown'): string {
  if (apparatus === 'mat' || apparatus === 'barrel') return 'bodyweight';
  const cleaned = (raw ?? '').trim().toUpperCase().replace(/\s+/g, '');
  return cleaned || 'default';
}

function evaluateSequenceJointCost(
  steps: readonly SequenceStep[],
  exercisesById: ReadonlyMap<string, PilatesExercise>,
): {
  readonly apparatusSwitches: number;
  readonly springSwitches: number;
  readonly totalSwitches: number;
  readonly chainStreakCount: number;
  readonly anteriorCount: number;
  readonly posteriorCount: number;
  readonly unilateralCount: number;
  readonly rawPenalty: number;
  readonly jointScore: number;
} {
  let apparatusSwitches = 0;
  let springSwitches = 0;
  let chainStreakCount = 0;
  let anteriorCount = 0;
  let posteriorCount = 0;
  let unilateralCount = 0;

  let prevApparatus: ApparatusType | 'unknown' | null = null;
  let prevSpringKey: string | null = null;
  let prevPolarity: StepChainPolarity | null = null;

  for (const st of steps) {
    if (isRestStep(st)) continue;
    const ex = exercisesById.get(st.exerciseId);
    const apparatus: ApparatusType | 'unknown' = ex?.apparatus ?? 'unknown';
    const springKey = normalizeSpringSwitchKey(
      st.customSpringOverride ?? ex?.springs,
      apparatus,
    );
    const chains = ex
      ? classifyExerciseMuscleChains(ex)
      : { anterior: false, posterior: false, unilateral: false };
    if (chains.anterior) anteriorCount += 1;
    if (chains.posterior) posteriorCount += 1;
    if (chains.unilateral || st.sideMode) unilateralCount += 1;

    const polarity: StepChainPolarity =
      chains.anterior && !chains.posterior
        ? 'anterior'
        : chains.posterior && !chains.anterior
          ? 'posterior'
          : 'balanced';

    if (prevApparatus !== null) {
      if (apparatus !== prevApparatus) {
        apparatusSwitches += 1;
      } else if (prevSpringKey !== null && springKey !== prevSpringKey) {
        springSwitches += 1;
      }
    }
    if (
      prevPolarity !== null &&
      polarity !== 'balanced' &&
      polarity === prevPolarity
    ) {
      chainStreakCount += 1;
    }

    prevApparatus = apparatus;
    prevSpringKey = springKey;
    prevPolarity = polarity;
  }

  const totalSwitches = apparatusSwitches + springSwitches;
  const rawPenalty = apparatusSwitches * 16 + springSwitches * 11 + chainStreakCount * 9;
  const chainRatioPenalty = Math.abs(anteriorCount - posteriorCount) * 2;
  const jointScore = Math.max(18, Math.min(100, Math.round(100 - rawPenalty - chainRatioPenalty)));

  return {
    apparatusSwitches,
    springSwitches,
    totalSwitches,
    chainStreakCount,
    anteriorCount,
    posteriorCount,
    unilateralCount,
    rawPenalty,
    jointScore,
  };
}

function isMovableMainStep(
  step: SequenceStep,
  index: number,
  totalLen: number,
  exercisesById: ReadonlyMap<string, PilatesExercise>,
): boolean {
  if (isRestStep(step)) return false;
  if (step.locked) return false;
  if (step.classSection === 'preparation' || step.classSection === 'cooldown') return false;
  const ex = exercisesById.get(step.exerciseId);
  if (index === 0 && ex?.blockCategory === 'warmup') return false;
  if (index === totalLen - 1 && ex?.blockCategory === 'cooldown') return false;
  if (step.blockCategory === 'warmup' || step.blockCategory === 'cooldown') return false;
  return true;
}

function buildStepMeta(
  step: SequenceStep,
  exercisesById: ReadonlyMap<string, PilatesExercise>,
): EvaluatedStepMeta {
  const ex = exercisesById.get(step.exerciseId);
  const apparatus: ApparatusType | 'unknown' = ex?.apparatus ?? 'unknown';
  const springKey = normalizeSpringSwitchKey(step.customSpringOverride ?? ex?.springs, apparatus);
  const chains = ex
    ? classifyExerciseMuscleChains(ex)
    : { anterior: false, posterior: false, unilateral: false };
  const polarity: StepChainPolarity =
    chains.anterior && !chains.posterior
      ? 'anterior'
      : chains.posterior && !chains.anterior
        ? 'posterior'
        : 'balanced';
  return {
    step,
    apparatus,
    springKey,
    polarity,
    anterior: chains.anterior,
    posterior: chains.posterior,
    unilateral: chains.unilateral || Boolean(step.sideMode),
  };
}

function reorderLargeSegmentDeterministically(
  segment: readonly EvaluatedStepMeta[],
  leftAnchor: EvaluatedStepMeta | null,
  rightAnchor: EvaluatedStepMeta | null,
): SequenceStep[] {
  const groups = new Map<string, EvaluatedStepMeta[]>();
  for (const item of segment) {
    const key = `${item.apparatus}::${item.springKey}`;
    const bucket = groups.get(key);
    if (bucket) bucket.push(item);
    else groups.set(key, [item]);
  }

  const leftKey = leftAnchor ? `${leftAnchor.apparatus}::${leftAnchor.springKey}` : null;
  const rightKey = rightAnchor ? `${rightAnchor.apparatus}::${rightAnchor.springKey}` : null;
  const orderedKeys = [...groups.keys()].sort((a, b) => {
    if (a === leftKey && b !== leftKey) return -1;
    if (b === leftKey && a !== leftKey) return 1;
    if (a === rightKey && b !== rightKey) return 1;
    if (b === rightKey && a !== rightKey) return -1;
    const appA = a.split('::')[0]!;
    const appB = b.split('::')[0]!;
    if (leftAnchor && appA === leftAnchor.apparatus && appB !== leftAnchor.apparatus) return -1;
    if (leftAnchor && appB === leftAnchor.apparatus && appA !== leftAnchor.apparatus) return 1;
    return a.localeCompare(b);
  });

  const out: SequenceStep[] = [];
  let lastPolarity: StepChainPolarity | null = leftAnchor?.polarity ?? null;
  for (const key of orderedKeys) {
    const pool = [...(groups.get(key) ?? [])];
    while (pool.length > 0) {
      let pickIdx = 0;
      if (lastPolarity === 'anterior') {
        const opp = pool.findIndex((m) => m.polarity === 'posterior');
        const bal = pool.findIndex((m) => m.polarity === 'balanced');
        if (opp >= 0) pickIdx = opp;
        else if (bal >= 0) pickIdx = bal;
      } else if (lastPolarity === 'posterior') {
        const opp = pool.findIndex((m) => m.polarity === 'anterior');
        const bal = pool.findIndex((m) => m.polarity === 'balanced');
        if (opp >= 0) pickIdx = opp;
        else if (bal >= 0) pickIdx = bal;
      }
      const chosen = pool.splice(pickIdx, 1)[0]!;
      out.push(chosen.step);
      lastPolarity = chosen.polarity;
    }
  }
  return out;
}

/**
 * Simultaneously optimizes inter-apparatus & spring transition counts AND anterior/posterior
 * muscle-chain alternation across movable Main-section steps for multi-station group classes,
 * preserving Warm-up head, Cool-down tail, locked steps, and rest slots.
 */
export function optimizeGroupStationChainAndSpringOrder(params: {
  readonly steps: readonly SequenceStep[];
  readonly exercisesById: ReadonlyMap<string, PilatesExercise>;
}): GroupStationJointReorderPlan {
  const { steps, exercisesById } = params;
  const before = evaluateSequenceJointCost(steps, exercisesById);

  const working: SequenceStep[] = [...steps];
  let idx = 0;
  while (idx < working.length) {
    if (!isMovableMainStep(working[idx]!, idx, working.length, exercisesById)) {
      idx += 1;
      continue;
    }
    let end = idx + 1;
    while (
      end < working.length &&
      isMovableMainStep(working[end]!, end, working.length, exercisesById)
    ) {
      end += 1;
    }
    const segLen = end - idx;
    if (segLen >= 2) {
      const segmentMeta = working.slice(idx, end).map((st) => buildStepMeta(st, exercisesById));
      let leftAnchor: EvaluatedStepMeta | null = null;
      for (let li = idx - 1; li >= 0; li -= 1) {
        if (!isRestStep(working[li]!)) {
          leftAnchor = buildStepMeta(working[li]!, exercisesById);
          break;
        }
      }
      let rightAnchor: EvaluatedStepMeta | null = null;
      for (let ri = end; ri < working.length; ri += 1) {
        if (!isRestStep(working[ri]!)) {
          rightAnchor = buildStepMeta(working[ri]!, exercisesById);
          break;
        }
      }

      if (segLen <= 7) {
        // Exact branch-and-bound permutation solver over hardware switches + chain streak penalty
        let bestOrder: SequenceStep[] = segmentMeta.map((m) => m.step);
        let bestCost = Number.POSITIVE_INFINITY;
        const used = new Array<boolean>(segLen).fill(false);
        const picked = new Array<EvaluatedStepMeta>(segLen);

        const pairCost = (a: EvaluatedStepMeta, b: EvaluatedStepMeta): number => {
          let c = 0;
          if (a.apparatus !== b.apparatus) c += 160;
          else if (a.springKey !== b.springKey) c += 110;
          if (a.polarity !== 'balanced' && a.polarity === b.polarity) c += 85;
          return c;
        };

        // Seed with current order cost so ties preserve author step stability
        let currentOrderCost = 0;
        if (leftAnchor) currentOrderCost += pairCost(leftAnchor, segmentMeta[0]!);
        for (let k = 0; k < segLen - 1; k += 1) {
          currentOrderCost += pairCost(segmentMeta[k]!, segmentMeta[k + 1]!);
        }
        if (rightAnchor) currentOrderCost += pairCost(segmentMeta[segLen - 1]!, rightAnchor);
        bestCost = currentOrderCost;

        const dfs = (depth: number, runningCost: number) => {
          if (runningCost >= bestCost) return;
          if (depth === segLen) {
            const total = runningCost + (rightAnchor ? pairCost(picked[segLen - 1]!, rightAnchor) : 0);
            if (total < bestCost) {
              bestCost = total;
              bestOrder = picked.map((m) => m.step);
            }
            return;
          }
          for (let i = 0; i < segLen; i += 1) {
            if (used[i]) continue;
            const cand = segmentMeta[i]!;
            const stepAdd =
              depth === 0
                ? leftAnchor
                  ? pairCost(leftAnchor, cand)
                  : 0
                : pairCost(picked[depth - 1]!, cand);
            used[i] = true;
            picked[depth] = cand;
            dfs(depth + 1, runningCost + stepAdd);
            used[i] = false;
          }
        };

        dfs(0, 0);
        for (let k = 0; k < segLen; k += 1) {
          working[idx + k] = bestOrder[k]!;
        }
      } else {
        const heuristic = reorderLargeSegmentDeterministically(segmentMeta, leftAnchor, rightAnchor);
        for (let k = 0; k < segLen; k += 1) {
          working[idx + k] = heuristic[k]!;
        }
      }
    }
    idx = end;
  }

  const renumbered = working.map((st, i) => ({ ...st, order: i + 1 }));
  const after = evaluateSequenceJointCost(renumbered, exercisesById);
  const orderChanged = renumbered.some((st, i) => st.stepId !== steps[i]?.stepId);
  const paretoImproved =
    orderChanged &&
    after.totalSwitches <= before.totalSwitches &&
    (after.totalSwitches < before.totalSwitches ||
      after.chainStreakCount < before.chainStreakCount);

  const finalSteps = paretoImproved ? renumbered : steps.map((st, i) => ({ ...st, order: i + 1 }));
  const finalEval = paretoImproved ? after : before;

  const switchDelta = before.totalSwitches - finalEval.totalSwitches;
  const streakDelta = before.chainStreakCount - finalEval.chainStreakCount;
  const hintParts: string[] = [];
  if (switchDelta > 0) {
    hintParts.push(`기구·스프링 전환 -${switchDelta}회`);
  }
  if (streakDelta > 0) {
    hintParts.push(`전후면 연속 편중 -${streakDelta}구간`);
  }
  const improvementHintKo =
    hintParts.length > 0 ? hintParts.join(' · ') : '현재 스테이션 전환·전후면 교차 흐름 최적';

  return {
    canOptimize: paretoImproved,
    beforeApparatusSwitches: before.apparatusSwitches,
    afterApparatusSwitches: finalEval.apparatusSwitches,
    beforeSpringSwitches: before.springSwitches,
    afterSpringSwitches: finalEval.springSwitches,
    beforeTotalSwitches: before.totalSwitches,
    afterTotalSwitches: finalEval.totalSwitches,
    beforeChainStreakCount: before.chainStreakCount,
    afterChainStreakCount: finalEval.chainStreakCount,
    beforeJointScore: before.jointScore,
    afterJointScore: finalEval.jointScore,
    anteriorCount: before.anteriorCount,
    posteriorCount: before.posteriorCount,
    unilateralCount: before.unilateralCount,
    summaryBadgeKo: paretoImproved
      ? `전면 ${before.anteriorCount} · 후면 ${before.posteriorCount} · 전환 ${before.totalSwitches}→${finalEval.totalSwitches}회`
      : `전면 ${before.anteriorCount} · 후면 ${before.posteriorCount} · 전환 ${before.totalSwitches}회`,
    improvementHintKo,
    optimizedSteps: finalSteps,
  };
}

export type LiveStageChainActivationKind = 'anterior' | 'posterior' | 'co-activation';

export interface LiveStageTvStationHudTile {
  readonly stationId: StationWorkbenchSetupRecommendation['stationId'];
  readonly stationLabelKo: string;
  readonly recommendedLayer: LayerMode;
  readonly layerBadgeKo: string;
  readonly activeChainBadgeKo: string;
  readonly activeSpringKo: string;
  readonly nextSpringReadinessKo: string;
}

export interface LiveStageTvGroupStationHudModel {
  readonly chainKind: LiveStageChainActivationKind;
  readonly isUnilateral: boolean;
  readonly chainBadgeKo: string;
  readonly targetMusclesSummaryKo: string;
  readonly currentApparatusKo: string;
  readonly currentSpringKo: string;
  readonly nextSwitchChanged: boolean;
  readonly nextSwitchUrgent: boolean;
  readonly nextExerciseNameKo: string | null;
  readonly nextApparatusKo: string | null;
  readonly nextSpringKo: string | null;
  readonly nextSwitchHeadlineKo: string;
  readonly previewAfterRest: boolean;
  readonly comparable: boolean;
  readonly stations: readonly LiveStageTvStationHudTile[];
}

type RecordedSetup = {
  apparatus: string;
  label: string;
  source: '직접 설정' | '등록 표기' | null;
  key: string | null;
};

const unknownSetup: RecordedSetup = {
  apparatus: '기구 확인 필요',
  label: '스프링 확인 필요',
  source: null,
  key: null,
};

/** Compare only literal settings. A spring name is not a load, a
 * change of brand or a direction to attach/remove a spring. */
function recordedSetup(
  step: SequenceStep | undefined,
  exercise: PilatesExercise | undefined,
): RecordedSetup {
  if (!step || !exercise || isRestStep(step) || step.exerciseId !== exercise.id)
    return unknownSetup;
  const setup = studioSetup(exercise.id);
  if (setup) return { ...unknownSetup, apparatus: setup.name };
  const required = exercise.requiredEquipment ?? [exercise.apparatus];
  const equipment = required.length === 1 ? EQUIPMENT_OPTION_BY_ID.get(required[0]!) : undefined;
  if (!equipment || equipment.apparatusFamily !== exercise.apparatus) return unknownSetup;
  const apparatus = equipment.labelKo;
  if (exercise.apparatus === 'mat' || exercise.apparatus === 'barrel') {
    return { apparatus, label: '스프링 없음', source: null, key: 'none' };
  }

  const raw = (step.customSpringOverride ?? exercise.springs ?? '').trim();
  const source = step.customSpringOverride === undefined ? '등록 표기' : '직접 설정';
  if (/^(bodyweight|맨몸)$/i.test(raw)) {
    return { apparatus, label: '맨몸 표기 · 스프링 확인 필요', source, key: null };
  }
  if (/^(무스프링|스프링\s*(사용\s*)?없음)$/i.test(raw)) {
    return { apparatus, label: '스프링 없음', source, key: 'none' };
  }
  // Do not speak arbitrary instructor notes or pick one option out of a list.
  if (raw.length > 50 || !/^[1-9][RBYGW](?:(?:\s*\+\s*|\s*)[1-9][RBYGW])*$/i.test(raw)) {
    return { ...unknownSetup, apparatus };
  }
  return { apparatus, label: raw, source, key: raw.replace(/[+\s]/g, '').toUpperCase() };
}

const classLayers = { easy: '완화', standard: '기본', hard: '심화' } as const;

/** The four TV slots repeat the shared lesson plan. Historical observations
 * cannot identify the people or the equipment currently in those slots. */
export function buildLiveStageTvGroupStationHudModel(params: {
  readonly activeStep: SequenceStep;
  readonly activeExercise: PilatesExercise;
  readonly upcomingStep?: SequenceStep;
  readonly upcomingExercise?: PilatesExercise;
  readonly remainingSec: number;
  readonly stationBundle?: GroupWorkbenchSetupBundle;
  /** The caller already advanced activeStep to the first motion after the rest. */
  readonly previewAfterRest?: boolean;
}): LiveStageTvGroupStationHudModel {
  const {
    activeStep,
    activeExercise,
    upcomingStep,
    upcomingExercise,
    remainingSec,
    previewAfterRest = false,
  } = params;
  const activeMatches = !isRestStep(activeStep) && activeStep.exerciseId === activeExercise.id;
  const chains = activeMatches ? classifyExerciseMuscleChains(activeExercise) : null;
  const isUnilateral =
    activeMatches &&
    (activeStep.sideMode ? activeStep.sideMode !== 'together' : Boolean(chains?.unilateral));
  const chainKind =
    chains?.anterior && !chains.posterior
      ? 'anterior'
      : chains?.posterior && !chains.anterior
        ? 'posterior'
        : 'co-activation';
  const focus =
    chainKind === 'anterior'
      ? '앞쪽 중심'
      : chainKind === 'posterior'
        ? '뒤쪽 중심'
        : chains?.anterior && chains.posterior
          ? '앞뒤 함께'
          : '동작 분류 확인';
  const chainBadgeKo = focus + (isUnilateral ? ' · 한쪽씩' : '');
  const targetMusclesSummaryKo =
    activeMatches && activeExercise.targetMuscles.length
      ? activeExercise.targetMuscles.slice(0, 2).join(' · ')
      : '등록 부위 없음';
  const current = recordedSetup(activeStep, activeExercise);
  const hasNext = previewAfterRest || Boolean(upcomingStep || upcomingExercise);
  const next = previewAfterRest ? current : recordedSetup(upcomingStep, upcomingExercise);
  const nextMatches = previewAfterRest
    ? activeMatches
    : upcomingStep &&
      upcomingExercise &&
      !isRestStep(upcomingStep) &&
      upcomingStep.exerciseId === upcomingExercise.id;
  const nextExerciseNameKo = !hasNext
    ? null
    : !nextMatches
      ? '동작 확인 필요'
      : previewAfterRest
        ? activeExercise.nameKo
        : upcomingExercise!.nameKo;
  const sameMachine = current.apparatus === next.apparatus;
  const comparable = sameMachine && current.key !== null && next.key !== null;
  const differentMachine =
    !sameMachine &&
    current.apparatus !== unknownSetup.apparatus &&
    next.apparatus !== unknownSetup.apparatus;
  const nextSwitchChanged =
    hasNext && !previewAfterRest && (differentMachine || (comparable && current.key !== next.key));
  const nextSwitchUrgent =
    nextSwitchChanged && Number.isFinite(remainingSec) && remainingSec >= 0 && remainingSec <= 20;
  const nextInfo = next.apparatus + ' · ' + next.label;
  let nextSwitchHeadlineKo = '마지막 동작';
  if (previewAfterRest) {
    nextSwitchHeadlineKo = '휴식 뒤 ' + nextExerciseNameKo + ' · ' + nextInfo;
  } else if (hasNext) {
    const change = comparable && nextSwitchChanged ? current.label + ' → ' + next.label : nextInfo;
    nextSwitchHeadlineKo = '다음 ' + nextExerciseNameKo + ' · ' + change;
  }

  const stations = CANONICAL_STATIONS.map((station) => ({
    stationId: station.stationId,
    stationLabelKo: station.stationLabelKo,
    recommendedLayer: activeStep.selectedLayer,
    layerBadgeKo: activeMatches ? '수업안 ' + classLayers[activeStep.selectedLayer] : '수업안 확인',
    activeChainBadgeKo: previewAfterRest ? '휴식 뒤' : '공통 수업안',
    activeSpringKo: previewAfterRest
      ? '휴식'
      : current.source
        ? current.source + ' ' + current.label
        : current.label,
    nextSpringReadinessKo: hasNext
      ? (previewAfterRest ? '휴식 뒤 ' : '다음 ') + nextInfo
      : '마지막 동작',
  }));
  return {
    chainKind,
    isUnilateral,
    chainBadgeKo,
    targetMusclesSummaryKo,
    currentApparatusKo: current.apparatus,
    currentSpringKo: current.label,
    nextSwitchChanged,
    nextSwitchUrgent,
    nextExerciseNameKo,
    nextApparatusKo: hasNext ? next.apparatus : null,
    nextSpringKo: hasNext ? next.label : null,
    nextSwitchHeadlineKo,
    stations,
    previewAfterRest,
    comparable,
  };
}

/** Read what was recorded, without directing the class to change equipment. */
export function buildLiveStageNextSpringVoiceBriefingKo(
  hud: LiveStageTvGroupStationHudModel,
): string {
  if (!hud.nextExerciseNameKo) return '마지막 동작입니다.';
  const intro = (hud.previewAfterRest ? '휴식 뒤 ' : '다음 동작 ') + hud.nextExerciseNameKo + '. ';
  const nextLabel = hud.nextSpringKo ?? '스프링 확인 필요';
  if (hud.previewAfterRest || !hud.comparable || nextLabel === '스프링 없음') {
    return intro + hud.nextApparatusKo + '. ' + nextLabel + '.';
  }
  const recorded = hud.nextSwitchChanged
    ? hud.currentSpringKo + '에서 ' + nextLabel + '로 적혀 있어요.'
    : '같은 표기입니다. ' + nextLabel + '.';
  return intro + hud.nextApparatusKo + '. 수업안에는 ' + recorded;
}

/**
 * Speaks a Korean next-spring transition briefing immediately via browser Web Speech API
 * when available, falling back cleanly in headless/offline environments.
 */
export function speakLiveStageNextSpringBriefing(briefingKo: string): {
  readonly spoken: boolean;
  readonly engine: 'web-speech' | 'status-fallback';
} {
  const text = briefingKo.trim();
  if (!text || typeof window === 'undefined') {
    return { spoken: false, engine: 'status-fallback' };
  }
  const synth = window.speechSynthesis;
  const UtteranceCtor =
    typeof window.SpeechSynthesisUtterance === 'function'
      ? window.SpeechSynthesisUtterance
      : null;
  if (!synth || typeof synth.speak !== 'function') {
    return { spoken: false, engine: 'status-fallback' };
  }
  try {
    if (typeof synth.cancel === 'function') {
      synth.cancel();
    }
    const utterance: SpeechSynthesisUtterance = UtteranceCtor
      ? new UtteranceCtor(text)
      : ({ text, lang: 'ko-KR', rate: 1 } as unknown as SpeechSynthesisUtterance);
    utterance.lang = 'ko-KR';
    utterance.rate = 1.02;
    if (typeof synth.getVoices === 'function') {
      const voices = synth.getVoices();
      if (Array.isArray(voices)) {
        const koVoice =
          voices.find(
            (v) => v.localService && /^ko(?:-|_|$)/i.test((v.lang ?? '').trim()),
          ) ?? voices.find((v) => /^ko(?:-|_|$)/i.test((v.lang ?? '').trim()));
        if (koVoice) {
          utterance.voice = koVoice;
          utterance.lang = koVoice.lang || 'ko-KR';
        }
      }
    }
    synth.speak(utterance);
    return { spoken: true, engine: 'web-speech' };
  } catch {
    return { spoken: false, engine: 'status-fallback' };
  }
}
