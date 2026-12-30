import { longStretchSeries } from './longStretch';
import { reformerControl } from './reformerControl';
import { reformerSeries } from './reformerSeries';
import { standingLadder } from './standingLadder';
import { supportedTable } from './supportedTable';
import type { Pose } from '../../features/motionEvidenceReview/kinematics/pose';

const studioFoundations = {
  ...reformerControl,
  ...reformerSeries,
  ...longStretchSeries,
  ...standingLadder,
  ...supportedTable,
};

export function isStudioFoundation(id: string): id is keyof typeof studioFoundations {
  return Object.hasOwn(studioFoundations, id);
}

export function sampleStudioFoundation(id: string, t: number, returning: boolean): Pose | undefined {
  if (!isStudioFoundation(id)) return;
  const p = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  return studioFoundations[id](p, returning && p > 0 && p < 1);
}
