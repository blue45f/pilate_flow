import { lazy, Suspense } from 'react';
import { ChevronDown } from 'lucide-react';
import { matchesDiscoverySearch } from '../../utils/discoverySearch';
import { studies, type PilatesStudy } from '../pilatesResearch/studies';
import StudyComparison from '../pilatesResearch/StudyComparison';
import { comparisonFor } from '../pilatesResearch/comparisons';
import { paginate, type PanelProps } from './navigation';
import { Empty, Intro, Pagination, ResultCount, SearchBar } from './parts';
import { studyDemoIds } from './studyDemoLinks';

// Keep the paper and its DOI available if only the optional video index is offline.
function UnavailableDemos() {
  return (
    <>
      <dt>동작 시범</dt>
      <dd role="status">시범 목록을 불러오지 못했어요. 연결을 확인한 뒤 새로고침해 주세요.</dd>
    </>
  );
}
const StudyDemos = lazy(() => import('./StudyDemos').catch(() => ({ default: UnavailableDemos })));

const papers: readonly PilatesStudy[] = studies;

function topicsFor(study: PilatesStudy) {
  return study.tags.map((tag) =>
    tag === '운다 체어' ? '체어' : tag === '스텝 배럴' ? '바렐' : tag,
  );
}

const topics = Array.from(new Set(papers.flatMap(topicsFor))).sort((a, b) =>
  a.localeCompare(b, 'ko'),
);
const devices = ['매트', '리포머', '체어', '캐딜락', '바렐'];
const subjects = topics.filter((topic) => !devices.includes(topic));

export default function StudiesPanel(route: PanelProps) {
  const { params, change } = route;
  const topic = topics.find((value) => value === params.get('topic')) ?? '';
  const query = params.get('q') ?? '';
  const filtered = papers.filter((study) => {
    const tags = topicsFor(study);
    const review = comparisonFor(study);
    const item = review?.comparison;
    return (
      (!topic || tags.includes(topic)) &&
      matchesDiscoverySearch(
        [study.title, study.author, study.journal, String(study.year), ...study.tags, ...tags],
        query,
        [
          study.methods,
          study.finding,
          study.limit,
          study.doi,
          study.pmid,
          item?.axis,
          item?.measure,
          ...(item?.conditions ?? []),
          ...(review?.table?.series.map((s) => s.metric) ?? []),
        ],
      )
    );
  });
  const results = paginate(filtered, params);
  return (
    <section className="research-studies">
      <Intro
        title="동작 연구"
        guide="동작이나 근육 이름으로 실험 조건과 결과를 찾아보세요."
        image="/images/atelier-editorial/studio-empty-study.webp"
      />
      <SearchBar {...route} label="동작, 연구 주제, 저자 검색">
        <select
          aria-label="연구 주제"
          value={topic}
          onChange={(event) => change({ topic: event.target.value })}
        >
          <option value="">모든 주제</option>
          <optgroup label="기구">
            {devices.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </optgroup>
          <optgroup label="동작과 측정 항목">
            {subjects.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </optgroup>
        </select>
      </SearchBar>
      <ResultCount
        count={filtered.length}
        unit="편"
        note="연구 결과는 해당 참가자와 실험 조건에 한정됩니다."
      />
      {!filtered.length && <Empty change={change} />}
      <div className="research-list">
        {results.items.map((study) => {
          const expanded = study.id === params.get('open');
          const demoIds = expanded && studyDemoIds(study.id);
          const initialMetric =
            expanded && query
              ? comparisonFor(study)?.table?.series.find((s) =>
                  matchesDiscoverySearch([s.metric], query),
                )?.metric
              : undefined;
          return (
            <article key={study.id} className="research-entry">
              <button
                type="button"
                className="research-row"
                aria-expanded={expanded}
                aria-controls={expanded ? 'study-' + study.id : undefined}
                onClick={() => change({ open: expanded ? '' : study.id })}
              >
                <span className="research-kind">{study.year}</span>
                <span className="research-title">{study.title}</span>
                <span className="research-meta">
                  {study.author} · {study.journal}
                </span>
                <ChevronDown size={18} aria-hidden />
              </button>
              {expanded && (
                <div className="research-detail research-study-detail" id={'study-' + study.id}>
                  <StudyComparison study={study} initialMetric={initialMetric} />
                  {demoIds && demoIds.size > 0 && (
                    <dl className="research-study-links">
                      <Suspense fallback={null}>
                        <StudyDemos pageIds={demoIds} />
                      </Suspense>
                    </dl>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
      <Pagination {...results} change={change} />
    </section>
  );
}
