import { EQUIPMENT_OPTION_BY_ID, getExerciseEquipment } from '../../data/equipmentCatalog';
import { POSITION_LABELS, PROP_LABELS } from '../../data/pilatesCatalog';
import type { PilatesExercise, SequenceStep } from '../../types/pilates';
import { normalizeCanonicalSpringKey } from '../../utils/brandSpringConverter';
import { isAutomaticMovement } from '../../utils/exerciseAuthoring';
import { reformerHeadrest } from '../../utils/reformerHeadrest';
import { isRestStep } from '../../utils/sequenceEngine';
import {
  isHighRpeExtensionOrInversionStep,
  isPreparationMovement,
} from '../../utils/sequenceFlowAnalytics';
import { studioSetup } from '../exerciseTheory/equipment';
import { directionKeys, directions } from './directions';

const boxes = { 'long-box': '롱박스', 'short-box': '숏박스', none: '박스 없음' };
const footbars = {
  high: '풋바 높게',
  mid: '풋바 중간',
  low: '풋바 낮게',
  down: '풋바 내림',
  none: '풋바 없음',
};
const headrests = { flat: '머리받침 평평', up: '머리받침 올림', down: '머리받침 내림' };

// Count only explicit, unambiguous Reformer codes on adjacent exercise
// steps. The same letter on a chair or Cadillac says nothing about load.
export function reformerCode(raw: string) {
  const token = /^[1-9]\d*\s*(?:red|blue|yellow|green|white|[rbygw])$/i;
  const parts = raw.trim().split(/\s*\+\s*|\s+(?=\d)/);
  if (!parts.every((part) => token.test(part))) return;
  return normalizeCanonicalSpringKey(raw).split(' ').sort().join(' ');
}

export function apparatusName(exercise: PilatesExercise) {
  const special = studioSetup(exercise.id);
  if (special) return special.name;
  const { requirementsKnown, requiredEquipment } = getExerciseEquipment(exercise);
  if (!requirementsKnown) return '기구 확인 필요';
  return requiredEquipment.map((id) => EQUIPMENT_OPTION_BY_ID.get(id)?.labelKo).join(' + ');
}

function setup(step: SequenceStep, ex: PilatesExercise) {
  const props = step.propOverride ? [step.propOverride] : ex.props;
  const summary = [apparatusName(ex), POSITION_LABELS[ex.bodyPosition].ko];
  for (const prop of props) if (prop !== 'none') summary.push(PROP_LABELS[prop].ko);
  const reformer =
    ex.apparatus === 'reformer' &&
    getExerciseEquipment(ex).requiredEquipment.join() === 'reformer' &&
    !studioSetup(ex.id);
  if (reformer) {
    summary.push(
      boxes[step.boxOverride ?? ex.box],
      footbars[step.footbarOverride ?? ex.footbar],
      headrests[reformerHeadrest(ex, step.headrestOverride)],
    );
  }
  const spring = reformer ? reformerCode(step.customSpringOverride ?? ex.springs) : undefined;
  const springNote = reformer
    ? spring
      ? '기록 ' + spring
      : '스프링 확인'
    : !studioSetup(ex.id) && (ex.apparatus === 'cadillac' || ex.apparatus === 'chair')
      ? '기구 설정 확인'
      : '';
  return { summary, spring, springNote };
}

export interface SetupRow {
  step: SequenceStep;
  exercise?: PilatesExercise;
  title: string;
  summary: string[];
  springNote: string;
  changed: boolean;
  notice: string;
}

/** Read the teacher's actual order and overrides. Never move a step. */
export function describeClass(
  steps: readonly SequenceStep[],
  byId: ReadonlyMap<string, PilatesExercise>,
) {
  let previousCode: string | undefined;
  let springChanges = 0;
  let prepared = false;
  const rows: SetupRow[] = steps.map((step) => {
    const exercise = byId.get(step.exerciseId);
    const rest = isRestStep(step);
    if (rest || !exercise) {
      if (!rest) previousCode = undefined;
      return {
        step,
        title: rest ? '휴식' : '동작 확인 필요',
        summary: [],
        springNote: '',
        changed: false,
        notice: '',
      };
    }
    const { summary, spring, springNote } = setup(step, exercise);
    const changed = Boolean(previousCode && spring && previousCode !== spring);
    if (changed) springChanges++;
    previousCode = spring;
    const automatic = isAutomaticMovement(exercise);
    const notice = !automatic
      ? '강사 확인'
      : !prepared && isHighRpeExtensionOrInversionStep(step, exercise)
        ? '먼저 준비 운동을 확인하세요.'
        : '';
    if (automatic && isPreparationMovement(step, exercise)) prepared = true;
    return { step, exercise, title: exercise.nameKo, summary, springNote, changed, notice };
  });
  const planes = directionKeys.map((key) => ({
    key,
    label: directions[key],
    count: rows.filter((row) => row.exercise?.spinalPlanes.includes(key)).length,
  }));
  return { rows, planes, springChanges };
}

/** Compatibility with callers that used the old reorder action. Counting a
 * label change does not establish that exchanging two exercises is valid. */
export function minimizeSpringTransitions(
  steps: readonly SequenceStep[],
  exerciseMap: ReadonlyMap<string, PilatesExercise>,
) {
  const count = describeClass(steps, exerciseMap).springChanges;
  return { reorderedSteps: [...steps], beforeTransitions: count, afterTransitions: count };
}
