import type {
  AtelierMotionTrackId,
  AtelierMotionVariation,
  SINGLE_LEG_TRACKS,
} from '../../../data/atelierMotionTracks';
import type { Track } from './pose';
import { barrelTracks } from './barrel';
import { barrelBalanceTracks } from './barrelBalance';
import { barrelSupportTracks, layback } from './barrelSupport';
import { cadillacTracks } from './cadillac';
import { cadillacBarTracks } from './cadillacBar';
import { chairFootwork, chairTracks } from './chair';
import { chairControlTracks } from './chairControl';
import { breaststroke, matTracks, toeTaps } from './mat';
import { matMobilityTracks } from './matMobility';
import { reformerTracks } from './reformer';
import { reformerBalanceTracks } from './reformerBalance';
import { footwork } from './reformerFeet';

export const atelierTracks = {
  ...barrelBalanceTracks,
  ...barrelSupportTracks,
  ...barrelTracks,
  ...cadillacBarTracks,
  ...cadillacTracks,
  ...chairControlTracks,
  ...chairTracks,
  ...matMobilityTracks,
  ...matTracks,
  ...reformerBalanceTracks,
  ...reformerTracks,
} satisfies Record<AtelierMotionTrackId, Track>;

const oneLeg: Record<(typeof SINGLE_LEG_TRACKS)[number], Track> = {
  'world-reformer-footwork-toes-parallel': (t) => footwork(t, 'toes', true),
  'world-reformer-footwork-arches': (t) => footwork(t, 'arches', true),
  'world-reformer-footwork-heels': (t) => footwork(t, 'heels', true),
  'world-reformer-footwork-pilates-v': (t) => footwork(t, 'v', true),
  'world-reformer-footwork-second-wide': (t) => footwork(t, 'wide', true),
  'world-chair-chair-footwork-toes': (t) => chairFootwork(t, 'toes', true),
  'world-chair-chair-footwork-heels': (t) => chairFootwork(t, 'heels', true),
  'world-chair-chair-footwork-pilates-v': (t) => chairFootwork(t, 'v', true),
  'world-chair-chair-achilles-stretch': (t) => chairFootwork(t, 'ankle', true),
};

// Only catalogued timing changes and explicitly adapted contacts inherit
// these tracks. They remain variations and never inflate the atlas count.
export function atelierVariation(variation: AtelierMotionVariation): Track {
  switch (variation.adaptation) {
    case 'circle':
      return (t) => layback(t, 'ring');
    case 'roller':
      return variation.parentId === 'world-mat-breast-stroke'
        ? (t) => breaststroke(t, true)
        : (t) => toeTaps(t, true);
    case 'single-leg':
      return oneLeg[variation.parentId];
    case 'timing':
      return atelierTracks[variation.parentId];
  }
}
