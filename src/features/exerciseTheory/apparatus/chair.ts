import type { MovementLesson } from '../types';
import {
  opc,
  chairSpring,
  balance,
  gratz,
  chairGoingUp,
  chairPullUp,
  chairToes,
  shoulder,
  breathing,
  pelvis,
  chairSeated,
  ribCage,
  turn,
  floorSupport,
  neck,
  movement,
  chairIntermediate,
  chairOneSwan,
  curl,
  hipRoll,
} from './sources';

export const chairLessons = {
  'expanded-chair-swan': {
    concept: 'extension',
    question: '스완에서 가슴과 페달은 어느 쪽으로 움직이나요?',
    explanation:
      '두 손으로 페달을 짚고 팔을 길게 유지하면 페달이 올라올 때 가슴을 앞으로 보내며 윗등을 펼 수 있어요. 다리를 뒤쪽으로 뻗으면 골반을 좌면에 둔 채 앞뒤로 길어져요.',
    anchor: '좌면 위 골반과 두 손',
    moving: '윗등과 가슴, 페달',
    phases: [
      '강사와 등 펴기를 연습한 뒤 좌면에 엎드려 양손으로 페달을 짚어요.',
      '두 다리를 뒤로 뻗고 페달이 올라올 때 가슴을 앞쪽으로 길게 보내요.',
      '손으로 페달을 서서히 누르며 몸통을 처음 높이로 내려요.',
    ],
    check: '다리가 위로 들리며 골반이 앞으로 쏠리면 가슴을 덜 들어요.',
    cue: '발끝은 뒤로 보내고 가슴은 앞쪽으로 열어요.',
    sources: [
      opc(
        '운다 체어 스완',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-swan/',
      ),
    ],
  },
  'expanded-chair-push-down-one-arm': {
    concept: 'balance',
    question: '한 손으로 페달을 누를 때 몸이 한쪽으로 돌아가는 이유가 뭘까요?',
    explanation:
      '한쪽 손으로만 페달을 받치면 가슴 양쪽에 전달되는 힘이 달라져요. 두 발이 바닥을 고르게 누르는지 살피면 어깨로 쏠린 무게를 알아차리기 쉬워요.',
    anchor: '바닥을 딛는 두 발',
    moving: '등과 페달을 짚은 팔',
    phases: [
      '강사와 양손 푸시다운을 익힌 뒤 체어 앞에 서서 등을 둥글게 말아 한 손을 페달에 대요.',
      '골반을 가운데 두고 팔꿈치를 몸 가까이에서 펴며 페달을 눌러요.',
      '페달이 올라오는 속도를 늦추고 멈춘 뒤 등을 천천히 세워요.',
    ],
    check: '반대쪽 발뒤꿈치가 가벼워지면 페달을 덜 누르고 두 발의 압력을 비교해요.',
    cue: '한 손으로 눌러도 양발에 실린 무게가 같나요?',
    sources: [
      opc(
        '운다 체어 한 손 푸시다운',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-push-down-front-single-arm/',
      ),
    ],
  },
  'expanded-chair-side-pull-up': {
    concept: 'balance',
    segment: '한 손으로 좌면을 짚고 양발로 페달을 받치는 구간',
    question: '옆으로 선 채 한 손으로 짚을 때 중심은 어디에 두나요?',
    explanation:
      '좌면을 짚은 한 손과 페달에 댄 두 발이 몸을 받쳐요. 손 쪽으로 어깨가 먼저 기울면 발로 페달이 올라오는 속도를 조절하기 어려워요.',
    anchor: '좌면을 짚은 한 손과 페달 위 양발',
    moving: '골반과 페달',
    phases: [
      '강사와 두 손으로 버티는 연습을 한 뒤 보조를 받아 옆으로 서요.',
      '한 손으로 좌면을 밀며 골반과 페달을 조금만 올려요.',
      '발로 천천히 페달을 누르고 강사의 도움을 받아 다시 두 손을 짚어요.',
    ],
    check: '손에 무게가 갑자기 쏠리면 강사의 도움을 받아 멈춰요.',
    cue: '두 발은 페달에 두고 옆구리를 조금 들어요.',
    sources: [balance, chairSpring],
  },
  'expanded-chair-long-back-arm': {
    concept: 'spring',
    question: '등 뒤의 페달은 어디까지 올리면 좋을까요?',
    explanation:
      '눌러 둔 페달은 스프링이 위로 당겨요. 페달을 따라 어깨가 앞으로 말리기 전까지만 올리면 가슴을 세우고 두 팔로 돌아오는 속도를 조절할 수 있어요.',
    anchor: '바닥에 닿은 엉덩이와 두 다리',
    moving: '몸 뒤의 팔과 페달',
    phases: [
      '체어를 등지고 바닥에 앉아 강사의 도움으로 낮춘 페달에 두 손을 올려요.',
      '어깨를 넓게 두고 두 팔로 페달을 조금 눌러요.',
      '페달이 올라올 때 손을 떼지 않고 가슴이 열린 상태에서 멈춰요.',
    ],
    check: '팔이 뒤로 밀리며 어깨가 불편하면 바로 멈추고 강사와 함께 페달을 제자리로 돌려요.',
    cue: '가슴은 세우고 손으로 페달의 속도를 늦춰요.',
    sources: [
      opc(
        '운다 체어 롱 백 암',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-long-back-arm/',
      ),
      chairSpring,
      gratz,
    ],
  },
  'expanded-chair-table': {
    concept: 'support',
    question: '테이블에서 페달을 누르면 엉덩이도 같이 내려가나요?',
    explanation:
      '손과 발 사이에서 골반의 높이를 정한 뒤 페달만 움직여요. 골반이 따라 움직이면 다리가 페달을 밀어낸 거리와 몸이 내려간 거리를 구분하기 어려워요.',
    anchor: '좌면을 짚은 양손과 들어 올린 골반',
    moving: '무릎과 발 아래 페달',
    phases: [
      '강사와 손발 위치를 확인하고 좌면을 짚어 엉덩이를 가볍게 들어요.',
      '골반 높이를 그대로 두고 발로 페달을 조금 밀어 내려요.',
      '페달을 조용히 올려 멈춘 다음 엉덩이를 좌면에 내려놓아요.',
    ],
    check: '페달 끝에서 엉덩이가 갑자기 낮아지면 그 직전까지만 밀어요.',
    cue: '골반은 같은 높이에 두고 발만 오르내려요.',
    sources: [
      opc(
        '운다 체어 테이블',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-table/',
      ),
    ],
  },
  'expanded-chair-mermaid-kneeling': {
    concept: 'side-bend',
    question: '머메이드에서 페달을 깊이 누르는 게 중요한가요?',
    explanation:
      '몸통이 옆으로 기울 때 손이 내려가면서 페달도 따라 움직여요. 골반이 무릎 밖으로 밀리면 팔을 더 내릴 수는 있어도 옆구리의 움직임은 작아져요.',
    anchor: '바닥에 댄 두 무릎과 그 위의 골반',
    moving: '옆구리와 머리 위로 뻗은 팔',
    phases: [
      '체어 옆에 무릎을 꿇고 가까운 손을 페달에 대요.',
      '반대편 팔을 길게 뻗어 옆으로 기울이며 손으로 페달을 따라 내려가요.',
      '가까운 쪽 손으로 속도를 조절하며 머리와 가슴을 함께 세워요.',
    ],
    check: '무릎 한쪽이 가벼워지면 골반을 두 무릎 가운데로 되돌려요.',
    cue: '골반은 무릎 위에, 손끝은 체어 너머로 보내요.',
    sources: [
      opc(
        '운다 체어 무릎 꿇고 머메이드',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-mermaid-kneeling/',
      ),
    ],
  },
  'expanded-chair-single-arm-twist': {
    concept: 'rotation',
    question: '페달 쪽으로 몸을 돌릴 때 시선은 어디를 보나요?',
    explanation:
      '가슴이 돌아가는 방향으로 시선이 따라가요. 고개와 어깨만 뒤로 돌리면 두 다리와 갈비뼈 사이에서 일어나는 회전이 작아져요.',
    anchor: '좌면에 닿은 골반과 나란히 뻗은 다리',
    moving: '갈비뼈와 페달을 누르는 팔',
    phases: [
      '강사와 앉은 균형을 확인하고 한 손으로 뒤쪽 페달을 짚어요.',
      '다리는 앞으로 뻗은 채 가슴을 돌리며 페달을 조금 눌러요.',
      '회전한 채로 페달과 몸통을 함께 올린 다음 정면으로 돌아와요.',
    ],
    check: '다리가 벌어지거나 한쪽 엉덩이가 들리면 회전하는 폭을 줄여요.',
    cue: '가슴이 먼저 돌아가고 시선이 따라가요.',
    sources: [
      opc(
        '운다 체어 한 팔 비틀기',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-single-arm-twist/',
      ),
    ],
  },
  'expanded-chair-horseback': {
    concept: 'support',
    segment: '허벅지로 좌면을 감싸고 골반을 들어 올리는 구간',
    question: '페달을 누를 때 다리로 체어를 감싸는 이유가 뭘까요?',
    explanation:
      '팔을 앞으로 보내면 몸무게가 페달 쪽으로 옮겨 가요. 허벅지 안쪽으로 좌면 양옆을 감싸면 손에만 기대지 않고 몸통을 둥글게 유지할 수 있어요.',
    anchor: '좌면 양옆에 닿은 허벅지',
    moving: '등과 골반, 양팔',
    phases: [
      '강사의 도움을 받아 좌면에 걸터앉고 두 손으로 페달을 짚어요.',
      '허벅지로 좌면을 감싸고 페달을 누르며 엉덩이를 조금 들어요.',
      '페달이 올라오는 동안 손으로 속도를 조절하고 좌면에 천천히 앉아요.',
    ],
    check: '엉덩이를 들려고 발끝을 바깥으로 돌리면 다리를 다시 나란히 맞춰요.',
    cue: '허벅지로 체어를 감싸고 양손을 앞으로 보내세요.',
    sources: [
      opc(
        '운다 체어 홀스백',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-horseback/',
      ),
    ],
  },
  'crawled-chair-going-up-front': {
    concept: 'spring',
    question: '올라설 때 뒷발은 왜 페달에 계속 닿아 있어야 하나요?',
    explanation:
      '앞발로 좌면을 디디고 일어나는 동안 스프링이 페달을 위로 당겨 뒷발을 받쳐 줘요. 내려올 때는 같은 힘이 페달을 누르는 움직임에 저항해요. 뒷발을 붙여 두면 올라갈 때와 내려올 때의 차이를 느낄 수 있어요.',
    anchor: '좌면을 디딘 앞발',
    moving: '앞쪽 무릎과 골반, 뒷발 아래 페달',
    phases: [
      '강사와 승하차를 연습하고 보조를 받아 앞발은 좌면에, 뒷발은 페달에 둬요.',
      '앞발로 좌면을 누르며 뒷발을 페달에 붙인 채 위로 일어나요.',
      '앞무릎을 천천히 굽히며 뒷발로 페달을 눌러 내려와요.',
    ],
    check: '가슴을 앞무릎에 기대면 뒷발이 가벼워져요. 몸을 세우고 오르는 높이를 줄여요.',
    cue: '앞발로 일어나고 뒷발은 페달과 같이 움직여요.',
    sources: [chairGoingUp, chairSpring, gratz],
  },
  'crawled-chair-going-up-side': {
    concept: 'balance',
    question: '옆으로 올라설 때 어깨가 체어 쪽으로 기울어지나요?',
    explanation:
      '한 발은 높은 좌면에, 한 발은 낮은 페달에 있어 몸이 높은 발 쪽으로 쏠리기 쉬워요. 어깨를 골반 위에 두면 몸통을 옆으로 굽히지 않고 무릎을 펴서 올라갈 수 있어요.',
    anchor: '좌면을 디딘 발과 페달 위의 발',
    moving: '좌면 쪽 무릎과 골반',
    phases: [
      '강사의 보조를 받아 옆으로 서고 한 발을 좌면에 올려 무릎과 발끝 방향을 맞춰요.',
      '페달에 발이 닿은 채로 좌면 쪽 다리를 펴며 머리를 위로 보내요.',
      '좌면 쪽 무릎을 접고 골반이 옆으로 빠지지 않게 내려와요.',
    ],
    check: '윗발 쪽 어깨가 먼저 내려가면 시작 자세로 돌아와 강사와 균형을 다시 잡아요.',
    cue: '두 어깨를 골반 위에 두고 위로 올라가요.',
    sources: [
      opc(
        '운다 체어 고잉 업 사이드',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-going-up-side/',
      ),
    ],
  },
  'crawled-chair-mountain-climber': {
    concept: 'support',
    segment: '앞다리를 받치고 뒷발로 페달을 누르는 구간',
    question: '페달을 누를 때 어느 쪽 무릎을 그대로 두나요?',
    explanation:
      '좌면에 올린 앞다리는 몸을 떠받치고 뒷다리가 페달을 움직여요. 앞무릎이 함께 오르내리면 다리 하나를 움직이는 대신 몸 전체가 들썩여요.',
    anchor: '좌면에 닿은 앞발과 두 손',
    moving: '뒷무릎과 페달',
    phases: [
      '강사와 두 손 지지를 익힌 뒤 한 발은 좌면에, 다른 발은 페달에 올려요.',
      '앞무릎의 높이를 유지하며 뒷다리로 페달을 밀어 내려요.',
      '뒷무릎만 구부리며 페달을 천천히 올렸다가 멈춰요.',
    ],
    check: '고개나 골반이 함께 들리면 페달을 움직이는 폭부터 줄여요.',
    cue: '앞무릎은 그 자리에, 뒷무릎만 펴고 접어요.',
    sources: [
      opc(
        '운다 체어 마운틴 클라이머 준비',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-mountain-climber-prep/',
      ),
    ],
  },
  'crawled-chair-pull-up-hamstring3': {
    concept: 'spring',
    question: '스프링이 페달을 올려 주는데 왜 발로 계속 누르나요?',
    explanation:
      '스프링은 골반이 올라갈 때 발밑의 페달이 함께 올라오도록 도와줘요. 발로 살짝 누르는 힘을 남겨 두면 페달만 먼저 튀어 오르는 걸 막을 수 있어요. 내려올 때에는 스프링이 페달을 누르는 힘에 저항해요.',
    anchor: '좌면을 짚은 두 손과 페달을 디딘 앞꿈치',
    moving: '골반과 등, 페달',
    phases: [
      '강사와 손으로 지탱하는 연습을 마치고 보조를 받아 양손으로 좌면을 짚고 페달 위에 서요.',
      '어깨를 손목 위에 두고 등을 둥글게 말아 골반과 페달을 함께 올려요.',
      '손으로 좌면을 밀며 양발로 페달을 천천히 눌러 내려와요.',
    ],
    check: '어깨가 손목 앞으로 지나가면 그보다 낮은 높이에서 멈춰요.',
    cue: '페달이 올라올 때도 발바닥으로 가볍게 눌러 주세요.',
    sources: [chairPullUp, chairSpring, gratz],
  },
  'crawled-chair-standing-leg-pump': {
    concept: 'balance',
    question: '다른 발로 페달을 누를 때 바닥에 선 발은 어떻게 쓰나요?',
    explanation:
      '페달 높이가 바뀌어도 바닥에 닿은 발의 높이는 그대로예요. 지지하는 발 위에 골반과 어깨를 나란히 두면 페달을 따라 몸이 앞으로 쏠리는지 확인할 수 있어요.',
    anchor: '바닥에 선 발',
    moving: '페달 쪽 무릎과 고관절',
    phases: [
      '체어를 마주 보고 서서 강사와 균형을 잡은 뒤 한 발의 앞꿈치를 페달에 둬요.',
      '바닥에 선 발을 고르게 누르면서 다른 발로 페달을 내려요.',
      '한쪽 골반이 올라가지 않게 무릎을 굽히며 페달을 올려요.',
    ],
    check: '바닥에 선 쪽 뒤꿈치가 들리면 몸을 세우고 페달을 덜 눌러요.',
    cue: '바닥에 선 발은 그대로, 반대쪽 무릎만 움직여요.',
    sources: [
      opc(
        '운다 체어 서서 한 발로 페달 누르기',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-press-down-front/',
      ),
    ],
  },
  'crawled-chair-spine-stretch-forward': {
    concept: 'articulation',
    question: '등은 그대로인데 페달만 더 내려가면 어떻게 할까요?',
    explanation:
      '등을 둥글게 말아 앞으로 뻗으면 손에 닿은 페달도 함께 내려가요. 등이 멈춘 뒤 팔로 페달을 더 누르면 몸통의 움직임을 느끼기 어려워져요.',
    anchor: '바닥에 닿은 엉덩이와 두 뒤꿈치',
    moving: '등과 페달을 따라가는 손',
    phases: [
      '체어 앞 바닥에 앉아 양다리를 좌우로 뻗고 손바닥 아랫부분을 페달에 둬요.',
      '정수리를 앞으로 보내며 등을 둥글게 말고 손으로 페달을 눌러요.',
      '손을 계속 댄 채 페달이 올라오는 속도에 맞춰 등 아래쪽부터 세워요.',
    ],
    check: '팔꿈치를 펴서 페달만 더 누르고 있다면 그 전에 멈춰요.',
    cue: '등이 멈추는 곳에서 페달도 멈춰 주세요.',
    sources: [
      opc(
        '운다 체어 스파인 스트레치 포워드',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-spine-stretch-forward/',
      ),
    ],
  },
  'world-chair-chair-footwork-heels': {
    concept: 'support',
    question: '양쪽 뒤꿈치가 페달을 고르게 누르는지 어떻게 알 수 있나요?',
    explanation:
      '발끝을 들어 뒤꿈치로 페달을 누르면 발바닥 안쪽과 바깥쪽 중 어디에 힘이 실리는지 비교하기 쉬워요. 무릎이 같은 속도로 오르내리는지도 같이 볼 수 있어요.',
    anchor: '좌면에 닿은 양쪽 엉덩이',
    moving: '양 무릎과 뒤꿈치 아래 페달',
    phases: [
      '좌면에 앉아 양쪽 뒤꿈치를 페달에 대고 발끝을 몸 쪽으로 당겨요.',
      '가슴을 세운 채 두 뒤꿈치로 페달을 아래로 눌러요.',
      '두 무릎이 같은 높이에서 멈추도록 페달을 천천히 올려요.',
    ],
    check: '뒤꿈치 바깥쪽에만 힘이 실리면 안쪽도 페달에 닿도록 발 위치를 조절해요.',
    cue: '뒤꿈치 안쪽과 바깥쪽이 모두 닿나요?',
    sources: [
      opc(
        '운다 체어 뒤꿈치 풋워크',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-footwork-heels/',
      ),
    ],
  },
  'world-chair-chair-footwork-pilates-v': {
    concept: 'support',
    question: '무릎을 굽힐 때 왜 뒤꿈치를 계속 모아 두나요?',
    explanation:
      '뒤꿈치를 맞대고 앞꿈치를 조금 벌리면 다리를 바깥으로 돌린 각도를 눈으로 볼 수 있어요. 뒤꿈치가 벌어지거나 무릎이 안으로 모이면 처음에 정한 다리 방향이 달라진 거예요.',
    anchor: '좌면에 닿은 골반과 맞댄 뒤꿈치',
    moving: '고관절과 무릎',
    phases: [
      '체어에 앉아 앞꿈치를 페달에 대고 두 뒤꿈치를 맞대 발끝을 조금 벌려요.',
      '무릎을 발끝과 같은 방향으로 펴며 페달을 눌러요.',
      '발의 모양을 유지하며 무릎을 굽혀 페달을 올려요.',
    ],
    check: '돌아올 때 뒤꿈치가 떨어지면 처음에 발끝을 조금 덜 벌려요.',
    cue: '뒤꿈치는 나란히 붙이고 무릎은 발끝을 따라가요.',
    sources: [chairToes],
  },
  'world-chair-chair-single-leg-pump-seated': {
    concept: 'balance',
    question: '한 발을 떼면 앉은 자세가 어디로 기우나요?',
    explanation:
      '두 발로 누르던 페달을 한 발로만 누르면 한쪽으로 힘이 쏠리기 쉬워요. 좌면에 닿은 엉덩이 양쪽의 압력을 비교하면 몸의 중심이 어느 쪽으로 옮겨 갔는지 알 수 있어요.',
    anchor: '좌면에 닿은 양쪽 엉덩이',
    moving: '페달 쪽 다리',
    phases: [
      '양발로 먼저 페달을 움직여 본 뒤 한쪽 다리를 앞으로 뻗어요.',
      '들어 올린 다리의 높이를 지키며 반대 발로 페달을 눌러요.',
      '발을 떼지 않고 페달을 천천히 올린 뒤 양발을 다시 모아요.',
    ],
    check: '페달 쪽 엉덩이가 들썩이면 두 발을 대고 앉은 위치부터 확인해요.',
    cue: '한 발로 눌러도 양쪽 엉덩이가 고르게 닿나요?',
    sources: [
      opc(
        '운다 체어 앉아서 한 발 풋워크',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-footwork-single-leg/',
      ),
    ],
  },
  'world-chair-chair-standing-pump-side': {
    concept: 'balance',
    question: '페달이 올라올 때 골반 한쪽도 따라 올라가나요?',
    explanation:
      '옆으로 서면 페달에 가까운 다리가 바깥쪽으로 벌어진 상태에서 움직여요. 페달이 올라오는 대로 발을 따라가면 무릎과 함께 골반 옆도 들리기 쉬워요.',
    anchor: '바닥에 닿은 바깥쪽 발',
    moving: '체어 쪽 고관절과 무릎',
    phases: [
      '체어 옆에 서서 강사와 균형을 잡고 안쪽 발을 페달 가운데에 올려요.',
      '양쪽 골반 높이를 맞추고 안쪽 다리를 펴며 페달을 눌러요.',
      '발로 가볍게 누르는 힘을 남기고 안쪽 무릎을 천천히 접어요.',
    ],
    check: '바닥에 선 쪽으로 허리가 밀리면 무릎을 덜 들어 올려요.',
    cue: '페달이 올라와도 골반 높이는 그대로예요.',
    sources: [
      opc(
        '운다 체어 옆으로 서서 페달 누르기',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-press-down-side/',
      ),
    ],
  },
  'world-chair-chair-swan-one-arm': {
    concept: 'balance',
    segment: '스완에서 한 손을 떼고 중심 잡는 구간',
    question: '한 손으로 페달을 짚는 순간 가슴이 돌지 않게 하려면 어디를 보나요?',
    explanation:
      '두 손으로 짚던 페달에서 한 손을 떼면 몸을 받치는 지점이 한쪽으로 모여요. 어깨 높이와 골반이 좌면에 닿는 느낌을 함께 살피면 몸통이 돌아가기 시작하는 순간을 알 수 있어요.',
    anchor: '좌면에 닿은 골반과 페달 위의 손',
    moving: '지지하던 팔과 날개뼈',
    phases: [
      '강사와 양손 스완을 먼저 익히고 보조를 받으며 한 손을 페달 가운데로 옮겨요.',
      '가슴 높이를 지키며 반대쪽 팔을 귀 옆으로 길게 뻗어요.',
      '팔을 내려 두 손을 페달에 댄 뒤 가슴을 낮춰요.',
    ],
    check: '페달을 짚은 쪽 어깨가 낮아지면 강사와 두 손으로 다시 지지해요.',
    cue: '한 팔을 뻗어도 양어깨는 나란히 두세요.',
    sources: [balance, shoulder, chairSpring],
  },
  'original-chair-seated-breath': {
    concept: 'breath',
    question: '체어에 앉아 숨을 깊이 쉬면 어깨까지 올라가야 하나요?',
    explanation:
      '들숨에는 앞가슴뿐 아니라 옆구리와 등 쪽 갈비뼈도 넓어져요. 발과 엉덩이를 받치고 있으면 몸을 위로 길게 끌어올리지 않아도 이 움직임을 느낄 수 있어요.',
    anchor: '좌면에 닿은 엉덩이와 바닥의 두 발',
    moving: '옆구리와 등 쪽 갈비뼈',
    phases: [
      '양발을 바닥에 대고 체어에 편하게 앉아요.',
      '어깨를 편안히 두고 옆구리와 등 쪽으로 숨을 들이쉬어요.',
      '갈비뼈가 다시 모이도록 천천히 내쉬어요.',
    ],
    check: '들이쉴 때 양발이 가벼워지거나 어깨가 귀 옆으로 올라가는지 봐요.',
    cue: '앉은 키는 그대로 두고 옆구리로 숨을 쉬어요.',
    sources: [breathing],
  },
  'original-chair-seated-pelvic-rock': {
    concept: 'pelvic-tilt',
    question: '앉아서 골반만 굴리면 좌면에 닿는 곳이 어떻게 바뀌나요?',
    explanation:
      '골반이 뒤로 굴러가면 엉덩이 아래에서 무게가 실리는 곳도 뒤로 옮겨 가요. 양발을 바닥에 두고 골반을 세우면 허리의 곡선이 처음 모양으로 돌아와요.',
    anchor: '바닥의 두 발과 좌면',
    moving: '앞뒤로 움직이는 골반',
    phases: [
      '두 발을 바닥에 놓고 엉덩이 양쪽을 고르게 대요.',
      '가슴 높이를 크게 바꾸지 않고 골반을 뒤로 조금 굴려요.',
      '아래쪽 허리가 편안한 곳까지 골반을 다시 세워요.',
    ],
    check: '발끝을 들며 상체를 통째로 뒤로 보내고 있지 않은지 확인해요.',
    cue: '엉덩이 아래 무게를 뒤로 조금 굴렸다 돌아와요.',
    sources: [pelvis],
  },
  'original-chair-seated-pedal-press': {
    concept: 'spring',
    question: '두 발로 누른 페달은 왜 다시 올라오나요?',
    explanation:
      '두 발로 페달을 내리면 스프링이 늘어나며 누르는 움직임에 저항해요. 발에 실은 힘을 조금 덜면 스프링이 페달을 위로 당겨요. 이때도 발을 대고 있어야 올라오는 속도를 조절할 수 있어요.',
    anchor: '좌면에 닿은 엉덩이',
    moving: '두 무릎과 페달',
    phases: [
      '강사가 스프링과 발 위치를 확인한 뒤 두 발을 나란히 올려요.',
      '앉은 자리를 유지하며 두 발로 페달을 함께 눌러요.',
      '페달이 올라오는 동안 두 무릎이 나란히 굽혀지도록 해요.',
    ],
    check: '페달이 올라올 때 발바닥이 떨어지거나 무릎이 갑자기 들리는지 봐요.',
    cue: '올라올 때도 두 발로 페달을 느껴요.',
    sources: [chairSeated, gratz, chairSpring],
  },
  'original-chair-alternating-pedal': {
    concept: 'balance',
    question: '두 페달을 번갈아 누르면 왜 엉덩이도 들썩일까요?',
    explanation:
      '두 발이 서로 다른 높이에 있으면 발마다 누르는 힘이 달라지기 쉬워요. 엉덩이 양쪽을 고르게 대고 무릎만 번갈아 오르내리는지 살펴요.',
    anchor: '좌면에 닿은 골반',
    moving: '양다리와 나뉜 두 페달',
    phases: [
      '강사와 두 페달이 따로 움직이는지 확인하고 양발을 올려요.',
      '한쪽 페달을 조금 누르며 반대쪽 발은 페달을 따라 올려요.',
      '두 발을 페달에 댄 채로 반대쪽을 눌러요.',
    ],
    check: '좌우 페달이 함께 움직이는 체어에서는 이 동작을 하지 않아요.',
    cue: '앉은 키를 지키며 한 발씩 바꿔 눌러요.',
    sources: [pelvis, chairSpring],
  },
  'original-chair-seated-knee-lift': {
    concept: 'balance',
    question: '무릎 하나를 들 때 체어 위에서 중심을 어떻게 잡나요?',
    explanation:
      '한 발을 떼면 좌면과 반대쪽 발이 몸을 함께 받쳐요. 발을 먼저 가볍게 만들면 상체를 옆으로 기울이지 않고 들 수 있는 높이를 찾기 쉬워요.',
    anchor: '앉은 자리와 바닥을 딛는 한 발',
    moving: '반대쪽 무릎과 허벅지',
    phases: [
      '체어에 앉아 양발을 바닥에 놓아요.',
      '한쪽 발바닥에 실린 무게를 조금씩 덜어 무릎을 살짝 들어요.',
      '발바닥이 소리 없이 바닥에 닿도록 내려요.',
    ],
    check: '무릎을 들 때 반대쪽 어깨가 옆으로 이동하는지 살펴요.',
    cue: '발을 먼저 가볍게 하고 무릎을 조금만 들어요.',
    sources: [balance],
  },
  'original-chair-seated-arm-arc': {
    concept: 'reach',
    question: '체어에서 두 팔을 들 때 가슴이 앞으로 나오는 이유는 뭔가요?',
    explanation:
      '팔이 머리 쪽으로 갈 때 아래쪽 갈비뼈가 따라 들릴 수 있어요. 골반 위에 갈비뼈가 머무는 곳까지 팔을 들면 허리로 움직임을 보태는지 확인하기 쉬워요.',
    anchor: '좌면에 닿은 골반과 바닥의 두 발',
    moving: '두 팔과 날개뼈',
    phases: [
      '페달에 발을 올리지 않고 양발을 바닥에 둬요.',
      '양손을 앞에서 위로 둥글게 들어 올려요.',
      '등을 세운 채 두 팔을 같은 길로 내려요.',
    ],
    check: '상체가 등 뒤로 기울기 시작하면 팔을 조금 낮춰요.',
    cue: '갈비뼈는 골반 위에 두고 팔로 아치를 그려요.',
    sources: [ribCage, shoulder],
  },
  'original-chair-seated-spine-twist': {
    concept: 'rotation',
    question: '앉아서 몸을 돌릴 때 양쪽 무릎을 보는 이유가 뭔가요?',
    explanation:
      '한 무릎이 앞으로 나오면 골반도 함께 돌아갔을 수 있어요. 두 발을 바닥에 둔 채 무릎과 가슴이 향하는 쪽을 비교하면 윗몸이 돌아간 정도를 알 수 있어요.',
    anchor: '좌면과 두 발',
    moving: '가슴과 윗등',
    phases: [
      '양발을 바닥에 두고 두 무릎을 앞쪽에 나란히 놓아요.',
      '가슴을 한쪽으로 조금 돌리고 시선은 자연스럽게 따라가요.',
      '양 무릎 사이를 향하도록 가슴을 다시 돌려요.',
    ],
    check: '몸을 돌릴 때 한쪽 엉덩이가 좌면에서 들리지 않는지 봐요.',
    cue: '무릎은 정면에 두고 가슴만 옆으로 돌려요.',
    sources: [turn],
  },
  'original-chair-sit-to-stand': {
    concept: 'hinge',
    question: '체어에서 일어나기 전에 왜 몸을 앞으로 기울이나요?',
    explanation:
      '앉아 있을 때는 좌면과 발이 함께 몸을 받쳐요. 골반에서 몸을 앞으로 기울이면 엉덩이가 좌면을 떠나기 전에 발 위로 무게를 옮길 수 있어요.',
    anchor: '바닥을 딛는 두 발',
    moving: '고관절과 무릎',
    phases: [
      '고정된 좌면에 앉아 두 발이 바닥에 온전히 닿는지 확인해요.',
      '골반에서 앞으로 조금 기울이고 두 발로 바닥을 밀어 일어나요.',
      '엉덩이를 뒤로 보내며 무릎을 굽혀 좌면에 천천히 앉아요.',
    ],
    check: '일어나는 순간 뒤꿈치가 들리거나 무릎이 서로 가까워지는지 봐요.',
    cue: '몸을 조금 앞으로 보내고 두 발로 일어나요.',
    sources: [floorSupport, balance],
  },
  'original-chair-supported-calf-raise': {
    concept: 'heel',
    question: '까치발을 할 때 체어를 얼마나 세게 잡아야 하나요?',
    explanation:
      '발뒤꿈치를 들면 바닥에 닿는 면적이 작아져요. 고정된 손잡이는 균형을 돕고, 몸을 올리는 동안에는 발 앞쪽으로 바닥을 밀어요.',
    anchor: '발 앞쪽과 고정된 손잡이',
    moving: '양쪽 뒤꿈치',
    phases: [
      '강사가 확인한 고정 지지대를 가볍게 잡고 양발을 바닥에 둬요.',
      '정수리를 위로 보내며 두 뒤꿈치를 함께 들어요.',
      '손으로 끌어당기지 않고 천천히 뒤꿈치를 내려요.',
    ],
    check: '움직이는 페달을 잡고 서 있지 않은지 먼저 확인해요.',
    cue: '손은 가볍게, 발 앞쪽으로 바닥을 밀어요.',
    sources: [floorSupport, balance],
  },
  'original-chair-incline-support': {
    concept: 'support',
    question: '체어를 짚은 플랭크에서 가슴이 손 사이로 내려가면 어떻게 하나요?',
    explanation:
      '팔꿈치가 펴져 있어도 날개뼈가 서로 가까워지면 가슴은 아래로 내려갈 수 있어요. 두 손으로 좌면을 가볍게 밀어 어깨와 몸통을 함께 받쳐요.',
    anchor: '고정된 좌면을 짚은 손과 바닥의 두 발',
    moving: '가슴과 날개뼈',
    phases: [
      '강사와 손을 짚어도 되는 고정 좌면을 확인해요.',
      '두 발을 바닥에 둔 채 좌면을 밀어 머리부터 골반까지 길게 유지해요.',
      '한 발씩 체어 가까이 옮기고 몸을 세우며 손을 떼요.',
    ],
    check: '체어가 움직이거나 손이 미끄러질 때는 강사에게 도움을 청해요.',
    cue: '두 손으로 좌면을 밀고 가슴을 받쳐요.',
    sources: [shoulder],
  },
  'original-chair-seated-back-reach': {
    concept: 'extension',
    question: '앉아서 가슴을 들어 올리면 턱도 같이 들리나요?',
    explanation:
      '가슴이 앞쪽과 위쪽을 향하면 윗등이 조금 펴져요. 고개는 등이 만든 선을 따라가야 뒷목만 먼저 짧아지는 걸 피할 수 있어요.',
    anchor: '바닥을 딛는 두 발과 좌면의 골반',
    moving: '가슴과 윗등',
    phases: [
      '양발을 고르게 딛고 체어에 편안히 앉아요.',
      '정수리를 위로 보내면서 가슴을 앞쪽으로 조금 들어요.',
      '시선과 가슴을 함께 낮춰 처음 앉은 자세로 돌아와요.',
    ],
    check: '가슴이 멈춘 뒤 턱만 올라가거나 배가 앞으로 나오는지 살펴요.',
    cue: '턱은 편안하게 두고 가슴을 앞과 위로 보내요.',
    sources: [neck],
  },
  'original-chair-seated-mermaid': {
    concept: 'side-bend',
    question: '앉아서 머메이드를 할 때 손은 어디를 짚나요?',
    explanation:
      '고정된 좌면에 한 손을 두면 기울이는 동안 팔이 몸의 무게를 나눠 받아요. 반대쪽 엉덩이가 들리기 전까지만 팔을 뻗어 옆구리를 길게 해요.',
    anchor: '두 발과 좌면을 짚은 손',
    moving: '반대쪽 팔과 옆구리',
    phases: [
      '발을 바닥에 두고 한 손을 움직이지 않는 좌면에 짚어요.',
      '반대편 팔을 길게 들어 짚은 손 쪽으로 조금 기울여요.',
      '앉은 자리를 유지하며 몸을 세우고 팔을 내려요.',
    ],
    check: '페달을 누르지 않고 양발과 골반을 그대로 두는지 확인해요.',
    cue: '좌면을 가볍게 짚고 반대쪽 옆구리를 늘여요.',
    sources: [movement, balance],
  },
  'ex-footwork-03': {
    concept: 'spring',
    segment: '앉아서 두 발로 페달을 누르는 구간',
    question: '앉아서 풋워크를 할 때 상체도 함께 움직이면 어떻게 하나요?',
    explanation:
      '다리로 페달을 내릴 때는 스프링이 누르는 힘에 저항하고 돌아올 때는 페달을 위로 당겨요. 상체가 따라 기울면 몸을 쓴 만큼 페달이 움직여 다리로 누르는 범위를 알기 어려워요.',
    anchor: '좌면에 고르게 닿은 엉덩이',
    moving: '페달을 누르는 양다리',
    phases: [
      '강사와 페달 위치를 확인하고 두 발을 올려 가슴을 세워요.',
      '허리를 세운 채 두 다리로 페달을 밀어 내려요.',
      '무릎이 올라오는 동안 상체가 뒤로 밀리지 않게 천천히 받아요.',
    ],
    check: '가장 아래에서 몸이 앞으로 숙여지면 누르는 폭을 줄여요.',
    cue: '키를 유지하며 두 다리로만 페달을 눌러요.',
    sources: [chairSeated, gratz, chairSpring],
  },
  'ex-lower-03': {
    concept: 'support',
    segment: '런지 자세로 체어에 올라가는 구간',
    question: '좌면에 올린 앞발로 일어날 때 뒷발도 페달을 눌러야 하나요?',
    explanation:
      '앞발은 몸을 위로 밀어 올리고 뒷발은 올라오는 페달과 계속 닿아 있어요. 뒷발이 먼저 떨어지면 돌아올 때 어느 높이에서 페달을 다시 받게 될지 알기 어려워요.',
    anchor: '좌면 위의 앞발과 손잡이를 짚은 두 손',
    moving: '앞쪽 무릎과 페달 위의 뒷발',
    phases: [
      '강사와 오르내리기를 연습하고 손잡이를 잡아 앞발을 좌면에 올려요.',
      '앞발로 좌면을 밀며 뒤쪽 발바닥으로 페달을 계속 느껴요.',
      '앞무릎을 천천히 굽히며 뒤쪽 페달을 내려요.',
    ],
    check: '올라갈 때 앞무릎이 발끝과 다른 쪽으로 기울지 않는지 봐요.',
    cue: '앞발로 서고 뒷발은 페달을 놓지 않아요.',
    sources: [chairGoingUp, chairSpring],
  },
  'ex-plank-02': {
    concept: 'support',
    segment: '양손으로 좌면을 짚고 골반을 들어 올리는 구간',
    question: '파이크에서 골반을 들면 어깨도 앞쪽으로 가야 하나요?',
    explanation:
      '양손은 좌면에 고정돼 있지만 발 아래 페달은 위아래로 움직여요. 손목 위에 어깨를 둔 채로 골반을 들어야 몸을 앞뒤로 흔드는지 구별할 수 있어요.',
    anchor: '좌면을 짚은 두 손과 어깨',
    moving: '골반과 페달 위의 두 발',
    phases: [
      '강사와 손으로 버티는 연습을 마치고 보조를 받아 양손은 좌면에, 두 발은 페달에 둬요.',
      '손으로 좌면을 밀고 등을 말아 골반을 위로 들어요.',
      '양발로 페달이 내려가는 속도를 늦추며 골반을 낮춰요.',
    ],
    check: '페달이 오르기 전에 어깨가 손목 앞으로 쏠리면 강사의 도움을 받아 멈춰요.',
    cue: '손은 제자리에 두고 골반을 위로 들어요.',
    sources: [chairPullUp, chairSpring],
  },
  'ex-kr-chair-01': {
    concept: 'scapula',
    segment: '플랭크에서 골반을 올려 페달을 끌어올리는 구간',
    question: '페달 풀업을 시작할 때 왜 양손으로 좌면을 밀까요?',
    explanation:
      '날개뼈 사이가 너무 가까워지면 가슴이 두 팔 사이로 내려가기 쉬워요. 좌면을 고르게 밀어 윗등을 받치면 골반을 들기 전과 후의 어깨 높이를 비교할 수 있어요.',
    anchor: '좌면 위의 양손과 페달에 닿은 두 발',
    moving: '윗등과 골반',
    phases: [
      '강사와 손 지지를 먼저 익히고 보조를 받아 발을 페달에 대요.',
      '두 손으로 좌면을 밀어 윗등을 넓히고 골반을 조금 들어요.',
      '가슴이 처지지 않도록 천천히 골반과 페달을 내려요.',
    ],
    check: '골반이 올라갈수록 목이 짧아지거나 팔꿈치가 구부러지는지 봐요.',
    cue: '손바닥으로 밀어 윗등을 넓게 두세요.',
    sources: [chairPullUp, shoulder, chairSpring],
  },
  'expanded-chair-push-down-front': {
    concept: 'articulation',
    question: '서서 푸시다운을 할 때 팔만 아래로 밀어도 될까요?',
    explanation:
      '고개부터 등을 차례로 말면 두 손이 자연스럽게 페달 쪽으로 내려가요. 두 발을 고르게 디디고 등을 둥글게 유지하면 팔로 누를 때 몸이 앞으로 쏠리는지 확인할 수 있어요.',
    anchor: '바닥에 놓은 두 발',
    moving: '등과 페달에 댄 두 손',
    phases: [
      '강사와 페달까지의 거리를 정하고 체어 앞에 서서 등을 말아 양손을 대요.',
      '발의 지지를 남겨 둔 채 두 손으로 페달을 짧게 눌러요.',
      '두 손으로 페달이 돌아오는 속도를 조절하고 멈춘 뒤 등을 세워요.',
    ],
    check: '발뒤꿈치가 뜨거나 손이 미끄러지기 전에 강사와 위치를 다시 맞춰요.',
    cue: '양발을 고르게 딛고 등을 말아 손을 내려요.',
    sources: [chairIntermediate, chairSpring],
  },
  'crawled-chair-teaser-tricep-press': {
    concept: 'balance',
    question: '체어 티저에서 팔꿈치를 움직일 때 다리는 어디에 두나요?',
    explanation:
      '상체를 뒤로 말고 다리를 앞으로 뻗으면 좌면에 앉은 골반을 중심으로 균형을 잡게 돼요. 다리를 같은 높이에 두고 팔꿈치를 접었다 펴면 몸의 무게가 뒤로 쏠리는지 느끼기 쉬워요.',
    anchor: '좌면에 닿은 엉덩이와 등 뒤 페달을 짚은 두 손',
    moving: '두 팔꿈치와 페달',
    phases: [
      '강사와 티저를 연습하고 보조를 받아 좌면에 앉아 등 뒤 페달에 두 손을 대요.',
      '두 다리를 사선으로 든 채 상체를 조금 말아 내려 팔꿈치를 접었다 펴요.',
      '두 팔을 길게 펴고 몸통을 세워 페달을 천천히 올려요.',
    ],
    check: '팔꿈치를 접을 때 어깨가 말리거나 골반이 밀리면 강사의 도움을 받아 다리를 내려요.',
    cue: '발 높이를 유지한 채 팔꿈치만 접었다 펴요.',
    sources: [chairIntermediate, chairSpring],
  },
  'crawled-chair-achilles-frogs': {
    concept: 'support',
    segment: '앉아서 뒤꿈치를 맞대고 누르는 프로그 프레스',
    question: '프로그 프레스에서 왜 뒤꿈치를 모아 두나요?',
    explanation:
      '뒤꿈치를 맞대면 무릎이 벌어지는 동안 두 발의 간격이 달라지는지 바로 느낄 수 있어요. 발끝과 무릎이 같은 쪽을 향하면 누를 때와 돌아올 때의 다리 방향을 비교하기 쉬워요.',
    anchor: '좌면에 닿은 엉덩이와 맞댄 뒤꿈치',
    moving: '무릎과 두 발 앞쪽의 페달',
    phases: [
      '체어에 앉아 발 앞쪽을 페달에 대고 발끝을 조금 열어요.',
      '뒤꿈치를 모은 채 두 무릎을 펴며 나란히 눌러요.',
      '무릎이 발끝을 따라 벌어지며 페달이 천천히 돌아오게 해요.',
    ],
    check: '한쪽 발 앞부분만 바깥으로 돌아가지는 않는지 살펴요.',
    cue: '뒤꿈치를 가볍게 모으고 두 무릎을 함께 펴요.',
    sources: [chairToes],
  },
  'crawled-chair-intermediate-core-combo': {
    concept: 'balance',
    question: '한쪽 무릎을 들어 둔 채로 반대쪽 발을 누를 때 몸이 기울면 어떻게 하나요?',
    explanation:
      '한 다리를 들면 반대쪽 발 하나가 페달을 움직여요. 앉은 자리가 한쪽으로 밀리지 않는 범위까지만 누르면 양쪽 엉덩이에 실린 무게를 비교할 수 있어요.',
    anchor: '좌면을 누르는 엉덩이와 들어 둔 허벅지',
    moving: '페달에 올린 다리',
    phases: [
      '강사와 양발 누르기를 익히고 한 무릎을 굽혀 들어요.',
      '들어 둔 무릎 높이를 지키며 반대쪽 발로 페달을 눌러요.',
      '페달을 천천히 올린 뒤 두 발을 다시 놓아요.',
    ],
    check: '들어 둔 다리 쪽 엉덩이가 가벼워지면 누르는 거리를 줄여요.',
    cue: '한 무릎은 그대로 두고 반대 발로만 눌러요.',
    sources: [chairSeated, chairSpring],
  },
  'world-chair-chair-footwork-toes': {
    concept: 'heel',
    question: '발 앞쪽으로 누르는 풋워크에서 뒤꿈치가 들쭉날쭉하면 어떻게 하나요?',
    explanation:
      '발목 각도까지 바뀌면 다리를 편 만큼과 발끝으로 누른 만큼이 더해져요. 발 앞부분을 나란히 놓고 뒤꿈치 높이를 비교하면 양쪽 발목이 같은 모양을 유지하는지 알 수 있어요.',
    anchor: '좌면과 페달에 닿은 양쪽 앞꿈치',
    moving: '두 무릎과 페달',
    phases: [
      '좌면에 앉아 두 앞꿈치를 나란히 올리고 뒤꿈치를 들어요.',
      '발목 모양을 유지하며 무릎을 펴서 페달을 눌러요.',
      '두 뒤꿈치가 같은 높이를 유지하도록 천천히 무릎을 굽혀요.',
    ],
    check: '엄지발가락에만 힘을 싣거나 바깥쪽으로 발을 굴리지 않는지 봐요.',
    cue: '두 뒤꿈치를 나란히 둔 채 페달을 눌러요.',
    sources: [chairSeated],
  },
  'world-chair-chair-achilles-stretch': {
    concept: 'heel',
    question: '발목으로만 페달을 누르는지 어떻게 알 수 있나요?',
    explanation:
      '발 앞부분을 페달에 둔 채 발목을 펴면 페달이 아래로 움직여요. 무릎까지 함께 오르내리면 다리 전체로 눌렀다는 걸 알 수 있어요.',
    anchor: '좌면에 닿은 엉덩이와 두 허벅지',
    moving: '두 발목과 페달',
    phases: [
      '앉아서 두 앞꿈치를 페달에 올리고 무릎 높이를 맞춰요.',
      '허벅지를 가만히 둔 채 발목을 펴 앞꿈치로 눌러요.',
      '발목을 천천히 굽혀 페달이 올라오게 해요.',
    ],
    check: '양 무릎이 움직이기 시작하면 발목을 펴는 범위를 줄여요.',
    cue: '무릎 높이는 그대로 두고 발목으로만 눌러요.',
    sources: [chairSeated],
  },
  'world-chair-chair-hamstring-stretch-1': {
    concept: 'flexion',
    segment: '등을 말고 두 손으로 짧게 누르는 구간',
    question: '롤다운에서 페달을 여러 번 누를 때마다 등을 다시 말아야 하나요?',
    explanation:
      '가슴을 무릎 쪽으로 둥글게 말아 두면 두 손이 페달을 따라 움직일 자리가 생겨요. 등을 그 위치에 두고 짧게 눌러야 누를 때마다 골반이 앞뒤로 흔들리는지 알 수 있어요.',
    anchor: '바닥의 양발과 골반',
    moving: '팔과 페달',
    phases: [
      '강사와 발 위치를 확인하고 등을 말아 두 손으로 페달을 짚어요.',
      '등의 둥근 모양을 유지하며 두 손으로 짧게 눌렀다 풀어요.',
      '페달이 멈추면 손을 떼고 몸통을 차례로 세워요.',
    ],
    check: '손이 돌아올 때마다 어깨를 으쓱하는지 살펴요.',
    cue: '둥근 등을 지키며 두 손으로 짧게 눌러요.',
    sources: [chairIntermediate, chairSpring],
  },
  'world-chair-chair-one-arm-pushup': {
    concept: 'balance',
    segment: '한 팔을 옆으로 뻗고 다른 손으로 페달을 누르는 구간',
    question: '한 손으로 페달을 누를 때 다른 팔은 왜 옆으로 뻗나요?',
    explanation:
      '지지하는 손이 가운데로 옮겨 가면 양쪽 어깨에 걸리는 힘이 달라져요. 반대쪽 팔을 옆으로 뻗으면 어깨선이 기울어지는지 눈으로 확인하기 쉬워요.',
    anchor: '좌면에 닿은 배와 골반',
    moving: '한쪽 팔꿈치와 페달',
    phases: [
      '강사와 양손 스완을 먼저 익히고 보조를 받아 한 손을 페달 가운데에 둬요.',
      '반대편 팔을 옆으로 뻗고 지지하는 팔꿈치를 접었다 펴며 페달을 눌러요.',
      '페달을 천천히 되돌리고 강사의 도움을 받아 두 손을 다시 짚어요.',
    ],
    check: '양쪽 어깨가 기울거나 가슴이 돌아가기 시작하면 두 손 지지로 돌아가요.',
    cue: '옆으로 뻗은 팔과 반대쪽 어깨 높이를 맞춰요.',
    sources: [chairOneSwan, chairSpring],
  },
  'expanded-chair-kneeling-push-down': {
    concept: 'flexion',
    segment: '무릎을 대고 양손으로 처음 페달을 누르는 구간',
    question: '체어 위에서 무릎을 꿇고 페달을 누를 때 골반은 어디에 두나요?',
    explanation:
      '골반이 뒤꿈치 쪽으로 빠지면 두 손이 페달에서 멀어져요. 무릎 위로 골반을 가져오고 등을 둥글게 말면 몸을 앞으로 던지지 않고도 두 손으로 페달을 누를 수 있어요.',
    anchor: '좌면에 댄 두 무릎',
    moving: '등과 두 팔',
    phases: [
      '강사의 도움을 받아 좌면에 무릎을 대고 몸을 말아 페달을 두 손으로 짚어요.',
      '골반을 무릎 위에 두고 등을 둥글게 유지하며 페달을 조금 눌러요.',
      '손을 떼지 않고 페달이 올라오는 속도를 조절해요.',
    ],
    check: '무릎이 좌면 가장자리로 밀리면 강사의 도움을 받아 멈춰요.',
    cue: '골반은 무릎 위에 두고 두 손으로 눌러요.',
    sources: [
      opc(
        '체어 좌면에서 무릎을 꿇고 푸시다운',
        'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-kneeling-push-down-with-shave/',
      ),
      chairSpring,
    ],
  },
  'world-chair-chair-backward-step-down': {
    concept: 'spring',
    question: '뒷발로 페달을 내릴 때 앞무릎은 어떻게 움직이나요?',
    explanation:
      '앞무릎을 조금씩 굽히면 몸이 낮아지며 뒷발로 페달을 누르게 돼요. 이때 스프링은 페달이 내려가는 방향에 저항하고, 다시 올라올 때는 뒷발을 받쳐 줘요.',
    anchor: '좌면을 딛는 앞발과 손잡이를 잡은 손',
    moving: '앞무릎과 뒤쪽 페달',
    phases: [
      '강사와 오르내리기를 익힌 뒤 보조를 받아 앞발은 좌면에, 뒷발은 페달에 둬요.',
      '손잡이를 잡고 앞무릎을 굽혀 뒷발과 페달을 함께 내려요.',
      '앞발로 좌면을 고르게 밀고 뒷발로 페달을 느끼며 일어나요.',
    ],
    check: '내려가다가 뒷발로 급히 바닥을 찾거나 앞발 뒤꿈치가 들리면 멈춰요.',
    cue: '앞무릎을 천천히 접어 뒷발 높이를 낮춰요.',
    sources: [balance, gratz, chairSpring],
  },
  'world-chair-chair-side-lying-pedal-press': {
    concept: 'support',
    question: '옆으로 누워 페달을 누르면 왜 위쪽 골반이 뒤로 가나요?',
    explanation:
      '위 다리로 페달을 더 멀리 밀려고 하면 몸까지 뒤로 구르기 쉬워요. 좌면에 닿은 골반 옆쪽을 기준으로 위 다리만 움직이는 범위를 찾아요.',
    anchor: '아래쪽 골반과 몸통을 받치는 팔',
    moving: '위쪽 다리와 페달',
    phases: [
      '강사의 도움을 받아 옆으로 누워 위쪽 발을 페달에 놓아요.',
      '양쪽 골반을 포갠 채 위 다리를 펴서 페달을 눌러요.',
      '무릎을 굽혀 발이 페달에서 떨어지지 않도록 천천히 올려요.',
    ],
    check: '발을 누를 때 위쪽 어깨가 뒤로 넘어가는지 확인해요.',
    cue: '골반을 포개고 위쪽 발로만 눌러요.',
    sources: [pelvis, chairSpring],
  },
  'world-chair-chair-side-plank-pedal': {
    concept: 'support',
    question: '사이드 플랭크에서 위쪽 팔을 펴기 전에 무엇을 확인하나요?',
    explanation:
      '아래쪽 손이 닿은 페달은 바닥과 달리 움직일 수 있어요. 체중을 실어도 페달 높이를 유지할 수 있어야 다른 팔을 뻗을 때 몸이 기울지 않는지 볼 수 있어요.',
    anchor: '페달을 누르는 아래쪽 손과 바닥의 발',
    moving: '골반과 위쪽 팔',
    phases: [
      '강사와 바닥에서 옆으로 버티는 연습을 마치고 보조를 받아 페달을 낮춰요.',
      '어깨 아래에 둔 손으로 페달을 누른 채 골반을 들고 반대 팔을 위로 뻗어요.',
      '위쪽 팔을 내린 뒤 강사의 도움을 받아 몸부터 낮추고 페달을 돌려놓아요.',
    ],
    check: '팔을 뻗을 때 페달이 먼저 올라오거나 손목이 흔들리면 보조를 받아 멈춰요.',
    cue: '페달 높이를 지킨 뒤 위쪽 팔을 뻗어요.',
    sources: [balance, chairSpring],
  },
  'world-chair-chair-kneeling-cat': {
    concept: 'articulation',
    question: '바닥에 무릎을 대고 페달을 누르면 등이 어떻게 움직이나요?',
    explanation:
      '골반부터 등을 차례로 말면 양손이 페달 쪽으로 내려가요. 손이 돌아올 때에는 가슴을 앞으로 보내며 윗등의 굽은 모양을 천천히 풀어요.',
    anchor: '바닥에 댄 두 무릎',
    moving: '골반부터 윗등까지 이어지는 척추와 손',
    phases: [
      '체어 앞 바닥에 무릎을 꿇고 두 손을 페달에 놓아요.',
      '골반을 굴려 등을 둥글게 말며 양손으로 페달을 눌러요.',
      '두 손이 올라오는 동안 가슴을 앞으로 뻗어 등을 길게 펴요.',
    ],
    check: '페달이 내려갈 때 팔꿈치만 접히고 등의 모양은 그대로인지 살펴요.',
    cue: '골반부터 등을 말며 양손을 내려요.',
    sources: [curl, chairSpring],
  },
  'world-chair-chair-supine-bridge-pedal': {
    concept: 'articulation',
    question: '브리지를 할 때 페달은 위아래로 움직여도 되나요?',
    explanation:
      '이 동작에서는 양발로 페달 높이를 유지한 채 골반만 들어요. 발의 지지가 바뀌지 않으면 등과 골반이 바닥에서 차례로 떨어지는지 느끼기 쉬워요.',
    anchor: '매트에 닿은 윗등과 페달을 누르는 양발',
    moving: '골반과 척추',
    phases: [
      '강사와 바닥에서 브리지를 익힌 뒤 누워서 양발로 페달을 가볍게 눌러요.',
      '페달을 그 자리에 두고 꼬리뼈 쪽부터 골반을 들어요.',
      '윗등부터 차례로 내린 뒤 양발로 페달을 천천히 올려요.',
    ],
    check: '무게가 목으로 쏠리거나 페달이 한쪽으로 들리면 낮게 내려와요.',
    cue: '페달은 가만히, 골반만 천천히 올려요.',
    sources: [hipRoll, chairSpring],
  },
  'world-chair-chair-tricep-sit': {
    concept: 'support',
    question: '체어를 등진 채 페달을 누를 때 팔꿈치는 어느 쪽으로 접나요?',
    explanation:
      '양손이 몸 뒤의 페달에 닿아 있어 팔꿈치를 접으면 페달이 몸 쪽으로 올라와요. 가슴을 세우고 팔꿈치가 뒤를 향하게 두면 어깨가 앞으로 쏠리는지 느끼기 쉬워요.',
    anchor: '바닥에 닿은 엉덩이와 두 손의 접촉',
    moving: '팔꿈치와 페달',
    phases: [
      '체어를 등지고 앉아 강사의 도움을 받아 두 손을 등 뒤 페달에 둬요.',
      '팔꿈치를 뒤로 접었다 펴면서 양손으로 페달을 밀어 내려요.',
      '가슴을 세운 채 팔꿈치를 조금 굽혀 페달을 천천히 올려요.',
    ],
    check: '팔꿈치가 양쪽으로 벌어지고 어깨가 말리면 움직임을 줄여요.',
    cue: '가슴을 세우고 두 팔꿈치를 뒤로 접어요.',
    sources: [movement, shoulder, chairSpring],
  },
  'world-chair-chair-seated-one-arm-press': {
    concept: 'balance',
    question: '체어 옆에 앉아 한 손으로 누르면 어느 쪽 엉덩이가 가벼워지나요?',
    explanation:
      '몸이 페달 쪽으로 기울면 반대쪽 엉덩이에 실린 무게가 줄어요. 그쪽 엉덩이가 바닥에 닿는 느낌을 남겨 두면 한 손으로 닿는 범위를 찾기 쉬워요.',
    anchor: '바닥에 닿은 양쪽 엉덩이',
    moving: '가까운 쪽 팔과 페달',
    phases: [
      '체어 옆 바닥에 앉아 가까운 쪽 손을 페달에 얹어요.',
      '가슴을 세운 채 손바닥으로 페달을 조금 눌러요.',
      '반대쪽 엉덩이를 그대로 두고 페달을 천천히 되돌려요.',
    ],
    check: '내려가는 손 쪽으로 고개까지 기울어지는지 살펴요.',
    cue: '먼 쪽 엉덩이는 남겨 두고 가까운 손만 내려요.',
    sources: [balance, chairSpring],
  },
  'world-chair-chair-scapular-isolations': {
    concept: 'support',
    question: '팔꿈치를 펴고도 페달을 조금 움직일 수 있나요?',
    explanation:
      '날개뼈는 갈비뼈를 따라 움직일 수 있어요. 팔꿈치를 편 상태에서 손바닥으로 페달을 밀면 팔 길이를 바꾸지 않고도 어깨와 가슴 사이의 위치가 달라져요.',
    anchor: '좌면에 닿은 몸통과 편 팔꿈치',
    moving: '날개뼈와 페달',
    phases: [
      '강사의 도움을 받아 좌면에 엎드리고 두 손으로 페달을 짚어요.',
      '팔꿈치를 길게 둔 채 두 손으로 가볍게 밀어 페달을 조금 내려요.',
      '목을 길게 둔 채 손에 실린 힘을 조금 덜어 페달을 되돌려요.',
    ],
    check: '페달을 더 내리려다 팔꿈치를 굽히거나 목을 앞으로 빼는지 확인해요.',
    cue: '팔 길이는 그대로 두고 날개뼈의 움직임을 느껴요.',
    sources: [shoulder, chairSpring],
  },
  'world-chair-chair-prone-press-up': {
    concept: 'extension',
    question: '스완 푸시업에서 팔꿈치를 폈을 때 가슴은 어느 쪽으로 가나요?',
    explanation:
      '양손으로 페달을 밀면 팔꿈치가 펴지며 상체를 받칠 수 있어요. 가슴을 앞으로 멀리 보내면 팔의 움직임에 맞춰 윗등도 조금 펴져요.',
    anchor: '좌면의 배와 골반',
    moving: '팔꿈치와 윗등',
    phases: [
      '강사와 짧게 등을 펴는 준비 동작을 한 뒤 엎드려 페달에 두 손을 얹어요.',
      '팔꿈치를 몸 가까이에 두고 페달을 눌러 가슴을 앞으로 들어요.',
      '팔꿈치를 뒤로 굽히며 페달이 돌아오는 속도에 맞춰 가슴을 낮춰요.',
    ],
    check: '페달을 눌렀을 때 가슴이 멈추고 턱만 들리는지 봐요.',
    cue: '팔꿈치를 뒤로 접고 가슴은 앞으로 보내요.',
    sources: [shoulder, neck, chairSpring],
  },
  'world-chair-chair-side-body-twist': {
    concept: 'rotation',
    question: '옆으로 누워 가슴을 바닥 쪽으로 돌릴 때 골반도 따라가나요?',
    explanation:
      '골반 옆을 좌면에 받친 채 가슴을 돌리면 어깨선과 골반이 향하는 방향이 달라져요. 골반까지 따라 구르면 몸통 전체가 한 덩어리로 돌아가요.',
    anchor: '좌면에 닿은 골반 옆과 아래쪽 손',
    moving: '갈비뼈와 위쪽 팔',
    phases: [
      '강사와 옆으로 버티기를 연습한 뒤 보조를 받아 손을 페달에 둬요.',
      '다리를 길게 둔 채 아래쪽 손으로 페달을 누르며 가슴을 바닥 쪽으로 조금 돌려요.',
      '페달을 천천히 올리며 가슴을 옆으로 다시 열어요.',
    ],
    check: '골반이 먼저 돌아가거나 손이 페달 가장자리로 밀리면 도움을 받아 멈춰요.',
    cue: '골반 옆을 붙이고 가슴만 바닥 쪽으로 돌려요.',
    sources: [turn, chairSpring],
  },
  'world-chair-chair-standing-pump-back': {
    concept: 'balance',
    question: '뒤에 있는 페달을 누를 때 앞발은 어디를 딛고 있나요?',
    explanation:
      '바닥의 앞발이 몸의 중심을 받치고 뒷발은 페달 높이에 따라 움직여요. 뒷발을 멀리 밀면서 앞발 뒤꿈치가 들리면 몸 전체가 앞으로 이동했다는 신호예요.',
    anchor: '바닥에 딛는 앞발',
    moving: '페달 위의 뒷다리',
    phases: [
      '강사의 도움을 받아 체어를 등지고 서서 뒷발의 앞쪽을 페달에 대요.',
      '가슴을 길게 두고 앞발로 균형을 잡으며 뒷발로 페달을 눌러요.',
      '골반을 정면에 두고 뒷무릎을 굽혀 페달을 올려요.',
    ],
    check: '발밑을 보려고 허리를 돌리면 강사와 뒷발 위치를 다시 확인해요.',
    cue: '앞발로 서서 뒷발로 페달을 눌러요.',
    sources: [balance, chairSpring],
  },
  'world-chair-chair-single-leg-squat': {
    concept: 'hinge',
    question: '한 발 스쿼트에서 왜 엉덩이를 뒤로 보내나요?',
    explanation:
      '좌면에 올린 다리의 고관절을 접으면 무릎을 굽히는 동안 골반이 뒤로 움직여요. 가슴과 골반의 기울기를 맞추면 페달 쪽 발에 갑자기 기대는지 살필 수 있어요.',
    anchor: '좌면 위의 발바닥',
    moving: '앞쪽 고관절과 무릎',
    phases: [
      '강사와 바닥에서 한 발 지지를 익힌 뒤 보조를 받아 한 발은 좌면에, 한 발은 페달에 둬요.',
      '앞발을 고르게 누르고 엉덩이를 뒤로 조금 보내며 무릎을 접어요.',
      '앞발로 좌면을 밀어 몸을 다시 세워요.',
    ],
    check: '앉을 때 무릎이 발 안쪽으로 쏠리거나 페달을 급히 밟는다면 보조를 받아 멈춰요.',
    cue: '좌면 위 발에 무게를 남기고 골반을 뒤로 보내요.',
    sources: [balance, movement, chairSpring],
  },
  'world-chair-chair-bear-hover-pedal': {
    concept: 'support',
    question: '네발 자세에서 무릎만 들었는데 왜 페달도 움직일까요?',
    explanation:
      '두 무릎이 바닥을 떠나면 몸을 받치는 곳은 손과 발끝으로 줄어요. 손에 실리는 힘이 달라지면 눌러 둔 페달 높이도 달라질 수 있어요.',
    anchor: '페달 위의 두 손과 바닥의 발끝',
    moving: '두 무릎과 골반',
    phases: [
      '강사와 페달을 낮춰 고정하는 연습을 하고 바닥에 무릎과 발끝을 대요.',
      '페달 높이를 유지하며 무릎을 바닥에서 조금만 떼요.',
      '무릎부터 바닥에 대고 손으로 페달이 올라오는 속도를 조절해요.',
    ],
    check: '페달이 먼저 올라오거나 등이 갑자기 꺼질 때는 무릎을 내려요.',
    cue: '페달은 그대로 두고 무릎만 살짝 띄워요.',
    sources: [balance, chairSpring],
  },
  'world-chair-chair-kneeling-one-arm-press': {
    concept: 'balance',
    question: '무릎을 세운 자세에서 한 손으로 페달을 누르면 왜 몸이 옆으로 기울까요?',
    explanation:
      '한 손에 힘이 실리면 골반도 그쪽으로 옮겨 가기 쉬워요. 양쪽 무릎으로 바닥을 고르게 누르면 어깨와 골반의 위치가 달라지는지 확인할 수 있어요.',
    anchor: '바닥에 댄 두 무릎과 골반',
    moving: '한쪽 팔과 페달',
    phases: [
      '체어 옆에 무릎을 꿇고 골반을 무릎 위로 세워 한 손을 페달에 둬요.',
      '반대쪽 옆구리 길이를 지키며 가까운 손으로 조금 눌러요.',
      '어깨가 귀 옆으로 밀리기 전까지 페달을 올려요.',
    ],
    check: '페달과 먼 쪽 무릎이 바닥에서 뜨는지 살펴요.',
    cue: '두 무릎으로 고르게 받치며 한 손으로 눌러요.',
    sources: [balance, chairSpring],
  },
  'world-chair-chair-mountain-climber-handsfree': {
    concept: 'balance',
    segment: '강사의 보조를 받아 두 팔을 들고 올라서는 구간',
    question: '손잡이를 놓는 변형에서는 무엇으로 중심을 잡나요?',
    explanation:
      '손잡이의 지지가 사라지면 좌면을 딛는 앞발과 페달 위 뒷발이 몸을 함께 받쳐요. 발 위치를 먼저 잡고 양팔을 움직여도 앞무릎 방향이 유지되는지 확인해요.',
    anchor: '좌면을 딛는 앞발과 페달 위의 뒷발',
    moving: '앞다리와 몸통',
    phases: [
      '강사와 손잡이를 잡고 오르내리기를 익혀요. 강사가 몸을 받쳐 줄 때만 팔을 들어요.',
      '앞발로 좌면을 밀며 양팔을 든 채 몸을 조금 세워요.',
      '강사의 도움을 받아 천천히 내려와 손잡이를 다시 잡아요.',
    ],
    check: '팔을 들 때 몸이 흔들리면 손잡이를 잡은 동작으로 돌아가요.',
    cue: '앞발을 고르게 딛고 무릎 방향을 지켜요.',
    sources: [balance, chairSpring],
  },
  'world-chair-fusion-mobility-chair-spinal-wave': {
    concept: 'articulation',
    question: '페달을 누르며 등을 말고 나면 어느 쪽부터 다시 펴나요?',
    explanation:
      '골반부터 등을 말아 내려가면 윗등이 마지막에 둥글어져요. 아래에서 가슴을 먼저 앞으로 보내면 허리를 꺾지 않고 등 위쪽부터 펴는 순서를 느껴 볼 수 있어요.',
    anchor: '바닥에 닿은 무릎과 페달을 짚은 두 손',
    moving: '골반과 윗등',
    phases: [
      '체어 앞 바닥에 무릎을 꿇고 양손을 페달에 올려요.',
      '골반부터 천천히 등을 말아 페달을 내린 뒤 가슴을 앞쪽으로 보내요.',
      '페달을 따라 가슴을 들어 올리며 길게 편 등으로 돌아와요.',
    ],
    check: '머리부터 뒤로 젖히지 않고 가슴이 움직인 다음 시선이 따라오는지 봐요.',
    cue: '골반부터 말고 가슴부터 길게 펴요.',
    sources: [curl, neck, chairSpring],
  },
  'specialty-chair-split-chair-reciprocal-seated-footwork': {
    concept: 'spring',
    question: '두 페달이 서로 지나갈 때 왜 올라오는 발도 계속 눌러야 하나요?',
    explanation:
      '아래로 누르는 발에는 스프링이 저항하고 반대편 스프링은 페달을 위로 당겨요. 올라오는 쪽 발에도 힘을 조금 남기면 두 페달이 비슷한 속도로 지나갈 수 있어요.',
    anchor: '좌면에 닿은 양쪽 엉덩이',
    moving: '번갈아 움직이는 발과 두 페달',
    phases: [
      '강사와 페달이 따로 움직이는지 확인하고 양발의 앞부분을 하나씩 올려요.',
      '한 발을 누르면서 반대쪽은 페달의 상승 속도를 조절해요.',
      '두 페달이 나란해지는 높이를 지나 반대 방향으로 천천히 바꿔요.',
    ],
    check: '한쪽 페달이 위에서 부딪히는 소리가 나면 교대하는 속도를 줄여요.',
    cue: '내리는 발과 올라오는 발의 속도를 맞춰요.',
    sources: [pelvis, chairSpring, gratz],
  },
  'specialty-chair-split-chair-prone-reciprocal-swimming': {
    concept: 'rotation',
    question: '엎드려 두 페달을 번갈아 누를 때 가슴은 어느 쪽으로 돌아가나요?',
    explanation:
      '한 손을 누르면 반대쪽 팔꿈치가 올라오면서 그쪽 가슴이 조금 열려요. 배와 골반을 좌면에 대고 있으면 상체만 돌아가는지 확인할 수 있어요.',
    anchor: '좌면에 닿은 배와 골반',
    moving: '두 팔과 갈비뼈',
    phases: [
      '강사와 분리 페달을 확인하고 보조를 받아 엎드려 손을 하나씩 짚어요.',
      '한쪽 손을 누르며 반대편 팔꿈치와 가슴을 조금 들어요.',
      '가슴을 가운데로 돌린 뒤 양손의 역할을 바꿔요.',
    ],
    check: '가슴이 돌아갈 때 다리가 엇갈려 들리거나 골반이 구르는지 살펴요.',
    cue: '한 손을 누르며 반대쪽 가슴을 살짝 열어요.',
    sources: [turn, chairSpring],
  },
  'specialty-chair-split-chair-supine-bridge-alternating-heel-press': {
    concept: 'support',
    question: '브리지에서 두 발을 교대로 움직일 때 골반 높이는 어떻게 지키나요?',
    explanation:
      '발이 닿은 두 페달이 서로 다른 높이로 이동하면 골반도 한쪽으로 기울기 쉬워요. 윗등을 바닥에 고르게 댄 채 한쪽 뒤꿈치부터 조금 움직여 골반을 유지할 수 있는 범위를 찾아요.',
    anchor: '바닥에 닿은 윗등과 올린 골반',
    moving: '뒤꿈치와 나뉜 두 페달',
    phases: [
      '강사와 양발 브리지를 익히고 분리 페달에 뒤꿈치를 하나씩 올려 골반을 들어요.',
      '골반을 나란히 둔 채 한쪽 뒤꿈치로 조금 누르고 반대쪽은 천천히 올려요.',
      '두 발의 역할을 바꾼 뒤 페달을 멈추고 골반을 천천히 내려요.',
    ],
    check: '엉덩이 한쪽이 바닥으로 처지면 두 발로 페달을 멈추고 강사의 도움을 받아 내려와요.',
    cue: '양쪽 골반 높이는 같게 두고 뒤꿈치만 바꿔 눌러요.',
    sources: [hipRoll, pelvis, chairSpring],
  },
} as const satisfies Readonly<Record<string, MovementLesson>>;
