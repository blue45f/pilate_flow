import type {
  ApparatusType,
  ClassBlockCategory,
  DifficultyLevel,
  LayerMode,
  PilatesExercise,
  SavedSequence,
  SequenceStep,
} from '../types/pilates';
import { APPARATUS_LABELS } from '../data/pilatesCatalog';
import { isExerciseAuthoringEligible } from './exerciseAuthoring';
import {
  classifyExerciseMuscleChains,
  computeSessionChainAndTransitionAnalytics,
  formatFourWeekChainEfficiencySummaryReportKo,
  type FourWeekGroupChainEfficiencyTrend,
  type SessionChainTransitionAnalytics,
} from './sessionChainTransitionAnalytics';
import { resolveStudio3DMotionForExercise } from './studio3dMotionCatalog';

export type CurriculumThemeId =
  | 'posture-core'
  | 'lower-glute-sculpt'
  | 'spine-shoulder-relief'
  | 'athletic-reformer-flow';

export interface CurriculumThemeOption {
  id: CurriculumThemeId;
  labelKo: string;
  summaryKo: string;
  preferredBlocks: readonly ClassBlockCategory[];
}

export const CURRICULUM_THEME_OPTIONS: readonly CurriculumThemeOption[] = [
  {
    id: 'posture-core',
    labelKo: '체형 정렬 & 심부 코어 4주 완성',
    summaryKo: '골반·늑골 중립 인지부터 다열근·복횡근 통합 제어까지 단계별 완성',
    preferredBlocks: ['warmup', 'footwork', 'bridging', 'core', 'upper-body', 'cooldown'],
  },
  {
    id: 'lower-glute-sculpt',
    labelKo: '하지 정렬 & 둔근 파워 4주 프로그램',
    summaryKo: '고관절-무릎-발목 정렬에서 시작해 편측 안정성과 둔근 근지구력 강화',
    preferredBlocks: ['warmup', 'footwork', 'lower-body', 'bridging', 'feet-in-straps', 'cooldown'],
  },
  {
    id: 'spine-shoulder-relief',
    labelKo: '흉추 가동성 & 라운드숄더 케어 4주',
    summaryKo: '견갑골 안정화·흉추 신전·회전 가동범위를 무리 없이 확장하는 케어 루틴',
    preferredBlocks: ['warmup', 'upper-body', 'extension', 'core', 'feet-in-straps', 'cooldown'],
  },
  {
    id: 'athletic-reformer-flow',
    labelKo: '전신 협응 & 애슬레틱 플로우 4주',
    summaryKo: '기초 컨트롤에서 코어-사지 협응, 플랭크·전신 연속 플로우로 빌드업',
    preferredBlocks: ['warmup', 'footwork', 'core', 'plank', 'lower-body', 'cooldown'],
  },
];

export interface CurriculumCalibrationProfile {
  readonly applied: boolean;
  readonly sourceSessionCount: number;
  readonly priorAnteriorPct: number | null;
  readonly priorPosteriorPct: number | null;
  readonly priorEfficiencyScore: number | null;
  readonly compensationTarget: 'posterior' | 'anterior' | 'balanced';
  readonly springClusteringBoost: boolean;
  readonly summaryBadgeKo: string;
  readonly detailReasonKo: string;
}

export interface ProgressiveWeekDraft {
  weekNumber: 1 | 2 | 3 | 4;
  weekBadgeKo: string;
  phaseFocusKo: string;
  coachingGoalKo: string;
  level: DifficultyLevel;
  defaultLayer: LayerMode;
  title: string;
  subtitle: string;
  apparatus: ApparatusType;
  targetMinutes: number;
  steps: SequenceStep[];
  leadThumb3dUrl: string;
  movementNamesKo: string[];
  chainAnalytics: SessionChainTransitionAnalytics;
}

export interface FourWeekCurriculumResult {
  curriculumId: string;
  theme: CurriculumThemeOption;
  groupLabelKo: string;
  apparatus: ApparatusType;
  apparatusLabelKo: string;
  targetMinutes: number;
  calibration: CurriculumCalibrationProfile;
  weeks: [
    ProgressiveWeekDraft,
    ProgressiveWeekDraft,
    ProgressiveWeekDraft,
    ProgressiveWeekDraft,
  ];
  honestNoteKo: string;
}

