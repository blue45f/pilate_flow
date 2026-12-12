//! Cross-Network In-Memory WebRTC Signaling & ICE Relay for Pilates Flow Atelier.
//!
//! Enables zero-copy room-code pairing between a member smartphone on cellular (LTE/5G)
//! and an instructor tablet on studio Wi-Fi via Firebase Hosting `/api/v1/**`
//! -> Cloud Run `pilates-rust-server` without manual SDP copy-paste.
//!
//! Pure Rust `std` only (zero external crates). Stores transient signaling envelopes
//! (`sender-ready`, `offer`, `answer`, `ice-candidate`) strictly in memory with:
//! - Automatic TTL expiration (`900` seconds)
//! - Bounded active slot capacity (`128` slots, oldest-evicted)
//! - Bounded per-slot ring buffer (`48` envelopes) and HTTP body ceiling (`16 KiB`)
//! - Zero video frames and zero personal identifiers persisted.

use pilates_rust_db::{parse_json, JsonValue};
use std::collections::{BTreeMap, VecDeque};
use std::sync::{OnceLock, RwLock};
use std::time::{SystemTime, UNIX_EPOCH};

pub const MAX_ACTIVE_SIGNAL_SLOTS: usize = 128;
pub const MAX_MESSAGES_PER_SLOT: usize = 48;
pub const MAX_SIGNAL_BODY_BYTES: usize = 16 * 1024;
pub const SIGNAL_SLOT_TTL_SECS: u64 = 900;

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SignalingEnvelope {
    pub seq: u64,
    pub msg_type: String,
    pub sdp: String,
    pub candidate_json: String,
    pub room_code: String,
    pub station_id: String,
    pub sender_id: String,
    pub created_unix_sec: u64,
}

#[derive(Debug)]
struct SlotQueue {
    updated_unix_sec: u64,
    next_seq: u64,
    messages: VecDeque<SignalingEnvelope>,
}

impl SlotQueue {
    fn new(now_sec: u64) -> Self {
        Self {
            updated_unix_sec: now_sec,
            next_seq: 1,
            messages: VecDeque::new(),
        }
    }
}

#[derive(Default, Debug)]
pub struct WebRtcSignalingHub {
    slots: RwLock<BTreeMap<String, SlotQueue>>,
}

static GLOBAL_SIGNALING_HUB: OnceLock<WebRtcSignalingHub> = OnceLock::new();

pub fn global_signaling_hub() -> &'static WebRtcSignalingHub {
    GLOBAL_SIGNALING_HUB.get_or_init(WebRtcSignalingHub::default)
}

fn current_unix_sec() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

pub fn sanitize_room_code(raw: &str) -> Option<String> {
    let cleaned: String = raw
        .trim()
        .chars()
        .filter(|ch| ch.is_ascii_alphanumeric() || *ch == '-' || *ch == '_')
        .take(24)
        .collect();
    if cleaned.is_empty() {
        None
    } else {
        Some(cleaned)
    }
}

pub fn normalize_station_id(raw: &str) -> &'static str {
    match raw.trim() {
        "station-2" | "2" => "station-2",
        "station-3" | "3" => "station-3",
        "station-4" | "4" => "station-4",
        _ => "station-1",
    }
}

fn make_slot_key(room_code: &str, station_id: &str) -> String {
    format!("{room_code}::{station_id}")
}

fn hex_val(b: u8) -> Option<u8> {
    match b {
        b'0'..=b'9' => Some(b - b'0'),
        b'a'..=b'f' => Some(b - b'a' + 10),
        b'A'..=b'F' => Some(b - b'A' + 10),
        _ => None,
    }
}

fn percent_decode_ascii(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'+' {
            out.push(b' ');
            i += 1;
        } else if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(h), Some(l)) = (hex_val(bytes[i + 1]), hex_val(bytes[i + 2])) {
                out.push((h << 4) | l);
                i += 3;
                continue;
            }
            out.push(bytes[i]);
            i += 1;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn parse_query_params(query: &str) -> BTreeMap<String, String> {
    let mut map = BTreeMap::new();
    for pair in query.split('&') {
        if pair.is_empty() {
            continue;
        }
        let mut iter = pair.splitn(2, '=');
        let k = iter.next().unwrap_or("").trim();
        let v = iter.next().unwrap_or("").trim();
        if !k.is_empty() {
            map.insert(percent_decode_ascii(k), percent_decode_ascii(v));
        }
    }
    map
}

impl WebRtcSignalingHub {
    pub fn new() -> Self {
        Self {
            slots: RwLock::new(BTreeMap::new()),
        }
    }

