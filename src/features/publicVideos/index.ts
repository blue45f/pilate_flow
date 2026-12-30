import type { PilatesExercise } from '../../types/pilates';
import { directBinding, matchesReviewedExercise } from './bindings';
import { PUBLIC_VIDEO_PAGES, filterPublicVideoPages } from './catalog';
import type { PublicVideo, PublicVideoFilters } from './types';

export {
  PUBLIC_VIDEO_KIND_LABELS,
  PUBLIC_VIDEO_PROVIDERS,
  PUBLIC_VIDEO_ACCESS_LABELS,
} from './types';
export type { PublicVideo, PublicVideoFilters };

export const PUBLIC_VIDEOS: readonly PublicVideo[] = PUBLIC_VIDEO_PAGES.map((page) => ({
  ...page,
  exerciseIds: directBinding(page.id, page.kind, page.apparatus),
}));
const byId = new Map(PUBLIC_VIDEOS.map((video) => [video.id, video]));

export function filterPublicVideos(filters: PublicVideoFilters = {}): readonly PublicVideo[] {
  const pages = filterPublicVideoPages(filters);
  return pages === PUBLIC_VIDEO_PAGES ? PUBLIC_VIDEOS : pages.map(({ id }) => byId.get(id)!);
}

const byExercise = new Map<string, PublicVideo[]>();
for (const entry of PUBLIC_VIDEOS) {
  for (const id of entry.exerciseIds) {
    const related = byExercise.get(id) ?? [];
    related.push(entry);
    byExercise.set(id, related);
  }
}

export function findExerciseVideos(exercise: PilatesExercise): readonly PublicVideo[] {
  const available = byExercise.get(exercise.id);
  return available && matchesReviewedExercise(exercise) ? available : [];
}
