import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../completePilatesSpecialtyRepertoire';
import { PHASE_3D_RAW_T, type Universal3DPoseRig, type Vec3 } from '../universal3dExerciseRigs';
import { resolveStudio3DBody } from '../../utils/realtimeStudio3dEngine';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { isChairCorrection, sampleChairCorrection, type ChairCorrectionId } from './chair';

const ids = [
  'original-chair-seated-breath',
  'original-chair-seated-pelvic-rock',
  'original-chair-seated-knee-lift',
  'original-chair-seated-arm-arc',
  'original-chair-seated-back-reach',
  'original-chair-seated-spine-twist',
  'original-chair-seated-mermaid',
  'original-chair-sit-to-stand',
  'original-chair-supported-calf-raise',
  'original-chair-incline-support',
  'crawled-chair-mountain-climber',
  'crawled-chair-spine-stretch-forward',
  'expanded-chair-kneeling-push-down',
  'expanded-chair-single-arm-twist',
  'crawled-chair-teaser-tricep-press',
  'crawled-chair-achilles-frogs',
  'expanded-chair-table',
] as const satisfies readonly ChairCorrectionId[];

const frame = (id: ChairCorrectionId, t: number, back = false) =>
  sampleStudio3DMotionRig(ALL_INTERNALIZED_BY_ID.get(id)!, t, back);
const sides = ['l', 'r'] as const;
const steps = Array.from({ length: 101 }, (_, index) => index / 100);
const difference = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const distance = (a: Vec3, b: Vec3) => Math.hypot(...difference(a, b));
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const tip = (at: Vec3, dir: Vec3, length: number): Vec3 => [
  at[0] + dir[0] * length,
  at[1] + dir[1] * length,
  at[2] + dir[2] * length,
];
const ball = (r: Universal3DPoseRig, side: 'l' | 'r'): Vec3 =>
  tip(r[`${side}Foot`], r[`${side}FootForward`]!, 0.139);

// Independently reconstruct the translated pedal after rotation of its
// local pad (0.54 m from the hinge, 36 mm tread height).
function pedal(r: Universal3DPoseRig, y: number, height: number): Vec3 {
  const a = (r.pedalDeg! * Math.PI) / 180;
  return [
    -0.2 + 0.54 * Math.cos(a) - (0.036 + height) * Math.sin(a),
    y,
    0.088 + 0.54 * Math.sin(a) + (0.036 + height) * Math.cos(a),
  ];
}

describe('체어 전용 시범과 재생 경로', () => {
  it('다른 시범이나 소도구 변형을 이름만으로 바꾸지 않는다', () => {
    for (const id of [
      'toString',
      '__proto__',
      'expanded-chair-table--var-circle',
      'crawled-chair-going-up-side',
    ]) {
      expect(isChairCorrection(id)).toBe(false);
      expect(sampleChairCorrection(id, 1)).toBeUndefined();
    }
  });

  it.each(ids)('%s의 시작과 정점, 복귀 사이에서 손발과 관절이 연속으로 움직인다', (id) => {
    const start = frame(id, 0);
    const peak = frame(id, 1);
    const focus = start.trajectoryFocus;
    expect(start.rigScope).toBe('dedicated-3d-rig');
    expect(start.rigId).toBe(id);
    expect(distance(start[focus], peak[focus])).toBeGreaterThan(0.02);
    expect(sampleChairCorrection(id, Number.NaN)).toEqual(sampleChairCorrection(id, 0));
    expect(frame(id, 0.247)).toMatchObject(sampleChairCorrection(id, 0.247)!);
    expect(frame(id, 0.247, true)).toEqual(frame(id, 0.247));
    for (const edge of [start, peak]) {
      expect(distance(frame(id, PHASE_3D_RAW_T.end, true)[focus], edge[focus])).toBeGreaterThan(
        0.003,
      );
    }
    let last = start;
    let prev = resolveStudio3DBody(last);
    let step = 0,
      dirStep = 0,
      error = 0,
      clearance = Infinity,
      minWristCos = 1;
    for (let n = 0; n <= 500; n++) {
      const r = frame(id, 1 - Math.abs(250 - n) / 250, n > 250);
      const b = resolveStudio3DBody(r);
      for (const side of sides) {
        const forearm = difference(b[`${side}Wr`], b[`${side}Elb`]);
        minWristCos = Math.min(
          minWristCos,
          dot(forearm, r[`${side}HandForward`]!) / Math.hypot(...forearm),
        );
        error = Math.max(
          error,
          distance(b[`${side}Wr`], r[`${side}Hand`]),
          distance(b[`${side}Ankle`], r[`${side}Foot`]),
        );
        for (const joint of ['Knee', 'Ankle', 'Elb', 'Wr'] as const) {
          const key = `${side}${joint}` as const;
          clearance = Math.min(clearance, b[key][2]);
          step = Math.max(step, distance(prev[key], b[key]));
        }
        for (const suffix of ['FootForward', 'HandForward'] as const) {
          const key = `${side}${suffix}` as const;
          dirStep = Math.max(dirStep, distance(last[key]!, r[key]!));
          error = Math.max(error, Math.abs(1 - Math.hypot(...r[key]!)));
        }
      }
      last = r;
      prev = b;
    }
    expect(last).toEqual(start);
    expect(clearance).toBeGreaterThan(0.05);
    expect(minWristCos).toBeGreaterThan(Math.cos((95 * Math.PI) / 180));
    expect(error).toBeLessThan(0.0001);
    expect(step).toBeLessThan(0.04);
    expect(dirStep).toBeLessThan(0.067);
  });
});

