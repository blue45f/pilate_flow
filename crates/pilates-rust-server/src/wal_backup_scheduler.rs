//! Periodic WAL Compaction & Cloud Storage FUSE / Persistent Volume Backup Scheduler
//! for `crates/pilates-rust-server`.
//!
//! Environment configuration:
//! - `PILATES_WAL_SNAPSHOT_DIR`         : Target persistent / Cloud Run Gen2 GCS FUSE mount path
//!                                        (default: `/tmp/pilates-wal-snapshots`, Cloud Run GCS: `/mnt/wal-archive`)
//! - `PILATES_WAL_COMPACT_INTERVAL_SEC` : Background compaction & snapshot cadence in seconds (default: `300`)
//! - `PILATES_WAL_COMPACT_MAX_BYTES`    : Immediate compaction threshold on `/tmp` WAL bytes (default: `8388608` = 8 MiB)
//! - `PILATES_WAL_SNAPSHOT_KEEP`        : Number of versioned `.pfws` archives retained (default: `12`)
//! - `PILATES_ADMIN_TOKEN`              : Optional Bearer / `X-Admin-Token` secret guarding POST snapshot/restore endpoints

use std::collections::BTreeMap;
use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

use pilates_rust_db::wal_snapshot::{
    list_wal_snapshots_in_dir, load_verified_snapshot_from_dir, now_unix_sec,
    write_wal_snapshot_to_dir, WalSnapshotMetadata,
};
use pilates_rust_db::{parse_json, JsonValue, PilatesRustDb};

#[derive(Clone, Debug)]
pub struct WalBackupConfig {
    pub active_wal_path: PathBuf,
    pub snapshot_dir: PathBuf,
    pub interval_sec: u64,
    pub max_wal_bytes_before_compact: u64,
    pub keep_snapshots: usize,
    pub admin_token: Option<String>,
}

impl WalBackupConfig {
    pub fn from_env(active_wal_path: &Path) -> Self {
        let snapshot_dir = env::var("PILATES_WAL_SNAPSHOT_DIR")
            .ok()
            .filter(|s| !s.trim().is_empty())
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from("/tmp/pilates-wal-snapshots"));

        let interval_sec = env::var("PILATES_WAL_COMPACT_INTERVAL_SEC")
            .ok()
            .and_then(|s| s.trim().parse::<u64>().ok())
            .filter(|&v| v >= 5)
            .unwrap_or(300);

        let max_wal_bytes_before_compact = env::var("PILATES_WAL_COMPACT_MAX_BYTES")
            .ok()
            .and_then(|s| s.trim().parse::<u64>().ok())
            .filter(|&v| v >= 65_536)
            .unwrap_or(8 * 1024 * 1024);

        let keep_snapshots = env::var("PILATES_WAL_SNAPSHOT_KEEP")
            .ok()
            .and_then(|s| s.trim().parse::<usize>().ok())
            .filter(|&v| v >= 1)
            .unwrap_or(12);

        let admin_token = env::var("PILATES_ADMIN_TOKEN")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());

        Self {
            active_wal_path: active_wal_path.to_path_buf(),
            snapshot_dir,
            interval_sec,
            max_wal_bytes_before_compact,
            keep_snapshots,
            admin_token,
        }
    }
}

#[derive(Clone, Debug, Default)]
pub struct WalBackupTelemetry {
    pub last_backed_up_revision: u64,
    pub last_snapshot_unix_sec: u64,
    pub last_snapshot_file: String,
    pub last_crc32_hex: String,
    pub total_snapshots_written: u64,
    pub auto_restored_on_boot: bool,
    pub last_error: Option<String>,
}

pub struct WalBackupRuntime {
    pub cfg: WalBackupConfig,
    pub telemetry: Arc<Mutex<WalBackupTelemetry>>,
}

impl WalBackupRuntime {
    pub fn new(cfg: WalBackupConfig, auto_restored_on_boot: bool) -> Self {
        let mut init = WalBackupTelemetry::default();
        init.auto_restored_on_boot = auto_restored_on_boot;
        Self {
            cfg,
            telemetry: Arc::new(Mutex::new(init)),
        }
    }
}

fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (&x, &y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

pub fn check_admin_authorized(
    cfg: &WalBackupConfig,
    auth_header: Option<&str>,
    admin_header: Option<&str>,
) -> bool {
    let Some(expected) = cfg.admin_token.as_deref() else {
        return true;
    };
    if let Some(tok) = admin_header {
        if constant_time_eq(tok.trim().as_bytes(), expected.as_bytes()) {
            return true;
        }
    }
    if let Some(bearer) = auth_header {
        if let Some(stripped) = bearer.strip_prefix("Bearer ") {
            if constant_time_eq(stripped.trim().as_bytes(), expected.as_bytes()) {
                return true;
            }
        }
    }
    false
}

/// Compacts the live WAL and writes an atomic CRC32-verified `.pfws` archive into `cfg.snapshot_dir`.
pub fn execute_compacted_snapshot_cycle(
    db: &PilatesRustDb,
    runtime: &WalBackupRuntime,
) -> Result<WalSnapshotMetadata, String> {
    let (tx_rev, compacted_bytes) = db
        .export_compacted_wal_bytes()
        .map_err(|e| format!("wal_compact_failed: {e}"))?;

    let meta = write_wal_snapshot_to_dir(
        &runtime.cfg.snapshot_dir,
        &compacted_bytes,
        tx_rev,
        runtime.cfg.keep_snapshots,
    )
    .map_err(|e| format!("snapshot_write_failed: {e}"))?;

    if let Ok(mut g) = runtime.telemetry.lock() {
        g.last_backed_up_revision = meta.tx_revision;
        g.last_snapshot_unix_sec = meta.created_unix_sec;
        g.last_snapshot_file = meta.snapshot_file.clone();
        g.last_crc32_hex = meta.crc32_hex.clone();
        g.total_snapshots_written += 1;
        g.last_error = None;
    }

    Ok(meta)
}

/// Verifies `latest.pfws` (or `snapshot_file`) and atomically restores `PilatesRustDb` + on-disk WAL.
pub fn execute_verified_restore(
    db: &PilatesRustDb,
    runtime: &WalBackupRuntime,
    snapshot_file: Option<&str>,
) -> Result<(u64, usize), String> {
    let decoded = load_verified_snapshot_from_dir(&runtime.cfg.snapshot_dir, snapshot_file)
        .map_err(|e| format!("snapshot_verify_failed: {e}"))?;

    let snap = db
        .replace_from_verified_wal_bytes(&decoded.wal_frames_bytes)
        .map_err(|e| format!("wal_restore_failed: {e}"))?;

    if let Ok(mut g) = runtime.telemetry.lock() {
        g.last_backed_up_revision = snap.tx_revision;
        g.last_error = None;
    }

    Ok((snap.tx_revision, decoded.verified_inner_frames))
}

/// Spawns the periodic background WAL compaction & Cloud Storage volume snapshot worker thread.
pub fn spawn_periodic_wal_snapshot_worker(
    db: Arc<PilatesRustDb>,
    runtime: Arc<WalBackupRuntime>,
) {
    thread::spawn(move || {
        let tick = Duration::from_secs(runtime.cfg.interval_sec.clamp(5, 30));
        let mut last_attempt_sec = now_unix_sec();

        loop {
            thread::sleep(tick);
            let now_sec = now_unix_sec();
            let wal_len = fs::metadata(&runtime.cfg.active_wal_path)
                .map(|m| m.len())
                .unwrap_or(0);
            let cur_rev = db.health().tx_revision;
            let last_rev = runtime
                .telemetry
                .lock()
                .map(|g| g.last_backed_up_revision)
                .unwrap_or(0);

            let size_exceeded = wal_len >= runtime.cfg.max_wal_bytes_before_compact;
            let interval_elapsed =
                now_sec.saturating_sub(last_attempt_sec) >= runtime.cfg.interval_sec;

            if (size_exceeded || interval_elapsed) && (cur_rev > last_rev || size_exceeded) {
                last_attempt_sec = now_sec;
                if let Err(err) = execute_compacted_snapshot_cycle(&db, &runtime) {
                    if let Ok(mut g) = runtime.telemetry.lock() {
                        g.last_error = Some(err);
                    }
                }
            }
        }
    });
}

/// Handles `/api/v1/wal/status`, `/api/v1/wal/snapshot`, and `/api/v1/wal/restore`.
pub fn handle_wal_admin_http_route(
    db: &PilatesRustDb,
    runtime: &WalBackupRuntime,
    method: &str,
    path: &str,
    body: &str,
    auth_header: Option<&str>,
    admin_header: Option<&str>,
) -> Option<(u16, String)> {
    match (method, path) {
        ("GET", "/api/v1/wal/status") => {
            let h = db.health();
            let wal_bytes = fs::metadata(&runtime.cfg.active_wal_path)
                .map(|m| m.len())
                .unwrap_or(0);
            let archives = list_wal_snapshots_in_dir(&runtime.cfg.snapshot_dir).unwrap_or_default();
            let g = runtime
                .telemetry
                .lock()
                .map(|x| x.clone())
                .unwrap_or_default();

            let mut obj = BTreeMap::new();
            obj.insert("ok".into(), JsonValue::Bool(true));
            obj.insert("txRevision".into(), JsonValue::Number(h.tx_revision as f64));
            obj.insert("walFrames".into(), JsonValue::Number(h.wal_frames as f64));
            obj.insert("walBytes".into(), JsonValue::Number(wal_bytes as f64));
            obj.insert(
                "snapshotDir".into(),
                JsonValue::Str(runtime.cfg.snapshot_dir.display().to_string()),
            );
            obj.insert(
                "intervalSec".into(),
                JsonValue::Number(runtime.cfg.interval_sec as f64),
            );
            obj.insert(
                "retainedCount".into(),
                JsonValue::Number(archives.len() as f64),
            );
            obj.insert(
                "lastBackedUpRevision".into(),
                JsonValue::Number(g.last_backed_up_revision as f64),
            );
            obj.insert(
                "lastSnapshotFile".into(),
                JsonValue::Str(g.last_snapshot_file),
            );
            obj.insert("lastCrc32Hex".into(), JsonValue::Str(g.last_crc32_hex));
            obj.insert(
                "totalSnapshotsWritten".into(),
                JsonValue::Number(g.total_snapshots_written as f64),
            );
            obj.insert(
                "autoRestoredOnBoot".into(),
                JsonValue::Bool(g.auto_restored_on_boot),
            );
            Some((200, JsonValue::Object(obj).to_json_string()))
        }
        ("POST", "/api/v1/wal/snapshot") => {
            if !check_admin_authorized(&runtime.cfg, auth_header, admin_header) {
                return Some((
                    401,
                    r#"{"error":"unauthorized","message":"관리자 인증 토큰이 필요합니다."}"#.into(),
                ));
            }
            match execute_compacted_snapshot_cycle(db, runtime) {
                Ok(meta) => {
                    let mut obj = BTreeMap::new();
                    obj.insert("ok".into(), JsonValue::Bool(true));
                    obj.insert("snapshotFile".into(), JsonValue::Str(meta.snapshot_file));
                    obj.insert(
                        "txRevision".into(),
                        JsonValue::Number(meta.tx_revision as f64),
                    );
                    obj.insert(
                        "walPayloadBytes".into(),
                        JsonValue::Number(meta.wal_payload_bytes as f64),
                    );
                    obj.insert(
                        "envelopeBytes".into(),
                        JsonValue::Number(meta.envelope_bytes as f64),
                    );
                    obj.insert(
                        "framesAfter".into(),
                        JsonValue::Number(meta.frames_after as f64),
                    );
                    obj.insert("crc32Hex".into(), JsonValue::Str(meta.crc32_hex));
                    obj.insert(
                        "retainedSnapshots".into(),
                        JsonValue::Number(meta.retained_snapshots as f64),
                    );
                    Some((200, JsonValue::Object(obj).to_json_string()))
                }
                Err(msg) => Some((
                    500,
                    format!(r#"{{"error":"snapshot_failed","message":"{msg}"}}"#),
                )),
            }
        }
        ("POST", "/api/v1/wal/restore") => {
            if !check_admin_authorized(&runtime.cfg, auth_header, admin_header) {
                return Some((
                    401,
                    r#"{"error":"unauthorized","message":"관리자 인증 토큰이 필요합니다."}"#.into(),
                ));
            }
            let requested_file = if body.trim().is_empty() {
                None
            } else {
                match parse_json(body) {
                    Ok(v) => v
                        .get("snapshotFile")
                        .and_then(|x| x.as_str())
                        .map(String::from),
                    Err(e) => {
                        return Some((
                            400,
                            format!(r#"{{"error":"invalid_json","message":"{e}"}}"#),
                        ));
                    }
                }
            };
            match execute_verified_restore(db, runtime, requested_file.as_deref()) {
                Ok((rev, frames)) => {
                    let h = db.health();
                    let mut obj = BTreeMap::new();
                    obj.insert("ok".into(), JsonValue::Bool(true));
                    obj.insert("restoredRevision".into(), JsonValue::Number(rev as f64));
                    obj.insert("restoredFrames".into(), JsonValue::Number(frames as f64));
                    obj.insert(
                        "sequenceCount".into(),
                        JsonValue::Number(h.sequence_count as f64),
                    );
                    obj.insert(
                        "bookingCount".into(),
                        JsonValue::Number(h.booking_count as f64),
                    );
                    Some((200, JsonValue::Object(obj).to_json_string()))
                }
                Err(msg) => Some((
                    400,
                    format!(r#"{{"error":"restore_failed","message":"{msg}"}}"#),
                )),
            }
        }
        _ => None,
    }
}
