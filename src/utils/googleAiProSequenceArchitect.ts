import { z } from 'zod';
import { APPARATUS_LABELS } from '../data/pilatesCatalog';
import {
  ALL_INTERNALIZED_PILATES_EXERCISES,
  inferMovementCareTags,
} from '../data/completePilatesSpecialtyRepertoire';
import { getExerciseEquipment } from '../data/equipmentCatalog';
import type {
  ApparatusType,
  ClassBlockCategory,
  DifficultyLevel,
  PilatesExercise,
  SequenceStep,
  SpinalPlane,
} from '../types/pilates';
import { isAutomaticMovement } from './exerciseAuthoring';
import { getMovementKey, getSequenceDurations } from './sequenceEngine';
import { isHighRpeExtensionOrInversionStep, isPreparationMovement } from './sequenceFlowAnalytics';
import { analyzeSequenceCompetitorTelemetry, formatPlanTime } from './competitorIntelligenceSuite';
import {
  studioMovementAllowed,
  type StudioCare,
  type StudioMovementOptions,
} from './competitorStudioOpsAndMastery';

export type AutoSequenceFocusGoal =
  'balanced-flow' | 'core-sculpt' | 'classical-order' | 'gentle-joint-care' | 'athletic-burn';

export interface StudioImportOptions extends StudioMovementOptions {
  readonly apparatus?: ApparatusType | 'mixed';
  readonly level?: DifficultyLevel;
  readonly careFilter?: StudioCare;
}

export interface AutoSequenceBlueprintRequest extends StudioImportOptions {
  readonly apparatus: ApparatusType | 'mixed';
  readonly level: DifficultyLevel;
  readonly targetMinutes: number;
  readonly focusGoal: AutoSequenceFocusGoal;
  readonly preferSpecialtyDomain?: boolean;
}

export interface AutoSequenceStageSummary {
  readonly stageOrder: number;
  readonly stageLabelKo: string;
  readonly targetRatioLabelKo: string;
  readonly minutes: number;
  readonly exerciseNamesKo: readonly string[];
}

export interface AutoSequenceBlueprintResult {
  readonly titleKo: string;
  readonly subtitleKo: string;
  readonly targetMinutes: number;
  readonly steps: SequenceStep[];
  readonly stages: readonly AutoSequenceStageSummary[];
  readonly springSwitchCount: number;
  readonly coveredPlanes: readonly SpinalPlane[];
  readonly problemKo?: string;
}

export const GOOGLE_AI_PRO_CAPABILITY_CARDS = [
  {
    id: 'gemini-live-voice',
    badgeKo: 'Gemini Live',
    titleKo: '수업 대본',
    summaryKo: '동작과 호흡을 수업 순서대로 읽으며 연습해요.',
    actionLabelKo: '대본 저장',
  },
  {
    id: 'gemini-notebook-pack',
    badgeKo: 'Gemini Notebook',
    titleKo: '수업 노트',
    summaryKo: '동작마다 주의할 점과 기구 설정을 모아 봐요.',
    actionLabelKo: '노트 저장',
  },
  {
    id: 'nanobanana-flow-board',
    badgeKo: 'Nano Banana · Flow',
    titleKo: '그림과 영상용 장면 설명',
    summaryKo: '수업에서 다섯 장면까지 골라 그림과 영상에 쓸 설명을 만들어요.',
    actionLabelKo: '장면 설명 저장',
  },
  {
    id: 'gemini-multimodal-video',
    badgeKo: 'JSON',
    titleKo: '다른 곳에서 만든 수업',
    summaryKo: '수업안을 붙여 넣고 동작과 시간을 먼저 확인해요.',
    actionLabelKo: '수업안 가져오기',
  },
] as const;

export const AUTO_SEQUENCE_GOAL_LABELS: Readonly<
  Record<AutoSequenceFocusGoal, { readonly labelKo: string; readonly subtitleKo: string }>
> = {
  'balanced-flow': { labelKo: '전신', subtitleKo: '여러 방향으로 몸을 움직여요.' },
  'core-sculpt': {
    labelKo: '몸통 지지',
    subtitleKo: '팔과 다리를 움직일 때 몸통을 지지하는 연습을 해요.',
  },
  'classical-order': {
    labelKo: '클래식 동작',
    subtitleKo: '기본 순서에 클래식 동작을 먼저 골라 담아요.',
  },
  'gentle-joint-care': {
    labelKo: '가벼운 움직임',
    subtitleKo: '기초 동작을 중심으로 편안한 범위를 찾아요.',
  },
  'athletic-burn': { labelKo: '하체', subtitleKo: '발을 딛고 다리로 지지하는 동작을 연습해요.' },
};

