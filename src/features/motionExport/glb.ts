import gnmLicense from '../../../public/models/pilates-studio/GNM-LICENSE.txt?raw';
import { STUDIO_INSTRUCTORS } from '../../data/blenderStudioGlbManifest';
import type { FingerMorph } from '../../utils/studioGuideHands';
import type { SkinnedHumanoidAsset } from '../../utils/skinnedHumanoidRetargeter';

type Path = 'translation' | 'rotation' | 'scale' | 'weights';
type Shape = 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4' | 'MAT4';
type Data = Float32Array | Uint32Array | Uint16Array;

export interface MotionNode {
  name: string;
  children?: number[];
  mesh?: number;
  skin?: number;
  translation?: number[];
  rotation?: number[];
  scale?: number[];
  weights?: number[];
  extras?: Record<string, unknown>;
}

interface Accessor {
  bufferView?: number;
  componentType: number;
  count: number;
  type: Shape;
  min?: number[];
  max?: number[];
  sparse?: {
    count: number;
    indices: { bufferView: number; componentType: number };
    values: { bufferView: number };
  };
}

interface Primitive {
  attributes: Record<string, number>;
  indices: number;
  material: number;
  targets?: { POSITION: number; NORMAL: number }[];
}

interface Clip {
  name: string;
  samplers: { input: number; output: number; interpolation: 'LINEAR' }[];
  channels: { sampler: number; target: { node: number; path: Path } }[];
}

// Only the fields touched here. The original PBR atlases, samplers and material
// extensions stay embedded, with exactly the original binary offsets.
export interface MotionDocument {
  asset: { version: string; generator: string; copyright: string; extras: Record<string, unknown> };
  scene: number;
  scenes: { name: string; nodes: number[] }[];
  nodes: MotionNode[];
  skins: { joints: number[]; skeleton?: number; inverseBindMatrices: number; name: string }[];
  meshes: {
    name: string;
    primitives: Primitive[];
    weights?: number[];
    extras?: { targetNames: string[] };
  }[];
  materials: Record<string, unknown>[];
  images: { bufferView: number; mimeType: string; name?: string }[];
  textures: { source: number; sampler?: number }[];
  samplers: { magFilter: number; minFilter: number }[];
  buffers: { byteLength: number }[];
  bufferViews: { buffer: number; byteOffset: number; byteLength: number; target?: number }[];
  accessors: Accessor[];
  animations: Clip[];
}

const align4 = (n: number) => Math.ceil(n / 4) * 4;
const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const jsonTag = 0x4e4f534a;
const binTag = 0x004e4942;
const magic = 0x46546c67;

function bounds(data: Data, size: number, includeZero: boolean) {
  const min = Array<number>(size).fill(includeZero ? 0 : Infinity);
  const max = Array<number>(size).fill(includeZero ? 0 : -Infinity);
  for (let i = 0; i < data.length; i++) {
    const k = i % size;
    min[k] = Math.min(min[k], data[i]);
    max[k] = Math.max(max[k], data[i]);
  }
  return { min, max };
}

function readGuide(asset: SkinnedHumanoidAsset) {
  const source = asset.guideSourceGlb;
  if (
    !asset.hasGuideBindPose ||
    !source ||
    asset.jointCount !== 21 ||
    !Object.values(STUDIO_INSTRUCTORS).some(
      (m) =>
        m.fileBytes === source.byteLength &&
        m.vertices === asset.vertexCount &&
        m.triangles === asset.triangleCount,
    )
  ) {
    throw new Error('강사 모델을 불러온 다음 다시 저장해 주세요.');
  }
  const view = new DataView(source);
  const read = (at: number) => view.getUint32(at, true);
  const binHeader = 20 + read(12);
  const invalid = '강사 모델의 스킨이나 내장 자료를 확인할 수 없어요.';
  if (
    read(0) !== magic ||
    read(4) !== 2 ||
    read(8) !== source.byteLength ||
    read(16) !== jsonTag ||
    binHeader + 8 > source.byteLength ||
    read(binHeader + 4) !== binTag ||
    binHeader + 8 + read(binHeader) !== source.byteLength
  )
    throw new Error(invalid);
  const doc = JSON.parse(
    new TextDecoder().decode(new Uint8Array(source, 20, read(12))),
    (key, value: unknown) => {
      if (key === 'uri') throw new Error(invalid);
      return value;
    },
  ) as MotionDocument;
  const skin = doc.skins[0];
  if (
    doc.buffers.length !== 1 ||
    doc.buffers[0].byteLength !== read(binHeader) ||
    doc.meshes.length !== 1 ||
    doc.meshes[0].primitives.length !== 1 ||
    doc.skins.length !== 1 ||
    skin.joints.length !== asset.jointCount ||
    skin.joints.some((id, i) => doc.nodes[id]?.name !== asset.jointNames[i]) ||
    doc.accessors[skin.inverseBindMatrices]?.count !== asset.jointCount ||
    doc.accessors[doc.meshes[0].primitives[0].attributes.POSITION]?.count !== asset.vertexCount
  )
    throw new Error(invalid);
  return { doc, binary: new Uint8Array(source, binHeader + 8) };
}

/** Append only. Never mutate the instructor store's shared bytes or hand buffers. */
export class MotionFile {
  readonly doc: MotionDocument;
  readonly clip: Clip = { name: 'StudioMotion', samplers: [], channels: [] };
  readonly roots: number[] = [];
  private readonly chunks: Uint8Array[] = [];
  private length = 0;
  private readonly timeline: number;

