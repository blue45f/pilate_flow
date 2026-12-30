import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { StartupEcosystemMegaHub } from '../../components/StartupEcosystemMegaHub';
import ClassToolsForLesson from '../../components/ClassToolsForLesson';
import { getActiveSequencePlanningCriteria, usePilatesStore as store } from '../../store/usePilatesStore';
import { getSequenceDurations, isRestStep } from '../../utils/sequenceEngine';
import { ALL_INTERNALIZED_PILATES_EXERCISES as catalog } from '../../data/completePilatesSpecialtyRepertoire';
import { INITIAL_EXERCISES as basics } from '../../data/pilatesCatalog';
import type { SequenceStep } from '../../types/pilates';
import { buildClassDraft } from './composition';

function tool(name: string) {
  fireEvent.change(screen.getByLabelText('도구 선택'), { target: { value: name } });
}
const openSteps: SequenceStep[] = basics.slice(0, 8).map((ex, index) => ({
  stepId: String(index),
  exerciseId: ex.id,
  blockCategory: ex.blockCategory,
  durationMin: 3,
  selectedLayer: 'standard',
  order: index + 1,
}));
const forbidden =
  /벤처|벤치마크|자극|전문가|준비도|초고속|맞춤 조합|5초 맞춤|점수|홀딩|마스터|권장 스프링|약정|차감|진단|처방|이라면 무조건/;
const holder = () => screen.getByTestId('startup-ecosystem-mega-hub');

