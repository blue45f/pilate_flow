/** Catalog groups may share a planning category without sharing the actual apparatus. */
export const suspensionCheck =
  '강사와 전용 벽·천장 고정점과 스트랩, 고리를 확인해요. 캐딜락에 임의로 걸지 않아요.';

const setups = {
  bodhi: ['보디 서스펜션', suspensionCheck],
  konnector: [
    '코넥터 리포머',
    '줄 하나가 네 고리로 이어지는 호환 리포머를 써요. 한쪽이 움직일 때 반대편 고리도 살펴요.',
  ],
  corealign: [
    '리포머 응용',
    '코어얼라인에서 쓰는 동작을 리포머 한 대의 움직이는 판에 맞춘 연습이에요.',
  ],
  motr: ['폼롤러와 밴드', 'MOTR에서 쓰는 동작을 매트 위 폼롤러와 밴드로 연습해요.'],
  spine: ['스파인 코렉터', '낮은 단과 둥근 면이 있는 기구예요. 어느 쪽에 몸을 기대는지 먼저 봐요.'],
  arc: ['스몰 배럴', '작은 곡면이 윗등을 받쳐요. 기구가 바닥에서 밀리지 않는지 확인해요.'],
  split: [
    '분리 페달 체어',
    '좌우 페달을 따로 움직일 수 있는 체어예요. 시작 전에 강사와 잠금 상태를 확인해요.',
  ],
  high: ['하이 체어', '높은 등받이와 손잡이가 있는 체어예요. 손과 발을 둘 자리를 강사와 확인해요.'],
  arm: ['암 체어', '등받이 뒤에 팔 운동용 스프링이 있는 전용 의자예요.'],
  foot: [
    '풋 코렉터',
    '발을 얹는 작은 페달과 받침이 한 세트예요. 기구와 발이 미끄러지지 않는지 확인해요.',
  ],
  pole: [
    '페디풀',
    '세로 기둥과 양쪽 손잡이 스프링을 쓰는 기구예요. 강사와 기둥을 기준으로 설 위치를 정해요.',
  ],
  tower: [
    '기요틴 타워',
    '두 기둥 사이를 수직으로 오가는 바를 봐요. 강사가 사용하는 기구와 고정 장치를 먼저 확인해요.',
  ],
  monkey: [
    '타워 몽키',
    '타워마다 바가 움직이는 길과 고정 방식이 달라요. 강사가 설치한 바를 짚는 손과 발을 봐요.',
  ],
  neck: [
    '넥 스트레처',
    '강사가 전용 기구로 보여 주는 시범이에요. 목에 밴드를 걸어 따라 하지 마세요.',
  ],
  jump: [
    '점프보드 리포머',
    '리포머용 점프보드를 써요. 시작 전에 강사와 보드가 고정됐는지 확인해요.',
  ],
  bag: ['빈백 롤업', '줄이 달린 막대를 돌려 아래쪽 추를 움직여요.'],
  wall: ['벽과 매트', '등을 기댈 수 있는 벽 앞에 서요. 양팔을 벌릴 공간을 비워 둬요.'],
  chair: ['일반 의자', '팔걸이가 있고 밀리거나 접히지 않는 의자를 준비해요.'],
  short: [
    '숏박스와 막대',
    '박스와 발을 받칠 스트랩이 고정됐는지 강사와 확인해요. 막대는 양손에 들어요.',
  ],
  strap: [
    '리포머와 긴 스트랩',
    '한쪽 발에 걸 긴 스트랩을 준비해요. 양쪽 고리를 함께 쓰는 동작과 구분해요.',
  ],
  hang: [
    '캐딜락과 발목 고리',
    '강사가 발목을 받치는 고리를 준비해요. 윗등이 매트에 닿아 있는 구간을 보여 줘요.',
  ],
} as const;
export type SetupKind = keyof typeof setups;
export interface StudioSetup {
  kind: SetupKind;
  name: string;
  note: string;
}

const groups: readonly [stem: string, kind: SetupKind][] = [
  ['cadillac-bodhi-suspension-', 'bodhi'],
  ['reformer-konnector-', 'konnector'],
  ['reformer-corealign-', 'corealign'],
  ['mat-motr-', 'motr'],
  ['barrel-arc-', 'spine'],
  ['barrel-desk-reset-barrel-pillow-supported-chest-expansion', 'spine'],
  ['barrel-spiral-wave-barrel-arch-to-curl-windmill', 'spine'],
  ['barrel-small-barrel-', 'arc'],
  ['chair-split-chair-', 'split'],
  ['chair-high-chair-', 'high'],
  ['cadillac-arm-chair-', 'arm'],
  ['chair-foot-corrector-', 'foot'],
  ['cadillac-pedopull-', 'pole'],
  ['cadillac-guillotine-tower-supine-vertical-leg-press', 'tower'],
  ['cadillac-guillotine-tower-monkey-articulation-stretch', 'monkey'],
  ['cadillac-neck-stretcher-', 'neck'],
  ['reformer-jumpboard-', 'jump'],
  ['reformer-athletic-reformer-jumpboard-single-leg-turnout-land', 'jump'],
  ['mat-bean-bag-rollup-forearm-wrist-endurance', 'bag'],
  ['mat-wall-classical-roll-down-arm-circles-peel', 'wall'],
  ['chair-senior-chair-supported-sit-to-stand-transfer', 'chair'],
  ['reformer-sport-golfer-reformer-shortbox-twist-and-reach', 'short'],
  ['reformer-sport-runner-supine-strap-reciprocal-psoas-march', 'strap'],
];

export function studioSetupKind(id: string): SetupKind | undefined {
  if (id.split('--', 1)[0] === 'crawled-cadillac-hanging-pullups') return 'hang';
  if (!id.startsWith('specialty-')) return;
  const root = id.slice('specialty-'.length).split('--', 1)[0];
  return groups.find(([stem]) => (stem.endsWith('-') ? root.startsWith(stem) : root === stem))?.[1];
}

/** Resolve only after comparing the instructor's copy with the catalog. */
export function studioSetup(id: string): StudioSetup | undefined {
  const kind = studioSetupKind(id);
  if (!kind) return;
  if (kind === 'motr' && !id.startsWith('specialty-mat-motr-roller-supine-')) {
    return {
      kind,
      name: '매트와 밴드',
      note: 'MOTR 동작을 바닥에서 밴드로 연습해요. 밴드를 고정할 자리를 강사와 먼저 확인해요.',
    };
  }
  const [name, note] = setups[kind];
  return { name, note, kind };
}
