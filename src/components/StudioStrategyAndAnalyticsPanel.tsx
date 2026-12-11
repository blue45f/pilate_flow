import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Award,
  Check,
  Download,
  FileText,
  Scale,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  Wand2,
} from 'lucide-react';
import { CompetitorStudioOpsHubPanel } from './CompetitorStudioOpsHubPanel';
import { SequenceVisualDiagramsBoard } from './StudioVisualIntelligenceCharts';
import { APPARATUS_LABELS, SPINAL_PLANE_LABELS } from '../data/pilatesCatalog';
import {
  ALL_INTERNALIZED_BY_ID,
  resolveFullUnifiedExercisePool,
  type MovementCareTag,
} from '../data/completePilatesSpecialtyRepertoire';
import { usePilatesStore } from '../store/usePilatesStore';
import type { ApparatusType, DifficultyLevel } from '../types/pilates';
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
import {
  AUTO_SEQUENCE_GOAL_LABELS,
  GOOGLE_AI_PRO_CAPABILITY_CARDS,
  buildAutoSequenceBlueprint,
  buildGeminiLiveVoiceScript,
  buildGeminiNotebookLessonPackMarkdown,
  buildNanoBananaFlowStoryboardPacket,
  parseExternalAiSequenceJson,
  type AutoSequenceFocusGoal,
} from '../utils/googleAiProSequenceArchitect';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import '../styles/competitor-intelligence-suite.css';

export type StrategyPanelView =
  | 'telemetry'
  | 'auto-sequence'
  | 'studio-ops'
  | 'remix'
  | 'advisors';

export interface StudioStrategyAndAnalyticsPanelProps {
  readonly defaultView?: StrategyPanelView;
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

  const [view, setView] = useState<StrategyPanelView>(defaultView);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Auto-Sequence Architect v2 controls
  const [autoApparatus, setAutoApparatus] = useState<ApparatusType | 'mixed'>(activeApparatus);
  const [autoLevel, setAutoLevel] = useState<DifficultyLevel>(activeLevel);
  const [autoMinutes, setAutoMinutes] = useState<number>(activeTargetMinutes || 50);
  const [autoGoal, setAutoGoal] = useState<AutoSequenceFocusGoal>('balanced-flow');
  const [autoCare, setAutoCare] = useState<'none' | MovementCareTag>('none');
  const [jsonImportOpen, setJsonImportOpen] = useState<boolean>(false);
  const [jsonInputText, setJsonInputText] = useState<string>('');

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

  const autoBlueprint = useMemo(
    () =>
      buildAutoSequenceBlueprint(
        {
          apparatus: autoApparatus,
          level: autoLevel,
          targetMinutes: autoMinutes,
          focusGoal: autoGoal,
          careFilter: autoCare,
          preferSpecialtyDomain: true,
        },
        unifiedExercises,
      ),
    [autoApparatus, autoLevel, autoMinutes, autoGoal, autoCare, unifiedExercises],
  );

  const handleAutoPairUnilateral = () => {
    const { nextSteps, updatedCount } = buildAutoBalancedUnilateralSteps(
      activeSteps,
      unifiedExercises,
    );
    if (updatedCount === 0) {
      setFeedback('한쪽씩 진행하는 동작에 이미 좌·우 같은 시간 배분이 잡혀 있습니다.');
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
    setFeedback(`한쪽씩 진행하는 동작 ${updatedCount}개에 좌·우 대칭 시간을 자동으로 맞췄습니다.`);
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
      setFeedback(`현재 수업안의 모든 동작이 이미 ‘${labelKo}’ 조건에 잘 맞습니다.`);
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
      setFeedback(`‘${labelKo}’ 조건에 맞춰 ${applied}개 동작을 부담 적은 동작으로 바꿨습니다.`);
    } else {
      scaleAllStepsLayer('easy');
      setFeedback('기구와 레벨을 유지한 채 전체 동작을 부드러운 완화 단계로 낮췄습니다.');
    }
  };

