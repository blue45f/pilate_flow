import type { MovementLesson } from '../types';
import { floorAndProps } from './floorAndProps';
import { equipmentPractice } from './equipmentPractice';
import { fusionPractice } from './fusionPractice';

export { buildMatVariations } from './variations';

export const extraMatLessons: Readonly<Record<string, MovementLesson>> = {
  ...floorAndProps,
  ...equipmentPractice,
  ...fusionPractice,
};
