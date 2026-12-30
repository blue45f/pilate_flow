import { describe, it, expect } from 'vitest';
import {
  ALL_INTERNALIZED_BY_ID,
  ALL_INTERNALIZED_PILATES_EXERCISES as pool,
} from '../data/completePilatesSpecialtyRepertoire';
import type { SequenceStep } from '../types/pilates';
import { studioMovementAllowed } from './competitorStudioOpsAndMastery';
import { getSequenceDurations, getMovementKey } from './sequenceEngine';
import { isPreparationMovement } from './sequenceFlowAnalytics';
import {
  buildAutoSequenceBlueprint as build,
  buildGeminiLiveVoiceScript,
  buildGeminiNotebookLessonPackMarkdown,
  buildNanoBananaFlowStoryboardPacket,
  parseExternalAiSequenceJson as parse,
  type AutoSequenceBlueprintRequest,
} from './googleAiProSequenceArchitect';

const request: AutoSequenceBlueprintRequest = {
  apparatus: 'reformer',
  ownedEquipment: ['reformer'],
  level: '1.5',
  targetMinutes: 47,
  focusGoal: 'balanced-flow',
};
const breath = ALL_INTERNALIZED_BY_ID.get('original-reformer-supine-breath')!;
const press = ALL_INTERNALIZED_BY_ID.get('original-reformer-side-lying-press')!;
const warm = { exerciseId: breath.id, durationMin: 5 };
const movement = { exerciseId: press.id, durationMin: 5 };

describe('실제 수업 조건을 지키는 자동 구성', () => {
  it.each([
    'balanced-flow',
    'classical-order',
    'core-sculpt',
    'athletic-burn',
    'gentle-joint-care',
  ] as const)('준비부터 마무리까지 47분을 맞춘다 · %s', (focusGoal) => {
    const result = build({ ...request, focusGoal });
    expect(result.problemKo).toBeUndefined();
    expect(result.stages).toHaveLength(5);
    expect(result.stages.every((stage) => stage.minutes > 0)).toBe(true);
    expect(result.stages.reduce((sum, stage) => sum + stage.minutes, 0)).toBe(47);
    expect(getSequenceDurations(result.steps).totalSec).toBe(47 * 60);
    const records = result.steps.map((step) => ALL_INTERNALIZED_BY_ID.get(step.exerciseId)!);
    expect(new Set(records.map(getMovementKey)).size).toBe(records.length);
    expect(isPreparationMovement(result.steps[0], records[0])).toBe(true);
    expect(records.at(-1)?.blockCategory).toBe('cooldown');
    expect(
      records.every(
        (ex) => ex.apparatus === 'reformer' && studioMovementAllowed(ex, request, request.level),
      ),
    ).toBe(true);
    expect(result.coveredPlanes).toEqual(['flexion', 'extension', 'lateral', 'rotation']);
    if (focusGoal === 'gentle-joint-care') {
      expect(records.every((ex) => ex.level === '1.0')).toBe(true);
      expect(result.steps.every((step) => step.selectedLayer === 'easy')).toBe(true);
    }
    result.steps.forEach((step, index) => {
      if (records[index].isUnilateral) expect(step.sideMode).toBe('left-then-right');
    });
  });
  it.each([601, 613, 1799, 3000, 7199, 7200])(
    '초 단위 목표 합계를 그대로 유지한다 · %i초',
    (seconds) => {
      const result = build({ ...request, targetMinutes: seconds / 60 });
      expect(getSequenceDurations(result.steps).totalSec).toBe(seconds);
      expect(result.stages.reduce((sum, stage) => sum + Math.round(stage.minutes * 60), 0)).toBe(
        seconds,
      );
      expect(result.titleKo).not.toContain('.');
    },
  );
  it('제외한 동작과 몸 위치가 되살아나지 않는다', () => {
    const first = build(request).steps[0];
    const changed = build({
      ...request,
      excludedExerciseIds: new Set([first.exerciseId]),
      localConstraints: { avoidBodyPositions: ['standing'] },
    });
    expect(changed.steps.length).toBeGreaterThan(0);
    expect(
      changed.steps.every(
        (step) =>
          step.exerciseId !== first.exerciseId &&
          ALL_INTERNALIZED_BY_ID.get(step.exerciseId)?.bodyPosition !== 'standing',
      ),
    ).toBe(true);
  });
  it('기구가 없거나 후보가 모자라면 전체 목록에서 임의로 채우지 않는다', () => {
    for (const plan of [
      build(request, []),
      build(request, [breath, press]),
      build({ ...request, ownedEquipment: ['mat'] }),
      build({ ...request, level: '1.0', targetMinutes: 9 }),
      build({ ...request, apparatus: 'barrel', ownedEquipment: ['barrel'] }),
      build({ ...request, careFilter: 'prenatal-friendly' }),
      build({ ...request, careFilter: 'postnatal-core' }),
    ]) {
      expect(plan.steps).toEqual([]);
      expect(plan.problemKo).toBeTruthy();
    }
  });
});

