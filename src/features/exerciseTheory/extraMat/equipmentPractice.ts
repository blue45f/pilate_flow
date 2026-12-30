import type { MovementLesson } from '../types';
import { matSources as s } from './sources';

export const equipmentPractice: Readonly<Record<string, MovementLesson>> = {
  'world-mat-bosu-balance-squat': {
    concept: 'balance',
    question: '돔 위에서 앉을 때 발바닥 어디에 무게가 쏠리나요?',
    explanation:
      '둥근 돔 위에서는 발밑이 움직여 무게가 한쪽으로 옮겨가는 것을 느끼기 쉬워요. 같은 곳을 보며 양발의 압력이 언제 달라지는지 비교해요.',
    anchor: '돔을 딛는 양발',
    moving: '굽혔다 펴는 무릎과 골반',
    phases: [
      '벽을 짚을 수 있는 곳에서 돔의 중심을 사이에 두고 두 발로 서요.',
      '정면 한 곳을 보고 들이쉬며 조금 앉아요.',
      '내쉬며 두 발바닥 가운데로 고르게 밀어 일어나요.',
    ],
    check:
      '발가락을 움켜쥐거나 무릎이 모이면 더 얕게 앉아요. 흔들리면 벽을 짚고 서는 연습부터 해요.',
    cue: '두 발에 실린 무게가 언제 달라지나요?',
    sources: [s.glutes, s.bosu, s.stability],
  },
  'world-mat-bosu-supine-crunch': {
    concept: 'flexion',
    question: '돔에서 일어날 때 턱과 가슴 중 어느 쪽이 먼저 움직이나요?',
    explanation:
      '등을 펼 때와 말 때는 돔에 기대는 자리가 달라져요. 턱만 끄덕일 때보다 가슴뼈를 골반 쪽으로 가져올 때 앞쪽 갈비뼈와 골반 사이가 짧아져요.',
    anchor: '돔에 닿은 허리 아래쪽',
    moving: '가슴과 윗등',
    phases: [
      '허리 아래가 돔에 편하게 닿도록 자리를 맞춰요.',
      '들이쉬며 등을 곡면에 조금 기대요.',
      '내쉬며 가슴뼈를 골반 쪽으로 가져와 윗등을 들어요.',
    ],
    check: '목이 피곤하면 뒷머리를 두 손으로 받쳐요. 손으로 목을 당기지 않아요.',
    cue: '턱보다 갈비뼈 앞쪽이 가까워지나요?',
    sources: [s.bosu, s.ribs, s.head],
  },
  'world-mat-bosu-side-plank': {
    concept: 'support',
    question: '옆으로 버틸 때 아래 무릎을 대면 무엇이 달라지나요?',
    explanation:
      '팔꿈치와 발로 몸을 받치면 그 사이에 골반이 떠 있어요. 아래 무릎을 대면 몸을 받치는 지점이 골반에 더 가까워져요.',
    anchor: '돔 위의 팔뚝과 발 또는 아래 무릎',
    moving: '골반과 위쪽 팔',
    phases: [
      '옆으로 누워 아래 팔꿈치를 돔 가운데에 둬요.',
      '내쉬며 돔을 밀어 아래 어깨와 골반을 함께 받쳐요.',
      '균형이 잡히면 위쪽 팔을 뻗고 숨을 이어 가요.',
    ],
    check: '어깨가 돔 쪽으로 꺼지면 아래 무릎을 바닥에 대요. 골반이 뒤로 돌아가지 않는지 봐요.',
    cue: '아래 무릎을 대도 옆구리는 길게 둬요.',
    sources: [s.bosu, s.plank, s.stability],
  },
  'world-mat-bosu-prone-extension': {
    concept: 'extension',
    question: '엎드려 가슴을 들 때 돔에 남는 곳은 어디인가요?',
    explanation:
      '배와 골반 앞이 돔을 받치고 있으면 윗등을 펴는 움직임을 구분하기 쉬워요. 턱만 들면 가슴의 방향은 그대로일 수 있어요.',
    anchor: '배와 골반 앞쪽, 양발 끝',
    moving: '가슴과 윗등',
    phases: [
      '강사와 준비 자세를 확인해요. 돔에 엎드려 발끝으로 바닥을 디뎌요.',
      '팔을 W자로 열고 내쉬며 가슴을 앞으로 길게 뻗어요.',
      '앞쪽 바닥을 보며 들이쉬고 등에 힘을 서서히 풀어요.',
    ],
    check: '고개를 젖히지 않아요. 배가 눌려 불편하거나 발이 밀리면 내려와 지지를 다시 확인해요.',
    cue: '발끝과 골반은 두고 가슴만 길게 펴요.',
    sources: [s.bosu, s.ribs],
  },
  'world-mat-theraband-leg-circles': {
    concept: 'spring',
    question: '다리로 원을 그릴 때 밴드가 당기는 방향도 바뀌나요?',
    explanation:
      '밴드는 발과 손 사이를 당겨요. 손을 같은 자리에 두고 발을 옮기면 밴드의 길이와 당기는 방향이 함께 바뀌어요.',
    anchor: '바닥을 짚은 두 팔꿈치와 골반',
    moving: '밴드를 건 한쪽 다리',
    phases: [
      '한쪽 발바닥 가운데에 밴드를 넓게 걸고 팔꿈치를 바닥에 대요.',
      '들이쉬며 다리를 안으로 조금 보내며 내려요.',
      '내쉬며 바깥쪽으로 원을 그려 돌아와요.',
    ],
    check: '밴드가 발끝으로 밀리지 않는지 확인해요. 반대쪽 골반이 뜨기 전에 원을 줄여요.',
    cue: '발이 돌아도 두 팔꿈치는 제자리인가요?',
    sources: [s.stretch, s.pelvis],
  },
  'world-mat-theraband-assisted-rolldown': {
    concept: 'spring',
    question: '몸을 일으킬 때 밴드는 어느 쪽으로 당겨 주나요?',
    explanation:
      '두 발과 손 사이가 멀어지면 밴드가 늘어나요. 몸을 세울 때는 밴드가 짧아지면서 손을 발 쪽으로 당겨 돌아오는 동작을 도와요.',
    anchor: '밴드를 받친 두 발바닥',
    moving: '말았다 펴는 등',
    phases: [
      '발바닥 가운데에 밴드를 넓게 걸고 양끝을 잡아 팔꿈치를 조금 굽혀요.',
      '내쉬며 꼬리뼈부터 말아 뒤로 기대요.',
      '한 번 들이쉬고 내쉬며 배를 당겨 몸을 세워요.',
    ],
    check: '밴드가 발끝으로 미끄러지면 멈춰요. 팔꿈치를 갑자기 당기지 않고 천천히 돌아와요.',
    cue: '밴드가 짧아지는 속도를 따라가요.',
    sources: [s.stretch, s.spine],
  },
  'world-mat-theraband-external-rotation': {
    concept: 'rotation',
    question: '팔꿈치를 옆구리에 두면 밴드는 어디서 벌어질까요?',
    explanation:
      '손목만 뒤로 꺾어도 두 손 사이 거리가 늘 수 있어요. 팔꿈치와 손목을 살펴보면 어깨에서 팔을 돌린 움직임을 구분할 수 있어요.',
    anchor: '옆구리 가까이 둔 팔꿈치',
    moving: '어깨에서 바깥으로 도는 팔',
    phases: [
      '앉아서 밴드를 양손에 잡고 팔꿈치를 옆구리에 둬요.',
      '내쉬며 손목을 곧게 두고 두 손을 옆으로 벌려요.',
      '들이쉬며 밴드가 느리게 짧아지도록 돌아와요.',
    ],
    check: '팔꿈치가 뜨거나 어깨 앞쪽이 불편하면 밴드를 느슨하게 잡고 덜 벌려요.',
    cue: '손목은 곧게, 팔꿈치는 옆구리에 둬요.',
    sources: [s.shoulder, s.stretch],
  },
  'world-mat-loopband-monster-walk': {
    concept: 'spring',
    question: '따라오는 발을 어디에 놓아야 밴드가 느슨해지지 않을까요?',
    explanation:
      '옆으로 내딛는 발이 밴드를 늘리면 뒤따르는 발은 밴드를 짧게 만들어요. 두 발을 완전히 붙이지 않으면 다음 걸음을 시작할 때도 약한 당김이 남아요.',
    anchor: '바닥에 남은 발',
    moving: '옆으로 내딛고 따라오는 발',
    phases: [
      '무릎 위에 고리 밴드를 두르고 두 무릎을 조금 굽혀요.',
      '상체 높이를 유지하며 옆으로 한 걸음 내디뎌요.',
      '다른 발이 골반 너비까지 따라오게 해요. 네 걸음 뒤 방향을 바꿔요.',
    ],
    check: '무릎이 안으로 모이면 밴드를 더 부드러운 것으로 바꿔요. 발끝은 정면으로 둬요.',
    cue: '따라온 발과 먼저 나간 발 사이를 봐요.',
    sources: [s.band, s.stretch],
  },
  'world-mat-loopband-glute-bridge-abduction': {
    concept: 'spring',
    question: '무릎을 벌릴 때 엄지발가락 아래도 매트에 닿아 있나요?',
    explanation:
      '무릎을 벌리면서 발 바깥쪽으로 기울면 발 안쪽이 가벼워져요. 발바닥 전체가 닿는지 살피면 골반을 들고 허벅지만 벌리는 범위를 찾기 쉬워요.',
    anchor: '두 발바닥과 윗등',
    moving: '밴드를 벌리는 두 허벅지',
    phases: [
      '무릎 위에 고리 밴드를 두르고 두 발을 나란히 디뎌요.',
      '내쉬며 골반을 들어 올리고 무릎을 바깥으로 짧게 두 번 밀어요.',
      '들이쉬며 무릎 간격을 천천히 되돌려요.',
    ],
    check:
      '골반이 들썩이거나 엄지발가락 아래가 뜨면 벌리는 폭을 줄여요. 목에는 무게를 싣지 않아요.',
    cue: '무릎을 열어도 엄지 쪽은 그대로 두세요.',
    sources: [s.stretch, s.spine],
  },
  'world-mat-toningball-standing-arm-circles': {
    concept: 'lever',
    question: '가벼운 공도 팔을 펼 때 더 무겁게 느껴지나요?',
    explanation:
      '손에 든 공이 어깨에서 가로로 멀어질수록 그 무게가 팔을 아래로 돌리려는 힘이 커져요. 원을 그리는 동안 어느 지점에서 어깨에 힘이 더 드는지 살펴요.',
    anchor: '두 발과 몸통',
    moving: '공을 든 두 팔',
    phases: [
      '양손에 가벼운 토닝볼을 하나씩 들고 몸을 세워요.',
      '들이쉬며 두 손을 앞쪽으로 보내 원을 시작해요.',
      '내쉬며 뒤와 아래로 팔을 내려 처음 자리로 돌아와요.',
    ],
    check: '팔을 올릴 때 갈비뼈가 앞으로 튀어나오면 어깨 높이 아래에서 원을 줄여요.',
    cue: '공이 어깨에서 옆으로 멀어질 때를 봐요.',
    sources: [s.lever, s.scapula],
  },
  'world-mat-toningball-chest-expansion': {
    concept: 'rotation',
    question: '고개를 돌릴 때 토닝볼도 한쪽으로 따라가나요?',
    explanation:
      '한 손이 앞쪽으로 따라오면 가슴도 함께 돌아갔을 수 있어요. 두 손을 골반 옆에 나란히 두면 고개와 가슴이 바라보는 방향을 비교할 수 있어요.',
    anchor: '무릎과 골반, 뒤로 뻗은 양팔',
    moving: '천천히 옮기는 시선과 고개',
    phases: [
      '패드에 두 무릎을 대고 몸을 세워 토닝볼을 들어요.',
      '들이쉬며 손을 골반 뒤로 뻗고 가슴을 넓게 펴요.',
      '팔은 그대로 두고 양옆을 살핀 뒤 정면으로 돌아와 내쉬어요.',
    ],
    check: '손을 뒤로 보내며 상체가 앞으로 쏠리면 덜 뻗어요. 무릎이 불편하면 서서 해요.',
    cue: '얼굴은 옆으로, 가슴은 정면을 봐요.',
    sources: [s.head, s.scapula],
  },
  'world-mat-sliders-mountain-climber': {
    concept: 'support',
    question: '한쪽 무릎을 당길 때 두 손에 실리는 무게가 달라지나요?',
    explanation:
      '발밑의 슬라이더는 고정된 바닥과 달리 앞뒤로 움직여요. 발이 움직일 때 두 손과 골반을 살피면 몸이 옆으로 쏠리는지 알 수 있어요.',
    anchor: '두 손바닥과 반대쪽 발',
    moving: '슬라이더를 당기는 무릎',
    phases: [
      '발볼 아래에 슬라이더를 놓고 두 손을 짚어 플랭크를 잡아요.',
      '내쉬며 한쪽 무릎을 가슴 쪽으로 천천히 당겨요.',
      '들이쉬며 발을 뒤로 밀고 반대쪽으로 바꿔요.',
    ],
    check: '골반이 위아래로 출렁이면 움직임을 짧게 해요. 손목이 불편하면 팔뚝으로 몸을 받쳐요.',
    cue: '발이 움직여도 두 손은 고르게 짚어요.',
    sources: [s.glide, s.climb],
  },
  'world-mat-sliders-core-pike': {
    concept: 'hinge',
    question: '파이크에서 손과 발이 가까워질 때 어디가 접히나요?',
    explanation:
      '손과 발 사이가 짧아지면 골반은 위로 올라가고 몸통과 허벅지 사이의 각도는 작아져요. 돌아올 때는 이 각도가 다시 커지면서 몸이 길게 펴져요.',
    anchor: '매트를 짚은 두 손',
    moving: '미끄러지는 양발과 올라가는 골반',
    phases: [
      '강사와 플랭크 지지부터 확인한 뒤 두 발에 슬라이더를 대요.',
      '내쉬며 두 발을 가까이 당겨 골반을 들어요.',
      '들이쉬며 발을 뒤로 밀어 수평에서 멈춰요.',
    ],
    check: '팔에 힘이 빠지거나 허리가 아래로 처지기 전에 멈춰요. 목은 길게 두고 발 사이를 봐요.',
    cue: '두 발은 손 쪽으로, 골반은 위로 가요.',
    sources: [s.glide, s.hinge],
  },
  'world-mat-fitnessball-bridge-curl': {
    concept: 'slide',
    question: '무릎을 굽힐 때 공은 어느 쪽으로 굴러오나요?',
    explanation:
      '뒤꿈치가 엉덩이에 가까워지면 짐볼이 몸을 향해 굴러와요. 공이 한쪽으로 기울면 두 뒤꿈치가 같은 속도로 움직였는지 확인해요.',
    anchor: '양팔과 어깨뼈',
    moving: '뒤꿈치와 무릎, 짐볼',
    phases: [
      '누워서 양쪽 종아리와 뒤꿈치를 짐볼에 두고 팔을 넓게 펴요.',
      '골반을 들어 수평을 맞추고 내쉬며 두 뒤꿈치로 공을 당겨요.',
      '들이쉬며 공을 천천히 밀어 다리를 펴요.',
    ],
    check: '목에 무게를 싣지 않아요. 허벅지 뒤쪽이 뭉치거나 공이 흔들리면 당기기를 멈춰요.',
    cue: '두 뒤꿈치와 공이 함께 돌아오나요?',
    sources: [s.curl, s.stability],
  },
  'world-mat-fitnessball-prone-swan': {
    concept: 'extension',
    question: '발이 바닥을 딛고 있으면 공의 움직임은 어떻게 바뀌나요?',
    explanation:
      '짐볼에 엎드리면 가슴의 위치가 바뀔 때 공도 따라 굴러갈 수 있어요. 발이 밀리지 않는지 먼저 살피면 공 위에서 등이 펴지는 범위를 정하기 쉬워요.',
    anchor: '벽이나 매트에 지지한 양발',
    moving: '공을 따라 펴고 굽히는 윗등',
    phases: [
      '강사와 발의 지지를 먼저 확인하고 배와 골반 앞쪽을 공에 대요.',
      '팔을 W자로 벌리고 들이쉬며 가슴을 앞으로 길게 들어요.',
      '내쉬며 가슴을 천천히 공의 곡면에 기대요.',
    ],
    check:
      '공이 움직이면 내려와서 뒤꿈치를 벽에 대고 지지부터 다시 잡아요. 허리를 젖혀 높이를 만들지 않아요.',
    cue: '공을 움직이지 않고 가슴만 펴 볼까요?',
    sources: [s.stability, s.ribs],
  },
  'world-mat-yogablock-seated-posture-twist': {
    concept: 'rotation',
    question: '블록 위에 앉아 가슴을 돌릴 때 엉덩이도 들리나요?',
    explanation:
      '엉덩이 아래에 블록을 받치면 앉은 높이가 달라져요. 양쪽 엉덩이가 블록에 닿는 느낌을 기준으로 가슴만 움직이는 범위를 살펴요.',
    anchor: '블록에 닿는 양쪽 엉덩이',
    moving: '가슴과 가슴 앞의 두 손',
    phases: [
      '블록에 앉아 무릎을 편하게 굽히고 두 손을 가슴 앞에 모아요.',
      '들이쉬며 몸을 세우고 내쉬며 가슴과 손을 함께 돌려요.',
      '가운데로 돌아와 엉덩이가 닿는 곳을 확인한 뒤 방향을 바꿔요.',
    ],
    check: '어깨만 먼저 따라가면 덜 돌려요. 허벅지 뒤쪽이 당기면 무릎을 조금 더 굽혀요.',
    cue: '양쪽 엉덩이가 블록에 남아 있나요?',
    sources: [s.props, s.turn],
  },
};
