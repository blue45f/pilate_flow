import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID as catalog } from '../../data/completePilatesSpecialtyRepertoire';
import { getExerciseEquipment } from '../../data/equipmentCatalog';
import {
  applyLessonSuggestion,
  getActiveSequencePlanningCriteria,
  usePilatesStore as store,
} from '../../store/usePilatesStore';
import type { PilatesExercise } from '../../types/pilates';
import { isAutomaticMovement } from '../../utils/exerciseAuthoring';
import { getMovementKey, getSequenceDurations, isRestStep } from '../../utils/sequenceEngine';
import { planAddedStep } from '../../utils/sequenceInsertion';
import { initAllStudioTrackAdapters } from '../../utils/registerAllStudioAdapters';
import {
  registerStudioTrackAdapters,
  resetStudioTrackAdaptersForTests,
} from '../../utils/studioTrackSlots';
import { buildClassDraft } from './composition';
import { lessonSuggestions } from './lessonSuggestions';

const original = store.getState();
const mat = buildClassDraft([...catalog.values()], {
  durationMinutes: 50,
  apparatus: 'mat',
  level: '1.0',
  focusArea: 'full_body',
  availableEquipment: ['mat'],
  availableProps: [],
});
function suggest() {
  const state = store.getState();
  return lessonSuggestions(state, getActiveSequencePlanningCriteria(state), catalog);
}
beforeEach(() => {
  store.setState(
    {
      ...original,
      exercises: [...mat.moves],
      activeApparatus: 'mat',
      ownedEquipment: ['mat'],
      activeTargetGroupId: '',
      ownedProps: [],
      activeLevel: '1.0',
      activeTargetMinutes: 50,
      activeSteps: [...mat.steps],
      lastCriteria: null,
      draftCriteria: null,
      undoStack: [],
      redoStack: [],
    },
    true,
  );
});
afterEach(() => {
  store.setState(original, true);
  resetStudioTrackAdaptersForTests();
});

