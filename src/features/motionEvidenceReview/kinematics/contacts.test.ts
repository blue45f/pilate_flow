import { describe, expect, it } from 'vitest';
import type { AtelierMotionTrackId } from '../../../data/atelierMotionTracks';
import { ALL_INTERNALIZED_BY_ID } from '../../../data/completePilatesSpecialtyRepertoire';
import type { Universal3DPoseRig, Vec3 } from '../../../data/universal3dExerciseRigs';
import { resolveStudio3DBody } from '../../../utils/realtimeStudio3dEngine';
import { sampleStudio3DMotionRig } from '../../../utils/studio3dMotionTrack';

const sides = ['l', 'r'] as const;
const steps = Array.from({ length: 41 }, (_, i) => i / 40);
const at = (id: AtelierMotionTrackId, t: number) =>
  sampleStudio3DMotionRig(ALL_INTERNALIZED_BY_ID.get(id)!, t);
const sign = (s: 'l' | 'r') => (s === 'l' ? -1 : 1);
const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const tip = (p: Vec3, d: Vec3, length: number): Vec3 => [
  p[0] + length * d[0],
  p[1] + length * d[1],
  p[2] + length * d[2],
];
const rad = (deg: number) => (deg * Math.PI) / 180;
const circle = (v: Vec3) => Math.hypot(v[0] + 0.3, v[2] - 0.55);

// Derive the contact patches independently from the GLB pivot dimensions.
function pedal(f: Universal3DPoseRig, y: number, height: number): Vec3 {
  const a = rad(f.pedalDeg!);
  const h = 0.036 + height;
  return [
    -0.2 + 0.54 * Math.cos(a) - h * Math.sin(a),
    y,
    0.088 + 0.54 * Math.sin(a) + h * Math.cos(a),
  ];
}

function crossbar(f: Universal3DPoseRig, y: number): Vec3 {
  const a = rad(f.pushthroughDeg!);
  return [0.62 - 0.66 * Math.sin(a), y, 1.94 - 0.66 * Math.cos(a)];
}

describe('mat supports and props', () => {
  it('keeps the support foot and palm down as the free leg lifts or the torso turns', () => {
    for (const id of [
      'world-mat-star-side-plank',
      'world-mat-side-plank-thread-needle',
      'world-mat-inverted-v-pike',
      'world-mat-fusion-mobility-spinal-wave',
    ] as const) {
      const base = at(id, 0);
      for (const t of steps) {
        const f = at(id, t);
        expect(f.lFoot).toEqual(base.lFoot);
        expect(f.lHand).toEqual(base.lHand);
        expect(f.lHand[2]).toBeCloseTo(0.081, 5);
      }
    }
    const star = at('world-mat-star-side-plank', 1);
    expect(star.rFoot[2] - star.lFoot[2]).toBeGreaterThan(0.5);
    const shell = resolveStudio3DBody(at('world-mat-shell-stretch', 0));
    for (const t of steps) {
      const f = at('world-mat-shell-stretch', t);
      expect(distance(resolveStudio3DBody(f).lKnee, shell.lKnee)).toBeLessThan(0.00001);
      expect(f.rHand[2]).toBeCloseTo(0.081, 5);
    }
  });

  it('centres the ring between both hands and performs three separate squeeze pulses', () => {
    for (const id of [
      'world-mat-circle-roll-up',
      'world-mat-circle-teaser',
      'world-mat-circle-chest-press',
    ] as const) {
      for (const t of steps) {
        const { lHand, rHand } = at(id, t);
        expect(lHand).toEqual([rHand[0], -rHand[1], rHand[2]]);
        expect(distance(lHand, rHand)).toBeGreaterThan(0.29);
        expect(distance(lHand, rHand)).toBeLessThan(0.34);
      }
    }
    const widths = Array.from(
      { length: 121 },
      (_, i) => at('world-mat-circle-teaser', i / 120).rHand[1],
    );
    // Count downward crossings, not machine-precision noise on the plateau.
    expect(widths.filter((w, i) => w < 0.15 && widths[i - 1] >= 0.15)).toHaveLength(3);
  });

  it('rests both lower legs on the crosswise roller without reversing an elbow', () => {
    const exercise = ALL_INTERNALIZED_BY_ID.get('world-mat-breast-stroke--var-roller')!;
    let last = resolveStudio3DBody(sampleStudio3DMotionRig(exercise, 0));
    let greatestStep = 0;
    for (let i = 0; i <= 100; i++) {
      const f = sampleStudio3DMotionRig(exercise, i / 100);
      expect(f).toMatchObject({ rigId: 'world-mat-breast-stroke', withFoamRollerUnderShins: true });
      expect(f.withFoamRollerUnderSpine).toBeFalsy();
      const body = resolveStudio3DBody(f);
      for (const s of sides) {
        const knee = body[`${s}Knee`],
          ankle = body[`${s}Ankle`];
        const dx = ankle[0] - knee[0],
          dz = ankle[2] - knee[2];
        const fraction = ((0.664 - knee[0]) * dx + (0.113 - knee[2]) * dz) / (dx * dx + dz * dz);
        expect(fraction).toBeGreaterThan(0.1);
        expect(fraction).toBeLessThan(0.9);
        expect(
          Math.hypot(knee[0] + fraction * dx - 0.664, knee[2] + fraction * dz - 0.113),
        ).toBeCloseTo(0.068 + 0.042, 5);
        greatestStep = Math.max(greatestStep, distance(body[`${s}Elb`], last[`${s}Elb`]));
      }
      last = body;
    }
    expect(greatestStep).toBeLessThan(0.045);
  });
});

