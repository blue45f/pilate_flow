import React, { useCallback, useMemo, useState } from 'react';
import { Activity, Check, Copy, FileText, TrendingUp } from 'lucide-react';
import type { ClassGroupProfile, ClassHistoryLog, PilatesExercise } from '../types/pilates';
import {
  buildFourWeekGroupChainEfficiencyTrend,
  formatFourWeekChainEfficiencySummaryReportKo,
  type FourWeekGroupChainEfficiencyTrend,
} from '../utils/sessionChainTransitionAnalytics';

export interface FourWeekChainEfficiencyTrendCardProps {
  readonly logs: readonly ClassHistoryLog[];
  readonly classGroups: readonly ClassGroupProfile[];
  readonly exercisesById: ReadonlyMap<string, PilatesExercise>;
  readonly selectedGroup: string;
  readonly onSelectGroup?: (groupId: string) => void;
  readonly onCopySummaryReport?: (reportText: string, groupLabelKo: string) => void;
  readonly now?: Date;
}

export const FourWeekChainEfficiencyTrendCard: React.FC<
  FourWeekChainEfficiencyTrendCardProps
> = ({
  logs,
  classGroups,
  exercisesById,
  selectedGroup,
  onSelectGroup,
  onCopySummaryReport,
  now,
}) => {
  const groupOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const g of classGroups) {
      seen.set(g.id, g.name);
    }
    for (const l of logs) {
      if (l.groupId && !seen.has(l.groupId)) {
        seen.set(l.groupId, l.groupName || l.groupId);
      }
    }
    return [...seen.entries()].map(([id, name]) => ({ id, name }));
  }, [classGroups, logs]);

  const trend: FourWeekGroupChainEfficiencyTrend = useMemo(
    () =>
      buildFourWeekGroupChainEfficiencyTrend({
        logs,
        exercisesById,
        groupId: selectedGroup,
        now,
      }),
    [exercisesById, logs, now, selectedGroup],
  );

  const selectedGroupLabelKo = useMemo(() => {
    if (!selectedGroup || selectedGroup === 'all') return '전체 그룹 통합';
    return groupOptions.find((grp) => grp.id === selectedGroup)?.name ?? selectedGroup;
  }, [groupOptions, selectedGroup]);

  const summaryReportText = useMemo(
    () =>
      formatFourWeekChainEfficiencySummaryReportKo({
        trend,
        groupLabelKo: selectedGroupLabelKo,
      }),
    [selectedGroupLabelKo, trend],
  );

  const [copiedSnapshot, setCopiedSnapshot] = useState<{
    readonly reportText: string;
    readonly statusKo: string;
  } | null>(null);
  const [reportPreviewOpen, setReportPreviewOpen] = useState<boolean>(false);

  const copiedReport = copiedSnapshot?.reportText === summaryReportText;
  const copyStatusMessageKo = copiedReport ? copiedSnapshot.statusKo : null;

  const handleCopyFourWeekReport = useCallback(async () => {
    let wroteClipboard = false;
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      try {
        await navigator.clipboard.writeText(summaryReportText);
        wroteClipboard = true;
      } catch {
        wroteClipboard = false;
      }
    }
    if (!wroteClipboard) {
      setReportPreviewOpen(true);
    }
    setCopiedSnapshot({
      reportText: summaryReportText,
      statusKo: wroteClipboard
        ? `'${selectedGroupLabelKo}' 최근 4주 체인 밸런스·전환 효율 요약 리포트를 클립보드에 복사했습니다.`
        : `'${selectedGroupLabelKo}' 최근 4주 요약 리포트를 아래 미리보기에 펼쳤습니다. 직접 선택해 복사할 수 있습니다.`,
    });
    onCopySummaryReport?.(summaryReportText, selectedGroupLabelKo);
  }, [onCopySummaryReport, selectedGroupLabelKo, summaryReportText]);

  // SVG polyline geometry for 4 weekly transition efficiency points (20..100 score range)
  const chartW = 320;
  const chartH = 122;
  const padLeft = 28;
  const padRight = 28;
  const padTop = 22;
  const padBottom = 26;
  const plotW = chartW - padLeft - padRight;
  const plotH = chartH - padTop - padBottom;

  const plottedPoints = trend.buckets
    .map((bucket) => {
      if (bucket.avgTransitionEfficiencyScore === null) return null;
      const x = padLeft + (bucket.weekIndex / 3) * plotW;
      const clamped = Math.max(20, Math.min(100, bucket.avgTransitionEfficiencyScore));
      const y = padTop + (1 - (clamped - 20) / 80) * plotH;
      return {
        bucket,
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
      };
    })
    .filter((pt): pt is NonNullable<typeof pt> => pt !== null);

  const plottedByWeekKey = new Map(plottedPoints.map((pt) => [pt.bucket.weekKey, pt]));
  const polylinePointsAttr = plottedPoints.map((pt) => `${pt.x},${pt.y}`).join(' ');

  const deltaBadgeText =
    trend.efficiencyDeltaPt === null
      ? '기준 주간 집계'
      : trend.efficiencyDeltaPt > 0
        ? `+${trend.efficiencyDeltaPt}점 향상`
        : trend.efficiencyDeltaPt < 0
          ? `${trend.efficiencyDeltaPt}점 변화`
          : '0점 유지';

  return (
    <section
      className="pf-atelier-card"
      data-testid="binder-4week-chain-efficiency-chart"
      data-selected-group={selectedGroup}
      data-total-sessions={String(trend.totalSessionsInWindow)}
      data-efficiency-delta={
        trend.efficiencyDeltaPt !== null ? String(trend.efficiencyDeltaPt) : 'none'
      }
      aria-label="그룹별 최근 4주 전면·후면 체인 비율 추이 및 기구·스프링 전환 효율 평균 변화"
      style={{
        background: '#FAF8F3',
        border: '1px solid rgba(30, 70, 54, 0.14)',
        borderRadius: '16px',
        padding: '16px',
        marginBottom: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        color: '#1F1B16',
        fontVariantNumeric: 'tabular-nums',
        wordBreak: 'keep-all',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '10px',
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.78125rem',
              fontWeight: 600,
              color: '#1E4636',
            }}
          >
            <Activity size={14} strokeWidth={1.7} aria-hidden="true" />
            완료 수업 통계 · 최근 4주 그룹별 체인 밸런스 & 전환 효율 추이
          </span>
          <h3
            data-testid="binder-4week-trend-headline"
            style={{
              margin: '4px 0 0',
              fontSize: '0.9375rem',
              fontWeight: 600,
              color: '#1F1B16',
            }}
          >
            {trend.trendHeadlineKo}
          </h3>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span
            data-testid="binder-4week-efficiency-delta-badge"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '4px 10px',
              borderRadius: '999px',
              fontSize: '0.8125rem',
              fontWeight: 600,
              background:
                trend.efficiencyDeltaPt !== null && trend.efficiencyDeltaPt < 0
                  ? '#F6EAE4'
                  : '#EEF3ED',
              color:
                trend.efficiencyDeltaPt !== null && trend.efficiencyDeltaPt < 0
                  ? '#9C4A32'
                  : '#1E4636',
            }}
          >
            <TrendingUp size={13} strokeWidth={1.7} aria-hidden="true" />
            <span>전환 효율 {deltaBadgeText}</span>
          </span>

          <button
            type="button"
            data-testid="binder-4week-copy-report-btn"
            data-copied={copiedReport ? 'true' : 'false'}
            disabled={trend.totalSessionsInWindow === 0}
            onClick={() => {
              void handleCopyFourWeekReport();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              minHeight: '34px',
              padding: '5px 12px',
              borderRadius: '999px',
              border: copiedReport
                ? '1px solid #1E4636'
                : '1px solid rgba(30, 70, 54, 0.28)',
              background: copiedReport ? '#1E4636' : '#FFFFFF',
              color: copiedReport ? '#FFFFFF' : '#1E4636',
              fontSize: '0.8125rem',
              fontWeight: 600,
              cursor: trend.totalSessionsInWindow === 0 ? 'not-allowed' : 'pointer',
              opacity: trend.totalSessionsInWindow === 0 ? 0.55 : 1,
            }}
          >
            {copiedReport ? (
              <Check size={14} strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <Copy size={14} strokeWidth={1.7} aria-hidden="true" />
            )}
            <span>{copiedReport ? '4주 요약 리포트 복사됨' : '4주 요약 리포트 복사'}</span>
          </button>
        </div>
      </div>

      {copyStatusMessageKo && (
        <p
          role="status"
          aria-live="polite"
          data-testid="binder-4week-copy-report-status"
          style={{
            margin: 0,
            padding: '7px 11px',
            borderRadius: '10px',
            background: '#EEF3ED',
            color: '#1E4636',
            fontSize: '0.79rem',
            fontWeight: 600,
          }}
        >
          {copyStatusMessageKo}
        </p>
      )}

      {groupOptions.length > 0 && onSelectGroup && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.8125rem',
          }}
        >
          <label
            htmlFor="pf-binder-4week-group-select"
            style={{ fontWeight: 500, color: '#4E473E' }}
          >
            통계 대상 그룹
          </label>
          <select
            id="pf-binder-4week-group-select"
            aria-label="4주 추이 차트 그룹 선택"
            data-testid="binder-4week-group-select"
            value={selectedGroup}
            onChange={(e) => onSelectGroup(e.target.value)}
            style={{
              minHeight: '34px',
              padding: '4px 10px',
              borderRadius: '10px',
              border: '1px solid rgba(30, 70, 54, 0.22)',
              background: '#FFFFFF',
              color: '#1F1B16',
              fontSize: '0.8125rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <option value="all">전체 그룹 통합</option>
            {groupOptions.map((grp) => (
              <option key={grp.id} value={grp.id}>
                {grp.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '12px',
        }}
      >
        {/* Left Panel: 4-Week Anterior vs Posterior Chain Ratio Stacked Bars */}
        <div
          data-testid="binder-4week-chain-stacked-bars"
          style={{
            background: '#FFFFFF',
            border: '1px solid rgba(31, 27, 22, 0.09)',
            borderRadius: '12px',
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.8125rem',
              fontWeight: 600,
            }}
          >
            <span>주차별 전면·후면 체인 활성 비율</span>
            <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#585046' }}>
              <span style={{ color: '#9C4A32', fontWeight: 600 }}>■ 전면</span> ·{' '}
              <span style={{ color: '#1E4636', fontWeight: 600 }}>■ 후면</span>
            </span>
          </div>

          {trend.buckets.map((bucket) => (
            <div
              key={bucket.weekKey}
              data-testid={`binder-4week-chain-row-${bucket.weekKey}`}
              data-anterior-pct={
                bucket.avgAnteriorPct !== null ? String(bucket.avgAnteriorPct) : 'none'
              }
              data-posterior-pct={
                bucket.avgPosteriorPct !== null ? String(bucket.avgPosteriorPct) : 'none'
              }
              style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.78125rem',
                  color: '#4E473E',
                }}
              >
                <span>
                  <strong style={{ color: '#1F1B16' }}>{bucket.weekLabelKo}</strong> (
                  {bucket.dateRangeLabelKo})
                </span>
                <span style={{ fontWeight: 600, color: '#1F1B16' }}>
                  {bucket.avgAnteriorPct !== null && bucket.avgPosteriorPct !== null
                    ? `전면 ${bucket.avgAnteriorPct}% : 후면 ${bucket.avgPosteriorPct}% (${bucket.sessionCount}회)`
                    : '기록 없음'}
                </span>
              </div>
              <div
                style={{
                  position: 'relative',
                  height: '10px',
                  borderRadius: '999px',
                  overflow: 'hidden',
                  background: '#EFECE4',
                  display: 'flex',
                }}
              >
                {bucket.avgAnteriorPct !== null && bucket.avgPosteriorPct !== null && (
                  <>
                    <div
                      style={{
                        width: `${bucket.avgAnteriorPct}%`,
                        background: '#9C4A32',
                        transition: 'width 180ms ease',
                      }}
                    />
                    <div
                      style={{
                        width: `${bucket.avgPosteriorPct}%`,
                        background: '#1E4636',
                        transition: 'width 180ms ease',
                      }}
                    />
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Right Panel: 4-Week Apparatus & Spring Transition Efficiency Average Trend SVG */}
        <div
          data-testid="binder-4week-efficiency-panel"
          style={{
            background: '#FFFFFF',
            border: '1px solid rgba(31, 27, 22, 0.09)',
            borderRadius: '12px',
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.8125rem',
              fontWeight: 600,
            }}
          >
            <span>기구·스프링 전환 효율 평균 변화</span>
            <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#1E4636' }}>
              {trend.overallEfficiencyScore !== null
                ? `4주 평균 ${trend.overallEfficiencyScore}점`
                : '집계 대기'}
            </span>
          </div>

          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            role="img"
            aria-label="최근 4주 기구·스프링 전환 효율 평균 추이 선 그래프"
            data-testid="binder-4week-efficiency-line-svg"
            style={{ width: '100%', height: 'auto', maxHeight: '132px', display: 'block' }}
          >
            {/* Reference horizontal guide lines at 100, 80, 60 pts */}
            {([100, 80, 60] as const).map((refScore) => {
              const ry = padTop + (1 - (refScore - 20) / 80) * plotH;
              return (
                <g key={refScore}>
                  <line
                    x1={padLeft}
                    y1={ry}
                    x2={chartW - padRight}
                    y2={ry}
                    stroke="rgba(31, 27, 22, 0.1)"
                    strokeDasharray={refScore === 80 ? '3 3' : undefined}
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 6}
                    y={ry + 3}
                    textAnchor="end"
                    fontSize="9"
                    fill="#7A7065"
                  >
                    {refScore}
                  </text>
                </g>
              );
            })}

            {plottedPoints.length >= 2 && (
              <polyline
                fill="none"
                stroke="#1E4636"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePointsAttr}
              />
            )}

            {trend.buckets.map((bucket) => {
              const x = padLeft + (bucket.weekIndex / 3) * plotW;
              const matched = plottedByWeekKey.get(bucket.weekKey);
              return (
                <g key={bucket.weekKey}>
                  {matched && (
                    <>
                      <circle
                        cx={matched.x}
                        cy={matched.y}
                        r="4.5"
                        fill="#FFFFFF"
                        stroke="#1E4636"
                        strokeWidth="2.2"
                      />
                      <text
                        x={matched.x}
                        y={Math.max(11, matched.y - 8)}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="600"
                        fill="#1E4636"
                      >
                        {bucket.avgTransitionEfficiencyScore}점
                      </text>
                    </>
                  )}
                  <text
                    x={x}
                    y={chartH - 7}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#4E473E"
                  >
                    {bucket.weekLabelKo}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {trend.totalSessionsInWindow > 0 && (
        <details
          data-testid="binder-4week-report-preview-disclosure"
          open={reportPreviewOpen}
          onToggle={(event) => {
            setReportPreviewOpen((event.currentTarget as HTMLDetailsElement).open);
          }}
          style={{
            background: '#FFFFFF',
            border: '1px solid rgba(31, 27, 22, 0.09)',
            borderRadius: '10px',
            padding: '8px 12px',
          }}
        >
          <summary
            style={{
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.78125rem',
              fontWeight: 600,
              color: '#3F3A32',
            }}
          >
            <FileText size={13} strokeWidth={1.7} aria-hidden="true" />
            <span>4주 체인·전환 효율 요약 리포트 미리보기</span>
          </summary>
          <pre
            data-testid="binder-4week-report-preview-text"
            style={{
              margin: '8px 0 2px',
              padding: '10px 12px',
              borderRadius: '8px',
              background: '#FAF8F3',
              border: '1px solid rgba(30, 70, 54, 0.14)',
              fontSize: '0.77rem',
              lineHeight: 1.55,
              whiteSpace: 'pre-wrap',
              wordBreak: 'keep-all',
              fontFamily: 'inherit',
              color: '#1F1B16',
            }}
          >
            {summaryReportText}
          </pre>
        </details>
      )}
    </section>
  );
};
