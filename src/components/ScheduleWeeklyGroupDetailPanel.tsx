import React, { useId, useRef, useState } from 'react';
import { Check, Copy, Orbit, ArrowRight } from 'lucide-react';
import { APPARATUS_LABELS } from '../data/pilatesCatalog';
import { groupComposition, groupSummary } from '../features/classJourney/weeklyGroup';
import { scheduleMinutes } from '../utils/instructorSchedule';
import {
  filterRemainingWeeklyOccurrenceSlots,
  type WeeklyGroupRecommendedSequenceCandidate,
  type WeeklyScheduledGroupChainReportEntry,
  type WeeklyScheduledGroupOccurrenceSlot,
} from '../utils/sessionChainTransitionAnalytics';
import '../features/classJourney/WeeklyGroup.css';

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
  const id = useId();
  const [selected, choose] = useState<string>();
  const [result, setResult] = useState<{ report: string; ok: boolean }>();
  const [batch, setBatch] = useState<{ key: string; status: string; saved?: string }>();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const preview = useRef<HTMLDetailsElement>(null);
  const output = useRef<HTMLTextAreaElement>(null);
  const operation = useRef(0);
  const entry = entries.find((e) => e.groupKey === (selectedGroupKey ?? selected)) ?? entries[0];
  if (!entry) return null;
  const { trend, groupKey, groupLabelKo, occurrences } = entry;
  const summary = groupSummary(entry);
  const composition = groupComposition(entry);
  const compensationTarget = composition?.target;
  const recommendations = recommendationsByGroupKey?.get(groupKey) ?? [];
  const remainingSlots = filterRemainingWeeklyOccurrenceSlots(
    occurrences,
    referenceToday,
    referenceTodayMinute,
  ).filter(
    (slot) =>
      slot.date !== referenceToday || scheduleMinutes(slot.startTime) > referenceTodayMinute,
  );
  const first = remainingSlots.find((slot) => !slot.assignedSequenceTitle) ?? remainingSlots[0];
  const key = JSON.stringify([groupKey, weekRangeLabelKo, remainingSlots.map((s) => s.id)]);
  const currentBatch = batch?.key === key ? batch : undefined;
  const copied = result?.report === summary && result.ok;

  function select(index: number, focus = false) {
    const next = entries[index];
    if (!next) return;
    operation.current++;
    setResult(undefined);
    choose(next.groupKey);
    onSelectGroupKey?.(next.groupKey);
    if (focus) tabs.current[index]?.focus();
  }
  async function copy() {
    const request = ++operation.current;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary);
        ok = true;
      }
    } catch {
      /* Select the full report for manual copying below. */
    }
    if (request !== operation.current || output.current?.value !== summary) return;
    setResult({ report: summary, ok });
    if (ok) {
      onCopySummaryReport?.(summary, groupLabelKo);
    } else {
      if (preview.current) preview.current.open = true;
      output.current.focus();
      output.current.select();
    }
  }

  return (
    <section
      className="class-group-week"
      data-testid="schedule-weekly-group-detail-panel"
      aria-label="이번 주 수업과 반별 기록"
    >
      <div className="group-week-head">
        <span>
          {weekRangeLabelKo} · {entries.length}개 반
        </span>
      </div>
      <div className="group-week-tabs" role="tablist" aria-label="반 선택">
        {entries.map((group, index) => {
          const active = group.groupKey === groupKey;
          return (
            <button
              key={group.groupKey}
              ref={(el) => {
                tabs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              id={id + '-' + index}
              aria-controls={id}
              data-testid={'schedule-weekly-group-tab-' + group.groupKey}
              onClick={() => select(index)}
              onKeyDown={(event) => {
                const choice = {
                  ArrowRight: (index + 1) % entries.length,
                  ArrowLeft: (index + entries.length - 1) % entries.length,
                  Home: 0,
                  End: entries.length - 1,
                }[event.key];
                if (choice !== undefined) {
                  event.preventDefault();
                  select(choice, true);
                }
              }}
            >
              {group.groupLabelKo}
              <span>예정 {group.weeklyScheduledCount}회</span>
            </button>
          );
        })}
      </div>
      <div
        id={id}
        role="tabpanel"
        data-testid="schedule-weekly-group-active-card"
        data-group-key={groupKey}
        aria-labelledby={id + '-' + entries.indexOf(entry)}
      >
        <div className="group-week-times" aria-label="수업 일정 바로가기" role="group">
          {occurrences.map((slot) => (
            <button
              type="button"
              key={slot.id}
              data-testid={'schedule-weekly-group-slot-' + slot.id}
              data-assigned-chain-ratio={slot.assignedChainRatioKo}
              disabled={!onJumpToOccurrence}
              onClick={() => onJumpToOccurrence?.({ id: slot.id, date: slot.date })}
              title={slot.assignedSequenceTitle ?? '일정 보기'}
            >
              <span>
                {slot.weekdayLabelKo} {slot.startTime}
              </span>
              {slot.assignedSequenceTitle && <Check size={14} aria-label="수업안 연결됨" />}
              {slot.assignedChainRatioKo && <small>앞뒤 {slot.assignedChainRatioKo}</small>}
            </button>
          ))}
        </div>
        {composition ? (
          <>
            <div className="group-week-results">
              <div
                data-testid="schedule-weekly-group-chain-badge"
                data-anterior-pct={composition.front}
                data-posterior-pct={composition.back}
              >
                <strong>{composition.title}</strong>
                <span>
                  앞 {composition.front}% · 뒤 {composition.back}%
                </span>
              </div>
              <div
                data-testid="schedule-weekly-group-efficiency-badge"
                data-efficiency-score={composition.efficiency}
                data-total-sessions={trend.totalSessionsInWindow}
              >
                <strong>기구·스프링 전환 {composition.efficiency}점</strong>
                <span>
                  진행 {trend.totalSessionsInWindow}회
                  {trend.efficiencyDeltaPt !== null &&
                    ` · 변화 ${trend.efficiencyDeltaPt > 0 ? '+' : ''}${trend.efficiencyDeltaPt}점`}
                </span>
              </div>
            </div>
            <ol className="group-week-chart" aria-label="주별 앞뒤 동작 비율과 기구 전환 점수">
              {trend.buckets.map((row) => {
                const front = row.avgAnteriorPct;
                return (
                  <li key={row.weekKey} data-testid={'schedule-weekly-group-bucket-' + row.weekKey}>
                    <span title={row.dateRangeLabelKo}>{row.weekLabelKo}</span>
                    {row.sessionCount && front !== null && row.avgPosteriorPct !== null ? (
                      <>
                        <div aria-hidden>
                          <i style={{ width: front + '%' }} />
                        </div>
                        <strong>
                          {front}:{row.avgPosteriorPct}
                        </strong>
                        <span>
                          {row.avgTransitionEfficiencyScore !== null
                            ? row.avgTransitionEfficiencyScore + '점'
                            : '–'}
                        </span>
                      </>
                    ) : (
                      <small>기록 없음</small>
                    )}
                  </li>
                );
              })}
            </ol>
            <p>수업에 기록한 동작과 기구 설정을 기준으로 계산해요.</p>
          </>
        ) : (
          <p>최근 4주간 분석할 수업 기록이 없어요.</p>
        )}
        {compensationTarget && (
          <details
            className="group-week-plans"
            data-testid="schedule-weekly-group-recommendations"
            data-compensation-target={compensationTarget}
          >
            <summary>다음 수업 준비 · {composition.next}</summary>
            {!!remainingSlots.length && (
              <p>시작 전 수업 {remainingSlots.length}회 · 이미 준비를 마친 수업은 그대로 둬요.</p>
            )}
            {!recommendations.length && (
              <p data-testid="schedule-weekly-group-rec-empty">
                저장한 수업 중 맞는 수업이 없어요.
              </p>
            )}
            {recommendations.map((candidate) => {
              const { sequenceId, title, fit } = candidate;
              const prefetch = () => onPrefetchSequenceSteps?.(sequenceId);
              return (
                <details
                  key={sequenceId}
                  data-testid={'schedule-weekly-group-rec-card-' + sequenceId}
                  data-fit-score={fit.fitScore}
                  data-fit-grade={fit.fitGrade}
                  data-compensation-target={candidate.compensationTarget}
                  onPointerEnter={prefetch}
                  onFocus={prefetch}
                >
                  <summary>
                    {title} · {candidate.targetMinutes}분
                  </summary>
                  <p>
                    {candidate.apparatus === 'mixed'
                      ? '복합 기구'
                      : APPARATUS_LABELS[candidate.apparatus].ko}
                    {' · '}Lv {candidate.level} · 동작 {candidate.moveCount}개
                  </p>
                  <p data-testid={'schedule-weekly-group-rec-fit-badge-' + sequenceId}>
                    앞뒤 동작 {fit.candidateChainRatioKo} · 구성 적합도 {fit.fitScore}점
                    <br />이 수업을 더하면 {candidate.projectedFourWeekBlendedRatioKo}
                  </p>
                  <div className="group-week-actions">
                    {first && onAssignRecommendedToSlot && (
                      <button
                        type="button"
                        data-testid={'schedule-weekly-group-rec-assign-' + sequenceId}
                        onClick={() => onAssignRecommendedToSlot({ candidate, slot: first, entry })}
                      >
                        {first.weekdayLabelKo} {first.startTime}에 연결
                      </button>
                    )}
                    {remainingSlots.length > 0 && onAssignRecommendedToRemainingSlots && (
                      <button
                        type="button"
                        data-testid={'schedule-weekly-group-rec-assign-all-remaining-' + sequenceId}
                        data-remaining-count={remainingSlots.length}
                        onClick={() => {
                          const change = onAssignRecommendedToRemainingSlots({
                            candidate,
                            remainingSlots,
                            entry,
                          });
                          if (change) setBatch({ key, status: change.statusKo });
                        }}
                      >
                        남은 {remainingSlots.length}회에 연결
                      </button>
                    )}
                    {onOpenRecommendedInWorkbench && (
                      <button
                        type="button"
                        data-testid={'schedule-weekly-group-rec-workbench-' + sequenceId}
                        onClick={() => onOpenRecommendedInWorkbench({ candidate, entry })}
                      >
                        편집하기 <ArrowRight size={16} aria-hidden />
                      </button>
                    )}
                    {onRehearseRecommended3D && (
                      <button
                        type="button"
                        data-testid={'schedule-weekly-group-rec-rehearse-' + sequenceId}
                        onClick={() => onRehearseRecommended3D({ candidate, entry })}
                      >
                        <Orbit size={16} aria-hidden />
                        3D 리허설
                      </button>
                    )}
                  </div>
                </details>
              );
            })}
            <div className="group-week-actions">
              {onGenerateCompensatingFiftyMinDraft && (
                <button
                  type="button"
                  data-testid="schedule-weekly-group-generate-compensating-draft-btn"
                  onClick={() => onGenerateCompensatingFiftyMinDraft({ entry, compensationTarget })}
                >
                  {composition.next} 중심 50분 초안 열기
                </button>
              )}
              {remainingSlots.length > 0 && onGenerateSaveAndAssignCompensatingFiftyMin && (
                <button
                  type="button"
                  data-testid="schedule-weekly-group-generate-save-assign-btn"
                  data-remaining-count={remainingSlots.length}
                  disabled={!!currentBatch?.saved}
                  onClick={() => {
                    const change = onGenerateSaveAndAssignCompensatingFiftyMin({
                      entry,
                      compensationTarget,
                      remainingSlots,
                    });
                    if (change)
                      setBatch({ key, status: change.statusKo, saved: change.savedSequenceId });
                  }}
                >
                  {currentBatch?.saved
                    ? '50분 수업안 저장됨'
                    : `50분 수업안 저장 후 ${remainingSlots.length}회에 연결`}
                </button>
              )}
            </div>
            {currentBatch && (
              <p role="status" data-testid="schedule-weekly-group-batch-assign-status">
                {currentBatch.status}
              </p>
            )}
          </details>
        )}
        <div className="group-week-footer">
          <button type="button" data-testid="schedule-weekly-group-copy-report-btn" onClick={copy}>
            {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
            {copied ? '4주 기록 복사됨' : '4주 기록 복사'}
          </button>
          {result?.report === summary && (
            <span role="status" data-testid="schedule-weekly-group-copy-report-status">
              {copied ? groupLabelKo + ' 기록을 복사했어요.' : '선택한 내용을 직접 복사하세요.'}
            </span>
          )}
        </div>
        <details
          key={groupKey}
          ref={preview}
          data-testid="schedule-weekly-group-report-preview-disclosure"
        >
          <summary>복사할 내용 확인</summary>
          <textarea
            ref={output}
            rows={8}
            data-testid="schedule-weekly-group-report-preview-text"
            aria-label={groupLabelKo + ' 4주 기록'}
            readOnly
            value={summary}
          />
        </details>
      </div>
    </section>
  );
};
