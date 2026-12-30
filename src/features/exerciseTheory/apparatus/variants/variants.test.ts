import { describe, expect, it } from 'vitest';
import {
  ALL_INTERNALIZED_BY_ID,
  SPECIALTY_PILATES_BY_ID,
} from '../../../../data/completePilatesSpecialtyRepertoire';
import type { VariationKind } from '../../../../data/worldPilatesRepertoire1000';
import type { PropType } from '../../../../types/pilates';
import { apparatusLessons } from '../index';
import { cadillacBar, reformerSetup } from '../sources';
import { apparatusBaseOnlyIds } from './baseOnly';
import { buildApparatusVariations } from './index';
import { variationSections } from './sections';
import { supplementalReferences, variationReferences } from './sources';
import { suffixes, type Variant } from './types';

const coverage = {
  reformer: { parents: 112, variations: 279 },
  chair: { parents: 56, variations: 149 },
  cadillac: { parents: 70, variations: 158 },
  barrel: { parents: 62, variations: 150 },
};

const kind: Record<Variant, VariationKind> = {
  miniball: 'prop-mini-ball',
  circle: 'prop-magic-circle',
  loopband: 'prop-loop-band',
  band: 'prop-theraband',
  toningball: 'prop-toning-ball',
  'light-spring': 'spring-light-control',
  'single-leg': 'single-leg',
  'one-arm': 'unilateral-arm',
  rotation: 'rotation-layer',
  pulse: 'tempo-pulse',
  hold: 'isometric-hold',
  prep: 'regression-supported',
};
const equipment: Partial<Record<Variant, [PropType, RegExp]>> = {
  miniball: ['mini-ball', /미니볼|공/],
  circle: ['magic-circle', /(?:^|[^프])링/],
  loopband: ['loop-band', /고리 밴드|루프밴드/],
  band: ['theraband', /밴드/],
  toningball: ['toning-ball', /토닝볼|공/],
};

const variations = buildApparatusVariations(apparatusLessons);
const notes = variationSections.flatMap((section) =>
  Object.entries(section).flatMap(([parent, group]) =>
    suffixes.flatMap((variant) => {
      const note = group[variant];
      return note ? [{ id: `${parent}--var-${variant}`, parent, variant, note }] : [];
    }),
  ),
);

