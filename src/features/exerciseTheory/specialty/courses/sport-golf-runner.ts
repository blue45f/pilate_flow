import notes from '../../../specialtyGuide/notes/sport-golf-runner';
import { composeCourse } from '../compose';
import { sources as ref } from '../sources';

export default composeCourse(notes, {
  'specialty-reformer-sport-golfer-reformer-kneeling-bow-and-arrow': {
    concept: 'rotation',
    question: '활을 당기듯 돌릴 때 골반은 어디를 향할까요?',
    explanation:
      '안쪽 팔을 앞으로 뻗어 두면 출발 방향이 보여요. 바깥쪽 팔꿈치와 가슴이 뒤로 돌아가는 동안 골반까지 따라가는지 이 방향과 비교해요.',
    anchor: '캐리지의 양쪽 무릎과 앞을 향한 골반',
    moving: '스트랩을 당기는 팔꿈치와 함께 도는 가슴',
    check: '골반이 움직이기 전에 멈췄다가 가슴과 팔을 함께 돌려놓아요.',
    sources: [ref.turn, ref.scapula],
  },
  'specialty-cadillac-sport-golfer-cadillac-diagonal-woodchop-press': {
    concept: 'spring',
    question: '우드찹에서는 골반도 같이 돌까요?',
    explanation:
      '발바닥이 바닥을 밀며 골반과 가슴이 같은 쪽으로 돌아요. 위쪽 스프링이 다시 줄어들 때는 손잡이가 당겨지는 쪽으로 몸통이 먼저 끌려가지 않는지 봐요.',
    anchor: '바닥을 미는 양발과 한데 모은 두 손',
    moving: '사선 아래로 가는 손과 함께 도는 골반과 가슴',
    check: '돌아오는 동안 두 손과 가슴 사이의 거리가 급하게 바뀌지 않는지 살펴요.',
    sources: [ref.movement, ref.gratz, ref.cadillacGear],
  },
  'specialty-reformer-sport-runner-reformer-single-leg-hip-lock-lunge': {
    concept: 'balance',
    question: '러닝처럼 팔을 흔드는 건 언제부터일까요?',
    explanation:
      '뒷발을 보낼 때는 앞발이 남아서 골반을 받쳐요. 이 상태에서 골반 양쪽의 높이가 같고 앞무릎이 안쪽으로 기울지 않는지 먼저 봐요.',
    anchor: '바닥을 딛는 앞발과 손이 닿는 풋바',
    moving: '뒷발 아래 캐리지와 균형을 잡은 뒤 흔드는 팔',
    check: '앞발로 바닥을 밀어 돌아온 뒤 균형이 잡힐 때만 반대쪽 팔을 움직여요.',
    sources: [ref.stability, ref.front, ref.reformerSetup],
  },
  'specialty-reformer-sport-runner-reformer-eccentric-achilles-tendon': {
    concept: 'heel',
    question: '올라갈 때와 내려올 때 디디는 발이 왜 다를까요?',
    explanation:
      '두 발로 뒤꿈치를 올리면 무게를 양쪽이 나눠 받아요. 내려올 때는 한 발만 남겨 그쪽 발목에서 내려가는 속도를 조절해요.',
    anchor: '풋바에 닿은 발볼과 엄지발가락 아래',
    moving: '한쪽씩 천천히 낮아지는 뒤꿈치',
    check: '남은 발의 엄지 아래가 뜨지 않는지 보고 다시 두 발로 올라와요.',
    sources: [ref.movement, ref.balance, ref.reformerSetup],
  },
  'specialty-mat-sport-golfer-mat-hip-internal-external-windmill': {
    concept: 'rotation',
    question: '무릎이 반대쪽으로 넘어가면 어떤 다리가 앞에 올까요?',
    explanation:
      '두 다리를 접은 채 방향을 바꾸면 뒤에 있던 다리가 앞에 와요. 한쪽 고관절이 안으로 돌아가면 다른 쪽은 바깥으로 돌아가요.',
    anchor: '앉아 있는 골반과 필요할 때 뒤를 짚는 손',
    moving: '천장을 지나 반대쪽으로 넘어가는 두 무릎',
    check: '두 무릎을 넘긴 다음 등을 펴고 새로 앞에 온 쪽으로 기울여요.',
    sources: [ref.hip, ref.movement],
  },
  'specialty-reformer-sport-runner-supine-strap-reciprocal-psoas-march': {
    concept: 'lever',
    question: '두 다리가 서로 멀어지면 허리는 어떻게 될까요?',
    explanation:
      '끈을 건 다리가 길어지면서 반대 무릎은 몸에 가까워져요. 두 다리가 반대로 움직일 때도 허리 곡선과 양쪽 골반의 높이가 유지되는지 비교해요.',
    anchor: '캐리지 한가운데 놓인 양쪽 골반',
    moving: '끈을 밀어내는 한 발과 몸에 가까워지는 반대 무릎',
    check: '끈이 돌아오며 한쪽 골반만 따라 올라오지 않는지 봐요.',
    sources: [ref.hipMove, ref.lever, ref.reformerSetup],
  },
  'specialty-barrel-sport-golfer-barrel-oblique-rotation-sweep': {
    concept: 'rotation',
    question: '옆구리로 올라오는 것과 가슴을 돌리는 건 언제 나뉠까요?',
    explanation:
      '옆으로 기댄 상태에서 먼저 몸통을 들어요. 그런 다음 위쪽 발과 아래쪽 발을 그대로 두고 가슴만 배럴을 향해 조금 돌려요.',
    anchor: '강사와 앞뒤로 고정한 두 발과 배럴 옆면',
    moving: '옆으로 올라온 뒤 배럴 쪽으로 도는 가슴',
    check: '가슴이 정면으로 돌아온 뒤에 배럴의 곡선을 따라 내려와요.',
    sources: [ref.turn, ref.sideReach, ref.ladder],
  },
  'specialty-chair-sport-runner-chair-single-leg-pelvic-drop-control': {
    concept: 'balance',
    question: '페달이 내려갈 때 어느 쪽 엉덩이를 살필까요?',
    explanation:
      '한 발이 페달을 따라 아래로 갈 때 바닥에 남은 발이 몸을 받쳐요. 그쪽 엉덩이가 옆으로 밀리면 골반의 위치도 달라져요.',
    anchor: '바닥을 디딘 한 발과 필요할 때 짚는 벽',
    moving: '반대 발볼로 내렸다 올리는 페달',
    check: '페달이 올라올 때도 양쪽 골반의 높이를 나란히 비교해요.',
    sources: [ref.wallBalance, ref.stability, ref.chairSpring],
  },
  'specialty-reformer-sport-golfer-reformer-shortbox-twist-and-reach': {
    concept: 'rotation',
    question: '막대를 돌리는 방향과 몸을 기울이는 방향은 같을까요?',
    explanation:
      '먼저 가슴 앞 막대와 가슴이 한쪽을 향해 돌아요. 이 방향을 유지한 채 사선 뒤로 조금 기울이면 몸을 돌리는 구간과 기울이는 구간이 나뉘어요.',
    anchor: '스트랩에 건 두 발과 박스 위의 엉덩이',
    moving: '가슴과 함께 도는 막대와 뒤로 기우는 몸통',
    check: '양쪽 뒤꿈치를 제자리에 두고 몸을 세운 뒤 정면으로 돌아와요.',
    sources: [ref.turn, ref.hinge, ref.box],
  },
  'specialty-mat-sport-runner-mat-side-plank-clamshell-drive': {
    concept: 'support',
    question: '무릎을 당길 때 골반은 어디에서 받칠까요?',
    explanation:
      '위쪽 무릎이 앞으로 가는 동안 아래 팔꿈치와 정강이가 매트를 밀어요. 두 곳이 받쳐 주면 골반을 들어도 아래 어깨와 귀 사이에 공간이 남아요.',
    anchor: '아래쪽 팔꿈치와 같은 쪽 정강이',
    moving: '위로 올라가는 골반과 앞쪽으로 오는 위 무릎',
    check: '위쪽 다리와 골반이 함께 내려오는지 확인해요.',
    sources: [ref.plank, ref.stability],
  },
  'specialty-reformer-sport-golfer-reformer-prone-thoracic-windmill-tstrap': {
    concept: 'rotation',
    question: '양팔을 T자로 벌린 뒤 어느 손이 더 움직일까요?',
    explanation:
      '두 팔을 벌려 가슴을 든 다음 한 손을 골반 쪽으로 조금 더 당겨요. 골반 앞이 고르게 닿은 채 가슴과 코끝이 돌아가는 만큼만 움직여요.',
    anchor: '박스에 고르게 닿은 골반 앞쪽',
    moving: '뒤로 조금 더 가는 한 손과 돌아가는 윗가슴',
    check: '한쪽 골반이 들리기 전에 가슴과 시선을 함께 돌려놓아요.',
    sources: [ref.tPull, ref.turn, ref.box],
  },
  'specialty-reformer-sport-runner-golfer-reformer-eves-lunge-rotation-cooldown': {
    concept: 'reach',
    question: '캐리지와 손끝을 서로 다른 쪽으로 보내면 무엇이 달라질까요?',
    explanation:
      '뒷무릎이 캐리지와 함께 멀어지면 뒤쪽 다리의 고관절 앞이 펴져요. 그때 앞다리 쪽 팔을 위로 보내면 가슴도 함께 열려요.',
    anchor: '바닥의 앞발과 풋바를 짚은 안쪽 손',
    moving: '뒤로 가는 무릎과 천장을 향하는 반대 팔',
    check: '앞무릎은 편안한 만큼만 펴서 허벅지 뒤쪽까지 살펴요.',
    sources: [ref.lunge, ref.hipStretch, ref.reformerSetup],
  },
});
