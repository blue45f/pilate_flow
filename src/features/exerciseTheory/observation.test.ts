import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import { isAutomaticMovement } from '../../utils/exerciseAuthoring';
import { lessonFor } from './theory';
import { teachingView } from './presentation';
import { observationIds } from './observation';

describe('강사 시범을 보는 구간', () => {
  it('관찰 전용으로 안내한 원형과 변형은 자동 구성에 넣지 않는다', () => {
    for (const id of observationIds) {
      const source = ALL_INTERNALIZED_BY_ID.get(id);
      expect(source, id).toBeDefined();
      expect(lessonFor(source!), id).toBeDefined();
      expect(teachingView(source!).observe, id).toBe(true);
      expect(isAutomaticMovement(source!), id).toBe(false);
    }
    for (const [id, exercise] of ALL_INTERNALIZED_BY_ID) {
      const lesson = lessonFor(exercise)!;
      const instructions = [
        exercise.nameKo,
        ...exercise.cues,
        lesson.segment,
        ...lesson.phases,
      ].join(' ');
      if (
        /강사 시범에서|혼자 따라 하거나 시범|준비 관찰|지지점 관찰|움직임 관찰|강사가 양팔을 벌리고 균형/.test(
          instructions,
        )
      ) {
        expect(observationIds.has(id), id).toBe(true);
      }
    }
  });

  it('같은 기구 이름이 있어도 손을 짚고 연습하는 준비 과정과 손을 떼는 시범을 구분한다', () => {
    for (const [id, exercise] of ALL_INTERNALIZED_BY_ID) {
      const family = id.split('--')[0];
      if (family === 'crawled-reformer-russian-splits' || family.includes('hanging')) {
        expect(teachingView(exercise).observe, id).toBe(true);
        expect(isAutomaticMovement(exercise), id).toBe(false);
      }
    }
    const prep = ALL_INTERNALIZED_BY_ID.get(
      'world-reformer-reformer-front-splits-hands-free--var-prep',
    )!;
    expect(lessonFor(prep)?.phases.join(' ')).toContain('손을 짚');
    expect(teachingView(prep).observe).toBe(false);
  });
});
