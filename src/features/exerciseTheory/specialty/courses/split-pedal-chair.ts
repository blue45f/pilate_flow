import notes from '../../../specialtyGuide/notes/split-pedal-chair';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-chair-split-chair-reciprocal-seated-footwork': {
    concept: 'spring',
    question: '한쪽 발로 누르는 동안 반대 발은 왜 계속 받칠까요?',
    explanation:
      '분리한 페달은 각자 스프링을 따라 올라와요. 올라오는 쪽도 발로 받아야 양발이 같은 리듬으로 교대할 수 있어요.',
    anchor: '좌판에 닿은 두 엉덩이와 각각의 발볼',
    moving: '서로 반대로 오가는 두 페달',
    check: '발을 바꿀 때 한쪽 엉덩이가 들리거나 페달이 위에서 부딪히는지 봐요.',
    sources: [ref.stability, ref.chairSpring],
  },
  'specialty-chair-split-chair-prone-reciprocal-swimming': {
    concept: 'scapula',
    question: '손이 내려갈 때 왜 반대 팔꿈치가 올라오나요?',
    explanation:
      '두 페달을 따로 쓰면 팔마다 서로 다른 높이에서 몸을 받쳐요. 배와 골반이 좌판 위에 머물러야 팔이 번갈아 움직이는 만큼만 윗등이 따라가요.',
    anchor: '시트에 기댄 배와 골반',
    moving: '한쪽 페달을 누르는 손과 올라오는 반대 팔꿈치',
    check: '가슴을 들 때 어깨가 귀에 가까워지면 페달을 덜 내려요.',
    sources: [ref.scapula, ref.chairSpring],
  },
  'specialty-chair-split-chair-standing-running-pump': {
    concept: 'balance',
    question: '페달은 바뀌는데 머리 높이는 어떻게 유지할까요?',
    explanation:
      '올라오는 페달 쪽 무릎이 부드럽게 접히면 골반이 덜 들려요. 두 발의 높이 차이를 다리에서 받아야 몸 전체가 출렁이지 않아요.',
    anchor: '강사와 정한 손 지지점과 양발 앞쪽',
    moving: '계단처럼 높이가 바뀌는 두 페달',
    check: '발을 바꾸기 전에 손 지지와 발볼의 위치가 그대로인지 확인해요.',
    sources: [ref.stability, ref.chairSpring],
  },
  'specialty-chair-split-chair-kneeling-thread-the-needle': {
    concept: 'rotation',
    question: '한 페달만 내릴 때 반대 손은 무엇을 확인하나요?',
    explanation:
      '두 손이 함께 내려가면 몸이 앞으로 숙여져도 회전한 것처럼 보여요. 한쪽 손을 같은 높이에 두면 두 어깨가 돌아가는 차이를 느끼기 쉬워요.',
    anchor: '두 무릎과 멈춰 있는 쪽 페달의 손',
    moving: '내려가는 반대 손과 옆을 향하는 가슴',
    check: '누르지 않는 쪽 페달이나 엉덩이가 뒤따라 움직이는지 봐요.',
    sources: [ref.turn, ref.chairSpring],
  },
  'specialty-chair-split-chair-seated-mermaid-bicycle-arms': {
    concept: 'side-bend',
    question: '처음 한 손에서 나중에 두 손으로 바뀌는 이유는 무엇일까요?',
    explanation:
      '한 손으로 페달을 낮출 때는 위쪽 옆구리가 길어져요. 가슴을 돌려 두 손을 댄 다음에야 각각의 페달을 따로 움직일 수 있어요.',
    anchor: '시트에 닿은 바깥쪽 엉덩이',
    moving: '머메이드에서 돌아서는 가슴과 교대하는 양손',
    check: '손을 바꾸는 동안 바깥쪽 엉덩이가 계속 좌판에 닿는지 봐요.',
    sources: [ref.turn, ref.chairSpring],
  },
  'specialty-chair-split-chair-quadruped-alternating-bear-press': {
    concept: 'support',
    question: '무릎을 살짝 띄우면 왜 몸통이 더 쉽게 돌아갈까요?',
    explanation:
      '무릎이 매트를 떠나면 발볼과 두 손으로 몸을 받쳐야 해요. 두 손 아래가 각각 움직이므로 페달이 조금만 달라져도 가슴이 돌아갈 수 있어요.',
    anchor: '매트의 발볼과 페달마다 놓인 두 손',
    moving: '살짝 떠 있는 무릎과 교대로 내려가는 손',
    check: '몸통이 흔들리거나 어깨가 지치면 무릎을 매트에 내려요.',
    sources: [ref.scapula, ref.chairSpring],
  },
  'specialty-chair-split-chair-supine-bridge-alternating-heel-press': {
    concept: 'balance',
    question: '한쪽 페달이 낮아져도 골반은 같은 높이에 둘 수 있나요?',
    explanation:
      '낮아지는 뒤꿈치를 따라 엉덩이가 내려가면 다리와 몸통이 함께 기울어요. 윗등을 받치고 두 골반이 나란한 범위에서 한 페달만 움직여요.',
    anchor: '바닥에 댄 윗등과 양쪽 페달의 뒤꿈치',
    moving: '한 페달을 내렸다 바꾸는 뒤꿈치',
    check: '발을 바꾸기 직전 양쪽 뒤꿈치가 같은 높이로 돌아왔는지 봐요.',
    sources: [ref.spine, ref.chairSpring],
  },
  'specialty-chair-split-chair-side-lying-split-oblique-press': {
    concept: 'support',
    question: '위 손이 페달을 누를 때 아래 어깨는 왜 살필까요?',
    explanation:
      '아래쪽 손도 움직일 수 있는 페달을 짚고 있어요. 그쪽 어깨가 내려가면 위쪽 손과 함께 몸통도 앞쪽으로 기울어요.',
    anchor: '아래 손이 닿은 뒤쪽 페달과 좌판 위 몸 옆면',
    moving: '앞 페달을 낮추는 위쪽 손',
    check: '다리가 포개진 채 아래쪽 목 옆이 길게 남는지 느껴요.',
    sources: [ref.scapula, ref.chairSpring],
  },
  'specialty-chair-split-chair-seated-scapular-shrug-isolation': {
    concept: 'scapula',
    question: '뒤쪽 페달이 안 보이는데 어떻게 양쪽을 비교하나요?',
    explanation:
      '한쪽 어깨뼈가 등 아래로 미끄러지면 그쪽 손이 페달을 조금 낮춰요. 가슴은 정면에 두고 어깨와 귀 사이의 변화를 비교해 봐요.',
    anchor: '좌판 앞쪽에 앉은 두 엉덩이와 정면을 보는 가슴',
    moving: '등 뒤에서 교대로 낮아지는 어깨뼈와 손',
    check: '손을 바꾸기 전에 어깨가 앞으로 말려 나오지 않는지 확인해요.',
    sources: [ref.scapula, ref.chairSpring],
  },
  'specialty-chair-split-chair-standing-forward-lunge-pedal-pulse': {
    concept: 'balance',
    question: '발이 서로 다른 높이에 있을 때 일어서는 기준은 어디일까요?',
    explanation:
      '뒤쪽 페달은 오르내리지만 앞발은 좌판에 남아 있어요. 앞발 뒤꿈치를 기준으로 일어서면 페달에 몸이 끌려 올라가는지 구분할 수 있어요.',
    anchor: '손 지지점과 시트 가운데에 디딘 앞발',
    moving: '몸과 함께 움직이는 뒤쪽 페달과 앞무릎',
    check: '올라온 뒤에도 앞무릎을 튕겨 펴지 않고 손으로 받치고 있는지 봐요.',
    sources: [ref.splitSquat, ref.chairSpring],
  },
  'specialty-chair-split-chair-seated-adductor-cross-press': {
    concept: 'balance',
    question: '한 발은 왜 페달 옆 바닥에 둘까요?',
    explanation:
      '바닥에 둔 발은 페달을 누를 때 몸이 안쪽으로 기우는 걸 줄여 줘요. 손에 든 공이 한쪽으로 쏠리는지도 함께 볼 수 있어요.',
    anchor: '좌판의 두 엉덩이와 바닥에 둔 바깥발',
    moving: '안쪽 발이 누르는 한쪽 페달',
    check: '페달이 올라오는 동안 두 엉덩이가 시트에 고르게 닿는지 봐요.',
    sources: [ref.pelvis, ref.chairSpring],
  },
  'specialty-chair-split-chair-standing-cat-alternating-reach': {
    concept: 'articulation',
    question: '양쪽 페달이 같은 높이로 돌아온 뒤 왜 등을 세울까요?',
    explanation:
      '한 손이 더 낮은 채로 일어나면 몸이 한쪽으로 기울기 쉬워요. 양손이 함께 올라오는지 보며 골반 위로 등을 펼 준비를 해요.',
    anchor: '바닥에 선 두 발과 각 페달 위 손',
    moving: '한쪽 손과 반대 무릎, 차례로 펴는 등',
    check: '한 손이 내려갈 때 같은 쪽이 아닌 반대쪽 무릎이 살짝 접히는지 봐요.',
    cue: '손과 반대 무릎이 같은 박자로 움직여요',
    sources: [ref.cat, ref.chairSpring],
  },
});
