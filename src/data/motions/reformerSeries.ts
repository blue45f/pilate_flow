import type { Vec3 } from '../universal3dExerciseRigs';
import {
  bentArm, bentLeg, blend, bodyFrame, ease, end, longArm, longLeg, mix, plus, pose, rad,
  scale, spine, symmetric, type Pair, type Pose,
} from '../../features/motionEvidenceReview/kinematics/pose';
import { withStraps } from '../../features/motionEvidenceReview/kinematics/reformer';
import { PAD } from '../../features/motionEvidenceReview/kinematics/reformerFeet';
import { upright } from '../../features/motionEvidenceReview/kinematics/springArms';
import { climbTree } from './standingLadder';

const kneeling = upright(0.278, PAD, 1, true);
const seated = upright(0.026, PAD, 1, false);

// The return arc opens laterally. Both arcs use the same reference loop
// length at the start so a seek across the apex cannot move the carriage.
function highCircle(lateral: boolean) {
  return withStraps((t) => {
    const { torso, feet } = kneeling;
    const p = ease(t);
    const a = rad(blend(-70, 73, p));
    const open = lateral ? 1.395 * Math.sin(Math.PI * p) ** 2 : 0;
    const reach: Vec3 = [
      Math.cos(a) * Math.cos(open), 0.129 + Math.cos(a) * Math.sin(open), Math.sin(a),
    ];
    const hand = longArm(bodyFrame(torso).shoulder(1), reach, [-0.68, 0.52, -0.179]);
    return pose('무릎을 고정하고 양팔을 앞으로 들어 옆으로 크게 열기',
      'rHand', ['core', 'shoulders', 'back'], torso, feet, symmetric(hand));
  }, false, 0.104);
}
const circleFront = highCircle(false);
const circleSide = highCircle(true);

// The two forearm vectors stay perpendicular during the initial flat-back
// hinge. Around the sweep the hands travel to the sides of the legs.
function rowing(back: boolean) {
  return withStraps((t) => {
    const lean = back ? 0 : Math.sin(Math.PI * ease(t, 0, 0.91)) ** 2;
    const forward = back ? Math.sin(Math.PI * ease(t, 0.2, 1)) ** 2 : 0;
    const angle = rad(25 * lean - 41 * forward);
    const up: Vec3 = [Math.sin(angle), 0, Math.cos(angle)];
    const front: Vec3 = [-up[2], 0, up[0]];
    const pelvis: Vec3 = [0.34, 0, PAD + 0.108];
    const torso = spine(pelvis, plus(pelvis, scale(up, 0.427)), front,
      plus(pelvis, plus(scale(up, 0.215), [0.042 * forward, 0, 0])));
    const { shoulder, hip } = bodyFrame(torso);
    const extend = back ? ease(t, 0.01, 0.35) : ease(t, 0.48, 0.99);
    const sweep = back ? Math.PI * Math.sin(Math.PI * Math.max(0, (t - 0.22) / 0.78)) ** 2 : 0;
    const reach: Vec3 = [-Math.cos(sweep), -0.108 - Math.sin(sweep), -0.19 * forward + 0.12];
    const upper = mix(plus(front, [0, -0.125, 0]), reach, extend);
    const lower = mix(up, plus(reach, [0, 0.082, 0.283]), extend);
    const hand = bentArm(shoulder(1), upper, lower, lower);
    const foot = longLeg(hip(1), [-1, 0.021, -0.052], [0, -0.107, 1], [-0.15, 0, 1]);
    return pose('팔꿈치를 굽힌 채 뒤로 기울였다가 상체를 세우고 팔로 크게 원 그리기',
      'rHand', ['core', 'back', 'shoulders'], torso, symmetric(foot), symmetric(hand));
  }, false, 0.048);
}
const rowOut = rowing(false);
const rowIn = rowing(true);

const shave = withStraps((t) => {
  const { torso, feet } = seated;
  const p = ease(t);
  const { shoulder } = bodyFrame(torso);
  const reach = mix([-0.141, 0.001, 0.286], [0.193, -0.078, 0.48], p);
  const hand = end(plus(shoulder(1), reach), [0.34, 1, -0.36], [0.42, -0.39, 1]);
  return pose('머리 뒤에서 양팔을 비스듬히 펴고 천천히 다시 굽히기',
    'rHand', ['shoulders', 'back', 'core'], torso, feet, symmetric(hand));
}, false, 0.158);

