import type { ApparatusType, LayerMode, PilatesExercise } from '../types/pilates';
import type { StudioMachineSpotProfile } from './competitorStudioOpsAndMastery';

export type WebcamPrivacyFilterMode = 'mirror' | 'silhouette' | 'skeleton-only';

export type TelePilatesRole = 'instructor' | 'member';

export type TeleMemberSignalKind =
  | 'pace-slower'
  | 'joint-mod'
  | 'load-adjust'
  | 'feeling-good'
  | 'ready-check';

export type TelestrationToolKind = 'plumb-line' | 'angle-arc' | 'focus-circle';

export interface TelestrationPoint {
  readonly x: number; // normalized 0..1
  readonly y: number; // normalized 0..1
}

export interface TelestrationShape {
  readonly id: string;
  readonly kind: TelestrationToolKind;
  readonly timestampSec: number;
  readonly points: readonly TelestrationPoint[];
  readonly labelKo: string;
  readonly computedAngleDeg?: number;
}

export interface HomePropTranslation {
  readonly studioApparatusKo: string;
  readonly studioSpringsKo: string;
  readonly homeSetupTitleKo: string;
  readonly primaryPropKo: string;
  readonly zeroPropFallbackKo: string;
  readonly resistanceEquivKo: string;
  readonly alignmentSafetyKo: string;
}

export interface TeleRoomBroadcastSnapshot {
  readonly roomCode: string;
  readonly updatedAt: number;
  readonly classTitleKo: string;
  readonly stepIndex: number;
  readonly totalSteps: number;
  readonly exerciseId: string;
  readonly exerciseNameKo: string;
  readonly apparatus: ApparatusType;
  readonly studioSpringsKo: string;
  readonly homeTranslation: HomePropTranslation;
  readonly activeLayer: LayerMode;
  readonly activeSideKo: '양쪽' | '왼쪽' | '오른쪽';
  readonly breathPhaseKo: '코로 들숨' | '길게 날숨' | '정점 유지';
  readonly timerRemainingSec: number;
  readonly running: boolean;
  readonly liveCueTickerKo: string;
}

export interface TeleMemberSignalPayload {
  readonly id: string;
  readonly roomCode: string;
  readonly sentAt: number;
  readonly memberAliasKo: string;
  readonly spotOrLocationKo: string;
  readonly privacyMode: WebcamPrivacyFilterMode;
  readonly kind: TeleMemberSignalKind;
  readonly labelKo: string;
  readonly liveBalanceScore: number;
  readonly completedReps: number;
}

export interface WebcamRemoteCoPilotBenchmarkItem {
  readonly id: string;
  readonly pillar: 'webcam-ai' | 'remote-hybrid' | 'class-copilot';
  readonly pillarLabelKo: string;
  readonly serviceNameKo: string;
  readonly benchmarkStrengthKo: string;
  readonly internalizedFeatureKo: string;
  readonly targetSubTab: 'webcam' | 'tele-room' | 'copilot';
}

