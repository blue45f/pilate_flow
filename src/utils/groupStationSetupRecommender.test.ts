import { describe, expect, it } from 'vitest';
import { syntheticPlanningExercise } from '../test/planningFixtures';
import type { PilatesExercise, SequenceStep } from '../types/pilates';
import {
  buildGroupStationWorkbenchRecommendations,
  buildLiveStageNextSpringVoiceBriefingKo as read,
  buildLiveStageTvGroupStationHudModel as build,
} from './groupStationSetupRecommender';

const first = {
  ...syntheticPlanningExercise('reformer', 'core'),
  springs: '1Y',
  nameKo: '첫 동작',
};
const second = {
  ...syntheticPlanningExercise('reformer', 'core', 'beta'),
  springs: '3R',
  nameKo: '두 번째 동작',
};
function step(exercise: PilatesExercise, customSpringOverride?: string): SequenceStep {
  return {
    stepId: 'step-' + exercise.id,
    order: 1,
    exerciseId: exercise.id,
    blockCategory: exercise.blockCategory,
    durationMin: 5,
    selectedLayer: 'standard',
    customSpringOverride,
  };
}

const incoming = {
  activeStep: step(first, '2R'),
  activeExercise: first,
  upcomingStep: step(second, '1B'),
  upcomingExercise: second,
  remainingSec: 14,
};

describe('수업 전광판과 스프링 음성 안내', () => {
  it('동작 등록값보다 강사가 정한 표기를 먼저 보여 주고 장력과 근활성을 추정하지 않는다', () => {
    const hud = build(incoming);
    expect(hud.nextSwitchChanged).toBe(true);
    expect(hud.nextSwitchUrgent).toBe(true);
    expect(hud.currentSpringKo).toBe('2R');
    expect(hud.nextSwitchHeadlineKo).toContain('2R → 1B');
    expect(hud.stations).toHaveLength(4);
    expect(hud.stations.every((row) => row.activeSpringKo === '직접 설정 2R')).toBe(true);
    expect(read(hud)).toContain('2R에서 1B');
    expect(read(hud)).toContain('두 번째 동작');
    expect(JSON.stringify(hud) + read(hud)).not.toMatch(
      /활성|정렬 유지|1Y|3R|변경해|저항 완화|[0-9] (N|J)\b/,
    );
  });

  it('휴식 중 다음 동작 안내는 첫 동작 한 개만 가리킨다', () => {
    const hud = build({ ...incoming, previewAfterRest: true });
    expect(hud.nextExerciseNameKo).toBe(first.nameKo);
    expect(hud.nextSpringKo).toBe('2R');
    expect(read(hud)).toContain('휴식 뒤 첫 동작');
    expect(hud.nextSwitchUrgent).toBe(false);
    expect(JSON.stringify(hud) + read(hud)).not.toMatch(/1B|두 번째|마지막/);
    expect(hud.stations[0].activeSpringKo).toBe('휴식');
  });

  it('마지막 동작 하나를 앞둔 휴식도 마지막 동작을 끝낸 경우와 구분한다', () => {
    const params = { ...incoming, upcomingStep: undefined, upcomingExercise: undefined };
    expect(read(build({ ...params, previewAfterRest: true }))).toContain('휴식 뒤 첫 동작');
    expect(read(build(params))).toBe('마지막 동작입니다.');
  });

  it.each([
    '',
    '   ',
    '설정 미확인',
    '1R 또는 2R',
    '1R + 개인 메모',
    '2R 1B 미정',
    '1B +',
    '스프링 40N',
  ])('미확인 표기 %s 에서 유지나 변경을 지시하지 않는다', (raw) => {
    const hud = build({ ...incoming, upcomingStep: step(second, raw) });
    expect(hud.nextSwitchUrgent).toBe(false);
    expect(hud.nextSwitchChanged).toBe(false);
    expect(hud.nextSwitchHeadlineKo).toContain('확인 필요');
    expect(read(hud)).not.toMatch(/같은 표기|유지|설정 변경|3R|개인 메모|40N/);
  });

  it('좌우는 선택한 진행 방식, 난이도는 수업안에 따라 표시한다', () => {
    const assigned = { ...first, isUnilateral: true };
    const empty = buildGroupStationWorkbenchRecommendations([]);
    const hud = build({
      ...incoming,
      stationBundle: empty,
      activeExercise: assigned,
      activeStep: { ...step(first), sideMode: 'together', selectedLayer: 'easy' },
    });
    expect(hud.isUnilateral).toBe(false);
    expect(
      hud.stations.every(
        (row) => row.recommendedLayer === 'easy' && row.activeSpringKo === '등록 표기 1Y',
      ),
    ).toBe(true);
    expect(
      build({ ...incoming, activeStep: { ...step(first), sideMode: 'left' } }).isUnilateral,
    ).toBe(true);
  });

  it('같은 기구와 표기라도 실제 장력이 같다고 말하지 않는다', () => {
    const hud = build({
      ...incoming,
      activeStep: step(first, '2R + 1B'),
      upcomingStep: step(second, '2R1B'),
    });
    expect(hud.nextSwitchChanged).toBe(false);
    expect(read(hud)).toContain('같은 표기');
    expect(read(hud)).not.toMatch(/유지|같은 장력/);
  });

  it.each(['mat', 'barrel'] as const)('%s에 남은 스프링 코드를 읽지 않는다', (apparatus) => {
    const noSpring = syntheticPlanningExercise(apparatus, 'core');
    const hud = build({
      ...incoming,
      upcomingStep: step(noSpring, '1Y'),
      upcomingExercise: noSpring,
    });
    expect(hud.nextSpringKo).toBe('스프링 없음');
    expect(hud.nextSwitchChanged).toBe(true);
    expect(read(hud)).not.toContain('1Y');
  });

  it('기구 종류와 기록이 맞지 않거나 다른 단계의 정보가 넘어오면 안내를 보류한다', () => {
    const missing = build({ ...incoming, upcomingExercise: first });
    expect(read(missing)).toContain('동작 확인 필요');
    expect(read(missing)).not.toContain('1B');
    const wrong = build({
      ...incoming,
      upcomingExercise: { ...second, requiredEquipment: ['tower'] },
    });
    expect(read(wrong)).toContain('기구 확인 필요');
    expect(read(wrong)).not.toContain('1B');
  });

  it('같은 캐딜락 계열이라도 실제 타워와 캐딜락은 구분한다', () => {
    const cadillac = syntheticPlanningExercise('cadillac', 'core');
    const tower = { ...cadillac, id: 'qa-tower', requiredEquipment: ['tower'] };
    const hud = build({
      ...incoming,
      activeStep: step(cadillac, '1B'),
      activeExercise: cadillac,
      upcomingStep: step(tower, '1B'),
      upcomingExercise: tower,
    });
    expect(hud.nextSwitchChanged).toBe(true);
    expect(read(hud)).toContain('타워');
    expect(read(hud)).not.toContain('같은 표기');
  });
});
