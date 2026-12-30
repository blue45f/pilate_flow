import type { LessonSource } from '../types';

export function opc(title: string, url: string): LessonSource {
  return { label: `OPC · ${title}`, url, scope: 'exercise' };
}

export const chairSpring: LessonSource = {
  label: '메리듀 · 체어 페달과 스프링',
  url: 'https://www.merrithew.com/blog/post/2025-02-11/why-every-fitness-studio-rehab-clinic-needs-a-merrithew-stability-chair',
  scope: 'equipment',
};

export const gratz: LessonSource = {
  label: '그라츠 · 스프링의 저항과 보조',
  url: 'https://www.gratzpilates.com/blogs/pilates-resources/understanding-gratz-springs-resistance-support',
  scope: 'equipment',
};

export const cadillacBar: LessonSource = {
  label: '밸런스드바디 · 캐딜락 바 안전장치',
  url: 'https://contrology.pilates.com/pages/support-cadillac',
  scope: 'equipment',
};

export const springTorque: LessonSource = {
  label: '멜루 외 · 캐딜락에서 고관절을 펴는 힘과 스프링 위치',
  url: 'https://www.scielo.br/j/rbfis/a/pGYhZ7YbWKFyT3wv9XwCQjv/?lang=en',
  scope: 'principle',
};

export const footForce: LessonSource = {
  label: '풋바에서 측정한 힘과 스프링 추정값 비교',
  url: 'https://pubmed.ncbi.nlm.nih.gov/24603558/',
  scope: 'principle',
};

export const parallelFootwork: LessonSource = {
  label: '필라테스 애니타임 · 리포머 풋워크',
  url: 'https://www.pilatesanytime.com/workshop-view/2221/video/Pilates-Footwork-Reformer-by-Adrianne-Crawford',
  scope: 'exercise',
};

export const opcFootwork: LessonSource = {
  label: 'OPC · 리포머 풋워크와 발 위치',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-footwork/',
  scope: 'exercise',
};

export const kneelingArms: LessonSource = {
  label: 'OPC · 리포머 무릎 꿇고 셰이브와 허그',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-kneeling-shave-and-hug/',
  scope: 'exercise',
};

export const ribCage: LessonSource = {
  label: '메리듀 · 팔을 들 때 갈비뼈의 위치',
  url: 'https://www.merrithew.com/stott-pilates/warmup/en/principles/rib-cage-placement',
  scope: 'principle',
};

export const shoulder: LessonSource = {
  label: '메리듀 · 날개뼈의 움직임과 지지',
  url: 'https://www.merrithew.com/stott-pilates/warmup/en/principles/shoulder-stability',
  scope: 'principle',
};

export const pelvis: LessonSource = {
  label: '메리듀 · 골반과 허리의 위치',
  url: 'https://www.merrithew.com/stott-pilates/warmup/en/principles/pelvic-placement',
  scope: 'principle',
};

export const hipRoll: LessonSource = {
  label: '메리듀 · 척추를 차례로 움직이는 브리지',
  url: 'https://www.merrithew.com/stott-pilates/warmup/en/warm-ups/hip-rolls',
  scope: 'principle',
};

export const breathing: LessonSource = {
  label: '메리듀 · 갈비뼈가 여러 방향으로 움직이는 호흡',
  url: 'https://www.merrithew.com/stott-pilates/warmup/en/principles/breathing',
  scope: 'principle',
};

export const neck: LessonSource = {
  label: '메리듀 · 등과 목의 연결',
  url: 'https://www.merrithew.com/stott-pilates/warmup/en/principles/head-neck-placement',
  scope: 'principle',
};

export const hipMove: LessonSource = {
  label: '메리듀 · 골반을 지지하며 다리 움직이기',
  url: 'https://www.merrithew.com/stott-pilates/warmup/en/warm-ups/hip-release',
  scope: 'principle',
};

export const turn: LessonSource = {
  label: '메리듀 · 흉곽을 돌려 가슴 열기',
  url: 'https://www.merrithew.com/stott-pilates/warmup/en/warm-ups/spinal-rotation',
  scope: 'principle',
};

export const curl: LessonSource = {
  label: '메리듀 · 척추를 차례로 굽혔다 펴기',
  url: 'https://www.merrithew.com/stott-pilates/warmup/en/warm-ups/cat-stretch',
  scope: 'principle',
};

