import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../completePilatesSpecialtyRepertoire';
import {
  hasDedicated3DExerciseRig,
  hasSeparateReturnPath,
  sampleUniversal3DExerciseRig,
  type Vec3,
} from '../universal3dExerciseRigs';
import { resolveStudio3DBody } from '../../utils/realtimeStudio3dEngine';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { minus, plus, scale, unit } from '../../features/motionEvidenceReview/kinematics/pose';
import { isSideSupportCorrection } from './sideSupport';
import { isSeatedSupportCorrection } from './seatedSupport';
import {
  isUpperSupportCorrection,
  isUpperContactExercise,
  hasUpperContactReturnPath,
  correctionForUpperContact,
  sampleUpperSupportCorrection,
  type UpperSupportCorrectionId,
} from './upperSupport';

const ids = [
  'ex-upper-02',
  'expanded-reformer-rowing-from-chest',
  'expanded-reformer-rowing-from-hips',
  'world-reformer-seated-offering--var-rotation',
  'crawled-reformer-stomach-massage-reach-twist',
  'expanded-mat-side-bend',
  'world-mat-bosu-side-plank',
  'world-reformer-shortbox-side-situp',
  'world-mat-double-straight-leg-stretch--var-circle',
  'ex-upper-02--var-rotation',
  'expanded-mat-side-bend--var-hold',
  'expanded-mat-side-bend--var-prep',
  'expanded-reformer-rowing-from-chest--var-rotation',
  'crawled-reformer-stomach-massage-reach-twist--var-pulse',
  'crawled-reformer-stomach-massage-reach-twist--var-hold',
  'world-mat-bosu-side-plank--var-hold',
  'world-mat-bosu-side-plank--var-prep',
  'world-reformer-shortbox-side-situp--var-hold',
  'world-reformer-shortbox-side-situp--var-pulse',
  'world-reformer-shortbox-side-situp--var-prep',
  'expanded-reformer-rowing-from-hips--var-pulse',
] as const satisfies readonly UpperSupportCorrectionId[];
const frame = (n: number, t: number, back = false) =>
  sampleStudio3DMotionRig(ALL_INTERNALIZED_BY_ID.get(ids[n])!, t, back);
const distance = (a: Vec3, b: Vec3) => Math.hypot(...minus(a, b));
const horizontal = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const steps = Array.from({ length: 61 }, (_, i) => i / 60);
const sides = ['l', 'r'] as const;

