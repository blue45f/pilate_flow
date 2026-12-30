import { describe, expect, it } from 'vitest';
import {
  ALL_INTERNALIZED_BY_ID,
  resolveFullUnifiedExercisePool,
} from '../../data/completePilatesSpecialtyRepertoire';
import { INITIAL_EXERCISES } from '../../data/pilatesCatalog';
import type { PilatesExercise } from '../../types/pilates';
import { findExerciseStudies, PILATES_STUDIES } from './index';
import { reviewedScopes } from './scope';

function catalog(id: string): PilatesExercise {
  const item = ALL_INTERNALIZED_BY_ID.get(id);
  if (!item) throw new Error('Unknown test fixture ' + id);
  return item;
}

function relation(id: string, study: string) {
  return findExerciseStudies(catalog(id)).find((result) => result.study.id === study)?.relation;
}

describe('운동 연구 자료', () => {
  it('원 논문, 연구 조건, 측정 결과, 한계가 모두 있고 논문을 중복해 싣지 않는다', () => {
    expect(PILATES_STUDIES).toHaveLength(61);
    for (const values of [
      PILATES_STUDIES.map(({ id }) => id),
      PILATES_STUDIES.map(({ doi }) => doi.toLowerCase()),
      PILATES_STUDIES.map(({ url }) => url),
      PILATES_STUDIES.map(({ pmid }) => pmid).filter(Boolean),
    ])
      expect(new Set(values).size).toBe(values.length);
    for (const study of PILATES_STUDIES) {
      expect(study.doi).toMatch(/^10\.\d{4,9}\/\S+$/);
      if (study.pmid) expect(study.pmid).toMatch(/^\d+$/);
      const source = new URL(study.url);
      expect(source.protocol).toBe('https:');
      if (study.id === 'footwork-contact') {
        expect(study.url).toBe(
          'https://revistasaudecoletiva.com.br/index.php/saudecoletiva/article/download/3365/4361/15523',
        );
      } else {
        expect(['pmc.ncbi.nlm.nih.gov', 'doi.org', 'www.scielo.br']).toContain(source.hostname);
      }
      if (source.hostname === 'doi.org') expect(source.pathname.slice(1)).toBe(study.doi);
      expect(study.author.trim()).not.toBe('');
      expect(study.journal.trim()).not.toBe('');
      expect(study.year).toBeGreaterThanOrEqual(2008);
      expect(study.year).toBeLessThanOrEqual(2026);
      expect(study.tags.length).toBeGreaterThanOrEqual(2);
      expect(study.methods).toMatch(/\d+명/);
      for (const field of [study.title, study.methods, study.finding, study.limit]) {
        expect(field).toMatch(/[가-힣]/);
        expect(field).not.toMatch(/<\/?[a-z]|진단합니다|교정하세요|치료하세요/i);
      }
    }
  });

  it('직접 검토한 기본 동작과 논문 ID만 연결하고, 한 쌍을 두 방식으로 분류하지 않는다', () => {
    const papers = new Set(PILATES_STUDIES.map(({ id }) => id));
    const pairs = new Set<string>();
    const roots = new Set<string>();
    for (const scope of reviewedScopes) {
      const ids = [...(scope.direct ?? []), ...(scope.family ?? [])];
      expect(scope.studies.length).toBeGreaterThan(0);
      expect(ids.length).toBeGreaterThan(0);
      for (const id of ids) {
        expect(id).not.toContain('--');
        expect(catalog(id).id).toBe(id);
        roots.add(id);
        for (const study of scope.studies) {
          expect(papers.has(study)).toBe(true);
          const pair = id + ':' + study;
          expect(pairs.has(pair)).toBe(false);
          pairs.add(pair);
          expect(relation(id, study)).toBe(scope.direct?.includes(id) ? 'direct' : 'family');
        }
      }
    }
    expect(roots.size).toBe(211);
    expect(pairs.size).toBe(438);
  });

  it('월 유닛과 캐딜락, 매트와 아크 배럴, 완성 동작과 준비 동작을 구분한다', () => {
    expect(relation('crawled-mat-teaser-classic', 'teaser')).toBe('direct');
    expect(relation('crawled-reformer-longbox-teaser', 'teaser')).toBe('direct');
    expect(relation('crawled-cadillac-teaser-pushthrough', 'teaser')).toBe('family');
    expect(relation('crawled-cadillac-teaser-pushthrough', 'longspine')).toBe('direct');
    expect(relation('expanded-mat-hundred', 'hundred')).toBe('direct');
    expect(relation('world-reformer-reformer-hundred-classic', 'hundred')).toBe('direct');
    expect(relation('world-barrel-arc-barrel-hundred', 'hundred')).toBe('family');
    expect(relation('original-mat-swimming-prep', 'hundred-swimming-prep')).toBe('direct');
    expect(relation('expanded-mat-swimming', 'hundred-swimming-prep')).toBe('family');
    expect(relation('expanded-mat-swimming', 'swimming')).toBe('direct');
    expect(relation('world-barrel-spine-corrector-chest-lift', 'barrel-breath')).toBe('family');
    expect(relation('crawled-reformer-knee-stretches-knees-off', 'hip-roll-load')).toBe('family');
    expect(relation('ex-plank-01', 'knee-stretch')).toBe('family');
  });

  it('동작 이름 일부만 같거나 지지 방식이 다른 경우에는 연결하지 않는다', () => {
    expect(relation('expanded-mat-leg-pull-front', 'leg-pull-front')).toBe('direct');
    expect(relation('expanded-mat-leg-pull-back', 'leg-pull-front')).toBeUndefined();
    expect(
      relation('specialty-mat-bean-bag-rollup-forearm-wrist-endurance', 'roll-up-pressure'),
    ).toBeUndefined();
    expect(relation('world-chair-chair-reverse-swan', 'wunda-trunk')).toBeUndefined();
    expect(relation('world-mat-sliders-mountain-climber', 'wunda-thigh')).toBeUndefined();
    expect(relation('original-chair-alternating-pedal', 'footbar')).toBeUndefined();
  });

  it('시작 자세와 지지면이 달라지는 동작을 같은 이름만으로 직접 연결하지 않는다', () => {
    expect(relation('expanded-mat-half-roll-back', 'mat-feedback')).toBe('direct');
    expect(relation('expanded-mat-leg-pull-back', 'mat-feedback')).toBeUndefined();
    expect(relation('world-mat-toe-taps', 'toe-tap-ultrasound')).toBe('direct');
    expect(relation('world-mat-fusion-mobility-scapular-pushup', 'quadruped-scapula')).toBe(
      'direct',
    );
    expect(relation('crawled-mat-pilates-pushup', 'quadruped-scapula')).toBeUndefined();
    expect(relation('crawled-chair-pull-up-hamstring3', 'chair-pull-up')).toBe('direct');
    expect(relation('expanded-chair-side-pull-up', 'chair-pull-up')).toBe('family');
    expect(relation('expanded-chair-swan', 'chair-prone-swan')).toBe('direct');
    expect(relation('world-chair-chair-reverse-swan', 'chair-prone-swan')).toBeUndefined();
    expect(relation('world-cadillac-legsprings-circles', 'leg-circle-springs')).toBe('direct');
    expect(relation('expanded-mat-single-leg-circle', 'leg-circle-springs')).toBe('family');
    expect(
      relation('world-cadillac-legsprings-side-circles', 'leg-circle-springs'),
    ).toBeUndefined();
    expect(relation('expanded-mat-hip-circles', 'leg-circle-springs')).toBeUndefined();
    expect(relation('original-cadillac-seated-roll-back', 'roll-up-cadillac')).toBe('family');
    expect(
      relation('world-cadillac-cadillac-kneeling-chest-expansion', 'cadillac-arm-direction'),
    ).toBe('family');
    expect(relation('world-reformer-footwork-toes-parallel', 'footwork-v')).toBe('direct');
    expect(relation('world-reformer-footwork-toes-parallel', 'footwork-contact')).toBe('family');
    expect(relation('world-reformer-footwork-heels', 'footwork-ankle-motion')).toBe('direct');
    expect(relation('world-reformer-footwork-heels', 'footwork-force')).toBe('family');
    expect(relation('world-reformer-reformer-straps-leg-lowers', 'double-leg-lower')).toBe(
      'direct',
    );
    expect(relation('crawled-mat-double-leg-stretch', 'double-leg-lower')).toBeUndefined();
    expect(
      relation('expanded-cadillac-side-leg-springs-up-down', 'double-leg-lower'),
    ).toBeUndefined();
  });

  it('추가 연구의 참여 인원과 측정 방식을 구분한다', () => {
    const expected = [
      ['mat-feedback', 15, '표면 근전도'],
      ['toe-tap-ultrasound', 44, '초음파'],
      ['quadruped-scapula', 26, '표면 근전도'],
      ['teaser-mat-thickness', 7, '힘판'],
      ['chair-pull-up', 9, '표면 근전도'],
      ['chair-prone-swan', 15, '근전도'],
      ['leg-circle-springs', 13, '근전도'],
      ['roll-up-cadillac', 11, '표면 근전도'],
      ['cadillac-arm-direction', 9, '표면 근전도'],
      ['footwork-v', 20, '표면 근전도'],
      ['footwork-contact', 25, '근전도'],
      ['footwork-ankle-motion', 25, '각도'],
      ['footwork-force', 20, '힘판'],
      ['double-leg-lower', 20, '표면 근전도'],
      ['teaser-hundred-hold', 11, '근전도'],
    ] as const;
    for (const [id, count, instrument] of expected) {
      const paper = PILATES_STUDIES.find((study) => study.id === id);
      expect(paper?.methods.match(/\d+명/g), id).toEqual([count + '명']);
      expect(paper?.methods, id).toContain(instrument);
      expect(paper?.finding, id).not.toMatch(/향상됐다|근력이 늘었|강화됐다|처방/);
    }
  });

  it('등록된 변형은 동작군으로만 연결하고 같은 ID로 수정한 동작과 가짜 변형은 제외한다', () => {
    const elephant = catalog('expanded-reformer-elephant');
    expect(relation(elephant.id, 'spring-experience')).toBe('direct');
    expect(relation(elephant.id + '--var-hold', 'spring-experience')).toBe('family');
    expect(findExerciseStudies({ ...elephant, requiredEquipment: undefined })).toEqual(
      findExerciseStudies(elephant),
    );
    const changes: Partial<PilatesExercise>[] = [
      { id: elephant.id + '--invented' },
      { id: 'my-' + elephant.id },
      { isCustom: !elephant.isCustom },
      { isUnilateral: !elephant.isUnilateral },
      { nameKo: '다른 동작' },
      { nameEn: 'Other exercise' },
      { bodyPosition: 'supine' },
      { apparatus: 'chair' },
      { requiredEquipment: [] },
      { requiredEquipment: ['reformer', 'box'] },
      { props: ['mini-ball'] },
      { box: 'short-box' },
      { headrest: elephant.headrest === 'flat' ? 'up' : 'flat' },
      { footbar: elephant.footbar === 'low' ? 'high' : 'low' },
      { springs: '다른 스프링 조건' },
    ];
    for (const change of changes)
      expect(findExerciseStudies({ ...elephant, ...change }), JSON.stringify(change)).toEqual([]);
  });

  it('통합 목록 전체에서 기구별 연결 수, 직접 연구 우선순위와 중복 여부를 확인한다', () => {
    const pool = resolveFullUnifiedExercisePool(INITIAL_EXERCISES);
    expect(new Set(pool.map((exercise) => exercise.id)).size).toBe(3008);
    const rows = pool.map((exercise) => ({ exercise, matches: findExerciseStudies(exercise) }));
    const matched = rows.filter(({ matches }) => matches.length > 0);
    const links = rows.flatMap(({ matches }) => matches);
    const direct = links.filter((link) => link.relation === 'direct');
    expect(links).toHaveLength(1589);
    expect(direct).toHaveLength(73);
    expect(new Set(links.map((link) => link.study)).size).toBe(PILATES_STUDIES.length);
    expect(new Set(direct.map((link) => link.study)).size).toBe(35);
    expect(matched).toHaveLength(757);
    expect(matched.filter(({ exercise }) => exercise.id.includes('--'))).toHaveLength(546);

    for (const { exercise, matches } of matched) {
      expect(new Set(matches.map(({ study }) => study.id)).size).toBe(matches.length);
      const firstFamily = matches.findIndex((link) => link.relation === 'family');
      if (firstFamily !== -1)
        expect(matches.slice(firstFamily).every((link) => link.relation === 'family')).toBe(true);
      if (exercise.id.includes('--')) expect(firstFamily).toBe(0);
    }

    const apparatus = ['reformer', 'cadillac', 'chair', 'barrel', 'mat'];
    const counts = Object.fromEntries(
      apparatus.map((name) => {
        const entries = rows.filter(({ exercise }) => exercise.apparatus === name);
        const first = entries.map(({ matches }) => matches[0]?.relation);
        return [
          name,
          [
            entries.length,
            first.filter((r) => r === 'direct').length,
            first.filter((r) => r === 'family').length,
            first.filter((r) => !r).length,
          ],
        ];
      }),
    );
    expect(counts).toEqual({
      reformer: [965, 19, 198, 748],
      cadillac: [457, 3, 92, 362],
      chair: [473, 5, 107, 361],
      barrel: [305, 0, 62, 243],
      mat: [808, 22, 249, 537],
    });
  });
});
