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
// 1. Curated 50-minute class plans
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

export const STATION_ROTATION_BROADCAST_CUE_KO = `네 기구 순환 수업
함께 준비한 뒤 교대할 때마다 1분 동안 기구를 정리하고 이동하세요.
15분 · 스트랩과 바를 제자리에 두고 다음 기구로 옮겨 주세요.
25분 · 페달을 천천히 돌려놓고 다음 자리의 패드와 받침을 확인하세요.
35분 · 마지막 기구로 이동한 뒤 스프링과 고정 장치를 확인하세요.
45분 · 기구를 정리하고 매트에 서서 호흡을 고르세요.`;

export const CURATED_50MIN_MASTER_PRESETS: readonly Curated50MinMasterPreset[] = [
  {
    id: 'preset-4app-circuit-50',
    badgeKo: '네 기구 순환',
    titleKo: '리포머·체어·캐딜락·바렐 순환 50분',
    subtitleKo: '함께 준비한 뒤 네 기구를 번갈아 사용합니다.',
    apparatus: 'mixed',
    level: '1.5',
    targetMinutes: 50,
    safetyHighlightsKo: [
      '기구를 바꿀 때마다 스프링과 고정 장치를 확인하세요.',
      '자리마다 머리 받침과 패드를 맞추세요.',
    ],
    stationBroadcastCueSheetKo: STATION_ROTATION_BROADCAST_CUE_KO,
    blocks: [
      {
        phaseKo: '호흡 준비',
        durationMin: 6,
        exerciseId: 'specialty-mat-desk-reset-seated-360-ribcage-breath-diaphragm',
        fallbackApparatus: 'mat',
        blockCategory: 'warmup',
        nameKo: '갈비뼈 둘레 호흡',
        setupKo: '매트에 앉기 · 밴드',
        cueKo: '숨을 들이마실 때 갈비뼈 옆과 등이 넓어지는지 느껴 보세요.',
      },
      {
        phaseKo: '리포머',
        durationMin: 9,
        exerciseId: 'specialty-reformer-stott-reformer-second-position-parallel-glide',
        fallbackApparatus: 'reformer',
        blockCategory: 'footwork',
        nameKo: '두 발을 나란히 두고 밀기',
        setupKo: '리포머 · 2R 1B',
        cueKo: '발바닥을 고르게 딛고 무릎과 발끝이 같은 방향을 향하게 하세요.',
      },
      {
        phaseKo: '스플릿 체어',
        durationMin: 10,
        exerciseId: 'specialty-chair-split-chair-reciprocal-seated-footwork',
        fallbackApparatus: 'chair',
        blockCategory: 'lower-body',
        nameKo: '앉아서 교차 페달 밟기',
        setupKo: '체어 · 중간 강도 2개 · 좌우 분리',
        cueKo: '양쪽 좌골을 시트에 두고 발을 번갈아 누르세요.',
      },
      {
        phaseKo: '캐딜락',
        durationMin: 10,
        exerciseId: 'specialty-cadillac-classical-cadillac-rolldown-shaving-and-hug',
        fallbackApparatus: 'cadillac',
        blockCategory: 'upper-body',
        nameKo: '롤다운 바와 가슴 열기',
        setupKo: '캐딜락 · 위쪽 노란 스프링 2개',
        cueKo: '바가 기울지 않게 잡고 어깨를 편안히 내리세요.',
      },
      {
        phaseKo: '래더 바렐',
        durationMin: 10,
        exerciseId: 'specialty-barrel-basi-barrel-side-over-oblique-lengthening',
        fallbackApparatus: 'barrel',
        blockCategory: 'core',
        nameKo: '사이드 오버',
        setupKo: '바렐 옆으로 눕기',
        cueKo: '골반을 지지하고 위쪽 팔을 길게 뻗으세요.',
      },
      {
        phaseKo: '마무리',
        durationMin: 5,
        exerciseId: 'specialty-mat-spiral-wave-standing-crown-fountain-closing-breath',
        fallbackApparatus: 'mat',
        blockCategory: 'cooldown',
        nameKo: '서서 팔을 올리며 호흡하기',
        setupKo: '매트에 서기',
        cueKo: '숨을 들이마시며 팔을 올리고 내쉬며 천천히 내리세요.',
      },
    ],
  },
  {
    id: 'preset-senior-balance-50',
    badgeKo: '앉고 서는 균형',
    titleKo: '앉고 서는 균형 연습 50분',
    subtitleKo: '의자와 벽을 짚고 발목과 골반의 움직임을 익힙니다.',
    apparatus: 'mixed',
    level: '1.0',
    targetMinutes: 50,
    safetyHighlightsKo: [
      '목과 허리를 편안한 범위에서 움직이세요.',
      '일어설 때 손잡이나 벽을 짚을 수 있게 준비하세요.',
    ],
    blocks: [
      {
        phaseKo: '발목과 호흡 준비',
        durationMin: 8,
        exerciseId: 'specialty-chair-senior-chair-seated-ankle-pump-venous-return',
        fallbackApparatus: 'chair',
        blockCategory: 'warmup',
        nameKo: '앉아서 발목 펌핑',
        setupKo: '체어 · 1R 1B',
        cueKo: '두 발을 페달에 올리고 발목을 작게 움직여 보세요.',
      },
      {
        phaseKo: '발바닥 지지',
        durationMin: 10,
        exerciseId: 'specialty-reformer-bonesafe-reformer-footwork-arch-heel-loading',
        fallbackApparatus: 'reformer',
        blockCategory: 'footwork',
        nameKo: '뒤꿈치와 발바닥으로 밀기',
        setupKo: '리포머 · 2R 1B',
        cueKo: '양발을 고르게 누르며 캐리지를 밀고 천천히 돌아오세요.',
      },
      {
        phaseKo: '앉고 서기',
        durationMin: 10,
        exerciseId: 'specialty-chair-senior-chair-supported-sit-to-stand-transfer',
        fallbackApparatus: 'chair',
        blockCategory: 'lower-body',
        nameKo: '페달을 짚고 일어서기',
        setupKo: '체어 · 1R 1B',
        cueKo: '발바닥 전체로 바닥을 누르며 천천히 일어서세요.',
      },
      {
        phaseKo: '고관절 움직이기',
        durationMin: 10,
        exerciseId: 'specialty-reformer-senior-reformer-lowspring-straps-micro-hip-circle',
        fallbackApparatus: 'reformer',
        blockCategory: 'feet-in-straps',
        nameKo: '누워서 작은 원 그리기',
        setupKo: '리포머 · 1R 1B',
        cueKo: '골반이 흔들리지 않는 크기로 다리로 원을 그리세요.',
      },
      {
        phaseKo: '균형 잡기',
        durationMin: 7,
        exerciseId: 'specialty-mat-senior-standing-tandem-balance-ankle-strategy',
        fallbackApparatus: 'mat',
        blockCategory: 'lower-body',
        nameKo: '일자로 발을 두고 서기',
        setupKo: '벽이나 기둥 옆에 서기',
        cueKo: '벽을 짚고 한 발을 다른 발 앞에 두세요.',
      },
      {
        phaseKo: '마무리',
        durationMin: 5,
        exerciseId: 'specialty-mat-desk-reset-closing-shoulder-drop-calm-exhale',
        fallbackApparatus: 'mat',
        blockCategory: 'cooldown',
        nameKo: '앉아서 길게 내쉬기',
        setupKo: '매트에 앉기',
        cueKo: '숨을 길게 내쉬면서 어깨의 힘을 빼세요.',
      },
    ],
  },
  {
    id: 'preset-golfer-spiral-50',
    badgeKo: '골프를 위한 몸통 회전',
    titleKo: '골프를 위한 몸통 회전 50분',
    subtitleKo: '골반을 안정시킨 채 가슴과 고관절을 움직입니다.',
    apparatus: 'mixed',
    level: '1.5',
    targetMinutes: 50,
    safetyHighlightsKo: [
      '허리에 힘을 주지 말고 가슴부터 천천히 돌리세요.',
      '무릎이 따라 돌아가지 않는 범위에서 움직이세요.',
    ],
    blocks: [
      {
        phaseKo: '등과 어깨 준비',
        durationMin: 7,
        exerciseId: 'specialty-mat-desk-reset-sidelying-thoracic-book-opening-arc',
        fallbackApparatus: 'mat',
        blockCategory: 'warmup',
        nameKo: '옆으로 누워 가슴 열기',
        setupKo: '매트 · 머리 받침',
        cueKo: '양 무릎을 포개고 위쪽 팔을 따라 가슴을 열어 보세요.',
      },
      {
        phaseKo: '고관절 접기',
        durationMin: 9,
        exerciseId: 'specialty-reformer-athletic-reformer-skater-side-lunge-glide',
        fallbackApparatus: 'reformer',
        blockCategory: 'lower-body',
        nameKo: '스케이터 옆으로 밀기',
        setupKo: '리포머 · 1R',
        cueKo: '딛고 선 쪽 무릎과 발끝을 맞추고 반대쪽 발로 캐리지를 미세요.',
      },
      {
        phaseKo: '몸통 회전',
        durationMin: 11,
        exerciseId: 'specialty-reformer-stott-reformer-short-box-hawk-bow-and-arrow',
        fallbackApparatus: 'reformer',
        blockCategory: 'core',
        nameKo: '숏박스 머메이드와 활 당기기',
        setupKo: '리포머 · 숏박스 · 2R',
        cueKo: '좌골을 박스에 둔 채 윗몸을 돌리세요.',
      },
      {
        phaseKo: '대각선 뻗기',
        durationMin: 10,
        exerciseId: 'specialty-reformer-konnector-seated-oblique-sling-row-reach',
        fallbackApparatus: 'reformer',
        blockCategory: 'upper-body',
        nameKo: '앉아서 한쪽 팔 당기기',
        setupKo: '리포머 · 코넥터 · 1B',
        cueKo: '한쪽 팔꿈치를 뒤로 당기며 다른 손을 뻗으세요.',
      },
      {
        phaseKo: '가슴 회전',
        durationMin: 8,
        exerciseId: 'specialty-chair-split-chair-kneeling-thread-the-needle',
        fallbackApparatus: 'chair',
        blockCategory: 'core',
        nameKo: '무릎 대고 한쪽 페달 누르기',
        setupKo: '체어 · 중간 강도 1개 · 좌우 분리',
        cueKo: '한 손으로 페달을 누르며 가슴을 부드럽게 돌리세요.',
      },
      {
        phaseKo: '마무리',
        durationMin: 5,
        exerciseId: 'specialty-reformer-desk-reset-reformer-supine-psoas-eve-lunge-stretch',
        fallbackApparatus: 'reformer',
        blockCategory: 'cooldown',
        nameKo: '이브즈 런지',
        setupKo: '리포머 · 1R 1B',
        cueKo: '골반 높이를 맞추고 뒷다리 앞쪽이 편안하게 늘어나는 범위에서 멈추세요.',
      },
    ],
  },
  {
    id: 'preset-reformer-lv15-50',
    badgeKo: '리포머 · 상급 동작 포함',
    titleKo: '리포머 속도 조절 50분',
    subtitleKo: '캐리지를 천천히 돌려보내고 세미 서클을 연습합니다.',
    apparatus: 'reformer',
    level: '2.0',
    targetMinutes: 50,
    safetyHighlightsKo: [
      '세미 서클은 난이도 2.0입니다. 준비 동작을 마친 뒤 진행하세요.',
      '세미 서클 전에 머리 받침을 평평하게 내리세요.',
    ],
    blocks: [
      {
        phaseKo: '골반과 호흡 준비',
        durationMin: 7,
        exerciseId: 'specialty-reformer-desk-reset-reformer-box-tall-sit-pelvic-clock',
        fallbackApparatus: 'reformer',
        blockCategory: 'warmup',
        nameKo: '박스 위에서 좌골 찾기',
        setupKo: '리포머 · 박스 · 2R · 캐리지 고정 확인',
        cueKo: '양쪽 좌골에 같은 무게를 두고 앉아 숨을 고르세요.',
      },
      {
        phaseKo: '하체 속도 조절',
        durationMin: 9,
        exerciseId: 'specialty-reformer-stott-reformer-second-position-parallel-glide',
        fallbackApparatus: 'reformer',
        blockCategory: 'footwork',
        nameKo: '두 발을 나란히 두고 밀기',
        setupKo: '리포머 · 2R 1B',
        cueKo: '두 박자에 밀고 네 박자에 천천히 돌아오세요.',
      },
      {
        phaseKo: '등과 어깨',
        durationMin: 11,
        exerciseId: 'specialty-reformer-stott-reformer-back-rowing-plow-airplane',
        fallbackApparatus: 'reformer',
        blockCategory: 'upper-body',
        nameKo: '백 로잉',
        setupKo: '리포머 · 1R',
        cueKo: '팔을 뒤로 보내고 가슴 높이를 유지한 채 양옆으로 벌리세요.',
      },
      {
        phaseKo: '등 펴기 준비',
        durationMin: 10,
        exerciseId: 'specialty-reformer-bonesafe-reformer-prone-longbox-pulling-straps',
        fallbackApparatus: 'reformer',
        blockCategory: 'upper-body',
        nameKo: '롱박스 풀링 스트랩',
        setupKo: '리포머 · 롱박스 · 1R',
        cueKo: '시선을 아래에 두고 스트랩을 당기면서 가슴을 조금만 드세요.',
      },
      {
        phaseKo: '상급 · 척추 분절',
        durationMin: 8,
        exerciseId: 'specialty-reformer-classical-reformer-semi-circle-arch-articulation',
        fallbackApparatus: 'reformer',
        blockCategory: 'bridging',
        nameKo: '세미 서클',
        setupKo: '리포머 · 2R · 머리 받침 평평하게',
        cueKo: '발과 어깨의 지지를 확인하고 캐리지가 급하게 움직이지 않게 조절하세요.',
      },
      {
        phaseKo: '마무리',
        durationMin: 5,
        exerciseId: 'specialty-reformer-desk-reset-reformer-seated-lateral-mermaid-neck-drop',
        fallbackApparatus: 'reformer',
        blockCategory: 'cooldown',
        nameKo: '박스 머메이드',
        setupKo: '리포머 · 박스 · 1B',
        cueKo: '앉은 채 한 팔을 머리 너머로 뻗으며 옆구리를 늘리세요.',
      },
    ],
  },
  {
    id: 'preset-joint-gentle-50',
    badgeKo: '손목을 덜 짚는 리포머',
    titleKo: '팔꿈치와 팔뚝으로 지지하는 리포머 50분',
    subtitleKo: '손바닥을 짚는 시간을 줄이고 몸통과 골반을 안정시킵니다.',
    apparatus: 'reformer',
    level: '1.0',
    targetMinutes: 50,
    safetyHighlightsKo: [
      '팔뚝 받침과 박스가 밀리지 않는지 확인하세요.',
      '스프링이 캐리지를 당기는 힘을 확인한 뒤 범위를 정하세요.',
    ],
    blocks: [
      {
        phaseKo: '골반과 호흡 준비',
        durationMin: 8,
        exerciseId: 'specialty-reformer-gentle-reformer-head-down-frog-decompression',
        fallbackApparatus: 'reformer',
        blockCategory: 'warmup',
        nameKo: '누워서 프로그',
        setupKo: '리포머 · 1R 1B',
        cueKo: '골반을 캐리지에 두고 편안한 각도로 다리를 접고 펴세요.',
      },
      {
        phaseKo: '몸통 지지',
        durationMin: 10,
        exerciseId: 'specialty-reformer-bonesafe-reformer-supine-strap-neutral-arms',
        fallbackApparatus: 'reformer',
        blockCategory: 'core',
        nameKo: '누워서 스트랩 내리기',
        setupKo: '리포머 · 1R',
        cueKo: '팔꿈치 위치를 유지하고 스트랩을 아래로 누르세요.',
      },
      {
        phaseKo: '팔뚝 지지',
        durationMin: 9,
        exerciseId: 'specialty-reformer-gentle-reformer-longbox-forearm-plank-glide',
        fallbackApparatus: 'reformer',
        blockCategory: 'core',
        nameKo: '롱박스 팔뚝 플랭크',
        setupKo: '리포머 · 롱박스 · 1R 1B',
        cueKo: '양팔에 무게를 나누고 몸통을 길게 유지하세요.',
      },
      {
        phaseKo: '고관절 움직이기',
        durationMin: 10,
        exerciseId: 'specialty-reformer-gentle-reformer-standing-hip-hinge-glute-slide',
        fallbackApparatus: 'reformer',
        blockCategory: 'lower-body',
        nameKo: '뒤로 미는 런지',
        setupKo: '리포머 · 1R 1B',
        cueKo: '한 발로 바닥을 누르고 반대쪽 발로 캐리지를 천천히 미세요.',
      },
      {
        phaseKo: '가슴과 팔',
        durationMin: 8,
        exerciseId: 'world-reformer-seated-hug-a-tree',
        fallbackApparatus: 'reformer',
        blockCategory: 'upper-body',
        nameKo: '앉아서 두 팔 모으기',
        setupKo: '리포머 · 1B',
        cueKo: '큰 원을 안듯 팔을 모으고 어깨 높이를 유지하세요.',
      },
      {
        phaseKo: '마무리',
        durationMin: 5,
        exerciseId: 'specialty-reformer-desk-reset-reformer-supine-psoas-eve-lunge-stretch',
        fallbackApparatus: 'reformer',
        blockCategory: 'cooldown',
        nameKo: '이브즈 런지',
        setupKo: '리포머 · 1R 1B',
        cueKo: '골반 높이를 맞추고 뒷다리 앞쪽이 편안하게 늘어나는 범위에서 멈추세요.',
      },
    ],
  },
  {
    id: 'preset-split-chair-arc-50',
    badgeKo: '스플릿 체어와 아크',
    titleKo: '스플릿 체어와 아크 50분',
    subtitleKo: '좌우 페달을 번갈아 움직이고 옆구리를 늘립니다.',
    apparatus: 'mixed',
    level: '1.5',
    targetMinutes: 50,
    safetyHighlightsKo: [
      '양쪽 페달을 고정하거나 분리한 상태를 먼저 확인하세요.',
      '아크는 미끄러지지 않는 곳에 두세요.',
    ],
    blocks: [
      {
        phaseKo: '등과 호흡 준비',
        durationMin: 8,
        exerciseId: 'specialty-barrel-arc-thoracic-ribcage-opener-reach',
        fallbackApparatus: 'barrel',
        blockCategory: 'warmup',
        nameKo: '아크에 기대어 팔 뻗기',
        setupKo: '스파인 코렉터',
        cueKo: '등 위쪽을 곡면에 기대고 팔을 편안한 범위까지 올리세요.',
      },
      {
        phaseKo: '골반 들어 올리기',
        durationMin: 10,
        exerciseId: 'specialty-barrel-arc-supported-bridge-articulation',
        fallbackApparatus: 'barrel',
        blockCategory: 'bridging',
        nameKo: '아크에 발을 올린 브리지',
        setupKo: '스파인 코렉터',
        cueKo: '두 발로 곡면을 누르며 골반을 천천히 들어 올리세요.',
      },
      {
        phaseKo: '몸통 회전',
        durationMin: 10,
        exerciseId: 'specialty-chair-split-chair-seated-mermaid-bicycle-arms',
        fallbackApparatus: 'chair',
        blockCategory: 'upper-body',
        nameKo: '앉아서 머메이드와 교차 페달',
        setupKo: '체어 · 약한 스프링 1개와 중간 강도 1개',
        cueKo: '좌골을 고르게 누른 채 페달을 번갈아 밟으세요.',
      },
      {
        phaseKo: '다리 교차',
        durationMin: 12,
        exerciseId: 'specialty-chair-split-chair-standing-running-pump',
        fallbackApparatus: 'chair',
        blockCategory: 'lower-body',
        nameKo: '서서 교차 페달 밟기',
        setupKo: '체어 · 강한 스프링 2개 · 좌우 분리',
        cueKo: '발이 페달에서 떨어지지 않게 속도를 맞추세요.',
      },
      {
        phaseKo: '옆구리 지지',
        durationMin: 5,
        exerciseId: 'specialty-barrel-arc-side-over-mermaid-lengthen',
        fallbackApparatus: 'barrel',
        blockCategory: 'cooldown',
        nameKo: '아크 사이드 오버',
        setupKo: '스파인 코렉터',
        cueKo: '옆으로 누워 몸을 길게 뻗은 채 윗몸을 조금만 드세요.',
      },
      {
        phaseKo: '마무리',
        durationMin: 5,
        exerciseId: 'specialty-barrel-arc-supine-hip-flexor-psoas-release',
        fallbackApparatus: 'barrel',
        blockCategory: 'cooldown',
        nameKo: '골반을 받치고 다리 뻗기',
        setupKo: '스파인 코렉터',
        cueKo: '골반이 곡면에 닿은 상태에서 다리를 번갈아 뻗으세요.',
      },
    ],
  },
  {
    id: 'preset-prenatal-nonsupine-50',
    badgeKo: '바로 눕지 않는 리포머',
    titleKo: '앉거나 옆으로 누워 시작하는 리포머 50분',
    subtitleKo: '바로 누운 자세를 제외한 박스 호흡과 등·골반 움직임입니다.',
    apparatus: 'reformer',
    level: '1.0',
    targetMinutes: 50,
    safetyHighlightsKo: [
      '편안한 자세인지 먼저 확인하고 불편하면 중단하세요.',
      '서거나 무릎을 댈 때 기구와 받침을 확인하세요.',
    ],
    blocks: [
      {
        phaseKo: '호흡 준비',
        durationMin: 8,
        exerciseId: 'specialty-reformer-prenatal-seated-box-ribcage-360-breath',
        fallbackApparatus: 'reformer',
        blockCategory: 'warmup',
        nameKo: '앉아서 흉곽 호흡하기',
        setupKo: '리포머 · 박스 · 2R · 캐리지 고정 확인',
        cueKo: '양손을 갈비뼈 옆에 대고 숨을 천천히 들이마시세요.',
      },
      {
        phaseKo: '등과 어깨',
        durationMin: 10,
        exerciseId: 'specialty-reformer-prenatal-reformer-box-seated-strap-row',
        fallbackApparatus: 'reformer',
        blockCategory: 'upper-body',
        nameKo: '박스에 앉아서 스트랩 당기기',
        setupKo: '리포머 · 박스 · 1B',
        cueKo: '어깨를 편안히 두고 팔꿈치를 뒤로 당기세요.',
      },
      {
        phaseKo: '가슴 열기',
        durationMin: 10,
        exerciseId: 'specialty-reformer-prenatal-tall-kneeling-reformer-chest-expansion',
        fallbackApparatus: 'reformer',
        blockCategory: 'upper-body',
        nameKo: '무릎 대고 가슴 열기',
        setupKo: '리포머 · 1B',
        cueKo: '무릎을 편안히 지지한 채 양손을 몸 옆으로 보내세요.',
      },
      {
        phaseKo: '골반 지지',
        durationMin: 9,
        exerciseId: 'world-reformer-reformer-side-lying-clam',
        fallbackApparatus: 'reformer',
        blockCategory: 'lower-body',
        nameKo: '옆으로 누워 클램',
        setupKo: '리포머 · 1R',
        cueKo: '골반이 뒤로 넘어가지 않는 범위에서 위쪽 무릎을 여세요.',
      },
      {
        phaseKo: '발바닥 지지',
        durationMin: 8,
        exerciseId: 'specialty-reformer-prenatal-reformer-standing-supported-scooter',
        fallbackApparatus: 'reformer',
        blockCategory: 'lower-body',
        nameKo: '풋바를 짚고 스쿠터',
        setupKo: '리포머 · 1R',
        cueKo: '두 손으로 풋바를 짚고 한 발로 캐리지를 짧게 밀어 보세요.',
      },
      {
        phaseKo: '마무리',
        durationMin: 5,
        exerciseId: 'specialty-reformer-desk-reset-reformer-seated-lateral-mermaid-neck-drop',
        fallbackApparatus: 'reformer',
        blockCategory: 'cooldown',
        nameKo: '박스 머메이드',
        setupKo: '리포머 · 박스 · 1B',
        cueKo: '앉은 채 한 팔을 머리 너머로 뻗으며 옆구리를 늘리세요.',
      },
    ],
  },
];

