import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../completePilatesSpecialtyRepertoire';
import { PHASE_3D_RAW_T, type Vec3 } from '../universal3dExerciseRigs';
import {
  DEFAULT_SKINNED_HUMANOID_GLB_URL,
  parseSkinnedHumanoidGlb,
  skinHumanoidVertices,
  type SkinnedHumanoidAsset,
} from '../../utils/skinnedHumanoidRetargeter';
import { resolveStudio3DBody, resolveStudio3DGuide } from '../../utils/realtimeStudio3dEngine';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { getStudioMotionTiming } from '../../utils/studioMotionPlayback';
import { MAT_TOP } from '../../features/motionEvidenceReview/kinematics/ground';
import { SEAT, pedalAt } from '../../features/motionEvidenceReview/kinematics/chair';
import { minus, plus, scale, unit } from '../../features/motionEvidenceReview/kinematics/pose';
import {
  isSideSupportCorrection,
  sampleSideSupportCorrection,
  type SideSupportCorrectionId,
} from './sideSupport';

// Use the same dominant-bone partition as scripts/blender/export-guide-frames.mjs.
// A triangle that straddles the ankle joint is outside the heel contact region.
type Triangle = readonly [number, number, number];

function footTriangles(asset: SkinnedHumanoidAsset, foot: 'Foot_L' | 'Foot_R') {
  const joint = asset.jointIndexByName.get(foot);
  const selected = new Set<number>();
  for (let i = 0; i < asset.vertexCount; i++) {
    let slot = i * 4;
    for (let j = slot + 1; j < i * 4 + 4; j++) {
      if (asset.weights[j] > asset.weights[slot]) slot = j;
    }
    if (asset.joints[slot] === joint) selected.add(i);
  }
  const faces: Triangle[] = [];
  const indices = asset.indices;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2];
    if (selected.has(a) && selected.has(b) && selected.has(c)) faces.push([3 * a, 3 * b, 3 * c]);
  }
  return { faces, vertices: Array.from(new Set(faces.flat())) };
}

// Project each shoe's vertices onto the other's triangles along world Z.
// A negative gap means the shells have crossed. Check both directions so
// the result doesn't depend on which sole has denser triangulation.
function heelGap(
  points: Float32Array,
  top: ReturnType<typeof footTriangles>,
  bottom: ReturnType<typeof footTriangles>,
) {
  let min = Infinity;
  function measure(vertices: number[], faces: Triangle[], sign: number) {
    for (const [a, b, c] of faces) {
      const x = points[a],
        y = points[a + 1],
        z = points[a + 2];
      const ax = points[b] - x,
        ay = points[b + 1] - y,
        az = points[b + 2] - z;
      const bx = points[c] - x,
        by = points[c + 1] - y,
        bz = points[c + 2] - z;
      const det = ax * by - bx * ay;
      if (Math.abs(det) < 1e-12) continue;
      const x0 = Math.min(0, ax, bx),
        x1 = Math.max(0, ax, bx);
      const y0 = Math.min(0, ay, by),
        y1 = Math.max(0, ay, by);
      for (const v of vertices) {
        const dx = points[v] - x,
          dy = points[v + 1] - y;
        if (dx < x0 || dx > x1 || dy < y0 || dy > y1) continue;
        const u = (dx * by - dy * bx) / det,
          w = (ax * dy - ay * dx) / det;
        if (u >= 0 && w >= 0 && u + w <= 1)
          min = Math.min(min, sign * (points[v + 2] - z - u * az - w * bz));
      }
    }
  }
  measure(top.vertices, bottom.faces, 1);
  measure(bottom.vertices, top.faces, -1);
  return min;
}

