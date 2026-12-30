import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../../../data/completePilatesSpecialtyRepertoire';
import type { MovementLesson } from '../types';
import { buildMatVariations, extraMatLessons } from './index';
import { matSources } from './sources';
import { adaptations } from './variations/adaptations';
import { preparations } from './variations/preparations';

const catalog = [...ALL_INTERNALIZED_BY_ID.values()].filter(
  ({ id, apparatus }) =>
    apparatus === 'mat' && id.includes('--var-') && !id.startsWith('specialty-'),
);
const parents = new Set(catalog.map(({ parentArchetypeId }) => parentArchetypeId));
const sample: MovementLesson = {
  concept: 'support',
  question: '어디에 닿나요?',
  explanation: '기본 동작을 봐요. 지지하는 곳을 느껴요.',
  anchor: '손과 발',
  moving: '골반',
  phases: ['기본 준비', '기본 움직임', '기본 마무리'],
  check: '몸을 받치는 곳부터 확인해요.',
  cue: '손과 발이 닿는 곳을 봐요.',
  sources: [matSources.roll, matSources.breathing],
};
// Supply a neutral parent for lessons composed in the parent module. The circular
// import otherwise obscures whether an unreviewed variation could be synthesized.
const bases: Record<string, MovementLesson> = {
  ...Object.fromEntries([...parents].map((id) => [id, sample])),
  ...extraMatLessons,
};
const variants = buildMatVariations(bases);
const entries = Object.entries(variants);

