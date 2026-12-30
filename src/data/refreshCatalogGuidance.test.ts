import { describe, it, expect, afterEach } from 'vitest';
import { CATALOG_SEEDS, ALL_INTERNALIZED_BY_ID } from './completePilatesSpecialtyRepertoire';
import { INITIAL_MOVEMENT_SEEDS, INITIAL_EXERCISES } from './pilatesCatalog';
import { CRAWLED_MOVEMENT_SEEDS, GLOBAL_CRAWLED_REPERTOIRE_EXERCISES } from './globalCrawledRepertoirePack';
import { exerciseRevision } from '../utils/exerciseReview';
import { refreshCatalogGuidance, YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY } from './refreshCatalogGuidance';
import type { PilatesExercise } from '../types/pilates';

const id = 'specialty-cadillac-neck-stretcher-cervical-hinge-posture';
const original = CATALOG_SEEDS.get(id)!;
const current = ALL_INTERNALIZED_BY_ID.get(id)!;

afterEach(() => window.sessionStorage.removeItem(YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY));

describe('기기에 남은 기본 문구', () => {
  it('저장 당시와 같은 기본 동작의 문구만 한 번 바꾼다', () => {
    const seed = structuredClone({ ...original, favoriteTag: 'signature' as const });
    expect(seed.nameKo).not.toEqual(current.nameKo);
    const [row] = refreshCatalogGuidance([seed]);
    expect(seed.nameKo).toEqual(original.nameKo);
    expect(row).toEqual({ ...current, favoriteTag: 'signature' });
    expect(refreshCatalogGuidance([row])[0]).toEqual(row);
  });

  it('강사가 바꾼 한 줄, 시간, 출처, 보류 중인 초안, 검토 기록을 보존한다', () => {
    const variants: PilatesExercise[] = [
      { ...original, cues: [...original.cues, '창가 쪽을 바라봐요.'] },
      { ...original, layers: { ...original.layers, hard: '강사 메모' } },
      { ...original, defaultDurationMin: 9 },
      { ...original, youtube: { ...original.youtube, startSec: 43 } },
      { ...original, review: {
        status: 'approved', reviewerAlias: '다은', reviewedAt: '2026-11-01',
        revision: exerciseRevision(original), scope: 'planning-metadata', credentialVerified: false,
      } },
    ];
    refreshCatalogGuidance(variants).forEach((item, i) => expect(item).toBe(variants[i]));
    window.sessionStorage.setItem(YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY, JSON.stringify({ [id]: { draft: variants[0] } }));
    expect(refreshCatalogGuidance([original])[0]).toBe(original);
    window.sessionStorage.setItem(YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY, 'invalid');
    expect(refreshCatalogGuidance([original])[0]).toBe(original);
  });

  it('기본 목록과 외부 참고 자료의 원래 항목도 같은 표시로 갱신한다', () => {
    const bundled = [...INITIAL_MOVEMENT_SEEDS, ...CRAWLED_MOVEMENT_SEEDS];
    const saved: PilatesExercise[] = JSON.parse(JSON.stringify(bundled));
    const names = [...INITIAL_EXERCISES, ...GLOBAL_CRAWLED_REPERTOIRE_EXERCISES];
    expect(refreshCatalogGuidance(saved)).toEqual(
      names.map((row, index) => ({ ...row, favoriteTag: saved[index]!.favoriteTag })),
    );
  });
});
