"""Extract the closed exterior and project Google GNM Body v4 weights to the studio rig.

GNM © 2026 Google LLC, Apache-2.0. This intermediate stays outside the web bundle.
Run under Python 3.12 with the GNM checkout on PYTHONPATH, then run build_atelier_guide.py.
"""
from pathlib import Path
import argparse

import numpy as np
from gnm.shape import gnm_numpy


def prepare(path: Path) -> None:
    body = gnm_numpy.GNM.from_remote(
        version=gnm_numpy.GNMMajorVersion.V4,
        variant=gnm_numpy.GNMVariant.BODY,
    )
    identity = np.zeros(body.identity_dim, dtype=np.float32)
    for name, weight in [('body_000', -1.18), ('body_001', 0.54), ('body_004', 0.35)]:
        identity[body.identity_names.index(name)] = weight
    points = body(identity=identity)
    joint_xyz = body.template_joint_positions + np.einsum('k,kij->ij', identity, body.joint_identity_basis)
    joint = dict(zip(body.joint_names, joint_xyz, strict=True))

    def group(name: str) -> np.ndarray:
        return body.vertex_groups[body.vertex_group_names.index(name)].astype(bool)

    keep = group('skin') | group('eye_exteriors')
    quads = body.quads[keep[body.quads].all(axis=1)]
    remap = np.cumsum(keep) - 1
    weights = dict(zip(body.joint_names, body.skinning_weights, strict=True))
    bind = {
        'pelvis': (joint['left_leg'] + joint['right_leg']) / 2,
        'spine_lower': joint['spine_1'],
        'spine_upper': joint['spine_2'],
        'chest_base': joint['spine_3'] + [0, .045, 0],
        'neck_base': joint['neck'] + [0, 0, .018],
        'neck_top': joint['head'] - [0, .021, 0],
        'head_top': joint['head'] + [0, .15, 0],
        'ponytail_root': np.array([0, 1.65, -.042]),
        'ponytail_tip': np.array([0, 1.61, -.13]),
    }
    scores = {
        'Pelvis': weights['hips'], 'SpineLower': weights['spine_1'],
        'SpineUpper': weights['spine_2'], 'Chest': weights['spine_3'],
        'Neck': weights['neck'],
        'Head': weights['head'] + weights['left_eye'] + weights['right_eye'],
    }
    for side, label in [('left', 'L'), ('right', 'R')]:
        for source, dest in [
            ('leg', 'hip'), ('knee', 'knee'), ('foot', 'ankle'), ('toe_base', 'foot_tip'),
            ('shoulder', 'clav'), ('arm', 'shoulder'), ('elbow', 'elbow'),
            ('hand', 'wrist'), ('hand_middle_4', 'hand_tip')
        ]:
            bind[f'{dest}_{label}'] = joint[f'{side}_{source}']
        for source, dest in [('leg', 'Thigh'), ('knee', 'Shin'), ('shoulder', 'Shoulder'),
                             ('arm', 'UpperArm'), ('elbow', 'Forearm')]:
            scores[f'{dest}_{label}'] = weights[f'{side}_{source}']
        scores['Hand_' + label] = sum(w for n, w in weights.items() if n.startswith(side + '_hand'))
        scores['Foot_' + label] = weights[side + '_foot'] + weights[side + '_toe_base']

    def studio(coords):
        # Head and hip centres align to the runtime's Z-up, -Y-facing metre rig.
        x, y, z = np.asarray(coords).T
        offset = np.interp(y, [0, .83, 1.30, 1.56, 1.74], [-.044, .019, .008, .036, .036])
        width = np.interp(y, [0, .9, 1.1, 1.36, 1.49], [.94, .94, .94, .92, .98])
        return np.stack([x * width, -(z - offset) * .94, y * .965], axis=-1)

    dense = np.stack(list(scores.values()), axis=1)[keep]
    best = np.argsort(-dense, axis=1)[:, :4]
    values = np.take_along_axis(dense, best, axis=1)
    values[values < .001] = 0
    sums = values.sum(axis=1, keepdims=True)
    if np.any(sums < .5):
        raise ValueError('Unweighted exterior')
    np.savez_compressed(
        path, positions=studio(points[keep]), faces=remap[quads], names=np.array(list(scores)),
        bone=best, weights=values / sums, landmarks=np.array(list(bind)),
        centers=studio(list(bind.values())), eyes=group('eye_exteriors')[keep],
        lips=(group('lower_lip') | group('upper_lip'))[keep],
        ear=group('ears')[keep],
    )


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('data', type=Path)
    prepare(parser.parse_args().data)
