import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import type { PilatesExercise } from '../types/pilates';
import {
  buildMemberFriendlyChainBalanceGuide,
  type MemberBookableSlot,
  type MemberChainBalanceGuide,
} from './memberBookingBridge';

export const MEMBER_COMPANION_STORAGE_KEY = 'pf_member_companion_v1';

export interface OfflineBookmarkedSlotMeta {
  readonly slotDate: string;
  readonly slotTitle: string;
  readonly startTime: string;
  readonly preferredSpotId?: string;
}

export interface MemberCompanionState {
  readonly preferredSpotByApparatus: Readonly<Record<string, string>>;
  readonly checkedInSlotIds: Readonly<Record<string, string>>;
  readonly completedHomeCareSlotIds?: Readonly<Record<string, string>>;
  readonly offlineBookmarkedSlots?: Readonly<Record<string, OfflineBookmarkedSlotMeta>>;
}

const INITIAL_COMPANION_STATE: MemberCompanionState = {
  preferredSpotByApparatus: {},
  checkedInSlotIds: {},
  completedHomeCareSlotIds: {},
  offlineBookmarkedSlots: {},
};

const ISO_DAY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function readMemberCompanionState(): MemberCompanionState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return INITIAL_COMPANION_STATE;
  }
  try {
    const raw = window.localStorage.getItem(MEMBER_COMPANION_STORAGE_KEY);
    if (!raw) return INITIAL_COMPANION_STATE;
    const parsed = JSON.parse(raw) as Partial<MemberCompanionState> | null;
    if (!parsed || typeof parsed !== 'object') return INITIAL_COMPANION_STATE;
    const preferred: Record<string, string> = {};
    if (parsed.preferredSpotByApparatus && typeof parsed.preferredSpotByApparatus === 'object') {
      for (const [k, v] of Object.entries(parsed.preferredSpotByApparatus)) {
        if (typeof v === 'string' && v.length <= 16) preferred[k] = v;
      }
    }
    const checkedIn: Record<string, string> = {};
    if (parsed.checkedInSlotIds && typeof parsed.checkedInSlotIds === 'object') {
      for (const [k, v] of Object.entries(parsed.checkedInSlotIds)) {
        if (typeof v === 'string' && v.length <= 64) checkedIn[k] = v;
      }
    }
    const completedHomeCare: Record<string, string> = {};
    if (parsed.completedHomeCareSlotIds && typeof parsed.completedHomeCareSlotIds === 'object') {
      for (const [k, v] of Object.entries(parsed.completedHomeCareSlotIds)) {
        if (typeof v === 'string' && v.length <= 64) completedHomeCare[k] = v;
      }
    }
    const offlineBookmarked: Record<string, OfflineBookmarkedSlotMeta> = {};
    if (parsed.offlineBookmarkedSlots && typeof parsed.offlineBookmarkedSlots === 'object') {
      for (const [slotId, meta] of Object.entries(parsed.offlineBookmarkedSlots)) {
        if (!slotId || !meta || typeof meta !== 'object') continue;
        const item = meta as Partial<OfflineBookmarkedSlotMeta>;
        if (
          typeof item.slotDate === 'string' &&
          ISO_DAY_REGEX.test(item.slotDate) &&
          typeof item.slotTitle === 'string' &&
          item.slotTitle.length <= 120 &&
          typeof item.startTime === 'string' &&
          item.startTime.length <= 16
        ) {
          offlineBookmarked[slotId] = {
            slotDate: item.slotDate,
            slotTitle: item.slotTitle,
            startTime: item.startTime,
            ...(typeof item.preferredSpotId === 'string' && item.preferredSpotId.length <= 16
              ? { preferredSpotId: item.preferredSpotId }
              : {}),
          };
        }
      }
    }
    return {
      preferredSpotByApparatus: preferred,
      checkedInSlotIds: checkedIn,
      completedHomeCareSlotIds: completedHomeCare,
      offlineBookmarkedSlots: offlineBookmarked,
    };
  } catch {
    return INITIAL_COMPANION_STATE;
  }
}

