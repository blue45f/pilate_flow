//! 16-Shard Lock-Striped Zero-Copy In-Memory Biomechanics Data Grid &
//! Multi-Threaded Vectorized Sequence Quality Boost Scorer for `pilates-rust-db`.
//!
//! Pure Rust `std`-only implementation (`#![forbid(unsafe_code)]`, zero external crates):
//! - 16 independent `RwLock` hash shards keyed by 64-bit FNV-1a sequence fingerprint
//!   for sub-microsecond concurrent read/write throughput without global lock contention.
//! - Scoped OS worker thread pool (`std::thread::scope`) with 4-lane vectorized `f32`
//!   accumulators scoring spinal multi-plane balance, spring harmonic smoothness,
//!   bilateral flow continuity, and Forme-optimal transition reduction in parallel.

#![forbid(unsafe_code)]

use crate::{minimize_spring_transitions, JsonValue};
use std::collections::{BTreeMap, HashMap};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, RwLock};

pub const GRID_SHARD_COUNT: usize = 16;
const FNV1A_OFFSET: u64 = 0xcbf2_9ce4_8422_2325;
const FNV1A_PRIME: u64 = 0x0100_0000_01b3;

#[derive(Debug, Clone, PartialEq)]
pub struct SequenceBoostCandidate {
    pub sequence_id: String,
    pub apparatus: String,
    pub target_minutes: u32,
    pub step_ids: Vec<String>,
    pub springs: Vec<String>,
    /// Packed 4-plane weights per step (`[flexion, extension, lateral, rotation]`), optional.
    pub plane_weights: Vec<[f32; 4]>,
}

impl SequenceBoostCandidate {
    pub fn from_json(v: &JsonValue) -> Self {
        let sequence_id = v
            .get("id")
            .or_else(|| v.get("sequenceId"))
            .and_then(|x| x.as_str())
            .unwrap_or("seq-live-boost")
            .to_string();
        let apparatus = v
            .get("apparatus")
            .and_then(|x| x.as_str())
            .unwrap_or("reformer")
            .to_string();
        let target_minutes = v.get("targetMinutes").and_then(|x| x.as_u32()).unwrap_or(50);
        let step_ids: Vec<String> = v
            .get("stepIds")
            .and_then(|x| x.as_array())
            .map(|arr| {
                arr.iter()
                    .filter_map(|item| item.as_str().map(String::from))
                    .collect()
            })
            .unwrap_or_default();
        let springs: Vec<String> = v
            .get("springs")
            .and_then(|x| x.as_array())
            .map(|arr| {
                arr.iter()
                    .filter_map(|item| item.as_str().map(String::from))
                    .collect()
            })
            .unwrap_or_default();

        let plane_weights: Vec<[f32; 4]> = v
            .get("planeWeights")
            .and_then(|x| x.as_array())
            .map(|arr| {
                arr.iter()
                    .map(|row| {
                        if let Some(cols) = row.as_array() {
                            let f = |idx: usize| -> f32 {
                                match cols.get(idx) {
                                    Some(JsonValue::Number(n)) => *n as f32,
                                    _ => 0.0,
                                }
                            };
                            [f(0), f(1), f(2), f(3)]
                        } else {
                            [0.25, 0.25, 0.25, 0.25]
                        }
                    })
                    .collect()
            })
            .unwrap_or_default();

        Self {
            sequence_id,
            apparatus,
            target_minutes,
            step_ids,
            springs,
            plane_weights,
        }
    }

