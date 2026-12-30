import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemberConfirmedHomeCareCard } from '../../components/MemberConfirmedHomeCareCard';
import { ClassBinderView } from '../../components/ClassBinderView';
import { InstructorScheduleView } from '../../components/InstructorScheduleView';
import { MemberBookingView } from '../../components/MemberBookingView';
import { INITIAL_HISTORY_LOGS } from '../../data/pilatesCatalog';
import { usePilatesStore } from '../../store/usePilatesStore';
import {
  createEmptyInstructorSchedule,
  type InstructorScheduleOccurrence,
} from '../../types/instructorSchedule';
import { buildMemberFriendlyChainBalanceGuide } from '../../utils/memberBookingBridge';
import { DayTimeline } from './DayTimeline';
import { LessonTimeline } from './LessonTimeline';
import { lessonScale, stepAt, type LessonPart } from './lessonSegments';

const original = usePilatesStore.getState();
const today = '2026-11-26';
const plan = original.savedSequences[0];
const occurrence: InstructorScheduleOccurrence = {
  id: 'first',
  classId: 'morning',
  originalDate: today,
  date: today,
  startTime: '08:00',
  endTime: '10:00',
  locationId: 'mat-room',
  title: '아침반',
  participantAlias: '아침',
  notes: '',
  status: 'scheduled',
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 26, 7));
  localStorage.clear();
  usePilatesStore.setState({
    ...original,
    instructorSchedule: createEmptyInstructorSchedule(),
    historyLogs: [],
    activeSteps: [],
    savedSequences: [plan],
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  usePilatesStore.setState(original, true);
  localStorage.clear();
});

describe('수업 진행 순서', () => {
  const steps: LessonPart[] = [
    { id: '1', kind: 'exercise', name: '첫 구간', seconds: 70 },
    { id: '2', kind: 'rest', name: '휴식', seconds: 20 },
    { id: '3', kind: 'exercise', name: '마지막 구간', seconds: 10 },
  ];

  it('counts rests exactly and moves between stops with either the slider or the keyboard', () => {
    const scale = lessonScale(steps);
    expect(scale.total).toBe(100);
    expect(stepAt(scale, 69)).toBe(0);
    expect(stepAt(scale, 70)).toBe(1);
    expect(stepAt(scale, 100)).toBe(2);
    const inspect = vi.fn();
    render(<LessonTimeline steps={steps} onInspect={inspect} inspectLabel="구간 보기" />);
    const slider = screen.getByRole('slider', { name: '수업 시간 탐색' });
    fireEvent.change(slider, { target: { value: '76' } });
    expect(slider).toHaveAttribute('aria-valuetext', '휴식 · 2 / 3 01:16');
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider).toHaveValue('90');
    fireEvent.click(screen.getByRole('button', { name: '구간 보기' }));
    expect(inspect).toHaveBeenCalledWith(2);
    fireEvent.keyDown(slider, { key: 'Home' });
    expect(screen.getByRole('button', { name: '이전 구간' })).toBeDisabled();
    fireEvent.keyDown(slider, { key: 'End' });
    expect(screen.getByRole('button', { name: '다음 구간' })).toBeDisabled();
  });

  it('uses order without estimated time or unrelated artwork for unrecoverable records', () => {
    const log = {
      ...INITIAL_HISTORY_LOGS[0],
      id: 'old-log',
      sequenceId: 'removed-class',
      sequenceTitle: '예전 수업',
      exerciseIds: ['missing-movement'],
      stepsSnapshot: undefined,
      sequenceSnapshot: undefined,
      programSnapshot: undefined,
    };
    usePilatesStore.setState({ historyLogs: [log] });
    const state = usePilatesStore.getState();
    render(<ClassBinderView view="history" onOpenLogModal={vi.fn()} />);
    const record = within(
      screen.getByRole('heading', { name: log.sequenceTitle }).closest('article')!,
    );
    expect(record.getByRole('button', { name: '복사해 새 수업 만들기' })).toBeDisabled();
    fireEvent.click(record.getByRole('button', { name: '기록 보기' }));
    const dialog = within(screen.getByRole('dialog', { name: '수업 기록 상세' }));
    const timeline = within(dialog.getByRole('region', { name: '수업 구간 탐색' }));
    expect(timeline.getByRole('slider', { name: '수업 순서 탐색' })).toHaveAttribute(
      'aria-valuetext',
      expect.stringContaining('삭제된 동작'),
    );
    expect(timeline.queryByRole('img')).not.toBeInTheDocument();
    expect(dialog.queryByTestId('binder-history-modal-3d-rehearsal-btn')).not.toBeInTheDocument();
    expect(usePilatesStore.getState()).toBe(state);
  });

  it('opens the selected saved lesson for logging without creating a record before confirmation', () => {
    const open = vi.fn();
    render(<ClassBinderView view="history" onOpenLogModal={open} />);
    expect(screen.queryByText(/아래 예시 기록/)).not.toBeInTheDocument();
    const submit = screen.getByRole('button', { name: '기록하기' });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText('진행한 수업'), { target: { value: plan.id } });
    fireEvent.click(submit);
    expect(open).toHaveBeenCalledWith(plan.id, {
      stepsSnapshot: plan.steps,
      sequenceTitle: plan.title,
    });
    expect(usePilatesStore.getState().historyLogs).toHaveLength(0);
  });

  it('links a saved segment to the corresponding cue and stays in sync on keyboard navigation', () => {
    const { container } = render(<ClassBinderView view="saved" onOpenLogModal={vi.fn()} />);
    const strip = container.querySelectorAll('[data-preview-step]');
    expect(strip.length).toBe(plan.steps.length);
    fireEvent.click(strip[1]);
    const preview = within(screen.getByRole('dialog', { name: '저장 수업 미리보기' }));
    const slider = preview.getByRole('slider', { name: '수업 시간 탐색' });
    expect(slider).toHaveAttribute('aria-valuetext', expect.stringContaining('2 / '));
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider).toHaveAttribute('aria-valuetext', expect.stringContaining('3 / '));
    fireEvent.click(preview.getByRole('button', { name: '큐시트 보기' }));
    expect(preview.getByTestId('cue-sheet-focus-deck')).toHaveFocus();
    expect(usePilatesStore.getState().activeSteps).toHaveLength(0);
  });
});