export function writeMemberCompanionState(next: MemberCompanionState): MemberCompanionState {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(MEMBER_COMPANION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export interface BookedHomeCareCompletionSummary {
  readonly totalBookedCount: number;
  readonly completedBookedCount: number;
  readonly allCompleted: boolean;
  readonly badgeTextKo: string;
}

export function summarizeBookedHomeCareCompletion(params: {
  readonly bookedSlotIds: readonly string[];
  readonly completedHomeCareSlotIds?: Readonly<Record<string, string>>;
}): BookedHomeCareCompletionSummary {
  const { bookedSlotIds, completedHomeCareSlotIds = {} } = params;
  const totalBookedCount = bookedSlotIds.length;
  const completedBookedCount = bookedSlotIds.filter((slotId) =>
    Boolean(completedHomeCareSlotIds[slotId]),
  ).length;
  const allCompleted = totalBookedCount > 0 && completedBookedCount === totalBookedCount;
  const badgeTextKo =
    totalBookedCount === 0
      ? '예약 확정 수업 없음'
      : allCompleted
        ? `5분 매트 복습 ${completedBookedCount}/${totalBookedCount}건 모두 완료`
        : `5분 매트 복습 ${completedBookedCount}/${totalBookedCount}건 완료`;
  return {
    totalBookedCount,
    completedBookedCount,
    allCompleted,
    badgeTextKo,
  };
}

export interface PassDdaySummary {
  readonly daysRemaining: number;
  readonly ddayLabelKo: string;
  readonly urgencyTone: 'calm' | 'soon' | 'expired';
  readonly creditSimulationNoteKo: string;
}

export function computePassDdaySummary(params: {
  readonly expiresAtIso: string;
  readonly todayIso: string;
  readonly remainingCount: number;
  readonly totalCount: number;
}): PassDdaySummary {
  const { expiresAtIso, todayIso, remainingCount, totalCount } = params;
  const parseIsoDay = (iso: string): number => {
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y || 2026, (m || 1) - 1, d || 1);
  };
  const diffDays = Math.round((parseIsoDay(expiresAtIso) - parseIsoDay(todayIso)) / 86_400_000);
  if (diffDays < 0) {
    return {
      daysRemaining: diffDays,
      ddayLabelKo: '만료됨',
      urgencyTone: 'expired',
      creditSimulationNoteKo: '유효기간이 지나 센터 연장이 필요해요.',
    };
  }
  const urgencyTone = diffDays <= 7 || remainingCount <= 2 ? 'soon' : 'calm';
  const ddayLabelKo = diffDays === 0 ? '오늘 만료 (D-Day)' : `만료 D-${diffDays}`;
  const afterNextBooking = Math.max(0, remainingCount - 1);
  const creditSimulationNoteKo =
    remainingCount <= 0
      ? `잔여 0 / ${totalCount}회 · 새 수강권 갱신 후 예약 가능`
      : `1회 차감 기준 · 다음 수업 예약 시 잔여 ${afterNextBooking} / ${totalCount}회`;

  return {
    daysRemaining: diffDays,
    ddayLabelKo,
    urgencyTone,
    creditSimulationNoteKo,
  };
}

export interface MemberCoreBalance5MinMatPoint {
  readonly focusKind: MemberChainBalanceGuide['focusKind'];
  readonly anteriorPct: number;
  readonly posteriorPct: number;
  readonly badgeKo: string;
  readonly shortSummaryPillKo: string;
  readonly complementaryFocusKo: string;
  readonly routineTitleKo: string;
  readonly durationKo: '5분 매트 복습';
  readonly pointSummaryKo: string;
  readonly stepsKo: readonly [string, string];
  readonly matchedMatExerciseId: string;
  readonly matchedMatExerciseNameKo: string;
  readonly matchedMatBreathCueKo: string;
}

export interface MemberHomeCarePrescription {
  readonly hasRecordedBalance?: boolean;
  readonly headlineKo: string;
  readonly workedFocusKo: string;
  readonly hydrationAndRecoveryNoteKo: string;
  readonly coreBalance5MinPoint: MemberCoreBalance5MinMatPoint;
  readonly homeExercises: ReadonlyArray<{
    readonly titleKo: string;
    readonly durationKo: string;
    readonly cueKo: string;
  }>;
}

export interface BuildMemberPostClassRecapOptions {
  readonly exercises?: readonly PilatesExercise[];
}

type RecapSlot = Pick<MemberBookableSlot, 'title' | 'apparatus' | 'focusTagsKo'> &
  Partial<Pick<MemberBookableSlot, 'memberChainBalance' | 'isSequenceLinked' | 'firstExerciseId'>>;

/** Stored ratios from an earlier booking are valid even if the lesson no longer exists. */
export function hasRecordedPlanRatio(
  slot: Pick<RecapSlot, 'memberChainBalance' | 'isSequenceLinked' | 'firstExerciseId'>,
): boolean {
  return (
    !!slot.memberChainBalance &&
    (slot.isSequenceLinked === undefined || (!!slot.isSequenceLinked && !!slot.firstExerciseId))
  );
}

function resolveRecapChainBalance(slot: RecapSlot): MemberChainBalanceGuide {
  return (
    slot.memberChainBalance ??
    buildMemberFriendlyChainBalanceGuide({ anteriorPct: 50, posteriorPct: 50 })
  );
}

const CLINICAL_TERM_GUARD_REGEX =
  /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;
const PRACTICE_NOTE = '배운 동작만 따라 하세요. 아프거나 몸이 불편하면 바로 멈추세요.';
type MatFocus = MemberCoreBalance5MinMatPoint['focusKind'];
type MatReview = { warmup: PilatesExercise; movement: PilatesExercise };
type MatReviews = Record<MatFocus, MatReview | null>;

// Only these introductory, prop-free catalog movements are used for home practice.
// A missing warm-up or exercise never substitutes another apparatus.
const MAT_REVIEW_IDS = {
  warmup: 'original-mat-rib-breath',
  anterior: 'original-mat-bridge',
  posterior: 'original-mat-heel-slide',
  balanced: 'original-mat-pelvic-clock',
} as const;
const MAT_REVIEW_KEYS = new Set<string>(Object.values(MAT_REVIEW_IDS));
const reviewsByPool = new WeakMap<readonly PilatesExercise[], MatReviews>();

function matReview(exercises: readonly PilatesExercise[], focus: MatFocus): MatReview | null {
  const existing = reviewsByPool.get(exercises);
  if (existing) return existing[focus];
  const choices = new Map<string, PilatesExercise>();
  for (const exercise of exercises) {
    if (
      MAT_REVIEW_KEYS.has(exercise.id) &&
      exercise.apparatus === 'mat' &&
      exercise.level === '1.0' &&
      exercise.bodyPosition === 'supine' &&
      exercise.props.every((p) => p === 'none') &&
      exercise.nameKo.trim() &&
      exercise.cues[0]?.trim() &&
      !CLINICAL_TERM_GUARD_REGEX.test(
        [exercise.nameKo, exercise.cues[0], exercise.breathPattern].join(' '),
      )
    )
      choices.set(exercise.id, exercise);
  }
  const warmup = choices.get(MAT_REVIEW_IDS.warmup);
  function pick(kind: MatFocus): MatReview | null {
    const movement = choices.get(MAT_REVIEW_IDS[kind]);
    return warmup && movement ? { warmup, movement } : null;
  }
  const reviews = {
    anterior: pick('anterior'),
    posterior: pick('posterior'),
    balanced: pick('balanced'),
  };
  reviewsByPool.set(exercises, reviews);
  return reviews[focus];
}

export function pickCoreBalanceMatchedMatExercise(
  exercises: readonly PilatesExercise[],
  focusKind: MatFocus,
): PilatesExercise | null {
  return matReview(exercises, focusKind)?.movement ?? null;
}

const REVIEW_TEXT = {
  anterior: { source: '복부 동작이 많아요', practice: '등과 엉덩이 움직이기' },
  posterior: { source: '등·엉덩이 동작이 많아요', practice: '복부로 몸통 지지하기' },
  balanced: { source: '앞뒤 동작이 고르게 들어 있어요', practice: '골반 움직임 살펴보기' },
} as const;

export function buildCoreBalance5MinMatPoint(
  balance: MemberChainBalanceGuide,
  options?: BuildMemberPostClassRecapOptions,
): MemberCoreBalance5MinMatPoint {
  const { focusKind, anteriorPct, posteriorPct } = balance;
  const review = matReview(options?.exercises ?? INITIAL_EXERCISES, focusKind);
  const { source, practice } = REVIEW_TEXT[focusKind];
  const ratio = `${anteriorPct}:${posteriorPct}`;
  return {
    focusKind,
    anteriorPct,
    posteriorPct,
    badgeKo: `앞뒤 동작 비율 ${ratio} · ${source}`,
    shortSummaryPillKo: `5분 매트 · 앞·뒤 ${ratio}`,
    complementaryFocusKo: review ? practice : '',
    routineTitleKo: review ? `5분 매트 복습 · ${practice}` : '복습할 매트 동작을 찾을 수 없어요.',
    durationKo: '5분 매트 복습',
    pointSummaryKo: PRACTICE_NOTE,
    stepsKo: review
      ? [
          `2분 · ${review.warmup.nameKo} — ${review.warmup.cues[0]}`,
          `3분 · ${review.movement.nameKo} — ${review.movement.cues[0]}${review.movement.isUnilateral ? ' 양쪽을 번갈아 해요.' : ''}`,
        ]
      : ['배운 매트 동작을 먼저 확인하세요.', '낯선 동작은 강사와 함께 연습하세요.'],
    matchedMatExerciseId: review?.movement.id ?? '',
    matchedMatExerciseNameKo: review?.movement.nameKo ?? '매트 동작 미지정',
    matchedMatBreathCueKo: review?.movement.breathPattern || PRACTICE_NOTE,
  };
}

export function formatMemberPostClassRecapCopyTextKo(params: {
  readonly slotTitleKo: string;
  readonly slotDateKo?: string;
  readonly recap: MemberHomeCarePrescription;
}): string {
  const { slotTitleKo, slotDateKo, recap } = params;
  const pt = recap.coreBalance5MinPoint;
  return [
    '[5분 매트 복습]',
    [slotTitleKo, slotDateKo, recap.workedFocusKo].filter(Boolean).join(' · '),
    ...(recap.hasRecordedBalance ? [pt.badgeKo] : []),
    ...(pt.matchedMatExerciseId ? [...pt.stepsKo, pt.matchedMatBreathCueKo] : [pt.routineTitleKo]),
    PRACTICE_NOTE,
  ].join('\n');
}

export function buildMemberPostClassRecap(
  slot: RecapSlot,
  options?: BuildMemberPostClassRecapOptions,
): MemberHomeCarePrescription {
  const hasRecordedBalance = hasRecordedPlanRatio(slot);
  const balance = hasRecordedBalance
    ? resolveRecapChainBalance(slot)
    : buildMemberFriendlyChainBalanceGuide({ anteriorPct: 50, posteriorPct: 50 });
  const point = buildCoreBalance5MinMatPoint(balance, options);
  const review = matReview(options?.exercises ?? INITIAL_EXERCISES, balance.focusKind);
  return {
    headlineKo: '3분 정리 운동',
    workedFocusKo: hasRecordedBalance
      ? (slot.focusTagsKo ?? []).filter((tag) => !CLINICAL_TERM_GUARD_REGEX.test(tag)).join(' · ')
      : '',
    hydrationAndRecoveryNoteKo: PRACTICE_NOTE,
    hasRecordedBalance,
    coreBalance5MinPoint: point,
    homeExercises: review
      ? [
          { titleKo: review.warmup.nameKo, durationKo: '1분', cueKo: review.warmup.cues[0]! },
          {
            titleKo: review.movement.nameKo,
            durationKo: review.movement.isUnilateral ? '양쪽 각 1분' : '2분',
            cueKo: review.movement.cues[0]!,
          },
        ]
      : [],
  };
}

export function buildCoreBalance5MinMatPointFromRatios(
  params: {
    readonly anteriorPct: number;
    readonly posteriorPct: number;
  },
  options?: BuildMemberPostClassRecapOptions,
): MemberCoreBalance5MinMatPoint {
  const guide = buildMemberFriendlyChainBalanceGuide({
    anteriorPct: params.anteriorPct,
    posteriorPct: params.posteriorPct,
  });
  return buildCoreBalance5MinMatPoint(guide, options);
}

export interface MemberWeeklyHomeCareBookedInput {
  readonly slotId: string;
  readonly slotDate: string;
  readonly slotTitleKo: string;
  readonly slot: RecapSlot;
}

export interface PendingWeeklyHomeCareSlotSummary {
  readonly slotId: string;
  readonly slotTitleKo: string;
  readonly slotDate: string;
  readonly point: MemberCoreBalance5MinMatPoint;
}

export interface MemberWeeklyHomeCareAndCoreBalanceSummary {
  readonly weekStartIso: string;
  readonly weekEndIso: string;
  readonly weeklyBookedCount: number;
  readonly weeklyCompletedCount: number;
  readonly weeklyPendingCount: number;
  readonly weeklyCompletionRatePct: number;
  readonly weeklyRateBadgeKo: string;
  readonly cumulativeBookedCount: number;
  readonly cumulativeCompletedCount: number;
  readonly cumulativeCompletionRatePct: number;
  readonly balanceSampleCount: number;
  readonly cumulativeSourceLabelKo: '이번 주 예약' | '전체 예약' | '수업 구성 미확인';
  readonly cumulativeAnteriorPct: number;
  readonly cumulativePosteriorPct: number;
  readonly cumulativeFocusKind: MemberChainBalanceGuide['focusKind'];
  readonly cumulativeBalanceHeadlineKo: string;
  readonly cumulativeFriendlyGuideKo: string;
  readonly recommended5MinPoint: MemberCoreBalance5MinMatPoint;
  readonly firstPendingWeeklySlot: PendingWeeklyHomeCareSlotSummary | null;
}

export interface MemberSlotComplementFitEvaluation {
  readonly matches: boolean;
  readonly targetComplementFocus: MemberChainBalanceGuide['focusKind'];
  readonly slotFocusKind: MemberChainBalanceGuide['focusKind'];
  readonly slotAnteriorPct: number;
  readonly slotPosteriorPct: number;
  readonly projectedAnteriorPct: number;
  readonly projectedPosteriorPct: number;
  readonly badgeKo: string;
  readonly projectedBalanceNoteKo: string;
}

export function evaluateSlotComplementFitForMember(params: {
  readonly slot: RecapSlot;
  readonly cumulativeFocusKind: MemberChainBalanceGuide['focusKind'];
  readonly cumulativeAnteriorPct: number;
  readonly cumulativePosteriorPct: number;
  readonly balanceSampleCount: number;
}): MemberSlotComplementFitEvaluation {
  const slotBalance = resolveRecapChainBalance(params.slot);
  const sampleN = Math.max(0, Math.floor(params.balanceSampleCount));
  const projectedAnteriorPct =
    sampleN > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(
              (params.cumulativeAnteriorPct * sampleN + slotBalance.anteriorPct) / (sampleN + 1),
            ),
          ),
        )
      : slotBalance.anteriorPct;
  const projectedPosteriorPct = 100 - projectedAnteriorPct;

  if (params.cumulativeFocusKind === 'anterior') {
    const matches =
      !!params.slot.memberChainBalance &&
      (slotBalance.focusKind === 'posterior' || slotBalance.posteriorPct >= 56);
    return {
      matches,
      targetComplementFocus: 'posterior',
      slotFocusKind: slotBalance.focusKind,
      slotAnteriorPct: slotBalance.anteriorPct,
      slotPosteriorPct: slotBalance.posteriorPct,
      projectedAnteriorPct,
      projectedPosteriorPct,
      badgeKo: '등·엉덩이 위주',
      projectedBalanceNoteKo: `예약 후 예상 비율 · 앞뒤 ${projectedAnteriorPct}:${projectedPosteriorPct}`,
    };
  }

  if (params.cumulativeFocusKind === 'posterior') {
    const matches =
      !!params.slot.memberChainBalance &&
      (slotBalance.focusKind === 'anterior' || slotBalance.anteriorPct >= 56);
    return {
      matches,
      targetComplementFocus: 'anterior',
      slotFocusKind: slotBalance.focusKind,
      slotAnteriorPct: slotBalance.anteriorPct,
      slotPosteriorPct: slotBalance.posteriorPct,
      projectedAnteriorPct,
      projectedPosteriorPct,
      badgeKo: '복부 위주',
      projectedBalanceNoteKo: `예약 후 예상 비율 · 앞뒤 ${projectedAnteriorPct}:${projectedPosteriorPct}`,
    };
  }

  const matches = !!params.slot.memberChainBalance && slotBalance.focusKind === 'balanced';
  return {
    matches,
    targetComplementFocus: 'balanced',
    slotFocusKind: slotBalance.focusKind,
    slotAnteriorPct: slotBalance.anteriorPct,
    slotPosteriorPct: slotBalance.posteriorPct,
    projectedAnteriorPct,
    projectedPosteriorPct,
    badgeKo: '앞뒤를 고르게 쓰는 수업',
    projectedBalanceNoteKo:
      sampleN > 0
        ? `예약 후 예상 비율 · 앞뒤 ${projectedAnteriorPct}:${projectedPosteriorPct}`
        : `앞뒤 동작 비율 ${slotBalance.anteriorPct}:${slotBalance.posteriorPct}`,
  };
}

