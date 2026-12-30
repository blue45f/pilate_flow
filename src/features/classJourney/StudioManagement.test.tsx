import { StrictMode, useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AtelierStudioOsWorkspace } from '../../components/AtelierStudioOsWorkspace';
import { InstructorScheduleView } from '../../components/InstructorScheduleView';
import { StudioFloorLiveTelemetryStrip } from '../../components/StudioFloorLiveTelemetryStrip';
import { INITIAL_HISTORY_LOGS } from '../../data/pilatesCatalog';
import {
  CURATED_50MIN_MASTER_PRESETS,
  DEFAULT_FLOOR_CLASS_SLOTS,
  buildMasterPresetSequenceSteps,
  exportMasterPresetJson,
  extractMasteredSkillNamesFromMap,
  computeRetentionRevenueDefense,
} from '../../data/studioFieldPlaybooksAndPresets';
import { usePilatesStore } from '../../store/usePilatesStore';
import {
  createEmptyInstructorSchedule,
  type InstructorScheduledClass,
} from '../../types/instructorSchedule';
import { STUDIO_SPOT_STORAGE_KEY } from '../../utils/competitorStudioOpsAndMastery';
import { verifySequenceAiSafetyAndFidelity } from '../../utils/aiSequenceSafetyVerifier';
import { analyzeSequenceFlow } from '../../utils/sequenceFlowAnalytics';
import { isExerciseAuthoringEligible } from '../../utils/exerciseAuthoring';
import { createDefaultStationFeedAssignments } from '../../utils/groupFeedSourceManager';
import { StudioAttendance } from './StudioAttendance';
import { StudioMemberNotes } from './StudioMemberNotes';
import { StudioSettlement } from './StudioSettlement';
import { StudioLessons } from './StudioLessons';
import { practiceKey } from './studioPractice';
import { openStudioSchedule, takeStudioScheduleTarget } from './studioScheduleTarget';

const original = usePilatesStore.getState();
const today = '2026-11-26';
const tomorrow = '2026-11-27';
const lesson: InstructorScheduledClass = {
  id: 'morning',
  title: '리포머 기초',
  participantAlias: '단체반',
  locationId: 'mat-room',
  startDate: today,
  startTime: '10:00',
  endTime: '10:50',
  recurrence: 'once',
  weekdays: [],
  notes: '',
};
const room = { id: 'mat-room', alias: '연습실 A', equipmentIds: [], propIds: [], notes: '' };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 26, 9, 10));
  localStorage.clear();
  sessionStorage.clear();
  usePilatesStore.setState({
    ...original,
    instructorSchedule: createEmptyInstructorSchedule(),
    historyLogs: [],
    activeSteps: [],
    activeSubtitle: '',
    savedSequences: [],
    datedSequencePlanning: undefined,
  });
});
afterEach(() => {
  cleanup();
  takeStudioScheduleTarget();
  vi.restoreAllMocks();
  vi.useRealTimers();
  usePilatesStore.setState(original, true);
  localStorage.clear();
  sessionStorage.clear();
});

