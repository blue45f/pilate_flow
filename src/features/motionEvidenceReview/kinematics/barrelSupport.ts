import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  bodyFrame,
  ease,
  end,
  longArm,
  longLeg,
  mix,
  plus,
  pose,
  rad,
  sagittalLeg,
  scale,
  spine,
  symmetric,
  type Pair,
  type Pose,
  type Track,
} from './pose';
import { plantedFeet, xz } from './ground';
import { ladder, rungX } from './barrel';

// The ladder anchors the feet through both arcs. Layout holds the spine in
// line; the layback follows the crown before opening the shoulders.
export function layback(t: number, action: 'layback' | 'layout' | 'ring'): Pose {
  const straight = action !== 'layback';
  const ring = action === 'ring';
  const p = ease(t);
  const a = rad(straight ? 36 + 49 * p : 7 + 95 * p);
  const pelvis: Vec3 = [-0.163, 0, 0.966];
  const chest = plus(pelvis, [-0.427 * Math.sin(a), 0, 0.427 * Math.cos(a)]);
  const torso = spine(
    pelvis,
    chest,
    [Math.cos(a), 0, Math.sin(a)],
    plus(mix(pelvis, chest, 0.5), [0, 0, straight ? 0 : 0.144 * p]),
  );
  const sweep = Math.PI * ease(t, 0.13, 1);
  const axes: Vec3 = straight
    ? [-Math.sin(a), ring ? 0.28 : 0.13, Math.cos(a)]
    : [0.87 * Math.cos(sweep), 0.187 + 0.72 * Math.sin(sweep), 0.195 + 0.172 * Math.cos(sweep)];
  const arms = symmetric(longArm(bodyFrame(torso).shoulder(1), axes, [0, 1, -0.25]));
  // A narrow stance on the same rung and a wider arm reach leave the
  // ring between the thighs in both the live and offline prop placement.
  const feet = ring
    ? symmetric(end([rungX(0.76) - 0.056, 0.084, 0.76], [0, 0.36, 1], [0.28, 0, 1]))
    : ladder;
  return pose(
    ring
      ? '발목을 봉에 걸고 허벅지 사이 링을 유지하며 뒤로 기울이기'
      : straight
        ? '발목을 봉에 걸고 팔부터 골반까지 길게 뻗어 뒤로 기울이기'
        : '봉에 발을 걸고 등을 곡면에 대며 양팔을 크게 펼치기',
    'chest',
    ['core', 'back', 'shoulders'],
    torso,
    feet,
    arms,
  );
}

function teaser(t: number): Pose {
  const p = ease(t);
  const angle = rad(5 + 54 * p);
  const pelvis: Vec3 = [-0.204, 0, 0.965];
  const chest = plus(pelvis, [-0.426 * Math.cos(angle), 0, 0.426 * Math.sin(angle)]);
  const torso = spine(
    pelvis,
    chest,
    [Math.sin(angle), 0, Math.cos(angle)],
    plus(mix(pelvis, chest, 0.5), [-0.054 * p, 0, -0.075 * p]),
  );
  const { hip, shoulder } = bodyFrame(torso);
  const legs = symmetric(sagittalLeg(hip(1), rad(16 + 35 * p), rad(-2.5)));
  const arms = symmetric(longArm(shoulder(1), plus(xz(rad(61 - 50 * p)), [0, .12, 0]), [0, 1, -.27]));
  return pose(
    '바렐 위에서 양팔을 앞으로 뻗으며 가슴과 다리를 함께 들어 올리기',
    'rFoot',
    ['core', 'quads'],
    torso,
    legs,
    arms,
  );
}

function corkscrew(t: number): Pose {
  const torso = spine([-0.427, 0, 0.96], [-0.002, 0, 0.923], [0, 0, 1], [-0.218, 0, 1.016]);
  const { hip } = bodyFrame(torso);
  const grip = symmetric(end([rungX(0.91), -0.168, 0.91], [0, -0.99, 0.32], [1, 0, -0.35]));
  // Both legs trace one loop. Their lateral spacing stays constant, unlike
  // hip circles where the legs separate and meet on the sagittal axis.
  const a = 1.862 * Math.PI * ease(t);
  const lower = rad(6 + 21 * (1 - Math.cos(a)));
  const axis: Vec3 = [-Math.sin(lower), 0.313 * Math.sin(a), Math.cos(lower)];
  const leg = (side: number) => longLeg(hip(side), axis, [Math.cos(lower), 0, Math.sin(lower)]);
  return pose(
    '양손으로 봉을 잡고 두 다리를 나란히 모아 원 그리기',
    'rFoot',
    ['core', 'obliques', 'adductors'],
    torso,
    [leg(-1), leg(1)],
    grip,
  );
}

