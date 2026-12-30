import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALL_INTERNALIZED_BY_ID,
  ALL_INTERNALIZED_PILATES_EXERCISES,
  inferMovementCareTags,
} from '../data/completePilatesSpecialtyRepertoire';
import { DEFAULT_OWNED_EQUIPMENT } from '../data/equipmentCatalog';
import { getSequenceDurations } from './sequenceEngine';
import * as auto from './exerciseAuthoring';
import {
  SKILL_MASTERY_STORAGE_KEY,
  STUDIO_PRACTICE_STORAGE_KEY,
  STUDIO_SPOT_STORAGE_KEY,
  buildBetweenClassHomeworkCard,
  buildMultiApparatusCircuitMatrix,
  buildSubstituteInstructorSpotBriefMarkdown,
  convertCircuitToSequenceSteps,
  createDefaultStudioSpots,
  loadSkillMasteryMap,
  readPracticeCounts,
  readStudioSpotBook,
  recordSkillMasteryAttempt,
  recordStudioPractice,
  resolvePrimarySequenceExercise,
  saveStudioSpotProfiles,
  studioMovementAllowed,
} from './competitorStudioOpsAndMastery';

const pool = ALL_INTERNALIZED_PILATES_EXERCISES;
const inventory = { ownedEquipment: ['reformer', 'chair', 'cadillac', 'ladder-barrel', 'mat'] };
const exercise = ALL_INTERNALIZED_BY_ID.get('original-reformer-parallel-footwork')!;

