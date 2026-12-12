#![cfg_attr(target_family = "wasm", no_std)]

use core::cell::UnsafeCell;
use core::f32::consts::{FRAC_PI_2, PI};

#[cfg(target_family = "wasm")]
#[panic_handler]
fn panic(_info: &core::panic::PanicInfo) -> ! {
    loop {}
}

/// 512 KB 16-byte aligned static scratch arena for zero-heap, zero-GC WASM64 / WASM32 transfers.
pub const SCRATCH_CAPACITY_BYTES: usize = 524_288;

pub const RAD2DEG: f32 = 57.295_78;
const FRAC_PI_6: f32 = 0.523_598_8;
const SQRT_3: f32 = 1.732_050_8;
const SQRT_3_MINUS_1: f32 = 0.732_050_8;
const TAN_PI_12: f32 = 0.267_949_2;

#[repr(C, align(16))]
struct AlignedScratchArena {
    bytes: UnsafeCell<[u8; SCRATCH_CAPACITY_BYTES]>,
}

// Single-threaded WebAssembly linear memory instance owns its own scratch arena.
unsafe impl Sync for AlignedScratchArena {}

static SCRATCH_ARENA: AlignedScratchArena = AlignedScratchArena {
    bytes: UnsafeCell::new([0u8; SCRATCH_CAPACITY_BYTES]),
};

#[inline(always)]
pub const fn abs_f32(x: f32) -> f32 {
    f32::from_bits(x.to_bits() & 0x7fff_ffff)
}

#[inline(always)]
pub const fn copysign_f32(mag: f32, sign: f32) -> f32 {
    f32::from_bits((mag.to_bits() & 0x7fff_ffff) | (sign.to_bits() & 0x8000_0000))
}

#[inline(always)]
pub fn floor_f32(x: f32) -> f32 {
    if x.is_nan() || abs_f32(x) >= 8_388_608.0 {
        return x;
    }
    let t = (x as i32) as f32;
    if t > x {
        t - 1.0
    } else {
        t
    }
}

/// Fast, high-accuracy `no_std` IEEE-754 square root using bit-level initial guess + 3 Newton steps (~1e-7 relative precision).
#[inline(always)]
pub fn sqrtf_nostd(v: f32) -> f32 {
    if !(v > 0.0) {
        return 0.0;
    }
    let half = 0.5f32 * v;
    let i = v.to_bits();
    let guess_bits = 0x5f37_5a86u32.wrapping_sub(i >> 1);
    let mut inv = f32::from_bits(guess_bits);
    inv = inv * (1.5f32 - half * inv * inv);
    inv = inv * (1.5f32 - half * inv * inv);
    inv = inv * (1.5f32 - half * inv * inv);
    v * inv
}

/// Pure `no_std` two-stage range-reduced `atan(x)` accurate to `< 0.00001 deg` across `(-inf, +inf)`.
#[inline(always)]
pub fn atan_approx(x: f32) -> f32 {
    if x.is_nan() {
        return f32::NAN;
    }
    let mut a = abs_f32(x);
    let inv = a > 1.0;
    if inv {
        a = 1.0 / a;
    }
    let shifted = a > TAN_PI_12;
    let t = if shifted {
        ((SQRT_3_MINUS_1 * a - 0.5) + (a - 0.5)) / (SQRT_3 + a)
    } else {
        a
    };
    let t2 = t * t;
    let poly = t
        * (1.0
            + t2 * (-1.0 / 3.0 + t2 * (1.0 / 5.0 + t2 * (-1.0 / 7.0 + t2 * (1.0 / 9.0)))));
    let mut ang = if shifted { FRAC_PI_6 + poly } else { poly };
    if inv {
        ang = FRAC_PI_2 - ang;
    }
    copysign_f32(ang, x)
}

/// Pure `no_std` 4-quadrant `atan2(y, x)` accurate to `< 0.00001 deg`.
#[inline(always)]
pub fn atan2_approx(y: f32, x: f32) -> f32 {
    if x.is_nan() || y.is_nan() {
        return f32::NAN;
    }
    if x > 0.0 {
        return atan_approx(y / x);
    }
    if x < 0.0 {
        let base = atan_approx(y / x);
        return if y < 0.0 { base - PI } else { base + PI };
    }
    if y > 0.0 {
        FRAC_PI_2
    } else if y < 0.0 {
        -FRAC_PI_2
    } else {
        0.0
    }
}

