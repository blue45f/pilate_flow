import type { PilatesExercise } from '../../types/pilates';
import { pushThroughLoad } from '../../utils/pushThroughAttachment';
import { comparisons as studios, studioIllustration } from './illustrations/comparisons';
import { concepts } from './concepts';
import { studioSetupKind } from './equipment';
import type { Concept, LessonSource } from './types';

type Pair = readonly [string, string];
interface Comparison {
  readonly states: Pair;
  readonly observations: Pair;
  readonly title?: string;
  readonly reason?: string;
  readonly source?: LessonSource;
}

const contactStates = ['닿는 곳', '받치는 범위'] as const;
const surfaces = (first: string, second: string): Comparison => ({
  states: contactStates,
  observations: [first, second],
});

const bandTest = {
  label: '밴드의 길이와 당기는 힘을 비교한 실험',
  url: 'https://pubmed.ncbi.nlm.nih.gov/27190465/',
  scope: 'principle',
} as const;

const barSource = {
  label: '밸런스드 바디 · 푸시스루 바의 상단과 하단 스프링',
  url: 'https://contrology.pilates.com/products/push-through-bar-spring',
  scope: 'equipment',
} as const;

const comparisons = {
  band: {
    title: '밴드를 늘리면 어느 쪽으로 당길까요?',
    reason:
      '팽팽한 밴드는 양쪽 끝을 서로 가까운 쪽으로 당겨요. 두 끝을 벌릴 때는 저항이 되고, 다시 모을 때는 움직임을 도와요.',
    states: ['늘어날 때', '짧아질 때'],
    observations: [
      '두 점이 멀어져도 밴드는 안쪽으로 당겨요.',
      '두 점이 가까워질 때도 밴드가 팽팽하면 안쪽으로 당겨요.',
    ],
    source: bandTest,
  },
  loop: {
    title: '고리 밴드를 벌리면 어디로 당길까요?',
    reason:
      '고리를 안에서 벌리면 밴드가 늘어나요. 같은 고리를 더 벌릴수록 양쪽을 안으로 당기는 힘이 커져요.',
    states: ['벌어질 때', '모일 때'],
    observations: [
      '두 점은 멀어지고, 고리 밴드는 두 점을 서로 당겨요.',
      '두 점이 가까워져도 고리가 팽팽하면 당기는 방향은 그대로예요.',
    ],
    source: bandTest,
  },
  upperSpring: {
    title: '위에 건 스프링은 바를 어디로 당길까요?',
    reason:
      '늘어난 스프링은 위쪽 고정점을 향해 바를 당겨요. 바가 고정점에서 멀어질 때는 저항이 되고, 가까워질 때는 움직임을 도와요.',
    states: ['늘어날 때', '짧아질 때'],
    observations: [
      '바가 아래로 움직일 때 스프링은 위로 당겨요.',
      '바가 위로 움직일 때도 스프링은 위로 당겨요.',
    ],
    source: barSource,
  },
  lowerSpring: {
    title: '아래에 건 스프링은 바를 어디로 당길까요?',
    reason:
      '늘어난 스프링은 아래쪽 고정점을 향해 바를 당겨요. 바가 고정점에서 멀어질 때는 저항이 되고, 가까워질 때는 움직임을 도와요. 강사가 안전장치와 바를 먼저 확인해요.',
    states: ['늘어날 때', '짧아질 때'],
    observations: [
      '바가 위로 움직일 때 스프링은 아래로 당겨요.',
      '바가 아래로 움직일 때도 스프링은 아래로 당겨요.',
    ],
    source: barSource,
  },
  center: {
    title: '무게중심에서 내린 선이 어디에 닿나요?',
    reason:
      '자세를 멈췄을 때 무게중심에서 아래로 선을 그어 봐요. 그 선이 몸을 받치는 범위의 끝에 가까울수록 그쪽으로 더 기울 여유가 줄어요.',
    states: ['가운데', '가장자리 쪽'],
    observations: [
      '점선 양쪽에 초록색 영역이 비슷하게 남아요.',
      '점선이 오른쪽으로 옮겨가면 오른쪽 여유가 줄어요.',
    ],
  },
  footSpring: {
    title: '페달을 누르는 힘을 줄이면 어떻게 될까요?',
    reason:
      '발로 누를 때는 스프링이 페달을 위로 밀어요. 발에 실은 무게를 덜면 그 힘이 페달을 다시 올려요. 올라오는 동안에도 발이 닿는 자리를 유지하면 속도를 조절하기 쉬워요.',
    states: ['페달을 누르면', '누르는 힘을 덜면'],
    observations: [
      '페달이 낮아지며 두 스프링이 짧아져요. 스프링이 미는 방향은 위쪽이에요.',
      '발바닥에 닿은 페달이 스프링과 함께 위로 돌아와요.',
    ],
    source: {
      label: '밸런스드바디 · 풋 코렉터의 구조',
      url: 'https://www.pilates.com/products/pilates-foot-corrector/',
      scope: 'equipment',
    },
  },
  neck: {
    title: '머리와 몸통이 같이 기울면 어떤 선이 보일까요?',
    reason:
      '옆모습에서 귀와 어깨를 이은 선과 몸통이 이루는 각도를 비교해요. 그림은 두 점이 함께 움직이는 원리만 보여 줘요.',
    states: ['앉은 옆모습', '뒤로 기울 때'],
    observations: [
      '귀와 어깨가 위아래로 놓여 있어요. 엉덩이는 의자에 닿아 있어요.',
      '골반을 중심으로 몸이 기울면 귀와 어깨를 잇는 선도 같이 기울어요.',
    ],
  },
  tower: {
    states: ['무릎이 굽을 때', '무릎이 펴질 때'],
    observations: [
      '발이 닿은 가로대 양끝이 두 기둥을 따라 내려와 있어요.',
      '가로대는 바닥과 나란히 올라가요. 초록색 기둥을 기준으로 높이를 비교해요.',
    ],
  },
  monkey: {
    states: ['발볼', '뒤꿈치'],
    observations: [
      '발볼이 바에 닿은 지점부터 봐요. 발의 옆모습을 확대했어요.',
      '발볼이 같은 자리에 있을 때 발목이 움직이면 뒤꿈치의 높이가 바뀌어요.',
    ],
  },
  outside: {
    title: '링 안에 다리를 넣으면 힘은 어느 쪽으로 향할까요?',
    reason:
      '다리 바깥쪽으로 링을 밀면 링이 넓어져요. 원래 모양으로 돌아가려는 링은 두 다리를 안쪽으로 밀어요.',
    states: ['링 안쪽에 대기', '바깥으로 밀기'],
    observations: [
      '두 다리가 링 안쪽 패드에 닿아 있어요.',
      '다리가 바깥으로 밀 때 링은 반대로 안쪽으로 밀어요.',
    ],
  },
  inside: {
    title: '링을 사이에 두고 누르면 힘은 어떻게 바뀔까요?',
    reason:
      '다리로 링을 안쪽으로 누르면 링은 두 다리를 바깥쪽으로 밀어요. 누르는 힘을 줄이면 패드 사이가 다시 멀어져요.',
    states: ['사이에 끼우기', '살짝 누르기'],
    observations: [
      '양쪽 다리가 링 바깥의 패드에 닿아 있어요.',
      '주홍색은 다리가 미는 방향, 초록색은 링이 되미는 방향이에요.',
    ],
  },
  brace: {
    title: '링의 두 패드는 얼마나 떨어져 있나요?',
    reason:
      '링을 받치는 두 곳의 간격에 따라 링의 모양이 달라져요. 다른 부위가 움직일 때도 패드 사이를 보면 힘이 달라졌는지 가늠할 수 있어요.',
    states: ['패드 위치', '패드 간격'],
    observations: [
      '링을 받치는 두 지점을 연결해 봐요.',
      '패드 사이가 비슷하게 유지되면 링의 납작한 정도도 일정해요.',
    ],
  },
  chair: {
    title: '페달을 내릴 때 스프링은 어느 쪽으로 당길까요?',
    reason:
      '그림처럼 위에 건 스프링은 페달이 내려갈 때 늘어나요. 누르는 힘을 덜면 스프링이 페달을 다시 올리는 쪽으로 당겨요.',
    states: ['페달이 내려갈 때', '페달이 올라올 때'],
    observations: [
      '페달은 내려가고 스프링은 위쪽 고정점을 향해 당겨요.',
      '페달이 올라올 때도 스프링이 당기는 쪽은 같아요.',
    ],
  },
  split: {
    title: '번갈아 누르면 두 페달의 높이가 어떻게 바뀔까요?',
    reason:
      '좌우로 나뉜 페달은 따로 움직여요. 한쪽을 누를 때와 반대쪽을 누를 때 어느 쪽이 더 낮은지 비교해 봐요.',
    states: ['한쪽을 누를 때', '반대쪽을 누를 때'],
    observations: [
      '그림 왼쪽 페달이 오른쪽보다 낮아요.',
      '누르는 쪽이 바뀌면 오른쪽 페달이 더 낮아요.',
    ],
  },
  singlePedal: {
    title: '한쪽 페달만 움직이면 높이가 어떻게 달라질까요?',
    reason:
      '분리된 페달은 한쪽만 내릴 수 있어요. 움직이지 않는 페달을 기준으로 삼으면 반대쪽이 오르내리는 폭이 보여요.',
    states: ['한쪽이 내려갈 때', '같은 쪽이 올라올 때'],
    observations: [
      '그림 왼쪽 페달만 내려가서 두 페달의 높이가 달라져요.',
      '같은 페달이 다시 올라오면 높이 차가 줄어요.',
    ],
  },
  teaserMat: {
    title: '티저에서 몸통이 매트에 닿는 곳은 어떻게 달라질까요?',
    reason: '등을 대고 시작하는 티저에서는 몸통을 들어 올리면서 골반 뒤쪽이 몸통의 주된 받침이 돼요. 아래 그림은 주요 접촉점의 개념도이며 실제 압력이나 접촉 면적을 측정한 값은 아니에요.',
    states: ['누워 준비할 때', '들어 균형을 잡을 때'],
    observations: [
      '윗등과 골반 뒤쪽이 매트에 닿는 준비 자세를 비교해요.',
      '몸통을 들면 골반 뒤쪽의 좁은 범위에 주된 받침이 모여요.',
    ],
  },
  rollingMat: {
    title: '구르는 동안 몸통이 닿는 곳은 어떻게 바뀔까요?',
    reason: '앉아서 균형을 잡을 때와 등을 둥글게 말아 구르는 동안 받침이 바뀌어요. 그림은 주요 접촉점을 비교하는 개념도이지 실제 압력 측정값은 아니에요.',
    states: ['앉아 균형 잡을 때', '등을 둥글게 굴릴 때'],
    observations: [
      '발이 떠 있는 동안 골반 뒤쪽이 주된 받침이에요.',
      '구르는 중에는 둥근 등 쪽으로 접촉이 옮겨가요.',
    ],
  },
  seated: surfaces(
    '위에서 내려다본 앉은 자리예요. 좌우 엉덩이가 닿은 두 곳을 짚어 봐요.',
    '두 곳 사이가 바닥에 몸을 기댈 수 있는 범위에 들어와요. 손발을 짚으면 범위가 더 넓어져요.',
  ),
  shins: surfaces(
    '무릎 아래부터 정강이까지 받쳐 주는 두 줄을 위에서 본 모습이에요.',
    '두 정강이 사이까지 지지면이 돼요. 발과 손을 짚는 위치에 따라서도 달라져요.',
  ),
  knees: surfaces(
    '네발기기의 두 손바닥과 두 무릎을 위에서 봐요.',
    '네 점을 이으면 몸통을 받쳐 주는 영역이 보여요. 한 점이 떨어지면 그 영역도 달라져요.',
  ),
  plank: surfaces(
    '두 손바닥과 두 발의 앞쪽을 바닥에 댄 예시예요.',
    '손에서 발까지 길게 이어져요. 몸을 한쪽으로 옮기면 어느 지점에 가까워질지 봐요.',
  ),
  elbows: surfaces(
    '두 아래팔과 발끝으로 몸을 받치는 모습을 위에서 봐요.',
    '팔꿈치부터 손까지 바닥에 대면 손만 댈 때보다 팔이 닿는 곳이 길어져요.',
  ),
  sideArm: surfaces(
    '몸 옆에서 팔과 다리로 받치는 예시예요. 위에서 보면 두 곳이 멀리 떨어져 있어요.',
    '팔과 다리를 이으면 길고 좁은 영역이 돼요. 실제 폭은 받치는 곳에 따라 달라져요.',
  ),
  back: surfaces(
    '누운 몸을 위에서 본 예시예요. 양쪽 윗등과 골반 뒤가 닿은 곳을 봐요.',
    '등과 골반이 함께 닿으면 그 사이까지 몸을 받치는 범위에 들어와요.',
  ),
  bridge: surfaces(
    '골반이 들린 동안 윗등과 발이 매트에 닿은 모습을 위에서 봐요.',
    '윗등에서 양발까지 이어진 영역 안에 골반이 떠 있어요. 발의 간격에 따라 영역도 달라져요.',
  ),
  side: surfaces(
    '옆으로 기댄 몸에서 아래쪽 몸통과 골반이 닿는 자리를 봐요.',
    '등을 대고 누울 때보다 몸통이 닿는 폭이 좁아요. 팔이나 다리로 받치면 범위가 달라져요.',
  ),
  front: surfaces(
    '엎드린 몸의 앞쪽을 위에서 봐요. 골반 앞과 허벅지가 받침에 닿은 예시예요.',
    '받치는 곳이 옆으로 얼마나 넓은지 봐요. 손을 짚으면 앞쪽으로도 범위가 달라져요.',
  ),
} as const satisfies Record<string, Comparison>;

