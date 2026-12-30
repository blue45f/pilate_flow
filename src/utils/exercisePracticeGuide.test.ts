import { describe, expect, it } from 'vitest';
import { GLOBAL_CRAWLED_REPERTOIRE_EXERCISES } from '../data/globalCrawledRepertoirePack';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import { practiceNotesByExerciseId, singleSideSteps } from '../data/exercisePracticeNotes';
import { WORLD_PILATES_BY_ID, WORLD_PILATES_EXERCISES } from '../data/worldPilatesRepertoire1000';
import { getExercisePracticeGuide } from './exercisePracticeGuide';
import { observationIds } from '../features/exerciseTheory/observation';
import { CATALOG_SEEDS } from '../data/completePilatesSpecialtyRepertoire';
import { reviewedStudioLanguage } from '../data/reviewedStudioLanguage';

describe('따라 하기 안내', () => {
  it('전체 카탈로그와 이전 형식의 기본 동작에서 시작, 움직임, 확인할 점을 보여 준다', () => {
    const allBaseIds = WORLD_PILATES_EXERCISES.filter((exercise) => exercise.tier === 'atomic').map(
      (exercise) => exercise.id,
    );
    expect(new Set(practiceNotesByExerciseId.keys())).toEqual(new Set(allBaseIds));
    const missing = [
      ...INITIAL_EXERCISES,
      ...GLOBAL_CRAWLED_REPERTOIRE_EXERCISES,
      ...WORLD_PILATES_EXERCISES,
    ].filter((exercise) => {
      const world = WORLD_PILATES_BY_ID.get(exercise.id)!;
      const note = practiceNotesByExerciseId.get(world.parentArchetypeId)!;
      const guide = getExercisePracticeGuide(exercise);
      const singleSide =
        world.variationKind === 'single-leg' || world.variationKind === 'unilateral-arm';
      const expected = singleSide
        ? singleSideSteps.get(world.parentArchetypeId)
        : [note.setup, note.movement];
      return (
        !expected ||
        !expected.every((step) => guide.steps.includes(step)) ||
        guide.benefit !== note.benefit ||
        guide.steps.at(-1) !== note.check ||
        !guide.focus ||
        !guide.breath
      );
    });
    expect(missing.map((exercise) => exercise.id)).toEqual([]);
  });

  it('검토한 호흡 순서를 기초 동작·수업·영상에 그대로 보여 주며 강사 관찰과 구분한다', () => {
    const reviewed = WORLD_PILATES_EXERCISES.filter((r) =>
      /^(original|expanded|ex|crawled)-/.test(r.id),
    );
    expect(reviewed).toHaveLength(737);
    const other = WORLD_PILATES_EXERCISES.filter((r) => r.id.startsWith('world-'));
    expect(other).toHaveLength(1015);
    for (const row of other) {
      const breath = getExercisePracticeGuide(row).breath;
      expect(breath, row.id).toBe(row.breathPattern);
      expect(breath, row.id).toMatch(/(?:요|세요)\.$/);
      expect(breath, row.id).not.toMatch(/[A-Za-z0-9%]|첫 움직임|정점|제어 복귀/);
    }
    for (const row of [...reviewed, ...INITIAL_EXERCISES, ...GLOBAL_CRAWLED_REPERTOIRE_EXERCISES]) {
      expect(getExercisePracticeGuide(row).breath, row.id).toBe(row.breathPattern);
    }
    for (const row of WORLD_PILATES_EXERCISES.filter((r) => observationIds.has(r.id))) {
      expect(getExercisePracticeGuide(row).breath, row.id).toMatch(/강사/);
    }
    const stretch = WORLD_PILATES_BY_ID.get('crawled-mat-double-leg-stretch')!;
    expect(getExercisePracticeGuide(stretch).breath).toContain('팔다리를 함께 뻗으며 들이쉬고');
    const core = WORLD_PILATES_BY_ID.get('ex-core-01')!;
    expect(getExercisePracticeGuide(core).breath).toContain('가슴을 들 때 내쉬어요');
  });

  it('몸을 뒤집는 강사 시범과 골반을 둔 준비 단계, 한 팔과 링을 구별한다', () => {
    const breath = (id: string) => getExercisePracticeGuide(WORLD_PILATES_BY_ID.get(id)!).breath;
    const spine = 'world-reformer-reformer-long-spine-massage';
    const hug = 'world-reformer-seated-hug-a-tree';
    expect(breath(spine)).toContain('강사');
    expect(breath(spine + '--var-prep')).toContain('발 고리를 조금 밀며');
    expect(breath(spine + '--var-prep')).not.toMatch(/골반을 들|머리 위|시범/);
    expect(breath(hug + '--var-one-arm')).toContain('오른팔');
    expect(breath(hug + '--var-circle')).toContain('양손으로 링');
    const raw = CATALOG_SEEDS.get(hug)!;
    const custom = '제가 적은 호흡이에요.';
    expect(reviewedStudioLanguage({ ...raw, breathPattern: custom }).breathPattern).toBe(custom);
    expect(reviewedStudioLanguage({ ...raw, bodyPosition: 'prone' as const }).breathPattern).toBe(
      raw.breathPattern,
    );
    expect(reviewedStudioLanguage({ ...raw, nameKo: '오전 수업' }).breathPattern).toBe(
      raw.breathPattern,
    );
  });
  it('직접 등록한 동작이나 강사가 변경한 호흡에는 카탈로그의 박자와 시범 안내를 붙이지 않는다', () => {
    const supplied = '돌아올 때 한 번 쉬어요.';
    const guide = WORLD_PILATES_BY_ID.get('crawled-reformer-russian-splits')!;
    expect(getExercisePracticeGuide({ ...guide, breathPattern: supplied }).breath).toBe(supplied);
    const custom = { ...guide, id: 'custom-hundred', isCustom: true, breathPattern: supplied };
    expect(getExercisePracticeGuide(custom).breath).toBe(supplied);
    expect(getExercisePracticeGuide({ ...custom, breathPattern: '' }).breath).not.toMatch(
      /다섯 박자|강사/,
    );
  });

  it('같은 동작 ID라도 직접 고친 기구나 설명을 카탈로그 문구로 덮지 않는다', () => {
    const base = INITIAL_EXERCISES[0]!;
    const editedNotes = {
      ...base,
      cues: ['강사가 직접 정한 순서'],
      breathPattern: '두 박자씩 쉬어요.',
    };
    const editedSetup = { ...base, springs: '개인 설정' };
    expect(getExercisePracticeGuide(editedNotes)).toMatchObject({
      steps: editedNotes.cues,
      breath: editedNotes.breathPattern,
    });
    expect(getExercisePracticeGuide(editedSetup).steps).toEqual(base.cues);
    const barrel = INITIAL_EXERCISES.find((exercise) => exercise.apparatus === 'barrel')!;
    expect(
      getExercisePracticeGuide({ ...barrel, requiredEquipment: ['spine-corrector'] }).steps,
    ).toEqual(barrel.cues);
  });
});
