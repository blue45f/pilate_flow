import { TRACK_D_AUTHORED_APPARATUS_A } from './trackDAuthoredApparatusEvidenceA';
import { TRACK_D_AUTHORED_APPARATUS_B } from './trackDAuthoredApparatusEvidenceB';
import { HONEST_DEFAULT_TRUTHFULNESS_FLAGS } from './trackAMatEvidence';
import type { EvidenceSourceCitation, MotionEvidenceReviewRecord } from './types';

type Phases = MotionEvidenceReviewRecord['phases'];
type Phase = Phases[keyof Phases];
type AuthoredPhase = Omit<Phase, 'phaseId' | 'supportPointsKo'> &
  Partial<Pick<Phase, 'supportPointsKo'>>;
type AuthoredMovementPhase = Omit<AuthoredPhase, 'breathingKo'>;
type AuthoredEndPhase = Omit<AuthoredPhase, keyof typeof SHARED_END_PHASE>;
type AuthoredMuscles = Omit<
  NonNullable<MotionEvidenceReviewRecord['muscles']>, keyof typeof SHARED_MUSCLE_SUPPORT
>;
export type AuthoredRecord = Omit<
  MotionEvidenceReviewRecord,
  'track' | 'exercise' | 'phases' | 'reviewedAtIso' | 'truthfulnessFlags' | 'muscles' |
  'sources' | 'commonCompensations' | 'discrepancyChecks' | 'discrepancyAudit'
> & {
  readonly supportPointsKo: Phase['supportPointsKo'];
  /** 동작별 호흡 안내는 준비·가동에서 공유하며 공통 원칙과 다를 때만 입력한다. */
  readonly movementBreathingCueKo?: string;
  readonly phases: {
    readonly start: AuthoredMovementPhase;
    readonly middle: AuthoredMovementPhase;
    readonly end: AuthoredEndPhase;
  };
  readonly muscles: AuthoredMuscles;
  readonly sources: readonly CitationReference[];
  readonly pelvisCorrectionKo: string;
  readonly audit: {
    readonly targetVisualAssetId: string;
    readonly targetPatternVariantIds?: readonly string[];
    readonly catalogFactKo: string;
    readonly illustrationFactKo: string;
    readonly illustrationInferenceKo: string;
    readonly unverifiedKo: string;
    readonly diagramTeamRecommendationsKo: readonly string[];
  };
  readonly illustrationComparison: {
    readonly catalogOrDraftStateKo: string;
    readonly evidenceStandardKo: string;
  };
};

