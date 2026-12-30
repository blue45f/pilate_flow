import { useState } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { comparisonFor, type Comparison } from './comparisons';
import { ConditionSketch } from './ConditionSketch';
import type { Series, SourceTables } from './readings';
import type { PilatesStudy } from './studies';
import './study-comparison.css';

interface StudyComparisonProps {
  study: PilatesStudy;
  /** Only the current exercise of a verified direct relationship can preselect a series. */
  directExerciseId?: string;
  /** A matching measurement name from the research library's search. */
  initialMetric?: string;
}

function Condition({ item, index }: { item: Comparison; index: number }) {
  const label = item.conditions[index];
  return (
    <span className="study-condition">
      {item.diagram && <ConditionSketch kind={item.diagram} index={index} label={label} />}
      <span>{label}</span>
    </span>
  );
}

function Conditions({ item }: { item: Comparison }) {
  return (
    <>
      <ul className="study-levels" data-count={item.conditions.length}>
        {item.conditions.map((label, index) => (
          <li key={label}>
            <Condition item={item} index={index} />
          </li>
        ))}
      </ul>
      <p className="study-measure">
        <strong>측정</strong>
        {item.measure}
      </p>
    </>
  );
}

function Reading({ series, index, domain }: { series: Series; index: number; domain: number }) {
  const [mean, sd] = series.values[index];
  // Keep a shared zero and scale across every selectable series in this paper.
  const at = (value: number) => `${(100 * value) / domain}%`;
  return (
    <td>
      <span className="study-value">
        {mean} ± {sd}
      </span>
      <span className="study-plot" aria-hidden="true">
        <span className="study-spread" style={{ left: at(mean - sd), width: at(2 * sd) }} />
        <span className="study-mean" style={{ left: at(mean) }} />
      </span>
    </td>
  );
}

const units: Record<Series['unit'], string> = {
  '% MVIC': '자세를 고정하고 최대로 힘을 낼 때의 근전도 신호를 100%로 두고 비교했어요.',
  '°': '각도는 연구에서 측정한 값이에요. 자세를 맞추는 기준으로 쓰지 않아요.',
  μV: '마이크로볼트(μV)는 근전도 신호의 크기를 나타내요.',
  mm: '밀리미터(mm)로 잰 근육 두께예요. 운동 중 순간의 값이에요.',
  '%': '쉴 때 두께를 기준으로 근육 두께가 얼마나 변했는지 나타내요.',
  cm: '압력중심이 움직인 경로의 길이를 센티미터(cm)로 나타냈어요.',
};

function Readings({
  item,
  table,
  initialIndex,
}: {
  item: Comparison;
  table: SourceTables;
  initialIndex: number;
}) {
  const [selected, setSelected] = useState(initialIndex);
  const series = table.series[selected];
  const choices = table.series.length > 1;
  const domain = Math.max(...table.series.flatMap((s) => s.values.map(([mean, sd]) => mean + sd)));
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${table.pmc}/#${series.anchor}`;
  return (
    <>
      {choices && (
        <select
          aria-label="논문 속 측정 항목"
          value={selected}
          onChange={(e) => setSelected(Number(e.target.value))}
        >
          {table.series.map((s, i) => (
            <option value={i} key={s.metric}>
              {s.metric}
            </option>
          ))}
        </select>
      )}
      <table className="study-chart" aria-label={series.metric}>
        {!choices && <caption>{series.metric}</caption>}
        <thead>
          <tr>
            <th scope="col">조건</th>
            <th scope="col">
              평균 ± 표준편차 <span>({series.unit})</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {item.conditions.map((label, index) => (
            <tr key={label}>
              <th scope="row">
                <Condition item={item} index={index} />
              </th>
              <Reading series={series} index={index} domain={domain} />
            </tr>
          ))}
        </tbody>
      </table>
      <div className="study-legend">
        <span className="study-key">
          <span>평균</span>
          <span>±표준편차</span>
        </span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={series.metric + ' 측정값 원문 표 ' + series.table + ' 열기 · 새 창'}
        >
          원문 표 {series.table} <ArrowUpRight size={14} aria-hidden />
        </a>
      </div>
      {series.unit === '% MVIC' && <p className="study-basis">{units[series.unit]}</p>}
    </>
  );
}

export default function StudyComparison({
  study,
  directExerciseId,
  initialMetric,
}: StudyComparisonProps) {
  const reviewed = comparisonFor(study);
  const item = reviewed?.comparison;
  const table = reviewed?.table;
  const selected = table?.series.findIndex((s) =>
    directExerciseId ? s.exerciseIds?.includes(directExerciseId) : s.metric === initialMetric,
  );
  const initialIndex = Math.max(0, selected ?? 0);
  return (
    <section className="study-comparison" aria-label={study.title + ' 비교 조건과 결과'}>
      {item && (
        <figure className="study-figure">
          <figcaption>
            <strong>{item.axis}</strong>
            <span>{item.sample}</span>
          </figcaption>
          {table ? (
            <Readings
              key={study.id + '-' + initialIndex}
              item={item}
              table={table}
              initialIndex={initialIndex}
            />
          ) : (
            <Conditions item={item} />
          )}
        </figure>
      )}
      <dl className="study-findings">
        <dt>관찰 결과</dt>
        <dd>{study.finding}</dd>
        <dt>한계</dt>
        <dd>{study.limit}</dd>
      </dl>
      <div className="study-links">
        <details>
          <summary>
            연구 방법 <ChevronDown size={16} aria-hidden />
          </summary>
          <p>{study.methods}</p>
          {table && item && (
            <p>
              <strong>측정</strong> {item.measure}
              <br />
              {table.series[0].unit !== '% MVIC' && <>{units[table.series[0].unit]} </>}표준편차는
              측정값이 평균 주변에 얼마나 퍼졌는지 보여 줍니다.
            </p>
          )}
          <p>
            {study.author} · {study.journal} · {study.year}
            <br />
            DOI {study.doi}
          </p>
        </details>
        <a
          href={study.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={study.title + ' 논문 정보 열기 · 새 창'}
        >
          논문 정보 <ArrowUpRight size={16} aria-hidden />
        </a>
      </div>
    </section>
  );
}