function levelRank(level: DifficultyLevel): number {
  if (level === '1.0') return 1;
  if (level === '1.5') return 2;
  return 3;
}

function normalizeSpringToken(raw: string | undefined): string {
  return (raw ?? '').trim().toUpperCase().replace(/\s+/g, '');
}

const WEEK_BLUEPRINTS: readonly {
  weekNumber: 1 | 2 | 3 | 4;
  weekBadgeKo: string;
  phaseFocusKo: string;
  coachingGoalKo: string;
  targetLevelOffset: 0 | 1 | 2;
  layer: LayerMode;
  reps: number;
}[] = [
  {
    weekNumber: 1,
    weekBadgeKo: '1주차 · 기초 정렬·인지',
    phaseFocusKo: '호흡·골반 중립 & 기구 저항 인지',
    coachingGoalKo: '과도한 긴장 없이 중립 정렬과 정확한 가동범위를 익힙니다.',
    targetLevelOffset: 0,
    layer: 'easy',
    reps: 8,
  },
  {
    weekNumber: 2,
    weekBadgeKo: '2주차 · 안정성·협응 연결',
    phaseFocusKo: '코어 안정화 & 상·하지 분리 협응',
    coachingGoalKo: '1주차 패턴 위에서 몸통 흔들림 없는 사지 협응을 연결합니다.',
    targetLevelOffset: 0,
    layer: 'standard',
    reps: 10,
  },
  {
    weekNumber: 3,
    weekBadgeKo: '3주차 · 근지구력·편측 제어',
    phaseFocusKo: '저항 확장 & 좌우 밸런스 강화',
    coachingGoalKo: '세트 집중도와 편측 컨트롤을 높여 목표 근육 지구력을 끌어올립니다.',
    targetLevelOffset: 1,
    layer: 'standard',
    reps: 10,
  },
  {
    weekNumber: 4,
    weekBadgeKo: '4주차 · 통합 플로우·마스터리',
    phaseFocusKo: '전신 연속 플로우 & 주체적 컨트롤',
    coachingGoalKo: '4주간 익힌 정렬·코어·호흡을 끊김 없는 시그니처 플로우로 통합합니다.',
    targetLevelOffset: 1,
    layer: 'hard',
    reps: 12,
  },
];

function resolveWeekLevel(baseLevel: DifficultyLevel, offset: 0 | 1 | 2): DifficultyLevel {
  const levels: DifficultyLevel[] = ['1.0', '1.5', '2.0'];
  const baseIdx = Math.max(0, levels.indexOf(baseLevel));
  return levels[Math.min(levels.length - 1, baseIdx + offset)];
}