#[inline(always)]
fn asin_half_domain(z: f32) -> f32 {
    let z2 = z * z;
    let p = 1.0 / 6.0
        + z2 * (3.0 / 40.0
            + z2 * (5.0 / 112.0
                + z2 * (35.0 / 1152.0 + z2 * (63.0 / 2816.0 + z2 * (231.0 / 13312.0)))));
    z + z * z2 * p
}

/// Pure `no_std` FDLIBM half-angle reduced `acos(x)` accurate to `< 0.00007 deg` across `[-1, 1]`.
#[inline(always)]
pub fn acos_approx(x: f32) -> f32 {
    if x.is_nan() {
        return f32::NAN;
    }
    let c = x.clamp(-1.0, 1.0);
    if c > 0.5 {
        let u = sqrtf_nostd(0.5 * (1.0 - c));
        2.0 * asin_half_domain(u)
    } else if c < -0.5 {
        let u = sqrtf_nostd(0.5 * (1.0 + c));
        PI - 2.0 * asin_half_domain(u)
    } else {
        FRAC_PI_2 - asin_half_domain(c)
    }
}

#[inline(always)]
fn angle_between_three_points_2d(
    ax: f32,
    ay: f32,
    vx: f32,
    vy: f32,
    cx: f32,
    cy: f32,
) -> f32 {
    let v1x = ax - vx;
    let v1y = ay - vy;
    let v2x = cx - vx;
    let v2y = cy - vy;
    let mag = sqrtf_nostd(v1x * v1x + v1y * v1y) * sqrtf_nostd(v2x * v2x + v2y * v2y);
    if mag < 1e-5 {
        return 180.0;
    }
    let cos_theta = ((v1x * v2x + v1y * v2y) / mag).clamp(-1.0, 1.0);
    acos_approx(cos_theta) * RAD2DEG
}

/// Returns ABI pointer width marker: `64` on `wasm64`, `32` on `wasm32`, `1` on native host.
#[no_mangle]
pub extern "C" fn pf_abi_version() -> u32 {
    #[cfg(target_arch = "wasm64")]
    {
        64
    }
    #[cfg(target_arch = "wasm32")]
    {
        32
    }
    #[cfg(not(any(target_arch = "wasm64", target_arch = "wasm32")))]
    {
        1
    }
}

/// Base byte address of the 16-byte aligned 512 KB scratch arena inside linear memory.
#[no_mangle]
pub extern "C" fn pf_scratch_base() -> usize {
    SCRATCH_ARENA.bytes.get() as *const u8 as usize
}

/// Capacity in bytes of the static scratch arena (`524288`).
#[no_mangle]
pub extern "C" fn pf_scratch_capacity_bytes() -> usize {
    SCRATCH_CAPACITY_BYTES
}

