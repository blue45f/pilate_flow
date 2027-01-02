import { describe, expect, it } from 'vitest';
import { getActiveSequencePlanningCriteria, usePilatesStore } from '../../store/usePilatesStore';
import { exerciseMatchesCriteria, getMovementKey, getSequenceDurations, isRestStep } from '../../utils/sequenceEngine';
import { isHighRpeExtensionOrInversionStep, isPreparationMovement } from '../../utils/sequenceFlowAnalytics';
import { composeClass } from './compose';
import { buildSafeTransitionOptimization } from '../../utils/transitionSummary';

const state = usePilatesStore.getState();
const lookup = new Map(state.exercises.map((exercise) => [exercise.id, exercise]));
const criteria = { ...getActiveSequencePlanningCriteria(state), restMinutes: 0 };

describe('수업 자동 구성의 방향 균형', () => {
  it.each(['1.0', '1.5', '2.0'] as const)('실제 매트 %s 목록의 네 방향과 준비·마무리를 유지한다', (level) => {
    const request = { ...criteria, level };
    const steps = composeClass(request, state.exercises, [], { theme: 'full-body', take: 0 });
    const moves = steps.filter((step) => !isRestStep(step)).map((step) => lookup.get(step.exerciseId)!);
    expect(new Set(moves.flatMap((move) => move.spinalPlanes))).toEqual(
      new Set(['neutral', 'flexion', 'extension', 'lateral', 'rotation']),
    );
    expect(moves.every((move) => exerciseMatchesCriteria(move, request))).toBe(true);
    expect(new Set(moves.map(getMovementKey)).size).toBe(moves.length);
    expect(moves[0].blockCategory).toBe('warmup');
    expect(moves.at(-1)?.blockCategory).toBe('cooldown');
    const lastOpening = moves.reduce((last, move, index) =>
      (move.blockCategory === 'warmup' || move.blockCategory === 'footwork') ? index : last, -1);
    expect(moves.slice(0, lastOpening + 1).every((move) =>
      move.blockCategory === 'warmup' || move.blockCategory === 'footwork')).toBe(true);
    const firstCooldown = moves.findIndex((move) => move.blockCategory === 'cooldown');
    expect(moves.slice(firstCooldown).every((move) => move.blockCategory === 'cooldown')).toBe(true);
    expect(getSequenceDurations(steps).totalSec).toBe(3000);
    if (level === '1.0') {
      // warmup(supine) + footwork(standing) 고정 시 가능한 최소 전환 수(6회) 유지
      expect(moves.filter((move, index) => index && move.bodyPosition !== moves[index - 1].bodyPosition).length).toBeLessThanOrEqual(6);
    }
  });

  it('혼합 기구의 늦은 캐딜락 준비를 경계로 유지하면서 안전한 구간 내부 전환을 줄인다', () => {
    const request = { ...criteria, apparatus: 'mixed' as const, availableEquipment: ['reformer', 'cadillac'], ownedApparatus: ['reformer' as const, 'cadillac' as const], level: '2.0' as const };
    const steps = composeClass(request, state.exercises, [], { theme: 'full-body', take: 0 });
    const ids = steps.map(step => step.exerciseId);
    const original = [
      'original-cadillac-pelvic-rock', 'ex-upper-01', 'expanded-reformer-thigh-stretch', 'expanded-reformer-long-stretch',
      'original-cadillac-table-ankle', 'ex-bridging-02', 'original-cadillac-table-knee-fold',
      'original-cadillac-prone-back-reach', 'expanded-cadillac-leg-springs-beats', 'expanded-cadillac-kneeling-side-bend',
    ];
    expect(ids.slice(0, 5)).toEqual(original.slice(0, 5));
    expect(ids.slice(5)).toEqual([original[5], original[6], original[8], original[7], original[9]]);
    const baseline = original.map(id => steps.find(step => step.exerciseId === id)!);
    const before = buildSafeTransitionOptimization(baseline, lookup).beforeTransitionCount;
    const after = buildSafeTransitionOptimization(steps, lookup).beforeTransitionCount;
    expect(after).toBeLessThan(before);
    expect(new Set(ids)).toEqual(new Set(original));
    expect(getSequenceDurations(steps).totalSec).toBe(3000);
  });

  it('고정 동작, 휴식 시간 및 준비 운동 순서를 보존한다', () => {
    const request = { ...criteria, restMinutes: 5 };
    const initial = composeClass(request, state.exercises, [], { theme: 'full-body', take: 0 });
    const keepId = initial.find((step) => step.blockCategory === 'core')!.exerciseId;
    const steps = composeClass(request, state.exercises, [], { theme: 'full-body', take: 1, keepId });
    const locked = steps.filter((step) => step.locked);
    expect(locked.map((step) => step.exerciseId)).toEqual([keepId]);
    expect(getSequenceDurations(steps)).toEqual({ totalSec: 3000, exerciseSec: 2700, restSec: 300 });
    const firstPrep = steps.findIndex((step) => !isRestStep(step) && isPreparationMovement(step, lookup.get(step.exerciseId)!));
    const firstChallenge = steps.findIndex((step) => !isRestStep(step) && isHighRpeExtensionOrInversionStep(step, lookup.get(step.exerciseId)!));
    expect(firstPrep).toBeGreaterThanOrEqual(0);
    if (firstChallenge >= 0) expect(firstPrep).toBeLessThan(firstChallenge);
  });
});
