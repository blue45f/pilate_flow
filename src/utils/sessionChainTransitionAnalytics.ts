/**
 * Deterministic Post-Session Anterior/Posterior Chain Ratio & Apparatus/Spring Transition
 * Efficiency Aggregator for Completed Pilates Class Records & Group Observation Summary Notes.
 *
 * Strictly non-medical movement coaching metrics (zero clinical diagnosis/treatment terms).
 */

import type {
  ApparatusType,
  DifficultyLevel,
  PilatesExercise,
  SavedSequence,
  SequenceStep,
} from '../types/pilates';
import { isRestStep } from './sequenceEngine';

const POSTERIOR_MUSCLE_RE = /둔근|햄스트링|기립근|능형근|승모근|광배근|후면|등|삼두|비복근/i;
const ANTERIOR_MUSCLE_RE = /복직근|복횡근|복사근|장요근|대퇴사두|전면|복부|코어|대흉근|전거근/i;

interface CachedMuscleChainClassification {
  readonly rawBlockCategory: PilatesExercise['blockCategory'];
  readonly rawBodyPosition: PilatesExercise['bodyPosition'];
  readonly rawSpinalPlanesRef: PilatesExercise['spinalPlanes'];
  readonly rawTargetMusclesRef: PilatesExercise['targetMuscles'];
  readonly rawIsUnilateral: boolean | undefined;
  readonly result: {
    readonly anterior: boolean;
    readonly posterior: boolean;
    readonly unilateral: boolean;
  };
}

const MUSCLE_CHAIN_CLASSIFICATION_CACHE = new WeakMap<
  PilatesExercise,
  CachedMuscleChainClassification
>();

