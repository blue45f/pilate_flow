import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../completePilatesSpecialtyRepertoire';
import { hasSeparateReturnPath, type Vec3 } from '../universal3dExerciseRigs';
import { MAT_TOP } from '../../features/motionEvidenceReview/kinematics/ground';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { resolveStudio3DBody, resolveStudio3DGuide } from '../../utils/realtimeStudio3dEngine';
import {
  DEFAULT_SKINNED_HUMANOID_GLB_URL,
  parseSkinnedHumanoidGlb,
  skinHumanoidVertices,
} from '../../utils/skinnedHumanoidRetargeter';

const entry = (id: string) => ALL_INTERNALIZED_BY_ID.get(id)!;
const at = (id: string, t: number, back = false) => sampleStudio3DMotionRig(entry(id), t, back);
const steps = Array.from({ length: 17 }, (_, j) => j / 16);
const file = path.join(import.meta.dirname, '../../../public', DEFAULT_SKINNED_HUMANOID_GLB_URL);
const guide = parseSkinnedHumanoidGlb(Uint8Array.from(readFileSync(file)).buffer);
// Use the same highest-weight bone partition as the offline skin audit.
function region(...names: string[]) {
  const indices = new Set(names.map((name) => guide.jointIndexByName.get(name)));
  const offsets: number[] = [];
  for (let i = 0; i < guide.vertexCount; i++) {
    let slot = 4 * i;
    for (let j = slot + 1; j < 4 * i + 4; j++) if (guide.weights[j] > guide.weights[slot]) slot = j;
    if (indices.has(guide.joints[slot])) offsets.push(3 * i);
  }
  expect(offsets.length).toBeGreaterThan(0);
  return offsets;
}
const shoes = [region('Foot_R'), region('Foot_L')];
type Surface = (x: number, y: number, z: number) => number;
const mat: Surface = (_x, _y, z) => z - MAT_TOP;
const roller =
  ([cx, , cz]: Vec3): Surface =>
  (x, _y, z) =>
    Math.hypot(x - cx, z - cz) - 0.068;
const sphere =
  ([cx, cy, cz]: Vec3, rx: number, rz: number): Surface =>
  (x, y, z) =>
    (Math.hypot((x - cx) / rx, (y - cy) / rx, (z - cz) / rz) - 1) * rz;
const dome = ([x, y, z]: Vec3) => sphere([x, y, z + 0.026], 0.29, 0.179);
const slider =
  ([cx, cy, cz]: Vec3): Surface =>
  (x, y, z) =>
    Math.max(Math.hypot(x - cx, y - cy) - 0.085, Math.abs(z - cz) - 0.0065);
function deformed(r: ReturnType<typeof at>) {
  return skinHumanoidVertices(guide, resolveStudio3DGuide(r, undefined, 1, 'mat')).positions;
}
function sampleGap(r: ReturnType<typeof at>) {
  const p = deformed(r);
  return (offsets: number[], surface: Surface = mat) => {
    let gap = Infinity;
    for (const i of offsets) gap = Math.min(gap, surface(p[i], p[i + 1], p[i + 2]));
    return gap;
  };
}

const roll = 'world-mat-roller-bridge-rollout';
const press = 'world-mat-loopband-glute-bridge-abduction';
const curl = 'world-mat-fitnessball-bridge-curl';
const slide = 'world-mat-fusion-athletic-sliders-hamstring-curl';

