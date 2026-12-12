import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Box,
  Check,
  Copy,
  Download,
  LayoutGrid,
  Play,
  RotateCcw,
  Share2,
  UserCheck,
  Video,
} from 'lucide-react';
import { resolveFullUnifiedExercisePool } from '../data/completePilatesSpecialtyRepertoire';
import {
  BENCHMARK_14_COMPETITORS,
  CURATED_50MIN_MASTER_PRESETS,
  DEFAULT_FLOOR_CLASS_SLOTS,
  DEFAULT_STUDIO_INSTRUCTORS,
  FOUR_WEEK_PROP_CURRICULUM,
  INSTAGRAM_3D_REELS_CAPTIONS,
  SITUATIONAL_5MIN_CARE_CARDS,
  TRIAL_OBSERVATION_CHECKLIST,
  buildMasterPresetSequenceSteps,
  buildMonthlyPropCurriculumNoticeKo,
  buildPreExpiryRenewalKakaoMessage,
  computeRetentionRevenueDefense,
  deriveSpotPatchFromTrialObservations,
  exportMasterPresetJson,
  extractMasteredSkillNamesFromMap,
  resolveExerciseForMasterBlock,
  sanitizeStudioNonMedicalKo,
  type Curated50MinMasterPreset,
  type RenewalToneMode,
  type StudioFloorClassSlot,
  type StudioInstructorSettlement,
} from '../data/studioFieldPlaybooksAndPresets';
import { usePilatesStore } from '../store/usePilatesStore';
import {
  HEADREST_PREF_LABELS,
  SPRING_LOAD_PREF_LABELS,
  buildSubstituteInstructorSpotBriefMarkdown,
  loadSkillMasteryMap,
  loadStudioSpotProfiles,
  saveStudioSpotProfiles,
  type StudioMachineSpotProfile,
} from '../utils/competitorStudioOpsAndMastery';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import { StudioFloorLiveTelemetryStrip } from './StudioFloorLiveTelemetryStrip';
import '../styles/atelier-studio-os-v6.css';

const LazyStudio3DViewport = lazy(() =>
  import('./StudioInteractive3DViewport').then((m) => ({
    default: m.StudioInteractive3DViewport,
  })),
);

const LazyTeleCoPilotHub = lazy(() =>
  import('./TelePilatesAndClassCoPilotHub').then((m) => ({
    default: m.TelePilatesAndClassCoPilotHub,
  })),
);

export type StudioOsSection = 'floor' | 'sequences' | 'tele' | 'members' | 'insights';

export interface AtelierStudioOsWorkspaceProps {
  readonly initialSection?: StudioOsSection;
  readonly onOpenWorkbench?: () => void;
  readonly onStartLiveStage?: () => void;
  readonly onOpenMemberPortal?: () => void;
}

const FLOOR_STATE_STORAGE_KEY = 'pf_atelier_os_floor_v1';

interface PersistedFloorOpsState {
  readonly cutoffRuleKo: string;
  readonly selectedSlotId: string;
  readonly selectedSpotNo: number;
  readonly slots: readonly StudioFloorClassSlot[];
  readonly instructors: readonly StudioInstructorSettlement[];
  readonly signedSpots: Readonly<Record<string, boolean>>;
  readonly activityLog: readonly string[];
}

function loadFloorOpsState(): PersistedFloorOpsState {
  const fallback: PersistedFloorOpsState = {
    cutoffRuleKo: '전일 22:00 자동 마감',
    selectedSlotId: 'slot-1900-circuit',
    selectedSpotNo: 2,
    slots: DEFAULT_FLOOR_CLASS_SLOTS,
    instructors: DEFAULT_STUDIO_INSTRUCTORS,
    signedSpots: { '1': true, '2': true, '3': true, '4': true, '5': true },
    activityLog: [
      '19:00 4:1 순환 서킷 · Spot 1 김영숙 회원님 출석 완료 (다목적권 4회 차감)',
      '전일 22:00 마감 및 취소 즉시 대기 1순위 자동예약 활성화',
    ],
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(FLOOR_STATE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedFloorOpsState>;
    if (!Array.isArray(parsed.slots) || parsed.slots.length === 0) return fallback;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function saveFloorOpsState(next: PersistedFloorOpsState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FLOOR_STATE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Safe fallback
  }
}

function downloadText(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 800);
  } catch {
    // Safe ignore in JSDOM
  }
}

function ensureEightSpots(base: readonly StudioMachineSpotProfile[]): StudioMachineSpotProfile[] {
  const list = [...base];
  while (list.length < 8) {
    const n = list.length + 1;
    list.push({
      spotNumber: n,
      memberAliasKo: `${n}번 기구 (표준 자리)`,
      springLoadPref: 'standard',
      headrestPref: 'standard',
      propPadNoteKo: '기본 논슬립 패드',
      careFocus: 'none',
    });
  }
  return list;
}

