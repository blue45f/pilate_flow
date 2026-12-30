import type { MovementLesson } from '../types';
import { matSources as s } from './sources';

export const fusionPractice: Readonly<Record<string, MovementLesson>> = {
  'world-mat-fusion-barre-mat-wide-plie-arms': {
    concept: 'lever',
    question: '토닝볼을 옆으로 들었을 때 왜 어깨에 힘이 더 들까요?',
    explanation:
      '같은 공도 팔을 옆으로 길게 펼수록 어깨에서 공까지의 가로 거리가 늘어요. 팔의 높이를 조금 낮추고 무릎을 굽힌 자세가 어떻게 달라지는지 비교해요.',
    anchor: '넓게 디딘 양발',
    moving: '굽히는 무릎과 공을 든 두 팔',
    phases: [
      '두 발을 넓게 벌려 발끝을 바깥으로 열고 토닝볼을 들어요.',
      '내쉬며 무릎을 발끝 방향으로 굽히고 팔을 옆으로 벌려요.',
      '짧은 움직임을 여덟 번 이어 간 뒤 몸을 곧게 세워요.',
    ],
    check: '목 옆이 짧아지거나 어깨가 피곤하면 공을 내려놓고 맨손으로 이어 가요.',
    cue: '팔 높이를 낮추면 어깨가 더 편한가요?',
    sources: [s.balance, s.lever],
  },
  'world-mat-fusion-barre-mat-pretzel-glute': {
    concept: 'support',
    question: '뒤쪽 무릎을 들 때 몸이 옆으로 기울지 않나요?',
    explanation:
      '접은 뒷다리를 들면 다리가 받치던 무게가 앞쪽으로 옮겨가요. 앞의 손끝에 갑자기 힘이 실리는지 살피면 다리를 어느 높이까지 들지 정하기 쉬워요.',
    anchor: '앞쪽 엉덩이와 손끝',
    moving: '접은 뒷다리의 무릎과 발목',
    phases: [
      '두 무릎을 앞뒤로 접어 Z자로 앉고 손끝을 앞쪽 바닥에 대요.',
      '내쉬며 뒤쪽 무릎과 발목을 같은 높이로 조금 들어요.',
      '몸을 옆으로 넘기지 않는 범위에서 뒤로 짧게 밀고 돌아와요.',
    ],
    check: '엉덩이 옆이 뭉치면 다리를 덜 들어요. 손에 몸의 무게를 다 싣지 않아요.',
    cue: '뒤쪽 무릎과 발목을 함께 들어 볼까요?',
    sources: [s.hip, s.stability],
  },
  'world-mat-fusion-barre-mat-passe-releve': {
    concept: 'heel',
    question: '뒤꿈치를 들면 바닥에 남는 곳은 어디인가요?',
    explanation:
      '한 발로 선 채 뒤꿈치까지 들면 몸을 받치는 곳이 앞꿈치 쪽으로 좁아져요. 뒤꿈치가 바닥에 있을 때와 들렸을 때의 흔들림을 비교해요.',
    anchor: '바닥에 남은 앞꿈치',
    moving: '든 다리와 지지하는 발의 뒤꿈치',
    phases: [
      '정면 한 곳을 보고 한 발끝을 반대쪽 무릎 옆에 대요.',
      '골반 높이를 맞추고 지지하는 발의 앞꿈치로 바닥을 디뎌요.',
      '안정되면 내쉬며 뒤꿈치를 조금 들고 균형을 잡은 뒤 내려요.',
    ],
    check: '흔들리면 뒤꿈치를 바닥에 둔 채 한 발로 서는 연습부터 해요.',
    cue: '뒤꿈치를 내렸을 때와 비교해 봐요.',
    sources: [s.balance, s.stability],
  },
  'world-mat-fusion-athletic-mat-single-leg-rdl': {
    concept: 'hinge',
    question: '한 다리로 기울 때 뒤쪽 골반이 열리나요?',
    explanation:
      '몸통과 뒷다리를 한 줄로 움직이면 앞다리와 몸통 사이의 각도가 변해요. 양쪽 골반이 바닥을 향하는지 보면 뒤쪽 다리를 들어 올리며 몸이 같이 돌아가는지 알 수 있어요.',
    anchor: '바닥을 딛는 한쪽 발',
    moving: '앞으로 기운 몸통과 뒤로 뻗는 다리',
    phases: [
      '가벼운 토닝볼을 들고 한 발바닥을 넓게 디뎌요.',
      '들이쉬며 엉덩이를 뒤로 보내고 몸을 기울이는 만큼 뒷다리를 뻗어요.',
      '내쉬며 바닥을 밀어 몸을 세워요.',
    ],
    check: '뒷골반이 위로 열리기 전에 멈춰요. 흔들리면 뒷발끝을 살짝 내려놓아요.',
    cue: '등과 뒷다리가 같이 움직이나요?',
    sources: [s.rdl, s.hinge],
  },
  'world-mat-fusion-athletic-mat-birddog-dumbbell-row': {
    concept: 'support',
    question: '팔꿈치를 당길 때 가슴은 계속 바닥을 향하나요?',
    explanation:
      '한 손과 반대쪽 무릎에 무게가 실리면 두 지점을 이은 사선을 중심으로 몸이 기울기 쉬워요. 가슴과 골반의 방향을 같이 보면 팔만 당겼는지 구분할 수 있어요.',
    anchor: '한 손바닥과 반대쪽 무릎',
    moving: '아령을 든 팔과 뒤로 뻗은 다리',
    phases: [
      '어깨 아래에 손을, 골반 아래에 무릎을 대고 한 손에 가벼운 아령을 들어요.',
      '반대쪽 다리를 뒤로 길게 뻗어 골반 높이에 둬요.',
      '내쉬며 아령을 옆구리로 당기고 들이쉬며 내려요.',
    ],
    check: '지지하는 어깨가 꺼지면 아령을 내려놓고 손바닥으로 바닥을 밀며 자세부터 잡아요.',
    cue: '아령을 올릴 때 가슴 방향을 살펴요.',
    sources: [s.bird, s.stability],
  },
  'world-mat-fusion-athletic-sliders-hamstring-curl': {
    concept: 'slide',
    question: '뒤꿈치를 얼마나 멀리 밀어도 골반 높이가 유지되나요?',
    explanation:
      '발을 멀리 밀수록 무릎이 펴지면서 엉덩이와 뒤꿈치 사이가 멀어져요. 움직임을 되돌릴 수 있는 거리에서 다리를 접어 보세요.',
    anchor: '양팔과 어깨뼈',
    moving: '슬라이더 위의 뒤꿈치와 무릎',
    phases: [
      '바로 누워 뒤꿈치 아래에 슬라이더를 놓고 골반을 들어요.',
      '들이쉬며 두 발을 천천히 멀리 밀어요.',
      '내쉬며 골반 높이를 유지하고 뒤꿈치를 당겨 와요.',
    ],
    check: '허벅지 뒤가 뭉치면 골반을 먼저 내려놓고 두 발을 천천히 되돌려요. 목으로 버티지 않아요.',
    cue: '발을 당길 때 골반이 먼저 내려가나요?',
    sources: [s.spine, s.lever],
  },
  'world-mat-fusion-athletic-loopband-clamshell': {
    concept: 'rotation',
    question: '위쪽 무릎이 열릴 때 골반도 뒤로 넘어가나요?',
    explanation:
      '골반이 함께 뒤로 돌면 무릎은 더 높게 올라가요. 앞손으로 골반을 짚고 뒤꿈치를 맞대면 허벅지만 돌아가는 구간을 구별할 수 있어요.',
    anchor: '포갠 골반과 맞댄 뒤꿈치',
    moving: '위쪽 허벅지와 무릎',
    phases: [
      '무릎 위에 고리 밴드를 두르고 옆으로 누워 두 무릎을 굽혀요.',
      '뒤꿈치를 붙이고 내쉬며 위쪽 무릎을 열어요.',
      '잠깐 멈췄다가 들이쉬며 밴드가 다리를 당기는 속도를 늦춰요.',
    ],
    check: '앞손 아래에서 골반이 뒤로 굴러가면 무릎을 덜 벌려요.',
    cue: '골반에 댄 손이 따라 움직이나요?',
    sources: [s.band, s.stretch],
  },
  'world-mat-fusion-athletic-toningball-upper-combo': {
    concept: 'lever',
    segment: '팔꿈치 접기와 옆으로 들기',
    question: '같은 공을 들었는데 어느 구간에서 더 무겁게 느껴지나요?',
    explanation:
      '팔꿈치를 접으면 공이 몸 가까이 오고 옆으로 들면 공이 어깨에서 가로로 멀어져요. 팔을 옆으로 든 순간과 머리 위로 뻗을 때의 차이를 느껴요.',
    anchor: '양발과 골반 위에 세운 몸통',
    moving: '공을 든 두 팔',
    phases: [
      '가벼운 토닝볼을 들고 팔꿈치를 굽혀 공을 몸 가까이 가져와요.',
      '어깨가 올라가지 않는 높이로 두 팔을 옆으로 들어요.',
      '허리가 젖혀지지 않도록 팔을 위로 뻗었다가 천천히 내려요.',
    ],
    check: '팔을 올리며 아래 갈비뼈가 뜨면 공을 몸쪽에 가깝게 두고 높이를 낮춰요.',
    cue: '공이 몸에서 멀어질 때와 가까울 때를 비교해요.',
    sources: [s.raise, s.lever],
  },
  'world-mat-fusion-athletic-bosu-single-leg-reach': {
    concept: 'balance',
    question: '발끝을 어느 쪽으로 뻗을 때 돔이 가장 많이 흔들리나요?',
    explanation:
      '한쪽 발을 멀리 내밀면 몸의 중심도 그쪽으로 옮겨갈 수 있어요. 앞과 옆, 뒤에서 같은 거리를 시도하기보다 지지하는 발이 편한 거리를 각각 찾아요.',
    anchor: '돔 중앙을 딛는 한 발',
    moving: '앞과 옆, 뒤로 뻗는 발끝',
    phases: [
      '벽이나 바를 짚고 돔 가운데에 한 발을 둬요.',
      '무릎을 부드럽게 풀고 반대 발끝을 앞과 옆, 뒤에 가볍게 대요.',
      '한 방향이 끝날 때마다 가운데로 돌아와 균형을 다시 잡아요.',
    ],
    check: '발목이 크게 흔들리면 지지대를 잡고 발끝을 더 가까운 곳에 대요.',
    cue: '방향을 바꾸기 전에 먼저 중심을 찾아요.',
    sources: [s.standing, s.bosu, s.stability],
  },
  'world-mat-fusion-athletic-bosu-mountain-climber': {
    concept: 'support',
    question: '무릎을 바꿀 때 보수의 양쪽 높이도 달라지나요?',
    explanation:
      '고정된 바닥과 달리 손으로 누르는 곳이 움직일 수 있어요. 번갈아 무릎을 당기는 동안 두 손의 압력이 바뀌는 시점을 확인해요.',
    anchor: '보수 양옆을 짚은 두 손',
    moving: '가슴 쪽으로 당기는 무릎',
    phases: [
      '강사와 보수를 둘 방향과 손잡이를 확인하고 플랭크를 먼저 잡아요.',
      '내쉬며 한쪽 무릎을 가슴 가운데로 천천히 당겨요.',
      '두 손으로 고르게 받치며 반대 무릎으로 바꿔요.',
    ],
    check: '양옆이 기울거나 손목이 불편하면 무릎 당기기를 멈추고 지지부터 다시 잡아요.',
    cue: '한 발을 뗄 때 두 손의 무게를 비교해요.',
    sources: [s.bosu, s.climb],
  },
  'world-mat-fusion-athletic-copenhagen-mat': {
    concept: 'support',
    segment: '아래 무릎을 댄 준비 자세',
    question: '옆으로 누웠을 때 위쪽 다리가 몸을 어떻게 받치나요?',
    explanation:
      '위쪽 정강이나 발을 받침에 올리면 그쪽 허벅지 안쪽으로 받침을 누를 수 있어요. 아래 무릎을 바닥에 남겨 두면 몸을 받치는 곳이 하나 더 생겨요.',
    anchor: '아래 팔뚝과 위쪽 다리 안쪽',
    moving: '옆으로 들리는 골반',
    phases: [
      '강사와 받침이 밀리지 않는지 확인해요. 옆으로 누워 위쪽 정강이를 받침에 올려요.',
      '아래 무릎을 바닥에 둔 채 위쪽 다리로 받침을 가볍게 눌러요.',
      '내쉬며 골반을 들어 가슴과 골반이 같은 쪽을 보게 해요.',
    ],
    check: '다리 안쪽이나 어깨가 부담스러우면 아래 무릎을 떼지 말고 누르는 준비 단계까지만 해요.',
    cue: '위쪽 다리가 받침에 닿는 곳을 느껴요.',
    sources: [s.plank, s.stability],
  },
  'world-mat-fusion-mobility-9090-hip-switch': {
    concept: 'rotation',
    question: '무릎이 반대쪽으로 넘어가면 두 허벅지는 어떻게 돌아가나요?',
    explanation:
      '앞다리와 뒷다리는 서로 다른 방향으로 돌아가 있어요. 양쪽 무릎이 반대편으로 넘어가면 두 다리의 역할이 바뀌어요.',
    anchor: '바닥에 두는 두 뒤꿈치',
    moving: '안팎으로 돌아가는 양쪽 허벅지',
    phases: [
      '앞뒤 무릎을 직각에 가깝게 접고 앉아요.',
      '들이쉬며 무릎을 세우고 뒤꿈치를 중심으로 방향을 바꿔요.',
      '내쉬며 반대편으로 무릎을 천천히 내려요.',
    ],
    check: '무릎을 바닥에 억지로 누르지 않아요. 몸이 뒤로 넘어가면 손으로 뒤를 짚어요.',
    cue: '이번에는 어느 쪽 다리가 앞에 왔나요?',
    sources: [s.hip],
  },
  'world-mat-fusion-mobility-9090-shinbox-lift': {
    concept: 'hinge',
    question: '앉았다가 정강이로 밀어 일어날 때 어디가 펴지나요?',
    explanation:
      '골반이 앞쪽 위로 움직이면 몸통과 허벅지 사이의 각도가 커져요. 허리만 젖히지 않도록 골반과 가슴이 함께 이동하는지 살펴요.',
    anchor: '매트에 닿은 두 정강이',
    moving: '앞쪽 위로 이동하는 골반',
    phases: [
      '두 무릎을 앞뒤로 접고 앉아 정강이가 닿는 곳을 확인해요.',
      '내쉬며 정강이로 매트를 밀어 골반을 앞쪽 위로 들어요.',
      '잠시 머문 뒤 들이쉬며 고관절을 접어 천천히 앉아요.',
    ],
    check: '무릎 아래에 쿠션을 받쳐요. 불편하면 일어나지 않고 앉은 자세까지만 확인해요.',
    cue: '정강이를 딛고 골반이 앞으로 오나요?',
    sources: [s.hip, s.hinge],
  },
  'world-mat-fusion-mobility-worlds-greatest-stretch': {
    concept: 'rotation',
    segment: '런지에서 가슴 돌리기',
    question: '런지에서 팔을 들 때 가슴도 함께 돌아가나요?',
    explanation:
      '팔은 어깨에서만 움직일 수도 있어요. 앞발이 향하는 쪽을 기준으로 가슴이 어느 쪽을 보는지 살피면 몸통의 회전을 구분할 수 있어요.',
    anchor: '앞발과 바닥을 짚은 한 손',
    moving: '돌아가는 가슴과 천장으로 뻗는 팔',
    phases: [
      '런지에서 두 손을 앞발 안쪽에 짚어요. 뒷무릎은 바닥에 둬도 돼요.',
      '들이쉬며 앞발 쪽 팔꿈치를 발목 가까이 낮춰요.',
      '내쉬며 가슴을 돌려 팔을 위로 편 뒤 손을 짚고 엉덩이를 뒤로 보내요.',
    ],
    check: '팔꿈치를 바닥까지 밀어 넣지 않아요. 손목이 불편하면 짚은 손 아래에 블록을 받쳐요.',
    cue: '팔을 들 때 가슴의 방향도 확인해요.',
    sources: [s.lunge, s.turn],
  },
  'world-mat-fusion-mobility-pigeon-hip-release': {
    concept: 'hinge',
    question: '앞쪽 엉덩이를 받치면 몸을 숙이기가 어떻게 달라질까요?',
    explanation:
      '한쪽 골반이 바닥에 닿지 않으면 그쪽으로 몸이 기울기 쉬워요. 비어 있는 자리를 받치면 몸을 앞으로 굽힐 때 좌우의 차이를 살펴볼 수 있어요.',
    anchor: '앞쪽 엉덩이와 뒷다리',
    moving: '골반에서 앞으로 기우는 몸통',
    phases: [
      '앞쪽 정강이를 편안한 각도로 접고 반대 다리는 뒤로 길게 뻗어요.',
      '필요하면 앞쪽 엉덩이 아래에 접은 수건을 두고 들이쉬며 등을 세워요.',
      '길게 내쉬며 등과 목을 늘여 앞으로 조금 숙여요.',
    ],
    check: '무릎이 불편하면 바로 풀어요. 앞 정강이의 각도를 억지로 맞추지 않아요.',
    cue: '받침을 놓고 두 골반 높이를 비교해요.',
    sources: [s.pigeonPose, s.hinge],
  },
  'world-mat-fusion-mobility-thoracic-windmill': {
    concept: 'rotation',
    question: '큰 반원을 그릴 때 위쪽 무릎은 그대로 있나요?',
    explanation:
      '무릎이 뒤로 밀리면 골반도 함께 돌아가기 쉬워요. 위쪽 무릎에 받침을 두면 가슴을 돌리는 동안 골반이 얼마나 따라오는지 살필 수 있어요.',
    anchor: '받침 위 무릎과 골반',
    moving: '머리 위로 도는 팔과 가슴',
    phases: [
      '옆으로 누워 위쪽 무릎을 롤러나 블록에 올려요.',
      '들이쉬며 위쪽 팔로 머리 위를 지나 등 뒤까지 반원을 그려요.',
      '가슴이 편하게 열린 곳에서 길게 내쉬며 돌아와요.',
    ],
    check: '손이나 어깨가 바닥에 닿지 않아도 괜찮아요. 누르지 말고 팔을 편한 높이에 둬요.',
    cue: '팔이 지나갈 때 무릎은 받침 위에 있나요?',
    sources: [s.turn, s.campus],
  },
};