describe('기구 변형 동작 안내', () => {
  it('실제 등록된 기구·자세가 같은 변형에만 하나씩 연결하고 별도 교육 과정과 매트를 건너뛴다', () => {
    const eligible = [...ALL_INTERNALIZED_BY_ID.values()].filter(
      (exercise) =>
        exercise.tier === 'variation' &&
        Object.hasOwn(coverage, exercise.apparatus) &&
        !SPECIALTY_PILATES_BY_ID.has(exercise.id) &&
        Object.hasOwn(apparatusLessons, exercise.parentArchetypeId),
    );
    const ids = eligible.map((exercise) => exercise.id).sort();
    expect(Object.keys(variations).sort()).toEqual(ids);
    expect(notes.map((entry) => entry.id).sort()).toEqual(ids);
    for (const [apparatus, { parents, variations: count }] of Object.entries(coverage)) {
      const items = eligible.filter((exercise) => exercise.apparatus === apparatus);
      expect(items, apparatus).toHaveLength(count);
      expect(new Set(items.map((exercise) => exercise.parentArchetypeId)).size, apparatus).toBe(
        parents,
      );
    }
    for (const { id, parent, variant } of notes) {
      const exercise = ALL_INTERNALIZED_BY_ID.get(id)!;
      const original = ALL_INTERNALIZED_BY_ID.get(parent)!;
      expect(exercise.parentArchetypeId, id).toBe(parent);
      expect(exercise.apparatus, id).toBe(original.apparatus);
      expect(exercise.bodyPosition, id).toBe(original.bodyPosition);
      expect(exercise.variationKind, id).toBe(kind[variant]);
      const prop = equipment[variant];
      if (prop) {
        expect(exercise.props, id).toContain(prop[0]);
        expect(variations[id].explanation, id).toMatch(prop[1]);
      }
    }
  });

  it('기본 안내가 없으면 추측해서 만들지 않고 등록된 범위 안에서만 돌려준다', () => {
    const { parent } = notes[0];
    expect(buildApparatusVariations({})).toEqual({});
    expect(buildApparatusVariations({ invented: apparatusLessons[parent] })).toEqual({});
    const partial = buildApparatusVariations({ [parent]: apparatusLessons[parent] });
    expect(Object.keys(partial).sort()).toEqual(
      notes
        .filter((entry) => entry.parent === parent)
        .map((entry) => entry.id)
        .sort(),
    );
  });

  it('실습에서 바뀐 구간을 짚고 힘이나 반복 횟수, 진단을 임의로 정하지 않는다', () => {
    const questions = new Set<string>();
    const reasons = new Set<string>();
    const instructions = new Set<string>();
    const cues = new Set<string>();
    for (const {
      id,
      parent,
      variant,
      note: [stage, question, reason, instruction],
    } of notes) {
      const lesson = variations[id];
      expect(question, id).toMatch(/^[^?]{1,42}\?$/);
      expect(lesson.explanation, id).toMatch(/^[^.?!]+\. [^.?!]+\.$/);
      expect(lesson.explanation.length, id).toBeLessThanOrEqual(116);
      expect(lesson.anchor, id).not.toBe(lesson.moving);
      expect(new Set(lesson.phases).size, id).toBe(3);
      const lines = [
        lesson.question,
        lesson.explanation,
        lesson.anchor,
        lesson.moving,
        lesson.check,
        lesson.cue,
        ...lesson.phases,
      ];
      for (const line of lines) {
        expect(line, id).toMatch(/[가-힣]/);
        expect(line, id).toBe(line.trim());
        expect(line, id).not.toMatch(
          /치료|교정|진단|완치|폭격|무조건|100%|스프링\s*[0-9]|[0-9]+\s*(?:kg|cm|초|회|세트)|[0-9][RYBG]/i,
        );
      }
      questions.add(question);
      reasons.add(reason);
      instructions.add(instruction);
      if (stage === 'base') continue;
      const changed = stage === 'setup' ? 0 : stage === 'finish' ? 2 : 1;
      expect(lesson.phases[changed], id).toContain(instruction);
      expect(lesson.phases[changed], id).not.toBe(apparatusLessons[parent].phases[changed]);
      expect(lesson.cue.length, id).toBeLessThanOrEqual(40);
      if (variant === 'hold') expect(instruction + lesson.cue, id).toMatch(/호흡|숨|쉬며/);
      if (variant === 'prep') expect(stage, id).toBe('prep');
      if (variant === 'light-spring') expect(lesson.explanation, id).toMatch(/스프링|당김|장력/);
      cues.add(lesson.cue);
    }
    expect(questions.size).toBe(notes.length);
    expect(reasons.size).toBe(notes.length);
    expect(instructions.size).toBe(notes.length);
    expect(cues.size).toBe(notes.length - apparatusBaseOnlyIds.size);
  });

  it('시범 제한 목록과 기본 안내가 일치하고 실제 실습에서 맞지 않는 변형을 시키지 않는다', () => {
    const ids = notes
      .filter((entry) => entry.note[0] === 'base')
      .map((entry) => entry.id)
      .sort();
    expect([...apparatusBaseOnlyIds].sort()).toEqual(ids);
    for (const { id, parent } of notes) {
      const lesson = variations[id];
      const basic = apparatusLessons[parent];
      expect(!!lesson.segment?.startsWith('기본 동작'), id).toBe(apparatusBaseOnlyIds.has(id));
      if (!apparatusBaseOnlyIds.has(id)) continue;
      expect(lesson.cue, id).toBe(basic.cue);
      expect(lesson.anchor, id).toBe(basic.anchor);
      expect(lesson.check, id).toBe(basic.check);
      expect(lesson.moving, id).toBe(basic.moving);
      for (const [index, phase] of lesson.phases.entries()) {
        expect(phase, id).toMatch(/^기본 동작 · /);
        expect(phase.endsWith(basic.phases[index]), id).toBe(true);
      }
    }
  });

  it('기본 시연과 변형에 참고한 원리·기구 출처를 구분하고 주소 중복을 없앤다', () => {
    for (const { id, variant, parent, note } of notes) {
      const key = note[4]?.reference;
      const { sources } = variations[id];
      const original = apparatusLessons[parent].sources;
      const urls = sources.map((source) => source.url);
      expect(new Set(urls).size, id).toBe(urls.length);
      expect(urls, id).toEqual([
        ...new Set([
          ...original.map((source) => source.url),
          variationReferences[variant].url,
          ...(key ? [supplementalReferences[key].url] : []),
        ]),
      ]);
      expect(
        urls.every((url) => url.startsWith('https://')),
        id,
      ).toBe(true);
      expect(
        sources.some((source) => source.scope === 'exercise'),
        id,
      ).toBe(false);
      if (original[0].scope === 'exercise')
        expect(sources[0].label, id).toMatch(/^기본 동작 참고 · /);
    }
  });

  it('고난도 신전은 강사와 앞 단계를 확인하고 페달의 저항과 지지를 구별한다', () => {
    for (const { id } of notes) {
      const exercise = ALL_INTERNALIZED_BY_ID.get(id)!;
      if (exercise.level !== '2.0' || !exercise.spinalPlanes.includes('extension')) continue;
      const [setup] = variations[id].phases;
      expect(setup, id).toMatch(/강사/);
      expect(setup, id).toMatch(/익히|익혀|익힌|연습|준비|먼저|바닥/);
    }
    const assistedStep = variations['ex-lower-03--var-light-spring'];
    expect(assistedStep.segment).toMatch(/^기본 동작/);
    expect(assistedStep.explanation).toContain('올라갈 때 뒷발을 받치는 힘');
    expect(assistedStep.sources).toContainEqual(supplementalReferences.goingUp);
    const split = variations['original-chair-alternating-pedal--var-pulse'];
    expect(split.check).toContain('함께 움직이는 체어에서는 이 동작을 하지 않아요');
    expect(split.sources).toContainEqual(supplementalReferences.chairPedal);
    expect(variations['original-chair-incline-support--var-single-leg'].phases[1]).toContain(
      '두 발을 바닥에',
    );
    expect(
      variations['world-chair-chair-mountain-climber-handsfree--var-hold'].phases[0],
    ).toContain('강사가 몸을 받쳐 줄 때만');
  });

  it('푸시스루 바의 안전장치, 행잉의 관찰 범위와 브리지 준비를 유지한다', () => {
    for (const { id, parent } of notes) {
      const lesson = variations[id];
      const basic = apparatusLessons[parent];
      if (basic.sources.includes(cadillacBar) || parent.includes('pushthrough')) {
        expect(lesson.sources, id).toContain(cadillacBar);
        expect(lesson.phases[0], id).toMatch(/강사.*안전장치/);
      }
      if (basic.sources.includes(reformerSetup) && /헤드레스트.*평평/.test(basic.phases[0])) {
        expect(lesson.phases[0], id).toMatch(/헤드레스트.*평평/);
      }
      if (basic.segment?.includes('강사 시범')) {
        expect(lesson.segment, id).toContain('강사 시범');
      }
      if (parent === 'crawled-cadillac-hanging-pullups') {
        expect(apparatusBaseOnlyIds.has(id), id).toBe(true);
        expect(lesson.segment, id).toContain('강사 시범');
        expect(lesson.check, id).toMatch(/매달리지|따라 하지|시도하지|따라 하[지기]|강사 시범/);
        for (const landmark of ['강사', '매트', '윗등', '발목', '고리', '두 팔', '몸 옆']) {
          expect(lesson.explanation, id).toContain(landmark);
        }
        expect(lesson.explanation, id).not.toMatch(/바를 잡|가슴을 들|풀업|어깨를 당/);
      }
      if (parent === 'world-cadillac-pushthrough-parakeet') {
        expect(lesson.phases[0], id).toContain('브리지를 익힌 뒤');
        expect(lesson.phases[1], id).toMatch(/강사.*바를 받/);
        expect(lesson.phases[2], id).toContain('바를 멈춘 뒤');
      }
    }
  });

  it('실제로 지지할 수 있는 고리 밴드와 미니볼 위치를 기본 시범과 구분한다', () => {
    const loops = notes.filter(
      ({ variant, id }) => variant === 'loopband' && !apparatusBaseOnlyIds.has(id),
    );
    expect(loops.map(({ id }) => id).sort()).toEqual([
      'world-barrel-spine-corrector-shoulder-bridge--var-loopband',
      'world-cadillac-pushthrough-standing-squat--var-loopband',
      'world-chair-chair-supine-bridge-pedal--var-loopband',
      'world-reformer-footwork-toes-parallel--var-loopband',
    ]);
    for (const { id } of loops) expect(variations[id].phases[0], id).toMatch(/무릎.*위.*고리 밴드/);
    for (const { id, variant } of notes) {
      if (variant === 'band') expect(apparatusBaseOnlyIds.has(id), id).toBe(true);
    }
    const side = variations['world-chair-chair-side-lying-pedal-press--var-miniball'];
    expect(side.segment).toMatch(/^기본 동작/);
    expect(side.explanation).toContain('발목 사이');
    expect(side.phases.join(' ')).not.toMatch(/미니볼|공을/);
    const flat = variations['world-reformer-reformer-stomach-massage-flat--var-miniball'];
    expect(flat.phases[0]).toMatch(/무릎 사이.*미니볼.*어깨받침/);
    const arc = variations['world-barrel-arc-barrel-thoracic-extension--var-miniball'];
    expect(arc.phases[0]).toMatch(/발.*바닥.*무릎 사이.*미니볼/);
    const teaser = variations['world-barrel-spine-corrector-teaser--var-miniball'];
    expect(teaser.phases[0]).toMatch(/미니볼.*두 무릎 사이/);
    expect(variations['world-barrel-barrel-teaser--var-miniball'].segment).toMatch(/^기본 동작/);
    const layout = variations['world-barrel-barrel-layout-extension--var-circle'];
    expect(layout.phases[0]).toMatch(/강사.*발목.*허벅지 사이.*링/);
    expect(layout.check).toContain('강사의 도움');
    expect(variations['world-barrel-barrel-layout-extension--var-pulse'].segment).toMatch(
      /^기본 동작/,
    );
  });

  it('스트랩을 내려놓고 링을 쓰는 동작, 한 손 지지, 거꾸로 드는 시범을 구분한다', () => {
    const hug = variations['expanded-reformer-rowing-hug--var-circle'];
    expect(hug.phases[0]).toMatch(/손잡이는 내려놓고/);
    expect(hug.phases[1]).toContain('링');
    expect(hug.phases.slice(1).join('')).not.toMatch(/손잡이|줄|스트랩/);
    const seated = variations['world-reformer-seated-hug-a-tree--var-circle'];
    expect(seated.phases[0]).toMatch(/손잡이를 내려놓고.*링/);
    expect(seated.phases[1]).toMatch(/양손.*링.*가슴 높이/);
    expect(seated.phases.slice(1).join('')).not.toMatch(/손잡이|줄|스트랩/);
    const oneHand = variations['world-reformer-seated-hug-a-tree--var-one-arm'];
    expect(oneHand.anchor).toContain('왼손');
    expect(oneHand.moving).toContain('오른팔');
    const shortSpine = variations['crawled-reformer-short-spine-massage--var-single-leg'];
    expect(shortSpine.segment).toContain('강사 시범');
    expect(shortSpine.phases[0]).toContain('헤드레스트를 평평하게');
    expect(shortSpine.check).toContain('혼자');
  });
});