export const WEBCAM_REMOTE_COPILOT_BENCHMARKS: readonly WebcamRemoteCoPilotBenchmarkItem[] = [
  {
    id: 'bench-kemtai',
    pillar: 'webcam-ai',
    pillarLabelKo: '웹캠 실시간 코칭',
    serviceNameKo: 'Kemtai Vision',
    benchmarkStrengthKo: '별도 센서 없이 일반 웹캠으로 실시간 골격 관절각 측정 및 전신 프레이밍 체크',
    internalizedFeatureKo: '온디바이스 관절 각도기(척추·고관절·무릎) + 3초 자동 프레이밍 시작 게이트',
    targetSubTab: 'webcam',
  },
  {
    id: 'bench-tempo',
    pillar: 'webcam-ai',
    pillarLabelKo: '웹캠 실시간 코칭',
    serviceNameKo: 'Tempo Studio',
    benchmarkStrengthKo: '신장성 복귀 템포(Eccentric) 속도 게이지와 목표 가동범위(ROM) 존 피드백',
    internalizedFeatureKo: '3-1-3초 스프링 복귀 속도 점수 + 가동범위 타겟 존 프로그레스 바',
    targetSubTab: 'webcam',
  },
  {
    id: 'bench-mirror',
    pillar: 'webcam-ai',
    pillarLabelKo: '웹캠 실시간 코칭',
    serviceNameKo: 'Lululemon Studio Mirror',
    benchmarkStrengthKo: '강사 모범 실루엣과 내 실시간 카메라 화면을 한 프레임에 겹쳐 비교',
    internalizedFeatureKo: '3D 모범 자세 반투명 고스트 레이어 오버레이 + 궤적 듀얼 리본',
    targetSubTab: 'webcam',
  },
  {
    id: 'bench-peloton-guide',
    pillar: 'webcam-ai',
    pillarLabelKo: '웹캠 실시간 코칭',
    serviceNameKo: 'Peloton Guide',
    benchmarkStrengthKo: '집 방 배경 노출 부담을 줄이는 프라이버시 실루엣 뷰와 부위별 활성도 표시',
    internalizedFeatureKo: '방 배경 0% 노출 온디바이스 실루엣 보호 · 스켈레톤 전용 카메라 필터 3종',
    targetSubTab: 'webcam',
  },
  {
    id: 'bench-zing-onyx',
    pillar: 'webcam-ai',
    pillarLabelKo: '웹캠 실시간 코칭',
    serviceNameKo: 'Zing Coach · Onyx',
    benchmarkStrengthKo: '화면 터치 없이 손들기 제스처로 시작하고 베스트 렙과 흔들린 렙을 자동 비교',
    internalizedFeatureKo: '핸즈프리 손들기 에어 제스처 트리거 + 베스트 렙 vs 주의 렙 자동 요약 카드',
    targetSubTab: 'webcam',
  },
  {
    id: 'bench-future-trainiac',
    pillar: 'webcam-ai',
    pillarLabelKo: '웹캠 실시간 코칭',
    serviceNameKo: 'Future · Kinovea Form Check',
    benchmarkStrengthKo: '녹화 동작 프레임 위에 정렬선·관절각·원형 포커스를 그려 비동기 피드백 전송',
    internalizedFeatureKo: '슬로우 모션 텔레스테이션 캔버스(기준선·각도기·서클) + 카톡 피드백 리포트',
    targetSubTab: 'webcam',
  },
  {
    id: 'bench-mindbody-momence',
    pillar: 'remote-hybrid',
    pillarLabelKo: '원격 · 하이브리드 수업',
    serviceNameKo: 'Mindbody Virtual · Momence',
    benchmarkStrengthKo: '예약 시간표에서 원격 룸 링크로 즉시 입장하고 강사 큐와 타이머를 실시간 공유',
    internalizedFeatureKo: '무설치 원격 라이브 룸(?teleRoom=...) + BroadcastChannel 실시간 양방향 동기화',
    targetSubTab: 'tele-room',
  },
  {
    id: 'bench-arketa-hybrid',
    pillar: 'remote-hybrid',
    pillarLabelKo: '원격 · 하이브리드 수업',
    serviceNameKo: 'Arketa Hybrid Studio',
    benchmarkStrengthKo: '현장 기구 수강생과 재택 매트 수강생이 같은 50분 수업을 동시에 수행하도록 대체 매핑',
    internalizedFeatureKo: '리포머·캐딜락·체어·바렐 스프링 → 홈 매트·루프밴드·폼롤러 자동 변환 엔진',
    targetSubTab: 'tele-room',
  },
  {
    id: 'bench-zoom-fitness',
    pillar: 'remote-hybrid',
    pillarLabelKo: '원격 · 하이브리드 수업',
    serviceNameKo: 'Zoom Fitness Studio Mode',
    benchmarkStrengthKo: '수업 흐름을 끊지 않고 원격 회원이 무음 버튼으로 속도·관절 배려를 즉시 요청',
    internalizedFeatureKo: '원격 회원 무음 시그널 4종(속도·관절 배려·강도·안정) → 강사 콘솔 즉시 수신',
    targetSubTab: 'tele-room',
  },
  {
    id: 'bench-merrithew-connect',
    pillar: 'remote-hybrid',
    pillarLabelKo: '원격 · 하이브리드 수업',
    serviceNameKo: 'Merrithew Connect',
    benchmarkStrengthKo: '원격 화면에서도 현재 호흡 박자(들숨·날숨)와 좌우 수행 방향을 크게 자막화',
    internalizedFeatureKo: '원격 라이브 스플릿 스테이지 호흡 페이서 자막 + 실시간 티칭 티커 송출',
    targetSubTab: 'tele-room',
  },
  {
    id: 'bench-apple-fitness-hud',
    pillar: 'class-copilot',
    pillarLabelKo: '수업 보조 코파일럿',
    serviceNameKo: 'Apple Fitness+ Metrics HUD',
    benchmarkStrengthKo: '영상이나 다른 자료를 보면서도 타이머·호흡·진행률을 놓치지 않는 미니 오버레이',
    internalizedFeatureKo: '플로팅 미니 PiP(Picture-in-Picture) 코치 HUD 카드 & 상시 상단 도크',
    targetSubTab: 'copilot',
  },
  {
    id: 'bench-handsfree-clap',
    pillar: 'class-copilot',
    pillarLabelKo: '수업 보조 코파일럿',
    serviceNameKo: 'Hands-Free Studio Co-Pilot',
    benchmarkStrengthKo: '회원 자세를 잡아주는 중 손을 쓰지 않고 음성이나 박수 신호로 타이머·순서 제어',
    internalizedFeatureKo: '한국어 음성 명령 + Web Audio 박수 2번(Double-Clap) 사운드 임펄스 감지기',
    targetSubTab: 'copilot',
  },
  {
    id: 'bench-club-pilates-wall',
    pillar: 'class-copilot',
    pillarLabelKo: '수업 보조 코파일럿',
    serviceNameKo: 'Club Pilates Wall Sync',
    benchmarkStrengthKo: '그룹 수업 전면 모니터에 다음 세팅과 남은 시간을 띄워 세팅 지연 제로화',
    internalizedFeatureKo: '종료 15초 전 다음 스프링·박스·헤드레스트 예고 카드 + 듀얼 화면 즉시 송출',
    targetSubTab: 'copilot',
  },
  {
    id: 'bench-bilateral-pacer',
    pillar: 'class-copilot',
    pillarLabelKo: '수업 보조 코파일럿',
    serviceNameKo: 'Bilateral Symmetry Pacer',
    benchmarkStrengthKo: '편측 동작에서 좌우 시간이 달라지지 않도록 반환점 5초 전 자동 전환 알림',
    internalizedFeatureKo: '편측 반환점 자동 좌우 전환 카운트다운 배너 & 로컬 벨·진동 페이서',
    targetSubTab: 'copilot',
  },
  {
    id: 'bench-spot-care-matrix',
    pillar: 'class-copilot',
    pillarLabelKo: '수업 보조 코파일럿',
    serviceNameKo: '8-Spot Tactile Cue Matrix',
    benchmarkStrengthKo: '다인원 그룹 수업 중 각 기구 회원의 주의 부위와 스프링 선호를 한눈에 확인',
    internalizedFeatureKo: '1~8번 기구 메모리 연동 실시간 맞춤 언어 큐 & 1탭 완화 레이어 전환 보드',
    targetSubTab: 'copilot',
  },
  {
    id: 'bench-postclass-autonote',
    pillar: 'class-copilot',
    pillarLabelKo: '수업 보조 코파일럿',
    serviceNameKo: 'Auto-Note & Homework Co-Pilot',
    benchmarkStrengthKo: '수업 직후 30초 안에 오늘 수행 요약과 맞춤 홈케어 숙제 메시지를 회원에게 발송',
    internalizedFeatureKo: '수업 종료 1탭 오늘 흐름 요약 + 5분 홈 루틴 카카오톡 알림장 자동 생성기',
    targetSubTab: 'copilot',
  },
] as const;

