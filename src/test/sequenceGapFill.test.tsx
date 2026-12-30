import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiveStageView } from '../components/LiveStageView';
import { SequenceStudioWorkbench } from '../components/SequenceStudioWorkbench';
import { SequenceWorkbench } from '../components/SequenceWorkbench';
import { usePilatesStore } from '../store/usePilatesStore';
import type { PilatesExercise } from '../types/pilates';
import { getSequenceDurations } from '../utils/sequenceEngine';
import {
  applySequenceGapFill,
  planSequenceGapFill,
  summarizeGapFillHarmony,
} from '../utils/sequenceGapFill';
import { syntheticPlanningExercise } from './planningFixtures';

const original = usePilatesStore.getState();
const base = syntheticPlanningExercise('mat', 'core');
function movement(
  id: string,
  seconds: number,
  changes: Partial<PilatesExercise> = {},
): PilatesExercise {
  return {
    ...base,
    id,
    nameKo: id,
    movementFamily: id,
    defaultDurationMin: seconds / 60,
    ...changes,
  };
}

function draft(remainingSec: number, candidates: PilatesExercise[]) {
  usePilatesStore.setState(
    {
      ...original,
      activeSequenceId: 'gap-test',
      activeApparatus: 'mat',
      activeLevel: '1.0',
      activeTargetMinutes: 10,
      exercises: [base, ...candidates],
      ownedEquipment: ['mat'],
      ownedProps: [],
      lastCriteria: null,
      draftCriteria: {
        apparatus: 'mat',
        level: '1.0',
        targetMinutes: 10,
        availableEquipment: ['mat'],
        preferredProps: ['none'],
        excludeDaysWindow: 0,
        defaultLayer: 'easy',
        focusPreset: 'full-body',
      },
      activeSteps: [
        {
          stepId: 'original',
          order: 1,
          exerciseId: base.id,
          blockCategory: 'core',
          durationMin: (600 - remainingSec) / 60,
          selectedLayer: 'easy',
          locked: true,
        },
      ],
      undoStack: [],
      redoStack: [],
    },
    true,
  );
  return usePilatesStore.getState();
}

afterEach(() => {
  cleanup();
  usePilatesStore.setState(original, true);
});

