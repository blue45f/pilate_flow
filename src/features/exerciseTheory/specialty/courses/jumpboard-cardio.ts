import notes from '../../../specialtyGuide/notes/jumpboard-cardio';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-reformer-jumpboard-parallel-soft-landing-control': {
    concept: 'heel',
    question: '발 앞쪽부터 닿으면 다음에는 어디가 움직일까요?',
    explanation:
      '발가락과 발볼이 닿은 뒤 뒤꿈치가 내려오면서 발목도 접혀요. 그 사이 무릎을 부드럽게 굽히면 한 번에 털썩 떨어지지 않아요.',
    anchor: '나란히 놓은 양발과 캐리지에 닿은 골반',
    moving: '보드에 차례로 닿는 발가락과 발볼, 뒤꿈치',
    check: '돌아올 때 두 무릎이 각자 두 번째 발가락을 향하는지 봐요.',
    sources: [ref.parallelBoard, ref.jump, ref.board],
  },
  'specialty-reformer-jumpboard-pilates-v-inner-thigh-beats': {
    concept: 'rotation',
    question: '뒤꿈치를 맞대는 순간과 보드를 딛는 순간은 어떻게 다를까요?',
    explanation:
      '두 발이 떠 있을 때만 뒤꿈치가 가볍게 만나요. 발이 닿을 때까지 맞대려 하면 보드 가운데에 발을 다시 놓을 시간이 짧아져요.',
    anchor: '등과 골반이 닿은 자리',
    moving: '공중에서 모였다가 벌어지는 두 발',
    check: '착지할 때 고개를 들지 말고 강사와 발끝의 방향을 확인해요.',
    sources: [ref.jump, ref.movement, ref.board],
  },
  'specialty-reformer-jumpboard-wide-second-plie-rebound': {
    concept: 'support',
    question: '발을 넓혔을 때 어느 방향으로 무릎을 굽힐까요?',
    explanation:
      '발끝을 바깥으로 열면 무릎도 그쪽을 바라보며 접혀요. 양쪽 무릎이 안으로 모이면 발을 디딘 방향과 다리가 접히는 방향이 달라져요.',
    anchor: '보드 양쪽에 넓게 닿는 발바닥',
    moving: '발끝을 향해 굽혀지는 두 무릎',
    check: '보드에 닿은 뒤 어깨가 받침에 부딪히지 않는지 살펴요.',
    sources: [ref.wideBoard, ref.jump, ref.board],
  },
  'specialty-reformer-jumpboard-single-leg-alternating-jog': {
    concept: 'balance',
    question: '처음에 점프 없이 발만 바꾸는 이유는 뭘까요?',
    explanation:
      '발을 바꿀 때마다 한쪽씩 몸을 받쳐요. 발만 바꿔 디뎌 보면 어느 쪽에서 골반까지 함께 기울어지는지 알기 쉬워요.',
    anchor: '누워서 양쪽이 고르게 닿은 골반',
    moving: '차례로 보드를 딛는 발과 번갈아 드는 무릎',
    check: '반대발이 닿을 때 든 무릎이 고관절 위에 오는지 봐요.',
    sources: [ref.jump, ref.stability, ref.board],
  },
  'specialty-reformer-jumpboard-side-lying-glute-rebound': {
    concept: 'support',
    question: '옆으로 누웠을 때 위쪽 발은 어디로 돌아올까요?',
    explanation:
      '위쪽 골반이 뒤로 넘어가면 뒤꿈치가 향하는 방향도 달라져요. 처음 디딘 자리를 기억하면 위쪽 다리만 움직였는지 가늠할 수 있어요.',
    anchor: '옆으로 누워 닿은 골반과 접은 아래 다리',
    moving: '보드를 밀고 다시 닿는 위쪽 발',
    check: '착지하며 등이 바닥 쪽으로 돌아가지 않는지 살펴요.',
    sources: [ref.jump, ref.pelvis, ref.board],
  },
  'specialty-reformer-jumpboard-quadruped-donkey-kick-rebound': {
    concept: 'support',
    question: '뒤꿈치를 뒤로 밀 때 배가 아래로 떨어지나요?',
    explanation:
      '한쪽 발로 뒤를 밀면 몸통은 두 손과 한쪽 무릎 사이에 남아요. 다리가 길어질 때 허리가 함께 꺾이는지 이 세 곳을 기준으로 봐요.',
    anchor: '캐리지에 짚은 두 손과 남은 무릎',
    moving: '뒤로 뻗었다 접히는 다리와 뒤꿈치',
    check: '같은 발로 다시 디딜 때 어깨가 한쪽으로 쏠리지 않는지 봐요.',
    cue: '두 손과 무릎을 짚고 뒤꿈치로 밀어요.',
    sources: [ref.bird, ref.jump, ref.board],
  },
  'specialty-reformer-jumpboard-ab-curl-strap-hundred-jumps': {
    concept: 'scapula',
    question: '점프할 때 팔은 왜 골반 옆에 둘까요?',
    explanation:
      '손을 내린 뒤 끈을 잡은 자리를 유지하면 팔과 윗등이 함께 흔들리는지 보이기 쉬워요. 발이 닿는 순간 손이 어깨 쪽으로 끌려가는지 살펴요.',
    anchor: '캐리지에 남은 골반과 끈을 잡은 손',
    moving: '골반 옆으로 내려오는 팔과 살짝 들리는 윗등',
    check: '목이 지치면 머리를 받침에 내려놓아요.',
    sources: [ref.scapula, ref.head, ref.jump, ref.board],
  },
  'specialty-reformer-jumpboard-scissors-cross-air-switch': {
    concept: 'rotation',
    question: '다리를 교차하고 언제 다시 벌릴까요?',
    explanation:
      '발이 떨어져 있는 동안에만 두 다리가 엇갈려요. 보드에 닿기 전에 양옆으로 돌아와야 두 발의 착지 자리가 겹치지 않아요.',
    anchor: '넓게 짚어 둔 두 발의 출발점',
    moving: '보드에서 떨어져 서로 교차하는 다리',
    check: '앞에 오는 다리를 바꿔도 무릎과 발끝이 같은 쪽을 보는지 봐요.',
    sources: [ref.jump, ref.hipMove, ref.board],
  },
  'specialty-reformer-jumpboard-mini-ball-squeeze-rebound': {
    concept: 'support',
    question: '공을 세게 조이지 않고도 얼마나 움직였는지 알 수 있나요?',
    explanation:
      '허벅지 간격이 바뀌면 공이 한쪽으로 구르거나 빠질 수 있어요. 가볍게 감싼 채 발을 디딜 때도 공이 처음 자리에 있는지 느껴 봐요.',
    anchor: '무릎 위 허벅지 사이에 낀 미니볼',
    moving: '나란히 뻗고 굽히는 두 다리',
    check: '공을 붙잡으려고 두 무릎을 안쪽으로 모으지 않는지 살펴요.',
    sources: [ref.jump, ref.ball, ref.board],
  },
  'specialty-reformer-jumpboard-single-leg-arabesque-pulse-jump': {
    concept: 'balance',
    question: '천장 쪽 다리를 보면 무엇을 알 수 있을까요?',
    explanation:
      '한 발로 보드를 밀 때 골반이 흔들리면 위로 뻗은 다리도 앞뒤로 기울 수 있어요. 위쪽 발의 방향과 아래쪽 무릎의 방향을 따로 살펴요.',
    anchor: '보드 가운데를 딛는 한 발',
    moving: '천장으로 뻗은 다리와 굽혀지는 반대 무릎',
    check: '처음 밀었던 발로 다시 디딜 때 무릎이 옆으로 빠지지 않는지 봐요.',
    sources: [ref.jump, ref.hipMove, ref.board],
  },
  'specialty-reformer-jumpboard-bridge-against-board-articulation': {
    concept: 'slide',
    question: '다리를 편 뒤 골반은 언제 내릴까요?',
    explanation:
      '캐리지가 멀어지는 동안에는 골반을 든 채로 두 발과 윗등이 받쳐요. 다리를 다시 굽혀 제자리로 돌아온 다음 윗등부터 내려놓아요.',
    anchor: '윗등과 보드에 붙여 둔 두 발바닥',
    moving: '골반 높이를 유지하며 오가는 캐리지',
    check: '머리 받침을 평평하게 내리고 두 발이 보드에 계속 닿아 있는지 봐요.',
    sources: [ref.spine, ref.reformerSetup, ref.board],
  },
  'specialty-reformer-jumpboard-calf-achilles-cooldown-prance': {
    concept: 'heel',
    question: '뒤꿈치가 내려갈 때 어느 무릎이 굽혀질까요?',
    explanation:
      '두 발볼을 남겨 두고 한쪽 뒤꿈치를 낮추면 반대쪽 무릎이 접혀요. 발볼이 밀리면 발목의 움직임과 발 전체가 미끄러지는 움직임을 구분하기 어려워요.',
    anchor: '보드 아래쪽에 닿은 두 발볼',
    moving: '번갈아 내려가는 뒤꿈치와 반대쪽 무릎',
    check: '강사와 발이 미끄러지지 않는지 먼저 확인해요.',
    sources: [ref.movement, ref.balance, ref.board],
  },
});
