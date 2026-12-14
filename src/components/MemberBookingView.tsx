import { ClassMotionArtwork } from './ClassMotionArtwork';
import { MovementWorkspaceCover } from './EditorialApparatusCard';
import { getAccessibleScrollBehavior } from '../utils/scrollBehavior';
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { burstFrom } from '../motion';
import {
  Activity,
  ArrowLeftRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ListFilter,
  MapPin,
  Rotate3d,
  RotateCcw,
  ShieldCheck,
  Ticket,
  Video,
  WifiOff,
} from 'lucide-react';
import { PfBadge, type PfBadgeTone } from '../design-system';
import { usePilatesStore } from '../store/usePilatesStore';
import { ACTIVE_OWNER_KEY, getActiveWorkspaceOwner } from '../lib/accountStorage';
import { RECOVERY_STORAGE_KEY } from '../lib/recoveryStorageGuard';
import { instructorScheduleSchema } from '../schemas/instructorScheduleSchema';
import { createEmptyInstructorSchedule, type InstructorScheduleData } from '../types/instructorSchedule';
import type { ApparatusType, PilatesExercise } from '../types/pilates';

const LazyRealTimeAiCoachDialog = lazy(() =>
  import('./RealTimeAiCoachStudio').then((m) => ({ default: m.RealTimeAiCoachDialog })),
);
const LazyTeleCoPilotHub = lazy(() =>
  import('./TelePilatesAndClassCoPilotHub').then((m) => ({
    default: m.TelePilatesAndClassCoPilotHub,
  })),
);
const LazyStartupEcosystemMegaHub = lazy(() =>
  import('./StartupEcosystemMegaHub').then((m) => ({
    default: m.StartupEcosystemMegaHub,
  })),
);
import {
  addScheduleDays,
  formatScheduleTime,
  localScheduleDate,
  scheduleDateRange,
  scheduleWeekStart,
} from '../utils/instructorSchedule';
import {
  MEMBER_BOOKING_STORAGE_KEY,
  type MemberBookableSlot,
  type MemberBookingActionIntent,
  type MemberSlotBookingStatus,
  type PersistedMemberBookingState,
  type PersistedMemberSlotDecision,
  buildMemberFriendlyChainBalanceGuide,
  buildMemberMutationIdempotencyKey,
  buildMemberSlotsForDate,
  computeStudioSpotStates,
  deriveMemberSlotStatus,
  findSpotMetaById,
  formatDifficultyBadgeKo,
  getApparatusSpotLabelKo,
  getApparatusStudio3dImage,
  getDefaultApparatusSpringsHint,
  isDuplicateMemberBookingMutation,
  isSlotPastFreeCancelDeadline,
  memberSlotHasStarted,
  pickDefaultOpenSpotId,
  readPersistedMemberBookingState,
  resolveMemberActionIntent,
  writePersistedMemberBookingState,
} from '../utils/memberBookingBridge';
import { LightDismissDialog } from './LightDismissDialog';
import { MemberConfirmedHomeCareCard } from './MemberConfirmedHomeCareCard';
import { SpringVisualPills } from './SpringVisualPills';
import { VisualApparatusSpotGlyph } from './VisualFlowComponents';

const LazyMember3DViewport = React.lazy(() =>
  import('./StudioInteractive3DViewport').then((m) => ({
    default: m.StudioInteractive3DViewport,
  })),
);
import {
  buildMemberPostClassRecap,
  computePassDdaySummary,
  evaluateSlotComplementFitForMember,
  formatMemberWeeklyHomeCareSummaryCopyTextKo,
  type MemberCompanionState,
  type MemberCoreBalance5MinMatPoint,
  type MemberWeeklyHomeCareAndCoreBalanceSummary,
  pickCoreBalanceMatchedMatExercise,
  readMemberCompanionState,
  summarizeBookedHomeCareCompletion,
  summarizeMemberWeeklyHomeCareAndCoreBalance,
  writeMemberCompanionState,
} from '../utils/memberHomeCareRecap';
import {
  FOUR_WEEK_PROP_CURRICULUM,
  SITUATIONAL_5MIN_CARE_CARDS,
} from '../data/studioFieldPlaybooksAndPresets';
import '../styles/atelier-luxury-v2.css';
import '../styles/member-booking.css';

const WEEKDAY_KO = ['일', '월', '화', '수', '목', '금', '토'] as const;
const MEMBER_FOCUS_LABELS: Record<string, string> = {
  '척추분절': '등을 한 마디씩 움직이기',
  '척추 분절': '등을 한 마디씩 움직이기',
  '호흡·골반 정렬': '숨 쉬며 골반 위치 느끼기',
  '복횡근': '배를 감싸는 속근육',
  '심부 코어': '몸통을 받쳐 주는 속근육',
  '둔근·하지 밸런스': '엉덩이와 다리로 균형 잡기',
  '중둔근': '엉덩이 옆 근육',
  '흉추·견갑 가동성': '등과 날개뼈 부드럽게 움직이기',
  '전신 협응': '팔과 다리를 함께 움직이기',
  '햄스트링 이완': '허벅지 뒤쪽 늘이기',
  '측면 사슬 신장': '옆구리부터 허벅지 바깥쪽까지 늘이기',
  '흉추 신전': '등 윗부분 펴기',
  '하지 밸런스': '다리로 균형 잡기',
  '코어 제어': '몸통이 흔들리지 않게 버티기',
};
const FIRST_SCHEDULE_DATE = '1900-01-01';
const LAST_SCHEDULE_DATE = '2199-12-31';

