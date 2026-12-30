import notes from '../../../specialtyGuide/notes/joint-gentle-care';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-reformer-gentle-reformer-longbox-forearm-plank-glide': {
    concept: 'slide',
    question: '박스를 밀 때 등 위쪽은 어떻게 될까요?',
    explanation:
      '아래팔로 박스를 받치면 양쪽 어깨뼈 사이가 넓어져요. 이 지지를 유지한 채 어깨를 조금 보내면 캐리지가 움직여도 허리가 처지는지 확인할 수 있어요.',
    anchor: '플랫폼에 놓인 두 발과 박스 위의 아래팔',
    moving: '어깨와 함께 짧게 움직이는 박스',
    check: '먼저 강사와 박스가 캐리지 위에 단단히 고정됐는지 확인해요.',
    sources: [ref.scapula, ref.stability, ref.box],
  },
  'specialty-mat-gentle-mat-foam-roller-neck-release-deadbug': {
    concept: 'balance',
    question: '팔다리를 뻗을 때 공은 어느 쪽으로 움직이나요?',
    explanation:
      '한 팔과 반대쪽 다리가 멀어지면서 골반도 기울 수 있어요. 엉덩이 위쪽을 받치는 공이 한쪽으로 밀리면 팔다리를 어디까지 뻗었는지 살펴요.',
    anchor: '머리가 닿은 매트와 천골 아래의 미니볼',
    moving: '높은 대각선으로 뻗는 팔과 반대쪽 발',
    check: '머리는 매트에 둔 채 골반이 기울기 전에 돌아와요.',
    sources: [ref.lever, ref.pelvis, ref.ball],
  },
  'specialty-chair-gentle-chair-forearm-plank-pedal-stabilize': {
    concept: 'support',
    question: '페달이 올라오면 허리도 들리나요?',
    explanation:
      '몸을 사선으로 받치고 있는 아래팔과 달리 발은 페달을 따라 움직여요. 페달이 오르내릴 때 허리 높이가 달라지면 몸통도 따라 움직이고 있어요.',
    anchor: '패드를 깐 시트에 나란히 댄 두 아래팔',
    moving: '발볼로 가볍게 내렸다가 올라오는 페달',
    check: '팔꿈치가 어깨 아래에서 밀리지 않는지 살펴요.',
    sources: [ref.stability, ref.chairSpring],
  },
  'specialty-reformer-gentle-reformer-head-down-frog-decompression': {
    concept: 'lever',
    question: '다리를 낮추지 않고 위쪽으로 뻗는 이유는 뭘까요?',
    explanation:
      '다리를 낮게 뻗으면 다리 무게가 골반을 기울이려는 힘이 커져요. 위쪽 사선을 따라 뻗고 다시 접는 동안 꼬리뼈가 닿은 느낌을 살펴요.',
    anchor: '머리 받침에 기댄 뒤통수와 캐리지 위 꼬리뼈',
    moving: '뒤꿈치를 모은 채 위쪽으로 뻗는 두 다리',
    check: '무릎이 몸에 가까워질 때 꼬리뼈가 뜨기 전에 멈춰요.',
    cue: '뒤꿈치를 모아 높은 사선으로 뻗어요.',
    sources: [ref.lever, ref.pelvis, ref.reformerSetup],
  },
  'specialty-mat-gentle-mat-suboccipital-nod-foam-roller': {
    concept: 'roller',
    question: '고개를 끄덕이는 것과 드는 건 어떻게 다를까요?',
    explanation:
      '가볍게 끄덕일 때는 뒤통수의 무게가 롤러에 남아요. 머리까지 들어 올리면 롤러와 닿는 느낌이 줄어들어요.',
    anchor: '가로로 둔 롤러 위의 뒤통수',
    moving: '작게 끄덕인 뒤 옆으로 구르는 머리',
    check: '좌우로 굴릴 때도 턱을 세게 당기지 않는지 살펴요.',
    sources: [ref.head, ref.roller],
  },
  'specialty-mat-gentle-standing-foot-arch-doming-theraband': {
    concept: 'support',
    question: '발바닥 가운데를 들어도 어디는 바닥에 남을까요?',
    explanation:
      '발가락을 길게 펴고 발 앞쪽 두 곳과 뒤꿈치는 바닥에 남겨요. 가운데만 살짝 들었다면 엉덩이를 뒤로 보낼 때도 세 곳이 닿는지 느낄 수 있어요.',
    anchor: '엄지와 새끼발가락 아래, 뒤꿈치',
    moving: '살짝 올라오는 발바닥 가운데와 뒤로 가는 엉덩이',
    check: '앉았다 일어날 때 발가락이 안으로 말리지 않는지 봐요.',
    sources: [ref.arch, ref.hinge],
  },
  'specialty-cadillac-gentle-cadillac-supine-top-bar-scapular-glide': {
    concept: 'scapula',
    question: '팔꿈치를 계속 편 채로도 바가 올라갈까요?',
    explanation:
      '손목과 아래팔을 나란히 둔 채 어깨뼈가 매트에서 살짝 뜨면 바도 위로 가요. 팔꿈치를 굽혔다 펴는 동작 없이 바가 얼마나 움직이는지 살펴요.',
    anchor: '매트에 놓인 머리와 허리',
    moving: '조금 떴다가 다시 넓게 닿는 양쪽 어깨뼈',
    check: '강사와 바와 스프링을 먼저 확인하고 내려올 때 어깨뼈가 넓게 닿는지 봐요.',
    sources: [ref.scapula, ref.cadillacBar],
  },
  'specialty-chair-gentle-chair-seated-decompression-side-reach': {
    concept: 'side-bend',
    question: '페달에 손끝만 얹는 이유는 뭘까요?',
    explanation:
      '체중을 실으면 페달이 움직이는 만큼 몸통도 따라 기울 수 있어요. 양발과 반대쪽 엉덩이가 받친 상태에서 위쪽 팔을 멀리 보내요.',
    anchor: '바닥의 양발과 페달 반대쪽 엉덩이',
    moving: '대각선으로 뻗는 위쪽 팔과 옆구리',
    check: '몸을 세울 때 손으로 누르지 않고 두 발로 바닥을 딛는지 봐요.',
    sources: [ref.sideReach, ref.stability, ref.chairSpring],
  },
  'specialty-mat-gentle-mat-side-lying-open-book-rib-glide': {
    concept: 'rotation',
    question: '무릎을 받친 채로 어디까지 팔을 열까요?',
    explanation:
      '무릎이 롤러에 남아 있으면 가슴이 돌아갈 때 골반까지 따라가는지 살피기 쉬워요. 위쪽 팔은 가슴이 돌아간 만큼만 따라가요.',
    anchor: '롤러에 받친 위쪽 무릎',
    moving: '가슴을 따라 움직이는 팔과 시선',
    check: '닫을 때 가슴보다 팔이 먼저 앞으로 떨어지지 않는지 봐요.',
    sources: [ref.campus, ref.turn, ref.roller],
  },
  'specialty-reformer-gentle-reformer-standing-hip-hinge-glute-slide': {
    concept: 'slide',
    question: '돌아올 때 손으로 풋바를 당겨야 할까요?',
    explanation:
      '앞 정강이를 세우고 캐리지를 뒤로 밀면 앞발에 체중이 남아요. 풋바에 손을 가볍게 둔 채 그쪽 뒤꿈치로 바닥을 밀며 돌아와요.',
    anchor: '바닥을 딛는 앞발과 풋바에 가볍게 댄 손',
    moving: '뒤로 움직이는 캐리지와 조금 낮아지는 골반',
    check: '강사와 발 위치를 확인하고 앞발 뒤꿈치가 계속 닿는지 봐요.',
    sources: [ref.stability, ref.front, ref.reformerSetup],
  },
  'specialty-mat-gentle-mat-prone-forehead-pillow-glute-lift': {
    concept: 'support',
    question: '다리를 뒤로 뻗을 때 골반도 같이 뜨나요?',
    explanation:
      '허벅지와 함께 한쪽 골반까지 들리면 몸통도 옆으로 돌아가요. 양쪽 골반이 닿은 느낌을 비교하면 다리만 움직였는지 알 수 있어요.',
    anchor: '포갠 손등에 댄 이마와 골반 양쪽',
    moving: '뒤로 길어지며 살짝 뜨는 한쪽 허벅지',
    check: '다리를 내려놓은 뒤 반대쪽으로 바꿔요.',
    sources: [ref.hipMove, ref.pelvis],
  },
  'specialty-reformer-gentle-reformer-seated-theraband-low-angle-er': {
    concept: 'scapula',
    question: '팔을 벌릴 때 양쪽 어깨 높이는 그대로인가요?',
    explanation:
      '손을 골반 옆에서 조금씩 벌리면 아래로 향한 두 팔 사이가 넓어져요. 한쪽 어깨가 먼저 들리면 손 높이도 달라질 수 있어요.',
    anchor: '캐리지에 앉은 골반과 곧은 손목',
    moving: '낮은 V자로 조금씩 벌어지는 두 팔',
    check: '손을 모을 때도 손목이 꺾이거나 어깨가 올라가지 않는지 봐요.',
    sources: [ref.raise, ref.scapula, ref.resistance],
  },
});
