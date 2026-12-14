import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { ArrowUpDown, CalendarCheck2, Check, ChevronDown, Copy, Plus, Sliders, X } from 'lucide-react';
import {
  buildGroupStationWorkbenchRecommendations,
  optimizeGroupStationChainAndSpringOrder,
  type GroupStationJointReorderPlan,
  type GroupWorkbenchSetupBundle,
} from '../utils/groupStationSetupRecommender';
import type { GroupSessionObservationReport } from '../utils/groupSessionSummaryNote';
import { copyTextToClipboardSafe } from '../utils/groupSessionSummaryNote';
import {
  recommendZeroSwitchChainOrUnilateralInsertion,
  type ZeroSwitchChainBalanceRecommendation,
} from '../utils/pilatesKinesiologyIntelligence';
import {
  clearScheduleCarryoverWorkbenchRelay,
  getScheduleCarryoverWorkbenchRelay,
  subscribeScheduleCarryoverWorkbenchRelay,
} from '../utils/sessionChainTransitionAnalytics';
import type { ApparatusType, LayerMode, PilatesExercise, SequenceStep } from '../types/pilates';

export interface GroupStationWorkbenchSetupCardProps {
  readonly customReports?: readonly GroupSessionObservationReport[];
  readonly activeSteps?: readonly SequenceStep[];
  readonly exercisesById?: ReadonlyMap<string, PilatesExercise>;
  readonly candidatePool?: readonly PilatesExercise[];
  readonly preferredApparatus?: ApparatusType;
  readonly onApplyRecommendedLayerToActiveSteps?: (
    dominantLayer: LayerMode,
    oneLineMemoKo: string,
  ) => void;
  readonly onApplyJointChainSpringReorder?: (plan: GroupStationJointReorderPlan) => void;
  readonly onApplyCarryoverChainFill?: (rec: ZeroSwitchChainBalanceRecommendation) => void;
}

