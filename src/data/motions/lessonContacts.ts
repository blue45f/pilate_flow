import type { Pose } from '../../features/motionEvidenceReview/kinematics/pose';
import type { Contact } from './contactRefinements';
import { matBridgeTracks } from './matBridgeContacts';
import { matProneTracks } from './matProneContacts';
import { cadillacLessonTracks } from './cadillacLessonContacts';
import { matStandingTracks } from './matStandingContacts';
import { chairLessonTracks } from './chairLessonContacts';
import { reformerLessonTracks } from './reformerLessonContacts';

export type LessonTrack = {
  readonly draw: (t: number, returning: boolean) => Pose;
  readonly alternateReturn?: boolean;
  readonly timing?: readonly ('hold' | 'pulse' | 'prep' | 'light-spring')[];
};

// Register reviewed IDs only. A prop variation may show its base demonstration
// via teachingView, but must never inherit a different setup here by accident.
function indexTracks(tracks: Readonly<Record<string, LessonTrack>>) {
  const paths: Record<string, Contact> = {};
  const returns = new Set<string>();
  const timings = new Map<string, string>();
  for (const [id, { draw, alternateReturn, timing = [] }] of Object.entries(tracks)) {
    for (const key of [id, ...timing.map((kind) => id + '--var-' + kind)]) {
      // A shorter preparation turns around before the full loop's handoff.
      if (key !== id) timings.set(key, id);
      const loop = alternateReturn && (key === id || !key.endsWith('--var-prep'));
      if (loop) returns.add(key);
      paths[key] = ({ rigId, rigScope }, _p, _id, back, t) => ({
        rigId,
        rigScope,
        ...draw(t, Boolean(loop && back && t > 0 && t < 1)),
      });
    }
  }
  return { paths, returns, timings };
}

const index = indexTracks({
  ...reformerLessonTracks,
  ...matBridgeTracks,
  ...matProneTracks,
  ...cadillacLessonTracks,
  ...matStandingTracks,
  ...chairLessonTracks,
});
export const lessonContacts: Readonly<Record<string, Contact>> = index.paths;
export const lessonTimingParent = (id: string) => index.timings.get(id);
export const hasLessonReturnPath = (id: string) => index.returns.has(id);
