import type { MovementLesson } from '../types';
import { equipmentReferences as ref } from './sources';

export const fusion = {
  'world-reformer-fusion-barre-footbar-plie-pulse': {
    concept: 'hinge',
    question: '넓게 서서 작게 오르내릴 때 손은 왜 풋바에 둘까요?',
    explanation:
      '풋바는 균형을 확인하는 곳이고 몸을 올리고 내리는 힘은 바닥을 딛는 두 발에서 나와요. 손으로 당기지 않고 두 무릎을 발끝 쪽으로 조금씩 펴고 접어 봐요.',
    anchor: '리포머 옆 바닥에 넓게 놓은 양발과 풋바의 한 손',
    moving: '발끝 방향으로 접히는 무릎과 오르내리는 골반',
    phases: [
      '풋바와 캐리지가 고정됐는지 보고 바닥에 넓게 서서 한 손을 얹어요',
      '발끝을 편하게 벌리고 몸을 세운 채 앉아 아주 작게 오르내려요',
      '작은 움직임을 멈추고 두 발로 바닥을 밀어 일어나요',
    ],
    check: '무릎이 안으로 모이면 발끝을 덜 벌려요',
    cue: '한 손은 가볍게, 두 발로 작게 오르내려요',
    sources: [ref.floorSupport, ref.reformerSetup],
  },
  'world-reformer-fusion-barre-footbar-releve': {
    concept: 'heel',
    segment: '풋바를 가볍게 짚고 뒤꿈치 들기',
    question: '무릎을 접은 뒤 뒤꿈치를 들면 무엇이 달라질까요?',
    explanation:
      '뒤꿈치가 바닥을 떠나면 몸을 받치는 면이 발 앞쪽으로 좁아져요. 발목이 바깥으로 기울지 않게 엄지발가락 아래쪽도 바닥에 남겨 보세요.',
    anchor: '고정된 풋바에 댄 손끝과 양발 앞쪽',
    moving: '옆으로 접히는 무릎과 함께 올라오는 뒤꿈치',
    phases: [
      '풋바와 캐리지 고정을 확인하고 바닥에서 두 뒤꿈치를 모아 손끝을 얹어요',
      '무릎을 발끝 쪽으로 접었다가 두 뒤꿈치를 함께 들어요',
      '발 안팎을 고르게 받치며 뒤꿈치를 천천히 바닥에 내려요',
    ],
    check: '팔에 매달리거나 발목이 기울면 높이를 낮춰요',
    cue: '엄지 쪽 바닥을 느끼며 두 뒤꿈치를 들어요',
    sources: [ref.balance, ref.reformerSetup],
  },
  'world-reformer-fusion-barre-footbar-arabesque': {
    concept: 'extension',
    question: '뒤로 뻗은 다리를 얼마나 높이 들어야 할까요?',
    explanation:
      '다리를 높이려고 허리를 젖히면 가슴이 풋바 쪽으로 떨어지기 쉬워요. 서 있는 발과 두 팔에 실린 무게가 크게 바뀌지 않는 범위에서 뒤꿈치를 멀리 보내요.',
    anchor: '바닥에 디딘 한 발과 고정한 풋바에 댄 양팔',
    moving: '뒤쪽으로 길게 뻗어 작게 드는 반대 다리',
    phases: [
      '풋바와 캐리지를 고정하고 바닥에서 바를 마주 서서 지지 무릎을 살짝 굽혀요',
      '두 팔을 바에 얹고 반대 다리를 뒤로 길게 뻗어 조금 들어요',
      '허리가 꺾이지 않게 작게 오르내린 뒤 발을 바닥에 내려요',
    ],
    check: '한쪽 골반이 열리면 뒤꿈치를 낮춰요',
    cue: '뒤꿈치를 높이기 전에 뒤쪽으로 길게 보내요',
    sources: [ref.floorSupport, ref.reformerSetup],
  },
  'world-reformer-fusion-barre-footbar-attitude': {
    concept: 'rotation',
    question: '뒷무릎을 살짝 접고 열면 골반도 따라 돌아야 하나요?',
    explanation:
      '무릎이 옆으로 보이도록 몸 전체를 돌리면 두 골반이 풋바와 비스듬해져요. 서 있는 발로 바닥을 받치고 뒤쪽 허벅지만 바깥으로 조금 돌려 봐요.',
    anchor: '바닥을 딛는 한 발과 풋바에 댄 두 손',
    moving: '살짝 접어 사선 뒤로 드는 반대쪽 무릎과 뒤꿈치',
    phases: [
      '풋바와 캐리지를 고정하고 바닥에 서서 뒤로 뻗은 다리의 무릎을 조금 접어요',
      '허벅지를 살짝 열고 뒤꿈치를 사선 위로 보내며 작게 들어요',
      '두 골반을 풋바와 나란히 유지하며 무릎을 모아 발을 내려요',
    ],
    check: '허리까지 비틀리면 허벅지를 덜 열어요',
    cue: '골반은 풋바와 나란히, 뒤꿈치는 비스듬히 위로',
    sources: [ref.hipMove, ref.reformerSetup],
  },
  'world-chair-fusion-barre-chair-plie-heel-lift': {
    concept: 'heel',
    segment: '넓게 앉아 한쪽씩 뒤꿈치 들기',
    question: '뒤꿈치가 번갈아 오를 때 머리 높이도 달라질까요?',
    explanation:
      '한쪽 발 앞이 몸을 더 받치는 순간 무릎을 함께 펴면 골반도 위로 올라가요. 체어 손잡이를 가볍게 짚고 시선을 같은 높이에 두면 발목만 움직이는지 느끼기 쉬워요.',
    anchor: '바닥의 양발 앞쪽과 고정한 체어 손잡이 위의 손끝',
    moving: '번갈아 들리는 오른쪽과 왼쪽 뒤꿈치',
    phases: [
      '체어와 손잡이를 고정하고 바닥에 넓게 서서 양손을 얹고 무릎을 접어요',
      '앉은 높이를 유지하며 오른쪽 뒤꿈치를 들어요',
      '오른발을 내려놓은 뒤 왼쪽 뒤꿈치를 들어 같은 길로 내려요',
    ],
    check: '손잡이를 당기거나 한쪽 골반이 높아지면 잠깐 멈춰요',
    cue: '머리 높이는 그대로 두고 뒤꿈치만 바꿔요',
    sources: [ref.balance, ref.stability],
  },
  'world-chair-fusion-barre-chair-arabesque-press': {
    concept: 'spring',
    segment: '강사 시범 · 페달을 되돌린 뒤 다리 뻗기',
    question: '뒤로 발을 뻗기 전에 왜 페달을 먼저 돌려보낼까요?',
    explanation:
      '누른 페달에는 스프링이 위로 당기는 힘이 남아 있어요. 발을 뗄 때 튀지 않도록 페달이 원래 높이로 돌아와 멈출 때까지 발로 따라가요.',
    anchor: '고정한 체어 손잡이를 짚은 양손과 바닥의 한 발',
    moving: '페달을 누른 뒤 뒤로 길게 뻗는 반대 다리',
    phases: [
      '강사와 손잡이와 페달의 위치를 확인하고 바닥에서 한 발 지지를 익혀요',
      '시범에서 뒷발이 페달을 누른 뒤 위로 따라가는 걸 봐요',
      '페달이 제자리에서 멈춘 뒤에만 발을 떼어 뒤로 뻗어요',
    ],
    check: '페달이 올라오는 도중에는 발을 떼지 않아요',
    cue: '페달이 멈춘 걸 확인한 다음 다리를 뻗어요',
    sources: [ref.floorSupport, ref.chairSpring, ref.gratz],
  },
  'world-reformer-fusion-athletic-reformer-pallof-press': {
    concept: 'lever',
    question: '스트랩을 쥔 손을 앞으로 뻗으면 왜 몸이 더 돌아가려 할까요?',
    explanation:
      '옆으로 당기는 힘이 몸에서 먼 손에 작용하면 몸통을 돌리려는 효과가 커져요. 손이 멀어질수록 두 무릎과 가슴이 보는 방향을 함께 확인해요.',
    anchor: '캐리지에 나란히 댄 두 무릎과 정강이',
    moving: '한 고리를 함께 잡고 앞쪽으로 뻗는 두 손',
    phases: [
      '캐리지 옆을 보고 무릎을 세운 뒤 두 손으로 고리를 가슴 앞에 잡아요',
      '가슴 방향을 유지하며 두 손을 정면으로 뻗고 잠깐 멈춰요',
      '팔꿈치를 천천히 접으며 고리를 가슴 가운데로 가져와요',
    ],
    check: '허리가 젖혀지면 손을 가까이 가져와요',
    cue: '무릎은 나란히 두고 가슴 앞에서 곧장 밀어요',
    sources: [ref.antiTurn, ref.lever, ref.gratz],
  },
  'world-reformer-fusion-athletic-reformer-standing-pallof': {
    concept: 'rotation',
    question: '스쿼트로 앉을 때 스트랩이 손을 옆으로 끌면 무엇을 볼까요?',
    explanation:
      '팔을 뻗고 앉으면 손과 기구 사이의 높이가 바뀌어 당기는 방향도 달라질 수 있어요. 두 무릎 사이의 가운데와 가슴 앞에 놓인 양손이 같은 쪽을 향하는지 봐요.',
    anchor: '리포머 옆 바닥에 어깨너비로 디딘 두 발',
    moving: '정면에 두 손을 뻗은 채 낮아지는 골반',
    phases: [
      '강사와 스트랩을 확인하고 바닥에 서서 가슴 앞에서 두 손을 내밀어요',
      '옆으로 당기는 힘을 받으며 골반과 무릎을 조금 접어 앉아요',
      '두 발로 바닥을 밀어 서고 두 손을 다시 가슴으로 가져와요',
    ],
    check: '한쪽 발이 가벼워지면 손을 몸 가까이 두고 일어서요',
    cue: '앉을 때도 두 손은 두 발 사이 한가운데로',
    sources: [ref.antiTurn, ref.hinge, ref.gratz],
  },
  'world-cadillac-fusion-athletic-cadillac-pallof': {
    concept: 'spring',
    question: '암 스프링을 정면으로 미는데 손은 왜 옆으로 움직일까요?',
    explanation:
      '스프링은 손을 고정된 기둥 쪽으로 당겨요. 두 손을 가슴 한가운데에서 곧장 내밀고 같은 길로 돌아와야 한쪽 어깨만 앞으로 나오는 걸 알아차리기 쉬워요.',
    anchor: '캐딜락 옆 바닥에 선 양발',
    moving: '같은 손잡이를 잡고 앞뒤로 움직이는 두 손',
    phases: [
      '기둥 중간에 건 암 스프링을 옆에 두고 손잡이를 두 손으로 잡아요',
      '고른 숨을 이어 가며 두 손을 앞으로 뻗어 잠깐 머물러요',
      '기둥 쪽으로 휘지 않게 팔꿈치를 접어 손을 가슴 앞으로 돌려요',
    ],
    check: '손이 자꾸 옆으로 밀리면 뻗는 거리를 줄여요',
    cue: '가슴 앞에서 나간 손이 같은 선으로 돌아와요',
    sources: [ref.antiTurn, ref.gratz],
  },
  'world-reformer-fusion-athletic-reformer-copenhagen': {
    concept: 'support',
    segment: '강사 시범 · 고정된 캐리지에 위쪽 다리 대기',
    question: '위쪽 다리를 어느 지점에 대느냐에 따라 무엇이 달라질까요?',
    explanation:
      '발목보다 무릎 쪽을 받치면 골반과 받침 사이의 거리가 짧아져요. 어떤 위치에서든 캐리지가 움직이면 몸을 받치는 두 곳의 간격도 바뀌므로 고정부터 확인해요.',
    anchor: '바닥의 아래 팔뚝과 캐리지에 닿은 위쪽 다리 안쪽',
    moving: '옆으로 누운 자세에서 들리는 골반과 아래 다리',
    phases: [
      '강사와 캐리지가 움직이지 않는지 확인하고 바닥에서 팔뚝 지지를 익혀요',
      '시범에서 위쪽 무릎 안쪽으로 받침을 누르며 골반을 들어요',
      '아래 다리와 골반을 내려놓은 다음 위쪽 다리를 거둬요',
    ],
    check: '스프링만 믿지 말고 캐리지가 밀리면 시작하지 않아요',
    cue: '팔뚝과 위쪽 다리가 받칠 때 골반을 들어요',
    sources: [ref.copenhagen, ref.lever, ref.reformerSetup],
  },
  'world-chair-fusion-athletic-chair-copenhagen': {
    concept: 'support',
    segment: '강사 시범 · 좌판으로 위쪽 다리 받치기',
    question: '아래 다리가 바닥에서 뜰 때 체어의 어느 곳이 몸을 받치나요?',
    explanation:
      '움직이지 않는 좌판 위에 위쪽 다리를 두고 아래쪽 팔뚝은 바닥에 대요. 이 두 곳으로 몸을 받치면 아래 다리를 들 때도 어깨와 골반이 이어져요.',
    anchor: '바닥의 아래 팔뚝과 좌판에 댄 위쪽 무릎 안쪽이나 정강이',
    moving: '바닥에서 떨어지는 골반과 아래 다리',
    phases: [
      '강사와 체어가 밀리지 않는지 확인하고 위쪽 다리를 좌판에 댈 준비를 해요',
      '시범에서 팔뚝은 바닥을 밀고 위쪽 다리는 좌판을 누르며 골반을 들어요',
      '아래 다리를 바닥에 대고 골반을 천천히 내려놓아요',
    ],
    check: '체어가 기울거나 허벅지 안쪽이 아프면 멈춰요',
    cue: '위쪽 다리로 좌판을 누르고 아래 팔로 바닥을 밀어요',
    sources: [ref.copenhagen, ref.plank],
  },
  'world-reformer-fusion-athletic-reformer-knee-tuck-pike': {
    concept: 'hinge',
    question: '캐리지를 두 번 당길 때 무릎은 어떻게 달라지나요?',
    explanation:
      '처음에는 무릎을 접어 가슴 쪽으로 당기고 다음에는 다리를 길게 둔 채 엉덩이를 높여요. 사이에 몸을 일자로 펴야 두 움직임이 섞이지 않아요.',
    anchor: '풋바를 짚은 두 손과 캐리지에 댄 두 발',
    moving: '첫 번째는 접히는 무릎, 다음은 위로 향하는 골반',
    phases: [
      '강사와 풋바 고정을 확인하고 손과 발로 플랭크를 먼저 익혀요',
      '무릎을 접어 가슴 쪽으로 당겼다가 캐리지를 밀어 몸을 길게 펴요',
      '이번에는 다리를 편 채 골반을 높여 당긴 뒤 플랭크로 돌아와요',
    ],
    check: '허리가 처지면 다음 당기기로 넘어가지 않아요',
    cue: '무릎을 접고, 다시 펴고, 이번엔 골반만 높여요',
    sources: [ref.glide, ref.reformerSetup],
  },
  'world-reformer-fusion-athletic-reformer-bulgarian-squat': {
    concept: 'hinge',
    question: '뒷발을 캐리지에 얹고 앉을 때 어느 발로 일어날까요?',
    explanation:
      '뒷발을 높인 스쿼트에서는 바닥의 앞발이 일어설 때 몸무게를 주로 받쳐요. 뒤쪽 패드가 밀리지 않는 범위에서 앞쪽 고관절을 접으면 중심이 어느 발에 있는지 분명해져요.',
    anchor: '바닥의 앞발과 캐리지 패드에 올린 뒷발등',
    moving: '앞무릎과 고관절이 접히며 내려오는 골반',
    phases: [
      '강사와 캐리지 상태를 확인하고 바닥에서 한 발등을 뒤쪽 패드에 올려요',
      '앞쪽 고관절을 살짝 접으며 골반을 아래로 낮춰요',
      '앞발바닥으로 바닥을 밀어 골반과 가슴을 함께 세워요',
    ],
    check: '뒷발이 밀리면 내려가기를 멈추고 받침을 확인해요',
    cue: '앞발로 바닥을 밀며 골반과 가슴이 같이 올라와요',
    sources: [ref.splitSquat, ref.reformerSetup],
  },
  'world-chair-fusion-athletic-chair-bulgarian-squat': {
    concept: 'balance',
    question: '뒷발을 좌판에 올리면 왜 양쪽 골반 높이를 살필까요?',
    explanation:
      '뒷발을 한쪽만 높이면 그쪽 골반을 뒤로 빼며 앉기 쉬워요. 앞발을 바닥에 고르게 두고 벨트 선이 기울지 않게 내려가면 앞다리로 일어서기 편해요.',
    anchor: '바닥의 앞발과 고정된 좌판 위 뒷발등',
    moving: '뒤쪽 아래로 내려갔다 일어서는 골반',
    phases: [
      '체어 고정을 확인하고 등을 돌려 서서 한 발등을 좌판에 올려요',
      '앞무릎을 발끝 쪽으로 접으며 엉덩이를 뒤쪽 아래로 보내요',
      '앞발로 밀어 일어서고 무릎이 갑자기 펴지지 않게 속도를 줄여요',
    ],
    check: '무릎이 불편하면 먼저 깊이를 줄여요',
    cue: '골반을 나란히 내리고 앞발로 일어서요',
    sources: [ref.splitSquat, ref.stability],
  },
  'world-reformer-fusion-athletic-reformer-single-leg-hinge': {
    concept: 'hinge',
    question: '한 다리를 뒤로 뻗을 때 스트랩을 팔로 당겨 일어나나요?',
    explanation:
      '팔부터 당기면 손만 돌아오고 접힌 고관절은 그대로 남기 쉬워요. 바닥을 딛는 발로 일어서며 뒤로 간 다리와 앞으로 간 가슴이 함께 돌아오는지 봐요.',
    anchor: '리포머 끝 바닥을 딛는 한 발과 스트랩을 쥔 손',
    moving: '앞으로 기우는 몸통과 뒤로 멀어지는 반대 다리',
    phases: [
      '강사와 스트랩을 확인하고 바닥에서 기둥을 보고 서서 디딘 무릎을 조금 굽혀요',
      '골반이 열리지 않게 한쪽 고관절을 접고 반대 다리를 뒤로 보내요',
      '디딘 발로 바닥을 밀어 몸을 세우며 스트랩을 당겨와요',
    ],
    check: '균형이 흔들리면 뒷발 끝을 먼저 바닥에 둬요',
    cue: '가슴과 뒷발이 한 줄로 움직이며 돌아와요',
    sources: [ref.rdl, ref.gratz],
  },
  'world-reformer-fusion-athletic-reformer-birddog-row': {
    concept: 'support',
    question: '스트랩을 오른손으로 당긴다면 어떤 다리를 뻗을까요?',
    explanation:
      '오른손과 왼쪽 다리를 들면 왼손과 오른쪽 무릎이 대각선으로 몸을 받쳐요. 두 곳을 계속 누르면서 팔꿈치를 당겨야 골반이 한쪽으로 넘어가는지 알기 쉬워요.',
    anchor: '캐리지에 대각선으로 놓인 왼손과 오른쪽 무릎',
    moving: '뒤로 뻗은 왼쪽 다리와 옆구리로 당기는 오른팔',
    phases: [
      '강사와 캐리지를 확인하고 네발 자세에서 두 무릎을 댄 당기기를 익혀요',
      '오른손에 스트랩을 잡고 왼쪽 다리를 뻗은 채 오른팔을 옆구리로 당겨요',
      '팔을 천천히 펴고 왼쪽 무릎을 내린 뒤 반대쪽을 준비해요',
    ],
    check: '몸통이 기울면 두 무릎을 댄 상태로 돌아가요',
    cue: '오른팔이 당길 때 왼발은 뒤로 길게 뻗어요',
    sources: [ref.bird, ref.gratz],
  },
  'world-reformer-fusion-mobility-reformer-wgs-twist': {
    concept: 'rotation',
    question: '런지와 가슴 돌리기는 어느 것부터 시작할까요?',
    explanation:
      '다리를 벌리는 중에 팔까지 열면 캐리지가 밀린 거리와 몸통이 돌아간 정도를 구분하기 어려워요. 앞뒤 거리를 먼저 정하고 그 자리에서 가슴을 돌려요.',
    anchor: '바닥의 앞발, 어깨받침의 뒷발과 풋바에 댄 한 손',
    moving: '뒤로 밀리는 캐리지와 위로 펼쳐지는 바깥 팔',
    phases: [
      '풋바를 확인하고 옆 바닥에 앞발을 둔 뒤 손으로 바를 짚고 뒷발을 받쳐요',
      '캐리지를 뒤로 밀어 런지 자세를 만든 뒤 멈춰요',
      '바깥 팔을 천장으로 열었다가 가슴을 돌려놓고 캐리지를 닫아요',
    ],
    check: '회전할 때 발이 밀리면 팔부터 내려요',
    cue: '먼저 런지로 멈추고 그 자리에서 가슴을 열어요',
    sources: [ref.lunge, ref.reformerSetup],
  },
  'world-reformer-fusion-mobility-reformer-thread-needle': {
    concept: 'rotation',
    question: '한 손이 캐리지를 밀 때 다른 팔은 어디를 지나가나요?',
    explanation:
      '캐리지가 멀어지면 받치는 팔 아래에 반대 팔이 지나갈 길이 생겨요. 바닥에 댄 두 무릎을 그대로 두고 가슴을 돌리면 골반까지 옆으로 밀리지 않아요.',
    anchor: '리포머 옆 바닥의 두 무릎과 캐리지 위 한 손',
    moving: '지지 팔 아래로 지나갔다 천장 쪽으로 열리는 반대 팔',
    phases: [
      '기구 옆 바닥에 무릎을 꿇고 한 손바닥을 캐리지 위에 얹어요',
      '캐리지를 조금 밀며 반대 팔을 지지 팔 아래로 길게 뻗어요',
      '캐리지를 받아 돌아오며 아래로 보낸 팔을 천장 쪽으로 열어요',
    ],
    check: '어깨가 귀에 가까워지면 미는 거리를 줄여요',
    cue: '한 손은 밀고 다른 팔은 그 아래를 지나가요',
    sources: [ref.turn, ref.reformerSetup],
  },
  'world-reformer-fusion-mobility-reformer-pigeon-footbar': {
    concept: 'hinge',
    question: '정강이를 풋바에 올린 뒤 어디에서 몸을 숙일까요?',
    explanation:
      '올린 무릎을 아래로 누르면 고관절이 접히기 전에 다리가 비틀릴 수 있어요. 서 있는 무릎에 여유를 두고 골반부터 기울이면 등을 길게 둔 채 몸을 숙일 수 있어요.',
    anchor: '바닥에 디딘 한 발과 풋바 패드 위 정강이와 발목 바깥쪽',
    moving: '올린 다리 쪽으로 함께 기우는 골반과 가슴',
    phases: [
      '강사와 풋바 높이와 고정을 확인하고 한쪽 정강이와 발목을 패드에 얹어요',
      '디딘 무릎을 부드럽게 두고 골반에서부터 조금 숙여요',
      '상체를 먼저 세운 뒤 받친 다리를 내려 두 발로 서요',
    ],
    check: '무릎을 누르지 말고 풋바가 높으면 먼저 조절해요',
    cue: '무릎은 편하게 두고 골반부터 조금 숙여요',
    sources: [ref.hipStretch, ref.reformerSetup],
  },
} satisfies Readonly<Record<string, MovementLesson>>;
