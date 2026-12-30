import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_SKINNED_HUMANOID_GLB_URL,
  parseSkinnedHumanoidGlb,
  skinHumanoidVertices,
} from '../../utils/skinnedHumanoidRetargeter';
import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../completePilatesSpecialtyRepertoire';
import { hasSeparateReturnPath, type Vec3 } from '../universal3dExerciseRigs';
import {
  cadillacPushThroughBarPos,
  chairPedalPos,
  minus,
  mix,
  rad,
} from '../../features/motionEvidenceReview/kinematics/pose';
import { resolveStudio3DBody, resolveStudio3DGuide } from '../../utils/realtimeStudio3dEngine';
import { archLoop, reformerRopes, verticalHandle } from '../../utils/reformerRopeContacts';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { getStudioMotionTiming, sampleStudioMotionCycle } from '../../utils/studioMotionPlayback';
import { lessonContacts, lessonTimingParent } from './lessonContacts';

const pullArm = 'world-reformer-kneeling-side-arm-pull';
const pressKneeling = 'world-reformer-fusion-athletic-reformer-pallof-press';
const pressStanding = 'world-reformer-fusion-athletic-reformer-standing-pallof';
const splitSquat = 'world-reformer-fusion-athletic-reformer-bulgarian-squat';
const curtsy = 'world-reformer-reformer-curtsy-lunge';
const curtsyTurn = curtsy + '--var-rotation';
const hipHinge = 'world-reformer-fusion-athletic-reformer-single-leg-hinge';
const openLunge = 'world-reformer-fusion-mobility-reformer-wgs-twist';
const circle = 'world-reformer-reformer-side-lying-circles';
const clam = 'world-reformer-reformer-side-lying-clam';
const ids = Object.keys(lessonContacts);
const steps = Array.from({ length: 41 }, (_, i) => i / 40);
const at = (id: string, t: number, back = false) =>
  sampleStudio3DMotionRig(ALL_INTERNALIZED_BY_ID.get(id)!, t, back);
const distance = (a: Vec3, b: Vec3) => Math.hypot(...minus(a, b));

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function guideAsset() {
  const file = path.join(import.meta.dirname, '../../../public', DEFAULT_SKINNED_HUMANOID_GLB_URL);
  return parseSkinnedHumanoidGlb(Uint8Array.from(readFileSync(file)).buffer);
}

// Intersect shoe triangles with the actual loop plane. Vertex distances
// alone miss the widest part of the instep between two rings of vertices.
function archEdges(guide: ReturnType<typeof guideAsset>) {
  const upper = guide.jointIndexByName.get('Foot_L'); // studio right
  const selected = new Set<number>();
  for (let i = 0; i < guide.vertexCount; i++) {
    let slot = 4 * i;
    for (let j = slot + 1; j < 4 * i + 4; j++) if (guide.weights[j] > guide.weights[slot]) slot = j;
    if (guide.joints[slot] === upper) selected.add(i);
  }
  const edges: [number, number][] = [];
  const ids = guide.indices;
  for (let i = 0; i < ids.length; i += 3)
    for (let j = 0; j < 3; j++) {
      const a = ids[i + j],
        b = ids[i + ((j + 1) % 3)];
      if (selected.has(a) && selected.has(b)) edges.push([3 * a, 3 * b]);
    }
  return edges;
}

function archRadius(points: Float32Array, edges: [number, number][], center: Vec3, normal: Vec3) {
  let maximum = 0;
  const point = (i: number): Vec3 => [
    points[i] - center[0],
    points[i + 1] - center[1],
    points[i + 2] - center[2],
  ];
  for (const [a, b] of edges) {
    const x = point(a),
      y = point(b),
      from = dot(x, normal),
      to = dot(y, normal);
    if (from < 0 !== to < 0)
      maximum = Math.max(maximum, Math.hypot(...mix(x, y, from / (from - to))));
  }
  return maximum;
}

