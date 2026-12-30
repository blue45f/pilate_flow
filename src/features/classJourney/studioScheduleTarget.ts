import { getActiveWorkspaceOwner } from '../../lib/accountStorage';
import type { InstructorScheduleOccurrence } from '../../types/instructorSchedule';

type Destination = Pick<InstructorScheduleOccurrence, 'date' | 'id'>;
let pending: { target: Destination; owner: string | null; expiresAt: number } | null = null;

/** A click can cross a lazy route boundary. Never persist or replay it in a different account. */
export function openStudioSchedule(target: Destination, navigate: () => void) {
  pending = {
    target: { date: target.date, id: target.id },
    owner: getActiveWorkspaceOwner(),
    expiresAt: Date.now() + 30_000,
  };
  navigate();
}

export function takeStudioScheduleTarget() {
  const next = pending;
  pending = null;
  return next && next.owner === getActiveWorkspaceOwner() && next.expiresAt >= Date.now()
    ? next.target
    : undefined;
}
