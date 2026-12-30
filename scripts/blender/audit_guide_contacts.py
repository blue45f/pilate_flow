"""Inspect separated limb surfaces on the actual skinned frames with ThreadFit.

Run with Blender 5.3's Python after export-guide-frames.mjs. The optional MIT
dependency is read from a local checkout, never shipped in the viewer. Reports
are intersection candidates, not penetration depths or medical judgments.
"""
import argparse
from collections import Counter
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path
import re
import sys

import numpy as np


STAGES = ("start", "middle", "end")
PALETTE = {
    "Head": "#795449", "Core": "#c48174", "Thigh": "#355844",
    "Forearm": "#e99685", "Hand": "#f8d3bb", "UpperArm": "#9d4538",
    "Shin": "#607b60", "Foot": "#949694",
}


def partitions(names, groups, faces):
    regions = {
        "Head": ("Head", "Ponytail"),
        "Core": ("Pelvis", "SpineLower", "SpineUpper", "Chest"),
        "Thigh": ("Thigh_L", "Thigh_R"),
        "Shin": ("Shin_L", "Shin_R"),
        "Foot": ("Foot_L", "Foot_R"),
    }
    for side in ("L", "R"):
        for segment in ("UpperArm", "Forearm", "Hand"):
            part = segment + "_" + side
            regions[part] = (part,)
    # Do not count seams between adjacent skinning groups as collisions.
    for part, bones in regions.items():
        vertices = np.flatnonzero(np.isin(groups, [names.index(b) for b in bones]))
        keep = faces[np.all(np.isin(faces, vertices), axis=1)]
        if not len(keep):
            raise ValueError("empty surface: " + part)
        ids, mapping = np.unique(keep.ravel(), return_inverse=True)
        yield part, ids, mapping.reshape(-1, 3).astype("<u4")


def collision_pairs(names):
    pairs = []
    for ix, name in enumerate(names):
        if not name.startswith(("UpperArm", "Hand", "Forearm")):
            continue
        for target in ("Head", "Core", "Thigh", "Shin", "Foot"):
            if name.startswith("UpperArm") and target == "Core":
                continue
            pairs.append([ix, names.index(target)])
    # Palm-to-palm contact is part of a number of intentional grips.
    for left in ("Hand_L", "Forearm_L"):
        for right in ("Hand_R", "Forearm_R"):
            pairs.append([names.index(left), names.index(right)])
    return pairs


def inspect(args):
    spec = spec_from_file_location("threadfit_audit", args.contact.resolve())
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    meta = json.loads((args.frames / "guide.json").read_text())
    names = meta["jointNames"]
    groups = np.fromfile(args.frames / "groups.bin", dtype="u1")
    faces = np.fromfile(args.frames / "indices.bin", dtype="<u4").reshape(-1, 3)
    if len(groups) != meta["vertexCount"] or len(faces) != meta["triangleCount"] or faces.max() >= len(groups):
        raise ValueError("Inconsistent export. Run export-guide-frames.mjs again.")
    surfaces = list(partitions(names, groups, faces))
    pairs = collision_pairs([part for part, _, _ in surfaces])
    samples = {}
    counts = Counter()
    hits = {}
    floors = {}
    all_ids = sorted(set(key.rsplit(".", 1)[0] for key in meta["frames"]))
    for exercise in all_ids:
        if args.id and not re.search(args.id, exercise):
            continue
        keys = tuple(meta["frames"][exercise + "." + phase] for phase in STAGES)
        if keys not in samples:
            # The renderer stores Z-up geometry. ThreadFit expects Y up.
            points = np.stack([np.fromfile(args.frames / (key + ".bin"), dtype="<f4")
                               .reshape(2, len(groups), 3)[0] for key in keys])
            y_up = points[:, :, [0, 2, 1]].copy()
            y_up[:, :, 2] *= -1
            meshes = [dict(name=part, color=PALETTE[part.split("_")[0]], tri=tri, xyz=y_up[:, ids])
                      for part, ids, tri in surfaces]
            audit = module.Audit("Pilates Flow", STAGES)
            audit.record(exercise, exercise, meshes, pairs)
            contacts = {key: found for key, found in audit.history[exercise].items() if any(found)}
            zmin = {name: (points[:, groups == i, 2].min(axis=1) * 1000).round().astype(int).tolist()
                    for i, name in enumerate(names) if np.any(groups == i)}
            samples[keys] = contacts, zmin
            del audit
        contacts, zmin = samples[keys]
        floors[exercise] = zmin
        if contacts:
            hits[exercise] = contacts
            counts.update(contacts.keys())
    if not floors:
        raise ValueError("No matching poses.")
    summary = dict(modelSha256=meta["modelSha256"], posesSha256=meta["posesSha256"],
                   stages=STAGES, exercises=len(floors), uniqueTriplets=len(samples),
                   checksPerFrame=len(pairs), flaggedExercises=len(hits), occurrences=counts)
    args.output.write_text(json.dumps(dict(summary=summary, candidates=hits, minWorldZmm=floors),
                                      ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("contact", type=Path, help="ThreadFit/inspection/contact.py in a local checkout")
    parser.add_argument("frames", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--id", help="Optional ID filter (regular expression)")
    inspect(parser.parse_args(sys.argv[sys.argv.index("--") + 1:]))
