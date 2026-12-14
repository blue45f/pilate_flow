import type { PilatesExercise } from '../types/pilates';
import {
  buildMemberFriendlyChainBalanceGuide,
  type MemberBookableSlot,
  type MemberChainBalanceGuide,
} from './memberBookingBridge';
import { classifyExerciseMuscleChains } from './pilatesKinesiologyIntelligence';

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
  readonly offlineBookmarkedSlots?: Readonly<Record<string, OfflineBookmarkedSlotMeta>>;
}

const INITIAL_COMPANION_STATE: MemberCompanionState = {
  preferredSpotByApparatus: {},
  checkedInSlotIds: {},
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
  readonly routineTitleKo: string;
  readonly durationKo: '5분 매트 복습';
  readonly pointSummaryKo: string;
  readonly stepsKo: readonly [string, string];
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

export function buildCoreBalance5MinMatPoint(
  balance: MemberChainBalanceGuide,
): MemberCoreBalance5MinMatPoint {
  const { focusKind, anteriorPct, posteriorPct } = balance;
  if (focusKind === 'anterior') {
    return {
      focusKind,
      anteriorPct,
      posteriorPct,
      badgeKo: `앞·뒤 코어 밸런스 (${anteriorPct}:${posteriorPct}) · 앞쪽 속코어 집중 연결`,
      routineTitleKo: '앞쪽 속코어 감각 유지 + 등·엉덩이 펴기 5분 매트 복습',
      durationKo: '5분 매트 복습',
      pointSummaryKo:
        '수업에서 깨운 배 앞쪽 속코어 지지를 편안한 호흡으로 잇고, 웅크러들기 쉬운 가슴과 엉덩이 뒤쪽을 가볍게 펴 앞·뒤 균형을 맞춰요.',
      stepsKo: [
        '2분 30초 · 누워서 갈비뼈 모으기 호흡 & 테이블탑 버티기 (날숨마다 아랫배를 부드럽게 감싸기)',
        '2분 30초 · 매트 반 브리지 & 엎드려 미니 스완 호흡 (엉덩이와 윗등을 길게 깨워 앞·뒤 균형 맞추기)',
      ],
    };
  }
  if (focusKind === 'posterior') {
    return {
      focusKind,
      anteriorPct,
      posteriorPct,
      badgeKo: `앞·뒤 코어 밸런스 (${anteriorPct}:${posteriorPct}) · 뒤쪽 등·엉덩이 집중 연결`,
      routineTitleKo: '뒤쪽 등·엉덩이 지지 연결 + 앞쪽 속코어 감싸기 5분 매트 복습',
      durationKo: '5분 매트 복습',
      pointSummaryKo:
        '수업에서 단단히 쓴 등·엉덩이 뒤쪽 지지 감각을 길게 이완하고, 배 앞쪽 속코어를 가볍게 감싸 허리가 과하게 젖혀지지 않도록 받쳐 줘요.',
      stepsKo: [
        '2분 30초 · 매트 숄더 브리지 분절 & 무릎 가슴 당기기 호흡 (엉덩이 지지 후 등 뒤쪽 부드럽게 늘이기)',
        '2분 30초 · 누워서 골반 중립 흉곽 호흡 & 데드버그 팔·다리 교차 (앞쪽 속코어로 몸통 흔들림 잡기)',
      ],
    };
  }
  return {
    focusKind: 'balanced',
    anteriorPct,
    posteriorPct,
    badgeKo: `앞·뒤 코어 밸런스 (${anteriorPct}:${posteriorPct}) · 앞·뒤 고른 균형 연결`,
    routineTitleKo: '앞쪽 속코어 & 뒤쪽 등·엉덩이 고른 협응 5분 매트 복습',
    durationKo: '5분 매트 복습',
    pointSummaryKo:
      '오늘 수업의 고른 앞·뒤 코어 균형을 집에서도 그대로 이어가도록 배 앞쪽 호흡 안정과 등·엉덩이 분절 움직임을 5분 동안 번갈아 연결해요.',
    stepsKo: [
      '2분 30초 · 수파인 3차원 흉곽 호흡 & 아랫배 속코어 감싸기 (앞쪽 몸통 중심 깨우기)',
      '2분 30초 · 네발기기 팔·다리 길게 뻗기(버드독) & 레스트 포지션 (등·엉덩이 뒤쪽 지지와 앞코어 함께 연결)',
    ],
  };
}

export function pickCoreBalanceMatchedMatExercise(
  exercises: readonly PilatesExercise[],
  focusKind: MemberCoreBalance5MinMatPoint['focusKind'],
): PilatesExercise | null {
  if (exercises.length === 0) return null;
  const matPool = exercises.filter((ex) => ex.apparatus === 'mat');
  const pool = matPool.length > 0 ? matPool : exercises;
  if (focusKind === 'anterior') {
    return (
      pool.find((ex) => classifyExerciseMuscleChains(ex).posterior) ??
      pool[0] ??
      null
    );
  }
  if (focusKind === 'posterior') {
    return (
      pool.find((ex) => {
        const chains = classifyExerciseMuscleChains(ex);
        return chains.anterior && !chains.posterior;
      }) ??
      pool.find((ex) => classifyExerciseMuscleChains(ex).anterior) ??
      pool[0] ??
      null
    );
  }
  return (
    pool.find((ex) => {
      const chains = classifyExerciseMuscleChains(ex);
      return (chains.anterior && chains.posterior) || ex.blockCategory === 'core';
    }) ??
    pool[0] ??
    null
  );
}

/**
 * Generates a calm, privacy-safe post-class home-care recap card with an
 * automatically linked 5-minute mat core-balance review point tailored to
 * the class's anterior/posterior core focus.
 */
export function buildMemberPostClassRecap(
  slot: Pick<MemberBookableSlot, 'title' | 'apparatus' | 'focusTagsKo'> &
    Partial<Pick<MemberBookableSlot, 'memberChainBalance'>>,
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
  const coreBalance5MinPoint = buildCoreBalance5MinMatPoint(resolveRecapChainBalance(slot));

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
