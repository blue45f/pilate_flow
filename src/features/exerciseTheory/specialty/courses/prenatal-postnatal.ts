import notes from '../../../specialtyGuide/notes/prenatal-postnatal';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-reformer-prenatal-seated-box-ribcage-360-breath': {
    concept: 'breath',
    question: '밴드를 조이지 않으면 무엇이 느껴질까요?',
    explanation:
      '아래쪽 갈비뼈에 느슨하게 닿은 밴드는 숨이 들어올 때 옆과 뒤로도 넓어져요. 숨을 내보낼 때 다시 돌아오는 느낌을 따라가 봐요.',
    anchor: '박스에 닿은 엉덩이와 느슨한 밴드',
    moving: '숨에 따라 넓어지는 옆구리와 등',
    check: '어깨를 들어 숨을 더 채우려 하지 않는지 살펴요.',
    sources: [ref.breathing, ref.antenatal, ref.postnatal],
  },
  'specialty-chair-prenatal-seated-wide-stance-chair-footwork': {
    concept: 'support',
    question: '페달이 올라올 때는 어디를 살필까요?',
    explanation:
      '페달과 함께 무릎이 올라오면 허벅지가 몸통에 가까워져요. 무릎과 발끝을 같은 방향으로 두고 골반 앞이 답답해지기 전에 멈춰요.',
    anchor: '체어 시트에 기댄 골반과 페달에 올린 두 발',
    moving: '페달이 올라오며 굽혀지는 무릎',
    check: '페달을 먼저 밟지 않고 시트에 앉은 뒤 발을 올려요.',
    sources: [ref.movement, ref.antenatal, ref.chairSpring],
  },
  'specialty-reformer-prenatal-reformer-box-seated-strap-row': {
    concept: 'scapula',
    question: '팔을 다시 뻗을 때 가슴도 앞으로 움직이나요?',
    explanation:
      '끈이 돌아가면 손과 팔꿈치가 함께 앞으로 나가요. 두 발과 엉덩이가 닿은 자리를 느끼면 몸통까지 따라 기우는지 알기 쉬워요.',
    anchor: '박스에 앉은 엉덩이와 바닥에 댄 발',
    moving: '뒤로 가는 팔꿈치와 가까워지는 양쪽 어깨뼈',
    check: '팔꿈치를 보낼 때 어깨가 귀 쪽으로 솟지 않는지 봐요.',
    sources: [ref.scapula, ref.box],
  },
  'specialty-mat-prenatal-quadruped-cat-pelvic-hug': {
    concept: 'slide',
    question: '발끝이 매트에 닿아 있는 이유는 뭘까요?',
    explanation:
      '발끝을 매트에 둔 채 밀면 다리가 뒤로 길어지는 방향을 따라가기 쉬워요. 발을 얼마나 멀리 보냈는지보다 골반이 어느 쪽으로 기우는지 살펴요.',
    anchor: '매트를 짚은 두 손과 남은 무릎',
    moving: '매트를 스치며 뒤로 가는 한쪽 발끝',
    check: '다리를 바꿀 때도 허리 아래가 꺼지지 않는지 확인해요.',
    sources: [ref.bird, ref.pelvis, ref.antenatal],
  },
  'specialty-mat-prenatal-side-lying-pillow-clamshell-lift': {
    concept: 'rotation',
    question: '무릎과 골반이 같이 뒤로 넘어가나요?',
    explanation:
      '뒤꿈치를 붙이고 위쪽 무릎만 열면 허벅지가 바깥으로 돌아가요. 골반까지 뒤로 넘어가면 무릎 사이가 더 벌어져도 몸통이 함께 움직인 거예요.',
    anchor: '받쳐 둔 머리와 맞닿은 뒤꿈치',
    moving: '옆으로 조금 열리는 위쪽 무릎',
    check: '공의 위치는 강사와 맞추고 골반이 기울기 전에 무릎을 닫아요.',
    sources: [ref.clamPelvis, ref.pelvis],
  },
  'specialty-mat-postnatal-supine-transverse-zip-heel-slide': {
    concept: 'slide',
    question: '뒤꿈치를 밀 때 손끝으로 무엇을 살필까요?',
    explanation:
      '뒤꿈치가 멀어지면서 배 가운데가 올라오는지 손끝으로 가볍게 느껴 봐요. 발을 되돌릴 때까지 머리는 매트에 편하게 둬요.',
    anchor: '매트에 내려놓은 머리와 배꼽 옆에 닿은 손끝',
    moving: '매트를 따라 오가는 한쪽 뒤꿈치',
    check: '허리가 뜨거나 배 가운데가 올라오면 밀어내는 폭을 줄여요.',
    sources: [ref.pelvis, ref.postnatal],
  },
  'specialty-reformer-prenatal-tall-kneeling-reformer-chest-expansion': {
    concept: 'scapula',
    question: '끈을 당길 때 허리도 뒤로 꺾이나요?',
    explanation:
      '두 손이 골반 옆에 가까워지면 어깨 앞이 열려요. 갈비뼈까지 앞으로 나가면 허리도 함께 젖혀져요.',
    anchor: '패드 위 무릎이나 앉아서 닿은 엉덩이',
    moving: '양쪽 끈을 골반 옆으로 끌어오는 손',
    check: '균형이 흔들리면 강사와 엉덩이를 받칠 자리부터 확인해요.',
    sources: [ref.scapula, ref.ribs, ref.reformerSetup],
  },
  'specialty-cadillac-prenatal-standing-cadillac-scapular-hug': {
    concept: 'reach',
    question: '팔을 열 때도 두 손이 보이나요?',
    explanation:
      '두 손이 보이는 동안에는 팔이 몸 옆 어디까지 왔는지 눈으로 확인할 수 있어요. 손을 더 뒤로 보내려다 갈비뼈까지 들리는지 살펴요.',
    anchor: '앞뒤로 디딘 발과 정면을 향한 몸통',
    moving: '옆으로 열렸다가 앞에서 마주 보는 손끝',
    check: '손끝이 가슴 앞에서 마주 볼 때 몸이 앞으로 쏠리지 않는지 봐요.',
    sources: [ref.arms, ref.ribs, ref.cadillacGear],
  },
  'specialty-barrel-prenatal-seated-barrel-mermaid-rib-space': {
    concept: 'side-bend',
    question: '옆으로 기울어질 때 시선은 어디를 향할까요?',
    explanation:
      '정면을 보면 가슴이 돌아가는지 알아차리기 쉬워요. 팔을 든 쪽 갈비뼈가 골반에서 멀어지는 느낌을 따라가요.',
    anchor: '낮은 단이나 시트에 닿은 엉덩이',
    moving: '팔을 든 쪽의 갈비뼈와 옆구리',
    check: '아래쪽 옆구리가 눌리지 않게 머리부터 천천히 세워요.',
    sources: [ref.sideReach, ref.movement],
  },
  'specialty-mat-postnatal-glute-bridge-miniball-neutral-lift': {
    concept: 'support',
    question: '골반을 들어 올릴 높이는 어디를 보고 정할까요?',
    explanation:
      '뒤꿈치가 바닥을 받치는 동안 골반은 올라가고 공은 두 무릎 사이에 남아요. 갈비뼈까지 따라 올라오지 않는 높이에서 잠시 머물러요.',
    anchor: '뒤꿈치와 무릎 사이에 가볍게 낀 공',
    moving: '매트에서 들렸다 내려오는 골반',
    check: '내려오는 동안 공을 계속 가볍게 감싸고 있는지 살펴요.',
    sources: [ref.ribs, ref.postnatal, ref.ball],
  },
  'specialty-reformer-prenatal-reformer-standing-supported-scooter': {
    concept: 'slide',
    question: '방향을 바꾸기 전에 왜 캐리지를 확인할까요?',
    explanation:
      '두 손과 바닥에 디딘 발이 몸을 받치는 동안 뒷발과 캐리지만 뒤로 가요. 캐리지가 움직이는 중에는 뒷발의 위치도 달라지고 있어요.',
    anchor: '미끄럼 방지 패드에 디딘 발과 풋바를 짚은 두 손',
    moving: '뒤로 밀리는 캐리지와 그 위의 발',
    check: '상체를 깊게 숙이지 말고 캐리지가 완전히 돌아온 뒤 방향을 바꿔요.',
    sources: [ref.stability, ref.reformerSetup],
  },
  'specialty-mat-postnatal-foam-roller-wall-angel-standing': {
    concept: 'rotation',
    question: '팔꿈치가 벌어지지 않아도 밴드가 늘어날까요?',
    explanation:
      '팔꿈치를 몸 가까이 두고 위팔을 바깥으로 돌리면 아래팔과 엄지가 양옆으로 벌어져요. 이 움직임만으로도 손 사이의 밴드가 늘어나요.',
    anchor: '옆구리 가까이에 둔 팔꿈치',
    moving: '바깥쪽으로 벌어지는 두 엄지손가락',
    check: '어깨가 올라가거나 허리가 꺾이면 손을 덜 벌려요.',
    sources: [ref.shoulder, ref.scapula],
  },
});
