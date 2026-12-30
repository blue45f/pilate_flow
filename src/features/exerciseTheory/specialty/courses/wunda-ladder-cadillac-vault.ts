import notes from '../../../specialtyGuide/notes/wunda-ladder-cadillac-vault';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-chair-classical-wunda-push-down-standing-roll': {
    concept: 'articulation',
    question: '페달에 두 손이 닿고 나면 어디가 움직일까요?',
    explanation:
      '머리부터 등을 말아 페달에 닿을 때까지는 몸통이 손을 데려가요. 페달을 누른 뒤에는 골반을 뒤꿈치 위에 두고 팔꿈치만 작게 움직여요.',
    anchor: '바닥의 두 뒤꿈치와 그 위에 둔 골반',
    moving: '등을 따라 내려가는 두 손과 짧게 접히는 팔꿈치',
    check: '팔꿈치 움직임을 마치고 허리 아래부터 차례로 일어나요.',
    sources: [ref.cat, ref.wunda],
  },
  'specialty-chair-classical-wunda-swan-front-and-one-arm': {
    concept: 'extension',
    segment: '두 손으로 균형 잡는 부분',
    question: '두 손으로 받칠 때 먼저 무엇을 확인할까요?',
    explanation:
      '가슴을 들어도 골반과 아랫배는 시트에 남아 있어요. 이 상태에서 두 어깨가 기울지 않는지 먼저 살펴야 한 손의 지지가 줄었을 때 차이를 알 수 있어요.',
    anchor: '시트에 닿은 골반과 아랫배, 페달을 짚은 두 손',
    moving: '앞쪽으로 길어지는 가슴과 나란히 놓인 양쪽 어깨',
    check: '한쪽 어깨가 기울면 두 손으로 짚고 강사와 다시 맞춰요.',
    sources: [ref.chairSwan, ref.stability, ref.wunda],
  },
  'specialty-chair-classical-wunda-teaser-on-top-pedal-press': {
    concept: 'balance',
    question: '페달을 눌렀다 놓는 동안 발끝은 어디에 있을까요?',
    explanation:
      '뒤쪽의 두 손이 움직이면 몸통이 함께 기울기 쉬워요. 발끝 너머를 보면서 두 다리가 같은 높이로 남아 있는지 확인해요.',
    anchor: '시트 중앙 쪽 엉덩이와 등 뒤 페달의 두 손',
    moving: '뒤에서 오르내리는 페달과 그 위의 손',
    check: '시트에 앉을 위치를 강사와 맞추고 무릎을 접은 채 균형부터 잡아요.',
    sources: [ref.teaserSeat, ref.stability, ref.wunda],
  },
  'specialty-chair-classical-wunda-backward-arms-and-arm-frog': {
    concept: 'scapula',
    question: '팔꿈치를 펴서 페달을 누를 때 다리는 어떻게 될까요?',
    explanation:
      '팔꿈치가 뒤로 굽혀질 때는 페달이 올라오고 무릎은 양옆으로 접혀 있어요. 페달을 밀어내며 양팔을 펼 때 다리도 모아 길게 뻗어요.',
    anchor: '매트에 닿은 엉덩이와 페달 위 손바닥 아래쪽',
    moving: '뒤로 접히는 팔꿈치와 앞으로 펴는 두 다리',
    check: '손바닥으로 받치며 가슴이 닫히거나 어깨가 앞으로 말리지 않는지 봐요.',
    sources: [ref.scapula, ref.movement, ref.wunda],
  },
  'specialty-chair-classical-wunda-horseback-adductor-pike': {
    concept: 'support',
    segment: '앉아서 페달을 누르는 부분',
    question: '페달을 누르면 엉덩이도 바로 들어야 할까요?',
    explanation:
      '처음에는 양쪽 허벅지로 시트를 감싸고 엉덩이를 시트에 남겨요. 이 상태에서도 등이 둥글게 말리며 손이 페달을 누르는 움직임을 느낄 수 있어요.',
    anchor: '두 허벅지가 맞닿은 시트 양옆과 엉덩이',
    moving: '아랫배를 당기며 둥글어지는 등과 내려가는 페달',
    check: '먼저 엉덩이를 둔 채 강사와 무게가 앞에 쏠리지 않는지 확인해요.',
    sources: [ref.chairHorse, ref.wunda],
  },
  'specialty-chair-classical-wunda-mountain-climb-and-going-up-side': {
    concept: 'balance',
    segment: '정면에서 옆으로 바꾸는 부분',
    question: '정면에서 하던 동작은 옆을 보기 전에 왜 멈출까요?',
    explanation:
      '정면에서는 앞다리를 그대로 두고 뒷발로 페달을 움직여요. 강사와 옆으로 방향을 바꾼 다음에는 두 발의 방향이 달라지고 몸 전체가 위로 올라가요.',
    anchor: '시트 위 앞발과 페달 위 뒷발',
    moving: '처음에는 뒷발만, 옆을 향한 뒤에는 몸 전체',
    check: '페달이 움직이는 중에는 방향을 바꾸지 않아요.',
    sources: [ref.mountain, ref.stability, ref.wunda],
  },
  'specialty-chair-classical-wunda-table-top-and-pull-up-one-arm': {
    concept: 'support',
    segment: '양손 지지로 하는 전환',
    question: '골반을 올리는 두 자세에서 등 모양은 어떻게 다를까요?',
    explanation:
      '처음에는 어깨와 무릎 사이가 수평이 될 때까지 골반을 들어요. 강사와 자세를 바꾼 뒤에는 두 손으로 시트를 받치고 등을 둥글게 말아 페달을 올려요.',
    anchor: '시트에 단단히 짚은 양손과 페달 위 두 발',
    moving: '수평으로 올라오는 골반과 자세를 바꿔 둥글게 드는 등',
    check: '자세를 바꿀 때 강사와 멈춰 확인하고 두 손을 모두 짚어요.',
    cue: '두 손으로 받치고 두 자세를 나눠 봐요.',
    sources: [ref.wTable, ref.chairPull, ref.wunda],
  },
  'specialty-chair-classical-wunda-tendon-stretch-and-floor-teaser': {
    concept: 'lever',
    segment: '바닥에서 시작하는 티저',
    question: '누워서 시작하는 티저에서 두 손은 무엇을 할까요?',
    explanation:
      '머리 위 페달을 누르는 움직임에 맞춰 상체와 다리가 함께 올라와요. 내려올 때도 두 손이 페달을 받쳐야 등이 매트에 천천히 닿을 수 있어요.',
    anchor: '등 뒤 매트와 머리 위 페달을 받친 두 손',
    moving: '페달을 누르며 함께 올라오는 상체와 다리',
    check: '힘들면 양발은 매트에 두고 상체만 들어요.',
    sources: [ref.lever, ref.head, ref.wunda],
  },
  'specialty-barrel-classical-ladder-barrel-short-box-round-flat-twist': {
    concept: 'hinge',
    segment: '등을 말고 곧게 기울이는 부분',
    question: '둥근 등과 편 등에서 배럴에 닿는 곳은 어떻게 다를까요?',
    explanation:
      '등을 말면 허리부터 곡면에 기대며 닿는 자리가 달라져요. 등을 편 구간에서는 머리부터 꼬리뼈까지 한 줄로 기울어져요.',
    anchor: '사다리에 건 두 발과 배럴 위에 앉은 골반',
    moving: '둥글게 말리거나 곧게 기우는 몸통',
    check: '강사와 발이 걸린 위치를 확인하고 허리가 불편하면 움직임을 줄여요.',
    sources: [ref.hinge, ref.cat, ref.ladder],
  },
  'specialty-barrel-classical-ladder-barrel-swan-dive-and-grasshopper': {
    concept: 'extension',
    segment: '강사와 방향 바꾸기',
    question: '사다리를 잡는 쪽을 바꾸면 어디가 들릴까요?',
    explanation:
      '발볼을 사다리에 고정할 때는 가슴이 앞으로 길어져요. 강사와 방향을 바꾼 뒤에는 손이 가로대를 잡고 가슴과 배가 배럴에 닿아 두 다리가 움직여요.',
    anchor: '처음에는 사다리에 건 발볼, 다음에는 가로대를 잡은 두 손',
    moving: '발로 지지하며 드는 상체와 손으로 지지하며 드는 다리',
    check: '먼저 내려온 뒤 방향을 바꾸고 허리가 꺾이지 않는 높이에 머물러요.',
    cue: '지지하는 쪽을 바꾼 뒤 움직여요.',
    sources: [ref.swanPrep, ref.stability, ref.ladder],
  },
  'specialty-barrel-classical-ladder-barrel-horseback-and-laybacks': {
    concept: 'hinge',
    segment: '호스백에서 레이백으로 바꾸기',
    question: '뒤로 기울기 전에 왜 다시 앉을까요?',
    explanation:
      '허벅지로 배럴을 감쌀 때와 등을 길게 기울일 때는 받치는 곳이 달라요. 엉덩이를 다시 대고 발과 등 뒤를 강사와 확인해야 다음 동작을 준비할 수 있어요.',
    anchor: '배럴을 감싼 허벅지와 다시 앉은 뒤 사다리에 건 두 발',
    moving: '처음에 살짝 뜨는 엉덩이와 다음에 기우는 몸통',
    check: '강사가 뒤에서 받칠 수 있는지 확인하고 고개를 뒤로 젖히지 않아요.',
    sources: [ref.hinge, ref.head, ref.ladder],
  },
  'specialty-cadillac-classical-cadillac-rolldown-shaving-and-hug': {
    concept: 'reach',
    segment: '바 당기기와 머리 위로 뻗기',
    question: '양손을 뒤통수 쪽으로 옮기는 시점은 언제일까요?',
    explanation:
      '먼저 바를 허벅지까지 당긴 뒤 고개만 양쪽으로 돌려요. 다시 정면을 보고 강사와 손 위치를 바꾼 다음에야 팔꿈치를 펴서 앞쪽 위로 뻗어요.',
    anchor: '매트에 닿은 두 엉덩이와 처음에 바를 잡은 양손',
    moving: '허벅지로 내려가는 바와 다음에 사선으로 뻗는 두 팔',
    check: '고개를 돌리는 동안은 바를 그대로 잡고 있어요.',
    sources: [ref.scapula, ref.head, ref.cadillacGear],
  },
  'specialty-cadillac-classical-cadillac-pushthrough-monkey-and-tower': {
    concept: 'articulation',
    segment: '몽키와 양팔을 댄 타워 준비',
    question: '몽키에서 타워 준비로 바뀌면 손은 어디로 갈까요?',
    explanation:
      '몽키에서는 손으로도 바를 잡고 무릎을 편 뒤 발목을 움직여요. 타워 준비에서는 강사와 함께 양팔을 매트에 둔 다음 골반을 말아 올려요.',
    anchor: '처음에는 손과 발로 잡은 바, 다음에는 매트에 놓은 양팔',
    moving: '무릎을 편 뒤 움직이는 발목과 나중에 말아 올리는 골반',
    check: '하단 스프링을 쓰기 전에 위쪽 안전 스트랩 잠금을 강사와 두 번 확인해요.',
    sources: [ref.doubleTower, ref.head, ref.cadillacBar],
  },
  'specialty-cadillac-classical-cadillac-leg-springs-walking-beats-dolphin': {
    concept: 'reach',
    segment: '다리 교대와 뒤꿈치 맞대기',
    question: '걷듯 움직일 때와 뒤꿈치를 맞댈 때 발의 길은 어떻게 다를까요?',
    explanation:
      '처음에는 두 발이 엇갈리며 사선으로 내려갔다 올라와요. 그다음에는 다리를 나란한 사선에 둔 채 두 뒤꿈치를 가볍게 모아요.',
    anchor: '기둥을 잡은 양손과 매트에 닿은 윗등',
    moving: '번갈아 오가는 두 다리와 사선에서 마주치는 뒤꿈치',
    check: '허리가 매트에서 뜨면 두 다리를 더 높여요.',
    sources: [ref.hipMove, ref.lever, ref.cadillacGear],
  },
  'specialty-cadillac-classical-cadillac-side-kick-springs-inner-thigh': {
    concept: 'reach',
    segment: '스프링을 옮기는 부분',
    question: '옆으로 누운 채 어느 순간에 움직이는 다리가 바뀔까요?',
    explanation:
      '먼저 위쪽 다리가 앞으로 짧게 갔다가 뒤로 길어져요. 강사와 스프링을 아래쪽으로 옮긴 뒤에만 아랫다리를 허벅지 안쪽으로 들어요.',
    anchor: '기둥을 잡은 아래 손과 매트를 짚은 위 손',
    moving: '앞뒤로 움직이는 윗다리와 나중에 드는 아랫다리',
    check: '다리를 바꾸기 전에 멈추고 골반이 포개진 자리를 확인해요.',
    cue: '윗다리를 움직인 뒤 강사와 줄을 옮겨요.',
    sources: [ref.hipMove, ref.pelvis, ref.cadillacGear],
  },
  'specialty-cadillac-classical-cadillac-standing-arm-springs-serving-butterfly': {
    concept: 'reach',
    question: '팔을 사선으로 벌리기 전에 발 위치는 어떻게 바뀔까요?',
    explanation:
      '처음에는 뒤꿈치를 모은 채 두 팔을 내밀고 가슴 앞에서 감싸요. 한 발을 앞으로 옮기면 앞뒤로 몸을 받칠 자리가 생겨 팔을 사선으로 보낼 수 있어요.',
    anchor: '모은 뒤꿈치와 앞꿈치에 실은 체중',
    moving: '가슴 앞에서 둥글게 모였다가 사선으로 열리는 팔',
    check: '발을 옮긴 뒤에도 손이 멀어질 때 허리가 젖혀지지 않는지 봐요.',
    sources: [ref.ribs, ref.arms, ref.cadillacGear],
  },
  'specialty-cadillac-classical-cadillac-trapeze-supported-hanging-back': {
    concept: 'support',
    segment: '발을 받친 자세와 마무리',
    question: '위쪽 바에서 손을 놓기 전에 어디를 확인해야 할까요?',
    explanation:
      '골반과 가슴을 조금 앞으로 보낼 때도 발이 몸을 받쳐요. 양발이 매트 가운데에 완전히 닿아야 바에서 손을 천천히 뗄 수 있어요.',
    anchor: '위쪽 고정 바를 잡은 두 손과 매트를 딛는 두 발',
    moving: '앞으로 조금 옮겨 가는 골반과 가슴',
    check: '혼자 매달리지 마세요. 강사가 손을 놓기 전 발을 어디에 딛는지 봐요.',
    sources: [ref.scapula, ref.stability, ref.cadillacGear],
  },
  'specialty-reformer-classical-reformer-overhead-and-coordination': {
    concept: 'reach',
    question: '네 박자 중에 다리만 움직이는 때는 언제일까요?',
    explanation:
      '첫 박에 팔다리를 같이 뻗고 두 번째 박에는 팔을 둔 채 다리만 벌렸다 모아요. 세 번째 박에 무릎을 접고 마지막에 팔꿈치를 접으면 돌아오는 순서도 보여요.',
    anchor: '캐리지 위 골반과 스트랩을 쥔 두 손',
    moving: '함께 뻗은 뒤 따로 접히는 무릎과 팔꿈치',
    check: '목이 힘들 때는 머리를 받치고 접는 순서를 살펴요.',
    sources: [ref.coordination, ref.head, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-tendon-stretch-footbar-lift': {
    concept: 'support',
    question: '풋바에 걸터앉았다 일어날 때 무게는 어디로 갈까요?',
    explanation:
      '손으로 풋바를 밀어 엉덩이가 뜨면 두 손과 발볼이 몸을 받쳐요. 이때도 캐리지 앞에 발볼이 남아 있어야 뒤꿈치가 그 아래로 길어질 수 있어요.',
    anchor: '단단히 고정된 풋바의 양손과 캐리지 앞 모서리의 발볼',
    moving: '살짝 뜨는 엉덩이와 모서리 아래로 낮아지는 뒤꿈치',
    check: '풋바가 고정됐는지 강사와 확인하고 어깨가 귀에 가까워지지 않는지 봐요.',
    sources: [ref.rTendon, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-snake-and-twist-spiral-plank': {
    concept: 'rotation',
    question: '교차한 발로 캐리지를 밀 때 허리를 바로 낮추나요?',
    explanation:
      '처음에는 아랫배를 당겨 등을 말아 둔 채 캐리지를 밀어요. 가슴을 앞으로 연 다음 회전을 더할 때만 골반과 가슴이 같이 돌아가요.',
    anchor: '넓게 짚은 양손과 교차한 두 발',
    moving: '둥근 등에서 열리는 가슴과 함께 도는 골반',
    check: '강사와 손발 위치를 맞추고 등을 말아 미는 구간을 먼저 살펴요.',
    sources: [ref.reformerLongStretch, ref.movement, ref.reformerSetup],
  },
  'specialty-reformer-classical-reformer-running-and-pelvic-lift-closing': {
    concept: 'heel',
    segment: '러닝에서 펠빅 리프트로 바꾸기',
    question: '러닝을 멈춘 뒤 무엇을 바꿔야 골반을 들 수 있을까요?',
    explanation:
      '발목을 교대로 움직이던 동작을 끝내고 머리 받침을 평평하게 내려요. 풋바 양끝에 발바닥 가운데를 댄 다음에 골반을 조금 들어 다리를 펴고 접어요.',
    anchor: '처음에는 양쪽 앞꿈치, 다음에는 풋바 양끝의 발바닥 가운데',
    moving: '번갈아 내려가는 뒤꿈치와 낮게 든 골반',
    check: '두 동작 사이에 완전히 멈추고 골반 높이는 양쪽이 나란한지 살펴요.',
    sources: [ref.rRunning, ref.rPelvic, ref.reformerSetup],
  },
});