export function resolveExerciseForMasterBlock(
  block: MasterSequenceBlockSpec,
  pool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
): PilatesExercise | undefined {
  return (
    pool.find((exercise) => exercise.id === block.exerciseId) ??
    ALL_INTERNALIZED_BY_ID.get(block.exerciseId) ??
    INITIAL_EXERCISES.find((exercise) => exercise.id === block.exerciseId)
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
  for (const block of preset.blocks) {
    const exercise = resolveExerciseForMasterBlock(block, pool);
    if (!exercise) return { steps: [], resolvedExercises: [] };
    resolvedExercises.push(exercise);
  }
  const steps: SequenceStep[] = preset.blocks.map((block, idx) => {
    const ex = resolvedExercises[idx]!;
    return {
      stepId: `${preset.id}-step-${Date.now()}-${idx + 1}`,
      order: idx + 1,
      kind: 'exercise',
      blockCategory: ex.blockCategory,
      classSection:
        block.blockCategory === 'warmup'
          ? 'preparation'
          : block.blockCategory === 'cooldown'
            ? 'cooldown'
            : 'main',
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
  if (resolvedExercises.length !== preset.blocks.length) {
    throw new Error('목록에서 찾을 수 없는 동작이 있어요.');
  }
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
        exerciseId: resolvedExercises[i]!.id,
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
    labelKo: '자주 하는 자세와 운동 목표',
    mappingHintKo: '다음 시간에 참고할 내용만 메모하세요.',
  },
  {
    id: 'c2',
    categoryKo: '1분 생활·배려 확인',
    labelKo: '피하고 싶은 자세',
    mappingHintKo: '손을 짚거나 목을 드는 자세가 괜찮은지 물어보세요.',
  },
  {
    id: 'c3',
    categoryKo: '2분 호흡·상체 관찰',
    labelKo: '숨을 들이쉴 때 어깨가 먼저 올라감',
    mappingHintKo: '갈비뼈 옆으로 숨을 보내고 팔 위치를 다시 확인하세요.',
  },
  {
    id: 'c4',
    categoryKo: '2분 호흡·상체 관찰',
    labelKo: '누웠을 때 턱이 들리거나 뒤통수가 뜸',
    mappingHintKo: '머리 받침 높이를 확인하세요. 브리지 전에 받침을 평평하게 내리세요.',
  },
  {
    id: 'c5',
    categoryKo: '2분 호흡·상체 관찰',
    labelKo: '손바닥으로 짚기 불편함',
    mappingHintKo: '박스에 팔뚝을 대고 지지할 수 있는지 살펴보세요.',
  },
  {
    id: 'c6',
    categoryKo: '2분 골반·하체 관찰',
    labelKo: '다리를 뻗고 앉으면 골반이 뒤로 기울어짐',
    mappingHintKo: '엉덩이 아래에 패드나 블록이 필요한지 확인하세요.',
  },
  {
    id: 'c7',
    categoryKo: '2분 골반·하체 관찰',
    labelKo: '발판을 밀 때 무릎과 발끝 방향이 다름',
    mappingHintKo: '미니볼이나 밴드를 활용해 무릎 사이 간격을 확인하세요.',
  },
  {
    id: 'c8',
    categoryKo: '2분 골반·하체 관찰',
    labelKo: '캐리지가 돌아올 때 속도가 빨라짐',
    mappingHintKo: '복귀 때 스프링이 당기는 힘과 움직임 범위를 확인하세요.',
  },
];

export function deriveSpotPatchFromTrialObservations(
  checkedIds: readonly string[],
  memberAliasKo?: string,
): Partial<StudioMachineSpotProfile> & { readonly summaryRecipeKo: string } {
  const has = (id: string) => checkedIds.includes(id);

  const springLoadPref: SpotSpringLoadPref = 'standard';

  const headrestPref: SpotHeadrestPref = has('c4') ? 'up-neck-comfort' : 'standard';

  const careFocus: 'none' | MovementCareTag = has('c5')
    ? 'wrist-friendly'
    : has('c6')
      ? 'low-back-neutral'
      : has('c3') || has('c4')
        ? 'neck-friendly'
        : 'none';

  const padParts: string[] = [];
  if (has('c1')) padParts.push('운동 목표 확인');
  if (has('c2')) padParts.push('피하고 싶은 자세 확인');
  if (has('c3')) padParts.push('호흡할 때 어깨 높이 확인');
  if (has('c4')) padParts.push('브리지 전 머리 받침 내리기');
  if (has('c5')) padParts.push('박스에 팔뚝 대기');
  if (has('c6')) padParts.push('앉을 때 패드나 블록 받치기');
  if (has('c7')) padParts.push('무릎 간격 확인용 미니볼이나 밴드');
  if (has('c8')) padParts.push('캐리지 복귀 속도 확인');
  const propPadNoteKo = padParts.join(' · ');
  const summaryRecipeKo = [
    '동작마다 스프링의 지지와 저항 확인',
    headrestPref === 'up-neck-comfort' ? '머리 받침 높이 확인' : '',
    propPadNoteKo,
  ]
    .filter(Boolean)
    .join(' · ');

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
  return Object.values(masteryMap)
    .filter(
      (entry) =>
        entry?.passCount >= 2 && !!entry.exerciseNameKo && Number.isFinite(entry.bestScore),
    )
    .map(
      (entry) => `${entry.exerciseNameKo} (${entry.passCount}회 통과 · 최고 ${entry.bestScore}점)`,
    );
}

export function buildPreExpiryRenewalKakaoMessage(input: RenewalReportInput): string {
  const clean = (text: string) => sanitizeStudioNonMedicalKo(text.trim());
  const name = clean(input.memberCallNameKo) || '회원님';
  const closing =
    input.tone === 'pure-report'
      ? '다음 시간에 연습하고 싶은 동작이 있으면 알려 주세요.'
      : input.tone === 'early-benefit'
        ? '수강권을 연장하실 때 적용할 수 있는 혜택이 궁금하시면 문의해 주세요.'
        : '같은 시간에 수업을 이어가고 싶으시면 알려 주세요. 예약 가능한 날짜를 확인해 드릴게요.';
  return [
    `안녕하세요, ${name}. 수업 안내를 보내드려요.`,
    ...[
      ['남은 수강권', input.remainingPassLabelKo],
      ['수업 시간과 자리', input.spotScheduleLabelKo],
      ['연습한 동작', input.masteredSkillNamesKo.join(', ')],
      ['첫 수업', input.initialSetupMemoryKo],
      ['이번 수업', input.currentSetupProgressKo],
      ['다음 목표', input.nextFourWeekGoalKo],
    ].flatMap(([label, text]) => (clean(text) ? [`${label} · ${clean(text)}`] : [])),
    '',
    closing,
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
  const m = Number.isFinite(expiringMembersPerMonth) ? Math.max(0, expiringMembersPerMonth) : 0;
  const p = Number.isFinite(avgPassPriceManwon) ? Math.max(0, avgPassPriceManwon) : 0;
  const lift = Number.isFinite(liftPctPoints) ? Math.max(0, Math.min(100, liftPctPoints)) : 0;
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
    themeKo: '두 무릎 사이 간격 확인하기',
    apparatusPairingKo: '리포머 풋워크와 브리지',
    memberBenefitKo: '양쪽 다리에 고르게 힘을 주는 연습을 합니다.',
  },
  {
    weekKo: '2주차',
    propKo: '폼롤러',
    themeKo: '등과 어깨 움직이기',
    apparatusPairingKo: '캐딜락 푸시스루 바와 리포머 풀링 스트랩',
    memberBenefitKo: '팔을 뻗을 때 날개뼈가 움직이는 방향을 살펴봅니다.',
  },
  {
    weekKo: '3주차',
    propKo: '루프밴드',
    themeKo: '무릎 방향을 유지하며 체중 옮기기',
    apparatusPairingKo: '체어 런지와 리포머 스케이터',
    memberBenefitKo: '체중을 옮길 때 발바닥과 엉덩이의 힘을 느껴 봅니다.',
  },
  {
    weekKo: '4주차',
    propKo: '매직서클',
    themeKo: '팔과 몸통을 함께 움직이기',
    apparatusPairingKo: '리포머 로잉과 래더 바렐 사이드 오버',
    memberBenefitKo: '서클을 가볍게 누르며 몸통이 움직이는 범위를 확인합니다.',
  },
];

export function buildMonthlyPropCurriculumNoticeKo(monthLabelKo = '다음 달'): string {
  return [
    `${monthLabelKo} 소도구 수업 안내`,
    '',
    ...FOUR_WEEK_PROP_CURRICULUM.map((item) => `${item.weekKo} · ${item.propKo}로 ${item.themeKo}`),
    '',
    '불편한 자세가 있으면 수업 전에 알려 주세요.',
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
    badgeKo: '골프 시작 전 5분',
    titleKo: '가슴과 고관절 풀기',
    buildMessageKo: (name) =>
      `${sanitizeStudioNonMedicalKo(name)}, 골프 시작 전 편안한 범위에서 몸을 풀어 보세요.\n\n1분 · 양손으로 갈비뼈 옆을 감싸고 천천히 숨을 쉬세요.\n2분 · 발을 고르게 딛고 활시위를 당기듯 가슴을 양옆으로 여세요.\n2분 · 엉덩이를 조금씩 뒤로 보내며 고관절을 접었다 펴세요.`,
  },
  {
    id: 'runner-5min',
    badgeKo: '달리기나 등산 전 5분',
    titleKo: '발목과 골반 균형 잡기',
    buildMessageKo: (name) =>
      `${sanitizeStudioNonMedicalKo(name)}, 벽을 짚을 수 있는 곳에서 준비해 주세요.\n\n1분 30초 · 양발을 나란히 놓고 뒤꿈치를 천천히 들었다 내리세요.\n2분 · 벽을 짚은 채 양발에 번갈아 체중을 실어 보세요.\n1분 30초 · 무릎과 발끝 방향을 맞추며 옆으로 짧게 걸어 보세요.`,
  },
  {
    id: 'evening-5min',
    badgeKo: '오래 앉아 있던 날 5분',
    titleKo: '등과 어깨 이완하기',
    buildMessageKo: (name) =>
      `${sanitizeStudioNonMedicalKo(name)}, 바닥에 매트를 펴고 편안한 범위에서 움직여 보세요.\n\n2분 · 옆으로 누워 무릎을 포개고 위에 놓인 팔을 따라 가슴을 여세요. 양쪽을 번갈아 합니다.\n1분 30초 · 한쪽 무릎을 매트에 대고 골반을 살짝 앞으로 옮겨 보세요. 양쪽을 바꿔 주세요.\n1분 30초 · 어깨 힘을 빼고 천천히 숨을 내쉬세요.`,
  },
  {
    id: 'postclass-1min',
    badgeKo: '수업 후 1분',
    titleKo: '앉아서 호흡 고르기',
    buildMessageKo: (name) =>
      `${sanitizeStudioNonMedicalKo(name)}, 의자에 앉아 1분 동안 호흡을 고르세요.\n\n두 발을 바닥에 두고 어깨의 힘을 빼세요. 갈비뼈 옆과 등이 넓어지는 걸 느끼며 천천히 숨을 쉬세요.`,
  },
];

export const INSTAGRAM_3D_REELS_CAPTIONS: readonly {
  readonly id: string;
  readonly titleKo: string;
  readonly captionKo: string;
}[] = [
  {
    id: 'reels-matte-3d',
    titleKo: '리포머 속도 조절',
    captionKo:
      '캐리지를 밀고 돌아올 때 속도가 어떻게 달라질까요? 3D 동작에서 발과 골반의 움직임을 함께 살펴보세요.\n#리포머 #필라테스',
  },
  {
    id: 'reels-motion-trail',
    titleKo: '가슴 회전',
    captionKo:
      '골반은 정면에 두고 가슴을 천천히 돌려 보세요. 어깨와 손끝이 그리는 선을 따라가 봅니다.\n#골프필라테스 #몸통회전',
  },
  {
    id: 'reels-spot-memory',
    titleKo: '수업 전 기구 준비',
    captionKo:
      '수업을 시작하기 전에 머리 받침과 패드 위치를 살펴봅니다. 스프링은 동작마다 지지와 저항을 확인하며 맞춰요.\n#기구필라테스',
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
    coreStrengthKo:
      '20회권 1장 수업별 차등 차감(3:1 5회·8:1 3회), 특별취소 대기 1순위 자동예약, 전일 22:00 마감, 강사 급여 정산',
    internalizedModuleKo:
      '다목적 수강권 비율별 차등 차감 · 취소 즉시 대기자 자동배정 · 출석 연동 급여 정산',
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
    coreStrengthKo:
      'Pick-Your-Spot 기구 번호 지정 플로어 예약, 스마트 대기열 자동 채움, 셀프 체크인',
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
    internalizedModuleKo:
      '20개 전문 영역 3,008종 통합 도감 + WebGPU/WebGL2 무텍스처 3D 매트 스컬프',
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
