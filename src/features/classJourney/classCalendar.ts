import { isScheduleDate, scheduleTimeSchema } from '../../schemas/instructorScheduleSchema';
import type { InstructorScheduleOccurrence } from '../../types/instructorSchedule';
import type { MemberBookableSlot } from '../../utils/memberBookingBridge';

type TimeSlot = Pick<InstructorScheduleOccurrence, 'id' | 'date' | 'startTime' | 'endTime'>;

export type CalendarSource =
  | {
      kind: 'instructor';
      rows: readonly (TimeSlot & Pick<InstructorScheduleOccurrence, 'status'>)[];
    }
  | {
      kind: 'member';
      rows: readonly (TimeSlot & Pick<MemberBookableSlot, 'occurrenceStatus' | 'myState'>)[];
    };

function validInterval(slot: TimeSlot) {
  return (
    !!slot.id &&
    isScheduleDate(slot.date) &&
    scheduleTimeSchema.safeParse(slot.startTime).success &&
    scheduleTimeSchema.safeParse(slot.endTime).success &&
    slot.startTime < slot.endTime
  );
}

/** Export fixed, non-identifying labels only. Notes, names, aliases and raw IDs stay local. */
export function calendarSlots(source: CalendarSource): TimeSlot[] {
  const slots = new Map<string, TimeSlot>();
  const collect = (row: TimeSlot, eligible: boolean) => {
    const { id, date, startTime, endTime } = row;
    if (eligible && validInterval(row)) {
      slots.set(id, { id, date, startTime, endTime });
    } else {
      slots.delete(id);
    }
  };
  if (source.kind === 'instructor') {
    for (const row of source.rows) collect(row, row.status === 'scheduled');
  } else {
    for (const row of source.rows) {
      collect(row, row.occurrenceStatus === 'scheduled' && row.myState === 'BOOKED');
    }
  }
  return [...slots.values()].sort(
    (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime),
  );
}

async function eventId(kind: CalendarSource['kind'], id: string) {
  const bytes = new TextEncoder().encode(`${kind}/${id}`);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash.slice(0, 16), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * RFC 5545 floating DATE-TIME matches the app's local wall-clock schedule.
 * All emitted lines are fixed text or validated ASCII and fit within 75 octets.
 */
export async function buildClassCalendar(source: CalendarSource, now = new Date()) {
  const slots = calendarSlots(source);
  if (!slots.length) return null;
  const stamp = now.toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
  const label = source.kind === 'member' ? '예약 체험 · 필라테스 수업' : '필라테스 수업';
  const events = await Promise.all(
    slots.map(async (slot) => {
      const day = slot.date.replaceAll('-', '');
      return [
        'BEGIN:VEVENT',
        `UID:${await eventId(source.kind, slot.id)}@pilates-flow.local`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${day}T${slot.startTime.replace(':', '')}00`,
        `DTEND:${day}T${slot.endTime.replace(':', '')}00`,
        `SUMMARY:${label}`,
        'CLASS:PRIVATE',
        'END:VEVENT',
      ];
    }),
  );
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Pilates Flow//Atelier//KO',
    ...events.flat(),
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
