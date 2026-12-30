import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InstructorScheduleOccurrence } from '../../types/instructorSchedule';
import { buildClassCalendar, calendarSlots, type CalendarSource } from './classCalendar';
import { TIME_WINDOWS, inBookingWindow } from './bookingFilters';
import { classGapLabel, durationLabel, endAfter } from './lessonTime';

const date = '2027-03-01';
const row: InstructorScheduleOccurrence = {
  id: 'secret-id',
  classId: 'private-class',
  originalDate: date,
  date,
  startTime: '09:30',
  endTime: '10:20',
  title: '개인 수업\r\nLOCATION:private-room',
  locationId: 'private-room',
  participantAlias: '저녁 개인반',
  notes: '강사용 메모',
  status: 'scheduled',
};

describe('수업 달력 파일', () => {
  beforeEach(() => {
    vi.stubGlobal('crypto', webcrypto);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps only the latest valid class times, in order and free of private labels', async () => {
    const source: CalendarSource = {
      kind: 'instructor',
      rows: [
        { ...row, id: 'evening', startTime: '20:30', endTime: '21:20' },
        row,
        row,
        { ...row, id: 'invalid-day', date: '2027-02-30' },
        { ...row, id: 'invalid-time', startTime: '07:65' },
        { ...row, id: 'no-end', endTime: row.startTime },
        { ...row, id: 'midnight', endTime: '00:05' },
        { ...row, id: 'cancel', status: 'cancelled' },
        { ...row, id: 'closed', status: 'closed' },
        { ...row, id: 'moved' },
        { ...row, id: 'moved', status: 'moved' },
      ],
    };
    expect(calendarSlots(source)).toEqual([
      { id: row.id, date, startTime: '09:30', endTime: '10:20' },
      { id: 'evening', date, startTime: '20:30', endTime: '21:20' },
    ]);
    const ics = await buildClassCalendar(source, new Date('2027-02-28T18:51:46.123Z'));
    expect(ics).toContain(
      'DTSTAMP:20270228T185146Z\r\nDTSTART:20270301T093000\r\nDTEND:20270301T102000\r\n',
    );
    expect(ics?.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain('CLASS:PRIVATE\r\n');
    expect(ics).not.toMatch(/LOCATION|private|secret|저녁|메모|개인|evening/);
    expect(ics?.endsWith('END:VCALENDAR\r\n')).toBe(true);
    for (const line of ics!.split('\r\n')) {
      expect(new TextEncoder().encode(line).byteLength).toBeLessThanOrEqual(75);
    }
  });

  it('exports only confirmed member reservations and keeps IDs stable across time edits', async () => {
    const member = { ...row, myState: 'BOOKED' as const, occurrenceStatus: 'scheduled' as const };
    const source: CalendarSource = {
      kind: 'member',
      rows: [
        member,
        { ...member, id: 'waitlist', myState: 'WAITLISTED' },
        { ...member, id: 'free', myState: 'NONE' },
        { ...member, id: 'cancelled', occurrenceStatus: 'cancelled' },
        { ...member, id: 'changed', occurrenceStatus: 'moved' },
      ],
    };
    const first = await buildClassCalendar(source);
    expect(first?.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(first).toContain('SUMMARY:예약 체험 · 필라테스 수업');
    const next = await buildClassCalendar({
      kind: 'member',
      rows: [{ ...member, startTime: '09:45' }],
    });
    const teacher = await buildClassCalendar({ kind: 'instructor', rows: [row] });
    const uid = (text: string | null) => text?.match(/^UID:[^\r\n]+/m)?.[0];
    expect(uid(first)).toMatch(/^UID:[0-9a-f]{32}@pilates-flow.local$/);
    expect(uid(first)).toEqual(uid(next));
    expect(uid(first)).not.toEqual(uid(teacher));
    expect(
      await buildClassCalendar({ kind: 'member', rows: [{ ...member, myState: 'WAITLISTED' }] }),
    ).toBeNull();
  });
});

describe('local lesson times', () => {
  it('matches time filters without overlap at noon or six', () => {
    for (const [value, expected] of [
      ['00:00', 'morning'],
      ['11:59', 'morning'],
      ['12:00', 'afternoon'],
      ['17:59', 'afternoon'],
      ['18:00', 'evening'],
      ['23:59', 'evening'],
    ]) {
      expect(
        TIME_WINDOWS.slice(1)
          .filter((window) => inBookingWindow(value, window))
          .map((window) => window.value),
      ).toEqual([expected]);
    }
  });
  it('never rolls over into tomorrow or silently normalizes an invalid input', () => {
    expect(endAfter('10:15', 50)).toBe('11:05');
    expect(endAfter('23:09', 50)).toBe('23:59');
    expect(endAfter('23:10', 50)).toBeNull();
    expect(endAfter('07:72', 10)).toBeNull();
    expect(endAfter('', 50)).toBeNull();
    expect(endAfter('10:00', 0)).toBeNull();
    expect(durationLabel(59.8)).toBe('1분');
    expect(durationLabel(305)).toBe('5분 5초');
    expect(classGapLabel(180)).toBe('3시간');
    expect(classGapLabel(187)).toBe('3시간 7분');
  });
});