    fn prune_expired_locked(slots: &mut BTreeMap<String, SlotQueue>, now_sec: u64) {
        let cutoff = now_sec.saturating_sub(SIGNAL_SLOT_TTL_SECS);
        slots.retain(|_, queue| queue.updated_unix_sec >= cutoff);

        while slots.len() >= MAX_ACTIVE_SIGNAL_SLOTS {
            let oldest_key = slots
                .iter()
                .min_by_key(|(_, q)| q.updated_unix_sec)
                .map(|(k, _)| k.clone());
            if let Some(k) = oldest_key {
                slots.remove(&k);
            } else {
                break;
            }
        }
    }

    pub fn publish_signal(
        &self,
        room_raw: &str,
        station_raw: &str,
        msg_type: &str,
        sdp: &str,
        candidate_json: &str,
        sender_id: &str,
        now_override: Option<u64>,
    ) -> Result<SignalingEnvelope, &'static str> {
        let room_code = sanitize_room_code(room_raw).ok_or("유효한 룸 코드를 입력해 주세요.")?;
        let station_id = normalize_station_id(station_raw);
        let clean_sender: String = sender_id
            .trim()
            .chars()
            .filter(|ch| ch.is_ascii_alphanumeric() || *ch == '-' || *ch == '_')
            .take(40)
            .collect();
        if clean_sender.is_empty() {
            return Err("송신 식별자(senderId)가 필요합니다.");
        }

        let valid_type = matches!(
            msg_type,
            "sender-ready" | "offer" | "answer" | "ice-candidate"
        );
        if !valid_type {
            return Err("지원하지 않는 시그널링 메시지 유형입니다.");
        }
        if (msg_type == "offer" || msg_type == "answer") && sdp.trim().is_empty() {
            return Err("SDP 본문이 비어 있습니다.");
        }
        if msg_type == "ice-candidate" && candidate_json.trim().is_empty() {
            return Err("ICE 후보 정보가 비어 있습니다.");
        }

        let now_sec = now_override.unwrap_or_else(current_unix_sec);
        let slot_key = make_slot_key(&room_code, station_id);

        let mut guard = self
            .slots
            .write()
            .map_err(|_| "시그널링 저장소 잠금 오류가 발생했습니다.")?;

        if !guard.contains_key(&slot_key) {
            Self::prune_expired_locked(&mut guard, now_sec);
        }

        let queue = guard
            .entry(slot_key)
            .or_insert_with(|| SlotQueue::new(now_sec));
        queue.updated_unix_sec = now_sec;

        if msg_type != "ice-candidate" {
            queue
                .messages
                .retain(|m| !(m.sender_id == clean_sender && m.msg_type == msg_type));
        }

        let seq = queue.next_seq;
        queue.next_seq += 1;

        let envelope = SignalingEnvelope {
            seq,
            msg_type: msg_type.to_string(),
            sdp: sdp.to_string(),
            candidate_json: candidate_json.to_string(),
            room_code,
            station_id: station_id.to_string(),
            sender_id: clean_sender,
            created_unix_sec: now_sec,
        };

        queue.messages.push_back(envelope.clone());
        while queue.messages.len() > MAX_MESSAGES_PER_SLOT {
            queue.messages.pop_front();
        }

        Ok(envelope)
    }

    pub fn poll_signals(
        &self,
        room_raw: &str,
        station_raw: &str,
        exclude_peer_id: Option<&str>,
        after_seq: u64,
        now_override: Option<u64>,
    ) -> Result<(u64, Vec<SignalingEnvelope>), &'static str> {
        let room_code = sanitize_room_code(room_raw).ok_or("유효한 룸 코드를 입력해 주세요.")?;
        let station_id = normalize_station_id(station_raw);
        let slot_key = make_slot_key(&room_code, station_id);
        let now_sec = now_override.unwrap_or_else(current_unix_sec);
        let cutoff = now_sec.saturating_sub(SIGNAL_SLOT_TTL_SECS);

        let guard = self
            .slots
            .read()
            .map_err(|_| "시그널링 저장소 읽기 오류가 발생했습니다.")?;

        let Some(queue) = guard.get(&slot_key) else {
            return Ok((after_seq, Vec::new()));
        };
        if queue.updated_unix_sec < cutoff {
            return Ok((after_seq, Vec::new()));
        }

        let excluded = exclude_peer_id.unwrap_or("").trim();
        let mut latest_seq = after_seq;
        let mut matched = Vec::new();
        for env in &queue.messages {
            if env.seq > latest_seq {
                latest_seq = env.seq;
            }
            if env.seq > after_seq && (excluded.is_empty() || env.sender_id != excluded) {
                matched.push(env.clone());
            }
        }
        Ok((latest_seq, matched))
    }

    pub fn clear_slot(&self, room_raw: &str, station_raw: &str) -> bool {
        let Some(room_code) = sanitize_room_code(room_raw) else {
            return false;
        };
        let station_id = normalize_station_id(station_raw);
        let slot_key = make_slot_key(&room_code, station_id);
        if let Ok(mut guard) = self.slots.write() {
            guard.remove(&slot_key).is_some()
        } else {
            false
        }
    }
}