export const GroupStationWorkbenchSetupCard: React.FC<GroupStationWorkbenchSetupCardProps> = ({
  customReports,
  activeSteps,
  exercisesById,
  candidatePool,
  preferredApparatus,
  onApplyRecommendedLayerToActiveSteps,
  onApplyJointChainSpringReorder,
  onApplyCarryoverChainFill,
}) => {
  const [feedbackKo, setFeedbackKo] = useState<string | null>(null);
  const scheduleRelay = useSyncExternalStore(
    subscribeScheduleCarryoverWorkbenchRelay,
    getScheduleCarryoverWorkbenchRelay,
    getScheduleCarryoverWorkbenchRelay,
  );

  const bundle: GroupWorkbenchSetupBundle = useMemo(
    () => buildGroupStationWorkbenchRecommendations(customReports),
    [customReports],
  );

  const jointReorderPlan: GroupStationJointReorderPlan | null = useMemo(() => {
    if (!activeSteps || !exercisesById || activeSteps.length < 2) return null;
    return optimizeGroupStationChainAndSpringOrder({
      steps: activeSteps,
      exercisesById,
    });
  }, [activeSteps, exercisesById]);

  const resolvedPool = useMemo(() => {
    if (candidatePool && candidatePool.length > 0) return candidatePool;
    return exercisesById ? [...exercisesById.values()] : [];
  }, [candidatePool, exercisesById]);

  const scheduleRelayFillRec: ZeroSwitchChainBalanceRecommendation | null = useMemo(() => {
    if (!scheduleRelay || !activeSteps || !exercisesById || resolvedPool.length === 0) {
      return null;
    }
    const override =
      scheduleRelay.todayFocusChain === 'posterior'
        ? ('needs-posterior' as const)
        : scheduleRelay.todayFocusChain === 'anterior'
          ? ('needs-anterior' as const)
          : undefined;
    return recommendZeroSwitchChainOrUnilateralInsertion({
      steps: activeSteps,
      exercisesById,
      candidatePool: resolvedPool,
      targetImbalanceOverride: override,
      preferredApparatus,
    });
  }, [activeSteps, exercisesById, preferredApparatus, resolvedPool, scheduleRelay]);

  const carryoverFillRec: ZeroSwitchChainBalanceRecommendation | null = useMemo(() => {
    if (!bundle.carryoverDeficitChain || !activeSteps || !exercisesById || resolvedPool.length === 0) {
      return null;
    }
    return recommendZeroSwitchChainOrUnilateralInsertion({
      steps: activeSteps,
      exercisesById,
      candidatePool: resolvedPool,
      targetImbalanceOverride:
        bundle.carryoverDeficitChain === 'posterior' ? 'needs-posterior' : 'needs-anterior',
      preferredApparatus,
    });
  }, [activeSteps, bundle.carryoverDeficitChain, exercisesById, preferredApparatus, resolvedPool]);

  const dominantLayer: LayerMode = useMemo(() => {
    const counts: Record<LayerMode, number> = { easy: 0, standard: 0, hard: 0 };
    for (const st of bundle.stations) {
      counts[st.recommendedLayer] += 1;
    }
    if (counts.easy >= 2) return 'easy';
    if (counts.hard >= 2 && counts.easy === 0) return 'hard';
    return 'standard';
  }, [bundle.stations]);

  const handleCopyMemo = async () => {
    await copyTextToClipboardSafe(bundle.oneLineStepMemoKo);
    setFeedbackKo('1번~4번 기구별 추천 레이어·스프링 메모를 복사했습니다.');
  };

  const handleApplyToSteps = () => {
    onApplyRecommendedLayerToActiveSteps?.(dominantLayer, bundle.oneLineStepMemoKo);
    setFeedbackKo(`첫 본운동 단계에 기구별 추천 메모(${dominantLayer})를 반영했습니다.`);
  };

  const handleApplyJointReorder = () => {
    if (!jointReorderPlan || !jointReorderPlan.canOptimize) return;
    onApplyJointChainSpringReorder?.(jointReorderPlan);
    setFeedbackKo(
      `그룹 스테이션 동시 재배치 완료 (${jointReorderPlan.improvementHintKo} · 균형 ${jointReorderPlan.afterJointScore}점).`,
    );
  };

  const handleApplyCarryoverFill = () => {
    if (!carryoverFillRec || !onApplyCarryoverChainFill) return;
    onApplyCarryoverChainFill(carryoverFillRec);
    setFeedbackKo(
      `직전 수업 부족 ${carryoverFillRec.focusLabelKo} 보완 동작 ‘${carryoverFillRec.exercise.nameKo}’을(를) 스프링 전환 증가 없이(+0회) 현재 수업안에 추가했습니다.`,
    );
  };

  const handleApplyScheduleRelayFill = () => {
    if (!scheduleRelayFillRec || !onApplyCarryoverChainFill || !scheduleRelay) return;
    onApplyCarryoverChainFill(scheduleRelayFillRec);
    setFeedbackKo(
      `일정 이월 보완 완료 · ‘${scheduleRelay.classTitle}’ 수업안에 ${scheduleRelayFillRec.focusLabelKo} 동작 ‘${scheduleRelayFillRec.exercise.nameKo}’을(를) 스프링 전환 증가 없이(+0회) 채워 넣었습니다.`,
    );
    clearScheduleCarryoverWorkbenchRelay();
  };

  const hasObservedHistory = Boolean(
    scheduleRelay ||
      bundle.overallAvgBalanceScore !== null ||
      bundle.latestChainRatioLabelKo ||
      jointReorderPlan?.canOptimize,
  );
  const [detailsOpen, setDetailsOpen] = useState(hasObservedHistory);
  const isExpanded = hasObservedHistory || detailsOpen;

  return (
    <section
      className="pf-station-setup-details"
      data-testid="group-station-workbench-setup-card"
      aria-label="1번부터 4번 기구별 맞춤 레이어 및 소도구 세팅 추천"
    >
      <details
        open={isExpanded}
        onToggle={(event) => setDetailsOpen(event.currentTarget.open)}
      >
        <summary>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <Sliders size={15} strokeWidth={1.6} aria-hidden="true" style={{ flexShrink: 0, color: '#1E4636' }} />
            <span>
              1~4번 기구 맞춤 세팅 ·{' '}
              <strong style={{ fontWeight: 600, color: '#1E4636' }}>
                {bundle.overallAvgBalanceScore !== null
                  ? `평균 정렬 ${bundle.overallAvgBalanceScore}점`
                  : '표준 적용'}
              </strong>
            </span>
          </span>
          <ChevronDown size={15} strokeWidth={1.6} aria-hidden="true" style={{ flexShrink: 0 }} />
        </summary>

        <div className="pf-station-setup-details__body">
      {scheduleRelay && (
        <div
          data-testid="workbench-schedule-carryover-relay-banner"
          data-relay-class-id={scheduleRelay.classId}
          data-focus-chain={scheduleRelay.todayFocusChain}
          data-loaded-sequence-title={scheduleRelay.loadedSequenceTitleKo}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '10px 12px',
            borderRadius: '10px',
            background: scheduleRelay.todayFocusChain !== 'balanced' ? '#FDF7F4' : '#EEF3ED',
            border:
              scheduleRelay.todayFocusChain !== 'balanced'
                ? '1px solid rgba(156, 74, 50, 0.32)'
                : '1px solid rgba(30, 70, 54, 0.25)',
            fontVariantNumeric: 'tabular-nums',
            wordBreak: 'keep-all',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <strong
              style={{
                fontSize: '0.84375rem',
                color: scheduleRelay.todayFocusChain !== 'balanced' ? '#9C4A32' : '#1E4636',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <CalendarCheck2 size={15} strokeWidth={1.7} aria-hidden="true" />
              <span>
                일정 이월 연결 · {scheduleRelay.classTitle} ({scheduleRelay.matchedGroupName})
              </span>
            </strong>
            <span style={{ fontSize: '0.78125rem', color: '#3F3A32', fontWeight: 500 }}>
              {scheduleRelay.badgeLabelKo} · 직전 전환 효율 {scheduleRelay.priorEfficiencyScore}점 ·
              불러온 시퀀스 ‘{scheduleRelay.loadedSequenceTitleKo}’
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
            {scheduleRelayFillRec && onApplyCarryoverChainFill ? (
              <button
                type="button"
                className="pf-atelier-btn-primary"
                data-testid="workbench-schedule-carryover-apply-btn"
                data-target-chain={scheduleRelay.todayFocusChain}
                data-recommended-exercise-id={scheduleRelayFillRec.exercise.id}
                data-spring-switch-delta={String(
                  scheduleRelayFillRec.afterSpringChanges -
                    scheduleRelayFillRec.beforeSpringChanges,
                )}
                onClick={handleApplyScheduleRelayFill}
                style={{
                  minHeight: '34px',
                  padding: '5px 12px',
                  borderRadius: '999px',
                  background: '#9C4A32',
                  borderColor: '#9C4A32',
                  color: '#FFFFFF',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <Plus
                  size={13}
                  strokeWidth={1.9}
                  aria-hidden="true"
                  style={{ verticalAlign: 'middle', marginRight: '4px' }}
                />
                <span>
                  {scheduleRelayFillRec.focusLabelKo} 1탭 즉시 추가 (+
                  {scheduleRelayFillRec.exercise.nameKo} ·{' '}
                  {scheduleRelayFillRec.matchedSpringLabelKo} · 전환 +0회)
                </span>
              </button>
            ) : (
              <span
                style={{
                  fontSize: '0.78125rem',
                  fontWeight: 600,
                  color: '#1E4636',
                  padding: '4px 9px',
                  borderRadius: '999px',
                  background: '#FFFFFF',
                }}
              >
                현재 수업안 체인 균형 양호
              </span>
            )}
            <button
              type="button"
              className="pf-atelier-btn-secondary"
              data-testid="workbench-schedule-carryover-dismiss-btn"
              aria-label="일정 체인 이월 제안 닫기"
              onClick={() => clearScheduleCarryoverWorkbenchRelay()}
              style={{
                minHeight: '32px',
                padding: '4px 8px',
                borderRadius: '999px',
                fontSize: '0.75rem',
              }}
            >
              <X size={13} strokeWidth={1.7} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div>
          <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#585248' }}>
            <Sliders
              size={13}
              strokeWidth={1.6}
              aria-hidden="true"
              style={{ verticalAlign: 'middle', marginRight: '5px' }}
            />
            그룹 관찰 이력 연동 · 1번~4번 기구 맞춤 세팅
          </span>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1C1B18', marginTop: '2px' }}>
            {bundle.latestSessionLabelKo}
            {bundle.overallAvgBalanceScore !== null
              ? ` · 평균 정렬 ${bundle.overallAvgBalanceScore}점`
              : ''}
          </div>
          {bundle.latestChainRatioLabelKo && (
            <div
              data-testid="group-station-prev-session-chain-carryover"
              data-carryover-deficit-chain={bundle.carryoverDeficitChain ?? 'none'}
              style={{
                marginTop: '6px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.78125rem',
                color: '#9C4A32',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <span>
                직전 수업 집계 · {bundle.latestChainRatioLabelKo}
                {bundle.latestTransitionEfficiencyScore !== null
                  ? ` · 전환 효율 ${bundle.latestTransitionEfficiencyScore}점`
                  : ''}
                {bundle.nextClassCarryoverRecommendationKo
                  ? ` · ${bundle.nextClassCarryoverRecommendationKo}`
                  : ''}
              </span>
              {carryoverFillRec && onApplyCarryoverChainFill && (
                <button
                  type="button"
                  className="pf-atelier-btn-secondary"
                  data-testid="group-station-carryover-fill-btn"
                  data-target-chain={bundle.carryoverDeficitChain ?? ''}
                  data-recommended-exercise-id={carryoverFillRec.exercise.id}
                  data-spring-switch-delta={String(
                    carryoverFillRec.afterSpringChanges - carryoverFillRec.beforeSpringChanges,
                  )}
                  onClick={handleApplyCarryoverFill}
                  style={{
                    minHeight: '30px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    borderColor: 'rgba(156, 74, 50, 0.35)',
                    background: '#F6EAE4',
                    color: '#9C4A32',
                    fontSize: '0.78125rem',
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  <Plus
                    size={13}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    style={{ verticalAlign: 'middle', marginRight: '3px' }}
                  />
                  <span>
                    부족 {carryoverFillRec.focusLabelKo} 1탭 보완 (+
                    {carryoverFillRec.exercise.nameKo} · 전환 +0회)
                  </span>
                </button>
              )}
            </div>
          )}
          {jointReorderPlan && (
            <div
              data-testid="group-station-joint-balance-pill"
              data-can-optimize={String(jointReorderPlan.canOptimize)}
              data-before-switches={String(jointReorderPlan.beforeTotalSwitches)}
              data-after-switches={String(jointReorderPlan.afterTotalSwitches)}
              style={{
                marginTop: '4px',
                fontSize: '0.78125rem',
                color: '#1E4636',
                fontWeight: 500,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              스테이션 흐름 · {jointReorderPlan.summaryBadgeKo} · {jointReorderPlan.improvementHintKo}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {jointReorderPlan?.canOptimize && onApplyJointChainSpringReorder && (
            <button
              type="button"
              className="pf-atelier-btn-secondary"
              data-testid="group-station-joint-reorder-btn"
              data-switch-delta={String(
                jointReorderPlan.beforeTotalSwitches - jointReorderPlan.afterTotalSwitches,
              )}
              data-chain-streak-delta={String(
                jointReorderPlan.beforeChainStreakCount - jointReorderPlan.afterChainStreakCount,
              )}
              data-joint-score-after={String(jointReorderPlan.afterJointScore)}
              style={{
                borderColor: 'rgba(30, 70, 54, 0.34)',
                background: '#EEF3ED',
                color: '#1E4636',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
              onClick={handleApplyJointReorder}
            >
              <ArrowUpDown size={14} strokeWidth={1.7} aria-hidden="true" />
              <span>
                체인·스프링 동시 1탭 재배치 ({jointReorderPlan.beforeTotalSwitches}→
                {jointReorderPlan.afterTotalSwitches}회)
              </span>
            </button>
          )}

          <button
            type="button"
            className="pf-atelier-btn-secondary"
            data-testid="group-station-copy-memo-btn"
            onClick={() => {
              void handleCopyMemo();
            }}
          >
            <Copy size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>세팅 메모 복사</span>
          </button>

          {onApplyRecommendedLayerToActiveSteps && (
            <button
              type="button"
              className="pf-atelier-btn-primary"
              data-testid="group-station-apply-steps-btn"
              onClick={handleApplyToSteps}
            >
              <Check size={14} strokeWidth={1.7} aria-hidden="true" />
              <span>현재 수업안에 세팅 반영</span>
            </button>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '8px',
        }}
      >
        {bundle.stations.map((st) => (
          <div
            key={st.stationId}
            data-testid={`workbench-station-rec-${st.stationId}`}
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              background: '#F8F6F0',
              border: '1px solid rgba(28, 27, 24, 0.08)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: '0.8125rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
              <strong style={{ fontWeight: 600, color: '#1C1B18' }}>{st.stationLabelKo}</strong>
              <span
                style={{
                  fontWeight: 500,
                  color:
                    st.recommendedLayer === 'easy'
                      ? '#9C4A32'
                      : st.recommendedLayer === 'hard'
                        ? '#1E4636'
                        : '#585248',
                }}
              >
                {st.layerBadgeKo}
              </span>
            </div>
            <div style={{ color: '#1C1B18', fontWeight: 500 }}>{st.springHintKo}</div>
            <div style={{ color: '#585248' }}>{st.propSetupKo}</div>
          </div>
        ))}
      </div>

      {feedbackKo && (
        <p
          role="status"
          data-testid="group-station-setup-feedback"
          style={{ margin: 0, fontSize: '0.8125rem', color: '#1E4636', fontWeight: 500 }}
        >
          {feedbackKo}
        </p>
      )}
        </div>
      </details>
    </section>
  );
};