export function summarizeMemberWeeklyHomeCareAndCoreBalance(params: {
  readonly bookedEntries: readonly MemberWeeklyHomeCareBookedInput[];
  readonly weekStartIso: string;
  readonly weekEndIso: string;
  readonly completedHomeCareSlotIds?: Readonly<Record<string, string>>;
  readonly exercises?: readonly PilatesExercise[];
}): MemberWeeklyHomeCareAndCoreBalanceSummary {
  const {
    bookedEntries,
    weekStartIso,
    weekEndIso,
    completedHomeCareSlotIds = {},
    exercises,
  } = params;

  const weeklyBooked = bookedEntries.filter(
    (entry) => entry.slotDate >= weekStartIso && entry.slotDate <= weekEndIso,
  );
  const weeklyBookedCount = weeklyBooked.length;
  const weeklyCompletedCount = weeklyBooked.filter((entry) =>
    Boolean(completedHomeCareSlotIds[entry.slotId]),
  ).length;
  const weeklyPendingCount = Math.max(0, weeklyBookedCount - weeklyCompletedCount);
  const weeklyCompletionRatePct =
    weeklyBookedCount > 0 ? Math.round((weeklyCompletedCount / weeklyBookedCount) * 100) : 0;

  const weeklyRateBadgeKo =
    weeklyBookedCount === 0
      ? '이번 주 예약 확정 수업 없음'
      : weeklyCompletedCount === weeklyBookedCount
        ? `이번 주 5분 매트 복습 100% (${weeklyCompletedCount}/${weeklyBookedCount}건 모두 완료)`
        : `이번 주 5분 매트 복습 ${weeklyCompletionRatePct}% (${weeklyCompletedCount}/${weeklyBookedCount}건 완료)`;

  const cumulativeBookedCount = bookedEntries.length;
  const cumulativeCompletedCount = bookedEntries.filter((entry) =>
    Boolean(completedHomeCareSlotIds[entry.slotId]),
  ).length;
  const cumulativeCompletionRatePct =
    cumulativeBookedCount > 0
      ? Math.round((cumulativeCompletedCount / cumulativeBookedCount) * 100)
      : 0;

  const candidates = weeklyBooked.length > 0 ? weeklyBooked : bookedEntries;
  const balanceSampleEntries = candidates.filter((item) => hasRecordedPlanRatio(item.slot));
  const cumulativeSourceLabelKo: MemberWeeklyHomeCareAndCoreBalanceSummary['cumulativeSourceLabelKo'] =
    balanceSampleEntries.length === 0
      ? '수업 구성 미확인'
      : weeklyBooked.length > 0
        ? '이번 주 예약'
        : '전체 예약';

  let avgAnt = 50;
  let avgPost = 50;
  if (balanceSampleEntries.length > 0) {
    const sumAnt = balanceSampleEntries.reduce((acc, entry) => {
      const resolved = resolveRecapChainBalance(entry.slot);
      return acc + resolved.anteriorPct;
    }, 0);
    avgAnt = Math.max(0, Math.min(100, Math.round(sumAnt / balanceSampleEntries.length)));
    avgPost = 100 - avgAnt;
  }

  const cumulativeGuide = buildMemberFriendlyChainBalanceGuide({
    anteriorPct: avgAnt,
    posteriorPct: avgPost,
  });
  const recommended5MinPoint = buildCoreBalance5MinMatPoint(cumulativeGuide, { exercises });

  const cumulativeBalanceHeadlineKo =
    balanceSampleEntries.length > 0
      ? `수업 ${balanceSampleEntries.length}건 · 앞뒤 동작 비율 ${avgAnt}:${avgPost}`
      : '동작 구성을 확인할 수 있는 수업이 없어요.';

  const firstPendingEntry =
    weeklyBooked.find((entry) => !completedHomeCareSlotIds[entry.slotId]) ?? null;
  const firstPendingWeeklySlot: PendingWeeklyHomeCareSlotSummary | null = firstPendingEntry
    ? {
        slotId: firstPendingEntry.slotId,
        slotTitleKo: firstPendingEntry.slotTitleKo,
        slotDate: firstPendingEntry.slotDate,
        point: buildCoreBalance5MinMatPoint(resolveRecapChainBalance(firstPendingEntry.slot), {
          exercises,
        }),
      }
    : null;

  return {
    weekStartIso,
    weekEndIso,
    weeklyBookedCount,
    weeklyCompletedCount,
    weeklyPendingCount,
    weeklyCompletionRatePct,
    weeklyRateBadgeKo,
    cumulativeBookedCount,
    cumulativeCompletedCount,
    cumulativeCompletionRatePct,
    balanceSampleCount: balanceSampleEntries.length,
    cumulativeSourceLabelKo,
    cumulativeAnteriorPct: cumulativeGuide.anteriorPct,
    cumulativePosteriorPct: cumulativeGuide.posteriorPct,
    cumulativeFocusKind: cumulativeGuide.focusKind,
    cumulativeBalanceHeadlineKo,
    cumulativeFriendlyGuideKo: balanceSampleEntries.length ? cumulativeGuide.friendlyGuideKo : '',
    recommended5MinPoint,
    firstPendingWeeklySlot,
  };
}

