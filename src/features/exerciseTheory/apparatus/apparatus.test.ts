import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../../../data/completePilatesSpecialtyRepertoire';
import type { LessonSource } from '../types';
import { barrelLessons } from './barrel';
import { cadillacLessons } from './cadillac';
import { chairLessons } from './chair';
import { reformerLessons } from './reformer';
import barrelReview from './review/barrel.md?raw';
import cadillacReview from './review/cadillac.md?raw';
import chairReview from './review/chair.md?raw';
import reformerReview from './review/reformer.md?raw';
import { apparatusLessons } from './index';
import { cadillacBar, jumpAlignment, reformerSetup } from './sources';

const catalogGroups = {
  reformer: reformerLessons,
  chair: chairLessons,
  cadillac: cadillacLessons,
  barrel: barrelLessons,
};
const entries = Object.entries(apparatusLessons);
const reviews: Record<keyof typeof catalogGroups, string> = {
  barrel: barrelReview,
  chair: chairReview,
  cadillac: cadillacReview,
  reformer: reformerReview,
};
const bodyLabels = {
  supine: '바로 누움',
  seated: '앉음',
  standing: '서기',
  'side-lying': '옆으로 누움',
  prone: '엎드림',
  quadruped: '네발 지지',
  kneeling: '무릎 지지',
};

function reviewRows(markdown: string) {
  return markdown
    .split('\n')
    .filter((line) => line.startsWith('| `'))
    .map((line) => {
      const [, token, , position, reference, segment, notes] = line
        .split('|')
        .map((cell) => cell.trim());
      return { id: token.slice(1, -1), position, reference, segment, notes };
    });
}

