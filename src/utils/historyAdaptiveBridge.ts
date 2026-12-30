import type {
  ClassHistoryLog,
  DifficultyLevel,
  LayerMode,
  PilatesExercise,
  SequenceStep,
} from '../types/pilates';
import { getExerciseAvailability } from '../data/equipmentCatalog';
import { isAutomaticMovement } from './exerciseAuthoring';
import { applyTransitionAllowances, fitSequenceDuration, isRestStep } from './sequenceEngine';
import { isHighRpeExtensionOrInversionStep, isPreparationMovement } from './sequenceFlowAnalytics';

export type AdaptiveCautionTag = 'wrist' | 'neck' | 'lumbar' | 'knee' | 'shoulder' | 'hip';

export interface AdaptiveSubstitutionRecord {
  fromExerciseId: string;
  fromNameKo: string;
  toExerciseId: string;
  toNameKo: string;
  reasonKo: string;
}

export interface AdaptiveHistorySignalSummary {
  analyzedLogCount: number;
  sourceGroupLabelKo: string;
  latestSequenceTitle: string;
  latestTaughtAt: string;
  avgRating: number;
  dominantIntensity: 'relaxed' | 'moderate' | 'intense';
  cautionTags: AdaptiveCautionTag[];
  cautionLabelsKo: string[];
  /** A note to review, never a spring setting or a direction of change. */
  springLoadSignal: 'review' | 'keep';
  pacingSignal: 'trim-transitions' | 'keep' | 'expand-hold';
  recommendedLayer: LayerMode;
  recommendedLevel: DifficultyLevel;
  headlineKo: string;
  rationaleBulletsKo: string[];
}

export interface AdaptiveNextClassPrescription {
  signal: AdaptiveHistorySignalSummary;
  draftTitle: string;
  draftSubtitle: string;
  targetMinutes: number;
  steps: SequenceStep[];
  substitutions: AdaptiveSubstitutionRecord[];
  rotatedFreshCount: number;
  honestDisclaimerKo: string;
}

export const ADAPTIVE_BRIDGE_DISCLAIMER_KO =
  '지난 기록으로 만든 초안이에요. 수업 전에 동작과 기구 설정을 직접 확인해 주세요.';

const CAUTION_RULES: readonly {
  tag: AdaptiveCautionTag;
  labelKo: string;
  reflectionPattern: RegExp;
  isExerciseFlagged: (ex: PilatesExercise) => boolean;
}[] = [
  {
    tag: 'wrist',
    labelKo: '손목 지지 부담 완화',
    reflectionPattern: /손목|수근관|손바닥\s*압박|플랭크\s*부담|네발\s*부담/i,
    isExerciseFlagged: (ex) =>
      ex.blockCategory === 'plank' ||
      ex.bodyPosition === 'quadruped' ||
      /손목/.test(ex.precautions),
  },
  {
    tag: 'neck',
    labelKo: '경추·승모 긴장 완화',
    reflectionPattern: /목\s*(긴장|뻐근|통증|부담|불편)|경추|승모|헤드레스트|머리\s*들기/i,
    isExerciseFlagged: (ex) =>
      (ex.bodyPosition === 'supine' &&
        ex.spinalPlanes.includes('flexion') &&
        ex.blockCategory === 'core') ||
      /경추|목\s*긴장|목에\s*힘/.test(ex.precautions),
  },
  {
    tag: 'lumbar',
    labelKo: '요추 중립·코어 지지 우선',
    reflectionPattern: /허리|요추|신전\s*부담|과신전|골반\s*말림/i,
    isExerciseFlagged: (ex) =>
      ex.blockCategory === 'extension' ||
      ex.spinalPlanes.includes('extension') ||
      /요추\s*과신전|허리\s*꺾임/.test(ex.precautions),
  },
  {
    tag: 'knee',
    labelKo: '무릎 굴곡·체중 압박 완화',
    reflectionPattern: /무릎|슬개|무릎\s*꿇기|런지\s*부담/i,
    isExerciseFlagged: (ex) =>
      ex.bodyPosition === 'kneeling' || /무릎\s*통증|슬개/.test(ex.precautions),
  },
  {
    tag: 'shoulder',
    labelKo: '견갑 안정·상지 저항 완화',
    reflectionPattern: /어깨|견갑|회전근개|상체\s*버거움/i,
    isExerciseFlagged: (ex) =>
      (ex.blockCategory === 'upper-body' && ex.level === '2.0') ||
      /어깨\s*충돌|견갑\s*거상/.test(ex.precautions),
  },
  {
    tag: 'hip',
    labelKo: '고관절 집힘 완화·분절 가동',
    reflectionPattern: /고관절|서혜부|장요근\s*긴장|집힘/i,
    isExerciseFlagged: (ex) =>
      (ex.blockCategory === 'core' && ex.level === '2.0' && ex.bodyPosition === 'supine') ||
      /고관절\s*집힘|서혜부/.test(ex.precautions),
  },
];

