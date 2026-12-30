import type { Concept, LessonSource } from './types';

const merrithew = 'https://www.merrithew.com/stott-pilates/warmup/en/';
const physics = 'https://openstax.org/books/college-physics-2e/pages/';
const principle = (label: string, url: string): LessonSource => ({ label, url, scope: 'principle' });

export const reading = {
  breath: principle('메리듀 · 호흡', merrithew + 'principles/breathing'),
  head: principle('메리듀 · 머리와 목의 위치', merrithew + 'principles/head-neck-placement'),
  ribs: principle('메리듀 · 갈비뼈의 위치', merrithew + 'principles/rib-cage-placement'),
  pelvis: principle('메리듀 · 골반의 위치', merrithew + 'principles/pelvic-placement'),
  shoulder: principle('메리듀 · 어깨뼈의 움직임', merrithew + 'principles/shoulder-stability'),
  rolling: principle('메리듀 · 골반에서 등까지 굴리기', merrithew + 'warm-ups/hip-rolls'),
  turn: principle('메리듀 · 옆으로 누워 몸통 돌리기', merrithew + 'warm-ups/spinal-rotation'),
  stability: principle('오픈스택스 · 무게중심과 안정성', physics + '9-3-stability'),
  lever: principle('오픈스택스 · 회전시키는 힘', physics + '9-2-the-second-condition-for-equilibrium'),
  stretch: principle('오픈스택스 · 탄성력', 'https://openstax.org/books/university-physics-volume-1/pages/5-6-common-forces'),
  planes: principle('오픈스택스 · 관절이 움직이는 방향', 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements'),
  clam: { label: '고관절 각도와 골반 위치에 따른 클램 동작 연구', url: 'https://pubmed.ncbi.nlm.nih.gov/23485733/', scope: 'exercise' },
  springs: { label: '밸런스드바디 · 리포머 스프링의 역할', url: 'https://thecore.pilates.com/whats-the-big-deal-about-springs/', scope: 'equipment' },
} satisfies Record<string, LessonSource>;

interface ConceptExplanation {
  label: string;
  title: string;
  reason: string;
  states: readonly [string, string];
  observations: readonly [string, string];
  source: LessonSource;
}

export const concepts = {
  breath: {
    label: '호흡',
    title: '들이쉴 때 어디가 넓어질까요?',
    reason: '숨을 들이쉬면 갈비뼈 사이가 벌어지면서 가슴 안쪽 공간이 커져요. 몸통 옆과 등 쪽에서도 작은 움직임을 느낄 수 있어요.',
    states: ['들이쉴 때', '내쉴 때'],
    observations: ['양옆과 등 쪽으로 가슴이 넓어져요.', '갈비뼈가 원래 자리로 돌아와요.'],
    source: reading.breath,
  },
  lever: {
    label: '지렛대',
    title: '같은 무게인데 왜 더 무겁게 느껴질까요?',
    reason: '관절에서 무게가 아래로 작용하는 선까지의 가로 거리가 길수록, 무게가 관절을 돌리려는 효과가 커져요. 같은 물건을 들고 팔을 뻗을 때와 몸 가까이 가져올 때를 떠올려 보세요.',
    states: ['가까이', '멀리'],
    observations: ['가로 거리가 짧아 버티는 힘이 덜 들어요.', '같은 무게여도 가로 거리가 길어지면 더 큰 힘으로 버텨야 해요.'],
    source: reading.lever,
  },
  support: {
    label: '지지면',
    title: '바닥에 닿는 곳이 달라지면요?',
    reason: '바닥에 닿는 지점들을 이은 안쪽을 지지면이라고 해요. 정지한 상태에서 지지면이 넓으면 무게중심이 조금 옮겨져도 균형을 유지할 여유가 생겨요.',
    states: ['넓은 지지', '좁은 지지'],
    observations: ['발 사이에 여유가 있어요. 위에서 내려다본 그림이에요.', '발을 모으면 같은 흔들림에도 중심이 가장자리에 가까워져요.'],
    source: reading.stability,
  },
  spring: {
    label: '탄성력',
    title: '당길 때와 돌아올 때, 힘은 어느 쪽으로 작용할까요?',
    reason: '늘어난 스프링은 짧아지는 방향으로 당겨요. 움직임이 그 방향을 거스르면 저항이 되고, 같은 방향으로 움직일 때는 돌아오는 힘을 보태요. 몸을 받치는 역할은 연결 위치와 자세에 따라 달라져요.',
    states: ['늘릴 때', '되돌릴 때'],
    observations: ['움직이는 방향과 스프링이 당기는 방향이 반대예요.', '스프링이 돌아오는 쪽으로 당겨 줘요. 돌아올 때도 속도를 조절해요.'],
    source: reading.stretch,
  },
  articulation: {
    label: '등을 차례로 움직이기',
    title: '등이 닿는 순서를 어떻게 알 수 있을까요?',
    reason: '한꺼번에 움직일 때와 등 위쪽부터 조금씩 내려놓을 때는 매트에 닿는 곳이 달라져요. 어느 부분이 먼저 닿는지 살피면 몸통의 움직임을 구분하기 쉬워요.',
    states: ['한 번에', '차례로'],
    observations: ['몸통 전체가 비슷한 각도로 기울어요.', '등 위쪽이 먼저 닿고 등 아래쪽과 골반이 뒤따라요.'],
    source: reading.rolling,
  },
  rotation: {
    label: '회전',
    title: '어느 쪽이 돌아갔을까요?',
    reason: '두 부분이 똑같이 돌아가면 서로 이루는 각도는 바뀌지 않아요. 한쪽을 기준으로 삼으면 다른 쪽이 얼마나 돌아갔는지 구분할 수 있어요.',
    states: ['나란히', '한쪽만 회전'],
    observations: ['위에서 본 두 선이 같은 방향을 향해요.', '초록 선에 비해 붉은 선의 방향이 달라져요.'],
    source: reading.planes,
  },
  'side-bend': {
    label: '옆으로 기울이기',
    title: '몸통이 기울면 어느 쪽이 길어질까요?',
    reason: '몸통을 옆으로 기울이면 기운 쪽의 갈비뼈와 골반이 가까워지고 반대쪽 사이는 멀어져요. 어깨만 올릴 때와 옆구리가 길어질 때를 구분해 보세요.',
    states: ['몸통 세우기', '옆으로 기울이기'],
    observations: ['양쪽 갈비뼈에서 골반까지의 간격을 살펴봐요.', '바깥쪽의 붉은 선이 길어져요.'],
    source: reading.planes,
  },
  'pelvic-tilt': {
    label: '골반 기울기',
    title: '무릎을 세우고 누우면 허리 아래에 얼마나 공간이 남나요?',
    reason: '골반이 기울면 허리의 곡선도 달라져요. 허리가 바닥에 닿는 정도는 사람마다 달라요. 허리 아래를 억지로 누르지 말고, 기울이기 전과 후의 느낌을 비교해 보세요.',
    states: ['편히 놓기', '배꼽 쪽으로'],
    observations: ['옆에서 보면 허리와 매트 사이에 작은 틈이 보여요.', '골반의 앞쪽이 배꼽에 가까워지면 허리 밑 공간이 줄어들어요.'],
    source: reading.pelvis,
  },
  extension: {
    label: '등 펴기',
    title: '가슴을 앞쪽으로 뻗으면 등이 어떻게 펴지나요?',
    reason: '갈비뼈가 붙은 등 위쪽을 흉추라고 해요. 흉추가 펴지면 가슴 앞쪽이 열려요. 엎드려 가슴을 드는 예에서 목과 등 위쪽의 움직임을 함께 살펴보세요.',
    states: ['엎드리기', '가슴 열기'],
    observations: ['가슴과 매트 사이의 거리를 살펴보세요.', '가슴이 앞으로 길어지면서 조금 들리고 시선도 함께 옮겨가요.'],
    source: reading.ribs,
  },
  flexion: {
    label: '등 굽히기',
    title: '등을 둥글게 말면 앞쪽은 어떻게 될까요?',
    reason: '윗몸을 굽히면 앞쪽 갈비뼈가 골반에 가까워져요. 누워서 등 위쪽을 매트에서 조금 떼는 모습을 옆에서 볼게요.',
    states: ['편히 눕기', '등 말기'],
    observations: ['갈비뼈 앞쪽과 골반 사이의 거리를 봐요.', '등이 둥글어지면서 두 점 사이가 짧아져요.'],
    source: reading.ribs,
  },
  heel: {
    label: '발바닥과 균형',
    title: '발바닥의 어느 부분이 바닥을 누르고 있나요?',
    reason: '뒤꿈치가 올라갈수록 몸을 받치는 범위가 달라져요. 높이와 균형의 관계를 살피려면 발 앞쪽과 뒤꿈치가 바닥에 닿는 순간을 비교해 보세요.',
    states: ['발바닥 전체', '뒤꿈치 들기'],
    observations: ['발 앞쪽부터 뒤꿈치까지 넓게 받쳐요.', '뒤꿈치가 떨어지면 발 앞쪽으로만 몸을 받쳐요.'],
    source: reading.stability,
  },
  slide: {
    label: '발을 미는 길',
    title: '발을 밀면 무릎과 골반은 어떻게 변하나요?',
    reason: '등을 대고 누운 상태에서 뒤꿈치를 멀리 보내면 무릎과 고관절 앞쪽이 함께 펴져요. 골반을 기준으로 발이 지나간 거리를 살펴보세요.',
    states: ['무릎 세우기', '발 밀기'],
    observations: ['발을 가까이 두면 무릎이 높이 올라와요.', '뒤꿈치가 멀어지면서 무릎이 낮아져요.'],
    source: reading.planes,
  },
  reach: {
    label: '팔과 몸통',
    title: '손끝을 멀리 보낼 때 몸도 따라가나요?',
    reason: '팔이 앞으로 나갈 때 어깨뼈도 갈비뼈 위에서 같이 움직여요. 그동안 몸통이 얼마나 옮겨 가는지 보려면 양쪽 골반을 이은 선을 기준으로 삼아 보세요.',
    states: ['시작 위치', '한 팔 뻗기'],
    observations: ['등 쪽에서 두 어깨와 골반을 내려다본 모습이에요.', '한쪽 팔과 어깨뼈가 멀어져도 골반을 이은 선은 그대로예요.'],
    source: reading.shoulder,
  },
  hinge: {
    label: '고관절 접기',
    title: '다리와 몸통 사이의 각도는 어떻게 달라질까요?',
    reason: '고관절은 골반과 허벅지뼈가 만나는 곳이에요. 몸통과 허벅지가 가까워지면 앞쪽의 각도가 작아지고, 다시 멀어지면 각도가 커져요.',
    states: ['접기', '펴기'],
    observations: ['골반과 허벅지뼈가 만나는 점을 찾아요.', '몸통과 허벅지 앞쪽 사이가 벌어져요.'],
    source: reading.planes,
  },
  roller: {
    label: '롤러 위 균형',
    title: '롤러에서 손을 떼면 왜 흔들릴까요?',
    reason: '세로로 놓은 폼롤러가 등을 받치는 자리는 매트보다 좁고 바닥도 둥글어요. 양손을 매트에 내려놓으면 몸통이 옆으로 움직일 때 손으로 바닥을 눌러 조절할 수 있어요.',
    states: ['두 손 짚기', '손 떼기'],
    observations: ['발 쪽에서 봤을 때 두 손과 롤러가 몸통을 함께 받쳐요.', '두 손이 떨어지면 몸통 아래 둥근 롤러에 더 많이 기대게 돼요.'],
    source: { label: '필라테스 애니타임 · 폼롤러 위에서 균형 잡기', url: 'https://www.pilatesanytime.com/blog/equipment/foam-roller-pilates-workouts-more-than-a-massage', scope: 'equipment' },
  },
  ring: {
    label: '링의 탄성',
    title: '양손에 느껴지는 힘은 어느 쪽을 향할까요?',
    reason: '두 손으로 링 양쪽을 누르면 링은 원래 모양으로 돌아가려고 손바닥을 바깥으로 밀어요. 누르던 힘을 조금씩 줄이면 링의 모양이 바뀌는 속도도 조절할 수 있어요.',
    states: ['가볍게 잡기', '누르기'],
    observations: ['두 손이 마주 보도록 링을 잡은 모습이에요.', '두 손은 안쪽으로 누르고 초록 화살표처럼 링은 양손을 바깥으로 밀어요.'],
    source: reading.stretch,
  },
  suspension: {
    label: '하프 행잉',
    title: '하프 행잉에서는 무엇이 몸을 받칠까요?',
    reason: '고리는 발목을 위에서 받치고 매트는 윗등을 아래에서 받쳐요. 골반과 매트 사이에 공간이 생겨도 두 지지점은 그대로예요. 강사가 보여 주는 구간만 관찰하세요.',
    states: ['윗등과 매트', '발목과 고리'],
    observations: ['윗등은 매트 위에 있고 양팔은 몸 옆에 놓여 있어요.', '양쪽 발목을 따로 받쳐요. 고리 착용과 해제는 강사가 직접 도와야 해요.'],
    source: principle('온라인 필라테스 클래스 · 하프 행잉의 지지점', 'https://onlinepilatesclasses.com/pilates-exercises/cadillac-exercises/cadillac-fuzzies-half-hanging'),
  },
  scapula: {
    label: '어깨뼈',
    title: '팔꿈치를 펴 둔 채로도 가슴이 움직일 수 있나요?',
    reason: '어깨뼈는 등 위쪽에서 갈비뼈를 따라 미끄러져요. 네발기기 자세로 바닥을 밀면 두 어깨뼈의 안쪽 가장자리가 서로 멀어져요. 두 손으로 미는 힘을 늦추면 다시 가까워져요.',
    states: ['모으기', '벌리기'],
    observations: ['뒤에서 보면 두 어깨뼈가 등의 가운데 선에 가까워져요.', '두 어깨뼈 사이가 넓어져요. 팔꿈치는 편 채로 움직여요.'],
    source: principle('메리듀 · 어깨뼈의 움직임', merrithew + 'warm-ups/scapula-isolations'),
  },
  balance: {
    label: '균형',
    title: '몸의 중심은 어느 쪽에 있을까요?',
    reason: '가만히 서 있을 때 몸의 무게중심에서 바닥으로 수직선을 내려 보세요. 이 선이 발이 받치는 범위의 가장자리에 가까워지면 같은 자세로 버틸 여유가 줄어요.',
    states: ['가운데', '한쪽으로'],
    observations: ['점선이 두 발 가운데를 지나요.', '점선이 한 발 쪽으로 가까워져요.'],
    source: reading.stability,
  },
} as const satisfies Record<Concept, ConceptExplanation>;
