import type { PilatesExercise } from '../../types/pilates';
import type { ResolvedTeachingHistoryStepView } from '../../types/teachingHistorySnapshot';
import type { ClassCueSheetItem } from '../classCueSheet/classCueSheetTypes';

export interface LessonPart {
  id: string;
  kind: 'exercise' | 'rest';
  name: string;
  seconds: number | null;
  exercise?: PilatesExercise;
}

export function cueParts(
  items: readonly ClassCueSheetItem[],
  exercises: ReadonlyMap<string, PilatesExercise>,
): LessonPart[] {
  return items.map((item) => ({
    id: item.cueItemId,
    name: item.nameKo,
    kind: item.kind,
    seconds: item.timing.totalSec,
    exercise:
      item.exerciseId && item.originKind === 'catalog' ? exercises.get(item.exerciseId) : undefined,
  }));
}

export function historyParts(
  steps: readonly ResolvedTeachingHistoryStepView[],
  exercises: ReadonlyMap<string, PilatesExercise>,
  hasRecordedTiming: boolean,
): LessonPart[] {
  return steps.map((step) => ({
    id: step.stepId,
    kind: step.kind,
    name: step.isMissingUnrecoverable ? '삭제된 동작' : step.nameKo,
    seconds: hasRecordedTiming ? Math.round(step.durationMin * 60) : null,
    exercise:
      step.kind === 'exercise' &&
      !step.isCatalogDeleted &&
      !step.isCatalogModified &&
      !step.isMissingUnrecoverable &&
      step.sourceOrigin !== 'human-created'
        ? exercises.get(step.exerciseId)
        : undefined,
  }));
}

/** If even one step has no reliable duration, expose order only. */
export function lessonScale(steps: readonly LessonPart[]) {
  const timed = steps.every(
    (part) => part.seconds != null && Number.isFinite(part.seconds) && part.seconds > 0,
  );
  let total = 0;
  const segments = steps.map((part) => {
    const start = total;
    total += timed ? Number(part.seconds) : 1;
    return { ...part, start, end: total };
  });
  return { timed, total, segments };
}

export function stepAt(scale: ReturnType<typeof lessonScale>, value: number) {
  const index = scale.segments.findIndex((part) => part.end > value);
  return index < 0 ? scale.segments.length - 1 : index;
}
