import {
  DEFAULT_OWNED_EQUIPMENT,
  getEquipmentFamily,
  getExerciseEquipment,
} from '../../data/equipmentCatalog';
import type {
  ApparatusType,
  AutoGenerateCriteria,
  DifficultyLevel,
  PilatesExercise,
  PropType,
  SequenceStep,
  SpinalPlane,
} from '../../types/pilates';
import { isAutomaticMovement } from '../../utils/exerciseAuthoring';
import {
  applyTransitionAllowances,
  exerciseMatchesCriteria,
  fitSequenceDurationWithRest,
  getMovementKey,
  isRestStep,
} from '../../utils/sequenceEngine';
import {
  isHighRpeExtensionOrInversionStep,
  isPreparationMovement,
} from '../../utils/sequenceFlowAnalytics';
import { composeClass, type ClassTheme } from '../classComposer/compose';

export const classFocus = {
  full_body: '전신',
  core: '몸통',
  lower_body: '골반과 다리',
  upper_back: '등과 어깨',
  mobility: '옆굽힘과 회전',
} as const;
export type ClassFocus = keyof typeof classFocus;
const themes: Record<ClassFocus, ClassTheme> = {
  full_body: 'full-body',
  core: 'core-sculpt',
  lower_body: 'glute-lower',
  upper_back: 'posture-upper',
  mobility: 'mobility-rehab',
};

export const CLASS_DURATION_MINUTES = [15, 30, 50, 60] as const;
export type ClassDuration = (typeof CLASS_DURATION_MINUTES)[number];
export function isClassDuration(value: number): value is ClassDuration {
  return CLASS_DURATION_MINUTES.some((minutes) => minutes === value);
}

/** Normalize custom break time to the same whole-second accounting as the sequence engine. */
export function classRestMinutes(value: number, duration: number): number | undefined {
  const seconds = Math.round(value * 60);
  if (!Number.isFinite(value) || value < 0 || (value > 0 && seconds < 1) || seconds >= duration * 60)
    return;
  return seconds / 60;
}

export interface ClassRequest {
  durationMinutes: ClassDuration;
  restMinutes?: number;
  apparatus: ApparatusType | 'all';
  /** Upper bound, including the group's own limit when set. */
  level: DifficultyLevel | 'all';
  focusArea: ClassFocus;
  availableEquipment?: readonly string[];
  availableProps?: readonly PropType[];
  /** Older callers can still submit a tempo. It never changes the difficulty. */
  breathTempo?: 'calm' | 'standard' | 'athletic';
}

export const directions = {
  flexion: '앞으로 굽히기',
  extension: '뒤로 펴기',
  lateral: '옆으로 굽히기',
  rotation: '돌리기',
} as const satisfies Partial<Record<SpinalPlane, string>>;
export const directionKeys = Object.keys(directions) as (keyof typeof directions)[];

export interface ClassDraft {
  moves: PilatesExercise[];
  steps: SequenceStep[];
  issue: string;
}

function empty(issue: string): ClassDraft {
  return { moves: [], steps: [], issue };
}

function asStep(ex: PilatesExercise, i: number): SequenceStep {
  return {
    stepId: 'draft-' + ex.id,
    exerciseId: ex.id,
    order: i + 1,
    blockCategory: ex.blockCategory,
    durationMin: ex.defaultDurationMin,
    explanationSec: 20,
    selectedLayer: 'standard',
  };
}

export function planClassTime(
  moves: readonly PilatesExercise[],
  durationMinutes: number,
  restMinutes = 0,
) {
  const byId = new Map(moves.map((ex) => [ex.id, ex]));
  return fitSequenceDurationWithRest(
    applyTransitionAllowances(moves.map((ex, i) => asStep(ex, i)), byId), durationMinutes, restMinutes,
  );
}

function phase(ex: PilatesExercise) {
  if (ex.blockCategory === 'warmup') return 0;
  if (ex.blockCategory === 'footwork') return 1;
  if (ex.blockCategory === 'cooldown') return 3;
  return 2;
}

function hasFocus(ex: PilatesExercise, focus: ClassFocus) {
  switch (focus) {
    case 'core':
      return ex.blockCategory === 'core' || ex.blockCategory === 'plank';
    case 'lower_body':
      return ex.blockCategory === 'lower-body' || ex.blockCategory === 'bridging';
    case 'upper_back':
      return ex.blockCategory === 'upper-body' || ex.blockCategory === 'extension';
    case 'mobility':
      return ex.spinalPlanes.includes('lateral') || ex.spinalPlanes.includes('rotation');
    case 'full_body':
      return phase(ex) === 2;
  }
}

/** One confirmed apparatus per draft. Special courses, variations, boxes and
 * high-demand back bends or inversions stay available in manual search. */