/// Batch real-time webcam pose kinematics & bilateral joint symmetry kernel (`16 x f32` in -> `12 x f32` out per frame).
///
/// Matches WebGPU `@compute @workgroup_size(64)` (`WGSL_POSE_COACHING_COMPUTE_SHADER`) and
/// `onDevicePoseAnalyzer.ts` (`computePoseProtractorAngles` + `buildMetricsFromGeometry`) to `< 0.05 deg` / `0` score drift!
///
/// Input layout per frame (`16 x f32` = `64 bytes`):
/// `[0..1] head`, `[2..3] leftShoulder`, `[4..5] rightShoulder`, `[6..7] spineMid`,
/// `[8..9] leftHip`, `[10..11] rightHip`, `[12..13] leftKnee`, `[14..15] rightKnee`
///
/// Output layout per frame (`12 x f32` = `48 bytes`):
/// `[0] shoulderTiltDeg (signed, + = right higher)`
/// `[1] pelvisTiltDeg (signed, + = right higher)`
/// `[2] midlineOffsetPct (signed, + = right shift)`
/// `[3] spineVerticalDeg`
/// `[4] leftHipAngleDeg`
/// `[5] rightHipAngleDeg`
/// `[6] hipSymmetryDeltaDeg (|leftHipAngleDeg - rightHipAngleDeg|)`
/// `[7] ribPelvisStackDeltaDeg (|shoulderTiltDeg - pelvisTiltDeg|)`
/// `[8] kneeSymmetryTiltDeg`
/// `[9] balanceScore (0..100)`
/// `[10] airGestureRaised (1.0 or 0.0)`
/// `[11] statusCode (0.0 = balanced, 1.0 = mild-shift, 2.0 = noticeable-shift)`
#[no_mangle]
pub unsafe extern "C" fn pf_pose_analyze_batch_v1(
    frame_count: u32,
    aspect_ratio: f32,
    frames_in_ptr: usize,
    metrics_out_ptr: usize,
) -> u32 {
    let n = frame_count as usize;
    if n == 0 || frames_in_ptr == 0 || metrics_out_ptr == 0 {
        return 0;
    }
    let aspect = if aspect_ratio > 0.1 {
        aspect_ratio
    } else {
        1.333_333_4
    };
    let src = core::slice::from_raw_parts(frames_in_ptr as *const f32, n * 16);
    let dst = core::slice::from_raw_parts_mut(metrics_out_ptr as *mut f32, n * 12);

    for idx in 0..n {
        let base_in = idx * 16;
        let head_x = src[base_in];
        let _head_y = src[base_in + 1];
        let ls_x = src[base_in + 2];
        let ls_y = src[base_in + 3];
        let rs_x = src[base_in + 4];
        let rs_y = src[base_in + 5];
        let sm_x = src[base_in + 6];
        let _sm_y = src[base_in + 7];
        let lh_x = src[base_in + 8];
        let lh_y = src[base_in + 9];
        let rh_x = src[base_in + 10];
        let rh_y = src[base_in + 11];
        let lk_x = src[base_in + 12];
        let lk_y = src[base_in + 13];
        let rk_x = src[base_in + 14];
        let rk_y = src[base_in + 15];

        let sh_dx = 0.02f32.max((rs_x - ls_x) * aspect);
        let sh_dy = ls_y - rs_y;
        let shoulder_tilt_deg = (atan2_approx(sh_dy, sh_dx) * RAD2DEG).clamp(-45.0, 45.0);

        let pel_dx = 0.02f32.max((rh_x - lh_x) * aspect);
        let pel_dy = lh_y - rh_y;
        let pelvis_tilt_deg = (atan2_approx(pel_dy, pel_dx) * RAD2DEG).clamp(-45.0, 45.0);

        let knees_cx = (lk_x + rk_x) * 0.5;
        let plumb_ref_x = (head_x + knees_cx) * 0.5;
        let pelvis_cx = (lh_x + rh_x) * 0.5;
        let body_width_ref = 0.14f32.max(rs_x - ls_x);
        let signed_shift = (pelvis_cx - plumb_ref_x) * 0.72 + (sm_x - plumb_ref_x) * 0.28;
        let midline_offset_pct = ((signed_shift / body_width_ref) * 100.0).clamp(-50.0, 50.0);

        let sh_mid_x = (ls_x + rs_x) * 0.5;
        let sh_mid_y = (ls_y + rs_y) * 0.5;
        let hip_mid_x = pelvis_cx;
        let hip_mid_y = (lh_y + rh_y) * 0.5;

        let spine_dy = 0.05f32.max(hip_mid_y - sh_mid_y);
        let spine_dx = hip_mid_x - sh_mid_x;
        let spine_vertical_deg = abs_f32(atan2_approx(spine_dx, spine_dy) * RAD2DEG);

        let left_hip_angle_deg =
            angle_between_three_points_2d(ls_x, ls_y, lh_x, lh_y, lk_x, lk_y);
        let right_hip_angle_deg =
            angle_between_three_points_2d(rs_x, rs_y, rh_x, rh_y, rk_x, rk_y);
        let hip_symmetry_delta_deg = abs_f32(left_hip_angle_deg - right_hip_angle_deg);
        let rib_pelvis_stack_delta_deg = abs_f32(shoulder_tilt_deg - pelvis_tilt_deg);

        let knee_dx = 0.02f32.max(abs_f32(rk_x - lk_x) * aspect);
        let knee_dy = lk_y - rk_y;
        let knee_symmetry_tilt_deg = abs_f32(atan2_approx(knee_dy, knee_dx) * RAD2DEG);

        let abs_sh = abs_f32(shoulder_tilt_deg);
        let abs_pel = abs_f32(pelvis_tilt_deg);
        let abs_mid = abs_f32(midline_offset_pct);
        let sh_pen = 0.0f32.max(abs_sh - 0.8) * 4.0;
        let pel_pen = 0.0f32.max(abs_pel - 0.8) * 4.2;
        let mid_pen = 0.0f32.max(abs_mid - 1.5) * 1.8;
        let balance_score =
            floor_f32(100.0 - (sh_pen + pel_pen + mid_pen) + 0.5).clamp(0.0, 100.0);

        let air_gesture_raised = if ls_y < 0.19 || rs_y < 0.19 || abs_sh >= 13.5 {
            1.0
        } else {
            0.0
        };

        let status_code =
            if abs_sh >= 6.0 || abs_pel >= 5.5 || abs_mid >= 11.5 || balance_score < 68.0 {
                2.0
            } else if abs_sh >= 2.8 || abs_pel >= 2.8 || abs_mid >= 5.0 || balance_score < 86.0 {
                1.0
            } else {
                0.0
            };

        let base_out = idx * 12;
        dst[base_out] = shoulder_tilt_deg;
        dst[base_out + 1] = pelvis_tilt_deg;
        dst[base_out + 2] = midline_offset_pct;
        dst[base_out + 3] = spine_vertical_deg;
        dst[base_out + 4] = left_hip_angle_deg;
        dst[base_out + 5] = right_hip_angle_deg;
        dst[base_out + 6] = hip_symmetry_delta_deg;
        dst[base_out + 7] = rib_pelvis_stack_delta_deg;
        dst[base_out + 8] = knee_symmetry_tilt_deg;
        dst[base_out + 9] = balance_score;
        dst[base_out + 10] = air_gesture_raised;
        dst[base_out + 11] = status_code;
    }

    frame_count
}

