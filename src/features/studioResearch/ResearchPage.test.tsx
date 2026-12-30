import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import ResearchPage from './ResearchPage';
import { currentSection, nextParams, paginate } from './navigation';

function visit(search = 'section=apps') {
  window.history.replaceState(null, '', '/?view=research&' + search);
  return render(<ResearchPage />);
}

function restore(search: string) {
  act(() => {
    window.history.replaceState(null, '', search);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}

function params() {
  return new URLSearchParams(window.location.search);
}
function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}
function choose(name: string, value: string) {
  fireEvent.change(screen.getByRole('combobox', { name }), { target: { value } });
}
function checkSource(anchor: HTMLElement, url: string) {
  expect(anchor).toHaveAttribute('href', url);
  expect(anchor).toHaveAttribute('target', '_blank');
  expect(anchor).toHaveAttribute('rel', 'noopener noreferrer');
}

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

describe('자료실 주소와 검색', () => {
  it('분야를 바꾸면 목록 위치와 펼친 자료만 닫고 비교 대상은 남긴다', () => {
    const before = new URLSearchParams(
      'section=apps&category=lesson&open=forme&page=2&compare=forme,kinovea&q=동작&custom=1',
    );
    const after = nextParams(before, { category: 'movement' });
    expect(Object.fromEntries(after)).toEqual({
      section: 'apps',
      category: 'movement',
      compare: 'forme,kinovea',
      q: '동작',
      custom: '1',
      view: 'research',
    });
    expect(before.get('page')).toBe('2');
    const next = nextParams(after, { section: 'studies' });
    expect(Object.fromEntries(next)).toEqual({
      view: 'research',
      section: 'studies',
      compare: 'forme,kinovea',
      custom: '1',
    });
    expect(currentSection(new URLSearchParams('section=other'))).toBe('apps');
  });

  it('범위를 벗어난 페이지에서 빈 화면을 만들지 않는다', () => {
    const pages = (input: string) => paginate([1, 2, 3], new URLSearchParams('page=' + input), 2);
    expect(pages('3')).toEqual({ page: 2, pages: 2, items: [3] });
    for (const value of ['', '-1', '0', '1.5', 'NaN', 'Infinity'])
      expect(pages(value).items).toEqual([1, 2]);
    expect(paginate([], new URLSearchParams('page=100'))).toEqual({ page: 1, pages: 1, items: [] });
  });

  it('검색·페이지 이동·상세 보기 뒤 브라우저 기록을 그대로 복구한다', () => {
    visit();
    expect(screen.getByRole('link', { name: '수업 만들기' })).toHaveAttribute('href', './');
    expect(screen.getByRole('link', { name: '앱 비교' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: '3D 도구' })).toHaveAttribute(
      'href',
      '?view=research&section=tools',
    );
    expect(screen.getByRole('heading', { name: '73개' })).toBeVisible();
    click('다음');
    expect(params().get('page')).toBe('2');
    const second = window.location.search;
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '미디어 파이프' } });
    expect(params().has('page')).toBe(false);
    expect(screen.getAllByRole('article')).toHaveLength(1);
    click(/모션캡처 MediaPipe/);
    expect(params().get('open')).toBe('mediapipe');
    expect(screen.getByText('전신 33개 지점')).toBeVisible();
    expect(screen.getByText('강사가 볼 점')).toBeVisible();
    const opened = window.location.search;
    restore(second);
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(screen.getByRole('combobox', { name: '이동할 페이지' })).toHaveValue('2');
    restore(opened);
    expect(screen.getByRole('searchbox')).toHaveValue('미디어 파이프');
    expect(screen.getByRole('button', { expanded: true })).toHaveTextContent('MediaPipe');
    click('검색어 지우기');
    expect(screen.getByRole('searchbox')).toHaveFocus();
    expect(params().has('q')).toBe(false);
    expect(params().has('open')).toBe(false);
  });
});

