import type { Vec3 } from '../../../data/universal3dExerciseRigs';
import {
  bodyFrame,
  ease,
  longArm,
  plus,
  pose,
  rad,
  scale,
  spine,
  type Pair,
  type Pose,
} from './pose';

type BoxArc = 'flat' | 'side' | 'twist' | 'around';
const boxLabels = {
  flat: '등 길이를 지키며 골반에서 뒤로 기울이기',
  side: '양쪽 좌골을 누르고 옆으로 길게 기울이기',
  twist: '가슴을 먼저 돌린 뒤 사선 뒤로 뻗기',
  around: '등을 둥글게 말아 옆과 뒤를 잇는 큰 원 그리기',
};

export function shortBox(t: number, pelvis: Vec3, feet: Pair, action: BoxArc): Pose {
  const p = ease(t);
  const a = 1.81 * Math.PI * p;
  const turn = action === 'twist' ? rad(42 * ease(t, 0, 0.63)) : 0;
  const lean =
    action === 'flat' ? rad(43 * p) : action === 'twist' ? rad(34 * ease(t, 0.38, 1)) : 0;
  let x = -0.43 * Math.sin(lean) * Math.cos(turn);
  let y = action === 'side' ? 0.208 * p : -0.43 * Math.sin(lean) * Math.sin(turn);
  if (action === 'around') {
    x = -0.135 * (1 - Math.cos(a));
    y = 0.203 * Math.sin(a);
  }
  const height = Math.sqrt(0.43 ** 2 - x ** 2 - y ** 2);
  const mid = plus(pelvis, [
    x * 0.46 - (action === 'around' ? 0.08 : 0.008),
    y * 0.36,
    height * 0.53,
  ]);
  const torso = spine(
    pelvis,
    plus(pelvis, [x, y, height]),
    [Math.cos(turn), Math.sin(turn), 0],
    mid,
    [0, 1, 0],
  );
  const { up, right, front, shoulder } = bodyFrame(torso);
  const hand = (s: number) =>
    longArm(shoulder(s), plus(up, scale(front, 0.18)), plus(scale(right, s), scale(front, -0.31)));
  return pose(
    boxLabels[action],
    action === 'twist' ? 'rHand' : 'chest',
    action === 'flat' ? ['core', 'back'] : ['obliques', 'core'],
    torso,
    feet,
    [hand(-1), hand(1)],
  );
}
