import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID as catalog } from '../../../data/completePilatesSpecialtyRepertoire';
import { otherBaseOnlyIds } from './baseOnly';
import { apparatusBases, otherApparatusLessons as all } from './index';
import { equipmentReferences as ref } from './sources';
import { changes } from './variations/changes';
import { holds } from './variations/holds';
import { pulses } from './variations/pulses';
import { props } from './variations/props';
import { preparations } from './variations/preparations';

const variants = Object.entries(all).filter(([id]) => id.includes('--var-'));
const catalogVariants = [...catalog.values()].filter(
  (x) =>
    x.id.includes('--var-') &&
    !!x.parentArchetypeId &&
    Object.hasOwn(apparatusBases, x.parentArchetypeId),
);

describe('기구 원형 73개의 등록 변형', () => {
  it('등록된 조합 180개에만 해설이 있고 중복되는 메모나 빠진 ID가 없다', () => {
    const ids = variants.map(([id]) => id);
    const notes = [...pulses, ...holds, ...changes, ...props];
    expect(variants).toHaveLength(180);
    expect(ids.sort()).toEqual(catalogVariants.map((x) => x.id).sort());
    expect(Object.keys(preparations)).toHaveLength(42);
    expect(notes).toHaveLength(138);
    expect(Object.keys(all)).toHaveLength(253);
    expect(notes.filter(([, , scope]) => scope !== 'base')).toHaveLength(71);
    for (const [device, count] of Object.entries({
      reformer: 98,
      cadillac: 34,
      chair: 41,
      barrel: 7,
    })) {
      expect(
        catalogVariants.filter((x) => x.apparatus === device),
        device,
      ).toHaveLength(count);
    }
    expect(all['world-reformer-reformer-overhead--var-prep']).toBeUndefined();
    expect(all['world-chair-chair-frog-facing-front--var-bosu']).toBeUndefined();
  });

  it('기본 동작으로만 안내한 ID를 별도로 읽어도 단계와 일치한다', () => {
    const baseOnly = variants
      .filter(([, l]) => l.segment?.startsWith('기본 동작'))
      .map(([id]) => id);
    expect(otherBaseOnlyIds.size).toBe(67);
    expect(baseOnly.sort()).toEqual([...otherBaseOnlyIds].sort());
    for (const [id, l] of variants) {
      const base = apparatusBases[id.split('--var-')[0]];
      if (otherBaseOnlyIds.has(id)) {
        expect(l.phases, id).toEqual(base.phases.map((p) => '기본 동작 · ' + p));
        expect(l.anchor, id).toBe(base.anchor);
        expect(l.moving, id).toBe(base.moving);
        expect(l.check, id).toBe(base.check);
      } else {
        expect(l.phases, id).not.toEqual(base.phases);
        expect(
          l.phases.some((p) => p.startsWith('기본 동작')),
          id,
        ).toBe(false);
      }
    }
  });

  it('다른 기구나 자세를 섞지 않고 소도구·스프링이 달라지는 예외를 구분한다', () => {
    const changedProps: string[] = [],
      changedSprings: string[] = [];
    for (const x of catalogVariants) {
      const base = catalog.get(x.parentArchetypeId!)!;
      for (const field of ['apparatus', 'bodyPosition', 'box', 'footbar', 'headrest'] as const)
        expect(x[field], x.id).toEqual(base[field]);
      if (x.props.join('|') !== base.props.join('|')) changedProps.push(x.id);
      if (x.springs !== base.springs) changedSprings.push(x.id);
    }
    expect(changedProps).toHaveLength(34);
    expect(changedProps.filter((id) => otherBaseOnlyIds.has(id))).toHaveLength(26);
    expect(changedSprings).toHaveLength(18);
    expect(changedSprings.filter((id) => otherBaseOnlyIds.has(id))).toHaveLength(8);
    for (const id of changedProps.filter((id) => !otherBaseOnlyIds.has(id))) {
      expect(all[id].phases[0], id).toMatch(/공|밴드/);
      expect(all[id].phases[1], id).toMatch(/공|밴드/);
    }
    for (const id of changedSprings.filter((id) => id.endsWith('--var-prep')))
      expect(all[id].phases[0], id).toContain('스프링');
    const teaser = 'world-chair-chair-reverse-pike';
    const light = teaser + '--var-light-spring';
    expect(catalog.get(teaser)?.springs).toBe(catalog.get(light)?.springs);
    expect(all[light].explanation).toContain('기본 티저와 같아');
    expect(otherBaseOnlyIds.has('world-reformer-fusion-barre-footbar-releve--var-single-leg')).toBe(
      true,
    );
  });

  it('준비 동작의 지지·진행·복귀와 안내에서 한 손 들기나 매달리기를 다시 요구하지 않는다', () => {
    for (const [id, l] of variants) {
      if (id.endsWith('--var-prep')) expect(l.segment, id).toBe('준비 동작');
      const e = catalog.get(id)!;
      if (e.level === '2.0') expect(l.phases[0], id).toContain('강사');
      if (e.apparatus === 'reformer' && e.bodyPosition === 'supine')
        expect(l.phases[0], id).toMatch(/헤드레스트.*평평/);
      if (/pushthrough|guillotine|teaser-top-rollup/.test(id)) {
        expect(l.phases[0], id).toMatch(/강사.*안전장치/);
        expect(l.sources, id).toContain(ref.cadillacBar);
      }
      if (l.concept === 'spring') {
        expect(l.explanation, id).toContain('스프링');
        expect(
          l.sources.some((s) => s.scope === 'equipment'),
          id,
        ).toBe(true);
      }
    }
    const hanging = all['world-cadillac-cadillac-hanging-back-extension--var-prep'];
    expect(hanging.anchor).toContain('바닥');
    expect(hanging.check).toContain('혼자 매달리지');
    expect(hanging.phases[1]).toContain('고리를 쓰지 않고');
    const pike = all['world-chair-chair-standing-pike-one-arm--var-prep'];
    expect(pike.anchor).toContain('양손');
    expect(pike.phases[1]).toContain('두 손');
    const scissors = all['world-reformer-reformer-overhead-scissors--var-prep'];
    expect(scissors.anchor).toContain('골반');
    expect(scissors.phases[1]).toContain('골반을 받침에 남기고');
    for (const id of [
      'world-reformer-reformer-overhead--var-pulse',
      'world-cadillac-cadillac-airplane--var-pulse',
      'world-cadillac-cadillac-hanging-back-extension--var-hold',
      'world-chair-chair-prone-hamstring-curl--var-hold',
      'world-reformer-reformer-reverse-elephant--var-single-leg',
      'world-barrel-barrel-handstand-prep--var-single-leg',
      'world-barrel-spine-corrector-roll-over--var-rotation',
    ])
      expect(otherBaseOnlyIds.has(id), id).toBe(true);
  });

  it('모든 질문·설명·짧은 말은 서로 다르고 원형의 시범을 변형으로 소개하지 않는다', () => {
    for (const key of ['question', 'explanation', 'cue'] as const) {
      expect(new Set(Object.values(all).map((l) => l[key])).size, key).toBe(
        Object.keys(all).length,
      );
    }
    const links = Object.values(ref).map((s) => s.url);
    expect(new Set(links).size).toBe(62);
    expect(new Set(Object.values(all).flatMap((l) => l.sources.map((s) => s.url)))).toEqual(
      new Set(links),
    );
    for (const [id, l] of variants) {
      expect(l.question, id).toMatch(/^[^.?!]+\?$/);
      expect(l.explanation, id).toMatch(/^(?:[^.?!]+\.){2}$/);
      expect(l.cue.length, id).toBeLessThanOrEqual(34);
      expect(new Set(l.phases).size, id).toBe(3);
      expect(l.sources[0].scope, id).toBe('principle');
      expect(
        l.sources.some((s) => s.scope === 'exercise'),
        id,
      ).toBe(false);
      expect(new Set(l.sources.map((s) => s.url)).size, id).toBe(l.sources.length);
      const first = apparatusBases[id.split('--var-')[0]].sources[0];
      if (first.scope === 'exercise') {
        expect(l.sources[0].label, id).toContain('기본 동작 참고');
        expect(l.sources[0].url, id).toBe(first.url);
      }
      for (const text of [
        l.question,
        l.explanation,
        l.anchor,
        l.moving,
        l.check,
        l.cue,
        ...l.phases,
      ]) {
        expect(text, id).toMatch(/[가-힣]/);
        expect(text, id).not.toMatch(
          /치료|진단|교정|완치|무조건|100%|\d+\s*(?:회|초|분|세트|kg|[RYBG])/i,
        );
      }
    }
  });
});