export const AtelierStudioOsWorkspace: React.FC<AtelierStudioOsWorkspaceProps> = ({
  initialSection = 'floor',
  onOpenWorkbench,
  onStartLiveStage,
  onOpenMemberPortal,
}) => {
  const storeExercises = usePilatesStore((s) => s.exercises);
  const setActiveSequenceMeta = usePilatesStore((s) => s.setActiveSequenceMeta);
  const unifiedPool = useMemo(
    () => (storeExercises.length >= 100 ? resolveFullUnifiedExercisePool(storeExercises) : storeExercises),
    [storeExercises],
  );

  const [section, setSection] = useState<StudioOsSection>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.has('teleRoom') || params.get('section')?.trim().toLowerCase() === 'tele') {
        return 'tele';
      }
    }
    return initialSection;
  });
  const [statusToast, setStatusToast] = useState<string>('');
  const [undoFloorSnapshot, setUndoFloorSnapshot] = useState<PersistedFloorOpsState | null>(null);

  // 1. Floor & Booking State
  const [floorOps, setFloorOps] = useState<PersistedFloorOpsState>(() => loadFloorOpsState());
  const [spots, setSpots] = useState<StudioMachineSpotProfile[]>(() =>
    ensureEightSpots(loadStudioSpotProfiles()),
  );
  const [newWaiterInput, setNewWaiterInput] = useState<string>('');
  const [quickAssignInput, setQuickAssignInput] = useState<string>('신규 배정 회원님');

  // 2. 3D Sequence & Curriculum State
  const [selectedPresetId, setSelectedPresetId] = useState<string>('preset-4app-circuit-50');
  const [selectedBlockIdx, setSelectedBlockIdx] = useState<number>(1);
  const [propMonthKo, setPropMonthKo] = useState<string>('다음 달');

  // 3. Member Care, 5-Min Observation & Kakao State
  const [memberSubMode, setMemberSubMode] = useState<'observe' | 'renewal' | 'carecards'>('observe');
  const [obsTargetSpot, setObsTargetSpot] = useState<number>(2);
  const [obsAliasInput, setObsAliasInput] = useState<string>('2번 기구 (오후반 · 데스크 리셋)');
  const [obsCheckedIds, setObsCheckedIds] = useState<string[]>(() =>
    TRIAL_OBSERVATION_CHECKLIST.map((i) => i.id),
  );
  const signatureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sigDrawingRef = useRef<boolean>(false);

  const masteryMap = useMemo(() => loadSkillMasteryMap(), []);
  const [renMemberName, setRenMemberName] = useState<string>('이지은 회원님');
  const [renRemaining, setRenRemaining] = useState<string>('만료 2주 전 (잔여 4회)');
  const [renSpotTime, setRenSpotTime] = useState<string>('2번 리포머 · 화/목 저녁 7시');
  const [renInitSetup, setRenInitSetup] = useState<string>(
    '헤드레스트 살짝 올림 고정, 앉은 동작 시트 패드 받침, 손목 부담 완화를 위한 롱박스 팔뚝 지지 대체',
  );
  const [renCurrSetup, setRenCurrSetup] = useState<string>(
    '헤드레스트 자율 조절, 패드 없이 골반 중립 유지, 상체 1B 정밀 스프링으로 3-1-3초 복귀 제어',
  );
  const [renNextGoal, setRenNextGoal] = useState<string>(
    '스플릿 페달 체어 좌우 하체 균형과 흉추 나선 웨이브 연결',
  );
  const [renTone, setRenTone] = useState<RenewalToneMode>('gentle-slot');
  const [careRecipientKo, setCareRecipientKo] = useState<string>('회원님');

  // 4. Insights & Competitor Benchmark State
  const [simExpiring, setSimExpiring] = useState<number>(18);
  const [simPrice, setSimPrice] = useState<number>(48);
  const [simLift, setSimLift] = useState<number>(18);
  const [benchFilter, setBenchFilter] = useState<'all' | 'kr' | 'global'>('all');

  const notify = (msg: string) => {
    setStatusToast(msg);
  };

  const commitFloorOps = (next: PersistedFloorOpsState, withUndo = false) => {
    if (withUndo) setUndoFloorSnapshot(floorOps);
    else setUndoFloorSnapshot(null);
    setFloorOps(next);
    saveFloorOpsState(next);
  };

  const copyToClipboard = async (text: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text).catch(() => undefined);
    }
    notify(`${label} 클립보드에 복사되었습니다.`);
  };

  const shareOrCopyKakao = async (titleKo: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text).catch(() => undefined);
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: titleKo, text });
        notify(`${titleKo} 공유 창을 열었습니다.`);
        return;
      } catch {
        // User dismissed share sheet; clipboard copy is already ready
      }
    }
    notify(`${titleKo} 문구가 복사되었습니다. 카카오톡에 바로 붙여넣으세요.`);
  };

  // Signature pad binding
  useEffect(() => {
    if (section !== 'members' || memberSubMode !== 'observe') return;
    const cv = signatureCanvasRef.current;
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    if (rect.width > 0 && cv.width !== Math.round(rect.width)) {
      cv.width = Math.round(rect.width);
      cv.height = Math.round(rect.height || 92);
    }
  }, [section, memberSubMode]);

  const activeSlot = useMemo(
    () =>
      floorOps.slots.find((s) => s.id === floorOps.selectedSlotId) ?? floorOps.slots[0]!,
    [floorOps.slots, floorOps.selectedSlotId],
  );

  const activePreset: Curated50MinMasterPreset = useMemo(
    () =>
      CURATED_50MIN_MASTER_PRESETS.find((p) => p.id === selectedPresetId) ??
      CURATED_50MIN_MASTER_PRESETS[0]!,
    [selectedPresetId],
  );

  const preview3dExercise = useMemo(() => {
    const blk = activePreset.blocks[selectedBlockIdx] ?? activePreset.blocks[0]!;
    return resolveExerciseForMasterBlock(blk, unifiedPool);
  }, [activePreset, selectedBlockIdx, unifiedPool]);

  const obsDerived = useMemo(
    () => deriveSpotPatchFromTrialObservations(obsCheckedIds, obsAliasInput),
    [obsCheckedIds, obsAliasInput],
  );

  const renewalKakaoText = useMemo(
    () =>
      buildPreExpiryRenewalKakaoMessage({
        memberCallNameKo: renMemberName,
        remainingPassLabelKo: renRemaining,
        spotScheduleLabelKo: renSpotTime,
        masteredSkillNamesKo: extractMasteredSkillNamesFromMap(masteryMap),
        initialSetupMemoryKo: renInitSetup,
        currentSetupProgressKo: renCurrSetup,
        nextFourWeekGoalKo: renNextGoal,
        tone: renTone,
      }),
    [
      renMemberName,
      renRemaining,
      renSpotTime,
      masteryMap,
      renInitSetup,
      renCurrSetup,
      renNextGoal,
      renTone,
    ],
  );

  const retentionDefense = useMemo(
    () => computeRetentionRevenueDefense(simExpiring, simPrice, simLift),
    [simExpiring, simPrice, simLift],
  );

  const handleCheckInSpot = (spotNo: number) => {
    const key = String(spotNo);
    const entry = activeSlot.bookings[key];
    if (!entry || entry.checkedIn) return;

    const nextSlots = floorOps.slots.map((sl) =>
      sl.id !== activeSlot.id
        ? sl
        : {
            ...sl,
            bookings: {
              ...sl.bookings,
              [key]: {
                ...entry,
                passRemaining: Math.max(0, entry.passRemaining - sl.deductCredits),
                checkedIn: true,
              },
            },
          },
    );

    const nextInstructors = floorOps.instructors.map((inst) =>
      inst.id !== activeSlot.instructorId
        ? inst
        : { ...inst, todayCheckedInCount: inst.todayCheckedInCount + 1 },
    );

    commitFloorOps(
      {
        ...floorOps,
        slots: nextSlots,
        instructors: nextInstructors,
        activityLog: [
          `${activeSlot.timeKo} Spot ${spotNo} ${entry.memberAliasKo} 출석 체크인 (${activeSlot.deductCredits}회 차등 차감 완료)`,
          ...floorOps.activityLog.slice(0, 8),
        ],
      },
      true,
    );
    notify(
      `${entry.memberAliasKo} 출석 및 ${activeSlot.deductCredits}회 차등 차감이 반영되었습니다.`,
    );
  };

  const handleCancelAndAutoPromote = (spotNo: number) => {
    const key = String(spotNo);
    const prev = activeSlot.bookings[key];
    if (!prev) return;

    const nextBookings = { ...activeSlot.bookings };
    delete nextBookings[key];
    const nextWaitlist = [...activeSlot.waitlist];
    let logMsg = `${activeSlot.timeKo} Spot ${spotNo} ${prev.memberAliasKo} 예약 취소 (공석 전환)`;

    if (nextWaitlist.length > 0) {
      const promoted = nextWaitlist.shift()!;
      nextBookings[key] = {
        memberAliasKo: promoted.memberAliasKo,
        passRemaining: promoted.passRemaining,
        checkedIn: false,
      };
      logMsg = `[대기 1순위 자동승격] Spot ${spotNo} 취소 즉시 → ${promoted.memberAliasKo} 자동 배정 완료`;
      notify(`대기 1순위 ${promoted.memberAliasKo}이 Spot ${spotNo}번에 자동 예약되었습니다.`);
    } else {
      notify(`Spot ${spotNo}번 예약이 취소되어 빈 기구로 전환되었습니다.`);
    }

    const nextSlots = floorOps.slots.map((sl) =>
      sl.id !== activeSlot.id
        ? sl
        : { ...sl, bookings: nextBookings, waitlist: nextWaitlist },
    );

    commitFloorOps(
      {
        ...floorOps,
        slots: nextSlots,
        activityLog: [logMsg, ...floorOps.activityLog.slice(0, 8)],
      },
      true,
    );
  };

  const handleAssignOpenSpot = (spotNo: number) => {
    const key = String(spotNo);
    const cleanName = sanitizeStudioNonMedicalKo(quickAssignInput.trim() || '신규 예약 회원님');
    const nextSlots = floorOps.slots.map((sl) =>
      sl.id !== activeSlot.id
        ? sl
        : {
            ...sl,
            bookings: {
              ...sl.bookings,
              [key]: { memberAliasKo: cleanName, passRemaining: 20, checkedIn: false },
            },
          },
    );
    commitFloorOps(
      {
        ...floorOps,
        slots: nextSlots,
        activityLog: [
          `${activeSlot.timeKo} Spot ${spotNo}번 기구에 ${cleanName} 지정 좌석 예약 완료`,
          ...floorOps.activityLog.slice(0, 8),
        ],
      },
      true,
    );
    notify(`Spot ${spotNo}번 자리에 ${cleanName} 예약이 확정되었습니다.`);
  };

  const handleLoadMasterPresetToWorkbench = (
    preset: Curated50MinMasterPreset,
    launchLiveAfter = false,
  ) => {
    const { steps, resolvedExercises } = buildMasterPresetSequenceSteps(preset, unifiedPool);
    ensureWorldExercisesInStore(resolvedExercises);
    setActiveSequenceMeta({
      apparatus: preset.apparatus,
      level: preset.level,
      targetMinutes: preset.targetMinutes,
    });
    const store = usePilatesStore.getState();
    const res = store.applyPresetDraft(
      {
        steps,
        title: preset.titleKo,
        subtitle: preset.subtitleKo,
        targetMinutes: preset.targetMinutes,
      },
      'replace',
      store,
    );
    if (res.success) {
      if (launchLiveAfter && onStartLiveStage) {
        onStartLiveStage();
      } else if (onOpenWorkbench) {
        onOpenWorkbench();
      } else {
        notify(`‘${preset.titleKo}’ 50분 구성을 작업실에 채웠습니다.`);
      }
    } else {
      notify(res.message);
    }
  };

  const handleApplyObsToSpotMemory = () => {
    const nextSpots = spots.map((sp) =>
      sp.spotNumber !== obsTargetSpot
        ? sp
        : {
            ...sp,
            memberAliasKo: sanitizeStudioNonMedicalKo(
              obsAliasInput.trim() || `${obsTargetSpot}번 기구 맞춤 자리`,
            ),
            springLoadPref: obsDerived.springLoadPref ?? sp.springLoadPref,
            headrestPref: obsDerived.headrestPref ?? sp.headrestPref,
            careFocus: obsDerived.careFocus ?? sp.careFocus,
            propPadNoteKo: obsDerived.propPadNoteKo ?? sp.propPadNoteKo,
          },
    );
    setSpots(nextSpots);
    saveStudioSpotProfiles(nextSpots);
    notify(`${obsTargetSpot}번 기구 자리 세팅 메모리에 5분 관찰 결과를 저장했습니다.`);
  };

  const bookedCount = Object.keys(activeSlot.bookings).length;
  const utilPct = Math.round((bookedCount / Math.max(1, activeSlot.capacity)) * 100);
  const selectedSpotInfo =
    spots.find((s) => s.spotNumber === floorOps.selectedSpotNo) ?? spots[0]!;
  const selectedSpotBooking = activeSlot.bookings[String(floorOps.selectedSpotNo)] ?? null;
  const spotIsInActiveClass = activeSlot.activeSpots.includes(floorOps.selectedSpotNo);

  return (
    <section
      className="pf-os-hub"
      data-testid="atelier-studio-os-workspace"
      aria-label="스튜디오 통합 운영 워크스테이션"
    >
      {/* Top Clean Studio OS Header & 4-Flow Switcher */}
      <div className="pf-os-hub__header">
        <div>
          <h1 id="workspace-main-heading" tabIndex={-1} className="pf-os-hub__title">
            Atelier Flow 스튜디오 통합 허브
          </h1>
          <p className="pf-os-hub__subtitle">
            플로어 예약 · 3D 50분 마스터 수업 · 웹캠 코칭 · 원격 라이브 룸 · 수업 보조 코파일럿 · 성장 카톡 · 정산
          </p>
        </div>

        <div className="pf-os-seg pf-os-hub__main-seg" role="group" aria-label="스튜디오 허브 핵심 흐름">
          <button
            type="button"
            className="pf-os-seg__btn"
            data-testid="os-tab-floor"
            aria-pressed={section === 'floor'}
            onClick={() => setSection('floor')}
          >
            <LayoutGrid size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>플로어 · 예약</span>
          </button>
          <button
            type="button"
            className="pf-os-seg__btn"
            data-testid="os-tab-sequences"
            aria-pressed={section === 'sequences'}
            onClick={() => setSection('sequences')}
          >
            <Box size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>3D · 50분 수업 7종</span>
          </button>
          <button
            type="button"
            className="pf-os-seg__btn"
            data-testid="os-tab-tele"
            aria-pressed={section === 'tele'}
            onClick={() => setSection('tele')}
          >
            <Video size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>웹캠 · 원격 · 코파일럿</span>
          </button>
          <button
            type="button"
            className="pf-os-seg__btn"
            data-testid="os-tab-members"
            aria-pressed={section === 'members'}
            onClick={() => setSection('members')}
          >
            <UserCheck size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>회원 차트 · 카톡</span>
          </button>
          <button
            type="button"
            className="pf-os-seg__btn"
            data-testid="os-tab-insights"
            aria-pressed={section === 'insights'}
            onClick={() => setSection('insights')}
          >
            <BarChart3 size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>정산 · 14개 벤치마크</span>
          </button>
        </div>
      </div>

      {/* Non-Blocking Status & Undo Bar */}
      {(statusToast || undoFloorSnapshot) && (
        <div
          className="pf-os-banner-launch"
          role="status"
          aria-live="polite"
          data-testid="os-status-banner"
        >
          <span>{statusToast || '방금 실행한 작업을 되돌릴 수 있습니다.'}</span>
          <div style={{ display: 'flex', gap: '8px' }}>
            {undoFloorSnapshot && (
              <button
                type="button"
                className="pf-os-btn-secondary"
                data-testid="os-undo-floor-btn"
                onClick={() => {
                  setFloorOps(undoFloorSnapshot);
                  saveFloorOpsState(undoFloorSnapshot);
                  setUndoFloorSnapshot(null);
                  setStatusToast('이전 예약·출석 상태로 되돌렸습니다.');
                }}
              >
                <RotateCcw size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>실행 취소</span>
              </button>
            )}
            <button
              type="button"
              className="pf-os-btn-secondary"
              onClick={() => setStatusToast('')}
            >
              닫기
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* FLOW 1: FLOOR SPOT BOOKING, MULTI-RATIO DEDUCTION & AUTO-WAITLIST   */}
      {/* =================================================================== */}
      {section === 'floor' && (
        <>
          <StudioFloorLiveTelemetryStrip
            roomCode="ATELIER-FLOOR"
            onOpenTeleSection={() => setSection('tele')}
          />
          <div className="pf-os-kpi-row">
            <div className="pf-os-kpi">
              <div>
                <div className="pf-os-kpi__label">선택 수업 기구 가동률</div>
                <div className="pf-os-kpi__val">{utilPct}%</div>
              </div>
              <span className="pf-os-tag pf-os-tag--sage">
                {bookedCount} / {activeSlot.capacity}석 예약
              </span>
            </div>
            <div className="pf-os-kpi">
              <div>
                <div className="pf-os-kpi__label">다목적 20회권 차등 차감</div>
                <div className="pf-os-kpi__val">{activeSlot.deductCredits}회</div>
              </div>
              <span className="pf-os-tag pf-os-tag--gold">
                대기 {activeSlot.waitlist.length}명 자동승격 ON
              </span>
            </div>
            <div className="pf-os-kpi pf-os-kpi--cutoff">
              <div>
                <div className="pf-os-kpi__label">예약 · 취소 마감</div>
                <div className="pf-os-kpi__cutoff-val">
                  {floorOps.cutoffRuleKo}
                </div>
              </div>
              <select
                aria-label="예약 마감 시각 설정"
                className="pf-os-input pf-os-cutoff-select"
                style={{ width: 'auto' }}
                value={floorOps.cutoffRuleKo}
                onChange={(e) =>
                  commitFloorOps({ ...floorOps, cutoffRuleKo: e.target.value })
                }
              >
                <option value="전일 22:00 자동 마감">전일 22:00</option>
                <option value="수업 6시간 전 마감">6시간 전</option>
                <option value="수업 3시간 전 마감">3시간 전</option>
              </select>
            </div>
          </div>

          <div className="pf-os-grid-12">
            {/* Left / Mobile Top Rail: Class Timeline */}
            <div className="pf-os-col-3 pf-os-slot-rail" role="group" aria-label="수업 시간대 빠른 선택">
              {floorOps.slots.map((sl) => {
                const isCur = sl.id === activeSlot.id;
                const cnt = Object.keys(sl.bookings).length;
                return (
                  <button
                    key={sl.id}
                    type="button"
                    data-testid={`os-slot-btn-${sl.id}`}
                    className={`pf-os-spot-tile pf-os-slot-tile ${isCur ? 'is-active-slot' : ''}`.trim()}
                    style={
                      isCur
                        ? { backgroundColor: '#1e4636', borderColor: '#1e4636', color: '#ffffff' }
                        : undefined
                    }
                    onClick={() =>
                      commitFloorOps({
                        ...floorOps,
                        selectedSlotId: sl.id,
                        selectedSpotNo: sl.activeSpots[0] ?? 1,
                      })
                    }
                  >
                    <div className="pf-os-slot-tile__meta">
                      <span style={{ fontWeight: 600 }}>{sl.timeKo}</span>
                      <span>
                        {cnt}/{sl.capacity}석 · {sl.deductCredits}회
                      </span>
                    </div>
                    <div className="pf-os-slot-tile__title">
                      {sl.titleKo}
                    </div>
                    <div className="pf-os-slot-tile__inst">
                      {sl.instructorNameKo}
                      {sl.waitlist.length > 0 ? ` · 대기 ${sl.waitlist.length}` : ''}
                    </div>
                  </button>
                );
              })}

              {onOpenMemberPortal && (
                <button
                  type="button"
                  className="pf-os-btn-secondary"
                  onClick={onOpenMemberPortal}
                >
                  회원 예약 화면 열기
                </button>
              )}
            </div>

            {/* Center: 1~8 Machine Studio Floor Map */}
            <div className="pf-os-col-5 pf-os-sheet pf-os-floor-sheet">
              <div className="pf-os-floor-sheet__head">
                <div>
                  <strong style={{ fontSize: '1rem', fontWeight: 600 }}>
                    {activeSlot.timeKo} · {activeSlot.titleKo}
                  </strong>
                  <div className="pf-os-floor-sheet__hint">
                    기구를 클릭하면 회원 맞춤 스프링·헤드레스트 메모리와 출석을 처리합니다
                  </div>
                </div>
                <button
                  type="button"
                  className="pf-os-btn-secondary pf-os-floor-teach-btn"
                  onClick={() => {
                    const matched =
                      CURATED_50MIN_MASTER_PRESETS.find((p) => p.id === activeSlot.presetId) ??
                      CURATED_50MIN_MASTER_PRESETS[0]!;
                    handleLoadMasterPresetToWorkbench(matched, true);
                  }}
                >
                  <Play size={14} strokeWidth={1.7} aria-hidden="true" />
                  <span>이 수업 티칭 시작</span>
                </button>
              </div>

              <div className="pf-os-well pf-os-mirror-bar">
                전면 거울 · 강사 티칭 스테이션
              </div>

              <div className="pf-os-floor-grid">
                {spots.slice(0, 8).map((sp) => {
                  const inClass = activeSlot.activeSpots.includes(sp.spotNumber);
                  const bk = activeSlot.bookings[String(sp.spotNumber)] ?? null;
                  const isSel = floorOps.selectedSpotNo === sp.spotNumber;
                  const shortHeadrestKo =
                    sp.headrestPref === 'up-neck-comfort'
                      ? '헤드 살짝 올림'
                      : sp.headrestPref === 'flat-neutral'
                        ? '항상 평평하게'
                        : '기본 헤드';
                  return (
                    <button
                      key={sp.spotNumber}
                      type="button"
                      data-testid={`os-floor-spot-${sp.spotNumber}`}
                      className={`pf-os-spot-tile ${isSel ? 'is-selected' : ''} ${!inClass ? 'is-inactive' : ''}`.trim()}
                      onClick={() =>
                        commitFloorOps({ ...floorOps, selectedSpotNo: sp.spotNumber })
                      }
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>
                          Spot {sp.spotNumber}
                        </span>
                        {inClass ? (
                          bk ? (
                            <span className={`pf-os-tag ${bk.checkedIn ? 'pf-os-tag--sage' : 'pf-os-tag--gold'}`}>
                              {bk.checkedIn ? '출석 완료' : '예약 확정'}
                            </span>
                          ) : (
                            <span className="pf-os-tag pf-os-tag--terra">빈 기구</span>
                          )
                        ) : (
                          <span className="pf-os-tag pf-os-tag--neutral">미운영</span>
                        )}
                      </div>

                      <div className="pf-os-spot-tile__member">
                        {bk ? bk.memberAliasKo : inClass ? '예약 가능' : '정원 외 좌석'}
                      </div>

                      <div className="pf-os-spot-tile__foot">
                        <span style={{ display: 'inline-flex', gap: '4px', flexShrink: 0 }}>
                          <span className="pf-os-spring-dot" style={{ backgroundColor: '#b83a2d' }} />
                          <span className="pf-os-spring-dot" style={{ backgroundColor: '#b83a2d' }} />
                          <span
                            className="pf-os-spring-dot"
                            style={{
                              backgroundColor:
                                sp.springLoadPref === 'lighter-support' ? '#c9962b' : '#2e5b88',
                            }}
                          />
                        </span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {shortHeadrestKo}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Spot Inspector + Waitlist Auto-Promotion */}
            <div
              id="os-spot-inspector-panel"
              className="pf-os-col-4"
              style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              <div className="pf-os-sheet" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="pf-os-tag pf-os-tag--neutral">
                    Spot {floorOps.selectedSpotNo} 인스펙터
                  </span>
                  <span style={{ fontSize: '0.8125rem', color: '#5e554a' }}>
                    {floorOps.signedSpots[String(floorOps.selectedSpotNo)] ? '전자동의 완료' : '동의 대기'}
                  </span>
                </div>

                <div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 600 }}>
                    {selectedSpotBooking ? selectedSpotBooking.memberAliasKo : '현재 공석'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#5e554a' }}>
                    {selectedSpotBooking
                      ? `다목적 수강권 잔여 ${selectedSpotBooking.passRemaining}회`
                      : selectedSpotInfo.memberAliasKo}
                  </div>
                </div>

                <div className="pf-os-well" style={{ fontSize: '0.8125rem', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div>
                    <strong>스프링 메모리:</strong> {SPRING_LOAD_PREF_LABELS[selectedSpotInfo.springLoadPref]}
                  </div>
                  <div>
                    <strong>헤드레스트:</strong> {HEADREST_PREF_LABELS[selectedSpotInfo.headrestPref]}
                  </div>
                  <div>
                    <strong>패드 · 소도구:</strong> {selectedSpotInfo.propPadNoteKo}
                  </div>
                </div>

                {!spotIsInActiveClass ? (
                  <div style={{ fontSize: '0.8125rem', color: '#5e554a' }}>
                    이 수업은 Spot {activeSlot.activeSpots.join(', ')}번 기구로 진행됩니다.
                  </div>
                ) : selectedSpotBooking ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {!selectedSpotBooking.checkedIn ? (
                      <button
                        type="button"
                        className="pf-os-btn-primary"
                        data-testid="os-checkin-spot-btn"
                        onClick={() => handleCheckInSpot(floorOps.selectedSpotNo)}
                      >
                        <Check size={15} strokeWidth={1.7} aria-hidden="true" />
                        <span>출석 체크인 ({activeSlot.deductCredits}회 차감)</span>
                      </button>
                    ) : (
                      <div className="pf-os-well" style={{ textAlign: 'center', fontSize: '0.8125rem', fontWeight: 600, color: '#1e4636' }}>
                        출석 및 {activeSlot.deductCredits}회 차등 차감 완료
                      </div>
                    )}
                    <button
                      type="button"
                      className="pf-os-btn-secondary"
                      data-testid="os-cancel-autopromote-btn"
                      onClick={() => handleCancelAndAutoPromote(floorOps.selectedSpotNo)}
                    >
                      예약 취소 · 대기 1순위 자동승격
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <input
                      type="text"
                      aria-label="배정할 회원 호칭"
                      className="pf-os-input"
                      value={quickAssignInput}
                      onChange={(e) => setQuickAssignInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="pf-os-btn-primary"
                      data-testid="os-assign-open-spot-btn"
                      onClick={() => handleAssignOpenSpot(floorOps.selectedSpotNo)}
                    >
                      Spot {floorOps.selectedSpotNo}번 지정 예약하기
                    </button>
                  </div>
                )}
              </div>

              <div className="pf-os-sheet" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '0.9375rem', fontWeight: 600 }}>자동승격 대기열</strong>
                  <span className="pf-os-tag pf-os-tag--neutral">
                    {activeSlot.waitlist.length}명 대기
                  </span>
                </div>
                {activeSlot.waitlist.length === 0 ? (
                  <div style={{ fontSize: '0.8125rem', color: '#5e554a' }}>현재 대기 회원이 없습니다.</div>
                ) : (
                  activeSlot.waitlist.map((w, i) => (
                    <div
                      key={`${w.memberAliasKo}-${i}`}
                      className="pf-os-well"
                      style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', padding: '10px 12px' }}
                    >
                      <span>
                        <strong>{i + 1}순위</strong> · {w.memberAliasKo}
                      </span>
                      <span style={{ color: '#1e4636', fontWeight: 600 }}>취소 즉시 배정</span>
                    </div>
                  ))
                )}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    aria-label="대기 추가 회원명"
                    className="pf-os-input"
                    placeholder="대기 회원 호칭"
                    value={newWaiterInput}
                    onChange={(e) => setNewWaiterInput(e.target.value)}
                  />
                  <button
                    type="button"
                    className="pf-os-btn-secondary"
                    style={{ whiteSpace: 'nowrap' }}
                    onClick={() => {
                      const clean = sanitizeStudioNonMedicalKo(newWaiterInput.trim());
                      if (!clean) return;
                      const nextSlots = floorOps.slots.map((sl) =>
                        sl.id !== activeSlot.id
                          ? sl
                          : {
                              ...sl,
                              waitlist: [...sl.waitlist, { memberAliasKo: clean, passRemaining: 20 }],
                            },
                      );
                      commitFloorOps({ ...floorOps, slots: nextSlots });
                      setNewWaiterInput('');
                      notify(`${clean} 대기열 등록 완료`);
                    }}
                  >
                    대기 등록
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Thumb-Zone Floating Quick Spot Action Dock */}
          <div
            className="pf-os-mobile-spot-dock"
            data-testid="os-mobile-spot-dock"
            role="region"
            aria-label="모바일 선택 기구 빠른 처리 바"
          >
            <div className="pf-os-mobile-spot-dock__top">
              <strong>
                Spot {floorOps.selectedSpotNo} ·{' '}
                {selectedSpotBooking
                  ? selectedSpotBooking.memberAliasKo
                  : spotIsInActiveClass
                    ? '예약 가능 공석'
                    : '정원 외 좌석'}
              </strong>
              <span style={{ color: '#5e554a' }}>
                {selectedSpotBooking
                  ? `잔여 ${selectedSpotBooking.passRemaining}회`
                  : SPRING_LOAD_PREF_LABELS[selectedSpotInfo.springLoadPref]}
              </span>
            </div>
            <div className="pf-os-mobile-spot-dock__actions">
              {spotIsInActiveClass && selectedSpotBooking && !selectedSpotBooking.checkedIn && (
                <button
                  type="button"
                  className="pf-os-btn-primary"
                  onClick={() => handleCheckInSpot(floorOps.selectedSpotNo)}
                >
                  출석 (-{activeSlot.deductCredits}회)
                </button>
              )}
              {spotIsInActiveClass && selectedSpotBooking && (
                <button
                  type="button"
                  className="pf-os-btn-secondary"
                  onClick={() => handleCancelAndAutoPromote(floorOps.selectedSpotNo)}
                >
                  취소·자동승격
                </button>
              )}
              {spotIsInActiveClass && !selectedSpotBooking && (
                <button
                  type="button"
                  className="pf-os-btn-primary"
                  onClick={() => handleAssignOpenSpot(floorOps.selectedSpotNo)}
                >
                  이 자리 배정
                </button>
              )}
              <button
                type="button"
                className="pf-os-btn-secondary"
                onClick={() => {
                  document
                    .getElementById('os-spot-inspector-panel')
                    ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
                }}
              >
                세팅 상세
              </button>
            </div>
          </div>
        </>
      )}

      {/* =================================================================== */}
      {/* FLOW 2: 3D MODELING VIEWPORT + 7 MASTER 50-MIN SEQUENCES + 4W PROP  */}
      {/* =================================================================== */}
      {section === 'sequences' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Mobile-First 1-Tap Horizontal 7-Preset Rail */}
          <div className="pf-os-chip-rail" role="group" aria-label="50분 마스터 수업 7종 빠른 선택">
            {CURATED_50MIN_MASTER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="pf-os-chip-rail__btn"
                aria-pressed={preset.id === activePreset.id}
                onClick={() => {
                  setSelectedPresetId(preset.id);
                  setSelectedBlockIdx(0);
                }}
              >
                {preset.badgeKo}
              </button>
            ))}
          </div>

          <div className="pf-os-grid-12">
            {/* Left 6 Cols: Real WebGPU/WebGL2 3D Viewport + Immediate 6-Phase Thumb Scrubber */}
            <div className="pf-os-col-6 pf-os-sheet pf-os-3d-sheet">
              <div className="pf-os-3d-sheet__head">
                <div style={{ minWidth: 0, flex: '1 1 200px' }}>
                  <span className="pf-os-tag pf-os-tag--sage">{activePreset.badgeKo}</span>
                  <h2 className="pf-os-3d-sheet__title">
                    {preview3dExercise.nameKo} · 실시간 3D 모델링
                  </h2>
                </div>
                <button
                  type="button"
                  className="pf-os-btn-primary"
                  data-testid="os-apply-master-preset-btn"
                  onClick={() => handleLoadMasterPresetToWorkbench(activePreset, false)}
                >
                  이 수업안으로 작업실 열기
                </button>
              </div>

              <Suspense
                fallback={
                  <div className="pf-os-well" style={{ fontSize: '0.875rem' }}>
                    3D 기구·인체 모델링 뷰포트를 준비하는 중입니다…
                  </div>
                }
              >
                <LazyStudio3DViewport exercise={preview3dExercise} compact />
              </Suspense>

              {/* Thumb-Zone 6-Block Timeline Scrubber right below 3D Stage */}
              <div className="pf-os-chip-rail" role="group" aria-label="3D 수업 구간 빠른 탐색">
                {activePreset.blocks.map((blk, idx) => (
                  <button
                    key={`${blk.exerciseId}-scrub-${idx}`}
                    type="button"
                    className="pf-os-chip-rail__btn"
                    aria-pressed={idx === selectedBlockIdx}
                    onClick={() => setSelectedBlockIdx(idx)}
                  >
                    {idx + 1}. {blk.phaseKo} ({blk.durationMin}분)
                  </button>
                ))}
              </div>

              {(() => {
                const curBlk = activePreset.blocks[selectedBlockIdx] ?? activePreset.blocks[0];
                return curBlk ? (
                  <div className="pf-os-well pf-os-3d-active-cue">
                    <strong>
                      {selectedBlockIdx + 1}구간 · {curBlk.nameKo} ({curBlk.durationMin}분)
                    </strong>
                    <span>{curBlk.setupKo} — {curBlk.cueKo}</span>
                  </div>
                ) : null;
              })()}

              {activePreset.stationBroadcastCueSheetKo && (
                <div className="pf-os-well" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '0.875rem', color: '#1e4636' }}>
                      4:1 순환 서킷 · 스테이션 1분 교대 방송 큐시트
                    </strong>
                    <button
                      type="button"
                      className="pf-os-btn-secondary"
                      data-testid="os-copy-circuit-broadcast-btn"
                      onClick={() => {
                        void copyToClipboard(
                          activePreset.stationBroadcastCueSheetKo!,
                          '4:1 스테이션 교대 방송 큐시트가',
                        );
                      }}
                    >
                      <Copy size={14} strokeWidth={1.6} aria-hidden="true" />
                      <span>큐시트 복사</span>
                    </button>
                  </div>
                  <div style={{ fontSize: '0.8125rem', whiteSpace: 'pre-wrap', color: '#1f1b16' }}>
                    {activePreset.stationBroadcastCueSheetKo}
                  </div>
                </div>
              )}
            </div>

            {/* Right 6 Cols: 7 Curated 50-Min Master Presets & Block Selector */}
            <div className="pf-os-col-6 pf-os-sheet" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <label style={{ flex: 1, minWidth: '220px' }}>
                  <span style={{ display: 'block', fontSize: '0.8125rem', color: '#5e554a', marginBottom: '4px' }}>
                    내재화된 50분 마스터 수업안 7종 선택
                  </span>
                  <select
                    aria-label="50분 마스터 수업안 프리셋 선택"
                    data-testid="os-master-preset-select"
                    className="pf-os-input"
                    value={activePreset.id}
                    onChange={(e) => {
                      setSelectedPresetId(e.target.value);
                      setSelectedBlockIdx(0);
                    }}
                  >
                    {CURATED_50MIN_MASTER_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.badgeKo}] {p.titleKo}
                      </option>
                    ))}
                  </select>
                </label>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className="pf-os-btn-secondary"
                    data-testid="os-copy-preset-json-btn"
                    onClick={() => {
                      const json = exportMasterPresetJson(activePreset, unifiedPool);
                      void copyToClipboard(json, `${activePreset.badgeKo} JSON이`);
                    }}
                  >
                    JSON 복사
                  </button>
                  <button
                    type="button"
                    className="pf-os-btn-secondary"
                    onClick={() => {
                      const json = exportMasterPresetJson(activePreset, unifiedPool);
                      downloadText(`${activePreset.id}.json`, json, 'application/json');
                      notify(`${activePreset.id}.json 파일을 저장했습니다.`);
                    }}
                  >
                    <Download size={14} strokeWidth={1.6} aria-hidden="true" />
                    <span>.json</span>
                  </button>
                </div>
              </div>

              <div style={{ fontSize: '0.875rem', color: '#5e554a' }}>{activePreset.subtitleKo}</div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {activePreset.blocks.map((blk, idx) => {
                  const active = idx === selectedBlockIdx;
                  return (
                    <button
                      key={`${blk.exerciseId}-${idx}`}
                      type="button"
                      className={`pf-os-spot-tile ${active ? 'is-selected' : ''}`.trim()}
                      onClick={() => setSelectedBlockIdx(idx)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                        <span className="pf-os-tag pf-os-tag--neutral">{blk.phaseKo}</span>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#1e4636' }}>
                          {blk.durationMin}분 · 3D 보기
                        </span>
                      </div>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 600, marginTop: '6px' }}>
                        {blk.nameKo}
                      </div>
                      <div style={{ fontSize: '0.8125rem', color: '#5e554a', marginTop: '3px' }}>
                        {blk.setupKo} — {blk.cueKo}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4-Week Small-Prop Rotation Curriculum Table */}
          <div className="pf-os-sheet" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>
                  4주 소도구 순환 그룹 커리큘럼 (미니볼 → 폼롤러 → 루프밴드 → 매직서클)
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#5e554a' }}>
                  매주 소도구 감각 피드백을 바꿔 그룹 수업 지루함을 없애고 월간 안내문을 바로 복사합니다
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <select
                  aria-label="소도구 커리큘럼 안내 월"
                  className="pf-os-input"
                  style={{ width: 'auto' }}
                  value={propMonthKo}
                  onChange={(e) => setPropMonthKo(e.target.value)}
                >
                  <option value="다음 달">다음 달</option>
                  <option value="1월">1월</option>
                  <option value="2월">2월</option>
                  <option value="3월">3월</option>
                  <option value="4월">4월</option>
                  <option value="5월">5월</option>
                  <option value="6월">6월</option>
                  <option value="9월">9월</option>
                  <option value="10월">10월</option>
                  <option value="11월">11월</option>
                  <option value="12월">12월</option>
                </select>
                <button
                  type="button"
                  className="pf-os-btn-primary"
                  data-testid="os-copy-4week-notice-btn"
                  onClick={() => {
                    void copyToClipboard(
                      buildMonthlyPropCurriculumNoticeKo(propMonthKo),
                      '4주 소도구 월간 공지문이',
                    );
                  }}
                >
                  월간 공지문 복사
                </button>
              </div>
            </div>

            <div className="pf-os-prop-grid">
              {FOUR_WEEK_PROP_CURRICULUM.map((item) => (
                <div key={item.weekKo} className="pf-os-well" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="pf-os-tag pf-os-tag--sage">{item.weekKo}</span>
                    <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{item.propKo}</span>
                  </div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 600 }}>{item.themeKo}</div>
                  <div style={{ fontSize: '0.8125rem', color: '#5e554a' }}>{item.apparatusPairingKo}</div>
                  <div style={{ fontSize: '0.8125rem', color: '#1f1b16' }}>{item.memberBenefitKo}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* FLOW 3: MEMBER DOSSIER — 5-MIN OBSERVATION, CONSENT & KAKAOTALK     */}
      {/* =================================================================== */}
      {section === 'members' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div className="pf-os-seg pf-os-memsub-seg" role="group" aria-label="회원 차트 세부 도구">
              <button
                type="button"
                className="pf-os-seg__btn"
                data-testid="os-memsub-observe"
                aria-pressed={memberSubMode === 'observe'}
                onClick={() => setMemberSubMode('observe')}
              >
                1:1 체험 5분 관찰
              </button>
              <button
                type="button"
                className="pf-os-seg__btn"
                data-testid="os-memsub-renewal"
                aria-pressed={memberSubMode === 'renewal'}
                onClick={() => setMemberSubMode('renewal')}
              >
                만료 2주 전 성장 카톡
              </button>
              <button
                type="button"
                className="pf-os-seg__btn"
                data-testid="os-memsub-carecards"
                aria-pressed={memberSubMode === 'carecards'}
                onClick={() => setMemberSubMode('carecards')}
              >
                5분 홈 케어 · 릴스
              </button>
            </div>

            {memberSubMode === 'observe' && (
              <button
                type="button"
                className="pf-os-btn-secondary"
                onClick={() => {
                  const md = buildSubstituteInstructorSpotBriefMarkdown('스튜디오 전체 좌석', 'mixed', spots);
                  downloadText('studio-spot-handover.md', md, 'text/markdown;charset=utf-8');
                  notify('1~8번 전체 기구 자리 인수인계표(.md)를 저장했습니다.');
                }}
              >
                1~8번 전체 인수인계표 저장
              </button>
            )}
          </div>

          {memberSubMode === 'observe' && (
            <div className="pf-os-grid-12">
              <div className="pf-os-col-7 pf-os-sheet" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>
                      신규 1:1 체험 5분 비의료 움직임 관찰 체크리스트 (8문항)
                    </h2>
                    <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#5e554a' }}>
                      체크 결과가 우측 기구 자리 세팅 메모리(스프링·헤드레스트·패드)로 즉시 변환됩니다
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="pf-os-btn-secondary"
                      onClick={() => setObsCheckedIds(TRIAL_OBSERVATION_CHECKLIST.map((i) => i.id))}
                    >
                      전체 선택
                    </button>
                    <button
                      type="button"
                      className="pf-os-btn-secondary"
                      onClick={() => setObsCheckedIds([])}
                    >
                      전체 해제
                    </button>
                  </div>
                </div>

                {TRIAL_OBSERVATION_CHECKLIST.map((item) => {
                  const checked = obsCheckedIds.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className="pf-os-spot-tile"
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px',
                        backgroundColor: checked ? '#f4f8f5' : '#ffffff',
                        borderColor: checked ? '#1e4636' : 'rgba(31,27,22,0.1)',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setObsCheckedIds((prev) =>
                            e.target.checked
                              ? [...prev, item.id]
                              : prev.filter((id) => id !== item.id),
                          )
                        }
                        style={{ marginTop: '4px', width: '16px', height: '16px', accentColor: '#1e4636' }}
                      />
                      <div style={{ fontSize: '0.875rem' }}>
                        <span style={{ color: '#1e4636', fontWeight: 600 }}>[{item.categoryKo}]</span>{' '}
                        <span style={{ fontWeight: 500 }}>{item.labelKo}</span>
                        <div style={{ fontSize: '0.8125rem', color: '#5e554a' }}>→ {item.mappingHintKo}</div>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="pf-os-col-5" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className="pf-os-sheet" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <strong style={{ fontSize: '1rem', fontWeight: 600 }}>
                    기구 자리 세팅 메모리 자동 반영
                  </strong>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '8px' }}>
                    <select
                      aria-label="반영할 기구 자리 번호"
                      className="pf-os-input"
                      value={obsTargetSpot}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        setObsTargetSpot(n);
                        const found = spots.find((s) => s.spotNumber === n);
                        if (found) setObsAliasInput(found.memberAliasKo);
                      }}
                    >
                      {spots.slice(0, 8).map((s) => (
                        <option key={s.spotNumber} value={s.spotNumber}>
                          Spot {s.spotNumber}번
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      aria-label="관찰 회원 자리 별칭"
                      className="pf-os-input"
                      value={obsAliasInput}
                      onChange={(e) => setObsAliasInput(e.target.value)}
                    />
                  </div>

                  <div className="pf-os-well" style={{ fontSize: '0.8125rem', lineHeight: 1.6 }}>
                    <strong>자동 추천 레시피 ({obsCheckedIds.length}/8 반영):</strong>
                    <div style={{ marginTop: '4px' }}>{obsDerived.summaryRecipeKo}</div>
                  </div>

                  <button
                    type="button"
                    className="pf-os-btn-primary"
                    data-testid="os-apply-obs-to-spot-btn"
                    onClick={handleApplyObsToSpotMemory}
                  >
                    Spot {obsTargetSpot}번 기구 메모리에 저장
                  </button>
                </div>

                {/* Digital Participation Consent Signature Pad */}
                <div className="pf-os-sheet" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '0.9375rem', fontWeight: 600 }}>
                      비의료 움직임 참여 전자 동의 서명
                    </strong>
                    <button
                      type="button"
                      className="pf-os-btn-secondary"
                      onClick={() => {
                        const cv = signatureCanvasRef.current;
                        if (cv && typeof cv.getContext === 'function') {
                          cv.getContext('2d')?.clearRect(0, 0, cv.width, cv.height);
                        }
                      }}
                    >
                      서명 지우기
                    </button>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.8125rem', color: '#5e554a' }}>
                    웰니스 운동 지도 목적이며 불편한 동작은 패드·스프링 대체 진행에 동의합니다.
                  </p>
                  <div
                    style={{
                      border: '1px solid rgba(31,27,22,0.18)',
                      borderRadius: '10px',
                      backgroundColor: '#ffffff',
                      padding: '4px',
                    }}
                  >
                    <canvas
                      ref={signatureCanvasRef}
                      data-testid="os-waiver-canvas"
                      style={{ width: '100%', height: '88px', display: 'block', touchAction: 'none' }}
                      onPointerDown={(e) => {
                        const cv = signatureCanvasRef.current;
                        if (!cv || typeof cv.getContext !== 'function') return;
                        const ctx = cv.getContext('2d');
                        if (!ctx) return;
                        const r = cv.getBoundingClientRect();
                        sigDrawingRef.current = true;
                        ctx.strokeStyle = '#1e4636';
                        ctx.lineWidth = 2.2;
                        ctx.lineCap = 'round';
                        ctx.beginPath();
                        ctx.moveTo(e.clientX - r.left, e.clientY - r.top);
                      }}
                      onPointerMove={(e) => {
                        if (!sigDrawingRef.current) return;
                        const cv = signatureCanvasRef.current;
                        const ctx = cv?.getContext?.('2d');
                        if (!cv || !ctx) return;
                        const r = cv.getBoundingClientRect();
                        ctx.lineTo(e.clientX - r.left, e.clientY - r.top);
                        ctx.stroke();
                      }}
                      onPointerUp={() => {
                        sigDrawingRef.current = false;
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    className="pf-os-btn-secondary"
                    data-testid="os-confirm-waiver-btn"
                    onClick={() => {
                      commitFloorOps({
                        ...floorOps,
                        signedSpots: { ...floorOps.signedSpots, [String(obsTargetSpot)]: true },
                      });
                      notify(`Spot ${obsTargetSpot}번 회원 전자 동의 기록이 확정되었습니다.`);
                    }}
                  >
                    전자 동의 완료 기록
                  </button>
                </div>
              </div>
            </div>
          )}

          {memberSubMode === 'renewal' && (
            <div className="pf-os-grid-12 pf-os-renewal-grid">
              <div className="pf-os-col-6 pf-os-sheet pf-os-renewal-form-col" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <span className="pf-os-tag pf-os-tag--gold">수강권 만료 2주 전 전용</span>
                  <h2 style={{ margin: '6px 0 0', fontSize: '1.05rem', fontWeight: 600 }}>
                    2회 통과 스킬 &amp; 기구 세팅 변화 기반 재등록 카톡 생성기
                  </h2>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <label style={{ fontSize: '0.8125rem' }}>
                    회원 호칭
                    <input
                      type="text"
                      className="pf-os-input"
                      value={renMemberName}
                      onChange={(e) => setRenMemberName(e.target.value)}
                    />
                  </label>
                  <label style={{ fontSize: '0.8125rem' }}>
                    잔여 · 만료 시점
                    <input
                      type="text"
                      className="pf-os-input"
                      value={renRemaining}
                      onChange={(e) => setRenRemaining(e.target.value)}
                    />
                  </label>
                </div>

                <label style={{ fontSize: '0.8125rem' }}>
                  주로 이용하는 기구 자리 · 시간대
                  <input
                    type="text"
                    className="pf-os-input"
                    value={renSpotTime}
                    onChange={(e) => setRenSpotTime(e.target.value)}
                  />
                </label>

                <label style={{ fontSize: '0.8125rem' }}>
                  첫 방문 기구 세팅 메모리
                  <textarea
                    rows={2}
                    className="pf-os-input"
                    value={renInitSetup}
                    onChange={(e) => setRenInitSetup(e.target.value)}
                  />
                </label>

                <label style={{ fontSize: '0.8125rem' }}>
                  현재 변화된 기구 세팅
                  <textarea
                    rows={2}
                    className="pf-os-input"
                    value={renCurrSetup}
                    onChange={(e) => setRenCurrSetup(e.target.value)}
                  />
                </label>

                <label style={{ fontSize: '0.8125rem' }}>
                  다음 4주 추천 연결 목표
                  <input
                    type="text"
                    className="pf-os-input"
                    value={renNextGoal}
                    onChange={(e) => setRenNextGoal(e.target.value)}
                  />
                </label>

                <div className="pf-os-seg" role="group" aria-label="재등록 안내 온도">
                  <button
                    type="button"
                    className="pf-os-seg__btn"
                    aria-pressed={renTone === 'gentle-slot'}
                    onClick={() => setRenTone('gentle-slot')}
                  >
                    시간대 우선 홀딩
                  </button>
                  <button
                    type="button"
                    className="pf-os-seg__btn"
                    aria-pressed={renTone === 'early-benefit'}
                    onClick={() => setRenTone('early-benefit')}
                  >
                    연장 우대 동시 안내
                  </button>
                  <button
                    type="button"
                    className="pf-os-seg__btn"
                    aria-pressed={renTone === 'pure-report'}
                    onClick={() => setRenTone('pure-report')}
                  >
                    순수 성장 리포트만
                  </button>
                </div>
              </div>

              <div className="pf-os-col-6 pf-os-kakao-box pf-os-renewal-preview-col" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '0.9375rem', fontWeight: 600 }}>카카오톡 전송 미리보기</strong>
                  <span className="pf-os-tag pf-os-tag--sage">비의료 안전 표현 검증</span>
                </div>
                <div className="pf-os-kakao-bubble" data-testid="os-renewal-kakao-preview">
                  {renewalKakaoText}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  <button
                    type="button"
                    className="pf-os-btn-primary"
                    style={{ flex: 1 }}
                    data-testid="os-copy-renewal-kakao-btn"
                    onClick={() => {
                      void copyToClipboard(renewalKakaoText, '성장 리포트 카카오톡 문구가');
                    }}
                  >
                    <Copy size={15} strokeWidth={1.6} aria-hidden="true" />
                    <span>문구 복사</span>
                  </button>
                  <button
                    type="button"
                    className="pf-os-btn-secondary"
                    data-testid="os-share-renewal-kakao-btn"
                    onClick={() => {
                      void shareOrCopyKakao(`${renMemberName} 성장 리포트`, renewalKakaoText);
                    }}
                  >
                    <Share2 size={15} strokeWidth={1.6} aria-hidden="true" />
                    <span>카톡 공유</span>
                  </button>
                  <button
                    type="button"
                    className="pf-os-btn-secondary"
                    onClick={() => {
                      downloadText(`성장리포트_${renMemberName}.txt`, renewalKakaoText);
                      notify('성장 리포트 텍스트(.txt)를 저장했습니다.');
                    }}
                  >
                    .txt 저장
                  </button>
                </div>
              </div>
            </div>
          )}

          {memberSubMode === 'carecards' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="pf-os-sheet" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <div>
                  <strong style={{ fontSize: '1rem', fontWeight: 600 }}>
                    기구 없이 5분 · 상황별 예열·이완 루틴 카카오톡 카드 4종
                  </strong>
                  <div style={{ fontSize: '0.8125rem', color: '#5e554a' }}>
                    라운딩 전, 러닝·등산 출발 전, 야근·운전 후 침대 옆, 수업 직후 일상 1분 습관
                  </div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8125rem' }}>
                  <span>수신 호칭</span>
                  <input
                    type="text"
                    className="pf-os-input"
                    style={{ width: '160px' }}
                    value={careRecipientKo}
                    onChange={(e) => setCareRecipientKo(e.target.value)}
                  />
                </label>
              </div>

              <div className="pf-os-grid-12">
                {SITUATIONAL_5MIN_CARE_CARDS.map((card) => {
                  const text = card.buildMessageKo(careRecipientKo);
                  return (
                    <div
                      key={card.id}
                      className="pf-os-col-6 pf-os-kakao-box"
                      style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
                    >
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <span className="pf-os-tag pf-os-tag--sage">{card.badgeKo}</span>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="pf-os-btn-secondary"
                            onClick={() => {
                              void shareOrCopyKakao(card.titleKo, text);
                            }}
                          >
                            <Share2 size={14} strokeWidth={1.6} aria-hidden="true" />
                            <span>공유</span>
                          </button>
                          <button
                            type="button"
                            className="pf-os-btn-primary"
                            data-testid={`os-copy-care-${card.id}`}
                            onClick={() => {
                              void copyToClipboard(text, `${card.titleKo} 문구가`);
                            }}
                          >
                            카톡 복사
                          </button>
                        </div>
                      </div>
                      <strong style={{ fontSize: '0.9375rem', fontWeight: 600 }}>{card.titleKo}</strong>
                      <div className="pf-os-kakao-bubble" style={{ fontSize: '0.875rem' }}>
                        {text}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pf-os-sheet" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <strong style={{ fontSize: '0.9375rem', fontWeight: 600 }}>
                  3D 매트 스컬프 &amp; 모션 트레일 15초 인스타그램 릴스 캡션 3종
                </strong>
                <div className="pf-os-kpi-row">
                  {INSTAGRAM_3D_REELS_CAPTIONS.map((rc) => (
                    <div key={rc.id} className="pf-os-well" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '10px' }}>
                      <div>
                        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1e4636' }}>
                          {rc.titleKo}
                        </div>
                        <div style={{ fontSize: '0.8125rem', whiteSpace: 'pre-wrap', marginTop: '6px' }}>
                          {rc.captionKo}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="pf-os-btn-secondary"
                        onClick={() => {
                          void copyToClipboard(rc.captionKo, `${rc.titleKo} 캡션이`);
                        }}
                      >
                        캡션 복사
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* FLOW 4: INSTRUCTOR PAYROLL, RETENTION SIMULATOR & 14 COMPETITORS    */}
      {/* =================================================================== */}
      {section === 'insights' && (
        <div className="pf-os-grid-12">
          <div className="pf-os-col-7" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="pf-os-sheet" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>
                    출석 연동 강사 급여 · 재등록률 자동 정산
                  </h2>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#5e554a' }}>
                    플로어에서 출석 체크인을 실행하면 담당 강사의 인센티브가 실시간 합산됩니다
                  </p>
                </div>
                <button
                  type="button"
                  className="pf-os-btn-secondary"
                  onClick={() => {
                    const summary = floorOps.instructors
                      .map((inst) => {
                        const inc = Math.round(
                          ((inst.monthlyClasses * 3.8 + inst.todayCheckedInCount) *
                            inst.perAttendeeWon) /
                            10000,
                        );
                        return `• ${inst.nameKo}: 월 ${inst.monthlyClasses}타임 · 금일 출석 ${inst.todayCheckedInCount}명 · 재등록률 ${inst.renewalRatePct}% · 예상 ${inst.basePayManwon + inc}만원`;
                      })
                      .join('\n');
                    void copyToClipboard(summary, '강사 정산 요약이');
                  }}
                >
                  정산표 복사
                </button>
              </div>

              {floorOps.instructors.map((inst) => {
                const incentive = Math.round(
                  ((inst.monthlyClasses * 3.8 + inst.todayCheckedInCount) * inst.perAttendeeWon) /
                    10000,
                );
                const totalPay = inst.basePayManwon + incentive;
                return (
                  <div
                    key={inst.id}
                    className="pf-os-well"
                    style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}
                  >
                    <div>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 600 }}>{inst.nameKo}</div>
                      <div style={{ fontSize: '0.8125rem', color: '#5e554a' }}>
                        {inst.specialtyKo} · 월 {inst.monthlyClasses}타임 · 금일 출석 {inst.todayCheckedInCount}명
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className="pf-os-tag pf-os-tag--sage">
                        <Award size={13} strokeWidth={1.6} aria-hidden="true" />
                        <span>재등록 {inst.renewalRatePct}%</span>
                      </span>
                      <strong style={{ fontSize: '1rem', fontWeight: 600, color: '#1e4636' }}>
                        {totalPay.toLocaleString('ko-KR')}만원
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pf-os-sheet" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <strong style={{ fontSize: '1rem', fontWeight: 600 }}>
                만료 2주 전 성장 리포트 도입 시 매출 방어 시뮬레이터
              </strong>
              <div className="pf-os-sim-grid">
                <label style={{ fontSize: '0.8125rem' }}>
                  월 만료 예정(명)
                  <input
                    type="number"
                    min={1}
                    max={300}
                    className="pf-os-input"
                    value={simExpiring}
                    onChange={(e) => setSimExpiring(Number(e.target.value) || 18)}
                  />
                </label>
                <label style={{ fontSize: '0.8125rem' }}>
                  평균 단가(만원)
                  <input
                    type="number"
                    min={5}
                    max={300}
                    className="pf-os-input"
                    value={simPrice}
                    onChange={(e) => setSimPrice(Number(e.target.value) || 48)}
                  />
                </label>
                <label style={{ fontSize: '0.8125rem' }}>
                  재등록 상승(%p)
                  <input
                    type="number"
                    min={1}
                    max={60}
                    className="pf-os-input"
                    value={simLift}
                    onChange={(e) => setSimLift(Number(e.target.value) || 18)}
                  />
                </label>
              </div>
              <div className="pf-os-well" style={{ fontSize: '0.875rem' }}>
                월평균 <strong>약 {retentionDefense.retainedMembersPerMonth}명</strong> 추가 연장으로 매월{' '}
                <strong>+{retentionDefense.monthlyRecoveredManwon.toLocaleString('ko-KR')}만원</strong> (연간{' '}
                <strong>+{retentionDefense.annualRecoveredManwon.toLocaleString('ko-KR')}만원</strong>)의 수강권 매출이 유지됩니다.
              </div>
            </div>
          </div>

          <div className="pf-os-col-5 pf-os-sheet" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <strong style={{ fontSize: '1rem', fontWeight: 600 }}>
                14개 국내 · 글로벌 경쟁 앱 내재화 매트릭스
              </strong>
              <select
                aria-label="경쟁사 지역 필터"
                className="pf-os-input"
                style={{ width: 'auto' }}
                value={benchFilter}
                onChange={(e) => setBenchFilter(e.target.value as 'all' | 'kr' | 'global')}
              >
                <option value="all">전체 14개사</option>
                <option value="kr">국내 6개사</option>
                <option value="global">글로벌 8개사</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '460px', overflowY: 'auto' }}>
              {BENCHMARK_14_COMPETITORS.filter((c) =>
                benchFilter === 'all' ? true : c.region === benchFilter,
              ).map((comp) => (
                <div
                  key={comp.id}
                  className="pf-os-well"
                  style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{comp.nameKo}</span>
                    <button
                      type="button"
                      className="pf-os-btn-secondary"
                      style={{ minHeight: '44px', padding: '8px 12px', fontSize: '0.8125rem' }}
                      onClick={() => setSection(comp.targetSection)}
                    >
                      내재화 열기
                    </button>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#5e554a' }}>{comp.coreStrengthKo}</div>
                  <div style={{ fontSize: '0.8125rem', color: '#1e4636', fontWeight: 500 }}>
                    → {comp.internalizedModuleKo}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'tele' && (
        <Suspense
          fallback={
            <div className="pf-os-well" style={{ fontSize: '0.875rem' }}>
              웹캠 실시간 코칭 · 원격 라이브 룸 · 수업 보조 코파일럿을 불러오는 중입니다…
            </div>
          }
        >
          <LazyTeleCoPilotHub />
        </Suspense>
      )}
    </section>
  );
};
