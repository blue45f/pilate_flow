import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../data/completePilatesSpecialtyRepertoire';
import { DEFAULT_OWNED_EQUIPMENT } from '../data/equipmentCatalog';
import { INITIAL_EXERCISES, INITIAL_HISTORY_LOGS } from '../data/pilatesCatalog';
import { usePilatesStore } from '../store/usePilatesStore';
import type { SequenceStep } from '../types/pilates';
import { getSequenceDurations } from '../utils/sequenceEngine';
import {
  StudioStrategyAndAnalyticsPanel,
  type StrategyPanelView,
} from './StudioStrategyAndAnalyticsPanel';

const initial = usePilatesStore.getState();
const setup = {
  activeTitle: '저녁 수업',
  activeSubtitle: '직접 적은 메모',
  activeApparatus: 'mat' as const,
  activeLevel: '1.5' as const,
  activeTargetMinutes: 30,
  activeSequenceId: 'prior-plan',
};
const warm: SequenceStep = {
  stepId: 'pelvis',
  exerciseId: 'original-mat-pelvic-clock',
  order: 1,
  blockCategory: 'warmup',
  durationMin: 5,
  selectedLayer: 'standard',
};
const main: SequenceStep = {
  stepId: 'knee',
  exerciseId: 'original-mat-knee-fold',
  order: 2,
  blockCategory: 'core',
  durationMin: 5,
  selectedLayer: 'standard',
};
const rest: SequenceStep = {
  ...main,
  stepId: 'break',
  kind: 'rest',
  exerciseId: '',
  durationMin: 0.25,
};
const click = (id: string) => fireEvent.click(screen.getByTestId(id));
function change(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
function show(view: StrategyPanelView = 'telemetry') {
  return render(<StudioStrategyAndAnalyticsPanel defaultView={view} />);
}
const read = usePilatesStore.getState;
beforeEach(() => {
  usePilatesStore.setState({
    ...initial,
    ...setup,
    activeSteps: [warm, main],
    exercises: INITIAL_EXERCISES,
    historyLogs: [],
    ownedEquipment: [...DEFAULT_OWNED_EQUIPMENT],
    ownedApparatus: ['mat', 'reformer', 'barrel', 'chair', 'cadillac'],
    ownedProps: [],
    draftCriteria: null,
    lastCriteria: null,
  });
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('수업 도구', () => {
  it('다섯 탭에서 작업을 선택하고 빈 수업에서는 가상 수치 없이 구성으로 이동한다', () => {
    usePilatesStore.setState({ activeSteps: [] });
    show();
    const panel = screen.getByTestId('studio-strategy-analytics-panel');
    expect(panel.querySelectorAll('[data-testid^="intel-tab-"]')).toHaveLength(5);
    expect(panel.querySelector('[aria-pressed="true"]')?.getAttribute('aria-label')).toBe(
      '수업 분석',
    );
    expect(screen.queryByTestId('studio-hex-radar-diagram')).toBeNull();
    expect(panel.textContent).not.toMatch(/점수|마스터|승인|강도|상위|%/);
    fireEvent.click(screen.getByRole('button', { name: '자동 구성 열기' }));
    click('apply-auto-sequence-btn');
    expect(read().activeSteps[0].blockCategory).toBe('warmup');
    expect(read().activeSteps.at(-1)?.blockCategory).toBe('cooldown');
    expect(getSequenceDurations(read().activeSteps).totalSec).toBe(1800);
  });
  it('좌우가 비어 있는 동작만 바꾸고 직접 적은 메모와 휴식, 잠금은 보존한다', () => {
    const manual = { ...main, stepId: 'other', sideMode: 'left' as const };
    const locked = { ...main, stepId: 'locked', locked: true };
    const withNote = { ...main, instructorNote: '천천히' };
    usePilatesStore.setState({ activeSteps: [warm, withNote, rest, manual, locked] });
    show();
    click('intel-auto-pair-unilateral');
    expect(read().activeSteps).toEqual([
      warm,
      { ...withNote, sideMode: 'left-then-right' },
      rest,
      manual,
      locked,
    ]);
    expect(screen.queryByTestId('intel-auto-pair-unilateral')).toBeNull();
  });
  it('목적 선택만으로 동작을 바꾸지 않고, 확인한 한 동작만 교체한다', () => {
    const previous = read().activeSteps;
    show();
    click('intel-swap-low-back-neutral');
    expect(read().activeSteps).toBe(previous);
    const row = screen
      .getByTestId('studio-strategy-analytics-panel')
      .querySelector('button.pf-study-change');
    expect(row?.textContent).toContain(ALL_INTERNALIZED_BY_ID.get(warm.exerciseId)!.nameKo);
    fireEvent.click(row!);
    expect(read().activeSteps[0].exerciseId).not.toBe(warm.exerciseId);
    expect(read().activeSteps[0].durationMin).toBe(warm.durationMin);
    expect(read().activeSteps[1]).toEqual(main);
    expect(read()).toMatchObject(setup);
  });
  it('수업 운영의 네 항목에서 일곱 도구를 모두 열 수 있다', () => {
    show('studio-ops');
    const root = screen.getByTestId('competitor-studio-ops-hub');
    expect(root.querySelectorAll(':scope > details')).toHaveLength(4);
    expect(root.querySelectorAll('details[open]')).toHaveLength(0);
    for (const title of [
      '네 기구 순환 운동',
      '50분 수업안',
      '자리 메모',
      '동작 연습',
      '집에서 복습',
      '회원 안내',
      '소도구 수업 안내',
    ]) {
      expect(root.textContent).toContain(title);
    }
  });
  it('등록된 준비 동작 없이 높은 부하가 오면 수업 점검에서 순서를 알려 준다', () => {
    usePilatesStore.setState({
      activeSteps: [rest, { ...main, exerciseId: 'expanded-mat-rocking' }, warm],
    });
    show('advisors');
    const checks = screen.getByTestId('five-advisor-verdict-box');
    expect(checks.textContent).toContain('2번째');
    expect(checks.textContent).toContain('준비 운동');
    expect(checks.textContent).not.toMatch(/투표|승인|마스터|인증|AI|합의/);
  });
});

describe('자동 구성과 수업안 가져오기', () => {
  it('비어 있지 않은 수업은 확인 전까지 제목·설명·순서가 바뀌지 않는다', () => {
    const previous = read().activeSteps;
    show('auto-sequence');
    change('시간(분)', '47');
    change('기구', 'reformer');
    click('apply-auto-sequence-btn');
    expect(read().activeSteps).toBe(previous);
    expect(read()).toMatchObject(setup);
    click('confirm-auto-sequence-btn');
    expect(read().activeSequenceId).not.toBe(setup.activeSequenceId);
    expect(read().activeApparatus).toBe('reformer');
    expect(read().activeTargetMinutes).toBe(47);
    expect(getSequenceDurations(read().activeSteps).totalSec).toBe(2820);
    expect(
      read().activeSteps.every((step) => read().exercises.some((ex) => ex.id === step.exerciseId)),
    ).toBe(true);
  });
  it('확인 전에 수업이 수정되면 새 내용을 덮어쓰지 않는다', () => {
    const previous = read().activeSteps;
    show('auto-sequence');
    click('apply-auto-sequence-btn');
    act(() => {
      usePilatesStore.setState({ activeTitle: '새로 쓴 제목' });
    });
    click('confirm-auto-sequence-btn');
    expect(read().activeSteps).toBe(previous);
    expect(read().activeTitle).toBe('새로 쓴 제목');
    expect(screen.getByRole('alert').textContent).toContain('바뀌었어요');
  });
  it('조건을 바꾸면 이전 확인을 무효화하고 저장 실패 시 기존 제목을 보존한다', () => {
    const apply = vi.fn(() => ({ success: false, message: '내용을 다시 확인해 주세요.' }));
    usePilatesStore.setState({ applyPresetDraft: apply });
    show('auto-sequence');
    click('apply-auto-sequence-btn');
    change('최대 난이도', '1.0');
    expect(screen.queryByTestId('confirm-auto-sequence-btn')).toBeNull();
    click('apply-auto-sequence-btn');
    click('confirm-auto-sequence-btn');
    expect(apply).toHaveBeenCalledOnce();
    expect(read()).toMatchObject({ ...setup, activeSteps: [warm, main] });
    expect(screen.getByRole('alert').textContent).toBe('내용을 다시 확인해 주세요.');
  });
  it('바렐 종류는 그 자리에서 확인하고 산전과 산후는 자동 구성하지 않는다', () => {
    show('auto-sequence');
    change('기구', 'barrel');
    expect(screen.queryByTestId('apply-auto-sequence-btn')).toBeNull();
    fireEvent.click(screen.getByText('래더 바렐 있음'));
    expect(read().ownedEquipment).toContain('ladder-barrel');
    expect(screen.getByTestId('apply-auto-sequence-btn')).toBeTruthy();
    for (const care of ['prenatal-friendly', 'postnatal-core']) {
      change('동작 조건', care);
      expect(screen.queryByTestId('apply-auto-sequence-btn')).toBeNull();
    }
    expect(read()).toMatchObject({ ...setup, activeSteps: [warm, main] });
  });
  it('최근 수업 제외 설정이 외부 수업안 가져오기에도 적용된다', () => {
    usePilatesStore.setState({
      draftCriteria: {
        apparatus: 'mat',
        level: '1.5',
        preferredProps: [],
        focusPreset: 'full-body',
        targetMinutes: 30,
        excludeDaysWindow: 5,
        defaultLayer: 'standard',
        targetGroupId: 'members',
      },
      historyLogs: [
        {
          ...INITIAL_HISTORY_LOGS[0],
          groupId: 'members',
          exerciseIds: [warm.exerciseId],
          taughtAt: new Date().toISOString(),
        },
      ],
    });
    show('auto-sequence');
    click('toggle-gemini-json-import-btn');
    change(
      '수업안 붙여넣기 (JSON)',
      JSON.stringify([{ exerciseId: warm.exerciseId, durationMin: 10 }]),
    );
    click('import-gemini-json-sequence-btn');
    expect(screen.getByRole('alert').textContent).toContain('1번째');
    expect(screen.queryByTestId('confirm-import-sequence-btn')).toBeNull();
  });
  it('외부 수업안의 동작과 시간을 미리 보여 주고 원본 합계와 메모를 보존한다', () => {
    show('auto-sequence');
    click('toggle-gemini-json-import-btn');
    const first = { exerciseId: warm.exerciseId, durationMin: 5 };
    const second = { exerciseId: main.exerciseId, durationMin: 5.25, note: '강사 메모' };
    const raw = JSON.stringify({ title: '외부 수업안', steps: [first, second] });
    change(
      '수업안 붙여넣기 (JSON)',
      JSON.stringify([first, { exerciseId: 'unknown', durationMin: 5 }]),
    );
    click('import-gemini-json-sequence-btn');
    expect(screen.getByRole('alert').textContent).toContain('2번째');
    expect(read()).toMatchObject(setup);
    change('수업안 붙여넣기 (JSON)', raw);
    click('import-gemini-json-sequence-btn');
    expect(screen.getByText(/외부 수업안 · 10분 15초/)).toBeTruthy();
    expect(read().activeSteps).toEqual([warm, main]);
    click('confirm-import-sequence-btn');
    expect(read().activeTargetMinutes).toBe(10.25);
    expect(read().activeTitle).toBe('외부 수업안');
    expect(read().activeSteps[1].instructorNote).toBe('강사 메모');
    expect(screen.getByTestId('intel-tab-telemetry').getAttribute('aria-pressed')).toBe('true');
    click('intel-tab-auto-sequence');
    expect((screen.getByLabelText('시간(분)') as HTMLInputElement).value).toBe('10');
    expect((screen.getByLabelText('추가(초)') as HTMLInputElement).value).toBe('15');
    expect(screen.getByText(/매트 10분 15초/)).toBeTruthy();
    change('추가(초)', '60');
    expect(screen.queryByTestId('apply-auto-sequence-btn')).toBeNull();
    change('추가(초)', '17');
    click('apply-auto-sequence-btn');
    click('confirm-auto-sequence-btn');
    expect(getSequenceDurations(read().activeSteps).totalSec).toBe(617);
    expect(read().activeTitle).toContain('10분 17초');
  });
});

describe('변형과 수업 자료', () => {
  it('본운동 중 바꿀 수 있는 설명만 바꾸고 수업 제목과 메모는 남긴다', () => {
    const locked = { ...main, stepId: 'locked', locked: true };
    const note = { ...main, stepId: 'memo', instructorNote: '회원과 정한 범위' };
    usePilatesStore.setState({ activeSteps: [warm, rest, main, locked, note] });
    show('remix');
    expect(screen.queryByTestId('apply-remix-angle-eccentric-sculpt')).toBeNull();
    expect(screen.queryByTestId('apply-remix-angle-boutique-interval')).toBeNull();
    click('apply-remix-angle-joint-gentle');
    expect(read()).toMatchObject({
      ...setup,
      activeSteps: [warm, rest, { ...main, selectedLayer: 'easy' }, locked, note],
    });
  });
  it('심화 설명은 준비 동작 뒤의 상급 본운동에만 지정한다', () => {
    const first = { ...main, stepId: 'first' };
    usePilatesStore.setState({ activeSteps: [first, warm, main], activeLevel: '2.0' });
    show('remix');
    click('apply-remix-angle-eccentric-sculpt');
    expect(read().activeSteps).toEqual([first, warm, { ...main, selectedLayer: 'hard' }]);
  });
  it('저장이 막히면 직접 복사할 내용을 주고 외부 서비스로 보내지 않는다', () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
      throw new Error('blocked');
    });
    show('auto-sequence');
    click('export-gemini-live-script-btn');
    const fallback = screen.getByLabelText('직접 복사할 내용') as HTMLTextAreaElement;
    expect(fallback.value).toContain('Gemini Live');
    expect(fallback.value).toContain('저녁 수업');
    expect(fetch).not.toHaveBeenCalled();
    expect(read()).toMatchObject(setup);
  });
});
