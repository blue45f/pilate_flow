import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../completePilatesSpecialtyRepertoire';
import {
  hasSeparateReturnPath,
  type Universal3DPoseRig,
  type Vec3,
} from '../universal3dExerciseRigs';
import { resolveStudio3DBody } from '../../utils/realtimeStudio3dEngine';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import {
  cadillacPushThroughBarPos,
  minus,
  plus,
  scale,
} from '../../features/motionEvidenceReview/kinematics/pose';
import { BED } from '../../features/motionEvidenceReview/kinematics/cadillac';
import { pedalAt, SEAT } from '../../features/motionEvidenceReview/kinematics/chair';
import { contactRefinements } from './contactRefinements';
import { isUpperContactExercise } from './upperSupport';

type Id = keyof typeof contactRefinements;
const steps = Array.from({ length: 21 }, (_, i) => i / 20);
const sides = ['l', 'r'] as const;
const at = (id: Id, t: number) => sampleStudio3DMotionRig(ALL_INTERNALIZED_BY_ID.get(id)!, t);
const distance = (a: Vec3, b: Vec3) => Math.hypot(...minus(a, b));
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function pointSegmentDistance(p: Vec3, a: Vec3, b: Vec3) {
  const v = minus(b, a);
  const t = Math.min(1, Math.max(0, dot(v, minus(p, a)) / dot(v, v)));
  return distance(p, plus(a, scale(v, t)));
}

function sole(r: Universal3DPoseRig, side: (typeof sides)[number], reach: number, depth = 0) {
  const f = r[`${side}FootForward`]!;
  return plus(plus(r[`${side}Foot`], scale(f, reach)), [f[2] * depth, 0, -f[0] * depth]);
}

