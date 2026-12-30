import notes from '../../../specialtyGuide/notes/spine-corrector-arc';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-barrel-arc-thoracic-ribcage-opener-reach': {
    concept: 'reach',
    question: '팔이 머리 쪽으로 갈 때 왜 허리와 받침 사이를 살필까요?',
    explanation:
      '팔을 더 보내려고 아래 갈비뼈를 들면 허리와 받침 사이가 벌어져요. 윗등을 둥근 면에 맡긴 채 팔이 움직이는 만큼만 가슴을 열어 봐요.',
    anchor: '낮은 단 위 골반과 곡면에 기댄 윗등',
    moving: '귀 옆을 향해 올라가는 두 팔',
    check: '뒤통수가 편하게 받쳐지는지 먼저 확인해요.',
    sources: [ref.ribs, ref.arc],
  },
  'specialty-barrel-arc-lip-roll-back-oblique-reach': {
    concept: 'rotation',
    question: '곡면에서 일어날 때 어느 갈비뼈가 먼저 가까워질까요?',
    explanation:
      '한쪽 갈비뼈가 반대 골반을 향하면 몸통이 사선으로 올라와요. 어깨만 앞으로 밀면 등의 방향은 바뀌지 않아요.',
    anchor: '단 안쪽에 놓인 양쪽 엉덩이',
    moving: '기댔다가 사선으로 올라오는 한쪽 갈비뼈',
    check: '허리 뒤가 받침에서 어느 쪽부터 떨어지는지 느껴요.',
    sources: [ref.turn, ref.arc],
  },
  'specialty-barrel-arc-apex-leg-scissors-bicycle': {
    concept: 'support',
    question: '다리를 교차할 때와 자전거처럼 돌릴 때 무엇이 같아야 할까요?',
    explanation:
      '발이 가는 길은 달라도 골반이 곡면에 닿는 자리는 같아요. 다리를 멀리 내릴수록 골반이 발 쪽으로 밀릴 수 있어요.',
    anchor: '곡면 위 골반 뒤쪽과 양손으로 잡은 손잡이',
    moving: '엇갈려 뻗었다가 원을 그리는 두 다리',
    check: '발이 가장 낮은 곳을 지날 때 허리가 들리는지 봐요.',
    sources: [ref.hipMove, ref.arc],
  },
  'specialty-barrel-arc-prone-swan-rocking-prep': {
    concept: 'extension',
    question: '등을 펴기 전에 정수리를 앞으로 보내는 이유는 뭘까요?',
    explanation:
      '턱을 위로 들면 목만 먼저 접히기 쉬워요. 골반을 곡면에 맡기고 정수리와 발끝을 서로 멀리 보내면 윗등이 길게 펴져요.',
    anchor: '볼록한 면에 닿은 골반 앞쪽',
    moving: '앞으로 멀어지며 올라오는 정수리와 가슴',
    check: '내려올 때 가슴부터 곡면에 가까워지는지 봐요.',
    sources: [ref.head, ref.arc],
  },
  'specialty-barrel-arc-side-over-mermaid-lengthen': {
    concept: 'side-bend',
    question: '옆으로 길어졌던 몸은 어디서부터 일어날까요?',
    explanation:
      '위쪽 옆구리가 늘어나면 갈비뼈와 골반 사이가 멀어져요. 돌아올 때 두 곳을 가까이하면 고개만 먼저 들어 올리지 않아도 돼요.',
    anchor: '곡면에 기댄 골반 옆과 엇갈린 두 다리',
    moving: '머리 너머로 뻗는 팔과 위쪽 옆구리',
    check: '일어나는 동안에도 귀와 어깨 사이에 여유가 남는지 봐요.',
    sources: [ref.sideReach, ref.arc],
  },
  'specialty-barrel-arc-supported-bridge-articulation': {
    concept: 'articulation',
    question: '발이 곡면에 있으면 뒤꿈치를 왜 몸 쪽으로 당기듯 할까요?',
    explanation:
      '발로 멀리 밀면 몸을 들기 전에 받침이 움직일 수 있어요. 뒤꿈치가 미끄러지지 않는 자리를 찾아야 골반부터 등을 차례로 들 수 있어요.',
    anchor: '곡면 위 양발과 매트에 남는 윗등',
    moving: '꼬리뼈부터 올라갔다가 윗등부터 내려오는 등',
    check: '골반보다 기구가 먼저 움직이면 멈추고 고정을 확인해요.',
    sources: [ref.spine, ref.arc],
  },
  'specialty-barrel-arc-teaser-on-step-balance': {
    concept: 'balance',
    question: '티저를 풀 때 다리와 몸통을 왜 같은 속도로 내릴까요?',
    explanation:
      '두 다리와 몸통이 골반을 사이에 두고 균형을 잡아요. 발이 먼저 떨어지면 허리가 뒤쪽 곡면에 갑자기 닿기 쉬워요.',
    anchor: '낮은 단 위 골반과 허리 뒤 곡면',
    moving: '사선으로 뻗는 다리와 함께 올라오는 가슴',
    check: '허리 뒤가 곡면에 닿는 순간 소리 없이 속도를 줄일 수 있는지 봐요.',
    sources: [ref.lever, ref.arc],
  },
  'specialty-barrel-arc-kneeling-chest-expansion-band': {
    concept: 'scapula',
    question: '고개를 돌릴 때 밴드도 한쪽으로 움직이나요?',
    explanation:
      '양팔이 고개를 따라가면 한쪽 어깨와 가슴까지 같이 돌아요. 골반 뒤로 당긴 밴드를 기준으로 고개가 움직이는 범위를 살펴요.',
    anchor: '곡면에 가볍게 닿은 허벅지 앞쪽',
    moving: '밴드를 뒤로 당기는 팔과 좌우로 도는 고개',
    check: '허벅지가 한쪽만 곡면을 더 누르지 않는지 느껴요.',
    sources: [ref.scapula, ref.arc],
  },
  'specialty-barrel-arc-prone-grasshopper-beats': {
    concept: 'rotation',
    question: '뒤꿈치를 맞댈 때 다리를 높이 들어야 하나요?',
    explanation:
      '두 발목을 모으는 움직임과 다리를 위로 드는 움직임은 달라요. 허벅지를 조금 바깥으로 돌리면 허리를 젖히지 않고도 두 뒤꿈치가 가까워져요.',
    anchor: '곡면 위에 놓인 골반과 기대고 있는 상체',
    moving: '살짝 바깥으로 도는 허벅지와 맞닿는 뒤꿈치',
    check: '뒤꿈치가 닿을 때마다 골반이 들썩이는지 봐요.',
    sources: [ref.movement, ref.arc],
  },
  'specialty-barrel-arc-side-lying-leg-circles-decompression': {
    concept: 'rotation',
    question: '원 방향을 바꾸면 골반이 구르는 쪽도 달라지나요?',
    explanation:
      '뒤꿈치가 뒤쪽으로 갈 때 골반이 따라가면 고관절이 움직인 것보다 원이 커져 보여요. 두 방향 모두 골반이 제자리에 머무는 크기를 찾아요.',
    anchor: '곡면에 기댄 옆구리와 기구를 감싼 아래 팔',
    moving: '두 방향으로 원을 그리는 위쪽 뒤꿈치',
    check: '원 뒤쪽을 지날 때 아래 팔로 기구를 갑자기 당기지 않는지 살펴요.',
    sources: [ref.hipMove, ref.arc],
  },
  'specialty-barrel-arc-standing-calf-hamstring-hinge': {
    concept: 'hinge',
    question: '발끝이 올라가 있는데 왜 엉덩이는 뒤로 보내나요?',
    explanation:
      '경사면 때문에 발목은 이미 발등 쪽으로 접혀 있어요. 등을 곧게 두고 엉덩이를 뒤로 보내면 발볼을 떼지 않고 고관절을 접을 수 있어요.',
    anchor: '경사면에 놓인 발볼과 낮은 쪽 뒤꿈치',
    moving: '뒤로 움직이는 엉덩이와 앞으로 기우는 몸통',
    check: '상체가 기울 때 뒤꿈치나 발볼이 먼저 뜨는지 봐요.',
    sources: [ref.hinge, ref.arc],
  },
  'specialty-barrel-arc-supine-hip-flexor-psoas-release': {
    concept: 'lever',
    question: '뒤꿈치가 바닥에 닿기 전에 멈춰도 될까요?',
    explanation:
      '다리가 멀어질수록 허리를 들어 높이 차를 메우기 쉬워요. 골반과 허리가 처음 자리를 지키는 곳까지가 다리만 내려간 범위예요.',
    anchor: '아치에 닿은 골반 뒤쪽과 안은 한쪽 무릎',
    moving: '멀어지며 바닥 쪽으로 낮아지는 반대 발',
    check: '바닥과 발 사이보다 허리와 받침 사이가 달라지는지 먼저 봐요.',
    sources: [ref.pelvis, ref.arc],
  },
});
