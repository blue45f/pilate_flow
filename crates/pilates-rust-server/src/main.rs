//! Ultra-lightweight multi-threaded pure-Rust HTTP/1.1 REST API server for Pilates Flow Atelier.
//!
//! Cloud Run & Firebase Hosting `/api/v1/**` Rewrite Ready:
//! - Auto-detects Google Cloud Run (`K_SERVICE` environment variable) and binds `0.0.0.0:${PORT:-8080}`
//!   while defaulting to `127.0.0.1:8787` for local studio development.
//! - Emits `Cache-Control: private, no-store, max-age=0` and `CDN-Cache-Control: no-store` so Firebase
//!   Hosting Fastly CDN never caches dynamic `/api/v1/**` responses.
//!
//! Routes:
//! - `GET|HEAD /healthz`
//! - `GET|HEAD /api/v1/ready`
//! - `GET|HEAD /api/v1/health`
//! - `GET      /api/v1/sequences`
//! - `POST     /api/v1/sequences`
//! - `POST     /api/v1/bookings`
//! - `POST     /api/v1/bookings/cancel`
//! - `POST     /api/v1/optimize/springs`
//! - `POST     /api/v1/schedule/expand`
//! - `GET|POST|DELETE /api/v1/webrtc/signal`

pub mod wal_backup_scheduler;
pub mod webrtc_signaling;

use pilates_rust_db::biomechanics_grid::{InMemoryBiomechanicsGrid, SequenceBoostCandidate};
use pilates_rust_db::fast_query_index::RevisionMemoCache;
use pilates_rust_db::wal_snapshot::restore_latest_snapshot_if_wal_empty;
use pilates_rust_db::{
    expand_kst_weekly_schedule, minimize_spring_transitions, parse_json, JsonValue, PilatesRustDb,
    SequenceRecord,
};
use std::collections::BTreeMap;
use std::fs::OpenOptions;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::{mpsc, Arc, Mutex, OnceLock};

pub fn global_biomechanics_grid() -> &'static InMemoryBiomechanicsGrid {
    static GRID: OnceLock<InMemoryBiomechanicsGrid> = OnceLock::new();
    GRID.get_or_init(InMemoryBiomechanicsGrid::new)
}
use std::thread;
use std::time::Duration;
use wal_backup_scheduler::{
    handle_wal_admin_http_route, spawn_periodic_wal_snapshot_worker, WalBackupConfig,
    WalBackupRuntime,
};

pub const MAX_BODY_BYTES: usize = 262_144; // 256 KiB hard ceiling for Cloud Run memory safety
pub const DEFAULT_WAL_PATH: &str = "/tmp/pilates-flow-atelier.wal";

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ServerBindConfig {
    pub host: String,
    pub port: u16,
    pub wal_path: PathBuf,
    pub is_cloud_run: bool,
}

impl ServerBindConfig {
    pub fn bind_addr(&self) -> String {
        format!("{}:{}", self.host, self.port)
    }
}

/// Resolves bind host, port, and WAL path from environment variables with Cloud Run `K_SERVICE` awareness.
pub fn resolve_server_bind_config(
    k_service: Option<&str>,
    host_env: Option<&str>,
    port_env: Option<&str>,
    wal_env: Option<&str>,
) -> ServerBindConfig {
    let is_cloud_run = k_service.map(|v| !v.trim().is_empty()).unwrap_or(false);

    let host = host_env
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(String::from)
        .unwrap_or_else(|| {
            if is_cloud_run {
                "0.0.0.0".into()
            } else {
                "127.0.0.1".into()
            }
        });

    let default_port = if is_cloud_run { 8080u16 } else { 8787u16 };
    let port = port_env
        .and_then(|s| s.trim().parse::<u16>().ok())
        .filter(|&p| p > 0)
        .unwrap_or(default_port);

    let wal_path = wal_env
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(DEFAULT_WAL_PATH));

    ServerBindConfig {
        host,
        port,
        wal_path,
        is_cloud_run,
    }
}

pub fn verify_wal_writable(wal_path: &Path) -> Result<(), String> {
    if let Some(parent) = wal_path.parent() {
        if !parent.as_os_str().is_empty() && !parent.exists() {
            std::fs::create_dir_all(parent)
                .map_err(|e| format!("wal parent dir create failed: {e}"))?;
        }
    }
    OpenOptions::new()
        .create(true)
        .append(true)
        .open(wal_path)
        .map(|_| ())
        .map_err(|e| format!("wal open failed ({}): {e}", wal_path.display()))
}

