import type { MovementLesson } from '../types';
import { equipmentReferences as ref } from './sources';

export const barrel = {
  'world-barrel-spine-corrector-roll-over': {
    concept: 'articulation',
    segment: '강사 시범 · 등부터 아치에 내려놓는 구간',
    question: '머리 너머로 갔던 다리가 돌아올 때 어디부터 아치에 닿나요?',
    explanation:
      '스파인 코렉터는 가운데가 높아 허리가 닿는 시점과 골반이 닿는 시점이 달라요. 윗등을 바닥에 둔 채 등과 허리부터 곡면을 따라오면 골반이 마지막에 놓여요.',
    anchor: '바닥에 댄 어깨 뒤와 윗등, 옆 손잡이를 쥔 양손',
    moving: '머리 쪽으로 넘어갔다 돌아오는 다리와 골반',
    phases: [
      '강사와 코렉터 고정과 손잡이를 확인하고 윗등으로 받치기를 익혀요',
      '시범에서 몸을 받친 채 다리가 머리 쪽으로 가고 두 발이 벌어지는 걸 봐요',
      '등과 허리가 아치를 따라 내려온 뒤 골반이 닿아요',
    ],
    check: '목이 눌리면 멈추고 혼자 다리를 넘기지 않아요',
    cue: '어깨 뒤는 바닥에, 등은 아치를 따라 내려와요',
    sources: [ref.corrector, ref.head],
  },
  'world-barrel-spine-corrector-side-leg-lift': {
    concept: 'support',
    question: '다리로 원을 그릴 때 아래 팔뚝은 어떤 역할을 하나요?',
    explanation:
      '골반 옆은 코렉터가 받치고 위쪽 몸은 바닥에 댄 팔뚝이 받쳐요. 팔뚝을 가볍게 밀어 옆구리 길이를 지키면 몸을 굴리지 않고 다리만 움직이기 쉬워요.',
    anchor: '아치 안쪽에 댄 골반 옆면과 바닥의 아래 팔뚝',
    moving: '위로 뻗었다가 작은 원을 그리는 위쪽 다리',
    phases: [
      '옆으로 누워 골반을 받치고 아래 팔뚝과 위쪽 손끝을 바닥에 둬요',
      '아래쪽 어깨를 받치고 위쪽 다리를 길게 뻗으며 들어요',
      '양쪽 골반이 포개진 채 작은 원을 그리며 다리를 내려요',
    ],
    check: '골반 옆이 배기면 동작을 멈추고 받침을 확인해요',
    cue: '팔뚝으로 바닥을 밀며 위쪽 다리로 작게 그려요',
    sources: [ref.plank, ref.hipMove],
  },
  'world-barrel-barrel-handstand-prep': {
    concept: 'support',
    segment: '강사 시범 · 두 발을 바렐에 둔 준비 자세까지만',
    question: '발을 바렐에 둔 채 골반이 올라가면 손은 어떻게 받칠까요?',
    explanation:
      '골반이 어깨 위에 가까워질수록 몸을 받치는 무게가 두 손 쪽으로 옮겨 가요. 양발이 곡면에 닿은 채 손바닥으로 바닥을 밀어 어깨가 꺼지지 않는지 봐요.',
    anchor: '바닥을 짚은 양손과 바렐 곡면 위 양발 앞쪽',
    moving: '어깨 위를 향해 높아지는 골반',
    phases: [
      '강사와 바렐 고정과 미끄럼을 확인하고 바닥에서 두 팔 지지부터 익혀요',
      '시범에서 발이 곡면에 닿은 채 골반이 어깨 쪽으로 높아져요',
      '손과 발이 받치는 동안 골반을 낮추는 구간까지만 봐요',
    ],
    check: '혼자 발을 떼거나 물구나무로 넘어가지 않아요',
    cue: '두 발은 곡면에 닿고 두 손은 바닥을 밀어요',
    sources: [ref.scapula, ref.stability],
  },
} satisfies Readonly<Record<string, MovementLesson>>;
