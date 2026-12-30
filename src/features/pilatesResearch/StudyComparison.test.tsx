import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { comparisonFor, comparisons } from './comparisons';
import { sourceTables } from './readings';
import { reviewedScopes } from './scope';
import { studies, type StudyId } from './studies';
import StudyComparison from './StudyComparison';

function paper(id: StudyId) {
  const match = studies.find((entry) => entry.id === id);
  if (!match) throw new Error('Missing paper ' + id);
  return match;
}

afterEach(cleanup);

describe('논문에서 확인한 비교 조건과 수치', () => {
  it('61편의 실제 인원과 관찰 항목을 표시하며 근거가 빠진 조건을 채워 넣지 않는다', () => {
    expect(Object.keys(comparisons).sort()).toEqual(studies.map((s) => s.id).sort());
    expect(studies).toHaveLength(61);
    const diagrams = [];
    for (const study of studies) {
      const item = comparisonFor(study)?.comparison;
      if (!item) throw new Error(study.id);
      expect(item.conditions.length).toBeGreaterThanOrEqual(2);
      expect(new Set(item.conditions).size).toBe(item.conditions.length);
      expect(new Set(item.sample.match(/\d+명/g)), study.id).toEqual(
        new Set(study.methods.match(/\d+명/g)),
      );
      expect(
        [item.axis, item.measure, ...item.conditions].every(
          (label) => label.trim() === label && label.length > 0,
        ),
      ).toBe(true);
      expect([item.axis, item.measure, ...item.conditions].join(' ')).not.toMatch(
        /추천|정상|비정상|치료|확률|점수|적정 강도|정답|효과 보장/,
      );
      if (item.diagram) diagrams.push(item.diagram);
    }
    expect(new Set(diagrams).size).toBe(10);
    expect(comparisons['arm-work'].conditions).toEqual(['0°', '90°', '135°', '160°']);
    expect(comparisons['clam-hip'].conditions).toEqual(['0°', '30°', '60°', '90°']);
    expect(comparisons['clam-knee'].conditions).toEqual(['60°', '90°', '110°']);
    expect(comparisons['teaser-mat-thickness'].conditions).toEqual(['0.6 cm', '1.5 cm', '3.5 cm']);
    expect(comparisons['footwork-contact'].conditions).toEqual(['발 앞쪽', '가운데', '뒤꿈치']);
    expect(comparisons['leg-circle-springs'].conditions).toEqual([
      '매트',
      '캐딜락\n높은 고리',
      '캐딜락\n중간 고리',
    ]);
    expect(comparisons['chair-pull-up'].conditions).toEqual(['높은 고리', '낮은 고리']);
  });

  it('평균과 표준편차, 단위와 원문 표를 함께 확인한 13편만 도표를 쓴다', () => {
    expect(Object.keys(sourceTables)).toHaveLength(13);
    const direct = new Map(
      studies.map(({ id }) => [
        id,
        new Set(
          reviewedScopes.filter((s) => s.studies.includes(id)).flatMap((s) => s.direct ?? []),
        ),
      ]),
    );
    for (const study of studies) {
      const tables = sourceTables[study.id];
      if (!tables) continue;
      expect(tables.pmc).toMatch(/^PMC\d+$/);
      if (study.url.startsWith('https://pmc.')) expect(study.url).toContain('/' + tables.pmc + '/');
      expect(new Set(tables.series.map((s) => s.unit)).size).toBe(1);
      expect(new Set(tables.series.map((s) => s.metric)).size).toBe(tables.series.length);
      for (const series of tables.series) {
        expect(series.table).toBeGreaterThan(0);
        expect(series.anchor).toMatch(/^[a-zA-Z][\w-]*\d$/);
        expect(series.values).toHaveLength(comparisons[study.id].conditions.length);
        for (const [mean, sd] of series.values) {
          expect(Number.isFinite(mean) && Number.isFinite(sd)).toBe(true);
          expect(sd).toBeGreaterThan(0);
          expect(mean - sd).toBeGreaterThanOrEqual(0);
        }
        for (const id of series.exerciseIds ?? []) expect(direct.get(study.id)?.has(id)).toBe(true);
      }
    }
  });

  it('스프링 저항별 실제 열과 복직근 신호를 맞춰 표시하고 동작을 바꿀 때 표 번호도 바꾼다', () => {
    render(<StudyComparison study={paper('hip-roll-load')} />);
    const table = within(screen.getByRole('table', { name: '엘리펀트 · 복직근 신호' }));
    expect(table.getAllByRole('rowheader').map((el) => el.textContent)).toEqual([
      '캐리지 고정',
      '중간 저항',
      '낮은 저항',
    ]);
    expect(table.getByText('(% MVIC)')).toBeVisible();
    expect(table.getAllByRole('cell').map((el) => el.textContent)).toEqual([
      '7.5 ± 4.8',
      '14.4 ± 7.7',
      '24.6 ± 13.3',
    ]);
    expect(screen.getByRole('link', { name: /원문 표 4/ })).toHaveAttribute(
      'href',
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC11641042/#healthcare-12-02447-t004',
    );
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
    expect(screen.getByText('6.9 ± 2.8')).toBeVisible();
    expect(screen.getByRole('link', { name: /원문 표 2/ })).toHaveAttribute(
      'href',
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC11641042/#healthcare-12-02447-t002',
    );
    expect(screen.queryByText('24.6 ± 13.3')).toBeNull();
  });

  it('측정과 추정, 순간 두께와 변화율, 운동 중 신호와 각도를 구분한다', () => {
    expect(sourceTables['footbar']).toBeUndefined();
    expect(comparisons['footbar'].conditions[1]).toContain('추정');
    expect(sourceTables['dead-bug']?.series[0]).toMatchObject({ unit: 'mm', table: 2 });
    expect(sourceTables['toe-tap-ultrasound']?.series[1]).toMatchObject({
      unit: '%',
      values: [
        [82.9, 26.1],
        [99.6, 24.2],
      ],
    });
    expect(sourceTables['knee-stretch']?.series[0]).toMatchObject({
      unit: 'μV',
      values: [
        [33.35, 26.14],
        [9.84, 2.46],
      ],
    });
    expect(sourceTables['side-splits']?.series[0]).toMatchObject({
      unit: '°',
      values: [
        [15.42, 5.22],
        [12.39, 3.32],
      ],
    });
    expect(sourceTables['teaser-mat-thickness']?.series[0]).toMatchObject({
      unit: 'cm',
      values: [
        [3.1999, 0.8362],
        [3.2957, 0.6705],
        [2.7855, 0.7194],
      ],
    });
  });

  it('다른 DOI나 주소에 같은 ID가 붙어도 기존 도표나 이미지를 보여 주지 않는다', () => {
    const example = paper('arm-work');
    for (const changes of [
      { id: 'unknown' },
      { doi: '10.1000/other' },
      { url: 'https://doi.org/10.1000/other' },
    ]) {
      expect(comparisonFor({ ...example, ...changes })).toBeUndefined();
    }
    const { container } = render(<StudyComparison study={{ ...example, id: 'unknown' }} />);
    expect(container.querySelector('table,figure,.study-sketch')).toBeNull();
  });
});