    pub fn fingerprint_fnv1a(&self) -> u64 {
        let mut h = FNV1A_OFFSET;
        let feed = |hash: &mut u64, bytes: &[u8]| {
            for &b in bytes {
                *hash ^= b as u64;
                *hash = hash.wrapping_mul(FNV1A_PRIME);
            }
            *hash ^= 0xff;
            *hash = hash.wrapping_mul(FNV1A_PRIME);
        };
        feed(&mut h, self.sequence_id.as_bytes());
        feed(&mut h, self.apparatus.as_bytes());
        feed(&mut h, &self.target_minutes.to_le_bytes());
        for s in &self.step_ids {
            feed(&mut h, s.as_bytes());
        }
        for sp in &self.springs {
            feed(&mut h, sp.as_bytes());
        }
        for pw in &self.plane_weights {
            for lane in pw {
                feed(&mut h, &lane.to_bits().to_le_bytes());
            }
        }
        h
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct BiomechanicsBoostReport {
    pub sequence_id: String,
    pub fingerprint_hex: String,
    pub ultra_quality_score: f32,
    pub spinal_plane_balance_score: f32,
    pub spring_harmonic_smoothness_score: f32,
    pub flow_continuity_score: f32,
    pub peak_estimated_force_newtons: f32,
    pub before_transitions: usize,
    pub after_transitions: usize,
    pub recommended_order: Vec<usize>,
    pub recommendation_ko: String,
}

impl BiomechanicsBoostReport {
    pub fn to_json(&self, cache_hit: bool) -> JsonValue {
        let mut obj = BTreeMap::new();
        obj.insert(
            "sequenceId".into(),
            JsonValue::Str(self.sequence_id.clone()),
        );
        obj.insert(
            "fingerprintHex".into(),
            JsonValue::Str(self.fingerprint_hex.clone()),
        );
        obj.insert("cacheHit".into(), JsonValue::Bool(cache_hit));
        obj.insert(
            "ultraQualityScore".into(),
            JsonValue::Number((self.ultra_quality_score as f64 * 10.0).round() / 10.0),
        );
        obj.insert(
            "spinalPlaneBalanceScore".into(),
            JsonValue::Number((self.spinal_plane_balance_score as f64 * 10.0).round() / 10.0),
        );
        obj.insert(
            "springHarmonicSmoothnessScore".into(),
            JsonValue::Number(
                (self.spring_harmonic_smoothness_score as f64 * 10.0).round() / 10.0,
            ),
        );
        obj.insert(
            "flowContinuityScore".into(),
            JsonValue::Number((self.flow_continuity_score as f64 * 10.0).round() / 10.0),
        );
        obj.insert(
            "peakEstimatedForceNewtons".into(),
            JsonValue::Number((self.peak_estimated_force_newtons as f64 * 10.0).round() / 10.0),
        );
        obj.insert(
            "beforeTransitions".into(),
            JsonValue::Number(self.before_transitions as f64),
        );
        obj.insert(
            "afterTransitions".into(),
            JsonValue::Number(self.after_transitions as f64),
        );
        obj.insert(
            "recommendedOrder".into(),
            JsonValue::Array(
                self.recommended_order
                    .iter()
                    .map(|&idx| JsonValue::Number(idx as f64))
                    .collect(),
            ),
        );
        obj.insert(
            "recommendationKo".into(),
            JsonValue::Str(self.recommendation_ko.clone()),
        );
        JsonValue::Object(obj)
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GridTelemetrySnapshot {
    pub shard_count: usize,
    pub cached_entries: usize,
    pub cache_hits: u64,
    pub cache_misses: u64,
    pub batch_evaluations: u64,
    pub parallel_worker_threads: usize,
}

impl GridTelemetrySnapshot {
    pub fn to_json(&self) -> JsonValue {
        let mut obj = BTreeMap::new();
        obj.insert("ok".into(), JsonValue::Bool(true));
        obj.insert(
            "engine".into(),
            JsonValue::Str("pilates-rust-simd-inmemory-grid".into()),
        );
        obj.insert(
            "shardCount".into(),
            JsonValue::Number(self.shard_count as f64),
        );
        obj.insert(
            "cachedEntries".into(),
            JsonValue::Number(self.cached_entries as f64),
        );
        obj.insert(
            "cacheHits".into(),
            JsonValue::Number(self.cache_hits as f64),
        );
        obj.insert(
            "cacheMisses".into(),
            JsonValue::Number(self.cache_misses as f64),
        );
        obj.insert(
            "batchEvaluations".into(),
            JsonValue::Number(self.batch_evaluations as f64),
        );
        obj.insert(
            "parallelWorkerThreads".into(),
            JsonValue::Number(self.parallel_worker_threads as f64),
        );
        JsonValue::Object(obj)
    }
}

#[inline]
fn estimate_spring_force_newtons(token: &str) -> f32 {
    let norm = token.trim().to_ascii_uppercase();
    if norm.is_empty() || norm == "BODYWEIGHT" || norm == "NONE" {
        return 45.0;
    }
    let mut force = 0.0f32;
    let chars: Vec<char> = norm.chars().collect();
    let mut idx = 0usize;
    while idx < chars.len() {
        if chars[idx].is_ascii_digit() {
            let count = (chars[idx] as u8 - b'0') as f32;
            let color = chars.get(idx + 1).copied().unwrap_or('R');
            let unit = match color {
                'Y' => 42.0,
                'B' => 76.0,
                'G' => 118.0,
                _ => 148.0, // Red heavy coil
            };
            force += count * unit;
            idx += 2;
        } else {
            idx += 1;
        }
    }
    if force <= 0.0 {
        135.0
    } else {
        force
    }
}

/// 4-lane vectorized `f32` plane accumulator synthesized deterministically from step IDs when explicit weights are omitted.
#[inline]
fn synthesize_step_plane_lane(step_id: &str, step_idx: usize) -> [f32; 4] {
    let lower = step_id.to_ascii_lowercase();
    let mut lane = [0.15f32, 0.15f32, 0.15f32, 0.15f32];
    if lower.contains("swan") || lower.contains("ext") || lower.contains("pull") || lower.contains("swimming") {
        lane[1] += 0.75;
    } else if lower.contains("mermaid") || lower.contains("side") || lower.contains("lateral") {
        lane[2] += 0.75;
    } else if lower.contains("twist") || lower.contains("rot") || lower.contains("saw") || lower.contains("criss") {
        lane[3] += 0.75;
    } else {
        lane[(step_idx) & 3] += 0.65;
        lane[0] += 0.25;
    }
    lane
}

pub fn score_single_candidate_simd(candidate: &SequenceBoostCandidate) -> BiomechanicsBoostReport {
    let fp = candidate.fingerprint_fnv1a();
    let fp_hex = format!("{fp:016x}");
    let step_len = candidate.step_ids.len().max(candidate.springs.len()).max(1);

    // 4-wide contiguous SIMD-friendly lane accumulation over spinal planes
    let mut acc = [0.0f32; 4];
    for i in 0..step_len {
        let lane = candidate
            .plane_weights
            .get(i)
            .copied()
            .unwrap_or_else(|| {
                let sid = candidate
                    .step_ids
                    .get(i)
                    .map(String::as_str)
                    .unwrap_or("neutral-flow");
                synthesize_step_plane_lane(sid, i)
            });
        acc[0] += lane[0];
        acc[1] += lane[1];
        acc[2] += lane[2];
        acc[3] += lane[3];
    }

    let sum_planes = (acc[0] + acc[1] + acc[2] + acc[3]).max(1e-4);
    let ideal = 0.25f32;
    let d0 = (acc[0] / sum_planes - ideal).abs();
    let d1 = (acc[1] / sum_planes - ideal).abs();
    let d2 = (acc[2] / sum_planes - ideal).abs();
    let d3 = (acc[3] / sum_planes - ideal).abs();
    let l1_imbalance = d0 + d1 + d2 + d3; // 0.0 (perfect 4-plane balance) .. 1.5
    let spinal_plane_balance_score = (100.0 - l1_imbalance * 46.0).clamp(48.0, 100.0);

    // Spring harmonic smoothness & Forme transition minimization
    let (recommended_order, before_transitions, after_transitions) =
        minimize_spring_transitions(&candidate.springs);

    let mut peak_force = 45.0f32;
    let mut jerk_accum = 0.0f32;
    let mut prev_force: Option<f32> = None;
    for sp in &candidate.springs {
        let f = estimate_spring_force_newtons(sp);
        if f > peak_force {
            peak_force = f;
        }
        if let Some(pf) = prev_force {
            jerk_accum += (f - pf).abs();
        }
        prev_force = Some(f);
    }

    let avg_jerk = if candidate.springs.len() > 1 {
        jerk_accum / ((candidate.springs.len() - 1) as f32)
    } else {
        0.0
    };
    let transition_ratio = if step_len > 1 {
        (before_transitions as f32) / ((step_len - 1) as f32)
    } else {
        0.0
    };
    let spring_harmonic_smoothness_score =
        (100.0 - transition_ratio * 24.0 - (avg_jerk / 22.0)).clamp(45.0, 100.0);

    let target_steps_ideal = ((candidate.target_minutes as f32) / 5.0).max(4.0);
    let pacing_delta = ((step_len as f32) - target_steps_ideal).abs() / target_steps_ideal;
    let flow_continuity_score = (100.0 - pacing_delta * 26.0).clamp(54.0, 100.0);

    let ultra_quality_score = (spinal_plane_balance_score * 0.38
        + spring_harmonic_smoothness_score * 0.36
        + flow_continuity_score * 0.26)
        .clamp(0.0, 100.0);

    let saved = before_transitions.saturating_sub(after_transitions);
    let recommendation_ko = if saved > 0 {
        format!(
            "스프링 전환을 {}회에서 {}회로 {}회 줄일 수 있는 추천 순서가 준비되었습니다. 다평면 척추 움직임 균형 {:.0}점으로 안정적인 흐름입니다.",
            before_transitions, after_transitions, saved, spinal_plane_balance_score
        )
    } else {
        format!(
            "현재 기구·스프링 전환 동선이 이미 최소 수준({}회)으로 최적화되어 있으며 다평면 움직임 균형은 {:.0}점입니다.",
            before_transitions, spinal_plane_balance_score
        )
    };

    BiomechanicsBoostReport {
        sequence_id: candidate.sequence_id.clone(),
        fingerprint_hex: fp_hex,
        ultra_quality_score,
        spinal_plane_balance_score,
        spring_harmonic_smoothness_score,
        flow_continuity_score,
        peak_estimated_force_newtons: peak_force,
        before_transitions,
        after_transitions,
        recommended_order,
        recommendation_ko,
    }
}

pub struct InMemoryBiomechanicsGrid {
    shards: [RwLock<HashMap<u64, Arc<BiomechanicsBoostReport>>>; GRID_SHARD_COUNT],
    hits: AtomicU64,
    misses: AtomicU64,
    batch_evaluations: AtomicU64,
}

impl Default for InMemoryBiomechanicsGrid {
    fn default() -> Self {
        Self::new()
    }
}

impl InMemoryBiomechanicsGrid {
    pub fn new() -> Self {
        Self {
            shards: std::array::from_fn(|_| RwLock::new(HashMap::with_capacity(64))),
            hits: AtomicU64::new(0),
            misses: AtomicU64::new(0),
            batch_evaluations: AtomicU64::new(0),
        }
    }

    #[inline]
    fn worker_budget() -> usize {
        std::thread::available_parallelism()
            .map(|n| n.get().clamp(1, 8))
            .unwrap_or(4)
    }

    pub fn evaluate_one(&self, candidate: &SequenceBoostCandidate) -> (Arc<BiomechanicsBoostReport>, bool) {
        let fp = candidate.fingerprint_fnv1a();
        let shard_idx = (fp as usize) & (GRID_SHARD_COUNT - 1);
        if let Ok(guard) = self.shards[shard_idx].read() {
            if let Some(existing) = guard.get(&fp) {
                self.hits.fetch_add(1, Ordering::Relaxed);
                return (Arc::clone(existing), true);
            }
        }
        self.misses.fetch_add(1, Ordering::Relaxed);
        let computed = Arc::new(score_single_candidate_simd(candidate));
        if let Ok(mut guard) = self.shards[shard_idx].write() {
            guard.insert(fp, Arc::clone(&computed));
        }
        (computed, false)
    }

    /// Evaluates a batch of candidate sequences concurrently across scoped OS worker threads.
    pub fn evaluate_batch_parallel(
        &self,
        candidates: &[SequenceBoostCandidate],
    ) -> Vec<(Arc<BiomechanicsBoostReport>, bool)> {
        self.batch_evaluations.fetch_add(1, Ordering::Relaxed);
        if candidates.is_empty() {
            return Vec::new();
        }
        if candidates.len() == 1 {
            return vec![self.evaluate_one(&candidates[0])];
        }

        let workers = Self::worker_budget().min(candidates.len());
        let chunk_size = candidates.len().div_ceil(workers);
        let mut results = Vec::with_capacity(candidates.len());

        std::thread::scope(|scope| {
            let mut handles = Vec::with_capacity(workers);
            for chunk in candidates.chunks(chunk_size) {
                handles.push(scope.spawn(move || {
                    chunk
                        .iter()
                        .map(|cand| self.evaluate_one(cand))
                        .collect::<Vec<_>>()
                }));
            }
            for handle in handles {
                if let Ok(part) = handle.join() {
                    results.extend(part);
                }
            }
        });

        results
    }

    pub fn telemetry(&self) -> GridTelemetrySnapshot {
        let mut cached_entries = 0usize;
        for shard in &self.shards {
            if let Ok(guard) = shard.read() {
                cached_entries += guard.len();
            }
        }
        GridTelemetrySnapshot {
            shard_count: GRID_SHARD_COUNT,
            cached_entries,
            cache_hits: self.hits.load(Ordering::Relaxed),
            cache_misses: self.misses.load(Ordering::Relaxed),
            batch_evaluations: self.batch_evaluations.load(Ordering::Relaxed),
            parallel_worker_threads: Self::worker_budget(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parallel_inmemory_grid_scoring_and_lock_striped_cache_hits() {
        let grid = InMemoryBiomechanicsGrid::new();
        let candidates: Vec<SequenceBoostCandidate> = (0..12)
            .map(|idx| SequenceBoostCandidate {
                sequence_id: format!("seq-grid-{idx}"),
                apparatus: "reformer".into(),
                target_minutes: 50,
                step_ids: vec![
                    "footwork-warmup".into(),
                    "swan-ext".into(),
                    "mermaid-side".into(),
                    "spine-twist-rot".into(),
                    "cooldown-breath".into(),
                ],
                springs: vec![
                    "2R".into(),
                    "1R 1B".into(),
                    "2R".into(),
                    "1R 1B".into(),
                    "1B".into(),
                ],
                plane_weights: Vec::new(),
            })
            .collect();

        let first_pass = grid.evaluate_batch_parallel(&candidates);
        assert_eq!(first_pass.len(), 12);
        for (report, hit) in &first_pass {
            assert!(!hit);
            assert!(report.ultra_quality_score >= 70.0);
            assert!(report.after_transitions < report.before_transitions);
            assert!(report.peak_estimated_force_newtons >= 290.0);
        }

        // Second pass must hit the 16-shard lock-striped cache 100%
        let second_pass = grid.evaluate_batch_parallel(&candidates);
        for (_, hit) in &second_pass {
            assert!(*hit);
        }

        let snap = grid.telemetry();
        assert_eq!(snap.shard_count, 16);
        assert_eq!(snap.cached_entries, 12);
        assert_eq!(snap.cache_hits, 12);
        assert_eq!(snap.cache_misses, 12);
    }
}