describe('브리지의 지지점과 골반 높이', () => {
  it('실제 가이드의 두 발은 도구 표면에 놓이고 종아리가 짐볼을 뚫지 않는다', () => {
    const calves = region('Shin_L', 'Shin_R');
    for (const id of [roll, press, curl, slide]) {
      for (const t of steps) {
        const r = at(id, t);
        const gap = sampleGap(r);
        for (const [i, shoe] of shoes.entries()) {
          const prop =
            id === roll
              ? roller(r.rollerCenter!)
              : id === curl
                ? sphere(r.fitnessBallCenter!, 0.265, 0.255)
                : id === slide
                  ? slider(r.sliderCenters![i])
                  : mat;
          expect(Math.abs(gap(shoe, prop)), id + ' ' + t).toBeLessThan(0.002);
          if (id === curl) {
            expect(gap(calves, prop)).toBeGreaterThan(-0.001);
            if (!t) expect(gap(calves, prop)).toBeLessThan(0.002);
          }
        }
      }
    }
  });
  it('롤러와 슬라이더는 앞으로, 공은 몸 쪽으로 이동하고 준비 동작의 골반은 낮다', () => {
    for (const id of [roll, slide, curl]) {
      const start = at(id, 0),
        lift = at(id, 0.4),
        finish = at(id, 1);
      const band = at(id + '--var-loopband', 1);
      expect(lift.rFoot[0]).toBe(start.rFoot[0]);
      expect(finish.pelvis).toEqual(lift.pelvis);
      expect((finish.rFoot[0] - lift.rFoot[0]) * (id === curl ? -1 : 1)).toBeGreaterThan(0.15);
      expect(band.propPlacement).toBe('thighs');
      expect(band.rFoot).toEqual(finish.rFoot);
      expect(finish.propPlacement).toBeUndefined();
    }
    for (const id of [roll, press, slide]) {
      const prep = at(id + '--var-prep', 0.65);
      expect(at(id, 1).pelvis[2] - prep.pelvis[2]).toBeGreaterThan(0.05);
      expect(at(id + '--var-prep', 0.65, true)).toEqual(prep);
    }
  });
  it('고리 밴드를 두 번 밀고 돌아올 때는 한 번만 닫는다', () => {
    for (const [id, turn] of [
      [press, 1],
      [press + '--var-prep', 0.65],
    ] as const) {
      expect(hasSeparateReturnPath(entry(id))).toBe(true);
      const knee = (t: number, back = false) =>
        resolveStudio3DBody(at(id, turn * t, back)).rKnee[1];
      expect(knee(0.6) - knee(0.4)).toBeGreaterThan(0.025);
      expect(knee(0.6)).toBeCloseTo(knee(1), 6);
      expect(knee(0.8)).toBeCloseTo(knee(0.4), 6);
      expect(knee(0.6, true)).toBeLessThan(knee(0.6) - 0.025);
      expect(at(id, turn * 0.6).rFoot).toEqual(at(id, 0).rFoot);
    }
  });
  it('머무르기 변형은 두 뒤꿈치를 먼저 당겨 놓은 뒤 골반을 내린다', () => {
    const id = slide + '--var-hold';
    const far = at(id, 0.71),
      pause = at(id, 1),
      lower = at(id, 0.35, true);
    expect(far.rFoot[0] - pause.rFoot[0]).toBeGreaterThan(0.21);
    expect(far.pelvis).toEqual(pause.pelvis);
    expect(pause.rFoot).toEqual(lower.rFoot);
    expect(lower.pelvis[2]).toBeLessThan(pause.pelvis[2] - 0.07);
  });
});

const bandWalk = 'world-mat-loopband-monster-walk';
const armCircle = 'world-mat-toningball-standing-arm-circles';
const combo = 'world-mat-fusion-athletic-toningball-upper-combo';

