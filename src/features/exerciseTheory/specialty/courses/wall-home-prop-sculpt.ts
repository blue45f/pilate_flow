import notes from '../../../specialtyGuide/notes/wall-home-prop-sculpt';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-mat-wall-pilates-footwork-articulating-bridge': {
    concept: 'articulation',
    question: '벽을 밀고 올라온 몸은 어디부터 매트에 닿을까요?',
    explanation:
      '올라갈 때는 뒤꿈치로 벽을 밀면 꼬리뼈와 허리가 차례로 떠요. 내려올 때는 윗등과 허리가 먼저 닿고 꼬리뼈가 마지막에 놓여요.',
    anchor: '벽을 딛는 두 발과 매트 위 윗등',
    moving: '꼬리뼈부터 허리를 지나 차례로 들리는 등',
    check: '발이 미끄러지지 않는지 먼저 확인하고 목에 체중을 싣지 않아요.',
    sources: [ref.spine, ref.head],
  },
  'specialty-mat-wall-pilates-isometric-squat-heel-releve': {
    concept: 'heel',
    question: '뒤꿈치를 들면 엉덩이도 벽을 따라 올라갈까요?',
    explanation:
      '처음 벽을 따라 앉을 때는 엉덩이가 낮아져요. 그다음 엉덩이가 닿은 자리를 그대로 두면 발목만 어느 정도 움직이는지 알 수 있어요.',
    anchor: '벽에 닿은 뒤통수와 등, 골반',
    moving: '앉은 높이에서 오르내리는 뒤꿈치',
    check: '무릎과 발끝이 계속 정면을 바라보는지 봐요.',
    sources: [ref.balance, ref.movement],
  },
  'specialty-mat-wall-pilates-supine-single-leg-glute-march': {
    concept: 'balance',
    question: '발을 바꾸기 전 벽을 다시 딛는 이유는 뭘까요?',
    explanation:
      '한 발을 떼면 몸을 받치는 쪽이 줄어 골반이 한쪽으로 기울 수 있어요. 다시 벽을 딛고 골반 높이가 나란한지 확인한 다음 반대 발을 들어요.',
    anchor: '벽에 남은 발과 매트에 댄 양쪽 어깨뼈와 팔 뒤',
    moving: '한쪽씩 벽에서 떨어지는 발과 접히는 무릎',
    check: '양쪽 팔 뒷면이 계속 매트에 닿아 있는지 느껴요.',
    sources: [ref.shBridge, ref.stability],
  },
  'specialty-mat-wall-pilates-standing-rolldown-thoracic-peel': {
    concept: 'articulation',
    question: '벽에서 가장 늦게 떨어진 곳은 언제 다시 닿을까요?',
    explanation:
      '뒤통수부터 윗등과 등 가운데가 떨어지고 허리는 마지막에 벽에서 멀어져요. 일어날 때는 이 순서가 뒤집혀 허리가 벽에 먼저 닿아요.',
    anchor: '벽 앞에 디딘 발과 벽에 닿은 골반',
    moving: '위에서부터 벽을 떠나 아래부터 다시 닿는 등',
    check: '허리와 등을 벽에 댄 다음 고개를 마지막에 들어요.',
    sources: [ref.cat, ref.head],
  },
  'specialty-mat-wall-pilates-standing-scapular-pushup-angel': {
    concept: 'scapula',
    question: '팔을 얼마나 올릴지 벽에서 어떻게 알까요?',
    explanation:
      '팔을 올릴 때 손등이 떨어지거나 허리가 들리면 몸통까지 움직여 높이를 더한 걸 수 있어요. 손등이 벽에 남고 허리 모양이 달라지지 않는 만큼만 올려요.',
    anchor: '벽에 댄 뒤통수와 윗등',
    moving: '사선 위로 벽을 따라가는 손등과 팔뚝',
    check: '팔을 접을 때 어깨도 귀에서 멀어지는지 살펴요.',
    sources: [ref.snow, ref.scapula],
  },
  'specialty-mat-wall-pilates-sidelying-abductor-wall-glide': {
    concept: 'slide',
    question: '옆으로 누워 다리를 들 때 벽이 무엇을 알려 줄까요?',
    explanation:
      '다리가 몸 앞쪽으로 빠지면 뒤꿈치가 더는 벽에 닿지 않아요. 엉덩이를 벽에 둔 채 뒤꿈치가 처음 선을 따라 올라가는지 느껴 봐요.',
    anchor: '벽에 나란히 닿은 뒤통수와 등, 엉덩이',
    moving: '벽을 따라 위아래로 미끄러지는 위쪽 뒤꿈치',
    check: '내려올 때도 아래쪽 옆구리와 매트 사이 간격을 살펴요.',
    sources: [ref.hipMove, ref.pelvis],
  },
  'specialty-mat-home-prop-sliders-supine-hamstring-bridge-curl': {
    concept: 'lever',
    question: '뒤꿈치가 멀어질 때 골반을 받치기가 달라지나요?',
    explanation:
      '두 발을 밀면 윗등과 뒤꿈치 사이가 멀어지면서 다리가 길어져요. 그 사이에서 골반 높이를 유지하려고 허리를 꺾고 있지는 않은지 살펴요.',
    anchor: '윗등과 슬라이더에 놓인 두 뒤꿈치',
    moving: '골반에서 멀어졌다 돌아오는 양발',
    check: '힘들면 골반부터 내려놓고 무릎을 접어요.',
    sources: [ref.lever, ref.shBridge],
  },
  'specialty-mat-home-prop-sliders-standing-reverse-curtsy-glide': {
    concept: 'slide',
    question: '두 방향의 런지에서 어느 쪽 발은 제자리에 있을까요?',
    explanation:
      '미끄러지는 발이 바로 뒤로 가든 비스듬히 가든 앞발이 몸을 받쳐요. 앞발 뒤꿈치를 딛고 돌아오면 같은 자리에서 다음 방향을 시작할 수 있어요.',
    anchor: '슬라이더를 쓰지 않는 쪽 발과 필요할 때 짚는 의자',
    moving: '뒤와 사선 뒤로 번갈아 밀리는 반대 발 앞꿈치',
    check: '앞꿈치 아래 슬라이더가 돌아온 뒤에 방향을 바꿔요.',
    sources: [ref.stability, ref.hinge],
  },
  'specialty-mat-home-prop-loopband-supine-deadbug-hip-march': {
    concept: 'lever',
    question: '왼발과 오른손이 멀어질 때 허리는 어떤가요?',
    explanation:
      '오른쪽 무릎은 가까이 두고 왼쪽 다리를 뻗으면 양발 사이의 밴드가 늘어나요. 반대쪽 팔도 멀어질 때 허리가 뜨는지 살펴요.',
    anchor: '매트에 둔 머리와 골반, 몸 쪽으로 당긴 오른쪽 무릎',
    moving: '밴드를 밀어내는 왼발과 머리 위로 가는 오른팔',
    check: '허리가 뜨면 다리를 더 높이 뻗었다가 돌아와 쪽을 바꿔요.',
    sources: [ref.hipMove, ref.lever, ref.stretch],
  },
  'specialty-mat-home-prop-loopband-clamshell-and-side-plank-lift': {
    concept: 'rotation',
    question: '무릎을 여는 것과 골반을 드는 건 언제 나눌까요?',
    explanation:
      '먼저 뒤꿈치를 붙이고 무릎만 열어 위쪽 골반이 뒤로 넘어가는지 봐요. 익숙해진 뒤에만 아래팔로 매트를 밀어 골반을 조금 드는 구간을 이어요.',
    anchor: '서로 닿은 뒤꿈치와 아래쪽 옆구리',
    moving: '밴드를 벌리며 열리는 위쪽 무릎',
    check: '어깨가 불편하면 누워서 무릎만 열고 닫아요.',
    sources: [ref.clamPelvis, ref.plank],
  },
  'specialty-mat-home-prop-toningball-standing-swan-and-side-reach': {
    concept: 'scapula',
    question: 'Y자에서 W자로 바뀔 때 먼저 어디가 접힐까요?',
    explanation:
      '두 팔을 올린 다음 팔꿈치를 굽혀 옆구리 뒤로 당기면 양팔이 W자가 돼요. 그다음 한 손은 아래로, 반대 손은 머리 위로 보내면 한쪽 옆구리가 길어져요.',
    anchor: '골반 너비로 딛는 두 발',
    moving: 'Y자에서 W자로 접힌 뒤 서로 다른 높이로 가는 손',
    check: '공을 머리 위로 보낼 때 허리가 뒤로 꺾이지 않는지 봐요.',
    sources: [ref.raise, ref.scapula, ref.sideReach],
  },
  'specialty-mat-home-prop-foamroller-vertical-spine-angel-toetap': {
    concept: 'roller',
    question: '다리를 들기 전에 손끝을 왜 매트에 놓을까요?',
    explanation:
      '한 발이 떨어지면 롤러 위에서 몸을 받치는 곳도 줄어요. 팔로 원을 그린 다음 손끝이 매트에 닿으면 좌우 흔들림을 살피기 쉬워요.',
    anchor: '세로 롤러에 닿은 뒤통수와 꼬리뼈',
    moving: '원 그리기를 마친 팔과 한쪽씩 올라가는 다리',
    check: '흔들리면 두 팔 전체를 넓게 매트에 대요.',
    sources: [ref.stability, ref.hipMove, ref.roller],
  },
  'specialty-mat-home-prop-miniball-sacral-pelvic-circle-oblique': {
    concept: 'pelvic-tilt',
    question: '다리를 교차하기 전에 공은 어디에 남아 있어야 할까요?',
    explanation:
      '둥근 공 위에서 골반을 돌리면 받친 자리가 조금씩 달라질 수 있어요. 엉치뼈 가운데에 그대로 있는지 확인한 뒤 무릎을 번갈아 가까이 가져와요.',
    anchor: '허리보다 아래 넓은 엉치뼈 가운데의 공',
    moving: '작은 원을 그리는 골반과 뒤이어 교차하는 두 다리',
    check: '공이 허리 쪽으로 밀린 채 다리를 들지 않아요.',
    sources: [ref.tilt, ref.hipMove, ref.ball],
  },
  'specialty-mat-home-prop-magiccircle-supine-single-leg-stretch-press': {
    concept: 'ring',
    question: '한쪽 다리만 뻗을 때 링의 모양은 달라질까요?',
    explanation:
      '왼다리가 멀어져도 두 손과 오른쪽 허벅지는 링을 함께 받쳐요. 뻗고 접는 사이 링의 너비가 달라지면 누르는 힘도 바뀌었는지 느껴 봐요.',
    anchor: '두 손과 오른쪽 허벅지 사이에 세운 링',
    moving: '사선으로 뻗었다 접히는 반대 다리',
    check: '목이 힘들면 머리를 매트에 편히 내려놓아요.',
    sources: [ref.stretch, ref.lever, ref.paddedRing],
  },
  'specialty-mat-home-prop-bosu-kneeling-hinge-and-bird-dog': {
    concept: 'balance',
    segment: '돔 위에서 대각선으로 뻗기',
    question: '돔 위에서 균형을 잡을 때 손과 발의 높이를 왜 비교할까요?',
    explanation:
      '한 손과 반대 무릎에 무게가 남으면 어깨와 골반이 서로 다른 쪽으로 기울 수 있어요. 손끝과 뒤꿈치를 높이 들기보다 나란히 뻗으며 몸통도 함께 살펴요.',
    anchor: '매트에 남은 한 손과 돔에 남은 반대쪽 무릎',
    moving: '앞으로 뻗는 오른손과 뒤로 길어지는 왼쪽 뒤꿈치',
    check: '필요하면 발끝을 바닥에 가볍게 대요.',
    cue: '한 손과 반대 무릎으로 받치며 길게 뻗어요.',
    sources: [ref.bird, ref.stability, ref.bosu],
  },
  'specialty-mat-home-prop-theraband-seated-rowing-spine-twist': {
    concept: 'rotation',
    segment: '매트에서 밴드로 따라 하는 로잉',
    question: '교차한 밴드를 당길 때 가슴은 어느 쪽으로 갈까요?',
    explanation:
      '등을 세운 채 오른팔을 뒤로 당기면 가슴도 오른쪽을 향해요. 다시 정면에 왔을 때 반대쪽을 시작하면 밴드를 급히 놓지 않고 양쪽을 이어 갈 수 있어요.',
    anchor: '두 발바닥 가운데를 감싼 밴드와 앉은 골반',
    moving: '한쪽 팔꿈치와 같은 방향으로 도는 가슴',
    check: '밴드가 두 발에서 미끄러지지 않는지 먼저 확인해요.',
    sources: [ref.turn, ref.stretch],
  },
  'specialty-mat-home-prop-yogablock-supported-bridge-hip-flexor-stretch': {
    concept: 'lever',
    question: '다리를 뻗을 때 블록은 어디에 닿아 있어야 할까요?',
    explanation:
      '블록은 허리보다 아래쪽의 넓은 엉치뼈를 받쳐요. 한쪽 무릎을 안고 반대쪽 다리를 길게 보내며 블록에 닿은 골반이 기우는지 살펴요.',
    anchor: '엉치뼈 아래에 가로로 놓은 낮은 폼 블록',
    moving: '몸에 가까이 둔 무릎과 반대로 길어지는 다리',
    check: '허리가 들리지 않는 높이에 다리를 두고 편하게 머물러요.',
    sources: [ref.hipMove, ref.lever],
  },
  'specialty-mat-home-mat-10min-morning-cat-mermaid-rib-wakeup': {
    concept: 'breath',
    question: '등을 움직인 다음 어디에서 옆구리의 숨을 느낄까요?',
    explanation:
      '가슴을 열었다가 등을 말면 몸통 앞뒤가 번갈아 길어져요. 그다음 팔을 귀 옆으로 넘기면 길어진 쪽 갈비뼈가 숨에 따라 움직이는지 느껴져요.',
    anchor: '양쪽 엉덩이와 옆을 짚은 한 손',
    moving: '앞뒤로 펴고 말린 뒤 옆으로 길어지는 몸통',
    check: '옆으로 뻗을 때 반대쪽 엉덩이가 뜨지 않는지 봐요.',
    sources: [ref.breathing, ref.cat, ref.sideReach],
  },
  'specialty-mat-home-mat-standing-pilates-hundred-balance-pump': {
    concept: 'breath',
    question: '빠르게 팔을 움직일 때 호흡까지 짧아져야 할까요?',
    explanation:
      '팔은 작게 움직이지만 숨은 여러 박자에 걸쳐 이어 가요. 팔 움직임을 따라 머리까지 흔들리면 가슴을 편 채 몸통을 다시 살펴요.',
    anchor: '모아 둔 뒤꿈치와 무릎을 잠그지 않고 선 두 다리',
    moving: '골반 뒤쪽에서 작게 오가는 양팔',
    check: '손바닥이 뒤를 향한 채 어깨가 편한지 봐요.',
    sources: [ref.breathing, ref.scapula],
  },
  'specialty-mat-home-mat-supine-figure-four-glute-rock-decompression': {
    concept: 'rotation',
    question: '발목을 올린 다음 허벅지를 몸 쪽으로 당겨야 할까요?',
    explanation:
      '한쪽 발목을 반대 무릎 위에 올려놓으면 두 다리가 숫자 4 모양이 돼요. 허벅지를 잡아당기지 않고 꼬리뼈를 매트에 둔 채 양옆으로 작게 움직여요.',
    anchor: '매트에 닿은 꼬리뼈와 아래쪽 발',
    moving: '숫자 4를 유지한 채 함께 기우는 두 다리',
    check: '무릎이 불편하면 올려 둔 발목을 풀어요.',
    sources: [ref.hipStretch, ref.pelvis],
  },
  'specialty-mat-wall-pilates-standing-calf-pump-ankle-alignment': {
    concept: 'heel',
    question: '두 뒤꿈치를 함께 들 때와 번갈아 들 때 무엇을 비교할까요?',
    explanation:
      '한쪽씩 내릴 때는 몸이 좌우로 이동하면서 발목이 바깥으로 기울 수 있어요. 두 발로 들었을 때와 비교하며 발 앞쪽에 무게가 실리는 곳을 살펴요.',
    anchor: '벽에 가볍게 댄 손끝과 엄지와 둘째 발가락 아래',
    moving: '함께 올라가다가 번갈아 내려오는 두 뒤꿈치',
    check: '벽에 기대지 않고 엄지와 둘째 발가락 아래가 바닥에 닿는지 봐요.',
    sources: [ref.floorSupport, ref.balance],
  },
});
