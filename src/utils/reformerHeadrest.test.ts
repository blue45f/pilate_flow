import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../data/completePilatesSpecialtyRepertoire';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import { reformerHeadrest, usesFlatHeadrest } from './reformerHeadrest';
import { resolveStepSetup } from './transitionSummary';

describe('어깨로 체중을 옮길 때 머리 받침', () => {
  it('ignores a stale raised option on bridge, including during the preceding footwork', () => {
    const exercise = INITIAL_EXERCISES.find((ex) => ex.id === 'ex-kr-reformer-01')!;
    const step = {
      exerciseId: exercise.id, stepId: 'opening', order: 1, durationMin: 4,
      selectedLayer: 'standard', blockCategory: exercise.blockCategory, headrestOverride: 'up',
    } as const;
    expect(exercise.headrest).toBe('flat');
    expect(resolveStepSetup(step, exercise, 'balanced-body').headrest).toBe('flat');
    expect(reformerHeadrest({ ...exercise, headrest: 'up' })).toBe('flat');
    expect(step.headrestOverride).toBe('up');
  });

  it('covers known derivatives without treating a reaching arm as an inversion', () => {
    const locked = [...ALL_INTERNALIZED_BY_ID.values()].filter((ex) => usesFlatHeadrest(ex.id));
    expect(locked.length).toBeGreaterThan(14);
    for (const ex of locked) {
      expect(ex.apparatus).toBe('reformer');
      expect(reformerHeadrest(ex, 'up')).toBe('flat');
    }
    const arm = ALL_INTERNALIZED_BY_ID.get('world-reformer-longbox-overhead-press')!;
    expect(reformerHeadrest(arm, 'up')).toBe('up');
    expect(usesFlatHeadrest('custom-bridge')).toBe(false);
  });
});
