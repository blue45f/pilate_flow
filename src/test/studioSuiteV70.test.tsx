import { openAdvancedWorkbench } from './workbenchControls';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { ClassBinderView } from '../components/ClassBinderView';
import { CurriculumProgressionSheet } from '../components/CurriculumProgressionSheet';
import { InstructorScheduleView } from '../components/InstructorScheduleView';
import { LiveStageView } from '../components/LiveStageView';
import { MemberBookingView } from '../components/MemberBookingView';
import { StudioCircuitPlannerCard } from '../components/StudioCircuitPlannerCard';
import { stepSchema } from '../schemas/cloudBackupSchema';
import { usePilatesStore } from '../store/usePilatesStore';
import type { ClassHistoryLog, SavedSequence } from '../types/pilates';
import { generateStudioCircuitPlan } from '../utils/circuitPlannerEngine';
import {
  buildSavedSequenceFromWeekDraft,
  generateFourWeekCurriculum,
} from '../utils/fourWeekProgressionEngine';
import {
  analyzeHistoryLogsForNextClass,
  buildAdaptiveNextClassDraft,
} from '../utils/historyAdaptiveBridge';
import {
  parseLiveRemoteKey,
  parseLiveVoiceCommand,
} from '../utils/liveHandsfreeController';
import { isRestStep } from '../utils/sequenceEngine';
import { syntheticPlanningExercise } from './planningFixtures';

const originalState = usePilatesStore.getState();