describe('리포머 팔 동작과 옆면 지지', () => {
  it('기존 시범의 분류와 편집한 수업을 지키며 21개의 경로만 선택한다', () => {
    const selected = Array.from(ALL_INTERNALIZED_BY_ID.values()).filter((e) =>
      isUpperSupportCorrection(e.id),
    );
    expect(selected.map((e) => e.id).sort()).toEqual([...ids].sort());
    expect(selected.filter(hasDedicated3DExerciseRig)).toHaveLength(5);
    for (const e of selected) {
      expect(isSideSupportCorrection(e.id) || isSeatedSupportCorrection(e.id)).toBe(false);
      expect(sampleUpperSupportCorrection({ ...e, box: 'long-box' }, 0.5)).toBeUndefined();
      expect(sampleUpperSupportCorrection({ ...e, props: ['loop-band'] }, 0.5)).toBeUndefined();
      expect(
        sampleUpperSupportCorrection({ ...e, parentArchetypeId: 'custom' }, 0.5),
      ).toBeUndefined();
    }
    expect(isUpperSupportCorrection('toString')).toBe(false);
  });

  it.each(ids)('%s에서 손목과 발목이 도달 범위 안에 머물며 앞뒤 재생과 탐색이 이어진다', (id) => {
    const i = ids.indexOf(id),
      e = ALL_INTERNALIZED_BY_ID.get(id)!;
    const start = frame(i, 0),
      peak = frame(i, 1);
    expect(start.rigId).toBe(id);
    expect(start.rigScope).toBe(
      hasDedicated3DExerciseRig(e) ? 'dedicated-3d-rig' : 'procedural-3d-synthesis',
    );
    expect(sampleUpperSupportCorrection(e, -0.1)).toEqual(start);
    expect(sampleUpperSupportCorrection(e, 1.1)).toEqual(peak);
    expect(sampleUpperSupportCorrection(e, Number.NaN)).toEqual(start);
    expect(frame(i, 0.573, true)).toEqual(sampleUpperSupportCorrection(e, 0.573));
    expect(distance(start[start.trajectoryFocus], peak[peak.trajectoryFocus])).toBeGreaterThan(
      0.08,
    );
    let closest = 1,
      error = 0,
      step = 0,
      straight = 1;
    let previous = resolveStudio3DBody(start);
    for (let j = 1; j <= 200; j++) {
      const r = frame(i, j / 200),
        b = resolveStudio3DBody(r);
      for (const side of sides) {
        const w = b[`${side}Wr`],
          elbow = b[`${side}Elb`],
          ankle = b[`${side}Ankle`];
        closest = Math.min(closest, distance(w, b[`${side}Sh`]));
        error = Math.max(error, distance(w, r[`${side}Hand`]), distance(ankle, r[`${side}Foot`]));
        straight = Math.min(straight, dot(unit(minus(w, elbow)), r[`${side}HandForward`]!));
        for (const joint of ['Wr', 'Elb', 'Knee', 'Ankle'] as const) {
          const key = `${side}${joint}` as const;
          step = Math.max(step, distance(b[key], previous[key]));
        }
      }
      previous = b;
    }
    expect(error).toBeLessThan(1e-5);
    expect(closest).toBeGreaterThan(0.16);
    expect(step).toBeLessThan(0.033);
    expect(straight).toBeGreaterThan(Math.cos((75 * Math.PI) / 180));
  });

  it.each([0, 1, 2, 3, 9, 12, 20])(
    '손잡이를 밀거나 가슴을 돌릴 때 양쪽 로프 길이가 유지된다 (%i)',
    (i) => {
      const rope = (t: number, side: 'l' | 'r') => {
        const r = frame(i, t);
        expect(r.ropeToHands).toBe(true);
        return (
          r.carriageX! + distance(r[`${side}Hand`], [-1.095, side === 'l' ? -0.275 : 0.275, 0.64])
        );
      };
      const length = rope(0, 'r');
      for (const t of steps) for (const side of sides) expect(rope(t, side)).toBeCloseTo(length, 7);
      const start = frame(i, 0),
        end = frame(i, 1);
      expect(end.rHand[2] - start.rHand[2]).toBeGreaterThan(0.19);
      const leftShift =
        frame(i, i === 3 ? 0.59 : 1).lHand[1] + frame(i, i === 3 ? 0.59 : 1).rHand[1];
      if ([3, 9, 12].includes(i)) expect(leftShift).toBeGreaterThan(0.09);
      else expect(leftShift).toBeCloseTo(0, 6);
    },
  );

  it.each([4, 13, 14])('회전하는 동안 양쪽 발볼이 중간 높이 풋바를 따라간다 (%i)', (i) => {
    const start = frame(i, 0),
      end = frame(i, 1);
    expect(start.carriageX! - end.carriageX!).toBeGreaterThan(0.1);
    expect(end.rHand[0]).toBeLessThan(end.pelvis[0] - 0.3);
    for (const t of steps) {
      const r = frame(i, t);
      for (const side of sides) {
        const toe = plus(r[`${side}Foot`], scale(r[`${side}FootForward`]!, 0.14));
        expect(Math.hypot(toe[0] - 0.85, toe[2] - 0.53)).toBeCloseTo(0.033, 6);
        expect(toe[1]).toBeCloseTo(side === 'l' ? -0.119 : 0.119, 6);
      }
    }
  });

  it.each([5, 6, 10, 11, 15, 16])(
    '옆으로 버틸 때 손바닥이나 돔의 팔꿈치가 밀리지 않는다 (%i)',
    (i) => {
      const isDome = [6, 15, 16].includes(i),
        kneeling = i === 11 || i === 16;
      const start = frame(i, 0);
      expect(frame(i, 1).pelvis[2] - start.pelvis[2]).toBeGreaterThan(0.17);
      for (const t of steps) {
        const r = frame(i, t),
          b = resolveStudio3DBody(r);
        if (isDome) {
          expect(r.bosuCenter).toEqual([-0.447, 0, 0.046]);
          expect(distance(b.lElb, [-0.447, 0, 0.288])).toBeLessThan(1e-6);
        } else {
          expect(r.bosuCenter).toBeUndefined();
          expect(distance(b.lWr, [-0.61, 0, 0.093])).toBeLessThan(1e-6);
        }
        if (kneeling) {
          expect(horizontal(b.lKnee, [0.383, 0, 0])).toBeLessThan(1e-6);
          expect(b.lKnee[2]).toBeCloseTo(0.1 - 0.011 * t * t * (3 - 2 * t), 6);
          expect(b.rAnkle[2]).toBeCloseTo(0.1144, 6);
        } else {
          expect(distance(b.lAnkle, start.lFoot)).toBeLessThan(1e-6);
          expect(distance(b.lAnkle, b.rAnkle)).toBeLessThan(0.114);
          if (t === 1) {
            for (const side of sides) {
              expect(distance(b[`${side}Hip`], b[`${side}Ankle`])).toBeGreaterThan(0.776);
            }
          }
        }
      }
    },
  );

  it.each([7, 17, 18, 19])('박스에 앉은 채 고정 고리에 윗발을 걸고 기울인다 (%i)', (i) => {
    const start = frame(i, 0);
    expect(start.chest[2] - frame(i, 1).chest[2]).toBeGreaterThan(0.12);
    for (const t of steps) {
      const r = frame(i, t);
      expect(r.withShortbox).toBe(true);
      expect(r.shortBoxStrapFoot).toBe('right');
      expect(r.ropeToHands).toBeFalsy();
      expect(r.rFoot).toEqual([0.807, -0.006, 0.537]);
      expect(r.pelvis).toEqual(start.pelvis);
      expect(r.carriageX).toBeCloseTo(0.134, 6);
      for (const side of sides)
        expect(r[`${side}Hand`][1]).toBeCloseTo(i === 19 ? -0.214 : 0.091, 6);
    }
  });

  it('두 다리를 내리는 동안 뒤통수를 받치고 발목 사이에 링을 둔다', () => {
    expect(frame(8, 0).rFoot[2] - frame(8, 1).rFoot[2]).toBeGreaterThan(0.3);
    for (const t of steps) {
      const r = frame(8, t);
      expect(r.propPlacement).toBe('ankles');
      expect(distance(r.lFoot, r.rFoot)).toBeCloseTo(0.37, 6);
      expect(distance(r.lHand, r.rHand)).toBeCloseTo(0.318, 6);
    }
  });
});
describe('기구와 손발 사이의 거리', () => {
  it('롱박스 락킹에서 각 손으로 같은 쪽 발목을 잡는다', () => {
    for (const suffix of ['', '--var-prep', '--var-hold'])
      for (const t of steps) {
        const r = at('world-reformer-longbox-rocking' + suffix, t);
        expect(r.withLongbox).toBe(true);
        for (const s of sides) {
          expect(r[`${s}Grip`]).toBe('ankle');
          expect(distance(r[`${s}Hand`], r[`${s}Foot`])).toBeCloseTo(0.043, 6);
        }
      }
  });

  it('박스 스완은 캐리지와 두 손을 움직이지 않고 가슴을 든다', () => {
    const id = 'original-reformer-box-swan-prep',
      start = at(id, 0);
    expect(start.withLongbox).toBe(true);
    expect(start.ropeToHands).toBe(false);
    expect(start.rHand[2]).toBeCloseTo(0.638 + 0.046, 6);
    for (const t of steps) {
      const r = at(id, t);
      expect(r.carriageX).toBe(start.carriageX);
      expect(r.lHand).toEqual(start.lHand);
      expect(r.rHand).toEqual(start.rHand);
    }
    expect(at(id, 1).chest[2] - start.chest[2]).toBeGreaterThan(0.12);
  });

  it('점프보드에서 옆으로 뛸 때 지지하는 손은 캐리지와 함께 움직인다', () => {
    const id = 'world-reformer-jumpboard-side-lying-jump',
      start = at(id, 0);
    expect(start.carriageX! - at(id, 1).carriageX!).toBeGreaterThan(0.35);
    for (const t of steps) {
      const r = at(id, t);
      expect(r.rHand[0] - r.carriageX!).toBeCloseTo(start.rHand[0] - start.carriageX!, 5);
      expect(r.rHand[2]).toBeCloseTo(start.rHand[2], 5);
    }
  });

  it('롤러에 댄 정강이는 발목과 무릎 사이에서 원통에 접한다', () => {
    const kick = 'crawled-mat-single-leg-kick--var-roller';
    const thread = 'world-mat-fusion-mobility-thread-the-needle--var-roller';
    for (const id of [kick, thread])
      for (const t of steps) {
        const r = at(id, t),
          b = resolveStudio3DBody(r);
        expect(r.withFoamRollerUnderShins).toBe(true);
        for (const s of sides) {
          if (id === kick && (t < 0.5 ? s === 'l' : t > 0.5 && s === 'r')) continue;
          const knee = b[`${s}Knee`];
          const [dx, , dz] = minus(b[`${s}Ankle`], knee);
          const [x, , z] = minus([0.664, 0, 0.113], knee);
          const length = Math.hypot(dx, dz),
            along = (dx * x + dz * z) / length;
          expect(along).toBeGreaterThan(0);
          expect(along).toBeLessThan(length);
          expect(Math.abs(dx * z - dz * x) / length).toBeCloseTo(0.11, 6);
        }
      }
  });

  it('피겨 포는 반대쪽 허벅지 위에 발목을 대고 양손으로 양옆을 감싼다', () => {
    for (const t of steps) {
      const b = resolveStudio3DBody(at('world-mat-figure-four-piriformis-stretch', t));
      const axis = unit(minus(b.lKnee, b.lHip));
      const ankle = minus(b.rAnkle, b.lHip);
      const along = dot(ankle, axis);
      expect(along).toBeCloseTo(0.36, 5);
      expect(distance(ankle, scale(axis, along))).toBeGreaterThan(0.125);
      expect(b.lWr[1]).toBeLessThan(b.lHip[1] - 0.11);
      expect(b.rWr[1]).toBeGreaterThan(b.lHip[1] + 0.11);
    }
  });
});