pub fn handle_http_request(
    db: &PilatesRustDb,
    method: &str,
    raw_path: &str,
    body: &str,
) -> (u16, String) {
    if method.eq_ignore_ascii_case("OPTIONS") {
        return (204, String::new());
    }
    let normalized_method = if method.eq_ignore_ascii_case("HEAD") {
        "GET"
    } else {
        method
    };
    if let Some(sig_res) = webrtc_signaling::handle_webrtc_signaling_http_route(
        webrtc_signaling::global_signaling_hub(),
        normalized_method,
        raw_path,
        body,
    ) {
        return sig_res;
    }
    let path = raw_path.split('?').next().unwrap_or(raw_path);

    match (normalized_method, path) {
        ("GET", "/healthz") => {
            let mut obj = BTreeMap::new();
            obj.insert("ok".into(), JsonValue::Bool(true));
            obj.insert("status".into(), JsonValue::Str("live".into()));
            obj.insert(
                "engine".into(),
                JsonValue::Str("pilates-rust-wal-mvcc".into()),
            );
            (200, JsonValue::Object(obj).to_json_string())
        }
        ("GET", "/api/v1/ready") => {
            let h = db.health();
            let mut obj = BTreeMap::new();
            obj.insert("ok".into(), JsonValue::Bool(true));
            obj.insert("status".into(), JsonValue::Str("ready".into()));
            obj.insert("service".into(), JsonValue::Str("pilates-rust-server".into()));
            obj.insert(
                "engine".into(),
                JsonValue::Str("pilates-rust-wal-mvcc".into()),
            );
            obj.insert(
                "txRevision".into(),
                JsonValue::Number(h.tx_revision as f64),
            );
            obj.insert("walFrames".into(), JsonValue::Number(h.wal_frames as f64));
            (200, JsonValue::Object(obj).to_json_string())
        }
        ("GET", "/api/v1/health") => {
            let h = db.health();
            let mut obj = BTreeMap::new();
            obj.insert("ok".into(), JsonValue::Bool(true));
            obj.insert("status".into(), JsonValue::Str("ok".into()));
            obj.insert("service".into(), JsonValue::Str("pilates-rust-server".into()));
            obj.insert(
                "engine".into(),
                JsonValue::Str("pilates-rust-wal-mvcc".into()),
            );
            obj.insert(
                "txRevision".into(),
                JsonValue::Number(h.tx_revision as f64),
            );
            obj.insert("walFrames".into(), JsonValue::Number(h.wal_frames as f64));
            obj.insert(
                "sequenceCount".into(),
                JsonValue::Number(h.sequence_count as f64),
            );
            obj.insert(
                "sessionCount".into(),
                JsonValue::Number(h.session_count as f64),
            );
            obj.insert(
                "bookingCount".into(),
                JsonValue::Number(h.booking_count as f64),
            );
            (200, JsonValue::Object(obj).to_json_string())
        }
        ("GET", "/api/v1/sequences") => {
            let items: Vec<JsonValue> = db
                .list_sequences()
                .into_iter()
                .map(|s| s.to_json())
                .collect();
            let mut obj = BTreeMap::new();
            obj.insert("items".into(), JsonValue::Array(items));
            (200, JsonValue::Object(obj).to_json_string())
        }
        ("POST", "/api/v1/sequences") => {
            let parsed = match parse_json(body) {
                Ok(v) => v,
                Err(e) => return json_error(400, "invalid_json", &e),
            };
            let seq = match SequenceRecord::from_json(&parsed) {
                Ok(s) => s,
                Err(e) => return json_error(400, "invalid_sequence", &e),
            };
            match db.put_sequence(seq) {
                Ok(saved) => (200, saved.to_json().to_json_string()),
                Err(e) => json_error(500, "wal_error", &e.to_string()),
            }
        }
        ("POST", "/api/v1/bookings") => {
            let parsed = match parse_json(body) {
                Ok(v) => v,
                Err(e) => return json_error(400, "invalid_json", &e),
            };
            let session_id = parsed
                .get("sessionId")
                .and_then(|x| x.as_str())
                .unwrap_or("sess-reformer-morning");
            let member_alias = parsed
                .get("memberAlias")
                .and_then(|x| x.as_str())
                .unwrap_or("2번 기구 오전반");
            let pass_id = parsed
                .get("passId")
                .and_then(|x| x.as_str())
                .unwrap_or("pass-atelier-demo");
            let spot_id = parsed
                .get("spotId")
                .and_then(|x| x.as_str())
                .map(String::from);
            let allow_waitlist = parsed
                .get("allowWaitlist")
                .and_then(|x| x.as_bool())
                .unwrap_or(true);
            let idempotency_key = parsed
                .get("idempotencyKey")
                .and_then(|x| x.as_str())
                .map(String::from);

            match db.book_session(
                session_id,
                member_alias,
                pass_id,
                spot_id,
                allow_waitlist,
                idempotency_key,
            ) {
                Ok(record) => (200, record.to_json().to_json_string()),
                Err(msg) => json_error(409, "booking_rejected", &msg),
            }
        }
        ("POST", "/api/v1/bookings/cancel") => {
            let parsed = match parse_json(body) {
                Ok(v) => v,
                Err(e) => return json_error(400, "invalid_json", &e),
            };
            let Some(booking_id) = parsed.get("bookingId").and_then(|x| x.as_str()) else {
                return json_error(400, "missing_booking_id", "bookingId가 필요합니다.");
            };
            let late_forfeit = parsed
                .get("lateForfeit")
                .and_then(|x| x.as_bool())
                .unwrap_or(false);
            match db.cancel_booking(booking_id, late_forfeit) {
                Ok((cancelled, promoted)) => {
                    let mut obj = BTreeMap::new();
                    obj.insert("cancelled".into(), cancelled.to_json());
                    obj.insert(
                        "promoted".into(),
                        match promoted {
                            Some(p) => p.to_json(),
                            None => JsonValue::Null,
                        },
                    );
                    (200, JsonValue::Object(obj).to_json_string())
                }
                Err(msg) => json_error(404, "cancel_failed", &msg),
            }
        }
        ("POST", "/api/v1/optimize/springs") => {
            let parsed = match parse_json(body) {
                Ok(v) => v,
                Err(e) => return json_error(400, "invalid_json", &e),
            };
            let springs: Vec<String> = parsed
                .get("springs")
                .and_then(|x| x.as_array())
                .map(|arr| {
                    arr.iter()
                        .filter_map(|v| v.as_str().map(String::from))
                        .collect()
                })
                .unwrap_or_default();
            let (order, before, after) = minimize_spring_transitions(&springs);
            let mut obj = BTreeMap::new();
            obj.insert(
                "order".into(),
                JsonValue::Array(
                    order
                        .into_iter()
                        .map(|i| JsonValue::Number(i as f64))
                        .collect(),
                ),
            );
            obj.insert(
                "beforeTransitions".into(),
                JsonValue::Number(before as f64),
            );
            obj.insert("afterTransitions".into(), JsonValue::Number(after as f64));
            (200, JsonValue::Object(obj).to_json_string())
        }
        ("POST", "/api/v1/schedule/expand") => {
            let parsed = match parse_json(body) {
                Ok(v) => v,
                Err(e) => return json_error(400, "invalid_json", &e),
            };
            let start_date = parsed
                .get("startDate")
                .and_then(|x| x.as_str())
                .unwrap_or("2026-12-12");
            let days = parsed.get("days").and_then(|x| x.as_u32()).unwrap_or(28);
            let mask = parsed
                .get("weekdaysMask")
                .and_then(|x| x.as_u32())
                .unwrap_or(0b0010_1010) as u8;
            let dates = expand_kst_weekly_schedule(start_date, days, mask);
            let mut obj = BTreeMap::new();
            obj.insert(
                "dates".into(),
                JsonValue::Array(dates.into_iter().map(JsonValue::Str).collect()),
            );
            (200, JsonValue::Object(obj).to_json_string())
        }
        ("GET", "/api/v1/grid/telemetry") => {
            let snap = global_biomechanics_grid().telemetry();
            (200, snap.to_json().to_json_string())
        }
        ("POST", "/api/v1/grid/boost-analyze") => {
            let parsed = match parse_json(body) {
                Ok(v) => v,
                Err(e) => return json_error(400, "invalid_json", &e),
            };
            let grid = global_biomechanics_grid();
            if let Some(arr) = parsed.get("candidates").and_then(|v| v.as_array()) {
                let batch: Vec<SequenceBoostCandidate> =
                    arr.iter().map(SequenceBoostCandidate::from_json).collect();
                let evaluated = grid.evaluate_batch_parallel(&batch);
                let items: Vec<JsonValue> = evaluated
                    .into_iter()
                    .map(|(rep, hit)| rep.to_json(hit))
                    .collect();
                let mut obj = BTreeMap::new();
                obj.insert("ok".into(), JsonValue::Bool(true));
                obj.insert(
                    "engine".into(),
                    JsonValue::Str("pilates-rust-simd-inmemory-grid".into()),
                );
                obj.insert("items".into(), JsonValue::Array(items));
                obj.insert("telemetry".into(), grid.telemetry().to_json());
                (200, JsonValue::Object(obj).to_json_string())
            } else {
                let candidate = SequenceBoostCandidate::from_json(&parsed);
                let (report, hit) = grid.evaluate_one(&candidate);
                let mut obj = BTreeMap::new();
                obj.insert("ok".into(), JsonValue::Bool(true));
                obj.insert(
                    "engine".into(),
                    JsonValue::Str("pilates-rust-simd-inmemory-grid".into()),
                );
                obj.insert("report".into(), report.to_json(hit));
                obj.insert("telemetry".into(), grid.telemetry().to_json());
                (200, JsonValue::Object(obj).to_json_string())
            }
        }
        _ => json_error(404, "not_found", "요청한 경로를 찾을 수 없습니다."),
    }
}

