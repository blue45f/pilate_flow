import type { MovementLesson } from '../../types';

// The third and fourth entries become the two sentences under the question.
// 'base' explains why the registered combination cannot be shown as one action.
// 'prep' is a supported excerpt with a different setup and exit.
export type VariationNote = readonly [
  stage: 'setup' | 'move' | 'return' | 'prep' | 'base',
  question: string,
  principle: string,
  instruction: string,
  cue?: string,
];

export const suffixes = [
  'band',
  'bosu',
  'circle',
  'hold',
  'loopband',
  'miniball',
  'one-arm',
  'prep',
  'pulse',
  'roller',
  'rotation',
  'single-leg',
  'toningball',
] as const;

export type MatVariation = (typeof suffixes)[number];
export type VariationNotes = Readonly<
  Record<string, Readonly<Partial<Record<MatVariation, VariationNote>>>>
>;

export type Changes = Partial<Pick<MovementLesson, 'anchor' | 'moving' | 'concept' | 'check'>> & {
  setup?: string;
  move?: string;
  finish?: string;
};