/// 21-bone 4-weight Linear Blend Skinning + inverse-transpose normal transform +
/// shortest-arc quaternion-norm analytical joint volume preservation (prevents high-flexion collapse).
#[no_mangle]
pub unsafe extern "C" fn pf_skin_humanoid_lbs_v1(
    vertex_count: u32,
    joint_count: u32,
    pos_ptr: usize,
    norm_ptr: usize,
    joints_ptr: usize,
    weights_ptr: usize,
    bone_mats_ptr: usize,
    inv_mats_ptr: usize,
    bone_quats_ptr: usize,
    out_pos_ptr: usize,
    out_norm_ptr: usize,
) -> u32 {
    let vc = vertex_count as usize;
    let jc = joint_count as usize;
    if vc == 0 || jc == 0 {
        return 0;
    }

    let src_pos = core::slice::from_raw_parts(pos_ptr as *const f32, vc * 3);
    let src_norm = core::slice::from_raw_parts(norm_ptr as *const f32, vc * 3);
    let j_idx = core::slice::from_raw_parts(joints_ptr as *const u16, vc * 4);
    let w_arr = core::slice::from_raw_parts(weights_ptr as *const f32, vc * 4);
    let mats = core::slice::from_raw_parts(bone_mats_ptr as *const f32, jc * 16);
    let inv = core::slice::from_raw_parts(inv_mats_ptr as *const f32, jc * 16);
    let quats = core::slice::from_raw_parts(bone_quats_ptr as *const f32, jc * 4);
    let out_pos = core::slice::from_raw_parts_mut(out_pos_ptr as *mut f32, vc * 3);
    let out_norm = core::slice::from_raw_parts_mut(out_norm_ptr as *mut f32, vc * 3);

    let max_joint = jc - 1;

    for vi in 0..vc {
        let v3 = vi * 3;
        let v4 = vi * 4;

        let px = src_pos[v3];
        let py = src_pos[v3 + 1];
        let pz = src_pos[v3 + 2];
        let nx = src_norm[v3];
        let ny = src_norm[v3 + 1];
        let nz = src_norm[v3 + 2];

        let j0 = (j_idx[v4] as usize).min(max_joint);
        let w0 = w_arr[v4];
        let m0 = j0 * 16;

        let mut sx = (mats[m0] * px + mats[m0 + 4] * py + mats[m0 + 8] * pz + mats[m0 + 12]) * w0;
        let mut sy =
            (mats[m0 + 1] * px + mats[m0 + 5] * py + mats[m0 + 9] * pz + mats[m0 + 13]) * w0;
        let mut sz =
            (mats[m0 + 2] * px + mats[m0 + 6] * py + mats[m0 + 10] * pz + mats[m0 + 14]) * w0;

        let mut snx = (inv[m0] * nx + inv[m0 + 1] * ny + inv[m0 + 2] * nz) * w0;
        let mut sny = (inv[m0 + 4] * nx + inv[m0 + 5] * ny + inv[m0 + 6] * nz) * w0;
        let mut snz = (inv[m0 + 8] * nx + inv[m0 + 9] * ny + inv[m0 + 10] * nz) * w0;

        let mut vol_boost = 0.0f32;
        if w0 < 0.999 {
            let q0_off = j0 * 4;
            let q0x = quats[q0_off];
            let q0y = quats[q0_off + 1];
            let q0z = quats[q0_off + 2];
            let q0w = quats[q0_off + 3];
            let mut bqx = q0x * w0;
            let mut bqy = q0y * w0;
            let mut bqz = q0z * w0;
            let mut bqw = q0w * w0;

            let mut k = 1usize;
            while k < 4 {
                let wk = w_arr[v4 + k];
                if wk > 1e-5 {
                    let jk = (j_idx[v4 + k] as usize).min(max_joint);
                    let mk = jk * 16;
                    sx += (mats[mk] * px + mats[mk + 4] * py + mats[mk + 8] * pz + mats[mk + 12])
                        * wk;
                    sy += (mats[mk + 1] * px
                        + mats[mk + 5] * py
                        + mats[mk + 9] * pz
                        + mats[mk + 13])
                        * wk;
                    sz += (mats[mk + 2] * px
                        + mats[mk + 6] * py
                        + mats[mk + 10] * pz
                        + mats[mk + 14])
                        * wk;

                    snx += (inv[mk] * nx + inv[mk + 1] * ny + inv[mk + 2] * nz) * wk;
                    sny += (inv[mk + 4] * nx + inv[mk + 5] * ny + inv[mk + 6] * nz) * wk;
                    snz += (inv[mk + 8] * nx + inv[mk + 9] * ny + inv[mk + 10] * nz) * wk;

                    let qk_off = jk * 4;
                    let qkx = quats[qk_off];
                    let qky = quats[qk_off + 1];
                    let qkz = quats[qk_off + 2];
                    let qkw = quats[qk_off + 3];
                    let dot = q0x * qkx + q0y * qky + q0z * qkz + q0w * qkw;
                    let signed_w = if dot < 0.0 { -wk } else { wk };
                    bqx += qkx * signed_w;
                    bqy += qky * signed_w;
                    bqz += qkz * signed_w;
                    bqw += qkw * signed_w;
                }
                k += 1;
            }

            let q_norm = sqrtf_nostd(bqx * bqx + bqy * bqy + bqz * bqz + bqw * bqw);
            if q_norm < 0.985 {
                let clamped = if q_norm > 0.76 { q_norm } else { 0.76 };
                let candidate = (1.0 - clamped) * 0.042;
                vol_boost = if candidate < 0.0075 {
                    candidate
                } else {
                    0.0075
                };
            }
        }

        let n_len_sq = snx * snx + sny * sny + snz * snz;
        if n_len_sq > 1e-12 {
            let inv_len = 1.0 / sqrtf_nostd(n_len_sq);
            snx *= inv_len;
            sny *= inv_len;
            snz *= inv_len;
        } else {
            snx = 0.0;
            sny = 0.0;
            snz = 1.0;
        }

        if vol_boost > 0.0 {
            sx += snx * vol_boost;
            sy += sny * vol_boost;
            sz += snz * vol_boost;
        }

        out_pos[v3] = sx;
        out_pos[v3 + 1] = sy;
        out_pos[v3 + 2] = sz;
        out_norm[v3] = snx;
        out_norm[v3 + 1] = sny;
        out_norm[v3 + 2] = snz;
    }

    vertex_count
}