pub fn handle_http_request_with_wal_backup(
    db: &PilatesRustDb,
    backup_runtime: Option<&WalBackupRuntime>,
    method: &str,
    raw_path: &str,
    body: &str,
    auth_header: Option<&str>,
    admin_header: Option<&str>,
) -> (u16, String) {
    if method.eq_ignore_ascii_case("OPTIONS") {
        return (204, String::new());
    }
    let normalized_method = if method.eq_ignore_ascii_case("HEAD") {
        "GET"
    } else {
        method
    };
    let path = raw_path.split('?').next().unwrap_or(raw_path);

    if let Some(rt) = backup_runtime {
        if let Some(res) =
            handle_wal_admin_http_route(db, rt, normalized_method, path, body, auth_header, admin_header)
        {
            return res;
        }
    }
    handle_http_request(db, method, raw_path, body)
}

fn json_error(status: u16, code: &str, message: &str) -> (u16, String) {
    let mut obj = BTreeMap::new();
    obj.insert("error".into(), JsonValue::Str(code.to_string()));
    obj.insert("message".into(), JsonValue::Str(message.to_string()));
    (status, JsonValue::Object(obj).to_json_string())
}

fn status_reason(code: u16) -> &'static str {
    match code {
        200 => "OK",
        204 => "No Content",
        304 => "Not Modified",
        400 => "Bad Request",
        401 => "Unauthorized",
        404 => "Not Found",
        405 => "Method Not Allowed",
        409 => "Conflict",
        413 => "Payload Too Large",
        503 => "Service Unavailable",
        _ => "Internal Server Error",
    }
}

