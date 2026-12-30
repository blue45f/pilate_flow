import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  bentArm,
  blend,
  bodyFrame,
  ease,
  end,
  longArm,
  mix,
  plus,
  rad,
  spine,
  symmetric,
  type Pair,
  type Spine,
} from './pose';

export function upright(x: number, top: number, direction: 1 | -1, kneeling: boolean) {
  const height = top + (kneeling ? 0.45 : 0.098);
  const torso = spine([x, 0, height], [x, 0, height + 0.43], [direction, 0, 0]);
  const feet = kneeling
    ? symmetric(
        end(
          [x - direction * 0.39, direction * 0.097, top + 0.061],
          [direction * 0.05, direction * 0.05, -1],
          [-direction, direction * 0.61, -0.21],
        ),
      )
    : symmetric(
        end(
          [x + direction * 0.367, direction * 0.052, top + 0.064],
          [0, direction, 0.41],
          [direction, -direction * 0.06, -0.2],
        ),
      );
  return { torso, feet };
}

type ArmMotion = 'row' | 'expansion' | 'reverse' | 'curl' | 'triceps' | 'hug' | 'salute' | 'offer';

export const armLabels = {
  row: '앉은키를 지키며 양팔꿈치를 뒤로 당기기',
  expansion: '팔을 길게 펴고 양옆을 지나 허벅지 뒤로 당기기',
  reverse: '두 팔을 몸 옆에서 어깨 높이로 밀어 올리기',
  curl: '팔꿈치 높이를 지키고 손을 이마 쪽으로 당기기',
  triceps: '위팔을 옆구리에 두고 팔꿈치 펴기',
  hug: '팔꿈치의 둥근 선을 유지하며 양팔로 감싸기',
  salute: '이마 앞에 모은 양손을 사선 위로 뻗기',
  offer: '손바닥을 위로 향해 내밀고 양옆으로 열기',
};

// Directions are relative to an upright torso. Turning towards the tower
// reverses X and Y together, keeping elbows on the outside of the handles.
export function springArms(torso: Spine, action: ArmMotion, t: number): Pair {
  const { shoulder, front } = bodyFrame(torso);
  const d = Math.sign(front[0]);
  const sh = shoulder(1);
  const axis = (x: number, y: number, z: number): Vec3 => [x * d, y * d, z];
  const p = ease(t);
  switch (action) {
    case 'row': {
      const elbow = rad(-20 - 97 * p);
      const a = axis(Math.cos(elbow), 0.13 + 0.62 * p, Math.sin(elbow));
      const b = axis(1, -0.26 * p, 0.09);
      return symmetric(bentArm(sh, a, b, b));
    }
    case 'expansion':
    case 'reverse': {
      const a = action === 'expansion' ? rad(-40 - 71 * p) : rad(-99 + 96 * p);
      return symmetric(longArm(sh, axis(Math.cos(a), 0.112, Math.sin(a)), axis(-1, 0.71, 0.07)));
    }
    case 'curl': {
      const angle = rad(18 + 114 * p);
      const lower = axis(Math.cos(angle), -0.19, Math.sin(angle));
      return symmetric(bentArm(sh, axis(1, 0.075, 0), lower, lower));
    }
    case 'triceps': {
      const a = rad(-4 - 72 * p);
      const lower = axis(Math.cos(a), 0.08, Math.sin(a));
      return symmetric(bentArm(sh, axis(-0.12, 0.18, -1), lower, lower));
    }
    case 'hug': {
      const a = rad(75 - 79 * p);
      const upper = axis(Math.cos(a + 0.37), Math.sin(a + 0.37), -0.19);
      const lower = axis(Math.cos(a - 0.42), Math.sin(a - 0.42), 0.132);
      return symmetric(bentArm(sh, upper, lower, lower));
    }
    case 'salute': {
      const to = mix(axis(0.191, -0.058, 0.194), axis(0.383, -0.094, 0.348), p);
      return symmetric(end(plus(sh, to), axis(0.12, 1, -0.38), axis(0.6, -0.68, 0.58)));
    }
    case 'offer': {
      const sweep = rad(68 * ease(t, 0.6, 1));
      const lift = ease(t, 0, 0.59);
      const lower = axis(Math.cos(sweep), Math.sin(sweep) - 0.16, 0.23);
      const upper = axis(Math.cos(sweep) * lift, Math.sin(sweep) + 0.16, -1 + 0.86 * lift);
      return symmetric(bentArm(sh, upper, lower, lower));
    }
  }
}

export function supineArmArc(torso: Spine, t: number): Pair {
  // Press down first, open laterally and come back overhead. The plane of
  // elbow flexion turns with the circular path instead of flipping at the top.
  const arc = rad(91 * Math.sin(0.91 * Math.PI * ease(t)));
  const sweep = Math.PI * 0.5 * ease(t, 0.42, 0.84);
  const dir: Vec3 = [
    Math.sin(arc) * Math.cos(sweep),
    0.156 + Math.sin(arc) * Math.sin(sweep),
    Math.cos(arc),
  ];
  return symmetric(
    longArm(bodyFrame(torso).shoulder(1), dir, [-Math.sin(sweep), Math.cos(sweep), 0]),
  );
}

export function boxing(torso: Spine, p: number): Pair {
  const { shoulder } = bodyFrame(torso);
  const hand = (side: number, u: number) => {
    const travel = blend(0.167, 0.526, u);
    return end(
      plus(shoulder(side), [travel, side * (0.024 - 0.061 * u), 0.055]),
      [-0.22, side * 0.49, -1],
      [1, 0, 0],
    );
  };
  return [hand(-1, 1 - p), hand(1, p)];
}
