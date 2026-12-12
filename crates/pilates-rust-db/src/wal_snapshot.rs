//! Pure-Rust (`std`-only, zero external crates) WAL log compaction and `PFWS` binary snapshot
//! archive engine for Pilates Flow Atelier.
//!
//! Binary layouts:
//! - Inner `PFWL` frame (`22-byte` header + UTF-8 JSON payload):
//!   `[MAGIC: 4B "PFWL"][VERSION: u8 = 1][OP: u8][TX_ID: u64 LE][LEN: u32 LE][CRC32: u32 LE][PAYLOAD: LEN bytes]`
//! - Outer `PFWS` snapshot envelope (`32-byte` header + compacted `PFWL` frames):
//!   `[MAGIC: 4B "PFWS"][VERSION: u8 = 1][RESERVED: 3B = 0][CREATED_UNIX_SEC: u64 LE]`
//!   `[TX_REVISION: u64 LE][WAL_PAYLOAD_LEN: u32 LE][OUTER_CRC32: u32 LE][PFWL STREAM...]`
//!
//! Supports both local persistent volumes and Cloud Run Gen2 Cloud Storage FUSE mounts
//! (`PILATES_WAL_SNAPSHOT_DIR`, e.g., `/mnt/wal-archive`) with atomic `tmp -> sync_all -> rename`
//! and scale-from-zero cold-start auto-recovery.

use std::collections::HashMap;
use std::fs::{self, File, OpenOptions};
use std::io::{self, Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

use crate::{crc32_ieee, parse_json, WAL_MAGIC};

pub const PFWL_VERSION: u8 = 1;
pub const PFWL_HEADER_LEN: usize = 22;
pub const MAX_PFWL_FRAME_PAYLOAD_BYTES: usize = 32 * 1024 * 1024;

pub const PFWS_MAGIC: [u8; 4] = *b"PFWS";
pub const PFWS_VERSION: u8 = 1;
pub const PFWS_HEADER_LEN: usize = 32;
pub const LATEST_SNAPSHOT_FILENAME: &str = "latest.pfws";

static TEMP_FILE_NONCE: AtomicU64 = AtomicU64::new(1);

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct WalSnapshotMetadata {
    pub snapshot_file: String,
    pub snapshot_path: PathBuf,
    pub tx_revision: u64,
    pub created_unix_sec: u64,
    pub wal_payload_bytes: usize,
    pub envelope_bytes: usize,
    pub frames_before: usize,
    pub frames_after: usize,
    pub crc32_hex: String,
    pub retained_snapshots: usize,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DecodedWalSnapshot {
    pub tx_revision: u64,
    pub created_unix_sec: u64,
    pub crc32: u32,
    pub wal_frames_bytes: Vec<u8>,
    pub verified_inner_frames: usize,
}

pub fn now_unix_sec() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

/// Encodes a single `PFWL` frame (`22-byte` header + UTF-8 JSON payload).
pub fn encode_pfwl_frame(op: u8, tx_id: u64, payload: &[u8]) -> io::Result<Vec<u8>> {
    if std::str::from_utf8(payload).is_err() {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "PFWL frame payload must be valid UTF-8",
        ));
    }
    let len_u32 = u32::try_from(payload.len())
        .map_err(|_| io::Error::new(io::ErrorKind::InvalidInput, "PFWL payload too large"))?;
    let crc = crc32_ieee(payload);
    let mut out = Vec::with_capacity(PFWL_HEADER_LEN + payload.len());
    out.extend_from_slice(&WAL_MAGIC);
    out.push(PFWL_VERSION);
    out.push(op);
    out.extend_from_slice(&tx_id.to_le_bytes());
    out.extend_from_slice(&len_u32.to_le_bytes());
    out.extend_from_slice(&crc.to_le_bytes());
    out.extend_from_slice(payload);
    Ok(out)
}

