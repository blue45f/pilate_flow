import { ExerciseMotionArtwork } from './ExerciseMotionArtwork';
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bookmark,
  CalendarDays,
  CalendarRange,
  Check,
  Clock3,
  Compass,
  Copy,
  Library,
  Orbit,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Ticket,
  Wand2,
  X,
} from 'lucide-react';
import { LightDismissDialog } from './LightDismissDialog';
import { APPARATUS_LABELS } from '../data/pilatesCatalog';
import {
  CATALOG_SOURCE_TITLES,
  inferMovementCareTags,
  MOVEMENT_CARE_TAG_LABELS,
  resolveFullUnifiedExercisePool,
} from '../data/completePilatesSpecialtyRepertoire';
import { BRAND_SPRING_OPTIONS, formatBrandSpringEquivalent } from '../utils/brandSpringConverter';
import { isImeComposing } from '../utils/imeGuard';
import { teachingView } from '../features/exerciseTheory/presentation';
import { matchesDiscoverySearch } from '../utils/discoverySearch';
import { analyzeExerciseKinesiology } from '../utils/pilatesKinesiologyIntelligence';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import { isRestStep } from '../utils/sequenceEngine';
import {
  computeSessionChainAndTransitionAnalytics,
  setPendingBinderSavedFlowFilter,
  type SessionChainTransitionAnalytics,
} from '../utils/sessionChainTransitionAnalytics';
import { prefetchSequenceLeadMeshesOffThread } from '../utils/atelierGlbViewportGeometry';
import { copyTextToClipboardSafe } from '../utils/groupSessionSummaryNote';
import {
  buildCoreBalance5MinMatPointFromRatios,
  formatInstructor5MinMatClosingBriefKo,
  type MemberCoreBalance5MinMatPoint,
} from '../utils/memberHomeCareRecap';
import { getRoutineTagsForId, useStudioRoutineTags } from '../utils/studioRoutineTags';
import type { ActiveWorkspaceTab } from '../store/usePilatesStore';
import { usePilatesStore } from '../store/usePilatesStore';
import type { PilatesExercise, SavedSequence } from '../types/pilates';

const LazyRealTimeAiCoachDialog = lazy(() =>
  import('./RealTimeAiCoachStudio').then((m) => ({ default: m.RealTimeAiCoachDialog })),
);
const LazySequenceGlbRehearsalDialog = lazy(() =>
  import('./SequenceGlbRehearsalDialog').then((m) => ({
    default: m.SequenceGlbRehearsalDialog,
  })),
);

const BRAND_SPRING_OPTION_BY_ID = new Map(BRAND_SPRING_OPTIONS.map((opt) => [opt.id, opt]));

interface CachedCmdkExerciseSearchFields {
  readonly signature: string;
  readonly fields: readonly string[];
}

const CMDK_EXERCISE_SEARCH_FIELDS_CACHE = new WeakMap<
  PilatesExercise,
  CachedCmdkExerciseSearchFields
>();

function getCmdkExerciseSearchFields(ex: PilatesExercise): readonly string[] {
  const signature = `${ex.id}|${ex.nameKo}|${ex.nameEn}|${ex.apparatus}|${ex.springs ?? ''}|${ex.isUnilateral ? '1' : '0'}|${ex.targetMuscles.length}|${ex.cues[0] ?? ''}|${ex.layers.easy}|${ex.layers.hard}`;
  const cached = CMDK_EXERCISE_SEARCH_FIELDS_CACHE.get(ex);
  if (cached && cached.signature === signature) {
    return cached.fields;
  }
  const kin = analyzeExerciseKinesiology(ex);
  const careLabels = inferMovementCareTags(ex).map((tag) => MOVEMENT_CARE_TAG_LABELS[tag]);
  const fields: readonly string[] = [
    ex.nameKo,
    ex.nameEn,
    CATALOG_SOURCE_TITLES.get(ex.id) ?? '',
    APPARATUS_LABELS[ex.apparatus].ko,
    ex.springs ?? '',
    ex.isUnilateral ? '단측 편측 좌우대칭' : '양측 동시',
    ...careLabels,
    ...ex.targetMuscles,
    ...kin.stabilizersKo,
    ...ex.cues,
    kin.commonFaultKo,
    kin.correctionCueKo,
    ex.layers.easy,
    ex.layers.hard,
  ];
  CMDK_EXERCISE_SEARCH_FIELDS_CACHE.set(ex, { signature, fields });
  return fields;
}

export type CmdkSequenceFilterMode = 'all' | 'high-efficiency' | 'balanced-chain';

export interface StudioCommandPaletteProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onNavigateTab: (tab: ActiveWorkspaceTab) => void;
  readonly onLoadSequence: (sequenceId: string) => void;
  readonly onSwitchPortalRole: (role: 'instructor' | 'member') => void;
  readonly onInspectExercise3D: (exercise: PilatesExercise) => void;
  readonly onOpenNewIdea: () => void;
  readonly canStartLiveStage: boolean;
}

