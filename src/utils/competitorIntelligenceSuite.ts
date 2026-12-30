import { APPARATUS_LABELS, POSITION_LABELS } from '../data/pilatesCatalog';
import {
  ANATOMY_VISUAL_ZONE_META,
  getExerciseAnatomyInsight,
  type AnatomyVisualZone,
} from '../data/worldPilatesRepertoire1000';
import { inferMovementCareTags } from '../data/completePilatesSpecialtyRepertoire';
import type {
  ApparatusType,
  AutoGenerateCriteria,
  DifficultyLevel,
  PilatesExercise,
  SequenceStep,
  SpinalPlane,
} from '../types/pilates';
import { getExerciseEquipment } from '../data/equipmentCatalog';
import { matchesRegisteredInstructions } from '../features/exerciseTheory/demonstration';
import { isAutomaticMovement } from './exerciseAuthoring';
import { isHighRpeExtensionOrInversionStep } from './sequenceFlowAnalytics';
import { studioMovementAllowed, type StudioMovementOptions } from './competitorStudioOpsAndMastery';
import {
  exerciseMatchesCriteria,
  getMovementKey,
  getSequenceDurations,
  getStepTiming,
  isRestStep,
} from './sequenceEngine';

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
  readonly springSource: 'manual' | 'exercise' | 'none';
  readonly apparatusKo: string;
  readonly positionLabelKo: string;
  readonly isUnilateral: boolean;
  readonly sidePaired: boolean;
  readonly zone: AnatomyVisualZone;
}

export interface StudioTimeSlot {
  readonly stepId: string;
  readonly startSec: number;
  readonly durationSec: number;
  readonly kind: 'exercise' | 'rest' | 'missing';
  readonly title: string;
  readonly movement?: FlowRibbonSegment;
}

export interface CareSwapSuggestion {
  readonly stepIndex: number;
  readonly currentExerciseId: string;
  readonly currentNameKo: string;
  readonly replacementExercise: PilatesExercise;
  readonly reasonKo: string;
}

export interface CompetitorSequenceTelemetry {
  readonly timeline: readonly StudioTimeSlot[];
  readonly totalSec: number;
  readonly restSec: number;
  readonly hasNeutral: boolean;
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
  readonly applyMode:
    'optimize-flow' | 'gentle-care' | 'eccentric-sculpt' | 'cardio-pulse' | 'home-bridge';
}

export type AdvisorVerdictVote = 'approve' | 'caution';

export interface AdvisorPerspectiveCard {
  readonly id: 'time' | 'sides' | 'directions' | 'changes' | 'catalog';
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
  return exerciseMap.get(step.exerciseId);
}

export function formatPlanTime(seconds: number): string {
  const rounded = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(rounded / 60);
  const remaining = rounded % 60;
  return remaining ? (minutes ? minutes + '분 ' : '') + remaining + '초' : minutes + '분';
}

/** A spring label is a planned setting, never a measured force or effort level. */
function springPlan(
  step: SequenceStep,
  exercise: PilatesExercise,
): Pick<FlowRibbonSegment, 'springsLabel' | 'springSource'> {
  const manual = step.customSpringOverride?.trim();
  const label = manual || exercise.springs?.trim();
  if (
    !label ||
    exercise.apparatus === 'mat' ||
    exercise.apparatus === 'barrel' ||
    /^(?:bodyweight|맨몸|스프링 사용 없음|강사가 기구별 설정|없음|[-–—])$/i.test(label)
  ) {
    return { springsLabel: '', springSource: 'none' };
  }
  return { springsLabel: label, springSource: manual ? 'manual' : 'exercise' };
}