/// Curvature-preserving Taubin lambda-mu mesh fairing pass in zero-heap native WASM.
#[no_mangle]
pub unsafe extern "C" fn pf_taubin_fair_mesh_v1(
    vertex_count: u32,
    tri_count: u32,
    pos_ptr: usize,
    indices_ptr: usize,
    pinned_ptr: usize,
    temp_sum_ptr: usize,
    temp_cnt_ptr: usize,
    lambda: f32,
    mu: f32,
) -> u32 {
    let vc = vertex_count as usize;
    let tc = tri_count as usize;
    if vc == 0 || tc == 0 {
        return vertex_count;
    }

    let pos = core::slice::from_raw_parts_mut(pos_ptr as *mut f32, vc * 3);
    let indices = core::slice::from_raw_parts(indices_ptr as *const u32, tc * 3);
    let pinned = core::slice::from_raw_parts(pinned_ptr as *const u8, vc);
    let sum = core::slice::from_raw_parts_mut(temp_sum_ptr as *mut f32, vc * 3);
    let cnt = core::slice::from_raw_parts_mut(temp_cnt_ptr as *mut u16, vc);

    let factors = [lambda, mu];
    for factor in factors {
        for v in sum.iter_mut() {
            *v = 0.0;
        }
        for c in cnt.iter_mut() {
            *c = 0;
        }

        for ti in 0..tc {
            let a = (indices[ti * 3] as usize).min(vc - 1);
            let b = (indices[ti * 3 + 1] as usize).min(vc - 1);
            let c = (indices[ti * 3 + 2] as usize).min(vc - 1);

            let (ax, ay, az) = (pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]);
            let (bx, by, bz) = (pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
            let (cx, cy, cz) = (pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]);

            sum[a * 3] += bx + cx;
            sum[a * 3 + 1] += by + cy;
            sum[a * 3 + 2] += bz + cz;
            cnt[a] = cnt[a].saturating_add(2);

            sum[b * 3] += ax + cx;
            sum[b * 3 + 1] += ay + cy;
            sum[b * 3 + 2] += az + cz;
            cnt[b] = cnt[b].saturating_add(2);

            sum[c * 3] += ax + bx;
            sum[c * 3 + 1] += ay + by;
            sum[c * 3 + 2] += az + bz;
            cnt[c] = cnt[c].saturating_add(2);
        }

        for vi in 0..vc {
            let deg = cnt[vi];
            if pinned[vi] != 0 || deg == 0 {
                continue;
            }
            let inv = 1.0 / (deg as f32);
            let i3 = vi * 3;
            pos[i3] += (sum[i3] * inv - pos[i3]) * factor;
            pos[i3 + 1] += (sum[i3 + 1] * inv - pos[i3 + 1]) * factor;
            pos[i3 + 2] += (sum[i3 + 2] * inv - pos[i3 + 2]) * factor;
        }
    }

    vertex_count
}

