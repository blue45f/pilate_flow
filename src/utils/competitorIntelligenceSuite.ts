import { APPARATUS_LABELS, POSITION_LABELS, SPINAL_PLANE_LABELS } from '../data/pilatesCatalog';
import {
  ANATOMY_VISUAL_ZONE_META,
  getExerciseAnatomyInsight,
  type AnatomyVisualZone,
} from '../data/worldPilatesRepertoire1000';
import {
  ALL_INTERNALIZED_BY_ID,
  ALL_INTERNALIZED_PILATES_EXERCISES,
  inferMovementCareTags,
  type MovementCareTag,
} from '../data/completePilatesSpecialtyRepertoire';
import type {
  ApparatusType,
  DifficultyLevel,
  PilatesExercise,
  SequenceStep,
  SpinalPlane,
} from '../types/pilates';
import { isRestStep } from './sequenceEngine';

export interface MuscleDistributionSlice {
  readonly zone: AnatomyVisualZone;
  readonly labelKo: string;
  readonly minutes: number;
  readonly percentage: number;
}

export interface FlowRibbonSegment {
  readonly stepId: string;
  readonly order: number;
  readonly exerciseNameKo: string;
  readonly durationMin: number;
  readonly widthPct: number;
  readonly springsLabel: string;
  readonly positionLabelKo: string;
  readonly isUnilateral: boolean;
  readonly sidePaired: boolean;
}

export interface CareSwapSuggestion {
  readonly stepIndex: number;
  readonly currentExerciseId: string;
  readonly currentNameKo: string;
  readonly replacementExercise: PilatesExercise;
  readonly reasonKo: string;
}

export interface CompetitorSequenceTelemetry {
  readonly totalActiveMinutes: number;
  readonly exerciseStepCount: number;
  readonly springChangeCount: number;
  readonly postureChangeCount: number;
  readonly boxChangeCount: number;
  readonly unilateralTotalCount: number;
  readonly unilateralUnpairedCount: number;
  readonly muscleDistribution: readonly MuscleDistributionSlice[];
  readonly coveredPlanes: readonly SpinalPlane[];
  readonly missingPlanes: readonly SpinalPlane[];
  readonly flowRibbon: readonly FlowRibbonSegment[];
  readonly careCoverageCounts: Readonly<Record<'wrist' | 'neck' | 'lumbar', number>>;
}

export interface FreshRemixAngle {
  readonly id: string;
  readonly angleBadgeKo: string;
  readonly titleKo: string;
  readonly hookKo: string;
  readonly transformationSummaryKo: string;
  readonly targetAudienceKo: string;
  readonly remixedTitleKo: string;
  readonly remixedSubtitleKo: string;
  readonly applyMode: 'optimize-flow' | 'gentle-care' | 'eccentric-sculpt' | 'cardio-pulse' | 'home-bridge';
}

export type AdvisorVerdictVote = 'approve' | 'caution';

export interface AdvisorPerspectiveCard {
  readonly id: 'operator' | 'skeptic' | 'visionary' | 'customer' | 'finance';
  readonly roleBadgeKo: string;
  readonly personaTitleKo: string;
  readonly vote: AdvisorVerdictVote;
  readonly headlineKo: string;
  readonly rationaleKo: string;
  readonly metricEvidenceKo: string;
}

export interface FiveAdvisorPanelEvaluation {
  readonly approveCount: number;
  readonly cautionCount: number;
  readonly voteSplitLabelKo: string;
  readonly faultLineKo: string;
  readonly decisionFlipThresholdKo: string;
  readonly synthesizedVerdictKo: string;
  readonly advisors: readonly AdvisorPerspectiveCard[];
}

function resolveStepExercise(
  step: SequenceStep,
  exerciseMap: ReadonlyMap<string, PilatesExercise>,
): PilatesExercise | undefined {
  return exerciseMap.get(step.exerciseId) ?? ALL_INTERNALIZED_BY_ID.get(step.exerciseId);
}

/**
 * Tummee + Forme + Sequence Wiz inspired real-time biomechanical telemetry:
 * computes 6-zone muscle distribution, proportional spring/posture ribbon,
 * 5-plane spinal coverage, unilateral L/R balance, and joint-care readiness.
 */
