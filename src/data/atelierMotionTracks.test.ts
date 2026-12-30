import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import {
  ALL_INTERNALIZED_BY_ID,
  ALL_INTERNALIZED_PILATES_EXERCISES,
} from './completePilatesSpecialtyRepertoire';
import { WORLD_PILATES_EXERCISES } from './worldPilatesRepertoire1000';
import {
  ATELIER_MOTION_TRACK_IDS,
  getAtelierMotionVariation,
  hasAtelierMotionTrack,
  type AtelierMotionTrackId,
} from './atelierMotionTracks';
import {
  ALL_DEDICATED_3D_EXERCISE_IDS,
  DEDICATED_3D_EXERCISE_IDS,
  hasDedicated3DExerciseRig,
  PHASE_3D_RAW_T,
  sampleUniversal3DExerciseRig,
  type Universal3DPoseRig,
  type Vec3,
} from './universal3dExerciseRigs';
import { projectStudio3DSceneForSvg, resolveStudio3DBody } from '../utils/realtimeStudio3dEngine';
import { sampleStudio3DMotionRig } from '../utils/studio3dMotionTrack';
import {
  getStudioMotionDuration,
  getStudioMotionTiming,
  sampleStudioMotionCycle,
} from '../utils/studioMotionPlayback';
import { atelierTracks } from '../features/motionEvidenceReview/kinematics/samples';

const exercise = (id: string) => ALL_INTERNALIZED_BY_ID.get(id)!;
const frame = (id: AtelierMotionTrackId, t: number) => sampleStudio3DMotionRig(exercise(id), t);
const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const tip = (a: Vec3, f: Vec3, length: number): Vec3 => [
  a[0] + f[0] * length,
  a[1] + f[1] * length,
  a[2] + f[2] * length,
];
const steps = Array.from({ length: 41 }, (_, i) => i / 40);
const joints = ['lKnee', 'rKnee', 'lAnkle', 'rAnkle', 'lElb', 'rElb', 'lWr', 'rWr'] as const;
const directions = ['lHandForward', 'rHandForward', 'lFootForward', 'rFootForward'] as const;
const sides = ['l', 'r'] as const;
const markers = ['pelvis', 'spineMid', 'chest', 'lFoot', 'rFoot', 'lHand', 'rHand'] as const;
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function clearance(point: Vec3, a: Vec3, b: Vec3) {
  const axis = minus(b, a);
  const t = Math.max(0, Math.min(1, dot(minus(point, a), axis) / dot(axis, axis)));
  return distance(point, tip(a, axis, t));
}