export function classifyExerciseMuscleChains(exercise: PilatesExercise): {
  readonly anterior: boolean;
  readonly posterior: boolean;
  readonly unilateral: boolean;
} {
  const cached = MUSCLE_CHAIN_CLASSIFICATION_CACHE.get(exercise);
  if (
    cached &&
    cached.rawBlockCategory === exercise.blockCategory &&
    cached.rawBodyPosition === exercise.bodyPosition &&
    cached.rawSpinalPlanesRef === exercise.spinalPlanes &&
    cached.rawTargetMusclesRef === exercise.targetMuscles &&
    cached.rawIsUnilateral === exercise.isUnilateral
  ) {
    return cached.result;
  }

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

  const result = {
    anterior,
    posterior,
    unilateral: Boolean(exercise.isUnilateral),
  };

  MUSCLE_CHAIN_CLASSIFICATION_CACHE.set(exercise, {
    rawBlockCategory: exercise.blockCategory,
    rawBodyPosition: exercise.bodyPosition,
    rawSpinalPlanesRef: exercise.spinalPlanes,
    rawTargetMusclesRef: exercise.targetMuscles,
    rawIsUnilateral: exercise.isUnilateral,
    result,
  });

  return result;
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

export interface FourWeekChainEfficiencyLogLike {
  readonly id: string;
  readonly sequenceId?: string;
  readonly groupId: string;
  readonly groupName?: string;
  readonly taughtAt: string;
  readonly exerciseIds?: readonly string[];
  readonly stepsSnapshot?: readonly SequenceStep[];
  readonly sessionAnalytics?: SessionChainTransitionAnalytics;
}

export interface FourWeekChainEfficiencyBucket {
  readonly weekKey: 'w1' | 'w2' | 'w3' | 'w4';
  readonly weekIndex: 0 | 1 | 2 | 3;
  readonly weekLabelKo: '3주 전' | '2주 전' | '1주 전' | '최근 1주';
  readonly dateRangeLabelKo: string;
  readonly sessionCount: number;
  readonly avgAnteriorPct: number | null;
  readonly avgPosteriorPct: number | null;
  readonly avgTransitionEfficiencyScore: number | null;
  readonly avgSwitchCount: number | null;
}

export interface FourWeekGroupChainEfficiencyTrend {
  readonly groupId: string;
  readonly totalSessionsInWindow: number;
  readonly activeWeekCount: number;
  readonly overallAnteriorPct: number | null;
  readonly overallPosteriorPct: number | null;
  readonly overallEfficiencyScore: number | null;
  readonly efficiencyDeltaPt: number | null;
  readonly trendHeadlineKo: string;
  readonly buckets: readonly [
    FourWeekChainEfficiencyBucket,
    FourWeekChainEfficiencyBucket,
    FourWeekChainEfficiencyBucket,
    FourWeekChainEfficiencyBucket,
  ];
}

export function resolveHistoryLogChainAnalytics(
  log: FourWeekChainEfficiencyLogLike,
  exercisesById: ReadonlyMap<string, PilatesExercise>,
): SessionChainTransitionAnalytics | null {
  if (log.sessionAnalytics && log.sessionAnalytics.executedExerciseCount > 0) {
    return log.sessionAnalytics;
  }
  if (log.stepsSnapshot && log.stepsSnapshot.some((st) => !isRestStep(st))) {
    return computeSessionChainAndTransitionAnalytics({
      steps: log.stepsSnapshot,
      exercisesById,
    });
  }
  if (log.exerciseIds && log.exerciseIds.length > 0) {
    const syntheticSteps: SequenceStep[] = log.exerciseIds.map((exerciseId, idx) => {
      const ex = exercisesById.get(exerciseId);
      return {
        kind: 'exercise',
        stepId: `hist-synth-${log.id}-${idx + 1}`,
        order: idx + 1,
        exerciseId,
        blockCategory: ex?.blockCategory ?? 'core',
        durationMin: ex?.defaultDurationMin ?? 4,
        selectedLayer: 'standard',
      };
    });
    return computeSessionChainAndTransitionAnalytics({
      steps: syntheticSteps,
      exercisesById,
    });
  }
  return null;
}

function formatShortMonthDay(ms: number): string {
  const d = new Date(ms);
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${m}.${day}`;
}

export function buildFourWeekGroupChainEfficiencyTrend(params: {
  readonly logs: readonly FourWeekChainEfficiencyLogLike[];
  readonly exercisesById: ReadonlyMap<string, PilatesExercise>;
  readonly groupId?: string;
  readonly now?: Date;
}): FourWeekGroupChainEfficiencyTrend {
  const targetGroupId = params.groupId && params.groupId.trim() ? params.groupId.trim() : 'all';
  const filtered = params.logs.filter(
    (log) => targetGroupId === 'all' || log.groupId === targetGroupId,
  );

  const parsedEntries: Array<{
    readonly timeMs: number;
    readonly analytics: SessionChainTransitionAnalytics;
  }> = [];

  for (const log of filtered) {
    const t = Date.parse(log.taughtAt);
    if (!Number.isFinite(t)) continue;
    const analytics = resolveHistoryLogChainAnalytics(log, params.exercisesById);
    if (!analytics || analytics.executedExerciseCount === 0) continue;
    parsedEntries.push({ timeMs: t, analytics });
  }

  const DAY_MS = 24 * 60 * 60 * 1000;
  let anchorMs =
    params.now instanceof Date && Number.isFinite(params.now.getTime())
      ? params.now.getTime()
      : parsedEntries.length > 0
        ? Math.max(...parsedEntries.map((e) => e.timeMs))
        : Date.now();
  if (parsedEntries.length > 0) {
    const latestLogMs = Math.max(...parsedEntries.map((e) => e.timeMs));
    if (latestLogMs > anchorMs) {
      anchorMs = latestLogMs;
    }
  }
  const anchorDayEndMs = Math.floor(anchorMs / DAY_MS) * DAY_MS + (DAY_MS - 1);
  const windowStartMs = anchorDayEndMs - 28 * DAY_MS + 1;

  const weekSpecs = [
    { weekKey: 'w1' as const, weekIndex: 0 as const, weekLabelKo: '3주 전' as const },
    { weekKey: 'w2' as const, weekIndex: 1 as const, weekLabelKo: '2주 전' as const },
    { weekKey: 'w3' as const, weekIndex: 2 as const, weekLabelKo: '1주 전' as const },
    { weekKey: 'w4' as const, weekIndex: 3 as const, weekLabelKo: '최근 1주' as const },
  ];

  const bucketItems: [
    SessionChainTransitionAnalytics[],
    SessionChainTransitionAnalytics[],
    SessionChainTransitionAnalytics[],
    SessionChainTransitionAnalytics[],
  ] = [[], [], [], []];

  for (const entry of parsedEntries) {
    if (entry.timeMs < windowStartMs || entry.timeMs > anchorDayEndMs) continue;
    const daysAgo = Math.floor((anchorDayEndMs - entry.timeMs) / DAY_MS);
    const revIdx = Math.min(3, Math.max(0, Math.floor(daysAgo / 7)));
    const chronologicalIdx = (3 - revIdx) as 0 | 1 | 2 | 3;
    bucketItems[chronologicalIdx].push(entry.analytics);
  }

  const buckets = weekSpecs.map((spec) => {
    const items = bucketItems[spec.weekIndex];
    const startMs = windowStartMs + spec.weekIndex * 7 * DAY_MS;
    const endMs = startMs + 7 * DAY_MS - 1;
    const dateRangeLabelKo = `${formatShortMonthDay(startMs)}~${formatShortMonthDay(endMs)}`;

    if (items.length === 0) {
      return {
        weekKey: spec.weekKey,
        weekIndex: spec.weekIndex,
        weekLabelKo: spec.weekLabelKo,
        dateRangeLabelKo,
        sessionCount: 0,
        avgAnteriorPct: null,
        avgPosteriorPct: null,
        avgTransitionEfficiencyScore: null,
        avgSwitchCount: null,
      } satisfies FourWeekChainEfficiencyBucket;
    }

    const avgAnteriorPct = Math.round(
      items.reduce((acc, it) => acc + it.anteriorRatioPct, 0) / items.length,
    );
    const avgPosteriorPct = 100 - avgAnteriorPct;
    const avgTransitionEfficiencyScore =
      Math.round(
        (items.reduce((acc, it) => acc + it.transitionEfficiencyScore, 0) / items.length) * 10,
      ) / 10;
    const avgSwitchCount =
      Math.round(
        (items.reduce((acc, it) => acc + it.totalTransitionCount, 0) / items.length) * 10,
      ) / 10;

    return {
      weekKey: spec.weekKey,
      weekIndex: spec.weekIndex,
      weekLabelKo: spec.weekLabelKo,
      dateRangeLabelKo,
      sessionCount: items.length,
      avgAnteriorPct,
      avgPosteriorPct,
      avgTransitionEfficiencyScore,
      avgSwitchCount,
    } satisfies FourWeekChainEfficiencyBucket;
  }) as unknown as FourWeekGroupChainEfficiencyTrend['buckets'];

  const allWindowAnalytics = bucketItems.flat();
  const activeBuckets = buckets.filter((b) => b.sessionCount > 0);
  const totalSessionsInWindow = allWindowAnalytics.length;

  if (totalSessionsInWindow === 0) {
    return {
      groupId: targetGroupId,
      totalSessionsInWindow: 0,
      activeWeekCount: 0,
      overallAnteriorPct: null,
      overallPosteriorPct: null,
      overallEfficiencyScore: null,
      efficiencyDeltaPt: null,
      trendHeadlineKo:
        '최근 4주 내 완료된 수업 기록이 없습니다. 수업을 마치면 주간 체인·전환 추이가 자동 집계됩니다.',
      buckets,
    };
  }

  const overallAnteriorPct = Math.round(
    allWindowAnalytics.reduce((acc, it) => acc + it.anteriorRatioPct, 0) / totalSessionsInWindow,
  );
  const overallPosteriorPct = 100 - overallAnteriorPct;
  const overallEfficiencyScore =
    Math.round(
      (allWindowAnalytics.reduce((acc, it) => acc + it.transitionEfficiencyScore, 0) /
        totalSessionsInWindow) *
        10,
    ) / 10;

  const efficiencyDeltaPt =
    activeBuckets.length >= 2 &&
    activeBuckets[0]!.avgTransitionEfficiencyScore !== null &&
    activeBuckets[activeBuckets.length - 1]!.avgTransitionEfficiencyScore !== null
      ? Math.round(
          (activeBuckets[activeBuckets.length - 1]!.avgTransitionEfficiencyScore! -
            activeBuckets[0]!.avgTransitionEfficiencyScore!) *
            10,
        ) / 10
      : null;

  const chainFocusText =
    overallAnteriorPct >= 62
      ? `전면 체인 우세(${overallAnteriorPct}:${overallPosteriorPct}) · 다음 주 후면 신전·둔근 보강 권장`
      : overallPosteriorPct >= 62
        ? `후면 체인 우세(${overallAnteriorPct}:${overallPosteriorPct}) · 다음 주 전면 코어·굴곡 보강 권장`
        : `전·후면 균형 안정(${overallAnteriorPct}:${overallPosteriorPct})`;

  const deltaText =
    efficiencyDeltaPt === null
      ? `전환 효율 평균 ${overallEfficiencyScore}점`
      : efficiencyDeltaPt > 0
        ? `전환 효율 +${efficiencyDeltaPt}점 향상 (평균 ${overallEfficiencyScore}점)`
        : efficiencyDeltaPt < 0
          ? `전환 효율 ${efficiencyDeltaPt}점 변화 (평균 ${overallEfficiencyScore}점)`
          : `전환 효율 ${overallEfficiencyScore}점 유지`;

  return {
    groupId: targetGroupId,
    totalSessionsInWindow,
    activeWeekCount: activeBuckets.length,
    overallAnteriorPct,
    overallPosteriorPct,
    overallEfficiencyScore,
    efficiencyDeltaPt,
    trendHeadlineKo: `최근 4주 ${totalSessionsInWindow}회 수업 · ${chainFocusText} · ${deltaText}`,
    buckets,
  };
}

export interface StepMuscleChainTag {
  readonly chainKind: 'anterior' | 'posterior' | 'co-activation';
  readonly isUnilateral: boolean;
  readonly shortTagKo: string;
}

const CUE_ITEM_POSTERIOR_TEXT_RE =
  /스완|브릿지|신전|둔근|햄스트링|익스텐션|풀링\s*스트랩|스위밍|백\s*익스텐션|swan|bridge|extension|glute|hamstring|pulling\s*strap|swimming/i;
const CUE_ITEM_ANTERIOR_TEXT_RE =
  /헌드레드|롤\s*업|크런치|티저|플랭크|복부|코어|컬\s*업|레그\s*풀\s*프론트|크리스\s*크로스|hundred|roll\s*up|teaser|plank|core|abdominal|crisscross/i;

export function describeStepMuscleChainTag(params: {
  readonly exercise?: PilatesExercise | null;
  readonly blockCategory?: string | null;
  readonly nameKo?: string;
  readonly nameEn?: string;
  readonly cuesText?: string;
  readonly isUnilateralHint?: boolean;
}): StepMuscleChainTag {
  if (params.exercise) {
    const chains = classifyExerciseMuscleChains(params.exercise);
    const unilateral = Boolean(params.isUnilateralHint || chains.unilateral);
    const chainKind: StepMuscleChainTag['chainKind'] =
      chains.anterior && !chains.posterior
        ? 'anterior'
        : chains.posterior && !chains.anterior
          ? 'posterior'
          : 'co-activation';
    const base =
      chainKind === 'anterior'
        ? '전면 체인'
        : chainKind === 'posterior'
          ? '후면 체인'
          : '전·후면 협응';
    return {
      chainKind,
      isUnilateral: unilateral,
      shortTagKo: unilateral ? `${base} · 편측` : base,
    };
  }

  const cat = (params.blockCategory ?? '').trim();
  const text = `${params.nameKo ?? ''} ${params.nameEn ?? ''} ${params.cuesText ?? ''}`;
  const posterior =
    cat === 'extension' || cat === 'bridging' || CUE_ITEM_POSTERIOR_TEXT_RE.test(text);
  const anterior =
    cat === 'core' || cat === 'plank' || CUE_ITEM_ANTERIOR_TEXT_RE.test(text);
  const unilateral = Boolean(params.isUnilateralHint);
  const chainKind: StepMuscleChainTag['chainKind'] =
    anterior && !posterior
      ? 'anterior'
      : posterior && !anterior
        ? 'posterior'
        : 'co-activation';
  const base =
    chainKind === 'anterior'
      ? '전면 체인'
      : chainKind === 'posterior'
        ? '후면 체인'
        : '전·후면 협응';
  return {
    chainKind,
    isUnilateral: unilateral,
    shortTagKo: unilateral ? `${base} · 편측` : base,
  };
}

export interface CueSheetAnalyticsItemLike {
  readonly cueItemId: string;
  readonly kind: 'exercise' | 'rest';
  readonly exerciseId: string | null;
  readonly nameKo: string;
  readonly nameEn: string;
  readonly durationSec: number | null;
  readonly isUnilateral: boolean;
  readonly apparatus: ApparatusType | 'unspecified';
  readonly springs: string;
  readonly blockCategory: string | null;
  readonly cuesText?: string;
}

export function computeCueSheetItemsChainAnalytics(params: {
  readonly items: readonly CueSheetAnalyticsItemLike[];
  readonly exercisesById?: ReadonlyMap<string, PilatesExercise>;
}): {
  readonly analytics: SessionChainTransitionAnalytics;
  readonly tagByCueItemId: ReadonlyMap<string, StepMuscleChainTag>;
} {
  const tagByCueItemId = new Map<string, StepMuscleChainTag>();
  const syntheticLookup = new Map<string, PilatesExercise>(params.exercisesById ?? []);
  const syntheticSteps: SequenceStep[] = [];

  params.items.forEach((item, idx) => {
    if (item.kind === 'rest') return;
    const directEx =
      item.exerciseId && params.exercisesById
        ? params.exercisesById.get(item.exerciseId)
        : undefined;
    const tag = describeStepMuscleChainTag({
      exercise: directEx,
      blockCategory: item.blockCategory,
      nameKo: item.nameKo,
      nameEn: item.nameEn,
      cuesText: item.cuesText,
      isUnilateralHint: item.isUnilateral,
    });
    tagByCueItemId.set(item.cueItemId, tag);

    const resolvedExId = directEx?.id ?? `cue-synth-${item.cueItemId}`;
    if (!directEx && !syntheticLookup.has(resolvedExId)) {
      const resolvedApparatus: ApparatusType =
        item.apparatus !== 'unspecified' ? item.apparatus : 'reformer';
      const resolvedCategory =
        tag.chainKind === 'anterior'
          ? 'core'
          : tag.chainKind === 'posterior'
            ? 'extension'
            : 'footwork';
      syntheticLookup.set(resolvedExId, {
        id: resolvedExId,
        nameKo: item.nameKo,
        nameEn: item.nameEn || item.nameKo,
        apparatus: resolvedApparatus,
        props: [],
        blockCategory: resolvedCategory,
        spinalPlanes:
          tag.chainKind === 'anterior'
            ? ['flexion']
            : tag.chainKind === 'posterior'
              ? ['extension']
              : ['neutral'],
        bodyPosition: 'supine',
        level: '1.5',
        defaultDurationMin: Math.max(0.5, (item.durationSec ?? 180) / 60),
        isUnilateral: item.isUnilateral,
        springs: item.springs,
        box: 'none',
        footbar: 'high',
        headrest: 'flat',
        targetMuscles:
          tag.chainKind === 'anterior'
            ? ['복부 코어']
            : tag.chainKind === 'posterior'
              ? ['둔근', '척추기립근']
              : ['코어', '둔근'],
        breathPattern: '',
        cues: [],
        precautions: '',
        layers: { easy: '', standard: '', hard: '' },
        youtube: { videoId: '', channelName: '', videoTitle: '', startSec: 0, url: '' },
        favoriteTag: 'none',
      });
    }

    syntheticSteps.push({
      kind: 'exercise',
      stepId: item.cueItemId,
      order: idx + 1,
      exerciseId: resolvedExId,
      blockCategory: directEx?.blockCategory ?? 'core',
      durationMin: Math.max(0.5, (item.durationSec ?? 180) / 60),
      selectedLayer: 'standard',
      ...(item.springs ? { customSpringOverride: item.springs } : {}),
      ...(item.isUnilateral ? { sideMode: 'left-then-right' as const } : {}),
    });
  });

  const analytics = computeSessionChainAndTransitionAnalytics({
    steps: syntheticSteps,
    exercisesById: syntheticLookup,
  });

  return { analytics, tagByCueItemId };
}

export interface ScheduledGroupChainCarryoverBadge {
  readonly matchedGroupId: string;
  readonly matchedGroupName: string;
  readonly latestHistoryLogId: string;
  readonly latestHistorySequenceId?: string;
  readonly priorAnteriorPct: number;
  readonly priorPosteriorPct: number;
  readonly priorEfficiencyScore: number;
  readonly todayFocusChain: 'posterior' | 'anterior' | 'balanced';
  readonly badgeTextKo: string;
  readonly todayFocusPointKo: string;
  readonly fullLabelKo: string;
}

export interface ScheduleCarryoverWorkbenchRelay {
  readonly relayId: string;
  readonly classId: string;
  readonly classTitle: string;
  readonly scheduledDate: string;
  readonly matchedGroupId: string;
  readonly matchedGroupName: string;
  readonly priorAnteriorPct: number;
  readonly priorPosteriorPct: number;
  readonly priorEfficiencyScore: number;
  readonly todayFocusChain: 'posterior' | 'anterior' | 'balanced';
  readonly badgeLabelKo: string;
  readonly loadedSequenceTitleKo: string;
}

let activeScheduleCarryoverRelay: ScheduleCarryoverWorkbenchRelay | null = null;
const scheduleCarryoverRelayListeners = new Set<() => void>();

export function publishScheduleCarryoverWorkbenchRelay(
  relay: ScheduleCarryoverWorkbenchRelay,
): void {
  activeScheduleCarryoverRelay = relay;
  scheduleCarryoverRelayListeners.forEach((listener) => listener());
}

export function clearScheduleCarryoverWorkbenchRelay(): void {
  if (activeScheduleCarryoverRelay === null) return;
  activeScheduleCarryoverRelay = null;
  scheduleCarryoverRelayListeners.forEach((listener) => listener());
}

export function getScheduleCarryoverWorkbenchRelay(): ScheduleCarryoverWorkbenchRelay | null {
  return activeScheduleCarryoverRelay;
}

export function subscribeScheduleCarryoverWorkbenchRelay(listener: () => void): () => void {
  scheduleCarryoverRelayListeners.add(listener);
  return () => {
    scheduleCarryoverRelayListeners.delete(listener);
  };
}

const PRIVATE_LESSON_HINT_RE = /1\s*:\s*1|개인\s*레슨|개인\s*수업|프라이빗|private/i;

export function resolveScheduledGroupChainCarryoverBadge(params: {
  readonly classTitle: string;
  readonly participantAlias?: string;
  readonly linkedSequenceId?: string;
  readonly classGroups: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly type: 'group' | 'private';
  }>;
  readonly historyLogs: readonly FourWeekChainEfficiencyLogLike[];
  readonly exercisesById: ReadonlyMap<string, PilatesExercise>;
  readonly sampleHistoryIds?: ReadonlySet<string>;
}): ScheduledGroupChainCarryoverBadge | null {
  const titleNorm = params.classTitle.trim().toLowerCase();
  const aliasNorm = (params.participantAlias ?? '').trim().toLowerCase();

  // Match explicit ClassGroupProfile first
  const matchedGroup =
    params.classGroups.find((g) => {
      const gNorm = g.name.trim().toLowerCase();
      if (!gNorm) return false;
      return (
        (aliasNorm.length > 0 && (aliasNorm === gNorm || aliasNorm.includes(gNorm) || gNorm.includes(aliasNorm))) ||
        (titleNorm.length > 0 && titleNorm.includes(gNorm))
      );
    }) ?? null;

  // Exclude 1:1 private classes
  if (matchedGroup?.type === 'private') {
    return null;
  }
  if (!matchedGroup && PRIVATE_LESSON_HINT_RE.test(`${params.classTitle} ${params.participantAlias ?? ''}`)) {
    return null;
  }

  const candidateLogs = params.historyLogs
    .filter((log) => {
      if (params.sampleHistoryIds?.has(log.id)) return false;
      if (matchedGroup && log.groupId === matchedGroup.id) return true;
      const logGroupNorm = (log.groupName ?? '').trim().toLowerCase();
      if (logGroupNorm) {
        if (aliasNorm && (aliasNorm.includes(logGroupNorm) || logGroupNorm.includes(aliasNorm))) {
          return true;
        }
        if (titleNorm && titleNorm.includes(logGroupNorm)) {
          return true;
        }
      }
      if (!matchedGroup && params.linkedSequenceId && log.sequenceId === params.linkedSequenceId) {
        return true;
      }
      return false;
    })
    .sort((a, b) => Date.parse(b.taughtAt) - Date.parse(a.taughtAt));

  const latestLog = candidateLogs[0];
  if (!latestLog) return null;

  // Also ensure latestLog's group isn't explicitly registered as 'private'
  const logGroupProfile = params.classGroups.find((g) => g.id === latestLog.groupId);
  if (logGroupProfile?.type === 'private') return null;

  const analytics = resolveHistoryLogChainAnalytics(latestLog, params.exercisesById);
  if (!analytics || analytics.executedExerciseCount === 0) return null;

  const ant = analytics.anteriorRatioPct;
  const post = analytics.posteriorRatioPct;
  const todayFocusChain: ScheduledGroupChainCarryoverBadge['todayFocusChain'] =
    ant >= 62 ? 'posterior' : post >= 62 ? 'anterior' : 'balanced';

  const badgeTextKo = `직전 전·후면 ${ant}:${post}`;
  const todayFocusPointKo =
    todayFocusChain === 'posterior'
      ? '오늘 보강: 후면 체인(신전·둔근)'
      : todayFocusChain === 'anterior'
        ? '오늘 보강: 전면 코어(복부·굴곡)'
        : '오늘 포인트: 전·후면 균형 유지';

  return {
    matchedGroupId: matchedGroup?.id ?? latestLog.groupId,
    matchedGroupName: matchedGroup?.name ?? latestLog.groupName ?? '그룹반',
    latestHistoryLogId: latestLog.id,
    ...(latestLog.sequenceId ? { latestHistorySequenceId: latestLog.sequenceId } : {}),
    priorAnteriorPct: ant,
    priorPosteriorPct: post,
    priorEfficiencyScore: analytics.transitionEfficiencyScore,
    todayFocusChain,
    badgeTextKo,
    todayFocusPointKo,
    fullLabelKo: `${badgeTextKo} · ${todayFocusPointKo}`,
  };
}

export type CarryoverCompensationFitGrade = 'optimal' | 'good' | 'caution';

export interface SequenceCarryoverCompensationFit {
  readonly fitScore: number;
  readonly fitGrade: CarryoverCompensationFitGrade;
  readonly fitBadgeKo: string;
  readonly candidateChainRatioKo: string;
  readonly candidateEfficiencyScore: number;
  readonly combinedTwoSessionRatioKo: string;
  readonly summaryKo: string;
}

export function evaluateSequenceCarryoverCompensationFit(params: {
  readonly carryover: ScheduledGroupChainCarryoverBadge;
  readonly sequenceAnalytics: SessionChainTransitionAnalytics;
}): SequenceCarryoverCompensationFit {
  const { carryover, sequenceAnalytics } = params;
  const seqAnt = sequenceAnalytics.anteriorRatioPct;
  const seqPost = sequenceAnalytics.posteriorRatioPct;
  const eff = sequenceAnalytics.transitionEfficiencyScore;
  const effBonus = Math.round((eff / 100) * 15);

  const combinedAnt = Math.round((carryover.priorAnteriorPct + seqAnt) / 2);
  const combinedPost = 100 - combinedAnt;
  const combinedTwoSessionRatioKo = `${combinedAnt}:${combinedPost}`;
  const candidateChainRatioKo = `${seqAnt}:${seqPost}`;

  let rawScore: number;
  let fitBadgeKo: string;
  let summaryKo: string;
  let fitGrade: CarryoverCompensationFitGrade;

  if (carryover.todayFocusChain === 'posterior') {
    const chainScore = Math.min(85, Math.max(15, Math.round(25 + (seqPost - 30) * 1.35)));
    rawScore = Math.max(15, Math.min(100, chainScore + effBonus));
    fitGrade = rawScore >= 78 ? 'optimal' : rawScore >= 60 ? 'good' : 'caution';
    fitBadgeKo =
      fitGrade === 'optimal'
        ? `보완 적합도 ${rawScore}점 · 후면 최적 보완`
        : fitGrade === 'good'
          ? `보완 적합도 ${rawScore}점 · 후면 양호 보완`
          : `보완 적합도 ${rawScore}점 · 전면 편중 유지 주의`;
    summaryKo = `직전 전면 우세(${carryover.priorAnteriorPct}:${carryover.priorPosteriorPct}) 대비 이 시퀀스 전·후면 ${candidateChainRatioKo} → 2회 합산 ${combinedTwoSessionRatioKo} · 전환 효율 ${eff}점`;
  } else if (carryover.todayFocusChain === 'anterior') {
    const chainScore = Math.min(85, Math.max(15, Math.round(25 + (seqAnt - 30) * 1.35)));
    rawScore = Math.max(15, Math.min(100, chainScore + effBonus));
    fitGrade = rawScore >= 78 ? 'optimal' : rawScore >= 60 ? 'good' : 'caution';
    fitBadgeKo =
      fitGrade === 'optimal'
        ? `보완 적합도 ${rawScore}점 · 전면 코어 최적 보완`
        : fitGrade === 'good'
          ? `보완 적합도 ${rawScore}점 · 전면 코어 양호 보완`
          : `보완 적합도 ${rawScore}점 · 후면 편중 유지 주의`;
    summaryKo = `직전 후면 우세(${carryover.priorAnteriorPct}:${carryover.priorPosteriorPct}) 대비 이 시퀀스 전·후면 ${candidateChainRatioKo} → 2회 합산 ${combinedTwoSessionRatioKo} · 전환 효율 ${eff}점`;
  } else {
    const balanceScore = Math.max(20, 85 - Math.round(Math.abs(50 - seqAnt) * 1.8));
    rawScore = Math.max(20, Math.min(100, balanceScore + effBonus));
    fitGrade = rawScore >= 80 ? 'optimal' : rawScore >= 62 ? 'good' : 'caution';
    fitBadgeKo =
      fitGrade === 'optimal'
        ? `균형 적합도 ${rawScore}점 · 균형 유지 최적`
        : fitGrade === 'good'
          ? `균형 적합도 ${rawScore}점 · 균형 유지 양호`
          : `균형 적합도 ${rawScore}점 · 체인 편중 확인`;
    summaryKo = `직전 균형(${carryover.priorAnteriorPct}:${carryover.priorPosteriorPct})에 이어 전·후면 ${candidateChainRatioKo} · 전환 효율 ${eff}점`;
  }

  return {
    fitScore: rawScore,
    fitGrade,
    fitBadgeKo,
    candidateChainRatioKo,
    candidateEfficiencyScore: eff,
    combinedTwoSessionRatioKo,
    summaryKo,
  };
}

export function formatFourWeekChainEfficiencySummaryReportKo(params: {
  readonly trend: FourWeekGroupChainEfficiencyTrend;
  readonly groupLabelKo?: string;
  readonly weeklyScheduleSummaryKo?: string;
  readonly weeklyAssignedPlanSummaryKo?: string;
}): string {
  const { trend } = params;
  const groupName =
    params.groupLabelKo && params.groupLabelKo.trim()
      ? params.groupLabelKo.trim()
      : trend.groupId === 'all'
        ? '전체 그룹 통합'
        : trend.groupId;
  const weeklyScheduleLine =
    params.weeklyScheduleSummaryKo && params.weeklyScheduleSummaryKo.trim()
      ? `• 주간 예정 회차: ${params.weeklyScheduleSummaryKo.trim()}`
      : null;
  const weeklyAssignedLine =
    params.weeklyAssignedPlanSummaryKo && params.weeklyAssignedPlanSummaryKo.trim()
      ? `• 이번 주 배정 계획: ${params.weeklyAssignedPlanSummaryKo.trim()}`
      : null;
  const rangeStart = trend.buckets[0].dateRangeLabelKo.split('~')[0] ?? '';
  const rangeEnd = trend.buckets[3].dateRangeLabelKo.split('~')[1] ?? '';
  const periodText = rangeStart && rangeEnd ? `${rangeStart}~${rangeEnd}` : '최근 4주';

  if (
    trend.totalSessionsInWindow === 0 ||
    trend.overallAnteriorPct === null ||
    trend.overallPosteriorPct === null ||
    trend.overallEfficiencyScore === null
  ) {
    return [
      '[필라테스 플로우 · 최근 4주 수업 체인 밸런스 & 전환 효율 요약]',
      `• 대상 그룹: ${groupName}`,
      ...(weeklyScheduleLine ? [weeklyScheduleLine] : []),
      ...(weeklyAssignedLine ? [weeklyAssignedLine] : []),
      `• 집계 기간: ${periodText} · 완료 수업 0회`,
      '• 요약: 최근 4주 내 완료된 수업 기록이 없습니다. 수업을 마치면 주간 체인 비율과 기구·스프링 전환 효율 추이가 자동 집계됩니다.',
    ].join('\n');
  }

  const chainBalanceStatusKo =
    trend.overallAnteriorPct >= 62
      ? '전면 체인 우세'
      : trend.overallPosteriorPct >= 62
        ? '후면 체인 우세'
        : '전·후면 균형 안정';

  const efficiencyDeltaTextKo =
    trend.efficiencyDeltaPt === null
      ? '기준 주간 집계'
      : trend.efficiencyDeltaPt > 0
        ? `+${trend.efficiencyDeltaPt}점 향상`
        : trend.efficiencyDeltaPt < 0
          ? `${trend.efficiencyDeltaPt}점 변화`
          : '0점 유지';

  const weeklyLines = trend.buckets.map((bucket) => {
    if (
      bucket.sessionCount === 0 ||
      bucket.avgAnteriorPct === null ||
      bucket.avgPosteriorPct === null ||
      bucket.avgTransitionEfficiencyScore === null
    ) {
      return `  - ${bucket.weekLabelKo} (${bucket.dateRangeLabelKo}): 완료 수업 기록 없음`;
    }
    const switchPart =
      bucket.avgSwitchCount !== null ? ` · 평균 전환 ${bucket.avgSwitchCount}회` : '';
    return `  - ${bucket.weekLabelKo} (${bucket.dateRangeLabelKo}): ${bucket.sessionCount}회 · 전·후면 ${bucket.avgAnteriorPct}:${bucket.avgPosteriorPct} · 전환 효율 ${bucket.avgTransitionEfficiencyScore}점${switchPart}`;
  });

  const nextChainFocusGuideKo =
    trend.overallAnteriorPct >= 62
      ? '후면 신전(스완·브리지·풀링 스트랩) 및 등·둔근 지지 비중을 보강해 앞·뒤 코어 균형을 맞춰 보세요.'
      : trend.overallPosteriorPct >= 62
        ? '전면 심부 코어(헌드레드·데드버그·플랭크) 및 흉곽 호흡 제어 비중을 보강해 앞·뒤 코어 균형을 맞춰 보세요.'
        : '현재의 고른 전·후면 코어 균형을 유지하면서 단측·양측 협응 변형을 자연스럽게 이어가 보세요.';

  const nextTransitionGuideKo =
    trend.overallEfficiencyScore < 85
      ? ' 기구·스프링 전환 횟수를 줄이는 동일 스프링 연속 배치(85점 이상 고효율 흐름)를 함께 권장합니다.'
      : ' 기구·스프링 전환 흐름도 85점 이상 고효율 구간으로 안정적입니다.';

  return [
    '[필라테스 플로우 · 최근 4주 수업 체인 밸런스 & 전환 효율 요약]',
    `• 대상 그룹: ${groupName}`,
    ...(weeklyScheduleLine ? [weeklyScheduleLine] : []),
    ...(weeklyAssignedLine ? [weeklyAssignedLine] : []),
    `• 집계 기간: ${periodText} · 총 ${trend.totalSessionsInWindow}회 완료 수업 (${trend.activeWeekCount}주 활성)`,
    `• 4주 평균 전·후면 체인: 전면 ${trend.overallAnteriorPct}% : 후면 ${trend.overallPosteriorPct}% (${chainBalanceStatusKo})`,
    `• 4주 평균 기구·스프링 전환 효율: ${trend.overallEfficiencyScore}점 (${efficiencyDeltaTextKo})`,
    '• 주차별 추이:',
    ...weeklyLines,
    `• 다음 주 수업 설계 포인트: ${nextChainFocusGuideKo}${nextTransitionGuideKo}`,
  ].join('\n');
}

export interface WeeklyScheduledOccurrenceLike {
  readonly id: string;
  readonly classId: string;
  readonly date: string;
  readonly originalDate: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly title: string;
  readonly participantAlias?: string;
  readonly linkSavedSequenceId?: string;
  readonly datedSequenceId?: string;
  readonly assignedSequenceTitle?: string;
  readonly assignedSteps?: readonly SequenceStep[];
  readonly status: string;
}

export interface WeeklyScheduledGroupOccurrenceSlot {
  readonly id: string;
  readonly classId: string;
  readonly date: string;
  readonly originalDate: string;
  readonly weekdayLabelKo: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly title: string;
  readonly assignedSequenceTitle?: string;
  readonly assignedChainRatioKo?: string;
  readonly assignedAnteriorPct?: number;
  readonly assignedPosteriorPct?: number;
  readonly assignedEfficiencyScore?: number;
}

export interface WeeklyScheduledGroupChainReportEntry {
  readonly groupKey: string;
  readonly matchedGroupId: string | null;
  readonly groupLabelKo: string;
  readonly scheduleSummaryKo: string;
  readonly weeklyScheduledCount: number;
  readonly occurrences: readonly WeeklyScheduledGroupOccurrenceSlot[];
  readonly occurrenceIds: readonly string[];
  readonly trend: FourWeekGroupChainEfficiencyTrend;
  readonly summaryReportKo: string;
}

const KO_SHORT_WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

function resolveShortWeekdayKo(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!m) return '';
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return KO_SHORT_WEEKDAYS[dt.getDay()] ?? '';
}

export function buildWeeklyScheduledGroupChainReportEntries(params: {
  readonly occurrences: readonly WeeklyScheduledOccurrenceLike[];
  readonly classGroups: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly type: 'group' | 'private';
  }>;
  readonly historyLogs: readonly FourWeekChainEfficiencyLogLike[];
  readonly exercisesById: ReadonlyMap<string, PilatesExercise>;
  readonly sampleHistoryIds?: ReadonlySet<string>;
  readonly anchorDate?: string | Date;
}): WeeklyScheduledGroupChainReportEntry[] {
  const scheduled = [...params.occurrences]
    .filter((row) => row.status === 'scheduled')
    .sort((a, b) =>
      a.date !== b.date ? a.date.localeCompare(b.date) : a.startTime.localeCompare(b.startTime),
    );

  interface GroupBucket {
    readonly groupKey: string;
    readonly matchedGroupId: string | null;
    readonly groupLabelKo: string;
    readonly slots: WeeklyScheduledGroupOccurrenceSlot[];
    readonly matchTokensNorm: Set<string>;
    readonly linkedSeqIds: Set<string>;
  }

  const buckets = new Map<string, GroupBucket>();

  for (const row of scheduled) {
    const titleTrim = row.title.trim();
    const aliasTrim = (row.participantAlias ?? '').trim();
    const titleNorm = titleTrim.toLowerCase();
    const aliasNorm = aliasTrim.toLowerCase();

    const matchedGroup =
      params.classGroups.find((g) => {
        const gNorm = g.name.trim().toLowerCase();
        if (!gNorm) return false;
        return (
          (aliasNorm.length > 0 &&
            (aliasNorm === gNorm || aliasNorm.includes(gNorm) || gNorm.includes(aliasNorm))) ||
          (titleNorm.length > 0 && titleNorm.includes(gNorm))
        );
      }) ?? null;

    if (matchedGroup?.type === 'private') continue;
    if (!matchedGroup && PRIVATE_LESSON_HINT_RE.test(`${titleTrim} ${aliasTrim}`)) {
      continue;
    }

    const groupKey = matchedGroup
      ? matchedGroup.id
      : aliasNorm.length > 0
        ? `alias:${aliasNorm}`
        : `class:${row.classId || titleNorm || row.id}`;
    const groupLabelKo = matchedGroup
      ? matchedGroup.name.trim()
      : aliasTrim.length > 0
        ? aliasTrim
        : titleTrim || '주간 그룹반';

    let bucket = buckets.get(groupKey);
    if (!bucket) {
      bucket = {
        groupKey,
        matchedGroupId: matchedGroup?.id ?? null,
        groupLabelKo,
        slots: [],
        matchTokensNorm: new Set<string>(),
        linkedSeqIds: new Set<string>(),
      };
      if (matchedGroup?.name.trim()) {
        bucket.matchTokensNorm.add(matchedGroup.name.trim().toLowerCase());
      }
      buckets.set(groupKey, bucket);
    }

    if (aliasNorm) bucket.matchTokensNorm.add(aliasNorm);
    if (titleNorm) bucket.matchTokensNorm.add(titleNorm);
    if (row.datedSequenceId) bucket.linkedSeqIds.add(row.datedSequenceId);
    if (row.linkSavedSequenceId) bucket.linkedSeqIds.add(row.linkSavedSequenceId);

    let assignedChainRatioKo: string | undefined;
    let assignedAnteriorPct: number | undefined;
    let assignedPosteriorPct: number | undefined;
    let assignedEfficiencyScore: number | undefined;
    if (row.assignedSteps && row.assignedSteps.length > 0) {
      const slotAnalytics = computeSessionChainAndTransitionAnalytics({
        steps: row.assignedSteps,
        exercisesById: params.exercisesById,
      });
      if (slotAnalytics.executedExerciseCount > 0) {
        assignedAnteriorPct = slotAnalytics.anteriorRatioPct;
        assignedPosteriorPct = slotAnalytics.posteriorRatioPct;
        assignedChainRatioKo = `${slotAnalytics.anteriorRatioPct}:${slotAnalytics.posteriorRatioPct}`;
        assignedEfficiencyScore = slotAnalytics.transitionEfficiencyScore;
      }
    }

    bucket.slots.push({
      id: row.id,
      classId: row.classId,
      date: row.date,
      originalDate: row.originalDate,
      weekdayLabelKo: resolveShortWeekdayKo(row.date),
      startTime: row.startTime,
      endTime: row.endTime,
      title: titleTrim,
      ...(row.assignedSequenceTitle
        ? { assignedSequenceTitle: row.assignedSequenceTitle }
        : {}),
      ...(assignedChainRatioKo
        ? {
            assignedChainRatioKo,
            assignedAnteriorPct,
            assignedPosteriorPct,
            assignedEfficiencyScore,
          }
        : {}),
    });
  }

  let resolvedNow: Date | undefined;
  if (params.anchorDate instanceof Date && Number.isFinite(params.anchorDate.getTime())) {
    resolvedNow = params.anchorDate;
  } else if (
    typeof params.anchorDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(params.anchorDate.trim())
  ) {
    resolvedNow = new Date(`${params.anchorDate.trim()}T23:59:59.000Z`);
  }

  const privateGroupIds = new Set(
    params.classGroups.filter((g) => g.type === 'private').map((g) => g.id),
  );

  const entries: WeeklyScheduledGroupChainReportEntry[] = [];
  for (const bucket of buckets.values()) {
    const tokens = Array.from(bucket.matchTokensNorm);
    const matchedLogs = params.historyLogs.filter((log) => {
      if (params.sampleHistoryIds?.has(log.id)) return false;
      if (privateGroupIds.has(log.groupId)) return false;
      if (bucket.matchedGroupId && log.groupId === bucket.matchedGroupId) return true;
      const logGroupNorm = (log.groupName ?? '').trim().toLowerCase();
      if (logGroupNorm.length > 0) {
        for (const tok of tokens) {
          if (tok.includes(logGroupNorm) || logGroupNorm.includes(tok)) {
            return true;
          }
        }
      }
      if (!bucket.matchedGroupId && log.sequenceId && bucket.linkedSeqIds.has(log.sequenceId)) {
        return true;
      }
      return false;
    });

    const rawTrend = buildFourWeekGroupChainEfficiencyTrend({
      logs: matchedLogs,
      exercisesById: params.exercisesById,
      groupId: 'all',
      now: resolvedNow,
    });
    const trend: FourWeekGroupChainEfficiencyTrend = {
      ...rawTrend,
      groupId: bucket.matchedGroupId ?? bucket.groupKey,
    };

    const slotLabels = bucket.slots.map((slot) =>
      `${slot.weekdayLabelKo ? `${slot.weekdayLabelKo} ` : ''}${slot.startTime}`.trim(),
    );
    const previewSlots =
      slotLabels.length <= 4
        ? slotLabels.join(' · ')
        : `${slotLabels.slice(0, 4).join(' · ')} 외 ${slotLabels.length - 4}회`;
    const scheduleSummaryKo = `${previewSlots} (이번 주 ${bucket.slots.length}회)`;

    const assignedSlotsWithAnalytics = bucket.slots.filter(
      (s) =>
        typeof s.assignedAnteriorPct === 'number' &&
        typeof s.assignedEfficiencyScore === 'number',
    );
    let weeklyAssignedPlanSummaryKo: string | undefined;
    if (assignedSlotsWithAnalytics.length > 0) {
      const avgAssignedAnt = Math.round(
        assignedSlotsWithAnalytics.reduce(
          (acc, s) => acc + (s.assignedAnteriorPct ?? 50),
          0,
        ) / assignedSlotsWithAnalytics.length,
      );
      const avgAssignedPost = 100 - avgAssignedAnt;
      const avgAssignedEff =
        Math.round(
          (assignedSlotsWithAnalytics.reduce(
            (acc, s) => acc + (s.assignedEfficiencyScore ?? 85),
            0,
          ) /
            assignedSlotsWithAnalytics.length) *
            10,
        ) / 10;
      weeklyAssignedPlanSummaryKo = `${assignedSlotsWithAnalytics.length}/${bucket.slots.length}회 시퀀스 연결 완료 (예상 평균 전·후면 ${avgAssignedAnt}:${avgAssignedPost} · 전환 효율 ${avgAssignedEff}점)`;
    }

    const summaryReportKo = formatFourWeekChainEfficiencySummaryReportKo({
      trend,
      groupLabelKo: bucket.groupLabelKo,
      weeklyScheduleSummaryKo: scheduleSummaryKo,
      weeklyAssignedPlanSummaryKo,
    });

    entries.push({
      groupKey: bucket.groupKey,
      matchedGroupId: bucket.matchedGroupId,
      groupLabelKo: bucket.groupLabelKo,
      scheduleSummaryKo,
      weeklyScheduledCount: bucket.slots.length,
      occurrences: bucket.slots,
      occurrenceIds: bucket.slots.map((s) => s.id),
      trend,
      summaryReportKo,
    });
  }

  return entries;
}

export type BinderSavedFlowFilterRelay = 'all' | 'high-efficiency' | 'balanced-chain';

const BINDER_FLOW_FILTER_RELAY_KEY = 'pf_binder_saved_flow_filter_relay_v1';
export const BINDER_FLOW_FILTER_RELAY_EVENT = 'pf:binder-flow-filter-relay';
let inMemoryBinderFlowFilterRelay: BinderSavedFlowFilterRelay | null = null;

export function setPendingBinderSavedFlowFilter(filter: BinderSavedFlowFilterRelay): void {
  inMemoryBinderFlowFilterRelay = filter;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage?.setItem(BINDER_FLOW_FILTER_RELAY_KEY, filter);
    } catch {
      // ignore storage restrictions
    }
    if (typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      window.dispatchEvent(
        new CustomEvent<BinderSavedFlowFilterRelay>(BINDER_FLOW_FILTER_RELAY_EVENT, {
          detail: filter,
        }),
      );
    }
  }
}

export function consumePendingBinderSavedFlowFilter(): BinderSavedFlowFilterRelay | null {
  let resolved = inMemoryBinderFlowFilterRelay;
  inMemoryBinderFlowFilterRelay = null;
  if (typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage?.getItem(BINDER_FLOW_FILTER_RELAY_KEY);
      if (raw === 'all' || raw === 'high-efficiency' || raw === 'balanced-chain') {
        resolved = resolved ?? raw;
      }
      window.sessionStorage?.removeItem(BINDER_FLOW_FILTER_RELAY_KEY);
    } catch {
      // ignore storage restrictions
    }
  }
  return resolved;
}

export interface WeeklyGroupRecommendedSequenceCandidate {
  readonly sequenceId: string;
  readonly title: string;
  readonly apparatus: ApparatusType | 'mixed';
  readonly level: DifficultyLevel;
  readonly targetMinutes: number;
  readonly moveCount: number;
  readonly compensationTarget: 'posterior' | 'anterior';
  readonly fit: SequenceCarryoverCompensationFit;
  readonly projectedFourWeekBlendedRatioKo: string;
  readonly headlineReasonKo: string;
}

export function recommendSavedSequencesForFourWeekGroupTrend(params: {
  readonly trend: FourWeekGroupChainEfficiencyTrend;
  readonly savedSequences: readonly SavedSequence[];
  readonly exercisesById: ReadonlyMap<string, PilatesExercise>;
  readonly maxResults?: number;
}): WeeklyGroupRecommendedSequenceCandidate[] {
  const { trend, savedSequences, exercisesById } = params;
  if (
    trend.totalSessionsInWindow === 0 ||
    trend.overallAnteriorPct === null ||
    trend.overallPosteriorPct === null
  ) {
    return [];
  }

  const priorAnt = trend.overallAnteriorPct;
  const priorPost = trend.overallPosteriorPct;
  if (priorAnt < 62 && priorPost < 62) {
    return [];
  }

  const compensationTarget: 'posterior' | 'anterior' =
    priorAnt >= 62 ? 'posterior' : 'anterior';
  const maxResults = Math.max(1, params.maxResults ?? 3);

  const syntheticCarryover: ScheduledGroupChainCarryoverBadge = {
    matchedGroupId: trend.groupId,
    matchedGroupName: trend.groupId,
    latestHistoryLogId: '4w-trend',
    priorAnteriorPct: priorAnt,
    priorPosteriorPct: priorPost,
    priorEfficiencyScore: trend.overallEfficiencyScore ?? 85,
    todayFocusChain: compensationTarget,
    badgeTextKo: `4주 평균 전·후면 ${priorAnt}:${priorPost}`,
    todayFocusPointKo:
      compensationTarget === 'posterior'
        ? '보강 초점: 후면 체인(신전·둔근)'
        : '보강 초점: 전면 코어(복부·굴곡)',
    fullLabelKo: `4주 평균 전·후면 ${priorAnt}:${priorPost}`,
  };

  const scored: Array<{
    readonly candidate: WeeklyGroupRecommendedSequenceCandidate;
    readonly updatedAtMs: number;
  }> = [];

  for (const seq of savedSequences) {
    const analytics = computeSessionChainAndTransitionAnalytics({
      steps: seq.steps,
      exercisesById,
    });
    if (analytics.executedExerciseCount === 0) continue;

    const fit = evaluateSequenceCarryoverCompensationFit({
      carryover: syntheticCarryover,
      sequenceAnalytics: analytics,
    });

    const totalWeight = trend.totalSessionsInWindow + 1;
    const blendedAnt = Math.round(
      (priorAnt * trend.totalSessionsInWindow + analytics.anteriorRatioPct) / totalWeight,
    );
    const blendedPost = 100 - blendedAnt;
    const projectedFourWeekBlendedRatioKo = `적용 시 누적 평균 ${blendedAnt}:${blendedPost}`;

    const skewLabelKo =
      compensationTarget === 'posterior'
        ? `4주 전면 우세(${priorAnt}:${priorPost}) 보완용 후면 ${analytics.posteriorRatioPct}%`
        : `4주 후면 우세(${priorAnt}:${priorPost}) 보완용 전면 ${analytics.anteriorRatioPct}%`;

    scored.push({
      candidate: {
        sequenceId: seq.id,
        title: seq.title,
        apparatus: seq.apparatus,
        level: seq.level,
        targetMinutes: seq.targetMinutes,
        moveCount: analytics.executedExerciseCount,
        compensationTarget,
        fit,
        projectedFourWeekBlendedRatioKo,
        headlineReasonKo: `${skewLabelKo} · 전환 효율 ${analytics.transitionEfficiencyScore}점 (전환 ${analytics.totalTransitionCount}회)`,
      },
      updatedAtMs: Number.isFinite(Date.parse(seq.updatedAt)) ? Date.parse(seq.updatedAt) : 0,
    });
  }

  if (scored.length === 0) return [];

  scored.sort((a, b) => {
    if (b.candidate.fit.fitScore !== a.candidate.fit.fitScore) {
      return b.candidate.fit.fitScore - a.candidate.fit.fitScore;
    }
    if (
      b.candidate.fit.candidateEfficiencyScore !==
      a.candidate.fit.candidateEfficiencyScore
    ) {
      return (
        b.candidate.fit.candidateEfficiencyScore -
        a.candidate.fit.candidateEfficiencyScore
      );
    }
    return b.updatedAtMs - a.updatedAtMs;
  });

  const nonCaution = scored.filter((item) => item.candidate.fit.fitGrade !== 'caution');
  return nonCaution.slice(0, maxResults).map((item) => item.candidate);
}

function parseClockMinutesSafe(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return 0;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function filterRemainingWeeklyOccurrenceSlots(
  occurrences: readonly WeeklyScheduledGroupOccurrenceSlot[],
  referenceToday?: string,
  referenceTodayMinute = 0,
): WeeklyScheduledGroupOccurrenceSlot[] {
  if (!referenceToday || !/^\d{4}-\d{2}-\d{2}$/.test(referenceToday.trim())) {
    return [...occurrences];
  }
  const todayTrim = referenceToday.trim();
  const minThreshold = Number.isFinite(referenceTodayMinute) ? referenceTodayMinute : 0;
  return occurrences.filter((slot) => {
    if (slot.date > todayTrim) return true;
    if (slot.date < todayTrim) return false;
    return parseClockMinutesSafe(slot.endTime) > minThreshold;
  });
}
