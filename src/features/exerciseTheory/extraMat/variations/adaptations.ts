import type { Changes } from './types';

// A changed hand, foot or prop sometimes changes more than one of the three phases.
export const adaptations: Readonly<Record<string, Changes>> = {
  'original-mat-side-leg-lift--var-miniball': {
    setup: '옆으로 누워 머리를 받쳐요. 양 발목 사이에 공을 끼우고 위쪽 손으로 바닥을 짚어요.',
    moving: '공을 사이에 둔 두 다리',
    check: '골반이 뒤로 구르면 드는 높이를 줄여요. 발목이 벌어지면 먼저 다리를 내려놓고 공의 위치를 다시 잡아요.',
    finish: '두 발목 사이를 그대로 유지하며 두 다리를 천천히 내려놔요. 반대쪽도 해 봐요.',
  },
  'original-mat-rib-breath--var-roller': {
    anchor: '롤러에 닿는 등과 바닥을 짚은 양손과 양발',
    check: '몸이 옆으로 구르면 두 손을 넓게 짚어요. 균형이 어렵다면 매트에서 연습하세요.',
  },
  'original-mat-rib-breath--var-band': {
    check: '두 손이 위로 들썩이거나 목이 긴장하면 밴드를 느슨하게 해요.',
  },
  'original-mat-pelvic-clock--var-roller': {
    anchor: '롤러에 닿은 윗등과 바닥의 손발',
    check: '롤러가 한쪽으로 움직이면 양발을 넓게 짚고 앞뒤로만 작게 기울여요.',
  },
  'original-mat-seated-arm-reach--var-one-arm': {
    moving: '한쪽 팔과 어깨뼈',
    finish: '뻗은 손을 내리고 처음 자세에서 반대 손도 뻗어 봐요.',
  },
  'original-mat-quadruped-reach--var-roller': {
    check: '롤러가 밀리거나 허리가 꺾이면 두 손을 내려놓고 롤러를 치워요.',
  },
  'original-mat-swan-prep--var-pulse': {
    setup: '강사와 낮은 등 펴기를 먼저 익히고 엎드려 두 손을 어깨 옆에 둬요.',
  },
  'expanded-mat-footwork--var-single-leg': {
    moving: '한쪽 무릎과 고관절',
    finish: '뻗은 무릎을 다시 접어 양쪽을 나란히 한 뒤 발을 바꿔요.',
  },
  'crawled-mat-double-leg-stretch--var-toningball': {
    finish: '양팔로 바깥쪽 원을 그리며 무릎을 접고 공을 든 손을 허벅지 옆으로 가져와요.',
  },
  'crawled-mat-single-leg-kick--var-pulse': {
    check: '기본 박자와 짧은 반복을 겹치지 않아요. 골반이 들리면 강사와 준비 자세부터 확인하세요.',
  },
  'crawled-mat-pilates-pushup--var-single-leg': {
    anchor: '두 손바닥과 남은 발끝',
    finish: '발을 내려놓고 두 발 쪽으로 손을 옮겨 등부터 천천히 세워요.',
  },
  'crawled-mat-pilates-pushup--var-hold': {
    finish: '팔을 펴고 엉덩이를 올려 손으로 발까지 걸어온 뒤 천천히 몸을 세워요.',
  },
  'world-mat-double-straight-leg-stretch--var-circle': {
    setup: '누워 발목 사이에 링을 가볍게 끼우고 두 손으로 뒤통수를 받쳐 다리를 들어요.',
  },
  'world-mat-spine-twist-classic--var-circle': {
    moving: '가슴과 링을 든 두 팔',
    check: '돌아갈 때 링이 기울거나 한쪽 엉덩이가 들리면 돌아가는 폭을 줄여요.',
  },
  'world-mat-teaser-three--var-miniball': {
    move: '숨을 멈추지 않고 가슴과 다리를 함께 들어 두 무릎 사이의 공을 가볍게 감싸요.',
  },
  'world-mat-toe-taps--var-roller': {
    anchor: '롤러에 닿은 머리와 등, 바닥을 짚은 두 손',
    check: '옆으로 흔들리면 발을 하나씩 내려놓고 매트에서 먼저 연습해요.',
  },
  'world-mat-inverted-v-pike--var-single-leg': {
    anchor: '두 손과 한쪽 발볼',
    moving: '골반과 한쪽 다리',
    finish: '먼저 발을 짚고 양발에 무게가 실리면 몸을 길게 펴 플랭크로 돌아와요.',
  },
  'world-mat-bear-hover--var-single-leg': {
    anchor: '두 손과 바닥에 남은 발볼',
    moving: '무릎과 한쪽 다리',
    finish: '뻗은 발을 제자리로 옮긴 다음 두 무릎을 매트에 살짝 내려요.',
  },
  'world-mat-standing-pilates-v-calf-raise--var-single-leg': {
    anchor: '고정된 곳을 짚은 손과 한쪽 발볼',
    moving: '지지하는 다리의 발목과 뒤꿈치',
    setup: '고정된 곳을 잡고 뒤꿈치를 가깝게 모아 발끝을 편한 만큼만 벌려요.',
    finish: '뒤꿈치를 내리고 두 발을 모두 짚은 다음 반대쪽도 확인해요.',
  },
  'world-mat-miniball-inner-thigh-bridge--var-hold': {
    finish: '양발이 고르게 눌리는지 보며 등 위쪽부터 골반까지 천천히 내려요.',
  },
  'world-mat-circle-supine-hundred--var-prep': {
    anchor: '두 발과 허벅지 사이의 링',
    check: '링이 흔들리면 팔을 더 작게 움직여요. 목이 피곤하면 머리를 내려놓아요.',
  },
  'world-mat-bosu-side-plank--var-hold': {
    finish: '어깨를 밀어 두고 골반을 먼저 천천히 내려놓아요.',
  },
  'world-mat-bosu-side-plank--var-prep': {
    anchor: '돔 위의 팔뚝과 매트 위의 무릎',
    finish: '팔뚝으로 돔을 밀어 둔 채 골반을 조금씩 내려요.',
  },
  'world-mat-toningball-chest-expansion--var-one-arm': {
    anchor: '무릎과 골반, 움직이지 않는 손',
    moving: '뒤로 뻗은 팔과 천천히 돌리는 고개',
    finish: '가슴은 앞에 두고 양옆을 살핀 뒤 정면으로 돌아와 팔을 바꿔요.',
  },
  'world-mat-dumbbell-standing-row-hinge--var-one-arm': {
    anchor: '양발과 기울인 몸통',
    moving: '아령을 든 쪽의 어깨와 팔꿈치',
    finish: '팔꿈치를 접어 한쪽 아령을 내리고 반대쪽도 같은 순서로 해요.',
  },
  'world-mat-fusion-barre-mat-wide-plie-arms--var-rotation': {
    finish: '몸통이 정면을 향한 뒤 발바닥을 눌러 천천히 일어서요.',
  },
  'world-mat-fusion-barre-mat-wide-plie-arms--var-prep': {
    finish: '무릎을 편안히 펴면서 팔을 낮추고 두 발 위에 무게를 나눠요.',
  },
  'world-mat-fusion-athletic-loopband-clamshell--var-hold': {
    finish: '뒤꿈치를 붙인 채 두 무릎이 밴드에 갑자기 끌려가지 않게 천천히 닫아요.',
  },
  'world-mat-fusion-athletic-toningball-upper-combo--var-prep': {
    finish: '팔꿈치를 살짝 접어 두 공을 몸 옆으로 천천히 내려요.',
  },
  'world-mat-fusion-athletic-bosu-single-leg-reach--var-prep': {
    moving: '가까운 앞쪽을 짚는 한쪽 발끝',
    finish: '벽이나 바를 계속 짚고 뻗은 발을 처음 자리로 되돌려요.',
  },
  'world-mat-fusion-mobility-9090-hip-switch--var-band': {
    check: '손으로 바닥을 짚어야 편하면 밴드를 내려놓아요. 무릎이 편안한 범위까지만 돌려요.',
  },
};
