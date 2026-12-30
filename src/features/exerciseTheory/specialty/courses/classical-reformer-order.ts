import notes from '../../../specialtyGuide/notes/classical-reformer-order';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-reformer-classical-reformer-footwork-arches-wrap': {
    concept: 'support',
    question: '발바닥 가운데를 풋바에 대면 발끝과 뒤꿈치는 어디에 둘까요?',
    explanation:
      '발바닥 가운데가 바에 닿으면 발가락과 뒤꿈치는 양옆으로 살짝 내려와요. 발가락으로 바를 움켜쥐지 않아도 이 부분으로 밀 수 있어요.',
    anchor: '풋바를 감싼 발바닥 가운데',
    moving: '골반 아래에서 오가는 캐리지와 굽혔다 펴는 다리',
    check: '돌아오는 마지막에 캐리지가 소리 없이 멈추는지 들어 봐요.',
    sources: [ref.rFoot, ref.movement, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-overhead-jackknife-lift': {
    concept: 'articulation',
    question: '다리를 위로 뻗을 때 몸무게는 어디에 남을까요?',
    explanation:
      '발끝이 위로 향해도 무게를 목으로 옮기지 않아요. 어깨뼈가 받치는 자리에서 윗등이 먼저 닿고 그다음 허리와 골반이 내려오는지 봐요.',
    anchor: '평평한 머리 받침과 무게를 받는 양쪽 어깨뼈',
    moving: '위로 향한 발끝과 윗등부터 내려오는 몸통',
    check: '강사와 머리 받침을 확인하고 목에 체중이 실리면 멈춰요.',
    sources: [ref.rJack, ref.head, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-coordination-triceps-beats': {
    concept: 'lever',
    question: '팔과 다리는 함께 펴는데 돌아올 때도 그럴까요?',
    explanation:
      '다리를 벌렸다 모을 때는 두 팔이 뻗은 채로 남아요. 무릎을 먼저 접고 팔꿈치를 나중에 굽히면 한꺼번에 돌아오지 않고 순서가 나뉘어요.',
    anchor: '캐리지에 닿은 골반과 몸 가까이의 팔꿈치',
    moving: '함께 뻗었다가 순서대로 접히는 팔다리',
    check: '목이 피곤하면 머리를 받쳐 둔 채 팔다리 순서만 살펴요.',
    sources: [ref.coordination, ref.head],
  },
  'specialty-reformer-classical-reformer-rowing-into-sternum': {
    concept: 'articulation',
    question: '뒤로 기울인 다음 두 팔은 어떻게 앞으로 돌아올까요?',
    explanation:
      '명치 가까이 있던 주먹은 몸통이 앞으로 숙여질 때 양옆으로 벌어져요. 그다음 손을 등 뒤로 보내 원을 그리며 몸을 세워요.',
    anchor: '캐리지에 닿은 양쪽 엉덩이',
    moving: '뒤로 말렸다가 앞으로 가는 등과 원을 그리는 두 팔',
    check: '두 손이 돌아올 때 어깨와 귀 사이가 좁아지지 않는지 봐요.',
    sources: [ref.rRowing, ref.scapula],
  },
  'specialty-reformer-classical-reformer-rowing-shaving-head': {
    concept: 'reach',
    question: '팔꿈치를 펼 때 손과 머리 중 어느 쪽이 움직일까요?',
    explanation:
      '두 손이 위로 뻗어도 몸통과 머리는 처음 기울기를 유지해요. 손이 뒤통수로 돌아올 때 턱까지 앞으로 나가면 목도 함께 움직인 거예요.',
    anchor: '살짝 기울여 세운 몸통과 편안한 목',
    moving: '뒤통수에서 위로 뻗어 가는 마름모 모양의 두 손',
    check: '엄지와 검지 사이의 마름모가 돌아오는 동안 팔꿈치를 넓게 둬요.',
    sources: [ref.scapula, ref.head],
  },
  'specialty-reformer-classical-reformer-longbox-backstroke-swimming': {
    concept: 'reach',
    question: '반원을 다 그렸을 때 손과 발은 각각 어디에 있을까요?',
    explanation:
      '손은 골반 양옆에 도착하고 두 다리는 사선으로 모여요. 다리가 길어진 이 자리에서 잠깐 머물면 허리와 엉덩이가 따라 움직이는지 느낄 수 있어요.',
    anchor: '롱박스 위의 허리와 엉덩이',
    moving: '천장에서 양옆을 지나 사선으로 모이는 팔다리',
    check: '캐리지 고정을 먼저 확인하고 팔다리가 함께 접히는지 봐요.',
    sources: [ref.backstroke, ref.lever, ref.box],
  },
  'specialty-reformer-classical-reformer-longbox-horseback-hug': {
    concept: 'support',
    question: '엉덩이가 뜨기 전에 어디가 박스에 닿아야 할까요?',
    explanation:
      '앉은 무게가 가벼워지려면 허벅지가 양옆에서 박스를 감싸고 있어야 해요. 두 팔이 앞으로 뻗을 때도 허벅지 안쪽이 닿은 느낌이 남는지 살펴요.',
    anchor: '롱박스 양옆을 감싼 두 허벅지',
    moving: '앞 사선으로 뻗는 팔과 살짝 가벼워지는 엉덩이',
    check: '엉덩이를 억지로 들지 않고 박스에 가볍게 돌아와요.',
    sources: [ref.rHorse, ref.box],
  },
  'specialty-reformer-classical-reformer-down-stretch-arch-glide': {
    concept: 'extension',
    question: '돌아올 때 손으로 잡아당기지 않으면 어디가 올라올까요?',
    explanation:
      '캐리지가 뒤로 갈 때 골반을 앞에 둔 채 무릎부터 가슴까지 길게 펴요. 돌아올 때는 같은 길이를 유지하며 가슴이 올라오는지 살펴요.',
    anchor: '풋바 위의 손과 어깨 받침에 붙인 두 발',
    moving: '무릎부터 길게 이어져 앞으로 올라오는 가슴',
    check: '허리가 꺾이면 가슴을 드는 높이를 낮춰요.',
    cue: '무릎부터 길게 펴고 가슴을 들어 돌아와요.',
    sources: [ref.rDown, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-stomach-massage-round-hands-back': {
    concept: 'heel',
    question: '무릎을 접기 전에 뒤꿈치가 어디까지 돌아오나요?',
    explanation:
      '다리를 편 상태에서 뒤꿈치를 내렸다가 다시 올리는 구간이 있어요. 발목 움직임을 마치고 무릎을 접으면 가슴을 편 다음 순서에서도 같은 리듬을 찾기 쉬워요.',
    anchor: '풋바에 V자로 놓은 양쪽 발볼과 앉은 자리',
    moving: '무릎을 편 사이에 낮아졌다 오르는 뒤꿈치',
    check: '둥근 등과 손을 뒤에 짚고 편 등에서 발의 순서를 비교해요.',
    sources: [ref.rStomach, ref.movement],
  },
  'specialty-reformer-classical-reformer-tendon-stretch-pike-scoop': {
    concept: 'support',
    question: '캐리지가 나갈 때 손 위에서 어느 부분이 버텨 줄까요?',
    explanation:
      '두 손은 고정된 바를 받치지만 발은 캐리지와 함께 움직여요. 어깨가 손목 위에 남아 있으면 캐리지가 나가도 손 위에서 몸을 받칠 수 있어요.',
    anchor: '풋바에 놓인 양손과 캐리지 모서리의 발볼',
    moving: '올라가는 골반과 아래로 길어지는 뒤꿈치',
    check: '강사와 캐리지 가장자리에서 발볼이 미끄러지지 않는지 확인해요.',
    sources: [ref.rTendon, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-semi-circle-wave-articulation': {
    concept: 'articulation',
    question: '캐리지를 밀기 전에 어디부터 들어 올릴까요?',
    explanation:
      '꼬리뼈 쪽부터 말아 올리면 캐리지에 닿아 있던 등이 차례로 떨어져요. 골반을 든 다음 다리를 펴야 등을 드는 구간과 캐리지가 나가는 구간을 구분할 수 있어요.',
    anchor: '어깨 받침에 닿은 양쪽 어깨와 풋바의 발볼',
    moving: '꼬리뼈에서 시작해 위로 이어지는 골반과 등',
    check: '머리 받침은 평평하게 내리고 윗등으로 받치며 목에 체중을 싣지 않아요.',
    sources: [ref.rSemi, ref.spine, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-kneeling-chest-expansion-gaze': {
    concept: 'scapula',
    question: '좌우를 돌아볼 때 팔도 함께 움직이나요?',
    explanation:
      '팔을 허벅지 뒤에 둔 채 고개를 양쪽으로 돌리면 한 손이 먼저 앞으로 끌려가는지 살필 수 있어요. 고개가 정면으로 돌아온 뒤에야 두 팔을 돌려보내요.',
    anchor: '캐리지 위의 두 무릎과 세운 허벅지',
    moving: '뒤로 당긴 두 팔 사이에서 방향을 바꾸는 머리',
    check: '팔이 앞으로 갈 때 몸통도 기울어지지 않는지 봐요.',
    sources: [ref.rChest, ref.head],
  },
  'specialty-reformer-classical-reformer-thigh-stretch-quad-eccentric': {
    concept: 'lever',
    question: '허벅지를 늘릴 때 어디를 축으로 기울일까요?',
    explanation:
      '무릎을 중심으로 기울이면 허벅지와 몸통 사이가 접히지 않아요. 몸이 뒤로 갈수록 무게가 무릎에서 멀어지니 기울기보다 몸의 선을 먼저 살펴요.',
    anchor: '캐리지에 닿아 있는 두 무릎',
    moving: '허벅지부터 머리까지 함께 기우는 몸',
    check: '허리를 젖히거나 엉덩이를 접어 돌아오지 않는지 봐요.',
    sources: [ref.rThigh, ref.lever],
  },
  'specialty-reformer-classical-reformer-snake-and-twist-spiral': {
    concept: 'support',
    question: '골반이 낮아질 때 손과 발 사이 거리는 어떻게 될까요?',
    explanation:
      '풋바는 제자리에 있고 포갠 발은 캐리지와 함께 멀어져요. 그 사이 골반이 조금 낮아지고 가슴과 시선이 앞쪽 위로 열려요.',
    anchor: '강사와 확인한 풋바 위 양손과 캐리지에 포갠 두 발',
    moving: '낮아졌다 올라오는 골반과 위로 열리는 가슴',
    check: '강사가 풋바 옆에서 지지하는 동안에만 캐리지가 조용히 닫히는지 살펴요.',
    sources: [ref.reformerLongStretch, ref.stability, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-corkscrew-tic-toc-control': {
    concept: 'rotation',
    question: '다리가 오른쪽으로 갈 때 허리는 어디부터 내려올까요?',
    explanation:
      '두 다리를 모아 오른쪽으로 반원을 그린 뒤에는 왼쪽 허리부터 닿아요. 가운데에서 멈춰야 다음 반원의 방향과 순서가 구분돼요.',
    anchor: '막대를 잡은 양손과 고르게 닿은 양쪽 어깨',
    moving: '두 다리가 그리는 반원과 반대편부터 닿는 허리',
    check: '강사와 머리 받침을 확인하고 골반을 붙인 작은 원부터 살펴도 돼요.',
    sources: [ref.hipMove, ref.spine, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-long-spine-massage-straps': {
    concept: 'articulation',
    question: '다리를 벌린 다음 왜 발은 그 자리에 둘까요?',
    explanation:
      '발이 골반과 같이 내려오면 다리 움직임과 등을 내리는 움직임이 섞여요. 어깨너비로 벌린 발의 위치를 유지하면서 등이 위에서부터 차례로 닿는지 봐요.',
    anchor: '양쪽 어깨뼈와 발에 건 두 스트랩',
    moving: '윗등부터 내려오는 몸통과 나중에 모이는 다리',
    check: '목에 체중을 싣지 않고 골반이 닿은 다음에 다리를 모아요.',
    sources: [ref.rSpine, ref.head, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-side-splits-adductor-skate': {
    concept: 'slide',
    question: '양발로 미는데 왜 한쪽 발만 움직이나요?',
    explanation:
      '플랫폼은 고정되어 있고 반대쪽 캐리지만 옆으로 움직여요. 양발에 고르게 무게를 둔 채 다리가 멀어지면 골반이 움직이는 발 쪽으로 쏠리는지 알 수 있어요.',
    anchor: '고정된 플랫폼 위의 발과 캐리지 가장자리의 발',
    moving: '옆으로 이동하는 캐리지와 다시 가까워지는 두 다리',
    check: '강사와 고정된 쪽부터 딛고 두 다리를 모을 때도 골반 높이를 비교해요.',
    sources: [ref.rSide, ref.stability, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-front-russian-splits-hinge': {
    concept: 'slide',
    question: '앞무릎을 펼 때 골반까지 옆으로 돌아가나요?',
    explanation:
      '앞무릎이 펴지면 양발 사이가 멀어지며 뒤꿈치가 캐리지와 함께 물러나요. 정면 한 곳을 보면 골반이 옆으로 열리는지 비교하기 쉬워요.',
    anchor: '풋바를 잡은 두 손과 어깨 받침에 댄 뒤꿈치',
    moving: '펴지는 앞무릎과 뒤로 가는 캐리지',
    check: '강사와 앞발 자리를 맞춘 뒤 양손을 바에 두고 돌아와요.',
    sources: [ref.front, ref.stability, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-semi-circle-arch-articulation': {
    concept: 'articulation',
    question: '다리를 뻗은 다음 등은 어떤 순서로 내려올까요?',
    explanation:
      '다리를 펴며 캐리지가 멀어지는 동안 골반은 들려 있어요. 그다음 윗등에서 허리로 닿는 곳이 옮겨 가고 마지막에 꼬리뼈가 내려와요.',
    anchor: '어깨 받침 앞에 기댄 어깨와 풋바에 놓은 발끝',
    moving: '캐리지가 나간 뒤 위에서 아래로 차례로 닿는 등',
    check: '평평한 머리 받침을 강사와 확인하고 목으로 버티지 않아요.',
    sources: [ref.rSemi, ref.spine, ref.reformerSetup],
  },
});