describe('스튜디오 관리', () => {
  it('opens on live data only and does not seed attendance, scores, room links or practice profiles', () => {
    const history = vi.fn(),
      schedule = vi.fn();
    const { container } = render(
      <AtelierStudioOsWorkspace onOpenHistory={history} onOpenSchedule={schedule} />,
    );
    expect(screen.getByText('오늘은 예정된 수업이 없어요.')).toBeVisible();
    expect(screen.getByTestId('studio-tools')).toHaveAttribute('open');
    expect(screen.getAllByRole('button')).toHaveLength(8);
    expect(container.textContent).not.toMatch(
      /기준점|WAL|완료율|김영숙|메모리|코파일럿|플로어|벤치마크/,
    );
    expect(screen.queryByTestId('floor-telemetry-qr-drawer')).not.toBeInTheDocument();
    expect(localStorage.getItem(practiceKey)).toBeNull();
    expect(localStorage.getItem(STUDIO_SPOT_STORAGE_KEY)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '수업 일정' }));
    fireEvent.click(screen.getByRole('button', { name: '진행 기록' }));
    expect(history).toHaveBeenCalledTimes(1);
    expect(schedule).toHaveBeenCalledTimes(1);
  });

  it('shows real tasks first, keeps conflicts after filtering and respects changed dates, closures and cancellations', () => {
    usePilatesStore.setState({
      instructorSchedule: {
        locations: [room],
        classes: [
          lesson,
          { ...lesson, id: 'other', title: '유연성 연습', startTime: '10:10', endTime: '11:00' },
          { ...lesson, id: 'early', title: '아침반', startTime: '06:00', endTime: '07:00' },
          { ...lesson, id: 'cancelled', title: '취소반' },
          { ...lesson, id: 'away', title: '주말반', startDate: tomorrow },
          { ...lesson, id: 'hidden', title: '휴무반', startDate: '2026-11-29' },
        ],
        exceptions: [
          { id: 'cancel', kind: 'cancel', classId: 'cancelled', originalDate: today, reason: '' },
          { id: 'skip', kind: 'closed', date: '2026-11-29', reason: '' },
          {
            id: 'moved',
            kind: 'reschedule',
            classId: 'away',
            originalDate: tomorrow,
            date: '2026-11-28',
            startTime: '12:00',
            endTime: '12:50',
            reason: '',
          },
        ],
      },
    });
    render(<AtelierStudioOsWorkspace onOpenSchedule={vi.fn()} />);
    expect(screen.getByTestId('studio-tools')).not.toHaveAttribute('open');
    expect(screen.getAllByText('시간 겹침')).toHaveLength(2);
    expect(screen.getByText('지난 수업')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '준비 필요 2건' }));
    expect(screen.queryByText('아침반')).not.toBeInTheDocument();
    const search = screen.getByRole('searchbox');
    fireEvent.change(search, { target: { value: '리포머기초' } });
    expect(screen.getByText('시간 겹침')).toBeVisible();
    fireEvent.change(search, { target: { value: '2026-11-28' } });
    expect(screen.getByText('주말반')).toBeVisible();
    fireEvent.change(search, { target: { value: '연습실a' } });
    expect(screen.queryByText('취소반')).not.toBeInTheDocument();
    expect(screen.queryByText('휴무반')).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: '취소반' } });
    fireEvent.click(screen.getByRole('button', { name: '검색 지우기' }));
    expect(search).toHaveValue('');
  });

  it('jumps to the actual next occurrence, including beyond 30 days, and focuses its action once', async () => {
    const date = '2027-01-13';
    usePilatesStore.setState({
      instructorSchedule: {
        locations: [room],
        classes: [{ ...lesson, startDate: date }],
        exceptions: [],
      },
    });
    function Hop() {
      const [visit, open] = useState(false);
      return visit ? (
        <InstructorScheduleView today={today} />
      ) : (
        <AtelierStudioOsWorkspace onOpenSchedule={() => open(true)} />
      );
    }
    render(
      <StrictMode>
        <Hop />
      </StrictMode>,
    );
    fireEvent.click(screen.getByRole('button', { name: /다음 수업.*리포머 기초/ }));
    await waitFor(() => expect(screen.getByLabelText('기준 날짜')).toHaveValue(date));
    const card = screen.getByRole('article', { name: /리포머 기초/ });
    await waitFor(() => expect(card).toContainElement(document.activeElement as HTMLElement));
    expect(takeStudioScheduleTarget()).toBeUndefined();
    expect(usePilatesStore.getState().activeSteps).toHaveLength(0);
  });

  it('expires unused schedule jumps without writing a location or account identity into storage', () => {
    openStudioSchedule({ id: 'pending', date: today }, vi.fn());
    vi.setSystemTime(Date.now() + 31_000);
    expect(takeStudioScheduleTarget()).toBeUndefined();
    expect(sessionStorage.length).toBe(0);
  });

  it('uses completed personal records, calendar dates and actual inputs for a fee estimate', () => {
    const sample = { ...INITIAL_HISTORY_LOGS[0]!, taughtAt: today };
    const first = {
      ...sample,
      id: 'real-a',
      groupId: 'a',
      groupName: '첫 반',
      sequenceTitle: '저녁 연습',
    };
    const second = { ...sample, id: 'real-b', groupId: 'b', groupName: '둘째 반' };
    const previous = { ...first, id: 'prev', dateOnly: true, taughtDate: '2026-10-31' };
    usePilatesStore.setState({
      historyLogs: [
        sample,
        first,
        first,
        second,
        previous,
        { ...first, id: 'future', taughtAt: tomorrow },
      ],
    });
    render(<StudioSettlement />);
    expect(screen.getByText('진행 기록 2회')).toBeVisible();
    const rate = screen.getByLabelText('수업 한 번당 금액(원)');
    const update = (name: string, value: string) =>
      fireEvent.change(screen.getByLabelText(name), { target: { value } });
    expect(rate).toHaveValue('');
    fireEvent.change(rate, { target: { value: '35,000' } });
    expect(screen.getByText('70,000원')).toBeVisible();
    update('수업 그룹', 'a');
    expect(screen.getByText('35,000원')).toBeVisible();
    fireEvent.click(screen.getByText('기본급과 참여 수당'));
    update('기본급(원)', '10000');
    update('누적 참여 인원(명)', '4');
    expect(screen.getByText('계산 내역 복사')).toBeDisabled();
    update('일인당 수당(원)', '500');
    expect(screen.getByText('47,000원')).toBeVisible();
    update('정산 월', '2026-10');
    expect(screen.getByText('진행 기록 1회')).toBeVisible();
    expect(screen.getByText('45,000원')).toBeVisible();
    fireEvent.click(screen.getByText('재등록 매출 예상'));
    update('매달 만료 인원(명)', '3');
    update('수강권 금액(원)', '100000');
    update('예상 재등록률(%)', '0');
    expect(screen.getByText(/예상 월 매출 0원/)).toBeInTheDocument();
    expect(computeRetentionRevenueDefense(0, 0, 0).monthlyRecoveredManwon).toBe(0);
  });
});

