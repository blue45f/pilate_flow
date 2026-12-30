import { getEquipmentFamilies, getExerciseEquipment } from '../data/equipmentCatalog';
import { classRestMinutes, directionKeys, isClassDuration, planClassTime } from '../features/classTools/composition';
import type { AutoGenerateCriteria, PilatesExercise } from '../types/pilates';
import { isAutomaticMovement } from '../utils/exerciseAuthoring';
import {
  exerciseMatchesCriteria,
  getMovementKey,
  getSequenceDurations,
  isRestStep,
} from '../utils/sequenceEngine';
import {
  isHighRpeExtensionOrInversionStep,
  isPreparationMovement,
} from '../utils/sequenceFlowAnalytics';
import type { PilatesStudioState } from './usePilatesStore';

export interface ClassToolSelection {
  moves: readonly PilatesExercise[];
  title: string;
  minutes: number;
  restMinutes?: number;
  /** Only the currently registered catalogue or the instructor's copy can supply a move. */
  catalog: ReadonlyMap<string, PilatesExercise>;
}

export function classToolLimits(state: PilatesStudioState, current: AutoGenerateCriteria) {
  const group = state.classGroups.find((item) => item.id === current.targetGroupId);
  const saved = group?.planningPreferences?.conditions;
  const context = state.activeScheduleContext;
  const location =
    context?.draftSequenceId === state.activeSequenceId
      ? state.instructorSchedule.locations.find((item) => item.id === context.locationId)
      : undefined;
  const byGroup =
    saved?.availableEquipment ??
    (saved?.apparatus && saved.apparatus !== 'mixed' ? [saved.apparatus] : undefined);
  const selected = current.availableEquipment;
  const byLocation = location?.equipmentIds.length ? location.equipmentIds : undefined;
  const availableEquipment = state.ownedEquipment.filter((id) =>
    [selected, byLocation, byGroup].every((scope) => !scope || scope.includes(id)),
  );
  const availableProps = state.ownedProps.filter(
    (id) =>
      id !== 'none' &&
      [current.preferredProps, location?.propIds, saved?.preferredProps].every(
        (scope) => !scope || scope.includes(id),
      ),
  );
  const ceiling = saved?.level ?? group?.defaultLevel;
  const maxLevel = ceiling && Number(ceiling) < Number(current.level) ? ceiling : current.level;
  return { availableEquipment, availableProps, maxLevel };
}

const refuse = (message: string) => ({ success: false as const, message });

export function prepareClassTool(
  state: PilatesStudioState,
  current: AutoGenerateCriteria,
  selection: ClassToolSelection,
) {
  if (state.activeSteps.some((step) => step.locked))
    return refuse('고정한 항목이 있어요. 순서를 바꾸려면 먼저 고정을 풀어 주세요.');
  const { minutes, title, moves, catalog } = selection;
  if (!isClassDuration(minutes) || !moves.length || !title.trim())
    return refuse('수업 시간과 제목, 동작을 확인해 주세요.');
  const restMinutes = classRestMinutes(
    selection.restMinutes ?? getSequenceDurations(state.activeSteps).restSec / 60,
    minutes,
  );
  if (restMinutes === undefined) return refuse('휴식은 전체 수업 시간보다 짧게 입력해 주세요.');
  const local = new Map(state.exercises.map((ex) => [ex.id, ex]));
  const { availableEquipment, availableProps, maxLevel } = classToolLimits(state, current);
  const apparatus = moves[0].apparatus;
  const conditions: AutoGenerateCriteria = {
    ...current,
    apparatus,
    level: maxLevel,
    targetMinutes: minutes,
    restMinutes,
    defaultLayer: 'standard',
    availableEquipment,
    ownedApparatus: getEquipmentFamilies(availableEquipment),
    preferredProps: availableProps,
  };
  if (
    moves.some(
      (ex) =>
        (local.get(ex.id) ?? catalog.get(ex.id)) !== ex ||
        !isAutomaticMovement(ex) ||
        !exerciseMatchesCriteria(ex, conditions),
    )
  )
    return refuse('동작이나 수업 조건이 달라졌어요. 기구와 난이도를 다시 확인해 주세요.');
  if (new Set(moves.map(getMovementKey)).size !== moves.length)
    return refuse('같은 동작이 두 번 들어 있어요. 구성을 다시 골라 주세요.');
  if (!directionKeys.every((dir) => moves.some((ex) => ex.spinalPlanes.includes(dir))))
    return refuse('굽히기, 펴기, 옆으로 굽히기, 돌리기가 모두 들어가는지 확인해 주세요.');

  const equipment = [...new Set(moves.flatMap((ex) => getExerciseEquipment(ex).requiredEquipment))];
  if (equipment.length !== 1) return refuse('같은 기구에서 이어지는 동작을 골라 주세요.');
  let steps;
  try {
    steps = planClassTime(moves, minutes, restMinutes);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return refuse(error.message);
  }
  if (
    getSequenceDurations(steps).totalSec !== minutes * 60 ||
    getSequenceDurations(steps).restSec !== Math.round(restMinutes * 60) ||
    !isPreparationMovement(steps[0], moves[0]) ||
    moves.at(-1)?.blockCategory !== 'cooldown' ||
    steps.filter((step) => !isRestStep(step)).some((step, i) => isHighRpeExtensionOrInversionStep(step, moves[i]))
  )
    return refuse('준비 운동부터 마무리까지 시간과 순서를 다시 확인해 주세요.');
  return {
    success: true as const,
    steps,
    moves: moves.filter((ex) => !local.has(ex.id)),
    criteria: { ...conditions, availableEquipment: equipment, ownedApparatus: [apparatus] },
  };
}
