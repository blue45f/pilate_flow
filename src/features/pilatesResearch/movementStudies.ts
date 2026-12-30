import type { PilatesStudy } from './studies';

// Apparatus, contact points and measured outcomes were checked against each paper.
// The collection script only rechecks the identifiers and bibliographic metadata.
export const movementStudies = [
  {
    id: 'mat-feedback',
    title: '매트에서 구두 안내를 들었을 때',
    author: 'Kim DE',
    journal: 'J Korean Phys Ther',
    year: 2024,
    doi: '10.18857/jkpt.2024.36.4.139',
    url: 'https://doi.org/10.18857/jkpt.2024.36.4.139',
    methods:
      '여성 15명이 하프 롤백·레그 풀 프런트·사이드 벤드·네발기기에서 한 팔과 반대쪽 다리 들기를 했다. 매트 동작 중 구두 안내가 있을 때와 없을 때 표면 근전도를 쟀다.',
    finding: '네 동작 모두 안내를 들었을 때 오른쪽 내복사근·외복사근·다열근의 신호가 더 컸다.',
    limit:
      '모두 안내 없이 먼저 했다. 두 번째 시도에서 익숙해진 영향과 안내의 효과를 분리하기 어렵다.',
    tags: [
      '매트',
      '하프 롤백',
      '레그 풀 프런트',
      '사이드 벤드',
      '네발기기',
      '구두 안내',
      '표면 근전도',
    ],
  },
  {
    id: 'toe-tap-ultrasound',
    title: '토 탭과 데드 버그에서 초음파로 본 몸통 근육',
    author: 'Tsartsapakis I',
    journal: 'J Funct Morphol Kinesiol',
    year: 2024,
    doi: '10.3390/jfmk9020070',
    pmid: '38651428',
    url: 'https://doi.org/10.3390/jfmk9020070',
    methods:
      '성인 44명이 토 탭과 데드 버그 등 바닥 동작 7가지를 했다. 배를 안으로 당길 때와 몸통 둘레에 힘을 줄 때 초음파로 세 근육의 두께를 쟀다.',
    finding:
      '배를 당겼을 때 버드 독과 사이드 플랭크에서 세 근육의 평균 두께 변화율이 토 탭보다 컸다. 각자 쉴 때의 두께를 기준으로 비교했다.',
    limit: '동작을 하는 순간의 두께 변화다. 근력이 얼마나 늘었는지는 알 수 없다.',
    tags: ['매트', '토 탭', '데드 버그', '버드 독', '사이드 플랭크', '초음파'],
  },
  {
    id: 'quadruped-scapula',
    title: '네발기기에서 날개뼈를 움직이는 범위와 다리 지지',
    author: 'Jung EY',
    journal: 'Life (Basel)',
    year: 2025,
    doi: '10.3390/life15121840',
    pmid: '41465779',
    url: 'https://doi.org/10.3390/life15121840',
    methods:
      '필라테스 경험이 있는 남성 26명이 네발기기에서 날개뼈를 모으고 벌렸다. 한 다리를 드는지와 가슴을 내리는 범위를 달리해 여섯 근육의 표면 근전도를 쟀다.',
    finding:
      '앞톱니근 신호는 한 다리를 들고 중립에서 바닥을 밀 때 가장 컸다. 가슴을 더 내리는 조건에서는 등세모근 신호가 더 컸다.',
    limit: '팔꿈치를 편 동작을 비교했다. 팔을 굽혔다 펴는 푸시업에 그대로 적용하기 어렵다.',
    tags: ['매트', '견갑 푸시업', '네발기기', '날개뼈', '표면 근전도'],
  },
  {
    id: 'teaser-mat-thickness',
    title: '티저를 할 때 매트 두께와 압력중심의 이동',
    author: 'Woo BH',
    journal: 'Iran J Public Health',
    year: 2022,
    doi: '10.18502/ijph.v51i9.10571',
    pmid: '36743376',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9884365/',
    methods:
      '숙련자 7명이 두께가 0.6·1.5·3.5cm인 매트에서 티저를 했다. 힘판으로 압력중심의 이동을, 근전도로 네 근육의 신호를 쟀다.',
    finding:
      '압력중심이 움직인 평균 거리는 3.5cm 매트에서 가장 짧았다. 허벅지 앞쪽 근육의 신호 차이는 뚜렷하지 않았다.',
    limit: '적은 인원을 살펴본 학술지 서신이다. 이 결과만으로 알맞은 매트 두께를 정하기 어렵다.',
    tags: ['매트', '티저', '압력중심', '근전도'],
  },
  {
    id: 'chair-pull-up',
    title: '체어 풀업에서 스프링을 거는 높이',
    author: 'Sacco ICN',
    journal: 'Motriz',
    year: 2014,
    doi: '10.1590/S1980-65742014000200011',
    url: 'https://www.scielo.br/j/motriz/a/nD9L98mhY7YhqsDJ33bJFxH/?lang=en',
    methods:
      '숙련자 9명이 양손은 좌판에, 발 앞쪽은 페달에 두고 풀업을 했다. 페달을 위로 당겨 주는 스프링 두 개의 고리 높이를 바꿔 표면 근전도를 쟀다.',
    finding: '올라갈 때와 내려올 때 모두 낮은 고리에서 복직근과 내복사근 신호가 더 컸다.',
    limit:
      '같은 체어에서 고리의 위치를 바꿨다. 스프링 수나 종류를 바꿨을 때의 결과는 따로 확인해야 한다.',
    tags: ['체어', '풀업', '스프링', '표면 근전도'],
  },
  {
    id: 'chair-prone-swan',
    title: '운다 체어에서 엎드려 하는 스완',
    author: 'Panhan AC',
    journal: 'Fisioterapia Brasil',
    year: 2019,
    doi: '10.33233/fb.v20i3.2261',
    url: 'https://doi.org/10.33233/fb.v20i3.2261',
    methods:
      '필라테스 경험이 있는 여성 15명이 좌판에 골반을 대고 엎드렸다. 양손을 페달에 대고 페달이 올라올 때 몸통을 펴며 등과 배의 근전도 신호를 비교했다.',
    finding: '측정한 근육의 신호를 비율로 비교했을 때 배 쪽보다 등 쪽의 활동이 두드러졌다.',
    limit:
      '양손과 골반을 체어에 지지한 조건이다. 매트에서 양손을 떼고 하는 스완과는 지지점이 다르다.',
    tags: ['운다 체어', '스완', '근전도'],
  },
  {
    id: 'leg-circle-springs',
    title: '레그 서클을 매트와 캐딜락에서 할 때',
    author: 'Paula RM',
    journal: 'Fisioterapia e Pesquisa',
    year: 2020,
    doi: '10.1590/1809-2950/19015827032020',
    url: 'https://www.scielo.br/j/fp/a/q349rH8yychQPXj4Bn5vXCK/?lang=en',
    methods:
      '필라테스 강사 13명이 누워서 두 다리로 원을 그렸다. 매트와 캐딜락의 높은 고리·중간 고리에서 각각 10회씩 하며 몸통 근전도를 쟀다.',
    finding:
      '복직근과 외복사근 신호는 매트에서 더 컸다. 캐딜락에서는 중간 고리보다 높은 고리에서 다열근 신호가 컸다.',
    limit:
      '고리 높이에 따라 시작할 때의 고관절 각도도 달랐다. 차이를 고리 높이만으로 설명하기 어렵다.',
    tags: ['매트', '캐딜락', '레그 서클', '다리 스프링', '근전도'],
  },
  {
    id: 'roll-up-cadillac',
    title: '매트 롤업과 캐딜락 롤백',
    author: 'Da Rosa EF',
    journal: 'Fisioterapia Brasil',
    year: 2018,
    doi: '10.33233/fb.v19i2.2306',
    url: 'https://doi.org/10.33233/fb.v19i2.2306',
    methods:
      '여성 11명이 매트에서 롤업을, 캐딜락에서 스프링 두 개에 연결된 바를 잡고 롤백을 했다. 각각 8회씩 하며 몸통 세 근육의 표면 근전도를 쟀다.',
    finding:
      '몸을 접을 때와 펼 때 모두 매트 롤업에서 외복사근 신호가 더 컸다. 내복사근과 다열근은 뚜렷한 차이가 없었다.',
    limit: '동작과 손의 지지 방식이 함께 달라졌다. 스프링만의 영향은 구분하기 어렵다.',
    tags: ['매트', '캐딜락', '롤업', '롤백', '표면 근전도'],
  },
  {
    id: 'cadillac-arm-direction',
    title: '캐딜락에서 팔을 앞으로 뻗을 때와 뒤로 당길 때',
    author: 'Kim J',
    journal: 'Korean J Sports Med',
    year: 2018,
    doi: '10.5763/kjsm.2018.36.4.197',
    url: 'https://doi.org/10.5763/kjsm.2018.36.4.197',
    methods:
      '여성 9명이 서서 양손에 스프링 손잡이를 잡았다. 캐딜락에 등을 지고 팔을 앞으로 뻗거나 기구를 마주 보고 팔을 뒤로 당기며 몸통 근육의 표면 근전도를 쟀다.',
    finding:
      '각 근육의 최대 수축 때와 비교한 신호 비율은 앞으로 뻗을 때 외복사근에서, 뒤로 당길 때 척추를 따라 놓인 등 근육(흉최장근)에서 가장 높았다.',
    limit:
      '팔을 움직이는 방향과 기구를 바라보는 방향이 함께 바뀌었다. 무릎을 대거나 바를 잡는 동작은 따로 살펴봐야 한다.',
    tags: ['캐딜락', '팔 스프링', '체스트 익스팬션', '표면 근전도'],
  },
  {
    id: 'footwork-v',
    title: '풋워크에서 발을 벌리거나 밴드를 둘렀을 때',
    author: 'Lemos LPM',
    journal: 'Fisioterapia Brasil',
    year: 2019,
    doi: '10.33233/fb.v20i4.3066',
    url: 'https://doi.org/10.33233/fb.v20i4.3066',
    methods:
      '필라테스를 세 달 이상 해 온 여성 20명이 리포머에서 발 앞쪽으로 풋바를 밀었다. 평행·V자·넓은 V자와 평행 자세에 공이나 밴드를 더한 두 조건에서 표면 근전도를 쟀다.',
    finding: '무릎에 밴드를 둘렀을 때 중둔근 신호가 나머지 네 조건보다 컸다.',
    limit: '발을 벌려 돌리면 무릎 안쪽의 특정 근육만 더 많이 쓰인다고 단정할 근거는 부족했다.',
    tags: ['리포머', '풋워크', '발끝', '필라테스 V', '밴드', '표면 근전도'],
  },
  {
    id: 'footwork-contact',
    title: '풋바에 발 앞쪽·가운데·뒤꿈치를 댈 때',
    author: 'Lyra LLL',
    journal: 'Saúde Coletiva (Barueri)',
    year: 2025,
    doi: '10.36489/saudecoletiva.2025v15i94p14939-14954',
    url: 'https://revistasaudecoletiva.com.br/index.php/saudecoletiva/article/download/3365/4361/15523',
    methods:
      '필라테스 경험이 없는 대학생 25명이 리포머에서 풋워크를 했다. 발 앞쪽·가운데·뒤꿈치로 번갈아 풋바를 밀며 오른쪽 다리의 근전도를 쟀다.',
    finding:
      '뒤꿈치를 댔을 때는 정강이 앞쪽 근육에서, 발 앞쪽을 댔을 때는 종아리 뒤쪽의 비복근과 가자미근에서 신호가 더 컸다.',
    limit: '처음 배우는 사람의 오른쪽 다리만 측정했다. 좌우 차이나 숙련자의 반응은 알 수 없다.',
    tags: ['리포머', '풋워크', '아치', '뒤꿈치', '근전도'],
  },
  {
    id: 'footwork-ankle-motion',
    title: '풋워크 세 자세에서 발목이 움직인 범위',
    author: 'Sacco ICN',
    journal: 'Fisioterapia Brasil',
    year: 2016,
    doi: '10.33233/fb.v16i4.12',
    url: 'https://doi.org/10.33233/fb.v16i4.12',
    methods:
      '필라테스 경험이 있는 성인 25명이 리포머에 누워 아치·뒤꿈치·V자 자세로 풋워크를 했다. 무릎과 발목의 각도 변화와 다리 근전도를 비교했다.',
    finding:
      '뒤꿈치를 댔을 때 발목이 움직인 범위가 가장 작았다. 이때 무릎을 펴고 굽히는 두 구간 모두 앞정강근 신호가 더 컸다.',
    limit:
      '이 실험에서 발을 놓은 위치에 따른 차이다. 발목이 덜 움직인다고 더 좋은 자세로 볼 수 없다.',
    tags: ['리포머', '풋워크', '뒤꿈치', '필라테스 V', '발목 각도', '근전도'],
  },
  {
    id: 'footwork-force',
    title: '풋워크에서 두 발이 각자 미는 힘',
    author: 'Machado CN',
    journal: 'Fisioterapia em Movimento',
    year: 2016,
    doi: '10.1590/1980-5918.029.004.AO02',
    url: 'https://www.scielo.br/j/fm/a/4KxMz9ybPJttLmq7SrhQDWb/?lang=en',
    methods:
      '필라테스에 익숙한 성인 20명이 리포머에서 스프링 강도를 바꿔 풋워크를 10회씩 했다. 두 개의 힘판으로 양발이 수평으로 미는 힘을 따로 쟀다.',
    finding:
      '강한 스프링에서 각 발이 낸 최대 힘이 더 컸다. 좌우 최대 힘에 뚜렷한 차이가 나타난 건 약한 스프링을 썼을 때였다.',
    limit: '두 종류의 스프링으로 본 집단 결과다. 개인의 좌우 차이를 판정하는 기준으로 쓸 수 없다.',
    tags: ['리포머', '풋워크', '스프링', '힘판', '좌우 차이'],
  },
  {
    id: 'teaser-hundred-hold',
    title: '헌드레드와 티저를 멈춰서 유지할 때',
    author: 'Souza EF',
    journal: 'Rev Bras Med Esporte',
    year: 2012,
    doi: '10.1590/S1517-86922012000200008',
    url: 'https://www.scielo.br/j/rbme/a/tTKbZzWhDXsXmjVMRTBTWVm/?lang=pt',
    methods:
      '숙련 여성 11명이 매트와 리포머에서 헌드레드를, 매트와 캐딜락에서 티저를 했다. 자세를 유지하는 동안 처음과 끝을 뺀 5초간 양쪽 복직근과 대퇴직근의 근전도를 쟀다.',
    finding:
      '각 근육이 최대로 힘을 낼 때에 비해 헌드레드에서는 대퇴직근, 캐딜락 티저에서는 복직근의 신호 비율이 더 높았다.',
    limit:
      '자세를 유지한 구간만 비교했다. 몸을 일으키거나 팔을 위아래로 움직이는 동안의 변화는 알 수 없다.',
    tags: ['매트', '리포머', '캐딜락', '헌드레드', '티저', '근전도'],
  },
  {
    id: 'double-leg-lower',
    title: '두 다리를 내린 뒤 멈췄을 때 기구별 차이',
    author: 'Yuk HJ',
    journal: 'Phys Ther Rehabil Sci',
    year: 2024,
    doi: '10.14474/ptrs.2024.13.4.504',
    url: 'https://doi.org/10.14474/ptrs.2024.13.4.504',
    methods:
      '성인 20명이 누워서 두 다리를 내려 고관절 각도를 45도로 유지했다. 매트와 리포머 발 스트랩, 캐딜락 다리 스프링 세 조건에서 표면 근전도를 쟀다.',
    finding:
      '복직근·외복사근 신호는 매트에서, 허벅지 뒤쪽의 대퇴이두근·반힘줄근 신호는 캐딜락에서 가장 컸다.',
    limit:
      '허리에 댄 센서로 압력을 확인하며 멈춘 10초 중 6초만 분석했다. 다리를 내리는 도중의 차이는 알 수 없다.',
    tags: ['매트', '리포머', '캐딜락', '레그 로우어', '다리 스프링', '표면 근전도'],
  },
] as const satisfies readonly PilatesStudy[];