describe('고정 좌면과 바닥을 지지하는 체어 시범', () => {
  it('발을 바닥에 두는 원본에서는 페달이 움직이지 않고 무릎 들기의 한 발만 뜬다', () => {
    let error = 0,
      raised = 0;
    for (const id of ids) {
      if (!id.startsWith('original-chair-')) continue;
      const start = frame(id, 0);
      for (const t of steps) {
        const r = frame(id, t);
        error = Math.max(
          error,
          ...[r.pedalDeg, r.lPedalDeg, r.rPedalDeg].map((d) => Math.abs((d ?? 22) - 22)),
        );
        if (id === 'original-chair-incline-support' || id === 'original-chair-supported-calf-raise')
          continue;
        for (const side of sides) {
          const foot = r[`${side}Foot`];
          if (id === 'original-chair-seated-knee-lift' && side === 'r') {
            raised = Math.max(raised, foot[2] - 0.067);
          } else {
            error = Math.max(
              error,
              distance(start[`${side}Foot`], foot),
              Math.abs(ball(r, side)[2] - 0.025),
            );
          }
        }
      }
    }
    expect(error).toBeLessThan(0.001);
    expect(raised).toBeCloseTo(0.064);
  });

  it('호흡, 골반 굴리기, 팔 올리기, 가슴 열기와 회전을 다른 부위에서 표현한다', () => {
    const breath = frame('original-chair-seated-breath', 1);
    expect(breath.lHand[1]).toBeGreaterThan(
      frame('original-chair-seated-breath', 0).lHand[1] + 0.02,
    );
    const rock = frame('original-chair-seated-pelvic-rock', 1);
    expect(rock.spineMid[0] - rock.pelvis[0]).toBeGreaterThan(0.05);
    const arc = frame('original-chair-seated-arm-arc', 1);
    expect(arc.lHand[2]).toBeCloseTo(arc.rHand[2]);
    expect(arc.lHand[2]).toBeGreaterThan(arc.chest[2] + 0.35);
    const chest = frame('original-chair-seated-back-reach', 1);
    expect(chest.chest[2]).toBeGreaterThan(
      frame('original-chair-seated-back-reach', 0).chest[2] + 0.02,
    );
    expect(chest.rHand[2]).toBeCloseTo(0.649);
    const twist = resolveStudio3DBody(frame('original-chair-seated-spine-twist', 1));
    expect(twist.rHip[0]).toBeCloseTo(twist.lHip[0]);
    expect(Math.abs(twist.rSh[0] - twist.lSh[0])).toBeGreaterThan(0.11);
    const mermaid = frame('original-chair-seated-mermaid', 1);
    expect(mermaid.lHand).toEqual(frame('original-chair-seated-mermaid', 0).lHand);
    expect(mermaid.rHand[2]).toBeGreaterThan(mermaid.chest[2] + 0.38);
    expect(mermaid.chest[1]).toBeGreaterThan(0.09);
  });

  it('일어서기 전 먼저 몸을 앞으로 옮기고 손잡이를 잡을 때는 발볼을 고정한다', () => {
    const transfer = frame('original-chair-sit-to-stand', 0.25);
    const stand = frame('original-chair-sit-to-stand', 1);
    expect(transfer.pelvis[2]).toBeCloseTo(0.707);
    expect(transfer.chest[0]).toBeLessThan(transfer.pelvis[0] - 0.2);
    expect(stand.pelvis[2]).toBeGreaterThan(0.84);
    let gap = 0;
    for (const t of steps) {
      const calf = frame('original-chair-supported-calf-raise', t);
      expect(calf.withChairHandles).toBe(true);
      const support = frame('original-chair-incline-support', t);
      gap = Math.max(gap, Math.min(...sides.map((s) => Math.abs(ball(support, s)[2] - 0.022))));
      for (const side of sides) {
        const sign = side === 'l' ? -1 : 1;
        gap = Math.max(
          gap,
          distance(ball(calf, side), [-0.459, sign * 0.109, 0.022]),
          distance(calf[`${side}Hand`], [-0.07, sign * 0.286, 1.275]),
          distance(support[`${side}Hand`], [-0.353, sign * 0.179, 0.649]),
        );
      }
    }
    expect(gap).toBeLessThan(0.00001);
    expect(frame('original-chair-supported-calf-raise', 1).lFoot[2]).toBeGreaterThan(0.11);
  });
});

