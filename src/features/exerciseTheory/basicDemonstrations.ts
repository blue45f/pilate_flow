// Decisions shared by the class planner and the player must not load the lesson text.
import { apparatusBaseOnlyIds } from './apparatus/variants/baseOnly';
import { matBaseOnlyIds } from './extraMat/variations/baseOnly';
import { otherBaseOnlyIds } from './otherApparatus/baseOnly';

export const basicDemonstrationIds: ReadonlySet<string> = new Set([
  ...matBaseOnlyIds, ...apparatusBaseOnlyIds, ...otherBaseOnlyIds,
]);
