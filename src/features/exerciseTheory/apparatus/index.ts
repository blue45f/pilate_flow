import type { MovementLesson } from '../types';
import { barrelLessons } from './barrel';
import { cadillacLessons } from './cadillac';
import { chairLessons } from './chair';
import { reformerLessons } from './reformer';

export const apparatusLessons: Readonly<Record<string, MovementLesson>> = {
  ...reformerLessons,
  ...chairLessons,
  ...cadillacLessons,
  ...barrelLessons,
};
