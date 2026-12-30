import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import ExerciseReferences from './ExerciseReferences';

function exercise(id: string) {
  const item = ALL_INTERNALIZED_BY_ID.get(id);
  if (!item) throw new Error('Missing exercise ' + id);
  return item;
}
function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}
afterEach(cleanup);

describe('동작별 시범과 논문', () => {
  it('열기 전에는 제목 한 줄만 보이고 별도 유튜브나 외부 미디어를 불러오지 않는다', () => {
    const { container } = render(
      <ExerciseReferences exercise={exercise('expanded-reformer-elephant')} />,
    );
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    click('동작 시범 1개 · 직접 연구 2편');
    expect(screen.getByRole('link', { name: /리포머 · 엘리펀트 시범 안내/ })).toHaveAttribute(
      'href',
      'https://www.pilatesanytime.com/exercise-view/6234/video/Pilates-Elephant-by-Sarah-Bertucelli',
    );
    expect(screen.getByText(/로그인이나 구독/)).toBeVisible();
    expect(screen.getByRole('link', { name: /자료실/ })).toHaveAttribute(
      'href',
      '?view=research&section=studies',
    );
    click(/직접 연구 숙련도에 따라/);
    expect(screen.getByText('연구 방법')).toBeVisible();
    expect(screen.getByText('관찰 결과')).toBeVisible();
    expect(screen.getByText('한계')).toBeVisible();
    expect(screen.getByRole('link', { name: /논문 정보/ })).toHaveAttribute(
      'href',
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC13912720/',
    );
    expect(container.querySelector('iframe,video,img,a[href*="youtube"]')).toBeNull();
    for (const link of screen.getAllByRole('link')) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    click('동작 시범 1개 · 직접 연구 2편');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('같은 동작과 관련 연구가 함께 있으면 직접 연구를 먼저 보여 주고 추가 논문은 접는다', () => {
    render(<ExerciseReferences exercise={exercise('expanded-mat-swimming')} />);
    click('동작 시범 1개 · 논문 3편');
    const first = screen.getAllByRole('article');
    expect(first).toHaveLength(2);
    expect(within(first[0]).getByText('직접 연구')).toBeVisible();
    expect(within(first[1]).getByText('관련 연구')).toBeVisible();
    click('논문 1편 더 보기');
    click(/관련 연구 헌드레드와 스위밍의 준비 동작/);
    expect(screen.getByText(/기구나 자세가 다를 수/)).toBeVisible();
    click('목록 접기');
    click('논문 1편 더 보기');
    expect(screen.queryByText('한계')).not.toBeInTheDocument();
    click(/직접 연구 스위밍과 두 가지/);
    expect(screen.getByText(/같은 기구/)).toBeVisible();
    click(/관련 연구 엎드려/);
    expect(screen.queryByText(/같은 기구/)).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /논문 정보/ })).toHaveLength(1);
  });

  it('원리 탭에서 직접 일치한 동작을 먼저 보여 주고 다른 동작을 선택해도 논문이 유지된다', () => {
    render(<ExerciseReferences exercise={exercise('expanded-mat-roll-up')} />);
    click(/동작 시범/);
    click(/직접 연구 매트 여섯 동작/);
    const menu = screen.getByRole('combobox', { name: '논문 속 측정 항목' });
    expect(menu).toHaveDisplayValue('롤업 · 외복사근');
    expect(screen.getByRole('table', { name: '롤업 · 외복사근' })).toBeVisible();
    expect(screen.getByText('54.4 ± 17.02')).toBeVisible();
    fireEvent.change(menu, { target: { value: '4' } });
    expect(screen.getByRole('table', { name: '티저 · 외복사근' })).toBeVisible();
    expect(screen.getByText('56.5 ± 13.91')).toBeVisible();
    expect(screen.getByRole('link', { name: /논문 정보/ })).toHaveAttribute(
      'href',
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC11625765/',
    );
  });

  it('같은 동작군에는 현재 동작으로 실험했다는 표시를 붙이지 않는다', () => {
    render(<ExerciseReferences exercise={exercise('expanded-mat-roll-up--var-toningball')} />);
    click(/관련 연구/);
    click(/관련 연구 매트 여섯 동작/);
    expect(screen.getByText(/기구나 자세가 다를 수/)).toBeVisible();
    expect(screen.getByRole('combobox', { name: '논문 속 측정 항목' })).toHaveDisplayValue(
      '체스트 리프트 · 외복사근',
    );
    expect(screen.queryByText(/같은 기구에서 살펴본/)).toBeNull();
  });

  it('변형에는 관련 연구만 남기고 동작을 바꿀 때 이전 펼침 상태를 비운다', () => {
    const { rerender } = render(
      <ExerciseReferences exercise={exercise('expanded-reformer-elephant')} />,
    );
    click(/동작 시범/);
    rerender(<ExerciseReferences exercise={exercise('expanded-reformer-elephant--var-hold')} />);
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    click('관련 연구 2편');
    expect(screen.queryByText('직접 연구')).toBeNull();
    expect(screen.queryByRole('link', { name: /시범 안내/ })).toBeNull();
    rerender(<ExerciseReferences exercise={exercise('crawled-mat-control-balance')} />);
    click('동작 시범 1개');
    expect(screen.getByRole('link', { name: /자료실/ })).toHaveAttribute(
      'href',
      '?view=research&section=videos',
    );
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('근거 없는 동작이나 같은 ID로 설정을 수정한 동작은 일반 자료실로만 연결한다', () => {
    const elephant = exercise('expanded-reformer-elephant');
    const { rerender } = render(<ExerciseReferences exercise={elephant} />);
    click(/동작 시범/);
    for (const item of [
      exercise('original-chair-alternating-pedal'),
      { ...elephant, springs: '직접 설정' },
      { ...elephant, id: 'unknown', nameKo: '내 수업 메모' },
    ]) {
      rerender(<ExerciseReferences exercise={item} />);
      expect(screen.getAllByRole('link')).toHaveLength(1);
      expect(screen.getByRole('link', { name: /자료실 열기/ })).toHaveAttribute(
        'href',
        '?view=research',
      );
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    }
  });
});
