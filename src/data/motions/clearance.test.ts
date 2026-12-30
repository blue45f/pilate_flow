import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../completePilatesSpecialtyRepertoire';
import { PHASE_3D_RAW_T, type Vec3 } from '../universal3dExerciseRigs';
import { resolveStudio3DBody } from '../../utils/realtimeStudio3dEngine';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { getStudioMotionTiming, sampleStudioMotionCycle } from '../../utils/studioMotionPlayback';
import {
  isClearanceCorrection,
  sampleClearanceCorrection,
  type ClearanceCorrectionId,
} from './clearance';

const ids = [
  'expanded-reformer-rowing-hug',
  'crawled-mat-rolling-like-a-ball',
  'crawled-reformer-stomach-massage-round',
  'crawled-reformer-side-arm-rotation',
  'expanded-reformer-rowing-hug--var-circle',
  'expanded-reformer-rowing-hug--var-hold',
  'expanded-reformer-rowing-hug--var-rotation',
  'crawled-mat-rolling-like-a-ball--var-miniball',
  'crawled-mat-rolling-like-a-ball--var-circle',
  'crawled-reformer-stomach-massage-round--var-toningball',
  'crawled-reformer-stomach-massage-round--var-rotation',
  'crawled-reformer-stomach-massage-round--var-prep',
  'crawled-reformer-side-arm-rotation--var-circle',
  'crawled-reformer-side-arm-rotation--var-pulse',
  'crawled-reformer-side-arm-rotation--var-hold',
] as const satisfies readonly ClearanceCorrectionId[];
const exercise = (id: ClearanceCorrectionId) => ALL_INTERNALIZED_BY_ID.get(id)!;
const frame = (id: ClearanceCorrectionId, t: number, returning = false) =>
  sampleStudio3DMotionRig(exercise(id), t, returning);
