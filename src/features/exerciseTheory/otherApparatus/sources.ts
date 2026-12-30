import type { LessonSource } from '../types';
import { matSources } from '../extraMat/sources';

// A different grip, support or apparatus narrows the link to a principle.
export const equipmentReferences = {
  airplane: {
    label: 'OPC · 캐딜락 레그 스프링 에어플레인',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-leg-springs-airplane',
    scope: 'exercise',
  },
  antiTurn: {
    label: '미국운동협의회 · 옆에서 당길 때 두 손을 앞으로 내밀기',
    url: 'https://www.acefitness.org/resources/everyone/exercise-library/332/standing-anti-rotation-press/',
    scope: 'principle',
  },
  back: {
    label: 'OPC · 롱 백 스트레치에서 뒤로 짚은 팔과 골반',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/single-leg-long-back-stretch',
    scope: 'principle',
  },
  balance: matSources.balance,
  balanceOff: {
    label: 'OPC · 컨트롤 밸런스에서 윗등과 어깨받침 쓰기',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-control-balance/',
    scope: 'principle',
  },
  ball: matSources.ball,
  bird: matSources.bird,
  cadillacBar: {
    label: '밸런스드바디 · 캐딜락 바 안전장치',
    url: 'https://contrology.pilates.com/pages/support-cadillac',
    scope: 'equipment',
  },
  cadillacGear: {
    label: '밸런스드바디 · 캐딜락의 트라피즈와 스트랩',
    url: 'https://www.pilates.com/products/pilates-cadillac-trapeze-table/',
    scope: 'equipment',
  },
  cadillacSides: {
    label: '필라테스 애니타임 · 타워 레그 스프링 바이시클',
    url: 'https://www.pilatesanytime.com/workshop-view/6360/video/Pilates-PRO-Side-Lying-Leg-Series-by-Zola-Williams',
    scope: 'principle',
  },
  cadillacTeaser: {
    label: '필라테스 애니타임 · 두 다리로 하는 푸시스루 바 티저',
    url: 'https://www.pilatesanytime.com/workshop-view/3081/video/Pilates-Push-Thru-Series-by-Adrianne-Crawford',
    scope: 'principle',
  },
  chairSpring: {
    label: '메리듀 · 체어 페달과 스프링',
    url: 'https://www.merrithew.com/blog/post/2025-02-11/why-every-fitness-studio-rehab-clinic-needs-a-merrithew-stability-chair',
    scope: 'equipment',
  },
  chairStar: {
    label: 'OPC · 운다 체어 스타',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-star/',
    scope: 'exercise',
  },
  clamPelvis: {
    label: '윌콕스와 버든 · 클램에서 골반 위치에 따른 근육 활동',
    url: 'https://pubmed.ncbi.nlm.nih.gov/23485733/',
    scope: 'principle',
  },
  copenhagen: {
    label: '운동별 몸통 근육 연구 검토 · 코펜하겐 동작의 팔뚝과 윗다리 지지',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7345922/',
    scope: 'principle',
  },
  corkscrew: {
    label: 'OPC · 리포머 코크스크류',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-corkscrew/',
    scope: 'exercise',
  },
  corrector: {
    label: 'OPC · 스파인 코렉터에 누워 등 말기',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/spine-corrector-exercises/spine-corrector-leg-series-rolling-in-and-out/',
    scope: 'principle',
  },
  doubleTower: {
    label: 'OPC · 캐딜락 타워에서 두 발과 바의 접촉',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-push-thru-bar-tower/',
    scope: 'principle',
  },
  elephant: {
    label: 'OPC · 리포머 엘리펀트에서 한 발 지지',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-single-leg-elephant/',
    scope: 'principle',
  },
  floorSupport: {
    label: '영국 NHS · 의자를 짚고 다리 움직이기',
    url: 'https://www.nhs.uk/live-well/exercise/strength-exercises/',
    scope: 'principle',
  },
  frogIn: {
    label: 'OPC · 운다 체어를 마주 보는 프로그',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-frog-facing-in/',
    scope: 'exercise',
  },
  frogOut: {
    label: 'OPC · 운다 체어를 등진 프로그',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-frog-facing-out/',
    scope: 'exercise',
  },
  front: {
    label: 'OPC · 프런트 스플릿의 발 위치와 캐리지 움직임',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-front-splits/',
    scope: 'principle',
  },
  glide: matSources.glide,
  gratz: {
    label: '그라츠 · 스프링의 저항과 보조',
    url: 'https://www.gratzpilates.com/blogs/pilates-resources/understanding-gratz-springs-resistance-support',
    scope: 'equipment',
  },
  hang: {
    label: 'OPC · 캐딜락 행잉의 지지점',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-fuzzies-hanging-variations/',
    scope: 'principle',
  },
  head: matSources.head,
  hinge: matSources.hinge,
  hipMove: {
    label: '메리듀 · 골반을 지지하며 다리 움직이기',
    url: 'https://www.merrithew.com/stott-pilates/warmup/en/warm-ups/hip-release',
    scope: 'principle',
  },
  hipStretch: {
    label: '사우스티스 병원 · 허벅지를 바깥으로 돌리고 고관절 접기',
    url: 'https://www.southtees.nhs.uk/resources/gluteal-stretch-in-sitting/',
    scope: 'principle',
  },
  lever: matSources.lever,
  longSpine: {
    label: 'OPC · 리포머 롱 스파인 마사지',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-long-spine-massage/',
    scope: 'exercise',
  },
  lunge: matSources.lunge,
  overhead: {
    label: 'OPC · 리포머 오버헤드',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-overhead/',
    scope: 'exercise',
  },
  pelvis: matSources.pelvis,
  plank: matSources.plank,
  plow: {
    label: 'OPC · 롱박스 풀링 스트랩',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-pulling-straps-1/',
    scope: 'exercise',
  },
  props: matSources.props,
  rdl: matSources.rdl,
  reformerLongStretch: {
    label: 'OPC · 롱 스트레치에서 풋바를 받치는 두 손',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-long-stretch/',
    scope: 'principle',
  },
  reformerSetup: {
    label: '밸런스드 바디 · 캐리지 고정과 머리 받침 설정',
    url: 'https://www.pilates.com/ultimate-guide-to-the-pilates-reformer/',
    scope: 'equipment',
  },
  reformerSideFoot: {
    label: '필라테스 애니타임 · 리포머에서 옆으로 누워 발 고리로 원 그리기',
    url: 'https://www.pilatesanytime.com/workshop-view/5854/video/Pilates-PRO-Side-Lying-Flow-by-Courtney-Miller',
    scope: 'exercise',
  },
  reformerSideSplits: {
    label: 'OPC · 리포머 사이드 스플릿에서 양발 지지',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-side-splits/',
    scope: 'principle',
  },
  reverse: {
    label: 'OPC · 캐딜락 바를 뒤로 짚을 때의 손 지지',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-push-thru-bar-reverse-push-thru/',
    scope: 'principle',
  },
  scapula: matSources.scapula,
  semicircle: {
    label: 'OPC · 풋바를 높이고 두 발로 하는 세미서클',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-semi-circle-bar-up/',
    scope: 'principle',
  },
  shoulder: matSources.shoulder,
  sidePull: {
    label: 'OPC · 운다 체어에서 옆으로 몸을 들어 올릴 때의 팔 지지',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-side-pull-up/',
    scope: 'principle',
  },
  sideReach: {
    label: '영국 NHS · 서서 옆으로 기울이기',
    url: 'https://www.nhs.uk/live-well/exercise/flexibility-exercises/',
    scope: 'principle',
  },
  singleTower: {
    label: 'OPC · 캐딜락 푸시스루 바 싱글 레그 타워',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-push-thru-bar-single-leg-tower/',
    scope: 'exercise',
  },
  sit: {
    label: 'OPC · 숏박스 사이드 싯업',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-side-sit-ups/',
    scope: 'exercise',
  },
  spine: matSources.spine,
  splitSquat: {
    label: '헬름 외 · 뒷발을 높인 스플릿 스쿼트의 앞발 지지',
    url: 'https://pubmed.ncbi.nlm.nih.gov/32796420/',
    scope: 'principle',
  },
  spread: {
    label: 'OPC · 캐딜락에서 두 발로 하는 스프레드 이글',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-spread-eagle/',
    scope: 'principle',
  },
  stability: matSources.stability,
  star: {
    label: 'OPC · 리포머 스타',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-star/',
    scope: 'exercise',
  },
  stretch: matSources.stretch,
  tPull: {
    label: 'OPC · 롱박스에서 팔을 T자로 벌렸을 때의 지지',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/reformer-exercises/reformer-pulling-straps-2-t-pull/',
    scope: 'principle',
  },
  teaserSeat: {
    label: 'OPC · 체어 티저에서 뒤쪽 페달을 짚는 손',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-reverse-swan-teaser/',
    scope: 'principle',
  },
  tendon: {
    label: 'OPC · 텐던 스트레치에서 손으로 좌판 짚기',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-tendon-stretch/',
    scope: 'principle',
  },
  trapeze: {
    label: 'OPC · 캐딜락 브리딩에서 바와 골반의 반대 움직임',
    url: 'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-roll-back-bar-breathing/',
    scope: 'exercise',
  },
  turn: matSources.turn,
} satisfies Readonly<Record<string, LessonSource>>;
