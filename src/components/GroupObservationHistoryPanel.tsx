import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Download, Filter, RefreshCw } from 'lucide-react';
import {
  copyTextToClipboardSafe,
  downloadGroupObservationMarkdown,
  GROUP_OBSERVATION_NON_MEDICAL_NOTICE_KO,
  loadGroupObservationLocalHistory,
  type GroupSessionObservationReport,
} from '../utils/groupSessionSummaryNote';
import {
  buildGroupObservationComparisonTimeline,
  type StationFilterOption,
} from '../utils/groupObservationHistoryAnalytics';

export interface GroupObservationHistoryPanelProps {
  readonly customReports?: readonly GroupSessionObservationReport[];
  readonly onApplyMemoToWorkbench?: (singleLineMemoKo: string, report: GroupSessionObservationReport) => void;
}

const STATION_FILTER_TABS: ReadonlyArray<{
  readonly id: StationFilterOption;
  readonly labelKo: string;
}> = [
  { id: 'all', labelKo: '전체 기구 (1~4번)' },
  { id: 'station-1', labelKo: '1번 기구' },
  { id: 'station-2', labelKo: '2번 기구' },
  { id: 'station-3', labelKo: '3번 기구' },
  { id: 'station-4', labelKo: '4번 기구' },
];

const PANEL_STYLES = `
.pf-obs-binder {
  background: #F8F6F0;
  border: 1px solid rgba(30, 70, 54, 0.16);
  border-radius: 16px;
  padding: 16px;
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: #1F1B16;
  font-variant-numeric: tabular-nums;
  word-break: keep-all;
}
.pf-obs-binder__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.pf-obs-binder__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #1E4636;
}
.pf-obs-binder__sub {
  margin: 4px 0 0;
  font-size: 0.8125rem;
  font-weight: 400;
  color: #4E473E;
}
.pf-obs-binder__controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.pf-obs-binder__pill {
  min-height: 36px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid rgba(31, 27, 22, 0.16);
  background: #FFFFFF;
  color: #1F1B16;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
}
.pf-obs-binder__pill.is-active {
  background: #1E4636;
  border-color: #1E4636;
  color: #FFFFFF;
}
.pf-obs-binder__select {
  min-height: 36px;
  padding: 6px 10px;
  border-radius: 10px;
  border: 1px solid rgba(31, 27, 22, 0.18);
  background: #FFFFFF;
  color: #1F1B16;
  font-size: 0.8125rem;
  font-weight: 500;
}
.pf-obs-binder__kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 8px;
}
.pf-obs-binder__kpi {
  background: #FFFFFF;
  border: 1px solid rgba(31, 27, 22, 0.1);
  border-radius: 12px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.pf-obs-binder__kpi-label {
  font-size: 0.8125rem;
  font-weight: 500;
  color: #4E473E;
}
.pf-obs-binder__kpi-val {
  font-size: 0.9375rem;
  font-weight: 600;
  color: #1E4636;
}
.pf-obs-binder__card {
  background: #FFFFFF;
  border: 1px solid rgba(31, 27, 22, 0.12);
  border-radius: 14px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.pf-obs-binder__badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.8125rem;
  font-weight: 500;
  background: #EEF3ED;
  color: #1E4636;
}
.pf-obs-binder__badge.is-focus {
  background: #F7ECE7;
  color: #9C4A32;
}
.pf-obs-binder__station-row {
  display: grid;
  grid-template-columns: minmax(110px, 1fr) minmax(135px, 1.15fr) minmax(180px, 2.2fr);
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: #F8F6F0;
  align-items: center;
  font-size: 0.8125rem;
}
@media (max-width: 640px) {
  .pf-obs-binder__station-row {
    grid-template-columns: 1fr;
  }
}
`;

function formatSignedDelta(delta: number | null): string {
  if (delta === null) return '기준 세션';
  if (delta > 0) return `+${delta.toFixed(1)}점`;
  return `${delta.toFixed(1)}점`;
}

