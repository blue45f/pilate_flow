import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../../../data/completePilatesSpecialtyRepertoire';
import { extraMatLessons } from './index';
import { matSources } from './sources';

const entries = Object.entries(extraMatLessons);
const sourceList = Object.values(matSources);

describe('매트 소도구와 퓨전 동작의 원리', () => {
  it('등록된 46개 원형에 각기 다른 질문과 관찰 지점을 연결한다', () => {
    expect(entries).toHaveLength(46);
    for (const key of ['question', 'cue', 'explanation', 'check'] as const) {
      expect(new Set(entries.map(([, lesson]) => lesson[key])).size, key).toBe(entries.length);
    }
    for (const [id, lesson] of entries) {
      expect(id).toMatch(/^world-mat-(?!.*--var-)/);
      expect(ALL_INTERNALIZED_BY_ID.get(id), id).toMatchObject({
        id,
        tier: 'atomic',
        apparatus: 'mat',
        variationKind: 'archetype',
      });
      expect(lesson.question, id).toMatch(/^[^.!?]+\?$/);
      expect(lesson.explanation, id).toMatch(/^(?:[^.!?]+\.){2,3}$/);
      expect(lesson.anchor, id).not.toBe(lesson.moving);
      expect(lesson.cue.length, id).toBeLessThanOrEqual(34);
      expect(lesson.phases, id).toHaveLength(3);
      expect(new Set(lesson.phases).size, id).toBe(3);
      for (const line of [
        lesson.question,
        lesson.anchor,
        lesson.moving,
        lesson.check,
        lesson.explanation,
        lesson.cue,
        ...lesson.phases,
      ]) {
        expect(line, id).toMatch(/[가-힣]/);
        expect(line, id).not.toMatch(
          /치료|교정|진단|처방|예방|재활|완치|무조건|100%|[→!]|\d+\s*(?:회|초|분|세트)/,
        );
      }
    }
  });

  it('시범, 일반 원리, 도구 설명을 구별하고 검토한 중복 없는 출처만 사용한다', () => {
    expect(sourceList).toHaveLength(34);
    expect(new Set(sourceList.map((source) => source.url)).size).toBe(sourceList.length);
    const used = new Set(entries.flatMap(([, lesson]) => lesson.sources));
    expect(used.size).toBe(sourceList.length);
    for (const source of sourceList) {
      expect(used.has(source), source.url).toBe(true);
      expect(new URL(source.url).protocol).toBe('https:');
      expect(source.label).toMatch(/[가-힣]/);
      expect(source.scope).toMatch(/^(exercise|principle|equipment)$/);
    }
    for (const [id, lesson] of entries) {
      expect(lesson.sources.length, id).toBeGreaterThan(0);
      expect(new Set(lesson.sources).size, id).toBe(lesson.sources.length);
    }
    expect(extraMatLessons['world-mat-crab'].sources[0].scope).toBe('principle');
    expect(extraMatLessons['world-mat-fitnessball-bridge-curl'].sources[0]).toBe(matSources.curl);
    expect(
      extraMatLessons['world-mat-fusion-athletic-sliders-hamstring-curl'].sources,
    ).not.toContain(matSources.curl);
  });

  it('구르기와 등 펴기의 준비, 지지와 범위를 먼저 확인한다', () => {
    for (const suffix of [
      'roll-over',
      'crab',
      'miniball-prone-swan-press',
      'roller-prone-swan',
      'bosu-prone-extension',
      'fitnessball-prone-swan',
    ]) {
      expect(extraMatLessons['world-mat-' + suffix].phases[0], suffix).toContain('강사');
    }
    for (const suffix of ['roll-over', 'crab']) {
      const lesson = extraMatLessons['world-mat-' + suffix];
      expect(lesson.check, suffix).toContain('목');
      expect(lesson.phases[1], suffix).toContain('어깨뼈');
    }
    expect(extraMatLessons['world-mat-fusion-athletic-copenhagen-mat'].segment).toContain('준비');
    expect(extraMatLessons['world-mat-circle-inner-thigh-press'].explanation).toContain('바깥');
    expect(extraMatLessons['world-mat-circle-outer-thigh-abduction'].explanation).toContain(
      '안으로',
    );
  });
});
