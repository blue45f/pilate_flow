import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../../../data/completePilatesSpecialtyRepertoire';
import type { LessonSource } from '../types';
import { apparatusBases, otherApparatusLessons } from './index';
import { equipmentReferences as ref } from './sources';

const entries = Object.entries(apparatusBases);
const directSources = {
  'world-reformer-reformer-overhead': ref.overhead,
  'world-reformer-reformer-long-spine-massage': ref.longSpine,
  'world-reformer-reformer-corkscrew': ref.corkscrew,
  'world-reformer-shortbox-side-situp': ref.sit,
  'world-reformer-longbox-pulling-straps-plow': ref.plow,
  'world-reformer-reformer-star': ref.star,
  'world-reformer-reformer-side-lying-circles': ref.reformerSideFoot,
  'world-cadillac-pushthrough-single-leg-tower': ref.singleTower,
  'world-cadillac-trapeze-breathing': ref.trapeze,
  'world-cadillac-cadillac-airplane': ref.airplane,
  'world-chair-chair-frog-facing-front': ref.frogIn,
  'world-chair-chair-star': ref.chairStar,
  'world-chair-chair-frog-facing-back': ref.frogOut,
};

describe('기구별로 추가한 동작 원리', () => {
  it('등록된 일반 기구 원형만 다루고 이름이나 ID가 비슷한 동작을 섞지 않는다', () => {
    expect(entries).toHaveLength(73);
    const expected = { reformer: 41, chair: 16, cadillac: 13, barrel: 3 };
    for (const [name, count] of Object.entries(expected)) {
      expect(
        entries.filter(([id]) => id.startsWith('world-' + name + '-')),
        name,
      ).toHaveLength(count);
    }
    for (const [id, lesson] of entries) {
      expect(ALL_INTERNALIZED_BY_ID.get(id), id).toMatchObject({
        id,
        apparatus: id.split('-')[1],
        variationKind: 'archetype',
        parentArchetypeId: id,
      });
      expect(otherApparatusLessons[id]).toBe(lesson);
    }
    expect(apparatusBases['world-reformer-reformer-side-splits-heavy']).toBeUndefined();
    expect(apparatusBases['world-cadillac-cadillac-side-bend-trapeze'].question).toContain(
      '자전거',
    );
    expect(apparatusBases['world-chair-chair-reverse-pike'].moving).toContain('두 다리');
    expect(apparatusBases['world-chair-chair-reverse-pike'].anchor).toContain('좌판 앞쪽');
  });

  it('질문, 설명, 확인점, 짧은 말과 세 단계를 동작마다 따로 둔다', () => {
    for (const key of ['question', 'explanation', 'check', 'cue'] as const) {
      expect(new Set(entries.map(([, lesson]) => lesson[key])).size, key).toBe(entries.length);
    }
    for (const [id, lesson] of entries) {
      expect(lesson.question, id).toMatch(/^[^.?!]+\?$/);
      expect(lesson.explanation, id).toMatch(/^(?:[^.?!]+\.){2,3}$/);
      expect(lesson.anchor, id).not.toBe(lesson.moving);
      expect(new Set(lesson.phases).size, id).toBe(3);
      expect(lesson.cue.length, id).toBeLessThanOrEqual(34);
      for (const line of [
        lesson.question,
        lesson.explanation,
        lesson.check,
        lesson.cue,
        lesson.anchor,
        lesson.moving,
        ...lesson.phases,
      ]) {
        expect(line, id).toMatch(/[가-힣]/);
        expect(line, id).toBe(line.trim());
        expect(line, id).not.toMatch(
          /치료|진단|완치|교정|처방|무조건|100%|[!→]|\d+\s*(?:회|초|세트|kg|[RYBG])/i,
        );
      }
      if (lesson.concept === 'spring') {
        expect(
          lesson.sources.some((s) => s.scope === 'equipment'),
          id,
        ).toBe(true);
        expect(lesson.explanation, id).toContain('스프링');
      }
    }
  });

  it('같은 동작 시범 13개만 직접 인용하고 다른 지지 방식에는 원리만 연결한다', () => {
    const direct: Record<string, LessonSource> = {};
    for (const [id, { sources }] of entries) {
      expect(sources[0].scope, id).toMatch(/^(exercise|principle)$/);
      expect(new Set(sources.map((s) => s.url)).size, id).toBe(sources.length);
      if (sources[0].scope === 'exercise') direct[id] = sources[0];
      expect(
        sources.slice(1).every((s) => s.scope !== 'exercise'),
        id,
      ).toBe(true);
    }
    expect(direct).toEqual(directSources);
    const references = Object.values(ref);
    expect(new Set(references.map((s) => s.url)).size).toBe(references.length);
    for (const reference of references) {
      const link = new URL(reference.url);
      expect(link.protocol).toBe('https:');
      expect(link.pathname).not.toBe('/');
      expect(link.search).not.toContain('utm_');
      expect(reference.label).toMatch(/[가-힣]/);
    }
  });

  it('뒤집기와 등 펴기, 푸시스루 바는 지지와 준비를 먼저 보여 준다', () => {
    for (const [id, l] of entries) {
      const exercise = ALL_INTERNALIZED_BY_ID.get(id)!;
      if (exercise.level === '2.0') expect(l.phases[0], id).toContain('강사');
      if (exercise.level === '2.0' && exercise.spinalPlanes.includes('extension')) {
        expect(l.phases[0], id).toMatch(/준비|연습|익혀/);
      }
      if (/pushthrough|guillotine|teaser-top-rollup/.test(id)) {
        expect(l.phases[0], id).toMatch(/강사.*안전장치/);
        expect(l.sources, id).toContain(ref.cadillacBar);
      }
      if (id.startsWith('world-reformer-') && exercise.bodyPosition === 'supine') {
        expect(l.phases[0], id).toMatch(/강사.*헤드레스트.*평평/);
        expect(l.sources, id).toContain(ref.reformerSetup);
      }
    }
    for (const id of [
      'world-chair-chair-prone-hamstring-curl',
      'world-reformer-reformer-reverse-elephant',
      'world-cadillac-cadillac-hanging-back-extension',
      'world-barrel-barrel-handstand-prep',
    ]) {
      expect(apparatusBases[id].segment, id).toContain('강사 시범');
      expect(apparatusBases[id].sources[0].scope, id).toBe('principle');
    }
    expect(apparatusBases['world-chair-chair-prone-hamstring-curl'].check).toContain(
      '끼우지 않아요',
    );
    expect(apparatusBases['world-cadillac-cadillac-hanging-back-extension'].check).toContain(
      '혼자 매달리지',
    );
    expect(apparatusBases['world-reformer-reformer-control-balance-off'].segment).toContain(
      '교차까지만',
    );
  });

  it('기구를 고정해 받치는 곳과 페달·캐리지를 움직이는 곳을 구분한다', () => {
    for (const id of ['plie-pulse', 'releve', 'arabesque', 'attitude']) {
      const lesson = apparatusBases['world-reformer-fusion-barre-footbar-' + id];
      expect(lesson.phases[0], id).toContain('고정');
      expect(lesson.phases[0], id).toContain('바닥');
      expect(lesson.phases.slice(1).join(' '), id).not.toContain('캐리지');
    }
    for (const id of [
      'world-chair-fusion-barre-chair-plie-heel-lift',
      'world-chair-fusion-athletic-chair-copenhagen',
      'world-chair-fusion-athletic-chair-bulgarian-squat',
    ]) {
      expect(JSON.stringify(apparatusBases[id]), id).not.toMatch(/페달|스프링/);
    }
    expect(apparatusBases['world-chair-fusion-barre-chair-arabesque-press'].phases[2]).toMatch(
      /페달이.*멈춘 뒤.*발을 떼/,
    );
    expect(apparatusBases['world-reformer-fusion-athletic-reformer-copenhagen'].check).toContain(
      '밀리면 시작하지 않아요',
    );
  });
});
