import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import { isAutomaticMovement } from '../../utils/exerciseAuthoring';
import { teachingView } from './presentation';
import { studioSetup } from './equipment';

describe('동작마다 필요한 기구', () => {
  it('푸시스루 바 타워와 수직 기요틴을 구분하고 보조가 필요한 준비 동작을 자동 구성에서 뺀다', () => {
    const family = [...ALL_INTERNALIZED_BY_ID.values()].filter((ex) =>
      ex.id.split('--', 1)[0] === 'world-cadillac-cadillac-guillotine',
    );
    expect(family).toHaveLength(4);
    for (const ex of family) {
      expect(studioSetup(ex.id)).toBeUndefined();
      expect(isAutomaticMovement(ex), ex.id).toBe(false);
    }
    expect(studioSetup('specialty-cadillac-guillotine-tower-supine-vertical-leg-press')?.kind).toBe('tower');
  });

  it('같은 그룹에 속해도 매트와 밴드만 쓰는 응용 동작에 폼롤러를 요구하지 않는다', () => {
    const mat = 'specialty-mat-motr-';
    for (const ex of ALL_INTERNALIZED_BY_ID.values()) {
      if (!ex.id.startsWith(mat)) continue;
      const setup = studioSetup(ex.id)!;
      expect(setup.kind, ex.id).toBe('motr');
      expect(setup.note, ex.id).toContain('밴드');
      expect(setup.name.includes('폼롤러'), ex.id).toBe(ex.id.startsWith(mat + 'roller-supine-'));
    }
  });

  it('기구 확인이 필요한 동작은 별도로 고르고, 변경한 수업 메모에는 원본의 설치 지침을 덧붙이지 않는다', () => {
    const kinds = new Set();
    for (const ex of ALL_INTERNALIZED_BY_ID.values()) {
      const setup = studioSetup(ex.id);
      if (!setup) continue;
      kinds.add(setup.kind);
      expect(teachingView(ex).setup, ex.id).toEqual(setup);
      expect(setup.name, ex.id).toMatch(/[가-힣]/);
      expect(setup.note, ex.id).toMatch(/[가-힣]/);
      expect(isAutomaticMovement(ex), ex.id).toBe(false);
      expect(teachingView({ ...ex, cues: ['내가 정한 시작 자세'] }).setup, ex.id).toBeUndefined();
    }
    expect(kinds).toEqual(
      new Set([
        'arc',
        'arm',
        'bag',
        'bodhi',
        'chair',
        'corealign',
        'foot',
        'hang',
        'high',
        'jump',
        'konnector',
        'monkey',
        'motr',
        'neck',
        'pole',
        'short',
        'spine',
        'split',
        'strap',
        'tower',
        'wall',
      ]),
    );
    expect(studioSetup('crawled-cadillac-hanging-pullups-copy')).toBeUndefined();
    expect(studioSetup('my-cadillac-bodhi-suspension-example')).toBeUndefined();
  });
});
