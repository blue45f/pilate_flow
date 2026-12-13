//! Pure-Rust Embedded ACID Write-Ahead Log (WAL) + MVCC Database Engine for Pilates Flow Atelier.
//!
//! Zero external crate bloat:
//! - Crash-safe binary WAL (`PFWL` magic header, monotonic 64-bit MVCC `tx_id`, IEEE 802.3 CRC32 verification,
//!   automatic torn-frame truncation on recovery, and `compact_wal()` checkpointing).
//! - Ordered `BTreeMap` domain indexes (`SequenceRecord`, `MembershipPass`, `SessionSlot`, `BookingRecord`).
//! - ACID `book_session` (idempotency deduplication, pass expiry/pause guard, same-day overlap prevention,
//!   seat capacity vs waitlist auto-assignment) & `cancel_booking` (credit restoration + atomic Waitlist #1 auto-promotion).
//! - Forme-style spring transition minimizer & KST Gregorian recurrence expander.
//! - Built-in RFC-8259 JSON parser and serializer.

pub mod biomechanics_grid;
pub mod fast_query_index;
pub mod wal_snapshot;

use std::collections::BTreeMap;
use std::fs::{self, File, OpenOptions};
use std::io::{self, Read, Seek, SeekFrom, Write};
use std::path::{Path, PathBuf};
use std::sync::RwLock;

pub const WAL_MAGIC: [u8; 4] = *b"PFWL";
pub const WAL_VERSION: u8 = 1;
const WAL_HEADER_BYTES: usize = 22; // 4B magic + 1B ver + 1B op + 8B tx_id + 4B len + 4B crc32

#[repr(u8)]
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WalOp {
    PutSequence = 1,
    DeleteSequence = 2,
    UpsertMembership = 3,
    UpsertSession = 4,
    UpsertBooking = 5,
}

impl WalOp {
    fn from_u8(v: u8) -> Option<Self> {
        match v {
            1 => Some(Self::PutSequence),
            2 => Some(Self::DeleteSequence),
            3 => Some(Self::UpsertMembership),
            4 => Some(Self::UpsertSession),
            5 => Some(Self::UpsertBooking),
            _ => None,
        }
    }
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

pub fn crc32_ieee(bytes: &[u8]) -> u32 {
    let mut crc = 0xFFFF_FFFFu32;
    for &b in bytes {
        let idx = ((crc ^ (b as u32)) & 0xFF) as usize;
        crc = (crc >> 8) ^ CRC32_TABLE[idx];
    }
    !crc
}

// ============================================================================
// MINIMAL RFC-8259 PURE-RUST JSON CODEC
// ============================================================================

#[derive(Debug, Clone, PartialEq)]
pub enum JsonValue {
    Null,
    Bool(bool),
    Number(f64),
    Str(String),
    Array(Vec<JsonValue>),
    Object(BTreeMap<String, JsonValue>),
}

impl JsonValue {
    pub fn as_str(&self) -> Option<&str> {
        match self {
            JsonValue::Str(s) => Some(s.as_str()),
            _ => None,
        }
    }

    pub fn as_u64(&self) -> Option<u64> {
        match self {
            JsonValue::Number(n) if *n >= 0.0 => Some(*n as u64),
            _ => None,
        }
    }

    pub fn as_u32(&self) -> Option<u32> {
        self.as_u64().map(|v| v as u32)
    }

    pub fn as_bool(&self) -> Option<bool> {
        match self {
            JsonValue::Bool(b) => Some(*b),
            _ => None,
        }
    }

    pub fn as_array(&self) -> Option<&[JsonValue]> {
        match self {
            JsonValue::Array(a) => Some(a.as_slice()),
            _ => None,
        }
    }

    pub fn as_object(&self) -> Option<&BTreeMap<String, JsonValue>> {
        match self {
            JsonValue::Object(o) => Some(o),
            _ => None,
        }
    }

    pub fn get(&self, key: &str) -> Option<&JsonValue> {
        self.as_object().and_then(|o| o.get(key))
    }

    pub fn to_json_string(&self) -> String {
        let mut out = String::with_capacity(128);
        self.write_to(&mut out);
        out
    }

    fn write_to(&self, out: &mut String) {
        match self {
            JsonValue::Null => out.push_str("null"),
            JsonValue::Bool(b) => out.push_str(if *b { "true" } else { "false" }),
            JsonValue::Number(n) => {
                if n.is_finite() {
                    if n.fract() == 0.0 && n.abs() < 9_007_199_254_740_991.0 {
                        out.push_str(&(*n as i64).to_string());
                    } else {
                        out.push_str(&n.to_string());
                    }
                } else {
                    out.push_str("null");
                }
            }
            JsonValue::Str(s) => write_escaped_str(out, s),
            JsonValue::Array(items) => {
                out.push('[');
                for (i, item) in items.iter().enumerate() {
                    if i > 0 {
                        out.push(',');
                    }
                    item.write_to(out);
                }
                out.push(']');
            }
            JsonValue::Object(map) => {
                out.push('{');
                for (i, (k, v)) in map.iter().enumerate() {
                    if i > 0 {
                        out.push(',');
                    }
                    write_escaped_str(out, k);
                    out.push(':');
                    v.write_to(out);
                }
                out.push('}');
            }
        }
    }
}

fn write_escaped_str(out: &mut String, s: &str) {
    out.push('"');
    for ch in s.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => {
                let code = c as u32;
                out.push_str(&format!("\\u{code:04x}"));
            }
            c => out.push(c),
        }
    }
    out.push('"');
}

pub fn parse_json(input: &str) -> Result<JsonValue, String> {
    let bytes = input.as_bytes();
    let mut pos = 0usize;
    skip_ws(bytes, &mut pos);
    let val = parse_value(bytes, &mut pos)?;
    skip_ws(bytes, &mut pos);
    if pos != bytes.len() {
        return Err(format!("Unexpected trailing characters at byte {pos}"));
    }
    Ok(val)
}

fn skip_ws(b: &[u8], pos: &mut usize) {
    while *pos < b.len() && matches!(b[*pos], b' ' | b'\t' | b'\r' | b'\n') {
        *pos += 1;
    }
}

fn parse_value(b: &[u8], pos: &mut usize) -> Result<JsonValue, String> {
    skip_ws(b, pos);
    if *pos >= b.len() {
        return Err("Unexpected end of JSON".to_string());
    }
    match b[*pos] {
        b'n' => {
            if b.get(*pos..*pos + 4) == Some(b"null") {
                *pos += 4;
                Ok(JsonValue::Null)
            } else {
                Err("Invalid null literal".to_string())
            }
        }
        b't' => {
            if b.get(*pos..*pos + 4) == Some(b"true") {
                *pos += 4;
                Ok(JsonValue::Bool(true))
            } else {
                Err("Invalid true literal".to_string())
            }
        }
        b'f' => {
            if b.get(*pos..*pos + 5) == Some(b"false") {
                *pos += 5;
                Ok(JsonValue::Bool(false))
            } else {
                Err("Invalid false literal".to_string())
            }
        }
        b'"' => parse_string(b, pos).map(JsonValue::Str),
        b'[' => parse_array(b, pos),
        b'{' => parse_object(b, pos),
        b'-' | b'0'..=b'9' => parse_number(b, pos),
        other => Err(format!("Unexpected JSON token '{}'", other as char)),
    }
}

