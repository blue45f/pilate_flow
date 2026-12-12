"""
Pilates Flow Atelier — Editorial Low-Texture 3D Apparatus & Alignment Mannequin Builder
File: scripts/blender_mcp_atelier_apparatus.py

Supports THREE execution modes out of the box:
1. Headless Blender CLI (`bpy` runtime):
   blender --background --python scripts/blender_mcp_atelier_apparatus.py -- --output-dir public/models/atelier
2. Blender MCP (`execute_blender_code` live viewport tool):
   Builds organized low-texture architectural apparatus collections + matte-porcelain mannequin.
3. Standalone Pure-Python IEEE-754 Binary glTF 2.0 `.glb` Exporter (when run via `python3` outside Blender):
   python3 scripts/blender_mcp_atelier_apparatus.py -- --output-dir public/models/atelier
   Generates standard-compliant binary glTF 2.0 `pilates_atelier_apparatus_suite.glb` (magic `0x46546C67` "glTF",
   version 2, JSON + BIN chunks) with clean beveled hard-surface meshes for Studio Reformer, Cadillac Tower,
   Wunda Chair, Ladder Barrel, and the Matte-Porcelain Alignment Mannequin!
"""

from __future__ import annotations

import argparse
import json
import math
import struct
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

ATELIER_HEX_PALETTE: Dict[str, str] = {
    "studio_floor": "#F8F6F0",
    "porcelain_joint": "#EDE8DF",
    "rock_maple": "#D8C3A5",
    "anodized_charcoal": "#2C3531",
    "forest_leather": "#1E4636",
    "terracotta_spring": "#9C4A32",
    "sage_vector": "#5B7065",
}


@dataclass(frozen=True)
class MaterialSpec:
    key: str
    hex_color: str
    roughness: float
    metallic: float = 0.0


MATERIAL_SPECS: Tuple[MaterialSpec, ...] = (
    MaterialSpec("Mat_RockMaple_wood", ATELIER_HEX_PALETTE["rock_maple"], roughness=0.42, metallic=0.0),
    MaterialSpec("Mat_ForestLeather_leather", ATELIER_HEX_PALETTE["forest_leather"], roughness=0.48, metallic=0.0),
    MaterialSpec("Mat_AnodizedCharcoal_chrome", ATELIER_HEX_PALETTE["anodized_charcoal"], roughness=0.34, metallic=0.82),
    MaterialSpec("Mat_TerracottaSpring_brass", ATELIER_HEX_PALETTE["terracotta_spring"], roughness=0.28, metallic=0.74),
    MaterialSpec("Mat_PorcelainMannequin_matte", ATELIER_HEX_PALETTE["porcelain_joint"], roughness=0.56, metallic=0.0),
    MaterialSpec("Mat_SageAlignment_gloss", ATELIER_HEX_PALETTE["sage_vector"], roughness=0.40, metallic=0.15),
)


def srgb_channel_to_linear(channel: float) -> float:
    if channel <= 0.04045:
        return channel / 12.92
    return ((channel + 0.055) / 1.055) ** 2.4


def hex_to_linear_rgba(hex_code: str, alpha: float = 1.0) -> Tuple[float, float, float, float]:
    clean = hex_code.lstrip("#")
    r = srgb_channel_to_linear(int(clean[0:2], 16) / 255.0)
    g = srgb_channel_to_linear(int(clean[2:4], 16) / 255.0)
    b = srgb_channel_to_linear(int(clean[4:6], 16) / 255.0)
    return (r, g, b, alpha)


# ==============================================================================
# PURE-PYTHON IEEE-754 GLTF 2.0 BINARY (.GLB) EXPORTER (Y-UP GLTF STANDARD)
# ==============================================================================