// Minimum signed distance from the deformed skin to a rigid cushion.
function boxGap(points: Float32Array, center: Vec3, half: Vec3) {
  let gap = Infinity;
  for (let i = 0; i < points.length; i += 3) {
    const x = Math.abs(points[i] - center[0]) - half[0],
      y = Math.abs(points[i + 1] - center[1]) - half[1],
      z = Math.abs(points[i + 2] - center[2]) - half[2];
    const maximum = Math.max(x, y, z);
    if (maximum < gap)
      gap = maximum <= 0 ? maximum : Math.hypot(Math.max(0, x), Math.max(0, y), Math.max(0, z));
  }
  return gap;
}
function cordGap(points: Float32Array, a: Vec3, b: Vec3, radius = 0.004) {
  const ray = minus(b, a);
  const squared = dot(ray, ray);
  let closest = Infinity;
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i] - a[0],
      y = points[i + 1] - a[1],
      z = points[i + 2] - a[2];
    const t = Math.max(0, Math.min(1, (x * ray[0] + y * ray[1] + z * ray[2]) / squared));
    closest = Math.min(
      closest,
      (x - t * ray[0]) ** 2 + (y - t * ray[1]) ** 2 + (z - t * ray[2]) ** 2,
    );
  }
  return Math.sqrt(closest) - radius;
}