export function analyzeSequenceCompetitorTelemetry(
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): CompetitorSequenceTelemetry {
  const exMap = new Map(exercises.map((ex) => [ex.id, ex]));
  const zoneMinutes: Record<AnatomyVisualZone, number> = {
    core: 0,
    glutes: 0,
    spine: 0,
    shoulder: 0,
    lateral: 0,
    hip: 0,
  };
  const planeSet = new Set<SpinalPlane>();

  let totalActiveMinutes = 0;
  let exerciseStepCount = 0;
  let springChangeCount = 0;
  let postureChangeCount = 0;
  let boxChangeCount = 0;
  let unilateralTotalCount = 0;
  let unilateralUnpairedCount = 0;

  let wristFriendlyCount = 0;
  let neckFriendlyCount = 0;
  let lumbarNeutralCount = 0;

  let prevSpring: string | null = null;
  let prevPosture: string | null = null;
  let prevBox: string | null = null;

  const rawRibbon: Array<Omit<FlowRibbonSegment, 'widthPct'>> = [];

  steps.forEach((step, idx) => {
    if (isRestStep(step)) return;
    const ex = resolveStepExercise(step, exMap);
    if (!ex) return;

    const dur = Math.max(0.5, step.durationMin);
    totalActiveMinutes += dur;
    exerciseStepCount += 1;

    const insight = getExerciseAnatomyInsight(ex);
    zoneMinutes[insight.anatomyVisualZone] += dur;

    for (const pl of ex.spinalPlanes) {
      planeSet.add(pl);
    }

    const effectiveSpring = (step.customSpringOverride ?? ex.springs ?? 'Bodyweight').trim();
    const effectiveBox = step.boxOverride ?? ex.box ?? 'none';
    const posture = ex.bodyPosition;

    if (prevSpring !== null && effectiveSpring !== prevSpring && ex.apparatus !== 'mat') {
      springChangeCount += 1;
    }
    if (prevPosture !== null && posture !== prevPosture) {
      postureChangeCount += 1;
    }
    if (prevBox !== null && effectiveBox !== prevBox) {
      boxChangeCount += 1;
    }

    prevSpring = effectiveSpring;
    prevPosture = posture;
    prevBox = effectiveBox;

    const sidePaired =
      !ex.isUnilateral ||
      step.sideMode === 'left-then-right' ||
      step.sideMode === 'right-then-left' ||
      /좌.*우|양쪽|교대/.test(step.instructorNote ?? '');

    if (ex.isUnilateral) {
      unilateralTotalCount += 1;
      if (!sidePaired) {
        unilateralUnpairedCount += 1;
      }
    }

    const careTags = inferMovementCareTags(ex);
    if (careTags.includes('wrist-friendly')) wristFriendlyCount += 1;
    if (careTags.includes('neck-friendly')) neckFriendlyCount += 1;
    if (careTags.includes('low-back-neutral')) lumbarNeutralCount += 1;

    rawRibbon.push({
      stepId: step.stepId,
      order: idx + 1,
      exerciseNameKo: ex.nameKo,
      durationMin: Number(dur.toFixed(1)),
      springsLabel: effectiveSpring === 'Bodyweight' ? '맨몸' : effectiveSpring,
      positionLabelKo: POSITION_LABELS[posture].ko.split(' ')[0] ?? posture,
      isUnilateral: ex.isUnilateral,
      sidePaired,
    });
  });

  const safeTotal = Math.max(0.5, totalActiveMinutes);
  const zones: AnatomyVisualZone[] = ['core', 'glutes', 'spine', 'shoulder', 'lateral', 'hip'];
  const muscleDistribution: MuscleDistributionSlice[] = zones.map((zone) => {
    const mins = Number(zoneMinutes[zone].toFixed(1));
    return {
      zone,
      labelKo: ANATOMY_VISUAL_ZONE_META[zone].labelKo,
      minutes: mins,
      percentage: totalActiveMinutes > 0 ? Math.round((zoneMinutes[zone] / safeTotal) * 100) : 0,
    };
  });

  const allPlanes: SpinalPlane[] = ['neutral', 'flexion', 'extension', 'lateral', 'rotation'];
  const coveredPlanes = allPlanes.filter((pl) => planeSet.has(pl));
  const missingPlanes = allPlanes.filter((pl) => !planeSet.has(pl));

  const flowRibbon: FlowRibbonSegment[] = rawRibbon.map((seg) => ({
    ...seg,
    widthPct: Number(((seg.durationMin / safeTotal) * 100).toFixed(1)),
  }));

  return {
    totalActiveMinutes: Number(totalActiveMinutes.toFixed(1)),
    exerciseStepCount,
    springChangeCount,
    postureChangeCount,
    boxChangeCount,
    unilateralTotalCount,
    unilateralUnpairedCount,
    muscleDistribution,
    coveredPlanes,
    missingPlanes,
    flowRibbon,
    careCoverageCounts: {
      wrist: wristFriendlyCount,
      neck: neckFriendlyCount,
      lumbar: lumbarNeutralCount,
    },
  };
}

