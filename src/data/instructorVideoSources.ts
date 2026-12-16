/** Publisher pages checked on 2026-12-16; no video files or transcripts are copied. */
type InstructorVideoSourceRow = readonly [
  exerciseId: string,
  publisher: string,
  title: string,
  href: string,
  match: string,
  note: string,
];

const sourceRows = [
  ['original-mat-single-leg-stretch', 'Pilates Anytime', 'Single Leg Stretch', 'https://www.pilatesanytime.com/exercise-view/5599/video/Pilates-Single-Leg-Stretch-by-Mychele-Sims', '동작명·기구 일치', '발행처에서 매트 싱글 레그 스트레치로 소개해요.'],
  ['original-reformer-parallel-footwork', 'Pilates Anytime', 'Reformer Footwork', 'https://www.pilatesanytime.com/exercise-view/6214/video/Pilates-Footwork-by-Amy-Havens', '발 위치가 다른 자료', '필라테스 V가 포함돼요. 평행 풋워크와 발 위치가 같다고 간주하지 않아요.'],
  ['original-reformer-side-lying-press', 'Pilates Anytime', 'Creating Space Reformer', 'https://www.pilatesanytime.com/class-view/5992/video/Pilates-Creating-Space-Reformer-by-Zola-Williams', '산전 수업 중 한 동작', '발행처 자막에 옆으로 누운 풋워크가 나와요. 구간과 스프링 설정은 별도로 확인하세요.'],
  ['original-reformer-supine-arm-press', 'Align-Pilates', 'Triceps & Arms Press – Hands In Straps', 'https://align-pilates.com/videos/triceps-arms-press-hands-straps-pilates-reformer/', '제조사 목차에 동작 표시', '발행처 목차 02:22는 스트레이트 암 프레스예요. 앱과 같은 스프링·다리 세팅인지는 확인하지 않았어요.'],
  ['original-chair-seated-pedal-press', 'Merrithew', 'Footwork on Stability Chair', 'https://www.merrithew.com/blog/post/2019-01-04/exercise-of-the-month-footwork-on-stability-chair', '기구·동작군 참고', '제조사 체어 풋워크 자료예요. 페달 구조와 스프링은 기구마다 다를 수 있어요.'],
  ['original-barrel-supported-swan', 'Pilatesology', 'Ladder Barrel: The Swan', 'https://pilatesology.com/classes/ladder-barrel-part-2-the-swan/', '준비 동작과 구분', '래더 바렐 스완 강의예요. 앱의 준비 단계와 진행 범위는 구분해서 보세요.'],
  ['original-cadillac-arm-spring-press', 'Pilates Anytime', 'Essential Supine Arms Flow', 'https://www.pilatesanytime.com/workshop-view/6359/video/Pilates-PRO-Essential-Supine-Arms-Flow-by-Zola-Williams', '여러 동작 중 참고', '누워서 하는 암 스프링 시리즈예요. 앱 동작과 일치하는 구간은 지정하지 않았어요.'],
  ['original-cadillac-seated-roll-back', 'Pilates Anytime', 'Eclectic-Style Cadillac', 'https://www.pilatesanytime.com/class-view/460/video/Pilates-Eclectic-Style-Cadillac-by-Amy-Havens', '롤백 변형 참고', '발행처가 롤백 변형을 포함한다고 소개해요. 앱의 시티드 롤백 준비와는 구분하세요.'],
] as const satisfies readonly InstructorVideoSourceRow[];

export const INSTRUCTOR_VIDEO_SOURCES = sourceRows.map(
  ([exerciseId, publisher, title, href, match, note]) => ({
    exerciseId, publisher, title, href, match, note,
  }),
);

export const INSTRUCTOR_VIDEO_SOURCE_CHECKED_ON = '2026-12-16';