export function formatMemberWeeklyHomeCareSummaryCopyTextKo(
  summary: MemberWeeklyHomeCareAndCoreBalanceSummary,
): string {
  const pt = summary.recommended5MinPoint;
  return [
    `[이번 주 매트 복습 · ${summary.weekStartIso} ~ ${summary.weekEndIso}]`,
    summary.weeklyRateBadgeKo,
    `전체 복습 ${summary.cumulativeCompletedCount}/${summary.cumulativeBookedCount}건 완료`,
    ...(summary.balanceSampleCount > 0
      ? [summary.cumulativeSourceLabelKo + ' · ' + summary.cumulativeBalanceHeadlineKo]
      : []),
    ...(summary.balanceSampleCount > 0 && pt.matchedMatExerciseId
      ? [pt.routineTitleKo, ...pt.stepsKo, PRACTICE_NOTE]
      : []),
  ].join('\n');
}

export function formatInstructor5MinMatClosingBriefKo(params: {
  readonly sequenceTitleKo: string;
  readonly dateLabelKo?: string;
  readonly point: MemberCoreBalance5MinMatPoint;
  readonly showComposition?: boolean;
}): string {
  const { sequenceTitleKo, dateLabelKo, point, showComposition = true } = params;
  return [
    `[수업 후 5분 매트 복습] ${[sequenceTitleKo, dateLabelKo].filter(Boolean).join(' · ')}`,
    ...(showComposition ? [point.badgeKo, point.routineTitleKo] : []),
    ...(point.matchedMatExerciseId
      ? [...point.stepsKo, point.matchedMatBreathCueKo]
      : showComposition
        ? []
        : [point.routineTitleKo]),
    PRACTICE_NOTE,
  ].join('\n');
}