  const handleApplyAutoBlueprint = () => {
    const neededExercises = autoBlueprint.steps
      .map((st) => unifiedExercises.find((e) => e.id === st.exerciseId) ?? ALL_INTERNALIZED_BY_ID.get(st.exerciseId))
      .filter((e): e is NonNullable<typeof e> => Boolean(e));
    ensureWorldExercisesInStore(neededExercises);

    const store = usePilatesStore.getState();
    setActiveSequenceMeta({
      apparatus: autoApparatus,
      level: autoLevel,
      targetMinutes: autoBlueprint.targetMinutes,
    });
    const currentSnapshot = usePilatesStore.getState();
    const res = store.applyPresetDraft(
      {
        steps: autoBlueprint.steps,
        title: autoBlueprint.titleKo,
        subtitle: autoBlueprint.subtitleKo,
        targetMinutes: autoBlueprint.targetMinutes,
      },
      'replace',
      currentSnapshot,
    );
    if (res.success) {
      setFeedback(
        `5단계 자동 시퀀스(${autoBlueprint.steps.length}개 동작 · ${autoBlueprint.targetMinutes}분)를 수업안에 바로 채웠습니다.`,
      );
    } else {
      setFeedback(res.message);
    }
  };

  const handleApplyRemixAngle = (angle: FreshRemixAngle) => {
    setActiveSequenceMeta({
      title: angle.remixedTitleKo,
      subtitle: angle.remixedSubtitleKo,
    });
    if (angle.applyMode === 'optimize-flow') {
      optimizeActiveTransitions();
      setFeedback(`‘${angle.titleKo}’ 테마에 맞춰 기구와 자세 전환 동선을 정돈했습니다.`);
    } else if (angle.applyMode === 'gentle-care') {
      scaleAllStepsLayer('easy');
      handleJointCareAutoSwap('wrist-friendly');
      setFeedback(`‘${angle.titleKo}’ 테마로 완화 단계와 손목 편안 구성을 적용했습니다.`);
    } else if (angle.applyMode === 'eccentric-sculpt') {
      scaleAllStepsLayer('hard');
      setFeedback(`‘${angle.titleKo}’ 테마로 느린 복귀 심화 단계를 적용했습니다.`);
    } else if (angle.applyMode === 'cardio-pulse') {
      const store = usePilatesStore.getState();
      activeSteps.forEach((step, idx) => {
        if (!step.locked && ['lower-body', 'core', 'bridging'].includes(step.blockCategory)) {
          const baseNote = step.instructorNote?.trim() ?? '';
          if (!baseNote.includes('정점 3펄스')) {
            store.updateStepNote(
              idx,
              baseNote ? `${baseNote} · 마지막 20초 정점 3펄스` : '마지막 20초 정점 3펄스 마무리',
            );
          }
        }
      });
      setFeedback(`‘${angle.titleKo}’ 테마로 메인 구간에 정점 3펄스 메모를 더했습니다.`);
    } else {
      handleDownloadSrt();
      setFeedback(`‘${angle.titleKo}’ 개인 연습용 음성 자막(.srt)을 저장했습니다.`);
    }
  };

  const safeSlug = () =>
    (activeTitle || 'pilates-flow').replace(/[^\w가-힣-]+/g, '-').slice(0, 40);

  const handleDownloadSrt = () => {
    const srt = buildSequenceSrtSubtitles(activeTitle, activeSteps, unifiedExercises);
    triggerTextFileDownload(`${safeSlug()}-ai-coach.srt`, srt, 'text/plain;charset=utf-8');
    setFeedback('시간별 음성 코칭 자막(.srt)을 저장했습니다.');
  };

  const handleDownloadCueSheet = () => {
    const md = buildStudioPrintableCueSheetMarkdown(
      activeTitle,
      activeSubtitle,
      activeTargetMinutes,
      activeSteps,
      unifiedExercises,
    );
    triggerTextFileDownload(`${safeSlug()}-cuesheet.md`, md, 'text/markdown;charset=utf-8');
    setFeedback('한 장짜리 수업 큐시트(.md)를 저장했습니다.');
  };

