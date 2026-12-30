import type { LessonSource, MovementLesson } from '../../types';
import { balance, breathing, gratz, lever, turn } from '../sources';
import type { Variant } from './types';

const smallProps: LessonSource = {
  scope: 'equipment',
  label: '필라테스 애니타임 · 손이나 다리 사이에 두는 공과 링',
  url: 'https://www.pilatesanytime.com/blog/mat/top-10-pilates-props-for-mat-classes',
};
const bands: LessonSource = {
  scope: 'equipment',
  label: '메리듀 · 긴 밴드와 고리 밴드를 잡고 거는 위치',
  url: 'https://www.merrithew.com/blog/post/2019-08-28/build-strength-and-tone-muscles-with-resistance-bands-and-tubing',
};
const weights: LessonSource = {
  scope: 'equipment',
  label: '메리듀 · 토닝볼과 손에 쥐는 무게의 차이',
  url: 'https://www.merrithew.com/blog/post/2015-04-22/small-props-big-difference-handweights-dumbbells-toning-balls',
};
const pace: LessonSource = {
  scope: 'principle',
  label: '메이요 클리닉 · 힘을 쓸 때 호흡과 움직임 조절',
  url: 'https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/weight-training/art-20045842',
};

export const supplementalReferences = {
  chairPedal: {
    scope: 'equipment',
    label: '밸런스드바디 · 체어 페달 접촉과 스프링 점검',
    url: 'https://balanced-body.pl/wp-content/uploads/2024/12/Wunda_Chair_Instrukcja_Uzytkowania.pdf#page=1',
  },
  goingUp: {
    scope: 'principle',
    label: '인스파이어드 아카데미 · 뒤쪽 페달이 몸을 받치는 원리',
    url: 'https://inspiredacademy.com.au/repertoire/wunda-chair-leg-work-going-up-front/',
  },
} satisfies Record<string, LessonSource>;

export const variationReferences: Record<Variant, LessonSource> = {
  band: bands,
  loopband: bands,
  circle: smallProps,
  miniball: smallProps,
  toningball: weights,
  'light-spring': gratz,
  'single-leg': balance,
  'one-arm': balance,
  rotation: turn,
  prep: lever,
  pulse: pace,
  hold: breathing,
};

// The teacher's demonstration covers the original setup. The extra source
// explains a prop or principle, not a trial of this specific combination.
function originalReference(source: LessonSource): LessonSource {
  return source.scope === 'exercise'
    ? { ...source, scope: 'principle', label: '기본 동작 참고 · ' + source.label }
    : source;
}

export function referencesFor(
  [first, ...others]: MovementLesson['sources'],
  variant: Variant,
  reference?: keyof typeof supplementalReferences,
): MovementLesson['sources'] {
  const result: [LessonSource, ...LessonSource[]] = [originalReference(first)];
  const sources = [...others, variationReferences[variant]];
  if (reference) sources.push(supplementalReferences[reference]);
  for (const source of sources) {
    if (!result.some(({ url }) => url === source.url)) result.push(originalReference(source));
  }
  return result;
}