const contactSet = Array.from(ALL_INTERNALIZED_BY_ID.values()).filter((e) =>
  isUpperContactExercise(e.id),
);
const at = (id: string, t: number, back = false) =>
  sampleStudio3DMotionRig(ALL_INTERNALIZED_BY_ID.get(id)!, t, back);
function motionPoint(r: ReturnType<typeof at>) {
  const joint = r.traceJoint;
  if (!joint) return r[r.trajectoryFocus];
  return resolveStudio3DBody(r)[joint === 'lElbow' ? 'lElb' : joint === 'rElbow' ? 'rElb' : joint];
}

describe('기존 시범의 손 지지와 소도구 보정', () => {
  it('목록과 수업 편집을 보존하고 지원 동작만 한 번 보정한다', () => {
    expect(contactSet).toHaveLength(226);
    expect(isUpperContactExercise('constructor')).toBe(false);
    expect(isUpperContactExercise('__proto__')).toBe(false);
    for (const e of contactSet) {
      const r = at(e.id, 0.572);
      expect(
        isUpperSupportCorrection(e.id) ||
          isSideSupportCorrection(e.id) ||
          isSeatedSupportCorrection(e.id),
        e.id,
      ).toBe(false);
      for (const rigScope of ['dedicated-3d-rig', 'procedural-3d-synthesis'] as const) {
        const source = { ...r, rigId: 'source-track', rigScope };
        expect(correctionForUpperContact(e, source, 0.572), e.id).toMatchObject({
          rigId: source.rigId,
          rigScope,
        });
      }
      expect(correctionForUpperContact({ ...e, id: e.id + '-copy' }, r, 0.572)).toBe(r);
      expect(correctionForUpperContact({ ...e, props: ['none', 'loop-band'] }, r, 0.572)).toBe(r);
      expect(correctionForUpperContact({ ...e, parentArchetypeId: 'custom' }, r, 0.572)).toBe(r);
      const box = e.box === 'short-box' ? 'none' : 'short-box';
      expect(correctionForUpperContact({ ...e, box }, r, 0.572)).toBe(r);
      expect(at(e.id, 0.572), e.id).toEqual(sampleUniversal3DExerciseRig(e, 0.572));
    }
  });

  it.each(contactSet)('$id에서 앞뒤 재생과 탐색 중 팔과 무릎이 꺾이지 않는다', (e) => {
    const origin = at(e.id, 0),
      peak = at(e.id, 1);
    expect(at(e.id, Number.NaN)).toEqual(origin);
    expect(at(e.id, 1, true)).toEqual(peak);
    expect(at(e.id, 0, true)).toEqual(origin);
    let closest = 1,
      slip = 0,
      speed = 0,
      wrist = 1,
      travel = 0,
      turn = 0;
    for (const returning of [false, true]) {
      let prior = origin,
        previous = resolveStudio3DBody(prior);
      for (let j = 1; j <= 160; j++) {
        const r = at(e.id, j / 160, returning),
          b = resolveStudio3DBody(r);
        for (const s of sides) {
          const w = b[`${s}Wr`],
            elbow = b[`${s}Elb`],
            d = r[`${s}HandForward`];
          closest = Math.min(closest, distance(w, b[`${s}Sh`]));
          slip = Math.max(
            slip,
            distance(w, r[`${s}Hand`]),
            distance(b[`${s}Ankle`], r[`${s}Foot`]),
          );
          if (d) wrist = Math.min(wrist, dot(unit(minus(w, elbow)), unit(d)));
          for (const marker of ['Wr', 'Elb', 'Knee', 'Ankle'] as const) {
            const key = `${s}${marker}` as const;
            speed = Math.max(speed, distance(b[key], previous[key]));
          }
          for (const axis of ['FootForward', 'HandForward'] as const) {
            const key = `${s}${axis}` as const;
            const a = r[key],
              last = prior[key];
            if (a && last) turn = Math.max(turn, distance(unit(a), unit(last)));
          }
        }
        travel = Math.max(travel, distance(motionPoint(origin), motionPoint(r)));
        prior = r;
        previous = b;
      }
    }
    expect(closest).toBeGreaterThan(0.16);
    expect(slip).toBeLessThan(1e-5);
    expect(speed).toBeLessThan(0.04);
    expect(wrist).toBeGreaterThan(Math.cos((95 * Math.PI) / 180));
    expect(travel).toBeGreaterThan(0.02);
    expect(turn).toBeLessThan(0.085);
  });

  it('하이 시저스는 윗등과 팔꿈치를 고정하고 양 무릎 앞면이 몸 앞쪽을 향한다', () => {
    const id = 'crawled-mat-scissors-high';
    const start = at(id, 0);
    for (const t of steps) {
      const r = at(id, t);
      const body = resolveStudio3DBody(r);
      expect(r.pelvis).toEqual(start.pelvis);
      expect(r.chest).toEqual(start.chest);
      for (const side of sides) {
        const knee = body[`${side}Knee`];
        const thigh = unit(minus(knee, body[`${side}Hip`]));
        const shin = unit(minus(body[`${side}Ankle`], knee));
        const patella = unit(minus(thigh, shin));
        expect(patella[0]).toBeLessThan(-0.8);
        expect(dot(patella, body.antN)).toBeGreaterThan(0.3);
        expect(body[`${side}Elb`][2]).toBeCloseTo(0.09, 3);
      }
    }
    expect(start.rFoot[0] - start.lFoot[0]).toBeGreaterThan(0.85);
    expect(at(id, 1).rFoot[0]).toBeCloseTo(start.lFoot[0], 6);
  });
});