function materialize({
  supportPointsKo, phases, muscles, sources, pelvisCorrectionKo, illustrationComparison, audit,
  movementBreathingCueKo = DEFAULT_MOVEMENT_BREATHING_CUE_KO, ...record
}: AuthoredRecord): MotionEvidenceReviewRecord {
  function withSupport(phaseId: keyof Phases): Phase {
    const phase = phaseId === 'end'
      ? { ...SHARED_END_PHASE, jointDirectionsKo: [...SHARED_END_PHASE.jointDirectionsKo], ...phases.end }
      : { ...phases[phaseId], breathingKo: `${MOVEMENT_BREATHING_LEAD_KO[phaseId]} (${movementBreathingCueKo}).` };
    return { ...phase, phaseId, supportPointsKo: [...(phase.supportPointsKo ?? supportPointsKo)] };
  }
  return {
    ...record,
    track: 'track-d-extended-apparatus',
    exercise: {
      id: record.exerciseId,
      nameKo: record.nameKo,
      nameEn: record.nameEn,
      apparatus: record.apparatus,
      bodyPosition: record.bodyPosition,
      spinalPlanes: [...record.spinalPlanes],
    },
    phases: { start: withSupport('start'), middle: withSupport('middle'), end: withSupport('end') },
    muscles: {
      ...muscles,
      synergistMusclesKo: [...SHARED_MUSCLE_SUPPORT.synergistMusclesKo],
      stabilizerMusclesKo: [...SHARED_MUSCLE_SUPPORT.stabilizerMusclesKo],
    },
    sources: sources.map(({ profile, ...citation }) => ({
      ...SOURCE_PROFILES[profile],
      ...citation,
      accessStatus: 'verified-in-repo-source-ledger',
      rightsPolicy: 'link-only-no-download',
    })),
    commonCompensations: [
      { ...SHOULDER_COMPENSATION },
      { ...PELVIS_COMPENSATION, cueCorrectionKo: pelvisCorrectionKo },
    ],
    discrepancyChecks: [
      { ...ILLUSTRATION_CHECK, ...illustrationComparison },
      { ...VERIFICATION_LIMIT_CHECK },
    ],
    discrepancyAudit: {
      targetVisualAssetId: audit.targetVisualAssetId,
      targetPatternVariantIds: [...(audit.targetPatternVariantIds ?? [])],
      facts: [
        { category: 'fact', targetId: record.exerciseId, summaryKo: audit.catalogFactKo },
        { category: 'fact', targetId: audit.targetVisualAssetId, summaryKo: audit.illustrationFactKo },
      ],
      inferences: [
        { category: 'inference', targetId: audit.targetVisualAssetId, summaryKo: audit.illustrationInferenceKo },
      ],
      unverifiedOrMismatched: [
        { category: 'unverified', targetId: record.exerciseId, summaryKo: audit.unverifiedKo },
      ],
      diagramTeamRecommendationsKo: audit.diagramTeamRecommendationsKo,
    },
    reviewedAtIso: '2026-11-08',
    truthfulnessFlags: HONEST_DEFAULT_TRUTHFULNESS_FLAGS,
  };
}

// 준비와 가동 문구를 한 동작별 지도 문구에 연결해 서로 엇갈리지 않도록 한다.
const DEFAULT_MOVEMENT_BREATHING_CUE_KO = "편안한 호흡을 이어가며 힘을 쓰는 구간의 호흡은 강사와 조정합니다.";
const MOVEMENT_BREATHING_LEAD_KO = {
  start: "코로 들쉬며(Inhale) 흉곽을 확장하고 축 신장(Axial Elongation)을 준비한다",
  middle: "힘을 쓰는 가동 정점 구간에서 호흡을 참지 않고 리듬에 맞춰 내쉬거나(Exhale) 조절 호흡을 이어간다",
} as const;

// 모든 D 트랙 동작에서 같은 복귀 원칙과 보조 근육 자료를 공통으로 사용한다.
const SHARED_END_PHASE = {
  "postureAndTransitionKo": "스프링 복원력이나 중력에 급격히 끌려가지 않도록 원심성(Eccentric) 브레이크를 유지하며 천천히 시작 정렬 자세로 감속 복귀한다.",
  "jointDirectionsKo": [
    "가동했던 관절과 척추 분절을 역순 또는 일정한 속도로 원심성 복귀",
    "복귀 마지막 구간까지 좌우 대칭과 골반·견갑대 중립 유지",
    "시작 자세의 안정된 지지 기반 회복"
  ],
  "breathingKo": "조절된 호흡(Inhale 또는 Exhale)으로 중심을 유지하며 시작 위치로 부드럽게 돌아온다."
} as const;

const SHARED_MUSCLE_SUPPORT = {
  "synergistMusclesKo": [
    "내복사근 및 외복사근",
    "다열근",
    "골반저근"
  ],
  "stabilizerMusclesKo": [
    "복횡근",
    "전거근 및 하부승모근(견갑대 안정화)",
    "심부경추굴곡근"
  ]
} as const;

