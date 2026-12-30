import type { Universal3DPoseRig, Vec3 } from '../../data/universal3dExerciseRigs';
import type { PilatesExercise } from '../../types/pilates';
import {
  APPARATUS_DYNAMIC_NODE_NAMES,
  DEFAULT_APPARATUS_PIVOTS,
  buildDynamicApparatusQuads,
  type ApparatusDynamicAsset,
  type DynamicApparatusRenderOptions,
} from '../../utils/apparatusDynamicGlbLoader';
import { reformerHeadrest } from '../../utils/reformerHeadrest';
import type { StudioQuadFace } from '../../utils/studio3dWebgl2Renderer';
import type { MotionFile } from './glb';

// The packed studio GLB uses a 1 × 8 finish lookup. Keep the full metallic /
// roughness table (90 bytes) inline so offline downloads never re-fetch a GLB.
// The fixture test checks these bytes against AtelierFinish_parts.
const finishes =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAAICAIAAAC3eAIWAAAAIUlEQVR42mP4H8/A8H8KEDt8Zfjv/YLh/0kg2wyIJ4IxAOGrDXUDYZPeAAAAAElFTkSuQmCC';
const roles = ['wood', 'leather', 'chrome', 'brass', 'fabric', 'gloss'];
const linear = (byte: number) => {
  const x = byte / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};

// The dynamic GLB loader already resolves headrest lift, adjustable footbar
// geometry and calibrated colours. Share those indexed triangle vertices,
// rather than exporting a new copy of the apparatus on each frame.
function partMesh(
  file: MotionFile,
  name: string,
  faces: StudioQuadFace[],
  origin: Vec3,
  material: number,
) {
  const map = new Map<string, number>();
  const uv: number[] = [];
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  for (const face of faces) {
    for (let k = 0; k < 3; k++) {
      const p = face.verts[k];
      const n = face.vNormals?.[k];
      const c = face.vColors?.[k] ?? face.baseRgb;
      const key = [p, n, c, face.materialRole].join('/');
      let index = map.get(key);
      if (index === undefined) {
        index = map.size;
        map.set(key, index);
        if (!n || !(Math.hypot(...n) > 0)) throw new Error('기구 표면의 방향을 확인할 수 없어요.');
        const length = Math.hypot(...n);
        positions.push(p[0] - origin[0], p[2] - origin[2], origin[1] - p[1]);
        normals.push(n[0] / length, n[2] / length, -n[1] / length);
        const role = roles.indexOf(face.materialRole ?? 'wood');
        uv.push(0.5, (Math.max(0, role) + 0.5) / 8);
        colors.push(linear(c[0]), linear(c[1]), linear(c[2]));
      }
      indices.push(index);
    }
  }
  const attributes = {
    POSITION: file.accessor(new Float32Array(positions), 'VEC3', 34962, true),
    NORMAL: file.accessor(new Float32Array(normals), 'VEC3', 34962),
    TEXCOORD_0: file.accessor(new Float32Array(uv), 'VEC2', 34962),
    COLOR_0: file.accessor(new Float32Array(colors), 'VEC3', 34962),
  };
  const indexData = map.size < 65535 ? new Uint16Array(indices) : new Uint32Array(indices);
  const primitive = { material, attributes, indices: file.accessor(indexData, 'SCALAR', 34963) };
  const mesh = file.doc.meshes.push({ name, primitives: [primitive] }) - 1;
  return file.node({ name, mesh, translation: [origin[0], origin[2], -origin[1]] });
}

function pedal(r: Universal3DPoseRig, side?: 'left' | 'right') {
  const base = r.pedalDeg ?? 22;
  const l = r.lPedalDeg ?? base,
    right = r.rPedalDeg ?? base;
  if (!side || Math.abs(l - right) <= 0.5) return base;
  return side === 'left' ? l : right;
}

