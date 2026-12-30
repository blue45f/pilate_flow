import { useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronRight, CircleAlert, History, Search, X } from 'lucide-react';
import { usePilatesStore } from '../../store/usePilatesStore';
import type { InstructorScheduleOccurrence } from '../../types/instructorSchedule';
import {
  addScheduleDays,
  expandInstructorSchedule,
  findInstructorScheduleConflicts,
  findNextPreparingOccurrence,
  formatScheduleDate,
  localScheduleDate,
  scheduleMinutes,
} from '../../utils/instructorSchedule';
import { resolveOccurrencePrepInfo } from './lessonPreparation';
import { openStudioSchedule } from './studioScheduleTarget';
import { useLocalMinute } from './useLocalMinute';

type AgendaProps = {
  onOpenSchedule?: () => void;
  onOpenHistory?: () => void;
};

const forSearch = (v: string) => v.normalize('NFC').toLocaleLowerCase('ko').replace(/\s/g, '');
const batch = 3;

export function StudioAgenda({ onOpenSchedule, onOpenHistory }: AgendaProps) {
  const [now] = useLocalMinute();
  const today = localScheduleDate(now);
  const minute = now.getHours() * 60 + now.getMinutes();
  const schedule = usePilatesStore((s) => s.instructorSchedule);
  const assignments = usePilatesStore((s) => s.datedSequencePlanning?.assignments);
  const savedSequences = usePilatesStore((s) => s.savedSequences);
  const exercises = usePilatesStore((s) => s.exercises);
  const [search, setSearch] = useState('');
  const [onlyTasks, setOnlyTasks] = useState(false);
  const [limit, setLimit] = useState(batch);
  const query = forSearch(search);
  const finding = !!query;

  // Search and preparation use the same rescheduled classes, closures and date-specific plans as the calendar.
  const { rows, conflicts, locations, next } = useMemo(() => {
    const end = finding ? addScheduleDays(today, 29) : today;
    const next = findNextPreparingOccurrence(schedule, now);
    const rows = expandInstructorSchedule(schedule, today, end).filter(
      (row) => row.status === 'scheduled',
    );
    if (!finding && next && next.date > today) {
      rows.push(
        ...expandInstructorSchedule(schedule, next.date, next.date).filter(
          (row) => row.status === 'scheduled',
        ),
      );
    }
    const days = new Map<string, InstructorScheduleOccurrence[]>();
    for (const row of rows) {
      const day = days.get(row.date) ?? [];
      day.push(row);
      days.set(row.date, day);
    }
    const conflicts = new Set<string>();
    for (const day of days.values()) {
      for (const pair of findInstructorScheduleConflicts(day)) {
        conflicts.add(pair.leftId);
        conflicts.add(pair.rightId);
      }
    }
    return {
      rows,
      next,
      conflicts,
      locations: new Map(schedule.locations.map((v) => [v.id, v.alias])),
    };
  }, [finding, now, schedule, today]);

  const lessons = useMemo(() => {
    const matching = rows.filter((row) => {
      if (!finding) return row.date === today || row.id === next?.id;
      return forSearch(
        [
          row.title,
          row.participantAlias,
          locations.get(row.locationId),
          row.date,
          formatScheduleDate(row.date),
          row.startTime,
          row.endTime,
        ].join(' '),
      ).includes(query);
    });
    return matching.map((row) => {
      const past = row.date === today && scheduleMinutes(row.endTime) <= minute;
      const running = !past && row.date === today && scheduleMinutes(row.startTime) <= minute;
      const clash = conflicts.has(row.id);
      const prep = past
        ? null
        : resolveOccurrencePrepInfo({
            row,
            schedule,
            assignments: assignments ?? [],
            exercises,
            savedSequences,
            hasTimeConflict: clash,
          });
      return {
        row,
        past,
        running,
        clash,
        needsPrep: prep?.needsPrep ?? false,
        place: locations.get(row.locationId) || '장소 미정',
        status: past ? '지난 수업' : clash ? '시간 겹침' : prep?.label,
      };
    });
  }, [
    rows,
    finding,
    next,
    locations,
    query,
    today,
    minute,
    conflicts,
    schedule,
    assignments,
    exercises,
    savedSequences,
  ]);
  const tasks = lessons.filter((lesson) => lesson.needsPrep);
  const ordered = [...lessons.filter((item) => !item.past), ...lessons.filter((item) => item.past)];
  const visible = onlyTasks ? tasks : ordered;
  const noToday = !finding && !lessons.some((item) => item.row.date === today);

  const updateQuery = (value: string) => {
    setSearch(value);
    setOnlyTasks(false);
    setLimit(batch);
  };

  return (
    <section className="studio-agenda" aria-labelledby="studio-agenda-title">
      <div className="studio-heading">
        <h2 id="studio-agenda-title">
          {finding ? '검색 결과' : '오늘 수업'}
          <small>{finding ? '오늘부터 30일간' : formatScheduleDate(today)}</small>
        </h2>
        {onOpenHistory && (
          <button className="studio-link" type="button" onClick={onOpenHistory}>
            <History size={17} aria-hidden /> 진행 기록
          </button>
        )}
      </div>
      {schedule.classes.length > 0 && (
        <div className="studio-filters">
          <label className="studio-search">
            <Search size={18} aria-hidden />
            <input
              type="search"
              value={search}
              placeholder="수업, 반, 장소, 날짜"
              aria-label="오늘부터 30일간 수업 찾기"
              onChange={(e) => updateQuery(e.target.value)}
            />
          </label>
          {(tasks.length > 0 || onlyTasks) && (
            <button
              type="button"
              className="studio-task"
              aria-pressed={onlyTasks}
              onClick={() => {
                setOnlyTasks(!onlyTasks);
                setLimit(batch);
              }}
            >
              {onlyTasks ? <Check size={16} aria-hidden /> : <CircleAlert size={16} aria-hidden />}
              준비 필요 {tasks.length}건
            </button>
          )}
        </div>
      )}
      <div role="status" className="studio-result">
        {finding &&
          (visible.length > 0 ? '수업 ' + visible.length + '건' : '조건에 맞는 수업이 없어요.')}
        {onlyTasks && !visible.length && !finding && '준비할 수업이 없어요.'}
        {noToday && !onlyTasks && (
          <>
            <CalendarDays size={21} aria-hidden />
            오늘은 예정된 수업이 없어요.
          </>
        )}
        {finding && !visible.length && (
          <button type="button" className="studio-link" onClick={() => updateQuery('')}>
            <X size={16} aria-hidden />
            검색 지우기
          </button>
        )}
      </div>
      {visible.length > 0 && (
        <ol className="studio-lessons">
          {visible
            .slice(0, limit)
            .map(({ row, place, needsPrep, running, past, clash, status }) => {
              const content = (
                <>
                  <span className="studio-time">
                    <time dateTime={row.date + 'T' + row.startTime}>{row.startTime}</time>
                    <small>{row.endTime}</small>
                  </span>
                  <span className="studio-line" aria-hidden />
                  <span className="studio-lesson-name">
                    {row.date !== today && (
                      <small>
                        {!finding && '다음 수업 · '}
                        {formatScheduleDate(row.date)}
                      </small>
                    )}
                    <strong>{row.title}</strong>
                    <small>{[place, row.participantAlias].filter(Boolean).join(' · ')}</small>
                  </span>
                  <span className="studio-lesson-state">
                    {running && <small>지금</small>}
                    <span>
                      {clash && !past && <CircleAlert size={14} aria-hidden />}
                      {status}
                    </span>
                  </span>
                  {onOpenSchedule && <ChevronRight size={17} aria-hidden />}
                </>
              );
              return (
                <li
                  key={row.id}
                  data-status={past ? 'past' : needsPrep ? 'task' : 'ready'}
                  data-now={running}
                >
                  {onOpenSchedule ? (
                    <button
                      className="studio-lesson"
                      type="button"
                      onClick={() => openStudioSchedule(row, onOpenSchedule)}
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="studio-lesson">{content}</div>
                  )}
                </li>
              );
            })}
        </ol>
      )}
      {visible.length > limit && (
        <button
          className="studio-link studio-more"
          type="button"
          onClick={() => setLimit(limit + 6)}
        >
          수업 {Math.min(6, visible.length - limit)}건 더 보기
        </button>
      )}
    </section>
  );
}