export type IllustrationKind = keyof typeof comparisons;

const outside = new Set(['ex-footwork-02', 'world-mat-circle-outer-thigh-abduction']);
const inside = new Set([
  'ex-global-reformer-01',
  'world-mat-circle-supine-hundred',
  'world-mat-circle-inner-thigh-press',
  'specialty-mat-barre-standing-magiccircle-releve-thigh-pulse',
  'original-reformer-parallel-footwork--var-circle',
  'original-reformer-supported-bridge--var-circle',
  'original-mat-bridge--var-circle',
  'original-cadillac-seated-roll-back--var-circle',
  'original-mat-chest-lift--var-circle',
  'ex-global-reformer-02--var-circle',
  'crawled-mat-rolling-like-a-ball--var-circle',
  'crawled-barrel-shortbox-roundback--var-circle',
  'world-mat-double-straight-leg-stretch--var-circle',
  'world-mat-teaser-two--var-circle',
  'world-mat-miniball-oblique-twist--var-circle',
  'world-reformer-reformer-supine-lat-pulldown--var-circle',
  'world-barrel-barrel-layout-extension--var-circle',
]);

// These lessons compare one pedal with the other at rest, including their variations.
const singlePedal = new Set([
  'specialty-chair-split-chair-kneeling-thread-the-needle',
  'specialty-chair-split-chair-side-lying-split-oblique-press',
  'specialty-chair-split-chair-seated-scapular-shrug-isolation',
  'specialty-chair-split-chair-standing-forward-lunge-pedal-pulse',
  'specialty-chair-split-chair-seated-adductor-cross-press',
]);

