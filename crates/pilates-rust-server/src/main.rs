//! Ultra-lightweight multi-threaded pure-Rust HTTP/1.1 REST API server for Pilates Flow Atelier.
//!
//! Routes:
//! - `GET  /api/v1/health`
//! - `GET  /api/v1/sequences`
//! - `POST /api/v1/sequences`
//! - `POST /api/v1/bookings`
//! - `POST /api/v1/bookings/cancel`
//! - `POST /api/v1/optimize/springs`
//! - `POST /api/v1/schedule/expand`

use pilates_rust_db::{
    expand_kst_weekly_schedule, minimize_spring_transitions, parse_json, JsonValue, PilatesRustDb,
    SequenceRecord,
};
use std::collections::BTreeMap;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::Path;
use std::sync::{mpsc, Arc, Mutex};
use std::thread;
use std::time::Duration;

pub fn handle_http_request(
    db: &PilatesRustDb,
    method: &str,
    raw_path: &str,
    body: &str,
) -> (u16, String) {
    if method.eq_ignore_ascii_case("OPTIONS") {
        return (204, String::new());
    }
    let path = raw_path.split('?').next().unwrap_or(raw_path);

    match (method, path) {
        ("GET", "/api/v1/health") => {
            let h = db.health();
            let mut obj = BTreeMap::new();
            obj.insert("status".into(), JsonValue::Str("ok".into()));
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
        _ => json_error(404, "not_found", "요청한 경로를 찾을 수 없습니다."),
    }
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
        400 => "Bad Request",
        404 => "Not Found",
        409 => "Conflict",
        413 => "Payload Too Large",
        _ => "Internal Server Error",
    }
}

fn serve_connection(mut stream: TcpStream, db: &PilatesRustDb) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(5)));

    let mut buf = Vec::with_capacity(4096);
    let mut chunk = [0u8; 4096];
    let mut header_end = None;
    while buf.len() < 524_288 {
        match stream.read(&mut chunk) {
            Ok(0) => break,
            Ok(n) => {
                buf.extend_from_slice(&chunk[..n]);
                if let Some(idx) = find_double_crlf(&buf) {
                    header_end = Some(idx);
                    break;
                }
            }
            Err(_) => return,
        }
    }

    let Some(h_end) = header_end else {
        return;
    };
    let Ok(header_text) = std::str::from_utf8(&buf[..h_end]) else {
        return;
    };
    let mut lines = header_text.lines();
    let Some(req_line) = lines.next() else {
        return;
    };
    let mut parts = req_line.split_whitespace();
    let method = parts.next().unwrap_or("GET").to_string();
    let path = parts.next().unwrap_or("/").to_string();

    let mut content_len = 0usize;
    for line in lines {
        if let Some((k, v)) = line.split_once(':') {
            if k.trim().eq_ignore_ascii_case("content-length") {
                content_len = v.trim().parse::<usize>().unwrap_or(0);
            }
        }
    }
    if content_len > 512_000 {
        let (_, err_body) = json_error(413, "payload_too_large", "요청 크기 제한(512KB)을 초과했습니다.");
        let _ = write_http_response(&mut stream, 413, &err_body);
        return;
    }

    let body_start = h_end + 4;
    while buf.len() < body_start + content_len {
        match stream.read(&mut chunk) {
            Ok(0) => break,
            Ok(n) => buf.extend_from_slice(&chunk[..n]),
            Err(_) => break,
        }
    }
    let body_end = (body_start + content_len).min(buf.len());
    let body_str = std::str::from_utf8(&buf[body_start..body_end]).unwrap_or("");

    let (status, resp_body) = handle_http_request(db, &method, &path, body_str);
    let _ = write_http_response(&mut stream, status, &resp_body);
}

fn find_double_crlf(buf: &[u8]) -> Option<usize> {
    buf.windows(4).position(|w| w == b"\r\n\r\n")
}

fn write_http_response(stream: &mut TcpStream, status: u16, body: &str) -> std::io::Result<()> {
    let reason = status_reason(status);
    let bytes = body.as_bytes();
    let header = format!(
        "HTTP/1.1 {status} {reason}\r\n\
         Content-Type: application/json; charset=utf-8\r\n\
         Content-Length: {}\r\n\
         Access-Control-Allow-Origin: *\r\n\
         Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n\
         Access-Control-Allow-Headers: Content-Type, X-Studio-User-Id\r\n\
         Cache-Control: no-store\r\n\
         Connection: close\r\n\r\n",
        bytes.len()
    );
    stream.write_all(header.as_bytes())?;
    if !bytes.is_empty() {
        stream.write_all(bytes)?;
    }
    stream.flush()
}

fn main() {
    let port = std::env::var("PORT").unwrap_or_else(|_| "8787".into());
    let host = std::env::var("HOST").unwrap_or_else(|_| "127.0.0.1".into());
    let wal_path = std::env::var("PILATES_RUST_WAL_PATH")
        .unwrap_or_else(|_| "/tmp/pilates-flow-atelier.wal".into());

    let db = Arc::new(
        PilatesRustDb::open(Some(Path::new(&wal_path)))
            .expect("Failed to open PilatesRustDb WAL file"),
    );

    let addr = format!("{host}:{port}");
    let listener = TcpListener::bind(&addr).expect("Failed to bind Pilates Rust API server");
    println!(
        "[pilates-rust-server] Listening on http://{addr} (WAL={wal_path}, workers=8)"
    );

    let (tx, rx) = mpsc::sync_channel::<TcpStream>(256);
    let shared_rx = Arc::new(Mutex::new(rx));
    for _ in 0..8 {
        let worker_rx = Arc::clone(&shared_rx);
        let worker_db = Arc::clone(&db);
        thread::spawn(move || loop {
            let stream = {
                let guard = worker_rx.lock().unwrap();
                guard.recv()
            };
            match stream {
                Ok(s) => serve_connection(s, &worker_db),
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
    fn test_all_http_routes_in_memory() {
        let db = PilatesRustDb::open_in_memory();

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
    }
}
