import type { MovementLesson } from '../types';
import {
  opc,
  gratz,
  cadillacBar,
  springTorque,
  cadillacCircles,
  cadillacLegWork,
  breathing,
  pelvis,
  tilt,
  movement,
  hipRoll,
  ribCage,
  cadillacArmPress,
  turn,
  shoulder,
  balance,
  neck,
  cadillacRollBack,
  cadillacTeaser,
  cadillacSides,
  cadillacStandingChest,
  cadillacCat,
  cadillacScissors,
  cadillacGear,
  curl,
  cadillacPunch,
  floorSupport,
  clamPelvis,
  arms,
  cadillacHeli,
} from './sources';

const lowerBarSafety = {
  scope: 'equipment',
  label: '밸런스드 바디 · 캐딜락 하단 스프링과 안전 체인',
  url: 'https://contrology.pilates.com/products/cadillac-safety-chain-push-through-bar',
} as const;

const parakeet = {
  scope: 'exercise',
  label: '밸런스드 바디 · 패러킷에서 무릎 굽혔다 펴기',
  url: 'https://s3.amazonaws.com/s3.pilates.com/resources/15454_TrapTable_CE_CompleteManual%206-24-21.pdf#page=19',
} as const;

export const cadillacLessons = {
  'expanded-cadillac-standing-butterfly': {
    concept: 'side-bend',
    question: '한 손을 머리 위로 넘길 때 다른 손은 어디로 가나요?',
    explanation:
      '한 팔이 위로 뻗는 동안 반대쪽 팔이 뒤쪽 아래로 길어져요. 양손으로 손잡이를 고르게 밀면 아래쪽 팔을 놓치지 않고 옆구리를 따라 몸을 기울일 수 있어요.',
    anchor: '바닥에 닿은 두 발',
    moving: '옆구리와 서로 반대로 뻗는 두 팔',
    phases: [
      '스프링을 등지고 서서 양손에 손잡이를 쥔 채 팔을 벌려요.',
      '한 팔은 뒤쪽 아래로 보내고 다른 팔은 머리 위로 넘겨 옆으로 기울여요.',
      '두 팔을 양옆으로 다시 펼치면서 몸통을 세워요.',
    ],
    check: '머리 위로 손을 넘길 때 아래쪽 손잡이가 갑자기 뒤로 당겨지면 팔을 덜 넘겨요.',
    cue: '위쪽 손과 아래쪽 손을 서로 멀리 보내세요.',
    sources: [
      opc(
        '캐딜락 스탠딩 버터플라이',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-standing-arm-springs-butterfly/',
      ),
    ],
  },
  'expanded-cadillac-standing-fencing': {
    concept: 'spring',
    question: '펜싱에서 발을 되돌릴 때 왜 팔도 천천히 접나요?',
    explanation:
      '옆으로 내디디며 손잡이를 멀리 밀면 스프링이 늘어나며 손을 기구 쪽으로 당겨요. 되돌아올 때는 이 힘이 손의 이동을 돕기 때문에 팔을 갑자기 풀면 발보다 상체가 먼저 끌려가기 쉬워요.',
    anchor: '바닥에 남은 발',
    moving: '바깥쪽 다리와 두 팔',
    phases: [
      '기구 옆에 서서 강사와 당기는 방향을 확인하고 두 손잡이를 잡아요.',
      '바깥발을 옆으로 디디며 무릎을 굽히고 그 발 방향으로 두 팔을 뻗어요.',
      '바깥발을 끌어오면서 두 팔도 같은 속도로 접어요.',
    ],
    check: '발이 돌아오기 전에 몸이 뒤로 젖혀지면 내딛는 거리를 줄여요.',
    cue: '손과 발이 동시에 돌아오게 해 볼게요.',
    sources: [
      opc(
        '캐딜락 펜싱',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-standing-arm-springs-fencing/',
      ),
      gratz,
    ],
  },
  'expanded-cadillac-roll-back-biceps': {
    concept: 'spring',
    question: '팔꿈치를 접을 때 왜 바가 아래쪽으로 당겨지나요?',
    explanation:
      '스프링이 아래쪽에 연결되면 바를 가슴 쪽으로 올릴수록 스프링이 늘어나요. 바를 내릴 때는 스프링이 아래로 끌어 주므로 손으로 내려가는 속도를 늦춰야 해요.',
    anchor: '두 발과 세운 몸통',
    moving: '팔꿈치와 롤백 바',
    phases: [
      '강사가 아래쪽 연결을 확인한 바를 손바닥이 위로 향하게 잡고 기구를 마주 봐요.',
      '팔꿈치를 굽히면서 팔 전체를 들어 바를 가슴 앞으로 올려요.',
      '바가 갑자기 내려가지 않게 두 팔을 서서히 펴요.',
    ],
    check: '주먹을 어깨 쪽으로만 당기거나 허리를 뒤로 젖히지 않는지 옆에서 살펴봐요.',
    cue: '팔꿈치를 같이 들고 바는 천천히 내려요.',
    sources: [
      opc(
        '롤백 바 바이셉 컬',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-roll-back-bar-bicep-curls/',
      ),
      gratz,
    ],
  },
  'expanded-cadillac-roll-back-shave': {
    concept: 'lever',
    question: '팔을 펼 때 팔꿈치는 어느 방향을 향해야 하나요?',
    explanation:
      '팔꿈치를 양옆으로 벌린 채 펴면 바가 이마 앞에서 사선 위로 움직여요. 더 멀리 뻗으려고 팔꿈치를 모으면 바가 지나가는 길과 어깨의 위치가 함께 달라져요.',
    anchor: '바닥을 딛는 두 발과 골반',
    moving: '양쪽 팔꿈치와 롤백 바',
    phases: [
      '강사와 바의 높이를 맞추고 기구를 등진 채 양손으로 바를 잡아요.',
      '가슴을 세우고 두 팔꿈치를 넓게 유지하며 바를 앞쪽 위로 밀어요.',
      '팔꿈치를 같은 각도로 굽히면서 바를 준비 위치까지 천천히 가져와요.',
    ],
    check: '팔이 다 펴지기 전에 갈비뼈가 앞으로 나오면 그 직전에서 멈춰요.',
    cue: '팔꿈치 사이는 넓게 두고 바를 앞쪽 위로 밀어요.',
    sources: [
      opc(
        '롤백 바 셰이브',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-roll-back-bar-shave/',
      ),
    ],
  },
  'expanded-cadillac-roll-back-zip-up': {
    concept: 'spring',
    question: '바를 내릴 때도 계속 힘을 써야 하나요?',
    explanation:
      '아래에 연결된 스프링은 바를 들어 올릴 때 저항을 주고 내릴 때는 바를 아래로 끌어당겨요. 내리는 동안 손으로 당김을 조절해야 바가 몸 가까이에서 천천히 움직여요.',
    anchor: '바닥에 닿은 두 발과 세운 가슴',
    moving: '양쪽 팔꿈치와 롤백 바',
    phases: [
      '강사와 아래쪽 연결을 확인하고 기구를 마주 보며 손등이 위로 오게 바를 잡아요.',
      '팔꿈치를 양옆으로 벌리며 지퍼를 올리듯 바를 몸 가까이 들어요.',
      '두 팔꿈치를 나란히 내리며 바의 속도를 끝까지 조절해요.',
    ],
    check: '팔꿈치와 함께 어깨가 올라가기 직전의 높이만큼만 바를 들어요.',
    cue: '어깨는 두고 팔꿈치만 양옆으로 들어요.',
    sources: [
      opc(
        '롤백 바 집 업',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-roll-back-bar-zip-up/',
      ),
      gratz,
    ],
  },
  'expanded-cadillac-roll-back-side-arm': {
    concept: 'support',
    question: '한 손으로 바를 움직일 때 골반도 같이 돌아가나요?',
    explanation:
      '기구에 옆으로 서면 스프링이 옆에서 바를 당겨요. 골반을 앞에 둔 채 바를 움직이면 몸이 따라 돌아가지 않고 팔만 이동하는지 확인하기 쉬워요.',
    anchor: '두 발과 정면을 향한 골반',
    moving: '기구 쪽 팔과 롤백 바',
    phases: [
      '기구에 옆으로 서서 강사의 도움을 받아 가까운 손으로 바 가운데를 잡아요.',
      '바를 골반 높이까지 내렸다가 기둥 쪽으로 조금 뻗어요.',
      '가슴은 정면에 두고 바를 올렸다가 몸 쪽으로 당겨 네모를 마쳐요.',
    ],
    check: '한쪽 발이 가벼워지면 네모를 작게 그려 양발에 실리는 힘을 맞춰요.',
    cue: '골반은 앞에 두고 손으로만 네모를 그려요.',
    sources: [
      opc(
        '롤백 바 사이드 암',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-roll-back-bar-side-arm/',
      ),
    ],
  },
  'expanded-cadillac-roll-back-thigh-stretch': {
    concept: 'support',
    question: '뒤로 기울일 때 무릎과 허리 중 어디를 접나요?',
    explanation:
      '무릎을 축으로 기울이면 허벅지와 몸통이 한 줄을 이룬 채 함께 움직여요. 바는 몸을 따라 이동하고 팔로만 당기면 몸통이 먼저 세워져요.',
    anchor: '무릎과 정강이',
    moving: '허벅지와 몸통',
    phases: [
      '강사와 바를 잡을 거리를 정하고 무릎을 꿇은 채 몸을 곧게 세워요.',
      '정강이로 테이블을 누르며 머리부터 무릎까지 한 줄로 뒤로 기울여요.',
      '허벅지와 가슴이 함께 올라오게 하며 처음 자세로 돌아와요.',
    ],
    check: '엉덩이가 뒤꿈치 쪽으로 빠지거나 허리가 꺾이면 뒤로 덜 기울여요.',
    cue: '무릎 위에서 허벅지와 가슴이 같이 기울어요.',
    sources: [
      opc(
        '롤백 바 싸이 스트레치',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-roll-back-bar-thigh-stretch/',
      ),
    ],
  },
  'expanded-cadillac-leg-springs-bicycle': {
    concept: 'hinge',
    question: '한 다리를 언제 접어야 자전거를 타듯 이어질까요?',
    explanation:
      '한쪽 무릎이 몸통으로 가까워질 때 반대쪽 다리는 멀리 뻗어요. 두 다리가 서로 다른 지점을 지나야 발끝이 앞뒤로만 오가지 않고 원을 그려요.',
    anchor: '테이블에 닿은 등과 골반',
    moving: '두 고관절과 무릎',
    phases: [
      '강사와 양발의 고리를 확인하고 누워 무릎을 접은 자세에서 시작해요.',
      '한 발을 길게 내밀면서 반대 무릎을 접어 다리를 번갈아 돌려요.',
      '양다리를 같은 높이에서 나란히 맞춘 뒤 무릎을 함께 접어요.',
    ],
    check: '양 무릎이 동시에 가슴에 가까워진다면 원을 줄이고 다리 하나씩 바꿔요.',
    cue: '한쪽은 접고 다른 쪽은 끝까지 길게 뻗어요.',
    sources: [
      opc(
        '캐딜락 레그 스프링 바이시클',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-leg-springs-bicycle/',
      ),
    ],
  },
  'expanded-cadillac-leg-springs-beats': {
    concept: 'support',
    question: '발뒤꿈치가 만나는 위치는 매번 같은가요?',
    explanation:
      '다리를 벌렸다 모을 때 두 스프링은 각각의 발을 따라 움직여요. 뒤꿈치가 만나는 자리를 보면 양쪽 다리가 같은 폭과 속도로 움직였는지 살필 수 있어요.',
    anchor: '테이블이 받치는 등과 골반',
    moving: '두 허벅지와 뒤꿈치',
    phases: [
      '누운 자세에서 강사와 발 고리를 확인하고 두 다리를 같은 높이로 뻗어요.',
      '골반을 그대로 두고 두 다리를 짧게 벌렸다가 뒤꿈치를 가볍게 모아요.',
      '두 뒤꿈치가 만난 곳에서 멈추고 무릎을 천천히 접어요.',
    ],
    check: '뒤꿈치가 한쪽으로 옮겨 가거나 스프링이 출렁이면 다리를 조금만 벌려요.',
    cue: '두 뒤꿈치가 가운데에서 조용히 만나게 해요.',
    sources: [
      opc(
        '캐딜락 레그 스프링 비츠',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-leg-springs-beats/',
      ),
    ],
  },
  'expanded-cadillac-side-leg-springs-up-down': {
    concept: 'support',
    question: '다리를 들 때 위쪽 허리가 짧아지는 이유가 뭘까요?',
    explanation:
      '다리를 높이 올리려고 위쪽 골반까지 끌어올리면 갈비뼈와 골반 사이가 좁아져요. 두 골반을 포개 두면 고관절에서 다리가 벌어지는 범위를 구분하기 쉬워요.',
    anchor: '테이블 쪽 옆구리와 골반',
    moving: '위쪽 고관절과 다리',
    phases: [
      '강사와 위쪽 발 고리를 확인하고 옆으로 누워 골반을 포개요.',
      '발을 멀리 보내며 골반이 따라 올라가기 전까지 위쪽 다리를 들어요.',
      '골반을 그대로 둔 채 두 다리가 가까워지도록 천천히 내려요.',
    ],
    check: '발을 올릴수록 허리가 접히면 높이를 줄이고 발과 골반 사이를 더 길게 뻗어요.',
    cue: '발끝은 멀리, 골반은 위아래로 나란히 둬요.',
    sources: [
      opc(
        '캐딜락 옆으로 누워 다리 들기',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-side-leg-springs-up-down/',
      ),
    ],
  },
  'expanded-cadillac-kneeling-side-bend': {
    concept: 'side-bend',
    question: '옆으로 기울 때 반대쪽 무릎이 들리면 무엇이 달라지나요?',
    explanation:
      '무릎이 들리면 골반과 몸통이 한꺼번에 바 쪽으로 기울어요. 양쪽 무릎을 계속 누르며 옆구리를 길게 뻗으면 바가 움직이는 만큼 몸통도 옆으로 휘는지 살펴볼 수 있어요.',
    anchor: '양쪽 무릎과 정강이',
    moving: '옆구리와 바를 잡은 팔',
    phases: [
      '강사가 상단 스프링과 안전장치를 확인하면 옆으로 무릎을 꿇고 가까운 손으로 바를 감싸요.',
      '두 무릎을 고르게 누르며 옆구리를 길게 뻗어 바 쪽으로 기울여요.',
      '바를 계속 잡고 옆구리를 세우며 팔과 몸통을 함께 되돌려요.',
    ],
    check: '어깨가 귀에 가까워지거나 한쪽 무릎이 들리면 기울이는 각도를 줄여요.',
    cue: '무릎은 그대로 두고 옆구리부터 길게 뻗어요.',
    sources: [
      opc(
        '푸시스루 바 무릎 꿇고 옆으로 기울이기',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-push-thru-bar-kneeling-side-bend/',
      ),
      cadillacBar,
    ],
  },
  'crawled-cadillac-prone-scapula-swan': {
    concept: 'extension',
    segment: '양손으로 바를 짚고 가슴을 드는 스완 준비 구간',
    question: '바를 잡고 스완을 할 때 가슴은 어느 쪽으로 움직일까요?',
    explanation:
      '손은 바를 따라 움직이고 가슴은 앞쪽을 향해 길어져요. 다리를 멀리 두고 윗등을 펴면 골반이 테이블에 닿은 채로 상체를 들어 올릴 수 있어요.',
    anchor: '테이블에 닿은 골반과 다리',
    moving: '가슴과 윗등, 양팔',
    phases: [
      '등 펴기를 연습한 뒤 강사가 상단 스프링과 안전장치를 확인하면 엎드려 두 손으로 바를 잡아요.',
      '양팔을 길게 두고 가슴을 앞쪽으로 길게 뻗으며 윗등을 펴요.',
      '바를 잡은 두 손의 지지를 유지하며 가슴을 천천히 내려요.',
    ],
    check: '바가 몸을 먼저 끌어올리거나 턱이 들리면 멈추고 강사와 바의 위치를 확인해요.',
    cue: '두 팔은 길게 두고 가슴을 앞으로 보내요.',
    sources: [
      opc(
        '푸시스루 바 스완 준비',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-push-thru-bar-swan-prep/',
      ),
      cadillacBar,
    ],
  },
  'world-cadillac-pushthrough-seated-forward': {
    concept: 'articulation',
    question: '바를 앞으로 보낼 때 왜 등은 뒤쪽으로 둥글게 만드나요?',
    explanation:
      '손이 바를 앞으로 보내는 동안 허리와 등은 뒤쪽으로 둥글어져요. 등을 길게 펴서 숙이기만 할 때와 달리 골반부터 윗등까지 모양이 차례로 바뀌어요.',
    anchor: '기둥에 댄 두 발과 앉은 자리',
    moving: '골반과 척추, 푸시스루 바',
    phases: [
      '강사가 상단 스프링과 안전장치를 확인하면 기둥에 두 발을 대고 양손으로 바를 감싸요.',
      '골반부터 뒤로 굴리고 등을 둥글게 말며 바를 강사가 정한 범위까지만 앞으로 밀어요.',
      '바를 계속 잡고 손의 속도를 늦추며 허리부터 차례로 세워요.',
    ],
    check: '손목만 꺾여 바가 더 나가면 이동을 멈추고 팔과 손등을 나란히 맞춰요.',
    cue: '손은 앞으로, 등은 뒤로 둥글게 넓혀요.',
    sources: [
      opc(
        '캐딜락 앉아서 푸시스루',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-push-thru-bar-push-thru/',
      ),
      cadillacBar,
    ],
  },
  'world-cadillac-pushthrough-supine-footwork': {
    concept: 'support',
    question: '바를 밀 때 꼬리뼈가 테이블에서 들리나요?',
    explanation:
      '발을 높은 바에 올리고 무릎을 접으면 골반도 몸 쪽으로 말리기 쉬워요. 꼬리뼈 주변이 테이블에 편하게 닿는 범위를 찾으면 다리의 움직임과 골반의 움직임을 구분할 수 있어요.',
    anchor: '테이블에 닿은 등과 골반',
    moving: '무릎과 발로 미는 바',
    phases: [
      '강사가 안전장치와 아래쪽 스프링을 확인한 뒤 보조를 받아 누워 양발을 바에 대요.',
      '골반이 들리지 않는 범위에서 무릎을 펴고 양발로 바를 밀어 올려요.',
      '양발의 접촉을 유지하며 무릎을 천천히 굽혀 바를 돌려보내요.',
    ],
    check: '발을 바에서 떼기 전에는 강사가 바를 잡고 고정했는지 먼저 확인해요.',
    cue: '골반은 무겁게 두고 두 발을 같이 밀어요.',
    sources: [
      opc(
        '캐딜락 푸시스루 바 풋워크',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-push-thru-bar-footwork/',
      ),
      cadillacBar,
      lowerBarSafety,
    ],
  },
  'world-cadillac-legsprings-frog': {
    concept: 'spring',
    question: '다리를 펴고 접을 때 발은 어떤 길을 지나가나요?',
    explanation:
      '발을 기구에서 멀리 뻗으면 양쪽 스프링이 늘어나요. 무릎을 접을 때는 스프링이 발을 당겨 오므로 같은 사선으로 돌아오게 속도를 조절해요. 발이 위로 들리거나 아래로 처지는지 살펴보세요.',
    anchor: '테이블에 닿은 골반과 등',
    moving: '두 고관절과 무릎',
    phases: [
      '강사와 양발 고리를 확인하고 무릎을 접어 뒤꿈치를 모아요.',
      '두 발이 같은 사선을 그리도록 무릎을 펴며 길게 뻗어요.',
      '뒤꿈치를 붙인 채 발이 지나간 길을 따라 무릎을 다시 접어요.',
    ],
    check: '한쪽 발이 먼저 돌아오면 다리를 조금 덜 펴고 양쪽 발의 높이를 비교해요.',
    cue: '두 뒤꿈치를 모으고 같은 길로 다녀와요.',
    sources: [
      opc(
        '캐딜락 레그 스프링 프로그',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-leg-springs-frogs/',
      ),
      gratz,
    ],
  },
  'world-cadillac-legsprings-circles': {
    concept: 'lever',
    question: '같은 스프링인데 다리의 높이에 따라 왜 힘이 다르게 느껴지나요?',
    explanation:
      '다리의 각도가 바뀌면 스프링의 길이와 고관절을 기준으로 당기는 방향도 달라져요. 스프링을 거는 높이에 따라 고관절을 돌리는 힘도 달라져요. 다리를 더 낮췄다고 해서 늘 더 어려운 건 아니에요.',
    anchor: '테이블에 닿은 골반과 등',
    moving: '두 고관절과 다리',
    phases: [
      '강사와 발 고리를 확인한 뒤 누워 양다리를 같은 높이로 뻗어요.',
      '두 다리를 나란히 내리다가 양옆으로 벌려 바깥쪽을 향해 원을 그려요.',
      '두 발을 가운데에서 모아 처음 높이로 돌아와요.',
    ],
    check: '한쪽 발이 더 크게 돌거나 허리가 들리면 원을 줄이고 두 발이 만나는 지점을 확인해요.',
    cue: '등이 그대로 닿는 범위에서 두 발로 같은 크기의 원을 그려요.',
    sources: [cadillacCircles, springTorque],
  },
  'world-cadillac-legsprings-walking': {
    concept: 'support',
    segment: '두 다리를 작게 교차하며 공중에서 걷는 구간',
    question: '작은 걸음을 교대할 때 두 발은 어느 쪽으로 가나요?',
    explanation:
      '한쪽 다리를 조금 내리며 반대쪽 다리는 위로 보내요. 두 다리가 지나치는 높이를 맞추면 걸음마다 골반이 흔들리는지 확인하기 쉬워요.',
    anchor: '테이블에 닿은 등과 골반',
    moving: '번갈아 움직이는 두 고관절',
    phases: [
      '누워서 강사와 양발 고리를 확인한 뒤 다리를 같은 사선으로 길게 뻗어요.',
      '한쪽 발을 조금 내리고 반대쪽 발을 위로 뻗어요.',
      '골반은 그대로 둔 채 두 발이 서로 지나가도록 방향을 바꿔요.',
    ],
    check: '한 걸음마다 등이 들썩이면 두 발이 벌어지는 폭을 줄여요.',
    cue: '발끝을 길게 뻗어 작은 걸음을 바꿔요.',
    sources: [cadillacLegWork],
  },
  'world-cadillac-legsprings-side-circles': {
    concept: 'support',
    question: '옆으로 누워 원을 그릴 때 골반도 함께 돌아가나요?',
    explanation:
      '위쪽 다리의 방향이 바뀔 때마다 발에 걸린 스프링이 당기는 방향도 바뀌어요. 양쪽 골반을 포개 둔 채 작은 원을 그리면 다리만 움직이는지 몸통까지 굴러가는지 구분할 수 있어요.',
    anchor: '아래쪽 골반과 몸통',
    moving: '위쪽 다리와 고관절',
    phases: [
      '옆으로 누워 강사와 위쪽 발 고리를 확인하고 다리를 골반 높이로 뻗어요.',
      '위쪽 발끝으로 작은 원을 그리며 골반은 앞뒤로 움직이지 않게 해요.',
      '발을 출발점에 돌려놓고 스프링이 멈춘 다음 반대 방향을 준비해요.',
    ],
    check: '원이 뒤쪽을 지날 때 배가 앞으로 나오면 다리를 뒤로 덜 보내요.',
    cue: '골반을 포개고 위쪽 발끝으로 작은 원을 그려요.',
    sources: [
      opc(
        '캐딜락 옆으로 누워 작은 원 그리기',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-side-leg-springs-small-circles/',
      ),
    ],
  },
  'world-cadillac-armsprings-hug-a-tree': {
    concept: 'spring',
    question: '두 팔을 다시 벌릴 때 왜 몸이 뒤로 끌리나요?',
    explanation:
      '두 손잡이를 가슴 앞으로 모으면서 늘어난 스프링은 기구 쪽으로 손을 당겨요. 팔을 펼 때 그 힘이 돌아가는 동작을 도우므로 두 손이 어깨 뒤로 끌려가지 않도록 속도를 조절해요.',
    anchor: '양발과 세운 몸통',
    moving: '양팔과 손잡이',
    phases: [
      '기구를 등지고 균형을 잡아 손잡이를 쥔 두 팔을 좌우로 벌려요.',
      '팔꿈치를 부드럽게 굽힌 채 양팔로 큰 원을 감싸듯 가슴 앞에서 모아요.',
      '두 손을 같은 속도로 벌리고 몸통이 따라가기 전에 멈춰요.',
    ],
    check: '손잡이를 벌릴 때 몸이 뒤로 흔들리면 강사와 서 있는 거리를 다시 맞춰요.',
    cue: '두 손을 모을 때도 펼 때도 같은 속도로 가요.',
    sources: [
      opc(
        '캐딜락 스탠딩 허그',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-standing-arm-springs-hug/',
      ),
      gratz,
    ],
  },
  'world-cadillac-cadillac-kneeling-chest-expansion': {
    concept: 'reach',
    segment: '무릎을 세우고 양팔로 스프링을 당기는 구간',
    question: '무릎을 꿇고 양팔을 뒤로 당길 때 두 손은 어디까지 가나요?',
    explanation:
      '몸통이 뒤로 따라가면 두 손이 멀리 이동해도 팔은 어깨에서 조금만 움직여요. 어깨를 무릎 위에 두고 두 손이 허벅지 옆을 나란히 지나는지 봐요.',
    anchor: '양쪽 정강이와 골반',
    moving: '양팔과 날개뼈',
    phases: [
      '강사와 양쪽 손잡이를 확인하고 기구를 마주 보며 무릎을 세워요.',
      '두 팔을 아래로 길게 뻗어 허벅지 옆을 지나 뒤로 당겨요.',
      '가슴을 세운 채 양손을 같은 속도로 앞으로 되돌려요.',
    ],
    check: '양팔을 당길 때 골반이 뒤로 빠지거나 턱이 앞으로 나오는지 살펴요.',
    cue: '머리와 골반은 그대로 두고 두 손만 허벅지 옆으로 보내요.',
    sources: [
      opc(
        '캐딜락 무릎 꿇고 체스트 익스팬션',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-arm-springs-chest-expansion/',
      ),
    ],
  },
  'original-cadillac-table-breath': {
    concept: 'breath',
    question: '테이블에 누워 숨을 쉴 때 등이 닿는 느낌은 어떻게 달라지나요?',
    explanation:
      '숨을 들이쉴 때 갈비뼈는 앞쪽뿐 아니라 등 쪽으로도 넓어져요. 테이블에 등을 편하게 기대면 양쪽 갈비뼈가 움직이는 범위를 느낄 수 있어요.',
    anchor: '테이블에 닿은 골반과 두 발',
    moving: '등과 옆구리의 갈비뼈',
    phases: [
      '스프링을 사용하지 않고 테이블 가운데에 편하게 누워요.',
      '숨을 들이쉬며 등으로 테이블이 넓게 느껴지는지 살펴요.',
      '천천히 내쉬고 갈비뼈 양쪽이 모이는 느낌을 따라가요.',
    ],
    check: '숨을 크게 쉬려고 등을 세게 누르거나 턱이 들리는지 봐요.',
    cue: '테이블에 기대어 등 쪽으로도 숨을 채워요.',
    sources: [breathing],
  },
  'original-cadillac-pelvic-rock': {
    concept: 'pelvic-tilt',
    question: '누워서 골반을 기울이면 허리 아래 공간은 어떻게 바뀌나요?',
    explanation:
      '골반을 가슴 쪽으로 살짝 굴리면 허리 아래의 공간이 좁아져요. 골반을 되돌리면 허리의 자연스러운 곡선도 돌아와요.',
    anchor: '테이블에 둔 발과 윗등',
    moving: '골반과 허리',
    phases: [
      '양발을 테이블에 대고 무릎을 세워 허리를 편하게 둬요.',
      '숨을 내쉬며 골반을 가슴 쪽으로 조금 굴려요.',
      '골반에 실린 무게가 편안해지는 곳까지 천천히 돌아와요.',
    ],
    check: '엉덩이가 들리거나 발바닥을 세게 밀어내는지 살펴요.',
    cue: '엉덩이는 남겨 두고 골반만 조금 굴려요.',
    sources: [tilt, pelvis],
  },
  'original-cadillac-table-ankle': {
    concept: 'heel',
    question: '발끝을 움직일 때 무릎까지 따라 움직이면 어떻게 하나요?',
    explanation:
      '발목을 굽히면 발등이 정강이 쪽으로 오고 펴면 발끝이 멀어져요. 다리를 테이블에 받쳐 두면 무릎의 움직임과 구분하기 쉬워요.',
    anchor: '테이블에 받친 두 다리',
    moving: '양쪽 발목',
    phases: [
      '다리를 편히 받치고 양쪽 발끝을 나란히 둬요.',
      '발등을 몸 쪽으로 당겼다가 발끝을 길게 뻗어요.',
      '두 발에 힘을 덜고 발목을 처음 각도로 되돌려요.',
    ],
    check: '발가락만 오므리거나 무릎이 들리는지 확인해요.',
    cue: '다리는 편히 내려놓고 발목에서 앞뒤로 움직여요.',
    sources: [movement],
  },
  'original-cadillac-table-bridge': {
    concept: 'articulation',
    question: '테이블에서 브리지를 할 때 골반은 얼마나 높이 드나요?',
    explanation:
      '발과 윗등이 몸을 고르게 지지하고 목이 편안한 범위까지만 들어요. 고관절이 펴진 뒤에도 배를 계속 올리면 허리 한 곳이 꺾이기 쉬워요.',
    anchor: '테이블 위의 두 발과 윗등',
    moving: '골반과 척추',
    phases: [
      '양발을 테이블에 놓고 무릎을 세워요. 양팔은 몸 옆에 둬요.',
      '골반을 가볍게 굴리며 허리부터 천천히 들어요.',
      '등 윗부분부터 테이블에 대고 마지막에 골반을 내려요.',
    ],
    check: '가장 높은 곳에서 숨을 멈추거나 목으로 버티지 않는지 확인해요.',
    cue: '윗등으로 받치고 골반은 편안한 높이까지만 들어요.',
    sources: [hipRoll],
  },
  'original-cadillac-table-knee-fold': {
    concept: 'support',
    question: '한 발씩 들 때 골반이 움직이는지 어떻게 알 수 있나요?',
    explanation:
      '발 하나가 떨어질 때 반대쪽으로 골반이 기울기 쉬워요. 테이블이 양쪽 엉덩이를 받치는 느낌을 비교하면 다리를 따로 들어 올릴 수 있는 높이를 찾을 수 있어요.',
    anchor: '테이블에 대고 있는 발과 골반',
    moving: '한쪽 고관절과 무릎',
    phases: [
      '무릎을 세워 두 발바닥을 테이블에 고르게 놓아요.',
      '한쪽 발에 실린 무게를 덜고 무릎을 몸 쪽으로 조금 들어요.',
      '들었던 발을 내려놓고 골반이 편안해지면 반대 발을 들어요.',
    ],
    check: '들었던 발을 내려놓기 전에 반대쪽 발이 먼저 뜨지 않는지 살펴요.',
    cue: '한 발을 내려놓은 다음에 다른 발을 들어요.',
    sources: [pelvis],
  },
  'original-cadillac-arm-spring-press': {
    concept: 'reach',
    question: '암 스프링을 내릴 때 허리가 뜨지 않으려면 어디를 살펴볼까요?',
    explanation:
      '두 손으로 손잡이를 누르면 당기는 방향에 맞춰 몸통까지 움직이기 쉬워요. 아래쪽 갈비뼈가 테이블에 닿는 느낌을 기준으로 양팔만 움직여 보세요.',
    anchor: '테이블에 닿은 등과 발',
    moving: '손잡이를 누르는 두 팔',
    phases: [
      '강사와 양쪽 스프링을 확인한 뒤 누워 손잡이를 잡아요.',
      '등을 편하게 둔 채 두 손을 허벅지 쪽으로 나란히 내려요.',
      '손잡이를 놓지 말고 두 팔을 같은 속도로 되돌려요.',
    ],
    check: '팔이 올라올 때 갈비뼈가 들리거나 한쪽 손이 갑자기 빨라지는지 봐요.',
    cue: '갈비뼈를 편히 두고 두 손만 허벅지 옆으로 내려요.',
    sources: [cadillacArmPress, ribCage, gratz],
  },
  'original-cadillac-seated-rotation': {
    concept: 'rotation',
    question: '테이블에 앉아서 가슴을 돌릴 때 양팔은 어디로 가나요?',
    explanation:
      '가슴이 돌아가면 그 앞에 둔 양팔도 같은 방향을 향해요. 엉덩이 양쪽에 실린 무게를 비교하면 한쪽 골반이 함께 들리는지 알 수 있어요.',
    anchor: '테이블에 닿은 양쪽 엉덩이와 발',
    moving: '윗등과 양팔',
    phases: [
      '테이블 가운데에 두 발과 골반을 받쳐 앉아요.',
      '앉은 자리를 지키며 가슴과 양팔을 한쪽으로 조금 돌려요.',
      '가슴과 양팔이 정면으로 돌아오면 잠시 멈춰요.',
    ],
    check: '팔만 먼저 돌아가고 가슴이 앞을 보고 있는지 확인해요.',
    cue: '가슴이 돌아가는 만큼 두 손도 따라가요.',
    sources: [turn],
  },
  'original-cadillac-side-leg-reach': {
    concept: 'support',
    question: '옆으로 누워 다리를 뻗을 때 위쪽 골반이 따라가면 어떻게 하나요?',
    explanation:
      '위 다리를 멀리 보내는 동안 골반도 같이 구르면 몸통까지 돌아가요. 아래쪽 옆구리와 골반이 테이블에 닿는 곳을 유지하며 발끝만 길게 보내 보세요.',
    anchor: '테이블에 닿은 골반 옆과 아래쪽 다리',
    moving: '위쪽 다리',
    phases: [
      '테이블 중앙에 옆으로 누워 머리를 받치고 두 다리를 포개요.',
      '골반을 포갠 채 위쪽 발끝을 길게 뻗어요.',
      '아래쪽 다리와 나란해지도록 위 다리를 천천히 되돌려요.',
    ],
    check: '위쪽 다리를 더 멀리 보내려고 몸통을 앞쪽으로 기울이는지 봐요.',
    cue: '골반은 포개고 발끝은 멀리 보내요.',
    sources: [pelvis],
  },
  'original-cadillac-quadruped-slide': {
    concept: 'support',
    segment: '네발 자세에서 한 손을 앞으로 미는 구간',
    question: '네발 자세에서 손 하나를 조금만 밀어도 왜 몸이 기울까요?',
    explanation:
      '한 손이 멀어지면 양손과 무릎이 받치는 모양이 달라져요. 남아 있는 손과 양쪽 무릎을 고르게 대면 같은 쪽 골반까지 밀리는지 알아차리기 쉬워요.',
    anchor: '테이블의 두 무릎과 남아 있는 손',
    moving: '앞으로 미는 손과 날개뼈',
    phases: [
      '테이블 중앙에서 양손과 두 무릎을 짚어요.',
      '손바닥이 테이블에서 뜨지 않게 한 손을 앞으로 짧게 밀어요.',
      '움직인 손을 어깨 아래로 천천히 가져와요.',
    ],
    check: '손끝이 테이블 가장자리에 가까워지기 전에 멈춰요.',
    cue: '무릎과 한 손은 그대로 두고 다른 손을 조금 밀어요.',
    sources: [balance, shoulder],
  },
  'original-cadillac-prone-back-reach': {
    concept: 'extension',
    question: '바 없이 엎드려 가슴을 들면 시선은 어디를 향하나요?',
    explanation:
      '가슴을 앞으로 길게 뻗어 윗등을 펴면 시선도 조금 앞쪽을 향해요. 정면을 먼저 보려고 하면 가슴이 들리기 전에 목이 젖혀질 수 있어요.',
    anchor: '테이블에 닿은 골반과 아랫배',
    moving: '가슴과 윗등',
    phases: [
      '바나 스프링을 사용하지 않고 테이블 가운데에 엎드려요.',
      '뒷목을 길게 두고 가슴을 앞쪽으로 조금 들어요.',
      '시선과 함께 가슴을 천천히 테이블에 내려놓아요.',
    ],
    check: '윗등은 움직이지 않고 턱만 위로 올라가는지 봐요.',
    cue: '시선은 가슴을 따라 조금만 앞쪽으로 보내요.',
    sources: [neck],
  },
  'original-cadillac-seated-side-reach': {
    concept: 'side-bend',
    question: '옆으로 기울일 때 반대쪽 팔을 길게 뻗으면 무엇이 달라지나요?',
    explanation:
      '팔을 들어 기울인 쪽으로 보내면 손끝과 반대쪽 골반 사이가 길어져요. 손을 짚은 쪽으로 몸이 전부 쏠리면 그 길이를 느끼기 어려워요.',
    anchor: '테이블에 짚은 한 손과 골반',
    moving: '반대쪽 팔과 옆구리',
    phases: [
      '테이블 가운데에 앉아 몸 옆에 한 손을 짚어요.',
      '다른 팔을 귀 옆으로 들어 짚은 손 쪽으로 조금 기울여요.',
      '몸을 세운 뒤 손끝을 멀리 보내며 팔을 내려요.',
    ],
    check: '위로 뻗은 팔 쪽 엉덩이가 뜨기 전에 멈춰요.',
    cue: '앉은 자리를 지키고 한 팔을 옆으로 길게 뻗어요.',
    sources: [movement, balance],
  },
  'original-cadillac-seated-roll-back': {
    concept: 'pelvic-tilt',
    segment: '롤백 바를 잡고 등을 말기 시작하는 구간',
    question: '앉아서 롤백을 시작할 때 바를 먼저 당겨야 하나요?',
    explanation:
      '등을 말기 전에 팔꿈치를 굽히면 몸은 그대로여도 바만 가슴 쪽으로 움직여요. 팔을 길게 두고 골반부터 굴리면 손에 닿은 바가 몸통과 함께 이동해요.',
    anchor: '기둥에 닿은 두 발과 앉은 자리',
    moving: '골반과 등',
    phases: [
      '강사와 두 발의 지지를 확인하고 롤백 바를 두 손으로 잡아 앉아요.',
      '팔꿈치를 길게 둔 채 골반을 뒤로 조금 굴려요.',
      '발을 계속 누르며 골반과 몸통을 차례로 세워요.',
    ],
    check: '발이 기둥에서 뜨거나 어깨가 귀 쪽으로 올라가면 덜 기울여요.',
    cue: '두 팔은 길게, 골반부터 살짝 굴려요.',
    sources: [cadillacRollBack],
  },
  'ex-kr-cadillac-01': {
    concept: 'flexion',
    segment: '푸시스루 바를 잡고 티저로 일어나는 구간',
    question: '티저를 시작할 때 손과 가슴은 어떤 순서로 움직이나요?',
    explanation:
      '팔만 뻗으면 등이 테이블에 남은 채 어깨가 귀 옆으로 올라갈 수 있어요. 바를 잡은 두 손을 길게 보내면서 갈비뼈를 골반 쪽으로 모아 윗등을 둥글게 들어요.',
    anchor: '테이블에 닿은 골반과 바를 잡은 두 손',
    moving: '윗등과 두 다리',
    phases: [
      '강사가 상단 스프링과 안전장치를 확인하고 바를 받치면 두 손으로 감싸요.',
      '고개를 살짝 끄덕이고 가슴과 두 다리를 함께 들어요.',
      '강사가 바를 받치는 동안 손을 놓지 말고 등과 다리를 천천히 내려요.',
    ],
    check: '팔이 먼저 뻗으면서 목이 짧아지거나 바가 얼굴 쪽으로 다가오면 도움을 받아 멈춰요.',
    cue: '손끝을 멀리 보내며 윗등을 천천히 말아요.',
    sources: [cadillacTeaser, cadillacBar],
  },
  'expanded-cadillac-side-leg-springs-front-back': {
    concept: 'support',
    question: '스프링을 건 다리를 앞뒤로 보낼 때 높이는 어떻게 맞추나요?',
    explanation:
      '위쪽 다리가 앞뒤로 움직일 때 스프링이 당기는 방향도 달라져요. 골반 높이를 기준으로 삼으면 다리가 뒤로 갈 때 위로 들리는지 알 수 있어요.',
    anchor: '아래쪽 골반과 머리를 받친 팔',
    moving: '위쪽 다리와 고관절',
    phases: [
      '강사와 발 고리를 확인하고 옆으로 누워 위쪽 다리를 골반 높이에 둬요.',
      '골반을 포갠 채 다리를 앞으로 보냈다가 같은 높이에서 뒤로 뻗어요.',
      '아래 다리와 나란해지면 잠시 멈춰요.',
    ],
    check: '다리가 뒤쪽으로 갈 때 가슴이 앞으로 쏟아지거나 허리가 꺾이는지 봐요.',
    cue: '발은 골반 높이에서 앞뒤로만 움직여요.',
    sources: [cadillacSides],
  },
  'crawled-cadillac-teaser-pushthrough': {
    concept: 'balance',
    segment: '바를 잡고 상체와 다리를 함께 들어 올리는 구간',
    question: '푸시스루 바 티저에서 다리가 올라갈 때 골반은 어디에 남나요?',
    explanation:
      '가슴과 다리를 함께 들어 올리면 테이블에 닿는 몸의 면적이 줄어요. 골반을 기댄 자리를 기준으로 상체와 다리를 드는 폭을 맞추면 바에 매달리는지 살피기 쉬워요.',
    anchor: '테이블이 받치는 골반',
    moving: '상체와 양다리',
    phases: [
      '티저 준비를 익힌 뒤 강사가 상단 스프링과 안전장치를 확인하고 바를 받치면 두 손으로 잡아요.',
      '두 손을 같은 속도로 뻗고 가슴과 다리를 사선으로 함께 들어요.',
      '두 손으로 바를 계속 잡고 강사의 도움을 받아 상체와 다리를 함께 내려요.',
    ],
    check: '엉덩이가 바 쪽으로 끌려가거나 손이 밀리면 강사에게 바를 받쳐 달라고 해요.',
    cue: '앉은 자리를 지키며 가슴과 다리를 같이 들어요.',
    sources: [cadillacTeaser, cadillacBar],
  },
  'crawled-cadillac-rolling-stomach-massage': {
    concept: 'articulation',
    segment: '앉아서 롤백 바를 잡고 등을 말았다 펴는 구간',
    question: '롤백 바를 잡고 내려갈 때 허리와 윗등 중 어디가 먼저 닿나요?',
    explanation:
      '골반을 뒤로 굴리면 허리 가까운 쪽부터 테이블에 닿아요. 올라올 때는 윗등을 먼저 말아 발 쪽으로 뻗으면서 골반 위에 상체를 다시 세워요.',
    anchor: '기둥을 딛는 양발',
    moving: '골반부터 이어지는 허리와 등',
    phases: [
      '기둥에 양발을 대고 강사와 바를 잡을 위치를 확인해요.',
      '두 손으로 바를 잡고 골반을 굴리면서 허리부터 테이블 쪽으로 내려요.',
      '두 발을 누르며 윗등을 말아 올리고 몸을 세워요.',
    ],
    check: '얼굴부터 바를 향해 내밀거나 한쪽 발이 기둥에서 먼저 떨어지는지 봐요.',
    cue: '허리부터 천천히 내려가고 윗등부터 올라와요.',
    sources: [cadillacRollBack],
  },
  'crawled-cadillac-hip-opener-legspring': {
    concept: 'support',
    question: '양쪽 발을 벌릴 때 두 스프링이 같은 모양으로 움직여야 하나요?',
    explanation:
      '두 스프링은 각각 한 발을 따라 움직여요. 양쪽 발의 높이가 비슷하고 골반이 한쪽으로 기울지 않는 범위에서 두 원의 크기를 맞춰 봐요.',
    anchor: '양손으로 짚은 기둥과 테이블에 닿은 골반',
    moving: '양다리와 발끝',
    phases: [
      '강사와 발 고리를 확인하고 등을 대고 누워 두 다리를 같은 높이로 들어요.',
      '발끝을 멀리 보내며 양옆으로 작은 원을 그려요.',
      '두 발이 가운데에서 만나면 처음 높이로 되돌려요.',
    ],
    check: '한 줄만 느슨해지거나 다리의 높이 차가 커지면 강사와 발의 위치를 다시 정해요.',
    cue: '골반을 그대로 두고 두 발끝으로 둥글게 그려요.',
    sources: [cadillacCircles, springTorque],
  },
  'world-cadillac-rollback-standing-chest-expansion': {
    concept: 'balance',
    segment: '양손으로 바를 허벅지 쪽으로 내리는 구간',
    question: '서서 롤백 바를 내릴 때 몸까지 뒤로 기울면 어떻게 하나요?',
    explanation:
      '두 팔로 바를 눌러 허벅지 쪽으로 가져오면 몸 전체가 뒤로 기울기 쉬워요. 시작할 때와 발바닥에 실린 힘을 비교하면 상체가 움직였는지 확인할 수 있어요.',
    anchor: '바닥을 딛는 두 발',
    moving: '몸 옆으로 내리는 양팔과 바',
    phases: [
      '강사와 바의 연결을 확인하고 기구 앞에 서서 뒤꿈치를 가볍게 모아요.',
      '가슴을 세운 채 두 손으로 바를 허벅지 쪽으로 당겨요.',
      '양쪽 발바닥의 지지를 유지하면서 바를 앞으로 되돌려요.',
    ],
    check: '바를 당길 때 발 앞쪽이 들리거나 턱이 앞으로 나오는지 살펴요.',
    cue: '몸은 세워 두고 바를 허벅지 쪽으로 당겨요.',
    sources: [cadillacStandingChest],
  },
  'world-cadillac-pushthrough-cat-stretch': {
    concept: 'articulation',
    question: '무릎을 꿇고 바를 밀 때 손목이 먼저 꺾이면 어떻게 하나요?',
    explanation:
      '손목을 굽히면 등이 그대로여도 바가 조금 움직여요. 손목을 팔과 나란히 맞추고 골반부터 등을 말아 보면 바의 움직임과 등 모양이 어떻게 이어지는지 알 수 있어요.',
    anchor: '테이블의 두 무릎과 바를 감싼 두 손',
    moving: '골반과 등',
    phases: [
      '강사가 상단 스프링과 안전장치를 확인하면 무릎 위로 몸을 세워 두 손으로 바를 잡아요.',
      '손목을 길게 둔 채 등을 차례로 말며 바를 앞으로 밀어요.',
      '바를 계속 잡고 가슴을 길게 보내며 등을 천천히 펴요.',
    ],
    check: '바가 멀어질수록 골반이 뒤꿈치 쪽으로 밀려가는지 살펴요.',
    cue: '손목은 곧게 두고 등을 둥글게 말아 보세요.',
    sources: [cadillacCat, cadillacBar],
  },
  'world-cadillac-legsprings-scissors': {
    concept: 'lever',
    segment: '다리를 앞뒤로 벌려 교차하는 구간',
    question: '레그 스프링 시저스와 작은 걸음은 무엇이 다른가요?',
    explanation:
      '시저스는 두 다리를 앞뒤로 더 길게 뻗고 위치를 바꾸는 동작이에요. 다리가 벌어지면 고관절을 기준으로 스프링이 당기는 방향도 달라져요.',
    anchor: '테이블에 닿은 등과 엉치',
    moving: '서로 교차하는 두 다리',
    phases: [
      '강사와 두 발 고리를 확인하고 누워 양다리를 길게 뻗어요.',
      '한 다리는 위로, 다른 다리는 멀리 내리면서 길게 벌려요.',
      '양다리가 나란해지는 지점을 지나 두 발의 위치를 바꿔요.',
    ],
    check: '아래쪽 다리를 더 내리려고 골반 한쪽이 테이블에서 들리는지 봐요.',
    cue: '양다리를 길게 뻗고 가운데서 바꿔요.',
    sources: [cadillacScissors, springTorque],
  },
  'crawled-cadillac-monkey': {
    concept: 'support',
    segment: '손과 발을 바에 대고 무릎을 펴는 구간',
    question: '몽키에서는 무릎을 펼 때 손과 발 중 어디가 바에 남나요?',
    explanation:
      '손과 발이 같은 바에 닿아 있어서 다리를 펴면 손이 닿은 위치도 함께 움직여요. 팔로만 몸을 끌어올리면 어깨가 귀에 가까워질 수 있어요.',
    anchor: '골반과 바에 닿은 손발',
    moving: '무릎과 윗등',
    phases: [
      '강사가 안전장치와 하단 스프링을 확인하고 바를 받치면 양손과 양발을 바에 둬요.',
      '두 손과 두 발이 바에 닿은 채 무릎을 조금씩 펴요.',
      '강사가 바를 받치는 동안 무릎을 천천히 굽혀 돌아와요.',
    ],
    check: '손발이 밀리거나 골반이 들리면 강사의 도움을 받아 멈춰요.',
    cue: '바를 놓지 않고 두 무릎을 같이 펴요.',
    sources: [
      opc(
        '캐딜락 푸시스루 바 몽키',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-push-thru-bar-monkey/',
      ),
      cadillacBar,
      lowerBarSafety,
    ],
  },
  'crawled-cadillac-tower-prep': {
    concept: 'articulation',
    segment: '두 발로 바를 받치며 골반을 드는 구간',
    question: '타워를 준비할 때 골반을 들기 전에 무엇부터 확인하나요?',
    explanation:
      '두 발이 바에 닿는 자리가 달라지면 골반 한쪽이 먼저 올라가기 쉬워요. 윗등을 받친 채 골반부터 천천히 말아 올리며 좌우가 같은 높이인지 확인해요.',
    anchor: '바에 닿은 양발과 테이블 위의 윗등',
    moving: '골반과 허리',
    phases: [
      '브리지를 먼저 연습해요. 강사가 안전장치와 하단 스프링을 확인하고 바를 받치면 양발 앞쪽을 대요.',
      '강사의 보조 아래 두 발을 나란히 밀며 골반부터 조금 들어요.',
      '발이 바에서 떨어지지 않게 등부터 테이블에 차례로 내려요.',
    ],
    check: '목에 무게가 실리거나 발의 지지가 달라지면 보조를 받아 내려와요.',
    cue: '발의 지지는 그대로 두고 골반부터 말아 올려요.',
    sources: [
      opc(
        '캐딜락 푸시스루 바 타워',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-push-thru-bar-tower/',
      ),
      cadillacBar,
      lowerBarSafety,
    ],
  },
  'crawled-cadillac-9-essential-flow': {
    concept: 'breath',
    segment: '발을 받치고 바를 누르며 브리지를 하는 구간',
    question: '브리지를 할 때 팔과 골반은 어떻게 함께 움직이나요?',
    explanation:
      '발을 스트랩에 받친 채 골반이 올라가고 두 손은 바를 아래로 내려요. 팔과 다리 움직임을 따로 연습한 뒤 연결하면 어느 순간 호흡이 끊기는지 알아차리기 쉬워요.',
    anchor: '스트랩으로 받친 양발과 윗등',
    moving: '롤백 바를 잡은 두 팔과 골반',
    phases: [
      '강사와 브리지를 먼저 익히고 보조를 받아 스트랩의 발 지지와 롤백 바를 확인해요.',
      '두 팔로 바를 내리며 발을 고르게 눌러 골반을 들어요.',
      '호흡을 이어 가며 등을 내려놓고 두 손으로 바를 천천히 되돌려요.',
    ],
    check: '바가 먼저 튀어 오르거나 발이 흔들리면 강사의 도움을 받아 팔과 골반을 따로 움직여 봐요.',
    cue: '바는 아래로, 골반은 위로 움직여요.',
    sources: [
      opc(
        '캐딜락 롤백 바와 트라피즈를 이용한 호흡',
        'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-roll-back-bar-breathing/',
      ),
      breathing,
      cadillacGear,
    ],
  },
  'ex-warmup-02': {
    concept: 'flexion',
    segment: '롤다운 바를 내리며 등을 둥글게 말아 가는 구간',
    question: '무릎을 꿇고 롤다운 바를 누를 때 등이 먼저 움직이나요?',
    explanation:
      '양손을 내리기 전에 골반부터 굴리면 등이 둥글게 변해요. 이 모양을 유지하며 바를 내리면 팔만 움직였는지 몸통도 따라갔는지 구분하기 쉬워요.',
    anchor: '테이블에 댄 무릎과 정강이',
    moving: '골반과 윗등, 롤다운 바',
    phases: [
      '강사와 롤다운 바의 연결을 확인하고 두 무릎 위에 골반을 세워요.',
      '등을 둥글게 말며 두 손으로 바를 앞쪽 아래로 보내요.',
      '바가 올라오는 속도를 맞추며 등을 골반 위로 세워요.',
    ],
    check: '바를 잡은 손목이 꺾이거나 엉덩이가 뒤꿈치에 닿는지 확인해요.',
    cue: '등부터 둥글게 말고 바를 따라 내려가요.',
    sources: [curl, gratz],
  },
  'ex-bridging-02': {
    concept: 'articulation',
    segment: '양발로 푸시스루 바를 짚고 골반을 드는 구간',
    question: '양발 타워 브리지에서 골반을 들기 전에 무엇을 살펴보나요?',
    explanation:
      '아래에 건 스프링은 바를 아래쪽 연결점으로 당겨요. 골반이 올라갈 때 두 발바닥이 바에 고르게 닿고 양쪽 골반도 나란한지 살펴요.',
    anchor: '바에 닿은 양발과 윗등',
    moving: '아래쪽 등과 골반',
    phases: [
      '바닥에서 브리지를 연습해요. 강사가 안전장치와 하단 스프링을 확인하고 바를 받치면 양발을 대요.',
      '두 발이 바에서 밀리지 않는 범위에서 골반을 천천히 들어요.',
      '강사가 바를 받치는 동안 등부터 차례로 테이블에 내려요.',
    ],
    check: '목에 무게가 쏠리거나 발이 밀리면 강사의 도움을 받아 바로 내려와요.',
    cue: '두 발은 바에 그대로 두고 골반을 나란히 들어요.',
    sources: [hipRoll, cadillacBar, lowerBarSafety],
  },
  'ex-upper-03': {
    concept: 'rotation',
    segment: '서서 양손을 번갈아 뻗는 복싱 구간',
    question: '한 손을 앞으로 뻗을 때 반대쪽 팔은 어떻게 움직이나요?',
    explanation:
      '한 팔을 앞으로 뻗는 동안 반대편 팔꿈치는 몸 쪽으로 돌아와요. 골반을 정면에 두면 두 손의 위치가 바뀔 때 가슴이 어느 쪽으로 돌아가는지 볼 수 있어요.',
    anchor: '바닥의 두 발과 골반',
    moving: '양팔과 윗등',
    phases: [
      '강사와 손잡이 위치를 확인하고 기둥을 등진 채 두 발로 균형을 잡아요.',
      '한 손을 앞으로 보내고 반대 팔꿈치를 뒤로 당기며 가슴을 조금 돌려요.',
      '두 손이 가슴 앞을 지나도록 팔을 바꿔요.',
    ],
    check: '몸까지 뒤로 끌려가거나 한쪽 발뒤꿈치가 들리면 뻗는 거리를 줄여요.',
    cue: '한 손은 앞으로, 반대 팔꿈치는 뒤로 당겨요.',
    sources: [cadillacPunch],
  },
  'ex-straps-02': {
    concept: 'support',
    segment: '두 다리를 모아 사선으로 내리는 구간',
    question: '두 다리를 모아 내릴 때 한쪽 발이 먼저 내려가면 어떻게 하나요?',
    explanation:
      '각 발에 연결된 스프링은 따로 움직여요. 양손으로 기둥을 짚고 발을 같은 속도로 보내면 어느 지점부터 두 발의 높이가 달라지는지 볼 수 있어요.',
    anchor: '기둥을 짚은 두 손과 등',
    moving: '나란히 내리는 두 다리',
    phases: [
      '강사와 양쪽 발 고리를 확인하고 누워 기둥을 짚어요.',
      '두 다리를 나란히 뻗어 사선으로 조금씩 내려요.',
      '골반을 테이블에 둔 채 두 발의 높이를 맞춰 올려요.',
    ],
    check: '한 발만 빨라지거나 한쪽 고리가 느슨해지면 강사와 처음 위치를 다시 맞춰요.',
    cue: '두 발이 같은 속도로 한 사선을 그리게 해요.',
    sources: [cadillacLegWork],
  },
  'ex-kr-cadillac-02': {
    concept: 'lever',
    segment: '다리를 교차하기 전 두 다리를 나란히 내리는 구간',
    question: '두 다리를 낮출 때 어느 높이에서 멈추면 좋을까요?',
    explanation:
      '다리가 내려가면 고관절을 기준으로 다리 무게와 스프링이 작용하는 방향이 달라져요. 허리의 곡선이 갑자기 커지기 전까지만 내려 두 다리를 나란히 유지해요.',
    anchor: '테이블에 닿은 골반과 기둥을 짚은 두 손',
    moving: '양쪽 고관절과 다리',
    phases: [
      '강사와 양발의 고리를 확인하고 윗등을 받쳐 양손으로 기둥을 짚어요.',
      '엉치가 테이블에 닿은 채로 두 다리를 함께 낮춰요.',
      '손으로 기둥을 고르게 누르며 두 발을 같은 길로 되돌려요.',
    ],
    check: '발끝을 내리는 동안 골반이 한쪽으로 구르거나 갈비뼈가 들리는지 살펴요.',
    cue: '등이 편안히 닿는 높이까지만 내려요.',
    sources: [cadillacLegWork, springTorque],
  },
  'crawled-cadillac-spread-eagle': {
    concept: 'extension',
    segment: '기둥을 잡고 골반과 가슴 방향을 바꾸는 구간',
    question: '스프레드 이글에서 가슴을 열기 전 발을 먼저 확인하는 이유가 뭔가요?',
    explanation:
      '골반이 뒤로 가면 손과 발이 몸을 받치는 방향이 달라져요. 발의 지지를 유지하며 가슴을 펴야 손에만 매달리거나 턱부터 들리는지 알아차리기 쉬워요.',
    anchor: '강사가 확인한 발 지지점과 기둥을 잡은 두 손',
    moving: '골반과 가슴',
    phases: [
      '등을 펴고 무게를 옮기는 연습을 한 뒤 강사의 도움을 받아 손발을 지지해요.',
      '발로 지지한 채 골반을 뒤로 조금 보냈다가 앞으로 옮기며 가슴을 열어요.',
      '양손의 지지를 유지하며 몸을 처음 기울기로 되돌려요.',
    ],
    check: '손이 미끄러지거나 발이 지지대를 놓칠 것 같으면 보조를 받아 내려와요.',
    cue: '발로 받치고 골반과 가슴을 함께 움직여요.',
    sources: [neck, balance],
  },
  'crawled-cadillac-hanging-pullups': {
    concept: 'suspension',
    segment: '강사 시범 · 하프 행잉에서 윗등을 매트에 둔 구간',
    question: '발목은 고리에 있는데, 윗등은 어디에 닿아 있을까요?',
    explanation:
      '하프 행잉에서는 고리가 두 발목을 받치고, 매트가 윗등을 받쳐요. 골반은 떠 있지만 양팔은 매트에 내려와 있어요.',
    anchor: '윗등이 닿은 매트와 양 발목을 받치는 고리',
    moving: '숨을 쉴 때 조금씩 넓어지는 갈비뼈',
    phases: [
      '강사 시범에서 양쪽 발목이 각각 고리에 놓인 모습을 봐요.',
      '골반이 떠 있어도 윗등과 어깨는 매트에 남아 있어요.',
      '두 팔이 몸 옆에 놓이고 호흡이 이어지는지 살펴봐요.',
    ],
    check: '혼자 매달리지 마세요. 발목 고리를 걸고 풀 때는 강사가 직접 도와야 해요.',
    cue: '발목과 윗등을 번갈아 보세요. 두 곳이 몸을 나눠 받쳐요.',
    sources: [
      {
        label: '온라인 필라테스 클래스 · 하프 행잉의 지지점',
        url: 'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-fuzzies-half-hanging',
        scope: 'principle',
      },
      cadillacGear,
    ],
  },
  'crawled-cadillac-airplane-magician': {
    concept: 'support',
    segment: '골반을 든 채 두 다리를 벌렸다 모으는 구간',
    question: '골반을 든 채 다리를 벌렸다 모을 때 어디에 무게가 남나요?',
    explanation:
      '윗등으로 몸을 받치고 두 발에는 스프링을 하나씩 걸어요. 다리를 벌리는 동안 골반 높이가 달라지면 두 다리를 모을 때마다 몸통도 함께 움직여요.',
    anchor: '테이블에 닿은 윗등과 기둥을 짚은 양손',
    moving: '양쪽 고관절과 두 다리',
    phases: [
      '강사와 양발 브리지를 익힌 뒤 보조를 받아 고리를 확인하고 기둥을 잡아요.',
      '골반을 든 자세에서 두 다리를 작게 벌렸다가 모아요.',
      '두 발이 모이면 강사가 다리를 받치는 동안 등을 천천히 내려요.',
    ],
    check: '목으로 체중을 받치거나 한쪽 고리가 느슨해지면 바로 도움을 받아 내려와요.',
    cue: '윗등으로 받치고 발끝만 조금 벌렸다 모아요.',
    sources: [hipRoll, springTorque],
  },
  'world-cadillac-rollback-single-arm-twist': {
    concept: 'rotation',
    question: '한 손으로 롤백 바를 잡고 돌 때 바도 따라 돌아가나요?',
    explanation:
      '한쪽 팔을 뒤로 열면 양어깨가 향하는 방향이 바뀌어요. 바를 잡은 손과 두 발을 기준으로 삼으면 가슴이 돌아가는 동안 골반까지 딸려 가는지 살펴볼 수 있어요.',
    anchor: '기둥에 닿은 두 발과 바를 잡은 손',
    moving: '가슴과 뒤로 여는 팔',
    phases: [
      '강사와 한 손 지지를 확인하고 두 손으로 바를 잡아 등을 조금 말아요.',
      '강사가 바를 받치는 동안 한 팔을 뒤로 열며 가슴을 돌려요.',
      '가슴을 정면으로 돌리고 두 손으로 바를 잡은 뒤 몸을 세워요.',
    ],
    check: '바를 잡은 손이 밀리거나 발의 압력이 달라지면 한 팔을 여는 폭을 줄여요.',
    cue: '바를 받친 채 반대쪽 가슴을 열어 보세요.',
    sources: [turn, gratz],
  },
  'world-cadillac-rollback-chest-opener': {
    concept: 'scapula',
    question: '바를 가슴 쪽으로 당길 때 양어깨는 왜 뒤로 움직이나요?',
    explanation:
      '팔꿈치를 뒤로 보내면 날개뼈도 갈비뼈를 따라 등 가운데로 가까워져요. 두 손이 멀어질 때는 날개뼈가 다시 벌어져야 팔도 편하게 뻗을 수 있어요.',
    anchor: '기둥에 댄 발과 앉은 자리',
    moving: '두 팔꿈치와 날개뼈',
    phases: [
      '강사와 롤백 바를 확인하고 앉아 기둥에 양발을 대요.',
      '팔꿈치를 뒤로 넓게 보내며 바를 가슴 앞으로 당겨요.',
      '바를 앞으로 천천히 보내며 등 위쪽이 넓어지게 해요.',
    ],
    check: '바가 앞쪽으로 돌아가는데도 날개뼈를 계속 붙이고 있지 않은지 살펴요.',
    cue: '당길 때 등 가운데를 모으고 뻗을 때 넓혀요.',
    sources: [shoulder, gratz],
  },
  'world-cadillac-rollback-supine-lat-press': {
    concept: 'reach',
    question: '누워서 롤백 바를 올릴 때 갈비뼈까지 들리면 어떻게 하나요?',
    explanation:
      '팔이 머리 쪽으로 움직이면 아래쪽 갈비뼈도 함께 들리기 쉬워요. 등이 테이블에 편안히 닿는 곳까지만 바를 되돌려 보세요.',
    anchor: '테이블 위의 골반과 등',
    moving: '팔과 롤백 바',
    phases: [
      '강사와 바의 연결을 확인한 뒤 누워서 두 팔을 가슴 위로 뻗어 잡아요.',
      '손목과 팔을 나란히 두고 바를 허벅지 쪽으로 내려요.',
      '허리가 갑자기 뜨기 전까지 바를 가슴 위로 천천히 되돌려요.',
    ],
    check: '한쪽 팔꿈치가 먼저 굽어 바가 기울어지는지 살펴요.',
    cue: '등을 편하게 두고 바를 가슴 위로 돌려보내요.',
    sources: [ribCage, gratz],
  },
  'world-cadillac-pushthrough-mermaid': {
    concept: 'side-bend',
    question: '머메이드에서 바 반대편 엉덩이가 들리면 어떻게 하나요?',
    explanation:
      '바 쪽으로 몸을 기울일 때 반대편 엉덩이가 들리면 골반도 같이 기울어요. 앉은 자리에 무게를 남겨 두고 위쪽 갈비뼈와 골반 사이를 멀게 해 보세요.',
    anchor: '테이블에 앉은 골반과 바를 잡은 손',
    moving: '반대쪽 팔과 옆구리',
    phases: [
      '강사가 상단 스프링과 안전장치를 확인하고 바를 받치면 옆으로 앉아 가까운 손으로 잡아요.',
      '바를 잡은 손을 길게 밀며 다른 팔을 머리 위로 넘겨요.',
      '바에서 손을 떼지 않고 몸을 세운 뒤 위쪽 팔을 내려요.',
    ],
    check: '손이 바깥으로 밀리거나 앉은 자리가 돌아가면 강사와 바의 위치를 조정해요.',
    cue: '먼 쪽 엉덩이는 남겨 두고 손끝을 길게 넘겨요.',
    sources: [movement, cadillacBar],
  },
  'world-cadillac-pushthrough-standing-squat': {
    concept: 'hinge',
    question: '스쿼트에서 바를 팔로 누르기만 하면 엉덩이는 어떻게 되나요?',
    explanation:
      '팔만 움직이면 바가 내려가도 무릎과 고관절은 그대로일 수 있어요. 두 발을 고르게 디뎌 엉덩이가 뒤로 가면서 무릎이 접히는지 확인해요.',
    anchor: '바닥의 양발과 바를 감싼 두 손',
    moving: '양쪽 무릎과 고관절',
    phases: [
      '강사가 상단 스프링과 안전장치를 확인하면 양발로 바닥을 딛고 양손으로 바를 잡아요.',
      '발바닥을 바닥에 둔 채 바를 조금 누르며 엉덩이를 뒤로 보내요.',
      '무릎과 발끝 방향을 맞추고 두 발로 바닥을 밀어 일어나요.',
    ],
    check: '바가 몸에서 멀어질 때 발뒤꿈치가 들리거나 등이 무너지는지 살펴요.',
    cue: '양발을 고르게 딛고 엉덩이를 뒤로 보내요.',
    sources: [floorSupport, cadillacBar],
  },
  'world-cadillac-pushthrough-parakeet': {
    concept: 'support',
    segment: '브리지 높이를 유지하며 무릎을 접었다 펴는 구간',
    question: '패러킷에서는 왜 골반을 들고 나서 무릎을 움직이나요?',
    explanation:
      '두 발이 닿은 바가 움직이면 골반 높이도 따라 달라지기 쉬워요. 윗등의 지지를 먼저 확보하고 골반이 내려가지 않는 범위에서 무릎을 접었다 펴요.',
    anchor: '테이블에 닿은 윗등과 들어 올린 골반',
    moving: '무릎과 바에 댄 두 발',
    phases: [
      '브리지를 익힌 뒤 강사가 상단 스프링과 안전장치를 확인해요. 강사가 바를 받치면 두 발을 대고 골반을 들어요.',
      '강사가 바를 받친 상태에서 골반 높이를 유지하며 무릎을 조금 접었다 펴요.',
      '양발의 접촉을 확인하고 바를 멈춘 뒤 강사의 도움을 받아 등을 내려요.',
    ],
    check: '무게가 목으로 쏠리거나 발이 바에서 뜰 것 같으면 강사에게 바로 알려요.',
    cue: '골반 높이를 지키며 두 무릎만 조금 움직여요.',
    sources: [parakeet, hipRoll, cadillacBar],
  },
  'world-cadillac-pushthrough-swan-dive': {
    concept: 'support',
    segment: '강사가 바를 받치고 한 팔을 옆으로 뻗는 구간',
    question: '스완에서 한 팔을 옆으로 펼 때 어디로 무게가 옮겨 가나요?',
    explanation:
      '한 손을 떼면 바에 남은 손과 테이블에 닿은 몸통이 무게를 나눠 받아요. 골반 앞면을 기준으로 두면 팔을 펼 때 몸이 한쪽으로 돌아가는지 확인할 수 있어요.',
    anchor: '골반 앞면과 바를 잡은 한 손',
    moving: '바에서 떼어 옆으로 뻗는 팔',
    phases: [
      '강사와 양손 스완을 먼저 연습해요. 강사가 상단 스프링과 안전장치를 확인하고 바를 직접 받쳐요.',
      '강사가 바를 받치는 동안 가슴을 든 채 한 팔을 옆으로 천천히 뻗어요.',
      '두 손을 다시 바에 둔 뒤 강사의 도움을 받아 가슴을 내려요.',
    ],
    check: '바를 혼자 잡은 채 손을 바꾸지 않아요. 어깨나 골반이 기울면 멈춰요.',
    cue: '한쪽 팔을 펼 때 양쪽 골반은 나란히 두세요.',
    sources: [balance, cadillacBar, shoulder],
  },
  'world-cadillac-legsprings-prone-hamstring-curl': {
    concept: 'support',
    question: '엎드려 뒤꿈치를 당길 때 허벅지는 어디에 두나요?',
    explanation:
      '무릎을 굽히면 허벅지가 테이블에 닿은 채로도 뒤꿈치가 엉덩이에 가까워져요. 골반과 허벅지가 함께 들리면 고관절을 펴는 움직임까지 더해져요.',
    anchor: '테이블이 받치는 골반과 허벅지',
    moving: '두 무릎과 뒤꿈치',
    phases: [
      '강사와 두 발 고리를 확인하고 엎드려 허벅지를 나란히 둬요.',
      '허벅지 앞쪽을 테이블에 둔 채 무릎을 접어 뒤꿈치를 당겨요.',
      '발이 튕기지 않도록 두 무릎을 천천히 펴요.',
    ],
    check: '발끝은 가까워져도 골반이 들리거나 허리만 꺾이지 않는지 확인해요.',
    cue: '두 허벅지는 남겨 두고 뒤꿈치를 당겨요.',
    sources: [movement, gratz],
  },
  'world-cadillac-legsprings-side-clam': {
    concept: 'rotation',
    question: '클램에서 위쪽 무릎을 열 때 골반까지 뒤로 가면 어떻게 되나요?',
    explanation:
      '골반이 뒤로 구르면 고관절을 조금만 돌려도 무릎이 더 높이 올라가요. 허벅지가 얼마나 돌아가는지 보려면 뒤꿈치를 맞대고 골반은 포개 둬요.',
    anchor: '서로 닿은 두 뒤꿈치와 아래쪽 골반',
    moving: '위쪽 허벅지와 무릎',
    phases: [
      '강사와 위쪽 발 고리를 확인하고 옆으로 누워 무릎을 굽혀요.',
      '뒤꿈치를 붙인 채 위쪽 무릎을 조금 열어요.',
      '골반을 그대로 두고 위쪽 무릎을 천천히 내려요.',
    ],
    check: '한 손으로 짚은 기둥 쪽에서 몸이 멀어지거나 위쪽 골반이 뒤로 가는지 살펴요.',
    cue: '뒤꿈치를 붙이고 위쪽 무릎만 열어요.',
    sources: [clamPelvis, pelvis],
  },
  'world-cadillac-armsprings-supine-circles': {
    concept: 'reach',
    question: '양팔로 원을 그릴 때 두 손이 어디에서 만나야 하나요?',
    explanation:
      '팔을 옆으로 벌렸다가 올릴 때 두 팔이 서로 다른 길로 오면 한쪽 손이 먼저 도착해요. 가슴 위에 두 손을 나란히 가져오면서 좌우 팔의 길이와 속도를 맞춰요.',
    anchor: '테이블에 닿은 등과 골반',
    moving: '양팔과 날개뼈',
    phases: [
      '강사와 손잡이를 확인하고 누워 두 손을 가슴 위로 들어요.',
      '두 손을 허벅지 쪽으로 내린 뒤 양옆으로 넓게 열어요.',
      '양팔로 둥글게 원을 그려 가슴 위에 두 손을 나란히 맞춰요.',
    ],
    check: '한쪽 어깨가 테이블에서 먼저 뜨거나 손잡이가 흔들리면 원을 줄여요.',
    cue: '두 팔로 같은 원을 그리고 가슴 위에서 만나요.',
    sources: [cadillacArmPress, arms],
  },
  'world-cadillac-armsprings-triceps-press': {
    concept: 'support',
    question: '팔꿈치를 펼 때 위팔이 뒤로 밀리면 무엇이 달라지나요?',
    explanation:
      '위팔이 뒤로 가면 팔꿈치를 조금만 펴도 손잡이가 멀리 움직여요. 위팔을 옆구리 가까이에 두면 팔꿈치가 펴지는 만큼만 손이 이동하는지 보기 쉬워요.',
    anchor: '무릎으로 받친 몸통과 두 위팔',
    moving: '두 팔꿈치와 아래팔',
    phases: [
      '강사와 손잡이를 확인한 뒤 무릎 위로 몸을 세우고 팔꿈치를 접어요.',
      '위팔을 몸 옆에 두고 아래팔을 길게 펴며 두 손을 내려요.',
      '손목을 곧게 두고 팔꿈치를 접어 손잡이를 되돌려요.',
    ],
    check: '손이 내려갈 때 어깨가 뒤로 빠지거나 가슴이 함께 기울어지는지 봐요.',
    cue: '두 팔꿈치는 몸 옆에 두고 손끝을 내려요.',
    sources: [movement, gratz],
  },
  'world-cadillac-armsprings-kneeling-rowing': {
    concept: 'scapula',
    question: '무릎을 꿇고 손잡이를 당길 때 날개뼈를 얼마나 모아야 하나요?',
    explanation:
      '팔꿈치를 뒤로 보내면 날개뼈도 갈비뼈를 따라 안쪽으로 움직여요. 가슴이 앞으로 튀어나오지 않고 어깨를 편안하게 유지할 수 있는 범위까지만 당겨요.',
    anchor: '테이블을 딛는 양 무릎과 골반',
    moving: '팔꿈치와 날개뼈',
    phases: [
      '강사와 양쪽 손잡이를 확인하고 기구를 향해 무릎을 세워요.',
      '팔꿈치를 넓게 뒤로 보내고 가슴은 골반 위에 둬요.',
      '두 손을 앞으로 보내며 날개뼈도 등 위에서 벌어지게 해요.',
    ],
    check: '뒤로 당길수록 갈비뼈가 들리거나 허리가 젖혀지는지 살펴요.',
    cue: '가슴 높이를 지키며 두 팔꿈치를 뒤로 보내요.',
    sources: [shoulder, gratz],
  },
  'world-cadillac-armsprings-boxing': {
    concept: 'rotation',
    segment: '한 손씩 앞으로 내밀며 가슴을 돌리는 구간',
    question: '두 손의 위치가 바뀔 때 골반과 가슴은 같은 쪽으로 돌아가나요?',
    explanation:
      '양발로 바닥을 딛고 골반을 앞에 두면 가슴과 팔의 회전이 분명하게 보여요. 한쪽 팔을 뻗고 다른 팔꿈치를 당길 때 어깨선과 골반의 방향을 비교해요.',
    anchor: '바닥의 두 발과 앞을 보는 골반',
    moving: '가슴과 두 팔',
    phases: [
      '강사와 양쪽 손잡이를 확인하고 기구를 등진 채 양발을 넓게 디뎌요.',
      '한 손을 내밀며 가슴을 조금 돌리고 반대쪽 팔꿈치는 뒤로 보내요.',
      '두 손이 가운데를 지나도록 바꿔 반대 손을 내밀어요.',
    ],
    check: '발이 돌아가거나 엉덩이 한쪽이 크게 밀리면 몸통 회전을 줄여요.',
    cue: '골반은 정면에 두고 어깨와 팔의 방향을 바꿔요.',
    sources: [cadillacPunch],
  },
  'world-cadillac-cadillac-prone-dart': {
    concept: 'extension',
    question: '다트에서 팔을 뒤로 뻗을 때 목을 길게 두려면 어디를 보나요?',
    explanation:
      '머리가 가슴보다 먼저 들리면 등 위쪽이 펴지기 전에 목이 뒤로 젖혀질 수 있어요. 손끝은 발 쪽으로 보내고 가슴이 들리는 만큼만 시선을 앞쪽으로 옮겨요.',
    anchor: '테이블에 닿은 아랫배와 골반',
    moving: '윗등과 뒤로 뻗는 팔',
    phases: [
      '강사와 양쪽 손잡이를 확인하고 엎드려 두 팔을 몸 옆에 놓아요.',
      '두 팔을 뒤로 길게 보내며 가슴을 조금 들어요.',
      '가슴을 천천히 내려놓고 양손을 동시에 되돌려요.',
    ],
    check: '시선만 먼저 앞쪽으로 가거나 어깨가 귀 옆으로 들리는지 살펴요.',
    cue: '손끝은 뒤로, 정수리는 앞쪽으로 멀리 보내요.',
    sources: [neck, shoulder],
  },
  'world-cadillac-cadillac-quadruped-hip-extension': {
    concept: 'support',
    question: '네발 자세에서 다리를 뻗을 때 허리가 내려가면 어떻게 하나요?',
    explanation:
      '뒤꿈치를 높이 들려고 하면 골반이 앞쪽으로 기울면서 허리가 아래로 내려가기 쉬워요. 두 손과 한 무릎으로 몸을 받치고 허리의 선이 그대로인 범위까지만 다리를 보내요.',
    anchor: '테이블의 양손과 한 무릎',
    moving: '스프링을 건 다리와 고관절',
    phases: [
      '강사가 한쪽 발 고리를 확인하는 동안 양손과 두 무릎을 테이블에 대요.',
      '골반을 정면으로 두고 고리가 걸린 발의 뒤꿈치를 뒤로 길게 보내요.',
      '몸의 무게가 한쪽 손에 쏠리지 않게 무릎을 접어 돌아와요.',
    ],
    check: '발을 뻗은 쪽 골반이 열리거나 한쪽 어깨가 내려가는지 봐요.',
    cue: '허리 높이를 지키며 뒤꿈치는 뒤로 보내요.',
    sources: [pelvis, balance],
  },
  'world-cadillac-cadillac-standing-rolldown': {
    concept: 'articulation',
    question: '서서 롤백 바를 누를 때 등을 한꺼번에 숙이지 않으려면 어떻게 하나요?',
    explanation:
      '고관절에서만 숙이면 가슴과 골반이 한꺼번에 기울어요. 고개와 윗등부터 말아 가며 손이 낮아지는 순서를 살펴보세요.',
    anchor: '바닥을 고르게 딛는 두 발',
    moving: '등과 바를 누르는 양팔',
    phases: [
      '기구 끝에 서서 강사와 바의 연결을 확인하고 두 손으로 롤백 바를 잡아요.',
      '턱을 살짝 끄덕이고 등을 차례로 말아 바를 낮춰요.',
      '바를 놓지 않고 골반부터 등을 차례로 세우며 돌아와요.',
    ],
    check: '상체가 앞으로만 쏠려 뒤꿈치가 바닥에서 떨어지지 않는지 봐요.',
    cue: '고개부터 말고 골반부터 다시 세워요.',
    sources: [curl, neck, gratz],
  },
  'world-cadillac-cadillac-armsprings-salute': {
    concept: 'reach',
    question: '앉아서 손을 이마 위로 밀 때 왜 아래쪽 갈비뼈를 먼저 살피나요?',
    explanation:
      '팔이 머리 가까이 올라갈 때 아래쪽 갈비뼈까지 들리면 상체가 뒤로 밀려요. 앉은 자리 위에 가슴을 두고 두 팔꿈치를 함께 펴 보세요.',
    anchor: '테이블에 닿은 골반과 몸통',
    moving: '양팔과 팔꿈치',
    phases: [
      '강사와 손잡이를 확인하고 기구를 등지고 앉아 두 손을 이마 앞에 모아요.',
      '두 손을 앞쪽 위로 뻗으며 팔꿈치를 나란히 펴요.',
      '팔꿈치를 천천히 굽혀 이마 앞에서 두 손을 다시 모아요.',
    ],
    check: '팔을 뻗으면서 턱이 앞으로 나오거나 한쪽 손이 앞서는지 봐요.',
    cue: '몸통은 길게 세우고 두 손은 사선 위로 뻗어요.',
    sources: [ribCage, gratz],
  },
  'world-cadillac-cadillac-prone-legspring-glute-lift': {
    concept: 'support',
    question: '엎드린 채 한 발을 들면 같은 쪽 골반도 올라가나요?',
    explanation:
      '골반이 다리를 따라 올라가면 허리가 돌아가면서 발이 더 높아질 수 있어요. 테이블에 닿은 양쪽 골반을 기준으로 허벅지만 움직이는 범위를 찾아요.',
    anchor: '골반 앞면과 테이블에 남은 다리',
    moving: '발에 고리를 건 다리의 고관절',
    phases: [
      '강사와 한 발에 건 고리를 확인하고 엎드려 두 다리를 길게 펴요.',
      '무릎을 편 채 고리가 걸린 발을 뒤로 조금 들어요.',
      '골반 높이를 유지하며 다리를 천천히 테이블로 되돌려요.',
    ],
    check: '다리가 올라갈 때 반대쪽 손으로 테이블을 세게 누르는지 살펴요.',
    cue: '양쪽 골반을 나란히 두고 한 발만 가볍게 들어요.',
    sources: [pelvis, movement],
  },
  'world-cadillac-fusion-barre-cadillac-plie-releve': {
    concept: 'heel',
    segment: '뒤꿈치를 든 채 두 무릎을 접었다 펴는 구간',
    question: '뒤꿈치를 든 채로 무릎을 굽힐 때 발 어디로 버티나요?',
    explanation:
      '뒤꿈치가 들리면 앞꿈치가 바닥을 받쳐요. 무릎을 바깥으로 열 때 발가락 한쪽으로만 쏠리지 않도록 양발 앞부분에 무게를 고르게 나눠요.',
    anchor: '기둥을 짚은 한 손과 두 앞꿈치',
    moving: '무릎과 고관절',
    phases: [
      '강사와 기둥의 지지를 확인하고 발끝을 편하게 열어 두 뒤꿈치를 조금 들어요.',
      '무릎과 발끝 방향을 맞추며 엉덩이를 천천히 낮춰요.',
      '두 앞꿈치로 바닥을 눌러 몸을 세운 뒤 뒤꿈치를 내려요.',
    ],
    check: '무릎이 벌어질수록 엄지발가락 쪽이 바닥에서 떨어지는지 봐요.',
    cue: '앞꿈치 전체로 받치며 천천히 앉았다 올라와요.',
    sources: [balance, floorSupport],
  },
  'world-cadillac-fusion-barre-cadillac-arabesque-pulse': {
    concept: 'support',
    segment: '한쪽 다리를 뒤로 뻗어 들어 올리는 구간',
    question: '아라베스크에서 뒤쪽 다리를 더 올리면 상체도 더 숙여야 하나요?',
    explanation:
      '한 다리를 뒤로 길게 뻗으려면 몸의 무게를 지지하는 발 위에 두어야 해요. 상체를 약간 기울인 뒤 그 각도를 지키면 다리와 허리가 따로 움직이는지 살필 수 있어요.',
    anchor: '기둥을 잡은 두 손과 바닥의 한 발',
    moving: '뒤로 든 다리와 고관절',
    phases: [
      '강사와 손을 짚을 곳을 정하고 두 손으로 기둥을 잡아 가슴을 길게 둬요.',
      '한 발로 서서 다른 다리를 뒤로 뻗어 조금 들어요.',
      '상체를 먼저 일으키지 않고 뻗은 다리를 천천히 내려요.',
    ],
    check: '다리를 들 때 같은 쪽 골반이 열리거나 허리가 젖혀지는지 봐요.',
    cue: '발끝은 뒤로 멀리, 가슴은 앞쪽으로 길게 보내요.',
    sources: [floorSupport, balance],
  },
  'world-cadillac-fusion-barre-cadillac-attitude-passe': {
    concept: 'balance',
    question: '들었던 발을 무릎 옆에서 뒤로 보낼 때 몸은 어디로 쏠릴까요?',
    explanation:
      '한 다리를 뒤쪽으로 보내면 몸의 무게중심도 바뀌어요. 바닥에 선 발과 기둥을 잡은 손에 실리는 힘을 비교하면서 중심을 잡아 보세요.',
    anchor: '기둥에 둔 손과 바닥을 딛는 발',
    moving: '무릎을 굽힌 다리와 반대 팔',
    phases: [
      '강사의 도움을 받아 기둥을 잡고 다른 발끝을 서 있는 다리의 무릎 안쪽에 가까이 둬요.',
      '들고 있는 무릎을 굽힌 채 발끝을 뒤쪽 사선으로 보내요.',
      '한 발로 균형을 잡으며 발끝을 다시 무릎 옆으로 되돌려요.',
    ],
    check: '기둥을 잡은 손에 갑자기 무게가 몰리면 다리를 낮춰 두 발로 서요.',
    cue: '딛고 선 발은 그대로 두고 굽힌 다리를 뒤로 보내요.',
    sources: [balance],
  },
  'world-cadillac-fusion-athletic-cadillac-single-leg-hinge-row': {
    concept: 'hinge',
    question: '한 발로 몸을 세우면서 손잡이를 당길 때 두 움직임은 어떻게 맞추나요?',
    explanation:
      '상체를 앞으로 기울이고 한 다리를 뒤로 들면 상체와 뒷다리의 무게가 서 있는 발을 중심으로 균형을 이뤄요. 몸을 일으키며 손을 당길 때는 뒷다리도 함께 낮추면 무게가 뒤로 쏠리는지 알 수 있어요.',
    anchor: '바닥의 지지발',
    moving: '고관절과 뒤로 당기는 두 팔꿈치',
    phases: [
      '강사와 맨몸으로 한 발 서기를 익힌 뒤 손잡이를 잡고 한 다리를 뒤로 들어 상체를 기울여요.',
      '지지발로 바닥을 밀어 일어서며 뒷다리를 낮추고 두 팔꿈치를 뒤로 당겨요.',
      '양팔을 길게 펴며 몸을 조금 기울이고 뒷다리를 다시 뻗어요.',
    ],
    check: '몸이 손잡이에 끌려가거나 서 있는 발이 흔들리면 보조를 받아 두 발로 돌아와요.',
    cue: '몸을 세우며 두 팔꿈치를 한 번에 당겨요.',
    sources: [balance, shoulder, gratz],
  },
  'world-cadillac-fusion-mobility-cadillac-spinal-wave': {
    concept: 'articulation',
    question: '바를 앞으로 밀고 나서 어떤 순서로 등을 펴면 좋을까요?',
    explanation:
      '등을 둥글게 말면 골반에서 윗등까지 곡선이 이어져요. 그 끝에서 가슴을 앞으로 보내면 목만 뒤로 젖히지 않고 윗등을 길게 펼 수 있어요.',
    anchor: '바닥의 두 발과 바를 감싼 양손',
    moving: '척추와 가슴',
    phases: [
      '강사가 상단 스프링과 안전장치를 확인하면 기구 앞에 서서 양손으로 바를 잡아요.',
      '등을 둥글게 말아 바를 앞으로 밀면서 가슴을 길게 보내요.',
      '두 발로 바닥을 밀고 바의 속도를 조절하며 몸을 세워요.',
    ],
    check: '손이 멀어지면서 어깨가 귀 옆으로 올라가면 앞으로 미는 거리를 줄여요.',
    cue: '등을 말아 바를 밀고 가슴을 길게 펴요.',
    sources: [curl, neck, cadillacBar],
  },
  'specialty-cadillac-cadillac-leg-spring-helicopter-scissors': {
    concept: 'support',
    question: '두 다리가 헬리콥터처럼 돌 때 한 바퀴를 다 돌아야 하나요?',
    explanation:
      '두 다리가 앞뒤로 벌어진 자리에서 양옆으로 반원을 그리면 발의 위치가 서로 바뀌어요. 한쪽 발을 위로 보낼 때 다른 발은 멀리 보내며 양쪽 고리가 팽팽하게 유지되는지 확인해요.',
    anchor: '기둥을 짚은 손과 테이블 위의 골반',
    moving: '양쪽 고관절과 반원을 그리는 다리',
    phases: [
      '강사와 시저스를 익힌 뒤 양쪽 발 고리를 확인하고 누워 기둥을 짚어요.',
      '한 다리를 위로, 다른 다리를 멀리 뻗은 채 양옆으로 반원을 그려요.',
      '두 발이 서로의 시작점에 닿으면 천천히 다리를 모아요.',
    ],
    check: '옆으로 벌어진 발이 한쪽으로 쏠리거나 고리 하나가 느슨해지면 원을 줄여요.',
    cue: '두 발이 반원을 그려 서로의 자리로 가요.',
    sources: [cadillacHeli, springTorque],
  },
} as const satisfies Readonly<Record<string, MovementLesson>>;