fn envelope_to_json(env: &SignalingEnvelope) -> JsonValue {
    let mut obj = BTreeMap::new();
    obj.insert("seq".into(), JsonValue::Number(env.seq as f64));
    obj.insert("type".into(), JsonValue::Str(env.msg_type.clone()));
    obj.insert("sdp".into(), JsonValue::Str(env.sdp.clone()));
    obj.insert(
        "candidateJson".into(),
        JsonValue::Str(env.candidate_json.clone()),
    );
    obj.insert("roomCode".into(), JsonValue::Str(env.room_code.clone()));
    obj.insert("stationId".into(), JsonValue::Str(env.station_id.clone()));
    obj.insert("senderId".into(), JsonValue::Str(env.sender_id.clone()));
    obj.insert(
        "createdUnixSec".into(),
        JsonValue::Number(env.created_unix_sec as f64),
    );
    JsonValue::Object(obj)
}

fn signal_error(status: u16, msg: &str) -> (u16, String) {
    let mut obj = BTreeMap::new();
    obj.insert("ok".into(), JsonValue::Bool(false));
    obj.insert("error".into(), JsonValue::Str(msg.to_string()));
    (status, JsonValue::Object(obj).to_json_string())
}

pub fn handle_webrtc_signaling_http_route(
    hub: &WebRtcSignalingHub,
    method: &str,
    raw_path_and_query: &str,
    body: &str,
) -> Option<(u16, String)> {
    let (path, query) = match raw_path_and_query.split_once('?') {
        Some((p, q)) => (p, q),
        None => (raw_path_and_query, ""),
    };

    if path != "/api/v1/webrtc/signal" {
        return None;
    }

    match method {
        "POST" => {
            if body.len() > MAX_SIGNAL_BODY_BYTES {
                return Some(signal_error(
                    413,
                    "시그널링 페이로드 크기가 허용 한도(16KB)를 초과했습니다.",
                ));
            }
            let parsed = match parse_json(body) {
                Ok(v) => v,
                Err(_) => {
                    return Some(signal_error(
                        400,
                        "유효한 시그널링 JSON 요청 본문이 필요합니다.",
                    ))
                }
            };

            let room_code = parsed
                .get("roomCode")
                .and_then(|x| x.as_str())
                .unwrap_or("");
            let station_id = parsed
                .get("stationId")
                .and_then(|x| x.as_str())
                .unwrap_or("station-1");
            let msg_type = parsed.get("type").and_then(|x| x.as_str()).unwrap_or("");
            let sdp = parsed.get("sdp").and_then(|x| x.as_str()).unwrap_or("");
            let candidate_json = parsed
                .get("candidateJson")
                .and_then(|x| x.as_str())
                .unwrap_or("");
            let sender_id = parsed
                .get("senderId")
                .and_then(|x| x.as_str())
                .unwrap_or("");

            match hub.publish_signal(
                room_code,
                station_id,
                msg_type,
                sdp,
                candidate_json,
                sender_id,
                None,
            ) {
                Ok(env) => {
                    let mut out = BTreeMap::new();
                    out.insert("ok".into(), JsonValue::Bool(true));
                    out.insert("seq".into(), JsonValue::Number(env.seq as f64));
                    out.insert("envelope".into(), envelope_to_json(&env));
                    Some((200, JsonValue::Object(out).to_json_string()))
                }
                Err(msg) => Some(signal_error(400, msg)),
            }
        }
        "GET" => {
            let params = parse_query_params(query);
            let room = params.get("room").map(String::as_str).unwrap_or("");
            let station = params
                .get("station")
                .map(String::as_str)
                .unwrap_or("station-1");
            let peer_id = params.get("peerId").map(String::as_str);
            let after_seq = params
                .get("afterSeq")
                .and_then(|s| s.parse::<u64>().ok())
                .unwrap_or(0);

            match hub.poll_signals(room, station, peer_id, after_seq, None) {
                Ok((cursor_seq, list)) => {
                    let mut out = BTreeMap::new();
                    out.insert("ok".into(), JsonValue::Bool(true));
                    out.insert("latestSeq".into(), JsonValue::Number(cursor_seq as f64));
                    out.insert(
                        "messages".into(),
                        JsonValue::Array(list.iter().map(envelope_to_json).collect()),
                    );
                    Some((200, JsonValue::Object(out).to_json_string()))
                }
                Err(msg) => Some(signal_error(400, msg)),
            }
        }
        "DELETE" => {
            let params = parse_query_params(query);
            let room = params.get("room").map(String::as_str).unwrap_or("");
            let station = params
                .get("station")
                .map(String::as_str)
                .unwrap_or("station-1");
            let cleared = hub.clear_slot(room, station);
            let mut out = BTreeMap::new();
            out.insert("ok".into(), JsonValue::Bool(true));
            out.insert("cleared".into(), JsonValue::Bool(cleared));
            Some((200, JsonValue::Object(out).to_json_string()))
        }
        _ => Some(signal_error(405, "지원하지 않는 HTTP 메서드입니다.")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cross_network_offer_answer_ice_and_ttl_expiry() {
        let hub = WebRtcSignalingHub::new();

        // 1. LTE smartphone posts offer
        let post_offer = r#"{"type":"offer","sdp":"v=0-lte-offer","roomCode":"ATELIER-2","stationId":"station-2","senderId":"sender-mobile-1"}"#;
        let (st1, body1) =
            handle_webrtc_signaling_http_route(&hub, "POST", "/api/v1/webrtc/signal", post_offer)
                .expect("route matched");
        assert_eq!(st1, 200);
        let j1 = parse_json(&body1).unwrap();
        assert_eq!(j1.get("seq").and_then(|v| v.as_u32()), Some(1));

        // 2. Studio Wi-Fi tablet polls excluding its own peerId
        let (st2, body2) = handle_webrtc_signaling_http_route(
            &hub,
            "GET",
            "/api/v1/webrtc/signal?room=ATELIER-2&station=station-2&peerId=registry-tablet-1&afterSeq=0",
            "",
        )
        .expect("route matched");
        assert_eq!(st2, 200);
        assert!(body2.contains("v=0-lte-offer"));

        // 3. Sender polling with its own peerId receives 0 self-echoes
        let (_, self_poll) = handle_webrtc_signaling_http_route(
            &hub,
            "GET",
            "/api/v1/webrtc/signal?room=ATELIER-2&station=station-2&peerId=sender-mobile-1&afterSeq=0",
            "",
        )
        .expect("route matched");
        let self_json = parse_json(&self_poll).unwrap();
        assert_eq!(
            self_json
                .get("messages")
                .and_then(|v| v.as_array())
                .map(|a| a.len()),
            Some(0)
        );

        // 4. Tablet posts answer + ICE candidate
        let post_answer = r#"{"type":"answer","sdp":"v=0-wifi-answer","roomCode":"ATELIER-2","stationId":"station-2","senderId":"registry-tablet-1"}"#;
        let (st3, _) =
            handle_webrtc_signaling_http_route(&hub, "POST", "/api/v1/webrtc/signal", post_answer)
                .expect("route matched");
        assert_eq!(st3, 200);

        let post_ice = r#"{"type":"ice-candidate","candidateJson":"{\"candidate\":\"candidate:1 1 UDP 2122252543 203.0.113.9 54321 typ srflx\"}","roomCode":"ATELIER-2","stationId":"station-2","senderId":"registry-tablet-1"}"#;
        let (st_ice, _) =
            handle_webrtc_signaling_http_route(&hub, "POST", "/api/v1/webrtc/signal", post_ice)
                .expect("route matched");
        assert_eq!(st_ice, 200);

        // 5. Smartphone polls afterSeq=1 and receives both answer and ICE candidate
        let (st4, body4) = handle_webrtc_signaling_http_route(
            &hub,
            "GET",
            "/api/v1/webrtc/signal?room=ATELIER-2&station=station-2&peerId=sender-mobile-1&afterSeq=1",
            "",
        )
        .expect("route matched");
        assert_eq!(st4, 200);
        let j4 = parse_json(&body4).unwrap();
        assert_eq!(
            j4.get("messages")
                .and_then(|v| v.as_array())
                .map(|a| a.len()),
            Some(2)
        );

        // 6. TTL expiry check
        let _ = hub.publish_signal(
            "ATELIER-4",
            "station-4",
            "sender-ready",
            "",
            "",
            "sender-old",
            Some(1_000),
        );
        let (_, expired_msgs) = hub
            .poll_signals(
                "ATELIER-4",
                "station-4",
                None,
                0,
                Some(1_000 + SIGNAL_SLOT_TTL_SECS + 5),
            )
            .expect("poll ok");
        assert!(expired_msgs.is_empty());
    }
}
