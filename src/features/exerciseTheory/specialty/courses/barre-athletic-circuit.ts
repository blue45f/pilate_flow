import notes from '../../../specialtyGuide/notes/barre-athletic-circuit';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-reformer-barre-reformer-second-position-plie-releve-pulse': {
    concept: 'heel',
    question: '캐리지를 열면서 곧바로 뒤꿈치도 들어야 할까요?',
    explanation:
      '먼저 발끝 쪽으로 무릎을 벌려 앉으며 캐리지를 조금 열어요. 뒤꿈치까지 들면 발바닥으로 받치는 면이 좁아지니 강사와 균형을 확인한 뒤에만 이어요.',
    anchor: '지지대 위의 손, 플랫폼과 캐리지에 나눠 디딘 두 발',
    moving: '열리며 굽혀지는 양쪽 무릎과 그다음 들리는 뒤꿈치',
    check: '캐리지의 미끄럼 방지 패드와 손으로 짚을 자리를 먼저 확인해요.',
    sources: [ref.balance, ref.reformerSideSplits, ref.reformerSetup],
  },
  'specialty-reformer-barre-reformer-standing-strap-arabesque-attitude': {
    concept: 'hinge',
    question: '뒷다리를 편 자세에서 무엇을 바꾸면 애티튜드가 될까요?',
    explanation:
      '처음에는 허리를 꺾지 않고 뒷다리를 길게 뻗어 올려요. 그 높이에서 든 쪽 무릎을 바깥으로 조금 접으면 다리의 모양이 달라져요.',
    anchor: '풋바의 두 손과 살짝 굽힌 앞다리',
    moving: '뒤로 길게 뻗었다가 무릎을 접는 스트랩 쪽 다리',
    check: '강사와 스트랩을 확인하고 다리 높이를 바꿀 때도 두 손을 풋바에 둬요.',
    cue: '뒤로 길게 뻗은 다음 무릎을 조금 접어요.',
    sources: [ref.hipMove, ref.movement, ref.reformerSetup],
  },
  'specialty-chair-barre-chair-curtsy-lunge-releve-combo': {
    concept: 'balance',
    segment: '교차해 앉고 일어나는 부분',
    question: '다리를 교차할 때 어디까지 보내도 될까요?',
    explanation:
      '체어 가까이 있는 발을 뒤로 교차해도 몸무게는 바닥에 디딘 발에 남아요. 교차하는 발을 따라 앞무릎까지 비틀리면 두 발의 간격을 다시 살펴요.',
    anchor: '몸무게를 받는 바깥 발과 페달에 댄 안쪽 발볼',
    moving: '대각선 뒤로 교차한 발과 함께 내려가는 페달',
    check: '무릎이 비틀리면 교차하는 폭을 줄여요.',
    sources: [ref.stability, ref.movement, ref.chairSpring],
  },
  'specialty-cadillac-barre-cadillac-rolldown-bar-plie-releve-squat': {
    concept: 'heel',
    question: '플리에와 릴레베를 어떻게 다른 박자로 나눌까요?',
    explanation:
      '무릎을 굽혀 앉는 플리에에서는 몸의 높이가 낮아져요. 그 자리에서 뒤꿈치를 드는 릴레베로 이어지면 바닥을 받치는 곳이 발 앞쪽으로 옮겨 가요.',
    anchor: '바닥을 딛는 양발과 가슴 아래에 둔 롤다운 바',
    moving: '접히는 무릎과 차례로 들리는 뒤꿈치',
    check: '바에 매달리지 않고 돌아오는 박자는 강사와 먼저 맞춰요.',
    sources: [ref.balance, ref.barreBase, ref.cadillacGear],
  },
  'specialty-mat-barre-mat-side-kneeling-rainbow-attitude-tap': {
    concept: 'reach',
    question: '앞뒤로 짚는 발끝은 어디를 지나갈까요?',
    explanation:
      '위쪽 발끝을 앞에 댄 뒤 골반을 고르게 두고 반원을 그려 뒤로 넘겨요. 마지막에는 골반 높이에서 무릎을 조금 접어 원의 모양을 바꿔요.',
    anchor: '매트를 짚은 한쪽 손과 수직으로 세운 아래 허벅지',
    moving: '앞에서 뒤로 반원을 그리는 위쪽 발끝',
    check: '위쪽 다리가 지나갈 때 아래 허벅지가 옆으로 기울지 않는지 봐요.',
    sources: [ref.sideKneel, ref.hipMove],
  },
  'specialty-mat-barre-mat-forearm-attitude-donkey-pulse': {
    concept: 'rotation',
    question: '무릎을 접은 채 발끝만 조금 올릴 때 어디를 볼까요?',
    explanation:
      '종아리가 안쪽 사선으로 접혀 있어도 무릎은 골반보다 조금 바깥을 향해요. 발끝이 올라갈 때 허리까지 같이 움직이지 않는지 살펴요.',
    anchor: '어깨 바로 아래에 나란히 놓은 양쪽 팔꿈치',
    moving: '바깥으로 연 무릎과 사선 위로 움직이는 발끝',
    check: '양쪽 팔꿈치에 무게가 비슷하게 실리는지 느껴요.',
    sources: [ref.hipMove, ref.pelvis],
  },
  'specialty-reformer-athletic-reformer-skater-side-lunge-glide': {
    concept: 'slide',
    question: '스케이터에서 엉덩이를 뒤로 보낸 뒤에는 어느 발이 움직일까요?',
    explanation:
      '두 발이 서로 다른 곳에 있어 한쪽은 플랫폼에 남고 한쪽만 캐리지와 함께 움직여요. 등과 엉덩이 높이를 지키면 다리가 벌어지는 만큼 몸통이 따라가는지 살펴볼 수 있어요.',
    anchor: '플랫폼 위 발바닥과 굽혀 둔 무릎',
    moving: '곧은 등 아래에서 옆으로 밀리는 반대 발',
    check: '돌아올 때 플랫폼 쪽 발을 고르게 딛고 무릎이 안으로 말리지 않는지 봐요.',
    sources: [ref.hinge, ref.reformerSideSplits, ref.reformerSetup],
  },
  'specialty-reformer-athletic-reformer-plank-to-arabesque-knee-tuck': {
    concept: 'slide',
    question: '가슴 쪽으로 당기는 무릎은 캐리지에 닿은 쪽일까요?',
    explanation:
      '한쪽 발볼은 계속 캐리지 위에 두고 반대 다리를 길게 뻗어요. 들어 올린 쪽 무릎이 가슴에 가까워질 때 캐리지도 함께 들어와요.',
    anchor: '낮은 풋바의 두 손과 캐리지 위 한쪽 발볼',
    moving: '공중에서 접히는 무릎과 가까워지는 캐리지',
    check: '강사와 풋바를 확인하고 다시 밀 때 어깨가 손목 위에 있는지 봐요.',
    sources: [ref.climb, ref.glide, ref.reformerSetup],
  },
  'specialty-mat-barre-standing-dumbbell-biceps-plie-releve': {
    concept: 'reach',
    question: '무릎과 팔꿈치가 같은 순간에 구부러질까요?',
    explanation:
      '무릎을 굽혀 앉을 때는 양손의 아령을 옆쪽 사선으로 보내요. 다리를 펴며 일어설 때 팔꿈치가 접혀 두 팔이 V자로 바뀌어요.',
    anchor: '넓게 벌려 디딘 양발과 곧은 손목',
    moving: '앉을 때 뻗는 팔과 서며 접는 팔꿈치',
    check: '어깨가 따라 올라가면 아령을 내려놓고 맨손으로 이어 가요.',
    sources: [ref.barreBase, ref.raise],
  },
  'specialty-mat-barre-standing-magiccircle-releve-thigh-pulse': {
    concept: 'ring',
    question: '뒤꿈치를 든 채로도 링을 천천히 풀 수 있을까요?',
    explanation:
      '허벅지로 눌렀던 링은 원래의 너비로 돌아가려 해요. 벽이나 의자를 짚은 상태에서 뒤꿈치 높이를 바꾸지 않고 링이 천천히 펴지는지 살펴요.',
    anchor: '벽이나 의자 등받이에 댄 손과 나란히 디딘 두 발',
    moving: '무릎 위에서 조금씩 좁아졌다 넓어지는 링',
    check: '발가락에 힘이 많이 들어가면 뒤꿈치를 내려요.',
    sources: [ref.stretch, ref.ring, ref.wallBalance],
  },
  'specialty-barrel-barre-barrel-standing-portdebras-side-over': {
    concept: 'side-bend',
    question: '한쪽 다리를 올린 채 옆으로 기울이면 어디가 길어질까요?',
    explanation:
      '올린 다리 쪽으로 기울이면 반대쪽 옆구리가 길어져요. 가운데로 돌아와 다른 쪽으로 기울이면 같은 다리를 받친 채 양옆을 비교할 수 있어요.',
    anchor: '바닥의 한 발과 배럴 쿠션에 얹은 반대쪽 뒤꿈치',
    moving: '머리 위에 둥근 팔을 두고 기울이는 몸통',
    check: '한쪽 골반이 들리면 무릎을 조금 풀고 손으로 무릎을 누르지 않아요.',
    sources: [ref.sideReach, ref.barrelStand, ref.ladder],
  },
  'specialty-reformer-athletic-reformer-longbox-swan-to-swimming-beat': {
    concept: 'extension',
    question: '팔다리를 바꿀 때 가슴이 한쪽으로 기우나요?',
    explanation:
      '한 팔과 반대편 다리를 뻗는 동안 롱박스가 몸통을 받쳐요. 높이보다 길이를 늘리면서 아래 갈비뼈 양쪽이 같은 정도로 박스에 닿는지 느껴 봐요.',
    anchor: '롱박스에 닿은 아래 갈비뼈',
    moving: '서로 반대 방향으로 뻗는 한 팔과 반대쪽 다리',
    check: '박스 앞 바닥을 보며 손과 발을 바꿀 때도 등이 흔들리지 않는지 봐요.',
    sources: [ref.stottBreast, ref.bird, ref.box],
  },
  'specialty-reformer-athletic-reformer-box-kneeling-arabesque-sweep': {
    concept: 'rotation',
    question: '다리가 뒤에서 옆으로 올 때 어느 높이를 유지할까요?',
    explanation:
      '뒤로 뻗은 다리를 골반 높이에 두고 같은 높이에서 옆으로 옮겨요. 몸통이 다리 쪽으로 기울면 발이 움직인 거리와 몸 전체가 옮겨간 거리가 섞여요.',
    anchor: '롱박스 위 두 팔뚝과 골반 아래 한쪽 무릎',
    moving: '끈을 걸고 뒤에서 옆 사선으로 움직이는 다리',
    check: '허리가 흔들리거나 몸통이 따라 기울면 반원을 줄여요.',
    sources: [ref.hipMove, ref.stability, ref.box],
  },
  'specialty-mat-barre-mat-standing-passe-hinge-airplane': {
    concept: 'hinge',
    question: '몸을 기울일 때 뒷다리는 얼마나 올릴까요?',
    explanation:
      '무릎 옆에 놓였던 발끝이 뒤로 멀어지며 몸통이 그만큼 앞쪽으로 기울어요. 지지하는 다리 위에서 골반이 옆으로 열리지 않는지 확인해요.',
    anchor: '벽 옆에 디딘 한 발과 필요할 때 벽을 짚는 손',
    moving: '앞으로 기우는 몸통과 뒤쪽으로 올라오는 다리',
    check: '필요하면 벽을 짚고 다시 선 뒤 발끝을 무릎 옆으로 가져와요.',
    sources: [ref.rdl, ref.wallBalance],
  },
  'specialty-cadillac-barre-cadillac-standing-armspring-portdebras-twist': {
    concept: 'rotation',
    question: '한 손의 스프링을 당길 때 몸통은 언제 돌릴까요?',
    explanation:
      '앞무릎을 발끝 쪽에 둔 채 가슴부터 방향을 바꿔요. 둥근 팔은 그 회전을 따라 호를 그리며 손잡이를 끌어와요.',
    anchor: '앞발과 발끝 쪽을 향한 무릎',
    moving: '가슴을 따라 둥글게 움직이는 안쪽 팔과 손잡이',
    check: '정면으로 돌아올 때 팔이 스프링에 먼저 끌려가지 않는지 봐요.',
    sources: [ref.turn, ref.lunge, ref.cadillacGear],
  },
  'specialty-reformer-athletic-reformer-scooter-releve-heel-lift': {
    concept: 'heel',
    question: '스쿠터에서 들어 올린 앞쪽 뒤꿈치는 다시 내려갈까요?',
    explanation:
      '앞쪽 뒤꿈치는 들린 높이를 유지하고 뒷발만 캐리지와 함께 오가요. 앞무릎 높이도 함께 살펴보면 다리를 밀 때 몸 전체가 오르내리는지 보여요.',
    anchor: '앞발 엄지발가락 아래와 풋바를 짚은 양손',
    moving: '뒤쪽 발이 밀어내는 캐리지',
    check: '균형이 흔들리면 앞발 뒤꿈치를 내려요.',
    sources: [ref.balance, ref.stability, ref.reformerSetup],
  },
  'specialty-chair-athletic-chair-sidestep-pedal-pump-circuit': {
    concept: 'balance',
    question: '체어에 핸들이 없을 때도 발을 페달에서 뗄까요?',
    explanation:
      '반대쪽 무릎을 들면 몸을 받치는 곳이 하나 줄어요. 이 구간은 핸들이 고정된 체어에서 강사와 균형을 확인한 뒤에만 진행해요.',
    anchor: '강사와 고정을 확인한 핸들과 시트 쪽 발',
    moving: '위로 올라왔다가 발볼부터 페달에 닿는 반대쪽 다리',
    check: '핸들이 없으면 발을 페달에 둔 기본 스텝업으로 해요.',
    sources: [ref.stability, ref.chairSpring],
  },
  'specialty-mat-barre-mat-seated-diamond-spine-twist-pulse': {
    concept: 'rotation',
    question: '두 번째로 숨을 내쉴 때 더 멀리 돌아야 할까요?',
    explanation:
      '내쉬는 숨은 두 번으로 나누지만 두 번째에 몸을 더 비틀지 않아요. 돌아간 자리에서 등을 길게 세우고 다시 가운데로 와요.',
    anchor: '마주 댄 발바닥과 매트에 남은 양쪽 엉덩이',
    moving: '둥글게 편 팔과 함께 돌아가는 가슴과 갈비뼈',
    check: '허벅지 안쪽이 당기면 무릎 아래를 쿠션으로 받쳐요.',
    sources: [ref.turn, ref.breathing],
  },
  'specialty-reformer-athletic-reformer-jumpboard-single-leg-turnout-land': {
    concept: 'support',
    question: '발을 좁혔다 벌려도 착지할 때 무엇이 같을까요?',
    explanation:
      '발의 간격은 두 발이 떨어진 동안에 바뀌어요. 다시 발가락에서 발볼과 뒤꿈치까지 차례로 닿으며 두 무릎이 각자 발끝 쪽으로 굽혀져요.',
    anchor: '캐리지에 내려놓은 머리와 골반',
    moving: '공중에서 좁아졌다가 넓어지는 두 발 간격',
    check: '착지할 두 자리를 강사와 미리 확인하고 점프 중에는 고개를 들지 않아요.',
    sources: [ref.jump, ref.barreFeet, ref.board],
  },
  'specialty-mat-athletic-mat-plank-shoulder-tap-to-pike-reach': {
    concept: 'support',
    question: '반대쪽에 손을 뻗을 때 골반은 언제 올라갈까요?',
    explanation:
      '어깨를 번갈아 짚을 때는 골반이 옆으로 기울지 않게 둬요. 그다음 골반을 위로 들어 몸을 접고 나서 손을 반대편 정강이나 발목 쪽으로 보내요.',
    anchor: '매트 너비로 벌린 두 발과 남은 한 손',
    moving: '반대 어깨를 짚었다가 골반을 든 뒤 정강이로 향하는 손',
    check: '두 발은 넓게 딛고 어깨를 짚는 동작과 골반을 드는 동작을 나눠요.',
    cue: '어깨를 먼저 짚고 골반을 들어 발 쪽으로 뻗어요.',
    sources: [ref.glide, ref.stability],
  },
  'specialty-mat-barre-standing-reverence-portdebras-closing': {
    concept: 'breath',
    question: '두 팔을 크게 편 뒤에 인사는 언제 시작할까요?',
    explanation:
      '먼저 양팔을 앞에서 위로 펼치며 가슴이 열려요. 어깨가 다시 내려온 뒤 한 발을 뒤로 교차하고 무릎을 살짝 굽히면 인사로 이어져요.',
    anchor: '모은 뒤꿈치와 앞을 보는 시선',
    moving: '큰 원을 그리며 열리는 팔과 뒤에서 교차하는 한 발',
    check: '발을 옮길 때도 먼 곳에 시선을 두고 편안하게 내쉬어요.',
    sources: [ref.breathing, ref.stability],
  },
});
