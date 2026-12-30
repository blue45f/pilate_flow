import type { LessonSource } from '../types';

const source = (scope: LessonSource['scope'], label: string, url: string): LessonSource => ({
  label,
  url,
  scope,
});

// Only sources showing the named movement and setup carry exercise scope.
// Teaching an excerpt or using a different support calls for a narrower label.
export const matSources = {
  roll: source(
    'exercise',
    '필라테스 애니타임 · 롤 오버',
    'https://www.pilatesanytime.com/exercise-view/5799/video/Pilates-Roll-Over-by-Meredith-Rogers',
  ),
  crab: source(
    'principle',
    '필라테스 애니타임 · 크랩에서 뒤로 굴러 발목을 바꾸는 부분',
    'https://www.pilatesanytime.com/exercise-view/6552/video/Pilates-Crab-by-Ashley-Hoffman',
  ),
  props: source(
    'equipment',
    '필라테스 애니타임 · 매트에서 쓰는 소도구',
    'https://www.pilatesanytime.com/blog/mat/top-10-pilates-props-for-mat-classes',
  ),
  ball: source(
    'equipment',
    '필라테스 애니타임 · 작은 공의 크기와 쓰임',
    'https://www.pilatesanytime.com/Pilates-Reviews/466/A-Pilates-Ball-Guide-to-Sizes-Uses',
  ),
  ring: source(
    'equipment',
    '밸런스드바디 · 허벅지와 엉덩이 운동에 쓰는 링',
    'https://thecore.pilates.com/sneaky-hard-glutes-thighs-with-the-ultra-fit-circle-mini/',
  ),
  roller: source(
    'equipment',
    '필라테스 애니타임 · 폼롤러 지지와 굴리기',
    'https://www.pilatesanytime.com/blog/equipment/foam-roller-pilates-workouts-more-than-a-massage',
  ),
  bosu: source(
    'equipment',
    '보수 · 양면 밸런스 트레이너의 구조',
    'https://bosu.com/collections/all-products/products/bosu-home-balance-trainer',
  ),
  glutes: source(
    'exercise',
    '보수 · 돔 위 스쿼트',
    'https://bosu.com/blogs/quick-hits/bosu-leg-day',
  ),
  standing: source(
    'principle',
    '보수 · 한 발로 서서 여러 방향으로 뻗기',
    'https://bosu.com/blogs/quick-hits/dr-reef-favorite-exercises',
  ),
  balance: source(
    'principle',
    '필라테스 애니타임 · 바레 수업에서 뒤꿈치 들기',
    'https://www.pilatesanytime.com/class-view/2929/video/Pilates-Standing-Balance-Challenge-by-Tracey-Mallett',
  ),
  plank: source(
    'principle',
    '미국운동협의회 · 옆으로 누워 팔뚝으로 받치기',
    'https://www.acefitness.org/resources/everyone/exercise-library/101/side-plank-with-straight-leg/',
  ),
  shoulder: source(
    'principle',
    '미국운동협의회 · 저항을 받으며 어깨 바깥으로 돌리기',
    'https://www.acefitness.org/resources/everyone/exercise-library/352/rotator-cuff-external-rotation/',
  ),
  band: source(
    'exercise',
    '미국운동협의회 · 고리 밴드로 옆걸음과 클램 연습',
    'https://www.acefitness.org/resources/pros/expert-articles/6936/6-glute-medius-exercises-for-strength-amp-stability/',
  ),
  glide: source(
    'principle',
    '미국운동협의회 · 슬라이더를 이용한 플랭크와 파이크',
    'https://www.acefitness.org/resources/pros/expert-articles/5176/how-to-use-gliders-for-dynamic-planks/',
  ),
  climb: source(
    'principle',
    '미국운동협의회 · 마운틴 클라이머의 무릎 움직임',
    'https://www.acefitness.org/resources/everyone/exercise-library/258/mountain-climbers/',
  ),
  hinge: source(
    'principle',
    '미국운동협의회 · 엉덩이 뒤로 보내기',
    'https://www.acefitness.org/resources/everyone/exercise-library/33/hip-hinge/',
  ),
  curl: source(
    'exercise',
    '미국운동협의회 · 짐볼을 뒤꿈치로 당기는 동작',
    'https://www.acefitness.org/resources/everyone/exercise-library/59/stability-ball-hamstring-curl/',
  ),
  hip: source(
    'principle',
    '클리블랜드 클리닉 · 두 무릎을 직각으로 접는 앉은 자세',
    'https://health.clevelandclinic.org/90-90-stretch',
  ),
  rdl: source(
    'principle',
    '미국운동협의회 · 한 발로 선 데드리프트',
    'https://www.acefitness.org/resources/everyone/exercise-library/127/single-arm-single-leg-romanian-dead-lift/',
  ),
  bird: source(
    'principle',
    '미국운동협의회 · 버드독에서 몸통 지지',
    'https://www.acefitness.org/resources/everyone/exercise-library/14/bird-dog/',
  ),
  raise: source(
    'principle',
    '미국운동협의회 · 팔을 옆으로 드는 단계',
    'https://www.acefitness.org/resources/everyone/exercise-library/26/lateral-raise/',
  ),
  lunge: source(
    'principle',
    '미국운동협의회 · 런지와 윗등 회전',
    'https://www.acefitness.org/resources/pros/expert-articles/5203/top-exercises-to-gain-thoracic-mobility/',
  ),
  pigeonPose: source(
    'exercise',
    '미국운동협의회 · 피전 자세에서 앞으로 기울이기',
    'https://www.acefitness.org/resources/pros/expert-articles/6018/yoga-poses-to-pair-with-your-high-intensity-interval-training/',
  ),
  campus: source(
    'principle',
    '텍사스 A&M 대학교 · 옆으로 누워 가슴 돌리기',
    'https://howdyhealth.tamu.edu/mobility-exercises/',
  ),
  pelvis: source(
    'principle',
    '메리듀 · 골반 위치와 허리 곡선',
    'https://www.merrithew.com/stott-pilates/warmup/en/principles/pelvic-placement',
  ),
  ribs: source(
    'principle',
    '메리듀 · 갈비뼈의 위치와 움직임',
    'https://www.merrithew.com/stott-pilates/warmup/en/principles/rib-cage-placement',
  ),
  scapula: source(
    'principle',
    '메리듀 · 어깨뼈로 팔을 받치는 방법',
    'https://www.merrithew.com/stott-pilates/warmup/en/principles/shoulder-stability',
  ),
  spine: source(
    'principle',
    '메리듀 · 골반부터 차례로 들었다 내리기',
    'https://www.merrithew.com/stott-pilates/warmup/en/warm-ups/hip-rolls',
  ),
  turn: source(
    'principle',
    '메리듀 · 골반을 두고 가슴 돌리기',
    'https://www.merrithew.com/stott-pilates/warmup/en/warm-ups/spinal-rotation',
  ),
  breathing: source(
    'principle',
    '메리듀 · 호흡과 갈비뼈',
    'https://www.merrithew.com/stott-pilates/warmup/en/principles/breathing',
  ),
  head: source(
    'principle',
    '메리듀 · 머리와 목의 위치',
    'https://www.merrithew.com/stott-pilates/warmup/en/principles/head-neck-placement',
  ),
  stability: source(
    'principle',
    '오픈스택스 · 지지면과 무게중심',
    'https://openstax.org/books/college-physics-2e/pages/9-3-stability',
  ),
  lever: source(
    'principle',
    '오픈스택스 · 회전축과 힘이 작용하는 거리',
    'https://openstax.org/books/college-physics-2e/pages/9-2-the-second-condition-for-equilibrium',
  ),
  stretch: source(
    'principle',
    '오픈스택스 · 물체가 원래 모양으로 돌아가려는 힘',
    'https://openstax.org/books/university-physics-volume-1/pages/5-6-common-forces',
  ),
} as const;