// 회원 화면에서는 강사 저장소를 읽기만 한다. 전체 작업실을 rehydrate하면 다른 탭의
// 초안이나 저장되지 않은 로컬 편집까지 함께 교체될 수 있다.
function readMemberInstructorSchedule(): InstructorScheduleData | null {
  try {
    const owner = window.localStorage.getItem(ACTIVE_OWNER_KEY)?.trim() || null;
    if (owner !== getActiveWorkspaceOwner()) return null;
    const raw = window.localStorage.getItem(RECOVERY_STORAGE_KEY);
    if (raw === null) return createEmptyInstructorSchedule();
    const envelope = JSON.parse(raw);
    if ((envelope?.version !== 3 && envelope?.version !== 0) ||
        !envelope.state || typeof envelope.state !== 'object' || Array.isArray(envelope.state)) return null;
    if (envelope.state.instructorSchedule === undefined) return createEmptyInstructorSchedule();
    const parsed = instructorScheduleSchema.safeParse(envelope.state.instructorSchedule);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function clampScheduleDate(date: string): string {
  if (date < FIRST_SCHEDULE_DATE) return FIRST_SCHEDULE_DATE;
  if (date > LAST_SCHEDULE_DATE) return LAST_SCHEDULE_DATE;
  return date;
}

const APPARATUS_FILTERS: ReadonlyArray<{ value: 'all' | ApparatusType; label: string }> = [
  { value: 'all', label: '전체 기구' },
  { value: 'reformer', label: '리포머' },
  { value: 'chair', label: '체어' },
  { value: 'cadillac', label: '캐딜락' },
  { value: 'barrel', label: '바렐' },
  { value: 'mat', label: '매트' },
];

type MemberFocusFilter = 'all' | 'core' | 'lower' | 'stretch' | 'props' | 'balance-complement';

const FOCUS_PROP_FILTERS: ReadonlyArray<{ value: MemberFocusFilter; label: string }> = [
  { value: 'all', label: '모든 운동 목적' },
  { value: 'balance-complement', label: '내 밸런스 보완 추천' },
  { value: 'core', label: '코어·바른 자세' },
  { value: 'lower', label: '엉덩이·다리 힘 기르기' },
  { value: 'stretch', label: '어깨·등 스트레칭' },
  { value: 'props', label: '소도구 활용' },
];

const APPARATUS_FILTER_LABEL_BY_VALUE = new Map(
  APPARATUS_FILTERS.map((item) => [item.value, item.label]),
);
const FOCUS_FILTER_LABEL_BY_VALUE = new Map(
  FOCUS_PROP_FILTERS.map((item) => [item.value, item.label]),
);

type MemberComplementFilterContext = Pick<
  MemberWeeklyHomeCareAndCoreBalanceSummary,
  'cumulativeFocusKind' | 'cumulativeAnteriorPct' | 'cumulativePosteriorPct' | 'balanceSampleCount'
>;

function slotMatchesFocusFilter(
  slot: MemberBookableSlot,
  filter: MemberFocusFilter,
  complementContext?: MemberComplementFilterContext,
): boolean {
  if (filter === 'all') return true;
  if (filter === 'balance-complement') {
    if (slot.myState === 'BOOKED') return false;
    return evaluateSlotComplementFitForMember({
      slot,
      cumulativeFocusKind: complementContext?.cumulativeFocusKind ?? 'balanced',
      cumulativeAnteriorPct: complementContext?.cumulativeAnteriorPct ?? 50,
      cumulativePosteriorPct: complementContext?.cumulativePosteriorPct ?? 50,
      balanceSampleCount: complementContext?.balanceSampleCount ?? 0,
    }).matches;
  }
  const hay = [
    slot.title,
    ...(slot.focusTagsKo ?? []),
    ...(slot.propBadgesKo ?? []),
    ...slot.equipmentLabels,
  ]
    .join(' ')
    .toLowerCase();
  if (filter === 'props') {
    const hasDedicatedProp = (slot.propBadgesKo ?? []).some(
      (badge) => !badge.includes('소도구 없음'),
    );
    return hasDedicatedProp || /폼롤러|미니볼|써클링|세라밴드|요가블록|아크/.test(hay);
  }
  if (filter === 'core') return /코어|복횡근|골반|정렬|복부|배에 힘|배 근육|몸통/.test(hay);
  if (filter === 'lower') return /둔근|하지|하체|중둔근|대퇴|힙|런지|엉덩이|허벅지|다리/.test(hay);
  if (filter === 'stretch') return /흉추|스트레[칭치]|신장|이완|가동성|견갑|어깨|등 펴기/.test(hay);
  return true;
}

function slotMatchesFilters(
  slot: MemberBookableSlot,
  apparatus: 'all' | ApparatusType,
  focus: MemberFocusFilter,
  availableOnly: boolean,
  now: Date,
  complementContext?: MemberComplementFilterContext,
): boolean {
  if (apparatus !== 'all' && slot.apparatus !== apparatus) return false;
  if (!slotMatchesFocusFilter(slot, focus, complementContext)) return false;
  if (!availableOnly) return true;
  if (memberSlotHasStarted(slot, now)) return false;
  const status = deriveMemberSlotStatus(slot);
  return slot.myState === 'BOOKED' || status === 'AVAILABLE' || status === 'ALMOST_FULL';
}

function findBookingTimeConflict(
  target: MemberBookableSlot,
  daySlots: readonly MemberBookableSlot[],
  decisions: PersistedMemberBookingState['slotDecisions'],
): PersistedMemberSlotDecision | undefined {
  for (const [slotId, decision] of Object.entries(decisions)) {
    if (slotId === target.id || decision.state !== 'BOOKED') continue;
    const booked = daySlots.find((slot) => slot.id === slotId);
    if (booked) {
      if (
        booked.occurrenceStatus === 'scheduled' &&
        booked.startTime < target.endTime &&
        target.startTime < booked.endTime
      ) return decision;
    } else if (decision.slotDate === target.date && decision.slotTime === target.startTime) {
      // 시간표에서 찾을 수 없는 이전 기록에는 시작 시각만 남아 있다.
      return decision;
    }
  }
}

type MemberDialogIntent = MemberBookingActionIntent | 'CHANGE_SPOT';
type MemberDialogAction = {
  dialogSeq: number;
  slot: MemberBookableSlot;
  intent: MemberDialogIntent;
};

function formatDateBadge(dateIso: string): { weekday: string; monthDay: string } {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return {
    weekday: WEEKDAY_KO[dt.getDay()] ?? '',
    monthDay: `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`,
  };
}

function formatFreeCancelDeadlineKo(
  slot: Pick<MemberBookableSlot, 'date' | 'startTime' | 'freeCancelHoursBefore'>,
): string | null {
  const [y, m, d] = slot.date.split('-').map(Number);
  const [hh, mm] = slot.startTime.split(':').map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null;
  const deadline = new Date(y, m - 1, d, hh, mm, 0, 0);
  if (!Number.isFinite(deadline.getTime())) return null;
  deadline.setTime(deadline.getTime() - slot.freeCancelHoursBefore * 3_600_000);
  const month = String(deadline.getMonth() + 1).padStart(2, '0');
  const day = String(deadline.getDate()).padStart(2, '0');
  const weekday = WEEKDAY_KO[deadline.getDay()] ?? '';
  const timeLabel = formatScheduleTime(
    `${String(deadline.getHours()).padStart(2, '0')}:${String(deadline.getMinutes()).padStart(2, '0')}`,
  );
  return `${month}/${day}(${weekday}) ${timeLabel}`;
}

function statusPillMeta(
  slot: MemberBookableSlot,
  status: MemberSlotBookingStatus,
  now: Date,
): { label: string; tone: PfBadgeTone } {
  if (slot.date < localScheduleDate(now)) return { label: '종료된 수업', tone: 'neutral' };
  if (memberSlotHasStarted(slot, now) && slot.occurrenceStatus === 'scheduled') {
    const ongoing = slot.date === localScheduleDate(now) && slot.endTime > now.toTimeString().slice(0, 5);
    return { label: ongoing ? '수업 진행 중' : '종료된 수업', tone: 'neutral' };
  }
  if (slot.myState === 'BOOKED') {
    if (slot.occurrenceStatus === 'cancelled') {
      return { label: '✕ 폐강 · 횟수 복원 가능', tone: 'danger' };
    }
    if (slot.occurrenceStatus === 'moved') {
      return { label: '▲ 일정 변경 · 예약 정리 필요', tone: 'warning' };
    }
    if (slot.occurrenceStatus === 'closed') {
      return { label: '■ 마감 변경 · 예약 취소 가능', tone: 'warning' };
    }
    const spotPart = slot.mySpotId ? ` · ${slot.mySpotId}번 자리` : '';
    return { label: `✓ 내 예약 확정${spotPart}`, tone: 'sage' };
  }
  if (slot.myState === 'WAITLISTED') {
    if (slot.occurrenceStatus !== 'scheduled') {
      return { label: '✕ 수업 변경 · 대기 정리', tone: 'warning' };
    }
    return {
      label: `◆ 내 대기 ${slot.myWaitlistOrder ?? 1}번`,
      tone: 'warning',
    };
  }
  if (slot.occurrenceStatus === 'cancelled') {
    return { label: '✕ 폐강 안내', tone: 'danger' };
  }
  if (slot.occurrenceStatus === 'moved') {
    return { label: '■ 일정 변경됨', tone: 'neutral' };
  }
  switch (status) {
    case 'AVAILABLE':
      return { label: '● 예약 가능', tone: 'sage' };
    case 'ALMOST_FULL':
      return { label: '▲ 마감 임박 · 잔여 1석', tone: 'warning' };
    case 'WAITLIST':
      return { label: '◆ 대기 신청 가능', tone: 'warning' };
    case 'CLOSED':
      return { label: '■ 정원 마감', tone: 'neutral' };
    case 'CANCELED':
      return { label: '✕ 폐강 안내', tone: 'danger' };
  }
}

function ctaButtonLabel(
  slot: MemberBookableSlot,
  intent: MemberBookingActionIntent | null,
  now: Date,
): string {
  if (intent === 'CANCEL_BOOKING') return '예약 취소';
  if (intent === 'CANCEL_WAITLIST') return '대기 취소';
  if (memberSlotHasStarted(slot, now)) return '접수 종료';
  if (slot.occurrenceStatus === 'cancelled') return '폐강됨';
  if (slot.occurrenceStatus === 'moved') return '일정 변경됨';
  if (intent === 'BOOK') return '예약하기';
  if (intent === 'WAITLIST') return '대기 신청';
  return '마감됨';
}

export type MemberPortalSection = 'schedule' | 'bookings' | 'wallet';

export interface MemberBookingViewProps {
  readonly onSwitchToInstructor?: () => void;
  readonly activeSection?: MemberPortalSection;
  readonly onOpenSchedule?: () => void;
}

export const MemberBookingView: React.FC<MemberBookingViewProps> = ({
  onSwitchToInstructor,
  activeSection,
  onOpenSchedule,
}) => {
  // Embedded views expose all sections. The app's three navigation destinations
  // each present a single task while sharing the booking and filter state.
  const page = onOpenSchedule ? activeSection : undefined;
  const [schedule, setSchedule] = useState(() =>
    readMemberInstructorSchedule() ?? usePilatesStore.getState().instructorSchedule,
  );
  const savedSequences = usePilatesStore((s) => s.savedSequences);
  const exercises = usePilatesStore((s) => s.exercises);
  const datedSequencePlanning = usePilatesStore((s) => s.datedSequencePlanning);
  const [now, setNow] = useState(() => new Date());
  const todayIso = localScheduleDate(now);

  useEffect(() => {
    let timer: number;
    const refresh = () => {
      window.clearTimeout(timer);
      const current = new Date();
      setNow(current);
      timer = window.setTimeout(refresh, 60_000 - (current.getTime() % 60_000));
    };
    timer = window.setTimeout(refresh, 60_000 - (Date.now() % 60_000));
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [apparatusFilter, setApparatusFilter] = useState<'all' | ApparatusType>('all');
  const [focusFilter, setFocusFilter] = useState<MemberFocusFilter>('all');
  const [availableOnly, setAvailableOnly] = useState<boolean>(false);
  const [hasInteractedSchedule, setHasInteractedSchedule] = useState<boolean>(false);
  const [memberAiCoachOpen, setMemberAiCoachOpen] = useState<boolean>(false);
  const [memberAiCoachExercise, setMemberAiCoachExercise] = useState<PilatesExercise | null>(null);
  const [memberAiCoachCoreBalancePoint, setMemberAiCoachCoreBalancePoint] =
    useState<MemberCoreBalance5MinMatPoint | null>(null);
  const [walletSummaryCopied, setWalletSummaryCopied] = useState<boolean>(false);
  const [walletSummaryFallbackText, setWalletSummaryFallbackText] = useState<string | null>(null);
  const [memberTeleRoomOpen, setMemberTeleRoomOpen] = useState<boolean>(false);
  const [memberWellnessHubOpen, setMemberWellnessHubOpen] = useState<boolean>(false);
  const [portalState, setPortalState] = useState<PersistedMemberBookingState>(() =>
    readPersistedMemberBookingState(todayIso),
  );
  const [companionState, setCompanionState] = useState<MemberCompanionState>(() =>
    readMemberCompanionState(),
  );
  const updateCompanionState = (next: MemberCompanionState) => {
    setCompanionState(next);
    writeMemberCompanionState(next);
  };
  const livePortalRef = useRef<PersistedMemberBookingState>(portalState);
  const confirmLockRef = useRef<boolean>(false);
  const nextDialogSeqRef = useRef<number>(0);
  const consumedDialogSeqRef = useRef<number>(0);

  const [pendingAction, setPendingAction] = useState<MemberDialogAction | null>(null);
  const [selectedSpotId, setSelectedSpotId] = useState<string>('R2');
  const selectedSpotIdRef = useRef<string>('R2');
  const [lateCancelAgreed, setLateCancelAgreed] = useState<boolean>(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [errorAlert, setErrorAlert] = useState<string | null>(null);
  const [isBrowserOnline, setIsBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  );
  const [simulateOffline, setSimulateOffline] = useState(false);

  const dayButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const spotButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectSpot = (nextSpotId: string) => {
    selectedSpotIdRef.current = nextSpotId;
    setSelectedSpotId(nextSpotId);
  };

  useEffect(() => {
    const unsubscribe = usePilatesStore.subscribe((next, previous) => {
      if (next.instructorSchedule !== previous.instructorSchedule) setSchedule(next.instructorSchedule);
    });
    const syncOtherTab = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage) return;
      if (event.key === RECOVERY_STORAGE_KEY || event.key === ACTIVE_OWNER_KEY || event.key === null) {
        const current = readMemberInstructorSchedule();
        if (current) setSchedule(current);
        else {
          setPendingAction(null);
          setErrorAlert('최신 시간표를 읽을 수 없습니다. 이 기기의 작업실과 저장 권한을 확인해 주세요.');
        }
      }
      if (event.key !== MEMBER_BOOKING_STORAGE_KEY && event.key !== null) return;
      const next = readPersistedMemberBookingState(localScheduleDate());
      livePortalRef.current = next;
      setPortalState(next);
      setPendingAction(null);
      setErrorAlert(null);
      setFeedbackBanner('다른 탭의 변경 사항을 반영했습니다. 예약 내역과 수강권 횟수를 확인해 주세요.');
    };
    window.addEventListener('storage', syncOtherTab);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', syncOtherTab);
    };
  }, []);

  useEffect(() => {
    if (page) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.getElementById('workspace-main-heading')?.focus({ preventScroll: true });
      return;
    }
    if (!activeSection) return;
    if (activeSection === 'schedule') {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const sectionId =
      activeSection === 'wallet' ? 'member-wallet-section' : 'member-bookings-section';
    document.getElementById(sectionId)?.scrollIntoView?.({ behavior: getAccessibleScrollBehavior(), block: 'start' });
  }, [activeSection, page]);

  useEffect(() => {
    const onOnline = () => setIsBrowserOnline(true);
    const onOffline = () => setIsBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const isOfflineReadOnly = !isBrowserOnline || simulateOffline;
  const isPassExpired = portalState.pass.expiresAtIso < selectedDate;

  const weekStart = useMemo(() => scheduleWeekStart(selectedDate), [selectedDate]);
  const weekDates = useMemo(
    () => scheduleDateRange(weekStart, clampScheduleDate(addScheduleDays(weekStart, 6))),
    [weekStart],
  );

  const { slots: daySlots, weekCounts } = useMemo(
    () =>
      buildMemberSlotsForDate({
        selectedDate,
        schedule,
        savedSequences,
        decisions: portalState.slotDecisions,
        exercises,
        datedAssignments: datedSequencePlanning?.assignments ?? [],
      }),
    [
      selectedDate,
      schedule,
      savedSequences,
      portalState.slotDecisions,
      exercises,
      datedSequencePlanning,
    ],
  );

  const myActiveBookingEntries = useMemo(
    () =>
      Object.entries(portalState.slotDecisions).sort(([, a], [, b]) => {
        const dateCmp = (a.slotDate ?? '').localeCompare(b.slotDate ?? '');
        if (dateCmp !== 0) return dateCmp;
        return (a.slotTime ?? '').localeCompare(b.slotTime ?? '');
      }),
    [portalState.slotDecisions],
  );

  const bookedSlotIds = useMemo(
    () =>
      myActiveBookingEntries
        .filter(([, decision]) => decision.state === 'BOOKED')
        .map(([id]) => id),
    [myActiveBookingEntries],
  );

  const homeCareCompletionSummary = useMemo(
    () =>
      summarizeBookedHomeCareCompletion({
        bookedSlotIds,
        completedHomeCareSlotIds: companionState.completedHomeCareSlotIds,
      }),
    [bookedSlotIds, companionState.completedHomeCareSlotIds],
  );

  const resolveSlotFromDecision = useCallback(
    (
      slotId: string,
      decision: PersistedMemberSlotDecision,
      decisionsMap: PersistedMemberBookingState['slotDecisions'],
    ): MemberBookableSlot => {
      const targetDate = decision.slotDate ?? selectedDate;
      const matched = buildMemberSlotsForDate({
        selectedDate: targetDate,
        schedule,
        savedSequences,
        decisions: decisionsMap,
        exercises,
        datedAssignments: datedSequencePlanning?.assignments ?? [],
      }).slots.find((item) => item.id === slotId);
      if (matched) return matched;

      return {
        id: slotId,
        classId: slotId,
        date: targetDate,
        startTime: decision.slotTime ?? '10:00',
        endTime: decision.slotTime ?? '10:50',
        title: decision.slotTitle ?? '예약한 수업',
        locationAlias: '스튜디오 룸',
        apparatus: 'reformer',
        equipmentLabels: ['리포머'],
        occurrenceStatus: 'cancelled',
        baseEnrolled: 0,
        maxCapacity: 6,
        baseWaitlist: 0,
        maxWaitlist: 3,
        freeCancelHoursBefore: 12,
        myState: decision.state,
        mySpotId: decision.spotId,
        myWaitlistOrder: decision.waitlistOrder,
        ...(decision.chainBalanceSnapshot
          ? {
              memberChainBalance: buildMemberFriendlyChainBalanceGuide(
                decision.chainBalanceSnapshot,
              ),
            }
          : {}),
      };
    },
    [selectedDate, schedule, savedSequences, exercises, datedSequencePlanning],
  );

  const walletWeeklyCoreSummary = useMemo(() => {
    const bookedEntries = myActiveBookingEntries
      .filter(([, decision]) => decision.state === 'BOOKED')
      .map(([slotId, decision]) => {
        const resolved = resolveSlotFromDecision(slotId, decision, portalState.slotDecisions);
        return {
          slotId,
          slotDate: decision.slotDate ?? resolved.date,
          slotTitleKo: decision.slotTitle ?? resolved.title,
          slot: resolved,
        };
      });
    const weekStartIso = weekDates[0] ?? weekStart;
    const weekEndIso = weekDates[weekDates.length - 1] ?? clampScheduleDate(addScheduleDays(weekStartIso, 6));
    return summarizeMemberWeeklyHomeCareAndCoreBalance({
      bookedEntries,
      weekStartIso,
      weekEndIso,
      completedHomeCareSlotIds: companionState.completedHomeCareSlotIds,
      exercises,
    });
  }, [
    myActiveBookingEntries,
    portalState.slotDecisions,
    resolveSlotFromDecision,
    weekDates,
    weekStart,
    companionState.completedHomeCareSlotIds,
    exercises,
  ]);

  const apparatusSlotCounts = useMemo(() => {
    const counts: Record<'all' | ApparatusType, number> = {
      all: 0,
      reformer: 0,
      chair: 0,
      cadillac: 0,
      barrel: 0,
      mat: 0,
    };
    for (const slot of daySlots) {
      if (
        !slotMatchesFilters(slot, 'all', focusFilter, availableOnly, now, walletWeeklyCoreSummary)
      ) {
        continue;
      }
      counts.all += 1;
      if (slot.apparatus !== 'mixed') {
        counts[slot.apparatus] += 1;
      }
    }
    return counts;
  }, [daySlots, focusFilter, availableOnly, now, walletWeeklyCoreSummary]);

  const filteredSlots = useMemo(
    () =>
      daySlots.filter((slot) =>
        slotMatchesFilters(
          slot,
          apparatusFilter,
          focusFilter,
          availableOnly,
          now,
          walletWeeklyCoreSummary,
        ),
      ),
    [daySlots, apparatusFilter, focusFilter, availableOnly, now, walletWeeklyCoreSummary],
  );

  const nextMatchingClassDate = useMemo(() => {
    if (filteredSlots.length > 0) return null;
    const nextDate = addScheduleDays(selectedDate, 1);
    const firstDate = nextDate < todayIso ? todayIso : nextDate;
    // This is a bounded discovery shortcut, not a change to booking eligibility.
    // Only search when the current result list is empty.
    for (let offset = 0; offset < 28; offset += 1) {
      const date = addScheduleDays(firstDate, offset);
      if (date > LAST_SCHEDULE_DATE) break;
      const { slots } = buildMemberSlotsForDate({
        selectedDate: date,
        schedule,
        savedSequences,
        decisions: portalState.slotDecisions,
        exercises,
        datedAssignments: datedSequencePlanning?.assignments ?? [],
      });
      if (
        slots.some(
          (slot) =>
            slot.occurrenceStatus === 'scheduled' &&
            slotMatchesFilters(
              slot,
              apparatusFilter,
              focusFilter,
              availableOnly,
              now,
              walletWeeklyCoreSummary,
            ),
        )
      ) {
        return date;
      }
    }
    return null;
  }, [
    filteredSlots.length,
    now,
    selectedDate,
    todayIso,
    schedule,
    savedSequences,
    portalState.slotDecisions,
    exercises,
    datedSequencePlanning,
    apparatusFilter,
    focusFilter,
    availableOnly,
    walletWeeklyCoreSummary,
  ]);

  const handleToggleHomeCareCompleted = (targetSlotId: string, targetTitleKo: string) => {
    const currentCompleted = { ...(companionState.completedHomeCareSlotIds ?? {}) };
    const alreadyCompleted = Boolean(currentCompleted[targetSlotId]);
    if (alreadyCompleted) {
      delete currentCompleted[targetSlotId];
    } else {
      currentCompleted[targetSlotId] = new Date().toISOString();
    }
    updateCompanionState({
      ...companionState,
      completedHomeCareSlotIds: currentCompleted,
    });
    setFeedbackBanner(
      alreadyCompleted
        ? `'${targetTitleKo}' 5분 매트 복습 완료 표시를 해제했습니다.`
        : `'${targetTitleKo}' 5분 매트 복습을 완료로 기록했습니다.`,
    );
  };

  const exercisesById = useMemo(
    () => new Map(exercises.map((ex) => [ex.id, ex])),
    [exercises],
  );

  const handleOpenHomeCareAiCoach = (point: MemberCoreBalance5MinMatPoint) => {
    const matched =
      exercisesById.get(point.matchedMatExerciseId) ??
      pickCoreBalanceMatchedMatExercise(exercises, point.focusKind);
    setMemberAiCoachCoreBalancePoint(point);
    setMemberAiCoachExercise(matched);
    setMemberAiCoachOpen(true);
  };

  const handleOpenComplementRecommendedSchedule = () => {
    setHasInteractedSchedule(true);
    setApparatusFilter('all');
    setFocusFilter('balance-complement');
    const hasMatchOnSelectedDate = daySlots.some(
      (slot) =>
        slot.occurrenceStatus === 'scheduled' &&
        !memberSlotHasStarted(slot, now) &&
        slotMatchesFilters(
          slot,
          'all',
          'balance-complement',
          availableOnly,
          now,
          walletWeeklyCoreSummary,
        ),
    );
    if (!hasMatchOnSelectedDate) {
      for (let offset = 0; offset < 28; offset += 1) {
        const candidateDate = addScheduleDays(todayIso, offset);
        if (candidateDate > LAST_SCHEDULE_DATE) break;
        const { slots } = buildMemberSlotsForDate({
          selectedDate: candidateDate,
          schedule,
          savedSequences,
          decisions: portalState.slotDecisions,
          exercises,
          datedAssignments: datedSequencePlanning?.assignments ?? [],
        });
        if (
          slots.some(
            (slot) =>
              slot.occurrenceStatus === 'scheduled' &&
              !memberSlotHasStarted(slot, now) &&
              slotMatchesFilters(
                slot,
                'all',
                'balance-complement',
                availableOnly,
                now,
                walletWeeklyCoreSummary,
              ),
          )
        ) {
          setSelectedDate(candidateDate);
          break;
        }
      }
    }
    if (onOpenSchedule) {
      onOpenSchedule();
      return;
    }
    document
      .getElementById('member-schedule-section')
      ?.scrollIntoView?.({ behavior: getAccessibleScrollBehavior(), block: 'start' });
  };

  const passRatio = Math.min(
    1,
    Math.max(0, portalState.pass.remainingCount / Math.max(1, portalState.pass.totalCount)),
  );
  const passDdaySummary = useMemo(
    () =>
      computePassDdaySummary({
        expiresAtIso: portalState.pass.expiresAtIso,
        todayIso,
        remainingCount: portalState.pass.remainingCount,
        totalCount: portalState.pass.totalCount,
      }),
    [
      portalState.pass.expiresAtIso,
      todayIso,
      portalState.pass.remainingCount,
      portalState.pass.totalCount,
    ],
  );
  const ringCircumference = 2 * Math.PI * 36;
  const ringOffset = ringCircumference * (1 - passRatio);

  const activeStepIndex: 1 | 2 | 3 = pendingAction ? 3 : hasInteractedSchedule ? 2 : 1;

  const closePendingDialog = () => {
    if (confirmLockRef.current) return;
    setPendingAction(null);
    setLateCancelAgreed(false);
  };

  const handleCopyWalletWeeklySummary = async () => {
    const copyText = formatMemberWeeklyHomeCareSummaryCopyTextKo(walletWeeklyCoreSummary);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(copyText);
        setWalletSummaryCopied(true);
        setWalletSummaryFallbackText(null);
        setFeedbackBanner('이번 주 5분 매트 복습 달성률 및 코어 밸런스 요약을 복사했습니다.');
        return;
      } catch {
        // Fall through to inline read-only textarea fallback
      }
    }
    setWalletSummaryCopied(false);
    setWalletSummaryFallbackText(copyText);
    setFeedbackBanner('주간 코어 밸런스 요약 노트를 아래 미리보기 상자에 열었습니다.');
  };

  const handleSlotActionClick = (slot: MemberBookableSlot, preferredSpotId?: string) => {
    if (confirmLockRef.current) return;
    setHasInteractedSchedule(true);
    setErrorAlert(null);
    setFeedbackBanner(null);

    if (isOfflineReadOnly) {
      setErrorAlert(
        '오프라인 상태에서는 시간표와 수강권 현황만 확인할 수 있습니다. 네트워크 연결 후 예약·취소를 진행해 주세요.',
      );
      return;
    }

    const currentPortal = livePortalRef.current;
    const latestDecision = currentPortal.slotDecisions[slot.id];
    const latestSlot: MemberBookableSlot = {
      ...slot,
      myState: latestDecision?.state ?? 'NONE',
      mySpotId: latestDecision?.spotId,
      myWaitlistOrder: latestDecision?.waitlistOrder,
    };
    const current = new Date();
    const intent = resolveMemberActionIntent(latestSlot, current);
    if (!intent) {
      setNow(current);
      setErrorAlert('이 수업의 접수가 종료되었습니다. 시간표에서 다른 수업을 선택해 주세요.');
      return;
    }

    if (intent === 'BOOK' || intent === 'WAITLIST') {
      if (currentPortal.pass.expiresAtIso < latestSlot.date) {
        setErrorAlert(
          `선택한 수업일(${latestSlot.date})이 수강권 만료일(${currentPortal.pass.expiresAtIso}) 이후여서 신청할 수 없습니다. 센터에 기간 연장을 문의해 주세요.`,
        );
        return;
      }
      if (currentPortal.pass.remainingCount <= 0) {
        setErrorAlert(
          '남은 수강권 횟수가 0회여서 예약 및 대기 신청을 진행할 수 없습니다. 기존 예약을 정리하거나 수강권을 갱신한 뒤 이용해 주세요.',
        );
        return;
      }
      const timeConflict = findBookingTimeConflict(latestSlot, daySlots, currentPortal.slotDecisions);
      if (timeConflict) {
        setErrorAlert(
          `선택한 시간대(${formatScheduleTime(latestSlot.startTime)} – ${formatScheduleTime(latestSlot.endTime)})에 이미 예약한 수업('${timeConflict.slotTitle ?? '기존 수업'}')이 있습니다. 기존 예약을 먼저 취소한 뒤 신청해 주세요.`,
        );
        return;
      }
      if (intent === 'BOOK') {
        const spotStates = computeStudioSpotStates(latestSlot);
        const savedFav = companionState.preferredSpotByApparatus[latestSlot.apparatus];
        const candidatePreferred = preferredSpotId ?? savedFav;
        const validPreferred =
          candidatePreferred &&
          spotStates.some((item) => item.spotId === candidatePreferred && !item.occupiedByOther)
            ? candidatePreferred
            : pickDefaultOpenSpotId(latestSlot);
        selectSpot(validPreferred);
      }
    }

    setLateCancelAgreed(false);
    setPendingAction({
      dialogSeq: ++nextDialogSeqRef.current,
      slot: latestSlot,
      intent,
    });
  };

  const handleOpenChangeSpot = (slot: MemberBookableSlot) => {
    if (confirmLockRef.current) return;
    setHasInteractedSchedule(true);
    setErrorAlert(null);
    setFeedbackBanner(null);

    if (isOfflineReadOnly) {
      setErrorAlert(
        '오프라인 상태에서는 기구 자리를 변경할 수 없습니다. 네트워크 연결 후 다시 시도해 주세요.',
      );
      return;
    }

    const currentPortal = livePortalRef.current;
    const latestDecision = currentPortal.slotDecisions[slot.id];
    if (!latestDecision || latestDecision.state !== 'BOOKED') return;

    const latestSlot: MemberBookableSlot = {
      ...slot,
      myState: 'BOOKED',
      mySpotId: latestDecision.spotId,
      myWaitlistOrder: latestDecision.waitlistOrder,
    };

    if (memberSlotHasStarted(latestSlot, new Date()) || latestSlot.occurrenceStatus !== 'scheduled') {
      setErrorAlert('이미 종료되었거나 일정이 변경된 수업은 자리를 변경할 수 없습니다.');
      return;
    }

    const alternativeOpenSpot = computeStudioSpotStates(latestSlot).find(
      (item) => !item.occupiedByOther && item.spotId !== latestDecision.spotId,
    );
    if (!alternativeOpenSpot) {
      setErrorAlert('현재 다른 빈 자리가 없어 기구 자리를 변경할 수 없습니다.');
      return;
    }

    selectSpot(alternativeOpenSpot.spotId);
    setLateCancelAgreed(false);
    setPendingAction({
      dialogSeq: ++nextDialogSeqRef.current,
      slot: latestSlot,
      intent: 'CHANGE_SPOT',
    });
  };

  const isPendingLateCancel = useMemo(() => {
    if (pendingAction?.intent !== 'CANCEL_BOOKING') return false;
    const decision = portalState.slotDecisions[pendingAction.slot.id];
    return isSlotPastFreeCancelDeadline(pendingAction.slot, decision?.updatedAt);
  }, [pendingAction, portalState.slotDecisions]);

  const commitPendingAction = (
    { slot, intent, dialogSeq }: MemberDialogAction,
    expectedPortal: PersistedMemberBookingState,
  ) => {
    const current = new Date();
    const currentPortal = readPersistedMemberBookingState(localScheduleDate(current));
    if (JSON.stringify(currentPortal) !== JSON.stringify(expectedPortal)) {
      livePortalRef.current = currentPortal;
      setPortalState(currentPortal);
      setPendingAction(null);
      setErrorAlert('예약 내역이 변경되었습니다. 최신 수강권 횟수를 확인하고 다시 선택해 주세요.');
      return;
    }
    const activeSpotId = selectedSpotIdRef.current;
    const mutationKey = buildMemberMutationIdempotencyKey({
      participantAlias: currentPortal.pass.participantAlias,
      slotId: slot.id,
      intent,
      spotId: intent === 'BOOK' || intent === 'CHANGE_SPOT' ? activeSpotId : undefined,
      dialogSeq,
    });
    if (isDuplicateMemberBookingMutation(currentPortal, mutationKey)) {
      setPendingAction(null);
      return;
    }
    const existingDecision = currentPortal.slotDecisions[slot.id];
    const nowIso = new Date().toISOString();
    const nextDecisions = { ...currentPortal.slotDecisions };
    let nextRemaining = currentPortal.pass.remainingCount;
    let message = '';

    // storage 이벤트가 아직 도착하지 않았더라도 확정하는 순간의 강사 시간표로 판정한다.
    const currentSchedule = readMemberInstructorSchedule();
    if (!currentSchedule) {
      setPendingAction(null);
      setErrorAlert('최신 시간표를 읽을 수 없어 예약 변경을 멈췄습니다. 작업실과 저장 권한을 확인한 뒤 다시 시도해 주세요.');
      return;
    }
    setSchedule(currentSchedule);
    const latest = usePilatesStore.getState();
    const currentDay = buildMemberSlotsForDate({
      selectedDate: slot.date,
      schedule: currentSchedule,
      savedSequences: latest.savedSequences,
      decisions: currentPortal.slotDecisions,
      exercises: latest.exercises,
      datedAssignments: latest.datedSequencePlanning?.assignments ?? [],
    }).slots;
    const currentSlot = currentDay.find((item) => item.id === slot.id);
    const isCancellation = intent === 'CANCEL_BOOKING' || intent === 'CANCEL_WAITLIST';
    const scheduleChanged = currentSlot
      ? currentSlot.startTime !== slot.startTime ||
        currentSlot.endTime !== slot.endTime ||
        currentSlot.locationAlias !== slot.locationAlias ||
        currentSlot.apparatus !== slot.apparatus ||
        currentSlot.title !== slot.title
      : !isCancellation;
    if (scheduleChanged) {
      setErrorAlert('시간표가 변경되었습니다. 최신 수업 일정을 확인하고 다시 선택해 주세요.');
      setPendingAction(null);
      return;
    }
    // 삭제된 회차에 남은 예약·대기는 정리할 수 있고 회원에게 위약 차감을 적용하지 않는다.
    const liveSlot = currentSlot ?? { ...slot, occurrenceStatus: 'cancelled' as const };
    const lateCancel = intent === 'CANCEL_BOOKING' &&
      isSlotPastFreeCancelDeadline(liveSlot, existingDecision?.updatedAt);
    if (lateCancel && !lateCancelAgreed) {
      setPendingAction({ slot: liveSlot, intent, dialogSeq });
      return;
    }

    if (intent === 'CHANGE_SPOT') {
      if (!existingDecision || existingDecision.state !== 'BOOKED') {
        setPendingAction(null);
        return;
      }
      if (memberSlotHasStarted(liveSlot, current) || liveSlot.occurrenceStatus !== 'scheduled') {
        setErrorAlert('수업 상태가 변경되어 기구 자리를 변경하지 못했습니다.');
        setPendingAction(null);
        return;
      }
      const chosenSpot = computeStudioSpotStates(liveSlot).find(
        (item) => item.spotId === activeSpotId,
      );
      if (!chosenSpot || chosenSpot.occupiedByOther || activeSpotId === existingDecision.spotId) {
        setErrorAlert('선택한 기구 자리가 방금 마감되었습니다. 다른 빈 자리를 선택해 주세요.');
        setPendingAction(null);
        return;
      }
      const prevSpotId = existingDecision.spotId ?? '기존';
      const spotMeta = findSpotMetaById(liveSlot.apparatus, activeSpotId);
      const apparatusNameKo = getApparatusSpotLabelKo(liveSlot.apparatus);
      const nextSpotDesc = spotMeta ? `${spotMeta.spotId}(${spotMeta.zoneKo})` : activeSpotId;
      nextDecisions[slot.id] = {
        ...existingDecision,
        spotId: activeSpotId,
      };
      message = `'${slot.title}' 기구 자리를 ${apparatusNameKo} ${prevSpotId}번 → ${nextSpotDesc}번으로 변경했습니다. (추가 차감 없음 · 남은 수강권 ${nextRemaining}회)`;
    } else {
      if (resolveMemberActionIntent(liveSlot, current) !== intent) {
        setErrorAlert(
          '수업 상태가 변경되었습니다. 최신 예약 가능 상태를 확인한 뒤 다시 시도해 주세요.',
        );
        setPendingAction(null);
        return;
      }

      if ((intent === 'BOOK' || intent === 'WAITLIST') && currentPortal.pass.expiresAtIso < liveSlot.date) {
        setErrorAlert('수강권 유효기간이 지나 신청할 수 없습니다.');
        setPendingAction(null);
        return;
      }

      if (intent === 'BOOK') {
        if (existingDecision?.state === 'BOOKED') {
          setPendingAction(null);
          return;
        }
        if (nextRemaining <= 0) {
          setErrorAlert('남은 수강권 횟수가 부족해 예약을 확정하지 못했습니다.');
          setPendingAction(null);
          return;
        }
        if (findBookingTimeConflict(liveSlot, currentDay, currentPortal.slotDecisions)) {
          setErrorAlert('예약된 다른 수업과 시간이 겹쳐 중복 예약을 차단했습니다.');
          setPendingAction(null);
          return;
        }
        const chosenSpot = computeStudioSpotStates(liveSlot).find(
          (item) => item.spotId === activeSpotId,
        );
        if (!chosenSpot || chosenSpot.occupiedByOther) {
          setErrorAlert('선택한 기구 자리가 이미 마감되었습니다. 다른 자리를 선택해 주세요.');
          setPendingAction(null);
          return;
        }
        const spotMeta = findSpotMetaById(liveSlot.apparatus, activeSpotId);
        const apparatusNameKo = getApparatusSpotLabelKo(slot.apparatus);
        const spotDesc = spotMeta
          ? `${apparatusNameKo} ${spotMeta.spotId}(${spotMeta.zoneKo})`
          : `${apparatusNameKo} ${activeSpotId}`;
        const balanceSource = liveSlot.memberChainBalance ?? slot.memberChainBalance;
        nextRemaining -= 1;
        nextDecisions[slot.id] = {
          state: 'BOOKED',
          spotId: activeSpotId,
          slotTitle: slot.title,
          slotDate: slot.date,
          slotTime: slot.startTime,
          ...(balanceSource
            ? {
                chainBalanceSnapshot: {
                  anteriorPct: balanceSource.anteriorPct,
                  posteriorPct: balanceSource.posteriorPct,
                },
              }
            : {}),
          updatedAt: nowIso,
        };
        message = `'${slot.title}' (${formatScheduleTime(slot.startTime)} · ${spotDesc}) 예약이 확정되었습니다. 남은 수강권 ${nextRemaining}회`;
      } else if (intent === 'WAITLIST') {
        if (existingDecision?.state === 'WAITLISTED') {
          setPendingAction(null);
          return;
        }
        if (nextRemaining <= 0) {
          setErrorAlert('남은 수강권 횟수가 0회여서 대기 신청을 확정하지 못했습니다.');
          setPendingAction(null);
          return;
        }
        if (findBookingTimeConflict(liveSlot, currentDay, currentPortal.slotDecisions)) {
          setErrorAlert('예약된 다른 수업과 시간이 겹쳐 대기 신청을 차단했습니다.');
          setPendingAction(null);
          return;
        }
        const waitlistOrder = liveSlot.baseWaitlist + 1;
        nextDecisions[slot.id] = {
          state: 'WAITLISTED',
          slotTitle: slot.title,
          slotDate: slot.date,
          slotTime: slot.startTime,
          waitlistOrder,
          updatedAt: nowIso,
        };
        message = `'${slot.title}' 대기 ${waitlistOrder}번을 이 기기에 기록했습니다. 수강권은 ${nextRemaining}회 남았습니다.`;
      } else if (intent === 'CANCEL_BOOKING') {
        if (!existingDecision || existingDecision.state !== 'BOOKED') {
          setPendingAction(null);
          return;
        }
        delete nextDecisions[slot.id];
        if (lateCancel) {
          message = `'${slot.title}' 예약을 취소했습니다. 무료 취소 기한(${slot.freeCancelHoursBefore}시간 전) 경과로 수강권 횟수는 복원되지 않습니다 (남은 수강권 ${nextRemaining}회).`;
        } else {
          nextRemaining = Math.min(currentPortal.pass.totalCount, nextRemaining + 1);
          message = `'${slot.title}' 예약을 취소하고 수강권 1회를 복원했습니다. 남은 수강권 ${nextRemaining}회`;
        }
      } else if (intent === 'CANCEL_WAITLIST') {
        if (!existingDecision || existingDecision.state !== 'WAITLISTED') {
          setPendingAction(null);
          return;
        }
        delete nextDecisions[slot.id];
        message = `'${slot.title}' 대기 신청을 취소했습니다.`;
      }
    }

    const nextPendingReserved = Object.values(nextDecisions).filter(
      (item) => item?.state === 'BOOKED',
    ).length;

    const next: PersistedMemberBookingState = {
      pass: {
        ...currentPortal.pass,
        remainingCount: nextRemaining,
        pendingReservedCount: nextPendingReserved,
      },
      slotDecisions: nextDecisions,
      lastMutationKey: mutationKey,
    };
    if (!writePersistedMemberBookingState(next)) {
      setErrorAlert('예약 변경을 이 기기에 저장하지 못했습니다. 브라우저 저장 공간과 권한을 확인한 뒤 다시 시도해 주세요.');
      return;
    }
    consumedDialogSeqRef.current = dialogSeq;
    livePortalRef.current = next;
    setPortalState(next);
    setPendingAction(null);
    setLateCancelAgreed(false);
    setErrorAlert(null);
    setFeedbackBanner(message);
    if (intent === 'BOOK' || intent === 'CHANGE_SPOT' || intent === 'WAITLIST') {
      const nextOfflineBookmarks = { ...(companionState.offlineBookmarkedSlots ?? {}) };
      if (intent === 'BOOK' || intent === 'WAITLIST') {
        delete nextOfflineBookmarks[slot.id];
      }
      updateCompanionState({
        ...companionState,
        ...(intent === 'BOOK' || intent === 'CHANGE_SPOT'
          ? {
              preferredSpotByApparatus: {
                ...companionState.preferredSpotByApparatus,
                [slot.apparatus]: activeSpotId,
              },
            }
          : {}),
        offlineBookmarkedSlots: nextOfflineBookmarks,
      });
    }
    if (intent === 'BOOK') {
      burstFrom(document.getElementById('member-wallet-section'));
    }
  };

  const confirmPendingAction = async () => {
    if (
      !pendingAction ||
      confirmLockRef.current ||
      consumedDialogSeqRef.current === pendingAction.dialogSeq ||
      isOfflineReadOnly
    ) return;

    const expectedPortal = livePortalRef.current;
    confirmLockRef.current = true;
    setErrorAlert(null);
    try {
      if (navigator.locks) {
        await navigator.locks.request(MEMBER_BOOKING_STORAGE_KEY, { ifAvailable: true }, (lock) => {
          if (lock) commitPendingAction(pendingAction, expectedPortal);
          else setErrorAlert('다른 탭에서 예약을 처리하고 있습니다. 잠시 후 다시 시도해 주세요.');
        });
      } else {
        commitPendingAction(pendingAction, expectedPortal);
      }
    } catch {
      setErrorAlert('이 기기의 예약 저장소를 열지 못했습니다. 브라우저 저장 권한을 확인하고 다시 시도해 주세요.');
    } finally {
      confirmLockRef.current = false;
    }
  };

  const handleWeekKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIdx = -1;
    if (event.key === 'ArrowRight') nextIdx = Math.min(weekDates.length - 1, index + 1);
    else if (event.key === 'ArrowLeft') nextIdx = Math.max(0, index - 1);
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = weekDates.length - 1;

    if (nextIdx >= 0 && nextIdx !== index) {
      event.preventDefault();
      setHasInteractedSchedule(true);
      setSelectedDate(weekDates[nextIdx]);
      dayButtonRefs.current[nextIdx]?.focus();
    }
  };

  const pendingSpotStates = useMemo(
    () =>
      pendingAction?.intent === 'BOOK' || pendingAction?.intent === 'CHANGE_SPOT'
        ? computeStudioSpotStates(pendingAction.slot)
        : [],
    [pendingAction],
  );

  useEffect(() => {
    spotButtonRefs.current.length = pendingSpotStates.length;
  }, [pendingSpotStates.length]);

  const isNavigableSpotIndex = (idx: number): boolean => {
    const spot = pendingSpotStates[idx];
    if (!spot || spot.occupiedByOther) return false;
    if (pendingAction?.intent === 'CHANGE_SPOT' && pendingAction.slot.mySpotId === spot.spotId) {
      return false;
    }
    return true;
  };

  const handleSpotKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (pendingSpotStates.length === 0) return;
    const openIndices = pendingSpotStates
      .map((_, idx) => (isNavigableSpotIndex(idx) ? idx : -1))
      .filter((idx) => idx >= 0);
    if (openIndices.length === 0) return;

    const activeSelectedIdx = pendingSpotStates.findIndex(
      (spot) => spot.spotId === selectedSpotIdRef.current,
    );
    const originIdx = openIndices.includes(index)
      ? index
      : activeSelectedIdx >= 0 && openIndices.includes(activeSelectedIdx)
        ? activeSelectedIdx
        : openIndices[0]!;
    const currentOpenPos = openIndices.indexOf(originIdx);
    const cols = typeof window !== 'undefined' && window.innerWidth <= 639 ? 2 : 3;
    let targetSpotIdx: number;

    if (event.key === 'Home') {
      targetSpotIdx = openIndices[0] ?? -1;
    } else if (event.key === 'End') {
      targetSpotIdx = openIndices[openIndices.length - 1] ?? -1;
    } else if (event.key === 'ArrowRight') {
      const nextPos = currentOpenPos >= 0 ? (currentOpenPos + 1) % openIndices.length : 0;
      targetSpotIdx = openIndices[nextPos] ?? -1;
    } else if (event.key === 'ArrowLeft') {
      const prevPos =
        currentOpenPos >= 0 ? (currentOpenPos - 1 + openIndices.length) % openIndices.length : 0;
      targetSpotIdx = openIndices[prevPos] ?? -1;
    } else if (event.key === 'ArrowDown') {
      const directBelow = originIdx + cols;
      if (directBelow < pendingSpotStates.length && isNavigableSpotIndex(directBelow)) {
        targetSpotIdx = directBelow;
      } else {
        targetSpotIdx = openIndices.find((idx) => idx > originIdx) ?? openIndices[0] ?? -1;
      }
    } else if (event.key === 'ArrowUp') {
      const directAbove = originIdx - cols;
      if (directAbove >= 0 && isNavigableSpotIndex(directAbove)) {
        targetSpotIdx = directAbove;
      } else {
        const rev = [...openIndices].reverse();
        targetSpotIdx = rev.find((idx) => idx < originIdx) ?? rev[0] ?? -1;
      }
    } else {
      return;
    }

    if (targetSpotIdx >= 0 && targetSpotIdx !== originIdx) {
      event.preventDefault();
      const targetSpot = pendingSpotStates[targetSpotIdx];
      if (targetSpot) {
        selectSpot(targetSpot.spotId);
        spotButtonRefs.current[targetSpotIdx]?.focus();
      }
    } else if (targetSpotIdx >= 0) {
      event.preventDefault();
      spotButtonRefs.current[targetSpotIdx]?.focus();
    }
  };

  const pendingApparatusLabelKo = pendingAction
    ? getApparatusSpotLabelKo(pendingAction.slot.apparatus)
    : '기구';

  const selectedSpotMeta = useMemo(
    () =>
      pendingAction ? findSpotMetaById(pendingAction.slot.apparatus, selectedSpotId) : undefined,
    [pendingAction, selectedSpotId],
  );

  const pendingFreeCancelDeadlineKo = useMemo(
    () => (pendingAction ? formatFreeCancelDeadlineKo(pendingAction.slot) : null),
    [pendingAction],
  );

  const pendingRepresentativeExercise = useMemo(() => {
    if (!pendingAction) return null;
    const targetApparatus =
      pendingAction.slot.apparatus === 'mixed' ? 'reformer' : pendingAction.slot.apparatus;
    return exercises.find((ex) => ex.apparatus === targetApparatus) ?? exercises[0] ?? null;
  }, [pendingAction, exercises]);

  const resetScheduleFilters = () => {
    setHasInteractedSchedule(true);
    setApparatusFilter('all');
    setFocusFilter('all');
    setAvailableOnly(false);
  };

  return (
    <section
      className="pf-member-view"
      aria-labelledby="workspace-main-heading"
      data-testid="member-booking-view"
    >
      <MovementWorkspaceCover
        apparatus={apparatusFilter === 'all' ? 'reformer' : apparatusFilter}
        title={page === 'bookings' ? '내 예약' : page === 'wallet' ? '내 수강권' : '회원 수업 시간표'}
        description={page === 'bookings'
          ? '예약한 수업과 대기 순서를 확인하고, 필요하면 자리를 바꿔 보세요.'
          : page === 'wallet'
            ? '몇 번 더 들을 수 있는지, 언제까지 쓸 수 있는지 확인하세요.'
            : '원하는 날을 고르고, 수업에서 사용할 자리를 선택하세요.'}
      >
        <button
          type="button"
          className="pf-member-chip"
          data-testid="member-open-ai-coach-btn"
          onClick={() => {
            setMemberAiCoachCoreBalancePoint(null);
            setMemberAiCoachExercise(exercises[0] ?? null);
            setMemberAiCoachOpen(true);
          }}
        >
          <Activity size={14} strokeWidth={1.6} aria-hidden="true" />
          <span>AI 홈케어 코치</span>
        </button>
        <button
          type="button"
          className="pf-member-chip"
          data-testid="member-open-tele-room-btn"
          onClick={() => setMemberTeleRoomOpen(true)}
        >
          <Video size={14} strokeWidth={1.6} aria-hidden="true" />
          <span>원격 라이브 수업</span>
        </button>
        {onSwitchToInstructor && (
          <button type="button" className="pf-member-chip" onClick={onSwitchToInstructor}>
            강사 작업실로 돌아가기
          </button>
        )}
      </MovementWorkspaceCover>
      <p className="pf-member-demo-notice" data-testid="member-booking-storage-notice">
        <strong>예약 체험</strong>{' '}
        수강권과 잔여 좌석은 예시이며, 예약·취소는 이 기기에만 기록됩니다.
      </p>

      {page !== 'wallet' && <div
        className="pf-member-quick-status-strip"
        data-testid="member-quick-status-strip"
        role="region"
        aria-label="회원 예약 빠른 현황"
      >
        <strong>남은 수강권 {portalState.pass.remainingCount}회</strong>
        <span>예약 확정 {portalState.pass.pendingReservedCount}건</span>
        <span>선택 날짜 {selectedDate}</span>
      </div>}

      {!page && <ol
        className="pf-member-steps"
        aria-label="회원 예약 3단계 안내"
        data-testid="member-step-guide"
      >
        <li
          className={activeStepIndex === 1 ? 'is-active' : activeStepIndex > 1 ? 'is-done' : ''}
          aria-current={activeStepIndex === 1 ? 'step' : undefined}
        >
          1. 수강권 확인
        </li>
        <li
          className={activeStepIndex === 2 ? 'is-active' : activeStepIndex > 2 ? 'is-done' : ''}
          aria-current={activeStepIndex === 2 ? 'step' : undefined}
        >
          2. 날짜·수업 선택
        </li>
        <li
          className={activeStepIndex === 3 ? 'is-active' : ''}
          aria-current={activeStepIndex === 3 ? 'step' : undefined}
        >
          3. 자리·예약 확정
        </li>
      </ol>}

      {isOfflineReadOnly && (
        <div
          className="status error"
          role="alert"
          data-testid="member-offline-banner"
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <WifiOff size={16} strokeWidth={1.5} aria-hidden="true" />
          <span>
            지금은 인터넷 연결이 끊겨 있어요. 시간표와 남은 수강권은 볼 수 있어요. 원하는 수업을 ‘오프라인 관심 수업’으로 저장해 두면 연결 복구 즉시 바로 예약할 수 있어요.
          </span>
        </div>
      )}

      {!isOfflineReadOnly &&
        Object.keys(companionState.offlineBookmarkedSlots ?? {}).length > 0 && (
          <section
            className="pf-member-pass-card"
            role="status"
            data-testid="member-offline-bookmark-recovery"
            style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
          >
            <strong style={{ color: '#355441', fontSize: '0.9rem', wordBreak: 'keep-all' }}>
              연결 복구됨 · 오프라인 중 찜한 수업 ({Object.keys(companionState.offlineBookmarkedSlots ?? {}).length}건)
            </strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {Object.entries(companionState.offlineBookmarkedSlots ?? {}).map(
                ([savedSlotId, savedMeta]) => (
                  <div
                    key={savedSlotId}
                    style={{
                      display: 'inline-flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '6px 10px',
                      borderRadius: '10px',
                      background: '#F3F5EE',
                      wordBreak: 'keep-all',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    <span style={{ fontSize: '0.84rem', fontWeight: 500 }}>
                      {savedMeta.slotDate} {formatScheduleTime(savedMeta.startTime)} ·{' '}
                      {savedMeta.slotTitle}
                    </span>
                    <button
                      type="button"
                      className="pf-member-chip"
                      data-testid={`recover-offline-bookmark-${savedSlotId}`}
                      onClick={() => {
                        setHasInteractedSchedule(true);
                        setSelectedDate(savedMeta.slotDate);
                        const targetSlots = buildMemberSlotsForDate({
                          selectedDate: savedMeta.slotDate,
                          schedule,
                          savedSequences,
                          decisions: livePortalRef.current.slotDecisions,
                          exercises,
                          datedAssignments: datedSequencePlanning?.assignments ?? [],
                        }).slots;
                        const found = targetSlots.find((item) => item.id === savedSlotId);
                        if (found) {
                          handleSlotActionClick(found, savedMeta.preferredSpotId);
                        }
                      }}
                    >
                      바로 자리 확인
                    </button>
                    <button
                      type="button"
                      className="pf-member-chip"
                      data-testid={`dismiss-offline-bookmark-${savedSlotId}`}
                      aria-label={`${savedMeta.slotTitle} 관심 수업 지우기`}
                      onClick={() => {
                        const nextBookmarks = { ...(companionState.offlineBookmarkedSlots ?? {}) };
                        delete nextBookmarks[savedSlotId];
                        updateCompanionState({
                          ...companionState,
                          offlineBookmarkedSlots: nextBookmarks,
                        });
                      }}
                    >
                      지우기
                    </button>
                  </div>
                ),
              )}
            </div>
          </section>
        )}

      {isPassExpired && (
        <p className="pf-member-wallet-hero__expired">
          선택한 날짜({selectedDate})는 수강권 만료일 이후입니다. 만료일 이전 날짜를 선택해 주세요.
        </p>
      )}

      {(!page || page === 'wallet') && <section
        id="member-wallet-section"
        className={`pf-member-wallet-hero ${activeSection !== 'wallet' ? 'is-compact-schedule-mode' : ''}`.trim()}
        aria-label="내 수강권 현황"
      >
        <div className="pf-member-wallet-hero__main">
          <span className="eyebrow pf-member-wallet-hero__eyebrow">
            <Ticket size={14} strokeWidth={1.5} aria-hidden="true" /> 내 수강권 현황
          </span>
          <h2>{portalState.pass.passTitle}</h2>
          <div className="pf-member-wallet-metrics" data-testid="member-pass-metrics">
            <span>
              <strong>잔여/총 횟수:</strong> {portalState.pass.remainingCount} /{' '}
              {portalState.pass.totalCount}회
            </span>
            <span>
              <strong>예약 확정:</strong> {portalState.pass.pendingReservedCount}건
            </span>
            <span>
              <strong>유효기간:</strong> {portalState.pass.expiresAtIso}까지
            </span>
            <span>
              <strong>예약 닉네임:</strong> {portalState.pass.participantAlias}
            </span>
          </div>
          <p
            data-testid="member-pass-dday-summary"
            style={{
              margin: '6px 0 0',
              fontSize: '0.8rem',
              opacity: 0.92,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <strong>{passDdaySummary.ddayLabelKo}</strong> ·{' '}
            {passDdaySummary.creditSimulationNoteKo}
          </p>

        </div>

        <div className="pf-member-wallet-ring" aria-hidden="true">
          <svg width="76" height="76" viewBox="0 0 88 88">
            <circle
              cx="44"
              cy="44"
              r="36"
              fill="none"
              className="pf-member-wallet-ring__track"
              strokeWidth="7"
            />
            <circle
              cx="44"
              cy="44"
              r="36"
              fill="none"
              className="pf-member-wallet-ring__progress"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              transform="rotate(-90 44 44)"
            />
          </svg>
          <div className="pf-member-wallet-ring__label">
            <strong>{portalState.pass.remainingCount}회</strong>
            <small>남음</small>
          </div>
        </div>
      </section>}

      {(!page || page === 'wallet') && (
        <section
          className="pf-member-pass-card"
          aria-label="주간 5분 매트 홈케어 복습 달성률 및 앞·뒤 코어 밸런스 누적 요약"
          data-testid="member-wallet-weekly-homecare-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            fontVariantNumeric: 'tabular-nums',
            wordBreak: 'keep-all',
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
            <strong style={{ fontSize: '0.92rem', color: '#1E4636', fontWeight: 600 }}>
              주간 5분 매트 홈케어 달성률 &amp; 앞·뒤 코어 누적 밸런스
            </strong>
            <span
              data-testid="member-wallet-weekly-completion-rate"
              data-rate-pct={String(walletWeeklyCoreSummary.weeklyCompletionRatePct)}
              data-weekly-completed={String(walletWeeklyCoreSummary.weeklyCompletedCount)}
              data-weekly-booked={String(walletWeeklyCoreSummary.weeklyBookedCount)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '3px 9px',
                borderRadius: '6px',
                fontSize: '0.75rem',
                fontWeight: 600,
                background:
                  walletWeeklyCoreSummary.weeklyBookedCount > 0 &&
                  walletWeeklyCoreSummary.weeklyPendingCount === 0
                    ? '#EEF3ED'
                    : '#FAF4EF',
                color:
                  walletWeeklyCoreSummary.weeklyBookedCount > 0 &&
                  walletWeeklyCoreSummary.weeklyPendingCount === 0
                    ? '#1E4636'
                    : '#9C4A32',
                border:
                  walletWeeklyCoreSummary.weeklyBookedCount > 0 &&
                  walletWeeklyCoreSummary.weeklyPendingCount === 0
                    ? '1px solid rgba(30, 70, 54, 0.22)'
                    : '1px solid rgba(156, 74, 50, 0.24)',
              }}
            >
              {walletWeeklyCoreSummary.weeklyRateBadgeKo}
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: '6px',
                fontSize: '0.76rem',
                color: '#4F4940',
              }}
            >
              <span>
                집계 주간: {walletWeeklyCoreSummary.weekStartIso} ~{' '}
                {walletWeeklyCoreSummary.weekEndIso}
              </span>
              <span>
                전체 예약 누적 복습 {walletWeeklyCoreSummary.cumulativeCompletedCount}/{' '}
                {walletWeeklyCoreSummary.cumulativeBookedCount}건 ({' '}
                {walletWeeklyCoreSummary.cumulativeCompletionRatePct}%)
              </span>
            </div>
            <div
              aria-hidden="true"
              style={{
                width: '100%',
                height: '7px',
                borderRadius: '4px',
                overflow: 'hidden',
                background: '#E8E3D9',
              }}
            >
              <div
                style={{
                  width: `${walletWeeklyCoreSummary.weeklyCompletionRatePct}%`,
                  height: '100%',
                  background: '#1E4636',
                }}
              />
            </div>
          </div>

          <div
            data-testid="member-wallet-cumulative-core-balance"
            data-chain-focus={walletWeeklyCoreSummary.cumulativeFocusKind}
            data-anterior-pct={String(walletWeeklyCoreSummary.cumulativeAnteriorPct)}
            data-posterior-pct={String(walletWeeklyCoreSummary.cumulativePosteriorPct)}
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              background:
                walletWeeklyCoreSummary.cumulativeFocusKind === 'balanced'
                  ? '#EEF3ED'
                  : '#FAF4EF',
              border:
                walletWeeklyCoreSummary.cumulativeFocusKind === 'balanced'
                  ? '1px solid rgba(30, 70, 54, 0.2)'
                  : '1px solid rgba(156, 74, 50, 0.24)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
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
              <strong
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color:
                    walletWeeklyCoreSummary.cumulativeFocusKind === 'balanced'
                      ? '#1E4636'
                      : '#9C4A32',
                }}
              >
                {walletWeeklyCoreSummary.cumulativeBalanceHeadlineKo}
              </strong>
              <span style={{ fontSize: '0.75rem', color: '#4F4940', fontWeight: 500 }}>
                {walletWeeklyCoreSummary.cumulativeSourceLabelKo}
              </span>
            </div>

            <div
              aria-hidden="true"
              style={{
                display: 'flex',
                width: '100%',
                height: '6px',
                borderRadius: '4px',
                overflow: 'hidden',
                background: '#E8E3D9',
              }}
            >
              <span
                style={{
                  width: `${walletWeeklyCoreSummary.cumulativeAnteriorPct}%`,
                  background: '#9C4A32',
                }}
              />
              <span
                style={{
                  width: `${walletWeeklyCoreSummary.cumulativePosteriorPct}%`,
                  background: '#1E4636',
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: '6px',
                fontSize: '0.75rem',
                color: '#3F3A32',
              }}
            >
              <span>
                앞쪽 속코어 {walletWeeklyCoreSummary.cumulativeAnteriorPct}% · 뒤쪽 등·엉덩이{' '}
                {walletWeeklyCoreSummary.cumulativePosteriorPct}%
              </span>
              <span style={{ fontWeight: 600, color: '#1E4636' }}>
                {walletWeeklyCoreSummary.recommended5MinPoint.complementaryFocusKo}
              </span>
            </div>

            <small style={{ fontSize: '0.75rem', color: '#4F4940', lineHeight: 1.45 }}>
              이번 주 보완 5분 매트 루틴:{' '}
              <strong>{walletWeeklyCoreSummary.recommended5MinPoint.routineTitleKo}</strong> · 자동
              연결 동작:{' '}
              <strong>
                {walletWeeklyCoreSummary.recommended5MinPoint.matchedMatExerciseNameKo}
              </strong>{' '}
              ({walletWeeklyCoreSummary.recommended5MinPoint.matchedMatBreathCueKo})
            </small>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {walletWeeklyCoreSummary.firstPendingWeeklySlot && (
              <button
                type="button"
                className="pf-member-chip"
                data-testid="member-wallet-complete-next-btn"
                onClick={() => {
                  const pending = walletWeeklyCoreSummary.firstPendingWeeklySlot;
                  if (!pending) return;
                  handleToggleHomeCareCompleted(pending.slotId, pending.slotTitleKo);
                }}
              >
                <Check size={14} strokeWidth={1.6} aria-hidden="true" /> ‘
                {walletWeeklyCoreSummary.firstPendingWeeklySlot.slotTitleKo}’ 5분 복습 바로 완료
              </button>
            )}

            <button
              type="button"
              className="pf-member-chip"
              data-testid="member-wallet-ai-coach-btn"
              onClick={() =>
                handleOpenHomeCareAiCoach(walletWeeklyCoreSummary.recommended5MinPoint)
              }
            >
              <Activity size={14} strokeWidth={1.6} aria-hidden="true" /> 실시간 AI 코치로 보완 매트
              복습
            </button>

            <button
              type="button"
              className="pf-member-chip"
              data-testid="member-wallet-open-complement-schedule-btn"
              onClick={handleOpenComplementRecommendedSchedule}
            >
              <CalendarDays size={14} strokeWidth={1.6} aria-hidden="true" /> 보완 추천 수업 시간표
              보기
            </button>

            <button
              type="button"
              className="pf-member-chip"
              data-testid="member-wallet-copy-summary-btn"
              onClick={() => {
                void handleCopyWalletWeeklySummary();
              }}
            >
              <Copy size={14} strokeWidth={1.6} aria-hidden="true" />{' '}
              {walletSummaryCopied ? '✓ 주간 복습 요약 복사됨' : '주간 복습·밸런스 요약 복사'}
            </button>
          </div>

          {walletSummaryFallbackText && (
            <textarea
              readOnly
              rows={5}
              data-testid="member-wallet-copy-summary-preview"
              aria-label="주간 5분 매트 복습 및 코어 밸런스 요약 미리보기"
              value={walletSummaryFallbackText}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(30, 70, 54, 0.22)',
                background: '#FAF8F3',
                color: '#1C1B18',
                fontSize: '0.75rem',
                lineHeight: 1.45,
                resize: 'vertical',
              }}
            />
          )}
        </section>
      )}

      {(!page || page === 'bookings') && (myActiveBookingEntries.length > 0 ? (
        <section
          id="member-bookings-section"
          className="pf-member-my-bookings"
          aria-label="내 예약 및 대기 현황"
          data-testid="member-my-bookings-strip"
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
            <strong className="pf-member-my-bookings__heading">
              <CheckCircle2 size={16} strokeWidth={1.5} aria-hidden="true" />
              내가 신청한 수업 ({myActiveBookingEntries.length}건)
            </strong>
            {bookedSlotIds.length > 0 && (
              <span
                data-testid="member-homecare-completion-progress"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '3px 9px',
                  borderRadius: '6px',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                  wordBreak: 'keep-all',
                  background: homeCareCompletionSummary.allCompleted ? '#EEF3ED' : '#FAF8F3',
                  color: '#1E4636',
                  border: '1px solid rgba(30, 70, 54, 0.22)',
                }}
              >
                {homeCareCompletionSummary.badgeTextKo}
              </span>
            )}
          </div>
          {myActiveBookingEntries.map(([slotId, info]) => {
            const resolvedSlot = resolveSlotFromDecision(slotId, info, portalState.slotDecisions);
            const titleText = info.slotTitle ?? resolvedSlot.title;
            const spotMeta =
              info.state === 'BOOKED' && info.spotId
                ? findSpotMetaById(resolvedSlot.apparatus, info.spotId)
                : undefined;
            const canCancel = resolveMemberActionIntent(resolvedSlot, now) !== null;
            const scheduleChanged = resolvedSlot.occurrenceStatus !== 'scheduled';
            const canChangeBookedSpot =
              !memberSlotHasStarted(resolvedSlot, now) &&
              info.state === 'BOOKED' &&
              resolvedSlot.occurrenceStatus === 'scheduled' &&
              computeStudioSpotStates(resolvedSlot).some(
                (item) => !item.occupiedByOther && item.spotId !== info.spotId,
              );

            const bookedThumb =
              resolvedSlot.studio3dThumbUrl ?? getApparatusStudio3dImage(resolvedSlot.apparatus);
            const bookedLevelBadge =
              resolvedSlot.levelBadgeKo ?? formatDifficultyBadgeKo(resolvedSlot.level ?? null);

            return (
              <div key={slotId} className="pf-member-my-bookings__item">
                <div className="pf-member-my-booking-lead">
                  <ClassMotionArtwork
                    deferUntilVisible
                    firstExerciseId={resolvedSlot.firstExerciseId}
                    exercises={exercises}
                    fallbackSrc={bookedThumb}
                    className="pf-member-my-booking-thumb"
                  />
                  <div>
                    <strong>{titleText}</strong>
                    <span className="pf-member-my-booking-submeta">
                      {info.slotDate ? `${info.slotDate} ` : ''}
                      {info.slotTime ? formatScheduleTime(info.slotTime) : ''}
                      {info.state === 'BOOKED' && info.spotId
                        ? ` · ${info.spotId}번 자리${spotMeta ? `(${spotMeta.zoneKo})` : ''}`
                        : ''}
                      {info.state === 'WAITLISTED' ? ` · 대기 ${info.waitlistOrder ?? 1}번` : ''}
                    </span>
                    {scheduleChanged && (
                      <span className="pf-member-my-booking-submeta">
                        {statusPillMeta(resolvedSlot, deriveMemberSlotStatus(resolvedSlot), now).label}
                      </span>
                    )}
                    <div className="pf-member-primary-meta">
                      <span>{getApparatusSpotLabelKo(resolvedSlot.apparatus)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{bookedLevelBadge}</span>
                      {resolvedSlot.focusTagsKo?.[0] && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{resolvedSlot.focusTagsKo[0]}</span>
                        </>
                      )}
                      {resolvedSlot.propBadgesKo?.[0] &&
                        !resolvedSlot.propBadgesKo[0].includes('소도구 없음') && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>소도구 {resolvedSlot.propBadgesKo[0]}</span>
                          </>
                        )}
                    </div>
                  </div>
                </div>
                <div className="pf-member-my-bookings__actions">
                  {info.slotDate && info.slotDate !== selectedDate && (
                    <button
                      type="button"
                      className="pf-member-chip"
                      onClick={() => {
                        setHasInteractedSchedule(true);
                        setSelectedDate(info.slotDate!);
                        onOpenSchedule?.();
                      }}
                    >
                      해당 날짜 보기
                    </button>
                  )}
                  {canChangeBookedSpot && (
                    <button
                      type="button"
                      className="pf-member-chip"
                      data-testid={`my-booking-change-spot-${slotId}`}
                      disabled={isOfflineReadOnly}
                      aria-label={`${titleText} 내 예약 자리 변경`}
                      onClick={() => handleOpenChangeSpot(resolvedSlot)}
                    >
                      <ArrowLeftRight size={16} strokeWidth={1.5} aria-hidden="true" /> 자리 변경
                    </button>
                  )}
                  {info.state === 'BOOKED' && !scheduleChanged && info.slotDate === todayIso && (
                    <button
                      type="button"
                      className="pf-member-chip"
                      data-testid={`member-self-checkin-${slotId}`}
                      aria-pressed={Boolean(companionState.checkedInSlotIds[slotId])}
                      disabled={isOfflineReadOnly}
                      onClick={() => {
                        const already = Boolean(companionState.checkedInSlotIds[slotId]);
                        const nextChecked = { ...companionState.checkedInSlotIds };
                        if (already) {
                          delete nextChecked[slotId];
                        } else {
                          nextChecked[slotId] = new Date().toISOString();
                        }
                        updateCompanionState({
                          ...companionState,
                          checkedInSlotIds: nextChecked,
                        });
                        setFeedbackBanner(
                          already
                            ? `'${titleText}' 도착 체크인 표시를 취소했습니다.`
                            : `'${titleText}' 스튜디오 도착 셀프 체크인이 완료되었습니다.`,
                        );
                      }}
                    >
                      {companionState.checkedInSlotIds[slotId]
                        ? '✓ 도착 체크인 완료'
                        : '스튜디오 셀프 체크인'}
                    </button>
                  )}
                  {canCancel && (
                    <button
                      type="button"
                      className="pf-member-chip"
                      data-testid={`my-booking-cancel-${slotId}`}
                      disabled={isOfflineReadOnly}
                      aria-label={scheduleChanged && info.state === 'BOOKED'
                        ? `${titleText} 예약 취소 · 1회 복원`
                        : `${titleText} 내 예약에서 바로 취소`}
                      onClick={() => handleSlotActionClick(resolvedSlot)}
                    >
                      {info.state === 'WAITLISTED' ? '대기 취소' : scheduleChanged ? '예약 취소 · 1회 복원' : '바로 취소'}
                    </button>
                  )}
                </div>
                {info.state === 'BOOKED' && (
                  <MemberConfirmedHomeCareCard
                    slotId={slotId}
                    slot={resolvedSlot}
                    slotTitleOverrideKo={titleText}
                    slotDateOverrideKo={info.slotDate}
                    exercises={exercises}
                    isCompleted={Boolean(companionState.completedHomeCareSlotIds?.[slotId])}
                    testIdPrefix="member-homecare"
                    onToggleComplete={handleToggleHomeCareCompleted}
                    onOpenAiCoach={handleOpenHomeCareAiCoach}
                    onNotify={(msg) => setFeedbackBanner(msg)}
                  />
                )}
              </div>
            );
          })}
        </section>
      ) : activeSection === 'bookings' ? (
        <section
          id="member-bookings-section"
          className="pf-member-pass-card pf-member-empty-card"
          aria-label="내 예약 및 대기 현황"
          data-testid="member-my-bookings-empty"
        >
          <div>
            <strong className="pf-member-empty-title">
              예정된 내 예약이 아직 없어요
            </strong>
            <p className="pf-member-empty-desc">
              시간표에서 수업을 고른 뒤 빈 자리를 선택하세요.
            </p>
          </div>
          <button
            type="button"
            className="pf-member-chip"
            onClick={() => {
              if (onOpenSchedule) return onOpenSchedule();
              document
                .getElementById('member-schedule-section')
                ?.scrollIntoView?.({ behavior: getAccessibleScrollBehavior(), block: 'start' });
            }}
          >
            시간표에서 수업 고르기
          </button>
        </section>
      ) : null)}

      {errorAlert && !pendingAction && (
        <p className="status error" role="alert" data-testid="member-booking-error">
          {errorAlert}
        </p>
      )}
      {feedbackBanner && (
        <p className="status" role="status" data-testid="member-booking-feedback">
          {feedbackBanner}
        </p>
      )}

      {(!page || page === 'schedule') && <>
      <section id="member-schedule-section" aria-label="주간 수업 날짜 선택">
        <div className="pf-member-filter-row pf-member-week-toolbar">
          <div className="pf-member-week-range">
            <CalendarDays size={16} strokeWidth={1.5} aria-hidden="true" />
            <strong>
              {weekDates[0]} ~ {weekDates[weekDates.length - 1]}
            </strong>
          </div>
          <div className="pf-member-week-nav">
            <button
              type="button"
              className="pf-member-chip"
              aria-label="이전 주 보기"
              disabled={weekDates[0] === FIRST_SCHEDULE_DATE}
              onClick={() => {
                setHasInteractedSchedule(true);
                setSelectedDate(clampScheduleDate(addScheduleDays(selectedDate, -7)));
              }}
            >
              <ChevronLeft size={16} strokeWidth={1.5} aria-hidden="true" /> 이전 주
            </button>
            <button
              type="button"
              className="pf-member-chip"
              onClick={() => {
                setHasInteractedSchedule(true);
                setSelectedDate(todayIso);
              }}
            >
              오늘
            </button>
            <button
              type="button"
              className="pf-member-chip"
              aria-label="다음 주 보기"
              disabled={weekDates[weekDates.length - 1] === LAST_SCHEDULE_DATE}
              onClick={() => {
                setHasInteractedSchedule(true);
                setSelectedDate(clampScheduleDate(addScheduleDays(selectedDate, 7)));
              }}
            >
              다음 주 <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="pf-member-week-grid" role="group" aria-label="요일별 날짜 선택">
          {weekDates.map((dateIso, idx) => {
            const { weekday, monthDay } = formatDateBadge(dateIso);
            const isSelected = dateIso === selectedDate;
            const count = weekCounts[dateIso] ?? 0;
            return (
              <button
                key={dateIso}
                ref={(el) => {
                  dayButtonRefs.current[idx] = el;
                }}
                type="button"
                className="pf-member-chip pf-member-day-btn"
                aria-pressed={isSelected}
                aria-current={dateIso === todayIso ? 'date' : undefined}
                onClick={() => {
                  setHasInteractedSchedule(true);
                  setSelectedDate(dateIso);
                }}
                onKeyDown={(e) => handleWeekKeyDown(e, idx)}
              >
                <span className="pf-member-day-btn__weekday">{weekday}</span>
                <strong className="pf-member-day-btn__date">{monthDay}</strong>
                <small className="pf-member-day-btn__count">수업 {count}개</small>
              </button>
            );
          })}
        </div>
      </section>

      <details className="pf-member-filters-disclosure" open={!page || undefined}>
        <summary>
          수업 필터
          <span>{[
            apparatusFilter !== 'all' && APPARATUS_FILTER_LABEL_BY_VALUE.get(apparatusFilter),
            focusFilter !== 'all' && FOCUS_FILTER_LABEL_BY_VALUE.get(focusFilter),
            availableOnly && '예약 가능',
          ].filter(Boolean).join(' · ') || '전체 수업'}</span>
        </summary>
      <div className="pf-member-filter-row">
        <div className="pf-member-apparatus-chips" role="group" aria-label="기구별 수업 필터">
          {APPARATUS_FILTERS.map((filter) => {
            const count = apparatusSlotCounts[filter.value];
            return (
              <button
                key={filter.value}
                type="button"
                className="pf-member-chip"
                aria-pressed={apparatusFilter === filter.value}
                onClick={() => {
                  setHasInteractedSchedule(true);
                  setApparatusFilter(filter.value);
                }}
              >
                <span>{filter.label}</span>
                <span className="pf-member-chip__count" aria-hidden="true">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="pf-member-chip"
          data-testid="filter-available-only-chip"
          aria-pressed={availableOnly}
          onClick={() => {
            setHasInteractedSchedule(true);
            setAvailableOnly((v) => !v);
          }}
        >
          <ListFilter size={16} strokeWidth={1.5} aria-hidden="true" /> 예약 가능만 보기
        </button>
      </div>

      <div
        className="pf-member-focus-filter-row"
        role="group"
        aria-label="운동 목적과 소도구로 수업 찾기"
        data-testid="member-focus-filter-group"
      >
        {FOCUS_PROP_FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            className="pf-member-chip"
            data-testid={`member-focus-chip-${item.value}`}
            aria-pressed={focusFilter === item.value}
            onClick={() => {
              setHasInteractedSchedule(true);
              setFocusFilter(item.value);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      </details>

      <div className="pf-member-slot-list" aria-label="선택한 날짜의 수업 목록">
        {filteredSlots.length === 0 ? (
          <div
            className="pf-member-pass-card pf-member-empty-card"
            role="status"
            data-testid="member-empty-slots-card"
          >
            <div>
              <strong className="pf-member-empty-title">
                {daySlots.length === 0
                  ? '선택한 날짜에는 개설된 수업이 없어요'
                  : '이날은 선택한 조건에 맞는 수업이 없어요'}
              </strong>
              <p className="pf-member-empty-desc">
                {nextMatchingClassDate
                  ? '같은 조건으로 수업이 있는 다음 날짜를 확인해 보세요.'
                  : '다음 4주에 현재 조건에 맞는 수업이 없어요. 다른 주를 살펴보거나 필터를 바꿔 보세요.'}
              </p>
            </div>
            <div className="pf-member-empty-actions">
              {(apparatusFilter !== 'all' || focusFilter !== 'all' || availableOnly) && (
                <button
                  type="button"
                  className="pf-member-chip"
                  data-testid="reset-member-filters-btn"
                  onClick={resetScheduleFilters}
                >
                  <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" /> 필터 초기화
                </button>
              )}
              {nextMatchingClassDate && (
                <button
                  type="button"
                  className="pf-member-chip"
                  data-testid="jump-next-class-day-btn"
                  onClick={() => {
                    setHasInteractedSchedule(true);
                    setSelectedDate(nextMatchingClassDate);
                  }}
                >
                  다음 수업일 보기 ({nextMatchingClassDate.slice(5).replace('-', '/')})
                </button>
              )}
            </div>
          </div>
        ) : (
          filteredSlots.map((slot) => {
            const status = deriveMemberSlotStatus(slot);
            const pill = statusPillMeta(slot, status, now);
            const intent = resolveMemberActionIntent(slot, now);
            const ctaLabel = ctaButtonLabel(slot, intent, now);
            const effectiveEnrolled = slot.baseEnrolled + (slot.myState === 'BOOKED' ? 1 : 0);
            const effectiveWaitlist = slot.baseWaitlist + (slot.myState === 'WAITLISTED' ? 1 : 0);
            const isCancelAction = intent === 'CANCEL_BOOKING' || intent === 'CANCEL_WAITLIST';
            const studioArtSrc = slot.studio3dThumbUrl ?? getApparatusStudio3dImage(slot.apparatus);
            const slotLevelBadge = slot.levelBadgeKo ?? formatDifficultyBadgeKo(slot.level ?? null);
            const slotSprings =
              slot.representativeSprings ?? getDefaultApparatusSpringsHint(slot.apparatus);
            const slotSpringSource = slot.springSourceLabelKo ?? '기구 기본 세팅';
            const freeCancelDeadlineKo = formatFreeCancelDeadlineKo(slot);
            const slotSpotStates =
              intent === 'BOOK' || slot.myState === 'BOOKED' ? computeStudioSpotStates(slot) : [];
            const openSpots = slotSpotStates.filter((s) => !s.occupiedByOther);
            const canChangeThisSlotSpot =
              slot.myState === 'BOOKED' &&
              !memberSlotHasStarted(slot, now) &&
              slot.occurrenceStatus === 'scheduled' &&
              openSpots.some((s) => s.spotId !== slot.mySpotId);
            const slotComplementFit = evaluateSlotComplementFitForMember({
              slot,
              cumulativeFocusKind: walletWeeklyCoreSummary.cumulativeFocusKind,
              cumulativeAnteriorPct: walletWeeklyCoreSummary.cumulativeAnteriorPct,
              cumulativePosteriorPct: walletWeeklyCoreSummary.cumulativePosteriorPct,
              balanceSampleCount: walletWeeklyCoreSummary.balanceSampleCount,
            });
            const showSlotComplementFitBadge =
              slot.myState !== 'BOOKED' &&
              slot.occurrenceStatus === 'scheduled' &&
              slotComplementFit.matches &&
              (walletWeeklyCoreSummary.balanceSampleCount > 0 ||
                focusFilter === 'balance-complement');

            return (
              <article
                key={slot.id}
                className={`pf-member-slot-card ${slot.myState === 'BOOKED' ? 'is-my-booked' : ''}`.trim()}
                data-testid={`member-slot-${slot.id}`}
              >
                <ClassMotionArtwork
                  deferUntilVisible
                  firstExerciseId={slot.firstExerciseId}
                  exercises={exercises}
                  fallbackSrc={studioArtSrc}
                  className="pf-member-slot-art"
                  data-testid={`member-slot-3d-preview-${slot.id}`}
                />
                <div className="pf-member-slot-main">
                  <div className="pf-member-slot-time-row">
                    <strong>
                      {formatScheduleTime(slot.startTime)} – {formatScheduleTime(slot.endTime)}
                    </strong>
                    <span>· {slot.locationAlias}</span>
                    <PfBadge tone={pill.tone} shape="rect">
                      {pill.label}
                    </PfBadge>
                  </div>
                  <h3>{slot.title}</h3>
                  {showSlotComplementFitBadge && (
                    <p
                      data-testid={`member-slot-complement-fit-badge-${slot.id}`}
                      data-target-complement={slotComplementFit.targetComplementFocus}
                      data-projected-anterior-pct={String(slotComplementFit.projectedAnteriorPct)}
                      data-projected-posterior-pct={String(slotComplementFit.projectedPosteriorPct)}
                      style={{
                        margin: '2px 0 4px',
                        padding: '4px 9px',
                        borderRadius: '7px',
                        display: 'inline-flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '6px',
                        background: '#EEF3ED',
                        border: '1px solid rgba(30, 70, 54, 0.22)',
                        color: '#1E4636',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                        wordBreak: 'keep-all',
                      }}
                    >
                      <span>★ {slotComplementFit.badgeKo}</span>
                      <span aria-hidden="true">·</span>
                      <span style={{ fontWeight: 500, color: '#3F3A32' }}>
                        {slotComplementFit.projectedBalanceNoteKo}
                      </span>
                    </p>
                  )}
                  <p
                    className="pf-member-primary-meta"
                    data-testid={`member-slot-badges-${slot.id}`}
                  >
                    <span>
                      {slot.equipmentLabels.join(' · ') || getApparatusSpotLabelKo(slot.apparatus)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span data-testid={`member-slot-level-badge-${slot.id}`}>{slotLevelBadge}</span>
                    <span aria-hidden="true">·</span>
                    <span className="pf-member-seat-count">
                      정원 {effectiveEnrolled}/{slot.maxCapacity}명 (남은 자리{' '}
                      {Math.max(0, slot.maxCapacity - effectiveEnrolled)}석)
                      {effectiveWaitlist > 0 ? ` · 대기 ${effectiveWaitlist}명` : ''}
                    </span>
                  </p>
                  <p className="pf-member-slot-meta">
                    {freeCancelDeadlineKo
                      ? `${freeCancelDeadlineKo}까지 무료 취소 (${slot.freeCancelHoursBefore}시간 전)`
                      : `수업 ${slot.freeCancelHoursBefore}시간 전까지 무료 취소`}
                  </p>
                  <details className="mb-card-details">
                    <summary>운동 부위와 기구 사용법</summary>
                    <div className="mb-card-details__body">
                      <div
                        className="mb-card-details__row"
                        data-testid={`member-slot-spring-pills-${slot.id}`}
                      >
                        <span className="mb-card-details__label">{slotSpringSource}</span>
                        <SpringVisualPills springs={slotSprings} />
                      </div>
                      {slot.memberChainBalance && (
                        <div
                          data-testid={`member-slot-chain-balance-tag-${slot.id}`}
                          data-chain-focus={slot.memberChainBalance.focusKind}
                          data-anterior-pct={String(slot.memberChainBalance.anteriorPct)}
                          data-posterior-pct={String(slot.memberChainBalance.posteriorPct)}
                          style={{
                            margin: '6px 0',
                            padding: '7px 10px',
                            borderRadius: '8px',
                            background:
                              slot.memberChainBalance.focusKind === 'balanced'
                                ? '#EEF3ED'
                                : '#FAF4EF',
                            border:
                              slot.memberChainBalance.focusKind === 'balanced'
                                ? '1px solid rgba(30, 70, 54, 0.2)'
                                : '1px solid rgba(156, 74, 50, 0.24)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '3px',
                            fontVariantNumeric: 'tabular-nums',
                            wordBreak: 'keep-all',
                          }}
                        >
                          <strong
                            style={{
                              fontSize: '0.78rem',
                              color:
                                slot.memberChainBalance.focusKind === 'balanced'
                                  ? '#1E4636'
                                  : '#9C4A32',
                            }}
                          >
                            {slot.memberChainBalance.badgeTagKo}
                          </strong>
                          <small style={{ fontSize: '0.75rem', color: '#4F4940', lineHeight: 1.45 }}>
                            {slot.memberChainBalance.friendlyGuideKo}
                          </small>
                        </div>
                      )}
                      {(slot.focusTagsKo?.length ||
                        slot.propBadgesKo?.length ||
                        slot.flowPhaseSummaryKo) && (
                        <div
                          className="mb-card-details__meta"
                          data-testid={`member-slot-focus-bridge-${slot.id}`}
                        >
                          {slot.focusTagsKo?.slice(0, 3).map((tag) => (
                            <span key={tag} className="mb-card-meta-item">
                              {MEMBER_FOCUS_LABELS[tag] ?? tag}
                            </span>
                          ))}
                          {slot.propBadgesKo?.slice(0, 2).map((propLabel) => (
                            <span key={propLabel} className="mb-card-meta-item">
                              {propLabel.includes('소도구 없음')
                                ? propLabel
                                : `소도구 · ${propLabel}`}
                            </span>
                          ))}
                          {slot.flowPhaseSummaryKo && (
                            <span className="mb-card-meta-item">{slot.flowPhaseSummaryKo}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </details>
                  {intent === 'BOOK' && openSpots.length > 0 && (
                    <div
                      className="pf-member-open-spots"
                      role="group"
                      aria-label={`${slot.title} 바로 선택 가능한 빈 자리`}
                      data-testid={`open-spots-preview-${slot.id}`}
                    >
                      <span className="pf-member-open-spots__label">빈 자리 바로 선택</span>
                      {openSpots.slice(0, 4).map((spot) => (
                        <button
                          key={spot.spotId}
                          type="button"
                          className="pf-member-quick-spot-btn"
                          data-testid={`quick-spot-${slot.id}-${spot.spotId}`}
                          disabled={isOfflineReadOnly}
                          aria-label={`${slot.title} ${spot.spotId} ${spot.zoneKo} 자리로 바로 예약 확인`}
                          onClick={() => handleSlotActionClick(slot, spot.spotId)}
                        >
                          <MapPin size={16} strokeWidth={1.5} aria-hidden="true" />
                          <span>
                            {spot.spotId} {spot.zoneKo}
                          </span>
                        </button>
                      ))}
                      {openSpots.length > 4 && (
                        <span className="pf-member-open-spots__label">
                          외 {openSpots.length - 4}석
                        </span>
                      )}
                    </div>
                  )}
                  {slot.myState === 'BOOKED' && (
                    <MemberConfirmedHomeCareCard
                      slotId={slot.id}
                      slot={slot}
                      exercises={exercises}
                      isCompleted={Boolean(companionState.completedHomeCareSlotIds?.[slot.id])}
                      testIdPrefix="member-slot-homecare"
                      onToggleComplete={handleToggleHomeCareCompleted}
                      onOpenAiCoach={handleOpenHomeCareAiCoach}
                      onNotify={(msg) => setFeedbackBanner(msg)}
                    />
                  )}
                </div>
                <div className="pf-member-slot-actions">
                  <button
                    type="button"
                    className={`pf-member-slot-cta ${isCancelAction ? 'is-secondary' : ''}`.trim()}
                    disabled={!intent || isOfflineReadOnly}
                    aria-label={`${slot.title} ${ctaLabel}`}
                    onClick={() => handleSlotActionClick(slot)}
                  >
                    {ctaLabel}
                  </button>
                  {isOfflineReadOnly && (intent === 'BOOK' || intent === 'WAITLIST') && (
                    <button
                      type="button"
                      className="pf-member-chip"
                      data-testid={`offline-bookmark-slot-${slot.id}`}
                      aria-pressed={Boolean(companionState.offlineBookmarkedSlots?.[slot.id])}
                      onClick={() => {
                        const currentBookmarks = { ...(companionState.offlineBookmarkedSlots ?? {}) };
                        const alreadySaved = Boolean(currentBookmarks[slot.id]);
                        if (alreadySaved) {
                          delete currentBookmarks[slot.id];
                        } else {
                          currentBookmarks[slot.id] = {
                            slotDate: slot.date,
                            slotTitle: slot.title,
                            startTime: slot.startTime,
                            ...(openSpots[0]?.spotId ? { preferredSpotId: openSpots[0].spotId } : {}),
                          };
                        }
                        updateCompanionState({
                          ...companionState,
                          offlineBookmarkedSlots: currentBookmarks,
                        });
                        setFeedbackBanner(
                          alreadySaved
                            ? `'${slot.title}' 오프라인 관심 수업 표시를 해제했습니다.`
                            : `'${slot.title}' 수업을 오프라인 관심 수업으로 저장했습니다. 연결 복구 시 바로 예약할 수 있어요.`,
                        );
                      }}
                    >
                      {companionState.offlineBookmarkedSlots?.[slot.id]
                        ? '✓ 관심 수업 저장됨'
                        : '오프라인 관심 수업 저장'}
                    </button>
                  )}
                  {canChangeThisSlotSpot && (
                    <button
                      type="button"
                      className="pf-member-chip"
                      data-testid={`slot-change-spot-${slot.id}`}
                      disabled={isOfflineReadOnly}
                      aria-label={`${slot.title} 기구 자리 변경`}
                      onClick={() => handleOpenChangeSpot(slot)}
                    >
                      <ArrowLeftRight size={16} strokeWidth={1.5} aria-hidden="true" /> 자리 변경
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      </>}

      <details
        className="pf-member-pass-card"
        data-testid="member-5min-situational-routines"
      >
        <summary
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: '44px',
            cursor: 'pointer',
            fontWeight: 500,
          }}
        >
          기구 없이 5분 · 라운딩·러닝·저녁 이완 홈 루틴 카드 4종 &amp; 4주 소도구 테마
        </summary>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '10px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
            {SITUATIONAL_5MIN_CARE_CARDS.map((card) => {
              const msgText = card.buildMessageKo(portalState.pass.participantAlias);
              return (
                <div
                  key={card.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '12px',
                    background: '#f7f5f0',
                    border: '1px solid rgba(31, 27, 22, 0.09)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.84rem', color: '#1e4636', fontWeight: 600 }}>
                      {card.badgeKo}
                    </span>
                    <div style={{ fontSize: '0.92rem', fontWeight: 600, marginTop: '4px' }}>
                      {card.titleKo}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="pf-member-chip"
                    data-testid={`member-copy-5min-${card.id}`}
                    onClick={async () => {
                      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                        await navigator.clipboard.writeText(msgText).catch(() => undefined);
                      }
                      setFeedbackBanner(`'${card.titleKo}' 5분 루틴 안내문을 복사했습니다.`);
                    }}
                  >
                    5분 루틴 복사
                  </button>
                </div>
              );
            })}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '8px',
            }}
          >
            {FOUR_WEEK_PROP_CURRICULUM.map((wk) => (
              <div
                key={wk.weekKo}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  background: '#f3f5ee',
                  fontSize: '0.84rem',
                }}
              >
                <div style={{ fontWeight: 600, color: '#1e4636' }}>
                  {wk.weekKo} · {wk.propKo}
                </div>
                <div style={{ fontWeight: 500, marginTop: '2px' }}>{wk.themeKo}</div>
              </div>
            ))}
          </div>
        </div>
      </details>

      <details
        className="pf-member-pass-card"
        data-testid="member-startup-wellness-drawer"
        open={memberWellnessHubOpen || undefined}
        onToggle={(event) => setMemberWellnessHubOpen(event.currentTarget.open)}
      >
        <summary
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: '44px',
            cursor: 'pointer',
            fontWeight: 500,
          }}
        >
          오늘 컨디션 체크인 · 흉곽 호흡 페이서 · 주간 루틴 스탬프 &amp; 14일 챌린지
        </summary>
        {memberWellnessHubOpen && (
          <div style={{ marginTop: '10px' }}>
            <Suspense fallback={<p role="status">컨디션 · 루틴 도구를 불러오는 중…</p>}>
              <LazyStartupEcosystemMegaHub
                compactInline
                initialTab="readiness"
                exercises={exercises}
              />
            </Suspense>
          </div>
        )}
      </details>

      <details className="pf-member-pass-card">
        <summary
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: '44px',
            cursor: 'pointer',
            fontWeight: 500,
          }}
        >
          개인정보 보호 및 수업 전 안전 안내
        </summary>
        <p style={{ marginTop: '8px', fontSize: '0.88rem', lineHeight: 1.55 }}>
          <ShieldCheck
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
            style={{ verticalAlign: 'middle', marginRight: '8px' }}
          />
          실명·연락처·민감 건강정보 대신 예약 닉네임({portalState.pass.participantAlias})으로만 이
          기기에 예약 상태를 기록합니다. 임신·수술 이력·급성 통증이 있는 경우 수업 시작 전 담당
          강사에게 직접 알려 주세요.
        </p>
        <details style={{ marginTop: '8px' }}>
          <summary
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              minHeight: '44px',
              cursor: 'pointer',
              fontSize: '0.8rem',
              color: '#5c6b62',
            }}
          >
            연결 끊김 화면 미리보기 (점검용)
          </summary>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
            <button
              type="button"
              className="pf-member-chip"
              aria-pressed={simulateOffline}
              onClick={() => setSimulateOffline((prev) => !prev)}
            >
              {simulateOffline ? '오프라인 미리보기 해제' : '오프라인 읽기 전용 미리보기'}
            </button>
          </div>
        </details>
      </details>

      {pendingAction && (
        <LightDismissDialog
          open={Boolean(pendingAction)}
          onClose={closePendingDialog}
          onBeforeClose={() => !confirmLockRef.current}
          variant="sheet"
          title={
            pendingAction.intent === 'BOOK'
              ? `${pendingApparatusLabelKo} 자리 선택 및 예약 확인`
              : pendingAction.intent === 'CHANGE_SPOT'
                ? `${pendingApparatusLabelKo} 자리 변경 (추가 차감 없음)`
                : pendingAction.intent === 'WAITLIST'
                  ? '대기 신청 확인'
                  : pendingAction.intent === 'CANCEL_BOOKING'
                    ? isPendingLateCancel
                      ? '무료 취소 기한 경과 · 위약 차감 확인'
                      : '예약 취소 및 횟수 복원 확인'
                    : '대기 신청 취소 확인'
          }
          subtitle={`${pendingAction.slot.date} ${formatScheduleTime(
            pendingAction.slot.startTime,
          )} · ${pendingAction.slot.title}`}
          maxWidth="520px"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {(pendingAction.intent === 'BOOK' || pendingAction.intent === 'CHANGE_SPOT') && (
              <>
                <div
                  className="pf-spot-dialog-3d-banner"
                  data-testid="member-spot-dialog-3d-banner"
                >
                  <ClassMotionArtwork
                    firstExerciseId={pendingAction.slot.firstExerciseId}
                    exercises={exercises}
                    fallbackSrc={
                      pendingAction.slot.studio3dThumbUrl ??
                      getApparatusStudio3dImage(pendingAction.slot.apparatus)
                    }
                    className="pf-spot-dialog-3d-banner__img"
                  />
                  <div className="pf-spot-dialog-3d-banner__info">
                    <strong>{pendingApparatusLabelKo} 기구·스프링 안내</strong>
                    <div className="pf-class-badges-strip" style={{ gap: '4px' }}>
                      <PfBadge
                        tone={pendingAction.slot.level === '2.0' ? 'warning' : 'neutral'}
                        shape="rect"
                      >
                        {pendingAction.slot.levelBadgeKo ??
                          formatDifficultyBadgeKo(pendingAction.slot.level ?? null)}
                      </PfBadge>
                      <SpringVisualPills
                        springs={
                          pendingAction.slot.representativeSprings ??
                          getDefaultApparatusSpringsHint(pendingAction.slot.apparatus)
                        }
                      />
                    </div>
                    {(pendingAction.slot.focusTagsKo?.length ||
                      pendingAction.slot.propBadgesKo?.length ||
                      pendingAction.slot.memberPrepTipKo ||
                      pendingAction.slot.memberChainBalance) && (
                      <div
                        className="pf-member-dialog-bridge"
                        data-testid="member-dialog-focus-props-bridge"
                      >
                        <div className="mb-card-details__meta">
                          {pendingAction.slot.memberChainBalance && (
                            <span
                              className="mb-card-meta-item"
                              data-testid="member-dialog-chain-balance-tag"
                              data-chain-focus={pendingAction.slot.memberChainBalance.focusKind}
                              style={{
                                background:
                                  pendingAction.slot.memberChainBalance.focusKind === 'balanced'
                                    ? '#EEF3ED'
                                    : '#F6EAE4',
                                color:
                                  pendingAction.slot.memberChainBalance.focusKind === 'balanced'
                                    ? '#1E4636'
                                    : '#9C4A32',
                                fontWeight: 600,
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              {pendingAction.slot.memberChainBalance.badgeTagKo}
                            </span>
                          )}
                          {pendingAction.slot.focusTagsKo?.slice(0, 3).map((tag) => (
                            <span key={tag} className="mb-card-meta-item">
                              {MEMBER_FOCUS_LABELS[tag] ?? tag}
                            </span>
                          ))}
                          {pendingAction.slot.propBadgesKo?.slice(0, 2).map((propLabel) => (
                            <span key={propLabel} className="mb-card-meta-item">
                              {propLabel.includes('소도구 없음')
                                ? propLabel
                                : `소도구 · ${propLabel}`}
                            </span>
                          ))}
                        </div>
                        {pendingAction.slot.flowPhaseSummaryKo && (
                          <small className="pf-member-dialog-bridge__flow">
                            수업 흐름: {pendingAction.slot.flowPhaseSummaryKo}
                          </small>
                        )}
                        {pendingAction.slot.memberPrepTipKo && (
                          <small className="pf-member-dialog-bridge__tip">
                            수업 준비 안내: {pendingAction.slot.memberPrepTipKo}
                          </small>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                {pendingRepresentativeExercise && (
                  <details
                    className="pf-member-360-drawer"
                    data-testid="member-spot-360-preview-drawer"
                  >
                    <summary
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <Rotate3d size={16} strokeWidth={1.5} aria-hidden="true" /> 수업 대표 기구
                      동작 3D 미리보기 · 드래그 회전
                    </summary>
                    <div className="pf-member-360-drawer__body">
                      {pendingAction.slot.memberChainBalance && (
                        <div
                          data-testid="member-360-drawer-chain-balance-guide"
                          data-chain-focus={pendingAction.slot.memberChainBalance.focusKind}
                          data-anterior-pct={String(
                            pendingAction.slot.memberChainBalance.anteriorPct,
                          )}
                          data-posterior-pct={String(
                            pendingAction.slot.memberChainBalance.posteriorPct,
                          )}
                          style={{
                            marginBottom: '10px',
                            padding: '9px 12px',
                            borderRadius: '10px',
                            background: '#FAF8F3',
                            border: '1px solid rgba(30, 70, 54, 0.18)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '5px',
                            fontVariantNumeric: 'tabular-nums',
                            wordBreak: 'keep-all',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '6px',
                              fontSize: '0.79rem',
                            }}
                          >
                            <strong
                              style={{
                                color:
                                  pendingAction.slot.memberChainBalance.focusKind === 'balanced'
                                    ? '#1E4636'
                                    : '#9C4A32',
                              }}
                            >
                              {pendingAction.slot.memberChainBalance.badgeTagKo}
                            </strong>
                            <span style={{ fontSize: '0.75rem', color: '#585248', fontWeight: 500 }}>
                              앞쪽 속코어 {pendingAction.slot.memberChainBalance.anteriorPct}% · 뒤쪽
                              등·엉덩이 {pendingAction.slot.memberChainBalance.posteriorPct}%
                            </span>
                          </div>
                          <div
                            aria-hidden="true"
                            style={{
                              display: 'flex',
                              width: '100%',
                              height: '6px',
                              borderRadius: '4px',
                              overflow: 'hidden',
                              background: '#E8E3D9',
                            }}
                          >
                            <span
                              style={{
                                width: `${pendingAction.slot.memberChainBalance.anteriorPct}%`,
                                background: '#9C4A32',
                              }}
                            />
                            <span
                              style={{
                                width: `${pendingAction.slot.memberChainBalance.posteriorPct}%`,
                                background: '#1E4636',
                              }}
                            />
                          </div>
                          <small style={{ fontSize: '0.77rem', color: '#3F3A32', lineHeight: 1.48 }}>
                            {pendingAction.slot.memberChainBalance.friendlyGuideKo}
                          </small>
                        </div>
                      )}
                      <React.Suspense
                        fallback={
                          <p className="pf-member-360-drawer__note" role="status">
                            3D 기구 미리보기를 불러오는 중입니다…
                          </p>
                        }
                      >
                        <LazyMember3DViewport
                          exercise={pendingRepresentativeExercise}
                          compact
                        />
                      </React.Suspense>
                      <small className="pf-member-360-drawer__note">
                        기구 움직임 방향 이해를 돕는 참고용 3D 시뮬레이션이며 실제 수업 동작·스프링
                        강도는 현장 강사가 회원 컨디션에 맞춰 안내합니다.
                      </small>
                    </div>
                  </details>
                )}
                <div className="pf-studio-spot-map" data-testid="member-spot-map">
                  <div
                    className="pf-studio-room-architecture"
                    data-testid="member-studio-architecture-bar"
                  >
                    <div className="pf-studio-room-mirror-bar">
                      <span>← 채광창 라인 (1·4번)</span>
                      <strong>전면 거울 · 강사 티칭 단상</strong>
                      <span>거울 측면·정면 (3·6번) →</span>
                    </div>
                  </div>
                  <div className="pf-studio-spot-map__zone">
                    <MapPin
                      size={16}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      style={{ verticalAlign: 'middle', marginRight: '4px' }}
                    />{' '}
                    스튜디오 창가 &amp; 전면 거울 방향 · 원하는 {pendingApparatusLabelKo} 자리를
                    선택하세요
                    {companionState.preferredSpotByApparatus[pendingAction.slot.apparatus] && (
                      <small style={{ marginLeft: '6px', color: '#1f4435', fontWeight: 600 }}>
                        (★ 내 최근 선호:{' '}
                        {companionState.preferredSpotByApparatus[pendingAction.slot.apparatus]}번)
                      </small>
                    )}
                  </div>
                  <div
                    className="pf-studio-spot-grid"
                    role="group"
                    aria-label={`${pendingApparatusLabelKo} 자리 선택`}
                  >
                    {pendingSpotStates.map((spot, spotIdx) => {
                      const isCurrentMySpot =
                        pendingAction.intent === 'CHANGE_SPOT' &&
                        pendingAction.slot.mySpotId === spot.spotId;
                      const isSpotDisabled = spot.occupiedByOther || isCurrentMySpot;
                      const isPicked = selectedSpotId === spot.spotId && !isSpotDisabled;
                      return (
                        <button
                          key={spot.spotId}
                          ref={(el) => {
                            spotButtonRefs.current[spotIdx] = el;
                          }}
                          type="button"
                          className={`pf-studio-spot-btn ${isCurrentMySpot ? 'is-current-my-spot' : ''}`.trim()}
                          data-testid={`spot-btn-${spot.spotId}`}
                          disabled={isSpotDisabled}
                          tabIndex={isSpotDisabled ? -1 : isPicked ? 0 : -1}
                          aria-pressed={isPicked}
                          aria-label={`${spot.spotId} ${spot.zoneKo} ${
                            spot.occupiedByOther
                              ? '마감'
                              : isCurrentMySpot
                                ? '현재 내 자리'
                                : isPicked
                                  ? '선택됨'
                                  : '선택 가능'
                          }`}
                          onClick={() => selectSpot(spot.spotId)}
                          onKeyDown={(e) => handleSpotKeyDown(e, spotIdx)}
                        >
                          <VisualApparatusSpotGlyph
                            apparatus={
                              pendingAction.slot.apparatus === 'mixed'
                                ? 'reformer'
                                : pendingAction.slot.apparatus
                            }
                            selected={isPicked}
                            occupied={spot.occupiedByOther}
                          />
                          <strong>{spot.spotId}</strong>
                          <small>{spot.zoneKo}</small>
                          <small className="pf-studio-spot-btn__state">
                            {spot.occupiedByOther
                              ? '예약 마감'
                              : isPicked
                                ? '✓ 선택됨'
                                : isCurrentMySpot
                                  ? '현재 내 자리'
                                  : '선택 가능'}
                          </small>
                        </button>
                      );
                    })}
                  </div>
                  <p className="pf-studio-spot-hint">
                    키보드 방향키(←·→·↑·↓)로도 빈 자리만 빠르게 이동할 수 있어요.
                  </p>
                </div>

                {pendingAction.intent === 'BOOK' ? (
                  <>
                    <div className="pf-member-dialog-summary" data-testid="member-booking-summary">
                      선택 자리:{' '}
                      <strong>
                        {pendingApparatusLabelKo} {selectedSpotId}번
                        {selectedSpotMeta ? ` (${selectedSpotMeta.zoneKo})` : ''}
                      </strong>{' '}
                      · 예약 확정 시 수강권 <strong>1회</strong>가 차감됩니다 (예약 전{' '}
                      <strong>{portalState.pass.remainingCount}회</strong> → 확정 후{' '}
                      <strong>{portalState.pass.remainingCount - 1}회</strong>).
                      <br />
                      무료 취소 마감:{' '}
                      <strong>
                        {pendingFreeCancelDeadlineKo
                          ? `${pendingFreeCancelDeadlineKo} (수업 ${pendingAction.slot.freeCancelHoursBefore}시간 전)`
                          : `수업 시작 ${pendingAction.slot.freeCancelHoursBefore}시간 전`}
                      </strong>
                      까지 취소하면 차감된 횟수가 그대로 복원됩니다.
                    </div>
                    {(() => {
                      const previewRecap = buildMemberPostClassRecap(pendingAction.slot, {
                        exercises,
                      });
                      const previewPt = previewRecap.coreBalance5MinPoint;
                      const isPreviewBalanced = previewPt.focusKind === 'balanced';
                      return (
                        <div
                          data-testid="member-dialog-homecare-5min-preview"
                          data-chain-focus={previewPt.focusKind}
                          style={{
                            padding: '9px 12px',
                            borderRadius: '10px',
                            background: isPreviewBalanced ? '#EEF3ED' : '#FAF4EF',
                            border: isPreviewBalanced
                              ? '1px solid rgba(30, 70, 54, 0.2)'
                              : '1px solid rgba(156, 74, 50, 0.24)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '3px',
                            fontVariantNumeric: 'tabular-nums',
                            wordBreak: 'keep-all',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              color: isPreviewBalanced ? '#1E4636' : '#9C4A32',
                            }}
                          >
                            예약 확정 시 자동 연결 · {previewPt.shortSummaryPillKo}
                          </span>
                          <small style={{ fontSize: '0.76rem', color: '#3F3A32', lineHeight: 1.45 }}>
                            {previewPt.routineTitleKo} (연결 매트 동작: {previewPt.matchedMatExerciseNameKo})
                          </small>
                        </div>
                      );
                    })()}
                  </>
                ) : (
                  <div
                    className="pf-member-dialog-summary"
                    data-testid="member-change-spot-summary"
                  >
                    현재 내 자리(<strong>{pendingAction.slot.mySpotId ?? '-'}번</strong>)에서{' '}
                    <strong>
                      {pendingApparatusLabelKo} {selectedSpotId}번
                      {selectedSpotMeta ? ` (${selectedSpotMeta.zoneKo})` : ''}
                    </strong>
                    으로 변경합니다. 수강권 횟수는 추가 차감되지 않습니다 (남은 횟수{' '}
                    <strong>{portalState.pass.remainingCount}회</strong> 유지).
                  </div>
                )}
              </>
            )}
            {pendingAction.intent === 'WAITLIST' && (
              <div className="pf-member-dialog-summary">
                정원이 모두 차 대기 순번(<strong>{pendingAction.slot.baseWaitlist + 1}번</strong>
                )을 이 기기에 기록합니다. 수강권 횟수는 그대로 유지됩니다.
              </div>
            )}
            {pendingAction.intent === 'CANCEL_BOOKING' && !isPendingLateCancel && (
              <div className="pf-member-dialog-summary">
                지금 취소하면 예약에 사용한 수강권 <strong>1회</strong>를 복원합니다 (현재{' '}
                <strong>{portalState.pass.remainingCount}회</strong> → 취소 후{' '}
                <strong>{Math.min(portalState.pass.totalCount, portalState.pass.remainingCount + 1)}회</strong>).
              </div>
            )}
            {pendingAction.intent === 'CANCEL_BOOKING' && isPendingLateCancel && (
              <>
                <p
                  className="status error"
                  role="alert"
                  data-testid="late-cancel-warning"
                  style={{ margin: 0, lineHeight: 1.55 }}
                >
                  무료 취소 마감(
                  {pendingFreeCancelDeadlineKo
                    ? `${pendingFreeCancelDeadlineKo} · 수업 ${pendingAction.slot.freeCancelHoursBefore}시간 전`
                    : `수업 ${pendingAction.slot.freeCancelHoursBefore}시간 전`}
                  )이 지나 지금 취소하시면 수강권{' '}
                  <strong>
                    1회가 복원되지 않고 차감 상태(잔여 {portalState.pass.remainingCount}회)
                  </strong>
                  로 유지됩니다.
                </p>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    minHeight: '44px',
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    data-testid="late-cancel-agree-checkbox"
                    checked={lateCancelAgreed}
                    onChange={(e) => setLateCancelAgreed(e.target.checked)}
                    style={{ width: '18px', height: '18px' }}
                  />
                  <span>
                    무료 취소 기한 경과에 따른 횟수 미복원(위약 차감) 규정을 확인했습니다.
                  </span>
                </label>
              </>
            )}
            {pendingAction.intent === 'CANCEL_WAITLIST' && (
              <div className="pf-member-dialog-summary">
                현재 접수된 대기 순번을 취소합니다. 수강권 횟수 변동은 없습니다.
              </div>
            )}

            {isOfflineReadOnly && (
              <p className="status" role="status">연결이 끊겼습니다. 다시 연결되면 선택한 내용으로 확정할 수 있어요.</p>
            )}
            {errorAlert && <p className="status error" role="alert">{errorAlert}</p>}
            <div className="pf-member-dialog-actions">
              <button type="button" className="pf-member-chip" onClick={closePendingDialog}>
                닫기
              </button>
              <button
                type="button"
                className="pf-member-slot-cta"
                data-testid="confirm-member-booking-btn"
                disabled={
                  isOfflineReadOnly || (isPendingLateCancel && !lateCancelAgreed) ||
                  (pendingAction.intent === 'CHANGE_SPOT' &&
                    selectedSpotId === pendingAction.slot.mySpotId)
                }
                onClick={confirmPendingAction}
              >
                {pendingAction.intent === 'BOOK'
                  ? '차감 동의 후 예약 확정'
                  : pendingAction.intent === 'CHANGE_SPOT'
                    ? '선택한 자리로 변경 확정'
                    : pendingAction.intent === 'WAITLIST'
                      ? '대기 신청 확정'
                      : pendingAction.intent === 'CANCEL_BOOKING'
                        ? isPendingLateCancel
                          ? '위약 차감 동의 후 취소 확정'
                          : '예약 취소 확정'
                        : '대기 취소 확정'}
              </button>
            </div>
          </div>
        </LightDismissDialog>
      )}
      {memberAiCoachOpen && (
        <Suspense fallback={null}>
          <LazyRealTimeAiCoachDialog
            open={memberAiCoachOpen}
            onClose={() => {
              setMemberAiCoachOpen(false);
              setMemberAiCoachCoreBalancePoint(null);
            }}
            initialExercise={memberAiCoachExercise ?? exercises[0] ?? null}
            homeCareCoreBalancePoint={memberAiCoachCoreBalancePoint}
            audienceMode="member"
          />
        </Suspense>
      )}
      {memberTeleRoomOpen && (
        <LightDismissDialog
          open={memberTeleRoomOpen}
          onClose={() => setMemberTeleRoomOpen(false)}
          title="원격 라이브 필라테스 참여 & 프라이버시 실루엣 카메라"
          maxWidth="1100px"
        >
          <Suspense fallback={null}>
            <LazyTeleCoPilotHub initialSubTab="tele-room" initialRole="member" />
          </Suspense>
        </LightDismissDialog>
      )}
    </section>
  );
};