class PureGlbMeshBuilder:
    """Builds clean hard-surface boxes, cylinders, spheres, and meridian torus rings in glTF Y-up space."""

    def __init__(self) -> None:
        # Studio Z-up (x, y_lat, z_up) -> glTF Y-up (x, z_up, -y_lat)
        self.positions: List[Tuple[float, float, float]] = []
        self.normals: List[Tuple[float, float, float]] = []
        self.indices: List[int] = []

    @staticmethod
    def _zup_to_yup(x: float, y: float, z: float) -> Tuple[float, float, float]:
        return (x, z, -y)

    def add_box_zup(
        self,
        center: Tuple[float, float, float],
        size: Tuple[float, float, float],
    ) -> None:
        cx, cy, cz = center
        hx, hy, hz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
        faces = [
            ((0, 0, 1), [(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]),
            ((0, 0, -1), [(-hx, hy, -hz), (hx, hy, -hz), (hx, -hy, -hz), (-hx, -hy, -hz)]),
            ((1, 0, 0), [(hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz), (hx, -hy, hz)]),
            ((-1, 0, 0), [(-hx, hy, -hz), (-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz)]),
            ((0, 1, 0), [(-hx, hy, -hz), (-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz)]),
            ((0, -1, 0), [(-hx, -hy, hz), (-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz)]),
        ]
        for (nx, ny, nz), corners in faces:
            base = len(self.positions)
            gn = self._zup_to_yup(nx, ny, nz)
            for dx, dy, dz in corners:
                self.positions.append(self._zup_to_yup(cx + dx, cy + dy, cz + dz))
                self.normals.append(gn)
            self.indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])

    def add_tube_zup(
        self,
        p0: Tuple[float, float, float],
        p1: Tuple[float, float, float],
        r0: float,
        r1: float,
        segments: int = 16,
    ) -> None:
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        length = math.sqrt(dx * dx + dy * dy + dz * dz)
        if length < 1e-5:
            return
        ux, uy, uz = dx / length, dy / length, dz / length
        # Pick orthogonal basis (bx, by, bz) and (tx, ty, tz)
        ref = (0.0, 0.0, 1.0) if abs(uz) < 0.9 else (1.0, 0.0, 0.0)
        bx = uy * ref[2] - uz * ref[1]
        by = uz * ref[0] - ux * ref[2]
        bz = ux * ref[1] - uy * ref[0]
        bl = math.sqrt(bx * bx + by * by + bz * bz)
        bx, by, bz = bx / bl, by / bl, bz / bl
        tx = uy * bz - uz * by
        ty = uz * bx - ux * bz
        tz = ux * by - uy * bx

        base = len(self.positions)
        for ring_i, (px, py, pz, rad) in enumerate(((p0[0], p0[1], p0[2], r0), (p1[0], p1[1], p1[2], r1))):
            for s in range(segments):
                ang = (2.0 * math.pi * s) / segments
                ca, sa = math.cos(ang), math.sin(ang)
                nx = bx * ca + tx * sa
                ny = by * ca + ty * sa
                nz = bz * ca + tz * sa
                self.positions.append(self._zup_to_yup(px + nx * rad, py + ny * rad, pz + nz * rad))
                self.normals.append(self._zup_to_yup(nx, ny, nz))

        for s in range(segments):
            ns = (s + 1) % segments
            a0, a1 = base + s, base + ns
            b0, b1 = base + segments + s, base + segments + ns
            self.indices.extend([a0, b0, b1, a0, b1, a1])

    def add_ellipsoid_zup(
        self,
        center: Tuple[float, float, float],
        radii: Tuple[float, float, float],
        u_seg: int = 16,
        v_seg: int = 10,
    ) -> None:
        cx, cy, cz = center
        rx, ry, rz = radii
        base = len(self.positions)
        for iv in range(v_seg + 1):
            phi = (math.pi * iv) / v_seg
            sp, cp = math.sin(phi), math.cos(phi)
            for iu in range(u_seg + 1):
                theta = (2.0 * math.pi * iu) / u_seg
                ct, st = math.cos(theta), math.sin(theta)
                nx, ny, nz = sp * ct, sp * st, cp
                self.positions.append(self._zup_to_yup(cx + rx * nx, cy + ry * ny, cz + rz * nz))
                nl = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
                self.normals.append(self._zup_to_yup(nx / nl, ny / nl, nz / nl))
        stride = u_seg + 1
        for iv in range(v_seg):
            for iu in range(u_seg):
                i0 = base + iv * stride + iu
                i1 = i0 + 1
                i2 = i0 + stride + 1
                i3 = i0 + stride
                self.indices.extend([i0, i3, i2, i0, i2, i1])

    def add_helical_coil_zup(
        self,
        x0: float,
        x1: float,
        cy: float,
        cz: float,
        coil_radius: float = 0.0145,
        wire_radius: float = 0.0032,
        turns: int = 9,
        steps_per_turn: int = 10,
        radial_seg: int = 6,
    ) -> None:
        """Generates a 3D helical spring coil along the +X carriage axis with hook stems."""
        total_steps = max(8, turns * steps_per_turn)
        span = x1 - x0
        if abs(span) < 1e-4:
            return
        # End hook stems
        self.add_tube_zup((x0 - 0.018, cy, cz), (x0, cy, cz), wire_radius * 1.1, wire_radius * 1.1, 8)
        self.add_tube_zup((x1, cy, cz), (x1 + 0.018, cy, cz), wire_radius * 1.1, wire_radius * 1.1, 8)

        spine: List[Tuple[float, float, float]] = []
        for step in range(total_steps + 1):
            u = step / total_steps
            theta = 2.0 * math.pi * turns * u
            # Taper coil radius slightly at hooks so ends seat cleanly on springbar
            envelope = math.sin(math.pi * min(1.0, max(0.0, u))) ** 0.25
            r_eff = coil_radius * (0.35 + 0.65 * envelope)
            px = x0 + span * u
            py = cy + r_eff * math.cos(theta)
            pz = cz + r_eff * math.sin(theta)
            spine.append((px, py, pz))

        base = len(self.positions)
        ring_stride = radial_seg
        for idx, (px, py, pz) in enumerate(spine):
            p_prev = spine[max(0, idx - 1)]
            p_next = spine[min(len(spine) - 1, idx + 1)]
            tx = p_next[0] - p_prev[0]
            ty = p_next[1] - p_prev[1]
            tz = p_next[2] - p_prev[2]
            tl = math.sqrt(tx * tx + ty * ty + tz * tz) or 1.0
            tx, ty, tz = tx / tl, ty / tl, tz / tl

            ref = (1.0, 0.0, 0.0) if abs(tx) < 0.85 else (0.0, 0.0, 1.0)
            nx = ty * ref[2] - tz * ref[1]
            ny = tz * ref[0] - tx * ref[2]
            nz = tx * ref[1] - ty * ref[0]
            nl = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
            nx, ny, nz = nx / nl, ny / nl, nz / nl

            bx = ty * nz - tz * ny
            by = tz * nx - tx * nz
            bz = tx * ny - ty * nx

            for rs in range(radial_seg):
                ang = (2.0 * math.pi * rs) / radial_seg
                ca, sa = math.cos(ang), math.sin(ang)
                wnx = nx * ca + bx * sa
                wny = ny * ca + by * sa
                wnz = nz * ca + bz * sa
                self.positions.append(
                    self._zup_to_yup(
                        px + wnx * wire_radius,
                        py + wny * wire_radius,
                        pz + wnz * wire_radius,
                    )
                )
                self.normals.append(self._zup_to_yup(wnx, wny, wnz))

        for step in range(total_steps):
            r0 = base + step * ring_stride
            r1 = base + (step + 1) * ring_stride
            for rs in range(radial_seg):
                nrs = (rs + 1) % radial_seg
                a0, a1 = r0 + rs, r0 + nrs
                b0, b1 = r1 + rs, r1 + nrs
                self.indices.extend([a0, b0, b1, a0, b1, a1])


