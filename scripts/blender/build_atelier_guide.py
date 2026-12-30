"""Clothed GNM-based studio guide for the local 21-bone WebGL and WebGPU player.

Blender 5.3: --background --factory-startup --python-exit-code 42 --python
scripts/blender/build_atelier_guide.py -- <input.npz> <output.glb> [qa-directory]
"""
from pathlib import Path
import argparse
import math
import sys
import json

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_skinned_instructor_glb as rig

from atelier_portrait import STYLES, Portrait, palette_for, profile
from pack_guide_attributes import compact_attributes


def neckline(x, y):
    return 1.35 + min(x*x*5.2, .069) + .59 * min(y, .048)


def crossover(x, y):
    # The long binding is on the outer panel. It runs all the way to the side seam.
    return 1.193 - 1.36*x + 5.1*x*x + 1.7*max(0, y+.045)


def inset(x, y):
    return 1.193 + 1.36*x + 5.1*x*x + 1.7*max(0, y+.045)


def cut_panels(bm):
    # Bisect in a temporarily flattened system so each shaped edge stays welded to the body.
    def band(boundary, heights, include):
        for v in bm.verts:
            v.co.z -= boundary(*v.co[:2])
        for height in heights:
            verts = {v for v in bm.verts if include(v.co)}
            geom = list(verts)
            geom.extend(e for e in bm.edges if all(v in verts for v in e.verts))
            geom.extend(f for f in bm.faces if all(v in verts for v in f.verts))
            bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, height),
                                   plane_no=(0, 0, 1), dist=1e-6)
        for v in bm.verts:
            v.co.z += boundary(*v.co[:2])

    band(lambda x, y: 0, [.103, .110, .948, 1.009, 1.015], lambda p: abs(p.x) < .265)
    band(lambda x, y: abs(x) - .498 + .995, [.036, .047, .061], lambda p: abs(p.x) > .3)
    band(neckline, [0, .006], lambda p: abs(p.x) < .27)
    band(crossover, [-.013, 0], lambda p: -.134 < p.x < .17 and p.y < .018)
    band(inset, [-.011, 0], lambda p: -.085 < p.x < .155 and p.y < .018)
    band(lambda x, y: 1.044+.247*x, [0, .009], lambda p: abs(p.x) < .22 and p.y < .018)
    bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if v.co.z < 1.425], dist=.000014)
    bmesh.ops.triangulate(bm, faces=list(bm.faces))


