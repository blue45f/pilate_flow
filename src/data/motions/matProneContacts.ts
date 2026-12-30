import type { Vec3 } from '../universal3dExerciseRigs';
import { MAT_TOP, restingLeg } from '../../features/motionEvidenceReview/kinematics/ground';
import {
  bentArm,
  bodyFrame,
  ease,
  end,
  minus,
  plus,
  pose,
  rad,
  scale,
  spine,
  symmetric,
  type Pair,
  type Pose,
  type Spine,
} from '../../features/motionEvidenceReview/kinematics/pose';
import type { LessonTrack } from './lessonContacts';

function lowSwan(p: number) {
  const theta = rad(5.5 + 17 * p);
  return spine(
    [0.025, 0, 0.149],
    [0.025 - 0.424 * Math.cos(theta), 0, 0.149 + 0.424 * Math.sin(theta)],
    [-Math.sin(theta), 0, -Math.cos(theta)],
    [-0.187, 0, 0.157 + 0.037 * p],
  );
}
function proneBall(t: number): Pose {
  const p = ease(t);
  const torso = lowSwan(p);
  const x = -0.928 + 0.105 * p;
  const hands = symmetric(end([x + 0.088, -0.102, 0.22], [0.07, -1, -0.04], [-1, 0.094, -0.1]));
  return {
    ...pose(
      '미니볼을 몸 쪽으로 굴리며 가슴 길게 들기',
      'chest',
      ['back', 'shoulders'],
      torso,
      symmetric(restingLeg(bodyFrame(torso).hip(1))),
      hands,
    ),
    miniBallCenter: [x, 0, 0.113],
    palmSupportZ: 0.178,
  };
}

// Solve the elbow on a line tangent to the transverse roller. The
// contact point travels along the forearm, not along the wrist.
function forearms(torso: Spine, p: number, kneel: boolean) {
  const shoulder = bodyFrame(torso).shoulder(1);
  const angle = rad(kneel ? -41 + 21 * p : -6 * p);
  const d = kneel ? 0.177 - 0.056 * p : 0.145 - 0.063 * p;
  const spread = kneel ? 0.145 : 0.238;
  const span = Math.sqrt(1 - spread ** 2);
  const direction = (a: number): Vec3 => [-span * Math.cos(a), spread, span * Math.sin(a)];
  const reach = direction(angle);
  // Distance to the roller axis includes the changing thickness of the
  // forearm as the point of support rolls towards or away from the elbow.
  const radius = kneel
    ? 0.0993 + 0.0063 * p - 0.0035 * p * p
    : 0.0944 + 0.01065 * p + 0.0022 * p * p;
  const z = 0.113 + radius * Math.cos(angle) - d * reach[2];
  const y = kneel ? -0.217 : -0.244;
  const x = shoulder[0] - Math.sqrt(0.28 ** 2 - (z - shoulder[2]) ** 2 - (y - shoulder[1]) ** 2);
  const elbow: Vec3 = [x, y, z];
  const arm = (a: number) =>
    bentArm(shoulder, minus(elbow, shoulder), direction(a), direction(kneel ? a + rad(18) : a));
  // The guide's left sleeve is slightly thicker. Rotate the opposite
  // forearm around its elbow, keeping the shared roller axis fixed.
  const difference = kneel ? 0.00086 + 0.00205 * ease(p, 0, 0.72) : 0.0027;
  const arms: Pair = [symmetric(arm(angle))[0], arm(angle - Math.asin(difference / (d * span)))];
  const rollerCenter: Vec3 = [x + d * reach[0] - radius * Math.sin(angle), 0, 0.113];
  return { arms, rollerCenter };
}
function forearmSwan(t: number): Pose {
  const p = ease(t),
    torso = lowSwan(p);
  const { arms, rollerCenter } = forearms(torso, p, false);
  return {
    ...pose(
      '두 팔뚝으로 롤러를 당기며 윗등 펴기',
      'chest',
      ['back', 'shoulders'],
      torso,
      symmetric(restingLeg(bodyFrame(torso).hip(1))),
      arms,
    ),
    rollerCenter,
  };
}
function kneelingRoll(t: number): Pose {
  const p = ease(t),
    a = rad(55 + 14 * p);
  const axis: Vec3 = [-Math.sin(a), 0, Math.cos(a)];
  const knee: Vec3 = [0.461, 0, 0.0922 + 0.0036 * p * p];
  const pelvis = plus(knee, scale(axis, 0.4));
  const torso = spine(pelvis, plus(pelvis, scale(axis, 0.425)), [-Math.cos(a), 0, -Math.sin(a)]);
  const shin: Vec3 = [Math.cos(rad(8)), 0, Math.sin(rad(8))];
  const foot = end(
    plus(plus(knee, [0, -0.086, 0]), scale(shin, 0.39)),
    minus(scale(axis, -1), shin),
    [1, 0, -0.58],
  );
  const { arms, rollerCenter } = forearms(torso, p, true);
  return {
    ...pose(
      '두 무릎을 두고 몸과 롤러를 함께 앞으로 보내기',
      'chest',
      ['core', 'shoulders'],
      torso,
      symmetric(foot),
      arms,
    ),
    rollerCenter,
  };
}