const stages: readonly { name: string; categories: readonly ClassBlockCategory[] }[] = [
  { name: '준비', categories: ['warmup'] },
  { name: '기초 동작', categories: ['footwork', 'lower-body', 'bridging'] },
  { name: '본운동', categories: ['core', 'upper-body', 'plank'] },
  { name: '동작 연결', categories: ['upper-body', 'lower-body', 'extension', 'feet-in-straps'] },
  { name: '마무리', categories: ['cooldown'] },
];

function canUse(ex: PilatesExercise, options: StudioImportOptions): boolean {
  if (options.apparatus && options.apparatus !== 'mixed' && ex.apparatus !== options.apparatus)
    return false;
  if (options.level && Number(ex.level) > Number(options.level)) return false;
  // "Barrel, unspecified" does not establish either a ladder or a spine corrector.
  if (ex.apparatus === 'barrel' && getExerciseEquipment(ex).requiredEquipment.includes('barrel'))
    return false;
  return studioMovementAllowed(ex, options, options.level ?? '2.0', options.careFilter);
}

function stepFor(ex: PilatesExercise, index: number, durationMin: number): SequenceStep {
  return {
    stepId: `studio-plan-${Date.now()}-${index + 1}`,
    order: index + 1,
    kind: 'exercise',
    exerciseId: ex.id,
    blockCategory: ex.blockCategory,
    classSection:
      ex.blockCategory === 'warmup'
        ? 'preparation'
        : ex.blockCategory === 'cooldown'
          ? 'cooldown'
          : 'main',
    durationMin,
    selectedLayer: 'standard',
    sideMode: ex.isUnilateral ? 'left-then-right' : 'together',
  };
}

function stageScore(
  ex: PilatesExercise,
  stage: number,
  request: AutoSequenceBlueprintRequest,
  previous: PilatesExercise | undefined,
  usedPlanes: ReadonlySet<SpinalPlane>,
): number {
  // Eligibility is already fixed. Scores only order remaining candidates.
  let score = stages[stage].categories.includes(ex.blockCategory) ? 30 : 0;
  if (ex.bodyPosition === previous?.bodyPosition) score += 5;
  if (ex.apparatus === previous?.apparatus) score += 6;
  if (ex.springs && ex.springs === previous?.springs) score += 4;
  if (ex.id.startsWith('original-')) score += 8;
  if (request.preferSpecialtyDomain && ex.id.startsWith('specialty-')) score += 3;
  score +=
    ex.spinalPlanes.filter((plane) => plane !== 'neutral' && !usedPlanes.has(plane)).length * 24;
  switch (request.focusGoal) {
    case 'classical-order':
      if (/classical|footwork|hundred|rowing|knee-stretch|elephant/.test(ex.id)) score += 25;
      break;
    case 'core-sculpt':
      if (['core', 'plank', 'bridging'].includes(ex.blockCategory)) score += 24;
      break;
    case 'gentle-joint-care':
      if (inferMovementCareTags(ex).includes('low-back-neutral')) score += 18;
      break;
    case 'athletic-burn':
      if (['lower-body', 'footwork', 'bridging'].includes(ex.blockCategory)) score += 24;
      break;
  }
  return score;
}