describe('수업별 고리와 지지점', () => {
  it('저장한 동작명은 자세를 바꾸지 않고 시간 변형은 같은 관절 경로를 따른다', () => {
    for (const id of ids) {
      const e = ALL_INTERNALIZED_BY_ID.get(id)!;
      expect(e?.id, id).toBe(id);
      const renamed = { ...e, nameKo: '이름을 바꾼 수업', nameEn: 'Saved session' };
      const base = lessonTimingParent(id);
      const timing = getStudioMotionTiming(id);
      for (const p of steps) {
        const { id: stage, pose: t } = sampleStudioMotionCycle(p, timing);
        const back = stage === 'return';
        const r = at(id, t, back);
        const original = base && at(base, t, back && hasSeparateReturnPath(e));
        const clone = sampleStudio3DMotionRig(renamed, t, back);
        for (const key of [
          'pelvis',
          'chest',
          'lHand',
          'rHand',
          'lFoot',
          'rFoot',
          'ropeFootAnchor',
          'ropeHandAnchor',
          'carriageX',
        ] as const) {
          expect(r[key], id + ' ' + key).toEqual(clone[key]);
          if (original) expect(r[key], id + ' ' + key).toEqual(original[key]);
        }
      }
    }
  });
  it('위쪽 발 고리는 발아치를 따라가고 아래 발은 고정판 위에 머문다', () => {
    for (const id of [circle, clam]) {
      const start = at(id, 0);
      const active = (r: typeof start) =>
        reformerRopes(r, r.carriageX!).find((rope) => rope.onFoot)!;
      const first = active(start);
      const length = distance(first.pulley, first.end) + start.carriageX!;
      for (const back of [false, true])
        for (const t of steps) {
          const r = at(id, t, back);
          expect(r.ropeToFoot).toBe('right');
          expect(r.lFoot).toEqual(start.lFoot);
          expect(r.lFoot[0]).toBeGreaterThan(0.958);
          expect(r.lFoot[2]).toBeCloseTo(0.3885 + 0.0485, 6);
          expect(r.pelvis[0] - r.carriageX!).toBeCloseTo(0.304, 7);
          expect(r.chest[2]).toBe(start.chest[2]);
          const rope = active(r);
          expect(rope.pulley).toEqual(first.pulley);
          expect(rope.end).toEqual(r.ropeFootAnchor);
          expect(distance(rope.pulley, rope.end) + r.carriageX!).toBeCloseTo(length, 8);
          const axis = r.rFootForward!;
          const offset = minus(rope.end, r.rFoot);
          expect(offset.reduce((sum, v, i) => sum + v * axis[i]!, 0)).toBeCloseTo(0.088, 6);
        }
      expect(lessonContacts[id + '--var-miniball']).toBeUndefined();
    }
  });
  it('한 손과 두 손 모두 고리 하나를 잡고 손잡이와 연결한 끈은 몸을 통과하지 않는다', () => {
    const guide = guideAsset();
    for (const id of [pullArm, pressKneeling, pressStanding, hipHinge]) {
      const active = (t: number) => {
        const r = at(id, t);
        const ropes = reformerRopes(r, r.carriageX!);
        expect(ropes.filter((v) => v.inHand)).toHaveLength(1);
        const { pulley, end } = ropes.find((v) => v.inHand)!;
        const handle = verticalHandle(r, pulley)!;
        return { r, pulley, end, handle, length: distance(pulley, end) + r.carriageX! };
      };
      const initial = active(0);
      for (let i = 0; i <= 16; i++) {
        const { r, pulley, end, handle, length } = active(i / 16);
        expect(length).toBeCloseTo(initial.length, 7);
        expect(pulley).toEqual(initial.pulley);
        expect(handle.shared).toBe(id === pressKneeling || id === pressStanding);
        if (handle.shared) expect(mix(r.lHand, r.rHand, 0.5)).toEqual(end);
        else expect(r.rHand).toEqual(end);
        const { positions } = skinHumanoidVertices(
          guide,
          resolveStudio3DGuide(r, undefined, 1, 'reformer', 'flat'),
        );
        expect(Math.abs(cordGap(positions, handle.top, handle.bottom, handle.radius))).toBeLessThan(
          0.0012,
        );
        expect(cordGap(positions, pulley, handle.eye)).toBeGreaterThan(0.005);
        if (!handle.shared)
          for (const point of [handle.top, handle.bottom])
            expect(cordGap(positions, point, handle.eye, 0.0055)).toBeGreaterThan(0.003);
      }
    }
  });
  it('사이드 암은 옆으로 당기고 팔로프는 가슴 앞에서 내민 뒤에만 앉는다', () => {
    const delta = (id: string) => {
      const start = at(id, 0),
        end = at(id, 1);
      return minus(minus(end.rHand, end.pelvis), minus(start.rHand, start.pelvis));
    };
    expect(delta(pullArm)[0]).toBeGreaterThan(0.49);
    expect(delta(pressKneeling)[0]).toBeCloseTo(0, 8);
    expect(delta(pressKneeling)[1]).toBeLessThan(-0.27);
    const start = at(pressStanding, 0),
      press = at(pressStanding, 0.424),
      squat = at(pressStanding, 1);
    expect(start.pelvis).toEqual(press.pelvis);
    expect(press.pelvis[2] - squat.pelvis[2]).toBeGreaterThan(0.15);
    for (const t of steps) {
      const p = at(pressStanding, t);
      expect(p.lFoot).toEqual(start.lFoot);
      expect(p.rFoot).toEqual(start.rFoot);
      if (t >= 0.424)
        expect(distance(p.chest, p.lHand)).toBeCloseTo(distance(press.chest, press.lHand), 7);
    }
  });
  it('한 발 지지와 뒷발 접촉을 구분하고 캐리지와 앞발이 따로 움직인다', () => {
    const guide = guideAsset();
    for (const id of [splitSquat, curtsy, curtsyTurn, hipHinge, openLunge]) {
      const start = at(id, 0);
      for (let i = 0; i <= 12; i++) {
        const r = at(id, i / 12),
          cx = r.carriageX!;
        expect(r.lFoot).toEqual(start.lFoot);
        const { positions } = skinHumanoidVertices(
          guide,
          resolveStudio3DGuide(r, undefined, 1, 'reformer', 'flat'),
        );
        let floor = Infinity;
        for (let j = 2; j < positions.length; j += 3) floor = Math.min(floor, positions[j]);
        expect(Math.abs(floor), id).toBeLessThan(0.0012);
        if (id === hipHinge) continue;
        expect(r.rFoot[0] - cx).toBeCloseTo(start.rFoot[0] - start.carriageX!, 8);
        const pad = boxGap(positions, [cx + 0.08, 0, 0.39], [0.38, 0.2675, 0.028]);
        expect(Math.abs(pad), id).toBeLessThan(0.0012);
        if (id === splitSquat) {
          expect(r.carriageX).toBe(start.carriageX);
          expect(r.rFoot).toEqual(start.rFoot);
        } else {
          const block = boxGap(positions, [cx - 0.195, -0.138, 0.474], [0.034, 0.049, 0.054]);
          expect(Math.abs(block), id).toBeLessThan(0.0013);
        }
      }
    }
    const start = at(hipHinge, 0),
      end = at(hipHinge, 1);
    expect(end.rFoot[0]).toBeLessThan(start.rFoot[0] - 0.46);
    expect(start.chest[2] - end.chest[2]).toBeGreaterThan(0.37);
    expect(end.chest[0] - start.chest[0]).toBeGreaterThan(0.26);
  });
  it('가슴을 돌리기 전에 뒷발이 멈추고 풋바를 잡은 손이 남는다', () => {
    const launch = at(curtsy, 0),
      cross = at(curtsy, 1);
    expect(launch.rFoot[0]).toBeGreaterThan(launch.lFoot[0]);
    expect(cross.rFoot[0]).toBeLessThan(cross.lFoot[0]);
    for (const [id, time] of [
      [curtsyTurn, 0.68],
      [openLunge, 0.49],
    ] as const) {
      const stance = at(id, time),
        end = at(id, 1);
      expect(distance(stance.antHint, end.antHint)).toBeGreaterThan(0.3);
      for (const t of steps) {
        const r = at(id, time + (1 - time) * t);
        expect(r.pelvis).toEqual(stance.pelvis);
        expect(r.rFoot).toEqual(stance.rFoot);
        expect(resolveStudio3DBody(r).lKnee).toEqual(resolveStudio3DBody(stance).lKnee);
        if (id === openLunge) {
          expect(r.rHand).toEqual([0.825, -0.188, 0.575]);
          expect(r.rGrip).toBe('bar');
        }
      }
    }
    expect(at(openLunge, 1).lHand[2] - at(openLunge, 0.49).lHand[2]).toBeGreaterThan(1);
  });
  it('뒤꿈치는 좌판에 남고 두 손은 각자의 페달 면을 따라 움직인다', () => {
    const guide = guideAsset();
    const id = 'world-chair-chair-hamstring-stretch-2',
      start = at(id, 0);
    expect(start.pedalDeg! - at(id, 1).pedalDeg!).toBeCloseTo(6, 7);
    for (let j = 0; j <= 16; j++) {
      const r = at(id, j / 16);
      expect(r.lFoot).toEqual(start.lFoot);
      expect(r.rFoot).toEqual(start.rFoot);
      const { positions } = skinHumanoidVertices(
        guide,
        resolveStudio3DGuide(r, undefined, 1, 'chair'),
      );
      expect(Math.abs(boxGap(positions, [-0.13, 0, 0.58], [0.29, 0.275, 0.031]))).toBeLessThan(
        0.001,
      );
      // Transform to the tread's frame before checking the two 162 mm pads.
      const [cx, cz] = chairPedalPos(r.pedalDeg!);
      const a = rad(r.pedalDeg!),
        cos = Math.cos(a),
        sin = Math.sin(a);
      const points = positions.slice();
      for (let i = 0; i < points.length; i += 3) {
        const x = points[i] - cx,
          z = points[i + 2] - cz;
        points[i] = x * cos + z * sin;
        points[i + 2] = z * cos - x * sin;
      }
      for (const y of [-0.105, 0.105])
        expect(Math.abs(boxGap(points, [0, y, -0.006], [0.066, 0.081, 0.006]))).toBeLessThan(0.001);
    }
  });
  it('실제 가이드의 발등 단면에 고리가 닿고 당긴 줄은 몸과 떨어진다', () => {
    const guide = guideAsset();
    const edges = archEdges(guide);
    for (const [id, back] of [
      [circle, false],
      [circle, true],
      [clam, false],
    ] as const) {
      for (let i = 0; i <= 20; i++) {
        const r = at(id, i / 20, back);
        const { positions } = skinHumanoidVertices(
          guide,
          resolveStudio3DGuide(r, undefined, 1, 'reformer', 'flat'),
        );
        const { end, pulley } = reformerRopes(r, r.carriageX!).find((rope) => rope.onFoot)!;
        const { normal, radius, eye } = archLoop(end, pulley, r.rFootForward!)!;
        const gap = radius - 0.0055 - archRadius(positions, edges, end, normal); // 11 mm loop
        expect(Math.abs(gap), id + ' ' + i).toBeLessThan(0.0012);
        expect(cordGap(positions, eye, pulley), id + ' ' + i).toBeGreaterThan(0.005);
      }
    }
  });
  it('서클은 서로 다른 두 반원을 잇고 클램은 뒤꿈치를 모은 채 무릎이 열린다', () => {
    expect(hasSeparateReturnPath(ALL_INTERNALIZED_BY_ID.get(circle)!)).toBe(true);
    expect(at(circle, 0.5, true).rFoot[1] - at(circle, 0.5).rFoot[1]).toBeCloseTo(
      0.78 *
        Math.cos((4 * Math.PI) / 180) *
        (Math.sin((39 * Math.PI) / 180) - Math.sin((15 * Math.PI) / 180)),
      6,
    );
    expect(at(circle, 1).rFoot[2] - at(circle, 0).rFoot[2]).toBeGreaterThan(0.25);
    expect(at(clam, 0).traceJoint).toBe('rKnee');
    expect(
      resolveStudio3DBody(at(clam, 1)).rKnee[2] - resolveStudio3DBody(at(clam, 0)).rKnee[2],
    ).toBeGreaterThan(0.06);
    for (const t of steps) {
      const r = at(clam, t);
      expect(Math.abs(r.lFoot[0] - r.rFoot[0])).toBeLessThan(0.003);
      expect(r.lFoot[1]).toBe(r.rFoot[1]);
      expect(r.rFoot[2] - r.lFoot[2]).toBeGreaterThan(0.053);
      expect(r.rFoot[2] - r.lFoot[2]).toBeLessThan(0.072);
    }
  });
});