export const TELE_MEMBER_SIGNAL_PRESETS: ReadonlyArray<{
  readonly kind: TeleMemberSignalKind;
  readonly labelKo: string;
  readonly instructorHintKo: string;
}> = [
  {
    kind: 'pace-slower',
    labelKo: '속도 조금 천천히',
    instructorHintKo: '신장성 복귀 카운트를 4초로 늘리고 호흡 여백을 한 박자 더 안내해 주세요.',
  },
  {
    kind: 'joint-mod',
    labelKo: '손목·목 편안 대체 요청',
    instructorHintKo: '완화(Easy) 레이어 또는 팔꿈치 지지·헤드레스트 올림 옵션을 바로 안내하세요.',
  },
  {
    kind: 'load-adjust',
    labelKo: '스프링·밴드 강도 조절',
    instructorHintKo: '스프링 반 단계 완화 또는 홈 루프밴드 위치를 무릎 위쪽으로 조정해 주세요.',
  },
  {
    kind: 'feeling-good',
    labelKo: '호흡·정렬 안정',
    instructorHintKo: '현재 템포와 가동범위가 안정적입니다. 마지막 2회 정점 유지를 격려해 주세요.',
  },
] as const;

const APPARATUS_KO: Record<ApparatusType, string> = {
  reformer: '리포머',
  cadillac: '캐딜락',
  chair: '체어',
  barrel: '래더 바렐',
  mat: '매트',
};

/**
 * Deterministically translates a Studio Apparatus + Spring setup into an actionable
 * Home Mat + Small-Prop (or zero-prop towel/wall) setup for Hybrid/Remote classes.
 */