describe('분야를 넘나드는 앱 비교', () => {
  it('두세 앱의 공식 기능과 강사 참고 사항을 나누고 공식 링크는 새 창으로 연다', () => {
    visit();
    click('워니노트 비교 선택');
    expect(screen.getByRole('button', { name: '비교하기' })).toBeDisabled();
    choose('앱 분야', 'movement');
    click('Kinovea 비교 선택');
    choose('앱 분야', 'capture');
    click('MediaPipe Pose Landmarker 비교 선택');
    expect(screen.getByRole('button', { name: 'MoveNet 비교 선택' })).toBeDisabled();
    click('비교하기');
    const table = within(screen.getByRole('table', { name: '선택한 앱 비교' }));
    expect(table.getAllByRole('columnheader')).toHaveLength(4);
    expect(table.getByRole('rowheader', { name: '공식 기능' })).toBeVisible();
    expect(table.getByRole('rowheader', { name: '강사가 볼 점' })).toBeVisible();
    expect(table.getAllByRole('link')).toHaveLength(3);
    expect(table.getByText('재생 시점 맞추기')).toBeVisible();
    expect(table.getByText('전신 33개 지점')).toBeVisible();
    checkSource(
      table.getByRole('link', { name: /워니노트 공식 자료/ }),
      'https://wonynote.com/pilates-sequence-app.html',
    );
    expect(params().get('mode')).toBe('compare');
    click('목록으로');
    expect(screen.getByRole('combobox', { name: '앱 분야' })).toHaveValue('capture');
    click('Kinovea 비교 목록에서 빼기');
    click('비교하기');
    expect(screen.getByRole('heading', { name: '앱 2개 비교' })).toBeVisible();
    click('선택 모두 해제');
    expect(params().has('compare')).toBe(false);
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('직접 연 주소의 중복·누락·잘못된 ID를 제외하고 최대 세 개만 복원한다', () => {
    const app = visit(
      'section=apps&mode=compare&compare=unknown,forme,forme,kinovea,openpose,mediapipe',
    );
    expect(screen.getByRole('heading', { name: '앱 3개 비교' })).toBeVisible();
    expect(
      screen
        .getAllByRole('columnheader')
        .slice(1)
        .map((node) => node.textContent),
    ).toEqual(['수업 기획Forme', '동작 분석Kinovea', '모션캡처OpenPose']);
    app.unmount();
    visit('section=apps&mode=compare&compare=missing,kinovea,kinovea');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '비교하기' })).toBeDisabled();
  });
});