describe('캐딜락 리버스 푸시스루', () => {
  const reverse = 'world-cadillac-cadillac-reverse-pushthrough';
  it('바를 등지고 앉아 팔꿈치를 굽힌 채 짧게 올린 뒤 같은 경로로 내린다', () => {
    const start = at(reverse, 0);
    for (const id of [reverse, reverse + '--var-hold', reverse + '--var-prep']) {
      const peak = getStudioMotionTiming(id).peakPose;
      let prior = start.rHand[2];
      for (const t of steps) {
        const r = at(id, t * peak),
          body = resolveStudio3DBody(r);
        expect(r.antHint[0]).toBeLessThan(0);
        expect(r.pelvis).toEqual(start.pelvis);
        expect(r.lFoot).toEqual(start.lFoot);
        expect(r.rFoot).toEqual(start.rFoot);
        expect(r.rFoot[0]).toBeLessThan(r.pelvis[0] - 0.74);
        expect(r.pushthroughPivot).toEqual([1.05, 0.925]);
        const [x, z] = cadillacPushThroughBarPos(r.pushthroughDeg!, r.pushthroughPivot);
        expect(z).toBeGreaterThanOrEqual(prior);
        prior = z;
        for (const s of ['l', 'r'] as const) {
          expect(r[`${s}Grip`]).toBe('bar');
          const elbow = body[`${s}Elb`],
            shoulder = body[`${s}Sh`];
          expect(shoulder[2] - elbow[2]).toBeGreaterThan(0.2);
          expect(x - shoulder[0]).toBeGreaterThan(0.31);
          expect(body[`${s}Wr`]).toEqual([x, s === 'l' ? 0.194 : -0.194, z]);
        }
        expect(at(id, t * peak, true)).toEqual(r);
      }
    }
    expect(at(reverse, 1).rHand[2] - start.rHand[2]).toBeCloseTo(0.069, 4);
    expect(at(reverse + '--var-prep', 0.65).rHand[2] - start.rHand[2]).toBeLessThan(0.052);
    expect(lessonContacts[reverse + '--var-pulse']).toBeUndefined();
  });
  it('중앙 고무 손잡이에 양손이 닿고 옆대와 스프링은 손을 통과하지 않는다', () => {
    const guide = guideAsset();
    for (let i = 0; i <= 16; i++) {
      const r = at(reverse, i / 16);
      const { positions } = skinHumanoidVertices(
        guide,
        resolveStudio3DGuide(r, undefined, 1, 'cadillac'),
      );
      const [x, , z] = r.rHand;
      for (const sign of [-1, 1]) {
        const grip = cordGap(positions, [x, sign * 0.14, z], [x, sign * 0.2, z], 0.019);
        expect(Math.abs(grip)).toBeLessThan(0.001);
        expect(
          cordGap(positions, [x, sign * 0.27, z], [1.05, sign * 0.27, 0.925], 0.013),
        ).toBeGreaterThan(0.02);
        expect(
          cordGap(positions, [x, sign * 0.12, z], [1.05, sign * 0.12, 1.94], 0.019),
        ).toBeGreaterThan(0.009);
      }
    }
  });
});