export function translateApparatusToHomePropSetup(
  exercise: Pick<PilatesExercise, 'nameKo' | 'apparatus' | 'springs' | 'bodyPosition' | 'blockCategory'>,
  customSprings?: string,
): HomePropTranslation {
  const rawSprings = (customSprings || exercise.springs || '기본 세팅').trim();
  const studioApparatusKo = APPARATUS_KO[exercise.apparatus] ?? '리포머';
  const studioSpringsKo = rawSprings === 'Bodyweight' ? '맨몸' : rawSprings;

  if (exercise.apparatus === 'mat') {
    return {
      studioApparatusKo,
      studioSpringsKo,
      homeSetupTitleKo: '집 매트 동일 수행 + 수건·쿠션 보조',
      primaryPropKo: '요가·필라테스 매트 (미니볼 선택)',
      zeroPropFallbackKo: '접은 도톰한 타월을 골반 또는 뒤통수 아래 받침',
      resistanceEquivKo: '체중 저항 동일 · 복귀 구간 3초 호흡 컨트롤',
      alignmentSafetyKo: '매트 주변 좌우 1m 여유 공간을 확보하고 미끄럼 없는 바닥에서 진행하세요.',
    };
  }

  if (exercise.apparatus === 'reformer') {
    const isLower =
      exercise.blockCategory === 'footwork' ||
      exercise.blockCategory === 'bridging' ||
      exercise.blockCategory === 'feet-in-straps' ||
      /풋워크|브릿지|스트랩|런지|하체|레그/.test(exercise.nameKo);

    if (isLower) {
      return {
        studioApparatusKo,
        studioSpringsKo,
        homeSetupTitleKo: '매트 브릿지·벽 슬라이드 + 허벅지 루프밴드',
        primaryPropKo: '미디엄~헤비 루프밴드 (무릎 위 5cm 착용)',
        zeroPropFallbackKo: '벽에 등을 대고 월 싯(Wall-Sit) 또는 매트 힐 슬라이드',
        resistanceEquivKo: `${studioSpringsKo} 스프링 밀기 ↔ 밴드 외전 장력 유지하며 3초 복귀`,
        alignmentSafetyKo: '무릎과 두 번째 발가락 방향을 나란히 맞추고 허리가 들리지 않게 호흡하세요.',
      };
    }

    return {
      studioApparatusKo,
      studioSpringsKo,
      homeSetupTitleKo: '롱 세라밴드 도어·발바닥 고정 코어·상체 플로우',
      primaryPropKo: '롱 세라밴드 (발바닥 또는 정강이 걸기)',
      zeroPropFallbackKo: '긴 수건 양끝을 팽팽하게 당기며 견갑 하강 유지',
      resistanceEquivKo: `${studioSpringsKo} 스트랩 당김 ↔ 세라밴드 탄성 저항 + 흉곽 닫기`,
      alignmentSafetyKo: '밴드 반동으로 어깨가 으쓱 올라가지 않도록 내쉬는 숨에 쇄골을 넓혀 주세요.',
    };
  }

  if (exercise.apparatus === 'cadillac') {
    return {
      studioApparatusKo,
      studioSpringsKo,
      homeSetupTitleKo: '폼롤러 척추 분절 & 롱 세라밴드 상·하체 연결',
      primaryPropKo: '90cm 폼롤러 또는 롱 세라밴드',
      zeroPropFallbackKo: '벽 모서리 지지 스탠딩 롤다운 + 쿠션 내전 조이기',
      resistanceEquivKo: `${studioSpringsKo} 타워 바/스프링 ↔ 폼롤러 압력 지지 및 밴드 텐션`,
      alignmentSafetyKo: '목에 힘이 들어가지 않도록 시선은 사선 멀리 두고 분절마다 숨을 내쉬세요.',
    };
  }

  if (exercise.apparatus === 'chair') {
    return {
      studioApparatusKo,
      studioSpringsKo,
      homeSetupTitleKo: '요가블록·낮은 스텝 박스 밸런스 프레스',
      primaryPropKo: '단단한 요가블록 1~2개 또는 미니볼',
      zeroPropFallbackKo: '의자 등받이를 가볍게 잡고 스플릿 런지 & 힐 레이즈',
      resistanceEquivKo: `${studioSpringsKo} 페달 저항 ↔ 블록 위 단측 체중 지지 + 3초 하강`,
      alignmentSafetyKo: '지지하는 발바닥 삼각점을 고르게 누르고 골반이 한쪽으로 기울지 않게 유지하세요.',
    };
  }

  // barrel
  return {
    studioApparatusKo,
    studioSpringsKo,
    homeSetupTitleKo: '폼롤러·쿠션 흉추 오픈 & 사이드 렝스닝',
    primaryPropKo: '폼롤러 또는 도톰한 소파 쿠션',
    zeroPropFallbackKo: '큰 베개 2개를 겹쳐 등 윗부분 또는 옆구리 아래 지지',
    resistanceEquivKo: '바렐 곡면 지지 ↔ 쿠션·폼롤러 아치 위 측면·신전 호흡 확장',
    alignmentSafetyKo: '허리 아래쪽이 과하게 꺾이지 않도록 아랫배를 가볍게 감싼 채 가슴을 열어 주세요.',
  };
}

