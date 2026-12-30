import notes from '../../../specialtyGuide/notes/stott-basi-precision';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-reformer-stott-reformer-second-position-parallel-glide': {
    concept: 'heel',
    question: '두 발은 멀리 떨어져 있어도 무릎은 나란히 움직일까요?',
    explanation:
      '두 뒤꿈치를 넓게 짚으면 양쪽 무릎 사이도 넓어져요. 돌아오며 무릎만 가운데로 모이지 않도록 발끝과 무릎이 향하는 방향을 비교해요.',
    anchor: '풋바 양끝의 뒤꿈치와 캐리지 위 골반',
    moving: '나란히 펴졌다 굽혀지는 두 무릎',
    check: '각 무릎이 그쪽 둘째 발가락을 따라 접히는지 봐요.',
    sources: [ref.rFoot, ref.movement, ref.reformerSetup],
  },
  'specialty-reformer-stott-reformer-second-position-medial-rotation': {
    concept: 'rotation',
    question: '다리를 안으로 돌릴 때 발목부터 비틀어도 될까요?',
    explanation:
      '허벅지부터 안쪽으로 조금 돌리면 무릎과 발끝 방향도 함께 달라져요. 발끝만 돌리면 발목이 꺾이고 무릎은 다른 곳을 향할 수 있어요.',
    anchor: '풋바 양끝의 발볼과 캐리지에 댄 골반',
    moving: '안으로 조금 돌아가는 허벅지와 무릎',
    check: '무릎을 끝까지 잠그지 않고 불편하면 발을 나란히 둬요.',
    sources: [ref.hipMove, ref.movement, ref.reformerSetup],
  },
  'specialty-reformer-stott-reformer-single-leg-bicycle-developpe': {
    concept: 'reach',
    question: '풋바를 미는 발과 공중의 발은 동시에 어디로 갈까요?',
    explanation:
      '한 발로 바를 밀면 캐리지가 멀어지고 반대편 다리는 위로 펴져요. 돌아올 때 공중에 있는 무릎이 뒤로 페달을 돌리듯 접히는지 봐요.',
    anchor: '풋바에 대고 미는 한 발과 골반',
    moving: '천장을 향했다 뒤로 원을 그리며 접히는 반대 다리',
    check: '두 다리의 방향이 달라질 때도 양쪽 골반을 나란히 둬요.',
    sources: [ref.hipMove, ref.rFoot, ref.reformerSetup],
  },
  'specialty-reformer-stott-reformer-bend-and-stretch-medial-lateral': {
    concept: 'rotation',
    question: '발끝을 세 방향으로 바꿔도 무엇이 같아야 할까요?',
    explanation:
      '발이 나란할 때와 바깥이나 안으로 살짝 돌렸을 때 무릎이 접히는 방향은 달라져요. 어느 쪽이든 꼬리뼈가 들리지 않는 만큼 접고 사선으로 뻗어요.',
    anchor: '캐리지에 닿은 꼬리뼈와 양발의 스트랩',
    moving: '나란히 두거나 바깥과 안으로 돌리는 두 다리',
    check: '방향을 바꿀 때마다 골반의 한쪽이 먼저 움직이지 않는지 살펴요.',
    sources: [ref.hipMove, ref.pelvis, ref.reformerSetup],
  },
  'specialty-reformer-stott-reformer-midback-triceps-and-45-reach': {
    concept: 'scapula',
    question: '첫 번째와 두 번째에 손이 내려가는 길은 어떻게 다를까요?',
    explanation:
      '먼저 팔꿈치를 갈비뼈 옆에 두고 아래팔을 펴면 손이 엉덩이 옆으로 내려와요. 다음에는 팔이 옆으로 벌어져 손끝이 넓은 V자를 그려요.',
    anchor: '캐리지에 댄 위팔과 테이블탑 자세의 두 다리',
    moving: '옆구리 가까이 내려갔다가 바깥으로 벌어지는 팔',
    check: '두 번 모두 손목을 펴고 어깨가 올라가지 않는지 살펴요.',
    sources: [ref.scapula, ref.movement, ref.reformerSetup],
  },
  'specialty-reformer-stott-reformer-back-rowing-plow-airplane': {
    concept: 'scapula',
    question: '팔을 뒤로 당길 때와 옆으로 펼 때 손의 높이가 같나요?',
    explanation:
      '처음에는 손이 골반 뒤까지 낮게 움직여요. 양옆으로 펼 때는 손이 어깨 높이에 오며 어깨뼈가 등 가운데로 조금 가까워져요.',
    anchor: '캐리지에 앉은 엉덩이와 세운 등',
    moving: '골반 뒤로 당긴 다음 양옆으로 펼치는 팔',
    check: '몸이 앞으로 쏠리지 않게 하고 등이 말리면 무릎을 조금 접어요.',
    sources: [ref.scapula, ref.raise, ref.reformerSetup],
  },
  'specialty-reformer-stott-reformer-back-rowing-rolldown-obliques': {
    concept: 'rotation',
    question: '뒤로 내려가며 한 팔을 접으면 골반도 돌아가나요?',
    explanation:
      '꼬리뼈에서부터 등을 말며 한쪽 팔꿈치를 접으면 시선과 가슴이 그쪽으로 돌아가요. 양쪽 엉덩이에 실린 무게를 비교하면 골반까지 따라 돌았는지 살피기 쉬워요.',
    anchor: '캐리지에 고르게 닿은 양쪽 엉덩이',
    moving: '뒤로 둥글게 말리는 등과 돌아가는 가슴',
    check: '몸통을 가운데로 가져올 때 한쪽 엉덩이에 무게가 몰리지 않는지 봐요.',
    sources: [ref.rRowing, ref.turn],
  },
  'specialty-reformer-stott-reformer-front-rowing-offering-salute': {
    concept: 'reach',
    question: '두 번 뻗는 손은 어디에서 출발할까요?',
    explanation:
      '처음에는 손바닥이 천장을 보도록 앞으로 내밀고 어깨 높이로 벌려요. 다음에는 이마 앞에 모은 두 손이 사선 위로 멀어져요.',
    anchor: '뒤통수에서 골반까지 곧게 세운 몸통',
    moving: '앞으로 내밀었다가 이마에서 다시 위로 뻗는 손',
    check: '손이 높아져도 아래 갈비뼈가 앞으로 들리지 않는지 살펴요.',
    sources: [ref.rReverse, ref.ribs],
  },
  'specialty-reformer-stott-reformer-side-arm-sitting-rotator-cuff': {
    concept: 'rotation',
    question: '옆구리에 팔꿈치를 두면 손은 어떤 길로 움직일까요?',
    explanation:
      '위팔이 안팎으로 도는 동안 팔꿈치를 제자리에 두면 아래팔이 수평으로 움직여요. 손목만 굽혀 손을 옮기는 것과 이 움직임을 구분해 봐요.',
    anchor: '옆구리에 댄 팔꿈치와 캐리지에 닿은 양쪽 엉덩이',
    moving: '수평으로 안팎을 오가는 손',
    check: '가벼운 스프링을 확인하고 허리가 한쪽으로 기울지 않는지 봐요.',
    sources: [ref.shoulder, ref.scapula, ref.stopper],
  },
  'specialty-reformer-stott-reformer-short-box-hawk-bow-and-arrow': {
    concept: 'rotation',
    question: '옆으로 기울인 뒤 가슴은 언제 돌릴까요?',
    explanation:
      '먼저 머리와 발끝 사이가 길어져 하나의 사선을 만들어요. 그다음 위쪽 팔꿈치를 뒤로 열며 가슴과 시선을 돌려야 두 움직임을 나눠 볼 수 있어요.',
    anchor: '숏박스에 닿은 엉덩이와 아래쪽 발을 받치는 끈',
    moving: '뒤로 열리는 팔꿈치와 돌아가는 가슴',
    check: '필요하면 박스를 짚고 허리 옆이 눌리면 덜 기울여요.',
    sources: [ref.turn, ref.sideReach, ref.box],
  },
  'specialty-reformer-stott-reformer-feet-pulling-straps-kneeling-one-leg': {
    concept: 'reach',
    question: '뒤꿈치를 높이 드는 것과 뒤로 미는 건 어떻게 다를까요?',
    explanation:
      '발을 위로 들려고 하면 허리가 함께 꺾일 수 있어요. 뒤꿈치가 수평으로 멀어질 때도 어깨뼈 사이가 넓고 골반이 제자리에 있는지 살펴요.',
    anchor: '기구를 미는 양손과 남은 무릎',
    moving: '스트랩을 건 발의 뒤꿈치와 접히는 무릎',
    check: '무릎을 다시 접을 때 남은 쪽 골반이 옆으로 밀리지 않는지 봐요.',
    sources: [ref.bird, ref.hipMove, ref.reformerSetup],
  },
  'specialty-mat-basi-mat-pelvic-curl-to-chest-lift-rotation-block': {
    concept: 'rotation',
    question: '상체를 들고 돌릴 때 팔꿈치보다 어디를 볼까요?',
    explanation:
      '골반을 말았다 내려놓은 뒤에는 두 손이 뒤통수를 받쳐요. 팔꿈치만 모으기보다 겨드랑이와 갈비뼈가 반대쪽 골반을 향할 때 가슴이 함께 돌아가요.',
    anchor: '바닥에 디딘 양발과 뒤통수를 받치는 손',
    moving: '먼저 말렸다 내려온 골반과 그다음 돌아가는 갈비뼈',
    check: '가슴의 높이가 달라지거나 손으로 목을 당기지 않는지 살펴요.',
    sources: [ref.basiMat, ref.turn, ref.head],
  },
  'specialty-reformer-basi-reformer-supine-abdominal-curl-arm-reach': {
    concept: 'flexion',
    question: '팔로 원을 그리면 윗몸도 위아래로 흔들리나요?',
    explanation:
      '스트랩을 누르며 상체를 조금 들면 어깨뼈 아래가 가볍게 떠요. 이 자리에서 손으로 작은 원을 그리며 가슴 높이가 달라지는지 비교해요.',
    anchor: '캐리지에 닿은 골반과 두 손의 스트랩',
    moving: '작은 원을 그리는 손과 살짝 들린 윗등',
    check: '목에 힘이 많이 들어가면 머리를 받치고 내려올 때는 윗등부터 닿아요.',
    sources: [ref.arms, ref.head, ref.reformerSetup],
  },
  'specialty-cadillac-basi-cadillac-hip-opener-frog-circle-flow': {
    concept: 'rotation',
    question: '두 스프링 중 한쪽이 먼저 움직이는지 어떻게 알까요?',
    explanation:
      '뒤꿈치를 모아 뻗으면 두 발이 같은 자리에서 원을 시작해요. 다리를 벌렸다 모을 때 높이와 속도를 비교하면 어느 쪽이 먼저 돌아왔는지 볼 수 있어요.',
    anchor: '기둥을 짚은 양손과 매트에 닿은 윗등',
    moving: '각자 스프링에 걸린 발과 양쪽 다리의 원',
    check: '허리가 뜨거나 한쪽 발이 먼저 돌아오면 원을 작게 그려요.',
    cue: '두 발의 원이 같은 속도로 닫히는지 봐요.',
    sources: [ref.hipMove, ref.pelvis, ref.cadillacGear],
  },
  'specialty-chair-basi-chair-lunge-forward-upright-pulse': {
    concept: 'balance',
    question: '올라갈 때 앞발 뒤꿈치를 왜 시트에 남길까요?',
    explanation:
      '시트는 움직이지 않고 뒷발이 닿은 페달만 오르내려요. 앞발 뒤꿈치로 시트를 밀면 반동을 쓰지 않고 골반이 올라가는지 확인할 수 있어요.',
    anchor: '시트 가운데 앞발 뒤꿈치와 핸들이나 벽에 댄 손',
    moving: '위로 올라가는 골반과 천천히 내려오는 페달',
    check: '내려올 때 앞무릎이 둘째 발가락을 향하는지 살펴요.',
    sources: [ref.stability, ref.chairSpring],
  },
  'specialty-barrel-basi-barrel-side-over-oblique-lengthening': {
    concept: 'side-bend',
    question: '옆으로 내려간 몸통은 어디까지 다시 올라올까요?',
    explanation:
      '발과 골반이 받친 채 위쪽 옆구리가 길어지면 머리는 배럴 곡선을 따라 멀어져요. 돌아올 때 발끝부터 머리까지 한 줄이 되는 곳이 멈출 자리예요.',
    anchor: '사다리에 엇갈려 건 두 발과 배럴 위 골반 옆면',
    moving: '곡면을 따라 내려갔다 올라오는 위쪽 옆구리',
    check: '강사와 발 고정을 먼저 확인하고 반동 없이 돌아와요.',
    sources: [ref.sideReach, ref.stability, ref.ladder],
  },
  'specialty-cadillac-stott-cadillac-push-through-seated-cat-stretch': {
    concept: 'articulation',
    question: '상단 바를 앞으로 밀 때 아랫배는 어느 쪽으로 갈까요?',
    explanation:
      '손은 앞으로 가고 아랫배는 뒤로 물러나며 등이 둥글어져요. 꼬리뼈부터 등을 세울 때도 두 손은 바와 함께 돌아와요.',
    anchor: '기둥에 댄 양발과 바를 감싼 두 손',
    moving: '앞으로 가는 바와 뒤로 당겨지는 아랫배',
    check: '위쪽 스프링을 강사와 확인하고 바가 위로 튀지 않게 끝까지 잡아요.',
    sources: [ref.catBar, ref.cadillacBar],
  },
  'specialty-chair-stott-chair-mermaid-kneeling-side-press': {
    concept: 'side-bend',
    question: '몸을 세울 때 손목에 무게가 더 실리나요?',
    explanation:
      '두 무릎 위에 골반을 두면 안쪽 손이 페달을 따라 내려가도 몸을 아래에서 받칠 수 있어요. 돌아올 때는 바깥 옆구리가 짧아지면서 몸통이 세워져요.',
    anchor: '도톰한 매트 위 두 무릎과 그 위의 골반',
    moving: '페달을 따라 기우는 몸통과 길어지는 바깥 옆구리',
    check: '페달에 기대지 않고 안쪽 어깨가 귀에서 멀어지는지 봐요.',
    sources: [ref.wundaSide, ref.chairSpring],
  },
  'specialty-mat-stott-mat-breast-stroke-prep-thoracic-lift': {
    concept: 'extension',
    question: '낮게 엎드린 채로도 윗등을 펼 수 있을까요?',
    explanation:
      '머리를 높이 들지 않아도 코끝과 명치가 앞쪽으로 멀어지면 윗등이 펴져요. 목이 윗등의 선을 이어 가는지 옆에서 확인해요.',
    anchor: '매트에 닿은 골반 앞쪽과 길게 편 다리',
    moving: '앞으로 길어지는 코끝과 명치',
    check: '골반 앞쪽을 매트에 두고 허리가 꺾이지 않게 낮은 높이로 돌아와요.',
    sources: [ref.stottBreast, ref.head],
  },
  'specialty-reformer-stott-reformer-adductor-stretch-frog-combo': {
    concept: 'rotation',
    question: '두 다리가 언제 마름모로 바뀌나요?',
    explanation:
      '천장으로 뻗었던 다리가 양옆으로 벌어진 뒤 무릎이 조금 접히며 두 발바닥이 만나요. 그 자리에서 사선 앞으로 밀면 다리가 길어지며 다시 모여요.',
    anchor: '캐리지에 닿은 골반과 스트랩 속 양발',
    moving: '양옆으로 벌어졌다 마름모를 만드는 두 다리',
    check: '처음 다리를 벌릴 때 골반이 캐리지에 계속 닿는지 확인해요.',
    sources: [ref.hipMove, ref.movement, ref.reformerSetup],
  },
  'specialty-reformer-basi-reformer-down-stretch-thoracic-swan-arc': {
    concept: 'extension',
    question: '캐리지가 돌아올 때 풋바를 어느 쪽으로 밀까요?',
    explanation:
      '발과 무릎이 돌아오는 동안 손은 고정된 풋바를 아래쪽으로 밀어요. 골반을 앞에 둔 채 가슴이 앞으로 길어지면 엉덩이부터 뒤로 빠지는 움직임과 구분돼요.',
    anchor: '풋바에 올린 손과 어깨 받침의 뒤꿈치',
    moving: '앞쪽 위로 올라오며 열리는 가슴',
    check: '허리를 젖혀 높이 들기보다 무릎부터 가슴까지 길이를 살펴요.',
    cue: '풋바를 아래로 밀며 가슴을 앞으로 열어요.',
    sources: [ref.rDown, ref.scapula, ref.reformerSetup],
  },
});
