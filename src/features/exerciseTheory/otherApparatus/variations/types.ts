import type { MovementLesson } from '../../types';

export type Variation =
  | 'pulse'
  | 'hold'
  | 'light-spring'
  | 'single-leg'
  | 'rotation'
  | 'band'
  | 'loopband'
  | 'toningball'
  | 'miniball'
  | 'circle';

// "base" teaches the unchanged parent when the combination has no verified setup.
export type VariationNote = readonly [
  parentId: string,
  variation: Variation,
  scope: 'base' | 'move' | 'finish',
  question: string,
  reason: string,
  step: string,
  cue: string,
  setup?: string,
];

export interface Preparation extends Partial<
  Pick<MovementLesson, 'concept' | 'anchor' | 'moving' | 'check'>
> {
  question: string;
  explanation: string;
  start?: string;
  move: string;
  finish?: string;
  cue: string;
}
