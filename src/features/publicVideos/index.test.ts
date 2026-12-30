import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ALL_INTERNALIZED_BY_ID,
  resolveFullUnifiedExercisePool,
} from '../../data/completePilatesSpecialtyRepertoire';
import { APPARATUS_LABELS, INITIAL_EXERCISES } from '../../data/pilatesCatalog';
import { reviewedTutorials } from './tutorials';
import { reviewedBindings } from './reviewedBindings';
import { PUBLIC_VIDEO_PAGES, VIDEO_APPARATUS, filterPublicVideoPages } from './catalog';
import type { PilatesExercise } from '../../types/pilates';
import {
  PUBLIC_VIDEOS,
  PUBLIC_VIDEO_KIND_LABELS,
  PUBLIC_VIDEO_ACCESS_LABELS,
  PUBLIC_VIDEO_PROVIDERS,
  filterPublicVideos,
  findExerciseVideos,
} from './index';

function exercise(id: string): PilatesExercise {
  const result = ALL_INTERNALIZED_BY_ID.get(id);
  if (!result) throw Error('Missing exercise fixture ' + id);
  return result;
}

describe('공식 영상 안내 페이지', () => {
  it('자료실 검색은 수업용 동작 데이터 없이 같은 페이지와 기구를 보여 준다', () => {
    expect(PUBLIC_VIDEO_PAGES).toHaveLength(PUBLIC_VIDEOS.length);
    expect(PUBLIC_VIDEO_PAGES.every((page) => !('exerciseIds' in page))).toBe(true);
    for (const device of Object.keys(VIDEO_APPARATUS) as (keyof typeof VIDEO_APPARATUS)[]) {
      expect(VIDEO_APPARATUS[device]).toBe(APPARATUS_LABELS[device].short);
      const pages = filterPublicVideoPages({ apparatus: device });
      const rich = filterPublicVideos({ apparatus: device });
      expect(pages.map(({ id }) => id)).toEqual(rich.map(({ id }) => id));
      expect(rich.every((row) => PUBLIC_VIDEOS.includes(row))).toBe(true);
    }
  });
  it('검토한 한글 표제와 기구, 종류만 원래 주소에 한 번씩 싣는다', () => {
    const selected = readFileSync('src/features/publicVideos/review.tsv', 'utf8')
      .trimEnd()
      .split(/\r?\n/)
      .slice(1);
    expect(PUBLIC_VIDEOS).toHaveLength(selected.length + reviewedTutorials.length);
    expect(PUBLIC_VIDEOS.length).toBe(1021);
    expect(new Set(PUBLIC_VIDEOS.map((row) => row.id)).size).toBe(PUBLIC_VIDEOS.length);
    expect(new Set(PUBLIC_VIDEOS.map((row) => row.url)).size).toBe(PUBLIC_VIDEOS.length);
    expect(
      PUBLIC_VIDEOS.every((row) => Object.hasOwn(PUBLIC_VIDEO_ACCESS_LABELS, row.access)),
    ).toBe(true);
    const original = PUBLIC_VIDEOS.filter((row) => /^(pa|bb)-/.test(row.id));
    expect(original).toHaveLength(selected.length);
    const incorrect = original.filter((row, i) => {
      const [id, tag, kind, gear, props, title] = selected[i].split('\t');
      return (
        row.id !== id ||
        row.kind !== kind ||
        row.apparatus.join(',') !== gear ||
        row.props.join(',') !== props ||
        row.title !== title ||
        !/[가-힣]/.test(title) ||
        !/^[0-9a-f]{12}$/.test(tag) ||
        !Object.hasOwn(PUBLIC_VIDEO_KIND_LABELS, kind) ||
        !PUBLIC_VIDEO_PROVIDERS.includes(row.provider) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(row.checkedOn) ||
        /무료|구독 없이|재생 보장|진단|치료|처방|점수|[<>]/.test(title)
      );
    });
    expect(incorrect).toEqual([]);
  });

  it('제공처의 원래 공개 페이지로만 연결한다', () => {
    const invalid = PUBLIC_VIDEOS.filter(({ id, url, provider, kind }) => {
      const source = new URL(url);
      if (
        source.protocol !== 'https:' ||
        source.search ||
        source.hash ||
        source.port ||
        source.username ||
        source.password
      )
        return true;
      if (provider === 'Pilates Anytime') {
        const page = source.pathname.match(
          /^\/(exercise|class|workshop)-view\/(\d+)\/video\/[\w-]+$/,
        );
        return (
          source.hostname !== 'www.pilatesanytime.com' ||
          !page ||
          kind !== page[1] ||
          id !== 'pa-' + page[2]
        );
      }
      if (provider !== 'Balanced Body') {
        return (
          kind !== 'exercise' ||
          !reviewedTutorials.some(
            ([key, credit, href]) => key === id && provider === credit && href === url,
          )
        );
      }
      return (
        source.hostname !== 'video.pilates.com' ||
        !/^\/programs\/[\w-]+$/.test(source.pathname) ||
        id !== 'bb-' + source.pathname.split('/').at(-1)
      );
    });
    expect(invalid).toEqual([]);
  });

  it('매트 38개와 리포머 37개는 출처가 붙인 시범 목록으로 구분한다', () => {
    const demos = filterPublicVideos({ provider: 'Pilates Anytime', kind: 'exercise' });
    expect(demos).toHaveLength(75);
    expect(demos.filter((r) => r.apparatus.includes('mat'))).toHaveLength(38);
    expect(demos.filter((r) => r.apparatus.includes('reformer'))).toHaveLength(37);
    expect(demos.every((r) => r.apparatus.length === 1 && !!r.instructor)).toBe(true);
    expect(PUBLIC_VIDEOS.find((r) => r.id === 'pa-872')?.instructor).toBe('Karen Sanzo');
    expect(PUBLIC_VIDEOS.find((r) => r.id === 'pa-1623')?.instructor).toBeUndefined();
  });

  it('기구·분류·제공처 조건과 한글 초성, 띄어쓰기, 영문 검색을 함께 쓴다', () => {
    expect(filterPublicVideos({ query: ' \t' })).toBe(PUBLIC_VIDEOS);
    const elephant = filterPublicVideos({
      provider: 'Pilates Anytime',
      kind: 'exercise',
      apparatus: 'reformer',
      query: 'ㅇㄹㅍㅌ',
    });
    expect(elephant.map((r) => r.id)).toEqual(['pa-6234']);
    expect(filterPublicVideos({ kind: 'exercise', query: 'Reformer elePHant' })).toEqual(elephant);
    expect(filterPublicVideos({ kind: 'exercise', query: '리 포머 엘리 펀트' })).toEqual(elephant);
    expect(filterPublicVideos({ kind: 'exercise', apparatus: 'mat', query: '엘리펀트' })).toEqual(
      [],
    );
    expect(
      filterPublicVideos({
        kind: 'equipment',
        provider: 'Balanced Body',
        query: '알레그로 캐리지 바퀴',
      }).length,
    ).toBeGreaterThan(1);
    expect(filterPublicVideos({ query: '써클링' }).length).toBeGreaterThan(0);
    expect(filterPublicVideos({ query: '바렐' })).toEqual(filterPublicVideos({ query: '배럴' }));
    expect(filterPublicVideos({ provider: 'Pilates Anytime', kind: 'equipment' })).toEqual([]);
  });

  it('타워 단독 자료는 캐딜락으로, 체어에서 하는 리포머 동작은 리포머로 잘못 찾지 않는다', () => {
    expect(PUBLIC_VIDEOS.find((r) => r.id === 'pa-666')?.apparatus).toEqual([]);
    expect(PUBLIC_VIDEOS.find((r) => r.id === 'pa-1937')?.apparatus).toEqual(['chair']);
    expect(PUBLIC_VIDEOS.find((r) => r.id === 'pa-2262')?.apparatus).toEqual(['mat']);
    const entries = filterPublicVideos({
      provider: 'Pilates Anytime',
      query: '머메이드',
      kind: 'workshop',
    });
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.every((r) => !r.exerciseIds.length)).toBe(true);
  });
});