// The guide rolls from the lower ribs onto the pelvis. Fit each tangent
// height to the skinned surface, blending the handoff over about 1 mm.
function ballSupportHeight(p: number) {
  const ribs = 0.6859 - 0.1639 * p + 0.365 * p * p - 0.4729 * p * p * p;
  const pelvis = 0.6564 - 0.0228 * p;
  return 0.5 * (ribs + pelvis + Math.hypot(ribs - pelvis, 0.0012));
}
function wideSwan(t: number, ball: boolean): Pose {
  const p = ease(t);
  const hip: Vec3 = ball ? [0.144, 0, ballSupportHeight(p)] : [0.069, 0, 0.3556 - 0.011 * p];
  const angle = rad(ball ? -11 + 29 * p : -2 + 18 * p);
  const torso = spine(
    hip,
    plus(hip, [-0.424 * Math.cos(angle), 0, 0.424 * Math.sin(angle)]),
    [-Math.sin(angle), 0, -Math.cos(angle)],
    plus(hip, [-0.206, 0, ball ? -0.01 + 0.067 * p : 0.03 * p]),
  );
  const ankle: Vec3 = ball ? [0.783, -0.179, 0.2429] : [0.834, -0.116, 0.2426];
  const legs = symmetric(end(ankle, [-0.08, ball ? -0.295 : 0, -1], [0.085, 0, -1]));
  const { shoulder, up, front } = bodyFrame(torso);
  const elbow = plus(plus(scale(up, -0.4), scale(front, 0.31 - 0.39 * p)), [0, -1, 0]);
  const hands = symmetric(bentArm(shoulder(1), elbow, plus(up, [0, -0.14, 0])));
  return {
    ...pose(
      ball
        ? '배를 짐볼에 기대고 팔을 W자로 열며 가슴 들기'
        : '발끝을 디디고 돔 위에서 팔을 W자로 열기',
      'chest',
      ['back', 'core', 'shoulders'],
      torso,
      legs,
      hands,
    ),
    ...(ball
      ? { fitnessBallCenter: [0, 0, 0.301] as Vec3 }
      : { bosuCenter: [0, 0, MAT_TOP] as Vec3 }),
  };
}

export const matProneTracks = {
  'world-mat-miniball-prone-swan-press': { draw: proneBall, timing: ['pulse'] },
  'world-mat-roller-prone-swan': { draw: forearmSwan },
  'world-mat-roller-kneeling-rollout': { draw: kneelingRoll, timing: ['prep'] },
  'world-mat-bosu-prone-extension': { draw: (t) => wideSwan(t, false), timing: ['prep'] },
  'world-mat-fitnessball-prone-swan': { draw: (t) => wideSwan(t, true), timing: ['hold'] },
} satisfies Record<string, LessonTrack>;
