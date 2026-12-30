import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ALL_INTERNALIZED_BY_ID as catalog } from '../../data/completePilatesSpecialtyRepertoire';
import ConceptPreview from './ConceptPreview';
import { comparisons } from './illustrations/comparisons';

describe('목록의 원리 그림', () => {
  it('시작과 끝을 꾸며 내지 않고 두 관찰 지점을 비교한다', () => {
    const exercise = catalog.get(comparisons.squat.id)!;
    const [start, moved] = [false, true].map((alternate) =>
      renderToStaticMarkup(<ConceptPreview exercise={exercise} alternate={alternate} />),
    );
    expect(start).toContain('data-principle="squat"');
    expect(moved).toContain('data-principle="squat"');
    expect(moved).not.toBe(start);
    expect(moved).toContain('aria-hidden="true"');
  });

  it('강사가 동작을 바꾸거나 따로 만든 경우 원본의 기구 그림을 붙이지 않는다', () => {
    const base = catalog.get(comparisons.squat.id)!;
    for (const exercise of [
      { ...base, nameKo: '내 수업의 균형 연습' },
      { ...base, cues: ['의자 등받이를 잡고 서세요.'] },
      { ...base, id: 'copied-' + base.id, isCustom: true },
    ]) {
      expect(renderToStaticMarkup(<ConceptPreview exercise={exercise} alternate />)).toBe('');
    }
  });
});