  const handleDownloadGeminiLiveScript = () => {
    const md = buildGeminiLiveVoiceScript(activeTitle, activeSteps, unifiedExercises);
    triggerTextFileDownload(`${safeSlug()}-gemini-live-voice.md`, md, 'text/markdown;charset=utf-8');
    setFeedback('Gemini Live 음성 모드에서 바로 읽을 수 있는 티칭 대본(.md)을 저장했습니다.');
  };

  const handleDownloadNotebookPack = () => {
    const md = buildGeminiNotebookLessonPackMarkdown(
      activeTitle,
      activeSubtitle,
      activeTargetMinutes,
      activeSteps,
      unifiedExercises,
    );
    triggerTextFileDownload(`${safeSlug()}-gemini-notebook-pack.md`, md, 'text/markdown;charset=utf-8');
    setFeedback('Gemini Notebook에 바로 올려 복습 카드와 오디오 요약을 만드는 노트팩(.md)을 저장했습니다.');
  };

  const handleDownloadNanoBananaBoard = () => {
    const md = buildNanoBananaFlowStoryboardPacket(activeTitle, activeSteps, unifiedExercises);
    triggerTextFileDownload(`${safeSlug()}-nanobanana3-flow-board.md`, md, 'text/markdown;charset=utf-8');
    setFeedback('Nano Banana 3와 Google Flow용 5컷 모션 보드(.md)를 저장했습니다.');
  };

  const handleImportGeminiJson = () => {
    const parsed = parseExternalAiSequenceJson(jsonInputText, unifiedExercises);
    if (!parsed.success || !parsed.steps) {
      setFeedback(parsed.messageKo);
      return;
    }
    const needed = parsed.steps
      .map((st) => unifiedExercises.find((e) => e.id === st.exerciseId) ?? ALL_INTERNALIZED_BY_ID.get(st.exerciseId))
      .filter((e): e is NonNullable<typeof e> => Boolean(e));
    ensureWorldExercisesInStore(needed);

    const totalMin = parsed.steps.reduce((acc, st) => acc + st.durationMin, 0);
    const store = usePilatesStore.getState();
    const res = store.applyPresetDraft(
      {
        steps: parsed.steps,
        title: parsed.titleKo ?? `${activeTitle || 'Gemini 맞춤 시퀀스'}`,
        subtitle: 'Gemini Pro JSON에서 불러온 수업 구성',
        targetMinutes: Math.max(20, totalMin),
      },
      'replace',
      store,
    );
    if (res.success) {
      setJsonImportOpen(false);
      setJsonInputText('');
      setFeedback(parsed.messageKo);
    } else {
      setFeedback(res.message);
    }
  };

