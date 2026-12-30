import type {
  InstructorScheduleData,
  InstructorScheduleOccurrence,
} from '../../types/instructorSchedule';
import type { DatedSequencePlanAssignment } from '../../types/datedSequencePlanning';
import type { PilatesExercise, SavedSequence, SequenceStep } from '../../types/pilates';
import { getSchedulePlanWarnings } from '../../utils/instructorSchedule';
import { getDatedPlanWarnings } from '../../utils/datedSequencePlanning';
import { isExerciseAuthoringEligible } from '../../utils/exerciseAuthoring';
import { isRestStep } from '../../utils/sequenceEngine';
import { buildSequenceSimulation } from '../../utils/sequenceSimulation';

import { lessonContext } from './lessonContext';

type OccurrencePrepStatus = 'unplanned' | 'draft' | 'needs-review' | 'ready';
const PREP_LABELS: Record<OccurrencePrepStatus, string> = {
  'needs-review': '점검 필요',
  draft: '사본 준비 전',
  ready: '준비 완료',
  unplanned: '수업안 미정',
};
type StageCandidateSequence = {
  readonly targetMinutes: number;
  readonly steps: readonly unknown[];
};
export type OccurrencePrepInfo = {
  readonly activeSequence?: ReturnType<typeof lessonContext>['activeSequence'];
  readonly status: OccurrencePrepStatus;
  readonly label: string;
  readonly needsPrep: boolean;
  readonly datedAssignment?: DatedSequencePlanAssignment;
  readonly datedContextMatches: boolean;
  readonly linkedSequence?: SavedSequence;
  readonly warnings: readonly string[];
  readonly canStartDatedStage: boolean;
  readonly canStartLinkedStage: boolean;
};

const canStartStageFromSequence = (
  sequence: StageCandidateSequence | undefined,
  exercises: readonly PilatesExercise[],
): boolean => {
  if (!sequence || !Array.isArray(sequence.steps) || sequence.steps.length === 0) {
    return false;
  }
  const steps = sequence.steps as readonly SequenceStep[];
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  let hasExerciseStep = false;
  for (const step of steps) {
    if (!step || typeof step !== 'object') return false;
    if (isRestStep(step)) continue;
    hasExerciseStep = true;
    const exercise = byId.get(step.exerciseId);
    if (!exercise || !isExerciseAuthoringEligible(exercise)) return false;
  }
  if (!hasExerciseStep) return false;
  return buildSequenceSimulation(steps, exercises, sequence.targetMinutes).gate.canRehearse;
};

export const resolveOccurrencePrepInfo = (input: {
  row: InstructorScheduleOccurrence;
  schedule: InstructorScheduleData;
  assignments: readonly DatedSequencePlanAssignment[];
  savedSequences: SavedSequence[];
  exercises: PilatesExercise[];
  hasTimeConflict: boolean;
}): OccurrencePrepInfo => {
  const { row, schedule, assignments, savedSequences, exercises, hasTimeConflict } = input;
  const { datedAssignment, datedContextMatches, linkedSequence, activeSequence } = lessonContext(
    row,
    assignments,
    savedSequences,
  );
  const warnings =
    row.status === 'scheduled'
      ? datedAssignment
        ? getDatedPlanWarnings({
            assignment: datedAssignment,
            schedule,
            exercises,
          })
        : getSchedulePlanWarnings(row, schedule, savedSequences, exercises)
      : [];
  const canStartDatedStage =
    row.status === 'scheduled' &&
    !!datedAssignment &&
    datedContextMatches &&
    canStartStageFromSequence(datedAssignment.sequenceSnapshot, exercises);
  const canStartLinkedStage =
    row.status === 'scheduled' &&
    !datedAssignment &&
    !!linkedSequence &&
    canStartStageFromSequence(linkedSequence, exercises);

  const needsReview =
    (!!datedAssignment && !datedContextMatches) ||
    (!datedAssignment && !!row.linkSavedSequenceId && !linkedSequence) ||
    warnings.length > 0 ||
    hasTimeConflict;
  const status: OccurrencePrepStatus = needsReview
    ? 'needs-review'
    : datedAssignment && datedAssignment.state !== 'prepared'
      ? 'draft'
      : activeSequence
        ? 'ready'
        : 'unplanned';
  return {
    status,
    label: PREP_LABELS[status],
    needsPrep: status !== 'ready',
    datedAssignment,
    datedContextMatches,
    linkedSequence,
    activeSequence,
    warnings,
    canStartDatedStage,
    canStartLinkedStage,
  };
};