describe('수업 도구', () => {
  it('새 수업에서 동작과 장비를 보여 주되, 저장된 수업처럼 소개하지 않는다', () => {
    render(
      <StartupEcosystemMegaHub
        exercises={catalog}
        availableEquipment={['mat']}
        availableProps={['loop-band']}
      />,
    );
    expect(screen.getByLabelText('쓸 수 있는 소도구')).toHaveValue('none');
    expect(within(screen.getByLabelText('기구')).getAllByRole('option')).toHaveLength(1);
    tool('balance');
    expect(screen.getByText(/수업을 만들면/)).toBeInTheDocument();
    expect(screen.queryByText('몸통 움직임')).toBeNull();
    expect(screen.getByRole('link', { name: '자료실' })).toHaveAttribute('target', '_blank');
  });

  it('보유 기구와 반의 최대 난이도를 넘지 않고, 기존 수업은 두 번째 확인 뒤에만 바꾼다', () => {
    const apply = vi.fn();
    const base = {
      exercises: catalog,
      currentSequenceSteps: openSteps,
      onApplyComposedExercises: apply,
    };
    const { rerender } = render(
      <StartupEcosystemMegaHub {...base} availableEquipment={['mat', 'reformer']} maxLevel="1.5" />,
    );
    const start = () =>
      fireEvent.click(screen.getByRole('button', { name: '50분 수업으로 바꾸기' }));
    start();
    expect(apply).not.toHaveBeenCalled();
    expect(screen.getByText('취소')).toHaveFocus();
    fireEvent.click(screen.getByText('취소'));
    expect(screen.getByRole('button', { name: '50분 수업으로 바꾸기' })).toHaveFocus();
    expect(apply).not.toHaveBeenCalled();
    start();
    rerender(<StartupEcosystemMegaHub {...base} availableEquipment={['chair']} maxLevel="1.0" />);
    expect(screen.queryByRole('button', { name: '수업 바꾸기' })).toBeNull();
    expect(screen.getByLabelText('기구')).toHaveValue('chair');
    expect(screen.getByLabelText('최대 난이도')).toHaveValue('1.0');
    start();
    fireEvent.click(screen.getByRole('button', { name: '수업 바꾸기' }));
    expect(apply).toHaveBeenCalledOnce();
    const [picked, title, minutes] = apply.mock.calls[0];
    expect(picked).toEqual(
      expect.arrayContaining([expect.objectContaining({ apparatus: 'chair' })]),
    );
    expect(
      picked.every(
        (item: { apparatus: string; level: string }) =>
          item.apparatus === 'chair' && item.level === '1.0',
      ),
    ).toBe(true);
    expect(title).toContain('체어');
    expect(minutes).toBe(50);
    rerender(<StartupEcosystemMegaHub {...base} availableEquipment={[]} />);
    expect(screen.queryByRole('button', { name: /수업으로 바꾸기/ })).toBeNull();
  });

  it('60분 기존 수업을 유지하고 선택한 시간으로 바꾸기 전 확인한다', () => {
    const draft = buildClassDraft(catalog, {
      durationMinutes: 60, apparatus: 'mat', availableEquipment: ['mat'],
      level: '1.0', focusArea: 'full_body',
    });
    expect(draft.issue).toBe('');
    const apply = vi.fn();
    render(<StartupEcosystemMegaHub exercises={catalog} currentSequenceSteps={draft.steps}
      availableEquipment={['mat']} maxLevel="1.0" onApplyComposedExercises={apply} />);
    const time = screen.getByLabelText('수업 시간');
    expect(time).toHaveValue('60');
    fireEvent.change(time, { target: { value: '50' } });
    fireEvent.change(time, { target: { value: '60' } });
    fireEvent.click(screen.getByRole('button', { name: '60분 수업으로 바꾸기' }));
    expect(apply).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '수업 바꾸기' }));
    expect(apply).toHaveBeenCalledOnce();
    expect(apply.mock.calls[0][1]).toContain('60분');
    expect(apply.mock.calls[0][2]).toBe(60);
  });

  it('기존 휴식을 표시하고 60분 중 5분 휴식을 미리본 그대로 적용·저장·복구한다', () => {
    const original = store.getState();
    const previous = buildClassDraft(catalog, {
      durationMinutes: 60, restMinutes: 3, apparatus: 'mat', availableEquipment: ['mat'],
      level: '1.0', focusArea: 'full_body',
    });
    expect(previous.issue).toBe('');
    const oldSteps = previous.steps.flatMap((step) => isRestStep(step)
      ? [{ ...step, stepId: 'old-rest-1', durationMin: 1 }, { ...step, stepId: 'old-rest-2', durationMin: 2 }]
      : [step]).map((step, i) => ({ ...step, order: i + 1, instructorNote: '기존 메모 ' + i }));
    const oldSequenceId = 'old-rest-class';
    try {
      store.setState({ ...original, exercises: previous.moves, activeSteps: oldSteps,
        activeSequenceId: oldSequenceId, activeTitle: '이전 60분 수업', activeTargetMinutes: 60,
        activeLevel: '1.0', activeApparatus: 'mat', activeTargetGroupId: '',
        activeScheduleContext: undefined, classGroups: [], ownedEquipment: ['mat'], ownedProps: [],
        draftCriteria: null, lastCriteria: null, undoStack: [], redoStack: [], savedSequences: [],
      }, true);
      render(<ClassToolsForLesson />);
      const rest = screen.getByLabelText(/휴식 시간\(분\)/);
      expect(rest).toHaveValue(3);
      fireEvent.change(rest, { target: { value: '0' } });
      fireEvent.click(screen.getByRole('button', { name: '60분 수업으로 바꾸기' }));
      expect(screen.getByRole('status')).toHaveTextContent('03:00 → 00:00');
      fireEvent.click(screen.getByText('취소'));
      expect(store.getState().activeSteps).toEqual(oldSteps);
      fireEvent.change(rest, { target: { value: '5' } });
      const preview = buildClassDraft(catalog, {
        durationMinutes: 60, restMinutes: 5, apparatus: 'mat', availableEquipment: ['mat'],
        level: '1.0', focusArea: 'full_body',
      });
      expect(preview.issue).toBe('');
      expect(within(screen.getByLabelText('구간별 시간')).getByText('05:00')).toBeInTheDocument();
      fireEvent.click(screen.getByText(/기본 동작 .*개/));
      expect(screen.getAllByText('휴식').length).toBeGreaterThanOrEqual(2);
      fireEvent.click(screen.getByRole('button', { name: '60분 수업으로 바꾸기' }));
      expect(screen.getByRole('status')).toHaveTextContent('03:00 → 05:00');
      fireEvent.click(screen.getByText('취소'));
      expect(store.getState().activeSteps).toEqual(oldSteps);
      fireEvent.click(screen.getByRole('button', { name: '60분 수업으로 바꾸기' }));
      fireEvent.click(screen.getByRole('button', { name: '수업 바꾸기' }));
      const applied = store.getState();
      expect(applied.activeSteps).toEqual(preview.steps.map((step) => ({ ...step, stepId: expect.any(String) })));
      expect(getSequenceDurations(applied.activeSteps)).toEqual({ totalSec: 3600, exerciseSec: 3300, restSec: 300 });
      expect(applied.activeSteps.filter(isRestStep)).toHaveLength(1);
      expect(getActiveSequencePlanningCriteria(applied).restMinutes).toBe(5);
      expect(applied.undoStack).toHaveLength(1);
      act(() => applied.undoSequence());
      expect(store.getState()).toMatchObject({ activeSequenceId: oldSequenceId, activeTitle: '이전 60분 수업', activeSteps: oldSteps });
      act(() => store.getState().redoSequence());
      expect(store.getState().activeSteps).toEqual(applied.activeSteps);
      let savedId = '';
      act(() => { savedId = store.getState().saveCurrentSequenceToBinder(); });
      const saved = store.getState().savedSequences.find((item) => item.id === savedId)!;
      expect(saved.steps).toEqual(applied.activeSteps);
      expect(saved.criteriaSnapshot?.restMinutes).toBe(5);
      act(() => store.getState().loadSequenceIntoWorkbench(savedId));
      expect(store.getState().activeSteps).toEqual(applied.activeSteps);
      expect(getActiveSequencePlanningCriteria(store.getState()).restMinutes).toBe(5);
    } finally { act(() => store.setState(original, true)); }
  });

  it('잠긴 단계가 있으면 덮어쓰기도 재배치도 할 수 없고 기구 점검에서 원본 순서를 지킨다', () => {
    const steps = openSteps.map((step, i) => ({ ...step, locked: i === 1 }));
    const preview = vi.fn(),
      reorder = vi.fn();
    render(
      <StartupEcosystemMegaHub
        exercises={basics}
        currentSequenceSteps={steps}
        availableEquipment={['mat']}
        onApplyComposedExercises={vi.fn()}
        onSelectExercisePreview={preview}
        onApplyMinimizedSpringSteps={reorder}
      />,
    );
    expect(screen.getByText(/잠근 단계/)).toBeInTheDocument();
    expect(screen.queryByTestId('apply-downdog-composed-flow-btn')).toBeNull();
    tool('balance');
    expect(screen.getByText('잠금')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '다음 단계' }));
    fireEvent.click(screen.getByText(basics[4].nameKo));
    expect(preview).toHaveBeenLastCalledWith(basics[4]);
    expect(reorder).not.toHaveBeenCalled();
  });

  it('3,008건을 모두 검색하고 동작·기구를 대조한 후보만 열 수 있다', () => {
    const preview = vi.fn();
    render(
      <StartupEcosystemMegaHub
        initialTab="finder"
        exercises={catalog}
        availableEquipment={['mat']}
        onSelectExercisePreview={preview}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      catalog.length.toLocaleString('ko-KR') + '개',
    );
    const query = () => screen.getByRole('searchbox');
    const last = catalog.at(-1)!;
    fireEvent.change(query(), { target: { value: last.nameKo } });
    fireEvent.click(screen.getByText(last.nameKo));
    fireEvent.click(screen.getByRole('button', { name: '동작 보기' }));
    expect(preview).toHaveBeenCalledWith(last);
    fireEvent.click(screen.getByText('검색 결과'));
    expect(query()).toHaveValue(last.nameKo);
    const from = catalog.find((ex) => ex.id === 'original-reformer-supported-bridge')!;
    fireEvent.change(query(), { target: { value: from.nameKo } });
    fireEvent.click(screen.getByText(from.nameKo));
    expect(screen.getByLabelText('다른 기구에서 찾아보기')).toHaveValue('mat');
    fireEvent.click(screen.getByText('후보 동작 보기'));
    const candidate = preview.mock.lastCall![0];
    expect(candidate.apparatus).toBe('mat');
    expect(Number(candidate.level)).toBeLessThanOrEqual(Number(from.level));
    expect(holder()).not.toHaveTextContent(forbidden);
  });

  it('회원 화면에는 호흡과 실제 입력한 연습만 남긴다', () => {
    render(<StartupEcosystemMegaHub initialTab="readiness" exercises={basics} />);
    expect(
      within(screen.getByLabelText('도구 선택'))
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['호흡과 타이머', '연습 기록']);
    expect(screen.queryByText(/스프링|준비도|도전|충분|선생님|느린 호흡을 유지/)).toBeNull();
    tool('habit');
    expect(screen.queryByText(/타이머 합계/)).toBeNull();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '한 번 더 봐 둘 부분' } });
    tool('readiness');
    tool('habit');
    expect(screen.getByRole('textbox')).toHaveValue('한 번 더 봐 둘 부분');
  });

  it('회원 안내를 바꿔도 내용을 보존하며 약관이나 예약 결과를 지어내지 않는다', () => {
    render(<StartupEcosystemMegaHub initialTab="studio_ops" exercises={basics} />);
    for (const option of within(screen.getByLabelText('상황')).getAllByRole('option')) {
      fireEvent.change(screen.getByLabelText('상황'), { target: { value: option.textContent } });
      expect((screen.getByLabelText('보낼 내용') as HTMLTextAreaElement).value).not.toMatch(
        forbidden,
      );
    }
    fireEvent.change(screen.getByLabelText('보낼 내용'), {
      target: { value: '다음 수업에서 만나요.' },
    });
    tool('readiness');
    tool('studio_ops');
    expect(screen.getByLabelText('보낼 내용')).toHaveValue('다음 수업에서 만나요.');
  });
});

