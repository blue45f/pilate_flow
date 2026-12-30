import notes from '../../../specialtyGuide/notes/classical-34';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-mat-classical-one-leg-circle-control': {
    concept: 'rotation',
    question: '원이 어느 쪽으로 갈 때 골반이 뜨나요?',
    explanation:
      '든 다리가 몸을 가로지를 때 반대쪽 골반이 따라 들릴 수 있어요. 바닥에 남은 뒤꿈치와 골반이 닿아 있는 만큼만 원을 그려요.',
    anchor: '바닥에 남는 쪽 골반과 뒤꿈치',
    moving: '위로 뻗은 다리의 허벅지와 발끝',
    check: '발이 가운데를 지날 때 양쪽 엉덩이에 실린 무게를 비교해요.',
    sources: [ref.legCircle],
  },
  'specialty-mat-classical-rolling-like-a-ball-c-curve': {
    concept: 'articulation',
    question: '뒤꿈치와 엉덩이 사이를 왜 그대로 둘까요?',
    explanation:
      '무릎을 갑자기 펴면 다리를 차는 힘으로도 일어날 수 있어요. 두 곳의 간격을 지키면 둥근 등으로 구르는 흐름을 느끼기 쉬워요.',
    anchor: '발목 앞을 감싼 양손과 둥근 등',
    moving: '골반 뒤에서 어깨뼈 아래까지 옮겨 가는 접촉점',
    check: '다시 앉았을 때 두 발이 바닥에 급히 떨어지지 않는지 봐요.',
    sources: [ref.rolling, ref.head],
  },
  'specialty-mat-classical-spine-stretch-forward-wall': {
    concept: 'articulation',
    question: '손끝을 멀리 뻗으면서 배는 왜 뒤로 당길까요?',
    explanation:
      '배와 손이 같이 나가면 몸통이 한 덩어리로 기울어요. 손끝과 배 사이를 벌리면 골반 위에서 등을 차례로 말 수 있어요.',
    anchor: '매트에 닿은 두 엉덩이',
    moving: '앞으로 뻗는 손끝과 차례로 굽는 등',
    check: '일어날 때 허리 아래가 먼저 세워지고 머리는 나중에 올라오는지 봐요.',
    sources: [ref.spineForward],
  },
  'specialty-mat-classical-open-leg-rocker-prep-balance': {
    concept: 'balance',
    segment: '강사와 준비 후 관찰',
    question: '굴렀다가 V자로 돌아올 때 언제 가슴을 펼까요?',
    explanation:
      '뒤로 갈 때 등을 펴면 곡선이 끊겨 목 쪽으로 넘어가기 쉬워요. 다시 앉는 지점에서 가슴이 열려야 다리와 몸통 사이에 균형이 잡혀요.',
    anchor: '종아리나 발목을 잡은 양손',
    moving: '뒤로 구르는 등과 다시 열리는 가슴',
    check: '무게가 어깨뼈 아래를 넘지 않는지 강사와 먼저 확인해요.',
    cue: '등으로 구르고 앉는 자리에서 가슴을 펴요',
    sources: [ref.openRocker, ref.stability],
  },
  'specialty-mat-classical-the-saw-spiral-reach': {
    concept: 'rotation',
    question: '손이 발 바깥으로 갈 때 반대 엉덩이는 어떻게 둘까요?',
    explanation:
      '한쪽 엉덩이까지 들면 팔은 더 멀리 가도 가슴이 얼마나 돌았는지 알기 어려워요. 두 엉덩이를 남기고 가슴이 향한 쪽으로 뻗어요.',
    anchor: '매트에 닿은 양쪽 엉덩이',
    moving: '돌아간 가슴과 반대 발 바깥으로 뻗는 손',
    check: '손이 돌아오기 전에 등부터 세워지는지 봐요.',
    sources: [ref.saw],
  },
  'specialty-mat-classical-neck-pull-hinge-articulation': {
    concept: 'articulation',
    segment: '뒤로 기울여 내려오는 부분',
    question: '뒤로 기울이는 것과 등을 말아 내리는 건 어떻게 다를까요?',
    explanation:
      '처음에는 허리부터 머리까지 한 줄로 기울어요. 그다음 골반 뒤에서부터 매트와 만나는 곳이 차례로 바뀌어요.',
    anchor: '가볍게 뒤통수에 둔 두 손과 매트의 다리',
    moving: '기울어진 몸통과 아래부터 말리는 등',
    check: '손이 목을 앞으로 잡아당기는 순간이 없는지 살펴요.',
    cue: '먼저 길게 기울이고 골반부터 말아 내려요',
    sources: [ref.neckPull, ref.head],
  },
  'specialty-mat-classical-high-scissors-bicycle-prep': {
    concept: 'support',
    question: '한쪽 다리가 움직일 때 남은 발은 무엇을 할까요?',
    explanation:
      '다리를 들면 바닥과 닿는 발이 하나 줄어요. 디딘 발과 양팔로 무게를 나누면 다리를 바꾸는 순간에도 골반 높이를 지키기 쉬워요.',
    anchor: '어깨뼈 아래와 팔 뒤, 바닥에 남은 발',
    moving: '위로 뻗은 다리의 작은 앞뒤 움직임',
    check: '목은 편한지, 발끝을 놓고 뒤꿈치까지 닿은 뒤에 바꾸는지 봐요.',
    cue: '윗등과 팔로 받치고 발을 놓은 뒤 바꿔요',
    sources: [ref.shBridge, ref.head],
  },
  'specialty-mat-classical-double-leg-kick-chest-lift': {
    concept: 'extension',
    question: '발뒤꿈치를 당긴 뒤 왜 팔과 다리를 함께 뻗을까요?',
    explanation:
      '무릎을 접을 때 골반이 들리면 다리가 움직이는 만큼 허리도 흔들려요. 다리를 길게 펴고 팔을 뒤로 보내면 가슴이 앞쪽으로 길어져요.',
    anchor: '매트에 닿은 골반 앞쪽',
    moving: '함께 접는 무릎과 뒤로 길어지는 두 팔',
    check: '손을 등 뒤에서 당기느라 어깨가 올라오지 않는지 봐요.',
    sources: [ref.doubleKick],
  },
  'specialty-mat-classical-side-kick-kneeling-star': {
    concept: 'support',
    question: '옆으로 찰 때 왜 손과 무릎을 한 줄에 둘까요?',
    explanation:
      '두 곳이 옆으로 기울어진 몸통을 함께 받쳐요. 다리를 앞에 보낼 때 이 선이 흔들리면 몸통도 다리를 따라가고 있는지 볼 수 있어요.',
    anchor: '같은 쪽 손바닥과 무릎',
    moving: '앞뒤로 오가는 위쪽 다리',
    check: '뒤로 뻗을 때 골반이 앞쪽으로 밀리지 않는지 살펴요.',
    sources: [ref.sideKneel],
  },
  'specialty-mat-classical-leg-pull-front-heel-rock': {
    concept: 'heel',
    question: '한 다리를 든 뒤 몸을 앞뒤로 보내는 곳은 어디일까요?',
    explanation:
      '발볼을 남기고 뒤꿈치를 뒤로 보내면 발목 각도가 달라져요. 이때 몸통을 길게 유지하면 허리를 꺾지 않고 몸 전체가 함께 움직여요.',
    anchor: '두 손바닥과 매트에 남은 발볼',
    moving: '앞뒤로 기울어지는 지지 발목과 몸통',
    check: '발을 바꿀 때 한쪽 골반이 먼저 올라오지 않는지 봐요.',
    sources: [ref.legFront],
  },
  'specialty-mat-classical-seal-inner-thigh-clap': {
    concept: 'rotation',
    question: '발바닥을 맞댈 때 발목만 꺾는지 어떻게 알까요?',
    explanation:
      '허벅지에서 다리를 열고 닫으면 무릎 사이 거리도 함께 바뀌어요. 발만 비틀어 맞대면 무릎은 거의 움직이지 않아요.',
    anchor: '발목 바깥을 감싼 두 손과 골반 뒤쪽',
    moving: '양쪽 허벅지와 맞닿는 발바닥',
    check: '앉은 자리에서 먼저 무릎과 두 발이 같이 움직이는지 살펴요.',
    sources: [ref.seal],
  },
  'specialty-mat-classical-pilates-pushup-walkout-flow': {
    concept: 'support',
    question: '손으로 걸어간 뒤 언제 팔꿈치를 굽힐까요?',
    explanation:
      '손이 움직이는 중에는 몸을 받치는 자리가 계속 바뀌어요. 두 손으로 바닥을 나란히 받친 다음 팔꿈치를 접으면 가슴과 골반이 함께 낮아져요.',
    anchor: '매트에 남는 발과 번갈아 짚는 두 손',
    moving: '걸어 나가는 손과 굽혔다 펴는 팔꿈치',
    check: '두 손이 돌아오는 동안 발이 앞으로 따라가지 않는지 봐요.',
    sources: [ref.pushUp],
  },
});
