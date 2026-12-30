import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StudioCarePlaybookPanel } from '../../components/StudioCarePlaybookPanel';
import {
  INITIAL_CLASS_GROUPS,
  INITIAL_HISTORY_LOGS,
  INITIAL_SAVED_SEQUENCES,
} from '../../data/pilatesCatalog';
import type { ClassGroupProfile, ClassHistoryLog } from '../../types/pilates';
import type { InstructorScheduleData } from '../../types/instructorSchedule';
import { buildStudioCareBriefing } from '../../utils/studioCarePlaybookEngine';
import { expandInstructorSchedule } from '../../utils/instructorSchedule';
import { createDatedPlanAssignment } from '../../utils/datedSequencePlanning';
import { buildMemberSlotsForDate } from '../../utils/memberBookingBridge';
import { lessonContext } from './lessonContext';

const selectedDate = '2026-12-10';
const group: ClassGroupProfile = {
  id: 'window',
  name: '목요일 창가반',
  notes: '손목 메모. 별칭은 민들레',
  type: 'group',
  scheduleLabel: '목 18:00',
  defaultLevel: '1.5',
};
const schedule: InstructorScheduleData = {
  locations: [{ id: 'l1', alias: '본점', equipmentIds: [], propIds: [], notes: '' }],
  classes: [
    {
      id: 'c1',
      startDate: selectedDate,
      startTime: '18:00',
      endTime: '18:50',
      title: '체어 심화',
      notes: '수업 내부 메모',
      locationId: 'l1',
      participantAlias: group.name,
      recurrence: 'once',
      weekdays: [],
    },
  ],
  exceptions: [],
};
const occurrences = expandInstructorSchedule(schedule, selectedDate, selectedDate);
function log(id: string, taughtAt: string): ClassHistoryLog {
  return {
    ...INITIAL_HISTORY_LOGS[0]!,
    id,
    taughtAt,
    groupId: group.id,
    groupName: group.name,
    sequenceId: 'x',
    sequenceTitle: '개별 수업 제목',
  };
}
function briefing(historyLogs: ClassHistoryLog[] = []) {
  return buildStudioCareBriefing({
    selectedDate,
    occurrences,
    schedule,
    classGroups: [group, ...INITIAL_CLASS_GROUPS],
    historyLogs,
    savedSequences: [],
    datedAssignments: [],
  });
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('수업 메모와 안내', () => {
  it('강사 메모와 반 이름을 복사할 안내 문구에 넣지 않고 수업 날짜를 그대로 쓴다', () => {
    const { items } = briefing([log('a', '2026-11-30')]);
    expect(items.map((item) => item.category)).toEqual([
      'unplanned-class',
      'condition-orientation',
      'return-care',
    ]);
    expect(items[0]?.copyableMessageDraftKo).toMatch(/12월 10일.*18:00/);
    expect(items[1]?.instructorNote).toBe(group.notes);
    expect(items[1]?.relatedOccurrence?.classId).toBe('c1');
    expect(items[2]?.headlineKo).toContain('10일');
    for (const item of items) {
      expect(item.copyableMessageDraftKo).not.toMatch(
        /손목|민들레|창가반|수업 제목|내부 메모|체어 심화|내일/,
      );
    }
  });

  it('현재 날짜보다 늦은 기록, 예시 기록, 잘못된 날짜, 이름만 같은 다른 반의 기록은 제외한다', () => {
    const logs = [
      ...INITIAL_HISTORY_LOGS,
      log('a', '2026-12-11'),
      log('b', '2026-11-31'),
      { ...log('c', '2026-12-10'), groupId: 'unrelated' },
    ];
    expect(briefing(logs).items).toHaveLength(2);
    const dated = {
      ...log('d', '2026-11-01T23:00:00.000Z'),
      dateOnly: true,
      taughtDate: '2026-12-09',
    };
    const legacy = { ...log('e', '2026-12-07'), groupId: '' };
    const { items } = briefing([...logs, dated, legacy]);
    expect(items.map((item) => item.category)).toEqual([
      'unplanned-class',
      'condition-orientation',
      'routine-refresh',
    ]);
  });

  it('문구를 바꿔도 다른 수업과 섞이지 않고 복사나 수업 보기 전에는 어떤 동작도 실행하지 않는다', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const onOpen = vi.fn();
    const source = briefing();
    render(<StudioCarePlaybookPanel briefing={source} onJumpToOccurrencePrep={onOpen} />);
    fireEvent.click(screen.getByText('수업 메모와 안내'));
    const selector = screen.getByRole('combobox');
    const edited = '다음 시간에 꼭 익히고 싶은 동작이 있나요?';
    fireEvent.change(screen.getByRole('textbox'), { target: { value: edited } });
    fireEvent.change(selector, { target: { value: source.items[1]!.id } });
    expect(screen.getByRole('textbox')).toHaveValue(source.items[1]!.copyableMessageDraftKo);
    expect(screen.getByText(group.notes)).not.toBeVisible();
    expect(writeText).not.toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '수업 보기' }));
    expect(onOpen).toHaveBeenCalledWith(
      expect.objectContaining({ classId: 'c1', originalDate: selectedDate }),
    );
    fireEvent.change(selector, { target: { value: source.items[0]!.id } });
    expect(screen.getByRole('textbox')).toHaveValue(edited);
    fireEvent.click(screen.getByRole('button', { name: '복사' }));
    await waitFor(() => expect(screen.getByText('복사됨')).toBeVisible());
    expect(writeText).toHaveBeenCalledWith(edited);
    fireEvent.click(screen.getByRole('button', { name: '원래 문구' }));
    expect(screen.getByRole('textbox')).toHaveValue(source.items[0]!.copyableMessageDraftKo);
  });

  it('복사가 막히면 문구 전체를 선택하고 직접 복사할 수 있게 한다', async () => {
    vi.stubGlobal('navigator', { clipboard: undefined });
    render(<StudioCarePlaybookPanel briefing={briefing()} />);
    fireEvent.click(screen.getByText('수업 메모와 안내'));
    fireEvent.click(screen.getByRole('button', { name: '복사' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('직접 복사'));
    const input = screen.getByRole<HTMLTextAreaElement>('textbox');
    expect(input).toHaveFocus();
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(input.value.length);
  });
});