describe('motion atlas coverage and identity', () => {
  it('only registers existing atomic entries with new trajectories and unique geometry', () => {
    expect(new Set(Object.keys(atelierTracks))).toEqual(new Set(ATELIER_MOTION_TRACK_IDS));
    expect(ALL_DEDICATED_3D_EXERCISE_IDS).toHaveLength(412);
    expect(new Set(ALL_DEDICATED_3D_EXERCISE_IDS).size).toBe(412);
    expect(ALL_INTERNALIZED_PILATES_EXERCISES.filter(hasDedicated3DExerciseRig)).toHaveLength(412);
    const signatures = new Set<string>();
    const counts: Record<string, number> = {};
    for (const id of ATELIER_MOTION_TRACK_IDS) {
      const entry = exercise(id);
      expect(entry.id).toBe(id);
      expect(entry.tier, id).toBe('atomic');
      expect(DEDICATED_3D_EXERCISE_IDS).not.toContain(id);
      expect(hasAtelierMotionTrack(entry), id).toBe(true);
      counts[entry.apparatus] = (counts[entry.apparatus] ?? 0) + 1;
      const signature = [0, 0.23, 0.42, 0.78, 1]
        .flatMap((t) => {
          const f = frame(id, t);
          return markers.flatMap((k) => f[k].map((n) => Math.round(n * 1000)));
        })
        .join(',');
      expect(signatures.has(signature), id).toBe(false);
      signatures.add(signature);
    }
    expect(counts).toEqual({ mat: 45, reformer: 51, cadillac: 35, chair: 28, barrel: 35 });
  });

  it('rejects edited equipment, posture and props even when an ID is kept', () => {
    const entry = exercise('world-reformer-footwork-toes-parallel');
    for (const edit of [
      { id: 'constructor' },
      { id: '__proto__' },
      { id: entry.id + '-copy' },
      { apparatus: 'mat' },
      { bodyPosition: 'standing' },
      { footbar: 'down' },
      { headrest: 'flat' },
      { box: 'long-box' },
      { props: ['mini-ball'] },
      { props: ['none', 'foam-roller'] },
    ] satisfies Partial<typeof entry>[]) {
      const edited = { ...entry, ...edit };
      expect(hasAtelierMotionTrack(edited)).toBe(false);
      expect(hasDedicated3DExerciseRig(edited)).toBe(false);
      expect(sampleUniversal3DExerciseRig(edited, 0.53).rigScope).toBe('procedural-3d-synthesis');
    }
  });

  it('shares the exact world parent for its four timing variants without double counting', () => {
    const timing = new Set([
      'tempo-pulse',
      'isometric-hold',
      'spring-light-control',
      'regression-supported',
    ]);
    const entries = WORLD_PILATES_EXERCISES.filter(
      (entry) =>
        entry.tier === 'variation' &&
        timing.has(entry.variationKind) &&
        hasAtelierMotionTrack({ ...entry, id: entry.parentArchetypeId }),
    );
    expect(entries).toHaveLength(250);
    for (const entry of entries) {
      const motion = sampleStudio3DMotionRig(entry, 0.64);
      const original = sampleStudio3DMotionRig(exercise(entry.parentArchetypeId), 0.64);
      expect(motion.rigScope).toBe('procedural-3d-synthesis');
      expect(motion.rigId, entry.id).toBe(original.rigId);
      expect(motion.rFoot).toEqual(original.rFoot);
      expect(motion.rHand).toEqual(original.rHand);
      expect(hasAtelierMotionTrack(entry)).toBe(false);
    }
    const heel = sampleStudio3DMotionRig(
      exercise('world-chair-chair-footwork-heels--var-single-leg'),
      0.94,
    );
    expect(heel.lFoot[2] - heel.rFoot[2]).toBeGreaterThan(0.35);
    const rolled = sampleStudio3DMotionRig(exercise('world-mat-toe-taps--var-roller'), 0.76);
    expect(rolled.withFoamRollerUnderSpine).toBe(true);
    expect(rolled.pelvis[2] - frame('world-mat-toe-taps', 0.76).pelvis[2]).toBeCloseTo(0.135, 6);
  });

  it('separates the specialty movement from its more general family and counts only supported variations', () => {
    const adaptations = { timing: 0, 'single-leg': 0, roller: 0, circle: 0 };
    for (const entry of ALL_INTERNALIZED_PILATES_EXERCISES) {
      const variation = getAtelierMotionVariation(entry);
      if (!variation) continue;
      expect(entry.tier).toBe('variation');
      expect(hasAtelierMotionTrack(entry)).toBe(false);
      expect(hasDedicated3DExerciseRig(entry)).toBe(false);
      const rig = sampleUniversal3DExerciseRig(entry, 0.74);
      expect(rig.rigScope).toBe('procedural-3d-synthesis');
      expect(rig.rigId).toBe(variation.parentId);
      adaptations[variation.adaptation]++;
    }
    expect(adaptations).toEqual({ timing: 266, 'single-leg': 9, roller: 2, circle: 1 });
    const ring = exercise('world-barrel-barrel-layout-extension--var-circle');
    expect(getAtelierMotionVariation({ ...ring, props: ['none'] })).toBeUndefined();
    for (const t of steps) {
      const f = sampleStudio3DMotionRig(ring, t);
      const b = resolveStudio3DBody(f);
      expect(f.chest).toEqual(frame('world-barrel-barrel-layout-extension', t).chest);
      expect(distance(b.lWr, b.rWr)).toBeGreaterThan(0.52);
      expect(distance(b.lAnkle, b.rAnkle)).toBeLessThan(0.18);
      expect(distance(b.lKnee, b.rKnee)).toBeGreaterThan(0.3);
      expect(distance(b.lKnee, b.rKnee)).toBeLessThan(0.38);
    }
    const bridge = exercise(
      'specialty-chair-split-chair-supine-bridge-alternating-heel-press--gentle-prep',
    );
    const rig = sampleUniversal3DExerciseRig(bridge, 0.2);
    expect(rig.lPedalDeg).not.toBe(rig.rPedalDeg);
    expect(getAtelierMotionVariation({ ...bridge, bodyPosition: 'standing' })).toBeUndefined();
    expect(getAtelierMotionVariation({ ...bridge, id: bridge.id + '-copy' })).toBeUndefined();
  });
});

