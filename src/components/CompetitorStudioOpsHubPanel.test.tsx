import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveFullUnifiedExercisePool } from '../data/completePilatesSpecialtyRepertoire';
import { DEFAULT_OWNED_EQUIPMENT } from '../data/equipmentCatalog';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import { usePilatesStore } from '../store/usePilatesStore';
import {
  SKILL_MASTERY_STORAGE_KEY,
  STUDIO_PRACTICE_STORAGE_KEY,
  STUDIO_SPOT_STORAGE_KEY,
  readStudioSpotBook,
} from '../utils/competitorStudioOpsAndMastery';
import { getSequenceDurations } from '../utils/sequenceEngine';
import { CompetitorStudioOpsHubPanel } from './CompetitorStudioOpsHubPanel';

const pool = resolveFullUnifiedExercisePool(INITIAL_EXERCISES);
const initial = usePilatesStore.getState();
const equipment = [...DEFAULT_OWNED_EQUIPMENT, 'ladder-barrel'];
const notify = vi.fn();
const oldStep = {
  stepId: 'original-step',
  order: 1,
  exerciseId: 'original-mat-rib-breath',
  blockCategory: 'warmup',
  durationMin: 6,
  selectedLayer: 'standard',
} as const;
const original = {
  activeSteps: [oldStep],
  activeTitle: '아침 매트 수업',
  activeSubtitle: '호흡',
  activeApparatus: 'mat' as const,
  activeLevel: '1.5' as const,
  activeTargetMinutes: 30,
  activeSequenceId: 'previous-plan',
};
function show(unifiedExercises = pool) {
  return render(
    <CompetitorStudioOpsHubPanel
      classTitle={original.activeTitle}
      apparatus="mat"
      level={original.activeLevel}
      dominantZone="core"
      unifiedExercises={unifiedExercises}
      onNotify={notify}
    />,
  );
}
const click = (id: string) => fireEvent.click(screen.getByTestId(id));
function change(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
beforeEach(() => {
  for (const key of [
    SKILL_MASTERY_STORAGE_KEY,
    STUDIO_PRACTICE_STORAGE_KEY,
    STUDIO_SPOT_STORAGE_KEY,
  ])
    localStorage.removeItem(key);
  notify.mockReset();
  usePilatesStore.setState({
    ...initial,
    ...original,
    exercises: INITIAL_EXERCISES,
    ownedEquipment: equipment,
    ownedApparatus: ['mat', 'chair', 'cadillac', 'reformer', 'barrel'],
    ownedProps: [],
  });
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('수업 운영', () => {
  it('첫 화면은 일곱 가지 작업으로 나누고 빈 기록에 회원이나 횟수를 채우지 않는다', () => {
    show();
    const hub = screen.getByTestId('competitor-studio-ops-hub');
    expect(hub.querySelectorAll(':scope > details > summary')).toHaveLength(7);
    expect(hub.querySelectorAll('details[open]')).toHaveLength(0);
    expect(hub.textContent).not.toMatch(/마스터 완료|인증|전송|잔여 4회|92점|Lv |2번 리포머/);
    expect(
      screen
        .getByTestId('pre-expiry-renewal-kakao-section')
        .querySelectorAll('input:not([value=""])'),
    ).toHaveLength(0);
    expect(
      screen.getByTestId('trial-5min-observation-section').querySelectorAll(':checked'),
    ).toHaveLength(0);
  });
  it('종류 미지정 바렐에서 보유 기구를 직접 추가하고 교체를 확인할 때만 40분 수업을 연다', () => {
    usePilatesStore.setState({ ownedEquipment: [...DEFAULT_OWNED_EQUIPMENT] });
    show();
    fireEvent.click(screen.getByText('네 기구 순환 운동'));
    expect(screen.queryByTestId('apply-circuit-matrix-btn')).toBeNull();
    click('add-circuit-ladder-barrel-btn');
    expect(usePilatesStore.getState().ownedEquipment).toEqual(equipment);
    expect(screen.getByTestId('multi-apparatus-circuit-section').textContent).not.toContain('50분');
    click('apply-circuit-matrix-btn');
    expect(usePilatesStore.getState()).toMatchObject(original);
    fireEvent.click(screen.getByText('취소'));
    expect(usePilatesStore.getState()).toMatchObject(original);
    click('apply-circuit-matrix-btn');
    click('confirm-circuit-replace-btn');
    const state = usePilatesStore.getState();
    expect(state.activeSteps).toHaveLength(4);
    expect(screen.queryByTestId('apply-circuit-matrix-btn')).toBeNull();
    expect(screen.getByText('40분 구성을 수업에 반영했어요.')).toBeTruthy();
    expect(getSequenceDurations(state.activeSteps).totalSec).toBe(2400);
    expect(state.activeTargetMinutes).toBe(40);
    expect(state.activeApparatus).toBe('mixed');
    expect(state.activeLevel).toBe('1.0');
    expect(state.activeTitle).toContain('40분');
    expect(state.activeSubtitle).toContain('준비와 마무리 별도');
    expect(state.draftCriteria?.availableEquipment).toEqual([
      'reformer',
      'chair',
      'cadillac',
      'ladder-barrel',
    ]);
  });
  it('교체 확인 중 달라진 수업을 덮어쓰지 않는다', () => {
    show();
    click('apply-circuit-matrix-btn');
    act(() => usePilatesStore.setState({ activeTitle: '나중에 수정한 제목' }));
    click('confirm-circuit-replace-btn');
    expect(usePilatesStore.getState()).toMatchObject({
      ...original,
      activeTitle: '나중에 수정한 제목',
    });
    expect(notify).toHaveBeenCalledWith(expect.stringContaining('바뀌었어요'));
  });
  it('저장소가 적용을 거절해도 수업 시간과 기구가 그대로 남는다', () => {
    const applyPresetDraft = vi.fn(() => ({ success: false, message: '다시 확인하세요.' }));
    usePilatesStore.setState({ applyPresetDraft });
    show();
    for (const [apply, confirm] of [
      ['apply-circuit-matrix-btn', 'confirm-circuit-replace-btn'],
      ['apply-curated-50min-preset-btn', 'confirm-preset-replace-btn'],
    ]) {
      click(apply);
      click(confirm);
      expect(usePilatesStore.getState()).toMatchObject(original);
      expect(notify).toHaveBeenCalledWith('다시 확인하세요.');
    }
    expect(applyPresetDraft).toHaveBeenCalledTimes(2);
  });
  it('50분 수업은 따로 확인하고, 빠진 동작을 다른 목록에서 가져오지 않는다', () => {
    const view = show(pool.filter((ex) => ex.id !== 'world-reformer-seated-hug-a-tree'));
    expect(screen.queryByTestId('apply-curated-50min-preset-btn')).toBeNull();
    expect(usePilatesStore.getState()).toMatchObject(original);
    view.unmount();
    show();
    click('apply-curated-50min-preset-btn');
    expect(usePilatesStore.getState()).toMatchObject(original);
    click('confirm-preset-replace-btn');
    const state = usePilatesStore.getState();
    expect(state.activeSteps).toHaveLength(6);
    expect(state.activeTargetMinutes).toBe(50);
    expect(getSequenceDurations(state.activeSteps).totalSec).toBe(3000);
    expect(state.activeApparatus).toBe('reformer');
  });
  it('복습과 기구 순환의 선택을 분리하고 산전·산후는 일반 수업을 대신 안내하지 않는다', () => {
    show();
    change('매트 복습 조건', 'prenatal-friendly');
    expect(screen.queryByTestId('export-home-routine-btn')).toBeNull();
    expect(screen.getByTestId('apply-circuit-matrix-btn')).toBeTruthy();
    change('순환 운동 조건', 'postnatal-core');
    expect(screen.queryByTestId('apply-circuit-matrix-btn')).toBeNull();
    change('매트 복습 조건', 'none');
    expect(screen.getByTestId('export-home-routine-btn')).toBeTruthy();
    expect(screen.queryByTestId('apply-circuit-matrix-btn')).toBeNull();
    expect(usePilatesStore.getState()).toMatchObject(original);
  });
  it('동작별 연습만 기기에 저장하고 측정 점수나 자동 안내를 만들지 않는다', () => {
    const view = show();
    click('record-skill-pass-btn');
    click('record-skill-pass-btn');
    expect(localStorage.getItem(SKILL_MASTERY_STORAGE_KEY)).toBeNull();
    expect(screen.getByTestId('aplomb-skill-mastery-section').textContent).toContain('연습 2회');
    expect(screen.getByTestId('pre-expiry-renewal-kakao-section').textContent).not.toContain(
      '연습 2회',
    );
    view.unmount();
    show();
    expect(screen.getByTestId('aplomb-skill-mastery-section').textContent).toContain('연습 2회');
    act(() => usePilatesStore.setState({ activeSteps: [{ ...oldStep, exerciseId: 'missing' }] }));
    expect(screen.queryByTestId('record-skill-pass-btn')).toBeNull();
  });
  it('첫 수업 메모를 고른 자리에만 더하고, 다른 화면이 고친 메모는 덮어쓰지 않는다', () => {
    show();
    click('add-studio-spot-btn');
    expect(readStudioSpotBook()?.list).toHaveLength(9);
    change('다음 수업에 참고할 내용', '패드 준비');
    fireEvent.click(screen.getByText('피하고 싶은 자세'));
    click('apply-trial-observation-btn');
    expect(readStudioSpotBook()?.list[8].propPadNoteKo).toBe('패드 준비 · 피하고 싶은 자세 확인');
    expect(readStudioSpotBook()?.list[0].propPadNoteKo).toBe('');
    change('다음 수업에 참고할 내용', '연습 메모');
    const other = JSON.stringify(
      readStudioSpotBook()?.list.map((item) => ({ ...item, memberAliasKo: '다른 화면' })),
    );
    localStorage.setItem(STUDIO_SPOT_STORAGE_KEY, other);
    click('apply-trial-observation-btn');
    expect(localStorage.getItem(STUDIO_SPOT_STORAGE_KEY)).toBe(other);
    expect(screen.getByText(/다른 화면에서 자리 메모/)).toBeTruthy();
  });
  it('복사 실패 시 직접 복사할 수 있는 원문을 보여 주고 10분 복습을 전송하지 않는다', async () => {
    vi.mocked(navigator.clipboard.writeText).mockRejectedValue(new Error('denied'));
    show();
    click('export-home-routine-btn');
    await waitFor(() => expect(screen.getByLabelText('직접 복사할 내용')).toBeTruthy());
    const value = (screen.getByLabelText('직접 복사할 내용') as HTMLTextAreaElement).value;
    expect(value).toContain('매트 복습 10분');
    expect(value).toContain('연습 4분');
    expect(notify).not.toHaveBeenCalled();
  });
});