/// Verifies every inner `PFWL` frame (magic, version, bounds, UTF-8, and IEEE 802.3 CRC32).
pub fn verify_pfwl_stream(raw_wal: &[u8]) -> io::Result<(usize, u64)> {
    let mut cursor = 0usize;
    let mut frames = 0usize;
    let mut max_tx = 0u64;

    while cursor < raw_wal.len() {
        if cursor + PFWL_HEADER_LEN > raw_wal.len() {
            return Err(io::Error::new(
                io::ErrorKind::InvalidData,
                "truncated PFWL frame header",
            ));
        }
        if raw_wal[cursor..cursor + 4] != WAL_MAGIC || raw_wal[cursor + 4] != PFWL_VERSION {
            return Err(io::Error::new(
                io::ErrorKind::InvalidData,
                "invalid PFWL magic or version",
            ));
        }
        let op = raw_wal[cursor + 5];
        if !(1..=5).contains(&op) {
            return Err(io::Error::new(
                io::ErrorKind::InvalidData,
                "unknown PFWL frame opcode",
            ));
        }
        let tx_id = u64::from_le_bytes(raw_wal[cursor + 6..cursor + 14].try_into().unwrap());
        let payload_len =
            u32::from_le_bytes(raw_wal[cursor + 14..cursor + 18].try_into().unwrap()) as usize;
        if payload_len > MAX_PFWL_FRAME_PAYLOAD_BYTES {
            return Err(io::Error::new(
                io::ErrorKind::InvalidData,
                "PFWL frame exceeds maximum payload ceiling",
            ));
        }
        let expected_crc =
            u32::from_le_bytes(raw_wal[cursor + 18..cursor + 22].try_into().unwrap());
        let end = cursor + PFWL_HEADER_LEN + payload_len;
        if end > raw_wal.len() {
            return Err(io::Error::new(
                io::ErrorKind::InvalidData,
                "truncated PFWL frame payload",
            ));
        }
        let payload = &raw_wal[cursor + PFWL_HEADER_LEN..end];
        if crc32_ieee(payload) != expected_crc {
            return Err(io::Error::new(
                io::ErrorKind::InvalidData,
                "corrupted inner PFWL frame CRC32",
            ));
        }
        let _ = std::str::from_utf8(payload).map_err(|_| {
            io::Error::new(io::ErrorKind::InvalidData, "non-UTF-8 PFWL frame payload")
        })?;
        if tx_id > max_tx {
            max_tx = tx_id;
        }
        frames += 1;
        cursor = end;
    }

    Ok((frames, max_tx))
}

/// Pure byte-level log-compacting `PFWL` stream scanner:
/// Drops superseded `PutSequence` (`op = 1`) / `DeleteSequence` (`op = 2`) frames for the same `"id"`,
/// and drops superseded `UpsertMembership` (`op = 3`), `UpsertSession` (`op = 4`), and `UpsertBooking` (`op = 5`)
/// frames sharing the same primary key while preserving exact monotonic ACID revision order!
pub fn compact_pfwl_frames_raw(raw_wal: &[u8]) -> io::Result<(Vec<u8>, u64, usize, usize)> {
    let mut cursor = 0usize;
    let mut parsed_frames: Vec<(usize, usize, Option<String>)> = Vec::new();
    let mut latest_by_entity_key: HashMap<String, usize> = HashMap::new();
    let mut max_tx = 0u64;

    while cursor < raw_wal.len() {
        if cursor + PFWL_HEADER_LEN > raw_wal.len() {
            break;
        }
        if raw_wal[cursor..cursor + 4] != WAL_MAGIC || raw_wal[cursor + 4] != PFWL_VERSION {
            break;
        }
        let op = raw_wal[cursor + 5];
        let tx_id = u64::from_le_bytes(raw_wal[cursor + 6..cursor + 14].try_into().unwrap());
        let payload_len =
            u32::from_le_bytes(raw_wal[cursor + 14..cursor + 18].try_into().unwrap()) as usize;
        let expected_crc =
            u32::from_le_bytes(raw_wal[cursor + 18..cursor + 22].try_into().unwrap());
        let end = cursor + PFWL_HEADER_LEN + payload_len;
        if end > raw_wal.len() {
            break;
        }
        let payload = &raw_wal[cursor + PFWL_HEADER_LEN..end];
        if crc32_ieee(payload) != expected_crc {
            break;
        }
        if tx_id > max_tx {
            max_tx = tx_id;
        }

        let entity_key = std::str::from_utf8(payload)
            .ok()
            .and_then(|s| parse_json(s).ok())
            .and_then(|json| match op {
                1 | 2 => json.get("id").and_then(|v| v.as_str()).map(|id| format!("seq:{id}")),
                3 => json
                    .get("passId")
                    .and_then(|v| v.as_str())
                    .map(|id| format!("pass:{id}")),
                4 => json
                    .get("sessionId")
                    .and_then(|v| v.as_str())
                    .map(|id| format!("sess:{id}")),
                5 => json
                    .get("bookingId")
                    .and_then(|v| v.as_str())
                    .map(|id| format!("bk:{id}")),
                _ => None,
            });

        let idx = parsed_frames.len();
        if let Some(ref k) = entity_key {
            latest_by_entity_key.insert(k.clone(), idx);
        }
        parsed_frames.push((cursor, end, entity_key));
        cursor = end;
    }

    let before = parsed_frames.len();
    let mut compacted = Vec::with_capacity(cursor);
    let mut after = 0usize;

    for (idx, (start, end, key)) in parsed_frames.iter().enumerate() {
        if let Some(ref k) = key {
            if latest_by_entity_key.get(k).copied() != Some(idx) {
                continue;
            }
            // If the latest sequence frame is a DeleteSequence (`op = 2`), omit both puts and tombstone
            if raw_wal[*start + 5] == 2 {
                continue;
            }
        }
        compacted.extend_from_slice(&raw_wal[*start..*end]);
        after += 1;
    }

    Ok((compacted, max_tx, before, after))
}