export function buildAutoSequenceBlueprint(
  request: AutoSequenceBlueprintRequest,
  exercisePool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
): AutoSequenceBlueprintResult {
  const { apparatus, focusGoal, targetMinutes, careFilter } = request;
  const equipment = apparatus === 'mixed' ? '여러 기구' : APPARATUS_LABELS[apparatus].ko;
  const goal = AUTO_SEQUENCE_GOAL_LABELS[focusGoal];
  const targetSec = Math.round(targetMinutes * 60);
  const info = {
    titleKo: `${equipment} ${formatPlanTime(targetSec)} · ${goal.labelKo}`,
    subtitleKo: goal.subtitleKo,
  };
  function blocked(problemKo: string): AutoSequenceBlueprintResult {
    return {
      ...info,
      targetMinutes,
      steps: [],
      stages: [],
      coveredPlanes: [],
      springSwitchCount: 0,
      problemKo,
    };
  }
  if (!Number.isFinite(targetMinutes) || targetMinutes < 10 || targetMinutes > 120)
    return blocked('수업 시간은 10~120분 사이로 정해 주세요.');
  if (Math.abs(targetMinutes * 60 - targetSec) > 1e-7)
    return blocked('수업 시간은 초 단위까지 입력해 주세요.');
  if (careFilter === 'prenatal-friendly' || careFilter === 'postnatal-core')
    return blocked('산전·산후 수업은 담당 강사가 동작을 하나씩 골라 주세요.');
  if (apparatus === 'barrel' && !request.ownedEquipment?.includes('ladder-barrel'))
    return blocked('래더 바렐을 보유하고 있는지 확인해 주세요.');

  const seen = new Set<string>();
  const candidates = exercisePool.filter((ex) => {
    if (
      ex.id.includes('--') ||
      (focusGoal === 'gentle-joint-care' && ex.level !== '1.0') ||
      !canUse(ex, request)
    )
      return false;
    const key = getMovementKey(ex);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const warm = candidates.filter(
    (ex) =>
      ex.level === '1.0' &&
      ex.blockCategory === 'warmup' &&
      isPreparationMovement(stepFor(ex, 0, 1), ex),
  );
  const finish = candidates.filter(
    (ex) =>
      ex.level === '1.0' &&
      ex.blockCategory === 'cooldown' &&
      !isHighRpeExtensionOrInversionStep(stepFor(ex, 0, 1), ex),
  );
  const main = candidates.filter(
    (ex) => ex.blockCategory !== 'warmup' && ex.blockCategory !== 'cooldown',
  );
  if (!warm.length || !finish.length || main.length < 3)
    return blocked(
      '지금 조건으로는 준비부터 마무리까지 구성하기 어려워요. 기구나 동작 조건을 확인해 주세요.',
    );

  const wanted = Math.max(5, Math.min(14, Math.round(targetMinutes / 4.5)));
  const intro = Math.min(warm.length, wanted >= 10 ? 2 : 1);
  const end = Math.min(finish.length, wanted >= 10 ? 2 : 1);
  const mainCount = Math.min(main.length, wanted - intro - end);
  const perStage = Math.floor(mainCount / 3);
  const counts = [intro, perStage, mainCount - 2 * perStage, perStage, end];
  const usedPlanes = new Set<SpinalPlane>();
  const selected: PilatesExercise[] = [];
  const groups: PilatesExercise[][] = [];
  for (const [stage, count] of counts.entries()) {
    const remaining = stage === 0 ? warm : stage === 4 ? finish : main;
    const group: PilatesExercise[] = [];
    for (let i = 0; i < count; i++) {
      let best = -1;
      let high = -Infinity;
      for (const [index, ex] of remaining.entries()) {
        if (stage === 1 && isHighRpeExtensionOrInversionStep(stepFor(ex, 0, 1), ex)) continue;
        const score = stageScore(ex, stage, request, selected.at(-1), usedPlanes);
        if (score > high) {
          best = index;
          high = score;
        }
      }
      if (best < 0)
        return blocked('준비 운동 뒤에 이어 갈 기초 동작이 부족해요. 조건을 다시 확인해 주세요.');
      const [ex] = remaining.splice(best, 1);
      ex.spinalPlanes.forEach((plane) => usedPlanes.add(plane));
      group.push(ex);
      selected.push(ex);
    }
    groups.push(group);
  }
  // Preserve whole-minute plans. Put a fractional remainder into the first main block.
  const whole = Math.floor(targetSec / 60);
  const each = Math.floor(whole / selected.length);
  const extra = whole % selected.length;
  const steps = selected.map((exercise, index) => {
    const seconds =
      (each + Number(index < extra)) * 60 + (index === intro + perStage ? targetSec % 60 : 0);
    const step = stepFor(exercise, index, seconds / 60);
    if (focusGoal === 'gentle-joint-care') step.selectedLayer = 'easy';
    return step;
  });
  let cursor = 0;
  const summary = groups.map((items, index) => {
    const block = steps.slice(cursor, cursor + items.length);
    cursor += items.length;
    const minutes = getSequenceDurations(block).totalSec / 60;
    return {
      stageOrder: index + 1,
      stageLabelKo: stages[index].name,
      minutes,
      targetRatioLabelKo: Math.round((minutes * 100) / targetMinutes) + '%',
      exerciseNamesKo: items.map((ex) => ex.nameKo),
    };
  });
  const analysis = analyzeSequenceCompetitorTelemetry(steps, selected);
  return {
    ...info,
    targetMinutes,
    steps,
    stages: summary,
    springSwitchCount: analysis.springChangeCount,
    coveredPlanes: analysis.coveredPlanes,
  };
}

/** These are local text files. Nothing is uploaded when the instructor downloads one. */
function teachingNotes(
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
  full: boolean,
) {
  const plan = analyzeSequenceCompetitorTelemetry(steps, exercises);
  const byId = new Map(exercises.map((ex) => [ex.id, ex]));
  return plan.timeline.flatMap((slot, index) => {
    const step = steps[index];
    const ex = byId.get(step.exerciseId);
    const heading = `## ${index + 1}. ${slot.title} · ${formatPlanTime(slot.startSec)}~${formatPlanTime(slot.startSec + slot.durationSec)}`;
    if (slot.kind === 'rest') return [heading, '잠시 쉬면서 호흡을 고르세요.', ''];
    if (!ex || !slot.movement) return [heading, '동작을 다시 확인해 주세요.', ''];
    if (!isAutomaticMovement(ex)) return [heading, '이 구간은 강사가 직접 안내해 주세요.', ''];
    const details = [
      [slot.movement.apparatusKo, slot.movement.positionLabelKo].join(' · '),
      ex.cues[0],
      ex.breathPattern,
    ];
    if (slot.movement.isUnilateral && slot.movement.sidePaired)
      details.push(
        step.sideMode === 'right-then-left'
          ? '오른쪽을 마치고 왼쪽도 해 볼게요.'
          : '왼쪽을 마치고 오른쪽도 해 볼게요.',
      );
    if (full) {
      if (slot.movement.springsLabel)
        details.push(
          '스프링 · ' +
            slot.movement.springsLabel +
            (slot.movement.springSource === 'manual' ? ' (직접 입력)' : ' (동작 안내)'),
        );
      if (ex.targetMuscles.length) details.push('주로 쓰는 곳 · ' + ex.targetMuscles.join(', '));
      details.push(ex.layers[step.selectedLayer], ex.precautions);
    }
    return [heading, ...details.filter(Boolean).map((text) => '- ' + text), ''];
  });
}

export function buildGeminiLiveVoiceScript(
  title: string,
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): string {
  return [
    '# Gemini Live · ' + (title.trim() || '수업 대본'),
    '',
    '강사용 연습 대본입니다. 동작마다 시작 자세와 호흡을 소리 내어 연습해 보세요.',
    '',
    ...teachingNotes(steps, exercises, false),
  ].join('\n');
}

export function buildGeminiNotebookLessonPackMarkdown(
  title: string,
  subtitle: string,
  targetMinutes: number,
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): string {
  return [
    '# Gemini Notebook (NotebookLM) · ' + (title.trim() || '수업 노트'),
    subtitle.trim() ? '> ' + subtitle.trim() : '',
    '목표 ' +
      formatPlanTime(targetMinutes * 60) +
      ' · 수업 구성 ' +
      formatPlanTime(getSequenceDurations(steps).totalSec),
    '',
    ...teachingNotes(steps, exercises, true),
  ].join('\n');
}

export function buildNanoBananaFlowStoryboardPacket(
  title: string,
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): string {
  const plan = analyzeSequenceCompetitorTelemetry(steps, exercises);
  const byId = new Map(exercises.map((ex) => [ex.id, ex]));
  const available = plan.timeline.flatMap((slot, index) => {
    const ex = byId.get(steps[index].exerciseId);
    if (!slot.movement || !ex || !isAutomaticMovement(ex)) return [];
    return [{ movement: slot.movement, exercise: ex, start: slot.startSec }];
  });
  const selected =
    available.length <= 5
      ? available
      : Array.from(
          { length: 5 },
          (_, i) => available[Math.round((i * (available.length - 1)) / 4)],
        );
  const lines = ['# Nano Banana · Google Flow · ' + (title.trim() || '수업 장면 설명'), ''];
  if (!selected.length) return [...lines, '그림으로 옮길 동작을 먼저 확인해 주세요.'].join('\n');
  lines.push(
    '밝은 웹툰풍으로 성인 강사의 전신과 기구를 함께 보여 주세요. 장면마다 같은 강사를 그리고 손발이 닿는 곳을 가리지 마세요.',
    '',
  );
  for (const [index, shot] of selected.entries()) {
    const { movement, exercise, start } = shot;
    lines.push(
      `## 장면 ${index + 1} · ${formatPlanTime(start)} · ${exercise.nameKo}`,
      `- 그림 · ${movement.apparatusKo}, ${movement.positionLabelKo}. ${exercise.nameKo}의 시작 자세와 지지점을 보여 주세요.`,
      `- 움직임 · 카메라를 고정하고 다음 설명에 맞춰 동작을 보여 주세요. ${exercise.cues[0] ?? ''}`,
      '',
    );
  }
  lines.push('수업에 쓰기 전에 강사가 직접 자세와 기구를 확인하세요.');
  return lines.join('\n');
}

const itemSchema = z
  .object({
    exerciseId: z.string().trim().min(1).optional(),
    nameKo: z.string().trim().min(1).optional(),
    nameEn: z.string().trim().min(1).optional(),
    name: z.string().trim().min(1).optional(),
    durationMin: z.number().finite().positive().max(120).optional(),
    note: z.string().trim().max(20000).optional(),
    instructorNote: z.string().trim().max(20000).optional(),
  })
  .strict();
const listSchema = z.array(itemSchema).min(1).max(1000);
const importSchema = z
  .object({ title: z.string().trim().max(20000).optional(), steps: listSchema })
  .strict();
const normalizeName = (name: string) => name.normalize('NFC').trim().toLowerCase();

export function parseExternalAiSequenceJson(
  rawJson: string,
  exercisePool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
  options: StudioImportOptions = {},
): {
  readonly success: boolean;
  readonly messageKo: string;
  readonly titleKo?: string;
  readonly steps?: SequenceStep[];
} {
  const fail = (messageKo: string) => ({ success: false, messageKo });
  if (!rawJson.trim()) return fail('수업안을 붙여 넣어 주세요.');
  let data: unknown;
  try {
    data = JSON.parse(
      rawJson
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, ''),
    );
  } catch {
    return fail('JSON 형식을 확인해 주세요.');
  }
  const parsed = importSchema.safeParse(Array.isArray(data) ? { steps: data } : data);
  if (!parsed.success) {
    const path = parsed.error.issues[0]?.path;
    const row = path?.[1];
    const prefix = typeof row === 'number' ? row + 1 + '번째 동작의 ' : '';
    return fail(prefix + '이름과 시간, 입력 형식을 확인해 주세요.');
  }
  const steps: SequenceStep[] = [];
  let prepared = false;
  for (const [index, item] of parsed.data.steps.entries()) {
    const prefix = `${index + 1}번째 동작 · `;
    if (!item.exerciseId && !item.name && !item.nameKo && !item.nameEn)
      return fail(prefix + '동작 이름이나 번호를 입력해 주세요.');
    const found = exercisePool.filter((ex) => {
      if (item.exerciseId && item.exerciseId !== ex.id) return false;
      if (item.nameKo && normalizeName(item.nameKo) !== normalizeName(ex.nameKo)) return false;
      if (item.nameEn && normalizeName(item.nameEn) !== normalizeName(ex.nameEn)) return false;
      if (
        item.name &&
        ![ex.nameKo, ex.nameEn].some((name) => normalizeName(name) === normalizeName(item.name!))
      )
        return false;
      return true;
    });
    if (!found.length)
      return fail(prefix + '목록에 같은 동작이 없어요. 이름과 번호를 확인해 주세요.');
    if (found.length !== 1)
      return fail(prefix + '같은 이름이 여러 개예요. 동작 번호로 지정해 주세요.');
    const exercise = found[0];
    if (!canUse(exercise, options))
      return fail(prefix + '보유 기구와 난이도, 사용 조건을 확인해 주세요.');
    const duration = item.durationMin ?? exercise.defaultDurationMin;
    if (Math.round(duration * 60) < 1 || Math.abs(duration * 60 - Math.round(duration * 60)) > 1e-7)
      return fail(prefix + '시간은 초 단위로 입력해 주세요.');
    const step = stepFor(exercise, index, duration);
    if (
      item.note !== undefined &&
      item.instructorNote !== undefined &&
      item.note !== item.instructorNote
    )
      return fail(prefix + '서로 다른 메모가 두 개예요. 하나로 정리해 주세요.');
    const note = item.note ?? item.instructorNote;
    if (note) step.instructorNote = note;
    if (!prepared && isHighRpeExtensionOrInversionStep(step, exercise))
      return fail(prefix + '앞에 준비 운동이나 가벼운 풋워크가 필요해요.');
    if (isPreparationMovement(step, exercise)) prepared = true;
    steps.push(step);
  }
  const seconds = getSequenceDurations(steps).totalSec;
  if (seconds < 600 || seconds > 7200) return fail('수업 시간의 합계를 10~120분으로 맞춰 주세요.');
  return {
    success: true,
    steps,
    titleKo: parsed.data.title || undefined,
    messageKo: `${steps.length}개 동작 · ${formatPlanTime(seconds)}`,
  };
}