describe('외부 수업안 확인', () => {
  it('정확한 이름 또는 번호로 찾고, 메모와 초 단위 시간, 순서를 그대로 남긴다', () => {
    const json = JSON.stringify({
      title: '오후 수업',
      steps: [
        { nameKo: breath.nameKo, durationMin: 4.25 },
        { nameEn: press.nameEn.toUpperCase(), durationMin: 6.25, note: '첫 세트 후 확인' },
      ],
    });
    const result = parse('```json\n' + json + '\n```', [breath, press], request);
    expect(result.success).toBe(true);
    expect(result.titleKo).toBe('오후 수업');
    expect(result.steps?.map((step) => step.exerciseId)).toEqual([breath.id, press.id]);
    expect(result.steps?.[1]).toMatchObject({
      durationMin: 6.25,
      instructorNote: '첫 세트 후 확인',
      sideMode: 'left-then-right',
    });
    expect(getSequenceDurations(result.steps!).totalSec).toBe(630);
  });
  it('번호 오기, 동명이인, 일치하지 않는 이름, 일부만 맞는 이름을 거른다', () => {
    const same = { ...press, nameKo: breath.nameKo };
    const ambiguous = parse(JSON.stringify([{ nameKo: breath.nameKo, durationMin: 10 }]), [
      breath,
      same,
    ]);
    expect(ambiguous.messageKo).toContain('여러 개');
    const inputs = [
      { ...movement, exerciseId: 'unknown', nameKo: press.nameKo },
      { ...movement, nameKo: breath.nameKo },
      { nameEn: press.nameEn.slice(0, 5), durationMin: 5 },
      { name: '', durationMin: 5 },
      { exerciseId: 'made-up', durationMin: 5 },
    ];
    for (const item of inputs) {
      const result = parse(JSON.stringify([warm, item]), pool, request);
      expect(result.success).toBe(false);
      expect(result.steps).toBeUndefined();
      expect(result.messageKo).toContain('2번째');
    }
    expect(
      parse(
        JSON.stringify([warm, { exerciseId: 'made-up', durationMin: 5 }]),
        [breath, { ...press, id: 'made-up' }],
        request,
      ).success,
    ).toBe(false);
  });
  it('단계, 수업 조건, 미보유 기구, 관찰용 동작과 별도 장비를 재확인한다', () => {
    const raw = JSON.stringify([warm, movement]);
    expect(parse(raw, pool, request).success).toBe(true);
    for (const opts of [
      { ...request, excludedExerciseIds: new Set([press.id]) },
      { ...request, ownedEquipment: ['chair'] },
      { ...request, localConstraints: { avoidBodyPositions: [press.bodyPosition] } },
      { ...request, careFilter: 'prenatal-friendly' as const },
    ])
      expect(parse(raw, pool, opts).success).toBe(false);
    const own = ['mat', 'reformer', 'chair', 'cadillac', 'ladder-barrel'];
    for (const exerciseId of [
      'expanded-reformer-long-stretch',
      'crawled-cadillac-hanging-pullups',
      'specialty-cadillac-bodhi-suspension-standing-assisted-hinge-squat',
    ]) {
      expect(ALL_INTERNALIZED_BY_ID.has(exerciseId)).toBe(true);
      const result = parse(JSON.stringify([warm, { exerciseId, durationMin: 5 }]), pool, {
        ownedEquipment: own,
        level: '1.5',
      });
      expect(result.success).toBe(false);
    }
  });
  it('준비 동작이 오기 전에 높은 강도의 신전이나 역전이 들어가지 않는다', () => {
    const high = { exerciseId: 'expanded-mat-rocking', durationMin: 5 };
    const prep = { exerciseId: 'original-mat-rib-breath', durationMin: 5 };
    const options = { ownedEquipment: ['mat'], level: '2.0' as const };
    expect(parse(JSON.stringify([high, prep]), pool, options).messageKo).toContain('준비 운동');
    expect(parse(JSON.stringify([prep, high]), pool, options).success).toBe(true);
  });
  it('미지원 설정과 잘못된 시간을 몰래 지우거나 바꾸지 않는다', () => {
    for (const invalid of [
      { ...movement, unknown: true },
      { ...movement, note: '왼쪽', instructorNote: '오른쪽' },
      { ...movement, durationMin: '5' },
      { ...movement, durationMin: 0 },
      { ...movement, durationMin: 4 },
      { ...movement, durationMin: 5.0001 },
      { ...movement, durationMin: 120 },
    ])
      expect(parse(JSON.stringify([warm, invalid]), pool, request).success).toBe(false);
    expect(parse('[]').success).toBe(false);
    expect(parse('아직 작성 중').success).toBe(false);
  });
});

describe('파일로 내보내는 수업 자료', () => {
  it('쉬는 시간을 그대로 반영하고 관찰용 구간은 장면 설명에서 뺀다', () => {
    const [first, last] = parse(JSON.stringify([warm, movement]), pool, request).steps!;
    const rest: SequenceStep = {
      ...first,
      stepId: 'rest',
      kind: 'rest',
      exerciseId: '',
      durationMin: 0.25,
    };
    const watch: SequenceStep = {
      ...first,
      stepId: 'watch',
      exerciseId: 'crawled-cadillac-hanging-pullups',
      durationMin: 1,
    };
    const steps = [first, rest, last, watch];
    const story = buildNanoBananaFlowStoryboardPacket('아침', steps, pool);
    const notes = buildGeminiNotebookLessonPackMarkdown('아침', '', 20, steps, pool);
    const voice = buildGeminiLiveVoiceScript('아침', steps, pool);
    expect(story).toContain('Nano Banana');
    expect(story.match(/## 장면/g)).toHaveLength(2);
    expect(story).toContain('5분 15초');
    expect(notes).toContain('목표 20분 · 수업 구성 11분 15초');
    expect(notes).toContain('직접 안내');
    expect(voice).toContain('잠시 쉬면서');
    expect(voice).toContain('왼쪽을 마치고 오른쪽');
    expect(voice + notes + story).not.toMatch(/전송 완료|인증|Nano Banana 3|강도 점수/);
  });
});
