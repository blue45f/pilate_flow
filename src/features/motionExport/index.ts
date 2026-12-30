import type { Universal3DPoseRig } from '../../data/universal3dExerciseRigs';
import type { PilatesExercise } from '../../types/pilates';
import {
  getCachedApparatusDynamicAsset,
  type ApparatusDynamicAsset,
} from '../../utils/apparatusDynamicGlbLoader';
import { resolveStudio3DGuide } from '../../utils/realtimeStudio3dEngine';
import { reformerHeadrest } from '../../utils/reformerHeadrest';
import {
  computeRetargetedBoneMatrices,
  type SkinnedHumanoidAsset,
} from '../../utils/skinnedHumanoidRetargeter';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { gripMorphs } from '../../utils/studioGuideHands';
import {
  getStudioMotionDuration,
  getStudioMotionTiming,
  sampleStudioMotionCycle,
} from '../../utils/studioMotionPlayback';
import { MotionFile } from './glb';
import { jointTracks } from './jointTracks';
import { addApparatus } from './apparatus';

export interface StudioMotionExportOptions {
  /** Frames per second, 1–60. Duration follows the 1× studio preview. */
  readonly fps?: number;
  /** Defaults to the loaded studio apparatus. A null value exports the instructor alone. */
  readonly apparatus?: ApparatusDynamicAsset | null;
}

/**
 * One unmirrored demonstration cycle, entirely local. Only fixed model data,
 * kinematics and the preset apparatus kind enter the file. Never serialize
 * the exercise, the live session, or a camera sample.
 */
export async function exportStudioMotionGlb(
  exercise: PilatesExercise,
  asset: SkinnedHumanoidAsset,
  options: StudioMotionExportOptions = {},
): Promise<Uint8Array<ArrayBuffer>> {
  const { fps = 30, apparatus = getCachedApparatusDynamicAsset() } = options;
  if (!Number.isInteger(fps) || fps < 1 || fps > 60)
    throw new RangeError('초당 프레임은 1부터 60까지 정수로 지정해 주세요.');
  const timing = getStudioMotionTiming(exercise.id);
  const ms = getStudioMotionDuration(timing);
  const last = Math.ceil((ms * fps) / 1000);
  const duration = ms / 1000;
  const times = Float32Array.from({ length: last + 1 }, (_, i) =>
    i === last ? duration : i / fps,
  );
  const file = new MotionFile(asset, times, fps);
  const tracks = jointTracks(asset, times.length);
  const grips = gripMorphs(asset);
  const weights = new Float32Array(2 * times.length);
  const matrices = new Float32Array(asset.jointCount * 16);
  const rigs: Universal3DPoseRig[] = [];

  let budget = performance.now();
  for (let i = 0; i <= last; i++) {
    const phase = sampleStudioMotionCycle(i === last ? 1 : (i * 1000) / (fps * ms), timing);
    const rig = sampleStudio3DMotionRig(exercise, phase.pose, phase.id === 'return');
    rigs.push(rig);
    const headrest = rig.flatHeadrest ? 'flat' : reformerHeadrest(exercise);
    const breath = 1 + 0.022 * Math.sin(phase.pose * Math.PI);
    const guide = resolveStudio3DGuide(rig, undefined, breath, exercise.apparatus, headrest);
    tracks.sample(computeRetargetedBoneMatrices(asset, guide, matrices), i);
    weights[2 * i] = guide.lGrip?.strength ?? 0;
    weights[2 * i + 1] = guide.rGrip?.strength ?? 0;
    if (performance.now() - budget > 16) {
      await new Promise<void>((resume) => setTimeout(resume, 0));
      budget = performance.now();
    }
  }
  tracks.attach(file);
  const mesh = file.doc.meshes[0];
  mesh.primitives[0].targets = [
    file.gripTarget(grips.left, asset.vertexCount),
    file.gripTarget(grips.right, asset.vertexCount),
  ];
  mesh.extras = { targetNames: ['StudioLeftGrip', 'StudioRightGrip'] };
  const instructor = file.node({ name: 'Atelier_Guide', mesh: 0, skin: 0 });
  file.channel(instructor, 'weights', weights);
  file.doc.asset.extras.motionSource = rigs[0].rigScope;
  file.doc.asset.extras.apparatus = apparatus ? exercise.apparatus : 'omitted';
  if (apparatus) addApparatus(file, apparatus, exercise, rigs);
  return file.finish();
}