/**
 * 1-Tap Unilateral Left/Right Symmetry Auto-Pairing:
 * Ensures every unlocked unilateral exercise step explicitly pairs left-then-right
 * with balanced per-side timing guidance in instructorNote.
 */
export function buildAutoBalancedUnilateralSteps(
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): { nextSteps: SequenceStep[]; updatedCount: number } {
  const exMap = new Map(exercises.map((ex) => [ex.id, ex]));
  let updatedCount = 0;

  const nextSteps = steps.map((step) => {
    if (step.locked || isRestStep(step)) return step;
    const ex = resolveStepExercise(step, exMap);
    if (!ex || !ex.isUnilateral) return step;

    const alreadyPaired =
      step.sideMode === 'left-then-right' || step.sideMode === 'right-then-left';
    if (alreadyPaired) return step;

    updatedCount += 1;
    const halfMin = Number((step.durationMin / 2).toFixed(1));
    const sideNote = `좌·우 대칭 진행 (각 ${halfMin}분 동일 카운트)`;
    const mergedNote = step.instructorNote?.trim()
      ? step.instructorNote.includes('좌·우 대칭')
        ? step.instructorNote
        : `${step.instructorNote.trim()} · ${sideNote}`
      : sideNote;

    return {
      ...step,
      sideMode: 'left-then-right' as const,
      instructorNote: mergedNote,
    };
  });

  return { nextSteps, updatedCount };
}

/**
 * Finds joint-friendly replacement movements from the 2,110+ internalized repertoire
 * for steps that challenge a requested care constraint (wrist, neck, or low-back).
 */
export function findJointCareSwapsForSequence(
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
  careFocus: 'wrist-friendly' | 'neck-friendly' | 'low-back-neutral',
): readonly CareSwapSuggestion[] {
  const exMap = new Map(exercises.map((ex) => [ex.id, ex]));
  const usedIds = new Set(steps.map((s) => s.exerciseId));
  const suggestions: CareSwapSuggestion[] = [];

  const focusNameKo =
    careFocus === 'wrist-friendly'
      ? '손목 체중 부하 완화'
      : careFocus === 'neck-friendly'
        ? '경추 컬업 긴장 완화'
        : '요추 중립 보호';

  steps.forEach((step, idx) => {
    if (step.locked || isRestStep(step)) return;
    const current = resolveStepExercise(step, exMap);
    if (!current) return;

    const tags = inferMovementCareTags(current);
    if (tags.includes(careFocus)) return;

    // Find best matching care-compliant alternative on the same apparatus & blockCategory
    const replacement = ALL_INTERNALIZED_PILATES_EXERCISES.find(
      (cand) =>
        !usedIds.has(cand.id) &&
        cand.apparatus === current.apparatus &&
        cand.blockCategory === current.blockCategory &&
        Number(cand.level) <= Number(current.level) &&
        (cand as { careTags?: readonly MovementCareTag[] }).careTags?.includes(careFocus),
    ) ??
      ALL_INTERNALIZED_PILATES_EXERCISES.find(
        (cand) =>
          !usedIds.has(cand.id) &&
          cand.apparatus === current.apparatus &&
          cand.blockCategory === current.blockCategory &&
          Number(cand.level) <= Number(current.level) &&
          inferMovementCareTags(cand).includes(careFocus),
      );

    if (replacement) {
      usedIds.add(replacement.id);
      suggestions.push({
        stepIndex: idx,
        currentExerciseId: current.id,
        currentNameKo: current.nameKo,
        replacementExercise: replacement,
        reasonKo: `${focusNameKo} 기준에 맞춰 같은 ${APPARATUS_LABELS[current.apparatus].ko} 구간 동작으로 대체합니다.`,
      });
    }
  });

  return suggestions;
}

