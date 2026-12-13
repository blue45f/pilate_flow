/**
 * Deterministic Post-Session Anterior/Posterior Chain Ratio & Apparatus/Spring Transition
 * Efficiency Aggregator for Completed Pilates Class Records & Group Observation Summary Notes.
 *
 * Strictly non-medical movement coaching metrics (zero clinical diagnosis/treatment terms).
 */

import type { ApparatusType, PilatesExercise, SequenceStep } from '../types/pilates';
import { isRestStep } from './sequenceEngine';

const POSTERIOR_MUSCLE_RE = /둔근|햄스트링|기립근|능형근|승모근|광배근|후면|등|삼두|비복근/i;
const ANTERIOR_MUSCLE_RE = /복직근|복횡근|복사근|장요근|대퇴사두|전면|복부|코어|대흉근|전거근/i;

export function classifyExerciseMuscleChains(exercise: PilatesExercise): {
  readonly anterior: boolean;
  readonly posterior: boolean;
  readonly unilateral: boolean;
} {
  const posteriorByRole =
    exercise.blockCategory === 'extension' ||
    exercise.blockCategory === 'bridging' ||
    exercise.spinalPlanes.includes('extension') ||
    exercise.bodyPosition === 'prone';
  const anteriorByRole =
    exercise.blockCategory === 'core' ||
    exercise.blockCategory === 'plank' ||
    exercise.spinalPlanes.includes('flexion');

  const posteriorByMuscle = exercise.targetMuscles.some((m) => POSTERIOR_MUSCLE_RE.test(m));
  const anteriorByMuscle = exercise.targetMuscles.some((m) => ANTERIOR_MUSCLE_RE.test(m));

  const posterior = posteriorByRole || (!anteriorByRole && posteriorByMuscle);
  const anterior = anteriorByRole || (!posteriorByRole && anteriorByMuscle);

  return {
    anterior,
    posterior,
    unilateral: Boolean(exercise.isUnilateral),
  };
}

export type SessionChainBalanceFocus =
  | 'anterior-dominant'
  | 'posterior-dominant'
  | 'balanced';

export interface SessionChainTransitionAnalytics {
  readonly executedExerciseCount: number;
  readonly executedDurationSec: number;
  readonly anteriorStepCount: number;
  readonly posteriorStepCount: number;
  readonly coActivationStepCount: number;
  readonly unilateralStepCount: number;
  readonly anteriorRatioPct: number;
  readonly posteriorRatioPct: number;
  readonly chainBalanceFocus: SessionChainBalanceFocus;
  readonly chainBalanceLabelKo: string;
  readonly apparatusSwitchCount: number;
  readonly springSwitchCount: number;
  readonly totalTransitionCount: number;
  readonly chainStreakCount: number;
  readonly transitionEfficiencyScore: number;
  readonly efficiencyGradeKo: '최적 흐름' | '안정 흐름' | '전환 개선 권장';
  readonly nextClassChainRecommendationKo: string;
  readonly summaryLineKo: string;
}

export interface ComputeSessionChainAndTransitionParams {
  readonly steps: readonly SequenceStep[];
  readonly exercisesById: ReadonlyMap<string, PilatesExercise>;
  /** Optional subset of stepIds actually performed during the live session. */
  readonly taughtStepIds?: ReadonlySet<string> | readonly string[];
}

function normalizeSpringSettingKey(
  rawSpring: string | undefined,
  apparatus: ApparatusType | 'unknown',
): string {
  if (apparatus === 'mat' || apparatus === 'barrel') return 'bodyweight';
  const cleaned = (rawSpring ?? '').trim().toUpperCase().replace(/\s+/g, '');
  if (!cleaned || cleaned === 'BODYWEIGHT' || cleaned === '맨몸') return 'bodyweight';
  return cleaned;
}

