import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../../../data/completePilatesSpecialtyRepertoire';
import { hasDedicated3DExerciseRig } from '../../../data/universal3dExerciseRigs';
import { classicalLessons } from './index';
import { sources } from './sources';

const lessons = Object.entries(classicalLessons);

describe('고전 매트와 준비 동작의 수업 안내', () => {
  it('목록에 있는 별도 시범 60종만 연결하고 기본 매트와 소도구 변형을 제외한다', () => {
    expect(lessons).toHaveLength(60);
    for (const [id] of lessons) {
      const exercise = ALL_INTERNALIZED_BY_ID.get(id);
      expect(exercise, id).toMatchObject({ id, apparatus: 'mat', tier: 'atomic', props: ['none'] });
      expect(id).not.toMatch(/^original-mat-|--var-/);
      expect(hasDedicated3DExerciseRig(exercise!), id).toBe(true);
    }
  });

  it('동작마다 다른 질문, 관찰 요령과 짧은 구령을 두고 세 단계로 실습한다', () => {
    for (const field of ['question', 'explanation', 'cue', 'check'] as const) {
      expect(new Set(lessons.map(([, lesson]) => lesson[field])).size, field).toBe(lessons.length);
    }
    for (const [id, lesson] of lessons) {
      expect(lesson.question, id).toMatch(/^[^.!?]+\?$/);
      expect(lesson.explanation, id).toMatch(/^(?:[^.!?]+\.){2,3}$/);
      expect(lesson.anchor, id).not.toBe(lesson.moving);
      expect(lesson.phases, id).toHaveLength(3);
      expect(new Set(lesson.phases).size, id).toBe(3);
      for (const line of [
        ...lesson.phases,
        lesson.cue,
        lesson.check,
        lesson.anchor,
        lesson.moving,
      ]) {
        expect(line, id).toMatch(/[가-힣]/);
        expect(line, id).not.toContain('\n');
      }
      expect(lesson.cue.length, id).toBeLessThanOrEqual(34);
      expect(JSON.stringify(lesson), id).not.toMatch(
        /진단|치료|완치|재활|처방|무조건|\d+\s*(?:회|세트|초|분)(?:\s|[.])/,
      );
    }
  });

  it('도립과 등 펴기에는 준비 동작과 대면 지도를 함께 안내한다', () => {
    for (const id of [
      'expanded-mat-rocking',
      'expanded-mat-double-leg-kick',
      'expanded-mat-swimming',
      'crawled-mat-corkscrew',
      'crawled-mat-jack-knife',
      'crawled-mat-boomerang',
      'crawled-mat-control-balance',
      'crawled-mat-scissors-high',
      'world-mat-swan-dive',
      'world-mat-breast-stroke',
      'world-mat-prone-dart',
    ]) {
      const lesson = classicalLessons[id];
      expect(lesson, id).toBeDefined();
      const instructions = [...lesson.phases, lesson.check].join(' ');
      expect(instructions, id).toContain('강사');
      expect(instructions, id).toMatch(/준비|먼저 (?:연습|익히고)|익힌/);
    }
  });

  it('동작과 일반 원리의 출처를 구분하고 공용 출처를 재사용한다', () => {
    const available = Object.values(sources);
    const cited = new Set(lessons.flatMap(([, lesson]) => lesson.sources));
    expect(cited.size).toBe(available.length);
    for (const [id, lesson] of lessons) {
      expect(lesson.sources.length, id).toBeGreaterThan(0);
      expect(new Set(lesson.sources).size, id).toBe(lesson.sources.length);
      for (const source of lesson.sources) {
        const url = new URL(source.url);
        expect(url.protocol, id).toBe('https:');
        expect(source.label, id).toMatch(/[가-힣]/);
        expect(source.scope, id).toMatch(/^(exercise|principle)$/);
        expect(available.includes(source), id).toBe(true);
        if (url.hostname.endsWith('nih.gov')) expect(source.scope, id).toBe('principle');
      }
    }
    expect(classicalLessons['expanded-mat-single-leg-circle'].sources[0]).toBe(
      classicalLessons['specialty-mat-classical-one-leg-circle-control'].sources[0],
    );
    expect(classicalLessons['crawled-mat-saw'].sources[0]).toBe(
      classicalLessons['specialty-mat-classical-the-saw-spiral-reach'].sources[0],
    );
  });
});
