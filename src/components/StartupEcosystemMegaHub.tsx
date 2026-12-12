import React, { useEffect, useMemo, useState } from 'react';
import type { ApparatusType, PilatesExercise, SequenceStep } from '../types/pilates';
import { queryExercisesViaUltraFastSoa } from '../utils/ultraFastSoaIndex';
import { Wasm64GpuRustTelemetryHud } from './Wasm64GpuRustTelemetryHud';
import {
  PILATES_BREATHWORK_PATTERNS,
  STARTUP_ECOSYSTEM_48_BENCHMARKS,
  STUDIO_14DAY_CHALLENGES,
  STUDIO_MEMBER_4_FAQ_TEMPLATES,
  TEUMBAK_MICRO_MOBILITY_TIMERS,
  buildFormeSpringRibbon,
  calculatePassHoldingExpiry,
  composeDownDogParameterizedClass,
  computeWeeklyBodyZoneBalance,
  evaluateDailyStudioReadiness,
  evaluateGraceOverGuiltConsistency,
  findBusyApparatusSwap,
  minimizeSpringTransitions,
  type DownDogComposerParams,
  type MuscleTightnessArea,
  type ReadinessEnergyLevel,
} from '../utils/startupEcosystemMegaSuite';

export type StartupHubTabId =
  | 'composer'
  | 'readiness'
  | 'balance'
  | 'habit'
  | 'studio_ops'
  | 'directory'
  | 'engine';

export interface StartupEcosystemMegaHubProps {
  exercises: readonly PilatesExercise[];
  currentSequenceSteps?: readonly SequenceStep[];
  onApplyComposedExercises?: (picked: PilatesExercise[], summaryTitle: string) => void;
  onApplyMinimizedSpringSteps?: (reordered: SequenceStep[]) => void;
  onSelectExercisePreview?: (exercise: PilatesExercise) => void;
  initialTab?: StartupHubTabId;
  compactInline?: boolean;
  onClose?: () => void;
}

const APPARATUS_LABELS: Record<ApparatusType | 'all', string> = {
  all: '전체 기구',
  reformer: '리포머',
  mat: '매트',
  cadillac: '캐딜락',
  chair: '체어',
  barrel: '바렐',
};