/**
 * @generate-fresh-ideas Skill Integration:
 * Generates 5 genuinely orthogonal class remix angles (never repetitive summaries).
 */
export function generateFiveOrthogonalClassAngles(
  title: string,
  apparatus: ApparatusType | 'mixed',
  level: DifficultyLevel,
  telemetry: CompetitorSequenceTelemetry,
): readonly FreshRemixAngle[] {
  const appKo = apparatus === 'mixed' ? '혼합 기구' : APPARATUS_LABELS[apparatus].ko;
  const baseName = title.trim() || `${appKo} 50분 시퀀스`;

  return [
    {
      id: 'angle-zero-transition',
      angleBadgeKo: '각도 01 · 무전환 미니멀 동선',
      titleKo: '스프링·자세 전환을 절반으로 줄인 몰입 플로우',
      hookKo: `현재 스프링 변경 ${telemetry.springChangeCount}회·자세 변경 ${telemetry.postureChangeCount}회를 압축해 흐름 끊김을 없앱니다.`,
      transformationSummaryKo:
        '오프닝과 마무리 호흡은 고정한 채 동일 스프링·동일 자세 블록끼리 묶어 회원의 집중도와 실제 운동 밀도를 높입니다.',
      targetAudienceKo: '6:1 그룹 수업 전환 지연을 줄이고 싶은 강사',
      remixedTitleKo: `${baseName} · 무전환 몰입 플로우`,
      remixedSubtitleKo: `${appKo} Lv ${level} · 스프링·자세 동선 최소화 리믹스`,
      applyMode: 'optimize-flow',
    },
    {
      id: 'angle-joint-gentle',
      angleBadgeKo: '각도 02 · 손목·목·허리 제로 부담',
      titleKo: '직장인 손목·거북목 배려 중립 척추 리셋',
      hookKo: '전완 지지·헤드다운·중립 힌지 변형으로 관절 불편 없이 심부 안정화근만 선명하게 깨웁니다.',
      transformationSummaryKo:
        '손바닥 지지 플랭크와 지속 컬업 구간을 전완 박스·천골 지지 동작으로 치환하고 전체 레이어를 완화(Easy) 기준으로 정돈합니다.',
      targetAudienceKo: '손목·목 피로를 자주 호소하는 오피스 저녁반·입문반',
      remixedTitleKo: `${baseName} · 관절 편안 중립 리셋`,
      remixedSubtitleKo: `${appKo} · 손목·목·허리 부담 완화 리믹스`,
      applyMode: 'gentle-care',
    },
    {
      id: 'angle-eccentric-sculpt',
      angleBadgeKo: '각도 03 · 4초 편심성 슬로우 스컬프',
      titleKo: '반동을 완전히 지운 4-2-4 심부 타임 언더 텐션',
      hookKo: '횟수를 늘리는 대신 복귀 구간을 4초로 늦춰 가벼운 저항에서도 속근육 떨림을 극대화합니다.',
      transformationSummaryKo:
        '메인 블록에 정점 2초 유지와 4초 편심성 복귀 큐를 주입하고 심화(Hard) 레이어 제어 포인트를 활성화합니다.',
      targetAudienceKo: '정체기를 겪는 중·상급 장기 수강생 그룹',
      remixedTitleKo: `${baseName} · 4초 편심성 딥 스컬프`,
      remixedSubtitleKo: `${appKo} · 정점 홀드 & 편심성 브레이크 강화`,
      applyMode: 'eccentric-sculpt',
    },
    {
      id: 'angle-boutique-interval',
      angleBadgeKo: '각도 04 · 부티크 리듬 앤 엔드레인지 펄스',
      titleKo: '정점 마이크로 3펄스와 호흡 비트를 결합한 활력 클래스',
      hookKo: '차분한 정렬 워밍업 위에 하체·코어 정점 3펄스 웨이브를 얹어 수업 직후 개운한 성취감을 남깁니다.',
      transformationSummaryKo:
        '하체·둔근·코어 메인 구간의 마지막 30초를 2cm 엔드레인지 펄스 피니시로 구성해 탄력과 심박 리듬을 동시에 끌어올립니다.',
      targetAudienceKo: '운동감과 땀 나는 성취감을 선호하는 주말·저녁 부티크 클래스',
      remixedTitleKo: `${baseName} · 엔드레인지 리듬 스컬프`,
      remixedSubtitleKo: `${appKo} · 정점 3펄스 & 호흡 리듬 업그레이드`,
      applyMode: 'cardio-pulse',
    },
    {
      id: 'angle-home-retention',
      angleBadgeKo: '각도 05 · 수업 후 10분 홈케어 연결팩',
      titleKo: '센터 수업을 집까지 이어 주는 자율 AI 코치 숙제 루틴',
      hookKo: '오늘 수업의 핵심 타겟 근육을 집에서 매트 하나로 복습하도록 연결해 재등록 체감 가치를 높입니다.',
      transformationSummaryKo:
        '수업 핵심 움직임과 짝을 이루는 매트·소도구 동작 자막(.srt) 및 1페이지 큐시트를 생성해 회원 자율 연습과 연결합니다.',
      targetAudienceKo: '1:1 프라이빗 관리 및 주 1~2회 수강생 홈케어 연계',
      remixedTitleKo: `${baseName} · 홈케어 브릿지 에디션`,
      remixedSubtitleKo: `${appKo} · 수업-홈케어 자율 AI 코치 연동`,
      applyMode: 'home-bridge',
    },
  ];
}