describe('부족한 시간 채우기', () => {
  const four = movement('네 분', 240);
  const five = movement('다섯 분', 300);
  const short = movement('짧은 호흡', 89);
  it.each([
    { name: '기본 작성', Workbench: SequenceStudioWorkbench },
    { name: '정밀 작성', Workbench: SequenceWorkbench },
  ])('$name 미리보기의 초 단위 조합을 그대로 추가하고 한 번에 되돌린다', ({ Workbench }) => {
    const before = draft(329, [four, five, short]);
    render(
      <Workbench
        onOpenYouTubePreview={vi.fn()}
        onOpenClipper={vi.fn()}
        onOpenLogModal={vi.fn()}
        onOpenInventory={vi.fn()}
        onStartClass={vi.fn()}
      />,
    );
    if (Workbench === SequenceStudioWorkbench)
      fireEvent.click(screen.getByRole('button', { name: '시간 조정과 연습' }));
    fireEvent.click(screen.getByTestId('smart-gap-fill-toggle'));
    const preview = screen.getByTestId('smart-gap-fill-drawer');
    expect(preview).toHaveTextContent('05:29 추가 · 목표 시간과 일치');
    expect(preview).toHaveTextContent(short.nameKo);
    expect(preview).not.toHaveTextContent(five.nameKo);
    fireEvent.click(screen.getByTestId('smart-gap-fill-apply'));
    const after = usePilatesStore.getState();
    expect(
      after.activeSteps.slice(1).map((s) => [s.exerciseId, s.durationMin, s.selectedLayer]),
    ).toEqual([
      [four.id, 4, 'easy'],
      [short.id, 89 / 60, 'easy'],
    ]);
    expect(getSequenceDurations(after.activeSteps).totalSec).toBe(600);
    expect(after.undoStack).toHaveLength(1);
    cleanup();
    after.undoSequence();
    expect(usePilatesStore.getState().activeSteps).toEqual(before.activeSteps);
  });

  it('30초보다 긴 후보, 수업의 기구·소도구·난이도와 다른 후보, 이미 사용한 동작을 제외한다', () => {
    const s = draft(30, [
      four,
      five,
      movement('이미 쓰인 변형', 30, { movementFamily: base.movementFamily }),
      movement('다른 기구', 30, { apparatus: 'chair', requiredEquipment: ['chair'] }),
      movement('기구 부족', 30, { requiredEquipment: ['mat', 'jumpboard'] }),
      movement('소도구 부족', 30, { props: ['mini-ball'] }),
      movement('상위 난이도', 30, { level: '2.0' }),
    ]);
    expect(planSequenceGapFill(s)).toEqual({ candidates: [], addedSec: 0, remainingSec: 30 });
    expect(
      planSequenceGapFill({
        ...s,
        activeApparatus: 'chair',
        exercises: [...s.exercises, movement('매트만 가능', 30)],
      }).candidates,
    ).toEqual([]);
  });

  it('같은 동작군으로 묶인 후보를 중복하지 않고 가장 가까운 조합과 남은 초를 제시한다', () => {
    const alias = movement('같은 동작군', 80, { movementFamily: four.movementFamily });
    const eligible = movement('다른 동작군', 72);
    const state = draft(324, [four, alias, eligible]);
    const plan = planSequenceGapFill(state);
    expect(plan).toEqual({ candidates: [four, eligible], addedSec: 312, remainingSec: 12 });
    usePilatesStore.setState({ activeTargetMinutes: 20 });
    applySequenceGapFill(state, plan);
    expect(usePilatesStore.getState().activeSteps).toEqual(state.activeSteps);
    expect(usePilatesStore.getState().undoStack).toHaveLength(0);
  });

  it('단일 동작으로 정확히 채울 수 있으면 같은 합계의 두 동작 대신 그 동작을 제시한다', () => {
    const exact = movement('정확한 한 동작', 329);
    const state = draft(329, [four, short, exact]);
    expect(planSequenceGapFill(state).candidates).toEqual([exact]);
    expect(planSequenceGapFill({ ...state, ownedEquipment: [] }).candidates).toEqual([]);
  });

  it('동일 시간 후보 중 미포함 척추면(회전·측굴)과 직전 스프링·박스 세팅을 유지하는 동작을 우선 추천한다', () => {
    const reformerBase = {
      ...syntheticPlanningExercise('reformer', 'core'),
      id: 'reformer-flex-base',
      nameKo: '리포머 헌드레드',
      movementFamily: 'reformer-flex-base',
      springs: '2R',
      box: 'none' as const,
      spinalPlanes: ['flexion' as const],
    };
    const candSwap1 = movement('굴곡 스프링 변경 A', 180, {
      apparatus: 'reformer',
      requiredEquipment: ['reformer'],
      springs: '1B',
      box: 'long-box',
      spinalPlanes: ['flexion'],
    });
    const candSwap2 = movement('굴곡 스프링 변경 B', 180, {
      apparatus: 'reformer',
      requiredEquipment: ['reformer'],
      springs: '1Y',
      box: 'short-box',
      spinalPlanes: ['flexion'],
    });
    const candSwap3 = movement('굴곡 스프링 변경 C', 180, {
      apparatus: 'reformer',
      requiredEquipment: ['reformer'],
      springs: '1R 1B',
      box: 'none',
      spinalPlanes: ['flexion'],
    });
    const candOptimal = movement('리포머 트위스트 & 머메이드', 180, {
      apparatus: 'reformer',
      requiredEquipment: ['reformer'],
      springs: '2R',
      box: 'none',
      isUnilateral: true,
      spinalPlanes: ['rotation', 'lateral'],
    });

    usePilatesStore.setState(
      {
        ...original,
        activeSequenceId: 'gap-harmony-test',
        activeApparatus: 'reformer',
        activeLevel: '1.5',
        activeTargetMinutes: 10,
        exercises: [reformerBase, candSwap1, candSwap2, candSwap3, candOptimal],
        ownedEquipment: ['reformer'],
        ownedProps: [],
        lastCriteria: null,
        draftCriteria: {
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 10,
          availableEquipment: ['reformer'],
          preferredProps: ['none'],
          excludeDaysWindow: 0,
          defaultLayer: 'standard',
          focusPreset: 'full-body',
        },
        activeSteps: [
          {
            stepId: 'reformer-step-1',
            order: 1,
            exerciseId: reformerBase.id,
            blockCategory: 'core',
            durationMin: 7,
            selectedLayer: 'standard',
            locked: true,
          },
        ],
        undoStack: [],
        redoStack: [],
      },
      true,
    );

    const state = usePilatesStore.getState();
    const plan = planSequenceGapFill(state);
    expect(plan).toEqual({
      candidates: [candOptimal],
      addedSec: 180,
      remainingSec: 0,
    });

    const harmony = summarizeGapFillHarmony(state, plan);
    expect(harmony.coveredMissingPlanesKo).toEqual(['측굴', '회전']);
    expect(harmony.preservesTrailingSpring).toBe(true);
    expect(harmony.unilateralCount).toBe(1);
    expect(harmony.harmonyBadgesKo).toEqual([
      '미포함 측굴·회전 방향 보강',
      '직전 스프링(2R) 유지',
      '양측 수행 1동작 포함',
    ]);

    render(
      <SequenceStudioWorkbench
        onOpenYouTubePreview={vi.fn()}
        onOpenClipper={vi.fn()}
        onOpenLogModal={vi.fn()}
        onOpenInventory={vi.fn()}
        onStartClass={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '시간 조정과 연습' }));
    fireEvent.click(screen.getByTestId('smart-gap-fill-toggle'));
    expect(screen.getByTestId('smart-gap-fill-harmony')).toHaveTextContent(
      '미포함 측굴·회전 방향 보강',
    );
    expect(screen.getByTestId('smart-gap-fill-harmony')).toHaveTextContent('직전 스프링(2R) 유지');
    cleanup();

    render(<LiveStageView onOpenLogModal={vi.fn()} />);
    expect(screen.getByTestId('live-stage-kinesiology-cue')).toHaveTextContent('심부 안정화');
    expect(screen.getByTestId('live-stage-kinesiology-cue')).toHaveTextContent('주의 보상');
    expect(screen.getByTestId('live-stage-kinesiology-cue')).toHaveTextContent('즉각 교정 큐');
  });
});
