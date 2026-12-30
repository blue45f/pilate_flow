import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ScheduleWeeklyGroupDetailPanel } from '../../components/ScheduleWeeklyGroupDetailPanel';
import {
  buildWeeklyScheduledGroupChainReportEntries,
  type WeeklyScheduledGroupChainReportEntry,
} from '../../utils/sessionChainTransitionAnalytics';
import { groupComposition, groupSummary } from './weeklyGroup';

const date = '2026-12-30';
const context = {
  weekRangeLabelKo: '12월 28일~1월 3일',
  referenceToday: date,
  referenceTodayMinute: 600,
};

const entries = buildWeeklyScheduledGroupChainReportEntries({
  anchorDate: date,
  historyLogs: [],
  exercisesById: new Map(),
  classGroups: [
    { id: 'am', name: '오전반', type: 'group' },
    { id: 'pm', name: '저녁반', type: 'group' },
  ],
  occurrences: ['09', '10', '11', '19'].map((h) => ({
    id: h,
    classId: h,
    date,
    originalDate: date,
    title: h === '19' ? '저녁반' : '오전반',
    status: 'scheduled',
    startTime: h + ':00',
    endTime: h + ':50',
  })),
});
const am = entries.find((item) => item.groupKey === 'am')!;
const pm = entries.find((item) => item.groupKey === 'pm')!;
const tracked: WeeklyScheduledGroupChainReportEntry = {
  ...am,
  trend: {
    ...am.trend,
    activeWeekCount: 1,
    totalSessionsInWindow: 1,
    overallAnteriorPct: 70,
    overallPosteriorPct: 30,
    overallEfficiencyScore: 92,
  },
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('반별 4주 기록', () => {
  it('keeps missing observations blank and moves keyboard focus between groups before opening the exact class', () => {
    const jump = vi.fn();
    render(
      <ScheduleWeeklyGroupDetailPanel {...context} entries={[am, pm]} onJumpToOccurrence={jump} />,
    );
    expect(groupComposition(am)).toBeNull();
    expect(groupSummary(am)).not.toMatch(/[0-9]+점|[0-9]+%|앞뒤 동작 비율/);
    expect(screen.queryByTestId('schedule-weekly-group-recommendations')).toBeNull();
    const first = screen.getByRole('tab', { name: /오전반/ });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    const last = screen.getByRole('tab', { name: /저녁반/ });
    expect(last).toHaveFocus();
    expect(last).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByRole('button', { name: /19:00/ }));
    expect(jump).toHaveBeenCalledWith({ id: '19', date });
    fireEvent.keyDown(last, { key: 'Home' });
    expect(first).toHaveFocus();
  });
  it('excludes ongoing and past lessons and prevents a second creation when the plan was already saved', () => {
    const save = vi.fn(() => ({
      savedSequenceId: 'new',
      assignedCount: 1,
      statusKo: '1회에 연결했어요.',
    }));
    render(
      <ScheduleWeeklyGroupDetailPanel
        {...context}
        entries={[tracked]}
        onGenerateSaveAndAssignCompensatingFiftyMin={save}
      />,
    );
    fireEvent.click(screen.getByText(/다음 수업 준비/));
    const action = screen.getByRole('button', { name: '50분 수업안 저장 후 1회에 연결' });
    fireEvent.click(action);
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ remainingSlots: [expect.objectContaining({ id: '11' })] }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('1회에 연결했어요.');
    expect(action).toBeDisabled();
    fireEvent.click(action);
    expect(save).toHaveBeenCalledTimes(1);
  });
  it('opens and selects the text after a clipboard rejection, without reporting success', async () => {
    const copy = vi.fn(),
      writeText = vi.fn().mockRejectedValue(new Error('Clipboard denied'));
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    render(
      <ScheduleWeeklyGroupDetailPanel
        {...context}
        entries={[tracked]}
        onCopySummaryReport={copy}
      />,
    );
    const button = screen.getByRole('button', { name: '4주 기록 복사' });
    fireEvent.click(button);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('직접 복사'));
    const output = screen.getByRole<HTMLTextAreaElement>('textbox', { name: '오전반 4주 기록' });
    expect(output).toHaveFocus();
    expect(output.selectionStart).toBe(0);
    expect(output.selectionEnd).toBe(output.value.length);
    expect(writeText).toHaveBeenCalledWith(groupSummary(tracked));
    expect(copy).not.toHaveBeenCalled();
    expect(button).not.toHaveTextContent('복사됨');
  });
  it('discards a delayed success when the group changes during copying', async () => {
    const copy = vi.fn();
    let resolveCopy = () => {};
    const clipboard = new Promise<void>((resolve) => {
      resolveCopy = resolve;
    });
    vi.stubGlobal('navigator', { clipboard: { writeText: () => clipboard } });
    render(
      <ScheduleWeeklyGroupDetailPanel
        {...context}
        entries={[tracked, pm]}
        onCopySummaryReport={copy}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '4주 기록 복사' }));
    fireEvent.click(screen.getByRole('tab', { name: /저녁반/ }));
    resolveCopy();
    await clipboard;
    expect(screen.queryByRole('status')).toBeNull();
    expect(copy).not.toHaveBeenCalled();
  });
});