beforeEach(() => {
  for (const key of [
    SKILL_MASTERY_STORAGE_KEY,
    STUDIO_PRACTICE_STORAGE_KEY,
    STUDIO_SPOT_STORAGE_KEY,
  ])
    localStorage.removeItem(key);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('기구 순환 운동과 매트 복습', () => {
  it('네 기구에 각각 10분을 배정하고, 난이도 상한을 높여도 기본 동작과 실제 합계를 유지한다', () => {
    for (const level of ['1.0', '1.5', '2.0'] as const) {
      const plan = buildMultiApparatusCircuitMatrix(level, 'none', [...pool].reverse(), inventory);
      expect(plan.stations.map((st) => st.exercise.apparatus)).toEqual([
        'reformer',
        'chair',
        'cadillac',
        'barrel',
      ]);
      expect(plan.totalMinutes).toBe(40);
      expect(plan.roundMinutes).toBe(10);
      for (const station of plan.stations) {
        expect(station.exercise.level).toBe('1.0');
        expect(station.exercise.spinalPlanes).toEqual(['neutral']);
        expect(station.durationMin).toBe(10);
        expect(station.apparatus).toBe(station.exercise.apparatus);
      }
      const steps = convertCircuitToSequenceSteps(plan);
      expect(getSequenceDurations(steps).totalSec).toBe(2400);
      expect(steps.every((step) => step.classSection === 'main')).toBe(true);
      expect(new Set(steps.map((step) => step.exerciseId)).size).toBe(4);
      expect(steps.at(-1)?.sideMode).toBe('left-then-right');
      expect(convertCircuitToSequenceSteps({ ...plan, totalMinutes: 50 })).toEqual([]);
      expect(convertCircuitToSequenceSteps({ ...plan, stations: plan.stations.slice(1) })).toEqual(
        [],
      );
      expect(
        convertCircuitToSequenceSteps({ ...plan, stations: [...plan.stations].reverse() }),
      ).toEqual([]);
    }
  });
  it('보유 기구 목록과 세부 기구 종류가 맞아야만 수업을 구성한다', () => {
    const missingBarrel = buildMultiApparatusCircuitMatrix('1.0', 'none', pool, {
      ownedEquipment: DEFAULT_OWNED_EQUIPMENT,
    });
    expect(missingBarrel.missingApparatus).toEqual(['barrel']);
    expect(missingBarrel.totalMinutes).toBe(0);
    expect(convertCircuitToSequenceSteps(missingBarrel)).toEqual([]);
    for (const options of [
      { ownedEquipment: ['tower', 'chair', 'ladder-barrel', 'reformer'] },
      { ...inventory, ownedApparatus: ['chair', 'barrel', 'reformer'] as const },
      { ...inventory, localConstraints: { avoidBodyPositions: ['supine' as const] } },
      { ...inventory, localConstraints: { avoidSpinalPlanes: ['neutral' as const] } },
      { ...inventory, localConstraints: { precautionKeywords: ['페달'] } },
      {
        ...inventory,
        excludedExerciseIds: new Set([
          'original-chair-seated-pedal-press',
          'original-chair-seated-knee-lift',
        ]),
      },
    ])
      expect(buildMultiApparatusCircuitMatrix('2.0', 'none', pool, options).stations).toHaveLength(
        0,
      );
    expect(buildMultiApparatusCircuitMatrix('1.0', 'none', [], inventory).stations).toHaveLength(0);
  });
  it('수정된 동작과 자동 구성에서 제외된 동작을 원본으로 대체하지 않는다', () => {
    const edited = pool.map((ex) =>
      ex.apparatus === 'chair' ? { ...ex, bodyPosition: 'prone' as const } : ex,
    );
    expect(
      buildMultiApparatusCircuitMatrix('1.0', 'none', edited, inventory).missingApparatus,
    ).toEqual(['chair']);
    const allowed = auto.isAutomaticMovement;
    vi.spyOn(auto, 'isAutomaticMovement').mockImplementation(
      (ex) => ex.apparatus !== 'cadillac' && ex.apparatus !== 'mat' && allowed(ex),
    );
    expect(
      buildMultiApparatusCircuitMatrix('1.0', 'none', pool, inventory).missingApparatus,
    ).toEqual(['cadillac']);
    expect(
      buildBetweenClassHomeworkCard('수업', 'core', 'none', pool, inventory).exercises,
    ).toHaveLength(0);
  });
  it('산전과 산후를 따로 확인하고, 조건에 맞는 운동이 없을 때 일반 동작을 돌려주지 않는다', () => {
    for (const care of ['prenatal-friendly', 'postnatal-core', 'cardio-jumpboard'] as const) {
      expect(buildMultiApparatusCircuitMatrix('1.0', care, pool, inventory).stations).toHaveLength(
        0,
      );
      expect(buildBetweenClassHomeworkCard('수업', 'glutes', care, pool, inventory)).toMatchObject({
        totalMinutes: 0,
        exercises: [],
        shareTextKo: '',
      });
    }
    const specialty = ALL_INTERNALIZED_BY_ID.get(
      'specialty-reformer-prenatal-tall-kneeling-reformer-chest-expansion',
    )!;
    expect(studioMovementAllowed(specialty, inventory, '2.0')).toBe(false);
    expect(
      buildBetweenClassHomeworkCard('수업', 'hip', 'none', pool, { ownedEquipment: ['chair'] }),
    ).toMatchObject({ totalMinutes: 0, shareTextKo: '' });
    expect(buildBetweenClassHomeworkCard('수업', 'core', 'none', [], inventory).shareTextKo).toBe(
      '',
    );
    expect(resolvePrimarySequenceExercise([], pool)).toBeUndefined();
  });
  it('복습 10분에는 서로 다른 매트 동작 세 개와 양쪽 합계가 들어간다', () => {
    for (const care of ['wrist-friendly', 'neck-friendly', 'low-back-neutral'] as const) {
      const plan = buildMultiApparatusCircuitMatrix('1.5', care, pool, inventory);
      expect(plan.stations).toHaveLength(4);
      expect(plan.stations.every((st) => inferMovementCareTags(st.exercise).includes(care))).toBe(
        true,
      );
      for (const zone of ['core', 'glutes', 'hip', 'spine', 'shoulder', 'lateral'] as const) {
        const home = buildBetweenClassHomeworkCard('화요일', zone, care, pool, inventory);
        expect(home.totalMinutes).toBe(10);
        expect(home.shareTextKo).toContain('준비 3분');
        expect(home.shareTextKo).toContain('연습 4분');
        expect(home.shareTextKo).toContain('마무리 3분');
        expect(new Set(home.exercises.map((item) => item.id)).size).toBe(3);
        for (const item of home.exercises) {
          expect(item.apparatus).toBe('mat');
          expect(item.props.every((prop) => prop === 'none')).toBe(true);
          expect(inferMovementCareTags(item)).toContain(care);
          if (item.isUnilateral) expect(home.shareTextKo).toContain(item.nameKo + ' (양쪽 합계)');
        }
      }
    }
  });
});

describe('기기에 남기는 자리와 연습 기록', () => {
  it('빈 자리로 시작하고 인계 메모에는 실제 입력한 내용만 담는다', () => {
    const spots = createDefaultStudioSpots();
    expect(
      spots.every(
        (spot) => !spot.memberAliasKo && !spot.propPadNoteKo && spot.careFocus === 'none',
      ),
    ).toBe(true);
    const changed = spots.map((spot) =>
      spot.spotNumber === 2 ? { ...spot, memberAliasKo: '창가', propPadNoteKo: '패드 준비' } : spot,
    );
    saveStudioSpotProfiles(changed, null);
    expect(readStudioSpotBook()?.list).toEqual(changed);
    const text = buildSubstituteInstructorSpotBriefMarkdown('기초 수업', 'chair', changed);
    expect(text).toContain('창가 · 패드 준비');
    expect(text).not.toContain('1번');
    expect(() => saveStudioSpotProfiles(spots, null)).toThrow();
    expect(readStudioSpotBook()?.list).toEqual(changed);
  });
  it('손상된 자리·연습·기존 점수 기록을 새 데이터로 덮어쓰지 않는다', () => {
    const bad = '{';
    for (const key of [
      STUDIO_SPOT_STORAGE_KEY,
      STUDIO_PRACTICE_STORAGE_KEY,
      SKILL_MASTERY_STORAGE_KEY,
    ])
      localStorage.setItem(key, bad);
    expect(readStudioSpotBook()).toBeNull();
    expect(recordStudioPractice(exercise.id)).toBeNull();
    expect(recordSkillMasteryAttempt(exercise, 89).stored).toBe(false);
    for (const key of [
      STUDIO_SPOT_STORAGE_KEY,
      STUDIO_PRACTICE_STORAGE_KEY,
      SKILL_MASTERY_STORAGE_KEY,
    ])
      expect(localStorage.getItem(key)).toBe(bad);
  });
  it('직접 기록한 연습과 카메라 점수는 서로 갱신하지 않는다', () => {
    const measured = recordSkillMasteryAttempt(exercise, 87);
    const original = localStorage.getItem(SKILL_MASTERY_STORAGE_KEY);
    expect(measured.entry.passCount).toBe(1);
    expect(recordStudioPractice(exercise.id)?.[exercise.id]).toBe(1);
    expect(recordStudioPractice(exercise.id)?.[exercise.id]).toBe(2);
    expect(localStorage.getItem(SKILL_MASTERY_STORAGE_KEY)).toBe(original);
    expect(loadSkillMasteryMap()[exercise.id]).toEqual(measured.entry);
    expect(recordSkillMasteryAttempt(exercise, 88).newlyMastered).toBe(true);
    expect(readPracticeCounts()?.[exercise.id]).toBe(2);
  });
});