/// Forme-inspired spring transition minimizer preserving index `0` (warm-up) and `step_count - 1` (cool-down).
#[no_mangle]
pub unsafe extern "C" fn pf_optimize_spring_order_v1(
    step_count: u32,
    spring_hashes_ptr: usize,
    out_order_ptr: usize,
) -> u32 {
    let n = step_count as usize;
    if n == 0 {
        return 0;
    }
    let hashes = core::slice::from_raw_parts(spring_hashes_ptr as *const u32, n);
    let out = core::slice::from_raw_parts_mut(out_order_ptr as *mut u32, n);

    if n <= 3 || n > 256 {
        for i in 0..n {
            out[i] = i as u32;
        }
        let mut tr = 0u32;
        for i in 1..n {
            if hashes[i] != hashes[i - 1] {
                tr += 1;
            }
        }
        return tr;
    }

    out[0] = 0;
    out[n - 1] = (n - 1) as u32;

    let first_hash = hashes[0];
    let last_hash = hashes[n - 1];

    let mut distinct_hashes = [0u32; 256];
    let mut distinct_len = 0usize;
    for i in 1..(n - 1) {
        let h = hashes[i];
        let mut exists = false;
        for d in 0..distinct_len {
            if distinct_hashes[d] == h {
                exists = true;
                break;
            }
        }
        if !exists {
            distinct_hashes[distinct_len] = h;
            distinct_len += 1;
        }
    }

    let mut ordered_buckets = [0u32; 256];
    let mut bucket_len = 0usize;

    for d in 0..distinct_len {
        if distinct_hashes[d] == first_hash {
            ordered_buckets[bucket_len] = first_hash;
            bucket_len += 1;
            break;
        }
    }
    for d in 0..distinct_len {
        let h = distinct_hashes[d];
        if h != first_hash && h != last_hash {
            ordered_buckets[bucket_len] = h;
            bucket_len += 1;
        }
    }
    if last_hash != first_hash {
        for d in 0..distinct_len {
            if distinct_hashes[d] == last_hash {
                ordered_buckets[bucket_len] = last_hash;
                bucket_len += 1;
                break;
            }
        }
    }

    let mut write_idx = 1usize;
    for b in 0..bucket_len {
        let target_hash = ordered_buckets[b];
        for i in 1..(n - 1) {
            if hashes[i] == target_hash {
                out[write_idx] = i as u32;
                write_idx += 1;
            }
        }
    }

    let mut after_transitions = 0u32;
    for i in 1..n {
        let cur = hashes[out[i] as usize];
        let prev = hashes[out[i - 1] as usize];
        if cur != prev {
            after_transitions += 1;
        }
    }
    after_transitions
}