describe('매트·리포머 시범에서 지지점과 소도구가 만나는 위치', () => {
  it('토닝볼을 들면 돌아오는 팔의 바깥 호까지 화면과 궤적에 포함한다', () => {
    const id = 'crawled-mat-double-leg-stretch--var-toningball';
    const e = ALL_INTERNALIZED_BY_ID.get(id)!;
    expect(hasUpperContactReturnPath(e)).toBe(true);
    expect(hasSeparateReturnPath(e)).toBe(true);
    expect(hasUpperContactReturnPath({ ...e, props: ['none'] })).toBe(false);
    expect(at(id, 0.43).withDumbbells).toBe(true);
    expect(at(id, 0.43, true).rHand[1] - at(id, 0.43).rHand[1]).toBeGreaterThan(0.4);
    for (const candidate of contactSet) {
      const forward = at(candidate.id, 0.43),
        back = at(candidate.id, 0.43, true);
      if (distance(forward.rHand, back.rHand) > 0.01)
        expect(hasSeparateReturnPath(candidate), candidate.id).toBe(true);
    }
  });

  it('돔과 작은 공은 등 아래에서 움직이지 않고 두 손은 머리를 따라간다', () => {
    for (const id of ['world-mat-bosu-supine-crunch', 'world-mat-miniball-thoracic-curl']) {
      const origin = at(id, 0);
      expect(at(id, 1).chest[2]).toBeGreaterThan(origin.chest[2] + 0.05);
      for (const t of steps) {
        const r = at(id, t);
        if (id.includes('bosu')) expect(r.bosuCenter).toEqual([-0.151, 0, 0.046]);
        else expect(r.miniBallCenter).toEqual([-0.245, 0, 0.113]);
        expect(r.pelvis).toEqual(origin.pelvis);
        expect(r.lFoot).toEqual(origin.lFoot);
        expect(distance(r.lHand, r.rHand)).toBeCloseTo(0.318, 6);
      }
    }
    expect(at('original-mat-chest-lift--var-circle', 0.5).propPlacement).toBe('knees');
  });

  it('엉치뼈를 받친 볼 위에서 두 발이 높이를 바꾸고 양손은 매트에 남는다', () => {
    const id = 'world-mat-miniball-sacrum-scissors';
    const start = at(id, 0);
    for (const t of steps) {
      const r = at(id, t);
      expect(r.miniBallCenter).toEqual([start.pelvis[0], 0, 0.113]);
      expect(r.pelvis).toEqual(start.pelvis);
      expect(r.rHand).toEqual(start.rHand);
      expect(r.lHand).toEqual(start.lHand);
    }
    expect(start.rFoot[2] - start.lFoot[2]).toBeGreaterThan(0.3);
    expect(at(id, 1).lFoot[2]).toBeCloseTo(start.rFoot[2], 6);
  });

  it('한쪽으로 돌 때 양손 사이 볼과 무릎 사이 링이 각자 제자리를 지킨다', () => {
    const id = 'world-mat-miniball-oblique-twist--var-circle';
    const origin = at(id, 0);
    for (const t of steps) {
      const r = at(id, t);
      expect(r.propPlacement).toBe('knees');
      expect(r.rFoot).toEqual(origin.rFoot);
      expect(r.lFoot).toEqual(origin.lFoot);
      const palms = scale(plus(r.lHand, r.rHand), 0.5);
      expect(distance(r.miniBallCenter!, palms)).toBeCloseTo(0.108, 6);
      expect(distance(r.lHand, r.miniBallCenter!)).toBeCloseTo(
        distance(r.rHand, r.miniBallCenter!),
        6,
      );
    }
    expect(at(id, 1).miniBallCenter![1] - origin.miniBallCenter![1]).toBeGreaterThan(0.25);
  });

  it('링을 안쪽으로 누를 때와 바깥으로 밀 때 발은 고정하고 무릎만 반대로 움직인다', () => {
    const change = (id: string, placement: 'knees' | 'thighs') => {
      const start = at(id, 0);
      const width = (t: number) => {
        const r = at(id, t),
          b = resolveStudio3DBody(r);
        expect(r.lFoot).toEqual(start.lFoot);
        expect(r.rFoot).toEqual(start.rFoot);
        expect(r.propPlacement).toBe(placement);
        expect(r.traceJoint).toBe('rKnee');
        return b.rKnee[1] - b.lKnee[1];
      };
      return width(1) - width(0);
    };
    expect(change('world-mat-circle-inner-thigh-press', 'knees')).toBeLessThan(-0.05);
    expect(change('world-mat-circle-outer-thigh-abduction', 'thighs')).toBeGreaterThan(0.06);
  });

  it('루프 밴드 클램 세 가지가 기본 클램과 같은 무릎 궤적과 뒤꿈치 접점을 쓴다', () => {
    const id = 'world-mat-fusion-athletic-loopband-clamshell';
    for (const t of steps) {
      const base = at('original-mat-clam--var-loopband', t);
      for (const key of [id, id + '--var-hold', id + '--var-pulse']) {
        const r = at(key, t);
        expect(r.traceJoint).toBe('rKnee');
        expect(r.propPlacement).toBe('thighs');
        expect(r.rKneePole).toEqual(base.rKneePole);
        expect(r.lFoot).toEqual(base.lFoot);
        expect(r.rFoot).toEqual(base.rFoot);
        expect(r.rFootForward).toEqual(base.rFootForward);
      }
    }
  });

  it('90/90 전환은 양손과 발뒤꿈치를 두고 두 무릎을 같은 쪽으로 넘긴다', () => {
    const id = 'world-mat-fusion-mobility-9090-hip-switch';
    const first = at(id, 0),
      start = resolveStudio3DBody(first),
      end = resolveStudio3DBody(at(id, 1));
    for (const t of steps) {
      const r = at(id, t);
      for (const key of ['rHand', 'lHand', 'rFoot', 'lFoot'] as const)
        expect(r[key]).toEqual(first[key]);
    }
    expect(start.lKnee[0] - end.lKnee[0]).toBeGreaterThan(0.4);
    expect(start.rKnee[0] - end.rKnee[0]).toBeGreaterThan(0.4);
    expect(at(id + '--var-band', 0.5).propPlacement).toBe('hands');
  });

  it('밴드 외회전은 팔꿈치를 옆구리에 두고 손을 벌린다. 로우는 발에 건 채 당긴다', () => {
    const rotation = 'world-mat-theraband-external-rotation',
      row = 'original-mat-band-row';
    const start = resolveStudio3DBody(at(rotation, 0));
    for (const t of steps) {
      const r = at(rotation, t),
        b = resolveStudio3DBody(r);
      expect(r.withTheraband).toBe(true);
      expect(r.propPlacement).toBe('hands');
      expect(distance(b.rElb, start.rElb)).toBeLessThan(1e-5);
      expect(distance(b.lElb, start.lElb)).toBeLessThan(1e-5);
    }
    expect(at(rotation, 1).rHand[1] - at(rotation, 0).rHand[1]).toBeGreaterThan(0.26);
    expect(at(row, 0).withTheraband).toBe(true);
    expect(at(row, 0).propPlacement).not.toBe('hands');
    expect(at(row, 0).rHand[0] - at(row, 1).rHand[0]).toBeGreaterThan(0.29);
  });
});
