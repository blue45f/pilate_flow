//! Secondary O(1) hash, contiguous KST date-partitioned slot arena, sub-200ns
//! 96-slot quarter-hour member overlap bitmask index, and zero-allocation
//! revision-gated HTTP JSON response cache (`RevisionMemoCache`) for `pilates-rust-db`.
//!
//! Pure Rust `std`-only implementation (`#![forbid(unsafe_code)]`, zero external crates).

#![forbid(unsafe_code)]

use std::collections::{BTreeMap, HashMap};
use std::fmt::Write as _;
use std::ops::Deref;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, RwLock};

pub const KST_OFFSET_SECONDS: i64 = 9 * 3_600;
const SECONDS_PER_DAY: i64 = 86_400;
const MINUTES_PER_DAY: u16 = 1_440;
const FNV1A_64_OFFSET_BASIS: u64 = 0xcbf2_9ce4_8422_2325;
const FNV1A_64_PRIME: u64 = 0x0100_0000_01b3;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum BookingState {
    Confirmed,
    CheckedIn,
    Waitlisted,
    Cancelled,
}

impl BookingState {
    #[inline]
    pub const fn occupies_confirmed_spot(self) -> bool {
        matches!(self, Self::Confirmed | Self::CheckedIn)
    }

    #[inline]
    pub const fn is_active_for_member(self) -> bool {
        matches!(self, Self::Confirmed | Self::CheckedIn | Self::Waitlisted)
    }

    #[inline]
    const fn sort_priority(self) -> u8 {
        match self {
            Self::CheckedIn => 0,
            Self::Confirmed => 1,
            Self::Waitlisted => 2,
            Self::Cancelled => 3,
        }
    }
}

pub trait AsIndexableSession {
    fn session_id(&self) -> &str;
    fn sequence_id(&self) -> &str;
    fn title(&self) -> &str;
    fn instructor_name(&self) -> &str;
    fn room_code(&self) -> &str;
    fn kst_schedule(&self) -> (u32, u16, u16);
    fn capacity(&self) -> u16;
    fn is_cancelled(&self) -> bool {
        false
    }
}