function resolveExerciseForAnalytics(
  step: SequenceStep,
  exercisesById: ReadonlyMap<string, PilatesExercise>,
): PilatesExercise | undefined {
  const direct = exercisesById.get(step.exerciseId);
  if (direct) return direct;
  if (!step.exerciseSnapshot) return undefined;
  const snap = step.exerciseSnapshot;
  return {
    id: step.exerciseId,
    nameKo: snap.nameKo,
    nameEn: snap.nameEn ?? snap.nameKo,
    apparatus: snap.apparatus,
    blockCategory: snap.blockCategory ?? step.blockCategory,
    spinalPlanes: snap.spinalPlanes ? [...snap.spinalPlanes] : ['neutral'],
    bodyPosition: snap.bodyPosition ?? 'supine',
    level: snap.level ?? '1.5',
    defaultDurationMin: step.durationMin,
    isUnilateral: Boolean(snap.isUnilateral),
    springs: snap.springs ?? '',
    box: snap.box ?? 'none',
    footbar: snap.footbar ?? 'high',
    headrest: snap.headrest ?? 'flat',
    props: [...(snap.props ?? [])],
    targetMuscles: [...(snap.targetMuscles ?? [])],
    breathPattern: snap.breathPattern ?? '',
    cues: [...(snap.cues ?? [])],
    precautions: snap.precautions ?? '',
    layers: {
      easy: '',
      standard: '',
      hard: '',
    },
    youtube: {
      videoId: '',
      channelName: '',
      videoTitle: '',
      startSec: 0,
      url: '',
    },
    favoriteTag: 'none',
  };
}