/** Never use another group's notes to change a class. A record without a group
 * is considered on its own, even if several records lack a group identifier. */
function recentForGroup(logs: readonly ClassHistoryLog[], targetGroupId?: string) {
  const sorted = logs
    .filter((log) => !targetGroupId || targetGroupId === 'all' || log.groupId === targetGroupId)
    .sort((a, b) => Date.parse(b.taughtAt) - Date.parse(a.taughtAt));
  const latest = sorted[0];
  if (!latest?.groupId || latest.groupId === 'all') return sorted.slice(0, 1);
  return sorted.filter((row) => row.groupId === latest.groupId).slice(0, 4);
}

export function analyzeHistoryLogsForNextClass(
  logs: readonly ClassHistoryLog[],
  options?: { targetGroupId?: string; groupNameFallback?: string },
): AdaptiveHistorySignalSummary | null {
  const recent = recentForGroup(logs, options?.targetGroupId);
  const latest = recent[0];
  if (!latest) return null;
  const avgRating =
    Math.round((recent.reduce((sum, row) => sum + row.rating, 0) * 10) / recent.length) / 10;
  const dominantIntensity = latest.intensity;
  const notes = recent.map((row) => row.instructorReflection).join('\n');
  const rules = CAUTION_RULES.filter((rule) => rule.reflectionPattern.test(notes));
  const springLoadSignal = /스프링|장력|저항|\bsprings?\b/i.test(notes) ? 'review' : 'keep';
  const pacingSignal = /시간\s*(부족|촉박|초과|오버|모자람)|전환\s*길었|빠듯/.test(notes)
    ? 'trim-transitions'
    : /시간\s*남음|여유롭게\s*끝|일찍\s*종료/.test(notes)
      ? 'expand-hold'
      : 'keep';
  const recommendedLevel = latest.level;
  const sourceGroupLabelKo = latest.groupName || options?.groupNameFallback || '선택 반';
  const rationaleBulletsKo: string[] = [];
  if (springLoadSignal === 'review') {
    rationaleBulletsKo.push(
      '메모에 스프링이나 저항이 나와요. 동작에 따라 스프링이 움직임을 돕기도, 저항을 주기도 해요. 설정은 그대로 뒀어요.',
    );
  }
  if (rules.length) {
    rationaleBulletsKo.push('지난 메모에 나온 부위가 지금도 불편한지 먼저 물어보세요.');
  }
  if (pacingSignal === 'trim-transitions') {
    rationaleBulletsKo.push('지난번에 시간이 빠듯했어요. 기구를 바꿀 시간을 따로 확인해 주세요.');
  }
  if (!rationaleBulletsKo.length) {
    rationaleBulletsKo.push('지난 수업 순서와 설정을 바탕으로 다음 수업을 준비해 보세요.');
  }
  return {
    analyzedLogCount: recent.length,
    sourceGroupLabelKo,
    latestSequenceTitle: latest.sequenceTitle,
    latestTaughtAt: latest.taughtAt,
    avgRating,
    dominantIntensity,
    cautionTags: rules.map((rule) => rule.tag),
    cautionLabelsKo: rules.map((rule) => rule.labelKo),
    springLoadSignal,
    pacingSignal,
    recommendedLayer: dominantIntensity === 'intense' ? 'easy' : 'standard',
    recommendedLevel,
    headlineKo: sourceGroupLabelKo + ' · 다음 수업 초안',
    rationaleBulletsKo,
  };
}

