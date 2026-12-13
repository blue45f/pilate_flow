/**
 * Pilates Flow Atelier — 50-Minute Sequence 3D GLB Continuous Rehearsal Timeline Engine.
 *
 * Walks active `SequenceStep[]` in order, computes cumulative timestamps, apparatus switches,
 * and setup transitions (`resolveStepSetup` + `describeStepTransitionFromPrevious`), and maps
 * each step to its matched 3D GLB apparatus keyframe profile (`matchExerciseToAtelierMotionProfile`).
 */

import type {
  PilatesExercise,
  ReformerBrand,
  SequenceStep,
} from '../types/pilates';
import type { ClassSectionRole } from '../types/sequenceMotion';
import {
  matchExerciseToAtelierMotionProfile,
  type AtelierExerciseMotionMatch,
  type AtelierMotionViewApparatus,
} from './atelierSchematic3dOverlay';
import { getStepTiming, isRestStep } from './sequenceEngine';
import { getSequenceStepClassSection } from './sequenceMotionBinding';
import {
  describeStepTransitionFromPrevious,
  resolveStepSetup,
  type StepResolvedSetup,
} from './transitionSummary';

export type RehearsalDwellSec = 4 | 7 | 14;

export const REHEARSAL_DWELL_OPTIONS: readonly {
  readonly sec: RehearsalDwellSec;
  readonly labelKo: string;
}[] = [
  { sec: 4, labelKo: '4초 빠른 동선' },
  { sec: 7, labelKo: '7초 1주기(3-1-3)' },
  { sec: 14, labelKo: '14초 2주기 관찰' },
];

const VIEW_APPARATUS_LABELS_KO: Readonly<Record<AtelierMotionViewApparatus, string>> = {
  reformer: '리포머',
  cadillac: '캐딜락',
  chair: '운다 체어',
  barrel: '래더 바렐',
  'spine-corrector': '스파인 코렉터',
  mat: '매트',
};

const SECTION_LABELS_KO: Readonly<Record<ClassSectionRole, string>> = {
  preparation: '준비',
  main: '본운동',
  cooldown: '마무리',
};

export interface SequenceGlbRehearsalFrame {
  readonly frameIndex: number;
  readonly stepIndex: number;
  readonly stepNumber: number;
  readonly step: SequenceStep;
  readonly exercise: PilatesExercise;
  readonly effectiveExercise: PilatesExercise;
  readonly sectionRole: ClassSectionRole;
  readonly sectionLabelKo: string;
  readonly layerLabelKo: string;
  readonly layerCueKo: string;
  readonly viewApparatus: AtelierMotionViewApparatus;
  readonly viewApparatusLabelKo: string;
  readonly previousApparatusLabelKo: string | null;
  readonly hasApparatusSwitch: boolean;
  readonly setup: StepResolvedSetup;
  readonly transitionChangesKo: readonly string[];
  readonly unknownSetupNoticeKo: string | null;
  readonly motionMatch: AtelierExerciseMotionMatch;
  readonly plannedDurationSec: number;
  readonly cumulativeStartSec: number;
  readonly cumulativeEndSec: number;
  readonly precedingRestSec: number;
}

export interface SequenceGlbRehearsalPlan {
  readonly frames: readonly SequenceGlbRehearsalFrame[];
  readonly totalPlannedSec: number;
  readonly apparatusSwitchCount: number;
  readonly setupTransitionCount: number;
  readonly distinctApparatusLabelsKo: readonly string[];
}

export function formatRehearsalTimestampMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function resolveNextRehearsalFrameIndex(
  currentIndex: number,
  totalFrames: number,
  direction: 'next' | 'prev',
  loop: boolean,
): { readonly nextIndex: number; readonly reachedEnd: boolean } {
  if (totalFrames <= 0) {
    return { nextIndex: 0, reachedEnd: true };
  }
  const safeCurrent = Math.max(0, Math.min(totalFrames - 1, currentIndex));
  if (direction === 'prev') {
    if (safeCurrent > 0) {
      return { nextIndex: safeCurrent - 1, reachedEnd: false };
    }
    return loop
      ? { nextIndex: totalFrames - 1, reachedEnd: false }
      : { nextIndex: 0, reachedEnd: false };
  }
  if (safeCurrent + 1 < totalFrames) {
    return { nextIndex: safeCurrent + 1, reachedEnd: false };
  }
  return loop
    ? { nextIndex: 0, reachedEnd: false }
    : { nextIndex: totalFrames - 1, reachedEnd: true };
}