/// Seals compacted `PFWL` bytes inside a 32-byte CRC32-verified `PFWS` snapshot envelope.
pub fn encode_pfws_snapshot(
    wal_bytes: &[u8],
    tx_revision: u64,
    created_unix_sec: u64,
) -> io::Result<(Vec<u8>, u32)> {
    let (_, max_tx) = verify_pfwl_stream(wal_bytes)?;
    let effective_rev = tx_revision.max(max_tx);
    let len_u32 = u32::try_from(wal_bytes.len())
        .map_err(|_| io::Error::new(io::ErrorKind::InvalidInput, "WAL exceeds 4 GiB"))?;

    let mut prefix = [0u8; 28];
    prefix[0..4].copy_from_slice(&PFWS_MAGIC);
    prefix[4] = PFWS_VERSION;
    prefix[8..16].copy_from_slice(&created_unix_sec.to_le_bytes());
    prefix[16..24].copy_from_slice(&effective_rev.to_le_bytes());
    prefix[24..28].copy_from_slice(&len_u32.to_le_bytes());

    let mut crc_buf = Vec::with_capacity(28 + wal_bytes.len());
    crc_buf.extend_from_slice(&prefix);
    crc_buf.extend_from_slice(wal_bytes);
    let outer_crc = crc32_ieee(&crc_buf);

    let mut envelope = Vec::with_capacity(PFWS_HEADER_LEN + wal_bytes.len());
    envelope.extend_from_slice(&prefix);
    envelope.extend_from_slice(&outer_crc.to_le_bytes());
    envelope.extend_from_slice(wal_bytes);
    Ok((envelope, outer_crc))
}

/// Verifies both outer `PFWS` envelope CRC32 and every inner `PFWL` frame CRC32.
pub fn decode_pfws_snapshot(envelope: &[u8]) -> io::Result<DecodedWalSnapshot> {
    if envelope.len() < PFWS_HEADER_LEN {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "PFWS snapshot shorter than 32-byte header",
        ));
    }
    if envelope[0..4] != PFWS_MAGIC || envelope[4] != PFWS_VERSION || envelope[5..8] != [0, 0, 0] {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "invalid PFWS snapshot magic, version, or reserved bytes",
        ));
    }
    let created_unix_sec = u64::from_le_bytes(envelope[8..16].try_into().unwrap());
    let tx_revision = u64::from_le_bytes(envelope[16..24].try_into().unwrap());
    let wal_len = u32::from_le_bytes(envelope[24..28].try_into().unwrap()) as usize;
    let expected_crc = u32::from_le_bytes(envelope[28..32].try_into().unwrap());

    if envelope.len() != PFWS_HEADER_LEN + wal_len {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "PFWS snapshot byte length mismatch",
        ));
    }

    let wal_slice = &envelope[PFWS_HEADER_LEN..];
    let mut crc_buf = Vec::with_capacity(28 + wal_len);
    crc_buf.extend_from_slice(&envelope[0..28]);
    crc_buf.extend_from_slice(wal_slice);
    let actual_crc = crc32_ieee(&crc_buf);
    if actual_crc != expected_crc {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "PFWS outer CRC32 verification failed",
        ));
    }

    let (verified_inner_frames, _) = verify_pfwl_stream(wal_slice)?;
    Ok(DecodedWalSnapshot {
        tx_revision,
        created_unix_sec,
        crc32: actual_crc,
        wal_frames_bytes: wal_slice.to_vec(),
        verified_inner_frames,
    })
}