describe('고리 밴드 옆걸음과 토닝볼 연결 동작', () => {
  it('네 걸음을 오갈 때 양발이 동시에 뜨지 않고 가슴은 같은 높이에 머문다', () => {
    for (const id of [bandWalk, bandWalk + '--var-circle']) {
      const start = at(id, 0);
      for (let i = 0; i < 4; i++) {
        const outset = at(id, i / 4),
          wide = at(id, (i + 0.5) / 4),
          end = at(id, (i + 1) / 4);
        expect(wide.lFoot).toEqual(outset.lFoot);
        expect(wide.rFoot[0] - outset.rFoot[0]).toBeCloseTo(0.144, 6);
        expect(end.lFoot[0] - outset.lFoot[0]).toBeCloseTo(0.144, 6);
        expect(end.rFoot[0] - end.lFoot[0]).toBeCloseTo(0.216, 6);
      }
      for (let i = 0; i <= 120; i++) {
        const t = i / 120,
          r = at(id, t);
        expect(r.chest[2]).toBe(start.chest[2]);
        expect(Math.min(r.lFoot[2], r.rFoot[2])).toBe(start.lFoot[2]);
        expect(r.rFoot[0] - r.lFoot[0]).toBeGreaterThan(0.215);
        expect(r.lFoot).toEqual(at(id, t, true).lFoot);
        if (id !== bandWalk) {
          expect(r.propPlacement).toBe('hands');
          expect(r.rHand[0] - r.lHand[0]).toBeCloseTo(0.3, 6);
          expect(r.rHand[2]).toBe(start.rHand[2]);
        }
      }
    }
  });
  it('발을 디딘 뒤에만 가슴을 돌리거나 무릎을 열고, 뒤따르는 발을 디딘 뒤 방향을 바꾼다', () => {
    const turn = bandWalk + '--var-rotation',
      pulse = bandWalk + '--var-pulse';
    expect(at(turn, 0.8).antHint[0]).toBe(0);
    expect(at(turn, 1).antHint[0]).toBeGreaterThan(0.25);
    expect(at(turn, 1).rFoot).toEqual(at(turn, 0.8).rFoot);
    const wide = at(pulse, 0.82),
      open = at(pulse, 1),
      close = at(pulse, 0.77, true);
    expect(open.rFoot).toEqual(wide.rFoot);
    expect(open.lFoot).toEqual(wide.lFoot);
    expect(resolveStudio3DBody(open).rKnee[0] - resolveStudio3DBody(wide).rKnee[0]).toBeGreaterThan(
      0.015,
    );
    expect(close.rFoot).toEqual(open.rFoot);
    expect(close.lFoot[0] - open.lFoot[0]).toBeCloseTo(0.144, 6);
  });
  it('어깨와 팔꿈치 각도가 달라져도 토닝볼이 양손 표면에서 떨어지지 않는다', () => {
    const hands = [region('Hand_R'), region('Hand_L')];
    const forearms = region('Forearm_R', 'Forearm_L');
    for (const id of [armCircle, armCircle + '--var-pulse', combo, combo + '--var-prep']) {
      for (const back of [false, true])
        for (let j = 0; j <= 8; j++) {
          const r = at(id, j / 8, back),
            gap = sampleGap(r);
          expect(r.withDumbbells).toBeFalsy();
          for (const [i, hand] of hands.entries()) {
            const ball = sphere(r.toningBallCenters![i], 0.048, 0.048);
            expect(Math.abs(gap(hand, ball))).toBeLessThan(0.001);
            expect(gap(forearms, ball)).toBeGreaterThan(0.035);
            expect(Math.abs(gap(shoes[i]))).toBeLessThan(0.002);
          }
        }
    }
  });
  it('공을 돌릴 때 뒤로 크게 젖히지 않고, 연결 동작은 접기와 옆으로 들기 뒤에 위로 뻗는다', () => {
    expect(at(armCircle, 0.5).rHand[0]).toBeGreaterThan(0.45);
    const side = at(armCircle, 0.5, true);
    expect(side.rHand[1]).toBeGreaterThan(0.59);
    expect(side.rHand[0]).toBeGreaterThan(-0.15);
    for (const id of [combo, combo + '--var-hold', combo + '--var-pulse']) {
      expect(at(id, 0.31).rHand[2] - at(id, 0).rHand[2]).toBeGreaterThan(0.28);
      expect(at(id, 1).rHand[1]).toBeGreaterThan(0.59);
      expect(at(id, 0.59, true).rHand[2] - at(id, 1).rHand[2]).toBeGreaterThan(0.4);
    }
    const prep = combo + '--var-prep';
    expect(at(prep, 0.65)).toEqual(at(prep, 0.65, true));
    for (const t of steps) expect(at(prep, t, true).rHand[2]).toBeLessThan(at(prep, t).chest[2]);
  });
});

const palmSwan = 'world-mat-miniball-prone-swan-press';
const sleeveSwan = 'world-mat-roller-prone-swan';
const kneeRoll = 'world-mat-roller-kneeling-rollout';
const domeSwan = 'world-mat-bosu-prone-extension';
const ballSwan = 'world-mat-fitnessball-prone-swan';