/** Any instructor-specific setup belongs to this particular exercise and slot.
 * Do not silently transfer it to a different movement, even on the same machine. */
function keepsOwnSetup(step: SequenceStep) {
  return (
    step.locked ||
    step.customSpringOverride !== undefined ||
    step.footbarOverride !== undefined ||
    step.headrestOverride !== undefined ||
    step.boxOverride !== undefined ||
    step.propOverride !== undefined ||
    Boolean(step.instructorNote || step.motionStudy || step.timeEstimate)
  );
}

function sameSetup(from: PilatesExercise, to: PilatesExercise) {
  return (
    from.apparatus === to.apparatus &&
    from.blockCategory === to.blockCategory &&
    from.bodyPosition === to.bodyPosition &&
    from.springs === to.springs &&
    from.props.join('|') === to.props.join('|') &&
    (from.requiredEquipment ?? [from.apparatus]).join('|') ===
      (to.requiredEquipment ?? [to.apparatus]).join('|') &&
    from.spinalPlanes.join('|') === to.spinalPlanes.join('|') &&
    from.box === to.box &&
    from.footbar === to.footbar &&
    from.headrest === to.headrest &&
    from.isUnilateral === to.isUnilateral &&
    !to.id.startsWith('specialty-') &&
    !to.id.includes('--')
  );
}