// The shorter arch has a 0.21 m step, a 0.37 m crown and two handles.
// Keep it distinct from the 0.88 m ladder barrel in every phase.
function bridge(t: number): Pose {
  const p = ease(t);
  const chest: Vec3 = [-0.049, 0, 0.49];
  const a = rad(-19 + 24 * p);
  const pelvis = plus(chest, scale(xz(a), 0.429));
  const torso = spine(pelvis, chest, [-Math.sin(a), 0, Math.cos(a)]);
  const rail = symmetric(end([-0.094, 0.268, 0.18], [0.11, 1, -0.065], [-0.57, -0.031, -0.78]));
  return {
    ...pose(
      '윗등을 아크에 대고 두 발로 바닥을 밀어 골반 들기',
      'pelvis',
      ['glutes', 'back', 'core'],
      torso,
      plantedFeet(0.791, 0),
      rail,
    ),
    isSpineCorrector: true,
  };
}

function sideBend(t: number): Pose {
  const p = ease(t);
  const a = rad(21 + 45 * p);
  const pelvis: Vec3 = [0.196, 0, 0.397];
  const chest = plus(pelvis, [-0.421 * Math.cos(a), 0, 0.421 * Math.sin(a)]);
  const torso = spine(
    pelvis,
    chest,
    [0, -1, 0],
    plus(mix(pelvis, chest, 0.5), [0, 0, 0.058 * (1 - p)]),
    [0, 0, 1],
  );
  const feet: Pair = [
    end([0.897, 0.025, 0.055], [0, -1, 0.614], [0.3, -1, -0.18]),
    end([0.864, -0.102, 0.14], [0, -1, 0.15], [0.34, -1, -0.21]),
  ];
  const { shoulder, up } = bodyFrame(torso);
  const reach = (side: number) => longArm(shoulder(side), [0, -1, 0.074], up);
  return {
    ...pose(
      '골반을 홈에 대고 두 팔을 앞으로 뻗어 옆으로 상체 들기',
      'chest',
      ['obliques', 'core'],
      torso,
      feet,
      [reach(-1), reach(1)],
    ),
    isSpineCorrector: true,
  };
}

function mermaid(t: number): Pose {
  const p = ease(t);
  const a = rad(4 + 49 * p);
  const pelvis: Vec3 = [0.216, -0.039, 0.311];
  const chest = plus(pelvis, [-0.423 * Math.sin(a), 0, 0.423 * Math.cos(a)]);
  const torso = spine(
    pelvis,
    chest,
    [0, -1, 0],
    plus(mix(pelvis, chest, 0.5), [0.044 * p, 0, 0.045 * p]),
    [1, 0, 0],
  );
  const feet: Pair = [
    end([0.139, -0.59, 0.061], [0, -0.34, 1], [0, -1, -0.21]),
    end([0.316, -0.59, 0.061], [0, -0.34, 1], [0, -1, -0.21]),
  ];
  const arms: Pair = [
    end([-0.309, -0.203, 0.377], [-1, 0.25, -0.051], [-0.39, -0.83, -0.47]),
    longArm(bodyFrame(torso).shoulder(1), xz(rad(54 + 93 * p)), [0, 0.91, 0.07]),
  ];
  return {
    ...pose(
      '홈에 앉아 한 손은 아크에 짚고 반대쪽 팔을 귀 옆으로 길게 뻗기',
      'rHand',
      ['obliques', 'shoulders'],
      torso,
      feet,
      arms,
    ),
    isSpineCorrector: true,
  };
}

function hundred(t: number): Pose {
  const torso = spine([0.154, 0, 0.311], [-0.231, 0, 0.49], [0.42, 0, 1], [-0.065, 0, 0.522]);
  const { hip, shoulder } = bodyFrame(torso);
  const legs = symmetric(sagittalLeg(hip(1), rad(45), rad(-2)));
  const pulse = Math.sin(4.5 * Math.PI * t ** 1.115) ** 2;
  const arms = symmetric(longArm(shoulder(1), [1, 0.157, -0.071 + 0.167 * pulse], [0, 1, -0.12]));
  return {
    ...pose(
      '윗등을 아크에 기대고 다리를 사선으로 뻗어 양팔을 짧게 펌핑하기',
      'rHand',
      ['core', 'shoulders', 'quads'],
      torso,
      legs,
      arms,
    ),
    isSpineCorrector: true,
  };
}

export const barrelSupportTracks = {
  'world-barrel-barrel-layback-stretch': (t) => layback(t, 'layback'),
  'world-barrel-barrel-teaser': teaser,
  'world-barrel-barrel-corkscrew': corkscrew,
  'world-barrel-spine-corrector-shoulder-bridge': bridge,
  'world-barrel-spine-corrector-side-situp': sideBend,
  'world-barrel-spine-corrector-mermaid': mermaid,
  'world-barrel-arc-barrel-hundred': hundred,
  'world-barrel-barrel-layout-extension': (t) => layback(t, 'layout'),
} satisfies Record<string, Track>;
