import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Download,
  FileText,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { SPINAL_PLANE_LABELS } from '../data/pilatesCatalog';
import { resolveFullUnifiedExercisePool } from '../data/completePilatesSpecialtyRepertoire';
import { usePilatesStore } from '../store/usePilatesStore';
import {
  analyzeSequenceCompetitorTelemetry,
  buildAutoBalancedUnilateralSteps,
  buildSequenceSrtSubtitles,
  buildStudioPrintableCueSheetMarkdown,
  evaluateFiveAdvisorSequencePanel,
  findJointCareSwapsForSequence,
  generateFiveOrthogonalClassAngles,
  type FreshRemixAngle,
} from '../utils/competitorIntelligenceSuite';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import '../styles/competitor-intelligence-suite.css';

export interface StudioStrategyAndAnalyticsPanelProps {
  readonly defaultView?: 'telemetry' | 'remix' | 'advisors';
}

function triggerTextFileDownload(filename: string, content: string, mimeType: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // Ignore in headless test runners without Blob URL support
  }
}

export const StudioStrategyAndAnalyticsPanel: React.FC<StudioStrategyAndAnalyticsPanelProps> = ({
  defaultView = 'telemetry',
}) => {
  const activeTitle = usePilatesStore((s) => s.activeTitle);
  const activeSubtitle = usePilatesStore((s) => s.activeSubtitle);
  const activeApparatus = usePilatesStore((s) => s.activeApparatus);
  const activeLevel = usePilatesStore((s) => s.activeLevel);
  const activeTargetMinutes = usePilatesStore((s) => s.activeTargetMinutes);
  const activeSteps = usePilatesStore((s) => s.activeSteps);
  const storeExercises = usePilatesStore((s) => s.exercises);
  const optimizeActiveTransitions = usePilatesStore((s) => s.optimizeActiveTransitions);
  const scaleAllStepsLayer = usePilatesStore((s) => s.scaleAllStepsLayer);
  const setActiveSequenceMeta = usePilatesStore((s) => s.setActiveSequenceMeta);

  const [view, setView] = useState<'telemetry' | 'remix' | 'advisors'>(defaultView);
  const [feedback, setFeedback] = useState<string | null>(null);

  const unifiedExercises = useMemo(
    () => resolveFullUnifiedExercisePool(storeExercises),
    [storeExercises],
  );

  const telemetry = useMemo(
    () => analyzeSequenceCompetitorTelemetry(activeSteps, unifiedExercises),
    [activeSteps, unifiedExercises],
  );

  const remixAngles = useMemo(
    () =>
      generateFiveOrthogonalClassAngles(
        activeTitle,
        activeApparatus,
        activeLevel,
        telemetry,
      ),
    [activeTitle, activeApparatus, activeLevel, telemetry],
  );

  const advisorEval = useMemo(
    () => evaluateFiveAdvisorSequencePanel(activeTargetMinutes, activeLevel, telemetry),
    [activeTargetMinutes, activeLevel, telemetry],
  );

  const handleAutoPairUnilateral = () => {
    const { nextSteps, updatedCount } = buildAutoBalancedUnilateralSteps(
      activeSteps,
      unifiedExercises,
    );
    if (updatedCount === 0) {
      setFeedback('모든 편측 동작에 이미 좌·우 대칭 배분이 적용되어 있습니다.');
      return;
    }
    const store = usePilatesStore.getState();
    for (let i = 0; i < nextSteps.length; i += 1) {
      const prev = activeSteps[i];
      const next = nextSteps[i];
      if (prev && next && prev.sideMode !== next.sideMode) {
        store.setStepPracticeOptions(i, { sideMode: next.sideMode });
        if (next.instructorNote) {
          store.updateStepNote(i, next.instructorNote);
        }
      }
    }
    setFeedback(`편측 동작 ${updatedCount}개에 좌·우 동일 시간 대칭 진행을 자동 적용했습니다.`);
  };

  const handleJointCareAutoSwap = (
    careFocus: 'wrist-friendly' | 'neck-friendly' | 'low-back-neutral',
  ) => {
    const swaps = findJointCareSwapsForSequence(activeSteps, unifiedExercises, careFocus);
    const labelKo =
      careFocus === 'wrist-friendly'
        ? '손목 편안'
        : careFocus === 'neck-friendly'
          ? '목 긴장 완화'
          : '허리 중립';
    if (swaps.length === 0) {
      setFeedback(`현재 수업안의 모든 동작이 이미 ‘${labelKo}’ 기준을 충족합니다.`);
      return;
    }
    ensureWorldExercisesInStore(swaps.map((s) => s.replacementExercise));
    const store = usePilatesStore.getState();
    let applied = 0;
    for (const item of swaps) {
      const before = usePilatesStore.getState().activeSteps[item.stepIndex]?.exerciseId;
      store.replaceStepExercise(item.stepIndex, item.replacementExercise.id);
      const after = usePilatesStore.getState().activeSteps[item.stepIndex]?.exerciseId;
      if (after && after !== before) {
        applied += 1;
      }
    }
    if (applied > 0) {
      setFeedback(`‘${labelKo}’ 기준에 맞춰 ${applied}개 단계를 관절 배려 동작으로 교체했습니다.`);
    } else {
      scaleAllStepsLayer('easy');
      setFeedback(
        `현재 기구·난이도 잠금 조건을 유지한 채 전체 단계를 ‘완화(Easy)’ 레이어로 안전하게 전환했습니다.`,
      );
    }
  };

  const handleApplyRemixAngle = (angle: FreshRemixAngle) => {
    setActiveSequenceMeta({
      title: angle.remixedTitleKo,
      subtitle: angle.remixedSubtitleKo,
    });
    if (angle.applyMode === 'optimize-flow') {
      optimizeActiveTransitions();
      setFeedback(`‘${angle.titleKo}’ 각도를 적용해 기구·자세 전환 동선을 정돈했습니다.`);
    } else if (angle.applyMode === 'gentle-care') {
      scaleAllStepsLayer('easy');
      handleJointCareAutoSwap('wrist-friendly');
      setFeedback(`‘${angle.titleKo}’ 각도를 적용해 완화 레이어와 손목 배려 구성으로 전환했습니다.`);
    } else if (angle.applyMode === 'eccentric-sculpt') {
      scaleAllStepsLayer('hard');
      setFeedback(`‘${angle.titleKo}’ 각도를 적용해 심화 편심성 제어 레이어로 업그레이드했습니다.`);
    } else if (angle.applyMode === 'cardio-pulse') {
      const store = usePilatesStore.getState();
      activeSteps.forEach((step, idx) => {
        if (!step.locked && ['lower-body', 'core', 'bridging'].includes(step.blockCategory)) {
          const baseNote = step.instructorNote?.trim() ?? '';
          if (!baseNote.includes('정점 3펄스')) {
            store.updateStepNote(
              idx,
              baseNote ? `${baseNote} · 마지막 20초 정점 3펄스` : '마지막 20초 정점 3펄스 피니시',
            );
          }
        }
      });
      setFeedback(`‘${angle.titleKo}’ 각도를 적용해 메인 블록에 정점 3펄스 피니시 큐를 추가했습니다.`);
    } else {
      handleDownloadSrt();
      setFeedback(`‘${angle.titleKo}’ 자율 연습용 타임스탬프 자막(.srt)을 생성했습니다.`);
    }
  };

  const handleDownloadSrt = () => {
    const srt = buildSequenceSrtSubtitles(activeTitle, activeSteps, unifiedExercises);
    const safeName = (activeTitle || 'pilates-flow').replace(/[^\w가-힣-]+/g, '-').slice(0, 40);
    triggerTextFileDownload(`${safeName}-ai-coach.srt`, srt, 'text/plain;charset=utf-8');
    setFeedback('타임스탬프 음성 코칭 자막(.srt) 파일을 내보냈습니다.');
  };

  const handleDownloadCueSheet = () => {
    const md = buildStudioPrintableCueSheetMarkdown(
      activeTitle,
      activeSubtitle,
      activeTargetMinutes,
      activeSteps,
      unifiedExercises,
    );
    const safeName = (activeTitle || 'pilates-flow').replace(/[^\w가-힣-]+/g, '-').slice(0, 40);
    triggerTextFileDownload(`${safeName}-cuesheet.md`, md, 'text/markdown;charset=utf-8');
    setFeedback('1페이지 스튜디오 수업 큐시트(.md)를 내보냈습니다.');
  };

  return (
    <section
      className="pf-intel-suite"
      aria-label="시퀀스 생체역학 분석 · 5각도 리믹스 · 5인 자문단"
      data-testid="studio-strategy-analytics-panel"
    >
      <div className="pf-intel-suite__tabs" role="group" aria-label="분석 및 전략 도구 전환">
        <button
          type="button"
          className={`pf-intel-suite__tab ${view === 'telemetry' ? 'is-active' : ''}`.trim()}
          data-testid="intel-tab-telemetry"
          aria-pressed={view === 'telemetry'}
          onClick={() => setView('telemetry')}
        >
          <Activity size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>생체역학 · 동선 통계</span>
        </button>
        <button
          type="button"
          className={`pf-intel-suite__tab ${view === 'remix' ? 'is-active' : ''}`.trim()}
          data-testid="intel-tab-remix"
          aria-pressed={view === 'remix'}
          onClick={() => setView('remix')}
        >
          <Sparkles size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>5각도 리믹스 · SRT 자막</span>
        </button>
        <button
          type="button"
          className={`pf-intel-suite__tab ${view === 'advisors' ? 'is-active' : ''}`.trim()}
          data-testid="intel-tab-advisors"
          aria-pressed={view === 'advisors'}
          onClick={() => setView('advisors')}
        >
          <Users size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>5인 자문단 검증</span>
        </button>
      </div>

      {feedback && (
        <p className="pf-intel-suite__feedback" role="status" aria-live="polite">
          {feedback}
        </p>
      )}

      {view === 'telemetry' && (
        <>
          <div className="pf-intel-suite__summary-strip">
            <div className="pf-intel-suite__stat">
              <span>계획 운동 시간</span>
              <strong>
                {telemetry.totalActiveMinutes} / {activeTargetMinutes}분
              </strong>
            </div>
            <div className="pf-intel-suite__stat">
              <span>스프링 · 자세 변경</span>
              <strong className={telemetry.springChangeCount > 7 ? 'is-warn' : 'is-sage'}>
                {telemetry.springChangeCount}회 · {telemetry.postureChangeCount}회
              </strong>
            </div>
            <div className="pf-intel-suite__stat">
              <span>편측 좌·우 대칭</span>
              <strong className={telemetry.unilateralUnpairedCount > 0 ? 'is-warn' : 'is-sage'}>
                {telemetry.unilateralUnpairedCount > 0
                  ? `미지정 ${telemetry.unilateralUnpairedCount}개`
                  : '전체 대칭 완료'}
              </strong>
            </div>
            <div className="pf-intel-suite__stat">
              <span>척추 움직임 평면</span>
              <strong className={telemetry.missingPlanes.length > 2 ? 'is-warn' : 'is-sage'}>
                {telemetry.coveredPlanes.length} / 5 평면
              </strong>
            </div>
          </div>

          {telemetry.flowRibbon.length > 0 && (
            <div className="pf-intel-suite__ribbon-wrap">
              <div className="pf-intel-suite__section-head">
                <strong>시간 비례 스프링 · 시작 자세 흐름 리본</strong>
                <small>
                  누락 평면:{' '}
                  {telemetry.missingPlanes.length > 0
                    ? telemetry.missingPlanes
                        .map((p) => SPINAL_PLANE_LABELS[p].ko.split(' ')[0])
                        .join(' · ')
                    : '없음 (5평면 완비)'}
                </small>
              </div>
              <div className="pf-intel-suite__ribbon-bar" aria-label="시간 비례 시퀀스 스프링 리본">
                {telemetry.flowRibbon.map((seg) => (
                  <div
                    key={seg.stepId}
                    className={`pf-intel-suite__ribbon-seg ${
                      seg.isUnilateral && !seg.sidePaired ? 'is-unpaired' : ''
                    }`.trim()}
                    style={{ width: `${Math.max(6, seg.widthPct)}%` }}
                    title={`${seg.order}. ${seg.exerciseNameKo} (${seg.durationMin}분 · ${seg.springsLabel} · ${seg.positionLabelKo})`}
                  >
                    <strong>{seg.springsLabel}</strong>
                    <span>{seg.positionLabelKo}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pf-intel-suite__ribbon-wrap">
            <div className="pf-intel-suite__section-head">
              <strong>6대 해부학 타겟 부위 비중</strong>
              <small>동작별 계획 시간 가중 합산</small>
            </div>
            <div className="pf-intel-suite__muscle-grid">
              {telemetry.muscleDistribution.map((slice) => (
                <div key={slice.zone} className="pf-intel-suite__muscle-row">
                  <div className="pf-intel-suite__muscle-meta">
                    <span>{slice.labelKo}</span>
                    <strong>
                      {slice.percentage}% ({slice.minutes}분)
                    </strong>
                  </div>
                  <div className="pf-intel-suite__muscle-track">
                    <div
                      className="pf-intel-suite__muscle-fill"
                      style={{ transform: `scaleX(${slice.percentage / 100})` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pf-intel-suite__actions">
            <button
              type="button"
              className="pf-intel-suite__btn is-primary"
              data-testid="intel-auto-pair-unilateral"
              onClick={handleAutoPairUnilateral}
            >
              <Scale size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>편측 좌·우 자동 대칭</span>
            </button>
            <button
              type="button"
              className="pf-intel-suite__btn"
              onClick={() => {
                optimizeActiveTransitions();
                setFeedback('스프링과 시작 자세 전환 횟수를 줄이도록 순서를 정돈했습니다.');
              }}
            >
              <ArrowLeftRight size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>스프링·자세 동선 최소화</span>
            </button>
            <button
              type="button"
              className="pf-intel-suite__btn"
              data-testid="intel-swap-wrist-friendly"
              onClick={() => handleJointCareAutoSwap('wrist-friendly')}
            >
              <ShieldCheck size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>손목 배려 자동 스왑</span>
            </button>
            <button
              type="button"
              className="pf-intel-suite__btn"
              onClick={() => handleJointCareAutoSwap('low-back-neutral')}
            >
              <ShieldCheck size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>허리 중립 자동 스왑</span>
            </button>
          </div>
        </>
      )}

      {view === 'remix' && (
        <>
          <div className="pf-intel-suite__actions">
            <button
              type="button"
              className="pf-intel-suite__btn is-primary"
              data-testid="intel-export-srt-btn"
              onClick={handleDownloadSrt}
            >
              <Download size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>음성 코칭 자막 (.srt) 내보내기</span>
            </button>
            <button
              type="button"
              className="pf-intel-suite__btn"
              data-testid="intel-export-cuesheet-btn"
              onClick={handleDownloadCueSheet}
            >
              <FileText size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>1페이지 스튜디오 큐시트 (.md)</span>
            </button>
          </div>

          <div className="pf-intel-suite__angle-list">
            {remixAngles.map((angle) => (
              <article key={angle.id} className="pf-intel-suite__angle-card">
                <div className="pf-intel-suite__angle-top">
                  <span className="pf-intel-suite__angle-badge">{angle.angleBadgeKo}</span>
                  <small>{angle.targetAudienceKo}</small>
                </div>
                <h4>{angle.titleKo}</h4>
                <p>{angle.hookKo}</p>
                <p>{angle.transformationSummaryKo}</p>
                <div className="pf-intel-suite__angle-foot">
                  <small>적용 제목: {angle.remixedTitleKo}</small>
                  <button
                    type="button"
                    className="pf-intel-suite__btn"
                    data-testid={`apply-remix-${angle.id}`}
                    onClick={() => handleApplyRemixAngle(angle)}
                  >
                    <span>이 각도로 시퀀스 전환</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {view === 'advisors' && (
        <>
          <div className="pf-intel-suite__verdict-box" data-testid="five-advisor-verdict-box">
            <div className="pf-intel-suite__verdict-head">
              <strong>5인 전문 자문단 종합 평결</strong>
              <span className="pf-intel-suite__vote-pill">{advisorEval.voteSplitLabelKo}</span>
            </div>
            <p>{advisorEval.synthesizedVerdictKo}</p>
            <p className="pf-intel-suite__threshold-note">
              <strong>핵심 쟁점:</strong> {advisorEval.faultLineKo}
              <br />
              <strong>판단 반전 임계치:</strong> {advisorEval.decisionFlipThresholdKo}
            </p>
          </div>

          <div className="pf-intel-suite__advisor-list">
            {advisorEval.advisors.map((adv) => (
              <div key={adv.id} className="pf-intel-suite__advisor-row">
                <div className="pf-intel-suite__advisor-meta">
                  <span className="pf-intel-suite__advisor-role">
                    {adv.roleBadgeKo} · {adv.personaTitleKo}
                  </span>
                  <span
                    className={`pf-intel-suite__advisor-vote ${
                      adv.vote === 'caution' ? 'is-caution' : ''
                    }`.trim()}
                  >
                    {adv.vote === 'approve' ? '투입 적합' : '보완 권장'}
                  </span>
                </div>
                <strong>{adv.headlineKo}</strong>
                <p>{adv.rationaleKo}</p>
                <small>{adv.metricEvidenceKo}</small>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
};
