import { describe, expect, it } from 'vitest';
import { SPECIALTY_PILATES_BY_ID as catalog } from '../../../data/completePilatesSpecialtyRepertoire';
import { specialtyGuide } from '../../specialtyGuide';
import { specialtyLessons as lessons } from './index';
import { sources as ref } from './sources';
import barre from '../../specialtyGuide/notes/barre-athletic-circuit';
import jumpboard from '../../specialtyGuide/notes/jumpboard-cardio';

const entries = Object.entries(lessons);
const expectedCourses: Readonly<Record<string, number>> = {
  'classical-34': 46,
  'spine-corrector-arc': 46,
  'split-pedal-chair': 44,
  'jumpboard-cardio': 47,
  'cadillac-tower-mastery': 46,
  'prenatal-postnatal': 47,
  'bone-safe-neutral': 47,
  'joint-gentle-care': 47,
  'senior-desk-daily-reset': 77,
  'sport-golf-runner': 47,
  'classical-reformer-order': 76,
  'small-classical-pedopull': 76,
  'high-electric-arm-chair': 74,
  'suspension-konnector-motr': 70,
  'slow-micro-carriage-burn': 72,
  'spiral-wave-fascia': 61,
  'stott-basi-precision': 82,
  'wunda-ladder-cadillac-vault': 83,
  'wall-home-prop-sculpt': 79,
  'barre-athletic-circuit': 82,
};
const illustrated = new Set([
  'specialty-mat-classical-one-leg-circle-control',
  'specialty-mat-classical-the-saw-spiral-reach',
  'specialty-chair-split-chair-reciprocal-seated-footwork',
  'specialty-chair-split-chair-prone-reciprocal-swimming',
  'specialty-chair-split-chair-supine-bridge-alternating-heel-press',
  'specialty-cadillac-cadillac-leg-spring-helicopter-scissors',
  'specialty-mat-home-prop-foamroller-vertical-spine-angel-toetap',
]);

