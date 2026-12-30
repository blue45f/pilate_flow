import { classGapLabel } from './lessonTime';
import { Check, Clock3, TriangleAlert } from 'lucide-react';
import type { InstructorScheduleOccurrence } from '../../types/instructorSchedule';
import { formatScheduleTime, scheduleMinutes } from '../../utils/instructorSchedule';
import './classJourney.css';

interface DayTimelineProps {
  rows: readonly InstructorScheduleOccurrence[];
  conflicts: ReadonlySet<string>;
  isReady: (row: InstructorScheduleOccurrence) => boolean;
  highlighted: string | null;
  onSelect: (id: string) => void;
}

/** Rows already follow the agenda's chronological order. Hidden appointments must not look like free time. */
export function DayTimeline({ rows, conflicts, isReady, highlighted, onSelect }: DayTimelineProps) {
  const sessions = rows.filter((row) => row.status === 'scheduled');
  if (sessions.length < 2) return null;
  const stops = [];
  let lastEnd = scheduleMinutes(sessions[0].startTime);
  for (const row of sessions) {
    stops.push({ row, gap: scheduleMinutes(row.startTime) - lastEnd });
    lastEnd = Math.max(lastEnd, scheduleMinutes(row.endTime));
  }
  return (
    <div className="class-day-line" role="group" aria-label="수업 시간으로 이동">
      {stops.map(({ row, gap }, index) => {
        const overlapping = conflicts.has(row.id);
        const ready = isReady(row);
        const Icon = overlapping ? TriangleAlert : ready ? Check : Clock3;
        const state = overlapping ? '시간 겹침' : ready ? '준비 완료' : '준비 필요';
        return (
          <div className="class-day-line__stop" key={row.id}>
            {gap > 0 && <span className="class-day-line__break">{classGapLabel(gap)}</span>}
            <button
              type="button"
              data-state={overlapping ? 'conflict' : ready ? 'ready' : 'pending'}
              aria-label={`${formatScheduleTime(row.startTime)} ${row.title} · ${state} · 수업으로 이동`}
              aria-current={highlighted === row.id ? 'true' : undefined}
              onClick={() => onSelect(row.id)}
              onKeyDown={(event) => {
                const target =
                  event.key === 'ArrowRight'
                    ? index + 1
                    : event.key === 'ArrowLeft'
                      ? index - 1
                      : event.key === 'Home'
                        ? 0
                        : event.key === 'End'
                          ? sessions.length - 1
                          : null;
                if (target == null) return;
                event.preventDefault();
                const buttons = event.currentTarget
                  .closest('.class-day-line')
                  ?.querySelectorAll('button');
                buttons?.[target]?.focus();
              }}
            >
              <Icon size={15} aria-hidden="true" />
              <time dateTime={`${row.date}T${row.startTime}`}>{row.startTime}</time>
              <span>{row.title}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