describe('studio playback at arbitrary seek points', () => {
  it('uses the saved specialty timing and keeps the eccentric return longer than the outbound stroke', () => {
    const base = 'specialty-chair-split-chair-prone-reciprocal-swimming';
    const at = (name: string, ms: number) => {
      const timing = getStudioMotionTiming(exercise(base + '--' + name).id);
      return sampleStudioMotionCycle(ms / getStudioMotionDuration(timing), timing);
    };
    expect(at('gentle-prep', 3959).pose).toBeCloseTo(0.65);
    expect(at('gentle-prep', 4500).pose).toBe(0.65);
    expect(at('eccentric-hold', 2460).pose).toBeCloseTo(0.5);
    expect(at('eccentric-hold', 3950).id).toBe('move');
    expect(at('eccentric-hold', 3961).label).toBe('2초 머무르기');
    expect(at('eccentric-hold', 5959).pose).toBe(1);
    expect(at('eccentric-hold', 5961).id).toBe('return');
    expect(at('eccentric-hold', 7960).pose).toBeCloseTo(0.5);
    expect(at('eccentric-hold', 9961).id).toBe('finish');
    for (const beat of [3360, 4360, 5360]) {
      expect(at('micro-pulse', beat).pose).toBeCloseTo(1);
      expect(at('micro-pulse', beat + 500).pose).toBeCloseTo(0.92);
    }
  });

  it.each(ATELIER_MOTION_TRACK_IDS)(
    '%s keeps every limb in reach and returns to its initial contacts',
    (id) => {
      const start = frame(id, 0);
      const turn = frame(id, PHASE_3D_RAW_T.middle);
      const returning = frame(id, PHASE_3D_RAW_T.end);
      const focus = start.trajectoryFocus;
      expect(start.rigId).toBe(id);
      expect(start.rigScope).toBe('dedicated-3d-rig');
      expect(start.poseFeatureKo).toMatch(/[가-힣]/);
      expect(start.activeZones.length).toBeGreaterThan(0);
      expect(distance(start[focus], turn[focus])).toBeGreaterThan(0.003);
      expect(distance(start[focus], returning[focus])).toBeGreaterThan(0.003);
      expect(distance(returning[focus], turn[focus])).toBeGreaterThan(0.003);
      expect(frame(id, sampleStudioMotionCycle(0.5).pose)).toEqual(turn);
      expect(frame(id, sampleStudioMotionCycle(1).pose)).toEqual(start);
      expect(frame(id, Number.NaN)).toEqual(start);
      expect(frame(id, -1)).toEqual(start);
      expect(frame(id, 2)).toEqual(turn);

      let last = resolveStudio3DBody(start);
      let previous = start;
      let maxStep = 0,
        maxError = 0,
        maxDirection = 0,
        minHeight = Infinity,
        minSide = Infinity;
      let minArm = Infinity,
        minTorso = Infinity,
        minThigh = Infinity,
        minWristCos = 1,
        minLeg = Infinity,
        maxReach = 0;
      for (let i = 0; i <= 250; i++) {
        const r = frame(id, i / 250);
        const b = resolveStudio3DBody(r);
        for (const name of joints) {
          maxStep = Math.max(maxStep, distance(b[name], last[name]));
          minHeight = Math.min(minHeight, b[name][2]);
        }
        for (const d of directions) {
          maxDirection = Math.max(maxDirection, distance(r[d]!, previous[d]!));
          maxError = Math.max(maxError, Math.abs(1 - Math.hypot(...r[d]!)));
        }
        for (const side of sides) {
          const hip = b[`${side}Hip`],
            knee = b[`${side}Knee`],
            ankle = b[`${side}Ankle`];
          const shoulder = b[`${side}Sh`],
            elbow = b[`${side}Elb`],
            wrist = b[`${side}Wr`];
          maxError = Math.max(
            maxError,
            distance(ankle, r[`${side}Foot`]),
            distance(wrist, r[`${side}Hand`]),
            Math.abs(distance(hip, knee) - 0.4),
            Math.abs(distance(knee, ankle) - 0.39),
            Math.abs(distance(shoulder, elbow) - 0.28),
            Math.abs(distance(elbow, wrist) - 0.26),
          );
          minArm = Math.min(minArm, distance(shoulder, wrist));
          const forearm = minus(wrist, elbow);
          minWristCos = Math.min(
            minWristCos,
            dot(forearm, r[`${side}HandForward`]!) / Math.hypot(...forearm),
          );
          for (const point of [
            elbow,
            wrist,
            tip(elbow, forearm, 0.5),
            tip(shoulder, minus(elbow, shoulder), 0.6),
          ]) {
            minTorso = Math.min(
              minTorso,
              clearance(point, r.chest, r.spineMid),
              clearance(point, r.spineMid, r.pelvis),
            );
            minThigh = Math.min(
              minThigh,
              clearance(point, b.lHip, b.lKnee),
              clearance(point, b.rHip, b.rKnee),
            );
          }
          minLeg = Math.min(minLeg, distance(hip, ankle));
        }
        minSide = Math.min(
          minSide,
          distance(b.lKnee, b.rKnee),
          distance(b.lAnkle, b.rAnkle),
          distance(b.lElb, b.rElb),
          distance(b.lWr, b.rWr),
        );
        maxReach = Math.max(maxReach, distance(start[focus], r[focus]));
        last = b;
        previous = r;
      }
      expect(minHeight).toBeGreaterThan(0.03);
      expect(minArm).toBeGreaterThan(0.16);
      expect(minTorso).toBeGreaterThan(0.056);
      expect(minThigh).toBeGreaterThan(0.042);
      expect(minWristCos).toBeGreaterThan(Math.cos((95 * Math.PI) / 180));
      expect(minLeg).toBeGreaterThan(0.28);
      expect(minSide).toBeGreaterThan(0.067);
      expect(maxReach).toBeGreaterThan(0.02);
      expect(maxStep).toBeLessThan(0.04);
      expect(maxDirection).toBeLessThan(0.067);
      expect(maxError).toBeLessThan(0.0001);
      expect(frame(id, PHASE_3D_RAW_T.end)).toEqual(returning);
    },
  );
});

