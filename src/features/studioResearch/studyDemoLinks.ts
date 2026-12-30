import { reviewedScopes } from '../pilatesResearch/scope';
import { reviewedBindings } from '../publicVideos/reviewedBindings';

// A study and a tutorial must both name the same verified root. Keep the public
// library independent of the full class editor and its mutable exercise list.
export function studyDemoIds(studyId: string): ReadonlySet<string> {
  const exercises = new Set(
    reviewedScopes.flatMap((scope) =>
      scope.studies.some((id) => id === studyId) ? (scope.direct ?? []) : [],
    ),
  );
  return new Set(reviewedBindings.flatMap(([page, id]) => (exercises.has(id) ? [page] : [])));
}
