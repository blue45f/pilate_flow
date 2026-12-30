import type { MovementLesson } from '../types';
import { reformer } from './reformer';
import { chair } from './chair';
import { cadillac } from './cadillac';
import { barrel } from './barrel';
import { fusion } from './fusion';
import { adaptLessons } from './variations';

export const apparatusBases: Readonly<Record<string, MovementLesson>> = {
  ...reformer,
  ...chair,
  ...cadillac,
  ...barrel,
  ...fusion,
};

export const otherApparatusLessons: Readonly<Record<string, MovementLesson>> = {
  ...apparatusBases,
  ...adaptLessons(apparatusBases),
};