// 출처의 URL과 검증 메모는 카탈로그에 두고, 동작마다 식별자와 제목을 작성한다.
const SOURCE_PROFILES = {
  "cuhPilatesTrunk": {
    "publisher": "Cambridge University Hospitals NHS Foundation Trust",
    "directUrl": "https://www.cuh.nhs.uk/patient-information/pilates-exercises-and-principles/",
    "sourceCategory": "nhs-hospital-leaflet",
    "accessNoteKo": "저장소 내 motionDraftSourceLedger.json 및 verifiedReferences.ts에 등록된 공개 병원 필라테스 리플릿으로 척추·골반 중립 및 호흡-사지 협응 원리 확인."
  },
  "merrithewReformerCircle": {
    "publisher": "Merrithew Official Educational Blog",
    "directUrl": "https://www.merrithew.com/blog/post/2022-09-23/exercise-of-the-month-warm-up-with-reformer-fitness-circle",
    "sourceCategory": "pilates-curriculum-reference",
    "accessNoteKo": "저장소 내 verifiedReferences.ts(sr-01, mv-13)에 등록된 공식 리포머 교육 페이지로 캐리지 스프링 저항 제어 및 정렬 주의점 확인."
  },
  "ouhBack": {
    "publisher": "Oxford University Hospitals NHS Foundation Trust",
    "directUrl": "https://www.ouh.nhs.uk/media/022n23fb/107625exercises.pdf",
    "sourceCategory": "nhs-hospital-leaflet",
    "accessNoteKo": "저장소 내 motionApparatusSourceLedger.json 및 motionDraftSourceLedger.json에 등록된 공개 병원 재활 자료로 테이블 지지면 위 척추·골반 안정화 원리 확인."
  },
  "merrithewCadillac": {
    "publisher": "Merrithew Official Educational Blog",
    "directUrl": "https://www.merrithew.com/blog/post/2023-09-07/exercise-of-the-month-thigh-stretch-on-the-cadillac",
    "sourceCategory": "pilates-curriculum-reference",
    "accessNoteKo": "저장소 내 verifiedReferences.ts(mv-11, mv-12)에 등록된 공식 캐딜락 교육 페이지로 바·스프링 장력 제어 및 몸통 정렬 주의점 확인."
  },
  "merrithewChair": {
    "publisher": "Merrithew Official Educational Blog",
    "directUrl": "https://www.merrithew.com/blog/post/2019-01-04/exercise-of-the-month-footwork-on-stability-chair",
    "sourceCategory": "pilates-curriculum-reference",
    "accessNoteKo": "저장소 내 verifiedReferences.ts(mv-01)에 등록된 공식 체어 교육 자료로 좌면·페달 지지 및 체간·어깨 안정화 원리 확인."
  },
  "cuhPilatesLeg": {
    "publisher": "Cambridge University Hospitals NHS Foundation Trust",
    "directUrl": "https://www.cuh.nhs.uk/patient-information/pilates-exercises-and-principles/",
    "sourceCategory": "nhs-hospital-leaflet",
    "accessNoteKo": "저장소 내 motionDraftSourceLedger.json에 등록된 공개 병원 필라테스 리플릿으로 골반·척추 중립 및 하지 정렬 원칙 확인."
  },
  "merrithewBarrel": {
    "publisher": "Merrithew Official Educational Blog",
    "directUrl": "https://www.merrithew.com/blog/post/2018-10-22/exercise-of-the-month-ladder-barrel-swan-dive",
    "sourceCategory": "pilates-curriculum-reference",
    "accessNoteKo": "저장소 내 verifiedReferences.ts(mv-04)에 등록된 공식 래더 바렐 교육 자료로 바렐 곡면·래더 가로대 지지 및 척추 분절·신전 원리 확인."
  },
  "nhsHip": {
    "publisher": "NHS inform (Scottish National Health Information Service)",
    "directUrl": "https://www.nhsinform.scot/illnesses-and-conditions/muscle-bone-and-joints/exercises/exercises-for-hip-problems/",
    "sourceCategory": "public-health-institution",
    "accessNoteKo": "저장소 내 motionApparatusSourceLedger.json에 등록된 공공 보건 가이드로 고정 지지대 활용 시 골반·척추 중립 유지 및 사지 조절 원리 확인."
  },
  "bucksKneeRehab": {
    "publisher": "Buckinghamshire Healthcare NHS Trust",
    "directUrl": "https://www.buckshealthcare.nhs.uk/wp-content/uploads/2020/11/physiotherapy-exercises-after-a-total-knee-replacement.pdf",
    "sourceCategory": "nhs-hospital-leaflet",
    "accessNoteKo": "저장소 내 motionApparatusSourceLedger.json 및 publicReferences.ts에 등록된 하지 폐쇄사슬 정렬 및 신전·굴곡 감속 제어 공개 병원 교육 자료."
  },
  "merrithewReformerThigh": {
    "publisher": "Merrithew Official Educational Blog",
    "directUrl": "https://www.merrithew.com/blog/post/2023-07-06/exercise-of-the-month-thigh-stretch-on-the-reformer",
    "sourceCategory": "pilates-curriculum-reference",
    "accessNoteKo": "저장소 내 verifiedReferences.ts(sr-01, mv-13)에 등록된 공식 리포머 교육 페이지로 캐리지 스프링 저항 제어 및 정렬 주의점 확인."
  }
} as const satisfies Record<string, Omit<EvidenceSourceCitation, 'sourceId' | 'title' | 'accessStatus' | 'rightsPolicy'>>;

