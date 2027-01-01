import type { SpinalPlane } from '../../types/pilates';

export const directions = {
  flexion: '앞으로 굽히기',
  extension: '뒤로 펴기',
  lateral: '옆으로 굽히기',
  rotation: '돌리기',
} as const satisfies Partial<Record<SpinalPlane, string>>;
export const directionKeys = Object.keys(directions) as (keyof typeof directions)[];
export type MovementDirection = keyof typeof directions;