  constructor(asset: SkinnedHumanoidAsset, times: Float32Array, fps: number) {
    const { doc, binary } = readGuide(asset);
    this.doc = doc;
    this.chunks.push(binary);
    this.length = binary.byteLength;
    doc.asset = {
      version: '2.0',
      generator: 'Pilates Flow Studio',
      copyright: 'GNM Body v4. Copyright 2026 Google LLC. Apache-2.0. Modified by Pilates Flow.',
      extras: {
        license: 'Apache-2.0',
        licenseText: gnmLicense,
        source: 'GNM Body v4 (google/GNM aa3c1150a8b0ab75304cd8784a840accb5a47f0c)',
        changes:
          'Pilates Flow: custom identity, exterior extraction, decimation, garment seams, hair, facial detail, material atlases, 21-joint skin, sampled motion and hand morphs. No endorsement is implied.',
        purpose: '수업 설명용 동작 시범입니다. 사람의 움직임이나 힘을 측정한 자료가 아닙니다.',
        units: 'metres',
        upAxis: 'Y',
        frameRate: fps,
        cycles: 1,
      },
    };
    doc.scene = 0;
    doc.scenes = [{ name: 'Pilates Flow Studio', nodes: this.roots }];
    doc.nodes = [];
    doc.animations = [this.clip];
    this.timeline = this.accessor(times, 'SCALAR', undefined, true);
  }

  node(node: MotionNode, root = true) {
    const index = this.doc.nodes.push(node) - 1;
    if (root) this.roots.push(index);
    return index;
  }

  private view(data: Data | Uint8Array, target?: number) {
    if (!data.length || (data instanceof Float32Array && !data.every(Number.isFinite))) {
      throw new Error('저장할 수 없는 좌표가 있어요.');
    }
    const index =
      this.doc.bufferViews.push({
        buffer: 0,
        byteOffset: this.length,
        byteLength: data.byteLength,
        target,
      }) - 1;
    this.chunks.push(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
    this.length += align4(data.byteLength);
    return index;
  }

  texturePng(name: string, data: Uint8Array) {
    const bufferView = this.view(data);
    const source = this.doc.images.push({ name, bufferView, mimeType: 'image/png' }) - 1;
    const sampler = this.doc.samplers.push({ magFilter: 9728, minFilter: 9728 }) - 1;
    return this.doc.textures.push({ source, sampler }) - 1;
  }

  accessor(data: Data, type: Shape, target?: number, withBounds = false) {
    const size = components[type];
    if (data.length % size) throw new Error('좌표의 개수가 맞지 않아요.');
    return (
      this.doc.accessors.push({
        type,
        componentType:
          data instanceof Float32Array ? 5126 : data instanceof Uint16Array ? 5123 : 5125,
        count: data.length / size,
        bufferView: this.view(data, target),
        ...(withBounds ? bounds(data, size, false) : {}),
      }) - 1
    );
  }

  gripTarget(morph: FingerMorph, count: number) {
    const { vertices, positions, normals } = morph;
    if (
      vertices.length === 0 ||
      vertices.length * 3 !== positions.length ||
      normals.length !== positions.length ||
      vertices.some((id, i) => id >= count || (i > 0 && id <= vertices[i - 1]))
    )
      throw new Error('손가락 움직임 정보를 확인할 수 없어요.');
    const indices = { bufferView: this.view(vertices), componentType: 5125 };
    const sparse = (data: Float32Array, position: boolean) =>
      this.doc.accessors.push({
        type: 'VEC3',
        count,
        componentType: 5126,
        sparse: { count: vertices.length, indices, values: { bufferView: this.view(data) } },
        ...(position ? bounds(data, 3, true) : {}),
      }) - 1;
    return { POSITION: sparse(positions, true), NORMAL: sparse(normals, false) };
  }

  channel(node: number, path: Path, data: Float32Array) {
    const type = path === 'weights' ? 'SCALAR' : path === 'rotation' ? 'VEC4' : 'VEC3';
    const width = path === 'weights' ? 2 : components[type];
    if (data.length !== width * this.doc.accessors[this.timeline].count)
      throw new Error('시간과 동작 표본 수가 맞지 않아요.');
    this.doc.nodes[node][path] = Array.from(data.subarray(0, width));
    const output = this.accessor(data, type);
    const sampler =
      this.clip.samplers.push({ input: this.timeline, output, interpolation: 'LINEAR' }) - 1;
    this.clip.channels.push({ sampler, target: { node, path } });
  }

  finish(): Uint8Array<ArrayBuffer> {
    this.doc.buffers = [{ byteLength: this.length }];
    const json = new TextEncoder().encode(JSON.stringify(this.doc));
    const binHeader = 20 + align4(json.byteLength);
    const out = new Uint8Array(binHeader + 8 + this.length);
    const view = new DataView(out.buffer);
    const write = (at: number, value: number) => view.setUint32(at, value, true);
    write(0, magic);
    write(4, 2);
    write(8, out.byteLength);
    write(12, binHeader - 20);
    write(16, jsonTag);
    out.set(json, 20);
    out.fill(32, 20 + json.byteLength, binHeader);
    write(binHeader, this.length);
    write(binHeader + 4, binTag);
    let offset = binHeader + 8;
    for (const bytes of this.chunks) {
      out.set(bytes, offset);
      offset += align4(bytes.byteLength);
    }
    return out;
  }
}
