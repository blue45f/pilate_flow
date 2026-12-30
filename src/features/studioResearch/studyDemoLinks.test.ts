import { describe, expect, it } from 'vitest';
import { resolveFullUnifiedExercisePool } from '../../data/completePilatesSpecialtyRepertoire';
import { INITIAL_EXERCISES } from '../../data/pilatesCatalog';
import { PILATES_STUDIES, findExerciseStudies } from '../pilatesResearch';
import { findExerciseVideos } from '../publicVideos';
import { studyDemoIds } from './studyDemoLinks';

describe('논문과 강사 시범의 교집합', () => {
  it('자료실의 직접 시범은 실제 동작 3,008개를 거쳐 검색한 결과와 같다', () => {
    const catalog = resolveFullUnifiedExercisePool(INITIAL_EXERCISES);
    expect(catalog).toHaveLength(3008);
    const direct = catalog
      .map((item) => ({
        item,
        studies: findExerciseStudies(item).filter(({ relation }) => relation === 'direct'),
        videos: findExerciseVideos(item),
      }))
      .filter((row) => row.studies.length > 0);
    expect(direct).toHaveLength(49);
    const matched = direct.filter((row) => row.videos.length > 0);
    expect(matched).toHaveLength(45);
    expect(
      Object.fromEntries(
        ['mat', 'reformer', 'chair', 'cadillac', 'barrel'].map((key) => [
          key,
          matched.filter(({ item }) => item.apparatus === key).length,
        ]),
      ),
    ).toEqual({ mat: 22, reformer: 16, chair: 5, cadillac: 2, barrel: 0 });
    expect(
      direct
        .filter((row) => !row.videos.length)
        .map(({ item }) => item.id)
        .sort(),
    ).toEqual([
      'world-cadillac-pushthrough-swan-dive',
      'world-reformer-longbox-swan-dive',
      'world-reformer-reformer-knee-stretch-flat',
      'world-reformer-reformer-side-splits-heavy',
    ]);
    const papers = new Set(direct.flatMap((row) => row.studies.map(({ study }) => study.id)));
    expect(papers.size).toBe(35);
    expect(PILATES_STUDIES).toHaveLength(61);
    for (const { id } of PILATES_STUDIES) {
      const ids = new Set(
        matched.flatMap(({ studies, videos }) =>
          studies.some(({ study }) => study.id === id) ? videos.map((video) => video.id) : [],
        ),
      );
      expect(studyDemoIds(id), id).toEqual(ids);
      expect(ids.size > 0, id).toBe(papers.has(id));
    }
  });
  it('같은 시범을 한 번만 제시하고 같은 계열이거나 기구만 비슷한 자료는 연결하지 않는다', () => {
    expect([...studyDemoIds('chair-pull-up')]).toEqual(['opc-wunda-chair-pull-up']);
    expect([...studyDemoIds('footwork-v')]).toEqual([
      'ia-reformer-pilates-parallel-toes',
      'ia-reformer-pilates-v-position-toes',
    ]);
    expect(studyDemoIds('mat-experience').size).toBe(6);
    expect(studyDemoIds('footwork-force').size).toBe(0);
    expect(studyDemoIds('barrel-breath').size).toBe(0);
    expect(studyDemoIds('unknown').size).toBe(0);
  });
});