function buildCalibrationProfile(
  trend?: FourWeekGroupChainEfficiencyTrend | null,
): CurriculumCalibrationProfile {
  if (
    !trend ||
    trend.totalSessionsInWindow <= 0 ||
    trend.overallAnteriorPct === null ||
    trend.overallPosteriorPct === null
  ) {
    return {
      applied: false,
      sourceSessionCount: 0,
      priorAnteriorPct: null,
      priorPosteriorPct: null,
      priorEfficiencyScore: null,
      compensationTarget: 'balanced',
      springClusteringBoost: false,
      summaryBadgeKo: '기본 표준 균형 편성 (최근 4주 기록 미적용)',
      detailReasonKo:
        '선택한 그룹의 최근 4주 완료 기록이 없어 테마 기본 전·후면 균형 비율로 1~4주차를 편성했습니다.',
    };
  }

  const ant = trend.overallAnteriorPct;
  const post = trend.overallPosteriorPct;
  const eff = trend.overallEfficiencyScore;
  const compensationTarget: CurriculumCalibrationProfile['compensationTarget'] =
    ant >= 58 ? 'posterior' : post >= 58 ? 'anterior' : 'balanced';
  const springClusteringBoost = eff !== null && eff < 86;

  if (compensationTarget === 'posterior') {
    return {
      applied: true,
      sourceSessionCount: trend.totalSessionsInWindow,
      priorAnteriorPct: ant,
      priorPosteriorPct: post,
      priorEfficiencyScore: eff,
      compensationTarget,
      springClusteringBoost,
      summaryBadgeKo: `최근 4주 전면 편중(${ant}:${post}) → 1~4주차 후면 체인 자동 보강${springClusteringBoost ? ' · 스프링 군집 최적화' : ''}`,
      detailReasonKo: `최근 4주(${trend.totalSessionsInWindow}회) 전면 체인 비중이 ${ant}%로 누적되어, 다음 4주 본운동에 신전·브릿징·둔근 후면 체인 비중을 높이고${springClusteringBoost ? ` 전환 효율(직전 ${eff}점) 개선을 위해 동일 스프링 동작을 인접 배치했습니다.` : ' 전·후면 균형을 맞췄습니다.'}`,
    };
  }

  if (compensationTarget === 'anterior') {
    return {
      applied: true,
      sourceSessionCount: trend.totalSessionsInWindow,
      priorAnteriorPct: ant,
      priorPosteriorPct: post,
      priorEfficiencyScore: eff,
      compensationTarget,
      springClusteringBoost,
      summaryBadgeKo: `최근 4주 후면 편중(${ant}:${post}) → 1~4주차 전면 코어 자동 보강${springClusteringBoost ? ' · 스프링 군집 최적화' : ''}`,
      detailReasonKo: `최근 4주(${trend.totalSessionsInWindow}회) 후면 체인 비중이 ${post}%로 누적되어, 다음 4주 본운동에 복부 심부 코어·굴곡 제어 비중을 높이고${springClusteringBoost ? ` 전환 효율(직전 ${eff}점) 개선을 위해 동일 스프링 동작을 인접 배치했습니다.` : ' 전·후면 균형을 맞췄습니다.'}`,
    };
  }

  return {
    applied: springClusteringBoost,
    sourceSessionCount: trend.totalSessionsInWindow,
    priorAnteriorPct: ant,
    priorPosteriorPct: post,
    priorEfficiencyScore: eff,
    compensationTarget: 'balanced',
    springClusteringBoost,
    summaryBadgeKo: springClusteringBoost
      ? `최근 4주 전·후면 균형(${ant}:${post}) 유지 · 스프링 전환 효율(${eff}점) 군집 보정`
      : `최근 4주 전·후면 균형(${ant}:${post}) 양호 · 교차 밸런스 유지`,
    detailReasonKo: springClusteringBoost
      ? `최근 4주(${trend.totalSessionsInWindow}회) 체인 비율은 균형적이나 전환 효율이 ${eff}점이어서, 1~4주차 본운동의 인접 스프링 호환성을 높여 세팅 전환 횟수를 줄였습니다.`
      : `최근 4주(${trend.totalSessionsInWindow}회) 전·후면 활성 비율(${ant}:${post})과 전환 효율(${eff ?? 90}점)이 모두 안정적이어서 균형 교차 흐름을 유지했습니다.`,
  };
}

/**
 * Generates a cohesive 4-Week Progressive Studio Curriculum (Weeks 1..4)
 * that shares foundational warmup/cooldown anchors while progressively advancing
 * main blocks across difficulty, layer, unilateral/flow demand, AND auto-calibrates
 * anterior/posterior chain ratios & spring transitions when `priorFourWeekTrend` is supplied.
 */
