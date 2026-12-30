import notes from '../../../specialtyGuide/notes/suspension-konnector-motr';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

import { suspensionCheck } from '../../equipment';

export default composeCourse(notes, {
  'specialty-reformer-konnector-single-rope-diagonal-arm-leg-sling': {
    concept: 'support',
    question: '오른손과 왼발의 끈을 왜 같이 살필까요?',
    explanation:
      '코넥터는 한 줄에 여러 고리가 연결돼 있어요. 한쪽만 빠르게 밀면 반대쪽에 닿는 줄의 느낌도 달라져 두 쪽의 속도를 비교할 수 있어요.',
    anchor: '캐리지에 닿은 두 어깨와 양쪽 골반',
    moving: '함께 내려가는 오른팔과 왼다리',
    check: '강사와 줄이 꼬이지 않았는지 먼저 확인하고 움직임을 작게 시작해요.',
    sources: [ref.stability, ref.konnector],
  },
  'specialty-reformer-konnector-reciprocal-feet-walking-equalizer': {
    concept: 'slide',
    question: '다리를 교대로 움직이는데 캐리지는 멈춰 있을 수 있나요?',
    explanation:
      '한 발이 내리는 만큼 다른 발이 올라오면 한 줄에 이어진 양쪽 고리가 서로 다른 방향으로 움직여요. 캐리지까지 앞뒤로 오가는지 보면 두 발의 속도를 비교하기 쉬워요.',
    anchor: '잠시 멈춘 캐리지 위의 골반',
    moving: '같은 속도로 엇갈리는 양발의 스트랩',
    check: '양다리를 높게 유지하고 허리가 캐리지에서 뜨지 않는지 봐요.',
    sources: [ref.hipMove, ref.pelvis, ref.konnector],
  },
  'specialty-reformer-konnector-seated-oblique-sling-row-reach': {
    concept: 'rotation',
    question: '줄을 당기는 팔과 내미는 팔은 어디서 역할을 바꿀까요?',
    explanation:
      '한 손이 앞으로 가는 동안 반대쪽 팔꿈치가 옆구리에 가까워지며 가슴이 돌아요. 가슴이 정면으로 돌아올 때 두 팔의 방향을 바꿔요.',
    anchor: '박스에 고르게 닿은 엉덩이',
    moving: '당겨지는 한쪽 팔꿈치와 앞으로 뻗는 반대 손',
    check: '한쪽이 먼저 끝나거나 당기는 쪽 어깨가 들리지 않는지 살펴요.',
    sources: [ref.turn, ref.scapula, ref.konnector],
  },
  'specialty-reformer-corealign-upright-reciprocal-gait-stride': {
    concept: 'slide',
    segment: '리포머에서 보폭 연습',
    question: '뒷발을 뒤로 밀 때 무게도 뒤로 갈까요?',
    explanation:
      '앞다리에 무게를 남겨 둔 채 뒷발이 멀어지면 두 다리 사이만 벌어져요. 허리까지 뒤로 젖혀지면 더 밀지 않고 발을 가져와요.',
    anchor: '미끄럼 방지 패드에 디딘 앞발과 손잡이',
    moving: '보폭을 늘리듯 뒤로 가는 발',
    check: '뒤쪽 골반이 따라 돌아가지 않는지 살펴요.',
    sources: [ref.stability, ref.hinge, ref.reformerSetup],
  },
  'specialty-reformer-corealign-standing-arabesque-hinge-glide': {
    concept: 'hinge',
    segment: '리포머에서 한 발 지지',
    question: '한 발로 기울일 때 골반이 왜 옆으로 열릴까요?',
    explanation:
      '뒷발을 멀리 보내려다 그쪽 골반까지 위로 돌아갈 수 있어요. 바닥을 딛는 다리의 고관절 앞이 접히는 만큼만 몸을 기울여요.',
    anchor: '바닥 쪽 뒤꿈치와 높은 풋바를 짚은 두 손',
    moving: '앞으로 기우는 몸통과 캐리지 위 뒷발',
    check: '양손으로 바를 잡고 앞쪽 뒤꿈치로 바닥을 밀어 일어나요.',
    sources: [ref.rdl, ref.hinge, ref.reformerSetup],
  },
  'specialty-reformer-corealign-plank-alternating-cart-march': {
    concept: 'slide',
    segment: '리포머에서 무릎 당기기',
    question: '양발 중 어느 쪽 무릎이 앞으로 움직일까요?',
    explanation:
      '한 발은 플랫폼에 남아 있고 다른 발만 캐리지와 함께 움직여요. 양손으로 바를 받치면 무릎을 당길 때 등과 골반이 같이 오르내리는지 볼 수 있어요.',
    anchor: '풋바에 짚은 두 손과 플랫폼에 둔 발',
    moving: '캐리지 쪽에서 가슴으로 오는 한쪽 무릎',
    check: '강사와 양발 위치를 먼저 확인하고 다리를 편 뒤 방향을 바꿔요.',
    sources: [ref.climb, ref.stability, ref.reformerSetup],
  },
  'specialty-mat-motr-roller-supine-balance-arm-sweep': {
    concept: 'roller',
    segment: '매트에서 폼롤러와 밴드 사용',
    question: '양손을 내릴 때 몸이 롤러 어느 쪽으로 기울까요?',
    explanation:
      '좁고 둥근 롤러에 누우면 양팔이 다른 속도로 움직일 때 한쪽 어깨가 먼저 낮아질 수 있어요. 뒤통수와 등이 가운데에 계속 닿는지 느껴 봐요.',
    anchor: '세로로 놓은 폼롤러의 가운데와 양발',
    moving: '발밑 밴드를 잡고 골반 옆으로 가는 양손',
    check: '밴드가 돌아올 때 두 손이 나란히 올라가는지 봐요.',
    sources: [ref.arms, ref.stability, ref.roller],
  },
  'specialty-mat-motr-standing-roller-calf-balance-row': {
    concept: 'balance',
    segment: '서서 밴드로 균형 연습',
    question: '앞에 놓는 발을 바꾸면 흔들리는 쪽도 달라질까요?',
    explanation:
      '두 발을 한 줄로 놓으면 몸을 좌우로 받치는 폭이 좁아져요. 같은 방향에서 밴드를 당기며 어느 발을 앞에 두었을 때 몸통이 더 기우는지 살펴요.',
    anchor: '앞뒤로 좁게 디딘 두 발',
    moving: '가슴 양옆으로 당겼다 돌려보내는 밴드',
    check: '흔들리면 두 발 사이를 옆으로 조금 넓혀요.',
    sources: [ref.wallBalance, ref.stability],
  },
  'specialty-cadillac-bodhi-suspension-standing-assisted-hinge-squat': {
    equipmentCheck: suspensionCheck,
    concept: 'hinge',
    question: '스트랩을 잡고 앉았다가 무엇으로 일어날까요?',
    explanation:
      '엉덩이를 뒤로 보낼 때 손에 닿는 줄이 앞쪽에서 균형을 잡는 데 쓰여요. 팔로 끌어올리지 않고 두 뒤꿈치로 바닥을 밀어 가슴을 펴요.',
    anchor: '미끄러지지 않는 바닥에 디딘 두 발과 고정된 스트랩',
    moving: '뒤로 갔다 앞으로 돌아오는 엉덩이',
    check: '일어나며 목이 먼저 앞으로 나오지 않는지 봐요.',
    sources: [ref.hinge, ref.stability, ref.bodhiMount],
  },
  'specialty-cadillac-bodhi-suspension-supine-floating-bridge-hamstring': {
    equipmentCheck: suspensionCheck,
    concept: 'support',
    question: '고리에 건 두 발이 가까워질 때 무엇이 수평을 잡을까요?',
    explanation:
      '두 뒤꿈치는 고리를 따라 움직이고 어깨뼈는 계속 바닥을 받쳐요. 무릎을 굽히는 동안 한쪽 골반이 먼저 내려가는지 비교해요.',
    anchor: '매트 위 양쪽 어깨뼈와 고리에 건 뒤꿈치',
    moving: '골반을 든 다음 가까워지는 두 뒤꿈치',
    check: '목에 무게를 싣지 않고 힘들면 무릎을 당기지 않아요.',
    sources: [ref.shBridge, ref.head, ref.bodhiMount],
  },
  'specialty-cadillac-bodhi-suspension-suspended-plank-pike': {
    equipmentCheck: suspensionCheck,
    concept: 'hinge',
    question: '줄을 당기지 않고 어떻게 수평에서 접힐까요?',
    explanation:
      '두 손이 바닥을 받치는 동안 골반이 위로 가면 몸통과 허벅지 사이가 좁아져요. 고리에 걸린 발은 이 움직임을 따라가요.',
    anchor: '매트에 짚은 양손과 고리에 건 양쪽 발등',
    moving: '수평에서 위로 들리는 골반',
    check: '허리가 처지기 전에 수평으로 돌아와요.',
    cue: '발등을 걸고 아랫배를 당겨 골반을 들어요.',
    sources: [ref.glide, ref.stability, ref.bodhiMount],
  },
  'specialty-cadillac-bodhi-suspension-standing-chest-press-fallout': {
    equipmentCheck: suspensionCheck,
    concept: 'support',
    question: '팔꿈치를 굽히는 동안 몸의 어느 선을 볼까요?',
    explanation:
      '두 발이 제자리에 있고 팔이 접히면 가슴이 손잡이에 가까워져요. 머리에서 뒤꿈치까지 한 줄이 유지되는지 보면 골반만 뒤로 남는지 알 수 있어요.',
    anchor: '바닥을 딛는 양발과 가슴 앞 두 손잡이',
    moving: '팔꿈치가 접히며 함께 기우는 몸통',
    check: '손목을 곧게 두고 양손이 옆으로 벌어지지 않게 밀어요.',
    sources: [ref.stability, ref.scapula, ref.bodhiMount],
  },
  'specialty-cadillac-bodhi-suspension-floating-rear-foot-lunge': {
    equipmentCheck: suspensionCheck,
    concept: 'balance',
    question: '뒷발이 줄에 걸리면 어느 무릎을 살필까요?',
    explanation:
      '뒷발은 고리를 따라 움직여 한곳에 고정되지 않아요. 바닥을 딛는 앞발 위에서 무릎이 좌우로 흔들리지 않는지 살펴요.',
    anchor: '바닥의 앞발과 필요할 때 짚는 기둥',
    moving: '뒤로 가는 고리 속 뒷발과 굽혀지는 앞무릎',
    check: '균형이 필요하면 한 손으로 기둥을 짚고 앞쪽 뒤꿈치로 일어서요.',
    sources: [ref.splitSquat, ref.stability, ref.bodhiMount],
  },
  'specialty-cadillac-bodhi-suspension-standing-rotational-cross-open': {
    equipmentCheck: suspensionCheck,
    concept: 'rotation',
    question: '한 손이 뒤로 갈 때 골반은 어디를 향할까요?',
    explanation:
      '빈손을 옆으로 열면 가슴은 그 손을 따라 뒤로 돌아가요. 골반이 계속 기둥을 향하면 가슴과 골반이 서로 다른 방향을 보는 걸 알 수 있어요.',
    anchor: '한 손으로 잡은 손잡이와 기둥 쪽을 향한 골반',
    moving: '옆과 뒤로 열리는 빈손과 가슴',
    check: '손잡이를 잡은 쪽 어깨가 귀에 가까워지지 않는지 살펴요.',
    sources: [ref.turn, ref.scapula, ref.bodhiMount],
  },
  'specialty-cadillac-bodhi-suspension-spinal-traction-side-wave': {
    equipmentCheck: suspensionCheck,
    concept: 'side-bend',
    question: '스트랩을 잡고도 두 발로 바닥을 딛는 이유는 뭘까요?',
    explanation:
      '골반을 옆으로 보내면 머리 위 손과 골반 사이가 길어져요. 바닥을 계속 딛고 있어야 체중을 어깨에 매달지 않고 옆구리를 펼 수 있어요.',
    anchor: '바닥에 교차해 디딘 두 발과 머리 위 스트랩',
    moving: '바깥으로 나가는 골반과 길어지는 옆구리',
    check: '머무는 동안에도 귀와 어깨 사이에 공간이 있는지 봐요.',
    sources: [ref.sideReach, ref.stability, ref.bodhiMount],
  },
  'specialty-reformer-konnector-asymmetric-single-leg-squat-row': {
    concept: 'hinge',
    question: '한 발로 일어설 때 반대쪽 팔은 언제 당길까요?',
    explanation:
      '엉덩이를 뒤로 보내 몸을 기울일 때는 반대쪽 팔이 앞으로 길어져요. 디딘 발로 바닥을 밀어 일어나면서 팔꿈치를 옆구리로 가져와요.',
    anchor: '리포머 옆 바닥을 딛는 한 발',
    moving: '뒤로 가는 엉덩이와 반대 손에 잡은 스트랩',
    check: '캐리지가 갈 자리를 먼저 확인하고 디딘 쪽 무릎이 안으로 기울지 않게 해요.',
    sources: [ref.rdl, ref.scapula, ref.konnector],
  },
  'specialty-mat-motr-side-plank-roller-band-abduction': {
    concept: 'support',
    segment: '매트에서 밴드 사용',
    question: '밴드를 위로 밀 때 아래쪽 옆구리도 처지나요?',
    explanation:
      '한쪽 끝이 무릎 아래에 있어 위쪽 손이 멀어질수록 밴드가 팽팽해져요. 아래팔과 무릎이 받쳐 주면 손을 내릴 때도 골반 높이를 지키기 쉬워요.',
    anchor: '밴드 한쪽을 받친 아래 무릎과 매트 위 아래팔',
    moving: '위쪽 손을 따라 사선으로 늘어나는 밴드',
    check: '코끝과 가슴이 함께 정면을 향하는지 봐요.',
    sources: [ref.plank, ref.stretch],
  },
  'specialty-reformer-corealign-rotational-cart-torso-twist': {
    concept: 'rotation',
    segment: '리포머에서 가슴 돌리기',
    question: '몸통을 돌려도 캐리지는 멈춰 있나요?',
    explanation:
      '가슴을 돌릴 때 다리까지 따라 밀리면 캐리지 위치도 바뀔 수 있어요. 앞발을 딛고 두 손과 가슴이 돌아가는 동안 뒷발이 머물러 있는지 살펴요.',
    anchor: '바닥의 앞발과 멈춘 캐리지 위 뒷발',
    moving: '앞다리 쪽으로 돌아가는 가슴과 모은 두 손',
    check: '앞무릎이 둘째 발가락 쪽을 계속 향하는지 봐요.',
    sources: [ref.turn, ref.lunge, ref.reformerSetup],
  },
});