describe('Flow Atelier v7.0 Studio Suite & Regression Contracts', () => {
  beforeEach(() => {
    localStorage.clear();
    window.sessionStorage.clear();
    usePilatesStore.setState(originalState, true);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    usePilatesStore.setState(originalState, true);
    localStorage.clear();
    window.sessionStorage.clear();
  });

  it('parses Korean/English hands-free voice phrases and Bluetooth remote/pedal keys accurately', () => {
    expect(parseLiveVoiceCommand('다음 동작으로 넘어가 줘')?.kind).toBe('next-step');
    expect(parseLiveVoiceCommand('이전 동작')?.kind).toBe('prev-step');
    expect(parseLiveVoiceCommand('잠깐 멈춰')?.kind).toBe('pause');
    expect(parseLiveVoiceCommand('다시 시작')?.kind).toBe('resume');
    expect(parseLiveVoiceCommand('15초 추가')?.kind).toBe('extend-15s');
    expect(parseLiveVoiceCommand('30초 연장')?.kind).toBe('extend-30s');
    expect(parseLiveVoiceCommand('큐시트 열어')?.kind).toBe('toggle-cuesheet');

    expect(parseLiveRemoteKey({ key: 'PageDown' })?.kind).toBe('next-step');
    expect(parseLiveRemoteKey({ key: 'MediaTrackNext' })?.kind).toBe('next-step');
    expect(parseLiveRemoteKey({ key: 'PageUp' })?.kind).toBe('prev-step');
    expect(parseLiveRemoteKey({ key: ']' })?.kind).toBe('extend-15s');
    expect(parseLiveRemoteKey({ key: '+' })?.kind).toBe('extend-30s');
  });

  it('executes Bluetooth clicker keys and +15s/+30s extensions directly in LiveStageView', () => {
    const state = usePilatesStore.getState();
    const firstTwo = state.exercises.slice(0, 2);
    usePilatesStore.setState({
      activeSteps: firstTwo.map((ex, i) => ({
        kind: 'exercise',
        stepId: `live-v70-${i}`,
        order: i + 1,
        exerciseId: ex.id,
        blockCategory: ex.blockCategory,
        durationMin: 2,
        selectedLayer: 'standard',
      })),
    });

    render(<LiveStageView onOpenLogModal={vi.fn()} />);
    expect(screen.getByTestId('live-remote-ready-strip')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: firstTwo[0].nameKo })).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('live-stage-extend-15s-btn'));
    expect(screen.getByRole('timer')).toHaveTextContent('02:15');

    fireEvent.keyDown(window, { key: 'PageDown', code: 'PageDown' });
    expect(screen.getByRole('heading', { level: 2, name: firstTwo[1].nameKo })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'PageUp', code: 'PageUp' });
    expect(screen.getByRole('heading', { level: 2, name: firstTwo[0].nameKo })).toBeInTheDocument();
  });

  it('builds schema-valid adaptive follow-up sequences from instructor history reflections and preserves existing logs', () => {
    const state = usePilatesStore.getState();
    // Synthetic reviewed fixtures isolate history behavior from the unreviewed
    // production catalog. The free-text wrist/spring note must not change setup.
    const warmEx = syntheticPlanningExercise('reformer', 'warmup');
    const wristEx = syntheticPlanningExercise('reformer', 'plank');
    const coreEx = syntheticPlanningExercise('reformer', 'core');
    const coolEx = syntheticPlanningExercise('reformer', 'cooldown');
    const reviewed = [warmEx, wristEx, coreEx, coolEx];
    const snapshot = reviewed.map((exercise, index) => ({
      kind: 'exercise' as const,
      stepId: 'safe-history-' + index,
      order: index + 1,
      exerciseId: exercise.id,
      durationMin: 4,
      blockCategory: exercise.blockCategory,
      selectedLayer: 'standard' as const,
      customSpringOverride: '2R + 1B · QA fixture',
    }));

    const feedbackLog: ClassHistoryLog = {
      id: 'log-v70-feedback-1',
      sequenceId: 'seq-prev-1',
      sequenceTitle: '저녁 그룹 플로우',
      groupId: state.classGroups[0]?.id ?? 'grp-1',
      groupName: state.classGroups[0]?.name ?? '저녁반',
      taughtAt: '2026-11-10T10:00:00.000Z',
      apparatus: 'reformer',
      level: '2.0',
      exerciseIds: reviewed.map(ex => ex.id),
      stepsSnapshot: snapshot,
      rating: 2,
      intensity: 'intense',
      instructorReflection: '플랭크에서 손목 부담 관찰, 스프링 무거움 피드백 확인.',
    };

    const signal = analyzeHistoryLogsForNextClass([feedbackLog]);
    expect(signal).not.toBeNull();
    expect(signal!.cautionTags).toContain('wrist');
    expect(signal!.springLoadSignal).toBe('review');
    expect(signal!.recommendedLayer).toBe('easy');

    const prescription = buildAdaptiveNextClassDraft({
      logs: [feedbackLog],
      exercises: reviewed,
      ownedEquipment: ['reformer'],
    });
    expect(prescription).not.toBeNull();
    expect(prescription!.steps).toEqual(snapshot);
    expect(prescription!.substitutions).toEqual([]);
    for (const step of prescription!.steps) {
      expect(stepSchema.safeParse(step).success).toBe(true);
    }

    usePilatesStore.setState({ historyLogs: [feedbackLog], exercises: reviewed, ownedEquipment: ['reformer'] });
    render(<ClassBinderView view="history" onOpenLogModal={vi.fn()} />);
    const proposal = screen.getByTestId('binder-adaptive-bridge-card');
    expect(proposal).toBeInTheDocument();
    fireEvent.click(within(proposal).getByText('다음 수업 제안'));

    fireEvent.click(screen.getByTestId('binder-apply-adaptive-next-btn'));
    expect(usePilatesStore.getState().activeTitle).toContain('피드백 보정');
    expect(usePilatesStore.getState().historyLogs).toHaveLength(1);
    expect(usePilatesStore.getState().historyLogs[0].id).toBe('log-v70-feedback-1');
  });

  it('generates multi-apparatus circuit sequences and 4-week progressive curricula that pass cloudBackupSchema', () => {
    const state = usePilatesStore.getState();
    const circuit = generateStudioCircuitPlan({
      exercises: state.exercises,
      ownedEquipment: state.ownedEquipment,
      stationCount: 3,
      roundCount: 2,
      transitionSec: 45,
      targetMinutes: 50,
    });
    expect(circuit).not.toBeNull();
    for (const step of circuit!.steps) {
      expect(stepSchema.safeParse(step).success).toBe(true);
    }

    render(<StudioCircuitPlannerCard />);
    fireEvent.click(screen.getByTestId('circuit-replace-apply-btn'));
    expect(usePilatesStore.getState().activeApparatus).toBe('mixed');
    cleanup();

    const curriculum = generateFourWeekCurriculum({
      exercises: state.exercises,
      themeId: 'posture-core',
      apparatus: 'reformer',
      baseLevel: '1.0',
      targetMinutes: 50,
      groupLabelKo: '월수금 체형반',
    });
    expect(curriculum).not.toBeNull();
    expect(curriculum!.weeks).toHaveLength(4);
    for (const wk of curriculum!.weeks) {
      const seq = buildSavedSequenceFromWeekDraft(wk);
      expect(seq.focusTags.length).toBeGreaterThan(0);
      expect(seq.taughtCount).toBe(0);
    }

    const beforeSavedCount = usePilatesStore.getState().savedSequences.length;
    render(<CurriculumProgressionSheet />);
    fireEvent.click(screen.getByTestId('curriculum-save-all-4weeks-btn'));
    expect(usePilatesStore.getState().savedSequences.length).toBe(beforeSavedCount + 4);
  });

  it('opens global Cmd+K StudioCommandPalette from App topbar and loads a saved sequence without error', () => {
    render(<App />);
    const openBtn = screen.getByTestId('topbar-command-palette-btn');
    fireEvent.click(openBtn);
    const dialog = screen.getByTestId('studio-command-palette');
    expect(dialog).toBeInTheDocument();

    const saved = usePilatesStore.getState().savedSequences[0];
    if (saved) {
      const seqButtons = within(dialog).getAllByRole('button', { name: /불러오기/ });
      expect(seqButtons.length).toBeGreaterThan(0);
      fireEvent.click(seqButtons[0]);
    }
  });

  it('renders MemberBookingView 360 preview drawer on booking confirmation and InstructorScheduleView cleanly', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 26, 8));
    render(<MemberBookingView onSwitchToInstructor={vi.fn()} />);
    const reserveBtns = screen.getAllByRole('button', { name: /예약하기/ });
    const firstEnabled = reserveBtns.find((b) => !b.hasAttribute('disabled')) ?? reserveBtns[0];
    fireEvent.click(firstEnabled);
    expect(screen.getByTestId('member-spot-360-preview-drawer')).toBeInTheDocument();
    cleanup();

    render(<InstructorScheduleView />);
    expect(document.body.textContent).toBeTruthy();
  });

  it(
    'completes full core instructor journey (수업 작성 → 저장 → 진행 → 기록) while preserving pre-existing user data and 3D visual elements',
    async () => {
      // Pin only Date so real setTimeout and real setInterval stay active for React.lazy Suspense
      // resolution and Testing Library waitFor/findByRole polling across standard Vitest workers.
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2026-11-12T10:00:00.000Z'));

      const baseState = usePilatesStore.getState();
      const eligibleReformer = baseState.exercises.filter(
        (ex) => ex.apparatus === 'reformer' && ex.id.startsWith('original-'),
      );
      const exWarm =
        eligibleReformer.find((e) => e.blockCategory === 'warmup') ?? eligibleReformer[0];
      const exMain =
        eligibleReformer.find((e) => e.blockCategory === 'core') ?? eligibleReformer[1];
      const exCool =
        eligibleReformer.find((e) => e.blockCategory === 'cooldown') ?? eligibleReformer[2];

      const existingUserSeq: SavedSequence = {
        id: 'user-existing-seq-preserve-01',
        title: '보존 검증용 기존 개인레슨 시퀀스',
        subtitle: '사용자 기존 보관 데이터',
        apparatus: 'cadillac',
        level: '1.0',
        focusTags: ['척추 분절'],
        targetMinutes: 50,
        createdAt: '2026-11-01T09:00:00.000Z',
        updatedAt: '2026-11-01T09:00:00.000Z',
        taughtCount: 2,
        steps: [
          {
            kind: 'exercise',
            stepId: 'existing-step-1',
            order: 1,
            exerciseId: exWarm.id,
            blockCategory: exWarm.blockCategory,
            durationMin: 10,
            selectedLayer: 'standard',
          },
        ],
      };

      const existingUserLog: ClassHistoryLog = {
        id: 'user-existing-log-preserve-01',
        sequenceId: existingUserSeq.id,
        sequenceTitle: existingUserSeq.title,
        groupId: baseState.classGroups[0].id,
        groupName: baseState.classGroups[0].name,
        taughtAt: '2026-11-05T09:00:00.000Z',
        apparatus: 'cadillac',
        level: '1.0',
        exerciseIds: [exWarm.id],
        rating: 5,
        intensity: 'moderate',
        instructorReflection: '기존 사용자 수업 기록 보존 확인용 메모',
        actualDurationSec: 3000,
      };

      usePilatesStore.setState({
        activeTab: 'workbench',
        activeSequenceId: 'e2e-new-class-draft',
        activeTitle: '목요일 오전 리포머 코어 밸런스',
        activeSubtitle: '정렬·호흡 집중 30분',
        activeApparatus: 'reformer',
        activeLevel: '1.5',
        activeTargetMinutes: 30,
        activeTargetGroupId: baseState.classGroups[0].id,
        activeSteps: [
          {
            kind: 'exercise',
            stepId: 'e2e-step-1',
            order: 1,
            exerciseId: exWarm.id,
            blockCategory: exWarm.blockCategory,
            durationMin: 10,
            explanationSec: 20,
            transitionSec: 15,
            repetitions: 8,
            selectedLayer: 'standard',
          },
          {
            kind: 'exercise',
            stepId: 'e2e-step-2',
            order: 2,
            exerciseId: exMain.id,
            blockCategory: exMain.blockCategory,
            durationMin: 10,
            explanationSec: 20,
            transitionSec: 15,
            repetitions: 10,
            selectedLayer: 'standard',
          },
        ],
        savedSequences: [existingUserSeq],
        historyLogs: [existingUserLog],
      });

      render(<App />);
      await openAdvancedWorkbench();
      const primaryNav = () => within(screen.getByRole('navigation', { name: '주 메뉴' }));

      // 1. 수업 작성 (Workbench): progressive drawers stay collapsed by default; append 3rd movement; inspect 3D preview
      expect(
        (screen.getByTestId('workbench-circuit-planner-drawer') as HTMLDetailsElement).open,
      ).toBe(false);
      // History suggestions belong to the history view. The incomplete legacy
      // log must not apply a speculative next-class prescription on this workbench.
      expect(screen.queryByTestId('workbench-adaptive-history-drawer')).toBeNull();
      expect(usePilatesStore.getState().historyLogs).toEqual([existingUserLog]);

      act(() => {
        usePilatesStore.getState().appendExerciseToSequence(exCool.id, exCool.blockCategory);
      });
      expect(usePilatesStore.getState().activeSteps.filter((s) => !isRestStep(s))).toHaveLength(3);

      fireEvent.click(screen.getByRole('button', { name: '시퀀스 미리보기' }));
      const previewDialog = await screen.findByRole(
        'dialog',
        { name: '전체 수업 계획 미리보기' },
        { timeout: 10000 },
      );
      expect(within(previewDialog).getByTestId('plan-preview-3d-hero')).toBeInTheDocument();
      fireEvent.click(within(previewDialog).getByRole('button', { name: '계획 미리보기 닫기' }));

      // 2. 수업 저장 (Workbench Save -> Binder): save new sequence & verify both new and pre-existing sequences render with 3D thumbnails
      const saveFlowBtn = screen
        .getAllByRole('button', { name: /^저장$/ })
        .find((btn) => btn.classList.contains('save-flow'));
      if (saveFlowBtn) {
        fireEvent.click(saveFlowBtn);
      } else {
        act(() => {
          usePilatesStore.getState().saveCurrentSequenceToBinder(true);
        });
      }
      const newlySavedId = usePilatesStore.getState().activeSequenceId;
      expect(newlySavedId).toBeTruthy();

      fireEvent.click(primaryNav().getByRole('button', { name: '저장한 수업' }));
      expect(
        await screen.findByRole(
          'heading',
          { name: '목요일 오전 리포머 코어 밸런스' },
          { timeout: 10000 },
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { name: '보존 검증용 기존 개인레슨 시퀀스' }),
      ).toBeInTheDocument();
      const savedThumbs = document.querySelectorAll(
        '[data-testid="binder-saved-card-3d-preview"] img',
      );
      expect(savedThumbs.length).toBeGreaterThanOrEqual(2);

      // 3. 수업 진행 및 종료 (Preview -> LiveStageView -> Finish Review): run timer, +15s, PageDown, finish review
      fireEvent.click(primaryNav().getByRole('button', { name: '수업 만들기' }));
      await openAdvancedWorkbench();
      fireEvent.click(
        await screen.findByRole('button', { name: '시퀀스 미리보기' }, { timeout: 10000 }),
      );
      const previewDialog2 = await screen.findByRole(
        'dialog',
        { name: '전체 수업 계획 미리보기' },
        { timeout: 10000 },
      );
      fireEvent.click(within(previewDialog2).getByRole('button', { name: '수업 시작' }));

      await waitFor(
        () => {
          expect(usePilatesStore.getState().activeTab).toBe('stage');
        },
        { timeout: 10000 },
      );
      expect(await screen.findByRole('timer', {}, { timeout: 10000 })).toBeInTheDocument();
      expect(screen.getByTestId('live-remote-ready-strip')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: '수업 시작' }));
      act(() => {
        vi.setSystemTime(Date.now() + 10_000);
        document.dispatchEvent(new Event('visibilitychange'));
      });
      fireEvent.click(screen.getByTestId('live-stage-extend-15s-btn'));
      expect(screen.getByRole('timer')).toHaveTextContent('10:05');

      fireEvent.keyDown(window, { key: 'PageDown', code: 'PageDown' });
      expect(
        screen.getByRole('heading', { level: 2, name: exMain.nameKo }),
      ).toBeInTheDocument();
      fireEvent.keyDown(window, { key: 'PageDown', code: 'PageDown' });
      expect(
        screen.getByRole('heading', { level: 2, name: exCool.nameKo }),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('live-stage-finish-cta-btn'));
      const reviewDialog = await screen.findByRole(
        'dialog',
        { name: '수업 진행을 마칠까요?' },
        { timeout: 10000 },
      );
      expect(within(reviewDialog).getByText('00:10')).toBeInTheDocument();
      fireEvent.click(within(reviewDialog).getByRole('button', { name: /검토하고 기록하기/ }));

      // 4. 수업 기록 (Lazy LogSessionModal -> History): await lazy modal, submit reflection & verify snapshot + adaptive bridge + data preservation
      const logDialog = await screen.findByRole(
        'dialog',
        { name: '수업 기록 남기기' },
        { timeout: 15000 },
      );
      expect(within(logDialog).getByTestId('log-session-3d-banner')).toBeInTheDocument();
      const memoBox = within(logDialog).getByRole('textbox', {
        name: '다음 수업을 위한 메모 (선택)',
      });
      fireEvent.change(memoBox, {
        target: { value: '플랭크 구간에서 손목 지지 부담 관찰, 스프링 무거움 피드백 확인' },
      });
      fireEvent.click(within(logDialog).getByRole('button', { name: /수업 기록 저장/ }));

      await waitFor(
        () => {
          expect(usePilatesStore.getState().activeTab).toBe('history');
        },
        { timeout: 10000 },
      );
      expect(
        screen.queryByRole('dialog', { name: '수업 기록 남기기' }),
      ).not.toBeInTheDocument();

      const afterState = usePilatesStore.getState();
      expect(afterState.historyLogs).toHaveLength(2);
      expect(afterState.historyLogs[0]).toMatchObject({
        sequenceId: newlySavedId,
        sequenceTitle: '목요일 오전 리포머 코어 밸런스',
        actualDurationSec: 10,
      });
      expect(afterState.historyLogs.some((l) => l.id === 'user-existing-log-preserve-01')).toBe(
        true,
      );
      expect(afterState.savedSequences.some((s) => s.id === 'user-existing-seq-preserve-01')).toBe(
        true,
      );
      expect(
        afterState.savedSequences.find((s) => s.id === newlySavedId)?.taughtCount,
      ).toBe(1);

      const adaptiveBanner = await screen.findByTestId(
        'binder-adaptive-bridge-card',
        {},
        { timeout: 10000 },
      );
      expect(adaptiveBanner).toHaveTextContent('손목 지지 부담 완화');
      expect(screen.getByText('기존 사용자 수업 기록 보존 확인용 메모')).toBeInTheDocument();
    },
    30000,
  );
});