  return (
    <section
      className="pf-intel-suite"
      aria-label="수업 흐름 도표 · 자동 시퀀스 설계 · 5각도 리믹스 · 5인 자문단"
      data-testid="studio-strategy-analytics-panel"
    >
      <div className="pf-intel-suite__tabs" role="group" aria-label="수업 설계 및 분석 도구">
        <button
          type="button"
          className={`pf-intel-suite__tab ${view === 'telemetry' ? 'is-active' : ''}`.trim()}
          data-testid="intel-tab-telemetry"
          aria-pressed={view === 'telemetry'}
          onClick={() => setView('telemetry')}
        >
          <Activity size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>수업 흐름 · 근육 도표</span>
        </button>
        <button
          type="button"
          className={`pf-intel-suite__tab ${view === 'auto-sequence' ? 'is-active' : ''}`.trim()}
          data-testid="intel-tab-auto-sequence"
          aria-pressed={view === 'auto-sequence'}
          onClick={() => setView('auto-sequence')}
        >
          <Wand2 size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>자동 시퀀스 · Google AI Pro</span>
        </button>
        <button
          type="button"
          className={`pf-intel-suite__tab ${view === 'studio-ops' ? 'is-active' : ''}`.trim()}
          data-testid="intel-tab-studio-ops"
          aria-pressed={view === 'studio-ops'}
          onClick={() => setView('studio-ops')}
        >
          <Award size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>기구 배정 · 스킬 · 홈 숙제</span>
        </button>
        <button
          type="button"
          className={`pf-intel-suite__tab ${view === 'remix' ? 'is-active' : ''}`.trim()}
          data-testid="intel-tab-remix"
          aria-pressed={view === 'remix'}
          onClick={() => setView('remix')}
        >
          <Sparkles size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>5가지 테마 변주 · 자막</span>
        </button>
        <button
          type="button"
          className={`pf-intel-suite__tab ${view === 'advisors' ? 'is-active' : ''}`.trim()}
          data-testid="intel-tab-advisors"
          aria-pressed={view === 'advisors'}
          onClick={() => setView('advisors')}
        >
          <Users size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>5인 강사 자문단</span>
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
              <span>수업 구성 시간</span>
              <strong>
                {telemetry.totalActiveMinutes} / {activeTargetMinutes}분
              </strong>
            </div>
            <div className="pf-intel-suite__stat">
              <span>스프링 · 자세 바뀜</span>
              <strong className={telemetry.springChangeCount > 7 ? 'is-warn' : 'is-sage'}>
                {telemetry.springChangeCount}회 · {telemetry.postureChangeCount}회
              </strong>
            </div>
            <div className="pf-intel-suite__stat">
              <span>한쪽 동작 좌·우 균형</span>
              <strong className={telemetry.unilateralUnpairedCount > 0 ? 'is-warn' : 'is-sage'}>
                {telemetry.unilateralUnpairedCount > 0
                  ? `미배분 ${telemetry.unilateralUnpairedCount}개`
                  : '전체 대칭 완료'}
              </strong>
            </div>
            <div className="pf-intel-suite__stat">
              <span>척추 움직임 방향</span>
              <strong className={telemetry.missingPlanes.length > 2 ? 'is-warn' : 'is-sage'}>
                {telemetry.coveredPlanes.length} / 5 방향
              </strong>
            </div>
          </div>

          <SequenceVisualDiagramsBoard
            telemetry={telemetry}
            targetMinutes={activeTargetMinutes}
          />

          {telemetry.flowRibbon.length > 0 && (
            <div className="pf-intel-suite__ribbon-wrap">
              <div className="pf-intel-suite__section-head">
                <strong>시간순 스프링 · 시작 자세 흐름띠</strong>
                <small>
                  비어 있는 움직임:{' '}
                  {telemetry.missingPlanes.length > 0
                    ? telemetry.missingPlanes
                        .map((p) => SPINAL_PLANE_LABELS[p].ko.split(' ')[0])
                        .join(' · ')
                    : '없음 (5방향 고르게 포함)'}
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
              <strong>부위별 자극 시간 비중</strong>
              <small>동작별 배정 시간 기준</small>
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
              <span>좌·우 시간 자동 대칭</span>
            </button>
            <button
              type="button"
              className="pf-intel-suite__btn"
              onClick={() => {
                optimizeActiveTransitions();
                setFeedback('스프링과 시작 자세가 덜 바뀌도록 동작 순서를 다듬었습니다.');
              }}
            >
              <ArrowLeftRight size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>기구 세팅 변경 줄이기</span>
            </button>
            <button
              type="button"
              className="pf-intel-suite__btn"
              data-testid="intel-swap-wrist-friendly"
              onClick={() => handleJointCareAutoSwap('wrist-friendly')}
            >
              <ShieldCheck size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>손목 편안 동작으로 교체</span>
            </button>
            <button
              type="button"
              className="pf-intel-suite__btn"
              onClick={() => handleJointCareAutoSwap('low-back-neutral')}
            >
              <ShieldCheck size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>허리 편안 동작으로 교체</span>
            </button>
          </div>
        </>
      )}

      {view === 'auto-sequence' && (
        <div className="pf-intel-suite__auto-wrap" data-testid="google-ai-pro-sequence-architect">
          <div className="pf-intel-suite__auto-controls">
            <label className="pf-intel-suite__field">
              <span>수업 목표 테마</span>
              <select
                aria-label="자동 시퀀스 목표 테마"
                value={autoGoal}
                onChange={(e) => setAutoGoal(e.target.value as AutoSequenceFocusGoal)}
              >
                {(Object.keys(AUTO_SEQUENCE_GOAL_LABELS) as AutoSequenceFocusGoal[]).map((key) => (
                  <option key={key} value={key}>
                    {AUTO_SEQUENCE_GOAL_LABELS[key].labelKo}
                  </option>
                ))}
              </select>
            </label>

            <label className="pf-intel-suite__field">
              <span>사용 기구</span>
              <select
                aria-label="자동 시퀀스 사용 기구"
                value={autoApparatus}
                onChange={(e) => setAutoApparatus(e.target.value as ApparatusType | 'mixed')}
              >
                <option value="reformer">{APPARATUS_LABELS.reformer.ko}</option>
                <option value="cadillac">{APPARATUS_LABELS.cadillac.ko}</option>
                <option value="chair">{APPARATUS_LABELS.chair.ko}</option>
                <option value="barrel">{APPARATUS_LABELS.barrel.ko}</option>
                <option value="mat">{APPARATUS_LABELS.mat.ko}</option>
                <option value="mixed">복합 기구</option>
              </select>
            </label>

            <label className="pf-intel-suite__field">
              <span>난이도 · 수업 시간</span>
              <div className="pf-intel-suite__inline-selects">
                <select
                  aria-label="자동 시퀀스 난이도"
                  value={autoLevel}
                  onChange={(e) => setAutoLevel(e.target.value as DifficultyLevel)}
                >
                  <option value="1.0">입문 (Lv 1.0)</option>
                  <option value="1.5">중급 (Lv 1.5)</option>
                  <option value="2.0">심화 (Lv 2.0)</option>
                </select>
                <select
                  aria-label="자동 시퀀스 수업 시간"
                  value={autoMinutes}
                  onChange={(e) => setAutoMinutes(Number(e.target.value))}
                >
                  <option value={30}>30분</option>
                  <option value={40}>40분</option>
                  <option value={50}>50분</option>
                  <option value={60}>60분</option>
                </select>
              </div>
            </label>

            <label className="pf-intel-suite__field">
              <span>몸 상태 배려 조건</span>
              <select
                aria-label="자동 시퀀스 배려 조건"
                value={autoCare}
                onChange={(e) => setAutoCare(e.target.value as 'none' | MovementCareTag)}
              >
                <option value="none">제한 없음</option>
                <option value="wrist-friendly">손목 부담 줄이기</option>
                <option value="neck-friendly">목 긴장 줄이기</option>
                <option value="low-back-neutral">허리 중립 유지</option>
                <option value="prenatal-friendly">산전 배려</option>
              </select>
            </label>
          </div>

          <div className="pf-intel-suite__blueprint-box">
            <div className="pf-intel-suite__blueprint-head">
              <div>
                <strong>{autoBlueprint.titleKo}</strong>
                <p>{autoBlueprint.subtitleKo}</p>
              </div>
              <button
                type="button"
                className="pf-intel-suite__btn is-primary"
                data-testid="apply-auto-sequence-btn"
                onClick={handleApplyAutoBlueprint}
              >
                <Check size={15} strokeWidth={1.7} aria-hidden="true" />
                <span>이 구성으로 수업안 채우기 ({autoBlueprint.steps.length}동작)</span>
              </button>
            </div>

            <div className="pf-intel-suite__stage-grid">
              {autoBlueprint.stages.map((st) => (
                <div key={st.stageOrder} className="pf-intel-suite__stage-card">
                  <div className="pf-intel-suite__stage-meta">
                    <strong>{st.stageLabelKo}</strong>
                    <span>
                      {st.minutes}분 ({st.targetRatioLabelKo})
                    </span>
                  </div>
                  <p>{st.exerciseNamesKo.join(' → ')}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pf-intel-suite__pro-hub" data-testid="google-ai-pro-benefit-hub">
            <div className="pf-intel-suite__section-head">
              <strong>Google AI Pro 구독 혜택 연동 도구</strong>
              <small>Gemini Live · Gemini Notebook · Nano Banana 3 · Google Flow 바로 활용</small>
            </div>

            <div className="pf-intel-suite__pro-grid">
              {GOOGLE_AI_PRO_CAPABILITY_CARDS.map((card) => {
                const onAction =
                  card.id === 'gemini-live-voice'
                    ? handleDownloadGeminiLiveScript
                    : card.id === 'gemini-notebook-pack'
                      ? handleDownloadNotebookPack
                      : card.id === 'nanobanana-flow-board'
                        ? handleDownloadNanoBananaBoard
                        : () => setJsonImportOpen((prev) => !prev);
                const testId =
                  card.id === 'gemini-live-voice'
                    ? 'export-gemini-live-script-btn'
                    : card.id === 'gemini-notebook-pack'
                      ? 'export-gemini-notebook-pack-btn'
                      : card.id === 'nanobanana-flow-board'
                        ? 'export-nanobanana-flow-btn'
                        : 'toggle-gemini-json-import-btn';
                return (
                  <div key={card.id} className="pf-intel-suite__pro-card">
                    <span className="pf-intel-suite__angle-badge">{card.badgeKo}</span>
                    <strong>{card.titleKo}</strong>
                    <p>{card.summaryKo}</p>
                    <button
                      type="button"
                      className="pf-intel-suite__btn"
                      data-testid={testId}
                      onClick={onAction}
                    >
                      {card.id === 'gemini-multimodal-video' ? (
                        <Upload size={14} strokeWidth={1.6} aria-hidden="true" />
                      ) : (
                        <Download size={14} strokeWidth={1.6} aria-hidden="true" />
                      )}
                      <span>{card.actionLabelKo}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {jsonImportOpen && (
              <div className="pf-intel-suite__json-import" data-testid="gemini-json-import-box">
                <label className="pf-intel-suite__field">
                  <span>Gemini Pro에서 만든 시퀀스 JSON 붙여넣기</span>
                  <textarea
                    rows={4}
                    value={jsonInputText}
                    onChange={(e) => setJsonInputText(e.target.value)}
                    placeholder='예: [{"nameKo": "리포머 풋워크", "durationMin": 5}, {"nameEn": "The Hundred", "durationMin": 5}]'
                  />
                </label>
                <div className="pf-intel-suite__actions">
                  <button
                    type="button"
                    className="pf-intel-suite__btn is-primary"
                    data-testid="import-gemini-json-sequence-btn"
                    onClick={handleImportGeminiJson}
                  >
                    <Upload size={14} strokeWidth={1.6} aria-hidden="true" />
                    <span>도감 동작과 매칭해 수업안으로 불러오기</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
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
              <span>음성 코칭 자막 (.srt) 저장</span>
            </button>
            <button
              type="button"
              className="pf-intel-suite__btn"
              data-testid="intel-export-cuesheet-btn"
              onClick={handleDownloadCueSheet}
            >
              <FileText size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>1장 수업 큐시트 (.md)</span>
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
                    <span>이 테마로 수업 바꾸기</span>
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
              <strong>5인 강사 자문단 종합 의견</strong>
              <span className="pf-intel-suite__vote-pill">{advisorEval.voteSplitLabelKo}</span>
            </div>
            <p>{advisorEval.synthesizedVerdictKo}</p>
            <p className="pf-intel-suite__threshold-note">
              <strong>주요 점검 포인트:</strong> {advisorEval.faultLineKo}
              <br />
              <strong>조정 기준선:</strong> {advisorEval.decisionFlipThresholdKo}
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
                    {adv.vote === 'approve' ? '바로 진행 가능' : '조금 다듬기'}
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

      {view === 'studio-ops' && (
        <CompetitorStudioOpsHubPanel
          classTitle={activeTitle}
          apparatus={activeApparatus}
          level={activeLevel}
          dominantZone={
            [...telemetry.muscleDistribution].sort((a, b) => b.percentage - a.percentage)[0]?.zone ??
            'core'
          }
          unifiedExercises={unifiedExercises}
          onNotify={(msg) => setFeedback(msg)}
        />
      )}
    </section>
  );
};
