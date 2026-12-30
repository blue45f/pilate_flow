import type { HeadrestState, PilatesExercise } from '../types/pilates';

// Balanced Body, Contrology Reformer, “The Headrest”, p. 2. Only catalogue
// entries that roll onto the shoulders are locked. An arm press overhead and
// an overhead inversion must not be conflated by a keyword search.
const shoulderRolls = new Set([
  'original-reformer-supported-bridge',
  'ex-bridging-01',
  'ex-kr-reformer-01',
  'crawled-reformer-short-spine-massage',
  'crawled-reformer-semicircle',
  'world-reformer-reformer-overhead',
  'world-reformer-reformer-long-spine-massage',
  'world-reformer-reformer-high-bridge',
  'world-reformer-reformer-semicircle-single-leg',
  'world-reformer-reformer-overhead-scissors',
  'specialty-reformer-jumpboard-bridge-against-board-articulation',
  'specialty-reformer-classical-reformer-overhead-jackknife-lift',
  'specialty-reformer-classical-reformer-long-spine-massage-straps',
  'specialty-reformer-micro-athletic-supine-single-leg-bridge-slide',
]);

export function usesFlatHeadrest(id: string) {
  return shoulderRolls.has(id.split('--', 1)[0]!);
}

export function reformerHeadrest(
  exercise: Pick<PilatesExercise, 'id' | 'apparatus' | 'headrest'>,
  requested?: HeadrestState | 'default',
): HeadrestState {
  if (exercise.apparatus === 'reformer' && usesFlatHeadrest(exercise.id)) return 'flat';
  return requested && requested !== 'default' ? requested : exercise.headrest;
}