export function generateFourWeekCurriculum(input: {
  exercises: readonly PilatesExercise[];
  themeId?: CurriculumThemeId;
  apparatus?: ApparatusType;
  baseLevel?: DifficultyLevel;
  targetMinutes?: number;
  groupLabelKo?: string;
  priorFourWeekTrend?: FourWeekGroupChainEfficiencyTrend | null;
}): FourWeekCurriculumResult | null {
  const theme =
    CURRICULUM_THEME_OPTIONS.find((t) => t.id === input.themeId) ??
    CURRICULUM_THEME_OPTIONS[0];
  const apparatus: ApparatusType = input.apparatus ?? 'reformer';
  const baseLevel: DifficultyLevel = input.baseLevel ?? '1.0';
  const targetMinutes = Math.max(30, Math.min(90, input.targetMinutes ?? 50));
  const groupLabelKo = (input.groupLabelKo || '').trim() || '정규 클래스';
  const calibration = buildCalibrationProfile(input.priorFourWeekTrend);

  const exercisesById = new Map<string, PilatesExercise>(
    input.exercises.map((ex) => [ex.id, ex]),
  );

  const eligible = input.exercises.filter(
    (ex) => isExerciseAuthoringEligible(ex) && ex.apparatus === apparatus,
  );
  const fallbackPool =
    eligible.length >= 6
      ? eligible
      : input.exercises.filter((ex) => isExerciseAuthoringEligible(ex));

  if (fallbackPool.length < 4) return null;

  const curriculumStamp = Date.now();
  const curriculumId = `curr4w-${curriculumStamp}`;
  const stepCount = targetMinutes >= 50 ? 7 : 6;
  const perStepMin = Math.max(4, Math.round((targetMinutes / stepCount) * 2) / 2);

  // Pick warmup & cooldown anchors (favoring target chain slightly when calibrated so whole-class ratio shifts smoothly)
  const warmupPool = fallbackPool.filter((ex) => ex.blockCategory === 'warmup');
  const sharedWarmup =
    (calibration.compensationTarget === 'posterior'
      ? warmupPool.find((ex) => classifyExerciseMuscleChains(ex).posterior)
      : calibration.compensationTarget === 'anterior'
        ? warmupPool.find((ex) => classifyExerciseMuscleChains(ex).anterior)
        : undefined) ??
    warmupPool[0] ??
    fallbackPool[0]!;

  const cooldownPool = fallbackPool.filter(
    (ex) => ex.blockCategory === 'cooldown' && ex.id !== sharedWarmup.id,
  );
  const sharedCooldown =
    (calibration.compensationTarget === 'posterior'
      ? cooldownPool.find((ex) => classifyExerciseMuscleChains(ex).posterior)
      : calibration.compensationTarget === 'anterior'
        ? cooldownPool.find((ex) => classifyExerciseMuscleChains(ex).anterior)
        : undefined) ??
    cooldownPool[0] ??
    fallbackPool[fallbackPool.length - 1]!;

  const mainUseCounts = new Map<string, number>();

  const weeks = WEEK_BLUEPRINTS.map((bp) => {
    const weekLevel = resolveWeekLevel(baseLevel, bp.targetLevelOffset);
    const maxRank = levelRank(weekLevel);
    const weekUsedIds = new Set<string>([sharedWarmup.id, sharedCooldown.id]);
    const mainSlotCount = stepCount - 2;
    const middleBlocks = theme.preferredBlocks.filter(
      (b) => b !== 'warmup' && b !== 'cooldown',
    );

    const chosenMainExercises: PilatesExercise[] = [];
    for (let slot = 0; slot < mainSlotCount; slot += 1) {
      const desiredBlock = middleBlocks[(slot + bp.weekNumber - 1) % middleBlocks.length];
      const prevChosen =
        slot === 0 ? sharedWarmup : (chosenMainExercises[slot - 1] ?? sharedWarmup);
      const prevSpring = normalizeSpringToken(prevChosen.springs);
      const prevChains = classifyExerciseMuscleChains(prevChosen);

      // When compensating an imbalance, dedicate most main slots (all except 1 alternating slot) to the deficit chain
      const wantPosteriorSlot =
        calibration.compensationTarget === 'posterior' && slot !== mainSlotCount - 1;
      const wantAnteriorSlot =
        calibration.compensationTarget === 'anterior' && slot !== mainSlotCount - 1;

      const candidates = fallbackPool
        .filter((ex) => !weekUsedIds.has(ex.id) && levelRank(ex.level) <= maxRank)
        .map((cand) => {
          const chains = classifyExerciseMuscleChains(cand);
          const candSpring = normalizeSpringToken(cand.springs);
          let score = 0;

          // 1) Least-used across prior weeks keeps weekly progression fresh
          score -= (mainUseCounts.get(cand.id) ?? 0) * 140;

          // 2) Calibration chain compensation bonus
          if (wantPosteriorSlot) {
            if (chains.posterior && !chains.anterior) score += 260;
            else if (chains.posterior) score += 150;
            else if (chains.anterior && !chains.posterior) score -= 90;
          } else if (wantAnteriorSlot) {
            if (chains.anterior && !chains.posterior) score += 260;
            else if (chains.anterior) score += 150;
            else if (chains.posterior && !chains.anterior) score -= 90;
          } else {
            // Natural alternation when balanced or on the relief slot
            if (prevChains.anterior && !prevChains.posterior && chains.posterior) score += 45;
            if (prevChains.posterior && !prevChains.anterior && chains.anterior) score += 45;
            if (cand.blockCategory === desiredBlock) score += 85;
          }

          if (cand.blockCategory === desiredBlock) {
            score += wantPosteriorSlot || wantAnteriorSlot ? 40 : 85;
          }

          // 3) Spring transition efficiency clustering bonus
          if (prevSpring && candSpring && prevSpring === candSpring) {
            score += calibration.springClusteringBoost ? 190 : 35;
          }

          // 4) Week 3-4 unilateral & higher-level progression
          if (bp.weekNumber >= 3) {
            if (cand.isUnilateral) score += 28;
            score += levelRank(cand.level) * 12;
          } else {
            score -= levelRank(cand.level) * 10;
          }

          return { cand, score };
        })
        .sort((a, b) => b.score - a.score);

      const picked =
        candidates[0]?.cand ??
        fallbackPool.find((c) => !weekUsedIds.has(c.id)) ??
        fallbackPool[slot % fallbackPool.length]!;

      weekUsedIds.add(picked.id);
      mainUseCounts.set(picked.id, (mainUseCounts.get(picked.id) ?? 0) + 1);
      chosenMainExercises.push(picked);
    }

    // If springClusteringBoost is active, group chosen main exercises by spring setting so consecutive swaps drop cleanly
    const orderedMain = calibration.springClusteringBoost
      ? [...chosenMainExercises].sort((a, b) => {
          const sa = normalizeSpringToken(a.springs);
          const sb = normalizeSpringToken(b.springs);
          const warmSp = normalizeSpringToken(sharedWarmup.springs);
          if (sa === warmSp && sb !== warmSp) return -1;
          if (sb === warmSp && sa !== warmSp) return 1;
          return sa.localeCompare(sb);
        })
      : chosenMainExercises;

    const orderedExercises = [sharedWarmup, ...orderedMain, sharedCooldown];
    const steps: SequenceStep[] = orderedExercises.map((ex, idx) => {
      const isWarmOrCool = idx === 0 || idx === orderedExercises.length - 1;
      const stepLayer: LayerMode = isWarmOrCool
        ? bp.layer === 'hard'
          ? 'standard'
          : bp.layer
        : bp.layer;

      return {
        kind: 'exercise',
        stepId: `${curriculumId}-w${bp.weekNumber}-s${idx + 1}`,
        order: idx + 1,
        exerciseId: ex.id,
        blockCategory: ex.blockCategory,
        durationMin: perStepMin,
        explanationSec: bp.weekNumber === 1 ? 30 : 20,
        transitionSec: bp.weekNumber === 4 ? 12 : 18,
        repetitions: isWarmOrCool ? 8 : bp.reps,
        selectedLayer: stepLayer,
        instructorNote: `[${bp.weekBadgeKo}] ${bp.phaseFocusKo}`,
      };
    });

    // Adjust final main step slightly so total matches targetMinutes cleanly
    const currentTotal = steps.reduce((acc, st) => acc + st.durationMin, 0);
    const diff = Number((targetMinutes - currentTotal).toFixed(1));
    if (Math.abs(diff) >= 0.5 && steps.length >= 2) {
      const adjustIdx = steps.length - 2;
      steps[adjustIdx] = {
        ...steps[adjustIdx]!,
        durationMin: Math.max(
          2,
          Math.min(18, Number((steps[adjustIdx]!.durationMin + diff).toFixed(1))),
        ),
      };
    }

    const leadMotion = resolveStudio3DMotionForExercise(orderedMain[0] ?? sharedWarmup);
    const chainAnalytics = computeSessionChainAndTransitionAnalytics({
      steps,
      exercisesById,
    });

    return {
      weekNumber: bp.weekNumber,
      weekBadgeKo: bp.weekBadgeKo,
      phaseFocusKo: bp.phaseFocusKo,
      coachingGoalKo: bp.coachingGoalKo,
      level: weekLevel,
      defaultLayer: bp.layer,
      title: `[${groupLabelKo} · ${bp.weekNumber}주차] ${theme.labelKo.replace(/\s*4주.*$/, '')}`,
      subtitle: `${bp.phaseFocusKo} · Lv ${weekLevel}`,
      apparatus,
      targetMinutes,
      steps,
      leadThumb3dUrl: leadMotion.peakImg,
      movementNamesKo: orderedExercises.map((e) => e.nameKo),
      chainAnalytics,
    };
  }) as [
    ProgressiveWeekDraft,
    ProgressiveWeekDraft,
    ProgressiveWeekDraft,
    ProgressiveWeekDraft,
  ];

  return {
    curriculumId,
    theme,
    groupLabelKo,
    apparatus,
    apparatusLabelKo: APPARATUS_LABELS[apparatus].ko,
    targetMinutes,
    calibration,
    weeks,
    honestNoteKo:
      '4주 프로그램은 동일 웜업·쿨다운 앵커로 회원의 주간 성장 체감을 높이고 본운동 난이도·레이어·체인 비중을 점진 확장하는 강사용 참고 커리큘럼입니다.',
  };
}

