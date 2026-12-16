"""새로 생성한 폴백 GLB의 캐딜락 고정 힌지 회귀 검사."""

import json
import struct
import tempfile
import unittest
from pathlib import Path

from blender_mcp_atelier_apparatus import export_pure_python_atelier_glb


class CadillacFallbackHingeTest(unittest.TestCase):
    def test_fixed_hardware_connects_both_hinges_without_moving_pivot(self):
        with tempfile.TemporaryDirectory() as output_dir:
            target = Path(output_dir) / "atelier.glb"
            export_pure_python_atelier_glb(target)
            data = target.read_bytes()

        json_length = struct.unpack_from("<I", data, 12)[0]
        doc = json.loads(data[20:20 + json_length])
        bin_start = 28 + json_length
        nodes = {node["name"]: node for node in doc["nodes"]}
        bar = nodes["cadillac_ptb"]["extras"]
        self.assertEqual(bar["pivot"], [-0.62, 0.0, 1.94])
        self.assertEqual(bar["axis"], "+Y")
        self.assertEqual(bar["localOrigin"], "pivot")

        frame = doc["meshes"][nodes["cadillac_frame"]["mesh"]]
        hardware = next(p for p in frame["primitives"] if p["material"] == 2)
        positions = doc["accessors"][hardware["attributes"]["POSITION"]]
        start = bin_start + doc["bufferViews"][positions["bufferView"]]["byteOffset"]
        vertices = list(struct.iter_unpack("<fff", data[start:start + positions["count"] * 12]))
        for side in (-1, 1):
            with self.subTest(side=side):
                # glTF Y-up: (x, height, -depth).
                heights = [
                    height
                    for x, height, depth in vertices
                    if abs(x + 0.62) <= 0.021 and abs(depth + side * 0.32) <= 0.021
                ]
                self.assertTrue(any(abs(h - 1.94) <= 0.001 for h in heights), "missing hinge seat")
                self.assertTrue(any(abs(h - 1.98) <= 0.001 for h in heights), "missing rail contact")


if __name__ == "__main__":
    unittest.main()