export function computeSessionChainAndTransitionAnalytics(
  params: ComputeSessionChainAndTransitionParams,
): SessionChainTransitionAnalytics {
  const taughtFilter: ReadonlySet<string> | null =
    params.taughtStepIds === undefined
      ? null
      : params.taughtStepIds instanceof Set
        ? params.taughtStepIds
        : new Set(params.taughtStepIds);

  const candidateMovements = params.steps.filter((step) => {
    if (isRestStep(step)) return false;
    if (taughtFilter && taughtFilter.size > 0 && !taughtFilter.has(step.stepId)) {
      return false;
    }
    return true;
  });

  // Fall back to all movement steps if taughtFilter matched zero movements
  const movementSteps =
    candidateMovements.length > 0
      ? candidateMovements
      : params.steps.filter((step) => !isRestStep(step));

  let executedDurationSec = 0;
  let anteriorStepCount = 0;
  let posteriorStepCount = 0;
  let coActivationStepCount = 0;
  let unilateralStepCount = 0;
  let anteriorWeightSec = 0;
  let posteriorWeightSec = 0;

  let apparatusSwitchCount = 0;
  let springSwitchCount = 0;
  let chainStreakCount = 0;

  let prevApparatus: ApparatusType | 'unknown' | null = null;
  let prevSpringKey: string | null = null;
  let prevPolarity: 'anterior' | 'posterior' | 'co-activation' | null = null;

  for (const step of movementSteps) {
    const stepDurSec = Math.max(
      15,
      Math.round((Number.isFinite(step.durationMin) && step.durationMin > 0 ? step.durationMin : 1) * 60),
    );
    executedDurationSec += stepDurSec;

    const ex = resolveExerciseForAnalytics(step, params.exercisesById);
    const apparatus: ApparatusType | 'unknown' = ex?.apparatus ?? 'unknown';
    const springKey = normalizeSpringSettingKey(
      step.customSpringOverride ?? ex?.springs,
      apparatus,
    );
    const chains = ex
      ? classifyExerciseMuscleChains(ex)
      : { anterior: false, posterior: false, unilateral: false };

    if (chains.unilateral || Boolean(step.sideMode)) {
      unilateralStepCount += 1;
    }

    let polarity: 'anterior' | 'posterior' | 'co-activation' = 'co-activation';
    if (chains.anterior && !chains.posterior) {
      polarity = 'anterior';
      anteriorStepCount += 1;
      anteriorWeightSec += stepDurSec;
    } else if (chains.posterior && !chains.anterior) {
      polarity = 'posterior';
      posteriorStepCount += 1;
      posteriorWeightSec += stepDurSec;
    } else {
      coActivationStepCount += 1;
      anteriorWeightSec += stepDurSec * 0.5;
      posteriorWeightSec += stepDurSec * 0.5;
    }

    if (prevApparatus !== null) {
      if (apparatus !== prevApparatus) {
        apparatusSwitchCount += 1;
      } else if (prevSpringKey !== null && springKey !== prevSpringKey) {
        springSwitchCount += 1;
      }
    }
    if (
      prevPolarity !== null &&
      polarity !== 'co-activation' &&
      polarity === prevPolarity
    ) {
      chainStreakCount += 1;
    }

    prevApparatus = apparatus;
    prevSpringKey = springKey;
    prevPolarity = polarity;
  }

  const executedExerciseCount = movementSteps.length;
  const totalChainWeight = anteriorWeightSec + posteriorWeightSec;
  const anteriorRatioPct =
    totalChainWeight > 0
      ? Math.max(0, Math.min(100, Math.round((anteriorWeightSec / totalChainWeight) * 100)))
      : 50;
  const posteriorRatioPct = 100 - anteriorRatioPct;

  let chainBalanceFocus: SessionChainBalanceFocus = 'balanced';
  let chainBalanceLabelKo = `전·후면 균형 (${anteriorRatioPct}:${posteriorRatioPct})`;
  let nextClassChainRecommendationKo =
    '전·후면 체인 활성 균형 양호 · 현재 배분 흐름 유지 권장';

  if (anteriorRatioPct >= 62) {
    chainBalanceFocus = 'anterior-dominant';
    chainBalanceLabelKo = `전면 우세 (${anteriorRatioPct}:${posteriorRatioPct})`;
    nextClassChainRecommendationKo =
      '직전 수업 전면 체인 우세 · 다음 수업 후면 체인(신전·둔근·햄스트링) 비중 보강 권장';
  } else if (posteriorRatioPct >= 62) {
    chainBalanceFocus = 'posterior-dominant';
    chainBalanceLabelKo = `후면 우세 (${anteriorRatioPct}:${posteriorRatioPct})`;
    nextClassChainRecommendationKo =
      '직전 수업 후면 체인 우세 · 다음 수업 전면 체인(복부 코어·굴곡 제어) 비중 보강 권장';
  }

  const totalTransitionCount = apparatusSwitchCount + springSwitchCount;
  let transitionEfficiencyScore = 100;
  if (executedExerciseCount >= 2) {
    const slots = executedExerciseCount - 1;
    const weightedSwitchLoad =
      (apparatusSwitchCount * 1.15 + springSwitchCount * 0.85) / slots;
    const streakLoad = (chainStreakCount * 0.25) / slots;
    const rawScore = 100 - Math.round(weightedSwitchLoad * 52 + streakLoad * 24);
    transitionEfficiencyScore = Math.max(20, Math.min(100, rawScore));
  }

  const efficiencyGradeKo: SessionChainTransitionAnalytics['efficiencyGradeKo'] =
    transitionEfficiencyScore >= 88
      ? '최적 흐름'
      : transitionEfficiencyScore >= 74
        ? '안정 흐름'
        : '전환 개선 권장';

  const summaryLineKo = `전·후면 체인 ${anteriorRatioPct}:${posteriorRatioPct} · 기구·스프링 전환 효율 ${transitionEfficiencyScore}점 (${efficiencyGradeKo} · 전환 ${totalTransitionCount}회)`;

  return {
    executedExerciseCount,
    executedDurationSec,
    anteriorStepCount,
    posteriorStepCount,
    coActivationStepCount,
    unilateralStepCount,
    anteriorRatioPct,
    posteriorRatioPct,
    chainBalanceFocus,
    chainBalanceLabelKo,
    apparatusSwitchCount,
    springSwitchCount,
    totalTransitionCount,
    chainStreakCount,
    transitionEfficiencyScore,
    efficiencyGradeKo,
    nextClassChainRecommendationKo,
    summaryLineKo,
  };
}