describe('타이머와 기록', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  it('실시간 간격과 들숨·날숨을 표시하고 화면을 숨기면 멈춘다', () => {
    vi.useFakeTimers();
    render(<StartupEcosystemMegaHub initialTab="readiness" exercises={basics} />);
    fireEvent.click(screen.getByText('시작'));
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getByRole('status')).toHaveTextContent('날숨');
    expect(screen.getByRole('timer')).toHaveTextContent('00:02');
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    fireEvent(document, new Event('visibilitychange'));
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole('timer')).toHaveTextContent('00:02');
    expect(screen.getByRole('button', { name: '이어서 시작' })).toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('타이머를 끝낸 뒤 선택한 기록만 담으며 화면을 닫으면 비운다', () => {
    vi.useFakeTimers();
    const view = <StartupEcosystemMegaHub initialTab="readiness" exercises={basics} />;
    const { unmount } = render(view);
    fireEvent.change(screen.getByLabelText('종류'), { target: { value: 'repeat' } });
    fireEvent.click(screen.getByText('시작'));
    act(() => vi.advanceTimersByTime(31000));
    expect(screen.getByRole('status')).toHaveTextContent('휴식');
    act(() => vi.advanceTimersByTime(149000));
    expect(screen.getByRole('status')).toHaveTextContent('완료');
    expect(vi.getTimerCount()).toBe(0);
    fireEvent.click(screen.getByText('연습 기록에 담기'));
    expect(screen.getByText(/타이머 합계 03:00/)).toBeInTheDocument();
    unmount();
    render(view);
    tool('habit');
    expect(screen.queryByText(/타이머 합계/)).toBeNull();
  });
  it('다른 도구로 이동하거나 닫으면 실행 중인 타이머도 정리한다', () => {
    vi.useFakeTimers();
    const view = render(<StartupEcosystemMegaHub initialTab="readiness" exercises={basics} />);
    fireEvent.click(screen.getByText('시작'));
    tool('habit');
    expect(vi.getTimerCount()).toBe(0);
    tool('readiness');
    fireEvent.click(screen.getByText('시작'));
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('복사가 거절되면 성공 문구 대신 직접 복사할 내용을 선택한다', async () => {
    const writeText = vi
      .fn()
      .mockRejectedValueOnce(new Error('denied'))
      .mockResolvedValueOnce(undefined);
    const previous = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    try {
      render(<StartupEcosystemMegaHub exercises={basics} initialTab="studio_ops" />);
      const area = screen.getByLabelText('보낼 내용') as HTMLTextAreaElement;
      fireEvent.change(area, { target: { value: '첫 수업 안내' } });
      fireEvent.click(screen.getByText('복사'));
      expect(await screen.findByRole('status')).toHaveTextContent('직접 복사');
      expect(area.selectionEnd).toBe(area.value.length);
      expect(screen.queryByText('복사했어요.')).toBeNull();
      fireEvent.click(screen.getByText('복사'));
      expect(await screen.findByText('복사했어요.')).toBeInTheDocument();
      expect(writeText).toHaveBeenLastCalledWith('첫 수업 안내');
    } finally {
      if (previous) Object.defineProperty(navigator, 'clipboard', previous);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });
});