export const arms: LessonSource = {
  label: '메리듀 · 팔로 원을 그릴 때 등의 지지',
  url: 'https://www.merrithew.com/stott-pilates/warmup/en/warm-ups/arm-circles',
  scope: 'principle',
};

export const tilt: LessonSource = {
  label: '메리듀 · 골반 기울이기와 돌아오기',
  url: 'https://www.merrithew.com/stott-pilates/warmup/en/warm-ups/imprint-release',
  scope: 'principle',
};

export const floorSupport: LessonSource = {
  label: '영국 NHS · 의자를 짚고 다리 움직이기',
  url: 'https://www.nhs.uk/live-well/exercise/strength-exercises/',
  scope: 'principle',
};

export const movement: LessonSource = {
  label: '오픈스택스 해부생리학 · 관절이 움직이는 방향',
  url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements',
  scope: 'principle',
};

export const balance: LessonSource = {
  label: '오픈스택스 물리학 · 무게중심과 균형',
  url: 'https://openstax.org/books/college-physics-2e/pages/9-3-stability',
  scope: 'principle',
};

export const lever: LessonSource = {
  label: '오픈스택스 물리학 · 관절의 힘과 지렛대',
  url: 'https://openstax.org/books/college-physics-2e/pages/9-6-forces-and-torques-in-muscles-and-joints',
  scope: 'principle',
};

export const sideReach: LessonSource = {
  label: '영국 NHS · 서서 옆으로 기울이기',
  url: 'https://www.nhs.uk/live-well/exercise/flexibility-exercises/',
  scope: 'principle',
};

export const hipStretch: LessonSource = {
  label: '사우스티스 병원 · 허벅지를 바깥으로 돌리고 고관절 접기',
  url: 'https://www.southtees.nhs.uk/resources/gluteal-stretch-in-sitting/',
  scope: 'principle',
};

export const splitSquat: LessonSource = {
  label: '헬름 외 · 뒷발을 높인 스플릿 스쿼트의 앞발 지지',
  url: 'https://pubmed.ncbi.nlm.nih.gov/32796420/',
  scope: 'principle',
};

export const chairGoingUp: LessonSource = {
  label: 'OPC · 운다 체어 고잉 업 프런트',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-going-up-front/',
  scope: 'exercise',
};

export const chairPullUp: LessonSource = {
  label: 'OPC · 운다 체어 풀업',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-pull-up/',
  scope: 'exercise',
};

export const chairToes: LessonSource = {
  label: 'OPC · 운다 체어 작은 V자 풋워크',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-footwork-toes/',
  scope: 'exercise',
};

export const chairOneSwan: LessonSource = {
  label: 'OPC · 운다 체어 한 팔 스완',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-single-arm-swan/',
  scope: 'exercise',
};

export const chairSeated: LessonSource = {
  label: '필라테스 애니타임 · 지아 칼훈의 체어 풋워크',
  url: 'https://www.pilatesanytime.com/class-view/5276/video/Pilates-Lower-Body-EXO-Chair-by-Gia-Calhoun',
  scope: 'exercise',
};

export const chairIntermediate: LessonSource = {
  label: '필라테스 애니타임 · 지아 칼훈의 운다 체어 티저와 푸시다운',
  url: 'https://www.pilatesanytime.com/class-view/6289/video/Pilates-Intermediate-Wunda-Chair-by-Gia-Calhoun',
  scope: 'exercise',
};

export const cadillacCircles: LessonSource = {
  label: 'OPC · 캐딜락 레그 스프링 다리 원 그리기',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-leg-springs-circles/',
  scope: 'exercise',
};

export const cadillacRollBack: LessonSource = {
  label: 'OPC · 캐딜락 롤백 바를 잡고 등 말기',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-roll-back-bar-roll-down/',
  scope: 'exercise',
};

export const cadillacTeaser: LessonSource = {
  label: '필라테스 애니타임 · 푸시스루 바 티저',
  url: 'https://www.pilatesanytime.com/workshop-view/3081/video/Pilates-Push-Thru-Series-by-Adrianne-Crawford',
  scope: 'exercise',
};

export const cadillacSides: LessonSource = {
  label: '필라테스 애니타임 · 옆으로 누운 레그 스프링 운동',
  url: 'https://www.pilatesanytime.com/workshop-view/6360/video/Pilates-PRO-Side-Lying-Leg-Series-by-Zola-Williams',
  scope: 'exercise',
};