export function analyzeSequenceCompetitorTelemetry(
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): CompetitorSequenceTelemetry {
  const exMap = new Map(exercises.map((ex) => [ex.id, ex]));
  const zoneSeconds: Record<AnatomyVisualZone, number> = {
    core: 0,
    glutes: 0,
    spine: 0,
    shoulder: 0,
    lateral: 0,
    hip: 0,
  };
  const planeSet = new Set<SpinalPlane>();
  const timeline: StudioTimeSlot[] = [];
  const flowRibbon: FlowRibbonSegment[] = [];
  const totalSec = getSequenceDurations(steps).totalSec;
  let cursor = 0,
    activeSec = 0,
    restSec = 0;
  let springChangeCount = 0,
    postureChangeCount = 0,
    boxChangeCount = 0;
  let unilateralTotalCount = 0,
    unilateralUnpairedCount = 0;
  const careCoverageCounts = { wrist: 0, neck: 0, lumbar: 0 };
  let previous: { equipment: string; spring: string; posture: string; box: string } | undefined;

  for (const [index, step] of steps.entries()) {
    const durationSec = getStepTiming(step).totalSec;
    const slot = { stepId: step.stepId, startSec: cursor, durationSec };
    cursor += durationSec;
    if (isRestStep(step)) {
      restSec += durationSec;
      timeline.push({ ...slot, kind: 'rest', title: '휴식' });
      continue;
    }
    const ex = resolveStepExercise(step, exMap);
    if (!ex) {
      timeline.push({
        ...slot,
        kind: 'missing',
        title:
          ('historicalStepLabel' in step &&
            typeof step.historicalStepLabel === 'string' &&
            step.historicalStepLabel.trim()) ||
          '찾을 수 없는 동작',
      });
      previous = undefined;
      continue;
    }
    const zone = getExerciseAnatomyInsight(ex).anatomyVisualZone;
    zoneSeconds[zone] += durationSec;
    activeSec += durationSec;
    for (const plane of ex.spinalPlanes) planeSet.add(plane);
    const { springsLabel, springSource } = springPlan(step, ex);
    const equipment = getExerciseEquipment(ex).requiredEquipment.join('|');
    const box = step.boxOverride ?? ex.box;
    if (previous) {
      if (
        springsLabel &&
        previous.spring &&
        equipment === previous.equipment &&
        previous.spring !== springsLabel
      )
        springChangeCount++;
      if (previous.posture !== ex.bodyPosition) postureChangeCount++;
      if (previous.box !== box) boxChangeCount++;
    }
    previous = { equipment, spring: springsLabel, posture: ex.bodyPosition, box };
    const sidePaired =
      !ex.isUnilateral ||
      step.sideMode === 'left-then-right' ||
      step.sideMode === 'right-then-left';
    if (ex.isUnilateral) {
      unilateralTotalCount++;
      if (!sidePaired) unilateralUnpairedCount++;
    }
    const tags = inferMovementCareTags(ex);
    if (tags.includes('wrist-friendly')) careCoverageCounts.wrist++;
    if (tags.includes('neck-friendly')) careCoverageCounts.neck++;
    if (tags.includes('low-back-neutral')) careCoverageCounts.lumbar++;
    const movement: FlowRibbonSegment = {
      stepId: step.stepId,
      order: index + 1,
      exerciseNameKo: ex.nameKo,
      durationMin: durationSec / 60,
      widthPct: totalSec ? (durationSec * 100) / totalSec : 0,
      springsLabel,
      springSource,
      apparatusKo: APPARATUS_LABELS[ex.apparatus].ko,
      positionLabelKo: POSITION_LABELS[ex.bodyPosition].ko,
      isUnilateral: ex.isUnilateral,
      sidePaired,
      zone,
    };
    flowRibbon.push(movement);
    timeline.push({ ...slot, kind: 'exercise', title: ex.nameKo, movement });
  }
  const zones: AnatomyVisualZone[] = ['core', 'glutes', 'spine', 'shoulder', 'lateral', 'hip'];
  const muscleDistribution = zones.map((zone) => ({
    zone,
    labelKo: ANATOMY_VISUAL_ZONE_META[zone].labelKo,
    minutes: zoneSeconds[zone] / 60,
    percentage: activeSec ? Math.round((zoneSeconds[zone] * 100) / activeSec) : 0,
  }));
  const directions: SpinalPlane[] = ['flexion', 'extension', 'lateral', 'rotation'];
  return {
    timeline,
    totalSec,
    restSec,
    totalActiveMinutes: activeSec / 60,
    exerciseStepCount: flowRibbon.length,
    springChangeCount,
    postureChangeCount,
    boxChangeCount,
    unilateralTotalCount,
    unilateralUnpairedCount,
    muscleDistribution,
    coveredPlanes: directions.filter((plane) => planeSet.has(plane)),
    missingPlanes: directions.filter((plane) => !planeSet.has(plane)),
    hasNeutral: planeSet.has('neutral'),
    flowRibbon,
    careCoverageCounts,
  };
}

/** Preserve all explicit side choices. The stored duration already includes both sides. */
export function buildAutoBalancedUnilateralSteps(
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): { nextSteps: SequenceStep[]; updatedCount: number } {
  const byId = new Map(exercises.map((ex) => [ex.id, ex]));
  let updatedCount = 0;
  const nextSteps = steps.map((step) => {
    if (step.locked || isRestStep(step) || step.sideMode || step.timeEstimate) return step;
    const exercise = byId.get(step.exerciseId);
    if (
      !exercise?.isUnilateral ||
      !isAutomaticMovement(exercise) ||
      !matchesRegisteredInstructions(exercise)
    )
      return step;
    updatedCount++;
    return { ...step, sideMode: 'left-then-right' as const };
  });
  return { nextSteps, updatedCount };
}

