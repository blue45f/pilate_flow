import type { ReactNode } from 'react';
import { ArrowLeft, Check, ChevronDown, Columns2, Plus, X } from 'lucide-react';
import { matchesDiscoverySearch } from '../../utils/discoverySearch';
import { STUDIO_BENCHMARKS, type StudioBenchmark } from '../studioBenchmark';
import { paginate, type PanelProps } from './navigation';
import { Empty, Intro, Pagination, ResultCount, SearchBar, Source } from './parts';

const categories = {
  lesson: '수업 기획',
  movement: '동작 분석',
  capture: '모션캡처',
  operations: '스튜디오 운영',
  practice: '개인 연습',
} as const satisfies Record<StudioBenchmark['category'], string>;

// Alternate spellings help find a product. Only the provider's listed features are searchable.
const spellings: Readonly<Record<string, string>> = {
  kinovea: '키노비아 키노베아',
  onform: '온폼',
  coachview: '코치뷰',
  dartfish: '다트피시 다트피쉬',
  mediapipe: '미디어파이프 포즈 랜드마커',
  movenet: '무브넷',
  openpose: '오픈포즈',
  freemocap: '프리모캡',
  opencap: '오픈캡',
  'vicon-nexus': '바이콘 넥서스',
  'rokoko-vision': '로코코 비전',
  'deepmotion-animate': '딥모션',
  'move-genesis': '무브 에이아이',
  bodycodi: 'BodyCodi',
  studiomate: 'StudioMate',
  mindbody: '마인드바디',
  classpass: '클래스패스',
  steezy: '스티지',
  'apple-fitness': '애플 피트니스',
  peloton: '펠로톤',
  'nike-training': '나이키 트레이닝',
  'pilates-anytime': '필라테스 애니타임',
  pilatesology: '필라테스올로지',
  'merrithew-connect': '메리튜 커넥트',
};

const byId = new Map(STUDIO_BENCHMARKS.map((app) => [app.id, app]));
const maxSelection = 3;
const note = '공식 문서에서 확인한 기능입니다. 앱을 직접 실행하지는 않았어요.';

function selectedApps(params: URLSearchParams) {
  const picked = new Set((params.get('compare') ?? '').split(','));
  return Array.from(picked)
    .flatMap((id) => byId.get(id) ?? [])
    .slice(0, maxSelection);
}

function Features({ app }: { app: StudioBenchmark }) {
  return (
    <ul className="research-features">
      {app.features.map((feature) => (
        <li key={feature}>{feature}</li>
      ))}
    </ul>
  );
}

function AppSource({ app }: { app: StudioBenchmark }) {
  return (
    <div className="research-citation">
      <Source href={app.url} name={app.name} />
      <time dateTime={app.checkedOn}>{app.checkedOn.replaceAll('-', '.')} 확인</time>
    </div>
  );
}

type Selection = { apps: readonly StudioBenchmark[]; change: PanelProps['change'] };

