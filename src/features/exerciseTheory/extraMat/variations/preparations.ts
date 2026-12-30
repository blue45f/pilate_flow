import type { Changes } from './types';

// These excerpts omit parts of the original movement. Do not send the learner
// back into a full roll, inversion or unsupported position through an old cue.
export const preparations: Readonly<Record<string, Changes & { setup: string; finish: string }>> = {
  'expanded-mat-hundred': {
    setup: '누워 무릎을 세우고 양팔을 몸 옆에 뻗어요.',
    anchor: '골반 뒤쪽과 두 발바닥',
    finish: '두 팔을 멈춘 뒤 윗등과 머리를 매트에 내려놓아요.',
  },
  'expanded-mat-roll-up': {
    setup: '누워 두 무릎을 세우고 양팔을 천장으로 뻗어요.',
    anchor: '골반 뒤쪽과 양발',
    moving: '고개와 등 위쪽',
    finish: '윗등부터 내려놓고 머리를 편안히 대요.',
  },
  'expanded-mat-leg-pull-front': {
    setup: '두 손을 어깨 아래에 두고 두 무릎으로 매트를 짚어요.',
    anchor: '두 손바닥과 한쪽 무릎',
    finish: '뻗은 무릎을 골반 아래에 내려놓고 반대쪽도 확인해요.',
  },
  'expanded-mat-leg-pull-back': {
    setup: '손을 몸 뒤에 짚고 무릎을 구부려 두 발을 매트에 둬요.',
    anchor: '몸 뒤의 두 손과 양발',
    moving: '골반과 가슴',
    check: '어깨가 귀 쪽으로 올라가면 골반을 낮춰요. 손목이 불편하면 멈추고 쉬어요.',
    finish: '두 발은 그대로 두고 골반을 천천히 바닥에 내려놔요.',
  },
  'expanded-mat-side-bend': {
    setup: '옆으로 앉아 어깨 밑에 손을 짚고 아래 무릎을 접어요.',
    anchor: '아래 손과 접은 무릎',
    finish: '팔을 몸 옆으로 되돌리고 엉덩이를 매트에 내려놓아요.',
  },
  'expanded-mat-rocking': {
    setup: '등 펴기와 무릎 접기를 따로 익힌 뒤 강사와 함께 엎드려 발목을 가볍게 잡아요.',
    concept: 'extension',
    moving: '가슴과 등 위쪽',
    finish: '가슴을 먼저 내리고 손으로 발목을 놓은 뒤 다리를 천천히 펴요.',
  },
  'crawled-mat-teaser-classic': {
    setup: '누워 두 무릎을 세우고 손끝을 허벅지 쪽으로 뻗어요.',
    concept: 'flexion',
    anchor: '골반 뒤쪽과 바닥에 남은 발',
    moving: '등 위쪽과 접어 올리는 다리',
    check: '몸을 들어 올릴 때 양쪽 골반 뒤가 계속 고르게 닿는지 느껴 보세요.',
    finish: '윗등과 발을 바닥에 내려놓은 다음 들었던 다리를 바꿔요.',
  },
  'crawled-mat-control-balance': {
    setup: '강사와 누운 자세에서 두 팔과 골반을 매트에 둔 채 무릎을 하나씩 접어 들어요.',
    concept: 'lever',
    anchor: '골반 뒤쪽과 양팔',
    moving: '교대로 움직이는 두 허벅지',
    finish: '두 무릎을 나란히 모으고 한 발씩 바닥에 내려놔요.',
  },
  'world-mat-roll-over': {
    setup: '강사와 누워 양팔과 등을 길게 놓고 무릎을 접어 들어요.',
    concept: 'pelvic-tilt',
    anchor: '등 윗부분과 양팔',
    moving: '꼬리뼈와 골반',
    finish: '골반이 매트에 닿는 느낌을 살피며 처음 위치로 되돌려요.',
  },
  'world-mat-teaser-three': {
    setup: '누워 무릎을 세우고 발을 나란히 둔 뒤 팔을 허벅지 쪽으로 뻗어요.',
    concept: 'flexion',
    anchor: '골반 뒤쪽과 등 아래',
    moving: '윗등과 접은 다리',
    finish: '등 위쪽과 두 발을 같은 속도로 천천히 내려놔요.',
  },
  'world-mat-crab': {
    setup: '강사와 발목을 교차해 앉아 두 발이 바닥에 닿는 위치를 확인해요.',
    anchor: '바닥에 닿는 엉덩이와 발끝',
    moving: '교차하는 발목과 골반',
    finish: '발을 가볍게 내려놓고 몸을 세워 두 엉덩이에 무게를 나눠요.',
  },
  'world-mat-star-side-plank': {
    setup: '옆으로 누워 아래 무릎을 접고 어깨 밑에 손을 짚어요.',
    anchor: '아래 손바닥과 무릎',
    finish: '위쪽 다리를 내려놓고 골반을 처음 위치에 둬요.',
  },
  'world-mat-side-plank-thread-needle': {
    setup: '플랭크 지지를 먼저 익혀요. 옆으로 한 손과 아래 무릎을 짚고 골반을 조금 들어요.',
    anchor: '아래쪽 손바닥과 무릎',
    finish: '짚은 손으로 매트를 밀어 가슴을 열고 천천히 골반을 내려놓아요.',
  },
  'world-mat-circle-roll-up': {
    setup: '무릎을 세우고 누워 가슴 위에 링을 들어요.',
    anchor: '두 발과 골반',
    moving: '등 위쪽과 링을 든 팔',
    finish: '링을 다시 가슴 위로 가져오며 등 위쪽과 머리를 가만히 내려요.',
  },
};