export type SwapCare = 'wrist-friendly' | 'neck-friendly' | 'low-back-neutral';

export function findJointCareSwapsForSequence(
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
  careFocus: SwapCare,
  options: StudioMovementOptions & {
    maxLevel?: DifficultyLevel;
    criteria?: AutoGenerateCriteria;
  } = {},
): readonly CareSwapSuggestion[] {
  const byId = new Map(exercises.map((ex) => [ex.id, ex]));
  const used = new Set(steps.map((step) => step.exerciseId));
  const families = new Set(
    steps.flatMap((step) => {
      const current = byId.get(step.exerciseId);
      return current && !isRestStep(step) ? [getMovementKey(current)] : [];
    }),
  );
  const changes: CareSwapSuggestion[] = [];
  const label = {
    'wrist-friendly': '손목을 짚는 자세 줄이기',
    'neck-friendly': '머리를 드는 자세 줄이기',
    'low-back-neutral': '허리 중립 유지',
  }[careFocus];

  steps.forEach((step, index) => {
    if (
      step.locked ||
      isRestStep(step) ||
      step.instructorNote?.trim() ||
      step.customSpringOverride ||
      step.boxOverride ||
      step.headrestOverride ||
      step.footbarOverride ||
      step.propOverride ||
      step.motionStudy ||
      step.timeEstimate ||
      step.selectedLayer === 'hard' ||
      step.repetitions ||
      step.sets ||
      step.sideMode === 'left' ||
      step.sideMode === 'right'
    )
      return;
    const current = byId.get(step.exerciseId);
    if (
      !current ||
      !isAutomaticMovement(current) ||
      !matchesRegisteredInstructions(current) ||
      inferMovementCareTags(current).includes(careFocus)
    )
      return;
    const equipment = getExerciseEquipment(current).requiredEquipment;
    const replacement = exercises.find((candidate) => {
      if (
        used.has(candidate.id) ||
        candidate.apparatus !== current.apparatus ||
        candidate.blockCategory !== current.blockCategory ||
        candidate.level === '2.0' ||
        Number(candidate.level) > Number(current.level) ||
        candidate.id.includes('--') ||
        candidate.blockCategory === 'extension' ||
        candidate.isUnilateral !== current.isUnilateral ||
        families.has(getMovementKey(candidate)) ||
        isHighRpeExtensionOrInversionStep({ ...step, exerciseId: candidate.id }, candidate) ||
        !studioMovementAllowed(candidate, options, options.maxLevel ?? current.level, careFocus)
      )
        return false;
      const selected = getExerciseEquipment(candidate).requiredEquipment;
      return (
        selected.length === equipment.length &&
        selected.every((id) => equipment.includes(id)) &&
        (!options.criteria || exerciseMatchesCriteria(candidate, options.criteria))
      );
    });
    if (!replacement) return;
    used.add(replacement.id);
    families.add(getMovementKey(replacement));
    changes.push({
      stepIndex: index,
      currentExerciseId: current.id,
      currentNameKo: current.nameKo,
      replacementExercise: replacement,
      reasonKo: label,
    });
  });
  return changes;
}

export function generateFiveOrthogonalClassAngles(
  title: string,
  apparatus: ApparatusType | 'mixed',
  level: DifficultyLevel,
  telemetry: CompetitorSequenceTelemetry,
): readonly FreshRemixAngle[] {
  const group = apparatus === 'mixed' ? '여러 기구' : APPARATUS_LABELS[apparatus].ko;
  function choice(
    id: string,
    applyMode: FreshRemixAngle['applyMode'],
    titleKo: string,
    summary: string,
  ): FreshRemixAngle {
    return {
      id,
      applyMode,
      titleKo,
      angleBadgeKo: group,
      hookKo: summary,
      transformationSummaryKo: summary,
      targetAudienceKo: group,
      remixedTitleKo: title,
      remixedSubtitleKo: summary,
    };
  }
  return [
    choice(
      'angle-zero-transition',
      'optimize-flow',
      '동작 순서 다듬기',
      '기구와 자세를 바꾸는 순서를 조정하고 목표 시간에 맞춰요.',
    ),
    choice(
      'angle-joint-gentle',
      'gentle-care',
      '쉬운 설명으로 바꾸기',
      '잠그지 않은 본운동에 쉬운 단계의 설명을 써요.',
    ),
    choice(
      'angle-eccentric-sculpt',
      'eccentric-sculpt',
      '심화 설명으로 바꾸기',
      level === '2.0'
        ? '준비 운동 뒤에 오는 본운동에서만 심화 설명을 써요.'
        : '상급 수업에서만 선택할 수 있어요.',
    ),
    choice(
      'angle-boutique-interval',
      'cardio-pulse',
      '작게 반복하는 동작 표시',
      '작은 범위에서 반복하는 동작에만 메모를 더해요.',
    ),
    choice(
      'angle-home-retention',
      'home-bridge',
      '수업 순서 복사',
      `${telemetry.exerciseStepCount}개 동작과 쉬는 시간을 순서대로 복사해요.`,
    ),
  ];
}