describe('reformer carriage and stable contacts', () => {
  it('slides the knee support with the carriage and clears the pad for the hover', () => {
    for (const id of [
      'world-reformer-reformer-knee-stretch-flat',
      'world-reformer-reformer-wheelbarrow',
      'world-reformer-reformer-bear-crawl',
      'world-reformer-reformer-eves-lunge-stretch',
    ] as const) {
      const start = at(id, 0);
      const offset = resolveStudio3DBody(start).rKnee[0] - start.carriageX!;
      for (const t of steps) {
        const f = at(id, t);
        const { rKnee } = resolveStudio3DBody(f);
        expect(f.lHand).toEqual(start.lHand);
        expect(f.rHand).toEqual(start.rHand);
        expect(rKnee[2]).toBeCloseTo(id.endsWith('bear-crawl') ? 0.497 : 0.467, 5);
        expect(f.rFoot[0] - f.carriageX!).toBeCloseTo(-0.103, 5);
        if (!id.endsWith('eves-lunge-stretch'))
          expect(rKnee[0] - f.carriageX!).toBeCloseTo(offset, 5);
      }
    }
  });
  it('keeps one foot on the platform and moves the other with the carriage', () => {
    for (const id of [
      'world-reformer-reformer-skating',
      'world-reformer-reformer-side-splits-heavy',
      'world-reformer-reformer-reverse-lunge',
    ] as const) {
      const reverse = id.endsWith('reverse-lunge');
      const fixed = reverse ? 'lFoot' : 'rFoot';
      const sliding = reverse ? 'rFoot' : 'lFoot';
      const start = at(id, 0);
      for (const t of steps) {
        const f = at(id, t);
        expect(f[fixed]).toEqual(start[fixed]);
        expect(f[fixed][2]).toBeCloseTo(0.444, 5);
        expect(f[sliding][0] - f.carriageX!).toBeCloseTo(start[sliding][0] - start.carriageX!, 5);
      }
      expect(start.carriageX! - at(id, 1).carriageX!).toBeGreaterThan(0.21);
    }
  });
  it('holds the high footbar until the dive and both ankles throughout the long-box rock', () => {
    const swan = at('world-reformer-shortbox-swan', 0);
    for (const t of steps) {
      const dive = at('world-reformer-longbox-swan-dive', t);
      const rock = at('world-reformer-longbox-rocking', t);
      const seated = at('world-reformer-reformer-stomach-massage-flat', t);
      for (const s of sides) {
        const hand = `${s}Hand` as const,
          foot = `${s}Foot` as const;
        expect(at('world-reformer-shortbox-swan', t)[hand]).toEqual(swan[hand]);
        if (t <= 0.57) expect(dive[hand]).toEqual(swan[hand]);
        expect(distance(rock[hand], rock[foot])).toBeCloseTo(0.043, 5);
        const ball = tip(seated[foot], seated[`${s}FootForward`]!, 0.14);
        expect(distance(ball, [0.792, sign(s) * 0.128, 0.575])).toBeLessThan(0.001);
      }
    }
    const free = at('world-reformer-longbox-swan-dive', 1).rHand;
    expect(distance(free, swan.rHand)).toBeGreaterThan(0.23);
  });
});