describe('탭별로 여는 연구와 영상', () => {
  it('논문 식별자·기구·상세 주소로 연구 방법과 관찰, 한계, 원문을 확인한다', async () => {
    visit('section=studies&q=43247711&topic=리포머&open=spring-experience');
    await screen.findByRole('heading', { name: '동작 연구' }, { timeout: 8000 });
    expect(screen.getByRole('heading', { name: '1편' })).toBeVisible();
    expect(screen.getByText('연구 방법')).toBeVisible();
    expect(screen.getByText('관찰 결과')).toBeVisible();
    expect(screen.getByText('한계')).toBeVisible();
    expect(screen.getByText('초보 여성 18명 · 숙련 여성 18명')).toBeVisible();
    expect(screen.getByRole('table', { name: /엘리펀트에서 내복사근 신호/ })).toBeVisible();
    checkSource(
      screen.getByRole('link', { name: /측정값 원문 표 4/ }),
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC13912720/#tab4',
    );
    expect(screen.getByText(/초보 여성 18명과 숙련 여성/)).not.toBeVisible();
    fireEvent.click(screen.getByText('연구 방법'));
    expect(screen.getByText(/초보 여성 18명과 숙련 여성/)).toBeVisible();
    checkSource(
      screen.getByRole('link', { name: /논문 정보 열기/ }),
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC13912720/',
    );
    choose('연구 주제', '체어');
    expect(screen.getByRole('heading', { name: '0편' })).toBeVisible();
    click('검색과 필터 지우기');
    expect(screen.getByRole('heading', { name: '61편' })).toBeVisible();
    expect(screen.queryByText('관찰 결과')).not.toBeInTheDocument();
  });

  it('근육과 측정한 쪽을 검색하면 해당 논문에서 그 항목을 먼저 보여 준다', async () => {
    visit('section=studies&q=왼쪽+반힘줄근&open=leg-beat');
    const table = await screen.findByRole(
      'table',
      { name: '왼쪽 반힘줄근 신호' },
      { timeout: 8000 },
    );
    expect(within(table).getByText('52.9 ± 9.3')).toBeVisible();
    choose('논문 속 측정 항목', '0');
    expect(screen.getByRole('table', { name: '오른쪽 다열근 신호' })).toBeVisible();
    expect(screen.getByText('51.8 ± 12.8')).toBeVisible();
  });

  it('풋워크 연구의 발 위치와 표본, 해석의 한계를 DOI로 다시 연다', async () => {
    visit('section=studies&q=10.33233/fb.v20i4.3066&topic=리포머&open=footwork-v');
    await screen.findByRole('heading', { name: '동작 연구' }, { timeout: 8000 });
    expect(screen.getByRole('heading', { name: '1편' })).toBeVisible();
    expect(screen.getByText('평행에 밴드 추가')).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
    fireEvent.click(screen.getByText('연구 방법'));
    expect(screen.getByText(/여성 20명이 리포머에서 발 앞쪽/)).toBeVisible();
    expect(screen.getByText(/밴드를 둘렀을 때 중둔근 신호/)).toBeVisible();
    expect(screen.getByText(/무릎 안쪽의 특정 근육/)).toBeVisible();
    checkSource(
      screen.getByRole('link', { name: /논문 정보 열기/ }),
      'https://doi.org/10.33233/fb.v20i4.3066',
    );
    checkSource(
      await screen.findByRole('link', { name: /풋워크.*양발 앞쪽.*Inspired Academy.*요금 미표기/ }),
      'https://inspiredacademy.com.au/repertoire/reformer-pilates-parallel-toes/',
    );
    expect(screen.getByText(/실험 때와 기구 설정이나 동작 범위/)).toBeVisible();
    expect(screen.getAllByRole('link', { name: /Inspired Academy/ })).toHaveLength(2);
    expect(screen.queryByRole('link', { name: /한 다리 풋워크/ })).toBeNull();
    expect(document.querySelector('iframe,video,img[src^="http"]')).toBeNull();
  });

  it('시범이 여러 개면 두 개부터 보여 주고 나머지는 한 번에 펼친다', async () => {
    visit('section=studies&q=39655277&open=mat-experience');
    const extra = await screen.findByText('시범 4개 더 보기', {}, { timeout: 8000 });
    const box = extra.closest('details');
    expect(box).not.toHaveAttribute('open');
    const links = screen.getAllByRole('link', { name: /구독 제공처|요금 미표기/ });
    expect(links).toHaveLength(6);
    links.slice(0, 2).forEach((link) => expect(link).toBeVisible());
    links.slice(2).forEach((link) => expect(link).not.toBeVisible());
    fireEvent.click(extra);
    expect(box).toHaveAttribute('open');
    links.forEach((link) => expect(link).toBeVisible());
  });

  it('시청 조건·기구·제공처를 조합하고 주소 복원과 초기화에 반영한다', async () => {
    visit('section=videos&access=free&apparatus=barrel');
    await screen.findByRole('heading', { name: '8개' }, { timeout: 8000 });
    expect(screen.getByRole('combobox', { name: '시청 조건' })).toHaveValue('free');
    expect(screen.getAllByRole('link', { name: /Online Pilates Classes.*무료 시범/ })).toHaveLength(
      8,
    );
    choose('시청 조건', 'subscription');
    expect(screen.getByRole('heading', { name: '0개' })).toBeVisible();
    click('검색과 필터 지우기');
    expect(screen.getByRole('heading', { name: '1,021개' })).toBeVisible();
    expect(params().has('access')).toBe(false);
    choose('시청 조건', 'subscription');
    expect(screen.getAllByRole('link', { name: /전체 영상은 유료 구독/ })).toHaveLength(5);
    const saved = window.location.search;
    choose('영상 제공처', 'Pilatesology');
    expect(screen.getByRole('heading', { name: '4개' })).toBeVisible();
    restore(saved);
    expect(screen.getByRole('heading', { name: '5개' })).toBeVisible();
    expect(params().get('access')).toBe('subscription');
    fireEvent.click(screen.getByRole('link', { name: '논문' }));
    expect(params().has('access')).toBe(false);
  });

  it('초성·기구·제공처의 교집합으로 검색하고 외부 플레이어나 미리보기를 삽입하지 않는다', async () => {
    const { container } = visit(
      'section=videos&kind=exercise&apparatus=reformer&provider=Pilates+Anytime&q=ㅇㄹㅍㅌ',
    );
    await screen.findByRole('heading', { name: '영상 자료' }, { timeout: 8000 });
    expect(screen.getAllByRole('article')).toHaveLength(1);
    const video = screen.getByRole('link', { name: /엘리펀트 리포머/ });
    expect(video.getAttribute('href')).toMatch(
      /^https:\/\/www\.pilatesanytime\.com\/exercise-view\/6234\//,
    );
    expect(video).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText(/로그인이나 구독/)).toBeVisible();
    expect(container.querySelector('video,iframe,img[src^="http"]')).toBeNull();
    choose('기구', 'mat');
    expect(screen.getByRole('heading', { name: '0개' })).toBeVisible();
    click('검색과 필터 지우기');
    choose('영상 종류', 'equipment');
    choose('영상 제공처', 'Balanced Body');
    expect(screen.getByRole('heading', { name: '181개' })).toBeVisible();
    const url = window.location.search;
    fireEvent.click(screen.getByRole('link', { name: '논문' }));
    await screen.findByRole('heading', { name: '동작 연구' }, { timeout: 8000 });
    expect(params().has('kind')).toBe(false);
    restore(url);
    await screen.findByRole('heading', { name: '영상 자료' }, { timeout: 8000 });
    expect(screen.getByRole('combobox', { name: '영상 제공처' })).toHaveValue('Balanced Body');
    expect(screen.getByRole('combobox', { name: '영상 종류' })).toHaveValue('equipment');
  });
});
