import {
  cadillacPushThroughBarPos,
  ease,
  end,
  pose,
  spine,
  symmetric,
  type Pose,
} from '../../features/motionEvidenceReview/kinematics/pose';
import { BED } from '../../features/motionEvidenceReview/kinematics/cadillac';
import type { LessonTrack } from './lessonContacts';

// The upper spring takes the bar up behind the instructor. The pivot is
// on the tower upright, not on the overhead rail used for the supine press.
// https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-push-thru-bar-reverse-push-thru/
const pushthroughPivot = [1.05, 0.925] as const;
function reversePress(t: number): Pose {
  const p = ease(t);
  const pushthroughDeg = 90 + 6 * p;
  const [x, z] = cadillacPushThroughBarPos(pushthroughDeg, pushthroughPivot);
  const torso = spine(
    [0.052, 0, BED + 0.091],
    [0.036 + 0.029 * p, 0, BED + 0.51 + 0.009 * p],
    [-1, 0, 0.072 * p],
    [0.065 - 0.013 * p, 0, BED + 0.303],
  );
  const hands = symmetric(end([x, -0.194, z], [0, -0.56, -1], [1, 0, 0.55 + 0.25 * p]));
  const heels = symmetric(end([-0.728, -0.074, BED + 0.041], [0, -0.11, 1], [-0.19, 0, 1]));
  return {
    ...pose(
      '바를 등지고 앉아 두 손을 살짝 올리며 가슴 열기',
      'rHand',
      ['back', 'shoulders', 'core'],
      torso,
      heels,
      hands,
    ),
    pushthroughDeg,
    pushthroughPivot,
    lGrip: 'bar',
    rGrip: 'bar',
  };
}
export const cadillacLessonTracks = {
  'world-cadillac-cadillac-reverse-pushthrough': { draw: reversePress, timing: ['hold', 'prep'] },
} satisfies Record<string, LessonTrack>;