export const cadillacScissors: LessonSource = {
  label: '필라테스 애니타임 · 누워서 레그 스프링으로 다리 교차',
  url: 'https://www.pilatesanytime.com/workshop-view/6358/video/Pilates-PRO-Essential-Leg-Springs-by-Zola-Williams',
  scope: 'exercise',
};

export const cadillacStandingChest: LessonSource = {
  label: '필라테스 애니타임 · 서서 롤백 바 당기기',
  url: 'https://www.pilatesanytime.com/workshop-view/6356/video/Pilates-PRO-Go-To-Standing-Warm-Up-by-Zola-Williams',
  scope: 'exercise',
};

export const cadillacCat: LessonSource = {
  label: '필라테스 애니타임 · 푸시스루 바에서 무릎 꿇고 등 말기',
  url: 'https://www.pilatesanytime.com/class-view/4012/video/Pilates-Cadillac-Circumference-by-Jenna-Zaffino',
  scope: 'exercise',
};

export const cadillacLegWork: LessonSource = {
  label: '필라테스 애니타임 · 두 다리로 레그 스프링 움직이기',
  url: 'https://www.pilatesanytime.com/workshop-view/6340/video/Pilates-PRO-Strong-Leg-Springs-Flow-by-Gia-Calhoun',
  scope: 'exercise',
};

export const cadillacPunch: LessonSource = {
  label: '필라테스 애니타임 · 서서 암 스프링으로 복싱',
  url: 'https://www.pilatesanytime.com/class-view/6466/video/Pilates-Beginner-Tower-Class-by-Gia-Calhoun',
  scope: 'exercise',
};

export const cadillacArmPress: LessonSource = {
  label: '필라테스 애니타임 · 누워서 암 스프링 누르기와 원 그리기',
  url: 'https://www.pilatesanytime.com/workshop-view/6359/video/Pilates-PRO-Essential-Supine-Arms-Flow-by-Zola-Williams',
  scope: 'exercise',
};

export const cadillacHeli: LessonSource = {
  label: '필라테스 애니타임 · 레그 스프링 헬리콥터',
  url: 'https://www.pilatesanytime.com/class-view/3646/video/Pilates-Tower-Flow-by-Meredith-Rogers',
  scope: 'exercise',
};

export const clamPelvis: LessonSource = {
  label: '윌콕스와 버든 · 클램에서 골반 위치에 따른 근육 활동',
  url: 'https://pubmed.ncbi.nlm.nih.gov/23485733/',
  scope: 'principle',
};

export const cadillacGear: LessonSource = {
  label: '밸런스드바디 · 캐딜락의 트라피즈와 스트랩',
  url: 'https://www.pilates.com/products/pilates-cadillac-trapeze-table/',
  scope: 'equipment',
};

export const reformerEssentials: LessonSource = {
  label: '필라테스 애니타임 · 에이미 헤이븐스의 리포머 기초 수업',
  url: 'https://www.pilatesanytime.com/class-view/4188/video/Pilates-Reconnect-to-the-Reformer-by-Amy-Havens',
  scope: 'exercise',
};

export const movingBridge: LessonSource = {
  label: '필라테스 애니타임 · 브리지에서 캐리지 밀기',
  url: 'https://www.pilatesanytime.com/class-view/5496/video/Pilates-Strong-Base-Reformer-by-Courtney-Miller',
  scope: 'exercise',
};

export const sideFootwork: LessonSource = {
  label: '필라테스 애니타임 · 옆으로 누워 뒤꿈치로 밀기',
  url: 'https://www.pilatesanytime.com/class-view/4258/video/Pilates-No-Frills-Reformer-by-Kristi-Cooper',
  scope: 'exercise',
};

export const reformerBreathing: LessonSource = {
  label: '필라테스 애니타임 · 호흡에 맞춘 리포머 동작',
  url: 'https://www.pilatesanytime.com/class-view/3642/video/Pilates-Breathing-Reformer-Flow-by-Amy-Havens',
  scope: 'exercise',
};

export const reformerSideFoot: LessonSource = {
  label: '필라테스 애니타임 · 옆으로 누워 한 발 스트랩 쓰기',
  url: 'https://www.pilatesanytime.com/workshop-view/5854/video/Pilates-PRO-Side-Lying-Flow-by-Courtney-Miller',
  scope: 'exercise',
};

export const reformerFrog: LessonSource = {
  label: 'OPC · 리포머 발 스트랩 프로그',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-frogs-and-circles/',
  scope: 'exercise',
};

export const reformerLongStretch: LessonSource = {
  label: 'OPC · 리포머 롱 스트레치',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-long-stretch/',
  scope: 'exercise',
};

