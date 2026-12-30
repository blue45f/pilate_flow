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

const barSource={
  label:'밸런스드 바디 · 푸시스루 바의 상단과 하단 스프링',
  url:'https://contrology.pilates.com/products/push-through-bar-spring',
  scope:'equipment',
} as const;

const comparisons = {
  band: {
    title: '밴드의 두 지점이 멀어지면 어떻게 될까요?',
    reason: '같은 밴드를 더 늘리면 당기는 힘이 커져요. 돌아올 때는 밴드가 짧아지려는 방향과 움직이는 방향이 같아요.',
    states: ['늘어날 때', '짧아질 때'],
    observations: [
      '두 점이 멀어질 때 밴드는 안쪽으로 당겨요.',
      '두 점이 가까워질 때에도 팽팽한 밴드는 안쪽으로 당겨요.',
    ],
    source: bandTest,
  },
  loop: {
    title:'고리 밴드가 벌어질 때 어디로 당길까요?',
    reason:'밴드 안쪽을 두 곳에서 벌리면 밴드는 두 곳을 서로 가까운 쪽으로 당겨요. 같은 밴드라도 얼마나 늘어났는지에 따라 당기는 힘이 달라져요.',
    states:['간격 벌리기','간격 좁히기'],
    observations:[
      '두 점이 멀어질 때 고리는 양쪽을 안으로 당겨요.',
      '고리가 팽팽한 동안에는 가까워지는 두 점을 계속 안으로 당겨요.',
    ],
    source: bandTest,
  },
  upperSpring: {
    title:'스프링을 위에 걸면 바를 어느 쪽으로 당길까요?',
    reason:'늘어난 스프링은 위쪽 고정점을 향해 바를 당겨요. 고정점에서 멀어질 때는 움직임을 막고, 가까워질 때는 돌아오는 움직임을 도와요.',
    states:['길어질 때','짧아질 때'],
    observations:[
      '위에 건 스프링이 늘어날 때도 바를 위쪽으로 당겨요.',
      '스프링이 짧아지며 바가 위쪽 고정점에 가까워져요.',
    ],
    source:barSource
  },
  lowerSpring: {
    title:'스프링을 아래에 걸면 바를 어느 쪽으로 당길까요?',
    reason:'늘어난 스프링은 아래쪽 고정점을 향해 바를 당겨요. 바가 멀어질 때는 저항이 되고, 돌아올 때는 바를 끌어당겨요. 강사가 안전장치와 바를 먼저 확인해요.',
    states:['길어질 때','짧아질 때'],
    observations:[
      '아래에 건 스프링이 늘어날 때도 바를 아래쪽으로 당겨요.',
      '스프링이 짧아지며 바가 아래쪽 고정점에 가까워져요.',
    ],
    source:barSource
  },
  center: {
    title:'몸을 받치는 범위 안에서 중심은 어디에 있나요?',
    reason:'움직임을 멈췄을 때 무게중심에서 수직으로 내린 선을 생각해 보세요. 이 선이 받치는 범위 끝에 가까워질수록 그쪽으로 기울 수 있는 여유가 줄어요.',
    states:['가운데에 있을 때','가장자리로 옮길 때'],
    observations:[
      '점선은 무게중심에서 내린 선이에요. 양옆으로 초록색 영역이 남아요.',
      '점선이 한쪽 가장자리에 가까워져요. 자세에 따라 실제로 받치는 곳은 달라요.',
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
    states: ['페달이 내려갈 때', '페달이 올라올 때'],
    observations: [
      '이 예에서는 페달이 내려가며 스프링이 늘어나요. 스프링은 위로 당겨요.',
      '스프링이 짧아지며 페달을 올려 줘요. 움직이는 사람이 돌아오는 속도를 조절해요.',
    ],
  },
  split: {
    states: ['왼쪽 페달', '오른쪽 페달'],
    observations: [
      '한쪽이 내려가고 반대쪽은 올라와 있어요. 각 페달은 따로 움직여요.',
      '돌아오는 쪽과 내려가는 쪽이 바뀌어요. 두 페달의 높이를 비교해요.',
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

function support(exercise: PilatesExercise): IllustrationKind | undefined {
  const id = exercise.id.split('--')[0];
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
  if (topic === 'balance' && (exercise.bodyPosition !== 'standing' || exercise.isUnilateral)) return 'center';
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
    return kit === 'split' && /reciprocal|alternating/.test(root) ? 'split' : 'chair';
  }
  if (topic === 'support') return support(exercise);
}

export function comparisonFor(topic: Concept, exercise?: PilatesExercise) {
  const kind = exercise && illustrationKind(exercise, topic);
  const scene = exercise && studioIllustration(exercise.id, topic);
  const tailored: Comparison | undefined = scene ? studios[scene] : kind && comparisons[kind];
  return { ...concepts[topic], ...tailored, kind, scene };
}