/**
 * @get-more-perspectives Skill Integration:
 * Stress-tests the active sequence across 5 distinct committed lenses
 * with an explicit Vote Split, Core Fault Line, Quantitative Decision-Flip Threshold, and Verdict.
 */
export function evaluateFiveAdvisorSequencePanel(
  targetMinutes: number,
  level: DifficultyLevel,
  telemetry: CompetitorSequenceTelemetry,
): FiveAdvisorPanelEvaluation {
  const deltaMin = Number((telemetry.totalActiveMinutes - targetMinutes).toFixed(1));
  const transitionLoad =
    telemetry.springChangeCount + telemetry.boxChangeCount * 2 + Math.floor(telemetry.postureChangeCount * 0.7);

  // 1. Operator (현장 수석 강사)
  const operatorApprove = transitionLoad <= 11 && Math.abs(deltaMin) <= 4;
  const operator: AdvisorPerspectiveCard = {
    id: 'operator',
    roleBadgeKo: '01 현장 수석 강사',
    personaTitleKo: '그룹 동선 · 세팅 마찰 검증',
    vote: operatorApprove ? 'approve' : 'caution',
    headlineKo: operatorApprove
      ? '기구 세팅 전환이 매끄러워 그룹 수업에서도 큐잉 여유가 충분합니다'
      : '스프링·박스·자세 전환이 잦아 실제 수업에서 3~5분 지연될 수 있습니다',
    rationaleKo: operatorApprove
      ? '동작 간 기구 변경 횟수가 적정 범위 안에 있어 강사가 기구 세팅 대신 회원 자세 관찰에 집중할 수 있습니다.'
      : '그룹 수업에서 박스 이동과 잦은 스프링 변경은 흐름을 끊기 쉽습니다. 동일 스프링 블록끼리 묶어 전환을 줄이세요.',
    metricEvidenceKo: `스프링 변경 ${telemetry.springChangeCount}회 · 박스 변경 ${telemetry.boxChangeCount}회 · 자세 전환 ${telemetry.postureChangeCount}회`,
  };

  // 2. Skeptic (생체역학·안전 검증)
  const skepticApprove =
    telemetry.missingPlanes.length <= 2 && telemetry.unilateralUnpairedCount === 0;
  const missingPlanesKo =
    telemetry.missingPlanes.map((p) => SPINAL_PLANE_LABELS[p].ko.split(' ')[0]).join('·') || '없음';
  const skeptic: AdvisorPerspectiveCard = {
    id: 'skeptic',
    roleBadgeKo: '02 생체역학 검증',
    personaTitleKo: '척추 평면 · 좌우 대칭 감사',
    vote: skepticApprove ? 'approve' : 'caution',
    headlineKo: skepticApprove
      ? '척추 다평면 자극과 편측 좌우 대칭 배분이 균형 있게 설계되었습니다'
      : '편측 좌우 미배분 또는 누락된 척추 움직임 평면을 보완하면 완성도가 올라갑니다',
    rationaleKo:
      telemetry.unilateralUnpairedCount > 0
        ? `편측 동작 ${telemetry.unilateralUnpairedCount}개의 좌우 대칭 진행 메모가 비어 있어 한쪽 시간이 짧아질 위험이 있습니다.`
        : `누락 평면(${missingPlanesKo}) 동작을 워밍업이나 쿨다운에 1개 추가하면 3차원 척추 균형이 완성됩니다.`,
    metricEvidenceKo: `누락 척추 평면: ${missingPlanesKo} · 좌우 미지정 편측 ${telemetry.unilateralUnpairedCount}개`,
  };

  // 3. Visionary (부티크 프로그램 디렉터)
  const sortedZones = [...telemetry.muscleDistribution].sort((a, b) => b.percentage - a.percentage);
  const topZone = sortedZones[0];
  const visionaryApprove = telemetry.exerciseStepCount >= 6 && (topZone?.percentage ?? 0) <= 58;
  const visionary: AdvisorPerspectiveCard = {
    id: 'visionary',
    roleBadgeKo: '03 프로그램 디렉터',
    personaTitleKo: '수업 기승전결 · 시그니처 몰입도',
    vote: visionaryApprove ? 'approve' : 'caution',
    headlineKo: visionaryApprove
      ? '주력 타겟 부위와 보조 안정화 부위의 강약 리듬이 선명합니다'
      : '특정 부위에 비중이 편중되거나 단계 구성이 단조로워 피로가 빨리 올 수 있습니다',
    rationaleKo: visionaryApprove
      ? `${topZone?.labelKo ?? '핵심 부위'}(${topZone?.percentage ?? 0}%)를 중심으로 전신 협응 흐름이 자연스럽게 이어집니다.`
      : '주력 부위 직후 반대 사슬이나 호흡 가동성 블록을 배치해 근육 피로를 분산하고 클라이맥스 집중도를 높이세요.',
    metricEvidenceKo: `최다 비중: ${topZone?.labelKo ?? '코어'} ${topZone?.percentage ?? 0}% · 총 ${telemetry.exerciseStepCount}단계`,
  };

  // 4. Customer (수강 회원 체감)
  const gentleRatio =
    telemetry.exerciseStepCount > 0
      ? Math.round((telemetry.careCoverageCounts.wrist / telemetry.exerciseStepCount) * 100)
      : 100;
  const customerApprove = gentleRatio >= 50 || level === '2.0';
  const customer: AdvisorPerspectiveCard = {
    id: 'customer',
    roleBadgeKo: '04 수강 회원 체감',
    personaTitleKo: '관절 편안함 · 따라 하기 난이도',
    vote: customerApprove ? 'approve' : 'caution',
    headlineKo: customerApprove
      ? '손목·목 부담이 과도하지 않아 회원이 목표 근육 자극에 온전히 집중할 수 있습니다'
      : '손목 지지나 목 긴장 동작 비중이 높아 컨디션 저하 회원을 위한 완화 옵션이 필요합니다',
    rationaleKo: customerApprove
      ? '지지 자세가 고르게 분산되어 초중급 회원도 관절 불편보다 개운한 코어·둔근 사용감을 먼저 느끼는 구조입니다.'
      : '연속 플랭크나 컬업 구간 중 1~2개를 전완 지지·헤드다운 완화 변형으로 안내하면 회원 만족도가 크게 높아집니다.',
    metricEvidenceKo: `손목 편안 동작 ${telemetry.careCoverageCounts.wrist}/${telemetry.exerciseStepCount}개 · 목 편안 ${telemetry.careCoverageCounts.neck}개`,
  };

  // 5. Finance / Studio Ops (센터 운영·회전율)
  const financeApprove = deltaMin <= 1.5 && deltaMin >= -5 && telemetry.boxChangeCount <= 2;
  const finance: AdvisorPerspectiveCard = {
    id: 'finance',
    roleBadgeKo: '05 센터 운영 · 회전율',
    personaTitleKo: '정시 종료 · 10분 기구 정돈 마진',
    vote: financeApprove ? 'approve' : 'caution',
    headlineKo: financeApprove
      ? '목표 수업 시간 안에 여유 있게 종료되어 다음 타임 기구 정돈과 피드백 시간이 확보됩니다'
      : '계획 시간이 목표 시간을 넘기거나 박스 정돈이 많아 다음 타임 입장 지연 위험이 있습니다',
    rationaleKo: financeApprove
      ? '50분 정시 종료와 10분 회전 마진이 지켜져 강사 피로도를 낮추고 회원 출석·재등록 접점 대화를 나눌 수 있습니다.'
      : '수업 종료 후 소독 및 스프링 원위치 시간 3분을 고려해 총 계획 시간을 목표 시간 이하로 맞추는 것을 권장합니다.',
    metricEvidenceKo: `계획 ${telemetry.totalActiveMinutes}분 / 목표 ${targetMinutes}분 (차이 ${deltaMin > 0 ? `+${deltaMin}` : deltaMin}분)`,
  };

  const advisors: readonly AdvisorPerspectiveCard[] = [
    operator,
    skeptic,
    visionary,
    customer,
    finance,
  ];
  const approveCount = advisors.filter((a) => a.vote === 'approve').length;
  const cautionCount = advisors.length - approveCount;

  const faultLineKo =
    '고강도 다변화 자극(프로그램 몰입도) vs 그룹 수업 세팅 전환 마찰·정시 종료 안정성 사이의 균형';

  const decisionFlipThresholdKo =
    '스프링 변경 7회 초과, 박스 변경 2회 초과, 또는 편측 좌우 미배분 동작이 1개 이상 남을 경우 즉시 [동선 최적화 + 편측 자동 대칭] 보완 후 진행으로 판단이 전환됩니다.';

  const synthesizedVerdictKo =
    approveCount >= 4
      ? `5인 자문단 중 ${approveCount}인이 즉시 수업 투입 적합으로 평가했습니다. 현장 회원 컨디션에 맞춰 실시간 AI 코치의 완화·심화 레이어만 유연하게 적용하세요.`
      : `자문단 ${cautionCount}인이 전환 동선 또는 좌우·평면 균형 보완을 제안했습니다. 아래 원클릭 [편측 좌우 자동 대칭] 또는 [동선 최적화]를 적용하면 안정적인 50분 진행이 가능합니다.`;

  return {
    approveCount,
    cautionCount,
    voteSplitLabelKo: `즉시 투입 ${approveCount} : 보완 권장 ${cautionCount}`,
    faultLineKo,
    decisionFlipThresholdKo,
    synthesizedVerdictKo,
    advisors,
  };
}

function formatSrtTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)},000`;
}

/**
 * Generates downloadable SubRip (.srt) voice-coaching captions for solo member practice,
 * studio widescreen TV display, or instructor Reels/Shorts video guides.
 */
export function buildSequenceSrtSubtitles(
  title: string,
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): string {
  const exMap = new Map(exercises.map((ex) => [ex.id, ex]));
  const blocks: string[] = [];
  let cursorSec = 0;
  let index = 1;

  if (steps.length === 0) {
    return `1\n00:00:00,000 --> 00:00:05,000\n${title || '필라테스 플로우'} · 동작을 추가하면 타임스탬프 자막이 생성됩니다.\n`;
  }

  for (const step of steps) {
    const stepTotalSec = Math.max(10, Math.round(step.durationMin * 60));
    if (isRestStep(step)) {
      blocks.push(
        `${index}\n${formatSrtTimestamp(cursorSec)} --> ${formatSrtTimestamp(cursorSec + stepTotalSec)}\n호흡을 고르며 기구 세팅을 정돈하고 수분을 보충합니다.\n`,
      );
      index += 1;
      cursorSec += stepTotalSec;
      continue;
    }

    const ex = resolveStepExercise(step, exMap);
    if (!ex) continue;

    const springText = (step.customSpringOverride ?? ex.springs) || '기본 세팅';
    const segLen = Math.max(4, Math.floor(stepTotalSec / 3));

    // Segment 1: Setup & Spring
    blocks.push(
      `${index}\n${formatSrtTimestamp(cursorSec)} --> ${formatSrtTimestamp(cursorSec + segLen)}\n[${ex.nameKo}] ${APPARATUS_LABELS[ex.apparatus].ko} (${springText}) 세팅 · ${ex.cues[0] ?? '시작 정렬을 맞춥니다.'}\n`,
    );
    index += 1;

    // Segment 2: Breath & Primary Cue
    blocks.push(
      `${index}\n${formatSrtTimestamp(cursorSec + segLen)} --> ${formatSrtTimestamp(cursorSec + segLen * 2)}\n호흡: ${ex.breathPattern || '내쉬는 숨에 중심을 연결합니다'} · ${ex.cues[1] ?? '반동 없이 일정한 속도로 움직이세요.'}\n`,
    );
    index += 1;

    // Segment 3: Eccentric Control & Precaution
    blocks.push(
      `${index}\n${formatSrtTimestamp(cursorSec + segLen * 2)} --> ${formatSrtTimestamp(cursorSec + stepTotalSec)}\n마무리 제어: ${ex.cues[2] ?? ex.precautions ?? '목과 어깨 긴장을 내려놓고 시작 위치로 돌아옵니다.'}\n`,
    );
    index += 1;

    cursorSec += stepTotalSec;
  }

  return blocks.join('\n');
}

/**
 * Builds a clean, studio-printable Markdown 1-Page Cue Sheet (Forme / Pilates Plans style).
 */
export function buildStudioPrintableCueSheetMarkdown(
  title: string,
  subtitle: string,
  targetMinutes: number,
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): string {
  const exMap = new Map(exercises.map((ex) => [ex.id, ex]));
  const telemetry = analyzeSequenceCompetitorTelemetry(steps, exercises);
  const lines: string[] = [
    `# ${title || '필라테스 수업 큐시트'}`,
    subtitle ? `> ${subtitle}` : '',
    '',
    `- 계획 시간: ${telemetry.totalActiveMinutes}분 / 목표 ${targetMinutes}분`,
    `- 총 단계: ${telemetry.exerciseStepCount}개 동작 · 스프링 변경 ${telemetry.springChangeCount}회 · 자세 전환 ${telemetry.postureChangeCount}회`,
    '',
    '| 순서 | 동작명 | 기구 · 스프링 | 자세 | 시간 | 핵심 호흡 · 정렬 큐 |',
    '| --- | --- | --- | --- | --- | --- |',
  ].filter((l) => l !== undefined);

  steps.forEach((step, i) => {
    if (isRestStep(step)) {
      lines.push(`| ${i + 1} | 휴식 · 전환 정돈 | - | - | ${step.durationMin}분 | 호흡 정리 및 다음 세팅 확인 |`);
      return;
    }
    const ex = resolveStepExercise(step, exMap);
    if (!ex) return;
    const sp = step.customSpringOverride ?? ex.springs ?? '-';
    const pos = POSITION_LABELS[ex.bodyPosition].ko.split(' ')[0] ?? ex.bodyPosition;
    const cue = (step.instructorNote?.trim() || ex.cues[0] || ex.breathPattern).replace(/\|/g, '·');
    lines.push(
      `| ${i + 1} | ${ex.nameKo}${ex.isUnilateral ? ' (좌·우)' : ''} | ${APPARATUS_LABELS[ex.apparatus].ko} · ${sp} | ${pos} | ${step.durationMin}분 | ${cue} |`,
    );
  });

  return lines.join('\n');
}