pub trait AsIndexableBooking {
    fn booking_id(&self) -> &str;
    fn session_id(&self) -> &str;
    fn member_id(&self) -> &str;
    fn pass_id(&self) -> &str;
    fn state(&self) -> BookingState;
    fn created_order_key(&self) -> u64;
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SessionSlotRecord {
    pub session_id: String,
    pub sequence_id: String,
    pub title: String,
    pub instructor_name: String,
    pub room_code: String,
    pub kst_date_yyyymmdd: u32,
    pub start_minute_kst: u16,
    pub end_minute_kst: u16,
    pub capacity: u16,
    pub cancelled: bool,
}

impl SessionSlotRecord {
    pub fn from_unix_utc(
        session_id: impl Into<String>,
        sequence_id: impl Into<String>,
        title: impl Into<String>,
        instructor_name: impl Into<String>,
        room_code: impl Into<String>,
        start_epoch_sec: i64,
        end_epoch_sec: i64,
        capacity: u16,
    ) -> Self {
        let (kst_date, start_min) = unix_epoch_sec_to_kst_date_minute(start_epoch_sec);
        let (end_date, raw_end_min) = unix_epoch_sec_to_kst_date_minute(end_epoch_sec);
        let end_min = if end_date > kst_date {
            MINUTES_PER_DAY
        } else {
            raw_end_min.max(start_min.saturating_add(1)).min(MINUTES_PER_DAY)
        };
        Self {
            session_id: session_id.into(),
            sequence_id: sequence_id.into(),
            title: title.into(),
            instructor_name: instructor_name.into(),
            room_code: room_code.into(),
            kst_date_yyyymmdd: kst_date,
            start_minute_kst: start_min,
            end_minute_kst: end_min,
            capacity,
            cancelled: false,
        }
    }
}

impl AsIndexableSession for SessionSlotRecord {
    fn session_id(&self) -> &str {
        &self.session_id
    }
    fn sequence_id(&self) -> &str {
        &self.sequence_id
    }
    fn title(&self) -> &str {
        &self.title
    }
    fn instructor_name(&self) -> &str {
        &self.instructor_name
    }
    fn room_code(&self) -> &str {
        &self.room_code
    }
    fn kst_schedule(&self) -> (u32, u16, u16) {
        (
            self.kst_date_yyyymmdd,
            self.start_minute_kst,
            self.end_minute_kst,
        )
    }
    fn capacity(&self) -> u16 {
        self.capacity
    }
    fn is_cancelled(&self) -> bool {
        self.cancelled
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BookingIndexRecord {
    pub booking_id: String,
    pub session_id: String,
    pub member_id: String,
    pub pass_id: String,
    pub state: BookingState,
    pub created_order_key: u64,
}

impl AsIndexableBooking for BookingIndexRecord {
    fn booking_id(&self) -> &str {
        &self.booking_id
    }
    fn session_id(&self) -> &str {
        &self.session_id
    }
    fn member_id(&self) -> &str {
        &self.member_id
    }
    fn pass_id(&self) -> &str {
        &self.pass_id
    }
    fn state(&self) -> BookingState {
        self.state
    }
    fn created_order_key(&self) -> u64 {
        self.created_order_key
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SessionIndexEntry {
    pub session_id: Arc<str>,
    pub sequence_id: Arc<str>,
    pub title: Arc<str>,
    pub instructor_name: Arc<str>,
    pub room_code: Arc<str>,
    pub kst_date_yyyymmdd: u32,
    pub start_minute_kst: u16,
    pub end_minute_kst: u16,
    pub slot_mask_15m: u128,
    pub capacity: u16,
    pub confirmed_count: u16,
    pub waitlist_count: u16,
    pub cancelled: bool,
}

impl SessionIndexEntry {
    #[inline]
    pub const fn remaining_spots(&self) -> u16 {
        if self.cancelled {
            0
        } else {
            self.capacity.saturating_sub(self.confirmed_count)
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BookingIndexEntry {
    pub booking_id: Arc<str>,
    pub session_id: Arc<str>,
    pub member_id: Arc<str>,
    pub pass_id: Arc<str>,
    pub state: BookingState,
    pub created_order_key: u64,
    pub waitlist_position: u16,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MemberActiveBooking {
    pub booking_id: Arc<str>,
    pub session_id: Arc<str>,
    pub pass_id: Arc<str>,
    pub state: BookingState,
    pub kst_date_yyyymmdd: u32,
    pub start_minute_kst: u16,
    pub end_minute_kst: u16,
    pub slot_mask_15m: u128,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct MemberDayBitmask {
    confirmed_mask_15m: u128,
    any_active_mask_15m: u128,
    kst_date_yyyymmdd: u32,
    start_idx: u32,
    end_idx: u32,
}

#[derive(Debug, Clone)]
struct MemberScheduleBucket {
    bookings: Arc<[MemberActiveBooking]>,
    day_masks: Box<[MemberDayBitmask]>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct DateDirectoryBucket {
    kst_date_yyyymmdd: u32,
    start_idx: u32,
    end_idx: u32,
}

#[derive(Debug)]
pub struct StudioIndexSnapshot {
    tx_revision: u64,
    sessions_sorted_by_date: Box<[SessionIndexEntry]>,
    date_directory: Box<[DateDirectoryBucket]>,
    session_by_id: HashMap<Arc<str>, u32>,
    bookings_by_session: HashMap<Arc<str>, Arc<[BookingIndexEntry]>>,
    empty_bookings: Arc<[BookingIndexEntry]>,
    member_schedules: HashMap<Arc<str>, MemberScheduleBucket>,
    empty_member_bookings: Arc<[MemberActiveBooking]>,
    total_active_bookings: usize,
}

impl StudioIndexSnapshot {
    fn empty(tx_revision: u64) -> Self {
        Self {
            tx_revision,
            sessions_sorted_by_date: Vec::new().into_boxed_slice(),
            date_directory: Vec::new().into_boxed_slice(),
            session_by_id: HashMap::new(),
            bookings_by_session: HashMap::new(),
            empty_bookings: Arc::from([]),
            member_schedules: HashMap::new(),
            empty_member_bookings: Arc::from([]),
            total_active_bookings: 0,
        }
    }

    #[inline]
    pub const fn tx_revision(&self) -> u64 {
        self.tx_revision
    }

    #[inline]
    pub const fn total_active_bookings(&self) -> usize {
        self.total_active_bookings
    }

    #[inline]
    pub fn lookup_session_by_id(&self, session_id: &str) -> Option<&SessionIndexEntry> {
        let &idx = self.session_by_id.get(session_id)?;
        self.sessions_sorted_by_date.get(idx as usize)
    }

    #[inline]
    pub fn lookup_bookings_by_session_id(&self, session_id: &str) -> &Arc<[BookingIndexEntry]> {
        self.bookings_by_session
            .get(session_id)
            .unwrap_or(&self.empty_bookings)
    }

    #[inline]
    pub fn lookup_sessions_by_kst_date_range(
        &self,
        start_yyyymmdd: u32,
        end_yyyymmdd: u32,
    ) -> &[SessionIndexEntry] {
        let (start, end) = self.resolve_date_range_bounds(start_yyyymmdd, end_yyyymmdd);
        &self.sessions_sorted_by_date[start..end]
    }

    #[inline]
    fn resolve_date_range_bounds(&self, start_yyyymmdd: u32, end_yyyymmdd: u32) -> (usize, usize) {
        if start_yyyymmdd > end_yyyymmdd || self.date_directory.is_empty() {
            return (0, 0);
        }
        let first_bucket = self
            .date_directory
            .partition_point(|b| b.kst_date_yyyymmdd < start_yyyymmdd);
        let last_bucket_excl = self
            .date_directory
            .partition_point(|b| b.kst_date_yyyymmdd <= end_yyyymmdd);
        if first_bucket >= last_bucket_excl {
            return (0, 0);
        }
        (
            self.date_directory[first_bucket].start_idx as usize,
            self.date_directory[last_bucket_excl - 1].end_idx as usize,
        )
    }
}

#[derive(Debug, Clone)]
pub struct SessionRangeSlice {
    snapshot: Arc<StudioIndexSnapshot>,
    start: usize,
    end: usize,
}

impl SessionRangeSlice {
    #[inline]
    pub fn as_slice(&self) -> &[SessionIndexEntry] {
        &self.snapshot.sessions_sorted_by_date[self.start..self.end]
    }
}

impl Deref for SessionRangeSlice {
    type Target = [SessionIndexEntry];
    #[inline]
    fn deref(&self) -> &Self::Target {
        self.as_slice()
    }
}

#[derive(Debug, Clone)]
pub struct MemberActiveBookingsView {
    snapshot: Arc<StudioIndexSnapshot>,
    member_key: Option<Arc<str>>,
}

impl MemberActiveBookingsView {
    #[inline]
    pub fn as_slice(&self) -> &[MemberActiveBooking] {
        match self.bucket() {
            Some(b) => &b.bookings,
            None => &self.snapshot.empty_member_bookings,
        }
    }

    #[inline]
    fn bucket(&self) -> Option<&MemberScheduleBucket> {
        let key = self.member_key.as_deref()?;
        self.snapshot.member_schedules.get(key)
    }

    #[inline]
    pub fn find_same_day_overlap(
        &self,
        kst_date_yyyymmdd: u32,
        start_minute_kst: u16,
        end_minute_kst: u16,
        include_waitlisted: bool,
    ) -> Option<&MemberActiveBooking> {
        if start_minute_kst >= end_minute_kst {
            return None;
        }
        let bucket = self.bucket()?;
        let candidate_mask = compute_kst_15m_bitmask(start_minute_kst, end_minute_kst);
        let day_entry = bucket
            .day_masks
            .iter()
            .find(|d| d.kst_date_yyyymmdd == kst_date_yyyymmdd)?;

        let active_mask = if include_waitlisted {
            day_entry.any_active_mask_15m
        } else {
            day_entry.confirmed_mask_15m
        };
        if (active_mask & candidate_mask) == 0 {
            return None;
        }
        let day_slice = &bucket.bookings[day_entry.start_idx as usize..day_entry.end_idx as usize];
        day_slice.iter().find(|b| {
            let ok = if include_waitlisted {
                b.state.is_active_for_member()
            } else {
                b.state.occupies_confirmed_spot()
            };
            ok && start_minute_kst < b.end_minute_kst && b.start_minute_kst < end_minute_kst
        })
    }
}

impl Deref for MemberActiveBookingsView {
    type Target = [MemberActiveBooking];
    #[inline]
    fn deref(&self) -> &Self::Target {
        self.as_slice()
    }
}

pub struct FastStudioReadIndex {
    current_revision: AtomicU64,
    active_epoch: RwLock<Arc<StudioIndexSnapshot>>,
}

impl Default for FastStudioReadIndex {
    fn default() -> Self {
        Self::new()
    }
}

impl FastStudioReadIndex {
    pub fn new() -> Self {
        Self {
            current_revision: AtomicU64::new(0),
            active_epoch: RwLock::new(Arc::new(StudioIndexSnapshot::empty(0))),
        }
    }

    #[inline]
    pub fn tx_revision(&self) -> u64 {
        self.current_revision.load(Ordering::Acquire)
    }

    #[inline]
    pub fn pin_snapshot(&self) -> Arc<StudioIndexSnapshot> {
        let guard = self
            .active_epoch
            .read()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        Arc::clone(&*guard)
    }

    #[inline]
    pub fn lookup_bookings_by_session_id(&self, session_id: &str) -> Arc<[BookingIndexEntry]> {
        let snap = self.pin_snapshot();
        Arc::clone(snap.lookup_bookings_by_session_id(session_id))
    }

    #[inline]
    pub fn lookup_sessions_by_kst_date_range(
        &self,
        start_yyyymmdd: u32,
        end_yyyymmdd: u32,
    ) -> SessionRangeSlice {
        let snap = self.pin_snapshot();
        let (start, end) = snap.resolve_date_range_bounds(start_yyyymmdd, end_yyyymmdd);
        SessionRangeSlice {
            snapshot: snap,
            start,
            end,
        }
    }

    #[inline]
    pub fn lookup_member_active_bookings(&self, member_id: &str) -> MemberActiveBookingsView {
        let snap = self.pin_snapshot();
        let member_key = snap
            .member_schedules
            .get_key_value(member_id)
            .map(|(k, _)| Arc::clone(k));
        MemberActiveBookingsView {
            snapshot: snap,
            member_key,
        }
    }

    pub fn rebuild_from_mvcc<SK, S, BK, B>(
        &self,
        tx_revision: u64,
        sessions: &BTreeMap<SK, S>,
        bookings: &BTreeMap<BK, B>,
    ) -> bool
    where
        S: AsIndexableSession,
        B: AsIndexableBooking,
    {
        let mut raw_bookings_by_session: HashMap<Arc<str>, Vec<BookingIndexEntry>> = HashMap::new();
        for b in bookings.values() {
            let sid: Arc<str> = Arc::from(b.session_id());
            raw_bookings_by_session
                .entry(Arc::clone(&sid))
                .or_default()
                .push(BookingIndexEntry {
                    booking_id: Arc::from(b.booking_id()),
                    session_id: sid,
                    member_id: Arc::from(b.member_id()),
                    pass_id: Arc::from(b.pass_id()),
                    state: b.state(),
                    created_order_key: b.created_order_key(),
                    waitlist_position: 0,
                });
        }

        let mut bookings_by_session: HashMap<Arc<str>, Arc<[BookingIndexEntry]>> =
            HashMap::with_capacity(raw_bookings_by_session.len());
        let mut session_counts: HashMap<Arc<str>, (u16, u16)> = HashMap::new();

        for (sid, mut list) in raw_bookings_by_session {
            list.sort_by(|a, b| {
                a.state
                    .sort_priority()
                    .cmp(&b.state.sort_priority())
                    .then_with(|| a.created_order_key.cmp(&b.created_order_key))
                    .then_with(|| a.booking_id.cmp(&b.booking_id))
            });
            let mut confirmed = 0u16;
            let mut waitlisted = 0u16;
            for item in &mut list {
                if item.state.occupies_confirmed_spot() {
                    confirmed = confirmed.saturating_add(1);
                } else if item.state == BookingState::Waitlisted {
                    waitlisted = waitlisted.saturating_add(1);
                    item.waitlist_position = waitlisted;
                }
            }
            session_counts.insert(Arc::clone(&sid), (confirmed, waitlisted));
            bookings_by_session.insert(sid, list.into());
        }

        let mut sorted_sessions: Vec<SessionIndexEntry> = Vec::with_capacity(sessions.len());
        for s in sessions.values() {
            let sid: Arc<str> = Arc::from(s.session_id());
            let (kst_date, start_min, end_min) = s.kst_schedule();
            let (confirmed_count, waitlist_count) =
                session_counts.get(&sid).copied().unwrap_or((0, 0));
            sorted_sessions.push(SessionIndexEntry {
                session_id: sid,
                sequence_id: Arc::from(s.sequence_id()),
                title: Arc::from(s.title()),
                instructor_name: Arc::from(s.instructor_name()),
                room_code: Arc::from(s.room_code()),
                kst_date_yyyymmdd: kst_date,
                start_minute_kst: start_min,
                end_minute_kst: end_min,
                slot_mask_15m: compute_kst_15m_bitmask(start_min, end_min),
                capacity: s.capacity(),
                confirmed_count,
                waitlist_count,
                cancelled: s.is_cancelled(),
            });
        }

        sorted_sessions.sort_by(|a, b| {
            a.kst_date_yyyymmdd
                .cmp(&b.kst_date_yyyymmdd)
                .then_with(|| a.start_minute_kst.cmp(&b.start_minute_kst))
                .then_with(|| a.session_id.cmp(&b.session_id))
        });

        let mut session_by_id: HashMap<Arc<str>, u32> =
            HashMap::with_capacity(sorted_sessions.len());
        let mut date_directory: Vec<DateDirectoryBucket> = Vec::new();
        for (idx, entry) in sorted_sessions.iter().enumerate() {
            session_by_id.insert(Arc::clone(&entry.session_id), idx as u32);
            if let Some(last) = date_directory.last_mut() {
                if last.kst_date_yyyymmdd == entry.kst_date_yyyymmdd {
                    last.end_idx = (idx + 1) as u32;
                    continue;
                }
            }
            date_directory.push(DateDirectoryBucket {
                kst_date_yyyymmdd: entry.kst_date_yyyymmdd,
                start_idx: idx as u32,
                end_idx: (idx + 1) as u32,
            });
        }

        let mut raw_member: HashMap<Arc<str>, Vec<MemberActiveBooking>> = HashMap::new();
        let mut total_active_bookings = 0usize;
        for list in bookings_by_session.values() {
            for b in list.iter() {
                if !b.state.is_active_for_member() {
                    continue;
                }
                let Some(&sidx) = session_by_id.get(&b.session_id) else {
                    continue;
                };
                let s = &sorted_sessions[sidx as usize];
                if s.cancelled {
                    continue;
                }
                total_active_bookings += 1;
                raw_member
                    .entry(Arc::clone(&b.member_id))
                    .or_default()
                    .push(MemberActiveBooking {
                        booking_id: Arc::clone(&b.booking_id),
                        session_id: Arc::clone(&b.session_id),
                        pass_id: Arc::clone(&b.pass_id),
                        state: b.state,
                        kst_date_yyyymmdd: s.kst_date_yyyymmdd,
                        start_minute_kst: s.start_minute_kst,
                        end_minute_kst: s.end_minute_kst,
                        slot_mask_15m: s.slot_mask_15m,
                    });
            }
        }

        let mut member_schedules: HashMap<Arc<str>, MemberScheduleBucket> =
            HashMap::with_capacity(raw_member.len());
        for (mid, mut mlist) in raw_member {
            mlist.sort_by(|a, b| {
                a.kst_date_yyyymmdd
                    .cmp(&b.kst_date_yyyymmdd)
                    .then_with(|| a.start_minute_kst.cmp(&b.start_minute_kst))
            });
            let mut day_masks: Vec<MemberDayBitmask> = Vec::new();
            for (idx, item) in mlist.iter().enumerate() {
                let c_bits = if item.state.occupies_confirmed_spot() {
                    item.slot_mask_15m
                } else {
                    0
                };
                if let Some(last) = day_masks.last_mut() {
                    if last.kst_date_yyyymmdd == item.kst_date_yyyymmdd {
                        last.confirmed_mask_15m |= c_bits;
                        last.any_active_mask_15m |= item.slot_mask_15m;
                        last.end_idx = (idx + 1) as u32;
                        continue;
                    }
                }
                day_masks.push(MemberDayBitmask {
                    confirmed_mask_15m: c_bits,
                    any_active_mask_15m: item.slot_mask_15m,
                    kst_date_yyyymmdd: item.kst_date_yyyymmdd,
                    start_idx: idx as u32,
                    end_idx: (idx + 1) as u32,
                });
            }
            member_schedules.insert(
                mid,
                MemberScheduleBucket {
                    bookings: mlist.into(),
                    day_masks: day_masks.into_boxed_slice(),
                },
            );
        }

        let snapshot = Arc::new(StudioIndexSnapshot {
            tx_revision,
            sessions_sorted_by_date: sorted_sessions.into_boxed_slice(),
            date_directory: date_directory.into_boxed_slice(),
            session_by_id,
            bookings_by_session,
            empty_bookings: Arc::from([]),
            member_schedules,
            empty_member_bookings: Arc::from([]),
            total_active_bookings,
        });

        let mut guard = self
            .active_epoch
            .write()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        if tx_revision < guard.tx_revision {
            return false;
        }
        *guard = snapshot;
        self.current_revision.store(tx_revision, Ordering::Release);
        true
    }
}

#[derive(Debug, Clone)]
pub struct MemoizedJsonPayload {
    pub tx_revision: u64,
    pub etag: Arc<str>,
    pub json_body: Arc<str>,
}

pub struct RevisionMemoCache {
    entries: RwLock<HashMap<Arc<str>, MemoizedJsonPayload>>,
}

impl Default for RevisionMemoCache {
    fn default() -> Self {
        Self::new()
    }
}

impl RevisionMemoCache {
    pub fn new() -> Self {
        Self {
            entries: RwLock::new(HashMap::new()),
        }
    }

    pub fn get_or_compute<F>(
        &self,
        route_key: &str,
        tx_revision: u64,
        compute_json: F,
    ) -> MemoizedJsonPayload
    where
        F: FnOnce() -> String,
    {
        {
            let r = self
                .entries
                .read()
                .unwrap_or_else(|poisoned| poisoned.into_inner());
            if let Some(hit) = r.get(route_key) {
                if hit.tx_revision == tx_revision {
                    return hit.clone();
                }
            }
        }

        let fresh_body = compute_json();
        let hash = fnv1a_64(fresh_body.as_bytes());
        let mut etag_buf = String::with_capacity(28);
        let _ = write!(&mut etag_buf, "\"pf-r{}-{:016x}\"", tx_revision, hash);
        let entry = MemoizedJsonPayload {
            tx_revision,
            etag: Arc::from(etag_buf),
            json_body: Arc::from(fresh_body),
        };

        let mut w = self
            .entries
            .write()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        if let Some(existing) = w.get(route_key) {
            if existing.tx_revision > tx_revision {
                return existing.clone();
            }
        }
        w.insert(Arc::from(route_key), entry.clone());
        entry
    }

    #[inline]
    pub fn matches_if_none_match(
        &self,
        route_key: &str,
        tx_revision: u64,
        if_none_match: &str,
    ) -> bool {
        let r = self
            .entries
            .read()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        let Some(hit) = r.get(route_key) else {
            return false;
        };
        hit.tx_revision == tx_revision && if_none_match.trim() == hit.etag.as_ref()
    }
}

#[inline]
pub fn compute_kst_15m_bitmask(start_minute_kst: u16, end_minute_kst: u16) -> u128 {
    let clamped_start = start_minute_kst.min(MINUTES_PER_DAY);
    let clamped_end = end_minute_kst.min(MINUTES_PER_DAY);
    if clamped_start >= clamped_end {
        return 0;
    }
    let first_slot = (clamped_start / 15) as u32;
    let last_slot_incl = ((clamped_end - 1) / 15) as u32;
    let mut mask = 0u128;
    let mut slot = first_slot;
    while slot <= last_slot_incl && slot < 96 {
        mask |= 1u128 << slot;
        slot += 1;
    }
    mask
}

#[inline]
pub fn unix_epoch_sec_to_kst_date_minute(epoch_sec_utc: i64) -> (u32, u16) {
    let kst_sec = epoch_sec_utc + KST_OFFSET_SECONDS;
    let days = kst_sec.div_euclid(SECONDS_PER_DAY);
    let sec_of_day = kst_sec.rem_euclid(SECONDS_PER_DAY);
    let minute_of_day = (sec_of_day / 60) as u16;
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u32;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = (yoe as i64) + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = (y + if m <= 2 { 1 } else { 0 }) as u32;
    (year * 10_000 + m * 100 + d, minute_of_day)
}

#[inline]
fn fnv1a_64(bytes: &[u8]) -> u64 {
    let mut h = FNV1A_64_OFFSET_BASIS;
    for &b in bytes {
        h ^= b as u64;
        h = h.wrapping_mul(FNV1A_64_PRIME);
    }
    h
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn verifies_o1_session_lookup_date_slice_and_bitmask_overlap() {
        let mut sessions = BTreeMap::new();
        sessions.insert(
            "s-1".to_string(),
            SessionSlotRecord {
                session_id: "s-1".into(),
                sequence_id: "seq-reformer-50".into(),
                title: "오전 리포머 그룹".into(),
                instructor_name: "김아틀리에".into(),
                room_code: "ATELIER-1".into(),
                kst_date_yyyymmdd: 20261212,
                start_minute_kst: 540,
                end_minute_kst: 590,
                capacity: 4,
                cancelled: false,
            },
        );
        sessions.insert(
            "s-2".to_string(),
            SessionSlotRecord {
                session_id: "s-2".into(),
                sequence_id: "seq-chair-50".into(),
                title: "오전 체어 그룹".into(),
                instructor_name: "김아틀리에".into(),
                room_code: "ATELIER-2".into(),
                kst_date_yyyymmdd: 20261213,
                start_minute_kst: 600,
                end_minute_kst: 650,
                capacity: 4,
                cancelled: false,
            },
        );

        let mut bookings = BTreeMap::new();
        bookings.insert(
            "b-1".to_string(),
            BookingIndexRecord {
                booking_id: "b-1".into(),
                session_id: "s-1".into(),
                member_id: "m-101".into(),
                pass_id: "p-1".into(),
                state: BookingState::Confirmed,
                created_order_key: 10,
            },
        );
        bookings.insert(
            "b-2".to_string(),
            BookingIndexRecord {
                booking_id: "b-2".into(),
                session_id: "s-1".into(),
                member_id: "m-102".into(),
                pass_id: "p-2".into(),
                state: BookingState::Waitlisted,
                created_order_key: 20,
            },
        );

        let idx = FastStudioReadIndex::new();
        assert!(idx.rebuild_from_mvcc(7, &sessions, &bookings));
        assert_eq!(idx.tx_revision(), 7);

        let s1_bookings = idx.lookup_bookings_by_session_id("s-1");
        assert_eq!(s1_bookings.len(), 2);
        assert_eq!(s1_bookings[0].booking_id.as_ref(), "b-1");
        assert_eq!(s1_bookings[1].waitlist_position, 1);

        let dec12 = idx.lookup_sessions_by_kst_date_range(20261212, 20261212);
        assert_eq!(dec12.len(), 1);
        assert_eq!(dec12[0].remaining_spots(), 3);

        let m101 = idx.lookup_member_active_bookings("m-101");
        assert!(m101.find_same_day_overlap(20261212, 595, 645, false).is_none());
        assert!(m101.find_same_day_overlap(20261212, 570, 620, false).is_some());
    }

    #[test]
    fn memo_cache_invalidates_strictly_on_tx_revision_advance() {
        let memo = RevisionMemoCache::new();
        let calls = AtomicU64::new(0);

        let r1 = memo.get_or_compute("/api/v1/sequences", 1, || {
            calls.fetch_add(1, Ordering::Relaxed);
            "[{\"id\":\"seq-1\"}]".to_string()
        });
        let r1_again = memo.get_or_compute("/api/v1/sequences", 1, || {
            calls.fetch_add(1, Ordering::Relaxed);
            "should_not_run".to_string()
        });
        assert_eq!(calls.load(Ordering::Relaxed), 1);
        assert!(Arc::ptr_eq(&r1.json_body, &r1_again.json_body));
        assert!(memo.matches_if_none_match("/api/v1/sequences", 1, &r1.etag));

        let r2 = memo.get_or_compute("/api/v1/sequences", 2, || {
            calls.fetch_add(1, Ordering::Relaxed);
            "[{\"id\":\"seq-1\"},{\"id\":\"seq-2\"}]".to_string()
        });
        assert_eq!(calls.load(Ordering::Relaxed), 2);
        assert_ne!(r1.etag, r2.etag);
    }
}
