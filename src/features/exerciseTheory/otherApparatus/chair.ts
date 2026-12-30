import type { MovementLesson } from '../types';
import { equipmentReferences as ref } from './sources';

export const chair = {
  'world-chair-chair-crossover-step-up': {
    concept: 'balance',
    segment: '강사 시범 · 교차한 발로 좌판 딛기',
    question: '두 발을 교차하면 어느 무릎을 먼저 살필까요?',
    explanation:
      '페달과 좌판의 높이가 다르고 한 발이 다른 발 앞을 가로질러요. 좌판 위 발끝과 무릎이 같은 쪽을 보면 옆으로 쏠리지 않고 위로 일어나는 길을 찾기 쉬워요.',
    anchor: '좌판에 교차해 올린 바깥 발과 페달의 반대 발',
    moving: '위아래로 오가는 골반과 페달',
    phases: [
      '강사와 손잡이와 페달을 확인하고 옆으로 올라서기를 먼저 연습해요',
      '시범에서 바깥 발을 좌판에 교차해 놓고 그 발로 일어나는 걸 봐요',
      '좌판 위 무릎을 천천히 접어 페달과 함께 내려와요',
    ],
    check: '지지 무릎이 안으로 돌아가면 교차를 풀고 멈춰요',
    cue: '교차한 발끝과 무릎을 같은 쪽에 두고 올라와요',
    sources: [ref.stability, ref.chairSpring],
  },
  'world-chair-chair-prone-hamstring-curl': {
    concept: 'support',
    segment: '강사 시범 · 엎드려 무릎을 굽히는 방향',
    question: '뒤꿈치를 당길 때 허리가 먼저 꺾이지 않으려면 무엇을 볼까요?',
    explanation:
      '엎드린 채 골반 앞이 들리면 무릎을 덜 굽혀도 뒤꿈치가 엉덩이 쪽으로 가까워져 보여요. 골반이 받침에 닿아 있는지 먼저 보고 무릎에서 접히는 만큼만 살펴요.',
    anchor: '엎드린 몸을 받치는 면과 골반 앞쪽',
    moving: '무릎이 굽으며 엉덩이에 가까워지는 뒤꿈치',
    phases: [
      '강사가 해당 모델의 페달 구조와 발 지지 방법을 확인해요',
      '시범에서 허벅지를 받친 채 뒤꿈치가 엉덩이 쪽으로 오는 걸 봐요',
      '골반은 그대로 두고 무릎이 천천히 펴지는 길을 봐요',
    ],
    check: '페달 아래로 발을 직접 끼우지 않아요',
    cue: '골반은 받침에 두고 뒤꿈치가 그리는 길을 봐요',
    sources: [ref.pelvis, ref.chairSpring],
  },
  'world-chair-chair-tendon-stretch': {
    concept: 'support',
    segment: '강사 시범 · 체어를 등지고 엉덩이 들기',
    question: '팔로 좌판을 누르면 페달은 왜 따라 올라올까요?',
    explanation:
      '양손이 무게를 더 받으면 발이 페달을 누르는 힘은 줄어들어요. 스프링이 페달을 위로 당기는 동안 발 앞쪽으로 계속 닿아 있어야 올라가는 속도를 조절할 수 있어요.',
    anchor: '좌판 앞을 뒤로 짚은 양손과 페달 위 두 발 앞쪽',
    moving: '위로 올라가는 엉덩이와 뒤따르는 페달',
    phases: [
      '강사와 손발 위치와 스프링을 확인하고 두 팔로 버티기를 익혀요',
      '시범에서 체어를 등지고 좌판을 눌러 두 다리를 편 채 엉덩이를 들어요',
      '발을 페달에 댄 채 골반과 페달을 함께 천천히 내려요',
    ],
    check: '손목이 아프거나 발이 뜨면 강사와 멈춰요',
    cue: '손은 좌판을 밀고 발은 페달을 따라가요',
    sources: [ref.tendon, ref.chairSpring],
  },
  'world-chair-chair-reverse-swan': {
    concept: 'extension',
    question: '뒤의 페달을 누를 때 가슴은 어느 쪽으로 열까요?',
    explanation:
      '손이 아래로 가는 만큼 머리부터 뒤로 젖히면 윗등은 거의 움직이지 않아요. 두 엉덩이를 좌판에 두고 가슴뼈를 사선 위로 보내면 목과 윗등을 길게 이을 수 있어요.',
    anchor: '좌판 앞에 닿은 양쪽 엉덩이와 뒤쪽 페달을 짚은 손',
    moving: '낮아지는 페달과 사선 위로 드는 가슴',
    phases: [
      '강사와 페달을 확인하고 등을 펴는 연습 뒤 페달을 등지고 앉아요',
      '뒤로 짚은 두 손으로 페달을 조금 누르며 가슴을 비스듬히 들어요',
      '올라오는 페달을 양손으로 받아 골반 위로 가슴을 되돌려요',
    ],
    check: '어깨 앞이 당기면 페달을 더 내리지 않아요',
    cue: '페달은 아래로, 가슴뼈는 비스듬히 위로',
    sources: [ref.teaserSeat, ref.scapula, ref.chairSpring],
  },
  'world-chair-chair-standing-mermaid': {
    concept: 'side-bend',
    question: '페달을 더 누르지 않아도 옆구리를 길게 늘일 수 있나요?',
    explanation:
      '골반을 옆으로 밀면 손은 내려가지만 두 발에 실린 무게가 달라져요. 양발이 바닥에 고르게 닿은 채로 윗팔을 머리 너머로 뻗어 옆구리의 길이를 느껴요.',
    anchor: '바닥을 딛는 양발과 페달에 얹은 안쪽 손',
    moving: '아래로 움직이는 페달과 옆으로 뻗는 바깥 팔',
    phases: [
      '체어 옆에 서서 가까운 손을 페달에, 반대 팔을 귀 옆에 둬요',
      '양발을 그대로 두고 페달을 누르며 체어 쪽으로 기울여요',
      '손이 페달에서 뜨지 않게 따라오며 몸을 세워요',
    ],
    check: '바깥 발이 들리기 전에 페달 누르기를 멈춰요',
    cue: '두 발은 바닥에, 윗팔은 머리 너머로 뻗어요',
    sources: [ref.sideReach, ref.chairSpring],
  },
  'world-chair-chair-frog-facing-front': {
    concept: 'support',
    question: '낮게 앉은 모양을 유지하면서 어떻게 위아래로 움직일까요?',
    explanation:
      '무릎을 펴 일어나면 페달만 아래에 남기 쉬워요. 뒤꿈치를 모으고 팔꿈치를 펴면 좌판이 손을 받쳐 몸과 페달이 함께 올라와요.',
    anchor: '마주 본 좌판 양 모서리의 두 손과 페달의 양발 앞쪽',
    moving: '펴고 접는 팔꿈치와 몸을 따라가는 페달',
    phases: [
      '강사와 손발 위치와 스프링을 확인하고 체어를 보며 무릎을 벌려 낮게 앉아요',
      '양손으로 좌판을 눌러 팔꿈치를 펴며 몸과 페달을 함께 올려요',
      '뒤꿈치에 주저앉지 않도록 팔꿈치를 조금씩 굽혀 내려와요',
    ],
    check: '어깨가 귀로 올라가면 더 높이 들지 않아요',
    cue: '무릎 모양은 그대로 두고 팔꿈치로 높이를 바꿔요',
    sources: [ref.frogIn, ref.chairSpring],
  },
  'world-chair-chair-standing-pike-one-arm': {
    concept: 'balance',
    segment: '강사 시범 · 한 손 지지에서 골반 들어 올리기',
    question: '한 손만 짚으면 왜 엉덩이가 한쪽으로 움직일까요?',
    explanation:
      '좌판을 짚는 손이 하나로 줄면 몸을 앞에서 받치는 폭도 좁아져요. 두 발이 페달을 고르게 딛는지 보면 골반이 지지 손 쪽으로 몰리는 순간을 찾기 쉬워요.',
    anchor: '좌판 가운데의 한 손과 페달 위 양발 앞쪽',
    moving: '옆으로 뻗는 자유로운 팔과 위로 드는 골반',
    phases: [
      '강사와 페달을 확인하고 양손으로 파이크를 먼저 익혀요',
      '시범에서 한 손이 좌판을 밀며 골반과 페달이 함께 올라와요',
      '두 발이 페달에 닿은 채 엉덩이를 천천히 내리는 걸 봐요',
    ],
    check: '혼자 손을 떼거나 어깨로 버티지 않아요',
    cue: '골반은 위로, 두 발은 나란히 페달을 받아요',
    sources: [ref.stability, ref.chairSpring],
  },
  'world-chair-chair-star': {
    concept: 'balance',
    segment: '강사 시범 · 한 손과 한 발로 옆선 받치기',
    question: '위쪽 다리를 올릴 때 페달도 높이 들어야 하나요?',
    explanation:
      '페달은 아래 발이 누르는 힘에 따라 움직여요. 페달 높이보다 좌판을 짚은 손과 아래 발 사이에서 옆구리가 길게 이어지는지 먼저 봐요.',
    anchor: '좌판의 아래 손과 페달의 아래 발',
    moving: '위로 펴는 팔과 옆으로 뻗는 위쪽 다리',
    phases: [
      '강사와 페달과 좌판을 확인하고 두 발로 옆 버티기를 먼저 익혀요',
      '시범에서 좌판을 밀어 위쪽 팔을 펴고 다리를 옆으로 뻗어요',
      '팔다리를 거두며 발이 페달을 끝까지 받치는지 봐요',
    ],
    check: '아래 어깨가 내려앉으면 한 발로 버티지 않아요',
    cue: '아래 손과 발 사이를 길게 두고 위를 펼쳐요',
    sources: [ref.chairStar, ref.chairSpring],
  },
  'world-chair-chair-hamstring-stretch-2': {
    concept: 'hinge',
    question: '뒤꿈치를 좌판에 올린 채 손은 왜 페달에 둘까요?',
    explanation:
      '한 발은 바닥에 있고 한 발은 높이 있어 앞으로 숙일수록 골반이 한쪽으로 돌아가기 쉬워요. 양손이 페달을 나란히 움직이는 범위에서 고관절을 접어 보세요.',
    anchor: '바닥의 한 발과 좌판 위 반대쪽 뒤꿈치',
    moving: '페달을 누르는 두 손과 앞으로 기울어지는 몸통',
    phases: [
      '강사와 페달 높이를 확인하고 한쪽 뒤꿈치를 좌판에 올려요',
      '등을 길게 두고 양손으로 페달을 조금 눌러요',
      '무릎을 편하게 두고 페달을 천천히 받아 다시 몸을 세워요',
    ],
    check: '두 손이 닿지 않으면 무리해서 숙이지 않아요',
    cue: '뒤꿈치는 좌판에 두고 양손은 페달을 나란히',
    sources: [ref.hinge, ref.chairSpring],
  },
  'world-chair-chair-reverse-pike': {
    concept: 'lever',
    segment: '앉아서 무릎을 접었다 펴는 구간',
    question: '다리를 펼 때 가슴이 뒤로 넘어가는 이유는 뭘까요?',
    explanation:
      '무릎을 펴면 다리 무게가 골반에서 더 멀리 걸려요. 손은 페달을 가볍게 받치고 가슴이 그대로 머물 수 있는 길이까지만 발을 보내요.',
    anchor: '좌판 앞쪽에 닿은 골반과 페달을 짚은 손',
    moving: '나란히 사선으로 뻗었다 접는 두 다리',
    phases: [
      '강사와 좌판과 페달 위치를 확인하고 무릎을 접은 채 균형을 익혀요',
      '손으로 페달을 받치며 가슴을 세우고 두 발을 사선 위로 뻗어요',
      '페달이 튀지 않게 받치며 무릎을 다시 몸 쪽으로 접어요',
    ],
    check: '허리가 무너지기 전 발을 가까이 가져와요',
    cue: '가슴 높이를 지킬 수 있는 만큼만 발을 뻗어요',
    sources: [ref.teaserSeat, ref.chairSpring],
  },
  'world-chair-chair-side-pullup-twist': {
    concept: 'rotation',
    segment: '강사 시범 · 어깨와 골반이 다른 방향을 보는 자세',
    question: '발이 비스듬하면 어깨도 같은 방향으로 틀까요?',
    explanation:
      '두 발은 비스듬히 놓여도 좌판 양옆을 짚은 손은 나란히 있어요. 두 손을 기준으로 어깨를 보며 골반만 비스듬한지, 몸 전체가 돌아가는지 살펴요.',
    anchor: '좌판 양옆의 두 손과 페달에 사선으로 둔 양발',
    moving: '사선 방향을 유지하며 높아지는 골반과 페달',
    phases: [
      '강사와 페달을 확인하고 양발로 정면 풀업부터 연습해요',
      '시범에서 두 손을 고르게 눌러 골반이 사선인 채로 올라와요',
      '페달을 두 발로 받으며 어깨가 돌아가기 전까지 낮춰요',
    ],
    check: '손목이 아프거나 발이 미끄러지면 멈춰요',
    cue: '발은 사선으로 두고 어깨는 두 손을 향해요',
    sources: [ref.sidePull, ref.chairSpring],
  },
  'world-chair-chair-frog-facing-back': {
    concept: 'support',
    question: '체어를 등졌을 때 팔꿈치를 굽히면 엉덩이는 어디로 가나요?',
    explanation:
      '팔꿈치를 굽히면 엉덩이가 좌판 앞을 따라 내려와요. 뒤꿈치에 체중을 다 싣지 않고 다리 모양을 유지해야 양손으로 다시 밀 때 페달도 같이 올라와요.',
    anchor: '좌판 앞 모서리를 뒤로 짚은 양손과 페달 위 두 발 앞쪽',
    moving: '접히고 펴지는 팔과 좌판 앞을 오가는 엉덩이',
    phases: [
      '강사와 페달을 확인하고 좌판 앞에 앉아 두 손을 짚고 뒤꿈치를 모아요',
      '무릎을 벌려 좌판 앞에서 낮게 앉은 뒤 팔을 펴며 몸과 페달을 들어요',
      '뒤꿈치를 모은 채 팔꿈치를 조금씩 접어 내려와요',
    ],
    check: '어깨 앞이 불편하면 더 낮추지 않아요',
    cue: '엉덩이는 좌판 앞에서, 뒤꿈치는 서로 가까이',
    sources: [ref.frogOut, ref.chairSpring],
  },
} satisfies Readonly<Record<string, MovementLesson>>;
