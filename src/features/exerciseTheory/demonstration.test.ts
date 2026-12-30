import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID as catalog } from '../../data/completePilatesSpecialtyRepertoire';
import { WORLD_PILATES_BY_ID } from '../../data/worldPilatesRepertoire1000';
import { basicDemonstrationIds, demonstrationFor } from './demonstration';
import { lessonFor, movementLessons } from './theory';

describe('기본 동작으로 한정한 시범', () => {
  it('검토한 변형만 원래 기구·도구 설정으로 보여 주고 선택한 동작은 그대로 둔다', () => {
    const restricted = Object.keys(movementLessons).filter(id =>
      id.includes('--var-') && movementLessons[id].segment?.startsWith('기본 동작'));
    expect(new Set(restricted)).toEqual(basicDemonstrationIds);
    for (const id of restricted) {
      const original = catalog.get(id)!;
      const ex = structuredClone(original);
      const parent = WORLD_PILATES_BY_ID.get(original.parentArchetypeId!)!;
      const demonstration = demonstrationFor(ex);
      expect(demonstration, id).toBe(parent);
      expect(demonstrationFor(demonstration), id).toBe(parent);
      expect(ex, id).toEqual(original);
      expect(lessonFor(ex), id).toBeDefined();
    }
  });
  it('같은 ID라도 손 위치나 기구 설정을 직접 고치면 기존 시범과 섞지 않는다', () => {
    const ex = catalog.get('world-reformer-footwork-single-leg--var-toningball')!;
    const edited = { ...ex, cues: ['직접 확인한 손 위치'] };
    const spring = { ...ex, springs: '변경' };
    expect(demonstrationFor(edited)).toBe(edited);
    expect(demonstrationFor(spring)).toBe(spring);
    expect(lessonFor(edited)).toBeUndefined();
    expect(lessonFor(spring)).toBeUndefined();
    expect(demonstrationFor({ ...ex, defaultDurationMin: 1 }).id).toBe('world-reformer-footwork-single-leg');
  });
});