export const StartupEcosystemMegaHub: React.FC<StartupEcosystemMegaHubProps> = ({
  exercises,
  currentSequenceSteps = [],
  onApplyComposedExercises,
  onApplyMinimizedSpringSteps,
  onSelectExercisePreview,
  initialTab = 'composer',
  compactInline = false,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<StartupHubTabId>(initialTab);

  const [composerParams, setComposerParams] = useState<DownDogComposerParams>({
    durationMinutes: 50,
    apparatus: 'reformer',
    level: 'all',
    focusArea: 'core',
    breathTempo: 'standard',
  });
  const [composerAppliedBanner, setComposerAppliedBanner] = useState<string | null>(null);

  const [sleepHours, setSleepHours] = useState<number>(7);
  const [energyLevel, setEnergyLevel] = useState<ReadinessEnergyLevel>('steady');
  const [tightnessArea, setTightnessArea] = useState<MuscleTightnessArea>('neck_shoulder');
  const [availableMinutes, setAvailableMinutes] = useState<10 | 20 | 35 | 50>(50);
  const [selectedBreathId, setSelectedBreathId] = useState<string>(PILATES_BREATHWORK_PATTERNS[0].id);
  const [breathRunning, setBreathRunning] = useState<boolean>(false);
  const [breathTickSec, setBreathTickSec] = useState<number>(0);

  const [swapSourceId, setSwapSourceId] = useState<string>(() => exercises[0]?.id ?? '');
  const [swapTargetApparatus, setSwapTargetApparatus] = useState<ApparatusType>('mat');
  const [selectedTimerId, setSelectedTimerId] = useState<string>(TEUMBAK_MICRO_MOBILITY_TIMERS[0].id);
  const [timerRemainingSec, setTimerRemainingSec] = useState<number>(TEUMBAK_MICRO_MOBILITY_TIMERS[0].totalSec);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  const [stampedWeekdays, setStampedWeekdays] = useState<boolean[]>([true, false, true, false, false, false, false]);
  const [weeklyGoalDays, setWeeklyGoalDays] = useState<number>(3);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(STUDIO_14DAY_CHALLENGES[0].id);
  const [challengeProgressDays, setChallengeProgressDays] = useState<number>(4);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  const [expiryInputDate, setExpiryInputDate] = useState<string>('2026-12-31');
  const [holdDays, setHoldDays] = useState<number>(14);

  const [dirOrigin, setDirOrigin] = useState<'전체' | '국내' | '해외'>('전체');
  const [dirRelation, setDirRelation] = useState<'전체' | '직접 경쟁' | '간접·인접 벤처'>('전체');
  const [dirQuery, setDirQuery] = useState<string>('');

  const exerciseMap = useMemo(() => {
    const map = new Map<string, PilatesExercise>();
    for (const ex of exercises) {
      map.set(ex.id, ex);
    }
    return map;
  }, [exercises]);

  const composedFlow = useMemo(
    () => composeDownDogParameterizedClass(exercises, composerParams),
    [exercises, composerParams],
  );

  const effectiveStepsForRibbon = useMemo<SequenceStep[]>(() => {
    if (currentSequenceSteps.length > 0) return [...currentSequenceSteps];
    return composedFlow.map((ex, idx) => ({
      stepId: `preview-step-${ex.id}-${idx}`,
      exerciseId: ex.id,
      order: idx + 1,
      blockCategory: ex.blockCategory,
      durationMin: ex.defaultDurationMin || 5,
      selectedLayer: 'standard',
    }));
  }, [currentSequenceSteps, composedFlow]);

  const springRibbon = useMemo(
    () => buildFormeSpringRibbon(effectiveStepsForRibbon, exerciseMap),
    [effectiveStepsForRibbon, exerciseMap],
  );

  const minimizedSpringPreview = useMemo(
    () => minimizeSpringTransitions(effectiveStepsForRibbon, exerciseMap),
    [effectiveStepsForRibbon, exerciseMap],
  );

  const readinessResult = useMemo(
    () =>
      evaluateDailyStudioReadiness({
        sleepHours,
        energyLevel,
        tightnessArea,
        availableMinutes,
      }),
    [sleepHours, energyLevel, tightnessArea, availableMinutes],
  );

  const activeBreathPattern = useMemo(
    () =>
      PILATES_BREATHWORK_PATTERNS.find((b) => b.id === selectedBreathId) ??
      PILATES_BREATHWORK_PATTERNS[0],
    [selectedBreathId],
  );

  useEffect(() => {
    if (!breathRunning) return undefined;
    const timer = window.setInterval(() => {
      setBreathTickSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [breathRunning]);

  const breathPhaseInfo = useMemo(() => {
    const cycleTotal = Math.max(
      1,
      activeBreathPattern.inhaleSec +
        activeBreathPattern.holdSec +
        activeBreathPattern.exhaleSec +
        activeBreathPattern.restSec,
    );
    const pos = breathTickSec % cycleTotal;
    if (pos < activeBreathPattern.inhaleSec) {
      return {
        phaseLabel: '코로 깊게 마시기 (흉곽 측면 확장)',
        remainSec: activeBreathPattern.inhaleSec - pos,
        scaleRatio: 1.08,
      };
    }
    if (pos < activeBreathPattern.inhaleSec + activeBreathPattern.holdSec) {
      return {
        phaseLabel: '잠시 머무르기 (어깨 긴장 내려놓기)',
        remainSec: activeBreathPattern.inhaleSec + activeBreathPattern.holdSec - pos,
        scaleRatio: 1.08,
      };
    }
    if (
      pos <
      activeBreathPattern.inhaleSec +
        activeBreathPattern.holdSec +
        activeBreathPattern.exhaleSec
    ) {
      return {
        phaseLabel: '길게 내쉬며 심부 코어 모으기',
        remainSec:
          activeBreathPattern.inhaleSec +
          activeBreathPattern.holdSec +
          activeBreathPattern.exhaleSec -
          pos,
        scaleRatio: 0.94,
      };
    }
    return {
      phaseLabel: '호흡 고르기',
      remainSec: cycleTotal - pos,
      scaleRatio: 0.94,
    };
  }, [activeBreathPattern, breathTickSec]);

  const activeExercisesForBalance = useMemo(() => {
    if (currentSequenceSteps.length > 0) {
      return currentSequenceSteps
        .map((st) => exerciseMap.get(st.exerciseId))
        .filter((x): x is PilatesExercise => Boolean(x));
    }
    return composedFlow;
  }, [currentSequenceSteps, exerciseMap, composedFlow]);

  const weeklyZoneBalance = useMemo(
    () => computeWeeklyBodyZoneBalance(activeExercisesForBalance),
    [activeExercisesForBalance],
  );

  const swapSourceExercise = useMemo(
    () => exerciseMap.get(swapSourceId) ?? exercises[0] ?? null,
    [exerciseMap, swapSourceId, exercises],
  );

  const swappedExercise = useMemo(
    () =>
      swapSourceExercise
        ? findBusyApparatusSwap(swapSourceExercise, exercises, swapTargetApparatus)
        : null,
    [swapSourceExercise, exercises, swapTargetApparatus],
  );

  const selectedTimerPreset = useMemo(
    () =>
      TEUMBAK_MICRO_MOBILITY_TIMERS.find((t) => t.id === selectedTimerId) ??
      TEUMBAK_MICRO_MOBILITY_TIMERS[0],
    [selectedTimerId],
  );

  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = window.setInterval(() => {
      setTimerRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const consistencySummary = useMemo(() => {
    const done = stampedWeekdays.filter(Boolean).length;
    return evaluateGraceOverGuiltConsistency(done, weeklyGoalDays);
  }, [stampedWeekdays, weeklyGoalDays]);

  const activeChallenge = useMemo(
    () =>
      STUDIO_14DAY_CHALLENGES.find((c) => c.id === selectedChallengeId) ??
      STUDIO_14DAY_CHALLENGES[0],
    [selectedChallengeId],
  );

  const holdingCalc = useMemo(
    () => calculatePassHoldingExpiry(expiryInputDate, holdDays),
    [expiryInputDate, holdDays],
  );

  const filteredBenchmarks = useMemo(() => {
    const q = dirQuery.trim().toLowerCase();
    return STARTUP_ECOSYSTEM_48_BENCHMARKS.filter((entry) => {
      if (dirOrigin !== '전체' && entry.origin !== dirOrigin) return false;
      if (dirRelation !== '전체' && entry.relation !== dirRelation) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.signatureFeature.toLowerCase().includes(q) ||
        entry.internalizedModuleLabel.toLowerCase().includes(q)
      );
    });
  }, [dirOrigin, dirRelation, dirQuery]);

  const handleCopyText = (text: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => undefined);
    }
    setCopiedNotice(`${label} 문구를 복사했습니다.`);
    window.setTimeout(() => setCopiedNotice(null), 2600);
  };

  const TABS: Array<{ id: StartupHubTabId; label: string }> = [
    { id: 'composer', label: '맞춤 조합 · 스프링 리본' },
    { id: 'readiness', label: '컨디션 · 호흡 페이서' },
    { id: 'balance', label: '부위 균형 · 기구 대체' },
    { id: 'habit', label: '루틴 스탬프 · 챌린지' },
    { id: 'studio_ops', label: '홀딩 계산 · 안내문' },
    { id: 'directory', label: '국내외 48개 벤치마크' },
    { id: 'engine', label: '초고속 WASM64 · Rust 엔진' },
  ];

  const [soaSearchText, setSoaSearchText] = useState<string>('');
  const [soaApparatus, setSoaApparatus] = useState<ApparatusType | 'all'>('all');
  const soaSearchSnapshot = useMemo(
    () =>
      queryExercisesViaUltraFastSoa(exercises, {
        query: soaSearchText,
        apparatuses: soaApparatus === 'all' ? undefined : [soaApparatus],
      }),
    [exercises, soaSearchText, soaApparatus],
  );

  return (
    <section
      className={`pf-startup-mega-hub ${compactInline ? 'is-inline' : 'is-modal-sheet'}`}
      data-testid="startup-ecosystem-mega-hub"
      aria-label="아틀리에 스마트 수업·루틴·운영 통합 스튜디오"
    >
      <header className="pf-startup-hub-header">
        <div>
          <span className="pf-startup-hub-kicker">아틀리에 통합 도구함</span>
          <h2 className="pf-startup-hub-title">스마트 수업 조합 · 컨디션 · 스튜디오 도구함</h2>
          <p className="pf-startup-hub-subtitle">
            5초 맞춤 시퀀스 조합, 스프링 교체 최소화, 호흡 페이서, 만석 기구 대체, 홀딩 만료 계산까지 한곳에 모았습니다.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            className="pf-startup-hub-close-btn"
            onClick={onClose}
            aria-label="스마트 스튜디오 도구함 닫기"
          >
            닫기
          </button>
        )}
      </header>

      <nav className="pf-startup-hub-tabs" role="tablist" aria-label="스마트 도구 카테고리">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            data-testid={`startup-hub-tab-${tab.id}`}
            className={`pf-startup-hub-tab ${activeTab === tab.id ? 'is-active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {copiedNotice && (
        <div className="pf-startup-hub-toast" role="status">
          {copiedNotice}
        </div>
      )}

      {activeTab === 'composer' && (
        <div className="pf-startup-hub-panel" data-testid="startup-panel-composer">
          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">5초 맞춤 수업 조합기</h3>
                <p className="pf-startup-card-desc">
                  수업 시간·기구·집중 부위·호흡 템포를 고르면 웜업부터 마무리 이완까지 자연스러운 흐름을 즉시 짭니다.
                </p>
              </div>
              <span className="pf-startup-tag">Down Dog · Tummee 방식</span>
            </div>

            <div className="pf-startup-controls-grid">
              <label className="pf-startup-field">
                <span>수업 시간</span>
                <select
                  aria-label="맞춤 조합 수업 시간"
                  value={composerParams.durationMinutes}
                  onChange={(e) =>
                    setComposerParams((prev) => ({
                      ...prev,
                      durationMinutes: Number(e.target.value) as 15 | 30 | 50,
                    }))
                  }
                >
                  <option value={15}>15분 압축 루틴 (4동작)</option>
                  <option value={30}>30분 집중 클래스 (6동작)</option>
                  <option value={50}>50분 정규 수업 (9동작)</option>
                </select>
              </label>

              <label className="pf-startup-field">
                <span>주력 기구</span>
                <select
                  aria-label="맞춤 조합 주력 기구"
                  value={composerParams.apparatus}
                  onChange={(e) =>
                    setComposerParams((prev) => ({
                      ...prev,
                      apparatus: e.target.value as ApparatusType | 'all',
                    }))
                  }
                >
                  {Object.entries(APPARATUS_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="pf-startup-field">
                <span>집중 부위</span>
                <select
                  aria-label="맞춤 조합 집중 부위"
                  value={composerParams.focusArea}
                  onChange={(e) =>
                    setComposerParams((prev) => ({
                      ...prev,
                      focusArea: e.target.value as DownDogComposerParams['focusArea'],
                    }))
                  }
                >
                  <option value="core">심부 코어 · 복부 지지</option>
                  <option value="lower_body">둔근 · 하체 정렬</option>
                  <option value="upper_back">흉추 오픈 · 견갑 안정</option>
                  <option value="mobility">척추 분절 · 전신 이완</option>
                  <option value="full_body">전신 밸런스 협응</option>
                </select>
              </label>

              <label className="pf-startup-field">
                <span>호흡 템포</span>
                <select
                  aria-label="맞춤 조합 호흡 템포"
                  value={composerParams.breathTempo}
                  onChange={(e) =>
                    setComposerParams((prev) => ({
                      ...prev,
                      breathTempo: e.target.value as DownDogComposerParams['breathTempo'],
                    }))
                  }
                >
                  <option value="calm">차분한 이완 호흡</option>
                  <option value="standard">표준 스튜디오 리듬</option>
                  <option value="athletic">탄력 있는 코어 리듬</option>
                </select>
              </label>
            </div>

            <div className="pf-startup-composed-list">
              {composedFlow.map((ex, idx) => (
                <div key={`${ex.id}-${idx}`} className="pf-startup-composed-item">
                  <span className="pf-startup-step-num">{idx + 1}</span>
                  <div className="pf-startup-step-main">
                    <strong>{ex.nameKo || ex.nameEn}</strong>
                    <span>
                      {APPARATUS_LABELS[ex.apparatus]} · {ex.springs || '맨몸 정렬'}
                    </span>
                  </div>
                  {onSelectExercisePreview && (
                    <button
                      type="button"
                      className="pf-startup-ghost-btn"
                      onClick={() => onSelectExercisePreview(ex)}
                    >
                      3D·큐 보기
                    </button>
                  )}
                </div>
              ))}
            </div>

            {onApplyComposedExercises && (
              <div className="pf-startup-action-row">
                <button
                  type="button"
                  data-testid="apply-downdog-composed-flow-btn"
                  className="pf-startup-primary-btn"
                  onClick={() => {
                    const summaryTitle = `${APPARATUS_LABELS[composerParams.apparatus]} ${composerParams.durationMinutes}분 맞춤 시퀀스`;
                    onApplyComposedExercises(composedFlow, summaryTitle);
                    setComposerAppliedBanner(`${summaryTitle} (${composedFlow.length}개 동작)를 현재 수업 보드에 담았습니다.`);
                  }}
                >
                  이 흐름으로 수업 보드에 바로 담기 ({composedFlow.length}동작)
                </button>
                {composerAppliedBanner && (
                  <span className="pf-startup-inline-status">{composerAppliedBanner}</span>
                )}
              </div>
            )}
          </div>

          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">스프링 흐름 리본 & 1탭 교체 최소화</h3>
                <p className="pf-startup-card-desc">
                  수업 중 허리를 숙여 스프링을 바꾸는 횟수를 줄여 흐름이 끊기지 않게 정돈합니다. 첫 웜업과 마지막 마무리는 그대로 보존됩니다.
                </p>
              </div>
              <span className="pf-startup-tag">Forme 방식</span>
            </div>

            <div className="pf-startup-ribbon-metrics">
              <span>현재 스프링 변경 {springRibbon.totalTransitions}회</span>
              <span>연결 매끄러움 {springRibbon.smoothnessScore}점</span>
              {minimizedSpringPreview.afterTransitions < minimizedSpringPreview.beforeTransitions && (
                <strong className="pf-startup-highlight-text">
                  1탭 정돈 시 {minimizedSpringPreview.beforeTransitions}회 → {minimizedSpringPreview.afterTransitions}회로 단축
                </strong>
              )}
            </div>

            <div className="pf-forme-ribbon-strip" data-testid="forme-spring-ribbon-strip">
              {springRibbon.segments.map((seg) => (
                <div
                  key={`${seg.exerciseId}-${seg.stepIndex}`}
                  className={`pf-forme-ribbon-pill tone-${seg.colorTone} ${seg.changedFromPrev ? 'has-transition' : ''}`}
                >
                  <span className="pf-forme-ribbon-order">{seg.stepIndex + 1}. {seg.title}</span>
                  <span className="pf-forme-ribbon-sig">{seg.springSignature}</span>
                </div>
              ))}
            </div>

            {onApplyMinimizedSpringSteps && currentSequenceSteps.length > 3 && (
              <div className="pf-startup-action-row">
                <button
                  type="button"
                  data-testid="minimize-spring-transitions-btn"
                  className="pf-startup-secondary-btn"
                  onClick={() => onApplyMinimizedSpringSteps(minimizedSpringPreview.reorderedSteps)}
                >
                  웜업·쿨다운 유지하고 스프링 교체 최소화 적용 ({minimizedSpringPreview.beforeTransitions}회 → {minimizedSpringPreview.afterTransitions}회)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'readiness' && (
        <div className="pf-startup-hub-panel" data-testid="startup-panel-readiness">
          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">오늘 컨디션 준비도 체크인 & 권장 스프링</h3>
                <p className="pf-startup-card-desc">
                  수면과 오늘의 에너지, 뻐근한 부위를 바탕으로 무리 없는 스프링 강도와 집중 포인트를 추천합니다.
                </p>
              </div>
              <span className="pf-startup-tag">Oura · 피엣 · 다노 방식</span>
            </div>

            <div className="pf-startup-controls-grid">
              <label className="pf-startup-field">
                <span>어젯밤 수면 ({sleepHours}시간)</span>
                <input
                  type="range"
                  min={4}
                  max={9}
                  step={0.5}
                  aria-label="어젯밤 수면 시간"
                  value={sleepHours}
                  onChange={(e) => setSleepHours(Number(e.target.value))}
                />
              </label>

              <label className="pf-startup-field">
                <span>오늘 에너지 느낌</span>
                <select
                  aria-label="오늘 에너지 느낌"
                  value={energyLevel}
                  onChange={(e) => setEnergyLevel(e.target.value as ReadinessEnergyLevel)}
                >
                  <option value="drained">몸이 무겁고 피로함</option>
                  <option value="steady">차분하고 안정적임</option>
                  <option value="energized">활력이 좋고 가벼움</option>
                </select>
              </label>

              <label className="pf-startup-field">
                <span>가장 뻐근한 부위</span>
                <select
                  aria-label="가장 뻐근한 부위"
                  value={tightnessArea}
                  onChange={(e) => setTightnessArea(e.target.value as MuscleTightnessArea)}
                >
                  <option value="neck_shoulder">목 · 승모근 · 어깨</option>
                  <option value="lower_back">허리 · 골반 주변</option>
                  <option value="hip_flexor">고관절 앞쪽 · 장요근</option>
                  <option value="hamstring_calf">허벅지 뒤 · 종아리</option>
                  <option value="balanced">특별히 뻐근한 곳 없음</option>
                </select>
              </label>

              <label className="pf-startup-field">
                <span>가용 운동 시간</span>
                <select
                  aria-label="가용 운동 시간"
                  value={availableMinutes}
                  onChange={(e) => setAvailableMinutes(Number(e.target.value) as 10 | 20 | 35 | 50)}
                >
                  <option value={10}>10분 홈·매트 리셋</option>
                  <option value={20}>20분 핵심 가동성</option>
                  <option value={35}>35분 중급 밸런스</option>
                  <option value={50}>50분 정규 클래스</option>
                </select>
              </label>
            </div>

            <div className="pf-readiness-result-box" data-testid="readiness-result-box">
              <div className="pf-readiness-score-badge">
                <span>준비도</span>
                <strong>{readinessResult.score}점</strong>
              </div>
              <div className="pf-readiness-copy">
                <h4>{readinessResult.tierLabel} · {readinessResult.focusZoneLabel}</h4>
                <p>{readinessResult.recommendedSpringCaption}</p>
                <p className="pf-readiness-advice">{readinessResult.studioAdvice}</p>
              </div>
            </div>
          </div>

          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">필라테스 흉곽 호흡 페이서</h3>
                <p className="pf-startup-card-desc">
                  수업 첫 3분 센터링이나 마무리 이완 때 회원들과 호흡 박자를 시각적으로 맞출 수 있습니다.
                </p>
              </div>
              <span className="pf-startup-tag">Breathwrk · Lindywell 방식</span>
            </div>

            <div className="pf-startup-pill-row">
              {PILATES_BREATHWORK_PATTERNS.map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  className={`pf-startup-chip ${selectedBreathId === bp.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setSelectedBreathId(bp.id);
                    setBreathTickSec(0);
                  }}
                >
                  {bp.title}
                </button>
              ))}
            </div>

            <div className="pf-breath-pacer-stage">
              <div
                className="pf-breath-orb"
                style={{ transform: `scale(${breathRunning ? breathPhaseInfo.scaleRatio : 1})` }}
              >
                <strong>{breathRunning ? `${breathPhaseInfo.remainSec}초` : '준비'}</strong>
                <span>{breathRunning ? breathPhaseInfo.phaseLabel : activeBreathPattern.title}</span>
              </div>
              <div className="pf-breath-meta">
                <p>{activeBreathPattern.cueSummary}</p>
                <span>권장 시점: {activeBreathPattern.recommendedWhen}</span>
                <div className="pf-startup-action-row">
                  <button
                    type="button"
                    data-testid="toggle-breath-pacer-btn"
                    className="pf-startup-primary-btn"
                    onClick={() => {
                      setBreathRunning((prev) => !prev);
                      setBreathTickSec(0);
                    }}
                  >
                    {breathRunning ? '호흡 페이서 멈추기' : '흉곽 호흡 가이드 시작'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'balance' && (
        <div className="pf-startup-hub-panel" data-testid="startup-panel-balance">
          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">6대 부위 자극 균형 도표</h3>
                <p className="pf-startup-card-desc">
                  한쪽 부위에만 자극이 쏠리지 않도록 코어·둔근·척추 분절·견갑·하체·호흡 이완 비중을 점검합니다.
                </p>
              </div>
              <span className="pf-startup-tag">번핏 · GOWOD 방식</span>
            </div>

            <div className="pf-zone-balance-grid" data-testid="weekly-zone-balance-grid">
              {weeklyZoneBalance.map((z) => (
                <div key={z.zoneId} className="pf-zone-balance-item">
                  <div className="pf-zone-balance-top">
                    <strong>{z.label}</strong>
                    <span className={`pf-zone-status status-${z.statusLabel === '보강 권장' ? 'warn' : 'ok'}`}>
                      {z.statusLabel} ({z.sharePercent}%)
                    </span>
                  </div>
                  <div className="pf-zone-bar-track">
                    <div
                      className="pf-zone-bar-fill"
                      style={{ width: `${Math.max(8, Math.min(100, z.sharePercent * 2.2))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">만석 기구 1탭 동일 자극 대체 동작</h3>
                <p className="pf-startup-card-desc">
                  특정 기구가 사용 중이거나 홈트레이닝으로 전환해야 할 때 같은 타깃 근육과 난이도의 대체 동작을 찾아 줍니다.
                </p>
              </div>
              <span className="pf-startup-tag">플랜핏 · 콰트 방식</span>
            </div>

            <div className="pf-startup-controls-grid">
              <label className="pf-startup-field">
                <span>원래 계획한 동작</span>
                <select
                  aria-label="대체할 원본 동작 선택"
                  value={swapSourceExercise?.id ?? ''}
                  onChange={(e) => setSwapSourceId(e.target.value)}
                >
                  {exercises.slice(0, 60).map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      [{APPARATUS_LABELS[ex.apparatus]}] {ex.nameKo || ex.nameEn}
                    </option>
                  ))}
                </select>
              </label>

              <label className="pf-startup-field">
                <span>사용 가능한 기구</span>
                <select
                  aria-label="대체할 목표 기구 선택"
                  value={swapTargetApparatus}
                  onChange={(e) => setSwapTargetApparatus(e.target.value as ApparatusType)}
                >
                  <option value="mat">매트 · 소도구</option>
                  <option value="reformer">리포머</option>
                  <option value="chair">체어</option>
                  <option value="cadillac">캐딜락</option>
                  <option value="barrel">바렐</option>
                </select>
              </label>
            </div>

            {swappedExercise && (
              <div className="pf-swap-recommendation-card" data-testid="busy-apparatus-swap-result">
                <div>
                  <span className="pf-startup-kicker-inline">추천 대체 동작</span>
                  <h4>{swappedExercise.nameKo || swappedExercise.nameEn}</h4>
                  <p>
                    {APPARATUS_LABELS[swappedExercise.apparatus]} · {swappedExercise.springs || '맨몸 정렬'} · 타깃 부위:{' '}
                    {(swappedExercise.targetMuscles ?? []).slice(0, 3).join(', ') || '코어 협응'}
                  </p>
                </div>
                {onSelectExercisePreview && (
                  <button
                    type="button"
                    className="pf-startup-secondary-btn"
                    onClick={() => onSelectExercisePreview(swappedExercise)}
                  >
                    대체 동작 3D·큐 열기
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">3분 틈새 모빌리티 인터벌 타이머</h3>
                <p className="pf-startup-card-desc">
                  수업 전 대기 시간이나 책상 앞에서 짧게 관절 가동성을 깨우는 구간 타이머입니다.
                </p>
              </div>
              <span className="pf-startup-tag">틈박 타이머 · Bend 방식</span>
            </div>

            <div className="pf-startup-pill-row">
              {TEUMBAK_MICRO_MOBILITY_TIMERS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`pf-startup-chip ${selectedTimerId === preset.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setSelectedTimerId(preset.id);
                    setTimerRemainingSec(preset.totalSec);
                    setTimerRunning(false);
                  }}
                >
                  {preset.title}
                </button>
              ))}
            </div>

            <div className="pf-micro-timer-box">
              <div className="pf-micro-timer-clock">
                <strong>
                  {String(Math.floor(timerRemainingSec / 60)).padStart(2, '0')}:
                  {String(timerRemainingSec % 60).padStart(2, '0')}
                </strong>
                <span>
                  {selectedTimerPreset.workSec}초 움직임 / {selectedTimerPreset.restSec}초 호흡 · {selectedTimerPreset.rounds}라운드
                </span>
              </div>
              <ul className="pf-micro-timer-list">
                {selectedTimerPreset.movements.map((mv, i) => (
                  <li key={mv}>{i + 1}. {mv}</li>
                ))}
              </ul>
              <div className="pf-startup-action-row">
                <button
                  type="button"
                  className="pf-startup-primary-btn"
                  onClick={() => setTimerRunning((prev) => !prev)}
                >
                  {timerRunning ? '타이머 일시정지' : '인터벌 타이머 시작'}
                </button>
                <button
                  type="button"
                  className="pf-startup-ghost-btn"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerRemainingSec(selectedTimerPreset.totalSec);
                  }}
                >
                  초기화
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'habit' && (
        <div className="pf-startup-hub-panel" data-testid="startup-panel-habit">
          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">죄책감 없는 주간 아틀리에 스탬프</h3>
                <p className="pf-startup-card-desc">
                  연속 기록이 끊겨도 리셋하지 않고, 내가 정한 주간 횟수만 편안하게 채우는 긍정 루틴 보드입니다.
                </p>
              </div>
              <span className="pf-startup-tag">마이루틴 · Lindywell 방식</span>
            </div>

            <div className="pf-habit-weekday-row">
              {['월', '화', '수', '목', '금', '토', '일'].map((dayLabel, idx) => (
                <button
                  key={dayLabel}
                  type="button"
                  aria-pressed={stampedWeekdays[idx]}
                  className={`pf-habit-day-btn ${stampedWeekdays[idx] ? 'is-stamped' : ''}`}
                  onClick={() =>
                    setStampedWeekdays((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                  }
                >
                  <span>{dayLabel}</span>
                  <strong>{stampedWeekdays[idx] ? '완료' : '대기'}</strong>
                </button>
              ))}
            </div>

            <div className="pf-habit-goal-row">
              <label className="pf-startup-field-inline">
                <span>이번 주 목표 횟수</span>
                <select
                  aria-label="이번 주 목표 운동 횟수"
                  value={weeklyGoalDays}
                  onChange={(e) => setWeeklyGoalDays(Number(e.target.value))}
                >
                  <option value={2}>주 2회 가벼운 시작</option>
                  <option value={3}>주 3회 표준 밸런스</option>
                  <option value={4}>주 4회 탄탄한 루틴</option>
                  <option value={5}>주 5회 데일리 케어</option>
                </select>
              </label>
            </div>

            <div className="pf-habit-summary-banner" data-testid="grace-consistency-banner">
              <div>
                <strong>{consistencySummary.badgeTitle} ({consistencySummary.achievementRate}%)</strong>
                <p>{consistencySummary.encouragementKo}</p>
              </div>
              <button
                type="button"
                className="pf-startup-secondary-btn"
                onClick={() => handleCopyText(consistencySummary.shareCardText, '주간 루틴 달성 카드')}
              >
                달성 카드 문구 복사
              </button>
            </div>
          </div>

          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">14일 스튜디오 미니 챌린지</h3>
                <p className="pf-startup-card-desc">
                  2주 동안 하루 12~15분씩 부담 없이 완주할 수 있는 단계별 스튜디오 챌린지입니다.
                </p>
              </div>
              <span className="pf-startup-tag">챌린저스 · WellnessLiving 방식</span>
            </div>

            <div className="pf-startup-pill-row">
              {STUDIO_14DAY_CHALLENGES.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  className={`pf-startup-chip ${selectedChallengeId === ch.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedChallengeId(ch.id)}
                >
                  {ch.title}
                </button>
              ))}
            </div>

            <div className="pf-challenge-detail-box">
              <div className="pf-challenge-progress-head">
                <strong>진행도: {challengeProgressDays} / 14일 · 목표 배지: {activeChallenge.targetBadge}</strong>
                <span>하루 {activeChallenge.dailyMinutes}분 권장</span>
              </div>
              <ul className="pf-micro-timer-list">
                {activeChallenge.milestones.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
              <div className="pf-startup-action-row">
                <button
                  type="button"
                  className="pf-startup-primary-btn"
                  onClick={() => setChallengeProgressDays((d) => Math.min(14, d + 1))}
                >
                  오늘 챌린지 1일 인증하기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'studio_ops' && (
        <div className="pf-startup-hub-panel" data-testid="startup-panel-studio-ops">
          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">수강권 홀딩 만료일 즉시 계산기</h3>
                <p className="pf-startup-card-desc">
                  회원 상담 중 홀딩 일수에 따른 변경 만료일을 오차 없이 계산하고 안내 문구를 바로 복사합니다.
                </p>
              </div>
              <span className="pf-startup-tag">바디코디 · 다짐 방식</span>
            </div>

            <div className="pf-startup-controls-grid">
              <label className="pf-startup-field">
                <span>현재 수강권 만료일</span>
                <input
                  type="date"
                  aria-label="현재 수강권 만료일"
                  value={expiryInputDate}
                  onChange={(e) => setExpiryInputDate(e.target.value)}
                />
              </label>

              <label className="pf-startup-field">
                <span>홀딩 신청 일수</span>
                <select
                  aria-label="홀딩 신청 일수"
                  value={holdDays}
                  onChange={(e) => setHoldDays(Number(e.target.value))}
                >
                  <option value={7}>7일 (1주)</option>
                  <option value={14}>14일 (2주)</option>
                  <option value={21}>21일 (3주)</option>
                  <option value={30}>30일 (1개월)</option>
                </select>
              </label>
            </div>

            <div className="pf-holding-result-bar" data-testid="pass-holding-calc-result">
              <span>{holdingCalc.formattedSummaryKo}</span>
              <button
                type="button"
                className="pf-startup-secondary-btn"
                onClick={() => handleCopyText(holdingCalc.formattedSummaryKo, '홀딩 변경 만료일 안내')}
              >
                만료일 안내 복사
              </button>
            </div>
          </div>

          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">회원 단골 문의 4대 표준 안내문 원탭 복사</h3>
                <p className="pf-startup-card-desc">
                  센터 문의의 81%를 차지하는 첫 방문 준비물, 대기 공석 알림, 취소·홀딩 규정, 미방문 안부 템플릿입니다.
                </p>
              </div>
              <span className="pf-startup-tag">Momence · Arketa · 루시드 방식</span>
            </div>

            <div className="pf-faq-template-grid">
              {STUDIO_MEMBER_4_FAQ_TEMPLATES.map((tpl) => (
                <article key={tpl.id} className="pf-faq-template-card">
                  <div className="pf-faq-template-top">
                    <span className="pf-startup-kicker-inline">{tpl.categoryLabel}</span>
                    <strong>{tpl.title}</strong>
                  </div>
                  <p>{tpl.messageBody}</p>
                  <button
                    type="button"
                    className="pf-startup-ghost-btn"
                    onClick={() => handleCopyText(tpl.messageBody, tpl.title)}
                  >
                    안내문 복사
                  </button>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'directory' && (
        <div className="pf-startup-hub-panel" data-testid="startup-panel-directory">
          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">
                  국내외 직·간접 벤치마크 {STARTUP_ECOSYSTEM_48_BENCHMARKS.length}선 내재화 도감
                </h3>
                <p className="pf-startup-card-desc">
                  글로벌 플래그십부터 국내 스타트업·마이크로 유틸리티 앱의 핵심 기능까지 아틀리에 워크플로우로 통합했습니다.
                </p>
              </div>
              <span className="pf-startup-tag">{filteredBenchmarks.length}개 표시 중</span>
            </div>

            <div className="pf-directory-filter-bar">
              <div className="pf-startup-pill-row">
                {(['전체', '국내', '해외'] as const).map((org) => (
                  <button
                    key={org}
                    type="button"
                    className={`pf-startup-chip ${dirOrigin === org ? 'is-active' : ''}`}
                    onClick={() => setDirOrigin(org)}
                  >
                    {org}
                  </button>
                ))}
                {(['전체', '직접 경쟁', '간접·인접 벤처'] as const).map((rel) => (
                  <button
                    key={rel}
                    type="button"
                    className={`pf-startup-chip ${dirRelation === rel ? 'is-active' : ''}`}
                    onClick={() => setDirRelation(rel)}
                  >
                    {rel}
                  </button>
                ))}
              </div>
              <input
                type="search"
                className="pf-directory-search-input"
                aria-label="벤치마크 앱 또는 기능 검색"
                placeholder="앱 이름이나 기능 검색 (예: 스프링, 콰트, 플랜핏, 홀딩, 호흡)"
                value={dirQuery}
                onChange={(e) => setDirQuery(e.target.value)}
              />
            </div>

            <div className="pf-benchmark-directory-grid" data-testid="benchmark-48-grid">
              {filteredBenchmarks.map((item) => (
                <article key={item.id} className="pf-benchmark-dir-card">
                  <div className="pf-benchmark-dir-badges">
                    <span className="pf-dir-badge">{item.origin}</span>
                    <span className="pf-dir-badge is-subtle">{item.relation}</span>
                    <span className="pf-dir-category">{item.category}</span>
                  </div>
                  <h4>{item.name}</h4>
                  <p className="pf-dir-feature">{item.signatureFeature}</p>
                  <div className="pf-dir-footer">
                    <span>내재화: {item.internalizedModuleLabel}</span>
                    <button
                      type="button"
                      className="pf-startup-ghost-btn"
                      onClick={() => setActiveTab(item.targetActionTab)}
                    >
                      바로 실행
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'engine' && (
        <div className="pf-startup-hub-panel" data-testid="startup-panel-engine">
          <Wasm64GpuRustTelemetryHud
            catalogCount={exercises.length}
            lastSoaQueryMs={soaSearchSnapshot.elapsedMs}
          />

          <div className="pf-startup-card">
            <div className="pf-startup-card-head">
              <div>
                <h3 className="pf-startup-card-title">
                  무할당 SoA 비트마스크 · 2-그램 초고속 동작 검색기
                </h3>
                <p className="pf-startup-card-desc">
                  객체 순회와 문자열 재할당 없이 연속 32비트 비트마스크와 역색인 테이블로{' '}
                  {exercises.length.toLocaleString('ko-KR')}종 동작을 즉시 탐색합니다.
                </p>
              </div>
              <span className="pf-startup-tag" data-testid="soa-live-elapsed-badge">
                {soaSearchSnapshot.count.toLocaleString('ko-KR')}건 ·{' '}
                {soaSearchSnapshot.elapsedMs.toFixed(3)} ms ({soaSearchSnapshot.tier})
              </span>
            </div>

            <div className="pf-startup-controls-grid">
              <label className="pf-startup-field">
                <span>기구 비트마스크</span>
                <select
                  aria-label="SoA 기구 비트마스크 선택"
                  value={soaApparatus}
                  onChange={(e) => setSoaApparatus(e.target.value as ApparatusType | 'all')}
                >
                  {Object.entries(APPARATUS_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="pf-startup-field">
                <span>2-그램 역색인 검색어</span>
                <input
                  type="search"
                  className="pf-directory-search-input"
                  aria-label="초고속 SoA 동작 검색어"
                  placeholder="동작명·근육·스프링 즉시 탐색 (예: 풋워크, 둔근, 2R)"
                  value={soaSearchText}
                  onChange={(e) => setSoaSearchText(e.target.value)}
                />
              </label>
            </div>

            <div className="pf-startup-composed-list">
              {soaSearchSnapshot.items.slice(0, 6).map((ex, idx) => (
                <div key={`soa-${ex.id}`} className="pf-startup-composed-item">
                  <span className="pf-startup-step-num">{idx + 1}</span>
                  <div className="pf-startup-step-main">
                    <strong>{ex.nameKo || ex.nameEn}</strong>
                    <span>
                      {APPARATUS_LABELS[ex.apparatus]} · {ex.springs || '맨몸 정렬'}
                    </span>
                  </div>
                  {onSelectExercisePreview && (
                    <button
                      type="button"
                      className="pf-startup-ghost-btn"
                      onClick={() => onSelectExercisePreview(ex)}
                    >
                      3D·큐 보기
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default StartupEcosystemMegaHub;
