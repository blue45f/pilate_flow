import type { MovementLesson } from '../types';
import { matSources as s } from './sources';

export const floorAndProps: Readonly<Record<string, MovementLesson>> = {
  'world-mat-roll-over': {
    concept: 'articulation',
    question: '다리를 넘겼다가 돌아올 때 등은 어디부터 닿을까요?',
    explanation:
      '엉덩이가 한꺼번에 떨어지면 등이 닿는 순서를 느끼기 어려워요. 팔과 어깨뼈로 매트를 받치면 윗등부터 골반까지 내려오는 과정을 천천히 살필 수 있어요.',
    anchor: '두 팔 뒤쪽과 어깨뼈',
    moving: '골반과 등',
    phases: [
      '강사와 골반 말기부터 익히고 팔은 매트에 길게 둬요.',
      '준비가 되면 내쉬며 골반을 말아 어깨뼈 선까지만 올라가요.',
      '들이쉬며 발을 벌리고 내쉬며 윗등부터 내려와요.',
    ],
    check:
      '목에 체중을 싣지 않아요. 목이 불편하면 다리를 머리 위로 넘기지 않고 준비 자세에 머물러요.',
    cue: '골반이 닿는 순간까지 천천히 내려와요.',
    sources: [s.roll, s.spine],
  },
  'world-mat-crab': {
    concept: 'balance',
    segment: '앉은 균형과 뒤로 구르기',
    question: '발목을 바꾼 뒤 어디에서 균형을 잡을까요?',
    explanation:
      '등으로 구르면 몸을 받치는 곳이 엉덩이에서 윗등으로 옮겨가요. 다시 앉을 때 무릎으로 쏠리지 않고 멈추는 순간이 이 연습의 기준이에요.',
    anchor: '둥글게 말린 등',
    moving: '교차하는 두 발목과 골반',
    phases: [
      '강사와 함께 발목을 교차해 앉은 균형부터 익혀요.',
      '들이쉬며 어깨뼈까지만 굴러 발목의 앞뒤를 바꿔요.',
      '내쉬며 돌아와 두 무릎에 무게가 실리기 전에 멈춰요.',
    ],
    check: '목과 머리로 바닥을 짚지 않아요. 뒤로 구르기가 불편하면 앉은 연습만 해요.',
    cue: '발목을 바꾸고 앉은 자리에서 멈춰요.',
    sources: [s.crab, s.stability],
  },
  'world-mat-miniball-thoracic-curl': {
    concept: 'flexion',
    question: '공 위에서 가슴을 들면 갈비뼈와 골반 사이는 어떻게 될까요?',
    explanation:
      '공을 윗등에 받치면 등을 펴고 말 때 공에 닿는 곳도 달라져요. 꼬리뼈를 매트에 두면 가슴 앞쪽이 골반으로 가까워지는 움직임이 더 잘 느껴져요.',
    anchor: '꼬리뼈와 두 발',
    moving: '공에 닿는 윗등과 갈비뼈',
    phases: [
      '양쪽 어깨뼈 아래 끝 사이에 말랑한 공을 받쳐요.',
      '들이쉬며 윗등을 공에 조금 기대요.',
      '내쉬며 가슴뼈를 배꼽 쪽으로 가져와요.',
    ],
    check: '턱만 가슴에 가까워지면 두 손으로 뒷머리를 받치고 기대는 폭을 줄여요.',
    cue: '고개보다 가슴뼈가 먼저 움직이나요?',
    sources: [s.ball, s.ribs],
  },
  'world-mat-miniball-sacrum-scissors': {
    concept: 'lever',
    question: '다리를 낮추면 왜 엉덩이 밑의 공이 흔들릴까요?',
    explanation:
      '다리를 천장에서 멀리 내릴수록 다리 무게가 골반을 기울이려는 힘이 커져요. 공이 옆으로 굴러가기 시작하는 곳에서 다리의 높이를 조절해 보세요.',
    anchor: '공에 닿은 엉치뼈와 양팔',
    moving: '엇갈려 움직이는 두 다리',
    phases: [
      '허리 아래의 넓은 엉치뼈에 공을 받치고 양팔을 매트에 대요.',
      '내쉬며 다리 하나는 몸 쪽으로, 다른 하나는 멀리 뻗어요.',
      '들이쉬며 천장 쪽에서 두 다리의 위치를 바꿔요.',
    ],
    check: '허리가 꺾이면 다리를 덜 내리거나 공의 바람을 조금 빼요.',
    cue: '공이 제자리에 머무는 높이를 찾아요.',
    sources: [s.ball, s.lever, s.pelvis],
  },
  'world-mat-miniball-inner-thigh-bridge': {
    concept: 'articulation',
    question: '골반이 올라갈 때 무릎 사이 공은 어떻게 변하나요?',
    explanation:
      '두 무릎 사이 거리가 갑자기 바뀌면 공이 찌그러지거나 느슨해져요. 공의 모양을 보며 골반을 드는 움직임과 허벅지를 모으는 움직임을 구분해요.',
    anchor: '양발과 어깨뼈',
    moving: '골반과 허벅지 안쪽',
    phases: [
      '누워 무릎을 세우고 사이에 작은 공을 가볍게 끼워요.',
      '내쉬며 꼬리뼈부터 들어 올려요. 어깨뼈 아래에서 멈춰요.',
      '공을 짧게 세 번 조인 뒤 윗등부터 내려와요.',
    ],
    check: '목으로 버티지 않아요. 공을 눌러도 두 무릎이 한쪽으로 기울지 않는지 살펴요.',
    cue: '올라오는 동안 공의 모양을 유지해요.',
    sources: [s.spine, s.ball],
  },
  'world-mat-miniball-prone-swan-press': {
    concept: 'extension',
    question: '공을 굴릴 때 가슴도 앞으로 길어지나요?',
    explanation:
      '손이 몸에 가까워질 때 어깨만 올라가면 목 옆이 짧아져요. 어깨가 귀 쪽으로 몰리지 않게 공을 당기면 윗등이 펴질 때 가슴의 방향을 보기 쉬워요.',
    anchor: '매트에 닿은 골반 앞쪽',
    moving: '공을 굴리는 팔과 윗등',
    phases: [
      '강사와 낮게 가슴 들기를 먼저 익혀요. 엎드려 공 위에 두 손을 얹어요.',
      '들이쉬며 공을 몸 쪽으로 굴려 가슴을 앞쪽 위로 뻗어요.',
      '내쉬며 공을 천천히 밀어 몸을 내려요.',
    ],
    check: '어깨가 올라가면 팔꿈치를 살짝 굽히고 공을 조금 더 앞에 놓아요.',
    cue: '공이 가까워질수록 가슴은 앞으로 뻗어요.',
    sources: [s.ball, s.scapula, s.ribs],
  },
  'world-mat-miniball-seated-c-curve': {
    concept: 'pelvic-tilt',
    question: '허리 뒤에 둔 공을 누르는 곳이 어디인가요?',
    explanation:
      '골반을 뒤로 굴리면 엉치뼈 뒤에 둔 공이 조금 눌려요. 등을 통째로 눕히기 전에 이 작은 변화부터 찾아보세요.',
    anchor: '두 발바닥과 공',
    moving: '골반과 허리 아래쪽',
    phases: [
      '두 발을 디디고 앉아 엉치뼈 뒤에 공을 붙여요.',
      '내쉬며 꼬리뼈를 말아 공에 조금 기대요.',
      '들이쉬며 발이 들리지 않도록 앉은 자리로 돌아와요.',
    ],
    check: '허벅지 앞이 끼면 무릎을 조금 벌리거나 발을 앞쪽으로 옮겨요.',
    cue: '두 발을 둔 채 공이 눌리는 곳을 느껴요.',
    sources: [s.pelvis, s.ball],
  },
  'world-mat-miniball-oblique-twist': {
    concept: 'rotation',
    question: '공이 옆으로 갈 때 가슴도 같은 쪽을 보나요?',
    explanation:
      '팔만 옆으로 옮겨도 공은 멀리 가요. 공을 가슴 한가운데에 둔 채 두 무릎을 기준으로 보면 몸통이 돌아간 거리를 구분할 수 있어요.',
    anchor: '양쪽 무릎과 골반',
    moving: '가슴과 두 손 사이 공',
    phases: [
      '앉아서 등을 살짝 둥글게 하고 공을 가슴 앞에 둬요.',
      '내쉬며 가슴과 공을 함께 한쪽으로 돌려요.',
      '들이쉬며 가운데로 돌아와 반대쪽도 해요.',
    ],
    check: '무릎 높이가 달라지거나 허리가 불편하면 몸을 조금 더 세워요.',
    cue: '공의 가운데가 계속 가슴 앞에 있나요?',
    sources: [s.ball, s.turn],
  },
  'world-mat-circle-supine-hundred': {
    concept: 'breath',
    question: '팔이 빠르게 움직여도 링의 모양을 유지할 수 있나요?',
    explanation:
      '손이 오르내릴 때마다 링이 흔들리면 다리와 몸통에도 움직임이 이어진 거예요. 링의 모양과 숨의 박자를 함께 살펴요.',
    anchor: '다리 사이에 받친 링',
    moving: '양팔과 호흡에 따라 움직이는 갈비뼈',
    phases: [
      '누워 무릎 안쪽이나 발목 사이에 링을 끼워요.',
      '링을 가볍게 모은 채 양팔을 위아래로 작게 움직여요.',
      '다섯 박자씩 들이쉬고 내쉬며 몸통 높이를 유지해요.',
    ],
    check:
      '목이 지치면 머리를 매트에 대고 다리를 조금 높여요. 링이 흔들리면 팔을 더 작게 움직여요.',
    cue: '다섯 박자씩 숨을 나눠 볼까요?',
    sources: [s.ring, s.breathing],
  },
  'world-mat-circle-inner-thigh-press': {
    concept: 'ring',
    question: '허벅지로 링을 조였다가 풀 때는 어느 쪽에 힘이 느껴지나요?',
    explanation:
      '링은 눌리면 원래의 둥근 모양으로 돌아가려고 해요. 손으로 누르는 그림과 같은 원리로 허벅지 안쪽에서도 바깥으로 밀어내는 힘을 느낄 수 있어요.',
    anchor: '골반과 양발',
    moving: '링을 감싸는 두 허벅지',
    phases: [
      '바로 누워 무릎 바로 위 허벅지 안쪽에 패드를 맞춰요.',
      '내쉬며 양쪽 허벅지로 링을 고르게 조여요.',
      '들이쉬며 링이 둥글게 돌아오는 속도를 늦춰요.',
    ],
    check: '패드가 무릎뼈에 닿지 않게 해요. 링이 옆으로 밀리면 먼저 위치를 다시 맞춰요.',
    cue: '링이 펴질 때도 두 다리로 받아요.',
    sources: [s.ring, s.stretch],
  },
  'world-mat-circle-outer-thigh-abduction': {
    concept: 'ring',
    question: '링 안에 다리를 넣으면 힘의 방향이 어떻게 달라지나요?',
    explanation:
      '허벅지 바깥으로 링을 벌리면 링은 양쪽 다리를 다시 안으로 밀어요. 다리 사이에 끼워 조일 때와 반대 방향이에요.',
    anchor: '양발바닥과 골반',
    moving: '바깥으로 벌리는 허벅지',
    phases: [
      '두 다리를 링 안에 넣고 패드를 무릎 위 바깥쪽에 맞춰요.',
      '내쉬며 두 허벅지로 링을 바깥으로 벌려요.',
      '들이쉬며 다리가 갑자기 모이지 않게 돌아와요.',
    ],
    check: '발 안쪽이 들리면 링을 덜 벌려요. 엉덩이는 매트에 두고 시작해요.',
    cue: '돌아올 때 링이 다리를 어디로 미나요?',
    sources: [s.ring, s.stretch],
  },
  'world-mat-roller-bridge-rollout': {
    concept: 'slide',
    question: '롤러를 밀면 무릎과 엉덩이는 어떻게 움직이나요?',
    explanation:
      '뒤꿈치가 멀어지면 무릎이 펴지고 다리 뒤쪽이 길어져요. 골반 높이를 일정하게 두면 발로 롤러를 움직인 거리와 몸통이 내려간 거리를 구분하기 쉬워요.',
    anchor: '양쪽 어깨뼈와 팔',
    moving: '롤러 위 발과 무릎',
    phases: [
      '누워 양발의 가운데를 가로로 놓은 롤러에 올려요.',
      '골반을 들고 내쉬며 롤러를 짧게 앞으로 밀어요.',
      '골반을 수평으로 두고 롤러를 다시 몸 쪽으로 당겨요.',
    ],
    check: '허벅지 뒤쪽이 뭉치거나 발목이 흔들리면 굴리기를 멈추고 골반을 내려요.',
    cue: '발은 멀어져도 골반 높이는 그대로인가요?',
    sources: [s.roller, s.spine],
  },
  'world-mat-roller-prone-swan': {
    concept: 'extension',
    question: '팔뚝 아래 롤러가 가까워질 때 어깨는 어디에 있나요?',
    explanation:
      '팔뚝을 롤러에 받치면 손목으로 바닥을 짚지 않고 팔을 당길 수 있어요. 골반을 매트에 둔 채 롤러가 다가올 때 가슴 앞쪽이 펴지는지 살펴요.',
    anchor: '골반 앞쪽과 팔뚝',
    moving: '윗등과 어깨뼈',
    phases: [
      '강사와 낮은 가슴 들기를 먼저 익힌 뒤 엎드려 두 팔뚝을 롤러에 대요.',
      '들이쉬며 롤러를 당겨 가슴을 길게 펴요.',
      '내쉬며 팔을 앞으로 보내 천천히 내려와요.',
    ],
    check: '턱이 들리면 앞쪽 바닥을 봐요. 어깨가 불편하면 두 손 사이를 조금 넓혀요.',
    cue: '팔뚝으로 굴리며 양쪽 쇄골을 넓혀요.',
    sources: [s.roller, s.scapula],
  },
  'world-mat-roller-kneeling-rollout': {
    concept: 'lever',
    question: '롤러가 멀어지면 어디부터 자세가 달라지나요?',
    explanation:
      '무릎을 대고 몸을 기울이면 몸통의 무게가 앞으로 옮겨가요. 팔을 더 멀리 보낼수록 허리와 골반이 처지지 않게 버티기 어려워질 수 있어요.',
    anchor: '패드에 댄 두 무릎',
    moving: '앞으로 움직이는 롤러와 몸통',
    phases: [
      '무릎 아래에 패드를 깔고 롤러에 양팔을 대요.',
      '들이쉬며 무릎부터 머리까지 길게 유지한 채 앞으로 굴려요.',
      '내쉬며 엉덩이만 뒤로 빼지 않고 몸과 롤러를 함께 당겨요.',
    ],
    check: '허리부터 내려가거나 어깨가 귀에 닿을 것 같으면 더 짧게 굴려요.',
    cue: '돌아올 때 엉덩이만 먼저 빠지나요?',
    sources: [s.roller, s.lever],
  },
};