describe('강사 시범과 실제 지지점', () => {
  it('기존 동작만 보정하고 관찰용 시범의 구분을 유지한다', () => {
    for (const id of Object.keys(contactRefinements)) {
      expect(ALL_INTERNALIZED_BY_ID.has(id), id).toBe(true);
      expect(isUpperContactExercise(id), id).toBe(true);
    }
    for (const id of [
      'world-cadillac-cadillac-guillotine',
      'world-cadillac-pushthrough-single-leg-tower',
      'world-reformer-reformer-front-splits-hands-free',
    ] as const) {
      expect(at(id, 0).rigScope).toBe('procedural-3d-synthesis');
    }
  });

  it('몽키는 같은 바에 손과 발을 어긋나게 놓고 무릎을 펴며 바를 올린다', () => {
    const id = 'crawled-cadillac-monkey';
    let span = 0;
    for (const t of steps) {
      const r = at(id, t),
        b = resolveStudio3DBody(r);
      const [x, z] = cadillacPushThroughBarPos(r.pushthroughDeg!, r.pushthroughPivot);
      for (const s of sides) {
        const sign = s === 'l' ? -1 : 1;
        expect(distance(b[`${s}Wr`], [x, sign * 0.236, z])).toBeLessThan(1e-6);
        expect(distance(sole(r, s, 0.151), [x, sign * 0.09, z])).toBeLessThan(1e-6);
        expect(Math.abs(b[`${s}Elb`][1]) - Math.abs(b[`${s}Knee`][1])).toBeGreaterThan(0.1);
        // Model-space centerline margin guards against the previous upper-arm/shin
        // surface overlap; it is not a clinical clearance threshold.
        const shoulder = b[`${s}Sh`];
        const upper = minus(b[`${s}Elb`], shoulder);
        for (const u of steps) {
          expect(
            pointSegmentDistance(plus(shoulder, scale(upper, u)), b[`${s}Knee`], b[`${s}Ankle`]),
          ).toBeGreaterThan(0.065);
        }
      }
      expect(b.rKnee[1] - b.lKnee[1]).toBeGreaterThan(0.16);
      const d = distance(b.rHip, b.rAnkle);
      expect(d).toBeGreaterThanOrEqual(span);
      span = d;
    }
    expect(span).toBeGreaterThan(0.77);
  });

  it('타워와 브리지는 손을 베드에 둔 채 발볼 또는 발아치로 바를 받친다', () => {
    for (const id of [
      'crawled-cadillac-tower-prep',
      'ex-bridging-02',
      'world-cadillac-cadillac-guillotine',
      'world-cadillac-pushthrough-single-leg-tower',
    ] as const)
      for (const t of steps) {
        const r = at(id, t),
          [x, z] = cadillacPushThroughBarPos(r.pushthroughDeg!, r.pushthroughPivot);
        const arch = id === 'ex-bridging-02';
        for (const side of sides) {
          expect(r[`${side}Hand`][2]).toBeCloseTo(BED + 0.035, 6);
          if (id === 'world-cadillac-pushthrough-single-leg-tower' && side === 'l') {
            expect(r.lFoot[2] - r.pelvis[2]).toBeGreaterThan(0.76);
            expect(Math.abs(r.lFoot[0] - x)).toBeGreaterThan(0.2);
            continue;
          }
          const lane = (side === 'l' ? -1 : 1) * (arch ? 0.112 : 0.097);
          expect(
            distance(sole(r, side, arch ? 0.091 : 0.151, arch ? 0.037 : 0), [x, lane, z]),
          ).toBeLessThan(1e-6);
        }
      }
  });

  it('캐딜락 옆누운 자전거는 이름과 상관없이 위쪽 발로 한 바퀴를 그리고 기둥을 잡는다', () => {
    const id = 'world-cadillac-cadillac-side-bend-trapeze';
    const first = at(id, 0);
    for (const suffix of ['', '--var-pulse', '--var-hold']) {
      const e = ALL_INTERNALIZED_BY_ID.get(id + suffix)!;
      const renamed = { ...e, nameKo: '수업 동작', nameEn: 'Lesson' };
      expect(hasSeparateReturnPath(e)).toBe(true);
      expect(hasSeparateReturnPath({ ...e, props: ['loop-band'] })).toBe(false);
      for (const back of [false, true]) {
        for (const t of steps) {
          const r = sampleStudio3DMotionRig(e, t, back);
          const other = sampleStudio3DMotionRig(renamed, t, back);
          const b = resolveStudio3DBody(r);
          expect(r.sideLegSpring).toBe('left');
          expect(r.lGrip).toBe('post');
          expect(r.lHand).toEqual([1.05, 0.31, 0.946]);
          expect(r.rHand).toEqual(first.rHand);
          expect(r.rFoot).toEqual(first.rFoot);
          expect(r.pelvis).toEqual(first.pelvis);
          expect(r.lFoot).toEqual(other.lFoot);
          expect(r.lKneePole).toEqual(other.lKneePole);
          expect(b.lKnee[2]).toBeCloseTo(b.lHip[2], 6);
          expect(b.lAnkle[2]).toBeCloseTo(b.lHip[2], 6);
          expect(b.lKnee[1]).toBeLessThan(b.lHip[1] + 0.03);
          expect(distance(b.lAnkle, b.lHip)).toBeGreaterThan(0.54);
          expect(distance(b.lWr, r.lHand)).toBeLessThan(1e-6);
        }
      }
      const front = sampleStudio3DMotionRig(e, 0.4);
      const fold = sampleStudio3DMotionRig(e, 1);
      const back = sampleStudio3DMotionRig(e, 0.5, true);
      expect(front.lFoot[1]).toBeLessThan(-0.35);
      expect(distance(front.lFoot, resolveStudio3DBody(front).lHip)).toBeGreaterThan(0.77);
      expect(distance(fold.lFoot, resolveStudio3DBody(fold).lHip)).toBeLessThan(0.57);
      expect(back.lFoot[1]).toBeGreaterThan(0.35);
      expect(front.lFoot[1]).toBeLessThan(back.lFoot[1] - 0.7);
    }
    // The band variant displays the original demonstration in the lesson.
    expect(isUpperContactExercise(id + '--var-loopband')).toBe(false);
  });

  it('스프링을 건 다리와 트라피즈의 지지 장치를 구분한다', () => {
    for (const t of steps) {
      const glute = at('world-cadillac-cadillac-prone-legspring-glute-lift', t);
      const curl = at('world-cadillac-legsprings-prone-hamstring-curl', t);
      expect(glute.sideLegSpring).toBe('right');
      expect(curl.legSprings).toBe(true);
      for (const r of [glute, curl]) {
        expect(distance(r.lHand, r.rHand)).toBeGreaterThan(0.34);
        expect(r.rHand[2]).toBeCloseTo(BED + 0.054, 6);
      }
      const r = at('world-cadillac-trapeze-breathing', t);
      expect(r.trapezeStrap).toBe(true);
      expect(r.pushthroughDeg).toBeUndefined();
      for (const s of sides) {
        const [x, , z] = r[`${s}Hand`];
        expect([x, z]).toEqual(r.rolldownBar);
      }
    }
  });

  it('체어의 한 발 펌프와 마주 보는 프로그는 앞꿈치로 페달을 밟는다', () => {
    for (const t of steps) {
      const pump = at('crawled-chair-standing-leg-pump', t);
      expect(pump.lFoot).toEqual([0.58, 0.12, 0.082]);
      expect(distance(sole(pump, 'r', 0.139), pedalAt(pump.pedalDeg!, -0.09, 0.013))).toBeLessThan(
        1e-6,
      );
      const frog = at('world-chair-chair-frog-facing-front', t);
      for (const s of sides) {
        const sign = s === 'l' ? 1 : -1;
        expect(
          distance(sole(frog, s, 0.139), pedalAt(frog.pedalDeg!, sign * 0.109, 0.013)),
        ).toBeLessThan(1e-6);
        expect(frog[`${s}Hand`]).toEqual([0.134, sign * 0.224, SEAT + 0.035]);
      }
    }
  });

  it('손으로 누르는 체어 동작은 정해진 손만 페달을 따라간다', () => {
    for (const t of steps) {
      const press = at('expanded-chair-long-back-arm', t);
      const side = at('expanded-chair-mermaid-kneeling', t);
      const one = at('expanded-chair-push-down-one-arm', t);
      const v = at('world-chair-chair-reverse-pike', t);
      for (const s of sides) {
        const sign = s === 'l' ? -1 : 1;
        expect(press[`${s}Hand`]).toEqual(pedalAt(press.pedalDeg!, sign * 0.202, 0.035));
        expect(v[`${s}Hand`]).toEqual(pedalAt(v.pedalDeg!, -sign * 0.128, 0.035));
        expect(resolveStudio3DBody(side)[`${s}Knee`][2]).toBeCloseTo(0.05, 3);
        expect(one[`${s}Foot`][2]).toBe(0.082);
      }
      expect(side.lHand).toEqual(pedalAt(side.pedalDeg!, 0.029, 0.035));
      expect(side.rHand[2]).toBeGreaterThan(0.99);
      expect(one.lHand).toEqual(pedalAt(one.pedalDeg!, 0.092, 0.035));
      // Keep the original 305 mm pelvis-to-chest floor throughout all 21
      // samples without moving either planted foot or the pressing hand.
      expect(distance(one.pelvis, one.chest)).toBeGreaterThanOrEqual(0.305);
      expect(distance(one.pelvis, one.chest)).toBeLessThanOrEqual(0.57);
      expect(one.lFoot).toEqual([0.769, 0.109, 0.082]);
      expect(one.rFoot).toEqual([0.769, -0.109, 0.082]);
      expect(one.rHand[1]).toBeLessThan(-0.6);
      expect(one.chest[0]).toBeGreaterThan(0.5);
    }
  });

  it('리포머와 배럴에서 각각 발등, 양발, 가로대로 몸을 지지한다', () => {
    for (const t of steps) {
      const box = at('ex-core-02', t);
      expect(box.shortBoxStrapFoot).toBe('both');
      expect(distance(box.lHand, box.rHand)).toBeGreaterThan(0.22);
      const split = at('world-reformer-reformer-front-splits-hands-free', t);
      expect(split.lFoot).toEqual([0.713, -0.061, 0.652]);
      expect(split.rFoot[0] - split.carriageX!).toBeCloseTo(-0.108, 6);
      expect(split.chest[2] - split.pelvis[2]).toBeGreaterThan(0.4);
      const swan = at('ex-extension-02', t);
      expect(swan.lFoot[2]).toBeCloseTo(0.58, 2);
      expect(swan.rFoot[2]).toBeCloseTo(0.58, 2);
    }
  });

  it('블록 위 골반과 한 팔 뻗기의 반대 손은 고정한다', () => {
    for (const t of steps) {
      const rotation = at('world-mat-yogablock-seated-posture-twist', t);
      expect(rotation.yogaBlockCenter).toEqual([-0.14, 0, 0.0985]);
      expect(rotation.supportZ).toBeCloseTo(0.151, 6);
      expect(rotation.pelvis[2] - rotation.supportZ!).toBeCloseTo(0.093, 6);
      expect(rotation.pelvisRight).toEqual([0, 1, 0]);
      const reach = at('original-mat-seated-arm-reach--var-one-arm', t);
      expect(reach.lHand).toEqual(at('original-mat-seated-arm-reach--var-one-arm', 0).lHand);
      expect(reach.rHand[0] - reach.pelvis[0]).toBeGreaterThan(0.3);
      const curl = at('world-mat-oblique-chest-lift', t);
      expect(curl.lHand[2]).toBeGreaterThan(0.1);
      expect(curl.rHand[2]).toBeGreaterThan(0.1);
      expect(distance(curl.rHand, curl.lHand)).toBeGreaterThan(0.31);
    }
  });

  it('타워 준비는 골반을 들지 않고 무릎만 펴며 바를 움직인다', () => {
    const id = 'world-cadillac-cadillac-guillotine--var-prep';
    const initial = at(id, 0);
    for (const t of steps) {
      const r = at(id, t);
      expect(r.pelvis).toEqual(initial.pelvis);
      expect(r.lHand).toEqual(initial.lHand);
      expect(r.trajectoryFocus).toBe('rFoot');
      const [x, z] = cadillacPushThroughBarPos(r.pushthroughDeg!, r.pushthroughPivot);
      for (const side of sides) {
        const lane = side === 'l' ? -0.097 : 0.097;
        expect(distance(sole(r, side, 0.151), [x, lane, z])).toBeLessThan(1e-6);
      }
    }
    expect(at(id, 1).rFoot[2] - initial.rFoot[2]).toBeGreaterThan(0.1);
  });

  it('32개 타이밍 변형은 재생 시간을 제외한 원형 자세와 지지점을 그대로 쓴다', () => {
    const variants = Object.keys(contactRefinements).filter(
      (id) =>
        id !== 'world-cadillac-cadillac-guillotine--var-prep' &&
        /--var-(hold|pulse|prep)$/.test(id),
    );
    expect(variants).toHaveLength(32);
    for (const id of variants) {
      const variant = ALL_INTERNALIZED_BY_ID.get(id)!;
      const base = ALL_INTERNALIZED_BY_ID.get(id.split('--var-')[0]!)!;
      for (const returning of [false, true])
        for (const t of [0, 0.24, 0.65, 1]) {
          const source = sampleStudio3DMotionRig(base, t, returning);
          const r = sampleStudio3DMotionRig(variant, t, returning);
          for (const k of [
            'pelvis',
            'chest',
            'lHand',
            'rHand',
            'lFoot',
            'rFoot',
            'carriageX',
            'pedalDeg',
            'pushthroughDeg',
            'rolldownBar',
            'trapezeStrap',
            'shortBoxStrapFoot',
            'sideLegSpring',
            'lGrip',
            'rGrip',
          ] as const) {
            expect(r[k], id + ' ' + k).toEqual(source[k]);
          }
        }
    }
  });

  it('미니볼과 고리 밴드는 원래 기구를 유지하며 다리에 놓는다', () => {
    for (const t of steps) {
      const sling = at('world-cadillac-trapeze-breathing--var-miniball', t);
      expect(sling.trapezeStrap).toBe(true);
      const reverse = at('world-chair-chair-reverse-pike--var-miniball', t);
      expect(reverse.pedalDeg).toBeDefined();
      const block = at('world-mat-yogablock-seated-posture-twist--var-miniball', t);
      expect(block.yogaBlockCenter).toBeDefined();
      for (const r of [sling, reverse, block]) expect(r.propPlacement).toBe('knees');
      expect(at('world-chair-chair-frog-facing-front--var-loopband', t).propPlacement).toBe(
        'thighs',
      );
    }
  });

  it('로잉과 플로우에서 줄 길이가 일정하며 손이 레일 밖을 지나간다', () => {
    function length(r: Universal3DPoseRig, s: (typeof sides)[number]) {
      const [x, y, z] = r[`${s}Hand`];
      return r.carriageX! + Math.hypot(x + 1.095, Math.abs(y) - 0.275, z - 0.64);
    }
    for (const id of [
      'expanded-reformer-rowing-sternum',
      'world-reformer-longbox-pulling-straps-plow',
    ] as const) {
      const origin = at(id, 0);
      for (const t of steps) {
        const r = at(id, t),
          b = resolveStudio3DBody(r);
        expect(r.ropeToHands).toBe(true);
        for (const side of sides) {
          expect(length(r, side)).toBeCloseTo(length(origin, side), 8);
          expect(distance(b[`${side}Hip`], b[`${side}Ankle`])).toBeGreaterThan(0.76);
          const [, y, z] = b[`${side}Wr`];
          if (r.withLongbox && z < 0.45) expect(Math.abs(y)).toBeGreaterThan(0.38);
        }
      }
    }
  });

  it('바렐 등 받침과 매트 티저는 어깨를 지나 두 팔을 길게 뻗는다', () => {
    for (const t of steps) {
      const barrel = at('expanded-barrel-back-stretch', t);
      // Shoulder blades and sacrum sit outside the radius of the padded vault.
      const clearance = ([x, , z]: Vec3) => Math.hypot(x + 0.3, z - 0.55) - 0.33;
      expect(clearance(barrel.pelvis)).toBeGreaterThan(0.115);
      expect(clearance(barrel.chest)).toBeGreaterThan(0.1);
      const teaser = at('crawled-mat-teaser-classic', t);
      for (const r of [barrel, teaser]) {
        const b = resolveStudio3DBody(r);
        expect(distance(b.rSh, b.rWr)).toBeCloseTo(0.532, 6);
        if (r === teaser) expect(distance(b.rHip, b.rAnkle)).toBeCloseTo(0.78, 6);
      }
    }
  });

  it('머메이드와 쏘우의 손끝이 얼굴과 발의 바깥을 지난다', () => {
    const id = 'world-mat-seated-mermaid-rotation';
    for (const t of steps) {
      const r = at(id, t);
      expect(r.rHand).toEqual(at(id, 0).rHand);
      expect(distance(r.rFoot, r.lFoot)).toBeCloseTo(0.15, 6);
    }
    expect(at(id, 0.54).lHand[0]).toBeGreaterThan(0.27);
    const saw = ALL_INTERNALIZED_BY_ID.get('crawled-mat-saw')!;
    const handOver = sampleStudio3DMotionRig(saw, 0.875);
    expect(handOver.rHand[2]).toBeGreaterThan(0.32);
    const past = sampleStudio3DMotionRig(saw, 1);
    expect(past.rHand[1]).toBeLessThan(past.lFoot[1] - 0.08);
    expect(past.rHand[2]).toBeLessThan(handOver.rHand[2] - 0.12);
  });
});