const sides = ['l', 'r'] as const;
const steps = Array.from({ length: 101 }, (_, i) => i / 100);
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const point = (a: Vec3, u: Vec3, t: number): Vec3 => [
  a[0] + u[0] * t,
  a[1] + u[1] * t,
  a[2] + u[2] * t,
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const distance = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
function segmentDistance(p: Vec3, a: Vec3, b: Vec3) {
  const v = sub(b, a);
  return distance(p, point(a, v, Math.min(1, Math.max(0, dot(v, sub(p, a)) / dot(v, v)))));
}

describe('앉은 자세에서 팔과 허벅지 사이 간격', () => {
  it('원형 4종과 변형 11종만 선택하고 기구나 소도구가 바뀐 편집본은 건드리지 않는다', () => {
    expect(ids.filter((id) => !id.includes('--'))).toHaveLength(4);
    for (const id of ids) {
      const base = exercise(id);
      expect(isClearanceCorrection(id)).toBe(true);
      expect(sampleClearanceCorrection({ ...base, bodyPosition: 'standing' }, 0.4)).toBeUndefined();
      expect(sampleClearanceCorrection({ ...base, props: ['foam-roller'] }, 0.4)).toBeUndefined();
      expect(
        sampleClearanceCorrection({ ...base, parentArchetypeId: 'edited' }, 0.4),
      ).toBeUndefined();
    }
    expect(
      sampleClearanceCorrection(
        { ...exercise('crawled-reformer-stomach-massage-round'), footbar: 'low' },
        1,
      ),
    ).toBeUndefined();
    for (const id of ['__proto__', 'toString', 'expanded-reformer-rowing-hug--var-other'])
      expect(isClearanceCorrection(id)).toBe(false);
  });
  it.each(ids)('%s에서 재생, 되감기, 임의 이동 중 팔이 허벅지를 지나지 않는다', (id) => {
    const first = frame(id, 0),
      last = frame(id, 1);
    expect(first.rigId).toBe(id);
    expect(first.rigScope).toBe(id.includes('--') ? 'procedural-3d-synthesis' : 'dedicated-3d-rig');
    expect(frame(id, 0.571)).toEqual(sampleClearanceCorrection(exercise(id), 0.571));
    expect(frame(id, 0.571, true)).toEqual(frame(id, 0.571));
    expect(frame(id, NaN)).toEqual(first);
    const focus = first.trajectoryFocus;
    for (const edge of [first, last]) {
      const mid = frame(id, PHASE_3D_RAW_T.end, true);
      expect(distance(edge[focus], mid[focus])).toBeGreaterThan(0.003);
    }
    let before = resolveStudio3DBody(first);
    let maxStep = 0,
      error = 0,
      minGap = Infinity,
      minCos = 1;
    for (let i = 0; i <= 250; i++) {
      const rig = frame(id, i / 250);
      const b = resolveStudio3DBody(rig);
      for (const side of sides) {
        const shoulder = b[`${side}Sh`],
          elbow = b[`${side}Elb`],
          wrist = b[`${side}Wr`];
        const forearm = sub(wrist, elbow);
        minCos = Math.min(
          minCos,
          dot(forearm, rig[`${side}HandForward`]!) / Math.hypot(...forearm),
        );
        error = Math.max(
          error,
          distance(wrist, rig[`${side}Hand`]),
          distance(b[`${side}Ankle`], rig[`${side}Foot`]),
        );
        for (const suffix of ['Elb', 'Wr', 'Knee', 'Ankle'] as const) {
          const key = `${side}${suffix}` as const;
          maxStep = Math.max(maxStep, distance(before[key], b[key]));
        }
        // Check both thighs against the upper arm and forearm, including
        // the hand. The old shoulder-to-wrist checks missed bent elbows.
        const upper = sub(elbow, shoulder);
        for (let j = 0; j <= 12; j++) {
          for (const p of [point(shoulder, upper, j / 12), point(elbow, forearm, j / 12)]) {
            minGap = Math.min(
              minGap,
              segmentDistance(p, b.lHip, b.lKnee),
              segmentDistance(p, b.rHip, b.rKnee),
            );
          }
        }
      }
      before = b;
    }
    expect(error).toBeLessThan(0.0001);
    expect(minGap).toBeGreaterThan(0.085);
    expect(minCos).toBeGreaterThan(Math.cos((85 * Math.PI) / 180));
    expect(maxStep).toBeLessThan(0.03);
  });
});

describe('스트랩, 풋바와 소도구 지지', () => {
  it('로잉의 양쪽 줄과 사이드 암의 왼손 줄은 캐리지가 움직이는 동안 길이가 일정하다', () => {
    for (const id of [
      'expanded-reformer-rowing-hug',
      'expanded-reformer-rowing-hug--var-rotation',
      'crawled-reformer-side-arm-rotation',
    ] as const) {
      const base = frame(id, 0);
      const single = id === 'crawled-reformer-side-arm-rotation';
      let error = 0;
      for (const t of steps) {
        const r = frame(id, t);
        if (single) {
          expect(r.ropeToHand).toBe('left');
          expect(r.ropeToHands).toBeFalsy();
          error = Math.max(
            error,
            Math.abs(r.rHand[2] - 0.457),
            Math.abs(r.rHand[0] - r.carriageX! - 0.428),
          );
        } else expect(r.ropeToHands).toBe(true);
        for (const side of sides) {
          if (single && side === 'r') continue;
          const anchor: Vec3 = [-1.095, side === 'l' ? -0.275 : 0.275, 0.64];
          const key = `${side}Hand` as const;
          const initial = distance(anchor, base[key]) + base.carriageX!;
          error = Math.max(error, Math.abs(distance(anchor, r[key]) + r.carriageX! - initial));
        }
      }
      expect(error).toBeLessThan(0.00001);
      expect(frame(id, 1).carriageX!).toBeLessThan(base.carriageX! - 0.07);
    }
  });

  it('라운드 백에서 무릎을 편 뒤 발볼을 풋바 위에 댄 채 뒤꿈치만 내렸다 올린다', () => {
    const id = 'crawled-reformer-stomach-massage-round';
    const press = frame(id, 0.7),
      drop = frame(id, 1);
    expect(press.rFoot[2] - drop.rFoot[2]).toBeGreaterThan(0.08);
    expect(frame(id, 0.7, true).rFoot).toEqual(press.rFoot);
    let error = 0;
    for (const t of steps) {
      const r = frame(id, t);
      const body = resolveStudio3DBody(r);
      for (const s of sides) {
        const axis = r[`${s}FootForward`]!;
        const forefoot = point(r[`${s}Foot`], axis, 0.14);
        const offset = sub(forefoot, [0.85, s === 'l' ? -0.087 : 0.087, 0.53]);
        error = Math.max(
          error,
          Math.abs(Math.hypot(...offset) - 0.033),
          Math.abs(dot(axis, offset)),
          Math.abs(r[`${s}Hand`][0] - r.carriageX! - 0.443),
          Math.abs(r[`${s}Hand`][2] - 0.45),
        );
        if (t >= 0.7)
          error = Math.max(error, Math.abs(distance(body[`${s}Hip`], body[`${s}Ankle`]) - 0.778));
      }
    }
    expect(error).toBeLessThan(0.00001);
    const prep = 'crawled-reformer-stomach-massage-round--var-prep';
    const limit = sampleStudioMotionCycle(0.5, getStudioMotionTiming(prep));
    expect(limit.pose).toBeCloseTo(0.65);
    expect(frame(prep, limit.pose).rFoot).toEqual(press.rFoot);
    expect(frame('crawled-reformer-stomach-massage-round--var-toningball', 1).withDumbbells).toBe(
      true,
    );
  });

  it('공처럼 구르기에서 손은 정강이 앞, 소도구는 두 무릎 사이에 유지한다', () => {
    for (const id of [
      'crawled-mat-rolling-like-a-ball',
      'crawled-mat-rolling-like-a-ball--var-circle',
      'crawled-mat-rolling-like-a-ball--var-miniball',
    ] as const) {
      const prop = id.includes('--');
      const start = frame(id, 0);
      expect(start.pelvis[2]).toBeCloseTo(0.153, 2);
      expect(frame(id, 1).chest[2]).toBeLessThan(0.2);
      let error = 0;
      for (const t of steps) {
        const r = frame(id, t),
          b = resolveStudio3DBody(r);
        expect(r.propPlacement).toBe(prop ? 'knees' : undefined);
        for (const s of sides) {
          const palm = point(b[`${s}Wr`], r[`${s}HandForward`]!, 0.076);
          error = Math.max(
            error,
            Math.abs(segmentDistance(palm, b[`${s}Knee`], b[`${s}Ankle`]) - 0.088),
            Math.abs(distance(r.pelvis, r.chest) - 0.34),
          );
        }
      }
      expect(error).toBeLessThan(0.003);
    }
  });
  it('양손 링 변형은 스트랩이 손에 겹치지 않고 회전 중에도 간격을 지킨다', () => {
    for (const id of [
      'expanded-reformer-rowing-hug--var-circle',
      'crawled-reformer-side-arm-rotation--var-circle',
    ] as const) {
      for (const t of steps) {
        const r = frame(id, t);
        expect(r.propPlacement).toBe('hands');
        expect(r.ropeToHand ?? r.ropeToHands).toBeUndefined();
        expect(distance(r.lHand, r.rHand)).toBeCloseTo(0.3, 8);
      }
    }
  });
});
