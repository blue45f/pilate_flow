import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../completePilatesSpecialtyRepertoire';
import { hasSeparateReturnPath, type Vec3 } from '../universal3dExerciseRigs';
import { resolveStudio3DBody } from '../../utils/realtimeStudio3dEngine';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { minus, plus, scale, unit } from '../../features/motionEvidenceReview/kinematics/pose';
import { isSideSupportCorrection } from './sideSupport';
import {
  isSeatedSupportCorrection,
  sampleSeatedSupportCorrection,
  hasSeatedSupportReturnPath,
  type SeatedSupportCorrectionId,
} from './seatedSupport';

const crab = 'world-mat-crab';
const pretzel = 'world-mat-fusion-barre-mat-pretzel-glute';
const shinbox = 'world-mat-fusion-mobility-9090-shinbox-lift';
const lunge = 'world-mat-fusion-mobility-worlds-greatest-stretch';
const pigeon = 'world-mat-fusion-mobility-pigeon-hip-release';
const sword = 'world-reformer-seated-draw-a-sword';
const hug = 'world-reformer-seated-hug-a-tree';
const circle = 'expanded-reformer-arm-circles--var-one-arm';
const massage = 'world-reformer-reformer-stomach-massage-flat--var-miniball';
const ids = [
  crab,
  `${crab}--var-circle`,
  `${crab}--var-prep`,
  pretzel,
  `${pretzel}--var-rotation`,
  `${pretzel}--var-pulse`,
  `${pretzel}--var-prep`,
  shinbox,
  `${shinbox}--var-prep`,
  lunge,
  pigeon,
  sword,
  `${sword}--var-circle`,
  `${sword}--var-pulse`,
  `${sword}--var-hold`,
  `${hug}--var-circle`,
  `${hug}--var-rotation`,
  `${hug}--var-one-arm`,
  circle,
  massage,
] as const satisfies readonly SeatedSupportCorrectionId[];
const separate = new Set([
  crab,
  pretzel,
  `${pretzel}--var-rotation`,
  `${pretzel}--var-pulse`,
  lunge,
  circle,
]);
const steps = Array.from({ length: 81 }, (_, i) => i / 80);
const sides = ['l', 'r'] as const;
const exercise = (id: SeatedSupportCorrectionId) => ALL_INTERNALIZED_BY_ID.get(id)!;
const frame = (id: SeatedSupportCorrectionId, t: number, back = false) =>
  sampleStudio3DMotionRig(exercise(id), t, back);
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const distance = (a: Vec3, b: Vec3) => Math.hypot(...minus(a, b));
const overPad = (point: Vec3, x: number) => minus(point, [x, 0, 0]);

