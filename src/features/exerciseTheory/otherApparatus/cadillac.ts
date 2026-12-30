import type { MovementLesson } from '../types';
import { equipmentReferences as ref } from './sources';

export const cadillac = {
  'world-cadillac-pushthrough-single-leg-tower': {
    concept: 'articulation',
    segment: '강사 시범 · 한 발로 바를 받칠 때의 골반 높이',
    question: '한 발로 바를 밀면 왜 양쪽 골반을 함께 봐야 할까요?',
    explanation:
      '한쪽 발만 바에 닿으면 그 발 쪽으로 골반이 기울기 쉬워요. 두 발로 익힌 등 말기 순서를 떠올리며 양쪽 골반이 나란히 올라가는지 봐요.',
    anchor: '푸시스루 바에 댄 한 발과 테이블에 닿은 윗등',
    moving: '위를 향하는 바와 말려 올라오는 골반',
    phases: [
      '강사와 하단 스프링과 안전장치를 확인하고 양발 타워를 먼저 익혀요',
      '강사 시범에서 바를 미는 발과 천장으로 뻗는 다리를 구분해요',
      '바를 받친 채 윗등부터 골반까지 차례로 닿는 걸 봐요',
    ],
    check: '안전 스트랩을 채운 뒤 강사가 직접 바를 받쳐요',
    cue: '한 발로 밀어도 골반 양쪽은 나란히 올라와요',
    sources: [ref.singleTower, ref.cadillacBar],
  },
  'world-cadillac-pushthrough-press-up': {
    concept: 'spring',
    question: '가슴 위에서 바를 밀 때 왜 내려오는 길을 더 살필까요?',
    explanation:
      '아래에 건 스프링은 바가 올라갈 때 늘어나고 돌아올 때 바를 아래로 당겨요. 양팔이 그 힘을 함께 받아야 한쪽 어깨가 들리거나 바가 급히 내려오지 않아요.',
    anchor: '테이블에 닿은 등과 바를 쥔 양손',
    moving: '펴졌다가 함께 접히는 두 팔꿈치',
    phases: [
      '강사와 하단 스프링과 안전장치를 확인한 뒤 누워 가슴 위에서 바를 잡아요',
      '등을 넓게 받치고 두 팔을 함께 펴며 바를 위로 밀어요',
      '양쪽 팔꿈치를 천천히 접어 바를 가슴 위로 되돌려요',
    ],
    check: '안전 스트랩을 확인하고 강사가 받을 때까지 바를 놓지 않아요',
    cue: '두 팔로 밀고 두 팔로 천천히 받아요',
    sources: [ref.scapula, ref.cadillacBar, ref.gratz],
  },
  'world-cadillac-armsprings-draw-a-sword': {
    concept: 'rotation',
    question: '옆에서 스프링을 당길 때 두 발은 무엇을 하나요?',
    explanation:
      '손이 반대편 골반에서 사선 위로 갈 때 스프링은 손을 기구 쪽으로 당겨요. 발바닥이 바닥을 고르게 받치면 몸 전체를 기울이지 않고 가슴을 돌릴 수 있어요.',
    anchor: '캐딜락 옆 바닥을 딛는 양발',
    moving: '바깥쪽 손이 그리는 대각선과 돌아가는 가슴',
    phases: [
      '기구 옆에 서서 바깥 손으로 낮게 건 암 스프링을 잡고 반대 골반 앞에 둬요',
      '가슴을 열며 손을 몸에서 멀어지는 사선 위로 뻗어요',
      '같은 선을 따라 손을 낮추고 가슴도 처음 방향으로 돌려요',
    ],
    check: '발 안쪽이나 바깥쪽이 들리면 뻗는 거리를 줄여요',
    cue: '두 발로 바닥을 느끼며 한 손을 사선으로 열어요',
    sources: [ref.turn, ref.gratz],
  },
  'world-cadillac-trapeze-breathing': {
    concept: 'breath',
    segment: '바가 내려가고 골반이 올라가는 부분',
    question: '롤백 바와 골반이 같은 쪽으로 움직이나요?',
    explanation:
      '발목은 매달린 슬링에 놓여 있어 앞으로 밀면 슬링도 흔들려요. 숨을 들이쉴 때 두 손은 바를 허벅지 쪽으로 보내고 골반은 위로 들어 두 방향을 구분해 봐요.',
    anchor: '슬링에 얹은 양발목과 테이블에 닿은 어깨 뒤',
    moving: '허벅지 쪽으로 내려오는 롤백 바와 올라가는 골반',
    phases: [
      '강사와 슬링과 롤백 바 고정을 확인하고 누워 등 펴기를 준비해요',
      '들이쉬며 양손으로 바를 내리고 두 발목을 받쳐 골반을 들어요',
      '내쉬며 등을 차례로 내려놓고 바를 위로 천천히 돌려보내요',
    ],
    check: '슬링이 크게 흔들리거나 목에 무게가 실리면 멈춰요',
    cue: '손은 허벅지 쪽으로, 골반은 위로 움직여요',
    sources: [ref.trapeze, ref.cadillacGear],
  },
  'world-cadillac-cadillac-airplane': {
    concept: 'support',
    segment: '강사 시범 · 다리를 뻗으며 윗등으로 받치는 부분',
    question: '두 발에 스프링을 걸었는데 왜 양손으로 기둥을 짚을까요?',
    explanation:
      '고리에 건 발이 움직이면 레그 스프링이 당기는 방향도 바뀌어요. 손이 양쪽 기둥을 받쳐 주면 몸이 테이블 위에서 밀리는 것과 골반을 들어 올리는 것을 구별하기 쉬워요.',
    anchor: '양손으로 짚은 수직 기둥과 윗등',
    moving: '천장을 향해 뻗는 두 다리와 골반',
    phases: [
      '강사와 발 고리와 스프링을 확인하고 골반을 댄 채 다리 뻗기를 익혀요',
      '시범에서 양손으로 기둥을 받치고 다리와 골반이 위로 향하는 걸 봐요',
      '고리가 한쪽으로 당기지 않게 등부터 차례로 내려와요',
    ],
    check: '고개를 돌리거나 혼자 다리를 넘기지 않아요',
    cue: '손은 기둥을 받치고 발은 천장을 향해요',
    sources: [ref.airplane, ref.cadillacGear],
  },
  'world-cadillac-cadillac-ballet-stretches': {
    concept: 'hinge',
    segment: '테이블에 뒤꿈치를 올린 앞쪽 스트레치',
    question: '등을 둥글게 말지 않고 어느 곳에서 앞으로 접나요?',
    explanation:
      '뒤꿈치를 높게 올리면 무릎을 다 펴기 전에 골반이 뒤로 말릴 수 있어요. 양쪽 골반을 나란히 두고 엉덩이와 허벅지 사이를 접으면 가슴이 올린 다리 쪽으로 길어져요.',
    anchor: '바닥의 한 발과 테이블에 얹은 반대쪽 뒤꿈치',
    moving: '올린 다리 쪽으로 기울어지는 골반과 몸통',
    phases: [
      '서서 수직 기둥을 잡고 한쪽 뒤꿈치를 테이블에 얹어요',
      '지지 발끝을 앞에 두고 가슴을 올린 다리 방향으로 길게 보내요',
      '기둥을 받쳐 몸을 다시 세운 뒤 올린 발을 내려요',
    ],
    check: '테이블이 너무 높으면 억지로 발을 올리지 않아요',
    cue: '등을 길게 두고 허벅지와 만나는 곳에서 접어요',
    sources: [ref.hinge, ref.cadillacGear],
  },
  'world-cadillac-cadillac-guillotine': {
    concept: 'articulation',
    segment: '강사 시범 · 두 발로 푸시스루 바 받치기',
    question: '두 발로 바를 밀 때 어떤 순서로 등이 내려오나요?',
    explanation:
      '푸시스루 바는 연결된 축을 따라 움직여요. 두 발 앞쪽이 바를 고르게 받치는 동안 윗등에서 허리, 골반 순으로 테이블에 닿는지 살펴요.',
    anchor: '윗등과 바의 가운데를 받치는 두 발 앞쪽',
    moving: '바를 따라 움직이는 두 다리와 내려오는 등',
    phases: [
      '강사와 하단 스프링과 안전장치를 확인하고 두 발 지지를 준비해요',
      '시범에서 두 발이 바를 위로 밀고 골반이 따라 올라가는 걸 봐요',
      '발 앞쪽이 바에서 뜨지 않게 윗등부터 천천히 내려와요',
    ],
    check: '안전 스트랩이 잠기기 전에는 발을 대지 않아요',
    cue: '두 발로 바를 받친 채 등을 차례로 내려요',
    sources: [ref.doubleTower, ref.cadillacBar],
  },
  'world-cadillac-cadillac-side-bend-trapeze': {
    concept: 'hinge',
    question: '위쪽 발로 자전거를 탈 때 무릎은 언제 접을까요?',
    explanation:
      '다리를 편 채 뒤까지 보내려 하면 골반이 앞으로 기울기 쉬워요. 앞으로 뻗은 다음 무릎을 접으면 뒤꿈치가 몸 가까이를 지나 뒤로 돌아갈 수 있어요.',
    anchor: '테이블의 아래쪽 골반과 기둥을 잡은 위쪽 손',
    moving: '레그 스프링을 건 위쪽 발과 접히는 무릎',
    phases: [
      '옆으로 누워 위쪽 손으로 기둥을 잡고 위쪽 발에 고리를 걸어요',
      '다리를 앞으로 뻗은 뒤 무릎을 접어 뒤로 밀어요',
      '허리가 꺾이기 전에 다리를 펴고 처음 위치로 돌려와요',
    ],
    check: '골반이 따라 구르면 발로 그리는 타원을 줄여요',
    cue: '앞으로 길게, 무릎을 접어 뒤로 돌아와요',
    sources: [ref.cadillacSides, ref.cadillacGear],
  },
  'world-cadillac-cadillac-reverse-pushthrough': {
    concept: 'extension',
    segment: '등 뒤 바를 받치며 윗등 펴기',
    question: '손이 등 뒤에 있을 때 가슴은 어느 방향으로 움직이나요?',
    explanation:
      '바를 따라 손만 높이 보내면 어깨가 귀에 가까워지고 허리가 꺾이기 쉬워요. 좌우 엉덩이는 테이블에 두고 가슴뼈를 앞쪽 사선 위로 길게 보내요.',
    anchor: '테이블에 앉은 골반과 뒤의 바를 넓게 잡은 손',
    moving: '뒤로 올라가는 바와 앞으로 열리는 가슴',
    phases: [
      '강사와 상단 스프링과 안전장치를 확인하고 윗등 펴기를 연습해요',
      '바를 등지고 앉아 두 손으로 바를 뒤쪽 위로 보내며 가슴을 들어요',
      '바를 따라 두 손을 천천히 낮추며 가슴을 골반 위에 세워요',
    ],
    check: '어깨 앞이 당기면 강사에게 바를 맡기고 멈춰요',
    cue: '엉덩이는 자리에, 가슴은 앞쪽 사선으로',
    sources: [ref.reverse, ref.cadillacBar],
  },
  'world-cadillac-cadillac-hanging-back-extension': {
    concept: 'extension',
    segment: '강사 시범 · 양쪽 끝이 받쳐진 등 곡선 관찰',
    question: '매달린 자세에서는 등이 어느 곳부터 펴지나요?',
    explanation:
      '두 발목과 손이 멀리 떨어져 있어 중간의 몸통이 길게 휘어 보여요. 허리 한 곳만 접히는지, 가슴과 골반 앞쪽이 함께 길어지는지 시범에서 살펴요.',
    anchor: '상단 고리에 받친 양발목과 테이블을 짚은 손',
    moving: '가슴과 골반 앞쪽을 잇는 긴 곡선',
    phases: [
      '강사가 고리 체결과 보조 인력을 확인하고 등 펴기 준비를 마쳐요',
      '발목과 손으로 받친 강사 시범에서 가슴이 열리는 방향을 봐요',
      '보조자가 받치는 동안 등과 골반이 테이블로 돌아오는 순서를 봐요',
    ],
    check: '혼자 매달리지 않아요. 강사가 곁에서 직접 받쳐야 해요',
    cue: '가슴에서 골반까지 이어지는 곡선을 눈으로 봐요',
    sources: [ref.hang, ref.cadillacGear],
  },
  'world-cadillac-cadillac-spread-eagle-single': {
    concept: 'extension',
    segment: '강사 시범 · 한 다리를 뻗으며 가슴을 여는 구간',
    question: '가슴이 앞으로 열릴 때 뒤로 뻗은 다리는 어떤 역할을 할까요?',
    explanation:
      '한 발을 들면 기둥을 잡은 두 손과 아래 프레임의 한 발만 남아요. 가슴과 다리가 서로 반대로 멀어지면 한쪽 지지 발 위에서 몸이 길어지는 걸 볼 수 있어요.',
    anchor: '수직 기둥을 쥔 두 손과 아래 프레임에 놓인 한 발',
    moving: '앞으로 열리는 가슴과 뒤로 멀어지는 반대 다리',
    phases: [
      '강사와 기둥과 발 디딜 곳을 확인하고 두 발로 가슴 펴기를 먼저 익혀요',
      '시범에서 한 다리가 뒤로 뻗을 때 가슴이 앞으로 열리는 걸 봐요',
      '기둥을 잡은 채 등을 둥글게 말며 다리가 돌아오는지 살펴요',
    ],
    check: '손이 미끄러지거나 한쪽 어깨가 들리면 멈춰요',
    cue: '손은 기둥에 두고 가슴과 다리를 반대로 뻗어요',
    sources: [ref.spread, ref.cadillacGear],
  },
  'world-cadillac-cadillac-teaser-top-rollup': {
    concept: 'lever',
    segment: '강사 시범 · 티저에서 한 다리씩 내리기',
    question: '한 발을 낮출 때 바 높이도 달라지나요?',
    explanation:
      '다리가 골반에서 멀어질수록 앉은 균형을 유지하기 어려워져요. 가슴과 바가 함께 내려오지 않는 거리까지가 한쪽 다리만 움직인 구간이에요.',
    anchor: '테이블에 닿은 골반과 바를 잡은 두 손',
    moving: 'V자에서 번갈아 낮아졌다 올라오는 다리',
    phases: [
      '강사와 상단 스프링과 안전장치를 확인하고 양발 티저부터 익혀요',
      '시범에서 바를 밀어 몸을 V자로 만든 다음 한 다리만 낮춰요',
      '다리를 다시 모은 뒤 바를 받치며 등을 차례로 내려놓아요',
    ],
    check: '강사가 바를 받아 주기 전에 손을 놓지 않아요',
    cue: '가슴과 바 높이는 두고 다리만 내려요',
    sources: [ref.cadillacTeaser, ref.cadillacBar],
  },
} satisfies Readonly<Record<string, MovementLesson>>;
