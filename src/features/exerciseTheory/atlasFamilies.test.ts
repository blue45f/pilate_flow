import { describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import { groupAtlasResults, optionName } from './atlasFamilies';

const all = Array.from(ALL_INTERNALIZED_BY_ID.values());

describe('동작 이름과 변형 고르기', () => {
  it('모든 항목을 정확히 한 번씩 제시하고, 같은 묶음의 선택지 이름은 겹치지 않는다', () => {
    const { rows, choices } = groupAtlasResults(all, '');
    expect(rows).toHaveLength(849);
    const shown = rows.flatMap(row => choices.get(row.id) ?? [row]);
    expect(shown).toHaveLength(all.length);
    expect(new Set(shown.map(e => e.id))).toEqual(new Set(all.map(e => e.id)));
    for (const options of choices.values()) {
      expect(new Set(options.map(optionName)).size).toBe(options.length);
    }
    expect(all.filter(e => e.favoriteTag !== 'none')).toEqual([]);
  });

  it('이름이 일치하는 변형을 먼저 보여 주고 걸러진 원형을 되살리지 않는다', () => {
    const base = ALL_INTERNALIZED_BY_ID.get('original-mat-rib-breath')!;
    const band = ALL_INTERNALIZED_BY_ID.get('original-mat-rib-breath--var-band')!;
    const roller = ALL_INTERNALIZED_BY_ID.get('original-mat-rib-breath--var-roller')!;
    const matches = groupAtlasResults([base, roller, band], band.nameKo);
    expect(matches.rows).toEqual([band]);
    expect(matches.choices.get(band.id)).toEqual([base, roller, band]);
    expect(groupAtlasResults([roller], '').rows).toEqual([roller]);
    const edited = { ...base, nameKo: '내 동작' };
    expect(groupAtlasResults([edited, band], '').rows).toEqual([edited, band]);
    const editedVariant = { ...band, cues: ['수업에서 직접 정한 순서'] };
    expect(groupAtlasResults([base, editedVariant], '').rows).toEqual([base, editedVariant]);
    const custom = { ...band, id: base.id + '--my-notes', isCustom: true };
    expect(groupAtlasResults([base, custom], '').rows).toEqual([base, custom]);
  });
});