export const StudioCommandPalette: React.FC<StudioCommandPaletteProps> = ({
  open,
  onClose,
  onNavigateTab,
  onLoadSequence,
  onSwitchPortalRole,
  onInspectExercise3D,
  onOpenNewIdea,
  canStartLiveStage,
}) => {
  const exercises = usePilatesStore((s) => s.exercises);
  const savedSequences = usePilatesStore((s) => s.savedSequences);
  const activeSteps = usePilatesStore((s) => s.activeSteps);
  const reformerBrand = usePilatesStore((s) => s.reformerBrand);
  const setReformerBrand = usePilatesStore((s) => s.setReformerBrand);
  const appendExerciseToSequence = usePilatesStore((s) => s.appendExerciseToSequence);
  const routineTagState = useStudioRoutineTags();

  const [query, setQuery] = useState('');
  const [seqFilter, setSeqFilter] = useState<CmdkSequenceFilterMode>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedHomeCareSeqId, setCopiedHomeCareSeqId] = useState<string | null>(null);
  const [homeCareFallbackText, setHomeCareFallbackText] = useState<string | null>(null);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [aiCoachTarget, setAiCoachTarget] = useState<PilatesExercise | null>(null);
  const [rehearsalTarget, setRehearsalTarget] = useState<SavedSequence | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const unifiedPool = useMemo(
    () => (exercises.length >= 100 ? resolveFullUnifiedExercisePool(exercises) : exercises),
    [exercises],
  );

  const exercisesById = useMemo(
    () => new Map(unifiedPool.map((ex) => [ex.id, ex])),
    [unifiedPool],
  );


  const sequenceAnalyticsById = useMemo(() => {
    const map = new Map<string, SessionChainTransitionAnalytics>();
    for (const seq of savedSequences) {
      map.set(
        seq.id,
        computeSessionChainAndTransitionAnalytics({
          steps: seq.steps,
          exercisesById,
        }),
      );
    }
    return map;
  }, [savedSequences, exercisesById]);

  const sequenceHomeCarePointById = useMemo(() => {
    const map = new Map<string, MemberCoreBalance5MinMatPoint>();
    for (const seq of savedSequences) {
      const an = sequenceAnalyticsById.get(seq.id);
      map.set(
        seq.id,
        buildCoreBalance5MinMatPointFromRatios(
          {
            anteriorPct: an?.anteriorRatioPct ?? 50,
            posteriorPct: an?.posteriorRatioPct ?? 50,
          },
          { exercises: unifiedPool },
        ),
      );
    }
    return map;
  }, [savedSequences, sequenceAnalyticsById, unifiedPool]);

  const sequenceFilterCounts = useMemo(() => {
    let highEfficiencyCount = 0;
    let balancedChainCount = 0;
    for (const seq of savedSequences) {
      const an = sequenceAnalyticsById.get(seq.id);
      if (!an) continue;
      if (an.transitionEfficiencyScore >= 85) highEfficiencyCount += 1;
      if (an.chainBalanceFocus === 'balanced') balancedChainCount += 1;
    }
    return {
      allCount: savedSequences.length,
      highEfficiencyCount,
      balancedChainCount,
    };
  }, [savedSequences, sequenceAnalyticsById]);

  const activeExerciseIds = useMemo(
    () => new Set(activeSteps.filter((st) => !isRestStep(st)).map((st) => st.exerciseId)),
    [activeSteps],
  );

  const matchedExercises = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return exercises.slice(0, 6);
    }
    const matched: PilatesExercise[] = [];
    for (const ex of unifiedPool) {
      if (matchesDiscoverySearch(getCmdkExerciseSearchFields(ex), trimmed)) {
        matched.push(ex);
        if (matched.length >= 10) break;
      }
    }
    return matched;
  }, [exercises, unifiedPool, query]);

  const isSequenceEfficiencySearchIntent = useMemo(
    () => /고효율|전환\s*효율|무전환|85점|85\+|전·후면|체인\s*균형/.test(query.trim()),
    [query],
  );

  const matchedSequences = useMemo(() => {
    const trimmed = query.trim();
    const queryFiltered = !trimmed
      ? [...savedSequences]
      : savedSequences.filter((seq) => {
          const tags = getRoutineTagsForId(routineTagState, seq.id);
          const analytics = sequenceAnalyticsById.get(seq.id);
          const homeCarePt = sequenceHomeCarePointById.get(seq.id);
          const apparatusLabelKo =
            seq.apparatus === 'mixed'
              ? '복합 기구'
              : APPARATUS_LABELS[seq.apparatus]?.ko ?? seq.apparatus;
          return matchesDiscoverySearch(
            [
              seq.title,
              seq.subtitle ?? '',
              seq.apparatus,
              apparatusLabelKo,
              `Lv ${seq.level}`,
              `${seq.targetMinutes}분`,
              ...(seq.focusTags ?? []),
              ...tags.flatMap((tag) => [tag, `#${tag}`]),
              ...(homeCarePt
                ? [
                    '5분 매트 복습',
                    '5분 홈케어',
                    homeCarePt.shortSummaryPillKo,
                    homeCarePt.complementaryFocusKo,
                    homeCarePt.matchedMatExerciseNameKo,
                  ]
                : []),
              ...(analytics
                ? [
                    analytics.chainBalanceLabelKo,
                    analytics.efficiencyGradeKo,
                    `${analytics.anteriorRatioPct}:${analytics.posteriorRatioPct}`,
                    `전·후면 ${analytics.anteriorRatioPct}:${analytics.posteriorRatioPct}`,
                    `전면 ${analytics.anteriorRatioPct}%`,
                    `후면 ${analytics.posteriorRatioPct}%`,
                    `전환 효율 ${analytics.transitionEfficiencyScore}점`,
                    `전환 ${analytics.totalTransitionCount}회`,
                    analytics.totalTransitionCount === 0 ? '무전환 전환 0회' : '',
                    analytics.transitionEfficiencyScore >= 85
                      ? '고효율 시퀀스 85점 이상 85+'
                      : '',
                    analytics.chainBalanceFocus === 'balanced'
                      ? '체인 균형 전·후면 균형'
                      : analytics.chainBalanceFocus === 'anterior-dominant'
                        ? '전면 우세'
                        : '후면 우세',
                  ]
                : []),
            ],
            trimmed,
          );
        });

    const modeFiltered = queryFiltered.filter((seq) => {
      if (seqFilter === 'all') return true;
      const analytics = sequenceAnalyticsById.get(seq.id);
      if (!analytics) return false;
      if (seqFilter === 'high-efficiency') {
        return analytics.transitionEfficiencyScore >= 85;
      }
      return analytics.chainBalanceFocus === 'balanced';
    });

    const sortByHighEfficiency =
      seqFilter === 'high-efficiency' || /고효율|전환\s*효율|무전환|85점|85\+/.test(trimmed);
    const sortByBalancedChain =
      seqFilter === 'balanced-chain' || (!sortByHighEfficiency && /전·후면\s*균형|체인\s*균형/.test(trimmed));

    if (sortByHighEfficiency) {
      modeFiltered.sort((a, b) => {
        const anA = sequenceAnalyticsById.get(a.id);
        const anB = sequenceAnalyticsById.get(b.id);
        const scoreDiff = (anB?.transitionEfficiencyScore ?? 0) - (anA?.transitionEfficiencyScore ?? 0);
        if (scoreDiff !== 0) return scoreDiff;
        return Math.abs(50 - (anA?.anteriorRatioPct ?? 50)) - Math.abs(50 - (anB?.anteriorRatioPct ?? 50));
      });
    } else if (sortByBalancedChain) {
      modeFiltered.sort((a, b) => {
        const anA = sequenceAnalyticsById.get(a.id);
        const anB = sequenceAnalyticsById.get(b.id);
        const diffA = Math.abs(50 - (anA?.anteriorRatioPct ?? 50));
        const diffB = Math.abs(50 - (anB?.anteriorRatioPct ?? 50));
        if (diffA !== diffB) return diffA - diffB;
        return (anB?.transitionEfficiencyScore ?? 0) - (anA?.transitionEfficiencyScore ?? 0);
      });
    }

    return modeFiltered.slice(0, seqFilter === 'all' && !trimmed ? 4 : 6);
  }, [
    savedSequences,
    query,
    routineTagState,
    seqFilter,
    sequenceAnalyticsById,
    sequenceHomeCarePointById,
  ]);

  const quickTabs: ReadonlyArray<{
    id: string;
    label: string;
    detail: string;
    icon: React.ReactNode;
    onSelect: () => void;
  }> = [
    {
      id: 'workbench',
      label: '오늘의 수업 설계',
      detail: '3D 동작 배치 · 시간 밸런스',
      icon: <CalendarDays size={16} strokeWidth={1.5} aria-hidden="true" />,
      onSelect: () => {
        onNavigateTab('workbench');
        onClose();
      },
    },
    {
      id: 'atlas',
      label: '동작 라이브러리 · 3D 비교',
      detail: `${exercises.length}종 동작 · 360° 비교함`,
      icon: <Library size={16} strokeWidth={1.5} aria-hidden="true" />,
      onSelect: () => {
        onNavigateTab('atlas');
        onClose();
      },
    },
    {
      id: 'stage',
      label: canStartLiveStage ? '수업 진행하기' : '수업 준비하기',
      detail: canStartLiveStage ? '타이머와 다음 동작 확인' : '동작을 추가하고 수업 구성',
      icon: <Play size={16} strokeWidth={1.5} aria-hidden="true" />,
      onSelect: () => {
        onNavigateTab(canStartLiveStage ? 'stage' : 'workbench');
        onClose();
      },
    },
    {
      id: 'schedule',
      label: '강사 주간 일정 · AI 편성',
      detail: '미연결 수업 자동 구성',
      icon: <CalendarRange size={16} strokeWidth={1.5} aria-hidden="true" />,
      onSelect: () => {
        onNavigateTab('schedule');
        onClose();
      },
    },
    {
      id: 'binder',
      label: '저장한 수업',
      detail: `수업안 ${savedSequences.length}개`,
      icon: <Bookmark size={16} strokeWidth={1.5} aria-hidden="true" />,
      onSelect: () => {
        onNavigateTab('binder');
        onClose();
      },
    },
    {
      id: 'history',
      label: '수업 진행 기록 · 인사이트',
      detail: '최근 진행 내역 확인',
      icon: <Clock3 size={16} strokeWidth={1.5} aria-hidden="true" />,
      onSelect: () => {
        onNavigateTab('history');
        onClose();
      },
    },
    {
      id: 'member',
      label: '회원 수업 예약 · 기구 자리 포털',
      detail: '회원 시점 360° 미리보기 확인',
      icon: <Ticket size={16} strokeWidth={1.5} aria-hidden="true" />,
      onSelect: () => {
        onSwitchPortalRole('member');
        onClose();
      },
    },
    {
      id: 'ai-coach',
      label: '실시간 AI 동작·호흡 코치',
      detail: '온디바이스 60fps 정렬·템포·횟수 코칭',
      icon: <Activity size={16} strokeWidth={1.5} aria-hidden="true" />,
      onSelect: () => {
        setAiCoachTarget(exercises[0] ?? null);
      },
    },
    {
      id: 'idea',
      label: '새 동작 아이디어 메모 작성',
      detail: '나만의 변형 동작 빠른 기록',
      icon: <Wand2 size={16} strokeWidth={1.5} aria-hidden="true" />,
      onSelect: () => {
        onClose();
        onOpenNewIdea();
      },
    },
  ];

  const trimmedQuery = query.trim();
  const filteredTabs = trimmedQuery
    ? quickTabs.filter((item) => matchesDiscoverySearch([item.label, item.detail], trimmedQuery))
    : quickTabs;

  const handleQuickAddExercise = (exercise: PilatesExercise) => {
    ensureWorldExercisesInStore([exercise]);
    const beforeCount = usePilatesStore.getState().activeSteps.length;
    appendExerciseToSequence(exercise.id, exercise.blockCategory);
    const afterState = usePilatesStore.getState();
    const added =
      afterState.activeSteps.length === beforeCount + 1 &&
      afterState.activeSteps.at(-1)?.exerciseId === exercise.id;
    if (added) {
      setJustAddedId(exercise.id);
      setFeedback(`'${exercise.nameKo}' 동작을 현재 수업안 끝에 담았습니다.`);
    } else {
      setFeedback(
        afterState.generationError ||
          `'${exercise.nameKo}' 추가 전 현재 수업 기구·난이도 조건을 확인해 주세요.`,
      );
    }
  };

  const handleLoadSequence = (seqId: string) => {
    // App owns the exit decision; do not replace an active class before it resolves.
    onLoadSequence(seqId);
    onClose();
  };

  const handleOpenSequenceRehearsal3D = (seq: SavedSequence) => {
    if (seq.steps.length > 0) {
      prefetchSequenceLeadMeshesOffThread({
        steps: seq.steps,
        exercisesById,
      });
    }
    setRehearsalTarget(seq);
  };

  const handleCopySequenceHomeCareBrief = async (seq: SavedSequence) => {
    const point =
      sequenceHomeCarePointById.get(seq.id) ??
      buildCoreBalance5MinMatPointFromRatios(
        { anteriorPct: 50, posteriorPct: 50 },
        { exercises: unifiedPool },
      );
    const copyText = formatInstructor5MinMatClosingBriefKo({
      sequenceTitleKo: seq.title,
      point,
    });
    const ok = await copyTextToClipboardSafe(copyText);
    setCopiedHomeCareSeqId(seq.id);
    setHomeCareFallbackText(ok ? null : copyText);
    setFeedback(`'${seq.title}' 수업 후 5분 매트 복습 안내문을 복사했습니다.`);
  };

  const prioritizeSequenceNavigation =
    seqFilter !== 'all' || (isSequenceEfficiencySearchIntent && matchedSequences.length > 0);

  const navigableItems = useMemo(() => {
    const items: Array<{
      key: string;
      runPrimary: () => void;
      runSecondary?: () => void;
    }> = [];
    const pushSequences = () => {
      for (const seq of matchedSequences) {
        items.push({
          key: `seq:${seq.id}`,
          runPrimary: () => handleLoadSequence(seq.id),
          runSecondary: () => handleOpenSequenceRehearsal3D(seq),
        });
      }
    };
    const pushExercises = () => {
      for (const ex of matchedExercises) {
        items.push({
          key: `ex:${ex.id}`,
          runPrimary: () => {
            onClose();
            onInspectExercise3D(ex);
          },
          runSecondary: () => handleQuickAddExercise(ex),
        });
      }
    };
    if (prioritizeSequenceNavigation) {
      pushSequences();
      pushExercises();
    } else {
      pushExercises();
      pushSequences();
    }
    for (const tab of filteredTabs) {
      items.push({
        key: `tab:${tab.id}`,
        runPrimary: tab.onSelect,
      });
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchedExercises, matchedSequences, filteredTabs, prioritizeSequenceNavigation]);

  const safeActiveIndex =
    navigableItems.length > 0 ? Math.min(activeIndex, navigableItems.length - 1) : -1;
  const activeItemKey = safeActiveIndex >= 0 ? navigableItems[safeActiveIndex]?.key : null;

  if (!open) return null;

  return (
    <LightDismissDialog
      open={open}
      onClose={onClose}
      title="스튜디오 빠른 실행 · 통합 검색"
      subtitle="동작 3D 확인·수업 즉시 추가·화면 이동·기구 브랜드 스프링 기준을 한곳에서 제어합니다 (단축키 ⌘K / Ctrl+K)"
      maxWidth="680px"
      className="pf-cmdk-dialog"
    >
      <div className="pf-cmdk-palette" data-testid="studio-command-palette">
        <label className="pf-cmdk-search-box">
          <Search size={16} strokeWidth={1.5} aria-hidden="true" />
          <span className="sr-only">동작·저장한 수업·메뉴 통합 검색</span>
          <input
            ref={inputRef}
            type="search"
            data-testid="studio-command-palette-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(event) => {
              if (isImeComposing(event)) return;
              if (navigableItems.length === 0) return;
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActiveIndex((prev) => (prev + 1) % navigableItems.length);
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActiveIndex(
                  (prev) => (prev - 1 + navigableItems.length) % navigableItems.length,
                );
              } else if (event.key === 'Enter' && safeActiveIndex >= 0) {
                event.preventDefault();
                const target = navigableItems[safeActiveIndex];
                if (!target) return;
                if (event.shiftKey && target.runSecondary) {
                  target.runSecondary();
                } else {
                  target.runPrimary();
                }
              }
            }}
            placeholder="동작 이름, 기구, 부위, #태그, 저장한 수업 검색"
          />
          {query ? (
            <button
              type="button"
              className="pf-cmdk-clear-btn"
              aria-label="검색어 지우기"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
            >
              <X size={15} strokeWidth={1.5} aria-hidden="true" />
            </button>
          ) : (
            <span className="pf-cmdk-kbd-hint" aria-hidden="true">
              / · ↑↓ · Enter
            </span>
          )}
        </label>

        {feedback && (
          <p className="pf-cmdk-feedback" role="status" aria-live="polite">
            <Check size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>{feedback}</span>
          </p>
        )}
        {homeCareFallbackText && (
          <textarea
            readOnly
            rows={3}
            data-testid="cmdk-homecare-copy-preview"
            aria-label="5분 매트 복습 안내문 미리보기"
            value={homeCareFallbackText}
            style={{
              width: '100%',
              margin: '0 0 8px',
              padding: '8px 10px',
              borderRadius: '10px',
              border: '1px solid rgba(30, 70, 54, 0.22)',
              background: '#FAF8F3',
              color: '#1C1B18',
              fontSize: '0.75rem',
              lineHeight: 1.45,
              resize: 'vertical',
            }}
          />
        )}

        <section className="pf-cmdk-section" aria-label="동작 검색 및 즉시 추가">
          <div className="pf-cmdk-section__head">
            <span>3D 동작 빠른 탐색 · 수업안 즉시 담기</span>
            <small>
              {query.trim() ? `검색 결과 ${matchedExercises.length}건` : '대표 추천 동작'}
            </small>
          </div>
          {matchedExercises.length > 0 ? (
            <ul className="pf-cmdk-exercise-list">
              {matchedExercises.map((ex) => {
                const { observe, illustrate, setup } = teachingView(ex);
                const canAnalyze = !observe && !illustrate && !setup;
                const inSeq = activeExerciseIds.has(ex.id) || justAddedId === ex.id;
                const brandSpring = formatBrandSpringEquivalent(
                  ex.springs,
                  reformerBrand,
                  ex.apparatus,
                );
                const isKbActive = activeItemKey === `ex:${ex.id}`;
                return (
                  <li
                    key={ex.id}
                    className={`pf-cmdk-exercise-row ${isKbActive ? 'is-kb-active' : ''}`.trim()}
                    data-testid={`cmdk-ex-${ex.id}`}
                    data-kb-active={isKbActive || undefined}
                  >
                    <ExerciseMotionArtwork exercise={ex} className="pf-cmdk-exercise-thumb" />
                    <div className="pf-cmdk-exercise-meta">
                      <strong>{ex.nameKo}</strong>
                      <small>
                        {APPARATUS_LABELS[ex.apparatus].ko} · Lv {ex.level} ·{' '}
                        {brandSpring.equivalentLabelKo}
                      </small>
                    </div>
                    <div className="pf-cmdk-exercise-actions">
                      {canAnalyze && (
                        <button
                          type="button"
                          className="pf-cmdk-btn-ghost"
                          data-testid={`cmdk-ai-coach-${ex.id}`}
                          aria-label={`${ex.nameKo} 카메라로 내 동작 보기`}
                          onClick={() => setAiCoachTarget(ex)}
                        >
                          <Activity size={14} strokeWidth={1.5} aria-hidden="true" />
                          <span>카메라 분석</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="pf-cmdk-btn-ghost"
                        aria-label={`${ex.nameKo} ${illustrate ? '원리 그림' : '시범'} 보기`}
                        onClick={() => {
                          onClose();
                          onInspectExercise3D(ex);
                        }}
                      >
                        <Compass size={14} strokeWidth={1.5} aria-hidden="true" />
                        <span>{illustrate ? '원리 그림' : '시범 보기'}</span>
                      </button>
                      <button
                        type="button"
                        className={`pf-cmdk-btn-add ${inSeq ? 'is-added' : ''}`.trim()}
                        aria-label={`${ex.nameKo} 현재 수업안에 추가`}
                        onClick={() => handleQuickAddExercise(ex)}
                      >
                        {inSeq ? (
                          <Check size={14} strokeWidth={1.5} aria-hidden="true" />
                        ) : (
                          <Plus size={14} strokeWidth={1.5} aria-hidden="true" />
                        )}
                        <span>{inSeq ? '담김' : '수업 추가'}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="pf-cmdk-empty">
              일치하는 동작이 없어요. 기구 이름이나 운동할 부위로 찾아보세요.
            </p>
          )}
        </section>

        {savedSequences.length > 0 && (
          <section className="pf-cmdk-section" aria-label="저장한 수업 불러오기">
            <div
              className="pf-cmdk-section__head"
              style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}
            >
              <span>저장한 수업 불러오기</span>
              <div
                data-testid="cmdk-seq-efficiency-filter-bar"
                role="group"
                aria-label="저장한 수업 체인·전환 효율 빠른 필터"
                style={{
                  display: 'inline-flex',
                  flexWrap: 'wrap',
                  gap: '4px',
                  marginLeft: 'auto',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {(
                  [
                    {
                      id: 'all' as const,
                      label: `전체 (${sequenceFilterCounts.allCount})`,
                    },
                    {
                      id: 'high-efficiency' as const,
                      label: `고효율 전환 85점+ (${sequenceFilterCounts.highEfficiencyCount})`,
                    },
                    {
                      id: 'balanced-chain' as const,
                      label: `전·후면 균형 (${sequenceFilterCounts.balancedChainCount})`,
                    },
                  ] as const
                ).map((opt) => {
                  const active = seqFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`cmdk-seq-filter-${opt.id}`}
                      aria-pressed={active}
                      onClick={() => {
                        setSeqFilter(opt.id);
                        setActiveIndex(0);
                      }}
                      style={{
                        padding: '3px 9px',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: active
                          ? '1px solid #1E4636'
                          : '1px solid rgba(28, 27, 24, 0.14)',
                        background: active ? '#1E4636' : '#FAF8F3',
                        color: active ? '#FFFFFF' : '#585248',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  data-testid="cmdk-open-binder-flow-filter-btn"
                  onClick={() => {
                    const targetFilter =
                      seqFilter === 'balanced-chain' ? 'balanced-chain' : 'high-efficiency';
                    setPendingBinderSavedFlowFilter(targetFilter);
                    onNavigateTab('binder');
                    onClose();
                  }}
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: '1px solid rgba(30, 70, 54, 0.24)',
                    background: '#EEF3ED',
                    color: '#1E4636',
                  }}
                >
                  {seqFilter === 'balanced-chain' ? '바인더 균형 목록' : '바인더 고효율 목록'}
                </button>
              </div>
              <small>{matchedSequences.length}개</small>
            </div>
            {matchedSequences.length > 0 ? (
              <div className="pf-cmdk-seq-grid">
                {matchedSequences.map((seq) => {
                  const isKbActive = activeItemKey === `seq:${seq.id}`;
                  const seqTags = getRoutineTagsForId(routineTagState, seq.id);
                  const seqAnalytics = sequenceAnalyticsById.get(seq.id);
                  const isHighEfficiency =
                    (seqAnalytics?.transitionEfficiencyScore ?? 0) >= 85;
                  const seqApparatusKo =
                    seq.apparatus === 'mixed'
                      ? '복합 기구'
                      : APPARATUS_LABELS[seq.apparatus]?.ko ?? seq.apparatus;
                  const triggerSeqPrefetch = () => {
                    if (seq.steps.length > 0) {
                      prefetchSequenceLeadMeshesOffThread({
                        steps: seq.steps,
                        exercisesById,
                      });
                    }
                  };
                  return (
                    <div
                      key={seq.id}
                      style={{
                        display: 'flex',
                        alignItems: 'stretch',
                        gap: '6px',
                      }}
                    >
                      <button
                        type="button"
                        data-testid={`cmdk-seq-card-${seq.id}`}
                        className={`pf-cmdk-seq-card ${isKbActive ? 'is-kb-active' : ''}`.trim()}
                        data-kb-active={isKbActive || undefined}
                        aria-label={`${seq.title} 불러오기`}
                        style={{ flex: 1, minWidth: 0 }}
                        onPointerEnter={triggerSeqPrefetch}
                        onClick={() => handleLoadSequence(seq.id)}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <strong>{seq.title}</strong>
                          <small>
                            {seqApparatusKo} · {seq.targetMinutes}분 · Lv {seq.level} · 동작{' '}
                            {seq.steps.filter((st) => !isRestStep(st)).length}개
                            {seqTags.length > 0
                              ? ` · ${seqTags.map((t) => `#${t}`).join(' ')}`
                              : ''}
                          </small>
                          {seqAnalytics && seqAnalytics.executedExerciseCount > 0 && (
                            <span
                              style={{
                                display: 'inline-flex',
                                flexWrap: 'wrap',
                                gap: '5px',
                                marginTop: '2px',
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              <span
                                data-testid={`cmdk-seq-chain-badge-${seq.id}`}
                                data-anterior-pct={String(seqAnalytics.anteriorRatioPct)}
                                data-posterior-pct={String(seqAnalytics.posteriorRatioPct)}
                                data-chain-focus={seqAnalytics.chainBalanceFocus}
                                style={{
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  padding: '2px 7px',
                                  borderRadius: '999px',
                                  background:
                                    seqAnalytics.chainBalanceFocus === 'balanced'
                                      ? '#EEF3ED'
                                      : '#F6EAE4',
                                  color:
                                    seqAnalytics.chainBalanceFocus === 'balanced'
                                      ? '#1E4636'
                                      : '#9C4A32',
                                }}
                              >
                                전·후면 {seqAnalytics.anteriorRatioPct}:
                                {seqAnalytics.posteriorRatioPct}
                              </span>
                              <span
                                data-testid={`cmdk-seq-efficiency-badge-${seq.id}`}
                                data-efficiency-score={String(
                                  seqAnalytics.transitionEfficiencyScore,
                                )}
                                data-high-efficiency={String(isHighEfficiency)}
                                data-transition-count={String(seqAnalytics.totalTransitionCount)}
                                style={{
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  padding: '2px 7px',
                                  borderRadius: '999px',
                                  background: isHighEfficiency ? '#EEF3ED' : '#F4EFE6',
                                  color: isHighEfficiency ? '#1E4636' : '#585248',
                                }}
                              >
                                전환 효율 {seqAnalytics.transitionEfficiencyScore}점 ·{' '}
                                {seqAnalytics.efficiencyGradeKo} (전환{' '}
                                {seqAnalytics.totalTransitionCount}회)
                              </span>
                            </span>
                          )}
                        </div>
                        <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        data-testid={`cmdk-seq-rehearse-3d-${seq.id}`}
                        aria-label={`${seq.title} 3D 연속 리허설 열기`}
                        title="현재 작업대 초안을 덮어쓰지 않고 3D 연속 리허설 열기 (Shift+Enter)"
                        onPointerEnter={triggerSeqPrefetch}
                        onFocus={triggerSeqPrefetch}
                        onClick={() => handleOpenSequenceRehearsal3D(seq)}
                        style={{
                          display: 'inline-flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px',
                          padding: '8px 10px',
                          borderRadius: '13px',
                          border: '1px solid rgba(30, 70, 54, 0.22)',
                          background: '#FAF8F3',
                          color: '#1E4636',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          flexShrink: 0,
                          wordBreak: 'keep-all',
                        }}
                      >
                        <Orbit size={15} strokeWidth={1.65} aria-hidden="true" />
                        <span>3D 리허설</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`cmdk-seq-copy-homecare-${seq.id}`}
                        aria-label={`${seq.title} 5분 매트 복습 안내 복사`}
                        title="수업 후 5분 매트 코어 밸런스 복습 안내문 복사"
                        onClick={() => {
                          void handleCopySequenceHomeCareBrief(seq);
                        }}
                        style={{
                          display: 'inline-flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px',
                          padding: '8px 10px',
                          borderRadius: '13px',
                          border: '1px solid rgba(30, 70, 54, 0.22)',
                          background: copiedHomeCareSeqId === seq.id ? '#EEF3ED' : '#FAF8F3',
                          color: '#1E4636',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          flexShrink: 0,
                          wordBreak: 'keep-all',
                        }}
                      >
                        {copiedHomeCareSeqId === seq.id ? (
                          <Check size={15} strokeWidth={1.7} aria-hidden="true" />
                        ) : (
                          <Copy size={15} strokeWidth={1.65} aria-hidden="true" />
                        )}
                        <span>{copiedHomeCareSeqId === seq.id ? '복사됨' : '5분 복습'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                className="pf-cmdk-empty"
                data-testid="cmdk-seq-filter-empty"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <span>선택한 체인·전환 효율 조건에 맞는 저장 수업이 없습니다.</span>
                {(seqFilter !== 'all' || Boolean(query.trim())) && (
                  <button
                    type="button"
                    data-testid="cmdk-seq-reset-filter-btn"
                    onClick={() => {
                      setSeqFilter('all');
                      setQuery('');
                      setActiveIndex(0);
                      inputRef.current?.focus();
                    }}
                    style={{
                      padding: '3px 9px',
                      borderRadius: '999px',
                      border: '1px solid rgba(30, 70, 54, 0.24)',
                      background: '#FAF8F3',
                      color: '#1E4636',
                      fontSize: '0.73rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    조건 초기화
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {filteredTabs.length > 0 && (
          <section className="pf-cmdk-section" aria-label="작업실 화면 바로 이동">
            <div className="pf-cmdk-section__head">
              <span>작업실 화면 바로 이동</span>
            </div>
            <div className="pf-cmdk-nav-grid">
              {filteredTabs.map((item) => {
                const isKbActive = activeItemKey === `tab:${item.id}`;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`pf-cmdk-nav-card ${isKbActive ? 'is-kb-active' : ''}`.trim()}
                    data-kb-active={isKbActive || undefined}
                    onClick={item.onSelect}
                  >
                    <span className="pf-cmdk-nav-icon">{item.icon}</span>
                    <span className="pf-cmdk-nav-copy">
                      <strong>{item.label}</strong>
                      <small>{item.detail}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <details className="pf-cmdk-section pf-cmdk-brand-disclosure">
          <summary className="pf-cmdk-section__head" style={{ cursor: 'pointer' }}>
            <span>
              <SlidersHorizontal size={14} strokeWidth={1.5} aria-hidden="true" /> 리포머 스프링 기준 ·{' '}
              {BRAND_SPRING_OPTION_BY_ID.get(reformerBrand)?.shortLabelKo ?? '국내 표준'}
            </span>
            <small>변경하기</small>
          </summary>
          <div
            className="pf-cmdk-brand-pills"
            role="group"
            aria-label="리포머 브랜드 선택"
            style={{ marginTop: '8px' }}
          >
            {BRAND_SPRING_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`pf-cmdk-brand-chip ${reformerBrand === opt.id ? 'is-active' : ''}`.trim()}
                aria-pressed={reformerBrand === opt.id}
                onClick={() => {
                  setReformerBrand(opt.id);
                  setFeedback(`기구 스프링 환산 기준을 '${opt.fullLabelKo}'로 전환했습니다.`);
                }}
              >
                {opt.shortLabelKo}
              </button>
            ))}
          </div>
        </details>
      </div>
      {aiCoachTarget && (
        <Suspense fallback={null}>
          <LazyRealTimeAiCoachDialog
            open={Boolean(aiCoachTarget)}
            onClose={() => setAiCoachTarget(null)}
            initialExercise={aiCoachTarget}
          />
        </Suspense>
      )}
      {rehearsalTarget && (
        <Suspense fallback={null}>
          <LazySequenceGlbRehearsalDialog
            open={Boolean(rehearsalTarget)}
            onClose={() => setRehearsalTarget(null)}
            sequenceTitle={rehearsalTarget.title}
            sequenceSubtitle="⌘K 빠른 검색 · 제로카피 미리보기"
            steps={rehearsalTarget.steps}
            exercises={unifiedPool}
            reformerBrand={reformerBrand}
            targetMinutes={rehearsalTarget.targetMinutes}
            dataTestId="cmdk-sequence-glb-rehearsal"
            onOpenCopyInWorkbench={() => {
              const targetId = rehearsalTarget.id;
              setRehearsalTarget(null);
              handleLoadSequence(targetId);
            }}
          />
        </Suspense>
      )}
    </LightDismissDialog>
  );
};