/**
 * Converts a ProgressiveWeekDraft into a SavedSequence object ready for binder storage.
 */
export function buildSavedSequenceFromWeekDraft(
  week: ProgressiveWeekDraft,
  nowIso = new Date().toISOString(),
): SavedSequence {
  return {
    id: `seq-curr-w${week.weekNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: week.title,
    subtitle: week.subtitle,
    apparatus: week.apparatus,
    level: week.level,
    focusTags: [week.phaseFocusKo],
    targetMinutes: week.targetMinutes,
    createdAt: nowIso,
    updatedAt: nowIso,
    taughtCount: 0,
    steps: week.steps.map((st, idx) => ({ ...st, order: idx + 1 })),
  };
}

export function formatFourWeekCurriculumAndTrendReportKo(params: {
  readonly curriculum: FourWeekCurriculumResult;
  readonly priorFourWeekTrend?: FourWeekGroupChainEfficiencyTrend | null;
}): string {
  const { curriculum, priorFourWeekTrend } = params;
  const groupName = curriculum.groupLabelKo.trim() || '선택 그룹';

  const plannedAvgAnt = Math.round(
    curriculum.weeks.reduce((acc, wk) => acc + wk.chainAnalytics.anteriorRatioPct, 0) /
      curriculum.weeks.length,
  );
  const plannedAvgPost = 100 - plannedAvgAnt;
  const plannedAvgEff =
    Math.round(
      (curriculum.weeks.reduce(
        (acc, wk) => acc + wk.chainAnalytics.transitionEfficiencyScore,
        0,
      ) /
        curriculum.weeks.length) *
        10,
    ) / 10;

  const trendBlockLines: string[] = [];
  if (priorFourWeekTrend && priorFourWeekTrend.totalSessionsInWindow > 0) {
    const rawTrendReport = formatFourWeekChainEfficiencySummaryReportKo({
      trend: priorFourWeekTrend,
      groupLabelKo: groupName,
    });
    const strippedTrendLines = rawTrendReport
      .split('\n')
      .filter(
        (line) =>
          !line.startsWith('[필라테스 플로우') && !line.startsWith('• 대상 그룹:'),
      );
    trendBlockLines.push(...strippedTrendLines);
  } else {
    trendBlockLines.push(
      '• 최근 4주 완료 수업 기록: 연동된 완료 수업 기록 없음 (기본 전·후면 균형 및 동일 스프링 묶음 기준으로 편성)',
    );
  }

  const weekDesignLines = curriculum.weeks.flatMap((wk) => {
    const layerLabelKo =
      wk.defaultLayer === 'easy'
        ? '완화 레이어'
        : wk.defaultLayer === 'hard'
          ? '챌린지 레이어'
          : '표준 레이어';
    const previewMoves = wk.movementNamesKo.slice(0, 6).join(' → ');
    const extraCount = Math.max(0, wk.movementNamesKo.length - 6);
    const moveSummary = extraCount > 0 ? `${previewMoves} 외 ${extraCount}동작` : previewMoves;
    return [
      `  - ${wk.weekBadgeKo} | ${wk.phaseFocusKo} (Lv ${wk.level} · ${layerLabelKo}) · 예상 전·후면 ${wk.chainAnalytics.anteriorRatioPct}:${wk.chainAnalytics.posteriorRatioPct} · 전환 효율 ${wk.chainAnalytics.transitionEfficiencyScore}점`,
      `    목표: ${wk.coachingGoalKo}`,
      `    주요 동작(${wk.movementNamesKo.length}개): ${moveSummary}`,
    ];
  });

  return [
    '[필라테스 플로우 · 그룹 최근 4주 체인·전환 요약 & 4주 점진 커리큘럼 설계안]',
    `• 대상 그룹: ${groupName}`,
    `• 커리큘럼 테마: ${curriculum.theme.labelKo} (${curriculum.apparatusLabelKo} · 회당 ${curriculum.targetMinutes}분)`,
    `• 자동 보정 기준: ${curriculum.calibration.summaryBadgeKo} — ${curriculum.calibration.detailReasonKo}`,
    '',
    '[1] 최근 4주 수업 체인 균형 & 전환 효율 요약',
    ...trendBlockLines,
    '',
    '[2] 1~4주차 점진 커리큘럼 설계안',
    `• 4주 설계 평균: 예상 전·후면 ${plannedAvgAnt}:${plannedAvgPost} · 평균 전환 효율 ${plannedAvgEff}점`,
    ...weekDesignLines,
    `• 참고 안내: ${curriculum.honestNoteKo}`,
  ].join('\n');
}

export interface CompensatingGroupDraftResult {
  readonly title: string;
  readonly subtitle: string;
  readonly apparatus: ApparatusType;
  readonly level: DifficultyLevel;
  readonly targetMinutes: number;
  readonly compensationTarget: 'posterior' | 'anterior';
  readonly steps: SequenceStep[];
  readonly chainAnalytics: SessionChainTransitionAnalytics;
  readonly summaryKo: string;
}

export function buildCompensatingFiftyMinuteDraftForGroupTrend(params: {
  readonly exercises: readonly PilatesExercise[];
  readonly groupLabelKo: string;
  readonly trend: FourWeekGroupChainEfficiencyTrend;
  readonly preferredApparatus?: ApparatusType;
  readonly baseLevel?: DifficultyLevel;
  readonly targetMinutes?: number;
}): CompensatingGroupDraftResult | null {
  const targetMinutes = Math.max(20, Math.min(90, Math.round(params.targetMinutes ?? 50)));
  const priorAnt = params.trend.overallAnteriorPct ?? 50;
  const priorPost = params.trend.overallPosteriorPct ?? 50;
  const compensationTarget: 'posterior' | 'anterior' =
    priorAnt >= 62 ? 'posterior' : priorPost >= 62 ? 'anterior' : 'posterior';

  const apparatus: ApparatusType = params.preferredApparatus ?? 'reformer';
  const baseLevel: DifficultyLevel = params.baseLevel ?? '1.5';
  const themeId: CurriculumThemeId =
    compensationTarget === 'posterior' ? 'lower-glute-sculpt' : 'posture-core';

  const syntheticSkewTrend: FourWeekGroupChainEfficiencyTrend =
    params.trend.totalSessionsInWindow > 0 &&
    params.trend.overallAnteriorPct !== null &&
    params.trend.overallPosteriorPct !== null
      ? {
          ...params.trend,
          overallEfficiencyScore: Math.min(params.trend.overallEfficiencyScore ?? 80, 80),
        }
      : {
          ...params.trend,
          totalSessionsInWindow: 1,
          activeWeekCount: 1,
          overallAnteriorPct: compensationTarget === 'posterior' ? 75 : 25,
          overallPosteriorPct: compensationTarget === 'posterior' ? 25 : 75,
          overallEfficiencyScore: 80,
        };

  const generated = generateFourWeekCurriculum({
    exercises: params.exercises,
    themeId,
    apparatus,
    baseLevel,
    targetMinutes,
    groupLabelKo: params.groupLabelKo,
    priorFourWeekTrend: syntheticSkewTrend,
  });
  if (!generated) return null;

  const rankedWeeks = [...generated.weeks].sort((a, b) => {
    const aChain =
      compensationTarget === 'posterior'
        ? a.chainAnalytics.posteriorRatioPct
        : a.chainAnalytics.anteriorRatioPct;
    const bChain =
      compensationTarget === 'posterior'
        ? b.chainAnalytics.posteriorRatioPct
        : b.chainAnalytics.anteriorRatioPct;
    const aScore = aChain * 1.4 + a.chainAnalytics.transitionEfficiencyScore * 0.5;
    const bScore = bChain * 1.4 + b.chainAnalytics.transitionEfficiencyScore * 0.5;
    return bScore - aScore;
  });

  const pickedWeek = rankedWeeks[0] ?? generated.weeks[1];
  const calibratedSteps = pickedWeek.steps.map((st, idx) => ({
    ...st,
    stepId: `comp-50m-${Date.now()}-${idx + 1}`,
    order: idx + 1,
  }));

  const currentSum = calibratedSteps.reduce((acc, st) => acc + st.durationMin, 0);
  const diff = targetMinutes - currentSum;
  if (diff !== 0 && calibratedSteps.length > 0) {
    const adjustIdx = Math.max(0, Math.min(calibratedSteps.length - 2, 1));
    const targetStep = calibratedSteps[adjustIdx]!;
    calibratedSteps[adjustIdx] = {
      ...targetStep,
      durationMin: Math.max(2, Math.round((targetStep.durationMin + diff) * 10) / 10),
    };
  }

  const exercisesById = new Map(params.exercises.map((ex) => [ex.id, ex]));
  const chainAnalytics = computeSessionChainAndTransitionAnalytics({
    steps: calibratedSteps,
    exercisesById,
  });

  const groupName = params.groupLabelKo.trim() || '선택 반';
  const focusLabelKo =
    compensationTarget === 'posterior' ? '후면 신전·둔근 보완' : '전면 심부 코어 보완';
  const title = `${groupName} · ${focusLabelKo} ${targetMinutes}분 맞춤 초안`;
  const subtitle = `최근 4주 전·후면 ${priorAnt}:${priorPost} 보완 · 예상 전·후면 ${chainAnalytics.anteriorRatioPct}:${chainAnalytics.posteriorRatioPct} · 전환 효율 ${chainAnalytics.transitionEfficiencyScore}점`;
  const summaryKo = `'${groupName}'의 4주 체인 편중(${priorAnt}:${priorPost})을 보완하는 ${targetMinutes}분 ${focusLabelKo} 초안(전·후면 ${chainAnalytics.anteriorRatioPct}:${chainAnalytics.posteriorRatioPct} · 전환 효율 ${chainAnalytics.transitionEfficiencyScore}점)을 워크벤치에 생성했습니다.`;

  return {
    title,
    subtitle,
    apparatus,
    level: pickedWeek.level,
    targetMinutes,
    compensationTarget,
    steps: calibratedSteps,
    chainAnalytics,
    summaryKo,
  };
}

export function buildSavedSequenceFromCompensatingGroupDraft(
  draft: CompensatingGroupDraftResult,
  nowIso = new Date().toISOString(),
): SavedSequence {
  const focusTag =
    draft.compensationTarget === 'posterior' ? '후면 신전·둔근 보완' : '전면 심부 코어 보완';
  return {
    id: `seq-comp-4w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: draft.title,
    subtitle: draft.subtitle,
    apparatus: draft.apparatus,
    level: draft.level,
    focusTags: [focusTag],
    targetMinutes: draft.targetMinutes,
    createdAt: nowIso,
    updatedAt: nowIso,
    taughtCount: 0,
    steps: draft.steps.map((st, idx) => ({ ...st, order: idx + 1 })),
  };
}
