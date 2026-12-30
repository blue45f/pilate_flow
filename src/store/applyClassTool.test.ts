import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID as catalog } from '../data/completePilatesSpecialtyRepertoire';
import { buildClassDraft, type ClassDuration } from '../features/classTools/composition';
import { getSequenceDurations } from '../utils/sequenceEngine';
import { classToolLimits } from './applyClassTool';
import {
  applyClassTool,
  getActiveSequencePlanningCriteria,
  usePilatesStore as store,
} from './usePilatesStore';

const original = store.getState();
const plan = (minutes: ClassDuration) => {
  const { moves, steps } = buildClassDraft([...catalog.values()], {
    durationMinutes: minutes,
    apparatus: 'mat',
    level: '1.0',
    focusArea: 'full_body',
    availableEquipment: ['mat'],
    availableProps: [],
  });
  expect(moves[0]?.blockCategory).toBe('warmup');
  expect(moves.at(-1)?.blockCategory).toBe('cooldown');
  expect(getSequenceDurations(steps).totalSec).toBe(minutes * 60);
  return { input: { moves, minutes, title: '바닥에서 움직이는 수업', catalog }, preview: steps };
};

beforeEach(() => {
  store.setState(
    {
      ...original,
      exercises: [],
      activeSteps: [],
      ownedEquipment: ['mat', 'chair', 'reformer'],
      ownedProps: ['mini-ball', 'sliders'],
      activeTitle: '화요일 오전반',
      activeLevel: '1.0',
      activeApparatus: 'mat',
      draftCriteria: null,
      lastCriteria: null,
      activeTargetMinutes: 45,
      undoStack: [],
      redoStack: [],
    },
    true,
  );
});
afterEach(() => store.setState(original, true));

describe('수업 도구에서 편집기로 옮기기', () => {
  it.each([15, 30, 50, 60] as const)(
    '%i분 미리보기의 시간과 순서를 보존하고 한 번에 되돌린다',
    (minutes) => {
      const { input, preview } = plan(minutes);
      const before = store.getState();
      const result = applyClassTool(input, before);
      expect(result.success, result.message).toBe(true);
      const current = store.getState();
      expect(current.activeTargetMinutes).toBe(minutes);
      expect(current.activeSequenceId).not.toBe(before.activeSequenceId);
      expect(current.activeSteps).toEqual(
        preview.map((step) => ({ ...step, stepId: expect.any(String) })),
      );
      expect(getSequenceDurations(current.activeSteps).totalSec).toBe(minutes * 60);
      expect(current.activeSteps.map((step) => step.exerciseId)).toEqual(
        current.exercises.map(({ id }) => id),
      );
      expect(current.exercises[0]).not.toBe(input.moves[0]);
      expect(getActiveSequencePlanningCriteria(current).targetMinutes).toBe(minutes);
      expect(current.undoStack).toHaveLength(1);
      current.undoSequence();
      expect(store.getState()).toMatchObject({
        activeTitle: '화요일 오전반',
        activeTargetMinutes: 45,
        activeSteps: [],
        activeSequenceId: before.activeSequenceId,
      });
      store.getState().redoSequence();
      expect(store.getState().activeSteps).toEqual(current.activeSteps);
      expect(store.getState().activeTargetMinutes).toBe(minutes);
      expect(store.getState().activeSequenceId).toBe(current.activeSequenceId);
    },
  );

  it('잘못된 휴식 예산은 원본 수업을 변경하지 않고 거절한다', () => {
    const { input } = plan(30);
    for (const restMinutes of [-1, 30, 29.999, Infinity, NaN]) {
      const before = store.getState();
      expect(applyClassTool({ ...input, restMinutes }, before).success).toBe(false);
      expect(store.getState()).toBe(before);
    }
  });

  it('다른 창에서 바뀐 수업과 고정된 항목은 건드리지 않는다', () => {
    const { input, preview } = plan(15);
    const old = store.getState();
    store.setState({ activeTitle: '수정한 제목' });
    expect(applyClassTool(input, old).success).toBe(false);
    store.setState({
      activeSteps: [{ ...preview[0], locked: true, instructorNote: '지울 수 없는 메모' }],
    });
    const locked = store.getState();
    expect(applyClassTool(input, locked)).toMatchObject({
      success: false,
      message: expect.stringContaining('고정'),
    });
    expect(store.getState()).toBe(locked);
  });

  it('알 수 없는 동작이나 개인이 바꾼 동작은 자동으로 등록하지 않는다', () => {
    const { input } = plan(30);
    const copy = structuredClone(input.moves[0]);
    const current = store.getState();
    for (const id of [copy.id, 'unknown']) {
      expect(
        applyClassTool({ ...input, moves: [{ ...copy, id }, ...input.moves.slice(1)] }, current)
          .success,
      ).toBe(false);
    }
    expect(store.getState()).toBe(current);
    store.setState({ exercises: [{ ...copy, nameKo: '내가 직접 고친 동작' }] });
    expect(applyClassTool(input, store.getState()).success).toBe(false);
    expect(store.getState().exercises[0].nameKo).toBe('내가 직접 고친 동작');
  });

  it('보유 기구와 반에서 정한 조건을 함께 적용하며 조건이 달라지면 등록 전에 멈춘다', () => {
    const { input } = plan(30);
    const conditions = {
      ...getActiveSequencePlanningCriteria(store.getState()),
      availableEquipment: ['chair', 'tower'],
      preferredProps: ['sliders' as const],
    };
    store.setState({
      classGroups: [
        {
          id: 'morning',
          name: '오전반',
          type: 'group',
          defaultLevel: '1.0',
          scheduleLabel: '',
          notes: '',
          planningPreferences: { conditions },
        },
      ],
      activeTargetGroupId: 'morning',
      activeLevel: '2.0',
      activeApparatus: 'mixed',
      lastCriteria: {
        ...conditions,
        targetGroupId: 'morning',
        availableEquipment: ['chair', 'mat', 'tower'],
        level: '2.0',
        preferredProps: ['sliders', 'mini-ball'],
      },
    });
    const state = store.getState();
    expect(classToolLimits(state, getActiveSequencePlanningCriteria(state))).toEqual({
      availableEquipment: ['chair'],
      availableProps: ['sliders'],
      maxLevel: '1.0',
    });
    expect(applyClassTool(input, state).success).toBe(false);
    expect(store.getState()).toBe(state);
  });
});