function planOn(exercises: readonly PilatesExercise[], params: ClassRequest, equipment: string) {
  const apparatus = getEquipmentFamily(equipment);
  if (!apparatus || equipment === 'barrel')
    return empty('사용할 기구의 종류를 먼저 확인해 주세요.');
  const criteria: AutoGenerateCriteria = {
    apparatus,
    availableEquipment: [equipment],
    preferredProps: [...(params.availableProps ?? [])],
    level: params.level === 'all' ? '2.0' : params.level,
    targetMinutes: params.durationMinutes,
    restMinutes: params.restMinutes ?? 0,
    defaultLayer: 'standard',
    excludeDaysWindow: 0,
    focusPreset: themes[params.focusArea],
  };
  const pool = exercises.filter(
    (ex) =>
      ex.apparatus === apparatus &&
      !ex.id.includes('--') &&
      !ex.id.startsWith('specialty-') &&
      ex.box === 'none' &&
      isAutomaticMovement(ex) &&
      exerciseMatchesCriteria(ex, criteria) &&
      getExerciseEquipment(ex).requiredEquipment.length === 1 &&
      !isHighRpeExtensionOrInversionStep(asStep(ex, 0), ex),
  );
  const byId = new Map(pool.map((ex) => [ex.id, ex]));
  if (byId.size !== pool.length)
    return empty('같은 동작 번호가 두 번 들어갔어요. 목록을 확인해 주세요.');
  if (!pool.some((ex) => phase(ex) === 0)) return empty('이 조건에 맞는 준비 운동이 없어요.');
  if (!pool.some((ex) => phase(ex) === 3)) return empty('이 조건에 맞는 마무리 동작이 없어요.');
  const focus = (ex: PilatesExercise) => hasFocus(ex, params.focusArea);
  if (!pool.some((ex) => phase(ex) === 2) || !pool.some(focus)) {
    return empty('선택한 주제로 본운동을 구성하기 어려워요. 기구나 주제를 바꿔 보세요.');
  }
  const absent = directionKeys.filter((key) => !pool.some((ex) => ex.spinalPlanes.includes(key)));
  if (absent.length) {
    return empty(
      '이 조건에서는 ' +
        absent.map((key) => directions[key]).join('·') +
        ' 동작이 없어 네 방향을 담기 어려워요.',
    );
  }

  const sequence = composeClass(criteria, pool, [], { theme: criteria.focusPreset, take: 0 });
  const moves = sequence.filter((step) => !isRestStep(step)).map((step) => byId.get(step.exerciseId)!);
  const used = new Set(moves.map(getMovementKey));
  // The full planner can use footwork as its opening and favor one of two
  // complementary finishes. Preserve its ordering and complete missing roles.
  function include(matches: (ex: PilatesExercise) => boolean) {
    if (moves.some(matches)) return true;
    const next = pool.find((ex) => matches(ex) && !used.has(getMovementKey(ex)));
    if (!next) return false;
    moves.push(next);
    used.add(getMovementKey(next));
    return true;
  }
  if (
    !include((ex) => phase(ex) === 0) ||
    !include((ex) => phase(ex) === 2) ||
    !include((ex) => phase(ex) === 3) ||
    !include(focus) ||
    !directionKeys.every((key) => include((ex) => ex.spinalPlanes.includes(key)))
  )
    return empty('준비부터 마무리까지 동작이 겹치지 않도록 조건을 바꿔 주세요.');

  moves.sort((a, b) => phase(a) - phase(b));
  const steps = planClassTime(moves, params.durationMinutes, params.restMinutes ?? 0);
  if (
    !isPreparationMovement(steps[0], moves[0]) ||
    steps.filter((step) => !isRestStep(step)).some((step, i) => isHighRpeExtensionOrInversionStep(step, moves[i]))
  ) {
    return empty('준비와 본운동을 강사가 직접 확인해 주세요.');
  }
  return { moves, steps, issue: '' };
}

export function buildClassDraft(
  exercises: readonly PilatesExercise[],
  params: ClassRequest,
): ClassDraft {
  if (!isClassDuration(params.durationMinutes))
    return empty('수업 시간은 15분, 30분, 50분, 60분 중에서 골라 주세요.');
  const restMinutes = classRestMinutes(params.restMinutes ?? 0, params.durationMinutes);
  if (restMinutes === undefined) return empty('휴식은 전체 수업 시간보다 짧은 유효한 시간으로 입력해 주세요.');
  const requested =
    params.availableEquipment ??
    (params.apparatus === 'all' ? DEFAULT_OWNED_EQUIPMENT : [params.apparatus]);
  const candidates = [...new Set(requested)].filter(
    (id) => params.apparatus === 'all' || getEquipmentFamily(id) === params.apparatus,
  );
  let result = empty('수업에서 쓸 수 있는 기구를 먼저 선택해 주세요.');
  for (const id of candidates) {
    try {
      result = planOn(exercises, { ...params, restMinutes }, id);
      if (result.moves.length) return result;
    } catch (error) {
      // The shared planner rejects impossible time and equipment constraints.
      if (!(error instanceof Error)) throw error;
      result = empty(error.message);
    }
  }
  return result;
}

export function composeDownDogParameterizedClass(
  exercises: readonly PilatesExercise[],
  params: ClassRequest,
) {
  return buildClassDraft(exercises, params).moves;
}
