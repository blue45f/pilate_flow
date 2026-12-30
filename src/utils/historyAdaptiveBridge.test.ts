import { describe, expect, it } from 'vitest';
import { stepSchema } from '../schemas/cloudBackupSchema';
import { syntheticPlanningExercise } from '../test/planningFixtures';
import type { ClassHistoryLog, PilatesExercise, SequenceStep } from '../types/pilates';
import {
  analyzeHistoryLogsForNextClass,
  buildAdaptiveNextClassDraft,
} from './historyAdaptiveBridge';

const warm = syntheticPlanningExercise('reformer', 'warmup');
const core = syntheticPlanningExercise('reformer', 'core');
const alt = syntheticPlanningExercise('reformer', 'core', 'beta');
const finish = syntheticPlanningExercise('reformer', 'cooldown');
const moves = [warm, core, finish];
const snapshot = moves.map((exercise, index): SequenceStep => ({
  stepId: 'test-' + index,
  order: index + 1,
  exerciseId: exercise.id,
  blockCategory: exercise.blockCategory,
  selectedLayer: 'standard',
  durationMin: 5,
}));
function log(overrides: Partial<ClassHistoryLog> = {}): ClassHistoryLog {
  return {
    id: 'test-log',
    sequenceId: 'lesson',
    sequenceTitle: '기구 수업',
    taughtAt: '2026-10-01T09:30:00.000Z',
    groupId: 'first',
    groupName: '오전반',
    level: '1.0',
    apparatus: 'reformer',
    rating: 3,
    intensity: 'moderate',
    instructorReflection: '',
    exerciseIds: moves.map((exercise) => exercise.id),
    stepsSnapshot: structuredClone(snapshot),
    ...overrides,
  };
}
function draft(entry: ClassHistoryLog, exercises: PilatesExercise[] = [...moves, alt]) {
  return buildAdaptiveNextClassDraft({ logs: [entry], exercises, ownedEquipment: ['reformer'] });
}