describe('apparatus and load-bearing contacts', () => {
  it('makes the Blender audit reject a missing toe direction, a wrong pedal, or a missed grip', () => {
    const poses = ATELIER_MOTION_TRACK_IDS.map((id) => {
      const { apparatus, bodyPosition, props } = exercise(id);
      const phases = Object.fromEntries(
        Object.entries(PHASE_3D_RAW_T).map(([phase, t]) => [
          phase,
          sampleUniversal3DExerciseRig(exercise(id), t),
        ]),
      );
      return { id, apparatus, bodyPosition, props, rigId: id, phases };
    });
    const audit = `
import json,runpy,sys
check = runpy.run_path("scripts/blender/audit_and_fix_all_poses.py")["audit_all_poses"]
poses = json.load(sys.stdin)
clean = check(poses)
peak = {p["id"]:p["phases"]["middle"] for p in poses}
del peak["world-chair-chair-footwork-toes"]["lFootForward"]
peak["world-chair-chair-standing-pump-side"]["lFoot"][1] *= -1
peak["specialty-chair-split-chair-supine-bridge-alternating-heel-press"]["lFoot"][2] += 0.026
peak["world-chair-chair-backward-step-down"]["rFoot"][1] *= -1
peak["world-cadillac-pushthrough-supine-footwork"]["rFootForward"] = [1,0,0]
peak["world-cadillac-pushthrough-parakeet"]["lFootForward"] = [1,0,0]
peak["world-cadillac-pushthrough-cat-stretch"]["lHand"][1] += 0.02
peak["world-cadillac-pushthrough-swan-dive"]["rHand"][1] += 0.021
# Changing the pelvis also changes the solved wrist positions. Isolate
# that negative case so it does not mask a missed grip in the next test.
pelvis = peak["world-barrel-barrel-chest-opener-kneeling"]["pelvis"]
lane = pelvis[1]
pelvis[1] = -0.32
sink = check(poses)["defectCountsByCategory"]["barrel_arch_sink"]
pelvis[1] = lane
peak["world-barrel-fusion-mobility-barrel-pigeon-release"]["lHand"][0] += 0.023
peak["world-cadillac-rollback-single-arm-twist"]["rHand"][2] -= 0.04
peak["world-cadillac-rollback-chest-opener"]["lHand"][2] -= 0.04
print(json.dumps([clean["defects"],check(poses)["defectCountsByCategory"],sink]))
`;
    const [defects, tampered, sink] = JSON.parse(
      execFileSync('python3', ['-I', '-B', '-c', audit], {
        encoding: 'utf8',
        input: JSON.stringify(poses),
      }),
    );
    expect(defects).toEqual({});
    expect(tampered.chair_pedal_contact_miss).toBe(4);
    expect(tampered.cadillac_pushthrough_bar_miss).toBe(4);
    expect(sink).toBe(1);
    expect(tampered.barrel_arch_grip_miss).toBe(1);
    expect(tampered.cadillac_rolldown_bar_miss).toBe(2);
  });

  it('keeps the support hand, knee or foot planted while the working side moves', () => {
    const ids = [
      'world-mat-quadruped-donkey-kick',
      'world-mat-quadruped-fire-hydrant',
      'world-cadillac-cadillac-quadruped-hip-extension',
    ] as const;
    for (const id of ids) {
      const start = frame(id, 0);
      const anchor = resolveStudio3DBody(start).lKnee;
      for (const t of steps) {
        const r = frame(id, t);
        expect(r.lHand).toEqual(start.lHand);
        expect(r.rHand).toEqual(start.rHand);
        expect(distance(resolveStudio3DBody(r).lKnee, anchor)).toBeLessThan(0.0001);
      }
      expect(frame(id, 1).rFoot[2] - start.rFoot[2]).toBeGreaterThan(0.155);
    }
    for (const t of steps) {
      const shell = sampleUniversal3DExerciseRig(exercise('world-mat-shell-stretch'), t);
      const { lKnee, rKnee } = resolveStudio3DBody(shell);
      expect(distance(lKnee, [0.038, 0.103, 0.096])).toBeLessThan(0.00001);
      expect(distance(rKnee, [0.038, -0.103, 0.096])).toBeLessThan(0.00001);
    }
    const first = frame('world-mat-shoulder-bridge-classic', 0);
    for (const t of steps) {
      const r = frame('world-mat-shoulder-bridge-classic', t);
      expect(r.lFoot).toEqual(first.lFoot);
      expect(r.pelvis).toEqual(first.pelvis);
    }
    const roller = frame('world-mat-roller-dead-bug', 1);
    expect(roller.pelvis[2]).toBeCloseTo(0.274);
    expect(roller.lFoot[2]).toBeCloseTo(0.084);
    expect(roller.rHand[2]).toBeCloseTo(0.081);
  });

  it('locks contact patches to the high footbar and allows a deliberate airborne phase', () => {
    for (const id of ATELIER_MOTION_TRACK_IDS) {
      if (id.startsWith('world-reformer-footwork-')) {
        const start = frame(id, 0);
        for (const t of steps) {
          const f = frame(id, t);
          expect(f.pelvis[0] - f.carriageX!).toBeCloseTo(0.32, 3);
          expect(f.ropeToFeet).toBeFalsy();
          if (id.endsWith('heels') || id.endsWith('arches')) {
            expect(f.rFoot).toEqual(start.rFoot);
          } else {
            const point = tip(f.rFoot, f.rFootForward!, 0.14);
            expect(Math.hypot(point[0] - 0.792, point[2] - 0.575)).toBeLessThan(0.003);
          }
        }
        if (!id.endsWith('prancing'))
          expect(start.carriageX! - frame(id, 1).carriageX!).toBeGreaterThan(0.32);
      }
      if (id.startsWith('world-reformer-jumpboard-')) {
        const roll = (t: number) => {
          const f = frame(id, t);
          expect(f.withJumpboard).toBe(true);
          return tip(f.rFoot, f.rFootForward!, 0.141)[0];
        };
        expect(roll(0)).toBeCloseTo(0.922, 4);
        expect(roll(0.5)).toBeCloseTo(0.922, 3);
        expect(roll(1)).toBeLessThan(0.84);
        expect(roll(sampleStudioMotionCycle(1).pose)).toBeCloseTo(0.922, 4);
      }
    }
  });

  it('conserves each free rope length as the carriage moves', () => {
    function length(f: Universal3DPoseRig, s: 'l' | 'r') {
      const v = f.ropeToFeet ? f[`${s}Foot`] : f[`${s}Hand`];
      return f.carriageX! + Math.hypot(v[0] + 1.095, Math.abs(v[1]) - 0.275, v[2] - 0.64);
    }
    for (const id of ATELIER_MOTION_TRACK_IDS.filter((id) => id.startsWith('world-reformer-'))) {
      const first = frame(id, 0);
      if (!first.ropeToFeet && !first.ropeToHands) continue;
      for (const t of steps) {
        const r = frame(id, t);
        for (const side of sides)
          expect(Math.abs(length(r, side) - length(first, side)), id).toBeLessThan(0.003);
      }
    }
  });

  it('keeps split pedals under the correct limb even when the figure faces the other way', () => {
    const ids = [
      'specialty-chair-split-chair-reciprocal-seated-footwork',
      'specialty-chair-split-chair-prone-reciprocal-swimming',
      'specialty-chair-split-chair-supine-bridge-alternating-heel-press',
    ] as const;
    for (const id of ids) {
      for (const t of steps) {
        const f = frame(id, t);
        const prone = id.includes('prone');
        const bridge = id.includes('bridge');
        for (const s of sides) {
          const v = prone ? f[`${s}Hand`] : f[`${s}Foot`];
          const contact = prone || bridge ? v : tip(v, f[`${s}FootForward`]!, 0.139);
          const a = ((v[1] < 0 ? f.lPedalDeg! : f.rPedalDeg!) * Math.PI) / 180;
          const h = 0.036 + (prone ? 0.034 : bridge ? 0.067 : 0.013);
          const x = -0.2 + 0.54 * Math.cos(a) - h * Math.sin(a);
          const z = 0.088 + 0.54 * Math.sin(a) + h * Math.cos(a);
          expect(Math.hypot(x - contact[0], z - contact[2]), id).toBeLessThan(0.0015);
        }
      }
      const first = frame(id, 0),
        last = frame(id, 1);
      expect(first.rPedalDeg).toBe(last.lPedalDeg);
      expect(first.lPedalDeg).toBe(last.rPedalDeg);
    }
    const knee = resolveStudio3DBody(frame('world-chair-chair-achilles-stretch', 0)).rKnee;
    for (const t of steps)
      expect(
        distance(knee, resolveStudio3DBody(frame('world-chair-chair-achilles-stretch', t)).rKnee),
      ).toBeLessThan(0.0002);
  });

  it('keeps the sliding and pivot bars in the hand or under the foot, with the correct spring count', () => {
    for (const t of steps) {
      for (const id of [
        'world-cadillac-rollback-single-arm-twist',
        'world-cadillac-rollback-chest-opener',
        'world-cadillac-rollback-supine-lat-press',
      ] as const) {
        const f = frame(id, t);
        expect(
          Math.hypot(f.rHand[0] - f.rolldownBar![0], f.rHand[2] - f.rolldownBar![1]),
        ).toBeLessThan(0.001);
      }
      for (const id of [
        'world-cadillac-pushthrough-seated-forward',
        'world-cadillac-pushthrough-supine-footwork',
      ] as const) {
        const f = frame(id, t);
        const a = (f.pushthroughDeg! * Math.PI) / 180;
        const [pivotX, pivotZ] = f.pushthroughPivot ?? [.62, 1.94];
        const p = id.includes('footwork') ? tip(f.rFoot, f.rFootForward!, 0.151) : f.rHand;
        expect(
          Math.hypot(p[0] - (pivotX - 0.66 * Math.sin(a)), p[2] - (pivotZ - 0.66 * Math.cos(a))),
        ).toBeLessThan(0.007);
      }
      const clam = frame('world-cadillac-legsprings-side-clam', t);
      expect(clam.sideLegSpring).toBe('right');
      expect(clam.legSprings).toBeFalsy();
      expect(frame('world-cadillac-legsprings-frog', t).legSprings).toBe(true);
    }
  });

  it('retains both support handles on the arch and the ladder rung during the side lift', () => {
    for (const t of steps) {
      for (const id of [
        'world-barrel-spine-corrector-leg-circles',
        'world-barrel-spine-corrector-scissors',
        'world-barrel-spine-corrector-bicycle',
        'world-barrel-spine-corrector-helicopter',
      ] as const) {
        const f = frame(id, t);
        expect(f.isSpineCorrector).toBe(true);
        expect(f.lHand).toEqual([-0.227, -0.268, 0.18]);
        expect(f.rHand).toEqual([-0.227, 0.268, 0.18]);
        expect(f.chest[2]).toBeCloseTo(0.122, 4);
      }
      const grip = frame('world-barrel-barrel-side-leg-lift', t).lHand;
      expect(grip[0]).toBeCloseTo(0.52 - (0.91 - 0.035) * 0.039);
      expect(grip[2]).toBeCloseTo(0.91);
    }
  });
});

describe('native preview projection', () => {
  it.each([
    'world-mat-criss-cross',
    'world-reformer-jumpboard-single-leg-hop',
    'world-chair-chair-footwork-heels',
    'world-cadillac-legsprings-frog',
    'world-barrel-spine-corrector-bicycle',
  ])('projects finite, distinct frames for %s', (id) => {
    const projections = Object.values(PHASE_3D_RAW_T).map((t) => {
      const scene = projectStudio3DSceneForSvg(exercise(id), t, 320, 200);
      expect(scene.elements.length).toBeGreaterThan(0);
      const geometry = scene.elements.map((el) => el.d ?? el.points ?? el.x1).join(' ');
      expect(geometry).not.toMatch(/NaN|Infinity/);
      return geometry;
    });
    expect(new Set(projections).size).toBe(3);
  });
});