function Comparison({ apps, change }: Selection) {
  const rows: [string, (app: StudioBenchmark) => ReactNode][] = [
    ['주요 용도', (app) => app.focus],
    ['공식 기능', (app) => <Features app={app} />],
    ['강사가 볼 점', (app) => app.takeaway],
    ['출처', (app) => <AppSource app={app} />],
  ];
  return (
    <section className="research-comparison">
      <div className="research-compare-top">
        <button className="research-action" type="button" onClick={() => change({ mode: '' })}>
          <ArrowLeft size={16} aria-hidden />
          목록으로
        </button>
        <button
          className="research-clear"
          type="button"
          onClick={() => change({ mode: '', compare: '' })}
        >
          선택 모두 해제
        </button>
      </div>
      <h1 id="research-section-title" tabIndex={-1}>
        앱 {apps.length}개 비교
      </h1>
      <p>{note}</p>
      <table data-columns={apps.length} aria-label="선택한 앱 비교">
        <thead>
          <tr>
            <th scope="col">항목</th>
            {apps.map((app) => (
              <th key={app.id} scope="col">
                <span>{categories[app.category]}</span>
                {app.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, content]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {apps.map((app) => (
                <td key={app.id}>{content(app)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function ComparisonTray({ apps, change, toggle }: Selection & { toggle: (id: string) => void }) {
  return (
    <aside className="research-tray" aria-label="비교할 앱">
      <div className="research-picks">
        {apps.map((app) => (
          <button
            type="button"
            key={app.id}
            onClick={() => toggle(app.id)}
            aria-label={app.name + ' 비교 목록에서 빼기'}
          >
            <span>{app.name}</span>
            <X aria-hidden size={16} />
          </button>
        ))}
      </div>
      <div className="research-tray-actions">
        <span role="status">
          {apps.length === 1 ? '하나 더 고르세요' : apps.length + '개 선택'}
        </span>
        <button
          className="research-action"
          type="button"
          disabled={apps.length < 2}
          onClick={() => change({ mode: 'compare' })}
        >
          <Columns2 aria-hidden size={17} />
          비교하기
        </button>
      </div>
    </aside>
  );
}

export default function AppsPanel(route: PanelProps) {
  const { params, change } = route;
  const apps = selectedApps(params);
  if (params.get('mode') === 'compare' && apps.length >= 2)
    return <Comparison apps={apps} change={change} />;

  const category = Object.keys(categories).find((key) => key === params.get('category')) ?? '';
  const query = params.get('q') ?? '';
  const filtered = STUDIO_BENCHMARKS.filter(
    (app) =>
      (!category || category === app.category) &&
      matchesDiscoverySearch(
        [app.name, spellings[app.id], app.focus, categories[app.category], ...app.features],
        query,
      ),
  );
  const results = paginate(filtered, params);
  const ids = apps.map((app) => app.id);
  const toggle = (id: string) => {
    const next = ids.includes(id)
      ? ids.filter((key) => key !== id)
      : [...ids, id].slice(0, maxSelection);
    change({ compare: next.join(','), mode: '' }, true);
  };

  return (
    <section className="research-apps">
      <Intro
        title="앱 비교"
        guide="두세 개를 골라 기능과 출처를 나란히 보세요."
        image="/images/atelier-editorial/atelier-desk-calm.webp"
      />
      <SearchBar {...route} label="앱·기능 검색">
        <select
          aria-label="앱 분야"
          value={category}
          onChange={(event) => change({ category: event.target.value })}
        >
          <option value="">모든 분야</option>
          {Object.entries(categories).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </SearchBar>
      <ResultCount count={filtered.length} unit="개" note={note} />
      {!filtered.length && <Empty change={change} />}
      <div className="research-list">
        {results.items.map((app) => {
          const picked = ids.includes(app.id);
          const expanded = app.id === params.get('open');
          return (
            <article key={app.id} className="research-entry" data-selected={picked}>
              <div className="research-app-row">
                <button
                  type="button"
                  className="research-row"
                  aria-expanded={expanded}
                  aria-controls={expanded ? 'detail-' + app.id : undefined}
                  onClick={() => change({ open: expanded ? '' : app.id })}
                >
                  <span className="research-kind">{categories[app.category]}</span>
                  <span className="research-title">{app.name}</span>
                  <span className="research-meta">{app.focus}</span>
                  <ChevronDown size={18} aria-hidden />
                </button>
                <button
                  type="button"
                  className="research-pick"
                  aria-pressed={picked}
                  aria-label={app.name + ' 비교 선택'}
                  disabled={!picked && apps.length === maxSelection}
                  onClick={() => toggle(app.id)}
                >
                  {picked ? <Check size={16} aria-hidden /> : <Plus size={16} aria-hidden />}
                  {picked ? '선택' : '비교'}
                </button>
              </div>
              {expanded && (
                <div className="research-detail" id={'detail-' + app.id}>
                  <dl>
                    <dt>공식 기능</dt>
                    <dd>
                      <Features app={app} />
                    </dd>
                    <dt>강사가 볼 점</dt>
                    <dd>{app.takeaway}</dd>
                  </dl>
                  <AppSource app={app} />
                </div>
              )}
            </article>
          );
        })}
      </div>
      <Pagination {...results} change={change} />
      {!!apps.length && <ComparisonTray apps={apps} change={change} toggle={toggle} />}
    </section>
  );
}