/** Five transparent checks on the plan. No simulated opinions or safety rating. */
export function evaluateFiveAdvisorSequencePanel(
  targetMinutes: number,
  level: DifficultyLevel,
  telemetry: CompetitorSequenceTelemetry,
): FiveAdvisorPanelEvaluation {
  const { totalSec, restSec, exerciseStepCount, unilateralUnpairedCount, missingPlanes, timeline } =
    telemetry;
  const gap = totalSec - Math.round(targetMinutes * 60);
  const missing = timeline.filter((slot) => slot.kind === 'missing').length;
  const timeLabel = formatPlanTime(totalSec);
  const gapLabel =
    gap === 0
      ? '목표 시간과 같아요.'
      : formatPlanTime(Math.abs(gap)) + (gap > 0 ? ' 길어요.' : ' 짧아요.');
  const directionNames = {
    flexion: '굽히기',
    extension: '펴기',
    lateral: '옆으로 굽히기',
    rotation: '돌리기',
    neutral: '중립',
  };
  const missingLabels = missingPlanes.map((plane) => directionNames[plane]).join(' · ');
  function check(
    id: AdvisorPerspectiveCard['id'],
    topic: string,
    ok: boolean,
    headlineKo: string,
    details: string,
  ): AdvisorPerspectiveCard {
    return {
      id,
      roleBadgeKo: topic,
      personaTitleKo: topic,
      vote: ok && exerciseStepCount ? 'approve' : 'caution',
      headlineKo,
      rationaleKo: details,
      metricEvidenceKo: details,
    };
  }
  const advisors = [
    check(
      'time',
      '수업 시간',
      gap === 0,
      timeLabel,
      `목표 ${formatPlanTime(targetMinutes * 60)} · ${gapLabel}${restSec ? ' 휴식 ' + formatPlanTime(restSec) + ' 포함' : ''}`,
    ),
    check(
      'sides',
      '한쪽씩 하는 동작',
      !unilateralUnpairedCount,
      unilateralUnpairedCount
        ? `좌우 설정 ${unilateralUnpairedCount}개 확인`
        : telemetry.unilateralTotalCount
          ? '모두 양쪽으로 설정했어요.'
          : '한쪽씩 하는 동작이 없어요.',
      '한쪽만 따로 연습한다면 설정을 유지하세요.',
    ),
    check(
      'directions',
      '등의 움직임',
      !missingLabels,
      missingLabels ? '빠진 방향 · ' + missingLabels : '네 방향이 모두 들어 있어요.',
      '수업 목표에 필요한 방향을 골라요. 중립을 유지하는 동작은 따로 셉니다.',
    ),
    check(
      'changes',
      '기구와 자세',
      !telemetry.springChangeCount && !telemetry.postureChangeCount && !telemetry.boxChangeCount,
      `스프링 설정 ${telemetry.springChangeCount}회 · 자세 ${telemetry.postureChangeCount}회 · 박스 ${telemetry.boxChangeCount}회 변경`,
      '같은 기구에서 설정이 적힌 두 동작이 이어질 때만 스프링 변경을 세요.',
    ),
    check(
      'catalog',
      '동작 목록',
      !missing,
      missing ? `찾을 수 없는 동작 ${missing}개` : `동작 ${exerciseStepCount}개`,
      missing
        ? '빠진 동작을 다시 선택해야 해요.'
        : level === '2.0'
          ? '준비 운동과 기구 설정을 먼저 확인해 주세요.'
          : '회원이 연습한 동작인지 확인해 주세요.',
    ),
  ];
  const cautionCount = advisors.filter((row) => row.vote === 'caution').length;
  const summary = !exerciseStepCount
    ? '수업에 동작을 먼저 담아 주세요.'
    : missing
      ? '동작 목록을 먼저 확인해 주세요.'
      : gap
        ? '수업 시간을 확인해 주세요.'
        : unilateralUnpairedCount
          ? '좌우 설정을 확인해 주세요.'
          : '수업 전에 확인할 내용';
  return {
    advisors,
    approveCount: advisors.length - cautionCount,
    cautionCount,
    voteSplitLabelKo: `확인할 항목 ${cautionCount}개`,
    faultLineKo: summary,
    decisionFlipThresholdKo: gapLabel,
    synthesizedVerdictKo: summary,
  };
}

