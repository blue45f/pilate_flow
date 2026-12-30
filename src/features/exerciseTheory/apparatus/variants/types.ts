import type { MovementLesson } from '../../types';
import type { supplementalReferences } from './sources';

export const suffixes = [
  'miniball',
  'circle',
  'loopband',
  'band',
  'toningball',
  'light-spring',
  'single-leg',
  'one-arm',
  'rotation',
  'pulse',
  'hold',
  'prep',
] as const;

export type Variant = (typeof suffixes)[number];
export type Changes = Partial<
  Pick<MovementLesson, 'anchor' | 'moving' | 'cue' | 'check' | 'concept' | 'segment'>
> & {
  reference?: keyof typeof supplementalReferences;
  warmUp?: string;
  setup?: string;
  move?: string;
  finish?: string;
};

// The reason and instruction are authored together. A limited entry describes
// the conflict, but all three practice prompts must remain the parent's.
export type VariationNote = readonly [
  stage: 'setup' | 'move' | 'finish' | 'prep' | 'base',
  question: string,
  reason: string,
  instruction: string,
  changes?: Changes,
];

export type Notes = Readonly<Record<string, Partial<Record<Variant, VariationNote>>>>;