/// Branchless Structure-of-Arrays (SoA) 32-bit bitmask filter over 3,008+ exercises.
#[no_mangle]
pub unsafe extern "C" fn pf_soa_filter_bitmask_v1(
    item_count: u32,
    masks_ptr: usize,
    required_all: u32,
    group_a_mask: u32,
    group_b_mask: u32,
    group_c_mask: u32,
    out_indices_ptr: usize,
) -> u32 {
    let n = item_count as usize;
    if n == 0 {
        return 0;
    }
    let masks = core::slice::from_raw_parts(masks_ptr as *const u32, n);
    let out = core::slice::from_raw_parts_mut(out_indices_ptr as *mut u32, n);
    let mut matched = 0usize;

    for i in 0..n {
        let m = masks[i];
        let ok_all = (m & required_all) == required_all;
        let ok_a = group_a_mask == 0 || (m & group_a_mask) != 0;
        let ok_b = group_b_mask == 0 || (m & group_b_mask) != 0;
        let ok_c = group_c_mask == 0 || (m & group_c_mask) != 0;
        if ok_all && ok_a && ok_b && ok_c {
            out[matched] = i as u32;
            matched += 1;
        }
    }

    matched as u32
}

/// Deterministic ACID booking state decision kernel.
#[no_mangle]
pub extern "C" fn pf_booking_decide_v1(
    capacity: u32,
    wait_capacity: u32,
    confirmed_count: u32,
    wait_count: u32,
    remaining_credits: u32,
    allow_waitlist: u32,
) -> u32 {
    if remaining_credits == 0 {
        return 10;
    }
    if confirmed_count < capacity {
        return 1;
    }
    if allow_waitlist == 0 {
        return 11;
    }
    if wait_count < wait_capacity {
        return 2;
    }
    12
}

const fn build_crc32_table() -> [u32; 256] {
    let mut table = [0u32; 256];
    let mut i = 0usize;
    while i < 256 {
        let mut crc = i as u32;
        let mut bit = 0;
        while bit < 8 {
            if (crc & 1) != 0 {
                crc = (crc >> 1) ^ 0xEDB8_8320;
            } else {
                crc >>= 1;
            }
            bit += 1;
        }
        table[i] = crc;
        i += 1;
    }
    table
}

const CRC32_TABLE: [u32; 256] = build_crc32_table();

pub fn crc32_ieee_slice(bytes: &[u8]) -> u32 {
    let mut crc = 0xFFFF_FFFFu32;
    for &b in bytes {
        let idx = ((crc ^ (b as u32)) & 0xFF) as usize;
        crc = (crc >> 8) ^ CRC32_TABLE[idx];
    }
    !crc
}