describe('수업안 확인 전 기구 설정 보호', () => {
  it('제목에 심화가 들어가도 연결한 수업안이 없으면 난이도와 스프링, 소도구를 단정하지 않는다', () => {
    const slot = buildMemberSlotsForDate({
      selectedDate,
      schedule,
      savedSequences: [],
      decisions: {},
    }).slots[0]!;
    expect(slot.apparatus).toBe('chair');
    expect(slot.level).toBeUndefined();
    expect(slot.representativeSprings).toBeUndefined();
    expect(slot.propBadgesKo).toEqual([]);
    expect(slot.focusTagsKo).toEqual([]);
    expect(slot.flowPhaseSummaryKo).toBeUndefined();
  });

  it.each([
    { date: '2026-12-11' },
    { startTime: '18:05' },
    { endTime: '18:55' },
    { locationId: 'l2' },
  ])(
    '날짜별 수업안과 일정이 다르면 반복 수업안이 회원·강사 화면에 대신 나타나지 않는다 %o',
    (change) => {
      const savedSequences = INITIAL_SAVED_SEQUENCES;
      const recurring = {
        ...schedule,
        classes: [{ ...schedule.classes[0]!, linkSavedSequenceId: savedSequences[0]!.id }],
      };
      const plan = createDatedPlanAssignment({
        schedule: recurring,
        sequence: savedSequences[1]!,
        classId: 'c1',
        originalDate: selectedDate,
        assignmentId: 'lesson',
        now: '2026-12-01T00:00:00.000Z',
      });
      if (!plan.success) throw new Error(plan.message);
      const list = (datedAssignments = [plan.assignment]) =>
        buildMemberSlotsForDate({
          selectedDate,
          schedule: recurring,
          savedSequences,
          datedAssignments,
          decisions: {},
        }).slots[0]!;
      expect(list([]).level).toBe(savedSequences[0]?.level);
      expect(list().level).toBe(savedSequences[1]?.level);
      const stale = {
        ...plan.assignment,
        occurrenceSnapshot: { ...plan.assignment.occurrenceSnapshot, ...change },
      };
      const row = expandInstructorSchedule(recurring, selectedDate, selectedDate)[0]!;
      const instructor = lessonContext(row, [stale], savedSequences);
      expect(instructor.activeSequence).toBeUndefined();
      expect(instructor.linkedSequence).toBe(savedSequences[0]);
      expect(list([stale]).level).toBeUndefined();
      expect(list([stale]).representativeSprings).toBeUndefined();
      expect(list([stale]).isSequenceLinked).toBe(false);
    },
  );
});