fn serve_connection(
    mut stream: TcpStream,
    db: &PilatesRustDb,
    backup_runtime: &WalBackupRuntime,
    seq_memo: &RevisionMemoCache,
) {
    let _ = stream.set_nodelay(true);
    let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(10)));

    let mut carry_buf = Vec::with_capacity(4096);
    let mut chunk = [0u8; 4096];

    for req_idx in 0..32usize {
        let mut header_end = find_double_crlf(&carry_buf);
        while header_end.is_none() && carry_buf.len() < MAX_BODY_BYTES + 16_384 {
            match stream.read(&mut chunk) {
                Ok(0) => return,
                Ok(n) => {
                    carry_buf.extend_from_slice(&chunk[..n]);
                    header_end = find_double_crlf(&carry_buf);
                }
                Err(_) => return,
            }
        }

        let Some(h_end) = header_end else {
            return;
        };
        let Ok(header_text) = std::str::from_utf8(&carry_buf[..h_end]) else {
            return;
        };
        let mut lines = header_text.lines();
        let Some(req_line) = lines.next() else {
            return;
        };
        let mut parts = req_line.split_whitespace();
        let method = parts.next().unwrap_or("GET").to_string();
        let path = parts.next().unwrap_or("/").to_string();
        let http_ver = parts.next().unwrap_or("HTTP/1.1").to_string();
        let head_only = method.eq_ignore_ascii_case("HEAD");

        let mut content_len = 0usize;
        let mut auth_hdr: Option<String> = None;
        let mut admin_hdr: Option<String> = None;
        let mut if_none_match: Option<String> = None;
        let mut conn_hdr: Option<String> = None;
        for line in lines {
            if let Some((k, v)) = line.split_once(':') {
                let key = k.trim();
                if key.eq_ignore_ascii_case("content-length") {
                    content_len = v.trim().parse::<usize>().unwrap_or(0);
                } else if key.eq_ignore_ascii_case("authorization") {
                    auth_hdr = Some(v.trim().to_string());
                } else if key.eq_ignore_ascii_case("x-admin-token")
                    || key.eq_ignore_ascii_case("x-pilates-admin-token")
                {
                    admin_hdr = Some(v.trim().to_string());
                } else if key.eq_ignore_ascii_case("if-none-match") {
                    if_none_match = Some(v.trim().to_string());
                } else if key.eq_ignore_ascii_case("connection") {
                    conn_hdr = Some(v.trim().to_ascii_lowercase());
                }
            }
        }
        if content_len > MAX_BODY_BYTES {
            let (_, err_body) = json_error(
                413,
                "payload_too_large",
                "요청 크기 제한(256KB)을 초과했습니다.",
            );
            let _ = write_http_response(&mut stream, 413, &err_body, head_only, false, None);
            return;
        }

        let body_start = h_end + 4;
        let frame_end = body_start + content_len;
        while carry_buf.len() < frame_end {
            match stream.read(&mut chunk) {
                Ok(0) => break,
                Ok(n) => carry_buf.extend_from_slice(&chunk[..n]),
                Err(_) => return,
            }
        }
        let body_end = frame_end.min(carry_buf.len());
        let body_str = std::str::from_utf8(&carry_buf[body_start..body_end]).unwrap_or("");

        let wants_close = conn_hdr.as_deref() == Some("close")
            || (http_ver.eq_ignore_ascii_case("HTTP/1.0")
                && conn_hdr.as_deref() != Some("keep-alive"));
        let keep_alive = !wants_close && (req_idx + 1 < 32);

        let clean_path = path.split('?').next().unwrap_or(&path);
        let is_seq_get = (method.eq_ignore_ascii_case("GET") || head_only)
            && clean_path == "/api/v1/sequences";

        let (status, resp_body, etag_opt): (u16, String, Option<String>) = if is_seq_get {
            let rev = db.health().tx_revision;
            let memo = seq_memo.get_or_compute("/api/v1/sequences", rev, || {
                handle_http_request(db, "GET", "/api/v1/sequences", "").1
            });
            let etag = memo.etag.to_string();
            if if_none_match
                .as_deref()
                .map(|inm| seq_memo.matches_if_none_match("/api/v1/sequences", rev, inm))
                .unwrap_or(false)
            {
                (304, String::new(), Some(etag))
            } else {
                (200, memo.json_body.to_string(), Some(etag))
            }
        } else {
            let (st, b) = handle_http_request_with_wal_backup(
                db,
                Some(backup_runtime),
                &method,
                &path,
                body_str,
                auth_hdr.as_deref(),
                admin_hdr.as_deref(),
            );
            (st, b, None)
        };

        if write_http_response(
            &mut stream,
            status,
            &resp_body,
            head_only,
            keep_alive,
            etag_opt.as_deref(),
        )
        .is_err()
        {
            return;
        }
        if !keep_alive {
            return;
        }
        carry_buf.drain(..body_end);
    }
}