// A roller can touch the middle of a long triangle edge even when the
// closest vertex is 4 mm away. Project the forearm edges onto its XZ section.
function forearmEdges(name: string) {
  const members = new Set(region(name));
  const edges: [number, number][] = [];
  for (let i = 0; i < guide.indices.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = 3 * guide.indices[i + j],
        b = 3 * guide.indices[i + ((j + 1) % 3)];
      if (members.has(a) || members.has(b)) edges.push([a, b]);
    }
  }
  return edges;
}
function rollerGap(p: Float32Array, edges: [number, number][], [cx, , cz]: Vec3) {
  let radius = Infinity;
  for (const [i, j] of edges) {
    const x = p[i] - cx,
      z = p[i + 2] - cz,
      dx = p[j] - p[i],
      dz = p[j + 2] - p[i + 2];
    const t = Math.min(1, Math.max(0, -(x * dx + z * dz) / Math.max(1e-12, dx * dx + dz * dz)));
    radius = Math.min(radius, Math.hypot(x + t * dx, z + t * dz));
  }
  return radius - 0.068;
}

describe('엎드린 동작의 지지점', () => {
  it('미니볼은 두 손에 닿은 채 몸 쪽으로 구르고, 손바닥 높이를 바꿔도 발은 매트 위에 있다', () => {
    const hands = [region('Hand_R'), region('Hand_L')];
    for (const t of steps) {
      const r = at(palmSwan, t),
        gap = sampleGap(r);
      const ball = sphere(r.miniBallCenter!, 0.095, 0.067);
      for (const hand of hands) expect(Math.abs(gap(hand, ball))).toBeLessThan(0.0015);
      for (const shoe of shoes) expect(Math.abs(gap(shoe))).toBeLessThan(0.002);
    }
    expect(at(palmSwan, 1).miniBallCenter![0] - at(palmSwan, 0).miniBallCenter![0]).toBeGreaterThan(
      0.1,
    );
  });
  it('두 팔뚝을 롤러에 올려놓고, 가슴을 들 때는 당기고 무릎을 꿇었을 때는 밀어낸다', () => {
    const arms = [forearmEdges('Forearm_L'), forearmEdges('Forearm_R')];
    const knees = [region('Thigh_R', 'Shin_R'), region('Thigh_L', 'Shin_L')];
    for (const id of [sleeveSwan, kneeRoll]) {
      const start = at(id, 0);
      const d = at(id, 1).rollerCenter![0] - start.rollerCenter![0];
      expect(id === kneeRoll ? -d : d).toBeGreaterThan(0.1);
      for (const t of steps) {
        const r = at(id, t),
          p = deformed(r);
        for (const arm of arms)
          expect(Math.abs(rollerGap(p, arm, r.rollerCenter!)), id + ' ' + t).toBeLessThan(0.0015);
        if (id === kneeRoll) {
          const gap = sampleGap(r);
          for (const knee of knees) expect(Math.abs(gap(knee))).toBeLessThan(0.002);
          expect(resolveStudio3DBody(r).rKnee[0]).toBeCloseTo(
            resolveStudio3DBody(start).rKnee[0],
            5,
          );
        }
      }
    }
  });
  it('돔과 짐볼에서 발끝을 옮기지 않고 상체를 든다', () => {
    const torso = region('Chest', 'SpineUpper', 'SpineLower', 'Pelvis');
    const thighs = region('Thigh_R', 'Thigh_L');
    for (const id of [domeSwan, ballSwan]) {
      const start = at(id, 0);
      expect(at(id, 1).chest[2] - start.chest[2]).toBeGreaterThan(0.1);
      for (const t of steps) {
        const r = at(id, t),
          gap = sampleGap(r);
        const prop = r.fitnessBallCenter
          ? sphere(r.fitnessBallCenter, 0.265, 0.255)
          : dome(r.bosuCenter!);
        expect(Math.abs(gap(torso, prop))).toBeLessThan(0.002);
        expect(gap(thighs, prop)).toBeGreaterThan(0);
        expect(r.rFoot).toEqual(start.rFoot);
        expect(r.lFoot).toEqual(start.lFoot);
        for (const shoe of shoes) expect(Math.abs(gap(shoe))).toBeLessThan(0.0015);
      }
    }
  });
});