describe('동작명과 기구가 일치하는 시범만 연결', () => {
  it('헌드레드와 잭나이프의 기구를 혼동하지 않는다', () => {
    const ids = (id: string) => findExerciseVideos(exercise(id)).map((row) => row.id);
    expect(ids('expanded-mat-hundred')).toEqual(['pa-5798']);
    expect(ids('world-reformer-reformer-hundred-classic')).toEqual(['pa-6267']);
    expect(ids('world-barrel-arc-barrel-hundred')).toEqual([]);
    expect(ids('crawled-mat-jack-knife')).toEqual(['pa-6201']);
    expect(ids('crawled-mat-teaser-classic')).toEqual(['pa-5595']);
    expect(ids('world-mat-teaser-two')).toEqual([]);
    expect(ids('crawled-reformer-longbox-teaser')).toEqual(['opc-reformer-teaser']);
  });

  it('전체 시리즈와 일부 준비 동작, 한 다리 변형을 구분한다', () => {
    expect(findExerciseVideos(exercise('original-mat-swimming-prep')).map((row) => row.id)).toEqual(
      ['pt-swimming-legs', 'pt-swimming-arms'],
    );
    expect(findExerciseVideos(exercise('expanded-mat-swimming'))[0]?.id).toBe('pa-6167');
    expect(findExerciseVideos(exercise('original-mat-swan-prep'))[0]?.id).toBe('pa-6246');
    expect(findExerciseVideos(exercise('world-mat-swan-dive'))[0]?.id).toBe('pa-6551');
    expect(findExerciseVideos(exercise('original-reformer-parallel-footwork'))).toEqual([]);
    expect(findExerciseVideos(exercise('expanded-reformer-single-leg-elephant'))).toEqual([]);
    expect(findExerciseVideos(exercise('ex-plank-01'))).toEqual([]);
  });

  it('이름만 빌린 사용자 동작과 요구 기구가 바뀐 같은 ID는 제외한다', () => {
    const base = exercise('expanded-reformer-elephant');
    expect(findExerciseVideos({ ...base })[0]?.id).toBe('pa-6234');
    const mutations: Partial<PilatesExercise>[] = [
      { id: 'my-elephant' },
      { id: base.id + '--var-hold' },
      { nameKo: '다른 동작' },
      { nameEn: 'Another exercise' },
      { bodyPosition: 'prone' },
      { apparatus: 'chair' },
      { isUnilateral: !base.isUnilateral },
      { box: 'long-box' },
      { props: ['mini-ball'] },
      { requiredEquipment: [] },
      { requiredEquipment: ['reformer', 'box'] },
      { springs: 'custom' },
      { isCustom: !base.isCustom },
    ];
    for (const change of mutations) expect(findExerciseVideos({ ...base, ...change })).toEqual([]);
  });

  it('스프링, 손 지지 또는 방향이 다른 변형에 링크를 넘기지 않는다', () => {
    const videos = (id: string) => findExerciseVideos(exercise(id)).map((row) => row.id);
    expect(videos('world-cadillac-legsprings-circles')).toEqual([
      'opc-cadillac-leg-springs-circles',
    ]);
    expect(videos('world-cadillac-legsprings-side-circles')).toEqual([]);
    expect(videos('world-chair-chair-reverse-swan')).toEqual([]);
    expect(videos('world-reformer-footwork-heels')).toEqual([
      'ia-reformer-repertoire-parallel-heels',
    ]);
    expect(videos('world-reformer-footwork-single-leg')).not.toContain(
      'ia-reformer-repertoire-parallel-heels',
    );
    expect(videos('world-reformer-reformer-side-splits-heavy')).toEqual([]);
    expect(videos('world-reformer-reformer-side-splits-light')).toEqual([
      'ia-reformer-pilates-side-splits-adductors',
    ]);
    expect(videos('world-reformer-longbox-swan-dive')).toEqual([]);
    expect(videos('world-cadillac-pushthrough-swan-dive')).toEqual([]);
    expect(videos('world-barrel-spine-corrector-swimming')).toEqual([
      'opc-spine-corrector-swimming',
    ]);
    expect(videos('expanded-barrel-swimming')).toEqual([]);
    expect(videos('world-mat-toe-taps')).toEqual(['peak-toe-taps']);
    expect(videos('original-mat-knee-fold')).toEqual(['ia-mat-pilates-leg-lift']);
  });

  it('시청 조건과 제공처를 표시하고 다른 기구·다른 제공처로 검색 결과가 섞이지 않는다', () => {
    const free = filterPublicVideos({ access: 'free' });
    expect(free).toHaveLength(24);
    expect(free.every((row) => row.provider === 'Online Pilates Classes')).toBe(true);
    expect(filterPublicVideos({ access: 'subscription' })).toHaveLength(5);
    expect(filterPublicVideos({ access: 'plan' })).toHaveLength(967);
    expect(filterPublicVideos({ access: 'check' })).toHaveLength(25);
    expect(filterPublicVideos({ access: 'free', provider: 'Pilatesology' })).toEqual([]);
    expect(filterPublicVideos({ query: '밸런스드 바디', provider: 'Physitrack' })).toEqual([]);
    expect(filterPublicVideos({ query: '무료 시범', apparatus: 'barrel' })).toHaveLength(8);
    expect(
      filterPublicVideos({ query: '레슬리 로건', apparatus: 'chair', access: 'free' }),
    ).toHaveLength(4);
    expect(filterPublicVideos({ query: '피지트랙', apparatus: 'mat' })).toHaveLength(6);
    expect(filterPublicVideos({ query: 'Wunda Chair Pull Up' }).map((row) => row.id)).toEqual([
      'opc-wunda-chair-pull-up',
    ]);
  });

  it('검토한 연결 외에 전체 동작과 파생 항목에서 시범을 추정하지 않는다', () => {
    const pool = resolveFullUnifiedExercisePool(INITIAL_EXERCISES);
    expect(pool).toHaveLength(3008);
    const assigned = PUBLIC_VIDEOS.filter((r) => r.exerciseIds.length);
    expect(assigned).toHaveLength(99);
    const matched = pool.filter((item) => findExerciseVideos(item).length);
    expect(matched).toHaveLength(98);
    expect(
      Object.fromEntries(
        Object.keys(VIDEO_APPARATUS).map((key) => [
          key,
          matched.filter((item) => item.apparatus === key).length,
        ]),
      ),
    ).toEqual({ mat: 43, reformer: 29, cadillac: 9, chair: 9, barrel: 8 });
    expect(matched.flatMap((item) => findExerciseVideos(item))).toHaveLength(103);
    for (const [pageId, id, nameEn] of reviewedBindings) {
      expect(exercise(id).nameEn).toBe(nameEn);
      expect(findExerciseVideos(exercise(id)).filter((row) => row.id === pageId)).toHaveLength(1);
    }
    for (const item of matched) {
      const rows = findExerciseVideos(item);
      expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
      for (const row of rows) {
        expect(row.exerciseIds).toContain(item.id);
        expect(row.kind).toBe('exercise');
        expect(row.apparatus).toEqual([item.apparatus]);
        expect(item.id).not.toContain('--');
      }
    }
  });
});