function support(exercise: PilatesExercise): IllustrationKind | undefined {
  const id = exercise.id.split('--')[0];
  // These known catalog movement cues explicitly describe changing contacts.
  // A starting-position tag alone cannot determine all phases. Do not
  // propagate these movement-specific diagrams to unverified variants.
  if (exercise.apparatus === 'mat' && exercise.bodyPosition === 'supine' &&
      ['crawled-mat-teaser-classic', 'world-mat-teaser-three'].includes(exercise.id))
    return 'teaserMat';
  if (exercise.apparatus === 'mat' && exercise.bodyPosition === 'seated' &&
      exercise.id === 'crawled-mat-rolling-like-a-ball')
    return 'rollingMat';
  if (/side-plank|copenhagen|reformer-star$/.test(id)) return 'sideArm';
  if (/forearm-plank|wheelbarrow-forearm/.test(id)) return 'elbows';
  if (
    /leg-pull-front|long-stretch$|bear-(hover|crawl)|plank-shoulder-tap|knees-off|handstand-prep|^ex-plank-01$|mountain-climber|alternating-bear-press/.test(
      id,
    )
  )
    return 'plank';
  if (exercise.blockCategory === 'bridging' && exercise.bodyPosition === 'supine') return 'bridge';
  switch (exercise.bodyPosition) {
    case 'quadruped':
      return 'knees';
    case 'prone':
      return 'front';
    case 'supine':
      return 'back';
    case 'kneeling':
      return 'shins';
    case 'seated':
      return 'seated';
    case 'side-lying':
      return 'side';
  }
}