describe('Cadillac bar and frame supports', () => {
  it('keeps at least one hand on the moving bar throughout the swan handoff', () => {
    for (const id of [
      'world-cadillac-pushthrough-cat-stretch',
      'world-cadillac-pushthrough-mermaid',
      'world-cadillac-pushthrough-standing-squat',
      'world-cadillac-fusion-mobility-cadillac-spinal-wave',
      'world-cadillac-pushthrough-swan-dive',
    ] as const) {
      for (const t of steps) {
        const f = at(id, t);
        const lane = id.endsWith('cat-stretch')
          ? 0.158
          : id.endsWith('mermaid')
            ? 0.058
            : id.endsWith('swan-dive')
              ? 0.148
              : -0.154;
        const right = distance(f.rHand, crossbar(f, lane)),
          left = distance(f.lHand, crossbar(f, -lane));
        if (id.endsWith('swan-dive')) {
          expect(Math.min(right, left)).toBeLessThan(0.001);
          if (t === 0.3) expect(right).toBeGreaterThan(0.27);
          if (t === 1) expect(left).toBeGreaterThan(0.27);
        } else {
          expect(right).toBeLessThan(0.001);
          if (!id.endsWith('mermaid')) expect(left).toBeLessThan(0.001);
        }
      }
    }
  });
  it('supports both arches on the bar while keeping the pelvis above the deck', () => {
    for (const t of steps) {
      const f = at('world-cadillac-pushthrough-parakeet', t);
      for (const s of sides) {
        const axis = f[`${s}FootForward`]!;
        const sole = tip(tip(f[`${s}Foot`], axis, 0.091), [axis[2], 0, -axis[0]], 0.037);
        expect(distance(sole, crossbar(f, 0.112 * sign(s)))).toBeLessThan(0.001);
      }
      expect(f.pelvis[2] - f.chest[2]).toBeGreaterThan(0.24);
    }
  });
  it('holds each standing bar or upright at its own attachment', () => {
    for (const t of steps) {
      for (const id of [
        'world-cadillac-rollback-standing-chest-expansion',
        'world-cadillac-cadillac-standing-rolldown',
      ] as const) {
        const f = at(id, t);
        for (const s of sides) {
          const hand = f[`${s}Hand`];
          expect([hand[0], hand[2]]).toEqual(f.rolldownBar);
        }
        expect(f.rolldownBarAnchorX).toBe(-1.05);
      }
      for (const id of [
        'world-cadillac-fusion-barre-cadillac-plie-releve',
        'world-cadillac-fusion-barre-cadillac-attitude-passe',
      ] as const) {
        expect(at(id, t).lHand.slice(0, 2)).toEqual([1.05, -0.31]);
      }
      const f = at('world-cadillac-fusion-barre-cadillac-arabesque-pulse', t);
      expect(f.rHand.slice(0, 2)).toEqual([1.05, -0.31]);
      expect(f.lHand.slice(0, 2)).toEqual([1.05, 0.31]);
    }
  });
});

describe('chair seat and pedal contacts', () => {
  it('tracks the correct pedal with the rear foot, leaving the front heel planted', () => {
    for (const id of [
      'world-chair-chair-backward-step-down',
      'world-chair-chair-single-leg-squat',
      'world-chair-chair-mountain-climber-handsfree',
      'world-chair-chair-side-lying-pedal-press',
    ] as const) {
      const side = id.includes('side-lying');
      const start = at(id, 0);
      for (const t of steps) {
        const f = at(id, t);
        const toe = tip(f.rFoot, f.rFootForward!, 0.139);
        expect(distance(toe, pedal(f, side ? -0.104 : -0.105, 0.013))).toBeLessThan(0.001);
        if (!side) {
          expect(f.lFoot).toEqual(start.lFoot);
          expect(f.lFoot[2]).toBeCloseTo(0.673, 5);
        }
        const { rKnee, rAnkle } = resolveStudio3DBody(f);
        for (const portion of [0, 0.25, 0.5, 0.75, 1]) {
          const x = rKnee[0] + portion * (rAnkle[0] - rKnee[0]);
          const z = rKnee[2] + portion * (rAnkle[2] - rKnee[2]);
          expect(
            Math.hypot(Math.max(0, x - 0.16), Math.max(0, z - 0.611, 0.549 - z)),
          ).toBeGreaterThan(0.041);
        }
      }
    }
  });
  it('maintains one or two hand supports during each pedal press', () => {
    const supported = [
      ['world-chair-chair-hamstring-stretch-1', 'rHand', -0.142],
      ['world-chair-chair-side-plank-pedal', 'lHand', -0.073],
      ['world-chair-chair-tricep-sit', 'rHand', 0.151],
      ['world-chair-chair-seated-one-arm-press', 'lHand', 0.105],
      ['world-chair-chair-kneeling-one-arm-press', 'lHand', 0.105],
      ['world-chair-chair-side-body-twist', 'lHand', -0.097],
      ['world-chair-chair-one-arm-pushup', 'rHand', 0.062],
      ['world-chair-chair-bear-hover-pedal', 'rHand', -0.144],
      ['world-chair-fusion-mobility-chair-spinal-wave', 'rHand', -0.127],
    ] as const;
    for (const t of steps) {
      for (const [id, hand, y] of supported) {
        const f = at(id, t);
        expect(distance(f[hand], pedal(f, y, 0.034)), id).toBeLessThan(0.001);
      }
      const swan = at('world-chair-chair-swan-one-arm', t);
      expect(distance(swan.rHand, pedal(swan, swan.rHand[1], 0.034))).toBeLessThan(0.001);
      expect(swan.rHand[1]).toBeGreaterThan(0.06);
      expect(swan.rHand[1]).toBeLessThan(0.141);
      const bear = resolveStudio3DBody(at('world-chair-chair-bear-hover-pedal', t));
      expect(bear.rKnee[2]).toBeGreaterThan(0.048);
      expect(bear.rKnee[2]).toBeLessThan(0.08);
    }
    expect(at('world-chair-chair-swan-one-arm', 1).lHand[2]).toBeGreaterThan(0.85);
  });
});

