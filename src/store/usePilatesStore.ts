import { usesFlatHeadrest } from '../utils/reformerHeadrest';
import { refreshCatalogGuidance } from '../data/refreshCatalogGuidance';
import { refreshCatalogVideoReference } from '../data/exerciseVideoBindings';
import { matchingTeachingScheduleContext } from '../utils/teachingScheduleContext';
import type { TeachingScheduleContext } from '../utils/teachingScheduleContext';
import {
  compareTeachingHistoryDates,
  getTeachingHistoryDateSource,
} from '../utils/teachingHistoryDate';
import { reconstructStepsSnapshotFromHistoryLog } from '../utils/teachingHistorySnapshot';
import { isExerciseAuthoringEligible } from '../utils/exerciseAuthoring';
import { planAddedStep, resolveSequenceInsertion } from '../utils/sequenceInsertion';
import type { SequenceInsertionPlacement } from '../utils/sequenceInsertion';
import { workspaceStorageGuard as recoveryStorageGuard, RECOVERY_STORAGE_KEY } from '../lib/recoveryStorageGuard';
import { canonicalRecoveryContent, inspectBackupRecovery } from '../utils/backupRecoveryInspection';
import {
  applyRestoredReusableBlocksAndDrafts,
  getHumanDraftsForBackup,
  getReusableBlocksForBackup,
} from '../utils/reusableBlockBackupBridge';
import {
  assessSequenceMotionStudyBinding,
  getSequenceStepClassSection,
} from '../utils/sequenceMotionBinding';
import type { ClassSectionRole } from '../types/sequenceMotion';
import type { BackupRecoveryOptions } from '../utils/backupRecoveryInspection';
import { resolveDatedPlanOccurrence, getDatedPlanWarnings } from '../utils/datedSequencePlanning';
import type {
  DatedSequencePlanningData,
  DatedSequencePlanState,
  DatedPlanOccurrenceSnapshot,
} from '../types/datedSequencePlanning';
import { createEmptyDatedSequencePlanning } from '../types/datedSequencePlanning';
import {
  createDatedPlanAssignment,
  setDatedPlanState,
  replaceDatedPlanSnapshot,
  previewDatedPlanWeekCopy,
  copyDatedPlanWeek,
  mergeDatedSequencePlanning,
} from '../utils/datedSequencePlanning';
import type { DatedWeekCopySkip } from '../utils/datedSequencePlanning';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { z } from 'zod';
import { savedSequenceTrashSchema } from '../schemas/savedSequenceTrash';
import type { InstructorStudyState } from '../types/instructorStudy';
import { createEmptyInstructorStudyState } from '../types/instructorStudy';
import {
  instructorStudyStateSchema,
  studyExerciseIdSchema,
  studyTutorialTaskIdSchema,
} from '../schemas/instructorStudySchema';
import { mergeInstructorStudyState } from '../utils/instructorStudy';
import {
  captureGroupPlanningConditions,
  applyGroupPlanningConditionsToDraft,
  preserveCurrentGroupPlanningPreferences,
} from '../utils/instructorPlanning';
import { createEmptyInstructorSchedule } from '../types/instructorSchedule';
import type { InstructorScheduleData } from '../types/instructorSchedule';
import { instructorScheduleSchema } from '../schemas/instructorScheduleSchema';
import {
  APPARATUS_LABELS,
  CURATED_SEQUENCE_PROGRAMS,
  INITIAL_CLASS_GROUPS,
  INITIAL_EXERCISES,
  INITIAL_HISTORY_LOGS,
  INITIAL_SAVED_SEQUENCES,
} from '../data/pilatesCatalog';
import type {
  ApparatusType,
  AutoGenerateCriteria,
  ClassBlockCategory,
  ClassGroupProfile,
  ClassHistoryLog,
  ConditionTemplate,
  DifficultyLevel,
  FavoriteTag,
  LayerMode,
  PilatesExercise,
  PropType,
  ReformerBrand,
  SavedSequence,
  SequenceStep,
  StepPracticeOptions,
} from '../types/pilates';
import type {
  ClassHistoryLogWithSnapshot,
  TeachingProgramSnapshot,
} from '../types/teachingHistorySnapshot';
import {
  computeSessionChainAndTransitionAnalytics,
  type SessionChainTransitionAnalytics,
} from '../utils/sessionChainTransitionAnalytics';
import {
  exerciseMatchesCriteria,
  fitSequenceDuration,
  generateOptimal50MinSequence,
  applyTransitionAllowances,
  getMovementKey,
  getSequenceDurations,
  isRestStep,
  optimizeSequenceTransitions,
  regenerateSequence,
  swapDuplicateStepsWithFresh,
} from '../utils/sequenceEngine';
import { prepareClassTool, type ClassToolSelection } from './applyClassTool';
import { lessonInsertion, type LessonCatalog } from '../features/classTools/lessonSuggestions';
import { classThemes, composeClass, type ClassIdea } from '../features/classComposer/compose';
import type { SequenceSection } from '../utils/sequenceEngine';
import {
  DEFAULT_OWNED_EQUIPMENT,
  getEquipmentFamilies,
  getExerciseEquipment,
  getEquipmentFamily,
  isEquipmentId,
  PROP_IDS,
} from '../data/equipmentCatalog';
import {
  apparatusSchema,
  levelSchema,
  textSchema,
  stepSchema,
  stepPracticeOptionsSchema,
  stepTimingOptionsSchema,
  stepBlockOptionsSchema,
  exerciseSchema,
  sequenceSchema,
  groupSchema,
  historySchema,
  criteriaSchema,
  recoveredDraftOriginSchema,
  templateSchema,
  equipmentSchema,
  propSchema,
  groupPlanningPreferencesSchema,
  datedSequencePlanningSchema,
} from '../schemas/cloudBackupSchema';

export type ActiveWorkspaceTab =
  'workbench' | 'atlas' | 'binder' | 'history' | 'stage' | 'schedule';
export type StepTimingOptions = z.input<typeof stepTimingOptionsSchema>;
export type StepBlockOptions = z.input<typeof stepBlockOptionsSchema>;
interface SequenceSnapshot {
  /** Set for actions that change the manufacturer's spring reference along with the class. */
  reformerBrand?: ReformerBrand;
  activeScheduleContext?: TeachingScheduleContext;
  activeSequenceId: string;
  activeTitle: string;
  activeSubtitle: string;
  activeApparatus: ApparatusType | 'mixed';
  activeLevel: DifficultyLevel;
  activeTargetMinutes: number;
  activeTargetGroupId: string;
  activeSteps: SequenceStep[];
  lastCriteria: AutoGenerateCriteria | null;
  draftCriteria: AutoGenerateCriteria | null;
}
export interface DatedPlanningActionResult {
  success: boolean;
  message: string;
  assignmentId?: string;
  added?: number;
  skipped?: readonly DatedWeekCopySkip[];
  conflicts?: number;
}
export interface RestoreBackupResult {
  success: boolean;
  message: string;
  added?: number;
  unchanged?: boolean;
}
export interface SequencePlanningActionResult {
  success: boolean;
  message: string;
  sequenceId?: string;
}
export interface ExternalTabStorageConflict {
  readonly detectedAt: string;
  readonly message: string;
}

export type ActiveSequenceSaveStatus =
  | 'empty'
  | 'unsaved-draft'
  | 'dirty'
  | 'saving'
  | 'saved-local'
  | 'save-failed'
  | 'cross-tab-conflict';

interface DeletedSavedSequence {
  trashId: string;
  deletedAt: string;
  sequence: SavedSequence;
}

export interface PilatesStudioState extends SequenceSnapshot {
  activeTab: ActiveWorkspaceTab;
  themeMode: 'system' | 'light' | 'dark';
  reformerBrand: ReformerBrand;
  ownedApparatus: ApparatusType[];
  ownedEquipment: string[];
  ownedProps: PropType[];
  exerciseBrowseScope: 'owned' | 'all';
  mobilePreviewMode: boolean;
  exercises: PilatesExercise[];
  savedSequences: SavedSequence[];
  deletedSavedSequences: DeletedSavedSequence[];
  classGroups: ClassGroupProfile[];
  historyLogs: ClassHistoryLog[];
  conditionTemplates: ConditionTemplate[];
  instructorSchedule: InstructorScheduleData;
  instructorStudyState?: InstructorStudyState;
  datedSequencePlanning?: DatedSequencePlanningData;
  generationError: string | null;
  saveFeedback: string | null;
  persistenceError: string | null;
  externalTabConflict: ExternalTabStorageConflict | null;
  undoStack: SequenceSnapshot[];
  redoStack: SequenceSnapshot[];
  setActiveTab: (tab: ActiveWorkspaceTab) => void;
  loadDatedSequencePlanAsDraft: (
    assignmentId: string,
    expectedUpdatedAt?: string,
  ) => DatedPlanningActionResult;
  assignSequenceToOccurrence: (input: {
    sequenceId: string;
    classId: string;
    originalDate: string;
    state?: DatedSequencePlanState;
  }) => DatedPlanningActionResult;
  replaceDatedSequencePlanSnapshot: (input: {
    assignmentId: string;
    sequenceId: string;
    expectedUpdatedAt: string;
    expectedOccurrenceSnapshot: DatedPlanOccurrenceSnapshot;
    expectedSourceFingerprint: string;
  }) => DatedPlanningActionResult;
  setDatedSequencePlanState: (
    assignmentId: string,
    state: DatedSequencePlanState,
    expectedUpdatedAt?: string,
  ) => DatedPlanningActionResult;
  previewDatedSequencePlanWeekCopy: (
    sourceStartDate: string,
    targetStartDate: string,
  ) => ReturnType<typeof previewDatedPlanWeekCopy>;
  copyDatedSequencePlanWeek: (
    sourceStartDate: string,
    targetStartDate: string,
  ) => DatedPlanningActionResult;
  setInstructorSchedule: (data: InstructorScheduleData) => {
    success: boolean;
    message: string;
  };
  setInstructorStudyState: (data: InstructorStudyState) => {
    success: boolean;
    message: string;
  };
  toggleStudyBookmark: (exerciseId: string) => {
    success: boolean;
    message: string;
  };
  setRehearsalCueHidden: (hidden: boolean) => {
    success: boolean;
    message: string;
  };
  setStudyTutorialTaskCompleted: (
    taskId: string,
    completed: boolean,
  ) => { success: boolean; message: string };
  setThemeMode: (mode: 'system' | 'light' | 'dark') => void;
  setReformerBrand: (brand: ReformerBrand) => void;
  setExerciseBrowseScope: (scope: 'owned' | 'all') => void;
  toggleOwnedApparatus: (apparatus: ApparatusType) => void;
  toggleOwnedEquipment: (equipmentId: string) => void;
  toggleOwnedProp: (prop: PropType) => void;
  setMobilePreviewMode: (enabled: boolean) => void;
  setActiveTargetGroupId: (groupId: string) => void;
  /** New document identity and one undo entry; saved source documents stay intact. */
  startBlankSequence: (
    criteriaPatch?: Partial<AutoGenerateCriteria>,
  ) => SequencePlanningActionResult;
  /** Apply manual planning conditions atomically without rewriting existing rows. */
  updateSequencePlanningConditions: (
    patch: Partial<AutoGenerateCriteria>,
  ) => SequencePlanningActionResult;
  setActiveSequenceMeta: (meta: {
    title?: string;
    subtitle?: string;
    apparatus?: ApparatusType | 'mixed';
    level?: DifficultyLevel;
    targetMinutes?: number;
  }) => void;
  loadSequenceIntoWorkbench: (sequenceId: string, mode?: 'original' | 'new-draft') => void;
  applyCuratedProgram: (programId: string) => void;
  applyPresetDraft: (
    input: { steps: SequenceStep[]; title: string; subtitle: string; targetMinutes: number },
    mode: 'replace' | 'append',
    expectedState: PilatesStudioState,
  ) => { success: boolean; message: string };

  autoGenerateSequence: (criteria: AutoGenerateCriteria, idea?: ClassIdea) => void;
  setLastCriteria: (criteria: AutoGenerateCriteria) => void;
  setDraftCriteria: (criteria: AutoGenerateCriteria) => void;
  toggleStepLock: (stepIndex: number) => void;
  regenerateUnlocked: (criteria: AutoGenerateCriteria, section?: SequenceSection) => void;
  fitActiveDuration: () => void;
  undoSequence: () => void;
  redoSequence: () => void;
  saveConditionTemplate: (name: string) => void;
  applyConditionTemplate: (id: string) => void;
  exportBackup: () => string;
  restoreBackup: (raw: string, options?: BackupRecoveryOptions) => RestoreBackupResult;
  replaceStepExercise: (stepIndex: number, exerciseId: string) => void;
  setStepPracticeOptions: (
    stepIndex: number,
    patch: StepPracticeOptions,
  ) => { success: boolean; message: string };
  setStepTimingOptions: (
    stepIndex: number,
    patch: StepTimingOptions,
  ) => { success: boolean; message: string };
  setStepBlockOptions: (
    stepIndex: number,
    patch: StepBlockOptions,
    expectedStep?: SequenceStep,
  ) => { success: boolean; message: string };
  adjustStepDuration: (stepIndex: number, deltaMin: number) => void;
  setStepLayer: (stepIndex: number, layer: LayerMode) => void;
  scaleAllStepsLayer: (layer: LayerMode) => void;
  updateStepNote: (stepIndex: number, note: string) => void;
  moveStep: (stepIndex: number, direction: 'up' | 'down') => void;
  reorderStep: (stepId: string, targetStepId: string) => boolean;
  removeStep: (stepIndex: number) => void;
  addRestStep: (durationMin: number, afterIndex?: number) => { success: boolean; message: string };
  setRestDuration: (
    stepIndex: number,
    durationMin: number,
  ) => { success: boolean; message: string };
  appendExerciseToSequence: (exerciseId: string, blockCategory?: ClassBlockCategory) => void;
  insertExerciseIntoSequence: (
    exerciseId: string,
    placement: SequenceInsertionPlacement,
    blockCategory?: ClassBlockCategory,
    options?: { allowDuplicate?: boolean },
  ) => { success: boolean; message: string; stepId?: string };
  duplicateSequenceStep: (stepId: string) => {
    success: boolean;
    message: string;
    stepId?: string;
  };
  duplicateSectionSteps: (section: ClassSectionRole) => {
    success: boolean;
    message: string;
    addedStepIds?: string[];
  };
  copyActiveSequenceForLocation: (locationId: string) => {
    success: boolean;
    message: string;
    sequenceId?: string;
    incompatibleStepCount?: number;
  };
  applyHistoryChangesToNextDraft: (
    logId: string,
    options?: { includeNotes?: boolean; includeDurations?: boolean },
  ) => { success: boolean; message: string };
  dismissExternalTabConflict: () => void;
  reloadFromExternalTabStorage: () => { success: boolean; message: string };
  optimizeActiveTransitions: () => void;
  swapFreshExercisesForGroup: () => void;
  saveCurrentSequenceToBinder: (asNew?: boolean, options?: { overwriteExternal?: boolean }) => string;
  duplicateSavedSequence: (sequenceId: string) => string | undefined;
  openSavedSequenceCopy: (
    sourceId: string,
    expectedState: PilatesStudioState,
  ) => { success: boolean; sequenceId?: string; message: string };
  deleteSavedSequence: (sequenceId: string) => SequencePlanningActionResult;
  restoreDeletedSequence: (trashId: string, asCopy?: boolean) => SequencePlanningActionResult;
  purgeDeletedSequence: (trashId: string) => SequencePlanningActionResult;
  loadHistoryIntoWorkbench: (logId: string) => void;
  addCustomExercise: (exercise: PilatesExercise) => void;
  addBatchExercisesFromClips: (
    newExercises: PilatesExercise[],
    loadAsSequence?: boolean,
    sequenceTitle?: string,
  ) => void;
  cycleExerciseFavoriteTag: (exerciseId: string) => void;
  setExerciseFavoriteTag: (exerciseId: string, tag: FavoriteTag) => void;
  logClassSession: (payload: {
    sequenceId: string;
    groupId: string;
    taughtAt: string;
    rating: 1 | 2 | 3 | 4 | 5;
    intensity: 'relaxed' | 'moderate' | 'intense';
    instructorReflection: string;
    actualDurationSec?: number;
    actualRestDurationSec?: number;
    stepsSnapshot?: SequenceStep[];
    sequenceTitle?: string;
    criteriaSnapshot?: AutoGenerateCriteria;
    programSnapshot?: TeachingProgramSnapshot;
    sessionAnalytics?: SessionChainTransitionAnalytics;
  }) => void;
  addClassGroup: (group: Omit<ClassGroupProfile, 'id'>) => void;
  updateClassGroup: (
    groupId: string,
    patch: Partial<
      Pick<
        ClassGroupProfile,
        'name' | 'defaultLevel' | 'scheduleLabel' | 'notes' | 'planningPreferences'
      >
    >,
  ) => { success: boolean; message: string };
  saveCurrentConditionsToGroup: (groupId: string) => {
    success: boolean;
    message: string;
  };
  applyGroupPlanningConditions: (groupId: string) => {
    success: boolean;
    message: string;
  };
  applyGroupDefaultLevel: (groupId: string) => {
    success: boolean;
    message: string;
  };
  reuseGroupRecentCriteria: (groupId: string) => {
    success: boolean;
    message: string;
  };
  resetDemoData: () => void;
}

const groupProfilePatchSchema = z
  .object({
    planningPreferences: groupPlanningPreferencesSchema.optional(),
    name: z
      .string()
      .trim()
      .min(1, '그룹 별칭을 입력해 주세요.')
      .max(60, '그룹 별칭은 60자 이내로 입력해 주세요.')
      .optional(),
    defaultLevel: levelSchema.optional(),
    scheduleLabel: z.string().trim().max(120, '일정은 120자 이내로 입력해 주세요.').optional(),
    notes: z.string().trim().max(1000, '진행 메모는 1000자 이내로 입력해 주세요.').optional(),
  })
  .strict();
