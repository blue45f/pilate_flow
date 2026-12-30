import { reformerFoundations } from './reformer/foundations';
import { reformerClassical } from './reformer/classical';
import { reformerFootwork } from './reformer/footwork';
import { reformerControl } from './reformer/control';
import { chairFoundations } from './chair/foundations';
import { chairSupport } from './chair/support';
import { chairControl } from './chair/control';
import { cadillacFoundations } from './cadillac/foundations';
import { cadillacClassical } from './cadillac/classical';
import { cadillacControl } from './cadillac/control';
import { barrelFoundations } from './barrel/foundations';
import { barrelClassical } from './barrel/classical';
import { barrelControl } from './barrel/control';

export const variationSections = [
  reformerFoundations,
  reformerClassical,
  reformerFootwork,
  reformerControl,
  chairFoundations,
  chairSupport,
  chairControl,
  cadillacFoundations,
  cadillacClassical,
  cadillacControl,
  barrelFoundations,
  barrelClassical,
  barrelControl,
] as const;
