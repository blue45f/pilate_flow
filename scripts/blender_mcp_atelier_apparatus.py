"""
Pilates Flow Atelier — Production Blender 5.3 3D Apparatus & Alignment Mannequin Builder
File: scripts/blender_mcp_atelier_apparatus.py

Supports THREE execution modes out of the box:
1. Headless Blender 5.3 CLI (`bpy` runtime — PRIMARY HIGH-CRAFT PRODUCTION PATH):
   blender --background --python scripts/blender_mcp_atelier_apparatus.py -- --output-dir public/models/atelier
   Optionally pass `--render-preview /path/to/preview.png` to render an architectural studio turnaround.
2. Blender MCP (`execute_blender_code` live viewport tool):
   Builds clean beveled architectural apparatus collections + matte-porcelain mannequin.
3. Standalone Pure-Python IEEE-754 Binary glTF 2.0 `.glb` Exporter (fallback when run via `python3`):
   Generates standard-compliant binary glTF 2.0 `pilates_atelier_apparatus_suite.glb` with UVs and
   zero degenerate triangles across all 12 articulated nodes.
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
    "terracotta_spring": "#B67D56",
    "sage_vector": "#5B7065",
}


@dataclass(frozen=True)
class MaterialSpec:
    key: str
    hex_color: str
    roughness: float
    metallic: float = 0.0
    coat_weight: float = 0.0
    sheen_weight: float = 0.0


# Physically plausible binary dielectric (0.0) / metal (1.0) materials matching Calm Atelier tokens
MATERIAL_SPECS: Tuple[MaterialSpec, ...] = (
    MaterialSpec("Mat_RockMaple_wood", ATELIER_HEX_PALETTE["rock_maple"], roughness=0.38, metallic=0.0, coat_weight=0.28),
    MaterialSpec("Mat_ForestLeather_leather", ATELIER_HEX_PALETTE["forest_leather"], roughness=0.46, metallic=0.0, sheen_weight=0.18),
    MaterialSpec("Mat_AnodizedCharcoal_chrome", ATELIER_HEX_PALETTE["anodized_charcoal"], roughness=0.26, metallic=1.0),
    MaterialSpec("Mat_TerracottaSpring_brass", ATELIER_HEX_PALETTE["terracotta_spring"], roughness=0.24, metallic=1.0),
    MaterialSpec("Mat_PorcelainMannequin_matte", ATELIER_HEX_PALETTE["porcelain_joint"], roughness=0.52, metallic=0.0, coat_weight=0.12),
    MaterialSpec("Mat_SageAlignment_gloss", ATELIER_HEX_PALETTE["sage_vector"], roughness=0.36, metallic=0.0, coat_weight=0.2),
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
# PURE-PYTHON IEEE-754 GLTF 2.0 BINARY (.GLB) FALLBACK EXPORTER (WITH UVS)
# ==============================================================================


class PureGlbMeshBuilder:
    """Builds clean hard-surface boxes, cylinders, ellipsoids, and coils in glTF Y-up space with box-projected UVs."""

    def __init__(self) -> None:
        self.positions: List[Tuple[float, float, float]] = []
        self.normals: List[Tuple[float, float, float]] = []
        self.uvs: List[Tuple[float, float]] = []
        self.indices: List[int] = []

    @staticmethod
    def _zup_to_yup(x: float, y: float, z: float) -> Tuple[float, float, float]:
        return (x, z, -y)

    @staticmethod
    def _box_uv(p: Tuple[float, float, float], n: Tuple[float, float, float]) -> Tuple[float, float]:
        ax, ay, az = abs(n[0]), abs(n[1]), abs(n[2])
        if az >= ax and az >= ay:
            return (p[0] * 0.5 + 0.5, p[1] * 0.5 + 0.5)
        if ax >= ay:
            return (p[1] * 0.5 + 0.5, p[2] * 0.5 + 0.5)
        return (p[0] * 0.5 + 0.5, p[2] * 0.5 + 0.5)

    def _push_tri(self, i0: int, i1: int, i2: int) -> None:
        p0, p1, p2 = self.positions[i0], self.positions[i1], self.positions[i2]
        e1 = (p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2])
        e2 = (p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2])
        cx = e1[1] * e2[2] - e1[2] * e2[1]
        cy = e1[2] * e2[0] - e1[0] * e2[2]
        cz = e1[0] * e2[1] - e1[1] * e2[0]
        if (cx * cx + cy * cy + cz * cz) > 1e-12:
            self.indices.extend([i0, i1, i2])

    def add_box_zup(self, center: Tuple[float, float, float], size: Tuple[float, float, float]) -> None:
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
        uv_quad = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
        for (nx, ny, nz), corners in faces:
            base = len(self.positions)
            gn = self._zup_to_yup(nx, ny, nz)
            for idx_c, (dx, dy, dz) in enumerate(corners):
                self.positions.append(self._zup_to_yup(cx + dx, cy + dy, cz + dz))
                self.normals.append(gn)
                self.uvs.append(uv_quad[idx_c])
            self._push_tri(base, base + 1, base + 2)
            self._push_tri(base, base + 2, base + 3)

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
        ref = (0.0, 0.0, 1.0) if abs(uz) < 0.9 else (1.0, 0.0, 0.0)
        bx = uy * ref[2] - uz * ref[1]
        by = uz * ref[0] - ux * ref[2]
        bz = ux * ref[1] - uy * ref[0]
        bl = math.sqrt(bx * bx + by * by + bz * bz) or 1.0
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
                self.uvs.append((s / segments, float(ring_i)))

        for s in range(segments):
            ns = (s + 1) % segments
            a0, a1 = base + s, base + ns
            b0, b1 = base + segments + s, base + segments + ns
            self._push_tri(a0, b0, b1)
            self._push_tri(a0, b1, a1)

    def add_ellipsoid_zup(
        self,
        center: Tuple[float, float, float],
        radii: Tuple[float, float, float],
        u_seg: int = 18,
        v_seg: int = 12,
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
                self.uvs.append((iu / u_seg, iv / v_seg))
        stride = u_seg + 1
        for iv in range(v_seg):
            for iu in range(u_seg):
                i0 = base + iv * stride + iu
                i1 = i0 + 1
                i2 = i0 + stride + 1
                i3 = i0 + stride
                self._push_tri(i0, i3, i2)
                self._push_tri(i0, i2, i1)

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
        total_steps = max(8, turns * steps_per_turn)
        span = x1 - x0
        if abs(span) < 1e-4:
            return
        self.add_tube_zup((x0 - 0.018, cy, cz), (x0, cy, cz), wire_radius * 1.1, wire_radius * 1.1, 8)
        self.add_tube_zup((x1, cy, cz), (x1 + 0.018, cy, cz), wire_radius * 1.1, wire_radius * 1.1, 8)

        spine: List[Tuple[float, float, float]] = []
        for step in range(total_steps + 1):
            u = step / total_steps
            theta = 2.0 * math.pi * turns * u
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
                self.uvs.append((rs / radial_seg, idx / total_steps))

        for step in range(total_steps):
            r0 = base + step * ring_stride
            r1 = base + (step + 1) * ring_stride
            for rs in range(radial_seg):
                nrs = (rs + 1) % radial_seg
                a0, a1 = r0 + rs, r0 + nrs
                b0, b1 = r1 + rs, r1 + nrs
                self._push_tri(a0, b0, b1)
                self._push_tri(a0, b1, a1)


def export_pure_python_atelier_glb(glb_path: Path) -> Dict[str, object]:
    """Fallback pure-Python glTF 2.0 exporter with UVs and degenerate-triangle filtering."""
    MAT_WOOD, MAT_LEATHER, MAT_CHROME, MAT_BRASS, MAT_PORCELAIN, MAT_SAGE = 0, 1, 2, 3, 4, 5
    nodes_spec: List[Tuple[str, List[Tuple[int, PureGlbMeshBuilder]], Optional[Dict[str, object]]]] = []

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

    rs_brass, rs_chrome = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    for idx_s, sy in enumerate((-0.14, -0.07, 0.0, 0.07, 0.14)):
        target_builder = rs_brass if idx_s in (1, 2, 3) else rs_chrome
        target_builder.add_helical_coil_zup(-0.92, -0.48, sy, 0.27, 0.0145, 0.0033, 9, 9, 6)
    nodes_spec.append((
        "reformer_springs",
        [(MAT_BRASS, rs_brass), (MAT_CHROME, rs_chrome)],
        {"anchorX": -0.92, "hookRestX": -0.48, "coilCount": 5},
    ))

    rc_leather, rc_chrome = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    rc_chrome.add_box_zup((-0.10, 0.0, 0.32), (0.90, 0.55, 0.022))
    rc_leather.add_box_zup((-0.14, 0.0, 0.355), (0.76, 0.55, 0.05))
    rc_leather.add_box_zup((0.32, 0.0, 0.368), (0.16, 0.28, 0.04))
    for y in (-0.14, 0.14):
        rc_leather.add_box_zup((0.16, y, 0.43), (0.08, 0.09, 0.11))
    nodes_spec.append(("reformer_carriage", [(MAT_LEATHER, rc_leather), (MAT_CHROME, rc_chrome)], None))

    fb_chrome, fb_leather = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    fb_chrome.add_tube_zup((0.0, -0.30, 0.0), (0.12, -0.30, 0.25), 0.015, 0.015, 14)
    fb_chrome.add_tube_zup((0.0, 0.30, 0.0), (0.12, 0.30, 0.25), 0.015, 0.015, 14)
    fb_leather.add_tube_zup((0.12, -0.28, 0.25), (0.12, 0.28, 0.25), 0.022, 0.022, 16)
    nodes_spec.append((
        "reformer_footbar",
        [(MAT_CHROME, fb_chrome), (MAT_LEATHER, fb_leather)],
        {"pivot": [-0.955, 0.0, 0.31], "axis": "+Y", "restAngleDeg": 0, "localOrigin": "pivot"},
    ))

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

    bl_wood, bl_leather = PureGlbMeshBuilder(), PureGlbMeshBuilder()
    bl_wood.add_box_zup((0.0, 0.0, 0.03), (1.16, 0.62, 0.06))
    for y in (-0.28, 0.28):
        bl_wood.add_box_zup((-0.50, y, 0.47), (0.06, 0.05, 0.94))
    for rz in (0.24, 0.44, 0.64, 0.84):
        bl_wood.add_tube_zup((-0.50, -0.28, rz), (-0.50, 0.28, rz), 0.015, 0.015, 14)
    bl_wood.add_box_zup((0.24, 0.0, 0.24), (0.54, 0.56, 0.42))
    bl_leather.add_ellipsoid_zup((0.24, 0.0, 0.50), (0.30, 0.29, 0.24), 18, 12)
    nodes_spec.append(("barrel_ladder", [(MAT_WOOD, bl_wood), (MAT_LEATHER, bl_leather)], None))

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
    total_verts, total_tris = 0, 0

    def pad4(buf: bytearray) -> None:
        while len(buf) % 4 != 0:
            buf.append(0)

    for node_name, prim_list, extras in nodes_spec:
        gltf_prims: List[Dict[str, object]] = []
        for mat_idx, builder in prim_list:
            if not builder.positions or not builder.indices:
                continue
            v_count, i_count = len(builder.positions), len(builder.indices)
            total_verts += v_count
            total_tris += i_count // 3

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
                "bufferView": pos_bv, "componentType": 5126, "count": v_count, "type": "VEC3",
                "min": [min(xs), min(ys), min(zs)], "max": [max(xs), max(ys), max(zs)],
            })

            pad4(bin_blob)
            nrm_off = len(bin_blob)
            for nx, ny, nz in builder.normals:
                bin_blob.extend(struct.pack("<fff", nx, ny, nz))
            nrm_bv = len(buffer_views)
            buffer_views.append({"buffer": 0, "byteOffset": nrm_off, "byteLength": v_count * 12})
            nrm_acc = len(accessors)
            accessors.append({"bufferView": nrm_bv, "componentType": 5126, "count": v_count, "type": "VEC3"})

            pad4(bin_blob)
            uv_off = len(bin_blob)
            for u, v in builder.uvs:
                bin_blob.extend(struct.pack("<ff", u, v))
            uv_bv = len(buffer_views)
            buffer_views.append({"buffer": 0, "byteOffset": uv_off, "byteLength": v_count * 8})
            uv_acc = len(accessors)
            accessors.append({"bufferView": uv_bv, "componentType": 5126, "count": v_count, "type": "VEC2"})

            pad4(bin_blob)
            idx_off = len(bin_blob)
            for idx in builder.indices:
                bin_blob.extend(struct.pack("<I", idx))
            idx_bv = len(buffer_views)
            buffer_views.append({"buffer": 0, "byteOffset": idx_off, "byteLength": i_count * 4})
            idx_acc = len(accessors)
            accessors.append({"bufferView": idx_bv, "componentType": 5125, "count": i_count, "type": "SCALAR"})

            gltf_prims.append({
                "attributes": {"POSITION": pos_acc, "NORMAL": nrm_acc, "TEXCOORD_0": uv_acc},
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
    materials_json = [
        {
            "name": spec.key,
            "pbrMetallicRoughness": {
                "baseColorFactor": [round(c, 5) for c in hex_to_linear_rgba(spec.hex_color)],
                "metallicFactor": spec.metallic,
                "roughnessFactor": spec.roughness,
            },
        }
        for spec in MATERIAL_SPECS
    ]

    gltf_doc = {
        "asset": {"version": "2.0", "generator": "PilatesFlowAtelier Editorial 3D Builder"},
        "scene": 0,
        "scenes": [{"name": "PilatesFlowAtelier_3D", "nodes": list(range(len(gltf_nodes)))}],
        "nodes": gltf_nodes, "meshes": meshes, "materials": materials_json,
        "accessors": accessors, "bufferViews": buffer_views,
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


# ==============================================================================
# PRODUCTION BLENDER 5.3 `bpy` / `bmesh` ARCHITECTURAL APPARATUS BUILDER
# ==============================================================================


def build_with_blender_bpy(
    output_dir: Optional[Path] = None,
    render_preview_path: Optional[Path] = None,
) -> Dict[str, object]:
    import bmesh
    import bpy
    from mathutils import Euler, Matrix, Vector

    # 1. Reset scene cleanly
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    master_col = bpy.data.collections.new("PilatesFlowAtelier_3D")
    scene.collection.children.link(master_col)

    # 2. Build Principled BSDF materials (strict binary metallic + satin wood coat + leather sheen)
    materials: Dict[str, bpy.types.Material] = {}
    for spec in MATERIAL_SPECS:
        mat = bpy.data.materials.new(name=spec.key)
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        links = mat.node_tree.links
        nodes.clear()
        out_node = nodes.new(type="ShaderNodeOutputMaterial")
        bsdf = nodes.new(type="ShaderNodeBsdfPrincipled")
        bsdf.inputs["Base Color"].default_value = hex_to_linear_rgba(spec.hex_color)
        bsdf.inputs["Roughness"].default_value = spec.roughness
        bsdf.inputs["Metallic"].default_value = spec.metallic
        if spec.coat_weight > 0.0 and "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = spec.coat_weight
            if "Coat Roughness" in bsdf.inputs:
                bsdf.inputs["Coat Roughness"].default_value = 0.22
        if spec.sheen_weight > 0.0 and "Sheen Weight" in bsdf.inputs:
            bsdf.inputs["Sheen Weight"].default_value = spec.sheen_weight
        links.new(bsdf.outputs["BSDF"], out_node.inputs["Surface"])
        materials[spec.key] = mat

    # 3. High-craft bmesh geometry helpers (watertight manifold, micro-beveled, UV-unwrapped)
    class BlenderNodeBuilder:
        def __init__(self, name: str, extras: Optional[Dict[str, object]] = None) -> None:
            self.name = name
            self.extras = extras
            self.bm = bmesh.new()
            self.mat_order: List[str] = []

        def _mat_slot(self, mat_key: str) -> int:
            if mat_key not in self.mat_order:
                self.mat_order.append(mat_key)
            return self.mat_order.index(mat_key)

        def add_beveled_box(
            self,
            center: Tuple[float, float, float],
            size: Tuple[float, float, float],
            mat_key: str,
            bevel: float = 0.006,
            segments: int = 2,
        ) -> None:
            slot = self._mat_slot(mat_key)
            sub = bmesh.new()
            bmesh.ops.create_cube(sub, size=1.0)
            bmesh.ops.scale(sub, vec=Vector(size), verts=sub.verts)
            max_bev = min(size[0], size[1], size[2]) * 0.24
            eff_bev = min(bevel, max_bev)
            if eff_bev > 0.0005 and segments > 0:
                bmesh.ops.bevel(
                    sub,
                    geom=list(sub.edges),
                    offset=eff_bev,
                    segments=segments,
                    profile=0.55,
                    affect="EDGES",
                    clamp_overlap=True,
                )
            bmesh.ops.translate(sub, vec=Vector(center), verts=sub.verts)
            for f in sub.faces:
                f.material_index = slot
                f.smooth = False
            self._merge_sub(sub)

        def add_tapered_leg(
            self,
            bottom_center: Tuple[float, float, float],
            top_size: Tuple[float, float],
            bottom_size: Tuple[float, float],
            height: float,
            mat_key: str,
            bevel: float = 0.004,
        ) -> None:
            slot = self._mat_slot(mat_key)
            sub = bmesh.new()
            bmesh.ops.create_cube(sub, size=1.0)
            for v in sub.verts:
                if v.co.z > 0:
                    v.co.x *= top_size[0]
                    v.co.y *= top_size[1]
                    v.co.z = height
                else:
                    v.co.x *= bottom_size[0]
                    v.co.y *= bottom_size[1]
                    v.co.z = 0.0
            bmesh.ops.bevel(
                sub,
                geom=list(sub.edges),
                offset=min(bevel, min(bottom_size) * 0.2),
                segments=1,
                profile=0.5,
                affect="EDGES",
                clamp_overlap=True,
            )
            bmesh.ops.translate(sub, vec=Vector(bottom_center), verts=sub.verts)
            for f in sub.faces:
                f.material_index = slot
                f.smooth = False
            self._merge_sub(sub)

        def add_cylinder(
            self,
            p0: Tuple[float, float, float],
            p1: Tuple[float, float, float],
            r0: float,
            r1: float,
            mat_key: str,
            segments: int = 16,
            cap_ends: bool = True,
        ) -> None:
            v0, v1 = Vector(p0), Vector(p1)
            vec = v1 - v0
            length = vec.length
            if length < 1e-5:
                return
            slot = self._mat_slot(mat_key)
            sub = bmesh.new()
            bmesh.ops.create_cone(
                sub,
                cap_ends=cap_ends,
                cap_tris=False,
                segments=segments,
                radius1=r0,
                radius2=r1,
                depth=length,
            )
            rot = Vector((0.0, 0.0, 1.0)).rotation_difference(vec.normalized()).to_matrix().to_4x4()
            mid = (v0 + v1) * 0.5
            mat = Matrix.Translation(mid) @ rot
            bmesh.ops.transform(sub, matrix=mat, verts=sub.verts)
            for f in sub.faces:
                f.material_index = slot
                f.smooth = True
            self._merge_sub(sub)

        def add_capsule_ellipsoid(
            self,
            center: Tuple[float, float, float],
            radii: Tuple[float, float, float],
            mat_key: str,
            u_seg: int = 20,
            v_seg: int = 12,
        ) -> None:
            """Quad-clean icosphere/uv-sphere scaled to smooth ellipsoid with zero pole degeneracy."""
            slot = self._mat_slot(mat_key)
            sub = bmesh.new()
            bmesh.ops.create_uvsphere(sub, u_segments=u_seg, v_segments=v_seg, radius=1.0)
            bmesh.ops.scale(sub, vec=Vector(radii), verts=sub.verts)
            bmesh.ops.translate(sub, vec=Vector(center), verts=sub.verts)
            for f in sub.faces:
                f.material_index = slot
                f.smooth = True
            self._merge_sub(sub)

        def add_helical_coil(
            self,
            x0: float,
            x1: float,
            cy: float,
            cz: float,
            mat_key: str,
            coil_radius: float = 0.0145,
            wire_radius: float = 0.0033,
            turns: int = 10,
            steps_per_turn: int = 10,
            radial_seg: int = 6,
        ) -> None:
            """Watertight 3D helical spring coil with tapered hook stems and capped ends."""
            self.add_cylinder((x0 - 0.018, cy, cz), (x0, cy, cz), wire_radius * 1.15, wire_radius * 1.15, mat_key, 8)
            self.add_cylinder((x1, cy, cz), (x1 + 0.018, cy, cz), wire_radius * 1.15, wire_radius * 1.15, mat_key, 8)

            slot = self._mat_slot(mat_key)
            total_steps = max(10, turns * steps_per_turn)
            span = x1 - x0
            spine: List[Vector] = []
            for step in range(total_steps + 1):
                u = step / total_steps
                theta = 2.0 * math.pi * turns * u
                envelope = math.sin(math.pi * min(1.0, max(0.0, u))) ** 0.25
                r_eff = coil_radius * (0.35 + 0.65 * envelope)
                spine.append(Vector((x0 + span * u, cy + r_eff * math.cos(theta), cz + r_eff * math.sin(theta))))

            sub = bmesh.new()
            rings: List[List[bmesh.types.BMVert]] = []
            for idx, pt in enumerate(spine):
                p_prev = spine[max(0, idx - 1)]
                p_next = spine[min(len(spine) - 1, idx + 1)]
                tangent = (p_next - p_prev).normalized()
                ref = Vector((1.0, 0.0, 0.0)) if abs(tangent.x) < 0.85 else Vector((0.0, 0.0, 1.0))
                normal = tangent.cross(ref).normalized()
                binormal = tangent.cross(normal).normalized()
                ring: List[bmesh.types.BMVert] = []
                for rs in range(radial_seg):
                    ang = (2.0 * math.pi * rs) / radial_seg
                    offset = (normal * math.cos(ang) + binormal * math.sin(ang)) * wire_radius
                    ring.append(sub.verts.new(pt + offset))
                rings.append(ring)

            for step in range(total_steps):
                r_cur, r_nxt = rings[step], rings[step + 1]
                for rs in range(radial_seg):
                    nrs = (rs + 1) % radial_seg
                    face = sub.faces.new((r_cur[rs], r_nxt[rs], r_nxt[nrs], r_cur[nrs]))
                    face.material_index = slot
                    face.smooth = True
            # Cap ends so coil is 100% watertight manifold
            cap0 = sub.faces.new(list(reversed(rings[0])))
            cap0.material_index = slot
            cap1 = sub.faces.new(rings[-1])
            cap1.material_index = slot
            self._merge_sub(sub)

        def _merge_sub(self, sub: bmesh.types.BMesh) -> None:
            bmesh.ops.recalc_face_normals(sub, faces=list(sub.faces))
            vert_map: Dict[bmesh.types.BMVert, bmesh.types.BMVert] = {}
            for v in sub.verts:
                vert_map[v] = self.bm.verts.new(v.co)
            for f in sub.faces:
                try:
                    nf = self.bm.faces.new([vert_map[v] for v in f.verts])
                    nf.material_index = f.material_index
                    nf.smooth = f.smooth
                except ValueError:
                    pass
            sub.free()

        def finalize(self) -> bpy.types.Object:
            # Clean topology: weld tiny duplicates, dissolve zero-area degenerate faces, orient normals
            bmesh.ops.remove_doubles(self.bm, verts=list(self.bm.verts), dist=1e-5)
            bmesh.ops.dissolve_degenerate(self.bm, dist=1e-5, edges=list(self.bm.edges))
            bmesh.ops.recalc_face_normals(self.bm, faces=list(self.bm.faces))

            # Assign clean cubic box-projected UVs to every face loop (guarantees 100% TEXCOORD_0)
            uv_layer = self.bm.loops.layers.uv.verify()
            for face in self.bm.faces:
                n = face.normal
                ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
                for loop in face.loops:
                    co = loop.vert.co
                    if az >= ax and az >= ay:
                        loop[uv_layer].uv = (co.x * 0.5 + 0.5, co.y * 0.5 + 0.5)
                    elif ax >= ay:
                        loop[uv_layer].uv = (co.y * 0.5 + 0.5, co.z * 0.5 + 0.5)
                    else:
                        loop[uv_layer].uv = (co.x * 0.5 + 0.5, co.z * 0.5 + 0.5)

            mesh = bpy.data.meshes.new(f"{self.name}_mesh")
            self.bm.to_mesh(mesh)
            self.bm.free()

            for mat_key in self.mat_order:
                mesh.materials.append(materials[mat_key])

            obj = bpy.data.objects.new(self.name, mesh)
            obj.location = Vector((0.0, 0.0, 0.0))
            obj.scale = Vector((1.0, 1.0, 1.0))
            if self.extras:
                for ek, ev in self.extras.items():
                    obj[ek] = ev
            master_col.objects.link(obj)
            return obj

    built_objects: List[bpy.types.Object] = []

    # ------------------------------------------------------------------
    # NODE 1: reformer_frame (White-oak rails, tapered legs + brass ferrules, C-tracks, standing deck, riser posts)
    # ------------------------------------------------------------------
    rf = BlenderNodeBuilder("reformer_frame")
    for y in (-0.31, 0.31):
        rf.add_beveled_box((0.0, y, 0.28), (2.34, 0.048, 0.135), "Mat_RockMaple_wood", bevel=0.008, segments=2)
        rf.add_beveled_box((0.0, y * 0.87, 0.275), (2.18, 0.024, 0.028), "Mat_AnodizedCharcoal_chrome", bevel=0.003, segments=1)
    for x in (-1.145, 1.145):
        rf.add_beveled_box((x, 0.0, 0.28), (0.052, 0.58, 0.135), "Mat_RockMaple_wood", bevel=0.008, segments=2)
        for y in (-0.285, 0.285):
            # Tapered oak leg resting cleanly on floor Z=0 with brushed brass ferrule
            rf.add_tapered_leg((x * 0.94, y, 0.028), (0.072, 0.058), (0.052, 0.044), 0.195, "Mat_RockMaple_wood", bevel=0.005)
            rf.add_beveled_box((x * 0.94, y, 0.014), (0.054, 0.046, 0.028), "Mat_TerracottaSpring_brass", bevel=0.003, segments=1)
    # Standing platform & non-slip pad at foot end
    rf.add_beveled_box((-1.03, 0.0, 0.342), (0.18, 0.56, 0.022), "Mat_RockMaple_wood", bevel=0.004, segments=1)
    rf.add_beveled_box((-1.03, 0.0, 0.355), (0.15, 0.52, 0.008), "Mat_ForestLeather_leather", bevel=0.002, segments=1)
    # Springbar & gearbar
    rf.add_cylinder((-0.938, -0.275, 0.27), (-0.938, 0.275, 0.27), 0.012, 0.012, "Mat_AnodizedCharcoal_chrome", 14)
    # Head-end rope riser posts + brass pulley eyelets
    for y in (-0.24, 0.24):
        rf.add_cylinder((1.10, y, 0.34), (1.10, y, 0.62), 0.013, 0.011, "Mat_AnodizedCharcoal_chrome", 12)
        rf.add_capsule_ellipsoid((1.10, y, 0.625), (0.018, 0.018, 0.018), "Mat_TerracottaSpring_brass", 12, 8)
    built_objects.append(rf.finalize())

    # ------------------------------------------------------------------
    # NODE 2: reformer_springs (5 watertight 3D helical spring coils, >2000 tris)
    # ------------------------------------------------------------------
    rs = BlenderNodeBuilder(
        "reformer_springs",
        extras={"anchorX": -0.92, "hookRestX": -0.48, "coilCount": 5},
    )
    for idx_s, sy in enumerate((-0.14, -0.07, 0.0, 0.07, 0.14)):
        mkey = "Mat_TerracottaSpring_brass" if idx_s in (1, 2, 3) else "Mat_AnodizedCharcoal_chrome"
        rs.add_helical_coil(-0.92, -0.48, sy, 0.27, mkey, coil_radius=0.0145, wire_radius=0.0033, turns=10, steps_per_turn=10, radial_seg=6)
    built_objects.append(rs.finalize())

    # ------------------------------------------------------------------
    # NODE 3: reformer_carriage (Cushion leather carriage, rounded shoulder rests, contoured headrest)
    # ------------------------------------------------------------------
    rc = BlenderNodeBuilder("reformer_carriage")
    rc.add_beveled_box((-0.10, 0.0, 0.318), (0.92, 0.55, 0.024), "Mat_AnodizedCharcoal_chrome", bevel=0.004, segments=1)
    rc.add_beveled_box((-0.14, 0.0, 0.356), (0.76, 0.555, 0.056), "Mat_ForestLeather_leather", bevel=0.016, segments=2)
    rc.add_beveled_box((0.32, 0.0, 0.368), (0.17, 0.27, 0.044), "Mat_ForestLeather_leather", bevel=0.012, segments=2)
    for y in (-0.145, 0.145):
        # Ergonomic curved shoulder rest posts + padded blocks
        rc.add_beveled_box((0.16, y, 0.435), (0.085, 0.095, 0.125), "Mat_ForestLeather_leather", bevel=0.022, segments=2)
        rc.add_cylinder((0.195, y, 0.34), (0.195, y, 0.46), 0.010, 0.010, "Mat_AnodizedCharcoal_chrome", 10)
    built_objects.append(rc.finalize())

    # ------------------------------------------------------------------
    # NODE 4: reformer_footbar (Local pivot [-0.955, 0.0, 0.31], padded leather grip + steel arms)
    # ------------------------------------------------------------------
    fb = BlenderNodeBuilder(
        "reformer_footbar",
        extras={"pivot": [-0.955, 0.0, 0.31], "axis": "+Y", "restAngleDeg": 0, "localOrigin": "pivot"},
    )
    for y in (-0.30, 0.30):
        fb.add_cylinder((0.0, y, 0.0), (0.12, y, 0.25), 0.015, 0.015, "Mat_AnodizedCharcoal_chrome", 14)
        fb.add_capsule_ellipsoid((0.0, y, 0.0), (0.022, 0.018, 0.022), "Mat_TerracottaSpring_brass", 12, 8)
    fb.add_cylinder((0.12, -0.30, 0.25), (0.12, 0.30, 0.25), 0.022, 0.022, "Mat_ForestLeather_leather", 16)
    built_objects.append(fb.finalize())

    # ------------------------------------------------------------------
    # NODE 5: cadillac_frame (Architectural white-oak table, padded sage mat, 4-post steel canopy + slider)
    # ------------------------------------------------------------------
    cd = BlenderNodeBuilder("cadillac_frame")
    cd.add_beveled_box((0.0, 0.0, 0.48), (2.12, 0.76, 0.092), "Mat_RockMaple_wood", bevel=0.009, segments=2)
    cd.add_beveled_box((0.0, 0.0, 0.562), (2.06, 0.72, 0.072), "Mat_ForestLeather_leather", bevel=0.018, segments=2)
    for x in (-0.98, 0.98):
        for y in (-0.33, 0.33):
            cd.add_tapered_leg((x, y, 0.028), (0.072, 0.072), (0.056, 0.056), 0.41, "Mat_RockMaple_wood", bevel=0.005)
            cd.add_beveled_box((x, y, 0.014), (0.058, 0.058, 0.028), "Mat_TerracottaSpring_brass", bevel=0.003, segments=1)
            cd.add_cylinder((x, y, 0.55), (x, y, 1.98), 0.018, 0.018, "Mat_AnodizedCharcoal_chrome", 14)
        cd.add_cylinder((x, -0.33, 1.98), (x, 0.33, 1.98), 0.018, 0.018, "Mat_AnodizedCharcoal_chrome", 14)
    for y in (-0.33, 0.33):
        cd.add_cylinder((-0.98, y, 1.98), (0.98, y, 1.98), 0.018, 0.018, "Mat_AnodizedCharcoal_chrome", 14)
    # Overhead trapeze slider cross-rail + brass collars
    cd.add_cylinder((0.25, -0.33, 1.98), (0.25, 0.33, 1.98), 0.016, 0.016, "Mat_TerracottaSpring_brass", 12)
    built_objects.append(cd.finalize())

    # ------------------------------------------------------------------
    # NODE 6: cadillac_ptb (Local pivot [-0.62, 0.0, 1.94])
    # ------------------------------------------------------------------
    ptb = BlenderNodeBuilder(
        "cadillac_ptb",
        extras={"pivot": [-0.62, 0.0, 1.94], "axis": "+Y", "restAngleDeg": 0, "localOrigin": "pivot"},
    )
    for y in (-0.32, 0.32):
        ptb.add_cylinder((0.0, y, 0.0), (0.0, y, -0.52), 0.015, 0.015, "Mat_AnodizedCharcoal_chrome", 14)
    ptb.add_cylinder((0.0, -0.32, -0.52), (0.0, 0.32, -0.52), 0.021, 0.021, "Mat_ForestLeather_leather", 16)
    built_objects.append(ptb.finalize())

    # ------------------------------------------------------------------
    # NODE 7: chair_frame (White-oak Wunda Chair cabinet + sage seat cushion + brass adjustment knobs)
    # ------------------------------------------------------------------
    ch = BlenderNodeBuilder("chair_frame")
    ch.add_beveled_box((0.10, 0.0, 0.022), (0.76, 0.62, 0.044), "Mat_RockMaple_wood", bevel=0.006, segments=2)
    for y in (-0.28, 0.28):
        ch.add_beveled_box((0.10, y, 0.29), (0.68, 0.042, 0.50), "Mat_RockMaple_wood", bevel=0.007, segments=2)
        ch.add_cylinder((0.10, y * 1.07, 0.44), (0.10, y * 1.15, 0.44), 0.018, 0.018, "Mat_TerracottaSpring_brass", 12)
    ch.add_beveled_box((0.42, 0.0, 0.29), (0.04, 0.54, 0.49), "Mat_RockMaple_wood", bevel=0.005, segments=1)
    ch.add_beveled_box((0.10, 0.0, 0.568), (0.69, 0.59, 0.062), "Mat_ForestLeather_leather", bevel=0.018, segments=2)
    built_objects.append(ch.finalize())

    # ------------------------------------------------------------------
    # NODE 8: chair_pedal (Local pivot [0.22, 0.0, 0.09], dual arms + split-ready padded pedal)
    # ------------------------------------------------------------------
    cp = BlenderNodeBuilder(
        "chair_pedal",
        extras={"pivot": [0.22, 0.0, 0.09], "axis": "-Y", "restAngleDeg": 0, "localOrigin": "pivot"},
    )
    for y in (-0.23, 0.23):
        cp.add_cylinder((0.0, y, 0.0), (-0.48, y, 0.20), 0.014, 0.014, "Mat_AnodizedCharcoal_chrome", 14)
    cp.add_beveled_box((-0.48, -0.125, 0.20), (0.13, 0.22, 0.032), "Mat_ForestLeather_leather", bevel=0.008, segments=2)
    cp.add_beveled_box((-0.48, 0.125, 0.20), (0.13, 0.22, 0.032), "Mat_ForestLeather_leather", bevel=0.008, segments=2)
    cp.add_cylinder((-0.48, -0.24, 0.20), (-0.48, 0.24, 0.20), 0.014, 0.014, "Mat_AnodizedCharcoal_chrome", 14)
    built_objects.append(cp.finalize())

    # ------------------------------------------------------------------
    # NODE 9: barrel_ladder (White-oak base, 4 maple rungs, sculpted curved barrel arch, >300 tris)
    # ------------------------------------------------------------------
    bl = BlenderNodeBuilder("barrel_ladder")
    bl.add_beveled_box((0.0, 0.0, 0.03), (1.16, 0.62, 0.06), "Mat_RockMaple_wood", bevel=0.007, segments=2)
    for y in (-0.28, 0.28):
        bl.add_beveled_box((-0.50, y, 0.48), (0.062, 0.048, 0.90), "Mat_RockMaple_wood", bevel=0.008, segments=2)
    for rz in (0.24, 0.44, 0.64, 0.84):
        bl.add_cylinder((-0.50, -0.28, rz), (-0.50, 0.28, rz), 0.016, 0.016, "Mat_RockMaple_wood", 16)
    bl.add_beveled_box((0.24, 0.0, 0.24), (0.54, 0.56, 0.42), "Mat_RockMaple_wood", bevel=0.009, segments=2)
    bl.add_capsule_ellipsoid((0.24, 0.0, 0.50), (0.305, 0.295, 0.245), "Mat_ForestLeather_leather", 22, 14)
    built_objects.append(bl.finalize())

    # ------------------------------------------------------------------
    # NODE 10: barrel_spine_corrector (Sculpted arch, step lip, brass grab dowels, >300 tris)
    # ------------------------------------------------------------------
    sc = BlenderNodeBuilder("barrel_spine_corrector")
    sc.add_beveled_box((0.0, 0.0, 0.045), (0.84, 0.48, 0.09), "Mat_RockMaple_wood", bevel=0.008, segments=2)
    for y in (-0.23, 0.23):
        sc.add_beveled_box((0.14, y, 0.19), (0.52, 0.026, 0.24), "Mat_RockMaple_wood", bevel=0.004, segments=1)
        sc.add_beveled_box((-0.24, y, 0.12), (0.30, 0.026, 0.11), "Mat_RockMaple_wood", bevel=0.004, segments=1)
    sc.add_capsule_ellipsoid((0.15, 0.0, 0.24), (0.285, 0.235, 0.195), "Mat_ForestLeather_leather", 22, 14)
    sc.add_beveled_box((-0.24, 0.0, 0.155), (0.28, 0.45, 0.078), "Mat_ForestLeather_leather", bevel=0.014, segments=2)
    sc.add_cylinder((-0.11, -0.225, 0.18), (-0.11, 0.225, 0.18), 0.046, 0.046, "Mat_ForestLeather_leather", 16)
    for y in (-0.258, 0.258):
        sc.add_cylinder((0.06, y, 0.21), (0.24, y, 0.21), 0.012, 0.012, "Mat_TerracottaSpring_brass", 14)
    built_objects.append(sc.finalize())

    # ------------------------------------------------------------------
    # NODE 11: mat_studio (Soft-beveled thick botanical sage studio mat resting on Z=0)
    # ------------------------------------------------------------------
    mt = BlenderNodeBuilder("mat_studio")
    mt.add_beveled_box((0.0, 0.0, 0.018), (1.88, 0.66, 0.036), "Mat_ForestLeather_leather", bevel=0.011, segments=2)
    built_objects.append(mt.finalize())

    # ------------------------------------------------------------------
    # NODE 12: mannequin_porcelain (Smooth ceramic alignment mannequin + sage meridian rings)
    # ------------------------------------------------------------------
    mq = BlenderNodeBuilder("mannequin_porcelain")
    mq.add_capsule_ellipsoid((-0.24, 0.0, 0.45), (0.11, 0.14, 0.088), "Mat_PorcelainMannequin_matte", 18, 12)
    mq.add_cylinder((-0.20, 0.0, 0.455), (0.16, 0.0, 0.465), 0.095, 0.105, "Mat_PorcelainMannequin_matte", 18)
    mq.add_capsule_ellipsoid((0.36, 0.0, 0.48), (0.09, 0.075, 0.08), "Mat_PorcelainMannequin_matte", 18, 12)
    for y in (-0.11, 0.11):
        mq.add_cylinder((-0.24, y, 0.45), (-0.54, y, 0.66), 0.054, 0.044, "Mat_PorcelainMannequin_matte", 16)
        mq.add_cylinder((-0.54, y, 0.66), (-0.83, y, 0.56), 0.043, 0.032, "Mat_PorcelainMannequin_matte", 16)
    mq.add_cylinder((-0.24, -0.155, 0.45), (-0.24, 0.155, 0.45), 0.008, 0.008, "Mat_SageAlignment_gloss", 12)
    mq.add_cylinder((-0.24, 0.0, 0.545), (0.18, 0.0, 0.555), 0.007, 0.007, "Mat_SageAlignment_gloss", 12)
    built_objects.append(mq.finalize())

    # 4. Export GLB (12 articulated nodes at canonical studio origin + custom properties as glTF extras)
    exported = ""
    if output_dir is not None:
        output_dir.mkdir(parents=True, exist_ok=True)
        glb_file = output_dir / "pilates_atelier_apparatus_suite.glb"
        bpy.ops.object.select_all(action="DESELECT")
        for obj in built_objects:
            obj.select_set(True)
        bpy.ops.export_scene.gltf(
            filepath=str(glb_file),
            export_format="GLB",
            use_selection=True,
            export_apply=True,
            export_yup=True,
            export_extras=True,
            export_normals=True,
            export_texcoords=True,
            export_materials="EXPORT",
            export_cameras=False,
            export_lights=False,
        )
        exported = str(glb_file)

    # 5. Optional Studio Turnaround Preview Render (arranges Reformer hero cleanly on sunlit floor)
    rendered = ""
    if render_preview_path is not None:
        render_preview_path.parent.mkdir(parents=True, exist_ok=True)
        # Hide overlapping non-reformer apparatuses so the hero Reformer reads crisply
        reformer_names = {"reformer_frame", "reformer_springs", "reformer_carriage", "reformer_footbar"}
        for obj in built_objects:
            if obj.name not in reformer_names:
                obj.hide_render = True
            elif obj.name == "reformer_footbar":
                obj.location = Vector((-0.955, 0.0, 0.31))

        # Studio cyclorama floor
        floor_bm = bmesh.new()
        bmesh.ops.create_grid(floor_bm, x_segments=1, y_segments=1, size=8.0)
        floor_mesh = bpy.data.meshes.new("StudioFloor_Mesh")
        floor_bm.to_mesh(floor_mesh)
        floor_bm.free()
        floor_obj = bpy.data.objects.new("StudioFloor", floor_mesh)
        floor_mat = bpy.data.materials.new("Mat_StudioFloor")
        floor_mat.use_nodes = True
        floor_mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = hex_to_linear_rgba("#F5F1E9")
        floor_mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.78
        floor_obj.data.materials.append(floor_mat)
        master_col.objects.link(floor_obj)

        # Warm sunlit 3-point studio lighting + bright world
        world = bpy.data.worlds.new("AtelierWorld")
        scene.world = world
        world.use_nodes = True
        bg = world.node_tree.nodes.get("Background")
        if bg:
            bg.inputs["Color"].default_value = hex_to_linear_rgba("#FAF8F4")
            bg.inputs["Strength"].default_value = 0.75

        def add_area_light(name: str, loc: Tuple[float, float, float], rot_deg: Tuple[float, float, float], energy: float, size: float, color: Tuple[float, float, float]) -> None:
            ldata = bpy.data.lights.new(name, type="AREA")
            ldata.energy = energy
            ldata.size = size
            ldata.color = color
            lobj = bpy.data.objects.new(name, ldata)
            lobj.location = Vector(loc)
            lobj.rotation_euler = Euler([math.radians(a) for a in rot_deg], "XYZ")
            master_col.objects.link(lobj)

        add_area_light("KeySun", (2.4, -2.6, 2.8), (52, 0, 42), 260.0, 2.6, (1.0, 0.96, 0.90))
        add_area_light("FillSoft", (-2.6, -1.8, 1.9), (60, 0, -52), 110.0, 3.0, (0.94, 0.97, 1.0))
        add_area_light("RimWarm", (-1.5, 2.5, 2.0), (118, 0, -145), 95.0, 2.0, (1.0, 0.94, 0.86))

        cam_data = bpy.data.cameras.new("Cam_Editorial55mm")
        cam_data.lens = 55.0
        cam_obj = bpy.data.objects.new("Cam_Editorial55mm", cam_data)
        cam_obj.location = Vector((2.15, -2.25, 1.25))
        direction = Vector((-0.08, 0.0, 0.30)) - cam_obj.location
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        master_col.objects.link(cam_obj)
        scene.camera = cam_obj

        scene.render.engine = "CYCLES"
        scene.cycles.device = "CPU"
        scene.cycles.samples = 32
        scene.cycles.use_denoising = False
        scene.render.resolution_x = 1024
        scene.render.resolution_y = 640
        scene.render.image_settings.file_format = "PNG"
        scene.render.filepath = str(render_preview_path)
        bpy.ops.render.render(write_still=True)
        rendered = str(render_preview_path)

    total_verts = sum(len(o.data.vertices) for o in built_objects)
    total_polys = sum(len(o.data.polygons) for o in built_objects)
    return {
        "mode": "blender-5.3-bpy",
        "exported_glb": exported,
        "rendered_preview": rendered,
        "nodes": [o.name for o in built_objects],
        "total_vertices": total_verts,
        "total_polygons": total_polys,
    }


def parse_cli_args(argv: Sequence[str]) -> argparse.Namespace:
    script_args = argv[argv.index("--") + 1 :] if "--" in argv else argv[1:]
    parser = argparse.ArgumentParser(description="Build Pilates Flow Atelier production 3D apparatus & mannequin GLB")
    parser.add_argument("--output-dir", type=Path, default=Path("public/models/atelier"))
    parser.add_argument("--render-preview", type=Path, default=None)
    return parser.parse_args(script_args)


def main() -> None:
    args = parse_cli_args(sys.argv)
    try:
        import bpy as _bpy  # noqa: F401
        has_bpy = True
    except ModuleNotFoundError:
        has_bpy = False

    if has_bpy:
        summary = build_with_blender_bpy(output_dir=args.output_dir, render_preview_path=args.render_preview)
    else:
        glb_target = args.output_dir / "pilates_atelier_apparatus_suite.glb"
        summary = export_pure_python_atelier_glb(glb_target)
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main()