export function illustrationKind(
  exercise: PilatesExercise,
  topic: Concept,
): IllustrationKind | undefined {
  const kit = studioSetupKind(exercise.id);
  const root = exercise.id.split('--')[0];
  if (topic === 'spring') {
    if (kit === 'foot') return 'footSpring';
    const load = exercise.apparatus === 'cadillac' && pushThroughLoad(exercise.id);
    if (load === 'lower') return 'lowerSpring';
    if (load === 'upper') return 'upperSpring';
    if (
      exercise.props.some((prop) => prop.endsWith('band')) &&
      ['mat', 'barrel'].includes(exercise.apparatus)
    )
      return exercise.props.includes('loop-band') ? 'loop' : 'band';
  }
  if (topic === 'balance' && (exercise.bodyPosition !== 'standing' || exercise.isUnilateral))
    return 'center';
  if (topic === 'hinge' && kit === 'neck') return 'neck';
  if (topic === 'heel' && kit === 'monkey') return 'monkey';
  if (topic === 'support' && kit === 'tower') return 'tower';
  if (topic === 'ring') {
    if (outside.has(root)) return 'outside';
    if (inside.has(exercise.id) || inside.has(root)) return 'inside';
    if (root.includes('hamstring-compass') || root.endsWith('supine-single-leg-stretch-press'))
      return 'brace';
  }
  if (
    topic === 'spring' &&
    exercise.apparatus === 'chair' &&
    !['foot', 'chair'].includes(kit ?? '')
  ) {
    if (kit === 'split') return singlePedal.has(root) ? 'singlePedal' : 'split';
    return 'chair';
  }
  if (topic === 'support') return support(exercise);
}

export function comparisonFor(topic: Concept, exercise?: PilatesExercise) {
  const kind = exercise && illustrationKind(exercise, topic);
  const scene = exercise && studioIllustration(exercise.id, topic);
  const tailored: Comparison | undefined = scene ? studios[scene] : kind && comparisons[kind];
  return { ...concepts[topic], ...tailored, kind, scene };
}