fn parse_string(b: &[u8], pos: &mut usize) -> Result<String, String> {
    if b.get(*pos) != Some(&b'"') {
        return Err("Expected '\"'".to_string());
    }
    *pos += 1;
    let mut out = String::new();
    while *pos < b.len() {
        let ch = b[*pos];
        if ch == b'"' {
            *pos += 1;
            return Ok(out);
        }
        if ch == b'\\' {
            *pos += 1;
            if *pos >= b.len() {
                return Err("Unterminated escape".to_string());
            }
            match b[*pos] {
                b'"' => out.push('"'),
                b'\\' => out.push('\\'),
                b'/' => out.push('/'),
                b'b' => out.push('\u{0008}'),
                b'f' => out.push('\u{000C}'),
                b'n' => out.push('\n'),
                b'r' => out.push('\r'),
                b't' => out.push('\t'),
                b'u' => {
                    let hex_slice = b
                        .get(*pos + 1..*pos + 5)
                        .ok_or_else(|| "Incomplete \\uXXXX escape".to_string())?;
                    let hex_str = std::str::from_utf8(hex_slice)
                        .map_err(|_| "Invalid hex digits".to_string())?;
                    let code = u32::from_str_radix(hex_str, 16)
                        .map_err(|_| "Invalid \\uXXXX hex".to_string())?;
                    if let Some(c) = char::from_u32(code) {
                        out.push(c);
                    }
                    *pos += 4;
                }
                other => return Err(format!("Unsupported escape \\{}", other as char)),
            }
            *pos += 1;
        } else {
            let start = *pos;
            *pos += 1;
            while *pos < b.len() && b[*pos] != b'"' && b[*pos] != b'\\' {
                *pos += 1;
            }
            let chunk = std::str::from_utf8(&b[start..*pos])
                .map_err(|_| "Invalid UTF-8 in JSON string".to_string())?;
            out.push_str(chunk);
        }
    }
    Err("Unterminated JSON string".to_string())
}

fn parse_number(b: &[u8], pos: &mut usize) -> Result<JsonValue, String> {
    let start = *pos;
    if b.get(*pos) == Some(&b'-') {
        *pos += 1;
    }
    while *pos < b.len() && matches!(b[*pos], b'0'..=b'9' | b'.' | b'e' | b'E' | b'+' | b'-') {
        *pos += 1;
    }
    let slice = std::str::from_utf8(&b[start..*pos]).map_err(|_| "Invalid number".to_string())?;
    let num = slice
        .parse::<f64>()
        .map_err(|_| format!("Failed to parse JSON number '{slice}'"))?;
    Ok(JsonValue::Number(num))
}

fn parse_array(b: &[u8], pos: &mut usize) -> Result<JsonValue, String> {
    *pos += 1;
    skip_ws(b, pos);
    let mut items = Vec::new();
    if b.get(*pos) == Some(&b']') {
        *pos += 1;
        return Ok(JsonValue::Array(items));
    }
    loop {
        items.push(parse_value(b, pos)?);
        skip_ws(b, pos);
        match b.get(*pos) {
            Some(&b',') => {
                *pos += 1;
            }
            Some(&b']') => {
                *pos += 1;
                return Ok(JsonValue::Array(items));
            }
            _ => return Err("Expected ',' or ']' in array".to_string()),
        }
    }
}

fn parse_object(b: &[u8], pos: &mut usize) -> Result<JsonValue, String> {
    *pos += 1;
    skip_ws(b, pos);
    let mut map = BTreeMap::new();
    if b.get(*pos) == Some(&b'}') {
        *pos += 1;
        return Ok(JsonValue::Object(map));
    }
    loop {
        skip_ws(b, pos);
        let key = parse_string(b, pos)?;
        skip_ws(b, pos);
        if b.get(*pos) != Some(&b':') {
            return Err("Expected ':' in object".to_string());
        }
        *pos += 1;
        let val = parse_value(b, pos)?;
        map.insert(key, val);
        skip_ws(b, pos);
        match b.get(*pos) {
            Some(&b',') => {
                *pos += 1;
            }
            Some(&b'}') => {
                *pos += 1;
                return Ok(JsonValue::Object(map));
            }
            _ => return Err("Expected ',' or '}' in object".to_string()),
        }
    }
}

// ============================================================================
// DOMAIN MODELS & SERIALIZATION
// ============================================================================

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SequenceRecord {
    pub id: String,
    pub title: String,
    pub apparatus: String,
    pub target_minutes: u32,
    pub step_ids: Vec<String>,
    pub springs: Vec<String>,
    pub revision: u64,
}

impl SequenceRecord {
    pub fn to_json(&self) -> JsonValue {
        let mut obj = BTreeMap::new();
        obj.insert("id".into(), JsonValue::Str(self.id.clone()));
        obj.insert("title".into(), JsonValue::Str(self.title.clone()));
        obj.insert("apparatus".into(), JsonValue::Str(self.apparatus.clone()));
        obj.insert(
            "targetMinutes".into(),
            JsonValue::Number(self.target_minutes as f64),
        );
        obj.insert(
            "stepIds".into(),
            JsonValue::Array(
                self.step_ids
                    .iter()
                    .cloned()
                    .map(JsonValue::Str)
                    .collect(),
            ),
        );
        obj.insert(
            "springs".into(),
            JsonValue::Array(self.springs.iter().cloned().map(JsonValue::Str).collect()),
        );
        obj.insert("revision".into(), JsonValue::Number(self.revision as f64));
        JsonValue::Object(obj)
    }

