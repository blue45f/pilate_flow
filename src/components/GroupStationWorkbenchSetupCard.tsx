import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Check, Copy, Plus, Sliders } from 'lucide-react';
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
import type { LayerMode, PilatesExercise, SequenceStep } from '../types/pilates';

export interface GroupStationWorkbenchSetupCardProps {
  readonly customReports?: readonly GroupSessionObservationReport[];
  readonly activeSteps?: readonly SequenceStep[];
  readonly exercisesById?: ReadonlyMap<string, PilatesExercise>;
  readonly candidatePool?: readonly PilatesExercise[];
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
  onApplyRecommendedLayerToActiveSteps,
  onApplyJointChainSpringReorder,
  onApplyCarryoverChainFill,
}) => {
  const [feedbackKo, setFeedbackKo] = useState<string | null>(null);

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

  const carryoverFillRec: ZeroSwitchChainBalanceRecommendation | null = useMemo(() => {
    if (!bundle.carryoverDeficitChain || !activeSteps || !exercisesById) return null;
    const pool =
      candidatePool && candidatePool.length > 0
        ? candidatePool
        : [...exercisesById.values()];
    if (pool.length === 0) return null;
    return recommendZeroSwitchChainOrUnilateralInsertion({
      steps: activeSteps,
      exercisesById,
      candidatePool: pool,
      targetImbalanceOverride:
        bundle.carryoverDeficitChain === 'posterior' ? 'needs-posterior' : 'needs-anterior',
    });
  }, [activeSteps, bundle.carryoverDeficitChain, candidatePool, exercisesById]);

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

  return (
    <section
      className="pf-atelier-card"
      data-testid="group-station-workbench-setup-card"
      aria-label="1번부터 4번 기구별 맞춤 레이어 및 소도구 세팅 추천"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        padding: '14px 16px',
        marginBottom: '12px',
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
    </section>
  );
};