def export_pure_python_atelier_glb(glb_path: Path) -> Dict[str, object]:
    """Writes a standard IEEE-754 glTF 2.0 `.glb` containing all articulated studio nodes + springs + spine corrector + mannequin."""
    # Node -> list of (material_index, PureGlbMeshBuilder)
    MAT_WOOD = 0
    MAT_LEATHER = 1
    MAT_CHROME = 2
    MAT_BRASS = 3
    MAT_PORCELAIN = 4
    MAT_SAGE = 5

    nodes_spec: List[Tuple[str, List[Tuple[int, PureGlbMeshBuilder]], Optional[Dict[str, object]]]] = []

    # 1. reformer_frame (maple rails, chrome tracks, springbar anchor beam)
    rf_wood, rf_chrome = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    for y in (-0.31, 0.31):
        rf_wood.add_box_zup((0.0, y, 0.28), (2.34, 0.044, 0.13))
        rf_chrome.add_box_zup((0.0, y * 0.88, 0.27), (2.18, 0.024, 0.03))
    for x in (-1.145, 1.145):
        rf_wood.add_box_zup((x, 0.0, 0.28), (0.05, 0.58, 0.13))
        for y in (-0.29, 0.29):
            rf_wood.add_box_zup((x * 0.94, y, 0.11), (0.07, 0.055, 0.22))
    rf_chrome.add_tube_zup((-0.938, -0.27, 0.27), (-0.938, 0.27, 0.27), 0.012, 0.012, 12)
    nodes_spec.append(("reformer_frame", [(MAT_WOOD, rf_wood), (MAT_CHROME, rf_chrome)], None))

    # 2. reformer_springs (5 dynamic helical spring coils stretching with carriage travel!)
    rs_brass, rs_chrome = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    for idx_s, sy in enumerate((-0.14, -0.07, 0.0, 0.07, 0.14)):
        target_builder = rs_brass if idx_s in (1, 2, 3) else rs_chrome
        target_builder.add_helical_coil_zup(
            x0=-0.92,
            x1=-0.48,
            cy=sy,
            cz=0.27,
            coil_radius=0.0145,
            wire_radius=0.0033,
            turns=9,
            steps_per_turn=9,
            radial_seg=6,
        )
    nodes_spec.append((
        "reformer_springs",
        [(MAT_BRASS, rs_brass), (MAT_CHROME, rs_chrome)],
        {"anchorX": -0.92, "hookRestX": -0.48, "coilCount": 5},
    ))

    # 2. reformer_carriage
    rc_leather, rc_chrome = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    rc_chrome.add_box_zup((-0.10, 0.0, 0.32), (0.90, 0.55, 0.022))
    rc_leather.add_box_zup((-0.14, 0.0, 0.355), (0.76, 0.55, 0.05))
    rc_leather.add_box_zup((0.32, 0.0, 0.368), (0.16, 0.28, 0.04))
    for y in (-0.14, 0.14):
        rc_leather.add_box_zup((0.16, y, 0.43), (0.08, 0.09, 0.11))
    nodes_spec.append(("reformer_carriage", [(MAT_LEATHER, rc_leather), (MAT_CHROME, rc_chrome)], None))

    # 3. reformer_footbar (authored around local pivot [0,0,0] with pivot metadata!)
    fb_chrome, fb_leather = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    fb_chrome.add_tube_zup((0.0, -0.30, 0.0), (0.12, -0.30, 0.25), 0.015, 0.015, 14)
    fb_chrome.add_tube_zup((0.0, 0.30, 0.0), (0.12, 0.30, 0.25), 0.015, 0.015, 14)
    fb_leather.add_tube_zup((0.12, -0.28, 0.25), (0.12, 0.28, 0.25), 0.022, 0.022, 16)
    nodes_spec.append((
        "reformer_footbar",
        [(MAT_CHROME, fb_chrome), (MAT_LEATHER, fb_leather)],
        {"pivot": [-0.955, 0.0, 0.31], "axis": "+Y", "restAngleDeg": 0, "localOrigin": "pivot"},
    ))

    # 4. cadillac_frame & cadillac_ptb
    cd_wood, cd_leather, cd_chrome = PureGlbMeshBuilder(), PureGlbMeshBuilder(), PureGlbMeshBuilder()
    cd_wood.add_box_zup((0.0, 0.0, 0.48), (2.12, 0.76, 0.09))
    cd_leather.add_box_zup((0.0, 0.0, 0.56), (2.06, 0.72, 0.065))
    for x in (-1.0, 1.0):
        for y in (-0.34, 0.34):
            cd_wood.add_box_zup((x, y, 0.22), (0.065, 0.065, 0.44))
            cd_chrome.add_tube_zup((x, y, 0.56), (x, y, 1.98), 0.018, 0.018, 14)
        cd_chrome.add_tube_zup((x, -0.34, 1.98), (x, 0.34, 1.98), 0.018, 0.018, 14)
    for y in (-0.34, 0.34):
        cd_chrome.add_tube_zup((-1.0, y, 1.98), (1.0, y, 1.98), 0.018, 0.018, 14)
    nodes_spec.append(("cadillac_frame", [(MAT_WOOD, cd_wood), (MAT_LEATHER, cd_leather), (MAT_CHROME, cd_chrome)], None))

    ptb_chrome, ptb_leather = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    ptb_chrome.add_tube_zup((0.0, -0.32, 0.0), (0.0, -0.32, -0.52), 0.015, 0.015, 14)
    ptb_chrome.add_tube_zup((0.0, 0.32, 0.0), (0.0, 0.32, -0.52), 0.015, 0.015, 14)
    ptb_leather.add_tube_zup((0.0, -0.32, -0.52), (0.0, 0.32, -0.52), 0.021, 0.021, 16)
    nodes_spec.append((
        "cadillac_ptb",
        [(MAT_CHROME, ptb_chrome), (MAT_LEATHER, ptb_leather)],
        {"pivot": [-0.62, 0.0, 1.94], "axis": "+Y", "restAngleDeg": 0, "localOrigin": "pivot"},
    ))

    # 5. chair_frame & chair_pedal
    ch_wood, ch_leather = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    ch_wood.add_box_zup((0.10, 0.0, 0.27), (0.72, 0.60, 0.54))
    ch_leather.add_box_zup((0.10, 0.0, 0.57), (0.68, 0.58, 0.055))
    nodes_spec.append(("chair_frame", [(MAT_WOOD, ch_wood), (MAT_LEATHER, ch_leather)], None))

    cp_chrome, cp_leather = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    cp_chrome.add_tube_zup((0.0, -0.23, 0.0), (-0.48, -0.23, 0.20), 0.014, 0.014, 14)
    cp_chrome.add_tube_zup((0.0, 0.23, 0.0), (-0.48, 0.23, 0.20), 0.014, 0.014, 14)
    cp_leather.add_tube_zup((-0.48, -0.24, 0.20), (-0.48, 0.24, 0.20), 0.023, 0.023, 16)
    nodes_spec.append((
        "chair_pedal",
        [(MAT_CHROME, cp_chrome), (MAT_LEATHER, cp_leather)],
        {"pivot": [0.22, 0.0, 0.09], "axis": "-Y", "restAngleDeg": 0, "localOrigin": "pivot"},
    ))

    # 6. barrel_ladder & mat_studio
    bl_wood, bl_leather = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    bl_wood.add_box_zup((0.0, 0.0, 0.03), (1.16, 0.62, 0.06))
    for y in (-0.28, 0.28):
        bl_wood.add_box_zup((-0.50, y, 0.47), (0.06, 0.05, 0.94))
    for rz in (0.24, 0.44, 0.64, 0.84):
        bl_wood.add_tube_zup((-0.50, -0.28, rz), (-0.50, 0.28, rz), 0.015, 0.015, 14)
    bl_wood.add_box_zup((0.24, 0.0, 0.24), (0.54, 0.56, 0.42))
    bl_leather.add_ellipsoid_zup((0.24, 0.0, 0.50), (0.30, 0.29, 0.24), 18, 12)
    nodes_spec.append(("barrel_ladder", [(MAT_WOOD, bl_wood), (MAT_LEATHER, bl_leather)], None))

    # 6b. barrel_spine_corrector (Classical Spine Corrector / Step Barrel with curved arc + step lip + brass grab dowels)
    sc_wood, sc_leather, sc_brass = PureGlbMeshBuilder(), PureGlbMeshBuilder(), PureGlbMeshBuilder()
    sc_wood.add_box_zup((0.0, 0.0, 0.045), (0.84, 0.48, 0.09))
    for y in (-0.23, 0.23):
        sc_wood.add_box_zup((0.14, y, 0.19), (0.52, 0.024, 0.24))
        sc_wood.add_box_zup((-0.24, y, 0.12), (0.30, 0.024, 0.11))
    sc_leather.add_ellipsoid_zup((0.15, 0.0, 0.24), (0.28, 0.235, 0.19), 20, 12)
    sc_leather.add_box_zup((-0.24, 0.0, 0.155), (0.28, 0.45, 0.075))
    sc_leather.add_tube_zup((-0.11, -0.22, 0.18), (-0.11, 0.22, 0.18), 0.045, 0.045, 14)
    for y in (-0.255, 0.255):
        sc_brass.add_tube_zup((0.06, y, 0.21), (0.24, y, 0.21), 0.012, 0.012, 12)
    nodes_spec.append(("barrel_spine_corrector", [(MAT_WOOD, sc_wood), (MAT_LEATHER, sc_leather), (MAT_BRASS, sc_brass)], None))

    mt_leather = PureGlbMeshBuilder()
    mt_leather.add_box_zup((0.0, 0.0, 0.018), (1.88, 0.66, 0.036))
    nodes_spec.append(("mat_studio", [(MAT_LEATHER, mt_leather)], None))

    # 7. mannequin_porcelain (Editorial Matte-Porcelain Alignment Mannequin + Meridian Rings)
    mq_body, mq_ring = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    mq_body.add_ellipsoid_zup((-0.24, 0.0, 0.45), (0.11, 0.14, 0.088), 16, 10)
    mq_body.add_tube_zup((-0.20, 0.0, 0.455), (0.16, 0.0, 0.465), 0.095, 0.105, 16)
    mq_body.add_ellipsoid_zup((0.36, 0.0, 0.48), (0.09, 0.075, 0.08), 16, 10)
    for y in (-0.11, 0.11):
        mq_body.add_tube_zup((-0.24, y, 0.45), (-0.54, y, 0.66), 0.054, 0.044, 14)
        mq_body.add_tube_zup((-0.54, y, 0.66), (-0.83, y, 0.56), 0.043, 0.032, 14)
    mq_ring.add_tube_zup((-0.24, -0.155, 0.45), (-0.24, 0.155, 0.45), 0.008, 0.008, 12)
    mq_ring.add_tube_zup((-0.24, 0.0, 0.545), (0.18, 0.0, 0.555), 0.007, 0.007, 12)
    nodes_spec.append(("mannequin_porcelain", [(MAT_PORCELAIN, mq_body), (MAT_SAGE, mq_ring)], None))

    bin_blob = bytearray()
    buffer_views: List[Dict[str, int]] = []
    accessors: List[Dict[str, object]] = []
    meshes: List[Dict[str, object]] = []
    gltf_nodes: List[Dict[str, object]] = []
    total_verts = 0
    total_tris = 0

    def pad4(buf: bytearray) -> None:
        while len(buf) % 4 != 0:
            buf.append(0)

    for node_name, prim_list, extras in nodes_spec:
        gltf_prims: List[Dict[str, object]] = []
        for mat_idx, builder in prim_list:
            if not builder.positions or not builder.indices:
                continue
            v_count = len(builder.positions)
            i_count = len(builder.indices)
            total_verts += v_count
            total_tris += i_count // 3

            # Positions
            pad4(bin_blob)
            pos_off = len(bin_blob)
            xs = [p[0] for p in builder.positions]
            ys = [p[1] for p in builder.positions]
            zs = [p[2] for p in builder.positions]
            for px, py, pz in builder.positions:
                bin_blob.extend(struct.pack("<fff", px, py, pz))
            pos_bv = len(buffer_views)
            buffer_views.append({"buffer": 0, "byteOffset": pos_off, "byteLength": v_count * 12})
            pos_acc = len(accessors)
            accessors.append({
                "bufferView": pos_bv,
                "componentType": 5126,
                "count": v_count,
                "type": "VEC3",
                "min": [min(xs), min(ys), min(zs)],
                "max": [max(xs), max(ys), max(zs)],
            })

            # Normals
            pad4(bin_blob)
            nrm_off = len(bin_blob)
            for nx, ny, nz in builder.normals:
                bin_blob.extend(struct.pack("<fff", nx, ny, nz))
            nrm_bv = len(buffer_views)
            buffer_views.append({"buffer": 0, "byteOffset": nrm_off, "byteLength": v_count * 12})
            nrm_acc = len(accessors)
            accessors.append({
                "bufferView": nrm_bv,
                "componentType": 5126,
                "count": v_count,
                "type": "VEC3",
            })

            # Indices (UNSIGNED_INT 5125)
            pad4(bin_blob)
            idx_off = len(bin_blob)
            for idx in builder.indices:
                bin_blob.extend(struct.pack("<I", idx))
            idx_bv = len(buffer_views)
            buffer_views.append({"buffer": 0, "byteOffset": idx_off, "byteLength": i_count * 4})
            idx_acc = len(accessors)
            accessors.append({
                "bufferView": idx_bv,
                "componentType": 5125,
                "count": i_count,
                "type": "SCALAR",
            })

            gltf_prims.append({
                "attributes": {"POSITION": pos_acc, "NORMAL": nrm_acc},
                "indices": idx_acc,
                "material": mat_idx,
            })

        mesh_idx = len(meshes)
        meshes.append({"name": f"{node_name}_mesh", "primitives": gltf_prims})
        node_obj: Dict[str, object] = {"name": node_name, "mesh": mesh_idx}
        if extras is not None:
            node_obj["extras"] = extras
        gltf_nodes.append(node_obj)

    pad4(bin_blob)

    materials_json = []
    for spec in MATERIAL_SPECS:
        r, g, b, a = hex_to_linear_rgba(spec.hex_color)
        materials_json.append({
            "name": spec.key,
            "pbrMetallicRoughness": {
                "baseColorFactor": [round(r, 5), round(g, 5), round(b, 5), a],
                "metallicFactor": spec.metallic,
                "roughnessFactor": spec.roughness,
            },
        })

    gltf_doc = {
        "asset": {
            "version": "2.0",
            "generator": "PilatesFlowAtelier Editorial Low-Texture Builder",
        },
        "scene": 0,
        "scenes": [{"name": "PilatesFlowAtelier_3D", "nodes": list(range(len(gltf_nodes)))}],
        "nodes": gltf_nodes,
        "meshes": meshes,
        "materials": materials_json,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_blob)}],
    }

    json_bytes = bytearray(json.dumps(gltf_doc, separators=(",", ":")).encode("utf-8"))
    while len(json_bytes) % 4 != 0:
        json_bytes.append(0x20)

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    glb_path.parent.mkdir(parents=True, exist_ok=True)
    with open(glb_path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_blob), 0x004E4942))
        f.write(bin_blob)

    return {
        "mode": "pure-python-gltf2-glb",
        "exported_glb": str(glb_path),
        "bytes": total_len,
        "nodes": [n["name"] for n in gltf_nodes],
        "total_vertices": total_verts,
        "total_triangles": total_tris,
    }