fn find_double_crlf(buf: &[u8]) -> Option<usize> {
    buf.windows(4).position(|w| w == b"\r\n\r\n")
}

fn write_http_response(
    stream: &mut TcpStream,
    status: u16,
    body: &str,
    head_only: bool,
    keep_alive: bool,
    etag: Option<&str>,
) -> std::io::Result<()> {
    let reason = status_reason(status);
    let bytes = if status == 304 || status == 204 {
        &[][..]
    } else {
        body.as_bytes()
    };
    let conn_line = if keep_alive {
        "Connection: keep-alive\r\nKeep-Alive: timeout=5, max=32\r\n"
    } else {
        "Connection: close\r\n"
    };
    let etag_line = match etag {
        Some(tag) => format!("ETag: {tag}\r\n"),
        None => String::new(),
    };
    let header = format!(
        "HTTP/1.1 {status} {reason}\r\n\
         Content-Type: application/json; charset=utf-8\r\n\
         Content-Length: {}\r\n\
         Access-Control-Allow-Origin: *\r\n\
         Access-Control-Allow-Methods: GET, HEAD, POST, DELETE, OPTIONS\r\n\
         Access-Control-Allow-Headers: Content-Type, Authorization, X-Studio-User-Id, X-Request-Id, X-Pilates-Admin-Token, If-None-Match\r\n\
         Cache-Control: private, no-store, max-age=0\r\n\
         CDN-Cache-Control: no-store\r\n\
         Vary: Origin, Authorization, Cookie\r\n\
         X-Content-Type-Options: nosniff\r\n\
         {etag_line}\
         {conn_line}\r\n",
        bytes.len()
    );
    stream.write_all(header.as_bytes())?;
    if !head_only && !bytes.is_empty() {
        stream.write_all(bytes)?;
    }
    stream.flush()
}