pub fn write_atomic_file(target: &Path, bytes: &[u8]) -> io::Result<()> {
    if let Some(parent) = target.parent() {
        if !parent.as_os_str().is_empty() {
            fs::create_dir_all(parent)?;
        }
    }
    let nonce = TEMP_FILE_NONCE.fetch_add(1, Ordering::Relaxed);
    let tmp_name = format!(
        ".{}.tmp-{}-{}",
        target
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or("snapshot.pfws"),
        std::process::id(),
        nonce
    );
    let tmp_path = target.with_file_name(tmp_name);
    {
        let mut f = OpenOptions::new()
            .create(true)
            .write(true)
            .truncate(true)
            .open(&tmp_path)?;
        f.write_all(bytes)?;
        f.sync_all()?;
    }
    fs::rename(&tmp_path, target)?;
    Ok(())
}

/// Compacts `raw_wal_bytes`, writes an atomic versioned `.pfws` archive + `latest.pfws` into
/// `snapshot_dir` (e.g. Cloud Run Gen2 GCS FUSE `/mnt/wal-archive` or persistent volume), and prunes old files.
pub fn write_wal_snapshot_to_dir(
    snapshot_dir: &Path,
    raw_wal_bytes: &[u8],
    tx_revision: u64,
    keep_latest: usize,
) -> io::Result<WalSnapshotMetadata> {
    fs::create_dir_all(snapshot_dir)?;
    let (compacted, max_tx, frames_before, frames_after) = compact_pfwl_frames_raw(raw_wal_bytes)?;
    let rev = tx_revision.max(max_tx);
    let ts = now_unix_sec();
    let (envelope, crc) = encode_pfws_snapshot(&compacted, rev, ts)?;

    let file_name = format!("wal-rev{rev:010}-ts{ts}.pfws");
    let versioned_path = snapshot_dir.join(&file_name);
    let latest_path = snapshot_dir.join(LATEST_SNAPSHOT_FILENAME);

    write_atomic_file(&versioned_path, &envelope)?;
    write_atomic_file(&latest_path, &envelope)?;

    let retained = prune_old_snapshots(snapshot_dir, keep_latest.max(1))?;
    Ok(WalSnapshotMetadata {
        snapshot_file: file_name,
        snapshot_path: versioned_path,
        tx_revision: rev,
        created_unix_sec: ts,
        wal_payload_bytes: compacted.len(),
        envelope_bytes: envelope.len(),
        frames_before,
        frames_after,
        crc32_hex: format!("{crc:08x}"),
        retained_snapshots: retained,
    })
}

pub fn list_wal_snapshots_in_dir(snapshot_dir: &Path) -> io::Result<Vec<String>> {
    if !snapshot_dir.exists() {
        return Ok(Vec::new());
    }
    let mut names = Vec::new();
    for entry in fs::read_dir(snapshot_dir)? {
        let entry = entry?;
        if let Some(name) = entry.file_name().to_str() {
            if name.starts_with("wal-rev") && name.ends_with(".pfws") {
                names.push(name.to_string());
            }
        }
    }
    names.sort();
    Ok(names)
}

pub fn prune_old_snapshots(snapshot_dir: &Path, keep_latest: usize) -> io::Result<usize> {
    let names = list_wal_snapshots_in_dir(snapshot_dir)?;
    if names.len() > keep_latest {
        let remove_count = names.len() - keep_latest;
        for name in names.iter().take(remove_count) {
            let _ = fs::remove_file(snapshot_dir.join(name));
        }
        Ok(keep_latest)
    } else {
        Ok(names.len())
    }
}