export const reformerChest: LessonSource = {
  label: 'OPC · 리포머 체스트 익스팬션',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-chest-expansion/',
  scope: 'exercise',
};

export const reformerFromChest: LessonSource = {
  label: 'OPC · 리포머 로잉 3 · 가슴에서 뻗기',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-rowing-3-chest/',
  scope: 'exercise',
};

export const reformerScooter: LessonSource = {
  label: '필라테스 애니타임 · 풋바를 짚고 스쿠터',
  url: 'https://www.pilatesanytime.com/class-view/766/video/Pilates-Invigorating-Reformer-by-Meredith-Rogers',
  scope: 'exercise',
};

export const reformerEve: LessonSource = {
  label: '필라테스 애니타임 · 이브스 런지',
  url: 'https://www.pilatesanytime.com/class-view/3556/video/Pilates-Restorative-Reformer-by-Meredith-Rogers',
  scope: 'exercise',
};

export const reformerKnees: LessonSource = {
  label: '필라테스 애니타임 · 니 스트레치의 등과 무릎 위치',
  url: 'https://www.pilatesanytime.com/exercise-view/6237/video/Pilates-Knee-Stretch-Series-by-Sarah-Bertucelli',
  scope: 'exercise',
};

export const jumpBasic: LessonSource = {
  label: '필라테스 애니타임 · 두 발과 한 발, 옆으로 누운 점프',
  url: 'https://www.pilatesanytime.com/class-view/6059/video/Pilates-Jump-Board-Reformer-by-Maria-Leone',
  scope: 'exercise',
};

export const jumpWide: LessonSource = {
  label: '필라테스 애니타임 · 작은 V자와 넓은 두 발 점프',
  url: 'https://www.pilatesanytime.com/class-view/6556/video/Pilates-Heart-Pumping-Jump-Board-by-Miku-Yoshida',
  scope: 'exercise',
};

export const jumpAlignment: LessonSource = {
  label: '메리듀 · 점프보드와 발목, 무릎, 고관절의 정렬',
  url: 'https://www.merrithew.com/blog/post/2022-07-27/exercise-of-the-month-the-fitness-benefits-of-jumping',
  scope: 'principle',
};

export const reformerSetup: LessonSource = {
  label: '밸런스드 바디 · 캐리지 고정과 머리 받침 설정',
  url: 'https://www.pilates.com/ultimate-guide-to-the-pilates-reformer/',
  scope: 'equipment',
};

export const reformerPeter: LessonSource = {
  label: '필라테스 애니타임 · 발 고리를 건 피터팬',
  url: 'https://www.pilatesanytime.com/class-view/3321/video/Pilates-Feel-Good-Reformer-by-Amy-Havens',
  scope: 'exercise',
};

export const reformerBiceps: LessonSource = {
  label: '필라테스 애니타임 · 앉아서 팔꿈치 굽히기',
  url: 'https://www.pilatesanytime.com/class-view/3071/video/Pilates-Full-Body-Reformer-by-Amy-Havens',
  scope: 'exercise',
};

export const reformerServe: LessonSource = {
  label: '필라테스 애니타임 · 앉아서 양손 내밀기와 허그',
  url: 'https://www.pilatesanytime.com/class-view/5642/video/Pilates-Abs-and-Arms-on-the-Reformer-by-Maria-Leone',
  scope: 'exercise',
};

export const reformerSkate: LessonSource = {
  label: '필라테스 애니타임 · 서서 한 발로 옆으로 밀기',
  url: 'https://www.pilatesanytime.com/workshop-view/6040/video/Pilates-PRO-Side-Splits-to-Lunge-Flow-by-Maria-Leone',
  scope: 'exercise',
};

export const reformerStraps: LessonSource = {
  label: '필라테스 애니타임 · 발 고리를 걸고 다리 내리기와 벌리기',
  url: 'https://www.pilatesanytime.com/class-view/5196/video/Pilates-Day-5-Tone-Energize-by-Gia-Calhoun',
  scope: 'exercise',
};

export const reformerHandsBack: LessonSource = {
  label: 'OPC · 리포머 스토머크 마사지 · 뒤로 짚기',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-stomach-massage-hands-back/',
  scope: 'exercise',
};

export const reformerSideSplits: LessonSource = {
  label: 'OPC · 리포머 사이드 스플릿',
  url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-side-splits/',
  scope: 'exercise',
};
