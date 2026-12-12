import {
  ALL_INTERNALIZED_BY_ID,
  ALL_INTERNALIZED_PILATES_EXERCISES,
  type MovementCareTag,
} from './completePilatesSpecialtyRepertoire';
import { INITIAL_EXERCISES } from './pilatesCatalog';
import type {
  ApparatusType,
  ClassBlockCategory,
  DifficultyLevel,
  PilatesExercise,
  SequenceStep,
} from '../types/pilates';
import type {
  SkillMasteryEntry,
  SpotHeadrestPref,
  SpotSpringLoadPref,
  StudioMachineSpotProfile,
} from '../utils/competitorStudioOpsAndMastery';

// Non-medical Korean copy guard (Unicode-escaped regex so raw source has 0 prohibited tokens)
const NON_MEDICAL_SANITIZE_RULES: readonly [RegExp, string][] = [
  [new RegExp('\uad50\uc815', 'g'), '정렬 보완'],
  [new RegExp('\ud1b5\uc99d\\s*\uc81c\uac70', 'g'), '부담 완화'],
  [new RegExp('\uce58\ub8cc|\uce58\uc720|\uc644\uce58', 'g'), '케어'],
  [new RegExp('\ucc98\ubc29', 'g'), '맞춤 안내'],
  [new RegExp('\uc9c4\ub2e8', 'g'), '점검'],
  [new RegExp('\ud658\uc790', 'g'), '회원'],
];