const lift = 'original-mat-side-leg-lift';
const clam = 'original-mat-clam';
const press = 'world-chair-chair-side-lying-pedal-press';
const split = 'specialty-chair-split-chair-side-lying-split-oblique-press';
const ids = [
  lift,
  `${lift}--var-miniball`,
  `${lift}--var-pulse`,
  `${lift}--var-hold`,
  clam,
  `${clam}--var-loopband`,
  `${clam}--var-hold`,
  `${clam}--var-pulse`,
  press,
  `${press}--var-miniball`,
  `${press}--var-pulse`,
  `${press}--var-prep`,
  split,
  `${split}--gentle-prep`,
  `${split}--eccentric-hold`,
  `${split}--micro-pulse`,
] as const satisfies readonly SideSupportCorrectionId[];
const entry = (id: SideSupportCorrectionId) => ALL_INTERNALIZED_BY_ID.get(id)!;
const frame = (id: SideSupportCorrectionId, t: number, returning = false) =>
  sampleStudio3DMotionRig(entry(id), t, returning);
const steps = Array.from({ length: 101 }, (_, i) => i / 100);
const distance = (a: Vec3, b: Vec3) => Math.hypot(...minus(a, b));
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

describe('옆으로 누운 시범의 지지점과 움직임', () => {
  it('등록된 16개만 선택하고 자세와 소도구를 바꿔 저장한 동작은 제외한다', () => {
    const known = Array.from(ALL_INTERNALIZED_BY_ID.keys()).filter(isSideSupportCorrection);
    expect(known.sort()).toEqual([...ids].sort());
    for (const id of ids) {
      const item = entry(id);
      expect(
        sampleSideSupportCorrection({ ...item, bodyPosition: 'standing' }, 0.2),
      ).toBeUndefined();
      expect(sampleSideSupportCorrection({ ...item, props: ['foam-roller'] }, 0.2)).toBeUndefined();
      expect(
        sampleSideSupportCorrection({ ...item, parentArchetypeId: 'edited' }, 0.2),
      ).toBeUndefined();
    }
    expect(isSideSupportCorrection('toString')).toBe(false);
    expect(isSideSupportCorrection(`${press}--var-custom`)).toBe(false);
  });

  it.each(ids)('%s 시범의 관절과 회전축이 재생·복귀·탐색 중 연속으로 이어진다', (id) => {
    const setup = frame(id, 0),
      peak = frame(id, 1);
    const rig = sampleSideSupportCorrection(entry(id), 0.573);
    expect(rig).toBeDefined();
    expect(frame(id, 0.573)).toEqual(rig);
    expect(frame(id, 0.573, true)).toEqual(rig);
    expect(frame(id, Number.NaN)).toEqual(setup);
    expect(frame(id, PHASE_3D_RAW_T.end, true)).toEqual(frame(id, PHASE_3D_RAW_T.end));
    expect(setup.surfaceAligned).toBe(true);
    expect(setup.rigScope).toBe(
      [lift, clam, press].includes(id) ? 'dedicated-3d-rig' : 'procedural-3d-synthesis',
    );
    const focus = (r: typeof setup) =>
      r.traceJoint === 'rKnee' ? resolveStudio3DBody(r).rKnee : r[r.trajectoryFocus];
    const returning = focus(frame(id, PHASE_3D_RAW_T.end));
    expect(distance(focus(setup), returning)).toBeGreaterThan(0.015);
    expect(distance(focus(peak), returning)).toBeGreaterThan(0.025);
    let prev = resolveStudio3DBody(setup),
      largest = 0,
      miss = 0,
      minWrist = 1;
    for (let i = 0; i <= 250; i++) {
      const r = frame(id, i / 250),
        b = resolveStudio3DBody(r);
      for (const side of ['l', 'r'] as const) {
        const hip = b[`${side}Hip`],
          knee = b[`${side}Knee`],
          ankle = b[`${side}Ankle`];
        const elbow = b[`${side}Elb`],
          wrist = b[`${side}Wr`];
        miss = Math.max(
          miss,
          distance(wrist, r[`${side}Hand`]),
          distance(ankle, r[`${side}Foot`]),
          Math.abs(distance(hip, knee) - 0.4),
          Math.abs(distance(knee, ankle) - 0.39),
        );
        minWrist = Math.min(minWrist, dot(unit(minus(wrist, elbow)), r[`${side}HandForward`]!));
        for (const suffix of ['Knee', 'Ankle', 'Wr', 'Elb'] as const) {
          const key = `${side}${suffix}` as const;
          largest = Math.max(largest, distance(prev[key], b[key]));
        }
      }
      prev = b;
    }
    expect(miss).toBeLessThan(0.00001);
    expect(minWrist).toBeGreaterThan(0.35);
    expect(largest).toBeLessThan(0.01);
  });
});

