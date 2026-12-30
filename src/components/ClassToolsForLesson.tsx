import { useMemo } from 'react';
import {
  ALL_INTERNALIZED_BY_ID,
  resolveFullUnifiedExercisePool,
} from '../data/completePilatesSpecialtyRepertoire';
import { classToolLimits } from '../store/applyClassTool';
import {
  applyClassTool,
  getActiveSequencePlanningCriteria,
  usePilatesStore,
} from '../store/usePilatesStore';
import type { PilatesExercise } from '../types/pilates';
import { StartupEcosystemMegaHub } from './StartupEcosystemMegaHub';

interface Props {
  compactInline?: boolean;
  onSelectExercisePreview?: (exercise: PilatesExercise) => void;
  onApplied?: (notice: string) => void;
}

export default function ClassToolsForLesson({
  compactInline,
  onSelectExercisePreview,
  onApplied,
}: Props) {
  const state = usePilatesStore();
  const exercises = useMemo(
    () => resolveFullUnifiedExercisePool(state.exercises),
    [state.exercises],
  );
  const limits = useMemo(
    () => classToolLimits(state, getActiveSequencePlanningCriteria(state)),
    [state],
  );
  return (
    <StartupEcosystemMegaHub
      compactInline={compactInline}
      exercises={exercises}
      currentSequenceSteps={state.activeSteps}
      {...limits}
      onSelectExercisePreview={onSelectExercisePreview}
      onApplyComposedExercises={(moves, title, minutes, restMinutes) => {
        const result = applyClassTool(
          { moves, title, minutes, restMinutes, catalog: ALL_INTERNALIZED_BY_ID },
          state,
        );
        if (result.success) onApplied?.(result.message);
        return result;
      }}
    />
  );
}