const sampleHistoryIds = new Set(INITIAL_HISTORY_LOGS.map((log) => log.id));

const settingsSchema = z.object({
  activeTab: z.enum(['workbench', 'atlas', 'binder', 'history', 'stage', 'schedule']).optional(),
  themeMode: z.enum(['system', 'light', 'dark']).optional(),
  reformerBrand: z.enum(['balanced-body', 'stott', 'intopilates', 'classical']).optional(),
  ownedApparatus: z.array(apparatusSchema).optional(),
  ownedEquipment: z.array(equipmentSchema).optional(),
  ownedProps: z.array(propSchema).optional(),
  mobilePreviewMode: z.boolean().optional(),
  activeSequenceId: textSchema.optional(),
  activeTitle: textSchema.optional(),
  activeSubtitle: textSchema.optional(),
  activeApparatus: z.union([apparatusSchema, z.literal('mixed')]).optional(),
  activeLevel: levelSchema.optional(),
  activeTargetMinutes: z.number().finite().min(10).max(120).optional(),
  activeTargetGroupId: textSchema.optional(),
  activeSteps: z.array(stepSchema).optional(),
  lastCriteria: criteriaSchema.nullable().optional(),
  draftCriteria: criteriaSchema.nullable().optional(),
  conditionTemplates: z.array(templateSchema).optional(),
});

let passiveExternalTabConflict: PilatesStudioState['externalTabConflict'] = null;
const externalTabConflictListeners = new Set<() => void>();
function setPassiveExternalTabConflict(next: PilatesStudioState['externalTabConflict']) {
  if (passiveExternalTabConflict === next) return;
  passiveExternalTabConflict = next;
  externalTabConflictListeners.forEach((listener) => listener());
}
export function subscribeExternalTabConflict(listener: () => void): () => void {
  externalTabConflictListeners.add(listener);
  return () => {
    externalTabConflictListeners.delete(listener);
  };
}
export function getPassiveExternalTabConflict(): PilatesStudioState['externalTabConflict'] {
  return passiveExternalTabConflict;
}
/** Check again at the save control in case its storage event has not arrived yet. */
export function detectSequenceSaveConflict(
  disk = recoveryStorageGuard.check(undefined, { retryFailedWrite: true }),
): ExternalTabStorageConflict | null {
  const existing = usePilatesStore.getState().externalTabConflict ?? passiveExternalTabConflict;
  if (existing) return existing;
  if (!disk.ok && disk.code === 'storage_changed') {
    const conflict = {
      detectedAt: new Date().toISOString(),
      message:
        '다른 탭에서 수업 자료가 변경되었습니다. 현재 작업을 JSON으로 백업하거나 최신 저장본을 불러와 주세요.',
    };
    setPassiveExternalTabConflict(conflict);
    return conflict;
  }
  return null;
}

/** Read-only: never sets feedback, rehydrates, writes, or adopts another tab's data. */
export function getRecoveryStorageStatus(expectedFingerprint?: string) {
  return recoveryStorageGuard.check(expectedFingerprint);
}

// Storage errors must not interrupt editing or claim a successful browser save.
let lastStorageError: string | null = null;
let suppressRecoveryRevertWrite = false;
let overwriteExternalWorkspace = false;

let openSharedSequenceReviews = 0;

/** A teaching exit can write the whole workspace while the QR decision is deferred. */
export function protectSharedSequenceReview() {
  openSharedSequenceReviews++;
  return () => {
    openSharedSequenceReviews--;
  };
}

export function sharedSequenceStorageIssue(): string | null {
  const disk = getRecoveryStorageStatus();
  const conflict = detectSequenceSaveConflict(disk);
  return conflict?.message ?? (disk.ok ? null : disk.message);
}

function workspaceWriteIssue(): string | null {
  if (overwriteExternalWorkspace) return null;
  const issue = recoveryStorageGuard.writeIssue();
  if (issue) return detectSequenceSaveConflict(issue)?.message ?? issue.message;
  return openSharedSequenceReviews > 0 ? sharedSequenceStorageIssue() : null;
}

export function isSuppressingStorageWrite(sameOwner: boolean): boolean {
  if (suppressRecoveryRevertWrite) return true;
  if (sameOwner) return workspaceWriteIssue() !== null;
  return openSharedSequenceReviews > 0 && sharedSequenceStorageIssue() !== null;
}

/** Synchronous read of the most recent browser storage write outcome (null when healthy). */
export function getLastStorageError(): string | null {
  return lastStorageError;
}

function canonicalSavedSequenceSignature(sequence: SavedSequence): string {
  return canonicalRecoveryContent({
    id: sequence.id,
    title: sequence.title,
    subtitle: sequence.subtitle,
    apparatus: sequence.apparatus,
    level: sequence.level,
    targetMinutes: sequence.targetMinutes,
    steps: sequence.steps,
  });
}

/**
 * Read-only check of whether a sequence in RAM is actually confirmed in browser storage.
 * Never mutates recoveryStorageGuard baselines or writes to storage.
 */
export function isSavedSequencePersistedOnDisk(
  sequence: SavedSequence,
  persistenceError: string | null,
  storageOk = getRecoveryStorageStatus().ok,
): boolean {
  try {
    const raw = localStorage.getItem(RECOVERY_STORAGE_KEY);
    if (!raw) {
      return (
        !persistenceError &&
        !lastStorageError &&
        storageOk &&
        INITIAL_SAVED_SEQUENCES.some((sample) => sample.id === sequence.id)
      );
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !('state' in parsed) ||
      !parsed.state ||
      typeof parsed.state !== 'object'
    ) {
      return false;
    }
    const diskSequences = (parsed.state as { savedSequences?: unknown }).savedSequences;
    if (!Array.isArray(diskSequences)) return false;
    const diskMatch = diskSequences.find((item): item is SavedSequence =>
      Boolean(item && typeof item === 'object' && (item as { id?: unknown }).id === sequence.id),
    );
    if (!diskMatch) return false;
    return canonicalSavedSequenceSignature(diskMatch) === canonicalSavedSequenceSignature(sequence);
  } catch {
    return false;
  }
}

export function getActiveSequenceSaveState(
  state: Pick<
    PilatesStudioState,
    | 'activeSequenceId'
    | 'activeTitle'
    | 'activeSubtitle'
    | 'activeApparatus'
    | 'activeLevel'
    | 'activeTargetMinutes'
    | 'activeSteps'
    | 'savedSequences'
    | 'persistenceError'
    | 'externalTabConflict'
  >,
  isSaving = false,
): ActiveSequenceSaveStatus {
  if (state.externalTabConflict || passiveExternalTabConflict) return 'cross-tab-conflict';
  if (state.persistenceError || lastStorageError) return 'save-failed';
  if (isSaving) return 'saving';
  const saved = state.savedSequences.find((item) => item.id === state.activeSequenceId);
  if (!saved) {
    return state.activeSteps.length === 0 ? 'empty' : 'unsaved-draft';
  }
  const matchesSaved =
    saved.title === state.activeTitle &&
    saved.subtitle === state.activeSubtitle &&
    saved.apparatus === state.activeApparatus &&
    saved.level === state.activeLevel &&
    saved.targetMinutes === state.activeTargetMinutes &&
    canonicalRecoveryContent(saved.steps) === canonicalRecoveryContent(state.activeSteps);
  if (!matchesSaved) return 'dirty';
  if (!isSavedSequencePersistedOnDisk(saved, state.persistenceError)) return 'dirty';
  return 'saved-local';
}

