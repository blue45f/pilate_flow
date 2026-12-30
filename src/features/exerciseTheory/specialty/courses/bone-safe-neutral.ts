import notes from '../../../specialtyGuide/notes/bone-safe-neutral';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-reformer-bonesafe-reformer-flatback-hinge-rowing': {
    concept: 'hinge',
    question: '몸을 뒤로 기울일 때 어디가 열릴까요?',
    explanation:
      '머리에서 꼬리뼈까지 길이를 유지하면 몸통과 허벅지 사이가 벌어져요. 스트랩을 당기면서 등이 둥글어지면 고관절에서 기울이는 움직임과 달라져요.',
    anchor: '숏박스에 닿은 두 엉덩이',
    moving: '등 모양을 유지하며 뒤로 기우는 몸통',
    check: '기울일 때와 다시 세울 때 등의 모양을 비교해요.',
    sources: [ref.hinge, ref.bone, ref.box],
  },
  'specialty-mat-bonesafe-supine-neutral-hinge-bridge': {
    concept: 'hinge',
    question: '가슴과 골반을 왜 같이 들까요?',
    explanation:
      '이 동작에서는 허리 모양을 유지하며 고관절 앞을 펴요. 가슴과 골반이 함께 올라오면 등을 차례로 말아 올리는 움직임과 구별돼요.',
    anchor: '매트를 받치는 양발과 어깨뼈',
    moving: '한 덩어리로 오르내리는 골반과 가슴',
    check: '시선은 천장에 두고 무게가 목까지 옮겨 가지 않는지 확인해요.',
    sources: [ref.pelvis, ref.bone],
  },
  'specialty-mat-bonesafe-prone-thoracic-dart-extension': {
    concept: 'extension',
    question: '가슴을 띄울 때 시선은 왜 매트에 남길까요?',
    explanation:
      '시선이 멀리 올라가면 윗등보다 목이 먼저 젖혀질 수 있어요. 매트 앞쪽을 보며 가슴을 살짝 들면 목 뒤가 길게 이어져요.',
    anchor: '매트 위에 엎드려 몸 옆에 둔 팔',
    moving: '쇄골이 넓어지며 가볍게 뜨는 윗가슴',
    check: '머무는 동안에도 어깨가 귀 쪽으로 올라오지 않는지 살펴요.',
    sources: [ref.head, ref.scapula],
  },
  'specialty-mat-bonesafe-standing-single-leg-stork-balance': {
    concept: 'balance',
    question: '뒤꿈치를 들기 전에 왜 두 발을 다시 디딜까요?',
    explanation:
      '한 발로 서는 동안과 뒤꿈치를 드는 동안 몸을 받치는 자리가 달라요. 양발을 나란히 놓은 다음 뒤꿈치를 들어야 두 발이 함께 무게를 받아요.',
    anchor: '기댈 수 있는 벽 가까이에 디딘 발',
    moving: '한 발에서 두 발로 옮겨 가는 무게와 양쪽 뒤꿈치',
    check: '벽 옆에서 눈높이 앞을 보며 두 뒤꿈치가 가볍게 닿는지 봐요.',
    sources: [ref.wallBalance, ref.floorSupport],
  },
  'specialty-reformer-bonesafe-reformer-supine-strap-neutral-arms': {
    concept: 'reach',
    question: '팔로 그리는 원의 크기를 어디서 정할까요?',
    explanation:
      '두 손이 멀리 갈수록 아래쪽 갈비뼈가 따라 들리거나 어깨가 받침으로 밀릴 수 있어요. 등을 대고 있는 느낌이 달라지는지 살펴요.',
    anchor: '캐리지에 편히 댄 뒤통수와 골반',
    moving: '골반 옆으로 내린 뒤 원을 그리는 양손',
    check: '어깨가 밀리거나 갈비뼈가 들리면 팔로 그리는 원을 줄여요.',
    sources: [ref.arms, ref.ribs, ref.reformerSetup],
  },
  'specialty-chair-bonesafe-chair-standing-stepup-hinge': {
    concept: 'support',
    question: '발을 바꾸는 시점은 왜 페달을 보고 정할까요?',
    explanation:
      '올라갈 때는 시트를 딛는 발이 몸무게를 받아요. 반대쪽 발을 받치는 페달이 아직 움직이면 양발의 높이도 계속 달라져요.',
    anchor: '두 손으로 잡은 핸들과 시트에 댄 발바닥 전체',
    moving: '페달을 따라 오르내리는 발과 곧게 세운 몸통',
    check: '강사와 핸들 고정을 확인하고 페달이 바닥에 닿은 뒤 발을 바꿔요.',
    sources: [ref.stability, ref.chairSpring],
  },
  'specialty-cadillac-bonesafe-cadillac-standing-posture-extension-row': {
    concept: 'spring',
    question: '손을 앞으로 보낼 때 몸통도 당겨지나요?',
    explanation:
      '늘어났던 스프링이 줄어들 때 손잡이는 기둥 쪽으로 돌아가요. 두 발에 고르게 체중을 두면 팔과 함께 몸도 기울었는지 느끼기 쉬워요.',
    anchor: '바닥을 딛는 두 발과 곧은 손목',
    moving: '골반 옆으로 당겼다가 돌아가는 팔',
    check: '가슴은 살짝 열고 허리는 젖히지 않은 채 팔이 돌아오는지 봐요.',
    sources: [ref.scapula, ref.gratz, ref.cadillacGear],
  },
  'specialty-mat-bonesafe-mat-side-lying-band-abduction': {
    concept: 'support',
    question: '다리를 높이 들수록 옆구리가 짧아지나요?',
    explanation:
      '다리와 함께 골반이 갈비뼈 쪽으로 움직이면 위쪽 옆구리가 접혀요. 발끝은 정면에 두고 옆구리 길이가 달라지기 전에 멈춰요.',
    anchor: '포개 둔 골반과 매트 쪽 다리',
    moving: '무릎 위 밴드를 늘리며 올라가는 위쪽 다리',
    check: '다리를 내릴 때도 밴드가 느슨해지지 않는지 살펴요.',
    sources: [ref.hipMove, ref.pelvis],
  },
  'specialty-reformer-bonesafe-reformer-prone-longbox-pulling-straps': {
    concept: 'reach',
    question: '로프를 당길 때 가슴은 어느 쪽으로 갈까요?',
    explanation:
      '손을 골반 쪽으로 보낼 때 가슴은 반대편인 앞쪽으로 뻗어요. 아래 갈비뼈가 박스에 남아 있으면 상체 전체를 높이 드는 움직임과 구별돼요.',
    anchor: '롱박스에 닿은 아래쪽 갈비뼈',
    moving: '골반으로 가는 손과 앞쪽으로 길어지는 가슴',
    check: '강사가 캐리지를 받친 채 준비하고 로프가 갑자기 당기지 않게 돌아와요.',
    sources: [ref.scapula, ref.ribs, ref.box],
  },
  'specialty-mat-bonesafe-quadruped-opposite-arm-leg-neutral': {
    concept: 'balance',
    question: '대각선으로 두 곳만 남으면 어디가 기울기 쉬울까요?',
    explanation:
      '손과 무릎이 서로 반대편에 하나씩 남으면 어깨와 골반이 기울 수 있어요. 팔다리를 높이 들기보다 서로 멀어지는 방향으로 뻗어요.',
    anchor: '매트에 남은 한 손바닥과 반대쪽 무릎',
    moving: '앞으로 뻗는 팔과 뒤로 뻗는 반대 다리',
    check: '허리보다 높이 올리지 않고 손과 무릎이 돌아온 뒤 쪽을 바꿔요.',
    sources: [ref.bird, ref.stability],
  },
  'specialty-reformer-bonesafe-reformer-footwork-arch-heel-loading': {
    concept: 'heel',
    question: '다시 돌아올 때 꼬리뼈가 들리는지 왜 볼까요?',
    explanation:
      '무릎이 몸에 가까워지면 골반도 함께 말릴 수 있어요. 꼬리뼈가 캐리지에서 떨어지기 전까지가 골반을 그대로 두고 다리를 접는 구간이에요.',
    anchor: '풋바에 댄 두 뒤꿈치와 캐리지 위의 골반',
    moving: '다시 접히는 무릎과 고관절',
    check: '뒤꿈치로 밀 때 무릎을 끝에서 힘껏 잠그지 않는지 살펴요.',
    sources: [ref.pelvis, ref.movement, ref.reformerSetup],
  },
  'specialty-mat-bonesafe-standing-doorframe-hinge-hamstring': {
    concept: 'hinge',
    question: '골반 앞에 손을 대면 어떤 차이가 느껴질까요?',
    explanation:
      '엉덩이를 뒤로 보내면 손을 댄 골반 앞쪽이 접혀요. 등이 둥글어지지 않아도 앞다리 뒤쪽이 당기는 걸 느낄 수 있어요.',
    anchor: '뒤쪽 발바닥과 앞쪽 뒤꿈치',
    moving: '뒤로 가는 엉덩이와 앞으로 기우는 몸통',
    check: '앞다리가 많이 당기면 그쪽 무릎을 조금 굽히고 뒷발로 일어나요.',
    sources: [ref.hinge, ref.bone],
  },
});
