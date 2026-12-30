import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import { basicDemonstrationIds } from './basicDemonstrations';
import { observationIds } from './observation';
import { withInstructorStages } from './instructorStages';
import { demonstrationStages, teachingView } from './presentation';
import { lessonFor, movementLessons } from './theory';

describe('강사 시범을 관찰할 세 단계', () => {
  const observed = [...observationIds].filter((id) => id.startsWith('world-'));
  it('관찰 전용 원형과 변형 모두 메모와 같은 세 문장을 순서대로 표시한다', () => {
    expect(observed).toHaveLength(92);
    for (const id of observed) {
      const source = ALL_INTERNALIZED_BY_ID.get(id)!;
      const lesson = lessonFor(source)!;
      expect(teachingView(source).observe, id).toBe(true);
      expect(demonstrationStages(lesson), id).toEqual(source.cues);
      for (const phase of lesson.phases)
        expect(phase.startsWith('기본 동작 · '), id).toBe(basicDemonstrationIds.has(id));
      expect(lesson.phases[0], id).toContain('강사');
      expect(lesson.phases.join(' '), id).not.toMatch(/연습해요|익혀요|준비해요|혼자 해요/);
      expect(lesson.phases, id).not.toBe(source.cues);
    }
  });

  it('질문, 원리, 지지점, 강사 발화, 주의와 출처를 그대로 두고 개인 수정은 덮어쓰지 않는다', () => {
    const id = 'world-reformer-reformer-overhead';
    const source = ALL_INTERNALIZED_BY_ID.get(id)!;
    const before = { ...movementLessons[id], phases: ['처음', '중간', '끝'] as const };
    const result = withInstructorStages({ [id]: before });
    expect(result[id]).toEqual({ ...before, phases: source.cues });
    expect(result[id].sources).toBe(before.sources);
    expect(before.phases).toEqual(['처음', '중간', '끝']);
    expect(
      lessonFor({ ...source, cues: ['내가 적은 안내', ...source.cues.slice(1)] }),
    ).toBeUndefined();
    expect(lessonFor({ ...source, isCustom: true })).toBeUndefined();
    expect(lessonFor({ ...source, precautions: '지난 시간에 본 자세만 살펴요.' })).toBeUndefined();
  });

  it('직접 연습할 수 있는 준비 동작과 매트·별도 기구의 설명은 건드리지 않는다', () => {
    const parents = new Set(observed.map((id) => id.split('--')[0]));
    const unaffected = withInstructorStages(movementLessons);
    const preparations: string[] = [];
    for (const [id, lesson] of Object.entries(movementLessons)) {
      if (observed.includes(id)) continue;
      expect(unaffected[id], id).toBe(lesson);
      if (parents.has(id.split('--')[0])) preparations.push(id);
    }
    expect(preparations).toHaveLength(18);
    for (const id of preparations) {
      const exercise = ALL_INTERNALIZED_BY_ID.get(id)!;
      expect(teachingView(exercise).observe, id).toBe(false);
      expect(lessonFor(exercise)?.phases, id).toBe(movementLessons[id].phases);
    }
    const prep = ALL_INTERNALIZED_BY_ID.get('world-cadillac-cadillac-guillotine--var-prep')!;
    expect(lessonFor(prep)?.phases[1]).toContain('강사가 바를 받친 채');
    const hanging = ALL_INTERNALIZED_BY_ID.get(
      'world-cadillac-cadillac-hanging-back-extension--var-prep',
    )!;
    expect(lessonFor(hanging)?.phases[1]).toContain('고리를 쓰지 않고');
  });
});