pub fn load_verified_snapshot_from_dir(
    snapshot_dir: &Path,
    specific_file: Option<&str>,
) -> io::Result<DecodedWalSnapshot> {
    let clean_name = specific_file
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or(LATEST_SNAPSHOT_FILENAME);

    if clean_name.contains('/') || clean_name.contains('\\') || clean_name.contains("..") {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "snapshot filename must not traverse directories",
        ));
    }
    let path = snapshot_dir.join(clean_name);
    let mut f = File::open(path)?;
    let mut buf = Vec::new();
    f.read_to_end(&mut buf)?;
    decode_pfws_snapshot(&buf)
}

/// Cloud Run scale-from-zero cold-start auto-recovery:
/// If `active_wal_path` is missing or 0 bytes and `snapshot_dir/latest.pfws` exists,
/// verifies `latest.pfws` and restores `active_wal_path` atomically before `PilatesRustDb::open`.
pub fn restore_latest_snapshot_if_wal_empty(
    active_wal_path: &Path,
    snapshot_dir: &Path,
) -> io::Result<Option<DecodedWalSnapshot>> {
    let non_empty = fs::metadata(active_wal_path)
        .map(|m| m.len() > 0)
        .unwrap_or(false);
    if non_empty {
        return Ok(None);
    }
    let latest_path = snapshot_dir.join(LATEST_SNAPSHOT_FILENAME);
    if !latest_path.exists() {
        return Ok(None);
    }
    let decoded = load_verified_snapshot_from_dir(snapshot_dir, Some(LATEST_SNAPSHOT_FILENAME))?;
    write_atomic_file(active_wal_path, &decoded.wal_frames_bytes)?;
    Ok(Some(decoded))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_compaction_snapshot_pruning_traversal_and_corruption_rejection() {
        let mut raw = Vec::new();
        raw.extend_from_slice(
            &encode_pfwl_frame(1, 1, r#"{"id":"seq-a","title":"초안"}"#.as_bytes()).unwrap(),
        );
        raw.extend_from_slice(
            &encode_pfwl_frame(1, 2, r#"{"id":"seq-a","title":"최종본"}"#.as_bytes()).unwrap(),
        );
        raw.extend_from_slice(
            &encode_pfwl_frame(1, 3, r#"{"id":"seq-temp","title":"임시"}"#.as_bytes()).unwrap(),
        );
        raw.extend_from_slice(
            &encode_pfwl_frame(2, 4, r#"{"id":"seq-temp"}"#.as_bytes()).unwrap(),
        );
        raw.extend_from_slice(
            &encode_pfwl_frame(
                5,
                5,
                r#"{"bookingId":"bk-01","sessionId":"s1","memberAlias":"1번 기구","passId":"p1","status":"confirmed"}"#.as_bytes(),
            )
            .unwrap(),
        );

        let dir = std::env::temp_dir().join(format!("pf-wal-snap-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);

        let meta1 = write_wal_snapshot_to_dir(&dir, &raw, 5, 2).unwrap();
        assert_eq!(meta1.frames_before, 5);
        assert_eq!(meta1.frames_after, 2); // latest seq-a + bk-01 (seq-temp deleted!)

        let _ = write_wal_snapshot_to_dir(&dir, &raw, 6, 2).unwrap();
        let meta3 = write_wal_snapshot_to_dir(&dir, &raw, 7, 2).unwrap();
        assert_eq!(meta3.retained_snapshots, 2);

        // Path traversal must be rejected
        assert!(load_verified_snapshot_from_dir(&dir, Some("../etc/passwd")).is_err());

        // Cold-start auto-restore populates empty WAL path cleanly
        let cold_wal = dir.join("cold-boot.wal");
        let restored = restore_latest_snapshot_if_wal_empty(&cold_wal, &dir)
            .unwrap()
            .expect("should auto-restore latest.pfws");
        assert_eq!(restored.tx_revision, 7);
        assert_eq!(restored.verified_inner_frames, 2);

        // 1-bit flip in latest.pfws must be rejected by CRC32
        let latest_path = dir.join(LATEST_SNAPSHOT_FILENAME);
        let mut bytes = fs::read(&latest_path).unwrap();
        let last_idx = bytes.len() - 1;
        bytes[last_idx] ^= 0x01;
        assert!(decode_pfws_snapshot(&bytes).is_err());

        let _ = fs::remove_dir_all(&dir);
    }
}
