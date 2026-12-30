import type { MovementLesson } from '../types';
import {
  opc,
  ribCage,
  neck,
  balance,
  lever,
  hipRoll,
  breathing,
  floorSupport,
  shoulder,
  turn,
  movement,
  sideReach,
  arms,
  curl,
  pelvis,
  splitSquat,
  hipStretch,
} from './sources';

export const barrelLessons = {
  'expanded-barrel-arm-circles': {
    concept: 'reach',
    question: '팔로 그리는 원은 어디까지 키워도 될까요?',
    explanation:
      '팔이 머리 쪽으로 갈수록 등이 바렐에서 떨어지기 쉬워요. 등을 받치는 곳이 그대로라면 어깨에서 팔이 얼마나 돌아가는지 느끼기 쉬워요.',
    anchor: '바렐에 닿은 등과 골반',
    moving: '양팔과 어깨',
    phases: [
      '준비 운동을 마치고 강사의 도움을 받아 바렐에 등을 기대고 가로대를 디뎌요.',
      '두 손을 천장으로 뻗고 머리 쪽을 지나 양옆으로 벌려요.',
      '손을 골반 쪽으로 돌렸다가 천장을 향해 다시 뻗어요.',
    ],
    check: '팔을 벌릴 때 한쪽 등만 가벼워지면 양손이 같은 높이로 지나갈 만큼 원을 줄여요.',
    cue: '등은 바렐에 두고 손끝으로만 원을 그려요.',
    sources: [
      opc(
        '래더 바렐 암 서클',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-arm-series-circles/',
      ),
    ],
  },
  'expanded-barrel-arm-hug': {
    concept: 'breath',
    question: '두 팔을 모을 때 어깨도 따라 올라오나요?',
    explanation:
      '양팔을 옆으로 벌리면 가슴 앞이 넓어져요. 숨을 이어 가며 팔꿈치를 가슴 쪽으로 모으면 어깨와 귀 사이가 좁아지는지 알아차리기 쉬워요.',
    anchor: '바렐이 받치는 등 윗부분과 두 발',
    moving: '팔꿈치와 양팔',
    phases: [
      '등 펴기 준비 운동을 마치고 강사와 발을 디딜 가로대를 확인한 뒤 등을 기대요.',
      '숨을 들이마시며 양팔을 펼치고 팔꿈치를 부드럽게 굽혀 가슴 앞에서 모아요.',
      '어깨를 넓게 둔 채 팔을 다시 편안하게 벌려요.',
    ],
    check: '손을 멀리 보내려다 어깨가 귀에 닿을 듯하면 팔을 조금 덜 벌려요.',
    cue: '팔은 가슴 앞에서 만나고 어깨는 넓게 두세요.',
    sources: [
      opc(
        '래더 바렐 암 허그',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-arm-series-hug/',
      ),
    ],
  },
  'expanded-barrel-back-stretch': {
    concept: 'extension',
    segment: '등을 받치고 팔을 뻗는 구간',
    question: '등을 기대고 나서 팔을 뒤로 뻗는 이유가 뭔가요?',
    explanation:
      '바렐에 등을 먼저 받치면 팔을 뻗는 동안 가슴과 목의 위치를 살필 수 있어요. 목만 뒤로 꺾여 손이 더 멀리 가는지 확인해 보세요.',
    anchor: '발의 지지와 바렐에 닿은 골반',
    moving: '등과 두 팔',
    phases: [
      '강사와 두 발의 지지를 확인하고 등을 곡면에 기대요.',
      '머리와 가슴의 선을 이어 두 팔을 머리 쪽으로 보내요.',
      '두 팔을 가슴 쪽으로 가져오고 강사의 도움을 받아 돌아와요.',
    ],
    check: '뒤를 보려고 턱이 들리면 팔을 가까이 가져와요.',
    cue: '등을 먼저 기대고 손끝을 길게 보내요.',
    sources: [neck, ribCage],
  },
  'expanded-barrel-big-leg-circles': {
    concept: 'balance',
    question: '다리로 원을 그릴 때 손은 무엇을 하나요?',
    explanation:
      '다리가 가로대에서 멀어지면 몸이 바렐 위에서 한쪽으로 기울기 쉬워요. 양손으로 가로대를 고르게 짚으면 다리가 움직일 때 몸통이 한쪽으로 밀리는지 살필 수 있어요.',
    anchor: '가로대를 잡은 양손과 바렐 위의 등',
    moving: '다리와 고관절',
    phases: [
      '강사와 작은 원 그리기를 익힌 뒤 보조를 받아 등을 대고 가로대를 잡아요.',
      '골반이 기울지 않는 범위에서 다리를 벌려 양옆으로 원을 그려요.',
      '다리를 모으고 발을 바닥에 놓은 뒤 강사의 도움을 받아 일어나요.',
    ],
    check: '한 손이 느슨해지거나 발이 한쪽으로 쏠리면 원을 줄이고 지지를 다시 확인해요.',
    cue: '두 손으로 고르게 짚고 발끝으로 같은 크기의 원을 그려요.',
    sources: [
      opc(
        '래더 바렐 빅 레그 서클',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-big-leg-circles/',
      ),
    ],
  },
  'expanded-barrel-horseback': {
    concept: 'support',
    segment: '허벅지로 감싸 골반을 살짝 드는 구간',
    question: '홀스백에서 엉덩이를 들기 전에 어디를 확인하나요?',
    explanation:
      '허벅지 안쪽으로 바렐을 감싸면 앉은 자리에 실리던 무게를 양쪽 다리로 나눠 받을 수 있어요. 두 다리의 접촉이 달라지는지 살펴야 한쪽으로 밀리는 걸 알아차려요.',
    anchor: '바렐을 감싼 두 허벅지',
    moving: '골반과 등, 앞으로 뻗는 팔',
    phases: [
      '강사와 균형 잡기를 연습한 뒤 바렐에 걸터앉아요.',
      '양쪽 허벅지로 바렐을 감싸고 두 팔을 내밀며 엉덩이를 살짝 들어요.',
      '허벅지를 그대로 대고 천천히 다시 앉아요.',
    ],
    check: '한쪽 무릎이 먼저 벌어지면 내려앉아 양쪽 허벅지가 닿는 느낌을 맞춰요.',
    cue: '두 허벅지로 감싸고 엉덩이를 살짝 들어요.',
    sources: [
      opc(
        '래더 바렐 홀스백',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-horseback/',
      ),
    ],
  },
  'expanded-barrel-swimming': {
    concept: 'balance',
    question: '오른팔을 뻗을 때 어느 다리가 함께 움직이나요?',
    explanation:
      '오른팔과 왼다리처럼 몸의 대각선에 있는 두 곳을 함께 뻗어요. 바렐에 닿은 배를 기준으로 삼으면 팔다리를 바꿀 때 몸통도 따라 흔들리는지 알 수 있어요.',
    anchor: '바렐에 닿은 배와 골반',
    moving: '서로 반대쪽 팔과 다리',
    phases: [
      '강사와 등 펴기와 균형 잡기를 익히고 보조를 받아 바렐에 엎드려요.',
      '오른손은 앞쪽으로, 왼발은 뒤쪽으로 길게 뻗은 뒤 양쪽을 바꿔요.',
      '팔다리를 나란히 맞추고 멈춘 뒤 강사와 함께 내려와요.',
    ],
    check: '왼쪽과 오른쪽 배가 번갈아 들리면 팔과 다리를 조금 낮춰요.',
    cue: '오른손과 왼발을 멀리, 이제 반대쪽이에요.',
    sources: [
      opc(
        '래더 바렐 스위밍',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-mat-exercises-swimming/',
      ),
    ],
  },
  'crawled-barrel-climb-a-tree': {
    concept: 'articulation',
    question: '트리에서 왜 다리를 따라 손을 번갈아 옮길까요?',
    explanation:
      '한쪽 다리를 세워 손이 오갈 길을 만들어요. 손을 허벅지 쪽으로 옮길 때 등이 바렐에 차례로 닿는지 살피면 빠르게 뒤로 넘어가는 걸 알아차릴 수 있어요.',
    anchor: '가로대를 누르는 발과 골반 양쪽',
    moving: '등과 다리를 짚는 양손',
    phases: [
      '강사와 한쪽 발을 고정하고 다른 다리를 세워 양손으로 뒤를 받쳐요.',
      '손을 번갈아 허벅지 쪽으로 옮기며 등을 바렐에 차례로 기대요.',
      '손을 다시 발목 쪽으로 옮겨 가며 상체를 둥글게 세워요.',
    ],
    check: '몸을 기울일 때 다리를 든 쪽 엉덩이가 들리면 무릎을 조금 접고 덜 내려가요.',
    cue: '손이 한 칸 내려갈 때 등도 천천히 기대요.',
    sources: [
      opc(
        '래더 바렐 트리',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-short-box-series-tree/',
      ),
      balance,
    ],
  },
  'crawled-barrel-shortbox-roundback': {
    concept: 'articulation',
    question: '등을 말아 내려갈 때 머리는 언제 뒤로 가나요?',
    explanation:
      '골반이 기울면서 허리부터 곡면에 가까워지고 이어서 등 위쪽이 닿아요. 머리를 먼저 젖히면 목만 꺾인 채 등이 바렐에서 멀리 남을 수 있어요.',
    anchor: '가로대를 누르는 양발',
    moving: '골반에서 윗등까지 이어지는 척추',
    phases: [
      '둥근 꼭대기에서 사다리 쪽으로 조금 옮겨 앉고 양발을 가로대에 대요.',
      '팔을 앞쪽에 둔 채 골반부터 굴리며 등을 천천히 내려요.',
      '발로 가로대를 누르면서 둥근 등을 유지해 일어나요.',
    ],
    check: '일어날 때 발가락으로 가로대를 당기게 되면 뒤로 덜 내려가 보세요.',
    cue: '골반부터 천천히 굴려 등을 기대요.',
    sources: [
      opc(
        '래더 바렐 라운드 백',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-short-box-series-round/',
      ),
    ],
  },
  'original-barrel-supported-swan': {
    concept: 'extension',
    segment: '골반을 받치고 가슴을 길게 드는 준비 구간',
    question: '스완을 준비할 때 가슴은 어느 방향으로 보내나요?',
    explanation:
      '발로 뒤쪽을 밀고 가슴을 앞쪽으로 보내면 골반을 바렐에 둔 채 몸을 길게 펼 수 있어요. 시선이 먼저 올라가면 가슴이 움직이기 전에 목이 젖혀지기 쉬워요.',
    anchor: '바렐에 닿은 골반과 두 발',
    moving: '윗등과 가슴',
    phases: [
      '강사와 발을 디딜 곳을 확인하고 골반을 바렐에 대고 엎드려요.',
      '뒤꿈치는 뒤로, 가슴은 앞으로 뻗으며 윗등을 조금 펴요.',
      '정수리를 멀리 보내며 갈비뼈를 곡면에 다시 내려놓아요.',
    ],
    check: '턱이 앞서 나가면 가슴의 높이를 낮추고 시선을 따라 내려요.',
    cue: '가슴을 앞쪽으로 길게 보내 볼게요.',
    sources: [
      opc(
        '래더 바렐 스완 준비',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-swan-prep-1/',
      ),
    ],
  },
  'crawled-barrel-side-sit-up': {
    concept: 'side-bend',
    segment: '골반을 받치고 옆으로 일어나는 구간',
    question: '옆으로 일어날 때 턱만 먼저 들리는지 어떻게 알 수 있나요?',
    explanation:
      '골반 옆을 바렐에 댄 채 몸통을 굽히면 아래쪽 옆구리가 곡면을 따라 길어져요. 돌아올 때 머리와 가슴이 함께 움직여야 위쪽 옆구리 길이도 달라져요.',
    anchor: '골반 옆과 두 발',
    moving: '갈비뼈와 옆구리',
    phases: [
      '강사와 발을 받칠 위치를 확인하고 골반 옆을 바렐에 대요.',
      '옆구리를 위로 길게 뽑았다가 바렐의 곡면을 따라 기울여요.',
      '머리부터 가슴까지 함께 들어 올려 처음 각도로 돌아와요.',
    ],
    check: '턱만 먼저 올라가면 가슴을 드는 폭을 줄여 머리와 함께 움직여요.',
    cue: '머리와 가슴을 같이 들어 볼게요.',
    sources: [
      opc(
        '래더 바렐 옆으로 윗몸 일으키기 준비',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-side-sit-ups-prep/',
      ),
    ],
  },
  'crawled-barrel-grasshopper': {
    concept: 'lever',
    segment: '가로대를 잡고 두 다리를 드는 구간',
    question: '그래스하퍼에서 두 다리를 뻗을 때 왜 손의 느낌이 달라지나요?',
    explanation:
      '다리를 길게 뻗으면 다리 무게가 몸을 기울이는 힘도 달라져요. 가로대를 잡은 양손과 바렐에 닿은 몸통으로 균형을 맞춰요.',
    anchor: '가로대를 잡은 손과 바렐에 닿은 몸통',
    moving: '고관절과 무릎',
    phases: [
      '강사와 등 펴기와 지지 연습을 마치고 보조를 받아 엎드려 가로대를 잡아요.',
      '가슴을 앞으로 보내며 두 다리를 길게 들어요.',
      '두 손의 지지를 유지하며 양쪽 다리를 천천히 내려요.',
    ],
    check: '몸이 손 쪽으로 급히 쏠리면 동작을 멈추고 강사와 몸을 받칠 위치부터 다시 정해요.',
    cue: '손의 힘을 유지하면서 발끝을 멀리 보내세요.',
    sources: [
      opc(
        '래더 바렐 그래스하퍼',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-grasshopper/',
      ),
      lever,
    ],
  },
  'world-barrel-barrel-shortbox-flat-back': {
    concept: 'hinge',
    question: '곧게 앉은 뒤 어느 부분을 접어 뒤로 기울이나요?',
    explanation:
      '골반과 몸통이 함께 기울면 허벅지와 몸통 사이의 각도가 열려요. 등이 둥글게 말리는지 살펴보면 고관절을 중심으로 움직였는지 구분하기 쉬워요.',
    anchor: '가로대에 댄 두 발과 바렐 위의 엉덩이',
    moving: '골반과 몸통',
    phases: [
      '사다리에 발을 대고 앉아 막대를 양손으로 넓게 잡아요.',
      '막대를 머리 위에 두고 골반부터 정수리까지 한 번에 뒤로 기울여요.',
      '발로 가로대를 누르며 몸통을 곧게 편 채 일어나요.',
    ],
    check: '막대와 가슴 사이가 갑자기 좁아지면 뒤로 조금만 기울여요.',
    cue: '정수리까지 한 줄로 길게 두고 기울여 보세요.',
    sources: [
      opc(
        '래더 바렐 숏박스 플랫 백',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-short-box-series-flat/',
      ),
    ],
  },
  'world-barrel-barrel-shortbox-twist': {
    concept: 'rotation',
    question: '뒤로 기울면서 몸을 돌리면 골반도 따라 돌아가나요?',
    explanation:
      '앉은 자리에서 가슴을 먼저 돌리면 양발이 가로대를 같은 힘으로 누르는지 확인할 수 있어요. 이 방향을 유지한 채 뒤로 기울였다가 일어나면 회전과 기울임을 따로 느낄 수 있어요.',
    anchor: '가로대를 누르는 양발과 골반',
    moving: '갈비뼈와 등',
    phases: [
      '발을 나란히 대고 두 팔을 머리 위로 들어 허리를 길게 세워요.',
      '가슴을 한쪽으로 돌리고 그쪽 대각선 뒤로 조금 기울여요.',
      '돌아간 채로 먼저 일어난 뒤 가슴을 정면으로 돌려요.',
    ],
    check: '두 팔만 돌아가고 가슴은 그대로면 팔의 힘을 줄이고 갈비뼈부터 돌려요.',
    cue: '가슴을 돌리고 기울여요. 일어난 뒤 정면을 봐요.',
    sources: [
      opc(
        '래더 바렐 숏박스 회전',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-short-box-series-twist-and-reach/',
      ),
    ],
  },
  'world-barrel-barrel-ballet-stretch-front': {
    concept: 'support',
    question: '다리 하나를 바렐에 올렸을 때 어느 발에 무게를 두나요?',
    explanation:
      '몸을 앞으로 숙여도 바닥에 선 발이 몸을 계속 받쳐요. 그 발을 고르게 누르면 올린 다리 쪽으로 골반이 기울거나 가슴이 무릎에 기대는지 알아차릴 수 있어요.',
    anchor: '바닥에 선 발과 바렐에 얹은 다리',
    moving: '골반과 등',
    phases: [
      '강사와 바렐 높이를 확인하고 한쪽 다리를 앞으로 올려 골반을 나란히 맞춰요.',
      '바닥에 선 다리를 길게 펴고 등은 위로 뻗었다가 올린 다리 쪽으로 둥글게 숙여요.',
      '바닥을 고르게 누르며 몸통을 세우고 지지를 확인한 다음 다리를 내려요.',
    ],
    check: '올린 무릎을 바렐에 억지로 누르기 시작하면 조금 덜 숙여요.',
    cue: '서 있는 발은 바닥으로, 정수리는 위로 길어져요.',
    sources: [
      opc(
        '래더 바렐 앞쪽 다리 스트레칭',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-leg-stretches-front-2/',
      ),
    ],
  },
  'world-barrel-barrel-ballet-stretch-side': {
    concept: 'side-bend',
    question: '팔을 뻗기 전에 왜 허리 양옆을 먼저 길게 세우나요?',
    explanation:
      '옆으로 올린 다리 쪽의 골반이 들리면 그쪽 갈비뼈와 골반 사이가 처음부터 가까워져요. 양쪽 골반의 높이를 맞추고 기울이면 옆구리가 길어지는 방향을 느끼기 쉬워요.',
    anchor: '바닥을 디딘 발과 바렐 위 다리',
    moving: '가슴 옆면과 위로 뻗은 팔',
    phases: [
      '바렐 옆에 서서 한쪽 다리를 올리고 강사와 발의 지지를 확인해요.',
      '바닥에 선 발을 누르고 바렐에서 먼 팔을 위로 뻗어 올린 다리 쪽으로 기울여요.',
      '같은 길을 따라 상체를 세운 뒤 팔을 내려요.',
    ],
    check: '가슴이 바닥을 향하면 몸통이 함께 돌아간 거예요. 정면을 유지할 만큼만 기울여요.',
    cue: '옆구리부터 길게, 그다음 팔을 넘겨요.',
    sources: [
      opc(
        '래더 바렐 옆쪽 다리 스트레칭',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-leg-stretches-side-2/',
      ),
    ],
  },
  'world-barrel-barrel-ballet-stretch-back': {
    concept: 'balance',
    question: '뒤로 올린 다리의 무릎이 자꾸 옆으로 벌어지나요?',
    explanation:
      '뒤쪽 무릎을 지지하는 다리 가까이에 두면 골반이 정면을 향하는지 보기 쉬워요. 앞발로 바닥을 누르며 상체를 세우면 뒷발에 기대지 않고도 균형을 잡을 수 있어요.',
    anchor: '바닥에 선 발과 곡면에 닿은 발등',
    moving: '앞쪽 무릎과 골반',
    phases: [
      '사다리를 보고 서서 강사의 도움을 받아 뒤쪽 발등을 바렐에 편안히 올려요.',
      '뒷무릎을 앞다리와 나란히 두고 앞무릎을 작게 굽혀요.',
      '앞발로 바닥을 누르며 몸을 세우고 균형을 확인한 뒤 뒷발을 내려요.',
    ],
    check: '가슴을 들면서 골반이 앞으로 밀리면 앞무릎을 덜 굽혀요.',
    cue: '뒷무릎은 아래로, 가슴은 골반 바로 위에 두세요.',
    sources: [
      opc(
        '래더 바렐 뒤쪽 다리 스트레칭',
        'https://onlinepilatesclasses.com/pilates-exercises/ladder-barrel-exercises/ladder-barrel-leg-stretches-back/',
      ),
    ],
  },
  'world-barrel-spine-corrector-shoulder-bridge': {
    concept: 'articulation',
    segment: '등은 아크에, 양발은 바닥에 둔 브리지',
    question: '스파인 코렉터에 등을 대고 브리지를 할 때 두 발은 어떻게 쓰나요?',
    explanation:
      '두 발로 바닥을 고르게 밀면 양쪽 골반이 함께 올라가는지 살펴보기 쉬워요. 윗등을 받친 채 고관절이 펴지고 나면 허리를 더 젖혀 높이를 늘리지 않아요.',
    anchor: '바닥을 누르는 양발과 아크에 닿은 윗등',
    moving: '골반과 고관절',
    phases: [
      '강사와 윗등을 받칠 자리를 확인하고 무릎을 세워 양발을 바닥에 놓아요.',
      '두 발로 바닥을 고르게 눌러 골반을 조금 들어요.',
      '윗등의 지지를 남겨 둔 채 허리와 골반을 차례로 내려요.',
    ],
    check: '골반이 올라갈 때 목으로 몸을 받치거나 두 무릎이 벌어지는지 살펴요.',
    cue: '두 발로 같이 밀고 골반을 나란히 들어요.',
    sources: [hipRoll],
  },
  'world-barrel-spine-corrector-swimming': {
    concept: 'balance',
    question: '스위밍을 시작하기 전에 어느 자리에 엎드리면 좋을까요?',
    explanation:
      '곡면 꼭대기를 기준으로 배가 조금만 앞뒤로 움직여도 다리와 상체를 드는 느낌이 달라져요. 팔다리를 길게 펼 수 있는 자리를 먼저 찾으면 교대로 움직일 때 덜 흔들려요.',
    anchor: '곡면이 받쳐 주는 배와 골반',
    moving: '팔다리의 교차 움직임',
    phases: [
      '강사의 도움을 받아 곡면에 엎드려 손으로 바닥을 짚고 두 다리를 가볍게 들어 균형을 살펴요.',
      '팔을 앞으로 뻗어 중심을 잡은 뒤 반대쪽 팔과 다리를 번갈아 들어요.',
      '팔다리를 나란히 멈추고 양손으로 바닥을 짚어 다리를 내려요.',
    ],
    check: '두 팔을 뻗기 전부터 다리를 들기 어렵다면 강사와 몸의 위치를 조금씩 조절해요.',
    cue: '팔을 뻗고 잠깐 멈춘 뒤, 대각선으로 바꿔 볼게요.',
    sources: [
      opc(
        '스파인 코렉터 스위밍',
        'https://onlinepilatesclasses.com/pilates-exercises/spine-corrector-exercises/spine-corrector-swimming/',
      ),
    ],
  },
  'original-barrel-standing-breath': {
    concept: 'breath',
    question: '바렐을 짚고 숨을 쉴 때 어디의 움직임을 느껴 볼까요?',
    explanation:
      '손을 가볍게 짚으면 서 있는 자세를 유지하면서 숨에 집중하기 쉬워요. 들숨에는 옆구리와 등 쪽 갈비뼈도 넓어지고 날숨에는 다시 모여요.',
    anchor: '바닥을 디딘 양발과 손',
    moving: '양쪽 갈비뼈',
    phases: [
      '양발로 바닥을 딛고 강사가 짚어 준 곳에 손을 얹어요.',
      '어깨를 편 채 숨을 들이쉬고 등과 옆구리가 넓어지는지 느껴요.',
      '숨을 내쉬며 손에 실린 무게가 같은지 살펴요.',
    ],
    check: '들이쉴 때 손으로 바렐을 세게 누르거나 어깨가 올라가는지 확인해요.',
    cue: '두 발로 서서 등 쪽까지 숨을 채워 보세요.',
    sources: [breathing],
  },
  'original-barrel-supported-ankle': {
    concept: 'heel',
    question: '래더를 짚고 뒤꿈치를 들면 발 어디에 힘이 실리나요?',
    explanation:
      '뒤꿈치가 들리면 바닥에 닿는 곳이 앞꿈치로 좁아져요. 손을 가볍게 짚으면 양발에 무게가 고르게 실리는지 살펴보기 쉬워요.',
    anchor: '앞꿈치와 래더를 짚은 손',
    moving: '두 뒤꿈치',
    phases: [
      '고정된 가로대를 잡고 발바닥을 바닥에 고르게 대요.',
      '두 뒤꿈치를 나란히 조금 들어요.',
      '양쪽 뒤꿈치가 동시에 바닥에 닿도록 내려요.',
    ],
    check: '엄지발가락 쪽이 뜨며 발이 바깥으로 기울면 높이를 낮춰요.',
    cue: '뒤꿈치를 조금 들고 양발의 무게를 맞춰요.',
    sources: [floorSupport, balance],
  },
  'original-barrel-seated-spine-reach': {
    concept: 'balance',
    question: '바렐에 앉아 몸을 기울일 때 어디까지 가면 될까요?',
    explanation:
      '몸을 뒤로 기울이면 앉은 자리에서 무게가 뒤로 옮겨 가요. 두 발이 가로대를 놓치지 않고 돌아올 수 있는 범위를 찾아보세요.',
    anchor: '앉은 자리와 두 발',
    moving: '뒤로 기우는 몸통',
    phases: [
      '강사와 발을 고정할 곳을 정하고 바렐에 앉아요.',
      '두 발이 닿은 채로 몸을 뒤로 조금 기울여요.',
      '발의 지지를 유지하며 상체를 세워요.',
    ],
    check: '돌아올 때 팔을 휘둘러야 한다면 처음부터 조금만 기울여요.',
    cue: '발이 닿은 채로 살짝 기울였다 돌아와요.',
    sources: [balance],
  },
  'original-barrel-supported-arm-reach': {
    concept: 'reach',
    question: '한 손을 짚고 다른 팔을 뻗으면 어깨도 움직여도 되나요?',
    explanation:
      '팔을 앞으로 뻗을 때 날개뼈도 갈비뼈를 따라 옆으로 움직여요. 짚은 손과 두 발을 기준으로 보면 가슴까지 돌아가는지 알 수 있어요.',
    anchor: '바닥의 두 발과 짚은 손',
    moving: '반대쪽 팔과 날개뼈',
    phases: [
      '양발을 딛고 한 손을 고정된 지지대에 올려요.',
      '가슴은 앞을 향한 채 반대쪽 손끝을 멀리 보내요.',
      '몸을 뒤로 빼지 않고 팔을 내려요.',
    ],
    check: '손끝을 내밀 때 짚은 쪽 어깨가 귀 가까이 올라가는지 살펴요.',
    cue: '한 손은 가볍게 짚고 다른 손만 앞으로 보내요.',
    sources: [shoulder],
  },
  'original-barrel-standing-rotation': {
    concept: 'rotation',
    question: '가슴을 돌릴 때 발끝은 어느 쪽을 보나요?',
    explanation:
      '발끝은 처음 향하던 쪽에 둬요. 발과 골반을 기준으로 가슴 방향이 얼마나 달라지는지 살펴볼 수 있어요.',
    anchor: '바닥을 딛는 양발과 골반',
    moving: '가슴과 윗등',
    phases: [
      '래더 앞에 서서 두 발에 무게를 고르게 실어요.',
      '골반이 따라가기 전까지만 가슴을 옆으로 돌려요.',
      '가슴이 다시 발끝과 같은 쪽을 향하게 해요.',
    ],
    check: '시선만 옆으로 가고 가슴은 그대로인지 확인해요.',
    cue: '발끝은 그대로 두고 가슴을 조금 돌려요.',
    sources: [turn],
  },
  'original-barrel-standing-hip-extension': {
    concept: 'support',
    question: '발을 뒤로 보낼 때 허리 쪽이 먼저 움직이면 어떻게 하나요?',
    explanation:
      '허리를 젖히면 엉덩관절을 조금만 펴도 발이 더 높이 올라가요. 래더를 짚고 골반을 세운 채 발끝이 뒤로 가는 거리를 살펴보세요.',
    anchor: '래더에 댄 손과 서 있는 다리',
    moving: '뒤로 뻗는 다리',
    phases: [
      '가로대를 두 손으로 잡고 한 발에 중심을 실어요.',
      '몸을 세운 채 다른 발을 뒤로 짧게 뻗어요.',
      '발끝을 내려 지지하는 발 옆으로 가져와요.',
    ],
    check: '발이 올라갈 때 배가 가로대 쪽으로 밀려오는지 살펴요.',
    cue: '키를 그대로 두고 뒤꿈치를 뒤로 보내요.',
    sources: [floorSupport],
  },
  'original-barrel-standing-side-reach': {
    concept: 'balance',
    question: '다리를 옆으로 뻗을 때 어깨까지 기울면 어떻게 하나요?',
    explanation:
      '한 발로 서면 몸의 무게를 그 발 위로 옮겨야 해요. 중심을 잡은 뒤에 다리를 보내면 몸을 옆으로 기울여 거리를 늘리지 않아도 돼요.',
    anchor: '지지하는 발과 래더를 짚은 손',
    moving: '바깥쪽 다리',
    phases: [
      '한 손으로 래더를 짚고 가까운 발에 중심을 옮겨요.',
      '가슴을 세운 채 바깥쪽 발끝을 옆으로 길게 보내요.',
      '몸통을 그대로 두고 두 발을 다시 나란히 놓아요.',
    ],
    check: '발끝이 올라갈수록 같은 쪽 허리가 짧아지는지 봐요.',
    cue: '먼저 한 발로 서고 다른 발은 옆으로 길게요.',
    sources: [floorSupport, balance],
  },
  'original-barrel-supported-side-bend': {
    concept: 'side-bend',
    question: '옆으로 누웠을 때 작은 기울임을 어떻게 찾나요?',
    explanation:
      '골반 옆을 바렐에 대면 가슴이 움직일 때 위쪽 옆구리 길이가 달라져요. 가슴을 정면에 두면 몸을 돌리는 동작과 구분하기 쉬워요.',
    anchor: '옆으로 댄 골반과 고정한 두 발',
    moving: '위쪽 갈비뼈와 옆구리',
    phases: [
      '강사의 도움을 받아 발을 고정하고 골반 옆을 받쳐요.',
      '바렐의 둥근 면에 옆구리를 조금 더 기대요.',
      '위쪽 갈비뼈를 골반 쪽으로 당기며 처음 높이로 돌아와요.',
    ],
    check: '위쪽 어깨가 바닥으로 쏠리면 기울이는 폭을 줄여요.',
    cue: '골반 옆을 대고 옆구리를 살짝 늘여요.',
    sources: [movement],
  },
  'original-barrel-standing-side-stretch': {
    concept: 'side-bend',
    question: '한 팔을 올리고 기울일 때 어느 쪽 발이 뜨기 쉬울까요?',
    explanation:
      '몸이 지지대 쪽으로 기울면 반대쪽 발에 실리던 무게가 줄기 쉬워요. 그 발바닥을 바닥에 남겨 두고 손끝을 뻗으면 팔을 올린 쪽 옆구리가 길어져요.',
    anchor: '바닥에 닿은 두 발과 짚은 손',
    moving: '올린 팔과 옆구리',
    phases: [
      '고정된 곳을 한 손으로 짚고 반대쪽 팔을 들어요.',
      '두 발바닥을 댄 채 짚은 손 쪽으로 살짝 기울여요.',
      '정수리를 위로 올려 똑바로 선 뒤 팔을 내려요.',
    ],
    check: '팔을 뻗을수록 반대쪽 골반이 옆으로 밀려 나오는지 봐요.',
    cue: '팔을 든 쪽 발바닥을 남기고 옆으로 뻗어요.',
    sources: [sideReach, balance],
  },
  'ex-extension-02': {
    concept: 'extension',
    segment: '스완에서 가슴을 들어 올리는 구간',
    question: '스완 다이브에서 몸을 들어 올릴 때 시선은 어디에 두나요?',
    explanation:
      '엎드린 자세에서 고개부터 들면 등은 그대로인데 앞이 보일 수 있어요. 가슴이 앞을 향해 들리는 만큼만 시선을 옮기면 목과 등의 선이 이어져요.',
    anchor: '가로대를 딛는 두 발과 골반 앞쪽',
    moving: '가슴과 윗등',
    phases: [
      '강사와 작은 스완을 연습하고 발과 골반을 받쳐요.',
      '두 다리로 가로대를 밀며 가슴을 앞으로 길게 들어요.',
      '시선과 가슴을 함께 낮추며 바렐에 기대요.',
    ],
    check: '가슴이 내려올 때까지 턱만 위를 향하고 있지 않은지 봐요.',
    cue: '가슴이 가는 만큼 시선도 따라가요.',
    sources: [neck],
  },
  'ex-kr-barrel-01': {
    concept: 'side-bend',
    segment: '사이드 벤드에서 옆구리로 일어나는 구간',
    question: '사이드 벤드에서 일어날 때 위쪽 옆구리는 어떻게 달라지나요?',
    explanation:
      '옆으로 기대면 위쪽 갈비뼈와 골반 사이가 멀어져요. 다시 올라올 때 둘 사이가 좁아지는지 보면 팔과 몸통의 움직임을 구분할 수 있어요.',
    anchor: '가로대의 두 발과 골반 옆면',
    moving: '위쪽 갈비뼈',
    phases: [
      '강사와 두 발을 걸 자리를 확인하고 골반 옆을 대요.',
      '양쪽 어깨를 포갠 채 위쪽 옆구리로 몸을 들어요.',
      '위쪽 옆구리를 길게 펴며 바렐을 따라 내려와요.',
    ],
    check: '팔만 옆으로 움직이고 위쪽 옆구리 길이가 그대로인지 살펴요.',
    cue: '위쪽 갈비뼈를 골반 쪽으로 가져와요.',
    sources: [movement],
  },
  'expanded-barrel-arm-up-down': {
    concept: 'reach',
    question: '팔을 머리 위로 보내면 왜 등과 바렐 사이가 벌어질까요?',
    explanation:
      '팔이 올라가면서 아래쪽 갈비뼈까지 들리면 등이 곡면에서 떨어져요. 등으로 받는 느낌이 유지되는 곳까지 팔을 보내 보세요.',
    anchor: '바렐에 기댄 등과 골반',
    moving: '두 팔과 날개뼈',
    phases: [
      '강사와 등 펴기 준비를 한 뒤 등을 받치고 양손을 골반 옆에 둬요.',
      '양팔을 함께 들어 머리 쪽으로 둥글게 보내요.',
      '아래쪽 등이 계속 닿은 채로 양팔을 내려요.',
    ],
    check: '손을 더 보내려고 가슴이 위로 튀어나오는지 봐요.',
    cue: '바렐에 기댄 등을 그대로 두고 두 팔만 들어요.',
    sources: [ribCage],
  },
  'expanded-barrel-horseback-jockey': {
    concept: 'balance',
    segment: '허벅지로 바렐을 감싸고 두 팔을 뻗는 구간',
    question: '조키 자세에서 팔을 앞으로 뻗으면 무엇이 달라질까요?',
    explanation:
      '두 팔의 무게가 앞쪽으로 옮겨 가면서 앉은 자리에도 힘이 다르게 실려요. 양쪽 허벅지로 바렐을 감싸면 한쪽으로 기우는지 알아차리기 쉬워요.',
    anchor: '바렐을 감싼 두 허벅지',
    moving: '앞으로 뻗는 두 팔과 몸통',
    phases: [
      '강사의 도움을 받아 바렐에 걸터앉고 무릎을 굽혀요.',
      '허벅지를 바렐에 댄 채 등을 둥글게 하고 두 손을 앞쪽으로 들어요.',
      '팔꿈치를 접어 손을 몸 쪽으로 당기며 몸통을 세워요.',
    ],
    check: '무릎이 벌어지며 앉은 자리가 앞으로 쏠리면 팔을 덜 뻗어요.',
    cue: '허벅지로 감싸고 두 손을 나란히 뻗어요.',
    sources: [balance],
  },
  'crawled-barrel-swan-dive-full': {
    concept: 'extension',
    question: '풀 스완에서 허리 한 곳만 접히지 않으려면 어디부터 움직이나요?',
    explanation:
      '발과 골반을 지지한 채 가슴을 앞쪽으로 뻗으면 윗등도 함께 펴져요. 턱을 들어 높이만 늘리면 목이 등보다 먼저 꺾일 수 있어요.',
    anchor: '두 발과 골반 앞쪽',
    moving: '윗등과 두 팔',
    phases: [
      '강사와 스완 준비 동작을 익히고 골반과 발을 받쳐요.',
      '발로 가로대를 밀고 두 손과 가슴을 앞쪽으로 길게 보내며 일어나요.',
      '가슴이 멀어지는 느낌을 유지하며 곡면을 따라 내려와요.',
    ],
    check: '가슴이 멈춘 뒤에 머리와 팔만 높아지는지 보세요.',
    cue: '발은 뒤로 밀고 가슴은 앞쪽으로 펼쳐요.',
    sources: [neck],
  },
  'crawled-barrel-side-over-opc': {
    concept: 'side-bend',
    question: '사이드 오버에서 위쪽 팔을 귀 옆으로 뻗는 이유는 뭔가요?',
    explanation:
      '팔을 길게 뻗으면 위쪽 골반부터 손끝까지 이어지는 선을 볼 수 있어요. 가슴이 바닥으로 돌아가면 옆으로 기울이는 동작에 회전이 섞여요.',
    anchor: '두 발과 아래쪽 골반',
    moving: '위쪽 팔과 옆구리',
    phases: [
      '강사의 도움을 받아 발을 걸고 바렐에 옆으로 기대요.',
      '위쪽 팔을 귀 옆으로 뻗어 옆구리를 곡면을 따라 길게 늘여요.',
      '가슴 방향을 유지하며 옆구리를 들어 제자리로 돌아와요.',
    ],
    check: '손이 얼굴 앞으로 지나가면서 위쪽 어깨가 쏠리지 않는지 확인해요.',
    cue: '가슴은 앞에 두고 손끝만 더 멀리 보내요.',
    sources: [movement],
  },
  'crawled-barrel-fullbody-ladder-flow': {
    concept: 'balance',
    segment: '발레 스트레치에서 다리를 앞에 올리고 기울이는 구간',
    question: '한 다리를 바렐에 올리면 어느 쪽 발을 먼저 확인하나요?',
    explanation:
      '바닥에 선 발이 기울면 그 위의 골반도 따라 움직이기 쉬워요. 그 발을 고르게 디딘 뒤 상체를 기울이면 올린 다리 쪽 골반이 들리는지 살필 수 있어요.',
    anchor: '바닥의 지지발과 바렐에 올린 다리',
    moving: '앞으로 기우는 몸통',
    phases: [
      '강사의 도움을 받아 한쪽 다리를 앞쪽 바렐에 올려요.',
      '바닥을 고르게 딛고 올린 다리 쪽으로 상체를 조금 기울여요.',
      '지지발을 누르며 상체를 다시 세워요.',
    ],
    check: '상체가 내려갈수록 바닥에 선 발의 안쪽이 뜨는지 봐요.',
    cue: '바닥을 넓게 딛고 다리 쪽으로 길게 뻗어요.',
    sources: [balance],
  },
  'crawled-barrel-arc-thoracic-opener': {
    concept: 'reach',
    question: '등을 아크에 받치고 팔을 들 때 어디까지 가면 좋을까요?',
    explanation:
      '받친 등은 움직임을 확인하는 기준이 돼요. 팔을 올릴 때 갈비뼈가 갑자기 들리지 않고 숨을 편하게 이어갈 수 있는 곳에서 멈춰요.',
    anchor: '아크에 기댄 등과 골반',
    moving: '두 팔과 윗등',
    phases: [
      '강사와 등을 받칠 위치를 확인하고 두 팔을 앞에 들어요.',
      '두 팔을 머리 쪽으로 보내며 갈비뼈 옆으로 숨을 들이쉬어요.',
      '숨을 내쉬며 팔을 가슴 위로 되돌려요.',
    ],
    check: '팔이 멀어질 때 어깨와 귀가 가까워지며 숨이 멎는지 확인해요.',
    cue: '편히 숨 쉴 수 있는 곳까지 팔을 넘겨요.',
    sources: [arms],
  },
  'world-barrel-spine-corrector-leg-circles': {
    concept: 'support',
    question: '두 다리로 원을 그릴 때 크기는 무엇으로 정하나요?',
    explanation:
      '아크에 골반을 받친 채 다리를 벌리면 양쪽 엉덩이에 걸리는 무게를 비교할 수 있어요. 한쪽 엉덩이가 먼저 들리지 않는 크기로 원을 그려요.',
    anchor: '아크에 댄 골반과 어깨 뒤쪽',
    moving: '양쪽 고관절과 두 다리',
    phases: [
      '강사의 도움을 받아 골반과 어깨를 받치고 두 다리를 모아 들어요.',
      '두 발끝을 양옆으로 열고 멀리 돌리며 다시 모아요.',
      '나란히 모은 두 다리를 위로 되돌려요.',
    ],
    check: '다리가 아래쪽을 지날 때 골반이 아크에서 굴러가는지 확인해요.',
    cue: '골반은 그대로 두고 두 발로 같은 크기의 원을 그려요.',
    sources: [
      opc(
        '스파인 코렉터에서 두 다리로 원 그리기',
        'https://onlinepilatesclasses.com/pilates-exercises/spine-corrector-exercises/spine-corrector-leg-series-circles/',
      ),
    ],
  },
  'world-barrel-spine-corrector-scissors': {
    concept: 'lever',
    question: '가위처럼 다리를 벌릴 때 아래쪽 다리는 어디까지 내리나요?',
    explanation:
      '다리가 수평에 가까워지면 다리 무게가 고관절을 돌리려는 힘이 커져요. 위쪽 다리와 골반을 그대로 유지할 수 있는 곳까지 아래쪽 다리를 뻗어요.',
    anchor: '아크에 닿은 엉치와 양어깨',
    moving: '앞뒤로 교차하는 두 다리',
    phases: [
      '강사의 도움을 받아 엉치와 어깨를 받치고 두 다리를 위로 뻗어요.',
      '한 다리를 멀리 보내며 다른 다리는 몸 쪽으로 당겨요.',
      '두 다리를 나란히 모았다가 방향을 바꿔요.',
    ],
    check: '다리를 멀리 보낼 때 양쪽 골반이 앞뒤로 엇갈리는지 봐요.',
    cue: '골반이 구르기 전까지만 가위처럼 벌려요.',
    sources: [
      opc(
        '스파인 코렉터에서 다리 교차하기',
        'https://onlinepilatesclasses.com/pilates-exercises/spine-corrector-exercises/spine-corrector-leg-series-scissors/',
      ),
      lever,
    ],
  },
  'world-barrel-spine-corrector-bicycle': {
    concept: 'hinge',
    question: '다리를 교대로 뻗을 때 무릎은 언제 접나요?',
    explanation:
      '멀리 뻗은 다리가 돌아올 때 무릎을 접으면 발뒤꿈치가 엉덩이 쪽으로 가까워져요. 반대쪽 다리가 펴지는 동안 이 동작을 이어 가면 발끝이 원을 그려요.',
    anchor: '아크에 받친 골반과 어깨 뒤쪽',
    moving: '번갈아 굽혔다 펴는 고관절과 무릎',
    phases: [
      '강사의 도움을 받아 골반을 받치고 한쪽 무릎만 접어요.',
      '뻗은 발을 멀리 보낸 뒤 무릎을 접으며 다른 다리를 펴요.',
      '같은 길로 한 바퀴를 마치고 무릎을 모아 접어요.',
    ],
    check: '양쪽 무릎이 동시에 접히며 발끝의 원이 끊기는지 살펴요.',
    cue: '한쪽 발이 멀어질 때 다른 무릎은 접어 와요.',
    sources: [
      opc(
        '스파인 코렉터에서 자전거 타기',
        'https://onlinepilatesclasses.com/pilates-exercises/spine-corrector-exercises/spine-corrector-leg-series-bicycle/',
      ),
    ],
  },
  'world-barrel-spine-corrector-helicopter': {
    concept: 'support',
    question: '헬리콥터에서 앞뒤로 벌린 다리는 어떻게 자리를 바꾸나요?',
    explanation:
      '한쪽 다리는 위로, 다른 다리는 멀리 뻗은 채 옆으로 반원을 그려요. 두 다리가 따로 원을 그리는 동작과 달리 반원이 끝나면 처음 위치가 서로 바뀌어요.',
    anchor: '아크에 받친 엉치와 양어깨',
    moving: '반대 방향으로 도는 두 다리',
    phases: [
      '강사와 다리 교차와 원 그리기를 익힌 뒤 두 다리를 앞뒤로 벌려요.',
      '두 발이 양옆을 지나 서로의 시작점에 닿도록 반원을 그려요.',
      '이제 위아래가 바뀐 두 다리를 모아 제자리로 가져와요.',
    ],
    check: '두 발이 옆을 지날 때 골반 한쪽이 들리면 원을 줄여요.',
    cue: '발끝이 반원을 그리며 자리를 바꿔요.',
    sources: [
      opc(
        '스파인 코렉터 헬리콥터',
        'https://onlinepilatesclasses.com/pilates-exercises/spine-corrector-exercises/spine-corrector-leg-series-helicopter/',
      ),
    ],
  },
  'world-barrel-spine-corrector-teaser': {
    concept: 'balance',
    question: '가슴과 다리를 함께 들 때 홈에 앉는 이유가 뭔가요?',
    explanation:
      '홈에 앉으면 몸이 기우는 동안에도 골반이 어디에 닿는지 느낄 수 있어요. 윗몸과 다리를 따로 움직여 보고 같은 자리에 머물 수 있을 때 두 움직임을 연결해요.',
    anchor: '홈에 닿은 골반',
    moving: '가슴과 두 다리',
    phases: [
      '홈에 앉아 강사와 가슴 들기와 다리 들기를 따로 연습해요.',
      '양손을 발 쪽으로 뻗으며 가슴과 두 다리를 함께 들어요.',
      '두 다리를 내리면서 등을 아크에 천천히 기대요.',
    ],
    check: '발끝을 잡으려다 어깨가 앞으로 말리고 엉덩이가 미끄러지는지 봐요.',
    cue: '홈에 앉은 채 가슴과 다리를 함께 들어요.',
    sources: [
      opc(
        '스파인 코렉터의 홈에 앉아 티저',
        'https://onlinepilatesclasses.com/pilates-exercises/spine-corrector-exercises/spine-corrector-teaser-facing-out/',
      ),
    ],
  },
  'world-barrel-spine-corrector-grasshopper': {
    concept: 'support',
    segment: '그래스하퍼에서 뒤꿈치를 벌렸다 모으는 구간',
    question: '다리를 든 채 뒤꿈치를 모을 때 무엇으로 균형을 잡나요?',
    explanation:
      '아크가 몸의 앞쪽을 받치고 두 손이 상체가 기우는 정도를 조절해요. 이 지지를 유지해야 다리가 움직일 때 가슴이 바닥으로 덜 쏠려요.',
    anchor: '바닥을 짚은 두 손과 골반 앞쪽',
    moving: '두 다리와 뒤꿈치',
    phases: [
      '강사와 등을 펴는 준비 동작을 하고 골반을 받쳐 양손을 짚어요.',
      '다리를 길게 들어 두 뒤꿈치를 가볍게 벌렸다 모아요.',
      '가슴이 수평을 유지하도록 두 다리를 낮춰요.',
    ],
    check: '다리를 모을 때 팔꿈치가 갑자기 굽혀져 가슴이 떨어지는지 봐요.',
    cue: '두 손으로 받치고 뒤꿈치를 가볍게 모아요.',
    sources: [
      opc(
        '스파인 코렉터 그래스하퍼',
        'https://onlinepilatesclasses.com/pilates-exercises/spine-corrector-exercises/spine-corrector-grasshopper/',
      ),
    ],
  },
  'world-barrel-barrel-shortbox-around-world': {
    concept: 'articulation',
    question: '어라운드 더 월드에서 옆으로 기울인 뒤 등을 어떻게 이어서 움직이나요?',
    explanation:
      '앉은 자리를 기준으로 한쪽 옆구리에서 등 가운데로 무게를 옮겨요. 등을 둥글게 유지한 채로 반대편까지 이어 가면 뒤로 기울 때 움직임이 덜 끊겨요.',
    anchor: '가로대에 건 두 발과 앉은 자리',
    moving: '등과 양옆 갈비뼈',
    phases: [
      '강사와 발 고정을 확인하고 앉아서 등을 말아 보는 연습을 해요.',
      '한쪽 옆으로 기울여 등을 둥글게 말며 뒤를 지나가요.',
      '반대쪽 옆구리를 거쳐 정수리를 위로 올려요.',
    ],
    check: '양손으로만 원을 그리고 가슴은 뒤에 남는지 살펴요.',
    cue: '옆구리에서 등으로 천천히 원을 이어요.',
    sources: [curl, movement],
  },
  'world-barrel-barrel-layback-stretch': {
    concept: 'articulation',
    question: '바렐에 등을 내려놓을 때 왜 처음부터 양팔을 펼치지 않나요?',
    explanation:
      '팔을 가까이 두면 등 어느 부분이 먼저 바렐에 닿는지 살피기 쉬워요. 등을 받친 뒤에는 두 팔을 벌릴 때 아래쪽 갈비뼈가 들리는지 봐요.',
    anchor: '가로대에 건 발과 골반',
    moving: '등과 양팔',
    phases: [
      '강사와 발의 지지를 확인하고 등을 살짝 둥글게 말아요.',
      '골반 가까운 쪽부터 등을 기대며 팔을 양옆으로 열어요.',
      '양팔을 앞에 모으고 등을 차례로 떼며 돌아와요.',
    ],
    check: '팔을 벌리는 순간 바렐에 닿아 있던 등이 떨어지지 않는지 봐요.',
    cue: '등이 먼저 닿고 팔은 나중에 열어요.',
    sources: [curl, ribCage],
  },
  'world-barrel-barrel-prone-swan-prep': {
    concept: 'extension',
    question: '엎드려서 가슴을 조금만 드는데도 턱이 들리면 어떻게 하나요?',
    explanation:
      '윗등이 펴지는 만큼 머리가 따라가면 뒤통수에서 등까지 긴 선이 이어져요. 눈앞의 벽을 먼저 보려 하면 목부터 뒤로 젖혀지기 쉬워요.',
    anchor: '아래 가로대를 딛는 두 발과 골반 앞면',
    moving: '윗등과 가슴',
    phases: [
      '강사와 발을 받칠 곳을 확인하고 바렐 위에 배와 골반을 대요.',
      '두 발로 가로대를 밀며 가슴을 앞쪽으로 조금 들어요.',
      '시선을 천천히 내리며 가슴을 바렐 쪽으로 되돌려요.',
    ],
    check: '가슴보다 턱이 먼저 들리면 시선을 가까운 바닥으로 옮겨요.',
    cue: '뒷목은 길게 두고 윗등만 조금 펴요.',
    sources: [neck],
  },
  'world-barrel-barrel-prone-leg-beats': {
    concept: 'support',
    question: '엎드려 두 다리를 들어 올린 뒤 뒤꿈치를 모으는 이유는 뭔가요?',
    explanation:
      '다리를 뒤로 드는 것과 두 다리를 안쪽으로 모으는 것은 고관절이 움직이는 방향이 달라요. 골반을 받쳐 두고 두 동작을 나누면 뒤꿈치를 모을 때 다리 높이가 달라지는지 알 수 있어요.',
    anchor: '가로대를 잡은 손과 바렐에 닿은 골반',
    moving: '두 다리와 뒤꿈치',
    phases: [
      '강사와 손을 걸 위치를 확인하고 골반 앞을 바렐에 올려요.',
      '다리를 뒤로 길게 들어 높이를 유지하며 두 뒤꿈치를 모아요.',
      '뒤꿈치를 살짝 벌리고 두 다리를 함께 내려요.',
    ],
    check: '발끝만 바깥으로 돌려 뒤꿈치를 맞대지 않는지 살펴요.',
    cue: '다리 높이는 그대로 두고 뒤꿈치를 모아요.',
    sources: [movement],
  },
  'world-barrel-barrel-side-leg-lift': {
    concept: 'side-bend',
    question: '옆으로 누워 다리를 들 때 위쪽 옆구리는 왜 짧아질까요?',
    explanation:
      '다리를 드는 동안 같은 쪽 골반까지 따라 올라오면 갈비뼈와 골반 사이가 좁아져요. 골반 옆면을 곡면에 두고 위쪽 다리만 움직여 보세요.',
    anchor: '골반 옆면과 가로대를 잡은 아래쪽 손',
    moving: '위쪽 다리',
    phases: [
      '강사의 도움을 받아 옆으로 누워 아래쪽 손으로 가로대를 잡아요.',
      '위쪽 옆구리 길이를 유지하며 위 다리를 조금 들어요.',
      '다리가 앞뒤로 흔들리지 않게 같은 길로 내려요.',
    ],
    check: '다리보다 골반이 먼저 올라가는지 정면에서 확인해요.',
    cue: '골반을 받쳐 두고 위쪽 다리만 길게 들어요.',
    sources: [movement, pelvis],
  },
  'world-barrel-barrel-teaser': {
    concept: 'balance',
    question: '높은 바렐에서 티저를 할 때 양팔을 앞으로 보내는 이유가 뭔가요?',
    explanation:
      '몸통이 뒤로 기울 때 팔을 앞쪽으로 보내면 몸 전체의 무게중심도 달라져요. 앉은 자리가 밀리지 않도록 가슴과 다리를 드는 폭을 맞춰요.',
    anchor: '바렐에 닿은 엉덩이',
    moving: '가슴과 두 다리',
    phases: [
      '강사의 도움을 받아 낮은 곳에서 티저를 연습한 뒤 바렐에 앉아요.',
      '양팔을 앞쪽으로 뻗으며 가슴과 두 다리를 함께 들어요.',
      '강사가 몸을 받쳐 주는 동안 가슴과 다리를 천천히 낮춰요.',
    ],
    check: '엉덩이가 곡면에서 밀리면 스스로 균형을 잡으려 하지 말고 도움을 받아 내려와요.',
    cue: '앉은 자리를 지키며 손끝과 발끝을 앞쪽으로 보내요.',
    sources: [balance],
  },
  'world-barrel-barrel-corkscrew': {
    concept: 'lever',
    question: '코크스크류에서 두 다리로 그리는 원이 커지면 왜 버티기 힘든가요?',
    explanation:
      '다리가 수직에서 멀어질수록 다리의 무게가 고관절을 돌리려는 힘도 커져요. 원이 아래쪽을 지날 때 등과 양손에 실리는 무게를 살펴보세요.',
    anchor: '가로대를 잡은 두 손과 바렐에 댄 등',
    moving: '모아서 돌리는 양다리',
    phases: [
      '강사의 도움을 받아 등을 받치고 두 손으로 가로대를 잡아 작은 원부터 연습해요.',
      '두 다리를 모은 채 위에서 한쪽 옆으로 작은 원을 시작해요.',
      '반대쪽을 지나 두 발을 골반 위로 되돌려요.',
    ],
    check: '아래쪽에서 다리가 갑자기 떨어지거나 손의 지지가 약해지면 강사의 도움을 받아 멈춰요.',
    cue: '두 발을 모아 천천히 작은 원을 그려요.',
    sources: [lever],
  },
  'world-barrel-spine-corrector-chest-lift': {
    concept: 'flexion',
    question: '머리를 손으로 받쳤을 때 가슴은 어떻게 들어 올리나요?',
    explanation:
      '턱만 당기면 고개는 숙여져도 윗등이 아크에 남아 있어요. 손에 머리 무게를 맡기고 아래쪽 갈비뼈를 골반 쪽으로 가까이 가져오면 등이 둥글어져요.',
    anchor: '홈에 앉은 골반과 바닥의 두 발',
    moving: '윗등과 갈비뼈',
    phases: [
      '홈에 앉아 등을 기대고 두 손으로 뒤통수를 받쳐요.',
      '고개를 살짝 끄덕이고 윗등을 둥글게 말아 올려요.',
      '머리를 받친 채 윗등부터 아크에 다시 기대요.',
    ],
    check: '팔꿈치를 닫으면서 손으로 머리를 당기고 있지 않은지 확인해요.',
    cue: '머리는 손에 맡기고 등부터 말아 볼게요.',
    sources: [neck, ribCage],
  },
  'world-barrel-spine-corrector-side-situp': {
    concept: 'side-bend',
    question: '옆으로 윗몸을 들 때 두 손을 앞에 뻗으면 무엇이 보이나요?',
    explanation:
      '앞으로 뻗은 두 손은 가슴이 향하는 쪽을 보여 줘요. 발과 골반을 지지한 채 윗몸을 들면 위쪽 갈비뼈와 골반 사이가 가까워져요.',
    anchor: '홈에 댄 골반 옆과 바닥을 딛는 발날',
    moving: '옆으로 드는 윗몸',
    phases: [
      '강사의 도움을 받아 홈에 옆으로 기대고 두 팔을 앞으로 뻗어요.',
      '손끝이 앞을 향한 채 위쪽 옆구리를 좁혀 가슴을 들어요.',
      '가슴이 앞뒤로 돌아가지 않도록 옆구리를 천천히 내려요.',
    ],
    check: '손끝이 바닥 쪽으로 돌면서 몸통도 함께 돌아가는지 봐요.',
    cue: '두 손은 앞을 향하고 옆구리로 일어나요.',
    sources: [movement],
  },
  'world-barrel-spine-corrector-swan': {
    concept: 'extension',
    question: '스파인 코렉터에서 스완을 할 때 손으로 얼마나 밀어야 하나요?',
    explanation:
      '두 손은 가슴이 앞으로 움직일 수 있도록 바닥을 받쳐 줘요. 팔을 먼저 다 펴 버리면 윗등의 움직임을 살피기 어려워요.',
    anchor: '바닥에 댄 손과 아크에 닿은 골반',
    moving: '가슴과 윗등',
    phases: [
      '강사와 몸을 받칠 위치를 확인하고 엎드려 손바닥을 짚어요.',
      '손바닥에 힘을 조금 실어 가슴을 앞으로 길게 들어요.',
      '팔꿈치를 부드럽게 굽히며 윗등을 내려요.',
    ],
    check: '가슴을 들수록 양쪽 어깨가 귀 가까이 올라가는지 봐요.',
    cue: '손으로 바닥을 받치고 가슴은 앞쪽으로 보내요.',
    sources: [neck, shoulder],
  },
  'world-barrel-spine-corrector-mermaid': {
    concept: 'side-bend',
    question: '머메이드에서 손을 짚었는데 왜 엉덩이 한쪽이 뜨나요?',
    explanation:
      '팔을 멀리 보내면서 몸 전체가 짚은 손 쪽으로 쏠릴 수 있어요. 반대편 엉덩이에 무게를 남기면 옆구리가 늘어나는 정도를 느끼기 쉬워요.',
    anchor: '홈에 닿은 엉덩이와 아크를 짚은 손',
    moving: '반대쪽 팔과 옆구리',
    phases: [
      '홈에 편히 앉아 아크에 한 손을 짚어요.',
      '반대쪽 팔을 귀 옆으로 들어 아크를 따라 몸을 기울여요.',
      '짚은 손으로 아크를 살짝 누르며 몸을 세워요.',
    ],
    check: '위쪽 어깨가 앞쪽으로 돌아가면 올린 손을 조금 가까이 가져와요.',
    cue: '한 손으로 짚고 반대쪽 엉덩이는 무겁게 두세요.',
    sources: [movement, balance],
  },
  'world-barrel-arc-barrel-hundred': {
    concept: 'breath',
    question: '아크에 기댄 헌드레드에서 팔을 흔들면 숨도 짧게 쉬어야 하나요?',
    explanation:
      '팔은 짧게 위아래로 움직이지만 한 번의 들숨과 날숨은 여러 번의 팔 동작에 걸쳐 이어질 수 있어요. 등으로 아크를 느끼며 팔과 호흡의 리듬을 따로 살펴요.',
    anchor: '아크에 닿은 윗등과 골반',
    moving: '두 팔과 갈비뼈',
    phases: [
      '등을 받치고 허리가 들리지 않는 높이로 양다리를 뻗어요.',
      '양팔을 작게 위아래로 움직이며 숨을 길게 이어 가요.',
      '팔을 멈춘 뒤 무릎을 접어 한 발씩 내려요.',
    ],
    check: '팔을 흔들 때마다 턱이 들썩이거나 숨이 자주 끊기는지 봐요.',
    cue: '팔은 짧게 움직이고 숨은 길게 이어 가요.',
    sources: [breathing],
  },
  'world-barrel-arc-barrel-thoracic-extension': {
    concept: 'extension',
    question: '아크 위로 팔이 넘어갈 때 윗등과 허리는 어떻게 구분해 보나요?',
    explanation:
      '윗등은 아크를 따라 펴지고 골반은 처음 닿은 곳에 머물러요. 아래쪽 갈비뼈가 들리며 허리 아래 공간만 커지는지 손의 위치와 함께 살펴보세요.',
    anchor: '골반과 바닥의 양발',
    moving: '윗등과 양팔',
    phases: [
      '강사와 윗등을 받칠 곳을 정하고 팔을 가슴 위에 들어요.',
      '팔을 귀 쪽으로 보내며 윗등을 아크에 조금 더 기대요.',
      '팔을 가슴 위로 가져오며 윗등의 각도를 줄여요.',
    ],
    check: '등이 닿기 전에 허리가 먼저 꺾이면 팔이 넘어가는 폭을 줄여요.',
    cue: '발과 골반을 두고 윗등으로 아크에 기대요.',
    sources: [ribCage, arms],
  },
  'world-barrel-barrel-standing-rolldown': {
    concept: 'articulation',
    question: '서서 롤다운을 시작할 때 왜 손부터 바렐로 내밀지 않나요?',
    explanation:
      '손을 먼저 보내면 상체가 통째로 기울 수 있어요. 고개를 살짝 숙인 다음 등을 차례로 말면 어느 지점에서 손이 바렐에 닿는지 느껴져요.',
    anchor: '바닥에 닿은 두 발',
    moving: '목과 윗등부터 이어지는 등',
    phases: [
      '바렐 앞에 두 발을 고르게 딛고 무릎을 편안히 둬요.',
      '고개를 작게 끄덕이고 등을 말아 양손을 곡면에 얹어요.',
      '발바닥으로 바닥을 밀며 골반 가까운 쪽부터 몸을 세워요.',
    ],
    check: '손이 멀어질 때 뒤꿈치가 뜨면 강사와 바렐까지의 거리를 다시 맞춰요.',
    cue: '고개부터 말고 손은 바렐에 가볍게 얹어요.',
    sources: [curl, neck],
  },
  'world-barrel-barrel-chest-opener-kneeling': {
    concept: 'hinge',
    question: '무릎을 꿇고 바렐을 짚을 때 엉덩이는 어느 쪽으로 움직이나요?',
    explanation:
      '두 손을 바렐에 둔 채 엉덩이를 뒤로 보내면 몸통과 허벅지가 가까워져요. 이때 가슴과 손 사이가 길어지면서 등 위쪽이 펴져요.',
    anchor: '바닥의 양 무릎과 바렐에 댄 두 손',
    moving: '골반과 윗등',
    phases: [
      '바렐 앞에서 무릎을 꿇고 손이 미끄러지지 않는지 확인해요.',
      '엉덩이를 뒤꿈치 쪽으로 보내고 가슴을 조금 낮춰요.',
      '두 손은 같은 자리에 두고 골반을 무릎 쪽으로 되돌려요.',
    ],
    check: '가슴을 바닥으로 누르며 허리만 깊게 접히지 않게 해요.',
    cue: '손은 바렐에 두고 엉덩이를 뒤로 보내요.',
    sources: [ribCage, movement],
  },
  'world-barrel-barrel-side-leg-circles': {
    concept: 'support',
    question: '옆으로 누워 다리로 원을 그릴 때 골반도 따라 돌면 어떻게 하나요?',
    explanation:
      '다리가 앞과 뒤를 지날 때마다 골반까지 구르면 허벅지가 움직이는 범위를 보기 어려워요. 아래쪽 골반이 바렐에 고르게 닿을 때까지 원을 줄여요.',
    anchor: '가로대를 잡은 양손과 아래쪽 골반',
    moving: '원으로 움직이는 위쪽 다리',
    phases: [
      '강사와 옆으로 누울 자리를 잡고 두 손으로 가로대를 잡아요.',
      '위 다리를 길게 뻗고 발끝으로 작은 원을 그려요.',
      '처음 위치에서 잠깐 멈추고 반대 방향으로 돌아요.',
    ],
    check: '원이 뒤쪽을 지날 때 가슴까지 천장 쪽으로 열리는지 확인해요.',
    cue: '골반은 바렐에 남기고 발끝으로만 원을 그려요.',
    sources: [movement, pelvis],
  },
  'world-barrel-barrel-glute-kickback': {
    concept: 'support',
    question: '몸을 바렐에 기댄 채로 뒤쪽 다리를 들면 어디를 확인하나요?',
    explanation:
      '발이 뒤로 갈 때 골반까지 돌아가면 몸의 앞쪽이 바렐을 누르는 느낌도 달라져요. 두 손으로 받친 채 골반을 나란히 두고 고관절을 펴 보세요.',
    anchor: '바닥의 한 발과 바렐에 기댄 몸통',
    moving: '뒤쪽 다리의 고관절',
    phases: [
      '두 손으로 바렐을 짚고 앞쪽 골반과 몸통을 기대요.',
      '한쪽 무릎을 편하게 두고 반대편 뒤꿈치를 뒤로 길게 들어요.',
      '발끝이 바닥에 닿을 때까지 같은 길로 내려요.',
    ],
    check: '다리를 올릴 때 같은 쪽 골반이 바렐에서 떨어지는지 봐요.',
    cue: '바렐에 기댄 채 뒤꿈치를 뒤로 길게 보내요.',
    sources: [floorSupport, pelvis],
  },
  'world-barrel-barrel-layout-extension': {
    concept: 'lever',
    question: '레이아웃에서 팔을 머리 위로 뻗은 채 뒤로 기울이면 왜 더 무겁게 느껴지나요?',
    explanation:
      '상체를 뒤로 기울일 때 뻗은 팔의 무게가 골반에서 수평으로 더 멀어져요. 무게가 같아도 몸을 뒤로 돌리려는 힘이 커져요.',
    anchor: '가로대에 건 발목과 바렐에 닿은 골반',
    moving: '한 줄로 기우는 팔과 몸통',
    phases: [
      '강사와 짧게 기울이는 준비 동작을 익히고 발목 고정을 확인해요.',
      '양팔을 길게 뻗어 팔부터 골반까지 한 줄로 조금 기울여요.',
      '양발의 지지를 유지한 채 가슴과 양팔이 함께 돌아와요.',
    ],
    check: '갈비뼈가 먼저 튀어나오거나 양발의 지지가 달라지면 즉시 강사의 도움을 받아 돌아와요.',
    cue: '팔과 가슴을 한 줄로 두고 조금만 기울여요.',
    sources: [lever],
  },
  'world-barrel-barrel-swan-arms-overhead': {
    concept: 'lever',
    segment: '스완에서 팔을 양옆에서 귀 쪽으로 뻗는 구간',
    question: '스완에서 팔을 옆으로 벌릴 때와 귀 옆으로 뻗을 때 어떤 차이가 있나요?',
    explanation:
      '두 팔을 앞쪽으로 뻗으면 팔의 무게가 골반에서 수평으로 더 멀어져요. 가슴 높이를 그대로 유지하려면 몸통을 지탱하는 힘도 달라져요.',
    anchor: '가로대를 딛는 두 발과 골반 앞쪽',
    moving: '두 팔과 날개뼈',
    phases: [
      '강사와 스완 준비 동작을 익히고 발과 골반의 지지를 확인해요.',
      '가슴을 들어 양옆으로 벌린 두 팔을 귀 쪽으로 길게 뻗어요.',
      '팔을 다시 옆으로 보내며 가슴 높이를 낮춰요.',
    ],
    check: '손을 앞으로 보낼 때 턱이 들리고 가슴이 아래로 떨어지는지 살펴요.',
    cue: '가슴 높이를 지키며 양손을 길게 뻗어요.',
    sources: [lever, shoulder],
  },
  'world-barrel-fusion-barre-barrel-attitude-pulse': {
    concept: 'support',
    question: '무릎을 접고 뒤꿈치를 들 때 다리가 바깥으로 열려도 되나요?',
    explanation:
      '허벅지를 바깥으로 조금 돌리는 동작과 골반이 옆으로 구르는 동작은 달라요. 골반이 바렐에 닿은 채로 뒤꿈치를 움직이면 둘을 구분하기 쉬워요.',
    anchor: '바닥을 딛는 한 발과 바렐에 기댄 골반',
    moving: '굽힌 다리의 고관절과 뒤꿈치',
    phases: [
      '강사의 도움을 받아 바렐에 기대고 뒤쪽 무릎을 굽혀 살짝 열어요.',
      '골반 앞을 대고 뒤꿈치를 위로 조금 들어요.',
      '무릎 각도를 유지하며 뒤꿈치를 처음 높이로 내려요.',
    ],
    check: '뒤꿈치를 들 때 골반 한쪽이 먼저 뜨면 움직임을 작게 해요.',
    cue: '무릎을 접은 채 뒤꿈치만 조금 들어요.',
    sources: [movement, pelvis],
  },
  'world-barrel-fusion-athletic-barrel-bulgarian-squat': {
    concept: 'support',
    question: '뒷발을 올린 스플릿 스쿼트에서는 어느 발로 일어나나요?',
    explanation:
      '뒷발을 높인 스플릿 스쿼트 연구에서는 앞발이 위로 미는 힘의 대부분을 냈어요. 바렐에 뒷발을 받쳤을 때도 앞발 전체가 바닥에 닿아 있는지 먼저 확인해요.',
    anchor: '바닥의 앞발과 곡면에 얹은 뒷발등',
    moving: '앞 무릎과 고관절',
    phases: [
      '강사와 균형을 잡은 뒤 뒷발등을 바렐의 낮은 쪽에 얹어요.',
      '앞 무릎과 발끝의 방향을 맞추며 엉덩이를 뒤로 조금 낮춰요.',
      '앞발로 바닥을 고르게 밀며 일어나요.',
    ],
    check: '뒷발등이 미끄러지거나 앞발 뒤꿈치가 들리면 강사와 위치를 다시 잡아요.',
    cue: '앞발 전체로 바닥을 밀며 일어나요.',
    sources: [splitSquat],
  },
  'world-barrel-fusion-mobility-barrel-pigeon-release': {
    concept: 'hinge',
    question: '정강이를 바렐에 올리고 가슴을 앞으로 보낼 때 어디를 접나요?',
    explanation:
      '등을 둥글게 굽히는 것과 골반에서 상체를 앞으로 기울이는 것은 달라요. 두 손으로 몸을 받치고 고관절을 조금씩 접으면서 엉덩이 쪽 느낌을 살펴요.',
    anchor: '바닥의 발과 곡면에 얹은 정강이',
    moving: '고관절을 중심으로 기우는 상체',
    phases: [
      '강사와 받칠 높이를 맞추고 정강이를 편안히 올려 양손을 짚어요.',
      '양쪽 골반 높이를 맞춰 가슴을 앞으로 조금 보내요.',
      '두 손으로 바렐을 짚으며 상체를 세워요.',
    ],
    check: '정강이를 억지로 누르거나 무릎이 불편하면 멈추고 내려와요.',
    cue: '정강이는 편히 두고 골반에서 조금 접어요.',
    sources: [hipStretch, movement],
  },
} as const satisfies Readonly<Record<string, MovementLesson>>;
