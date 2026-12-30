import { ORIGINAL_MOVEMENTS } from './originalMovements';
import { EXPANDED_MOVEMENTS } from './expandedMovements';
import type { PilatesExercise, ExerciseLayers } from '../types/pilates';
import {
  WORLD_NEW_ATOMIC_SEEDS,
  type CommonFaultCorrection,
  type ExerciseAnatomyInsight,
} from './worldPilatesAtomicSeeds';
import { WORLD_FUSION_AND_ADVANCED_SEEDS } from './worldPilatesFusionAndAdvancedSeeds';

type SourceExercise = PilatesExercise & {
  readonly tier?: 'atomic' | 'variation';
  readonly variationKind?: string;
  readonly anatomyInsight?: ExerciseAnatomyInsight;
};

// Only built-in source rows enter this pass. A changed title, a custom copy or a
// new catalog entry needs its own review. Video metadata and stored notes stay intact.
const originals: Readonly<Record<string, readonly [name: string, title?: string]>> = {
  'original-reformer-supine-breath': ['캐리지 호흡 & 암 아크'],
  'original-mat-rib-breath': ['누워서 호흡 관찰'],
  'original-cadillac-table-breath': ['캐딜락 테이블 호흡'],
  'original-chair-seated-breath': ['체어 시티드 호흡'],
  'original-barrel-standing-breath': ['바렐 앞 스탠딩 호흡'],
  'original-reformer-parallel-footwork': ['패럴렐 풋워크'],
  'original-mat-pelvic-clock': ['골반 시계'],
  'original-cadillac-pelvic-rock': ['테이블 골반 록'],
  'original-chair-seated-pelvic-rock': ['체어 시티드 골반 록'],
  'original-barrel-supported-ankle': ['래더 지지 발목 움직임'],
  'original-reformer-supported-bridge': ['리포머 브리지 준비'],
  'original-mat-ankle-reach': ['서서 발목 움직임'],
  'original-cadillac-table-ankle': ['테이블 발목 플렉스 & 포인트'],
  'original-chair-seated-pedal-press': ['체어 양발 페달 프레스'],
  'original-barrel-seated-spine-reach': ['바렐 시티드 스파인 리치'],
  'original-reformer-supine-arm-press': ['누워서 스트랩 암 프레스'],
  'original-mat-bridge': ['매트 브리지'],
  'original-cadillac-table-bridge': ['캐딜락 테이블 브리지'],
  'original-chair-alternating-pedal': ['체어 교대 풋워크'],
  'original-barrel-supported-arm-reach': ['바렐 지지 암 리치'],
  'original-reformer-seated-row': ['박스 시티드 로우'],
  'original-mat-heel-slide': ['힐 슬라이드'],
  'original-cadillac-table-knee-fold': ['테이블 니 폴드'],
  'original-chair-seated-knee-lift': ['체어 시티드 니 리프트'],
  'original-barrel-standing-rotation': ['래더 지지 몸통 회전'],
  'original-reformer-side-lying-press': ['사이드 라잉 레그 프레스'],
  'original-mat-knee-fold': ['니 폴드'],
  'original-cadillac-seated-roll-back': ['시티드 롤백 준비'],
  'original-chair-seated-arm-arc': ['체어 시티드 암 아크'],
  'original-barrel-standing-hip-extension': ['래더 지지 힙 익스텐션'],
  'original-reformer-box-swan-prep': ['롱박스 등 리치'],
  'original-mat-chest-lift': ['체스트 리프트'],
  'original-cadillac-arm-spring-press': ['누워서 암 스프링 프레스'],
  'original-chair-seated-spine-twist': ['체어 시티드 스파인 트위스트'],
  'original-barrel-standing-side-reach': ['래더 지지 사이드 레그 리치'],
  'original-reformer-strap-frog': ['스트랩 프로그 준비'],
  'original-mat-single-leg-stretch': ['싱글 레그 스트레치 준비'],
  'original-cadillac-seated-rotation': ['앉아서 흉곽 회전'],
  'original-chair-sit-to-stand': ['체어 앉았다 일어서기'],
  'original-barrel-supported-swan': ['바렐 스완 준비'],
  'original-mat-seated-arm-reach': ['앉아서 암 리치'],
  'original-cadillac-side-leg-reach': ['테이블 사이드 레그 리치'],
  'original-chair-supported-calf-raise': ['체어 지지 카프 레이즈'],
  'original-barrel-supported-side-bend': ['바렐 사이드 벤드 준비'],
  'original-mat-band-row': ['밴드 시티드 로우'],
  'original-cadillac-quadruped-slide': ['테이블 네발기기 슬라이드'],
  'original-chair-incline-support': ['체어 고정 좌면 플랭크 준비'],
  'original-barrel-standing-side-stretch': ['바렐 스탠딩 사이드 리치'],
  'original-mat-side-leg-lift': ['옆으로 누워 다리 들기'],
  'original-cadillac-prone-back-reach': ['테이블 스완 준비'],
  'original-chair-seated-back-reach': ['체어 시티드 가슴 리치'],
  'original-mat-clam': ['사이드 클램'],
  'original-cadillac-seated-side-reach': ['캐딜락 시티드 사이드 리치'],
  'original-chair-seated-mermaid': ['체어 시티드 머메이드'],
  'original-mat-quadruped-reach': ['네발기기 팔·다리 리치'],
  'original-mat-forearm-plank': ['무릎 지지 플랭크'],
  'original-mat-swan-prep': ['매트 스완 준비'],
  'original-mat-swimming-prep': ['스위밍 준비'],
  'original-mat-mermaid': ['매트 머메이드'],
  'original-mat-open-book': ['사이드 오픈 북'],
  'ex-warmup-01': ['펠빅 클락 & 흉식 호흡 임프린팅', '골반 시계와 갈비뼈 호흡'],
  'ex-warmup-02': [
    '캐딜락 롤다운 바 흉추 모빌리티 & 캣 스트레치',
    '캐딜락 롤다운 바로 등 말고 펴기',
  ],
  'ex-warmup-03': ['매트 폼롤러 흉추 릴리즈 & 립케이지 암써클', '폼롤러로 윗등 펴고 팔 원 그리기'],
  'ex-footwork-01': [
    '리포머 클래식 풋워크 4종 & 카프레이즈/프랜싱',
    '리포머 풋워크 네 가지와 뒤꿈치 들기',
  ],
  'ex-footwork-02': [
    '써클링 와이드 세컨드 & 내전근/외전근 풋워크',
    '매직서클 끼고 발 넓게 딛는 풋워크',
  ],
  'ex-footwork-03': [
    '운다 체어 시티드 & 스탠딩 풋워크 프레스',
    '운다 체어 앉은 자세와 선 자세 풋워크',
  ],
  'ex-bridging-01': [
    '리포머 아티큘레이팅 펠빅 리프트 & 햄스트링 컬',
    '리포머 골반 말아 올리고 무릎 접기',
  ],
  'ex-bridging-02': ['캐딜락 타워 바 파라키트 & 숄더 브릿지', '캐딜락 양발 타워 브리지'],
  'ex-core-01': ['리포머 수파인 암워크 & 헌드레드 시리즈', '리포머 누워서 팔로 누르기와 헌드레드'],
  'ex-core-02': [
    '숏박스 앱 시리즈 (라운드백 · 플랫백 · 오블리크 트위스트)',
    '숏박스 등 말기와 펴기, 몸통 돌리기',
  ],
  'ex-core-03': ['매트 필라테스 앱 파이브 (Ab Series of 5)', '매트 복부 다섯 동작'],
  'ex-upper-01': [
    '리포머 닐링 체스트 익스팬션 & 스파인 트위스트/허그어트리',
    '리포머 무릎 대고 가슴 열기와 회전',
  ],
  'ex-upper-02': ['리포머 백 로잉 & 프론트 로잉 (써브 어 트레이 & 쉐이브)', '리포머 앞뒤 로잉'],
  'ex-upper-03': ['캐딜락 암 스프링 스탠딩 펀치 & 트라이셉스 프레스', '캐딜락 서서 펀치와 팔 펴기'],
  'ex-lower-01': ['리포머 스탠딩 스쿠터 & 이브스 런지', '리포머 스쿠터와 이브스 런지'],
  'ex-lower-02': ['리포머 스탠딩 사이드 스플릿 & 스케이터', '리포머 사이드 스플릿과 스케이터'],
  'ex-lower-03': [
    '운다 체어 스탠딩 포워드 런지 & 마운틴 클라이머',
    '운다 체어 런지와 마운틴 클라이머',
  ],
  'ex-plank-01': [
    '리포머 롱 스트레치 & 엘리펀트 / 니 스트레치',
    '리포머 롱 스트레치와 엘리펀트, 니 스트레치',
  ],
  'ex-plank-02': ['운다 체어 파이크(Pike) & 플랭크 풀업', '운다 체어 파이크와 플랭크 풀업'],
  'ex-extension-01': [
    '리포머 롱박스 풀링 스트랩 & 티-스트랩 스완',
    '리포머 롱박스 스트랩 당기기와 스완',
  ],
  'ex-extension-02': ['래더 바렐 스완 다이브 & 백 익스텐션', '래더 바렐 스완 다이브와 등 펴기'],
  'ex-straps-01': [
    '리포머 핏인스트랩 (프로그 · 레그써클 · 피터팬 · 숏스파인)',
    '리포머 발 스트랩 네 동작',
  ],
  'ex-straps-02': [
    '캐딜락 레그 스프링 프로그 & 에어플레인 써클',
    '캐딜락 다리 스프링 프로그와 에어플레인',
  ],
  'ex-cooldown-01': [
    '리포머 머메이드 측굴 스트레치 & 흉추 로테이션',
    '리포머 머메이드와 가슴 돌리기',
  ],
  'ex-cooldown-02': ['스탠딩 척추 롤다운 & 센터링 호흡 피날레', '서서 롤다운과 마무리 호흡'],
  'ex-core-04': ['리포머 리버스 앱스 & 닐링 크런치', '리포머 무릎 대고 리버스 크런치'],
  'ex-lower-04': [
    '리포머 사이드 라잉 스트랩 싱글 레그 시리즈',
    '리포머 옆으로 누워 한 발로 스트랩 밀기',
  ],
  'ex-kr-reformer-01': [
    '[국내 시퀀스] 정혜선 원장 리포머 50분 오프닝 풋워크 & 브릿지 연결',
    '리포머 풋워크와 브리지',
  ],
  'ex-kr-cadillac-01': [
    '[국내 시퀀스] 단필라 캐딜락 푸쉬스루바 척추 분절 & 티저 플로우',
    '캐딜락 푸시스루 바로 등 말기와 티저',
  ],
  'ex-kr-reformer-02': [
    '[국내 매운맛] 지영쌤 리포머 런지 & 아라베스크 힙 폭격 시퀀스',
    '리포머 런지와 아라베스크',
  ],
  'ex-kr-barrel-01': [
    '[국내 시퀀스] 혀니쌤 래더 바렐 + 미니볼 사이드 밴드 & 스완 신전',
    '래더 바렐 미니볼로 옆구리 늘리기와 스완',
  ],
  'ex-kr-reformer-03': [
    '[국내 시퀀스] 혀니쌤 리포머 스트랩 팔뚝 슬리밍 트라이셉스 & 로잉',
    '리포머 스트랩으로 팔 펴기와 로잉',
  ],
  'ex-kr-chair-01': [
    '[국내 시퀀스] Today Sequence 운다 체어 페달 플랭크 & 파이크 코어',
    '운다 체어 페달 플랭크와 파이크',
  ],
  'ex-kr-reformer-04': [
    '[국내 30분 플로우] 유진쌤 리포머 상·하체 통합 코어 협응 시퀀스',
    '리포머 팔과 다리 함께 움직이기',
  ],
  'ex-kr-cadillac-02': [
    '[국내 시퀀스] 서아앤헤이즐 캐딜락 레그 스프링 프로그 & 시저스',
    '캐딜락 다리 스프링 프로그와 시저스',
  ],
  'ex-global-reformer-01': [
    '[해외 마스터] Dez Fit 리포머 45분 인터미디어트 전신 스컬프 플로우',
    '리포머 매직서클로 전신 움직이기',
  ],
  'ex-global-reformer-02': [
    '[해외 BASI] Flow with Mira 15분 코르셋 딥코어 & 척추 분절 루틴',
    '리포머 복부 힘으로 등 말고 펴기',
  ],
  'ex-global-reformer-03': [
    '[해외 공식] Balanced Body 리포머 기초 스트렝스 & 스트레치 플로우',
    '리포머 기초 근력과 스트레칭',
  ],
  'expanded-mat-hundred': ['매트 헌드레드'],
  'expanded-mat-roll-up': ['매트 롤업'],
  'expanded-mat-single-leg-circle': ['매트 싱글 레그 서클'],
  'expanded-mat-double-leg-kick': ['매트 더블 레그 킥'],
  'expanded-mat-hip-circles': ['매트 힙 서클'],
  'expanded-mat-kneeling-side-kicks': ['닐링 사이드 킥'],
  'expanded-mat-leg-pull-front': ['레그 풀 프런트'],
  'expanded-mat-leg-pull-back': ['레그 풀 백'],
  'expanded-mat-side-bend': ['매트 사이드 벤드'],
  'expanded-mat-side-kicks': ['사이드 킥 프런트·백'],
  'expanded-mat-thigh-stretch': ['매트 싸이 스트레치'],
  'expanded-mat-swimming': ['매트 스위밍'],
  'expanded-mat-rocking': ['매트 로킹'],
  'expanded-mat-footwork': ['매트 풋워크'],
  'expanded-mat-half-roll-back': ['매트 하프 롤백'],
  'expanded-reformer-elephant': ['리포머 엘리펀트'],
  'expanded-reformer-long-stretch': ['리포머 롱 스트레치'],
  'expanded-reformer-up-stretch': ['리포머 업 스트레치'],
  'expanded-reformer-long-back-stretch': ['리포머 롱 백 스트레치'],
  'expanded-reformer-arm-circles': ['리포머 닐링 암 서클'],
  'expanded-reformer-rowing-sternum': ['리포머 로잉 1 · 스터넘'],
  'expanded-reformer-rowing-90': ['리포머 로잉 2 · 90도'],
  'expanded-reformer-rowing-from-chest': ['리포머 로잉 3 · 프롬 체스트'],
  'expanded-reformer-rowing-from-hips': ['리포머 로잉 4 · 프롬 힙스'],
  'expanded-reformer-rowing-shave': ['리포머 로잉 5 · 셰이브'],
  'expanded-reformer-rowing-hug': ['리포머 로잉 6 · 허그'],
  'expanded-reformer-hamstring-curl': ['롱박스 햄스트링 컬'],
  'expanded-reformer-thigh-stretch': ['리포머 싸이 스트레치'],
  'expanded-reformer-stomach-massage-hands-back': ['스터먹 마사지 · 핸즈 백'],
  'expanded-reformer-single-leg-elephant': ['리포머 싱글 레그 엘리펀트'],
  'expanded-cadillac-standing-butterfly': ['캐딜락 스탠딩 버터플라이'],
  'expanded-cadillac-standing-fencing': ['캐딜락 스탠딩 펜싱'],
  'expanded-cadillac-roll-back-biceps': ['롤백 바 바이셉 컬'],
  'expanded-cadillac-roll-back-shave': ['롤백 바 셰이브'],
  'expanded-cadillac-roll-back-zip-up': ['롤백 바 집 업'],
  'expanded-cadillac-roll-back-side-arm': ['롤백 바 사이드 암'],
  'expanded-cadillac-roll-back-thigh-stretch': ['롤백 바 싸이 스트레치'],
  'expanded-cadillac-leg-springs-bicycle': ['캐딜락 레그 스프링 바이시클'],
  'expanded-cadillac-leg-springs-beats': ['캐딜락 레그 스프링 비츠'],
  'expanded-cadillac-side-leg-springs-front-back': ['캐딜락 사이드 레그 스프링 프런트·백'],
  'expanded-cadillac-side-leg-springs-up-down': ['캐딜락 사이드 레그 스프링 업·다운'],
  'expanded-cadillac-kneeling-side-bend': ['푸시스루 바 닐링 사이드 벤드'],
  'expanded-chair-swan': ['체어 프론 스완'],
  'expanded-chair-kneeling-push-down': ['체어 닐링 푸시다운'],
  'expanded-chair-push-down-front': ['체어 스탠딩 푸시다운'],
  'expanded-chair-push-down-one-arm': ['체어 원 암 프런트 푸시다운'],
  'expanded-chair-side-pull-up': ['체어 사이드 풀업'],
  'expanded-chair-long-back-arm': ['체어 롱 백 암'],
  'expanded-chair-table': ['체어 테이블'],
  'expanded-chair-mermaid-kneeling': ['체어 닐링 머메이드'],
  'expanded-chair-single-arm-twist': ['체어 싱글 암 트위스트'],
  'expanded-chair-horseback': ['체어 홀스백'],
  'expanded-barrel-arm-circles': ['바렐 암 서클'],
  'expanded-barrel-arm-hug': ['바렐 암 허그'],
  'expanded-barrel-arm-up-down': ['바렐 암 업·다운'],
  'expanded-barrel-back-stretch': ['바렐 백 스트레치'],
  'expanded-barrel-big-leg-circles': ['바렐 빅 레그 서클'],
  'expanded-barrel-horseback-jockey': ['바렐 홀스백 조키 준비'],
  'expanded-barrel-horseback': ['바렐 홀스백'],
  'expanded-barrel-swimming': ['바렐 스위밍'],
  'crawled-mat-rolling-like-a-ball': ['롤링 라이크 어 볼'],
  'crawled-mat-double-leg-stretch': ['더블 레그 스트레치'],
  'crawled-mat-spine-stretch-forward': ['스파인 스트레치 포워드'],
  'crawled-mat-open-leg-rocker': ['오픈 레그 라커'],
  'crawled-mat-corkscrew': ['코크스크류'],
  'crawled-mat-saw': ['쏘우 (척추 회전 굴곡)'],
  'crawled-mat-single-leg-kick': ['싱글 레그 킥 (프론)'],
  'crawled-mat-neck-pull': ['넥 풀'],
  'crawled-mat-jack-knife': ['잭나이프'],
  'crawled-mat-teaser-classic': ['매트 클래식 티저'],
  'crawled-mat-boomerang': ['부메랑'],
  'crawled-mat-seal': ['씰 (물개 롤링)'],
  'crawled-mat-control-balance': ['컨트롤 밸런스'],
  'crawled-mat-scissors-high': ['클래식 하이 시저스'],
  'crawled-mat-pilates-pushup': ['필라테스 스탠딩 롤다운 푸시업'],
  'crawled-reformer-stomach-massage-round': ['스터먹 마사지 · 라운드 백'],
  'crawled-reformer-stomach-massage-reach-twist': ['스터먹 마사지 · 리치 & 트위스트'],
  'crawled-reformer-short-spine-massage': ['숏 스파인 마사지'],
  'crawled-reformer-semicircle': ['세미서클 (리포머 척추 파동)'],
  'crawled-reformer-knee-stretches-round': ['니 스트레치 · 라운드 & 아치 백'],
  'crawled-reformer-knee-stretches-knees-off': ['니 스트레치 · 니즈 오프 (호버)'],
  'crawled-reformer-down-stretch': ['다운 스트레치 (닐링 신전)'],
  'crawled-reformer-tendon-stretch': ['텐던 스트레치 (리포머 파이크)'],
  'crawled-reformer-backstroke-longbox': ['롱박스 백스트로크'],
  'crawled-reformer-longbox-teaser': ['롱박스 스트랩 티저'],
  'crawled-reformer-breaststroke-longbox': ['롱박스 브레스트스트로크'],
  'crawled-reformer-horseback': ['롱박스 홀스백'],
  'crawled-reformer-shortbox-tree': ['숏박스 클라임 어 트리'],
  'crawled-reformer-snake-twist': ['스네이크 & 트위스트'],
  'crawled-reformer-front-splits': ['리포머 프론트 스플릿'],
  'crawled-reformer-russian-splits': ['리포머 러시안 스플릿'],
  'crawled-reformer-arms-in-straps-coordination': ['암 인 스트랩 & 코디네이션'],
  'crawled-reformer-side-arm-rotation': ['사이드 시티드 암 스트랩 로테이션'],
  'crawled-cadillac-monkey': ['캐딜락 몽키 (푸쉬스루 스트레치)'],
  'crawled-cadillac-teaser-pushthrough': ['캐딜락 푸쉬스루 바 티저'],
  'crawled-cadillac-tower-prep': ['캐딜락 타워 바 프렙'],
  'crawled-cadillac-spread-eagle': ['캐딜락 스프레드 이글'],
  'crawled-cadillac-hanging-pullups': ['캐딜락 하프 & 풀 행잉', '캐딜락 하프 행잉'],
  'crawled-cadillac-rolling-stomach-massage': ['캐딜락 롤링 백 스터먹 마사지'],
  'crawled-cadillac-prone-scapula-swan': ['캐딜락 프론 스완 (푸쉬스루 바)'],
  'crawled-cadillac-hip-opener-legspring': ['캐딜락 레그스프링 힙 오프너'],
  'crawled-cadillac-airplane-magician': ['캐딜락 매지션 & 돌핀 (레그스프링)'],
  'crawled-cadillac-9-essential-flow': ['캐딜락 시그니처 롤다운 & 브리딩'],
  'crawled-chair-going-up-front': ['운다 체어 고잉 업 프론트 (스텝업)'],
  'crawled-chair-going-up-side': ['운다 체어 고잉 업 사이드'],
  'crawled-chair-mountain-climber': ['운다 체어 마운틴 클라이머'],
  'crawled-chair-pull-up-hamstring3': ['운다 체어 풀업 (파이크 리프트)'],
  'crawled-chair-teaser-tricep-press': ['체어 시티드 티저 & 트라이셉 프레스'],
  'crawled-chair-standing-leg-pump': ['체어 스탠딩 레그 펌프 (정면·측면)'],
  'crawled-chair-achilles-frogs': ['체어 프로그 & 아킬레스 스트레치'],
  'crawled-chair-intermediate-core-combo': ['체어 원레그 페달 & 코어 밸런스'],
  'crawled-chair-spine-stretch-forward': ['체어 스파인 스트레치 포워드'],
  'crawled-barrel-climb-a-tree': ['래더 바렐 클라임 어 트리'],
  'crawled-barrel-shortbox-roundback': ['래더 바렐 숏박스 라운드 백'],
  'crawled-barrel-side-sit-up': ['래더 바렐 사이드 싯업'],
  'crawled-barrel-swan-dive-full': ['래더 바렐 풀 스완'],
  'crawled-barrel-grasshopper': ['래더 바렐 그래스하퍼 (후면 사슬)'],
  'crawled-barrel-side-over-opc': ['래더 바렐 사이드 오버 아크'],
  'crawled-barrel-fullbody-ladder-flow': ['래더 바렐 스탠딩 발레 스트레치 시리즈'],
  'crawled-barrel-arc-thoracic-opener': ['스파인 코렉터 & 아크 바렐 흉추 오프너'],
  'world-mat-roll-over': ['매트 롤 오버'],
  'world-mat-criss-cross': ['매트 크리스 크로스'],
  'world-mat-single-straight-leg-stretch': [
    '매트 싱글 스트레이트 레그 스트레치 (시저스)',
    '매트 두 다리 펴고 시저스',
  ],
  'world-mat-double-straight-leg-stretch': ['매트 더블 스트레이트 레그 스트레치'],
  'world-mat-swan-dive': ['매트 스완 다이브'],
  'world-mat-shoulder-bridge-classic': ['매트 클래식 숄더 브리지 킥'],
  'world-mat-spine-twist-classic': ['매트 스파인 트위스트'],
  'world-mat-side-kick-bicycle': ['사이드 킥 바이시클'],
  'world-mat-side-kick-ronde-de-jambe': [
    '사이드 킥 론드 드 잠 (큰 다리 서클)',
    '사이드 킥 다리로 큰 원 그리기',
  ],
  'world-mat-side-kick-inner-thigh-lift': ['사이드 라잉 내전근 리프트'],
  'world-mat-side-kick-beats': ['사이드 킥 더블 레그 비츠'],
  'world-mat-teaser-two': ['매트 티저 II (레그 로우어)'],
  'world-mat-teaser-three': ['매트 티저 III (전신 동시 리프트)'],
  'world-mat-crab': ['매트 크랩 (롤링 교차 밸런스)'],
  'world-mat-star-side-plank': ['매트 사이드 플랭크 스타'],
  'world-mat-breast-stroke': ['매트 브레스트 스트로크'],
  'world-mat-shell-stretch': ['매트 쉘 스트레치 (휴식·요추 이완)'],
  'world-mat-cat-cow-articulation': ['네발기기 캣-카우 척추 분절'],
  'world-mat-dead-bug-core': ['매트 데드버그 교차 안정화'],
  'world-mat-toe-taps': ['매트 테이블탑 토 탭스'],
  'world-mat-oblique-chest-lift': ['매트 오블리크 체스트 리프트'],
  'world-mat-prone-dart': ['매트 프론 다트 (흉추 신전)'],
  'world-mat-prone-heel-beats': ['매트 프론 힐 비츠 (둔근 활성화)'],
  'world-mat-inverted-v-pike': ['매트 인버티드 V 파이크 플로우'],
  'world-mat-side-plank-thread-needle': ['사이드 플랭크 스레드 더 니들'],
  'world-mat-bear-hover': ['네발기기 베어 호버 (무릎 띄우기)'],
  'world-mat-quadruped-donkey-kick': ['네발기기 둔근 힙 익스텐션 (동키 킥)'],
  'world-mat-quadruped-fire-hydrant': [
    '네발기기 파이어 하이드런트 (고관절 외전)',
    '네발 자세에서 무릎 옆으로 들기',
  ],
  'world-mat-standing-pilates-squat': ['매트 스탠딩 힌지 스쿼트 & 암 리치'],
  'world-mat-standing-curtsy-lunge': ['스탠딩 커시 런지 밸런스'],
  'world-mat-standing-pilates-v-calf-raise': ['스탠딩 필라테스 V 카프 레이즈'],
  'world-mat-seated-mermaid-rotation': ['매트 머메이드 측굴 & 흉추 로테이션'],
  'world-mat-figure-four-piriformis-stretch': ['수파인 피겨 포 둔근·이상근 이완'],
  'world-mat-miniball-thoracic-curl': ['미니볼 흉추 지지 체스트 리프트'],
  'world-mat-miniball-sacrum-scissors': ['미니볼 천골 지지 레그 시저스'],
  'world-mat-miniball-inner-thigh-bridge': ['미니볼 내전근 스퀴즈 브리지'],
  'world-mat-miniball-prone-swan-press': ['미니볼 프론 스완 프레스'],
  'world-mat-miniball-seated-c-curve': ['미니볼 시티드 C커브 롤백'],
  'world-mat-miniball-oblique-twist': ['미니볼 시티드 오블리크 트위스트'],
  'world-mat-circle-supine-hundred': ['써클링 매트 헌드레드'],
  'world-mat-circle-chest-press': ['써클링 시티드 체스트 프레스'],
  'world-mat-circle-inner-thigh-press': ['써클링 수파인 내전근 프레스'],
  'world-mat-circle-outer-thigh-abduction': ['써클링 아우터 싸이 외전 프레스'],
  'world-mat-circle-roll-up': ['써클링 매트 롤업'],
  'world-mat-circle-teaser': ['써클링 어시스트 티저'],
  'world-mat-roller-angel-arms': ['폼롤러 스파인 엔젤 암스'],
  'world-mat-roller-marching': ['폼롤러 수파인 마칭 밸런스'],
  'world-mat-roller-dead-bug': ['폼롤러 세로 데드버그'],
  'world-mat-roller-bridge-rollout': [
    '폼롤러 발 지지 브리지 & 햄스트링 롤아웃',
    '폼롤러에 발 대고 브리지와 다리 밀기',
  ],
  'world-mat-roller-prone-swan': ['폼롤러 전완 지지 프론 스완'],
  'world-mat-roller-kneeling-rollout': ['폼롤러 닐링 코어 롤아웃'],
  'world-mat-bosu-balance-squat': ['보수 돔 밸런스 스쿼트'],
  'world-mat-bosu-supine-crunch': ['보수 돔 서포트 코어 크런치'],
  'world-mat-bosu-side-plank': ['보수 돔 전완 사이드 플랭크'],
  'world-mat-bosu-prone-extension': ['보수 돔 프론 백 익스텐션'],
  'world-mat-theraband-leg-circles': ['세라밴드 핏인스트랩 레그 서클'],
  'world-mat-theraband-assisted-rolldown': ['세라밴드 어시스트 척추 롤다운'],
  'world-mat-theraband-external-rotation': ['세라밴드 어깨 외회전 & 견갑 세팅'],
  'world-mat-loopband-monster-walk': ['루프밴드 스탠딩 사이드 몬스터 워크'],
  'world-mat-loopband-glute-bridge-abduction': ['루프밴드 브리지 아우터 펄스'],
  'world-mat-toningball-standing-arm-circles': ['토닝볼 스탠딩 암 서클 & 견갑 안정화'],
  'world-mat-toningball-chest-expansion': ['토닝볼 닐링 체스트 익스팬션'],
  'world-mat-sliders-mountain-climber': ['슬라이더 플랭크 마운틴 클라이머'],
  'world-mat-sliders-core-pike': ['슬라이더 플랭크 파이크 리프트'],
  'world-reformer-footwork-toes-parallel': ['리포머 풋워크 · 패럴렐 토우'],
  'world-reformer-footwork-arches': [
    '리포머 풋워크 · 버드 온 어 퍼치 (아치)',
    '리포머 풋워크 발바닥 아치 감싸기',
  ],
  'world-reformer-footwork-heels': ['리포머 풋워크 · 힐 프레스'],
  'world-reformer-footwork-pilates-v': ['리포머 풋워크 · 필라테스 V 외회전'],
  'world-reformer-footwork-second-wide': ['리포머 풋워크 · 와이드 세컨드 포지션'],
  'world-reformer-footwork-single-leg': ['리포머 싱글 레그 풋워크'],
  'world-reformer-footwork-running-prancing': ['리포머 러닝 & 카프 프랜싱'],
  'world-reformer-jumpboard-parallel-jump': ['리포머 점프보드 패럴렐 점프'],
  'world-reformer-jumpboard-pilates-v': ['리포머 점프보드 필라테스 V 점프'],
  'world-reformer-jumpboard-single-leg-hop': ['리포머 점프보드 싱글 레그 홉'],
  'world-reformer-jumpboard-wide-frog': ['리포머 점프보드 와이드 프로그 점프'],
  'world-reformer-jumpboard-side-lying-jump': ['리포머 점프보드 사이드 라잉 홉'],
  'world-reformer-reformer-hundred-classic': ['리포머 클래식 헌드레드'],
  'world-reformer-reformer-overhead': ['리포머 오버헤드 (스트랩 역전 분절)'],
  'world-reformer-reformer-long-spine-massage': ['리포머 롱 스파인 마사지'],
  'world-reformer-reformer-corkscrew': ['리포머 코크스크류'],
  'world-reformer-reformer-tictoc': ['리포머 수파인 틱톡 (사이드 스웨이)'],
  'world-reformer-shortbox-flat-back': ['리포머 숏박스 플랫 백'],
  'world-reformer-shortbox-side-to-side': ['리포머 숏박스 사이드 투 사이드'],
  'world-reformer-shortbox-twist-reach': ['리포머 숏박스 트위스트 앤 리치'],
  'world-reformer-shortbox-around-the-world': ['리포머 숏박스 어라운드 더 월드'],
  'world-reformer-shortbox-side-situp': ['리포머 숏박스 사이드 싯업'],
  'world-reformer-shortbox-swan': ['리포머 숏박스 프론 스완'],
  'world-reformer-longbox-pulling-straps-plow': ['리포머 롱박스 풀링 스트랩 · 플로우'],
  'world-reformer-longbox-pulling-straps-t': ['리포머 롱박스 T-풀 스트랩'],
  'world-reformer-longbox-swan-dive': ['리포머 롱박스 스완 다이브'],
  'world-reformer-longbox-swimming': ['리포머 롱박스 스위밍'],
  'world-reformer-longbox-double-leg-kick': ['리포머 롱박스 더블 레그 킥'],
  'world-reformer-longbox-overhead-press': [
    '리포머 롱박스 수파인 오버헤드 암 프레스',
    '리포머 롱박스 누워서 팔로 밀기',
  ],
  'world-reformer-supine-triceps-press': ['리포머 수파인 스트랩 트라이셉스 프레스'],
  'world-reformer-supine-arm-circles': ['리포머 수파인 스트랩 암 서클'],
  'world-reformer-seated-biceps-curl-tower': ['리포머 시티드 바이셉스 컬'],
  'world-reformer-seated-midback-row': ['리포머 시티드 미드백 로우'],
  'world-reformer-seated-offering': [
    '리포머 시티드 오퍼링 (써브 어 트레이)',
    '리포머 앉아서 쟁반 내밀기',
  ],
  'world-reformer-seated-hug-a-tree': ['리포머 시티드 허그 어 트리'],
  'world-reformer-seated-salute': [
    '리포머 시티드 살루트 (오버헤드 트라이셉스)',
    '리포머 앉아서 설루트',
  ],
  'world-reformer-seated-draw-a-sword': [
    '리포머 시티드 드로우 어 소드 (사선 외회전)',
    '리포머 앉아서 칼 뽑듯 팔 뻗기',
  ],
  'world-reformer-kneeling-chest-expansion': ['리포머 닐링 체스트 익스팬션'],
  'world-reformer-kneeling-reverse-chest-expansion': ['리포머 리버스 닐링 체스트 프레스'],
  'world-reformer-kneeling-side-arm-pull': ['리포머 닐링 사이드 암 풀 (항회전)'],
  'world-reformer-reformer-arabesque': ['리포머 아라베스크 (싱글 레그 파이크)'],
  'world-reformer-reformer-star': ['리포머 스타 (사이드 플랭크 리프트)'],
  'world-reformer-reformer-bear-crawl': [
    '리포머 베어 (무릎 띄우기 캐리지 글라이드)',
    '리포머 베어에서 무릎 띄워 판 밀기',
  ],
  'world-reformer-reformer-wheelbarrow': ['리포머 휠배로우 (닐링 안티-익스텐션)'],
  'world-reformer-reformer-knee-stretch-flat': ['리포머 니 스트레치 · 플랫 백'],
  'world-reformer-reformer-stomach-massage-flat': ['리포머 스터먹 마사지 · 플랫 백'],
  'world-reformer-reformer-standing-lunge': ['리포머 스탠딩 포워드 런지'],
  'world-reformer-reformer-reverse-lunge': ['리포머 리버스 런지 (캐리지 스탠딩)'],
  'world-reformer-reformer-skating': ['리포머 스탠딩 스케이팅'],
  'world-reformer-reformer-side-splits-heavy': ['리포머 사이드 스플릿 · 헤비 (외전)'],
  'world-reformer-reformer-side-splits-light': [
    '리포머 사이드 스플릿 · 라이트 (내전 코어)',
    '리포머 가벼운 스프링으로 사이드 스플릿',
  ],
  'world-reformer-reformer-side-lying-circles': ['리포머 사이드 라잉 스트랩 레그 서클'],
  'world-reformer-reformer-side-lying-clam': ['리포머 사이드 라잉 스트랩 클램'],
  'world-reformer-reformer-straps-leg-lowers': [
    '리포머 핏인스트랩 레그 로우어 앤 리프트',
    '리포머 발에 스트랩 걸고 다리 내렸다 들기',
  ],
  'world-reformer-reformer-straps-peter-pan': [
    '리포머 핏인스트랩 피터팬 (스태거드 스트레치)',
    '리포머 발 스트랩 피터팬',
  ],
  'world-reformer-reformer-straps-scissors-beats': [
    '리포머 핏인스트랩 오픈 앤 클로즈 (내전근)',
    '리포머 발에 스트랩 걸고 다리 벌렸다 모으기',
  ],
  'world-reformer-reformer-kneeling-mermaid': ['리포머 하이 닐링 머메이드'],
  'world-reformer-reformer-eves-lunge-stretch': ['리포머 이브스 런지 장요근 스트레치'],
  'world-cadillac-rollback-single-arm-twist': ['캐딜락 롤백 바 원암 트위스트'],
  'world-cadillac-rollback-chest-opener': ['캐딜락 롤백 바 시티드 체스트 오프너'],
  'world-cadillac-rollback-supine-lat-press': ['캐딜락 롤백 바 수파인 랫 프레스'],
  'world-cadillac-rollback-standing-chest-expansion': ['캐딜락 롤백 바 스탠딩 체스트 익스팬션'],
  'world-cadillac-pushthrough-seated-forward': [
    '캐딜락 푸쉬스루 바 시티드 포워드 스트레치',
    '캐딜락 앉아서 푸시스루 바 앞으로 밀기',
  ],
  'world-cadillac-pushthrough-cat-stretch': ['캐딜락 푸쉬스루 바 닐링 캣 스트레치'],
  'world-cadillac-pushthrough-mermaid': ['캐딜락 푸쉬스루 바 시티드 머메이드'],
  'world-cadillac-pushthrough-standing-squat': ['캐딜락 푸쉬스루 바 스탠딩 스쿼트'],
  'world-cadillac-pushthrough-supine-footwork': ['캐딜락 푸쉬스루 바 수파인 풋워크'],
  'world-cadillac-pushthrough-single-leg-tower': [
    '캐딜락 원레그 타워 & 햄스트링 스트레치',
    '캐딜락 한 다리 타워와 허벅지 뒤 늘리기',
  ],
  'world-cadillac-pushthrough-parakeet': ['캐딜락 푸쉬스루 바 패러킷'],
  'world-cadillac-pushthrough-press-up': [
    '캐딜락 푸쉬스루 바 수파인 체스트 프레스',
    '캐딜락 누워서 가슴 앞 푸시스루 바 밀기',
  ],
  'world-cadillac-pushthrough-swan-dive': ['캐딜락 푸쉬스루 바 스완 다이브'],
  'world-cadillac-legsprings-frog': ['캐딜락 레그 스프링 프로그'],
  'world-cadillac-legsprings-circles': ['캐딜락 레그 스프링 레그 서클'],
  'world-cadillac-legsprings-walking': [
    '캐딜락 레그 스프링 워킹 (교차 프레스)',
    '캐딜락 다리 스프링으로 걷기',
  ],
  'world-cadillac-legsprings-scissors': ['캐딜락 레그 스프링 시저스'],
  'world-cadillac-legsprings-prone-hamstring-curl': ['캐딜락 프론 레그 스프링 햄스트링 컬'],
  'world-cadillac-legsprings-side-circles': ['캐딜락 사이드 레그 스프링 서클'],
  'world-cadillac-legsprings-side-clam': ['캐딜락 사이드 레그 스프링 클램'],
  'world-cadillac-armsprings-supine-circles': ['캐딜락 암 스프링 수파인 서클'],
  'world-cadillac-armsprings-triceps-press': [
    '캐딜락 암 스프링 닐링 트라이셉스 프레스',
    '캐딜락 무릎 대고 스프링으로 팔 펴기',
  ],
  'world-cadillac-armsprings-hug-a-tree': ['캐딜락 암 스프링 스탠딩 허그 어 트리'],
  'world-cadillac-armsprings-kneeling-rowing': ['캐딜락 암 스프링 닐링 하이 로우'],
  'world-cadillac-armsprings-boxing': [
    '캐딜락 암 스프링 스탠딩 복싱 (교차 펀치)',
    '캐딜락 팔 스프링으로 서서 복싱',
  ],
  'world-cadillac-armsprings-draw-a-sword': [
    '캐딜락 암 스프링 스탠딩 드로우 어 소드',
    '캐딜락 서서 칼 뽑듯 팔 뻗기',
  ],
  'world-cadillac-trapeze-breathing': [
    '캐딜락 트라피즈 브리딩 (가슴 개방 & 힙 리프트)',
    '캐딜락 트라피즈 골반 들고 호흡',
  ],
  'world-cadillac-cadillac-airplane': ['캐딜락 레그 스프링 에어플레인'],
  'world-cadillac-cadillac-ballet-stretches': ['캐딜락 스탠딩 발레 스트레치'],
  'world-cadillac-cadillac-prone-dart': ['캐딜락 테이블 프론 다트 & 암 스프링'],
  'world-cadillac-cadillac-quadruped-hip-extension': [
    '캐딜락 네발기기 레그 스프링 힙 익스텐션',
    '캐딜락 네발 자세에서 다리 뒤로 뻗기',
  ],
  'world-cadillac-cadillac-standing-rolldown': ['캐딜락 롤백 바 스탠딩 롤다운'],
  'world-chair-chair-footwork-toes': ['운다 체어 시티드 풋워크 · 토우'],
  'world-chair-chair-footwork-heels': ['운다 체어 시티드 풋워크 · 힐'],
  'world-chair-chair-footwork-pilates-v': [
    '운다 체어 시티드 풋워크 · 필라테스 V',
    '운다 체어 앉아서 V자 풋워크',
  ],
  'world-chair-chair-single-leg-pump-seated': ['운다 체어 시티드 원레그 펌프'],
  'world-chair-chair-achilles-stretch': ['운다 체어 아킬레스 텐던 카프 프레스'],
  'world-chair-chair-standing-pump-side': ['운다 체어 스탠딩 사이드 레그 펌프'],
  'world-chair-chair-backward-step-down': [
    '운다 체어 백워드 스텝다운 (후방 런지)',
    '운다 체어 뒤로 내려가기',
  ],
  'world-chair-chair-crossover-step-up': ['운다 체어 크로스오버 사이드 스텝업'],
  'world-chair-chair-side-lying-pedal-press': ['운다 체어 사이드 라잉 페달 프레스'],
  'world-chair-chair-prone-hamstring-curl': ['운다 체어 프론 페달 햄스트링 컬'],
  'world-chair-chair-tendon-stretch': [
    '운다 체어 텐던 스트레치 (리버스 파이크)',
    '운다 체어 텐던 스트레치와 리버스 파이크',
  ],
  'world-chair-chair-hamstring-stretch-1': [
    '운다 체어 스탠딩 햄스트링 스트레치 1 (롤다운)',
    '운다 체어 등 말아 허벅지 뒤 늘리기',
  ],
  'world-chair-chair-side-plank-pedal': ['운다 체어 페달 사이드 플랭크'],
  'world-chair-chair-kneeling-cat': ['운다 체어 닐링 캣 스트레치'],
  'world-chair-chair-supine-bridge-pedal': ['운다 체어 페달 숄더 브리지'],
  'world-chair-chair-tricep-sit': ['운다 체어 트라이셉스 싯 (딥 프레스)'],
  'world-chair-chair-seated-one-arm-press': ['운다 체어 시티드 원암 페달 프레스'],
  'world-chair-chair-scapular-isolations': ['운다 체어 프론 견갑 안정화 프레스'],
  'world-chair-chair-prone-press-up': [
    '운다 체어 프론 스완 푸시업 (프레스업)',
    '운다 체어 엎드려 스완 푸시업',
  ],
  'world-chair-chair-reverse-swan': [
    '운다 체어 리버스 스완 (가슴 개방 신전)',
    '운다 체어 리버스 스완',
  ],
  'world-chair-chair-side-body-twist': ['운다 체어 사이드 바디 트위스트'],
  'world-chair-chair-standing-mermaid': ['운다 체어 스탠딩 머메이드 스트레치'],
  'world-chair-chair-frog-facing-front': ['운다 체어 프로그 페이싱 프론트'],
  'world-barrel-barrel-shortbox-flat-back': ['래더 바렐 숏박스 플랫 백'],
  'world-barrel-barrel-shortbox-twist': ['래더 바렐 숏박스 트위스트 앤 리치'],
  'world-barrel-barrel-shortbox-around-world': ['래더 바렐 숏박스 어라운드 더 월드'],
  'world-barrel-barrel-layback-stretch': ['래더 바렐 레이백 흉추 개방 스트레치'],
  'world-barrel-barrel-prone-swan-prep': ['래더 바렐 프론 스완 프렙'],
  'world-barrel-barrel-prone-leg-beats': [
    '래더 바렐 프론 둔근 힙 익스텐션 & 비츠',
    '래더 바렐 엎드려 다리 들고 모으기',
  ],
  'world-barrel-barrel-side-leg-lift': ['래더 바렐 사이드 라잉 레그 리프트'],
  'world-barrel-barrel-ballet-stretch-front': [
    '래더 바렐 발레 스트레치 · 프론트 (햄스트링)',
    '래더 바렐 발레 스트레치 앞쪽',
  ],
  'world-barrel-barrel-ballet-stretch-side': [
    '래더 바렐 발레 스트레치 · 사이드 (내전근 & 측굴)',
    '래더 바렐 발레 스트레치 옆쪽',
  ],
  'world-barrel-barrel-ballet-stretch-back': [
    '래더 바렐 발레 스트레치 · 백 (장요근 & 앞허벅지)',
    '래더 바렐 발레 스트레치 뒤쪽',
  ],
  'world-barrel-barrel-teaser': ['래더 바렐 아크 티저'],
  'world-barrel-barrel-corkscrew': ['래더 바렐 코크스크류'],
  'world-barrel-spine-corrector-chest-lift': ['스파인 코렉터 아크 체스트 리프트'],
  'world-barrel-spine-corrector-leg-circles': ['스파인 코렉터 레그 서클'],
  'world-barrel-spine-corrector-scissors': ['스파인 코렉터 시저스'],
  'world-barrel-spine-corrector-bicycle': ['스파인 코렉터 바이시클'],
  'world-barrel-spine-corrector-helicopter': ['스파인 코렉터 헬리콥터'],
  'world-barrel-spine-corrector-teaser': ['스파인 코렉터 아크 티저'],
  'world-barrel-spine-corrector-shoulder-bridge': ['스파인 코렉터 숄더 브리지'],
  'world-barrel-spine-corrector-side-situp': ['스파인 코렉터 사이드 싯업'],
  'world-barrel-spine-corrector-swan': ['스파인 코렉터 프론 스완'],
  'world-barrel-spine-corrector-swimming': ['스파인 코렉터 아크 스위밍'],
  'world-barrel-spine-corrector-mermaid': ['스파인 코렉터 시티드 머메이드'],
  'world-barrel-arc-barrel-hundred': ['아크 바렐 서포트 헌드레드'],
  'world-barrel-arc-barrel-thoracic-extension': ['아크 바렐 흉추 신전 & 암 아크'],
  'world-barrel-barrel-standing-rolldown': [
    '래더 바렐 스탠딩 척추 롤다운 & 햄스트링 릴리즈',
    '래더 바렐 서서 등 말고 다리 뒤 늘리기',
  ],
  'world-barrel-barrel-chest-opener-kneeling': [
    '래더 바렐 닐링 흉추 개방 & 광배 스트레치',
    '래더 바렐 무릎 대고 가슴 열기',
  ],
  'world-barrel-spine-corrector-roll-over': ['스파인 코렉터 롤 오버 & 척추 분절'],
  'world-barrel-spine-corrector-grasshopper': ['스파인 코렉터 그래스하퍼 (후면 비츠)'],
  'world-barrel-spine-corrector-side-leg-lift': [
    '스파인 코렉터 사이드 레그 리프트 & 서클',
    '스파인 코렉터 옆으로 누워 다리 들고 돌리기',
  ],
  'world-barrel-barrel-side-leg-circles': ['래더 바렐 사이드 라잉 레그 서클'],
  'world-barrel-barrel-glute-kickback': ['래더 바렐 스탠딩 둔근 힙 익스텐션'],
  'world-reformer-reformer-control-balance-off': ['리포머 컨트롤 밸런스 오프'],
  'world-reformer-reformer-reverse-elephant': [
    '리포머 리버스 엘리펀트 (아라베스크 프렙)',
    '리포머 리버스 엘리펀트',
  ],
  'world-reformer-reformer-curtsy-lunge': ['리포머 스탠딩 커시 런지'],
  'world-reformer-reformer-kneeling-hug-a-tree': ['리포머 닐링 허그 어 트리'],
  'world-reformer-reformer-kneeling-salute': [
    '리포머 닐링 살루트 (트라이셉스 익스텐션)',
    '리포머 무릎 대고 설루트',
  ],
  'world-reformer-reformer-kneeling-spine-twist': [
    '리포머 닐링 스파인 트위스트 (스트랩 회전)',
    '리포머 무릎 대고 스트랩으로 몸통 돌리기',
  ],
  'world-reformer-reformer-supine-lat-pulldown': [
    '리포머 수파인 스트랩 랫 풀다운 & 컬업',
    '리포머 누워서 스트랩 당기기와 컬업',
  ],
  'world-reformer-reformer-side-plank-press': [
    '리포머 풋바 사이드 플랭크 캐리지 프레스',
    '리포머 풋바 사이드 플랭크에서 판 밀기',
  ],
  'world-reformer-reformer-hip-flexor-stretch': [
    '리포머 닐링 힙 플렉서 & 햄스트링 플로우',
    '리포머 무릎 대고 다리 앞뒤 늘리기',
  ],
  'world-reformer-longbox-grasshopper': ['리포머 롱박스 그래스하퍼 (후면 비츠)'],
  'world-reformer-longbox-rocking': ['리포머 롱박스 로킹 (후면 아크)'],
  'world-cadillac-cadillac-guillotine': ['캐딜락 기요틴 타워 햄스트링 스트레치'],
  'world-cadillac-cadillac-side-bend-trapeze': [
    '캐딜락 사이드 라잉 레그 스프링 바이시클',
    '캐딜락 옆으로 누워 스프링으로 자전거 타기',
  ],
  'world-cadillac-cadillac-kneeling-chest-expansion': ['캐딜락 암 스프링 닐링 체스트 익스팬션'],
  'world-cadillac-cadillac-reverse-pushthrough': ['캐딜락 푸쉬스루 바 시티드 흉추 신전'],
  'world-cadillac-cadillac-armsprings-salute': ['캐딜락 암 스프링 시티드 살루트'],
  'world-cadillac-cadillac-prone-legspring-glute-lift': ['캐딜락 프론 레그 스프링 둔근 리프트'],
  'world-chair-chair-standing-pump-back': [
    '운다 체어 스탠딩 백 레그 펌프 (둔근 프레스)',
    '운다 체어 서서 뒷발로 누르기',
  ],
  'world-chair-chair-single-leg-squat': ['운다 체어 원레그 스쿼트 밸런스'],
  'world-chair-chair-standing-pike-one-arm': ['운다 체어 원암 파이크 리프트'],
  'world-chair-chair-bear-hover-pedal': ['운다 체어 페달 네발기기 베어 호버'],
  'world-chair-chair-swan-one-arm': ['운다 체어 프론 원암 스완'],
  'world-chair-chair-star': ['운다 체어 스타 (사이드 리프트 밸런스)', '운다 체어 옆으로 들어 스타'],
  'world-chair-chair-kneeling-one-arm-press': ['운다 체어 닐링 원암 페달 프레스'],
  'world-chair-chair-hamstring-stretch-2': [
    '운다 체어 스탠딩 햄스트링 스트레치 2 (싱글 레그)',
    '운다 체어 한 발로 서서 허벅지 뒤 늘리기',
  ],
  'world-chair-chair-reverse-pike': [
    '운다 체어 시티드 티저 & 레그 익스텐션',
    '운다 체어 앉아서 티저와 다리 펴기',
  ],
  'world-mat-fitnessball-bridge-curl': ['짐볼 햄스트링 브리지 & 레그 컬'],
  'world-mat-fitnessball-prone-swan': ['짐볼 프론 백 익스텐션 스완'],
  'world-mat-yogablock-seated-posture-twist': [
    '요가블록 시티드 스파인 트위스트 & 암 리치',
    '요가 블록에 앉아 몸통 돌리고 팔 뻗기',
  ],
  'world-mat-dumbbell-standing-row-hinge': [
    '덤벨 스탠딩 힌지 백 로우 & 트라이셉스 킥백',
    '덤벨 들고 몸 기울여 로우와 킥백',
  ],
  'world-reformer-reformer-balance-control-pushup': ['리포머 밸런스 컨트롤 푸시업'],
  'world-reformer-reformer-high-bridge': [
    '리포머 하이 숄더 브리지 (풋바 싱글 레그 킥)',
    '리포머 풋바 브리지와 한 다리 차기',
  ],
  'world-reformer-reformer-semicircle-single-leg': ['리포머 싱글 레그 세미서클'],
  'world-reformer-reformer-shortbox-teaser': ['리포머 숏박스 티저 & 암 서클'],
  'world-reformer-reformer-kneeling-side-splits': [
    '리포머 닐링 사이드 스플릿 (내전근 컨트롤)',
    '리포머 무릎 대고 사이드 스플릿',
  ],
  'world-reformer-reformer-front-splits-hands-free': ['리포머 핸즈프리 프론트 스플릿 밸런스'],
  'world-reformer-reformer-long-back-stretch-advanced': ['리포머 롱 백 스트레치 싱글 레그'],
  'world-reformer-reformer-overhead-scissors': ['리포머 스트랩 하이 시저스 & 바이시클'],
  'world-cadillac-cadillac-hanging-back-extension': [
    '캐딜락 퍼지 행잉 백 익스텐션 (아치)',
    '캐딜락 퍼지 고리로 행잉 아치',
  ],
  'world-cadillac-cadillac-spread-eagle-single': ['캐딜락 원레그 스프레드 이글'],
  'world-cadillac-cadillac-teaser-top-rollup': [
    '캐딜락 푸쉬스루 바 풀 티저 & 원레그 로우어',
    '캐딜락 푸시스루 바 티저와 한 다리 내리기',
  ],
  'world-chair-chair-one-arm-pushup': ['운다 체어 프론 원암 페달 푸시업'],
  'world-chair-chair-side-pullup-twist': [
    '운다 체어 사이드 풀업 트위스트 (오블리크 파이크)',
    '운다 체어 사이드 풀업과 회전',
  ],
  'world-chair-chair-mountain-climber-handsfree': ['운다 체어 핸즈프리 마운틴 클라이머'],
  'world-chair-chair-frog-facing-back': [
    '운다 체어 프로그 페이싱 백 (체어를 등지고)',
    '운다 체어 등지고 프로그',
  ],
  'world-barrel-barrel-layout-extension': ['래더 바렐 레이아웃 (직선 코어 신전)'],
  'world-barrel-barrel-swan-arms-overhead': ['래더 바렐 오버헤드 암 스완 다이브'],
  'world-barrel-barrel-handstand-prep': [
    '래더 바렐 인버티드 숄더 프레스 (핸드스탠드 프렙)',
    '래더 바렐 물구나무서기 준비',
  ],
  'world-reformer-fusion-barre-footbar-plie-pulse': [
    '[바레 퓨전] 리포머 풋바 와이드 플리에 펄스',
    '바레 리포머 풋바 짚고 넓게 플리에',
  ],
  'world-reformer-fusion-barre-footbar-releve': [
    '[바레 퓨전] 리포머 풋바 1번 포지션 플리에 & 릴레베',
    '바레 리포머 풋바 짚고 플리에와 뒤꿈치 들기',
  ],
  'world-reformer-fusion-barre-footbar-arabesque': [
    '[바레 퓨전] 리포머 풋바 아라베스크 글루트 리프트',
    '바레 리포머 풋바 짚고 아라베스크',
  ],
  'world-reformer-fusion-barre-footbar-attitude': [
    '[바레 퓨전] 리포머 풋바 애티튜드 턴아웃 리프트',
    '바레 리포머 풋바 짚고 애티튜드',
  ],
  'world-cadillac-fusion-barre-cadillac-plie-releve': [
    '[바레 퓨전] 캐딜락 폴 1번 포지션 플리에 & 릴레베',
    '바레 캐딜락 기둥 짚고 플리에와 뒤꿈치 들기',
  ],
  'world-cadillac-fusion-barre-cadillac-arabesque-pulse': [
    '[바레 퓨전] 캐딜락 폴 스탠딩 아라베스크 펄스',
    '바레 캐딜락 기둥 짚고 아라베스크',
  ],
  'world-cadillac-fusion-barre-cadillac-attitude-passe': [
    '[바레 퓨전] 캐딜락 폴 애티튜드 & 파세 밸런스',
    '바레 캐딜락 기둥 짚고 애티튜드와 파세',
  ],
  'world-chair-fusion-barre-chair-plie-heel-lift': [
    '[바레 퓨전] 체어 핸들 와이드 플리에 & 교대 힐 리프트',
    '바레 체어 손잡이 잡고 플리에와 뒤꿈치 들기',
  ],
  'world-chair-fusion-barre-chair-arabesque-press': [
    '[바레 퓨전] 체어 핸들 아라베스크 킥백 & 페달 펌프',
    '바레 체어 아라베스크와 페달 밟기',
  ],
  'world-barrel-fusion-barre-barrel-attitude-pulse': [
    '[바레 퓨전] 래더 바렐 애티튜드 글루트 펄스',
    '바레 래더 바렐 애티튜드 작게 반복하기',
  ],
  'world-mat-fusion-barre-mat-wide-plie-arms': [
    '[바레 퓨전] 매트 와이드 플리에 & 토닝볼 암 펄스',
    '바레 매트 플리에와 토닝볼 들기',
  ],
  'world-mat-fusion-barre-mat-pretzel-glute': [
    '[바레 퓨전] 매트 프레첼 (Z-앉기) 중둔근 버너',
    '바레 매트 프레첼 자세에서 뒷다리 들기',
  ],
  'world-mat-fusion-barre-mat-passe-releve': [
    '[바레 퓨전] 매트 스탠딩 파세 릴레베 밸런스',
    '바레 매트 파세에서 뒤꿈치 들기',
  ],
  'world-reformer-fusion-athletic-reformer-pallof-press': [
    '[애슬레틱 퓨전] 리포머 닐링 팔로프 프레스 (항회전 코어)',
    '리포머 무릎 대고 팔로프 프레스',
  ],
  'world-reformer-fusion-athletic-reformer-standing-pallof': [
    '[애슬레틱 퓨전] 리포머 스탠딩 팔로프 프레스 & 스쿼트',
    '리포머 서서 팔로프 프레스와 스쿼트',
  ],
  'world-cadillac-fusion-athletic-cadillac-pallof': [
    '[애슬레틱 퓨전] 캐딜락 암 스프링 스탠딩 팔로프 프레스',
    '캐딜락 팔 스프링으로 팔로프 프레스',
  ],
  'world-reformer-fusion-athletic-reformer-copenhagen': [
    '[애슬레틱 퓨전] 리포머 캐리지 코펜하겐 내전근 플랭크',
    '리포머 코펜하겐 플랭크',
  ],
  'world-chair-fusion-athletic-chair-copenhagen': [
    '[애슬레틱 퓨전] 운다 체어 시트 코펜하겐 내전근 플랭크',
    '운다 체어 코펜하겐 플랭크',
  ],
  'world-reformer-fusion-athletic-reformer-knee-tuck-pike': [
    '[애슬레틱 퓨전] 리포머 캐리지 베어 니 턱 & 파이크',
    '리포머 베어에서 무릎 당기기와 파이크',
  ],
  'world-reformer-fusion-athletic-reformer-bulgarian-squat': [
    '[애슬레틱 퓨전] 리포머 스탠딩 불가리안 스플릿 스쿼트',
    '리포머 불가리안 스플릿 스쿼트',
  ],
  'world-chair-fusion-athletic-chair-bulgarian-squat': [
    '[애슬레틱 퓨전] 운다 체어 불가리안 스플릿 스쿼트',
    '운다 체어 불가리안 스플릿 스쿼트',
  ],
  'world-reformer-fusion-athletic-reformer-single-leg-hinge': [
    '[애슬레틱 퓨전] 리포머 스트랩 싱글 레그 힌지 (RDL)',
    '리포머 스트랩 잡고 한 발로 기울이기',
  ],
  'world-reformer-fusion-athletic-reformer-birddog-row': [
    '[애슬레틱 퓨전] 리포머 쿼드러페드 버드독 스트랩 로우',
    '리포머 네발 자세에서 버드독 로우',
  ],
  'world-mat-fusion-athletic-mat-single-leg-rdl': [
    '[애슬레틱 퓨전] 토닝볼 싱글 레그 힌지 (RDL 밸런스)',
    '토닝볼 들고 한 발로 기울이기',
  ],
  'world-mat-fusion-athletic-mat-birddog-dumbbell-row': [
    '[애슬레틱 퓨전] 매트 덤벨 네발기기 버드독 로우',
    '매트 네발 자세에서 덤벨로 버드독 로우',
  ],
  'world-mat-fusion-athletic-sliders-hamstring-curl': [
    '[애슬레틱 퓨전] 슬라이더 수파인 브리지 햄스트링 컬',
    '슬라이더 브리지에서 다리 당기기',
  ],
  'world-mat-fusion-athletic-loopband-clamshell': [
    '[애슬레틱 퓨전] 루프밴드 사이드 클램쉘 버너',
    '고리 밴드 끼고 옆으로 누워 클램',
  ],
  'world-mat-fusion-athletic-toningball-upper-combo': [
    '[애슬레틱 퓨전] 토닝볼 스탠딩 상체 3종 콤보 (바이셉·레터럴·프레스)',
    '서서 토닝볼로 팔 접기와 벌리기, 밀기',
  ],
  'world-mat-fusion-athletic-bosu-single-leg-reach': [
    '[애슬레틱 퓨전] 보수 돔 싱글 레그 밸런스 리치',
    '보수 위에서 한 발로 서서 뻗기',
  ],
  'world-mat-fusion-athletic-bosu-mountain-climber': [
    '[애슬레틱 퓨전] 보수 돔 플랭크 마운틴 클라이머',
    '보수 플랭크에서 마운틴 클라이머',
  ],
  'world-mat-fusion-athletic-copenhagen-mat': [
    '[애슬레틱 퓨전] 매트 코펜하겐 내전근 사이드 플랭크',
    '매트 코펜하겐 사이드 플랭크',
  ],
  'world-cadillac-fusion-athletic-cadillac-single-leg-hinge-row': [
    '[애슬레틱 퓨전] 캐딜락 암 스프링 싱글 레그 힌지 로우',
    '캐딜락 한 발로 기울여 스프링 당기기',
  ],
  'world-barrel-fusion-athletic-barrel-bulgarian-squat': [
    '[애슬레틱 퓨전] 래더 바렐 불가리안 스플릿 스쿼트',
    '래더 바렐 불가리안 스플릿 스쿼트',
  ],
  'world-mat-fusion-mobility-9090-hip-switch': [
    '[모빌리티 퓨전] 매트 90/90 힙 스위치 (고관절 내·외회전)',
    '매트 양 무릎 90도로 방향 바꾸기',
  ],
  'world-mat-fusion-mobility-9090-shinbox-lift': [
    '[모빌리티 퓨전] 매트 90/90 신박스 힙 익스텐션 리프트',
    '매트 양 무릎 90도로 골반 들기',
  ],
  'world-mat-fusion-mobility-worlds-greatest-stretch': [
    '[모빌리티 퓨전] 매트 월드 그레이티스트 스트레치 & 흉추 회전',
    '매트 런지에서 가슴 돌리기',
  ],
  'world-reformer-fusion-mobility-reformer-wgs-twist': [
    '[모빌리티 퓨전] 리포머 월드 그레이티스트 런지 트위스트',
    '리포머 런지에서 몸통 돌리기',
  ],
  'world-mat-fusion-mobility-thread-the-needle': [
    '[모빌리티 퓨전] 매트 네발기기 스레드 더 니들 (흉추 회전 릴리즈)',
    '매트 네발 자세로 바늘 꿰기',
  ],
  'world-reformer-fusion-mobility-reformer-thread-needle': [
    '[모빌리티 퓨전] 리포머 닐링 캐리지 스레드 더 니들',
    '리포머 무릎 대고 바늘 꿰기',
  ],
  'world-mat-fusion-mobility-scapular-pushup': [
    '[모빌리티 퓨전] 매트 네발기기 스캐퓰라 푸시업 (전거근 깨우기)',
    '매트 네발 자세에서 날개뼈 밀기',
  ],
  'world-reformer-fusion-mobility-reformer-scapular-pushup': [
    '[모빌리티 퓨전] 리포머 풋바 플랭크 스캐퓰라 푸시업',
    '리포머 풋바 플랭크에서 날개뼈 밀기',
  ],
  'world-mat-fusion-mobility-pigeon-hip-release': [
    '[모빌리티 퓨전] 매트 피전 포즈 둔근·고관절 릴리즈',
    '매트 비둘기 자세로 엉덩이 늘리기',
  ],
  'world-reformer-fusion-mobility-reformer-pigeon-footbar': [
    '[모빌리티 퓨전] 리포머 풋바 스탠딩 피전 힙 릴리즈',
    '리포머 풋바에서 서서 비둘기 자세',
  ],
  'world-mat-fusion-mobility-spinal-wave': [
    '[모빌리티 퓨전] 매트 스파이널 웨이브 (다운독 ↔ 플랭크 파동)',
    '매트 다운독과 플랭크 이어 가기',
  ],
  'world-cadillac-fusion-mobility-cadillac-spinal-wave': [
    '[모빌리티 퓨전] 캐딜락 푸쉬스루 바 스탠딩 척추 웨이브',
    '캐딜락 서서 푸시스루 바로 등 말고 펴기',
  ],
  'world-chair-fusion-mobility-chair-spinal-wave': [
    '[모빌리티 퓨전] 운다 체어 닐링 페달 척추 웨이브',
    '운다 체어 무릎 대고 페달로 등 말고 펴기',
  ],
  'world-mat-fusion-mobility-thoracic-windmill': [
    '[모빌리티 퓨전] 매트 사이드 라잉 흉추 윈드밀 (큰 팔 서클)',
    '매트 옆으로 누워 팔로 큰 원 그리기',
  ],
  'world-mat-fusion-mobility-deep-squat-thoracic-reach': [
    '[모빌리티 퓨전] 매트 딥 스쿼트 흉추 로테이션 리치',
    '매트 스쿼트에서 가슴 돌리고 뻗기',
  ],
  'world-barrel-fusion-mobility-barrel-pigeon-release': [
    '[모빌리티 퓨전] 래더 바렐 피전 둔근 릴리즈',
    '래더 바렐 비둘기 자세',
  ],
  'specialty-mat-classical-one-leg-circle-control': [
    '클래식 매트 원 레그 서클 골반 고정',
    '클래식 매트 한 다리 원 그리기',
  ],
  'specialty-mat-classical-rolling-like-a-ball-c-curve': [
    '클래식 매트 롤링 라이크 어 볼 분절 밸런스',
    '클래식 매트 공처럼 구르기',
  ],
  'specialty-mat-classical-spine-stretch-forward-wall': [
    '클래식 매트 스파인 스트레치 포워드 분절',
    '클래식 매트 등을 말아 앞으로 뻗기',
  ],
  'specialty-mat-classical-open-leg-rocker-prep-balance': [
    '클래식 매트 오픈 레그 라커 V-밸런스',
    '클래식 매트 오픈 레그 라커',
  ],
  'specialty-mat-classical-the-saw-spiral-reach': [
    '클래식 매트 더 쏘우 나선 회전 스트레치',
    '클래식 매트 쏘우',
  ],
  'specialty-mat-classical-neck-pull-hinge-articulation': [
    '클래식 매트 넥 풀 힌지 앤 분절 롤다운',
    '클래식 매트 넥 풀',
  ],
  'specialty-mat-classical-high-scissors-bicycle-prep': [
    '클래식 매트 숄더 브릿지 하이 시저스 컨트롤',
    '클래식 매트 숄더 브리지와 시저스',
  ],
  'specialty-mat-classical-double-leg-kick-chest-lift': [
    '클래식 매트 더블 레그 킥 등 상부 오픈',
    '클래식 매트 더블 레그 킥',
  ],
  'specialty-mat-classical-side-kick-kneeling-star': [
    '클래식 매트 닐링 사이드 킥 스타 밸런스',
    '클래식 매트 무릎 대고 사이드 킥',
  ],
  'specialty-mat-classical-leg-pull-front-heel-rock': [
    '클래식 매트 레그 풀 프론트 뒤꿈치 락킹',
    '클래식 매트 레그 풀 프런트',
  ],
  'specialty-mat-classical-seal-inner-thigh-clap': [
    '클래식 매트 씰 고관절 외회전 비트 컨트롤',
    '클래식 매트 씰',
  ],
  'specialty-mat-classical-pilates-pushup-walkout-flow': [
    '클래식 매트 컨트롤로지 워크아웃 푸시업 피날레',
    '클래식 매트 마무리 푸시업',
  ],
  'specialty-barrel-arc-thoracic-ribcage-opener-reach': [
    '스파인 코렉터 아크 흉추 오픈 암 리치',
    '스파인 코렉터 윗등 펴고 팔 뻗기',
  ],
  'specialty-barrel-arc-lip-roll-back-oblique-reach': [
    '스파인 코렉터 스텝 시티드 롤백 앤 오블리크',
    '스파인 코렉터 앉아서 롤백과 회전',
  ],
  'specialty-barrel-arc-apex-leg-scissors-bicycle': [
    '스파인 코렉터 정점 천골 지지 시저스 앤 바이시클',
    '스파인 코렉터 시저스와 자전거 타기',
  ],
  'specialty-barrel-arc-prone-swan-rocking-prep': [
    '스파인 코렉터 프론 아크 스완 앤 길어지는 신전',
    '스파인 코렉터 엎드려 스완',
  ],
  'specialty-barrel-arc-side-over-mermaid-lengthen': [
    '스파인 코렉터 사이드 오버 옆구리 아크 리프트',
    '스파인 코렉터 옆으로 누워 몸통 들기',
  ],
  'specialty-barrel-arc-supported-bridge-articulation': [
    '스파인 코렉터 발 올린 하이 브릿지 분절',
    '스파인 코렉터 발 올려 브리지',
  ],
  'specialty-barrel-arc-teaser-on-step-balance': [
    '스파인 코렉터 스텝 지지 티저 밸런스',
    '스파인 코렉터 단을 짚고 티저',
  ],
  'specialty-barrel-arc-kneeling-chest-expansion-band': [
    '스파인 코렉터 닐링 아크 지지 체스트 익스팬션',
    '스파인 코렉터 무릎 대고 가슴 열기',
  ],
  'specialty-barrel-arc-prone-grasshopper-beats': [
    '스파인 코렉터 아크 그래스하퍼 힐 비츠',
    '스파인 코렉터 그래스호퍼',
  ],
  'specialty-barrel-arc-side-lying-leg-circles-decompression': [
    '스파인 코렉터 사이드 아크 중둔근 서클',
    '스파인 코렉터 옆으로 누워 다리 원 그리기',
  ],
  'specialty-barrel-arc-standing-calf-hamstring-hinge': [
    '스파인 코렉터 스탠딩 발목 아치 앤 힌지 스트레치',
    '스파인 코렉터 서서 발목과 다리 뒤 늘리기',
  ],
  'specialty-barrel-arc-supine-hip-flexor-psoas-release': [
    '스파인 코렉터 천골 지지 장요근 오프닝 이완',
    '스파인 코렉터 골반 받치고 고관절 앞 늘리기',
  ],
  'specialty-chair-split-chair-reciprocal-seated-footwork': [
    '스플릿 체어 시티드 교차 페달 워킹 풋워크',
    '분리 페달 체어 앉아서 걷기',
  ],
  'specialty-chair-split-chair-prone-reciprocal-swimming': [
    '스플릿 체어 프론 교차 페달 스위밍 프레스',
    '분리 페달 체어 엎드려 번갈아 누르기',
  ],
  'specialty-chair-split-chair-standing-running-pump': [
    '스플릿 체어 스탠딩 러닝 교차 페달 펌프',
    '분리 페달 체어 서서 번갈아 밟기',
  ],
  'specialty-chair-split-chair-kneeling-thread-the-needle': [
    '스플릿 체어 닐링 원암 페달 프레스 로테이션',
    '분리 페달 체어 무릎 대고 한 손으로 누르며 회전',
  ],
  'specialty-chair-split-chair-seated-mermaid-bicycle-arms': [
    '스플릿 체어 시티드 머메이드 트위스트 페달 워킹',
    '분리 페달 체어 머메이드와 회전',
  ],
  'specialty-chair-split-chair-quadruped-alternating-bear-press': [
    '스플릿 체어 쿼드러페드 호버 교차 페달 프레스',
    '분리 페달 체어 네발 자세에서 번갈아 누르기',
  ],
  'specialty-chair-split-chair-supine-bridge-alternating-heel-press': [
    '스플릿 체어 수파인 브릿지 교차 페달 햄스트링',
    '분리 페달 체어 브리지에서 번갈아 밟기',
  ],
  'specialty-chair-split-chair-side-lying-split-oblique-press': [
    '스플릿 체어 사이드 라잉 아래팔 지지 교차 프레스',
    '분리 페달 체어 옆으로 누워 번갈아 누르기',
  ],
  'specialty-chair-split-chair-seated-scapular-shrug-isolation': [
    '스플릿 체어 백 시티드 견갑 하강 교차 프레스',
    '분리 페달 체어 앉아서 어깨 내리기',
  ],
  'specialty-chair-split-chair-standing-forward-lunge-pedal-pulse': [
    '스플릿 체어 스탠딩 런지 뒷발 단일 페달 컨트롤',
    '분리 페달 체어 런지에서 뒷발로 누르기',
  ],
  'specialty-chair-split-chair-seated-adductor-cross-press': [
    '스플릿 체어 사이드 시티드 내전근 단일 페달 프레스',
    '분리 페달 체어 옆으로 앉아 한쪽 누르기',
  ],
  'specialty-chair-split-chair-standing-cat-alternating-reach': [
    '스플릿 체어 스탠딩 파이크 프렙 교차 페달 웨이브',
    '분리 페달 체어 파이크 준비',
  ],
  'specialty-reformer-jumpboard-parallel-soft-landing-control': [
    '리포머 점프보드 패럴렐 무음 착지 기본 점프',
    '리포머 점프보드 두 발 나란히 점프',
  ],
  'specialty-reformer-jumpboard-pilates-v-inner-thigh-beats': [
    '리포머 점프보드 필라테스 V 체공 힐 비츠',
    '리포머 점프보드 V자 점프와 뒤꿈치 맞대기',
  ],
  'specialty-reformer-jumpboard-wide-second-plie-rebound': [
    '리포머 점프보드 와이드 세컨드 플리에 리바운드',
    '리포머 점프보드 넓게 딛고 플리에 점프',
  ],
  'specialty-reformer-jumpboard-single-leg-alternating-jog': [
    '리포머 점프보드 교차 러닝 조깅 인터벌',
    '리포머 점프보드 달리듯 발 바꾸기',
  ],
  'specialty-reformer-jumpboard-side-lying-glute-rebound': [
    '리포머 점프보드 사이드 라잉 중둔근 싱글 점프',
    '리포머 점프보드 옆으로 누워 한 발 점프',
  ],
  'specialty-reformer-jumpboard-quadruped-donkey-kick-rebound': [
    '리포머 점프보드 쿼드러페드 덩키 킥 리바운드',
    '리포머 점프보드 네발 자세에서 뒤로 차기',
  ],
  'specialty-reformer-jumpboard-ab-curl-strap-hundred-jumps': [
    '리포머 점프보드 스트랩 컬업 코어 점프',
    '리포머 점프보드 스트랩 잡고 컬업 점프',
  ],
  'specialty-reformer-jumpboard-scissors-cross-air-switch': [
    '리포머 점프보드 크로스 시저스 체공 스위치',
    '리포머 점프보드 공중에서 두 다리 교차',
  ],
  'specialty-reformer-jumpboard-mini-ball-squeeze-rebound': [
    '리포머 점프보드 미니볼 내전 고정 점프',
    '리포머 점프보드 미니볼 끼고 점프',
  ],
  'specialty-reformer-jumpboard-single-leg-arabesque-pulse-jump': [
    '리포머 점프보드 싱글 레그 천장 리치 점프',
    '리포머 점프보드 한 발 점프와 다리 뻗기',
  ],
  'specialty-reformer-jumpboard-bridge-against-board-articulation': [
    '리포머 점프보드 넓은 발 지지 브릿지 앤 프레스',
    '리포머 점프보드 발 넓게 딛고 브리지',
  ],
  'specialty-reformer-jumpboard-calf-achilles-cooldown-prance': [
    '리포머 점프보드 하단 모서리 종아리 이완 프랜싱',
    '리포머 점프보드 뒤꿈치 번갈아 내리기',
  ],
  'specialty-cadillac-cadillac-bottom-spring-seated-pushthrough': [
    '캐딜락 하단 스프링 시티드 푸시스루 햄스트링 리치',
    '캐딜락 하단 스프링 앉아서 바 밀기',
  ],
  'specialty-cadillac-cadillac-tower-prep-hip-decompression': [
    '캐딜락 하단 바 타워 프렙 고관절 분절 리프트',
    '캐딜락 하단 스프링 타워 준비',
  ],
  'specialty-cadillac-cadillac-spread-eagle-thoracic-arch': [
    '캐딜락 스프레드 이글 스탠딩 흉추 아치 앤 웨이브',
    '캐딜락 서서 스프레드 이글',
  ],
  'specialty-cadillac-cadillac-hanging-scapular-pullup-prep': [
    '캐딜락 캐노피 서포트 행잉 견갑 하강 프렙',
    '캐딜락 상단 지지 행잉 준비',
  ],
  'specialty-cadillac-cadillac-leg-spring-helicopter-scissors': [
    '캐딜락 레그 스프링 수파인 헬리콥터 원형 스윕',
    '캐딜락 다리 스프링 헬리콥터',
  ],
  'specialty-cadillac-cadillac-standing-rollback-bar-squat-row': [
    '캐딜락 롤백 바 스탠딩 스쿼트 앤 하이 로우',
    '캐딜락 롤백 바 스쿼트와 로우',
  ],
  'specialty-cadillac-cadillac-kneeling-top-bar-cat-extension': [
    '캐딜락 상단 푸시스루 바 닐링 캣 앤 흉추 오픈',
    '캐딜락 상단 바 무릎 대고 등 말고 펴기',
  ],
  'specialty-cadillac-cadillac-side-lying-arm-spring-rotator-cuff': [
    '캐딜락 암 스프링 사이드 라잉 회전근개 외회전',
    '캐딜락 옆으로 누워 팔 바깥으로 돌리기',
  ],
  'specialty-cadillac-cadillac-side-lying-bottom-bar-adductor-press': [
    '캐딜락 하단 바 사이드 라잉 싱글 레그 프레스',
    '캐딜락 옆으로 누워 한 발로 하단 바 밀기',
  ],
  'specialty-cadillac-cadillac-supine-rollback-bar-biceps-curlup': [
    '캐딜락 롤백 바 수파인 테이블탑 컬업 앤 로우',
    '캐딜락 롤백 바 누워서 컬업과 로우',
  ],
  'specialty-cadillac-cadillac-seated-side-bend-top-bar': [
    '캐딜락 상단 바 사이드 시티드 머메이드 앤 트위스트',
    '캐딜락 상단 바 머메이드와 회전',
  ],
  'specialty-cadillac-cadillac-standing-arm-spring-fencing-lunge': [
    '캐딜락 암 스프링 스탠딩 펜싱 런지 리치',
    '캐딜락 팔 스프링 펜싱 런지',
  ],
  'specialty-reformer-prenatal-seated-box-ribcage-360-breath': [
    '산전·산후 시티드 박스 360도 흉곽 호흡 앤 골반저 연결',
    '산전·산후 박스에 앉아 갈비뼈 호흡',
  ],
  'specialty-chair-prenatal-seated-wide-stance-chair-footwork': [
    '산전 배려 체어 와이드 스탠스 직립 풋워크',
    '산전 체어 두 발 넓게 딛고 풋워크',
  ],
  'specialty-reformer-prenatal-reformer-box-seated-strap-row': [
    '산전·산후 리포머 박스 시티드 등 상부 스트랩 로우',
    '산전·산후 리포머 박스에 앉아 로우',
  ],
  'specialty-mat-prenatal-quadruped-cat-pelvic-hug': [
    '산전·산후 네발기기 복부 허그 앤 중립 버드독',
    '산전·산후 네발 자세에서 버드독',
  ],
  'specialty-mat-prenatal-side-lying-pillow-clamshell-lift': [
    '산전·산후 사이드 라잉 골반 안정 클램쉘 앤 리프트',
    '산전·산후 옆으로 누워 조개껍질 열기',
  ],
  'specialty-mat-postnatal-supine-transverse-zip-heel-slide': [
    '산후 중심선 회복 헤드다운 힐 슬라이드 앤 복횡근 지퍼',
    '산후 머리를 대고 발뒤꿈치 밀기',
  ],
  'specialty-reformer-prenatal-tall-kneeling-reformer-chest-expansion': [
    '산전·산후 리포머 로우 스프링 닐링 체스트 오픈',
    '산전·산후 리포머 무릎 대고 가슴 열기',
  ],
  'specialty-cadillac-prenatal-standing-cadillac-scapular-hug': [
    '산전·산후 캐딜락 스탠딩 암 스프링 허그 어 트리',
    '산전·산후 캐딜락 서서 팔 모으기',
  ],
  'specialty-barrel-prenatal-seated-barrel-mermaid-rib-space': [
    '산전·산후 바렐 시티드 흉곽 공간 확장 머메이드',
    '산전·산후 바렐 앉아서 머메이드',
  ],
  'specialty-mat-postnatal-glute-bridge-miniball-neutral-lift': [
    '산후 둔근 재점화 미니볼 중립 힙 리프트',
    '산후 미니볼 끼고 골반 들기',
  ],
  'specialty-reformer-prenatal-reformer-standing-supported-scooter': [
    '산전·산후 리포머 풋바 핸즈온 안정 스쿠터',
    '산전·산후 리포머 풋바 짚고 스쿠터',
  ],
  'specialty-mat-postnatal-foam-roller-wall-angel-standing': [
    '산전·산후 스탠딩 밴드 W-외회전 흉추 리셋',
    '산전·산후 서서 밴드 W자 벌리기',
  ],
  'specialty-reformer-bonesafe-reformer-flatback-hinge-rowing': [
    '중립 척추 리포머 플랫백 힌지 스트랩 로잉',
    '리포머 등 곧게 기울여 스트랩 로우',
  ],
  'specialty-mat-bonesafe-supine-neutral-hinge-bridge': [
    '중립 척추 매트 무분절 플랫백 힙 힌지 브릿지',
    '매트 등을 펴고 골반 들기',
  ],
  'specialty-mat-bonesafe-prone-thoracic-dart-extension': [
    '중립 척추 매트 프론 다트 등 상부 신전 홀드',
    '매트 엎드려 윗등 펴기',
  ],
  'specialty-mat-bonesafe-standing-single-leg-stork-balance': [
    '중립 척추 스탠딩 단측 체중 지지 밸런스 앤 힐 드롭',
    '서서 한 발로 균형 잡고 뒤꿈치 내리기',
  ],
  'specialty-reformer-bonesafe-reformer-supine-strap-neutral-arms': [
    '중립 척추 리포머 헤드다운 수파인 스트랩 트라이셉스 앤 써클',
    '리포머 머리 대고 팔 펴기와 원 그리기',
  ],
  'specialty-chair-bonesafe-chair-standing-stepup-hinge': [
    '중립 척추 체어 핸즈 서포트 스텝업 체중 지지',
    '체어 양손 짚고 오르기',
  ],
  'specialty-cadillac-bonesafe-cadillac-standing-posture-extension-row': [
    '중립 척추 캐딜락 스탠딩 암 스프링 백 익스텐션 로우',
    '캐딜락 서서 가슴 펴고 로우',
  ],
  'specialty-mat-bonesafe-mat-side-lying-band-abduction': [
    '중립 척추 매트 사이드 라잉 루프밴드 힙 어브덕션',
    '매트 옆으로 누워 고리 밴드 벌리기',
  ],
  'specialty-reformer-bonesafe-reformer-prone-longbox-pulling-straps': [
    '중립 척추 리포머 롱박스 베이비 풀링 스트랩',
    '리포머 롱박스 짧게 스트랩 당기기',
  ],
  'specialty-mat-bonesafe-quadruped-opposite-arm-leg-neutral': [
    '중립 척추 매트 쿼드러페드 대각선 리치 항회전',
    '매트 네발 자세로 대각선 뻗기',
  ],
  'specialty-reformer-bonesafe-reformer-footwork-arch-heel-loading': [
    '중립 척추 리포머 중강 저항 힐 앤 아치 풋워크',
    '리포머 뒤꿈치와 발바닥 아치로 풋워크',
  ],
  'specialty-mat-bonesafe-standing-doorframe-hinge-hamstring': [
    '중립 척추 스탠딩 평평한 등 힙 힌지 후면 스트레치',
    '서서 등을 펴고 다리 뒤 늘리기',
  ],
  'specialty-reformer-gentle-reformer-longbox-forearm-plank-glide': [
    '손목 배려 리포머 롱박스 전완 지지 플랭크 글라이드',
    '리포머 롱박스 팔뚝 플랭크에서 판 밀기',
  ],
  'specialty-mat-gentle-mat-foam-roller-neck-release-deadbug': [
    '목·허리 배려 헤드다운 미니볼 천골 지지 데드버그',
    '미니볼로 골반 받치고 데드버그',
  ],
  'specialty-chair-gentle-chair-forearm-plank-pedal-stabilize': [
    '손목 배려 운다 체어 시트 포암 플랭크 페달 탭',
    '체어 팔뚝 플랭크에서 페달 짚기',
  ],
  'specialty-reformer-gentle-reformer-head-down-frog-decompression': [
    '허리·목 배려 리포머 천골 고정 하이 앵글 프로그',
    '리포머 골반 대고 다리 높여 프로그',
  ],
  'specialty-mat-gentle-mat-suboccipital-nod-foam-roller': [
    '목 긴장 완화 폼롤러 후두하근 끄덕임 앤 리브 브레스',
    '폼롤러에 누워 고개 끄덕이며 호흡',
  ],
  'specialty-mat-gentle-standing-foot-arch-doming-theraband': [
    '발목·무릎 배려 스탠딩 족궁 도밍 앤 미니 힌지',
    '서서 발바닥 아치 세우고 살짝 숙이기',
  ],
  'specialty-cadillac-gentle-cadillac-supine-top-bar-scapular-glide': [
    '목·허리 배려 캐딜락 수파인 상단 바 견갑 글라이드',
    '캐딜락 누워서 상단 바로 날개뼈 움직이기',
  ],
  'specialty-chair-gentle-chair-seated-decompression-side-reach': [
    '손목·무릎 배려 체어 걸터앉은 경량 페달 사이드 리치',
    '체어 걸터앉아 페달 누르며 옆으로 뻗기',
  ],
  'specialty-mat-gentle-mat-side-lying-open-book-rib-glide': [
    '목·허리 배려 사이드 라잉 오픈 북 흉추 모빌리티',
    '옆으로 누워 책 펼치듯 가슴 열기',
  ],
  'specialty-reformer-gentle-reformer-standing-hip-hinge-glute-slide': [
    '무릎·손목 배려 리포머 직립 슬라이드 백 런지',
    '리포머 상체 세우고 뒤로 런지',
  ],
  'specialty-mat-gentle-mat-prone-forehead-pillow-glute-lift': [
    '목·허리 배려 프론 이마 지지 교차 둔근 리프트',
    '이마 대고 엎드려 다리 번갈아 들기',
  ],
  'specialty-reformer-gentle-reformer-seated-theraband-low-angle-er': [
    '어깨 배려 리포머 시티드 로우 앵글 스트랩 오프닝',
    '리포머 앉아서 낮게 스트랩 벌리기',
  ],
  'specialty-reformer-sport-golfer-reformer-kneeling-bow-and-arrow': [
    '골퍼 흉추-골반 분리 리포머 닐링 보우 앤 애로우',
    '골프 리포머 무릎 대고 활 당기기',
  ],
  'specialty-cadillac-sport-golfer-cadillac-diagonal-woodchop-press': [
    '골퍼 사선 슬링 캐딜락 스탠딩 우드찹 로테이션',
    '골프 캐딜락 서서 대각선으로 당기기',
  ],
  'specialty-reformer-sport-runner-reformer-single-leg-hip-lock-lunge': [
    '러너 골반 수평 락킹 리포머 스탠딩 런지 드라이브',
    '러닝 리포머 골반 수평 맞춰 런지',
  ],
  'specialty-reformer-sport-runner-reformer-eccentric-achilles-tendon': [
    '러너 아킬레스·종아리 편심성 제어 리포머 싱글 카프',
    '러닝 리포머 한 발로 뒤꿈치 내리기',
  ],
  'specialty-mat-sport-golfer-mat-hip-internal-external-windmill': [
    '골퍼 90-90 고관절 내·외회전 시티드 스위치',
    '골프 앉아서 양 무릎 90도 방향 바꾸기',
  ],
  'specialty-reformer-sport-runner-supine-strap-reciprocal-psoas-march': [
    '러너 고관절 굴곡·신전 분리 리포머 싱글 스트랩 마칭',
    '러닝 리포머 한 발 스트랩으로 걷기',
  ],
  'specialty-barrel-sport-golfer-barrel-oblique-rotation-sweep': [
    '골퍼 래더 바렐 사이드 투 익스텐션 회전 스윕',
    '골프 래더 바렐 옆으로 기울여 가슴 열기',
  ],
  'specialty-chair-sport-runner-chair-single-leg-pelvic-drop-control': [
    '러너 중둔근 골반 하이킹 컨트롤 체어 스탠딩 프레스',
    '러닝 체어 골반 수평 맞춰 누르기',
  ],
  'specialty-reformer-sport-golfer-reformer-shortbox-twist-and-reach': [
    '골퍼 리포머 숏박스 다웰 바 트위스트 앤 리치',
    '골프 리포머 숏박스 막대 들고 회전',
  ],
  'specialty-mat-sport-runner-mat-side-plank-clamshell-drive': [
    '러너 전완 사이드 플랭크 클램쉘 앤 니 드라이브',
    '러닝 사이드 플랭크에서 무릎 열고 당기기',
  ],
  'specialty-reformer-sport-golfer-reformer-prone-thoracic-windmill-tstrap': [
    '골퍼 리포머 롱박스 T-스트랩 회전 스완',
    '골프 리포머 롱박스 T자 스완과 회전',
  ],
  'specialty-reformer-sport-runner-golfer-reformer-eves-lunge-rotation-cooldown': [
    '골프·러너 리포머 이브스 런지 장요근 앤 흉추 오픈 쿨다운',
    '골프·러닝 리포머 이브스 런지와 가슴 열기',
  ],
  'specialty-reformer-classical-reformer-footwork-arches-wrap': [
    '클래식 리포머 풋워크 발아치 감싸기',
    '클래식 리포머 발바닥 아치로 풋워크',
  ],
  'specialty-reformer-classical-reformer-overhead-jackknife-lift': [
    '클래식 리포머 오버헤드 수직 리프트',
    '클래식 리포머 오버헤드',
  ],
  'specialty-reformer-classical-reformer-coordination-triceps-beats': [
    '클래식 리포머 코디네이션 팔다리 협응',
    '클래식 리포머 코디네이션',
  ],
  'specialty-reformer-classical-reformer-rowing-into-sternum': [
    '클래식 리포머 로잉 인투 더 스터넘',
    '클래식 리포머 가슴 앞으로 로우',
  ],
  'specialty-reformer-classical-reformer-rowing-shaving-head': [
    '클래식 리포머 로잉 쉐이빙 더 헤드',
    '클래식 리포머 로잉 셰이빙',
  ],
  'specialty-reformer-classical-reformer-longbox-backstroke-swimming': [
    '클래식 리포머 롱박스 백스트로크 배영 스윕',
    '클래식 리포머 롱박스 백스트로크',
  ],
  'specialty-reformer-classical-reformer-longbox-horseback-hug': [
    '클래식 리포머 롱박스 호스백 내전 리프트',
    '클래식 리포머 롱박스 호스백',
  ],
  'specialty-reformer-classical-reformer-down-stretch-arch-glide': [
    '클래식 리포머 다운 스트레치 가슴 열기',
    '클래식 리포머 다운 스트레치',
  ],
  'specialty-reformer-classical-reformer-stomach-massage-round-hands-back': [
    '클래식 리포머 스터막 마사지 라운드 앤 핸즈백',
    '클래식 리포머 스터먹 마사지 두 자세',
  ],
  'specialty-reformer-classical-reformer-tendon-stretch-pike-scoop': [
    '클래식 리포머 텐던 스트레치 복부 리프트',
    '클래식 리포머 텐던 스트레치',
  ],
  'specialty-reformer-classical-reformer-semi-circle-wave-articulation': [
    '클래식 리포머 세미 써클 척추 파도 분절',
    '클래식 리포머 세미 서클',
  ],
  'specialty-reformer-classical-reformer-kneeling-chest-expansion-gaze': [
    '클래식 리포머 닐링 체스트 익스팬션 호흡 홀드',
    '클래식 리포머 무릎 대고 가슴 열기',
  ],
  'specialty-reformer-classical-reformer-thigh-stretch-quad-eccentric': [
    '클래식 리포머 싸이 스트레치 허벅지 전면 제어',
    '클래식 리포머 허벅지 앞 늘리기',
  ],
  'specialty-reformer-classical-reformer-snake-and-twist-spiral': [
    '클래식 리포머 스네이크 앤 트위스트 나선 아치',
    '클래식 리포머 스네이크와 트위스트',
  ],
  'specialty-reformer-classical-reformer-corkscrew-tic-toc-control': [
    '클래식 리포머 코크스크류 회전 분절 서클',
    '클래식 리포머 코르크스크루',
  ],
  'specialty-reformer-classical-reformer-long-spine-massage-straps': [
    '클래식 리포머 롱 스파인 마사지 스트랩 컨트롤',
    '클래식 리포머 롱 스파인 마사지',
  ],
  'specialty-reformer-classical-reformer-side-splits-adductor-skate': [
    '클래식 리포머 사이드 스플릿 내전·중둔근 밸런스',
    '클래식 리포머 사이드 스플릿',
  ],
  'specialty-reformer-classical-reformer-front-russian-splits-hinge': [
    '클래식 리포머 프론트 스플릿 고관절 런지 오픈',
    '클래식 리포머 프런트 스플릿',
  ],
  'specialty-cadillac-pedopull-standing-chest-expansion-plumbline': [
    '페드오풀 스탠딩 수직 기둥 체스트 익스팬션',
    '페디풀 서서 가슴 열기',
  ],
  'specialty-cadillac-pedopull-pilates-v-demi-plie-knee-bends': [
    '페드오풀 필라테스 V 수직 스쿼트 니 벤드',
    '페디풀 V자로 서서 무릎 굽히기',
  ],
  'specialty-cadillac-pedopull-single-leg-centering-press': [
    '페드오풀 싱글 레그 밸런스 암 서클',
    '페디풀 한 발로 서서 팔 원 그리기',
  ],
  'specialty-chair-foot-corrector-arch-saddle-press': [
    '풋 코렉터 족궁 아치 프레스 정렬',
    '풋 코렉터 발바닥 아치로 누르기',
  ],
  'specialty-chair-foot-corrector-heel-ball-metatarsal-articulation': [
    '풋 코렉터 발볼·뒤꿈치 3점 분절 릴리즈',
    '풋 코렉터 발볼과 뒤꿈치로 누르기',
  ],
  'specialty-mat-toe-exerciser-hallux-alignment-pull': [
    '토 엑서사이저 엄지발가락 중심선 외전 스트레치',
    '토 엑서사이저 엄지발가락 벌리기',
  ],
  'specialty-cadillac-neck-stretcher-cervical-hinge-posture': [
    '넥 스트레처 심부 목 뒤통수 저항 힌지',
    '넥 스트레처 머리와 몸통 위치 살피기',
  ],
  'specialty-mat-bean-bag-rollup-forearm-wrist-endurance': [
    '빈백 롤업 디바이스 전완·어깨 등척성 와인딩',
    '빈백 롤업 손목으로 줄 감기',
  ],
  'specialty-mat-classical-arm-weights-standing-boxing-rotation': [
    '클래식 암 웨이트 스탠딩 복싱 대각선 펀치',
    '손에 무게 들고 서서 대각선 펀치',
  ],
  'specialty-mat-classical-arm-weights-zip-up-shaving-combo': [
    '클래식 암 웨이트 짚업 앤 스파클러 서클',
    '손에 무게 들고 짚업과 원 그리기',
  ],
  'specialty-mat-classical-magic-circle-standing-adductor-pulse': [
    '클래식 매직써클 스탠딩 허벅지·가슴 중심선 조임',
    '서서 매직서클 조이기',
  ],
  'specialty-cadillac-guillotine-tower-supine-vertical-leg-press': [
    '기요틴 타워 수파인 수직 바 레그 프레스',
    '기요틴 타워 누워서 바 밀기',
  ],
  'specialty-cadillac-guillotine-tower-monkey-articulation-stretch': [
    '캐딜락 타워 몽키 고관절·발목 깊은 플렉션 스트레치',
    '타워 몽키 바와 발 위치 살피기',
  ],
  'specialty-barrel-small-barrel-arm-weights-chest-opener': [
    '스몰 바렐 암 웨이트 서클 가슴 확장',
    '스몰 배럴 손에 무게 들고 원 그리기',
  ],
  'specialty-cadillac-pedopull-seated-stool-tall-spine-press': [
    '페드오풀 시티드 스툴 직립 암 프레스',
    '페디풀 의자에 앉아 팔로 누르기',
  ],
  'specialty-mat-magic-circle-supine-single-leg-hamstring-compass': [
    '클래식 매직써클 수파인 발볼 견인 햄스트링 스트레치',
    '누워서 매직서클로 다리 뒤 늘리기',
  ],
  'specialty-mat-wall-classical-roll-down-arm-circles-peel': [
    '클래식 월 시리즈 벽 분절 롤다운 앤 암 서클',
    '벽에 기대서 롤다운과 팔 원 그리기',
  ],
  'specialty-chair-foot-corrector-seated-knee-alignment-press': [
    '풋 코렉터 시티드 무릎-두 번째 발가락 트래킹 프레스',
    '풋 코렉터 앉아서 무릎 방향 맞춰 누르기',
  ],
  'specialty-chair-high-chair-electric-pumping-backboard-tall': [
    '일렉트릭 하이 체어 등받이 직립 펌핑',
    '하이 체어 등받이 대고 페달 밟기',
  ],
  'specialty-chair-high-chair-going-up-front-vertical-ascent': [
    '일렉트릭 하이 체어 고잉 업 프론트 수직 상승',
    '하이 체어 앞으로 오르기',
  ],
  'specialty-chair-high-chair-going-up-side-external-hip': [
    '일렉트릭 하이 체어 고잉 업 사이드 외회전 리프트',
    '하이 체어 옆으로 오르기',
  ],
  'specialty-chair-high-chair-press-up-back-triceps-dip': [
    '하이 체어 프레스 업 백 핸들 삼두·하복부 리프트',
    '하이 체어 뒤로 짚고 몸 들어 올리기',
  ],
  'specialty-cadillac-arm-chair-baby-chair-boxing-diagonal': [
    '클래식 암 체어(베이비 체어) 시티드 복싱 프레스',
    '암 체어 앉아서 복싱',
  ],
  'specialty-cadillac-arm-chair-salute-diamond-overhead-reach': [
    '클래식 암 체어 설루트 사선 정수리 리치',
    '암 체어 머리 위로 사선 뻗기',
  ],
  'specialty-cadillac-arm-chair-side-twist-single-strap-spiral': [
    '클래식 암 체어 사이드 시티드 원암 스파이럴 프레스',
    '암 체어 옆으로 앉아 한 팔로 밀며 회전',
  ],
  'specialty-chair-wunda-chair-frog-facing-chair-standing': [
    '운다 체어 스탠딩 프로그 프론트 내전 펌프',
    '운다 체어 서서 프로그',
  ],
  'specialty-chair-wunda-chair-pull-up-hamstring-scoop': [
    '운다 체어 풀업 하복부 파이크 리프트',
    '운다 체어 파이크 풀업',
  ],
  'specialty-chair-wunda-chair-twist-pull-up-oblique-pike': [
    '운다 체어 트위스트 풀업 복사근 파이크',
    '운다 체어 트위스트 풀업',
  ],
  'specialty-chair-wunda-chair-horseback-straddle-scoop': [
    '운다 체어 호스백 시트 스트래들 프레스',
    '운다 체어 걸터앉아 호스백',
  ],
  'specialty-chair-wunda-chair-mountain-climber-sprinter-pump': [
    '운다 체어 마운틴 클라이머 스프린트 펌프',
    '운다 체어 마운틴 클라이머 빠르게 밟기',
  ],
  'specialty-chair-wunda-chair-table-top-reverse-bridge-dip': [
    '운다 체어 리버스 테이블탑 힙 앤 트라이셉스 프레스',
    '운다 체어 리버스 테이블에서 팔 펴기',
  ],
  'specialty-chair-wunda-chair-tendon-stretch-seated-hover': [
    '운다 체어 텐던 스트레치 시트 호버 아킬레스 릴리즈',
    '운다 체어 텐던 스트레치',
  ],
  'specialty-chair-wunda-chair-swan-dive-floor-to-pedal-rock': [
    '운다 체어 플로어 스완 프레스 흉추 신전',
    '운다 체어 바닥에서 스완 프레스',
  ],
  'specialty-chair-wunda-chair-kneeling-mermaid-over-seat': [
    '운다 체어 닐링 머메이드 옆구리 아크 스트레치',
    '운다 체어 무릎 대고 머메이드',
  ],
  'specialty-chair-high-chair-achilles-calf-pump-standing': [
    '하이 체어 스탠딩 아킬레스 카프 펌프',
    '하이 체어 서서 종아리로 누르기',
  ],
  'specialty-chair-wunda-chair-side-lying-body-twist-teaser': [
    '운다 체어 사이드 트위스트 투 V-티저 밸런스',
    '운다 체어 옆으로 돌려 티저',
  ],
  'specialty-reformer-konnector-single-rope-diagonal-arm-leg-sling': [
    '코넥터 싱글 로프 사선 팔·다리 교차 프레스',
    '코넥터 대각선으로 팔과 다리 밀기',
  ],
  'specialty-reformer-konnector-reciprocal-feet-walking-equalizer': [
    '코넥터 양발 교차 스트랩 워킹 이퀄라이저',
    '코넥터 스트랩 걸고 발 번갈아 걷기',
  ],
  'specialty-reformer-konnector-seated-oblique-sling-row-reach': [
    '코넥터 시티드 교차 로우 앤 리치 스파이럴',
    '코넥터 앉아서 한쪽 당기고 반대쪽 뻗기',
  ],
  'specialty-reformer-corealign-upright-reciprocal-gait-stride': [
    '코어얼라인 직립 보행 스트라이드 런지 글라이드',
    '리포머 걷기 · 코어얼라인 응용',
  ],
  'specialty-reformer-corealign-standing-arabesque-hinge-glide': [
    '코어얼라인 스탠딩 아라베스크 싱글 레그 힌지 글라이드',
    '리포머 한 발로 기울이기 · 코어얼라인 응용',
  ],
  'specialty-reformer-corealign-plank-alternating-cart-march': [
    '코어얼라인 플랭크 교차 니 마칭 글라이드',
    '리포머 플랭크 무릎 당기기 · 코어얼라인 응용',
  ],
  'specialty-mat-motr-roller-supine-balance-arm-sweep': [
    '모터(MOTR) 세로 롤러 밸런스 밴드 암 스윕',
    '폼롤러에 누워 밴드 당기기 · MOTR 응용',
  ],
  'specialty-mat-motr-standing-roller-calf-balance-row': [
    '모터(MOTR) 스탠딩 내로우 스탠스 밴드 하이 로우',
    '앞뒤로 서서 밴드 당기기 · MOTR 응용',
  ],
  'specialty-cadillac-bodhi-suspension-standing-assisted-hinge-squat': [
    '보디(Bodhi) 서스펜션 스탠딩 카운터밸런스 스쿼트 앤 오픈',
    '보디 서스펜션 손잡이 잡고 스쿼트',
  ],
  'specialty-cadillac-bodhi-suspension-supine-floating-bridge-hamstring': [
    '보디(Bodhi) 서스펜션 발목 루프 플로팅 햄스트링 컬',
    '보디 서스펜션 브리지에서 무릎 접기',
  ],
  'specialty-cadillac-bodhi-suspension-suspended-plank-pike': [
    '보디(Bodhi) 서스펜션 플로팅 플랭크 투 파이크',
    '보디 서스펜션 발을 걸고 플랭크에서 파이크',
  ],
  'specialty-cadillac-bodhi-suspension-standing-chest-press-fallout': [
    '보디(Bodhi) 서스펜션 스탠딩 인클라인 체스트 프레스',
    '보디 서스펜션 서서 가슴 앞 밀기',
  ],
  'specialty-cadillac-bodhi-suspension-floating-rear-foot-lunge': [
    '보디(Bodhi) 서스펜션 뒷발 플로팅 불가리안 런지',
    '보디 서스펜션 뒷발 걸고 런지',
  ],
  'specialty-cadillac-bodhi-suspension-standing-rotational-cross-open': [
    '보디(Bodhi) 서스펜션 스탠딩 원암 회전 오프너',
    '보디 서스펜션 한 손 잡고 가슴 돌리기',
  ],
  'specialty-cadillac-bodhi-suspension-spinal-traction-side-wave': [
    '보디(Bodhi) 서스펜션 스탠딩 견인 사이드 웨이브',
    '보디 서스펜션 서서 옆으로 기울이기',
  ],
  'specialty-reformer-konnector-asymmetric-single-leg-squat-row': [
    '코넥터 스탠딩 원레그 힌지 앤 대각선 로우',
    '코넥터 한 발로 서서 대각선 로우',
  ],
  'specialty-mat-motr-side-plank-roller-band-abduction': [
    '모터(MOTR) 포암 사이드 플랭크 밴드 오버헤드 프레스',
    '밴드로 사이드 플랭크 · MOTR 응용',
  ],
  'specialty-reformer-corealign-rotational-cart-torso-twist': [
    '코어얼라인 스탠딩 스플릿 런지 흉추 회전 푸시',
    '리포머 런지와 회전 · 코어얼라인 응용',
  ],
  'specialty-reformer-micro-athletic-bear-hover-4count-glide': [
    '슬로우 4카운트 베어 호버 마이크로 글라이드',
    '리포머 네 박자 베어에서 판 밀기',
  ],
  'specialty-reformer-micro-athletic-wheelbarrow-forearm-saw': [
    '슬로우 4카운트 휠배로우 전완 플랭크 쏘우',
    '리포머 네 박자 팔뚝 플랭크 쏘우',
  ],
  'specialty-reformer-micro-athletic-escalator-front-platform-lunge': [
    '슬로우 4카운트 에스컬레이터 플랫폼 런지',
    '리포머 네 박자 앞 발판 런지',
  ],
  'specialty-reformer-micro-athletic-carriage-reverse-counter-lunge': [
    '슬로우 4카운트 리버스 카운터 캐리지 런지',
    '리포머 네 박자 뒤로 런지',
  ],
  'specialty-reformer-micro-athletic-catfish-high-pike-hold': [
    '슬로우 4카운트 캣피시 하이 파이크 마이크로 펄스',
    '리포머 네 박자 파이크 작게 반복하기',
  ],
  'specialty-reformer-micro-athletic-french-twist-oblique-glide': [
    '슬로우 4카운트 프렌치 트위스트 복사근 글라이드',
    '리포머 네 박자 프렌치 트위스트',
  ],
  'specialty-reformer-micro-athletic-scrambled-eggs-outer-hip-sweep': [
    '슬로우 4카운트 스크램블 에그 중둔근 원형 스윕',
    '리포머 네 박자 스트랩으로 원 그리기',
  ],
  'specialty-reformer-micro-athletic-spider-wide-external-lunge': [
    '슬로우 4카운트 스파이더 와이드 외회전 글라이드',
    '리포머 네 박자 스파이더 런지',
  ],
  'specialty-reformer-micro-athletic-kneeling-inner-thigh-glide': [
    '슬로우 4카운트 닐링 내전근 마이크로 글라이드',
    '리포머 네 박자 무릎 대고 다리 모으기',
  ],
  'specialty-reformer-micro-athletic-giant-reverse-kneeling-crunch': [
    '슬로우 4카운트 리버스 자이언트 닐링 크런치',
    '리포머 네 박자 무릎 대고 크런치',
  ],
  'specialty-reformer-micro-athletic-standing-outer-hip-skater': [
    '슬로우 4카운트 스탠딩 스케이터 중둔근 프레스',
    '리포머 네 박자 서서 스케이터',
  ],
  'specialty-reformer-micro-athletic-forearm-cobra-lat-pull': [
    '슬로우 4카운트 프론 코브라 광배근 스트랩 풀',
    '리포머 네 박자 코브라에서 스트랩 당기기',
  ],
  'specialty-reformer-micro-athletic-bungee-strap-glute-kickback': [
    '슬로우 4카운트 전완 지지 스트랩 둔근 킥백',
    '리포머 네 박자 팔뚝 짚고 다리 뒤로 밀기',
  ],
  'specialty-reformer-micro-athletic-supine-crunch-strap-4count-hold': [
    '슬로우 4카운트 수파인 할로우 바디 스트랩 홀드',
    '리포머 네 박자 누워서 스트랩 누르기',
  ],
  'specialty-reformer-micro-athletic-seated-twisted-mermaid-crunch': [
    '슬로우 4카운트 시티드 오블리크 스트랩 사이드 벤드',
    '리포머 네 박자 앉아서 옆으로 기울이기',
  ],
  'specialty-chair-micro-athletic-chair-slow-single-leg-press-hold': [
    '슬로우 4카운트 체어 시티드 원레그 아이소메트릭 프레스',
    '체어 네 박자 앉아서 한 발로 누르기',
  ],
  'specialty-reformer-micro-athletic-supine-single-leg-bridge-slide': [
    '슬로우 4카운트 리포머 싱글 레그 브릿지 마이크로 슬라이드',
    '리포머 네 박자 한 발 브리지에서 판 밀기',
  ],
  'specialty-reformer-micro-athletic-kneeling-strap-biceps-posture-burn': [
    '슬로우 4카운트 톨 닐링 서번트 앤 바이셉스 홀드',
    '리포머 네 박자 무릎 대고 팔 접기',
  ],
  'specialty-chair-spiral-wave-seated-arch-and-curl-undulation': [
    '3차원 시티드 아치 앤 컬 척추 물결 웨이브',
    '앉아서 등을 펴고 말기',
  ],
  'specialty-mat-spiral-wave-seated-figure8-ribcage-spiral': [
    '3차원 시티드 8자(∞) 나선 흉곽 스파이럴',
    '앉아서 가슴으로 8자 그리기',
  ],
  'specialty-reformer-spiral-wave-reformer-pulley-circular-arm-wave': [
    '리포머 풀리 원형 암 스윕 앤 척추 웨이브',
    '리포머 팔로 원 그리며 등 펴고 말기',
  ],
  'specialty-reformer-spiral-wave-reformer-feet-straps-dolphin-wave': [
    '리포머 스트랩 돌핀 웨이브 고관절·척추 서클',
    '리포머 스트랩 돌핀과 골반 돌리기',
  ],
  'specialty-cadillac-spiral-wave-cadillac-pushthrough-circular-wave': [
    '캐딜락 상단 바 원형 서큘러 스파인 웨이브',
    '캐딜락 상단 바로 원 그리기',
  ],
  'specialty-mat-spiral-wave-quadruped-cat-ripple-articulation': [
    '네발기기 꼬리뼈부터 정수리까지 분절 리플 웨이브',
    '네발 자세에서 꼬리뼈부터 등 말기',
  ],
  'specialty-mat-spiral-wave-side-lying-rib-pelvis-counter-spiral': [
    '사이드 라잉 흉곽-골반 반대 방향 카운터 스파이럴',
    '옆으로 누워 가슴과 골반 반대로 돌리기',
  ],
  'specialty-barrel-spiral-wave-barrel-arch-to-curl-windmill': [
    '스파인 코렉터 아크 투 컬 원형 윈드밀 플로우',
    '스파인 코렉터 등 말고 팔로 원 그리기',
  ],
  'specialty-mat-spiral-wave-kneeling-hip-opener-spiral-arc': [
    '하프 닐링 고관절 나선 아크 앤 흉추 스윕',
    '한 무릎 대고 골반과 가슴 돌리기',
  ],
  'specialty-chair-spiral-wave-chair-pedal-spiral-mermaid-flow': [
    '체어 시티드 스파이럴 머메이드 투 스완 웨이브',
    '체어 앉아서 머메이드와 스완',
  ],
  'specialty-mat-spiral-wave-standing-fascia-slingshot-windmill': [
    '스탠딩 와이드 나선 윈드밀 근막 리바운드',
    '두 발 넓게 딛고 풍차처럼 돌기',
  ],
  'specialty-mat-spiral-wave-prone-cobra-rib-ripple': [
    '프론 코브라 스네이크 웨이브 흉추 언듈레이션',
    '엎드려 가슴부터 펴는 코브라',
  ],
  'specialty-mat-spiral-wave-seated-crosslegged-ocean-wave': [
    '시티드 오션 브레스 360도 측면·전후 원형 파동',
    '앉아서 갈비뼈 사방으로 호흡하기',
  ],
  'specialty-reformer-spiral-wave-reformer-eves-lunge-spiral-rainbow': [
    '리포머 런지 스파이럴 레인보우 아크 플로우',
    '리포머 런지에서 가슴 돌려 팔 뻗기',
  ],
  'specialty-mat-spiral-wave-supine-diagonal-starfish-reach': [
    '수파인 스타피시 대각선 팔다리 나선 언와인드',
    '누워서 대각선으로 팔다리 뻗기',
  ],
  'specialty-reformer-spiral-wave-reformer-mermaid-figure8-pulley': [
    '리포머 시티드 머메이드 8자 스파이럴 풀리 플로우',
    '리포머 앉아서 머메이드와 8자 그리기',
  ],
  'specialty-cadillac-spiral-wave-cadillac-hanging-pelvic-pendulum': [
    '캐딜락 서포트 견인 골반 시계추 스파이럴 감압',
    '캐딜락 상단 바 잡고 골반 좌우로 옮기기',
  ],
  'specialty-mat-spiral-wave-standing-crown-fountain-closing-breath': [
    '스탠딩 파운틴 웨이브 전신 분수 호흡 피날레',
    '서서 팔을 위로 뻗으며 호흡하기',
  ],
  'specialty-mat-small-classical-arm-weights-standing-boxing-zip': [
    '클래식 암 웨이트 스탠딩 지퍼 업 & 복싱 시리즈',
    '손에 무게 들고 서서 짚업과 복싱',
  ],
  'specialty-mat-small-classical-magic-circle-standing-center-press': [
    '매직서클 스탠딩 가슴 중심 프레스 & 내전근 연결',
    '매직서클 서서 가슴 앞과 허벅지로 누르기',
  ],
  'specialty-reformer-classical-reformer-semi-circle-arch-articulation': [
    '클래식 리포머 세미 서클 분절 아치 & 캐리지 슬라이드',
    '클래식 리포머 세미 서클과 판 밀기',
  ],
  'specialty-chair-high-electric-chair-standing-frog-press-front': [
    '체어 스탠딩 프로그 프레스 프론트 (뒤꿈치 V 정렬)',
    '체어 발을 V자로 두고 서서 프로그',
  ],
  'specialty-reformer-stott-reformer-second-position-parallel-glide': [
    '컨템포러리 리포머 세컨드 포지션 패러럴 프레스',
    '리포머 발 넓게 벌려 나란히 밀기',
  ],
  'specialty-reformer-stott-reformer-second-position-medial-rotation': [
    '컨템포러리 리포머 세컨드 포지션 고관절 내회전 프레스',
    '리포머 발 넓게 딛고 다리 안으로 돌려 밀기',
  ],
  'specialty-reformer-stott-reformer-single-leg-bicycle-developpe': [
    '컨템포러리 리포머 싱글 레그 바이시클 & 데벨로페',
    '리포머 한 발로 자전거 타기와 데벨로페',
  ],
  'specialty-reformer-stott-reformer-bend-and-stretch-medial-lateral': [
    '컨템포러리 리포머 스트랩 벤드 앤 스트레치 3방향 정렬',
    '리포머 스트랩 걸고 세 방향으로 다리 펴기',
  ],
  'specialty-reformer-stott-reformer-midback-triceps-and-45-reach': [
    '컨템포러리 리포머 미드백 시리즈 트라이셉스 & 45도 프레스',
    '리포머 팔 접었다 펴고 사선으로 밀기',
  ],
  'specialty-reformer-stott-reformer-back-rowing-plow-airplane': [
    '컨템포러리 리포머 백 로잉 플라우 & 에어플레인 오픈',
    '리포머 백 로잉에서 팔 벌리기',
  ],
  'specialty-reformer-stott-reformer-back-rowing-rolldown-obliques': [
    '컨템포러리 리포머 백 로잉 롤다운 오블리크 바이셉스',
    '리포머 백 로잉에서 몸통 돌려 팔 접기',
  ],
  'specialty-reformer-stott-reformer-front-rowing-offering-salute': [
    '컨템포러리 리포머 프론트 로잉 오퍼링 & 설루트',
    '리포머 프런트 로잉과 설루트',
  ],
  'specialty-reformer-stott-reformer-side-arm-sitting-rotator-cuff': [
    '컨템포러리 리포머 사이드 암 시팅 회전근개 내·외회전',
    '리포머 옆으로 앉아 팔 안팎으로 돌리기',
  ],
  'specialty-reformer-stott-reformer-short-box-hawk-bow-and-arrow': [
    '컨템포러리 숏박스 머메이드 호크 & 보우 앤 애로우',
    '숏박스 머메이드와 활 당기기',
  ],
  'specialty-reformer-stott-reformer-feet-pulling-straps-kneeling-one-leg': [
    '컨템포러리 리포머 발 스트랩 닐링 원 레그 풀',
    '리포머 무릎 대고 한 발로 스트랩 당기기',
  ],
  'specialty-mat-basi-mat-pelvic-curl-to-chest-lift-rotation-block': [
    'BASI 블록 시스템 펠빅 컬 & 체스트 리프트 로테이션 플로우',
    '골반 말기와 가슴 들어 회전',
  ],
  'specialty-reformer-basi-reformer-supine-abdominal-curl-arm-reach': [
    'BASI 리포머 수파인 체스트 리프트 & 스트랩 암 서클',
    '리포머 가슴 들고 스트랩으로 원 그리기',
  ],
  'specialty-cadillac-basi-cadillac-hip-opener-frog-circle-flow': [
    'BASI 캐딜락 레그 스프링 프로그 & 힙 서클 시퀀스',
    '캐딜락 다리 스프링 프로그와 원 그리기',
  ],
  'specialty-chair-basi-chair-lunge-forward-upright-pulse': [
    'BASI 체어 포워드 런지 수직 상승 & 정점 컨트롤',
    '체어 앞으로 런지하고 올라서기',
  ],
  'specialty-barrel-basi-barrel-side-over-oblique-lengthening': [
    'BASI 래더 바렐 사이드 오버 긴 옆구리 아치',
    '래더 바렐 사이드 오버',
  ],
  'specialty-cadillac-stott-cadillac-push-through-seated-cat-stretch': [
    '컨템포러리 캐딜락 시티드 푸시스루 척추 분절 파동',
    '캐딜락 앉아서 등 말며 바 밀기',
  ],
  'specialty-chair-stott-chair-mermaid-kneeling-side-press': [
    '컨템포러리 체어 닐링 머메이드 측면 페달 글라이드',
    '체어 무릎 대고 옆으로 페달 밀기',
  ],
  'specialty-mat-stott-mat-breast-stroke-prep-thoracic-lift': [
    '컨템포러리 매트 브레스트 스트로크 프렙 흉추 신전',
    '매트 평영 준비와 윗등 펴기',
  ],
  'specialty-reformer-stott-reformer-adductor-stretch-frog-combo': [
    '컨템포러리 리포머 스트랩 어덕터 오픈 & 다이아몬드 프레스',
    '리포머 스트랩 걸고 다이아몬드 밀기',
  ],
  'specialty-reformer-basi-reformer-down-stretch-thoracic-swan-arc': [
    'BASI 리포머 다운 스트레치 흉추 아치 글라이드',
    '리포머 다운 스트레치에서 가슴 열기',
  ],
  'specialty-chair-classical-wunda-push-down-standing-roll': [
    '운다 체어 정통 스탠딩 푸시 다운 척추 분절 프레스',
    '운다 체어 서서 등 말아 페달 누르기',
  ],
  'specialty-chair-classical-wunda-swan-front-and-one-arm': [
    '운다 체어 스완 프론트 & 싱글 암 비대칭 밸런스',
    '운다 체어 스완과 한 팔 균형',
  ],
  'specialty-chair-classical-wunda-teaser-on-top-pedal-press': [
    '운다 체어 시트 탑 티저 밸런스 & 페달 프레스',
    '운다 체어 앉아서 티저와 페달 누르기',
  ],
  'specialty-chair-classical-wunda-backward-arms-and-arm-frog': [
    '운다 체어 백워드 암즈 & 암 프로그 삼두·견갑 프레스',
    '운다 체어 뒤로 짚고 암 프로그',
  ],
  'specialty-chair-classical-wunda-horseback-adductor-pike': [
    '운다 체어 호스백 안장 내전근 스퀴즈 & 페달 프레스',
    '운다 체어 호스백과 페달 누르기',
  ],
  'specialty-chair-classical-wunda-mountain-climb-and-going-up-side': [
    '운다 체어 마운틴 클라임 & 고잉 업 사이드 외회전 상승',
    '운다 체어 마운틴 클라이머와 옆으로 오르기',
  ],
  'specialty-chair-classical-wunda-table-top-and-pull-up-one-arm': [
    '운다 체어 리버스 테이블 탑 & 싱글 암 풀업 코어 파이크',
    '운다 체어 리버스 테이블과 한 팔 풀업',
  ],
  'specialty-chair-classical-wunda-tendon-stretch-and-floor-teaser': [
    '운다 체어 텐던 스트레치 & 플로어 프레스 다운 티저',
    '운다 체어 텐던 스트레치와 바닥 티저',
  ],
  'specialty-barrel-classical-ladder-barrel-short-box-round-flat-twist': [
    '래더 바렐 정통 숏박스 시리즈 (라운드 · 플랫 · 트위스트 · 트리)',
    '래더 바렐 숏박스 네 동작',
  ],
  'specialty-barrel-classical-ladder-barrel-swan-dive-and-grasshopper': [
    '래더 바렐 풀 스완 & 그래스호퍼 후면 사슬 비트',
    '래더 바렐 스완과 그래스호퍼',
  ],
  'specialty-barrel-classical-ladder-barrel-horseback-and-laybacks': [
    '래더 바렐 호스백 안장 리프트 & 레이백 복부 제어',
    '래더 바렐 호스백과 뒤로 기울이기',
  ],
  'specialty-cadillac-classical-cadillac-rolldown-shaving-and-hug': [
    '캐딜락 롤다운 바 시티드 체스트 익스팬션 · 쉐이빙 & 허그',
    '캐딜락 롤다운 바 앉아서 팔 펴고 모으기',
  ],
  'specialty-cadillac-classical-cadillac-pushthrough-monkey-and-tower': [
    '캐딜락 하단 스프링 몽키 스트레치 & 타워 싱글 레그',
    '캐딜락 하단 스프링 몽키와 한 다리 타워',
  ],
  'specialty-cadillac-classical-cadillac-leg-springs-walking-beats-dolphin': [
    '캐딜락 레그 스프링 워킹 · 비트 · 시저스 & 돌핀',
    '캐딜락 다리 스프링 네 동작',
  ],
  'specialty-cadillac-classical-cadillac-side-kick-springs-inner-thigh': [
    '캐딜락 사이드 라잉 레그 스프링 프론트-백 킥 & 이너 싸이',
    '캐딜락 옆으로 누워 다리 앞뒤로 차기',
  ],
  'specialty-cadillac-classical-cadillac-standing-arm-springs-serving-butterfly': [
    '캐딜락 스탠딩 암 스프링 서빙 어 트레이 · 허그 & 버터플라이',
    '캐딜락 서서 팔 뻗고 모으기',
  ],
  'specialty-cadillac-classical-cadillac-trapeze-supported-hanging-back': [
    '캐딜락 상단 캐노피 서포티드 행잉 백 & 풀업 견인',
    '캐딜락 상단 바 잡고 행잉과 풀업',
  ],
  'specialty-reformer-classical-reformer-overhead-and-coordination': [
    '클래식 리포머 코디네이션 4박자 손·발·복부 동시 협응',
    '클래식 리포머 팔다리 네 박자 맞추기',
  ],
  'specialty-reformer-classical-reformer-tendon-stretch-footbar-lift': [
    '클래식 리포머 풋바 텐던 스트레치 복부 파이크 스윙',
    '클래식 리포머 텐던 스트레치와 파이크',
  ],
  'specialty-reformer-classical-reformer-snake-and-twist-spiral-plank': [
    '클래식 리포머 스네이크 앤 트위스트 나선 플랭크 아치',
    '클래식 리포머 플랭크에서 스네이크와 회전',
  ],
  'specialty-reformer-classical-reformer-running-and-pelvic-lift-closing': [
    '클래식 리포머 러닝 발목 펌핑 & 펠빅 리프트 정통 클로징',
    '클래식 리포머 러닝과 골반 들기',
  ],
  'specialty-mat-wall-pilates-footwork-articulating-bridge': [
    '월 필라테스 벽면 발바닥 지지 분절 브리지',
    '벽에 발 대고 브리지',
  ],
  'specialty-mat-wall-pilates-isometric-squat-heel-releve': [
    '월 필라테스 등 밀착 월 스쿼트 & 뒤꿈치 릴레베 펄스',
    '벽 스쿼트에서 뒤꿈치 들기',
  ],
  'specialty-mat-wall-pilates-supine-single-leg-glute-march': [
    '월 필라테스 벽면 브리지 싱글 레그 마치 교대 들기',
    '벽 브리지에서 다리 번갈아 들기',
  ],
  'specialty-mat-wall-pilates-standing-rolldown-thoracic-peel': [
    '월 필라테스 스탠딩 척추 벽 떼기 롤다운 & 롤업',
    '벽에서 등 떼고 말아 올리기',
  ],
  'specialty-mat-wall-pilates-standing-scapular-pushup-angel': [
    '월 필라테스 스탠딩 전완 월 슬라이드 & 월 엔젤',
    '벽에 팔뚝 대고 팔 올리기',
  ],
  'specialty-mat-wall-pilates-sidelying-abductor-wall-glide': [
    '월 필라테스 벽 밀착 사이드 라잉 중둔근 힐 슬라이드',
    '옆으로 누워 벽에 뒤꿈치 밀기',
  ],
  'specialty-mat-home-prop-sliders-supine-hamstring-bridge-curl': [
    '홈 슬라이더 수파인 브리지 햄스트링 편심성 컬',
    '슬라이더 브리지에서 무릎 접기',
  ],
  'specialty-mat-home-prop-sliders-standing-reverse-curtsy-glide': [
    '홈 슬라이더 스탠딩 리버스 & 커트시 런지 글라이드',
    '슬라이더로 뒤로 런지와 교차 런지',
  ],
  'specialty-mat-home-prop-loopband-supine-deadbug-hip-march': [
    '루프밴드 발등 걸기 수파인 데드버그 대각선 프레스',
    '발등에 고리 밴드 걸고 데드버그',
  ],
  'specialty-mat-home-prop-loopband-clamshell-and-side-plank-lift': [
    '루프밴드 클램쉘 외회전 & 전완 사이드 힙 리프트',
    '고리 밴드 클램과 사이드 플랭크',
  ],
  'specialty-mat-home-prop-toningball-standing-swan-and-side-reach': [
    '토닝볼 스탠딩 Y-W 등 조이기 & 오버헤드 측면 리치',
    '토닝볼 들고 Y·W자와 옆으로 뻗기',
  ],
  'specialty-mat-home-prop-foamroller-vertical-spine-angel-toetap': [
    '폼롤러 세로 눕기 흉곽 오픈 엔젤 & 코어 토탭 밸런스',
    '폼롤러 세로로 누워 팔 벌리고 발끝 닿기',
  ],
  'specialty-mat-home-prop-miniball-sacral-pelvic-circle-oblique': [
    '미니볼 천골 받침 무중력 골반 서클 & 하복부 시저스',
    '미니볼로 골반 받치고 원 그리기와 시저스',
  ],
  'specialty-mat-home-prop-magiccircle-supine-single-leg-stretch-press': [
    '매직서클 무릎 저항 싱글 레그 스트레치 아이소메트릭',
    '매직서클로 무릎을 받치고 한 다리 뻗기',
  ],
  'specialty-mat-home-prop-bosu-kneeling-hinge-and-bird-dog': [
    '보수 밸런스 돔 버드독 대각선 리치 & 무릎 힌지',
    '보수 위에서 버드독과 무릎 대고 기울이기',
  ],
  'specialty-mat-home-prop-theraband-seated-rowing-spine-twist': [
    '세라밴드 발바닥 걸기 시티드 리포머 로잉 & 스파인 트위스트',
    '발바닥에 밴드 걸고 앉아서 로우와 회전',
  ],
  'specialty-mat-home-prop-yogablock-supported-bridge-hip-flexor-stretch': [
    '요가 블록 천골 지지 장요근 릴리즈 & 싱글 레그 리치',
    '요가 블록으로 골반 받치고 한 다리 뻗기',
  ],
  'specialty-mat-home-mat-10min-morning-cat-mermaid-rib-wakeup': [
    '홈 10분 모닝 루틴 시티드 캣카우 & 측면 갈비뼈 호흡',
    '앉아서 등 말고 펴며 갈비뼈 호흡',
  ],
  'specialty-mat-home-mat-standing-pilates-hundred-balance-pump': [
    '홈 스탠딩 필라테스 V-스탠스 헌드레드 암 펌핑',
    'V자로 서서 헌드레드 팔 흔들기',
  ],
  'specialty-mat-home-mat-supine-figure-four-glute-rock-decompression': [
    '홈 매트 수파인 숫자 4 이상근 이완 & 골반 좌우 락킹',
    '누워서 다리 4자로 접고 골반 흔들기',
  ],
  'specialty-mat-wall-pilates-standing-calf-pump-ankle-alignment': [
    '월 필라테스 벽 터치 스탠딩 러닝 카프 펌프 & 발목 정렬',
    '벽 짚고 뒤꿈치 번갈아 들기',
  ],
  'specialty-reformer-barre-reformer-second-position-plie-releve-pulse': [
    '바레 리포머 세컨드 포지션 그랑 플리에 & 릴레베 글라이드',
    '바레 리포머 넓게 딛고 플리에와 뒤꿈치 들기',
  ],
  'specialty-reformer-barre-reformer-standing-strap-arabesque-attitude': [
    '바레 리포머 스탠딩 발 스트랩 아라베스크 & 애티튜드 리프트',
    '바레 리포머 발에 스트랩 걸고 아라베스크',
  ],
  'specialty-chair-barre-chair-curtsy-lunge-releve-combo': [
    '바레 체어 크로스오버 커트시 런지 & 릴레베 밸런스',
    '바레 체어 교차 런지와 뒤꿈치 들기',
  ],
  'specialty-cadillac-barre-cadillac-rolldown-bar-plie-releve-squat': [
    '바레 캐딜락 롤다운 바 스탠딩 플리에 & 릴레베 스쿼트',
    '바레 캐딜락 롤다운 바로 플리에와 뒤꿈치 들기',
  ],
  'specialty-mat-barre-mat-side-kneeling-rainbow-attitude-tap': [
    '바레 매트 사이드 닐링 레인보우 아크 탭 & 애티튜드 리프트',
    '바레 매트 옆으로 무릎 대고 다리로 활 그리기',
  ],
  'specialty-mat-barre-mat-forearm-attitude-donkey-pulse': [
    '바레 매트 전완 지지 외회전 애티튜드 글루트 프레스',
    '바레 매트 팔뚝 짚고 굽힌 다리 밀기',
  ],
  'specialty-reformer-athletic-reformer-skater-side-lunge-glide': [
    '애슬레틱 리포머 스케이터 힙 힌지 사이드 글라이드',
    '리포머 골반 접어 스케이터',
  ],
  'specialty-reformer-athletic-reformer-plank-to-arabesque-knee-tuck': [
    '애슬레틱 리포머 플랭크 싱글 레그 아라베스크 & 니 턱',
    '리포머 플랭크에서 다리 들고 무릎 당기기',
  ],
  'specialty-mat-barre-standing-dumbbell-biceps-plie-releve': [
    '바레 스탠딩 핸드 웨이트 세컨드 플리에 & 서빙 암 컬',
    '바레 손에 무게 들고 플리에와 팔 접기',
  ],
  'specialty-mat-barre-standing-magiccircle-releve-thigh-pulse': [
    '바레 스탠딩 매직서클 허벅지 안쪽 조이기 & 패러럴 릴레베',
    '바레 매직서클 끼고 뒤꿈치 들기',
  ],
  'specialty-barrel-barre-barrel-standing-portdebras-side-over': [
    '바레 래더 바렐 스탠딩 발레 스트레치 & 포드브라 측굴',
    '바레 래더 바렐 옆으로 기울여 팔 뻗기',
  ],
  'specialty-reformer-athletic-reformer-longbox-swan-to-swimming-beat': [
    '애슬레틱 리포머 롱박스 스완 리프트 & 스위밍 크로스 비트',
    '리포머 롱박스 스완과 엇갈려 수영하기',
  ],
  'specialty-reformer-athletic-reformer-box-kneeling-arabesque-sweep': [
    '애슬레틱 리포머 롱박스 포암 닐링 스트랩 사이드 스윕',
    '리포머 롱박스 팔뚝 짚고 옆으로 뻗기',
  ],
  'specialty-mat-barre-mat-standing-passe-hinge-airplane': [
    '바레 매트 스탠딩 파세 밸런스 → 에어플레인 싱글 레그 힌지',
    '바레 매트 파세에서 한 발로 기울이기',
  ],
  'specialty-cadillac-barre-cadillac-standing-armspring-portdebras-twist': [
    '바레 캐딜락 암 스프링 포드브라 오프닝 & 런지 회전',
    '바레 캐딜락 팔 벌리고 런지에서 회전',
  ],
  'specialty-reformer-athletic-reformer-scooter-releve-heel-lift': [
    '애슬레틱 리포머 스탠딩 스쿠터 지지 발 릴레베 콤보',
    '리포머 스쿠터에서 앞발 뒤꿈치 들기',
  ],
  'specialty-chair-athletic-chair-sidestep-pedal-pump-circuit': [
    '애슬레틱 체어 사이드 스텝업 & 팔꿈치 니 드라이브 서킷',
    '체어 옆으로 올라 무릎 당기기',
  ],
  'specialty-mat-barre-mat-seated-diamond-spine-twist-pulse': [
    '바레 매트 다이아몬드 시팅 포드브라 스파인 트위스트 2펄스',
    '바레 앉아서 팔 움직이며 몸통 돌리기',
  ],
  'specialty-reformer-athletic-reformer-jumpboard-single-leg-turnout-land': [
    '바레 점프보드 턴아웃 에샤페 & 소프트 플리에 착지',
    '바레 점프보드 에샤페와 플리에 착지',
  ],
  'specialty-mat-athletic-mat-plank-shoulder-tap-to-pike-reach': [
    '애슬레틱 매트 와이드 스탠스 항회전 숄더 탭 & 다운독 리치',
    '매트 어깨 번갈아 짚기와 다운독',
  ],
  'specialty-mat-barre-standing-reverence-portdebras-closing': [
    '바레 피날레 레베랑스 포드브라 호흡 & 센터링 마무리',
    '바레 마무리 인사와 팔 호흡',
  ],
  'specialty-mat-desk-reset-seated-chin-nod-suboccipital-lengthen': [
    '데스크 리셋 심부 경추 굴곡근 친 노딩 & 후두하근 이완',
    '누워서 고개 가볍게 끄덕이기',
  ],
  'specialty-mat-desk-reset-sidelying-thoracic-book-opening-arc': [
    '데스크 리셋 사이드 라잉 북 오프닝 흉추 회전 & 대흉근 해방',
    '옆으로 누워 책 펼치듯 가슴 돌리기',
  ],
  'specialty-reformer-desk-reset-reformer-supine-psoas-eve-lunge-stretch': [
    '데스크 리셋 리포머 이브즈 런지 장요근 & 허벅지 전면 해방',
    '리포머 이브스 런지로 다리 앞 늘리기',
  ],
  'specialty-chair-senior-chair-supported-sit-to-stand-transfer': [
    '시니어 밸런스 체어 페달 보조 앉았다 일어서기 기능 전환',
    '의자에서 앉았다 일어서기',
  ],
  'specialty-mat-senior-standing-tandem-balance-ankle-strategy': [
    '시니어 밸런스 일자 걸음 탠덤 스탠스 & 발목 균형 전략',
    '두 발 일렬로 세워 균형 잡기',
  ],
  'specialty-barrel-desk-reset-barrel-pillow-supported-chest-expansion': [
    '데스크 리셋 스파인 코렉터 머리 받침 흉추 아치 호흡',
    '스파인 코렉터에 머리 대고 가슴 펴며 호흡',
  ],
  'specialty-mat-desk-reset-seated-360-ribcage-breath-diaphragm': [
    '데스크 리셋 360도 백 리브 호흡 & 골반저근 동조',
    '등 쪽 갈비뼈를 넓히는 호흡',
  ],
  'specialty-mat-senior-supine-strap-hamstring-floss-ankle-alphabet': [
    '시니어·데스크 수파인 밴드 햄스트링 글라이드 & 발목 원 그리기',
    '누워서 밴드로 다리 뒤 늘리고 발목 돌리기',
  ],
  'specialty-reformer-desk-reset-reformer-box-tall-sit-pelvic-clock': [
    '데스크 리셋 리포머 박스 걸터앉기 좌골 중립 찾기',
    '리포머 박스에 걸터앉아 골반 중심 찾기',
  ],
  'specialty-cadillac-senior-cadillac-seated-rolldown-bar-scapular-glide': [
    '시니어·데스크 캐딜락 시티드 롤다운 바 날개뼈 전인·후인',
    '캐딜락 롤다운 바 잡고 날개뼈 모았다 벌리기',
  ],
  'specialty-mat-desk-reset-mat-quadruped-thread-the-needle': [
    '데스크 리셋 네발기기 스레드 더 니들 등 상부 바늘꿰기',
    '네발 자세에서 바늘 꿰기',
  ],
  'specialty-chair-senior-chair-seated-ankle-pump-venous-return': [
    '시니어·산전 체어 시티드 풋워크 & 발목 펌핑 순환',
    '체어 앉아서 풋워크와 발목 움직이기',
  ],
  'specialty-reformer-desk-reset-reformer-supine-miniball-knee-sway': [
    '데스크 리셋 리포머 미니볼 무릎 스웨이 요추 긴장 완화',
    '리포머 미니볼로 무릎 좌우로 기울이기',
  ],
  'specialty-mat-desk-reset-foamroller-supine-pectoral-snowangel': [
    '데스크 리셋 세로 폼롤러 스노우 엔젤 소흉근 마사지 호흡',
    '폼롤러 세로로 누워 스노 엔젤',
  ],
  'specialty-mat-desk-reset-theraband-seated-w-external-draw': [
    '데스크 리셋 세라밴드 손바닥 위 W자 외회전 견갑 세팅',
    '밴드 손바닥 위로 두고 W자로 벌리기',
  ],
  'specialty-mat-senior-standing-hip-hinge-goodmorning-neutral-back': [
    '시니어·중립 척추 스탠딩 힙 힌지 굿모닝 허리 보호 숙이기',
    '서서 등을 곧게 유지하며 고관절 접기',
  ],
  'specialty-mat-desk-reset-mat-prone-sphinx-forearm-neck-release': [
    '데스크 리셋 프론 스핑크스 전완 지지 흉추 세우기 & 목 반원',
    '엎드려 팔뚝 짚고 스핑크스와 목 반원',
  ],
  'specialty-reformer-senior-reformer-lowspring-straps-micro-hip-circle': [
    '시니어 리포머 헤드레스트 업 스몰 힙 서클 고관절 윤활',
    '리포머 머리를 받치고 작은 원 그리기',
  ],
  'specialty-reformer-desk-reset-reformer-seated-lateral-mermaid-neck-drop': [
    '데스크 리셋 리포머 박스 걸터앉은 머메이드 & 승모근 릴리즈',
    '리포머 박스에 걸터앉아 머메이드',
  ],
  'specialty-mat-senior-standing-wall-assisted-stork-hip-hike': [
    '시니어·러너 벽 보조 한 발 서기 중둔근 골반 수평 리프트',
    '벽 짚고 한 발로 골반 수평 맞추기',
  ],
  'specialty-mat-desk-reset-closing-shoulder-drop-calm-exhale': [
    '데스크·시니어 마무리 긴 날숨 어깨 긴장 이완 호흡',
    '길게 내쉬며 어깨 힘 풀기',
  ],
};

const suffixes: Readonly<Record<string, readonly [source: string, title: string, kind: string]>> = {
  'var-miniball': [' · 미니볼 내전근', '미니볼', 'prop-mini-ball'],
  'var-roller': [' · 폼롤러 밸런스', '폼롤러', 'prop-foam-roller'],
  'var-band': [' · 세라밴드 탄성', '밴드', 'prop-theraband'],
  'var-circle': [' · 써클링 저항', '매직서클', 'prop-magic-circle'],
  'var-pulse': [' · 엔드레인지 3펄스', '작게 반복하기', 'tempo-pulse'],
  'var-toningball': [' · 토닝볼 암 라인', '토닝볼', 'prop-toning-ball'],
  'var-single-leg': [' · 싱글 레그 심화', '한 다리', 'single-leg'],
  'var-hold': [' · 5초 정점 홀드', '잠시 멈추기', 'isometric-hold'],
  'var-prep': [' · 입문 지지 프렙', '준비 자세', 'regression-supported'],
  'var-light-spring': [' · 라이트 스프링 코어 제어', '가벼운 스프링', 'spring-light-control'],
  'var-loopband': [' · 루프밴드 중둔근', '고리 밴드', 'prop-loop-band'],
  'var-rotation': [' · 흉추 로테이션 결합', '회전', 'rotation-layer'],
  'var-one-arm': [' · 원암 항회전 심화', '한 팔', 'unilateral-arm'],
  'var-bosu': [' · 보수 밸런스 심화', '보수', 'prop-bosu'],
  'gentle-prep': [' · 완화 템포 프렙', '준비 자세', 'regression-supported'],
  'eccentric-hold': [' · 4초 편심성 제어 홀드', '천천히 돌아오기', 'isometric-hold'],
  'miniball-align': [' · 미니볼 정렬 피드백', '미니볼', 'prop-mini-ball'],
  'micro-pulse': [' · 정점 마이크로 3펄스', '작게 반복하기', 'tempo-pulse'],
};

// Match complete authored lines, never fragments inside instructor notes.
// This also covers repetitions inherited by a variation or one of its layers.
const replacements: Readonly<Record<string, string>> = {
  // 원본 주의문과 변형이 물려받은 주의문
  '어깨 충돌증후군이 있는 회원님은 팔꿈치를 살짝 구부려 범위를 줄입니다.':
    '팔을 올릴 때 어깨가 아프거나 걸리면 멈춰요. 다시 시작하기 전 강사와 범위를 확인하세요.',
  '헤드레스트는 반드시 Flat! 햄스트링 쥐가 잘 나는 회원님은 풋바에 발아치(Arches)를 대거나 스프링을 2R 1B로 높입니다.':
    '머리 받침을 평평하게 내려요. 허벅지 뒤가 뭉치면 멈추고 강사와 발 위치와 스프링을 확인하세요.',
  '목 통증 호소 시 헤드레스트를 올린 상태에서 머리를 내려놓고(Head down)하거나 한 손으로 뒤통수를 받치게 합니다.':
    '목이 아프면 멈추고 머리를 내려놓아요. 머리 받침은 강사와 맞춰요.',
  '요추 디스크 병력이 있는 회원님은 라운드백 대신 중립 척추 힌지(Flat Back Hinge) 위주로 진행합니다.':
    '허리 상태로 굽히는 범위에 제한이 있다면 먼저 담당 의료진과 상의하세요.',
  '무릎이 예민한 회원님은 캐리지 위에 패드를 덧대거나 엉덩이를 뒤꿈치에 살짝 내려놓고(Low Kneeling) 진행합니다.':
    '무릎 아래에 패드를 대도 불편하면 멈추고 강사와 다른 자세를 찾아요.',
  '기구 옆에 설 때 미끄럼 방지 패드를 확인하고, 초보자는 처음에 한 손으로 풋바를 가볍게 터치하게 합니다.':
    '발을 디딜 곳이 미끄럽지 않은지 확인하고 강사와 풋바를 짚을 위치부터 정해요.',
  '균형 감각이 부족한 회원님은 체어 핸들을 장착하거나 벽/폴대 옆에서 한 손을 짚고 진행합니다.':
    '강사가 체어와 손잡이를 고정한 뒤에 올라가요. 균형이 잡히지 않으면 올라가지 마세요.',
  '손목 통증이 있는 회원님은 시트 대신 팔꿈치를 대는 포암 플랭크(Forearm Plank)로 대체합니다.':
    '손목이 아프면 체중을 싣지 말고 멈춰요. 강사와 팔을 받칠 방법을 확인해요.',
  '고관절이나 무릎이 불편한 회원님은 다리를 앞으로 내어 걸터앉거나 양반다리로 진행합니다.':
    '고관절이나 무릎이 불편하면 멈추고 다리를 편하게 둘 자리를 강사와 찾아요.',
  '어지럼증이 있는 회원님은 너무 오래 고개를 숙이지 않고 무릎을 살짝 구부려 천천히 올라오도록 케어합니다.':
    '어지러우면 바로 멈추고 강사에게 알려요. 혼자 급히 일어서지 마세요.',
  '균형 감각이 약한 회원님은 풋바에서 손을 떼지 않고 진행하도록 안내합니다.':
    '두 손으로 고정된 풋바를 계속 짚어요. 중심이 흔들리면 판을 멈추고 강사의 도움을 받아요.',
  '허리 디스크 병력이 있는 회원님은 과도한 회전(트위스트) 대신 측면 굴곡 유지만 진행합니다.':
    '허리를 돌릴 때 불편하면 멈춰요. 허리 움직임에 제한이 있다면 먼저 담당 의료진과 상의하세요.',
  '1R가 무거운 여성 회원님들께는 1B(파랑 1개)로 낮춰 정확한 삼두 자극을 유도합니다.':
    '팔을 펴기 어렵거나 어깨가 들리면 멈추고 강사와 스프링을 다시 맞춰요.',
  '손목 통증이 있는 회원님은 전완근(Forearm)을 시트에 대고 진행하도록 수정합니다.':
    '손목이 아프면 즉시 멈추고 강사와 팔을 받칠 위치를 다시 정해요.',
  '허리가 매트에서 뜨지 않도록 다리 높이를 회원님의 코어 근력에 맞게 조절하세요.':
    '다리를 내릴 때 허리가 과하게 뜨면 다리 높이를 조금 올려요.',
  '쥐가 쉽게 나는 회원님은 캐리지 가동범위를 절반으로 줄여 등척성 수축 위주로 진행합니다.':
    '다리에 쥐가 나면 강사의 도움을 받아 판을 멈추고 쉬세요.',
  '무릎 아래에 얇은 패드나 미니 매트를 깔아주어 슬개골 압박을 예방하세요.':
    '무릎이 닿는 곳에 얇은 패드를 대고, 눌리는 느낌이 남으면 멈춰요.',
  '급성 디스크·골다공증·경추 통증 시 굴르기 제외 (밸런스 홀드로 대체)':
    '목이나 등에 통증이 있거나 척추와 뼈에 부담을 줄여야 한다면 구르지 마세요. 가능한 범위는 담당 의료진과 먼저 상의하세요.',
  '요추 평탄화·꼬리뼈 통증·골다공증 대상자는 구르기 생략 후 티저 프렙으로 대체':
    '꼬리뼈가 아프거나 허리와 뼈에 부담을 줄여야 한다면 구르는 동작은 건너뛰세요.',
  '디스크 회전+굴곡 금기 대상자는 수직 축 회전(스파인 트위스트)까지만 진행':
    '허리를 굽히거나 돌리는 데 제한이 있다면 이 동작은 건너뛰세요.',
  '무릎 관절 통증 시 발목 과도한 반동 킥 주의':
    '무릎이 아프면 다리 차기를 멈춰요. 발뒤꿈치를 반동으로 당기지 마세요.',
  '골다공증·경추 디스크 대상자 제외 (하프 롤백으로 대체)':
    '목이나 뼈에 부담을 줄여야 한다면 등을 말아 일어나지 마세요. 먼저 담당 의료진과 상의하세요.',
  '경추 병변·고혈압·녹내장·골다공증 시 인버전 동작 금지':
    '목이나 뼈에 부담을 줄여야 하거나 혈압·안압에 주의가 필요하면 거꾸로 서는 자세는 피하세요.',
  '요추 통증 시 한 다리 발바닥을 매트에 둔 원레그 티저로 완화':
    '허리가 아프면 멈추고 강사와 발을 지지할 위치를 확인해요.',
  '경추 통증·고혈압·어지럼증 대상자 실시 제외':
    '목이 아프거나 어지럽다면 멈춰요. 혈압에 주의가 필요하면 이 동작은 건너뛰세요.',
  '손목 통증 시 무릎 지지 푸시업 또는 경사면 지지로 완화':
    '손목이 아프면 멈춰요. 손으로 체중을 받치는 자세는 강사와 먼저 확인해요.',
  '요추 디스크 급성기 대상자는 플랫백(핸즈 백) 변형부터 시작':
    '허리 통증이 심하거나 움직임에 제한이 있다면 이 동작을 쉬고 담당 의료진과 상의하세요.',
  '헤드레스트 올림 금지! 경추 질환·골다공증·녹내장 대상자 제외':
    '머리 받침을 평평하게 내려요. 목이나 뼈에 부담을 줄여야 하거나 안압에 주의가 필요하면 이 동작은 피하세요.',
  '무릎 통증·견관절 전방 불안정 시 일반 펠빅 브릿지로 대체':
    '무릎이 아프거나 어깨가 불안정하면 이 동작은 건너뛰세요.',
  '무릎 통증 시 무릎 패드 덧대기 또는 스탠딩 스쿠터로 대체':
    '무릎이 아프면 멈춰요. 패드를 댈 위치와 다른 지지 방법을 강사와 확인하세요.',
  '요추 과전만 통증 시 가동 범위 축소 및 복부 연결 우선 확인':
    '허리가 아프면 등을 더 펴지 말고 멈춰요. 허리가 과하게 꺾이는지 강사와 확인해요.',
  '고난도 균형 동작으로 손목 불안정·어지럼증 대상자 제외, 스포팅 필수':
    '강사가 옆에서 직접 지지할 때만 연습해요. 손목이 불안정하거나 어지러우면 시도하지 마세요.',
  '고관절 내전근 염좌 및 무릎 내측 통증 시 제외':
    '허벅지 안쪽을 다쳤거나 무릎 안쪽이 아프면 이 동작은 피하세요.',
  '상급자 전용 동작 · 손목·견관절 불안정 시 실시 금지 및 강사 밀착 스포팅':
    '손목과 어깨로 체중을 안정적으로 받칠 수 있을 때 강사의 직접 보조를 받아 연습하세요.',
  '균형 상실 방지를 위해 미끄럼 방지 그립 양말 착용 필수':
    '발이 미끄러지지 않는지 확인해요. 강사가 풋바와 움직이는 판을 잡은 뒤 올라가세요.',
  '상급 스탠딩 동작 · 첫 시도 시 반드시 프론트 스플릿 숙련 후 진행':
    '앞발을 풋바에 두는 프런트 스플릿을 먼저 익혀요. 강사가 판을 잡은 뒤 올라가세요.',
  '회전근개 통증 시 가벼운 노란/파란 스프링으로 장력 하향':
    '어깨가 아프면 멈추고 강사와 스프링과 팔을 움직일 범위를 확인해요.',
  '바 아래 머리 위치가 부딪히지 않도록 누운 거리 사전 세팅 필수':
    '시작하기 전에 강사와 바가 지나갈 길을 확인해요. 머리가 바에 닿지 않도록 눕는 자리를 맞춰요.',
  '하단 스프링 세이프티 스트랩 미체결 시 절대 실시 금지 · 경추 질환 제외':
    '강사가 하단 스프링과 안전 스트랩을 확인하고 바를 잡아 줄 때만 진행해요. 목에 부담이 있으면 건너뛰세요.',
  '퍼지 스트랩 체결 안전 확인 필수 · 회전근개 손상 시 하프 행잉까지만 진행':
    '강사 시범만 보세요. 직접 매달리거나 몸을 돌리지 마세요.',
  '요추 협착·전방전위증 대상자는 낮은 흉추 신전 범위로만 제한':
    '허리를 펴는 데 제한이 있다면 먼저 담당 의료진과 상의하세요.',
  '핸들이 있는 체어에서 먼저 연습 후 핸즈프리 진행 · 무릎 통증 주의':
    '강사가 고정한 손잡이를 잡고 연습해요. 무릎이 아프면 바로 멈춰요.',
  '낙상 방지를 위해 체어 주변 공간 확보 및 핸들 보조 권장':
    '체어 주변을 비우고 손잡이 고정과 내려올 자리를 강사와 확인해요.',
  '지지 다리 피로 누적 시 즉시 휴식 · 전방십자인대 재활 초기 제외':
    '지지하는 다리가 떨리면 강사의 도움을 받아 내려와 쉬세요. 무릎을 다쳤다면 재개 시점을 담당 의료진과 상의하세요.',
  '손목 통증 시 시트 양옆 모서리를 감싸 쥐어 손목 신전 각도 완화':
    '손목이 아프면 멈추고 강사와 손을 짚을 위치를 다시 정해요.',
  '아킬레스건염 급성기에는 과도한 배측굴곡 바운스 금지':
    '발목이나 뒤꿈치가 아프면 멈춰요. 반동으로 발목을 꺾지 마세요.',
  '요추 측면 디스크 통증 시 가동 범위를 중립 사선 정렬까지만 제한':
    '허리가 아프면 옆으로 기울이기를 멈추고 강사에게 알려요.',
  '척추관 협착증·요추 분리증 대상자는 다트(Dart) 범위까지만 수행':
    '허리를 뒤로 젖히는 데 제한이 있다면 시도하기 전에 담당 의료진과 상의하세요.',
  '경추 불편감이나 안압·혈압 부담이 있으면 다리를 머리 위로 넘기지 않고 펠빅 컬로 대체하세요.':
    '목이 불편하거나 안압·혈압에 주의가 필요하면 다리를 머리 위로 넘기지 마세요.',
  '경추·무릎 불편감이나 골밀도 저하가 있다면 롤링 동작을 생략하고 시티드 밸런스로 대체하세요.':
    '목이나 무릎이 불편하거나 뼈에 부담을 줄여야 한다면 구르기는 건너뛰세요.',
  '손목 통증이 있으면 전완 지지나 푸시업 바·롤드 매트를 활용해 각도를 줄이세요.':
    '손목이 아프면 멈추고 강사와 손을 짚을 위치를 확인해요.',
  '손목에 불편감이 있으면 링 패드에 손바닥 전체를 평평하게 대고 압력을 50%로 낮추세요.':
    '손목이 불편하면 링 누르기를 멈추고 손바닥이 패드에 고르게 닿는지 살펴요.',
  '롤러에서 떨어질 위험이 있으면 한 팔 또는 한 다리만 단독으로 움직이는 단계부터 진행하세요.':
    '롤러 위에서 중심을 잃을 것 같으면 멈추고 강사의 도움을 받아 내려와요.',
  '무릎 뒤가 과도하게 펴지지 않게 1% 여유를 남기고 허벅지 근육으로 지지하세요.':
    '다리를 펴도 무릎을 뒤로 꺾지 말고 허벅지로 지지해요.',
  '경추 불편감·고혈압·골다공증 위험이 있으면 오버헤드 대신 수파인 암 프레스로 대체하세요.':
    '목이나 뼈에 부담을 줄여야 하거나 혈압에 주의가 필요하면 오버헤드는 피하세요.',
  '뒷무릎 아래 얇은 패드를 깔아 슬개골 압박을 예방하고 풋바에 손을 짚어 균형을 유지하세요.':
    '뒷무릎 아래에 패드를 대고 고정된 풋바에 손을 짚어 균형을 잡아요.',
  '푸쉬스루 바 반동에 주의해 손에서 바가 절대 미끄러지지 않게 끝까지 제어하세요.':
    '강사가 푸시스루 바를 잡아 준 뒤 시작해요. 돌아올 때도 두 손에서 바가 미끄러지지 않게 해요.',
  '세이프티 스트랩 체결은 필수이며, 경추 압박이 있으면 양발 타워 프렙부터 충분히 익히세요.':
    '강사와 안전 스트랩을 확인해요. 목이 눌리면 바로 멈추고 강사의 도움을 받으세요.',
  '팔꿈치를 끝까지 튕기듯 펴지 말고 1% 부드럽게 제어하며 뻗어주세요.':
    '팔꿈치를 튕기거나 뒤로 꺾지 말고 부드럽게 펴요.',
  '페달이 발에서 미끄러지지 않게 양말을 벗거나 그립 양말을 착용해 안전하게 진행하세요.':
    '발을 올리기 전에 페달이 미끄럽지 않은지 확인해요.',
  '지지 무릎이 과신전되지 않게 1% 부드럽게 두고 무리한 깊이보다 정렬을 우선하세요.':
    '체중을 받치는 무릎을 뒤로 꺾지 마세요. 깊이보다 무릎 방향을 먼저 살펴요.',
  '고관절에서 걸리는 소리가 나면 다리 벌림 폭을 70%로 줄여 부드럽게 회전하세요.':
    '고관절이 걸리거나 아프면 멈춰요. 다리를 벌릴 범위를 강사와 먼저 맞춰요.',
  '초보자는 두 무릎을 테이블탑으로 접은 채 상체만 올라오는 프렙부터 시작하세요.':
    '처음에는 두 무릎을 접고 상체만 들 수 있는지 강사와 확인해요.',
  '래더 바렐보다 낮아 초보자도 안전하며, 아래쪽 다리를 살짝 굽히면 지지력이 커집니다.':
    '아래쪽 무릎을 살짝 굽혀 지지해요. 낮은 기구에서도 균형을 먼저 확인하세요.',
  '래더 바렐보다 낮아 안전하며, 허리가 뻐근하면 다리 높이를 수평 이하로 낮추세요.':
    '허리가 불편하면 다리 들기를 멈추고 강사와 기댈 위치를 다시 맞춰요.',
  '세이프티 스트랩 미체결 상태에서는 절대 진행하지 마세요.':
    '강사가 안전 스트랩을 확인하고 바를 받쳐 주기 전에는 시작하지 마세요.',
  '양손 풀업(파이크)이 완벽히 안정된 숙련자만 진입하고, 어깨 불편 시 즉시 양손으로 전환하세요.':
    '양손으로 파이크를 안정적으로 익힌 뒤 강사의 보조를 받아요. 어깨가 불편하면 멈추세요.',
  '손목 부담이 있으면 페달을 바닥에 완전히 고정하고 무릎 띄우기 시간만 2초씩 짧게 나누세요.':
    '손목이 불편하면 무릎을 띄우지 말고 멈춰요. 페달 고정은 강사가 확인해요.',
  '어깨가 흔들리면 양손 프론 스완으로 안정화한 뒤 1초씩만 한 손을 떼어 연습하세요.':
    '어깨가 흔들리면 한 손을 떼지 마세요. 강사와 양손으로 지지하는 자세부터 확인해요.',
  '어깨 안정성이 충분한 상급자용 동작이며, 처음엔 양발을 페달에 둔 사이드 플랭크부터 연습하세요.':
    '어깨로 체중을 안정적으로 지지해야 해요. 강사와 양발을 페달에 둔 자세부터 살펴요.',
  '햄스트링 경련이 나면 컬 없이 짐볼 정적 브리지 10초 홀드로 조절하세요.':
    '허벅지 뒤에 쥐가 나면 공이 구르지 않게 강사의 도움을 받아 멈추고 쉬세요.',
  '공이 구를 위험이 있으면 발뒤꿈치를 벽에 붙여 단단한 지지점을 만드세요.':
    '공이 움직이면 일단 멈춰요. 발을 지지할 자리와 공의 위치부터 확인해요.',
  '양발 세미서클이 완전히 편해진 상급자용이며, 허리 불편 시 양발 버전으로 즉시 복귀하세요.':
    '두 발을 댄 세미 서클을 먼저 익혀요. 허리가 불편하면 멈추고 강사에게 알려요.',
  '기본 풋바 지지 프론트 스플릿이 완벽히 안정된 숙련자만 손을 떼고 진행하세요.':
    '두 손으로 풋바를 잡은 프런트 스플릿을 먼저 익혀요. 강사가 옆에서 지지하지 않을 때는 손을 떼지 마세요.',
  '강사의 직접 보조(Spotting) 하에 상급자만 수행하며 어지럼증·혈압 부담 시 제외하세요.':
    '직접 매달리지 말고 강사 시범만 보세요. 어지럽거나 혈압에 주의가 필요하면 이 동작은 건너뛰세요.',
  '손목·어깨·혈압 부담이 있으면 생략하고 네발기기 베어 호버로 대체하세요.':
    '손목이나 어깨로 체중을 받치기 어렵거나 혈압에 주의가 필요하면 건너뛰세요.',
  '균형이 흔들리면 뒷무릎을 캐리지 위 패드에 대고 닐링 버전으로 안전하게 진행하세요.':
    '균형이 흔들리면 판을 멈추고 강사의 도움을 받아 내려와요.',
  '풋바 높이가 높으면 풋바를 한 단계 낮추고 발목을 가볍게 플렉스해 무릎을 보호하세요.':
    '무릎이 불편하면 멈춰요. 기구에 올라가기 전에 강사와 풋바 높이와 발 위치를 맞춰요.',
  '척추 중립 유지가 필요한 회원님은 구르기 대신 좌골 뒤 밸런스 호흡 유지로 대체합니다.':
    '등을 곧게 유지해야 한다면 구르는 동작은 피하고 강사와 앉은 자세를 확인해요.',
  '체어 핸들을 장착하거나 벽 옆에서 손끝으로 균형을 보조하며 안전하게 승하차합니다.':
    '기구가 고정됐는지 확인해요. 강사의 도움을 받아 손잡이나 고정된 지지대를 짚고 오르내려요.',
  '손목이 약한 회원님은 캐리지 위에 롱박스를 세로로 올리고 전완을 기대어 손목 부담을 완전히 없앱니다.':
    '손목이 불편하면 멈춰요. 강사와 박스가 고정되는지 확인한 뒤 팔을 받칠 방법을 정해요.',
  '반드시 헤드레스트가 평평한지 확인한 뒤 골반을 들어 올려 경추 압박을 예방합니다.':
    '머리 받침을 평평하게 내린 뒤에만 골반을 들어요. 목이 눌리면 바로 멈추세요.',
  '양말이 미끄럽지 않은 논슬립 상태인지 확인하고 급하게 튕기지 않도록 3초씩 머물며 교대합니다.':
    '발이 미끄럽지 않은지 확인하고 반동 없이 천천히 바꿔요.',
  '하단 스프링 사용 시 반드시 안전 스트랩(Safety Strap)을 먼저 체결하고 손에서 바를 절대 놓지 않습니다.':
    '하단 스프링을 쓸 때는 강사가 안전 스트랩과 바를 확인한 뒤 시작해요. 돌아올 때도 바를 놓지 마세요.',
  '손아귀 악력이 약하거나 어깨 불안정이 있는 회원님께는 무리하게 매달리지 않고 롤백 바 스탠딩 캣으로 대체합니다.':
    '손과 어깨로 체중을 지지하기 어렵다면 매달리지 마세요. 강사 시범만 살펴요.',
  '내려올 때 어깨 관절에 덜컥 매달리지 않도록 끝 지점에서도 겨드랑이 아래 10% 기본 지지를 남겨 둡니다.':
    '강사 시범만 보세요. 혼자 바에 매달리거나 지지하던 발을 떼지 마세요.',
  '무릎이 불편한 회원님은 캐딜락 매트 모서리에 두 다리를 아래로 내려 걸터앉아 편안하게 진행합니다.':
    '무릎이 불편하면 멈춰요. 강사와 다리를 편하게 내려놓을 자리를 정해요.',
  '시트에 오르내릴 때 페달을 먼저 밟지 않고 시트 옆에서 안전하게 앉은 뒤 발을 페달에 올립니다.':
    '페달부터 밟지 말고 체어 옆에서 자리에 앉은 다음 발을 올려요.',
  '산후 초기에는 무거운 양다리 동시 들기를 피하고 한 다리씩 매트 지면을 스치는 낮은 부하부터 차근히 쌓습니다.':
    '출산 뒤 다시 운동할 시점과 가능한 범위는 담당 의료진과 먼저 상의해요. 불편하면 멈추세요.',
  '과도한 척추 굴곡(둥근 등 롤백)과 끝 범위 강한 비틀기를 피해야 하는 회원님께 최우선으로 적용합니다.':
    '등을 곧게 유지해요. 허리를 둥글게 말거나 끝까지 비틀지 않아요.',
  '갈비뼈 아래나 배 아래에 얇은 수건을 받치면 허리 전만이 큰 회원님도 훨씬 편안하게 등 상부에 집중할 수 있습니다.':
    '허리가 불편하면 멈추고 강사와 갈비뼈나 배 아래에 받칠 수건의 위치를 확인해요.',
  '균형이 불안정한 회원님은 반드시 벽이나 의자·캐딜락 폴 옆에서 손가락 끝을 살짝 댈 수 있게 배치합니다.':
    '균형이 흔들리면 벽이나 고정된 손잡이를 바로 짚을 수 있는 곳에서 강사와 연습해요.',
  '플랭크 지지가 힘들면 두 무릎을 플랫폼이나 바닥 쪽에 가볍게 댄 하프 포암 플랭크부터 안전하게 시작합니다.':
    '팔로 체중을 지지하기 어렵다면 멈추고 강사와 무릎을 받칠 자리를 확인해요.',
  '허리가 오목한 회원님은 배꼽과 치골 아래 얇게 접은 수건을 한 장 깔면 허리 편안함이 크게 좋아집니다.':
    '엎드렸을 때 허리가 불편하면 멈춰요. 강사와 배 아래에 받칠 수건의 위치를 정해요.',
  '반드시 헤드레스트를 평평하게 내리고 목이 불편한 회원님은 다리만 90도로 드는 준비 단계로 대체합니다.':
    '머리 받침을 평평하게 내려요. 목이 불편하면 골반을 들지 말고 멈추세요.',
  '손목에 부담이 크거나 미끄러질 위험이 있으면 반드시 강사가 옆에서 보조하고 논슬립 그립을 확인합니다.':
    '미끄러지거나 손목이 불편하면 시작하지 마세요. 강사와 지지면을 확인하고 옆에서 보조를 받아요.',
  '어깨와 손목 안정성이 충분히 확보된 심화 단계 회원님께만 적용하며 강사가 풋바 옆에서 밀착 지도합니다.':
    '손목과 어깨로 체중을 지지하는 준비 동작을 익힌 뒤 풋바 옆에서 강사의 보조를 받아요.',
  '목 뒤에 압박이 절대 실리지 않도록 반드시 헤드레스트를 내리고 시선은 천장 수직 위를 고정합니다.':
    '머리 받침을 평평하게 내리고 시선은 천장에 둬요. 목 뒤가 눌리면 멈춰요.',
  '균형이 익숙해지기 전까지는 양손을 풋바에서 떼지 않고 시선을 정면 한 점에 고정해 안전하게 진행합니다.':
    '고정된 풋바를 양손으로 계속 짚고 시선은 앞에 둬요. 균형이 흔들리면 멈춰요.',
  '무릎이 불편하면 뒤꿈치를 바닥에 붙인 얕은 데미 플리에 범위까지만 내려가 안전하게 반복합니다.':
    '무릎이 불편하면 멈추고 강사와 뒤꿈치가 바닥에 닿는 범위를 확인해요.',
  '체중으로 쿵 찍어 누르지 않도록 반대쪽 지지 다리에 체중 70%를 둔 채 정교한 족부 근육 힘으로 제어합니다.':
    '지지하는 다리로 체중을 받쳐요. 온몸의 무게로 발판을 내리누르지 않아요.',
  '엄지발가락 관절이 예민한 회원님은 아주 부드러운 탄력의 밴드를 사용해 기분 좋은 정렬 범위까지만 엽니다.':
    '엄지발가락이 불편하면 벌리기를 멈추고 강사와 밴드의 강도를 맞춰요.',
  '절대 무거운 저항을 쓰거나 목을 과하게 젖히지 않고 턱 끝을 살짝 당긴 중립 경추 범위 안에서만 수행합니다.':
    '강사 시범만 보세요. 목에 밴드나 줄을 임의로 걸지 마세요.',
  '어깨 충돌이나 삼각근 피로가 빨리 오면 팔 높이를 명치 아래 45도 낮은 각도로 내려 안전하게 진행합니다.':
    '어깨가 걸리거나 팔이 무거워지면 멈추고 강사와 팔 높이부터 확인해요.',
  '승모근이 쉽게 뭉치는 회원님은 짚업 손 높이를 명치 아래까지만 올리고 옆으로 넓게 여는 데 집중합니다.':
    '어깨가 귀 쪽으로 올라가기 전까지만 손을 들어요. 팔을 옆으로 벌릴 때도 어깨를 살펴요.',
  '허리 디스크 급성기나 과도한 굴곡을 피해야 하는 회원님께는 상체를 내린 기본 타워 레그 프레스로 대체합니다.':
    '강사 시범만 보세요. 등을 굽히는 데 제한이 있다면 이 동작은 건너뛰세요.',
  '어깨 관절에만 힘이 쏠리면 몸을 기둥 쪽으로 10cm 가까이 옮겨 부드러운 초기 장력에서 시작합니다.':
    '어깨만 당기면 멈춰요. 강사와 기둥에서 몸까지의 거리와 스프링 장력을 다시 맞춰요.',
  '손목이 약한 회원님은 손바닥 대신 전완을 시트에 대는 포암 파이크 변형으로 안전하게 단계를 낮춥니다.':
    '손목으로 체중을 받치기 어렵다면 멈추고 강사와 지지 방법을 정해요.',
  '기본 정면 풀업이 반동 없이 5회 이상 안정적으로 가능한 중상급 회원님께만 이어서 진행합니다.':
    '기본 정면 풀업을 반동 없이 익힌 뒤 강사의 도움을 받아요.',
  '손목이나 어깨 전면이 뻣뻣한 회원님은 엉덩이를 시트 끝에 걸터앉은 리버스 시티드 프레스로 안전하게 대체합니다.':
    '손목이나 어깨가 불편하면 멈추고 강사와 앉을 위치를 다시 정해요.',
  '입문·중급 단계에서는 무릎을 플랫폼 패드에 내려놓은 닐링 휠배로우에서 안전하게 가동 폭을 넓혀 갑니다.':
    '처음에는 무릎을 놓을 발판과 패드 위치부터 강사와 확인해요.',
  '손목이 예민한 날에는 프레임 대신 박스 위에 전완을 내려놓고 똑같은 4초 복부 당기기를 수행합니다.':
    '손목이 불편하면 멈추고 강사와 팔을 지지할 자리를 확인해요.',
  '어깨 앞쪽이 무거우면 엉덩이를 뒤꿈치에 내려놓은 로우 닐링 자세로 지렛대를 낮춰 안전하게 진행합니다.':
    '어깨 앞이 불편하면 멈추고 강사와 무릎을 대는 자세부터 확인해요.',
  '어깨가 불편한 구간에서는 팔 높이를 어깨선 아래 낮은 수평 원으로 낮춰 통증 없는 유려한 흐름을 지킵니다.':
    '어깨가 불편하면 멈춰요. 팔을 어디까지 올릴지 먼저 확인해요.',
  '허리가 민감한 회원님은 위쪽 무릎 아래 폼롤러를 높게 받쳐 골반 비틀림 각도를 절반으로 편안하게 줄여 줍니다.':
    '허리가 불편하면 멈추고 강사와 위쪽 무릎을 받칠 높이를 맞춰요.',
  '바닥에 앉기 불편한 회원님은 박스나 의자 위에 앉아 무릎 높이를 낮춘 상태에서 훨씬 편안하게 수행합니다.':
    '바닥에 앉기 어렵다면 고정된 의자나 박스에 앉을 수 있는지 강사와 확인해요.',
  '산전 중기 이후 회원님은 수파인 대신 옆으로 누운 사이드 스타피시 대각선 기지개로 편안하게 전환합니다.':
    '임신 중이라면 반듯이 누워도 되는지 담당 의료진과 먼저 상의하세요. 어지럽거나 불편하면 바로 멈추세요.',
  '무릎 접기가 불편한 회원님은 캐리지 위에 박스를 두고 다리를 아래로 편안히 내려 앉아 똑같이 수행합니다.':
    '무릎을 접기 불편하면 멈춰요. 강사와 판을 고정한 뒤 앉을 자리를 정해요.',
  '손아귀나 어깨가 약한 회원님은 상단 푸시스루 바(1B 스프링)를 잡고 앉아 좌우 골반 시계추 이완으로 대체합니다.':
    '직접 매달리지 마세요. 강사 시범에서 매트를 짚은 곳과 손이 닿는 곳을 구분해요.',
  '목 보호를 위해 헤드레스트는 반드시 평평하게(Flat) 두고 무릎이나 허리에 불편함이 있으면 일반 펠빅 리프트로 대체합니다.':
    '머리 받침을 평평하게 내려요. 무릎이나 허리가 불편하면 멈추세요.',
  '균형이 흔들리는 초기에는 하이 체어 핸들이나 벽면에 손끝을 가볍게 대고 골반 수평 감각부터 익힙니다.':
    '강사가 고정한 손잡이나 벽을 짚고 양쪽 골반이 수평인지 확인해요.',
  '고관절 앞쪽이 집히는 느낌이 들면 발 간격을 어깨너비 정도로 조금 좁히고 가동 범위를 80%로 조절합니다.':
    '고관절 앞이 걸리면 멈춰요. 발 간격과 무릎을 접는 범위를 강사와 확인해요.',
  '무릎 안쪽에 불편함이 있는 회원님은 내회전 각도를 절반으로 줄이거나 패러럴 정렬로 대체합니다.':
    '무릎 안쪽이 불편하면 다리를 안으로 돌리지 말고 멈춰요.',
  '손목이 예민한 경우 캐리지 위에 숏박스를 놓고 팔뚝 전체를 기대어 손목 부담 없이 진행합니다.':
    '손목이 불편하면 멈추고 강사와 박스 고정과 팔을 받칠 위치를 확인해요.',
  '균형이 불안한 초반에는 체어 핸들이나 앞쪽 벽에 손끝을 살짝 대고 천천히 가동 범위를 넓힙니다.':
    '균형이 흔들리면 고정된 손잡이나 벽을 짚어요. 강사의 도움을 받아 내려와요.',
  '상단 스프링으로 진행할 때는 바를 놓으면 위로 강하게 튕길 수 있으므로 끝까지 두 손으로 안전하게 감싸 쥡니다.':
    '상단 스프링이 바를 위로 당길 수 있어요. 강사가 직접 받칠 때까지 양손으로 바를 잡아요.',
  '손목에 체중을 다 싣지 말고 양쪽 무릎에 체중의 80%를 남겨 둔 채 가볍게 측면 곡선만 만듭니다.':
    '양쪽 무릎으로 몸을 받쳐요. 손목에 체중이 쏠리기 전까지만 옆으로 기울여요.',
  '다리 뒷면이 많이 당기는 회원님은 무릎을 살짝 부드럽게 굽혀 허리에 과한 장력이 실리지 않게 합니다.':
    '허벅지 뒤가 많이 당기면 무릎을 살짝 굽혀요. 등이 억지로 말리지 않는지 살펴요.',
  '입문·중급 단계에서는 무릎을 90도로 접은 테이블탑 티저 준비 자세로 안전하게 균형부터 익힙니다.':
    '무릎을 접은 티저 준비 자세로 균형을 먼저 익혀요. 흔들리면 강사의 도움을 받아요.',
  '손목이나 어깨 앞쪽이 뻣뻣한 회원님은 엉덩이 아래 요가 블록이나 도톰한 패드를 깔아 각도를 완만하게 만듭니다.':
    '손목이나 어깨가 불편하면 멈추고 강사와 앉은 높이와 손 위치를 맞춰요.',
  '처음에는 엉덩이를 시트에 완전히 내려놓은 상태에서 허벅지 조이기와 페달 프레스 감각부터 안전하게 연결합니다.':
    '엉덩이를 시트에 둔 채 허벅지로 지지하면서 페달을 누르는 연습부터 해요.',
  '허리가 예민한 회원님은 발 위치를 한 칸 낮추거나 가동 범위를 수평 높이까지만 제한해 둔근 수축에 집중합니다.':
    '허리가 불편하면 멈춰요. 강사와 발을 댈 가로대와 움직일 범위를 맞춰요.',
  '어깨가 솟아오르면 앉은 위치를 기둥에 조금 더 가깝게 옮겨 스프링 초기 장력을 부드럽게 낮춥니다.':
    '어깨가 귀에 가까워지면 멈추고 강사와 앉은 자리와 당김을 다시 확인해요.',
  '악력이 약하거나 어깨 불안정성이 있는 회원님은 발바닥을 매트에 완전히 디딘 반매달림(Supported Hang)으로만 진행합니다.':
    '강사 시범만 보세요. 직접 매달리거나 한 손을 떼지 마세요.',
  '상급 동작이므로 입문·중급 반에서는 두 발을 캐리지 바닥에 평평히 둔 엘리펀트(Elephant) 자세로 안전하게 대체합니다.':
    '처음에는 두 발을 판에 둔 엘리펀트부터 연습해요. 강사와 지지 자세를 확인한 뒤에만 다음 단계로 넘어가요.',
  '골다공증이나 디스크 급성기 회원님은 아래로 깊게 숙이지 않고 벽에 등을 붙인 채 골반 틸트와 가슴 펴기만 진행합니다.':
    '허리를 둥글게 굽히거나 뼈에 부담을 주는 동작에 제한이 있다면 롤다운은 건너뛰세요.',
  '어지럼증이 있거나 롤러 위 균형이 많이 불안한 초기에는 반원형 하프 롤러를 쓰거나 양팔 전체를 바닥에 넓게 지지합니다.':
    '어지럽거나 균형이 흔들리면 멈추고 강사의 도움을 받아 롤러에서 내려와요.',
  '아침 기상 직후에는 척추 수분이 많아 뻣뻣하므로 반동 없이 평소 가동 범위의 70%로 부드럽게 시작합니다.':
    '몸이 뻣뻣할 때는 반동 없이 작은 범위부터 시작해요.',
  '손목이 부담스러우면 캐리지 위에 롱박스를 놓고 팔뚝으로 지지하는 포암 플랭크 니 턱으로 안전하게 낮춥니다.':
    '손목에 부담이 가면 멈춰요. 강사와 팔을 지지할 자리를 확인하기 전에는 판을 움직이지 마세요.',
  '발목 부상 이력이 있는 회원님은 지지 발 뒤꿈치를 바닥에 평평히 내려놓은 기본 스쿠터로 안전하게 진행합니다.':
    '발목을 다친 적이 있다면 뒤꿈치를 들기 전에 가능한 범위를 먼저 상의하세요.',
  '점프 중 고개를 들지 않으며 무릎 회복기 회원님은 발을 보드에서 떼지 않는 빠른 플리에 리바운드로 대체합니다.':
    '점프할 때 머리를 들지 마세요. 무릎을 다쳤다면 점프를 쉬고 재개 시점을 담당 의료진과 상의하세요.',
  '플랭크가 아직 버거운 회원님은 두 무릎을 매트에 내려놓은 하프 플랭크 숄더 탭과 아기 자세 스트레치로 연결합니다.':
    '플랭크에서 몸이 처지면 멈추고 양쪽 무릎을 매트에 내려놓아요.',
  '캐리지 위 무릎 아래에는 반드시 도톰한 무릎 패드를 깔아 슬개골 압박을 예방합니다.':
    '무릎 아래에 도톰한 패드를 대요. 무릎이 눌리거나 아프면 멈추세요.',
  '어지럼증이나 낙상 우려가 있는 시니어 회원님은 앞에 하이 체어 핸들이나 캐딜락 기둥을 두어 언제든 잡을 수 있게 배치합니다.':
    '균형이 흔들리면 바로 짚을 수 있는 고정된 손잡이 옆에서 강사의 도움을 받아요. 어지러우면 멈추세요.',
  '골다공증이나 역류성 불편함이 있는 회원님은 상체가 머리보다 너무 낮아지지 않게 쿠션 높이를 한 단 더 높여 드립니다.':
    '등을 젖히거나 눕는 데 제한이 있다면 먼저 담당 의료진과 상의하세요. 불편하면 멈춰요.',
  '숨을 끝까지 쥐어짜거나 어지러울 만큼 과호흡하지 않고 평소보다 20%만 더 깊고 편안한 호흡 길이를 유지합니다.':
    '끝까지 숨을 짜내지 말고 편한 길이로 쉬어요. 어지러우면 멈추세요.',
  '바닥에 앉기 힘든 시니어 회원님은 캐딜락 매트 위나 앞에 안정적인 박스를 두고 의자처럼 편히 걸터앉아 진행합니다.':
    '바닥에 앉기 어렵다면 강사와 박스가 고정됐는지 확인하고 걸터앉아요.',
  '허리에 불편함이 있는 날에는 좌우 기울기를 15~20도 아주 작은 범위로 시작해 통증 없는 편안한 구간만 오갑니다.':
    '허리가 불편하면 멈추고 강사와 무릎을 기울일 범위를 확인해요.',
  '스트랩을 걸고 뺄 때는 반드시 강사가 한 발씩 보조하거나 풋바에 한 발을 꼭 둔 상태에서 안전하게 교대합니다.':
    '강사가 판과 발을 지지한 뒤 스트랩을 한 발씩 걸고 빼요.',
  '숨이 차거나 어지럽지 않도록 3초 들숨·5~6초 날숨의 자연스러운 리듬으로 세 번만 차분히 반복합니다.':
    '숨이 차거나 어지러우면 멈춰요. 시간을 맞추려고 억지로 숨을 길게 내쉬지 마세요.',

  // 수업 중 읽는 말
  '탑 포지션에서 써클링을 바깥으로 5회 짧게 벌려 중둔근 자극을 극대화합니다.':
    '중간에 멈춰 링이 닿는 양쪽에 고르게 힘이 실리는지 봐요.',
  '주의! 브릿지 전 반드시 헤드레스트를 완전히 평평하게(Flat) 내려 경추를 보호하세요.':
    '브리지를 시작하기 전에 머리 받침을 평평하게 내려요.',
  '트위스트 & 리치: 골반과 두 무릎 높이가 절대 밀리지 않게 고정하고 갈비뼈(흉곽)만 회전하세요.':
    '골반과 두 무릎을 나란히 두고 가슴을 돌려 팔을 뻗어요.',
  '바닥에 지지한 다리의 무릎을 30도 구부려 고정하고, 엉덩이 옆쪽(중둔근)에 체중의 80%를 실어주세요!':
    '바닥을 디딘 무릎을 살짝 굽혀요. 지지하는 쪽 엉덩이에 힘이 느껴지는지 봐요.',
  '좌측 3분 30초 진행 후 반대쪽(우측)으로 방향을 바꿔 동일하게 진행합니다.':
    '한쪽을 마친 뒤 기구가 멈추면 반대쪽으로 바꿔요.',
  '시트 위에 올린 앞발 뒤꿈치(Heel)에 체중을 90% 실어야 무릎이 아닌 엉덩이 아래쪽(Under-butt)이 쓰입니다.':
    '시트에 올린 발뒤꿈치가 뜨지 않게 발바닥으로 눌러요.',
  '헤드레스트를 바짝 세워(Up) 두 발뒤꿈치를 지지대처럼 걸고 완벽한 널빤지(Plank) 라인을 만듭니다.':
    '강사와 발을 지지할 자리를 먼저 확인하고 어깨부터 발뒤꿈치까지 길게 뻗어요.',
  '어깨 지지를 유지한 채 캐리지를 멈추고 안전하게 내려옵니다.':
    '어깨를 지지한 채 판이 멈춘 뒤 내려와요.',
  '초보자는 양손을 풋바에 얹고 시작해 안정된 후 핸즈프리 진행':
    '두 손으로 고정된 풋바를 짚은 채로 연습해요.',
  '척추 마디마디가 도장 찍히듯 내려오며 뒷다리 신장 극대화':
    '등을 위에서부터 차례로 내리고 다리 뒤가 당기는 정도를 살펴요.',
  '두 다리는 골반 너비 외회전 또는 평행으로 길게 뻗어 요추 보호':
    '다리를 골반 너비로 벌려 나란히 뻗거나 고관절에서 살짝 바깥으로 돌려요.',
  '시트 뒤쪽 가장자리에 안전하게 앉아 두 다리를 사선으로 고정':
    '시트 뒤쪽에 앉아 균형을 먼저 확인하고 두 다리를 사선으로 뻗어요.',
  '뒤로 구른 정점에서 복부 힘으로 1초 멈추며 발목 교차를 깔끔하게 전환해요.':
    '윗등으로 구르는 동안 목이 눌리지 않는지 살펴요. 발목을 바꿀 구간은 강사와 먼저 확인해요.',
  '치골을 매트에 가볍게 눌러 아랫배가 들리는 느낌으로 허리를 먼저 보호해요.':
    '골반 앞을 매트에 가볍게 대고 허리가 꺾이지 않게 해요.',
  '배꼽 아래 작은 얼음이 있다고 상상하며 복부를 가볍게 끌어올려 허리를 보호해요.':
    '아랫배를 가볍게 끌어올려 허리가 꺾이지 않게 해요.',
  '올린 발목은 가볍게 플렉스해 무릎 바깥쪽에 불필요한 비틀림이 없게 보호해요.':
    '들어 올린 발끝을 정강이 쪽으로 살짝 당겨요. 무릎이 비틀리지 않는지 살펴요.',
  '바람을 70% 채운 미니볼을 양쪽 날개뼈 하각 사이에 두어 안정적으로 받쳐주세요.':
    '양쪽 날개뼈 아래쪽 사이에 미니볼을 놓고 몸이 흔들리지 않는지 확인해요.',
  '무릎 사이 미니볼을 너무 세게 쥐어짜지 말고 30% 탄력으로 고르게 안아주세요.':
    '두 무릎 사이의 미니볼이 빠지지 않을 만큼만 가볍게 눌러요.',
  '속도를 늦출수록 심부 안정화근의 참여가 깊어지니 3초씩 천천히 뻗어내요.':
    '천천히 뻗으며 몸이 기우는지 살펴요.',
  '치골은 매트에 부드럽게 눌러 허리 아래쪽 압박 없이 흉추만 우아하게 펼쳐요.':
    '골반 앞을 매트에 가볍게 대고 윗등부터 펴요.',
  '두 다리는 뒤로 길게 뻗어 모으고 아랫배를 박스에서 살짝 띄워 허리를 보호해요.':
    '두 다리를 모아 뒤로 길게 뻗어요. 배에 가볍게 힘을 주고 허리가 꺾이지 않게 해요.',
  '내려가는 동안 체중의 80%를 앞발 플랫폼에 실어 뒷발로만 끌려가지 않게 제어해요.':
    '내려갈 때 앞발로 고정된 발판을 눌러요. 뒷발 쪽으로 몸이 쏠리지 않게 해요.',
  '1B 가벼운 장력에서 앞쪽 엉덩이와 허벅지 뒤쪽의 강력한 집중 자극을 느껴요.':
    '강사와 스프링을 맞춘 뒤 앞다리의 엉덩이와 허벅지 뒤가 어떻게 쓰이는지 살펴요.',
  '먼저 플랫폼에 발을 디딘 뒤 캐리지에 안전하게 올라서 골반 정면을 맞춰요.':
    '강사가 판을 잡은 뒤 고정된 발판부터 디뎌요. 두 발로 지지한 다음 골반을 앞으로 향해요.',
  '어깨와 팔로 테이블을 눌러 목이 아니라 견갑대에 체중을 안전하게 실어주세요.':
    '어깨와 팔로 테이블을 눌러요. 목 뒤가 눌리면 바로 멈춰요.',
  '프론 스완 정점에서 배꼽을 테이블에서 살짝 띄워 허리를 보호하며 가슴을 열어요.':
    '엎드려 스완을 할 때 아랫배에 가볍게 힘을 주고 가슴을 앞으로 열어요.',
  '좌우 독립 스프링이 엇갈리지 않게 두 발의 원 크기와 속도를 완벽히 맞춰요.':
    '두 스프링이 엇갈리지 않게 두 발로 그리는 원의 크기와 속도를 살펴요.',
  '테이블에 엎드려 양손에 암 스프링을 쥐고 치골을 바닥에 부드럽게 눌러 허리를 보호해요.':
    '테이블에 엎드려 양손으로 팔 스프링 손잡이를 잡아요. 골반 앞을 가볍게 눌러요.',
  '시트 위 발에 체중의 85%를 실어 뒷발로 페달을 세게 차지 않게 제어해요.':
    '시트 위의 발로 체중을 받쳐요. 뒷발로 페달을 세게 차지 않아요.',
  '정점에서 흉골을 길게 열고 3초 균형을 유지한 뒤 천천히 분절해 내려가요.':
    '가슴을 열고 균형을 확인한 뒤 등부터 차례로 내려와요.',
  '배꼽을 아크에서 살짝 띄우는 느낌을 유지해 허리 부담 없이 등 상부에 집중해요.':
    '아랫배를 아크에서 살짝 떼는 느낌으로 윗등부터 펴요.',
  '등 상부와 날개뼈가 아크 바렐 곡면에 지지되어 목 부담 없이 컬업 높이를 유지해요.':
    '바렐 곡면에 윗등과 날개뼈를 기대요. 목을 앞으로 빼지 않고 가슴을 조금 들어요.',
  '헤드레스트 Flat 상태에서 숄더레스트를 잡아 견갑대에 체중을 안전하게 실어요.':
    '머리 받침을 평평하게 내린 뒤 어깨 받침을 잡아요. 목 뒤가 눌리는지 살펴요.',
  '팔 뒤쪽 삼두근이 선명하게 켜지는 정점에서 1초 멈춘 뒤 부드럽게 복귀해요.':
    '팔을 펴고 위팔 뒤의 힘이 느껴지는지 살핀 뒤 천천히 돌아와요.',
  '팔만 돌리지 말고 가슴뼈와 갈비뼈 전체가 스트랩과 함께 일체형으로 회전해요.':
    '스트랩을 움직이는 팔과 함께 가슴과 갈비뼈를 돌려요.',
  '치골을 박스에 눌러 허리가 꺾이지 않게 보호한 채 두 허벅지를 공중으로 길게 띄워요.':
    '골반 앞을 박스에 대고 허리가 꺾이지 않는 만큼만 허벅지를 뒤로 뻗어요.',
  '내려올 때 등뼈를 한 마디씩 길게 펼쳐 척추 감압과 햄스트링 신장을 함께 느껴요.':
    '내려올 때 윗등부터 차례로 펴요. 다리 뒤가 당기는 정도도 살펴요.',
  '아래쪽 손바닥으로 시트를 단단히 밀어 어깨와 전거근 축을 먼저 완벽히 세워요.':
    '아래쪽 손바닥으로 시트를 밀고 어깨가 귀 쪽으로 밀리지 않는지 봐요.',
  '양발목을 상단 퍼지 루프에 안전하게 체결하고 손은 테이블을 짚어 천천히 자세를 잡아요.':
    '강사 시범에서 두 발목을 받치는 고리와 테이블에 닿는 손을 먼저 살펴요.',
  '복부 탄력을 유지한 채 호흡 3회 머문 뒤 턱을 당기며 테이블로 안전하게 착지해요.':
    '강사가 다시 테이블에 몸을 지지하는 구간만 봐요. 직접 따라 하지 마세요.',
  '릴레베 정점에서 한 손씩 떼어 3초 균형을 유지하며 발목 안정화까지 마무리해요.':
    '두 손으로 지지한 채 뒤꿈치를 들어요. 발목이 좌우로 꺾이지 않는지 살펴요.',
  '지지하는 쪽 엉덩이 바깥(중둔근)도 함께 단단히 고정해 양측 힙 자극을 극대화해요.':
    '지지하는 쪽 엉덩이 옆에 힘을 주고 골반이 기울지 않는지 봐요.',
  '시선을 정면 한 점에 고정하고 복횡근을 끌어올려 흔들림 없이 3초 버텨내요.':
    '시선은 앞에 두고 배에 가볍게 힘을 줘요. 중심이 흔들리면 멈춰요.',
  '어깨와 골반이 완벽히 정면을 향한 채 2초 멈추면 심부 항회전 코어가 강렬하게 켜져요.':
    '잠깐 멈춰 어깨와 골반이 모두 앞을 보는지 살펴요.',
  '어깨를 낮춘 채 3초씩 멈추며 호흡을 유지해 심부 코어 지구력을 끌어올려요.':
    '어깨가 올라가지 않게 하고 잠시 멈춰도 숨은 이어 가요.',
  '올라설 때 앞무릎을 끝까지 튕겨 펴지 말고 둔근 긴장을 1% 남긴 채 연속 반복해요.':
    '올라설 때 앞무릎을 튕기지 말고 천천히 펴요.',
  '정점에서 1초 멈춘 뒤 밴드 탄성에 끌려 닫히지 않게 천천히 제어하며 내려와요.':
    '잠깐 멈춘 뒤 밴드가 당기는 힘에 다리가 갑자기 닫히지 않게 돌아와요.',
  '골반이 앞뒤로 틀어지지 않게 복부를 당기고 10~15초씩 좌우 균형 있게 유지해요.':
    '배에 가볍게 힘을 주고 양쪽에서 각각 골반이 앞뒤로 돌아가는지 살펴요.',
  '정점에서 고관절 앞면이 시원하게 펴지도록 엉덩이를 가볍게 조여 1초 멈춰요.':
    '고관절 앞이 펴질 때 엉덩이에 가볍게 힘을 줘요. 허리가 꺾이기 전에 멈춰요.',
  '어깨가 손목 위로 도착하면 가슴을 길게 열어 플랭크 정렬을 완성하고 1초 멈춰요.':
    '어깨가 손목 위에 오면 가슴을 넓게 펴고 몸을 길게 유지해요.',
  '구르고 올라온 정점에서 흔들림 없이 2초 멈춘 뒤 마지막 동작으로 상쾌하게 마무리합니다.':
    '굴러 올라오면 잠깐 멈춰 균형을 확인한 뒤 마무리해요.',
  '스텝에 좌골을 두고 아크가 허리 뒤를 감싸 주도록 앉아 초중급자도 티저의 중심점을 선명히 찾습니다.':
    '스파인 코렉터 단에 앉아 허리 뒤를 곡면에 기대요. 티저에서 중심이 어디에 있는지 느껴 봐요.',
  '상체를 아크 넘어로 편안히 감싸 엎드리고 골반을 정점에 두어 허리 부담 없이 다리를 띄울 준비를 합니다.':
    '골반이 아크의 가장 높은 곳에 닿도록 엎드려요. 상체를 곡면에 기대고 다리를 뻗어요.',
  '단일 페달은 통합 페달보다 좁아 균형 요구량이 높으므로 앞발 뒤꿈치와 중둔근에 체중 85%를 실어 올립니다.':
    '분리한 페달은 발을 디딜 곳이 좁아요. 앞발 뒤꿈치가 뜨지 않게 하며 올라와요.',
  '둥근 풋바보다 발바닥 접지면이 넓어 발아치 쥐가 잘 나는 회원님도 훨씬 편안하게 둔근을 깨울 수 있습니다.':
    '풋바보다 발이 닿는 면이 넓어요. 발바닥 전체로 보드를 누르며 골반을 들어요.',
  '캐딜락 기둥을 등지고 한 발을 반 걸음 앞에 둔 안정적인 스플릿 스탠스로 서서 허리 꺾임을 예방합니다.':
    '캐딜락 기둥에 등을 보이고 한 발을 반걸음 앞에 둬요. 허리가 꺾이지 않는지 확인해요.',
  '정점에서 엉덩이 뒤쪽 수축을 2초 확인한 뒤 고관절을 접어 천천히 매트로 내려놓습니다.':
    '골반을 들었을 때 엉덩이에 힘이 들어오는지 확인한 뒤 고관절을 접어 천천히 내려와요.',
  '엎드려 양팔을 골반 옆에 두고 배꼽 아래 작은 공기 방울을 품듯 복부를 가볍게 당겨 허리를 보호합니다.':
    '엎드려 양팔을 몸 옆에 둬요. 아랫배에 살짝 힘을 주고 허리가 꺾이지 않는지 살펴요.',
  '양손에 가벼운 토닝볼을 쥐고 한 다리를 살짝 들어 올려 지지측 고관절과 발목의 균형 반사를 15초간 깨웁니다.':
    '토닝볼을 양손에 들고 강사의 도움을 받아 한 발을 조금 들어요. 지지하는 발과 골반이 기울지 않는지 봐요.',
  '등 상부와 팔 뒤쪽이 탄탄히 연결되는 정점에서 1초 머문 뒤 스프링을 끝까지 제어하며 돌아옵니다.':
    '윗등과 팔 뒤가 어떻게 쓰이는지 느낀 뒤 스프링에 끌리지 않게 돌아와요.',
  '발목과 코어 힘으로 페달을 작게 밀고 버티며 손목 부담 없이 체어 플랭크의 깊은 코어 자극을 경험합니다.':
    '발로 페달을 조금 밀어요. 팔뚝으로 지지하면서 몸이 처지지 않는지 확인해요.',
  '스트랩이 다리 무게를 부드럽게 받아 주는 감압감을 느끼며 허벅지 안쪽만 매끄럽게 모아 줍니다.':
    '두 발에 걸린 스트랩이 같은 방향으로 당기는지 느끼며 다리를 천천히 모아요.',
  '스프링이 팔 무게를 가볍게 받쳐 주어 어깨가 뻣뻣한 회원님도 통증 없이 부드러운 견갑골 미끄러짐을 익힙니다.':
    '바를 잡은 채 팔을 움직여요. 어깨가 불편하지 않은 범위에서 날개뼈가 움직이는지 살펴요.',
  '바닥에 양반다리로 앉기 힘든 무릎·고관절 예민 회원님이 체어 시트에 의자처럼 편안히 걸터앉아 시작합니다.':
    '다리를 꼬지 않고 체어 시트에 걸터앉아요. 양쪽 엉덩이가 고르게 닿는지 봐요.',
  '옆으로 누워 위쪽 무릎 아래에 폼롤러나 볼을 받쳐 골반과 허리가 절대 따라 돌지 않게 편안히 잠가 둡니다.':
    '옆으로 누워 위쪽 무릎을 폼롤러나 공으로 받쳐요. 골반은 두고 가슴을 천천히 열어요.',
  '앞무릎이 발끝 앞으로 밀리지 않고 엉덩이가 뒤로 앉아 내려가므로 무릎 앞쪽 부담 없이 둔근만 깊게 쓰입니다.':
    '엉덩이를 뒤로 보내며 앉아요. 앞무릎이 발과 같은 방향을 향하는지 봐요.',
  '돌아갈 때도 스프링에 휘둘리지 않고 피니시에서 백스윙으로 되감듯 3초에 걸쳐 브레이크를 겁니다.':
    '돌아올 때도 스프링에 끌리지 않게 몸을 천천히 돌려요.',
  '양발볼로 풋바를 밀어 뒤꿈치를 높게 세운 뒤 한 발을 살짝 떼고 지지 발 하나로만 4초에 걸쳐 천천히 뒤꿈치를 낮춥니다.':
    '두 발볼로 풋바를 밀며 뒤꿈치를 들어요. 한 발로 균형이 잡히면 그 발의 뒤꿈치를 천천히 낮춰요.',
  '앞무릎과 뒷무릎을 모두 90도로 접어 앉은 뒤 손으로 바닥을 짚지 않고(초급은 등 뒤 손 지지) 척추를 곧게 세웁니다.':
    '두 무릎을 직각에 가깝게 접어 앉아요. 필요하면 손을 등 뒤에 짚고 상체를 세워요.',
  '래더에 두 발을 앞뒤로 단단히 걸고 옆으로 기대어 시작해 강력한 하체 닻을 먼저 완성합니다.':
    '강사와 발을 디딜 가로대를 먼저 확인해요. 두 발을 앞뒤로 지지한 다음 옆으로 기대요.',
  '손목 대신 팔꿈치와 아래쪽 정강이를 매트에 대고 무릎 위에 루프밴드를 걸어 손목 부담 없는 측면 브릿지를 세웁니다.':
    '무릎 위에 고리 밴드를 걸고 팔꿈치와 아래쪽 정강이를 매트에 대요. 옆으로 몸을 지지하며 골반을 들어요.',
  '배영을 하듯 팔과 다리로 바깥 반원을 그려 골반 옆과 45도 다리 높이에서 단단히 모아 2초 버팁니다.':
    '팔다리로 바깥쪽에 반원을 그려요. 팔은 골반 옆으로, 다리는 사선으로 모아요.',
  '발목만 비틀지 말고 엉덩이 깊은 외회전근과 발바닥 안쪽 아치가 동시에 연결되는 감각을 3초 유지하세요.':
    '발목만 비틀리지 않게 고관절에서 다리를 바깥쪽으로 돌려요. 발바닥 안쪽도 가볍게 눌러요.',
  '서 있기 힘든 컨디션이나 산전·어르신 회원님도 흔들림 없이 바른 상체 정렬을 익힐 수 있습니다.':
    '앉은 자세에서 두 발과 양쪽 엉덩이가 고르게 닿는지 확인하고 상체를 편안히 세워요.',
  '허리가 1mm라도 처지려 하면 밀어내는 거리를 절반으로 줄이고 꼬리뼈를 뒤꿈치 쪽으로 살짝 말아 허리를 보호하세요.':
    '허리가 처지기 전까지만 판을 밀어요. 배에 가볍게 힘을 주고 범위를 줄여요.',
  '4초에 걸쳐 천천히 앉고 4초에 걸쳐 올라오되, 위에서 무릎을 다 펴서 쉬지 않고 90% 지점에서 바로 다음 반복으로 이어 갑니다.':
    '네 박자에 걸쳐 천천히 앉고 같은 속도로 일어나요. 무릎을 뒤로 꺾지 않아요.',
  '마지막 15초는 가장 낮은 90도 구간에서 3cm 위아래 마이크로 펄스를 더해 지지측 둔근을 빈틈없이 깨워 줍니다.':
    '앉은 자세에서 균형을 먼저 확인해요. 흔들리면 더 깊이 내려가지 마세요.',
  '스프링이 몸을 앞으로 당기려 할 때 앞발 뒤꿈치와 엉덩이 뒤쪽으로 버티며 4초 동안 정강이 수직을 끝까지 지켜 내세요.':
    '스프링이 몸을 앞으로 당기면 앞발 뒤꿈치로 지지해요. 아래로 움직이는 동안 정강이 방향을 살펴요.',
  '무릎을 접지 않은 긴 다리로 바닥과 평행하게 4초 동안 옆구리 쪽 반원을 그렸다가 4초 동안 뒤로 밀어냅니다.':
    '다리를 길게 뻗어 네 박자 동안 옆으로 반원을 그려요. 같은 속도로 뒤로 밀어요.',
  '머리 높이는 천장 한 줄에 그대로 묶어 둔 채 캐리지 쪽 다리만 4초 동안 옆으로 밀었다가 허벅지 안쪽 힘으로 4초 당겨 옵니다.':
    '머리 높이를 유지하며 판에 올린 발을 네 박자에 걸쳐 옆으로 밀어요. 천천히 다시 모아요.',
  '서서 하는 사이드 스플릿이 무서운 회원님도 플랫폼과 캐리지에 각각 무릎 패드를 대고 무릎으로 서면 중심이 낮아 훨씬 안정적입니다.':
    '두 무릎 아래에 패드를 대요. 한쪽은 고정된 발판에, 다른 쪽은 움직이는 판에 둬요.',
  '가장 가벼운 스프링에서 4초 동안 무릎 간격을 어깨보다 조금 넓게 열었다가, 아랫배와 안쪽 허벅지 힘만으로 4초 동안 당겨 닫습니다.':
    '강사와 스프링을 맞춰요. 네 박자에 걸쳐 무릎을 벌린 뒤 같은 속도로 천천히 모아요.',
  '팔과 어깨는 손목 위에 박아 둔 채 오직 아랫배를 둥글게 접는 힘으로 스프링을 이기며 4초 동안 무릎을 당겨 옵니다.':
    '어깨를 손목 위에 두고 배를 말아 넣듯 네 박자에 걸쳐 무릎을 당겨요.',
  '플랫폼 위 지지 다리는 바위처럼 움직이지 않게 고정한 채 캐리지 발만 옆으로 4초 밀어 양쪽 엉덩이 바깥을 동시에 불태웁니다.':
    '고정된 발판을 한 발로 눌러요. 움직이는 판에 놓인 발만 네 박자에 걸쳐 옆으로 밀어요.',
  '롱박스 위에 엎드려 빠르게 당기지 않고 4초 동안 로프를 골반 옆으로 미끄러지듯 당기며 정수리를 앞쪽 벽으로 뽑아냅니다.':
    '롱박스에 엎드려 정수리를 앞으로 길게 뻗어요. 네 박자에 걸쳐 줄을 골반 옆으로 당겨요.',
  '정점에서 2초 머물며 팔뒤쪽 삼두근과 등 양옆 광배근이 코르셋처럼 조여지는 힘을 또렷하게 확인합니다.':
    '잠시 멈춰 팔 뒤와 등 양옆에 힘이 느껴지는지 살펴요.',
  '돌아가는 4초 동안에도 어깨가 귀로 딸려 가지 않게 끝까지 날개뼈 아랫단을 골반 쪽으로 붙잡아 두세요.':
    '천천히 돌아오는 동안에도 어깨가 귀에 가까워지지 않는지 봐요.',
  '다리를 높이 차올려 허리를 꺾지 말고 발뒤꿈치로 뒤쪽 사선 벽을 4초 동안 묵직하게 밀어내어 엉덩이 아랫선만 수축합니다.':
    '허리가 꺾이지 않는 높이에서 네 박자에 걸쳐 뒤꿈치를 뒤쪽 사선으로 밀어요.',
  '돌아올 때도 무릎을 바닥까지 내리지 않고 긴장이 풀리기 직전 지점에서 바로 다음 4초 프레스로 연결하세요.':
    '무릎을 천천히 되돌려요. 중심이 잡히면 다음 동작으로 이어 가요.',
  '헌드레드처럼 빠르게 팔을 흔드는 대신 4초 동안 스트랩을 천천히 눌러 날개뼈를 띄우고 정점에서 4초간 고요히 버팁니다.':
    '네 박자에 걸쳐 스트랩을 누르며 날개뼈를 조금 들어요. 목에 힘이 몰리면 멈춰요.',
  '버티는 4초 동안 숨을 참지 않고 입으로 가늘게 내쉬며 명치부터 치골까지 앞복벽을 더 납작하게 닫아 줍니다.':
    '잠시 머무는 동안 숨을 참지 말고 천천히 내쉬어요.',
  '목이 피로하면 머리는 헤드레스트에 내려놓고 천골 중립을 지킨 채 팔 프레스와 다리 4초 뻗기만으로도 깊은 자극이 옵니다.':
    '목이 피로하면 머리를 받침에 내려놓고 쉬어요.',
  '체어 시트에 곧게 앉아 한 다리는 공중 테이블탑으로 띄우고 지지 발 뒤꿈치 하나로만 페달을 4초 동안 천천히 누릅니다.':
    '체어에 곧게 앉아 한쪽 무릎을 접어 올려요. 반대쪽 뒤꿈치로 페달을 천천히 눌러요.',
  '페달이 가장 무거운 중간 지점에서 2초 멈춰 무릎과 두 번째 발가락 정렬이 흔들리지 않는지 눈으로 확인합니다.':
    '페달을 누르는 중간에 잠시 멈춰 무릎이 두 번째 발가락과 같은 방향인지 봐요.',
  '다리를 다 펴지 말고 딱 12~15cm 짧은 구간만 4초 동안 밀고 4초 동안 당겨 뒷허벅지 쥐가 나지 않으면서도 둔근을 깊게 깨웁니다.':
    '다리가 다 펴지기 전에 멈춰요. 짧은 거리만 네 박자에 밀고 네 박자에 당겨요.',
  '어깨는 아래로 낮춘 채 4초 동안 손바닥 위 찻잔을 건네듯 앞으로 뻗으면 팔과 함께 앞복부와 엉덩이가 강하게 버텨 줍니다.':
    '어깨를 편안히 내리고 손바닥을 위로 향한 채 네 박자에 걸쳐 앞으로 뻗어요.',
  '돌아오는 4초 동안에도 몸통이 뒤로 흔들리지 않게 정수리부터 무릎까지 고요한 수직선을 유지하세요.':
    '돌아올 때 몸통이 뒤로 기울지 않게 정수리부터 무릎까지 길게 세워요.',
  '편안히 앉아 양쪽 엉덩이 좌골은 바닥에 닻처럼 내려놓고 갈비뼈와 팔이 물속 해초처럼 수평 8자 곡선을 그리며 회전합니다.':
    '두 엉덩이를 바닥에 두고 앉아요. 갈비뼈와 팔로 가로로 누운 8자를 그려요.',
  '반대 방향 원까지 각 5회씩 이어 가면 리포머 도르래가 어깨 관절을 부드럽게 견인하며 360도 막힘없는 궤적을 만들어 줍니다.':
    '반대 방향으로도 원을 그려요. 어깨가 걸리기 전까지만 팔을 움직여요.',
  '숏스파인처럼 높게 들지 않고 천골과 아래 허리만 5cm 부드럽게 물결치듯 굴려 허리 부담 없이 후면 근막을 녹여 줍니다.':
    '골반과 허리 아래쪽만 매트에서 조금씩 떼었다가 천천히 내려요.',
  '어느 구간이 통째로 같이 움직이는지 천천히 관찰하며 그 구간에서만 2초 더 깊게 숨을 불어넣어 마디를 깨워 주세요.':
    '등에서 어느 부분이 한꺼번에 움직이는지 살피며 숨을 편하게 이어 가요.',
  '내쉬는 숨에 팔로 앞쪽 큰 반원을 쓸어 내리며 중심을 세워 허리 부담 없이 고관절과 흉추를 동시에 깨웁니다.':
    '내쉬며 팔로 앞에 큰 반원을 그려요. 고관절과 가슴이 함께 움직이는지 느껴 봐요.',
  '아기 발달 움직임의 기초인 중심 응집-사선 확장 리듬이 깨어나 본 운동에서 팔다리 힘 전달이 훨씬 가벼워집니다.':
    '팔다리를 몸 쪽으로 모았다가 대각선으로 뻗는 움직임을 천천히 이어요.',
  '50분 수업 동안 열일한 척추 기립근과 허리 주변이 중력 견인으로 시원하게 숨을 쉬며 개운하게 정돈됩니다.':
    '골반이 움직여도 발이나 무릎으로 매트를 계속 지지하는지 살펴요.',
  '내쉬는 숨에 서클을 갑자기 꽉 누르지 말고 3초 동안 일정한 속도로 지그시 조였다가 3초 동안 탄성을 느끼며 돌아옵니다.':
    '내쉬며 서클을 천천히 눌러요. 되돌아오는 힘을 느끼며 같은 속도로 풀어요.',
  '돌아올 때는 무릎이 안쪽으로 모이지 않도록 허벅지 바깥쪽 지지력을 유지하며 3초 동안 부드럽게 접습니다.':
    '돌아올 때 무릎이 안으로 쏠리지 않게 천천히 접어요.',
  '무릎을 다 잠그지 않고 허벅지 근육의 긴장을 남긴 상태에서 다시 3초 동안 저항을 느끼며 돌아옵니다.':
    '무릎을 뒤로 꺾지 말고 허벅지로 받치며 천천히 돌아와요.',
  '손을 어깨 옆이나 골반 옆에 두어 손목 압박 없이 등 중앙 근육의 순수한 힘으로 상체를 지탱합니다.':
    '손은 어깨 옆이나 골반 옆에서 가볍게 지지해요. 손목이 불편하지 않은지 봐요.',
  '리포머 풋바를 밀듯 발뒤꿈치로 벽을 지그시 누르는 힘을 쓰면 무릎 부담 없이 엉덩이와 허벅지 뒷면이 즉시 켜집니다.':
    '뒤꿈치로 벽을 가볍게 누르며 엉덩이와 허벅지 뒤쪽에 힘이 실리는지 느껴 봐요.',
  '일반 매트 사이드 레그 리프트에서 가장 흔한 실수인 다리가 앞쪽으로 빠지는 보상을 벽면이 완벽하게 막아 줍니다.':
    '벽에 닿은 뒤꿈치를 따라 다리를 움직여요. 다리가 앞으로 빠지는지 살펴요.',
  '리포머 스탠딩 런지(Scooter & Eve’s Lunge)와 똑같은 역학으로 체중의 85%를 바닥에 고정된 앞다리에 실어 둡니다.':
    '바닥을 디딘 앞발로 체중을 받쳐요. 뒷발 쪽으로 몸이 쏠리지 않게 해요.',
  '공기를 70% 정도 부드럽게 채운 미니볼을 허리 오목한 곳이 아니라 단단한 엉치뼈(천골) 바로 아래에 받쳐 눕습니다.':
    '부드러운 미니볼을 골반 뒤쪽 넓적한 뼈 아래에 받치고 누워요. 공이 허리까지 올라오지 않게 해요.',
  '그 압력을 1%도 놓치지 않은 채 왼쪽 다리만 천천히 사선 앞으로 뻗었다가 데려오며 깊은 코어 밀도를 채웁니다.':
    '링이 흔들리지 않는 범위에서 왼쪽 다리를 앞쪽 사선으로 천천히 뻗었다가 다시 접어요.',
  '누워서 목을 드는 헌드레드가 부담스러운 회원님이나 좁은 공간에서 전신 열을 단숨에 올리고 싶을 때 최고의 대안입니다.':
    '서서 팔을 위아래로 작게 움직여요. 목과 어깨는 편하게 둬요.',
  '다리는 대각선으로 교차하더라도 양쪽 골반과 어깨 네모 상자는 정면을 똑바로 향하게 지켜 중둔근 자극을 극대화합니다.':
    '다리를 대각선으로 교차할 때 어깨와 골반은 계속 앞을 향해요.',
  '마무리 15초는 다리를 골반 높이 수평에 멈추고 무릎을 살짝 접은 애티튜드 각도로 뒤쪽 작은 원을 그려 힙 측면을 불태웁니다.':
    '허리가 꺾이지 않는 높이에서 무릎을 살짝 접고 다리로 뒤쪽에 작은 원을 그려요.',
  '서클이 튕겨 나가지 않도록 조일 때도 2초, 풀어 줄 때도 2초 동안 허벅지 안쪽 텐션을 끝까지 놓지 않습니다.':
    '서클이 튕겨 나가지 않게 누를 때와 풀 때 모두 천천히 움직여요.',
  '배꼽을 박스 위로 살짝 띄운다는 느낌으로 허리를 보호한 뒤 오른팔-왼다리, 왼팔-오른다리를 물장구치듯 길게 교차합니다.':
    '아랫배에 가볍게 힘을 주고 오른팔과 왼다리를 길게 뻗어요. 반대쪽도 번갈아 뻗어요.',
  '정점에서 정수리가 천장에 닿을 듯 서는 1초 정지 구간이 둔근 수축과 코어 균형을 완성해 줍니다.':
    '몸을 길게 세운 뒤 잠깐 멈춰 균형이 잡혔는지 봐요.',
  '사무실 의자에서도 하루 세 번 30초씩 반복할 수 있는 최고의 거북목 예방 습관으로 안내해 드립니다.':
    '의자에 앉아 할 때도 목 뒤를 길게 두고 작게 끄덕여요.',
  '종일 의자에 접혀 있던 직장인의 고관절 앞면을 가장 시원하고 안전하게 펴 주는 리포머 시그니처 스트레칭입니다.':
    '뒤쪽 다리의 고관절 앞이 편안하게 늘어나는 지점에서 멈춰요.',
  '일상생활에서 가장 중요한 동작인 의자에서 일어나고 앉는 패턴을 무릎 부담 없는 정확한 고관절 접기(Hip Hinge)로 훈련합니다.':
    '엉덩이를 뒤로 보내며 고관절을 접어요. 의자에서 일어날 때 발바닥으로 바닥을 눌러요.',
  '다시 앉을 때는 쿵 떨어지지 않고 엉덩이를 뒤로 멀리 보내며 4초 동안 천천히 의자 시트를 찾아 내려갑니다.':
    '다시 앉을 때도 엉덩이를 뒤로 보내며 천천히 시트에 닿아요.',
  '발바닥 잔근육들이 바닥 위에서 부지런히 중심을 잡도록 두고 정수리는 천장으로 길게 세워 15초 동안 머뭅니다.':
    '두 발바닥으로 바닥을 느끼며 정수리를 위로 길게 세워요.',
  '임산부 회원님도 배 압박 없이 등과 옆구리를 가장 개운하게 풀 수 있는 대표적인 흉추 가동성 동작입니다.':
    '윗등을 움직이며 옆구리가 얼마나 늘어나는지 느껴 봐요. 배가 눌리면 멈춰요.',
  '눕거나 일어서는 자세 전환이 번거로운 시니어·임신 후기 회원님이 앉은 채로 가장 안전하게 하체 근력과 순환을 챙기는 구성입니다.':
    '시트에 앉아 발바닥으로 페달을 누르고 돌아오는 속도를 살펴요.',
  '스프링이 다리 무게를 포근하게 받쳐 주어 무릎이나 허리가 약한 시니어 회원님도 무중력처럼 편안하게 고관절을 움직일 수 있습니다.':
    '스트랩이 발을 당기는 방향을 느껴요. 허리와 무릎이 편한 범위에서 작은 원을 그려요.',
  '양반다리나 Z-싯이 무릎·고관절에 부담스러운 회원님을 위해 롱박스 위에 의자처럼 편안히 걸터앉아 머메이드를 진행합니다.':
    '고정한 롱박스에 걸터앉아 머메이드를 해요. 양쪽 엉덩이가 고르게 닿는지 살펴요.',
  '걸을 때마다 골반이 좌우로 툭 빠지는 트렌델렌버그 보행을 예방하는 가장 직접적인 서서 하는 중둔근 스위치 동작입니다.':
    '한 발로 섰을 때 반대쪽 골반이 아래로 떨어지는지 살펴요.',

  // 동작에 맞춘 호흡
  '내쉬며 양무릎을 바닥에서 3cm 띄워 3초 유지하고, 들이마시며 부드럽게 내려놓기':
    '내쉬며 두 무릎을 살짝 띄우고 들이쉬며 내려놓아요.',
  '내쉬며 미니볼을 30% 조인 채 꼬리뼈부터 척추를 분절해 들어 올리기':
    '내쉬며 미니볼을 가볍게 잡고 꼬리뼈부터 등을 차례로 들어요.',
  '내쉬며 골반을 들어 일직선 측면 축을 세우고, 고른 호흡으로 20초 유지':
    '내쉬며 골반을 들어요. 옆으로 몸을 지지할 때도 숨은 이어 가요.',
  '내쉬며 페달을 눌러 고정한 채 양무릎을 바닥에서 3cm 띄워 3초 유지 후 복귀':
    '내쉬며 페달을 누르고 두 무릎을 조금 들어요. 내려올 때까지 숨을 이어 가요.',
  '내쉬며 한 발을 무릎 옆 파세로 올리고 지지 발뒤꿈치를 높게 들어 3초 균형 유지':
    '내쉬며 한 발을 무릎 옆에 올려요. 균형을 잡는 동안에도 숨을 쉬어요.',
  '내쉬며 가슴 앞 스트랩을 정면으로 길게 밀어 2초 항회전 홀드, 들이마시며 복귀':
    '내쉬며 스트랩을 앞으로 밀고 들이쉬며 돌아와요. 멈춰 있을 때도 숨을 쉬어요.',
  '내쉬며 가슴 중앙에서 앞으로 길게 밀어 3초 항회전 정지, 들이마시며 복귀':
    '내쉬며 두 손을 가슴 앞에서 앞으로 밀고 들이쉬며 돌아와요.',
  '내쉬며 위쪽 다리로 캐리지 가장자리를 눌러 골반을 들어 올리고 15초 유지':
    '내쉬며 위쪽 다리로 판을 눌러 골반을 들어요. 머무는 동안에도 숨을 쉬어요.',
  '내쉬며 미니볼을 30% 감싸 안고 도약 → 들쉬며 볼을 놓치지 않고 무음 착지':
    '내쉬며 미니볼을 가볍게 잡고 뛰어요. 들이쉬며 부드럽게 착지해요.',
  '내쉬며 팔꿈치를 옆구리에 고정한 채 전완을 천장으로 외회전 → 들쉬며 3초 제어 복귀':
    '내쉬며 팔꿈치를 몸에 붙여 팔을 바깥으로 돌려요. 들이쉬며 천천히 돌아와요.',
  '들쉬며 좌골 수직 정렬 → 내쉬며 복부 압박 없이 페달을 바닥으로 부드럽게 프레스':
    '들이쉬며 양쪽 엉덩이로 앉아 중심을 잡아요. 내쉬며 페달을 천천히 눌러요.',
  '내쉬며 미니볼을 20% 감싸고 뒤꿈치를 눌러 골반 리프트 → 들쉬며 중립 그대로 하강':
    '내쉬며 미니볼을 가볍게 잡고 뒤꿈치로 눌러 골반을 들어요. 들이쉬며 내려와요.',
  '들쉬며 쇄골을 옆으로 넓혀 가슴을 5cm 띄우기 → 내쉬며 정수리 길게 3초 유지 후 하강':
    '들이쉬며 가슴을 조금 들어요. 내쉬며 정수리를 앞으로 길게 뻗었다가 내려와요.',
  '내쉬며 천골 중립 지킨 채 뒤꿈치로 풋바 밀어내기 → 들쉬며 3초 편심성 복귀':
    '내쉬며 뒤꿈치로 풋바를 밀고 들이쉬며 천천히 돌아와요.',
  '내쉬며 두 발볼로 높게 카프 레이즈 → 한 발을 떼고 들쉬며 4초 동안 단일 뒤꿈치 편심성 하강':
    '내쉬며 두 발볼로 지지해 뒤꿈치를 들어요. 들이쉬며 한쪽 뒤꿈치를 천천히 내려요.',
  '내쉬며 발가락을 길게 편 채 발바닥 중앙 아치로 안장 누르기 → 들쉬며 3초 버티며 복귀':
    '내쉬며 발바닥 아치로 누르고 들이쉬며 천천히 돌아와요.',
  '들쉬며 핸들을 가볍게 잡고 시트 위 앞다리 힘으로 수직 상승 → 내쉬며 4초 버티며 사뿐히 하강':
    '들이쉬며 손잡이를 잡고 앞발로 눌러 올라와요. 내쉬며 천천히 내려와요.',
  '4초 동안 천천히 무릎을 골반 뒤로 15cm만 밀기 → 내쉬며 4초 동안 골반 아래로 끌어당기기':
    '무릎을 뒤로 조금 밀고 내쉬며 골반 아래로 당겨요.',
  '들쉬며 4초 동안 팔꿈치만 앞으로 10cm 밀어내기 → 내쉬며 4초 동안 아랫배와 겨드랑이로 당겨 오기':
    '들이쉬며 팔꿈치를 조금 앞으로 밀고 내쉬며 당겨요.',
  '들쉬며 4초 동안 앞발 뒤꿈치에 체중 실어 깊게 내려가기 → 내쉬며 4초 동안 90% 높이까지만 천천히 상승':
    '들이쉬며 앞발로 지지해 내려가고 내쉬며 천천히 올라와요.',
  '들쉬며 스프링이 당기는 힘에 맞서 4초 하강 → 내쉬며 앞발로 캐리지를 밀어내듯 4초 상승':
    '들이쉬며 스프링이 당기는 방향을 느끼며 내려가요. 내쉬며 앞발로 밀어 올라와요.',
  '내쉬며 4초 동안 아랫배를 천장으로 말아 캐리지 당기기 → 정점 10cm 구간에서 4초 느린 되돌림':
    '내쉬며 배를 말아 넣듯 판을 당겨요. 돌아올 때도 숨을 이어 가요.',
  '들쉬며 4초 동안 옆구리를 길게 늘려 사선 플랭크 → 내쉬며 4초 동안 위쪽 옆구리로 골반 끌어올리기':
    '들이쉬며 사선으로 몸을 길게 뻗고 내쉬며 옆구리를 써서 골반을 들어요.',
  '내쉬며 4초 동안 다리를 옆·앞 사선으로 끌어당기기 → 들쉬며 4초 동안 골반 고정한 채 뒤로 길게 뻗기':
    '내쉬며 다리를 앞쪽 사선으로 당기고 들이쉬며 뒤로 길게 뻗어요.',
  '들쉬며 두 무릎을 45도 바깥으로 연 채 4초 슬라이드 오픈 → 내쉬며 안쪽 허벅지로 4초 끌어모으기':
    '들이쉬며 두 무릎을 바깥으로 열고 내쉬며 허벅지 안쪽으로 모아요.',
  '들쉬며 4초 동안 두 무릎 사이를 조심스레 열기 → 내쉬며 골반저부터 내전근 지퍼를 잠그듯 4초 닫기':
    '들이쉬며 두 무릎 사이를 벌리고 내쉬며 모아요.',
  '내쉬며 스프링 저항을 이기고 4초 동안 무릎을 배꼽 아래로 말아 당기기 → 들쉬며 중립 테이블까지만 4초 펴기':
    '내쉬며 무릎을 배꼽 아래로 당기고 들이쉬며 시작 자세로 돌아와요.',
  '내쉬며 지지 무릎 고정한 채 캐리지 발을 옆으로 4초 밀어내기 → 들쉬며 상체 흔들림 없이 4초 복귀':
    '내쉬며 판에 놓인 발을 옆으로 밀고 들이쉬며 돌아와요.',
  '내쉬며 4초 동안 스트랩을 골반 옆으로 당겨 상부 등 펴기 → 정점 2초 홀드 후 4초 저속 복귀':
    '내쉬며 스트랩을 골반 옆으로 당겨 윗등을 펴요. 숨을 이어 가며 천천히 돌아와요.',
  '내쉬며 4초 동안 뒤꿈치로 스트랩을 천장 사선 뒤로 밀기 → 들쉬며 무릎이 골반 아래 오기 전까지만 4초 복귀':
    '내쉬며 뒤꿈치로 스트랩을 뒤쪽 사선으로 밀고 들이쉬며 무릎을 당겨요.',
  '내쉬며 4초 동안 팔을 눌러 상체 띄우고 다리 뻗기 → 정점 4초 호흡 유지 후 4초 저속 복귀':
    '내쉬며 팔을 누르고 가슴을 들어요. 다리를 뻗고 머무는 동안에도 숨을 쉬어요.',
  '들쉬며 4초 동안 스프링 쪽으로 옆구리 길게 늘리기 → 내쉬며 바깥 옆구리 힘으로 4초 끌어올리기':
    '들이쉬며 스프링 쪽으로 옆구리를 늘리고 내쉬며 상체를 세워요.',
  '내쉬며 한 발 뒤꿈치로 4초 프레스 → 중간 높이 2초 정지 → 들쉬며 스토퍼 닿기 전까지 4초 복귀':
    '내쉬며 한 발로 페달을 누르고 들이쉬며 페달을 천천히 올려요.',
  '들쉬며 한 발 브릿지 고정한 채 캐리지를 12cm만 4초 밀기 → 내쉬며 뒤꿈치로 4초 끌어당기기':
    '한 발로 브리지를 유지하며 들이쉬며 판을 조금 밀어요. 내쉬며 뒤꿈치로 당겨요.',
  '내쉬며 쟁반을 내밀듯 4초 동안 팔을 앞으로 뻗기 → 정점 2초 유지 후 팔꿈치를 옆구리로 4초 복귀':
    '내쉬며 두 손을 앞으로 뻗고 숨을 이어 가며 팔꿈치를 옆구리로 당겨요.',
  '깊고 느린 복식 호흡과 함께 상단 바를 잡고 골반을 좌우 작은 시계추·8자 원으로 흔들며 허리 감압':
    '강사 시범에서 골반이 움직일 때도 숨이 이어지는지 살펴요.',
  '내쉬며 뒤꿈치를 붙인 V자 발 모양으로 페달을 아래로 지그시 밟고 → 마시며 골반 수평을 지킨 채 3초 복귀':
    '내쉬며 발을 V자로 두고 페달을 눌러요. 들이쉬며 골반을 나란히 두고 돌아와요.',
  '내쉬며 체어 위 앞발 뒤꿈치로 시트를 수직으로 밀어 올라가고 → 마시며 4초 동안 페달을 부드럽게 받아 내려오기':
    '내쉬며 앞발로 시트를 밀어 올라서고 들이쉬며 페달을 따라 내려와요.',
  '마시며 준비 → 내쉬며 무릎 수직 기둥을 지킨 채 페달을 눌러 위쪽 옆구리를 긴 초승달처럼 늘리기':
    '들이쉬며 준비하고 내쉬며 페달을 눌러 위쪽 옆구리를 늘려요.',
  '내쉬며 마운틴 클라임 펌핑 3회 후 측면 외회전 정렬로 정수리가 천장에 닿듯 수직 상승 → 마시며 4초 하강':
    '내쉬며 페달을 밟고 옆으로 올라서요. 들이쉬며 천천히 내려와요.',
  '내쉬며 골반을 띄운 뒤 마시며 4초 동안 두 뒤꿈치 슬라이더를 앞으로 밀어내고 → 내쉬며 당겨 복귀':
    '내쉬며 골반을 들고 들이쉬며 뒤꿈치를 앞으로 밀어요. 다시 내쉬며 당겨요.',
  '내쉬며 뒤꿈치를 붙인 채 위쪽 무릎을 조개처럼 열어 2초 홀드 → 숙련 시 팔뚝 지지 사이드 브리지 결합':
    '두 발뒤꿈치가 닿은 채 내쉬며 위쪽 무릎을 열어요. 머무는 동안에도 숨을 쉬어요.',
  '보수 돔 위에 두 무릎을 올리고 매트에 손을 짚은 뒤 내쉬며 반대쪽 팔과 다리를 수평으로 길게 뻗어 3초 유지':
    '내쉬며 서로 반대쪽 팔과 다리를 길게 뻗어요. 균형을 잡는 동안에도 숨을 쉬어요.',
  '양 팔뚝을 매트에 대어 손목을 보호하고 내쉬며 외회전 다이아몬드 다리의 발끝을 천장 사선으로 지그시 밀어 올리기':
    '두 팔뚝을 매트에 대고 내쉬며 굽힌 다리의 발끝을 사선 위로 밀어요.',
  '플랫폼 지지 다리를 반 스쿼트로 낮춰 고정한 채 내쉬며 캐리지 다리만 옆으로 스케이트 타듯 밀어내고 3초 복귀':
    '내쉬며 판에 놓인 발을 옆으로 밀어요. 돌아올 때까지 숨을 편하게 이어 가요.',
  '내쉬며 측면 시트 위 다리로 올라서며 반대 무릎을 가슴 앞으로 높게 끌어올려 1초 밸런스 → 마시며 3초 소프트 착지':
    '내쉬며 옆으로 올라서서 반대 무릎을 들어요. 들이쉬며 천천히 내려와요.',
  '체어 앞 높은 박스에 바르게 앉아 두 발볼로 페달을 내쉬며 밟고 하단에서 발목 펌핑 4회 후 3초 복귀':
    '앉아서 내쉬며 두 발볼로 페달을 눌러요. 발목을 움직일 때도 숨을 이어 가요.',
  '손바닥이 천장을 보게 세라밴드를 쥐고 팔꿈치를 옆구리에 붙인 채 내쉬며 엄지손가락을 바깥으로 열어 3초 유지':
    '내쉬며 팔꿈치를 옆구리에 두고 엄지손가락을 바깥으로 열어요. 잠시 머물며 숨을 쉬어요.',
  '코로 3초 동안 부드럽게 마시며 흉곽을 채우고 → 입으로 6초 동안 가늘고 길게 내쉬며 어깨와 미간 긴장 완전히 내려놓기':
    '코로 편하게 들이쉬고 입으로 천천히 내쉬며 어깨에 힘을 풀어요.',

  // 변형을 만들 때 덧붙인 문장
  '양무릎 안쪽에 미니볼을 30% 탄력으로 안아 허벅지 안쪽과 골반저근 중심선을 먼저 깨워주세요.':
    '강사와 미니볼이 닿을 자리부터 정해요. 위치가 정해지기 전에는 기본 자세만 살펴요.',
  '양무릎 사이나 천골 뒤에 미니볼을 끼워 허벅지 안쪽과 골반저근 중심선을 먼저 깨워주세요.':
    '강사와 미니볼이 닿을 자리부터 정해요. 위치가 정해지기 전에는 기본 자세만 살펴요.',
  '양발목 사이에 미니볼을 가볍게 감싸 허벅지 안쪽과 골반저근 중심선을 먼저 깨워주세요.':
    '강사와 미니볼이 닿을 자리부터 정해요. 위치가 정해지기 전에는 기본 자세만 살펴요.',
  '볼을 쥐어짜지 말고 30% 일정한 탄력을 끝까지 유지하며 정렬을 지켜요.':
    '미니볼이 빠지지 않을 만큼만 가볍게 잡아요.',
  '척추 세로선 아래 폼롤러를 받치고 몸통이 좌우로 구르지 않게 중심축을 먼저 고정해요.':
    '폼롤러가 몸을 받칠 위치와 굴러갈 방향을 먼저 확인해요.',
  '전완 또는 정강이 아래 폼롤러를 안정적으로 얹고 몸통이 좌우로 구르지 않게 중심축을 먼저 고정해요.':
    '폼롤러가 몸을 받칠 위치와 굴러갈 방향을 먼저 확인해요.',
  '양발 아치 아래 가로로 폼롤러를 두고 몸통이 좌우로 구르지 않게 중심축을 먼저 고정해요.':
    '폼롤러가 몸을 받칠 위치와 굴러갈 방향을 먼저 확인해요.',
  '동작 속도보다 롤러 위에서 수평 균형을 지키는 정교함에 집중해요.':
    '롤러가 옆으로 밀리면 움직임을 멈추고 지지하는 곳을 확인해요.',
  '세라밴드를 양손에 감아 어깨너비로 부드럽게 당겨 견갑대 연결을 먼저 켜요.':
    '밴드가 손상되지 않았는지 보고 강사와 양끝을 잡을 위치부터 확인해요.',
  '돌아올 때 밴드가 느슨하게 풀리지 않게 10% 기본 장력을 끝까지 유지해요.':
    '돌아올 때 밴드가 튕기지 않도록 당기는 힘을 천천히 풀어요.',
  '무릎 위 허벅지 안쪽(또는 발목 사이)에 써클링을 끼워 탄성 저항을 일정하게 유지한 채 시작해요.':
    '시작하기 전에 링의 패드가 닿는 두 곳을 강사와 확인해요.',
  '양손바닥 사이에 써클링을 쥐고 가슴 앞에서 지그시 누르며 탄성 저항을 일정하게 유지한 채 시작해요.':
    '시작하기 전에 링의 패드가 닿는 두 곳을 강사와 확인해요.',
  '돌아올 때 링이 튕겨 나가지 않게 탄성을 끝까지 버티며 천천히 풀어줘요.':
    '링이 튀지 않도록 힘을 천천히 풀어요.',
  '목표 근육이 가장 선명하게 켜지는 정점 구간에서 2cm 폭으로 리듬감 있게 3회 펄스해요.':
    '강사와 작은 움직임을 더할 구간을 먼저 정해요.',
  '펄스하는 동안 반동으로 관절을 튕기지 말고 호흡을 짧게 세 번 나누어 내쉬어요.':
    '반동이 생기면 반복을 멈추고 기본 움직임으로 돌아와요.',
  '양손에 0.5~1kg 가벼운 토닝볼을 쥐고 어깨가 뜨지 않게 견갑을 넓게 고정해요.':
    '어깨를 편하게 내린 채 놓치지 않고 쥘 수 있는 토닝볼을 강사와 골라요.',
  '팔을 들어 올릴 때 갈비뼈가 들리지 않게 호흡을 내쉬며 복부 코어를 잠가요.':
    '팔을 움직일 때 공 무게에 몸통이 끌리는지 살펴요.',
  '한 다리를 테이블탑 또는 사선으로 길게 띄워 양쪽 골반 높이가 수평을 지키게 세팅해요.':
    '어느 다리가 체중을 받고 어느 다리가 움직이는지 먼저 확인해요.',
  '좌우 같은 횟수로 진행하며 약한 쪽 다리의 정렬과 리듬을 더 정교하게 챙겨주세요.':
    '좌우를 바꾸기 전에는 양쪽의 지지가 안정됐는지 살펴요.',
  '동작 정점에서 자세를 완전히 멈추고 코로 마시고 입으로 길게 내쉬며 5초간 유지해요.':
    '안정적으로 지지할 수 있는 구간을 강사와 정해요.',
  '멈춰 있는 동안 숨을 참지 말고 날숨마다 심부 복횡근을 한 번 더 단단히 조여줘요.':
    '잠시 멈춰도 숨은 이어 가요. 목과 어깨는 편하게 둬요.',
  '홀드가 끝난 뒤에도 힘을 툭 풀지 말고 4박자에 걸쳐 천천히 시작 자세로 돌아와요.':
    '힘을 갑자기 풀지 않고 천천히 시작 자세로 돌아와요.',
  '가동 범위를 60~70%로 줄이고 무릎 굽힘·지지면 확대로 초보자도 안전하게 진입해요.':
    '먼저 몸을 받치는 곳과 시작 자세를 확인해요.',
  '불편한 관절 압박 없이 목표 근육이 부드럽게 켜지는 지점까지만 정확히 반복해요.':
    '힘이 한곳에 몰리거나 불편하면 멈춰요.',
  '스프링을 1B (라이트 코어 제어)로 가볍게 낮춰 기구 보조를 줄이고 심부 코어 제어력을 깨워요.':
    '강사와 함께 스프링을 맞춘 뒤 기구가 어느 쪽으로 당기는지 확인해요.',
  '스프링을 1 Medium로 가볍게 낮춰 기구 보조를 줄이고 심부 코어 제어력을 깨워요.':
    '강사와 함께 스프링을 맞춘 뒤 기구가 어느 쪽으로 당기는지 확인해요.',
  '스프링을 1R로 가볍게 낮춰 기구 보조를 줄이고 심부 코어 제어력을 깨워요.':
    '강사와 함께 스프링을 맞춘 뒤 기구가 어느 쪽으로 당기는지 확인해요.',
  '스프링을 1 Medium (라이트 제어)로 가볍게 낮춰 기구 보조를 줄이고 심부 코어 제어력을 깨워요.':
    '강사와 함께 스프링을 맞춘 뒤 기구가 어느 쪽으로 당기는지 확인해요.',
  '스프링을 1B로 가볍게 낮춰 기구 보조를 줄이고 심부 코어 제어력을 깨워요.':
    '강사와 함께 스프링을 맞춘 뒤 기구가 어느 쪽으로 당기는지 확인해요.',
  '스프링을 1R 1B로 가볍게 낮춰 기구 보조를 줄이고 심부 코어 제어력을 깨워요.':
    '강사와 함께 스프링을 맞춘 뒤 기구가 어느 쪽으로 당기는지 확인해요.',
  '캐리지나 페달이 탄성에 흔들리지 않게 3초씩 느리고 매끄럽게 밀고 당겨주세요.':
    '당김이 약해지면 기구가 더 쉽게 움직일 수 있어요. 짧은 거리부터 살펴요.',
  '무릎 위 허벅지에 루프밴드를 걸고 밴드가 헐거워지지 않게 바깥으로 가볍게 밀어 유지해요.':
    '밴드를 걸 곳과 움직일 방향을 강사와 확인해요. 밴드가 꼬이거나 말리면 멈춰요.',
  '돌아오는 구간에서도 밴드 탄성에 끌려 무릎이 모이지 않게 천천히 제어해요.':
    '돌아올 때 고리 밴드가 당기는 힘에 끌리지 않도록 천천히 움직여요.',
  '기본 동작의 정점에서 양쪽 골반을 고정한 채 흉골과 갈비뼈를 부드럽게 회전해요.':
    '강사와 몸을 지지하는 곳과 회전할 구간부터 확인해요.',
  '팔만 넘기지 말고 시선과 가슴뼈가 함께 돌아가는 나선형 흉추 움직임을 느껴요.':
    '시선만 먼저 돌리지 말고 가슴이 어느 쪽으로 향하는지 봐요.',
  '내쉬며 회전하고 들이마시며 정수리가 길어지게 중앙으로 돌아와 좌우 대칭을 맞춰요.':
    '몸을 지지하는 곳이 밀리거나 불편해지기 전에 멈춰요.',
  '한 팔로만 움직이면서 반대쪽 어깨와 갈비뼈가 따라 회전하지 않게 복사근으로 잠가요.':
    '한 손으로 지지할 수 있는지, 움직일 팔은 어느 쪽인지 먼저 확인해요.',
  '좌우 각각 8~10회 진행하며 평소 덜 쓰던 약한 쪽 팔의 견갑 안정성을 집중 점검해요.':
    '한쪽으로 몸이 쏠리지 않게 어깨와 갈비뼈 방향을 살펴요.',
  '보수 돔 정중앙에 발이나 지지 부위를 안정적으로 두고 시선을 한 점에 고정해요.':
    '보수가 밀리지 않는지 확인하고 강사와 몸을 지지할 위치를 정해요.',
  '속도를 낮추고 호흡을 고르게 이어가며 흔들림을 스스로 제어하는 감각을 키워요.':
    '균형이 흔들리면 멈추고 강사의 도움을 받아요.',
  '본 동작의 60~70% 편안한 가동 범위 안에서 호흡과 시작 정렬 감각만 차분히 연결합니다.':
    '몸을 지지하는 곳과 처음 움직이는 방향을 먼저 확인해요.',
  '관절에 불편함이 전혀 없는 범위에서 3초씩 고른 리듬으로 6~8회 반복합니다.':
    '숨을 편하게 쉴 수 있는 범위에서 천천히 시작해요.',
  '동작 정점에서 숨을 참지 않고 2초 머문 뒤 4초를 세며 천천히 시작 위치로 되돌아옵니다.':
    '몸을 지지한 상태에서 천천히 돌아오는 구간을 강사와 정해요.',
  '속도를 늦출수록 숨어 있던 좌우 흔들림이 선명히 보이므로 양측 대칭에 집중합니다.':
    '돌아올 때도 숨을 쉬어요. 균형이 흐트러지면 잠깐 쉬어요.',
  '무릎 안쪽이나 손바닥 사이에 미니볼을 25% 부드러운 압력으로 감싸 중심선 연결을 먼저 켭니다.':
    '미니볼을 놓을 자리를 강사와 정해요. 손발의 지지가 달라지면 공 없이 먼저 살펴요.',
  '볼을 과하게 쥐어짜지 않고 처음부터 끝까지 일정한 탄력을 유지하며 마무리합니다.':
    '공이 밀리지 않도록 가볍게 지지하고 천천히 돌아와요.',
  '목표 근육이 가장 단단히 켜지는 정점 2cm 구간에서 관절 반동 없이 세 번 미세하게 펄스합니다.':
    '안정적으로 지지할 수 있는 구간만 강사와 정해요.',
  '펄스마다 짧고 가볍게 숨을 내쉬며 어깨나 목으로 힘이 번지지 않게 중심을 지킵니다.':
    '반동 없이 조금씩 움직여요. 숨이 끊기거나 자세가 흐트러지면 멈춰요.',

  // 전용 기구와 응용 수업
  '하나의 통합 로프로 팔다리가 연결된 코넥터 원리처럼, 오른손 스트랩과 왼발 스트랩의 당기는 힘을 정확히 똑같이 맞춥니다.':
    '호환 리포머에 코넥터가 설치됐는지 강사와 확인해요. 누워서 오른손과 왼발에 스트랩을 걸어요.',
  '한쪽만 세게 당기면 반대쪽이 끌려 올라가므로 몸통 한가운데 사선 복부 슬링으로 두 팔다리를 동시에 지휘하세요.':
    '오른팔과 왼다리를 대각선으로 조금씩 뻗어요.',
  '천골과 양어깨가 캐리지 위에서 1도도 회전하지 않게 고요한 중심축을 끝까지 지켜 줍니다.':
    '한쪽을 움직일 때 반대쪽 줄의 당김이 어떻게 달라지는지 느끼며 돌아와요.',
  '대각선 스트랩 세팅 시 로프가 꼬이지 않게 정리하고 처음에는 작은 가동 범위에서 좌우 장력 균형부터 느낍니다.':
    '하나의 줄이 양쪽에 이어져요. 줄이 꼬이거나 발에서 고리가 밀리면 멈추고 강사의 도움을 받아요.',
  '내쉬며 오른팔과 왼다리를 동시에 눌러 로프 장력 균형 맞추기 → 들쉬며 좌우 흔들림 없이 복귀':
    '내쉬며 오른팔과 왼다리를 뻗고 들이쉬며 돌아와요.',
  '양발에 스트랩을 걸고 캐리지를 살짝 띄워 멈춘 상태에서 오른다리가 내려가는 만큼만 왼다리가 올라오게 교차합니다.':
    '코넥터가 설치된 리포머에 누워 강사와 두 발의 스트랩을 확인해요.',
  '캐리지가 앞뒤로 덜컹거리지 않고 그 자리에 고요히 멈춰 있을수록 양다리의 미는 힘과 버티는 힘이 완벽히 같다는 뜻입니다.':
    '판을 살짝 밀어 둔 채 한쪽 다리를 내리고 반대쪽을 올려요.',
  '골반이 좌우로 씰룩거리지 않게 양옆 허리 길이를 똑같이 묶어 둔 채 공중 산책하듯 이어 가세요.':
    '판이 덜컹거리면 두 다리가 교차하는 폭을 줄여요.',
  '내려가는 다리가 너무 낮아 허리가 뜨지 않도록 45도 위쪽 안전 구간 안에서 교차 폭을 조절합니다.':
    '한 줄이 두 발에 이어져 있어요. 허리가 들리기 전까지만 다리를 내려요.',
  '내쉬며 오른다리를 내릴 때 왼다리가 같은 속도로 올라오게 교차 → 들쉬며 부드럽게 맞교환':
    '내쉬며 한 다리를 내리고 들이쉬며 반대쪽과 바꿔요.',
  '박스 위에 곧게 앉아 한 손 스트랩은 가슴 옆으로 당기고 동시에 반대 손은 앞쪽으로 길게 내주며 흉추를 회전합니다.':
    '코넥터가 설치된 리포머에서 박스가 고정됐는지 확인하고 앉아요.',
  '양팔이 서로 연결된 하나의 활시위처럼 당기는 힘과 내주는 힘의 속도를 매끄럽게 일치시켜 보세요.':
    '한 팔꿈치를 몸 옆으로 당기며 다른 팔은 앞으로 뻗고 가슴을 돌려요.',
  '두 좌골은 박스에 못 박은 듯 고정해 허리가 아닌 갈비뼈와 날개뼈만 시원하게 미끄러지게 합니다.':
    '한쪽 손을 돌려보낼 때 다른 손이 갑자기 끌려가지 않는지 봐요.',
  '당기는 쪽 어깨가 귀로 올라오지 않게 팔꿈치를 옆구리 아래로 낮게 스치듯 당깁니다.':
    '당기는 쪽 어깨가 올라가면 멈춰요. 강사와 손잡이와 줄의 경로를 먼저 확인해요.',
  '내쉬며 한 팔은 당기고 반대 팔은 앞으로 길게 뻗어 흉추 회전 → 들쉬며 중심 교차 전환':
    '내쉬며 한 팔을 당기고 가슴을 돌려요. 들이쉬며 앞으로 돌아와요.',
  '코어얼라인의 직립 보행 훈련처럼 상체를 앞으로 숙이지 않고 정수리부터 앞무릎까지 꼿꼿한 수직 축으로 섭니다.':
    '코어얼라인의 걷기를 리포머에서 응용해요. 강사와 발을 딛는 자리부터 확인해요.',
  '풋바(또는 래더 핸들)에 손끝만 가볍게 얹고 뒷다리가 미끄러져 나갈 때 뒷엉덩이를 조여 고관절 앞주름을 완전히 폅니다.':
    '앞발로 체중을 지지하고 뒷발로 판을 뒤로 밀어요.',
  '일상 걸음걸이와 달리기에서 허리 대신 둔근으로 땅을 밀어내는 가장 자연스러운 보행 반사를 몸에 새깁니다.':
    '허리가 젖혀지지 않는 범위까지만 밀었다가 천천히 돌아와요.',
  '논슬립 패드 위에서 앞발을 단단히 딛고 뒷다리가 너무 멀리 밀려 허리가 젖혀지지 않는 범위까지만 보냅니다.':
    '앞발이 미끄러지지 않게 해요. 강사가 기구를 확인한 뒤 고정된 손잡이를 짚고 올라가요.',
  '내쉬며 직립 키를 세운 채 뒷다리를 길게 밀어 보행 추진기 재현 → 들쉬며 골반 수평 복귀':
    '내쉬며 뒷다리를 길게 밀고 들이쉬며 골반을 나란히 두고 돌아와요.',
  '지지 발 하나로 바닥에 서고 반대 발끝을 캐리지에 살짝 얹은 채 머리부터 뒷발까지 하나의 시소처럼 기울입니다.':
    '리포머에서 하는 응용이에요. 두 손은 고정한 풋바에, 한 발은 바닥에, 반대 발끝은 판에 둬요.',
  '뒷다리 쪽 골반이 천장으로 열리지 않게 두 골반 헤드라이트가 바닥을 나란히 비추도록 안쪽 허벅지를 모으세요.':
    '앞쪽 고관절에서 몸을 기울이며 뒷발로 판을 밀어요.',
  '올라올 때 허리로 젖혀 올라오지 말고 지지하는 쪽 뒷허벅지와 엉덩이로 고관절을 펴며 우뚝 일어섭니다.':
    '골반 한쪽이 위로 열리지 않게 판을 천천히 당겨요.',
  '처음에는 양손을 높은 풋바에 얹어 3점 지지로 궤적을 익힌 뒤 한 손, 무손 아라베스크로 발전시킵니다.':
    '강사와 풋바 높이와 판의 이동 거리를 먼저 확인해요. 균형을 잡는 동안에는 두 손을 떼지 마세요.',
  '들쉬며 지지 고관절을 접어 T자 힌지로 캐리지 밀기 → 내쉬며 지지 발뒤꿈치로 바닥을 밟아 직립 복귀':
    '들이쉬며 몸을 기울여 판을 밀고 내쉬며 바닥을 디뎌 일어서요.',
  '높은 풋바를 짚은 인클라인 플랭크 자세에서 발을 플랫폼과 캐리지에 나눠 딛고 정수리부터 뒤꿈치까지 사선을 세웁니다.':
    '리포머에서 하는 응용이에요. 강사와 풋바를 고정한 뒤 양손으로 짚어요.',
  '캐리지 발 무릎을 당겨 올 때 등이 둥글게 말리거나 골반이 출렁이지 않게 중립 플랭크 등판을 그대로 고정합니다.':
    '고정된 발판과 움직이는 판에 한 발씩 두고 판 쪽 무릎을 천천히 당겨요.',
  '손바닥으로 바를 힘껏 밀어 날개뼈 사이를 넓게 채우면 손목 부담은 줄고 아랫배 자극은 두 배로 선명해집니다.':
    '허리가 꺾이지 않는 만큼만 무릎을 뒤로 보내요.',
  '손목이 불편한 회원님은 캐리지 위 롱박스에 전완을 대고 플랫폼 쪽으로 다리를 뻗는 포암 마칭으로 진행합니다.':
    '강사와 발 위치부터 확인해요. 손목에 부담이 가거나 발이 밀리면 멈춰요.',
  '내쉬며 몸통 흔들림 없이 한 무릎을 가슴 쪽으로 부드럽게 당기기 → 들쉬며 사선 플랭크 복귀 교대':
    '내쉬며 무릎을 가슴 쪽으로 당기고 들이쉬며 천천히 돌아와요.',
  '세로로 둔 폼롤러 위에 뒤통수부터 천골까지 척추 전체를 얹고 발밑에 건 세라밴드를 양손에 쥐어 MOTR 저항을 재현합니다.':
    '폼롤러를 세로로 놓고 등과 머리를 기대요. 강사와 발밑에 건 밴드 위치를 확인해요.',
  '한 팔만 먼저 당기거나 한 다리를 살짝 띄우는 비대칭 자극이 들어올 때 롤러가 좌우로 구르지 않게 배꼽 주변 속근육이 즉시 켜집니다.':
    '밴드 양끝을 잡고 두 팔을 골반 옆으로 천천히 내려요.',
  '겉근육에 힘을 빼고 롤러에 등 뒷면이 무겁게 녹아드는 감각을 찾을수록 심부 다열근이 정교하게 깨어납니다.':
    '등이 롤러 가운데에 남는지 살피며 밴드가 튕기지 않게 돌아와요.',
  '롤러가 너무 딱딱하거나 어지러운 회원님은 바닥 매트 위에서 반원형 폼롤러나 접은 타월을 등 아래 두고 진행합니다.':
    '밴드가 발에서 빠지거나 롤러가 옆으로 굴러가면 바로 멈춰요. 어지러우면 강사의 도움을 받아 내려와요.',
  '내쉬며 롤러 위 척추 중심을 잡은 채 밴드를 골반 옆으로 프레스 → 들쉬며 흔들림 없이 복귀':
    '내쉬며 밴드를 골반 옆으로 누르고 들이쉬며 돌아와요.',
  '평균대 위에 선 것처럼 두 발을 앞뒤 한 줄(탠덤 스탠스)로 좁게 딛고 서서 발목과 골반의 균형 센서를 최대로 켭니다.':
    '바닥에서 앞뒤로 두 발을 두고 서요. 밴드가 앞쪽에 고정됐는지 강사와 확인해요.',
  '앞쪽 지지점에 연결한 밴드를 가슴 옆으로 당기는 동안 몸이 앞뒤·좌우로 흔들리지 않게 내전근과 둔근을 조입니다.':
    '발바닥으로 바닥을 누르며 밴드를 가슴 옆으로 당겨요.',
  '왼발 앞 8회 후 오른발 앞 8회로 바꿔 서며 어느 쪽 발목과 중둔근이 더 흔들리는지 차분히 비교해 보세요.':
    '팔을 앞으로 뻗으며 당김을 천천히 풀어요.',
  '균형이 많이 흔들리는 초기에는 앞뒤 발 사이 가로 간격을 주먹 하나만큼 살짝 넓혀 안정감을 확보합니다.':
    '균형이 흔들리면 두 발 간격을 넓혀요. 폼롤러 위에 올라서지 마세요.',
  '내쉬며 앞뒤 일렬 탠덤 스탠스에서 밴드를 당겨 등 상부 모으기 → 들쉬며 중심 지키며 복귀':
    '내쉬며 밴드를 당기고 들이쉬며 천천히 풀어요.',
  '캐딜락 상단 프레임에 연결된 루프 스트랩(또는 롤백 바)을 양손에 잡고 뒤로 살짝 기대듯 무릎 부담 없는 스쿼트로 앉습니다.':
    '강사와 보디 서스펜션 고정점과 손잡이를 확인한 뒤 미끄럽지 않은 바닥에 두 발을 벌려 서요.',
  '가장 낮은 지점에서 꼬리뼈와 정수리를 양쪽으로 길게 늘려 등과 어깨 근막을 시원하게 견인해 줍니다.':
    '손잡이를 양손으로 잡고 엉덩이를 뒤로 보내며 무릎을 굽혀요.',
  '일어설 때 손으로 줄을 잡아당기지 말고 발뒤꿈치로 지면을 수직으로 밀어 둔근 힘으로 가볍게 올라오세요.':
    '두 발로 바닥을 누르며 서서히 일어나요.',
  '미끄러지지 않도록 반드시 논슬립 바닥 위에서 두 발을 어깨너비로 단단히 딛고 루프 체결 상태를 먼저 점검합니다.':
    '제조사 지침에 맞춰 설치한 보디 서스펜션만 사용해요. 손잡이가 미끄러지거나 줄이 풀리면 시작하지 마세요.',
  '들쉬며 스트랩을 잡고 깊게 힙 힌지 스쿼트 → 내쉬며 뒤꿈치로 바닥을 밀어 가슴 활짝 열며 직립':
    '들이쉬며 앉고 내쉬며 두 발로 바닥을 밀어 일어나요.',
  '캐딜락 상단에 매달린 두 루프에 양 발뒤꿈치를 걸고 누우면 공중에서 좌우가 따로 흔들리는 정직한 서스펜션이 만들어집니다.':
    '강사와 보디 서스펜션 고리를 확인해요. 누워서 양쪽 뒤꿈치를 고리에 하나씩 걸어요.',
  '양다리가 좌우로 흩어지지 않게 안쪽 허벅지를 모으고 골반을 들어 올린 뒤 뒤꿈치를 엉덩이 쪽으로 당겨 뒷허벅지를 깊게 조입니다.':
    '윗등을 매트에 둔 채 골반을 조금 들고 뒤꿈치를 몸 쪽으로 당겨요.',
  '목에는 힘을 완전히 빼고 양쪽 날개뼈 넓은 면으로 매트를 지지하며 흔들림 없는 골반 수평을 지켜 내세요.':
    '뒤꿈치가 좌우로 흔들리지 않는 범위에서 천천히 다리를 펴요.',
  '뒷허벅지에 쥐가 날 듯하면 무릎 당기는 컬을 생략하고 다리를 편 플로팅 브릿지 등척성 유지부터 진행합니다.':
    '강사의 도움을 받아 발을 걸고 빼요. 목이 눌리거나 허벅지 뒤가 뭉치면 멈춰요.',
  '내쉬며 흔들리는 루프 위 두 뒤꿈치를 눌러 브릿지 업 & 무릎 당기기 → 들쉬며 중립 유지 펴기':
    '내쉬며 골반을 들어 뒤꿈치를 당겨요. 들이쉬며 다리를 천천히 펴요.',
  '매트 위에 두 손(또는 손목 보호 전완)을 짚고 두 발등을 공중 서스펜션 루프에 걸어 단단한 플랭크를 세웁니다.':
    '먼저 바닥에서 플랭크를 익혀요. 강사와 보디 서스펜션의 고정점, 손을 짚을 곳과 발 고리를 확인해요.',
  '다리로 줄을 당기지 말고 내쉬는 숨에 배꼽을 천장으로 깊게 끌어올려 골반이 어깨 위로 가볍게 접혀 올라오게 합니다.':
    '두 손으로 바닥을 받치고 발등을 고리에 둔 채 골반을 들어요.',
  '내려갈 때 허리가 바닥으로 툭 떨어지지 않도록 목표 수평선에서 복부 브레이크로 정확히 멈춰 섭니다.':
    '어깨가 손목에서 멀어지지 않는 범위만 움직이고 천천히 돌아와요.',
  '손목이 약하거나 허리가 처지는 경우 즉시 팔꿈치를 매트에 댄 포암 서스펜션 플랭크 홀드로 단계를 낮춥니다.':
    '강사가 발을 지지할 때만 고리를 걸고 빼요. 손목이 아프거나 허리가 처지면 멈춰요.',
  '들쉬며 공중 발 루프 플랭크 정렬 → 내쉬며 아랫배로 골반을 천장으로 접어 올려 파이크':
    '들이쉬며 두 손으로 매트를 밀고 내쉬며 골반을 위로 들어요.',
  '상단 서스펜션 핸들을 잡고 발을 한 걸음 뒤로 물려 머리부터 발뒤꿈치까지 기울어진 플랭크 사선으로 섭니다.':
    '강사와 보디 서스펜션 고정점을 확인하고 두 손잡이를 가슴 앞에 둬요.',
  '발의 위치를 뒤로 옮길수록 난이도가 올라가며, 내려갈 때 두 손이 좌우로 떨리지 않게 겨드랑이 아래 힘을 모읍니다.':
    '발로 바닥을 누르고 몸을 기울여 팔꿈치를 천천히 굽혀요.',
  '허리가 오목하게 꺾이지 않도록 둔근과 아랫배를 단단히 잠근 채 몸 전체를 한 통으로 밀어 올리세요.':
    '머리부터 뒤꿈치까지 길게 뻗고 양손으로 손잡이를 밀어 돌아와요.',
  '줄이 팔뚝 위를 쓸지 않도록 손목을 꼿꼿이 세우고 핸들을 어깨보다 살짝 낮은 가슴 앞 각도로 유지합니다.':
    '줄이 팔뚝에 쓸리거나 손목이 꺾이면 멈추고 강사와 손잡이 높이를 맞춰요.',
  '들쉬며 몸을 한 판으로 기울여 팔꿈치 접기 → 내쉬며 가슴과 전거근으로 밀어 사선 플랭크 복귀':
    '들이쉬며 팔꿈치를 접고 내쉬며 가슴 앞에서 손잡이를 밀어요.',
  '한 발등만 공중 루프에 가볍게 걸고 앞발로 매트 위에 서서 체중의 90%를 앞다리 엉덩이와 뒤꿈치에 실어 둡니다.':
    '강사가 옆에서 지지한 상태로 뒷발등을 보디 서스펜션 고리에 걸고 앞발로 바닥을 짚어요.',
  '뒷발이 공중에 떠 있어 기댈 곳이 없으므로 앞다리 중둔근과 발바닥 아치가 풀가동되어 무릎 흔들림을 잡아 냅니다.':
    '고관절을 조금 접어 몸을 앞쪽으로 기울이며 앞무릎을 굽혀요.',
  '상체를 살짝 앞으로 15도 기울인 중립 등 각도를 유지하면 허리 부담 없이 앞엉덩이만 깊고 묵직하게 자극됩니다.':
    '앞발 뒤꿈치가 뜨지 않는 만큼만 뒷발을 보낸 뒤 다시 올라와요.',
  '균형이 불안한 초반에는 캐딜락 수직 기둥 옆에 서서 한 손가락 끝으로 기둥을 살짝 스치며 안전하게 내려갑니다.':
    '강사와 뒷발을 걸고 빼는 자세부터 확인해요. 한 발로 균형이 잡히지 않으면 고리를 걸지 마세요.',
  '들쉬며 공중 루프 뒷다리를 뒤로 보내며 앞무릎 굽히기 → 내쉬며 앞발 뒤꿈치로 바닥 밀어 직립':
    '들이쉬며 앞무릎을 굽히고 내쉬며 앞발로 눌러 올라와요.',
  '기둥을 마주 보고 서서 한 손으로 서스펜션 핸들을 잡고 몸을 살짝 뒤로 기울인 뒤, 빈 손을 옆·뒤쪽으로 열며 회전합니다.':
    '강사와 보디 서스펜션 고정점과 손잡이를 확인하고 손잡이 하나를 잡고 서요.',
  '엉덩이가 뒤로 빠지지 않게 두 골반은 기둥 쪽으로 단단히 밀어 둔 채 갈비뼈와 등 상부만 나선형으로 회전하세요.':
    '두 발을 딛고 골반은 앞을 향한 채 빈손을 옆으로 보내며 가슴을 돌려요.',
  '내쉬는 숨에 팔뚝 힘만이 아니라 배꼽 옆 복사근과 날개뼈 뒤쪽 힘을 연결해 중심선으로 당겨 올라옵니다.':
    '발바닥으로 바닥을 누르며 천천히 앞을 봐요.',
  '지지하는 어깨가 귀 쪽으로 말려 올라가지 않게 항상 겨드랑이 아래 광배근을 먼저 걸어 둔 채 뒤로 기울입니다.':
    '어깨가 귀 쪽으로 밀리거나 한 손으로 체중을 지지하기 어려우면 멈춰요.',
  '들쉬며 반대 팔을 바닥 쪽으로 열어 흉추 회전 이완 → 내쉬며 복사근과 등 힘으로 당겨 올라오기':
    '들이쉬며 가슴을 옆으로 열고 내쉬며 앞으로 돌아와요.',
  '기둥 옆으로 서서 두 발을 교차해 모으고 머리 위 서스펜션 스트랩을 양손으로 잡은 뒤 골반을 바깥쪽으로 부드럽게 밀어냅니다.':
    '강사와 보디 서스펜션 고정점을 확인한 뒤 옆으로 서서 손잡이를 잡아요.',
  '위에서 줄이 팔을 잡아 주고 골반 무게가 아래로 당겨 주면서 겨드랑이부터 골반 옆까지 시원한 초승달 아크가 열립니다.':
    '발바닥으로 바닥을 누르며 골반을 바깥쪽으로 조금 옮겨요.',
  '열린 위쪽 갈비뼈 사이로 깊은 숨을 세 번 채운 뒤 옆구리 힘으로 부드럽게 수직 중심선으로 돌아옵니다.':
    '어깨가 올라가지 않는 범위에서 옆구리를 길게 펴고 천천히 돌아와요.',
  '어깨 관절에 체중을 매달지 않도록 귀와 어깨 사이 공간을 남겨 두고 발바닥으로 바닥을 계속 지지합니다.':
    '팔에 체중을 매달지 마세요. 바닥을 딛는 발이 밀리거나 어깨가 불편하면 멈춰요.',
  '들쉬며 두 발은 모으고 골반을 바깥으로 보내 옆구리 초승달 늘리기 → 내쉬며 갈비뼈 감아 복귀':
    '들이쉬며 골반을 옆으로 보내고 내쉬며 돌아와요.',
  '리포머 뒤나 옆 바닥에 한 발로 서서 지지 다리 반대쪽 손으로 스트랩을 잡아 왼쪽 엉덩이-오른쪽 광배근 후면 사선 슬링을 잇습니다.':
    '코넥터가 설치된 리포머 옆 바닥에 서서 지지할 다리 반대쪽 손으로 스트랩을 잡아요.',
  '고관절을 뒤로 접어 내려갔다가 바닥을 밀어 일어서는 힘과 팔꿈치를 옆구리로 당기는 로우 타이밍을 하나로 맞춥니다.':
    '엉덩이를 뒤로 보내며 몸을 기울이고 팔을 앞으로 뻗어요.',
  '단일 로프처럼 연결된 상·하체 대각선 사슬이 살아나 허리가 한결 가볍고 든든하게 받쳐집니다.':
    '발바닥으로 바닥을 눌러 일어서며 대각선으로 팔꿈치를 당겨요.',
  '캐리지 움직임 범위를 미리 확인하고 지지 무릎이 안으로 무너지지 않는 깊이까지만 힌지합니다.':
    '강사와 줄과 판이 움직일 범위를 먼저 확인해요. 무릎이 안으로 모이거나 줄에 끌리면 멈춰요.',
  '들쉬며 한 발 힙 힌지로 팔을 앞으로 내주기 → 내쉬며 바닥을 밟아 일어서며 반대 광배근 로우':
    '들이쉬며 팔을 내밀고 내쉬며 일어서서 스트랩을 당겨요.',
  '손목 부담 없는 팔꿈치 지지 사이드 플랭크에서 아래 무릎 밑에 세라밴드를 깔고 위쪽 손으로 밴드 끝을 잡습니다.':
    '매트에 옆으로 누워 아래 무릎으로 밴드를 받치고 위쪽 손으로 끝을 잡아요.',
  '위쪽 팔이 밴드를 천장 사선으로 밀어 올리는 동안 아래쪽 옆구리와 엉덩이가 바닥으로 1cm도 꺼지지 않게 버팁니다.':
    '아래쪽 팔뚝과 무릎으로 매트를 누르며 몸을 들고 위쪽 팔을 사선으로 뻗어요.',
  '목이 아래로 꺾이지 않도록 코끝과 가슴뼈를 정면 거울에 반듯하게 맞추어 길고 탄탄한 측면 기둥을 완성하세요.':
    '밴드가 갑자기 당기지 않도록 팔과 골반을 천천히 내려요.',
  '팔꿈치 아래 도톰한 매트 패드를 받치고 어깨 피로 시 밴드 없이 측면 플랭크 호흡 유지로 조절합니다.':
    '밴드가 무릎 아래에서 빠지지 않는지 확인해요. 어깨가 불편하거나 팔뚝이 미끄러지면 멈춰요.',
  '내쉬며 아래 전완과 무릎으로 측면 플랭크 고정 후 위쪽 팔 밴드 리치 → 들쉬며 제어 복귀':
    '내쉬며 위쪽 팔을 뻗고 들이쉬며 천천히 돌아와요.',
  '앞발은 바닥, 뒷발은 캐리지에 둔 스플릿 스탠스에서 양손을 가슴 앞에 모으거나 스트랩을 잡고 직립 축을 세웁니다.':
    '리포머에서 하는 응용이에요. 강사와 앞발을 바닥에, 뒷발을 움직이는 판에 놓을 자리를 확인해요.',
  '하체 스플릿 간격이 흔들리는 와중에도 앞다리 엉덩이를 단단히 잠근 채 상부 흉추를 앞다리 쪽으로 45도 깔끔히 회전합니다.':
    '앞발을 눌러 몸을 길게 세우고 두 손을 가슴 앞에 모아요.',
  '보행과 달리기, 골프 스윙에서 하체 추진과 상체 회전이 서로 엇갈려 맞물리는 입체 코어 타이밍을 완성합니다.':
    '판이 밀리지 않는 만큼만 가슴을 앞다리 쪽으로 돌렸다가 돌아와요.',
  '앞무릎이 회전 방향을 따라 바깥이나 안으로 밀리지 않게 두 번째 발가락 정면을 끝까지 고정합니다.':
    '균형을 먼저 확인해요. 앞무릎이 안팎으로 밀리거나 판이 움직이면 회전을 멈춰요.',
  '내쉬며 앞다리 둔근을 고정한 채 상체를 앞다리 쪽으로 회전하며 캐리지 제어 → 들쉬며 정면 복귀':
    '내쉬며 가슴을 앞다리 쪽으로 돌리고 들이쉬며 돌아와요.',

  // 단계별로 확인할 점
  '두 발을 풋바에 안정적으로 두고 골반 12시-6시 틸팅만 집중 진행': '골반을 앞뒤로만 기울여 봐요.',
  '미니볼 30% 조이기 + 골반 시계 방향/반시계 방향 12방위 서클':
    '미니볼을 가볍게 잡고 골반으로 양방향 원을 그려요.',
  '두 다리 테이블탑(Tabletop) 유지 상태에서 골반 중립 고정 & 암 플로트 호흡':
    '팔을 움직일 때도 골반이 따라 기울지 않는지 봐요.',
  '양반다리(Seated) 자세에서 짧은 가동범위로 C-커브 분절만 진행': '앉아서 등을 조금씩 말아요.',
  '톨 닐링(Tall Kneeling) 자세에서 롤다운 + 하단 스완 신전 연결':
    '강사와 롤다운 바를 확인한 뒤 등 말기와 가슴 열기를 이어요.',
  '한 손씩 교차 잡고 흉추 로테이션(Thoracic Saw) 추가':
    '바를 두 손으로 계속 지지하며 돌아오는 속도를 맞춰요.',
  '두 발 바닥 지지 상태에서 작은 암써클 진행': '발을 바닥에 두고 팔로 작은 원을 그려요.',
  '광범위 암써클 + 스캐퓰라 프로트랙션/리트랙션 연결':
    '팔을 돌릴 때 날개뼈가 가까워졌다 멀어지는지 살펴요.',
  '한 다리씩 테이블탑 마칭(Marching) 결합하여 코어 흔들림 제어':
    '팔다리를 움직여도 롤러가 옆으로 밀리지 않는 범위를 찾아요.',
  '2R 1B 기본 세팅으로 각 포지션 8회씩 정석 리듬 진행':
    '강사와 스프링과 발을 놓는 자리를 먼저 정해요.',
  '발목 또는 허벅지 사이에 미니볼 끼우고 상단에서 3카운트 펄스(Pulse) 추가':
    '두 발을 나란히 놓고 판을 밀며 무릎 방향을 살펴요.',
  '스프링 2R로 낮추고 싱글 레그(Single Leg) 바이시클 & 스레드 더 니들 연결':
    '다른 발 자세로 바꿔도 판이 부드럽게 돌아오는지 살펴요.',
  '써클링 없이 풋바 양끝 와이드 힐/토 포지션으로 진행':
    '먼저 링 없이 발을 넓게 벌리고 풋바를 밀어요.',
  '써클링 외측 착용(외전) 8회 + 내측 착용(내전) 8회 콤비네이션':
    '링을 안으로 누르는 때와 바깥으로 벌리는 때를 나눠 연습해요.',
  '중간 지점(Halfway) 홀드 상태에서 힐 업/다운 카프 엘리베이션 10회 추가':
    '링이 밀리지 않는지 확인한 뒤 뒤꿈치를 천천히 움직여요.',
  '양손으로 시트 양옆을 가볍게 잡고 양발 힐/토 프레스 진행': '앉아서 두 발로 페달을 조금만 눌러요.',
  '양팔 지니(Genie) 포지션 또는 만세 상태에서 더블 레그 펌프':
    '양쪽 발에 고르게 힘을 싣고 페달이 올라오는 속도를 살펴요.',
  '한 다리 뻗어 올린 상태에서 싱글 레그 펌프 좌/우 각 8회':
    '서서 하는 구간은 강사가 직접 보조할 때만 연습해요.',
  '스프링 2R 1B 세팅 후 캐리지 고정 상태에서 척추 분절 업/다운만 진행':
    '머리 받침을 평평하게 내리고 판을 멈춘 채 골반만 조금 들어요.',
  '스프링 2R + 무릎 사이 미니볼 조이며 브릿지 홀드 & 햄스트링 컬 6회':
    '골반을 들고 판을 조금 밀었다가 당긴 뒤 등을 내려요.',
  '싱글 레그 브릿지(한 다리 천장 뻗기) 상태에서 캐리지 인/아웃 컨트롤':
    '골반을 든 동안에도 판이 한쪽으로 밀리지 않는지 확인해요.',
  '매트 바닥에 두 발을 두고 롤다운 바를 손으로 잡은 채 기본 브릿지 진행':
    '강사와 바와 안전 스트랩을 확인해요. 두 발로 바를 지지해요.',
  '타워 바에 양발 걸고 브릿지 업/다운 분절 + 니 벤드 6회':
    '강사가 바를 받친 채 골반을 들었다 내리는 구간을 확인해요.',
  '한 발은 바 지지, 반대 발은 천장 뻗어 싱글 레그 숄더 브릿지 연결':
    '양발로 바를 계속 받치며 무릎을 접을 때도 목이 눌리지 않는지 살펴요.',
  '머리 내려놓고(Head Down) 다리 테이블탑에서 암 프레스 & 암 써클 진행':
    '머리를 받치고 팔만 움직여요.',
  '상체 컬업 + 테이블탑에서 헌드레드 50카운트 + 45도 다리 뻗어 50카운트':
    '무릎을 접어 올린 채 가슴을 조금 들고 팔을 작게 흔들어요.',
  '코디네이션(Coordination: 뻗기-오픈/클로즈-무릎 접기-상체 하강) 6회 추가':
    '다리를 뻗어도 허리와 목이 편안한 범위를 찾아요.',
  '양손을 가슴 앞에 포개고 짧은 각도(30도) 하프 롤백 진행': '강사와 박스와 발 고정부터 확인해요.',
  '다웰 바(Dowel Bar)를 들고 라운드백 6회 + 플랫백 6회 + 트위스트 6회':
    '등을 말거나 길게 펴고 기울이는 자세를 나눠 연습해요.',
  '어라운드 더 월드(Around the World) 및 트리(Tree) 스트레칭 연결':
    '가슴을 돌려도 양쪽 엉덩이가 박스에 남는지 살펴요.',
  '머리 내려놓고 다리 각도를 천장 쪽(75도)으로 높여 하복부 안정화 집중':
    '한쪽 무릎을 접고 다리를 번갈아 뻗어요.',
  '싱글 레그 → 더블 레그 → 시저스 → 로워 리프트 → 크리스크로스 각 8회':
    '한 다리와 두 다리 뻗기, 시저스, 다리 내리기와 회전을 이어요.',
  '발목 또는 손에 써클링/토닝볼을 들고 정지 카운트(2초 홀드) 추가':
    '다음 동작으로 바뀔 때도 목이 눌리지 않는지 살펴요.',
  '스프링 1B 세팅 후 양반다리(Seated) 또는 로우 닐링에서 진행':
    '스트랩을 잡고 무릎과 골반을 지지할 위치를 확인해요.',
  '스프링 1R + 톨 닐링 체스트 익스팬션 8회 + 스파인 트위스트 좌/우 각 8회':
    '무릎을 대고 가슴을 편 뒤 천천히 몸통을 돌려요.',
  '한 손에 두 스트랩을 모아 잡고 닐링 보우 앤 애로우(Bow & Arrow) 로테이션 연결':
    '팔을 모을 때도 몸이 앞으로 쏠리지 않는지 확인해요.',
  '양반다리(Cross-legged)로 앉아 짧은 레버리지로 암 프레스 진행':
    '앉아서 어깨가 들리지 않는 만큼만 줄을 당겨요.',
  '1B 스프링에서 백 로잉 6회 + 써브 어 트레이 8회 + 더 쉐이브 8회':
    '앞뒤 로잉을 나눠 연습한 뒤 앞쪽으로 팔을 뻗어요.',
  '1R 스프링으로 올려 로잉 인투 더 스턴(Into the Sternum) 풀 시퀀스 완성':
    '팔의 방향이 바뀌어도 줄을 놓치지 않도록 속도를 맞춰요.',
  '한 발을 앞에 둔 런지 스탠스(Split Stance)에서 안정적으로 진행':
    '두 발로 바닥을 딛고 손잡이를 가볍게 잡아요.',
  '필라테스 V 스탠스에서 체스트 프레스 8회 + 복싱 트위스트 10회 + 살루트 8회':
    '팔을 앞으로 밀었다가 한 팔씩 번갈아 내밀어요.',
  '까치발(Relevé) 밸런스 유지한 상태에서 전체 암 시리즈 진행':
    '팔꿈치를 펴도 가슴이 앞으로 밀리지 않는지 봐요.',
  '양손을 풋바에 얹고 상체 안정성을 확보한 상태에서 스쿠터 진행':
    '양손으로 고정된 풋바를 짚고 판을 조금 밀어요.',
  '양손 골반 또는 가슴 앞 기도 손(Hands in Prayer)에서 스쿠터 10회 + 펄스 10회 + 풀 런지 연결':
    '스쿠터에서 런지로 넘어갈 때 발을 놓을 자리를 확인해요.',
  '양손에 토닝볼을 들고 팔 동작(바이셉스/로우) 결합 또는 무스프링/1B 경량 제어':
    '발을 바꾸기 전에 판부터 멈춰요.',
  '스프링 1R에서 직립(Standing Straight Legs) 사이드 스플릿으로 안전하게 진행':
    '강사의 도움을 받아 두 발을 지지할 위치를 확인해요.',
  '스케이터 스쿼트 자세 유지 + 사이드 스플릿 10회 + 캐리지 펄스 10회 (좌/우 교대)':
    '무릎을 조금 굽혀 스케이터 자세에서 다리를 벌렸다 모아요.',
  '스프링 1Y(경량)로 변경 후 내전근 어덕션 스플릿 + 암 레이즈 결합':
    '판을 당겨 올 때 두 발에 실린 무게가 바뀌는지 살펴요.',
  '스프링 높게(2R) 걸고 양손 핸들 잡은 상태에서 천천히 스텝업 진행':
    '강사가 고정한 손잡이를 잡고 앞발을 시트에 둬요.',
  '양손 골반 짚고 포워드 런지 8회 + 탑에서 마운틴 클라이머 펌핑 12회 (좌/우)':
    '런지로 올라와 뒷발로 페달을 작게 눌러요.',
  '고잉 업 사이드(Going Up Side / 측면 런지) 및 아라베스크 밸런스 연결':
    '앞발의 지지를 잃지 않고 내려올 수 있는 범위를 찾아요.',
  '무릎을 캐리지에 내려놓은 니 스트레치(Knee Stretch Round/Flat) 및 닐링 플랭크로 진행':
    '강사와 풋바와 어깨 받침을 확인하고 양손과 발을 지지해요.',
  '스프링 1R 1B에서 롱 스트레치 6회 + 업 스트레치 6회 + 엘리펀트 8회':
    '롱 스트레치와 엘리펀트를 나누어 익혀요.',
  '스프링 1R로 낮추고 한 다리 든 싱글 레그 롱 스트레치 & 니즈 오프(Knees Off) 호버링 10회':
    '무릎을 대고 움직이는 단계에서는 허리가 갑자기 처지지 않는지 살펴요.',
  '체어 시트에 팔꿈치를 대고 포암 플랭크 홀드 & 페달 푸시 진행':
    '강사와 손을 짚을 곳을 정하고 페달을 지지해요.',
  '스프링 1R 1B에서 더블 레그 파이크 풀업 8회': '두 발로 페달을 받치며 골반을 들어요.',
  '오블리크 트위스트 파이크(Twist Pull-Up) 및 싱글 레그 파이크 연결':
    '돌아오는 동안 팔에 체중이 쏠리지 않는지 봐요.',
  '낮은 가동범위로 상부 흉추만 살짝 신전(Baby Swan)하며 후면 삼각근 자극 집중':
    '롱박스에 엎드려 가슴을 길게 뻗어요.',
  '풀링 스트랩 I (차렷 당기기) 6회 + 풀링 스트랩 II (T자 수평 당기기) 6회':
    '팔을 몸 옆으로 당긴 뒤 어깨 높이로 벌려 당겨요.',
  '상단 신전 홀드 상태에서 삼두근 킥백(Tricep Press) 8회 + 브레스트 스트로크 연결':
    '가슴을 들어도 허리만 꺾이지 않는지 살펴요.',
  '양손을 이마 아래 포개어 두고 중립 척추(Flat Back)까지만 올라오기':
    '강사와 다리를 지지할 가로대와 곡면에 기댈 곳을 정해요.',
  '풀 레인지 바렐 스완 익스텐션 + 암 오픈 서클 8회': '가슴을 천천히 들며 팔을 옆으로 벌려요.',
  '탑에서 흉추 로테이션(Thoracic Twist Left/Right) 결합':
    '팔을 돌려도 발이 흔들리지 않는 범위를 확인해요.',
  '꼬리뼈 고정 상태에서 프로그(Frogs) & 로워 앤 리프트(Lower & Lift) 위주 진행':
    '강사가 발을 지지한 뒤 스트랩을 한 발씩 걸어요.',
  '프로그 8회 + 양방향 레그써클 각 6회 + 오프닝(Openings) + 피터팬 스트레치':
    '프로그와 원 그리기를 먼저 연습하고 좌우 다리를 바꿔 뻗어요.',
  '헤드레스트 내린 후 숏스파인 마사지(Short Spine Massage) 분절 5회 연결':
    '골반을 드는 구간은 머리 받침을 내리고 강사의 보조를 받아요.',
  '무릎을 살짝 구부린 프로그 프레스와 작은 레그 써클로 진행':
    '강사와 두 발에 걸린 스프링을 확인해요.',
  '스트레이트 레그 로워/리프트 8회 + 써클 8회 + 시저스 워킹(Walking)':
    '누워서 두 다리를 내렸다 올리고 원을 그려요.',
  '사이드 라잉(Side-Lying) 자세로 돌아누워 싱글 레그 킥 & 데자뷔 연결':
    '다리를 번갈아 움직일 때도 골반이 흔들리지 않는지 봐요.',
  '캐리지 옆으로 두 다리를 내리고 걸터앉아(Seated Side) 편안하게 측굴 진행':
    '앉아서 한 손을 풋바에 대고 옆으로 조금 기울여요.',
  'Z-Sit 머메이드 측굴 4회 + 양손 풋바 잡고 고양이 등/소 등 스완 스트레칭 (좌/우)':
    '머메이드에서 두 손으로 풋바를 잡은 뒤 등을 말고 펴요.',
  '닐링 머메이드(Kneeling Mermaid) 및 사이드 밴드 코어 컨트롤 연결':
    '팔을 바꿔도 양쪽 엉덩이에 고르게 체중이 실리는지 확인해요.',
  '무릎을 살짝 구부린 상태에서 편안하게 상체 이완 롤다운 3회':
    '서서 몸이 흔들리지 않는 만큼만 고개를 끄덕여요.',
  '스탠딩 롤다운 3회 + 양팔 만세 서클 호흡 3회로 50분 수업 클로징':
    '등을 천천히 말아 내려갔다 올라오며 두 팔로 원을 그려요.',
  '롤다운 후 매트 플랭크 워킹(Walk-out to Plank) 2회 연결 후 롤업':
    '일어설 때 숨이 끊기거나 어지럽지 않은지 확인해요.',
  '스프링 1R(보조 장력)에서 작은 범위로 캣 스트레치처럼 당기기':
    '무릎과 손을 고르게 받치고 판을 짧게 움직여요.',
  '스프링 1B에서 센터 니 인 10회 + 좌/우 오블리크 니 인 각 8회':
    '무릎을 몸 쪽으로 당긴 뒤 방향을 나눠 연습해요.',
  '스프링 1Y(초경량) 또는 무릎을 1cm 띄운 호버링 상태에서 진행':
    '팔로 지지한 채 골반과 가슴의 방향을 따로 살펴요.',
  '스프링 1B에서 무릎을 구부린 클램쉘(Clamshell) 및 짧은 레그 프레스 진행':
    '옆으로 누워 위쪽 발에 걸린 스트랩 위치를 확인해요.',
  '스프링 1R에서 프론트/백 스윕 8회 + 업/다운 8회 + 레그 써클 8회 (좌/우)':
    '위쪽 다리만 앞뒤로 움직였다가 작은 원을 그려요.',
  '스프링 1R 1B + 바이시클(Bicycle) 및 45도 사선 펄스 12회 추가':
    '다리 방향을 바꿔도 골반이 앞뒤로 흔들리지 않는지 살펴요.',
  '두 발 패럴렐(Parallel) 10회 + 미니볼 스퀴즈 호흡에만 집중': '두 발을 나란히 두고 풋바를 밀어요.',
  '패럴렐 → 필라테스 V → 와이드 세컨드 → 카프레이즈 후 펠빅 리프트 연결':
    '발 위치를 바꿔 풋워크를 하고 판을 멈춰요. 머리 받침을 내린 뒤 브리지로 넘어가요.',
  '한 다리 테이블탑 싱글 레그 풋워크 8회 + 싱글 레그 브릿지 마칭 추가':
    '발 위치가 달라져도 두 무릎이 발과 같은 방향인지 살펴요.',
  '두 발을 매트에 지지한 시티드 푸쉬스루(Seated Push-Through) C-커브만 진행':
    '강사가 바와 안전 장치를 확인할 때까지 시작하지 마세요.',
  '수파인 롤업 → 상단에서 흉추 신전 오픈 → 분절 롤다운 6회':
    '강사가 바를 잡은 상태에서 윗몸을 일으켰다가 등을 말아 내려와요.',
  '두 다리를 45도로 함께 띄우는 풀 티저(Full Teaser) + 암 프레스 5회':
    '티저로 이어지는 구간은 강사 시범에서 손과 바의 위치를 먼저 살펴요.',
  '양손을 풋바에 짚고 무릎을 매트에 대는 닐링 런지 스트레치로 진행':
    '두 손으로 고정된 풋바를 짚고 앞발을 디뎌요.',
  '스탠딩 런지 10회 + 바텀 홀드 뒷다리 스케이팅 8회 (좌/우 교대)':
    '런지로 내려갔다가 앞발로 바닥을 눌러 돌아와요.',
  '양손 가슴 앞 합장 노핸즈 런지 + 싱글 레그 아라베스크 프레스 8회':
    '손을 계속 짚은 채 뒷다리를 뒤로 뻗을 때 골반이 기우는지 살펴요.',
  '아래쪽 손으로 바렐을 가볍게 지지하며 짧은 가동범위로 사이드 리프트 8회':
    '먼저 미니볼 없이 옆으로 기대는 위치를 확인해요.',
  '양손 미니볼 파지 사이드 밴드 10회 + 상단 흉추 로테이션 6회 (좌/우)':
    '두 손으로 미니볼을 잡고 옆으로 기울여요.',
  '양팔을 귀 옆으로 길게 뻗어 긴 지렛대(Long Lever) 홀드 5초 추가':
    '스완으로 넘어가기 전에 몸을 받치는 곳을 강사와 다시 확인해요.',
  '양무릎 사이에 엉덩이를 내려놓는 로우 닐링(Low Kneeling) 자세에서 진행':
    '팔꿈치를 옆구리에 두고 스트랩을 조금만 당겨요.',
  '톨 닐링(Tall Kneeling) 체스트 익스팬션 10회 + 트라이셉스 프레스 12회':
    '무릎을 대고 가슴을 편 채 팔꿈치를 펴요.',
  '상체를 45도 앞으로 숙인 힌지 자세에서 버터플라이 암 써클 연결':
    '로잉으로 이어질 때도 손목이 꺾이지 않는지 살펴요.',
  '두 무릎을 바닥에 대고 페달 프레스 다운(Press Down) 8회로 코어 인지':
    '손과 발을 놓을 위치를 확인하고 강사의 도움을 받아요.',
  '플랭크 홀드 10초 + 파이크 업/다운 8회 연속 진행':
    '플랭크에서 두 발로 페달을 받치며 골반을 들어 파이크로 이어요.',
  '한 다리를 뒤로 뻗어 올린 싱글 레그 체어 파이크(Single Leg Pike) 좌/우 5회':
    '내려올 때도 양발이 페달에서 떨어지지 않는지 확인해요.',
  '머리를 헤드레스트에 내린 상태에서 암 프레스 + 싱글 레그 토 탭(Toe Tap)':
    '머리를 받치고 팔과 다리를 따로 움직여요.',
  '컬업 유지 + 코디네이션(Coordination) 오픈/클로즈 + 크리스크로스 8회':
    '가슴을 조금 들고 팔과 다리를 뻗었다가 모아요.',
  '두 다리 45도 로우(Lower) & 리프트(Lift) + 트라이셉스 비트(Beats) 추가':
    '회전할 때도 골반이 한쪽으로 밀리지 않는지 살펴요.',
  '스프링 높이를 낮추고 무릎을 구부린 프로그(Frog) 동작만 안정적으로 진행':
    '두 발 고리를 확인하고 두 무릎을 접어요.',
  '프로그 10회 → 레그 써클 양방향 8회 → 워킹(Walking) 교차 10회':
    '프로그와 다리 원 그리기 뒤에 양쪽 다리를 번갈아 움직여요.',
  '브릿지 자세로 골반을 들어 올린 채 레그 스프링 에어플레인 & 바이시클 연결':
    '시저스에서 두 줄이 겹치지 않는 범위를 살펴요.',
  '써클링 없이 양발 골반 너비 브릿지 홀드 + 작은 캐리지 프레스 8회':
    '매직서클의 패드가 닿는 위치를 먼저 확인해요.',
  '써클링 펄스 10회 + 브릿지 상태 캐리지 인/아웃 8회':
    '머리 받침을 내리고 브리지 자세에서 판을 조금 밀었다 당겨요.',
  '원 레그(Single Leg) 브릿지 프레스 + 상단 뒤꿈치 업/다운 8회 추가':
    '판이 돌아올 때도 골반 높이가 갑자기 달라지지 않는지 봐요.',
  '두 발을 매트에 둔 채 펠빅 컬(Pelvic Curl) & 체스트 리프트 8회':
    '머리를 두고 숨을 내쉬며 갈비뼈 움직임을 살펴요.',
  '체스트 리프트 위드 로테이션(Chest Lift with Rotation) + 헌드레드 프렙':
    '가슴을 들고 돌리는 구간과 헌드레드 준비 자세를 나눠 익혀요.',
  '더블 레그 스트레치(Double Leg Stretch) + 롤업(Roll-Up) 6회 연속 연결':
    '다리를 뻗을 때도 목과 허리가 편안한 범위를 찾아요.',
  '양손을 풋바에 안정적으로 짚고 짧은 가동범위로 고관절 스트레치만 진행':
    '양손을 짚고 뒷무릎을 받칠 위치를 확인해요.',
  '닐링 이브스 런지 스트레치 + 앞다리 신전 러너스 스트레치 (좌/우 90초)':
    '이브스 런지에서 앞다리를 천천히 펴며 허벅지 뒤를 늘려요.',
  '한 팔을 천장으로 들어 올려 측면 굴곡(Side Bend)까지 결합한 3차원 스트레치':
    '양쪽에서 골반이 같은 방향을 향하는지 살펴요.',
  '미니볼 공기압을 60%로 부드럽게 조절해 가볍게 안는 감각부터 익혀요.':
    '강사와 공이 닿는 자리부터 확인해요.',
  '양무릎 안쪽에 미니볼을 30% 탄력으로 안아 8~10회 일정한 내전 압력을 유지하며 진행해요.':
    '공이 움직이지 않을 만큼만 가볍게 지지해요.',
  '양무릎 사이나 천골 뒤에 미니볼을 끼워 8~10회 일정한 내전 압력을 유지하며 진행해요.':
    '공이 움직이지 않을 만큼만 가볍게 지지해요.',
  '양발목 사이에 미니볼을 가볍게 감싸 8~10회 일정한 내전 압력을 유지하며 진행해요.':
    '공이 움직이지 않을 만큼만 가볍게 지지해요.',
  '각 반복 정점에서 미니볼을 3회 미세하게 조이는 내전 펄스를 추가해요.':
    '돌아올 때 공이 한쪽으로 밀리는지 살펴요.',
  '써클링 압박 강도를 30% 가볍게 유지해 정렬 감각만 먼저 챙겨요.':
    '먼저 링의 패드가 닿을 위치를 확인해요.',
  '내쉬는 구간마다 써클링을 부드럽게 압박하며 8~10회 컨트롤해요.':
    '두 패드에 고르게 닿는지 보며 천천히 움직여요.',
  '써클링 압박을 50% 유지한 채 동작 끝 지점에서 2초 등척성 홀드를 더해요.':
    '돌아올 때도 링이 한쪽으로 기울지 않는지 확인해요.',
  '3펄스 대신 부드러운 2펄스로 짧게 호흡하며 정렬을 지켜요.':
    '먼저 기본 동작이 끊기지 않는지 살펴요.',
  '정점 2cm 범위에서 3회 제어 펄스 후 천천히 시작 자세로 복귀해요.':
    '지지한 자세에서 작게 움직여도 되는 구간을 강사와 정해요.',
  '마지막 8회차에 연속 8펄스를 더해 강렬한 근지구력 피니시로 마무리해요.':
    '반동이 생기기 전에 멈추고 처음 자세로 천천히 돌아와요.',
  '반대쪽 발뒤꿈치만 살짝 띄우는 킥스탠드 지지로 편측 감각부터 익혀요.':
    '두 다리를 받치고 골반이 나란한지 봐요.',
  '한 다리를 테이블탑으로 유지하며 좌우 각각 8회 균형 있게 컨트롤해요.':
    '한 다리를 움직일 때 반대쪽 지지가 달라지는지 확인해요.',
  '띄운 다리를 천장으로 길게 뻗어 긴 지렛대 항회전 코어 부하까지 끌어올려요.':
    '지지하는 쪽을 바꿀 때도 같은 속도로 움직일 수 있는지 봐요.',
  '정점 홀드 시간을 3초(1호흡)로 설정해 정렬 흔들림이 없는지 점검해요.':
    '강사와 안정적으로 머물 곳을 먼저 정해요.',
  '정점에서 5초(2호흡) 등척성 유지 후 느리게 복귀하는 패턴을 6회 반복해요.':
    '잠깐 멈춘 동안에도 숨이 자연스럽게 이어지는지 봐요.',
  '정점 5초 홀드 중 팔·발목 미세 움직임을 더해 심부 안정화 지구력을 극대화해요.':
    '돌아올 때 힘을 갑자기 풀지 않고 같은 속도를 유지해요.',
  '지지면을 최대한 넓히고 호흡과 시작 자세 정렬만 5회 집중 연습해요.':
    '처음 자세에서 몸을 받치는 곳부터 확인해요.',
  '축소된 지렛대(무릎 굽힘 또는 보조 스프링)로 8회 흔들림 없이 완성해요.':
    '처음 움직이는 방향만 천천히 살펴요.',
  '정렬이 완벽히 안정되면 본 동작(원자 아키타입)으로 자연스럽게 단계를 올려요.':
    '호흡과 균형을 유지할 수 있는지 강사와 확인해요.',
  '이동 범위를 절반으로 줄여 가벼운 스프링의 흔들림 제어 감각부터 익혀요.':
    '강사와 장력을 맞추고 당김을 확인해요.',
  '1B (라이트 코어 제어) 경량 세팅에서 3초 느린 템포로 8회 정밀하게 컨트롤해요.':
    '기구가 움직이기 시작하는 구간부터 천천히 살펴요.',
  '1 Medium 경량 세팅에서 3초 느린 템포로 8회 정밀하게 컨트롤해요.':
    '기구가 움직이기 시작하는 구간부터 천천히 살펴요.',
  '1R 경량 세팅에서 3초 느린 템포로 8회 정밀하게 컨트롤해요.':
    '기구가 움직이기 시작하는 구간부터 천천히 살펴요.',
  '1 Medium (라이트 제어) 경량 세팅에서 3초 느린 템포로 8회 정밀하게 컨트롤해요.':
    '기구가 움직이기 시작하는 구간부터 천천히 살펴요.',
  '1B 경량 세팅에서 3초 느린 템포로 8회 정밀하게 컨트롤해요.':
    '기구가 움직이기 시작하는 구간부터 천천히 살펴요.',
  '1R 1B 경량 세팅에서 3초 느린 템포로 8회 정밀하게 컨트롤해요.':
    '기구가 움직이기 시작하는 구간부터 천천히 살펴요.',
  '끝 지점에서 캐리지·페달을 2초 완전히 정지시켜 심부 안정화근을 극대화해요.':
    '돌아올 때 기구가 덜컹거리지 않는 범위를 찾아요.',
  '가장 부드러운 라이트 루프밴드로 무릎 정렬 피드백만 가볍게 느껴요.':
    '밴드를 걸기 전에 위치와 방향부터 확인해요.',
  '미디엄 루프밴드를 걸고 엉덩이 바깥 텐션을 끝까지 유지하며 10회 진행해요.':
    '밴드가 말리거나 한쪽으로 밀리지 않는지 살펴요.',
  '매 반복 정점에서 무릎을 바깥으로 2회 밀어내는 외전 펄스를 추가해요.':
    '밴드가 당기는 방향에 끌려가지 않고 천천히 돌아와요.',
  '회전 각도를 15~20도 작게 유지해 골반이 따라 돌지 않는 분리 감각부터 익혀요.':
    '무게가 실리는 곳과 회전 방향을 먼저 살펴요.',
  '기본 동작 끝에 좌우 교대 흉추 회전을 결합해 8~10회 유려하게 연결해요.':
    '지지한 곳이 밀리지 않는 정도로 가슴이 돌아가는지 확인해요.',
  '회전 정점에서 2초 숨을 더 내쉬며 복사근 깊은 수축을 유지한 뒤 복귀해요.':
    '돌아오는 방향에서도 균형이 유지되는지 살펴요.',
  '반대쪽 손끝을 갈비뼈 옆에 대고 몸통이 돌아가지 않는지 촉각으로 확인하며 진행해요.':
    '어느 손으로 무엇을 잡을지 강사와 먼저 확인해요.',
  '좌우 각각 8~10회 정면 축을 흔들림 없이 유지하며 컨트롤해요.':
    '한 팔이 움직일 때 몸통이 딸려가지 않는지 봐요.',
  '반대쪽 팔을 앞으로 길게 뻗어 고정한 채 진행해 항회전 코어 부하를 끌어올려요.':
    '팔을 바꿀 때도 양쪽 어깨가 기울지 않는지 살펴요.',
  '가동 범위를 줄이거나 보조 지지(핸들·스트랩·무릎 굴곡)로 안전하게 시작하세요.':
    '기구가 멈춘 상태에서 강사와 몸을 받치는 위치부터 확인해요.',
  '정점 홀드 카운트를 늘리거나 한 손/한 다리 협응 변형은 강사가 숙련도 확인 후 적용하세요.':
    '다음 단계로 넘어가기 전에 강사와 지지와 돌아오는 길을 확인해요.',

  // 자세 점검
  '복부 심부 수축 대신 목 앞쪽을 당기거나 어깨에 불필요한 힘이 들어감':
    '목과 어깨에 먼저 힘이 들어가요.',
  '턱과 쇄골 사이 주먹 하나 공간을 유지하고 날숨에 갈비뼈를 골반 방향으로 부드럽게 말아주세요.':
    '어깨를 편하게 내리고 턱을 가슴 쪽으로 누르지 않아요.',
  '호흡을 참으며 움직여 허리가 뜨거나 고관절 앞쪽만 뻐근해짐':
    '숨을 참을 때 허리가 뜨거나 다리 앞이 당겨요.',
  '동작의 가장 힘든 구간에서 길게 내쉬며 아랫배를 등 쪽으로 납작하게 연결하세요.':
    '멈춰서 숨을 고르고 움직이는 폭을 줄여요.',
  '지지하는 무릎이 안쪽으로 모이거나 지지측 골반이 옆으로 빠짐':
    '지지하는 무릎과 골반이 옆으로 밀려요.',
  '지지 발의 삼각 지점을 고르게 누르고 무릎이 두 번째 발가락 방향을 향하게 잠가주세요.':
    '발바닥을 고르게 누르고 무릎이 발과 같은 방향을 보는지 확인해요.',
  '하체 움직임 중 상체가 흔들리거나 허리가 과도하게 젖혀짐': '다리를 움직일 때 허리가 젖혀져요.',
  '갈비뼈를 골반 위에 반듯하게 정렬하고 날숨에 복횡근을 연결한 채 움직이세요.':
    '갈비뼈와 골반 사이를 길게 유지할 수 있는 범위를 찾아요.',
  '다리를 끝까지 펼 때 무릎을 튕기듯 과신전하거나 발목이 바깥으로 꺾임':
    '무릎을 끝까지 튕기거나 발목이 옆으로 꺾여요.',
  '무릎을 1% 부드럽게 남기고 엄지·새끼발볼·뒤꿈치 삼각 지점을 고르게 밀어내세요.':
    '무릎을 뒤로 밀지 말고 두 발의 어느 쪽에 힘이 쏠리는지 확인해요.',
  '돌아올 때 스프링에 끌려오며 꼬리뼈가 캐리지에서 말려 올라감': '돌아올 때 꼬리뼈가 들려요.',
  '천골을 바닥에 무겁게 둔 채 고관절 앞주름이 접히는 느낌으로 천천히 제어 복귀하세요.':
    '돌아오는 속도를 낮추고 골반이 따라 움직이는지 살펴요.',
  '흉추를 길게 펴지 않고 고개를 뒤로 젖히거나 하부 요추만 과도하게 꺾음':
    '윗등보다 목이나 허리만 꺾여요.',
  '배꼽을 바닥에서 살짝 띄워 허리를 보호한 뒤 쇄골을 넓히며 윗등부터 들어 올리세요.':
    '정수리를 길게 뻗으며 가슴을 열어요. 불편하면 멈춰요.',
  '팔과 어깨에 힘이 들어가 승모근이 귀 쪽으로 으쓱 올라감':
    '팔을 움직일 때 어깨가 귀 쪽으로 올라가요.',
  '날개뼈를 등 뒤 허리 주머니 쪽으로 부드럽게 끌어내려 목 옆선을 길게 비워두세요.':
    '팔을 덜 뻗고 목 옆이 편안한지 살펴요.',
  '둔근 대신 허리(요추 기립근)를 과하게 꺾어 갈비뼈가 천장으로 들림':
    '허리가 꺾이고 갈비뼈가 들려요.',
  '갈비뼈 아랫단과 치골 사이를 가볍게 잠근 채 좌골을 무릎 뒤쪽으로 길게 보내세요.':
    '골반을 조금 낮추고 엉덩이와 발에 힘이 고르게 실리는지 확인해요.',
  '올라가는 동안 양무릎이 바깥으로 벌어지거나 목 뒤에 체중이 쏠림':
    '무릎이 벌어지거나 목이 눌려요.',
  '무릎 사이에 주먹 하나 너비를 유지하고 체중은 날개뼈 하단선까지만 실어주세요.':
    '목이 눌리면 바로 멈춰요. 두 무릎이 발과 나란한지 확인해요.',
  '당기거나 밀 때 어깨가 귀 쪽으로 으쓱 올라가 상부승모근이 과긴장됨':
    '당기거나 밀 때 어깨가 올라가요.',
  '움직임 전 겨드랑이 아래 광배근·전거근을 먼저 연결하고 쇄골을 좌우로 넓게 유지하세요.':
    '팔이 움직일 때도 귀와 어깨 사이에 여유를 둬요.',
  '팔을 뻗을 때 흉곽이 앞으로 들리거나 손목이 뒤로 꺾임':
    '팔을 뻗을 때 갈비뼈가 들리거나 손목이 꺾여요.',
  '손등과 전완을 평평한 일직선으로 맞추고 날숨에 갈비뼈 아랫단을 부드럽게 닫아주세요.':
    '갈비뼈가 들리기 전까지만 뻗어요. 손목이 편안한지 살펴요.',
  '흉추 대신 골반이 함께 따라 돌아가며 회전 효과가 분산됨': '가슴을 돌릴 때 골반이 따라 돌아가요.',
  '양쪽 좌골이나 골반뼈를 50:50 정면으로 고정한 뒤 갈비뼈만 나선형으로 돌려주세요.':
    '골반을 두고 가슴만 돌릴 수 있는 범위를 찾아요.',
  '몸통은 멈춘 채 팔만 과도하게 뒤로 넘겨 어깨 앞쪽이 눌림': '팔만 뒤로 넘어가 어깨가 눌려요.',
  '팔은 가슴뼈 앞에 프레임처럼 고정하고 흉골과 시선이 함께 회전하는 범위만 움직이세요.':
    '팔이 가슴보다 먼저 뒤로 가지 않게 범위를 줄여요.',
  '몸통이 앞뒤로 비틀어지거나 아래쪽 옆구리가 바닥·기구에 힘없이 주저앉음':
    '몸이 앞뒤로 기울거나 아래쪽 옆구리가 처져요.',
  '두 골반과 어깨를 유리벽 사이에 세우듯 수직으로 쌓고 아래 옆구리에 작은 공간을 띄우세요.':
    '기댄 곳에 힘이 고르게 실리는지 보고 옆구리를 길게 펴요.',
  '어깨가 귀 쪽으로 솟아 목 옆선이 짧아지고 호흡이 얕아짐': '어깨가 올라가며 숨이 짧아져요.',
  '팔을 길게 뻗어 견갑을 낮춘 채 위쪽 갈비뼈 사이로 깊게 호흡을 채워 넣으세요.':
    '잠깐 멈춰 어깨 힘을 풀고 숨을 편하게 쉬어요.',
  '다리를 내릴 때 갈비뼈가 들리고 허리가 바닥에서 과도하게 뜸':
    '다리를 내리면 갈비뼈가 들리고 허리가 떠요.',
  '날숨에 복횡근을 단단히 닫아 허리가 중립을 유지하는 각도까지만 다리를 내리세요.':
    '허리가 뜨기 전까지 다리 높이를 조절해요.',
  '다리를 천장으로 올릴 때 꼬리뼈가 말려 올라가며 스트랩 텐션이 풀림':
    '다리를 올릴 때 꼬리뼈가 들리고 줄이 느슨해져요.',
  '천골을 닻처럼 무겁게 눌러 고정하고 발뒤꿈치로 스트랩을 끝까지 밀어내세요.':
    '골반이 움직이기 전에 멈추고 강사와 줄의 길이를 확인해요.',
  '날개뼈 사이가 푹 꺼지며 손목·상부승모근에 체중이 집중됨': '어깨 사이가 내려앉고 손목이 눌려요.',
  '손바닥 전체로 지지면을 밀어 겨드랑이 아래 전거근을 단단히 채워 세워주세요.':
    '체중을 내려놓고 강사와 손이나 팔을 받칠 위치를 다시 확인해요.',
  '버티는 도중 아랫배 힘이 풀려 허리가 아래로 처지거나 고개가 떨어짐':
    '허리나 고개가 아래로 처져요.',
  '배꼽을 등 쪽으로 끌어올리고 정수리부터 뒤꿈치까지 하나의 사선 축을 유지하세요.':
    '몸을 길게 유지하기 힘들면 멈춰서 쉬어요.',
  '미니볼을 지나치게 세게 눌러 고관절 앞쪽이나 어깨까지 긴장이 번짐':
    '공을 세게 눌러 어깨나 고관절까지 뻣뻣해져요.',
  '공이 계란처럼 터지지 않을 30% 부드러운 압력만 유지하며 길게 호흡하세요.':
    '공이 빠지지 않을 만큼만 힘을 남겨요.',
  '써클링을 쥔 손목이 꺾이거나 무릎 관절 뼈에 패드가 직접 닿음':
    '링을 지지한 곳이 눌리거나 꺾여요.',
  '손바닥 밑동이나 허벅지 근육 부위에 패드를 정확히 대고 부드럽게 압박하세요.':
    '힘을 풀고 패드가 닿는 자리를 강사와 다시 확인해요.',
  '펄스 속도가 빨라지며 반동으로 관절을 흔들고 코어 고정이 풀림':
    '반복할수록 움직임이 빨라지고 반동이 생겨요.',
  '움직임 폭을 2cm 이내로 작게 유지하고 근육 수축으로만 정교하게 밀어내세요.':
    '잠깐 멈췄다가 자세가 흐트러지지 않을 만큼만 움직여요.',
  '한 다리를 띄우는 순간 반대쪽 골반이 툭 떨어지거나 몸통이 회전함':
    '한 다리를 들자 골반이 처지거나 몸이 돌아가요.',
  '양쪽 골반뼈(ASIS) 위에 물컵을 올려둔 듯 수평 높이를 끝까지 지켜주세요.':
    '다리를 다시 지지하고 어느 쪽으로 무게가 쏠렸는지 확인해요.',
  '5초 버티는 동안 숨을 참아 얼굴과 어깨에 과도한 힘이 몰림': '잠시 멈출 때 숨도 함께 참아요.',
  '스- 하고 가는 숨을 끝까지 내쉬며 흉곽을 닫아 복부 깊숙한 지지력에 집중하세요.':
    '편하게 숨이 이어질 때까지만 머물러요.',
  '가벼운 스프링에서 속도가 빨라지며 캐리지나 페달이 스토퍼에 쿵 부딪힘':
    '움직이는 판이나 페달이 갑자기 멈춰요.',
  '끝 지점 2cm 앞에서 아랫배 힘으로 부드럽게 브레이크를 걸어 무음으로 전환하세요.':
    '끝까지 가기 전에 속도를 줄이고 강사와 장력을 확인해요.',
  '밴드 장력에 져서 무릎이 안쪽으로 말리거나 발 바깥 날이 들림':
    '밴드가 당기면 무릎이 모이거나 발 한쪽이 떠요.',
  '엄지발볼을 바닥·풋바에 단단히 붙인 채 허벅지 바깥으로 밴드를 고르게 밀어내세요.':
    '무릎과 발의 방향을 확인해요. 밴드에 끌려가면 멈춰요.',
  '흉추 회전 시 골반이 함께 따라 돌아가 허리에 비틀림이 집중됨':
    '회전할 때 허리와 골반이 한쪽으로 쏠려요.',
  '양쪽 골반뼈와 무릎 정면을 닻처럼 고정한 상태에서 갈비뼈 윗부분만 돌려주세요.':
    '회전하는 폭을 줄이고 양쪽 지지가 유지되는지 확인해요.',
  '한 팔을 당길 때 어깨가 뒤로 빠지며 상체가 한쪽으로 회전함':
    '한쪽 팔을 당기면 몸통까지 돌아가요.',
  '양쪽 쇄골과 골반이 정면 벽을 그대로 마주 보게 고정한 채 팔만 움직이세요.':
    '팔이 움직이는 동안 어깨와 골반이 어느 쪽을 향하는지 봐요.',
  '호흡을 참거나 반동을 써서 시작과 복귀 속도가 불균형해짐':
    '숨이 끊기거나 돌아올 때 반동이 생겨요.',
  '내쉬는 숨과 움직임 시작을 맞추고 돌아오는 편심성 구간을 3초 일정한 속도로 제어하세요.':
    '호흡을 이어 가며 속도가 갑자기 빨라지는 구간을 살펴요.',
  '목표 부위 대신 목·손목·허리 주변이 먼저 긴장해 정렬 축이 흔들림':
    '목이나 손목, 허리에 힘이 몰려요.',
  '정수리부터 꼬리뼈까지 중심축을 길게 세우고 지지면 압력을 고르게 분산해 주세요.':
    '멈추고 강사와 몸을 지지할 자리부터 다시 확인해요.',
  '가동 범위를 넓히려다 허리 중립이 깨지며 갈비뼈가 들리거나 등이 둥글게 말림':
    '크게 움직이면 허리가 꺾이거나 등이 말려요.',
  '가동 폭을 20% 줄이고 날숨에 갈비뼈 아랫단과 골반 사이 중립 기둥을 먼저 고정하세요.':
    '범위를 줄이고 갈비뼈와 골반의 위치가 달라지는지 살펴요.',
  '목과 상부승모근에 불필요한 힘이 들어가 어깨가 귀 쪽으로 올라옴':
    '목에 힘이 들어가 어깨가 올라가요.',
  '쇄골을 좌우로 넓게 펼치고 겨드랑이 아래 전거근·광배근을 부드럽게 끌어내리세요.':
    '어깨가 귀 쪽으로 밀리기 전까지만 움직여요.',

  // 동작별 안내
  '무거운 스프링(1R)에서는 바깥쪽 중둔근 힘으로 밀어내고, 가벼운 스프링(1Y)에서는 안쪽 내전근 힘으로 끌어당깁니다.':
    '다리를 벌릴 때 판이 당기는 방향과 다시 모을 때의 차이를 느껴 봐요.',
  '리포머와 달리 캐딜락 레그 스프링은 좌우가 독립되어 있어 양다리 대칭 밸런스를 잡기에 최고입니다.':
    '캐딜락 다리 스프링은 왼쪽과 오른쪽이 따로 움직여요. 두 발 높이와 움직이는 속도를 살펴요.',
  '인버전 금기 및 견관절 전방 불안정 시 팔 뒤 깍지 범위 축소':
    '거꾸로 서는 자세에 제한이 있거나 어깨가 불안정하다면 이 동작을 피하세요.',
  '손목·팔꿈치·경추 부담 시 매트에 골반을 내린 싱글 스트레이트 레그 스트레치로 대체':
    '손목이나 팔꿈치, 목으로 체중을 받치기 어렵다면 이 동작은 건너뛰세요.',
  '어깨 충돌 증후군 시 팔을 어깨선 아래 범위에서만 스윕':
    '어깨가 아프거나 팔이 걸리면 멈추고 강사와 범위를 확인해요.',
  '고난도 레그스프링 동작 · 경추 부담 시 테이블 위 수평 프로그/서클로 대체':
    '목이 불편하면 골반을 드는 구간을 피하세요. 강사가 다리 스프링을 직접 확인하고 보조해요.',
  '요추 과부하 방지를 위해 하복부 수축을 끝까지 유지':
    '허리가 꺾이지 않도록 배에 가볍게 힘을 주고 끝까지 숨을 이어 가요.',
  '굽은 등·거북목 회원의 본운동 전 호흡 워밍업으로 최적':
    '준비 운동으로 가슴과 윗등을 움직일 때 호흡이 어떻게 달라지는지 살펴요.',
  '무릎 회전 부담이 있으면 사선 폭을 좁히고 스탠딩 스플릿 런지로 대체하세요.':
    '무릎을 돌릴 때 불편하면 멈추고 강사와 무릎과 발의 방향을 확인해요.',
  '날숨마다 링을 1cm 더 안으로 조여 골반저근과 아랫배 연결을 깊게 느껴요.':
    '내쉬며 링을 가볍게 눌러요. 양쪽에 고르게 힘이 실리는지 봐요.',
  '내쉬는 숨과 동시에 골반저근을 끌어올리며 양쪽 허벅지가 같은 힘으로 조여요.':
    '내쉬며 허벅지 안쪽에 고르게 힘이 들어오는지 확인해요.',
  '허벅지 안쪽이 서로 스치며 골반저근이 위로 끌어올려지는 중심선을 느껴요.':
    '두 다리를 모을 때 허벅지 안쪽에 힘이 느껴지는지 살펴요.',
  '양발 때보다 가벼운 1R 1B 세팅에서 좌우 근력 차이를 섬세하게 체크해요.':
    '강사와 스프링을 맞춘 뒤 한 발씩 밀 때 양쪽의 차이를 느껴 봐요.',
  '발목·무릎 충격에 민감하면 1R 1Y로 장력을 낮추고 점프 높이보다 부드러운 착지에 집중하세요.':
    '발목이나 무릎에 충격이 느껴지면 점프를 멈추고 강사와 보드와 스프링을 다시 확인해요.',
  '스프링을 1R로 낮춰 무릎 충격은 줄이고 코어·둔근 제어 비중을 높여요.':
    '강사와 스프링을 맞추고 무릎이 발과 같은 방향으로 움직이는지 살펴요.',
  '경추 압박감이 있거나 햄스트링이 매우 짧으면 숏스파인 또는 레그 로우어로 대체하세요.':
    '목이 눌리거나 허벅지 뒤가 심하게 당기면 멈추고 강사의 도움을 받아요.',
  '반대쪽 날개뼈가 캐리지에서 떨어지기 직전까지만 기울여 흉추 고정력을 지켜요.':
    '반대쪽 날개뼈가 움직이는 판에서 떨어지기 전까지만 기울여요.',
  '캐리지가 움직이지 않게 고중량 스프링(2R 1B)을 걸고 풋스트랩에 발목을 단단히 걸어요.':
    '강사와 스프링, 박스와 발 고정을 확인해요. 스프링을 걸어도 판은 움직일 수 있어요.',
  '손목이 불편하면 풋바에 패드를 얹거나 1R 1B로 장력을 올려 복부 보조를 더하세요.':
    '손목이 불편하면 멈추고 강사와 풋바 높이와 스프링을 확인해요.',
  '요추가 아래로 처지면 1R 1B로 스프링 보조를 높이고 이동 폭을 절반으로 줄이세요.':
    '허리가 처지면 멈춰요. 강사와 스프링과 판의 이동 범위를 다시 정해요.',
  '균형이 흔들리면 풋바에 양손을 가볍게 얹거나 1R 1B로 스프링을 높여 캐리지 안정감을 더하세요.':
    '중심이 흔들리면 양손으로 고정된 풋바를 짚고 강사의 도움을 받아요.',
  '처음 진입할 때는 곤돌라 폴을 잡고 1R로 시작해 균형이 잡히면 1B로 낮추세요.':
    '강사와 스프링과 지지대를 먼저 확인해요. 균형을 잡는 동안에는 지지대를 놓지 마세요.',
  '내쉬는 숨에 골반저근과 허벅지 안쪽을 지퍼처럼 끌어올리며 캐리지를 닫아와요.':
    '내쉬며 양쪽 허벅지 안쪽을 써서 판을 천천히 당겨 와요.',
  '경추 불편감이 있으면 엉덩이를 띄우지 않는 레그 스프링 프로그로 대체하세요.':
    '목이 불편하면 골반을 드는 동작은 피하고 강사에게 알려요.',
  '페달을 누르는 순간 허벅지 안쪽과 골반저근이 위로 끌어올려지는 반작용을 느껴요.':
    '페달을 누를 때 허벅지 안쪽과 골반의 움직임을 살펴요.',
  '어깨가 불안정하면 페달 대신 고정 시트 위에 손을 얹는 인클라인 사이드 플랭크로 대체하세요.':
    '어깨가 흔들리면 페달에 체중을 싣지 말고 강사에게 알려요.',
  '아크 곡선이 아래쪽 갈비뼈를 부드럽게 받쳐 주어 깊고 안전한 측굴 스트레치가 돼요.':
    '아래쪽 갈비뼈를 곡면에 기대고 옆으로 기울여요. 불편하지 않은 범위까지만 움직여요.',
  '경추 불편감이 있으면 롤오버 대신 스파인 코렉터 레그 서클로 대체하세요.':
    '목이 불편하면 롤오버를 피하고 강사에게 알려요.',
  '경추 불편감이 있으면 생략하고 숏스파인 또는 레그 로우어로 대체하세요.':
    '목이 불편하다면 골반을 들거나 다리를 머리 위로 넘기지 마세요.',
  '무릎 회전이 불편하면 정면 스탠딩 런지 또는 스쿠터로 바로 대체하세요.':
    '무릎을 돌릴 때 불편하면 바로 멈춰요. 발과 무릎이 같은 방향인지 강사와 살펴요.',
  '무릎이나 요추에 불편감이 있으면 로킹 대신 롱박스 풀링 스트랩이나 스위밍으로 대체하세요.':
    '무릎이나 허리가 불편하면 흔들어 구르는 동작은 피하세요.',
  '햄스트링 경련이 나면 스프링을 2R 1B로 올려 캐리지 고정 보조를 높이세요.':
    '허벅지 뒤에 쥐가 나면 멈추고 강사의 도움을 받아요. 스프링은 강사가 확인해요.',
  '캐리지를 2R 1B로 완전히 고정한 뒤 숏박스 정중앙에서 다리를 사선 45도로 띄워요.':
    '강사와 판과 숏박스가 고정됐는지 확인해요. 박스 한가운데 앉아 다리를 사선으로 뻗어요.',
  '내쉬며 골반저근과 허벅지 안쪽을 지퍼처럼 끌어올려 무릎을 부드럽게 모아와요.':
    '내쉬며 허벅지 안쪽으로 무릎을 천천히 모아요.',
  '목이 아니라 어깨 뒤쪽과 팔로 캐리지를 단단히 눌러 안전한 지지 축을 지켜요.':
    '어깨 뒤와 팔로 판을 받쳐요. 목이 눌리면 멈춰요.',
  '손목 부담이 있으면 1R 1B로 장력을 높여 보조를 더하거나 전완 지지 버전으로 진행하세요.':
    '손목이 불편하면 멈춰요. 강사와 팔을 지지하는 곳과 스프링을 확인해요.',
  '균형이 흔들리면 캐리지를 2R 이상으로 완전히 고정하고 곤돌라 폴을 잡고 진행하세요.':
    '균형이 흔들리면 판을 멈추고 강사의 도움을 받아요. 스프링만으로 판이 고정되지는 않아요.',
  '캐리지를 2R 1B로 고정한 뒤 한쪽 정강이와 발목 바깥쪽을 풋바 패드 위에 부드럽게 올려요.':
    '강사가 판과 풋바를 확인한 뒤 정강이와 발목 바깥쪽을 풋바 패드에 대요.',
  '호흡을 세 번 길게 내쉬며 발바닥부터 뒷허벅지까지 이어지는 후면 근막이 풀리는 것을 느껴 보세요.':
    '길게 내쉬며 발바닥과 허벅지 뒤쪽이 당기는 정도를 살펴요.',
  '가벼운 1R 스프링이 체공 시간을 넓혀 주므로 공중에서 허벅지 안쪽 힘으로 뒤꿈치를 두 번 선명히 맞댑니다.':
    '강사와 착지를 먼저 익혀요. 두 발이 보드에서 떨어진 동안 뒤꿈치를 가볍게 맞대요.',
  '미니볼을 안는 힘이 골반저근과 아랫배까지 자연스럽게 이어져 점프 중 허리 들뜸을 깔끔히 막아 줍니다.':
    '미니볼이 움직이지 않게 가볍게 지지하며 허리가 들리지 않는지 살펴요.',
  '단측 착지 부하가 크므로 처음에는 1B 또는 1R 가벼운 스프링에서 6~8회 짧은 세트로 끊어 진행합니다.':
    '한 발로 착지하기 전 강사와 스프링을 맞추고 두 발 착지부터 익혀요.',
  '내쉴 때는 숨을 참지 말고 블루베리를 살며시 들어 올리듯 골반저부터 배꼽 아래를 부드럽게 감싸 안아 주세요.':
    '숨을 참지 않고 내쉬며 아랫배가 부드럽게 움직이는지 느껴 봐요.',
  '코로 들쉬며 등 뒤·양옆 갈비뼈 360도 확장 → 입으로 부드럽게 내쉬며 골반저에서 아랫배로 감싸 올리기':
    '코로 들이쉬며 갈비뼈 옆과 등을 넓히고 입으로 편하게 내쉬어요.',
  '내쉬는 숨에 골반저와 아랫배를 먼저 연결한 뒤 커다란 나무를 포근히 감싸 안듯 양손 끝을 가슴 앞에서 마주 봅니다.':
    '내쉬며 팔로 큰 원을 그리듯 가슴 앞에서 두 손을 마주 보게 해요.',
  '충분히 무거운 2 Heavy 스프링 보조와 양손 핸들 지지를 활용해 흔들림 없는 안전한 수직 스텝업을 수행합니다.':
    '강사와 페달과 스프링을 확인하고 양손으로 고정된 손잡이를 짚은 채 올라와요.',
  '든든한 2R 1B 스프링 저항을 뒤꿈치 중심으로 밀어내어 하지 전체에 건강하고 균일한 축 방향 저항을 줍니다.':
    '강사와 스프링을 맞추고 양쪽 뒤꿈치로 고르게 밀어내요.',
  '든든한 1R 1B 스프링 보조와 높은 풋바 터치를 활용해 앞쪽 지지 정강이가 바닥과 거의 수직을 이루게 합니다.':
    '강사와 스프링을 맞춰요. 고정된 풋바를 짚고 앞다리 정강이가 어느 쪽으로 기우는지 봐요.',
  '다시 두 발을 함께 딛고 올라가 다음 반복을 이어 가면 과부하 없이 종아리와 아킬레스건 탄성을 탄탄히 길러 줍니다.':
    '다음 동작으로 넘어가기 전에 두 발로 바닥을 고르게 눌러요.',
  '다리를 다 편 상태에서 발목을 당겼다 밀며 발끝부터 등 전체까지 이어지는 후면 근막을 시원하게 열어 줍니다.':
    '강사 시범에서 발끝을 당겼다가 뻗을 때 종아리와 허벅지 뒤가 어떻게 움직이는지 살펴요.',
  '스프링이 당기는 방향이므로 내려갈 때 급히 끌려가지 않게 처음에는 1R 단일 스프링과 손 지지부터 시작합니다.':
    '강사와 스프링과 손을 짚을 위치부터 정해요. 내려올 때 당김에 끌리지 않도록 천천히 움직여요.',
  '오른쪽으로 돌아 나갈 때 왼쪽 좌골을 더 무겁게 눌러 주면 허리에서 겨드랑이까지 대각선 나선 근막이 시원하게 늘어납니다.':
    '오른쪽으로 돌 때 왼쪽 엉덩이를 지그시 눌러요. 왼쪽 옆구리가 길어지는지 느껴 봐요.',
  '억지로 바닥에 닿게 누르지 말고 손끝과 무릎 끝이 대각선 양쪽으로 길어지며 몸통 속 근막이 사선으로 풀리는 감각을 즐깁니다.':
    '바닥에 억지로 누르지 않고 손끝과 무릎을 서로 반대 방향으로 길게 뻗어요.',
  '내쉬며 발바닥으로 바닥을 밀어 올리는 탄성을 타고 팔과 가슴을 대각선 하늘로 활짝 열어 근막의 경쾌한 탄력을 깨웁니다.':
    '내쉬며 발바닥으로 바닥을 누르고 팔과 가슴을 사선 위로 열어요.',
  '딱딱하게 버티는 정적 스트레치 대신 호흡마다 밀고 당기며 고관절과 흉추 근막이 스스로 열리게 안내하세요.':
    '숨에 맞춰 부드럽게 밀었다 당기며 고관절과 가슴이 움직이는 방향을 살펴요.',
  '손목이나 무릎이 예민하면 무릎 아래 패드를 깔고 스프링을 2R로 높여 지지 보조력을 충분히 확보합니다.':
    '손목이나 무릎이 불편하면 멈추고 강사와 무릎 패드와 스프링을 확인해요.',
  '수직 상승 8회 후 제자리 러닝 페달링 16회를 이어가 하체 혈액 순환을 시원하게 끌어올립니다.':
    '페달을 눌러 올라온 다음 발을 번갈아 움직이는 구간으로 이어 가요.',
  '열린 정점에서 한 번 더 깊게 숨을 들이마셔 쇄골 아래 굳어 있던 가슴 근막을 안쪽에서부터 부풀려 늘려 줍니다.':
    '가슴을 열었을 때 편하게 들이쉬며 갈비뼈가 넓어지는지 살펴요.',

  // 교구별 안내
  '앞쪽 지지 다리의 무릎이 안쪽으로 무너지지 않도록 두 번째 발가락 라인과 일직선을 유지하세요.':
    '앞무릎이 두 번째 발가락과 같은 방향을 보는지 확인해요.',
  '후반 4분에는 양손을 풋바에 짚고 뒷다리를 길게 뻗어 아라베스크 펄스 10회로 연결합니다.':
    '두 손으로 고정된 풋바를 짚고 뒷다리를 길게 뻗어요. 허리가 꺾이기 전에 멈춰요.',
  '들쉬며 지지 다리 고관절 힌지 → 내쉬며 앞꿈치와 둔근 힘으로 캐리지 홈 복귀':
    '들이쉬며 앞쪽 고관절을 접고 내쉬며 천천히 판을 당겨 와요.',
  '허리 한 지점만 꺾지 말고 가슴뼈와 골반 앞면을 길게 열어 전신 우아한 활 모양을 만들어요.':
    '윗등과 골반 앞이 길어질 때 허리 한곳만 꺾이지 않는지 강사 시범에서 살펴요.',
  '들이마시며 퍼지 루프에 발목을 걸고 흉추를 길게 아치로 열어 전신 신전':
    '강사 시범에서 몸을 길게 편 구간에도 숨이 이어지는지 살펴요.',
  '매트 위에 무릎이나 발끝을 살짝 닿게 두어 체중을 필요한 만큼만 덜어 낸 채 상단 캐노피 바를 잡습니다.':
    '강사 시범에서 무릎이나 발끝이 매트에 닿고 양손이 상단 바를 잡는 위치를 살펴요.',
  '갈비뼈가 앞으로 벌어지지 않게 코어를 잠그고 팔꿈치는 편 상태에서 날개뼈만 3cm 끌어내려 목을 길게 뽑습니다.':
    '팔꿈치가 펴진 채 날개뼈가 움직이는지 봐요.',
  '여유가 되면 날개뼈 하강을 유지한 채 가슴뼈를 바 쪽으로 살짝 끌어올렸다가 천천히 내려옵니다.':
    '손과 팔꿈치의 위치를 유지한 채 어깨와 귀 사이가 달라지는 순간을 살펴요.',
  '들쉬며 어깨가 귀 쪽으로 부드럽게 이완 → 내쉬며 팔을 굽히기 전 날개뼈부터 끌어내리기':
    '강사가 숨을 내쉬며 날개뼈를 움직이는 구간만 살펴요.',
  '뒤통수 넓은 면에 넓은 밴드를 감싸 앞쪽 기둥이나 양손으로 부드러운 저항을 만든 채 곧게 앉습니다.':
    '전용 넥 스트레처를 쓴 강사 시범에서 뒤통수를 받치는 곳을 봐요.',
  '턱이 앞으로 마중 나가지 않도록 뒷목을 길게 세운 채 뒤통수로 밴드를 2cm 뒤로 지그시 밀어 줍니다.':
    '턱이 앞으로 나오거나 위로 들리지 않는지 살펴요.',
  '그 긴 목 정렬을 그대로 잠근 채 고관절에서 몸통을 살짝 뒤로 기울였다가 아랫배 힘으로 세워 옵니다.':
    '몸통을 기울일 때도 머리가 몸통과 나란한지 확인해요.',
  '들쉬며 뒤통수를 뒤로 길게 세우기 → 내쉬며 턱을 들지 않고 고관절에서 10도 뒤로 기울이기':
    '강사 시범에서 숨을 내쉴 때 머리와 몸통이 함께 기울어지는지 봐요.',
  '푸시스루 바 바로 아래 골반을 두고 누워 두 발바닥 아치로 바를 수직 천장 방향으로 반듯하게 밀어 올립니다.':
    '강사가 기요틴 타워의 슬라이드 바와 안전 스트랩을 확인해요. 발을 대기 전에 바가 지나는 위치를 살펴요.',
  '다리를 다 펴는 순간에도 꼬리뼈가 매트에서 들뜨지 않도록 배꼽과 천골을 바닥에 무겁게 뿌리내리세요.':
    '바가 기둥을 따라 움직일 때 골반이 매트에서 들리지 않는지 봐요.',
  '뒷허벅지가 길게 늘어나는 감각을 느끼며 발뒤꿈치를 천장으로 한 번 더 밀어 종아리까지 시원하게 이완합니다.':
    '두 발이 미끄러지지 않는 범위에서만 바의 움직임을 확인해요.',
  '하단 스프링 사용 시 반드시 안전 스트랩을 걸고 논슬립 양말을 착용해 발이 바에서 미끄러지지 않게 합니다.':
    '강사가 바의 높이와 스프링 연결, 안전 스트랩을 확인하고 직접 보조할 때만 연습해요.',
  '내쉬며 천골을 매트에 붙인 채 발아치로 바를 천장으로 수직 밀기 → 들쉬며 깊게 접어 복귀':
    '내쉬며 두 발로 바를 위로 밀고 들이쉬며 천천히 무릎을 접어요.',
  '상단 스프링이 걸린 바에 두 발볼을 올리고 양손으로도 발 옆 바를 함께 감싸 쥐어 안정된 고리를 만듭니다.':
    '먼저 강사와 타워의 종류와 바의 이동 방향을 확인해요. 바에 손과 발이 닿는 위치를 살펴요.',
  '머리와 어깨를 살짝 들어 시선을 무릎 사이에 두고 아랫배를 깊게 당기며 가능한 만큼만 무릎을 천장으로 폅니다.':
    '강사 시범에서 두 무릎 사이로 시선을 두고 다리를 펴는 구간을 살펴요.',
  '들쉬며 손과 발을 바에 함께 걸고 무릎 접기 → 내쉬며 아랫배를 당기며 두 무릎을 부드럽게 펴기':
    '강사 시범에서 무릎을 접을 때 들이쉬고 펼 때 내쉬는지 살펴요.',
  '매트에 발끝이나 무릎을 가볍게 닿게 둔 채 상단 캐노피 바를 잡고 골반 무게를 아래로 툭 내려놓아 허리 마디 사이를 늘립니다.':
    '강사 시범에서 손은 상단 바에, 발끝이나 무릎은 매트에 남아 있는지 살펴요.',
  '어깨는 귀에서 살짝 내린 기본 지지력을 지킨 채 골반만 물속에 떠 있듯 좌우 시계추와 부드러운 수평 원으로 흔들어 줍니다.':
    '어깨가 올라가지 않는 범위에서 골반이 양옆으로 조금씩 움직이는지 봐요.',
  '캐딜락 위에 서거나 무릎을 대고 상단 캐노피 바를 어깨너비보다 넓게 잡아 귀와 어깨가 붙지 않게 견갑을 먼저 고정합니다.':
    '강사 시범에서 상단 바를 잡은 두 손과 어깨의 위치부터 살펴요.',
  '발을 뒤쪽 기둥이나 트라피즈에 안정적으로 지지한 채 골반과 가슴을 부드럽게 앞으로 내밀어 종일 눌렸던 척추 사이를 늘립니다.':
    '발이 어디에 지지되어 있는지 보고, 골반과 가슴이 움직이는 방향을 확인해요.',
  '내려올 때는 갑자기 손을 놓지 않고 두 발이 매트 중앙에 완전히 닿은 것을 확인한 뒤 천천히 손을 풉니다.':
    '강사가 두 발을 다시 매트에 디딘 뒤 손을 놓는 순서를 살펴요.',
  '마시며 상단 바를 잡고 어깨를 살짝 끌어내려 날개뼈 지지 → 내쉬며 가슴을 앞으로 열어 몸 앞면 활 모양 신장':
    '강사 시범에서 가슴이 열릴 때도 숨이 끊기지 않는지 봐요.',

  // 추가 확인한 안내
  '페달을 밟아 내릴 때 상체가 뒤로 눕거나 앞으로 쏟아지지 않게 복부 코르셋을 조여주세요.':
    '페달을 밟을 때 몸이 앞뒤로 흔들리지 않게 엉덩이를 고르게 대고 앉아요.',
  '좌우 무릎 방향을 틀어 오블리크(Oblique) 니 인으로 연결하면 옆구리 자극이 배가됩니다.':
    '무릎을 좌우로 조금씩 돌려 당길 때 옆구리의 움직임을 살펴요.',
  '허리 주변을 감싸는 보이지 않는 코르셋 끈을 조이듯 복횡근을 먼저 수축한 뒤 움직임을 시작합니다.':
    '배에 가볍게 힘을 주고 숨이 이어지는지 확인한 뒤 시작해요.',
  '코로 갈비뼈 뒷면까지 들쉬기 → 입으로 내쉬며 복부 코르셋을 조이듯 체스트 리프트':
    '코로 들이쉬며 등 쪽 갈비뼈를 넓히고 내쉬며 가슴을 조금 들어요.',
  '신장이 작은 회원은 스텝박스 보조 또는 사다리 낮은 칸 활용':
    '키에 맞는 가로대와 발을 받칠 높이를 강사와 확인해요.',
  '공이 좌우로 구르지 않게 복횡근을 360도 코르셋처럼 단단히 조여주세요.':
    '공이 옆으로 구르지 않는 범위에서 배에 가볍게 힘을 줘요.',
  '어깨 전면이 뻐근하면 1B로 장력을 낮추고 스트랩보다 손잡이 끝을 여유 있게 잡으세요.':
    '어깨 앞이 불편하면 멈추고 강사와 손잡이 위치와 스프링을 확인해요.',
  '플로우보다 가벼운 1B 스프링으로 바꿔 팔을 양옆으로 길게 T자로 펼쳐요.':
    '강사와 스프링을 확인한 뒤 양팔을 T자로 벌려요.',
  '어깨 전면 불편감이 있으면 1B로 낮추고 원 반경을 좁혀 진행하세요.':
    '어깨 앞이 불편하면 원 그리기를 멈추고 강사와 팔을 움직일 범위를 정해요.',
  '손목이 안으로 꺾이면 1B로 장력을 낮추고 손잡이를 가볍게 감싸 쥐세요.':
    '손목이 안으로 꺾이면 멈추고 강사와 손잡이 잡는 법을 확인해요.',
  '어깨 전면이 뻐근하면 1Y로 낮추고 팔을 뻗는 높이를 가슴선 아래로 조절하세요.':
    '어깨가 뻐근하면 멈춰요. 강사와 팔을 뻗을 높이와 스프링을 확인해요.',
  '어깨 앞쪽이 불편하면 1Y로 가볍게 바꾸고 팔꿈치를 가슴 높이보다 살짝 낮추세요.':
    '어깨 앞이 불편하면 멈추고 팔꿈치 높이와 당김을 강사와 확인해요.',
  '어깨 충돌감이 있으면 1Y로 낮추고 사선 앞쪽 낮은 각도로 팔을 뻗으세요.':
    '어깨가 걸리면 팔 뻗기를 멈추고 강사와 방향과 범위를 다시 살펴요.',
  '어깨가 뻐근하면 1Y로 낮추고 어깨 높이까지만 수평 대각선으로 당기세요.':
    '어깨가 불편하면 당기기를 멈춰요. 강사와 팔을 올릴 높이를 맞춰요.',
  '가벼운 스프링(1B)에서 중심이 흔들리면 엉덩이를 뒤꿈치에 살짝 대고 시작하세요.':
    '중심이 흔들리면 판을 멈추고 강사의 도움을 받아요.',
  '가벼운 1B 스프링에서는 캐리지가 쉽게 미끄러지므로 올라서는 순간부터 내전근을 깨워요.':
    '판이 쉽게 움직일 수 있어요. 강사가 판을 잡은 뒤 발을 올려요.',
  '스트랩 텐션이 무거우면 1B 1Y로 낮춰 고관절 외측 피로를 줄이세요.':
    '스트랩이 다리를 세게 당기면 멈추고 강사와 장력을 맞춰요.',
  '1B 가벼운 스프링에서 복부·옆구리 힘으로 부드럽게 캐리지를 되돌려 와요.':
    '판이 갑자기 돌아오지 않게 배와 옆구리로 몸통을 지지해요.',
  '내려올 때도 스프링 장력을 끝까지 버티며 어깨 안정화근을 정교하게 사용해요.':
    '내려갈 때 줄에 끌려가지 않도록 팔이 올라가는 속도를 줄여요.',
  '종아리에 쥐가 날 것 같으면 가동 속도를 늦추고 1 Heavy + 1 Medium으로 줄이세요.':
    '종아리에 쥐가 날 것 같으면 바로 멈추고 강사에게 알려요.',
  '손목·어깨에 불편감이 있으면 스프링을 2 Heavy로 높여 보조를 늘리고 가동 범위를 줄이세요.':
    '손목이나 어깨가 불편하면 멈추고 강사와 지지 위치와 장력을 확인해요.',
  '햄스트링 경련이 나면 스프링을 2 Heavy로 높여 페달 안정성을 키우세요.':
    '허벅지 뒤에 쥐가 나면 멈추고 강사의 도움을 받아 페달에서 발을 내려요.',
  '어깨가 불편하면 1 Heavy + 1 Light로 보조를 높여 가벼운 범위로 진행하세요.':
    '어깨가 불편하면 멈추고 강사와 페달을 짚을 위치를 확인해요.',
  '사다리와 바렐 간격을 회원 다리 길이에 맞게 먼저 조정해 골반 지지가 안정되게 하세요.':
    '다리 길이에 맞춰 강사와 사다리와 바렐 간격부터 정해요. 골반을 받칠 위치를 확인해요.',
  '내려갈 때 상체가 앞뒤로 돌지 않게 순수한 측면 평면을 그대로 유지해요.':
    '옆으로 내려갈 때 몸통이 앞뒤로 돌아가지 않는지 살펴요.',
  '팔을 경쾌하게 펌핑하며 복부 코르셋이 호흡마다 더욱 단단해지는 감각을 느껴요.':
    '팔을 작게 위아래로 흔들 때도 편하게 호흡을 이어 가요.',
  '어깨가 불편하면 1Y로 낮추고 시티드 자세에서 안정적으로 진행하세요.':
    '어깨가 불편하면 멈추고 강사와 앉는 자세와 스프링을 확인해요.',
  '1B 가벼운 스프링에서 캐리지가 확 미끄러지지 않게 내전근으로 천천히 제동하며 열어요.':
    '판이 갑자기 밀려나지 않게 다리를 천천히 벌려요.',
  '바렐 곡선 너머로 갈비뼈가 과도하게 들리지 않게 복직근 편심성 장력을 끝까지 버텨요.':
    '바렐 곡면을 따라 몸을 기울여요. 갈비뼈가 들뜨기 전에 멈춰요.',
  '뒤쪽 무릎과 발목을 같은 높이로 들어 올려 엉덩이 바깥 중둔근의 강렬한 자극을 느껴요.':
    '뒤쪽 무릎과 발목을 나란히 들어요. 엉덩이 옆에 힘이 느껴지는지 살펴요.',
  '허리가 뒤로 젖혀지면 둔근을 가볍게 조이고 스프링을 1B로 낮춰 정렬부터 잡으세요.':
    '허리가 젖혀지면 멈추고 강사와 골반 위치와 스프링을 다시 확인해요.',
  '측면 장력에 몸이 기울면 1B로 낮추고 발 간격을 넓혀 지지 기반을 확보하세요.':
    '몸이 한쪽으로 끌리면 멈춰요. 강사와 발 간격과 당김을 확인해요.',
  '양손을 풋바에 짚고 1B 가벼운 장력에서 플랭크를 세워 아랫배에 강한 긴장을 걸어요.':
    '고정된 풋바에 양손을 짚고 배에 힘을 가볍게 준 채 플랭크 자세를 잡아요.',
  '1B 가벼운 스프링으로 팔꿈치를 옆구리 뒤로 당겨 대각선 등-둔근 사슬을 강하게 연결해요.':
    '팔꿈치를 몸 옆으로 당길 때 반대쪽 엉덩이가 기울지 않는지 확인해요.',
  '발뒤꿈치로 매트를 긁어오듯 당겨 복귀하며 후면 사슬의 강렬한 수축을 완성해요.':
    '발뒤꿈치로 매트를 누르며 천천히 발을 당겨 와요.',
  '1B 가벼운 장력을 타고 캐리지가 미끄러지면서 등 뒤와 흉추가 시원하게 열려요.':
    '판을 조금 움직이며 윗등과 가슴을 펴요.',
  '다리가 앞뒤로 움직일 때 상체가 앞뒤로 출렁이지 않게 아랫배와 옆구리 코르셋을 단단히 잠급니다.':
    '다리를 앞뒤로 움직일 때 몸통이 따라 흔들리지 않는 범위를 살펴요.',
  '공중에서 발을 앞으로 살짝 찼다가 원위치로 착지하면 중둔근 지구력 자극이 훨씬 선명해집니다.':
    '발을 앞으로 조금 뻗었다가 처음 디딘 자리에 부드럽게 착지해요.',
  '가벼운 1B 스프링을 뒤꿈치로 밀어내며 둔근 아랫선으로 탄력 있게 보드를 튕기듯 밀고 받아 냅니다.':
    '뒤꿈치로 보드를 밀고 돌아올 때는 무릎을 부드럽게 접어요.',
  '가벼운 1B 스프링 스트랩을 골반 옆으로 당기며 가슴 앞쪽을 시원하게 열고 정수리를 천장으로 세웁니다.':
    '스트랩을 골반 옆으로 당기며 가슴을 펴고 정수리를 위로 길게 뻗어요.',
  '이어서 두 발을 나란히 딛고 까치발로 올라갔다가 뒤꿈치를 바닥에 통 하고 가볍게 내려 건강한 수직 체중 자극을 전달합니다.':
    '두 발을 나란히 두고 뒤꿈치를 들었다가 천천히 바닥으로 내려요.',
  '1Y 스프링이 없는 기구에서는 1B 상태에서 스트랩 대신 위쪽 로프를 짧게 잡아 저항을 더 부드럽게 낮춥니다.':
    '기구마다 스프링 규격이 달라요. 줄을 임의로 짧게 잡지 말고 강사와 손잡이와 장력을 맞춰요.',
  '가벼운 1B 스프링은 기구 보조를 줄여 지지하는 바닥 다리 한쪽이 온전히 체중과 균형을 감당하게 만듭니다.':
    '바닥을 디딘 발로 체중을 받치고 판이 갑자기 움직이지 않는지 살펴요.',
  '롱박스 위에 엎드려 가벼운 1B 스프링 로프를 잡고 양팔을 비행기 날개처럼 옆으로 당겨 상부 흉추를 먼저 폅니다.':
    '롱박스에 엎드려 스트랩을 잡아요. 두 팔을 옆으로 당기며 윗등을 펴요.',
  '어깨 위쪽이 뻐근하면 스트랩 고리 대신 로프 쪽을 살짝 높게 잡거나 스프링을 1B로 낮춰 진행합니다.':
    '어깨가 뻐근하면 멈춰요. 강사와 줄 길이와 스프링을 확인해요.',
  '가벼운 1B 스프링에서 양손은 풋바, 두 발볼은 캐리지에 두고 무릎을 3cm 띄운 평평한 테이블 등을 세웁니다.':
    '두 손을 고정한 풋바에, 두 발볼은 판에 둬요. 등을 길게 유지하며 무릎을 살짝 들어요.',
  '고정 플랫폼 위에 앞발 전체를 단단히 딛고 뒷발 볼은 가벼운 1B 캐리지 위에 두어 모든 체중을 앞다리 엉덩이에 맡깁니다.':
    '앞발은 고정된 발판에, 뒷발볼은 움직이는 판에 두고 앞발로 체중을 받쳐요.',
  '가벼운 1B 스프링이라 스프링이 전혀 도와주지 않으므로 오직 아랫배 깊숙한 수축만으로 캐리지를 홈 가까이 붙잡아 둡니다.':
    '판이 쉽게 밀릴 수 있어요. 몸통을 지지하고 판이 움직이는 폭부터 살펴요.',
  '10cm만 천천히 열었다가 10cm 다시 감아 올리는 작은 구간에 집중할수록 복부 중심의 밀도가 놀랍게 높아집니다.':
    '판을 조금 밀었다가 천천히 당겨요. 허리가 처지지 않는 범위를 찾아요.',
  '양팔에 실리는 체중이 한쪽 손으로 쏠리지 않게 두 어깨 수평을 맞추면 허리 옆 잘록한 복사근에만 정확한 자극이 모입니다.':
    '양손에 체중을 나눠 싣고 어깨가 수평인지 확인해요. 양쪽 옆구리에 실리는 힘을 비교해요.',
  '스트랩 장력이 너무 강해 허리가 흔들리면 1Y 가장 가벼운 스프링이나 더 짧은 반원 범위로 조절합니다.':
    '줄에 끌려 허리가 흔들리면 멈추고 강사와 장력과 움직이는 범위를 확인해요.',
  '박스 위에 앉아 가벼운 1B 스트랩을 쥐고 나비가 날개를 펴듯 가슴을 위로 열었다가 앞으로 둥글게 감싸 안는 큰 원형 파동을 그립니다.':
    '박스에 앉아 스트랩을 잡고 가슴을 펴요. 앞으로 둥글게 팔을 모으며 큰 원을 그려요.',
  '돌아올 때는 윗등부터 허리, 꼬리뼈 순서로 척추를 하나씩 분절해 우물 안으로 내려가듯 깊고 매끄럽게 순환합니다.':
    '윗등부터 허리, 꼬리뼈 순서로 천천히 내려와요.',
  '무거운 스프링을 쓰면 큰 어깨 근육만 개입하므로 반드시 가장 가벼운 스프링(1Y 또는 1B 반 가동)으로 진행합니다.':
    '어깨가 올라가지 않고 팔을 움직일 수 있는 범위에서 강사와 스프링을 맞춰요.',
  '페달이 가벼워질수록 스프링 도움은 줄어들고 순수한 코어 힘만으로 몸을 공중에 띄우는 짜릿한 성취감을 줍니다.':
    '페달이 올라올 때 스프링이 움직임을 도와요. 강사와 함께 장력을 정하고 돌아올 때 속도를 살펴요.',
  '하단 스프링을 건 푸시스루 바에는 반드시 상단 안전 스트랩(Safety Strap)을 먼저 연결해 회원 얼굴 위로 내려오지 않게 잠급니다.':
    '하단 스프링을 쓸 때는 강사가 안전 스트랩을 먼저 연결해요. 강사가 바를 받쳐 주기 전에는 시작하지 마세요.',
  '양발등과 발바닥을 감싸 루프밴드를 걸고 테이블탑을 만들면, 한 다리를 뻗을 때 남아 있는 다리에도 강한 코어 고정 자극이 걸립니다.':
    '양발에 고리 밴드를 걸고 두 무릎을 접어 올려요. 한 다리를 뻗을 때 반대쪽 발이 끌려가지 않는지 살펴요.',
  '정점에서 발끝으로 천장에 천천히 동그라미를 양방향 5회씩 그려 발목 깊은 곳까지 시원하게 순환시킵니다.':
    '다리를 올린 채 발끝으로 양방향에 천천히 원을 그려요.',
  '딱딱한 고밀도 돌기형 롤러 대신 표면이 매끄럽고 탄력 있는 소프트 EVA 폼롤러를 사용해 척추 극돌기 압박을 피합니다.':
    '등에 닿는 곳이 눌리거나 불편하면 멈추고 강사와 롤러의 단단함과 위치를 확인해요.',
  '캐리지 위 발을 뒤로 밀고 들어올 때 바닥 쪽 무릎은 1mm도 앞뒤로 흔들리지 않아야 둔근에 정확히 들어갑니다.':
    '판을 밀었다 당기는 동안 바닥을 디딘 쪽 무릎이 앞뒤로 밀리지 않는지 봐요.',
  '정강이를 숄더레스트에 대고 인어공주(Z-Sit) 자세로 앉아 양쪽 엉덩이를 최대한 바닥에 무겁게 내려놓습니다.':
    '두 무릎을 옆으로 접어 앉아요. 정강이를 어깨 받침에 대고 양쪽 엉덩이에 고르게 힘을 실어요.',
  '좌우 원 크기를 대칭으로 맞춰 몸통 회전과 굴곡의 우아한 흐름을 만들어요.':
    '두 팔로 그리는 원의 크기를 맞추며 몸통을 돌리고 숙여요.',
  '회전해 앞으로 숙일 때 반대쪽 엉덩이 좌골이 매트에서 1mm도 들리지 않게 무겁게 눌러 둡니다.':
    '돌려 숙일 때 반대쪽 엉덩이가 매트에서 들리지 않는 범위를 찾아요.',
  '어깨와 턱관절 힘을 툭 풀고 내쉬는 숨마다 뒷목이 1cm 더 길어지는 고요한 이완을 선물합니다.':
    '편하게 내쉬며 턱과 어깨 힘을 풀고 목 뒤가 길어지는지 살펴요.',
  '들쉬며 발가락을 길게 펼치고 → 내쉬며 발가락을 움켜쥐지 않은 채 발바닥 아치를 5mm 끌어올리기':
    '들이쉬며 발가락을 펴고 내쉬며 발바닥 아치를 조금 들어요. 발가락은 오므리지 않아요.',
  '스트랩 다리를 길게 밀어 내려 둔근을 완전히 펼 때 반대 무릎을 90도로 당겨 오면서도 허리 중립 공간은 1mm도 변하지 않게 잡습니다.':
    '스트랩을 건 다리를 밀며 반대 무릎을 몸 쪽으로 당겨요. 허리가 뜨지 않는지 살펴요.',
  '캐리지를 밀어내며 골반을 부드럽게 낮추고 시선과 가슴을 정면 위로 열어 우아한 나선 아치를 그립니다.':
    '판을 밀며 골반을 조금 낮춰요. 몸통을 돌리며 가슴과 시선을 사선 위로 향해요.',
  '위쪽 발끝을 살짝 아래로 향하게 하고 뒤꿈치 뒷면이 벽에서 1mm도 떨어지지 않게 벽을 스치며 들어 올립니다.':
    '위쪽 발끝을 살짝 아래로 향하게 하고 뒤꿈치로 벽을 스치듯 다리를 들어요.',
  '캐딜락 앞에 서서 롤다운 바를 가슴 아래로 살짝 당겨 광배근을 켠 상태로 발레 바처럼 우아한 지지대를 만듭니다.':
    '강사가 바를 받친 상태로 가슴 아래까지 당겨요. 움직이는 바에 체중을 매달지 마세요.',
  '한 다리를 바렐 쿠션 위에 길게 올리고 마시며 포드브라 팔을 들어 올린 뒤 → 내쉬며 다리 쪽과 반대쪽으로 우아한 측굴':
    '한 다리를 바렐에 올리고 들이쉬며 팔을 들어요. 내쉬며 다리 쪽과 반대쪽으로 번갈아 기울여요.',
  '크고 화려한 원 대신 허리와 골반이 1mm도 흔들리지 않는 저녁 접시 크기의 작은 원으로 고관절 소켓 안을 부드럽게 마사지합니다.':
    '골반이 흔들리지 않는 만큼만 다리로 작은 원을 그려요.',
};

const halfHangId = 'crawled-cadillac-hanging-pullups';
const towerMonkey = 'specialty-cadillac-guillotine-tower-monkey-articulation-stretch';
const neckStretcher = 'specialty-cadillac-neck-stretcher-cervical-hinge-posture';
const observationOnly = new Set([
  'world-cadillac-cadillac-hanging-back-extension',
  'specialty-cadillac-cadillac-hanging-scapular-pullup-prep',
  'specialty-cadillac-spiral-wave-cadillac-hanging-pelvic-pendulum',
  'specialty-cadillac-classical-cadillac-trapeze-supported-hanging-back',
  towerMonkey,
  neckStretcher,
]);
const observationTitles: Readonly<Record<string, string>> = {
  'var-prep': '준비 관찰',
  'gentle-prep': '준비 관찰',
  'var-hold': '지지점 관찰',
  'eccentric-hold': '복귀 관찰',
  'var-pulse': '움직임 관찰',
  'micro-pulse': '움직임 관찰',
  'miniball-align': '도구 확인',
};
const halfHangTitles: Readonly<Record<string, string>> = {
  'var-rotation': '몸통 방향 살피기',
  'var-pulse': '골반 높이 살피기',
  'var-prep': '발목과 윗등 지지',
};

// The bundled import predates sourceReference and is the one catalog batch marked
// isCustom. Other user rows, remixes and edited titles are intentionally ignored.
function sourceTitle(item: SourceExercise, rootId: string, suffix?: string) {
  if (item.createdAt || item.isCustom) {
    if (!rootId.startsWith('crawled-') || item.createdAt !== '2026-11-12T00:00:00.000Z') return;
  }
  if (!Object.hasOwn(originals, rootId)) return;
  const [name, replacement = name] = originals[rootId];
  if (suffix === undefined) {
    if (item.tier === 'variation' || item.nameKo !== name) return;
    return replacement;
  }
  if (!Object.hasOwn(suffixes, suffix)) return;
  const [ending, short, kind] = suffixes[suffix];
  if (item.tier !== 'variation' || kind !== item.variationKind || item.nameKo !== name + ending)
    return;
  if (rootId === halfHangId) {
    if (!Object.hasOwn(halfHangTitles, suffix)) return;
    return replacement + ' · ' + halfHangTitles[suffix];
  }
  if (observationOnly.has(rootId) && Object.hasOwn(observationTitles, suffix))
    return replacement + ' · ' + observationTitles[suffix];
  return replacement + ' · ' + short;
}

function line(source: string): string {
  return Object.hasOwn(replacements, source) ? replacements[source] : source;
}

// https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-half-and-full-hanging/
const halfHangCues = [
  '강사 시범만 보세요. 두 발목은 각각 고리가 받치고 윗등은 매트에 닿아 있어요.',
  '두 팔을 몸 옆 매트에 내려놓은 자세를 살펴요.',
  '골반만 조금 떠 있는 하프 행잉을 봐요. 완전히 매달리거나 몸을 돌리지 마세요.',
];
const halfHangFirst = '퍼지 스트랩 길이가 좌우 동일한지, 벨크로가 완전히 잠겼는지 이중 점검';
const halfHangNext = '귀와 어깨가 가까워지는 패시브 매달림 대신 견갑 안정 유지';
const halfHangBreath = '들숨에 견갑 하강(Active Hang) 준비, 날숨에 흉골을 천장으로 끌어올리기';

function introduction(base: string): string {
  return `${base} 입문 단계 — 가동 범위를 70%로 줄이고 지지면을 넓혀 안정된 정렬부터 익혀요.`;
}

const observerCues = [
  '강사 시범에서 어떤 도구가 몸을 받치는지 먼저 살펴요.',
  '첫 자세에서 몸이 움직여도 지지하는 곳이 그대로인지 봐요.',
  '혼자 따라 하거나 시범에 없는 움직임을 더하지 마세요.',
];

function cuesFor(source: SourceExercise, rootId: string, halfHang: boolean) {
  const start = introduction(originals[rootId][0]);
  const summary = source.breathPattern + ' 리듬에 맞춰 흔들림 없이 제어해 주세요.';
  return source.cues.map((cue, index) => {
    const edited = line(cue);
    if (
      halfHang &&
      (cue === halfHangFirst || cue === halfHangNext || cue === summary || edited !== cue)
    ) {
      return halfHangCues[index] ?? cue;
    }
    if (
      source.tier === 'variation' &&
      observationOnly.has(rootId) &&
      (edited !== cue || cue === start)
    ) {
      return observerCues[index] ?? cue;
    }
    if (cue === start) return '움직이는 범위를 줄이고 균형이 유지되는지 살펴요.';
    if (cue === summary) return '돌아올 때도 숨을 참지 않고 천천히 이어 가요.';
    return edited;
  });
}

function reviewedLayers(source: SourceExercise, rootId: string, halfHang: boolean): ExerciseLayers {
  const [base] = originals[rootId];
  const { easy, standard, hard } = source.layers;
  if (halfHang) {
    return {
      easy: line(easy) !== easy ? '강사가 양쪽 발목 고리를 확인하는 과정을 봐요.' : easy,
      standard:
        line(standard) !== standard || standard === halfHangFirst
          ? '강사의 윗등과 두 팔이 매트에 닿는지 살펴요.'
          : standard,
      hard: line(hard) !== hard ? '골반을 조금 든 자세만 관찰해요. 직접 매달리지 마세요.' : hard,
    };
  }
  const breath = source.breathPattern;
  const intro =
    easy === introduction(base) ||
    easy ===
      `${base} 완화 단계 — 가동 범위를 70%로 낮추고 지지면을 넓혀 편안한 호흡 정렬부터 익힙니다.`;
  const regular =
    standard === `${base} 기본 수행 — ${breath} 리듬에 맞춰 좌우 균형 있게 8~10회 진행해요.` ||
    standard === `${base} 표준 수행 — ${breath} 리듬에 맞춰 8~10회 일정한 속도로 진행합니다.`;
  const advanced =
    hard ===
      `${base} 심화 컨트롤 — 정점 2초 홀드 또는 느린 4박자 복귀로 심부 안정화 자극을 높여요.` ||
    hard ===
      `${base} 심화 제어 — 정점 3초 등척성 유지와 4초 느린 편심성 복귀로 심부 지구력을 높입니다.`;
  if (observationOnly.has(rootId)) {
    return {
      easy: intro || line(easy) !== easy ? '강사 시범에서 처음 자세를 살펴요.' : easy,
      standard:
        regular || line(standard) !== standard ? '기구와 몸이 닿는 곳이 어디인지 봐요.' : standard,
      hard:
        advanced || line(hard) !== hard ? '강사가 기구에서 체중을 내려놓는 순서까지 살펴요.' : hard,
    };
  }
  const jump = rootId.includes('jumpboard');
  return {
    easy: intro
      ? jump
        ? '강사와 보드를 고정하고 발이 닿을 자리를 먼저 확인해요.'
        : '처음 자세에서 몸을 받치는 곳과 움직일 방향을 살펴요.'
      : line(easy),
    standard: regular ? movementBreath(source, rootId) : line(standard),
    hard: advanced
      ? jump
        ? '발이 보드에 닿을 때 무릎과 발이 같은 방향인지 살펴요.'
        : '처음 자세로 돌아올 때까지 균형과 호흡이 이어지는지 확인해요.'
      : line(hard),
  };
}

// Sources describe the equipment only. A machine's family in the search index
// is not proof that its accessories or spring settings are interchangeable.
// https://www.pilates.com/products/bodhi-suspension-system/
// https://www.pilates.com/products/studio-reformer-konnector
// https://www.pilates.com/products/corealign-physical-therapy-equipment
// https://s3.amazonaws.com/s3.pilates.com/resources/instructions/400-293_MOTR_setup_web.pdf
// https://s3.amazonaws.com/s3.pilates.com/resources/instructions/400-390_GuillotineTower.pdf
// https://contrology.pilates.com/products/contrology-standard-ped-o-pul
// https://www.pilates.com/products/centerline-foot-corrector
function mechanics(item: PilatesExercise, rootId: string) {
  if (rootId === halfHangId)
    return '발목 고리 두 개와 매트가 몸을 나눠 받쳐요. 하프 행잉에서는 윗등을 매트에 두고 두 팔을 몸 옆에 내려놓아요.';
  if (rootId.startsWith('specialty-cadillac-bodhi-'))
    return '보디 서스펜션은 서로 독립된 두 줄을 써요. 바닥을 딛는 위치와 몸을 기울이는 각도에 따라 줄에 실리는 무게가 달라져요.';
  if (rootId.startsWith('specialty-reformer-konnector-'))
    return '코넥터는 호환 리포머에 설치하는 단일 로프 장치예요. 한쪽 고리를 움직이면 다른 고리의 당김도 달라져요.';
  if (rootId.startsWith('specialty-reformer-corealign-'))
    return '코어얼라인은 발판 두 개가 따로 움직여요. 여기서는 리포머의 고정된 지지면과 움직이는 판 하나를 이용해요.';
  if (rootId.startsWith('specialty-mat-motr-'))
    return 'MOTR의 저항 장치에서 착안한 밴드 연습이에요. 밴드가 길게 늘어날수록 양끝을 당기는 힘이 커져요.';
  if (rootId.startsWith('specialty-cadillac-pedopull-'))
    return '페디풀은 세로 기둥과 손잡이가 달린 스프링을 써요. 손잡이가 위로 당겨질 때 팔이 따라 올라가는 속도를 살펴요.';
  if (rootId === towerMonkey)
    return '먼저 강사와 실제 타워와 바의 종류를 확인해요. 스프링을 연결한 위치에 따라 바가 당기는 방향이 달라져요.';
  if (rootId.startsWith('specialty-cadillac-guillotine-tower-'))
    return '기요틴 타워의 바는 기둥을 따라 위아래로 움직여요. 강사가 스프링 연결과 바의 이동 범위를 확인해요.';
  if (rootId.startsWith('specialty-chair-foot-corrector-'))
    return '풋 코렉터의 발 받침을 눌렀다가 놓을 때 발바닥이 닿는 곳과 받침이 올라오는 속도를 살펴요.';
  if (rootId.startsWith('specialty-mat-toe-exerciser-'))
    return '발가락을 벌리면 고리가 안으로 당겨요. 다시 모을 때는 고리가 갑자기 돌아오지 않게 해요.';
  if (rootId.startsWith('specialty-mat-bean-bag-'))
    return '막대에 줄을 감으면 줄 끝의 주머니가 올라와요. 내려갈 때는 주머니의 무게로 막대가 풀리는 속도를 살펴요.';
  if (rootId === neckStretcher)
    return '전용 기구를 쓴 강사 시범에서 뒤통수와 몸통의 위치만 살펴요. 목에 밴드를 임의로 연결하지 마세요.';
  if (rootId.includes('arm-chair-'))
    return '손잡이에 연결된 스프링은 늘어나는 방향에 저항해요. 팔이 다시 돌아올 때는 줄의 당김을 따라 천천히 움직여요.';
  if (rootId.includes('hanging'))
    return '강사 시범에서 손발과 기구가 닿는 곳을 확인해요. 지지하는 곳에 따라 몸무게가 실리는 방향이 달라져요.';
  switch (item.apparatus) {
    case 'reformer':
      if (item.box === 'short-box')
        return '박스와 발을 지지하는 곳부터 확인해요. 스프링을 걸어도 판이 움직일 수 있으므로 강사가 이동 범위를 확인해요.';
      if (rootId.includes('jumpboard'))
        return '보드를 밀면 판이 멀어지며 스프링이 늘어나요. 스프링이 판을 다시 당겨 오면 두 발이 닿을 위치를 살펴요.';
      if (item.blockCategory === 'bridging')
        return '골반을 들 때 판이 발 쪽에서 밀려나는지 봐요. 판이 멀어지면 스프링이 다시 시작 위치 쪽으로 당겨요.';
      return '판을 밀어 스프링이 늘어나는 동안에는 당김이 움직임에 저항해요. 돌아올 때는 같은 힘이 판을 당겨 오므로 속도를 살펴요.';
    case 'chair':
      return '페달을 아래로 누를 때 스프링이 위로 당겨요. 페달이 올라올 때는 이 힘이 움직임을 도우므로 속도를 조절해요.';
    case 'cadillac':
      if (rootId.includes('spread-eagle') || rootId.includes('barre-pole'))
        return '고정된 기둥을 손으로 짚고 발로 받쳐요. 몸을 기울이면 손과 발에 실리는 무게가 달라져요.';
      return '스프링은 연결한 쪽으로 당겨요. 그 힘이 움직임과 같은 방향이면 동작을 돕고 반대 방향이면 저항해요.';
    case 'barrel':
      return '바렐의 곡면에 기대는 곳에 따라 몸을 받치는 위치가 달라져요. 기울일 때와 돌아올 때 어디에 무게가 실리는지 봐요.';
    case 'mat':
      if (item.props.includes('magic-circle'))
        return '링을 누르면 탄성이 두 패드를 다시 벌려요. 돌아오는 힘을 느끼며 천천히 풀어요.';
      if (item.props.includes('mini-ball'))
        return '미니볼에 닿는 곳이 바뀌면 공이 밀리거나 굴러요. 힘을 더 주기 전에 공의 위치부터 확인해요.';
      if (item.props.includes('loop-band') || item.props.includes('theraband'))
        return '밴드를 늘릴수록 다시 짧아지려는 힘이 커져요. 돌아올 때는 밴드에 끌려가지 않도록 속도를 살펴요.';
      if (item.props.includes('foam-roller'))
        return '폼롤러는 닿는 곳이 좁고 옆으로 굴러요. 몸을 받치는 곳과 롤러가 움직이는 방향을 함께 봐요.';
      if (item.props.includes('sliders'))
        return '슬라이더가 바닥을 따라 움직여요. 몸을 지지하는 쪽과 미끄러지는 쪽에 실리는 무게를 비교해요.';
      if (rootId.includes('-wall-'))
        return '벽과 바닥에 몸을 대고 지지해요. 벽을 누르는 방향에 따라 바닥에 실리는 무게가 어떻게 바뀌는지 살펴요.';
      return '몸의 무게가 바닥에 닿은 곳으로 실려요. 팔다리나 몸통의 위치가 달라질 때 어느 쪽으로 무게가 옮겨 가는지 살펴요.';
  }
}

const observations: Record<PilatesExercise['blockCategory'], readonly [string, string]> = {
  warmup: ['움직이기 전 숨이 편한 자세 찾기', '들숨과 날숨에 따라 달라지는 움직임 살피기'],
  footwork: [
    '발바닥 어느 쪽에 힘이 실리는지 느끼기',
    '무릎이 발과 같은 방향으로 움직이는지 확인하기',
  ],
  bridging: [
    '골반을 들고 내릴 때 무게가 옮겨 가는 곳 느끼기',
    '윗등으로 지지하며 목이 눌리지 않는 범위 찾기',
  ],
  core: ['몸통이 흔들리지 않는 범위 찾기', '배에 힘이 들어가도 숨을 계속 쉬는 연습'],
  'upper-body': [
    '팔을 움직일 때 어깨와 가슴이 따라 움직이는지 살피기',
    '목과 어깨에 힘이 몰리지 않는 범위 찾기',
  ],
  'lower-body': [
    '다리가 움직일 때 골반의 기울기 확인하기',
    '움직이는 다리와 몸을 받치는 곳에 실리는 힘 구분하기',
  ],
  extension: [
    '가슴을 열 때 윗등이 움직이는지 살피기',
    '고개와 허리에만 힘이 몰리지 않는 범위 찾기',
  ],
  'feet-in-straps': [
    '발에 걸린 줄이 어느 쪽으로 당기는지 느끼기',
    '다리를 움직일 때 골반이 흔들리는 범위 확인하기',
  ],
  plank: ['몸을 지지할 때 무게가 한곳에 쏠리는지 살피기', '허리가 처지기 전에 돌아오는 연습'],
  cooldown: ['움직임을 줄이며 호흡이 편한 범위 찾기', '한 동작을 마치고 남은 긴장을 살피기'],
};

// Preserve concrete cues. Filter unsupported outcomes only in the catalog's
// generated benefit list, never in a teacher's precaution or free-form note.
const unsupportedBenefits = [
  /교정|치료|재활|처방|진단|통증|질환|질병|회복|증상|병원|의학|피로|예방|감압|견인|호전|디스크|급성|협착|손상|파열|염증|관절 충격|안전|부작용|부담|압박|긴장 완화|결림|시원|개운|뻣뻣함|해소/,
  /혈류|혈액|혈압|순환|산소|심박|폐활량|잔여|심폐|배출|골밀|골질|골감소|골형성|골다공|인대|근막|호르몬|산전|산후|출산|임신|임산부|이개|요실금|배뇨|신경계|전정|부교감|교감신경|자율신경|스트레스|생리|소화|부종|대사|해독|붓기|잔여|폐 하부|노폐물|림프/,
  /거북목|라운드 ?숄더|체형|살 빼|다이어트|칼로리|지방|군살|라인|슬림|슬리밍|리프팅|힙업|소멸|제거|불태|버너|폭격|조각|무중력|영향 없|방지|없[는이]|제로|무리 없|한계|보호|낙상/,
  /극대|최대|최고|극한|극적|압도|폭발|필수|정석|무조건|누구나|모든|가장|보장|완성|완전|완벽|직결|직접적|확실|즉각|즉시|급상승|최적|마법|강력|강렬|단숨|첫걸음|회복|전천후|우수|우아한|선물|배가|기적|칭찬|득점/,
  /초보|입문자|회원|최소화|효율|효과|마무리용|워밍업으로|피드백|아키타입|오리엔테이션|타깃|고유수용|정교한|점화|코르셋|깨우기|해방|리셋|전력|장점|%|[0-9]+(?:초|분|회|cm|도|세트|kg)/i,
];
function practicalBenefits(
  item: PilatesExercise,
  rootId: string,
  original: readonly string[],
): readonly string[] {
  if (rootId === halfHangId)
    return [
      '강사 시범에서 두 발목을 감싼 고리 살피기',
      '매트에 닿은 윗등과 살짝 들린 골반 구분하기',
    ];
  if (rootId.startsWith('specialty-cadillac-bodhi-'))
    return [
      '고정점과 손발에 이어진 줄의 방향 확인하기',
      '몸이 기울 때 바닥과 줄에 나뉘어 실리는 무게 살피기',
    ];
  if (rootId.startsWith('specialty-reformer-konnector-'))
    return ['한 줄에 이어진 고리 사이의 당김 느끼기', '한쪽이 움직일 때 반대쪽의 속도 살피기'];
  if (rootId.startsWith('specialty-reformer-corealign-'))
    return ['고정된 곳과 움직이는 판 구분하기', '판이 움직일 때 골반이 따라 기우는지 확인하기'];
  if (rootId.startsWith('specialty-mat-motr-'))
    return [
      '밴드를 당겼다 놓을 때 팔의 움직임 비교하기',
      '팔이 움직일 때 몸이 어느 쪽으로 기우는지 확인하기',
    ];
  if (rootId === neckStretcher)
    return ['강사가 사용하는 전용 기구 확인하기', '머리와 몸통이 함께 움직이는지 살피기'];
  if (rootId === towerMonkey)
    return ['강사 시범에서 바와 발의 위치 확인하기', '무릎을 접고 펼 때 바가 움직이는 방향 살피기'];
  if (observationOnly.has(rootId))
    return ['강사 시범에서 몸무게를 받치는 곳 구분하기', '지지를 유지하며 움직이는 순서 확인하기'];
  const prompts = observations[item.blockCategory];
  const keep = original.filter(
    (value) =>
      prompts.includes(value) ||
      (value.length <= 27 && !unsupportedBenefits.some((rule) => rule.test(value))),
  );
  if (keep.length >= 2) return keep;
  return [...new Set([...keep, ...prompts])].slice(0, 2);
}

function feedback(source: CommonFaultCorrection): CommonFaultCorrection {
  return { fault: line(source.fault), fixCue: line(source.fixCue) };
}

function anatomy(
  item: SourceExercise,
  rootId: string,
  original: ExerciseAnatomyInsight,
): ExerciseAnatomyInsight {
  const [first, second] = original.commonFaultsKo;
  return {
    ...original,
    springMechanicsKo: mechanics(item, rootId),
    benefitsKo: practicalBenefits(item, rootId, original.benefitsKo),
    commonFaultsKo:
      rootId === halfHangId
        ? [
            {
              fault: '일반 풀업과 혼동하기 쉬워요.',
              fixCue: '하프 행잉에서는 강사의 손이 몸 옆 매트에 놓여 있어요.',
            },
            {
              fault: '골반을 들면서 윗등까지 떼는 자세로 보일 수 있어요.',
              fixCue: '양쪽 발목은 고리가 받치고 윗등은 매트에 닿아 있는지 봐요.',
            },
          ]
        : observationOnly.has(rootId)
          ? [
              {
                fault: '준비 자세와 다음 동작을 혼동하기 쉬워요.',
                fixCue: '강사 시범에서 몸을 지지하는 곳부터 살펴요.',
              },
              {
                fault: '변형이 붙으면 지지할 위치도 달라질 수 있어요.',
                fixCue: '도구나 동작을 더하지 말고 강사가 보이는 구간만 관찰해요.',
              },
            ]
          : [feedback(first), feedback(second)],
  };
}

// Planning text is derived only from the original lower-level seed modules.
// The editor, loaded backups and exercise-theory bundles are not dependencies.
const planSources = new Map(
  [...ORIGINAL_MOVEMENTS, ...EXPANDED_MOVEMENTS].map((item) => [item.id, item]),
);
type PlanningText = readonly [
  name: string,
  setup: string,
  movement: string,
  finish: string,
  breath: string,
  caution: string,
  easy: string,
  hard: string,
];

// Three positions follow the reviewed demonstrations. Breathing is a teaching cue,
// not a test for whether the movement was performed correctly.
// https://www.merrithew.com/stott-pilates/warmup/en/principles/breathing
const classNotes: Readonly<Record<string, PlanningText>> = {
  'original-reformer-supine-breath': [
    '리포머에 누워 숨 쉬며 팔 들기',
    '양발을 받치고 등을 캐리지에 대요.',
    '스트랩 없이 두 팔로 작은 호를 그려요.',
    '등을 그대로 두고 팔을 몸 옆에 내려요.',
    '들이쉬며 팔을 들고 내쉬며 내려요.',
    '강사와 캐리지가 움직이지 않는지 먼저 확인해요. 팔을 들 때 등이 뜨면 팔을 낮춰요.',
    '팔을 몸 옆에 두고 숨만 쉬어요.',
    '팔이 올라갈 때와 내려올 때의 속도를 맞춰요.',
  ],
  'original-mat-rib-breath': [
    '매트에 누워 갈비뼈 호흡하기',
    '누워서 무릎을 세우고 두 발을 바닥에 놓아요.',
    '두 손으로 갈비뼈 양옆을 가볍게 감싸요.',
    '숨이 빠져나갈 때 두 손이 가까워지는지 느껴요.',
    '들이쉴 때 갈비뼈 양옆이 넓어지고 내쉴 때 모여요.',
    '숨을 크게 쉬려고 어깨가 올라가면 평소처럼 편하게 숨 쉬어요.',
    '손을 내려놓고 등이 바닥에 닿는 느낌을 살펴요.',
    '갈비뼈 양쪽이 같은 속도로 움직이는지 느껴요.',
  ],
  'original-cadillac-table-breath': [
    '캐딜락에 누워 등으로 숨 느끼기',
    '스프링을 쓰지 않고 테이블 가운데에 누워요.',
    '숨이 들어올 때 등이 넓게 닿는지 느껴요.',
    '턱을 편하게 두고 갈비뼈가 모이게 둬요.',
    '등 쪽으로 들이쉬고 양옆 갈비뼈가 모이도록 내쉬어요.',
    '움직이는 바가 몸에 닿지 않게 강사와 확인해요. 등으로 테이블을 세게 누르지 않아요.',
    '두 팔을 편하게 내리고 평소처럼 숨 쉬어요.',
    '어깨를 편 채 등 양쪽이 테이블에 닿는 느낌을 비교해요.',
  ],
  'original-chair-seated-breath': [
    '체어에 앉아 호흡하기',
    '체어에 앉아 두 발을 바닥에 붙여요.',
    '어깨는 편하게 두고 옆구리가 넓어지는지 느껴요.',
    '갈비뼈가 다시 모일 때까지 천천히 숨을 내보내요.',
    '등과 옆구리로 들이쉬고 갈비뼈가 모이도록 내쉬어요.',
    '체어가 움직이지 않는지 확인해요. 발은 페달에 올리지 않아요.',
    '발바닥이 편하게 닿도록 앉은 자리를 조정해요.',
    '팔을 조금 벌렸다 모으며 어깨가 올라가지 않는지 봐요.',
  ],
  'original-barrel-standing-breath': [
    '바렐 앞에 서서 호흡하기',
    '두 발로 바닥을 딛고 고정된 가로대에 손을 얹어요.',
    '어깨를 편 채 등과 옆구리로 숨을 쉬어요.',
    '숨을 내보낼 때도 발바닥을 고르게 딛어요.',
    '들이쉬며 옆구리를 넓히고 내쉬며 손에 힘을 빼요.',
    '강사가 짚어 준 곳을 가볍게 잡아요. 숨을 들이쉴 때 바렐에 기대지 않아요.',
    '두 손을 편하게 놓을 수 있는 높이를 찾아요.',
    '호흡이 바뀌어도 두 발에 실리는 무게를 고르게 유지해요.',
  ],
  'original-reformer-parallel-footwork': [
    '리포머 양발 나란히 풋워크',
    '누워서 풋바에 양발을 나란히 놓아요.',
    '두 발로 고르게 밀며 무릎을 펴요.',
    '무릎을 접으며 캐리지를 조용히 멈춰요.',
    '발로 밀 때 내쉬고 돌아오며 들이쉬어요.',
    '풋바 고정과 스프링은 강사와 확인해요. 무릎을 끝까지 밀어 잠그지 않아요.',
    '캐리지를 조금만 밀었다가 돌아와요.',
    '돌아오는 마지막까지 캐리지 속도를 고르게 유지해요.',
  ],
  'original-mat-pelvic-clock': [
    '매트 골반 시계',
    '누워서 무릎을 세우고 양발을 나란히 놓아요.',
    '골반을 배꼽 쪽으로 조금 기울여요.',
    '천천히 가운데로 돌아와 허리를 편하게 둬요.',
    '골반을 기울이며 내쉬고 가운데로 돌아오며 들이쉬어요.',
    '엉덩이가 통째로 들리면 기울이는 폭을 줄여요.',
    '골반이 바닥에 닿는 느낌부터 살펴요.',
    '앞뒤 기울이기가 익숙해지면 좌우로도 조금씩 움직여요.',
  ],
  'original-cadillac-pelvic-rock': [
    '캐딜락에 누워 골반 굴리기',
    '양발을 테이블에 대고 무릎을 세워요.',
    '골반을 가슴 쪽으로 조금 굴려요.',
    '허리가 편안해지는 곳까지 돌아와요.',
    '내쉬며 골반을 굴리고 들이쉬며 제자리로 돌아와요.',
    '발로 테이블을 세게 밀어 엉덩이가 들리지 않게 해요.',
    '뒤꿈치를 편히 두고 골반만 조금 기울여요.',
    '돌아올 때 양쪽 골반이 나란히 놓이는지 느껴요.',
  ],
  'original-chair-seated-pelvic-rock': [
    '체어에 앉아 골반 굴리기',
    '두 발을 바닥에 대고 엉덩이 양쪽으로 고르게 앉아요.',
    '가슴 높이를 유지하며 골반을 조금 뒤로 굴려요.',
    '허리가 편한 곳까지 골반을 다시 세워요.',
    '골반을 뒤로 굴리며 내쉬고 다시 세우며 들이쉬어요.',
    '발끝이 들리거나 상체 전체가 뒤로 넘어가면 움직임을 줄여요.',
    '골반을 아주 조금 굴려 앉은 자리에 닿는 느낌만 살펴요.',
    '발과 가슴을 그대로 둔 채 골반만 천천히 움직여요.',
  ],
  'original-barrel-supported-ankle': [
    '바렐 가로대 잡고 뒤꿈치 들기',
    '고정된 가로대를 잡고 두 발로 바닥을 딛어요.',
    '양쪽 뒤꿈치를 나란히 들어요.',
    '두 뒤꿈치가 동시에 닿게 내려요.',
    '뒤꿈치를 들며 내쉬고 내리며 들이쉬어요.',
    '가로대에 올라서지 않아요. 바닥이 미끄럽거나 바렐이 움직이면 멈춰요.',
    '앞꿈치에 무게만 조금 옮겨요.',
    '발목이 바깥으로 기울지 않게 천천히 내려와요.',
  ],
  'original-reformer-supported-bridge': [
    '리포머 브리지 준비',
    '머리받침을 평평하게 내리고 강사가 정한 곳에 발을 올려요.',
    '캐리지를 멈춘 채 꼬리뼈부터 말아 골반을 들어요.',
    '등과 허리를 내려놓고 마지막에 골반을 놓아요.',
    '골반을 들며 내쉬고 위에서 들이쉰 뒤 내쉬며 내려와요.',
    '강사와 머리받침과 목의 위치를 확인해요. 골반을 든 채 고개를 돌리지 않아요.',
    '캐리지를 멈춘 채 골반만 가볍게 굴려요.',
    '허리를 내리는 동안에도 캐리지가 밀리지 않게 해요.',
  ],
  'original-mat-ankle-reach': [
    '매트에 서서 뒤꿈치 들기',
    '양발을 나란히 두고 필요하면 고정된 곳을 잡아요.',
    '앞꿈치로 바닥을 밀며 뒤꿈치를 들어요.',
    '두 뒤꿈치가 같이 닿도록 조용히 내려와요.',
    '뒤꿈치가 오르내릴 때 숨이 끊기지 않게 해요.',
    '균형이 흔들리면 양손으로 지지하고 조금만 들어요.',
    '뒤꿈치를 바닥에 붙인 채 양발로 고르게 서요.',
    '내려올 때 발 안쪽과 바깥쪽이 고르게 닿는지 살펴요.',
  ],
  'original-cadillac-table-ankle': [
    '캐딜락에 누워 발목 당기고 뻗기',
    '테이블에 다리를 편하게 두고 발끝을 나란히 해요.',
    '발등을 몸 쪽으로 당겼다가 발끝을 길게 뻗어요.',
    '발가락의 힘을 풀고 처음 위치로 돌아와요.',
    '발등을 당기고 발끝을 뻗는 동안 숨을 참지 않아요.',
    '발가락만 오므리거나 무릎이 들리면 뻗는 폭을 줄여요.',
    '발등을 몸 쪽으로 조금만 당겨요.',
    '두 발목을 같은 속도로 움직여요.',
  ],
  'original-chair-seated-pedal-press': [
    '체어 양발로 페달 누르기',
    '강사와 스프링을 확인하고 두 발을 페달에 나란히 올려요.',
    '앉은 자리를 지키며 두 발로 페달을 눌러요.',
    '페달이 올라올 때 무릎을 나란히 접어요.',
    '페달을 누르며 숨을 내쉬어 봐요. 올라올 때도 어깨를 편히 둬요.',
    '페달 아래로 손발을 넣지 않아요. 두 발이 페달에서 떨어지지 않게 해요.',
    '페달을 조금만 내렸다가 돌아와요.',
    '두 무릎이 벌어지지 않게 페달을 끝까지 천천히 올려요.',
  ],
  'original-barrel-seated-spine-reach': [
    '바렐에 앉아 몸통 뒤로 기울이기',
    '강사의 도움을 받아 바렐에 앉고 발을 고정해요.',
    '두 발로 지지하며 상체를 뒤로 조금 기울여요.',
    '발의 지지를 유지하며 상체를 다시 세워요.',
    '몸을 기울인 채로도 옆구리까지 숨이 드는지 봐요.',
    '바렐에 오르내릴 때 강사가 옆에서 도와줘야 해요. 발이 뜨면 멈춰요.',
    '발이 닿는 곳을 확인하고 앉은 자세부터 익혀요.',
    '상체를 세울 때 골반이 앞뒤로 밀리지 않는지 살펴요.',
  ],
  'original-reformer-supine-arm-press': [
    '리포머에 누워 양손으로 스트랩 누르기',
    '두 발을 받치고 스트랩을 잡아 손을 가슴 위로 들어요.',
    '등을 캐리지에 댄 채 양손을 허벅지 옆으로 내려요.',
    '등이 뜨지 않는 높이까지 팔을 천천히 올려요.',
    '손을 내리며 숨을 내쉬어 봐요. 팔이 돌아올 때도 숨을 이어 가요.',
    '강사와 양쪽 스트랩 길이와 손잡이를 확인해요. 어깨가 들리면 팔을 덜 올려요.',
    '엉덩이 쪽으로 팔을 조금만 내려요.',
    '돌아올 때 두 손이 같은 높이와 속도를 유지하게 해요.',
  ],
  'original-mat-bridge': [
    '매트 브리지',
    '누워서 발을 골반 너비로 두고 무릎을 세워요.',
    '양발로 바닥을 고르게 누르며 골반부터 들어요.',
    '등 위쪽부터 내려놓고 골반을 마지막에 놓아요.',
    '숨을 내쉬며 골반을 들어요. 내려올 때도 숨을 편히 내보내요.',
    '목으로 버티지 않아요. 몸을 든 채 고개를 돌리지 않아요.',
    '엉덩이가 바닥에서 조금만 떨어지게 해요.',
    '내려올 때 등이 바닥에 닿는 순서를 느껴요.',
  ],
  'original-cadillac-table-bridge': [
    '캐딜락에 누워 브리지',
    '양발을 테이블에 놓고 팔은 몸 옆에 둬요.',
    '골반을 말며 허리를 천천히 들어요.',
    '등 윗부분부터 테이블에 대고 마지막에 골반을 내려요.',
    '골반을 들 때 내쉬어 봐요. 등을 내리는 동안에도 숨을 이어 가요.',
    '움직이는 바에 발을 올리지 않아요. 목에 무게를 싣거나 머리를 돌리지 않아요.',
    '두 발을 테이블에 둔 채 골반만 굴려요.',
    '양발을 나란히 두고 양쪽 골반이 함께 내려오게 해요.',
  ],
  'original-chair-alternating-pedal': [
    '체어 양쪽 페달 번갈아 누르기',
    '강사와 페달이 따로 움직이는지 확인하고 양발을 올려요.',
    '한쪽을 누르면서 반대쪽 발은 페달을 따라 올려요.',
    '양발을 페달에 붙인 채 누르는 쪽을 바꿔요.',
    '누르는 발을 바꿀 때도 자연스럽게 숨 쉬어요.',
    '분리형 페달에서 강사가 연결 상태와 사용법을 확인한 뒤 시작해요.',
    '양발을 올리고 좌우에 같은 무게를 실어요.',
    '좌우 속도를 맞추고 앉은 자리가 흔들리지 않게 해요.',
  ],
  'original-barrel-supported-arm-reach': [
    '바렐 잡고 한 팔 뻗기',
    '양발로 서서 한 손으로 고정된 가로대를 짚어요.',
    '가슴은 정면에 두고 반대 손을 멀리 뻗어요.',
    '상체를 뒤로 빼지 않고 팔을 내려요.',
    '손끝을 뻗을 때도 양옆 갈비뼈가 편히 움직이게 해요.',
    '가로대를 짚은 쪽 어깨가 귀 가까이 올라가면 팔을 낮춰요.',
    '팔을 낮게 두고 손끝만 멀리 보내요.',
    '반대쪽도 같은 속도로 뻗고 돌아와요.',
  ],
  'original-reformer-seated-row': [
    '리포머 박스에 앉아 스트랩 당기기',
    '박스가 고정됐는지 확인하고 줄이 나오는 쪽으로 앉아요.',
    '가슴 높이를 유지하며 팔꿈치를 굽혀 손잡이를 당겨요.',
    '팔을 뻗을 때 날개뼈가 등을 따라 벌어지게 해요.',
    '당길 때 내쉬어 봐요. 팔을 뻗으며 등 쪽이 넓어지는지 느껴요.',
    '강사와 박스와 스트랩을 확인해요. 당길 때 어깨가 올라가면 덜 당겨요.',
    '상체를 세워 손잡이를 가볍게 당겨요.',
    '몸을 뒤로 젖히지 않고 손잡이가 돌아가는 속도를 조절해요.',
  ],
  'original-mat-heel-slide': [
    '매트에 누워 뒤꿈치 밀기',
    '등을 대고 누워 두 무릎을 세워요.',
    '한쪽 뒤꿈치로 바닥을 스치며 무릎을 펴요.',
    '같은 길로 발을 끌어온 뒤 반대쪽도 해요.',
    '뒤꿈치가 멀어질 때 숨을 내보내고 돌아오며 편히 들이쉬어요.',
    '허리가 뜨기 전에 멈춰요. 바닥에 발이 걸리면 억지로 밀지 않아요.',
    '뒤꿈치를 조금만 밀었다가 돌아와요.',
    '발을 끌어올 때 골반이 따라오지 않게 해요.',
  ],
  'original-cadillac-table-knee-fold': [
    '캐딜락에 누워 한쪽 무릎 들기',
    '무릎을 세우고 두 발을 테이블에 놓아요.',
    '한쪽 발에 실린 무게를 덜며 무릎을 몸 쪽으로 들어요.',
    '발을 내려놓고 골반이 편안해지면 반대 발을 들어요.',
    '한 발을 들며 숨을 내보내고 내려놓을 때 편히 들이쉬어요.',
    '한 발이 테이블에 닿은 뒤 다른 발을 들어요.',
    '발을 떼지 않고 한쪽 발에 실린 무게만 덜어요.',
    '발을 바꿀 때 골반이 좌우로 기울지 않게 해요.',
  ],
  'original-chair-seated-knee-lift': [
    '체어에 앉아 한쪽 무릎 들기',
    '체어에 앉아 양쪽 발바닥을 바닥에 놓아요.',
    '한 발을 바닥에서 떼며 무릎을 조금 들어요.',
    '발바닥이 소리 없이 닿도록 내려요.',
    '무릎을 들 때 내쉬어 봐요. 가슴을 편 채 다음 숨을 쉬어요.',
    '체어가 흔들리지 않는지 확인해요. 움직이는 페달에는 발을 대지 않아요.',
    '한쪽 뒤꿈치만 살짝 들어요.',
    '발을 번갈아 들면서 양쪽 엉덩이에 고르게 앉아요.',
  ],
  'original-barrel-standing-rotation': [
    '바렐 앞에 서서 가슴 돌리기',
    '가로대 앞에 서서 두 발에 무게를 고르게 실어요.',
    '골반이 따라가기 전까지만 가슴을 옆으로 돌려요.',
    '가슴이 다시 발끝과 같은 쪽을 향하게 해요.',
    '가슴을 돌리며 길게 내쉬고 정면으로 돌아오며 들이쉬어요.',
    '머리만 돌리지 않아요. 양발에 실린 무게가 달라지면 덜 돌아요.',
    '고정된 곳을 잡고 가슴을 조금만 돌려요.',
    '왼쪽과 오른쪽으로 돌 때 발바닥에 실린 무게를 비교해요.',
  ],
  'original-reformer-side-lying-press': [
    '리포머 옆으로 누워 한 발로 밀기',
    '옆으로 누워 머리를 받치고 위쪽 뒤꿈치를 풋바에 대요.',
    '골반을 포갠 채 위쪽 무릎을 조금 펴요.',
    '뒤꿈치를 풋바에 붙인 채 무릎을 굽혀요.',
    '풋바를 밀며 숨을 내쉬어 봐요. 돌아오며 옆구리로 숨 쉬어요.',
    '강사와 머리와 골반이 받쳐지는지 확인해요. 뒤꿈치가 풋바에서 떨어지기 전에 멈춰요.',
    '풋바에 뒤꿈치를 붙이고 누르는 힘부터 느껴요.',
    '골반이 뒤로 넘어가지 않게 캐리지를 천천히 당겨 와요.',
  ],
  'original-mat-knee-fold': [
    '매트에 누워 한쪽 무릎 들기',
    '누워서 무릎을 세우고 양쪽 골반 높이를 살펴요.',
    '무릎을 굽힌 채 한쪽 발을 들어요.',
    '발을 천천히 내려놓고 골반 높이를 다시 느껴요.',
    '발을 드는 동안 숨을 내쉬어 봐요. 발을 내려놓고 편하게 들이쉬어요.',
    '골반이 따라 움직이면 발이 막 떨어지는 높이에서 멈춰요.',
    '발끝이 바닥에 닿은 채 뒤꿈치만 들어요.',
    '발을 바꿔도 허리가 뜨지 않는지 확인해요.',
  ],
  'original-cadillac-seated-roll-back': [
    '캐딜락 바 잡고 등 말기 준비',
    '강사와 발을 딛는 곳을 확인하고 앉아서 롤다운 바를 양손으로 잡아요.',
    '팔을 길게 두고 골반을 뒤로 조금 굴려요.',
    '두 발을 누르며 골반과 등을 차례로 세워요.',
    '골반을 굴리며 내쉬고 돌아오기 전에 편하게 숨 쉬어요.',
    '강사가 바와 스프링을 확인하고 곁에서 도와줘야 해요. 바를 놓지 않아요.',
    '몸을 세우고 양손과 두 발이 지지되는지 확인해요.',
    '바에 당겨 앞쪽으로 쏠리지 않게 천천히 앉아요.',
  ],
  'original-chair-seated-arm-arc': [
    '체어에 앉아 두 팔 들기',
    '페달에 발을 올리지 않고 두 발을 바닥에 둬요.',
    '양손을 앞에서 위로 둥글게 들어요.',
    '등을 세운 채 같은 길로 팔을 내려요.',
    '팔을 들며 갈비뼈 양옆으로 들이쉬고 내리며 내쉬어요.',
    '상체가 뒤로 기울면 팔을 조금 낮춰요.',
    '팔을 가슴 높이까지만 들어 봐요.',
    '양팔이 같은 속도로 올라갔다 내려오게 해요.',
  ],
  'original-barrel-standing-hip-extension': [
    '바렐 가로대 잡고 다리 뒤로 뻗기',
    '가로대를 두 손으로 잡고 한 발에 무게를 실어요.',
    '몸을 세운 채 다른 발을 뒤로 짧게 뻗어요.',
    '발끝을 내려 딛고 있는 발 옆으로 가져와요.',
    '다리가 뒤로 갈 때 숨을 내쉬어 봐요. 돌아오며 등 쪽으로 숨을 쉬어요.',
    '서 있는 발이 흔들리거나 허리가 젖혀지면 발끝을 내려요.',
    '발끝으로 바닥을 스치며 뒤로 보내요.',
    '다리를 모을 때 상체가 앞으로 기울지 않게 해요.',
  ],
  'original-reformer-box-swan-prep': [
    '리포머 롱박스에 엎드려 등 펴기',
    '강사와 고정한 롱박스에 엎드려 바닥을 봐요.',
    '가슴을 앞으로 길게 보내며 등 위쪽을 조금 펴요.',
    '정수리와 가슴을 함께 낮춰요.',
    '가슴을 앞으로 뻗으며 들이쉬고 몸을 낮추며 내쉬어요.',
    '강사의 도움을 받아 박스에 오르내려요. 허리가 불편하면 바로 내려와요.',
    '고개를 들지 않고 정수리만 앞으로 길게 보내요.',
    '돌아올 때 턱이 앞으로 빠지지 않게 해요.',
  ],
  'original-mat-chest-lift': [
    '매트에 누워 가슴 들기',
    '누워서 두 손으로 뒤통수를 받쳐요.',
    '머리와 가슴을 함께 조금 들어요.',
    '손에 머리 무게를 맡긴 채 등부터 내려와요.',
    '내쉬며 등 위쪽을 말아 올려요. 내려올 때도 숨을 이어 가요.',
    '목이 불편하거나 숨이 막히면 누운 자세로 돌아가요. 손으로 머리를 밀지 않아요.',
    '머리를 매트에 놓고 갈비뼈가 모이는지 느껴요.',
    '머리가 마지막에 매트에 닿도록 등을 천천히 내려요.',
  ],
  'original-cadillac-arm-spring-press': [
    '캐딜락에 누워 팔 스프링 누르기',
    '강사와 양쪽 스프링을 확인한 뒤 누워 손잡이를 잡아요.',
    '등을 테이블에 두고 두 손을 허벅지 쪽으로 나란히 내려요.',
    '손잡이를 놓지 않고 두 팔을 같은 속도로 되돌려요.',
    '손을 내릴 때 편하게 내쉬고 팔이 돌아오며 들이쉬어요.',
    '강사가 클립과 스프링 위치를 점검해요. 손잡이가 얼굴 위를 지나지 않게 해요.',
    '손잡이를 허벅지 쪽으로 조금만 내려요.',
    '손잡이가 올라오는 동안 양쪽 어깨를 편하게 둬요.',
  ],
  'original-chair-seated-spine-twist': [
    '체어에 앉아 가슴 돌리기',
    '발바닥을 바닥에 붙이고 두 무릎을 정면에 둬요.',
    '가슴을 한쪽으로 돌리고 시선은 자연스럽게 따라가요.',
    '두 무릎 사이를 향해 가슴을 다시 돌려요.',
    '가슴을 돌리며 천천히 내쉬고 정면으로 돌아와 숨을 들이쉬어요.',
    '한쪽 엉덩이가 뜨거나 무릎이 옆으로 밀리면 덜 돌아요.',
    '양손을 가슴에 얹고 조금만 돌아요.',
    '양발과 무릎을 그대로 두고 좌우를 번갈아 움직여요.',
  ],
  'original-barrel-standing-side-reach': [
    '바렐 가로대 잡고 다리 옆으로 뻗기',
    '한 손으로 가로대를 잡고 가까운 발로 바닥을 딛어요.',
    '가슴을 세운 채 반대 발끝을 옆으로 길게 보내요.',
    '몸통을 그대로 두고 두 발을 다시 모아요.',
    '발끝을 멀리 보내면서도 옆구리로 숨이 드는지 느껴요.',
    '뻗은 다리 쪽 허리가 짧아지면 발을 낮춰요. 가로대를 당기지 않아요.',
    '발끝으로 바닥을 스치며 옆으로 뻗어요.',
    '다리를 모으는 동안에도 서 있는 쪽 골반을 그대로 둬요.',
  ],
  'original-reformer-strap-frog': [
    '리포머 발 스트랩 프로그 준비',
    '강사와 양발에 고리를 걸고 뒤꿈치를 모아 무릎을 접어요.',
    '골반을 그대로 두고 양발을 나란히 사선으로 뻗어요.',
    '발로 고리를 가볍게 밀며 무릎을 천천히 굽혀요.',
    '다리를 뻗으며 내쉬어 봐요. 무릎이 접힐 때는 등 쪽으로 숨 쉬어요.',
    '스트랩은 강사의 도움을 받아 걸고 벗어요. 골반이 들리면 무릎을 덜 접어요.',
    '고리가 발에서 미끄러지지 않는지 짧게 밀어 봐요.',
    '다리가 접힐 때 두 고리의 당김을 비교해요.',
  ],
  'original-mat-single-leg-stretch': [
    '매트 한 다리씩 뻗기 준비',
    '등을 대고 누워 무릎을 굽혀요.',
    '한쪽 무릎을 가까이 두고 반대 다리를 비스듬히 뻗어요.',
    '뻗은 다리를 접고 같은 속도로 양쪽을 바꿔요.',
    '다리가 바뀌어도 숨을 멈추지 않아요.',
    '허리가 들리거나 몸이 흔들리면 무릎을 더 굽히거나 발을 바닥에 둬요.',
    '한 발은 바닥에 둔 채 반대쪽만 뻗어요.',
    '다리를 바꾸는 순간에도 두 골반의 높이를 유지해요.',
  ],
  'original-cadillac-seated-rotation': [
    '캐딜락에 앉아 가슴 돌리기',
    '테이블 가운데에서 발과 골반을 받쳐 앉아요.',
    '앉은 자리를 지키며 가슴과 양팔을 함께 돌려요.',
    '가슴과 양팔이 정면으로 돌아오면 잠시 멈춰요.',
    '몸통을 돌리는 동안 길게 내쉬고 정면에서 숨을 고르세요.',
    '팔만 먼저 넘어가거나 엉덩이가 들리면 범위를 줄여요.',
    '팔을 가슴 가까이 두고 조금만 돌아요.',
    '양쪽으로 돌아도 두 발이 닿은 곳이 바뀌지 않게 해요.',
  ],
  'original-chair-sit-to-stand': [
    '체어에서 앉았다 일어서기',
    '고정된 좌판에 앉아 두 발을 바닥에 붙여요.',
    '골반에서 앞으로 기울여 두 발로 바닥을 밀며 일어나요.',
    '엉덩이를 뒤로 보내며 좌판에 천천히 앉아요.',
    '일어설 때 내쉬어 봐요. 앉는 동안에도 숨을 이어 가요.',
    '체어가 밀리지 않게 고정해요. 균형이 흔들리면 강사의 도움을 받아요.',
    '일어나기 전 두 발에 무게를 옮기는 연습부터 해요.',
    '앉기 직전까지 두 무릎이 같은 쪽을 향하는지 확인해요.',
  ],
  'original-barrel-supported-swan': [
    '바렐 엎드려 스완 준비',
    '강사의 도움을 받아 두 발로 지지하고 골반을 바렐에 대요.',
    '뒤꿈치는 뒤로, 가슴은 앞으로 뻗으며 윗등을 조금 펴요.',
    '목을 길게 두고 갈비뼈를 바렐에 내려요.',
    '가슴을 앞으로 보내며 들이쉬고 갈비뼈를 내리며 내쉬어요.',
    '강사와 발 지지와 바렐 간격을 맞춰요. 오르내릴 때는 도움을 받아요.',
    '가슴을 들지 않고 머리와 발을 멀리 뻗어요.',
    '몸을 내릴 때 허리가 꺾이지 않게 속도를 늦춰요.',
  ],
  'original-mat-seated-arm-reach': [
    '매트에 앉아 두 팔 뻗기',
    '양쪽 엉덩이에 무게를 고르게 싣고 앉아요.',
    '날개뼈가 갈비뼈를 따라 움직이게 두고 손을 앞으로 뻗어요.',
    '팔을 내리며 앉은 자리가 그대로인지 느껴요.',
    '손끝이 멀어질 때 등 쪽으로도 숨을 쉬어 봐요.',
    '몸통이 앞으로 기울거나 목에 힘이 들어가면 손을 덜 뻗어요.',
    '팔꿈치를 조금 굽힌 채 양손을 앞으로 보내요.',
    '날개뼈가 양쪽에서 고르게 움직이는지 느껴요.',
  ],
  'original-cadillac-side-leg-reach': [
    '캐딜락 옆으로 누워 다리 뻗기',
    '테이블 가운데에 옆으로 누워 머리를 받치고 다리를 포개요.',
    '골반을 포갠 채 위쪽 발끝을 멀리 뻗어요.',
    '두 다리가 나란해지도록 위 다리를 되돌려요.',
    '다리를 길게 뻗는 동안 위쪽 옆구리로 숨을 쉬어요.',
    '테이블 가장자리에서 충분히 떨어져 누워요. 몸이 흔들리면 발을 내려요.',
    '다리를 포갠 채 위쪽 발끝만 길게 뻗어 봐요.',
    '다리를 모으는 동안 골반이 뒤로 기울지 않게 해요.',
  ],
  'original-chair-supported-calf-raise': [
    '체어 잡고 뒤꿈치 들기',
    '고정된 지지대를 가볍게 잡고 두 발을 바닥에 둬요.',
    '몸을 세우며 두 뒤꿈치를 나란히 들어요.',
    '손으로 당기지 말고 뒤꿈치를 천천히 내려요.',
    '발로 밀어 올라갈 때 어깨는 편히 두고 숨을 내쉬어 봐요.',
    '페달 위에 올라서지 않아요. 체어가 기울거나 밀리지 않는지 강사와 확인해요.',
    '앞꿈치 쪽으로 무게만 옮겨 봐요.',
    '내려올 때 양쪽 뒤꿈치가 같은 순간에 닿게 해요.',
  ],
  'original-barrel-supported-side-bend': [
    '바렐 옆으로 기대어 몸통 굽히기 준비',
    '강사의 도움을 받아 발을 고정하고 골반 옆을 받쳐요.',
    '바렐의 둥근 면에 옆구리를 조금 더 기대요.',
    '위쪽 갈비뼈를 골반 쪽으로 당기며 처음 높이로 돌아와요.',
    '바렐에 기대며 위쪽 옆구리로 들이쉬고 돌아오며 내쉬어요.',
    '바렐에 혼자 오르내리지 않아요. 발이 뜨거나 골반이 밀리면 멈춰요.',
    '강사가 지지한 자세에서 움직이지 않고 숨을 쉬어요.',
    '발로 계속 지지하며 상체가 앞뒤로 쏠리지 않게 올라와요.',
  ],
  'original-mat-band-row': [
    '매트에 앉아 밴드 당기기',
    '밴드가 닳지 않았는지, 고정한 곳이 단단한지 확인해요.',
    '등을 세우고 팔꿈치를 몸통 옆으로 당겨요.',
    '손이 앞으로 끌려가지 않게 두 팔을 천천히 펴요.',
    '밴드를 당기며 내쉬어 봐요. 팔을 펴며 등 쪽으로 숨을 들이쉬어요.',
    '밴드가 얼굴 쪽으로 튕길 수 있는 방향은 피해요. 닳은 밴드는 쓰지 않아요.',
    '팔꿈치를 몸 옆으로 조금만 당겨요.',
    '손을 앞으로 보낼 때 밴드가 갑자기 느슨해지지 않게 해요.',
  ],
  'original-cadillac-quadruped-slide': [
    '캐딜락 네발기기에서 손 밀기',
    '테이블 가운데에서 양손과 두 무릎을 짚어요.',
    '손바닥을 붙인 채 한 손을 앞으로 조금 밀어요.',
    '움직인 손을 어깨 아래로 가져와요.',
    '손을 멀리 밀 때도 옆구리와 등에 숨이 들어오게 해요.',
    '강사와 바의 위치를 확인하고 가장자리에서 떨어져요. 손목이나 무릎이 불편하면 멈춰요.',
    '양손과 무릎을 짚고 한 손에 실린 무게만 덜어요.',
    '다른 손으로 바꿀 때도 골반이 한쪽으로 밀리지 않게 해요.',
  ],
  'original-chair-incline-support': [
    '체어 좌판 짚고 플랭크 준비',
    '강사와 손을 짚어도 되는 고정 좌판인지 확인해요.',
    '두 손으로 좌판을 밀며 머리부터 골반까지 길게 뻗어요.',
    '한 발씩 체어에 가까이 옮기고 몸을 세운 뒤 손을 떼요.',
    '몸을 길게 유지하는 동안 옆구리까지 편히 숨 쉬어요.',
    '움직이는 페달을 짚지 않아요. 손목이 불편하거나 체어가 밀리면 멈춰요.',
    '체어 가까이에 서서 두 손으로 가볍게 지지해요.',
    '강사가 확인한 거리에서 몸이 처지지 않게 유지해요.',
  ],
  'original-barrel-standing-side-stretch': [
    '바렐 잡고 서서 옆구리 늘리기',
    '고정된 가로대를 한 손으로 짚고 반대쪽 팔을 들어요.',
    '두 발을 바닥에 대고 짚은 손 쪽으로 기울여요.',
    '똑바로 선 뒤 팔을 내려요.',
    '길어지는 옆구리로 들이쉬고 몸을 세울 때 내쉬어요.',
    '뻗은 팔 쪽 골반이 옆으로 밀리면 조금 덜 기울여요.',
    '팔을 낮춘 채 몸만 조금 기울여요.',
    '발에 실린 무게를 고르게 두고 몸통을 세워요.',
  ],
  'original-mat-side-leg-lift': [
    '매트 옆으로 누워 다리 들기',
    '머리를 받치고 옆으로 누워 골반을 포개요.',
    '위쪽 다리를 길게 뻗어 조금 들어요.',
    '골반의 방향을 유지한 채 다리를 내려요.',
    '다리를 들며 내쉬어 봐요. 내려올 때 위쪽 옆구리로 숨 쉬어요.',
    '허리 옆이 접히거나 골반이 뒤로 구르면 다리를 낮춰요.',
    '다리를 띄우지 않고 발끝만 길게 뻗어 봐요.',
    '다리가 내려오는 마지막까지 골반을 포개 두세요.',
  ],
  'original-cadillac-prone-back-reach': [
    '캐딜락 엎드려 스완 준비',
    '바와 스프링을 쓰지 않고 테이블 가운데에 엎드려요.',
    '뒷목을 길게 두고 가슴을 앞쪽으로 들어요.',
    '가슴과 시선을 함께 천천히 내려요.',
    '가슴을 앞으로 뻗으며 들이쉬고 내려놓으며 내쉬어요.',
    '턱만 들리거나 허리가 꺾이면 가슴을 낮춰요. 바가 머리 위로 움직이지 않는지 확인해요.',
    '시선을 아래로 두고 정수리를 멀리 보내요.',
    '내려올 때 뒷목의 길이를 유지해요.',
  ],
  'original-chair-seated-back-reach': [
    '체어에 앉아 가슴 열기',
    '양발을 바닥에 대고 체어에 편하게 앉아요.',
    '정수리를 위로 보내며 가슴을 앞쪽으로 조금 들어요.',
    '가슴과 시선을 함께 낮춰요.',
    '가슴이 열릴 때 들이쉬고 돌아오면서 길게 내쉬어요.',
    '허리를 꺾거나 고개를 뒤로 떨어뜨리지 않아요.',
    '허리를 그대로 두고 등 위쪽만 조금 펴요.',
    '두 발이 가벼워지지 않게 상체를 천천히 되돌려요.',
  ],
  'original-mat-clam': [
    '매트 옆으로 누워 무릎 열기',
    '옆으로 누워 무릎을 굽히고 두 발을 맞대요.',
    '발은 그대로 두고 위쪽 무릎을 열어요.',
    '두 무릎이 다시 닿을 때까지 천천히 닫아요.',
    '무릎이 열릴 때 편히 내쉬고 닫을 때 들이쉬어 봐요.',
    '골반에 손을 얹어 보세요. 손이 뒤로 움직이기 전에 멈춰요.',
    '두 발을 맞댄 채 무릎만 조금 벌려요.',
    '무릎이 닫히는 속도를 끝까지 조절해요.',
  ],
  'original-cadillac-seated-side-reach': [
    '캐딜락에 앉아 옆구리 늘리기',
    '테이블 가운데에 앉아 한 손을 옆에 짚어요.',
    '다른 팔을 귀 옆으로 올리고 짚은 손 쪽으로 몸을 기울여요.',
    '몸을 세운 뒤 손끝을 멀리 보내며 팔을 내려요.',
    '위쪽 옆구리로 들이쉬고 몸을 세우며 내쉬어요.',
    '위로 뻗은 팔 쪽 엉덩이가 뜨기 전에 멈춰요. 테이블 가장자리를 피하세요.',
    '팔을 낮게 두고 몸통만 조금 기울여요.',
    '기댄 손의 무게를 천천히 덜며 다시 앉아요.',
  ],
  'original-chair-seated-mermaid': [
    '체어에 앉아 머메이드',
    '발을 바닥에 두고 한 손으로 고정 좌판을 짚어요.',
    '반대쪽 팔을 길게 뻗고 짚은 손 쪽으로 기울여요.',
    '엉덩이를 붙인 채 몸을 세우고 팔을 내려요.',
    '늘어나는 옆구리로 들이쉬고 가운데로 돌아오며 내쉬어요.',
    '페달을 누르지 않아요. 두 발이나 엉덩이가 뜨면 덜 기울여요.',
    '팔꿈치를 굽히고 작게 기울여요.',
    '정면을 보며 양쪽 옆구리가 길어지는 정도를 비교해요.',
  ],
  'original-mat-quadruped-reach': [
    '매트 네발기기에서 팔이나 다리 뻗기',
    '손은 어깨 아래, 무릎은 골반 아래에 둬요.',
    '한 손을 바닥에 대고 앞쪽으로 밀어요.',
    '손을 어깨 아래로 가져온 뒤 반대쪽도 해요.',
    '손이나 발을 멀리 보내며 내쉬어 봐요. 돌아오며 등에 숨을 채워요.',
    '손목이나 무릎이 불편하면 쿠션을 받치거나 강사와 자세를 바꿔요.',
    '한 손이나 한 무릎에 실린 무게를 조금만 덜어요.',
    '강사가 확인하면 한쪽 다리도 바닥을 따라 뒤로 뻗어 봐요.',
  ],
  'original-mat-forearm-plank': [
    '매트 무릎 대고 팔꿈치 플랭크',
    '어깨 밑에 팔꿈치를 놓고 무릎을 매트에 대요.',
    '아래팔로 매트를 밀며 머리부터 무릎까지 길게 뻗어요.',
    '등과 골반을 함께 내린 뒤 쉬어요.',
    '매트를 미는 동안에도 등과 옆구리로 숨을 쉬어요.',
    '어깨나 허리가 불편하면 바로 쉬어요. 다시 할 때 팔꿈치와 무릎 위치를 확인해요.',
    '무릎을 팔꿈치 쪽으로 조금 가까이 둬요.',
    '강사의 확인을 받고 지지하는 거리를 조금 늘려요.',
  ],
  'original-mat-swan-prep': [
    '매트 스완 준비',
    '엎드려 어깨 옆에 두 손을 놓고 매트를 봐요.',
    '정수리를 멀리 보내며 가슴을 조금 들어요.',
    '뒷목을 길게 두고 가슴을 매트에 내려요.',
    '가슴을 앞으로 뻗으며 들이쉬고 내려오며 내쉬어요.',
    '허리를 꺾어 높이 올리지 않아요. 불편하면 이마를 받치고 쉬어요.',
    '이마를 받치고 뒷목부터 길게 펴요.',
    '올라갈 때와 내려올 때 가슴과 머리가 함께 움직이게 해요.',
  ],
  'original-mat-swimming-prep': [
    '매트 스위밍 준비',
    '엎드려 뒷목을 길게 두고 팔다리를 뻗어요.',
    '팔이나 다리 하나를 멀리 보내며 조금 띄워요.',
    '한쪽을 내려놓은 뒤 반대쪽으로 바꿔요.',
    '팔다리를 바꾸는 중에도 호흡을 끊지 않아요.',
    '팔다리를 높이 들려고 허리나 목을 젖히지 않아요.',
    '팔다리를 매트에 댄 채 손끝과 발끝을 길게 뻗어요.',
    '팔이나 다리가 바뀔 때 골반이 한쪽으로 기울지 않는지 봐요.',
  ],
  'original-mat-mermaid': [
    '매트 머메이드',
    '무릎을 편하게 접고 한 손을 옆에 짚어요.',
    '반대 팔로 머리 위에 큰 곡선을 그리며 옆으로 기울여요.',
    '짚은 손으로 매트를 살짝 밀며 몸을 세워요.',
    '늘어난 옆구리로 들이쉬고 몸을 세우며 내쉬어요.',
    '무릎을 억지로 접지 않아요. 가슴이 바닥을 향하면 덜 기울여요.',
    '위쪽 팔을 낮춰 몸을 조금만 기울여요.',
    '앉은 자리를 지키며 팔과 몸통을 함께 되돌려요.',
  ],
  'original-mat-open-book': [
    '매트 옆으로 누워 가슴 열기',
    '옆으로 누워 무릎을 포개고 두 팔을 가슴 앞에 놓아요.',
    '위쪽 손이 천장을 지나갈 때 가슴도 함께 열어요.',
    '가슴을 옆으로 돌리며 두 손을 다시 포개요.',
    '가슴을 열 때 옆구리로 숨을 들이쉬고 닫을 때 내쉬어 봐요.',
    '머리와 무릎을 편하게 받쳐요. 팔을 뒤쪽 바닥에 억지로 누르지 않아요.',
    '위쪽 손을 천장 쪽까지만 들어 봐요.',
    '무릎을 포갠 채 가슴을 천천히 열고 닫아요.',
  ],
  'expanded-mat-hundred': [
    '매트 헌드레드',
    '누워 무릎을 접어 들고 두 팔을 몸 옆으로 뻗어요.',
    '가슴을 조금 말아 올리고 두 팔을 작게 위아래로 흔들어요.',
    '팔을 멈춘 뒤 두 발과 윗등을 차례로 내려요.',
    '팔을 여러 번 움직이는 동안 길게 들이쉬고 길게 내쉬어요.',
    '팔이 움직일 때마다 숨이 끊기면 흔드는 폭을 줄여요. 목이 불편하면 머리를 내려요.',
    '발을 바닥에 두고 팔의 리듬부터 익혀요.',
    '팔이 오르내려도 가슴과 무릎 높이는 유지해요.',
  ],
  'expanded-mat-roll-up': [
    '매트 롤업',
    '누워서 두 다리를 길게 펴고 팔을 천장으로 뻗어요.',
    '팔을 앞으로 보내며 머리부터 등을 차례로 말아 앉아요.',
    '골반을 뒤로 굴려 허리부터 윗등까지 천천히 내려요.',
    '숨을 내쉬며 몸을 말아 올려요. 내려올 때도 호흡을 이어 가요.',
    '뒤꿈치가 들리거나 팔에 반동이 생기면 그 직전까지만 움직여요.',
    '머리와 가슴을 조금만 들었다가 내려요.',
    '내려올 때 등이 매트에 닿는 순서를 느껴요.',
  ],
  'expanded-mat-single-leg-circle': [
    '매트 한 다리로 원 그리기',
    '누워 한 다리를 들고 다른 다리는 길게 펴요.',
    '위쪽 발끝으로 작은 원을 그려요.',
    '발끝이 출발점으로 돌아온 뒤 다리를 바꿔요.',
    '원이 이어지는 동안에도 숨을 참지 않아요.',
    '아래쪽 무릎이 바깥으로 돌거나 골반이 들리면 원을 줄여요.',
    '무릎을 편하게 두고 발끝으로 작은 원부터 그려요.',
    '원이 돌아가는 동안 반대 다리를 같은 자리에 둬요.',
  ],
  'expanded-mat-double-leg-kick': [
    '매트 더블 레그 킥',
    '등 펴기를 연습한 뒤 엎드려 두 손을 등 뒤에 둬요.',
    '무릎을 접었다가 다리와 팔을 펴며 가슴을 앞으로 뻗어요.',
    '가슴을 내려놓은 뒤 고개를 반대쪽으로 돌려요.',
    '가슴이 길어질 때 숨을 들이쉬고 몸을 내려놓으며 내쉬어요.',
    '턱만 위로 들리면 가슴을 낮춰요. 등을 펴는 방향은 강사와 먼저 확인해요.',
    '무릎을 접고 펴는 동작부터 따로 연습해요.',
    '다리를 펴는 순간에 양팔과 가슴을 함께 길게 보내요.',
  ],
  'expanded-mat-hip-circles': [
    '매트 앉아서 두 다리로 원 그리기',
    '앉아서 몸 뒤에 양손을 짚고 두 다리를 모아 들어요.',
    '가슴을 편 채 두 발끝으로 작은 원을 그려요.',
    '다리가 가운데로 돌아오면 발을 놓고 손을 떼요.',
    '두 다리로 원을 그리면서 짚은 어깨에 힘이 몰리지 않게 숨을 쉬어요.',
    '한쪽 손바닥이 뜨거나 어깨가 귀에 가까워지면 발을 내려요.',
    '두 발을 바닥에 둔 채 양손으로 몸을 받쳐 봐요.',
    '두 다리가 함께 움직이도록 원을 천천히 그려요.',
  ],
  'expanded-mat-kneeling-side-kicks': [
    '매트 한쪽 무릎 짚고 다리 앞뒤로 뻗기',
    '한쪽 손과 같은 쪽 무릎을 짚고 반대 다리를 뻗어요.',
    '가슴을 정면에 두고 뻗은 다리를 앞뒤로 움직여요.',
    '발을 옆으로 되돌리고 무릎을 매트에 놓아요.',
    '발이 앞뒤로 움직일 때도 편하게 숨 쉬어요.',
    '다리를 뒤로 보낼 때 배가 앞으로 나오면 조금 덜 뻗어요.',
    '옆으로 뻗은 발을 바닥에 두고 지지하는 팔과 무릎을 확인해요.',
    '상체를 그대로 두고 다리만 천천히 앞뒤로 보내요.',
  ],
  'expanded-mat-leg-pull-front': [
    '매트 플랭크에서 한 발 들기',
    '두 손과 발끝으로 매트를 짚고 몸을 길게 펴요.',
    '골반을 매트 쪽으로 향한 채 한 발을 멀리 뻗어 들어요.',
    '발끝을 조용히 내려 양발에 다시 무게를 나눠요.',
    '발끝을 들며 숨을 내쉬어 봐요. 내려올 때도 등을 편히 둬요.',
    '골반이 한쪽으로 열리거나 어깨가 처지면 발을 내려요.',
    '발을 들기 전 두 발로 지지하는 자세를 익혀요.',
    '발을 바꾸는 동안 두 손에 실리는 무게를 고르게 둬요.',
  ],
  'expanded-mat-leg-pull-back': [
    '매트 뒤로 짚고 한 다리 들기',
    '앉아서 양손을 몸 뒤에 짚고 두 다리를 길게 뻗어요.',
    '골반을 들어 몸 앞쪽을 편 뒤 한쪽 다리를 띄워요.',
    '뒤꿈치부터 내려놓고 골반을 매트에 대요.',
    '골반을 든 동안에도 가슴과 옆구리가 움직이도록 숨 쉬어요.',
    '다리를 들 때 어깨가 움츠러들거나 한쪽 골반이 처지면 발을 내려요.',
    '두 발뒤꿈치를 매트에 댄 채 골반만 조금 들어요.',
    '한쪽 발을 내릴 때 두 골반이 함께 움직이는지 봐요.',
  ],
  'expanded-mat-side-bend': [
    '매트 한 손 짚고 옆구리 늘리기',
    '옆으로 앉아 한 손을 어깨 아래에 두고 두 발로 바닥을 짚어요.',
    '바닥을 밀어 골반을 들고 반대 팔을 머리 너머로 뻗어요.',
    '팔을 옆으로 내리고 처음 앉은 자리에 골반을 내려요.',
    '길어진 옆구리로 숨을 들이쉬고 골반을 내리며 내쉬어요.',
    '짚은 쪽 어깨가 귀에 붙으면 바닥을 조금 더 밀어요. 손목이 불편하면 멈춰요.',
    '한 손과 두 발을 짚고 골반을 조금만 들어요.',
    '아래쪽 어깨에 기대지 않으며 골반을 천천히 내려요.',
  ],
  'expanded-mat-side-kicks': [
    '매트 옆으로 누워 다리 앞뒤로 뻗기',
    '옆으로 누워 머리를 받치고 위쪽 다리를 골반 높이로 들어요.',
    '높이를 지키며 허벅지를 앞으로 보낸 뒤 뒤로 뻗어요.',
    '양발을 나란히 맞추고 위쪽 다리를 내려요.',
    '다리 방향을 바꿀 때마다 숨을 멈추지 않아요.',
    '다리가 뒤로 갈 때 갈비뼈가 앞으로 나오면 거리를 줄여요.',
    '다리를 앞뒤로 조금만 움직여요.',
    '골반이 구르지 않게 앞뒤 속도를 맞춰요.',
  ],
  'expanded-mat-thigh-stretch': [
    '매트 무릎 꿇고 허벅지 앞쪽 늘리기',
    '두 무릎으로 서서 골반 위에 가슴을 세워요.',
    '무릎부터 정수리까지 길게 두고 뒤로 조금 기울여요.',
    '정강이로 매트를 누르며 골반과 가슴을 같이 세워요.',
    '뒤로 기울인 자세에서도 숨이 드나드는지 살펴요.',
    '허리가 꺾이거나 엉덩이가 먼저 뒤로 빠지면 몸을 세워요. 무릎이 불편하면 쉬어요.',
    '두 무릎으로 서서 가슴과 골반을 나란히 세워요.',
    '돌아올 때도 몸통과 허벅지가 함께 움직이게 해요.',
  ],
  'expanded-mat-swimming': [
    '매트 스위밍',
    '등 펴기를 먼저 익힌 뒤 엎드려 팔다리를 길게 뻗어요.',
    '오른팔과 왼다리를 조금씩 들고 양쪽을 번갈아 바꿔요.',
    '움직임을 차츰 줄이며 팔다리와 가슴을 내려요.',
    '한 번 숨을 들이쉬고 내쉬는 동안 팔다리를 번갈아 움직여요.',
    '고개가 들리거나 허리만 꺾이면 높이를 낮추고 강사와 자세를 확인해요.',
    '팔다리를 하나씩 뻗었다 내려요.',
    '반대 팔과 다리가 같은 순간에 바뀌게 해요.',
  ],
  'expanded-mat-rocking': [
    '매트 발목 잡고 몸 흔들기',
    '등 펴기와 무릎 접기를 익힌 뒤 강사와 함께 엎드려 발목을 잡아요.',
    '발등으로 손을 밀며 가슴을 길게 열고 몸을 앞뒤로 조금 흔들어요.',
    '흔들림을 멈추고 몸을 낮춘 뒤 손을 풀고 다리를 펴요.',
    '몸이 앞뒤로 움직일 때도 숨이 끊기지 않게 해요.',
    '강사와 함께해요. 손으로 발을 끌어당기거나 고개로 반동을 만들지 않아요.',
    '발목을 잡기 전에 엎드려 무릎 접기만 해요.',
    '작은 흔들림을 스스로 멈추고 가슴을 천천히 내려요.',
  ],
  'expanded-mat-footwork': [
    '매트 누워서 양발 뻗기',
    '누워 무릎을 접어 들고 머리와 가슴을 조금 들어요.',
    '무릎과 발끝의 방향을 맞춰 두 발을 사선으로 밀어요.',
    '발을 나란히 두고 무릎을 다시 접어요.',
    '두 발을 밀어내며 내쉬어 봐요. 무릎을 접으며 숨을 들이쉬어요.',
    '다리를 내릴수록 허리가 들리면 발끝을 조금 높여요. 목이 불편하면 머리를 내려요.',
    '머리를 내려놓고 다리를 조금만 뻗어요.',
    '두 발이 같은 높이에서 함께 움직이도록 해요.',
  ],
  'expanded-mat-half-roll-back': [
    '매트 앉아서 등 말기 준비',
    '무릎을 세워 앉고 두 손으로 허벅지 뒤를 받쳐요.',
    '발을 고정하고 골반을 뒤로 굴려 허리를 둥글게 만들어요.',
    '팔에 기대는 힘을 줄이며 엉덩이 위로 몸을 세워요.',
    '골반을 뒤로 굴리며 길게 내쉬고 몸을 세우며 들이쉬어 봐요.',
    '어깨부터 뒤로 넘어가면 범위를 줄이고 골반에서 움직임을 시작해요.',
    '허벅지 뒤를 잡고 골반만 조금 굴려요.',
    '발을 바닥에 붙인 채 손에 실린 무게를 조금씩 덜어요.',
  ],
  'expanded-reformer-elephant': [
    '리포머 엘리펀트',
    '강사가 풋바를 확인한 뒤 도움을 받아 캐리지에 서서 바를 짚어요.',
    '골반을 높이고 두 손을 고르게 누르며 다리로 캐리지를 밀어요.',
    '발뒤꿈치로 캐리지를 누르며 천천히 당겨 와요.',
    '캐리지를 밀고 당기는 동안에도 숨을 참지 않아요.',
    '강사와 캐리지가 멈춘 상태에서 시작해요. 어깨가 함께 뒤로 가면 밀어내는 거리를 줄여요.',
    '캐리지를 움직이지 않고 두 손과 뒤꿈치에 실린 무게를 살펴요.',
    '손의 위치를 그대로 두고 캐리지가 조용히 닫히게 해요.',
  ],
  'expanded-reformer-long-stretch': [
    '리포머 롱 스트레치',
    '바닥 플랭크를 익힌 뒤 강사와 풋바에 손을, 캐리지에 발을 놓아요.',
    '머리부터 발끝까지 길게 유지하며 캐리지를 조금 밀어요.',
    '앞꿈치로 캐리지를 눌러 가슴을 손 쪽으로 천천히 가져와요.',
    '팔로 버틸 때도 갈비뼈 양옆이 움직이도록 숨 쉬어요.',
    '풋바와 스프링은 강사와 확인해요. 골반이 처지거나 뒤꿈치가 내려가면 멈춰요.',
    '먼저 바닥에서 어깨와 골반을 나란히 유지하는 연습을 해요.',
    '돌아올 때 가슴과 골반이 함께 움직이게 해요.',
  ],
  'expanded-reformer-up-stretch': [
    '리포머 업 스트레치',
    '강사와 엘리펀트를 연습한 뒤 풋바를 짚고 골반을 높여요.',
    '발로 캐리지를 밀며 허벅지와 몸통 사이를 서서히 펴요.',
    '발로 지지하며 캐리지를 당겨 오고 골반을 다시 높여요.',
    '몸이 길어질 때도 숨을 쉬고 골반을 높일 때 천천히 내쉬어 봐요.',
    '골반이 갑자기 떨어지거나 허리가 꺾이면 멈추고 강사의 도움을 받아 돌아와요.',
    '두 손과 발로 지지한 채 캐리지를 짧게만 움직여요.',
    '처음 자세로 돌아올 때 풋바를 누르는 힘을 양손에 고르게 나눠요.',
  ],
  'expanded-reformer-long-back-stretch': [
    '리포머 뒤로 짚고 롱 백 스트레치',
    '강사와 몸 뒤를 짚는 연습을 한 뒤 풋바와 발의 지지를 확인해요.',
    '두 손으로 바를 누르며 골반을 들어 발을 멀리 보내요.',
    '팔꿈치를 부드럽게 굽혀 골반과 캐리지를 되돌려요.',
    '골반을 들며 숨을 내쉬어 봐요. 손으로 지지하는 동안에도 숨을 이어 가요.',
    '어깨가 귀에 붙거나 손목이 불편하면 멈춰요. 강사와 손을 짚는 위치를 다시 맞춰요.',
    '캐리지를 멈춘 채 강사와 몸 뒤에 손을 짚는 자세부터 익혀요.',
    '골반을 내릴 때 두 팔꿈치가 함께 굽혀지게 해요.',
  ],
  'expanded-reformer-arm-circles': [
    '리포머 무릎 대고 팔로 원 그리기',
    '강사와 무릎을 받칠 곳과 줄 길이를 맞춘 뒤 손잡이를 잡아요.',
    '골반은 무릎 위에 두고 두 팔을 앞에서 위로 들어요.',
    '팔을 옆으로 벌려 내리고 손이 몸 뒤로 넘어가기 전에 멈춰요.',
    '팔이 올라갈 때 갈비뼈 양옆으로 들이쉬고 내리며 내쉬어 봐요.',
    '손잡이에서 손가락이 떨어지거나 몸이 흔들리면 원을 작게 그려요.',
    '팔을 앞쪽으로 조금만 들어 손잡이의 당김을 확인해요.',
    '두 팔이 옆으로 돌아올 때 캐리지가 갑자기 끌려가지 않게 해요.',
  ],
  'expanded-reformer-rowing-sternum': [
    '리포머 로잉 1 · 가슴 앞에서 벌리기',
    '풋바를 등지고 다리를 뻗어 앉아 두 손잡이를 가슴 앞에 둬요.',
    '등을 뒤로 둥글게 말고 손잡이를 양옆으로 천천히 벌려요.',
    '두 손을 가슴 앞으로 가져오며 등을 세워요.',
    '등을 말며 내쉬어 봐요. 두 팔을 벌릴 때는 등을 넓게 두고 숨 쉬어요.',
    '손잡이를 벌리자마자 캐리지가 닫히면 멈추고 손바닥 전체가 닿는지 봐요.',
    '가슴 앞에서 손잡이를 잡은 채 골반만 조금 굴려요.',
    '팔을 벌릴 때도 등 모양과 캐리지 속도를 유지해요.',
  ],
  'expanded-reformer-rowing-90': [
    '리포머 로잉 2 · 팔꿈치 굽혀 뒤로 기울이기',
    '풋바를 등지고 앉아 손잡이를 잡고 팔꿈치를 어깨 앞에서 직각으로 굽혀요.',
    '팔꿈치 높이를 지키며 뒤로 기울였다가 몸을 세우며 팔을 뻗어요.',
    '등을 둥글게 숙이고 두 팔을 뒤에서 옆을 지나 앞으로 가져와요.',
    '뒤로 기울 때도 숨을 이어 가고 등을 말며 천천히 내쉬어요.',
    '팔꿈치가 내려가거나 등이 꺾이면 몸을 세우고 기울기를 줄여요.',
    '팔꿈치를 굽힌 채 몸을 조금 기울이고 되돌려요.',
    '몸통을 세우는 순간과 팔이 펴지는 순간을 맞춰요.',
  ],
  'expanded-reformer-rowing-from-chest': [
    '리포머 로잉 3 · 가슴에서 위로 밀기',
    '풋바를 보고 앉아 손잡이를 가슴 양옆에 둬요.',
    '상체를 곧게 편 채 두 손잡이를 사선 위로 밀어요.',
    '팔꿈치를 천천히 접고 두 손을 가슴 앞으로 가져와요.',
    '손을 밀며 내쉬어 봐요. 팔꿈치를 접을 때 갈비뼈 옆으로 들이쉬어요.',
    '몸을 뒤로 젖히거나 어깨를 올려 손을 높이지 않아요.',
    '양손을 가슴 앞쪽까지만 뻗어요.',
    '두 손이 같은 높이와 속도로 돌아오게 해요.',
  ],
  'expanded-reformer-rowing-from-hips': [
    '리포머 로잉 4 · 골반 옆에서 팔 들기',
    '풋바를 보고 다리를 뻗어 앉아 몸을 조금 숙이고 손잡이를 골반 옆에 둬요.',
    '손을 낮게 뻗다가 등을 세우며 팔을 머리 위로 올려요.',
    '등을 조금씩 말아 앞으로 숙이며 손을 골반 옆으로 내려요.',
    '등을 세우며 들이쉬고 앞으로 숙일 때 숨을 길게 내쉬어 봐요.',
    '등은 숙인 채 팔만 먼저 올라가면 손의 속도를 늦춰요.',
    '손을 낮게 뻗고 몸을 세우는 구간만 연습해요.',
    '올라갈 때 등과 팔의 속도를 맞춰요.',
  ],
  'expanded-reformer-rowing-shave': [
    '리포머 로잉 5 · 머리 뒤에서 팔 펴기',
    '풋바를 보고 앉아 팔꿈치를 벌리고 손잡이를 머리 뒤에 둬요.',
    '허리를 그대로 두고 양손을 사선 위로 뻗어요.',
    '팔꿈치를 넓게 굽혀 양손을 머리 뒤로 되돌려요.',
    '팔꿈치를 펴며 내쉬어 봐요. 가슴을 편하게 두고 다음 숨을 쉬어요.',
    '강사와 줄이 머리와 목에 닿지 않는지 확인해요. 허리가 젖혀지기 전에 멈춰요.',
    '팔꿈치를 조금만 펴고 손잡이를 천천히 되돌려요.',
    '두 팔꿈치가 함께 같은 높이에서 굽혀지게 해요.',
  ],
  'expanded-reformer-rowing-hug': [
    '리포머 로잉 6 · 가슴 앞에서 팔 모으기',
    '풋바를 보고 앉아 양손으로 손잡이를 감싸고 팔을 벌려요.',
    '팔꿈치를 조금 굽힌 채 두 손을 가슴 앞에 모아요.',
    '다시 팔을 천천히 벌리며 캐리지의 속도를 조절해요.',
    '양손을 모으며 숨을 내쉬고 다음 숨에 두 팔을 벌려요.',
    '손을 가깝게 모으려고 숨을 참게 되면 손 사이를 조금 띄워요.',
    '손잡이를 조금만 모았다가 되돌려요.',
    '팔을 벌리고 모을 때 같은 둥근 모양을 유지해요.',
  ],
  'expanded-reformer-hamstring-curl': [
    '리포머 롱박스에 엎드려 무릎 굽히기',
    '강사와 박스 고정과 발 고리를 확인한 뒤 무릎이 걸리지 않게 엎드려요.',
    '골반을 박스에 대고 무릎을 굽혀 뒤꿈치를 엉덩이 쪽으로 당겨요.',
    '발 고리가 느슨해지지 않게 다리를 천천히 펴요.',
    '뒤꿈치를 당기며 내쉬어 봐요. 다리를 펴면서 등과 옆구리로 숨 쉬어요.',
    '발 고리는 강사와 함께 걸고 벗어요. 골반이 먼저 들리면 뒤꿈치를 덜 당겨요.',
    '두 무릎을 조금만 접어 양발의 당김을 살펴요.',
    '무릎이 같은 속도로 펴지는지 느껴요.',
  ],
  'expanded-reformer-thigh-stretch': [
    '리포머 무릎 대고 허벅지 앞쪽 늘리기',
    '강사의 도움을 받아 무릎과 손잡이 위치를 맞추고 양팔을 뻗어요.',
    '정강이로 캐리지를 누르며 몸통과 허벅지를 함께 뒤로 기울여요.',
    '몸을 세우며 캐리지를 천천히 되돌려요.',
    '기울인 채로도 숨을 이어 가고 몸을 세울 때 천천히 내쉬어 봐요.',
    '엉덩이가 뒤꿈치에 가까워지면 기울기를 줄여요. 무릎이 불편하면 바로 멈춰요.',
    '무릎 위에 골반과 가슴이 나란히 오는 자세부터 익혀요.',
    '팔 높이를 고르게 두고 몸통과 허벅지를 함께 세워요.',
  ],
  'expanded-reformer-stomach-massage-hands-back': [
    '리포머 스터먹 마사지 · 뒤로 짚기',
    '풋바에 앞꿈치를 대고 앉아 두 손으로 뒤쪽 어깨받침을 짚어요.',
    '가슴을 세우고 양발로 캐리지를 밀어요.',
    '앉은키를 지키며 두 무릎을 함께 굽혀 돌아와요.',
    '발로 밀며 내쉬어 봐요. 돌아오며 가슴을 높게 두고 숨 쉬어요.',
    '풋바가 고정됐는지, 손바닥 지지가 편한지 먼저 살펴요. 팔꿈치를 잠그거나 어깨를 올리지 않아요.',
    '앉은 자세가 유지되는 만큼만 짧게 밀어요.',
    '다리가 펴진 구간에서 강사와 발목 움직임을 연결해요.',
  ],
  'expanded-reformer-single-leg-elephant': [
    '리포머 한 발 엘리펀트',
    '강사와 양발 엘리펀트를 익힌 뒤 도움을 받아 한 다리를 뒤로 뻗어요.',
    '골반을 나란히 두고 캐리지에 남은 발로 짧게 밀어요.',
    '딛고 있는 뒤꿈치로 캐리지를 당겨 온 뒤 두 발을 내려요.',
    '한 발을 든 동안에도 옆구리로 편하게 숨 쉬어요.',
    '한쪽 손이 가벼워지면 든 다리를 낮추고 강사와 양손의 지지를 다시 확인해요.',
    '두 발을 캐리지에 대고 엘리펀트를 연습해요.',
    '골반이 옆으로 돌아가지 않게 캐리지를 서서히 당겨 와요.',
  ],
  'expanded-cadillac-standing-butterfly': [
    '캐딜락 서서 팔 벌리며 옆으로 기울이기',
    '강사와 손잡이를 확인하고 스프링을 등진 채 양팔을 벌려요.',
    '한 손은 뒤쪽 아래로, 다른 손은 머리 너머로 보내며 옆으로 기울여요.',
    '양팔을 다시 벌리며 몸통을 세워요.',
    '위쪽 옆구리로 들이쉬고 돌아오며 편히 내쉬어 봐요.',
    '강사가 스프링과 클립을 점검해요. 아래 손이 갑자기 뒤로 당겨지면 위팔을 덜 넘겨요.',
    '두 팔을 벌린 채 좌우 손잡이의 당김부터 느껴요.',
    '몸을 세울 때 양팔이 같은 속도로 벌어지게 해요.',
  ],
  'expanded-cadillac-standing-fencing': [
    '캐딜락 옆으로 디디며 팔 뻗기',
    '기구 옆에 서서 강사와 당기는 방향을 확인하고 두 손잡이를 잡아요.',
    '한 발을 옆으로 디디며 무릎을 굽히고 그쪽으로 양팔을 뻗어요.',
    '발을 끌어오며 두 팔도 같은 속도로 접어요.',
    '내딛으며 숨을 내쉬고 돌아올 때 숨을 들이쉬어 봐요.',
    '강사와 스프링 연결을 확인해요. 발이 돌아오기 전에 몸이 뒤로 젖혀지면 보폭을 줄여요.',
    '팔을 몸 가까이에 두고 발을 옆으로 조금만 디뎌요.',
    '손잡이와 발이 함께 돌아오도록 속도를 맞춰요.',
  ],
  'expanded-cadillac-roll-back-biceps': [
    '캐딜락 롤백 바 · 팔꿈치 굽혀 들기',
    '기구를 마주 보고 손바닥이 위를 향하도록 바를 잡아요.',
    '팔꿈치를 굽히며 양팔을 들어 바를 가슴 앞으로 올려요.',
    '바가 떨어지지 않게 두 팔을 서서히 펴요.',
    '팔꿈치를 굽힐 때 내쉬어 봐요. 팔을 펴며 등 쪽으로 숨 쉬어요.',
    '강사와 바 아래쪽 스프링 연결을 확인해요. 바를 든 채 허리를 뒤로 젖히지 않아요.',
    '가슴 가까이까지 올리지 말고 양팔을 조금만 굽혀요.',
    '바를 내릴 때 양손 높이를 맞춰요.',
  ],
  'expanded-cadillac-roll-back-shave': [
    '캐딜락 롤백 바 · 사선 위로 밀기',
    '강사와 바의 높이를 맞추고 기구를 등진 채 양손으로 바를 잡아요.',
    '팔꿈치를 넓게 두고 바를 앞쪽 위로 밀어요.',
    '두 팔꿈치를 함께 굽히며 바를 천천히 가져와요.',
    '바를 밀며 내쉬어 봐요. 바가 돌아올 때 여유 있게 들이쉬어요.',
    '강사와 바의 이동 경로를 확인해요. 갈비뼈가 앞으로 나오기 전에 멈춰요.',
    '양손을 바에 고르게 대고 팔을 조금만 펴요.',
    '팔꿈치가 같은 각도로 접히며 바가 수평을 유지하게 해요.',
  ],
  'expanded-cadillac-roll-back-zip-up': [
    '캐딜락 롤백 바 · 몸 가까이 끌어올리기',
    '기구를 마주 보고 손등이 위로 오도록 바를 잡아요.',
    '팔꿈치를 옆으로 벌려 바를 몸 가까이 들어요.',
    '두 팔꿈치를 나란히 내리며 바의 속도를 조절해요.',
    '바를 들어 올리며 내쉬어 봐요. 어깨를 낮게 두고 다음 숨을 쉬어요.',
    '강사와 아래쪽 스프링을 확인해요. 어깨가 귀에 가까워지기 전에 멈춰요.',
    '바를 낮은 위치까지만 올려요.',
    '바를 내릴 때도 몸에서 멀어지지 않게 해요.',
  ],
  'expanded-cadillac-roll-back-side-arm': [
    '캐딜락 롤백 바 · 한 손으로 네모 그리기',
    '기구에 옆으로 서서 강사의 도움을 받아 가까운 손으로 바 가운데를 잡아요.',
    '바를 골반 높이로 내린 뒤 기둥 쪽으로 조금 뻗어요.',
    '가슴은 정면에 두고 바를 올렸다가 몸 쪽으로 당겨요.',
    '바의 방향이 바뀌는 순간에도 숨을 참지 않아요.',
    '강사가 스프링과 바의 경로를 확인해요. 한쪽 발이 가벼워지면 네모를 작게 그려요.',
    '강사의 도움을 받아 바를 조금만 내렸다가 올려요.',
    '네모의 모서리에서 손이 갑자기 끌려가지 않게 해요.',
  ],
  'expanded-cadillac-roll-back-thigh-stretch': [
    '캐딜락 롤백 바 · 무릎 대고 뒤로 기울이기',
    '강사와 바 잡을 거리를 정한 뒤 무릎을 대고 몸을 세워요.',
    '정강이로 테이블을 누르고 무릎부터 머리까지 한 줄로 기울여요.',
    '가슴과 허벅지를 함께 세우며 돌아와요.',
    '기울인 채로도 숨을 고르게 쉬고 몸을 세울 때 내쉬어 봐요.',
    '바를 놓지 않아요. 엉덩이가 뒤꿈치에 가까워지거나 허리가 꺾이면 덜 기울여요.',
    '몸을 곧게 세우고 손과 정강이에 실린 무게만 확인해요.',
    '돌아오는 순간 몸이 바에 끌려가지 않게 해요.',
  ],
  'expanded-cadillac-leg-springs-bicycle': [
    '캐딜락 다리 스프링 · 자전거 타기',
    '강사와 양발의 고리를 확인하고 누워서 무릎을 접어요.',
    '한 발을 멀리 내밀고 반대쪽 무릎을 접으며 번갈아 돌려요.',
    '두 다리를 같은 높이로 맞추고 무릎을 함께 접어요.',
    '다리를 한 번 바꿀 때마다 숨이 끊기지 않게 길게 쉬어요.',
    '발 고리와 스프링은 강사와 확인해요. 양 무릎이 같이 몸 쪽으로 오면 원을 작게 그려요.',
    '한쪽씩 뻗었다 접으며 다리가 지나갈 길을 익혀요.',
    '발이 교차하는 순간에도 골반을 나란히 둬요.',
  ],
  'expanded-cadillac-leg-springs-beats': [
    '캐딜락 다리 스프링 · 뒤꿈치 모으기',
    '등을 대고 누워 강사와 발 고리를 확인한 뒤 다리를 나란히 뻗어요.',
    '골반을 그대로 두고 다리를 조금 벌렸다가 뒤꿈치를 가볍게 모아요.',
    '두 뒤꿈치가 만난 곳에서 멈추고 무릎을 천천히 접어요.',
    '뒤꿈치가 모일 때마다 숨을 끊지 말고 길게 이어 가요.',
    '스프링이 출렁이거나 뒤꿈치가 한쪽으로 치우치면 다리를 덜 벌려요.',
    '두 다리를 같은 높이로 뻗고 멈춰 봐요.',
    '뒤꿈치가 항상 같은 가운데 지점에서 만나게 해요.',
  ],
  'expanded-cadillac-side-leg-springs-front-back': [
    '캐딜락 옆으로 누워 다리 앞뒤로 뻗기',
    '강사와 발 고리를 확인하고 옆으로 누워 위쪽 다리를 골반 높이에 둬요.',
    '골반을 포갠 채 다리를 앞으로 보냈다가 같은 높이로 뒤로 뻗어요.',
    '아래 다리와 나란해지면 멈춰요.',
    '다리를 앞뒤로 움직이는 동안 위쪽 옆구리로 편하게 숨 쉬어요.',
    '발이 뒤로 갈 때 가슴이 앞으로 쏠리거나 허리가 꺾이면 범위를 줄여요.',
    '발을 고리에 대고 두 다리가 나란한 자세부터 익혀요.',
    '앞뒤로 방향을 바꿀 때도 다리 높이를 유지해요.',
  ],
  'expanded-cadillac-side-leg-springs-up-down': [
    '캐딜락 옆으로 누워 다리 들기',
    '강사와 위쪽 발 고리를 확인하고 옆으로 누워 골반을 포개요.',
    '발끝을 멀리 보내며 골반이 따라 올라오기 전까지 다리를 들어요.',
    '두 다리가 가까워지도록 위쪽 다리를 천천히 내려요.',
    '발을 들 때 위쪽 옆구리로도 숨이 드는지 살펴요.',
    '위쪽 허리가 접히면 다리를 낮춰요. 스프링이 잡아당기는 방향은 강사와 확인해요.',
    '발을 위로 들기 전에 골반에서 멀리 뻗어요.',
    '무릎이나 발목이 먼저 떨어지지 않게 다리를 내려요.',
  ],
  'expanded-cadillac-kneeling-side-bend': [
    '캐딜락 푸시스루 바 · 무릎 대고 옆구리 늘리기',
    '강사와 상단 스프링과 안전장치를 확인해요. 옆으로 무릎을 꿇고 가까운 손으로 바를 잡아요.',
    '두 무릎을 고르게 누르고 바 쪽으로 옆구리를 기울여요.',
    '손으로 바를 계속 감싼 채 팔과 몸통을 함께 세워요.',
    '늘어나는 옆구리로 들이쉬고 돌아오며 내쉬어 봐요.',
    '강사가 바의 이동 경로를 지켜봐야 해요. 한쪽 무릎이 들리면 덜 기울여요.',
    '바를 움직이기 전 두 무릎에 무게를 고르게 실어요.',
    '바를 놓지 않고 돌아오는 속도를 조절해요.',
  ],
  'expanded-chair-swan': [
    '체어 엎드려 스완',
    '강사와 등 펴기를 익힌 뒤 좌판에 엎드려 양손으로 페달을 짚어요.',
    '다리를 뒤로 뻗고 페달이 올라올 때 가슴을 앞으로 길게 보내요.',
    '페달을 천천히 누르며 몸통을 내려요.',
    '가슴을 펴며 들이쉬고 페달을 누르며 천천히 내쉬어요.',
    '체어와 페달을 강사가 확인해요. 다리가 들리며 골반이 앞으로 쏠리면 가슴을 덜 들어요.',
    '강사가 받쳐 주는 동안 페달을 짚고 무게를 나누는 연습을 해요.',
    '양손으로 페달을 누르는 속도와 가슴이 내려오는 속도를 맞춰요.',
  ],
  'expanded-chair-kneeling-push-down': [
    '체어 무릎 대고 양손으로 페달 누르기',
    '강사와 함께 좌판에 무릎을 대고 몸을 말아 페달을 짚어요.',
    '무릎 위에 골반을 두고 등을 둥글게 한 채 페달을 조금 눌러요.',
    '손을 떼지 말고 페달이 올라오는 속도를 늦춰요.',
    '등을 둥글게 유지하면서 등 뒤로 숨을 들여보내요.',
    '강사가 곁에서 도와줘야 해요. 무릎이 좌판 가장자리로 밀리면 바로 멈춰요.',
    '강사가 페달을 받친 상태에서 양손의 위치를 확인해요.',
    '페달이 올라올 때 골반이 뒤꿈치 쪽으로 밀리지 않게 해요.',
  ],
  'expanded-chair-push-down-front': [
    '체어 서서 양손으로 페달 누르기',
    '강사와 페달까지의 거리를 정한 뒤 서서 등을 말아 양손을 대요.',
    '발바닥을 바닥에 붙이고 양손으로 페달을 짧게 눌러요.',
    '손으로 페달이 올라오는 속도를 조절하고 멈추면 등을 세워요.',
    '페달을 누르며 내쉬어 봐요. 돌아올 때는 둥근 등 쪽으로 들이쉬어요.',
    '뒤꿈치가 뜨거나 손이 미끄러지면 강사와 위치를 다시 맞춰요. 페달이 멈출 때까지 손을 두세요.',
    '양손을 짚고 두 발로 계속 서 있을 수 있는지 확인해요.',
    '등의 곡선을 유지하며 페달을 천천히 되돌려요.',
  ],
  'expanded-chair-push-down-one-arm': [
    '체어 서서 한 손으로 페달 누르기',
    '강사와 양손 누르기를 익힌 뒤 체어 앞에서 등을 말아 한 손을 페달에 대요.',
    '골반을 가운데에 두고 팔꿈치를 몸 가까이에서 펴며 페달을 눌러요.',
    '페달을 천천히 올려 멈춘 뒤 등을 세워요.',
    '한 손으로 밀 때 숨을 내쉬어 봐요. 돌아오며 등에 숨을 채워요.',
    '반대 발뒤꿈치가 가벼워지면 덜 눌러요. 강사와 함께 페달이 멈춘 것을 확인한 뒤 손을 바꿔요.',
    '먼저 양손을 짚고 페달을 눌러 봐요.',
    '몸통이 손을 짚은 쪽으로 쏠리지 않게 천천히 되돌려요.',
  ],
  'expanded-chair-side-pull-up': [
    '체어 옆으로 서서 골반 들기',
    '강사와 양손으로 몸을 지지하는 연습을 하고 도움을 받아 옆으로 서요.',
    '한 손으로 좌판을 밀며 골반과 페달을 조금 들어요.',
    '발로 페달을 천천히 누르고 강사의 도움을 받아 다시 양손을 짚어요.',
    '몸을 지지하는 동안에도 숨이 끊기지 않는지 확인해요.',
    '페달에 오르내릴 때 강사가 도와줘야 해요. 손에 무게가 갑자기 쏠리면 멈춰요.',
    '양손으로 좌판을 짚고 강사와 발의 위치부터 맞춰요.',
    '강사의 도움을 받으며 페달을 낮추는 속도를 조절해요.',
  ],
  'expanded-chair-long-back-arm': [
    '체어 등지고 양손으로 페달 누르기',
    '체어를 등지고 바닥에 앉아 강사가 낮춘 페달에 두 손을 올려요.',
    '가슴을 편 채 두 손으로 페달을 조금 눌러요.',
    '손을 그대로 두고 페달이 올라오는 속도를 조절해요.',
    '어깨를 움츠리지 말고 가슴을 편 채 부드럽게 숨 쉬어요.',
    '팔이 뒤로 밀려 어깨가 불편하면 멈추고 강사와 페달을 되돌려요.',
    '강사가 페달을 받쳐 줄 때 양손을 올리는 자세만 익혀요.',
    '가슴이 앞으로 기울지 않게 페달을 천천히 내리고 올려요.',
  ],
  'expanded-chair-table': [
    '체어 골반 들고 발로 페달 누르기',
    '강사와 손발 위치를 맞추고 양손으로 좌판을 짚어 엉덩이를 들어요.',
    '골반 높이를 그대로 두고 두 발로 페달을 조금 눌러요.',
    '페달을 천천히 올려 멈춘 다음 좌판에 앉아요.',
    '골반을 든 채로도 숨을 고르게 쉬어요. 발로 밀 때 내쉬어 봐요.',
    '강사가 스프링과 발의 지지를 확인해요. 페달을 누르며 골반이 떨어지면 조금 덜 눌러요.',
    '강사와 함께 좌판을 누르고 골반만 조금 들어요.',
    '페달이 올라올 때도 어깨에 기대지 않고 가슴을 펴요.',
  ],
  'expanded-chair-mermaid-kneeling': [
    '체어 옆에 무릎 대고 머메이드',
    '체어 옆에 무릎을 꿇고 가까운 손으로 페달을 짚어요.',
    '반대 팔을 길게 뻗고 옆으로 기울이며 페달을 눌러요.',
    '페달이 올라오는 속도를 조절하며 머리와 가슴을 함께 세워요.',
    '위쪽 옆구리로 숨을 들이쉬고 몸을 세우며 내쉬어요.',
    '강사와 페달 높이를 확인해요. 한쪽 무릎이 들리면 골반을 두 무릎 가운데로 되돌려요.',
    '양 무릎을 고르게 대고 페달만 조금 눌러 봐요.',
    '위팔과 몸통을 함께 세우고 페달을 조용히 멈춰요.',
  ],
  'expanded-chair-single-arm-twist': [
    '체어 한 손으로 페달 누르며 회전하기',
    '강사와 앉은 자세를 확인하고 한 손을 뒤쪽 페달에 대요.',
    '다리를 앞에 뻗고 가슴을 돌리며 페달을 눌러요.',
    '몸을 돌린 채 페달과 상체를 함께 올린 다음 정면으로 돌아와요.',
    '가슴을 돌리며 내쉬어 봐요. 페달이 올라올 때도 숨을 이어 가요.',
    '다리가 벌어지거나 한쪽 엉덩이가 뜨면 덜 돌아요. 손은 페달이 멈춘 뒤 떼요.',
    '페달을 누르기 전에 가슴을 조금 돌렸다가 돌아와요.',
    '앉은 자리를 그대로 유지하며 페달을 낮췄다 올려요.',
  ],
  'expanded-chair-horseback': [
    '체어 걸터앉아 페달 누르기',
    '강사의 도움을 받아 좌판에 걸터앉고 양손으로 페달을 짚어요.',
    '허벅지로 좌판을 감싸고 페달을 누르며 엉덩이를 조금 들어요.',
    '양손으로 페달의 속도를 조절하며 천천히 앉아요.',
    '페달을 누르며 내쉬어 봐요. 엉덩이가 내려올 때도 숨을 이어 가요.',
    '강사의 도움을 받아 오르내려요. 엉덩이를 들려고 발끝을 바깥으로 돌리지 않아요.',
    '강사가 페달을 받쳐 주는 동안 좌판에 걸터앉아 균형을 확인해요.',
    '팔에 무게가 갑자기 쏠리지 않게 페달을 천천히 되돌려요.',
  ],
  'expanded-barrel-arm-circles': [
    '바렐에 기대어 팔로 원 그리기',
    '준비 운동을 마친 뒤 강사의 도움을 받아 바렐에 등을 대고 가로대를 디뎌요.',
    '손을 천장으로 뻗고 머리 쪽을 지나 양옆으로 벌려요.',
    '손을 골반 쪽으로 돌린 뒤 다시 천장으로 뻗어요.',
    '팔을 벌리며 들이쉬고 골반 쪽으로 돌리며 내쉬어 봐요.',
    '강사와 가로대 고정과 발 지지를 확인해요. 한쪽 등이 뜨면 원을 줄여요.',
    '등을 받친 채 양팔을 천장 쪽으로만 뻗어요.',
    '원이 돌아가는 동안 두 손이 나란한 높이를 지나게 해요.',
  ],
  'expanded-barrel-arm-hug': [
    '바렐에 기대어 두 팔 모으기',
    '등 펴기를 익히고 강사와 발 디딜 가로대를 확인한 뒤 등을 기대요.',
    '팔을 펼쳤다가 팔꿈치를 부드럽게 굽혀 가슴 앞에서 모아요.',
    '어깨를 편하게 두고 팔을 다시 벌려요.',
    '들이쉬며 팔을 벌리고 내쉬며 가슴 앞에 모아요.',
    '강사의 도움을 받아 오르내려요. 어깨가 귀에 가까워지면 팔을 덜 벌려요.',
    '가슴 앞에서 양손을 조금만 벌렸다 모아요.',
    '두 팔을 벌려도 등이 바렐에 고르게 닿아 있게 해요.',
  ],
  'expanded-barrel-arm-up-down': [
    '바렐에 기대어 두 팔 들고 내리기',
    '강사와 등 펴기를 연습한 뒤 바렐에 등을 대고 두 손을 골반 옆에 둬요.',
    '양팔을 함께 들어 머리 쪽으로 둥글게 보내요.',
    '등 아래쪽을 바렐에 댄 채 두 팔을 천천히 내려요.',
    '팔을 올리며 옆구리로 들이쉬고 내리며 내쉬어 봐요.',
    '강사와 발을 디딜 곳을 확인해요. 팔을 더 보내려고 갈비뼈를 내밀지 않아요.',
    '양팔을 천장 쪽까지만 올려요.',
    '팔을 내려놓는 순간까지 목과 어깨를 편하게 유지해요.',
  ],
  'expanded-barrel-back-stretch': [
    '바렐에 기대어 등 펴기',
    '등을 펴는 준비 운동을 한 뒤 강사와 양발의 지지를 확인하고 바렐에 기대요.',
    '목을 길게 두고 두 팔을 머리 쪽으로 보내요.',
    '팔을 가슴 쪽으로 가져오고 강사의 도움을 받아 돌아와요.',
    '가슴을 열며 들이쉬고 팔을 가슴 쪽으로 가져오며 내쉬어 봐요.',
    '뒤를 보려고 턱을 들지 않아요. 강사의 도움 없이 몸을 뒤로 넘기지 않아요.',
    '팔을 가슴 가까이에 두고 등이 바렐에 닿는 느낌을 살펴요.',
    '양팔을 움직일 때에도 양발로 가로대를 고르게 디뎌요.',
  ],
  'expanded-barrel-big-leg-circles': [
    '바렐 양다리로 원 그리기',
    '작은 원부터 익힌 뒤 강사의 도움을 받아 등을 대고 가로대를 잡아요.',
    '골반이 기울기 전까지 두 다리를 벌려 양옆으로 원을 그려요.',
    '다리를 모아 발을 바닥에 놓고 강사와 함께 일어나요.',
    '원을 그리는 동안 양손에 힘이 몰려 숨을 참지 않는지 살펴요.',
    '강사가 곁에서 도와줘야 해요. 손이 풀리거나 다리가 한쪽으로 쏠리면 멈춰요.',
    '강사와 손과 등의 지지를 확인하고 작은 원만 그려요.',
    '두 다리가 동시에 가운데로 돌아오게 속도를 맞춰요.',
  ],
  'expanded-barrel-horseback-jockey': [
    '바렐 걸터앉아 등 말기 준비',
    '강사의 도움을 받아 바렐에 걸터앉고 무릎을 굽혀요.',
    '허벅지를 바렐에 붙이고 등은 둥글게, 두 손은 앞으로 보내요.',
    '팔꿈치를 접고 손을 몸 쪽으로 당기며 등을 세워요.',
    '등을 둥글게 말며 내쉬고 다시 세우며 들이쉬어요.',
    '강사의 도움을 받아 오르내려요. 무릎이 벌어지며 앞으로 쏠리면 손을 몸 가까이 둬요.',
    '양 허벅지가 바렐에 고르게 닿은 자세부터 익혀요.',
    '등을 세울 때 앉은 자리가 앞뒤로 밀리지 않게 해요.',
  ],
  'expanded-barrel-horseback': [
    '바렐 걸터앉아 엉덩이 들기',
    '강사와 균형 잡기를 연습한 뒤 바렐에 걸터앉아요.',
    '허벅지로 바렐을 감싸며 팔을 앞으로 뻗고 엉덩이를 조금 들어요.',
    '허벅지를 그대로 대고 천천히 앉아요.',
    '엉덩이를 들며 내쉬어 봐요. 다시 앉는 동안에도 숨을 이어 가요.',
    '강사가 곁에서 도와줘야 해요. 한쪽 무릎이 먼저 벌어지면 바로 앉아요.',
    '바렐에 앉은 채 허벅지의 지지와 팔의 방향을 확인해요.',
    '몸이 앞으로 쏠리지 않게 엉덩이를 조용히 내려요.',
  ],
  'expanded-barrel-swimming': [
    '바렐 스위밍',
    '강사와 등 펴기와 균형 잡기를 익힌 뒤 도움을 받아 바렐에 엎드려요.',
    '오른팔과 왼다리를 서로 멀리 뻗은 뒤 양쪽을 바꿔요.',
    '팔다리를 나란히 두고 멈춘 뒤 강사의 도움을 받아 내려와요.',
    '팔과 다리를 번갈아 뻗으면서도 숨은 길게 이어 가요.',
    '배가 양쪽에서 번갈아 뜨면 팔다리를 낮춰요. 바렐에 혼자 오르내리지 않아요.',
    '강사가 몸을 받쳐 주는 동안 팔이나 다리만 따로 뻗어요.',
    '팔과 다리가 바뀌어도 골반은 바렐에 고르게 닿게 해요.',
  ],
};

// Only phases that differ from the base are stored. Missing entries use the
// base demonstration, without asking the student to improvise a new support.
const variationNotes: Readonly<
  Record<string, readonly [movement: string, setup?: string, finish?: string]>
> = {
  'original-reformer-supine-breath--var-miniball': [
    '숨을 들이쉬며 양팔로 작은 호를 그려요.',
    '캐리지를 멈추고 발을 받친 뒤 무릎 사이에 미니볼을 가볍게 끼워요.',
  ],
  'original-mat-rib-breath--var-roller': [
    '숨을 들이며 갈비뼈 양옆이 넓어지는지 살펴봐요.',
    '긴 롤러를 등 아래 세로로 놓고 머리와 골반을 받친 뒤 무릎을 세워 손과 발을 바닥에 둬요.',
  ],
  'original-mat-rib-breath--var-band': [
    '숨을 들이며 갈비뼈 양옆이 넓어지는지 살펴봐요.',
    '누워서 두 손을 가슴 위로 뻗고 어깨너비로 잡은 밴드를 살짝 팽팽하게 해요.',
  ],
  'original-reformer-parallel-footwork--var-circle': [
    '양발로 풋바를 고르게 누르면서 무릎을 나란히 펴요.',
    '양발을 나란히 놓고 무릎 바로 위 허벅지 안쪽에 링의 두 패드를 대요.',
  ],
  'original-reformer-parallel-footwork--var-pulse': [
    '두 발로 풋바를 밀고 숨을 내쉬며 무릎을 조금 접었다 부드럽게 다시 펴요.',
  ],
  'original-mat-pelvic-clock--var-miniball': [
    '골반을 배꼽 쪽으로 조금 기울여요.',
    '무릎 안쪽에 작은 공을 가볍게 끼우고 두 발을 나란히 둬요.',
  ],
  'original-mat-pelvic-clock--var-roller': [
    '골반을 배꼽 쪽으로 조금 기울여요.',
    '세로로 둔 롤러에 머리부터 골반까지 기대고 무릎을 세워 손발로 바닥을 짚어요.',
  ],
  'original-barrel-supported-ankle--var-pulse': [
    '두 앞꿈치를 바닥에 붙이고 뒤꿈치를 나란히 들어 조금 내렸다가 다시 올려요.',
  ],
  'original-reformer-supported-bridge--var-circle': [
    '캐리지를 움직이지 않고 꼬리뼈부터 살짝 말아 골반을 들어요.',
    '헤드레스트를 평평하게 내리고 양발을 딛고 허벅지 사이에 링을 가볍게 끼워요.',
  ],
  'original-reformer-supported-bridge--var-pulse': [
    '캐리지는 멈춘 채 골반을 조금만 들었다가 낮추고 숨을 내쉬며 다시 들어요.',
  ],
  'original-reformer-supported-bridge--var-hold': [
    '골반을 낮게 들어 두 무릎이 나란한 높이에서 편하게 숨을 이어 가요.',
  ],
  'original-mat-ankle-reach--var-toningball': [
    '발 앞쪽으로 바닥을 누르며 뒤꿈치를 천천히 들어요.',
    '두 발로 선 뒤 양손에 가벼운 공을 하나씩 들고 허벅지 옆에 둬요.',
  ],
  'original-mat-ankle-reach--var-pulse': [
    '뒤꿈치를 들고 양쪽을 함께 조금씩 내렸다 올리며 세 번 움직여요.',
  ],
  'original-cadillac-table-ankle--var-pulse': [
    '뒤꿈치를 두고 두 발등을 몸 쪽으로 당겼다가 발끝을 멀리 짧게 뻗어 다시 당겨요.',
  ],
  'original-chair-seated-pedal-press--var-toningball': [
    '앉은 자리를 유지하며 두 발로 페달을 함께 눌러요.',
    '강사와 페달과 스프링을 확인하고 양발을 올린 뒤 토닝볼을 양손에 하나씩 들고 팔을 내려요.',
  ],
  'original-chair-seated-pedal-press--var-pulse': [
    '두 발로 함께 눌러 페달이 조금 올라오는 힘을 느낀 뒤 발을 떼지 않고 다시 눌러요.',
  ],
  'original-chair-seated-pedal-press--var-single-leg': [
    '강사 도움을 받아 오른발을 페달에서 띄우고 왼발로만 페달을 조금 눌러요.',
    '강사와 두 발로 먼저 눌러 보고 한 발로 쓰는 페달의 위치와 스프링을 확인해요.',
    '왼발로 페달이 올라오는 속도를 조절하고 완전히 멈춘 뒤 강사와 두 발을 다시 놓아요.',
  ],
  'original-barrel-seated-spine-reach--var-hold': [
    '두 발이 가로대에 닿은 상태에서 몸통을 조금 뒤로 기울여 양쪽 발의 당김을 느끼며 숨 쉬어요.',
  ],
  'original-barrel-seated-spine-reach--var-prep': [
    '강사 도움을 받아 두 발을 고정한 채 몸통을 뒤로 살짝만 기울여요.',
  ],
  'original-reformer-supine-arm-press--var-hold': [
    '두 발을 받친 채 손을 허벅지 옆에 내려놓고 편히 호흡하며 줄의 움직임을 살펴요.',
  ],
  'original-reformer-supine-arm-press--var-light-spring': [
    '강사와 장력을 확인한 뒤 두 발을 받치고 손을 천천히 골반 쪽으로 보내요.',
  ],
  'original-mat-bridge--var-circle': [
    '양발을 고르게 누르며 골반부터 천천히 들어요.',
    '누워서 무릎을 세우고 관절 바로 위의 허벅지 안쪽에 링을 가볍게 끼워요.',
  ],
  'original-mat-bridge--var-pulse': [
    '골반을 들어 올린 뒤 조금 내렸다가 제자리로 올리기를 세 번 해요.',
  ],
  'original-mat-bridge--var-hold': [
    '골반을 들고 고개를 가운데 둔 채 양발이 고르게 눌리는 높이에서 머물러요.',
  ],
  'original-cadillac-table-bridge--var-hold': [
    '양발과 윗등이 고르게 닿은 채 골반을 조금 말아 올리고 편안히 숨 쉬어요.',
    '강사와 골반을 굴리는 동작을 먼저 익혀요. 양발을 테이블에 놓고 무릎을 세워요. 양팔은 몸 옆에 둬요.',
  ],
  'original-chair-alternating-pedal--var-toningball': [
    '양손은 몸 옆에 두고 한쪽 발로 페달을 누르며 반대 발을 따라 올려요.',
    '강사와 페달이 따로 움직이는지 확인하고 양발을 올린 뒤 양손으로 토닝볼을 하나씩 들어요.',
  ],
  'original-chair-alternating-pedal--var-pulse': [
    '한쪽 페달을 조금 눌렀다 올라오는 힘을 받아 주고 두 발을 댄 채 같은 쪽으로 짧게 다시 눌러요.',
  ],
  'original-chair-alternating-pedal--var-prep': [
    '한 발로 살짝 누르고 반대쪽 발은 페달이 올라오는 만큼만 함께 올려요.',
  ],
  'original-barrel-supported-arm-reach--var-pulse': [
    '왼손과 두 발을 두고 오른손을 앞으로 뻗어 손끝을 조금 가까이 했다 다시 멀리 보내요.',
    '두 발로 바닥을 딛고 왼손으로 고정된 가로대를 짚어요.',
  ],
  'original-barrel-supported-arm-reach--var-hold': [
    '왼손을 고정된 곳에 대고 오른쪽 손끝을 뻗어 뒤꿈치가 바닥에 남은 채 잠깐 숨 쉬어요.',
    '두 발로 바닥을 딛고 왼손을 고정된 지지대에 올려요.',
  ],
  'original-reformer-seated-row--var-rotation': [
    '양팔을 당긴 뒤 어깨 높이를 맞추고 가슴만 조금 돌렸다 정면으로 와요.',
  ],
  'original-mat-heel-slide--var-rotation': [
    '뒤꿈치를 조금 밀고 골반을 나란히 둔 채 가슴과 시선을 살짝 돌렸다가 가운데로 와요.',
  ],
  'original-mat-heel-slide--var-pulse': [
    '무릎이 다 펴지기 전에 뒤꿈치를 살짝 당겼다 밀기를 세 번 해요.',
  ],
  'original-cadillac-table-knee-fold--var-pulse': [
    '한 발을 딛고 반대 무릎을 살짝 들어 발끝이 테이블 가까이 왔다가 다시 가볍게 뜨게 해요.',
  ],
  'original-cadillac-table-knee-fold--var-hold': [
    '한 발을 테이블에서 살짝 떼고 두 엉덩이가 고르게 닿은 자리에서 숨을 고르세요.',
  ],
  'original-chair-seated-knee-lift--var-hold': [
    '한쪽 발을 살짝 들어 두 엉덩이가 닿은 높이에서 잠시 숨을 고르세요.',
  ],
  'original-barrel-standing-rotation--var-pulse': [
    '두 발과 골반을 앞에 두고 가슴을 조금 돌려 정면 쪽으로 살짝 왔다가 다시 돌아요.',
  ],
  'original-barrel-standing-rotation--var-hold': [
    '골반을 정면에 두고 가슴만 조금 돌려 양쪽 발바닥이 고르게 닿은 채 호흡해요.',
  ],
  'original-reformer-side-lying-press--var-pulse': [
    '위쪽 발로 풋바를 밀고 무릎을 작게 굽혔다 펴며 숨을 내쉬어요.',
  ],
  'original-reformer-side-lying-press--var-hold': [
    '위쪽 뒤꿈치로 밀고 골반이 포개진 지점에서 멈춰 옆구리로 숨을 쉬어요.',
  ],
  'original-mat-knee-fold--var-hold': [
    '한쪽 무릎을 접은 채 발을 들어 양쪽 골반 앞의 높이를 살피며 머물러요.',
  ],
  'original-cadillac-seated-roll-back--var-circle': [
    '두 팔꿈치를 길게 두고 링이 기울지 않는 범위에서 골반을 뒤쪽으로 살짝 굴려요.',
    '강사와 양발을 기둥에 대고 허벅지 사이에 링을 받친 뒤 롤백 바를 두 손으로 잡아요.',
  ],
  'original-chair-seated-arm-arc--var-rotation': [
    '두 팔을 둥글게 올리고 내쉬며 가슴을 조금 돌려 양발이 처음 방향에 그대로 있는지 봐요.',
    '',
    '가슴을 정면으로 돌린 뒤 양팔을 천천히 내려요.',
  ],
  'original-barrel-standing-hip-extension--var-hold': [
    '가로대를 잡은 채 서 있는 발에 중심을 두고 다른 발을 낮게 뒤로 뻗어 잠시 숨 쉬어요.',
  ],
  'original-reformer-box-swan-prep--var-hold': [
    '박스에 골반을 둔 채 가슴을 조금 들고 뒷목의 길이를 유지하며 숨을 이어요.',
  ],
  'original-reformer-box-swan-prep--var-prep': [
    '앞을 보려고 고개를 들지 말고 가슴을 박스 앞쪽으로 가볍게 밀어 봐요.',
  ],
  'original-mat-chest-lift--var-circle': [
    '숨을 내쉬며 머리와 가슴을 함께 조금 들어요.',
    '무릎 위 허벅지 안쪽에 링을 살짝 끼우고 두 손으로 머리 뒤를 받쳐요.',
  ],
  'original-mat-chest-lift--var-pulse': [
    '머리를 손에 맡기고 가슴을 조금 든 뒤 살짝 낮췄다 말아 올리기를 세 번 해요.',
  ],
  'original-mat-chest-lift--var-hold': [
    '머리 뒤를 받치며 가슴을 조금 말아 올려 목이 편안한 높이에 머물러요.',
  ],
  'original-cadillac-arm-spring-press--var-prep': [
    '두 발을 테이블에 두고 양손을 허벅지 쪽으로 조금만 내려요.',
  ],
  'original-chair-seated-spine-twist--var-hold': [
    '두 발을 딛고 가슴과 팔을 조금 돌린 뒤 무릎을 정면에 둔 채 숨을 고르세요.',
  ],
  'original-chair-seated-spine-twist--var-pulse': [
    '가슴을 한쪽으로 조금 돌렸다 살짝 되돌리고 가슴을 따라 두 팔과 시선을 다시 옮겨요.',
  ],
  'original-barrel-standing-side-reach--var-pulse': [
    '가로대를 짚은 채 바깥쪽 발끝을 길게 뻗어 골반을 두고 다리만 짧게 오르내려요.',
  ],
  'original-barrel-standing-side-reach--var-hold': [
    '옆으로 다리를 낮게 뻗고 가로대를 가볍게 잡은 채 서 있는 발 전체를 느끼며 숨 쉬어요.',
  ],
  'original-mat-single-leg-stretch--var-rotation': [
    '한쪽 다리를 뻗고 가슴과 시선을 접은 무릎 쪽으로 조금 돌렸다가 가운데로 와요.',
  ],
  'original-cadillac-seated-rotation--var-hold': [
    '골반과 두 발을 그대로 둔 채 가슴과 양팔을 한쪽으로 조금 돌린 다음 천천히 숨 쉬어요.',
  ],
  'original-cadillac-seated-rotation--var-pulse': [
    '두 팔을 넓게 두고 가슴을 돌렸다 조금 되돌린 뒤 손끝과 함께 같은 쪽으로 다시 돌아요.',
  ],
  'original-chair-sit-to-stand--var-pulse': [
    '앞으로 기울여 일어서며 무릎을 살짝 접었다 다시 펴고 두 발로 고르게 서요.',
  ],
  'original-barrel-supported-swan--var-hold': [
    '두 발을 받치고 가슴을 앞으로 길게 들어 골반이 고르게 닿은 낮은 높이에서 숨 쉬어요.',
    '강사와 매트에서 가슴을 낮게 뻗어 봐요. 강사와 발을 디딜 곳을 확인하고 골반을 바렐에 대고 엎드려요.',
  ],
  'original-mat-seated-arm-reach--var-circle': [
    '어깨뼈가 갈비뼈를 따라가게 두고 손을 앞쪽으로 뻗어요.',
    '두 엉덩이로 고르게 앉아 가슴 앞에서 양 손바닥 사이에 링을 가볍게 잡아요.',
  ],
  'original-mat-seated-arm-reach--var-rotation': [
    '두 팔을 앞으로 뻗고 가슴과 시선을 함께 조금 돌린 뒤 정면으로 돌아와요.',
  ],
  'original-mat-seated-arm-reach--var-one-arm': [
    '한 손만 앞으로 뻗고 반대쪽 어깨와 골반은 처음 방향에 둬요.',
    '',
    '뻗은 손을 내리고 처음 자세에서 반대 손도 뻗어 봐요.',
  ],
  'original-cadillac-side-leg-reach--var-hold': [
    '골반을 포개고 위쪽 발끝을 길게 뻗어 아래 다리에서 살짝 띄운 채 편하게 숨 쉬어요.',
  ],
  'original-chair-supported-calf-raise--var-pulse': [
    '고정 지지대를 잡고 두 뒤꿈치를 함께 들어 조금 내렸다 다시 들어요.',
  ],
  'original-chair-supported-calf-raise--var-hold': [
    '두 뒤꿈치를 나란히 들어 양손이 가볍게 닿은 높이에서 편하게 숨 쉬어요.',
  ],
  'original-barrel-supported-side-bend--var-hold': [
    '두 발이 고정된 채 바렐 곡면에 옆구리를 살짝 기대고 두 팔을 길게 뻗어 숨을 이어요.',
  ],
  'original-barrel-supported-side-bend--var-pulse': [
    '강사와 옆구리를 곡면에 대고 위쪽 갈비뼈를 골반 쪽으로 조금 당겼다 편 뒤 다시 기울여요.',
  ],
  'original-mat-band-row--var-rotation': [
    '팔꿈치를 당기고 밴드가 가볍게 당기는 범위에서 가슴을 조금 돌렸다가 정면으로 와요.',
  ],
  'original-cadillac-quadruped-slide--var-hold': [
    '왼손과 두 무릎을 그대로 두고 오른손을 앞으로 조금 밀어 손바닥이 붙은 채 숨을 고르세요.',
  ],
  'original-chair-incline-support--var-hold': [
    '강사와 고정 좌면을 짚고 한 발씩 뒤로 옮긴 뒤 몸을 길게 펴고 잠시 숨을 고르세요.',
    '강사와 벽을 짚고 몸을 길게 펴는 자세를 먼저 익혀요. 강사와 손을 짚어도 되는 고정 좌면을 확인해요.',
  ],
  'original-mat-side-leg-lift--var-miniball': [
    '발목으로 공을 가볍게 감싸고 두 다리를 함께 조금 들어요.',
    '옆으로 누워 머리를 받쳐요. 양 발목 사이에 공을 끼우고 위쪽 손으로 바닥을 짚어요.',
    '두 발목 사이를 그대로 유지하며 두 다리를 천천히 내려놔요. 반대쪽도 해 봐요.',
  ],
  'original-mat-side-leg-lift--var-pulse': [
    '위쪽 다리를 길게 들어 골반 높이를 바꾸지 않고 살짝 내렸다 올리기를 세 번 해요.',
  ],
  'original-mat-side-leg-lift--var-hold': [
    '위쪽 다리를 조금 들어 발뒤꿈치를 멀리 보내며 두 골반을 포개고 머물러요.',
  ],
  'original-cadillac-prone-back-reach--var-hold': [
    '양팔을 뒤로 길게 보내 가슴을 낮게 뻗고 골반이 테이블에 닿은 채 숨 쉬어요.',
    '강사와 엎드려 가슴을 길게 뻗는 연습부터 해요. 바나 스프링을 사용하지 않고 테이블 가운데에 엎드려요.',
  ],
  'original-chair-seated-back-reach--var-pulse': [
    '좌면에 손을 가볍게 대고 뒷목을 길게 두며 가슴을 앞으로 짧게 뻗었다 살짝 낮춰요.',
    '강사와 가슴을 낮게 뻗는 연습을 해요. 양발을 고르게 딛고 체어에 편안히 앉아요.',
  ],
  'original-mat-clam--var-loopband': [
    '발은 그대로 두고 위쪽 무릎을 열어요.',
    '무릎 위 허벅지에 고리 밴드를 두르고 옆으로 누워 무릎을 굽혀 발을 맞대요.',
  ],
  'original-mat-clam--var-hold': ['발을 맞댄 채 위쪽 무릎을 열고 골반이 포개진 범위에서 머물러요.'],
  'original-mat-clam--var-pulse': [
    '위쪽 무릎을 열고 두 발은 붙인 채 살짝 닫았다 열기를 세 번 해요.',
  ],
  'original-cadillac-seated-side-reach--var-rotation': [
    '왼손을 짚고 오른팔을 들어 왼쪽으로 조금 기울인 뒤 내쉬며 팔과 가슴을 함께 살짝 돌려요.',
    '',
    '가슴을 정면으로 돌린 뒤 몸을 세우고 오른팔을 내려요.',
  ],
  'original-mat-quadruped-reach--var-roller': [
    '한쪽 손끝으로 바닥을 쓸듯이 앞으로 뻗어요.',
    '강사와 함께 정강이 밑에 롤러를 가로로 받치고 두 손과 두 무릎으로 먼저 균형을 잡아요.',
  ],
  'original-mat-quadruped-reach--var-hold': [
    '한 손을 바닥 가까이 뻗고 반대 손으로 매트를 밀며 머물러요.',
  ],
  'original-mat-forearm-plank--var-hold': [
    '두 팔뚝을 매트에 대고 머리부터 무릎까지 길게 뻗은 채 머물러요.',
  ],
  'original-mat-forearm-plank--var-prep': [
    '무릎을 조금 앞으로 옮기고 팔뚝으로 바닥을 밀며 몸통을 살짝만 띄워요.',
  ],
  'original-mat-swan-prep--var-pulse': [
    '충분히 몸을 푼 뒤 가슴을 낮게 들고 조금 내렸다 들기를 세 번 해요.',
    '강사와 낮은 등 펴기를 먼저 익히고 엎드려 두 손을 어깨 옆에 둬요.',
  ],
  'original-mat-swimming-prep--var-hold': [
    '한쪽 팔이나 다리를 멀리 뻗어 바닥에서 살짝만 띄운 채 머물러요.',
  ],
  'expanded-mat-hundred--var-rotation': [
    '가슴을 조금 들고 팔을 짧게 움직이며 무릎은 그대로 두고 가슴과 시선을 살짝 돌렸다 돌아와요.',
  ],
  'expanded-mat-hundred--var-prep': [
    '발을 바닥에 둔 채 가슴을 살짝 말고 팔을 낮게 뻗어 짧게 흔들어요.',
    '누워 무릎을 세우고 양팔을 몸 옆에 뻗어요.',
    '두 팔을 멈춘 뒤 윗등과 머리를 매트에 내려놓아요.',
  ],
  'expanded-mat-roll-up--var-toningball': [
    '내쉬면서 팔을 앞으로 보내고 머리부터 차례로 말아 앉으세요.',
    '다리를 길게 뻗고 누워 양손에 가벼운 공을 들고 두 팔을 천장으로 보내요.',
  ],
  'expanded-mat-roll-up--var-rotation': [
    '머리부터 차례로 말아 앉고 두 뒤꿈치를 둔 채 가슴과 시선을 조금 돌렸다 돌아와요.',
  ],
  'expanded-mat-roll-up--var-prep': [
    '무릎을 굽혀 발을 짚고 손을 허벅지 쪽으로 뻗으며 등 윗부분만 살짝 말아요.',
    '누워 두 무릎을 세우고 양팔을 천장으로 뻗어요.',
    '윗등부터 내려놓고 머리를 편안히 대요.',
  ],
  'expanded-mat-single-leg-circle--var-pulse': [
    '작은 원을 그리다 옆으로 벌어지는 구간에서 짧은 호를 세 번만 오가요.',
  ],
  'expanded-mat-single-leg-circle--var-hold': [
    '들어 올린 발끝으로 작은 원을 그리다가 골반이 편안한 지점에 머물러요.',
  ],
  'expanded-mat-double-leg-kick--var-hold': [
    '뒤꿈치를 당겼다 두 다리를 펴고 가슴을 낮게 연 채 목이 편한 곳에 머물러요.',
  ],
  'expanded-mat-double-leg-kick--var-prep': [
    '무릎을 조금 접었다가 펴며 등 뒤로 손을 길게 보내고 가슴은 낮게 들어요.',
  ],
  'expanded-mat-hip-circles--var-miniball': [
    '다리 사이를 벌리지 않고 두 발끝으로 작은 원을 그리세요.',
    '앉아서 무릎 사이에 공을 살짝 끼우고 양손을 뒤에 짚어 두 다리를 함께 들어요.',
  ],
  'expanded-mat-hip-circles--var-pulse': [
    '두 발로 작은 원을 그리다 짧은 구간만 세 번 오가고 가운데로 돌아와요.',
  ],
  'expanded-mat-kneeling-side-kicks--var-pulse': [
    '옆으로 뻗은 다리를 조금 앞으로 보내고 그 자리에서 짧게 앞뒤로 세 번 움직여요.',
  ],
  'expanded-mat-kneeling-side-kicks--var-hold': [
    '짚은 손으로 매트를 밀고 다리를 조금 앞쪽으로 뻗은 채 머물러요.',
  ],
  'expanded-mat-kneeling-side-kicks--var-prep': [
    '옆으로 뻗은 다리의 무릎을 조금 풀고 허벅지만 짧게 앞뒤로 움직여요.',
  ],
  'expanded-mat-leg-pull-front--var-hold': [
    '한 발을 뒤로 길게 뻗어 조금 들고 골반 앞면이 바닥을 향한 채 머물러요.',
  ],
  'expanded-mat-leg-pull-front--var-prep': [
    '양손과 한쪽 무릎으로 바닥을 짚고 반대쪽 발끝을 바닥 가까이 뻗어요.',
    '두 손을 어깨 아래에 두고 두 무릎으로 매트를 짚어요.',
    '뻗은 무릎을 골반 아래에 내려놓고 반대쪽도 확인해요.',
  ],
  'expanded-mat-leg-pull-back--var-hold': [
    '몸 앞면을 길게 펴고 한 발을 조금 든 뒤 양손을 고르게 짚으며 머물러요.',
  ],
  'expanded-mat-leg-pull-back--var-prep': [
    '발바닥을 매트에 둔 채 양손으로 밀며 골반만 조금 들어요.',
    '손을 몸 뒤에 짚고 무릎을 구부려 두 발을 매트에 둬요.',
    '두 발은 그대로 두고 골반을 천천히 바닥에 내려놔요.',
  ],
  'expanded-mat-side-bend--var-hold': [
    '골반을 들어 위쪽 팔을 머리 너머로 보내고 아래 겨드랑이에 공간을 두며 머물러요.',
  ],
  'expanded-mat-side-bend--var-prep': [
    '아래 무릎을 짚고 골반을 살짝 들며 위쪽 팔은 편한 높이까지만 뻗어요.',
    '옆으로 앉아 어깨 밑에 손을 짚고 아래 무릎을 접어요.',
    '팔을 몸 옆으로 되돌리고 엉덩이를 매트에 내려놓아요.',
  ],
  'expanded-mat-side-kicks--var-loopband': [
    '다리 높이를 지키며 허벅지를 앞쪽으로 보냈다가 뒤로 뻗으세요.',
    '무릎 위에 고리 밴드를 두르고 옆으로 누워 머리를 받친 다음 위쪽 다리를 조금 들어요.',
  ],
  'expanded-mat-side-kicks--var-hold': [
    '다리 높이를 유지하며 허벅지를 앞으로 조금 보내고 몸 옆면을 길게 둔 채 머물러요.',
  ],
  'expanded-mat-side-kicks--var-prep': [
    '위쪽 무릎을 살짝 굽혀 발을 몸에 가까이 두고 허벅지를 작게 앞뒤로 보내요.',
  ],
  'expanded-mat-thigh-stretch--var-prep': [
    '무릎 위에 골반과 가슴을 차례로 세우고 몸을 한 덩어리로 조금만 뒤로 기울여요.',
  ],
  'expanded-mat-swimming--var-hold': ['오른팔과 왼다리를 낮게 들어 서로 멀리 보낸 채 머물러요.'],
  'expanded-mat-swimming--var-prep': [
    '한 손과 반대 발을 바닥에 스치듯 길게 뻗었다 돌아온 뒤 좌우를 바꿔요.',
  ],
  'expanded-mat-rocking--var-prep': [
    '발등으로 손을 가볍게 밀며 가슴을 앞으로 길게 열되 앞뒤로 흔들지 않아요.',
    '등 펴기와 무릎 접기를 따로 익힌 뒤 강사와 함께 엎드려 발목을 가볍게 잡아요.',
    '가슴을 먼저 내리고 손으로 발목을 놓은 뒤 다리를 천천히 펴요.',
  ],
  'expanded-mat-footwork--var-toningball': [
    '무릎과 발끝의 방향을 맞춰 두 발을 사선으로 밀어내세요.',
    '누워 무릎을 접어 들고 가벼운 공을 몸 옆에 낮게 들고 가슴을 조금 말아요.',
  ],
  'expanded-mat-footwork--var-pulse': [
    '두 발을 사선으로 뻗고 무릎을 끝까지 펴기 전에 살짝 접었다 밀기를 세 번 해요.',
  ],
  'expanded-mat-footwork--var-single-leg': [
    '한쪽 무릎은 접어 두고 반대 발만 사선으로 뻗어요.',
    '',
    '뻗은 무릎을 다시 접어 양쪽을 나란히 한 뒤 발을 바꿔요.',
  ],
  'expanded-mat-half-roll-back--var-miniball': [
    '발을 그대로 두고 골반을 뒤로 굴려 허리를 둥글게 만드세요.',
    '무릎을 세워 사이에 공을 살짝 끼우고 손으로 허벅지 뒤를 받쳐요.',
  ],
  'expanded-mat-half-roll-back--var-rotation': [
    '골반을 조금 말고 손의 힘을 풀어 가슴과 시선을 작게 돌렸다 가운데로 와요.',
  ],
  'expanded-reformer-elephant--var-hold': [
    '골반을 높인 채 뒤꿈치로 판을 조금 밀고 숨을 고르며 잠시 멈춰요.',
  ],
  'expanded-reformer-elephant--var-prep': [
    '두 손으로 바를 밀어 골반을 높인 뒤 뒤꿈치를 붙인 채 판을 조금만 밀어요.',
  ],
  'expanded-reformer-long-stretch--var-prep': [
    '양발로 판을 조금만 밀고 어깨와 골반이 한 줄일 때 돌아와요.',
  ],
  'expanded-reformer-up-stretch--var-prep': [
    '강사 도움을 받아 다리로 판을 조금 밀고 고관절을 살짝만 펴요.',
  ],
  'expanded-reformer-long-back-stretch--var-prep': [
    '강사와 함께 두 발을 받치고 바를 누르며 골반을 살짝만 띄워요.',
    '',
    '두 손과 뒤꿈치를 받친 채 팔꿈치를 살짝 굽혀 골반을 다시 내려요.',
  ],
  'expanded-reformer-arm-circles--var-one-arm': [
    '왼팔은 옆구리 바깥에 편히 두고 오른손만 앞으로 뻗어 부드럽게 위로 들어요.',
    '강사와 무릎 지지부터 확인하고 양팔로 원을 그려 본 뒤 오른손에만 스트랩을 잡아요.',
    '왼팔은 그대로 두고 오른손을 옆으로 돌려 천천히 내려요.',
  ],
  'expanded-reformer-arm-circles--var-pulse': [
    '양팔을 앞으로 보내 잠깐 위아래로 작게 움직이고 숨을 내쉬며 원을 이어요.',
  ],
  'expanded-reformer-arm-circles--var-prep': [
    '손잡이를 앞으로 보내 어깨가 편한 높이에서 작은 원을 그려요.',
    '',
    '팔을 옆으로 내리며 무릎 위에 몸을 세워요.',
  ],
  'expanded-reformer-rowing-sternum--var-pulse': [
    '등을 말고 팔을 조금 벌렸다 모으며 내쉬되 가슴과 골반 사이는 그대로 둬요.',
  ],
  'expanded-reformer-rowing-sternum--var-hold': [
    '등을 말고 팔을 조금 벌려 손잡이가 끌려가지 않는 곳에서 숨을 고르세요.',
  ],
  'expanded-reformer-rowing-90--var-hold': [
    '팔꿈치를 굽힌 채 등을 길게 기울여 숨을 고르고 몸을 세우며 팔을 앞에 뻗어요.',
  ],
  'expanded-reformer-rowing-90--var-prep': [
    '팔꿈치를 굽힌 채 등을 곧게 세워 살짝 뒤로 기울여요.',
    '',
    '손잡이를 어깨 앞에 둔 채 고관절을 펴고 몸을 세워요.',
  ],
  'expanded-reformer-rowing-from-chest--var-rotation': [
    '두 팔을 사선으로 뻗고 내쉬며 가슴만 살짝 돌린 뒤 들이쉬며 정면으로 와요.',
  ],
  'expanded-reformer-rowing-from-hips--var-pulse': [
    '등을 세우며 손을 들어 올린 뒤 골반을 두고 내쉬며 양팔만 작게 오가요.',
  ],
  'expanded-reformer-rowing-shave--var-pulse': [
    '양팔을 비스듬히 뻗은 뒤 위팔은 그대로 두고 팔꿈치를 조금 굽혔다 펴며 내쉬어요.',
  ],
  'expanded-reformer-rowing-shave--var-prep': ['손이 뒤통수에서 조금 멀어질 만큼만 팔꿈치를 펴요.'],
  'expanded-reformer-rowing-hug--var-circle': [
    '링을 양손 사이에 가볍게 받치고 팔의 둥근 모양을 지키며 가슴 앞에서 뻗어요.',
    '강사와 판을 안정시킨 뒤 손잡이는 내려놓고 풋바를 향해 앉아 링을 가슴 앞에 둬요.',
    '링을 기울이지 않고 팔꿈치를 굽혀 가슴 앞으로 돌아와요.',
  ],
  'expanded-reformer-rowing-hug--var-hold': [
    '양손을 가슴 앞에 모아 잠시 머물며 등 쪽 갈비뼈까지 숨을 들여보내요.',
  ],
  'expanded-reformer-rowing-hug--var-rotation': [
    '팔을 둥글게 모으며 내쉬어 가슴을 조금 돌린 뒤 들이쉬며 정면을 봐요.',
    '풋바를 향해 정강이를 포개 앉고 두 손잡이를 쥐어 양팔을 벌려요.',
  ],
  'expanded-reformer-hamstring-curl--var-pulse': [
    '골반을 누르고 양 무릎을 굽혀 발 고리가 팽팽한 범위에서 짧게 접었다 펴요.',
  ],
  'expanded-reformer-hamstring-curl--var-hold': [
    '두 뒤꿈치를 엉덩이 쪽으로 함께 당긴 뒤 숨을 쉬며 양쪽 줄의 당김을 비교해요.',
  ],
  'expanded-reformer-hamstring-curl--var-prep': [
    '허벅지를 박스에 두고 뒤꿈치가 살짝 올라올 만큼만 무릎을 접어요.',
  ],
  'expanded-reformer-thigh-stretch--var-prep': [
    '강사와 정강이 양쪽을 누르고 무릎부터 머리까지 길게 뻗어 조금만 기울여요.',
  ],
  'expanded-reformer-stomach-massage-hands-back--var-pulse': [
    '두 어깨받침을 누르고 가슴을 세워 무릎을 조금씩 굽혔다 펴요.',
  ],
  'expanded-reformer-stomach-massage-hands-back--var-hold': [
    '두 다리로 판을 밀고 뒤쪽 받침을 누르며 가슴이 높은 자리에서 편안히 숨 쉬어요.',
  ],
  'expanded-reformer-single-leg-elephant--var-hold': [
    '강사 도움을 받아 한 발로 조금 밀고 양손이 똑같이 닿은 곳에서 잠시 숨을 고르세요.',
  ],
  'expanded-reformer-single-leg-elephant--var-prep': [
    '강사의 도움을 받아 뒷다리를 낮게 뻗고 남은 발로 판을 조금만 밀어요.',
    '강사와 양발 엘리펀트를 연습한 뒤 풋바를 두 손으로 고르게 눌러요.',
  ],
  'expanded-cadillac-standing-butterfly--var-hold': [
    '한 팔은 뒤로 낮추고 다른 팔은 머리 위로 뻗어 옆으로 살짝 기울인 채 숨을 고르세요.',
    '강사와 양쪽 스프링과 설 위치를 확인해요. 스프링을 등지고 서서 양손에 손잡이를 쥔 채 팔을 벌려요.',
  ],
  'expanded-cadillac-standing-butterfly--var-prep': [
    '두 발을 고르게 딛고 한 손은 조금 내려 다른 팔이 머리 위로 막 올라올 때까지만 기울여요.',
    '강사와 손잡이 위치를 맞추고 옆으로 뻗기를 연습해요. 스프링을 등지고 서서 양손에 손잡이를 쥔 채 팔을 벌려요.',
  ],
  'expanded-cadillac-standing-fencing--var-rotation': [
    '바깥발 쪽으로 무릎을 굽히고 내쉬며 두 손을 나란히 뻗어 가슴도 조금 돌려요.',
    '',
    '무릎을 펴며 가슴을 정면으로 돌리고 손잡이를 같은 속도로 되돌려요.',
  ],
  'expanded-cadillac-standing-fencing--var-pulse': [
    '바깥쪽 무릎을 굽히고 그쪽으로 무게를 실은 뒤 양손을 나란히 내밀어 살짝 접었다 다시 밀어요.',
    '',
    '두 발을 딛고 바깥쪽 무릎을 펴며 팔을 같은 속도로 접어요.',
  ],
  'expanded-cadillac-standing-fencing--var-prep': [
    '바깥발로 무게를 조금 옮기며 무릎을 살짝 접고 두 손을 짧게 뻗어요.',
    '',
    '두 손잡이를 천천히 되돌리면서 두 발의 무게를 맞춰요.',
  ],
  'expanded-cadillac-roll-back-biceps--var-prep': [
    '손바닥을 위로 향하고 두 팔을 조금 들어 올리며 팔꿈치를 살짝 접어요.',
  ],
  'expanded-cadillac-roll-back-shave--var-prep': [
    '두 팔꿈치를 넓게 두고 바의 양쪽 높이를 맞춰 앞쪽 위로 조금만 밀어요.',
  ],
  'expanded-cadillac-roll-back-zip-up--var-prep': [
    '바를 몸 가까이 두고 두 팔꿈치를 옆으로 조금만 벌리며 바를 살짝 들어요.',
  ],
  'expanded-cadillac-roll-back-side-arm--var-prep': [
    '한 손으로 바를 골반 쪽으로 조금 내리고 몸통을 그대로 둔 채 기둥 쪽으로 짧게 뻗어요.',
    '',
    '두 발을 딛고 바를 조금 올렸다 안쪽으로 당겨 작은 네모를 마쳐요.',
  ],
  'expanded-cadillac-roll-back-thigh-stretch--var-prep': [
    '롤백 바를 두 손으로 잡고 정강이를 고르게 누른 채 무릎부터 정수리까지 길게 세워 조금 기울여요.',
  ],
  'expanded-cadillac-leg-springs-bicycle--var-prep': [
    '한쪽 발을 조금 내밀고 반대 무릎을 가볍게 당기며 양발로 작은 원을 번갈아 그려요.',
  ],
  'expanded-cadillac-leg-springs-beats--var-prep': [
    '엉치가 테이블에 닿은 채로 두 다리를 살짝 벌렸다 양쪽 뒤꿈치를 가볍게 모아요.',
  ],
  'expanded-cadillac-side-leg-springs-front-back--var-hold': [
    '위쪽 다리를 앞으로 보냈다가 같은 높이로 뒤로 뻗고 골반이 포개진 곳에서 숨을 고르세요.',
  ],
  'expanded-cadillac-side-leg-springs-front-back--var-prep': [
    '골반을 포개고 위쪽 발을 골반 높이에서 앞으로 조금 보냈다 뒤로 짧게 뻗어요.',
  ],
  'expanded-cadillac-side-leg-springs-up-down--var-pulse': [
    '위쪽 발을 길게 뻗어 다리를 조금 들고 골반이 제자리에 남는 높이에서 작게 내렸다 들어요.',
  ],
  'expanded-cadillac-side-leg-springs-up-down--var-hold': [
    '골반을 포개고 위쪽 다리를 길게 들어 옆구리가 접히기 전의 높이에서 편히 숨 쉬어요.',
  ],
  'expanded-cadillac-kneeling-side-bend--var-prep': [
    '강사가 바를 받치면 가까운 손을 놓지 말고 양쪽 무릎을 눌러 몸통을 옆으로 조금만 기울여요.',
  ],
  'expanded-chair-swan--var-prep': [
    '강사와 다리를 뒤로 뻗고 페달을 살짝 올려 주며 가슴을 낮게 앞으로 보내요.',
  ],
  'expanded-chair-kneeling-push-down--var-pulse': [
    '강사와 무릎 위에 골반을 두고 등을 말아 페달을 조금 눌렀다가 올라오는 힘을 받아 다시 눌러요.',
  ],
  'expanded-chair-kneeling-push-down--var-prep': [
    '강사와 골반을 무릎 위에 두고 두 손이 페달에 닿아 있는 채로 살짝만 눌러요.',
  ],
  'expanded-chair-push-down-front--var-pulse': [
    '두 발 전체를 고르게 딛고 페달을 조금 눌렀다가 양손을 떼지 않고 짧게 다시 눌러요.',
  ],
  'expanded-chair-push-down-front--var-hold': [
    '뒤꿈치까지 바닥에 댄 채 두 손으로 페달을 누르고 잠시 숨을 이어요.',
  ],
  'expanded-chair-push-down-one-arm--var-hold': [
    '한 손으로 페달을 조금 누르고 양쪽 뒤꿈치가 바닥에 닿은 자리에서 잠시 호흡해요.',
  ],
  'expanded-chair-push-down-one-arm--var-prep': [
    '강사와 골반을 가운데 맞추고 팔꿈치를 조금 펴서 한 손으로 살짝 눌러요.',
  ],
  'expanded-chair-side-pull-up--var-prep': [
    '강사 보조를 받아 두 발을 페달에 둔 채 한 손으로 좌면을 눌러 골반을 살짝만 들어요.',
  ],
  'expanded-chair-long-back-arm--var-pulse': [
    '양쪽 어깨를 넓게 두고 페달을 조금 누른 뒤 손을 댄 채 올라오는 힘을 받아 다시 눌러요.',
  ],
  'expanded-chair-long-back-arm--var-hold': [
    '팔을 뒤로 많이 보내지 말고 두 손으로 살짝 누른 자리에서 편안하게 숨 쉬어요.',
  ],
  'expanded-chair-table--var-pulse': [
    '좌면을 누른 두 손으로 몸을 받치고 두 앞꿈치로 페달을 짧게 눌렀다 조금 올려 다시 눌러요.',
    '강사와 고정된 곳을 뒤로 짚고 버티는 자세를 익혀요. 강사와 손발 위치를 확인하고 좌면을 짚어 엉덩이를 가볍게 들어요.',
  ],
  'expanded-chair-table--var-prep': [
    '강사와 엉덩이를 조금 든 채 균형부터 잡고 양쪽 앞꿈치로 페달을 살짝만 눌러요.',
    '강사와 양손을 짚고 몸을 받치는 연습부터 해요. 강사와 손발 위치를 확인하고 좌면을 짚어 엉덩이를 가볍게 들어요.',
  ],
  'expanded-chair-mermaid-kneeling--var-prep': [
    '강사와 두 무릎을 고르게 대고 가까운 손으로 페달을 살짝 눌러 반대 팔을 위로 뻗어요.',
  ],
  'expanded-chair-single-arm-twist--var-pulse': [
    '강사와 다리를 모아 뻗고 가슴을 돌린 채 뒷손으로 페달을 조금 눌렀다 받아 다시 눌러요.',
  ],
  'expanded-chair-single-arm-twist--var-hold': [
    '다리를 앞으로 나란히 뻗고 가슴을 돌려 페달을 조금 누른 채 편히 숨을 고르세요.',
  ],
  'expanded-chair-horseback--var-prep': [
    '강사와 두 손으로 페달을 누르고 허벅지를 좌면에 붙인 채 엉덩이를 살짝만 띄워요.',
  ],
  'expanded-barrel-arm-circles--var-prep': [
    '강사와 두 손을 천장으로 뻗고 가슴 위에서 양옆으로 작은 원을 그려요.',
  ],
  'expanded-barrel-arm-hug--var-hold': [
    '들이쉬며 양팔을 열고 내쉬며 팔꿈치를 살짝 굽힌 채 가슴 앞에 모아 손 사이를 두고 숨 쉬어요.',
  ],
  'expanded-barrel-arm-up-down--var-hold': [
    '등이 곡면에 닿은 채 두 팔을 함께 들어 손이 시야에 남은 곳에서 숨을 고르세요.',
  ],
  'expanded-barrel-arm-up-down--var-prep': [
    '강사와 골반 옆에서 양손을 들어 가슴을 지나는 작은 범위까지만 팔을 옮겨요.',
  ],
  'expanded-barrel-back-stretch--var-prep': [
    '강사 도움을 받아 바렐에 등을 대고 두 팔을 머리 쪽으로 살짝 기울여요.',
    '강사와 누워서 양팔을 보내는 연습을 해요. 강사와 두 발의 지지를 확인하고 등을 곡면에 기대요.',
  ],
  'expanded-barrel-big-leg-circles--var-prep': [
    '강사 보조로 가로대를 두 손으로 잡고 양다리가 가까이 있는 작은 원부터 그려요.',
  ],
  'expanded-barrel-horseback-jockey--var-hold': [
    '두 허벅지로 바렐을 감싸고 등을 살짝 말아 양손을 앞쪽으로 들어 편하게 숨 쉬어요.',
  ],
  'expanded-barrel-swimming--var-hold': [
    '강사와 오른손과 왼발을 길게 뻗어 배가 고르게 닿는 곳에서 숨을 고른 다음 양쪽을 바꿔요.',
  ],
  'expanded-barrel-swimming--var-prep': [
    '강사 보조로 오른손과 왼발을 조금만 뻗었다가 천천히 반대 손과 발로 바꿔요.',
  ],
  'ex-footwork-01--var-pulse': ['뒤꿈치를 나란히 밀고 내쉬는 동안 두 무릎을 조금씩 접었다 펴요.'],
  'ex-footwork-02--var-pulse': [
    '양발을 둔 채 숨을 내쉬며 허벅지 바깥으로 링을 살짝 밀었다 돌아와요.',
  ],
  'ex-footwork-03--var-toningball': [
    '양팔은 몸 옆에 두고 내쉬며 두 발로 페달을 천천히 눌러요.',
    '강사와 앉아서 양발로 페달 누르기를 먼저 익힌 뒤 두 손에 토닝볼을 들고 몸 옆에 둬요.',
  ],
  'ex-footwork-03--var-pulse': [
    '내쉬며 두 발로 페달을 누르고 올라오는 힘을 양발로 받았다가 조금만 다시 내려요.',
  ],
  'ex-footwork-03--var-prep': ['강사와 앉은 채 두 발을 나란히 대고 내쉬며 페달을 살짝만 눌러요.'],
  'ex-bridging-01--var-pulse': [
    '골반 높이를 지키며 캐리지를 조금 밀고 내쉬며 짧게 당겨 와요.',
    '강사와 바닥 브리지를 익혀요. 헤드레스트를 평평하게 내리고 캐리지를 멈춘 채 골반을 말아 들어요.',
  ],
  'ex-bridging-01--var-hold': [
    '골반을 든 채 숨을 편히 이어 가다가 사선을 유지할 수 있으면 캐리지를 조금 밀어요.',
  ],
  'ex-bridging-02--var-hold': [
    '강사가 바를 받치는 동안 내쉬며 골반을 조금 들어 두 발이 고르게 닿은 곳에서 잠시 숨 쉬어요.',
  ],
  'ex-core-01--var-hold': ['스트랩을 내리며 가슴을 들고 턱 아래 공간을 남긴 채 편히 호흡해요.'],
  'ex-core-01--var-prep': ['양손을 조금 내리면서 가슴을 살짝 들어 무릎 쪽을 봐요.'],
  'ex-core-02--var-hold': ['등을 둥글게 말고 짧게 기대어 한 번 숨을 고른 다음 가슴을 살짝 돌려요.'],
  'ex-core-02--var-prep': [
    '발 고리를 누르며 등 아래만 조금 말고 정면을 유지해요.',
    '',
    '정면을 보며 허리부터 차례로 세워요.',
  ],
  'ex-core-03--var-prep': ['무릎을 조금만 펴고 링을 가슴 위에서 가까운 거리까지만 보내요.'],
  'ex-upper-01--var-hold': [
    '정강이로 캐리지를 누르고 골반 옆으로 두 손을 당긴 채 편하게 숨을 쉬어요.',
  ],
  'ex-upper-01--var-prep': ['정강이를 누르고 양손을 몸 옆까지만 가볍게 당겨요.'],
  'ex-upper-02--var-rotation': ['내쉬며 손을 앞으로 뻗고 가슴만 조금 돌렸다가 정면으로 돌아와요.'],
  'ex-upper-03--var-hold': [
    '두 발을 고르게 딛고 내쉬며 한 팔을 뻗어 반대 팔꿈치를 뒤로 둔 채 잠시 숨 쉬어요.',
  ],
  'ex-upper-03--var-pulse': [
    '내쉬며 한 손을 앞으로 뻗고 반대 팔꿈치를 뒤로 둔 채 앞손을 살짝 당겼다 다시 밀어요.',
  ],
  'ex-upper-03--var-prep': [
    '두 발을 딛고 내쉬며 한 손을 짧게 내밀어 반대쪽 팔꿈치는 몸 옆으로 당겨요.',
  ],
  'ex-lower-01--var-pulse': [
    '앞발을 바닥에 딛고 내쉬며 뒷다리만 뒤로 조금씩 밀었다 당겨요.',
    '강사와 바닥에서 런지를 익혀요. 강사와 시작 위치를 정하고 풋바를 짚은 채 한 발은 바닥에, 뒷발은 어깨받침에 대요.',
  ],
  'ex-lower-01--var-prep': ['양손으로 풋바를 짚고 뒷무릎을 조금만 펴요.'],
  'ex-lower-02--var-hold': [
    '강사 도움을 받아 두 발 사이를 조금 벌리고 중심이 흔들리지 않는 곳에서 숨을 이어요.',
  ],
  'ex-lower-02--var-prep': [
    '강사 도움을 받아 두 발을 나란히 딛고 캐리지를 옆으로 조금만 움직여요.',
  ],
  'ex-plank-01--var-prep': ['강사 도움을 받아 가슴과 골반을 한 줄로 두고 판을 조금만 뒤로 밀어요.'],
  'ex-plank-02--var-prep': [
    '강사 도움을 받아 내쉬며 좌면을 누르고 등이 둥글어지는 만큼 골반과 페달을 조금만 올려요.',
  ],
  'ex-extension-01--var-hold': ['스트랩을 골반 쪽으로 당긴 채 가슴을 앞쪽으로 뻗고 숨을 이어요.'],
  'ex-extension-01--var-prep': [
    '시선을 박스 앞에 두고 손을 조금 당기며 가슴을 낮게 들어요.',
    '강사와 바닥에서 가슴을 낮게 들어 봐요. 박스를 고정하고 엎드려 양손으로 스트랩을 잡고 목 뒤를 길게 둬요.',
  ],
  'ex-extension-02--var-prep': [
    '강사의 보조를 받아 가로대를 누르고 들이쉬며 가슴을 낮게 앞으로 조금 뻗어요.',
  ],
  'ex-straps-02--var-miniball': [
    '무릎 사이에 공을 받치고 내쉬며 양발을 나란히 사선으로 내려요.',
    '강사와 양발 고리를 확인해 미니볼을 무릎 사이에 가볍게 끼우고 두 손으로 기둥을 잡아요.',
  ],
  'ex-straps-02--var-prep': [
    '내쉬며 골반을 테이블에 두고 나란히 뻗은 두 발을 사선으로 조금만 내려요.',
  ],
  'ex-core-04--var-pulse': ['프레임을 짚고 내쉬며 무릎을 조금씩 당겼다가 살짝 멀리 보내요.'],
  'ex-core-04--var-hold': [
    '프레임을 누르고 골반을 살짝 말아 무릎을 당긴 자리에서 편하게 호흡해요.',
  ],
  'ex-core-04--var-prep': ['두 손으로 프레임을 짚고 꼬리뼈를 말아 무릎을 조금만 가까이 가져와요.'],
  'ex-lower-04--var-hold': [
    '숨을 내쉬며 위쪽 다리를 길게 뻗고 골반 양쪽이 포개진 범위에서 잠시 머물러요.',
  ],
  'ex-kr-reformer-01--var-pulse': [
    '무릎으로 판을 짧게 밀었다 돌아와 완전히 멈춘 뒤 머리 받침을 확인하고 골반을 들어요.',
  ],
  'ex-kr-reformer-02--var-prep': [
    '강사 시범에서 두 손이 풋바를 짚은 채 뒷발이 판에서 살짝 떨어지는 순간만 봐요.',
    '강사가 앞발을 바닥에 놓고 두 손으로 풋바를 짚은 뒤 무게를 옮기는 모습을 봐요.',
    '뒷발이 다시 판에 닿을 때 앞무릎 방향이 달라지는지 살펴요.',
  ],
  'ex-kr-barrel-01--var-pulse': [
    '강사와 발을 고정하고 내쉬며 위쪽 옆구리를 짧게 접어 조금 일어났다가 곡면을 따라 낮춰요.',
    '강사와 바닥에서 옆구리로 일어나기를 익혀요. 강사와 두 발을 걸 자리를 확인하고 골반 옆을 대요.',
    '양발이 고정된 채 옆구리를 곡면에 다시 기대요.',
  ],
  'ex-kr-barrel-01--var-hold': [
    '골반 옆면을 받치고 내쉬며 옆으로 조금 일어나 두 어깨가 나란한 채 숨을 고르세요.',
    '강사와 바닥에서 옆으로 버티기를 연습해요. 강사와 두 발을 걸 자리를 확인하고 골반 옆을 대요.',
  ],
  'ex-kr-barrel-01--var-prep': [
    '강사와 발을 받친 뒤 내쉬며 위쪽 갈비뼈만 골반 쪽으로 살짝 당겨요.',
    '강사와 앉아서 옆으로 뻗는 연습을 먼저 해요. 강사와 두 발을 걸 자리를 확인하고 골반 옆을 대요.',
  ],
  'ex-kr-reformer-03--var-pulse': ['내쉬며 위팔을 몸에 가깝게 두고 팔꿈치를 조금씩 접었다 펴요.'],
  'ex-kr-reformer-03--var-hold': ['줄을 누르고 손목과 아래팔이 나란해진 지점에서 편하게 호흡해요.'],
  'ex-kr-reformer-03--var-prep': ['몸을 세우고 팔꿈치를 옆구리에 둔 채 손잡이를 살짝 내려요.'],
  'ex-kr-chair-01--var-prep': [
    '강사와 두 손으로 좌면을 밀고 내쉬며 골반이 살짝 올라가는 만큼만 페달을 따라가요.',
  ],
  'ex-kr-reformer-04--var-light-spring': [
    '강사와 장력을 맞춘 뒤 내쉬며 가슴을 들고 오른손과 왼발을 함께 뻗어요.',
  ],
  'ex-kr-cadillac-02--var-prep': [
    '손으로 기둥을 고르게 누르고 내쉬며 양발을 같은 높이에서 조금만 내려요.',
  ],
  'ex-global-reformer-01--var-hold': [
    '골반을 든 채 판을 조금 밀고 허벅지로 링을 고르게 받치며 호흡해요.',
  ],
  'ex-global-reformer-01--var-prep': [
    '허벅지로 링을 가볍게 받치며 골반을 조금만 들고 캐리지는 움직이지 않아요.',
    '',
    '링이 기울지 않게 등부터 차례로 내려놓아요.',
  ],
  'crawled-mat-rolling-like-a-ball--var-miniball': [
    '등의 둥근 모양을 유지하며 어깨뼈 아래까지 굴러요.',
    '무릎 사이에 작은 공을 살짝 끼우고 정강이를 감싼 뒤 발을 조금 들어 균형을 잡아요.',
  ],
  'crawled-mat-rolling-like-a-ball--var-circle': [
    '등의 둥근 모양을 유지하며 어깨뼈 아래까지 굴러요.',
    '무릎 위 허벅지 안에 링을 가볍게 끼우고 정강이를 감싸 발을 조금 들어요.',
  ],
  'crawled-mat-double-leg-stretch--var-toningball': [
    '들숨에 팔은 귀 옆으로, 두 다리는 나란히 사선으로 뻗어요.',
    '누워 양손에 가벼운 공을 하나씩 들고 무릎을 접어 가슴 가까이 모은 뒤 윗등을 말아요.',
    '양팔로 바깥쪽 원을 그리며 무릎을 접고 공을 든 손을 허벅지 옆으로 가져와요.',
  ],
  'crawled-mat-double-leg-stretch--var-prep': [
    '들이쉬며 팔은 가슴 위까지만 보내고 무릎은 살짝 굽힌 채 두 다리를 높게 뻗어요.',
  ],
  'crawled-mat-spine-stretch-forward--var-band': [
    '내쉬며 정수리를 앞으로 보내고 윗등부터 천천히 말아 보세요.',
    '두 다리를 벌려 앉아 양손에 밴드를 어깨너비로 가볍게 잡고 팔을 앞으로 뻗어요.',
  ],
  'crawled-mat-open-leg-rocker--var-prep': [
    '양 무릎을 조금 굽혀 종아리를 잡고 둥근 등을 따라 짧게 뒤로 굴러요.',
  ],
  'crawled-mat-corkscrew--var-pulse': [
    '작은 반원을 그리며 두 발이 옆으로 기운 지점에서 짧은 호를 세 번 오가요.',
  ],
  'crawled-mat-corkscrew--var-hold': [
    '반원을 작게 그리다 다리가 살짝 기운 곳에서 양쪽 어깨를 넓게 두고 머물러요.',
  ],
  'crawled-mat-single-leg-kick--var-roller': [
    '골반 앞쪽을 매트에 둔 채 한쪽 뒤꿈치를 몸 쪽으로 짧게 두 번 당겨요.',
    '강사와 가로로 놓은 롤러에 두 팔뚝을 대고 팔꿈치를 어깨 아래 둔 채 가슴을 조금 들어요.',
  ],
  'crawled-mat-single-leg-kick--var-pulse': [
    '골반은 매트에 두고 강사와 맞춘 박자에 한쪽 뒤꿈치만 짧게 당겨요.',
  ],
  'crawled-mat-neck-pull--var-miniball': [
    '머리의 무게를 손에 둔 채 등을 말아 일어나 다리 쪽으로 숙여요.',
    '누워 두 다리를 뻗고 무릎 사이에 작은 공을 가볍게 댄 뒤 손으로 뒤통수를 받쳐요.',
  ],
  'crawled-mat-teaser-classic--var-hold': [
    '가슴과 다리를 들어 손끝을 발 쪽으로 보내고 앉은뼈 뒤에서 균형을 잡아 머물러요.',
  ],
  'crawled-mat-teaser-classic--var-prep': [
    '한 발을 바닥에 두고 다른 쪽 무릎을 접어 든 채 윗등만 조금 말아 올려요.',
    '누워 두 무릎을 세우고 손끝을 허벅지 쪽으로 뻗어요.',
    '윗등과 발을 바닥에 내려놓은 다음 들었던 다리를 바꿔요.',
  ],
  'crawled-mat-control-balance--var-prep': [
    '골반을 매트에 두고 굽힌 두 무릎을 조금씩 앞뒤로 엇갈려 봐요.',
    '강사와 누운 자세에서 두 팔과 골반을 매트에 둔 채 무릎을 하나씩 접어 들어요.',
    '두 무릎을 나란히 모으고 한 발씩 바닥에 내려놔요.',
  ],
  'crawled-mat-pilates-pushup--var-single-leg': [
    '손으로 걸어 플랭크를 만든 뒤 한 발을 조금 띄우고 팔꿈치를 작게 접었다 펴요.',
    '',
    '발을 내려놓고 두 발 쪽으로 손을 옮겨 등부터 천천히 세워요.',
  ],
  'crawled-mat-pilates-pushup--var-hold': [
    '두 손으로 걸어 플랭크를 만들고 팔꿈치를 조금 접은 채 머물러요.',
    '',
    '팔을 펴고 엉덩이를 올려 손으로 발까지 걸어온 뒤 천천히 몸을 세워요.',
  ],
  'crawled-reformer-stomach-massage-round--var-toningball': [
    '들이쉬며 두 발로 판을 밀고 등을 둥글게 둔 채 토닝볼 두 개를 앞으로 들어요.',
    '강사와 먼저 두 손을 짚고 연습해요. 풋바에 앞꿈치를 대고 앉아 토닝볼을 하나씩 쥐어요.',
    '내쉬며 양팔을 낮추고 두 무릎을 함께 굽혀 돌아와요.',
  ],
  'crawled-reformer-stomach-massage-round--var-rotation': [
    '앞꿈치로 판을 밀고 가슴만 조금 돌려 두 뒤꿈치를 함께 내렸다 올려요.',
    '',
    '내쉬며 가슴을 정면으로 돌리고 두 무릎을 함께 굽혀 돌아와요.',
  ],
  'crawled-reformer-stomach-massage-round--var-prep': [
    '들이쉬며 판을 조금 밀고 등을 둥글게 두며 뒤꿈치만 살짝 내렸다 올려요.',
  ],
  'crawled-reformer-stomach-massage-reach-twist--var-pulse': [
    '들이쉬며 다리를 펴고 가슴과 한 팔을 함께 돌린 뒤 작은 범위에서 가슴을 살짝 되돌렸다 열어요.',
  ],
  'crawled-reformer-stomach-massage-reach-twist--var-hold': [
    '두 발로 판을 밀고 가슴을 돌린 채 양쪽 엉덩이가 같은 높이에서 편안히 숨을 고르세요.',
  ],
  'crawled-reformer-short-spine-massage--var-prep': [
    '강사 시범에서 두 발이 가까워진 뒤 골반이 막 들리기 시작하는 순간까지만 봐요.',
    '',
    '두 발이 고리에 고르게 걸린 채 골반이 천천히 내려오는 모습을 봐요.',
  ],
  'crawled-reformer-semicircle--var-prep': [
    '강사 도움을 받아 앞꿈치를 누르고 골반을 조금 든 채 판을 짧게 밀어요.',
  ],
  'crawled-reformer-knee-stretches-knees-off--var-prep': [
    '강사의 도움을 받아 엉덩이 높이를 지킨 채 무릎을 살짝 띄우고 판을 짧게 밀어요.',
  ],
  'crawled-reformer-down-stretch--var-prep': [
    '강사와 함께 가슴을 낮고 길게 뻗으며 들이쉬고 판을 조금만 밀어요.',
  ],
  'crawled-reformer-tendon-stretch--var-prep': [
    '강사 시범에서 두 손은 바에 둔 채 발이 판을 조금씩 밀기 시작하는 모습만 봐요.',
    '강사가 손바닥과 발로 몸을 받친 자리를 먼저 봐요.',
  ],
  'crawled-reformer-backstroke-longbox--var-pulse': [
    '들이쉬며 팔을 넓게 돌려 다리를 사선으로 보내고 무릎만 살짝 접었다 다시 뻗어요.',
  ],
  'crawled-reformer-backstroke-longbox--var-hold': [
    '팔을 옆으로 돌리며 두 다리를 비스듬히 펴고 가슴을 유지할 수 있는 곳에서 숨을 이어요.',
  ],
  'crawled-reformer-backstroke-longbox--var-prep': [
    '강사와 손잡이를 잡고 양팔로 작은 호를 그리며 무릎을 조금만 펴요.',
  ],
  'crawled-reformer-longbox-teaser--var-hold': [
    '강사 보조를 받아 등과 다리를 함께 들어 양손을 발 쪽으로 뻗고 편안히 숨 쉬며 균형을 봐요.',
  ],
  'crawled-reformer-longbox-teaser--var-prep': [
    '강사 도움을 받아 무릎을 굽히고 손을 발 쪽으로 뻗으며 어깨만 조금 들어요.',
    '',
    '양쪽 줄의 당김을 맞추며 어깨와 머리를 박스에 내려놓아요.',
  ],
  'crawled-reformer-breaststroke-longbox--var-hold': [
    '들이쉬며 두 팔을 앞으로 뻗고 내쉬며 옆으로 열어 가슴이 낮고 긴 곳에서 잠시 머물러요.',
    '강사와 가슴을 낮게 뻗는 연습을 해요. 강사와 롱박스 고정을 확인하고 엎드려 두 손에 스트랩을 잡아요.',
  ],
  'crawled-reformer-breaststroke-longbox--var-prep': [
    '들숨에 팔을 짧게 앞으로 뻗고 내쉬며 가슴을 낮게 두고 팔을 살짝 벌려요.',
    '강사와 바닥에 엎드려 가슴을 뻗어 봐요. 강사와 롱박스 고정을 확인하고 엎드려 두 손에 스트랩을 잡아요.',
  ],
  'crawled-reformer-horseback--var-hold': [
    '강사의 보조를 받아 허벅지로 박스를 감싸고 두 팔을 뻗어 골반이 살짝 뜨는 곳에서 숨을 고르세요.',
  ],
  'crawled-reformer-horseback--var-prep': [
    '강사와 허벅지로 박스 양옆을 감싸고 골반은 닿은 채 등을 조금 말며 두 손을 앞으로 보내요.',
    '',
    '허벅지가 박스에 닿은 채로 손을 낮추고 등을 세워요.',
  ],
  'crawled-reformer-shortbox-tree--var-prep': [
    '내쉬며 종아리에서 무릎 뒤쪽으로 손을 번갈아 옮겨 등을 조금만 말아요.',
    '',
    '손을 번갈아 종아리 쪽으로 옮기며 등을 다시 세워요.',
  ],
  'crawled-reformer-snake-twist--var-prep': [
    '강사 시범에서 손은 멈추고 발이 조금 멀어질 때 골반 높이만 확인해요.',
  ],
  'crawled-reformer-front-splits--var-hold': [
    '강사 도움을 받아 양손을 짚고 뒷발로 받침을 조금 밀어 앞무릎과 발끝을 맞추며 숨을 이어요.',
  ],
  'crawled-reformer-front-splits--var-prep': [
    '강사와 양손을 풋바에 둔 채 들이쉬며 어깨받침을 뒤로 조금만 밀어요.',
  ],
  'crawled-reformer-russian-splits--var-prep': [
    '강사 시범에서 앞무릎을 살짝 펴기 시작하는 순간과 뒷발 위치를 비교해요.',
  ],
  'crawled-reformer-arms-in-straps-coordination--var-pulse': [
    '가슴을 들어 양팔과 다리를 함께 뻗고 손은 멈춘 채 다리만 작게 벌려 모아요.',
  ],
  'crawled-reformer-side-arm-rotation--var-circle': [
    '내쉬며 엉덩이를 그대로 두고 링의 가운데와 가슴을 같은 방향으로 돌려요.',
    '강사와 캐리지를 멈춰요. 옆으로 앉아 스트랩을 내려놓고 두 손으로 링을 잡아요.',
    '들이쉬며 링을 가슴 앞에 둔 채 처음 방향으로 돌아와요.',
  ],
  'crawled-reformer-side-arm-rotation--var-pulse': [
    '숨을 내쉬며 한 손으로 줄을 밀어 가슴을 돌린 뒤 손과 가슴이 함께 조금씩 오가요.',
  ],
  'crawled-reformer-side-arm-rotation--var-hold': [
    '손을 내밀며 가슴을 돌리고 양쪽 엉덩이가 판에 닿은 곳에서 잠시 숨을 고르세요.',
  ],
  'crawled-cadillac-tower-prep--var-hold': [
    '강사 보조를 받아 내쉬며 골반을 조금만 들고 두 발이 고르게 닿은 자리에서 숨을 이어요.',
  ],
  'crawled-cadillac-spread-eagle--var-prep': [
    '강사와 손발을 고정하고 들이쉬며 골반을 뒤로 살짝 보냈다 앞으로 옮기며 가슴을 조금 열어요.',
  ],
  'crawled-cadillac-rolling-stomach-massage--var-prep': [
    '두 손으로 롤백 바를 잡고 내쉬며 허리 아래쪽만 테이블 쪽으로 조금 굴려요.',
    '',
    '기둥을 양발로 고르게 누르고 골반을 세우면서 가슴을 정면으로 가져와요.',
  ],
  'crawled-cadillac-prone-scapula-swan--var-hold': [
    '강사가 바를 받치는 동안 들이쉬며 가슴을 앞쪽으로 뻗고 양손이 닿은 채 낮은 곳에서 편히 숨 쉬어요.',
  ],
  'crawled-cadillac-prone-scapula-swan--var-prep': [
    '강사와 두 손의 위치를 먼저 맞추고 들이쉬며 가슴을 낮게 앞으로 조금만 뻗어요.',
  ],
  'crawled-chair-going-up-side--var-hold': [
    '강사의 보조를 받아 내쉬며 좌면 쪽 다리를 조금 펴고 두 발이 닿은 범위에서 잠시 숨 쉬어요.',
  ],
  'crawled-chair-mountain-climber--var-hold': [
    '앞발과 두 손으로 좌면을 짚고 뒷발로 페달을 조금 누른 채 앞무릎 높이를 지키며 숨 쉬어요.',
  ],
  'crawled-chair-mountain-climber--var-prep': [
    '강사와 두 손과 앞발로 좌면을 받치고 뒷무릎을 살짝 펴서 페달을 조금만 눌러요.',
  ],
  'crawled-chair-pull-up-hamstring3--var-hold': [
    '강사와 내쉬며 등을 말아 페달과 골반을 조금 올리고 어깨가 손목 위에 남은 채 잠시 숨 쉬어요.',
  ],
  'crawled-chair-pull-up-hamstring3--var-prep': [
    '강사 보조를 받아 내쉬며 두 손으로 좌면을 눌러 골반과 페달을 조금만 올려요.',
  ],
  'crawled-chair-teaser-tricep-press--var-pulse': [
    '강사와 다리를 사선에 두고 내쉬며 몸을 살짝 말아 뒷손을 댄 채 두 팔꿈치를 조금 굽혔다 펴요.',
  ],
  'crawled-chair-teaser-tricep-press--var-hold': [
    '강사 도움을 받아 두 발을 사선에 두고 상체를 살짝 말아 뒤로 페달을 누른 채 편하게 숨 쉬어요.',
  ],
  'crawled-chair-standing-leg-pump--var-pulse': [
    '바닥 쪽 발로 몸을 받치고 내쉬며 다른 발로 조금 눌렀다 올라오는 페달을 받아 다시 눌러요.',
  ],
  'crawled-chair-intermediate-core-combo--var-pulse': [
    '한 무릎을 골반 위에 두고 내쉬며 반대 발로 페달을 살짝 눌렀다 조금 올려 다시 눌러요.',
  ],
  'crawled-chair-intermediate-core-combo--var-hold': [
    '내쉬며 페달을 눌러 잠시 멈추고 다른 무릎은 골반 위에 편하게 둔 채 숨 쉬어요.',
  ],
  'crawled-barrel-climb-a-tree--var-prep': [
    '강사와 반대쪽 발을 고정하고 내쉬며 들어 올린 종아리 뒤에서 두 손을 번갈아 조금만 내려요.',
    '',
    '손을 번갈아 종아리 위로 옮기며 등을 둥글게 세워요.',
  ],
  'crawled-barrel-shortbox-roundback--var-circle': [
    '두 팔을 앞으로 두고 들이쉬며 링이 밀리지 않는 범위에서 골반과 등을 차례로 굴려요.',
    '강사와 가로대 쪽으로 앉아 양발을 받치고 무릎 위 허벅지 사이에 링을 가볍게 대요.',
  ],
  'crawled-barrel-shortbox-roundback--var-pulse': [
    '양손을 앞에 두고 골반부터 조금 굴려 등을 둥글게 말았다가 살짝 세우며 짧게 오가요.',
    '강사와 가로대에 두 발을 받치는 연습을 해요. 둥근 꼭대기에서 사다리 쪽으로 조금 옮겨 앉고 양발을 가로대에 대요.',
  ],
  'crawled-barrel-shortbox-roundback--var-hold': [
    '골반을 뒤로 조금 굴리고 두 발이 편하게 닿은 채 등을 둥글게 유지하며 숨을 고르세요.',
    '강사와 발이 닿을 곳을 먼저 확인해요. 둥근 꼭대기에서 사다리 쪽으로 조금 옮겨 앉고 양발을 가로대에 대요.',
  ],
  'crawled-barrel-side-sit-up--var-pulse': [
    '강사와 곡면을 따라 옆으로 기울였다 내쉬며 가슴과 머리를 함께 살짝 들어 다시 기울여요.',
  ],
  'crawled-barrel-side-sit-up--var-prep': [
    '강사 도움을 받아 골반을 곡면에 두고 들이쉬며 옆구리만 조금 길게 보내요.',
  ],
  'crawled-barrel-swan-dive-full--var-hold': [
    '강사와 가로대를 누르고 들이쉬며 팔과 가슴을 앞으로 길게 뻗어 편한 높이에서 잠시 호흡해요.',
  ],
  'crawled-barrel-swan-dive-full--var-prep': [
    '강사 도움을 받아 발로 가로대를 밀고 들이쉬며 손끝과 가슴을 앞으로 낮게 보내요.',
  ],
  'crawled-barrel-grasshopper--var-prep': [
    '강사가 몸을 받치면 가로대를 고르게 잡고 내쉬며 두 다리를 뒤로 길게 뻗어 살짝만 들어요.',
  ],
  'crawled-barrel-fullbody-ladder-flow--var-rotation': [
    '강사와 발바닥을 고르게 딛고 올린 다리 쪽으로 조금 기울이며 내쉬어 가슴을 살짝 돌려요.',
    '',
    '가슴을 정면으로 돌리고 바닥을 누르며 몸을 세워요.',
  ],
  'crawled-barrel-arc-thoracic-opener--var-miniball': [
    '두 팔을 머리 쪽으로 보내며 갈비뼈 옆으로 숨을 들이쉬어요.',
    '두 발을 바닥에 두고 윗등을 받쳐요. 무릎 사이에 미니볼을 끼우고 팔을 가슴 위로 들어요.',
  ],
};

const registrationTitles: Readonly<Record<string, string>> = {
  'ex-footwork-03': '체어 풋워크 · 앉아서 누르기와 서서 누르기',
  'ex-bridging-02': '캐딜락 양발 타워 브리지',
  'ex-core-03': '매트 복부 운동 다섯 가지',
  'ex-lower-03': '체어 런지와 마운틴 클라이머',
  'ex-plank-02': '체어 파이크와 플랭크 풀업',
  'ex-kr-chair-01': '체어 페달 플랭크와 파이크',
  'ex-global-reformer-01': '리포머 매직서클 브리지',
  'ex-global-reformer-03': '리포머 기초 수업과 런지 스트레칭',
  'crawled-mat-rolling-like-a-ball': '롤링 라이크 어 볼 · 등으로 구르기',
  'crawled-mat-double-leg-stretch': '더블 레그 스트레치 · 팔다리 함께 뻗기',
  'crawled-mat-spine-stretch-forward': '스파인 스트레치 · 앉아서 등 말기',
  'crawled-mat-open-leg-rocker': '오픈 레그 라커 · 다리 벌려 구르기',
  'crawled-mat-corkscrew': '코크스크류 · 두 다리로 원 그리기',
  'crawled-mat-saw': '쏘우 · 몸을 돌려 반대 발로 손 뻗기',
  'crawled-mat-single-leg-kick': '싱글 레그 킥 · 엎드려 무릎 접기',
  'crawled-mat-neck-pull': '넥 풀 · 머리 받치고 일어나기',
  'crawled-mat-jack-knife': '잭나이프 · 윗등으로 받쳐 다리 들기',
  'crawled-mat-boomerang': '부메랑 · 구르며 다리 바꾸기',
  'crawled-mat-seal': '씰 · 구르며 발 맞대기',
  'crawled-mat-control-balance': '컨트롤 밸런스 · 한쪽 발목 잡고 다리 바꾸기',
  'crawled-mat-scissors-high': '하이 시저스 · 골반 받치고 다리 바꾸기',
  'crawled-mat-pilates-pushup': '서서 등 말고 걸어 나가 푸시업',
  'crawled-reformer-stomach-massage-round': '리포머 스터먹 마사지 · 등 말고 밀기',
  'crawled-reformer-short-spine-massage': '리포머 숏스파인 마사지',
  'crawled-reformer-semicircle': '리포머 세미서클 · 골반 들고 밀기',
  'crawled-reformer-knee-stretches-knees-off': '리포머 니 스트레치 · 무릎 띄우기',
  'crawled-reformer-down-stretch': '리포머 다운 스트레치 · 무릎 대고 가슴 펴기',
  'crawled-reformer-tendon-stretch': '리포머 텐던 스트레치 · 파이크 자세로 밀기',
  'crawled-reformer-backstroke-longbox': '롱박스 백스트로크 · 팔 돌리며 다리 뻗기',
  'crawled-reformer-longbox-teaser': '롱박스 티저 · 스트랩 잡고 일어나기',
  'crawled-reformer-breaststroke-longbox': '롱박스 브레스트스트로크 · 팔 벌리며 가슴 들기',
  'crawled-reformer-horseback': '롱박스 홀스백 · 걸터앉아 골반 들기',
  'crawled-reformer-shortbox-tree': '숏박스 트리 · 다리 뒤를 짚고 오르내리기',
  'crawled-reformer-side-arm-rotation': '리포머 옆으로 앉아 가슴 돌리기',
  'crawled-cadillac-monkey': '캐딜락 몽키 · 양손과 양발로 바 짚기',
  'crawled-cadillac-teaser-pushthrough': '캐딜락 푸시스루 바 티저',
  'crawled-cadillac-tower-prep': '캐딜락 타워 준비 · 양발로 바를 밀며 골반 들기',
  'crawled-cadillac-spread-eagle': '캐딜락 스프레드 이글 · 기둥 잡고 가슴 열기',
  'crawled-cadillac-rolling-stomach-massage': '캐딜락 롤백 바 잡고 등 말기',
  'crawled-cadillac-prone-scapula-swan': '캐딜락 스완 · 엎드려 바를 잡고 가슴 들기',
  'crawled-cadillac-hip-opener-legspring': '캐딜락 다리 스프링으로 원 그리기',
  'crawled-chair-going-up-front': '체어 정면으로 올라서기',
  'crawled-chair-going-up-side': '체어 옆으로 올라서기',
  'crawled-chair-mountain-climber': '체어 마운틴 클라이머 · 뒷발로 페달 누르기',
  'crawled-chair-pull-up-hamstring3': '체어 파이크 · 양손 짚고 골반 들기',
  'crawled-chair-standing-leg-pump': '체어 앞에 서서 한 발로 페달 누르기',
  'crawled-chair-spine-stretch-forward': '체어 앞에 앉아 등 말고 페달 누르기',
  'crawled-barrel-climb-a-tree': '래더 바렐 트리 · 다리 뒤를 짚고 오르내리기',
  'crawled-barrel-shortbox-roundback': '래더 바렐에 앉아 등 말고 뒤로 기울이기',
  'crawled-barrel-side-sit-up': '래더 바렐에 옆으로 기대어 일어나기',
  'crawled-barrel-grasshopper': '래더 바렐 그래스하퍼 · 엎드려 두 다리 들기',
  'crawled-barrel-side-over-opc': '래더 바렐에 기대어 옆구리 늘리기',
  'crawled-barrel-fullbody-ladder-flow': '래더 바렐 발레 스트레칭 · 한 다리 올려 기울이기',
  'ex-global-reformer-02': '매트에 누워 가슴 들고 돌리기',
  'crawled-reformer-stomach-massage-reach-twist': '리포머 스터먹 마사지 · 팔 뻗으며 돌기',
  'crawled-reformer-knee-stretches-round': '리포머 니 스트레치 · 등 말고 펴기',
  'crawled-reformer-snake-twist': '리포머 스네이크와 트위스트',
  'crawled-reformer-arms-in-straps-coordination': '리포머 스트랩으로 팔다리 함께 움직이기',
  'crawled-cadillac-airplane-magician': '캐딜락 다리 스프링 · 매지션과 돌핀',
  'crawled-cadillac-9-essential-flow': '캐딜락 롤다운과 브리지 호흡',
  'crawled-chair-teaser-tricep-press': '체어 앉아서 티저와 팔꿈치 펴기',
  'crawled-chair-achilles-frogs': '체어 프로그와 발목 늘리기',
  'crawled-chair-intermediate-core-combo': '체어 한 발로 페달 누르며 균형 잡기',
  'crawled-barrel-arc-thoracic-opener': '아크 바렐에 기대어 윗등 펴기',
  'world-mat-teaser-two': '매트 티저 2 · 두 다리 내리고 들기',
  'world-mat-teaser-three': '매트 티저 3 · 상체와 다리 함께 들기',
  'world-mat-inverted-v-pike': '매트 파이크 · 골반 높이 들기',
  'world-mat-standing-pilates-squat': '매트 스쿼트하며 팔 뻗기',
  'world-mat-standing-pilates-v-calf-raise': '매트 발끝 벌려 뒤꿈치 들기',
  'world-mat-seated-mermaid-rotation': '매트 머메이드 · 옆구리 늘리며 가슴 돌리기',
  'world-mat-miniball-seated-c-curve': '미니볼에 기대어 등 말기',
  'world-mat-theraband-external-rotation': '밴드 잡고 어깨 바깥으로 돌리기',
  'world-mat-toningball-standing-arm-circles': '토닝볼 들고 서서 팔로 원 그리기',
  'world-reformer-footwork-pilates-v': '리포머 풋워크 · 뒤꿈치 모아 발끝 벌리기',
  'world-reformer-footwork-running-prancing': '리포머 러닝 · 뒤꿈치 번갈아 내리기',
  'world-reformer-jumpboard-pilates-v': '리포머 점프보드 · 뒤꿈치 모아 뛰기',
  'world-reformer-longbox-pulling-straps-t': '리포머 롱박스 · 스트랩 잡고 팔 벌리기',
  'world-cadillac-cadillac-prone-dart': '캐딜락 엎드려 팔 스프링 당기며 등 펴기',
  'world-chair-chair-footwork-pilates-v': '체어 풋워크 · 뒤꿈치 모아 발끝 벌리기',
  'world-barrel-arc-barrel-thoracic-extension': '아크 바렐에 기대어 팔 들며 등 펴기',
  'world-barrel-spine-corrector-roll-over': '스파인 코렉터 롤오버 · 등부터 내려오기',
  'world-mat-fitnessball-bridge-curl': '짐볼 브리지와 무릎 굽히기',
  'world-reformer-reformer-shortbox-teaser': '리포머 숏박스 티저와 팔 돌리기',
  'world-reformer-reformer-overhead-scissors': '리포머 스트랩 · 공중 가위와 자전거 타기',
  'specialty-reformer-jumpboard-pilates-v-inner-thigh-beats':
    '리포머 점프보드 · 뛰며 뒤꿈치 맞대기',
  'specialty-mat-postnatal-foam-roller-wall-angel-standing':
    '산전·산후 서서 팔꿈치 굽혀 밴드 벌리기',
  'specialty-reformer-sport-golfer-reformer-prone-thoracic-windmill-tstrap':
    '골프 리포머 롱박스 · 팔 벌려 스완과 회전',
  'specialty-cadillac-pedopull-pilates-v-demi-plie-knee-bends': '페디풀 발끝 벌려 무릎 굽히기',
  'specialty-chair-high-electric-chair-standing-frog-press-front': '체어 서서 발끝 벌려 프로그',
  'specialty-mat-home-prop-toningball-standing-swan-and-side-reach':
    '토닝볼 들고 팔 접었다 옆으로 뻗기',
  'specialty-mat-home-mat-standing-pilates-hundred-balance-pump':
    '발끝 벌리고 서서 헌드레드 팔 흔들기',
  'specialty-mat-desk-reset-theraband-seated-w-external-draw':
    '손바닥을 위로 두고 팔꿈치 굽혀 밴드 벌리기',
};
const distinctTitle: Readonly<Record<string, string>> = {
  'original-chair-seated-pedal-press--var-single-leg': '체어 한 발로 페달 누르기',
  'original-chair-seated-arm-arc--var-one-arm': '체어에 앉아 한 팔 들기',
  'original-mat-seated-arm-reach--var-one-arm': '매트에 앉아 한 팔 뻗기',
  'original-mat-side-leg-lift--var-miniball': '옆으로 누워 발목 사이에 공 끼고 두 다리 들기',
  'expanded-mat-footwork--var-single-leg': '매트에 누워 한 발 뻗기',
  'expanded-reformer-rowing-hug--var-circle': '리포머 로잉 6 · 매직서클 앞으로 밀기',
};

// Match a line only in the slot where the catalog writer placed it. Imported
// notes can quote a stock sentence in a different position without losing it.
type ExpectedLine = string | readonly string[];
type CatalogLines = readonly [
  setup: ExpectedLine,
  motion: ExpectedLine,
  finish: ExpectedLine,
  easy: ExpectedLine,
  standard: ExpectedLine,
  hard: ExpectedLine,
];
function originalLines(source: PilatesExercise, suffix?: string): CatalogLines | undefined {
  switch (suffix) {
    case undefined:
      return [
        source.cues[0],
        source.cues[1],
        source.cues[2] ?? source.breathPattern + ' 리듬에 맞춰 흔들림 없이 제어해 주세요.',
        source.layers.easy,
        source.layers.standard,
        source.layers.hard,
      ];
    case 'var-bosu':
      return [
        '보수 돔 정중앙에 발이나 지지 부위를 안정적으로 두고 시선을 한 점에 고정해요.',
        source.cues[0],
        '속도를 낮추고 호흡을 고르게 이어가며 흔들림을 스스로 제어하는 감각을 키워요.',
        source.layers.easy,
        source.layers.standard,
        source.layers.hard,
      ];
    case 'var-miniball':
      return [
        [
          '두 무릎 사이에 공을 끼우고 편안하게 숨을 쉬어요.',
          '양무릎 사이나 골반 뒤에 공을 대고 편안하게 숨을 쉬어요.',
          '옆으로 누워 머리를 받친 뒤 두 발목 사이에 미니볼을 끼워요.',
          '두 발목 사이에 공을 끼우고 편안하게 숨을 쉬어요.',
        ],
        [source.cues[0], '공을 가볍게 감싸고 두 다리를 함께 조금 들어요.'],
        [
          '공이 빠지지 않을 정도로만 눌러요. 어깨와 목에는 힘을 빼요.',
          '골반이 뒤로 구르지 않게 두 다리를 같이 내려요.',
        ],
        '공에 닿는 느낌을 확인하고 움직이는 범위를 줄여요.',
        [
          '두 무릎 사이에 공을 끼우고 공에 닿는 힘을 고르게 유지해요.',
          '양무릎 사이나 골반 뒤에 공을 대고 공에 닿는 힘을 고르게 유지해요.',
          '발목 사이에 공을 끼우고 두 다리를 함께 들었다 천천히 내려요.',
          '두 발목 사이에 공을 끼우고 공에 닿는 힘을 고르게 유지해요.',
        ],
        '공의 모양을 그대로 유지하면서 돌아오는 속도를 조금 늦춰요.',
      ];
    case 'var-roller':
      return [
        [
          '척추 세로선 아래 폼롤러를 받치고 몸통이 좌우로 구르지 않게 중심축을 먼저 고정해요.',
          '전완 또는 정강이 아래 폼롤러를 안정적으로 얹고 몸통이 좌우로 구르지 않게 중심축을 먼저 고정해요.',
        ],
        source.cues[0],
        '동작 속도보다 롤러 위에서 수평 균형을 지키는 정교함에 집중해요.',
        source.layers.easy,
        source.layers.standard,
        source.layers.hard,
      ];
    case 'var-band':
      return [
        '세라밴드를 양손에 감아 어깨너비로 부드럽게 당겨 견갑대 연결을 먼저 켜요.',
        source.cues[0],
        '돌아올 때 밴드가 느슨하게 풀리지 않게 10% 기본 장력을 끝까지 유지해요.',
        source.layers.easy,
        source.layers.standard,
        source.layers.hard,
      ];
    case 'var-circle':
      return [
        [
          '무릎 위 허벅지 안쪽(또는 발목 사이)에 써클링을 끼워 탄성 저항을 일정하게 유지한 채 시작해요.',
          '양손바닥 사이에 써클링을 쥐고 가슴 앞에서 지그시 누르며 탄성 저항을 일정하게 유지한 채 시작해요.',
        ],
        source.cues[0],
        '돌아올 때 링이 튕겨 나가지 않게 탄성을 끝까지 버티며 천천히 풀어줘요.',
        '써클링 압박 강도를 30% 가볍게 유지해 정렬 감각만 먼저 챙겨요.',
        '내쉬는 구간마다 써클링을 부드럽게 압박하며 8~10회 컨트롤해요.',
        '써클링 압박을 50% 유지한 채 동작 끝 지점에서 2초 등척성 홀드를 더해요.',
      ];
    case 'var-pulse':
      return [
        '목표 근육이 가장 선명하게 켜지는 정점 구간에서 2cm 폭으로 리듬감 있게 3회 펄스해요.',
        '펄스하는 동안 반동으로 관절을 튕기지 말고 호흡을 짧게 세 번 나누어 내쉬어요.',
        source.cues[0],
        '3펄스 대신 부드러운 2펄스로 짧게 호흡하며 정렬을 지켜요.',
        '정점 2cm 범위에서 3회 제어 펄스 후 천천히 시작 자세로 복귀해요.',
        '마지막 8회차에 연속 8펄스를 더해 강렬한 근지구력 피니시로 마무리해요.',
      ];
    case 'var-toningball':
      return [
        '양손에 0.5~1kg 가벼운 토닝볼을 쥐고 어깨가 뜨지 않게 견갑을 넓게 고정해요.',
        source.cues[0],
        '팔을 들어 올릴 때 갈비뼈가 들리지 않게 호흡을 내쉬며 복부 코어를 잠가요.',
        source.layers.easy,
        source.layers.standard,
        source.layers.hard,
      ];
    case 'var-single-leg':
      return [
        '한 다리를 테이블탑 또는 사선으로 길게 띄워 양쪽 골반 높이가 수평을 지키게 세팅해요.',
        source.cues[0],
        '좌우 같은 횟수로 진행하며 약한 쪽 다리의 정렬과 리듬을 더 정교하게 챙겨주세요.',
        '반대쪽 발뒤꿈치만 살짝 띄우는 킥스탠드 지지로 편측 감각부터 익혀요.',
        '한 다리를 테이블탑으로 유지하며 좌우 각각 8회 균형 있게 컨트롤해요.',
        '띄운 다리를 천장으로 길게 뻗어 긴 지렛대 항회전 코어 부하까지 끌어올려요.',
      ];
    case 'var-hold':
      return [
        '동작 정점에서 자세를 완전히 멈추고 코로 마시고 입으로 길게 내쉬며 5초간 유지해요.',
        '멈춰 있는 동안 숨을 참지 말고 날숨마다 심부 복횡근을 한 번 더 단단히 조여줘요.',
        '홀드가 끝난 뒤에도 힘을 툭 풀지 말고 4박자에 걸쳐 천천히 시작 자세로 돌아와요.',
        '정점 홀드 시간을 3초(1호흡)로 설정해 정렬 흔들림이 없는지 점검해요.',
        '정점에서 5초(2호흡) 등척성 유지 후 느리게 복귀하는 패턴을 6회 반복해요.',
        '정점 5초 홀드 중 팔·발목 미세 움직임을 더해 심부 안정화 지구력을 극대화해요.',
      ];
    case 'var-prep':
      return [
        '가동 범위를 60~70%로 줄이고 무릎 굽힘·지지면 확대로 초보자도 안전하게 진입해요.',
        source.layers.easy,
        '불편한 관절 압박 없이 목표 근육이 부드럽게 켜지는 지점까지만 정확히 반복해요.',
        '지지면을 최대한 넓히고 호흡과 시작 자세 정렬만 5회 집중 연습해요.',
        '축소된 지렛대(무릎 굽힘 또는 보조 스프링)로 8회 흔들림 없이 완성해요.',
        '정렬이 완벽히 안정되면 본 동작(원자 아키타입)으로 자연스럽게 단계를 올려요.',
      ];
    case 'var-light-spring':
      return [
        [
          '스프링을 1B (라이트 코어 제어)로 가볍게 낮춰 기구 보조를 줄이고 심부 코어 제어력을 깨워요.',
          '스프링을 1 Medium로 가볍게 낮춰 기구 보조를 줄이고 심부 코어 제어력을 깨워요.',
          '스프링을 1R로 가볍게 낮춰 기구 보조를 줄이고 심부 코어 제어력을 깨워요.',
          '스프링을 1B로 가볍게 낮춰 기구 보조를 줄이고 심부 코어 제어력을 깨워요.',
          '스프링을 1 Medium (라이트 제어)로 가볍게 낮춰 기구 보조를 줄이고 심부 코어 제어력을 깨워요.',
        ],
        '캐리지나 페달이 탄성에 흔들리지 않게 3초씩 느리고 매끄럽게 밀고 당겨주세요.',
        source.cues[1],
        '이동 범위를 절반으로 줄여 가벼운 스프링의 흔들림 제어 감각부터 익혀요.',
        [
          '1B (라이트 코어 제어) 경량 세팅에서 3초 느린 템포로 8회 정밀하게 컨트롤해요.',
          '1 Medium 경량 세팅에서 3초 느린 템포로 8회 정밀하게 컨트롤해요.',
          '1R 경량 세팅에서 3초 느린 템포로 8회 정밀하게 컨트롤해요.',
          '1B 경량 세팅에서 3초 느린 템포로 8회 정밀하게 컨트롤해요.',
          '1 Medium (라이트 제어) 경량 세팅에서 3초 느린 템포로 8회 정밀하게 컨트롤해요.',
        ],
        '끝 지점에서 캐리지·페달을 2초 완전히 정지시켜 심부 안정화근을 극대화해요.',
      ];
    case 'var-loopband':
      return [
        '무릎 위 허벅지에 루프밴드를 걸고 밴드가 헐거워지지 않게 바깥으로 가볍게 밀어 유지해요.',
        source.cues[0],
        '돌아오는 구간에서도 밴드 탄성에 끌려 무릎이 모이지 않게 천천히 제어해요.',
        '가장 부드러운 라이트 루프밴드로 무릎 정렬 피드백만 가볍게 느껴요.',
        '미디엄 루프밴드를 걸고 엉덩이 바깥 텐션을 끝까지 유지하며 10회 진행해요.',
        '매 반복 정점에서 무릎을 바깥으로 2회 밀어내는 외전 펄스를 추가해요.',
      ];
    case 'var-rotation':
      return [
        '기본 동작의 정점에서 양쪽 골반을 고정한 채 흉골과 갈비뼈를 부드럽게 회전해요.',
        '팔만 넘기지 말고 시선과 가슴뼈가 함께 돌아가는 나선형 흉추 움직임을 느껴요.',
        '내쉬며 회전하고 들이마시며 정수리가 길어지게 중앙으로 돌아와 좌우 대칭을 맞춰요.',
        '회전 각도를 15~20도 작게 유지해 골반이 따라 돌지 않는 분리 감각부터 익혀요.',
        '기본 동작 끝에 좌우 교대 흉추 회전을 결합해 8~10회 유려하게 연결해요.',
        '회전 정점에서 2초 숨을 더 내쉬며 복사근 깊은 수축을 유지한 뒤 복귀해요.',
      ];
    case 'var-one-arm':
      return [
        '한 팔로만 움직이면서 반대쪽 어깨와 갈비뼈가 따라 회전하지 않게 복사근으로 잠가요.',
        source.cues[0],
        '좌우 각각 8~10회 진행하며 평소 덜 쓰던 약한 쪽 팔의 견갑 안정성을 집중 점검해요.',
        '반대쪽 손끝을 갈비뼈 옆에 대고 몸통이 돌아가지 않는지 촉각으로 확인하며 진행해요.',
        '좌우 각각 8~10회 정면 축을 흔들림 없이 유지하며 컨트롤해요.',
        '반대쪽 팔을 앞으로 길게 뻗어 고정한 채 진행해 항회전 코어 부하를 끌어올려요.',
      ];
  }
}
function exactLine(value: string, expected: ExpectedLine | undefined): boolean {
  return typeof expected === 'string' ? value === expected : !!expected?.includes(value);
}

function exercisePlanText<T extends PilatesExercise>(
  seed: T,
  reviewed: T,
  source: PilatesExercise,
  notes: PlanningText,
  suffix?: string,
  observe = false,
): T {
  if (
    seed.apparatus !== source.apparatus ||
    seed.bodyPosition !== source.bodyPosition ||
    seed.requiredEquipment?.join('|') !== source.requiredEquipment?.join('|') ||
    (!suffix && seed.nameEn !== source.nameEn)
  )
    return reviewed;
  const [label, setup, movement, finish, breath, caution, easy, hard] = notes;
  const alternative = suffix ? variationNotes[seed.id] : undefined;
  const baseOnly = !!suffix && !alternative;
  const cues = [
    alternative?.[1] || setup,
    alternative?.[0] || movement,
    alternative?.[2] || finish,
  ];
  const basicTitle = suffix ? label + ' · ' + suffixes[suffix][1] : label;
  const nameKo = distinctTitle[seed.id] ?? basicTitle;
  const original = originalLines(source, suffix);
  if (!original) return reviewed;
  const cueText = seed.cues.map((value, index) =>
    index < 3 && exactLine(value, original[index]) ? cues[index] : reviewed.cues[index],
  );
  const layer = (key: keyof ExerciseLayers, updated: string) =>
    exactLine(seed.layers[key], original[key === 'easy' ? 3 : key === 'standard' ? 4 : 5])
      ? updated
      : reviewed.layers[key];
  const correction = planExceptions[seed.id];
  const safety =
    baseOnly && !observe ? '기본 동작만 연습해요. ' + caution : (correction?.caution ?? caution);
  return {
    ...reviewed,
    nameKo,
    breathPattern:
      seed.breathPattern === source.breathPattern
        ? (correction?.breath ?? breath)
        : reviewed.breathPattern,
    precautions: seed.precautions === source.precautions ? safety : reviewed.precautions,
    cues: cueText,
    layers: {
      easy: layer('easy', alternative?.[1] || easy),
      standard: layer('standard', cues[1]),
      hard: layer(
        'hard',
        baseOnly && !observe
          ? '강사와 기본 동작을 먼저 확인해요.'
          : alternative?.[2] || correction?.hard || hard,
      ),
    },
  };
}

const planExceptions: Readonly<
  Record<string, { caution?: string; breath?: string; hard?: string }>
> = {
  'crawled-reformer-side-arm-rotation--var-circle': {
    caution: '강사와 캐리지가 움직이지 않는지 확인해요. 스트랩은 내려놓고 두 손으로 링만 잡아요.',
    breath: '링과 가슴을 함께 돌리며 내쉬고 정면으로 돌아오며 들이쉬어요.',
  },
  'original-chair-seated-pedal-press--var-single-leg': {
    caution: '강사와 한 발로 누를 수 있는 페달인지 확인해요. 발은 페달이 멈춘 뒤 바꿔요.',
    breath: '왼발로 페달을 누르는 동안 숨을 천천히 내쉬어 봐요.',
  },
  'original-chair-seated-arm-arc--var-rotation': {
    breath: '팔을 올리고 내쉬며 가슴을 조금 돌려요. 정면에서 편히 들이쉬어요.',
  },
  'original-mat-side-leg-lift--var-miniball': {
    breath: '두 발목에 공을 끼운 채 다리를 들며 내쉬어 봐요.',
  },
  'expanded-mat-footwork--var-single-leg': {
    breath: '한쪽 무릎을 펴며 내쉬고 접을 때 들이쉬어 봐요.',
  },
  'expanded-reformer-rowing-hug--var-circle': {
    caution: '강사와 캐리지가 움직이지 않게 확인해요. 스트랩을 내려놓고 링만 잡아요.',
    breath: '링을 앞으로 보내며 편하게 내쉬고 가슴 쪽으로 가져오며 들이쉬어요.',
  },
  'expanded-reformer-rowing-from-chest--var-rotation': {
    breath: '팔을 뻗고 가슴을 조금 돌리며 내쉬어요. 들이쉬며 정면을 봐요.',
  },
  'expanded-reformer-rowing-hug--var-rotation': {
    breath: '팔을 둥글게 모으며 내쉬고 들이쉬며 정면으로 돌아와요.',
  },
};

const matOriginalCues = [
  '허리 주변을 감싸는 보이지 않는 코르셋 끈을 조이듯 복횡근을 먼저 수축한 뒤 움직임을 시작합니다.',
  '빠른 속도보다 척추 마디마디의 정밀한 컨트롤에 집중하여 심부 안정화 근육을 깨웁니다.',
  '코로 갈비뼈 뒷면까지 들쉬기 → 입으로 내쉬며 복부 코르셋을 조이듯 체스트 리프트 리듬에 맞춰 흔들림 없이 제어해 주세요.',
];
const matClassVariations: Readonly<Record<string, readonly [string, string, string]>> = {
  'var-circle': [
    '무릎을 세우고 허벅지 안쪽에 링을 끼워요. 두 손으로 뒤통수를 받쳐요.',
    '링을 가볍게 감싸고 등 위쪽을 매트에서 조금 떼요.',
    '무릎은 그대로 두고 등부터 내려요. 머리는 마지막에 내려요.',
  ],
  'var-pulse': [
    '무릎을 세우고 두 손으로 뒤통수를 받쳐요.',
    '머리를 손에 맡긴 채 등 위쪽만 조금 들었다 낮춰요.',
    '고개를 뒤로 젖히지 않고 등부터 내려와요.',
  ],
  'var-hold': [
    '무릎을 세우고 두 손으로 뒤통수를 받쳐요.',
    '등 위쪽이 살짝 들린 자리에서 숨을 이어 가요.',
    '등을 먼저 내리고 머리를 마지막에 내려요.',
  ],
};
const matBaseCues = [
  '무릎을 세우고 두 손으로 뒤통수를 받쳐요.',
  '숨을 내쉬며 등 위쪽을 매트에서 조금 떼요.',
  '등을 먼저 내리고 머리를 마지막에 내려요.',
];

// These rows also ship in the shorter, local list. Matching their actual
// text lets the two- and three-cue versions use the same instructions.
// The seed files import this module, so importing the catalog from here
// would introduce a registration cycle.
type StudioClassSource = readonly [
  apparatus: PilatesExercise['apparatus'],
  position: PilatesExercise['bodyPosition'],
  videoId: string,
  breath: string,
  caution: string,
  cues: readonly string[],
  stages?: readonly [easy: string, standard: string, hard: string],
];
type StudioClassGuide = readonly [
  setup: string,
  movement: string,
  finish: string,
  breath: string,
  caution: string,
  easy?: string,
  hard?: string,
];

const studioClasses: Readonly<
  Record<string, { source: StudioClassSource; guide: StudioClassGuide }>
> = {
  'ex-warmup-01': {
    source: [
      'reformer',
      'supine',
      '',
      '코로 깊게 들쉬며 갈비뼈 양옆 확장 → 입으로 가늘게 내쉬며 아랫배 납작하게 닫기',
      '목과 승모근에 과긴장이 들어가지 않도록 턱이 들리지 않게 유도합니다.',
      [
        '무릎 사이에 미니볼을 가볍게 끼워 내전근 텐션을 깨워주세요.',
        '꼬리뼈(6시)와 배꼽(12시) 사이로 작은 구슬을 굴리듯 골반 경사를 부드럽게 만듭니다.',
        '어깨와 귀 사이가 멀어지도록 쇄골을 옆으로 길게 펼쳐주세요.',
      ],
      [
        '두 발을 풋바에 안정적으로 두고 골반 12시-6시 틸팅만 집중 진행',
        '미니볼 30% 조이기 + 골반 시계 방향/반시계 방향 12방위 서클',
        '두 다리 테이블탑(Tabletop) 유지 상태에서 골반 중립 고정 & 암 플로트 호흡',
      ],
    ],
    guide: [
      '무릎 사이에 미니볼을 가볍게 끼우고 양발을 받쳐요.',
      '꼬리뼈를 배꼽 쪽으로 조금 말아 봐요.',
      '골반을 되돌려 허리 밑에 작은 틈을 남겨요.',
      '골반을 말며 내쉬고 옆구리가 넓어지게 들이쉬어요.',
      '턱을 들거나 목으로 캐리지를 누르지 않아요.',
    ],
  },
  'ex-warmup-02': {
    source: [
      'cadillac',
      'kneeling',
      '7ZFi1eX9z_0',
      '들쉬며 정수리 길게 세우기 → 내쉬며 정수리부터 분절해 바를 앞으로 밀어내기',
      '손목이 꺾이지 않도록 손등과 전완근 일직선을 유지합니다.',
      [
        '겨드랑이 아래 전거근을 끌어내려 롤다운 바를 누르는 힘을 유지하세요.',
        '허리가 꺾이지 않도록 배꼽을 등 쪽으로 당기며 C-커브를 먼저 만듭니다.',
        '하단에서 흉추를 길게 신전하며 가슴을 매트 쪽으로 부드럽게 녹여냅니다.',
      ],
      [
        '양반다리(Seated) 자세에서 짧은 가동범위로 C-커브 분절만 진행',
        '톨 닐링(Tall Kneeling) 자세에서 롤다운 + 하단 스완 신전 연결',
        '한 손씩 교차 잡고 흉추 로테이션(Thoracic Saw) 추가',
      ],
    ],
    guide: [
      '강사와 롤다운 바를 확인하고 무릎 위에 골반을 세워요.',
      '두 손으로 바를 앞쪽 아래로 보내며 등을 둥글게 말아요.',
      '바를 잡은 채 천천히 등을 세워요.',
      '들이쉬며 등을 세우고 내쉬며 바를 내려요.',
      '바를 내릴 때 손목을 접지 않아요. 손등과 팔뚝이 나란한지 봐요.',
    ],
  },
  'ex-warmup-03': {
    source: [
      'mat',
      'supine',
      'rr38TSdDIfY',
      '들쉬며 양팔 만세 → 내쉬며 큰 원을 그려 골반 옆으로 회수',
      '어깨 충돌증후군이 있는 회원님은 팔꿈치를 살짝 구부려 범위를 줄입니다.',
      [
        '폼롤러 위에 뒤통수부터 꼬리뼈까지 척추 전체가 빈틈없이 닿도록 정렬하세요.',
        '팔을 머리 위로 넘길 때 갈비뼈가 들뜨지 않게 명치를 지긋이 닫아줍니다.',
        '날개뼈가 폼롤러를 부드럽게 감싸 안는 느낌을 느껴보세요.',
      ],
      [
        '두 발 바닥 지지 상태에서 작은 암써클 진행',
        '광범위 암써클 + 스캐퓰라 프로트랙션/리트랙션 연결',
        '한 다리씩 테이블탑 마칭(Marching) 결합하여 코어 흔들림 제어',
      ],
    ],
    guide: [
      '세로로 둔 폼롤러가 머리와 골반을 모두 받치게 누워요.',
      '두 팔을 들어 양옆으로 둥글게 벌려요.',
      '등은 롤러에 두고 팔을 몸 옆으로 내려요.',
      '팔을 들며 들이쉬고 원을 그리며 내쉬어요.',
      '롤러가 구르거나 어깨가 걸리면 멈춰요. 팔을 펼 공간부터 확인해요.',
    ],
  },
  'ex-footwork-01': {
    source: [
      'reformer',
      'supine',
      'QDBzjlhKsco',
      '내쉬며 캐리지 길게 밀어내기 → 들쉬며 저항 느끼며 천천히 복귀',
      '무릎이 안쪽(X자)으로 모이지 않도록 두 번째 발가락과 슬개골 라인을 일치시킵니다.',
      [
        '발뒤꿈치(Heels) → 발아치(Arches) → 필라테스 V(Toes V) → 텐던 스트레치(Running) 순서로 이어갑니다.',
        '무릎을 다 폈을 때 관절을 과신전(Locking)하지 말고 허벅지 안쪽을 지퍼 잠그듯 끌어올리세요.',
        '돌아올 때 캐리지가 쿵 부딪히지 않도록 마지막 5cm를 속근육으로 브레이크 걸어줍니다.',
      ],
      [
        '2R 1B 기본 세팅으로 각 포지션 8회씩 정석 리듬 진행',
        '발목 또는 허벅지 사이에 미니볼 끼우고 상단에서 3카운트 펄스(Pulse) 추가',
        '스프링 2R로 낮추고 싱글 레그(Single Leg) 바이시클 & 스레드 더 니들 연결',
      ],
    ],
    guide: [
      '등을 대고 누워 두 뒤꿈치를 풋바에 나란히 올려요.',
      '무릎을 발끝 방향으로 펴며 캐리지를 밀어요.',
      '뒤꿈치를 댄 채 무릎을 함께 접어 돌아와요.',
      '밀 때 내쉬고 돌아올 때 들이쉬어 봐요.',
      '무릎이 안으로 모이거나 뒤로 꺾이지 않게 해요. 발 위치는 캐리지가 멈춘 뒤 바꿔요.',
    ],
  },
  'ex-footwork-02': {
    source: [
      'reformer',
      'supine',
      '',
      '내쉬며 링을 밀어내며 캐리지 확장 → 들쉬며 텐션 유지한 채 복귀',
      '고관절 외회전 시 발끝 각도와 무릎 방향이 어긋나지 않게 주의합니다.',
      [
        '허벅지 바깥쪽에 써클링을 착용해 중둔근 외전 텐션을 먼저 만든 뒤 캐리지를 밀어냅니다.',
        '캐리지 위에서 골반이 좌우로 흔들리지 않게 양쪽 엉덩이 무게중심을 50:50으로 고정하세요.',
        '탑 포지션에서 써클링을 바깥으로 5회 짧게 벌려 중둔근 자극을 극대화합니다.',
      ],
      [
        '써클링 없이 풋바 양끝 와이드 힐/토 포지션으로 진행',
        '써클링 외측 착용(외전) 8회 + 내측 착용(내전) 8회 콤비네이션',
        '중간 지점(Halfway) 홀드 상태에서 힐 업/다운 카프 엘리베이션 10회 추가',
      ],
    ],
    guide: [
      '강사와 허벅지 바깥에 링을 두르고 양발을 넓게 딛어요.',
      '링을 양옆으로 가볍게 밀며 무릎을 펴요.',
      '풋바에 발을 댄 채 무릎을 천천히 접어요.',
      '다리를 펴며 내쉬고 링에 닿는 느낌을 유지하며 들이쉬어요.',
      '무릎과 발끝이 같은 쪽을 향하는지 살펴요. 링이 미끄러지면 멈춰요.',
    ],
  },
  'ex-footwork-03': {
    source: [
      'chair',
      'seated',
      'iPEpNe3OhcA',
      '들쉬며 코어 세팅 → 내쉬며 정수리는 천장으로, 페달은 바닥으로 프레스',
      '고관절 굴곡근(장요근)만 과사용되지 않도록 아랫배를 먼저 끌어올립니다.',
      [
        '좌골(Sit-bones) 두 개를 체어 시트에 수직으로 꽂아 척추를 타워처럼 길게 세웁니다.',
        '페달을 밟아 내릴 때 상체가 뒤로 눕거나 앞으로 쏟아지지 않게 복부 코르셋을 조여주세요.',
        '페달이 올라올 때 다리가 튕겨 올라오지 않게 허벅지 뒤쪽 힘으로 컨트롤합니다.',
      ],
      [
        '양손으로 시트 양옆을 가볍게 잡고 양발 힐/토 프레스 진행',
        '양팔 지니(Genie) 포지션 또는 만세 상태에서 더블 레그 펌프',
        '한 다리 뻗어 올린 상태에서 싱글 레그 펌프 좌/우 각 8회',
      ],
    ],
    guide: [
      '체어에 앉아 강사와 페달에 두 발을 올려요.',
      '가슴을 세우고 두 다리로 페달을 내려요.',
      '무릎을 접으며 페달이 올라오는 속도를 늦춰요.',
      '들이쉬며 몸을 세우고 내쉬며 페달을 눌러요.',
      '페달이 올라올 때 몸이 뒤로 밀리면 범위를 줄여요. 두 발을 갑자기 떼지 않아요.',
    ],
  },
  'ex-bridging-01': {
    source: [
      'reformer',
      'supine',
      'lqaIxlzhBw4',
      '내쉬며 꼬리뼈부터 말아 브릿지 업 → 들쉬며 밀고 → 내쉬며 당긴 후 윗등부터 분절 하강',
      '헤드레스트는 반드시 Flat! 햄스트링 쥐가 잘 나는 회원님은 풋바에 발아치(Arches)를 대거나 스프링을 2R 1B로 높입니다.',
      [
        '주의! 브릿지 전 반드시 헤드레스트를 완전히 평평하게(Flat) 내려 경추를 보호하세요.',
        '골반을 들어 올릴 때 캐리지가 전혀 밀리지 않도록 뒤꿈치로 풋바를 내 몸 쪽으로 끌어당기는 힘을 씁니다.',
        '브릿지 탑에서 무릎-골반-어깨 사선 라인을 유지한 채 캐리지를 15cm만 밀었다가 햄스트링 힘으로 당겨옵니다.',
      ],
      [
        '스프링 2R 1B 세팅 후 캐리지 고정 상태에서 척추 분절 업/다운만 진행',
        '스프링 2R + 무릎 사이 미니볼 조이며 브릿지 홀드 & 햄스트링 컬 6회',
        '싱글 레그 브릿지(한 다리 천장 뻗기) 상태에서 캐리지 인/아웃 컨트롤',
      ],
    ],
    guide: [
      '머리받침을 평평하게 내리고, 캐리지를 멈춘 채 골반을 들어요.',
      '어깨에서 무릎까지 사선을 지키며 캐리지를 조금만 밀어요.',
      '무릎을 접어 캐리지를 당긴 뒤 등부터 내려요.',
      '내쉬며 골반을 들어요. 캐리지를 밀며 들이쉬고 당기며 내쉬어요.',
      '강사와 먼저 머리받침을 내리고 발 위치를 맞춰요. 골반을 든 채 고개를 돌리지 않아요.',
    ],
  },
  'ex-bridging-02': {
    source: [
      'cadillac',
      'supine',
      'EKSYuCaEX7s',
      '내쉬며 푸시스루 바를 발볼로 밀어 올리며 척추 분절 브릿지',
      '하단 스프링 안전 스트랩 체결 여부를 반드시 확인하고 발이 미끄러지지 않게 논슬립 양말을 착용합니다.',
      [
        '하단 스프링이 걸린 푸시스루 바에 발아치를 걸고, 바가 흔들리지 않게 둔근으로 수직 지지합니다.',
        '윗등(견갑골 하각)부터 한 마디씩 매트에 도장 찍듯 천천히 내려오며 척추 마디마디를 늘려주세요.',
        '탑 포지션에서 무릎을 접었다 펴며 발목과 고관절 굴곡 제어를 연결합니다.',
      ],
      [
        '매트 바닥에 두 발을 두고 롤다운 바를 손으로 잡은 채 기본 브릿지 진행',
        '타워 바에 양발 걸고 브릿지 업/다운 분절 + 니 벤드 6회',
        '한 발은 바 지지, 반대 발은 천장 뻗어 싱글 레그 숄더 브릿지 연결',
      ],
    ],
    guide: [
      '바닥 브리지부터 익혀요. 강사가 안전장치와 하단 스프링을 확인하고 바를 받치면 두 발을 대요.',
      '두 발로 바를 계속 받치며 골반을 천천히 들어요.',
      '강사가 바를 받치는 동안 등부터 테이블에 내려요.',
      '골반을 들며 내쉬고 내려오는 동안 편하게 숨 쉬어요.',
      '강사가 바를 잡을 때까지 양발을 떼지 않아요. 발이 밀리면 바로 알려요.',
    ],
  },
  'ex-core-01': {
    source: [
      'reformer',
      'supine',
      'vx4DdBWY6kQ',
      '5카운트 스타카토 들쉬고(In 2-3-4-5) → 5카운트 스타카토 내쉬기(Out 2-3-4-5)',
      '목 통증 호소 시 헤드레스트를 올린 상태에서 머리를 내려놓고(Head down)하거나 한 손으로 뒤통수를 받치게 합니다.',
      [
        '양손에 핸드 스트랩을 걸고 손목이 꺾이지 않게 손끝을 멀리 뻗어 광배근부터 연결합니다.',
        '컬업(Curl-up) 시 턱 밑에 계란 하나 공간을 유지하고 시선은 허벅지 안쪽을 바라보세요.',
        '헌드레드 펌핑 시 어깨가 흔들리지 않게 몸통은 단단히 고정하고 팔만 골반 옆에서 힘차게 위아래로 흔듭니다.',
      ],
      [
        '머리 내려놓고(Head Down) 다리 테이블탑에서 암 프레스 & 암 써클 진행',
        '상체 컬업 + 테이블탑에서 헌드레드 50카운트 + 45도 다리 뻗어 50카운트',
        '코디네이션(Coordination: 뻗기-오픈/클로즈-무릎 접기-상체 하강) 6회 추가',
      ],
    ],
    guide: [
      '양손에 스트랩을 잡고 무릎을 접어 들어요.',
      '두 손을 내리면서 등 위쪽을 조금 들어요.',
      '등과 머리를 차례로 내리며 두 팔을 올려요.',
      '가슴을 들 때 내쉬어요. 이어지는 팔 동작에서는 숨을 나눠 쉬어요.',
      '컬업할 때 턱이 가슴에 닿지 않게 해요. 목이 불편하면 머리를 내려요.',
    ],
  },
  'ex-core-02': {
    source: [
      'reformer',
      'seated',
      'iUv1gxF5JcA',
      '들쉬며 꼬리뼈 말아 하프 롤백 → 내쉬며 복부 스쿱(Scoop)으로 복귀',
      '요추 디스크 병력이 있는 회원님은 라운드백 대신 중립 척추 힌지(Flat Back Hinge) 위주로 진행합니다.',
      [
        '풋 스트랩에 두 발을 단단히 걸고 박스 앞쪽에서 손바닥 한 뼘 뒤에 앉아 세팅합니다.',
        '라운드백: 아랫배를 등 뒤로 깊게 파내며(C-Curve) 어깨는 긴장을 풀고 내려갑니다.',
        '트위스트 & 리치: 골반과 두 무릎 높이가 절대 밀리지 않게 고정하고 갈비뼈(흉곽)만 회전하세요.',
      ],
      [
        '양손을 가슴 앞에 포개고 짧은 각도(30도) 하프 롤백 진행',
        '다웰 바(Dowel Bar)를 들고 라운드백 6회 + 플랫백 6회 + 트위스트 6회',
        '어라운드 더 월드(Around the World) 및 트리(Tree) 스트레칭 연결',
      ],
    ],
    guide: [
      '강사와 숏박스가 고정됐는지 보고 양발을 고정띠에 걸어요.',
      '등을 둥글게 말며 조금 기댄 뒤 가슴을 한쪽으로 돌려요.',
      '정면을 보고 골반 위로 등을 세워요.',
      '등을 말며 들이쉬고 정면으로 돌아와 몸을 세우며 내쉬어요.',
      '허리를 굽히거나 돌리기 어렵다면 움직임을 더하지 말고 강사와 확인해요.',
    ],
  },
  'ex-core-03': {
    source: [
      'mat',
      'supine',
      'DhO6u5pB0xo',
      '동작 교대마다 짧은 호흡 내쉬기 (후! 후!)',
      '경추 피로도가 높을 경우 중간중간 머리를 내리고 다리 동작만 이어가도록 안내합니다.',
      [
        '날개뼈 하각이 매트에서 떨어진 컬업 높이를 5가지 동작 내내 일정하게 유지하는 것이 핵심입니다.',
        '크리스크로스(Criss-Cross) 시 팔꿈치만 무릎으로 가져가지 말고, 겨드랑이 전체를 반대쪽 무릎으로 회전하세요.',
        '허리가 매트에서 뜨지 않도록 배꼽을 매트 바닥에 단단히 압착합니다.',
      ],
      [
        '머리 내려놓고 다리 각도를 천장 쪽(75도)으로 높여 하복부 안정화 집중',
        '싱글 레그 → 더블 레그 → 시저스 → 로워 리프트 → 크리스크로스 각 8회',
        '발목 또는 손에 써클링/토닝볼을 들고 정지 카운트(2초 홀드) 추가',
      ],
    ],
    guide: [
      '무릎을 접고 두 손으로 링을 잡아요.',
      '등이 뜨지 않는 높이로 다리를 뻗으며 팔을 멀리 보내요.',
      '다리를 접어 오며 링을 무릎 쪽으로 가져와요.',
      '두 다리를 뻗었다 접는 동안 숨을 짧게 나눠 내쉬어 봐요.',
      '목이 불편하면 머리를 내려요. 허리가 들리면 다리를 조금 덜 뻗어요.',
    ],
  },
  'ex-upper-01': {
    source: [
      'reformer',
      'kneeling',
      'khdMmxqpEXk',
      '들쉬며 스트랩을 골반 뒤로 당겨 홀드(고개 좌/우 회전) → 내쉬며 천천히 복귀',
      '무릎이 예민한 회원님은 캐리지 위에 패드를 덧대거나 엉덩이를 뒤꿈치에 살짝 내려놓고(Low Kneeling) 진행합니다.',
      [
        '스트랩을 당길 때 어깨가 앞으로 말리지 않도록 쇄골을 활짝 열고 날개뼈를 뒷주머니 쪽으로 끌어내립니다.',
        '톨 닐링(무릎 선 자세)에서 허벅지 앞쪽과 엉덩이에 힘을 줘서 골반이 뒤로 빠지지 않게 벽처럼 세워주세요.',
        '시티드 트위스트로 전환 시 좌우 각 8회씩 갈비뼈 전체가 회전문처럼 돌아가도록 유도합니다.',
      ],
      [
        '스프링 1B 세팅 후 양반다리(Seated) 또는 로우 닐링에서 진행',
        '스프링 1R + 톨 닐링 체스트 익스팬션 8회 + 스파인 트위스트 좌/우 각 8회',
        '한 손에 두 스트랩을 모아 잡고 닐링 보우 앤 애로우(Bow & Arrow) 로테이션 연결',
      ],
    ],
    guide: [
      '강사와 무릎을 댈 자리를 정하고 무릎 위에 골반을 세워요.',
      '가슴은 정면을 보고 두 손을 골반 옆으로 당겨요.',
      '정강이를 캐리지에 댄 채 양손을 앞으로 돌려보내요.',
      '줄을 당기며 들이쉬고 팔을 앞으로 보내며 내쉬어요.',
      '무릎이 불편하거나 균형이 흔들리면 멈춰요. 줄에 몸이 끌려가지 않게 해요.',
    ],
  },
  'ex-upper-02': {
    source: [
      'reformer',
      'seated',
      '6iDJKeUAS5k',
      '내쉬며 팔을 앞으로 뻗어 트레이 서빙 → 들쉬며 가슴 활짝 열고 암써클',
      '승모근이 귀 쪽으로 솟지 않도록 어깨 하강 큐잉을 지속적으로 제공합니다.',
      [
        '두 다리를 앞으로 뻗고(햄스트링이 타이트하면 양반다리) 척추를 정수리까지 수직으로 세워 앉습니다.',
        '써브 어 트레이(Serve a Tray): 팔꿈치를 옆구리에서 앞으로 뻗을 때 몸통이 뒤로 밀리지 않게 복부로 버텨주세요.',
        '더 쉐이브(The Shave): 뒤통수 뒤에서 엄지손가락을 맞대고 정수리 사선 위로 팔꿈치를 펴며 삼두근과 하부승모근을 씁니다.',
      ],
      [
        '양반다리(Cross-legged)로 앉아 짧은 레버리지로 암 프레스 진행',
        '1B 스프링에서 백 로잉 6회 + 써브 어 트레이 8회 + 더 쉐이브 8회',
        '1R 스프링으로 올려 로잉 인투 더 스턴(Into the Sternum) 풀 시퀀스 완성',
      ],
    ],
    guide: [
      '풋바를 보고 앉아 가슴 앞에서 양손으로 스트랩을 잡아요.',
      '몸을 세운 채 두 손을 앞쪽 사선 위로 뻗어요.',
      '팔꿈치를 접으며 두 손을 가슴 앞으로 되돌려요.',
      '앞으로 뻗으며 내쉬고 손을 가져오며 들이쉬어요.',
      '어깨가 귀 쪽으로 올라가면 손을 조금 낮춰요. 손목을 뒤로 꺾지 않아요.',
    ],
  },
  'ex-upper-03': {
    source: [
      'cadillac',
      'standing',
      'pbwDO-mK8rg',
      '내쉬며 펀치 & 몸통 트위스트 → 들쉬며 중심 복귀',
      '손목이 꺾이지 않게 그립을 주먹 쥐듯 단단히 잡도록 지도합니다.',
      [
        '캐딜락 기둥을 등지고 서서 두 발을 골반 너비로 단단히 뿌리내리고 몸통을 5도만 살짝 앞으로 기울입니다(Pilates Stance).',
        '복싱(Boxing) 시 한 팔은 앞으로 뻗고 반대 팔은 뒤로 당기며 흉추 회전을 함께 연결하세요.',
        '스프링 장력에 몸통이 뒤로 끌려가지 않도록 발가락 끝까지 바닥을 누르는 힘을 유지합니다.',
      ],
      [
        '한 발을 앞에 둔 런지 스탠스(Split Stance)에서 안정적으로 진행',
        '필라테스 V 스탠스에서 체스트 프레스 8회 + 복싱 트위스트 10회 + 살루트 8회',
        '까치발(Relevé) 밸런스 유지한 상태에서 전체 암 시리즈 진행',
      ],
    ],
    guide: [
      '기둥을 등지고 서서 강사와 손잡이 높이를 확인해요.',
      '한 손을 밀고 반대 팔꿈치를 뒤로 보내며 가슴을 살짝 돌려요.',
      '가슴 앞에서 양손이 스쳐 지나가게 바꿔요.',
      '한 팔을 뻗으며 내쉬고 가운데로 오며 들이쉬어요.',
      '손등과 팔뚝을 나란히 두세요. 줄을 놓치거나 팔꿈치를 끝까지 밀어 잠그지 않아요.',
    ],
  },
  'ex-lower-01': {
    source: [
      'reformer',
      'standing',
      '6lL8ZiX7tw0',
      '내쉬며 뒤쪽 다리 밀어내기 → 들쉬며 앞쪽 지지 다리 무릎 고정한 채 복귀',
      '기구 옆에 설 때 미끄럼 방지 패드를 확인하고, 초보자는 처음에 한 손으로 풋바를 가볍게 터치하게 합니다.',
      [
        '바닥에 지지한 다리의 무릎을 30도 구부려 고정하고, 엉덩이 옆쪽(중둔근)에 체중의 80%를 실어주세요!',
        '캐리지 위 발을 뒤로 밀고 들어올 때 바닥 쪽 무릎은 1mm도 앞뒤로 흔들리지 않아야 둔근에 정확히 들어갑니다.',
        '좌측 3분 30초 진행 후 반대쪽(우측)으로 방향을 바꿔 동일하게 진행합니다.',
      ],
      [
        '양손을 풋바에 얹고 상체 안정성을 확보한 상태에서 스쿠터 진행',
        '양손 골반 또는 가슴 앞 기도 손(Hands in Prayer)에서 스쿠터 10회 + 펄스 10회 + 풀 런지 연결',
        '양손에 토닝볼을 들고 팔 동작(바이셉스/로우) 결합 또는 무스프링/1B 경량 제어',
      ],
    ],
    guide: [
      '강사와 풋바를 짚고 앞발은 바닥에, 뒷발은 어깨받침에 대요.',
      '앞무릎을 가볍게 접고 뒷다리로 캐리지를 밀어요.',
      '앞발을 그대로 딛고 뒷무릎부터 접어 돌아와요.',
      '뒷다리를 밀며 내쉬고 접어 오며 들이쉬어요.',
      '미끄럽지 않은 곳에 앞발을 둬요. 풋바를 짚은 손과 지지하는 발이 움직이면 멈춰요.',
    ],
  },
  'ex-lower-02': {
    source: [
      'reformer',
      'standing',
      'HGMdglPKq9A',
      '내쉬며 캐리지 밀어 스플릿 → 들쉬며 안쪽 허벅지 힘으로 닫기',
      '캐리지에 올라탈 때 반드시 플랫폼 쪽 발부터 먼저 딛고, 내려올 때도 캐리지 발부터 먼저 내려오도록 안전 수칙을 강조합니다!',
      [
        '한 발은 플랫폼에, 한 발은 캐리지 끝에 평행(Parallel)하게 두고 승마 자세(Squat)로 낮게 앉아 시작합니다.',
        '무거운 스프링(1R)에서는 바깥쪽 중둔근 힘으로 밀어내고, 가벼운 스프링(1Y)에서는 안쪽 내전근 힘으로 끌어당깁니다.',
        '상체가 위아래로 바운스되지 않게 천장이 머리 바로 위에 있다고 상상하며 높이를 고정하세요.',
      ],
      [
        '스프링 1R에서 직립(Standing Straight Legs) 사이드 스플릿으로 안전하게 진행',
        '스케이터 스쿼트 자세 유지 + 사이드 스플릿 10회 + 캐리지 펄스 10회 (좌/우 교대)',
        '스프링 1Y(경량)로 변경 후 내전근 어덕션 스플릿 + 암 레이즈 결합',
      ],
    ],
    guide: [
      '강사와 서는 연습을 하고 보조를 받아 고정 발판부터 한 발씩 올라요.',
      '한 발은 발판에, 한 발은 캐리지에 둔 채 거리를 조금 벌려요.',
      '몸을 세우고 두 발을 모아 캐리지를 천천히 멈춰요.',
      '두 발을 벌리며 내쉬고 모으며 들이쉬어 봐요.',
      '강사와 함께 오르내려요. 내릴 때는 캐리지 쪽 발부터 바닥에 둬요.',
    ],
  },
  'ex-lower-03': {
    source: [
      'chair',
      'standing',
      'byQtt6BvbfM',
      '내쉬며 시트 위 뒤꿈치로 바닥 밀어 스텝업 → 들쉬며 3카운트 버티며 하강',
      '균형 감각이 부족한 회원님은 체어 핸들을 장착하거나 벽/폴대 옆에서 한 손을 짚고 진행합니다.',
      [
        '시트 위에 올린 앞발 뒤꿈치(Heel)에 체중을 90% 실어야 무릎이 아닌 엉덩이 아래쪽(Under-butt)이 쓰입니다.',
        '페달이 바닥에 닿기 직전 2cm 위에서 멈춘 뒤 다시 올라가며 둔근의 지속적 긴장(Time Under Tension)을 유지하세요.',
        '마운틴 클라이머로 전환 시 상체 각도는 고정하고 아래쪽 페달만 빠르게 펌핑합니다.',
      ],
      [
        '스프링 높게(2R) 걸고 양손 핸들 잡은 상태에서 천천히 스텝업 진행',
        '양손 골반 짚고 포워드 런지 8회 + 탑에서 마운틴 클라이머 펌핑 12회 (좌/우)',
        '고잉 업 사이드(Going Up Side / 측면 런지) 및 아라베스크 밸런스 연결',
      ],
    ],
    guide: [
      '강사와 오르내리는 연습을 한 뒤 손잡이를 잡고 앞발을 좌판에 올려요.',
      '앞발로 좌판을 밀어 올라가며 뒷발은 페달에 대고 있어요.',
      '앞무릎을 굽히며 뒷발로 페달을 천천히 내려요.',
      '앞발로 올라서며 내쉬고 내려오며 길게 들이쉬어요.',
      '체어와 손잡이를 고정했는지 강사와 먼저 확인해요. 균형이 잡히지 않으면 올라가지 않아요.',
    ],
  },
  'ex-plank-01': {
    source: [
      'reformer',
      'quadruped',
      'R8hGg8R4mh0',
      '들쉬며 플랭크 라인 그대로 어깨가 손목 뒤로 이동 → 내쉬며 복부 힘으로 손목 위로 복귀',
      '허리가 바닥으로 처지지 않도록 치골을 배꼽 쪽으로 살짝 말아 둔근과 복부를 동시에 조입니다.',
      [
        '헤드레스트를 바짝 세워(Up) 두 발뒤꿈치를 지지대처럼 걸고 완벽한 널빤지(Plank) 라인을 만듭니다.',
        '손바닥으로 풋바를 강하게 밀어내 날개뼈 사이가 꺼지지 않게(전거근 활성화) 채워주세요.',
        '엘리펀트(Elephant) 연결 시 발가락을 몸 쪽으로 바짝 당겨 아랫배 스쿱 힘으로 캐리지를 끌어당깁니다.',
      ],
      [
        '무릎을 캐리지에 내려놓은 니 스트레치(Knee Stretch Round/Flat) 및 닐링 플랭크로 진행',
        '스프링 1R 1B에서 롱 스트레치 6회 + 업 스트레치 6회 + 엘리펀트 8회',
        '스프링 1R로 낮추고 한 다리 든 싱글 레그 롱 스트레치 & 니즈 오프(Knees Off) 호버링 10회',
      ],
    ],
    guide: [
      '바닥 플랭크를 익힌 뒤 강사의 도움을 받아 풋바를 짚고 두 발을 받쳐요.',
      '가슴과 골반을 한 줄로 두고 캐리지를 조금 밀어요.',
      '두 손으로 바를 밀며 어깨와 골반을 함께 앞으로 가져와요.',
      '몸이 뒤로 갈 때 들이쉬고 앞으로 올 때 내쉬어요.',
      '손목이 불편하거나 허리가 아래로 처지기 전에 멈춰요. 강사와 지지 위치를 다시 맞춰요.',
    ],
  },
  'ex-plank-02': {
    source: [
      'chair',
      'standing',
      'LMLmXJ7EBWE',
      '내쉬며 아랫배를 천장으로 낚아채듯 파이크 업 → 들쉬며 페달을 천천히 컨트롤 하강',
      '손목 통증이 있는 회원님은 시트 대신 팔꿈치를 대는 포암 플랭크(Forearm Plank)로 대체합니다.',
      [
        '양손은 시트 앞쪽 모서리를 짚고 어깨가 손목 수직선 위에 오도록 세팅합니다.',
        '다리의 힘이 아니라 명치와 아랫배를 천장 쪽으로 끌어올리는 힘으로 페달이 가볍게 떠오르게 만드세요.',
        '내려올 때 끝까지 툭 떨어지지 않고 코어 브레이크를 유지합니다.',
      ],
      [
        '체어 시트에 팔꿈치를 대고 포암 플랭크 홀드 & 페달 푸시 진행',
        '스프링 1R 1B에서 더블 레그 파이크 풀업 8회',
        '오블리크 트위스트 파이크(Twist Pull-Up) 및 싱글 레그 파이크 연결',
      ],
    ],
    guide: [
      '강사와 팔로 버티는 연습을 해요. 보조를 받아 양손은 좌판에, 두 발은 페달에 둬요.',
      '손으로 좌판을 밀며 등을 말아 골반을 들어요.',
      '두 발로 페달이 내려가는 속도를 늦추며 골반을 낮춰요.',
      '골반을 들며 내쉬고 페달을 내리며 들이쉬어요.',
      '손목이 아프면 혼자 버티지 말고 강사의 도움을 받아 내려와요. 발은 페달에서 떼지 않아요.',
    ],
  },
  'ex-extension-01': {
    source: [
      'reformer',
      'prone',
      '1qC1h6TmuZc',
      '들쉬며 스트랩을 골반 옆으로 당기며 흉추 신전(Swan) → 내쉬며 정수리 길게 유지하며 복귀',
      '허리(요추)가 집히는 느낌이 들지 않도록 치골을 박스 바닥에 단단히 누르고 아랫배를 배꼽 쪽으로 들어 올립니다.',
      [
        '롱박스 앞쪽 모서리에 갈비뼈 가장 아랫부분이 걸치도록 엎드리고, 두 다리는 골반 너비로 모아 엉덩이에 힘을 줍니다.',
        '고개를 먼저 꺾지 마세요! 코끝으로 매트 바닥에 구슬을 굴리듯 경추-흉추 순서로 가슴을 들어 올립니다.',
        '스트랩을 골반 옆 재봉선까지 당겨 새끼손가락이 천장을 향하게 하며 날개뼈를 모읍니다.',
      ],
      [
        '낮은 가동범위로 상부 흉추만 살짝 신전(Baby Swan)하며 후면 삼각근 자극 집중',
        '풀링 스트랩 I (차렷 당기기) 6회 + 풀링 스트랩 II (T자 수평 당기기) 6회',
        '상단 신전 홀드 상태에서 삼두근 킥백(Tricep Press) 8회 + 브레스트 스트로크 연결',
      ],
    ],
    guide: [
      '고정한 롱박스에 엎드려 두 손으로 스트랩을 잡아요.',
      '손을 골반 옆으로 당기며 가슴을 앞으로 길게 들어요.',
      '가슴을 낮추고 팔을 뻗어 줄을 되돌려요.',
      '줄을 당기며 들이쉬고 팔을 돌려보내며 내쉬어요.',
      '작은 범위에서 가슴 들기부터 익혀요. 허리가 불편하면 가슴을 내려요.',
    ],
  },
  'ex-extension-02': {
    source: [
      'barrel',
      'prone',
      'VWQNwXEZXJk',
      '들쉬며 정수리부터 아치 그리며 신전 → 내쉬며 아랫배 끌어당기며 바렐 곡선 따라 하강',
      '신전 정점에서 턱이 들리지 않도록 뒷목을 길게 유지합니다.',
      [
        '래더 하단 가로대에 발아치를 단단히 걸고 치골이 바렐 정점 살짝 앞에 오도록 세팅합니다.',
        '올라올 때 허리로 꺾어 올라오지 않고, 둔근과 햄스트링을 조여 다리에서부터 에너지를 뻗어 올리세요.',
        '탑에서 양팔을 만세(V-Position)로 뻗어 척추 전체가 긴 활 모양을 그리도록 만듭니다.',
      ],
      [
        '양손을 이마 아래 포개어 두고 중립 척추(Flat Back)까지만 올라오기',
        '풀 레인지 바렐 스완 익스텐션 + 암 오픈 서클 8회',
        '탑에서 흉추 로테이션(Thoracic Twist Left/Right) 결합',
      ],
    ],
    guide: [
      '작은 스완을 먼저 연습해요. 강사와 골반과 발을 받칠 자리를 잡아요.',
      '두 발로 가로대를 밀며 가슴을 앞으로 길게 들어요.',
      '시선과 가슴을 함께 낮추며 바렐의 곡선을 따라와요.',
      '가슴을 들며 들이쉬고 바렐에 기대며 내쉬어요.',
      '가슴을 들어도 턱만 앞서 올라가지 않게 해요. 발이 미끄러지면 멈춰요.',
    ],
  },
  'ex-straps-01': {
    source: [
      'reformer',
      'supine',
      '0bXHRQS5_CE',
      '내쉬며 뒤꿈치 밀어 프로그 확장 → 들쉬며 꼬리뼈가 뜨지 않는 범위까지만 다리 들어 올리기',
      '숏스파인(Short Spine)으로 이어갈 경우 반드시 헤드레스트를 완전히 평평하게(Flat) 내린 뒤 진행하세요!',
      [
        '두 발아치에 긴 스트랩(Long Loops)을 걸고, 동작 내내 꼬리뼈(Sacrum)가 캐리지 바닥에 무겁게 붙어 있어야 합니다!',
        '레그 써클(Leg Circles) 시 원을 크게 그리는 것보다 골반이 흔들리지 않는 범위 안에서 대퇴골두만 부드럽게 굴리는 것에 집중하세요.',
        '마지막에 피터팬(Peter Pan)과 해피베이비 스트레칭으로 고관절과 내전근을 시원하게 풀어줍니다.',
      ],
      [
        '꼬리뼈 고정 상태에서 프로그(Frogs) & 로워 앤 리프트(Lower & Lift) 위주 진행',
        '프로그 8회 + 양방향 레그써클 각 6회 + 오프닝(Openings) + 피터팬 스트레치',
        '헤드레스트 내린 후 숏스파인 마사지(Short Spine Massage) 분절 5회 연결',
      ],
    ],
    guide: [
      '강사와 두 발 고리를 확인해요. 뒤꿈치를 맞대고 무릎을 벌려요.',
      '양쪽 고리를 같은 속도로 밀며 다리를 사선으로 뻗어요.',
      '꼬리뼈가 들리지 않는 만큼만 두 무릎을 접어요.',
      '뒤꿈치를 밀며 내쉬고 무릎을 벌려 접으며 들이쉬어요.',
      '발 고리가 흔들리면 멈춰요. 골반을 드는 숏스파인은 강사와 머리받침을 평평하게 내린 뒤 따로 확인해요.',
    ],
  },
  'ex-straps-02': {
    source: [
      'cadillac',
      'supine',
      'RJGY2xJ0HAQ',
      '내쉬며 두 다리를 바닥 쪽으로 길게 뻗어 내리기 → 들쉬며 복부 고정한 채 복귀',
      '다리를 내릴 때 허리가 매트에서 과하게 뜨지 않도록 갈비뼈 뒷면을 바닥에 밀착합니다.',
      [
        '리포머와 달리 캐딜락 레그 스프링은 좌우가 독립되어 있어 양다리 대칭 밸런스를 잡기에 최고입니다.',
        '양손으로 머리 위 수직 기둥(Vertical Poles)을 잡아 견갑골과 윗등을 매트에 넓게 고정하세요.',
        '두 다리가 각자 따로 놀지 않도록 뒤꿈치끼리 자석이 붙은 것처럼 대칭 속도를 맞춥니다.',
      ],
      [
        '무릎을 살짝 구부린 프로그 프레스와 작은 레그 써클로 진행',
        '스트레이트 레그 로워/리프트 8회 + 써클 8회 + 시저스 워킹(Walking)',
        '사이드 라잉(Side-Lying) 자세로 돌아누워 싱글 레그 킥 & 데자뷔 연결',
      ],
    ],
    guide: [
      '강사와 발 고리를 확인한 다음 누워서 양손으로 기둥을 짚어요.',
      '다리를 나란히 뻗어 사선으로 조금 내려요.',
      '골반은 테이블에 두고 두 발의 높이를 맞춰 올려요.',
      '두 다리를 내리며 내쉬고 나란히 들어 올리며 들이쉬어요.',
      '허리가 뜨거나 스프링에 다리가 갑자기 끌려가면 멈춰요. 골반을 드는 구간은 강사와 나눠 익혀요.',
    ],
  },
  'ex-cooldown-01': {
    source: [
      'reformer',
      'seated',
      'h5WSRDtD-54',
      '들쉬며 풋바 밀어 옆구리 활짝 측굴 → 내쉬며 양손 풋바 잡고 흉추 회전 스트레칭',
      '고관절이나 무릎이 불편한 회원님은 다리를 앞으로 내어 걸터앉거나 양반다리로 진행합니다.',
      [
        '정강이를 숄더레스트에 대고 인어공주(Z-Sit) 자세로 앉아 양쪽 엉덩이를 최대한 바닥에 무겁게 내려놓습니다.',
        '풋바를 밀며 내려갈 때 위쪽 골반이 따라 들리지 않도록 반대쪽으로 팽팽하게 저항(Opposition)하세요.',
        '갈비뼈 사이사이(늑간근)로 깊은 숨을 불어넣으며 수업 동안 조였던 코어와 옆구리를 길게 이완합니다.',
      ],
      [
        '캐리지 옆으로 두 다리를 내리고 걸터앉아(Seated Side) 편안하게 측굴 진행',
        'Z-Sit 머메이드 측굴 4회 + 양손 풋바 잡고 고양이 등/소 등 스완 스트레칭 (좌/우)',
        '닐링 머메이드(Kneeling Mermaid) 및 사이드 밴드 코어 컨트롤 연결',
      ],
    ],
    guide: [
      '다리를 편하게 접어 옆으로 앉고 가까운 손으로 풋바를 짚어요.',
      '풋바를 밀며 반대 팔을 머리 위로 뻗어 옆구리를 늘려요.',
      '팔과 가슴을 함께 세우며 캐리지를 되돌려요.',
      '옆구리가 넓어지게 들이쉬고 상체를 세우며 내쉬어요.',
      '무릎이나 엉덩이가 불편하면 멈춰요. 다리 둘 자리를 강사와 다시 찾아요.',
    ],
  },
  'ex-cooldown-02': {
    source: [
      'mat',
      'standing',
      '',
      '들쉬며 준비 → 내쉬며 정수리부터 다이빙하듯 분절 롤다운 → 하단에서 호흡 후 롤업',
      '어지럼증이 있는 회원님은 너무 오래 고개를 숙이지 않고 무릎을 살짝 구부려 천천히 올라오도록 케어합니다.',
      [
        '두 발을 골반 너비로 두고 발바닥 삼각대(엄지발볼-새끼발볼-뒤꿈치)에 체중을 고르게 실어 섭니다.',
        '뒤에 투명한 벽이 있다고 상상하며 정수리부터 척추를 한 마디씩 벽에서 떼어내듯 내려가세요.',
        '바닥에서 고개를 도리도리 흔들어 목과 어깨의 마지막 긴장까지 툭 털어낸 뒤, 아랫배 힘으로 천천히 쌓아 올라옵니다.',
      ],
      [
        '무릎을 살짝 구부린 상태에서 편안하게 상체 이완 롤다운 3회',
        '스탠딩 롤다운 3회 + 양팔 만세 서클 호흡 3회로 50분 수업 클로징',
        '롤다운 후 매트 플랭크 워킹(Walk-out to Plank) 2회 연결 후 롤업',
      ],
    ],
    guide: [
      '발을 골반 너비로 벌리고 무릎은 살짝 풀어요.',
      '턱을 가볍게 끄덕이고 등부터 말아 팔을 늘어뜨려요.',
      '두 발로 바닥을 누르며 허리부터 천천히 세워요.',
      '내쉬며 등을 말아요. 아래에서 숨을 고르고 내쉬며 일어나요.',
      '어지러우면 멈추고 강사에게 알려요. 혼자 급히 일어서지 않아요.',
    ],
  },
  'ex-core-04': {
    source: [
      'reformer',
      'kneeling',
      '',
      '내쉬며 아랫배 동그랗게 말아 무릎을 가슴 쪽으로 당기기 → 들쉬며 중립 복귀',
      '어깨가 손목 앞으로 밀리지 않도록 견갑대를 단단히 고정합니다.',
      [
        '풋바를 바라보고 네발기기(Quadruped) 자세에서 두 손으로 프레임이나 숄더레스트를 잡습니다.',
        '팔로 당기는 것이 아니라 아랫배(치골-배꼽)를 둥글게 말아 올리는 힘으로 캐리지를 끌어당기세요.',
        '좌우 무릎 방향을 틀어 오블리크(Oblique) 니 인으로 연결하면 옆구리 자극이 배가됩니다.',
      ],
      [
        '스프링 1R(보조 장력)에서 작은 범위로 캣 스트레치처럼 당기기',
        '스프링 1B에서 센터 니 인 10회 + 좌/우 오블리크 니 인 각 8회',
        '스프링 1Y(초경량) 또는 무릎을 1cm 띄운 호버링 상태에서 진행',
      ],
    ],
    guide: [
      '풋바를 향해 무릎을 대고 강사와 손을 짚을 자리를 확인해요.',
      '프레임을 누르며 골반을 말아 무릎을 가슴 쪽으로 당겨요.',
      '등을 펴면서 무릎을 제자리로 보내요.',
      '무릎을 가까이 당기며 내쉬고 되돌리며 들이쉬어요.',
      '어깨가 손목 앞쪽으로 쏠리면 무릎을 조금 덜 당겨요. 팔로 몸을 끌어오지 않아요.',
    ],
  },
  'ex-lower-04': {
    source: [
      'reformer',
      'side-lying',
      '',
      '내쉬며 다리를 골반 높이로 길게 차내기 → 들쉬며 위쪽 골반 고정한 채 앞으로 스윕',
      '목이 꺾이지 않도록 헤드레스트 위에 작은 베개나 미니볼을 받쳐 경추 일직선을 맞춥니다.',
      [
        '옆으로 누웠을 때 아래쪽 옆구리에 개미 한 마리가 지나갈 만큼 작은 터널(Mouse House)을 유지해 골반이 무너지지 않게 합니다.',
        '위쪽 발에 스트랩을 걸고 다리를 앞으로 보낼 때 엉덩이가 뒤로 말리지 않도록 좌골을 벽 쪽으로 길게 뻗어내세요.',
        '좌측 4분 진행 후 반대쪽으로 돌아누워 우측 4분 동일하게 진행합니다.',
      ],
      [
        '스프링 1B에서 무릎을 구부린 클램쉘(Clamshell) 및 짧은 레그 프레스 진행',
        '스프링 1R에서 프론트/백 스윕 8회 + 업/다운 8회 + 레그 써클 8회 (좌/우)',
        '스프링 1R 1B + 바이시클(Bicycle) 및 45도 사선 펄스 12회 추가',
      ],
    ],
    guide: [
      '옆으로 누워 머리를 받치고 강사와 위쪽 발에만 고리를 걸어요.',
      '위쪽 다리를 앞으로 보낸 뒤 골반 높이로 길게 뻗어요.',
      '줄은 허벅지 바깥에 둔 채 다리를 몸과 나란히 돌려놓아요.',
      '다리를 앞으로 보내며 들이쉬고 길게 뻗으며 내쉬어요.',
      '양쪽 골반을 포개고 줄이 무릎을 가로지르지 않는지 살펴요. 목이 꺾이면 멈춰요.',
    ],
  },
  'ex-kr-reformer-01': {
    source: [
      'reformer',
      'supine',
      '9h__STRp5dA',
      '내쉬며 판을 밀고 들이쉬며 무릎을 접어요.',
      '시작하기 전에 머리 받침을 평평하게 내려 주세요. 골반을 드는 동안 고개를 돌리지 않아요.',
      [
        '무릎 사이에 작은 공을 끼우고 떨어지지 않을 만큼만 눌러요. 골반은 편안히 내려놓아요.',
        '판이 완전히 멈추면 머리 받침이 평평한지 확인하세요. 골반부터 천천히 들어 올려요.',
      ],
      [
        '두 발 패럴렐(Parallel) 10회 + 미니볼 스퀴즈 호흡에만 집중',
        '패럴렐 → 필라테스 V → 와이드 세컨드 → 카프레이즈 후 펠빅 리프트 연결',
        '한 다리 테이블탑 싱글 레그 풋워크 8회 + 싱글 레그 브릿지 마칭 추가',
      ],
    ],
    guide: [
      '머리받침을 평평하게 내려요. 무릎 사이에 공을 두고 풋바를 밀었다 돌아와요.',
      '캐리지가 멈추고 머리받침이 내려가 있는지 본 뒤 골반을 말아 들어요.',
      '등 위쪽부터 차례로 내리며 무릎 사이 공을 가볍게 받쳐요.',
      '발로 밀며 내쉬고 돌아오며 들이쉬어요. 골반을 들 때 다시 내쉬어요.',
      '캐리지가 움직일 때는 골반을 들지 않아요. 골반을 든 채 고개를 돌리지 않아요.',
    ],
  },
  'ex-kr-cadillac-01': {
    source: [
      'cadillac',
      'supine',
      'E_K5eAr-D5M',
      '들쉬며 바를 위로 컨트롤 → 내쉬며 턱부터 말아 올려 티저 V-포지션 홀드',
      '상단 스프링 연결 시 안전 스트랩(Safety Strap) 체결 여부를 반드시 먼저 확인하세요.',
      [
        '푸쉬스루바가 올라갈 때 어깨가 따라 올라가지 않도록 겨드랑이 아래 광배근을 먼저 끌어내립니다.',
        '내쉬는 숨에 갈비뼈를 골반 쪽으로 닫으며 명치부터 차례대로 매트에서 떨어집니다.',
      ],
      [
        '두 발을 매트에 지지한 시티드 푸쉬스루(Seated Push-Through) C-커브만 진행',
        '수파인 롤업 → 상단에서 흉추 신전 오픈 → 분절 롤다운 6회',
        '두 다리를 45도로 함께 띄우는 풀 티저(Full Teaser) + 암 프레스 5회',
      ],
    ],
    guide: [
      '강사가 상단 스프링과 안전장치를 확인하고 바를 받치면 양손으로 감싸요.',
      '고개를 조금 끄덕이고 가슴과 두 다리를 함께 들어요.',
      '강사가 바를 받치는 동안 손을 놓지 말고 등과 다리를 천천히 내려요.',
      '들이쉬며 바를 받치고 내쉬며 가슴을 들어요. 머물 때도 숨을 쉬어요.',
      '바와 스프링, 안전 스트랩은 강사가 먼저 확인해요. 강사가 바를 받치기 전에는 손을 놓지 않아요.',
    ],
  },
  'ex-kr-reformer-02': {
    source: [
      'reformer',
      'standing',
      'J-kF8o1WJoI',
      '들쉬며 지지 다리 고관절 힌지 → 내쉬며 앞꿈치와 둔근 힘으로 캐리지 홈 복귀',
      '균형 감각이 약한 회원님은 풋바에서 손을 떼지 않고 진행하도록 안내합니다.',
      [
        '앞쪽 지지 다리의 무릎이 안쪽으로 무너지지 않도록 두 번째 발가락 라인과 일직선을 유지하세요.',
        '후반 4분에는 양손을 풋바에 짚고 뒷다리를 길게 뻗어 아라베스크 펄스 10회로 연결합니다.',
      ],
      [
        '양손을 풋바에 짚고 무릎을 매트에 대는 닐링 런지 스트레치로 진행',
        '스탠딩 런지 10회 + 바텀 홀드 뒷다리 스케이팅 8회 (좌/우 교대)',
        '양손 가슴 앞 합장 노핸즈 런지 + 싱글 레그 아라베스크 프레스 8회',
      ],
    ],
    guide: [
      '강사가 런지 자세로 고정된 풋바를 짚는 모습을 봐요.',
      '앞무릎은 발끝 쪽을 향하고 뒷다리만 뒤로 뻗어 살짝 올라가요.',
      '뒷발이 캐리지에 돌아올 때도 두 손은 바에 남아 있어요.',
      '강사가 앞쪽 고관절을 접을 때와 캐리지를 당길 때 숨을 어떻게 나누는지 들어 보세요.',
      '두 손으로 풋바를 계속 짚는 강사 시범만 관찰해요. 혼자 움직이는 캐리지 위에서 뒷발을 들지 않아요.',
      '강사가 두 손을 풋바에 놓는 위치를 봐요.',
      '뒷발이 캐리지로 돌아올 때 앞무릎의 방향을 봐요.',
    ],
  },
  'ex-kr-barrel-01': {
    source: [
      'barrel',
      'side-lying',
      'l3WQl2L__qQ',
      '들쉬며 바렐 곡선을 따라 옆구리 늘리기 → 내쉬며 미니볼을 쥐어짜며 정수리 사선 업',
      '허리 디스크 병력이 있는 회원님은 과도한 회전(트위스트) 대신 측면 굴곡 유지만 진행합니다.',
      [
        '래더에 걸친 위쪽 발은 앞쪽, 아래쪽 발은 뒤쪽에 두어 골반이 정면을 바라보게 고정합니다.',
        '양손 사이에 미니볼을 쥐고 올라올 때 어깨가 아닌 위쪽 갈비뼈와 골반 사이를 좁혀 올라오세요.',
      ],
      [
        '아래쪽 손으로 바렐을 가볍게 지지하며 짧은 가동범위로 사이드 리프트 8회',
        '양손 미니볼 파지 사이드 밴드 10회 + 상단 흉추 로테이션 6회 (좌/우)',
        '양팔을 귀 옆으로 길게 뻗어 긴 지렛대(Long Lever) 홀드 5초 추가',
      ],
    ],
    guide: [
      '강사와 발을 걸 위치를 확인하고 골반 옆을 바렐에 대요. 양손으로 미니볼을 잡아요.',
      '양쪽 어깨를 포갠 채 위쪽 갈비뼈를 골반 쪽으로 가까이 가져와요.',
      '위쪽 옆구리를 길게 늘리며 바렐에 기대요.',
      '옆구리를 길게 늘리며 들이쉬고 다시 올라오며 내쉬어요.',
      '몸이 앞으로 쏠리거나 허리가 불편하면 멈춰요. 스완은 지지 위치를 새로 확인한 뒤 연습해요.',
    ],
  },
  'ex-kr-reformer-03': {
    source: [
      'reformer',
      'kneeling',
      'wNRfJ45tDDo',
      '내쉬며 팔꿈치 고정한 채 스트랩 뻗어내기 → 들쉬며 천천히 90도 복귀',
      '1R가 무거운 여성 회원님들께는 1B(파랑 1개)로 낮춰 정확한 삼두 자극을 유도합니다.',
      [
        '팔꿈치가 몸통 옆구리에서 흔들리지 않도록 단단히 고정하고 전완근만 펴내세요.',
        '승모근이 솟지 않도록 정수리는 천장, 날개뼈 아래쪽 끝은 뒷주머니 방향으로 끌어내립니다.',
      ],
      [
        '양무릎 사이에 엉덩이를 내려놓는 로우 닐링(Low Kneeling) 자세에서 진행',
        '톨 닐링(Tall Kneeling) 체스트 익스팬션 10회 + 트라이셉스 프레스 12회',
        '상체를 45도 앞으로 숙인 힌지 자세에서 버터플라이 암 써클 연결',
      ],
    ],
    guide: [
      '강사와 무릎을 받칠 자리를 정하고 손잡이를 잡아 팔꿈치를 몸 옆에 둬요.',
      '위팔은 그대로 두고 팔꿈치를 펴며 손을 골반 옆으로 내려요.',
      '팔꿈치만 천천히 굽혀 손잡이를 몸 앞으로 가져와요.',
      '팔꿈치를 펴며 내쉬고 굽히며 들이쉬어요.',
      '어깨가 들리거나 팔을 펴기 어렵다면 멈춰요. 강사와 스프링을 다시 확인해요.',
    ],
  },
  'ex-kr-chair-01': {
    source: [
      'chair',
      'quadruped',
      'pmwYs3uqhWc',
      '들쉬며 플랭크 일직선 세팅 → 내쉬며 아랫배를 천장으로 끌어올려 파이크 업',
      '손목 통증이 있는 회원님은 전완근(Forearm)을 시트에 대고 진행하도록 수정합니다.',
      [
        '손바닥으로 체어 시트를 밀어내어 날개뼈 사이를 평평하게 채운 플랭크 자세를 먼저 만듭니다.',
        '다리의 힘이 아니라 아랫배가 등 쪽으로 쏙 빨려 들어가는 힘으로 페달을 가볍게 들어 올리세요.',
      ],
      [
        '두 무릎을 바닥에 대고 페달 프레스 다운(Press Down) 8회로 코어 인지',
        '플랭크 홀드 10초 + 파이크 업/다운 8회 연속 진행',
        '한 다리를 뒤로 뻗어 올린 싱글 레그 체어 파이크(Single Leg Pike) 좌/우 5회',
      ],
    ],
    guide: [
      '바닥 플랭크를 연습한 뒤 강사의 도움을 받아 좌판을 짚고 두 발을 페달에 대요.',
      '양손으로 좌판을 밀어 등을 넓히고 골반을 조금 들어요.',
      '가슴이 처지지 않게 골반과 페달을 함께 내려요.',
      '들이쉬며 몸을 길게 펴고 내쉬며 골반을 들어요.',
      '손목이 불편하면 강사의 도움을 받아 멈춰요. 페달이 올라오는 동안 발을 떼지 않아요.',
    ],
  },
  'ex-kr-reformer-04': {
    source: [
      'reformer',
      'supine',
      'IKIjw-5-AmI',
      '내쉬며 상체 컬업 & 반대쪽 다리 45도 뻗기 → 들쉬며 테이블탑 정렬 복귀',
      '허리가 매트에서 뜨지 않도록 다리 높이를 회원님의 코어 근력에 맞게 조절하세요.',
      [
        '스트랩을 쥔 손과 뻗어내는 다리가 서로 멀어지며 복부 사선 슬링(Oblique Sling)을 강하게 연결합니다.',
        '동작 사이 휴식 시간을 최소화하고 호흡 리듬에 맞춰 물 흐르듯 다음 변형으로 이어갑니다.',
      ],
      [
        '머리를 헤드레스트에 내린 상태에서 암 프레스 + 싱글 레그 토 탭(Toe Tap)',
        '컬업 유지 + 코디네이션(Coordination) 오픈/클로즈 + 크리스크로스 8회',
        '두 다리 45도 로우(Lower) & 리프트(Lift) + 트라이셉스 비트(Beats) 추가',
      ],
    ],
    guide: [
      '누워 스트랩을 양손으로 잡고 무릎을 굽혀 들어요.',
      '등 위쪽을 말아 올리며 오른손을 골반 옆으로 내리고 왼쪽 다리를 사선으로 뻗어요.',
      '왼쪽 무릎을 굽히고 오른팔을 들어 등과 머리를 내려요.',
      '컬업과 함께 내쉬고 무릎을 접으며 들이쉬어요.',
      '컬업할 때 목이 불편하면 머리를 내려요. 허리가 들리면 다리를 조금 더 높여요.',
    ],
  },
  'ex-kr-cadillac-02': {
    source: [
      'cadillac',
      'supine',
      'tU8cPEKkLSM',
      '내쉬며 두 발뒤꿈치를 붙여 45도 사선 프레스 → 들쉬며 고관절 접어 복귀',
      '골반이 스프링 장력에 끌려가며 허리가 꺾이지 않도록 꼬리뼈를 매트에 무겁게 둡니다.',
      [
        '양손으로 캐딜락 수직 폴(Upright Poles)을 가볍게 밀어내며 상체와 견갑골을 매트에 단단히 고정합니다.',
        '양쪽 다리가 각각 독립된 스프링에 걸려 있으므로 좌·우 다리 높이와 속도를 대칭으로 맞추는 데 집중하세요.',
      ],
      [
        '스프링 높이를 낮추고 무릎을 구부린 프로그(Frog) 동작만 안정적으로 진행',
        '프로그 10회 → 레그 써클 양방향 8회 → 워킹(Walking) 교차 10회',
        '브릿지 자세로 골반을 들어 올린 채 레그 스프링 에어플레인 & 바이시클 연결',
      ],
    ],
    guide: [
      '강사와 양발 고리를 확인해요. 윗등을 대고 두 손으로 기둥을 짚어요.',
      '엉치를 테이블에 두고 두 다리를 나란히 낮춰요.',
      '두 손으로 기둥을 고르게 누르며 발을 같은 길로 되돌려요.',
      '두 다리를 낮추며 내쉬고 허벅지를 몸 쪽으로 접으며 들이쉬어요.',
      '스프링에 골반이 끌려가거나 허리가 뜨기 전에 다리를 다시 올려요.',
    ],
  },
  'ex-global-reformer-01': {
    source: [
      'reformer',
      'supine',
      'XMHUw3EhBlI',
      '내쉬며 써클링 조이고 힙 브릿지 업 → 상단에서 캐리지 인/아웃 컨트롤',
      '쥐가 쉽게 나는 회원님은 캐리지 가동범위를 절반으로 줄여 등척성 수축 위주로 진행합니다.',
      [
        '허벅지 사이에 매직써클(써클링)을 끼워 일정한 텐션을 유지한 채 캐리지를 밀고 당깁니다.',
        '엉덩이 높이가 바닥으로 떨어지지 않도록 뒤꿈치로 풋바를 강하게 누르며 햄스트링과 둔근을 연결하세요.',
      ],
      [
        '써클링 없이 양발 골반 너비 브릿지 홀드 + 작은 캐리지 프레스 8회',
        '써클링 펄스 10회 + 브릿지 상태 캐리지 인/아웃 8회',
        '원 레그(Single Leg) 브릿지 프레스 + 상단 뒤꿈치 업/다운 8회 추가',
      ],
    ],
    guide: [
      '강사와 기본 브리지부터 익혀요. 머리받침을 평평하게 내리고 허벅지 사이에 링을 둬요.',
      '링을 가볍게 누르며 골반을 들어 캐리지를 조금 밀어요.',
      '링을 가운데에 두고 캐리지를 되돌린 뒤 등을 내려요.',
      '골반을 들며 내쉬고 캐리지를 움직이는 동안 숨을 이어 가요.',
      '골반을 든 채 고개를 돌리지 않아요. 다리가 뭉치면 강사와 캐리지를 멈추고 쉬어요.',
    ],
  },
  'ex-global-reformer-03': {
    source: [
      'reformer',
      'kneeling',
      'sTYt4di0zzU',
      '들쉬며 캐리지를 밀어 고관절 굴곡근 오픈 → 내쉬며 앞다리 무릎 펴 햄스트링 스트레치',
      '무릎 아래에 얇은 패드나 미니 매트를 깔아주어 슬개골 압박을 예방하세요.',
      [
        '수업 마무리 단계에서 긴장된 장요근과 햄스트링을 부드럽게 늘려주며 호흡을 가라앉힙니다.',
        '양쪽 골반 헤드라이트가 정면을 향하도록 맞춘 상태에서 흉추를 길게 세워줍니다.',
      ],
      [
        '양손을 풋바에 안정적으로 짚고 짧은 가동범위로 고관절 스트레치만 진행',
        '닐링 이브스 런지 스트레치 + 앞다리 신전 러너스 스트레치 (좌/우 90초)',
        '한 팔을 천장으로 들어 올려 측면 굴곡(Side Bend)까지 결합한 3차원 스트레치',
      ],
    ],
    guide: [
      '강사와 풋바가 고정됐는지 확인하고 한 발은 바닥에, 반대 무릎은 캐리지에 대요.',
      '풋바를 짚고 골반을 정면으로 둔 채 캐리지를 조금 뒤로 밀어요.',
      '바닥을 딛고 뒷무릎을 몸 쪽으로 돌아오게 해요.',
      '뒤로 밀며 들이쉬고 무릎을 되돌리며 길게 내쉬어요.',
      '무릎이 눌리면 멈추고 강사와 받칠 위치를 조정해요.',
    ],
  },
  'crawled-mat-rolling-like-a-ball': {
    source: [
      'mat',
      'seated',
      'RdloRK4oruk',
      '들숨에 견갑 하단까지 구르고 날숨에 복부 스쿱으로 복귀',
      '급성 디스크·골다공증·경추 통증 시 굴르기 제외 (밸런스 홀드로 대체)',
      [
        '양손으로 정강이 앞을 감싸 C커브 공 모양 유지',
        '경추나 뒤통수로 바닥을 누르지 않고 복부 브레이크 사용',
      ],
    ],
    guide: [
      '앉아서 두 손으로 정강이를 감싸고 발을 살짝 띄워요.',
      '등을 둥글게 유지하며 어깨뼈 아래까지 굴러요.',
      '다시 올라와 두 발이 뜬 자리에서 균형을 잡아요.',
      '뒤로 구르며 들이쉬고 앉은 자리로 돌아오며 내쉬어요.',
      '목이나 뒤통수까지 구르지 않아요. 목과 등에 통증이 있거나 구르기를 피하라는 안내를 받았다면 건너뛰어요.',
      '발을 조금만 띄우고 앉아서 균형을 먼저 잡아요.',
      '돌아와 발을 땅에 대지 않고 같은 자리에서 잠시 멈춰요.',
    ],
  },
  'crawled-mat-double-leg-stretch': {
    source: [
      'mat',
      'supine',
      'SbAzXngP480',
      '들숨에 팔·다리 사선 신장, 날숨에 서클 그리며 테이블탑 복귀',
      '경추 피로 시 한 손으로 후두부 지지 또는 머리 내리고 진행',
      [
        '팔·다리가 멀어질 때도 견갑 하각 컬업 높이를 일정하게 유지',
        '허리가 뜨지 않는 다리 각도 선택',
      ],
    ],
    guide: [
      '누워서 무릎을 가슴 쪽으로 접고 등 위쪽을 말아 들어요.',
      '팔은 귀 옆으로, 다리는 나란히 사선으로 뻗어요.',
      '팔을 양옆으로 돌려 접어 오는 두 다리를 감싸요.',
      '팔다리를 함께 뻗으며 들이쉬고 팔로 원을 그리며 내쉬어요.',
      '컬업할 때 목이 불편하면 머리를 내려요. 다리를 뻗을 때 허리가 뜨지 않는지 살펴요.',
      '머리를 내려놓고 무릎을 접은 채 팔의 길부터 익혀요.',
      '팔과 다리가 멀어져도 등 위쪽의 높이를 지켜요.',
    ],
  },
  'crawled-mat-spine-stretch-forward': {
    source: [
      'mat',
      'seated',
      'H3D_RnGYYss',
      '들숨에 정수리 수직 신장, 날숨에 배꼽을 뒤로 당기며 분절 굴곡',
      '햄스트링 단축 시 무릎을 살짝 굽히거나 요가블록/시트 패드 위 착석',
      [
        '보이지 않는 벽에 등을 세운 뒤 위쪽 척추부터 하나씩 말아 내려가기',
        '어깨 거상 없이 팔은 바닥과 평행 유지',
      ],
    ],
    guide: [
      '다리를 매트 너비로 벌려 앉아 두 팔을 앞으로 뻗어요.',
      '정수리가 앞을 향하도록 등 위쪽부터 천천히 말아요.',
      '아래쪽 등부터 차례로 세우고 머리를 마지막에 올려요.',
      '들이쉬며 허리를 세우고 내쉬며 등을 말아요.',
      '허벅지 뒤가 당겨 골반이 뒤로 기울면 무릎을 조금 굽혀요.',
      '무릎을 조금 굽혀 등을 세우는 연습부터 해요.',
      '앞으로 뻗은 두 손이 같은 높이에 머무는지 살펴요.',
    ],
  },
  'crawled-mat-open-leg-rocker': {
    source: [
      'mat',
      'seated',
      '--kCKlcN9C8',
      '들숨에 뒤로 구르고 날숨에 좌골 뒤 밸런스 정지',
      '요추 평탄화·꼬리뼈 통증·골다공증 대상자는 구르기 생략 후 티저 프렙으로 대체',
      ['양 발목 또는 종아리를 잡고 V자 다리 간격 고정', '정점에서 흉골을 부드럽게 들어 균형 유지'],
    ],
    guide: [
      '앉아서 양쪽 종아리나 발목을 잡고 다리를 벌려 들어요.',
      '발 사이 거리를 지키며 등으로 굴러 어깨뼈 아래까지만 가요.',
      '앞으로 돌아와 두 발을 든 채 가슴을 세워요.',
      '뒤로 구르며 들이쉬고 올라와 균형을 잡으며 내쉬어요.',
      '강사와 앉아서 균형 잡기부터 연습해요. 꼬리뼈가 아프거나 구르기를 피하라는 안내를 받았다면 건너뛰어요.',
      '앉아서 양쪽 종아리를 잡고 발을 든 채 균형을 잡아요.',
      '다리 사이가 더 벌어지지 않게 돌아와 가슴을 세워요.',
    ],
  },
  'crawled-mat-corkscrew': {
    source: [
      'mat',
      'supine',
      'MZoj2FqYdDY',
      '들숨에 원 시작, 날숨에 반대쪽 반원 그리며 중심 정지',
      '요추 불안정 시 무릎 굴곡 또는 작은 원 범위로 제한',
      ['양 어깨와 견갑대를 매트에 단단히 고정', '양 뒤꿈치가 서로 밀리지 않도록 내전근 밀착 유지'],
    ],
    guide: [
      '누워서 팔을 몸 옆에 두고 다리를 모아 천장 쪽으로 들어요.',
      '양쪽 어깨를 매트에 둔 채 두 다리로 작은 반원을 그려요.',
      '반대쪽으로 나머지 반원을 그려 두 발을 가운데로 돌려놓아요.',
      '첫 반원을 그리며 들이쉬고 반대쪽을 지나오며 내쉬어요.',
      '허리가 들리거나 골반이 한쪽으로 쏠리면 원을 작게 그려요.',
      '무릎을 조금 굽혀 작은 원부터 그려요.',
      '원을 그리는 동안 두 발이 같은 높이로 지나가게 해요.',
    ],
  },
  'crawled-mat-saw': {
    source: [
      'mat',
      'seated',
      'G_Y1-OyDt_U',
      '들숨에 흉추 회전, 날숨에 반대쪽 새끼발가락 바깥으로 스쿱 리치',
      '디스크 회전+굴곡 금기 대상자는 수직 축 회전(스파인 트위스트)까지만 진행',
      [
        '회전할 때 반대쪽 좌골이 바닥에서 뜨지 않도록 무겁게 고정',
        '뒷손은 내회전하며 어깨 앞면이 말리지 않게 길게 뻗기',
      ],
    ],
    guide: [
      '다리를 벌려 앉고 팔을 어깨 높이로 펼쳐요.',
      '가슴을 돌린 뒤 앞손을 반대쪽 새끼발가락 바깥으로 뻗어요.',
      '돌아선 채 등을 먼저 세운 다음 가슴을 정면으로 돌려요.',
      '가슴을 돌리며 들이쉬고 손을 뻗으며 내쉬어요.',
      '양쪽 엉덩이가 매트에 닿는지 살펴요. 허리를 굽히거나 돌리기 어렵다면 건너뛰어요.',
      '발끝까지 뻗기 전에 앉은 채 가슴만 조금 돌려요.',
      '몸이 돌아간 방향과 손을 뻗는 방향을 구분해 이어 봐요.',
    ],
  },
  'crawled-mat-single-leg-kick': {
    source: [
      'mat',
      'prone',
      'l2RCS7z9Wsg',
      '한 쪽 두 번 펄스 킥마다 들숨·날숨 교대 리듬',
      '무릎 관절 통증 시 발목 과도한 반동 킥 주의',
      [
        '전완으로 매트를 밀어 흉곽과 복부를 바닥에서 가볍게 들어 올리기',
        '무릎을 접을 때 치골이 매트에서 들썩이지 않도록 복부 고정',
      ],
    ],
    guide: [
      '엎드려 어깨 아래에 팔꿈치를 두고 매트를 밀어 가슴을 세워요.',
      '골반 앞을 매트에 대고 한쪽 뒤꿈치를 엉덩이 쪽으로 짧게 두 번 당겨요.',
      '다리를 다시 길게 펴고 반대쪽 무릎을 접어요.',
      '한쪽 뒤꿈치를 당기며 들이쉬고 반대쪽을 당기며 내쉬어 봐요.',
      '발뒤꿈치를 반동으로 당기지 않아요. 무릎이 아프면 다리 차기를 멈춰요.',
      '팔꿈치로 받치고 한쪽 무릎을 한 번만 접어 봐요.',
      '다리를 바꿔도 가슴 높이가 달라지지 않게 해요.',
    ],
  },
  'crawled-mat-neck-pull': {
    source: [
      'mat',
      'supine',
      'B6iIe9KjVTo',
      '들숨에 상체 컬업 준비, 날숨에 분절 롤업 및 전굴',
      '골다공증·경추 디스크 대상자 제외 (하프 롤백으로 대체)',
      [
        '양손으로 목을 잡아당기지 않고 후두부를 손바닥에 가볍게 지지',
        '힌지 백 구간에서 척추 축성 신장 유지 후 분절 하강',
      ],
    ],
    guide: [
      '누워 다리를 길게 펴고 양손에 뒤통수를 가볍게 얹어요.',
      '손으로 머리를 받치고 등을 말아 일어나 다리 쪽으로 숙여요.',
      '등을 세워 조금 뒤로 기댄 뒤 허리부터 내려가요.',
      '들이쉬며 준비하고 상체를 말아 올리며 천천히 내쉬어요.',
      '머리를 손으로 잡아당기지 않아요. 목과 등에 부담을 줄여야 한다면 일어나지 않아요.',
      '머리 무게를 손바닥에 맡기고 등 위쪽만 살짝 들어요.',
      '등을 세운 뒤 기울일 때 양쪽 발이 같은 높이로 남는지 살펴요.',
    ],
  },
  'crawled-mat-jack-knife': {
    source: [
      'mat',
      'supine',
      '1e_wDU8zUqU',
      '들숨에 오버헤드 롤오버, 날숨에 천장 수직 잭나이프 후 분절 하강',
      '경추 병변·고혈압·녹내장·골다공증 시 인버전 동작 금지',
      [
        '체중을 경추가 아닌 양 견갑대 위쪽과 삼두근 지지에 두기',
        '내려올 때 양 다리가 얼굴 쪽으로 떨어지지 않게 저항하며 분절',
      ],
    ],
    guide: [
      '강사와 롤오버 준비를 익힌 뒤 누워 팔을 내리고 다리를 모아요.',
      '윗등으로 받치며 골반을 말아 올린 뒤 두 발을 천장 쪽으로 뻗어요.',
      '두 다리를 모은 채 등 위쪽부터 골반까지 차례로 내려요.',
      '뒤로 말아 올리며 들이쉬고 두 발을 위로 뻗으며 내쉬어요.',
      '거꾸로 서는 자세를 피해야 한다면 건너뛰어요. 강사와 함께하고 목으로 버티거나 고개를 돌리지 않아요.',
      '강사와 롤오버 준비 동작만 먼저 익혀요.',
      '강사의 보조 아래 두 다리가 벌어지지 않게 등부터 천천히 돌아와요.',
    ],
  },
  'crawled-mat-teaser-classic': {
    source: [
      'mat',
      'supine',
      'RdloRK4oruk',
      '들숨에 팔·상체 준비, 날숨에 다리와 상체 V자 정렬 리프트',
      '요추 통증 시 한 다리 발바닥을 매트에 둔 원레그 티저로 완화',
      [
        '다리 각도와 평행하게 양팔을 발끝 방향으로 뻗어 흉추 열기',
        '내려갈 때 다리는 유지한 채 요추부터 한 분절씩 매트에 내려놓기',
      ],
    ],
    guide: [
      '누워 두 다리를 나란히 모으고 양팔을 길게 뻗어요.',
      '가슴과 다리를 함께 들어 손끝을 발 쪽으로 보내요.',
      '허리를 매트에 먼저 대고 다리를 천천히 내려요.',
      '들이쉬며 준비하고 가슴과 다리를 함께 들며 내쉬어요.',
      '허리가 불편하면 멈춰요. 강사와 먼저 발을 받칠 위치를 확인해요.',
      '무릎을 접고 발을 받친 채 가슴 들기부터 해요.',
      '다리를 든 높이를 잠시 유지하며 허리부터 매트에 내려요.',
    ],
  },
  'crawled-mat-boomerang': {
    source: [
      'mat',
      'seated',
      'BK8OJ1tukUU',
      '날숨에 롤오버 후 다리 교차, 들숨에 티저 경유 팔 뒤로 깍지 신장',
      '인버전 금기 및 견관절 전방 불안정 시 팔 뒤 깍지 범위 축소',
      [
        '롤오버에서 티저로 이어지는 전환 구간을 반동 없이 코어로 연결',
        '다리 교차 방향을 매 세트 번갈아 수행',
      ],
    ],
    guide: [
      '롤오버와 티저를 따로 익힌 뒤 강사와 다리를 교차해 앉아요.',
      '윗등으로 굴러 다리의 위아래를 바꾼 뒤 티저로 올라와요.',
      '팔을 뒤로 보내며 다리를 낮추고 상체를 앞으로 숙여요.',
      '뒤로 구르며 내쉬고 티저로 일어나며 들이쉬어요.',
      '목이나 등, 어깨가 불편하거나 거꾸로 서는 자세를 피해야 한다면 건너뛰어요.',
      '롤오버와 티저를 각각 따로 연습해요.',
      '강사와 다리를 바꾸는 순간부터 티저까지 끊김 없이 이어 봐요.',
    ],
  },
  'crawled-mat-seal': {
    source: [
      'mat',
      'seated',
      'iVwm4c85mSU',
      '정점에서 박수 3회 후 들숨에 롤백, 날숨에 복귀 박수 3회',
      '꼬리뼈·요추 민감 대상자는 롤링 제외하고 시티드 밸런스로 진행',
      [
        '발목이 아닌 고관절에서 다리 전체를 열었다 닫으며 박수 치기',
        '어깨 긴장을 풀고 견갑선까지만 부드럽게 구르기',
      ],
    ],
    guide: [
      '팔을 무릎 사이로 넣어 발목을 감싸고 두 발을 띄워요.',
      '두 발을 맞댄 뒤 등을 둥글게 말아 어깨뼈 아래까지 굴러요.',
      '앉은 자세로 돌아와 발을 든 채로 가볍게 맞대요.',
      '뒤로 구르며 들이쉬고 발을 다시 맞댈 때 내쉬어요.',
      '꼬리뼈나 허리가 불편하면 뒤로 구르지 말고 앉아서 균형만 잡아 봐요.',
      '뒤로 구르지 않고 앉아서 두 발을 살짝 맞대요.',
      '앞으로 돌아와 발을 맞댈 때 뒤로 다시 구르지 않게 멈춰요.',
    ],
  },
  'crawled-mat-control-balance': {
    source: [
      'mat',
      'supine',
      'Qv-Cq_MTu5I',
      '날숨에 한 다리를 천장으로 길게 뻗으며 반대 발목 터치 교대',
      '경추 통증·고혈압·어지럼증 대상자 실시 제외',
      [
        '골반이 좌우로 기울지 않도록 천장 쪽 다리를 수직으로 리치',
        '목에 체중이 실리지 않도록 견갑대 지지 유지',
      ],
    ],
    guide: [
      '강사와 롤오버를 익히고 윗등으로 받치는 자리를 찾아요.',
      '머리 너머의 한쪽 발목을 받치고 반대 다리를 천장으로 뻗어요.',
      '다리를 모아 손을 바꾸고 반대쪽을 거친 뒤, 팔을 내려 등부터 돌아와요.',
      '한 다리를 위로 뻗으며 내쉬고 두 다리를 모으며 들이쉬어요.',
      '거꾸로 서는 자세를 피해야 한다면 건너뛰어요. 목이 아프거나 어지러우면 강사와 함께 멈춰요.',
      '강사와 롤오버와 윗등 지지를 먼저 따로 익혀요.',
      '한쪽 발목을 바꿔 잡을 때도 골반이 기울지 않는지 확인해요.',
    ],
  },
  'crawled-mat-scissors-high': {
    source: [
      'mat',
      'supine',
      'Rrf4ORXQINU',
      '다리 교차 시 날숨 2펄스 리듬으로 가위질 가동',
      '손목·팔꿈치·경추 부담 시 매트에 골반을 내린 싱글 스트레이트 레그 스트레치로 대체',
      [
        '양손으로 골반 뒤쪽을 받칠 때 손목이 꺾이지 않게 팔꿈치를 모으기',
        '앞뒤 다리가 동일한 각도로 대칭 분할되도록 유도',
      ],
    ],
    guide: [
      '강사와 윗등으로 받치는 연습을 한 뒤 두 손으로 골반 뒤를 받쳐요.',
      '한 다리는 머리 쪽으로, 반대 다리는 멀리 뻗어 번갈아 바꿔요.',
      '다리를 모아 손을 매트로 옮기고 등을 천천히 내려요.',
      '준비하며 들이쉬고 다리를 바꿀 때 가볍게 내쉬어요.',
      '손목이나 팔꿈치가 불편하거나 목으로 체중이 쏠린다면 강사와 함께 멈춰요.',
      '강사와 윗등으로 받치는 자리부터 찾아요.',
      '다리 방향을 바꿀 때도 양손으로 받친 골반 높이를 지켜요.',
    ],
  },
  'crawled-mat-pilates-pushup': {
    source: [
      'mat',
      'standing',
      'Ny0qFffcemg',
      '날숨에 롤다운 후 4걸음 워크아웃, 들숨에 팔꿈치 굴곡·날숨에 푸시업',
      '손목 통증 시 무릎 지지 푸시업 또는 경사면 지지로 완화',
      [
        '팔꿈치가 옆구리를 스치듯 뒤로 접히는 삼두 푸시업 정렬 유지',
        '엉덩이를 높이 들어 손으로 매트를 밀며 발 쪽으로 걸어 들어오기',
      ],
    ],
    guide: [
      '서서 등 위쪽부터 말아 양손을 매트에 대요.',
      '손으로 앞으로 걸어 플랭크를 만들고 팔꿈치를 뒤로 접었다 펴요.',
      '골반을 올리며 손을 발 쪽으로 옮기고 등을 세워 일어나요.',
      '등을 말며 내쉬어요. 팔꿈치를 굽힐 때 들이쉬고 펼 때 내쉬어요.',
      '강사와 두 손으로 버티기부터 익혀요. 손목이 아프면 멈춰요.',
      '바닥에서 짧은 플랭크부터 익혀요.',
      '팔꿈치를 굽히고 펼 때 가슴과 골반이 함께 오르내리게 해요.',
    ],
  },
  'crawled-reformer-stomach-massage-round': {
    source: [
      'reformer',
      'seated',
      '9UYUlFkLHnM',
      '들숨에 캐리지 밀어내고 뒤꿈치 내림·올림, 날숨에 복부 스쿱 복귀',
      '요추 디스크 급성기 대상자는 플랫백(핸즈 백) 변형부터 시작',
      [
        '정수리는 앞으로, 배꼽은 등 뒤로 당기는 깊은 C커브 유지',
        '무릎을 펼 때 어깨가 솟지 않도록 견갑 하강 고정',
      ],
    ],
    guide: [
      '풋바에 앞꿈치를 올려 앉고 캐리지 앞을 짚은 채 등을 둥글게 말아요.',
      '등의 곡선을 유지하며 무릎을 천천히 펴요.',
      '두 무릎을 나란히 굽혀 캐리지를 되돌려요.',
      '다리를 펴며 들이쉬고 무릎을 접어 오며 내쉬어요.',
      '등을 말고 앉을 때 허리가 불편하면 멈춰요. 엉덩이가 미끄러지지 않는지 먼저 봐요.',
      '캐리지를 멈춘 채 앉아서 둥근 등 모양을 먼저 만들어 봐요.',
      '강사와 다리를 편 자리에서 뒤꿈치를 내렸다 올리는 구간을 이어요.',
    ],
  },
  'crawled-reformer-stomach-massage-reach-twist': {
    source: [
      'reformer',
      'seated',
      'nuc0fxNgtg0',
      '들숨에 양팔 사선 리치 및 흉추 회전, 날숨에 중앙 정렬 복귀',
      '무릎 과신전 방지 및 고관절 집힘 시 스티키 패드 활용',
      [
        '양 좌골에 체중을 균등히 실은 채 흉추 위쪽에서만 회전 만들기',
        '시선은 뒷손 끝을 따라가며 목이 꺾이지 않게 신장',
      ],
    ],
    guide: [
      '앞꿈치를 풋바에 올리고 무릎을 굽혀 앉아 두 팔을 앞으로 뻗어요.',
      '다리를 펴며 가슴을 돌리고 한 팔을 뒤로 보내요.',
      '두 무릎을 접으며 가슴과 손을 정면으로 돌려요.',
      '가슴을 돌리며 들이쉬고 정면으로 돌아오며 내쉬어요.',
      '무릎을 뒤로 잠그지 않아요. 다리를 접을 때 골반 앞이 불편하면 멈춰요.',
      '정면을 보고 두 팔을 앞으로 뻗는 구간부터 익혀요.',
      '한 팔을 뒤로 보내도 양쪽 엉덩이가 캐리지에 닿는지 봐요.',
    ],
  },
  'crawled-reformer-short-spine-massage': {
    source: [
      'reformer',
      'supine',
      'JxRhly8iWa4',
      '날숨에 스트랩 당겨 롤오버(헤드레스트 평평하게!), 들숨에 다이아몬드 폴드 후 분절 하강',
      '헤드레스트 올림 금지! 경추 질환·골다공증·녹내장 대상자 제외',
      [
        '반드시 시작 전 헤드레스트를 완전히 내렸는지 먼저 확인',
        '캐리지가 스토퍼에 닿은 상태에서 흉추부터 요추까지 길게 늘리며 내려놓기',
      ],
    ],
    guide: [
      '강사가 브리지를 연습한 뒤 머리받침을 평평하게 내리고 발 고리를 확인해요.',
      '다리가 머리 쪽으로 가면서 골반부터 들리고 등이 말리는 모습을 봐요.',
      '등 위쪽부터 골반까지 다시 캐리지에 닿는 순서를 살펴요.',
      '골반이 들릴 때와 두 무릎이 접힐 때 강사가 숨을 나누는 모습을 봐요.',
      '강사 시범만 관찰해요. 혼자 발 고리를 건 채 머리 너머로 다리를 넘기지 않아요.',
      '강사가 머리받침을 내리고 두 발 고리를 확인하는 과정을 봐요.',
      '시범에서 무릎을 접은 뒤 골반이 내려오는 순서를 살펴요.',
    ],
  },
  'crawled-reformer-semicircle': {
    source: [
      'reformer',
      'supine',
      'AVEd2T_ForA',
      '들숨에 골반 들어 캐리지 밀기, 날숨에 위쪽 등부터 스프링 웰로 녹여 내리기',
      '무릎 통증·견관절 전방 불안정 시 일반 펠빅 브릿지로 대체',
      [
        '양손으로 숄더블록을 단단히 잡고 어깨가 귀로 밀리지 않게 고정',
        '정방향 3~5회 후 역방향으로 척추 파동 전환',
      ],
    ],
    guide: [
      '강사와 기본 브리지부터 익혀요. 머리받침을 평평하게 내리고 보조를 받아 어깨받침을 잡아요.',
      '앞꿈치로 풋바를 딛고 골반을 들어 캐리지를 밀어요.',
      '캐리지를 멈춘 뒤 등부터 골반까지 내리고 무릎을 굽혀 돌아와요.',
      '골반을 들어 밀며 들이쉬고 등을 차례로 내리며 내쉬어요.',
      '몸을 들어 올린 채 고개를 돌리지 않아요. 무릎이나 어깨가 불편하면 건너뛰어요.',
      '캐리지를 멈춘 상태에서 강사와 기본 브리지를 익혀요.',
      '강사와 캐리지를 미는 구간과 골반을 내리는 구간을 나눠서 연결해요.',
    ],
  },
  'crawled-reformer-knee-stretches-round': {
    source: [
      'reformer',
      'kneeling',
      'A3vkIu44sVs',
      '날숨에 하복부 힘으로 캐리지를 스토퍼 쪽으로 당겨 복귀',
      '무릎 통증 시 무릎 패드 덧대기 또는 스탠딩 스쿠터로 대체',
      [
        '어깨와 손목 위치를 고정하고 오직 고관절·무릎 움직임으로만 캐리지 왕복',
        '뒤꿈치를 좌골 가까이에 유지하며 상체 흔들림 최소화',
      ],
    ],
    guide: [
      '무릎을 꿇고 두 발을 어깨받침에 대요. 풋바를 짚고 등을 둥글게 말아요.',
      '어깨는 손목 위에 두고 다리로 캐리지를 조금 밀어요.',
      '등의 곡선을 유지하며 두 무릎을 함께 당겨 와요.',
      '뒤로 밀며 들이쉬고 두 무릎을 당기며 내쉬어요.',
      '무릎이 불편하면 멈춰요. 강사와 패드를 댈 자리를 먼저 확인해요.',
      '무릎을 댄 채 등을 둥글게 말고 손으로 풋바를 밀어 봐요.',
      '돌아올 때 어깨가 앞으로 쏠리지 않도록 무릎만 부드럽게 당겨요.',
    ],
  },
  'crawled-reformer-knee-stretches-knees-off': {
    source: [
      'reformer',
      'quadruped',
      'Q326QGZfleM',
      '빠르고 탄력 있는 호흡으로 무릎을 캐리지 위 3cm 띄운 채 인앤아웃',
      '손목 부담 시 전완 지지 변형 또는 플랫백 니 스트레치 유지',
      [
        '무릎 높이가 위아래로 튀지 않도록 낮은 수평 궤적 유지',
        '손바닥으로 풋바를 밀어 날개뼈 사이를 넓게 채우기',
      ],
    ],
    guide: [
      '강사와 무릎을 댄 채 니 스트레치를 익혀요. 풋바를 짚고 등을 둥글게 말아요.',
      '무릎을 살짝 띄우고 가슴 높이를 지키며 캐리지를 밀어요.',
      '무릎을 당긴 뒤 캐리지가 멈추면 두 무릎을 내려요.',
      '무릎을 띄운 동안 숨을 이어 가요. 당겨 올 때 짧게 내쉬어 봐요.',
      '손목이나 어깨가 불편하면 무릎을 띄우지 않아요. 강사와 손으로 지지할 곳을 확인해요.',
      '두 무릎을 대고 같은 방향으로 캐리지를 움직여 봐요.',
      '캐리지가 움직여도 두 무릎이 뜬 높이를 일정하게 유지해요.',
    ],
  },
  'crawled-reformer-down-stretch': {
    source: [
      'reformer',
      'kneeling',
      'xHFkokSNPg4',
      '들숨에 골반 앞면 열며 캐리지 밀기, 날숨에 가슴 들어 올리며 당겨 오기',
      '요추 과전만 통증 시 가동 범위 축소 및 복부 연결 우선 확인',
      [
        '허리로 꺾지 않고 둔근 수축으로 고관절 전면(장요근)을 먼저 펴기',
        '돌아올 때 흉골을 천장 사선으로 길게 끌어올리기',
      ],
    ],
    guide: [
      '강사와 등 펴기를 먼저 연습해요. 무릎을 꿇고 풋바를 짚어 발을 어깨받침에 대요.',
      '가슴을 앞으로 길게 뻗으며 다리로 캐리지를 조금 밀어요.',
      '뒤꿈치로 어깨받침을 누르고 가슴을 앞쪽 위로 보내며 돌아와요.',
      '캐리지를 밀며 들이쉬고 가슴을 들어 돌아오며 내쉬어요.',
      '허리가 꺾이거나 아프면 등을 더 펴지 말고 멈춰요.',
      '등을 길게 편 채 캐리지를 조금만 밀어 봐요.',
      '돌아오는 동안 뒤꿈치가 어깨받침에서 떨어지지 않게 해요.',
    ],
  },
  'crawled-reformer-tendon-stretch': {
    source: [
      'reformer',
      'standing',
      '7TDdzbuLiUI',
      '들숨에 다리를 팔 아래로 보내고 날숨에 복부 리프트로 돌아오기',
      '고난도 균형 동작으로 손목 불안정·어지럼증 대상자 제외, 스포팅 필수',
      [
        '풋바 위에 앉은 준비 자세에서 손가락 방향과 미끄럼 방지를 먼저 점검',
        '정수리는 아래로, 좌골은 천장으로 끌어올리는 역V자 리프트',
      ],
    ],
    guide: [
      '강사가 몸을 들어 올릴 때 손바닥과 발로 어디를 짚는지 봐요.',
      '두 손은 그대로 있고 발로 캐리지를 밀 때 골반이 낮아져요.',
      '골반이 올라오면서 캐리지가 돌아오는 순서를 살펴요.',
      '발이 멀어질 때와 골반이 올라올 때 강사의 호흡을 들어 보세요.',
      '강사 시범만 관찰해요. 양손으로 몸을 받치고 캐리지를 움직이는 자세를 혼자 시도하지 않아요.',
      '강사가 양손을 바에 대고 발을 받친 위치만 살펴요.',
      '시범에서 손을 고정한 채 골반이 다시 높아지는 때를 봐요.',
    ],
  },
  'crawled-reformer-backstroke-longbox': {
    source: [
      'reformer',
      'supine',
      'VzMG_pzUEmA',
      '들숨에 팔·다리 천장 리치 후 서클 오픈, 날숨에 복부 스쿱 홀드 복귀',
      '경추 피로 또는 박스 균형 불안 시 스트랩 없이 매트 더블레그 스트레치 선행',
      [
        '롱박스 위에서 천골과 하부 흉곽을 단단히 지지한 뒤 시작',
        '팔·다리가 사선으로 벌어질 때 상체 컬업 높이가 떨어지지 않게 유지',
      ],
    ],
    guide: [
      '강사와 고정한 롱박스에 누워 양손으로 손잡이를 잡고 가슴을 조금 들어요.',
      '두 손을 옆으로 넓게 돌리며 다리를 사선으로 뻗어요.',
      '가슴 높이를 지키며 무릎을 접고 팔을 되돌려요.',
      '팔을 벌리며 들이쉬고 팔다리를 접어 오며 내쉬어요.',
      '컬업할 때 목이 불편하거나 몸이 흔들리면 멈춰요. 매트에서 스트랩 없이 먼저 연습해요.',
      '매트에서 먼저 양팔로 원을 그리는 길을 익혀요.',
      '손과 발이 멀어질 때에도 가슴 높이를 유지해요.',
    ],
  },
  'crawled-reformer-longbox-teaser': {
    source: [
      'reformer',
      'supine',
      'epmHwGbbWnY',
      '들숨에 스트랩 당기며 티저 리프트, 정점에서 암 서클 3회 후 분절 하강',
      '롱박스 승하차 시 캐리지 흔들림 주의 (가벼운 스프링 세팅 확인)',
      [
        '어깨로 스트랩을 당기지 않고 겨드랑이 아래 광배근과 복부 연결로 올라오기',
        '양 다리 높이를 고정한 채 상체만 부드럽게 분절해 내려놓기',
      ],
    ],
    guide: [
      '강사와 매트 티저를 익힌 뒤 고정한 롱박스에 누워 양손으로 손잡이를 잡아요.',
      '손을 발 쪽으로 뻗으며 등과 다리를 함께 들어요.',
      '양쪽 줄을 고르게 당기며 등을 차례로 내린 뒤 다리를 낮춰요.',
      '티저로 올라오며 들이쉬고 등을 내리며 길게 내쉬어요.',
      '박스에 오르내리기 전 강사와 캐리지가 멈췄는지 확인해요. 손잡이를 갑자기 놓지 않아요.',
      '매트에서 티저 자세를 먼저 익혀요.',
      '양쪽 손잡이에 걸리는 힘이 고르게 남도록 천천히 내려요.',
    ],
  },
  'crawled-reformer-breaststroke-longbox': {
    source: [
      'reformer',
      'prone',
      'hNahzHLX2lE',
      '들숨에 양팔 앞으로 뻗고 날숨에 큰 수영 원을 그리며 흉추 신전',
      '어깨 충돌 증후군 시 팔을 어깨선 아래 범위에서만 스윕',
      [
        '가슴이 박스 앞모서리를 살짝 나오도록 엎드려 치골 지지 확보',
        '고개를 과도하게 젖히지 않고 뒷목이 길어지는 사선 아크 유지',
      ],
    ],
    guide: [
      '강사와 롱박스가 고정됐는지 확인하고 엎드려 두 손으로 스트랩을 잡아요.',
      '두 팔을 앞으로 뻗은 뒤 넓게 돌리며 가슴을 길게 들어요.',
      '팔을 몸 옆으로 가져오며 가슴을 천천히 낮춰요.',
      '팔을 앞으로 뻗으며 들이쉬고 옆으로 돌리며 내쉬어요.',
      '작은 범위에서 등 펴기부터 익혀요. 어깨가 아프거나 걸리면 멈춰요.',
      '고정된 박스에서 가슴을 조금만 들어 봐요.',
      '두 손을 넓게 돌리며 가슴이 앞으로 길어지는 순서를 이어요.',
    ],
  },
  'crawled-reformer-horseback': {
    source: [
      'reformer',
      'seated',
      'mThgDfaUfBg',
      '들숨에 허벅지 안쪽으로 박스를 조이며 골반 살짝 리프트, 날숨에 복귀',
      '고관절 내전근 염좌 및 무릎 내측 통증 시 제외',
      [
        '말 안장에 앉듯 허벅지 안쪽 내전근 힘으로 펠빅 플로어와 하복부 연결',
        '팔을 앞으로 보낼 때 어깨 거상 없이 C커브 유지',
      ],
    ],
    guide: [
      '강사와 롱박스를 고정해요. 보조를 받아 걸터앉아 양손으로 손잡이를 잡아요.',
      '허벅지로 박스를 감싸고 등을 말아 엉덩이를 조금 들며 팔을 앞으로 뻗어요.',
      '천천히 팔을 낮추며 엉덩이를 박스에 다시 내려놓아요.',
      '골반이 가벼워질 때 들이쉬고 앉을 때 내쉬어요.',
      '허벅지 안쪽이나 무릎이 불편하면 골반을 들지 않아요. 박스가 밀리지 않는지 확인해요.',
      '박스에 앉은 채 다리로 가볍게 감싸는 연습부터 해요.',
      '두 손이 멀어질 때 골반이 한쪽으로 치우치지 않게 해요.',
    ],
  },
  'crawled-reformer-shortbox-tree': {
    source: [
      'reformer',
      'seated',
      'DSK0aUelmF4',
      '다리 타고 내려갈 때 날숨 분절, 다시 타고 올라올 때 날숨 복부 수축',
      '풋스트랩 체결 상태를 시작 전 반드시 손으로 당겨 확인',
      [
        '풋스트랩에 건 반대쪽 발등을 단단히 당겨 앵커 고정',
        '나무를 타고 오르듯 허벅지→종아리→발목 순으로 손을 이동하며 척추 분절',
      ],
    ],
    guide: [
      '강사가 숏박스와 발 고리를 확인하면 들어 올린 다리 뒤를 두 손으로 짚어요.',
      '종아리에서 허벅지 쪽으로 손을 번갈아 옮기며 등을 둥글게 말아 뒤로 기울여요.',
      '허벅지에서 종아리 쪽으로 손을 번갈아 옮겨 돌아와요.',
      '기울이며 내쉬어요. 아래에서 한 번 들이쉬고 올라오며 내쉬어요.',
      '고정띠를 걸고 반대쪽 발이 빠지지 않는지 강사와 먼저 확인해요.',
      '등을 세우고 들어 올린 다리 뒤를 번갈아 짚어 봐요.',
      '손을 바꿀 때도 골반이 기울지 않게 양쪽 엉덩이를 고르게 둬요.',
    ],
  },
  'crawled-reformer-snake-twist': {
    source: [
      'reformer',
      'side-lying',
      'rL841ZgBO90',
      '들숨에 캐리지 밀어 사이드 플랭크·아치, 날숨에 복부 스쿱 파이크 복귀',
      '상급자 전용 동작 · 손목·견관절 불안정 시 실시 금지 및 강사 밀착 스포팅',
      [
        '풋바를 잡은 양손 비대칭 그립과 숄더블록 앞뒤 발 위치를 먼저 정확히 세팅',
        '팔힘만이 아니라 옆구리 리프트로 캐리지를 조용히 닫기',
      ],
    ],
    guide: [
      '강사가 옆으로 몸을 받칠 때 손발을 짚은 자리를 먼저 봐요.',
      '발이 멀어질 때 골반이 낮아지고 가슴과 다리가 한 줄에 가까워져요.',
      '옆구리가 올라오며 발과 손 사이가 좁아지는 모습을 살펴요.',
      '캐리지가 멀어질 때와 돌아올 때 강사가 숨 쉬는 순서를 봐요.',
      '강사 시범만 관찰해요. 옆으로 체중을 싣고 몸을 비트는 구간을 혼자 따라 하지 않아요.',
      '처음 자세에서 강사가 손과 발로 받친 곳을 확인해요.',
      '시범에서 발이 멀어질 때 옆구리와 골반이 어떻게 달라지는지 봐요.',
    ],
  },
  'crawled-reformer-front-splits': {
    source: [
      'reformer',
      'standing',
      'iNB8ZS9yj4I',
      '들이쉬며 뒤쪽 발로 판을 밀고 내쉬며 천천히 돌아와요.',
      '기구에 오르기 전에 미끄럼 방지와 풋바 고정을 확인하세요. 강사가 곁에서 지지한 상태로 진행해요.',
      [
        '양손과 앞발을 풋바에 두고 뒷발은 어깨 받침에 대요.',
        '골반 양쪽이 앞을 보도록 두고 뒤쪽 다리로 판을 밀어요.',
      ],
    ],
    guide: [
      '강사와 바닥 런지를 연습해요. 강사의 도움을 받아 양손과 앞발을 풋바에 둬요.',
      '두 손을 짚은 채 뒷발로 어깨받침을 밀어 발 사이를 조금 벌려요.',
      '앞무릎을 발끝 방향으로 굽히며 뒷발을 천천히 당겨요.',
      '뒷발로 밀며 들이쉬고 천천히 돌아오며 내쉬어요.',
      '기구에 오르기 전 미끄럼 방지와 풋바 고정을 확인해요. 강사가 곁에서 지지할 때만 연습해요.',
      '기구에 오르기 전 바닥에서 런지부터 익혀요.',
      '강사의 보조 아래 앞무릎 방향을 지키며 천천히 모아 와요.',
    ],
  },
  'crawled-reformer-russian-splits': {
    source: [
      'reformer',
      'standing',
      'uaYgyWVdDMU',
      '들이쉬며 앞발로 판을 밀고 내쉬며 앞무릎을 천천히 접어요.',
      '앞발을 풋바에 두는 프론트 스플릿을 먼저 익혀요. 강사와 함께 기구를 고정하고 올라가세요.',
      [
        '앞발은 움직이는 판에, 뒷발은 고정된 풋바에 둬요. 강사가 곁에서 판을 잡아 줘요.',
        '시선을 앞에 두고 두 다리로 균형을 잡아요. 몸이 기울기 전까지만 판을 밀어요.',
      ],
    ],
    guide: [
      '강사가 뒷발을 풋바에, 앞발을 캐리지에 두는 모습을 봐요.',
      '양팔을 펴고 앞발로 캐리지를 밀 때 가슴이 어디까지 가는지 살펴요.',
      '앞무릎을 접으며 돌아올 때 몸이 기울지 않는지 봐요.',
      '앞무릎이 접힐 때 강사가 내쉬는 숨을 들어 보세요.',
      '강사 시범만 관찰해요. 앞발을 풋바에 두는 프론트 스플릿과 발 위치가 달라요.',
      '강사가 앞발과 뒷발을 어디에 올려놓았는지 봐요.',
      '시범에서 앞무릎을 접어 돌아올 때 가슴이 앞으로 기우는지 살펴요.',
    ],
  },
  'crawled-reformer-arms-in-straps-coordination': {
    source: [
      'reformer',
      'supine',
      'zJaeongTKjE',
      '들숨에 팔·다리 동시 뻗고 다리 오픈-클로즈, 날숨에 무릎 접고 마지막에 팔 복귀',
      '목 긴장 시 다리 오픈-클로즈만 먼저 분리 연습',
      [
        '4박자 순서(뻗기 → 다리 열기/닫기 → 무릎 접기 → 상체·팔 내리기)를 명확히 구분',
        '무릎을 접어 올 때까지 상체 컬업 높이를 끝까지 유지',
      ],
    ],
    guide: [
      '누워서 손잡이를 쥐고 팔꿈치를 몸 옆에 둔 채 무릎을 접어요.',
      '가슴을 조금 들어 팔다리를 함께 뻗고 다리만 벌렸다 모아요.',
      '무릎부터 접고 팔꿈치를 굽히며 등과 머리를 내려요.',
      '팔다리를 뻗으며 들이쉬고 무릎을 접을 때부터 내쉬어요.',
      '컬업할 때 목이 불편하면 머리를 내려요. 다리를 벌렸다 모으는 구간은 따로 익혀요.',
      '무릎을 접은 채 팔꿈치만 펴고 다시 굽혀요.',
      '다리를 먼저 접고 팔을 나중에 굽히는 순서를 지켜요.',
    ],
  },
  'crawled-reformer-side-arm-rotation': {
    source: [
      'reformer',
      'seated',
      'IsRhxlKrHi8',
      '날숨에 몸통 나선 회전과 함께 스트랩 프레스, 들숨에 천천히 저항 복귀',
      '회전근개 통증 시 가벼운 노란/파란 스프링으로 장력 하향',
      [
        '양반다리 또는 정강이 정렬로 앉아 양 좌골 무게중심을 동일하게 유지',
        '팔 힘만으로 당기지 않고 늑골 회전으로 스트랩을 이끌기',
      ],
    ],
    guide: [
      '옆으로 앉아 두 다리를 편하게 접고 한 손으로 스트랩을 잡아요.',
      '골반은 그대로 두고 가슴을 돌리며 손을 앞으로 뻗어요.',
      '손과 가슴을 같은 속도로 처음 방향으로 돌려요.',
      '가슴을 돌리며 내쉬고 처음 방향으로 돌아오며 들이쉬어요.',
      '어깨가 불편하면 멈춰요. 강사와 스프링을 확인하고 팔을 뻗을 범위를 정해요.',
      '옆으로 앉아 골반을 고정하고 가슴만 조금 돌려요.',
      '손이 가슴보다 먼저 돌아오지 않게 두 움직임을 맞춰요.',
    ],
  },
  'crawled-cadillac-monkey': {
    source: [
      'cadillac',
      'supine',
      'mhulRpzBD0g',
      '날숨에 무릎을 펴며 발목 저측·배측굴곡 교대, 들숨에 무릎 접어 복귀',
      '하단 스프링 사용 시 반드시 안전 체인(Safety Strap) 체결 후 손으로 바를 잡아 보조!',
      [
        '푸쉬스루바를 손과 발로 동시에 잡을 때 반드시 세이프티 스트랩 체결 확인',
        '꼬리뼈가 과하게 말려 뜨지 않는 범위에서 뒷다리 길게 신장',
      ],
    ],
    guide: [
      '강사가 안전장치와 하단 스프링을 확인하고 바를 받치면 양손과 양발을 대요.',
      '손과 발을 같은 자리에 두고 무릎을 조금씩 펴요.',
      '강사가 바를 받치는 동안 무릎을 접어 돌아와요.',
      '무릎을 펴며 내쉬고 접을 때 들이쉬어요.',
      '하단 스프링을 쓸 때는 강사가 기구에 맞는 안전 체인이나 스트랩을 확인하고 바를 받쳐야 해요.',
      '강사와 안전장치를 확인하고 바에 손발을 댈 자리만 익혀요.',
      '강사가 바를 받치는 동안 네 곳이 그대로 닿게 무릎을 접어 돌아와요.',
    ],
  },
  'crawled-cadillac-teaser-pushthrough': {
    source: [
      'cadillac',
      'supine',
      'la-XSj9lmCs',
      '들숨에 바를 천장으로 밀기 시작, 날숨에 상·하체 동시 V자 티저 리프트',
      '바 아래 머리 위치가 부딪히지 않도록 누운 거리 사전 세팅 필수',
      [
        '스프링 보조를 활용해 매트 티저보다 척추를 더 길게 세우는 감각 익히기',
        '내려올 때 바가 먼저 튀어 올라가지 않도록 광배근으로 제어',
      ],
    ],
    guide: [
      '매트에서 티저 준비부터 익혀요. 강사가 상단 스프링과 안전장치를 확인하고 바를 받치면 잡아요.',
      '두 손을 나란히 뻗으며 가슴과 다리를 사선으로 들어요.',
      '바를 놓지 말고 강사의 도움을 받아 몸과 다리를 함께 내려요.',
      '바를 받치며 들이쉬고 가슴과 다리를 함께 들며 내쉬어요.',
      '강사와 바가 지나갈 길을 먼저 확인해요. 머리가 바에 닿지 않도록 눕는 자리를 맞춰요.',
      '매트 위에서 티저 준비 자세부터 익혀요.',
      '강사가 바를 받치는 동안 등과 다리가 같은 속도로 낮아지게 해요.',
    ],
  },
  'crawled-cadillac-tower-prep': {
    source: [
      'cadillac',
      'supine',
      'le5lDBQurtQ',
      '날숨에 골반부터 분절해 들어 올리고, 무릎 굴곡·신전 후 위쪽 등부터 분절 하강',
      '하단 스프링 세이프티 스트랩 미체결 시 절대 실시 금지 · 경추 질환 제외',
      [
        '발 볼로 바 중앙을 정확히 딛고 미끄러지지 않는지 먼저 테스트',
        '척추 마디마디가 도장 찍히듯 내려오며 뒷다리 신장 극대화',
      ],
    ],
    guide: [
      '브리지부터 연습해요. 강사가 안전장치와 하단 스프링을 확인하고 바를 받치면 양발을 대요.',
      '강사가 바를 받치는 동안 두 발을 나란히 밀며 골반을 조금 들어요.',
      '두 발은 바에 두고 등부터 차례로 테이블에 내려요.',
      '숨을 길게 내쉬며 골반을 들어요. 내려오면서도 편하게 숨 쉬어요.',
      '강사가 하단 스프링과 안전 스트랩을 확인하고 바를 잡아 줄 때만 진행해요. 목이 불편하면 건너뛰어요.',
      '바를 쓰기 전에 두 발을 매트에 딛고 브리지를 연습해요.',
      '강사의 도움을 받아 양발에 닿는 힘을 고르게 유지하며 등부터 내려요.',
    ],
  },
  'crawled-cadillac-spread-eagle': {
    source: [
      'cadillac',
      'standing',
      '43Qf1NmZZok',
      '들숨에 골반 뒤로 보내며 C커브 신장, 날숨에 파동처럼 골반 전진 및 가슴 오픈',
      '손악력 약화 및 어깨 탈구 이력 대상자 제외',
      [
        '양발을 기둥에 단단히 고정하고 손목·어깨에 매달리지 않도록 광배근 연결',
        '허리만 꺾지 말고 발끝부터 흉골까지 긴 활(Bow) 모양 만들기',
      ],
    ],
    guide: [
      '체중 옮기기와 등 펴기를 연습한 뒤 강사의 도움을 받아 기둥을 잡고 두 발을 받쳐요.',
      '발을 계속 딛고 골반을 뒤로 보냈다가 앞으로 옮기며 가슴을 열어요.',
      '두 손으로 계속 받치며 몸을 처음 기울기로 되돌려요.',
      '골반을 뒤로 보내며 들이쉬고 가슴을 열며 내쉬어요.',
      '기둥을 놓칠 것 같거나 어깨로 버티기 어렵다면 시도하지 않아요. 강사와 지지 위치를 먼저 확인해요.',
      '바닥에서 두 발로 버티며 체중 옮기기를 먼저 익혀요.',
      '기둥을 놓지 않은 채 골반과 가슴을 여는 순서를 이어 봐요.',
    ],
  },
  'crawled-cadillac-rolling-stomach-massage': {
    source: [
      'cadillac',
      'seated',
      '8L9nZ2GtHig',
      '날숨에 골반 말아 롤다운 바 잡고 하강, 들숨 유지 후 날숨에 스쿱 복귀',
      '나무 바를 놓치지 않도록 엄지 감싸 쥐기(Wrap Grip) 유지',
      [
        '양팔 간격을 어깨너비로 유지하고 손목이 꺾이지 않게 일직선 고정',
        '올라올 때 턱을 당기지 말고 복부 벽을 뒤로 밀어내며 분절',
      ],
    ],
    guide: [
      '기둥에 두 발을 대고 강사와 롤백 바를 잡을 위치를 확인해요.',
      '두 손으로 바를 감싸고 골반을 기울이며 허리부터 테이블 쪽으로 내려요.',
      '발로 기둥을 누르며 등 위쪽을 말아 몸을 세워요.',
      '내쉬며 뒤로 기울어요. 아래에서 들이쉰 뒤 내쉬며 돌아와요.',
      '엄지까지 바를 감싸요. 줄이 당기는 동안 바를 놓지 않아요.',
      '두 발을 기둥에 댄 채 골반만 조금 뒤로 굴려 봐요.',
      '앉은키를 되찾을 때도 바가 좌우로 기울지 않게 해요.',
    ],
  },
  'crawled-cadillac-prone-scapula-swan': {
    source: [
      'cadillac',
      'prone',
      'CM7CEaY25FY',
      '들숨에 견갑 내리고 흉골을 앞으로 밀며 신전, 날숨에 복부 지지하며 복귀',
      '요추 협착·전방전위증 대상자는 낮은 흉추 신전 범위로만 제한',
      [
        '팔꿈치를 펴고 어깨뼈가 등 아래로 미끄러진 뒤 순차적으로 가슴 열기',
        '두 다리는 골반 너비 외회전 또는 평행으로 길게 뻗어 요추 보호',
      ],
    ],
    guide: [
      '낮은 스완부터 익혀요. 강사가 상단 스프링과 안전장치를 확인하면 엎드려 양손으로 바를 잡아요.',
      '팔을 길게 뻗고 가슴을 앞으로 보내며 등 위쪽을 펴요.',
      '바를 잡은 채 가슴을 천천히 내려요.',
      '가슴을 앞으로 보내며 들이쉬고 낮추며 내쉬어요.',
      '강사가 바를 받치는 동안만 움직여요. 허리가 불편하거나 등을 펴기 어렵다면 건너뛰어요.',
      '매트에서 작은 범위로 가슴 들기부터 연습해요.',
      '강사가 바를 받치는 동안 양손을 나란히 두고 가슴을 내리는 속도를 늦춰요.',
    ],
  },
  'crawled-cadillac-hip-opener-legspring': {
    source: [
      'cadillac',
      'supine',
      'v8LGAtZIeGM',
      '날숨에 양 다리를 중심선으로 모아 내리고 들숨에 골반 고정한 채 서클 오픈',
      '고관절 전방 집힘 증상 시 외회전(필라테스 V) 각도로 조절',
      [
        '좌우 다리 스프링 장력이 비대칭으로 흔들리지 않도록 동시에 리드미컬 제어',
        '천골이 테이블에서 들리지 않는 높이까지만 다리 올리기',
      ],
    ],
    guide: [
      '강사와 발 고리를 확인하고 등을 대고 누워 두 다리를 같은 높이로 들어요.',
      '발끝을 멀리 보내며 양옆으로 작은 원을 그려요.',
      '가운데에서 두 발을 모아 처음 높이로 되돌려요.',
      '다리를 벌리며 들이쉬고 두 발을 모으며 내쉬어요.',
      '골반이 따라 움직이면 원을 줄여요. 골반 앞쪽이 불편하면 멈춰요.',
      '두 발을 나란히 움직여 고리가 당기는 방향부터 익혀요.',
      '양쪽 발이 같은 크기의 원을 그리며 가운데에서 만나게 해요.',
    ],
  },
  'crawled-cadillac-airplane-magician': {
    source: [
      'cadillac',
      'supine',
      '8UU0y1TPFgQ',
      '날숨에 브릿지 사선 정점 유지하며 다리 비츠·돌핀 파동 수행',
      '고난도 레그스프링 동작 · 경추 부담 시 테이블 위 수평 프로그/서클로 대체',
      [
        '양손으로 기둥 하단을 잡고 견갑대를 넓게 펴 목 압박 차단',
        '골반이 스프링 쪽으로 끌려가지 않도록 둔근과 복부 동시 수축',
      ],
    ],
    guide: [
      '강사와 두 발을 딛는 브리지를 익혀요. 보조를 받아 발 고리를 확인하고 기둥을 잡아요.',
      '골반이 들린 자리에서 두 다리를 살짝 벌렸다 모아요.',
      '발을 모으고 강사가 다리를 받치는 동안 등을 내려요.',
      '골반을 든 동안에도 숨을 이어 가요. 다리를 모으며 내쉬어 봐요.',
      '강사가 다리 스프링을 직접 확인하고 보조해야 해요. 목이 불편하면 골반을 들지 않아요.',
      '강사와 매트에서 두 발을 딛고 브리지부터 해요.',
      '강사와 함께 두 발이 다시 모여도 골반 높이가 달라지지 않게 해요.',
    ],
  },
  'crawled-cadillac-9-essential-flow': {
    source: [
      'cadillac',
      'supine',
      'pb4EyKr9YPw',
      '들숨에 롤다운 바로 팔 내리며 브릿지 리프트, 날숨에 가슴부터 녹여 하강',
      '어깨 굴곡 제한 시 팔 높이를 가슴 선까지만 진행',
      [
        '손목부터 정수리까지 서로 반대 방향으로 길어지는 축성 신장 유지',
        '호흡이 멈추지 않도록 4카운트 리듬 큐잉',
      ],
    ],
    guide: [
      '기본 브리지부터 익혀요. 강사의 도움을 받아 발을 받친 스트랩과 롤백 바를 확인해요.',
      '두 팔로 바를 내리며 두 발을 고르게 눌러 골반을 들어요.',
      '등을 먼저 내리고 두 손으로 바를 천천히 돌려보내요.',
      '바를 누르며 들이쉬고 등 위쪽부터 내리며 내쉬어요.',
      '바를 잡은 채 고개를 돌리지 않아요. 어깨가 불편하면 강사와 팔 높이를 다시 정해요.',
      '바를 쓰기 전에 두 발을 딛고 골반만 들어 봐요.',
      '등을 다 내린 뒤에 바를 천천히 되돌리는 순서를 지켜요.',
    ],
  },
  'crawled-chair-going-up-front': {
    source: [
      'chair',
      'standing',
      'ImZxx9QdY7g',
      '날숨에 시트 위 앞다리 뒤꿈치로 바닥을 밀어 수직 상승, 들숨에 천천히 하강',
      '핸들이 있는 체어에서 먼저 연습 후 핸즈프리 진행 · 무릎 통증 주의',
      [
        '무릎이 안쪽으로 모이지 않도록 두 번째 발가락과 무릎 정렬 일치',
        '내려올 때 페달이 쿵 떨어지지 않게 마지막 3cm까지 앞다리 둔근으로 버티기',
      ],
    ],
    guide: [
      '강사와 오르내리기를 연습한 뒤 앞발은 좌판에, 뒷발은 페달에 둬요.',
      '뒷발을 페달에 붙인 채 앞발로 좌판을 눌러 일어나요.',
      '앞무릎을 굽히며 뒷발로 페달을 눌러 내려와요.',
      '앞발로 일어서며 내쉬고 내려오며 천천히 들이쉬어요.',
      '강사가 고정한 손잡이를 잡고 보조를 받아요. 무릎이 아프면 멈춰요.',
      '손잡이를 잡고 강사와 오르내리는 순서부터 익혀요.',
      '페달을 밟은 뒷발이 느슨해지지 않게 천천히 내려와요.',
    ],
  },
  'crawled-chair-going-up-side': {
    source: [
      'chair',
      'standing',
      's483YzcUJSQ',
      '날숨에 정수리가 천장으로 곧게 솟으며 상승, 들숨에 고관절 접어 컨트롤 하강',
      '낙상 방지를 위해 체어 주변 공간 확보 및 핸들 보조 권장',
      [
        '지지 다리 고관절을 살짝 외회전한 상태에서 골반 높이를 좌우 수평으로 유지',
        '페달 위 발은 깃털처럼 가볍게 두고 시트 위 다리 힘으로만 오르내리기',
      ],
    ],
    guide: [
      '강사의 도움을 받아 옆으로 서서 한 발을 좌판에 올려요. 무릎은 발끝 방향으로 둬요.',
      '반대 발은 페달에 대고 좌판 쪽 다리를 펴며 일어나요.',
      '좌판 쪽 무릎을 접고 골반이 옆으로 빠지지 않게 내려와요.',
      '위로 일어서며 내쉬고 골반을 낮추며 들이쉬어요.',
      '주변을 먼저 비워요. 강사와 손잡이가 고정됐는지 확인하고 내려올 자리를 정해요.',
      '강사와 옆으로 서서 발끝과 무릎 방향을 먼저 맞춰요.',
      '내려올 때도 골반이 옆으로 밀리지 않도록 지지하는 발을 고르게 딛어요.',
    ],
  },
  'crawled-chair-mountain-climber': {
    source: [
      'chair',
      'standing',
      'w_wQtCaglGU',
      '일정한 호흡 리듬으로 시트 위 지지 다리는 고정한 채 페달 다리만 펌핑',
      '지지 다리 피로 누적 시 즉시 휴식 · 전방십자인대 재활 초기 제외',
      [
        '상체와 시트 위 무릎 높이를 얼음처럼 고정하고 페달만 경쾌하게 프레스',
        '허리가 젖혀지지 않도록 갈비뼈와 골반 앞면 연결 유지',
      ],
    ],
    guide: [
      '강사와 두 손으로 지지하는 연습을 한 뒤 앞발은 좌판에, 뒷발은 페달에 올려요.',
      '앞무릎 높이는 그대로 두고 뒷발로 페달을 내려요.',
      '뒷무릎만 접으며 페달을 천천히 올려 멈춰요.',
      '뒷발을 움직이는 동안 호흡 속도를 일정하게 유지해요.',
      '앞다리가 떨리거나 무릎이 불편하면 강사의 도움을 받아 내려와 쉬어요.',
      '두 손을 짚고 앞다리로 버티는 자세를 먼저 익혀요.',
      '페달을 오르내리는 동안 앞무릎 높이가 바뀌지 않는지 확인해요.',
    ],
  },
  'crawled-chair-pull-up-hamstring3': {
    source: [
      'chair',
      'standing',
      'A4AzN7w-KRc',
      '날숨에 하복부를 천장으로 끌어올려 페달 상승, 들숨에 저항하며 하강',
      '손목 통증 시 시트 양옆 모서리를 감싸 쥐어 손목 신전 각도 완화',
      [
        '손바닥으로 시트 중앙을 밀어 어깨 안정화 후 복부 힘으로 페달을 가볍게 들어 올리기',
        '시선은 복부 안쪽을 보며 양 뒤꿈치를 모은 필라테스 V 유지',
      ],
    ],
    guide: [
      '강사와 손으로 버티는 연습부터 해요. 보조를 받아 좌판을 짚고 두 발을 페달에 대요.',
      '어깨는 손목 위에 두고 등을 말아 골반과 페달을 함께 올려요.',
      '손으로 좌판을 밀며 두 발로 페달을 천천히 눌러 내려와요.',
      '골반이 올라오며 내쉬고 두 발로 페달을 내리며 들이쉬어요.',
      '손목이 아프면 멈춰요. 체중을 싣기 전 강사와 손을 짚을 위치를 확인해요.',
      '기구에 올라가기 전에 강사와 두 손으로 버티는 연습부터 해요.',
      '발로 페달을 내릴 때도 좌판을 계속 밀며 가슴이 꺼지지 않게 해요.',
    ],
  },
  'crawled-chair-teaser-tricep-press': {
    source: [
      'chair',
      'seated',
      'rTazPjjuZD0',
      '날숨에 골반 말아 바디 티저 하강 후 팔꿈치 굴곡·신전 프레스',
      '어깨 전방 충돌 증상 시 티저 밸런스만 분리해 진행',
      [
        '시트 뒤쪽 가장자리에 안전하게 앉아 두 다리를 사선으로 고정',
        '팔꿈치를 구부릴 때 어깨가 귀 쪽으로 말려 올라가지 않도록 쇄골 넓게 유지',
      ],
    ],
    guide: [
      '강사와 티저를 연습해요. 보조를 받아 좌판에 앉고 두 손은 등 뒤 페달에 대요.',
      '두 다리를 사선으로 든 채 상체를 조금 말아 내리고 팔꿈치를 접었다 펴요.',
      '팔을 펴고 몸을 세우며 페달을 천천히 올려요.',
      '등을 말아 내리며 내쉬고 팔꿈치를 움직이는 동안 편하게 숨 쉬어요.',
      '어깨 앞이 불편하면 멈춰요. 등 뒤 페달을 누르기 전 강사와 손 위치를 확인해요.',
      '매트 티저에서 두 다리를 들고 균형 잡기부터 연습해요.',
      '팔꿈치를 접고 펴는 동안 두 발끝이 같은 높이에 있는지 봐요.',
    ],
  },
  'crawled-chair-standing-leg-pump': {
    source: [
      'chair',
      'standing',
      '9tzgwKSPGDc',
      '날숨에 페달을 바닥 방향으로 길게 누르고 들숨에 골반 들림 없이 복귀',
      '한 발 서기 불안정 시 핸들 또는 벽 지지 병행',
      [
        '바닥에 선 지지 다리 정수리까지 키가 커지며 골반이 수평에서 흔들리지 않게 유지',
        '페달을 누를 때 몸통이 앞으로 숙여지지 않도록 복부 벽 유지',
      ],
    ],
    guide: [
      '체어를 보고 서서 강사와 균형을 잡은 뒤 한 발의 앞꿈치를 페달에 대요.',
      '바닥을 딛는 발에 고르게 힘을 싣고 반대 발로 페달을 내려요.',
      '골반이 한쪽으로 올라가지 않도록 무릎을 접으며 페달을 올려요.',
      '페달을 누르며 내쉬고 발을 올리며 들이쉬어요.',
      '한 발로 균형을 잡기 어렵다면 먼저 강사와 손잡이 등 짚을 곳을 정해요.',
      '강사와 손을 짚을 자리를 정하고 한쪽 발만 페달에 올려 봐요.',
      '무릎을 다시 굽힐 때 두 골반이 같은 높이에 머무는지 살펴요.',
    ],
  },
  'crawled-chair-achilles-frogs': {
    source: [
      'chair',
      'seated',
      'Ez0BLN6M06o',
      '날숨에 뒤꿈치 붙여 프로그 프레스 또는 발목 배측·저측굴곡 수행',
      '아킬레스건염 급성기에는 과도한 배측굴곡 바운스 금지',
      [
        '좌골 위 척추를 수직으로 세운 상태에서 발목 정렬이 안팎으로 꺾이지 않게 유도',
        '페달이 가장 위로 올라올 때도 스프링 텐션을 놓치지 않기',
      ],
    ],
    guide: [
      '앉아서 앞꿈치를 페달에 대고 발끝을 조금 벌려요.',
      '뒤꿈치를 모은 채 두 무릎을 펴며 페달을 고르게 눌러요.',
      '무릎을 발끝 방향으로 벌리며 페달을 천천히 올려요.',
      '뒤꿈치를 모아 누르며 내쉬고 돌아오며 들이쉬어요.',
      '뒤꿈치나 발목이 아프면 멈춰요. 반동으로 발목을 꺾지 않아요.',
      '두 발을 가볍게 올리고 뒤꿈치만 나란히 맞대 봐요.',
      '페달을 누를 때와 올릴 때 모두 뒤꿈치가 떨어지지 않게 해요.',
    ],
  },
  'crawled-chair-intermediate-core-combo': {
    source: [
      'chair',
      'seated',
      '2YCHWD7rnQc',
      '한 다리 테이블탑 고정 상태에서 날숨에 반대 다리 페달 프레스',
      '고관절 앞쪽 집힘 시 들고 있는 무릎 높이를 낮춰 진행',
      [
        '들고 있는 다리 쪽 좌골이 가벼워지지 않도록 양 좌골 압력 동일 유지',
        '양손을 머리 뒤 또는 앞으로 뻗어 흉추 직립 유지',
      ],
    ],
    guide: [
      '강사와 두 발로 페달 누르기를 익힌 뒤 한 무릎을 접어 들어요.',
      '들어 둔 무릎의 높이를 지키며 반대 발로 페달을 눌러요.',
      '페달을 천천히 올려 멈추고 두 발을 다시 놓아요.',
      '한쪽 무릎을 들어 두고 다른 발로 누를 때 내쉬어요.',
      '골반 앞이 불편하면 멈춰요. 강사와 들어 둔 무릎의 높이를 조정해요.',
      '두 발로 함께 누를 때 페달이 돌아오는 속도부터 익혀요.',
      '페달이 돌아올 때도 들어 둔 무릎 높이를 유지해요.',
    ],
  },
  'crawled-chair-spine-stretch-forward': {
    source: [
      'chair',
      'seated',
      'TM_Mta1xNO4',
      '날숨에 정수리부터 말아 페달을 아래로 밀고, 들숨 후 날숨에 아래 허리부터 세우기',
      '햄스트링 뻣뻣함 심할 경우 엉덩이 아래 패드 받치기',
      [
        '매트 바닥에 앉아 양발을 체어 폭보다 넓게 벌리고 손끝을 페달 위에 가볍게 올리기',
        '어깨로 누르지 않고 복부를 뒤로 당기는 반작용으로 페달 하강',
      ],
    ],
    guide: [
      '체어 앞 바닥에 앉아 두 다리를 옆으로 벌리고 손바닥 아래쪽을 페달에 대요.',
      '정수리를 앞으로 보내며 등을 말고 두 손으로 페달을 눌러요.',
      '손을 계속 댄 채 페달이 올라오는 속도에 맞춰 등 아래부터 세워요.',
      '내쉬며 페달을 눌러요. 한 번 들이쉰 뒤 내쉬며 등을 세워요.',
      '앉을 때 허벅지 뒤가 당기면 강사와 엉덩이 아래에 놓을 받침을 확인해요.',
      '바닥에 앉아 손을 올리고 등만 조금 말아 봐요.',
      '허리부터 차례로 세우며 두 손바닥에 고르게 페달이 닿는지 봐요.',
    ],
  },
  'crawled-barrel-climb-a-tree': {
    source: [
      'barrel',
      'seated',
      'eMI9Z_5DBjU',
      '날숨에 허벅지 뒤를 타고 바렐 곡선을 따라 누웠다가 날숨에 분절 상승',
      '바렐과 사다리 사이 프레임 고정 노브가 단단히 잠겼는지 시작 전 확인',
      [
        '아래쪽 발을 사다리 렁 사이에 단단히 걸어 골반 고정 확보',
        '바렐 아크 위에 척추를 늘려 흉추 신전 스트레치까지 연결 가능',
      ],
    ],
    guide: [
      '강사와 한 발을 고정한 뒤 반대 다리를 세우고 두 손으로 다리 뒤를 받쳐요.',
      '손을 번갈아 허벅지 쪽으로 옮기며 등을 차례로 바렐에 기대요.',
      '손을 다시 발목 쪽으로 번갈아 옮기며 등을 둥글게 세워요.',
      '등을 기대며 내쉬고 들이쉰 뒤 상체를 세우며 다시 내쉬어요.',
      '바렐과 사다리 사이의 고정 장치가 잠겼는지 강사와 확인해요. 발이 밀리면 멈춰요.',
      '강사와 한 발을 고정한 뒤 반대 다리 뒤를 번갈아 짚어 봐요.',
      '다리 뒤에서 두 손을 바꾸는 속도와 등이 바렐에 닿는 속도를 맞춰요.',
    ],
  },
  'crawled-barrel-shortbox-roundback': {
    source: [
      'barrel',
      'seated',
      'VDqshKG6ncg',
      '들숨에 골반 후방경사로 바렐 곡선 감싸며 롤백, 날숨에 복부 스쿱 복귀',
      '어지럼증·역류성 식도염 시 과도한 후방 헤드 드롭 지양',
      [
        '바렐 정점보다 살짝 사다리 쪽 우물(Well) 방향에 좌골을 두고 착석',
        '허리가 과신전되기 전까지만 내려가거나 가동성이 허용되면 아크 신전 연결',
      ],
    ],
    guide: [
      '바렐 꼭대기에서 사다리 쪽으로 조금 옮겨 앉고 양발을 가로대에 대요.',
      '두 팔을 앞으로 둔 채 골반부터 기울이며 등을 내려요.',
      '가로대를 발로 누르고 등을 둥글게 유지하며 일어나요.',
      '골반을 뒤로 굴리며 들이쉬고 몸을 세우며 내쉬어요.',
      '기댈 때 고개를 뒤로 떨어뜨리지 않아요. 어지러우면 멈추고 강사에게 알려요.',
      '가로대를 고르게 딛고 골반만 조금 기울여 봐요.',
      '가로대를 계속 누르며 등 곡선을 지켜 올라와요.',
    ],
  },
  'crawled-barrel-side-sit-up': {
    source: [
      'barrel',
      'side-lying',
      'juFmR36HcZg',
      '들숨에 바렐 곡선 위로 측면 신장, 날숨에 갈비뼈와 골반 사이를 조이며 사선 리프트',
      '요추 측면 디스크 통증 시 가동 범위를 중립 사선 정렬까지만 제한',
      [
        '윗발은 앞쪽 위 칸, 아랫발은 뒤쪽 아래 칸에 걸어 측면 일직선 정렬',
        '고개만 먼저 꺾어 올리지 않고 귀·어깨·골반이 한 판처럼 올라오기',
      ],
    ],
    guide: [
      '강사와 발을 받칠 자리를 정해요. 골반 옆을 바렐에 대요.',
      '옆구리를 위로 길게 늘린 뒤 바렐을 따라 기울여요.',
      '머리와 가슴을 함께 들어 처음 기울기로 돌아와요.',
      '옆구리를 늘리며 들이쉬고 위쪽 갈비뼈가 골반에 가까워지며 내쉬어요.',
      '허리가 불편하거나 발이 밀리면 멈추고 강사와 지지 위치를 다시 확인해요.',
      '발과 골반을 받치고 옆으로 조금만 기대요.',
      '머리만 먼저 올라오지 않게 가슴과 함께 들어요.',
    ],
  },
  'crawled-barrel-swan-dive-full': {
    source: [
      'barrel',
      'prone',
      'iHw7XBri28Q',
      '들숨에 무릎을 펴 사다리를 밀며 사선 상승 후 신전, 날숨에 바렐 따라 하강',
      '척추관 협착증·요추 분리증 대상자는 다트(Dart) 범위까지만 수행',
      [
        '치골과 ASIS를 바렐 위에 지지한 상태에서 다리 밀어내는 힘을 정수리까지 전달',
        '허리 한 지점만 접히지 않도록 복부를 등 쪽으로 당긴 긴 아치 만들기',
      ],
    ],
    guide: [
      '강사와 작은 스완부터 익히고 골반과 두 발을 받쳐요.',
      '두 발로 가로대를 밀고 양손과 가슴을 앞으로 길게 뻗으며 일어나요.',
      '가슴을 길게 뻗은 채 곡면을 따라 내려와요.',
      '무릎을 펴며 들이쉬고 바렐에 기대며 내쉬어요.',
      '등을 펴는 데 제한이 있거나 허리가 눌리는 느낌이 들면 시도하지 않아요.',
      '강사와 작은 범위로 가슴 들기를 먼저 익혀요.',
      '가슴을 내리면서도 손끝을 앞쪽으로 멀리 뻗어 봐요.',
    ],
  },
  'crawled-barrel-grasshopper': {
    source: [
      'barrel',
      'prone',
      'pesWut67Ueo',
      '날숨에 두 다리를 사선 위로 길게 뻗어 뒤꿈치 비츠(Beats) 후 절제 하강',
      '요추 과부하 방지를 위해 하복부 수축을 끝까지 유지',
      [
        '상체와 양손은 사다리 또는 프레임을 단단히 잡고 어깨가 앞으로 말리지 않게 고정',
        '무릎만 굽히지 말고 허벅지 앞면이 바렐에서 가볍게 길어지는 느낌 유지',
      ],
    ],
    guide: [
      '강사와 등 펴기와 지지 연습부터 해요. 도움을 받아 엎드려 두 손으로 가로대를 잡아요.',
      '가슴을 앞으로 보내며 두 다리를 길게 들어요.',
      '가로대를 잡은 채 두 다리를 함께 천천히 내려요.',
      '두 다리를 뻗어 올리며 내쉬고 내릴 때도 숨을 이어 가요.',
      '허리를 꺾어 다리를 높이 들지 않아요. 손이 미끄러지거나 골반이 밀리면 멈춰요.',
      '가로대를 잡고 다리를 들기 전에 등 펴기부터 익혀요.',
      '두 다리를 내릴 때 양발 높이가 끝까지 같은지 확인해요.',
    ],
  },
  'crawled-barrel-side-over-opc': {
    source: [
      'barrel',
      'side-lying',
      'lx2cyXqmzvc',
      '들숨에 위쪽 갈비뼈 사이사이에 공기를 채우며 아크 드레이프, 날숨에 복귀',
      '어깨 집힘 시 위쪽 손을 머리 뒤 후두부에 가볍게 얹어 진행',
      [
        '위쪽 팔을 귀 옆으로 길게 뻗어 발끝부터 손끝까지 무지개 곡선 형성',
        '어깨가 앞으로 쏟아지지 않도록 가슴은 정면 유지',
      ],
    ],
    guide: [
      '강사의 도움을 받아 두 발을 걸고 바렐에 옆으로 기대요.',
      '위쪽 팔을 귀 옆으로 뻗으며 바렐 곡선을 따라 옆구리를 늘려요.',
      '가슴은 같은 방향을 보고 옆구리로 몸을 세워요.',
      '위쪽 갈비뼈가 넓어지게 들이쉬고 제자리로 오며 내쉬어요.',
      '어깨가 걸리면 팔을 더 뻗지 말고 강사와 손을 둘 위치를 다시 정해요.',
      '위쪽 팔은 편하게 두고 바렐에 옆으로 기대는 자세부터 익혀요.',
      '팔을 귀 옆으로 길게 뻗되 가슴이 바닥 쪽으로 돌아가지 않게 해요.',
    ],
  },
  'crawled-barrel-fullbody-ladder-flow': {
    source: [
      'barrel',
      'standing',
      '67sQoYOphpM',
      '들숨에 골반 수평 정렬, 날숨에 척추 길게 늘리며 전굴·측굴 스트레치',
      '신장이 작은 회원은 스텝박스 보조 또는 사다리 낮은 칸 활용',
      [
        '올려둔 다리 쪽 골반이 따라 올라가지 않도록 아래로 끌어내려 스퀘어 유지',
        '지지하는 아랫다리 발바닥 삼각 지지점을 무겁게 뿌리내리기',
      ],
    ],
    guide: [
      '강사의 도움을 받아 한쪽 다리를 앞쪽 바렐에 올려요.',
      '바닥을 고르게 딛고 올린 다리 쪽으로 몸을 조금 기울여요.',
      '바닥을 딛는 발로 몸을 받치며 상체를 세워요.',
      '몸을 세워 들이쉬고 길게 내쉬며 다리 쪽으로 기울여요.',
      '균형이 흔들리면 멈춰요. 가로대 위치와 발을 받칠 높이는 강사와 먼저 확인해요.',
      '강사와 발을 받칠 높이를 맞추고 서서 균형부터 잡아요.',
      '두 골반이 정면을 향한 채 상체를 기울였다 세워요.',
    ],
  },
  'crawled-barrel-arc-thoracic-opener': {
    source: [
      'barrel',
      'supine',
      'y9rOXGu86bc',
      '들숨에 흉곽 전면 확장 및 암 서클, 날숨에 갈비뼈 모으며 컬업 연결',
      '목이 과신전되어 불편한 경우 머리 아래 작은 타월 받치기',
      [
        '견갑 하각이 아크 정점에 오도록 누워 허리가 과하게 뜨지 않게 골반 안정',
        '굽은 등·거북목 회원의 본운동 전 호흡 워밍업으로 최적',
      ],
    ],
    guide: [
      '등을 받칠 위치를 강사와 정하고 두 발을 바닥에 둔 채 팔을 가슴 위로 들어요.',
      '팔을 머리 쪽으로 보내며 옆 갈비뼈가 넓어지는지 느껴요.',
      '발을 딛고 등은 받친 채 두 팔을 다시 가슴 위로 가져와요.',
      '팔을 넘기며 들이쉬고 가슴 위로 가져오며 내쉬어요.',
      '목을 뒤로 꺾지 않아요. 머리가 편히 받쳐지는지 먼저 확인해요.',
      '두 발을 바닥에 둔 채 팔은 가슴 위에 놓고 숨을 쉬어요.',
      '팔이 귀 쪽으로 멀어져도 양발이 바닥에 닿아 있는지 봐요.',
    ],
  },
};

const studioObservationOnly = new Set([
  'ex-kr-reformer-02',
  'crawled-reformer-short-spine-massage',
  'crawled-reformer-tendon-stretch',
  'crawled-reformer-snake-twist',
  'crawled-reformer-russian-splits',
]);

function studioClassText<T extends PilatesExercise>(
  seed: T,
  reviewed: T,
  root: string,
  suffix?: string,
): T {
  const { source: archived, guide } = studioClasses[root];
  const [apparatus, position, videoId, breathPattern, precautions, cues, stages] = archived;
  const videoMatches =
    seed.youtube.videoId === videoId ||
    (root === 'crawled-mat-single-leg-kick' && !suffix && !seed.youtube.videoId && seed.isCustom);
  if (!videoMatches || seed.apparatus !== apparatus || seed.bodyPosition !== position)
    return reviewed;
  const external = root.startsWith('crawled-');
  if (seed.requiredEquipment?.join('|') !== (external ? apparatus : undefined)) return reviewed;
  const [start, move, back, breath, caution, easy, hard] = guide;
  const originalStages: ExerciseLayers = stages
    ? { easy: stages[0], standard: stages[1], hard: stages[2] }
    : {
        easy: '가동 범위를 줄이거나 보조 지지(핸들·스트랩·무릎 굴곡)로 안전하게 시작하세요.',
        standard: cues[0],
        hard: '정점 홀드 카운트를 늘리거나 한 손/한 다리 협응 변형은 강사가 숙련도 확인 후 적용하세요.',
      };
  const text: PilatesExercise = {
    ...seed,
    cues: [...cues],
    breathPattern,
    precautions,
    layers: originalStages,
  };
  const title = registrationTitles[root] ?? originals[root][1] ?? originals[root][0];
  const guideNotes: PlanningText = [
    title,
    start,
    move,
    back,
    breath,
    caution,
    easy ?? line(originalStages.easy),
    hard ?? line(originalStages.hard),
  ];
  const observe = studioObservationOnly.has(root);
  const result = exercisePlanText(seed, reviewed, text, guideNotes, suffix, observe);
  // Preserve the separate progressions for multi-part classes. The cues
  // here describe only the section that can actually be seen.
  return !external && !suffix && !observe ? { ...result, layers: reviewed.layers } : result;
}

// These catalog seeds have no runtime imports. Compare individual source slots
// without importing the lesson renderer or reusing a user's edited instructions.
const worldSources = new Map(
  [...WORLD_NEW_ATOMIC_SEEDS, ...WORLD_FUSION_AND_ADVANCED_SEEDS].map((seed) => [
    'world-' + seed.apparatus + '-' + seed.slug,
    seed,
  ]),
);

type SupportedLesson = readonly [
  name: string,
  setup: string,
  movement: string,
  finish: string,
  caution: string,
  breath?: string,
];
const instructorExamples: Readonly<Record<string, SupportedLesson>> = {
  'world-reformer-reformer-overhead': [
    '리포머 오버헤드 · 스트랩 누르기',
    '강사가 머리받침을 평평하게 내리고 팔로 줄을 눌러 보는 모습을 봐요.',
    '팔이 내려갈 때 다리와 골반이 어떤 순서로 올라가는지 살펴요.',
    '두 발이 위로 향한 뒤 등부터 골반까지 차례로 캐리지에 닿아요.',
    '강사 시범만 봐요. 스트랩을 누르며 골반을 머리 쪽으로 넘기는 구간을 혼자 하지 않아요.',
  ],
  'world-reformer-reformer-long-spine-massage': [
    '리포머 롱 스파인 마사지',
    '강사가 평평한 머리받침과 양쪽 발 고리 길이를 확인하는 모습을 봐요.',
    '길게 뻗은 두 다리가 위로 올라간 뒤 벌어져요.',
    '줄이 느슨해지지 않은 채 등부터 차례로 내려오는지 살펴요.',
    '강사 시범만 봐요. 발 고리를 건 채 혼자 골반을 들어 올리지 않아요.',
  ],
  'world-reformer-reformer-corkscrew': [
    '리포머 코크스크류',
    '머리받침을 평평하게 둔 강사 시범에서 양쪽 어깨가 닿은 자리를 봐요.',
    '모은 두 다리가 한쪽 옆으로 내려가는 길을 살펴요.',
    '두 발은 아래를 지나 반대편으로 올라와 가운데서 만나요.',
    '강사 시범만 봐요. 윗등으로 몸을 받친 채 다리를 돌리는 자세를 혼자 따라 하지 않아요.',
  ],
  'world-reformer-longbox-swan-dive': [
    '리포머 롱박스 스완 다이브',
    '강사가 롱박스를 고정하고 두 손으로 풋바를 짚는 모습을 봐요.',
    '팔을 앞으로 뻗을 때 가슴과 두 발의 높이가 어떻게 달라지는지 살펴요.',
    '두 손이 다시 바를 잡고 캐리지의 움직임이 줄어드는 순서를 봐요.',
    '강사 시범만 봐요. 캐리지가 움직이는 동안 풋바를 놓는 동작을 혼자 하지 않아요.',
  ],
  'world-reformer-reformer-arabesque': [
    '리포머 아라베스크 · 한 다리 파이크',
    '강사가 풋바를 고정하고 양발로 캐리지를 미는 준비 자세를 봐요.',
    '한 다리가 뒤로 뻗을 때 반대 발은 캐리지를 밀어요.',
    '두 손은 바에 남고, 딛고 선 발이 캐리지를 천천히 당겨요.',
    '강사 시범만 봐요. 혼자 캐리지 위에서 한 발을 떼고 버티지 않아요.',
  ],
  'world-reformer-reformer-star': [
    '리포머 스타 · 옆으로 몸을 받치고 팔다리 펴기',
    '강사가 두 발을 딛고 옆으로 몸을 받친 자세를 봐요.',
    '아래쪽 옆구리를 들고 캐리지를 밀 때 위쪽 팔과 다리가 펼쳐져요.',
    '팔다리를 모은 뒤 캐리지가 닫힐 때까지 아래쪽 손발로 받치는지 살펴요.',
    '강사 시범만 봐요. 한 손과 한 발로 움직이는 캐리지를 지지하는 자세는 혼자 시도하지 않아요.',
  ],
  'world-cadillac-pushthrough-single-leg-tower': [
    '캐딜락 한 다리 타워와 허벅지 뒤 늘리기',
    '강사가 바의 하단 스프링과 안전장치를 확인하고 두 발을 받치는 모습을 봐요.',
    '한 발은 바를 밀고 반대 다리는 천장 쪽으로 뻗어요.',
    '바를 계속 받친 채 윗등부터 골반까지 테이블에 닿는 순서를 봐요.',
    '강사 시범만 봐요. 한 발로 바를 받치고 골반을 올리는 구간을 혼자 따라 하지 않아요.',
  ],
  'world-cadillac-cadillac-airplane': [
    '캐딜락 레그 스프링 에어플레인',
    '강사가 두 발의 고리와 스프링을 살핀 뒤 양손으로 기둥을 짚는 모습을 봐요.',
    '다리와 골반이 올라가는 동안 양쪽 발의 높이를 살펴요.',
    '두 고리가 같은 길이를 유지한 채 등부터 차례로 닿아요.',
    '강사 시범만 봐요. 스프링에 발을 건 채 골반을 들어 올리는 동작을 혼자 하지 않아요.',
  ],
  'world-chair-chair-crossover-step-up': [
    '운다 체어 · 다리 교차해 옆으로 오르기',
    '강사가 체어 옆에 서서 손잡이와 페달을 확인하는 모습을 봐요.',
    '바깥쪽 발이 반대쪽 다리 앞으로 지나 좌판을 디뎌요.',
    '좌판을 디딘 무릎이 접히며 페달이 천천히 내려와요.',
    '강사 시범만 봐요. 다리를 교차해 높은 좌판에 오르는 동작을 혼자 하지 않아요.',
  ],
  'world-chair-chair-prone-hamstring-curl': [
    '운다 체어 · 엎드려 무릎 굽히기',
    '강사 시범에서 허벅지를 받치는 위치와 페달에 발이 닿는 자리를 봐요.',
    '무릎이 접히며 뒤꿈치가 엉덩이 쪽으로 가까워져요.',
    '무릎이 펴질 때 골반이 따라 들리지 않는지 살펴요.',
    '강사 시범만 봐요. 모델마다 페달 구조가 달라 엎드려 발을 거는 동작을 혼자 하지 않아요.',
  ],
  'world-chair-chair-tendon-stretch': [
    '운다 체어 리버스 파이크 · 뒤로 짚고 골반 들기',
    '강사가 체어를 등지고 좌판에 손을 짚고 페달에 발을 댄 모습을 봐요.',
    '두 팔로 좌판을 누르면 다리를 편 채 골반과 페달이 올라가요.',
    '양발이 페달에 닿은 채 골반과 페달이 함께 내려와요.',
    '강사 시범만 봐요. 체어를 등진 채 페달 위에서 골반을 드는 동작을 혼자 하지 않아요.',
  ],
  'world-barrel-spine-corrector-roll-over': [
    '스파인 코렉터 롤오버 · 등부터 내려오기',
    '강사가 코렉터의 손잡이를 잡고 윗등을 받친 자리를 봐요.',
    '다리가 머리 쪽으로 넘어간 뒤 두 발이 벌어져요.',
    '등과 허리가 곡면을 따라 내려오고 마지막에 골반이 닿아요.',
    '강사 시범만 봐요. 몸을 뒤집어 곡면에 윗등을 대는 자세를 혼자 따라 하지 않아요.',
  ],
  'world-reformer-reformer-control-balance-off': [
    '리포머 컨트롤 밸런스 오프',
    '강사가 머리받침을 평평하게 내리고 윗등으로 몸을 받친 자세를 봐요.',
    '한 발이 천장을 향하는 동안 반대 발이 멀어져요.',
    '두 다리가 가운데를 지나 서로 자리를 바꾸는 구간까지만 봐요.',
    '강사 시범만 봐요. 몸을 뒤집거나 기구 밖으로 내려서는 동작을 혼자 하지 않아요.',
  ],
  'world-reformer-reformer-reverse-elephant': [
    '리포머 리버스 엘리펀트',
    '강사가 기둥 쪽을 향해 손과 발을 디딘 위치를 봐요.',
    '등은 둥근 채로 캐리지만 조금 멀어져요.',
    '캐리지가 돌아올 때 어깨가 손을 지나 앞으로 쏠리지 않는지 살펴요.',
    '강사 시범만 봐요. 캐리지 위에서 기둥을 향해 몸을 기울이는 자세를 혼자 따라 하지 않아요.',
  ],
  'world-cadillac-cadillac-guillotine': [
    '캐딜락 푸시스루 바 타워',
    '강사가 안전장치와 하단 스프링을 확인하고 두 발 앞쪽으로 바를 받치는 모습을 봐요.',
    '발이 바를 위로 밀고 골반이 그 뒤를 따라 올라가요.',
    '두 발 앞쪽이 바에 닿은 채 윗등부터 천천히 내려와요.',
    '강사 시범만 봐요. 안전장치를 걸기 전에는 바에 발을 대지 않아요.',
  ],
  'world-chair-chair-standing-pike-one-arm': [
    '운다 체어 한 손 파이크',
    '강사가 양손을 좌판에 짚고 두 발을 페달에 댄 자세를 봐요.',
    '한 손으로 좌판을 밀자 골반과 페달이 함께 올라가요.',
    '엉덩이가 내려올 때 두 발이 페달에 계속 닿는지 살펴요.',
    '강사 시범만 봐요. 움직이는 페달 위에서 한 손을 떼고 버티는 동작을 혼자 하지 않아요.',
  ],
  'world-chair-chair-star': [
    '운다 체어 스타 · 옆으로 팔다리 펴기',
    '강사가 좌판을 짚고 두 발로 옆으로 버티는 모습을 봐요.',
    '위쪽 팔이 펴지고 위쪽 다리가 옆으로 길어져요.',
    '팔다리가 돌아올 때 아래쪽 발이 끝까지 페달을 받치는지 살펴요.',
    '강사 시범만 봐요. 한 발로 페달을 누르며 옆으로 몸을 드는 동작을 혼자 하지 않아요.',
  ],
  'world-reformer-reformer-balance-control-pushup': [
    '리포머 푸시업과 한 다리 들기',
    '강사가 고정된 풋바에 양손을 짚고 두 발을 캐리지에 댄 모습을 봐요.',
    '캐리지가 멈춘 채 팔꿈치가 뒤로 접히고 가슴이 풋바에 가까워져요.',
    '두 팔이 펴지고 나서 한쪽 다리만 뒤로 뻗어요.',
    '강사 시범만 봐요. 캐리지 위에서 한 발을 뗀 채 팔을 굽히지 않아요.',
  ],
  'world-reformer-reformer-high-bridge': [
    '리포머 풋바 브리지와 한 다리 차기',
    '강사가 머리받침을 평평하게 두고 두 발을 풋바에 올린 모습을 봐요.',
    '골반이 올라가고 한 다리가 천장을 향할 때 캐리지의 위치를 봐요.',
    '들었던 다리가 사선으로 내려가도 양쪽 골반이 나란한지 살펴요.',
    '강사 시범만 봐요. 한 발로 풋바를 지탱하며 다리를 차는 동작을 혼자 하지 않아요.',
  ],
  'world-reformer-reformer-semicircle-single-leg': [
    '리포머 한 다리 세미서클',
    '강사가 머리받침을 평평하게 놓고 두 발로 풋바를 받친 모습을 봐요.',
    '한쪽 발로 캐리지를 민 뒤 등부터 골반까지 차례로 내려가요.',
    '캐리지가 돌아올 때 등과 골반이 어느 순서로 올라오는지 살펴요.',
    '강사 시범만 봐요. 한 발로 캐리지를 밀며 등을 낮추는 동작을 혼자 하지 않아요.',
  ],
  'world-reformer-reformer-front-splits-hands-free': [
    '리포머 핸즈프리 스플릿 · 앞뒤로 다리 벌리기',
    '강사가 풋바에 손을 짚은 상태에서 앞발과 뒷발의 위치를 봐요.',
    '두 팔이 옆으로 펼쳐지고 캐리지가 뒤로 움직여요.',
    '골반은 정면을 향하고 두 발 사이는 천천히 좁아져요.',
    '강사 시범만 봐요. 앞뒤로 다리를 벌린 채 풋바에서 두 손을 떼는 동작을 혼자 하지 않아요.',
  ],
  'world-reformer-reformer-long-back-stretch-advanced': [
    '리포머 한 다리 롱 백 스트레치',
    '강사가 풋바를 등지고 양손으로 바를 짚은 모습을 봐요.',
    '한 다리는 길게 뻗은 채 팔꿈치가 접히고 골반이 낮아져요.',
    '두 팔이 펴지고 골반이 올라오며 캐리지가 돌아와요.',
    '강사 시범만 봐요. 풋바를 등진 채 한 발로 캐리지를 받치는 동작을 혼자 하지 않아요.',
  ],
  'world-reformer-reformer-overhead-scissors': [
    '리포머 시저스와 자전거 타기',
    '강사가 머리받침을 평평하게 두고 양발에 고리를 건 모습을 봐요.',
    '윗등으로 몸을 받친 채 두 발이 서로 반대 방향으로 움직여요.',
    '다리가 다시 모일 때 양쪽 줄이 느슨해지지 않는지 살펴요.',
    '강사 시범만 봐요. 발에 고리를 건 채 윗등으로 몸을 들어 다리를 교차하지 않아요.',
  ],
  'world-cadillac-cadillac-hanging-back-extension': [
    '캐딜락 퍼지 고리로 행잉 아치',
    '강사가 발목 고리를 살피고 보조자가 몸을 받치는 위치를 봐요.',
    '발목과 양손으로 몸을 받치는 동안 가슴이 어느 쪽으로 열리는지 살펴요.',
    '보조자가 받치는 동안 등과 골반이 테이블로 돌아오는 순서를 봐요.',
    '강사 시범만 봐요. 발목을 고리에 걸고 매달리거나 등을 젖히는 동작을 혼자 하지 않아요.',
  ],
  'world-cadillac-cadillac-spread-eagle-single': [
    '캐딜락 한 다리 스프레드 이글',
    '강사가 기둥을 잡고 두 발을 디딘 위치를 봐요.',
    '한쪽 다리가 뒤로 길어지는 동안 가슴은 앞으로 열려요.',
    '손은 기둥을 잡은 채 등이 둥글게 말리고 다리가 돌아와요.',
    '강사 시범만 봐요. 기둥에 매달려 한 다리를 들어 올리는 동작을 혼자 하지 않아요.',
  ],
  'world-cadillac-cadillac-teaser-top-rollup': [
    '캐딜락 푸시스루 바 티저와 한 다리 내리기',
    '강사가 위쪽 스프링과 안전장치를 확인한 뒤 바를 잡은 모습을 봐요.',
    '바가 올라가며 몸이 브이 자가 된 다음 한 다리만 내려가요.',
    '두 다리가 다시 모이면 팔로 바를 받친 채 등이 차례로 닿아요.',
    '강사 시범만 봐요. 바를 민 채 두 다리를 들어 균형을 잡는 동작을 혼자 하지 않아요.',
  ],
  'world-chair-chair-side-pullup-twist': [
    '운다 체어 사이드 풀업과 회전',
    '강사 시범에서 좌판 위 손바닥 지지와 두 발이 페달에 닿는 자리를 봐요.',
    '두 팔은 나란히 뻗고 골반은 비스듬한 채로 위로 올라가요.',
    '두 발이 페달을 받치며 어깨가 돌아가기 직전까지 골반이 내려와요.',
    '강사 시범만 봐요. 페달을 밟은 채 몸을 옆으로 돌려 들어 올리는 동작을 혼자 하지 않아요.',
  ],
  'world-barrel-barrel-handstand-prep': [
    '래더 바렐 물구나무서기 준비',
    '강사가 바닥을 두 손으로 짚고 두 발로 바렐의 곡면을 짚은 모습을 봐요.',
    '발이 곡면에 닿은 채 골반이 어깨 쪽으로 높아져요.',
    '손과 발이 계속 닿은 채 골반이 내려오는 구간까지만 봐요.',
    '강사 시범만 봐요. 바렐을 디딘 채 물구나무를 서거나 발을 떼지 않아요.',
  ],
  'world-chair-fusion-barre-chair-arabesque-press': [
    '바레 체어 · 페달 밟고 다리 뒤로 뻗기',
    '강사가 손잡이를 잡고 앞발을 디딘 위치와 뒷발에 닿는 페달을 봐요.',
    '뒷발은 페달을 누른 뒤 올라오는 페달을 따라가요.',
    '페달이 제자리에서 멈춘 뒤에야 발이 떨어져 뒤로 뻗어요.',
    '강사 시범만 봐요. 움직이는 페달에서 발을 떼거나 한 발로 균형을 잡는 동작을 혼자 하지 않아요.',
  ],
  'world-reformer-fusion-athletic-reformer-copenhagen': [
    '리포머 코펜하겐 플랭크',
    '강사가 캐리지를 멈춘 채 팔뚝으로 바닥을 받친 자세를 봐요.',
    '위쪽 무릎 안쪽으로 받침을 누르며 골반이 올라가요.',
    '아래쪽 다리와 골반이 먼저 내려가고 위쪽 다리는 나중에 빠져나와요.',
    '강사 시범만 봐요. 캐리지를 고정하지 않고 한쪽 다리로 몸을 들어 올리지 않아요.',
  ],
  'world-chair-fusion-athletic-chair-copenhagen': [
    '운다 체어 코펜하겐 플랭크',
    '강사가 체어의 고정을 살핀 뒤 위쪽 다리를 좌판에 댄 모습을 봐요.',
    '팔뚝은 바닥을, 위쪽 다리는 좌판을 누른 채 골반이 올라가요.',
    '아래쪽 다리가 먼저 바닥에 닿은 뒤 골반이 천천히 내려와요.',
    '강사 시범만 봐요. 체어에 한쪽 다리를 올린 채 몸을 옆으로 드는 동작을 혼자 하지 않아요.',
  ],
};
const instructorStops: Readonly<Record<string, string>> = {
  'world-reformer-reformer-arabesque--var-hold':
    '한 다리가 뒤로 뻗고 캐리지가 멈췄을 때 반대 발이 닿은 자리를 봐요.',
  'world-reformer-reformer-star--var-hold':
    '팔다리를 펼친 뒤 잠시 멈췄을 때 아래쪽 골반의 높이를 봐요.',
  'world-chair-chair-crossover-step-up--var-hold':
    '교차한 발로 일어나 잠시 멈췄을 때 좌판 위 무릎과 아래 페달의 위치를 봐요.',
  'world-chair-chair-standing-pike-one-arm--var-hold':
    '한 손으로 좌판을 밀어 골반을 든 뒤 잠시 멈췄을 때 양발을 봐요.',
  'world-chair-chair-star--var-hold':
    '위쪽 팔다리가 펼쳐진 채 잠시 멈추면 아래쪽 발과 페달이 닿은 자리를 봐요.',
  'world-reformer-reformer-balance-control-pushup--var-hold':
    '캐리지가 멈춘 채 팔꿈치가 접힐 때 가슴과 풋바 사이의 간격을 봐요.',
  'world-reformer-reformer-high-bridge--var-hold':
    '들어 올린 한 다리가 천장을 향해 잠시 멈추면 양쪽 골반의 높이를 봐요.',
  'world-cadillac-cadillac-spread-eagle-single--var-hold':
    '다리를 뒤로 뻗은 채 잠시 멈추면 기둥과 가슴 사이의 간격을 살펴요.',
  'world-cadillac-cadillac-teaser-top-rollup--var-hold':
    '몸이 브이 자가 된 뒤 한 다리가 낮아져 잠시 멈추면 바와 가슴의 높이를 봐요.',
  'world-chair-chair-side-pullup-twist--var-hold':
    '비스듬히 올라간 골반이 잠시 멈추는 동안 어깨와 두 손의 방향을 비교해요.',
  'world-reformer-fusion-athletic-reformer-copenhagen--var-hold':
    '고정된 캐리지에 위쪽 무릎을 대고 골반이 떠서 잠시 멈춘 순간을 봐요.',
  'world-chair-fusion-athletic-chair-copenhagen--var-hold':
    '좌판과 팔뚝으로 골반을 들어 잠시 멈췄을 때 목과 어깨 사이를 봐요.',
};
const instructorPreparations: Readonly<Record<string, SupportedLesson>> = {
  'world-cadillac-cadillac-hanging-back-extension--var-prep': [
    '캐딜락 행잉 준비 · 바닥에서 가슴 열기',
    '강사가 캐딜락 옆 바닥에 두 발로 서서 등을 펴는 시범을 봐요.',
    '고리를 쓰지 않고 가슴뼈만 사선 위로 조금씩 움직이는 모습을 살펴요.',
    '가슴이 골반 위로 돌아올 때 턱이 들리지 않는지 봐요.',
    '강사 시범만 봐요. 발목 고리를 걸거나 매달리는 단계는 없어요.',
    '강사가 두 발을 딛고 가슴을 열 때의 숨을 들어 보세요.',
  ],
  'world-reformer-longbox-swan-dive--var-prep': [
    '리포머 롱박스 스완 준비 · 풋바 짚기',
    '강사가 롱박스를 고정하고 두 손을 풋바에 댄 모습을 봐요.',
    '두 손으로 바를 짚은 채 가슴을 낮게 뻗는 준비까지만 살펴요.',
    '양손이 풋바에 닿은 채 가슴이 다시 낮아져요.',
    '강사 시범만 봐요. 풋바에서 손을 떼는 단계는 없어요.',
    '강사가 두 손을 풋바에 둔 채 가슴을 펴며 들이쉬는지 살펴요.',
  ],
};
// Only these preparations can be practised with an instructor. All other
// variations of an observed parent must retain its observation boundary.
const assistedPreparations: Readonly<Record<string, SupportedLesson>> = {
  'world-reformer-reformer-long-spine-massage--var-prep': [
    '리포머 롱 스파인 준비 · 발 고리 살짝 밀기',
    '강사와 머리받침을 평평하게 놓고 두 발 고리의 길이를 맞춰요.',
    '골반을 캐리지에 둔 채 양발로 고리를 조금 밀어요.',
    '무릎을 접으며 두 고리가 동시에 돌아오게 해요.',
    '강사와 준비 동작만 익혀요. 골반을 캐리지에 두고 두 발만 움직여요.',
  ],
  'world-reformer-reformer-arabesque--var-prep': [
    '리포머 한 다리 파이크 준비 · 양발로 밀기',
    '강사와 풋바를 확인하고 두 손을 짚어요.',
    '뒤꿈치를 나란히 두고 양발로 캐리지를 조금만 밀어요.',
    '양손을 바에 둔 채 두 발로 캐리지를 조용히 닫아요.',
    '강사와 준비 동작만 익혀요. 두 손은 풋바에서, 두 발은 캐리지에서 떼지 않아요.',
  ],
  'world-reformer-reformer-star--var-prep': [
    '리포머 스타 준비 · 양발로 옆구리 들기',
    '강사와 풋바와 스프링을 확인하고 두 발을 캐리지에 둬요.',
    '양발을 댄 채 캐리지를 멈추고 아래쪽 옆구리만 살짝 들어요.',
    '옆구리를 천천히 내리고 강사와 지지 자세를 풀어요.',
    '강사와 준비 동작만 익혀요. 캐리지를 멈추고 두 발로 받쳐요.',
  ],
  'world-chair-chair-prone-hamstring-curl--var-prep': [
    '체어 무릎 굽히기 준비 · 매트에서',
    '체어에서 떨어진 매트에 엎드려 몸을 편하게 받쳐요.',
    '페달에 발을 대지 않고 뒤꿈치를 엉덩이 쪽으로 조금만 당겨요.',
    '골반이 들리기 전에 무릎을 펴고 발을 바닥에 내려요.',
    '강사와 준비 동작만 익혀요. 체어와 거리를 두고 페달 없이 연습해요.',
  ],
  'world-chair-chair-tendon-stretch--var-prep': [
    '체어 리버스 파이크 준비 · 앉아서 좌판 누르기',
    '강사와 페달을 확인한 뒤 체어에 앉아 양발을 페달에 놓고 좌판 앞쪽을 짚어요.',
    '양발로 페달을 받치고 골반을 띄우지 않은 채 좌판을 가볍게 밀어요.',
    '페달이 움직이지 않는 걸 확인하고 손에 실린 무게를 덜어요.',
    '강사와 준비 동작만 익혀요. 페달과 골반은 움직이지 않아요.',
  ],
  'world-cadillac-cadillac-guillotine--var-prep': [
    '캐딜락 타워 준비 · 양발로 바 받치기',
    '강사와 하단 스프링과 안전장치를 확인한 뒤 양발 앞쪽으로 바를 받쳐요.',
    '강사가 바를 받친 채 골반을 테이블에 두고 두 무릎을 조금만 펴요.',
    '양발 앞쪽으로 계속 바를 받치며 무릎을 접어요.',
    '강사와 준비 동작만 익혀요. 강사가 바를 함께 받치고 골반은 테이블에 둬요.',
  ],
  'world-chair-chair-standing-pike-one-arm--var-prep': [
    '체어 한 손 파이크 준비 · 양손으로 지지하기',
    '강사와 페달 스프링을 확인하고 두 손으로 좌판을 짚어요.',
    '두 손을 좌판에 둔 채 양발로 페달을 받치고 엉덩이를 조금만 들어요.',
    '양손이 그대로 받치며 골반과 페달을 천천히 내려요.',
    '강사와 준비 동작만 익혀요. 양손으로 좌판을 끝까지 짚어요.',
  ],
  'world-chair-chair-star--var-prep': [
    '체어 스타 준비 · 두 발과 한 손으로 버티기',
    '강사와 페달 스프링을 확인하고 두 발과 한 손으로 옆으로 몸을 받쳐요.',
    '양발을 페달에 댄 채 아래 손으로 좌판을 밀어 옆구리를 조금 들어요.',
    '두 발로 계속 페달을 받치며 강사와 함께 내려와요.',
    '강사와 준비 동작만 익혀요. 페달에서 발을 떼지 않아요.',
  ],
  'world-reformer-reformer-balance-control-pushup--var-prep': [
    '리포머 푸시업 준비 · 두 발로 받치기',
    '강사와 풋바를 확인하고 양손을 짚어 두 발로 플랭크를 해요.',
    '양발을 어깨받침에 둔 채 캐리지를 멈추고 팔꿈치를 조금만 접어요.',
    '발을 그대로 두고 두 손으로 바를 밀어 몸을 길게 펴요.',
    '강사와 준비 동작만 익혀요. 양발을 어깨받침에 고정해요.',
  ],
  'world-reformer-reformer-high-bridge--var-prep': [
    '리포머 다리 차기 준비 · 두 발 브리지',
    '강사와 머리받침을 평평하게 놓고 풋바를 확인해요.',
    '두 발로 풋바를 받쳐 캐리지를 닫아 두고 골반을 조금만 들어요.',
    '두 발은 그대로 두고 등과 골반을 내려놓아요.',
    '강사와 준비 동작만 익혀요. 캐리지를 멈추고 두 발은 풋바에 둬요.',
  ],
  'world-reformer-reformer-front-splits-hands-free--var-prep': [
    '리포머 핸즈프리 스플릿 준비 · 풋바 짚기',
    '강사와 풋바와 뒷발이 닿는 자리를 먼저 확인해요.',
    '양손을 풋바에 둔 채 뒷발로 캐리지를 조금 밀어요.',
    '손을 떼지 않고 캐리지를 천천히 닫아 처음 위치로 돌아와요.',
    '강사와 준비 동작만 익혀요. 두 손은 풋바에서 떼지 않아요.',
  ],
  'world-reformer-reformer-long-back-stretch-advanced--var-prep': [
    '리포머 롱 백 스트레치 준비 · 양발로 받치기',
    '강사와 풋바를 확인한 뒤 바를 등지고 양손을 짚어요.',
    '두 발을 캐리지에 둔 채 골반을 조금 낮춰요.',
    '양손을 고르게 밀어 처음 높이로 돌아와요.',
    '강사와 준비 동작만 익혀요. 두 발과 두 손으로 계속 받쳐요.',
  ],
  'world-reformer-reformer-overhead-scissors--var-prep': [
    '리포머 시저스 준비 · 누워서 다리 벌리기',
    '강사와 머리받침을 평평하게 놓고 양발에 고리를 걸어요.',
    '골반을 캐리지에 둔 채 두 다리를 앞뒤로 조금만 벌려요.',
    '다리를 가운데에 모아 양쪽 고리의 당김이 비슷한지 살펴요.',
    '강사와 준비 동작만 익혀요. 골반은 캐리지 위에 둬요.',
  ],
  'world-cadillac-cadillac-spread-eagle-single--var-prep': [
    '캐딜락 스프레드 이글 준비 · 두 발 딛고 서기',
    '강사와 기둥이 단단히 고정됐는지 확인하고 바닥에 두 발로 서요.',
    '양손으로 기둥을 잡고 발을 떼지 않은 채 윗가슴을 조금 열어요.',
    '등을 살짝 둥글게 했다가 편하게 세워요.',
    '강사와 준비 동작만 익혀요. 두 발을 땅에 딛고 기둥을 잡아요.',
  ],
  'world-cadillac-cadillac-teaser-top-rollup--var-prep': [
    '캐딜락 티저 준비 · 무릎 모아 윗등 들기',
    '강사와 위쪽 스프링과 안전장치를 확인하고 바를 함께 잡아요.',
    '강사가 바를 받치면 두 무릎을 접어 모은 채 윗등을 조금 들어요.',
    '두 무릎을 나란히 두고 등을 먼저 테이블로 내려놓아요.',
    '강사와 준비 동작만 익혀요. 강사가 바를 함께 받쳐요. 다리를 펴거나 벌리지 않아요.',
  ],
  'world-chair-chair-side-pullup-twist--var-prep': [
    '체어 사이드 풀업 준비 · 정면에서 골반 들기',
    '강사와 페달 스프링을 확인하고 좌판에 짚은 양쪽 손바닥 지지가 고른지 살펴요.',
    '두 발을 정면에 둔 채 좌판을 양손으로 눌러 골반을 조금만 들어요.',
    '어깨와 골반을 나란히 두고 페달을 천천히 내려요.',
    '강사와 준비 동작만 익혀요. 두 발을 나란히 놓고 몸통은 돌리지 않아요.',
  ],
  'world-reformer-fusion-athletic-reformer-copenhagen--var-prep': [
    '리포머 코펜하겐 준비 · 무릎 받쳐 옆으로 들기',
    '강사와 캐리지가 움직이지 않는지 확인한 뒤 팔뚝을 바닥에 대요.',
    '위쪽 무릎을 받치고 아래 다리는 바닥에 둔 채 골반만 살짝 들어요.',
    '골반을 바닥에 대고 나서 위쪽 무릎을 내려요.',
    '강사와 준비 동작만 익혀요. 캐리지를 멈추고 아래 다리는 바닥에 둬요.',
  ],
  'world-chair-fusion-athletic-chair-copenhagen--var-prep': [
    '체어 코펜하겐 준비 · 무릎을 좌판에 올리기',
    '강사와 체어가 밀리지 않는지 살핀 뒤 옆으로 누워 팔뚝을 바닥에 대요.',
    '위쪽 무릎을 좌판에 대고 아래 다리는 바닥에 남긴 채 골반만 조금 들어요.',
    '아래 다리로 받치며 골반을 내려놓고 좌판에서 무릎을 거둬요.',
    '강사와 준비 동작만 익혀요. 체어가 밀리지 않는지 살피고 아래 다리는 바닥에 둬요.',
  ],
};

const pushThroughLessons: Readonly<Record<string, SupportedLesson>> = {
  'world-cadillac-pushthrough-seated-forward': [
    '캐딜락 앉아서 푸시스루 바 밀기',
    '강사가 상단 스프링과 안전장치를 확인하면 기둥에 두 발을 대고 양손으로 바를 감싸요.',
    '골반을 뒤로 굴리고 등을 둥글게 말며 바를 천천히 밀어요.',
    '바를 놓지 않고 허리부터 차례로 세워요.',
    '바가 돌아올 때 손이 딸려가지 않게 강사가 함께 받쳐요.',
  ],
  'world-cadillac-pushthrough-cat-stretch': [
    '캐딜락 무릎 꿇고 등 말기',
    '강사가 상단 스프링과 안전장치를 확인하면 무릎을 대고 두 손으로 바를 잡아요.',
    '두 손으로 바를 누르며 등을 차례로 말아요.',
    '바를 계속 잡고 가슴을 앞으로 길게 보내며 등을 펴요.',
    '바가 손에서 미끄러지면 강사에게 바로 알려요.',
  ],
  'world-cadillac-pushthrough-mermaid': [
    '캐딜락 옆으로 앉아 머메이드',
    '강사가 상단 스프링과 안전장치를 확인하고 바를 받치면 옆으로 앉아 가까운 손으로 잡아요.',
    '바를 밀며 반대 팔을 머리 위로 뻗어 옆구리를 늘려요.',
    '바를 잡은 채 몸을 세우고 위쪽 팔을 내려요.',
    '바를 잡은 쪽 어깨가 귀 가까이 올라가지 않게 해요.',
  ],
  'world-cadillac-pushthrough-standing-squat': [
    '캐딜락 푸시스루 바 스쿼트',
    '강사가 상단 스프링과 안전장치를 확인하면 바닥에 두 발을 딛고 양손으로 바를 잡아요.',
    '뒤꿈치를 바닥에 둔 채 바를 조금 누르며 엉덩이를 뒤로 보내요.',
    '무릎과 발끝을 같은 쪽으로 두고 두 발로 바닥을 밀어 일어나요.',
    '바에 매달리지 않아요. 발이 들리면 앉는 깊이를 줄여요.',
  ],
  'world-cadillac-pushthrough-supine-footwork': [
    '캐딜락 누워서 발로 바 밀기',
    '강사가 안전장치와 하단 스프링을 확인하고 바를 받치면 누워서 양발을 대요.',
    '골반이 들리지 않는 범위에서 무릎을 펴고 두 발로 바를 밀어 올려요.',
    '두 발을 바에 붙인 채 천천히 무릎을 굽혀요.',
    '강사가 바를 고정할 때까지 발을 떼지 않아요.',
  ],
  'world-cadillac-pushthrough-parakeet': [
    '캐딜락 푸시스루 바 패러킷',
    '바닥 브리지를 먼저 익혀요. 강사가 상단 스프링과 안전장치를 확인하고 바를 받치면 두 발을 댄 뒤 골반을 들어요.',
    '윗등으로 받치고 골반 높이를 유지하며 두 무릎을 조금 접었다 펴요.',
    '두 발이 계속 바에 닿은 채 강사의 도움을 받아 등부터 내려와요.',
    '목이 눌리거나 발이 밀리면 강사에게 바로 알려요. 한 발씩 떼지 않아요.',
  ],
  'world-cadillac-pushthrough-press-up': [
    '캐딜락 누워서 가슴 앞 바 밀기',
    '강사가 안전장치와 하단 스프링을 확인하고 바를 받치면 등을 대고 누워 두 손으로 잡아요.',
    '등을 테이블에 대고 두 팔을 함께 펴서 가슴 위로 바를 밀어요.',
    '두 팔꿈치를 천천히 접으며 가슴 앞으로 바를 되돌려요.',
    '강사가 바를 받치기 전에는 손을 놓지 않아요.',
  ],
  'world-cadillac-pushthrough-swan-dive': [
    '캐딜락 스완 · 한 팔 옆으로 펴기',
    '양손으로 하는 스완부터 익혀요. 강사가 상단 스프링과 안전장치를 확인하고 바를 직접 받쳐요.',
    '강사가 바를 받치는 동안 가슴을 조금 들고 한 팔만 옆으로 펼쳐요.',
    '양손을 다시 바에 두고 강사의 도움을 받아 가슴을 내려요.',
    '혼자 바에서 손을 떼지 않아요. 몸이 기울면 두 손을 계속 바에 둬요.',
  ],
  'world-cadillac-cadillac-reverse-pushthrough': [
    '캐딜락 바를 등지고 가슴 펴기',
    '강사가 상단 스프링과 안전장치를 확인하고 바를 받치면 바를 등지고 앉아 양손으로 잡아요.',
    '앉은자리를 그대로 두고 두 손을 뒤쪽 위로 보내며 가슴을 펴요.',
    '바와 함께 양손을 낮추며 가슴을 골반 위에 세워요.',
    '어깨 앞쪽이 당기면 팔을 덜 올려요. 강사가 바를 잡기 전에는 손을 놓지 않아요.',
  ],
  'world-cadillac-fusion-mobility-cadillac-spinal-wave': [
    '캐딜락 서서 바 밀며 등 말고 펴기',
    '강사가 상단 스프링과 안전장치를 확인하면 기구 앞에 서서 두 손으로 바를 잡아요.',
    '등을 둥글게 말며 바를 앞으로 밀고 가슴을 길게 뻗어요.',
    '두 발로 바닥을 밀고 양손으로 바의 속도를 늦추며 일어나요.',
    '돌아오는 바에 몸이 끌려가지 않도록 강사가 함께 받쳐요.',
  ],
};
const pushThroughChanges: Readonly<
  Record<string, readonly [motion: string, setup?: string, warning?: string]>
> = {
  'world-cadillac-pushthrough-seated-forward--var-miniball': [
    '강사가 바를 받치는 동안 무릎 사이 공을 가볍게 감싼 채 등을 말고 바를 조금 밀어요.',
    '강사가 상단 스프링과 안전장치를 확인해요. 기둥에 발을 대고 무릎 사이에 미니볼을 둔 뒤 양손으로 바를 잡아요.',
    '공이 빠져도 바를 놓지 말고 강사에게 알려요.',
  ],
  'world-cadillac-pushthrough-cat-stretch--var-prep': [
    '강사가 바를 받치면 손목을 길게 두고 등을 약간 말며 바를 조금만 밀어요.',
  ],
  'world-cadillac-pushthrough-standing-squat--var-loopband': [
    '바를 살짝 누르고 엉덩이를 뒤로 보내며 두 무릎과 발끝의 방향을 맞춰요.',
    '강사가 상단 스프링과 안전장치를 확인하면 무릎 위에 고리 밴드를 끼고 바닥에 선 뒤 양손으로 바를 잡아요.',
    '밴드가 말리면 바를 놓지 말고 강사에게 알려요.',
  ],
  'world-cadillac-pushthrough-standing-squat--var-hold': [
    '바를 가볍게 누르고 엉덩이를 뒤로 보낸 뒤 뒤꿈치가 바닥에 닿은 채 잠깐 멈춰요.',
  ],
  'world-cadillac-pushthrough-parakeet--var-hold': [
    '강사가 바를 받치면 무릎을 조금 굽혔다 펴고 골반 높이를 유지하며 잠시 숨 쉬어요.',
  ],
  'world-cadillac-pushthrough-parakeet--var-prep': [
    '강사가 바를 받칠 때 두 발이 미끄러지지 않을 만큼만 무릎을 살짝 굽혔다 펴요.',
  ],
  'world-cadillac-pushthrough-swan-dive--var-prep': [
    '강사가 바를 직접 받칠 때만 가슴을 낮게 들고 한쪽 팔을 옆으로 조금 펴요.',
  ],
  'world-cadillac-cadillac-reverse-pushthrough--var-hold': [
    '강사와 함께 뒤쪽 바를 받친 채 가슴을 열고 어깨가 편한 곳에서 잠깐 멈춰요.',
  ],
  'world-cadillac-cadillac-reverse-pushthrough--var-prep': [
    '강사가 뒤쪽 바를 함께 받치면 양손을 조금만 올리며 가슴을 열어요.',
  ],
};

function supportedLessonText<T extends PilatesExercise>(
  seed: T,
  reviewed: T,
  root: string,
  suffix?: string,
): T {
  const raw = worldSources.get(root);
  if (
    !raw ||
    seed.apparatus !== raw.apparatus ||
    seed.bodyPosition !== raw.bodyPosition ||
    seed.requiredEquipment?.join('|') !== raw.requiredEquipment?.join('|') ||
    (!suffix && seed.nameEn !== raw.nameEn)
  )
    return reviewed;

  const layers = raw.layers ?? {
    easy: introduction(raw.nameKo),
    standard:
      raw.nameKo +
      ' 기본 수행 — ' +
      raw.breathPattern +
      ' 리듬에 맞춰 좌우 균형 있게 8~10회 진행해요.',
    hard:
      raw.nameKo + ' 심화 컨트롤 — 정점 2초 홀드 또는 느린 4박자 복귀로 심부 안정화 자극을 높여요.',
  };
  const expected = originalLines(
    { ...seed, cues: [...raw.cues], layers, breathPattern: raw.breathPattern },
    suffix,
  );
  if (!expected) return reviewed;
  const prep = assistedPreparations[seed.id] ?? instructorPreparations[seed.id];
  const bar = pushThroughLessons[root];
  if (bar && seed.springs !== raw.springs) return reviewed;
  const [title, start, move, finish, warning, breath] = prep ?? bar ?? instructorExamples[root];
  const hold = instructorStops[seed.id];
  const change = pushThroughChanges[seed.id];
  const setup = change?.[1] ?? start;
  const movement = change?.[0] ?? hold ?? move;
  const caution =
    bar && suffix && !change ? '기본 동작만 연습해요. ' + warning : (change?.[2] ?? warning);
  const cues = [setup, movement, finish];
  const nameKo =
    prep || !suffix ? title : title + ' · ' + (hold ? '멈춘 자세 관찰' : suffixes[suffix][1]);
  return {
    ...reviewed,
    nameKo,
    cues: seed.cues.map((value, index) =>
      index < 3 && exactLine(value, expected[index]) ? cues[index] : reviewed.cues[index],
    ),
    layers: {
      easy: exactLine(seed.layers.easy, expected[3]) ? setup : reviewed.layers.easy,
      standard: exactLine(seed.layers.standard, expected[4])
        ? bar
          ? reviewed.breathPattern
          : movement
        : reviewed.layers.standard,
      hard: exactLine(seed.layers.hard, expected[5]) ? finish : reviewed.layers.hard,
    },
    precautions: seed.precautions === raw.precautions ? caution : reviewed.precautions,
    breathPattern:
      breath && seed.breathPattern === raw.breathPattern ? breath : reviewed.breathPattern,
  };
}

function newClassLanguage<T extends PilatesExercise>(seed: T, reviewed: T): T {
  const [root, suffix, ...extra] = seed.id.split('--');
  if (extra.length || !sourceTitle(seed, root, suffix)) return reviewed;
  if (Object.hasOwn(instructorExamples, root) || Object.hasOwn(pushThroughLessons, root))
    return supportedLessonText(seed, reviewed, root, suffix);
  if (Object.hasOwn(studioClasses, root)) return studioClassText(seed, reviewed, root, suffix);
  const recipe = planSources.get(root);
  if (recipe && Object.hasOwn(classNotes, root))
    return exercisePlanText(seed, reviewed, recipe, classNotes[root], suffix);
  if (!Object.hasOwn(registrationTitles, root)) return reviewed;
  // The catalogue ID predates the verified mat source. A pasted title or a
  // different apparatus must never cause a class to be reclassified.
  const matClass = root === 'ex-global-reformer-02';
  const equipment = matClass ? 'mat' : root.split('-')[1];
  if (seed.apparatus !== equipment) return reviewed;
  const nameKo = registrationTitles[root] + (suffix ? ' · ' + suffixes[suffix][1] : '');
  if (!matClass) return { ...reviewed, nameKo };
  if (seed.bodyPosition !== 'supine' || seed.youtube.videoId !== '1WDNTwAUjIw') return reviewed;
  const expected = suffix
    ? originalLines({ ...seed, cues: matOriginalCues }, suffix)
    : matOriginalCues;
  const steps = suffix ? matClassVariations[suffix] : matBaseCues;
  if (!expected || !steps) return reviewed;
  return {
    ...reviewed,
    nameKo,
    cues: seed.cues.map((value, index) =>
      index < 3 && exactLine(value, expected[index]) ? steps[index] : reviewed.cues[index],
    ),
    precautions:
      seed.precautions ===
      '목 긴장이 올라오면 한 손으로 뒤통수를 가볍게 받쳐 경추 정렬을 도와주세요.'
        ? '컬업할 때 머리를 손으로 밀지 않아요. 목이 불편하면 머리를 매트에 내려요.'
        : reviewed.precautions,
  };
}

/**
 * Apply once at registration, after the catalog has chosen and deduplicated
 * variations. Do not run on stored classes, imported backups or saved edits.
 */
// Catalog tags were editorial suggestions. Only an instructor can set a
// personal favorite. Never run this initialization on restored documents.
export function newCatalogEntry<T extends PilatesExercise>(seed: T): T {
  const reviewed = reviewedStudioLanguage(seed);
  return reviewed.favoriteTag === 'none' ? reviewed : { ...reviewed, favoriteTag: 'none' };
}

export function reviewedStudioLanguage<T extends PilatesExercise>(exercise: T): T {
  if (exercise.review || ('sourceOrigin' in exercise && exercise.sourceOrigin === 'human-created'))
    return exercise;
  return newClassLanguage(exercise, reviewLegacyLanguage(exercise));
}

// Match the original instruction as well as its exercise and position.
// Preparations can have a different support from the full demonstration.
type WorldBreath = readonly [
  position: PilatesExercise['bodyPosition'],
  original: string,
  spoken: string,
];
const movementBreaths: Readonly<Record<string, WorldBreath>> = {
  'world-mat-roll-over': [
    'supine',
    '내쉬며 다리를 머리 위로 넘기고, 들이마시며 발을 벌린 뒤 내쉬며 분절해 내려오기',
    '내쉬며 골반을 말아 올려요. 들이쉬며 두 발을 벌리고 내쉬며 등부터 내려요.',
  ],
  'world-mat-criss-cross': [
    'supine',
    '내쉬며 겨드랑이를 반대쪽 무릎 방향으로 회전하고, 들이마시며 중앙을 지나 전환',
    '가슴을 반대쪽 무릎으로 돌리며 내쉬고 정면을 지나며 들이쉬어요.',
  ],
  'world-mat-single-straight-leg-stretch': [
    'supine',
    '짧게 두 번 내쉬며 다리를 당기고(스니프-스니프), 들이마시며 공중에서 교차',
    '다리를 가까이 당기며 두 번 짧게 내쉬고 다리를 바꾸며 들이쉬어요.',
  ],
  'world-mat-double-straight-leg-stretch': [
    'supine',
    '들이마시며 양다리를 사선으로 내리고, 내쉬며 복부 힘으로 천장으로 끌어올리기',
    '두 다리를 나란히 내리며 들이쉬고 위로 되돌리며 내쉬어요.',
  ],
  'world-mat-swan-dive': [
    'prone',
    '들이마시며 가슴을 열어 신전하고, 내쉬며 아크 모양을 유지한 채 부드럽게 록킹',
    '가슴을 펴며 들이쉬고 몸을 앞쪽으로 기울이며 내쉬어요.',
  ],
  'world-mat-shoulder-bridge-classic': [
    'supine',
    '들이마시며 다리를 위로 차올리고, 내쉬며 발끝을 길게 뻗어 사선으로 내리기',
    '한 다리를 들며 들이쉬고 길게 뻗어 사선으로 내리며 내쉬어요.',
  ],
  'world-mat-spine-twist-classic': [
    'seated',
    '내쉬며 두 번 리듬감 있게 흉추를 회전하고, 들이마시며 키가 커지며 정면 복귀',
    '가슴을 돌리며 숨을 두 번 나눠 내쉬고 정면으로 돌아오며 들이쉬어요.',
  ],
  'world-mat-side-kick-bicycle': [
    'side-lying',
    '들이마시며 다리를 앞으로 뻗고 무릎을 접어 뒤로 보내며 내쉬기',
    '다리를 앞으로 뻗으며 들이쉬고 무릎을 접어 뒤로 보내며 내쉬어요.',
  ],
  'world-mat-side-kick-ronde-de-jambe': [
    'side-lying',
    '들이마시며 앞·위로 큰 반원을 그리고, 내쉬며 뒤·아래로 닫아내기',
    '앞에서 위로 반원을 그리며 들이쉬고 뒤에서 아래로 내쉬어요.',
  ],
  'world-mat-side-kick-inner-thigh-lift': [
    'side-lying',
    '내쉬며 아래쪽 다리를 안쪽 허벅지 힘으로 끌어올리고, 들이마시며 천천히 내리기',
    '아래쪽 다리를 들며 내쉬고 천천히 내리며 들이쉬어요.',
  ],
  'world-mat-side-kick-beats': [
    'side-lying',
    '들이마시며 양다리를 띄우고, 내쉬며 리듬감 있게 뒤꿈치를 4회 교차 터치',
    '양다리를 띄우며 들이쉬고 뒤꿈치를 엇갈려 맞대며 내쉬어요.',
  ],
  'world-mat-teaser-two': [
    'seated',
    'V자 밸런스를 고정하고 들이마시며 다리를 내린 뒤, 내쉬며 복부로 끌어올리기',
    '가슴 높이는 그대로 두세요. 두 다리를 내리며 들이쉬고 올리며 내쉬어요.',
  ],
  'world-mat-teaser-three': [
    'supine',
    '들이마시며 상·하체를 동시에 V자로 끌어올리고, 내쉬며 천천히 매트로 분절 복귀',
    '가슴과 다리를 함께 들며 들이쉬고 매트에 등을 내리며 내쉬어요.',
  ],
  'world-mat-crab': [
    'seated',
    '들이마시며 뒤로 굴러 공중에서 발목을 교차하고, 내쉬며 앞으로 굴러 균형 유지',
    '발목을 바꿔 교차할 때 숨을 들이쉬고 균형을 되찾으며 내쉬어요.',
  ],
  'world-mat-star-side-plank': [
    'side-lying',
    '내쉬며 골반과 위쪽 팔·다리를 별 모양으로 열고, 들이마시며 정렬 유지',
    '골반을 들어 위쪽 팔다리를 펼치며 내쉬고 자세를 유지하며 들이쉬어요.',
  ],
  'world-mat-breast-stroke': [
    'prone',
    '들이마시며 양팔을 앞으로 뻗고, 내쉬며 크게 원을 그려 가슴을 들어 신전',
    '두 팔을 앞으로 뻗으며 들이쉬고 양옆으로 돌려 가슴을 들며 내쉬어요.',
  ],
  'world-mat-shell-stretch': [
    'kneeling',
    '코로 깊게 마시며 등 뒤 갈비뼈를 부풀리고, 길게 내쉬며 어깨 긴장 풀기',
    '등 쪽 갈비뼈가 넓어지게 들이쉬고 길게 내쉬며 어깨 힘을 빼요.',
  ],
  'world-mat-cat-cow-articulation': [
    'quadruped',
    '내쉬며 꼬리뼈부터 말아 캣 커브를 만들고, 들이마시며 흉골을 앞으로 열어 카우 신전',
    '꼬리뼈부터 등을 말며 내쉬고 가슴을 앞으로 펴며 들이쉬어요.',
  ],
  'world-mat-dead-bug-core': [
    'supine',
    '내쉬며 반대쪽 팔·다리를 길게 뻗고, 들이마시며 테이블탑으로 복귀',
    '반대쪽 팔과 다리를 길게 뻗으며 내쉬고 접어 오며 들이쉬어요.',
  ],
  'world-mat-toe-taps': [
    'supine',
    '내쉬며 고관절에서 한 발끝을 바닥 가까이 내리고, 들이마시며 테이블탑 복귀',
    '한쪽 발끝을 바닥 가까이 내리며 내쉬고 무릎을 되돌리며 들이쉬어요.',
  ],
  'world-mat-oblique-chest-lift': [
    'supine',
    '내쉬며 상체를 들어 올린 뒤 반대쪽 갈비뼈 방향으로 회전하고 들이마시며 중앙 복귀',
    '등 위쪽을 들어 가슴을 돌리며 내쉬고 정면으로 돌아오며 들이쉬어요.',
  ],
  'world-mat-prone-dart': [
    'prone',
    '들이마시며 쇄골을 열고 손끝을 발쪽으로 뻗어 가슴 들기, 내쉬며 천천히 내려오기',
    '손끝을 발 쪽으로 뻗어 가슴을 들며 들이쉬고 낮추며 내쉬어요.',
  ],
  'world-mat-prone-heel-beats': [
    'prone',
    '들이마시며 4박자, 내쉬며 4박자로 양뒤꿈치를 경쾌하게 맞부딪히기',
    '뒤꿈치를 가볍게 맞대는 동안 들숨과 날숨을 같은 길이로 이어 가요.',
  ],
  'world-mat-inverted-v-pike': [
    'prone',
    '내쉬며 꼬리뼈를 천장으로 끌어올려 V자를 만들고, 들이마시며 플랭크로 복귀',
    '골반을 높이 들며 내쉬고 플랭크로 돌아오며 들이쉬어요.',
  ],
  'world-mat-side-plank-thread-needle': [
    'side-lying',
    '내쉬며 위쪽 팔을 몸통 아래로 감아 회전하고, 들이마시며 천장으로 길게 열기',
    '팔을 몸 아래로 넣으며 내쉬고 위로 다시 펼치며 들이쉬어요.',
  ],
  'world-mat-bear-hover': [
    'quadruped',
    '내쉬며 양무릎을 바닥에서 3cm 띄워 3초 유지하고, 들이마시며 부드럽게 내려놓기',
    '두 무릎을 살짝 띄우며 내쉬고 매트에 내려놓으며 들이쉬어요.',
  ],
  'world-mat-quadruped-donkey-kick': [
    'quadruped',
    '내쉬며 무릎을 90도 유지한 채 발바닥을 천장으로 밀어 올리고 들이마시며 복귀',
    '무릎을 굽힌 채 발바닥을 위로 보내며 내쉬고 돌아오며 들이쉬어요.',
  ],
  'world-mat-quadruped-fire-hydrant': [
    'quadruped',
    '내쉬며 한쪽 무릎을 옆으로 열고, 들이마시며 골반 흔들림 없이 제자리 복귀',
    '무릎을 옆으로 벌리며 내쉬고 골반이 돌아가지 않게 모으며 들이쉬어요.',
  ],
  'world-mat-standing-pilates-squat': [
    'standing',
    '들이마시며 엉덩이를 뒤로 보내 앉고 양팔 앞으로 뻗기, 내쉬며 발바닥 밀어 일어서기',
    '들이쉬며 앉아 두 팔을 앞으로 뻗고 내쉬며 발로 바닥을 밀어 일어나요.',
  ],
  'world-mat-standing-curtsy-lunge': [
    'standing',
    '들이마시며 뒷다리를 사선 뒤로 보내 앉고, 내쉬며 앞발로 지면을 밀어 상승',
    '뒷다리를 대각선 뒤로 보내며 들이쉬고 앞발로 일어서며 내쉬어요.',
  ],
  'world-mat-standing-pilates-v-calf-raise': [
    'standing',
    '내쉬며 뒤꿈치를 붙인 채 발볼로 높게 올라가고, 들이마시며 저항을 느끼며 하강',
    '뒤꿈치를 모아 들며 내쉬고 천천히 낮추며 들이쉬어요.',
  ],
  'world-mat-seated-mermaid-rotation': [
    'seated',
    '들이마시며 옆구리를 활짝 열고, 내쉬며 가슴을 바닥 쪽으로 부드럽게 회전',
    '옆구리가 넓어지게 들이쉬고 가슴을 바닥 쪽으로 돌리며 내쉬어요.',
  ],
  'world-mat-figure-four-piriformis-stretch': [
    'supine',
    '들이마시며 준비하고, 길게 내쉬며 지지 다리 허벅지 뒤를 부드럽게 당겨 이완',
    '편하게 들이쉰 뒤 허벅지 뒤를 가까이 당기며 길게 내쉬어요.',
  ],
  'world-mat-miniball-thoracic-curl': [
    'supine',
    '들이마시며 미니볼 위로 흉추를 살짝 열고, 내쉬며 갈비뼈를 골반으로 말아 컬업',
    '미니볼에 윗등을 기대며 들이쉬고 가슴을 말아 올리며 내쉬어요.',
  ],
  'world-mat-miniball-sacrum-scissors': [
    'supine',
    '내쉬며 두 다리를 가위처럼 넓게 교차하고, 들이마시며 천장에서 스치듯 전환',
    '가위처럼 다리를 벌리며 내쉬고 두 발이 위에서 스쳐 지나갈 때 들이쉬어요.',
  ],
  'world-mat-miniball-inner-thigh-bridge': [
    'supine',
    '내쉬며 미니볼을 30% 조인 채 꼬리뼈부터 척추를 분절해 들어 올리기',
    '미니볼을 가볍게 받치고 꼬리뼈부터 들어 올리며 내쉬어요.',
  ],
  'world-mat-miniball-prone-swan-press': [
    'prone',
    '들이마시며 양손으로 미니볼을 몸쪽으로 굴려 가슴을 들어 올리고 내쉬며 복귀',
    '공을 몸 쪽으로 굴려 가슴을 들며 들이쉬고 멀리 보내며 내쉬어요.',
  ],
  'world-mat-miniball-seated-c-curve': [
    'seated',
    '내쉬며 꼬리뼈를 말아 미니볼에 기대듯 반쯤 내려가고, 들이마시며 복부 힘으로 복귀',
    '꼬리뼈를 말아 공에 기대며 내쉬고 다시 일어나며 들이쉬어요.',
  ],
  'world-mat-miniball-oblique-twist': [
    'seated',
    'C커브를 유지하고 내쉬며 볼을 든 상체를 옆으로 회전, 들이마시며 중앙 복귀',
    '등을 둥글게 유지한 채 가슴을 돌리며 내쉬고 가운데로 오며 들이쉬어요.',
  ],
  'world-mat-circle-supine-hundred': [
    'supine',
    '5박자 들숨·5박자 날숨에 맞춰 팔을 펌핑하며 써클링에 일정한 내전 압력 유지',
    '링을 가볍게 모은 채 팔을 움직여요. 편한 속도로 다섯 박자씩 들이쉬고 내쉬어 봐요.',
  ],
  'world-mat-circle-chest-press': [
    'seated',
    '내쉬며 손바닥 아래로 링을 지그시 압박하고, 들이마시며 탄성 제어하며 이완',
    '손바닥으로 링을 가볍게 누르며 내쉬고 천천히 풀며 들이쉬어요.',
  ],
  'world-mat-circle-inner-thigh-press': [
    'supine',
    '내쉬며 무릎 안쪽 써클링을 부드럽게 조이고, 들이마시며 탄성을 버티며 풀기',
    '무릎 사이 링을 모으며 내쉬고 천천히 놓아주며 들이쉬어요.',
  ],
  'world-mat-circle-outer-thigh-abduction': [
    'supine',
    '내쉬며 두 다리를 써클링 안쪽에서 바깥으로 밀어내고, 들이마시며 천천히 복귀',
    '링을 안에서 바깥으로 밀며 내쉬고 다시 다리를 모으며 들이쉬어요.',
  ],
  'world-mat-circle-roll-up': [
    'supine',
    '들이마시며 링을 천장으로 올리고, 내쉬며 링을 지그시 누른 채 척추를 말아 올라오기',
    '링을 들어 올리며 들이쉬고 양옆을 누르며 등을 말아 올라올 때 내쉬어요.',
  ],
  'world-mat-circle-teaser': [
    'supine',
    '내쉬며 양손에 쥔 써클링을 발끝 쪽으로 뻗어 V자 밸런스로 부드럽게 상승',
    '링을 발 쪽으로 뻗어 올라오며 내쉬고 균형을 잡은 채 편히 들이쉬어요.',
  ],
  'world-mat-roller-angel-arms': [
    'supine',
    '들이마시며 양팔을 천사 날개처럼 바닥을 스쳐 올리고, 내쉬며 갈비뼈를 닫아 내리기',
    '두 팔을 바닥 가까이 쓸어 올리며 들이쉬고 내리며 내쉬어요.',
  ],
  'world-mat-roller-marching': [
    'supine',
    '내쉬며 한 발을 바닥에서 가볍게 들어 올리고, 들이마시며 흔들림 없이 내려놓기',
    '한 발을 살짝 들며 내쉬고 발바닥이 닿을 때 들이쉬어요.',
  ],
  'world-mat-roller-dead-bug': [
    'supine',
    '내쉬며 반대쪽 팔과 다리를 동시에 뻗어 균형 유지, 들이마시며 중심 복귀',
    '반대쪽 팔과 다리를 함께 뻗으며 내쉬고 중심으로 돌아오며 들이쉬어요.',
  ],
  'world-mat-roller-bridge-rollout': [
    'supine',
    '내쉬며 엉덩이를 들어 올린 채 롤러를 앞뒤로 10cm 굴렸다 당겨오기',
    '골반은 든 채 롤러를 짧게 밀며 내쉬고 당기며 들이쉬어요.',
  ],
  'world-mat-roller-prone-swan': [
    'prone',
    '들이마시며 폼롤러를 몸쪽으로 굴려 가슴을 열고, 내쉬며 길게 늘여 내려오기',
    '롤러를 당겨 가슴을 펴며 들이쉬고 팔을 길게 뻗으며 내쉬어요.',
  ],
  'world-mat-roller-kneeling-rollout': [
    'kneeling',
    '들이마시며 롤러를 앞으로 굴려 몸통을 사선으로 늘이고, 내쉬며 복부로 당겨 복귀',
    '롤러를 앞으로 굴리며 들이쉬고 되돌려 오며 내쉬어요.',
  ],
  'world-mat-bosu-balance-squat': [
    'standing',
    '들이마시며 흔들림을 제어해 앉고, 내쉬며 발바닥 중앙을 눌러 수직 상승',
    '앉을 때 들이쉬고 발바닥으로 바닥을 눌러 일어나며 내쉬어요.',
  ],
  'world-mat-bosu-supine-crunch': [
    'supine',
    '들이마시며 보수 곡선을 따라 등을 열고, 내쉬며 갈비뼈를 골반으로 조여 컬업',
    '등을 둥근 면에 기대며 들이쉬고 갈비뼈를 골반 쪽으로 모으며 내쉬어요.',
  ],
  'world-mat-bosu-side-plank': [
    'side-lying',
    '내쉬며 골반을 들어 일직선 측면 축을 세우고, 고른 호흡으로 20초 유지',
    '골반을 들어 올리며 내쉬어요. 옆으로 몸을 받칠 때도 편히 숨 쉬어요.',
  ],
  'world-mat-bosu-prone-extension': [
    'prone',
    '내쉬며 배꼽을 살짝 끌어올린 채 흉추를 길게 펴고, 들이마시며 돔 위로 감싸 복귀',
    '가슴을 앞으로 길게 뻗으며 내쉬고 둥근 면을 따라 내려오며 들이쉬어요.',
  ],
  'world-mat-theraband-leg-circles': [
    'supine',
    '들이마시며 다리를 안쪽으로 교차해 내리고, 내쉬며 바깥쪽 큰 원을 그려 복귀',
    '다리를 안쪽으로 내리며 들이쉬고 바깥으로 반원을 그리며 내쉬어요.',
  ],
  'world-mat-theraband-assisted-rolldown': [
    'seated',
    '내쉬며 밴드 텐션을 받으며 꼬리뼈부터 말아 내려가고, 들이마시며 멈춘 뒤 내쉬며 복귀',
    '내쉬며 등부터 말아 기울여요. 잠시 들이쉰 뒤 내쉬며 일어나요.',
  ],
  'world-mat-theraband-external-rotation': [
    'seated',
    '내쉬며 팔꿈치를 옆구리에 붙인 채 밴드를 양옆으로 벌리고, 들이마시며 천천히 복귀',
    '팔꿈치를 옆구리에 두고 밴드를 벌리며 내쉬고 되돌리며 들이쉬어요.',
  ],
  'world-mat-loopband-monster-walk': [
    'standing',
    '고른 호흡을 유지하며 엉덩이 바깥 힘으로 옆으로 4보 이동 후 반대 방향 4보 복귀',
    '옆으로 발을 옮기는 동안 걸음에 맞춰 편하게 숨을 이어 가요.',
  ],
  'world-mat-loopband-glute-bridge-abduction': [
    'supine',
    '내쉬며 골반을 들어 올린 정점에서 무릎을 바깥으로 2회 밀어내고 들이마시며 복귀',
    '내쉬며 골반을 들고 두 무릎을 살짝 벌려요. 다시 모으며 들이쉬어요.',
  ],
  'world-mat-toningball-standing-arm-circles': [
    'standing',
    '들이마시며 앞으로 원을 시작하고, 내쉬며 갈비뼈를 닫으며 뒤·아래로 마무리',
    '앞으로 원을 그리기 시작하며 들이쉬고 뒤쪽에서 아래로 내리며 내쉬어요.',
  ],
  'world-mat-toningball-chest-expansion': [
    'kneeling',
    '들이마시며 양팔을 뒤로 당겨 쇄골을 열고 좌우 시선 확인 후 내쉬며 복귀',
    '두 팔을 뒤로 당겨 가슴을 펴며 들이쉬고 돌아오며 내쉬어요.',
  ],
  'world-mat-sliders-mountain-climber': [
    'prone',
    '내쉬며 한 무릎을 가슴 쪽으로 부드럽게 끌어오고, 들이마시며 플랭크로 밀어내기',
    '무릎을 가슴 가까이 당기며 내쉬고 플랭크로 돌아가며 들이쉬어요.',
  ],
  'world-mat-sliders-core-pike': [
    'prone',
    '내쉬며 복부 힘으로 엉덩이를 천장으로 끌어올리고, 들이마시며 플랭크로 길게 복귀',
    '골반을 높이 올리며 내쉬고 길게 펴서 플랭크로 돌아오며 들이쉬어요.',
  ],
  'world-reformer-footwork-toes-parallel': [
    'supine',
    '내쉬며 발볼로 풋바를 밀어 캐리지를 뻗고, 들이마시며 정렬을 지켜 복귀',
    '앞꿈치로 풋바를 밀며 내쉬고 두 무릎을 굽히며 들이쉬어요.',
  ],
  'world-reformer-footwork-arches': [
    'supine',
    '내쉬며 발 아치로 풋바를 감싸 밀어내고, 들이마시며 부드럽게 돌아오기',
    '발바닥 가운데로 풋바를 감싸 밀며 내쉬고 돌아오며 들이쉬어요.',
  ],
  'world-reformer-footwork-heels': [
    'supine',
    '내쉬며 뒤꿈치로 풋바를 밀어 후면 사슬을 깨우고, 들이마시며 제어 복귀',
    '두 뒤꿈치로 풋바를 밀며 내쉬고 천천히 접어 오며 들이쉬어요.',
  ],
  'world-reformer-footwork-pilates-v': [
    'supine',
    '내쉬며 뒤꿈치를 붙인 채 허벅지 안쪽을 지퍼처럼 닫으며 밀어내기',
    '뒤꿈치가 맞닿은 채 두 무릎을 펴며 내쉬고 접으며 들이쉬어요.',
  ],
  'world-reformer-footwork-second-wide': [
    'supine',
    '내쉬며 넓은 스탠스로 풋바를 밀어내고, 들이마시며 무릎 정렬을 지켜 접어오기',
    '발을 넓게 딛고 밀며 내쉬고 무릎을 발끝 방향으로 접으며 들이쉬어요.',
  ],
  'world-reformer-footwork-single-leg': [
    'supine',
    '내쉬며 한 발로 캐리지를 밀어내고, 들이마시며 반대쪽 골반이 흔들리지 않게 복귀',
    '한 발로 밀며 내쉬고 골반을 나란히 두고 돌아오며 들이쉬어요.',
  ],
  'world-reformer-footwork-running-prancing': [
    'supine',
    '들이마시며 2회, 내쉬며 2회 부드럽게 뒤꿈치를 번갈아 내려 종아리 신장',
    '뒤꿈치를 번갈아 낮추는 박자에 맞춰 두 번씩 들이쉬고 내쉬어 봐요.',
  ],
  'world-reformer-jumpboard-parallel-jump': [
    'supine',
    '내쉬며 발끝까지 뻗어 부드럽게 점프하고, 들이마시며 발가락→발볼→뒤꿈치 순으로 착지',
    '발끝으로 보드를 밀며 내쉬고 발바닥이 차례로 닿을 때 들이쉬어요.',
  ],
  'world-reformer-jumpboard-pilates-v': [
    'supine',
    '내쉬며 V자 외회전으로 밀어 점프하고, 공중에서 허벅지 안쪽을 모은 뒤 부드럽게 착지',
    '뒤꿈치를 모아 보드를 밀며 내쉬고 두 발로 돌아오며 들이쉬어요.',
  ],
  'world-reformer-jumpboard-single-leg-hop': [
    'supine',
    '내쉬며 한 발로 경쾌하게 도약하고, 들이마시며 발바닥 롤링 착지로 충격 흡수',
    '한 발로 보드를 밀며 내쉬고 같은 발로 착지하며 들이쉬어요.',
  ],
  'world-reformer-jumpboard-wide-frog': [
    'supine',
    '내쉬며 넓게 밀어 점프하고 공중에서 두 다리를 모았다가, 들이마시며 넓게 착지',
    '두 발로 넓게 밀며 내쉬고 발을 다시 벌려 착지하며 들이쉬어요.',
  ],
  'world-reformer-jumpboard-side-lying-jump': [
    'side-lying',
    '내쉬며 위쪽 발로 점프보드를 밀어 도약하고, 들이마시며 무릎 정렬 지켜 착지',
    '위쪽 발로 점프보드를 밀며 내쉬고 무릎을 굽혀 착지하며 들이쉬어요.',
  ],
  'world-reformer-reformer-hundred-classic': [
    'supine',
    '5박자 들숨·5박자 날숨에 맞춰 스트랩을 든 양팔을 100회 리듬감 있게 펌핑',
    '양팔을 짧게 움직이는 박자에 맞춰 들숨과 날숨을 같은 길이로 나눠요.',
  ],
  'world-reformer-reformer-overhead': [
    'supine',
    '내쉬며 스트랩을 누르고 다리를 머리 위로 넘긴 뒤, 들이마시며 수직 신장 후 분절 복귀',
    '강사 시범에서 두 팔을 누르는 순간과 두 다리가 올라갈 때의 호흡을 들어 보세요.',
  ],
  'world-reformer-reformer-long-spine-massage': [
    'supine',
    '내쉬며 두 다리를 길게 뻗어 머리 위로 넘기고, 들이마시며 벌린 뒤 내쉬며 분절 하강',
    '강사가 두 다리를 벌리고 등을 내릴 때 숨을 어떻게 나누는지 살펴요.',
  ],
  'world-reformer-reformer-corkscrew': [
    'supine',
    '들이마시며 다리를 올리고 한쪽 옆으로 감아 내려, 내쉬며 바닥 원호를 그려 복귀',
    '강사가 두 다리를 옆으로 보내고 다시 모아 올릴 때 숨을 어떻게 쉬는지 봐요.',
  ],
  'world-reformer-reformer-tictoc': [
    'supine',
    '들이마시며 테이블탑 양다리를 옆으로 기울이고, 내쉬며 반대쪽 복사근으로 중앙 복귀',
    '두 무릎을 나란히 기울이며 들이쉬고 가운데로 가져오며 내쉬어요.',
  ],
  'world-reformer-shortbox-flat-back': [
    'seated',
    '들이마시며 긴 등을 유지한 채 45도 뒤로 기울이고, 내쉬며 복부 힘으로 수직 복귀',
    '등을 길게 펴고 뒤로 기울이며 들이쉬고 세우며 내쉬어요.',
  ],
  'world-reformer-shortbox-side-to-side': [
    'seated',
    '들이마시며 옆으로 길게 측굴하고, 내쉬며 반대쪽 옆구리 힘으로 중앙 세우기',
    '옆으로 기울일 때 길어지는 옆구리로 들이쉬고 몸을 세우며 내쉬어요.',
  ],
  'world-reformer-shortbox-twist-reach': [
    'seated',
    '들이마시며 흉추를 회전해 사선 뒤로 기울이고, 내쉬며 나선형으로 세워 중앙 복귀',
    '가슴을 돌려 비스듬히 기울이며 들이쉬고 정면으로 돌아오며 내쉬어요.',
  ],
  'world-reformer-shortbox-around-the-world': [
    'seated',
    '들이마시며 라운드 백으로 내려가 옆으로 크게 돌고, 내쉬며 반대쪽을 지나 복귀',
    '등을 둥글게 말아 한쪽으로 기울이며 들이쉬고 반대쪽을 지나며 내쉬어요.',
  ],
  'world-reformer-shortbox-side-situp': [
    'side-lying',
    '들이마시며 박스 바깥으로 길게 내려가고, 내쉬며 위쪽 옆구리 힘으로 끌어올리기',
    '박스 옆으로 기울이며 들이쉬고 위쪽 옆구리로 몸을 세우며 내쉬어요.',
  ],
  'world-reformer-shortbox-swan': [
    'prone',
    '들이마시며 풋바를 밀어 흉추를 길게 신전하고, 내쉬며 복부 지지하며 내려오기',
    '풋바를 밀어 가슴을 앞으로 펴며 들이쉬고 몸을 낮추며 내쉬어요.',
  ],
  'world-reformer-longbox-pulling-straps-plow': [
    'prone',
    '들이마시며 스트랩을 엉덩이 옆으로 길게 당겨 흉추 신전, 내쉬며 천천히 복귀',
    '스트랩을 골반 옆으로 당겨 가슴을 들며 들이쉬고 되돌리며 내쉬어요.',
  ],
  'world-reformer-longbox-pulling-straps-t': [
    'prone',
    '들이마시며 양팔을 T자 수평으로 열어 당기고, 내쉬며 어깨 안정 유지하며 복귀',
    '양팔을 어깨 높이로 벌려 당기며 들이쉬고 줄을 되돌리며 내쉬어요.',
  ],
  'world-reformer-longbox-swan-dive': [
    'prone',
    '들이마시며 풋바를 밀어 아크를 세우고, 내쉬며 팔을 뻗어 다이브 후 복귀',
    '강사가 팔을 뻗을 때 가슴과 발이 움직이는 순서에 맞춰 호흡을 들어 보세요.',
  ],
  'world-reformer-longbox-swimming': [
    'prone',
    '4박자 들숨·4박자 날숨에 맞춰 반대쪽 팔·다리를 경쾌하게 교차 킥',
    '반대쪽 팔과 다리가 번갈아 오르내리는 박자에 맞춰 숨을 고르게 나눠요.',
  ],
  'world-reformer-longbox-double-leg-kick': [
    'prone',
    '내쉬며 뒤꿈치 3회 킥, 들이마시며 스트랩을 뒤로 당겨 가슴과 다리를 길게 신전',
    '뒤꿈치를 당기며 내쉬고 다리를 펴서 가슴을 들며 들이쉬어요.',
  ],
  'world-reformer-longbox-overhead-press': [
    'supine',
    '내쉬며 스트랩을 골반 옆으로 끌어내리고, 들이마시며 천장으로 제어 복귀',
    '스트랩을 골반 옆으로 내리며 내쉬고 두 팔을 올리며 들이쉬어요.',
  ],
  'world-reformer-supine-triceps-press': [
    'supine',
    '내쉬며 팔꿈치를 캐리지에 고정한 채 손목을 펴고, 들이마시며 90도로 제어 복귀',
    '손을 허벅지 쪽으로 보내 팔꿈치를 펴며 내쉬고 접으며 들이쉬어요.',
  ],
  'world-reformer-supine-arm-circles': [
    'supine',
    '내쉬며 스트랩을 골반 옆으로 내리고, 들이마시며 양옆 큰 원을 그려 천장 복귀',
    '두 손을 골반 옆으로 내리며 내쉬고 양옆으로 원을 그리며 들이쉬어요.',
  ],
  'world-reformer-seated-biceps-curl-tower': [
    'seated',
    '내쉬며 팔꿈치 높이를 어깨선에 유지한 채 손목을 당기고, 들이마시며 제어 복귀',
    '팔꿈치를 굽혀 손잡이를 이마 쪽으로 당기며 내쉬고 다시 펴며 들이쉬어요.',
  ],
  'world-reformer-seated-midback-row': [
    'seated',
    '내쉬며 팔꿈치를 뒤로 넓게 당겨 견갑골을 모으고, 들이마시며 천천히 팔 뻗기',
    '팔꿈치를 넓게 뒤로 당기며 내쉬고 양팔을 길게 펴며 들이쉬어요.',
  ],
  'world-reformer-seated-offering': [
    'seated',
    '내쉬며 쟁반을 내밀듯 팔을 앞으로 뻗고, 들이마시며 양옆으로 열었다가 복귀',
    '두 팔을 앞으로 뻗으며 내쉬고 양옆으로 열어 돌아오며 들이쉬어요.',
  ],
  'world-reformer-seated-hug-a-tree': [
    'seated',
    '내쉬며 큰 나무를 안듯 양손끝을 모으고, 들이마시며 쇄골을 넓혀 천천히 열기',
    '양손을 가슴 앞으로 모으며 내쉬고 다시 넓게 벌리며 들이쉬어요.',
  ],
  'world-reformer-seated-salute': [
    'seated',
    '내쉬며 다이아몬드 손 모양을 사선 위로 밀어 펴고, 들이마시며 이마 앞으로 복귀',
    '손을 비스듬히 위로 밀며 내쉬고 이마 앞으로 접어 오며 들이쉬어요.',
  ],
  'world-reformer-seated-draw-a-sword': [
    'seated',
    '내쉬며 칼을 뽑듯 한 팔을 대각선 위로 뻗어 열고, 들이마시며 반대 골반 옆 복귀',
    '손을 대각선 위로 뻗으며 내쉬고 반대쪽 골반 앞으로 가져오며 들이쉬어요.',
  ],
  'world-reformer-kneeling-chest-expansion': [
    'kneeling',
    '들이마시며 스트랩을 허벅지 뒤로 당겨 유지하고 고개 좌우 회전, 내쉬며 복귀',
    '두 팔을 허벅지 뒤쪽으로 당기며 들이쉬고 되돌리며 내쉬어요.',
  ],
  'world-reformer-kneeling-reverse-chest-expansion': [
    'kneeling',
    '내쉬며 풋바를 향해 스트랩을 앞으로 밀어내고, 들이마시며 버티며 복귀',
    '풋바 쪽으로 손을 밀며 내쉬고 두 손을 되돌리며 들이쉬어요.',
  ],
  'world-reformer-kneeling-side-arm-pull': [
    'kneeling',
    '내쉬며 스트랩을 몸통 측면에서 가로질러 당기고, 들이마시며 회전 저항하며 복귀',
    '몸 앞을 가로질러 당기며 내쉬고 가슴을 정면에 두고 돌아오며 들이쉬어요.',
  ],
  'world-reformer-reformer-arabesque': [
    'standing',
    '내쉬며 한 다리를 천장으로 길게 들어 캐리지를 밀고, 들이마시며 복부로 당겨 복귀',
    '강사가 한 다리를 뻗고 반대 발로 캐리지를 밀 때의 호흡을 들어 보세요.',
  ],
  'world-reformer-reformer-star': [
    'side-lying',
    '내쉬며 한 손과 한 발로 지탱해 캐리지를 밀며 위쪽 팔다리를 별 모양으로 펼치기',
    '강사 시범에서 위쪽 팔과 다리를 벌릴 때에도 숨이 이어지는지 살펴요.',
  ],
  'world-reformer-reformer-bear-crawl': [
    'quadruped',
    '내쉬며 무릎을 띄운 채 다리를 길게 밀어내고, 들이마시며 복부로 접어 복귀',
    '무릎을 띄운 채 다리를 밀며 내쉬고 다시 접으며 들이쉬어요.',
  ],
  'world-reformer-reformer-wheelbarrow': [
    'kneeling',
    '들이마시며 어깨 관절만 열어 캐리지를 뒤로 밀고, 내쉬며 광배근·복부로 당겨오기',
    '캐리지를 뒤로 보낼 때 들이쉬고 두 손으로 바를 밀어 돌아오며 내쉬어요.',
  ],
  'world-reformer-reformer-knee-stretch-flat': [
    'kneeling',
    '내쉬며 평평한 등을 고정한 채 고관절로 캐리지를 밀고, 들이마시며 리듬감 있게 복귀',
    '등을 편 채 캐리지를 밀며 내쉬고 무릎을 접어 오며 들이쉬어요.',
  ],
  'world-reformer-reformer-stomach-massage-flat': [
    'seated',
    '내쉬며 곧은 등을 세워 다리를 밀고 뒤꿈치를 내렸다 올린 뒤, 들이마시며 복귀',
    '가슴을 세우고 두 무릎을 펴며 내쉬고 다시 굽히며 들이쉬어요.',
  ],
  'world-reformer-reformer-standing-lunge': [
    'standing',
    '들이마시며 뒷다리로 캐리지를 밀어 깊게 앉고, 내쉬며 앞발 뒤꿈치로 밀어 상승',
    '뒷발로 밀어 앞무릎을 굽히며 들이쉬고 앞발로 일어서며 내쉬어요.',
  ],
  'world-reformer-reformer-reverse-lunge': [
    'standing',
    '들이마시며 캐리지 위 뒷다리를 밀어 앉고, 내쉬며 앞다리 둔근으로 캐리지 끌어오기',
    '뒷다리를 뒤로 보내며 들이쉬고 앞발을 딛고 돌아오며 내쉬어요.',
  ],
  'world-reformer-reformer-skating': [
    'standing',
    '내쉬며 하프 스쿼트 자세로 캐리지 다리를 옆으로 밀고, 들이마시며 천천히 닫아오기',
    '무릎을 굽힌 채 옆으로 밀며 내쉬고 다리를 모으며 들이쉬어요.',
  ],
  'world-reformer-reformer-side-splits-heavy': [
    'standing',
    '내쉬며 양발로 지면과 캐리지를 밀어 다리를 벌리고, 들이마시며 제어하며 모으기',
    '캐리지를 옆으로 밀어 발을 벌리며 내쉬고 모으며 들이쉬어요.',
  ],
  'world-reformer-reformer-side-splits-light': [
    'standing',
    '들이마시며 캐리지가 벌어지는 것을 제어하고, 내쉬며 내전근·코어로 끌어모으기',
    '두 발 사이가 벌어질 때 들이쉬고 천천히 모을 때 내쉬어요.',
  ],
  'world-reformer-reformer-side-lying-circles': [
    'side-lying',
    '들이마시며 앞·위로 반원을 그리고, 내쉬며 뒤·아래로 스트랩을 눌러 원 완성',
    '다리를 앞에서 위로 돌리며 들이쉬고 뒤쪽에서 아래로 내리며 내쉬어요.',
  ],
  'world-reformer-reformer-side-lying-clam': [
    'side-lying',
    '내쉬며 뒤꿈치를 붙인 채 위쪽 무릎을 스트랩 저항을 이겨 열고, 들이마시며 복귀',
    '뒤꿈치를 모아 위쪽 무릎을 열며 내쉬고 천천히 닫으며 들이쉬어요.',
  ],
  'world-reformer-reformer-straps-leg-lowers': [
    'supine',
    '내쉬며 두 다리를 45도로 눌러 내리고, 들이마시며 꼬리뼈 고정한 채 90도 복귀',
    '두 다리를 사선으로 누르며 내쉬고 꼬리뼈를 내려둔 채 올리며 들이쉬어요.',
  ],
  'world-reformer-reformer-straps-peter-pan': [
    'supine',
    '들이마시며 한 다리는 펴고 한 무릎은 접어 열고, 내쉬며 중심을 지나 반대쪽 전환',
    '한 다리를 펴고 다른 무릎을 접으며 들이쉬고 두 다리를 바꾸며 내쉬어요.',
  ],
  'world-reformer-reformer-straps-scissors-beats': [
    'supine',
    '들이마시며 두 다리를 V자로 넓게 열고, 내쉬며 허벅지 안쪽 힘으로 모아 닫기',
    '양다리를 벌릴 때 들이쉬고 두 발을 가까이 모을 때 내쉬어요.',
  ],
  'world-reformer-reformer-kneeling-mermaid': [
    'kneeling',
    '들이마시며 풋바를 밀어 옆구리를 길게 열고, 내쉬며 복사근 힘으로 중심 세우기',
    '풋바를 밀어 옆구리를 늘리며 들이쉬고 몸을 세우며 내쉬어요.',
  ],
  'world-reformer-reformer-eves-lunge-stretch': [
    'standing',
    '들이마시며 캐리지를 뒤로 밀어 고관절 앞면을 열고, 내쉬며 앞무릎 펴 햄스트링 신장',
    '뒷무릎을 뒤로 보내며 들이쉬고 돌아와 앞다리를 펴며 내쉬어요.',
  ],
  'world-cadillac-rollback-single-arm-twist': [
    'seated',
    '내쉬며 C커브로 반쯤 내려가 한 손을 떼어 뒤로 회전, 들이마시며 바 잡고 복귀',
    '강사가 바를 받치면 한 팔을 열어 가슴을 돌리며 내쉬고 돌아오며 들이쉬어요.',
  ],
  'world-cadillac-rollback-chest-opener': [
    'seated',
    '내쉬며 바를 가슴 쪽으로 당겨 견갑골을 모으고, 들이마시며 길게 뻗어 복귀',
    '바를 가슴 가까이 당기며 내쉬고 팔을 길게 뻗으며 들이쉬어요.',
  ],
  'world-cadillac-rollback-supine-lat-press': [
    'supine',
    '내쉬며 바를 허벅지 쪽으로 끌어내리고, 들이마시며 갈비뼈 고정한 채 천장 복귀',
    '바를 허벅지 쪽으로 내리며 내쉬고 위로 돌려보내며 들이쉬어요.',
  ],
  'world-cadillac-rollback-standing-chest-expansion': [
    'standing',
    '들이마시며 바를 허벅지 앞·뒤 라인으로 눌러 당기고 고개 좌우 회전, 내쉬며 복귀',
    '바를 허벅지 쪽으로 당기며 들이쉬고 팔을 되돌리며 내쉬어요.',
  ],
  'world-cadillac-pushthrough-seated-forward': [
    'seated',
    '들이마시며 정수리를 세우고, 내쉬며 바를 밀어 흉추부터 앞으로 길게 분절 굴곡',
    '들이쉬며 등을 세우고 내쉬며 바를 밀어 등 위쪽부터 말아요.',
  ],
  'world-cadillac-pushthrough-cat-stretch': [
    'kneeling',
    '내쉬며 바를 아래로 눌러 둥글게 말아 밀어내고, 들이마시며 흉추를 길게 펴 복귀',
    '바를 아래로 누르며 내쉬고 등을 길게 펴며 들이쉬어요.',
  ],
  'world-cadillac-pushthrough-mermaid': [
    'seated',
    '들이마시며 바를 밀어 옆구리를 길게 열고, 내쉬며 복사근 힘으로 수직 복귀',
    '바를 밀어 옆구리를 늘리며 들이쉬고 제자리로 오며 내쉬어요.',
  ],
  'world-cadillac-pushthrough-standing-squat': [
    'standing',
    '들이마시며 바를 아래로 누르며 깊게 앉고, 내쉬며 발바닥과 둔근으로 일어서기',
    '바를 눌러 앉으며 들이쉬고 양발로 밀어 일어나며 내쉬어요.',
  ],
  'world-cadillac-pushthrough-supine-footwork': [
    'supine',
    '내쉬며 수직으로 바를 천장으로 밀어내고, 들이마시며 정렬을 지켜 무릎 접어오기',
    '두 발로 바를 위로 밀며 내쉬고 무릎을 접어 오며 들이쉬어요.',
  ],
  'world-cadillac-pushthrough-single-leg-tower': [
    'supine',
    '내쉬며 한 발로 바를 밀어 골반을 분절해 들어 올리고, 들이마시며 천천히 착지',
    '강사 시범에서 한 발로 바를 밀고 다른 다리를 위로 뻗을 때의 호흡을 들어 보세요.',
  ],
  'world-cadillac-pushthrough-parakeet': [
    'supine',
    '내쉬며 발끝으로 바를 밀어 엉덩이를 들어 올린 뒤 무릎을 접었다 펴며 제어',
    '골반을 들며 내쉬어요. 강사가 바를 받치는 동안 무릎을 굽혔다 펴며 숨을 이어 가요.',
  ],
  'world-cadillac-pushthrough-press-up': [
    'supine',
    '내쉬며 바를 천장으로 수직 밀어 올리고, 들이마시며 팔꿈치를 90도로 제어 복귀',
    '양팔을 펴서 바를 밀며 내쉬고 팔꿈치를 접으며 들이쉬어요.',
  ],
  'world-cadillac-pushthrough-swan-dive': [
    'prone',
    '들이마시며 바를 위로 밀어 흉추를 길게 세우고, 내쉬며 한 팔씩 뻗어 신전 유지',
    '가슴을 펴며 들이쉬고 강사가 바를 받친 뒤 한 팔을 벌리며 내쉬어요.',
  ],
  'world-cadillac-legsprings-frog': [
    'supine',
    '내쉬며 뒤꿈치를 붙인 채 45도 사선으로 길게 밀어내고, 들이마시며 개구리 자세 복귀',
    '뒤꿈치를 모아 사선으로 밀며 내쉬고 두 무릎을 벌려 접으며 들이쉬어요.',
  ],
  'world-cadillac-legsprings-circles': [
    'supine',
    '내쉬며 두 다리를 아래로 눌러 뻗고, 들이마시며 양옆 큰 원을 그려 천장 복귀',
    '두 다리를 내려 뻗으며 내쉬고 양옆으로 원을 그려 올리며 들이쉬어요.',
  ],
  'world-cadillac-legsprings-walking': [
    'supine',
    '내쉬며 한 다리를 바닥 가까이 길게 누르고, 들이마시며 교차해 걷듯 전환',
    '한 다리를 길게 내리며 내쉬고 걷듯이 다리를 바꾸며 들이쉬어요.',
  ],
  'world-cadillac-legsprings-scissors': [
    'supine',
    '내쉬며 두 다리를 앞뒤로 크게 가위질하고, 들이마시며 중심을 지나 전환',
    '다리를 앞뒤로 벌리며 내쉬고 가운데를 지나며 들이쉬어요.',
  ],
  'world-cadillac-legsprings-prone-hamstring-curl': [
    'prone',
    '내쉬며 뒤꿈치를 엉덩이 쪽으로 당겨 굽히고, 들이마시며 버티며 천천히 펴기',
    '뒤꿈치를 엉덩이 쪽으로 당기며 내쉬고 무릎을 펴며 들이쉬어요.',
  ],
  'world-cadillac-legsprings-side-circles': [
    'side-lying',
    '들이마시며 앞·위로 원을 시작하고, 내쉬며 뒤·아래로 눌러 원 완성',
    '앞에서 위로 원을 그리며 들이쉬고 뒤에서 아래로 누르며 내쉬어요.',
  ],
  'world-cadillac-legsprings-side-clam': [
    'side-lying',
    '내쉬며 뒤꿈치를 붙인 채 위쪽 무릎을 천장으로 열고, 들이마시며 제어 복귀',
    '뒤꿈치를 모은 채 위쪽 무릎을 벌리며 내쉬고 닫으며 들이쉬어요.',
  ],
  'world-cadillac-armsprings-supine-circles': [
    'supine',
    '내쉬며 양팔을 골반 옆으로 내리고, 들이마시며 양옆 큰 원을 그려 복귀',
    '팔을 골반 옆으로 내리며 내쉬고 옆으로 돌려 올리며 들이쉬어요.',
  ],
  'world-cadillac-armsprings-triceps-press': [
    'kneeling',
    '내쉬며 팔꿈치를 옆구리에 고정한 채 팔 뒤쪽을 펴고, 들이마시며 90도 복귀',
    '위팔을 몸 옆에 두고 팔꿈치를 펴며 내쉬고 다시 굽히며 들이쉬어요.',
  ],
  'world-cadillac-armsprings-hug-a-tree': [
    'standing',
    '내쉬며 스플릿 스탠스에서 큰 원을 안듯 팔을 모으고, 들이마시며 천천히 열기',
    '양팔을 둥글게 모으며 내쉬고 천천히 벌리며 들이쉬어요.',
  ],
  'world-cadillac-armsprings-kneeling-rowing': [
    'kneeling',
    '내쉬며 팔꿈치를 뒤로 넓게 당겨 견갑을 모으고, 들이마시며 어깨 고정해 복귀',
    '팔꿈치를 넓게 당기며 내쉬고 손잡이를 제자리로 보내며 들이쉬어요.',
  ],
  'world-cadillac-armsprings-boxing': [
    'standing',
    '내쉬며 한 팔을 앞으로 길게 펀치하며 흉추 회전, 들이마시며 반대 팔 전환',
    '한 팔을 앞으로 뻗어 가슴을 돌리며 내쉬고 팔을 바꾸며 들이쉬어요.',
  ],
  'world-cadillac-armsprings-draw-a-sword': [
    'standing',
    '내쉬며 대각선 위로 팔을 뽑아 올리며 가슴을 열고, 들이마시며 제어 복귀',
    '팔을 대각선 위로 뻗어 가슴을 열며 내쉬고 길게 되돌리며 들이쉬어요.',
  ],
  'world-cadillac-trapeze-breathing': [
    'supine',
    '들이마시며 롤백 바를 눌러 엉덩이를 들어 올리고, 내쉬며 분절해 내려오기',
    '롤백 바를 누르며 들이쉬고 등부터 내려놓으며 내쉬어요.',
  ],
  'world-cadillac-cadillac-airplane': [
    'supine',
    '내쉬며 다리를 천장으로 길게 밀어 척추를 들어 올리고, 들이마시며 분절 하강',
    '강사가 다리와 골반을 들고 등을 내려놓을 때 호흡을 어떻게 나누는지 살펴요.',
  ],
  'world-cadillac-cadillac-ballet-stretches': [
    'standing',
    '들이마시며 척추를 세우고, 내쉬며 올린 다리 방향으로 길게 숙여 후면 이완',
    '들이쉬며 몸을 세우고 내쉬며 올린 다리 쪽으로 조금 숙여요.',
  ],
  'world-cadillac-cadillac-prone-dart': [
    'prone',
    '들이마시며 암 스프링을 허벅지 옆으로 당겨 흉추를 세우고, 내쉬며 복귀',
    '손을 허벅지 옆으로 당겨 가슴을 세우며 들이쉬고 돌아오며 내쉬어요.',
  ],
  'world-cadillac-cadillac-quadruped-hip-extension': [
    'quadruped',
    '내쉬며 발에 건 스프링을 뒤로 길게 밀어 엉덩이 수축, 들이마시며 제어 복귀',
    '발 고리를 뒤로 길게 밀며 내쉬고 다리를 되돌리며 들이쉬어요.',
  ],
  'world-cadillac-cadillac-standing-rolldown': [
    'standing',
    '들이마시며 바를 잡고 서서 준비, 내쉬며 머리부터 말아 내려가 바를 아래로 누르기',
    '바를 잡고 들이쉰 뒤 등 위쪽부터 말아 바를 누르며 내쉬어요.',
  ],
  'world-chair-chair-footwork-toes': [
    'seated',
    '내쉬며 발볼로 페달을 바닥까지 꾹 누르고, 들이마시며 직립 척추 유지하며 복귀',
    '앞꿈치로 페달을 누르며 내쉬고 등을 세운 채 돌아오며 들이쉬어요.',
  ],
  'world-chair-chair-footwork-heels': [
    'seated',
    '내쉬며 뒤꿈치로 페달을 수직 압박하고, 들이마시며 꼬리뼈 고정한 채 상승',
    '뒤꿈치로 페달을 내리며 내쉬고 두 무릎을 함께 굽히며 들이쉬어요.',
  ],
  'world-chair-chair-footwork-pilates-v': [
    'seated',
    '내쉬며 뒤꿈치를 붙인 채 페달을 누르고, 들이마시며 무릎 정렬 유지하며 복귀',
    '뒤꿈치를 모아 누르며 내쉬고 무릎을 발끝 방향으로 접으며 들이쉬어요.',
  ],
  'world-chair-chair-single-leg-pump-seated': [
    'seated',
    '내쉬며 한 발로 페달을 누르고, 들이마시며 반대 다리 높이를 고정한 채 복귀',
    '한 발로 페달을 누르며 내쉬고 다른 다리 높이를 지키며 들이쉬어요.',
  ],
  'world-chair-chair-achilles-stretch': [
    'seated',
    '내쉬며 발목 힘으로 페달을 바닥으로 누르고, 들이마시며 뒤꿈치를 깊게 낮춰 신장',
    '발목을 펴서 앞꿈치로 누르며 내쉬고 뒤꿈치를 낮추며 들이쉬어요.',
  ],
  'world-chair-chair-standing-pump-side': [
    'standing',
    '내쉬며 측면에서 발로 페달을 수직 압박하고, 들이마시며 골반 수평 유지해 복귀',
    '옆에서 한 발로 페달을 누르며 내쉬고 골반 높이를 지켜 돌아오며 들이쉬어요.',
  ],
  'world-chair-chair-backward-step-down': [
    'standing',
    '들이마시며 페달 발을 천천히 눌러 낮추고, 내쉬며 시트 위 발 뒤꿈치로 수직 상승',
    '뒷발로 페달을 내리며 들이쉬고 앞발로 좌판을 밀어 오르며 내쉬어요.',
  ],
  'world-chair-chair-crossover-step-up': [
    'standing',
    '내쉬며 시트 위 발의 엉덩이 바깥 힘으로 수직 상승하고, 들이마시며 천천히 착지',
    '강사가 교차해 올린 발로 일어서고 다시 내려올 때의 숨을 들어 보세요.',
  ],
  'world-chair-chair-side-lying-pedal-press': [
    'side-lying',
    '내쉬며 아래쪽 팔과 측면 코어를 고정한 채 위쪽 발로 페달 압박, 들이마시며 복귀',
    '위쪽 다리를 펴서 페달을 누르며 내쉬고 굽히며 들이쉬어요.',
  ],
  'world-chair-chair-prone-hamstring-curl': [
    'prone',
    '내쉬며 뒤꿈치를 엉덩이 쪽으로 끌어당겨 페달을 들어 올리고, 들이마시며 제어 하강',
    '강사가 허벅지를 받치고 뒤꿈치를 엉덩이 쪽으로 당길 때의 숨을 들어 보세요.',
  ],
  'world-chair-chair-tendon-stretch': [
    'standing',
    '내쉬며 손으로 시트를 밀어 엉덩이를 천장으로 끌어올리고, 들이마시며 제어 하강',
    '강사가 좌판을 눌러 골반을 들어 올릴 때 숨을 어떻게 쉬는지 살펴요.',
  ],
  'world-chair-chair-hamstring-stretch-1': [
    'standing',
    '내쉬며 척추를 말아 내려가 손으로 페달을 누르고, 들이마시며 복부 힘으로 분절 복귀',
    '등을 말아 두 손으로 페달을 누르며 내쉬고 몸을 세우며 들이쉬어요.',
  ],
  'world-chair-chair-side-plank-pedal': [
    'side-lying',
    '내쉬며 한 손으로 페달을 누른 채 몸통을 사선 측면으로 띄우고, 고른 호흡으로 유지',
    '한 손으로 페달을 눌러 골반을 들며 내쉬어요. 위쪽 팔을 뻗어도 호흡은 이어 가요.',
  ],
  'world-chair-chair-kneeling-cat': [
    'kneeling',
    '내쉬며 등을 둥글게 말아 페달을 누르고, 들이마시며 흉추를 길게 펴 올려 복귀',
    '등을 둥글게 말아 페달을 누르며 내쉬고 가슴을 펴며 들이쉬어요.',
  ],
  'world-chair-chair-supine-bridge-pedal': [
    'supine',
    '내쉬며 발로 페달을 누른 상태를 고정하고 골반을 분절해 들어 올리기, 들이마시며 하강',
    '페달은 그대로 둔 채 골반을 말아 들며 내쉬고 차례로 내리며 들이쉬어요.',
  ],
  'world-chair-chair-tricep-sit': [
    'seated',
    '내쉬며 페달을 눌러 팔을 펴고 엉덩이를 시트에서 살짝 띄워 지지, 들이마시며 제어 복귀',
    '팔꿈치를 펴며 내쉬고 다시 뒤로 굽히며 들이쉬어요.',
  ],
  'world-chair-chair-seated-one-arm-press': [
    'seated',
    '내쉬며 한 손으로 페달을 수직 압박하고, 들이마시며 옆구리 길이 유지해 복귀',
    '한 손으로 페달을 누르며 내쉬고 옆구리를 길게 두고 돌아오며 들이쉬어요.',
  ],
  'world-chair-chair-scapular-isolations': [
    'prone',
    '들이마시며 견갑을 부드럽게 열었다가, 내쉬며 팔 편 채 견갑 하강으로 페달 누르기',
    '어깨를 편하게 두고 들이쉰 뒤 두 팔을 편 채 페달을 누르며 내쉬어요.',
  ],
  'world-chair-chair-prone-press-up': [
    'prone',
    '들이마시며 팔꿈치를 좁게 굽혀 내려가고, 내쉬며 페달을 밀어 가슴과 팔 펴기',
    '팔꿈치를 몸 가까이 굽히며 들이쉬고 팔을 펴서 페달을 누르며 내쉬어요.',
  ],
  'world-chair-chair-reverse-swan': [
    'seated',
    '들이마시며 뒤로 손을 짚어 페달을 눌러 가슴을 열고, 내쉬며 복부 힘으로 복귀',
    '등 뒤로 손을 짚어 가슴을 열며 들이쉬고 몸을 세우며 내쉬어요.',
  ],
  'world-chair-chair-side-body-twist': [
    'side-lying',
    '내쉬며 페달을 눌러 몸통을 길게 열고 흉추 회전, 들이마시며 측면 축으로 복귀',
    '아래쪽 손으로 누르며 가슴을 돌릴 때 내쉬고 옆을 보며 들이쉬어요.',
  ],
  'world-chair-chair-standing-mermaid': [
    'standing',
    '들이마시며 페달을 눌러 옆구리를 길게 아크로 열고, 내쉬며 복사근 힘으로 수직 복귀',
    '페달을 눌러 위쪽 옆구리를 늘리며 들이쉬고 몸을 세우며 내쉬어요.',
  ],
  'world-chair-chair-frog-facing-front': [
    'standing',
    '숨을 내쉬며 손으로 좌판을 눌러 올라가고, 들이쉬며 팔꿈치를 굽혀 내려와요.',
    '두 손으로 좌판을 눌러 올라가며 내쉬고 팔꿈치를 굽혀 내려오며 들이쉬어요.',
  ],
  'world-barrel-barrel-shortbox-flat-back': [
    'seated',
    '들이마시며 곧은 등을 45도 뒤로 길게 힌지하고, 내쉬며 복부 힘으로 수직 복귀',
    '등을 편 채 뒤로 기울이며 들이쉬고 다시 일어나며 내쉬어요.',
  ],
  'world-barrel-barrel-shortbox-twist': [
    'seated',
    '들이마시며 흉추를 회전해 사선 뒤로 기울이고, 내쉬며 나선형으로 세워 복귀',
    '가슴을 돌려 뒤쪽으로 기울이며 들이쉬고 중심을 찾아 돌아오며 내쉬어요.',
  ],
  'world-barrel-barrel-shortbox-around-world': [
    'seated',
    '들이마시며 라운드 백에서 옆·뒤로 큰 원을 그리고, 내쉬며 반대쪽을 지나 복귀',
    '등을 말아 옆에서 뒤로 돌리며 들이쉬고 반대편을 지나오며 내쉬어요.',
  ],
  'world-barrel-barrel-layback-stretch': [
    'supine',
    '들이마시며 바렐 아크 위로 등 전체를 펼쳐 열고, 내쉬며 어깨 긴장 완전히 내려놓기',
    '바렐에 등을 기대며 들이쉬고 내쉬면서 어깨를 편히 내려놓아요.',
  ],
  'world-barrel-barrel-prone-swan-prep': [
    'prone',
    '들이마시며 바렐 곡선을 따라 흉추를 수평선까지 길게 펴고, 내쉬며 부드럽게 감싸 복귀',
    '가슴을 앞으로 길게 펴며 들이쉬고 바렐을 따라 돌아오며 내쉬어요.',
  ],
  'world-barrel-barrel-prone-leg-beats': [
    'prone',
    '내쉬며 양다리를 수평선까지 들어 올려 뒤꿈치를 4회 경쾌하게 맞부딪히기',
    '두 다리를 들어 올리며 내쉬어요. 뒤꿈치를 모을 때도 숨을 멈추지 않아요.',
  ],
  'world-barrel-barrel-side-leg-lift': [
    'side-lying',
    '내쉬며 위쪽 다리를 수평 이상 길게 들어 올리고, 들이마시며 제어하며 내리기',
    '위쪽 다리를 길게 들어 올리며 내쉬고 천천히 내리며 들이쉬어요.',
  ],
  'world-barrel-barrel-ballet-stretch-front': [
    'standing',
    '들이마시며 척추를 수직으로 세우고, 내쉬며 올린 다리 위로 길게 숙여 후면 이완',
    '몸을 세워 들이쉬고 바렐에 올린 다리 쪽으로 길게 숙이며 내쉬어요.',
  ],
  'world-barrel-barrel-ballet-stretch-side': [
    'standing',
    '들이마시며 바깥 팔을 천장으로 들고, 내쉬며 올린 다리 방향으로 길게 측굴',
    '바깥 팔을 위로 올리며 들이쉬고 다리 쪽으로 옆구리를 기울이며 내쉬어요.',
  ],
  'world-barrel-barrel-ballet-stretch-back': [
    'standing',
    '들이마시며 뒷발을 바렐에 얹어 앞무릎을 굽히고, 내쉬며 가슴을 열어 고관절 전면 신장',
    '뒷발을 받치고 앞무릎을 굽히며 들이쉬고 가슴을 열며 내쉬어요.',
  ],
  'world-barrel-barrel-teaser': [
    'seated',
    '내쉬며 천골을 바렐 정점에 둔 채 상·하체를 V자로 끌어올리고, 들이마시며 제어 하강',
    '가슴과 두 다리를 함께 들며 내쉬고 천천히 내려오며 들이쉬어요.',
  ],
  'world-barrel-barrel-corkscrew': [
    'supine',
    '들이마시며 양다리를 옆으로 기울여 원을 시작하고, 내쉬며 아래를 지나 반대쪽으로 복귀',
    '양다리를 옆으로 기울이며 들이쉬고 아래를 지나 반대쪽으로 오며 내쉬어요.',
  ],
  'world-barrel-spine-corrector-chest-lift': [
    'supine',
    '들이마시며 아크 위로 흉추를 부드럽게 열고, 내쉬며 갈비뼈를 골반 쪽으로 말아 컬업',
    '바렐에 등 위쪽을 기대며 들이쉬고 가슴을 말아 올리며 내쉬어요.',
  ],
  'world-barrel-spine-corrector-leg-circles': [
    'supine',
    '들이마시며 두 다리를 양옆으로 크게 열고, 내쉬며 아랫배 힘으로 모아 천장 복귀',
    '두 다리를 옆으로 벌리며 들이쉬고 위쪽으로 모으며 내쉬어요.',
  ],
  'world-barrel-spine-corrector-scissors': [
    'supine',
    '내쉬며 두 다리를 앞뒤로 크게 벌려 2회 펄스, 들이마시며 공중에서 부드럽게 교차',
    '두 다리를 앞뒤로 벌리며 내쉬고 발의 위치를 서로 바꾸며 들이쉬어요.',
  ],
  'world-barrel-spine-corrector-bicycle': [
    'supine',
    '고른 호흡을 이어가며 큰 페달을 밟듯 앞방향 6회, 역방향 6회 부드럽게 회전',
    '두 다리를 자전거 타듯 움직여요. 방향을 바꿀 때도 숨을 고르게 이어 가요.',
  ],
  'world-barrel-spine-corrector-helicopter': [
    'supine',
    '들이마시며 앞뒤 시저스로 벌리고, 내쉬며 양옆 프로펠러처럼 크게 돌려 반대쪽 전환',
    '다리를 앞뒤로 벌리며 들이쉬고 옆으로 반원을 그려 바꾸며 내쉬어요.',
  ],
  'world-barrel-spine-corrector-teaser': [
    'supine',
    '내쉬며 아크 곡선에서 상·하체를 V자로 끌어올리고, 들이마시며 천천히 분절 복귀',
    '아크에서 몸과 다리를 함께 들어 올리며 내쉬고 등부터 내리며 들이쉬어요.',
  ],
  'world-barrel-spine-corrector-shoulder-bridge': [
    'supine',
    '내쉬며 발바닥을 눌러 아크 위로 골반을 길게 띄우고, 들이마시며 분절 착지',
    '양발로 바닥을 눌러 골반을 들며 내쉬고 등부터 차례로 내리며 들이쉬어요.',
  ],
  'world-barrel-spine-corrector-side-situp': [
    'side-lying',
    '들이마시며 아크 위로 옆구리를 길게 열고, 내쉬며 위쪽 복사근으로 끌어올리기',
    '옆구리를 아크에 길게 기대며 들이쉬고 위쪽 옆구리로 일어나며 내쉬어요.',
  ],
  'world-barrel-spine-corrector-swan': [
    'prone',
    '들이마시며 아크 곡선에서 가슴을 길게 펴 올리고, 내쉬며 복부 지지하며 복귀',
    '아크에서 가슴을 앞으로 펴며 들이쉬고 처음 높이로 돌아오며 내쉬어요.',
  ],
  'world-barrel-spine-corrector-swimming': [
    'prone',
    '4박자 들숨·4박자 날숨에 맞춰 반대쪽 팔과 다리를 공중에서 경쾌하게 교차',
    '반대쪽 팔과 다리가 바뀌는 박자에 맞춰 들숨과 날숨을 고르게 나눠요.',
  ],
  'world-barrel-spine-corrector-mermaid': [
    'seated',
    '들이마시며 아크 위로 옆구리를 부드럽게 기대 늘이고, 내쉬며 복사근으로 세워 복귀',
    '아크 곡선을 따라 옆으로 기대며 들이쉬고 상체를 세우며 내쉬어요.',
  ],
  'world-barrel-arc-barrel-hundred': [
    'supine',
    '5박자 들숨·5박자 날숨에 맞춰 아크 위에서 팔을 펌핑하며 100카운트 코어 호흡',
    '아크에서 팔을 위아래로 작게 움직이며 들숨과 날숨을 같은 길이로 이어 가요.',
  ],
  'world-barrel-arc-barrel-thoracic-extension': [
    'supine',
    '들이마시며 양팔을 귀 옆으로 넘겨 흉추를 열고, 내쉬며 갈비뼈를 닫아 팔 복귀',
    '양팔을 귀 옆으로 넘기며 들이쉬고 갈비뼈를 모아 팔을 돌려놓으며 내쉬어요.',
  ],
  'world-barrel-barrel-standing-rolldown': [
    'standing',
    '들이마시며 정수리를 세우고, 내쉬며 머리부터 말아 내려가 바렐 곡선에 손 얹기',
    '들이쉬며 몸을 길게 세운 뒤 내쉬며 등을 말아 바렐 위에 손을 대요.',
  ],
  'world-barrel-barrel-chest-opener-kneeling': [
    'kneeling',
    '들이마시며 바렐에 전완을 얹고, 내쉬며 가슴을 바닥 방향으로 부드럽게 낮춰 이완',
    '두 팔뚝을 바렐에 대고 들이쉰 뒤 가슴을 조금 낮추며 내쉬어요.',
  ],
  'world-barrel-spine-corrector-roll-over': [
    'supine',
    '내쉬며 아크 위에서 두 다리를 머리 위로 넘기고, 들이마시며 발 벌린 뒤 분절 착지',
    '강사가 다리를 머리 쪽으로 보내고 발을 벌릴 때 호흡이 어떻게 이어지는지 봐요.',
  ],
  'world-barrel-spine-corrector-grasshopper': [
    'prone',
    '내쉬며 두 다리를 공중으로 길게 띄워 뒤꿈치를 4회 경쾌하게 교차 터치',
    '다리를 길게 들어 올리며 내쉬어요. 뒤꿈치를 벌렸다 모으며 숨을 고르게 쉬어요.',
  ],
  'world-barrel-spine-corrector-side-leg-lift': [
    'side-lying',
    '내쉬며 위쪽 다리를 길게 뻗어 들어 올리고, 들이마시며 작은 원으로 제어 복귀',
    '위쪽 다리를 멀리 뻗으며 내쉬고 작은 원을 그리며 들이쉬어요.',
  ],
  'world-barrel-barrel-side-leg-circles': [
    'side-lying',
    '들이마시며 앞·위로 반원을 그리고, 내쉬며 뒤·아래로 닫아 고관절 360도 제어',
    '발을 앞에서 위로 보내며 들이쉬고 반원을 따라 뒤쪽으로 내리며 내쉬어요.',
  ],
  'world-barrel-barrel-glute-kickback': [
    'standing',
    '내쉬며 바렐에 상체를 기댄 채 한 다리를 뒤로 길게 차올리고, 들이마시며 복귀',
    '바렐에 기대고 한 다리를 뒤로 뻗으며 내쉬고 되돌리며 들이쉬어요.',
  ],
  'world-reformer-reformer-control-balance-off': [
    'supine',
    '내쉬며 한 다리를 천장으로 길게 뻗어 균형 유지, 들이마시며 공중에서 교차',
    '강사가 한 발을 위로 보내고 다른 발을 멀리 뻗을 때의 호흡을 들어 보세요.',
  ],
  'world-reformer-reformer-reverse-elephant': [
    'standing',
    '내쉬며 숄더레스트를 손으로 지지하고 발로 캐리지를 밀었다 복부로 당겨오기',
    '강사가 등을 둥글게 유지한 채 캐리지를 짧게 밀 때 숨을 어떻게 쉬는지 살펴요.',
  ],
  'world-reformer-reformer-curtsy-lunge': [
    'standing',
    '들이마시며 캐리지 뒷다리를 사선 뒤로 밀어 앉고, 내쉬며 바닥 지지 둔근으로 상승',
    '뒷다리를 대각선 뒤로 밀며 들이쉬고 바닥을 딛고 일어서며 내쉬어요.',
  ],
  'world-reformer-reformer-kneeling-hug-a-tree': [
    'kneeling',
    '내쉬며 무릎 선 축을 고정한 채 양손끝을 모으고, 들이마시며 쇄골 넓혀 열기',
    '무릎 위에 골반을 두고 손끝을 모으며 내쉬고 다시 팔을 열며 들이쉬어요.',
  ],
  'world-reformer-reformer-kneeling-salute': [
    'kneeling',
    '내쉬며 이마 앞 다이아몬드 손을 사선 위로 펴고, 들이마시며 갈비뼈 고정해 복귀',
    '이마 앞에 모은 손을 비스듬히 위로 밀며 내쉬고 접어 오며 들이쉬어요.',
  ],
  'world-reformer-reformer-kneeling-spine-twist': [
    'kneeling',
    '내쉬며 스트랩을 가슴 앞에 쥔 채 흉추를 옆으로 회전, 들이마시며 중심 복귀',
    '스트랩을 가슴 앞에 두고 가슴을 돌리며 내쉬고 정면으로 오며 들이쉬어요.',
  ],
  'world-reformer-reformer-supine-lat-pulldown': [
    'supine',
    '내쉬며 스트랩을 골반 옆으로 눌러 내리며 상체 컬업, 들이마시며 부드럽게 복귀',
    '팔을 내려 가슴을 말아 올리며 내쉬고 등을 대며 들이쉬어요.',
  ],
  'world-reformer-reformer-side-plank-press': [
    'side-lying',
    '내쉬며 측면 플랭크를 유지한 채 다리로 캐리지를 밀고, 들이마시며 복사근으로 닫기',
    '옆으로 몸을 받치고 캐리지를 밀며 내쉬고 다리를 당기며 들이쉬어요.',
  ],
  'world-reformer-reformer-hip-flexor-stretch': [
    'kneeling',
    '들이마시며 골반을 낮춰 고관절 앞면을 열고, 내쉬며 앞무릎을 펴 햄스트링 신장',
    '골반을 낮추며 들이쉬고 앞다리를 천천히 펴며 내쉬어요.',
  ],
  'world-reformer-longbox-grasshopper': [
    'prone',
    '내쉬며 양다리를 띄워 뒤꿈치를 4회 경쾌하게 교차하고, 들이마시며 길게 신장',
    '두 다리를 들어 뒤꿈치를 모으며 내쉬고 발끝을 멀리 뻗으며 들이쉬어요.',
  ],
  'world-reformer-longbox-rocking': [
    'prone',
    '들이마시며 발목을 잡아 가슴과 허벅지를 활처럼 열고, 내쉬며 부드럽게 중심 복귀',
    '발등으로 손을 밀어 가슴을 열며 들이쉬고 힘을 풀며 내쉬어요.',
  ],
  'world-cadillac-cadillac-guillotine': [
    'supine',
    '내쉬며 수직 바로 다리를 천장까지 밀어 햄스트링을 늘이고, 들이마시며 분절 하강',
    '강사 시범에서 두 발이 바를 밀고 골반이 따라 올라갈 때의 호흡을 살펴요.',
  ],
  'world-cadillac-cadillac-side-bend-trapeze': [
    'side-lying',
    '들이마시며 다리를 앞으로 뻗고 무릎을 접어 뒤로 밀어내며 내쉬기',
    '다리를 앞으로 길게 뻗으며 들이쉬고 무릎을 접어 뒤로 보내며 내쉬어요.',
  ],
  'world-cadillac-cadillac-kneeling-chest-expansion': [
    'kneeling',
    '들이마시며 암 스프링을 허벅지 뒤로 당겨 고개 좌우 회전, 내쉬며 제어 복귀',
    '두 손을 허벅지 뒤로 당기며 들이쉬고 천천히 돌려보내며 내쉬어요.',
  ],
  'world-cadillac-cadillac-reverse-pushthrough': [
    'seated',
    '들이마시며 바를 뒤·위로 밀어 가슴을 활짝 열고, 내쉬며 척추 중앙 복귀',
    '바를 뒤쪽 위로 밀어 가슴을 펴며 들이쉬고 처음 자리로 오며 내쉬어요.',
  ],
  'world-cadillac-cadillac-armsprings-salute': [
    'seated',
    '내쉬며 이마 앞 손을 사선 위로 길게 밀어 펴고, 들이마시며 제어 복귀',
    '두 손을 이마 앞에서 비스듬히 위로 펴며 내쉬고 굽히며 들이쉬어요.',
  ],
  'world-cadillac-cadillac-prone-legspring-glute-lift': [
    'prone',
    '내쉬며 한 다리를 천장으로 길게 들어 엉덩이 수축, 들이마시며 제어 복귀',
    '한 다리를 위로 길게 들어 올리며 내쉬고 되돌려 놓으며 들이쉬어요.',
  ],
  'world-chair-chair-standing-pump-back': [
    'standing',
    '내쉬며 뒤쪽 발로 페달을 수직 압박하고, 들이마시며 앞다리 중심 고정해 복귀',
    '앞발을 딛고 뒷발로 페달을 누르며 내쉬고 올리며 들이쉬어요.',
  ],
  'world-chair-chair-single-leg-squat': [
    'standing',
    '들이마시며 한 다리로 깊게 앉아 페달을 낮추고, 내쉬며 시트 발 밀어 상승',
    '무릎을 접어 페달을 내리며 들이쉬고 좌판을 딛고 올라서며 내쉬어요.',
  ],
  'world-chair-chair-standing-pike-one-arm': [
    'standing',
    '내쉬며 한 손은 시트, 한 손은 뻗어 엉덩이를 천장으로 끌어올리고 들이마시며 복귀',
    '강사가 한 손으로 좌판을 밀어 골반을 들 때 호흡이 어떻게 이어지는지 봐요.',
  ],
  'world-chair-chair-bear-hover-pedal': [
    'quadruped',
    '내쉬며 페달을 눌러 고정한 채 양무릎을 바닥에서 3cm 띄워 3초 유지 후 복귀',
    '페달 높이를 지키고 무릎을 조금 띄우며 내쉬어요. 내려올 때까지 숨을 이어 가요.',
  ],
  'world-chair-chair-swan-one-arm': [
    'prone',
    '들이마시며 한 손은 페달 지지, 반대 팔은 앞·옆으로 길게 뻗어 흉추 신전 유지',
    '한 손으로 페달을 받치고 다른 팔을 귀 옆으로 뻗으며 들이쉬어요.',
  ],
  'world-chair-chair-star': [
    'side-lying',
    '내쉬며 한 손은 시트, 발은 페달에 두고 위쪽 팔다리를 별 모양으로 펼쳐 균형 유지',
    '강사 시범에서 위쪽 팔과 다리가 벌어질 때도 호흡이 이어지는지 살펴요.',
  ],
  'world-chair-chair-kneeling-one-arm-press': [
    'kneeling',
    '내쉬며 무릎 선 축을 고정하고 한 손으로 페달을 부드럽게 누르기, 들이마시며 복귀',
    '무릎으로 받치고 가까운 손으로 누르며 내쉬고 돌아오며 들이쉬어요.',
  ],
  'world-chair-chair-hamstring-stretch-2': [
    'standing',
    '내쉬며 한 발을 시트에 얹고 페달을 부드럽게 눌러 햄스트링과 등 신장',
    '등을 길게 둔 채 양손으로 페달을 조금 내리며 길게 내쉬어요.',
  ],
  'world-chair-chair-reverse-pike': [
    'seated',
    '내쉬며 페달을 눌러 균형을 잡은 채 두 다리를 45도로 길게 뻗기, 들이마시며 접기',
    '가슴을 세워 다리를 사선으로 뻗으며 내쉬고 무릎을 접으며 들이쉬어요.',
  ],
  'world-mat-fitnessball-bridge-curl': [
    'supine',
    '내쉬며 엉덩이를 띄운 채 짐볼을 발뒤꿈치로 끌어당기고, 들이마시며 길게 밀어내기',
    '골반을 든 채 뒤꿈치로 짐볼을 당기며 내쉬고 다시 밀며 들이쉬어요.',
  ],
  'world-mat-fitnessball-prone-swan': [
    'prone',
    '들이마시며 짐볼 곡선에서 가슴을 수평 이상 부드럽게 세우고, 내쉬며 감싸 복귀',
    '짐볼 위에서 가슴을 들며 들이쉬고 공에 기대며 내쉬어요.',
  ],
  'world-mat-yogablock-seated-posture-twist': [
    'seated',
    '들이마시며 좌골을 세우고, 내쉬며 블록을 가슴 앞에 쥔 채 흉추를 부드럽게 회전',
    '앉은 자세에서 들이쉬고 가슴 앞에 블록을 든 채 몸을 돌리며 내쉬어요.',
  ],
  'world-mat-dumbbell-standing-row-hinge': [
    'standing',
    '내쉬며 팔꿈치를 등 뒤로 당겨 팔 뒤쪽까지 뻗어내고, 들이마시며 천천히 복귀',
    '팔꿈치를 뒤로 당겨 팔을 펴며 내쉬고 돌아오며 들이쉬어요.',
  ],
  'world-reformer-reformer-balance-control-pushup': [
    'prone',
    '들이마시며 캐리지를 고정한 채 팔꿈치를 굽히고, 내쉬며 밀어 올려 한 다리 신전',
    '강사가 캐리지를 멈춘 채 팔꿈치를 굽히고 펼 때의 호흡을 들어 보세요.',
  ],
  'world-reformer-reformer-high-bridge': [
    'supine',
    '내쉬며 한 다리를 천장으로 차올려 캐리지 고정, 들이마시며 길게 사선으로 내리기',
    '강사 시범에서 한 다리를 위로 뻗고 내리는 동안 호흡이 이어지는지 살펴요.',
  ],
  'world-reformer-reformer-semicircle-single-leg': [
    'supine',
    '들이마시며 한 발로 캐리지를 밀어 척추를 낮추고, 내쉬며 분절해 끌어올리기',
    '강사 시범에서 캐리지를 밀고 등을 낮추는 구간의 호흡을 들어 보세요.',
  ],
  'world-reformer-reformer-shortbox-teaser': [
    'seated',
    '내쉬며 천골 위에 균형을 세워 V자 티저를 만들고, 들이마시며 양팔을 귀 옆으로 열기',
    '다리를 뻗어 균형을 잡으며 내쉬고 양팔을 귀 옆으로 들며 들이쉬어요.',
  ],
  'world-reformer-reformer-kneeling-side-splits': [
    'kneeling',
    '들이마시며 무릎을 벌려 캐리지를 열고, 내쉬며 허벅지 안쪽과 복부로 닫아오기',
    '두 무릎이 벌어질 때 들이쉬고 캐리지를 되돌리며 내쉬어요.',
  ],
  'world-reformer-reformer-front-splits-hands-free': [
    'standing',
    '들이마시며 양팔을 옆으로 펼쳐 깊게 스플릿, 내쉬며 내전근·둔근 힘으로 닫아오기',
    '강사가 양팔을 벌리고 캐리지를 움직일 때의 호흡을 들어 보세요.',
  ],
  'world-reformer-reformer-long-back-stretch-advanced': [
    'seated',
    '들이마시며 한 다리를 뻗은 채 엉덩이를 낮추고, 내쉬며 팔과 둔근으로 밀어 올리기',
    '강사가 팔꿈치를 굽혀 골반을 낮추고 다시 밀어 올릴 때의 호흡을 살펴요.',
  ],
  'world-reformer-reformer-overhead-scissors': [
    'supine',
    '내쉬며 스트랩에 발을 걸고 엉덩이를 띄운 채 공중에서 크게 가위질 교차',
    '강사가 윗등으로 받친 채 양발을 엇갈릴 때 호흡이 이어지는지 봐요.',
  ],
  'world-cadillac-cadillac-hanging-back-extension': [
    'standing',
    '들이마시며 퍼지 루프에 발목을 걸고 흉추를 길게 아치로 열어 전신 신전',
    '강사 시범에서 발목과 손으로 몸을 받친 동안에도 숨이 이어지는지 살펴요.',
  ],
  'world-cadillac-cadillac-spread-eagle-single': [
    'standing',
    '들이마시며 한 다리를 뒤로 길게 띄워 가슴을 열고, 내쉬며 복부로 끌어당겨 복귀',
    '강사가 한 다리를 뒤로 뻗으며 가슴을 앞으로 열 때의 호흡을 살펴요.',
  ],
  'world-cadillac-cadillac-teaser-top-rollup': [
    'supine',
    '내쉬며 바를 밀어 V자 티저에 도달하고, 들이마시며 한 다리씩 교대로 낮췄다 올리기',
    '강사가 바를 밀고 한 다리씩 내릴 때 숨을 어떻게 나누는지 살펴요.',
  ],
  'world-chair-chair-one-arm-pushup': [
    'prone',
    '들이마시며 한 팔꿈치를 굽혀 내려가고, 내쉬며 단측 팔·코어 힘으로 페달 밀어내기',
    '받치는 쪽 팔꿈치를 굽히며 들이쉬고 페달을 밀며 내쉬어요.',
  ],
  'world-chair-chair-side-pullup-twist': [
    'standing',
    '내쉬며 골반을 사선 회전한 채 엉덩이를 천장으로 끌어올리고, 들이마시며 제어 하강',
    '강사 시범에서 골반이 사선으로 올라갔다 내려올 때 호흡을 들어 보세요.',
  ],
  'world-chair-chair-mountain-climber-handsfree': [
    'standing',
    '내쉬며 양손을 떼고 시트 발로 수직 상승, 들이마시며 페달 살짝 터치 후 재상승',
    '앞발로 좌판을 눌러 올라서며 내쉬고 페달이 낮아지며 들이쉬어요.',
  ],
  'world-chair-chair-frog-facing-back': [
    'standing',
    '숨을 내쉬며 손으로 좌판을 눌러 올라가고, 들이쉬며 팔꿈치를 굽혀 내려와요.',
    '두 손으로 좌판을 눌러 몸과 페달을 들어 올리며 내쉬고 내려오며 들이쉬어요.',
  ],
  'world-barrel-barrel-layout-extension': [
    'supine',
    '들이마시며 바렐 위에서 머리부터 발끝까지 길게 눕고, 내쉬며 반동 없이 복부로 상승',
    '손끝부터 골반까지 길게 기울이며 들이쉬고 반동 없이 일어나며 내쉬어요.',
  ],
  'world-barrel-barrel-swan-arms-overhead': [
    'prone',
    '들이마시며 양팔을 귀 옆으로 길게 뻗어 흉추 아치를 유지하고, 내쉬며 부드럽게 복귀',
    '가슴을 펴서 양팔을 귀 쪽으로 뻗으며 들이쉬고 팔을 되돌리며 내쉬어요.',
  ],
  'world-barrel-barrel-handstand-prep': [
    'prone',
    '내쉬며 발을 바렐 정점에 얹고 엉덩이를 어깨 위로 세워 파이크 홀드, 들이마시며 복귀',
    '강사가 바렐에 발을 대고 골반을 높이 들 때도 호흡이 이어지는지 살펴요.',
  ],
  'world-reformer-fusion-barre-footbar-plie-pulse': [
    'standing',
    '고른 호흡으로 세컨드 포지션 깊게 앉아 2cm 미세 펄스 16회 리듬 유지',
    '다리를 넓게 벌려 작게 오르내리는 박자에 맞춰 고르게 숨 쉬어요.',
  ],
  'world-reformer-fusion-barre-footbar-releve': [
    'standing',
    '들이마시며 무릎을 다이아몬드로 굽히고, 내쉬며 뒤꿈치를 높게 들어 릴레베 홀드',
    '두 무릎을 발끝 방향으로 굽히며 들이쉬고 뒤꿈치를 들며 내쉬어요.',
  ],
  'world-reformer-fusion-barre-footbar-arabesque': [
    'standing',
    '내쉬며 뒤로 길게 뻗은 다리를 엉덩이 힘으로 끌어올리고, 들이마시며 미세 제어',
    '뒤로 뻗은 다리를 살짝 들며 내쉬고 낮추며 들이쉬어요.',
  ],
  'world-reformer-fusion-barre-footbar-attitude': [
    'standing',
    '내쉬며 무릎을 살짝 굽혀 외회전한 다리를 사선 뒤로 들어 올리고 리듬감 있게 펄스',
    '다리를 대각선 뒤로 들 때 내쉬어요. 작게 오르내려도 숨을 이어 가요.',
  ],
  'world-cadillac-fusion-barre-cadillac-plie-releve': [
    'standing',
    '들이마시며 릴레베 상태에서 깊게 플리에, 내쉬며 허벅지 안쪽 조여 상승',
    '뒤꿈치를 든 채 두 무릎을 굽히며 들이쉬고 펴며 내쉬어요.',
  ],
  'world-cadillac-fusion-barre-cadillac-arabesque-pulse': [
    'standing',
    '내쉬며 뒤로 뻗은 다리를 리듬감 있게 16회 펄스, 들이마시며 길게 신장',
    '뒷다리를 작게 들어 올리며 내쉬고 뒤쪽으로 길게 뻗으며 들이쉬어요.',
  ],
  'world-cadillac-fusion-barre-cadillac-attitude-passe': [
    'standing',
    '들이마시며 발끝을 무릎 옆 파세로 끌어올리고, 내쉬며 뒤로 애티튜드 뻗어 펄스',
    '발끝을 반대 무릎 옆으로 가져오며 들이쉬고 뒤쪽 사선으로 보내며 내쉬어요.',
  ],
  'world-chair-fusion-barre-chair-plie-heel-lift': [
    'standing',
    '낮은 플리에 높이를 고정한 채 내쉬며 오른발·왼발 뒤꿈치를 번갈아 높게 들기',
    '무릎을 굽힌 채 뒤꿈치를 번갈아 들어요. 한쪽씩 들 때 짧게 내쉬어 봐요.',
  ],
  'world-chair-fusion-barre-chair-arabesque-press': [
    'standing',
    '내쉬며 뒤쪽 페달을 발끝으로 눌러 둔근 수축 후 공중 아라베스크 리프트 연결',
    '강사 시범에서 뒷발이 페달을 누르고 다시 올라올 때의 호흡을 살펴요.',
  ],
  'world-barrel-fusion-barre-barrel-attitude-pulse': [
    'standing',
    '내쉬며 바렐 곡면에 상체를 기댄 채 외회전한 다리를 사선 천장으로 리듬 펄스',
    '골반을 바렐에 대고 뒤꿈치를 조금 들며 내쉬어요. 작게 움직일 때도 숨은 이어 가요.',
  ],
  'world-mat-fusion-barre-mat-wide-plie-arms': [
    'standing',
    '내쉬며 깊게 앉아 토닝볼 팔을 옆으로 펼치고, 8회 미세 펄스 후 수직 상승',
    '앉아 두 팔을 옆으로 벌리며 내쉬어요. 다시 일어설 때까지 편하게 숨 쉬어요.',
  ],
  'world-mat-fusion-barre-mat-pretzel-glute': [
    'seated',
    '내쉬며 뒤쪽 접은 다리를 바닥에서 띄워 뒤로 2cm 밀며 16회 리듬 펄스',
    '뒤쪽 무릎과 발목을 같이 들며 내쉬고 천천히 낮추며 들이쉬어요.',
  ],
  'world-mat-fusion-barre-mat-passe-releve': [
    'standing',
    '내쉬며 한 발을 무릎 옆 파세로 올리고 지지 발뒤꿈치를 높게 들어 3초 균형 유지',
    '발끝을 반대 무릎 옆에 올리며 내쉬어요. 균형을 잡는 동안에도 편하게 숨 쉬어요.',
  ],
  'world-reformer-fusion-athletic-reformer-pallof-press': [
    'kneeling',
    '내쉬며 가슴 앞 스트랩을 정면으로 길게 밀어 2초 항회전 홀드, 들이마시며 복귀',
    '스트랩을 앞으로 밀며 내쉬고 돌아오며 들이쉬어요. 멈춰 있을 때도 편히 숨 쉬어요.',
  ],
  'world-reformer-fusion-athletic-reformer-standing-pallof': [
    'standing',
    '들이마시며 팔을 앞으로 뻗은 채 스쿼트로 앉고, 내쉬며 회전 저항하며 일어서기',
    '옆으로 당기는 힘을 받으며 앉을 때 들이쉬고 일어날 때 내쉬어요.',
  ],
  'world-cadillac-fusion-athletic-cadillac-pallof': [
    'standing',
    '내쉬며 가슴 중앙에서 앞으로 길게 밀어 3초 항회전 정지, 들이마시며 복귀',
    '가슴 앞에 모은 두 손을 앞으로 밀며 내쉬고 몸 쪽으로 당기며 들이쉬어요.',
  ],
  'world-reformer-fusion-athletic-reformer-copenhagen': [
    'side-lying',
    '내쉬며 위쪽 다리로 캐리지 가장자리를 눌러 골반을 들어 올리고 15초 유지',
    '강사가 위쪽 무릎 안쪽으로 받침을 눌러 골반을 들 때 숨을 어떻게 쉬는지 살펴요.',
  ],
  'world-chair-fusion-athletic-chair-copenhagen': [
    'side-lying',
    '내쉬며 위쪽 다리로 체어 시트를 눌러 몸통을 수평으로 띄우고 고른 호흡으로 유지',
    '강사 시범에서 팔뚝과 위쪽 다리로 몸을 받친 채 호흡을 이어 가는 모습을 봐요.',
  ],
  'world-reformer-fusion-athletic-reformer-knee-tuck-pike': [
    'prone',
    '내쉬며 무릎을 가슴으로 당겨 니 턱→플랭크→엉덩이 천장 파이크로 연속 연결',
    '가슴 쪽으로 무릎을 당기며 내쉬고 다리를 길게 펴며 들이쉬어요.',
  ],
  'world-reformer-fusion-athletic-reformer-bulgarian-squat': [
    'standing',
    '들이마시며 뒷발등을 캐리지에 얹고 앞다리로 깊게 앉기, 내쉬며 뒤꿈치 밀어 상승',
    '뒷발을 캐리지에 두고 앞무릎을 굽히며 들이쉬고 앞발로 일어서며 내쉬어요.',
  ],
  'world-chair-fusion-athletic-chair-bulgarian-squat': [
    'standing',
    '들이마시며 앞무릎 정렬을 지켜 깊게 앉고, 내쉬며 앞다리 둔근 힘으로 수직 상승',
    '앞무릎을 발끝 방향으로 접어 앉으며 들이쉬고 일어서며 내쉬어요.',
  ],
  'world-reformer-fusion-athletic-reformer-single-leg-hinge': [
    'standing',
    '들이마시며 한 다리로 서서 고관절을 접어 힌지, 내쉬며 둔근으로 스트랩 당겨 직립',
    '한 발로 서서 몸을 기울이며 들이쉬고 스트랩을 당겨 몸을 세우며 내쉬어요.',
  ],
  'world-reformer-fusion-athletic-reformer-birddog-row': [
    'quadruped',
    '내쉬며 반대쪽 다리를 뒤로 뻗은 채 한 팔로 스트랩을 당겨 로우, 들이마시며 복귀',
    '반대 다리를 뒤로 뻗은 채 한 팔로 줄을 당기며 내쉬고 펴며 들이쉬어요.',
  ],
  'world-mat-fusion-athletic-mat-single-leg-rdl': [
    'standing',
    '들이마시며 고관절을 접어 T자 밸런스로 내려가고, 내쉬며 둔근으로 밀어 직립',
    '다리를 뒤로 뻗어 몸을 앞으로 기울이며 들이쉬고 다시 서며 내쉬어요.',
  ],
  'world-mat-fusion-athletic-mat-birddog-dumbbell-row': [
    'quadruped',
    '내쉬며 반대 다리를 길게 띄운 채 덤벨을 옆구리로 당겨 로우, 들이마시며 복귀',
    '한 다리를 들어 둔 채 덤벨을 옆구리로 당기며 내쉬고 낮추며 들이쉬어요.',
  ],
  'world-mat-fusion-athletic-sliders-hamstring-curl': [
    'supine',
    '들이마시며 브리지 상태에서 슬라이더를 길게 밀어내고, 내쉬며 뒤꿈치로 끌어오기',
    '골반을 든 채 발을 멀리 밀며 들이쉬고 뒤꿈치로 끌어오며 내쉬어요.',
  ],
  'world-mat-fusion-athletic-loopband-clamshell': [
    'side-lying',
    '내쉬며 뒤꿈치를 붙인 채 루프밴드를 이겨 무릎을 열고, 들이마시며 버티며 닫기',
    '무릎을 벌려 밴드를 늘리며 내쉬고 뒤꿈치를 붙인 채 닫으며 들이쉬어요.',
  ],
  'world-mat-fusion-athletic-toningball-upper-combo': [
    'standing',
    '내쉬며 이두 컬→사이드 레터럴 레이즈→오버헤드 프레스를 호흡마다 부드럽게 연결',
    '양팔을 옆으로 들며 내쉬고 어깨가 올라가지 않는 높이에서 편히 들이쉬어요.',
  ],
  'world-mat-fusion-athletic-bosu-single-leg-reach': [
    'standing',
    '들이마시며 보수 위 한 발로 균형을 잡고 반대 발끝을 앞·옆·뒤로 길게 터치',
    '한 발로 균형을 잡으며 들이쉬고 반대 발끝을 옮기는 동안 숨을 고르게 이어 가요.',
  ],
  'world-mat-fusion-athletic-bosu-mountain-climber': [
    'prone',
    '내쉬며 보수 가장자리를 잡고 무릎을 가슴 쪽으로 교대 당기기, 고른 리듬 유지',
    '무릎을 가슴 쪽으로 당길 때 가볍게 내쉬어요. 다리를 바꾸는 동안에도 고르게 숨 쉬어요.',
  ],
  'world-mat-fusion-athletic-copenhagen-mat': [
    'side-lying',
    '내쉬며 위쪽 다리를 요가블록·스텝에 얹어 누르며 골반 띄우기, 고른 호흡 유지',
    '아래 무릎은 바닥에 둔 채 위 다리로 받침을 누르며 내쉬어요.',
  ],
  'world-cadillac-fusion-athletic-cadillac-single-leg-hinge-row': [
    'standing',
    '들이마시며 한 발 힌지로 팔을 뻗고, 내쉬며 직립하며 양팔 로우로 등 수축',
    '한 발로 몸을 기울여 두 팔을 뻗으며 들이쉬고 일어서며 당길 때 내쉬어요.',
  ],
  'world-barrel-fusion-athletic-barrel-bulgarian-squat': [
    'standing',
    '들이마시며 바렐에 뒷발등을 얹고 앞다리로 깊게 앉기, 내쉬며 뒤꿈치 밀어 상승',
    '뒷발을 바렐에 둔 채 골반을 낮추며 들이쉬고 앞발을 딛고 일어나며 내쉬어요.',
  ],
  'world-mat-fusion-mobility-9090-hip-switch': [
    'seated',
    '들이마시며 양무릎을 세워 열고, 내쉬며 좌우 90/90 각도로 부드럽게 전환',
    '두 무릎을 세워 들이쉬고 반대쪽으로 기울이며 내쉬어요.',
  ],
  'world-mat-fusion-mobility-9090-shinbox-lift': [
    'kneeling',
    '내쉬며 정강이로 매트를 눌러 골반을 앞·위로 밀어 세우고, 들이마시며 부드럽게 착지',
    '정강이로 매트를 눌러 골반을 세우며 내쉬고 천천히 앉으며 들이쉬어요.',
  ],
  'world-mat-fusion-mobility-worlds-greatest-stretch': [
    'kneeling',
    '들이마시며 앞발 안쪽 팔꿈치를 낮추고, 내쉬며 천장으로 팔을 열어 깊은 흉추 회전',
    '팔꿈치를 앞발 가까이 낮추며 들이쉬고 팔을 위로 열며 내쉬어요.',
  ],
  'world-reformer-fusion-mobility-reformer-wgs-twist': [
    'standing',
    '들이마시며 캐리지를 밀어 런지를 열고, 내쉬며 한 팔을 천장으로 열어 흉추 회전',
    '캐리지를 밀어 런지 자세를 잡으며 들이쉬어요. 멈춘 뒤 팔을 위로 열며 내쉬어요.',
  ],
  'world-mat-fusion-mobility-thread-the-needle': [
    'quadruped',
    '들이마시며 한 팔을 천장으로 열고, 내쉬며 반대 겨드랑이 아래로 길게 넣어 회전',
    '팔을 천장으로 열며 들이쉬고 반대 겨드랑이 아래로 넣으며 내쉬어요.',
  ],
  'world-reformer-fusion-mobility-reformer-thread-needle': [
    'kneeling',
    '내쉬며 한 손으로 캐리지를 밀어내고 반대 팔을 아래로 길게 뻗어 깊은 흉추 회전',
    '캐리지를 조금 밀며 내쉬어요. 지지하는 팔 아래로 반대 팔을 길게 뻗어 봐요.',
  ],
  'world-mat-fusion-mobility-scapular-pushup': [
    'quadruped',
    '들이마시며 팔 편 채 날개뼈를 모으고, 내쉬며 손바닥 밀어 흉추 사이를 넓게 채우기',
    '팔을 편 채 날개뼈를 모으며 들이쉬고 바닥을 밀어 등을 넓히며 내쉬어요.',
  ],
  'world-reformer-fusion-mobility-reformer-scapular-pushup': [
    'prone',
    '들이마시며 팔 편 채 견갑골을 부드럽게 모으고, 내쉬며 풋바를 밀어 등 상부 채우기',
    '날개뼈를 모으며 들이쉬고 풋바를 밀어 날개뼈 사이를 넓히며 내쉬어요.',
  ],
  'world-mat-fusion-mobility-pigeon-hip-release': [
    'prone',
    '들이마시며 척추를 길게 세우고, 길게 내쉬며 상체를 앞으로 숙여 둔근 깊은 이완',
    '허리를 세우며 들이쉬고 등을 길게 둔 채 앞으로 숙이며 내쉬어요.',
  ],
  'world-reformer-fusion-mobility-reformer-pigeon-footbar': [
    'standing',
    '들이마시며 정강이를 풋바에 얹고 등을 길게 펴기, 내쉬며 상체 숙여 둔근 이완',
    '정강이를 풋바에 대고 등을 펴며 들이쉬고 골반부터 기울이며 내쉬어요.',
  ],
  'world-mat-fusion-mobility-spinal-wave': [
    'prone',
    '내쉬며 뒤꿈치를 들어 꼬리뼈부터 플랭크로 파도치듯 굴리고, 들이마시며 다운독 복귀',
    '골반부터 등을 말아 어깨를 손목 쪽으로 보내며 내쉬고 뒤로 돌아오며 들이쉬어요.',
  ],
  'world-cadillac-fusion-mobility-cadillac-spinal-wave': [
    'standing',
    '내쉬며 바를 밀어 둥글게 말아 숙였다가, 들이마시며 가슴부터 파도치듯 펴 올려 복귀',
    '바를 밀며 등을 둥글게 말아 내쉬고 가슴을 길게 펴며 들이쉬어요.',
  ],
  'world-chair-fusion-mobility-chair-spinal-wave': [
    'kneeling',
    '내쉬며 페달을 눌러 C커브 굴곡, 들이마시며 흉추를 길게 펼쳐 파도처럼 신전 복귀',
    '등을 말아 페달을 내리며 내쉬고 가슴을 앞으로 펴며 들이쉬어요.',
  ],
  'world-mat-fusion-mobility-thoracic-windmill': [
    'side-lying',
    '들이마시며 위쪽 팔을 머리 위로 큰 반원을 그려 뒤로 열고, 내쉬며 가슴 이완',
    '위쪽 팔로 머리 위에 반원을 그리며 들이쉬고 뒤로 펼치며 길게 내쉬어요.',
  ],
  'world-mat-fusion-mobility-deep-squat-thoracic-reach': [
    'standing',
    '내쉬며 한 팔로 무릎 안쪽을 밀어 고정하고, 들이마시며 반대 팔을 천장으로 열어 회전',
    '무릎 안쪽을 한 손으로 받치며 내쉬고 가슴을 돌려 반대 팔을 열며 들이쉬어요.',
  ],
  'world-barrel-fusion-mobility-barrel-pigeon-release': [
    'standing',
    '들이마시며 정강이를 바렐 곡면에 얹어 등을 펴고, 내쉬며 상체를 숙여 둔근 이완',
    '정강이를 바렐에 얹고 들이쉬며 등을 세워요. 가슴을 앞으로 보내며 내쉬어요.',
  ],
};
const variationBreaths: Readonly<Record<string, string>> = {
  'world-reformer-reformer-long-spine-massage--var-prep':
    '발 고리를 조금 밀며 내쉬고 무릎을 다시 접으며 들이쉬어요.',
  'world-reformer-reformer-arabesque--var-prep':
    '뒤꿈치를 나란히 두고 캐리지를 짧게 밀며 내쉬고 돌아오며 들이쉬어요.',
  'world-reformer-reformer-star--var-prep':
    '캐리지를 멈추고 양발을 딛은 채 아래 옆구리를 조금 들며 내쉬어요.',
  'world-chair-chair-prone-hamstring-curl--var-prep':
    '페달을 쓰지 않고 뒤꿈치를 살짝 당기며 내쉬고 펴며 들이쉬어요.',
  'world-chair-chair-tendon-stretch--var-prep':
    '골반을 그대로 두고 두 손으로 좌판을 살짝 누르며 내쉬어요.',
  'world-cadillac-cadillac-guillotine--var-prep':
    '골반을 테이블에 둔 채 무릎을 조금 펴며 내쉬고 굽히며 들이쉬어요.',
  'world-chair-chair-standing-pike-one-arm--var-prep':
    '두 발로 페달을 받치고 양손으로 몸을 살짝 들어 올리며 내쉬어요.',
  'world-chair-chair-star--var-prep': '양발을 페달에 댄 채 옆구리를 조금 들며 내쉬어요.',
  'world-reformer-reformer-balance-control-pushup--var-prep':
    '캐리지는 멈춘 채 팔꿈치를 조금 접으며 들이쉬고 펴며 내쉬어요.',
  'world-reformer-reformer-high-bridge--var-prep':
    '두 발로 풋바를 받치고 골반만 살짝 들어 올리며 내쉬어요.',
  'world-reformer-reformer-front-splits-hands-free--var-prep':
    '풋바를 두 손으로 짚고 뒷발로 짧게 밀며 들이쉬고 돌아오며 내쉬어요.',
  'world-reformer-reformer-long-back-stretch-advanced--var-prep':
    '두 발을 캐리지에 두고 골반을 조금 낮추며 들이쉬고 다시 올리며 내쉬어요.',
  'world-reformer-reformer-overhead-scissors--var-prep':
    '골반을 고정하고 두 다리를 앞뒤로 조금 벌리며 내쉬어요.',
  'world-cadillac-cadillac-spread-eagle-single--var-prep':
    '두 발을 딛고 가슴을 조금 열며 들이쉬고 돌아오며 내쉬어요.',
  'world-cadillac-cadillac-teaser-top-rollup--var-prep':
    '강사와 함께 바를 받치고 무릎을 접은 채 윗등을 살짝 들며 내쉬어요.',
  'world-chair-chair-side-pullup-twist--var-prep':
    '양손으로 좌판을 눌러 골반만 조금 들어 올리며 내쉬어요.',
  'world-reformer-fusion-athletic-reformer-copenhagen--var-prep':
    '위쪽 무릎을 받치고 골반을 조금만 들며 내쉬어요. 아래 다리는 바닥에 둬요.',
  'world-chair-fusion-athletic-chair-copenhagen--var-prep':
    '무릎을 좌판에 댄 채 골반을 살짝 들며 내쉬고 낮추며 들이쉬어요.',
  'world-barrel-spine-corrector-side-situp--var-prep':
    '위쪽 옆구리를 조금 좁히며 내쉬고 곡면에 기대며 들이쉬어요.',
  'world-cadillac-fusion-athletic-cadillac-single-leg-hinge-row--var-prep':
    '몸을 세워 팔꿈치를 살짝 뒤로 당기며 내쉬고 팔을 펼 때 들이쉬어요.',
  'world-reformer-fusion-mobility-reformer-scapular-pushup--var-prep':
    '두 팔을 편 채 풋바를 조금 밀며 내쉬고 날개뼈를 되돌리며 들이쉬어요.',
  'world-mat-inverted-v-pike--var-single-leg':
    '두 발로 바닥을 밀며 내쉬고 한 발을 조금 띄운 뒤 숨을 편하게 이어 가요.',
  'world-mat-bear-hover--var-single-leg':
    '두 무릎을 살짝 띄우며 내쉬고 한쪽 다리를 뒤로 조금 뻗으며 숨을 이어 가요.',
  'world-mat-standing-pilates-v-calf-raise--var-single-leg':
    '한 발로 딛고 뒤꿈치를 들며 내쉬고 낮추며 들이쉬어요.',
  'world-reformer-footwork-toes-parallel--var-single-leg':
    '한 발로 앞꿈치를 밀며 내쉬고 무릎을 접으며 들이쉬어요.',
  'world-reformer-footwork-arches--var-single-leg':
    '한쪽 발바닥 가운데로 풋바를 밀며 내쉬고 돌아오며 들이쉬어요.',
  'world-reformer-footwork-heels--var-single-leg':
    '한쪽 뒤꿈치로 풋바를 밀며 내쉬고 무릎을 굽히며 들이쉬어요.',
  'world-reformer-footwork-pilates-v--var-single-leg':
    '한 발의 앞꿈치로 풋바를 밀며 내쉬고 접으며 들이쉬어요.',
  'world-reformer-footwork-second-wide--var-single-leg':
    '한쪽 뒤꿈치로 짧게 밀며 내쉬고 천천히 돌아오며 들이쉬어요.',
  'world-chair-chair-footwork-toes--var-single-leg':
    '오른발 앞꿈치로 페달을 내리며 내쉬고 올리며 들이쉬어요.',
  'world-chair-chair-footwork-heels--var-single-leg':
    '오른쪽 뒤꿈치로 페달을 누르며 내쉬고 무릎을 굽히며 들이쉬어요.',
  'world-chair-chair-footwork-pilates-v--var-single-leg':
    '오른발로 페달을 밀며 내쉬고 발끝 쪽으로 무릎을 접으며 들이쉬어요.',
  'world-chair-chair-achilles-stretch--var-single-leg':
    '오른쪽 발목을 펴며 내쉬고 뒤꿈치를 낮추며 들이쉬어요.',
  'world-mat-toningball-chest-expansion--var-one-arm':
    '한 손을 골반 뒤로 당겨 가슴을 펴며 들이쉬고 팔을 되돌리며 내쉬어요.',
  'world-reformer-seated-hug-a-tree--var-one-arm':
    '오른팔을 둥글게 모으며 내쉬고 옆으로 열며 들이쉬어요.',
  'world-mat-dumbbell-standing-row-hinge--var-one-arm':
    '한쪽 팔꿈치를 뒤로 당겨 펴며 내쉬고 손을 내려놓으며 들이쉬어요.',
  'world-mat-single-straight-leg-stretch--var-rotation':
    '한 다리를 길게 뻗어 가슴을 돌리며 내쉬고 다리가 바뀌며 들이쉬어요.',
  'world-mat-shell-stretch--var-rotation':
    '팔을 멀리 뻗어 등 쪽으로 들이쉬고 가슴을 옆으로 돌리며 내쉬어요.',
  'world-mat-standing-pilates-squat--var-rotation':
    '무릎을 접어 앉으며 들이쉬고 두 발을 딛고 가슴을 돌리며 내쉬어요.',
  'world-mat-miniball-seated-c-curve--var-rotation':
    '등을 조금 말아 공에 기대며 내쉬고 가슴을 돌리는 동안 숨을 이어 가요.',
  'world-mat-circle-roll-up--var-rotation':
    '링을 앞으로 보내며 내쉬고 일어나서 가슴을 돌릴 때도 숨을 편히 쉬어요.',
  'world-mat-bosu-supine-crunch--var-rotation':
    '둥근 면에 등을 기대며 들이쉬고 가슴을 들어 돌리며 내쉬어요.',
  'world-mat-theraband-assisted-rolldown--var-rotation':
    '등을 살짝 말아 내쉬고 밴드를 발에 둔 채 가슴을 돌리며 숨을 이어 가요.',
  'world-mat-loopband-monster-walk--var-rotation':
    '옆으로 걸음을 옮기며 들이쉬고 가슴을 조금 돌리며 내쉬어요.',
  'world-reformer-seated-offering--var-rotation':
    '두 손을 내밀고 가슴을 돌리며 내쉬고 정면으로 돌아오며 들이쉬어요.',
  'world-reformer-seated-hug-a-tree--var-rotation':
    '팔을 둥글게 모아 가슴과 함께 돌리며 내쉬고 돌아오며 들이쉬어요.',
  'world-reformer-kneeling-reverse-chest-expansion--var-rotation':
    '정강이를 고르게 누른 채 양손을 앞으로 밀며 내쉬고 돌릴 때도 편히 숨 쉬어요.',
  'world-reformer-reformer-kneeling-mermaid--var-rotation':
    '바를 밀어 기울이며 들이쉬고 가슴을 돌리며 내쉬어요.',
  'world-cadillac-cadillac-ballet-stretches--var-rotation':
    '등을 길게 세우며 들이쉬고 올린 다리 쪽으로 기울여 돌리며 내쉬어요.',
  'world-chair-chair-standing-mermaid--var-rotation':
    '페달을 눌러 옆구리를 늘리며 들이쉬고 가슴을 돌리며 내쉬어요.',
  'world-barrel-barrel-ballet-stretch-front--var-rotation':
    '등을 세우며 들이쉬고 올려 둔 다리 쪽으로 가슴을 돌리며 내쉬어요.',
  'world-barrel-spine-corrector-mermaid--var-rotation':
    '팔을 귀 옆으로 뻗어 기울이며 들이쉬고 가슴을 돌리며 내쉬어요.',
  'world-barrel-barrel-standing-rolldown--var-rotation':
    '등을 말고 양손을 바렐에 대며 내쉬어요. 가슴을 돌릴 때도 호흡을 이어 가요.',
  'world-reformer-reformer-curtsy-lunge--var-rotation':
    '뒷발을 보내며 들이쉬고 두 발을 멈춘 채 가슴을 돌리며 내쉬어요.',
  'world-reformer-fusion-barre-footbar-plie-pulse--var-rotation':
    '풋바를 짚어 앉으며 들이쉬고 가슴을 돌리며 내쉬어요.',
  'world-mat-fusion-barre-mat-wide-plie-arms--var-rotation':
    '발끝 쪽으로 무릎을 굽힌 채 가슴과 시선을 돌리며 내쉬고 돌아오며 들이쉬어요.',
  'world-chair-chair-prone-press-up--var-hold':
    '팔꿈치를 펴며 내쉬어요. 가슴을 조금 든 동안에도 숨을 이어 가요.',
  'world-barrel-spine-corrector-chest-lift--var-hold':
    '내쉬며 윗등을 둥글게 말아 올려요. 머리를 손에 맡기고 편안히 숨 쉬어요.',
  'world-barrel-spine-corrector-helicopter--var-hold':
    '두 발로 반원을 그리며 내쉬고 반대 위치에서 잠시 숨을 고르게 쉬어요.',
  'world-barrel-spine-corrector-side-situp--var-hold':
    '내쉬며 옆으로 상체를 들어요. 두 손을 앞에 둔 채 편히 숨 쉬어요.',
  'world-reformer-fusion-mobility-reformer-scapular-pushup--var-hold':
    '풋바를 밀어 날개뼈 사이를 벌리며 내쉬고 그 자리에서 숨을 고르게 쉬어요.',
  'world-barrel-spine-corrector-side-situp--var-pulse':
    '옆구리를 조금 좁혀 몸을 들며 내쉬어요. 작게 오르내리는 동안 숨을 이어 가요.',
  'world-cadillac-pushthrough-seated-forward--var-miniball':
    '강사가 바를 받칠 때 미니볼을 가볍게 받치고 골반과 등을 말며 내쉬어요.',
  'world-reformer-seated-hug-a-tree--var-circle':
    '양손으로 링을 가볍게 잡고 앞으로 밀며 내쉬고 가슴 쪽으로 가져오며 들이쉬어요.',
  'world-reformer-reformer-supine-lat-pulldown--var-circle':
    '위팔을 허벅지 쪽으로 내리며 내쉬고 등 위쪽을 내려놓으며 들이쉬어요.',
  'world-barrel-barrel-layout-extension--var-circle':
    '링이 한쪽으로 쏠리지 않게 몸을 기울이며 들이쉬고 돌아오며 내쉬어요.',
  'world-mat-roll-over--var-prep':
    '등 위쪽은 매트에 두고 내쉬며 꼬리뼈만 조금 말아요. 들이쉬며 풀어요.',
  'world-mat-single-straight-leg-stretch--var-prep':
    '두 다리를 조금만 벌릴 때 짧게 내쉬고 바꾸며 들이쉬어요.',
  'world-mat-side-kick-beats--var-prep': '허벅지를 가볍게 모으며 내쉬고 조금 벌리며 들이쉬어요.',
  'world-mat-side-plank-thread-needle--var-prep':
    '팔을 몸 앞으로 조금 보내며 내쉬고 가슴을 다시 열며 들이쉬어요.',
  'world-mat-circle-roll-up--var-prep':
    '링을 무릎 쪽으로 보내며 내쉬고 윗등을 다시 대며 들이쉬어요.',
  'world-mat-roller-marching--var-prep':
    '발끝은 바닥에 두고 뒤꿈치만 살짝 들며 내쉬고 내려놓으며 들이쉬어요.',
  'world-mat-roller-dead-bug--var-prep':
    '손과 발을 매트에 댄 채 멀리 밀며 내쉬고 가져오며 들이쉬어요.',
  'world-mat-roller-bridge-rollout--var-prep':
    '골반을 낮게 들고 롤러를 짧게 밀며 내쉬고 당기며 들이쉬어요.',
  'world-mat-bosu-balance-squat--var-prep':
    '두 발을 딛고 무릎을 조금 접으며 들이쉬고 세우며 내쉬어요.',
  'world-mat-sliders-mountain-climber--var-prep':
    '한쪽 슬라이더를 배꼽 쪽으로 조금 당기며 내쉬고 되돌리며 들이쉬어요.',
  'world-mat-sliders-core-pike--var-prep':
    '무릎을 부드럽게 두고 두 발을 조금 당기며 내쉬고 다시 밀며 들이쉬어요.',
  'world-reformer-longbox-pulling-straps-plow--var-prep':
    '가슴을 조금 펴 손을 허벅지 쪽으로 당기며 들이쉬고 놓아주며 내쉬어요.',
  'world-reformer-longbox-pulling-straps-t--var-prep':
    '팔을 낮은 사선으로 열어 당기며 들이쉬고 제자리로 보내며 내쉬어요.',
  'world-reformer-longbox-double-leg-kick--var-prep':
    '다리를 펴고 줄을 조금 당겨 가슴을 낮게 들며 들이쉬고 내려오며 내쉬어요.',
  'world-reformer-kneeling-chest-expansion--var-prep':
    '두 손을 허벅지 옆까지만 당기며 들이쉬고 되돌리며 내쉬어요.',
  'world-reformer-kneeling-reverse-chest-expansion--var-prep':
    '손잡이를 가슴보다 낮은 곳으로 조금 밀며 내쉬고 돌아오며 들이쉬어요.',
  'world-reformer-kneeling-side-arm-pull--var-prep':
    '팔꿈치를 옆구리 가까이 두고 조금 당기며 내쉬고 돌아오며 들이쉬어요.',
  'world-cadillac-pushthrough-parakeet--var-prep':
    '강사가 바를 받친 채 무릎을 살짝 접고 펴는 동안 편하게 숨을 쉬어요.',
  'world-cadillac-legsprings-scissors--var-prep':
    '한 발을 조금 내리며 내쉬고 두 발이 가까워지며 들이쉬어요.',
  'world-cadillac-legsprings-prone-hamstring-curl--var-prep':
    '뒤꿈치가 조금 올라올 만큼만 무릎을 굽히며 내쉬고 펴며 들이쉬어요.',
  'world-cadillac-armsprings-hug-a-tree--var-prep':
    '두 팔을 둥글게 앞으로 조금 보내며 내쉬고 되돌리며 들이쉬어요.',
  'world-cadillac-armsprings-kneeling-rowing--var-prep':
    '팔꿈치를 살짝 벌려 뒤로 당기며 내쉬고 돌아오며 들이쉬어요.',
  'world-cadillac-armsprings-boxing--var-prep':
    '팔꿈치를 몸 옆에 두고 가슴만 조금 돌리며 내쉬고 가운데로 오며 들이쉬어요.',
  'world-cadillac-armsprings-draw-a-sword--var-prep':
    '어깨보다 낮은 사선으로 손을 보내며 내쉬고 되돌리며 들이쉬어요.',
  'world-chair-chair-side-plank-pedal--var-prep':
    '강사의 보조를 받아 한 손으로 페달을 누르고 골반을 조금 들며 내쉬어요.',
  'world-barrel-spine-corrector-swimming--var-prep':
    '한 손과 반대 발을 한 번씩 짧게 뻗을 때 편히 숨을 쉬어요.',
  'world-barrel-barrel-side-leg-circles--var-prep':
    '발끝이 앞으로 갈 때 들이쉬고 뒤로 이어질 때 내쉬어요.',
  'world-reformer-longbox-grasshopper--var-prep':
    '두 다리를 길게 뻗어 뒤꿈치만 살짝 모으며 내쉬어요.',
  'world-cadillac-cadillac-kneeling-chest-expansion--var-prep':
    '양손을 허벅지 옆까지만 당기며 들이쉬고 몸 앞으로 가져오며 내쉬어요.',
  'world-cadillac-cadillac-prone-legspring-glute-lift--var-prep':
    '고리에 건 다리만 조금 띄우며 내쉬고 테이블 쪽으로 내리며 들이쉬어요.',
  'world-chair-chair-reverse-pike--var-prep':
    '무릎을 조금만 펴며 내쉬고 페달이 움직이지 않게 접어 오며 들이쉬어요.',
  'world-reformer-reformer-shortbox-teaser--var-prep':
    '다리는 그대로 두고 두 손을 앞으로 조금 들어 올리며 내쉬어요.',
  'world-barrel-barrel-swan-arms-overhead--var-prep':
    '턱이 들리지 않는 높이로 팔을 앞쪽까지 보내며 들이쉬고 모으며 내쉬어요.',
  'world-chair-fusion-barre-chair-plie-heel-lift--var-prep':
    '한쪽 뒤꿈치를 가볍게 들며 내쉬고 바닥에 다시 내려놓으며 들이쉬어요.',
  'world-reformer-fusion-athletic-reformer-knee-tuck-pike--var-prep':
    '두 무릎을 가슴 쪽으로 조금 접으며 내쉬고 다시 펼 때 들이쉬어요.',
  'world-reformer-fusion-athletic-reformer-bulgarian-squat--var-prep':
    '뒷발은 패드에 두고 앞무릎을 살짝 굽히며 들이쉬고 일어나며 내쉬어요.',
  'world-reformer-fusion-athletic-reformer-birddog-row--var-prep':
    '몸을 받친 채 오른쪽 팔꿈치만 살짝 당기며 내쉬고 되돌리며 들이쉬어요.',
  'world-mat-fusion-athletic-mat-birddog-dumbbell-row--var-prep':
    '한 발끝을 바닥에 가볍게 댄 채 뒤로 조금 밀며 내쉬고 가져오며 들이쉬어요.',
  'world-mat-fusion-athletic-sliders-hamstring-curl--var-prep':
    '골반을 낮게 두고 두 발을 살짝 밀며 들이쉬고 당기며 내쉬어요.',
  'world-mat-fusion-athletic-bosu-single-leg-reach--var-prep':
    '한 발로 몸을 받치며 들이쉬고 반대 발끝을 가까운 앞쪽에 대며 내쉬어요.',
};
function movementBreath(item: PilatesExercise, root: string): string {
  if (!Object.hasOwn(movementBreaths, root)) return line(item.breathPattern);
  const [position, original, spoken] = movementBreaths[root];
  if (
    item.apparatus !== root.split('-')[1] ||
    item.bodyPosition !== position ||
    item.breathPattern !== original
  )
    return item.breathPattern;
  return variationBreaths[item.id] ?? spoken;
}

function reviewLegacyLanguage<T extends PilatesExercise>(exercise: T): T {
  const item: SourceExercise = exercise;
  const parts = item.id.split('--');
  if (parts.length > 2) return exercise;
  const [rootId, suffix] = parts;
  const nameKo = sourceTitle(item, rootId, suffix);
  if (!nameKo) return exercise;
  const halfHang = rootId === halfHangId;
  const breathPattern =
    halfHang && item.breathPattern === halfHangBreath
      ? '강사 시범에서 두 팔을 내리고 편하게 숨을 이어 가는 모습만 봐요.'
      : movementBreath(item, rootId);
  const precautions = line(item.precautions);
  const cues = cuesFor(item, rootId, halfHang);
  const layers = reviewedLayers(item, rootId, halfHang);
  if (
    !item.anatomyInsight &&
    nameKo === item.nameKo &&
    breathPattern === item.breathPattern &&
    precautions === item.precautions &&
    cues.every((v, i) => v === item.cues[i]) &&
    layers.easy === item.layers.easy &&
    layers.standard === item.layers.standard &&
    layers.hard === item.layers.hard
  )
    return exercise;
  return {
    ...exercise,
    nameKo,
    breathPattern,
    cues,
    precautions,
    layers,
    ...(item.anatomyInsight && { anatomyInsight: anatomy(item, rootId, item.anatomyInsight) }),
  };
}
