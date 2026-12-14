import React, { useCallback, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  CalendarCheck2,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Orbit,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { APPARATUS_LABELS } from '../data/pilatesCatalog';
import {
  filterRemainingWeeklyOccurrenceSlots,
  type WeeklyGroupRecommendedSequenceCandidate,
  type WeeklyScheduledGroupChainReportEntry,
  type WeeklyScheduledGroupOccurrenceSlot,
} from '../utils/sessionChainTransitionAnalytics';

export interface ScheduleWeeklyGroupDetailPanelProps {
  readonly entries: readonly WeeklyScheduledGroupChainReportEntry[];
  readonly weekRangeLabelKo: string;
  readonly referenceToday?: string;
  readonly referenceTodayMinute?: number;
  readonly selectedGroupKey?: string | null;
  readonly recommendationsByGroupKey?: ReadonlyMap<
    string,
    readonly WeeklyGroupRecommendedSequenceCandidate[]
  >;
  readonly onSelectGroupKey?: (groupKey: string) => void;
  readonly onJumpToOccurrence?: (occurrence: {
    readonly id: string;
    readonly date: string;
  }) => void;
  readonly onCopySummaryReport?: (reportText: string, groupLabelKo: string) => void;
  readonly onAssignRecommendedToSlot?: (params: {
    readonly candidate: WeeklyGroupRecommendedSequenceCandidate;
    readonly slot: WeeklyScheduledGroupOccurrenceSlot;
    readonly entry: WeeklyScheduledGroupChainReportEntry;
  }) => void;
  readonly onAssignRecommendedToRemainingSlots?: (params: {
    readonly candidate: WeeklyGroupRecommendedSequenceCandidate;
    readonly remainingSlots: readonly WeeklyScheduledGroupOccurrenceSlot[];
    readonly entry: WeeklyScheduledGroupChainReportEntry;
  }) => { readonly assignedCount: number; readonly statusKo: string } | void;
  readonly onOpenRecommendedInWorkbench?: (params: {
    readonly candidate: WeeklyGroupRecommendedSequenceCandidate;
    readonly entry: WeeklyScheduledGroupChainReportEntry;
  }) => void;
  readonly onRehearseRecommended3D?: (params: {
    readonly candidate: WeeklyGroupRecommendedSequenceCandidate;
    readonly entry: WeeklyScheduledGroupChainReportEntry;
  }) => void;
  readonly onGenerateCompensatingFiftyMinDraft?: (params: {
    readonly entry: WeeklyScheduledGroupChainReportEntry;
    readonly compensationTarget: 'posterior' | 'anterior';
  }) => void;
  readonly onGenerateSaveAndAssignCompensatingFiftyMin?: (params: {
    readonly entry: WeeklyScheduledGroupChainReportEntry;
    readonly compensationTarget: 'posterior' | 'anterior';
    readonly remainingSlots: readonly WeeklyScheduledGroupOccurrenceSlot[];
  }) => {
    readonly savedSequenceId: string;
    readonly assignedCount: number;
    readonly statusKo: string;
  } | void;
  readonly onPrefetchSequenceSteps?: (sequenceId: string) => void;
}

export const ScheduleWeeklyGroupDetailPanel: React.FC<ScheduleWeeklyGroupDetailPanelProps> = ({
  entries,
  weekRangeLabelKo,
  referenceToday,
  referenceTodayMinute = 0,
  selectedGroupKey,
  recommendationsByGroupKey,
  onSelectGroupKey,
  onJumpToOccurrence,
  onCopySummaryReport,
  onAssignRecommendedToSlot,
  onAssignRecommendedToRemainingSlots,
  onOpenRecommendedInWorkbench,
  onRehearseRecommended3D,
  onGenerateCompensatingFiftyMinDraft,
  onGenerateSaveAndAssignCompensatingFiftyMin,
  onPrefetchSequenceSteps,
}) => {
  const [internalGroupKey, setInternalGroupKey] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [reportPreviewOpen, setReportPreviewOpen] = useState<boolean>(false);
  const [copiedSnapshot, setCopiedSnapshot] = useState<{
    readonly reportText: string;
    readonly statusKo: string;
  } | null>(null);
  const [batchAssignFeedback, setBatchAssignFeedback] = useState<{
    readonly groupKey: string;
    readonly sequenceId: string;
    readonly statusKo: string;
  } | null>(null);

  const effectiveKey = selectedGroupKey ?? internalGroupKey;
  const activeEntry =
    entries.find((entry) => entry.groupKey === effectiveKey) ?? entries[0] ?? null;

  const summaryReportText = activeEntry?.summaryReportKo ?? '';
  const activeGroupLabelKo = activeEntry?.groupLabelKo ?? '';
  const copiedReport =
    Boolean(summaryReportText) && copiedSnapshot?.reportText === summaryReportText;
  const copyStatusMessageKo = copiedReport ? copiedSnapshot?.statusKo ?? null : null;

  const remainingSlots = useMemo(
    () =>
      activeEntry
        ? filterRemainingWeeklyOccurrenceSlots(
            activeEntry.occurrences,
            referenceToday,
            referenceTodayMinute,
          )
        : [],
    [activeEntry, referenceToday, referenceTodayMinute],
  );

  const handleSelectGroup = useCallback(
    (nextKey: string) => {
      setInternalGroupKey(nextKey);
      setIsExpanded(true);
      onSelectGroupKey?.(nextKey);
    },
    [onSelectGroupKey],
  );

  const handleCopyFourWeekReport = useCallback(async () => {
    if (!activeEntry) return;
    let wroteClipboard = false;
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      try {
        await navigator.clipboard.writeText(activeEntry.summaryReportKo);
        wroteClipboard = true;
      } catch {
        wroteClipboard = false;
      }
    }
    if (!wroteClipboard) {
      setIsExpanded(true);
      setReportPreviewOpen(true);
    }
    setCopiedSnapshot({
      reportText: activeEntry.summaryReportKo,
      statusKo: wroteClipboard
        ? `'${activeEntry.groupLabelKo}' 최근 4주 체인 밸런스·전환 효율 요약 리포트를 클립보드에 복사했습니다.`
        : `'${activeEntry.groupLabelKo}' 최근 4주 요약 리포트를 아래 미리보기에 펼쳤습니다. 직접 선택해 복사할 수 있습니다.`,
    });
    onCopySummaryReport?.(activeEntry.summaryReportKo, activeEntry.groupLabelKo);
  }, [activeEntry, onCopySummaryReport]);

  if (!activeEntry || entries.length === 0) return null;

  const { trend } = activeEntry;
  const hasHistory =
    trend.totalSessionsInWindow > 0 &&
    trend.overallAnteriorPct !== null &&
    trend.overallPosteriorPct !== null &&
    trend.overallEfficiencyScore !== null;

  const chainFocusState: 'posterior-needed' | 'anterior-needed' | 'balanced' =
    !hasHistory
      ? 'balanced'
      : (trend.overallAnteriorPct ?? 50) >= 62
        ? 'posterior-needed'
        : (trend.overallPosteriorPct ?? 50) >= 62
          ? 'anterior-needed'
          : 'balanced';

  const compensationTarget: 'posterior' | 'anterior' =
    chainFocusState === 'anterior-needed' ? 'anterior' : 'posterior';

  const chainStatusLabelKo = !hasHistory
    ? '최근 4주 완료 기록 대기'
    : chainFocusState === 'posterior-needed'
      ? '전면 우세 · 후면 보강 권장'
      : chainFocusState === 'anterior-needed'
        ? '후면 우세 · 전면 보강 권장'
        : '전·후면 균형 안정';

  const efficiencyDeltaLabelKo =
    trend.efficiencyDeltaPt === null
      ? null
      : trend.efficiencyDeltaPt > 0
        ? `+${trend.efficiencyDeltaPt}점 향상`
        : trend.efficiencyDeltaPt < 0
          ? `${trend.efficiencyDeltaPt}점 변화`
          : '0점 유지';

  const activeRecommendations =
    recommendationsByGroupKey?.get(activeEntry.groupKey) ?? [];
  const primarySlot = remainingSlots[0] ?? activeEntry.occurrences[0] ?? null;
  const activeBatchFeedbackKo =
    batchAssignFeedback?.groupKey === activeEntry.groupKey
      ? batchAssignFeedback.statusKo
      : null;

  return (
    <section
      data-testid="schedule-weekly-group-detail-panel"
      aria-label="주간 반별 상세 패널"
      style={{
        background: '#FAF8F3',
        border: '1px solid rgba(30, 70, 54, 0.14)',
        borderRadius: '14px',
        padding: '13px 15px',
        marginBottom: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px 12px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: '#1E4636',
              wordBreak: 'keep-all',
            }}
          >
            주간 반별 상세 · 최근 4주 체인 균형 & 전환 효율 ({weekRangeLabelKo} · {entries.length}개 반)
          </span>
          <strong
            style={{
              fontSize: '0.92rem',
              fontWeight: 600,
              color: '#1E2420',
              wordBreak: 'keep-all',
            }}
          >
            {activeGroupLabelKo} · {activeEntry.scheduleSummaryKo}
          </strong>
        </div>

        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <button
            type="button"
            data-testid="schedule-weekly-group-copy-report-btn"
            aria-label={`${activeGroupLabelKo} 최근 4주 체인 균형·전환 효율 요약 리포트 복사`}
            onClick={() => void handleCopyFourWeekReport()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.78rem',
              fontWeight: 600,
              padding: '6px 11px',
              borderRadius: '8px',
              border: copiedReport
                ? '1px solid rgba(30, 70, 54, 0.42)'
                : '1px solid rgba(30, 70, 54, 0.24)',
              background: copiedReport ? '#1E4636' : '#FFFFFF',
              color: copiedReport ? '#FAF8F3' : '#1E4636',
              cursor: 'pointer',
              wordBreak: 'keep-all',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {copiedReport ? (
              <Check size={13} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{copiedReport ? '4주 요약 리포트 복사됨' : '4주 요약 리포트 복사'}</span>
          </button>

          <button
            type="button"
            data-testid="schedule-weekly-group-toggle-btn"
            aria-expanded={isExpanded}
            aria-label={isExpanded ? '주간 반별 상세 접기' : '주간 반별 상세 펼치기'}
            onClick={() => setIsExpanded((prev) => !prev)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              fontSize: '0.76rem',
              fontWeight: 500,
              padding: '6px 9px',
              borderRadius: '8px',
              border: '1px solid rgba(30, 70, 54, 0.16)',
              background: 'transparent',
              color: '#4B554E',
              cursor: 'pointer',
              wordBreak: 'keep-all',
            }}
          >
            {isExpanded ? (
              <>
                <span>상세 접기</span>
                <ChevronUp size={13} aria-hidden="true" />
              </>
            ) : (
              <>
                <span>상세 펼치기</span>
                <ChevronDown size={13} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      {copyStatusMessageKo && (
        <p
          role="status"
          aria-live="polite"
          data-testid="schedule-weekly-group-copy-report-status"
          style={{
            margin: 0,
            padding: '7px 11px',
            borderRadius: '8px',
            background: '#EEF3ED',
            border: '1px solid rgba(30, 70, 54, 0.22)',
            color: '#1E4636',
            fontSize: '0.78rem',
            fontWeight: 600,
            lineHeight: 1.45,
            wordBreak: 'keep-all',
          }}
        >
          {copyStatusMessageKo}
        </p>
      )}

      <div
        role="tablist"
        aria-label="주간 반별 선택"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '6px',
        }}
      >
        {entries.map((entry) => {
          const isSelected = entry.groupKey === activeEntry.groupKey;
          const entryHasHistory =
            entry.trend.totalSessionsInWindow > 0 &&
            entry.trend.overallAnteriorPct !== null &&
            entry.trend.overallPosteriorPct !== null &&
            entry.trend.overallEfficiencyScore !== null;
          return (
            <button
              key={entry.groupKey}
              type="button"
              role="tab"
              aria-selected={isSelected}
              data-testid={`schedule-weekly-group-tab-${entry.groupKey}`}
              onClick={() => handleSelectGroup(entry.groupKey)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 10px',
                borderRadius: '8px',
                border: isSelected
                  ? '1px solid rgba(30, 70, 54, 0.42)'
                  : '1px solid rgba(30, 70, 54, 0.16)',
                background: isSelected ? '#EEF3ED' : '#FFFFFF',
                color: isSelected ? '#1E4636' : '#3C4740',
                fontSize: '0.78rem',
                fontWeight: isSelected ? 600 : 500,
                cursor: 'pointer',
                wordBreak: 'keep-all',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <span>{entry.groupLabelKo}</span>
              <span
                style={{
                  fontSize: '0.75rem',
                  color: isSelected ? '#1E4636' : '#6A716A',
                }}
              >
                {entryHasHistory
                  ? `${entry.trend.overallAnteriorPct}:${entry.trend.overallPosteriorPct} · ${entry.trend.overallEfficiencyScore}점`
                  : `예정 ${entry.weeklyScheduledCount}회`}
              </span>
            </button>
          );
        })}
      </div>

      {isExpanded && (
        <div
          data-testid="schedule-weekly-group-active-card"
          data-group-key={activeEntry.groupKey}
          style={{
            background: '#FFFFFF',
            border: '1px solid rgba(30, 70, 54, 0.12)',
            borderRadius: '11px',
            padding: '11px 13px',
            display: 'flex',
            flexDirection: 'column',
            gap: '9px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '6px' }}>
              <span
                data-testid="schedule-weekly-group-chain-badge"
                data-anterior-pct={
                  hasHistory ? String(trend.overallAnteriorPct) : undefined
                }
                data-posterior-pct={
                  hasHistory ? String(trend.overallPosteriorPct) : undefined
                }
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.77rem',
                  fontWeight: 600,
                  padding: '4px 9px',
                  borderRadius: '7px',
                  background:
                    chainFocusState === 'balanced' ? '#EEF3ED' : '#F6EAE4',
                  color: chainFocusState === 'balanced' ? '#1E4636' : '#9C4A32',
                  wordBreak: 'keep-all',
                }}
              >
                {hasHistory
                  ? `4주 평균 전·후면 ${trend.overallAnteriorPct}:${trend.overallPosteriorPct} · ${chainStatusLabelKo}`
                  : chainStatusLabelKo}
              </span>

              <span
                data-testid="schedule-weekly-group-efficiency-badge"
                data-efficiency-score={
                  hasHistory ? String(trend.overallEfficiencyScore) : undefined
                }
                data-total-sessions={String(trend.totalSessionsInWindow)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.77rem',
                  fontWeight: 600,
                  padding: '4px 9px',
                  borderRadius: '7px',
                  background:
                    hasHistory && (trend.overallEfficiencyScore ?? 0) >= 85
                      ? '#EEF3ED'
                      : '#F4F1EA',
                  color:
                    hasHistory && (trend.overallEfficiencyScore ?? 0) >= 85
                      ? '#1E4636'
                      : '#4D554F',
                  wordBreak: 'keep-all',
                }}
              >
                {hasHistory
                  ? `4주 평균 전환 효율 ${trend.overallEfficiencyScore}점${efficiencyDeltaLabelKo ? ` (${efficiencyDeltaLabelKo})` : ''} · 완료 ${trend.totalSessionsInWindow}회`
                  : '완료 수업 후 기구·스프링 전환 효율 자동 집계'}
              </span>
            </div>

            {onJumpToOccurrence && activeEntry.occurrences.length > 0 && (
              <div
                style={{
                  display: 'inline-flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                {activeEntry.occurrences.slice(0, 4).map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    data-testid={`schedule-weekly-group-slot-${slot.id}`}
                    data-assigned-chain-ratio={slot.assignedChainRatioKo}
                    title={
                      slot.assignedSequenceTitle
                        ? `${slot.assignedSequenceTitle}${slot.assignedChainRatioKo ? ` (전·후면 ${slot.assignedChainRatioKo})` : ''}`
                        : '해당 수업 카드로 이동'
                    }
                    onClick={() =>
                      onJumpToOccurrence({ id: slot.id, date: slot.date })
                    }
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: slot.assignedChainRatioKo ? 600 : 500,
                      padding: '3px 8px',
                      borderRadius: '6px',
                      border: slot.assignedChainRatioKo
                        ? '1px solid rgba(30, 70, 54, 0.28)'
                        : '1px solid rgba(30, 70, 54, 0.16)',
                      background: slot.assignedChainRatioKo ? '#EEF3ED' : '#FAF8F3',
                      color: '#1E4636',
                      cursor: 'pointer',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {slot.weekdayLabelKo ? `${slot.weekdayLabelKo} ` : ''}
                    {slot.startTime}{' '}
                    {slot.assignedChainRatioKo
                      ? `· 배정 ${slot.assignedChainRatioKo}`
                      : '회차 보기'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {hasHistory && (
            <>
              <div
                aria-hidden="true"
                style={{
                  display: 'flex',
                  width: '100%',
                  height: '7px',
                  borderRadius: '999px',
                  overflow: 'hidden',
                  background: '#E8E4DA',
                }}
              >
                <span
                  style={{
                    width: `${trend.overallAnteriorPct}%`,
                    background: '#9C4A32',
                  }}
                />
                <span
                  style={{
                    width: `${trend.overallPosteriorPct}%`,
                    background: '#1E4636',
                  }}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                  gap: '6px',
                }}
              >
                {trend.buckets.map((bucket) => (
                  <div
                    key={bucket.weekKey}
                    data-testid={`schedule-weekly-group-bucket-${bucket.weekKey}`}
                    style={{
                      padding: '6px 8px',
                      borderRadius: '7px',
                      background: '#FAF8F3',
                      border: '1px solid rgba(30, 70, 54, 0.1)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                    }}
                  >
                    <span style={{ fontSize: '0.75rem', color: '#5E665F', fontWeight: 500 }}>
                      {bucket.weekLabelKo} ({bucket.dateRangeLabelKo})
                    </span>
                    <strong style={{ fontSize: '0.77rem', color: '#1E2420', fontWeight: 600 }}>
                      {bucket.sessionCount > 0 &&
                      bucket.avgAnteriorPct !== null &&
                      bucket.avgPosteriorPct !== null &&
                      bucket.avgTransitionEfficiencyScore !== null
                        ? `${bucket.avgAnteriorPct}:${bucket.avgPosteriorPct} · ${bucket.avgTransitionEfficiencyScore}점`
                        : '기록 없음'}
                    </strong>
                  </div>
                ))}
              </div>
            </>
          )}

          {chainFocusState !== 'balanced' && (
            <div
              data-testid="schedule-weekly-group-recommendations"
              data-compensation-target={compensationTarget}
              style={{
                background: '#FAF8F3',
                border: '1px solid rgba(156, 74, 50, 0.22)',
                borderRadius: '10px',
                padding: '10px 11px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: '#9C4A32',
                    wordBreak: 'keep-all',
                  }}
                >
                  <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {chainFocusState === 'posterior-needed'
                      ? '4주 전면 우세 보완 추천 저장 시퀀스 (후면 신전·둔근 적합도 순)'
                      : '4주 후면 우세 보완 추천 저장 시퀀스 (전면 심부 코어 적합도 순)'}
                  </span>
                </span>
                <span style={{ fontSize: '0.75rem', color: '#5E665F', fontWeight: 500 }}>
                  이번 주 남은 예정 {remainingSlots.length}회 · 보완 적합도 정렬
                </span>
              </div>

              {activeBatchFeedbackKo && (
                <p
                  role="status"
                  aria-live="polite"
                  data-testid="schedule-weekly-group-batch-assign-status"
                  style={{
                    margin: 0,
                    padding: '6px 10px',
                    borderRadius: '7px',
                    background: '#EEF3ED',
                    border: '1px solid rgba(30, 70, 54, 0.22)',
                    color: '#1E4636',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    lineHeight: 1.42,
                    wordBreak: 'keep-all',
                  }}
                >
                  {activeBatchFeedbackKo}
                </p>
              )}

              {activeRecommendations.length > 0 ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '7px',
                  }}
                >
                  {activeRecommendations.map((rec) => {
                    const apparatusKo =
                      rec.apparatus === 'mixed'
                        ? '복합 기구'
                        : APPARATUS_LABELS[rec.apparatus]?.ko ?? rec.apparatus;
                    const triggerPrefetch = () =>
                      onPrefetchSequenceSteps?.(rec.sequenceId);
                    const isBatchAssigned =
                      batchAssignFeedback?.groupKey === activeEntry.groupKey &&
                      batchAssignFeedback.sequenceId === rec.sequenceId;
                    return (
                      <div
                        key={rec.sequenceId}
                        data-testid={`schedule-weekly-group-rec-card-${rec.sequenceId}`}
                        data-fit-score={String(rec.fit.fitScore)}
                        data-fit-grade={rec.fit.fitGrade}
                        data-compensation-target={rec.compensationTarget}
                        onPointerEnter={triggerPrefetch}
                        style={{
                          background: '#FFFFFF',
                          border:
                            rec.fit.fitGrade === 'optimal'
                              ? '1px solid rgba(30, 70, 54, 0.28)'
                              : '1px solid rgba(30, 70, 54, 0.14)',
                          borderRadius: '9px',
                          padding: '9px 11px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px 12px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '3px',
                            minWidth: 0,
                            flex: '1 1 240px',
                          }}
                        >
                          <div
                            style={{
                              display: 'inline-flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <strong
                              style={{
                                fontSize: '0.84rem',
                                fontWeight: 600,
                                color: '#1E2420',
                                wordBreak: 'keep-all',
                              }}
                            >
                              {rec.title}
                            </strong>
                            <span
                              data-testid={`schedule-weekly-group-rec-fit-badge-${rec.sequenceId}`}
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                padding: '2px 7px',
                                borderRadius: '6px',
                                background:
                                  rec.fit.fitGrade === 'optimal' ? '#EEF3ED' : '#F6EAE4',
                                color:
                                  rec.fit.fitGrade === 'optimal' ? '#1E4636' : '#9C4A32',
                              }}
                            >
                              {rec.fit.fitBadgeKo}
                            </span>
                            <span
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 500,
                                padding: '2px 7px',
                                borderRadius: '6px',
                                background: '#F4F1EA',
                                color: '#4B554E',
                              }}
                            >
                              {rec.projectedFourWeekBlendedRatioKo}
                            </span>
                          </div>
                          <span
                            style={{
                              fontSize: '0.76rem',
                              color: '#4B554E',
                              lineHeight: 1.4,
                              wordBreak: 'keep-all',
                            }}
                          >
                            {apparatusKo} · Lv {rec.level} · {rec.targetMinutes}분 ({rec.moveCount}개 동작) · {rec.headlineReasonKo}
                          </span>
                        </div>

                        <div
                          style={{
                            display: 'inline-flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          {remainingSlots.length > 0 &&
                            onAssignRecommendedToRemainingSlots && (
                              <button
                                type="button"
                                data-testid={`schedule-weekly-group-rec-assign-all-remaining-${rec.sequenceId}`}
                                data-remaining-count={String(remainingSlots.length)}
                                aria-label={`${rec.title} 시퀀스를 ${activeGroupLabelKo} 이번 주 남은 예정 ${remainingSlots.length}회 전체에 일괄 배정`}
                                onClick={() => {
                                  const res = onAssignRecommendedToRemainingSlots({
                                    candidate: rec,
                                    remainingSlots,
                                    entry: activeEntry,
                                  });
                                  if (res && res.statusKo) {
                                    setBatchAssignFeedback({
                                      groupKey: activeEntry.groupKey,
                                      sequenceId: rec.sequenceId,
                                      statusKo: res.statusKo,
                                    });
                                  }
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  padding: '5px 9px',
                                  borderRadius: '7px',
                                  border: '1px solid rgba(30, 70, 54, 0.36)',
                                  background: '#1E4636',
                                  color: '#FAF8F3',
                                  cursor: 'pointer',
                                  wordBreak: 'keep-all',
                                  fontVariantNumeric: 'tabular-nums',
                                }}
                              >
                                {isBatchAssigned ? (
                                  <Check size={13} aria-hidden="true" />
                                ) : (
                                  <CalendarCheck2 size={13} aria-hidden="true" />
                                )}
                                <span>
                                  {isBatchAssigned
                                    ? `남은 ${remainingSlots.length}회 일괄 배정됨`
                                    : `이번 주 남은 ${remainingSlots.length}회 일괄 배정`}
                                </span>
                              </button>
                            )}

                          {primarySlot && onAssignRecommendedToSlot && (
                            <button
                              type="button"
                              data-testid={`schedule-weekly-group-rec-assign-${rec.sequenceId}`}
                              aria-label={`${rec.title} 시퀀스를 ${activeGroupLabelKo} 다음 예정 회차에 연결`}
                              onClick={() =>
                                onAssignRecommendedToSlot({
                                  candidate: rec,
                                  slot: primarySlot,
                                  entry: activeEntry,
                                })
                              }
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                padding: '5px 9px',
                                borderRadius: '7px',
                                border: '1px solid rgba(30, 70, 54, 0.24)',
                                background: '#EEF3ED',
                                color: '#1E4636',
                                cursor: 'pointer',
                                wordBreak: 'keep-all',
                              }}
                            >
                              <span>
                                {primarySlot.weekdayLabelKo
                                  ? `${primarySlot.weekdayLabelKo} `
                                  : ''}
                                {primarySlot.startTime} 회차 연결
                              </span>
                            </button>
                          )}

                          {onOpenRecommendedInWorkbench && (
                            <button
                              type="button"
                              data-testid={`schedule-weekly-group-rec-workbench-${rec.sequenceId}`}
                              aria-label={`${rec.title} 워크벤치에서 열기`}
                              onClick={() =>
                                onOpenRecommendedInWorkbench({
                                  candidate: rec,
                                  entry: activeEntry,
                                })
                              }
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                padding: '5px 9px',
                                borderRadius: '7px',
                                border: '1px solid rgba(30, 70, 54, 0.22)',
                                background: '#FAF8F3',
                                color: '#1E4636',
                                cursor: 'pointer',
                                wordBreak: 'keep-all',
                              }}
                            >
                              <span>워크벤치 열기</span>
                              <ArrowRight size={13} aria-hidden="true" />
                            </button>
                          )}

                          {onRehearseRecommended3D && (
                            <button
                              type="button"
                              data-testid={`schedule-weekly-group-rec-rehearse-${rec.sequenceId}`}
                              aria-label={`${rec.title} 3D 연속 리허설`}
                              onPointerEnter={triggerPrefetch}
                              onFocus={triggerPrefetch}
                              onClick={() =>
                                onRehearseRecommended3D({
                                  candidate: rec,
                                  entry: activeEntry,
                                })
                              }
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '0.75rem',
                                fontWeight: 500,
                                padding: '5px 9px',
                                borderRadius: '7px',
                                border: '1px solid rgba(30, 70, 54, 0.18)',
                                background: '#FFFFFF',
                                color: '#1E4636',
                                cursor: 'pointer',
                                wordBreak: 'keep-all',
                              }}
                            >
                              <Orbit size={13} aria-hidden="true" />
                              <span>3D 리허설</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {(onGenerateCompensatingFiftyMinDraft ||
                    (remainingSlots.length > 0 &&
                      onGenerateSaveAndAssignCompensatingFiftyMin)) && (
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'flex-end',
                        gap: '6px',
                        paddingTop: '2px',
                      }}
                    >
                      {remainingSlots.length > 0 &&
                        onGenerateSaveAndAssignCompensatingFiftyMin && (
                          <button
                            type="button"
                            data-testid="schedule-weekly-group-generate-save-assign-btn"
                            data-remaining-count={String(remainingSlots.length)}
                            aria-label={`${activeGroupLabelKo} 맞춤 50분 ${compensationTarget === 'posterior' ? '후면 보완' : '전면 코어 보완'} 시퀀스 생성·보관함 저장 및 이번 주 남은 ${remainingSlots.length}회 일괄 배정`}
                            onClick={() => {
                              const res = onGenerateSaveAndAssignCompensatingFiftyMin({
                                entry: activeEntry,
                                compensationTarget,
                                remainingSlots,
                              });
                              if (res && res.statusKo) {
                                setBatchAssignFeedback({
                                  groupKey: activeEntry.groupKey,
                                  sequenceId: res.savedSequenceId,
                                  statusKo: res.statusKo,
                                });
                              }
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              padding: '5px 10px',
                              borderRadius: '7px',
                              border: '1px solid rgba(30, 70, 54, 0.28)',
                              background: '#EEF3ED',
                              color: '#1E4636',
                              cursor: 'pointer',
                              wordBreak: 'keep-all',
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            <BookmarkPlus size={13} aria-hidden="true" />
                            <span>
                              새 50분 보완 생성 · 저장 + 남은 {remainingSlots.length}회 일괄 배정
                            </span>
                          </button>
                        )}
                      {onGenerateCompensatingFiftyMinDraft && (
                        <button
                          type="button"
                          data-testid="schedule-weekly-group-generate-compensating-draft-btn"
                          aria-label={`${activeGroupLabelKo} 맞춤 50분 ${compensationTarget === 'posterior' ? '후면 보완' : '전면 코어 보완'} 시퀀스 초안 자동 생성 후 워크벤치 열기`}
                          onClick={() =>
                            onGenerateCompensatingFiftyMinDraft({
                              entry: activeEntry,
                              compensationTarget,
                            })
                          }
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            padding: '5px 10px',
                            borderRadius: '7px',
                            border: '1px solid rgba(30, 70, 54, 0.22)',
                            background: '#FFFFFF',
                            color: '#1E4636',
                            cursor: 'pointer',
                            wordBreak: 'keep-all',
                          }}
                        >
                          <Wand2 size={13} aria-hidden="true" />
                          <span>
                            새 50분{' '}
                            {compensationTarget === 'posterior'
                              ? '후면 보완'
                              : '전면 코어 보완'}{' '}
                            초안 자동 생성 → 워크벤치
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div
                  data-testid="schedule-weekly-group-rec-empty"
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px 12px',
                    background: '#FFFFFF',
                    border: '1px solid rgba(156, 74, 50, 0.18)',
                    borderRadius: '9px',
                    padding: '9px 11px',
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.76rem',
                      color: '#4B554E',
                      lineHeight: 1.45,
                      flex: '1 1 240px',
                      wordBreak: 'keep-all',
                    }}
                  >
                    보관함에 이 반의 부족 체인(
                    {compensationTarget === 'posterior'
                      ? '후면 신전·둔근'
                      : '전면 심부 코어'}
                    )을 보완할 적합한 저장 시퀀스가 없습니다. 부족 체인 비중과 동일 스프링 흐름을 맞춘 50분 초안을 바로 생성해 보관함 저장·일괄 배정하거나 워크벤치에서 확인해 보세요.
                  </p>
                  <div
                    style={{
                      display: 'inline-flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    {remainingSlots.length > 0 &&
                      onGenerateSaveAndAssignCompensatingFiftyMin && (
                        <button
                          type="button"
                          data-testid="schedule-weekly-group-generate-save-assign-btn"
                          data-remaining-count={String(remainingSlots.length)}
                          aria-label={`${activeGroupLabelKo} 맞춤 50분 ${compensationTarget === 'posterior' ? '후면 보완' : '전면 코어 보완'} 시퀀스 생성·보관함 저장 및 이번 주 남은 ${remainingSlots.length}회 일괄 배정`}
                          onClick={() => {
                            const res = onGenerateSaveAndAssignCompensatingFiftyMin({
                              entry: activeEntry,
                              compensationTarget,
                              remainingSlots,
                            });
                            if (res && res.statusKo) {
                              setBatchAssignFeedback({
                                groupKey: activeEntry.groupKey,
                                sequenceId: res.savedSequenceId,
                                statusKo: res.statusKo,
                              });
                            }
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '0.77rem',
                            fontWeight: 600,
                            padding: '7px 12px',
                            borderRadius: '8px',
                            border: '1px solid rgba(30, 70, 54, 0.36)',
                            background: '#1E4636',
                            color: '#FAF8F3',
                            cursor: 'pointer',
                            wordBreak: 'keep-all',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          <BookmarkPlus size={14} aria-hidden="true" />
                          <span>
                            50분 보완 생성 · 보관함 저장 + 남은 {remainingSlots.length}회 일괄 배정
                          </span>
                        </button>
                      )}
                    {onGenerateCompensatingFiftyMinDraft && (
                      <button
                        type="button"
                        data-testid="schedule-weekly-group-generate-compensating-draft-btn"
                        aria-label={`${activeGroupLabelKo} 맞춤 50분 ${compensationTarget === 'posterior' ? '후면 보완' : '전면 코어 보완'} 시퀀스 초안 자동 생성 후 워크벤치 열기`}
                        onClick={() =>
                          onGenerateCompensatingFiftyMinDraft({
                            entry: activeEntry,
                            compensationTarget,
                          })
                        }
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          padding: '7px 11px',
                          borderRadius: '8px',
                          border: '1px solid rgba(30, 70, 54, 0.24)',
                          background: '#FAF8F3',
                          color: '#1E4636',
                          cursor: 'pointer',
                          wordBreak: 'keep-all',
                        }}
                      >
                        <Wand2 size={14} aria-hidden="true" />
                        <span>
                          50분{' '}
                          {compensationTarget === 'posterior'
                            ? '후면 신전·둔근 보완'
                            : '전면 심부 코어 보완'}{' '}
                          초안 자동 생성 → 워크벤치
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <p
            style={{
              margin: 0,
              fontSize: '0.78rem',
              color: '#4B554E',
              lineHeight: 1.45,
              wordBreak: 'keep-all',
            }}
          >
            {trend.trendHeadlineKo}
          </p>

          <details
            data-testid="schedule-weekly-group-report-preview-disclosure"
            open={reportPreviewOpen}
            onToggle={(e) =>
              setReportPreviewOpen((e.currentTarget as HTMLDetailsElement).open)
            }
            style={{
              background: '#FAF8F3',
              border: '1px solid rgba(30, 70, 54, 0.14)',
              borderRadius: '9px',
              padding: '7px 10px',
            }}
          >
            <summary
              style={{
                cursor: 'pointer',
                fontSize: '0.77rem',
                fontWeight: 600,
                color: '#1E4636',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                wordBreak: 'keep-all',
              }}
            >
              <span>4주 체인·전환 효율 요약 리포트 미리보기</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#646B62' }}>
                강사 노트 · 주간 회고 공유용
              </span>
            </summary>
            <pre
              data-testid="schedule-weekly-group-report-preview-text"
              style={{
                margin: '8px 0 2px',
                padding: '9px 11px',
                borderRadius: '7px',
                background: '#FFFFFF',
                border: '1px solid rgba(30, 70, 54, 0.1)',
                fontFamily: 'inherit',
                fontSize: '0.76rem',
                lineHeight: 1.52,
                color: '#2B302C',
                whiteSpace: 'pre-wrap',
                wordBreak: 'keep-all',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {summaryReportText}
            </pre>
          </details>
        </div>
      )}
    </section>
  );
};
