import type { Concept } from '../types';

type Pair = readonly [string, string];
interface StudioComparison {
  readonly id: string;
  readonly topic: Concept;
  readonly states: Pair;
  readonly observations: Pair;
}

// One concrete pair of observations per registered family, never inferred
// from a similar-sounding title or a planning category.
export const comparisons = {
  squat: {
    id: 'specialty-cadillac-bodhi-suspension-standing-assisted-hinge-squat',
    topic: 'hinge',
    states: ['두 발을 딛고', '엉덩이를 뒤로'],
    observations: [
      '발바닥은 바닥에, 손은 손잡이에 닿아 있어요.',
      '발은 그 자리에 있고 엉덩이는 뒤로 내려가요. 일어설 때는 두 발로 바닥을 밀어요.',
    ],
  },
  heelBridge: {
    id: 'specialty-cadillac-bodhi-suspension-supine-floating-bridge-hamstring',
    topic: 'support',
    states: ['골반을 들고', '무릎을 접으면'],
    observations: [
      '어깨뼈가 매트에 닿아 있고 두 뒤꿈치는 고리에 걸려 있어요.',
      '뒤꿈치가 엉덩이 쪽으로 와도 어깨뼈는 매트를 계속 받쳐요.',
    ],
  },
  pike: {
    id: 'specialty-cadillac-bodhi-suspension-suspended-plank-pike',
    topic: 'hinge',
    states: ['몸이 길게 펴질 때', '골반이 올라갈 때'],
    observations: [
      '어깨 아래에서 두 손이 바닥을 밀어요. 발등은 고리에 걸려 있어요.',
      '손은 그 자리에 있어요. 골반이 오르면 몸통과 허벅지 사이가 좁아져요.',
    ],
  },
  chestPress: {
    id: 'specialty-cadillac-bodhi-suspension-standing-chest-press-fallout',
    topic: 'support',
    states: ['팔이 펴질 때', '팔꿈치가 접힐 때'],
    observations: [
      '발뒤꿈치부터 머리까지 이어지는 선을 따라가 보세요.',
      '몸 전체가 기울며 가슴이 손잡이에 가까워져요. 팔꿈치가 접히는 동안 발은 그대로예요.',
    ],
  },
  lunge: {
    id: 'specialty-cadillac-bodhi-suspension-floating-rear-foot-lunge',
    topic: 'balance',
    states: ['앞발로 딛고', '뒷발을 뒤로'],
    observations: [
      '바닥을 딛는 앞발과 고리에 얹은 뒷발을 구분해 봐요.',
      '앞무릎이 접힐 때 뒷발은 고리와 함께 뒤로 가요. 앞발 뒤꿈치는 바닥에 남아요.',
    ],
  },
  openChest: {
    id: 'specialty-cadillac-bodhi-suspension-standing-rotational-cross-open',
    topic: 'rotation',
    states: ['정면에서', '가슴을 돌리면'],
    observations: [
      '위에서 본 모습이에요. 양어깨와 골반을 잇는 두 선이 나란해요.',
      '빈손이 열리면서 어깨를 잇는 선이 돌아가요. 골반은 여전히 고정점을 향해요.',
    ],
  },
  sideWave: {
    id: 'specialty-cadillac-bodhi-suspension-spinal-traction-side-wave',
    topic: 'side-bend',
    states: ['두 발을 딛고', '골반을 옆으로'],
    observations: [
      '발을 교차해 딛고 머리 위에서 스트랩을 잡은 모습이에요.',
      '손과 발은 남고 골반만 옆으로 가요. 손에서 골반까지 바깥쪽 선이 길어져요.',
    ],
  },
  rise: {
    id: 'specialty-chair-senior-chair-supported-sit-to-stand-transfer',
    topic: 'hinge',
    states: ['앉아 있을 때', '일어서기 직전'],
    observations: [
      '의자와 발바닥이 무게를 나눠 받아요.',
      '코끝이 앞쪽으로 오며 무게가 발 쪽으로 옮겨 가요. 의자에서 엉덩이가 막 떨어지는 때를 보세요.',
    ],
  },
  arch: {
    id: 'specialty-chair-foot-corrector-arch-saddle-press',
    topic: 'support',
    states: ['발 가운데 얹기', '안장 누르기'],
    observations: [
      '발바닥이 오목한 부분에 둥근 안장이 닿아요. 반대발은 바닥을 딛고 있어요.',
      '발가락을 편 채 가운데를 누르면 안장이 내려가요. 올라올 때는 발이 안장에서 떨어지지 않게 살펴요.',
    ],
  },
  ballHeel: {
    id: 'specialty-chair-foot-corrector-heel-ball-metatarsal-articulation',
    topic: 'heel',
    states: ['앞꿈치', '뒤꿈치'],
    observations: [
      '엄지와 새끼발가락 바로 아래를 잇는 부분이 안장에 닿아요.',
      '발을 옮겨 이번에는 뒤꿈치 한가운데를 안장에 대요. 발목이 옆으로 기울지 않는지 봐요.',
    ],
  },
  kneeLine: {
    id: 'specialty-chair-foot-corrector-seated-knee-alignment-press',
    topic: 'support',
    states: ['무릎 가운데', '둘째 발가락'],
    observations: [
      '앉은 자세를 앞에서 봐요. 무릎 가운데에 손을 대면 기준을 잡기 쉬워요.',
      '안장을 누르는 발의 둘째 발가락과 무릎이 같은 쪽을 향하는지 확인해요.',
    ],
  },
  beanBag: {
    id: 'specialty-mat-bean-bag-rollup-forearm-wrist-endurance',
    topic: 'rotation',
    states: ['줄을 풀었을 때', '줄을 감았을 때'],
    observations: [
      '막대가 어깨 높이에 있고 추는 길게 늘어져 있어요.',
      '막대 높이는 그대로예요. 손목을 돌릴수록 줄이 막대에 감겨 추가 올라가요.',
    ],
  },
  poleArms: {
    id: 'specialty-cadillac-pedopull-standing-chest-expansion-plumbline',
    topic: 'scapula',
    states: ['팔이 앞에 있을 때', '손이 내려갈 때'],
    observations: [
      '뒤통수, 윗등, 골반이 기둥에 가볍게 닿아 있어요.',
      '손잡이가 뒤로 내려와도 등이 기둥에서 멀어지지 않는지 봐요.',
    ],
  },
  polePlie: {
    id: 'specialty-cadillac-pedopull-pilates-v-demi-plie-knee-bends',
    topic: 'support',
    states: ['뒤꿈치를 모으고', '무릎을 굽히면'],
    observations: [
      '위에서 내려다보듯 발끝의 방향을 봐요. 뒤꿈치는 모여 있어요.',
      '두 뒤꿈치는 닿은 채예요. 양쪽 무릎이 각각 둘째 발가락 쪽으로 나가요.',
    ],
  },
  poleBalance: {
    id: 'specialty-cadillac-pedopull-single-leg-centering-press',
    topic: 'balance',
    states: ['한 발로 설 때', '두 팔이 올라갈 때'],
    observations: [
      '기둥과 머리의 중심을 이은 선을 봐요. 한 발만 바닥을 딛고 있어요.',
      '양팔이 원을 그릴 때 머리가 기둥에서 한쪽으로 벗어나는지 살펴요.',
    ],
  },
  poleSeated: {
    id: 'specialty-cadillac-pedopull-seated-stool-tall-spine-press',
    topic: 'scapula',
    states: ['손잡이를 내리기 전', '골반 옆까지'],
    observations: [
      '의자에 양쪽 엉덩이를 대고 앉아요. 어깨와 귀 사이의 빈 곳을 봐요.',
      '손잡이가 내려와도 상체는 그대로예요. 팔을 다시 올릴 때도 어깨가 귀에 가까워지는지 봐요.',
    ],
  },
  wallRoll: {
    id: 'specialty-mat-wall-classical-roll-down-arm-circles-peel',
    topic: 'articulation',
    states: ['등을 댄 곳', '벽에서 떨어지는 순서'],
    observations: [
      '등과 골반이 벽에 기대어 있어요. 두 발은 벽보다 앞으로 나와 있어요.',
      '머리와 윗등부터 벽에서 떨어져요. 골반은 닿아 있고 팔은 아래로 향해요.',
    ],
  },
  seatedWalk: {
    id: 'specialty-chair-split-chair-reciprocal-seated-footwork',
    topic: 'spring',
    states: ['한 발이 내려갈 때', '발을 바꾸면'],
    observations: [
      '한 발이 누르는 동안 그쪽 스프링은 페달을 위로 당겨요.',
      '누르는 발을 바꾸면 두 페달의 높이가 바뀌어요. 엉덩이는 좌판에 고르게 닿아 있어요.',
    ],
  },
  proneSwim: {
    id: 'specialty-chair-split-chair-prone-reciprocal-swimming',
    topic: 'rotation',
    states: ['한 손을 누르면', '손을 바꾸면'],
    observations: [
      '엎드려 배와 골반을 기댄 자세예요. 낮아지는 손의 반대편 팔꿈치가 올라와요.',
      '가슴이 열리는 쪽이 바뀌어요. 골반의 높이는 그대로인지 봐요.',
    ],
  },
  standingWalk: {
    id: 'specialty-chair-split-chair-standing-running-pump',
    topic: 'balance',
    states: ['한쪽 발을 딛고', '반대발을 딛고'],
    observations: [
      '두 발의 앞쪽을 각각 페달에 올렸어요. 한쪽 무릎이 더 접혀요.',
      '높이가 바뀌는 페달을 따라 무릎이 번갈아 접혀요. 손을 짚는 곳은 그대로예요.',
    ],
  },
  kneelingTurn: {
    id: 'specialty-chair-split-chair-kneeling-thread-the-needle',
    topic: 'rotation',
    states: ['양손을 얹고', '한 손만 누르면'],
    observations: [
      '두 무릎은 바닥을, 두 손은 페달을 짚고 있어요.',
      '표시한 한쪽 페달은 그대로예요. 반대 손만 낮아지면서 어깨선이 달라져요.',
    ],
  },
  mermaidTurn: {
    id: 'specialty-chair-split-chair-seated-mermaid-bicycle-arms',
    topic: 'side-bend',
    states: ['옆으로 늘일 때', '가슴을 돌린 뒤'],
    observations: [
      '한 손만 페달에 닿아 있어요. 바깥쪽 엉덩이가 시트를 계속 받쳐요.',
      '몸을 돌려 다른 손도 페달에 댄 뒤 양손을 번갈아 눌러요.',
    ],
  },
  hoverPress: {
    id: 'specialty-chair-split-chair-quadruped-alternating-bear-press',
    topic: 'support',
    states: ['한 손으로 지지', '반대 손으로 지지'],
    observations: [
      '무릎을 살짝 띄우면 발볼과 두 손으로 몸을 받쳐요.',
      '두 손이 번갈아 페달을 눌러요. 손이 움직여도 가슴이 같은 방향을 보는지 살펴요.',
    ],
  },
  heelPedals: {
    id: 'specialty-chair-split-chair-supine-bridge-alternating-heel-press',
    topic: 'support',
    states: ['한쪽 뒤꿈치를 누르고', '반대로 바꾸고'],
    observations: [
      '발 쪽에서 바라본 모습이에요. 윗등을 매트에 대고 골반을 들어 올린 동안 두 발밑의 페달만 번갈아 움직여요.',
      '높은 쪽과 낮은 쪽이 바뀔 때 골반까지 같이 기울지 않는지 봐요.',
    ],
  },
  sidePress: {
    id: 'specialty-chair-split-chair-side-lying-split-oblique-press',
    topic: 'support',
    states: ['뒤쪽 손의 위치', '앞 페달을 누르면'],
    observations: [
      '아래쪽 손은 뒤 페달을 짚어요. 위쪽 손을 앞 페달에 올려요.',
      '위쪽 손이 앞 페달을 낮출 때 뒤쪽 손은 같은 높이로 받쳐요.',
    ],
  },
  shoulderPress: {
    id: 'specialty-chair-split-chair-seated-scapular-shrug-isolation',
    topic: 'scapula',
    states: ['한쪽 어깨뼈', '반대쪽 어깨뼈'],
    observations: [
      '등 뒤에서 본 모습이에요. 한쪽 어깨뼈가 내려가면서 손도 페달을 내려요.',
      '반대쪽 어깨뼈와 손으로 바꿀 때도 가슴은 정면을 향해요.',
    ],
  },
  splitLunge: {
    id: 'specialty-chair-split-chair-standing-forward-lunge-pedal-pulse',
    topic: 'balance',
    states: ['뒷발은 페달에', '앞발로 밀면'],
    observations: [
      '앞발은 좌판, 뒷발 볼은 두 페달 중 하나에 닿아 있어요.',
      '앞다리가 펴지며 몸이 올라가요. 뒷발 아래 페달도 함께 올라와요.',
    ],
  },
  sideSit: {
    id: 'specialty-chair-split-chair-seated-adductor-cross-press',
    topic: 'balance',
    states: ['한 발은 바닥에', '한쪽만 누르면'],
    observations: [
      '바깥발로 바닥을 딛고 안쪽 발은 한쪽 페달에 올려요.',
      '바닥 쪽 발은 그대로예요. 페달을 누르는 동안 두 손의 공이 옆으로 움직이는지 봐요.',
    ],
  },
  rollPress: {
    id: 'specialty-chair-split-chair-standing-cat-alternating-reach',
    topic: 'articulation',
    states: ['한 손과 반대 무릎', '양손이 돌아올 때'],
    observations: [
      '페달을 누르는 손과 살짝 접히는 반대쪽 무릎을 짝지어 봐요.',
      '다시 일어서기 전에 두 페달이 같은 높이까지 돌아오는지 확인해요.',
    ],
  },
  highPress: {
    id: 'specialty-chair-high-chair-electric-pumping-backboard-tall',
    topic: 'support',
    states: ['무릎을 접고', '페달을 누르면'],
    observations: [
      '엉덩이는 좌판에, 등은 등받이에 닿아 있어요. 발은 페달에 얹혀 있어요.',
      '발이 낮아지며 무릎이 펴져요. 골반이 앞으로 밀리면 등에 닿았던 곳도 달라져요.',
    ],
  },
  climb: {
    id: 'specialty-chair-high-chair-going-up-front-vertical-ascent',
    topic: 'balance',
    states: ['시트 위 앞발', '위로 오를 때'],
    observations: [
      '앞발은 높은 시트에 있고 뒷발의 앞꿈치는 아래 페달에 있어요.',
      '앞발 뒤꿈치가 같은 곳을 밀며 골반이 올라가요. 손은 여전히 손잡이에 있어요.',
    ],
  },
  sideClimb: {
    id: 'specialty-chair-high-chair-going-up-side-external-hip',
    topic: 'balance',
    states: ['옆으로 서서', '몸이 올라가면'],
    observations: [
      '옆에서 딛는 두 발은 높이가 달라요. 한 발은 시트에, 한 발은 페달에 있어요.',
      '시트 쪽 다리가 펴지고 반대쪽 페달도 올라와요. 양쪽 골반이 비슷한 높이인지 봐요.',
    ],
  },
  chairDip: {
    id: 'specialty-chair-high-chair-press-up-back-triceps-dip',
    topic: 'support',
    states: ['팔로 받칠 때', '팔꿈치를 접으면'],
    observations: [
      '몸을 받치는 손은 양옆 손잡이에, 두 발은 페달에 있어요.',
      '팔꿈치가 뒤로 접히면서 몸과 페달이 함께 낮아져요. 손잡이는 같은 높이에 있어요.',
    ],
  },
  boxing: {
    id: 'specialty-cadillac-arm-chair-baby-chair-boxing-diagonal',
    topic: 'scapula',
    states: ['손을 몸 쪽에', '앞으로 밀면'],
    observations: [
      '스프링은 등 뒤에서 손잡이까지 이어져요. 골반은 시트에 그대로 있어요.',
      '팔을 앞으로 뻗으면 스프링이 길어져요. 돌아올 때는 스프링이 손을 뒤로 당겨요.',
    ],
  },
  salute: {
    id: 'specialty-cadillac-arm-chair-salute-diamond-overhead-reach',
    topic: 'reach',
    states: ['이마 앞에서', '사선 위로'],
    observations: [
      '양손을 이마 가까이 모아요. 팔꿈치는 양옆으로 열려 있어요.',
      '손은 사선 위로 뻗고 어깨는 귀에서 떨어져 있어요. 스프링은 손을 뒤쪽으로 당겨요.',
    ],
  },
  spiral: {
    id: 'specialty-cadillac-arm-chair-side-twist-single-strap-spiral',
    topic: 'rotation',
    states: ['가슴 앞에서', '몸을 돌리면'],
    observations: [
      '한 손은 좌판 가장자리를 짚고 다른 손은 가슴 앞에서 손잡이를 잡아요.',
      '가슴이 돌아가는 쪽으로 손잡이도 나아가요. 좌판을 짚은 손은 움직이지 않아요.',
    ],
  },
  raisedHeels: {
    id: 'specialty-chair-high-chair-achilles-calf-pump-standing',
    topic: 'heel',
    states: ['발볼에 무게를 싣고', '뒤꿈치를 들면'],
    observations: [
      '페달은 아래에 멈춰 있어요. 발볼이 페달을 누르는 자리를 봐요.',
      '발볼을 축으로 뒤꿈치가 들려요. 페달은 여전히 낮은 곳에 있어요.',
    ],
  },
  landing: {
    id: 'specialty-reformer-jumpboard-parallel-soft-landing-control',
    topic: 'heel',
    states: ['발끝이 닿을 때', '뒤꿈치가 닿을 때'],
    observations: [
      '발가락이 먼저 닿아요. 뒤꿈치와 보드 사이에 아직 틈이 있어요.',
      '발볼과 뒤꿈치까지 닿으면 무릎도 함께 굽혀져요. 발이 닿자마자 다리를 뻣뻣하게 멈추지 않아요.',
    ],
  },
  tap: {
    id: 'specialty-reformer-jumpboard-pilates-v-inner-thigh-beats',
    topic: 'rotation',
    states: ['두 발이 뜨면', '뒤꿈치를 모으면'],
    observations: [
      '골반은 캐리지에 둔 채 발끝을 조금 벌려요. 두 뒤꿈치 사이를 봐요.',
      '공중에서 뒤꿈치를 가볍게 맞대요. 보드에 돌아올 때는 발끝이 향하는 쪽으로 무릎을 굽혀요.',
    ],
  },
  wide: {
    id: 'specialty-reformer-jumpboard-wide-second-plie-rebound',
    topic: 'support',
    states: ['보드를 넓게 딛고', '무릎을 굽히면'],
    observations: [
      '발을 보드 양쪽에 놓아요. 발끝이 향한 쪽으로 짧은 선을 그려 보세요.',
      '두 무릎이 각자 발끝을 따라 바깥쪽으로 가요. 무릎만 안으로 모이지 않는지 봐요.',
    ],
  },
  runJump: {
    id: 'specialty-reformer-jumpboard-single-leg-alternating-jog',
    topic: 'balance',
    states: ['먼저 딛는 발', '바꿔 딛는 발'],
    observations: [
      '한 발을 보드에 두고 반대 무릎은 골반 위로 들어요. 처음엔 뛰지 않고 연습해요.',
      '두 다리의 역할이 바뀌어요. 어느 발을 딛든 골반 양쪽이 받침에 고르게 닿는지 느껴 보세요.',
    ],
  },
  sideJump: {
    id: 'specialty-reformer-jumpboard-side-lying-glute-rebound',
    topic: 'support',
    states: ['위쪽 발로 밀고', '같은 자리에 닿으면'],
    observations: [
      '아래 다리를 접어 두고 위쪽 다리만 길게 뻗어요. 위쪽 골반을 앞뒤로 굴리지 않아요.',
      '같은 발로 다시 디뎌요. 처음 딛던 자리로 돌아오면 발을 찾느라 골반을 돌릴 필요가 없어요.',
    ],
  },
  kickBack: {
    id: 'specialty-reformer-jumpboard-quadruped-donkey-kick-rebound',
    topic: 'support',
    states: ['한 무릎으로 받치고', '뒤꿈치를 멀리'],
    observations: [
      '어깨 아래 손과 골반 아래 무릎을 봐요. 이 세 곳이 몸을 받쳐요.',
      '한 다리가 뒤로 펴지면서 몸과 캐리지가 함께 움직여요. 허리의 높이는 크게 변하지 않아요.',
    ],
  },
  curlJump: {
    id: 'specialty-reformer-jumpboard-ab-curl-strap-hundred-jumps',
    topic: 'scapula',
    states: ['끈을 잡고', '손을 골반 쪽으로'],
    observations: [
      '골반을 내려둔 채 두 팔을 들어요. 끈이 어깨를 누르지 않는지 먼저 확인해요.',
      '팔을 골반 옆으로 내리며 윗등만 살짝 들어요. 목에 힘이 많이 들어가면 머리를 받침에 내려요.',
    ],
  },
  crossJump: {
    id: 'specialty-reformer-jumpboard-scissors-cross-air-switch',
    topic: 'rotation',
    states: ['공중에서 교차', '다시 벌려 착지'],
    observations: [
      '앞발과 뒷발이 엇갈리는 때는 두 발이 보드에서 떨어졌을 때예요.',
      '발이 닿기 직전 다시 벌려요. 두 발이 각자 딛던 자리로 돌아온 뒤 무릎이 굽혀져요.',
    ],
  },
  ballJump: {
    id: 'specialty-reformer-jumpboard-mini-ball-squeeze-rebound',
    topic: 'support',
    states: ['공을 사이에 두고', '나란히 뻗으면'],
    observations: [
      '허벅지 사이 공의 위치를 봐요. 공이 빠지지 않을 만큼만 감싸요.',
      '양다리를 뻗어도 공이 한쪽으로 쏠리지 않으면 두 허벅지가 비슷한 속도로 움직인 거예요.',
    ],
  },
  reachJump: {
    id: 'specialty-reformer-jumpboard-single-leg-arabesque-pulse-jump',
    topic: 'balance',
    states: ['한 발을 딛고', '반대 다리는 위로'],
    observations: [
      '한 발은 보드에, 반대 발은 천장 쪽에 둬요. 골반에서 뻗은 다리의 방향을 먼저 봐요.',
      '보드를 밀어 몸이 이동해도 들어 올린 다리는 골반 위에 남아요. 발로 앞뒤를 휘젓지 않아요.',
    ],
  },
  bridgeJump: {
    id: 'specialty-reformer-jumpboard-bridge-against-board-articulation',
    topic: 'slide',
    states: ['골반을 들고', '캐리지만 밀면'],
    observations: [
      '윗등과 두 발이 몸을 받쳐요. 골반 꼭대기가 어느 높이에 있는지 눈에 담아 두세요.',
      '발은 보드에서 떼지 않아요. 캐리지를 조금 밀었다가 돌아올 때까지 골반의 높이를 지켜요.',
    ],
  },
  ankleJump: {
    id: 'specialty-reformer-jumpboard-calf-achilles-cooldown-prance',
    topic: 'heel',
    states: ['한쪽 뒤꿈치를 내리면', '반대쪽을 내리면'],
    observations: [
      '발볼은 보드에 그대로 둬요. 뒤꿈치를 내리는 쪽 다리가 길어지고 반대쪽 무릎이 접혀요.',
      '딛는 쪽을 바꿔도 양쪽 발볼이 같은 곳에 남아요. 무릎이 안팎으로 흔들리지 않는지 봐요.',
    ],
  },
  switchJump: {
    id: 'specialty-reformer-athletic-reformer-jumpboard-single-leg-turnout-land',
    topic: 'support',
    states: ['좁게 딛고', '넓게 딛으면'],
    observations: [
      '발 간격보다 먼저 무릎과 발끝의 방향을 맞춰요. 발은 공중에 있을 때만 자리를 바꿔요.',
      '간격이 넓어져도 무릎은 각자 발끝을 따라가요. 발가락과 발볼에 이어 뒤꿈치까지 닿아요.',
    ],
  },
  arcReach: {
    id: 'specialty-barrel-arc-thoracic-ribcage-opener-reach',
    topic: 'reach',
    states: ['등을 기대고', '두 팔을 뒤로'],
    observations: [
      '골반은 단에, 윗등은 둥근 면에 닿아요. 팔을 들기 전에 허리 뒤쪽에 남은 틈을 느껴 보세요.',
      '팔이 귀 옆으로 갈 때 허리 뒤 틈이 갑자기 커지면 팔을 조금 앞에 둬요.',
    ],
  },
  arcTwist: {
    id: 'specialty-barrel-arc-lip-roll-back-oblique-reach',
    topic: 'rotation',
    states: ['등을 기대면', '사선으로 올라오면'],
    observations: [
      '기구에 등을 대며 양쪽 엉덩이가 단에 닿는지 확인해요.',
      '한쪽 아래 갈비뼈에서 반대편 골반까지의 거리를 줄여요. 양쪽 어깨가 함께 방향을 바꿔요.',
    ],
  },
  arcBike: {
    id: 'specialty-barrel-arc-apex-leg-scissors-bicycle',
    topic: 'support',
    states: ['다리를 엇갈려 뻗고', '한 무릎을 접으면'],
    observations: [
      '양손으로 손잡이를 잡고 골반 뒤쪽을 곡면에 얹어요. 발은 서로 다른 쪽으로 멀어져요.',
      '한쪽 무릎이 접혀도 골반은 처음 닿은 자리에 남아요. 다리가 그리는 원은 골반을 지킬 수 있을 만큼만 키워요.',
    ],
  },
  arcSwan: {
    id: 'specialty-barrel-arc-prone-swan-rocking-prep',
    topic: 'extension',
    states: ['몸을 길게 뻗고', '윗등을 펴면'],
    observations: [
      '골반 앞쪽을 받침에 대고 정수리와 발끝을 멀리 보내요.',
      '시선과 가슴이 함께 올라가요. 턱이 가슴보다 먼저 들리면 조금 낮춰서 다시 뻗어요.',
    ],
  },
  arcSide: {
    id: 'specialty-barrel-arc-side-over-mermaid-lengthen',
    topic: 'side-bend',
    states: ['옆구리를 늘리고', '다시 일어나면'],
    observations: [
      '팔을 귀 옆으로 뻗으면 위쪽 갈비뼈와 골반 사이가 길어져요.',
      '골반은 곡면에 둔 채 위쪽 갈비뼈부터 골반 쪽으로 당겨요. 머리도 몸통을 따라와요.',
    ],
  },
  arcBridge: {
    id: 'specialty-barrel-arc-supported-bridge-articulation',
    topic: 'articulation',
    states: ['뒤꿈치를 얹고', '골반을 들면'],
    observations: [
      '양쪽 뒤꿈치를 살짝 당기는 느낌으로 디뎌요. 기구가 원래 자리에 있는지 먼저 봐요.',
      '윗등과 발이 받쳐 주는 사이로 골반이 올라와요. 내려갈 때는 윗등부터 차례로 닿아요.',
    ],
  },
  arcTeaser: {
    id: 'specialty-barrel-arc-teaser-on-step-balance',
    topic: 'balance',
    states: ['등을 받치고', '몸을 접어 올리면'],
    observations: [
      '허리를 기댄 채 단을 짚고 어느 쪽으로도 몸이 기울지 않는지 봐요.',
      '가슴과 다리가 함께 올라와요. 내려갈 때도 두 곳을 같은 속도로 움직여 등을 부드럽게 기대요.',
    ],
  },
  arcBand: {
    id: 'specialty-barrel-arc-kneeling-chest-expansion-band',
    topic: 'scapula',
    states: ['허벅지 앞을 대고', '밴드를 당기면'],
    observations: [
      '두 무릎으로 몸을 받치고 허벅지 앞을 둥근 면에 살짝 대요.',
      '양팔을 골반 뒤쪽으로 보낸 채 고개를 조금 돌려 봐요. 손이 같이 움직이면 고개를 덜 돌려요.',
    ],
  },
  arcHeel: {
    id: 'specialty-barrel-arc-prone-grasshopper-beats',
    topic: 'rotation',
    states: ['다리를 뻗고', '뒤꿈치를 모으면'],
    observations: [
      '골반 앞쪽에 받침이 닿아요. 다리를 살짝 들고 발끝을 멀리 뻗어요.',
      '허벅지를 조금 바깥으로 돌리면서 두 뒤꿈치를 모아요. 허리를 젖혀 발을 더 높이 들지 않아요.',
    ],
  },
  arcCircle: {
    id: 'specialty-barrel-arc-side-lying-leg-circles-decompression',
    topic: 'rotation',
    states: ['위쪽 다리를 뻗고', '작은 원을 돌면'],
    observations: [
      '아래팔로 받침을 감싸요. 위쪽 발뒤꿈치를 멀리 보내며 골반이 놓인 자리를 기억해요.',
      '발뒤꿈치로 작은 원을 그려요. 방향을 바꿔도 골반이 앞뒤로 구르지 않는 크기를 찾아요.',
    ],
  },
  arcHinge: {
    id: 'specialty-barrel-arc-standing-calf-hamstring-hinge',
    topic: 'hinge',
    states: ['한 발을 올리고', '엉덩이를 뒤로'],
    observations: [
      '발볼은 경사면 위, 뒤꿈치는 그 아래에 둬요. 발끝이 이미 들린 상태예요.',
      '발이 있던 곳은 그대로 두고 엉덩이를 뒤로 보내요. 등을 길게 유지한 채 골반에서 몸을 접어요.',
    ],
  },
  arcHip: {
    id: 'specialty-barrel-arc-supine-hip-flexor-psoas-release',
    topic: 'lever',
    states: ['무릎을 가볍게 안고', '반대 발을 멀리'],
    observations: [
      '한 무릎을 안고 골반 아래에 닿는 둥근 면을 느껴요.',
      '반대 발을 낮출수록 골반이 기울기 쉬워요. 허리가 들리기 전이라면 뒤꿈치가 바닥에서 떨어져 있어도 괜찮아요.',
    ],
  },
  arcBalls: {
    id: 'specialty-barrel-small-barrel-arm-weights-chest-opener',
    topic: 'reach',
    states: ['공을 위로 들고', '양팔로 반원을 그리면'],
    observations: [
      '윗등을 배럴에 기댄 뒤 두 손에 가벼운 공을 하나씩 들어요.',
      '손이 머리 너머로 갈수록 가슴 아래쪽을 살펴요. 갈비뼈가 들리기 전에 방향을 바꿔요.',
    ],
  },
  arcRoll: {
    id: 'specialty-barrel-spiral-wave-barrel-arch-to-curl-windmill',
    topic: 'articulation',
    states: ['오른팔을 돌리고', '왼쪽으로 일어나면'],
    observations: [
      '오른손이 머리 위를 지나갈 때 등을 둥근 면에 기대요. 손끝을 놓치지 않게 시선을 옮겨요.',
      '등을 왼쪽 사선으로 둥글게 말아 올라와요. 다음에는 팔과 일어나는 방향을 바꿔요.',
    ],
  },
  arcBreathe: {
    id: 'specialty-barrel-desk-reset-barrel-pillow-supported-chest-expansion',
    topic: 'extension',
    states: ['팔을 Y자로', '팔꿈치를 W자로'],
    observations: [
      '위를 향해 두 팔을 비스듬히 뻗어요. 뒤통수가 쿠션에서 떠오르지 않게 해요.',
      '팔꿈치를 접어 옆구리 쪽으로 내리며 가슴을 열어요. 쿠션은 계속 머리를 받쳐요.',
    ],
  },
  singleStrap: {
    id: 'specialty-reformer-sport-runner-supine-strap-reciprocal-psoas-march',
    topic: 'lever',
    states: ['한쪽 무릎을 들고', '반대발로 끈을 밀면'],
    observations: [
      '끈은 한 발에만 걸어요. 반대 무릎은 골반 위에서 구부려 두고 허리 뒤에 남은 틈을 느껴 봐요.',
      '끈을 건 다리가 뻗으면 반대쪽 무릎은 몸으로 다가와요. 양쪽 골반이 번갈아 들리지 않는지 봐요.',
    ],
  },
  boxRotate: {
    id: 'specialty-reformer-sport-golfer-reformer-shortbox-twist-and-reach',
    topic: 'rotation',
    states: ['정면으로 앉고', '막대와 가슴을 함께'],
    observations: [
      '숏박스 위에 앉아 두 발을 고정해요. 위에서 내려다보면 막대와 어깨가 나란해요.',
      '어깨와 막대가 함께 한쪽으로 돌아가요. 그다음에야 사선 뒤로 살짝 기울여요. 발은 같은 자리에 남아요.',
    ],
  },
  diagonal: {
    id: 'specialty-reformer-konnector-single-rope-diagonal-arm-leg-sling',
    topic: 'support',
    states: ['손과 발을 들고', '대각선으로 뻗으면'],
    observations: [
      '오른손과 왼발이 각각 어느 끈에 닿아 있는지 봐요. 어깨와 골반은 캐리지에 둬요.',
      '한 줄에 연결된 두 고리를 함께 내려요. 손과 발 중 한쪽에서만 끈이 느슨해지는지 확인해요.',
    ],
  },
  kFeet: {
    id: 'specialty-reformer-konnector-reciprocal-feet-walking-equalizer',
    topic: 'slide',
    states: ['한 다리가 내려가고', '두 다리가 바뀌면'],
    observations: [
      '두 발에 고리를 걸고 다리를 높이 들어요. 두 다리가 벌어질 때 캐리지가 있던 자리를 봐요.',
      '한쪽이 내린 만큼 다른 쪽이 올라와요. 다리를 바꿀 때도 캐리지가 크게 움직이지 않는지 살펴요.',
    ],
  },
  kRow: {
    id: 'specialty-reformer-konnector-seated-oblique-sling-row-reach',
    topic: 'rotation',
    states: ['앞으로 뻗고', '두 팔을 교대하면'],
    observations: [
      '위에서 보면 한 손이 앞에 있고 반대쪽 팔꿈치가 옆구리에 와요. 어깨선도 조금 기울어 보일 거예요.',
      '가슴이 정면을 지날 때 두 손의 위치가 바뀌어요. 한쪽 어깨만 귀 쪽으로 올라가지 않게 해요.',
    ],
  },
  glide: {
    id: 'specialty-reformer-corealign-upright-reciprocal-gait-stride',
    topic: 'slide',
    states: ['앞발로 딛고', '뒷발을 밀면'],
    observations: [
      '두 손으로 풋바를 잡고 앞발에 몸을 실어요. 골반이 앞발에서 얼마나 떨어져 있는지 봐요.',
      '뒷발이 캐리지와 함께 멀어져요. 골반까지 뒤로 따라가면 캐리지를 조금 덜 밀어요.',
    ],
  },
  glideHinge: {
    id: 'specialty-reformer-corealign-standing-arabesque-hinge-glide',
    topic: 'hinge',
    states: ['앞발은 바닥에', '엉덩이를 접으면'],
    observations: [
      '바닥에 닿은 뒤꿈치와 캐리지에 닿은 반대 발끝을 봐요. 두 손은 높은 바를 짚어요.',
      '앞쪽 고관절에서 몸을 접어요. 뒤로 보낸 발을 따라 골반이 옆으로 돌아가지 않게 해요.',
    ],
  },
  glideKnee: {
    id: 'specialty-reformer-corealign-plank-alternating-cart-march',
    topic: 'slide',
    states: ['몸을 길게 펴고', '한 무릎만 당기면'],
    observations: [
      '두 손은 높은 바에, 한 발은 고정된 발판에 둬요. 반대발만 캐리지에 올려요.',
      '캐리지에 있는 다리만 접으면 무릎이 가슴에 가까워져요. 등과 골반의 높이가 얼마나 달라지는지 봐요.',
    ],
  },
  rollerBand: {
    id: 'specialty-mat-motr-roller-supine-balance-arm-sweep',
    topic: 'roller',
    states: ['롤러에 기대고', '손을 내리면'],
    observations: [
      '뒤통수와 골반이 긴 롤러 위에 함께 닿아요. 발밑에 건 밴드의 양끝을 잡아요.',
      '양손을 골반 옆에 내려요. 어깨가 한쪽부터 낮아지면 양손이 내려오는 속도를 맞춰요.',
    ],
  },
  bandBalance: {
    id: 'specialty-mat-motr-standing-roller-calf-balance-row',
    topic: 'balance',
    states: ['한 발을 앞에 두고', '가슴 쪽으로 당기면'],
    observations: [
      '두 발을 앞뒤로 딛고 서요. 좌우로 흔들린다면 발의 간격을 조금 넓혀요.',
      '팔꿈치를 뒤로 당기면서 몸통이 어느 쪽으로 기우는지 느껴 봐요. 앞발을 바꾼 뒤 같은 동작으로 비교해요.',
    ],
  },
  kBalance: {
    id: 'specialty-reformer-konnector-asymmetric-single-leg-squat-row',
    topic: 'hinge',
    states: ['한 발로 기울이고', '몸을 세우며 당기면'],
    observations: [
      '한 발을 딛고 반대 손으로 고리를 잡아요. 엉덩이가 뒤로 가면 끈을 잡은 팔이 길어져요.',
      '디딘 발로 바닥을 밀어 몸을 세워요. 팔꿈치가 옆구리에 올 때 무릎도 발끝 방향을 유지하는지 봐요.',
    ],
  },
  bandSide: {
    id: 'specialty-mat-motr-side-plank-roller-band-abduction',
    topic: 'support',
    states: ['아래팔과 무릎을 대고', '위쪽 팔을 뻗으면'],
    observations: [
      '팔꿈치 아래와 무릎으로 매트를 눌러요. 한쪽 무릎 아래에 밴드 끝이 고정돼 있어요.',
      '골반을 들고 손을 사선으로 뻗으면 밴드의 양끝이 멀어져요. 손이 돌아올 때도 골반이 처지지 않게 해요.',
    ],
  },
  glideTurn: {
    id: 'specialty-reformer-corealign-rotational-cart-torso-twist',
    topic: 'rotation',
    states: ['앞발에 체중을 싣고', '가슴을 돌리면'],
    observations: [
      '앞발을 바닥에 두고 뒷발은 캐리지에 얹어요. 두 손을 가슴 앞에서 모아요.',
      '가슴이 앞다리 쪽으로 돌아가도 캐리지와 앞무릎은 같은 곳에 남아요. 아래쪽은 움직이지 않는지 함께 봐요.',
    ],
  },
} as const satisfies Record<string, StudioComparison>;

export type Scene = keyof typeof comparisons;
const family = new Map<string, Scene>(
  (Object.keys(comparisons) as Scene[]).map((key) => [comparisons[key].id, key]),
);
export function studioIllustration(id: string, topic: Concept): Scene | undefined {
  const scene = family.get(id.split('--')[0]);
  if (!scene) return;
  if (comparisons[scene].topic === topic) return scene;
  // The variations emphasise a different part of these two pedal sequences.
  if (
    id.includes('--') &&
    ((scene === 'proneSwim' && topic === 'scapula') ||
      (scene === 'heelPedals' && topic === 'balance'))
  )
    return scene;
}