describe('동작 추천에서 수업표에 담기', () => {
  it('동일 기구의 기록 순서와 무관하게 준비 시간을 보존하고 다른 기구는 구별한다', () => {
    const move = mat.moves[0];
    const forward = { ...move, requiredEquipment: ['mat', 'reformer'] };
    const reverse = { ...move, requiredEquipment: ['reformer', 'mat'] };
    expect(
      planAddedStep(forward, reverse, 1, mat.steps[0].selectedLayer, 'test').transitionSec,
    ).toBe(15);
    expect(planAddedStep(forward, move, 1, mat.steps[0].selectedLayer, 'test').transitionSec).toBe(
      45,
    );
    expect(
      planAddedStep(forward, undefined, 0, mat.steps[0].selectedLayer, 'test').transitionSec,
    ).toBe(0);
  });
  it('실제 추천 모듈을 켜도 수업에 맞는 새 동작만 제안한다', () => {
    initAllStudioTrackAdapters();
    const { singles, groups } = suggest();
    expect(singles).toHaveLength(3);
    expect(groups.length).toBeGreaterThan(0);
    for (const { moves } of [...singles, ...groups]) {
      const all = [...mat.moves, ...moves];
      expect(new Set(all.map(getMovementKey)).size).toBe(all.length);
      for (const move of moves) {
        expect(move).toBe(catalog.get(move.id));
        expect(isAutomaticMovement(move)).toBe(true);
        expect(move.level).toBe('1.0');
        expect(getExerciseEquipment(move)).toMatchObject({
          requiredEquipment: ['mat'],
          requiredProps: [],
        });
      }
    }
  });
  it.each(['singles', 'groups'] as const)(
    '%s 미리보기와 실제 시간이 같고, 마무리는 마지막에 둔다',
    (kind) => {
      const before = store.getState();
      const { moves, steps, totalSec, addedSec } = suggest()[kind][0];
      const result = applyLessonSuggestion(moves, catalog, before);
      expect(result.success, result.message).toBe(true);
      const current = store.getState();
      const at = before.activeSteps.length - 1;
      const added = current.activeSteps.slice(at, -1);
      expect(added.map((step) => step.exerciseId)).toEqual(moves.map((move) => move.id));
      expect(added.map((step) => step.durationMin)).toEqual(steps.map((step) => step.durationMin));
      expect(added.every((step) => step.explanationSec === 20 && step.transitionSec === 15)).toBe(
        true,
      );
      expect(current.activeSteps.at(-1)?.stepId).toBe(before.activeSteps.at(-1)?.stepId);
      expect(getSequenceDurations(current.activeSteps).totalSec).toBe(totalSec);
      expect(totalSec).toBe(3000 + addedSec);
      expect(current.undoStack).toHaveLength(1);
      current.undoSequence();
      expect(store.getState().activeSteps).toEqual(before.activeSteps);
      store.getState().redoSequence();
      expect(store.getState().activeSteps).toEqual(current.activeSteps);
    },
  );
  it('반에서 정한 난이도를 넘거나 사용할 기구가 없는 경우에는 추천 범위를 넓히지 않는다', () => {
    const morning = {
      id: 'group',
      name: '오전반',
      type: 'group' as const,
      defaultLevel: '1.0' as const,
      scheduleLabel: '',
      notes: '',
    };
    store.setState({ activeLevel: '2.0', activeTargetGroupId: 'group', classGroups: [morning] });
    const choices = suggest();
    expect(choices.criteria.level).toBe('1.0');
    expect(choices.singles).toHaveLength(3);
    expect(choices.singles.every((item) => item.moves[0].level === '1.0')).toBe(true);
    const conditions = {
      ...getActiveSequencePlanningCriteria(store.getState()),
      availableEquipment: ['chair'],
    };
    store.setState({ classGroups: [{ ...morning, planningPreferences: { conditions } }] });
    expect(suggest().singles).toHaveLength(0);
    expect(suggest().groups).toHaveLength(0);
  });
  it('수업이나 기구 조건이 바뀌거나 한 동작이라도 맞지 않으면 묶음 전체를 보류한다', () => {
    const before = store.getState();
    const [valid] = suggest().singles[0].moves;
    const other = [...catalog.values()].find((move) => move.apparatus === 'reformer')!;
    const invalid: PilatesExercise[] = [
      mat.moves[0],
      valid,
      other,
      { ...valid, defaultDurationMin: 1 },
      [...catalog.values()].find((move) => move.apparatus === 'mat' && move.level === '1.5')!,
      [...catalog.values()].find(
        (move) => move.apparatus === 'mat' && getExerciseEquipment(move).requiredProps.length > 0,
      )!,
      [...catalog.values()].find((move) => move.apparatus === 'mat' && !isAutomaticMovement(move))!,
    ];
    for (const move of invalid) {
      expect(move).toBeDefined();
      expect(applyLessonSuggestion([valid, move], catalog, before).success).toBe(false);
      expect(store.getState()).toBe(before);
    }
    store.setState({ ownedEquipment: [] });
    const current = store.getState();
    expect(applyLessonSuggestion([valid], catalog, before).success).toBe(false);
    expect(applyLessonSuggestion([valid], catalog, current).success).toBe(false);
    expect(suggest().singles).toHaveLength(0);
    expect(suggest().groups).toHaveLength(0);
    expect(store.getState()).toBe(current);
  });
  it('동작 번호를 잠그면 움직이지 않고, 휴식을 준비 운동으로 세지 않는다', () => {
    const [move] = suggest().singles[0].moves;
    const locked = mat.steps.map((step, index) =>
      index === mat.steps.length - 1 ? { ...step, locked: true } : step,
    );
    store.setState({ activeSteps: locked });
    const before = store.getState();
    expect(suggest().placement.success).toBe(false);
    expect(applyLessonSuggestion([move], catalog, before).success).toBe(false);
    expect(store.getState()).toBe(before);
    const rest = { ...mat.steps[0], kind: 'rest' as const, exerciseId: '', durationMin: 1 };
    store.setState({ activeSteps: [rest], activeLevel: '2.0' });
    const extension = [...catalog.values()].find(
      (item) =>
        item.apparatus === 'mat' &&
        item.level === '2.0' &&
        item.spinalPlanes.includes('extension') &&
        item.blockCategory !== 'cooldown' &&
        isAutomaticMovement(item) &&
        !getExerciseEquipment(item).requiredProps.length,
    )!;
    expect(extension).toBeDefined();
    expect(applyLessonSuggestion([extension], catalog, store.getState()).success).toBe(false);
    expect(store.getState().activeSteps.every(isRestStep)).toBe(true);
    store.setState({ activeSteps: [mat.steps[0], { ...rest, stepId: 'pause', order: 2 }] });
    const outcome = applyLessonSuggestion([extension], catalog, store.getState());
    expect(outcome.success, outcome.message).toBe(true);
    expect(store.getState().activeSteps[1]).toEqual({ ...rest, stepId: 'pause', order: 2 });
  });
  it('추천 모듈이 다른 기구나 편집 전 자료를 보내도 원본 동작을 몰래 섞지 않는다', () => {
    const [first] = suggest().singles[0].moves;
    const other = [...catalog.values()].find((move) => move.apparatus === 'chair')!;
    registerStudioTrackAdapters({
      recommendZeroTransitionNext: () => [
        { exercise: other, reasonKo: '', keepsPosition: true, keepsSpring: true },
      ],
      getGoldenCombos: () => [
        {
          id: 'invalid',
          titleKo: '',
          subtitleKo: '',
          durationMin: 10,
          apparatus: 'mat',
          level: '1.0',
          flowNoteKo: '',
          exercises: [first, other],
        },
      ],
    });
    store.setState({ exercises: [...mat.moves, { ...first, level: '2.0' }] });
    const { singles, groups } = suggest();
    expect(singles).toHaveLength(3);
    for (const { moves } of [...singles, ...groups]) {
      expect(moves.some((move) => move.id === first.id || move.id === other.id)).toBe(false);
    }
  });
});