type CitationReference = Pick<EvidenceSourceCitation, 'sourceId' | 'title'> & {
  readonly profile: keyof typeof SOURCE_PROFILES;
};

const SHOULDER_COMPENSATION = {
  "compensationKo": "기구 저항이나 사지 무게를 이기려다 어깨가 귀 쪽으로 솟거나 목 앞쪽이 과긴장됨",
  "biomechanicalCauseKo": "심부 코어 및 하부 승모근·전거근 지지 부족을 상부 승모근과 흉쇄유돌근으로 보상함",
  "cueCorrectionKo": "쇄골을 넓게 열고 날개뼈 아래 끝을 뒷주머니 방향으로 부드럽게 끌어내린 뒤 움직임을 시작하도록 큐잉한다."
} as const;

const PELVIS_COMPENSATION = {
  "compensationKo": "가동 정점 또는 복귀 구간에서 허리가 과하게 꺾이거나 골반이 좌우로 흔들림",
  "biomechanicalCauseKo": "복횡근·둔근 안정화 범위를 넘어선 과도한 가동범위 시도 또는 스프링 통제력 상실"
} as const;

const ILLUSTRATION_CHECK = {
  "aspect": "2D 도해 아키타입과 실제 기구 세부 동작 간의 표현 범위",
  "conservativeResolutionKo": "2D 도해는 3단계 핵심 관절 방향과 고정 지지점을 확인하는 개략도로만 활용하고 세부 세팅과 안전 수칙은 본문 큐를 우선한다."
} as const;

const VERIFICATION_LIMIT_CHECK = {
  "aspect": "전문가 해부학·임상 감수 및 정식 3D 지원 여부",
  "catalogOrDraftStateKo": "카탈로그 계획 노트 및 2D 도해는 자체 제작된 교육용 참고 자료 상태이다.",
  "evidenceStandardKo": "외부 물리치료·필라테스 전문가의 정식 모션 감수나 실측 생체역학 데이터 검증은 완료되지 않았다.",
  "conservativeResolutionKo": "truthfulnessFlags의 모든 ready/verified 플래그를 false로 유지하고 한계를 투명하게 고지한다."
} as const;



export const TRACK_D_EXTENDED_APPARATUS_EVIDENCE_RECORDS: readonly MotionEvidenceReviewRecord[] =
  [...TRACK_D_AUTHORED_APPARATUS_A, ...TRACK_D_AUTHORED_APPARATUS_B].map(materialize);