def sculpt_and_reduce(data):
    points = profile(data['positions'])
    mesh = bpy.data.meshes.new('Guide_Skin')
    mesh.from_pydata(points.tolist(), [], data['faces'].tolist())
    mesh.update()
    obj = bpy.data.objects.new('Guide', mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new(name='Mobile', type='DECIMATE')
    mod.ratio = .242
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    sockets = [v for v in bm.verts if 1.528 < v.co.z < 1.56 and v.co.y < -.058 and .010 < abs(v.co.x) < .057]
    for _ in range(19):
        bmesh.ops.smooth_vert(bm, verts=sockets, factor=.67, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    lower_face = [v for v in bm.verts if 1.43 < v.co.z < 1.526 and v.co.y < -.04 and abs(v.co.x) < .073]
    for _ in range(4):
        bmesh.ops.smooth_vert(bm, verts=lower_face, factor=.58, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    cut_panels(bm)
    return obj, bm, points


def surface(f, style):
    x, y, z = f.calc_center_median()
    ax = abs(x)
    if z < .103:
        return 'grip'
    if z < .110:
        return 'edge'
    if ax > .30:
        distance = (z - .995) - (ax - .498)
        if distance < .036:
            return 'skin'
        return 'edge' if .047 < distance < .061 else 'top'
    if z < .948:
        return 'trouser'
    if z < 1.009:
        return 'band'
    if z < 1.015:
        return 'edge'
    d = z - neckline(x, y)
    if d > .006 or z > 1.454:
        return 'skin'
    if d > 0:
        return 'edge'
    if style == 'mint':
        return 'top'
    if y > -.025 or ax > .145:
        return 'top'
    outer, inside = z - crossover(x, y), z - inset(x, y)
    if -.013 < outer < 0 or (outer >= 0 and -.011 < inside < 0):
        return 'edge'
    if outer > 0 and inside > 0:
        return 'inner'
    if 0 < z - 1.044 - .247*x < .009:
        return 'edge'
    return 'top'


def author(data, material, style):
    palette = palette_for(style)
    obj, bm, points = sculpt_and_reduce(data)
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    tree = KDTree(len(points))
    for i, point in enumerate(points):
        tree.insert(point, i)
    tree.balance()
    # The portrait builder can reuse vacant BMesh slots after decimation.
    # Store the source surface on the vertex, never infer it from the final index.
    body = bm.verts.layers.int.new('atelier_body')
    body_count = len(bm.verts)
    for vertex in bm.verts:
        vertex[body] = 1
    bands = bm.faces.layers.int.new('mat_band')
    colors = bm.loops.layers.float_color.new('Col')
    linear = {name: rig.srgb_tuple(tuple(c / 255 for c in bytes.fromhex(rgb)))
              for name, (_, rgb) in palette.items()}

    def paint(face, style, tone=None):
        face[bands] = palette[style][0]
        for loop in face.loops:
            c = linear[style]
            if style == 'hair':
                x, y, z = loop.vert.co
                theta = math.atan2(x, -y - .006)
                base = .48 + .21 * math.cos(18 * theta + (z - 1.55) * 12)
                wave = max(0, min(1, tone.get(loop.vert, base))) if tone else base
                c = tuple(u + wave * (v - u) for u, v in zip(linear['shadow'], linear['hairline']))
            if style == 'skin':
                x, y, z = loop.vert.co
                weight = .73 * math.exp(-(((abs(x) - .04) / .021)**2 + ((z-1.524)/.017)**2 + ((y+.080)/.036)**2))
                c = tuple(x + weight * (y - x) for x, y in zip(c, linear['cheek']))
            if style in ('top', 'panel'):
                x, y, z = loop.vert.co
                tension = math.exp(-((z-1.06)/.08)**2 - ((x-.06)/.142)**2)
                c = tuple(a * (.97 + .098*tension*math.sin((z-.18*x)*136)) for a in c)
            loop[colors] = (*c, 1)

    for face in bm.faces:
        paint(face, surface(face, style))
    Portrait(bm, paint, style).build()
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(obj.data)
    bm.free()
    obj.name = 'Atelier_Guide'
    obj.data.materials.append(material)
    for poly in obj.data.polygons:
        poly.use_smooth = True

    attribute = obj.data.attributes['atelier_body']
    is_body = np.zeros(len(obj.data.vertices), dtype=np.int32)
    attribute.data.foreach_get('value', is_body)
    obj.data.attributes.remove(attribute)
    if int(is_body.sum()) != body_count:
        raise ValueError('Lost a body vertex when building the portrait')
    groups = {name: obj.vertex_groups.new(name=name) for name in rig.BONE_NAMES}
    score, names, bone = data['weights'], data['names'], data['bone']
    for v in obj.data.vertices:
        if not is_body[v.index]:
            if v.co.z < 1.25:
                raise ValueError(f'Unexpected portrait vertex at {tuple(v.co)}')
            groups['Head'].add([v.index], 1, 'REPLACE')
            continue
        # Interpolate the four strongest collapsed GNM weights after decimation.
        weights = {}
        for _, index, distance in tree.find_n(v.co, 4):
            for idx, value in zip(bone[index], score[index], strict=True):
                if value <= 0:
                    continue
                name = str(names[idx])
                weights[name] = weights.get(name, 0.0) + value / max(1e-10, distance ** 2)
        ranked = sorted(weights.items(), key=lambda x: -x[1])[:4]
        total = sum(value for _, value in ranked)
        for name, value in ranked:
            if value / total >= .00001:
                groups[name].add([v.index], float(value / total), 'REPLACE')
    return obj


def preview(scene, folder):
    folder.mkdir(parents=True, exist_ok=True)
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons["cycles"].preferences
    if sys.platform == 'darwin':
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        if any(device.type == 'METAL' for device in prefs.devices):
            for device in prefs.devices:
                device.use = device.type == 'METAL'
            scene.cycles.device = 'GPU'
    scene.cycles.samples = 8
    scene.cycles.use_denoising = True
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = (1, .965, .9, 1)
    bg.inputs['Strength'].default_value = .67
    target = Vector((0, 0, .83))
    for i, (pos, watts, size) in enumerate([((-2, -2, 3), 130, 2), ((1, -2, 2), 65, 1.8), ((1, 2, 3), 170, 1.5)]):
        lamp = bpy.data.lights.new('Softbox', type='AREA')
        lamp.energy, lamp.size = watts, size
        light = bpy.data.objects.new('Softbox', lamp)
        scene.collection.objects.link(light)
        light.location = pos
        light.rotation_euler = (target - light.location).to_track_quat('-Z', 'Y').to_euler()
    cam = bpy.data.objects.new('QA', bpy.data.cameras.new('QA'))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 1.85
    cam.location = (0, -3.0, .875)
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.resolution_x, scene.render.resolution_y = 900, 1150
    scene.render.filepath = '//renders/guide.png'
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / 'guide.blend'))
    for angle, close in [(1, True), (45, True), (0, False), (175, True), (30, False), (60, False), (150, False)]:
        aim = Vector((0, 0, 1.547)) if close else target
        cam.data.ortho_scale = .42 if close else 1.81
        scene.render.resolution_x, scene.render.resolution_y = (540, 540) if close else (570, 740)
        a = math.radians(angle)
        cam.location = aim + Vector((3 * math.sin(a), -3 * math.cos(a), .14))
        cam.rotation_euler = (aim - cam.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(folder / f'guide-{angle}.png')
        bpy.ops.render.render(write_still=True)


def build(src, output, check=None, style='rose'):
    rig.clear_scene()
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1
    mat = rig.make_instructor_material(rig.build_neutral_micro_atlas(), rig.build_instructor_roughness_atlas(hair_roughness=.64))
    with np.load(src, allow_pickle=False) as data:
        lm = {str(n): Vector(v) for n, v in zip(data['landmarks'], data['centers'], strict=True)}
        obj = author(data, mat, style)
    arm = rig.create_instructor_armature(lm)
    # The skin and armature are siblings. The bind matrices already include rest transforms.
    obj.modifiers.new('Studio', 'ARMATURE').object = arm
    rig.ground_character_and_armature(obj, arm, lm)
    rig.pack_band_atlas_uvs(obj)
    health = rig.verify_skinned_hygiene(obj, arm)
    # The player uses vertex normals and material bands. No tangent-dependent normal map.
    rig.export_skinned_glb(arm, obj, str(output), add_normal_map=False)
    size = compact_attributes(output)
    info = rig.inspect_exported_glb_json(str(output))
    if size > 1200 * 1024 or info['jointCount'] != 21 or not info['hasIBM']:
        raise ValueError(f'Invalid export: {size} bytes, {info}')
    print('GUIDE_REPORT', json.dumps(dict(size=size, mesh=health, glb=info)), flush=True)
    if check:
        check.mkdir(parents=True, exist_ok=True)
        preview(scene, check)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('src', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('check', type=Path, nargs='?')
    parser.add_argument('--style', choices=STYLES, default='rose')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    build(args.src.resolve(), args.output.resolve(), args.check.resolve() if args.check else None, args.style)