export function normalizeTeleRoomCode(raw: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
  return (cleaned || 'ATELIER-01').slice(0, 14);
}

export function buildTeleRoomShareUrl(roomCode: string, origin?: string): string {
  const safeCode = normalizeTeleRoomCode(roomCode);
  const base =
    origin ??
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://pilates-flow-atelier.web.app');
  return `${base}/?view=hub&section=tele&teleRoom=${encodeURIComponent(safeCode)}`;
}

type TeleRoomWireEnvelope =
  | {
      readonly kind: 'tele-broadcast';
      readonly senderId: string;
      readonly messageId: string;
      readonly roomCode: string;
      readonly payload: TeleRoomBroadcastSnapshot;
    }
  | {
      readonly kind: 'tele-member-signal';
      readonly senderId: string;
      readonly messageId: string;
      readonly roomCode: string;
      readonly payload: TeleMemberSignalPayload;
    };

export interface TelePilatesRoomChannel {
  readonly roomCode: string;
  readonly broadcastSupported: boolean;
  publishInstructorSnapshot(
    input: Omit<TeleRoomBroadcastSnapshot, 'roomCode' | 'updatedAt'> & { updatedAt?: number },
  ): TeleRoomBroadcastSnapshot;
  sendMemberSignal(
    input: Omit<TeleMemberSignalPayload, 'id' | 'roomCode' | 'sentAt'> & { sentAt?: number },
  ): TeleMemberSignalPayload;
  onInstructorSnapshot(cb: (snap: TeleRoomBroadcastSnapshot) => void): () => void;
  onMemberSignal(cb: (sig: TeleMemberSignalPayload) => void): () => void;
  close(): void;
}

