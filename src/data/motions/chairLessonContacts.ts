import type { Vec3 } from '../universal3dExerciseRigs';
import { SEAT, pedalAt } from '../../features/motionEvidenceReview/kinematics/chair';
import {
  ease,
  end,
  mix,
  plus,
  pose,
  rad,
  spine,
  type Pose,
} from '../../features/motionEvidenceReview/kinematics/pose';
import type { LessonTrack } from './lessonContacts';

// Keep the right heel outside the arm path. The ankle is only 37 mm over
// the cushion when the shoe rolls onto the heel with its toes raised.
function heelOnSeat(t: number): Pose {
  const p = ease(t),
    pedalDeg = 33 - 6 * p;
  const a = rad(73 + 6 * p);
  const pelvis: Vec3 = [0.79, 0.026, 0.8 - 0.003 * p];
  const chest = plus(pelvis, [-0.425 * Math.sin(a), 0.037, 0.425 * Math.cos(a)]);
  // Let the last few degrees come from the upper back, keeping the
  // flexed knee and toes in the same plane as the pelvis inclines.
  const torso = spine(
    pelvis,
    chest,
    [-Math.cos(a), 0, -Math.sin(a)],
    plus(mix(pelvis, chest, 0.5), [0.005, 0, 0.02]),
    [0, -1, 0],
  );
  const floor = end([0.775, 0.112, 0.074], [-1, 0.04, 0], [-1, 0, -0.18]);
  const raised = end([0.047, -0.214, SEAT + 0.0374], [0, -0.25, 1], [-0.18, -0.25, 1]);
  const fingers: Vec3 = [-Math.cos(rad(pedalDeg)), 0, -Math.sin(rad(pedalDeg))];
  // A small change in wrist height compensates for forearm rotation.
  const left = end(pedalAt(pedalDeg, 0.142, 0.043 + 0.0012 * p), [0.91, 0.42, -0.17], fingers);
  const right = end(pedalAt(pedalDeg, -0.062, 0.0368 + 0.0036 * p), [0.91, 0.86, -0.17], fingers);
  return {
    ...pose(
      '뒤꿈치를 좌판에 두고 두 손으로 페달 조금 누르기',
      'rHand',
      ['glutes', 'back', 'core'],
      torso,
      [floor, raised],
      [left, right],
    ),
    pedalDeg,
  };
}

export const chairLessonTracks = {
  'world-chair-chair-hamstring-stretch-2': { draw: heelOnSeat, timing: ['prep'] },
} satisfies Record<string, LessonTrack>;