fn main() {
    let k_service = std::env::var("K_SERVICE").ok();
    let host_env = std::env::var("HOST").ok();
    let port_env = std::env::var("PORT").ok();
    let wal_env = std::env::var("PILATES_RUST_WAL_PATH")
        .ok()
        .or_else(|| std::env::var("WAL_PATH").ok());

    let cfg = resolve_server_bind_config(
        k_service.as_deref(),
        host_env.as_deref(),
        port_env.as_deref(),
        wal_env.as_deref(),
    );

    let backup_cfg = WalBackupConfig::from_env(&cfg.wal_path);
    let auto_restored = match restore_latest_snapshot_if_wal_empty(&cfg.wal_path, &backup_cfg.snapshot_dir) {
        Ok(Some(snap)) => {
            println!(
                "[pilates-rust-server] Auto-restored cold-start WAL from snapshot (rev={}, frames={})",
                snap.tx_revision, snap.verified_inner_frames
            );
            true
        }
        _ => false,
    };

    verify_wal_writable(&cfg.wal_path).expect("WAL path is not writable");

    let db = Arc::new(
        PilatesRustDb::open(Some(cfg.wal_path.as_path()))
            .expect("Failed to open PilatesRustDb WAL file"),
    );
    let backup_runtime = Arc::new(WalBackupRuntime::new(backup_cfg, auto_restored));
    let seq_memo = Arc::new(RevisionMemoCache::new());
    spawn_periodic_wal_snapshot_worker(Arc::clone(&db), Arc::clone(&backup_runtime));

    let addr = cfg.bind_addr();
    let listener = TcpListener::bind(&addr).expect("Failed to bind Pilates Rust API server");
    println!(
        "[pilates-rust-server] Listening on http://{addr} (cloud_run={}, WAL={}, snapshot_dir={}, workers=8, keep_alive=true)",
        cfg.is_cloud_run,
        cfg.wal_path.display(),
        backup_runtime.cfg.snapshot_dir.display()
    );

    let (tx, rx) = mpsc::sync_channel::<TcpStream>(256);
    let shared_rx = Arc::new(Mutex::new(rx));
    for _ in 0..8 {
        let worker_rx = Arc::clone(&shared_rx);
        let worker_db = Arc::clone(&db);
        let worker_backup = Arc::clone(&backup_runtime);
        let worker_memo = Arc::clone(&seq_memo);
        thread::spawn(move || loop {
            let stream = {
                let guard = worker_rx.lock().unwrap();
                guard.recv()
            };
            match stream {
                Ok(s) => serve_connection(s, &worker_db, &worker_backup, &worker_memo),
                Err(_) => break,
            }
        });
    }

    for incoming in listener.incoming().flatten() {
        let _ = tx.send(incoming);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cloud_run_bind_config_auto_detection() {
        let local = resolve_server_bind_config(None, None, None, None);
        assert!(!local.is_cloud_run);
        assert_eq!(local.host, "127.0.0.1");
        assert_eq!(local.port, 8787);
        assert_eq!(local.wal_path, PathBuf::from(DEFAULT_WAL_PATH));

        let cloud_run = resolve_server_bind_config(Some("pilates-rust-server"), None, None, None);
        assert!(cloud_run.is_cloud_run);
        assert_eq!(cloud_run.host, "0.0.0.0");
        assert_eq!(cloud_run.port, 8080);

        let cloud_custom_port = resolve_server_bind_config(
            Some("pilates-rust-server"),
            None,
            Some("9090"),
            Some("/tmp/custom.wal"),
        );
        assert_eq!(cloud_custom_port.bind_addr(), "0.0.0.0:9090");
        assert_eq!(cloud_custom_port.wal_path, PathBuf::from("/tmp/custom.wal"));
    }

    #[test]
    fn test_wal_snapshot_and_restore_http_routes() {
        let tmp_dir = std::env::temp_dir().join(format!("pf-srv-wal-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&tmp_dir);
        let wal_file = tmp_dir.join("live.wal");
        let snap_dir = tmp_dir.join("archive");

        let db = PilatesRustDb::open(Some(&wal_file)).unwrap();
        let rt = WalBackupRuntime::new(
            WalBackupConfig {
                active_wal_path: wal_file.clone(),
                snapshot_dir: snap_dir.clone(),
                interval_sec: 300,
                max_wal_bytes_before_compact: 8 * 1024 * 1024,
                keep_snapshots: 5,
                admin_token: Some("studio-secret".into()),
            },
            false,
        );

        let _ = handle_http_request_with_wal_backup(
            &db,
            Some(&rt),
            "POST",
            "/api/v1/sequences",
            r#"{"id":"seq-persist","title":"아카이브 검증 50분","apparatus":"reformer","targetMinutes":50,"stepIds":["e1"],"springs":["2R"]}"#, 
            None,
            None,
        );

        // Unauthorized snapshot attempt -> 401
        let (st_unauth, _) = handle_http_request_with_wal_backup(
            &db,
            Some(&rt),
            "POST",
            "/api/v1/wal/snapshot",
            "",
            None,
            None,
        );
        assert_eq!(st_unauth, 401);

        // Authorized snapshot -> 200
        let (st_snap, snap_body) = handle_http_request_with_wal_backup(
            &db,
            Some(&rt),
            "POST",
            "/api/v1/wal/snapshot",
            "",
            Some("Bearer studio-secret"),
            None,
        );
        assert_eq!(st_snap, 200);
        let snap_json = parse_json(&snap_body).unwrap();
        assert_eq!(snap_json.get("ok").and_then(|v| v.as_bool()), Some(true));

        // Delete sequence, then restore from snapshot -> sequence comes right back!
        let _ = db.delete_sequence("seq-persist").unwrap();
        assert!(db.list_sequences().is_empty());

        let (st_rest, _) = handle_http_request_with_wal_backup(
            &db,
            Some(&rt),
            "POST",
            "/api/v1/wal/restore",
            "",
            None,
            Some("studio-secret"),
        );
        assert_eq!(st_rest, 200);
        assert_eq!(db.list_sequences().len(), 1);

        let (st_status, status_body) = handle_http_request_with_wal_backup(
            &db,
            Some(&rt),
            "GET",
            "/api/v1/wal/status",
            "",
            None,
            None,
        );
        assert_eq!(st_status, 200);
        let status_json = parse_json(&status_body).unwrap();
        assert_eq!(status_json.get("totalSnapshotsWritten").and_then(|v| v.as_u32()), Some(1));

        let _ = std::fs::remove_dir_all(&tmp_dir);
    }

    #[test]
    fn test_all_http_routes_and_cloud_run_probes_in_memory() {
        let db = PilatesRustDb::open_in_memory();

        let (st_live, live_body) = handle_http_request(&db, "GET", "/healthz", "");
        assert_eq!(st_live, 200);
        let live_json = parse_json(&live_body).unwrap();
        assert_eq!(live_json.get("status").and_then(|v| v.as_str()), Some("live"));

        let (st_ready, ready_body) = handle_http_request(&db, "GET", "/api/v1/ready", "");
        assert_eq!(st_ready, 200);
        let ready_json = parse_json(&ready_body).unwrap();
        assert_eq!(
            ready_json.get("status").and_then(|v| v.as_str()),
            Some("ready")
        );

        let (st_head, head_body) = handle_http_request(&db, "HEAD", "/api/v1/health", "");
        assert_eq!(st_head, 200);
        assert!(!head_body.is_empty());

        let (st_opt, opt_empty) = handle_http_request(&db, "OPTIONS", "/api/v1/sequences", "");
        assert_eq!(st_opt, 204);
        assert!(opt_empty.is_empty());

        let (st, health_body) = handle_http_request(&db, "GET", "/api/v1/health", "");
        assert_eq!(st, 200);
        let h = parse_json(&health_body).unwrap();
        assert_eq!(
            h.get("engine").and_then(|v| v.as_str()),
            Some("pilates-rust-wal-mvcc")
        );

        let (st, seq_body) = handle_http_request(
            &db,
            "POST",
            "/api/v1/sequences",
            r#"{"id":"seq-fast","title":"초경량 리포머 50분","apparatus":"reformer","targetMinutes":50,"stepIds":["a","b"],"springs":["2R","1R"]}"#,
        );
        assert_eq!(st, 200);
        let seq_json = parse_json(&seq_body).unwrap();
        assert_eq!(seq_json.get("id").and_then(|v| v.as_str()), Some("seq-fast"));

        let (st, list_body) = handle_http_request(&db, "GET", "/api/v1/sequences", "");
        assert_eq!(st, 200);
        let list_json = parse_json(&list_body).unwrap();
        assert_eq!(
            list_json
                .get("items")
                .and_then(|v| v.as_array())
                .map(|a| a.len()),
            Some(1)
        );

        let (st, bk_body) = handle_http_request(
            &db,
            "POST",
            "/api/v1/bookings",
            r#"{"sessionId":"sess-reformer-morning","memberAlias":"2번 기구 오전반","passId":"pass-atelier-demo","spotId":"reformer-2","idempotencyKey":"idem-http-1"}"#,
        );
        assert_eq!(st, 200);
        let bk_json = parse_json(&bk_body).unwrap();
        let booking_id = bk_json
            .get("bookingId")
            .and_then(|v| v.as_str())
            .unwrap()
            .to_string();

        let (st, cancel_body) = handle_http_request(
            &db,
            "POST",
            "/api/v1/bookings/cancel",
            &format!(r#"{{"bookingId":"{booking_id}","lateForfeit":false}}"#),
        );
        assert_eq!(st, 200);
        let cancel_json = parse_json(&cancel_body).unwrap();
        assert_eq!(
            cancel_json
                .get("cancelled")
                .and_then(|c| c.get("status"))
                .and_then(|v| v.as_str()),
            Some("cancelled")
        );

        let (st, opt_body) = handle_http_request(
            &db,
            "POST",
            "/api/v1/optimize/springs",
            r#"{"springs":["1R 1B","2R","1R 1B","2R","1B"]}"#,
        );
        assert_eq!(st, 200);
        let opt_json = parse_json(&opt_body).unwrap();
        assert_eq!(
            opt_json.get("afterTransitions").and_then(|v| v.as_u32()),
            Some(2)
        );

        let (st_grid, grid_body) = handle_http_request(
            &db,
            "POST",
            "/api/v1/grid/boost-analyze",
            r#"{"id":"seq-boost-1","apparatus":"reformer","targetMinutes":50,"stepIds":["footwork","swan","mermaid","twist","breath"],"springs":["2R","1R 1B","2R","1R 1B","1B"]}"#,
        );
        assert_eq!(st_grid, 200);
        let grid_json = parse_json(&grid_body).unwrap();
        assert_eq!(grid_json.get("ok").and_then(|v| v.as_bool()), Some(true));
        assert!(
            grid_json
                .get("report")
                .and_then(|r| r.get("ultraQualityScore"))
                .and_then(|v| v.as_u32())
                .unwrap_or(0)
                >= 70
        );

        let (st_tel, tel_body) = handle_http_request(&db, "GET", "/api/v1/grid/telemetry", "");
        assert_eq!(st_tel, 200);
        let tel_json = parse_json(&tel_body).unwrap();
        assert_eq!(tel_json.get("shardCount").and_then(|v| v.as_u32()), Some(16));
    }
}