export function buildAdaptiveNextClassDraft(input: {
  logs: readonly ClassHistoryLog[];
  exercises: readonly PilatesExercise[];
  ownedEquipment?: readonly string[];
  targetGroupId?: string;
  fallbackTargetMinutes?: number;
}): AdaptiveNextClassPrescription | null {
  const recent = recentForGroup(input.logs, input.targetGroupId);
  const latest = recent[0];
  const signal = analyzeHistoryLogsForNextClass(recent);
  if (!signal || !latest) return null;

  const equipment =
    input.ownedEquipment ??
    latest.criteriaSnapshot?.availableEquipment ??
    (latest.apparatus === 'mixed' ? [] : [latest.apparatus]);
  const props = latest.criteriaSnapshot?.preferredProps ?? [];
  const exerciseMap = new Map(input.exercises.map((ex) => [ex.id, ex]));
  const snapshot = latest.stepsSnapshot?.length ? latest.stepsSnapshot : null;
  const seed: SequenceStep[] = [];
  if (snapshot) {
    seed.push(...snapshot);
  } else {
    for (const id of latest.exerciseIds) {
      const move = exerciseMap.get(id);
      if (!move) return null;
      seed.push({
        kind: 'exercise',
        stepId: 'hist-seed-' + (seed.length + 1),
        order: seed.length + 1,
        exerciseId: move.id,
        blockCategory: move.blockCategory,
        durationMin: move.defaultDurationMin,
        selectedLayer: 'standard',
        explanationSec: 25,
      });
    }
  }

  const rules = CAUTION_RULES.filter((rule) => signal.cautionTags.includes(rule.tag));
  const used = new Set(seed.filter((step) => !isRestStep(step)).map((step) => step.exerciseId));
  if (!used.size) return null;
  const substitutions: AdaptiveSubstitutionRecord[] = [];
  let prepared = false;
  let rotatedFreshCount = 0;
  const draft: SequenceStep[] = [];
  for (const step of seed) {
    if (isRestStep(step)) {
      draft.push({ ...step });
      continue;
    }
    const source = exerciseMap.get(step.exerciseId);
    if (
      !source ||
      (latest.apparatus !== 'mixed' && source.apparatus !== latest.apparatus) ||
      Number(source.level) > Number(signal.recommendedLevel) ||
      !isAutomaticMovement(source) ||
      !getExerciseAvailability(source, equipment, props).possible
    ) {
      return null;
    }
    const caution = rules.find((rule) => rule.isExerciseFlagged(source));
    const highDemand = isHighRpeExtensionOrInversionStep(step, source);
    if (highDemand && !prepared) return null;
    if (isPreparationMovement(step, source)) prepared = true;

    // A one-line note cannot establish the spring's direction of action.
    // Keep every slot when a spring needs review, including short snapshots.
    const mayChange =
      signal.springLoadSignal !== 'review' &&
      !keepsOwnSetup(step) &&
      !highDemand &&
      source.blockCategory !== 'warmup' &&
      source.blockCategory !== 'cooldown' &&
      (caution || (rotatedFreshCount < 2 && draft.length > 0 && draft.length < seed.length - 1));
    const replacement = mayChange
      ? input.exercises.find(
          (move) =>
            !used.has(move.id) &&
            sameSetup(source, move) &&
            Number(move.level) <= Math.min(Number(signal.recommendedLevel), Number(source.level)) &&
            !rules.some((rule) => rule.isExerciseFlagged(move)) &&
            getExerciseAvailability(move, equipment, props).possible &&
            isAutomaticMovement(move) &&
            !isHighRpeExtensionOrInversionStep(step, move),
        )
      : undefined;
    if (!replacement) {
      draft.push({ ...step });
      continue;
    }
    used.add(replacement.id);
    if (!caution) rotatedFreshCount++;
    substitutions.push({
      fromExerciseId: source.id,
      fromNameKo: source.nameKo,
      toExerciseId: replacement.id,
      toNameKo: replacement.nameKo,
      reasonKo: caution?.labelKo ?? '같은 기구와 자세에서 하는 다른 동작',
    });
    draft.push({
      kind: 'exercise',
      stepId: step.stepId,
      order: step.order,
      exerciseId: replacement.id,
      blockCategory: replacement.blockCategory,
      durationMin: step.durationMin,
      explanationSec: step.explanationSec,
      transitionSec: step.transitionSec,
      selectedLayer: signal.recommendedLayer,
    });
  }

  // A log can stop mid-class. Never stretch the recorded warm-up to fill
  // the original plan, or fabricate the steps which were never recorded.
  const recordedSeconds = snapshot?.reduce(
    (total, row) => total + Math.round(row.durationMin * 60),
    0,
  );
  const originalMinutes = latest.criteriaSnapshot?.targetMinutes;
  const partial =
    recordedSeconds !== undefined &&
    originalMinutes !== undefined &&
    recordedSeconds < Math.round(originalMinutes * 60);
  if (partial) {
    signal.rationaleBulletsKo.unshift(
      '기록에 남은 구간만 담았어요. 전체 수업 순서와 시간을 확인해 주세요.',
    );
  }
  const targetMinutes =
    recordedSeconds !== undefined
      ? recordedSeconds / 60
      : (originalMinutes ??
        (latest.actualDurationSec
          ? Math.min(120, Math.max(10, Math.round(latest.actualDurationSec / 60)))
          : undefined) ??
        input.fallbackTargetMinutes ??
        50);
  if (targetMinutes < 10 || targetMinutes > 120) return null;
  const timed = snapshot ? draft : applyTransitionAllowances(draft, exerciseMap);
  let steps = timed;
  if (!snapshot) {
    try {
      steps = fitSequenceDuration(timed, targetMinutes);
    } catch {
      // The older log's exercise list may be too short to fit the target.
      return null;
    }
  }
  return {
    signal,
    draftTitle: signal.sourceGroupLabelKo + ' · 피드백 보정 초안',
    draftSubtitle: signal.latestSequenceTitle + (partial ? ' · 기록된 구간만' : ' 수업 기록 참고'),
    targetMinutes,
    steps,
    substitutions,
    rotatedFreshCount,
    honestDisclaimerKo: ADAPTIVE_BRIDGE_DISCLAIMER_KO,
  };
}