export function GroupObservationHistoryPanel({
  customReports,
  onApplyMemoToWorkbench,
}: GroupObservationHistoryPanelProps): React.ReactElement {
  const [refreshRevision, setRefreshRevision] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string>('all');
  const [selectedStation, setSelectedStation] = useState<StationFilterOption>('all');
  const [feedbackMessageKo, setFeedbackMessageKo] = useState<string | null>(null);

  const rawReports = useMemo(() => {
    void refreshRevision;
    return customReports ?? loadGroupObservationLocalHistory();
  }, [customReports, refreshRevision]);

  const timeline = useMemo(
    () =>
      buildGroupObservationComparisonTimeline(rawReports, {
        kstDate: selectedDate,
        stationId: selectedStation,
      }),
    [rawReports, selectedDate, selectedStation],
  );

  const handleCopyReport = async (report: GroupSessionObservationReport) => {
    await copyTextToClipboardSafe(report.clipboardTextKo);
    setFeedbackMessageKo(`"${report.exerciseNameKo}" 그룹 정렬 관찰 노트를 클립보드에 복사했습니다.`);
  };

  const handleExportMarkdown = (report: GroupSessionObservationReport) => {
    const safeDate = report.createdAtKstLabel.slice(0, 10) || 'session';
    downloadGroupObservationMarkdown(
      `pilates-group-observation-${safeDate}.md`,
      report.markdownReportKo,
    );
    setFeedbackMessageKo(`"${report.exerciseNameKo}" 관찰 노트를 Markdown 파일로 내보냈습니다.`);
  };

  const handleApplyToWorkbench = (report: GroupSessionObservationReport) => {
    if (!onApplyMemoToWorkbench) return;
    onApplyMemoToWorkbench(report.singleLineStepMemoKo, report);
    setFeedbackMessageKo(
      `"${report.exerciseNameKo}" 우선 티칭 포인트를 현재 수업 초안 메모에 반영했습니다.`,
    );
  };

  return (
    <div
      className="pf-obs-binder"
      data-testid="binder-group-observation-history-panel"
      aria-label="그룹 레슨 비의료 정렬 관찰 노트 이력 및 균형 점수 비교"
    >
      <style>{PANEL_STYLES}</style>

      <header className="pf-obs-binder__header">
        <div>
          <h3 className="pf-obs-binder__title">
            그룹 기구별 정렬 관찰 노트 · 이전 세션 균형 비교
          </h3>
          <p className="pf-obs-binder__sub">{GROUP_OBSERVATION_NON_MEDICAL_NOTICE_KO}</p>
        </div>

        <div className="pf-obs-binder__controls">
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.8125rem',
            }}
          >
            <Filter size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>날짜</span>
            <select
              aria-label="관찰 노트 날짜 필터"
              data-testid="binder-obs-date-filter"
              className="pf-obs-binder__select"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            >
              <option value="all">전체 날짜 ({rawReports.length}건)</option>
              {timeline.availableDates.map((dateKey) => (
                <option key={dateKey} value={dateKey}>
                  {dateKey}
                </option>
              ))}
            </select>
          </label>

          {!customReports && (
            <button
              type="button"
              className="pf-obs-binder__pill"
              data-testid="binder-obs-refresh-btn"
              onClick={() => setRefreshRevision((v) => v + 1)}
            >
              <RefreshCw
                size={13}
                strokeWidth={1.6}
                aria-hidden="true"
                style={{ verticalAlign: 'middle', marginRight: '4px' }}
              />
              <span>새로고침</span>
            </button>
          )}
        </div>
      </header>

      <div className="pf-obs-binder__controls" role="group" aria-label="기구 슬롯 번호 필터">
        {STATION_FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            data-testid={`binder-obs-station-tab-${tab.id}`}
            className={`pf-obs-binder__pill ${selectedStation === tab.id ? 'is-active' : ''}`.trim()}
            aria-pressed={selectedStation === tab.id}
            onClick={() => setSelectedStation(tab.id)}
          >
            {tab.labelKo}
          </button>
        ))}
      </div>

      {timeline.stationSummaries.length > 0 && (
        <div className="pf-obs-binder__kpi-grid" data-testid="binder-obs-station-kpis">
          {timeline.stationSummaries
            .filter((s) => selectedStation === 'all' || s.stationId === selectedStation)
            .map((summary) => (
              <div
                key={summary.stationId}
                className="pf-obs-binder__kpi"
                data-testid={`binder-obs-kpi-${summary.stationId}`}
              >
                <span className="pf-obs-binder__kpi-label">
                  {summary.stationLabelKo} · 누적 {summary.sessionCount}회
                </span>
                <span className="pf-obs-binder__kpi-val">
                  최근 {summary.latestAvgBalanceScore.toFixed(1)}점 (누적 변화{' '}
                  {summary.cumulativeDeltaScore >= 0
                    ? `+${summary.cumulativeDeltaScore.toFixed(1)}점`
                    : `${summary.cumulativeDeltaScore.toFixed(1)}점`}
                  )
                </span>
              </div>
            ))}
        </div>
      )}

      {feedbackMessageKo && (
        <p className="pf-obs-binder__sub" role="status" data-testid="binder-obs-feedback">
          <Check
            size={13}
            strokeWidth={1.7}
            aria-hidden="true"
            style={{ verticalAlign: 'middle', marginRight: '4px', color: '#1E4636' }}
          />
          {feedbackMessageKo}
        </p>
      )}

      {timeline.entries.length === 0 ? (
        <p className="pf-obs-binder__sub" data-testid="binder-obs-empty-state">
          선택한 조건에 저장된 그룹 정렬 관찰 노트가 없습니다. 실시간 AI 코치 그룹 분할 화면에서 세션 마감 · 관찰 노트를 저장하면 이곳에서 이전 세션 대비 균형 점수 변화를 바로 비교할 수 있습니다.
        </p>
      ) : (
        timeline.entries.map((entry) => (
          <article
            key={entry.report.id}
            className="pf-obs-binder__card"
            data-testid={`binder-obs-entry-${entry.report.id}`}
          >
            <div className="pf-obs-binder__header">
              <div>
                <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#1F1B16' }}>
                  {entry.report.exerciseNameKo} · 전체 평균{' '}
                  {entry.report.overallAvgBalanceScore.toFixed(1)}점
                </div>
                <div className="pf-obs-binder__sub">
                  {entry.report.createdAtKstLabel} · {entry.report.layoutCount}인 레이아웃 ·{' '}
                  {entry.report.sampledFrames}프레임 관찰
                </div>
                {entry.report.sessionAnalytics && (
                  <div
                    data-testid={`binder-obs-chain-efficiency-${entry.report.id}`}
                    data-anterior-pct={String(entry.report.sessionAnalytics.anteriorRatioPct)}
                    data-posterior-pct={String(entry.report.sessionAnalytics.posteriorRatioPct)}
                    data-efficiency-score={String(
                      entry.report.sessionAnalytics.transitionEfficiencyScore,
                    )}
                    style={{
                      marginTop: '5px',
                      display: 'inline-flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      background: '#EEF3ED',
                      color: '#1E4636',
                      fontSize: '0.78125rem',
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    <span>{entry.report.sessionAnalytics.summaryLineKo}</span>
                  </div>
                )}
              </div>

              <div className="pf-obs-binder__controls">
                <span
                  data-testid={`binder-obs-overall-delta-${entry.report.id}`}
                  className={`pf-obs-binder__badge ${
                    entry.overallTrend === 'focus-needed' ? 'is-focus' : ''
                  }`.trim()}
                >
                  {entry.overallTrendBadgeKo}
                </span>

                <button
                  type="button"
                  className="pf-obs-binder__pill"
                  data-testid={`binder-obs-copy-${entry.report.id}`}
                  onClick={() => {
                    void handleCopyReport(entry.report);
                  }}
                >
                  <Copy
                    size={13}
                    strokeWidth={1.6}
                    aria-hidden="true"
                    style={{ marginRight: '4px', verticalAlign: 'middle' }}
                  />
                  <span>복사</span>
                </button>

                <button
                  type="button"
                  className="pf-obs-binder__pill"
                  data-testid={`binder-obs-md-${entry.report.id}`}
                  onClick={() => handleExportMarkdown(entry.report)}
                >
                  <Download
                    size={13}
                    strokeWidth={1.6}
                    aria-hidden="true"
                    style={{ marginRight: '4px', verticalAlign: 'middle' }}
                  />
                  <span>.md 저장</span>
                </button>

                {onApplyMemoToWorkbench && (
                  <button
                    type="button"
                    className="pf-obs-binder__pill is-active"
                    data-testid={`binder-obs-apply-workbench-${entry.report.id}`}
                    onClick={() => handleApplyToWorkbench(entry.report)}
                  >
                    <span>다음 수업 초안 메모 반영</span>
                    <ArrowRight
                      size={13}
                      strokeWidth={1.6}
                      aria-hidden="true"
                      style={{ marginLeft: '4px', verticalAlign: 'middle' }}
                    />
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {entry.stationComparisons.map((st) => (
                <div
                  key={st.stationId}
                  className="pf-obs-binder__station-row"
                  data-testid={`binder-obs-row-${entry.report.id}-${st.stationId}`}
                >
                  <div
                    style={{
                      fontWeight: 600,
                      color: st.isTopPriorityStation ? '#9C4A32' : '#1E4636',
                    }}
                  >
                    {st.stationLabelKo} · {st.apparatusLabelKo}
                  </div>
                  <div>
                    평균 <span style={{ fontWeight: 600 }}>{st.currentAvgBalanceScore.toFixed(1)}점</span> (
                    {formatSignedDelta(st.deltaBalanceScore)})
                  </div>
                  <div style={{ color: '#4E473E' }}>{st.priorityTeachingPointKo}</div>
                </div>
              ))}
            </div>
          </article>
        ))
      )}
    </div>
  );
}