describe('일정과 예약', () => {
  it('measures gaps from the latest end and navigates real sessions only', () => {
    const select = vi.fn();
    const rows: InstructorScheduleOccurrence[] = [
      occurrence,
      { ...occurrence, id: 'nested', title: '겹친 반', startTime: '08:20', endTime: '09:00' },
      {
        ...occurrence,
        id: 'cancelled',
        title: '쉬는 반',
        startTime: '10:00',
        endTime: '10:45',
        status: 'cancelled',
      },
      { ...occurrence, id: 'lunch', title: '점심반', startTime: '12:20', endTime: '13:00' },
    ];
    render(
      <DayTimeline
        rows={rows}
        conflicts={new Set(['first', 'nested'])}
        isReady={(row) => row.id === 'lunch'}
        highlighted="lunch"
        onSelect={select}
      />,
    );
    const line = within(screen.getByRole('group', { name: '수업 시간으로 이동' }));
    expect(line.getAllByRole('button')).toHaveLength(3);
    expect(line.getByText('2시간 20분')).toBeVisible();
    fireEvent.keyDown(line.getByRole('button', { name: /아침반.*시간 겹침/ }), { key: 'End' });
    const last = line.getByRole('button', { name: /점심반.*준비 완료/ });
    expect(last).toHaveFocus();
    expect(last).toHaveAttribute('aria-current', 'true');
    fireEvent.click(last);
    expect(select).toHaveBeenCalledWith('lunch');
  });

  it('carries a new place into the selected class, preserves its length and includes rests', async () => {
    const sequence = {
      ...plan,
      steps: [
        { ...plan.steps[0], durationMin: 20 },
        {
          ...plan.steps[0],
          stepId: 'break',
          kind: 'rest' as const,
          exerciseId: '',
          durationMin: 5,
        },
      ],
    };
    usePilatesStore.setState({ savedSequences: [sequence] });
    render(<InstructorScheduleView today={today} />);
    fireEvent.click(screen.getByRole('button', { name: '수업 추가' }));
    const place = within(screen.getByRole('dialog', { name: '장소 관리' }));
    fireEvent.change(place.getByLabelText('장소 별칭'), { target: { value: '오전 연습실' } });
    fireEvent.click(place.getByRole('button', { name: '저장 후 수업 추가' }));
    const form = within(await screen.findByRole('dialog', { name: '수업 일정' }));
    expect(form.getByLabelText('수업 장소')).toHaveDisplayValue('오전 연습실');
    expect(form.getByLabelText('시작 날짜')).toHaveValue(today);
    fireEvent.change(form.getByLabelText('수업 제목'), { target: { value: '연습 수업' } });
    fireEvent.change(form.getByLabelText('시작 시각'), { target: { value: '13:15' } });
    expect(form.getByLabelText('종료 시각')).toHaveValue('14:05');
    fireEvent.change(form.getByLabelText('연결할 수업안'), { target: { value: plan.id } });
    expect(form.getByText(/휴식 5분 포함/)).toBeVisible();
    fireEvent.click(form.getByRole('button', { name: '13:40 종료로 맞추기' }));
    fireEvent.click(form.getByRole('button', { name: '일정 저장' }));
    expect(usePilatesStore.getState().instructorSchedule.classes).toMatchObject([
      {
        startDate: today,
        startTime: '13:15',
        endTime: '13:40',
        linkSavedSequenceId: plan.id,
      },
    ]);
  });

  it('refreshes a completed schedule without changing the selected date when returning to the tab', () => {
    const base = {
      id: 'early',
      title: '새벽 수업',
      startDate: today,
      startTime: '07:00',
      endTime: '07:50',
      locationId: 'mat-room',
      recurrence: 'once' as const,
      weekdays: [],
      participantAlias: 'A',
      notes: '',
    };
    usePilatesStore.setState({
      instructorSchedule: {
        locations: [
          { id: 'mat-room', alias: '매트룸', equipmentIds: ['mat'], propIds: [], notes: '' },
        ],
        classes: [
          base,
          { ...base, id: 'late', title: '점심 수업', startTime: '12:00', endTime: '12:50' },
        ],
        exceptions: [],
      },
    });
    render(<InstructorScheduleView />);
    expect(screen.getByTestId('schedule-next-class')).toHaveTextContent('진행 중');
    vi.setSystemTime(new Date(2026, 10, 26, 7, 50));
    fireEvent(document, new Event('visibilitychange'));
    expect(screen.getByTestId('schedule-next-class')).toHaveTextContent('점심 수업');
    expect(screen.getByTestId('schedule-next-class')).not.toHaveTextContent('새벽 수업');
  });

  it('separates five-minute review from three-minute cooldown and omits inferred ratios', () => {
    const coach = vi.fn();
    const slot = {
      title: '수업안 연결 전',
      apparatus: 'mat' as const,
      isSequenceLinked: false,
      memberChainBalance: buildMemberFriendlyChainBalanceGuide({
        anteriorPct: 50,
        posteriorPct: 50,
      }),
    };
    render(
      <MemberConfirmedHomeCareCard
        slotId="example"
        slot={slot}
        exercises={original.exercises}
        isCompleted={false}
        onOpenAiCoach={coach}
        onToggleComplete={vi.fn()}
      />,
    );
    const recap = screen.getByTestId('member-homecare-recap-example');
    const summary = within(recap).getByText('5분 매트 복습');
    expect(summary).toBeVisible();
    expect(recap).not.toHaveTextContent('50:50');
    fireEvent.click(summary);
    expect(within(recap).getByText(/3분 정리 운동/)).toBeVisible();
    expect(screen.getByTestId('member-homecare-core-balance-5min-example')).not.toHaveAttribute(
      'data-anterior-pct',
    );
    fireEvent.click(within(recap).getByRole('button', { name: '자세 연습' }));
    expect(coach).toHaveBeenCalledWith(
      expect.objectContaining({ durationKo: '5분 매트 복습' }),
      false,
    );
  });

  it('jumps to the next matching evening without showing an unrelated morning class', () => {
    const morning = {
      id: 'morning',
      title: '오전 수업',
      startDate: today,
      startTime: '09:00',
      endTime: '09:50',
      locationId: 'mat-room',
      recurrence: 'once' as const,
      weekdays: [],
      participantAlias: 'A',
      notes: '',
    };
    usePilatesStore.setState({
      instructorSchedule: {
        locations: [
          { id: 'mat-room', alias: '매트룸', equipmentIds: ['mat'], propIds: [], notes: '' },
        ],
        classes: [
          morning,
          {
            ...morning,
            id: 'evening',
            title: '저녁 수업',
            startDate: '2026-12-02',
            startTime: '18:00',
            endTime: '18:50',
          },
        ],
        exceptions: [],
      },
    });
    render(<MemberBookingView activeSection="schedule" onOpenSchedule={vi.fn()} />);
    const select = screen.getByLabelText('수업 시작 시간');
    fireEvent.change(select, { target: { value: 'evening' } });
    fireEvent.click(screen.getByTestId('jump-next-class-day-btn'));
    expect(select).toHaveValue('evening');
    expect(screen.getByLabelText('선택 날짜 2026-12-02')).toBeVisible();
    expect(screen.getByText('저녁 수업')).toBeInTheDocument();
    expect(screen.queryByText('오전 수업')).not.toBeInTheDocument();
  });
});
