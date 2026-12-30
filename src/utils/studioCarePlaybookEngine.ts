import { INITIAL_CLASS_GROUPS, INITIAL_HISTORY_LOGS } from '../data/pilatesCatalog';
import { isScheduleDate } from '../schemas/instructorScheduleSchema';
import type { DatedSequencePlanAssignment } from '../types/datedSequencePlanning';
import type {
  InstructorScheduleData,
  InstructorScheduleOccurrence,
} from '../types/instructorSchedule';
import type { ClassGroupProfile, ClassHistoryLog, SavedSequence } from '../types/pilates';
import { formatScheduleDate, localScheduleDate } from './instructorSchedule';
import { compareTeachingHistoryDates, getTeachingHistoryDateSource } from './teachingHistoryDate';

export type StudioCareCategory =
  'unplanned-class' | 'condition-orientation' | 'return-care' | 'routine-refresh';

export interface StudioCarePlaybookItem {
  readonly id: string;
  readonly category: StudioCareCategory;
  readonly badgeKo: string;
  readonly urgencyTone: 'amber' | 'sage' | 'terra' | 'slate';
  readonly targetLabelKo: string;
  readonly headlineKo: string;
  readonly rationaleKo: string;
  readonly checklistKo: readonly string[];
  readonly copyableMessageDraftKo: string;
  readonly instructorNote?: string;
  readonly relatedOccurrence?: {
    readonly classId: string;
    readonly originalDate: string;
    readonly date: string;
    readonly startTime: string;
  };
}

export interface StudioCareBriefing {
  readonly generatedForDate: string;
  readonly items: readonly StudioCarePlaybookItem[];
  readonly provenanceNoteKo: string;
}

const sampleLogs = new Set(INITIAL_HISTORY_LOGS.map((log) => log.id));
const sampleNotes = new Map(INITIAL_CLASS_GROUPS.map((group) => [group.id, group.notes]));

function calendarDay(log: ClassHistoryLog) {
  const value = getTeachingHistoryDateSource(log).trim();
  if (isScheduleDate(value)) return value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? localScheduleDate(date) : '';
}

function matchesGroup(row: InstructorScheduleOccurrence, group: ClassGroupProfile) {
  const name = group.name.trim();
  return !!name && [row.participantAlias.trim(), row.title.trim()].includes(name);
}

function target({ classId, originalDate, date, startTime }: InstructorScheduleOccurrence) {
  return { classId, originalDate, date, startTime };
}

