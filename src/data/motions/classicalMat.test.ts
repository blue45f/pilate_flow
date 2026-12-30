import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../completePilatesSpecialtyRepertoire';
import { PHASE_3D_RAW_T, type Vec3 } from '../universal3dExerciseRigs';
import { resolveStudio3DBody } from '../../utils/realtimeStudio3dEngine';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import {
  isClassicalMatCorrection,
  sampleClassicalMatCorrection,
  type ClassicalMatCorrectionId,
} from './classicalMat';

const ids = [
  'crawled-mat-double-leg-stretch',
  'crawled-mat-corkscrew',
  'crawled-mat-single-leg-kick',
  'crawled-mat-neck-pull',
  'crawled-mat-jack-knife',
  'crawled-mat-boomerang',
  'crawled-mat-seal',
  'crawled-mat-control-balance',
  'crawled-mat-pilates-pushup',
] as const satisfies readonly ClassicalMatCorrectionId[];
const sides = ['l', 'r'] as const;
const d = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const frame = (id: ClassicalMatCorrectionId, t: number, returning = false) =>
  sampleStudio3DMotionRig(ALL_INTERNALIZED_BY_ID.get(id)!, t, returning);
const steps = Array.from({ length: 101 }, (_, i) => i / 100);

describe('기존 고전 매트 9종의 전용 시범', () => {
  it('정확한 ID만 읽고 일반 운동과 소도구 변형은 별도로 처리한다', () => {
    for (const id of [
      'toString',
      '__proto__',
      'crawled-mat-saw',
      'crawled-mat-corkscrew--var-roller',
    ]) {
      expect(isClassicalMatCorrection(id)).toBe(false);
      expect(sampleClassicalMatCorrection(id, 0)).toBeUndefined();
    }
  });

  it.each(ids)('%s의 정점과 양쪽 복귀 경로에서 관절, 방향, 접지를 유지한다', (id) => {
    const start = frame(id, 0);
    const turn = frame(id, 1);
    const focus = start.trajectoryFocus;
    expect(start.rigId).toBe(id);
    expect(start.rigScope).toBe('dedicated-3d-rig');
    expect(start.poseFeatureKo).toMatch(/[가-힣]/);
    expect(d(start[focus], turn[focus])).toBeGreaterThan(0.02);
    expect(frame(id, Number.NaN)).toEqual(start);
    for (const returning of [false, true]) {
      const atlas = frame(id, PHASE_3D_RAW_T.end, returning);
      expect(d(atlas[focus], start[focus])).toBeGreaterThan(0.003);
      expect(d(atlas[focus], turn[focus])).toBeGreaterThan(0.003);
      let previous = start;
      let last = resolveStudio3DBody(start);
      let reachError = 0,
        maxStep = 0,
        maxDirectionStep = 0,
        minHeight = Infinity,
        minSeparation = Infinity;
      for (let i = 0; i <= 250; i++) {
        const rig = frame(id, i / 250, returning);
        const b = resolveStudio3DBody(rig);
        for (const side of sides) {
          reachError = Math.max(
            reachError,
            d(b[`${side}Ankle`], rig[`${side}Foot`]),
            d(b[`${side}Wr`], rig[`${side}Hand`]),
          );
          for (const joint of ['Knee', 'Elb', 'Wr', 'Ankle'] as const) {
            const key = `${side}${joint}` as const;
            minHeight = Math.min(minHeight, b[key][2]);
            maxStep = Math.max(maxStep, d(b[key], last[key]));
            minSeparation = Math.min(minSeparation, d(b[`l${joint}`], b[`r${joint}`]));
          }
          for (const suffix of ['FootForward', 'HandForward'] as const) {
            const key = `${side}${suffix}` as const;
            const direction = rig[key]!;
            maxDirectionStep = Math.max(maxDirectionStep, d(direction, previous[key]!));
            reachError = Math.max(reachError, Math.abs(1 - Math.hypot(...direction)));
          }
        }
        previous = rig;
        last = b;
      }
      expect(reachError).toBeLessThan(0.0001);
      expect(minHeight).toBeGreaterThan(0.078);
      expect(minSeparation).toBeGreaterThan(0.067);
      expect(maxStep).toBeLessThan(0.04);
      expect(maxDirectionStep).toBeLessThan(0.067);
      for (const [u, edge] of [
        [1e-7, start],
        [1 - 1e-7, turn],
      ] as const) {
        const near = frame(id, u, returning);
        for (const key of [
          'pelvis',
          'spineMid',
          'chest',
          'rHand',
          'lHand',
          'rFoot',
          'lFoot',
        ] as const) {
          expect(d(edge[key], near[key])).toBeLessThan(0.00001);
        }
      }
    }
  });

  it('더블 레그 스트레치는 양쪽을 동시에 펴고 팔은 바깥으로 돌아온다', () => {
    const id = 'crawled-mat-double-leg-stretch';
    for (const t of steps) {
      const rig = frame(id, t);
      expect(rig.lFoot[0]).toBe(rig.rFoot[0]);
      expect(rig.lFoot[2]).toBe(rig.rFoot[2]);
      expect(rig.chest).toEqual(frame(id, 0).chest);
    }
    expect(frame(id, 1).rFoot[0] - frame(id, 0).rFoot[0]).toBeGreaterThan(0.3);
    expect(frame(id, 0.5, true).rHand[1] - frame(id, 0.5).rHand[1]).toBeGreaterThan(0.35);
  });

  it('코크스크류는 좌우 반원을 이어 한 바퀴를 돌고, 잭나이프는 골반을 들어 다리를 세운다', () => {
    const cork = 'crawled-mat-corkscrew';
    const jack = 'crawled-mat-jack-knife';
    for (const t of steps) {
      for (const id of [cork, jack] as const) {
        const pose = frame(id, t);
        expect(pose.rHand).toEqual(frame(id, 0).rHand);
        expect(pose.chest).toEqual(frame(id, 0).chest);
        expect(d(pose.lFoot, pose.rFoot)).toBeLessThan(0.117);
      }
    }
    expect(frame(cork, 0.5).lFoot[1]).toBeGreaterThan(0.12);
    expect(frame(cork, 0.5, true).rFoot[1]).toBeLessThan(-0.12);
    expect(frame(jack, 0.57).rFoot[0]).toBeLessThan(-0.4);
    expect(frame(jack, 1).pelvis[2]).toBeGreaterThan(0.49);
    expect(Math.abs(frame(jack, 1).rFoot[0] - frame(jack, 1).pelvis[0])).toBeLessThan(0.055);
  });

  it('싱글 레그 킥은 두 팔꿈치와 무릎을 고정하고 두 번씩 교대로 접는다', () => {
    const id = 'crawled-mat-single-leg-kick';
    const initial = resolveStudio3DBody(frame(id, 0));
    for (const t of steps) {
      const body = resolveStudio3DBody(frame(id, t));
      for (const side of sides) {
        expect(d(body[`${side}Elb`], initial[`${side}Elb`])).toBeLessThan(0.0001);
        expect(d(body[`${side}Knee`], initial[`${side}Knee`])).toBeLessThan(0.0001);
      }
      expect(Math.min(body.lAnkle[2], body.rAnkle[2])).toBeLessThan(0.15);
    }
    expect(frame(id, 0.75).rFoot[0]).toBeLessThan(frame(id, 0.875).rFoot[0]);
    expect(frame(id, 1).rFoot[0]).toBeLessThan(frame(id, 0.875).rFoot[0]);
    expect(frame(id, 0).lFoot[2]).toBe(frame(id, 1).rFoot[2]);
  });

  it('넥 풀은 양손으로 머리 뒤를 받치고 뒤꿈치를 매트에 둔다', () => {
    const id = 'crawled-mat-neck-pull';
    for (const t of steps) {
      for (const back of [false, true]) {
        const r = frame(id, t, back);
        expect(d(r.rHand, r.chest)).toBeLessThan(0.21);
        expect(r.rFoot).toEqual(frame(id, 0).rFoot);
        expect(r.lFoot).toEqual(frame(id, 0).lFoot);
      }
    }
    expect(frame(id, 1).chest[0]).toBeGreaterThan(frame(id, 1).pelvis[0]);
  });

  it('부메랑은 다리 교차를 바꾸고 복귀할 때 티저와 등 뒤 뻗기를 지난다', () => {
    const id = 'crawled-mat-boomerang';
    for (const t of steps) expect(d(frame(id, t).rHand, frame(id, 0).rHand)).toBeLessThan(0.0001);
    expect(frame(id, 0.71).rFoot[2]).toBeLessThan(frame(id, 0.71).lFoot[2]);
    expect(frame(id, 0.86).rFoot[1]).toBeGreaterThan(frame(id, 0.86).lFoot[1]);
    expect(frame(id, 1).rFoot[2]).toBeGreaterThan(frame(id, 1).lFoot[2]);
    for (const returning of [false, true]) {
      for (const t of steps) {
        const r = frame(id, t, returning);
        const b = resolveStudio3DBody(r);
        expect(b.rKnee[1] - b.lKnee[1]).toBeGreaterThan(0.145);
        expect(d(b.lAnkle, b.rAnkle)).toBeGreaterThan(0.1);
        if (returning && t >= 0.04 && t <= 0.14) {
          expect(r.rHand[1] - r.lHand[1]).toBeGreaterThan(0.4);
        }
      }
    }
    const teaser = frame(id, 0.43, true);
    expect(teaser.chest[2]).toBeGreaterThan(0.4);
    expect(teaser.rFoot[2]).toBeGreaterThan(0.52);
    expect(teaser.rHand[0]).toBeGreaterThan(teaser.pelvis[0]);
    const folded = frame(id, 0.17, true);
    expect(folded.rHand[0]).toBeLessThan(folded.pelvis[0]);
  });

  it('씰은 세 차례 발을 맞대고 발목을 놓지 않은 채 구른다', () => {
    const id = 'crawled-mat-seal';
    let taps = 0,
      closed = false;
    for (const t of steps) {
      const rig = frame(id, t);
      const together = d(rig.lFoot, rig.rFoot) < 0.102;
      if (together && !closed) taps++;
      closed = together;
      expect(d(rig.rFoot, rig.rHand)).toBeLessThan(0.097);
      expect(d(rig.lFoot, rig.lHand)).toBeLessThan(0.097);
    }
    expect(taps).toBe(3);
    expect(frame(id, 1).chest[2]).toBeLessThan(frame(id, 1).pelvis[2]);
  });

  it('컨트롤 밸런스는 윗등 지지와 발목 접점을 지키며 두 다리를 바꾼다', () => {
    const id = 'crawled-mat-control-balance';
    for (const t of steps) {
      const r = frame(id, t);
      expect(r.chest).toEqual(frame(id, 0).chest);
      expect(r.pelvis).toEqual(frame(id, 0).pelvis);
      expect(Math.min(d(r.lHand, r.lFoot), d(r.rHand, r.rFoot))).toBeLessThan(0.098);
    }
    expect(frame(id, 0).lFoot[2]).toBeGreaterThan(1.2);
    expect(frame(id, 1).rFoot[2]).toBeGreaterThan(1.2);
  });

  it('서서 시작하는 푸시업은 발볼을 고정한 채 네 번 손을 옮기고 팔을 굽힌다', () => {
    const id = 'crawled-mat-pilates-pushup';
    const strides: string[] = [];
    let last = '';
    for (let i = 0; i <= 500; i++) {
      const t = i / 500;
      const r = frame(id, t);
      const toe = r.rFoot.map((v, k) => v + 0.131 * r.rFootForward![k]);
      expect(toe[0]).toBeCloseTo(-0.472, 2);
      expect(toe[2]).toBeCloseTo(0.07, 5);
      if (t < 0.264) continue;
      const moving = r.lHand[2] > 0.084 ? 'left' : r.rHand[2] > 0.084 ? 'right' : '';
      if (moving && moving !== last) strides.push(moving);
      last = moving;
      expect(Math.min(r.lHand[2], r.rHand[2])).toBeCloseTo(0.083, 5);
    }
    expect(strides).toEqual(['left', 'right', 'left', 'right']);
    expect(frame(id, 0).chest[2]).toBeGreaterThan(1.2);
    expect(frame(id, 0.856).chest[2] - frame(id, 1).chest[2]).toBeGreaterThan(0.24);
    expect(frame(id, 1).lHand).toEqual(frame(id, 0.856).lHand);
  });
});
