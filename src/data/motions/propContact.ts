import { WORLD_PILATES_BY_ID } from '../worldPilatesRepertoire1000';
import type { PilatesExercise, PropType } from '../../types/pilates';
import { cross, minus, plus, scale, unit } from '../../features/motionEvidenceReview/kinematics/pose';
import type { Universal3DPoseRig, Vec3 } from '../universal3dExerciseRigs';
import { ladderRoundBack } from './standingLadder';
import { seatedInWell } from '../../features/motionEvidenceReview/kinematics/barrel';

type Spec = Pick<PilatesExercise, 'id' | 'props' | 'apparatus' | 'bodyPosition' | 'box'>;
type Contact = 'knees' | 'thighs';
type Rule = readonly [PropType, Contact];

// Only the reviewed variants carry a fixed placement. Keep staff edits and
// arbitrary combinations out of the inferred contact path.
const placements: ReadonlyMap<string, Rule> = new Map<string, Rule>([
  ['world-reformer-footwork-toes-parallel--var-loopband', ['loop-band', 'thighs']],
  ['world-cadillac-pushthrough-standing-squat--var-loopband', ['loop-band', 'thighs']],
  ['world-chair-chair-supine-bridge-pedal--var-loopband', ['loop-band', 'thighs']],
  ['world-barrel-spine-corrector-shoulder-bridge--var-loopband', ['loop-band', 'thighs']],
  ['original-reformer-parallel-footwork--var-circle', ['magic-circle', 'knees']],
  ['original-reformer-supported-bridge--var-circle', ['magic-circle', 'knees']],
  ['crawled-barrel-shortbox-roundback--var-circle', ['magic-circle', 'knees']],
  ['world-barrel-spine-corrector-teaser--var-miniball', ['mini-ball', 'knees']],
  ['crawled-barrel-arc-thoracic-opener--var-miniball', ['mini-ball', 'knees']],
  ['world-barrel-arc-barrel-thoracic-extension--var-miniball', ['mini-ball', 'knees']],
  ['ex-warmup-01', ['mini-ball', 'knees']],
  ['ex-footwork-02', ['magic-circle', 'thighs']],
  ['ex-bridging-01', ['mini-ball', 'knees']],
  ['ex-kr-reformer-01', ['mini-ball', 'knees']],
  ['ex-global-reformer-01', ['magic-circle', 'knees']],
  ['ex-footwork-02--var-pulse', ['magic-circle', 'thighs']],
  ['ex-bridging-01--var-pulse', ['mini-ball', 'knees']],
  ['ex-bridging-01--var-hold', ['mini-ball', 'knees']],
  ['ex-kr-reformer-01--var-pulse', ['mini-ball', 'knees']],
  ['ex-global-reformer-01--var-hold', ['magic-circle', 'knees']],
  ['ex-global-reformer-01--var-prep', ['magic-circle', 'knees']],
]);

export function propContactFor(exercise: Spec): Contact | undefined {
  const rule = placements.get(exercise.id);
  if (!rule || exercise.props.length !== 1 || exercise.props[0] !== rule[0]) return;
  const entry = WORLD_PILATES_BY_ID.get(exercise.id);
  if (entry && exercise.apparatus === entry.apparatus && exercise.bodyPosition === entry.bodyPosition &&
      exercise.box === entry.box) return rule[1];
}

const ladderSeries = new Set([
  'specialty-barrel-classical-ladder-barrel-short-box-round-flat-twist',
  'specialty-barrel-classical-ladder-barrel-short-box-round-flat-twist--gentle-prep',
  'specialty-barrel-classical-ladder-barrel-short-box-round-flat-twist--eccentric-hold',
  'specialty-barrel-classical-ladder-barrel-short-box-round-flat-twist--micro-pulse',
]);

export function specialSupport(exercise: Spec, t: number): Universal3DPoseRig | undefined {
  if (exercise.apparatus !== 'barrel') return;
  // The course title lists a series. Show the round back as a single
  // supported example rather than combining all its segments in a loop.
  if (ladderSeries.has(exercise.id) && exercise.bodyPosition === 'seated' &&
      exercise.props.length === 1 && exercise.props[0] === 'none') {
    return { rigId: 'crawled-barrel-shortbox-roundback', rigScope: 'procedural-3d-synthesis',
      ...ladderRoundBack(t) };
  }
  if (!propContactFor(exercise)) return;
  if (exercise.id === 'world-barrel-spine-corrector-teaser--var-miniball') {
    return { rigId: 'world-barrel-spine-corrector-teaser', rigScope: 'procedural-3d-synthesis',
      ...seatedInWell(t, 'teaser', true) };
  }
}

// The knees would cross the pads if a no-prop track were reused unchanged.
// A fixed ankle lane and the knee pole determine the bend of each two-link
// chain. Solve the lateral component without changing hip depth or height.
function ringStance(rig: Universal3DPoseRig, outside: boolean) {
  const foot = outside ? .109 : .193;
  const knee = outside ? .111 : .183;
  function solve(ankle: Vec3, sign: number) {
    const fixed: Vec3 = [ankle[0], sign * foot, ankle[2]];
    const delta = minus(fixed, [rig.pelvis[0], sign * .086, rig.pelvis[2]]);
    const length = Math.hypot(...delta);
    const axis = unit(delta);
    const along = (.4 ** 2 - .39 ** 2 + length ** 2) / (2 * length);
    const radius = Math.sqrt(Math.max(.0001, .4 ** 2 - along ** 2));
    const side = unit(minus([0, 1, 0], scale(axis, axis[1])));
    const vertical = unit(cross(axis, side));
    const reach = sign * (knee - .086) - along * axis[1];
    const lateral = Math.max(-.7, Math.min(.7, reach / (radius * side[1])));
    const pole = plus(scale(side, lateral), scale(vertical, Math.sqrt(1 - lateral ** 2)));
    return { fixed, pole };
  }
  const left = solve(rig.lFoot, -1);
  const right = solve(rig.rFoot, 1);
  return { lFoot: left.fixed, rFoot: right.fixed, lKneePole: left.pole, rKneePole: right.pole };
}

export function fitLessonProp(exercise: Spec, rig: Universal3DPoseRig): Universal3DPoseRig {
  const propPlacement = propContactFor(exercise);
  if (!propPlacement) return rig;
  const stance = exercise.props[0] === 'magic-circle' ? ringStance(rig, propPlacement === 'thighs') : {};
  return { ...rig, ...stance, propPlacement };
}