describe('기구와 수업안', () => {
  it('checks all 42 prescribed IDs against the actual catalog, time and opening progression', () => {
    let checked = 0;
    let advanced = 0;
    for (const plan of CURATED_50MIN_MASTER_PRESETS) {
      const { steps, resolvedExercises } = buildMasterPresetSequenceSteps(plan);
      expect(steps[0]?.classSection).toBe('preparation');
      expect(steps.at(-1)?.classSection).toBe('cooldown');
      const catalog = new Map(resolvedExercises.map((e) => [e.id, e]));
      const result = analyzeSequenceFlow(steps, catalog);
      expect(result.totalDurationMin).toBe(50);
      expect(verifySequenceAiSafetyAndFidelity(steps, catalog).gates.every((g) => g.passed)).toBe(
        true,
      );
      steps.forEach((step, n) => {
        const exercise = resolvedExercises[n]!;
        expect(exercise.id).toBe(plan.blocks[n]?.exerciseId);
        expect(step.exerciseId).toBe(exercise.id);
        expect(isExerciseAuthoringEligible(exercise)).toBe(true);
        expect(Number(plan.level)).toBeGreaterThanOrEqual(Number(exercise.level));
        const demanding =
          (exercise.level === '2.0' || result.wavePoints[n]!.intensityScore >= 72) &&
          exercise.spinalPlanes.includes('extension');
        if (
          demanding ||
          /inversion|roll[\s-]?over|short[\s-]?spine|long[\s-]?spine|overhead|jackknife/i.test(
            exercise.nameEn,
          )
        ) {
          expect(steps.slice(0, n).some((step) => step.classSection === 'preparation')).toBe(true);
          advanced++;
        }
        checked++;
      });
    }
    expect(checked).toBe(42);
    expect(advanced).toBeGreaterThan(0);
  });

  it('does not substitute an unrelated exercise when a block has disappeared', () => {
    const first = CURATED_50MIN_MASTER_PRESETS[0]!;
    const broken = {
      ...first,
      blocks: [{ ...first.blocks[0]!, exerciseId: 'missing-item' }, ...first.blocks.slice(1)],
    };
    expect(buildMasterPresetSequenceSteps(broken)).toEqual({ steps: [], resolvedExercises: [] });
    expect(() => exportMasterPresetJson(broken)).toThrow(/동작/);
  });

  it('confirms before replacing a new draft that only has a title', () => {
    const onOpen = vi.fn();
    usePilatesStore.setState({
      activeTitle: '수요일 낮 수업',
      activeSteps: [],
      activeSubtitle: '',
    });
    render(<StudioLessons onOpenWorkbench={onOpen} />);
    fireEvent.click(screen.getByRole('button', { name: '사본 편집' }));
    expect(screen.getByRole('alert')).toHaveTextContent('수요일 낮 수업');
    fireEvent.click(screen.getByRole('button', { name: '취소' }));
    expect(onOpen).not.toHaveBeenCalled();
    expect(usePilatesStore.getState().activeTitle).toBe('수요일 낮 수업');
  });

  it('protects the workbench until confirmation and detects edits made during the decision', () => {
    const onOpen = vi.fn();
    usePilatesStore.setState({
      activeTitle: '내 수업',
      activeSteps: original.savedSequences[0]!.steps,
    });
    render(<StudioLessons onOpenWorkbench={onOpen} />);
    fireEvent.click(screen.getByRole('button', { name: '사본 편집' }));
    expect(screen.getByRole('alert')).toHaveTextContent('내 수업');
    fireEvent.click(screen.getByRole('button', { name: '취소' }));
    expect(usePilatesStore.getState().activeTitle).toBe('내 수업');
    fireEvent.click(screen.getByRole('button', { name: '사본 편집' }));
    act(() => usePilatesStore.setState({ activeTitle: '다른 화면에서 바꿈' }));
    fireEvent.click(screen.getByRole('button', { name: '현재 수업 바꾸기' }));
    expect(usePilatesStore.getState().activeTitle).toBe('다른 화면에서 바꿈');
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '사본 편집' }));
    fireEvent.click(screen.getByRole('button', { name: '현재 수업 바꾸기' }));
    expect(onOpen).toHaveBeenCalledOnce();
    expect(usePilatesStore.getState().activeSteps).toHaveLength(6);
  });

  it('keeps checked-in practice credits and counts consistent across promotion and undo, rejecting a stale tab', () => {
    const options = { onOpenPreset: vi.fn() };
    render(<StudioAttendance {...options} />);
    const read = () => JSON.parse(localStorage.getItem(practiceKey)!);
    expect(localStorage.getItem(practiceKey)).toBeNull();
    fireEvent.click(screen.getByTestId('os-checkin-spot-btn'));
    const checked = read();
    const selected = DEFAULT_FLOOR_CLASS_SLOTS.find((slot) => slot.id === checked.selectedSlotId)!;
    const active = (state: typeof checked) =>
      state.slots.find((s: { id: string }) => s.id === selected.id);
    expect(active(checked).bookings[2].passRemaining).toBe(
      selected.bookings[2].passRemaining - selected.deductCredits,
    );
    fireEvent.click(screen.getByTestId('os-cancel-autopromote-btn'));
    expect(active(read()).bookings[2].memberAliasKo).toBe(selected.waitlist[0]?.memberAliasKo);
    expect(read().instructors[0].todayCheckedInCount).toBe(
      checked.instructors[0].todayCheckedInCount - 1,
    );
    fireEvent.click(screen.getByTestId('os-undo-floor-btn'));
    expect(read()).toEqual(checked);
    localStorage.setItem(practiceKey, '{"version":22}');
    fireEvent.click(screen.getByTestId('os-cancel-autopromote-btn'));
    expect(screen.getByRole('alert')).toHaveTextContent('다른 화면');
    expect(localStorage.getItem(practiceKey)).toBe('{"version":22}');
  });

  it('shows no fake scores, never marks an empty signature and leaves unreadable data untouched', () => {
    expect(extractMasteredSkillNamesFromMap({})).toEqual([]);
    localStorage.setItem(practiceKey, 'not-valid-json');
    const view = render(<StudioAttendance onOpenPreset={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('읽을 수 없어요');
    expect(localStorage.getItem(practiceKey)).toBe('not-valid-json');
    view.unmount();
    localStorage.removeItem(practiceKey);
    render(<StudioMemberNotes />);
    expect(screen.getByTestId('os-confirm-waiver-btn')).toBeDisabled();
    expect(screen.getByTestId('os-renewal-kakao-preview').textContent).not.toMatch(
      /\d+점|회원님께 만료|이지은|리포머/,
    );
    expect(localStorage.getItem(practiceKey)).toBeNull();
    fireEvent.change(screen.getByLabelText('자리 별칭'), { target: { value: '벽 쪽' } });
    localStorage.setItem(STUDIO_SPOT_STORAGE_KEY, '[]');
    fireEvent.click(screen.getByTestId('os-apply-obs-to-spot-btn'));
    expect(screen.getByRole('alert')).toHaveTextContent('다른 화면');
    expect(localStorage.getItem(STUDIO_SPOT_STORAGE_KEY)).toBe('[]');
  });

  it('uses receiver-compatible QR defaults, permits per-station changes and defers backup requests', () => {
    const request = vi.fn();
    render(<StudioFloorLiveTelemetryStrip customWalFetch={request} />);
    const defaults = createDefaultStationFeedAssignments();
    for (const id of Object.keys(defaults)) {
      fireEvent.click(screen.getByTestId('floor-telemetry-qr-btn-' + id));
      const drawer = within(screen.getByTestId('floor-telemetry-qr-drawer'));
      expect(drawer.getByRole('textbox')).toHaveValue(defaults[id]?.roomCode);
      expect(drawer.getByRole('img')).toBeInTheDocument();
      fireEvent.change(drawer.getByRole('textbox'), { target: { value: 'changed-' + id } });
    }
    fireEvent.click(screen.getByTestId('floor-telemetry-qr-btn-station-1'));
    const code = screen.getByRole('textbox');
    expect(code).toHaveValue('changed-station-1');
    fireEvent.change(code, { target: { value: ' ' } });
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });
});
