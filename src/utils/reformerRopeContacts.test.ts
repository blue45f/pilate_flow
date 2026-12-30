import { expect, it } from 'vitest';
import type { Vec3 } from '../data/universal3dExerciseRigs';
import { archLoop, reformerRopes, verticalHandle } from './reformerRopeContacts';

const limbs = {
  lHand: [0, -0.2, 0.8],
  rHand: [0, 0.2, 0.8],
  lFoot: [0.6, -0.2, 0.55],
  rFoot: [0.6, 0.2, 0.55],
} as const;
const pulley: Vec3 = [-1.095, 0.275, 0.64];

it('손이나 발 하나에 끈을 걸 때만 별도 접점과 가까운 도르래를 쓴다', () => {
  const grip: Vec3 = [0.17, 0.15, 0.87];
  const arch: Vec3 = [0.58, -0.26, 0.56];
  const hand = reformerRopes({ ...limbs, ropeHandAnchor: grip, ropeToHand: 'left' }, 0.11);
  expect(hand[1]).toEqual({ pulley, end: grip, inHand: true, onFoot: false });
  expect(hand[0].inHand).toBe(false);
  const foot = reformerRopes({ ...limbs, ropeFootAnchor: arch, ropeToFoot: 'right' }, 0);
  expect(foot[0].end).toEqual(arch);
  expect(foot[1].onFoot).toBe(false);
  expect(
    reformerRopes({ ...limbs, ropeFootAnchor: arch, ropeToFeet: true }, 0).map((r) => r.end),
  ).toEqual([limbs.lFoot, limbs.rFoot]);
});

it('발고리와 줄의 접점은 발끝 방향에 수직이고 고리 위에 있다', () => {
  for (const forward of [[0, 0, 1], [0, -1, 0], [0.63, 0.41, 0.56], pulley] as const) {
    const loop = archLoop([0, 0, 0], pulley, forward)!;
    expect(Math.hypot(...loop.eye)).toBeCloseTo(0.0436, 8);
    expect(loop.eye.reduce((sum, v, i) => sum + v * forward[i], 0)).toBeCloseTo(0, 8);
  }
  expect(archLoop(limbs.lFoot, pulley, [0, 0, 0])).toBeUndefined();
});

it('한 손 고리는 줄이 손바닥 바깥에서 모이고 두 손 막대는 가운데에 연결된다', () => {
  const single = { ropeToHand: 'left', ropeHandAnchor: limbs.lHand, lGrip: 'post' } as const;
  const handle = verticalHandle(single, pulley)!;
  expect(handle.top[2] - handle.bottom[2]).toBeCloseTo(0.146);
  expect(handle.radius).toBe(0.019);
  expect(Math.hypot(...handle.eye.map((v, i) => v - limbs.lHand[i]))).toBeCloseTo(0.165);
  const both = verticalHandle({ ...single, rGrip: 'post' }, pulley)!;
  expect(both.top[2] - both.bottom[2]).toBeCloseTo(0.234);
  expect(both.eye).toEqual(limbs.lHand);
  expect(verticalHandle({ ...single, ropeToHand: 'right' }, pulley)).toBeUndefined();
  expect(verticalHandle({ ropeToHand: 'left', lGrip: 'post' }, pulley)).toBeUndefined();
});