const sideStrap = withStraps((t) => {
  const torso = spine([0.195, 0.022, PAD + 0.157], [-0.23, 0.022, PAD + 0.192], [0, -1, 0]);
  const { hip, shoulder } = bodyFrame(torso);
  const a = rad(blend(42, 9, ease(t)));
  const lower = bentLeg(hip(-1), [0.83, -0.56, 0], [0.32, 0.95, -0.027], [0.62, 0.79, -0.04]);
  const upper = longLeg(hip(1), [Math.cos(a), -Math.sin(a), 0.078], [-0.35, -1, 0.14]);
  const arms: Pair = [
    longArm(shoulder(-1), [-0.96, -0.42, 0.006], [0.13, -1, 0.11], [-1, -0.16, 0]),
    end([-0.096, -0.221, PAD + 0.034], [-0.23, -1, 0.163], [1, 0.04, 0]),
  ];
  return { ...pose('아래쪽 다리를 접고 위쪽 발에만 줄을 걸어 앞뒤로 길게 뻗기',
    'rFoot', ['glutes', 'core'], torso, [lower, upper], arms), supportZ: PAD, propPlacement: 'head' };
}, true, 0.019, 'right');

// Mid-height bar at x=.85 and z=.53. Anchor the front forefoot, not the
// ankle, at the bar. The rear heel follows the near edge of the block.
function frontSplit(t: number): Pose {
  const p = ease(t);
  const carriageX = 0.131 - 0.318 * p;
  const pelvis: Vec3 = [0.436 - 0.209 * p, 0, 1.058 - 0.138 * p];
  const tilt = rad(11 - 13 * p);
  const chest = plus(pelvis, [0.426 * Math.cos(tilt), 0, -0.426 * Math.sin(tilt)]);
  const torso = spine(pelvis, chest, [-Math.sin(tilt), 0, -Math.cos(tilt)]);
  const feet: Pair = [
    end([0.738, -0.061, 0.607], [0.98, 0.086, 0.55], [1, 0, -0.196]),
    end([carriageX - 0.108, 0.123, 0.486], [0.8, 0.25, -0.83], [0.57, 0.81, -0.28]),
  ];
  const arms = symmetric(end([0.85, 0.23, 0.53], [-0.55, 0.62, 0.03], [1, 0, -0.35]));
  return { ...pose('양손과 앞발은 바에 두고 뒷발로 판을 천천히 밀기',
    'rFoot', ['quads', 'glutes', 'core'], torso, feet, arms), carriageX, lGrip: 'bar', rGrip: 'bar' };
}

function russianSplit(t: number): Pose {
  const p = ease(t);
  const carriageX = 0.132 - 0.304 * p;
  const pelvis: Vec3 = [0.339 - 0.183 * p, 0, 1.04 - 0.11 * p];
  const torso = spine(pelvis, plus(pelvis, [-0.049, 0, 0.425]), [-1, 0, -0.13]);
  const feet: Pair = [
    end([carriageX - 0.099, 0.083, PAD + 0.073], [-1, 0.167, 0.5], [-1, 0.08, -0.13]),
    end([0.781, -0.189, 0.557], [-0.77, -0.2, -0.94], [0.26, -1, -0.04]),
  ];
  const arms = symmetric(longArm(bodyFrame(torso).shoulder(1), [-0.127, -1, 0.018], [1, 0, -0.45]));
  return { ...pose('뒷발을 바에 대고 두 팔을 벌려 앞발로 판을 밀기',
    'lFoot', ['glutes', 'quads', 'core'], torso, feet, arms), carriageX };
}

export const reformerSeries = {
  'expanded-reformer-arm-circles': (t, back) => (back ? circleSide : circleFront)(t),
  'expanded-reformer-rowing-90': (t, back) => (back ? rowIn : rowOut)(t),
  'crawled-reformer-shortbox-tree': (t) => ({
    ...climbTree(t, true), withShortbox: true, carriageX: 0.082,
  }),
  'expanded-reformer-rowing-shave': shave,
  'ex-lower-04': sideStrap,
  'crawled-reformer-front-splits': frontSplit,
  'crawled-reformer-russian-splits': russianSplit,
} satisfies Record<string, (t: number, returning: boolean) => Pose>;
