import { describe, expect, it } from 'vitest';
import { longStretchSeries } from './longStretch';
import { reformerControl } from './reformerControl';
import { reformerSeries } from './reformerSeries';
import { supportedTable } from './supportedTable';
import { standingLadder } from './standingLadder';
import { sampleStudioFoundation } from './studioFoundations';
import { ALL_INTERNALIZED_BY_ID } from '../completePilatesSpecialtyRepertoire';
import { minus } from '../../features/motionEvidenceReview/kinematics/pose';
import { resolveStudio3DGuide } from '../../utils/realtimeStudio3dEngine';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { reformerRopes } from '../../utils/reformerRopeContacts';
import { thighBand } from '../../utils/studioPropFrame';
import type { Vec3 } from '../universal3dExerciseRigs';

const ids = Object.keys({ ...reformerControl, ...reformerSeries, ...supportedTable, ...standingLadder, ...longStretchSeries });
const at = (id: string, t: number, returning = false) =>
  sampleStudio3DMotionRig(ALL_INTERNALIZED_BY_ID.get(id)!, t, returning);
const distance = (a: Vec3, b: Vec3) => Math.hypot(...minus(a, b));

describe('기구의 지지점과 동작의 왕복 경로', () => {
  it('returns to the same start and end and never disconnects a limb or changes a taut rope on seek', () => {
    for (const id of ids) {
      const initial = at(id, 0);
      expect(initial.rigId, id).toBe(id);
      const saved = reformerRopes(initial, initial.carriageX ?? 0).map(
        ({ pulley, end }) => distance(pulley, end) + (initial.carriageX ?? 0),
      );
      let previous = initial;
      let longestArm = 0, longestLeg = 0, jump = 0, lengthError = 0;
      for (let frame = 0; frame <= 200; frame++) {
        const back = frame > 100;
        const t = (back ? 200 - frame : frame) / 100;
        const p = at(id, t, back);
        const g = resolveStudio3DGuide(p);
        longestArm = Math.max(longestArm, distance(p.lHand, g.lSh), distance(p.rHand, g.rSh));
        longestLeg = Math.max(longestLeg, distance(p.lFoot, g.lHip), distance(p.rFoot, g.rHip));
        for (const key of ['pelvis', 'chest', 'lHand', 'rHand', 'lFoot', 'rFoot'] as const)
          jump = Math.max(jump, distance(previous[key], p[key]));
        if (p.carriageX !== undefined) {
          const x = p.carriageX;
          reformerRopes(p, x).forEach(({ pulley, end, inHand, onFoot }, i) => {
            if (inHand || onFoot)
              lengthError = Math.max(lengthError, Math.abs(saved[i]! - distance(pulley, end) - x));
          });
        }
        previous = p;
      }
      expect(longestArm, id).toBeLessThanOrEqual(0.54);
      expect(longestLeg, id).toBeLessThanOrEqual(0.79);
      expect(jump, id).toBeLessThan(0.06);
      expect(lengthError, id).toBeLessThan(1e-6);
      expect(previous).toEqual(initial);
      expect(at(id, 1, true)).toEqual(at(id, 1, false));
      expect(sampleStudioFoundation(id, Number.NaN, true)).toEqual(sampleStudioFoundation(id, 0, false));
    }
  });

  it('holds the footbar, ladder and tower independently of the moving body', () => {
    for (const t of [0.06, 0.45, 0.86, 1]) {
      const ladder = at('original-barrel-standing-rotation', t);
      expect(ladder.lHand).toEqual(at(ladder.rigId, 0).lHand);
      const front = at('crawled-reformer-front-splits', t);
      expect(front.lHand[0]).toBe(0.85);
      expect(front.lFoot).toEqual(at(front.rigId, 0).lFoot);
      expect(front.rFoot[0] - front.carriageX!).toBeCloseTo(-0.108, 6);
      const russian = at('crawled-reformer-russian-splits', t);
      expect(russian.rFoot).toEqual(at(russian.rigId, 0).rFoot);
      expect(russian.lFoot[0] - russian.carriageX!).toBeCloseTo(-0.099, 6);
      const bar = at('crawled-cadillac-9-essential-flow', t);
      expect(bar.rolldownBar).toEqual([bar.rHand[0], bar.rHand[2]]);
      expect(bar.trapezeStrap).toBe(true);
      expect(at('expanded-cadillac-standing-fencing', t).rFoot).toEqual([1.817, 0, 0.072]);
    }
  });

  it('keeps the idle loop docked in a single-arm or single-foot exercise', () => {
    for (const id of ['ex-kr-reformer-04', 'ex-lower-04']) {
      const p = at(id, 0.43);
      const ropes = reformerRopes(p, p.carriageX!);
      expect(ropes.filter((r) => r.inHand || r.onFoot)).toHaveLength(1);
      expect(ropes.find((r) => r.inHand || r.onFoot)?.end).toEqual(
        id === 'ex-lower-04' ? p.rFoot : p.rHand,
      );
      expect(ropes.find((r) => !r.inHand && !r.onFoot)?.end[0]).toBeCloseTo(p.carriageX! - 0.238);
    }
  });

  it('distinguishes a forward and lateral arm circle, the flat-back hinge, and carriage stops', () => {
    const circle = 'expanded-reformer-arm-circles';
    expect(at(circle, 1).rHand[2]).toBeGreaterThan(at(circle, 1).chest[2] + 0.44);
    expect(at(circle, 0.5, true).rHand[1]).toBeGreaterThan(at(circle, 0.5).rHand[1] + 0.38);
    const row = at('expanded-reformer-rowing-90', 0.45);
    expect(row.chest[0]).toBeGreaterThan(row.pelvis[0] + 0.15);
    const bridge = 'ex-kr-reformer-01';
    expect(at(bridge, 0.25).carriageX).toBeLessThan(at(bridge, 0).carriageX! - 0.25);
    expect(at(bridge, 0.56).carriageX).toBe(at(bridge, 1).carriageX);
    expect(at(bridge, 0.25, true).carriageX).toBe(at(bridge, 1).carriageX);
    expect(at(bridge, 1).flatHeadrest).toBe(true);
  });

  it('wraps the band above the knees with a continuous finite-width edge', () => {
    const faces = thighBand([0, -0.08, 0], [0, 0.08, 0], [0.4, -0.17, 0], [0.4, 0.17, 0], 1, false);
    expect(faces.length).toBeGreaterThan(12);
    for (const [i, face] of faces.entries()) {
      expect(face.verts[1]).toEqual(faces[(i + 1) % faces.length]!.verts[0]);
      expect(distance(face.verts[0], face.verts[3])).toBeCloseTo(0.044);
    }
  });
});