describe('페달과 좌면의 개별 접점', () => {
  it('클라이머는 앞무릎을 고정하고 뒷정강이는 좌면 모서리에서 떨어뜨린다', () => {
    const id = 'crawled-chair-mountain-climber';
    const first = resolveStudio3DBody(frame(id, 0));
    let error = 0,
      clearance = 1,
      armGap = 1;
    for (const t of steps) {
      const r = frame(id, t),
        b = resolveStudio3DBody(r);
      error = Math.max(
        error,
        distance(b.lKnee, first.lKnee),
        distance(b.lAnkle, first.lAnkle),
        distance(b.lWr, first.lWr),
        distance(b.rWr, first.rWr),
        distance(ball(r, 'r'), pedal(r, -0.105, 0.013)),
      );
      armGap = Math.min(armGap, distance(b.lKnee, b.lSh));
      for (const s of steps) {
        const [x, y, z] = tip(b.rKnee, difference(b.rAnkle, b.rKnee), s);
        clearance = Math.min(
          clearance,
          Math.hypot(
            Math.max(0, x - 0.16),
            Math.max(0, Math.abs(y) - 0.275),
            Math.max(0, 0.549 - z, z - 0.611),
          ),
        );
      }
    }
    expect(armGap).toBeGreaterThan(0.12);
    expect(clearance).toBeGreaterThan(0.07);
    expect(error).toBeLessThan(0.00001);
  });

  it('스파인 스트레치와 닐링 푸시다운, 싱글 암 트위스트, 티저에서 각 지지점을 유지한다', () => {
    let error = 0;
    for (const t of steps) {
      const seated = frame('crawled-chair-spine-stretch-forward', t);
      const kneeling = frame('expanded-chair-kneeling-push-down', t);
      const body = resolveStudio3DBody(kneeling);
      const one = frame('expanded-chair-single-arm-twist', t);
      const two = frame('crawled-chair-teaser-tricep-press', t);
      error = Math.max(
        error,
        distance(one.rHand, pedal(one, -0.128, 0.035)),
        distance(seated.pelvis, [0.779, 0, 0.088]),
      );
      for (const side of sides) {
        const sign = side === 'r' ? 1 : -1;
        const hand = `${side}Hand` as const;
        error = Math.max(
          error,
          distance(seated[hand], pedal(seated, -sign * 0.113, 0.035)),
          distance(kneeling[hand], pedal(kneeling, sign * 0.129, 0.035)),
          distance(body[`${side}Knee`], [0.058, sign * 0.086, 0.666]),
          distance(two[hand], pedal(two, -sign * 0.128, 0.035)),
        );
      }
    }
    expect(error).toBeLessThan(0.00001);
    const twist = frame('expanded-chair-single-arm-twist', 1);
    expect(twist.lHand[2]).toBeGreaterThan(twist.chest[2] + 0.22);
    expect(twist.antHint[1]).toBeLessThan(-0.3);
    expect(twist.lFoot[0]).toBeLessThan(-0.81);
    const teaser = frame('crawled-chair-teaser-tricep-press', 1);
    expect(teaser.lFoot[2]).toBeGreaterThan(1.1);
    expect(teaser.lFoot).toEqual(frame('crawled-chair-teaser-tricep-press', 0).lFoot);
  });

  it('프로그와 테이블에서 두 발볼을 고정하고 테이블은 골반을 올린 뒤에만 페달을 누른다', () => {
    let error = 0;
    for (const t of steps) {
      const table = frame('expanded-chair-table', t);
      const frog = frame('crawled-chair-achilles-frogs', t);
      for (const side of sides) {
        const y = side === 'l' ? -0.081 : 0.081;
        error = Math.max(
          error,
          distance(ball(frog, side), pedal(frog, y, 0.013)),
          distance(ball(table, side), pedal(table, y, 0.013)),
        );
      }
      expect(distance(frog.lFoot, frog.rFoot)).toBeLessThan(0.09);
      if (t < 0.62) expect(table.pedalDeg).toBe(25);
      else expect(table.pelvis).toEqual(frame('expanded-chair-table', 1).pelvis);
    }
    expect(frame('expanded-chair-table', 1).pedalDeg).toBe(16);
    expect(error).toBeLessThan(0.00001);
  });

  it('Blender 검사에서 지지점 하나만 어긋나도 해당 오류를 보고한다', () => {
    const poses = ids.map((id) => {
      const { apparatus, bodyPosition, props } = ALL_INTERNALIZED_BY_ID.get(id)!;
      const phases = Object.fromEntries(
        Object.entries(PHASE_3D_RAW_T).map(([name, t]) => [name, frame(id, t)]),
      );
      return { id, rigId: id, apparatus, bodyPosition, props, phases };
    });
    const audit = `
import copy, json, runpy, sys
check=runpy.run_path("scripts/blender/audit_and_fix_all_poses.py")["audit_all_poses"]
poses=json.load(sys.stdin)
assert check(poses)["passed"]
index={p["id"]:p for p in poses}
def misses(key,point,axis=2):
    pose=copy.deepcopy(index[key])
    pose["phases"]["middle"][point][axis]+=0.026
    return check([pose])["defectCountsByCategory"]
cases=[
 ("original-chair-seated-breath","rFoot","floor"),
 ("original-chair-seated-knee-lift","lFoot","floor"),
 ("original-chair-seated-mermaid","lHand","seat"),
 ("original-chair-supported-calf-raise","rFoot","floor"),
 ("original-chair-incline-support","rHand","seat"),
 ("crawled-chair-mountain-climber","lHand","seat"),
 ("crawled-chair-mountain-climber","rFoot","pedal"),
 ("crawled-chair-mountain-climber","lFoot","seat"),
 ("crawled-chair-spine-stretch-forward","lFoot","floor"),
 ("crawled-chair-spine-stretch-forward","rHand","pedal"),
 ("expanded-chair-kneeling-push-down","lFoot","seat"),
 ("expanded-chair-single-arm-twist","rHand","pedal"),
 ("crawled-chair-teaser-tricep-press","lHand","pedal"),
 ("crawled-chair-achilles-frogs","rFoot","pedal"),
 ("expanded-chair-table","lFoot","pedal"),
]
for key,point,surface in cases:
    assert misses(key,point)[f"chair_{surface}_contact_miss"]>0,(key,point)
assert misses("expanded-chair-kneeling-push-down","lFoot",0)["chair_seat_contact_miss"]==2
assert misses("original-chair-supported-calf-raise","lHand",1)["chair_handle_grip_miss"]>0
twist=index["expanded-chair-single-arm-twist"]
del twist["phases"]["middle"]["rHandForward"]
assert check([twist])["defectCountsByCategory"]["chair_pedal_contact_miss"]==1
print("ok")
`;
    expect(
      execFileSync('python3', ['-I', '-B', '-c', audit], {
        encoding: 'utf8',
        input: JSON.stringify(poses),
      }).trim(),
    ).toBe('ok');
  });
});
