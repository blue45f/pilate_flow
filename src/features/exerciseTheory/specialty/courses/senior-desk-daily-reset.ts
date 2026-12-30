import notes from '../../../specialtyGuide/notes/senior-desk-daily-reset';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-mat-desk-reset-seated-chin-nod-suboccipital-lengthen': {
    concept: 'flexion',
    question: '고개를 끄덕일 때 턱을 뒤로 당기나요?',
    explanation:
      '뒤통수를 위로 길게 둔 채 살짝 끄덕이면 턱 끝이 조금 내려와요. 턱을 세게 뒤로 밀면 목 앞에 힘이 들어갈 수 있어요.',
    anchor: '편히 앉은 골반과 길게 세운 뒤통수',
    moving: '살짝 내려갔다가 돌아오는 턱 끝',
    check: '다시 정면을 볼 때 입술과 어금니에 힘이 들어가지 않았는지 살펴요.',
    sources: [ref.head, ref.sit],
  },
  'specialty-mat-desk-reset-sidelying-thoracic-book-opening-arc': {
    concept: 'rotation',
    question: '가슴을 열 때 두 무릎은 계속 포개져 있나요?',
    explanation:
      '위쪽 무릎이 뒤로 밀리면 골반도 가슴과 함께 돌아가요. 무릎이 포개진 채 가슴이 돌아간 만큼만 팔과 시선을 따라 보내요.',
    anchor: '접은 수건 위에 놓인 머리와 포갠 두 무릎',
    moving: '천장을 지나 뒤로 열리는 팔과 가슴',
    check: '어깨가 불편하면 팔꿈치를 접고 목이 옆으로 꺾이지 않는지 봐요.',
    sources: [ref.campus, ref.turn],
  },
  'specialty-reformer-desk-reset-reformer-supine-psoas-eve-lunge-stretch': {
    concept: 'slide',
    question: '허벅지가 당기는 쪽은 언제 바뀔까요?',
    explanation:
      '캐리지를 뒤로 보내면 뒤쪽 다리의 고관절 앞이 펴져요. 그다음 앞무릎을 조금씩 펴면 이번에는 앞다리 허벅지 뒤쪽이 길어져요.',
    anchor: '풋바를 잡은 두 손과 바닥 쪽 발',
    moving: '뒤로 가는 패드 위 무릎과 펴지는 앞무릎',
    check: '뒷무릎을 패드에 두고 허리가 꺾이지 않는 만큼만 밀어요.',
    sources: [ref.hipStretch, ref.hinge, ref.reformerSetup],
  },
  'specialty-chair-senior-chair-supported-sit-to-stand-transfer': {
    concept: 'hinge',
    question: '일어서기 전에 왜 코끝을 발끝 쪽으로 보낼까요?',
    explanation:
      '일어서려면 엉덩이가 받치던 무게를 두 발로 옮겨야 해요. 등을 편 채 몸을 앞으로 기울이면 뒤꿈치로 바닥을 밀기 쉬워져요.',
    anchor: '바닥을 딛는 두 발과 손이 닿는 손잡이',
    moving: '발끝 쪽으로 이동하는 코끝과 일어나는 골반',
    check: '다시 앉을 때 엉덩이를 뒤로 보내 의자에 소리 없이 닿는지 봐요.',
    sources: [ref.floorSupport, ref.hinge],
  },
  'specialty-mat-senior-standing-tandem-balance-ankle-strategy': {
    concept: 'balance',
    question: '두 발을 한 줄에 가까이 놓으면 무엇이 달라질까요?',
    explanation:
      '두 발의 좌우 간격이 줄면 옆으로 몸을 받칠 수 있는 폭도 좁아져요. 정면 한 곳을 보면 제자리에 서 있을 때 어느 쪽으로 기우는지 살피기 쉬워요.',
    anchor: '손이 닿는 벽 옆에 앞뒤로 놓은 두 발',
    moving: '앞발과 뒷발 사이를 오가는 무게',
    check: '눈을 뜬 채 먼저 균형을 잡고 익숙해진 뒤에만 무게를 옮겨요.',
    sources: [ref.wallBalance, ref.stability],
  },
  'specialty-barrel-desk-reset-barrel-pillow-supported-chest-expansion': {
    concept: 'extension',
    question: '팔 모양이 바뀔 때 머리는 어디에 있을까요?',
    explanation:
      '두 팔을 넓게 열면 가슴 앞쪽이 펴지면서 머리도 뒤로 넘어갈 수 있어요. 윗등과 쿠션에 기대는 느낌으로 머리가 받쳐지는지 확인해요.',
    anchor: '쿠션이 받치는 머리와 기구에 기댄 윗등',
    moving: 'Y자로 펴지고 W자로 접히는 두 팔',
    check: '팔꿈치가 내려올 때 허리를 꺾거나 머리를 뒤로 떨구지 않아요.',
    sources: [ref.arms, ref.head, ref.arc],
  },
  'specialty-mat-desk-reset-seated-360-ribcage-breath-diaphragm': {
    concept: 'breath',
    question: '숨이 등 뒤로 퍼지는 느낌은 어떻게 찾을까요?',
    explanation:
      '가슴 앞만 보아서는 등 쪽 갈비뼈의 움직임을 놓치기 쉬워요. 어깨를 편하게 두고 밴드가 등 뒤에서도 늘었다 돌아오는지 따라가요.',
    anchor: '갈비뼈 아래를 감싼 넓은 밴드',
    moving: '등 뒤로 넓어졌다 돌아오는 갈비뼈',
    check: '밴드가 돌아올 때 아랫배에 과하게 힘을 주지 않는지 살펴요.',
    sources: [ref.breathing, ref.ribs],
  },
  'specialty-mat-senior-supine-strap-hamstring-floss-ankle-alphabet': {
    concept: 'support',
    question: '무릎과 발목의 움직임을 왜 나눌까요?',
    explanation:
      '먼저 무릎이 펴질 때는 발 전체가 자리를 옮겨요. 이후 발끝으로 원을 그릴 때는 발목에서 방향이 달라지는지 살펴요.',
    anchor: '매트에 댄 팔꿈치와 발바닥을 받친 밴드',
    moving: '차례로 굽혀 펴는 무릎과 원을 그리는 발끝',
    check: '꼬리뼈가 들리지 않는 높이에서 밴드로 다리를 받치며 내려요.',
    sources: [ref.arch, ref.pelvis],
  },
  'specialty-reformer-desk-reset-reformer-box-tall-sit-pelvic-clock': {
    concept: 'pelvic-tilt',
    question: '앉은 자리의 가운데는 어떻게 찾을까요?',
    explanation:
      '골반을 조금 굴려 보면 양쪽 엉덩이뼈에 무게가 실리는 자리가 바뀌어요. 앞뒤와 좌우를 비교한 뒤 배나 허리에 힘을 덜 써도 앉아 있을 수 있는 곳을 찾아요.',
    anchor: '발바닥과 박스에 닿은 양쪽 엉덩이뼈',
    moving: '앞뒤와 좌우로 조금씩 움직이는 골반',
    check: '두 발이 바닥이나 받침에 고르게 닿아 있는지 봐요.',
    cue: '엉덩이뼈에 무게가 실리는 자리를 찾아요.',
    sources: [ref.tilt, ref.box],
  },
  'specialty-cadillac-senior-cadillac-seated-rolldown-bar-scapular-glide': {
    concept: 'scapula',
    question: '롤다운 바를 당기기 전에 무엇을 움직일까요?',
    explanation:
      '처음에는 팔꿈치를 편 채 어깨뼈만 앞뒤로 움직여 봐요. 그다음 팔꿈치를 접으면 같은 바를 잡고도 손이 몸통 쪽으로 더 가까이 와요.',
    anchor: '박스나 의자 위의 골반과 세운 몸통',
    moving: '먼저 움직이는 어깨뼈와 나중에 굽히는 팔꿈치',
    check: '어깨가 귀 쪽으로 올라오지 않은 채 두 동작이 구분되는지 봐요.',
    sources: [ref.scapula, ref.cadillacGear],
  },
  'specialty-mat-desk-reset-mat-quadruped-thread-the-needle': {
    concept: 'rotation',
    question: '손을 겨드랑이 아래로 보낼 때 골반도 따라가나요?',
    explanation:
      '골반이 두 무릎 위에 남아 있으면 팔을 따라 윗등이 돌아가는 모습을 볼 수 있어요. 손등이 매트를 스치면 어깨 뒤쪽이 바닥에 가까워져요.',
    anchor: '매트를 짚은 한 손과 골반 아래 두 무릎',
    moving: '위로 열렸다가 반대쪽 겨드랑이 아래로 가는 손',
    check: '옆머리는 가볍게 대고 반대 손이 계속 매트를 받치는지 봐요.',
    sources: [ref.turn, ref.bird],
  },
  'specialty-chair-senior-chair-seated-ankle-pump-venous-return': {
    concept: 'heel',
    question: '페달을 내린 다음 어디가 움직이나요?',
    explanation:
      '처음에는 두 발볼로 페달을 내려요. 그다음 몸통을 세운 채 발목을 굽혔다 펴 보면 뒤꿈치가 발볼에 비해 어떻게 움직이는지 느껴져요.',
    anchor: '고정된 박스에 앉은 엉덩이와 페달 위 두 발볼',
    moving: '페달을 내린 뒤 굽혔다 펴는 발목',
    check: '박스 아래 미끄럼 방지 매트를 확인하고 몸을 뒤로 기대지 않아요.',
    sources: [ref.movement, ref.chairSpring, ref.antenatal],
  },
  'specialty-reformer-desk-reset-reformer-supine-miniball-knee-sway': {
    concept: 'rotation',
    question: '무릎을 가운데로 가져오기 전에 어디가 먼저 닿을까요?',
    explanation:
      '공을 가볍게 감싸면 두 무릎이 나란히 움직이는지 느낄 수 있어요. 옆으로 기울였다가 들린 쪽 갈비뼈부터 내려놓고 무릎을 가운데로 보내요.',
    anchor: '캐리지에 남겨 둔 양쪽 어깨뼈와 풋바의 두 발',
    moving: '공을 사이에 두고 함께 기우는 무릎과 골반',
    check: '어깨뼈까지 캐리지에서 따라 뜨지 않는지 살펴요.',
    sources: [ref.turn, ref.pelvis, ref.ball],
  },
  'specialty-mat-desk-reset-foamroller-supine-pectoral-snowangel': {
    concept: 'roller',
    question: '두 손등이 꼭 바닥에 닿아야 할까요?',
    explanation:
      '롤러 위에 누우면 등과 바닥 사이에 롤러 높이만큼 차이가 생겨요. 손등이 떠 있어도 가슴 앞쪽이 살짝 늘어나는 자리에서 호흡할 수 있어요.',
    anchor: '세로로 놓인 롤러와 매트에 디딘 양발',
    moving: '손바닥을 위로 두고 반원을 그리는 팔',
    check: '팔을 내릴 때는 팔꿈치를 접고 몸통이 한쪽으로 구르지 않는지 봐요.',
    sources: [ref.arms, ref.breathing, ref.roller],
  },
  'specialty-mat-desk-reset-theraband-seated-w-external-draw': {
    concept: 'rotation',
    question: '팔이 W자가 될 때 손목은 어떤 모양일까요?',
    explanation:
      '손목을 곧게 두고 위팔을 돌리면 아래팔과 엄지가 함께 바깥을 향해요. 손만 뒤로 꺾어 밴드를 벌리는 것과 구별해 봐요.',
    anchor: '갈비뼈 옆에 댄 양쪽 팔꿈치',
    moving: '손바닥이 위를 향한 채 벌어지는 엄지와 밴드',
    check: '머무는 동안 어깨뼈 아래가 가볍게 가까워지는지 느껴요.',
    sources: [ref.shoulder, ref.scapula],
  },
  'specialty-mat-senior-standing-hip-hinge-goodmorning-neutral-back': {
    concept: 'hinge',
    question: '세수하듯 숙일 때 등은 어디까지 한 줄일까요?',
    explanation:
      '뒤통수와 윗등, 골반 뒤쪽이 한 줄로 기울면 허벅지 앞에서 몸이 접혀요. 다시 양발로 바닥을 밀면 엉덩이가 앞으로 돌아오며 몸이 세워져요.',
    anchor: '바닥을 받치는 두 발과 살짝 푼 무릎',
    moving: '뒤로 가는 엉덩이와 한 줄로 기우는 등',
    check: '일어선 뒤 허리를 더 뒤로 젖히지 않는지 봐요.',
    sources: [ref.hinge, ref.bone],
  },
  'specialty-mat-desk-reset-mat-prone-sphinx-forearm-neck-release': {
    concept: 'support',
    question: '턱으로 반원을 그리기 전에 왜 아래팔을 짚을까요?',
    explanation:
      '두 팔로 매트를 밀면 가슴이 앞으로 열리고 어깨와 귀 사이가 넓어져요. 이때 턱이 가슴 앞을 지나가면 고개를 뒤로 젖히지 않고 방향을 바꿀 수 있어요.',
    anchor: '매트 위에서 가슴을 받치는 두 아래팔',
    moving: '가슴 앞을 지나 반원을 그리는 턱',
    check: '자세가 높게 느껴지면 팔꿈치를 앞으로 조금 옮겨요.',
    sources: [ref.scapula, ref.head],
  },
  'specialty-reformer-senior-reformer-lowspring-straps-micro-hip-circle': {
    concept: 'rotation',
    question: '양발의 높이가 달라지는 곳은 어디일까요?',
    explanation:
      '두 발이 바깥으로 벌어졌다 모일 때 한쪽이 먼저 움직이면 원의 높이나 속도가 달라질 수 있어요. 골반을 캐리지에 두고 두 발의 움직임을 비교해요.',
    anchor: '머리 받침에 기댄 머리와 캐리지에 닿은 골반',
    moving: '두 발이 나란히 그리는 작은 원',
    check: '스트랩을 걸고 벗을 때는 강사와 함께 한 발씩 받쳐요.',
    sources: [ref.hipMove, ref.pelvis, ref.reformerSetup],
  },
  'specialty-reformer-desk-reset-reformer-seated-lateral-mermaid-neck-drop': {
    concept: 'side-bend',
    question: '옆구리를 늘린 뒤 언제 고개를 기울일까요?',
    explanation:
      '풋바를 밀 때는 엉덩이를 박스에 둔 채 옆구리를 길게 펴요. 가운데로 돌아와 박스 아래를 잡으면 몸통이 세워진 상태에서 목 옆만 따로 느낄 수 있어요.',
    anchor: '박스에 남은 반대쪽 엉덩이와 풋바를 짚은 손',
    moving: '차례로 길어지는 옆구리와 목 옆',
    check: '고개가 박스를 잡은 손의 반대쪽으로 살짝 기우는지 봐요.',
    sources: [ref.sideReach, ref.head, ref.box],
  },
  'specialty-mat-senior-standing-wall-assisted-stork-hip-hike': {
    concept: 'balance',
    question: '한 발로 설 때 어느 쪽 골반이 움직일까요?',
    explanation:
      '한쪽 발을 들면 바닥에 남은 발이 몸을 받쳐요. 든 다리 쪽 골반이 살짝 낮아졌다가 양쪽이 나란해지는 지점을 살펴요.',
    anchor: '벽에 댄 손과 바닥을 딛는 한 발',
    moving: '들고 있는 다리 쪽 골반의 작은 오르내림',
    check: '벽을 짚고 디딘 쪽 무릎에 힘을 너무 주지 않는지 봐요.',
    sources: [ref.wallBalance, ref.stability],
  },
  'specialty-mat-desk-reset-closing-shoulder-drop-calm-exhale': {
    concept: 'breath',
    question: '내쉬는 숨의 길이는 어떻게 정할까요?',
    explanation:
      '갈비뼈가 돌아오는 동안 어깨와 미간에 남은 힘을 가볍게 풀어 봐요. 길이를 억지로 늘리지 않고 편히 내쉬는 동안만 이어 가요.',
    anchor: '편히 앉은 골반과 아래로 향한 시선',
    moving: '숨에 따라 넓어졌다 돌아오는 갈비뼈',
    check: '다음 숨이 들어올 때 어깨가 따라 올라가지 않는지 살펴요.',
    sources: [ref.breathing, ref.ribs],
  },
});
