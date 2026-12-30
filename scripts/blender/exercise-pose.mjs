// Blender reads this six-decimal export. All three phases contribute to camera framing.
function roundGeometry(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('Non-finite Blender coordinate');
    return Math.round(value * 1e6) / 1e6 || 0;
  }
  if (Array.isArray(value)) return value.map(roundGeometry);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, child]) => child !== undefined)
        .map(([key, child]) => [key, roundGeometry(child)]),
    );
  }
  return value;
}

// Keep the selected ID for its artwork path. The rig and every setting
// that can change pixels must come from the same demonstration as playback.
export function sampleBlenderExercisePose(exercise, phaseTimes, sampleRig, demonstrationFor) {
  const source = demonstrationFor ? demonstrationFor(exercise) : exercise;
  if (source.apparatus !== exercise.apparatus) {
    throw new TypeError('Incompatible demonstration apparatus for ' + exercise.id);
  }
  const phases = {};
  let rigId;
  for (const phase of ['start', 'middle', 'end']) {
    const sample = sampleRig(source, phaseTimes[phase], phase === 'end');
    rigId = sample.rigId;
    const {
      rigId: _id,
      rigScope,
      poseFeatureKo,
      trajectoryFocus,
      activeZones,
      ...geometry
    } = sample;
    phases[phase] = roundGeometry(geometry);
  }
  const { apparatus, bodyPosition, footbar, headrest, box, props } = source;
  const pose = {
    id: exercise.id,
    rigId,
    apparatus,
    bodyPosition,
    footbar,
    headrest,
    box,
    props,
    phases,
  };
  return source.id === exercise.id ? pose : { ...pose, demonstrationId: source.id };
}
