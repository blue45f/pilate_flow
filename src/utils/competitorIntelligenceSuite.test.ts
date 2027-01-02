import { describe, it, expect } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../data/completePilatesSpecialtyRepertoire';
import type { SequenceStep } from '../types/pilates';
import {
  analyzeSequenceCompetitorTelemetry,
  buildAutoBalancedUnilateralSteps,
  buildSequenceSrtSubtitles,
  buildStudioPrintableCueSheetMarkdown,
  evaluateFiveAdvisorSequencePanel,
  findJointCareSwapsForSequence,
} from './competitorIntelligenceSuite';

const get = (stem: string) => ALL_INTERNALIZED_BY_ID.get('original-mat-' + stem)!;
const clock = get('pelvic-clock');
const breath = get('rib-breath');
const knee = get('knee-fold');
const pool = [clock, breath, knee];
const warm: SequenceStep = {
  stepId: 'a',
  order: 1,
  blockCategory: 'warmup',
  exerciseId: clock.id,
  selectedLayer: 'standard',
  durationMin: 3,
};
const fold: SequenceStep = {
  ...warm,
  stepId: 'b',
  order: 2,
  blockCategory: 'core',
  exerciseId: knee.id,
  durationMin: 2.5,
};
const rest: SequenceStep = {
  ...warm,
  stepId: 'c',
  order: 3,
  kind: 'rest',
  exerciseId: '',
  durationMin: 0.25,
};
describe('시간과 기구 조건이 남는 수업 도구', () => {
  it('교체는 전달된 후보에만 한정하고 잠금과 직접 쓴 안내를 보존한다', () => {
    expect(findJointCareSwapsForSequence([warm], [clock], 'low-back-neutral')).toEqual([]);
    const changes = findJointCareSwapsForSequence([warm], pool, 'low-back-neutral');
    expect(changes.map((item) => item.replacementExercise.id)).toEqual([breath.id]);
    expect(
      findJointCareSwapsForSequence([warm], pool, 'low-back-neutral', {
        ownedEquipment: ['chair'],
      }),
    ).toEqual([]);
    expect(
      findJointCareSwapsForSequence([warm], pool, 'low-back-neutral', {
        excludedExerciseIds: new Set([breath.id]),
      }),
    ).toEqual([]);
    expect(
      findJointCareSwapsForSequence([{ ...warm, locked: true }], pool, 'low-back-neutral'),
    ).toEqual([]);
    expect(
      findJointCareSwapsForSequence(
        [{ ...warm, instructorNote: '직접 적은 안내' }],
        pool,
        'low-back-neutral',
      ),
    ).toEqual([]);
  });
  it('강사가 계산한 시간과 심화 단계는 교체하거나 좌우를 재배정하지 않는다', () => {
    const timeEstimate: NonNullable<SequenceStep['timeEstimate']> = {
      version: 1,
      repetitions: 6,
      sets: 1,
      sides: 1,
      secondsPerRep: 5,
      holdSecPerRep: 0,
      breathsPerSet: 0,
      secondsPerBreath: 0,
      restBetweenSetsSec: 0,
      sideSwitchSec: 0,
      explanationSec: 20,
      transitionSec: 10,
    };
    expect(
      findJointCareSwapsForSequence([{ ...warm, timeEstimate }], pool, 'low-back-neutral'),
    ).toEqual([]);
    expect(
      findJointCareSwapsForSequence([{ ...warm, selectedLayer: 'hard' }], pool, 'low-back-neutral'),
    ).toEqual([]);
    expect(buildAutoBalancedUnilateralSteps([{ ...fold, timeEstimate }], pool).updatedCount).toBe(
      0,
    );
    const custom = { ...knee, id: 'local-fold' };
    expect(
      buildAutoBalancedUnilateralSteps([{ ...fold, exerciseId: custom.id }], [custom]).updatedCount,
    ).toBe(0);
  });
  it('방향을 정하지 않은 동작만 양쪽으로 나누고 입력한 시간과 메모를 유지한다', () => {
    const steps: SequenceStep[] = [
      { ...fold, instructorNote: '양쪽을 살펴보세요.' },
      { ...fold, stepId: 'l', sideMode: 'left' },
      { ...fold, stepId: 'locked', locked: true },
      rest,
    ];
    const result = buildAutoBalancedUnilateralSteps(steps, pool);
    expect(result.updatedCount).toBe(1);
    expect(result.nextSteps).toEqual([
      { ...steps[0], sideMode: 'left-then-right' },
      ...steps.slice(1),
    ]);
    expect(buildAutoBalancedUnilateralSteps(result.nextSteps, pool).updatedCount).toBe(0);
  });
  it('자문단의 가상 평점 대신 휴식을 포함한 시간과 실제 설정 다섯 항목을 확인한다', () => {
    const plan = analyzeSequenceCompetitorTelemetry([warm, fold, rest], pool);
    expect(plan.coveredPlanes).toEqual(['flexion', 'extension']);
    expect(plan.missingPlanes).toEqual(['lateral', 'rotation']);
    expect(plan.hasNeutral).toBe(true);
    const review = evaluateFiveAdvisorSequencePanel(5.75, '1.0', plan);
    expect(review.advisors).toHaveLength(5);
    expect(review.advisors.find((row) => row.id === 'time')?.headlineKo).toBe('5분 45초');
    expect(review.advisors.find((row) => row.id === 'sides')?.vote).toBe('caution');
    expect(JSON.stringify(review)).not.toMatch(/승인|보장|강사 자문|5인|인증|전문가|50분/);
  });
  it('매우 짧은 구간과 알 수 없는 동작의 시간까지 자막과 파일에 남긴다', () => {
    const short = { ...warm, durationMin: 1 / 60 };
    const missing = { ...warm, stepId: 'unknown', exerciseId: 'missing', durationMin: 2 / 60 };
    const steps = [short, missing, rest, fold];
    const text = buildSequenceSrtSubtitles('연습', steps, pool);
    expect(text).toContain('00:00:00,000 --> 00:00:01,000');
    expect(text).toContain('00:00:01,000 --> 00:00:03,000');
    expect(text).toContain('00:00:03,000 --> 00:00:18,000');
    expect(text).toContain('00:02:48,000');
    expect(buildSequenceSrtSubtitles('연습', [], pool)).toBe('');
    const cues = buildStudioPrintableCueSheetMarkdown('연습', '', 3, steps, pool);
    expect(cues).toContain('수업 2분 48초');
    expect(cues).toContain('휴식 15초 포함');
    expect(cues).toContain('동작 확인 필요');
    // A normal instruction may describe both hips without assigning paired repetitions.
    const movementRow = cues.split('\n').find((row) => row.startsWith('| 4 |'))!;
    const movementTitle = movementRow.split('|')[2].trim();
    expect(movementTitle).toBe(knee.nameKo);
    expect(movementRow).toContain(knee.cues[0]);
  });
});