describe('기구별 동작 원리', () => {
  it('등록한 315개 동작은 실제 기구와 ID가 일치하고 중복되지 않는다', () => {
    const ids = Object.values(catalogGroups).flatMap((group) => Object.keys(group));
    expect(ids).toHaveLength(315);
    expect(entries).toHaveLength(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [apparatus, lessons] of Object.entries(catalogGroups)) {
      for (const id of Object.keys(lessons)) {
        expect(ALL_INTERNALIZED_BY_ID.get(id)?.apparatus, id).toBe(apparatus);
      }
    }
    expect(apparatusLessons['original-mat-bridge']).toBeUndefined();
  });

  it('검토표의 자세와 출처 범위, 부분 시범을 실제 안내와 대조한다', () => {
    for (const [apparatus, markdown] of Object.entries(reviews)) {
      const rows = reviewRows(markdown);
      const ids = Object.keys(catalogGroups[apparatus as keyof typeof catalogGroups]);
      expect(rows.map((row) => row.id).sort(), apparatus).toEqual(ids.sort());
      for (const { id, position, reference, segment, notes } of rows) {
        const exercise = ALL_INTERNALIZED_BY_ID.get(id)!;
        expect(bodyLabels[exercise.bodyPosition as keyof typeof bodyLabels], id).toBe(position);
        const lesson = apparatusLessons[id];
        const source = lesson.sources[0];
        const type = source.scope === 'exercise' ? '시연' : '원리';
        expect(reference, id).toBe(`[${type}](${source.url})`);
        expect(segment, id).toBe(lesson.segment ?? '—');
        if (type === '원리') {
          expect(notes, id).toMatch(/[가-힣]/);
          expect(
            lesson.sources.every((item) => item.scope !== 'exercise'),
            id,
          ).toBe(true);
        }
      }
    }
  });

  it('동작마다 독립된 질문과 짧은 지도 문구, 서로 다른 준비·진행·복귀 단계를 둔다', () => {
    for (const field of ['question', 'cue', 'explanation'] as const) {
      expect(new Set(entries.map(([, lesson]) => lesson[field])).size, field).toBe(entries.length);
    }
    for (const [id, lesson] of entries) {
      expect(lesson.question, id).toMatch(/^[^?]+\?$/);
      expect(lesson.explanation, id).toMatch(/^(?:[^.?!]+[.?!]){2,3}$/);
      expect(lesson.anchor, id).not.toBe(lesson.moving);
      expect(lesson.phases, id).toHaveLength(3);
      expect(new Set(lesson.phases).size, id).toBe(3);
      const text = [
        ...(lesson.segment ? [lesson.segment] : []),
        lesson.question,
        lesson.explanation,
        lesson.anchor,
        lesson.moving,
        ...lesson.phases,
        lesson.check,
        lesson.cue,
      ];
      for (const line of text) {
        expect(line, id).toMatch(/[가-힣]/);
        expect(line, id).toBe(line.trim());
        expect(line, id).not.toMatch(
          /치료|교정|진단|완치|무조건|100%|스프링\s*[0-9]|[0-9]+\s*(?:kg|회|세트)|[0-9][RYBG]/i,
        );
      }
    }
  });

  it('직접 시연과 일반 원리, 기구 설명의 범위를 구분하고 같은 자료는 한 번만 정의한다', () => {
    expect(
      entries.filter(([, item]) => item.sources[0].scope === 'exercise').length,
    ).toBeGreaterThanOrEqual(176);
    const known = new Map<string, LessonSource>();
    for (const [id, lesson] of entries) {
      expect(['exercise', 'principle'], id).toContain(lesson.sources[0].scope);
      const urls = new Set<string>();
      for (const source of lesson.sources) {
        const { protocol, pathname } = new URL(source.url);
        expect(protocol, id).toBe('https:');
        expect(pathname, id).not.toBe('/');
        expect(source.label, id).toMatch(/[가-힣]/);
        if (known.has(source.url)) expect(source, id).toBe(known.get(source.url));
        known.set(source.url, source);
        urls.add(source.url);
      }
      expect(urls.size, id).toBe(lesson.sources.length);
      if (lesson.concept === 'spring') {
        expect(
          lesson.sources.some((source) => source.scope === 'equipment'),
          id,
        ).toBe(true);
        expect(lesson.explanation, id).toMatch(/스프링/);
      }
    }
  });

  it('동작 이전에 고난도 등 펴기 준비와 푸시스루 바의 안전장치를 확인한다', () => {
    for (const [id, lesson] of entries) {
      const exercise = ALL_INTERNALIZED_BY_ID.get(id)!;
      if (exercise.level === '2.0' && exercise.spinalPlanes.includes('extension')) {
        expect(lesson.phases[0], id).toMatch(/강사/);
        expect(lesson.phases[0], id).toMatch(/준비|연습|익히|익힌/);
      }
      if (lesson.sources[0].label.includes('푸시스루') || lesson.sources.includes(cadillacBar)) {
        expect(lesson.phases[0], id).toMatch(/강사.*안전장치/);
      }
    }
  });

  it('페달을 쓰지 않는 준비 자세와 분리 페달에 필요한 지지점을 구분한다', () => {
    for (const [id, lesson] of Object.entries(chairLessons)) {
      if (id.startsWith('original-chair-') && !id.includes('pedal') && !id.includes('footwork')) {
        expect(lesson.phases.join(' '), id).not.toMatch(/페달을 눌|페달 위에 서/);
      }
      if (id.includes('split-chair')) {
        expect(lesson.phases[0], id).toMatch(/분리|따로/);
        expect(
          lesson.sources.some((item) => item.scope === 'equipment'),
          id,
        ).toBe(true);
      }
    }
    const side = chairLessons['expanded-chair-side-pull-up'];
    expect(side.anchor).toContain('한 손');
    expect(side.anchor).toContain('양발');
    expect(side.sources[0].scope).toBe('principle');
    expect(chairLessons['expanded-chair-kneeling-push-down'].phases[0]).toContain('좌면에 무릎');
  });

  it('캐딜락 바를 잡는 시범은 안전장치를 확인하고 행잉은 강사 관찰로 제한한다', () => {
    const barLessons = Object.entries(cadillacLessons).filter(([, lesson]) =>
      lesson.sources.some((source) => source === cadillacBar),
    );
    expect(barLessons.length).toBeGreaterThanOrEqual(15);
    const withBar = new Set(barLessons.map(([id]) => id));
    for (const id of Object.keys(cadillacLessons)) {
      if (id.includes('pushthrough')) expect(withBar.has(id), id).toBe(true);
    }
    const hanging = cadillacLessons['crawled-cadillac-hanging-pullups'];
    expect(hanging.segment).toMatch(/강사 시범/);
    expect(hanging.check).toContain('혼자 매달리지');
    expect(hanging.sources[0].scope).toBe('principle');
    const rollBack = cadillacLessons['crawled-cadillac-rolling-stomach-massage'];
    expect(rollBack.segment).toMatch(/앉아서.*롤백/);
  });

  it('브리지와 숏 스파인, 세미서클은 평평한 머리 받침과 기구 확인을 먼저 안내한다', () => {
    for (const id of [
      'original-reformer-supported-bridge',
      'ex-bridging-01',
      'ex-kr-reformer-01',
      'ex-global-reformer-01',
      'crawled-reformer-short-spine-massage',
      'crawled-reformer-semicircle',
    ] as const) {
      const lesson = apparatusLessons[id];
      expect(lesson.phases[0], id).toMatch(/헤드레스트.*평평/);
      expect(lesson.sources, id).toContain(reformerSetup);
    }
    const supported = reformerLessons['original-reformer-supported-bridge'];
    const moving = reformerLessons['ex-bridging-01'];
    expect(supported.phases[1]).toContain('캐리지를 움직이지 않고');
    expect(moving.phases[2]).toMatch(/캐리지.*당겨.*등부터/);
    expect(reformerLessons['ex-kr-reformer-01'].phases[1]).toMatch(/멈추면.*골반/);
    expect(reformerLessons['crawled-reformer-semicircle'].anchor).toMatch(/어깨받침.*풋바/);
  });

  it('점프보드 다섯 동작에 준비와 착지를 표시하고 한 발과 양발, 옆으로 누운 지지를 구분한다', () => {
    const jumps = entries.filter(([id]) => id.startsWith('world-reformer-jumpboard-'));
    expect(jumps).toHaveLength(5);
    for (const [id, lesson] of jumps) {
      expect(lesson.sources[0].scope, id).toBe('exercise');
      expect(lesson.sources, id).toContain(jumpAlignment);
      expect(lesson.phases[0], id).toMatch(/강사.*점프보드 고정.*(준비|연습)/);
      expect(lesson.phases[2], id).toMatch(/딛고.*무릎/);
    }
    expect(reformerLessons['world-reformer-jumpboard-single-leg-hop'].moving).toContain('한쪽');
    expect(reformerLessons['world-reformer-jumpboard-side-lying-jump'].moving).toContain('위쪽');
    expect(reformerLessons['world-reformer-jumpboard-wide-frog'].phases[1]).toContain('모아요');
  });

  it('등록된 변형에 따라 지지점과 좌우 동작을 구분하고 손을 뗄 때는 강사 시범을 안내한다', () => {
    expect(reformerLessons['ex-kr-reformer-04'].phases[1]).toMatch(/오른손.*왼쪽 다리/);
    expect(reformerLessons['ex-lower-04'].phases[0]).toContain('위쪽 발에 고리');
    expect(reformerLessons['crawled-reformer-front-splits'].anchor).toMatch(/풋바.*앞발/);
    expect(reformerLessons['crawled-reformer-russian-splits'].anchor).toMatch(/풋바.*뒷발/);
    for (const id of [
      'crawled-reformer-russian-splits',
      'world-reformer-longbox-swan-dive',
    ] as const) {
      expect(reformerLessons[id].segment, id).toMatch(/강사/);
      expect(reformerLessons[id].check, id).toContain('혼자');
    }
  });

  it('스프링의 변형과 풋바에서 측정한 힘, 다리의 각도와 고관절을 돌리는 힘을 구분한다', () => {
    const parallel = apparatusLessons['original-reformer-parallel-footwork']!;
    expect(parallel.explanation).toContain('이동 거리만');
    expect(parallel.sources.find((source) => source.url.includes('24603558'))?.scope).toBe(
      'principle',
    );
    const circles = apparatusLessons['world-cadillac-legsprings-circles']!;
    expect(circles.explanation).toContain('고관절');
    expect(circles.sources.find((source) => source.url.includes('scielo.br'))?.scope).toBe(
      'principle',
    );
  });
});