describe('매트와 리포머의 접점 보정', () => {
  it('새로 확인한 20개만 선택하고 편집된 동작과 옆으로 누운 시범은 분리한다', () => {
    const known = Array.from(ALL_INTERNALIZED_BY_ID.keys()).filter(isSeatedSupportCorrection);
    expect(known.sort()).toEqual([...ids].sort());
    expect(known.some(isSideSupportCorrection)).toBe(false);
    expect(isSeatedSupportCorrection('toString')).toBe(false);
    expect(isSeatedSupportCorrection(`${sword}--var-custom`)).toBe(false);
    for (const id of ids) {
      const item = exercise(id);
      expect(
        sampleSeatedSupportCorrection({ ...item, props: ['foam-roller'] }, 0.42),
      ).toBeUndefined();
      expect(
        sampleSeatedSupportCorrection({ ...item, bodyPosition: 'standing' }, 0.42),
      ).toBeUndefined();
      expect(
        sampleSeatedSupportCorrection({ ...item, parentArchetypeId: 'custom' }, 0.42),
      ).toBeUndefined();
      expect(hasSeatedSupportReturnPath({ ...item, bodyPosition: 'standing' })).toBe(false);
    }
    expect(
      sampleSeatedSupportCorrection({ ...exercise(massage), footbar: 'down' }, 0.5),
    ).toBeUndefined();
  });

  it.each(ids)('%s의 시작과 정점에서 방향을 바꿔도 팔과 다리가 이어진다', (id) => {
    const item = exercise(id);
    const start = frame(id, 0);
    const peak = frame(id, 1);
    expect(start.rigId).toBe(id);
    expect(start.surfaceAligned).toBe(true);
    expect(start.rigScope).toBe('procedural-3d-synthesis');
    expect(frame(id, Number.NaN)).toEqual(start);
    expect(frame(id, 0, true)).toEqual(start);
    expect(frame(id, 1, true)).toEqual(peak);
    expect(sampleSeatedSupportCorrection(item, 0, true)).toEqual(start);
    expect(sampleSeatedSupportCorrection(item, 1, true)).toEqual(peak);
    expect(hasSeatedSupportReturnPath(item)).toBe(separate.has(id));
    expect(hasSeparateReturnPath(item)).toBe(separate.has(id));
    expect(frame(id, 0.573, true)).toEqual(sampleSeatedSupportCorrection(item, 0.573, true));
    expect(frame(id, 0.42)).toEqual(sampleSeatedSupportCorrection(item, 0.42));
    if (separate.has(id)) expect(frame(id, 0.61, true)).not.toEqual(frame(id, 0.61));
    else expect(frame(id, 0.61, true)).toEqual(frame(id, 0.61));
    let error = 0,
      step = 0,
      minReach = 1,
      minWrist = 1;
    let previous = resolveStudio3DBody(start);
    for (let i = 0; i <= 400; i++) {
      const r = frame(id, 1 - Math.abs(1 - i / 200), i > 200);
      const b = resolveStudio3DBody(r);
      for (const side of sides) {
        const wrist = b[`${side}Wr`],
          elbow = b[`${side}Elb`];
        const hip = b[`${side}Hip`],
          knee = b[`${side}Knee`],
          ankle = b[`${side}Ankle`];
        error = Math.max(
          error,
          distance(wrist, r[`${side}Hand`]),
          distance(ankle, r[`${side}Foot`]),
          Math.abs(distance(hip, knee) - 0.4),
          Math.abs(distance(knee, ankle) - 0.39),
        );
        minReach = Math.min(minReach, distance(wrist, b[`${side}Sh`]));
        minWrist = Math.min(minWrist, dot(unit(minus(wrist, elbow)), r[`${side}HandForward`]!));
        for (const point of ['Elb', 'Wr', 'Ankle', 'Knee'] as const) {
          const key = `${side}${point}` as const;
          step = Math.max(step, distance(b[key], previous[key]));
        }
      }
      previous = b;
    }
    expect(error).toBeLessThan(0.00001);
    expect(step).toBeLessThan(0.036);
    expect(minReach).toBeGreaterThan(0.21);
    expect(minWrist).toBeGreaterThan(Math.cos((85 * Math.PI) / 180));
  });

  it('크랩은 어깨뼈 쪽에서 발목을 바꾸고 준비와 링 연습은 앉은 채 교차한다', () => {
    const start = frame(crab, 0),
      peak = frame(crab, 1);
    expect(start.rFoot[2]).toBeGreaterThan(start.lFoot[2] + 0.09);
    // Match the back contact of the existing rolling guide without loading the neck.
    const rolling = ALL_INTERNALIZED_BY_ID.get('crawled-mat-rolling-like-a-ball')!;
    expect(peak.pelvis).toEqual(sampleStudio3DMotionRig(rolling, 1).pelvis);
    expect(peak.pelvis[2] - start.pelvis[2]).toBeCloseTo(0.093, 3);
    const crossed = frame(crab, 0.42, true);
    expect(crossed.rFoot[2]).toBeLessThan(crossed.lFoot[2]);
    for (const id of [`${crab}--var-prep`, `${crab}--var-circle`] as const) {
      const setup = frame(id, 0);
      expect(setup.rFoot[2]).toBeGreaterThan(setup.lFoot[2]);
      expect(frame(id, 1).rFoot[2]).toBeLessThan(frame(id, 1).lFoot[2]);
      for (const t of steps) {
        const r = frame(id, t);
        expect(r.pelvis).toEqual(setup.pelvis);
        expect(r.chest).toEqual(setup.chest);
        expect(distance(r.lFoot, r.rFoot)).toBeGreaterThan(0.13);
        if (r.propPlacement === 'knees') {
          const b = resolveStudio3DBody(r);
          expect(distance(b.lKnee, b.rKnee)).toBeCloseTo(0.354, 5);
        }
      }
    }
    expect(frame(`${crab}--var-circle`, 0.42).propPlacement).toBe('knees');
    expect(frame(`${crab}--var-prep`, 0.42).propPlacement).toBeUndefined();
  });

  it('프레첼은 뒷무릎과 발목이 같은 만큼 오르고 90/90은 두 정강이를 딛고 일어난다', () => {
    const seat = frame(pretzel, 0),
      b = resolveStudio3DBody(seat);
    const rest = frame(shinbox, 0),
      base = resolveStudio3DBody(rest);
    for (const t of steps)
      for (const back of [false, true]) {
        const r = frame(pretzel, t, back),
          g = resolveStudio3DBody(r);
        expect(r.lHand).toEqual(seat.lHand);
        expect(r.rHand).toEqual(seat.rHand);
        expect(r.pelvis).toEqual(seat.pelvis);
        expect(g.rKnee[2] - b.rKnee[2]).toBeCloseTo(r.rFoot[2] - seat.rFoot[2], 5);
        expect(distance(g.lKnee, b.lKnee)).toBeLessThan(0.0001);
        const h = frame(shinbox, t, back),
          leg = resolveStudio3DBody(h);
        for (const s of sides) {
          expect(distance(h[`${s}Foot`], rest[`${s}Foot`])).toBeLessThan(0.001);
          const knee = leg[`${s}Knee`],
            start = base[`${s}Knee`];
          expect(Math.hypot(knee[0] - start[0], knee[1] - start[1])).toBeLessThan(0.005);
        }
      }
    expect(frame(pretzel, 1).rFoot[2] - seat.rFoot[2]).toBeCloseTo(0.063, 5);
    expect(frame(pretzel, 0.64, true).rFoot[0]).toBeLessThan(seat.rFoot[0] - 0.04);
    expect(frame(shinbox, 1).pelvis[2] - rest.pelvis[2]).toBeGreaterThan(0.2);
    expect(frame(shinbox, 1).pelvis[0] - rest.pelvis[0]).toBeGreaterThan(0.1);
  });

  it('런지는 팔꿈치를 먼저 내리고 가슴을 열고 손을 짚은 뒤 골반을 뒤로 보낸다', () => {
    const s = frame(lunge, 0),
      peak = frame(lunge, 1);
    const start = resolveStudio3DBody(s);
    const low = resolveStudio3DBody(frame(lunge, 0.3));
    expect(low.rElb[2]).toBeLessThan(start.rElb[2] - 0.07);
    expect(peak.rHand[2] - s.rHand[2]).toBeGreaterThan(0.9);
    expect(peak.antHint[1]).toBeGreaterThan(0.8);
    expect(frame(lunge, 0.235, true).pelvis[0]).toBeLessThan(s.pelvis[0] - 0.09);
    for (const t of steps)
      for (const back of [false, true]) {
        const r = frame(lunge, t, back);
        expect(r.lFoot).toEqual(s.lFoot);
        expect(r.rFoot).toEqual(s.rFoot);
        expect(r.lHand).toEqual(s.lHand);
        expect(distance(resolveStudio3DBody(r).lKnee, start.lKnee)).toBeLessThan(0.0001);
        if (back && t < 0.47) expect(distance(s.rHand, r.rHand)).toBeLessThan(0.0001);
      }
  });

  it('피전은 한쪽 무릎만 앞에 접고 네 접점을 유지한 채 몸통을 기울인다', () => {
    const s = frame(pigeon, 0),
      end = frame(pigeon, 1);
    expect(s.lFoot[0]).toBeLessThan(resolveStudio3DBody(s).lKnee[0] - 0.19);
    expect(s.rFoot[0]).toBeLessThan(s.pelvis[0] - 0.75);
    expect(end.chest[2]).toBeLessThan(s.chest[2] - 0.08);
    for (const t of steps) {
      const r = frame(pigeon, t);
      for (const key of ['pelvis', 'lHand', 'rHand', 'lFoot', 'rFoot'] as const)
        expect(r[key]).toEqual(s[key]);
    }
  });

  it('한 손만 고리를 잡은 세 시범에서 줄 길이와 반대 손의 캐리지 기준 위치가 일정하다', () => {
    for (const id of [sword, circle, `${hug}--var-one-arm`] as const) {
      const s = frame(id, 0);
      const rope = (r: typeof s) =>
        r.carriageX! + distance(r.rHand, [-1.095, Math.sign(s.rHand[1]) * 0.275, 0.64]);
      for (const t of steps)
        for (const back of [false, true]) {
          const r = frame(id, t, back);
          expect(r.ropeToHand).toBe('right');
          expect(r.ropeToHands).toBeFalsy();
          expect(rope(r)).toBeCloseTo(rope(s), 5);
          expect(
            distance(overPad(r.lHand, r.carriageX!), overPad(s.lHand, s.carriageX!)),
          ).toBeLessThan(0.0001);
        }
    }
    expect(frame(circle, 0.5, true).rHand[1] - frame(circle, 0.5).rHand[1]).toBeGreaterThan(0.42);
    expect(frame(sword, 1).rHand[2] - frame(sword, 0).rHand[2]).toBeGreaterThan(0.4);
  });

  it('양손 링은 줄을 동시에 당기지 않고 미니볼은 무릎 사이에 둔 채 앞꿈치와 어깨받침 접촉을 유지한다', () => {
    for (const t of steps) {
      for (const id of [`${sword}--var-circle`, `${hug}--var-circle`] as const) {
        const ring = frame(id, t);
        expect(ring.propPlacement).toBe('hands');
        expect(ring.ropeToHands || ring.ropeToHand).toBeFalsy();
        expect(distance(ring.lHand, ring.rHand)).toBeCloseTo(0.3, 5);
      }
      const ball = frame(massage, t),
        b = resolveStudio3DBody(ball);
      expect(ball.propPlacement).toBe('knees');
      expect(distance(b.lKnee, b.rKnee)).toBeCloseTo(0.276, 5);
      for (const s of sides) {
        const sign = s === 'l' ? -1 : 1;
        const toe = plus(ball[`${s}Foot`], scale(ball[`${s}FootForward`]!, 0.14));
        expect(distance(toe, [0.792, sign * 0.128, 0.575])).toBeLessThan(0.0001);
        const hand = overPad(ball[`${s}Hand`], ball.carriageX!);
        expect(distance(hand, [-0.186, sign * 0.138, 0.566])).toBeLessThan(0.0001);
      }
    }
  });
});