export function buildSequenceGlbRehearsalPlan(
  steps: readonly SequenceStep[],
  exercisesById: ReadonlyMap<string, PilatesExercise>,
  reformerBrand: ReformerBrand = 'balanced-body',
): SequenceGlbRehearsalPlan {
  const frames: SequenceGlbRehearsalFrame[] = [];
  const seenApparatusLabels: string[] = [];
  let cumulativeSec = 0;
  let pendingRestSec = 0;
  let prevViewApparatus: AtelierMotionViewApparatus | null = null;
  let apparatusSwitchCount = 0;
  let setupTransitionCount = 0;

  for (let stepIndex = 0; stepIndex < steps.length; stepIndex += 1) {
    const step = steps[stepIndex]!;
    const stepDurationSec = getStepTiming(step).totalSec;

    if (isRestStep(step)) {
      pendingRestSec += stepDurationSec;
      cumulativeSec += stepDurationSec;
      continue;
    }

    const exercise = exercisesById.get(step.exerciseId);
    if (!exercise) {
      cumulativeSec += stepDurationSec;
      continue;
    }

    const customSprings = step.customSpringOverride?.trim();
    const effectiveExercise: PilatesExercise = customSprings
      ? { ...exercise, springs: customSprings }
      : exercise;

    const motionMatch = matchExerciseToAtelierMotionProfile(effectiveExercise);
    const viewApparatus = motionMatch.apparatus;
    const viewApparatusLabelKo = VIEW_APPARATUS_LABELS_KO[viewApparatus];
    if (!seenApparatusLabels.includes(viewApparatusLabelKo)) {
      seenApparatusLabels.push(viewApparatusLabelKo);
    }

    const previousApparatusLabelKo =
      prevViewApparatus !== null ? VIEW_APPARATUS_LABELS_KO[prevViewApparatus] : null;
    const hasApparatusSwitch =
      prevViewApparatus !== null && prevViewApparatus !== viewApparatus;

    if (hasApparatusSwitch) {
      apparatusSwitchCount += 1;
    }

    const setup = resolveStepSetup(step, exercise, reformerBrand);
    const transition = describeStepTransitionFromPrevious(
      steps,
      stepIndex,
      exercisesById,
      reformerBrand,
    );

    const rawChanges = transition?.changes ? [...transition.changes] : [];
    if (
      hasApparatusSwitch &&
      previousApparatusLabelKo &&
      !rawChanges.some((item) => item.startsWith('기구 '))
    ) {
      rawChanges.unshift(`기구 ${previousApparatusLabelKo} → ${viewApparatusLabelKo}`);
    }

    if (rawChanges.length > 0) {
      setupTransitionCount += 1;
    }

    const sectionRole = getSequenceStepClassSection(step, steps);
    const selectedLayer = step.selectedLayer ?? 'standard';
    const layerLabelKo =
      selectedLayer === 'easy'
        ? '완화 (Easy)'
        : selectedLayer === 'hard'
          ? '심화 (Hard)'
          : '기본 (Standard)';

    const startSec = cumulativeSec;
    const endSec = cumulativeSec + stepDurationSec;
    cumulativeSec = endSec;

    frames.push({
      frameIndex: frames.length,
      stepIndex,
      stepNumber: stepIndex + 1,
      step,
      exercise,
      effectiveExercise,
      sectionRole,
      sectionLabelKo: SECTION_LABELS_KO[sectionRole],
      layerLabelKo,
      layerCueKo: exercise.layers[selectedLayer] ?? '',
      viewApparatus,
      viewApparatusLabelKo,
      previousApparatusLabelKo,
      hasApparatusSwitch,
      setup,
      transitionChangesKo: rawChanges,
      unknownSetupNoticeKo: transition?.unknownNoticeKo ?? null,
      motionMatch,
      plannedDurationSec: stepDurationSec,
      cumulativeStartSec: startSec,
      cumulativeEndSec: endSec,
      precedingRestSec: pendingRestSec,
    });

    pendingRestSec = 0;
    prevViewApparatus = viewApparatus;
  }

  return {
    frames,
    totalPlannedSec: cumulativeSec,
    apparatusSwitchCount,
    setupTransitionCount,
    distinctApparatusLabelsKo: seenApparatusLabels,
  };
}