describe('매트와 체어에서 서로 다른 지지 방식', () => {
  it('클램 자세에서 가이드의 두 발 겉면이 겹치거나 3mm 넘게 벌어지지 않는다', () => {
    const file = path.join(
      import.meta.dirname,
      '../../../public',
      DEFAULT_SKINNED_HUMANOID_GLB_URL,
    );
    const guide = parseSkinnedHumanoidGlb(Uint8Array.from(readFileSync(file)).buffer);
    // The studio's anatomical right side maps to the guide's L joints.
    const upper = footTriangles(guide, 'Foot_L');
    const lower = footTriangles(guide, 'Foot_R');
    for (let i = 0; i <= 40; i++) {
      const pose = frame(clam, i / 40);
      const rig = resolveStudio3DGuide(pose, undefined, 1, 'mat');
      const { positions } = skinHumanoidVertices(guide, rig);
      const gap = heelGap(positions, upper, lower);
      expect(gap).toBeGreaterThan(0.0004);
      expect(gap).toBeLessThan(0.0029);
    }
  });

  it('클램은 아래 팔 위에 머리를 두고 양발이 멀어지지 않게 위쪽 무릎만 연다', () => {
    const setup = frame(clam, 0);
    expect(distance(setup.lFoot, setup.rFoot)).toBeCloseTo(0.0548, 5);
    expect(distance(frame(clam, 1).lFoot, frame(clam, 1).rFoot)).toBeCloseTo(0.071, 5);
    let last = resolveStudio3DBody(setup).rKnee[2];
    expect(setup.pelvis[2] - MAT_TOP).toBeCloseTo(0.172, 3);
    expect(setup.lHand[0]).toBeLessThan(setup.chest[0] - 0.5);
    expect(setup.lHand[2] - MAT_TOP).toBeCloseTo(0.048, 3);
    for (const t of steps) {
      const r = frame(clam, t),
        b = resolveStudio3DBody(r);
      expect(r.traceJoint).toBe('rKnee');
      expect(r.pelvis).toEqual(setup.pelvis);
      expect(r.chest).toEqual(setup.chest);
      expect(r.lFoot).toEqual(setup.lFoot);
      expect(r.lFoot.slice(0, 2)).toEqual(r.rFoot.slice(0, 2));
      expect(distance(r.lFoot, r.rFoot)).toBeLessThan(0.07101);
      expect(b.rKnee[2]).toBeGreaterThanOrEqual(last);
      expect(b.rKnee[1]).toBeLessThan(b.rHip[1] - 0.22);
      last = b.rKnee[2];
      for (const id of [
        `${clam}--var-loopband`,
        `${clam}--var-pulse`,
        `${clam}--var-hold`,
      ] as const) {
        const variant = frame(id, t);
        expect(variant.lFoot).toEqual(r.lFoot);
        expect(variant.rFoot).toEqual(r.rFoot);
        expect(variant.rKneePole).toEqual(r.rKneePole);
        expect(variant.rFootForward).toEqual(r.rFootForward);
      }
      expect(frame(`${clam}--var-loopband`, t).propPlacement).toBe('thighs');
    }
    expect(last - resolveStudio3DBody(setup).rKnee[2]).toBeGreaterThan(0.065);
  });
  it('다리 들기는 골반과 아래 다리가 고정되며 볼을 끼운 경우에만 두 다리가 함께 움직인다', () => {
    const setup = frame(lift, 0);
    for (const t of steps) {
      const r = frame(lift, t),
        b = resolveStudio3DBody(r);
      expect(r.pelvis).toEqual(setup.pelvis);
      expect(r.lFoot).toEqual(setup.lFoot);
      expect(distance(b.rHip, b.rAnkle)).toBeGreaterThan(0.782);
      expect(b.rKnee[1]).toBeLessThan(b.rHip[1]);
    }
    expect(frame(lift, 1).rFoot[2] - setup.rFoot[2]).toBeGreaterThan(0.29);
    const ball = `${lift}--var-miniball` as const;
    expect(frame(ball, 1).lFoot[2] - frame(ball, 0).lFoot[2]).toBeGreaterThan(0.11);
  });
  it('발목 사이 미니볼은 들어 올리거나 페달을 누를 때도 같은 두께로 유지한다', () => {
    for (const id of [`${lift}--var-miniball`, `${press}--var-miniball`] as const) {
      for (const t of steps) {
        const r = frame(id, t),
          b = resolveStudio3DBody(r);
        expect(r.propPlacement).toBe('ankles');
        expect(distance(b.lAnkle, b.rAnkle)).toBeCloseTo(id.startsWith(press) ? 0.285 : 0.26, 7);
      }
    }
  });
  it('체어 위쪽 발은 발볼을 디디고 아래 팔꿈치와 위쪽 손은 고정 시트에 둔다', () => {
    for (const id of ids.filter((k) => k.startsWith(press))) {
      for (const t of steps) {
        const r = frame(id, t),
          b = resolveStudio3DBody(r);
        const metatarsal = plus(b.rAnkle, scale(r.rFootForward!, 0.139));
        expect(distance(metatarsal, pedalAt(r.pedalDeg!, -0.104, 0.013))).toBeLessThan(0.00001);
        const shin = unit(minus(b.rKnee, b.rAnkle));
        expect(Math.abs(dot(shin, r.rFootForward!))).toBeLessThan(0.2);
        expect(b.rKnee[0]).toBeGreaterThan(0.23);
        for (const point of [b.lElb, b.rWr]) {
          expect(point[0]).toBeGreaterThan(-0.42);
          expect(point[0]).toBeLessThan(0.16);
          expect(Math.abs(point[1])).toBeLessThan(0.275);
          expect(point[2] - SEAT).toBeGreaterThan(0.035);
          expect(point[2] - SEAT).toBeLessThan(0.061);
        }
      }
    }
    expect(frame(press, 0).rFoot[2] - frame(press, 1).rFoot[2]).toBeGreaterThan(0.08);
  });
  it('분리 페달은 뒤쪽 손을 고정한 채 앞쪽 손만 움직이고 다리를 모은다', () => {
    const setup = frame(split, 0);
    for (const t of steps) {
      const r = frame(split, t);
      expect(r.rPedalDeg).toBe(setup.rPedalDeg);
      expect(r.rHand).toEqual(setup.rHand);
      expect(r.lFoot).toEqual(setup.lFoot);
      expect(r.rFoot).toEqual(setup.rFoot);
      expect(distance(r.lFoot, r.rFoot)).toBeLessThan(0.11);
      expect(r.lHand).toEqual(pedalAt(r.lPedalDeg!, -0.139, 0.034));
      expect(r.rHand).toEqual(pedalAt(r.rPedalDeg!, 0.139, 0.034));
    }
    expect(setup.lHand[2] - frame(split, 1).lHand[2]).toBeGreaterThan(0.075);
    expect(getStudioMotionTiming(`${split}--gentle-prep`).peakPose).toBe(0.65);
    expect(getStudioMotionTiming(`${split}--micro-pulse`).pulses).toBe(3);
    expect(getStudioMotionTiming(`${split}--eccentric-hold`).returnMs).toBe(4000);
  });
});
