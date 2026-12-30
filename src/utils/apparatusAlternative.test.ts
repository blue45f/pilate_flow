import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID as catalog } from '../data/completePilatesSpecialtyRepertoire';
import { findBusyApparatusSwap as alternative } from './apparatusAlternative';

const reformer = catalog.get('original-reformer-supine-breath')!;
const mat = catalog.get('original-mat-rib-breath')!;
const seat = catalog.get('original-chair-seated-breath')!;

describe('기구를 쓸 수 없을 때', () => {
  it('기본 제안은 소도구 없는 매트로 한정하고 기구를 직접 고르면 그 조건을 따른다', () => {
    expect(alternative(reformer, [seat, mat])).toBe(mat);
    expect(alternative(mat, [reformer])).toBeNull();
    expect(alternative(mat, [reformer, seat], 'reformer')).toBe(reformer);
    expect(alternative(reformer, [seat, mat], 'chair')).toBe(seat);
    expect(alternative(reformer, [reformer, mat], 'reformer')).toBeNull();
    expect(alternative(reformer, [seat])).toBeNull();
  });

  it('동작의 목적과 자세가 맞지 않으면 첫 번째 후보를 억지로 표시하지 않는다', () => {
    expect(alternative(reformer, [catalog.get('original-mat-ankle-reach')!])).toBeNull();
    expect(alternative(reformer, [{ ...mat, targetMuscles: ['전완'] }])).toBeNull();
    expect(
      alternative(reformer, [{ ...mat, bodyPosition: 'prone', spinalPlanes: ['rotation'] }]),
    ).toBeNull();
  });

  it('추가 장비, 확인되지 않은 기구, 고난도, 거꾸로 서기, 관찰 전용 수업을 추천하지 않는다', () => {
    for (const candidate of [
      { ...mat, props: ['mini-ball' as const] },
      { ...mat, requiredEquipment: [] },
      { ...mat, requiredEquipment: ['mat', 'reformer'] },
      { ...mat, level: '1.5' as const },
      { ...mat, nameEn: 'Inversion' },
      { ...mat, id: 'world-cadillac-cadillac-guillotine--var-single-leg' },
      { ...mat, id: 'world-cadillac-cadillac-guillotine--var-prep' },
      { ...mat, id: 'ex-global-breathing-class' },
    ])
      expect(alternative(reformer, [candidate])).toBeNull();
  });

  it('후보 순서가 달라도 가장 가까운 자세를 선택한다', () => {
    const lower = { ...mat, id: 'other-mat-breath', bodyPosition: 'standing' as const };
    expect(alternative(reformer, [lower, mat])).toBe(mat);
    expect(alternative(reformer, [mat, lower])).toBe(mat);
  });
});