describe('수업 기록에서 다음 초안으로 이어지는 설정', () => {
  it.each([
    ['intense', 1, '스프링 무거움. 어깨가 불편했다.', 'review'],
    ['relaxed', 5, '스프링 가벼움. 한 단계 올려 보기', 'review'],
    ['moderate', 3, '저항이 약하지 않았다.', 'review'],
    ['moderate', 4, '장력은 그대로.', 'review'],
    ['intense', 1, '시간 부족, 다리가 무거웠다.', 'keep'],
    ['relaxed', 5, '여유 있었음.', 'keep'],
  ] as const)('체감 %s · 평점 %i · %s', (intensity, rating, instructorReflection, signal) => {
    const entry = log({ intensity, rating, instructorReflection });
    const step = entry.stepsSnapshot![1];
    step.customSpringOverride = '2R + 1B · 강사와 연결 위치 확인';
    const original = structuredClone(entry);
    const result = draft(entry);
    expect(result?.signal.springLoadSignal).toBe(signal);
    expect(result?.signal.recommendedLayer).not.toBe('hard');
    expect(result?.signal.recommendedLevel).toBe('1.0');
    expect(result?.signal.rationaleBulletsKo.join(' ')).not.toMatch(
      /한 단계|강화|올려|낮춰|가벼운|권장 스프링|자동 교체/,
    );
    expect(result?.steps).toEqual(original.stepsSnapshot);
    expect(result?.steps.every((s) => stepSchema.safeParse(s).success)).toBe(true);
    expect(entry).toEqual(original);
  });

  it('스프링을 따로 지정하지 않아도 기록의 자유 서술로 수업 설정을 만들지 않는다', () => {
    const result = draft(log({ instructorReflection: '1R 스프링 무거웠음' }));
    expect(result?.steps).toEqual(snapshot);
    expect(result?.substitutions).toEqual([]);
    expect(result?.signal.rationaleBulletsKo.join(' ')).toContain('그대로');
  });

  it('일찍 끝난 수업은 준비 동작 하나를 원래 수업 시간까지 늘리지 않는다', () => {
    const entry = log({
      stepsSnapshot: [{ ...snapshot[0], durationMin: 10.25 }],
      actualDurationSec: 10,
      criteriaSnapshot: {
        targetMinutes: 30,
        apparatus: 'reformer',
        level: '1.0',
        focusPreset: 'full-body',
        preferredProps: [],
        excludeDaysWindow: 0,
        defaultLayer: 'standard',
      },
    });
    const result = draft(entry);
    expect(result?.steps).toEqual(entry.stepsSnapshot);
    expect(result?.targetMinutes).toBe(10.25);
    expect(result?.signal.rationaleBulletsKo[0]).toContain('구간만');
  });

  it('짧은 기록과 반복한 동작마다 강사가 적은 설정과 잠금, 휴식을 그대로 둔다', () => {
    const stepsSnapshot: SequenceStep[] = [
      {
        ...snapshot[1],
        order: 1,
        locked: true,
        customSpringOverride: '2R',
        instructorNote: '왼쪽',
      },
      {
        ...snapshot[1],
        order: 2,
        stepId: 'rest',
        kind: 'rest',
        exerciseId: '',
        blockCategory: 'cooldown',
        durationMin: 1,
      },
      {
        ...snapshot[1],
        order: 3,
        stepId: 'other',
        customSpringOverride: '1R + 1B',
        instructorNote: '오른쪽',
      },
    ];
    const result = draft(log({ stepsSnapshot, intensity: 'intense', rating: 1 }));
    expect(result?.targetMinutes).toBe(11);
    expect(result?.steps).toEqual(stepsSnapshot);
  });

  it('기구·설정·몸의 방향이 같은 후보로만 교체하고 변경한 동작 이름을 표시한다', () => {
    const other: PilatesExercise = { ...alt, id: 'other', springs: '2R' };
    const turned: PilatesExercise = { ...alt, id: 'turned', spinalPlanes: ['rotation'] };
    const classVideo: PilatesExercise = { ...alt, id: 'ex-kr-class' };
    const result = draft(log(), [...moves, other, turned, classVideo, alt]);
    expect(result?.steps.map((s) => s.exerciseId)).toEqual([warm.id, alt.id, finish.id]);
    expect(result?.substitutions).toEqual([
      expect.objectContaining({ fromExerciseId: core.id, toExerciseId: alt.id }),
    ]);
    expect(result?.steps[1].customSpringOverride).toBeUndefined();
  });

  it('다른 반의 스프링 메모를 섞거나 기록이 없는 반에 다른 반 초안을 쓰지 않는다', () => {
    const logs = [
      log(),
      log({
        groupId: 'other',
        taughtAt: '2026-09-30T10:00:00.000Z',
        instructorReflection: '스프링 약함',
      }),
    ];
    expect(analyzeHistoryLogsForNextClass(logs)?.springLoadSignal).toBe('keep');
    expect(analyzeHistoryLogsForNextClass(logs, { targetGroupId: 'other' })?.springLoadSignal).toBe(
      'review',
    );
    expect(
      buildAdaptiveNextClassDraft({ logs, exercises: moves, targetGroupId: 'missing' }),
    ).toBeNull();
  });

  it('등록되지 않은 동작이나 기구가 다른 수업에 예전 스프링을 넘기지 않는다', () => {
    const entry = log();
    entry.stepsSnapshot![1].customSpringOverride = '1R';
    expect(draft(entry, [warm, alt, finish])).toBeNull();
    expect(draft({ ...entry, apparatus: 'chair' })).toBeNull();
    expect(draft(entry, [warm, { ...core, requiredEquipment: ['cadillac'] }, finish])).toBeNull();
    expect(draft(entry, [warm, { ...core, level: '2.0' }, finish])).toBeNull();
  });

  it('준비 동작 없이 강한 뒤로 펴기로 시작하는 초안은 만들지 않는다', () => {
    const extension = {
      ...syntheticPlanningExercise('reformer', 'extension'),
      level: '2.0' as const,
    };
    expect(
      draft(
        log({
          level: '2.0',
          stepsSnapshot: undefined,
          exerciseIds: [extension.id, core.id, finish.id],
        }),
        [...moves, extension],
      ),
    ).toBeNull();
  });
});