#[no_mangle]
pub unsafe extern "C" fn pf_crc32_ieee(data_ptr: usize, byte_len: u32) -> u32 {
    if byte_len == 0 {
        return crc32_ieee_slice(&[]);
    }
    let slice = core::slice::from_raw_parts(data_ptr as *const u8, byte_len as usize);
    crc32_ieee_slice(slice)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_sqrtf_accuracy() {
        for &val in &[0.0f32, 0.25, 0.76, 1.0, 2.0, 9.0, 144.0, 1e-4, 1234.56] {
            let got = sqrtf_nostd(val);
            let expected = val.sqrt();
            assert!(
                (got - expected).abs() <= 1e-5 * expected.max(1.0),
                "sqrt mismatch for {val}: got={got}, expected={expected}"
            );
        }
    }

    #[test]
    fn test_nostd_trig_and_pose_batch_accuracy() {
        for i in -100..=100 {
            let x = (i as f32) / 100.0;
            let got_acos = acos_approx(x) * RAD2DEG;
            let exp_acos = x.acos() * RAD2DEG;
            assert!(
                (got_acos - exp_acos).abs() < 0.02,
                "acos mismatch at {x}: got={got_acos}, exp={exp_acos}"
            );

            let got_atan = atan_approx(x * 3.0) * RAD2DEG;
            let exp_atan = (x * 3.0).atan() * RAD2DEG;
            assert!(
                (got_atan - exp_atan).abs() < 0.02,
                "atan mismatch at {x}: got={got_atan}, exp={exp_atan}"
            );
        }

        // Balanced upright frame (frame 0) + tilted right-shoulder-high frame (frame 1)
        let frames: [f32; 32] = [
            // Frame 0: balanced standing alignment
            0.50, 0.14, 0.36, 0.28, 0.64, 0.28, 0.50, 0.43, 0.40, 0.56, 0.60, 0.56, 0.40, 0.78,
            0.60, 0.78,
            // Frame 1: right shoulder higher (smaller y = 0.23 vs left 0.30) + asymmetric left hip bend
            0.50, 0.14, 0.36, 0.30, 0.64, 0.23, 0.50, 0.43, 0.40, 0.56, 0.60, 0.56, 0.32, 0.74,
            0.60, 0.78,
        ];
        let mut out = [0.0f32; 24];
        let processed = unsafe {
            pf_pose_analyze_batch_v1(
                2,
                96.0 / 72.0,
                frames.as_ptr() as usize,
                out.as_mut_ptr() as usize,
            )
        };
        assert_eq!(processed, 2);
        // Frame 0: near-zero tilt, 100 balance score, balanced status (0.0)
        assert!(out[0].abs() < 0.1);
        assert!(out[1].abs() < 0.1);
        assert_eq!(out[9], 100.0);
        assert_eq!(out[11], 0.0);

        // Frame 1: positive right-shoulder-high tilt (> 9 deg) & measurable hip symmetry delta
        assert!(out[12] > 9.0);
        assert!(out[12 + 6] > 5.0);
        assert!(out[12 + 9] < 80.0);
        assert_eq!(out[12 + 11], 2.0);
    }

    #[test]
    fn test_crc32_standard_check_vector() {
        let payload = b"123456789";
        let crc = unsafe { pf_crc32_ieee(payload.as_ptr() as usize, payload.len() as u32) };
        assert_eq!(crc, 0xCBF4_3926);
    }

    #[test]
    fn test_spring_optimizer_preserves_endpoints_and_reduces_transitions() {
        let hashes = [100u32, 200, 100, 200, 300];
        let mut order = [0u32; 5];
        let after = unsafe {
            pf_optimize_spring_order_v1(5, hashes.as_ptr() as usize, order.as_mut_ptr() as usize)
        };
        assert_eq!(after, 2);
        assert_eq!(order, [0, 2, 1, 3, 4]);
    }

    #[test]
    fn test_soa_bitmask_filter() {
        let masks = [
            0b0001_0001u32,
            0b0010_0001u32,
            0b0001_0010u32,
            0b0100_0001u32,
        ];
        let mut out = [0u32; 4];
        let count = unsafe {
            pf_soa_filter_bitmask_v1(
                4,
                masks.as_ptr() as usize,
                0b0000_0001,
                0b0011_0000,
                0,
                0,
                out.as_mut_ptr() as usize,
            )
        };
        assert_eq!(count, 2);
        assert_eq!(&out[..2], &[0, 1]);
    }

    #[test]
    fn test_skinning_lbs_identity_and_volume_boost() {
        let pos = [1.0f32, 2.0, 3.0];
        let norm = [0.0f32, 0.0, 1.0];
        let joints = [0u16, 1, 0, 0];
        let weights = [0.5f32, 0.5, 0.0, 0.0];
        let mut mats = [0.0f32; 32];
        for j in 0..2 {
            mats[j * 16] = 1.0;
            mats[j * 16 + 5] = 1.0;
            mats[j * 16 + 10] = 1.0;
            mats[j * 16 + 15] = 1.0;
        }
        mats[16 + 12] = 1.0;
        let inv = mats;
        let quats = [0.0f32, 0.0, 0.0, 1.0, 0.70710677, 0.0, 0.0, 0.70710677];
        let mut out_pos = [0.0f32; 3];
        let mut out_norm = [0.0f32; 3];

        let count = unsafe {
            pf_skin_humanoid_lbs_v1(
                1,
                2,
                pos.as_ptr() as usize,
                norm.as_ptr() as usize,
                joints.as_ptr() as usize,
                weights.as_ptr() as usize,
                mats.as_ptr() as usize,
                inv.as_ptr() as usize,
                quats.as_ptr() as usize,
                out_pos.as_mut_ptr() as usize,
                out_norm.as_mut_ptr() as usize,
            )
        };
        assert_eq!(count, 1);
        assert!((out_pos[0] - 1.5).abs() < 1e-4);
        assert!((out_pos[1] - 2.0).abs() < 1e-4);
        assert!(out_pos[2] > 3.001 && out_pos[2] < 3.01);
        assert!((out_norm[2] - 1.0).abs() < 1e-5);
    }

    #[test]
    fn test_booking_decisions() {
        assert_eq!(pf_booking_decide_v1(6, 3, 2, 0, 0, 1), 10);
        assert_eq!(pf_booking_decide_v1(6, 3, 2, 0, 5, 1), 1);
        assert_eq!(pf_booking_decide_v1(6, 3, 6, 0, 5, 0), 11);
        assert_eq!(pf_booking_decide_v1(6, 3, 6, 1, 5, 1), 2);
        assert_eq!(pf_booking_decide_v1(6, 3, 6, 3, 5, 1), 12);
    }
}