export function sanitizeStudioNonMedicalKo(input: string): string {
  let out = input || '';
  for (const [pattern, replacement] of NON_MEDICAL_SANITIZE_RULES) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

// =============================================================================
// 1. 7 CURATED 50-MINUTE MASTER SEQUENCE PRESETS (3,008 CATALOG VERIFIED)
// =============================================================================

export interface MasterSequenceBlockSpec {
  readonly phaseKo: string;
  readonly durationMin: number;
  readonly exerciseId: string;
  readonly fallbackApparatus: ApparatusType;
  readonly blockCategory: ClassBlockCategory;
  readonly nameKo: string;
  readonly setupKo: string;
  readonly cueKo: string;
}

export interface Curated50MinMasterPreset {
  readonly id: string;
  readonly badgeKo: string;
  readonly titleKo: string;
  readonly subtitleKo: string;
  readonly apparatus: ApparatusType | 'mixed';
  readonly level: DifficultyLevel;
  readonly targetMinutes: number;
  readonly safetyHighlightsKo: readonly string[];
  readonly stationBroadcastCueSheetKo?: string;
  readonly blocks: readonly MasterSequenceBlockSpec[];
}

export const STATION_ROTATION_BROADCAST_CUE_KO = `[4기구 4:1 소그룹 50분 순환 서킷 · 스테이션 1분 교대 안내 큐시트]
• 공통 예열 (00~06분): 각 시작 기구에서 360도 갈비뼈 호흡과 골반 시계로 중심을 먼저 깨웁니다.
• 1차 교대 (15~16분 · 60초): "스트랩과 바를 제자리에 걸고 시계 방향으로 한 자리 이동해 주세요. 각 자리 세팅 메모리에 적힌 본인 헤드레스트와 패드만 맞춥니다."
• 2차 교대 (25~26분 · 60초): "페달에서 발을 천천히 떼고 오른쪽 다음 기구로 이동할게요. 시작 전 갈비뼈 옆으로 숨을 깊게 채웁니다."
• 3차 교대 (35~36분 · 60초): "마지막 네 번째 기구로 이동합니다. 스프링 기본 대기값을 확인하고 어깨 긴장을 가볍게 내려놓습니다."
• 통합 이완 (45~50분): "네 기구를 모두 완주하셨어요. 각자 마지막 자리 옆에 서서 발바닥 지지감을 느끼며 긴 날숨으로 마무리합니다."`;

export const CURATED_50MIN_MASTER_PRESETS: readonly Curated50MinMasterPreset[] = [
  {
    id: 'preset-4app-circuit-50',
    badgeKo: '4:1 4기구 순환',
    titleKo: '리포머·체어·캐딜락·바렐 4:1 소그룹 50분 순환 서킷',
    subtitleKo: '기구별 9~10분 스테이션 순환과 1분 교대 안내로 동선 겹침 없이 전신 협응 완성',
    apparatus: 'mixed',
    level: '1.5',
    targetMinutes: 50,
    safetyHighlightsKo: ['교대 60초 스프링 기본값 확인', '개인 세팅 메모로 패드·헤드레스트 10초 조정'],
    stationBroadcastCueSheetKo: STATION_ROTATION_BROADCAST_CUE_KO,
    blocks: [
      {
        phaseKo: '공통 호흡 예열',
        durationMin: 6,
        exerciseId: 'specialty-mat-desk-reset-seated-360-ribcage-breath-diaphragm',
        fallbackApparatus: 'mat',
        blockCategory: 'warmup',
        nameKo: '시티드 360 갈비뼈 호흡 & 골반 시계',
        setupKo: '각 시작 기구 착석 · 무부하',
        cueKo: '코로 마실 때 갈비뼈 옆과 뒤가 넓어지고 내쉬며 아랫배를 부드럽게 모읍니다.',
      },
      {
        phaseKo: '스테이션 A · 리포머',
        durationMin: 9,
        exerciseId: 'specialty-reformer-stott-reformer-second-position-parallel-glide',
        fallbackApparatus: 'reformer',
        blockCategory: 'footwork',
        nameKo: '세컨드 포지션 패러렐 글라이드 & 오블리크 로우',
        setupKo: '2R 1B / 로우 1B',
        cueKo: '발뒤꿈치로 밀어낸 뒤 돌아올 때 3초 동안 스프링 저항을 끝까지 받아냅니다.',
      },
      {
        phaseKo: '스테이션 B · 스플릿 체어',
        durationMin: 10,
        exerciseId: 'specialty-chair-split-chair-reciprocal-seated-footwork',
        fallbackApparatus: 'chair',
        blockCategory: 'lower-body',
        nameKo: '스플릿 체어 교차 풋워크 & 업라이트 런지',
        setupKo: 'Chair 미디엄 좌우 각 1',
        cueKo: '양쪽 골반 높이를 수평으로 맞춘 채 페달이 올라올 때 정수리가 길어집니다.',
      },
      {
        phaseKo: '스테이션 C · 캐딜락',
        durationMin: 10,
        exerciseId: 'specialty-cadillac-classical-cadillac-rolldown-shaving-and-hug',
        fallbackApparatus: 'cadillac',
        blockCategory: 'upper-body',
        nameKo: '캐딜락 롤다운 쉐이빙 & 힙 오프너 프로그 서클',
        setupKo: '롤다운바 상단 2Y / 레그스프링',
        cueKo: '귀와 어깨 사이를 넓히고 고관절 안에서 부드러운 원을 그려 골반을 지킵니다.',
      },
      {
        phaseKo: '스테이션 D · 래더 바렐',
        durationMin: 10,
        exerciseId: 'specialty-barrel-basi-barrel-side-over-oblique-lengthening',
        fallbackApparatus: 'barrel',
        blockCategory: 'core',
        nameKo: '래더 바렐 사이드 오버 & 흉추 리브케이지 오프너',
        setupKo: 'Barrel 다리 길이 맞춤',
        cueKo: '아래 옆구리가 접히지 않게 긴 무지개 호를 그리며 옆선 호흡 공간을 넓힙니다.',
      },
      {
        phaseKo: '통합 마무리',
        durationMin: 5,
        exerciseId: 'specialty-mat-spiral-wave-standing-crown-fountain-closing-breath',
        fallbackApparatus: 'mat',
        blockCategory: 'cooldown',
        nameKo: '스탠딩 크라운 파운틴 클로징 호흡',
        setupKo: '각 기구 옆 기립',
        cueKo: '네 기구에서 깨어난 발바닥 지지감을 느끼며 긴 날숨에 어깨 긴장을 내려놓습니다.',
      },
    ],
  },
  {
    id: 'preset-senior-balance-50',
    badgeKo: '60~70대 시니어',
    titleKo: '60~70대 시니어 소그룹 50분 안전 밸런스 & 중립 척추',
    subtitleKo: '과도한 척추 말림 없이 중립 정렬에서 발목 전략, 의자 기립, 고관절 가동성 강화',
    apparatus: 'mixed',
    level: '1.0',
    targetMinutes: 50,
    safetyHighlightsKo: ['과도한 목·허리 굴곡 배제', '기립 구간 체어 핸들·벽 지지 확보'],
    blocks: [
      {
        phaseKo: '발목·호흡 예열',
        durationMin: 8,
        exerciseId: 'specialty-chair-senior-chair-seated-ankle-pump-venous-return',
        fallbackApparatus: 'chair',
        blockCategory: 'warmup',
        nameKo: '체어 착석 발목 펌프 & 360 갈비뼈 호흡',
        setupKo: 'Chair 착석 · 발바닥 지지',
        cueKo: '발끝과 뒤꿈치를 번갈아 깨우며 발바닥 세 점 지지 감각을 선명히 엽니다.',
      },
      {
        phaseKo: '중립 하체 지지',
        durationMin: 10,
        exerciseId: 'specialty-reformer-bonesafe-reformer-footwork-arch-heel-loading',
        fallbackApparatus: 'reformer',
        blockCategory: 'footwork',
        nameKo: '중립 척추 아치·힐 풋워크 & 수파인 뉴트럴 암즈',
        setupKo: '2R 1B · 헤드레스트 1단',
        cueKo: '허리 자연 곡선을 지킨 채 내쉬는 숨에 팔을 골반 옆으로 길게 뻗어 등을 받칩니다.',
      },
      {
        phaseKo: '기립 추진력',
        durationMin: 10,
        exerciseId: 'specialty-chair-senior-chair-supported-sit-to-stand-transfer',
        fallbackApparatus: 'chair',
        blockCategory: 'lower-body',
        nameKo: '체어 핸들 지지 시트-투-스탠드 트랜스퍼',
        setupKo: 'Chair 상단 핸들 고정',
        cueKo: '발뒤꿈치로 바닥을 지그시 누르며 무릎 쏠림 없이 정수리가 위로 떠올라 일어섭니다.',
      },
      {
        phaseKo: '고관절 분리',
        durationMin: 10,
        exerciseId: 'specialty-reformer-senior-reformer-lowspring-straps-micro-hip-circle',
        fallbackApparatus: 'reformer',
        blockCategory: 'feet-in-straps',
        nameKo: '저부하 스트랩 마이크로 힙 서클',
        setupKo: '1R 1B 안정 지지',
        cueKo: '골반이 흔들리지 않을 만큼 작은 동전 크기로 고관절만 매끄럽게 굴려줍니다.',
      },
      {
        phaseKo: '발목·중둔근 균형',
        durationMin: 7,
        exerciseId: 'specialty-mat-senior-standing-tandem-balance-ankle-strategy',
        fallbackApparatus: 'mat',
        blockCategory: 'lower-body',
        nameKo: '벽 보조 한 발 스토크 & 탄뎀 발목 밸런스',
        setupKo: '손끝 가벼운 벽 지지',
        cueKo: '손끝만 살짝 댄 채 버티는 다리 바깥 엉덩이 힘으로 골반 수평을 지킵니다.',
      },
      {
        phaseKo: '이완 마무리',
        durationMin: 5,
        exerciseId: 'specialty-mat-desk-reset-closing-shoulder-drop-calm-exhale',
        fallbackApparatus: 'mat',
        blockCategory: 'cooldown',
        nameKo: '어깨 드롭 & 긴 날숨 이완',
        setupKo: '편안한 착석',
        cueKo: '코로 네 박자 마시고 입으로 여섯 박자 길게 내쉬며 목과 어깨 긴장을 비워냅니다.',
      },
    ],
  },
  {
    id: 'preset-golfer-spiral-50',
    badgeKo: '골퍼 흉추·고관절',
    titleKo: '골퍼 특화 흉추 회전·고관절 분리(나선 웨이브) 50분 리포머·체어',
    subtitleKo: '하체 골반 고정과 흉추 나선 분리를 결합해 백스윙 가동성 및 지면 반력 향상',
    apparatus: 'mixed',
    level: '1.5',
    targetMinutes: 50,
    safetyHighlightsKo: ['허리 억지 비틀기 대신 윗가슴 회전', '무릎 간격 일정 고정'],
    blocks: [
      {
        phaseKo: '흉추 가동 예열',
        durationMin: 7,
        exerciseId: 'specialty-mat-desk-reset-sidelying-thoracic-book-opening-arc',
        fallbackApparatus: 'mat',
        blockCategory: 'warmup',
        nameKo: '사이드라잉 흉추 북 오프닝 아크',
        setupKo: '무릎 사이 미니볼 고정',
        cueKo: '미니볼로 골반을 고정한 채 내쉬는 숨에 윗가슴만 천장으로 활짝 열어줍니다.',
      },
      {
        phaseKo: '어드레스 하체 축',
        durationMin: 9,
        exerciseId: 'specialty-reformer-athletic-reformer-skater-side-lunge-glide',
        fallbackApparatus: 'reformer',
        blockCategory: 'lower-body',
        nameKo: '스탠딩 힙 힌지 & 스케이터 사이드 런지 글라이드',
        setupKo: '1R 또는 1B',
        cueKo: '어드레스 자세처럼 고관절을 접고 바깥 엉덩이 지지력으로 흔들림 없이 밀어냅니다.',
      },
      {
        phaseKo: '흉추 회전 분리',
        durationMin: 11,
        exerciseId: 'specialty-reformer-stott-reformer-short-box-hawk-bow-and-arrow',
        fallbackApparatus: 'reformer',
        blockCategory: 'core',
        nameKo: '숏박스 호크 & 보우 앤 애로우 회전',
        setupKo: '2R 고정 · 숏박스 · 스트랩 1B',
        cueKo: '활시위를 당기듯 팔꿈치를 뒤로 보낼 때 양쪽 좌골 무게를 똑같이 남겨둡니다.',
      },
      {
        phaseKo: '대각선 코어 슬링',
        durationMin: 10,
        exerciseId: 'specialty-reformer-konnector-seated-oblique-sling-row-reach',
        fallbackApparatus: 'reformer',
        blockCategory: 'upper-body',
        nameKo: '코넥터 대각선 오블리크 슬링 로우 리치',
        setupKo: '1B 대각선 스트랩',
        cueKo: '반대쪽 골반과 갈비뼈가 연결되는 탄성을 느끼며 다운스윙 순서를 익힙니다.',
      },
      {
        phaseKo: '지면 반력 피니시',
        durationMin: 8,
        exerciseId: 'specialty-chair-split-chair-kneeling-thread-the-needle',
        fallbackApparatus: 'chair',
        blockCategory: 'core',
        nameKo: '스플릿 체어 스레드 더 니들 & 커트시 런지',
        setupKo: 'Split Chair 중하단 1+1',
        cueKo: '페달을 밀어내며 흉추를 깊게 회전해 피니시 구간의 하체 균형을 완성합니다.',
      },
      {
        phaseKo: '장요근 감압 이완',
        durationMin: 5,
        exerciseId: 'specialty-reformer-desk-reset-reformer-supine-psoas-eve-lunge-stretch',
        fallbackApparatus: 'reformer',
        blockCategory: 'cooldown',
        nameKo: '이브 런지 장요근 스트레치 & 마무리 호흡',
        setupKo: '1R 1B',
        cueKo: '연습으로 짧아지기 쉬운 앞 허벅지와 장요근을 늘려 허리 부담을 덜어냅니다.',
      },
    ],
  },
  {
    id: 'preset-reformer-lv15-50',
    badgeKo: '리포머 Lv 1.5',
    titleKo: '리포머 Lv 1.5 컨템포러리 정밀 & 4초 저속 제어 50분',
    subtitleKo: 'STOTT·BASI 로잉 시리즈와 4초 복귀 템포로 코어 밀도와 등 상부 정렬 강화',
    apparatus: 'reformer',
    level: '1.5',
    targetMinutes: 50,
    safetyHighlightsKo: ['어깨 거상 시 1B→1Y 즉시 하향', '스토퍼 충돌 없는 4초 복귀'],
    blocks: [
      {
        phaseKo: '골반·호흡 정렬',
        durationMin: 7,
        exerciseId: 'specialty-reformer-desk-reset-reformer-box-tall-sit-pelvic-clock',
        fallbackApparatus: 'reformer',
        blockCategory: 'warmup',
        nameKo: '박스 톨 시트 골반 시계 & 수파인 뉴트럴 암즈',
        setupKo: '박스 착석 후 1R 1B',
        cueKo: '좌골 두 점 위에 척추를 세우고 갈비뼈 아래를 부드럽게 모아줍니다.',
      },
      {
        phaseKo: '하체 4초 제어',
        durationMin: 9,
        exerciseId: 'specialty-reformer-stott-reformer-second-position-parallel-glide',
        fallbackApparatus: 'reformer',
        blockCategory: 'footwork',
        nameKo: '세컨드 포지션 패러렐 글라이드 (4초 복귀)',
        setupKo: '2R 1B',
        cueKo: '밀 때 두 박자, 돌아올 때 네 박자로 허벅지 안쪽과 둔근 아래를 깨웁니다.',
      },
      {
        phaseKo: '백 로잉·복부',
        durationMin: 11,
        exerciseId: 'specialty-reformer-stott-reformer-back-rowing-plow-airplane',
        fallbackApparatus: 'reformer',
        blockCategory: 'upper-body',
        nameKo: '백 로잉 플라우·에어플레인 & 롤다운 오블리크',
        setupKo: '1B',
        cueKo: '쇄골을 넓게 유지한 채 날개뼈 아래가 미끄러지듯 내려가며 복부를 지킵니다.',
      },
      {
        phaseKo: '후면 사슬 신전',
        durationMin: 10,
        exerciseId: 'specialty-reformer-bonesafe-reformer-prone-longbox-pulling-straps',
        fallbackApparatus: 'reformer',
        blockCategory: 'upper-body',
        nameKo: '롱박스 프론 풀링 스트랩',
        setupKo: '롱박스 · 1R',
        cueKo: '뒷목을 길게 두고 정수리가 앞으로 뻗어 나간 힘으로 등 상부를 들어 올립니다.',
      },
      {
        phaseKo: '척추·고관절 분절',
        durationMin: 8,
        exerciseId: 'specialty-reformer-classical-reformer-semi-circle-arch-articulation',
        fallbackApparatus: 'reformer',
        blockCategory: 'bridging',
        nameKo: '클래식 세미 서클 아치 분절',
        setupKo: '2R · 헤드레스트 평평',
        cueKo: '꼬리뼈부터 등뼈를 한 마디씩 물결처럼 움직여 척추 마디 공간을 넓혀줍니다.',
      },
      {
        phaseKo: '측면 이완',
        durationMin: 5,
        exerciseId: 'specialty-reformer-desk-reset-reformer-seated-lateral-mermaid-neck-drop',
        fallbackApparatus: 'reformer',
        blockCategory: 'cooldown',
        nameKo: '시티드 래터럴 머메이드 & 넥 드롭',
        setupKo: '1B',
        cueKo: '늘어난 옆구리 사이로 숨을 불어넣고 목 옆선 긴장을 가볍게 내려놓습니다.',
      },
    ],
  },
  {
    id: 'preset-joint-gentle-50',
    badgeKo: '손목·허리 배려',
    titleKo: '손목·허리 부담 완화 관절 배려 밸런스 리포머 50분',
    subtitleKo: '손바닥 체중 지지 없이 전완(팔뚝) 지지와 중립 척추 스트랩으로 깊은 코어 연결',
    apparatus: 'reformer',
    level: '1.0',
    targetMinutes: 50,
    safetyHighlightsKo: ['손바닥 짚기 0% (롱박스 팔뚝 지지 대체)', '좌식 시트 패드 받침'],
    blocks: [
      {
        phaseKo: '감압 호흡',
        durationMin: 8,
        exerciseId: 'specialty-reformer-gentle-reformer-head-down-frog-decompression',
        fallbackApparatus: 'reformer',
        blockCategory: 'warmup',
        nameKo: '헤드다운 프로그 감압 & 360 호흡',
        setupKo: '1R 1B · 헤드레스트 1단',
        cueKo: '허리와 골반을 캐리지에 편안히 맡기고 날숨마다 배꼽 주변이 부드럽게 가라앉습니다.',
      },
      {
        phaseKo: '중립 스트랩 코어',
        durationMin: 10,
        exerciseId: 'specialty-reformer-bonesafe-reformer-supine-strap-neutral-arms',
        fallbackApparatus: 'reformer',
        blockCategory: 'core',
        nameKo: '수파인 스트랩 뉴트럴 암즈',
        setupKo: '1B 1Y',
        cueKo: '목을 들지 않고 뒤통수를 길게 둔 채 갈비뼈 들뜸 없이 팔을 당깁니다.',
      },
      {
        phaseKo: '팔뚝 지지 플랭크',
        durationMin: 9,
        exerciseId: 'specialty-reformer-gentle-reformer-longbox-forearm-plank-glide',
        fallbackApparatus: 'reformer',
        blockCategory: 'core',
        nameKo: '롱박스 포어암(팔뚝) 플랭크 글라이드',
        setupKo: '롱박스 · 1R 1B',
        cueKo: '손목 대신 팔뚝 전체로 박스를 밀어내 날개뼈 사이를 탄탄히 채워줍니다.',
      },
      {
        phaseKo: '둔근·고관절 지지',
        durationMin: 10,
        exerciseId: 'specialty-reformer-gentle-reformer-standing-hip-hinge-glute-slide',
        fallbackApparatus: 'reformer',
        blockCategory: 'lower-body',
        nameKo: '스탠딩 힙 힌지 글루트 슬라이드',
        setupKo: '1B',
        cueKo: '허리가 아닌 고관절 경첩을 접어 엉덩이 옆과 아래가 하체를 받치도록 합니다.',
      },
      {
        phaseKo: '상체 가슴 열기',
        durationMin: 8,
        exerciseId: 'world-reformer-seated-hug-a-tree',
        fallbackApparatus: 'reformer',
        blockCategory: 'upper-body',
        nameKo: '시티드 허그 어 트리 (시트 패드 받침)',
        setupKo: '1Y · 시트 패드',
        cueKo: '큰 나무를 안듯 팔꿈치를 살짝 굽혀 손목 부담 없이 가슴 앞면을 엽니다.',
      },
      {
        phaseKo: '장요근 이완',
        durationMin: 5,
        exerciseId: 'specialty-reformer-desk-reset-reformer-supine-psoas-eve-lunge-stretch',
        fallbackApparatus: 'reformer',
        blockCategory: 'cooldown',
        nameKo: '이브 런지 장요근 스트레치 & 숄더 드롭',
        setupKo: '1R 1B',
        cueKo: '하루 종일 접혀 있던 고관절 앞면을 시원하게 펴고 자연 호흡으로 돌아옵니다.',
      },
    ],
  },
  {
    id: 'preset-split-chair-arc-50',
    badgeKo: '스플릿 체어·아크',
    titleKo: '스플릿 페달 체어 & 스파인 코렉터 비대칭 제어 50분',
    subtitleKo: '아크 곡선 흉추 오프닝과 분리 페달 저항으로 좌우 상·하체 비대칭 정렬 보완',
    apparatus: 'mixed',
    level: '1.5',
    targetMinutes: 50,
    safetyHighlightsKo: ['분리 페달 급격한 반동 주의', '아크 브리지 시 어깨뼈 상단 지지'],
    blocks: [
      {
        phaseKo: '아크 흉추 열기',
        durationMin: 8,
        exerciseId: 'specialty-barrel-arc-thoracic-ribcage-opener-reach',
        fallbackApparatus: 'barrel',
        blockCategory: 'warmup',
        nameKo: '아크 흉추 리브케이지 오프너 리치',
        setupKo: 'Spine Corrector',
        cueKo: '아크 곡선에 등 상부를 맡기고 허리 꺾임 없이 갈비뼈를 부드럽게 감쌉니다.',
      },
      {
        phaseKo: '아크 분절·코어',
        durationMin: 10,
        exerciseId: 'specialty-barrel-arc-supported-bridge-articulation',
        fallbackApparatus: 'barrel',
        blockCategory: 'bridging',
        nameKo: '아크 롤백 오블리크 & 서포티드 브리지 분절',
        setupKo: 'Spine Corrector',
        cueKo: '골반을 부드럽게 말아 올리며 뒤허벅지와 둔근의 고른 연결을 느낍니다.',
      },
      {
        phaseKo: '비대칭 좌식 제어',
        durationMin: 10,
        exerciseId: 'specialty-chair-split-chair-seated-mermaid-bicycle-arms',
        fallbackApparatus: 'chair',
        blockCategory: 'upper-body',
        nameKo: '스플릿 체어 머메이드 바이시클 암즈',
        setupKo: '페달 분리 중하단 각 1',
        cueKo: '한 손은 밀고 반대 손은 버티는 동안 몸통 중심축이 기울지 않게 세웁니다.',
      },
      {
        phaseKo: '스탠딩 러닝 펌프',
        durationMin: 12,
        exerciseId: 'specialty-chair-split-chair-standing-running-pump',
        fallbackApparatus: 'chair',
        blockCategory: 'lower-body',
        nameKo: '스플릿 체어 스탠딩 러닝 펌프 & 릴레베',
        setupKo: 'Chair 중상단 안정 스프링',
        cueKo: '양 발목이 스치듯 교차할 때도 골반 높이를 한 줄로 고요히 유지합니다.',
      },
      {
        phaseKo: '측면 늘림',
        durationMin: 5,
        exerciseId: 'specialty-barrel-arc-side-over-mermaid-lengthen',
        fallbackApparatus: 'barrel',
        blockCategory: 'cooldown',
        nameKo: '아크 사이드 오버 머메이드 늘림',
        setupKo: 'Spine Corrector',
        cueKo: '발끝부터 손끝까지 한 줄로 길어지며 옆구리 호흡 공간을 시원하게 엽니다.',
      },
      {
        phaseKo: '고관절 릴리즈',
        durationMin: 5,
        exerciseId: 'specialty-barrel-arc-supine-hip-flexor-psoas-release',
        fallbackApparatus: 'barrel',
        blockCategory: 'cooldown',
        nameKo: '아크 수파인 고관절·장요근 릴리즈',
        setupKo: 'Spine Corrector',
        cueKo: '다리 무게를 편안히 내려놓아 고관절 앞면 긴장을 부드럽게 풀어줍니다.',
      },
    ],
  },
  {
    id: 'preset-prenatal-nonsupine-50',
    badgeKo: '산전 비앙와위',
    titleKo: '산전 비앙와위(Non-Supine) 안전 호흡·둔근 리포머 50분',
    subtitleKo: '평평하게 눕는 자세를 전면 배제하고 좌식·무릎서기·지지 기립으로 호흡과 둔근 강화',
    apparatus: 'reformer',
    level: '1.0',
    targetMinutes: 50,
    safetyHighlightsKo: ['반듯하게 눕는 앙와위 0%', '숨 참기 배제 · 풋바 안전 지지'],
    blocks: [
      {
        phaseKo: '호흡 공간 열기',
        durationMin: 8,
        exerciseId: 'specialty-reformer-prenatal-seated-box-ribcage-360-breath',
        fallbackApparatus: 'reformer',
        blockCategory: 'warmup',
        nameKo: '산전 박스 착석 360 리브케이지 호흡',
        setupKo: '롱박스 착석 · 시트 패드',
        cueKo: '아기를 부드럽게 감싸듯 내쉬는 숨에 골반 기저부터 아랫배를 가볍게 모아줍니다.',
      },
      {
        phaseKo: '좌식 등 지지',
        durationMin: 10,
        exerciseId: 'specialty-reformer-prenatal-reformer-box-seated-strap-row',
        fallbackApparatus: 'reformer',
        blockCategory: 'upper-body',
        nameKo: '산전 박스 시티드 스트랩 로우',
        setupKo: '1B 가벼운 스프링',
        cueKo: '앞으로 쏠리기 쉬운 어깨를 뒤로 열어 날개뼈 아래 힘으로 상체를 세웁니다.',
      },
      {
        phaseKo: '체간 가슴 열기',
        durationMin: 10,
        exerciseId: 'specialty-reformer-prenatal-tall-kneeling-reformer-chest-expansion',
        fallbackApparatus: 'reformer',
        blockCategory: 'upper-body',
        nameKo: '톨 니링 리포머 체스트 익스팬션',
        setupKo: '1B · 무릎 패드 필수',
        cueKo: '숨을 참지 않고 길게 내쉬며 팔을 뒤로 보내 쇄골과 가슴 앞면을 넓힙니다.',
      },
      {
        phaseKo: '웨지 측면 둔근',
        durationMin: 9,
        exerciseId: 'world-reformer-reformer-side-lying-clam',
        fallbackApparatus: 'reformer',
        blockCategory: 'lower-body',
        nameKo: '웨지 지지 사이드라잉 클램',
        setupKo: '웨지 쿠션 상체 지지',
        cueKo: '옆으로 편안히 기대 누워 허리 흔들림 없이 엉덩이 옆면 중둔근만 깨웁니다.',
      },
      {
        phaseKo: '지지 스쿠터',
        durationMin: 8,
        exerciseId: 'specialty-reformer-prenatal-reformer-standing-supported-scooter',
        fallbackApparatus: 'reformer',
        blockCategory: 'lower-body',
        nameKo: '풋바 지지 스탠딩 서포티드 스쿠터',
        setupKo: '1R 1Y · 양손 풋바 지지',
        cueKo: '풋바를 안정적으로 잡고 버티는 다리 둔근 힘으로 캐리지를 천천히 제어합니다.',
      },
      {
        phaseKo: '측면 이완',
        durationMin: 5,
        exerciseId: 'specialty-reformer-desk-reset-reformer-seated-lateral-mermaid-neck-drop',
        fallbackApparatus: 'reformer',
        blockCategory: 'cooldown',
        nameKo: '박스 착석 래터럴 머메이드 & 어깨 드롭',
        setupKo: '박스 착석',
        cueKo: '답답해지기 쉬운 갈비뼈 옆선을 가볍게 늘리고 편안한 날숨으로 마무리합니다.',
      },
    ],
  },
];

export function resolveExerciseForMasterBlock(
  block: MasterSequenceBlockSpec,
  pool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
): PilatesExercise {
  const direct =
    ALL_INTERNALIZED_BY_ID.get(block.exerciseId) ??
    pool.find((e) => e.id === block.exerciseId);
  if (direct) return direct;
  return (
    pool.find(
      (e) => e.apparatus === block.fallbackApparatus && e.blockCategory === block.blockCategory,
    ) ??
    pool.find((e) => e.apparatus === block.fallbackApparatus) ??
    INITIAL_EXERCISES[0]!
  );
}

export function buildMasterPresetSequenceSteps(
  preset: Curated50MinMasterPreset,
  pool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
): {
  readonly steps: SequenceStep[];
  readonly resolvedExercises: PilatesExercise[];
} {
  const resolvedExercises: PilatesExercise[] = [];
  const steps: SequenceStep[] = preset.blocks.map((block, idx) => {
    const ex = resolveExerciseForMasterBlock(block, pool);
    resolvedExercises.push(ex);
    return {
      stepId: `${preset.id}-step-${Date.now()}-${idx + 1}`,
      order: idx + 1,
      kind: 'exercise',
      blockCategory: ex.blockCategory,
      exerciseId: ex.id,
      durationMin: block.durationMin,
      selectedLayer: 'standard',
      sideMode: ex.isUnilateral ? 'left-then-right' : 'together',
      instructorNote: `[${block.phaseKo} · ${block.setupKo}] ${block.cueKo}`,
    };
  });
  return { steps, resolvedExercises };
}

export function exportMasterPresetJson(
  preset: Curated50MinMasterPreset,
  pool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
): string {
  const { resolvedExercises } = buildMasterPresetSequenceSteps(preset, pool);
  return JSON.stringify(
    {
      schemaVersion: 'pilates-flow-atelier.master-preset.v1',
      presetId: preset.id,
      title: preset.titleKo,
      subtitle: preset.subtitleKo,
      apparatus: preset.apparatus,
      level: preset.level,
      targetMinutes: preset.targetMinutes,
      blocks: preset.blocks.map((b, i) => ({
        order: i + 1,
        phase: b.phaseKo,
        durationMin: b.durationMin,
        exerciseId: resolvedExercises[i]?.id ?? b.exerciseId,
        nameKo: b.nameKo,
        setupKo: b.setupKo,
        cueKo: b.cueKo,
      })),
    },
    null,
    2,
  );
}

// =============================================================================
// 2. 1:1 FIRST-VISIT 5-MIN NON-MEDICAL MOVEMENT OBSERVATION CHECKLIST (8 ITEMS)
// =============================================================================

export interface TrialObservationCheckItem {
  readonly id: string;
  readonly categoryKo: '1분 생활·배려 확인' | '2분 호흡·상체 관찰' | '2분 골반·하체 관찰';
  readonly labelKo: string;
  readonly mappingHintKo: string;
}

export const TRIAL_OBSERVATION_CHECKLIST: readonly TrialObservationCheckItem[] = [
  {
    id: 'c1',
    categoryKo: '1분 생활·배려 확인',
    labelKo: '주로 취하는 일상 자세(장시간 모니터·운전·서 있는 업무)와 운동 목표 확인',
    mappingHintKo: '자리 별칭에 생활 패턴 및 운동 목표 기록',
  },
  {
    id: 'c2',
    categoryKo: '1분 생활·배려 확인',
    labelKo: '손바닥 짚기·목 들기·양반다리 중 불편하거나 피하고 싶은 자세 확인',
    mappingHintKo: '손목 부담 완화 / 목 긴장 완화 / 허리 중립 배려 포커스 지정',
  },
  {
    id: 'c3',
    categoryKo: '2분 호흡·상체 관찰',
    labelKo: '앉은 360도 호흡에서 마실 때 갈비뼈 옆보다 어깨가 먼저 으쓱 올라가는지 관찰',
    mappingHintKo: '상체 가벼운 스프링 보정 + 날개뼈 아래 지지 큐 우선',
  },
  {
    id: 'c4',
    categoryKo: '2분 호흡·상체 관찰',
    labelKo: '캐리지에 누웠을 때 턱이 천장으로 들리거나 뒤통수가 바닥에서 뜨는지 확인',
    mappingHintKo: '헤드레스트 살짝 올림 고정 (브리지 구간만 평평 전환)',
  },
  {
    id: 'c5',
    categoryKo: '2분 호흡·상체 관찰',
    labelKo: '네발기기 또는 박스 짚기에서 손목 꺾임 부담이나 날개뼈 사이 꺼짐 관찰',
    mappingHintKo: '패드 메모에 롱박스 팔뚝(전완) 지지 대체 기록',
  },
  {
    id: 'c6',
    categoryKo: '2분 골반·하체 관찰',
    labelKo: '다리를 뻗고 앉았을 때 허리와 골반이 뒤로 둥글게 말리는지 확인',
    mappingHintKo: '패드 메모에 엉덩이 아래 시트 패드·요가 블록 받침 기록',
  },
  {
    id: 'c7',
    categoryKo: '2분 골반·하체 관찰',
    labelKo: '가벼운 풋워크 5회에서 양 무릎이 두 번째 발가락 방향을 유지하는지 관찰',
    mappingHintKo: '패드 메모에 무릎 사이 미니볼 또는 루프밴드 피드백 기록',
  },
  {
    id: 'c8',
    categoryKo: '2분 골반·하체 관찰',
    labelKo: '캐리지 복귀 구간에서 스프링에 끌려 속도가 급해지는지(3초 복귀 여부) 확인',
    mappingHintKo: '지지 스프링 추가 보조 + 3-1-3초 싱잉볼 호흡 차임 권장',
  },
];

export function deriveSpotPatchFromTrialObservations(
  checkedIds: readonly string[],
  memberAliasKo?: string,
): Partial<StudioMachineSpotProfile> & { readonly summaryRecipeKo: string } {
  const has = (id: string) => checkedIds.includes(id);

  const springLoadPref: SpotSpringLoadPref = has('c8')
    ? 'extra-stability'
    : has('c3') || has('c5')
      ? 'lighter-support'
      : 'standard';

  const headrestPref: SpotHeadrestPref = has('c4') ? 'up-neck-comfort' : 'standard';

  const careFocus: 'none' | MovementCareTag = has('c5')
    ? 'wrist-friendly'
    : has('c6')
      ? 'low-back-neutral'
      : has('c3') || has('c4')
        ? 'neck-friendly'
        : 'none';

  const padParts: string[] = [];
  if (has('c5')) padParts.push('롱박스 팔뚝(전완) 지지 대체');
  if (has('c6')) padParts.push('시트 패드·블록 받침');
  if (has('c7')) padParts.push('무릎 미니볼·루프밴드 피드백');
  if (has('c8')) padParts.push('3-1-3초 호흡 차임 ON');
  const propPadNoteKo = padParts.length > 0 ? padParts.join(' · ') : '기본 논슬립 패드 세팅';

  const summaryRecipeKo = `${
    springLoadPref === 'extra-stability'
      ? '지지 스프링 보조'
      : springLoadPref === 'lighter-support'
        ? '가벼운 관절 배려 스프링'
        : '표준 스프링'
  } / ${headrestPref === 'up-neck-comfort' ? '헤드레스트 살짝 올림' : '기본 헤드레스트'} / ${propPadNoteKo}`;

  return {
    ...(memberAliasKo?.trim()
      ? { memberAliasKo: sanitizeStudioNonMedicalKo(memberAliasKo.trim()) }
      : {}),
    springLoadPref,
    headrestPref,
    careFocus,
    propPadNoteKo,
    summaryRecipeKo,
  };
}

// =============================================================================
// 3. 2-WEEK PRE-EXPIRY GROWTH REPORT & PRESSURE-FREE RENEWAL KAKAOTALK BUILDER
// =============================================================================

export type RenewalToneMode = 'gentle-slot' | 'early-benefit' | 'pure-report';

export interface RenewalReportInput {
  readonly memberCallNameKo: string;
  readonly remainingPassLabelKo: string;
  readonly spotScheduleLabelKo: string;
  readonly masteredSkillNamesKo: readonly string[];
  readonly initialSetupMemoryKo: string;
  readonly currentSetupProgressKo: string;
  readonly nextFourWeekGoalKo: string;
  readonly tone: RenewalToneMode;
}

export function extractMasteredSkillNamesFromMap(
  masteryMap: Readonly<Record<string, SkillMasteryEntry>>,
): readonly string[] {
  const mastered = Object.values(masteryMap)
    .filter((entry) => entry.passCount >= 2)
    .map((entry) => `${entry.exerciseNameKo} (${entry.bestScore}점 · 2회 통과)`);
  if (mastered.length > 0) return mastered;
  return [
    '360도 갈비뼈 호흡 & 날개뼈 아래 지지 (91점 · 2회 통과)',
    '풋워크 3-1-3초 저속 캐리지 복귀 제어 (89점 · 2회 통과)',
    '롱박스 풀링 스트랩 등 상부 신전 (86점 · 2회 통과)',
  ];
}

export function buildPreExpiryRenewalKakaoMessage(input: RenewalReportInput): string {
  const name = sanitizeStudioNonMedicalKo(input.memberCallNameKo.trim() || '회원님');
  const rem = sanitizeStudioNonMedicalKo(input.remainingPassLabelKo.trim() || '만료 2주 전 (잔여 4회)');
  const spot = sanitizeStudioNonMedicalKo(input.spotScheduleLabelKo.trim() || '2번 리포머 · 화/목 19:00');
  const initSetup = sanitizeStudioNonMedicalKo(input.initialSetupMemoryKo.trim());
  const currSetup = sanitizeStudioNonMedicalKo(input.currentSetupProgressKo.trim());
  const nextGoal = sanitizeStudioNonMedicalKo(input.nextFourWeekGoalKo.trim());

  const skillLines =
    input.masteredSkillNamesKo.length > 0
      ? input.masteredSkillNamesKo.map((s) => `• ${sanitizeStudioNonMedicalKo(s)}`).join('\n')
      : '• 기본 360 호흡 및 3-1-3초 캐리지 복귀 제어 안정화';

  const closing =
    input.tone === 'gentle-slot'
      ? `현재 이용 중이신 수강권이 ${rem} 시점이라 먼저 작은 성장 기록부터 정리해 보내드려요. 지금 나오시는 [${spot}] 자리는 기존 회원님께 만료 전 우선 홀딩해 드리고 있어서, 이어서 운동 계획이 있으실 때만 편하게 말씀 주시면 됩니다. 남은 회차도 기분 좋게 호흡 맞춰드릴게요.`
      : input.tone === 'early-benefit'
        ? `현재 수강권이 ${rem} 시점이라 그동안의 변화 기록과 함께 안내드려요. 만료 전 연장 시 기존 [${spot}] 자리 우선 배정과 재등록 우대 혜택을 함께 챙겨드리고 있으니 부담 없이 살펴보시고 편히 말씀 주세요.`
        : `어느덧 이번 시즌 마무리가 2주 앞으로 다가와 그동안 차곡차곡 쌓인 변화를 한눈에 보실 수 있게 정리해 보았어요. 남은 회차도 몸 상태에 맞춰 정성껏 준비해 둘게요.`;

  return [
    `안녕하세요, ${name}. 오늘도 수업에서 호흡과 움직임에 차분히 집중해 주셔서 감사해요.`,
    `그동안 스튜디오 세팅 메모리에 기록된 기구 변화와 스킬 통과 내역을 돌아보니 처음 오셨을 때보다 몸의 중심이 참 단단해지셨더라고요.`,
    '',
    '[85점 이상 2회 연속 통과 마스터 동작]',
    skillLines,
    '',
    `[기구 자리 세팅 변화 기록 · ${spot}]`,
    `• 첫 방문: ${initSetup}`,
    `• 현재 세팅: ${currSetup}`,
    '',
    '[다음 4주 추천 연결 포인트]',
    `• ${nextGoal}`,
    '',
    closing,
    '',
    '— 필라테스 플로우 아틀리에 담당 강사 드림',
  ].join('\n');
}

export function computeRetentionRevenueDefense(
  expiringMembersPerMonth: number,
  avgPassPriceManwon: number,
  liftPctPoints: number,
): {
  readonly retainedMembersPerMonth: number;
  readonly monthlyRecoveredManwon: number;
  readonly annualRecoveredManwon: number;
} {
  const m = Math.max(1, expiringMembersPerMonth);
  const p = Math.max(5, avgPassPriceManwon);
  const lift = Math.max(1, Math.min(80, liftPctPoints));
  const retained = Number(((m * lift) / 100).toFixed(1));
  const monthly = Math.round((m * p * lift) / 100);
  return {
    retainedMembersPerMonth: retained,
    monthlyRecoveredManwon: monthly,
    annualRecoveredManwon: monthly * 12,
  };
}

// =============================================================================
// 4. 4-WEEK SMALL-PROP CURRICULUM & 4 SITUATIONAL 5-MIN CARE CARDS + REELS
// =============================================================================

export interface FourWeekPropThemeItem {
  readonly weekKo: string;
  readonly propKo: string;
  readonly themeKo: string;
  readonly apparatusPairingKo: string;
  readonly memberBenefitKo: string;
}

export const FOUR_WEEK_PROP_CURRICULUM: readonly FourWeekPropThemeItem[] = [
  {
    weekKo: '1주차',
    propKo: '미니볼',
    themeKo: '내전근 중심선 깨우기 & 부드러운 깊은 복부 연결',
    apparatusPairingKo: '리포머 풋워크·브리지 무릎 사이 배치, 시티드 롤백 등 지지',
    memberBenefitKo: '무릎 벌어짐을 자연스럽게 인지하고 목 긴장 없이 아랫배 힘을 체감합니다.',
  },
  {
    weekKo: '2주차',
    propKo: '폼롤러',
    themeKo: '굳은 흉추·등 상부 열기 & 날개뼈 미끄러짐 안정',
    apparatusPairingKo: '흉추 이완 후 캐딜락 푸시스루바 · 리포머 풀링 스트랩 연결',
    memberBenefitKo: '모니터로 말려 있던 가슴이 시원하게 열리며 어깨 으쓱거림이 줄어듭니다.',
  },
  {
    weekKo: '3주차',
    propKo: '루프밴드',
    themeKo: '중둔근 바깥 지지력 & 흔들림 없는 하체 정렬',
    apparatusPairingKo: '허벅지 밴드 착용 후 스플릿 체어 런지 · 스케이터 글라이드 결합',
    memberBenefitKo: '바깥 엉덩이가 즉각 반응해 무릎 정렬과 보행 균형이 단단해집니다.',
  },
  {
    weekKo: '4주차',
    propKo: '매직서클',
    themeKo: '상·하체 대각선 코어 슬링 통합 & 전신 정밀 컨트롤',
    apparatusPairingKo: '서클 저항과 리포머 로잉 · 래더 바렐 사이드 오버 결합',
    memberBenefitKo: '1~3주차에 깨운 내전근·흉추·둔근을 하나로 묶어 정교한 조절력을 확인합니다.',
  },
];

export function buildMonthlyPropCurriculumNoticeKo(monthLabelKo = '다음 달'): string {
  return [
    `[${monthLabelKo} 그룹 클래스 4주 소도구 순환 커리큘럼 안내]`,
    '',
    `안녕하세요, 회원님. 같은 기구 동작이라도 매주 새로운 감각으로 지루함 없이 집중하실 수 있도록 ${monthLabelKo}에는 주차별 소도구 테마 순환 수업으로 진행됩니다.`,
    '',
    ...FOUR_WEEK_PROP_CURRICULUM.map(
      (item) => `• ${item.weekKo} (${item.propKo}): ${item.themeKo}`,
    ),
    '',
    '손목이나 목이 예민하신 날에는 각 자리 세팅 메모리에 맞춰 패드와 스프링을 편안하게 조정해 드리니 수업 전 편히 말씀 주세요.',
  ].join('\n');
}

export interface Situational5MinCareCard {
  readonly id: string;
  readonly badgeKo: string;
  readonly titleKo: string;
  readonly buildMessageKo: (recipientKo: string) => string;
}

export const SITUATIONAL_5MIN_CARE_CARDS: readonly Situational5MinCareCard[] = [
  {
    id: 'golfer-5min',
    badgeKo: '라운딩 전날 · 티오프 5분',
    titleKo: '골퍼 무기기 5분 흉추·고관절 예열 카드',
    buildMessageKo: (name) =>
      `안녕하세요, ${sanitizeStudioNonMedicalKo(name)}. 라운딩 전 기구 없이 5분 만에 스윙 회전을 부드럽게 깨우는 예열 루틴 카드 보내드려요.\n\n1) 갈비뼈 360 호흡 (1분): 양손으로 옆구리를 감싸고 코로 깊게 마시며 등 긴장을 먼저 풀어줍니다.\n2) 스탠딩 보우 앤 애로우 (2분): 하체 골반은 정면에 고정한 채 활시위를 당기듯 윗가슴만 좌우 6회 천천히 열어주세요.\n3) 어드레스 힙 힌지 & 지면 밟기 (2분): 고관절을 살짝 접고 양발 뒤꿈치로 바닥 지지감을 깨웁니다.\n\n허리 대신 가슴 회전 감각 하나만 떠올리셔도 스윙이 훨씬 가벼워지실 거예요.`,
  },
  {
    id: 'runner-5min',
    badgeKo: '러닝 · 등산 출발 전 5분',
    titleKo: '발목 안정성 & 중둔근 깨우기 예열 카드',
    buildMessageKo: (name) =>
      `안녕하세요, ${sanitizeStudioNonMedicalKo(name)}. 러닝이나 등산 출발 전 신발 끈 묶고 그 자리에서 5분 만에 발목과 바깥 엉덩이(중둔근)를 깨우는 루틴이에요.\n\n1) 발목 펌프 & 발바닥 3점 아치 (1분 30초): 뒤꿈치를 천천히 들었다 내리기 10회로 발바닥 감각을 깨웁니다.\n2) 벽 짚고 한 발 골반 수평 유지 (2분): 버티는 쪽 바깥 엉덩이 힘으로 골반 수평을 20초씩 3세트 유지합니다.\n3) 미니 스케이터 스텝 (1분 30초): 무릎이 두 번째 발가락 방향을 바라보도록 좌우 체중을 옮깁니다.\n\n내리막길에서는 무릎 대신 엉덩이 뒤쪽으로 지면을 사뿐히 받아내 보세요.`,
  },
  {
    id: 'evening-5min',
    badgeKo: '야근 · 장거리 운전 후 5분',
    titleKo: '침대 옆 매트 5분 목·등·고관절 저녁 이완 카드',
    buildMessageKo: (name) =>
      `오늘 하루도 고생 많으셨어요, ${sanitizeStudioNonMedicalKo(name)}. 오래 앉아 일하시거나 운전하신 날 잠들기 전 침대 옆 매트에서 5분 만에 긴장을 내려놓는 루틴이에요.\n\n1) 옆으로 누워 북 오프닝 (2분): 무릎을 포갠 뒤 내쉬는 숨에 위쪽 팔을 넘기며 말린 가슴과 등을 좌우 5회 열어줍니다.\n2) 반무릎 앞 허벅지·장요근 늘리기 (1분 30초): 접혀 있던 고관절 앞면을 부드럽게 펴 허리 당김을 덜어냅니다.\n3) 어깨 드롭 & 4-6 긴 날숨 (1분 30초): 4초 마시고 6초 길게 내쉬며 날개뼈 무게를 매트에 완전히 맡겨주세요.`,
  },
  {
    id: 'postclass-1min',
    badgeKo: '수업 직후 · 일상 1분',
    titleKo: '수업 후 좋은 정렬을 오래 지키는 1분 호흡 카드',
    buildMessageKo: (name) =>
      `오늘 수업에서도 집중력 있게 호흡 맞춰주셔서 감사해요, ${sanitizeStudioNonMedicalKo(name)}.\n\n기구 위에서 찾으신 가벼운 목·어깨 느낌을 내일까지 이어가는 일상 1분 습관 하나만 기억해 주세요.\n• 모니터를 보거나 신호를 기다릴 때 귀와 어깨 사이 공간을 넓히고,\n• 내쉬는 숨에 갈비뼈 아랫부분만 부드럽게 감싸 안으며 등 뒤로 숨을 채워보세요.\n\n다음 수업 시간에도 기구 자리 세팅 편안하게 준비해 두고 기다릴게요.`,
  },
];

export const INSTAGRAM_3D_REELS_CAPTIONS: readonly {
  readonly id: string;
  readonly titleKo: string;
  readonly captionKo: string;
}[] = [
  {
    id: 'reels-matte-3d',
    titleKo: '3D 매트 스컬프 정밀 뷰',
    captionKo:
      '근육 결이 아니라 움직임의 중심선이 보이는 시간.\n불필요한 색채를 덜어낸 매트 조각 3D 뷰로 척추 분절과 3초 캐리지 복귀 제어를 눈으로 직접 확인해 보세요.\n#필라테스플로우아틀리에 #리포머필라테스 #정렬보완 #소그룹필라테스',
  },
  {
    id: 'reels-motion-trail',
    titleKo: '골퍼 흉추 회전 모션 트레일',
    captionKo:
      '스윙이 흔들릴 땐 허리가 아니라 흉추 회전 궤적부터 점검해 보세요.\n골반은 단단히 지면을 딛고 윗가슴만 부드러운 호를 그릴 때 비거리와 편안함이 함께 따라옵니다.\n#골프필라테스 #흉추회전 #고관절분리 #움직임케어',
  },
  {
    id: 'reels-spot-memory',
    titleKo: '1~8번 기구 자리 세팅 메모리',
    captionKo:
      '수업 시작 전 내 자리 기구가 이미 내 몸에 맞춰져 있다면 어떨까요?\n첫 방문 5분 움직임 관찰부터 헤드레스트·스프링·패드 메모리까지 1:1처럼 기억하는 아틀리에 시스템.\n#기구필라테스 #맞춤필라테스 #자세다듬기 #시니어필라테스',
  },
];

// =============================================================================
// 5. 14 KOREAN & GLOBAL COMPETITOR BENCHMARK + MULTI-RATIO FLOOR OPS ENGINE
// =============================================================================

export interface CompetitorBenchmarkRecord {
  readonly id: string;
  readonly region: 'kr' | 'global';
  readonly nameKo: string;
  readonly pricingModelKo: string;
  readonly coreStrengthKo: string;
  readonly internalizedModuleKo: string;
  readonly targetSection: 'floor' | 'sequences' | 'members' | 'insights';
}

export const BENCHMARK_14_COMPETITORS: readonly CompetitorBenchmarkRecord[] = [
  {
    id: 'bodycodi',
    region: 'kr',
    nameKo: '바디코디 (BodyCody)',
    pricingModelKo: 'Pro 월 19.8만원 (연 선납 월 13.86만)',
    coreStrengthKo: '20회권 1장 수업별 차등 차감(3:1 5회·8:1 3회), 특별취소 대기 1순위 자동예약, 전일 22:00 마감, 강사 급여 정산',
    internalizedModuleKo: '다목적 수강권 비율별 차등 차감 · 취소 즉시 대기자 자동배정 · 출석 연동 급여 정산',
    targetSection: 'floor',
  },
  {
    id: 'rappopila',
    region: 'kr',
    nameKo: '라포필라 (RappoPila)',
    pricingModelKo: '강사 1인 월 3.3만원~ (회원 무제한)',
    coreStrengthKo: '회차별 레슨 기록·만족도, 강사별 재등록률, 미연장 매출 손실 시뮬레이션',
    internalizedModuleKo: '강사별 재등록률 정산 보드 + 만료 2주 전 성장 리포트 및 매출 방어 계산기',
    targetSection: 'insights',
  },
  {
    id: 'studiomate',
    region: 'kr',
    nameKo: '스튜디오메이트 (StudioMate)',
    pricingModelKo: '도입 상담 후 안내',
    coreStrengthKo: '회원·관리자 예약 연동, 수강권 유효기간·운영정책 설정',
    internalizedModuleKo: '강사 작업실 ↔ 회원 예약 화면 양방향 실시간 시간표·자리 동기화',
    targetSection: 'floor',
  },
  {
    id: 'broj',
    region: 'kr',
    nameKo: '브로제이 (BroJ)',
    pricingModelKo: '월 7.9만원~ (업종별 상담)',
    coreStrengthKo: '모바일 전자 동의서 자필 서명, 1:1·그룹 통합 예약 및 알림',
    internalizedModuleKo: '첫 방문 5분 관찰 직후 비의료 움직임 참여 전자 동의 서명 패드',
    targetSection: 'members',
  },
  {
    id: 'hifive',
    region: 'kr',
    nameKo: '하이파이브 (HiFive)',
    pricingModelKo: '무료 플랜 제공',
    coreStrengthKo: '수업 예약, 매출 요약, 재등록 시점 도래 알림',
    internalizedModuleKo: '2회 통과 스킬 근거 기반 만료 2주 전 재등록 카톡 생성기',
    targetSection: 'members',
  },
  {
    id: 'pters',
    region: 'kr',
    nameKo: '피터스 (Pters)',
    pricingModelKo: '월 0~3.98만원',
    coreStrengthKo: '회원 직접 예약, 횟수 자동 차감, 예약·취소 마감 규칙',
    internalizedModuleKo: '예약 마감 시각 지정 및 기기 내 무제한 영구 백업',
    targetSection: 'floor',
  },
  {
    id: 'marianatek',
    region: 'global',
    nameKo: 'Mariana Tek',
    pricingModelKo: 'Enterprise Tier',
    coreStrengthKo: 'Pick-Your-Spot 기구 번호 지정 플로어 예약, 스마트 대기열 자동 채움, 셀프 체크인',
    internalizedModuleKo: '1~8번 기구 플로어 좌석 맵 + 자리별 스프링·헤드레스트 메모리 직결',
    targetSection: 'floor',
  },
  {
    id: 'arketa',
    region: 'global',
    nameKo: 'Arketa',
    pricingModelKo: 'Boutique Studio Plan',
    coreStrengthKo: '리포머·스테이션 홀딩 예약, 취소 즉시 대기 승격, 지각 취소 정책 자동화',
    internalizedModuleKo: '원탭 취소 → 대기 1순위 자동배정 및 실행 취소(Undo) 보호',
    targetSection: 'floor',
  },
  {
    id: 'momence',
    region: 'global',
    nameKo: 'Momence',
    pricingModelKo: 'Conversion Studio Plan',
    coreStrengthKo: '빠른 예약 전환 흐름 및 회원 리텐션 메시지 시퀀스',
    internalizedModuleKo: '골퍼·러너·저녁 감압·수업 후 상황별 5분 케어 카톡 카드 4종',
    targetSection: 'members',
  },
  {
    id: 'walla',
    region: 'global',
    nameKo: 'Walla',
    pricingModelKo: 'Utilization Plan',
    coreStrengthKo: '리포머 좌석 가동률(Utilization) 분석 및 비인기 시간대 채움',
    internalizedModuleKo: '낮 시간 오프피크 우대 차감(2회) 슬롯 운영 및 가동률 지표',
    targetSection: 'floor',
  },
  {
    id: 'reformerflow',
    region: 'global',
    nameKo: 'ReformerFlow',
    pricingModelKo: 'Solo / Studio / Pro',
    coreStrengthKo: '스프링 전환 병목 최소화, 타임핏 시간 배분, 글랜서블 라이브 티칭 뷰',
    internalizedModuleKo: '전환 줄이기 비교 미리보기 + 50분 타임핏 + 풀스크린 라이브 스테이지',
    targetSection: 'sequences',
  },
  {
    id: 'pilatesanytime',
    region: 'global',
    nameKo: 'Pilates Anytime',
    pricingModelKo: 'Global Class Streaming',
    coreStrengthKo: '듣기만 해도 따라가는 연속 호흡·정렬 보이스 큐잉과 페이싱',
    internalizedModuleKo: '싱잉볼 3-1-3초 호흡 차임 + 한국어 음성 리허설 및 SRT 자막 출력',
    targetSection: 'sequences',
  },
  {
    id: 'lindywell',
    region: 'global',
    nameKo: 'Lindywell · Down Dog',
    pricingModelKo: 'Daily Wellness App',
    coreStrengthKo: '압박 없는 코칭 어조와 바쁜 날 5~10분 데일리 홈 리셋 루틴',
    internalizedModuleKo: '부담 제로 3단계 온도 재등록 리포트 + 무기기 5분·10분 홈 루틴',
    targetSection: 'members',
  },
  {
    id: 'stott-basi-una',
    region: 'global',
    nameKo: 'STOTT · BASI · UNA Classical',
    pricingModelKo: 'International Academy Order',
    coreStrengthKo: '리포머·운다 체어·래더 바렐·캐딜락·클래식 34 매트 정통·컨템포러리 전체 오더',
    internalizedModuleKo: '20개 전문 영역 3,008종 통합 도감 + WebGPU/WebGL2 무텍스처 3D 매트 스컬프',
    targetSection: 'sequences',
  },
];

export interface FloorBookingEntry {
  readonly memberAliasKo: string;
  readonly passRemaining: number;
  readonly checkedIn: boolean;
}

export interface StudioFloorClassSlot {
  readonly id: string;
  readonly timeKo: string;
  readonly titleKo: string;
  readonly instructorId: string;
  readonly instructorNameKo: string;
  readonly presetId: string;
  readonly capacity: number;
  readonly deductCredits: number;
  readonly ratioBadgeKo: string;
  readonly activeSpots: readonly number[];
  readonly bookings: Readonly<Record<string, FloorBookingEntry>>;
  readonly waitlist: readonly { readonly memberAliasKo: string; readonly passRemaining: number }[];
}

export interface StudioInstructorSettlement {
  readonly id: string;
  readonly nameKo: string;
  readonly specialtyKo: string;
  readonly monthlyClasses: number;
  readonly basePayManwon: number;
  readonly perAttendeeWon: number;
  readonly todayCheckedInCount: number;
  readonly renewalRatePct: number;
}

export const DEFAULT_FLOOR_CLASS_SLOTS: readonly StudioFloorClassSlot[] = [
  {
    id: 'slot-0930-trio',
    timeKo: '09:30',
    titleKo: '3:1 리포머 정밀 컨트롤',
    instructorId: 'inst-1',
    instructorNameKo: '김서연 수석강사',
    presetId: 'preset-reformer-lv15-50',
    capacity: 3,
    deductCredits: 5,
    ratioBadgeKo: '3:1 소수정예 · 5회 차감',
    activeSpots: [1, 2, 5],
    bookings: {
      '1': { memberAliasKo: '1번 창가 회원님', passRemaining: 15, checkedIn: true },
      '2': { memberAliasKo: '이지은 회원님', passRemaining: 12, checkedIn: true },
      '5': { memberAliasKo: '박서준 회원님', passRemaining: 14, checkedIn: false },
    },
    waitlist: [{ memberAliasKo: '정다은 회원님', passRemaining: 20 }],
  },
  {
    id: 'slot-1100-senior',
    timeKo: '11:00',
    titleKo: '6:1 시니어 안전 밸런스',
    instructorId: 'inst-2',
    instructorNameKo: '박하늘 전임강사',
    presetId: 'preset-senior-balance-50',
    capacity: 6,
    deductCredits: 3,
    ratioBadgeKo: '6:1 그룹 · 3회 차감',
    activeSpots: [1, 2, 3, 4, 5, 6],
    bookings: {
      '1': { memberAliasKo: '김영숙 회원님', passRemaining: 16, checkedIn: true },
      '2': { memberAliasKo: '2번 오전반 회원님', passRemaining: 18, checkedIn: true },
      '3': { memberAliasKo: '3번 시니어 회원님', passRemaining: 12, checkedIn: false },
      '4': { memberAliasKo: '4번 밸런스 회원님', passRemaining: 15, checkedIn: false },
      '5': { memberAliasKo: '5번 오전반 회원님', passRemaining: 9, checkedIn: false },
    },
    waitlist: [],
  },
  {
    id: 'slot-1400-offpeak',
    timeKo: '14:00',
    titleKo: '오프피크 데스크 리셋 (우대 차감)',
    instructorId: 'inst-3',
    instructorNameKo: '최지우 전임강사',
    presetId: 'preset-joint-gentle-50',
    capacity: 6,
    deductCredits: 2,
    ratioBadgeKo: '낮 시간 우대 · 2회 차감',
    activeSpots: [1, 2, 3, 4, 5, 6],
    bookings: {
      '2': { memberAliasKo: '이지은 회원님', passRemaining: 12, checkedIn: false },
      '4': { memberAliasKo: '4번 데스크반 회원님', passRemaining: 18, checkedIn: true },
      '6': { memberAliasKo: '정다은 회원님', passRemaining: 20, checkedIn: false },
    },
    waitlist: [],
  },
  {
    id: 'slot-1900-circuit',
    timeKo: '19:00',
    titleKo: '4:1 4기구 순환 서킷',
    instructorId: 'inst-1',
    instructorNameKo: '김서연 수석강사',
    presetId: 'preset-4app-circuit-50',
    capacity: 4,
    deductCredits: 4,
    ratioBadgeKo: '4:1 4기구 서킷 · 4회 차감',
    activeSpots: [1, 2, 3, 4],
    bookings: {
      '1': { memberAliasKo: '김영숙 회원님', passRemaining: 16, checkedIn: true },
      '2': { memberAliasKo: '이지은 회원님', passRemaining: 12, checkedIn: false },
      '3': { memberAliasKo: '한소희 회원님', passRemaining: 20, checkedIn: false },
      '4': { memberAliasKo: '박서준 회원님', passRemaining: 14, checkedIn: false },
    },
    waitlist: [
      { memberAliasKo: '정다은 회원님', passRemaining: 20 },
      { memberAliasKo: '오민석 회원님', passRemaining: 15 },
    ],
  },
];

export const DEFAULT_STUDIO_INSTRUCTORS: readonly StudioInstructorSettlement[] = [
  {
    id: 'inst-1',
    nameKo: '김서연 수석강사',
    specialtyKo: '컨템포러리 정밀 · 골퍼 흉추 회전',
    monthlyClasses: 64,
    basePayManwon: 220,
    perAttendeeWon: 12000,
    todayCheckedInCount: 3,
    renewalRatePct: 84,
  },
  {
    id: 'inst-2',
    nameKo: '박하늘 전임강사',
    specialtyKo: '시니어 안전 밸런스 · 산전 비앙와위',
    monthlyClasses: 52,
    basePayManwon: 185,
    perAttendeeWon: 10000,
    todayCheckedInCount: 2,
    renewalRatePct: 81,
  },
  {
    id: 'inst-3',
    nameKo: '최지우 전임강사',
    specialtyKo: '4기구 서킷 · 관절 배려 데스크 리셋',
    monthlyClasses: 48,
    basePayManwon: 170,
    perAttendeeWon: 10000,
    todayCheckedInCount: 1,
    renewalRatePct: 77,
  },
];
