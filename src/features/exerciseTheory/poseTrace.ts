import { hasDedicated3DExerciseRig, type Universal3DPoseRig, type Vec3 } from '../../data/universal3dExerciseRigs';
import type { PilatesExercise } from '../../types/pilates';
import { resolveStudio3DGuide } from '../../utils/realtimeStudio3dEngine';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { getStudioMotionDuration, getStudioMotionTiming, sampleStudioMotionCycle } from '../../utils/studioMotionPlayback';
import { lessonFor } from './theory';

const tracked = {
  lKnee: '무릎', rKnee: '무릎', lAnkle: '발목', rAnkle: '발목',
  lElb: '팔꿈치', rElb: '팔꿈치', lWr: '손목', rWr: '손목',
  pelvis: '골반', chest: '가슴', rSh: '어깨', rToe: '발끝',
};

type Landmark = keyof typeof tracked;
type Guide = ReturnType<typeof resolveStudio3DGuide> & { lToe: Vec3; rToe: Vec3 };

function toe(ankle: Vec3, forward?: Vec3): Vec3 {
  if (!forward) return ankle;
  const k = .154 / (Math.hypot(...forward) || 1);
  return [ankle[0] + k * forward[0], ankle[1] + k * forward[1], ankle[2] + k * forward[2]];
}
const points = [
  'headPos', 'chest', 'spineMid', 'pelvis', 'lSh', 'rSh', 'lElb', 'rElb', 'lWr', 'rWr',
  'lHip', 'rHip', 'lKnee', 'rKnee', 'lAnkle', 'rAnkle', 'lToe', 'rToe',
] as const;
type Point = (typeof points)[number];
export type XY = readonly [number, number];
export type TracePose = Record<Point, XY>;

const focus = (id: string, rig: Universal3DPoseRig): Landmark => {
  if (id === 'original-cadillac-table-ankle') return 'rToe';
  if (id === 'original-barrel-standing-rotation') return 'rSh';
  if (id === 'original-chair-seated-pelvic-rock') return 'pelvis';
  if (id === 'world-mat-standing-pilates-v-calf-raise') return 'rAnkle';
  if (rig.traceJoint === 'lElbow') return 'lElb';
  if (rig.traceJoint === 'rElbow') return 'rElb';
  if (rig.traceJoint) return rig.traceJoint;
  const names = {
    pelvis: 'pelvis', chest: 'chest', lHand: 'lWr', rHand: 'rWr', lFoot: 'lAnkle', rFoot: 'rAnkle',
  } as const;
  return names[rig.trajectoryFocus];
};

const projections: { angle: string; project: (point: Vec3) => XY }[] = [
  { angle: '옆에서', project: ([x, , z]) => [x, -z] },
  { angle: '기구 끝에서', project: ([, y, z]) => [y, -z] },
  { angle: '위에서', project: ([x, y]) => [x, -y] },
];

function extent(positions: readonly XY[]) {
  const x = positions.map(p => p[0]);
  const y = positions.map(p => p[1]);
  const left = Math.min(...x), right = Math.max(...x);
  const top = Math.min(...y), bottom = Math.max(...y);
  return {
    cx: (left + right) / 2,
    cy: (top + bottom) / 2,
    width: right - left,
    height: bottom - top,
    span: Math.hypot(right - left, bottom - top),
  };
}

function layout(poses: Guide[], joint: Landmark, projection: (typeof projections)[number]) {
  const { project, angle } = projection;
  const field = extent(poses.flatMap(pose => points.map(k => project(pose[k]))));
  const motion = extent(poses.map(pose => project(pose[joint])));
  const scale = Math.min(306 / field.width, 156 / field.height);
  const projectToFrame = (point: Vec3): XY => {
    const [x, y] = project(point);
    return [180 + (x - field.cx) * scale, 96 + (y - field.cy) * scale];
  };
  // Keep a readable side view unless it conceals the motion or foreshortens the trunk.
  const trunk = poses.map(pose => extent([project(pose.chest), project(pose.pelvis)]).span);
  const clarity = Math.min(1, Math.max(...trunk) / .33);
  const score = motion.span * (.25 + .75 * clarity) * (angle === '옆에서' ? 1.16 : 1);
  return { ...projection, score, scale, span: motion.span * scale, projectToFrame };
}

export const traceIntervals = 64;

function stageIndex(id: ReturnType<typeof sampleStudioMotionCycle>['id']) {
  if (id === 'setup') return 0;
  if (id === 'move' || id === 'turn') return 1;
  return 2;
}

export function poseTrace(exercise: PilatesExercise) {
  const lesson = lessonFor(exercise);
  if (!lesson || !hasDedicated3DExerciseRig(exercise) || (lesson.concept === 'breath' || lesson.concept === 'suspension')) return;
  const timing = getStudioMotionTiming(exercise.id);
  const duration = getStudioMotionDuration(timing);
  const peakStart = timing.settleMs + timing.travelMs;
  const returnStart = peakStart + timing.peakMs;
  // A pulse is at full reach after one beat. Show the return in motion, before
  // the final hold overlaps the starting pose.
  const stops = [
    0,
    (peakStart + timing.peakMs / (timing.pulses || 2)) / duration,
    (returnStart + (timing.returnMs ?? timing.travelMs) / 2) / duration,
  ] as const;
  const phases = Array.from({ length: traceIntervals + 1 }, (_, i) =>
    sampleStudioMotionCycle(i / traceIntervals, timing),
  );
  const rigs = phases.map(p => sampleStudio3DMotionRig(exercise, p.pose, p.id === 'return'));
  const poses = rigs.map(rig => {
    const guide = resolveStudio3DGuide(rig, undefined, 1, exercise.apparatus);
    return {
      ...guide,
      lToe: toe(guide.lAnkle, guide.lFootForward),
      rToe: toe(guide.rAnkle, guide.rFootForward),
    };
  });
  const joint = focus(exercise.id, rigs[traceIntervals / 2]);
  const best = projections.map(p => layout(poses, joint, p)).sort((a, b) => b.score - a.score)[0];
  if (!Number.isFinite(best.span) || best.span < 5 || best.score < .025) return;

  const frames = poses.map(pose => {
    const result = {} as TracePose;
    for (const key of points) result[key] = best.projectToFrame(pose[key]);
    return result;
  });
  return {
    joint,
    label: tracked[joint],
    angle: best.angle,
    scale: best.scale,
    duration,
    stops,
    stageAt: (progress: number) => stageIndex(sampleStudioMotionCycle(progress, timing).id),
    returnFrame: Math.floor((returnStart / duration) * traceIntervals),
    path: frames.map(frame => frame[joint]),
    frames,
    captions: phases.map(({ id }) => lesson.phases[stageIndex(id)]),
    instructions: lesson.phases,
  };
}

export type MotionTrace = NonNullable<ReturnType<typeof poseTrace>>;
