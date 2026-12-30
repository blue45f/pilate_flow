import { CATALOG_SEEDS } from './completePilatesSpecialtyRepertoire';
import { CRAWLED_MOVEMENT_SEEDS } from './globalCrawledRepertoirePack';
import { INITIAL_MOVEMENT_SEEDS } from './pilatesCatalog';
import { reviewedStudioLanguage } from './reviewedStudioLanguage';
import type { PilatesExercise } from '../types/pilates';
import { serializedExerciseContent } from '../utils/exerciseReview';

export const YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY = 'pf_yt_preview_edit_draft_v1';

const originals = new Map(
  [...INITIAL_MOVEMENT_SEEDS, ...CRAWLED_MOVEMENT_SEEDS].map((item) => [item.id, item]),
);

function pendingDrafts() {
  try {
    if (typeof window === 'undefined') return new Set<string>();
    const text = window.sessionStorage.getItem(YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY);
    const parsed: unknown = text ? JSON.parse(text) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return new Set(Object.keys(parsed));
  } catch {
    // If saved draft status is unknown, retain the corresponding material revisions.
    return null;
  }
}

/** Local hydration only. No edits to snapshots, backups, favorites or review history. */
export function refreshCatalogGuidance(rows: PilatesExercise[]): PilatesExercise[] {
  const pending = pendingDrafts();
  if (!pending) return rows;
  return rows.map((row) => {
    if (row.review || pending.has(row.id) || ('sourceOrigin' in row && row.sourceOrigin === 'human-created')) return row;
    const source = originals.get(row.id) ?? CATALOG_SEEDS.get(row.id);
    if (!source || source.nameKo !== row.nameKo) return row;
    const updated = reviewedStudioLanguage(row);
    if (updated === row) return row;
    const content = serializedExerciseContent(row);
    if (content === serializedExerciseContent(source)) return updated;
    const expanded = CATALOG_SEEDS.get(row.id);
    return expanded && expanded !== source && content === serializedExerciseContent(expanded)
      ? updated : row;
  });
}