/** Only the message draft may be copied. Instructor notes and names stay in the instructor view. */
export function buildStudioCareBriefing(params: {
  readonly selectedDate: string;
  readonly occurrences: readonly InstructorScheduleOccurrence[];
  readonly schedule: InstructorScheduleData;
  readonly classGroups: readonly ClassGroupProfile[];
  readonly historyLogs: readonly ClassHistoryLog[];
  readonly savedSequences: readonly SavedSequence[];
  readonly datedAssignments: readonly DatedSequencePlanAssignment[];
}): StudioCareBriefing {
  const { selectedDate, occurrences, classGroups, historyLogs, savedSequences, datedAssignments } =
    params;
  const items: StudioCarePlaybookItem[] = [];
  const rows = occurrences.filter((row) => row.status === 'scheduled');
  const logs = historyLogs
    .filter((log) => !sampleLogs.has(log.id))
    .map((log) => ({
      log,
      date: calendarDay(log),
    }))
    .filter(({ date }) => !!date && date <= selectedDate)
    .sort((a, b) => compareTeachingHistoryDates(a.log, b.log));

  for (const row of rows) {
    const hasDated = datedAssignments.some(
      (a) => a.classId === row.classId && a.originalDate === row.originalDate,
    );
    const hasLinked = savedSequences.some((plan) => plan.id === row.linkSavedSequenceId);
    if (hasDated || hasLinked) continue;
    const when = formatScheduleDate(row.date) + ' ' + row.startTime;
    items.push({
      id: 'care-unplanned-' + row.id,
      category: 'unplanned-class',
      badgeKo: row.startTime + ' 수업안',
      urgencyTone: 'amber',
      targetLabelKo: when + ' · ' + row.title,
      headlineKo: '수업안을 골라 주세요.',
      rationaleKo: row.linkSavedSequenceId
        ? '연결한 수업안을 찾을 수 없어요.'
        : '이 시간에 연결한 수업안이 없어요.',
      checklistKo: [
        '저장한 수업을 연결하거나 이 날짜에 쓸 사본을 만드세요.',
        '필요한 기구와 소도구를 확인하세요.',
      ],
      copyableMessageDraftKo: `안녕하세요. ${when} 수업 안내입니다. 어려운 자세나 특별히 연습하고 싶은 동작이 있으면 수업 전에 알려 주세요.`,
      relatedOccurrence: target(row),
    });
  }

  for (const group of classGroups) {
    const note = group.notes?.trim();
    const row = rows.find((r) => matchesGroup(r, group));
    const relatedOccurrence = row && target(row);
    if (
      note &&
      note !== sampleNotes.get(group.id) &&
      /목|어깨|손목|허리|무릎|골반|완화|초보|입문|체력|복귀/.test(note)
    ) {
      items.push({
        id: 'care-group-cond-' + group.id,
        category: 'condition-orientation',
        badgeKo: group.name + ' 메모',
        urgencyTone: 'sage',
        targetLabelKo: [group.name, group.scheduleLabel].filter(Boolean).join(' · '),
        headlineKo: '지난 메모를 확인하세요.',
        rationaleKo: '지금도 불편한 동작이 있는지 당사자에게 먼저 물어보세요.',
        instructorNote: note,
        checklistKo: [
          '처음부터 무리하지 않도록 준비 동작부터 시작하세요.',
          '편하게 따라 할 수 있는 자세도 함께 보여 주세요.',
        ],
        copyableMessageDraftKo:
          '수업에서 피하고 싶은 자세가 있으면 미리 알려 주세요. 편안하게 할 수 있는 동작을 함께 찾아볼게요.',
        relatedOccurrence,
      });
    }

    // A name match is only a fallback for legacy records without an identifier.
    const history = logs.filter(({ log }) =>
      log.groupId ? log.groupId === group.id : log.groupName?.trim() === group.name.trim(),
    );
    const latest = history[0];
    if (!latest || !isScheduleDate(selectedDate)) continue;
    const days = Math.round((Date.parse(selectedDate) - Date.parse(latest.date)) / 86_400_000);
    if (days >= 10) {
      items.push({
        id: 'care-gap-' + group.id,
        category: 'return-care',
        badgeKo: group.name + ' · ' + days + '일',
        urgencyTone: 'terra',
        targetLabelKo: group.name + ' · 마지막 기록 ' + latest.date,
        headlineKo: '지난 기록에서 ' + days + '일 지났어요.',
        rationaleKo: '마지막으로 기록한 수업은 ‘' + latest.log.sequenceTitle + '’입니다.',
        checklistKo: [
          '그동안 운동량이 달라졌는지 물어보세요.',
          '준비 동작에서 편안한 범위와 속도를 살펴보세요.',
        ],
        copyableMessageDraftKo:
          '안녕하세요. 다음 수업 전에 요즘 운동량과 편한 강도를 알려 주시면 수업을 준비할 때 참고할게요.',
        relatedOccurrence,
      });
    } else if (latest.log.sequenceId && history[1]?.log.sequenceId === latest.log.sequenceId) {
      items.push({
        id: 'care-refresh-' + group.id,
        category: 'routine-refresh',
        badgeKo: group.name + ' · 같은 수업 2회',
        urgencyTone: 'slate',
        targetLabelKo: group.name + ' · ' + latest.log.sequenceTitle,
        headlineKo: '두 번 연속 같은 수업을 진행했어요.',
        rationaleKo: '다시 연습할 동작과 바꿔 볼 동작을 골라 보세요.',
        checklistKo: [
          '최근 두 수업에서 남긴 메모를 비교하세요.',
          '소도구를 바꾼다면 먼저 같은 동작에서 사용 방법을 보여 주세요.',
        ],
        copyableMessageDraftKo:
          '지난 수업에서 한 번 더 연습하고 싶은 동작이 있나요? 다음 시간에 함께 연습할 수 있도록 알려 주세요.',
        relatedOccurrence,
      });
    }
  }
  return {
    generatedForDate: selectedDate,
    items,
    provenanceNoteKo: '복사한 문구는 회원에게 자동으로 전송되지 않아요.',
  };
}