describe('barrel and lower arch geometry', () => {
  it('uses the physical ladder height and keeps each heel or instep on the upper curve', () => {
    for (const t of steps) {
      const cork = at('world-barrel-barrel-corkscrew', t);
      for (const s of sides) {
        expect(cork[`${s}Hand`]).toEqual([0.52 - (0.91 - 0.035) * 0.039, -0.168 * sign(s), 0.91]);
        for (const id of [
          'world-barrel-barrel-layout-extension',
          'world-barrel-barrel-layback-stretch',
        ] as const) {
          const foot = at(id, t)[`${s}Foot`];
          expect(foot[0] + 0.056).toBeCloseTo(0.52 - (0.76 - 0.035) * 0.039, 5);
          expect(foot[2]).toBe(0.76);
        }
      }
      for (const id of [
        'world-barrel-barrel-ballet-stretch-front',
        'world-barrel-barrel-ballet-stretch-side',
      ] as const) {
        const f = at(id, t);
        expect(f.lFoot[2]).toBe(0.061);
        expect(circle(f.rFoot)).toBeCloseTo(0.33 + 0.062, 5);
      }
      for (const id of [
        'world-barrel-barrel-ballet-stretch-back',
        'world-barrel-fusion-athletic-barrel-bulgarian-squat',
      ] as const) {
        const f = at(id, t);
        const foot = tip(f.rFoot, f.rFootForward!, 0.086);
        expect(circle(foot)).toBeCloseTo(0.33 + 0.038, 5);
        expect(f.lFoot).toEqual(at(id, 0).lFoot);
      }
    }
  });
  it('keeps transverse grips on the vault and uses the step only on the shorter arch', () => {
    for (const t of steps) {
      for (const id of [
        'world-barrel-barrel-chest-opener-kneeling',
        'world-barrel-fusion-mobility-barrel-pigeon-release',
      ] as const) {
        const f = at(id, t);
        const knee = id.endsWith('kneeling');
        expect(f.pelvis[1]).toBeLessThan(-0.4);
        for (const s of sides) {
          const hand = f[`${s}Hand`];
          expect(hand[1]).toBe(knee ? -0.259 : -0.223);
          expect(circle(hand)).toBeCloseTo(0.33 + (knee ? 0.038 : 0.036), 5);
        }
      }
      for (const id of [
        'world-barrel-spine-corrector-shoulder-bridge',
        'world-barrel-spine-corrector-side-situp',
        'world-barrel-spine-corrector-mermaid',
        'world-barrel-arc-barrel-hundred',
      ] as const) {
        const f = at(id, t);
        expect(f.isSpineCorrector).toBe(true);
        expect(f.pelvis[2]).toBeLessThan(0.54);
      }
      const bridge = at('world-barrel-spine-corrector-shoulder-bridge', t);
      expect(bridge.lHand).toEqual([-0.094, -0.268, 0.18]);
      expect(bridge.rHand).toEqual([-0.094, 0.268, 0.18]);
    }
  });
});