export function addApparatus(
  file: MotionFile,
  asset: ApparatusDynamicAsset,
  exercise: PilatesExercise,
  rigs: Universal3DPoseRig[],
) {
  const r = rigs[0],
    apparatus = exercise.apparatus;
  const short = r.withShortbox || exercise.box === 'short-box';
  const long = r.withLongbox || exercise.box === 'long-box';
  const mounted =
    apparatus === 'reformer' && (r.withShortbox || r.withLongbox || r.pelvis[2] >= 0.62);
  const split =
    apparatus === 'chair'
      ? rigs.find((frame) => pedal(frame, 'left') !== pedal(frame, 'right'))
      : undefined;
  const options: DynamicApparatusRenderOptions = {
    apparatus,
    carriageX: 0,
    studioFootbar: true,
    footbar: apparatus === 'reformer' && r.withJumpboard ? 'none' : exercise.footbar,
    raiseHeadrest: !r.flatHeadrest && reformerHeadrest(exercise) === 'up',
    box: !mounted ? 'none' : long ? 'long-box' : short ? 'short-box' : 'none',
    pedalDeg: 0,
    lPedalDeg: split && pedal(split, 'left'),
    rPedalDeg: split && pedal(split, 'right'),
    ptbDeg: 0,
    showPtb: r.pushthroughDeg !== undefined,
    useSpineCorrector: Boolean(r.isSpineCorrector),
  };
  const index = file.texturePng(
    'AtelierFinish_parts',
    Uint8Array.from(atob(finishes), (c) => c.charCodeAt(0)),
  );
  const material =
    file.doc.materials.push({
      name: 'StudioApparatus',
      pbrMetallicRoughness: { metallicRoughnessTexture: { index } },
      extensions: { KHR_materials_specular: { specularFactor: 0.88 } },
    }) - 1;
  const parts: string[] = [];
  for (const name of APPARATUS_DYNAMIC_NODE_NAMES) {
    if (!name.startsWith(apparatus + '_')) continue;
    const node = asset.nodes.get(name);
    if (!node) continue;
    const isolated = { ...asset, nodes: new Map([[name, node]]) };
    const faces = buildDynamicApparatusQuads(isolated, options);
    if (!faces.length) continue;
    parts.push(name);
    if (name === 'chair_pedal' || name === 'cadillac_ptb') {
      const meta = node.pivotMeta ?? asset.pivots.get(name) ?? DEFAULT_APPARATUS_PIVOTS[name];
      // A studio +Y hinge points along glTF -Z. Bake the pivot in metres;
      // only the relative angle is animated. Split mode omits the lock pin.
      const sign = meta.axis === '-Y' ? 1 : -1;
      const sides = split && name === 'chair_pedal' ? (['left', 'right'] as const) : [undefined];
      for (const side of sides) {
        const geometry = side
          ? faces.filter(({ verts, materialRole }) => {
              // The viewer culls the 48 mm brass lock pin by its triangle centres.
              // Remove its two unattached end caps as well, but retain pedal hubs.
              if (
                materialRole === 'brass' &&
                verts.every((p) => Math.abs(Math.abs(p[1]) - 0.024) < 1e-6)
              )
                return false;
              return (
                verts[0][1] + verts[1][1] + verts[2][1] < meta.pivot[1] * 3 === (side === 'left')
              );
            })
          : faces;
        const id = partMesh(file, side ? name + '_' + side : name, geometry, meta.pivot, material);
        if (name === 'cadillac_ptb' && r.pushthroughPivot) {
          const [x, z] = r.pushthroughPivot;
          file.doc.nodes[id].translation = [x, z, 0];
        }
        const initial = split && side ? pedal(split, side) : 0;
        const keys = new Float32Array(rigs.length * 4);
        rigs.forEach((frame, i) => {
          const degrees = name === 'chair_pedal' ? pedal(frame, side) : (frame.pushthroughDeg ?? 0);
          const half = (sign * (degrees - initial) * Math.PI) / 360;
          keys[4 * i + 2] = Math.sin(half);
          keys[4 * i + 3] = Math.cos(half);
        });
        file.channel(id, 'rotation', keys);
      }
    } else {
      const id = partMesh(file, name, faces, [0, 0, 0], material);
      if (
        name === 'reformer_carriage' ||
        name === 'reformer_short_box' ||
        name === 'reformer_long_box'
      ) {
        const keys = new Float32Array(rigs.length * 3);
        rigs.forEach((frame, i) => {
          keys[3 * i] = frame.carriageX ?? 0.12;
        });
        file.channel(id, 'translation', keys);
      }
    }
  }
  if (!parts.length) throw new Error('기구 모델을 불러온 다음 다시 저장해 주세요.');
  file.doc.asset.extras.apparatusParts = parts;
  file.doc.asset.extras.apparatusLicense =
    'Pilates Flow Studio 3D Apparatus. MIT AND CC-BY-4.0. Converted to animated rigid parts.';
}