let teleSeq = 0;
function nextTeleId(prefix: string): string {
  teleSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${teleSeq.toString(36)}`;
}

/**
 * Multi-tab / Dual-window real-time sync channel for Remote & Hybrid Tele-Pilates classes.
 * Zero storage writes on mount; cleans up BroadcastChannel and storage listeners on close().
 */
export function createTelePilatesRoomChannel(rawRoomCode: string): TelePilatesRoomChannel {
  const roomCode = normalizeTeleRoomCode(rawRoomCode);
  const channelName = `pf-tele-pilates-${roomCode}`;
  const storageKey = `pf-tele-pilates-wire:${roomCode}`;
  const senderId = nextTeleId('peer');

  const snapListeners = new Set<(snap: TeleRoomBroadcastSnapshot) => void>();
  const sigListeners = new Set<(sig: TeleMemberSignalPayload) => void>();
  const seenIds = new Set<string>();

  let bc: BroadcastChannel | null = null;
  let broadcastSupported = false;
  let closed = false;

  const dispatchIncoming = (raw: unknown) => {
    if (closed) return;
    let parsed: unknown = raw;
    if (typeof raw === 'string') {
      try {
        parsed = JSON.parse(raw);
      } catch {
        return;
      }
    }
    if (!parsed || typeof parsed !== 'object') return;
    const msg = parsed as Partial<TeleRoomWireEnvelope>;
    if (
      !msg.kind ||
      !msg.messageId ||
      msg.roomCode !== roomCode ||
      msg.senderId === senderId ||
      seenIds.has(msg.messageId)
    ) {
      return;
    }
    seenIds.add(msg.messageId);
    if (seenIds.size > 120) {
      const first = seenIds.values().next().value;
      if (first) seenIds.delete(first);
    }

    if (msg.kind === 'tele-broadcast') {
      const snap = msg.payload;
      if (snap) snapListeners.forEach((fn) => fn(snap));
    } else if (msg.kind === 'tele-member-signal') {
      const sig = msg.payload;
      if (sig) sigListeners.forEach((fn) => fn(sig));
    }
  };

  if (typeof globalThis !== 'undefined' && typeof globalThis.BroadcastChannel === 'function') {
    try {
      bc = new globalThis.BroadcastChannel(channelName);
      broadcastSupported = true;
      bc.onmessage = (ev: MessageEvent) => dispatchIncoming(ev.data);
    } catch {
      bc = null;
      broadcastSupported = false;
    }
  }

  const onStorage = (ev: StorageEvent) => {
    if (ev.key === storageKey && ev.newValue) {
      dispatchIncoming(ev.newValue);
    }
  };

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', onStorage);
  }

  const transmit = (wire: TeleRoomWireEnvelope) => {
    if (closed) return;
    seenIds.add(wire.messageId);
    if (bc) {
      try {
        bc.postMessage(wire);
      } catch {
        // Ignore transient channel error
      }
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(wire));
      } catch {
        // Ignore private-mode storage limit
      }
    }
  };

  return {
    roomCode,
    broadcastSupported,
    publishInstructorSnapshot(input) {
      const payload: TeleRoomBroadcastSnapshot = {
        ...input,
        roomCode,
        updatedAt: input.updatedAt ?? Date.now(),
      };
      transmit({
        kind: 'tele-broadcast',
        senderId,
        messageId: nextTeleId('snap'),
        roomCode,
        payload,
      });
      return payload;
    },
    sendMemberSignal(input) {
      const payload: TeleMemberSignalPayload = {
        ...input,
        id: nextTeleId('sig'),
        roomCode,
        sentAt: input.sentAt ?? Date.now(),
      };
      transmit({
        kind: 'tele-member-signal',
        senderId,
        messageId: payload.id,
        roomCode,
        payload,
      });
      return payload;
    },
    onInstructorSnapshot(cb) {
      snapListeners.add(cb);
      return () => snapListeners.delete(cb);
    },
    onMemberSignal(cb) {
      sigListeners.add(cb);
      return () => sigListeners.delete(cb);
    },
    close() {
      if (closed) return;
      closed = true;
      if (bc) {
        try {
          bc.onmessage = null;
          bc.close();
        } catch {
          // Safe cleanup
        }
        bc = null;
      }
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('storage', onStorage);
      }
      snapListeners.clear();
      sigListeners.clear();
    },
  };
}

/**
 * Compute interior angle in degrees (0..180) at vertex B formed by A -> B -> C.
 */
export function computeThreePointAngleDeg(
  a: TelestrationPoint,
  vertexB: TelestrationPoint,
  c: TelestrationPoint,
): number {
  const v1x = a.x - vertexB.x;
  const v1y = a.y - vertexB.y;
  const v2x = c.x - vertexB.x;
  const v2y = c.y - vertexB.y;
  const len1 = Math.hypot(v1x, v1y);
  const len2 = Math.hypot(v2x, v2y);
  if (len1 < 1e-5 || len2 < 1e-5) return 0;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (len1 * len2)));
  return Math.round(((Math.acos(cos) * 180) / Math.PI) * 10) / 10;
}

/**
 * Compute line tilt relative to horizontal or vertical reference in degrees.
 */
export function computeLineTiltDeg(a: TelestrationPoint, b: TelestrationPoint): number {
  const dx = b.x - a.x;
  const dy = a.y - b.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return Math.round(((Math.atan2(dy, Math.max(1e-5, Math.abs(dx))) * 180) / Math.PI) * 10) / 10;
  }
  return Math.round(((Math.atan2(dx, Math.max(1e-5, Math.abs(dy))) * 180) / Math.PI) * 10) / 10;
}

/**
 * Draw biomechanical telestration vectors, protractors, and focus circles onto a 2D canvas.
 */
export function drawTelestrationShapesOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  shapes: readonly TelestrationShape[],
): void {
  if (width <= 0 || height <= 0 || shapes.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.font = '600 13px Pretendard, -apple-system, sans-serif';

  const toPx = (pt: TelestrationPoint) => ({ x: pt.x * width, y: pt.y * height });

  const drawLabelPill = (x: number, y: number, text: string, accent: string) => {
    const padX = 7;
    const textW = Math.max(36, text.length * 7.4);
    const boxW = textW + padX * 2;
    const boxH = 22;
    const bx = Math.max(6, Math.min(width - boxW - 6, x - boxW / 2));
    const by = Math.max(6, Math.min(height - boxH - 6, y - boxH - 6));

    ctx.fillStyle = 'rgba(250, 248, 244, 0.94)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.rect(bx, by, boxW, boxH);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1F1B16';
    ctx.fillText(text, bx + padX, by + 15);
  };

  for (const shape of shapes) {
    if (shape.kind === 'plumb-line' && shape.points.length >= 2) {
      const p0 = toPx(shape.points[0]!);
      const p1 = toPx(shape.points[1]!);
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = 'rgba(250, 248, 244, 0.9)';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      ctx.strokeStyle = '#1E4636';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.setLineDash([]);

      for (const pt of [p0, p1]) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#1E4636';
        ctx.fill();
      }
      drawLabelPill((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, shape.labelKo, '#1E4636');
    } else if (shape.kind === 'angle-arc' && shape.points.length >= 3) {
      const a = toPx(shape.points[0]!);
      const b = toPx(shape.points[1]!);
      const c = toPx(shape.points[2]!);

      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(250, 248, 244, 0.88)';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();

      ctx.strokeStyle = '#9C4A32';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();

      const ang1 = Math.atan2(a.y - b.y, a.x - b.x);
      const ang2 = Math.atan2(c.y - b.y, c.x - b.x);
      ctx.beginPath();
      ctx.arc(b.x, b.y, 18, ang1, ang2, false);
      ctx.strokeStyle = '#C89D54';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      for (const pt of [a, b, c]) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#9C4A32';
        ctx.fill();
      }
      drawLabelPill(b.x, b.y, shape.labelKo, '#9C4A32');
    } else if (shape.kind === 'focus-circle' && shape.points.length >= 1) {
      const center = toPx(shape.points[0]!);
      const edge = shape.points[1] ? toPx(shape.points[1]) : { x: center.x + 28, y: center.y };
      const radius = Math.max(18, Math.min(96, Math.hypot(edge.x - center.x, edge.y - center.y)));

      ctx.beginPath();
      ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(200, 157, 84, 0.14)';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#9C4A32';
      ctx.stroke();

      drawLabelPill(center.x, center.y - radius, shape.labelKo, '#9C4A32');
    }
  }

  ctx.restore();
}

export function buildTelestrationFeedbackKakaoText(params: {
  readonly memberCallNameKo: string;
  readonly exerciseNameKo: string;
  readonly symmetryScore: number;
  readonly tempoScore: number;
  readonly shapes: readonly TelestrationShape[];
  readonly primaryCueKo: string;
}): string {
  const { memberCallNameKo, exerciseNameKo, symmetryScore, tempoScore, shapes, primaryCueKo } =
    params;
  const shapeLines =
    shapes.length > 0
      ? shapes
          .slice(0, 4)
          .map(
            (sh, idx) =>
              `${idx + 1}. [${sh.timestampSec.toFixed(1)}초] ${sh.labelKo}`,
          )
          .join('\n')
      : '1. [정점 구간] 양 어깨와 골반 수평 유지가 한결 차분해졌습니다.';

  return [
    `안녕하세요, ${memberCallNameKo} :)`,
    `오늘 '${exerciseNameKo}' 동작 영상 피드백 노트를 정리해 드려요.`,
    '',
    `• 좌우 균형 참고 지표: ${symmetryScore}점`,
    `• 스프링·호흡 복귀 템포: ${tempoScore}점`,
    '',
    '[프레임별 움직임 관찰 포인트]',
    shapeLines,
    '',
    `• 다음 연습 한 줄 팁: ${primaryCueKo}`,
    '집에서도 내쉬는 숨을 길게 쓰며 어깨 긴장을 가볍게 내려놓아 보세요!',
  ].join('\n');
}

/**
 * Pure time-domain acoustic double-clap impulse state machine.
 * Detects 2 short high-crest claps separated by 170ms ~ 680ms while rejecting continuous speech.
 */
export class DoubleClapImpulseTracker {
  private lastClapMs: number | null = null;
  private lastTriggerMs = -10_000;
  private inPeak = false;
  private peakStartMs = 0;

  public pushRmsSample(rms: number, nowMs: number, threshold = 0.24): boolean {
    if (nowMs - this.lastTriggerMs < 1100) {
      return false;
    }

    if (rms >= threshold) {
      if (!this.inPeak) {
        this.inPeak = true;
        this.peakStartMs = nowMs;
      }
      return false;
    }

    if (this.inPeak) {
      this.inPeak = false;
      const pulseDurationMs = nowMs - this.peakStartMs;
      // Claps are brief transients (< 150ms); sustained loud voice syllables are longer
      if (pulseDurationMs <= 155) {
        if (this.lastClapMs !== null) {
          const gapMs = this.peakStartMs - this.lastClapMs;
          if (gapMs >= 165 && gapMs <= 680) {
            this.lastClapMs = null;
            this.lastTriggerMs = nowMs;
            return true;
          }
        }
        this.lastClapMs = this.peakStartMs;
      } else {
        this.lastClapMs = null;
      }
    }

    if (this.lastClapMs !== null && nowMs - this.lastClapMs > 720) {
      this.lastClapMs = null;
    }
    return false;
  }

  public reset(): void {
    this.lastClapMs = null;
    this.inPeak = false;
  }
}

export interface SpotLiveCareSuggestion {
  readonly spotNumber: number;
  readonly memberAliasKo: string;
  readonly careBadgeKo: string;
  readonly setupReminderKo: string;
  readonly liveVerbalCueKo: string;
  readonly recommendedLayer: LayerMode;
}

export function buildLiveSpotCareMatrixForExercise(
  spots: readonly StudioMachineSpotProfile[],
  exercise: Pick<PilatesExercise, 'nameKo' | 'apparatus' | 'cues'>,
): SpotLiveCareSuggestion[] {
  return spots.slice(0, 8).map((sp) => {
    let careBadgeKo = '표준 진행';
    let liveVerbalCueKo =
      exercise.cues[0] ?? '호흡 리듬에 맞춰 중심축을 길게 유지해 보세요.';
    let recommendedLayer: LayerMode = 'standard';

    if (sp.careFocus === 'wrist-friendly') {
      careBadgeKo = '손목 편안 배려';
      liveVerbalCueKo = '손바닥 전체 대신 팔꿈치·전완 지지 또는 스트랩 그립을 부드럽게 감싸 주세요.';
      recommendedLayer = 'easy';
    } else if (sp.careFocus === 'neck-friendly') {
      careBadgeKo = '목·어깨 긴장 완화';
      liveVerbalCueKo = '헤드레스트를 살짝 올리고 내쉬는 숨마다 귀와 어깨 사이를 멀리 두세요.';
      recommendedLayer = 'easy';
    } else if (sp.careFocus === 'low-back-neutral' || sp.careFocus === 'bone-safe-neutral') {
      careBadgeKo = '허리 중립 안정';
      liveVerbalCueKo = '다리 가동범위를 70%로 줄이고 갈비뼈와 골반 사이 간격을 일정하게 지켜 주세요.';
      recommendedLayer = 'easy';
    } else if (sp.careFocus === 'prenatal-friendly' || sp.careFocus === 'postnatal-core') {
      careBadgeKo = '산전·산후 편안 각도';
      liveVerbalCueKo = '상체 경사 웨지를 유지하고 숨을 참지 않도록 자연스러운 호흡을 이어가세요.';
      recommendedLayer = 'easy';
    } else if (sp.springLoadPref === 'extra-stability') {
      careBadgeKo = '정밀 컨트롤 심화';
      liveVerbalCueKo = '정점에서 1초 멈춘 뒤 스프링이 닫힐 때 4초 동안 흔들림 없이 돌아오세요.';
      recommendedLayer = 'hard';
    }

    const setupReminderKo = [
      sp.springLoadPref === 'lighter-support'
        ? '스프링 반 단계 완화'
        : sp.springLoadPref === 'extra-stability'
          ? '안정 지지 텐션'
          : '표준 스프링',
      sp.headrestPref === 'up-neck-comfort'
        ? '헤드 살짝 올림'
        : sp.headrestPref === 'flat-neutral'
          ? '헤드 평평하게'
          : '기본 헤드',
    ].join(' · ');

    return {
      spotNumber: sp.spotNumber,
      memberAliasKo: sp.memberAliasKo,
      careBadgeKo,
      setupReminderKo,
      liveVerbalCueKo,
      recommendedLayer,
    };
  });
}

export function buildPostClassCoPilotSummaryKakao(params: {
  readonly classTitleKo: string;
  readonly attendeeCallNameKo: string;
  readonly completedExerciseNamesKo: readonly string[];
  readonly avgSymmetryScore: number;
  readonly nextClassFocusKo: string;
}): string {
  const {
    classTitleKo,
    attendeeCallNameKo,
    completedExerciseNamesKo,
    avgSymmetryScore,
    nextClassFocusKo,
  } = params;
  const exList =
    completedExerciseNamesKo.length > 0
      ? completedExerciseNamesKo.slice(0, 4).join(' → ')
      : '호흡 정렬 워밍업 → 코어·둔근 연결 → 흉추 이완 마무리';

  return [
    `안녕하세요, ${attendeeCallNameKo} :)`,
    `오늘 함께한 '${classTitleKo}' 수업 흐름과 홈 루틴 요약입니다.`,
    '',
    `• 오늘 진행 흐름: ${exList}`,
    `• 수업 정렬·호흡 안정도: 평균 ${avgSymmetryScore}점`,
    '',
    '[잠들기 전 5분 기구 없는 홈 루틴]',
    '1. 벽 또는 매트에서 코로 4초 들숨 · 입으로 6초 날숨 5회',
    '2. 양 어깨를 아래로 길게 내리며 흉추 부드럽게 회전 좌우 4회',
    '',
    `다음 시간에는 '${nextClassFocusKo}' 흐름을 더 편안하게 이어가 보겠습니다. 오늘도 수고 많으셨어요!`,
  ].join('\n');
}
