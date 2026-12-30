import type { LessonSource } from '../types';
const exercise = (label: string, url: string): LessonSource => ({ label, url, scope: 'exercise' });
const principle = (label: string, url: string): LessonSource => ({
  label,
  url,
  scope: 'principle',
});

// A movement principle or EMG finding is not evidence for every step of a sequence.
export const sources = {
  hundred: exercise(
    '필라테스 애니타임 · 헌드레드',
    'https://www.pilatesanytime.com/blog/mat/the-34-pilates-mat-exercises-',
  ),
  rollUp: exercise(
    '필라테스 애니타임 · 롤업',
    'https://www.pilatesanytime.com/exercise-view/1425/video/Pilates-Roll-Up-by-Kristi-Cooper',
  ),
  oneLegCircle: exercise(
    '필라테스 애니타임 · 원 레그 서클',
    'https://www.pilatesanytime.com/exercise-view/1427/video/Pilates-One-Leg-Circle-by-Amy-Haven',
  ),
  doubleKick: exercise(
    '필라테스 애니타임 · 더블 레그 킥',
    'https://www.pilatesanytime.com/exercise-view/1436/video/Pilates-Double-Leg-Kick-by-Amy-Havens',
  ),
  hipCircles: exercise(
    '필라테스 애니타임 · 힙 서클',
    'https://www.pilatesanytime.com/exercise-view/1680/video/Pilates-Hip-Twist-w-Straight-Arms-by-Niedra-Gabriel',
  ),
  kneelingKick: exercise(
    '필라테스 애니타임 · 니링 사이드 킥',
    'https://www.pilatesanytime.com/exercise-view/1674/video/Pilates-Side-Kick-Kneeling-by-Monica-Wilson',
  ),
  legPullFront: exercise(
    '필라테스 애니타임 · 레그 풀 프런트',
    'https://www.pilatesanytime.com/exercise-view/1457/video/Pilates-Leg-Pull-Front-by-Niedra-Gabriel',
  ),
  legPullBack: exercise(
    '필라테스 애니타임 · 레그 풀 백',
    'https://www.pilatesanytime.com/exercise-view/1672/video/Pilates-Leg-Pull-Back-by-Monica-Wilson',
  ),
  sideBend: exercise(
    '필라테스 애니타임 · 사이드 벤드',
    'https://www.pilatesanytime.com/exercise-view/1447/video/Pilates-Side-Bend-by-Monica-Wilson',
  ),
  sideKick: exercise(
    '필라테스 애니타임 · 사이드 킥',
    'https://www.pilatesanytime.com/exercise-view/1438/video/Pilates-Side-Kick-by-Adrianne-Crawford',
  ),
  swimming: exercise(
    '필라테스 애니타임 · 스위밍',
    'https://www.pilatesanytime.com/exercise-view/1681/video/Pilates-Swimming-by-Niedra-Gabriel',
  ),
  rocking: exercise(
    '필라테스 애니타임 · 로킹',
    'https://www.pilatesanytime.com/exercise-view/1670/video/Pilates-Rocking-by-Monica-Wilson',
  ),
  rolling: exercise(
    '필라테스 애니타임 · 롤링 라이크 어 볼',
    'https://www.pilatesanytime.com/exercise-view/5800/video/Pilates-Rolling-Like-a-Ball-by-Meredith-Rogers',
  ),
  doubleStretch: exercise(
    '필라테스 애니타임 · 더블 레그 스트레치',
    'https://www.pilatesanytime.com/exercise-view/1430/video/Pilates-Double-Leg-Stretch-by-Amy-Havens',
  ),
  spineStretch: exercise(
    '필라테스 애니타임 · 스파인 스트레치',
    'https://www.pilatesanytime.com/exercise-view/5591/video/Pilates-Spine-Stretch-by-Meredith-Rogers',
  ),
  rocker: exercise(
    '필라테스 애니타임 · 오픈 레그 로커',
    'https://www.pilatesanytime.com/exercise-view/1432/video/Pilates-Open-Leg-Rocker-by-Amy-Havens',
  ),
  corkscrew: exercise(
    '필라테스 애니타임 · 코르크스크루',
    'https://www.pilatesanytime.com/exercise-view/1656/video/Pilates-Corkscrew-by-Kristi-Cooper',
  ),
  saw: exercise(
    '필라테스 애니타임 · 쏘우',
    'https://www.pilatesanytime.com/exercise-view/5598/video/Pilates-Saw-by-Mychele-Sims',
  ),
  singleKick: exercise(
    '필라테스 애니타임 · 싱글 레그 킥',
    'https://www.pilatesanytime.com/exercise-view/1435/video/Pilates-One-Leg-Kick-by-Kristi-Cooper',
  ),
  neckPull: exercise(
    '필라테스 애니타임 · 넥 풀',
    'https://www.pilatesanytime.com/exercise-view/1437/video/Pilates-Neck-Pull-by-Meredith-Rogers',
  ),
  jackKnife: exercise(
    '필라테스 애니타임 · 잭나이프',
    'https://www.pilatesanytime.com/exercise-view/1459/video/Pilates-Jack-Knife-by-Adrianne-Crawford',
  ),
  teaserClassic: exercise(
    '필라테스 애니타임 · 티저',
    'https://www.pilatesanytime.com/exercise-view/5595/video/Pilates-Teaser-by-Mychele-Sims',
  ),
  boomerang: exercise(
    '필라테스 애니타임 · 부메랑',
    'https://www.pilatesanytime.com/exercise-view/1671/video/Pilates-Boomerang-by-Monica-Wilson',
  ),
  seal: exercise(
    '필라테스 애니타임 · 씰',
    'https://www.pilatesanytime.com/exercise-view/1461/video/Pilates-Seal-by-Monica-Wilson',
  ),
  balance: exercise(
    '필라테스 애니타임 · 컨트롤 밸런스',
    'https://www.pilatesanytime.com/workshop-view/2741/video/Pilates-Control-Balance-by-Benjamin-Degenhardt',
  ),
  scissors: exercise(
    '필라테스 애니타임 · 하이 시저스',
    'https://www.pilatesanytime.com/exercise-view/6202/video/Pilates-High-Scissors-by-Meredith-Rogers',
  ),
  pushUp: exercise(
    '필라테스 애니타임 · 푸시업',
    'https://www.pilatesanytime.com/exercise-view/1455/video/Pilates-Push-Up-by-Monica-Wilson',
  ),
  swan: exercise(
    '필라테스 애니타임 · 스완 다이브',
    'https://www.pilatesanytime.com/exercise-view/1434/video/Pilates-Swan-Dive-by-Niedra-Gabriel',
  ),
  bridge: exercise(
    '필라테스 애니타임 · 숄더 브리지',
    'https://www.pilatesanytime.com/exercise-view/1658/video/Pilates-Shoulder-Bridge-by-Meredith-Rogers',
  ),
  twist: exercise(
    '필라테스 애니타임 · 스파인 트위스트',
    'https://www.pilatesanytime.com/exercise-view/1453/video/Pilates-Spine-Twist-by-Adrianne-Crawford',
  ),
  breathing: principle(
    '메리튜 · 호흡',
    'https://www.merrithew.com/stott-pilates/warmup/en/principles/breathing',
  ),
  pelvis: principle(
    '메리튜 · 골반 위치',
    'https://www.merrithew.com/stott-pilates/warmup/en/principles/pelvic-placement',
  ),
  ribs: principle(
    '메리튜 · 갈비뼈 위치',
    'https://www.merrithew.com/stott-pilates/warmup/en/principles/rib-cage-placement',
  ),
  shoulder: principle(
    '메리튜 · 어깨뼈 안정',
    'https://www.merrithew.com/stott-pilates/warmup/en/principles/shoulder-stability',
  ),
  school: principle(
    '필라테스 재단 · 움직임의 원리',
    'https://www.pilatesfoundation.com/about-pilates',
  ),
  trunkStudy: principle('몸통 근육의 활동 연구', 'https://pubmed.ncbi.nlm.nih.gov/28413116/'),
  legStudy: principle(
    '다리를 내릴 때 골반 움직임 연구',
    'https://pubmed.ncbi.nlm.nih.gov/12322809/',
  ),
  sideStudy: principle(
    '옆으로 지지할 때의 근육 활동 연구',
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC4137676/',
  ),
  thigh: exercise(
    '필라테스올로지 · 타이 스트레치',
    'https://pilatesology.com/pilatesology-encyclopedia-thigh-stretch/',
  ),
  half: exercise(
    '필라테스 애니타임 · 하프 롤백',
    'https://www.pilatesanytime.com/class-view/3912/video/Pilates-Exploring-Mat-Rotation-by-Benjamin-Degenhardt',
  ),
  footwork: exercise(
    '필라테스 애니타임 · 매트 풋워크',
    'https://www.pilatesanytime.com/class-view/2164/video/Pilates-Traditional-Mat-Flow-by-Adrianne-Crawford',
  ),
  series: exercise(
    '필라테스 애니타임 · 복부 운동 5종',
    'https://www.pilatesanytime.com/blog/beginners/5-pilates-exercises-for-a-strong-core',
  ),
  inner: exercise(
    '필라테스 애니타임 · 허벅지 안쪽 들기',
    'https://www.pilatesanytime.com/class-view/3680/video/Pilates-Creative-Mat-Variations-by-Brett-Howard',
  ),
  sideBeat: exercise(
    '필라테스 애니타임 · 사이드 레그 비츠',
    'https://www.pilatesanytime.com/class-view/1180/video/Pilates-Powerhouse-Mat-by-Brett-Howard',
  ),
  teaser: exercise(
    '필라테스 애니타임 · 티저 단계별 연습',
    'https://www.pilatesanytime.com/workshop-view/3232/video/Pilates-Teaser-Break-Down-by-Brett-Howard',
  ),
  ronde: exercise(
    '필라테스올로지 · 롱 드 잠브',
    'https://pilatesology.com/classes/side-kicks-grande-rhonde-jambe-with-molly/',
  ),
  shell: exercise(
    '메리튜 · 쉘 스트레치',
    'https://www.merrithew.com/blog/post/2016-11-16/working-with-active-aging-clients',
  ),
  toeTap: exercise(
    '필라테스 애니타임 · 토 탭스',
    'https://www.pilatesanytime.com/class-view/4284/video/Pilates-Simple-and-Powerful-Mat-by-Sarah-Bertucelli',
  ),
  dead: exercise(
    '미국운동협의회 · 데드버그',
    'https://www.acefitness.org/resources/everyone/exercise-library/147/supine-dead-bug/',
  ),
  dart: exercise(
    '필라테스 애니타임 · 다트',
    'https://www.pilatesanytime.com/class-view/5151/video/Pilates-Posture-Plus-Mat-Class-by-Sally-Anderson',
  ),
  donkey: exercise(
    '미국운동협의회 · 동키 킥',
    'https://www.acefitness.org/resources/everyone/exercise-library/270/quadruped-bent-knee-hip-extensions/',
  ),
  rollDown: exercise(
    '필라테스 애니타임 · 스탠딩 롤다운',
    'https://www.pilatesanytime.com/class-view/3823/video/Pilates-Roly-Poly-Mat-by-Cara-Reeser',
  ),
  bicycle: exercise(
    '온라인 필라테스 클래스 · 사이드 바이시클',
    'https://onlinepilatesclasses.com/pilates-exercises/mat-exercises/mat-side-leg-kick-variations/',
  ),
  beats: exercise(
    '필라테스 애니타임 · 엎드려 발 모으기',
    'https://www.pilatesanytime.com/class-view/4720/video/Pilates-Day-3-I-am-Open-by-Kira-Lamb',
  ),
  breast: exercise(
    '필라테스 애니타임 · 브레스트 스트로크',
    'https://www.pilatesanytime.com/class-view/5526/video/Pilates-Lower-Back-Focused-Mat-by-Leah-Stewart',
  ),
  oblique: exercise(
    '필라테스 애니타임 · 체스트 리프트 회전',
    'https://www.pilatesanytime.com/class-view/3613/video/Pilates-Slow-and-Steady-Mat-by-Meredith-Rogers',
  ),
  mermaid: exercise(
    '필라테스 애니타임 · 머메이드와 회전',
    'https://www.pilatesanytime.com/class-view/3550/video/Pilates-Mobilizing-Mat-by-Meredith-Rogers',
  ),
  bear: exercise(
    '필라테스 애니타임 · 니 호버',
    'https://www.pilatesanytime.com/class-view/2838/video/Pilates-Magic-Circle-Mat-by-Amy-Havens',
  ),
  hydrant: exercise(
    '미국운동협의회 · 파이어 하이드런트',
    'https://www.acefitness.org/resources/pros/expert-articles/7409/7-new-moves-to-challenge-your-glutes-and-hamstrings/',
  ),
  pike: exercise(
    '필라테스 애니타임 · 파이크',
    'https://www.pilatesanytime.com/class-view/5092/video/Pilates-Day-6-Energizing-Mat-by-Laura-Hanlon',
  ),
  thread: exercise(
    '필라테스 애니타임 · 옆으로 버티며 회전',
    'https://www.pilatesanytime.com/class-view/6205/video/Pilates-Full-Body-Strength-Mat-by-Sarah-Shell',
  ),
  star: principle('사이드 플랭크에서 다리 들기 연구', 'https://pubmed.ncbi.nlm.nih.gov/22034614/'),
  cat: exercise(
    '메리튜 · 캣 스트레치',
    'https://www.merrithew.com/stott-pilates/warmup/en/warm-ups/cat-stretch',
  ),
} as const;
