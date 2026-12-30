import { describe, expect, it, vi } from 'vitest';
import { ALL_INTERNALIZED_PILATES_EXERCISES as catalog } from '../../data/completePilatesSpecialtyRepertoire';
import { getEquipmentFamily, getExerciseEquipment } from '../../data/equipmentCatalog';
import { INITIAL_EXERCISES } from '../../data/pilatesCatalog';
import * as authoring from '../../utils/exerciseAuthoring';
import { getMovementKey, getSequenceDurations } from '../../utils/sequenceEngine';
import {
  isHighRpeExtensionOrInversionStep,
  isPreparationMovement,
} from '../../utils/sequenceFlowAnalytics';
import {
  buildClassDraft,
  classFocus,
  composeDownDogParameterizedClass,
  directionKeys,
  type ClassFocus,
  type ClassRequest,
} from './composition';

const request: ClassRequest = {
  durationMinutes: 30,
  apparatus: 'mat',
  level: '1.0',
  focusArea: 'full_body',
};

describe('기본 동작으로 수업 구성', () => {
  it.each(['reformer', 'mat', 'cadillac', 'chair', 'ladder-barrel'])(
    '%s의 네 수업 시간과 난이도, 다섯 주제를 모두 확인한다',
    (equipment) => {
      const apparatus = getEquipmentFamily(equipment)!;
      for (const durationMinutes of [15, 30, 50, 60] as const) {
        for (const level of ['1.0', '1.5', '2.0'] as const) {
          for (const focusArea of Object.keys(classFocus) as ClassFocus[]) {
            const options = {
              durationMinutes,
              apparatus,
              level,
              focusArea,
              availableEquipment: [equipment],
            };
            const draft = buildClassDraft(catalog, options);
            const { moves, steps } = draft;
            if (equipment === 'ladder-barrel' && level === '1.0') {
              // The available basics lack a complete four-plane sequence.
              expect(moves).toHaveLength(0);
              expect(draft.issue).toBeTruthy();
              continue;
            }
            expect(draft.issue, JSON.stringify(options)).toBe('');
            expect(moves[0].blockCategory).toBe('warmup');
            expect(moves.at(-1)?.blockCategory).toBe('cooldown');
            expect(isPreparationMovement(steps[0], moves[0])).toBe(true);
            expect(new Set(moves.map(getMovementKey)).size).toBe(moves.length);
            expect(getSequenceDurations(steps).totalSec).toBe(durationMinutes * 60);
            expect(
              directionKeys.every((key) => moves.some((move) => move.spinalPlanes.includes(key))),
            ).toBe(true);
            expect(
              moves.every((move, i) => {
                const info = getExerciseEquipment(move);
                return (
                  move.apparatus === apparatus &&
                  info.requiredEquipment.join() === equipment &&
                  info.requirementsKnown &&
                  move.box === 'none' &&
                  !info.requiredProps.length &&
                  Number(move.level) <= Number(level) &&
                  authoring.isAutomaticMovement(move) &&
                  !isHighRpeExtensionOrInversionStep(steps[i], move) &&
                  move.id === steps[i].exerciseId &&
                  steps[i].order === i + 1 &&
                  !move.id.startsWith('specialty-') &&
                  !move.id.includes('--')
                );
              }),
            ).toBe(true);
          }
        }
      }
    },
  );

  it('휴식을 포함한 총 시간을 정확히 맞추고 잘못된 휴식은 거절한다', () => {
    expect(getSequenceDurations(buildClassDraft(catalog, request).steps).restSec).toBe(0);
    const draft = buildClassDraft(catalog, { ...request, durationMinutes: 60, restMinutes: 2.5 });
    expect(draft.issue).toBe('');
    expect(getSequenceDurations(draft.steps)).toEqual({ totalSec: 3600, exerciseSec: 3450, restSec: 150 });
    for (const restMinutes of [-1, NaN, Infinity, 30, 0.001]) {
      const invalid = buildClassDraft(catalog, { ...request, restMinutes });
      expect(invalid.moves).toEqual([]);
      expect(invalid.issue).toContain('휴식');
    }
  });

  it('목록의 앞 60개에 없는 기초 동작도 준비와 마무리에 쓸 수 있다', () => {
    const others = INITIAL_EXERCISES.filter((ex) => ex.apparatus !== 'mat');
    const mat = INITIAL_EXERCISES.filter((ex) => ex.apparatus === 'mat');
    expect(others.length).toBeGreaterThan(60);
    const picked = composeDownDogParameterizedClass([...others, ...mat], request);
    expect(picked.length).toBeGreaterThan(2);
    expect(picked.every((ex) => mat.includes(ex))).toBe(true);
  });

  it('준비와 마무리가 없으면 기구나 수준을 바꿔 채우지 않는다', () => {
    for (const block of ['warmup', 'cooldown']) {
      const sparse = INITIAL_EXERCISES.map((ex) =>
        ex.apparatus === 'mat' && ex.blockCategory === block
          ? { ...ex, level: '2.0' as const }
          : ex,
      );
      expect(composeDownDogParameterizedClass(sparse, request)).toEqual([]);
    }
    expect(
      composeDownDogParameterizedClass(catalog, { ...request, availableEquipment: [] }),
    ).toEqual([]);
    expect(
      composeDownDogParameterizedClass(catalog, {
        ...request,
        apparatus: 'cadillac',
        availableEquipment: ['tower'],
      }),
    ).toEqual([]);
    expect(
      composeDownDogParameterizedClass(catalog, {
        ...request,
        apparatus: 'barrel',
        availableEquipment: ['barrel'],
      }),
    ).toEqual([]);
  });

  it('영상 수업과 관찰만 하는 동작, 기구 미확인, 소도구 누락을 건너뛴다', () => {
    const withoutOpen = INITIAL_EXERCISES.filter((ex) => ex.blockCategory !== 'warmup');
    const opening = INITIAL_EXERCISES.find(
      (ex) => ex.apparatus === 'mat' && ex.blockCategory === 'warmup',
    )!;
    for (const change of [
      { id: 'ex-global-mat-01' },
      { id: 'crawled-cadillac-hanging-pullups' },
      { requiredEquipment: [] },
      { requiredEquipment: ['mat', 'reformer'] },
      { nameEn: 'Roll Over' },
    ]) {
      expect(
        composeDownDogParameterizedClass([...withoutOpen, { ...opening, ...change }], request),
      ).toEqual([]);
    }
    const withBall = [...withoutOpen, { ...opening, props: ['mini-ball' as const] }];
    expect(composeDownDogParameterizedClass(withBall, request)).toEqual([]);
    expect(
      composeDownDogParameterizedClass(withBall, { ...request, availableProps: ['mini-ball'] })[0]
        ?.id,
    ).toBe(opening.id);
  });

  it('실제 자동 구성 대상이 아닌 동작은 시작 단계로 쓰지 않는다', () => {
    const allowed = authoring.isAutomaticMovement;
    const gate = vi
      .spyOn(authoring, 'isAutomaticMovement')
      .mockImplementation((ex) => ex.blockCategory !== 'warmup' && allowed(ex));
    try {
      expect(composeDownDogParameterizedClass(catalog, request)).toEqual([]);
    } finally {
      gate.mockRestore();
    }
  });
});