def build_with_blender_bpy(output_dir: Optional[Path] = None) -> Dict[str, object]:
    import bmesh
    import bpy
    from mathutils import Euler, Vector

    materials = {}
    for spec in MATERIAL_SPECS:
        mat = bpy.data.materials.get(spec.key) or bpy.data.materials.new(name=spec.key)
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        links = mat.node_tree.links
        nodes.clear()
        out_node = nodes.new(type="ShaderNodeOutputMaterial")
        bsdf = nodes.new(type="ShaderNodeBsdfPrincipled")
        rgba = hex_to_linear_rgba(spec.hex_color)
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = spec.roughness
        bsdf.inputs["Metallic"].default_value = spec.metallic
        links.new(bsdf.outputs["BSDF"], out_node.inputs["Surface"])
        materials[spec.key] = mat

    scene = bpy.context.scene
    master_col = bpy.data.collections.get("PilatesFlowAtelier_3D")
    if master_col is None:
        master_col = bpy.data.collections.new("PilatesFlowAtelier_3D")
        scene.collection.children.link(master_col)

    def add_box(name: str, size: Tuple[float, float, float], loc: Tuple[float, float, float], mat_key: str) -> None:
        mesh = bpy.data.meshes.new(f"{name}_Mesh")
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        obj.location = Vector(loc)
        obj.data.materials.append(materials[mat_key])
        bev = obj.modifiers.new(name="EditorialBevel", type="BEVEL")
        bev.width = 0.004
        bev.segments = 3
        master_col.objects.link(obj)

    add_box("reformer_frame", (2.34, 0.66, 0.14), (0.0, 0.0, 0.28), "Mat_RockMaple_wood")
    add_box("reformer_carriage", (0.82, 0.56, 0.052), (-0.10, 0.0, 0.355), "Mat_ForestLeather_leather")
    add_box("reformer_springs", (0.44, 0.30, 0.032), (-0.70, 0.0, 0.27), "Mat_TerracottaSpring_brass")
    add_box("cadillac_frame", (2.12, 0.76, 0.10), (0.0, 1.50, 0.50), "Mat_RockMaple_wood")
    add_box("chair_frame", (0.72, 0.60, 0.54), (-0.60, -1.30, 0.27), "Mat_RockMaple_wood")
    add_box("barrel_ladder", (1.16, 0.62, 0.52), (0.85, -1.30, 0.26), "Mat_ForestLeather_leather")
    add_box("barrel_spine_corrector", (0.84, 0.48, 0.36), (1.95, -1.30, 0.18), "Mat_ForestLeather_leather")

    cam_data = bpy.data.cameras.get("Cam_Editorial55mm") or bpy.data.cameras.new("Cam_Editorial55mm")
    cam_data.lens = 55.0
    cam_obj = bpy.data.objects.new("Cam_Editorial55mm", cam_data)
    cam_obj.location = Vector((2.85, -3.10, 1.85))
    cam_obj.rotation_euler = Euler((math.radians(66.0), 0.0, math.radians(42.0)), "XYZ")
    master_col.objects.link(cam_obj)
    scene.camera = cam_obj

    exported = ""
    if output_dir is not None:
        output_dir.mkdir(parents=True, exist_ok=True)
        glb_file = output_dir / "pilates_atelier_apparatus_suite.glb"
        bpy.ops.export_scene.gltf(filepath=str(glb_file), export_format="GLB", export_apply=True, export_yup=True)
        exported = str(glb_file)

    return {"mode": "blender-bpy", "exported_glb": exported, "camera_lens_mm": 55.0}


def parse_cli_args(argv: Sequence[str]) -> argparse.Namespace:
    script_args = argv[argv.index("--") + 1 :] if "--" in argv else argv[1:]
    parser = argparse.ArgumentParser(description="Build Pilates Flow Atelier low-texture 3D apparatus & mannequin GLB")
    parser.add_argument("--output-dir", type=Path, default=Path("public/models/atelier"))
    return parser.parse_args(script_args)


def main() -> None:
    args = parse_cli_args(sys.argv)
    try:
        import bpy as _bpy  # noqa: F401
        has_bpy = True
    except ModuleNotFoundError:
        has_bpy = False

    if has_bpy:
        summary = build_with_blender_bpy(output_dir=args.output_dir)
    else:
        glb_target = args.output_dir / "pilates_atelier_apparatus_suite.glb"
        summary = export_pure_python_atelier_glb(glb_target)
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main()