/** Shared 1-click JSON backup download preserving both RAM edits and existing records. */
export function downloadEmergencyBackupJson(): boolean {
  try {
    const json = usePilatesStore.getState().exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `flow-atelier-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

function reportStorageResult(message: string | null): void {
  lastStorageError = message;
  queueMicrotask(() => {
    if (lastStorageError !== message) return;
    const state = usePilatesStore.getState();
    if (state.persistenceError === message && (message === null || state.saveFeedback === null)) return;
    suppressRecoveryRevertWrite = true;
    try {
      usePilatesStore.setState({
        persistenceError: message,
        ...(message ? { saveFeedback: null } : {}),
      });
    } finally {
      suppressRecoveryRevertWrite = false;
    }
  });
}
function storageResult(error: unknown | null): void {
  reportStorageResult(error === null ? null : '브라우저 저장 공간에 기록하지 못했습니다. 현재 작업을 JSON으로 백업하고 저장 권한과 여유 공간을 확인해 주세요.');
}
const browserStorage = createJSONStorage(() => ({
  getItem: (name: string) => {
    try {
      const raw = localStorage.getItem(name);
      if (name === RECOVERY_STORAGE_KEY) recoveryStorageGuard.observedRead(raw);
      storageResult(null);
      return raw;
    } catch (error) {
      if (name === RECOVERY_STORAGE_KEY) recoveryStorageGuard.observedReadFailure();
      storageResult(error);
      return null;
    }
  },
  setItem: (name: string, value: string) => {
    if (suppressRecoveryRevertWrite) return;
    try {
      const issue = workspaceWriteIssue();
      if (issue) {
        reportStorageResult(issue);
        return;
      }
      localStorage.setItem(name, value);
      if (name === RECOVERY_STORAGE_KEY) recoveryStorageGuard.observedWrite(value);
      setPassiveExternalTabConflict(null);
      storageResult(null);
    } catch (error) {
      if (name === RECOVERY_STORAGE_KEY) recoveryStorageGuard.observedWriteFailure();
      storageResult(error);
    }
  },
  removeItem: (name: string) => {
    try {
      localStorage.removeItem(name);
      if (name === RECOVERY_STORAGE_KEY) recoveryStorageGuard.observedWrite(null);
      storageResult(null);
    } catch (error) {
      if (name === RECOVERY_STORAGE_KEY) recoveryStorageGuard.observedWriteFailure();
      storageResult(error);
    }
  },
}));

const defaultSequence = {
  id: 'draft-first-class',
  title: '매트 50분 수업',
  subtitle: '최대 Lv 1.0 · 조건 기반 추천 · 강사 검토용',
  apparatus: 'mat' as const,
  level: '1.0' as const,
  targetMinutes: 50,
  steps: [] as SequenceStep[],
};
const newId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
// Bindings may contain opaque future JSON; snapshots must never share their nested objects.
const cloneSteps = (steps: SequenceStep[]) => steps.map((step) => structuredClone(step));
const cloneCriteria = (criteria: AutoGenerateCriteria): AutoGenerateCriteria => ({
  ...criteria,
  ownedApparatus: criteria.ownedApparatus ? [...criteria.ownedApparatus] : undefined,
  availableEquipment: criteria.availableEquipment ? [...criteria.availableEquipment] : undefined,
  planningGoals: criteria.planningGoals ? [...criteria.planningGoals] : undefined,
  instructorObservations: criteria.instructorObservations
    ? [...criteria.instructorObservations]
    : undefined,
  preferredProps: [...criteria.preferredProps],
});
export function createSequenceSnapshot(
  state: PilatesStudioState,
  includeReformerBrand = false,
): SequenceSnapshot {
  return {
    ...(includeReformerBrand ? { reformerBrand: state.reformerBrand } : {}),
    activeScheduleContext: matchingTeachingScheduleContext(
      state.activeScheduleContext,
      state.activeSequenceId,
    ),
    activeSequenceId: state.activeSequenceId,
    activeTitle: state.activeTitle,
    activeSubtitle: state.activeSubtitle,
    activeApparatus: state.activeApparatus,
    activeLevel: state.activeLevel,
    activeTargetMinutes: state.activeTargetMinutes,
    activeTargetGroupId: state.activeTargetGroupId,
    activeSteps: cloneSteps(state.activeSteps),
    lastCriteria: state.lastCriteria ? cloneCriteria(state.lastCriteria) : null,
    draftCriteria: state.draftCriteria ? cloneCriteria(state.draftCriteria) : null,
  };
}
function edit(
  state: PilatesStudioState,
  next: Partial<PilatesStudioState>,
): Partial<PilatesStudioState> {
  return {
    undoStack: [...state.undoStack.slice(-19), createSequenceSnapshot(state)],
    redoStack: [],
    generationError: null,
    saveFeedback: null,
    ...(next.activeSequenceId !== undefined && next.activeSequenceId !== state.activeSequenceId
      ? { activeScheduleContext: undefined }
      : {}),
    ...next,
  };
}

/** Pure validation/merge shared by individual editors and the one-apply block sheet. */
function editedStepOptions(
  step: SequenceStep,
  patch: StepBlockOptions,
): { next: SequenceStep } | { message: string } {
  const next = { ...step };
  if (patch.durationMin !== undefined) next.durationMin = patch.durationMin;
  if (patch.selectedLayer !== undefined) next.selectedLayer = patch.selectedLayer;
  if (Object.prototype.hasOwnProperty.call(patch, 'classSection')) {
    if (patch.classSection === undefined || patch.classSection === null) delete next.classSection;
    else next.classSection = patch.classSection;
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'timeEstimate')) {
    if (patch.timeEstimate == null) delete next.timeEstimate;
    else next.timeEstimate = structuredClone(patch.timeEstimate);
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'motionStudy')) {
    if (patch.motionStudy === null) delete next.motionStudy;
    else if (patch.motionStudy !== undefined) {
      if (assessSequenceMotionStudyBinding(step.exerciseId, patch.motionStudy) !== 'matched')
        return { message: '현재 동작과 연결할 수 있는 최신 동작 자료를 다시 선택해 주세요.' };
      next.motionStudy = structuredClone(patch.motionStudy);
    }
  }
  for (const key of ['repetitions', 'sets', 'explanationSec', 'transitionSec'] as const) {
    if (!Object.prototype.hasOwnProperty.call(patch, key)) continue;
    const value = patch[key];
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'sideMode')) {
    if (patch.sideMode === undefined) delete next.sideMode;
    else next.sideMode = patch.sideMode;
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'instructorNote')) {
    if (patch.instructorNote === undefined) delete next.instructorNote;
    else next.instructorNote = patch.instructorNote;
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'customSpringOverride')) {
    if (patch.customSpringOverride) next.customSpringOverride = patch.customSpringOverride;
    else delete next.customSpringOverride;
  }
  for (const key of [
    'footbarOverride',
    'headrestOverride',
    'boxOverride',
    'propOverride',
  ] as const) {
    if (!Object.prototype.hasOwnProperty.call(patch, key)) continue;
    const value = patch[key];
    if (value === undefined || value === null) delete next[key];
    else (next as Record<string, unknown>)[key] = value;
  }
  if (next.headrestOverride && usesFlatHeadrest(next.exerciseId)) next.headrestOverride = 'flat';
  const timingChanged = ['durationMin', 'explanationSec', 'transitionSec'].some((key) =>
    Object.prototype.hasOwnProperty.call(patch, key),
  );
  const roundedOverhead =
    Math.round(next.explanationSec ?? 0) + Math.round(next.transitionSec ?? 0);
  if (
    !stepSchema.safeParse(next).success ||
    (timingChanged && roundedOverhead > Math.round(next.durationMin * 60))
  )
    return {
      message:
        '동작 설정을 확인해 주세요. 설명·전환 시간의 합계는 초 단위로 표시한 전체 시간을 넘을 수 없습니다.',
    };
  return { next };
}
function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const used = new Set(existing.map((item) => item.id));
  return [
    ...existing,
    ...incoming.filter((item) => {
      if (used.has(item.id)) return false;
      used.add(item.id);
      return true;
    }),
  ];
}
function mergeSchedule(
  existing: InstructorScheduleData,
  incoming?: InstructorScheduleData,
): { schedule: InstructorScheduleData; added: number; conflicts: number } {
  if (!incoming) return { schedule: existing, added: 0, conflicts: 0 };
  let added = 0;
  let conflicts = 0;
  for (const key of ['locations', 'classes', 'exceptions'] as const) {
    const local = new Map(existing[key].map((item) => [item.id, canonicalRecoveryContent(item)]));
    for (const item of incoming[key]) {
      if (!local.has(item.id)) added += 1;
      else if (local.get(item.id) !== canonicalRecoveryContent(item)) conflicts += 1;
    }
  }
  const parsed = instructorScheduleSchema.safeParse({
    locations: mergeById(existing.locations, incoming.locations),
    classes: mergeById(existing.classes, incoming.classes),
    exceptions: mergeById(existing.exceptions, incoming.exceptions),
  });
  if (!parsed.success)
    throw new Error(
      '일정 병합 후 같은 회차의 예외 또는 연결 정보가 충돌합니다. 기존 자료를 보존했으며 백업을 적용하지 않았습니다. 일정 내용을 확인해 주세요.',
    );
  return { schedule: parsed.data, added, conflicts };
}
function activeCriteria(state: PilatesStudioState): AutoGenerateCriteria {
  const source = state.lastCriteria ?? state.draftCriteria;
  const stepEquipment = [
    ...new Set(
      state.activeSteps.flatMap((step) => {
        const exercise = state.exercises.find((item) => item.id === step.exerciseId);
        return exercise ? getExerciseEquipment(exercise).requiredEquipment : [];
      }),
    ),
  ];
  const selected =
    source?.availableEquipment ??
    (stepEquipment.length
      ? stepEquipment
      : state.activeApparatus === 'mixed'
        ? []
        : [state.activeApparatus]);
  return {
    focusPreset: 'full-body',
    excludeDaysWindow: 10,
    defaultLayer: 'standard',
    ...source,
    apparatus: state.activeSteps.length
      ? state.activeApparatus
      : (source?.apparatus ?? state.activeApparatus),
    ownedApparatus: getEquipmentFamilies(selected),
    availableEquipment: selected,
    preferredProps: (source?.preferredProps ?? state.ownedProps).filter(
      (prop) => prop === 'none' || state.ownedProps.includes(prop),
    ),
    level: state.activeSteps.length ? state.activeLevel : (source?.level ?? state.activeLevel),
    targetGroupId: source?.targetGroupId ?? state.activeTargetGroupId,
    targetMinutes: state.activeSteps.length
      ? state.activeTargetMinutes
      : (source?.targetMinutes ?? state.activeTargetMinutes),
    restMinutes: state.activeSteps.length
      ? getSequenceDurations(state.activeSteps).restSec / 60
      : (source?.restMinutes ?? 0),
  };
}

/** The same applied conditions used by insertion, including the existing
 * lastCriteria/draft fallback and current-step metadata policy. Reading this
 * selector never applies an advanced-generator draft or changes the store.
 */
export function getActiveSequencePlanningCriteria(state: PilatesStudioState): AutoGenerateCriteria {
  return cloneCriteria(activeCriteria(state));
}

/** Register a verified selection and the timed lesson in the same undoable edit. */
export function applyClassTool(
  selection: ClassToolSelection,
  expected: PilatesStudioState,
): SequencePlanningActionResult {
  const state = usePilatesStore.getState();
  if (state !== expected) {
    return { success: false, message: '수업이 바뀌었어요. 구성을 다시 확인해 주세요.' };
  }
  const prepared = prepareClassTool(state, activeCriteria(state), selection);
  if (!prepared.success) return prepared;
  const { criteria, moves, steps } = prepared;
  const exercises = [...state.exercises, ...moves.map((move) => structuredClone(move))];
  const sequenceId = newId('draft');
  const context = matchingTeachingScheduleContext(state.activeScheduleContext, state.activeSequenceId);
  const message = `${criteria.targetMinutes}분 수업에 동작 ${steps.filter((step) => !isRestStep(step)).length}개를 담았어요. 실행 취소로 이전 수업을 불러올 수 있어요.`;
  usePilatesStore.setState(edit(state, {
    exercises,
    activeTab: 'workbench',
    activeSequenceId: sequenceId,
    activeScheduleContext: context ? { ...context, draftSequenceId: sequenceId } : undefined,
    activeSteps: steps.map((step, i) => ({ ...step, stepId: `${sequenceId}-${i + 1}` })),
    activeTitle: selection.title.trim(),
    activeSubtitle: `${criteria.targetMinutes}분 · 준비부터 마무리까지`,
    activeApparatus: criteria.apparatus,
    activeTargetMinutes: criteria.targetMinutes,
    activeLevel: criteria.level,
    activeTargetGroupId: criteria.targetGroupId ?? '',
    lastCriteria: cloneCriteria(criteria),
    draftCriteria: cloneCriteria(criteria),
    saveFeedback: message,
  }));
  return { success: true, sequenceId, message };
}

/** Recheck the displayed moves as a unit before registering any new catalog entries. */
export function applyLessonSuggestion(
  moves: readonly PilatesExercise[],
  catalog: LessonCatalog,
  expected: PilatesStudioState,
) {
  const state = usePilatesStore.getState();
  if (state !== expected)
    return { success: false as const, message: '수업이 바뀌었어요. 추천 동작을 다시 확인해 주세요.' };
  const insertion = lessonInsertion(state, activeCriteria(state), catalog);
  if (!insertion.placement.success) return insertion.placement;
  const selection = insertion.preview(moves);
  if (!selection)
    return { success: false as const, message: '수업 조건에 맞지 않거나 이미 담은 동작이 있어요.' };

  const added = selection.steps.map((step) => ({ ...step, stepId: newId('step-add') }));
  const activeSteps = [...state.activeSteps];
  activeSteps.splice(insertion.index, 0, ...added);
  const known = new Set(state.exercises.map((move) => move.id));
  const missing = moves.filter((move) => !known.has(move.id));
  const name = moves.length === 1 ? moves[0].nameKo : `동작 ${moves.length}개`;
  const message = `${insertion.index + 1}번부터 ${name} 추가`;
  usePilatesStore.setState(edit(state, {
    ...(missing.length ? { exercises: [...state.exercises, ...structuredClone(missing)] } : {}),
    activeSteps: activeSteps.map((step, i) => step.order === i + 1 ? step : { ...step, order: i + 1 }),
    ...(!state.activeSteps.length ? {
      activeApparatus: insertion.criteria.apparatus,
      activeLevel: insertion.criteria.level,
      activeTargetMinutes: insertion.criteria.targetMinutes,
      activeTargetGroupId: insertion.criteria.targetGroupId ?? state.activeTargetGroupId,
    } : {}),
    saveFeedback: message,
  }));
  return { success: true as const, message, stepId: added[0].stepId };
}

function duplicatesAnotherStep(
  state: PilatesStudioState,
  exercise: PilatesExercise,
  replacingIndex?: number,
): boolean {
  const key = getMovementKey(exercise);
  return state.activeSteps.some((step, index) => {
    if (index === replacingIndex) return false;
    const existing = state.exercises.find((item) => item.id === step.exerciseId);
    return existing ? getMovementKey(existing) === key : false;
  });
}
function restDurationError(steps: SequenceStep[], targetMinutes: number): string | undefined {
  if (!Number.isFinite(targetMinutes) || targetMinutes <= 0)
    return '전체 수업 시간을 확인해 주세요.';
  if (
    steps.some(
      (step) =>
        isRestStep(step) &&
        (!Number.isFinite(step.durationMin) ||
          step.durationMin <= 0 ||
          Math.round(step.durationMin * 60) < 1),
    )
  )
    return '휴식 시간은 0보다 큰 유효한 시간으로 입력해 주세요.';
  if (getSequenceDurations(steps).restSec >= Math.round(targetMinutes * 60))
    return '휴식 합계는 전체 수업 시간보다 작아야 합니다. 휴식을 줄이거나 수업 시간을 늘려 주세요.';
}
function resolveCriteria(
  request: AutoGenerateCriteria,
  state: PilatesStudioState,
): AutoGenerateCriteria {
  const selected = [
    ...new Set(
      request.availableEquipment ??
        (request.apparatus === 'mixed' ? (request.ownedApparatus ?? []) : [request.apparatus]),
    ),
  ];
  const criteria = {
    ...cloneCriteria(request),
    ownedApparatus: getEquipmentFamilies(selected),
    availableEquipment: selected,
  };
  if (criteria.ownedApparatus.some((apparatus) => !state.ownedApparatus.includes(apparatus))) {
    throw new Error(
      '추천 조건에 현재 보유하지 않은 기구가 있습니다. 보유 기구 설정과 조건을 확인해 주세요.',
    );
  }
  if (
    criteria.availableEquipment.some(
      (id) => !isEquipmentId(id) || !state.ownedEquipment.includes(id),
    )
  ) {
    throw new Error(
      '추천 조건에 현재 보유하지 않은 세부 기구가 있습니다. 보유 기구를 확인해 주세요.',
    );
  }
  if (criteria.preferredProps.some((prop) => prop !== 'none' && !state.ownedProps.includes(prop))) {
    throw new Error(
      '추천 조건에 현재 보유하지 않은 소도구가 있습니다. 보유 소도구를 확인해 주세요.',
    );
  }
  return criteria;
}

/** Manual planning starts from the same effective conditions as insertion.
 * An apparatus-only change selects owned equipment in that family;
 * mixed selects all owned equipment. Explicit equipment IDs remain exact and
 * are validated against inventory, never silently granted or substituted.
 */
function resolveManualPlanningCriteria(
  state: PilatesStudioState,
  patch: Partial<AutoGenerateCriteria>,
): AutoGenerateCriteria {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch))
    throw new Error('적용할 수업 조건을 확인해 주세요.');
  const definedPatch = Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined),
  ) as Partial<AutoGenerateCriteria>;
  const source = getActiveSequencePlanningCriteria(state);
  const apparatus = definedPatch.apparatus ?? source.apparatus;
  const needsEquipmentSelection =
    source.apparatus !== apparatus ||
    source.availableEquipment === undefined ||
    (apparatus !== 'mixed' &&
      !source.availableEquipment.some((id) => getEquipmentFamily(id) === apparatus));
  const availableEquipment =
    definedPatch.availableEquipment ??
    (definedPatch.ownedApparatus !== undefined
      ? state.ownedEquipment.filter((id) => {
          const family = getEquipmentFamily(id);
          return family !== undefined && definedPatch.ownedApparatus!.includes(family);
        })
      : needsEquipmentSelection
        ? state.ownedEquipment.filter(
            (id) => apparatus === 'mixed' || getEquipmentFamily(id) === apparatus,
          )
        : source.availableEquipment!);
  const parsed = criteriaSchema.safeParse({
    ...cloneCriteria(source),
    ...definedPatch,
    apparatus,
    level: definedPatch.level ?? source.level,
    targetMinutes: definedPatch.targetMinutes ?? source.targetMinutes,
    targetGroupId: definedPatch.targetGroupId ?? source.targetGroupId ?? state.activeTargetGroupId,
    availableEquipment: [...new Set(availableEquipment)],
    ownedApparatus: getEquipmentFamilies(availableEquipment),
  });
  if (!parsed.success)
    throw new Error('수업 시간 10–120분, 최대 난이도, 기구·소도구와 휴식 시간을 확인해 주세요.');
  if (!parsed.data.availableEquipment?.length)
    throw new Error('선택한 수업에 사용할 보유 기구를 하나 이상 선택해 주세요.');
  if (apparatus !== 'mixed' && !parsed.data.ownedApparatus?.includes(apparatus))
    throw new Error(
      '수업 기구와 선택한 세부 기구가 맞지 않습니다. 보유 기구 선택을 확인해 주세요.',
    );
  return resolveCriteria(parsed.data, state);
}

function criteriaForSteps(
  state: PilatesStudioState,
  steps: SequenceStep[],
  apparatus: ApparatusType | 'mixed',
  level: DifficultyLevel,
  targetMinutes: number,
  source?: AutoGenerateCriteria | null,
): AutoGenerateCriteria {
  const map = new Map(state.exercises.map((exercise) => [exercise.id, exercise]));
  const actual = steps
    .flatMap((step) => {
      const exercise = map.get(step.exerciseId);
      return exercise ? getExerciseEquipment(exercise).requiredEquipment : [];
    })
    .filter(isEquipmentId);
  const actualEquipment = [
    ...new Set(actual.length ? actual : apparatus === 'mixed' ? [] : [apparatus]),
  ];
  const equipment = [
    ...new Set([
      ...(source?.availableEquipment ?? []).filter((id) =>
        actualEquipment.includes(id as (typeof actualEquipment)[number]),
      ),
      ...actualEquipment,
    ]),
  ];
  const requiredProps = steps.flatMap((step) => {
    const exercise = map.get(step.exerciseId);
    return exercise ? getExerciseEquipment(exercise).requiredProps : [];
  });
  return {
    focusPreset: 'full-body',
    excludeDaysWindow: 14,
    defaultLayer: 'standard',
    ...source,
    apparatus,
    level,
    targetMinutes: Math.max(10, Math.min(120, targetMinutes)),
    restMinutes: getSequenceDurations(steps).restSec / 60,
    availableEquipment: equipment,
    ownedApparatus: getEquipmentFamilies(equipment),
    preferredProps: [...new Set([...(source?.preferredProps ?? []), ...requiredProps])],
    targetGroupId: source?.targetGroupId ?? state.activeTargetGroupId,
  };
}
function activeCriteriaSnapshot(
  state: PilatesStudioState,
  steps = state.activeSteps,
): AutoGenerateCriteria {
  return cloneCriteria(
    criteriaForSteps(
      state,
      steps,
      state.activeApparatus,
      state.activeLevel,
      state.activeTargetMinutes,
      state.draftCriteria ?? state.lastCriteria,
    ),
  );
}
function draftForBackup(state: PilatesStudioState): SavedSequence | undefined {
  if (!state.activeSteps.length) return undefined;
  const saved = state.savedSequences.find((sequence) => sequence.id === state.activeSequenceId);
  if (
    saved &&
    saved.title === state.activeTitle &&
    saved.subtitle === state.activeSubtitle &&
    saved.apparatus === state.activeApparatus &&
    saved.level === state.activeLevel &&
    saved.targetMinutes === state.activeTargetMinutes &&
    canonicalRecoveryContent(saved.steps) === canonicalRecoveryContent(state.activeSteps)
  )
    return undefined;
  const contents = JSON.stringify(createSequenceSnapshot(state));
  let hash = 2166136261;
  for (const character of contents) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  const now = new Date().toISOString();
  return {
    id: `backup-draft-${state.activeSequenceId.slice(-220)}-${(hash >>> 0).toString(36)}`,
    title: `${state.activeTitle} (백업 초안)`,
    subtitle: state.activeSubtitle,
    apparatus: state.activeApparatus,
    level: state.activeLevel,
    focusTags: ['백업 초안'],
    targetMinutes: state.activeTargetMinutes,
    steps: cloneSteps(state.activeSteps),
    createdAt: now,
    updatedAt: now,
    taughtCount: 0,
    criteriaSnapshot: activeCriteriaSnapshot(state),
    ...(saved?.recoveredDraftOrigin
      ? { recoveredDraftOrigin: recoveredDraftOriginSchema.parse(saved.recoveredDraftOrigin) }
      : {}),
  };
}
function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : '조건을 확인해 주세요. 초안은 그대로 보존했습니다.';
}
function restoreAfterFailedSave(before: PilatesStudioState, message: string): void {
  lastStorageError = message;
  suppressRecoveryRevertWrite = true;
  try {
    // Report the failure without issuing a second write or losing the editable draft.
    usePilatesStore.setState({ ...before, persistenceError: message, saveFeedback: null }, true);
  } finally {
    suppressRecoveryRevertWrite = false;
  }
}

export function commitSharedSequenceImport(update: Partial<PilatesStudioState>): string | null {
  const before = usePilatesStore.getState();
  const issue = sharedSequenceStorageIssue();
  if (issue) return issue;
  usePilatesStore.setState(update);
  const writeIssue = sharedSequenceStorageIssue() ?? getLastStorageError();
  if (writeIssue) restoreAfterFailedSave(before, writeIssue);
  return writeIssue;
}

/** A failed copy stays editable as the original draft so a retry cannot duplicate it. */
export function saveConfirmedSequenceCopy(): SequencePlanningActionResult {
  const disk = recoveryStorageGuard.check(undefined, { retryFailedWrite: true });
  const conflict = detectSequenceSaveConflict(disk);
  if (conflict) return { success: false, message: conflict.message };
  if (!disk.ok) return { success: false, message: disk.message };
  const before = usePilatesStore.getState();
  const id = before.saveCurrentSequenceToBinder(true);
  const copy = usePilatesStore.getState().savedSequences.find((item) => item.id === id);
  if (!lastStorageError && copy && isSavedSequencePersistedOnDisk(copy, null))
    return { success: true, sequenceId: id, message: '이 브라우저에 수업 사본을 저장했습니다.' };
  const message = lastStorageError ?? '사본을 기기에서 확인하지 못했습니다. 다시 저장해 주세요.';
  restoreAfterFailedSave(before, message);
  return { success: false, message };
}

// Both shelves share a single persisted write. Keep the prior in-memory collection on failure.
function commitSavedCollection(
  update: Pick<PilatesStudioState, 'deletedSavedSequences'> &
    Partial<Pick<PilatesStudioState, 'savedSequences'>>,
  result: SequencePlanningActionResult,
): SequencePlanningActionResult {
  const before = usePilatesStore.getState();
  const disk = recoveryStorageGuard.check(undefined, { retryFailedWrite: true });
  if (!disk.ok) return { success: false, message: disk.message };
  usePilatesStore.setState(update);
  if (!lastStorageError) return result;
  const message = lastStorageError;
  restoreAfterFailedSave(before, message);
  return { success: false, message };
}

const sampleSequences = () =>
  INITIAL_SAVED_SEQUENCES.map((sequence) => ({
    ...sequence,
    steps: cloneSteps(sequence.steps),
    taughtCount: 0,
    lastTaughtAt: undefined,
  }));

export const usePilatesStore = create<PilatesStudioState>()(
  persist(
    (set, get) => ({
      activeTab: 'workbench',
      themeMode: 'light',
      reformerBrand: 'intopilates',
      ownedApparatus: ['reformer', 'cadillac', 'chair', 'barrel', 'mat'],
      ownedEquipment: [...DEFAULT_OWNED_EQUIPMENT],
      ownedProps: [],
      exerciseBrowseScope: 'owned',
      mobilePreviewMode: false,
      exercises: INITIAL_EXERCISES,
      savedSequences: sampleSequences(),
      deletedSavedSequences: [],
      classGroups: INITIAL_CLASS_GROUPS,
      historyLogs: [],
      instructorSchedule: createEmptyInstructorSchedule(),
      instructorStudyState: undefined,
      datedSequencePlanning: undefined,
      activeScheduleContext: undefined,
      activeSequenceId: defaultSequence.id,
      activeTitle: defaultSequence.title,
      activeSubtitle: defaultSequence.subtitle,
      activeApparatus: defaultSequence.apparatus,
      activeLevel: defaultSequence.level,
      activeTargetMinutes: defaultSequence.targetMinutes,
      activeTargetGroupId: INITIAL_CLASS_GROUPS[0]?.id ?? '',
      activeSteps: cloneSteps(defaultSequence.steps),
      lastCriteria: null,
      draftCriteria: null,
      generationError: null,
      saveFeedback: null,
      persistenceError: null,
      externalTabConflict: null,
      conditionTemplates: [],
      undoStack: [],
      redoStack: [],
      setActiveTab: (activeTab) => set({ activeTab }),
      loadDatedSequencePlanAsDraft: (assignmentId, expectedUpdatedAt) => {
        const state = get();
        const assignment = state.datedSequencePlanning?.assignments.find(
          (item) => item.id === assignmentId,
        );
        if (
          !assignment ||
          (expectedUpdatedAt !== undefined && expectedUpdatedAt !== assignment.updatedAt)
        ) {
          const message =
            '불러올 날짜별 계획이 없거나 변경되었습니다. 현재 계획을 다시 확인해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const resolved = resolveDatedPlanOccurrence(
          state.instructorSchedule,
          assignment.classId,
          assignment.originalDate,
        );
        const row = resolved.occurrence;
        if (
          resolved.status !== 'scheduled' ||
          !row ||
          row.date !== assignment.occurrenceSnapshot.date ||
          row.startTime !== assignment.occurrenceSnapshot.startTime ||
          row.endTime !== assignment.occurrenceSnapshot.endTime ||
          row.locationId !== assignment.occurrenceSnapshot.locationId
        ) {
          const message =
            '회차가 취소·휴무·삭제되었거나 날짜·시각·장소가 바뀌었습니다. 기존 스냅샷을 유지했으며 현재 초안은 바꾸지 않았습니다.';
          set({ generationError: message });
          return { success: false, message };
        }
        const parsed = sequenceSchema.safeParse(assignment.sequenceSnapshot);
        if (!parsed.success || parsed.data.targetMinutes < 10 || parsed.data.targetMinutes > 120) {
          const message = '불러올 계획의 형식과 10–120분 수업 시간을 확인해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const sequence = parsed.data;
        const criteria = sequence.criteriaSnapshot
          ? cloneCriteria(sequence.criteriaSnapshot)
          : null;
        if (criteria) {
          delete criteria.targetGroupId;
          delete criteria.instructorObservations;
        }
        const warnings = getDatedPlanWarnings({
          assignment,
          schedule: state.instructorSchedule,
          exercises: state.exercises,
        });
        const draftSequenceId = newId('draft-dated');
        const message = `날짜별 계획을 새 초안 사본으로 불러왔습니다. 이전 초안은 실행 취소로 복구할 수 있습니다.${warnings.length ? ` 기구·시간 등 확인 사항 ${warnings.length}개가 있습니다.` : ''}`;
        set(
          edit(state, {
            activeSequenceId: draftSequenceId,
            activeScheduleContext: {
              draftSequenceId,
              classId: assignment.classId,
              originalDate: assignment.originalDate,
              date: row.date,
              startTime: row.startTime,
              endTime: row.endTime,
              locationId: row.locationId,
              locationAlias:
                state.instructorSchedule.locations.find((item) => item.id === row.locationId)
                  ?.alias ?? '',
              classTitle: row.title,
            },
            activeTitle: sequence.title,
            activeSubtitle: sequence.subtitle,
            activeApparatus: sequence.apparatus,
            activeLevel: sequence.level,
            activeTargetMinutes: sequence.targetMinutes,
            activeTargetGroupId: '',
            activeSteps: cloneSteps(sequence.steps),
            draftCriteria: criteria,
            lastCriteria: null,
            saveFeedback: message,
          }),
        );
        return { success: true, message };
      },
      assignSequenceToOccurrence: (input) => {
        const state = get();
        const sequence = state.savedSequences.find((item) => item.id === input.sequenceId);
        if (!sequence) {
          const message = '연결할 저장 시퀀스를 찾을 수 없습니다. 바인더에 먼저 저장해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const result = createDatedPlanAssignment({
          ...input,
          sequence,
          schedule: state.instructorSchedule,
          planning: state.datedSequencePlanning,
          now: new Date().toISOString(),
          assignmentId: newId('dated-plan'),
        });
        if (!result.success) {
          set({ generationError: result.message });
          return result;
        }
        set({
          datedSequencePlanning: result.planning,
          generationError: null,
          saveFeedback: result.message,
        });
        return {
          success: true,
          message: result.message,
          assignmentId: result.assignment.id,
        };
      },
      replaceDatedSequencePlanSnapshot: (input) => {
        const state = get();
        const sequence = state.savedSequences.find((item) => item.id === input.sequenceId);
        if (!sequence) {
          const message =
            '교체할 저장 시퀀스를 찾을 수 없습니다. 수정한 계획을 바인더에 먼저 저장해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const result = replaceDatedPlanSnapshot({
          assignmentId: input.assignmentId,
          expectedUpdatedAt: input.expectedUpdatedAt,
          expectedOccurrenceSnapshot: input.expectedOccurrenceSnapshot,
          expectedSourceFingerprint: input.expectedSourceFingerprint,
          sequence,
          schedule: state.instructorSchedule,
          planning: state.datedSequencePlanning ?? createEmptyDatedSequencePlanning(),
          now: new Date().toISOString(),
        });
        if (!result.success) {
          set({ generationError: result.message });
          return result;
        }
        set({
          datedSequencePlanning: result.planning,
          generationError: null,
          saveFeedback: result.message,
        });
        return { success: true, message: result.message, assignmentId: result.assignment.id };
      },
      setDatedSequencePlanState: (assignmentId, state, expectedUpdatedAt) => {
        const current = get();
        const result = setDatedPlanState({
          assignmentId,
          state,
          expectedUpdatedAt,
          schedule: current.instructorSchedule,
          planning: current.datedSequencePlanning ?? createEmptyDatedSequencePlanning(),
          now: new Date().toISOString(),
        });
        if (!result.success) {
          set({ generationError: result.message });
          return result;
        }
        set({
          datedSequencePlanning: result.planning,
          generationError: null,
          saveFeedback: result.message,
        });
        return { success: true, message: result.message };
      },
      previewDatedSequencePlanWeekCopy: (sourceStartDate, targetStartDate) => {
        const state = get();
        return previewDatedPlanWeekCopy({
          sourceStartDate,
          targetStartDate,
          schedule: state.instructorSchedule,
          planning: state.datedSequencePlanning ?? createEmptyDatedSequencePlanning(),
        });
      },
      copyDatedSequencePlanWeek: (sourceStartDate, targetStartDate) => {
        const state = get();
        const result = copyDatedPlanWeek({
          sourceStartDate,
          targetStartDate,
          schedule: state.instructorSchedule,
          planning: state.datedSequencePlanning ?? createEmptyDatedSequencePlanning(),
          now: new Date().toISOString(),
          createId: () => newId('dated-plan'),
        });
        if (!result.success) {
          set({ generationError: result.message });
          return result;
        }
        set({
          ...(result.added ? { datedSequencePlanning: result.planning } : {}),
          generationError: null,
          saveFeedback: result.message,
        });
        return {
          success: true,
          message: result.message,
          added: result.added,
          skipped: result.skipped,
          conflicts: result.conflicts,
        };
      },
      setInstructorStudyState: (data) => {
        const parsed = instructorStudyStateSchema.safeParse(data);
        if (!parsed.success) {
          const message = '개인 학습 상태의 동작·과제 ID와 표시 설정을 확인해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const message =
          '개인 학습 상태를 저장했습니다. 동작 검토·자격·수업 기록은 변경하지 않았습니다.';
        set({
          instructorStudyState: parsed.data,
          generationError: null,
          saveFeedback: message,
        });
        return { success: true, message };
      },
      toggleStudyBookmark: (exerciseId) => {
        const state = get();
        const base = state.instructorStudyState ?? createEmptyInstructorStudyState();
        const exists = base.bookmarkedExerciseIds.includes(exerciseId);
        if (
          !studyExerciseIdSchema.safeParse(exerciseId).success ||
          (!exists && !state.exercises.some((exercise) => exercise.id === exerciseId))
        ) {
          const message = '북마크에 추가할 동작을 찾을 수 없습니다.';
          set({ generationError: message });
          return { success: false, message };
        }
        return get().setInstructorStudyState({
          ...base,
          bookmarkedExerciseIds: exists
            ? base.bookmarkedExerciseIds.filter((id) => id !== exerciseId)
            : [...base.bookmarkedExerciseIds, exerciseId],
        });
      },
      setRehearsalCueHidden: (hidden) => {
        const base = get().instructorStudyState ?? createEmptyInstructorStudyState();
        return get().setInstructorStudyState({
          ...base,
          rehearsalCueHidden: hidden,
        });
      },
      setStudyTutorialTaskCompleted: (taskId, completed) => {
        if (
          !studyTutorialTaskIdSchema.safeParse(taskId).success ||
          typeof completed !== 'boolean'
        ) {
          const message = '개인 학습 과제의 ID와 완료 상태를 확인해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const base = get().instructorStudyState ?? createEmptyInstructorStudyState();
        return get().setInstructorStudyState({
          ...base,
          completedTutorialTaskIds: completed
            ? [...new Set([...base.completedTutorialTaskIds, taskId])]
            : base.completedTutorialTaskIds.filter((id) => id !== taskId),
        });
      },
      setInstructorSchedule: (data) => {
        const parsed = instructorScheduleSchema.safeParse(data);
        if (!parsed.success) {
          const message = parsed.error.issues[0]?.message ?? '일정 내용을 확인해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        set({
          instructorSchedule: parsed.data,
          generationError: null,
          saveFeedback: '이 브라우저의 일정을 저장했습니다.',
        });
        return {
          success: true,
          message: lastStorageError ?? '이 브라우저의 일정을 저장했습니다.',
        };
      },
      setThemeMode: (themeMode) => set({ themeMode }),
      setReformerBrand: (reformerBrand) => set({ reformerBrand }),
      setExerciseBrowseScope: (scope) => {
        if (scope === 'owned' || scope === 'all') set({ exerciseBrowseScope: scope });
      },
      toggleOwnedApparatus: (apparatus) =>
        set((state) => {
          const exists = state.ownedApparatus.includes(apparatus);
          if (exists && state.ownedApparatus.length === 1) return state;
          const ownedEquipment = exists
            ? state.ownedEquipment.filter((id) => getEquipmentFamily(id) !== apparatus)
            : [...new Set([...state.ownedEquipment, apparatus])];
          return {
            ownedEquipment,
            ownedApparatus: getEquipmentFamilies(ownedEquipment),
          };
        }),
      toggleOwnedEquipment: (equipmentId) =>
        set((state) => {
          if (!isEquipmentId(equipmentId)) return state;
          const ownedEquipment = state.ownedEquipment.includes(equipmentId)
            ? state.ownedEquipment.filter((id) => id !== equipmentId)
            : [...state.ownedEquipment, equipmentId];
          return {
            ownedEquipment,
            ownedApparatus: getEquipmentFamilies(ownedEquipment),
          };
        }),
      toggleOwnedProp: (prop) =>
        set((state) => {
          if (prop === 'none' || !PROP_IDS.includes(prop)) return state;
          return {
            ownedProps: state.ownedProps.includes(prop)
              ? state.ownedProps.filter((id) => id !== prop)
              : [...state.ownedProps, prop],
          };
        }),
      setMobilePreviewMode: (mobilePreviewMode) => set({ mobilePreviewMode }),
      setActiveTargetGroupId: (activeTargetGroupId) => set({ activeTargetGroupId }),
      startBlankSequence: (criteriaPatch = {}) => {
        const state = get();
        try {
          const criteria = resolveManualPlanningCriteria(state, criteriaPatch);
          const sequenceId = newId('draft');
          const apparatusLabel =
            criteria.apparatus === 'mixed' ? '혼합 기구' : APPARATUS_LABELS[criteria.apparatus].ko;
          set(
            edit(state, {
              activeSequenceId: sequenceId,
              activeTitle: '새 수업',
              activeSubtitle: `${apparatusLabel} ${criteria.targetMinutes}분 · 직접 구성`,
              activeApparatus: criteria.apparatus,
              activeLevel: criteria.level,
              activeTargetMinutes: criteria.targetMinutes,
              activeTargetGroupId: criteria.targetGroupId ?? state.activeTargetGroupId,
              activeSteps: [],
              draftCriteria: cloneCriteria(criteria),
              lastCriteria: cloneCriteria(criteria),
              activeTab: 'workbench',
            }),
          );
          return {
            success: true,
            sequenceId,
            message: '빈 수업을 열었습니다. 되돌리기로 이전 수업안을 복원할 수 있습니다.',
          };
        } catch (error) {
          const message = errorMessage(error);
          set({ generationError: message });
          return { success: false, message };
        }
      },
      updateSequencePlanningConditions: (patch) => {
        const state = get();
        try {
          const criteria = resolveManualPlanningCriteria(state, patch);
          const restError = restDurationError(state.activeSteps, criteria.targetMinutes);
          if (restError) throw new Error(restError);
          const unchanged =
            state.activeApparatus === criteria.apparatus &&
            state.activeLevel === criteria.level &&
            state.activeTargetMinutes === criteria.targetMinutes &&
            state.activeTargetGroupId === criteria.targetGroupId &&
            canonicalRecoveryContent(state.draftCriteria) === canonicalRecoveryContent(criteria) &&
            canonicalRecoveryContent(state.lastCriteria) === canonicalRecoveryContent(criteria);
          if (unchanged) return { success: true, message: '수업 조건이 이미 적용되어 있습니다.' };
          const incompatibleCount = state.activeSteps.filter((step) => {
            if (isRestStep(step)) return false;
            const exercise = state.exercises.find((item) => item.id === step.exerciseId);
            return !exercise || !exerciseMatchesCriteria(exercise, criteria);
          }).length;
          set(
            edit(state, {
              activeApparatus: criteria.apparatus,
              activeLevel: criteria.level,
              activeTargetMinutes: criteria.targetMinutes,
              activeTargetGroupId: criteria.targetGroupId ?? state.activeTargetGroupId,
              draftCriteria: cloneCriteria(criteria),
              lastCriteria: cloneCriteria(criteria),
            }),
          );
          return {
            success: true,
            message: incompatibleCount
              ? `수업 조건을 적용했습니다. 기존 동작 ${incompatibleCount}개가 새 조건과 다릅니다. 동작은 유지했으니 구성을 확인해 주세요.`
              : '수업 조건을 적용했습니다. 기존 동작과 입력 시간은 유지됩니다.',
          };
        } catch (error) {
          const message = errorMessage(error);
          set({ generationError: message });
          return { success: false, message };
        }
      },
      setDraftCriteria: (criteria) => {
        const parsed = criteriaSchema.safeParse(criteria);
        if (!parsed.success) {
          set({ generationError: '수업 시간과 기구 등 조건을 확인해 주세요.' });
          return;
        }
        set({
          draftCriteria: cloneCriteria(parsed.data),
          generationError: null,
        });
      },
      setLastCriteria: (criteria) => {
        const parsed = criteriaSchema.safeParse(criteria);
        if (!parsed.success) {
          set({ generationError: '수업 시간과 기구 등 조건을 확인해 주세요.' });
          return;
        }
        set({
          lastCriteria: cloneCriteria(parsed.data),
          generationError: null,
        });
      },
      setActiveSequenceMeta: (meta) =>
        set((state) => {
          const message = restDurationError(
            state.activeSteps,
            meta.targetMinutes ?? state.activeTargetMinutes,
          );
          if (message) return { generationError: message };
          return edit(state, {
            activeTitle: meta.title ?? state.activeTitle,
            activeSubtitle: meta.subtitle ?? state.activeSubtitle,
            activeApparatus: meta.apparatus ?? state.activeApparatus,
            activeLevel: meta.level ?? state.activeLevel,
            activeTargetMinutes: meta.targetMinutes ?? state.activeTargetMinutes,
          });
        }),
      loadSequenceIntoWorkbench: (sequenceId, mode = 'original') => {
        const state = get();
        const found = state.savedSequences.find((sequence) => sequence.id === sequenceId);
        if (!found) return;
        set(
          edit(state, {
            draftCriteria: cloneCriteria(
              found.criteriaSnapshot ??
                criteriaForSteps(
                  state,
                  found.steps,
                  found.apparatus,
                  found.level,
                  found.targetMinutes,
                ),
            ),
            activeScheduleContext: undefined,
            activeSequenceId: mode === 'new-draft' ? newId('seq-copy') : found.id,
            activeTitle: mode === 'new-draft' ? `${found.title} (복사)` : found.title,
            activeSubtitle: found.subtitle,
            activeApparatus: found.apparatus,
            activeLevel: found.level,
            activeTargetMinutes: found.targetMinutes,
            activeSteps: cloneSteps(found.steps).map((step, index) => ({
              ...step,
              order: index + 1,
            })),
            activeTab: 'workbench',
          }),
        );
      },
      applyPresetDraft: (input, mode, expectedState) => {
        const state = get();
        // Selecting a preset never permits overwriting newer edits or another account's workspace.
        if (state !== expectedState)
          return {
            success: false,
            message: '수업이나 계정이 바뀌었습니다. 프리셋을 다시 선택해 주세요.',
          };
        const parsed = z
          .object({
            steps: z.array(stepSchema).min(1).max(1000),
            title: textSchema.min(1),
            subtitle: textSchema,
            targetMinutes: z.number().finite().min(10).max(120),
          })
          .safeParse(input);
        if (!parsed.success || (mode !== 'replace' && mode !== 'append'))
          return { success: false, message: '프리셋의 동작과 계획 시간을 확인해 주세요.' };
        const incoming = cloneSteps(parsed.data.steps);
        const steps = (
          mode === 'append' ? [...cloneSteps(state.activeSteps), ...incoming] : incoming
        ).map((step, index) => ({ ...step, order: index + 1 }));
        if (
          steps.length > 1000 ||
          steps.some((step) => !stepSchema.safeParse(step).success) ||
          new Set(steps.map((step) => step.stepId)).size !== steps.length
        )
          return {
            success: false,
            message: '현재 수업과 프리셋의 항목·시간·항목 ID를 확인해 주세요.',
          };
        const records = steps
          .filter((step) => !isRestStep(step))
          .map((step) => state.exercises.find((exercise) => exercise.id === step.exerciseId));
        if (
          !records.length ||
          records.some((exercise) => !exercise || !isExerciseAuthoringEligible(exercise))
        )
          return {
            success: false,
            message:
              '현재 동작 목록에서 찾을 수 없는 항목이 있습니다. 프리셋을 다시 확인해 주세요.',
          };
        const equipment = [
          ...new Set(
            records.flatMap((exercise) => getExerciseEquipment(exercise!).requiredEquipment),
          ),
        ];
        const families = getEquipmentFamilies(equipment);
        const apparatus = families.length === 1 ? families[0] : 'mixed';
        const maxLevel = Math.max(
          ...records.map((exercise) => Number(exercise!.level)),
          mode === 'append' ? Number(state.activeLevel) : 1,
        );
        const level: DifficultyLevel = maxLevel >= 2 ? '2.0' : maxLevel >= 1.5 ? '1.5' : '1.0';
        const targetMinutes =
          mode === 'append' ? state.activeTargetMinutes : parsed.data.targetMinutes;
        const criteria = criteriaForSteps(state, steps, apparatus, level, targetMinutes);
        set(
          edit(state, {
            activeSteps: steps,
            activeSequenceId: mode === 'replace' ? newId('seq-preset') : state.activeSequenceId,
            activeTitle: mode === 'replace' ? parsed.data.title : state.activeTitle,
            activeSubtitle: mode === 'replace' ? parsed.data.subtitle : state.activeSubtitle,
            activeApparatus: apparatus,
            activeLevel: level,
            activeTargetMinutes: targetMinutes,
            draftCriteria: cloneCriteria(criteria),
            activeTab: 'workbench',
          }),
        );
        return {
          success: true,
          message: `편집 가능한 복사본 ${incoming.length}개 동작을 ${mode === 'append' ? '뒤에 추가' : '불러오기'}했습니다. 되돌리기로 복원할 수 있습니다.${lastStorageError ? ` ${lastStorageError}` : ''}`,
        };
      },
      applyCuratedProgram: (programId) => {
        const state = get();
        const program = CURATED_SEQUENCE_PROGRAMS.find((item) => item.id === programId);
        if (!program) return;
        const criteria: AutoGenerateCriteria = {
          apparatus:
            program.requiredApparatus.length > 1
              ? 'mixed'
              : (program.requiredApparatus[0] ?? 'mat'),
          ownedApparatus: program.requiredApparatus.filter((apparatus) =>
            state.ownedApparatus.includes(apparatus),
          ),
          level: program.level,
          focusPreset: program.focusPreset,
          preferredProps: [...state.ownedProps],
          availableEquipment: program.requiredApparatus,
          excludeDaysWindow: 10,
          targetGroupId: state.activeTargetGroupId,
          targetMinutes: program.durationMinutes,
          defaultLayer: 'standard',
        };
        if (
          criteria.ownedApparatus?.length !== program.requiredApparatus.length ||
          program.requiredApparatus.some((id) => !state.ownedEquipment.includes(id))
        ) {
          set({
            generationError: '이 추천 수업에 필요한 기구가 보유 기구에 없습니다.',
          });
          return;
        }
        try {
          const activeSteps = generateOptimal50MinSequence(
            criteria,
            state.exercises,
            state.historyLogs,
          );
          set(
            edit(state, {
              activeSequenceId: newId('seq-program'),
              activeTitle: program.titleKo,
              activeSubtitle: program.subtitleKo,
              activeApparatus: criteria.apparatus,
              activeLevel: criteria.level,
              activeTargetMinutes: criteria.targetMinutes,
              activeSteps,
              lastCriteria: cloneCriteria(criteria),
              draftCriteria: cloneCriteria(criteria),
              activeTab: 'workbench',
            }),
          );
        } catch (error) {
          set({ generationError: errorMessage(error) });
        }
      },
      autoGenerateSequence: (request, idea) => {
        const state = get();
        try {
          const criteria = resolveCriteria(idea ? { ...request, focusPreset: idea.theme } : request, state);
          const activeSteps = idea
            ? composeClass(criteria, state.exercises, state.historyLogs, idea)
            : generateOptimal50MinSequence(criteria, state.exercises, state.historyLogs);
          const label: Record<ApparatusType | 'mixed', string> = {
            mat: '매트',
            reformer: '리포머',
            cadillac: '캐딜락',
            chair: '체어',
            barrel: '바렐',
            mixed: '혼합 기구',
          };
          set(
            edit(state, {
              activeSequenceId: newId('seq-custom'),
              activeTitle: idea && !state.activeSteps.length && !/^(?:새 수업|(?:매트|리포머|바렐|체어|캐딜락|혼합 기구) \d+분 수업)$/.test(state.activeTitle)
                ? state.activeTitle
                : `${label[criteria.apparatus]} ${criteria.targetMinutes}분 ${idea ? classThemes[idea.theme] : '수업'}`,
              activeSubtitle: idea ? `${classThemes[idea.theme]} · 강사 검토용` : `최대 Lv ${criteria.level} · 조건 기반 추천 · 강사 검토용`,
              activeApparatus: criteria.apparatus,
              activeLevel: criteria.level,
              activeTargetMinutes: criteria.targetMinutes,
              activeTargetGroupId: criteria.targetGroupId ?? state.activeTargetGroupId,
              activeSteps,
              lastCriteria: cloneCriteria(criteria),
              draftCriteria: cloneCriteria(criteria),
            }),
          );
        } catch (error) {
          set({ generationError: errorMessage(error) });
        }
      },
      regenerateUnlocked: (request, section) => {
        const state = get();
        try {
          const criteria = resolveCriteria(request, state);
          const activeSteps = regenerateSequence(
            criteria,
            state.exercises,
            state.historyLogs,
            state.activeSteps,
            section,
          );
          set(
            edit(state, {
              activeSteps,
              lastCriteria: cloneCriteria(criteria),
              draftCriteria: cloneCriteria(criteria),
              ...(activeSteps.some((step) => step.locked)
                ? {
                    saveFeedback: '잠긴 항목의 기존 동작·설명·전환 시간은 유지했습니다.',
                  }
                : {}),
              activeApparatus: criteria.apparatus,
              activeLevel: criteria.level,
              activeTargetMinutes: criteria.targetMinutes,
              activeTargetGroupId: criteria.targetGroupId ?? state.activeTargetGroupId,
            }),
          );
        } catch (error) {
          set({ generationError: errorMessage(error) });
        }
      },
      fitActiveDuration: () => {
        const state = get();
        try {
          set(
            edit(state, {
              activeSteps: fitSequenceDuration(state.activeSteps, state.activeTargetMinutes),
            }),
          );
        } catch (error) {
          set({ generationError: errorMessage(error) });
        }
      },
      undoSequence: () =>
        set((state) => {
          const previous = state.undoStack.at(-1);
          return previous
            ? {
                ...previous,
                undoStack: state.undoStack.slice(0, -1),
                redoStack: [
                  ...state.redoStack.slice(-19),
                  createSequenceSnapshot(state, previous.reformerBrand !== undefined),
                ],
                generationError: null,
                saveFeedback: null,
              }
            : state;
        }),
      redoSequence: () =>
        set((state) => {
          const next = state.redoStack.at(-1);
          return next
            ? {
                ...next,
                undoStack: [
                  ...state.undoStack.slice(-19),
                  createSequenceSnapshot(state, next.reformerBrand !== undefined),
                ],
                redoStack: state.redoStack.slice(0, -1),
                generationError: null,
                saveFeedback: null,
              }
            : state;
        }),
      toggleStepLock: (index) =>
        set((state) =>
          state.activeSteps[index]
            ? edit(state, {
                activeSteps: state.activeSteps.map((step, i) =>
                  i === index ? { ...step, locked: !step.locked } : step,
                ),
              })
            : state,
        ),
      replaceStepExercise: (index, exerciseId) =>
        set((state) => {
          const step = state.activeSteps[index];
          if (!step || step.locked || isRestStep(step)) return state;
          if (step.exerciseId === exerciseId) return state;
          const exercise = state.exercises.find((item) => item.id === exerciseId);
          if (exercise && duplicatesAnotherStep(state, exercise, index))
            return {
              generationError:
                '같은 동작의 중복 구성은 추가할 수 없습니다. 다른 동작을 선택해 주세요.',
            };
          if (
            !exercise ||
            !exerciseMatchesCriteria(exercise, activeCriteria(state)) ||
            !getExerciseEquipment(exercise).requiredEquipment.every((id) =>
              state.ownedEquipment.includes(id),
            ) ||
            !getExerciseEquipment(exercise).requiredProps.every((prop) =>
              state.ownedProps.includes(prop),
            )
          )
            return {
              generationError:
                '선택한 동작이 현재 기구·소도구 또는 최대 난이도 조건과 맞지 않습니다.',
            };
          return edit(state, {
            activeSteps: state.activeSteps.map((item, i) =>
              i === index
                ? {
                    ...item,
                    exerciseId,
                    blockCategory: exercise.blockCategory,
                    customSpringOverride: undefined,
                    repetitions: undefined,
                    sets: undefined,
                    sideMode: undefined,
                    motionStudy: undefined,
                  }
                : item,
            ),
          });
        }),
      setStepPracticeOptions: (index, patch) => {
        const state = get();
        const step = Number.isInteger(index) ? state.activeSteps[index] : undefined;
        const parsed = stepPracticeOptionsSchema.safeParse(patch);
        if (!step || step.locked || isRestStep(step) || !parsed.success) {
          const message = !step
            ? '옵션을 바꿀 동작을 선택해 주세요.'
            : step.locked
              ? '잠긴 동작은 횟수·좌우를 바꿀 수 없습니다. 먼저 잠금을 해제해 주세요.'
              : isRestStep(step)
                ? '휴식에는 횟수나 좌우를 지정할 수 없습니다.'
                : '횟수는 1–1000, 세트는 1–100 사이 정수로, 좌우는 제공된 선택값으로 입력해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        if (!Object.keys(parsed.data).length)
          return { success: true, message: '변경할 옵션이 없습니다.' };
        const merged = editedStepOptions(step, parsed.data);
        if ('message' in merged) {
          set({ generationError: merged.message });
          return { success: false, message: merged.message };
        }
        const next = merged.next;
        set(
          edit(state, {
            activeSteps: state.activeSteps.map((item, i) => (i === index ? next : item)),
          }),
        );
        return {
          success: true,
          message:
            lastStorageError ?? '횟수·세트·좌우를 저장했습니다. 전체 수행 시간은 유지됩니다.',
        };
      },
      setStepTimingOptions: (index, patch) => {
        const state = get();
        const step = Number.isInteger(index) ? state.activeSteps[index] : undefined;
        const parsed = stepTimingOptionsSchema.safeParse(patch);
        if (!step || step.locked || isRestStep(step) || !parsed.success) {
          const message = !step
            ? '시간을 바꿀 동작을 선택해 주세요.'
            : step.locked
              ? '잠긴 동작은 시간·기구 메모를 바꿀 수 없습니다. 먼저 잠금을 해제해 주세요.'
              : isRestStep(step)
                ? '휴식 시간은 휴식 편집에서 바꿔 주세요.'
                : '전체 시간은 0.5–20분, 설명·전환은 0–1200초, 기구 메모는 500자 이내로 입력해 주세요. 전체 시간은 지울 수 없습니다.';
          set({ generationError: message });
          return { success: false, message };
        }
        if (!Object.keys(parsed.data).length)
          return { success: true, message: '변경할 설정이 없습니다.' };
        const merged = editedStepOptions(step, parsed.data);
        if ('message' in merged) {
          set({ generationError: merged.message });
          return { success: false, message: merged.message };
        }
        const next = merged.next;
        set(
          edit(state, {
            activeSteps: state.activeSteps.map((item, i) => (i === index ? next : item)),
          }),
        );
        return {
          success: true,
          message: lastStorageError ?? '이번 수업의 강사 입력 시간·기구 메모를 저장했습니다.',
        };
      },
      setStepBlockOptions: (index, patch, expectedStep) => {
        const state = get();
        const step = Number.isInteger(index) ? state.activeSteps[index] : undefined;
        if (expectedStep && JSON.stringify(step) !== JSON.stringify(expectedStep)) {
          const message =
            '다른 편집으로 이 블록이 바뀌었습니다. 현재 값을 다시 불러온 뒤 확인해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const parsed = stepBlockOptionsSchema.safeParse(patch);
        if (!step || step.locked || isRestStep(step) || !parsed.success) {
          const message = !step
            ? '설정을 바꿀 동작을 선택해 주세요.'
            : step.locked
              ? '잠긴 동작은 설정을 바꿀 수 없습니다. 먼저 잠금을 해제해 주세요.'
              : isRestStep(step)
                ? '휴식에는 동작 설정을 적용할 수 없습니다. 휴식 편집을 이용해 주세요.'
                : '전체 시간 0.5–20분, 설명·전환 0–1200초, 횟수 1–1000회, 세트 1–100과 메모 길이를 확인해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        if (!Object.keys(parsed.data).length)
          return { success: true, message: '변경할 설정이 없습니다.' };
        if (
          parsed.data.motionStudy &&
          !state.exercises.some((exercise) => exercise.id === step.exerciseId)
        ) {
          const message = '연결할 동작 자료를 찾을 수 없습니다. 현재 동작을 먼저 확인해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        if (parsed.data.selectedLayer !== undefined) {
          const exercise = state.exercises.find((item) => item.id === step.exerciseId);
          const authoredLayer = exercise?.layers?.[parsed.data.selectedLayer];
          if (typeof authoredLayer !== 'string' || !authoredLayer.trim()) {
            const message =
              '선택한 변형의 작성된 설명을 찾을 수 없습니다. 동작 자료를 먼저 확인해 주세요.';
            set({ generationError: message });
            return { success: false, message };
          }
        }
        const merged = editedStepOptions(step, parsed.data);
        if ('message' in merged) {
          set({ generationError: merged.message });
          return { success: false, message: merged.message };
        }
        set(
          edit(state, {
            activeSteps: state.activeSteps.map((item, i) => (i === index ? merged.next : item)),
          }),
        );
        return {
          success: true,
          message: lastStorageError ?? '이번 수업의 강사 입력 블록 설정을 한 번에 저장했습니다.',
        };
      },
      adjustStepDuration: (index, deltaMin) =>
        set((state) => {
          const step = state.activeSteps[index];
          if (!step || step.locked || !Number.isFinite(deltaMin)) return state;
          if (isRestStep(step)) {
            const activeSteps = state.activeSteps.map((item, i) =>
              i === index ? { ...item, durationMin: item.durationMin + deltaMin } : item,
            );
            const message = restDurationError(activeSteps, state.activeTargetMinutes);
            return message ? { generationError: message } : edit(state, { activeSteps });
          }
          const min = Math.max(
            1,
            ((step.explanationSec ?? 0) + (step.transitionSec ?? 0) + 30) / 60,
          );
          return edit(state, {
            activeSteps: state.activeSteps.map((item, i) =>
              i === index
                ? {
                    ...item,
                    durationMin: Math.max(min, Math.min(20, item.durationMin + deltaMin)),
                  }
                : item,
            ),
          });
        }),
      setStepLayer: (index, layer) =>
        set((state) =>
          !state.activeSteps[index] ||
          state.activeSteps[index].locked ||
          isRestStep(state.activeSteps[index])
            ? state
            : edit(state, {
                activeSteps: state.activeSteps.map((step, i) =>
                  i === index ? { ...step, selectedLayer: layer } : step,
                ),
              }),
        ),
      scaleAllStepsLayer: (layer) =>
        set((state) =>
          edit(state, {
            activeSteps: state.activeSteps.map((step) =>
              step.locked || isRestStep(step) ? step : { ...step, selectedLayer: layer },
            ),
          }),
        ),
      updateStepNote: (index, note) =>
        set((state) =>
          !state.activeSteps[index] || state.activeSteps[index].locked
            ? state
            : edit(state, {
                activeSteps: state.activeSteps.map((step, i) =>
                  i === index ? { ...step, instructorNote: note } : step,
                ),
              }),
        ),
      moveStep: (index, direction) =>
        set((state) => {
          const target = index + (direction === 'up' ? -1 : 1);
          if (
            !state.activeSteps[index] ||
            !state.activeSteps[target] ||
            state.activeSteps[index].locked ||
            state.activeSteps[target].locked
          )
            return state;
          const next = [...state.activeSteps];
          [next[index], next[target]] = [next[target], next[index]];
          return edit(state, {
            activeSteps: next.map((step, i) => (step.locked ? step : { ...step, order: i + 1 })),
          });
        }),
      reorderStep: (stepId, targetStepId) => {
        const state = get();
        const from = state.activeSteps.findIndex((step) => step.stepId === stepId);
        const to = state.activeSteps.findIndex((step) => step.stepId === targetStepId);
        if (from < 0 || to < 0 || from === to) return false;
        // A locked block keeps both its contents and its exact position.
        if (
          state.activeSteps
            .slice(Math.min(from, to), Math.max(from, to) + 1)
            .some((step) => step.locked)
        )
          return false;
        const activeSteps = [...state.activeSteps];
        const [moved] = activeSteps.splice(from, 1);
        activeSteps.splice(to, 0, moved);
        set(
          edit(state, {
            activeSteps: activeSteps.map((step, index) =>
              step.locked ? step : { ...step, order: index + 1 },
            ),
          }),
        );
        return true;
      },
      removeStep: (index) =>
        set((state) => {
          if (!state.activeSteps[index] || state.activeSteps[index].locked) return state;
          return edit(state, {
            activeSteps: state.activeSteps
              .filter((_, i) => i !== index)
              .map((step, i) => (step.locked ? step : { ...step, order: i + 1 })),
          });
        }),
      addRestStep: (durationMin, afterIndex) => {
        const state = get();
        const index = afterIndex ?? state.activeSteps.length - 1;
        if (!Number.isInteger(index) || index < -1 || index >= state.activeSteps.length) {
          const message = '휴식을 넣을 위치를 확인해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const criteria = activeCriteria(state);
        const rest: SequenceStep = {
          kind: 'rest',
          stepId: newId('rest'),
          order: index + 2,
          blockCategory: 'core',
          exerciseId: '',
          durationMin,
          selectedLayer: 'standard',
        };
        const activeSteps = [...state.activeSteps];
        activeSteps.splice(index + 1, 0, rest);
        const message = restDurationError(activeSteps, criteria.targetMinutes);
        if (message) {
          set({ generationError: message });
          return { success: false, message };
        }
        set(
          edit(state, {
            activeSteps: activeSteps.map((step, i) =>
              step.locked ? step : { ...step, order: i + 1 },
            ),
            ...(!state.activeSteps.length
              ? {
                  activeTargetMinutes: criteria.targetMinutes,
                  activeApparatus: criteria.apparatus,
                  activeLevel: criteria.level,
                }
              : {}),
          }),
        );
        return {
          success: true,
          message:
            '수업 총시간 안에 휴식을 추가했습니다. 시간 맞추기로 동작 시간을 조정할 수 있습니다.',
        };
      },
      setRestDuration: (index, durationMin) => {
        const state = get();
        const step = state.activeSteps[index];
        if (!step || !isRestStep(step) || step.locked) {
          const message = step?.locked
            ? '잠긴 휴식은 시간을 바꿀 수 없습니다. 먼저 잠금을 해제해 주세요.'
            : '시간을 바꿀 휴식을 선택해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const activeSteps = state.activeSteps.map((item, i) =>
          i === index ? { ...item, durationMin } : item,
        );
        const message = restDurationError(activeSteps, state.activeTargetMinutes);
        if (message) {
          set({ generationError: message });
          return { success: false, message };
        }
        set(edit(state, { activeSteps }));
        return { success: true, message: '휴식 시간을 변경했습니다.' };
      },
      appendExerciseToSequence: (exerciseId, blockCategory) => {
        const state = get();
        if (!state.exercises.some((exercise) => exercise.id === exerciseId)) return;
        const result = state.insertExerciseIntoSequence(exerciseId, { kind: 'end' }, blockCategory);
        if (!result.success) set({ generationError: result.message });
      },
      insertExerciseIntoSequence: (exerciseId, placement, blockCategory, options) => {
        const state = get();
        const resolved = resolveSequenceInsertion(state.activeSteps, placement);
        if (!resolved.success) return resolved;
        const exercise = state.exercises.find((item) => item.id === exerciseId);
        if (!exercise)
          return { success: false, message: '추가할 동작을 찾을 수 없습니다. 다시 선택해 주세요.' };
        if (!options?.allowDuplicate && duplicatesAnotherStep(state, exercise))
          return {
            success: false,
            message: '같은 동작의 중복 구성은 추가할 수 없습니다. 다른 동작을 선택해 주세요.',
          };
        const equipment = getExerciseEquipment(exercise);
        // On the untouched welcome draft the first manual choice sets the
        // apparatus. Editing, loading or configuring a class pins its criteria.
        const firstChoice = state.activeSequenceId === defaultSequence.id &&
          state.activeSteps.length === 0 && !state.lastCriteria && !state.draftCriteria &&
          !state.activeScheduleContext && !state.undoStack.length &&
          state.activeTitle === defaultSequence.title &&
          state.activeApparatus === defaultSequence.apparatus &&
          state.activeLevel === defaultSequence.level &&
          state.activeTargetMinutes === defaultSequence.targetMinutes;
        const criteria = activeCriteria(state);
        if (firstChoice) {
          criteria.apparatus = exercise.apparatus;
          criteria.ownedApparatus = [exercise.apparatus];
          criteria.availableEquipment = [...equipment.requiredEquipment];
        }
        if (
          !exerciseMatchesCriteria(exercise, criteria) ||
          !equipment.requiredEquipment.every((id) => state.ownedEquipment.includes(id)) ||
          !equipment.requiredProps.every((prop) => state.ownedProps.includes(prop))
        )
          return {
            success: false,
            message: '현재 선택한 기구·소도구와 최대 난이도 조건에 맞는 동작만 추가할 수 있습니다.',
          };
        const previous = state.exercises.find(
          (item) => item.id === state.activeSteps[resolved.index - 1]?.exerciseId,
        );
        const insertedStep = planAddedStep(
          exercise, previous, resolved.index, criteria.defaultLayer, newId('step-add'),
        );
        if (blockCategory) insertedStep.blockCategory = blockCategory;
        const activeSteps = [...state.activeSteps];
        activeSteps.splice(resolved.index, 0, insertedStep);
        set(
          edit(state, {
            activeSteps: activeSteps.map((step, index) =>
              step.locked ? step : { ...step, order: index + 1 },
            ),
            ...(!state.activeSteps.length
              ? {
                  ...(firstChoice ? {
                    activeTitle: `${APPARATUS_LABELS[exercise.apparatus].ko} ${criteria.targetMinutes}분 수업`,
                  } : {}),
                  activeApparatus: criteria.apparatus,
                  activeLevel: criteria.level,
                  activeTargetMinutes: criteria.targetMinutes,
                  activeTargetGroupId: criteria.targetGroupId ?? state.activeTargetGroupId,
                }
              : {}),
          }),
        );
        return {
          success: true,
          stepId: insertedStep.stepId,
          message: `${resolved.index + 1}번에 ${exercise.nameKo} 동작을 추가했습니다.`,
        };
      },
      duplicateSequenceStep: (stepId) => {
        const state = get();
        const sourceIndex = state.activeSteps.findIndex((item) => item.stepId === stepId);
        if (sourceIndex < 0) {
          return { success: false, message: '복제할 단계를 찾을 수 없습니다.' };
        }
        const sourceStep = state.activeSteps[sourceIndex]!;
        let resolved = resolveSequenceInsertion(state.activeSteps, {
          kind: 'step',
          stepId: sourceStep.stepId,
        });
        if (!resolved.success) {
          resolved = resolveSequenceInsertion(state.activeSteps, { kind: 'end' });
        }
        if (!resolved.success) return resolved;
        const cloned: SequenceStep = {
          ...structuredClone(sourceStep),
          stepId: newId('step-copy'),
          locked: false,
          order: resolved.index + 1,
        };
        const activeSteps = [...state.activeSteps];
        activeSteps.splice(resolved.index, 0, cloned);
        const restErr = restDurationError(activeSteps, state.activeTargetMinutes);
        if (restErr) {
          set({ generationError: restErr });
          return { success: false, message: restErr };
        }
        set(
          edit(state, {
            activeSteps: activeSteps.map((step, index) =>
              step.locked ? step : { ...step, order: index + 1 },
            ),
          }),
        );
        const label = isRestStep(sourceStep)
          ? '휴식'
          : (state.exercises.find((ex) => ex.id === sourceStep.exerciseId)?.nameKo ?? '동작');
        return {
          success: true,
          stepId: cloned.stepId,
          message: `${label} 단계를 독립 사본(${resolved.index + 1}번)으로 복제했습니다.`,
        };
      },
      duplicateSectionSteps: (section) => {
        const state = get();
        const sectionIndices = state.activeSteps
          .map((step, idx) =>
            getSequenceStepClassSection(step, state.activeSteps) === section ? idx : -1,
          )
          .filter((idx) => idx >= 0);
        if (!sectionIndices.length) {
          return { success: false, message: '복제할 구간 항목이 없습니다.' };
        }
        const lastSectionIdx = sectionIndices.at(-1)!;
        const anchorStep = state.activeSteps[lastSectionIdx]!;
        let resolved = resolveSequenceInsertion(state.activeSteps, {
          kind: 'step',
          stepId: anchorStep.stepId,
        });
        if (!resolved.success) {
          resolved = resolveSequenceInsertion(state.activeSteps, { kind: 'end' });
        }
        if (!resolved.success) return resolved;
        const addedStepIds: string[] = [];
        const clonedBatch: SequenceStep[] = sectionIndices.map((idx, offset) => {
          const src = state.activeSteps[idx]!;
          const freshId = newId(`sec-copy-${offset + 1}`);
          addedStepIds.push(freshId);
          return {
            ...structuredClone(src),
            stepId: freshId,
            classSection: section,
            locked: false,
            order: resolved.index + offset + 1,
          };
        });
        const activeSteps = [...state.activeSteps];
        activeSteps.splice(resolved.index, 0, ...clonedBatch);
        if (activeSteps.length > 1000) {
          return { success: false, message: '시퀀스 최대 항목 수(1,000개)를 초과할 수 없습니다.' };
        }
        const restErr = restDurationError(activeSteps, state.activeTargetMinutes);
        if (restErr) {
          set({ generationError: restErr });
          return { success: false, message: restErr };
        }
        set(
          edit(state, {
            activeSteps: activeSteps.map((step, index) =>
              step.locked ? step : { ...step, order: index + 1 },
            ),
          }),
        );
        const sectionLabel =
          section === 'preparation' ? '준비' : section === 'cooldown' ? '마무리' : '메인';
        return {
          success: true,
          addedStepIds,
          message: `${sectionLabel} 구간 ${clonedBatch.length}개 항목을 독립 사본으로 복제했습니다.`,
        };
      },
      copyActiveSequenceForLocation: (locationId) => {
        const state = get();
        const location = state.instructorSchedule.locations.find((item) => item.id === locationId);
        if (!location) {
          return { success: false, message: '복사할 장소를 찾을 수 없습니다.' };
        }
        if (!location.equipmentIds.length) {
          return {
            success: false,
            message: `${location.alias}에 등록된 사용 가능 기구가 없습니다. 장소 기구 프로필을 먼저 확인해 주세요.`,
          };
        }
        const families = getEquipmentFamilies(location.equipmentIds);
        const nextApparatus: ApparatusType | 'mixed' =
          families.length === 1 ? families[0]! : 'mixed';
        const baseCriteria = getActiveSequencePlanningCriteria(state);
        const nextCriteria: AutoGenerateCriteria = {
          ...cloneCriteria(baseCriteria),
          apparatus: nextApparatus,
          ownedApparatus: families,
          availableEquipment: [...location.equipmentIds],
          preferredProps: [...location.propIds],
          targetMinutes: state.activeTargetMinutes,
          level: state.activeLevel,
        };
        const clonedSteps = state.activeSteps.map((step, index) => ({
          ...structuredClone(step),
          stepId: newId(`loc-step-${index + 1}`),
          order: index + 1,
        }));
        const incompatibleStepCount = clonedSteps.filter((step) => {
          if (isRestStep(step)) return false;
          const ex = state.exercises.find((item) => item.id === step.exerciseId);
          return !ex || !exerciseMatchesCriteria(ex, nextCriteria);
        }).length;
        const nextId = newId('seq-loc-copy');
        const baseTitle = state.activeTitle.replace(/\s*\([^)]*\)\s*$/, '').trim() || '새 수업';
        const nextTitle = `${baseTitle} (${location.alias})`;
        set(
          edit(state, {
            activeSequenceId: nextId,
            activeTitle: nextTitle,
            activeSubtitle: `${location.alias} 기구 기준 독립 사본`,
            activeApparatus: nextApparatus,
            activeSteps: clonedSteps,
            draftCriteria: cloneCriteria(nextCriteria),
            lastCriteria: cloneCriteria(nextCriteria),
            activeTab: 'workbench',
          }),
        );
        return {
          success: true,
          sequenceId: nextId,
          incompatibleStepCount,
          message:
            incompatibleStepCount > 0
              ? `원본 수업을 그대로 보존하고 ‘${location.alias}’ 기준 사본을 만들었습니다. 기구·소도구 조건이 다른 ${incompatibleStepCount}개 동작을 대체 동작으로 바꿔 주세요.`
              : `원본 수업을 그대로 보존하고 ‘${location.alias}’ 기준 독립 사본을 열었습니다.`,
        };
      },
      applyHistoryChangesToNextDraft: (logId, options) => {
        const state = get();
        const log = state.historyLogs.find((item) => item.id === logId);
        if (!log) {
          return { success: false, message: '반영할 수업 기록을 찾을 수 없습니다.' };
        }
        const includeNotes = options?.includeNotes ?? true;
        const includeDurations = options?.includeDurations ?? true;
        const reconstructed = log.stepsSnapshot?.length
          ? cloneSteps(log.stepsSnapshot)
          : (reconstructStepsSnapshotFromHistoryLog(log) ?? []);
        if (!reconstructed.length) {
          return {
            success: false,
            message: '이 수업 기록에서 복원할 수 있는 단계 구성을 찾지 못했습니다.',
          };
        }
        const sourceSeq = state.savedSequences.find((item) => item.id === log.sequenceId);
        const sourceByEx = new Map(
          (sourceSeq?.steps ?? []).map((st) => [st.exerciseId, st] as const),
        );
        const nextSteps: SequenceStep[] = reconstructed.map((step, idx) => {
          const base = sourceByEx.get(step.exerciseId);
          const durationMin =
            includeDurations || !base ? step.durationMin : base.durationMin;
          const mergedNote = includeNotes
            ? step.instructorNote ||
              (idx === 0 && log.instructorReflection.trim()
                ? `[지난 회고 메모] ${log.instructorReflection.trim().slice(0, 240)}`
                : undefined)
            : base?.instructorNote;
          return {
            ...structuredClone(step),
            stepId: newId(`next-plan-${idx + 1}`),
            order: idx + 1,
            durationMin,
            ...(mergedNote ? { instructorNote: mergedNote } : { instructorNote: undefined }),
          };
        });
        const totalMin = Math.min(
          120,
          Math.max(
            10,
            Math.round(getSequenceDurations(nextSteps).totalSec / 60) ||
              sourceSeq?.targetMinutes ||
              state.activeTargetMinutes,
          ),
        );
        const nextCriteria = criteriaForSteps(
          state,
          nextSteps,
          log.apparatus,
          log.level,
          totalMin,
          log.criteriaSnapshot ?? sourceSeq?.criteriaSnapshot,
        );
        set(
          edit(state, {
            activeSequenceId: newId('seq-followup'),
            activeTitle: `${log.sequenceTitle} · 다음 수업 계획`,
            activeSubtitle: `${log.groupName} 회고 선택 반영 초안`,
            activeApparatus: log.apparatus,
            activeLevel: log.level,
            activeTargetMinutes: totalMin,
            activeSteps: nextSteps,
            draftCriteria: cloneCriteria(nextCriteria),
            lastCriteria: cloneCriteria(nextCriteria),
            activeTab: 'workbench',
          }),
        );
        return {
          success: true,
          message:
            '지난 수업의 실제 구성 변경을 다음 계획 초안에 선택 반영했습니다. 원본 템플릿과 다른 예정 수업은 변경되지 않습니다.',
        };
      },
      dismissExternalTabConflict: () => {
        setPassiveExternalTabConflict(null);
        if (get().externalTabConflict) {
          suppressRecoveryRevertWrite = true;
          try {
            set({ externalTabConflict: null });
          } finally {
            suppressRecoveryRevertWrite = false;
          }
        }
      },
      reloadFromExternalTabStorage: () => {
        try {
          const raw = localStorage.getItem(RECOVERY_STORAGE_KEY);
          if (!raw) {
            return { success: false, message: '불러올 다른 탭 저장 자료가 없습니다.' };
          }
          const parsed: unknown = JSON.parse(raw);
          if (
            !parsed ||
            typeof parsed !== 'object' ||
            !('state' in parsed) ||
            !parsed.state ||
            typeof parsed.state !== 'object'
          ) {
            return { success: false, message: '브라우저 저장 자료 형식을 확인할 수 없습니다.' };
          }
          const state = get();
          const mergeFn = usePilatesStore.persist.getOptions().merge;
          const hydrated = mergeFn
            ? mergeFn(parsed.state, state)
            : ({ ...state, ...(parsed.state as Partial<PilatesStudioState>) } as PilatesStudioState);
          recoveryStorageGuard.observedRead(raw);
          setPassiveExternalTabConflict(null);
          set({
            ...hydrated,
            undoStack: [...state.undoStack.slice(-19), createSequenceSnapshot(state)],
            redoStack: [],
            externalTabConflict: null,
            persistenceError: null,
            saveFeedback: '다른 탭에서 저장한 최신 수업을 불러왔습니다. (이전 초안은 되돌리기에 보관됨)',
          });
          return {
            success: true,
            message: '다른 탭에서 저장한 최신 수업을 불러왔습니다. 이전 작업은 되돌리기로 복원할 수 있습니다.',
          };
        } catch {
          return {
            success: false,
            message: '다른 탭 저장 자료를 읽지 못했습니다. 현재 초안을 그대로 유지했습니다.',
          };
        }
      },
      optimizeActiveTransitions: () => {
        const state = get();
        try {
          const map = new Map(state.exercises.map((exercise) => [exercise.id, exercise]));
          const optimized = optimizeSequenceTransitions(state.activeSteps, map);
          const activeSteps = fitSequenceDuration(
            applyTransitionAllowances(optimized, map),
            state.activeTargetMinutes,
          );
          set(
            edit(state, {
              activeSteps,
              ...(activeSteps.some((step) => step.locked)
                ? {
                    saveFeedback: '잠긴 항목의 기존 동작·설명·전환 시간은 유지했습니다.',
                  }
                : {}),
            }),
          );
        } catch (error) {
          set({ generationError: errorMessage(error) });
        }
      },
      swapFreshExercisesForGroup: () => {
        const state = get();
        try {
          const criteria = resolveCriteria(activeCriteria(state), state);
          const activeSteps = swapDuplicateStepsWithFresh(
            state.activeSteps,
            state.exercises,
            state.historyLogs,
            state.activeTargetGroupId,
            criteria,
          );
          set(
            edit(state, {
              activeSteps,
              ...(activeSteps.some((step) => step.locked)
                ? {
                    saveFeedback: '잠긴 항목의 기존 동작·설명·전환 시간은 유지했습니다.',
                  }
                : {}),
            }),
          );
        } catch (error) {
          set({ generationError: errorMessage(error) });
        }
      },
      saveCurrentSequenceToBinder: (asNew = false, options) => {
        const state = get();
        const existing = state.savedSequences.find(
          (sequence) => sequence.id === state.activeSequenceId,
        );
        const id = !asNew && existing ? existing.id : newId('seq');
        const now = new Date().toISOString();
        const sequence: SavedSequence = {
          id,
          title: state.activeTitle,
          subtitle: state.activeSubtitle,
          apparatus: state.activeApparatus,
          level: state.activeLevel,
          focusTags: existing?.focusTags ?? ['내 수업'],
          targetMinutes: state.activeTargetMinutes,
          steps: cloneSteps(state.activeSteps),
          createdAt: !asNew && existing ? existing.createdAt : now,
          updatedAt: now,
          taughtCount: !asNew && existing ? existing.taughtCount : 0,
          lastTaughtAt: !asNew && existing ? existing.lastTaughtAt : undefined,
          criteriaSnapshot: activeCriteriaSnapshot(state),
          ...(existing?.recoveredDraftOrigin
            ? {
                recoveredDraftOrigin: recoveredDraftOriginSchema.parse(
                  existing.recoveredDraftOrigin,
                ),
              }
            : {}),
        };
        overwriteExternalWorkspace = options?.overwriteExternal === true;
        try {
          set({
            savedSequences:
              !asNew && existing
                ? state.savedSequences.map((item) => (item.id === id ? sequence : item))
                : [sequence, ...state.savedSequences],
            activeSequenceId: id,
            externalTabConflict: null,
            activeScheduleContext: matchingTeachingScheduleContext(
              state.activeScheduleContext,
              state.activeSequenceId,
            )
              ? { ...state.activeScheduleContext!, draftSequenceId: id }
              : undefined,
            saveFeedback: '이 브라우저에 수업을 저장했습니다.',
          });
        } finally {
          overwriteExternalWorkspace = false;
        }
        return id;
      },
      openSavedSequenceCopy: (sourceId, expectedState) => {
        const state = get();
        if (state !== expectedState)
          return {
            success: false,
            message: '수업이나 계정이 바뀌었습니다. 미리보기를 다시 열고 확인해 주세요.',
          };
        const source = state.savedSequences.find((sequence) => sequence.id === sourceId);
        if (!source)
          return {
            success: false,
            message: '저장한 수업을 찾을 수 없습니다. 목록에서 다시 선택해 주세요.',
          };

        const id = newId('seq-copy');
        const now = new Date().toISOString();
        const copy: SavedSequence = {
          ...structuredClone(source),
          id,
          title: `${source.title} (복사)`,
          createdAt: now,
          updatedAt: now,
          taughtCount: 0,
          lastTaughtAt: undefined,
        };
        set(
          edit(state, {
            savedSequences: [copy, ...state.savedSequences],
            draftCriteria: cloneCriteria(
              copy.criteriaSnapshot ??
                criteriaForSteps(state, copy.steps, copy.apparatus, copy.level, copy.targetMinutes),
            ),
            activeSequenceId: copy.id,
            activeTitle: copy.title,
            activeSubtitle: copy.subtitle,
            activeApparatus: copy.apparatus,
            activeLevel: copy.level,
            activeTargetMinutes: copy.targetMinutes,
            activeSteps: cloneSteps(copy.steps).map((step, index) => ({
              ...step,
              order: index + 1,
            })),
            activeTab: 'workbench',
            saveFeedback: '원본을 유지하고 사본을 열었습니다.',
          }),
        );
        return {
          success: true,
          sequenceId: copy.id,
          message: '원본을 유지하고 사본을 열었습니다.',
        };
      },
      duplicateSavedSequence: (sequenceId) => {
        const state = get();
        const source = state.savedSequences.find((sequence) => sequence.id === sequenceId);
        if (!source) return undefined;
        const id = newId('seq-copy');
        const now = new Date().toISOString();
        set({
          savedSequences: [
            {
              ...source,
              ...(source.recoveredDraftOrigin
                ? {
                    recoveredDraftOrigin: recoveredDraftOriginSchema.parse(
                      source.recoveredDraftOrigin,
                    ),
                  }
                : {}),
              id,
              title: `${source.title} (복사)`,
              steps: cloneSteps(source.steps),
              criteriaSnapshot: source.criteriaSnapshot
                ? cloneCriteria(source.criteriaSnapshot)
                : undefined,
              createdAt: now,
              updatedAt: now,
              taughtCount: 0,
              lastTaughtAt: undefined,
            },
            ...state.savedSequences,
          ],
          saveFeedback: '수업을 복사했습니다.',
        });
        return id;
      },
      deleteSavedSequence: (sequenceId) => {
        const { savedSequences, deletedSavedSequences } = get();
        const sequence = savedSequences.find((item) => item.id === sequenceId);
        if (!sequence) return { success: false, message: '저장한 수업을 찾을 수 없습니다.' };
        return commitSavedCollection(
          {
            savedSequences: savedSequences.filter((item) => item.id !== sequenceId),
            deletedSavedSequences: [
              { trashId: newId('trash'), deletedAt: new Date().toISOString(), sequence },
              ...deletedSavedSequences,
            ],
          },
          { success: true, message: '수업을 휴지통으로 옮겼습니다.' },
        );
      },
      restoreDeletedSequence: (trashId, asCopy = false) => {
        const { savedSequences, deletedSavedSequences } = get();
        const entry = deletedSavedSequences.find((item) => item.trashId === trashId);
        if (!entry) return { success: false, message: '휴지통에서 수업을 찾을 수 없습니다.' };
        const conflict = savedSequences.some((item) => item.id === entry.sequence.id);
        if (conflict && !asCopy)
          return { success: false, message: '같은 ID의 수업이 있어 사본으로 복구할 수 있습니다.' };
        const now = new Date().toISOString();
        const copyTitle = textSchema.safeParse(`${entry.sequence.title} (복구 사본)`);
        const restored = conflict
          ? {
              ...entry.sequence,
              id: newId('seq-copy'),
              title: copyTitle.success ? copyTitle.data : entry.sequence.title,
              createdAt: now,
              updatedAt: now,
              lastTaughtAt: undefined,
              taughtCount: 0,
            }
          : entry.sequence;
        return commitSavedCollection(
          {
            savedSequences: [restored, ...savedSequences],
            deletedSavedSequences: deletedSavedSequences.filter((item) => item.trashId !== trashId),
          },
          {
            success: true,
            sequenceId: restored.id,
            message: conflict
              ? '수업을 독립된 사본으로 복구했습니다.'
              : '저장한 수업으로 복구했습니다.',
          },
        );
      },
      purgeDeletedSequence: (trashId) => {
        const { deletedSavedSequences } = get();
        if (!deletedSavedSequences.some((entry) => entry.trashId === trashId))
          return { success: false, message: '휴지통에서 수업을 찾을 수 없습니다.' };
        return commitSavedCollection(
          {
            deletedSavedSequences: deletedSavedSequences.filter(
              (entry) => entry.trashId !== trashId,
            ),
          },
          { success: true, message: '휴지통에서 수업을 영구 삭제했습니다.' },
        );
      },
      loadHistoryIntoWorkbench: (logId) => {
        const state = get();
        const log = state.historyLogs.find((item) => item.id === logId);
        if (!log) return;
        const exerciseMap = new Map(state.exercises.map((exercise) => [exercise.id, exercise]));
        const reconstructedSteps =
          log.stepsSnapshot && log.stepsSnapshot.length > 0
            ? log.stepsSnapshot
            : reconstructStepsSnapshotFromHistoryLog(log);
        const resolvedStepsSnapshot =
          reconstructedSteps && reconstructedSteps.length > 0
            ? reconstructedSteps
            : log.stepsSnapshot;
        const exerciseIds = resolvedStepsSnapshot
          ? resolvedStepsSnapshot.filter((step) => !isRestStep(step)).map((step) => step.exerciseId)
          : log.exerciseIds;
        if (exerciseIds.some((id) => !exerciseMap.has(id))) {
          set({
            generationError:
              '이 기록에 사용한 동작 자료를 찾을 수 없습니다. 전체 백업에서 동작을 먼저 복원해 주세요.',
          });
          return;
        }
        const steps: SequenceStep[] =
          resolvedStepsSnapshot ??
          log.exerciseIds.map((exerciseId, index) => {
            const exercise = exerciseMap.get(exerciseId)!;
            return {
              stepId: newId('step-history'),
              order: index + 1,
              blockCategory: exercise.blockCategory,
              exerciseId,
              durationMin: exercise.defaultDurationMin,
              selectedLayer: 'standard',
            };
          });
        const copiedMinutes = getSequenceDurations(steps).totalSec / 60;
        const copiedCriteria = criteriaForSteps(
          state,
          steps,
          log.apparatus,
          log.level,
          copiedMinutes,
          log.criteriaSnapshot,
        );
        const families = getEquipmentFamilies(copiedCriteria.availableEquipment ?? []);
        copiedCriteria.apparatus = families.length > 1 ? 'mixed' : (families[0] ?? log.apparatus);
        copiedCriteria.targetGroupId = log.groupId;
        if (log.criteriaSnapshot?.targetGroupId !== log.groupId)
          delete copiedCriteria.instructorObservations;
        const checked = criteriaSchema.safeParse(copiedCriteria);
        if (!checked.success) {
          set({
            generationError:
              (copiedCriteria.restMinutes ?? 0) >= copiedCriteria.targetMinutes
                ? '기록의 휴식 합계가 지원하는 새 수업 목표 시간 이상입니다. 기록과 현재 초안은 그대로 보존했습니다.'
                : '이 기록을 유효한 수업 조건으로 복사할 수 없습니다. 기록과 현재 초안은 그대로 보존했습니다.',
          });
          return;
        }
        const criteria = checked.data;
        set(
          edit(state, {
            draftCriteria: cloneCriteria(criteria),
            lastCriteria: cloneCriteria(criteria),
            activeSequenceId: newId('seq-history'),
            activeTitle: `${log.sequenceTitle} (기록에서 복사)`,
            activeSubtitle: resolvedStepsSnapshot
              ? `${getTeachingHistoryDateSource(log).slice(0, 10)} 수업 구성 사본`
              : '동작별 시간 미기록 · 현재 기본값으로 복원',
            activeApparatus: criteria.apparatus,
            activeLevel: criteria.level,
            activeTargetGroupId: log.groupId,
            activeTargetMinutes: criteria.targetMinutes,
            activeSteps: cloneSteps(steps),
            activeTab: 'workbench',
            ...(copiedMinutes !== criteria.targetMinutes
              ? {
                  saveFeedback: `기록의 항목·시간은 그대로 복사했습니다. 새 수업 목표는 지원 범위인 ${criteria.targetMinutes}분으로 설정했습니다. 계획 시간이 목표와 다릅니다. 그대로 시작하거나 시간을 조정할 수 있어요.`,
                }
              : {}),
          }),
        );
      },
      addCustomExercise: (exercise) =>
        set((state) => ({ exercises: mergeById(state.exercises, [exercise]) })),
      addBatchExercisesFromClips: (newExercises, loadAsSequence = false, sequenceTitle) => {
        const state = get();
        const exercises = mergeById(state.exercises, newExercises);
        if (!loadAsSequence || !newExercises.length) {
          set({ exercises });
          return;
        }
        const steps: SequenceStep[] = newExercises.map((exercise, index) => ({
          stepId: newId('step-clip'),
          order: index + 1,
          blockCategory: exercise.blockCategory,
          exerciseId: exercise.id,
          durationMin: exercise.defaultDurationMin,
          selectedLayer: 'standard',
        }));
        const total = steps.reduce((sum, step) => sum + step.durationMin, 0);
        const now = new Date().toISOString();
        const apparatus: ApparatusType | 'mixed' =
          new Set(newExercises.map((exercise) => exercise.apparatus)).size > 1
            ? 'mixed'
            : newExercises[0].apparatus;
        const level = [...newExercises].sort((a, b) => Number(b.level) - Number(a.level))[0].level;
        const sequence: SavedSequence = {
          id: newId('seq-clip'),
          title: sequenceTitle || `영상 참고 수업 (${total}분)`,
          subtitle: '직접 입력한 타임스탬프 · 강사 검토용',
          apparatus,
          level,
          focusTags: ['영상 참고'],
          targetMinutes: total,
          steps,
          createdAt: now,
          updatedAt: now,
          taughtCount: 0,
        };
        set(
          edit(state, {
            exercises,
            savedSequences: [sequence, ...state.savedSequences],
            activeSequenceId: sequence.id,
            activeTitle: sequence.title,
            activeSubtitle: sequence.subtitle,
            activeApparatus: apparatus,
            activeLevel: level,
            activeTargetMinutes: total,
            activeSteps: cloneSteps(steps),
            activeTab: 'workbench',
          }),
        );
      },
      cycleExerciseFavoriteTag: (exerciseId) =>
        set((state) => {
          const tags: FavoriteTag[] = [
            'none',
            'signature',
            'member-love',
            'rehab-posture',
            'burn-sculpt',
          ];
          return {
            exercises: state.exercises.map((exercise) =>
              exercise.id === exerciseId
                ? {
                    ...exercise,
                    favoriteTag: tags[(tags.indexOf(exercise.favoriteTag) + 1) % tags.length],
                  }
                : exercise,
            ),
          };
        }),
      setExerciseFavoriteTag: (exerciseId, tag) =>
        set((state) => ({
          exercises: state.exercises.map((exercise) =>
            exercise.id === exerciseId ? { ...exercise, favoriteTag: tag } : exercise,
          ),
        })),
      logClassSession: (payload) =>
        set((state) => {
          const sequence = state.savedSequences.find((item) => item.id === payload.sequenceId);
          const group = state.classGroups.find((item) => item.id === payload.groupId);
          const isActive = payload.sequenceId === state.activeSequenceId;
          const steps = cloneSteps(
            payload.stepsSnapshot ??
              (isActive ? state.activeSteps : (sequence?.steps ?? state.activeSteps)),
          );
          const hasMovements = steps.some((step) => !isRestStep(step));
          const computedAnalytics: SessionChainTransitionAnalytics | undefined =
            payload.sessionAnalytics
              ? structuredClone(payload.sessionAnalytics)
              : hasMovements
                ? computeSessionChainAndTransitionAnalytics({
                    steps,
                    exercisesById: new Map(state.exercises.map((ex) => [ex.id, ex])),
                  })
                : undefined;
          const log: ClassHistoryLogWithSnapshot = {
            id: newId('log'),
            sequenceId: payload.sequenceId,
            sequenceTitle:
              payload.sequenceTitle ??
              (isActive ? state.activeTitle : (sequence?.title ?? state.activeTitle)),
            groupId: payload.groupId,
            groupName: group?.name ?? '개별 수업',
            taughtAt: payload.taughtAt,
            apparatus: isActive
              ? state.activeApparatus
              : (sequence?.apparatus ?? state.activeApparatus),
            level: isActive ? state.activeLevel : (sequence?.level ?? state.activeLevel),
            exerciseIds: steps.filter((step) => !isRestStep(step)).map((step) => step.exerciseId),
            rating: payload.rating,
            intensity: payload.intensity,
            instructorReflection: payload.instructorReflection,
            stepsSnapshot: steps,
            criteriaSnapshot: payload.criteriaSnapshot
              ? cloneCriteria(payload.criteriaSnapshot)
              : isActive
                ? activeCriteriaSnapshot(state)
                : sequence?.criteriaSnapshot
                  ? cloneCriteria(sequence.criteriaSnapshot)
                  : undefined,
            ...(payload.actualDurationSec !== undefined
              ? { actualDurationSec: payload.actualDurationSec }
              : {}),
            ...(payload.actualRestDurationSec !== undefined
              ? { actualRestDurationSec: payload.actualRestDurationSec }
              : {}),
            ...(payload.programSnapshot
              ? { programSnapshot: structuredClone(payload.programSnapshot) }
              : {}),
            ...(computedAnalytics ? { sessionAnalytics: computedAnalytics } : {}),
          };
          const checkedLog = historySchema.safeParse(log);
          if (!checkedLog.success)
            return {
              generationError:
                checkedLog.error.issues[0]?.message ??
                '수업 기록의 시간과 동작 정보를 확인해 주세요.',
            };
          return {
            historyLogs: [log, ...state.historyLogs],
            savedSequences: state.savedSequences.map((item) =>
              item.id === payload.sequenceId
                ? {
                    ...item,
                    taughtCount: item.taughtCount + 1,
                    lastTaughtAt: payload.taughtAt,
                  }
                : item,
            ),
            generationError: null,
            saveFeedback: '수업 기록을 이 브라우저에 저장했습니다.',
          };
        }),
      addClassGroup: (group) =>
        set((state) => ({
          classGroups: [...state.classGroups, { ...group, id: newId('group') }],
        })),
      updateClassGroup: (groupId, patch) => {
        const state = get();
        const group = state.classGroups.find((item) => item.id === groupId);
        if (!group) {
          const message = '수정할 수업 대상을 찾을 수 없습니다.';
          set({ generationError: message });
          return { success: false, message };
        }
        const parsed = groupProfilePatchSchema.safeParse(patch);
        if (!parsed.success) {
          const message = parsed.error.issues[0]?.message ?? '수업 대상 정보를 확인해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const changes = Object.fromEntries(
          Object.entries(parsed.data).filter(([, value]) => value !== undefined),
        );
        if (!Object.keys(changes).length) {
          const message = '수정할 대상 정보를 입력해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const message = `${changes.name ?? group.name} 대상 정보를 저장했습니다. 이전 수업 기록의 별칭은 유지했습니다.`;
        set({
          classGroups: state.classGroups.map((item) =>
            item.id === groupId ? { ...item, ...changes } : item,
          ),
          generationError: null,
          saveFeedback: message,
        });
        return { success: true, message: lastStorageError ?? message };
      },
      saveCurrentConditionsToGroup: (groupId) => {
        const state = get();
        const group = state.classGroups.find((item) => item.id === groupId);
        if (!group) {
          const message = '조건을 저장할 수업 대상을 찾을 수 없습니다.';
          set({ generationError: message });
          return { success: false, message };
        }
        try {
          const conditions = captureGroupPlanningConditions(
            state.draftCriteria ?? state.lastCriteria ?? activeCriteria(state),
            state,
          );
          const planningPreferences = groupPlanningPreferencesSchema.parse({
            ...group.planningPreferences,
            conditions,
          });
          const message = `${group.name} 대상에 현재 조건을 저장했습니다. 개인 관찰과 다른 대상의 ID는 복사하지 않았습니다.`;
          set({
            classGroups: state.classGroups.map((item) =>
              item.id === groupId ? { ...item, planningPreferences } : item,
            ),
            generationError: null,
            saveFeedback: message,
          });
          return { success: true, message: lastStorageError ?? message };
        } catch (error) {
          const message = errorMessage(error);
          set({ generationError: message });
          return { success: false, message };
        }
      },
      applyGroupPlanningConditions: (groupId) => {
        const state = get();
        const group = state.classGroups.find((item) => item.id === groupId);
        if (!group) {
          const message = '조건을 적용할 수업 대상을 찾을 수 없습니다.';
          set({ generationError: message });
          return { success: false, message };
        }
        try {
          const criteria = cloneCriteria(applyGroupPlanningConditionsToDraft(group, state));
          delete criteria.instructorObservations;
          const message = `${group.name}의 저장 조건을 초안 조건에 적용했습니다. 현재 시퀀스와 이전 생성 조건은 유지했습니다.`;
          set({
            draftCriteria: criteria,
            activeTargetGroupId: group.id,
            generationError: null,
            saveFeedback: message,
          });
          return { success: true, message };
        } catch (error) {
          const message = errorMessage(error);
          set({ generationError: message });
          return { success: false, message };
        }
      },
      applyGroupDefaultLevel: (groupId) => {
        const state = get();
        const group = state.classGroups.find((item) => item.id === groupId);
        if (!group || !levelSchema.safeParse(group.defaultLevel).success) {
          const message = '적용할 수업 대상의 기본 난이도를 확인해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const parsed = criteriaSchema.safeParse({
          ...(state.draftCriteria ?? state.lastCriteria ?? activeCriteria(state)),
          level: group.defaultLevel,
          targetGroupId: groupId,
        });
        if (!parsed.success) {
          const message = '수업 시간과 기구 등 현재 조건을 확인한 뒤 기본 난이도를 적용해 주세요.';
          set({ generationError: message });
          return { success: false, message };
        }
        const message = `${group.name}의 기본 난이도 Lv ${group.defaultLevel}을 조건에 적용했습니다. 현재 시퀀스는 유지했습니다.`;
        set({
          draftCriteria: cloneCriteria(parsed.data),
          activeTargetGroupId: groupId,
          generationError: null,
          saveFeedback: message,
        });
        return { success: true, message };
      },
      reuseGroupRecentCriteria: (groupId) => {
        const state = get();
        const group = state.classGroups.find((item) => item.id === groupId);
        if (!group) {
          const message = '조건을 불러올 수업 대상을 찾을 수 없습니다.';
          set({ generationError: message });
          return { success: false, message };
        }
        const candidates = state.historyLogs
          .filter(
            (log) =>
              log.groupId === groupId &&
              !sampleHistoryIds.has(log.id) &&
              Number.isFinite(Date.parse(log.taughtAt)),
          )
          .map((log) => ({
            log,
            parsed: criteriaSchema.safeParse(log.criteriaSnapshot),
          }))
          .filter((candidate) => candidate.parsed.success)
          .sort((a, b) => compareTeachingHistoryDates(a.log, b.log));
        const latest = candidates[0];
        if (!latest || !latest.parsed.success) {
          const message = `${group.name} 대상의 재사용할 수업 조건 기록이 없습니다. 이 대상의 조건을 직접 설정해 주세요.`;
          set({ generationError: message });
          return { success: false, message };
        }
        const criteria = cloneCriteria({
          ...latest.parsed.data,
          targetGroupId: groupId,
        });
        try {
          const checked = resolveCriteria(criteria, state);
          if (!checked.availableEquipment?.length)
            throw new Error(
              '기록에 사용할 기구가 지정되어 있지 않습니다. 수업 조건을 직접 확인해 주세요.',
            );
          if (
            criteria.apparatus !== 'mixed' &&
            !getEquipmentFamilies(checked.availableEquipment).includes(criteria.apparatus)
          )
            throw new Error(
              '기록의 기구 조건이 서로 맞지 않습니다. 수업 조건을 직접 확인해 주세요.',
            );
        } catch (error) {
          const message = `${errorMessage(error)} 현재 조건과 시퀀스는 유지했습니다.`;
          set({ generationError: message });
          return { success: false, message };
        }
        const message = `${group.name}의 ${getTeachingHistoryDateSource(latest.log).slice(0, 10)} 수업 조건을 불러왔습니다. 현재 시퀀스는 유지했습니다.`;
        set({
          draftCriteria: criteria,
          activeTargetGroupId: groupId,
          generationError: null,
          saveFeedback: message,
        });
        return { success: true, message };
      },
      saveConditionTemplate: (name) => {
        const state = get();
        const trimmed = name.trim();
        if (!trimmed) {
          set({ generationError: '조건 이름을 입력해 주세요.' });
          return;
        }
        const criteria = state.draftCriteria ?? state.lastCriteria ?? activeCriteria(state);
        if (!criteriaSchema.safeParse(criteria).success) {
          set({ generationError: '유효한 수업 조건을 먼저 입력해 주세요.' });
          return;
        }
        set({
          conditionTemplates: [
            {
              id: newId('template'),
              name: trimmed,
              criteria: cloneCriteria(criteria),
              createdAt: new Date().toISOString(),
            },
            ...state.conditionTemplates,
          ],
          saveFeedback: '수업 조건을 저장했습니다.',
        });
      },
      applyConditionTemplate: (id) => {
        const state = get();
        const template = state.conditionTemplates.find((item) => item.id === id);
        if (!template) return;
        set({
          draftCriteria: cloneCriteria(template.criteria),
          lastCriteria: cloneCriteria(template.criteria),
          generationError: null,
          saveFeedback: `${template.name} 조건을 불러왔습니다.`,
        });
      },
      exportBackup: () => {
        const state = get();
        const extraReusableBlocks = getReusableBlocksForBackup();
        const extraHumanDrafts = getHumanDraftsForBackup();
        return JSON.stringify(
          {
            format: 'pilates-flow-atelier',
            version: 3,
            exportedAt: new Date().toISOString(),
            data: {
              exercises: state.exercises,
              savedSequences: state.savedSequences,
              classGroups: state.classGroups,
              historyLogs: state.historyLogs,
              ...(extraHumanDrafts.length > 0 ? { humanMovementDrafts: extraHumanDrafts } : {}),
              ...(extraReusableBlocks.length > 0 ? { reusableBlocks: extraReusableBlocks } : {}),
              conditionTemplates: state.conditionTemplates,
              instructorSchedule: state.instructorSchedule,
              instructorStudyState: state.instructorStudyState,
              datedSequencePlanning: state.datedSequencePlanning,
              lastCriteria: state.lastCriteria,
              draftCriteria: state.draftCriteria,
              activeDraft: draftForBackup(state),
              ownedApparatus: state.ownedApparatus,
              ownedEquipment: state.ownedEquipment,
              ownedProps: state.ownedProps,
            },
          },
          null,
          2,
        );
      },
      restoreBackup: (raw, options) => {
        const disk = getRecoveryStorageStatus(options?.expectedStorageFingerprint);
        if (!disk.ok) return { success: false, message: disk.message };
        const before = get();
        const extraReusableBlocks = getReusableBlocksForBackup();
        const extraHumanDrafts = getHumanDraftsForBackup();
        const beforeWithBlocks = {
          ...before,
          ...(extraHumanDrafts.length > 0 ? { humanMovementDrafts: extraHumanDrafts } : {}),
          ...(extraReusableBlocks.length > 0 ? { reusableBlocks: extraReusableBlocks } : {}),
        };
        const inspection = inspectBackupRecovery(raw, beforeWithBlocks, options);
        // Failure and no-op results stay local to the caller; even a feedback-only set persists.
        if (!inspection.success) return { success: false, message: inspection.message };
        if (!inspection.summary.changed)
          return {
            success: true,
            message: inspection.message,
            added: inspection.added,
            unchanged: true,
          };
        // Recheck after planning, immediately before the only changed commit.
        const finalDisk = getRecoveryStorageStatus(disk.fingerprint);
        if (!finalDisk.ok) return { success: false, message: finalDisk.message };
        const {
          reusableBlocks: restoredReusableBlocks,
          humanMovementDrafts: restoredHumanDrafts,
          ...nextStoreFields
        } = inspection.next;
        set({ ...nextStoreFields, saveFeedback: inspection.message, generationError: null });
        const postDisk = getRecoveryStorageStatus();
        if (!postDisk.ok) {
          const message = lastStorageError ?? postDisk.message;
          lastStorageError = before.persistenceError;
          suppressRecoveryRevertWrite = true;
          try {
            set(before, true);
          } finally {
            suppressRecoveryRevertWrite = false;
          }
          recoveryStorageGuard.clearFailedWriteIfUnchanged(finalDisk.fingerprint);
          return { success: false, message };
        }
        if (restoredReusableBlocks !== undefined || restoredHumanDrafts !== undefined) {
          applyRestoredReusableBlocksAndDrafts({
            reusableBlocks: restoredReusableBlocks,
            humanMovementDrafts: restoredHumanDrafts,
          });
        }
        return {
          success: true,
          message: lastStorageError
            ? `${inspection.message} ${lastStorageError}`
            : inspection.message,
          added: inspection.added,
          unchanged: false,
        };
      },
      resetDemoData: () =>
        set((state) =>
          edit(state, {
            exercises: INITIAL_EXERCISES,
            savedSequences: sampleSequences(),
            deletedSavedSequences: [],
            classGroups: INITIAL_CLASS_GROUPS,
            historyLogs: [],
            conditionTemplates: [],
            lastCriteria: null,
            draftCriteria: null,
            activeScheduleContext: undefined,
            activeSequenceId: defaultSequence.id,
            activeTitle: defaultSequence.title,
            activeSubtitle: defaultSequence.subtitle,
            activeApparatus: defaultSequence.apparatus,
            activeLevel: defaultSequence.level,
            activeTargetMinutes: defaultSequence.targetMinutes,
            activeSteps: cloneSteps(defaultSequence.steps),
          }),
        ),
    }),
    {
      name: RECOVERY_STORAGE_KEY,
      version: 3,
      storage: browserStorage,
      migrate: (persisted) => persisted as PilatesStudioState,
      partialize: (state) => ({
        ...(state.deletedSavedSequences.length
          ? { deletedSavedSequences: state.deletedSavedSequences }
          : {}),
        exercises: state.exercises,
        savedSequences: state.savedSequences,
        classGroups: state.classGroups,
        historyLogs: state.historyLogs,
        conditionTemplates: state.conditionTemplates,
        instructorSchedule: state.instructorSchedule,
        instructorStudyState: state.instructorStudyState,
        datedSequencePlanning: state.datedSequencePlanning,
        activeTab: state.activeTab,
        themeMode: state.themeMode,
        reformerBrand: state.reformerBrand,
        ownedApparatus: state.ownedApparatus,
        ownedEquipment: state.ownedEquipment,
        ownedProps: state.ownedProps,
        exerciseBrowseScope: state.exerciseBrowseScope,
        mobilePreviewMode: state.mobilePreviewMode,
        ...createSequenceSnapshot(state),
      }),
      merge: (persisted, current) => {
        if (!persisted || typeof persisted !== 'object') return current;
        const raw = persisted as Record<string, unknown>;
        const settings = settingsSchema.safeParse(raw);
        const next = { ...current, ...(settings.success ? settings.data : {}) };
        // Old or malformed preferences default to the user's current inventory.
        next.exerciseBrowseScope = raw.exerciseBrowseScope === 'all' ? 'all' : 'owned';
        next.activeScheduleContext = matchingTeachingScheduleContext(
          raw.activeScheduleContext,
          next.activeSequenceId,
        );
        const equipment = z.array(equipmentSchema).safeParse(raw.ownedEquipment);
        const oldApparatus = z.array(apparatusSchema).safeParse(raw.ownedApparatus);
        if (equipment.success) next.ownedEquipment = [...new Set(equipment.data)];
        else if (oldApparatus.success) next.ownedEquipment = [...new Set(oldApparatus.data)];
        next.ownedApparatus = getEquipmentFamilies(next.ownedEquipment);
        const props = z.array(propSchema).safeParse(raw.ownedProps);
        const oldCriteria = criteriaSchema.safeParse(raw.lastCriteria);
        if (props.success)
          next.ownedProps = [...new Set(props.data.filter((prop) => prop !== 'none'))];
        else if (oldCriteria.success)
          next.ownedProps = [
            ...new Set(oldCriteria.data.preferredProps.filter((prop) => prop !== 'none')),
          ];
        const exercises = z.array(exerciseSchema).safeParse(raw.exercises);
        if (exercises.success) {
          next.exercises = mergeById<PilatesExercise>(
            refreshCatalogGuidance(exercises.data).map(refreshCatalogVideoReference),
            INITIAL_EXERCISES,
          );
        }
        const sequences = z.array(sequenceSchema).safeParse(raw.savedSequences);
        if (sequences.success) next.savedSequences = sequences.data;
        const trash = savedSequenceTrashSchema.safeParse(raw.deletedSavedSequences ?? []);
        if (trash.success) next.deletedSavedSequences = trash.data;
        const groups = z.array(groupSchema).safeParse(raw.classGroups);
        if (groups.success)
          next.classGroups = preserveCurrentGroupPlanningPreferences(
            current.classGroups,
            groups.data,
          );
        else if (raw.classGroups !== undefined)
          next.generationError =
            '저장된 대상 프로필의 형식을 읽을 수 없어 현재 대상 정보를 유지했습니다. 전체 JSON 백업을 보관해 주세요.';
        const history = z.array(historySchema).safeParse(raw.historyLogs);
        if (history.success) next.historyLogs = history.data;
        if (raw.datedSequencePlanning !== undefined) {
          const planning = datedSequencePlanningSchema.safeParse(raw.datedSequencePlanning);
          if (planning.success) {
            try {
              const merged = mergeDatedSequencePlanning(
                current.datedSequencePlanning ?? createEmptyDatedSequencePlanning(),
                planning.data,
              );
              next.datedSequencePlanning = merged.planning;
              if (merged.conflicts)
                next.generationError =
                  '같은 회차의 날짜별 계획은 현재 로컬 스냅샷을 유지해 복원했습니다.';
            } catch (error) {
              next.generationError = errorMessage(error);
            }
          } else
            next.generationError =
              '저장된 날짜별 계획 형식을 읽을 수 없어 현재 스냅샷을 유지했습니다. 전체 JSON 백업을 보관해 주세요.';
        }
        if (raw.instructorStudyState !== undefined) {
          const study = instructorStudyStateSchema.safeParse(raw.instructorStudyState);
          if (study.success) {
            const merged = mergeInstructorStudyState(current.instructorStudyState, study.data);
            next.instructorStudyState = merged.state;
            if (merged.conflicts)
              next.generationError = '개인 학습 상태는 현재 로컬 설정을 유지해 복원했습니다.';
          } else
            next.generationError =
              '저장된 개인 학습 상태의 형식이 올바르지 않아 현재 설정을 유지했습니다. 전체 JSON 백업을 보관해 주세요.';
        }
        if (raw.instructorSchedule !== undefined) {
          const schedule = instructorScheduleSchema.safeParse(raw.instructorSchedule);
          if (schedule.success) {
            try {
              const merged = mergeSchedule(current.instructorSchedule, schedule.data);
              next.instructorSchedule = merged.schedule;
              if (merged.conflicts)
                next.generationError =
                  '같은 ID의 일정은 현재 로컬 내용을 유지해 복원했습니다. 백업과 일정 내용을 확인해 주세요.';
            } catch (error) {
              next.generationError = errorMessage(error);
            }
          } else {
            next.generationError =
              '저장된 일정 형식을 읽을 수 없어 현재 일정을 유지했습니다. 전체 JSON 백업을 보관하고 일정 내용을 확인해 주세요.';
          }
        }
        return next;
      },
    },
  ),
);

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', (event: StorageEvent) => {
    if (event.key !== RECOVERY_STORAGE_KEY && !(event.key === null && event.storageArea === localStorage)) return;
    if (event.key !== null && event.oldValue === event.newValue) return;
    // A passive event reports the conflict without a persisted Zustand mutation.
    detectSequenceSaveConflict();
  });
}
