import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import { STUDIO_INSTRUCTORS } from '../../data/blenderStudioGlbManifest';
import { parseApparatusDynamicGlb } from '../../utils/apparatusDynamicGlbLoader';
import { resolveStudio3DGuide } from '../../utils/realtimeStudio3dEngine';
import { reformerHeadrest } from '../../utils/reformerHeadrest';
import {
  computeRetargetedBoneMatrices,
  parseSkinnedHumanoidGlb,
} from '../../utils/skinnedHumanoidRetargeter';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { gripMorphs } from '../../utils/studioGuideHands';
import { getStudioMotionTiming, sampleStudioMotionCycle } from '../../utils/studioMotionPlayback';
import type { MotionDocument } from './glb';
import { exportStudioMotionGlb } from './index';

const folder = 'public/models/pilates-studio/';
const read = (file: string) => Uint8Array.from(readFileSync(folder + file));
const source = read(STUDIO_INSTRUCTORS.rose.fileName);
const instructor = parseSkinnedHumanoidGlb(source.buffer);
const equipment = read('apparatus-dynamic-parts-v1.glb');
const apparatus = parseApparatusDynamicGlb(equipment.buffer);
const exercise = (id: string) => ALL_INTERNALIZED_BY_ID.get(id)!;
const push = exercise('world-cadillac-pushthrough-swan-dive');

function unpack(bytes: Uint8Array<ArrayBuffer>) {
  const view = new DataView(bytes.buffer);
  const read = (at: number) => view.getUint32(at, true);
  const header = 20 + read(12);
  expect([
    read(0),
    read(4),
    read(8),
    read(16),
    read(header + 4),
    read(header) + header + 8,
  ]).toEqual([0x46546c67, 2, bytes.length, 0x4e4f534a, 0x004e4942, bytes.length]);
  const json = new TextDecoder().decode(bytes.subarray(20, header));
  const doc = JSON.parse(json) as MotionDocument;
  const bin = bytes.subarray(header + 8);
  const data = (id: number) => {
    const v = doc.bufferViews[id];
    return bin.subarray(v.byteOffset, v.byteOffset + v.byteLength);
  };
  const floats = (i: number) => {
    const raw = data(doc.accessors[i].bufferView!);
    return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  };
  function track(node: number, path: string) {
    const { channels, samplers } = doc.animations[0];
    const channel = channels.find((c) => c.target.node === node && c.target.path === path)!;
    return floats(samplers[channel.sampler].output);
  }
  return { doc, json, bin, data, track, floats };
}

// Independent glTF TRS reader. Apply the bind-space point and undo the
// coordinate change. Compare to the same key in the live Z-up renderer.
function point(
  q: Float32Array,
  s: Float32Array,
  t: Float32Array,
  frame: number,
  x: number,
  y: number,
  z: number,
) {
  const [a, b, c, d] = q.subarray(4 * frame, 4 * frame + 4);
  const i = frame * 3;
  const u = x * s[i],
    v = y * s[i + 1],
    w = z * s[i + 2];
  const dx = 2 * (b * w - c * v),
    dy = 2 * (c * u - a * w),
    dz = 2 * (a * v - b * u);
  return [
    t[i] + u + d * dx + b * dz - c * dy,
    -(t[i + 2] + w + d * dz + a * dy - b * dx),
    t[i + 1] + v + d * dy + c * dx - a * dz,
  ];
}

