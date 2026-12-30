import type { MovementLesson } from '../types';
import { classicalSequence } from './classicalSequence';
import { matVariations } from './matVariations';
import { matFoundations } from './matFoundations';

export const classicalLessons: Readonly<Record<string, MovementLesson>> = {
  ...classicalSequence,
  ...matVariations,
  ...matFoundations,
};