describe('매트 변형별 수업 설명', () => {
  it('132개 원형에서 검토한 312개만 만들고 누락된 부모, 임의 접미어, 전문 동작은 건너뛴다', () => {
    expect(parents.size).toBe(132);
    expect(catalog).toHaveLength(312);
    expect(Object.keys(variants).sort()).toEqual(catalog.map((x) => x.id).sort());
    expect(Object.keys(buildMatVariations(extraMatLessons))).toHaveLength(97);
    expect(buildMatVariations({})).toEqual({});
    expect(
      buildMatVariations({
        'my-mat-bridge': sample,
        'specialty-mat-bridge': sample,
        'original-mat-bridge--var-other': sample,
      }),
    ).toEqual({});
    expect(Object.keys(buildMatVariations({ 'original-mat-bridge': sample })).sort()).toEqual([
      'original-mat-bridge--var-circle',
      'original-mat-bridge--var-hold',
      'original-mat-bridge--var-pulse',
    ]);
    for (const { id, parentArchetypeId } of catalog) {
      expect(id.split('--var-')[0], id).toBe(parentArchetypeId);
      expect(ALL_INTERNALIZED_BY_ID.get(parentArchetypeId ?? '')?.apparatus, id).toBe('mat');
    }
  });

  it('한 변형마다 별도 질문과 두 문장으로 설명하고, 세 단계에는 수정된 동작 또는 안내 범위를 명시한다', () => {
    for (const key of ['question', 'explanation'] as const)
      expect(new Set(entries.map(([, lesson]) => lesson[key])).size, key).toBe(312);
    let limit = 0;
    for (const [id, lesson] of entries) {
      expect(lesson.question, id).toMatch(/^[^.!?]+\?$/);
      expect(lesson.explanation, id).toMatch(/^(?:[^.!?]+\.){2}$/);
      expect(lesson.question.length, id).toBeLessThanOrEqual(36);
      expect(lesson.explanation.length, id).toBeLessThanOrEqual(115);
      expect(lesson.cue.length, id).toBeLessThanOrEqual(34);
      expect(new Set(lesson.phases).size, id).toBe(3);
      if (lesson.segment?.startsWith('기본 동작')) {
        limit++;
        for (const phase of lesson.phases) expect(phase, id).toMatch(/^기본 동작 · /);
      } else {
        expect(
          lesson.phases.some((phase) => lesson.explanation.includes(phase)),
          id,
        ).toBe(true);
      }
      for (const text of [
        lesson.question,
        lesson.explanation,
        lesson.anchor,
        lesson.moving,
        lesson.cue,
        lesson.check,
        ...lesson.phases,
      ]) {
        expect(text, id).toMatch(/[가-힣]/);
        expect(text, id).not.toMatch(
          /치료|진단|처방|완치|무조건|100%|숨을 참으|세게 누르세요|undefined/,
        );
      }
    }
    expect(limit).toBe(88);
  });

  it('기본 시범을 변형의 직접 출처로 올리지 않고 원래 자료와 부모 동작을 보존한다', () => {
    const before = structuredClone(bases);
    const built = buildMatVariations(bases);
    expect(bases).toEqual(before);
    for (const [id, lesson] of Object.entries(built)) {
      const [parent] = id.split('--var-');
      const urls = lesson.sources.map((x) => x.url);
      expect(new Set(urls).size, id).toBe(urls.length);
      expect(urls, id).toContain(bases[parent].sources[0].url);
      for (const { url, scope } of lesson.sources) {
        expect(new URL(url).protocol, id).toBe('https:');
        if (scope === 'exercise') {
          expect(id).toBe('original-mat-side-leg-lift--var-miniball');
          expect(url).toContain('/class-view/4747/');
        }
      }
    }
    expect(built['original-mat-bridge--var-hold'].sources[0].label).toContain('기본 동작 참고');
    expect(built['original-mat-bridge--var-hold'].sources).toHaveLength(2);
    expect(sample.sources[0].scope).toBe('exercise');
    const lift = built['original-mat-side-leg-lift--var-miniball'];
    expect(lift.sources[0].scope).toBe('exercise');
    expect(lift.phases[1]).toContain('두 다리를 함께');
    expect(lift.moving).toContain('두 다리');
  });

  it('준비 단계에서 지지와 복귀를 바꾸고 기본 동작의 뒤집기나 한 발 버티기를 다시 지시하지 않는다', () => {
    expect(Object.keys(preparations)).toHaveLength(14);
    for (const [parent, changes] of Object.entries(preparations)) {
      const lesson = variants[parent + '--var-prep'];
      expect(lesson.segment, parent).toBe('준비 동작');
      expect(lesson.phases[0], parent).toBe(changes.setup);
      expect(lesson.phases[2], parent).toBe(changes.finish);
    }
    expect(variants['world-mat-roll-over--var-prep'].phases.join(' ')).not.toMatch(
      /넘어|뒤집|머리 위/,
    );
    expect(variants['world-mat-crab--var-prep'].phases.join(' ')).not.toMatch(/구르|굴러/);
    expect(variants['expanded-mat-leg-pull-back--var-prep'].phases.join(' ')).not.toMatch(
      /한 발|한쪽 다리/,
    );
    for (const [id, changes] of Object.entries(adaptations)) {
      const { setup, move, finish, ...other } = changes;
      expect(variants[id], id).toMatchObject(other);
      if (setup) expect(variants[id].phases[0], id).toBe(setup);
      if (move) expect(variants[id].phases[1], id).toBe(move);
      if (finish) expect(variants[id].phases[2], id).toBe(finish);
    }
  });

  it('도구 위치와 구르기·목 지지의 한계를 구분하고 박자 기록이 다르면 횟수를 덧붙이지 않는다', () => {
    const explanation = (id: string) => variants[id].explanation;
    expect(explanation('original-mat-seated-arm-reach--var-circle')).toContain('손바닥');
    expect(explanation('original-mat-bridge--var-circle')).toContain('허벅지 안쪽');
    expect(explanation('world-mat-shoulder-bridge-classic--var-roller')).toContain('아치');
    expect(explanation('original-mat-pelvic-clock--var-roller')).toContain('세로');
    expect(explanation('original-mat-quadruped-reach--var-roller')).toContain('정강이');
    expect(explanation('world-mat-roll-over--var-rotation')).toContain('목');
    for (const id of [
      'crawled-mat-jack-knife--var-hold',
      'crawled-mat-scissors-high--var-pulse',
      'world-mat-roller-bridge-rollout--var-single-leg',
      'world-mat-fitnessball-bridge-curl--var-single-leg',
    ]) {
      expect(variants[id].segment, id).toMatch(/^기본 동작/);
    }
    for (const id of [
      'crawled-mat-single-leg-kick--var-pulse',
      'world-mat-spine-twist-classic--var-pulse',
      'world-mat-fusion-barre-mat-pretzel-glute--var-pulse',
      'world-mat-bear-hover--var-hold',
      'world-mat-bosu-side-plank--var-hold',
      'world-mat-fusion-barre-mat-passe-releve--var-hold',
    ]) {
      expect(explanation(id), id).not.toMatch(/\d+\s*(?:회|초)|세 번|다섯 번/);
    }
  });
});