describe('one-cycle studio GLB', () => {
  it.each(Object.values(STUDIO_INSTRUCTORS))(
    'keeps the embedded skin and textures of $fileName',
    async (meta) => {
      const raw = read(meta.fileName);
      const asset = parseSkinnedHumanoidGlb(raw.buffer);
      const old = unpack(raw);
      const out = unpack(await exportStudioMotionGlb(push, asset, { apparatus: null }));
      const { doc, bin } = out;
      expect(Buffer.from(bin.subarray(0, old.bin.length)).equals(old.bin)).toBe(true);
      expect(doc.images).toEqual(old.doc.images);
      expect(doc.materials).toEqual(old.doc.materials);
      expect(doc.meshes[0].primitives[0].attributes).toEqual(
        old.doc.meshes[0].primitives[0].attributes,
      );
      const skin = doc.skins[0];
      expect(skin.inverseBindMatrices).toBe(old.doc.skins[0].inverseBindMatrices);
      expect(skin.joints.map((i) => doc.nodes[i].name)).toEqual(asset.jointNames);
      expect(doc.nodes[skin.skeleton!].children).toEqual(skin.joints);
      expect(doc.scenes[0].nodes).toEqual([
        skin.skeleton,
        doc.nodes.findIndex((n) => n.skin === 0),
      ]);
      expect(doc.animations.map((a) => a.name)).toEqual(['StudioMotion']);
      const clip = doc.animations[0];
      expect(clip.channels).toHaveLength(64);
      const times = out.floats(clip.samplers[0].input);
      expect([times[0], times.at(-1), times.length]).toEqual([0, 8, 241]);
      expect(times.every((v, i) => i === 0 || v > times[i - 1])).toBe(true);
      expect(
        doc.bufferViews.every(
          (b) => b.byteOffset % 4 === 0 && b.byteOffset + b.byteLength <= bin.length,
        ),
      ).toBe(true);
      expect(doc.asset.extras.licenseText).toBe(readFileSync(folder + 'GNM-LICENSE.txt', 'utf8'));
      expect(doc.asset.copyright).toContain('Copyright 2026 Google LLC');
    },
  );

  it.each([
    [push.id, 8],
    ['crawled-mat-pilates-pushup', 12],
    ['original-chair-alternating-pedal', 8],
    ['original-reformer-parallel-footwork', 8],
    ['original-barrel-supported-arm-reach', 8],
  ] as const)('reconstructs all 21 studio matrices throughout %s', async (id, duration) => {
    const ex = exercise(id);
    const fps = 10;
    const { doc, track } = unpack(
      await exportStudioMotionGlb(ex, instructor, { fps, apparatus: null }),
    );
    const bind = instructor.inverseBindMatrices;
    const timing = getStudioMotionTiming(id);
    const last = duration * fps;
    let error = 0;
    const steps = [0, Math.floor(last * 0.29), last / 2, Math.floor(last * 0.7), last];
    const keys = steps.map((frame) => {
      const phase = sampleStudioMotionCycle(frame / last, timing);
      const rig = sampleStudio3DMotionRig(ex, phase.pose, phase.id === 'return');
      const guide = resolveStudio3DGuide(
        rig,
        undefined,
        1 + 0.022 * Math.sin(phase.pose * Math.PI),
        ex.apparatus,
        rig.flatHeadrest ? 'flat' : reformerHeadrest(ex),
      );
      return computeRetargetedBoneMatrices(instructor, guide);
    });
    doc.skins[0].joints.forEach((node, j) => {
      const q = track(node, 'rotation'),
        t = track(node, 'translation'),
        s = track(node, 'scale');
      expect(q).toHaveLength(4 * (last + 1));
      for (let k = 0; k < q.length; k += 4) {
        const [a, b, c, d] = q.subarray(k, k + 4);
        expect(Math.hypot(a, b, c, d)).toBeCloseTo(1, 6);
        if (k)
          expect(a * q[k - 4] + b * q[k - 3] + c * q[k - 2] + d * q[k - 1]).toBeGreaterThanOrEqual(
            -1e-7,
          );
      }
      steps.forEach((frame, i) => {
        const m = keys[i],
          o = j * 16;
        // Origin + unit basis endpoints determine the complete affine transform.
        for (const offset of [0, 4, 8, 12]) {
          const component = (axis: number) =>
            bind[o + 12 + axis] + (offset < 12 ? bind[o + offset + axis] : 0);
          const got = point(q, s, t, frame, component(0), component(1), component(2));
          got.forEach((v, k) => {
            error = Math.max(
              error,
              Math.abs(v - m[o + 12 + k] - (offset < 12 ? m[o + offset + k] : 0)),
            );
          });
        }
      });
    });
    expect(error).toBeLessThan(0.00001);
  });

  it('releases the correct hand while keeping both sparse grip targets in bind coordinates', async () => {
    const { doc, data, track } = unpack(
      await exportStudioMotionGlb(push, instructor, { apparatus }),
    );
    const mesh = doc.meshes[0];
    expect(mesh.extras?.targetNames).toEqual(['StudioLeftGrip', 'StudioRightGrip']);
    const grips = gripMorphs(instructor);
    mesh.primitives[0].targets!.forEach((target, k) => {
      const shape = k === 0 ? grips.left : grips.right;
      for (const key of ['POSITION', 'NORMAL'] as const) {
        const a = doc.accessors[target[key]];
        const sparse = a.sparse!;
        expect([a.count, sparse.count]).toEqual([instructor.vertexCount, shape.vertices.length]);
        const raw = data(sparse.values.bufferView);
        const ids = data(sparse.indices.bufferView);
        expect(new Uint32Array(ids.buffer, ids.byteOffset, ids.byteLength / 4)).toEqual(
          shape.vertices,
        );
        expect(new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4)).toEqual(
          key === 'POSITION' ? shape.positions : shape.normals,
        );
      }
    });
    const weights = track(
      doc.nodes.findIndex((n) => n.skin === 0),
      'weights',
    );
    expect([...weights.slice(0, 2), ...weights.slice(240, 242), ...weights.slice(-2)]).toEqual([
      1, 1, 0, 1, 1, 1,
    ]);
    const ptb = track(
      doc.nodes.findIndex((n) => n.name === 'cadillac_ptb'),
      'rotation',
    );
    expect(ptb.slice(0, 4)).not.toEqual(ptb.slice(480, 484));
  });

  it('keeps split pedals independent and embeds the studio finish atlas', async () => {
    const { doc, data, track } = unpack(
      await exportStudioMotionGlb(exercise('original-chair-alternating-pedal'), instructor, {
        apparatus,
      }),
    );
    const original = unpack(equipment);
    const image = (d: MotionDocument) =>
      d.images.find((i) => i.name === 'AtelierFinish_parts')!.bufferView;
    expect(data(image(doc))).toEqual(original.data(image(original.doc)));
    const left = track(
      doc.nodes.findIndex((n) => n.name === 'chair_pedal_left'),
      'rotation',
    );
    const right = track(
      doc.nodes.findIndex((n) => n.name === 'chair_pedal_right'),
      'rotation',
    );
    expect(left).not.toEqual(right);
    expect(doc.nodes.some((n) => n.name.startsWith('reformer_'))).toBe(false);
  });

  it('uses the same travelling support for the box and carriage', async () => {
    const ex = exercise('original-reformer-seated-row');
    const { doc, track } = unpack(await exportStudioMotionGlb(ex, instructor, { apparatus }));
    const cx = track(
      doc.nodes.findIndex((n) => n.name === 'reformer_carriage'),
      'translation',
    );
    expect(
      track(
        doc.nodes.findIndex((n) => n.name === 'reformer_short_box'),
        'translation',
      ),
    ).toEqual(cx);
    expect(cx[0]).toBeCloseTo(sampleStudio3DMotionRig(ex, 0).carriageX ?? 0.12, 6);
    expect(cx[360]).toBeCloseTo(sampleStudio3DMotionRig(ex, 1).carriageX ?? 0.12, 6);
  });

  it('never fetches or embeds class fields, links or camera inputs', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    try {
      const text = 'PRIVATE_NOTE_928416';
      const ex = {
        ...push,
        nameKo: text,
        notes: text,
        cues: [text],
        url: 'https://example.invalid/' + text,
      };
      const { json } = unpack(await exportStudioMotionGlb(ex, instructor, { apparatus }));
      expect(json).not.toContain(text);
      expect(json).not.toContain(push.id);
      expect(json).not.toContain('"uri":');
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('rejects unusable samplers and unsupported or incomplete models', async () => {
    for (const fps of [0, NaN, Infinity, 1.5, 61])
      await expect(exportStudioMotionGlb(push, instructor, { fps })).rejects.toThrow(RangeError);
    await expect(
      exportStudioMotionGlb(push, { ...instructor, hasGuideBindPose: false }),
    ).rejects.toThrow('강사 모델');
    await expect(
      exportStudioMotionGlb(push, { ...instructor, guideSourceGlb: undefined }),
    ).rejects.toThrow('강사 모델');
    await expect(
      exportStudioMotionGlb(push, {
        ...instructor,
        guideSourceGlb: new ArrayBuffer(source.byteLength),
      }),
    ).rejects.toThrow('스킨');
  });
});