    pub fn from_json(v: &JsonValue) -> Result<Self, String> {
        let id = v
            .get("id")
            .and_then(|x| x.as_str())
            .ok_or("missing sequence id")?
            .to_string();
        let title = v
            .get("title")
            .and_then(|x| x.as_str())
            .unwrap_or("새 스튜디오 시퀀스")
            .to_string();
        let apparatus = v
            .get("apparatus")
            .and_then(|x| x.as_str())
            .unwrap_or("reformer")
            .to_string();
        let target_minutes = v
            .get("targetMinutes")
            .and_then(|x| x.as_u32())
            .unwrap_or(50);
        let step_ids = v
            .get("stepIds")
            .and_then(|x| x.as_array())
            .map(|arr| {
                arr.iter()
                    .filter_map(|item| item.as_str().map(String::from))
                    .collect()
            })
            .unwrap_or_default();
        let springs = v
            .get("springs")
            .and_then(|x| x.as_array())
            .map(|arr| {
                arr.iter()
                    .filter_map(|item| item.as_str().map(String::from))
                    .collect()
            })
            .unwrap_or_default();
        let revision = v.get("revision").and_then(|x| x.as_u64()).unwrap_or(1);
        Ok(Self {
            id,
            title,
            apparatus,
            target_minutes,
            step_ids,
            springs,
            revision,
        })
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MembershipPass {
    pub pass_id: String,
    pub member_alias: String,
    pub remaining_credits: u32,
    pub total_credits: u32,
    pub expires_date: String,
    pub paused: bool,
}

impl MembershipPass {
    pub fn to_json(&self) -> JsonValue {
        let mut obj = BTreeMap::new();
        obj.insert("passId".into(), JsonValue::Str(self.pass_id.clone()));
        obj.insert(
            "memberAlias".into(),
            JsonValue::Str(self.member_alias.clone()),
        );
        obj.insert(
            "remainingCredits".into(),
            JsonValue::Number(self.remaining_credits as f64),
        );
        obj.insert(
            "totalCredits".into(),
            JsonValue::Number(self.total_credits as f64),
        );
        obj.insert(
            "expiresDate".into(),
            JsonValue::Str(self.expires_date.clone()),
        );
        obj.insert("paused".into(), JsonValue::Bool(self.paused));
        JsonValue::Object(obj)
    }

    pub fn from_json(v: &JsonValue) -> Result<Self, String> {
        Ok(Self {
            pass_id: v
                .get("passId")
                .and_then(|x| x.as_str())
                .ok_or("missing passId")?
                .to_string(),
            member_alias: v
                .get("memberAlias")
                .and_then(|x| x.as_str())
                .ok_or("missing memberAlias")?
                .to_string(),
            remaining_credits: v
                .get("remainingCredits")
                .and_then(|x| x.as_u32())
                .unwrap_or(0),
            total_credits: v.get("totalCredits").and_then(|x| x.as_u32()).unwrap_or(10),
            expires_date: v
                .get("expiresDate")
                .and_then(|x| x.as_str())
                .unwrap_or("2099-12-31")
                .to_string(),
            paused: v.get("paused").and_then(|x| x.as_bool()).unwrap_or(false),
        })
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SessionSlot {
    pub session_id: String,
    pub title: String,
    pub date: String,
    pub start_time: String,
    pub end_time: String,
    pub apparatus: String,
    pub capacity: u32,
    pub waitlist_capacity: u32,
}

impl SessionSlot {
    pub fn to_json(&self) -> JsonValue {
        let mut obj = BTreeMap::new();
        obj.insert("sessionId".into(), JsonValue::Str(self.session_id.clone()));
        obj.insert("title".into(), JsonValue::Str(self.title.clone()));
        obj.insert("date".into(), JsonValue::Str(self.date.clone()));
        obj.insert("startTime".into(), JsonValue::Str(self.start_time.clone()));
        obj.insert("endTime".into(), JsonValue::Str(self.end_time.clone()));
        obj.insert("apparatus".into(), JsonValue::Str(self.apparatus.clone()));
        obj.insert("capacity".into(), JsonValue::Number(self.capacity as f64));
        obj.insert(
            "waitlistCapacity".into(),
            JsonValue::Number(self.waitlist_capacity as f64),
        );
        JsonValue::Object(obj)
    }

    pub fn from_json(v: &JsonValue) -> Result<Self, String> {
        Ok(Self {
            session_id: v
                .get("sessionId")
                .and_then(|x| x.as_str())
                .ok_or("missing sessionId")?
                .to_string(),
            title: v
                .get("title")
                .and_then(|x| x.as_str())
                .unwrap_or("리포머 그룹 수업")
                .to_string(),
            date: v
                .get("date")
                .and_then(|x| x.as_str())
                .unwrap_or("2026-12-12")
                .to_string(),
            start_time: v
                .get("startTime")
                .and_then(|x| x.as_str())
                .unwrap_or("10:00")
                .to_string(),
            end_time: v
                .get("endTime")
                .and_then(|x| x.as_str())
                .unwrap_or("10:50")
                .to_string(),
            apparatus: v
                .get("apparatus")
                .and_then(|x| x.as_str())
                .unwrap_or("reformer")
                .to_string(),
            capacity: v.get("capacity").and_then(|x| x.as_u32()).unwrap_or(6),
            waitlist_capacity: v
                .get("waitlistCapacity")
                .and_then(|x| x.as_u32())
                .unwrap_or(3),
        })
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum BookingStatus {
    Confirmed,
    Waitlisted(u32),
    Cancelled,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BookingRecord {
    pub booking_id: String,
    pub session_id: String,
    pub member_alias: String,
    pub pass_id: String,
    pub spot_id: Option<String>,
    pub status: BookingStatus,
    pub idempotency_key: Option<String>,
    pub revision: u64,
}

impl BookingRecord {
    pub fn to_json(&self) -> JsonValue {
        let mut obj = BTreeMap::new();
        obj.insert("bookingId".into(), JsonValue::Str(self.booking_id.clone()));
        obj.insert("sessionId".into(), JsonValue::Str(self.session_id.clone()));
        obj.insert(
            "memberAlias".into(),
            JsonValue::Str(self.member_alias.clone()),
        );
        obj.insert("passId".into(), JsonValue::Str(self.pass_id.clone()));
        obj.insert(
            "spotId".into(),
            match &self.spot_id {
                Some(s) => JsonValue::Str(s.clone()),
                None => JsonValue::Null,
            },
        );
        match self.status {
            BookingStatus::Confirmed => {
                obj.insert("status".into(), JsonValue::Str("confirmed".into()));
                obj.insert("waitlistPosition".into(), JsonValue::Null);
            }
            BookingStatus::Waitlisted(pos) => {
                obj.insert("status".into(), JsonValue::Str("waitlisted".into()));
                obj.insert("waitlistPosition".into(), JsonValue::Number(pos as f64));
            }
            BookingStatus::Cancelled => {
                obj.insert("status".into(), JsonValue::Str("cancelled".into()));
                obj.insert("waitlistPosition".into(), JsonValue::Null);
            }
        }
        obj.insert(
            "idempotencyKey".into(),
            match &self.idempotency_key {
                Some(k) => JsonValue::Str(k.clone()),
                None => JsonValue::Null,
            },
        );
        obj.insert("revision".into(), JsonValue::Number(self.revision as f64));
        JsonValue::Object(obj)
    }

    pub fn from_json(v: &JsonValue) -> Result<Self, String> {
        let status_str = v
            .get("status")
            .and_then(|x| x.as_str())
            .unwrap_or("confirmed");
        let status = match status_str {
            "confirmed" => BookingStatus::Confirmed,
            "waitlisted" => BookingStatus::Waitlisted(
                v.get("waitlistPosition")
                    .and_then(|x| x.as_u32())
                    .unwrap_or(1),
            ),
            "cancelled" => BookingStatus::Cancelled,
            _ => BookingStatus::Confirmed,
        };
        Ok(Self {
            booking_id: v
                .get("bookingId")
                .and_then(|x| x.as_str())
                .ok_or("missing bookingId")?
                .to_string(),
            session_id: v
                .get("sessionId")
                .and_then(|x| x.as_str())
                .ok_or("missing sessionId")?
                .to_string(),
            member_alias: v
                .get("memberAlias")
                .and_then(|x| x.as_str())
                .ok_or("missing memberAlias")?
                .to_string(),
            pass_id: v
                .get("passId")
                .and_then(|x| x.as_str())
                .ok_or("missing passId")?
                .to_string(),
            spot_id: v
                .get("spotId")
                .and_then(|x| x.as_str())
                .map(|s| s.to_string()),
            status,
            idempotency_key: v
                .get("idempotencyKey")
                .and_then(|x| x.as_str())
                .map(|s| s.to_string()),
            revision: v.get("revision").and_then(|x| x.as_u64()).unwrap_or(1),
        })
    }
}

// ============================================================================
// EMBEDDED WAL + MVCC STORAGE ENGINE
// ============================================================================

struct DbInner {
    tx_revision: u64,
    wal_frames: u64,
    wal_path: Option<PathBuf>,
    wal_file: Option<File>,
    sequences: BTreeMap<String, SequenceRecord>,
    passes: BTreeMap<String, MembershipPass>,
    sessions: BTreeMap<String, SessionSlot>,
    bookings: BTreeMap<String, BookingRecord>,
    idempotency_index: BTreeMap<String, String>,
}

pub struct PilatesRustDb {
    inner: RwLock<DbInner>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DbHealthSnapshot {
    pub tx_revision: u64,
    pub wal_frames: u64,
    pub sequence_count: usize,
    pub session_count: usize,
    pub booking_count: usize,
    pub pass_count: usize,
}

impl PilatesRustDb {
    pub fn open_in_memory() -> Self {
        let mut db = Self {
            inner: RwLock::new(DbInner {
                tx_revision: 0,
                wal_frames: 0,
                wal_path: None,
                wal_file: None,
                sequences: BTreeMap::new(),
                passes: BTreeMap::new(),
                sessions: BTreeMap::new(),
                bookings: BTreeMap::new(),
                idempotency_index: BTreeMap::new(),
            }),
        };
        db.seed_defaults_if_empty();
        db
    }

    pub fn open(wal_path: Option<&Path>) -> io::Result<Self> {
        let Some(path) = wal_path else {
            return Ok(Self::open_in_memory());
        };
        if let Some(parent) = path.parent() {
            if !parent.as_os_str().is_empty() {
                fs::create_dir_all(parent)?;
            }
        }
        let mut file = OpenOptions::new()
            .create(true)
            .read(true)
            .write(true)
            .open(path)?;

        let mut raw = Vec::new();
        file.read_to_end(&mut raw)?;

        let mut inner = DbInner {
            tx_revision: 0,
            wal_frames: 0,
            wal_path: Some(path.to_path_buf()),
            wal_file: None,
            sequences: BTreeMap::new(),
            passes: BTreeMap::new(),
            sessions: BTreeMap::new(),
            bookings: BTreeMap::new(),
            idempotency_index: BTreeMap::new(),
        };

        // Replay CRC32-verified WAL frames and truncate any torn trailing bytes cleanly
        let mut cursor = 0usize;
        while cursor + WAL_HEADER_BYTES <= raw.len() {
            if raw[cursor..cursor + 4] != WAL_MAGIC || raw[cursor + 4] != WAL_VERSION {
                break;
            }
            let Some(op) = WalOp::from_u8(raw[cursor + 5]) else {
                break;
            };
            let tx_id = u64::from_le_bytes(raw[cursor + 6..cursor + 14].try_into().unwrap());
            let payload_len =
                u32::from_le_bytes(raw[cursor + 14..cursor + 18].try_into().unwrap()) as usize;
            let expected_crc =
                u32::from_le_bytes(raw[cursor + 18..cursor + 22].try_into().unwrap());
            let frame_end = cursor + WAL_HEADER_BYTES + payload_len;
            if frame_end > raw.len() {
                break; // Torn trailing frame after crash
            }
            let payload = &raw[cursor + WAL_HEADER_BYTES..frame_end];
            if crc32_ieee(payload) != expected_crc {
                break; // Corrupted trailing frame
            }
            if let Ok(text) = std::str::from_utf8(payload) {
                if let Ok(json) = parse_json(text) {
                    apply_replayed_frame(&mut inner, op, tx_id, &json);
                }
            }
            cursor = frame_end;
        }

        if cursor < raw.len() {
            file.set_len(cursor as u64)?;
        }
        file.seek(SeekFrom::End(0))?;
        inner.wal_file = Some(file);

        let mut db = Self {
            inner: RwLock::new(inner),
        };
        db.seed_defaults_if_empty();
        Ok(db)
    }

    fn seed_defaults_if_empty(&mut self) {
        let is_empty = {
            let guard = self.inner.read().unwrap();
            guard.sessions.is_empty() && guard.passes.is_empty()
        };
        if !is_empty {
            return;
        }
        let _ = self.upsert_session(SessionSlot {
            session_id: "sess-reformer-morning".into(),
            title: "오전 리포머 중심 정렬 50분".into(),
            date: "2026-12-12".into(),
            start_time: "10:00".into(),
            end_time: "10:50".into(),
            apparatus: "reformer".into(),
            capacity: 6,
            waitlist_capacity: 3,
        });
        let _ = self.upsert_membership(MembershipPass {
            pass_id: "pass-atelier-demo".into(),
            member_alias: "2번 기구 오전반".into(),
            remaining_credits: 12,
            total_credits: 20,
            expires_date: "2027-06-30".into(),
            paused: false,
        });
    }

    pub fn health(&self) -> DbHealthSnapshot {
        let g = self.inner.read().unwrap();
        DbHealthSnapshot {
            tx_revision: g.tx_revision,
            wal_frames: g.wal_frames,
            sequence_count: g.sequences.len(),
            session_count: g.sessions.len(),
            booking_count: g.bookings.len(),
            pass_count: g.passes.len(),
        }
    }

    pub fn list_sequences(&self) -> Vec<SequenceRecord> {
        let g = self.inner.read().unwrap();
        g.sequences.values().cloned().collect()
    }

    pub fn put_sequence(&self, mut seq: SequenceRecord) -> io::Result<SequenceRecord> {
        let mut g = self.inner.write().unwrap();
        let next_tx = g.tx_revision + 1;
        seq.revision = next_tx;
        append_wal_frame(&mut g, WalOp::PutSequence, next_tx, &seq.to_json())?;
        g.tx_revision = next_tx;
        g.sequences.insert(seq.id.clone(), seq.clone());
        Ok(seq)
    }

    pub fn delete_sequence(&self, id: &str) -> io::Result<bool> {
        let mut g = self.inner.write().unwrap();
        if !g.sequences.contains_key(id) {
            return Ok(false);
        }
        let next_tx = g.tx_revision + 1;
        let mut payload = BTreeMap::new();
        payload.insert("id".into(), JsonValue::Str(id.to_string()));
        append_wal_frame(
            &mut g,
            WalOp::DeleteSequence,
            next_tx,
            &JsonValue::Object(payload),
        )?;
        g.tx_revision = next_tx;
        g.sequences.remove(id);
        Ok(true)
    }

    pub fn upsert_membership(&self, pass: MembershipPass) -> io::Result<MembershipPass> {
        let mut g = self.inner.write().unwrap();
        let next_tx = g.tx_revision + 1;
        append_wal_frame(&mut g, WalOp::UpsertMembership, next_tx, &pass.to_json())?;
        g.tx_revision = next_tx;
        g.passes.insert(pass.pass_id.clone(), pass.clone());
        Ok(pass)
    }

    pub fn upsert_session(&self, slot: SessionSlot) -> io::Result<SessionSlot> {
        let mut g = self.inner.write().unwrap();
        let next_tx = g.tx_revision + 1;
        append_wal_frame(&mut g, WalOp::UpsertSession, next_tx, &slot.to_json())?;
        g.tx_revision = next_tx;
        g.sessions.insert(slot.session_id.clone(), slot.clone());
        Ok(slot)
    }

    /// Executes an ACID booking transaction with idempotency, pass expiry/credit checks,
    /// same-day time-overlap protection, and automatic waitlist assignment.
    pub fn book_session(
        &self,
        session_id: &str,
        member_alias: &str,
        pass_id: &str,
        spot_id: Option<String>,
        allow_waitlist: bool,
        idempotency_key: Option<String>,
    ) -> Result<BookingRecord, String> {
        let mut g = self.inner.write().unwrap();

        if let Some(ref key) = idempotency_key {
            if let Some(existing_id) = g.idempotency_index.get(key) {
                if let Some(existing) = g.bookings.get(existing_id) {
                    return Ok(existing.clone());
                }
            }
        }

        let slot = g
            .sessions
            .get(session_id)
            .cloned()
            .ok_or_else(|| "해당 수업 슬롯을 찾을 수 없습니다.".to_string())?;
        let mut pass = g
            .passes
            .get(pass_id)
            .cloned()
            .ok_or_else(|| "수강권 정보를 찾을 수 없습니다.".to_string())?;

        if pass.paused {
            return Err("일시 홀딩 중인 수강권입니다. 홀딩 해제 후 예약해 주세요.".into());
        }
        if pass.expires_date < slot.date {
            return Err("수강권 유효기간이 수업일 이전에 만료됩니다.".into());
        }
        if pass.remaining_credits == 0 {
            return Err("잔여 수강 횟수가 부족합니다.".into());
        }

        // Prevent duplicate active booking or overlapping time slot on the same date for this member
        for existing in g.bookings.values() {
            if existing.member_alias != member_alias || existing.status == BookingStatus::Cancelled
            {
                continue;
            }
            if existing.session_id == session_id {
                return Err("이미 해당 수업에 예약 또는 대기 등록되어 있습니다.".into());
            }
            if let Some(other_slot) = g.sessions.get(&existing.session_id) {
                if other_slot.date == slot.date
                    && times_overlap(
                        &other_slot.start_time,
                        &other_slot.end_time,
                        &slot.start_time,
                        &slot.end_time,
                    )
                {
                    return Err("같은 시간대에 다른 수업 예약이 존재합니다.".into());
                }
            }
        }

        let mut confirmed_count = 0u32;
        let mut wait_count = 0u32;
        for b in g.bookings.values() {
            if b.session_id != session_id {
                continue;
            }
            match b.status {
                BookingStatus::Confirmed => {
                    confirmed_count += 1;
                    if spot_id.is_some() && b.spot_id == spot_id {
                        return Err("선택한 기구 자리는 이미 배정되었습니다.".into());
                    }
                }
                BookingStatus::Waitlisted(_) => wait_count += 1,
                BookingStatus::Cancelled => {}
            }
        }

        let status = if confirmed_count < slot.capacity {
            BookingStatus::Confirmed
        } else if !allow_waitlist {
            return Err("정원이 마감되었습니다.".into());
        } else if wait_count < slot.waitlist_capacity {
            BookingStatus::Waitlisted(wait_count + 1)
        } else {
            return Err("정원 및 대기 인원이 모두 마감되었습니다.".into());
        };

        pass.remaining_credits -= 1;
        let next_tx = g.tx_revision + 1;
        let booking_id = format!("bk-{next_tx:06}");
        let record = BookingRecord {
            booking_id: booking_id.clone(),
            session_id: session_id.to_string(),
            member_alias: member_alias.to_string(),
            pass_id: pass_id.to_string(),
            spot_id,
            status,
            idempotency_key: idempotency_key.clone(),
            revision: next_tx,
        };

        append_wal_frame(&mut g, WalOp::UpsertMembership, next_tx, &pass.to_json())
            .map_err(|e| format!("WAL 기록 오류: {e}"))?;
        append_wal_frame(&mut g, WalOp::UpsertBooking, next_tx, &record.to_json())
            .map_err(|e| format!("WAL 기록 오류: {e}"))?;

        g.tx_revision = next_tx;
        g.passes.insert(pass.pass_id.clone(), pass);
        if let Some(key) = idempotency_key {
            g.idempotency_index.insert(key, booking_id.clone());
        }
        g.bookings.insert(booking_id, record.clone());
        Ok(record)
    }

    /// Cancels a booking, restores pass credit unless `late_forfeit`, and atomically promotes Waitlist #1.
    pub fn cancel_booking(
        &self,
        booking_id: &str,
        late_forfeit: bool,
    ) -> Result<(BookingRecord, Option<BookingRecord>), String> {
        let mut g = self.inner.write().unwrap();
        let mut target = g
            .bookings
            .get(booking_id)
            .cloned()
            .ok_or_else(|| "예약 내역을 찾을 수 없습니다.".to_string())?;

        if target.status == BookingStatus::Cancelled {
            return Ok((target, None));
        }

        let was_confirmed = target.status == BookingStatus::Confirmed;
        let cancelled_wait_pos = match target.status {
            BookingStatus::Waitlisted(p) => Some(p),
            _ => None,
        };
        let freed_spot = target.spot_id.clone();

        let next_tx = g.tx_revision + 1;
        target.status = BookingStatus::Cancelled;
        target.revision = next_tx;
        append_wal_frame(&mut g, WalOp::UpsertBooking, next_tx, &target.to_json())
            .map_err(|e| format!("WAL 기록 오류: {e}"))?;
        g.bookings.insert(target.booking_id.clone(), target.clone());

        if !late_forfeit {
            if let Some(mut pass) = g.passes.get(&target.pass_id).cloned() {
                pass.remaining_credits = (pass.remaining_credits + 1).min(pass.total_credits);
                append_wal_frame(&mut g, WalOp::UpsertMembership, next_tx, &pass.to_json())
                    .map_err(|e| format!("WAL 기록 오류: {e}"))?;
                g.passes.insert(pass.pass_id.clone(), pass);
            }
        }

        let mut promoted: Option<BookingRecord> = None;
        if was_confirmed {
            // Find Waitlisted(1) for this session, promote to Confirmed, shift remaining waitlist down by 1
            let waiters_ids: Vec<String> = g
                .bookings
                .values()
                .filter(|b| {
                    b.session_id == target.session_id
                        && matches!(b.status, BookingStatus::Waitlisted(_))
                })
                .map(|b| b.booking_id.clone())
                .collect();

            for wid in waiters_ids {
                if let Some(mut wb) = g.bookings.get(&wid).cloned() {
                    if let BookingStatus::Waitlisted(pos) = wb.status {
                        if pos == 1 {
                            wb.status = BookingStatus::Confirmed;
                            if wb.spot_id.is_none() {
                                wb.spot_id = freed_spot.clone();
                            }
                            wb.revision = next_tx;
                            append_wal_frame(&mut g, WalOp::UpsertBooking, next_tx, &wb.to_json())
                                .map_err(|e| format!("WAL 기록 오류: {e}"))?;
                            promoted = Some(wb.clone());
                            g.bookings.insert(wid, wb);
                        } else {
                            wb.status = BookingStatus::Waitlisted(pos - 1);
                            wb.revision = next_tx;
                            append_wal_frame(&mut g, WalOp::UpsertBooking, next_tx, &wb.to_json())
                                .map_err(|e| format!("WAL 기록 오류: {e}"))?;
                            g.bookings.insert(wid, wb);
                        }
                    }
                }
            }
        } else if let Some(removed_pos) = cancelled_wait_pos {
            let shift_ids: Vec<String> = g
                .bookings
                .values()
                .filter(|b| {
                    b.session_id == target.session_id
                        && matches!(b.status, BookingStatus::Waitlisted(p) if p > removed_pos)
                })
                .map(|b| b.booking_id.clone())
                .collect();
            for sid in shift_ids {
                if let Some(mut wb) = g.bookings.get(&sid).cloned() {
                    if let BookingStatus::Waitlisted(p) = wb.status {
                        wb.status = BookingStatus::Waitlisted(p - 1);
                        wb.revision = next_tx;
                        append_wal_frame(&mut g, WalOp::UpsertBooking, next_tx, &wb.to_json())
                            .map_err(|e| format!("WAL 기록 오류: {e}"))?;
                        g.bookings.insert(sid, wb);
                    }
                }
            }
        }

        g.tx_revision = next_tx;
        Ok((target, promoted))
    }

    /// Rewrites the WAL into a minimal compacted snapshot of live MVCC state.
    pub fn compact_wal(&self) -> io::Result<u64> {
        let mut g = self.inner.write().unwrap();
        let Some(path) = g.wal_path.clone() else {
            return Ok(0);
        };
        let tmp_path = path.with_extension("wal.compact");
        {
            let mut tmp = OpenOptions::new()
                .create(true)
                .truncate(true)
                .write(true)
                .open(&tmp_path)?;
            let tx = g.tx_revision;
            let mut frames = 0u64;
            for pass in g.passes.values() {
                write_raw_frame(&mut tmp, WalOp::UpsertMembership, tx, &pass.to_json())?;
                frames += 1;
            }
            for slot in g.sessions.values() {
                write_raw_frame(&mut tmp, WalOp::UpsertSession, tx, &slot.to_json())?;
                frames += 1;
            }
            for seq in g.sequences.values() {
                write_raw_frame(&mut tmp, WalOp::PutSequence, tx, &seq.to_json())?;
                frames += 1;
            }
            for bk in g.bookings.values() {
                write_raw_frame(&mut tmp, WalOp::UpsertBooking, tx, &bk.to_json())?;
                frames += 1;
            }
            tmp.flush()?;
            g.wal_frames = frames;
        }
        fs::rename(&tmp_path, &path)?;
        let mut reopened = OpenOptions::new()
            .create(true)
            .read(true)
            .write(true)
            .open(&path)?;
        reopened.seek(SeekFrom::End(0))?;
        g.wal_file = Some(reopened);
        Ok(g.wal_frames)
    }

    /// Compacts the live MVCC state into a minimal `PFWL` byte vector (also compacting the on-disk WAL if open).
    pub fn export_compacted_wal_bytes(&self) -> io::Result<(u64, Vec<u8>)> {
        let _ = self.compact_wal()?;
        let g = self.inner.read().unwrap();
        let tx = g.tx_revision;
        if let Some(ref path) = g.wal_path {
            if path.exists() {
                let raw = fs::read(path)?;
                return Ok((tx, raw));
            }
        }
        let mut out = Vec::new();
        for pass in g.passes.values() {
            let s = pass.to_json().to_json_string();
            out.extend_from_slice(&wal_snapshot::encode_pfwl_frame(
                WalOp::UpsertMembership as u8,
                tx,
                s.as_bytes(),
            )?);
        }
        for slot in g.sessions.values() {
            let s = slot.to_json().to_json_string();
            out.extend_from_slice(&wal_snapshot::encode_pfwl_frame(
                WalOp::UpsertSession as u8,
                tx,
                s.as_bytes(),
            )?);
        }
        for seq in g.sequences.values() {
            let s = seq.to_json().to_json_string();
            out.extend_from_slice(&wal_snapshot::encode_pfwl_frame(
                WalOp::PutSequence as u8,
                tx,
                s.as_bytes(),
            )?);
        }
        for bk in g.bookings.values() {
            let s = bk.to_json().to_json_string();
            out.extend_from_slice(&wal_snapshot::encode_pfwl_frame(
                WalOp::UpsertBooking as u8,
                tx,
                s.as_bytes(),
            )?);
        }
        Ok((tx, out))
    }

    /// Atomically replaces live MVCC tables (and on-disk WAL file when configured) from CRC32-verified `PFWL` bytes.
    pub fn replace_from_verified_wal_bytes(&self, wal_bytes: &[u8]) -> io::Result<DbHealthSnapshot> {
        let _ = wal_snapshot::verify_pfwl_stream(wal_bytes)?;
        let mut g = self.inner.write().unwrap();

        if let Some(path) = g.wal_path.clone() {
            wal_snapshot::write_atomic_file(&path, wal_bytes)?;
            let mut reopened = OpenOptions::new()
                .create(true)
                .read(true)
                .write(true)
                .open(&path)?;
            reopened.seek(SeekFrom::End(0))?;
            g.wal_file = Some(reopened);
        }

        g.tx_revision = 0;
        g.wal_frames = 0;
        g.sequences.clear();
        g.passes.clear();
        g.sessions.clear();
        g.bookings.clear();
        g.idempotency_index.clear();

        let mut cursor = 0usize;
        while cursor + WAL_HEADER_BYTES <= wal_bytes.len() {
            let Some(op) = WalOp::from_u8(wal_bytes[cursor + 5]) else {
                break;
            };
            let tx_id =
                u64::from_le_bytes(wal_bytes[cursor + 6..cursor + 14].try_into().unwrap());
            let payload_len =
                u32::from_le_bytes(wal_bytes[cursor + 14..cursor + 18].try_into().unwrap())
                    as usize;
            let end = cursor + WAL_HEADER_BYTES + payload_len;
            if let Ok(text) = std::str::from_utf8(&wal_bytes[cursor + WAL_HEADER_BYTES..end]) {
                if let Ok(json) = parse_json(text) {
                    apply_replayed_frame(&mut g, op, tx_id, &json);
                }
            }
            cursor = end;
        }

        Ok(DbHealthSnapshot {
            tx_revision: g.tx_revision,
            wal_frames: g.wal_frames,
            sequence_count: g.sequences.len(),
            session_count: g.sessions.len(),
            booking_count: g.bookings.len(),
            pass_count: g.passes.len(),
        })
    }
}

fn write_raw_frame(
    file: &mut File,
    op: WalOp,
    tx_id: u64,
    payload_json: &JsonValue,
) -> io::Result<()> {
    let encoded = payload_json.to_json_string();
    let bytes = encoded.as_bytes();
    let crc = crc32_ieee(bytes);
    let mut header = [0u8; WAL_HEADER_BYTES];
    header[0..4].copy_from_slice(&WAL_MAGIC);
    header[4] = WAL_VERSION;
    header[5] = op as u8;
    header[6..14].copy_from_slice(&tx_id.to_le_bytes());
    header[14..18].copy_from_slice(&(bytes.len() as u32).to_le_bytes());
    header[18..22].copy_from_slice(&crc.to_le_bytes());
    file.write_all(&header)?;
    file.write_all(bytes)?;
    Ok(())
}

fn append_wal_frame(
    inner: &mut DbInner,
    op: WalOp,
    tx_id: u64,
    payload_json: &JsonValue,
) -> io::Result<()> {
    if let Some(ref mut file) = inner.wal_file {
        write_raw_frame(file, op, tx_id, payload_json)?;
        file.flush()?;
    }
    inner.wal_frames += 1;
    Ok(())
}

fn apply_replayed_frame(inner: &mut DbInner, op: WalOp, tx_id: u64, json: &JsonValue) {
    if tx_id > inner.tx_revision {
        inner.tx_revision = tx_id;
    }
    inner.wal_frames += 1;
    match op {
        WalOp::PutSequence => {
            if let Ok(seq) = SequenceRecord::from_json(json) {
                inner.sequences.insert(seq.id.clone(), seq);
            }
        }
        WalOp::DeleteSequence => {
            if let Some(id) = json.get("id").and_then(|x| x.as_str()) {
                inner.sequences.remove(id);
            }
        }
        WalOp::UpsertMembership => {
            if let Ok(pass) = MembershipPass::from_json(json) {
                inner.passes.insert(pass.pass_id.clone(), pass);
            }
        }
        WalOp::UpsertSession => {
            if let Ok(slot) = SessionSlot::from_json(json) {
                inner.sessions.insert(slot.session_id.clone(), slot);
            }
        }
        WalOp::UpsertBooking => {
            if let Ok(bk) = BookingRecord::from_json(json) {
                if let Some(ref key) = bk.idempotency_key {
                    inner.idempotency_index.insert(key.clone(), bk.booking_id.clone());
                }
                inner.bookings.insert(bk.booking_id.clone(), bk);
            }
        }
    }
}

fn times_overlap(start_a: &str, end_a: &str, start_b: &str, end_b: &str) -> bool {
    start_a < end_b && start_b < end_a
}

// ============================================================================
// FORME SPRING TRANSITION OPTIMIZER & KST RECURRENCE EXPANDER
// ============================================================================

/// Minimizes Reformer/Cadillac/Chair spring changes across middle steps while keeping
/// step `0` (warm-up) and step `n - 1` (cool-down) anchored.
pub fn minimize_spring_transitions(springs: &[String]) -> (Vec<usize>, usize, usize) {
    let n = springs.len();
    if n <= 3 {
        let order: Vec<usize> = (0..n).collect();
        let tr = count_transitions(springs, &order);
        return (order, tr, tr);
    }

    let orig_order: Vec<usize> = (0..n).collect();
    let before = count_transitions(springs, &orig_order);

    let first_key = normalize_spring(&springs[0]);
    let last_key = normalize_spring(&springs[n - 1]);

    let mut distinct: Vec<String> = Vec::new();
    let mut buckets: BTreeMap<String, Vec<usize>> = BTreeMap::new();
    for idx in 1..(n - 1) {
        let key = normalize_spring(&springs[idx]);
        if !buckets.contains_key(&key) {
            distinct.push(key.clone());
        }
        buckets.entry(key).or_default().push(idx);
    }

    let mut ordered_keys: Vec<String> = Vec::with_capacity(distinct.len());
    if buckets.contains_key(&first_key) {
        ordered_keys.push(first_key.clone());
    }
    for k in &distinct {
        if *k != first_key && *k != last_key {
            ordered_keys.push(k.clone());
        }
    }
    if last_key != first_key && buckets.contains_key(&last_key) {
        ordered_keys.push(last_key);
    }

    let mut out = Vec::with_capacity(n);
    out.push(0);
    for k in ordered_keys {
        if let Some(indices) = buckets.remove(&k) {
            out.extend(indices);
        }
    }
    out.push(n - 1);

    let after = count_transitions(springs, &out);
    (out, before, after)
}

fn normalize_spring(s: &str) -> String {
    let trimmed = s.trim();
    if trimmed.is_empty() {
        "Bodyweight".into()
    } else {
        trimmed.to_uppercase()
    }
}

fn count_transitions(springs: &[String], order: &[usize]) -> usize {
    let mut tr = 0usize;
    for i in 1..order.len() {
        if normalize_spring(&springs[order[i]]) != normalize_spring(&springs[order[i - 1]]) {
            tr += 1;
        }
    }
    tr
}

/// Expands a KST weekly schedule over `days` starting from `start_date` (`YYYY-MM-DD`).
/// `weekdays_mask`: bit `0` = Sunday, bit `1` = Monday, ..., bit `6` = Saturday.
pub fn expand_kst_weekly_schedule(start_date: &str, days: u32, weekdays_mask: u8) -> Vec<String> {
    let Some((mut y, mut m, mut d)) = parse_ymd(start_date) else {
        return Vec::new();
    };
    let mut out = Vec::new();
    let capped = days.min(366);
    for _ in 0..capped {
        let dow = sakamoto_weekday(y, m, d);
        if (weekdays_mask & (1u8 << dow)) != 0 {
            out.push(format!("{y:04}-{m:02}-{d:02}"));
        }
        let (ny, nm, nd) = next_gregorian_day(y, m, d);
        y = ny;
        m = nm;
        d = nd;
    }
    out
}

fn parse_ymd(s: &str) -> Option<(i32, u32, u32)> {
    let parts: Vec<&str> = s.trim().split('-').collect();
    if parts.len() != 3 {
        return None;
    }
    let y = parts[0].parse::<i32>().ok()?;
    let m = parts[1].parse::<u32>().ok()?;
    let d = parts[2].parse::<u32>().ok()?;
    if !(1..=12).contains(&m) || d == 0 || d > days_in_month(y, m) {
        return None;
    }
    Some((y, m, d))
}

fn is_leap_year(y: i32) -> bool {
    (y % 4 == 0 && y % 100 != 0) || (y % 400 == 0)
}

fn days_in_month(y: i32, m: u32) -> u32 {
    match m {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if is_leap_year(y) {
                29
            } else {
                28
            }
        }
        _ => 30,
    }
}

fn next_gregorian_day(y: i32, m: u32, d: u32) -> (i32, u32, u32) {
    let dim = days_in_month(y, m);
    if d < dim {
        (y, m, d + 1)
    } else if m < 12 {
        (y, m + 1, 1)
    } else {
        (y + 1, 1, 1)
    }
}

fn sakamoto_weekday(mut y: i32, m: u32, d: u32) -> u8 {
    const T: [i32; 12] = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
    if m < 3 {
        y -= 1;
    }
    let w = (y + y / 4 - y / 100 + y / 400 + T[(m - 1) as usize] + d as i32) % 7;
    w.rem_euclid(7) as u8
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_json_roundtrip_korean_and_escapes() {
        let raw = r#"{"title":"리포머 \"시그니처\" 흐름\n50분","targetMinutes":50,"active":true,"tags":["코어","호흡"]}"#;
        let parsed = parse_json(raw).expect("valid json");
        assert_eq!(
            parsed.get("title").and_then(|v| v.as_str()),
            Some("리포머 \"시그니처\" 흐름\n50분")
        );
        assert_eq!(parsed.get("targetMinutes").and_then(|v| v.as_u32()), Some(50));
        let reencoded = parsed.to_json_string();
        let reparsed = parse_json(&reencoded).expect("re-parse");
        assert_eq!(parsed, reparsed);
    }

    #[test]
    fn test_acid_booking_idempotency_and_waitlist_promotion() {
        let db = PilatesRustDb::open_in_memory();
        db.upsert_session(SessionSlot {
            session_id: "s1".into(),
            title: "체어 집중반".into(),
            date: "2026-12-15".into(),
            start_time: "19:00".into(),
            end_time: "19:50".into(),
            apparatus: "chair".into(),
            capacity: 1,
            waitlist_capacity: 2,
        })
        .unwrap();
        db.upsert_membership(MembershipPass {
            pass_id: "p1".into(),
            member_alias: "A번 회원".into(),
            remaining_credits: 3,
            total_credits: 10,
            expires_date: "2027-03-01".into(),
            paused: false,
        })
        .unwrap();
        db.upsert_membership(MembershipPass {
            pass_id: "p2".into(),
            member_alias: "B번 회원".into(),
            remaining_credits: 3,
            total_credits: 10,
            expires_date: "2027-03-01".into(),
            paused: false,
        })
        .unwrap();

        let b1 = db
            .book_session(
                "s1",
                "A번 회원",
                "p1",
                Some("spot-1".into()),
                true,
                Some("idem-a".into()),
            )
            .unwrap();
        assert_eq!(b1.status, BookingStatus::Confirmed);

        // Idempotent retry does not double-deduct
        let b1_retry = db
            .book_session(
                "s1",
                "A번 회원",
                "p1",
                Some("spot-1".into()),
                true,
                Some("idem-a".into()),
            )
            .unwrap();
        assert_eq!(b1.booking_id, b1_retry.booking_id);

        let b2 = db
            .book_session("s1", "B번 회원", "p2", None, true, Some("idem-b".into()))
            .unwrap();
        assert_eq!(b2.status, BookingStatus::Waitlisted(1));

        // Cancel b1 -> b2 automatically promotes to Confirmed and inherits spot-1!
        let (cancelled, promoted) = db.cancel_booking(&b1.booking_id, false).unwrap();
        assert_eq!(cancelled.status, BookingStatus::Cancelled);
        let promoted = promoted.expect("Waitlist #1 should auto-promote");
        assert_eq!(promoted.booking_id, b2.booking_id);
        assert_eq!(promoted.status, BookingStatus::Confirmed);
        assert_eq!(promoted.spot_id.as_deref(), Some("spot-1"));
    }

    #[test]
    fn test_wal_crash_recovery_and_compaction() {
        let wal_path = std::env::temp_dir().join(format!(
            "pf_rust_db_test_{}.wal",
            std::process::id()
        ));
        let _ = fs::remove_file(&wal_path);

        {
            let db = PilatesRustDb::open(Some(&wal_path)).unwrap();
            db.put_sequence(SequenceRecord {
                id: "seq-1".into(),
                title: "리포머 베이직 흐름".into(),
                apparatus: "reformer".into(),
                target_minutes: 50,
                step_ids: vec!["ex-1".into(), "ex-2".into()],
                springs: vec!["2R".into(), "1R 1B".into()],
                revision: 0,
            })
            .unwrap();
        }

        // Simulate crash with torn trailing bytes appended to WAL
        {
            let mut f = OpenOptions::new().append(true).open(&wal_path).unwrap();
            f.write_all(b"PFWL\x01\x01TORN_CRASH_BYTES").unwrap();
        }

        // Reopen recovers seq-1 and truncates torn tail cleanly
        {
            let db = PilatesRustDb::open(Some(&wal_path)).unwrap();
            let seqs = db.list_sequences();
            assert_eq!(seqs.len(), 1);
            assert_eq!(seqs[0].title, "리포머 베이직 흐름");
            let frames = db.compact_wal().unwrap();
            assert!(frames >= 3);
        }

        let _ = fs::remove_file(&wal_path);
    }

    #[test]
    fn test_spring_optimizer_and_kst_schedule() {
        let springs = vec![
            "1R 1B".to_string(),
            "2R".to_string(),
            "1R 1B".to_string(),
            "2R".to_string(),
            "1B".to_string(),
        ];
        let (order, before, after) = minimize_spring_transitions(&springs);
        assert_eq!(before, 4);
        assert_eq!(after, 2);
        assert_eq!(order, vec![0, 2, 1, 3, 4]);

        // 2026-12-12 is Saturday (bit 6); Mon/Wed/Fri = (1<<1)|(1<<3)|(1<<5) = 42
        let dates = expand_kst_weekly_schedule("2026-12-12", 7, (1 << 1) | (1 << 3) | (1 << 5));
        assert_eq!(dates, vec!["2026-12-14", "2026-12-16", "2026-12-18"]);
    }
}