describe('전문 과정 동작별 원리', () => {
  it('과정별 등록 동작과 일치하고 별도 해설 7개 아래의 변형도 빠지지 않는다', () => {
    const expected = [...catalog.values()].filter(
      ({ specialtyDomain, id }) =>
        specialtyDomain && expectedCourses[specialtyDomain] && !illustrated.has(id),
    );
    expect(Object.keys(lessons).sort()).toEqual(expected.map(({ id }) => id).sort());
    for (const [course, count] of Object.entries(expectedCourses)) {
      expect(
        entries.filter(([id]) => catalog.get(id)?.specialtyDomain === course),
        course,
      ).toHaveLength(count);
    }
    expect(entries).toHaveLength(1249);
  });
  it('그림용 부모 ID에 기대지 않고 원형마다 질문과 설명을 따로 둔다', () => {
    const roots = new Map(entries.map(([id, lesson]) => [id.split('--')[0], lesson]));
    expect(roots.size).toBe(325);
    for (const key of ['question', 'explanation', 'anchor', 'moving', 'check', 'cue'] as const) {
      const unique = new Map<string, string>();
      for (const [id, lesson] of roots) {
        const text = lesson[key];
        expect(unique.get(text), id + ' ' + text).toBeUndefined();
        unique.set(text, id);
      }
    }
    for (const [id, lesson] of roots) {
      expect(lesson.question, id).toMatch(/^[^.?!]+\?$/);
      expect(lesson.explanation, id).toMatch(/^(?:[^.?!]+\.){2,3}$/);
      expect(lesson.anchor, id).not.toBe(lesson.moving);
      expect(lesson.cue.length, id).toBeLessThanOrEqual(34);
      for (const line of [
        lesson.question,
        lesson.explanation,
        lesson.anchor,
        lesson.moving,
        lesson.check,
        lesson.cue,
      ]) {
        expect(line, id).toMatch(/[가-힣]/);
        expect(line, id).toBe(line.trim());
        expect(line, id).not.toMatch(
          /치료|진단|완치|교정|처방|무조건|100%|[!→]|\d+\s*(?:회|세트|kg|[RYBG])/i,
        );
      }
    }
  });
  it('세 단계 안에 준비, 소도구, 멈춤, 돌아오는 순서를 빠짐없이 담는다', () => {
    for (const [id, lesson] of entries) {
      const item = catalog.get(id)!;
      const origin = catalog.get(id.split('--')[0])!;
      const guide = specialtyGuide(item)!;
      expect(lesson.phases, id).toHaveLength(3);
      expect(new Set(lesson.phases).size, id).toBe(3);
      expect(lesson.phases.join(' ').endsWith(guide.steps.join(' ')), id).toBe(true);
      if (origin.level === '2.0')
        expect(lesson.phases[0], id).toMatch(/^준비운동을 마친 뒤 강사와/);
      if (item.variationKind !== 'archetype') {
        expect(lesson.segment, id).toBeTruthy();
        expect(
          lesson.sources.some((s) => s.scope === 'exercise'),
          id,
        ).toBe(false);
      }
    }
  });
  it('점프 중에는 멈춤과 짧은 반복을 붙이지 않고 준비용 미니볼을 따로 다룬다', () => {
    for (const [id, lesson] of entries) {
      const root = id.split('--')[0];
      const note = jumpboard[root] ?? barre[root];
      if (note?.[0] !== 'jump') continue;
      expect(lesson.phases[0], id).toContain('점프보드 고정');
      if (id.endsWith('--eccentric-hold'))
        expect(lesson.phases[2], id).toContain('공중에서는 멈추지 않아요');
      if (id.endsWith('--micro-pulse'))
        expect(lesson.phases[2], id).toContain('뛰거나 착지하는 동안에는 잘게 움직이지 않아요');
      if (id.endsWith('--miniball-align')) expect(lesson.phases[0], id).toContain('공을 내려놔요');
    }
  });
  it('동작과 지지가 맞는 원형만 시범으로, 변형은 일반 원리와 기구 자료로 구분한다', () => {
    const direct: Record<string, string> = {};
    for (const [id, lesson] of entries) {
      expect(lesson.sources[0].scope, id).not.toBe('equipment');
      expect(new Set(lesson.sources.map((s) => s.url)).size, id).toBe(lesson.sources.length);
      for (const source of lesson.sources) {
        expect(new URL(source.url).protocol, id).toBe('https:');
        expect(source.url, id).not.toMatch(/\s|;|rewritten|[?&]utm_/);
        expect(source.label, id).toContain(' · ');
        if (source.scope === 'exercise') direct[id] = source.url;
      }
    }
    expect(direct).toEqual({
      'specialty-mat-classical-spine-stretch-forward-wall': ref.spineForward.url,
      'specialty-mat-classical-neck-pull-hinge-articulation': ref.neckPull.url,
      'specialty-mat-classical-pilates-pushup-walkout-flow': ref.pushUp.url,
      'specialty-reformer-jumpboard-parallel-soft-landing-control': ref.parallelBoard.url,
      'specialty-reformer-jumpboard-wide-second-plie-rebound': ref.wideBoard.url,
      'specialty-reformer-classical-reformer-side-splits-adductor-skate': ref.rSide.url,
      'specialty-chair-wunda-chair-kneeling-mermaid-over-seat': ref.chairMermaid.url,
    });
  });
  it('산전·산후와 시니어, 골밀도·관절 배려 해설에 별도의 강도와 횟수, 적응증을 제시하지 않는다', () => {
    const courses = new Set([
      'prenatal-postnatal',
      'bone-safe-neutral',
      'senior-desk-daily-reset',
      'joint-gentle-care',
    ]);
    for (const [id, lesson] of entries) {
      const item = catalog.get(id)!;
      if (!courses.has(item.specialtyDomain ?? '')) continue;
      const authored = [
        lesson.question,
        lesson.explanation,
        lesson.check,
        lesson.anchor,
        lesson.moving,
        lesson.cue,
      ].join(' ');
      expect(authored, id).not.toMatch(
        /[\d%°]|질환|예방|회복|개선|감소|진통|임신부에게|분만|반드시/,
      );
      expect(
        lesson.sources.some((s) => s.scope === 'exercise'),
        id,
      ).toBe(false);
    }
    expect(lessons['specialty-mat-prenatal-quadruped-cat-pelvic-hug'].moving).toContain(
      '매트를 스치며',
    );
    expect(
      lessons['specialty-mat-postnatal-foam-roller-wall-angel-standing'].explanation,
    ).toContain('밴드');
    expect(
      lessons['specialty-mat-postnatal-foam-roller-wall-angel-standing'].explanation,
    ).not.toContain('롤러');
    const neutral = lessons['specialty-mat-bonesafe-supine-neutral-hinge-bridge'];
    expect(neutral.phases[1]).toContain('골반과 가슴을 함께');
    expect(neutral.phases[2]).toContain('허리를 말지 않아요');
    const chair = lessons['specialty-chair-senior-chair-supported-sit-to-stand-transfer'];
    expect(chair.phases.join(' ')).not.toContain('페달');
    expect(chair.anchor).toContain('손잡이');
  });
  it('이름에 들어간 기구와 실제 지지면을 구분하고, 전용 고정점이 필요한 동작은 준비 단계에 표시한다', () => {
    const all = entries.filter(
      ([id]) => catalog.get(id)?.specialtyDomain === 'suspension-konnector-motr',
    );
    expect(all).toHaveLength(70);
    for (const [id, lesson] of all) {
      if (id.startsWith('specialty-cadillac-bodhi-suspension-')) {
        expect(lesson.phases[0], id).toContain('전용 벽·천장 고정점');
        expect(lesson.phases[0], id).toContain('캐딜락에 임의로 걸지 않아요');
        expect(lesson.sources, id).toContain(ref.bodhiMount);
        continue;
      }
      expect(lesson.phases[0], id).not.toContain('전용 벽·천장 고정점');
      if (id.startsWith('specialty-mat-motr-')) {
        expect(lesson.phases.join(' '), id).toContain('밴드');
        expect(lesson.segment, id).toMatch(/폼롤러|밴드/);
      }
      if (id.startsWith('specialty-reformer-corealign-')) {
        expect(lesson.segment, id).toContain('리포머');
        expect(
          lesson.sources.some((s) => s.scope === 'exercise'),
          id,
        ).toBe(false);
      }
    }
  });
  it('뒤집기나 체중이 실리는 동작에서 기존의 강사 확인과 선행 동작을 보존한다', () => {
    const pull = 'specialty-chair-wunda-chair-twist-pull-up-oblique-pike';
    for (const [id, lesson] of entries.filter(([id]) => id.split('--')[0] === pull)) {
      expect(lesson.phases[0], id).toContain('기본 풀업 다섯 번을 반동 없이');
    }
    for (const root of [
      'specialty-reformer-classical-reformer-overhead-jackknife-lift',
      'specialty-reformer-classical-reformer-long-spine-massage-straps',
    ]) {
      for (const [id, lesson] of entries.filter(([id]) => id.split('--')[0] === root)) {
        expect(lesson.phases[0], id).toContain('평평');
        expect(lesson.phases.join(' '), id).toContain('목에');
      }
    }
  });
  it('복합 동작의 이름이 실제 안내보다 넓어도 검토한 구간만 다룬다', () => {
    const arms = lessons['specialty-chair-classical-wunda-table-top-and-pull-up-one-arm'];
    expect(arms.segment).toContain('양손 지지');
    expect(arms.phases.join(' ')).toContain('두 손으로');
    expect(arms.phases.join(' ')).not.toMatch(/한 손|한 팔/);
    const tower = lessons['specialty-cadillac-classical-cadillac-pushthrough-monkey-and-tower'];
    expect(tower.phases[0]).toMatch(/안전 스트랩.*두 번/);
    expect(tower.segment).toContain('타워 준비');
    expect(tower.phases.join(' ')).not.toMatch(/한 다리|한 발/);
    expect(
      lessons['specialty-chair-classical-wunda-tendon-stretch-and-floor-teaser'].segment,
    ).toContain('바닥에서 시작하는 티저');
    expect(
      lessons['specialty-reformer-classical-reformer-running-and-pelvic-lift-closing'].phases[1],
    ).toContain('헤드레스트를 평평하게');
    expect(lessons['specialty-chair-athletic-chair-sidestep-pedal-pump-circuit'].check).toContain(
      '핸들이 없으면 발을 페달에 둔',
    );
    expect(
      lessons['specialty-reformer-athletic-reformer-jumpboard-single-leg-turnout-land'].moving,
    ).toContain('두 발');
  });
  it('등록된 전문 원형과 파생 동작을 합쳐 한 번씩만 연결한다', () => {
    const all = [...catalog.values()];
    expect(all).toHaveLength(1256);
    expect(all.filter((x) => x.variationKind === 'archetype')).toHaveLength(325);
    expect(entries.filter(([id]) => id.includes('--'))).toHaveLength(931);
    expect(
      new Set(entries.flatMap(([, lesson]) => lesson.sources.map((source) => source.url))).size,
    ).toBe(124);
    for (const { id } of all) {
      expect(Number(Boolean(lessons[id])) + Number(illustrated.has(id)), id).toBe(1);
    }
  });
});
