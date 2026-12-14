import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import type { PilatesExercise } from '../types/pilates';
import {
  buildMemberFriendlyChainBalanceGuide,
  type MemberBookableSlot,
  type MemberChainBalanceGuide,
} from './memberBookingBridge';
import { classifyExerciseMuscleChains } from './sessionChainTransitionAnalytics';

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
    if (
      parsed.completedHomeCareSlotIds &&
      typeof parsed.completedHomeCareSlotIds === 'object'
    ) {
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

function resolveRecapChainBalance(
  slot: Pick<MemberBookableSlot, 'title' | 'apparatus' | 'focusTagsKo'> &
    Partial<Pick<MemberBookableSlot, 'memberChainBalance'>>,
): MemberChainBalanceGuide {
  if (slot.memberChainBalance) {
    return slot.memberChainBalance;
  }
  const hay = `${slot.title} ${(slot.focusTagsKo ?? []).join(' ')}`.toLowerCase();
  if (/스완|신전|둔근|힙|브릿지|브리지|후면|스트레치|하체|런지/.test(hay)) {
    return buildMemberFriendlyChainBalanceGuide({ anteriorPct: 36, posteriorPct: 64 });
  }
  if (/복부|속코어|플랭크|파이크/.test(hay)) {
    return buildMemberFriendlyChainBalanceGuide({ anteriorPct: 64, posteriorPct: 36 });
  }
  return buildMemberFriendlyChainBalanceGuide({ anteriorPct: 50, posteriorPct: 50 });
}

const CLINICAL_TERM_GUARD_REGEX =
  /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/g;

function sanitizeMemberNonMedicalCueKo(rawText: string | undefined, fallbackKo: string): string {
  const cleaned = (rawText ?? '').replace(CLINICAL_TERM_GUARD_REGEX, '정렬').trim();
  return cleaned.length > 0 ? cleaned : fallbackKo;
}

const MATCHED_MAT_BY_POOL_CACHE = new WeakMap<
  readonly PilatesExercise[],
  {
    readonly length: number;
    readonly byFocus: Readonly<
      Record<MemberCoreBalance5MinMatPoint['focusKind'], PilatesExercise | null>
    >;
  }
>();

export function pickCoreBalanceMatchedMatExercise(
  exercises: readonly PilatesExercise[],
  focusKind: MemberCoreBalance5MinMatPoint['focusKind'],
): PilatesExercise | null {
  if (exercises.length === 0) return null;
  const cached = MATCHED_MAT_BY_POOL_CACHE.get(exercises);
  if (cached && cached.length === exercises.length) {
    return cached.byFocus[focusKind];
  }

  const matPool = exercises.filter((ex) => ex.apparatus === 'mat');
  const pool = matPool.length > 0 ? matPool : exercises;
  const fallback = pool[0] ?? null;

  let posteriorOnly: PilatesExercise | null = null;
  let posteriorAny: PilatesExercise | null = null;
  let anteriorOnly: PilatesExercise | null = null;
  let anteriorAny: PilatesExercise | null = null;
  let coActiveOrCore: PilatesExercise | null = null;

  for (let i = 0; i < pool.length; i += 1) {
    const ex = pool[i]!;
    const chains = classifyExerciseMuscleChains(ex);
    if (chains.posterior && !chains.anterior && !posteriorOnly) posteriorOnly = ex;
    if (chains.posterior && !posteriorAny) posteriorAny = ex;
    if (chains.anterior && !chains.posterior && !anteriorOnly) anteriorOnly = ex;
    if (chains.anterior && !anteriorAny) anteriorAny = ex;
    if (((chains.anterior && chains.posterior) || ex.blockCategory === 'core') && !coActiveOrCore) {
      coActiveOrCore = ex;
    }
  }

  const byFocus: Readonly<
    Record<MemberCoreBalance5MinMatPoint['focusKind'], PilatesExercise | null>
  > = {
    anterior: posteriorOnly ?? posteriorAny ?? fallback,
    posterior: anteriorOnly ?? anteriorAny ?? fallback,
    balanced: coActiveOrCore ?? fallback,
  };

  MATCHED_MAT_BY_POOL_CACHE.set(exercises, { length: exercises.length, byFocus });
  return byFocus[focusKind];
}

export function buildCoreBalance5MinMatPoint(
  balance: MemberChainBalanceGuide,
  options?: BuildMemberPostClassRecapOptions,
): MemberCoreBalance5MinMatPoint {
  const { focusKind, anteriorPct, posteriorPct } = balance;
  const exercisePool =
    options?.exercises && options.exercises.length > 0 ? options.exercises : INITIAL_EXERCISES;
  const matchedMat = pickCoreBalanceMatchedMatExercise(exercisePool, focusKind);

  if (focusKind === 'anterior') {
    const matchedMatExerciseNameKo = sanitizeMemberNonMedicalCueKo(
      matchedMat?.nameKo,
      '매트 숄더 브리지 분절',
    );
    const matchedMatBreathCueKo = sanitizeMemberNonMedicalCueKo(
      matchedMat?.breathPattern,
      '내쉬는 숨에 엉덩이와 등 뒤쪽을 길게 연결해 앞·뒤 균형을 맞춰요.',
    );
    return {
      focusKind,
      anteriorPct,
      posteriorPct,
      badgeKo: `앞·뒤 코어 밸런스 (${anteriorPct}:${posteriorPct}) · 앞쪽 속코어 집중 연결`,
      shortSummaryPillKo: `5분 매트 · 앞·뒤 ${anteriorPct}:${posteriorPct} 등·엉덩이 보완`,
      complementaryFocusKo: '앞쪽 속코어 감각 유지 + 뒤쪽 등·엉덩이 펴기 보완',
      routineTitleKo: '앞쪽 속코어 감각 유지 + 등·엉덩이 펴기 5분 매트 복습',
      durationKo: '5분 매트 복습',
      pointSummaryKo:
        '수업에서 깨운 배 앞쪽 속코어 지지를 편안한 호흡으로 잇고, 웅크러들기 쉬운 가슴과 엉덩이 뒤쪽을 가볍게 펴 앞·뒤 균형을 맞춰요.',
      stepsKo: [
        '2분 30초 · 누워서 갈비뼈 모으기 호흡 & 테이블탑 버티기 (날숨마다 아랫배를 부드럽게 감싸기)',
        `2분 30초 · ${matchedMatExerciseNameKo} & 미니 스완 호흡 (엉덩이와 윗등을 길게 깨워 앞·뒤 균형 맞추기)`,
      ],
      matchedMatExerciseId: matchedMat?.id ?? 'mat-shoulder-bridge',
      matchedMatExerciseNameKo,
      matchedMatBreathCueKo,
    };
  }
  if (focusKind === 'posterior') {
    const matchedMatExerciseNameKo = sanitizeMemberNonMedicalCueKo(
      matchedMat?.nameKo,
      '매트 속코어 흉곽 호흡',
    );
    const matchedMatBreathCueKo = sanitizeMemberNonMedicalCueKo(
      matchedMat?.breathPattern,
      '내쉬는 숨마다 갈비뼈와 아랫배 앞쪽을 부드럽게 감싸 허리를 받쳐 줘요.',
    );
    return {
      focusKind,
      anteriorPct,
      posteriorPct,
      badgeKo: `앞·뒤 코어 밸런스 (${anteriorPct}:${posteriorPct}) · 뒤쪽 등·엉덩이 집중 연결`,
      shortSummaryPillKo: `5분 매트 · 앞·뒤 ${anteriorPct}:${posteriorPct} 앞코어 보완`,
      complementaryFocusKo: '뒤쪽 등·엉덩이 지지 이완 + 앞쪽 속코어 감싸기 보완',
      routineTitleKo: '뒤쪽 등·엉덩이 지지 연결 + 앞쪽 속코어 감싸기 5분 매트 복습',
      durationKo: '5분 매트 복습',
      pointSummaryKo:
        '수업에서 단단히 쓴 등·엉덩이 뒤쪽 지지 감각을 길게 이완하고, 배 앞쪽 속코어를 가볍게 감싸 허리가 과하게 젖혀지지 않도록 받쳐 줘요.',
      stepsKo: [
        '2분 30초 · 매트 숄더 브리지 분절 & 무릎 가슴 당기기 호흡 (엉덩이 지지 후 등 뒤쪽 부드럽게 늘이기)',
        `2분 30초 · ${matchedMatExerciseNameKo} & 골반 중립 호흡 (앞쪽 속코어로 몸통 흔들림 잡기)`,
      ],
      matchedMatExerciseId: matchedMat?.id ?? 'mat-hundred',
      matchedMatExerciseNameKo,
      matchedMatBreathCueKo,
    };
  }

  const matchedMatExerciseNameKo = sanitizeMemberNonMedicalCueKo(
    matchedMat?.nameKo,
    '매트 코어 협응 호흡',
  );
  const matchedMatBreathCueKo = sanitizeMemberNonMedicalCueKo(
    matchedMat?.breathPattern,
    '마시며 갈비뼈를 넓히고 내쉬며 앞·뒤 몸통 중심을 고르게 연결해요.',
  );
  return {
    focusKind: 'balanced',
    anteriorPct,
    posteriorPct,
    badgeKo: `앞·뒤 코어 밸런스 (${anteriorPct}:${posteriorPct}) · 앞·뒤 고른 균형 연결`,
    shortSummaryPillKo: `5분 매트 · 앞·뒤 ${anteriorPct}:${posteriorPct} 균형 유지`,
    complementaryFocusKo: '앞쪽 호흡 안정 + 뒤쪽 등·엉덩이 분절 고른 유지',
    routineTitleKo: '앞쪽 속코어 & 뒤쪽 등·엉덩이 고른 협응 5분 매트 복습',
    durationKo: '5분 매트 복습',
    pointSummaryKo:
      '오늘 수업의 고른 앞·뒤 코어 균형을 집에서도 그대로 이어가도록 배 앞쪽 호흡 안정과 등·엉덩이 분절 움직임을 5분 동안 번갈아 연결해요.',
    stepsKo: [
      '2분 30초 · 수파인 3차원 흉곽 호흡 & 아랫배 속코어 감싸기 (앞쪽 몸통 중심 깨우기)',
      `2분 30초 · ${matchedMatExerciseNameKo} & 레스트 포지션 (등·엉덩이 뒤쪽 지지와 앞코어 함께 연결)`,
    ],
    matchedMatExerciseId: matchedMat?.id ?? 'mat-swimming-prep',
    matchedMatExerciseNameKo,
    matchedMatBreathCueKo,
  };
}

export function formatMemberPostClassRecapCopyTextKo(params: {
  readonly slotTitleKo: string;
  readonly slotDateKo?: string;
  readonly recap: MemberHomeCarePrescription;
}): string {
  const { slotTitleKo, slotDateKo, recap } = params;
  const pt = recap.coreBalance5MinPoint;
  const headerDate = slotDateKo ? ` (${slotDateKo})` : '';
  return [
    '[오늘 수업 홈케어 · 5분 매트 복습 노트]',
    `• 수업: ${slotTitleKo}${headerDate} · ${recap.workedFocusKo}`,
    `• ${pt.badgeKo}`,
    `• 복습 초점: ${pt.complementaryFocusKo}`,
    `• 5분 매트 루틴: ${pt.routineTitleKo}`,
    `  1) ${pt.stepsKo[0]}`,
    `  2) ${pt.stepsKo[1]}`,
    `• 연결 매트 동작: ${pt.matchedMatExerciseNameKo} (${pt.matchedMatBreathCueKo})`,
    `• 마무리 회복 팁: ${recap.hydrationAndRecoveryNoteKo}`,
  ].join('\n');
}

/**
 * Generates a calm, privacy-safe post-class home-care recap card with an
 * automatically linked 5-minute mat core-balance review point tailored to
 * the class's anterior/posterior core focus.
 */
export function buildMemberPostClassRecap(
  slot: Pick<MemberBookableSlot, 'title' | 'apparatus' | 'focusTagsKo'> &
    Partial<Pick<MemberBookableSlot, 'memberChainBalance'>>,
  options?: BuildMemberPostClassRecapOptions,
): MemberHomeCarePrescription {
  const hay = `${slot.title} ${(slot.focusTagsKo ?? []).join(' ')}`.toLowerCase();
  const workedFocusKo =
    slot.focusTagsKo && slot.focusTagsKo.length > 0
      ? slot.focusTagsKo.join(' · ')
      : slot.apparatus === 'chair'
        ? '하지 지지력 · 심부 코어'
        : slot.apparatus === 'barrel'
          ? '측면 사슬 · 흉추 가동성'
          : '골반 중립 · 전신 협응';
  const resolvedBalance = resolveRecapChainBalance(slot);
  const coreBalance5MinPoint = buildCoreBalance5MinMatPoint(resolvedBalance, options);

  if (/하체|둔근|런지|풋워크|체어/.test(hay)) {
    return {
      headlineKo: '둔근·하지 정렬 수업 후 3분 매트 홈케어',
      workedFocusKo,
      hydrationAndRecoveryNoteKo:
        '오늘 활성화된 중둔근과 고관절 주변 근막이 부드럽게 회복되도록 따뜻한 수분을 보충해 주세요.',
      coreBalance5MinPoint,
      homeExercises: [
        {
          titleKo: '누워서 숫자 4(Figure-4) 둔근 이완 호흡',
          durationKo: '좌·우 각 45초',
          cueKo: '천골을 바닥에 무겁게 내려두고 날숨마다 고관절 바깥쪽 긴장을 풀어 줍니다.',
        },
        {
          titleKo: '골반 시계(Pelvic Clock) 12시-6시 미세 분절',
          durationKo: '90초 · 8회',
          cueKo: '복부 힘으로 억지로 누르지 말고, 호흡을 따라 허리 아래 작은 공기 공간을 부드럽게 움직입니다.',
        },
      ],
    };
  }

  if (/흉추|어깨|상체|스트레치|바렐|스완/.test(hay)) {
    return {
      headlineKo: '흉추·견갑 오픈 수업 후 3분 매트 홈케어',
      workedFocusKo,
      hydrationAndRecoveryNoteKo:
        '열린 쇄골과 윗등의 정렬이 일상 데스크 자세에서도 유지되도록 틈틈이 흉곽 호흡을 이어가 보세요.',
      coreBalance5MinPoint,
      homeExercises: [
        {
          titleKo: '옆으로 누워 오픈 북(Open Book) 흉추 회전',
          durationKo: '좌·우 각 1분',
          cueKo: '양 무릎이 떨어지지 않게 포갠 뒤, 시선과 가슴을 천장 너머로 부드럽게 열어 줍니다.',
        },
        {
          titleKo: '네발기기 캣-카우 & 레스트 포지션 호흡',
          durationKo: '1분 · 6회',
          cueKo: '손바닥으로 매트를 밀어 날개뼈 사이를 넓히고 등 뒤쪽 갈비뼈로 숨을 채웁니다.',
        },
      ],
    };
  }

  return {
    headlineKo: '코어·척추 분절 수업 후 3분 매트 홈케어',
    workedFocusKo,
    hydrationAndRecoveryNoteKo:
      '수업에서 깨운 심부 복횡근 감각을 자기 전 편안한 3차원 흉곽 호흡으로 연결해 보세요.',
    coreBalance5MinPoint,
    homeExercises: [
      {
        titleKo: '수파인 3D 흉곽 호흡 & 갈비뼈 닫기',
        durationKo: '90초 · 6호흡',
        cueKo: '코로 마실 때 등·옆구리 갈비뼈를 넓히고, 입으로 길게 내쉬며 아랫배를 납작하게 안정화합니다.',
      },
      {
        titleKo: '아티큘레이팅 숄더 브리지(반 브리지 분절)',
        durationKo: '90초 · 5회',
        cueKo: '꼬리뼈부터 등뼈를 하나씩 매트에서 떼고, 윗등부터 부드럽게 내려놓습니다.',
      },
    ],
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
  readonly slot: Pick<MemberBookableSlot, 'title' | 'apparatus' | 'focusTagsKo'> &
    Partial<Pick<MemberBookableSlot, 'memberChainBalance'>>;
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
  readonly cumulativeSourceLabelKo: '이번 주 예약 수업 누적' | '전체 예약 수업 누적' | '기본 균형 가이드';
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
  readonly slot: Pick<MemberBookableSlot, 'title' | 'apparatus' | 'focusTagsKo'> &
    Partial<Pick<MemberBookableSlot, 'memberChainBalance'>>;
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
    const matches = slotBalance.focusKind === 'posterior' || slotBalance.posteriorPct >= 56;
    return {
      matches,
      targetComplementFocus: 'posterior',
      slotFocusKind: slotBalance.focusKind,
      slotAnteriorPct: slotBalance.anteriorPct,
      slotPosteriorPct: slotBalance.posteriorPct,
      projectedAnteriorPct,
      projectedPosteriorPct,
      badgeKo: '등·엉덩이 밸런스 보완 추천',
      projectedBalanceNoteKo: `예약 시 누적 앞·뒤 ${projectedAnteriorPct}:${projectedPosteriorPct} 균형 보완`,
    };
  }

  if (params.cumulativeFocusKind === 'posterior') {
    const matches = slotBalance.focusKind === 'anterior' || slotBalance.anteriorPct >= 56;
    return {
      matches,
      targetComplementFocus: 'anterior',
      slotFocusKind: slotBalance.focusKind,
      slotAnteriorPct: slotBalance.anteriorPct,
      slotPosteriorPct: slotBalance.posteriorPct,
      projectedAnteriorPct,
      projectedPosteriorPct,
      badgeKo: '앞코어 밸런스 보완 추천',
      projectedBalanceNoteKo: `예약 시 누적 앞·뒤 ${projectedAnteriorPct}:${projectedPosteriorPct} 균형 보완`,
    };
  }

  const matches = slotBalance.focusKind === 'balanced';
  return {
    matches,
    targetComplementFocus: 'balanced',
    slotFocusKind: slotBalance.focusKind,
    slotAnteriorPct: slotBalance.anteriorPct,
    slotPosteriorPct: slotBalance.posteriorPct,
    projectedAnteriorPct,
    projectedPosteriorPct,
    badgeKo: sampleN > 0 ? '앞·뒤 균형 유지 추천' : '첫 수업 앞·뒤 균형 추천',
    projectedBalanceNoteKo:
      sampleN > 0
        ? `예약 시 누적 앞·뒤 ${projectedAnteriorPct}:${projectedPosteriorPct} 균형 유지`
        : `앞·뒤 코어 ${slotBalance.anteriorPct}:${slotBalance.posteriorPct} 고른 균형`,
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

  const balanceSampleEntries = weeklyBooked.length > 0 ? weeklyBooked : bookedEntries;
  const cumulativeSourceLabelKo: MemberWeeklyHomeCareAndCoreBalanceSummary['cumulativeSourceLabelKo'] =
    weeklyBooked.length > 0
      ? '이번 주 예약 수업 누적'
      : bookedEntries.length > 0
        ? '전체 예약 수업 누적'
        : '기본 균형 가이드';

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
    balanceSampleEntries.length === 0
      ? '예약 확정 시 앞·뒤 코어 누적 밸런스가 자동 집계됩니다 (기본 50:50)'
      : cumulativeGuide.focusKind === 'anterior'
        ? `누적 앞·뒤 ${avgAnt}:${avgPost} · 앞쪽 속코어 중심 (등·엉덩이 보완 추천)`
        : cumulativeGuide.focusKind === 'posterior'
          ? `누적 앞·뒤 ${avgAnt}:${avgPost} · 뒤쪽 등·엉덩이 중심 (앞코어 보완 추천)`
          : `누적 앞·뒤 ${avgAnt}:${avgPost} · 앞·뒤 코어 고른 균형 유지`;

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
    cumulativeFriendlyGuideKo: cumulativeGuide.friendlyGuideKo,
    recommended5MinPoint,
    firstPendingWeeklySlot,
  };
}

export function formatMemberWeeklyHomeCareSummaryCopyTextKo(
  summary: MemberWeeklyHomeCareAndCoreBalanceSummary,
): string {
  const pt = summary.recommended5MinPoint;
  return [
    `[주간 5분 매트 홈케어 달성률 & 코어 밸런스 요약 (${summary.weekStartIso} ~ ${summary.weekEndIso})]`,
    `• 주간 복습 달성률: ${summary.weeklyRateBadgeKo}`,
    `• 누적 복습 현황: 전체 예약 ${summary.cumulativeBookedCount}건 중 ${summary.cumulativeCompletedCount}건 완료 (${summary.cumulativeCompletionRatePct}%)`,
    `• ${summary.cumulativeSourceLabelKo}: ${summary.cumulativeBalanceHeadlineKo}`,
    `• 맞춤 5분 보완 루틴: ${pt.routineTitleKo}`,
    `  1) ${pt.stepsKo[0]}`,
    `  2) ${pt.stepsKo[1]}`,
    `• 연결 매트 동작: ${pt.matchedMatExerciseNameKo} (${pt.matchedMatBreathCueKo})`,
  ].join('\n');
}

export function formatInstructor5MinMatClosingBriefKo(params: {
  readonly sequenceTitleKo: string;
  readonly dateLabelKo?: string;
  readonly point: MemberCoreBalance5MinMatPoint;
}): string {
  const { sequenceTitleKo, dateLabelKo, point } = params;
  const datePart = dateLabelKo ? ` (${dateLabelKo})` : '';
  return [
    `[수업 후 5분 매트 코어 밸런스 복습 안내] ${sequenceTitleKo}${datePart}`,
    `• ${point.badgeKo}`,
    `• 오늘의 보완 루틴: ${point.routineTitleKo}`,
    `  1) ${point.stepsKo[0]}`,
    `  2) ${point.stepsKo[1]}`,
    `• 추천 매트 동작: ${point.matchedMatExerciseNameKo} (${point.matchedMatBreathCueKo})`,
  ].join('\n');
}