function formatSrtTimestamp(seconds: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)},000`;
}

function subtitleLines(step: SequenceStep, exercise?: PilatesExercise): string[] {
  if (isRestStep(step)) return ['잠시 쉬어 갈게요.'];
  if (!exercise) return ['동작 확인 필요'];
  if (!isAutomaticMovement(exercise))
    return [exercise.nameKo + ' · 담당 강사의 안내를 확인하세요.'];
  const side =
    step.sideMode === 'left'
      ? '왼쪽'
      : step.sideMode === 'right'
        ? '오른쪽'
        : step.sideMode === 'left-then-right'
          ? '왼쪽부터 양쪽'
          : step.sideMode === 'right-then-left'
            ? '오른쪽부터 양쪽'
            : '';
  return [
    [exercise.nameKo, side].filter(Boolean).join(' · '),
    exercise.cues[0],
    exercise.breathPattern,
  ]
    .filter(Boolean)
    .map((text) => text.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/** A missing movement still occupies its recorded time span. */
export function buildSequenceSrtSubtitles(
  _title: string,
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): string {
  const byId = new Map(exercises.map((item) => [item.id, item]));
  const captions: string[] = [];
  let cursor = 0;
  for (const step of steps) {
    const duration = getStepTiming(step).totalSec;
    const lines = subtitleLines(step, byId.get(step.exerciseId)).slice(0, duration);
    lines.forEach((text, i) => {
      const start = cursor + Math.floor((i * duration) / lines.length);
      const end = cursor + Math.floor(((i + 1) * duration) / lines.length);
      captions.push(
        [
          String(captions.length + 1),
          formatSrtTimestamp(start) + ' --> ' + formatSrtTimestamp(end),
          text,
          '',
        ].join('\n'),
      );
    });
    cursor += duration;
  }
  return captions.join('\n');
}

export function buildStudioPrintableCueSheetMarkdown(
  title: string,
  subtitle: string,
  targetMinutes: number,
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): string {
  const byId = new Map(exercises.map((ex) => [ex.id, ex]));
  const plan = analyzeSequenceCompetitorTelemetry(steps, exercises);
  const lines = [
    '# ' + (title.trim() || '필라테스 수업'),
    subtitle ? '> ' + subtitle : '',
    '',
    `수업 ${formatPlanTime(plan.totalSec)} · 목표 ${formatPlanTime(targetMinutes * 60)} · 휴식 ${formatPlanTime(plan.restSec)} 포함`,
    '',
    '| 순서 | 동작 | 기구와 설정 | 자세 | 시간 | 강사 메모 |',
    '| --- | --- | --- | --- | --- | --- |',
  ];
  const line = (cells: string[]) =>
    '| ' +
    cells.map((cell) => cell.replace(/\|/g, '·').replace(/\s+/g, ' ').trim() || '–').join(' | ') +
    ' |';
  for (const [index, slot] of plan.timeline.entries()) {
    const step = steps[index];
    const exercise = byId.get(step.exerciseId);
    const item = slot.movement;
    const side =
      step.sideMode === 'left'
        ? '왼쪽'
        : step.sideMode === 'right'
          ? '오른쪽'
          : item?.isUnilateral && item.sidePaired
            ? '양쪽'
            : '';
    const spring = item?.springsLabel
      ? item.springsLabel + (item.springSource === 'manual' ? ' (직접 입력)' : ' (동작 안내)')
      : '';
    const note =
      step.instructorNote?.trim() ||
      (slot.kind === 'missing'
        ? '동작 확인 필요'
        : slot.kind === 'rest'
          ? ''
          : exercise && isAutomaticMovement(exercise)
            ? exercise.cues[0]
            : '강사 확인 필요');
    lines.push(
      line([
        String(index + 1),
        [slot.title, side].filter(Boolean).join(' · '),
        [item?.apparatusKo, spring].filter(Boolean).join(' · '),
        item?.positionLabelKo ?? '',
        formatPlanTime(slot.durationSec),
        note ?? '',
      ]),
    );
  }
  return lines.join('\n');
}
