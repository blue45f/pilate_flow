import type { DatedSequencePlanAssignment } from '../../types/datedSequencePlanning';
import type { InstructorScheduleOccurrence } from '../../types/instructorSchedule';
import type { SavedSequence } from '../../types/pilates';

/** A changed appointment needs review. The old plan and the recurring plan are both withheld. */
export function lessonContext(
  row: InstructorScheduleOccurrence,
  assignments: readonly DatedSequencePlanAssignment[],
  saved: readonly SavedSequence[],
) {
  const datedAssignment = assignments.find(
    (item) => item.classId === row.classId && item.originalDate === row.originalDate,
  );
  const snapshot = datedAssignment?.occurrenceSnapshot;
  const datedContextMatches =
    !!snapshot &&
    snapshot.date === row.date &&
    snapshot.startTime === row.startTime &&
    snapshot.endTime === row.endTime &&
    snapshot.locationId === row.locationId;
  const linkedSequence = row.linkSavedSequenceId
    ? saved.find((item) => item.id === row.linkSavedSequenceId)
    : undefined;
  const activeSequence = datedAssignment
    ? datedContextMatches
      ? datedAssignment.sequenceSnapshot
      : undefined
    : linkedSequence;
  return { datedAssignment, datedContextMatches, linkedSequence, activeSequence };
}
