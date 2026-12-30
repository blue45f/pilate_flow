import {
  resolveOccurrencePrepInfo,
  type OccurrencePrepInfo,
} from '../features/classJourney/lessonPreparation';
import { takeStudioScheduleTarget } from '../features/classJourney/studioScheduleTarget';
import { CalendarFileButton } from '../features/classJourney/CalendarFileButton';
import { endAfter, durationLabel } from '../features/classJourney/lessonTime';
import { getSequenceDurations, isRestStep } from '../utils/sequenceEngine';
import { useLocalMinute } from '../features/classJourney/useLocalMinute';
import { DayTimeline } from '../features/classJourney/DayTimeline';
import { MovementWorkspaceCover } from './EditorialApparatusCard';
import { ClassMotionArtwork } from './ClassMotionArtwork';
import { useManagedTimeouts } from '../hooks/useManagedTimeouts';
import { useManagedRaf } from '../hooks/useManagedRaf';
import { EquipmentChoice } from './EquipmentChoice';
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  MapPin,
  Orbit,
  Plus,
} from 'lucide-react';
import {
  EQUIPMENT_OPTIONS,
  getEquipmentFamilies,
  getExerciseAvailability,
  isEquipmentId,
  PROP_OPTIONS,
} from '../data/equipmentCatalog';
import { INITIAL_HISTORY_LOGS } from '../data/pilatesCatalog';
import { isImeComposing } from '../utils/imeGuard';
import { useShallow } from 'zustand/react/shallow';
import { getLastStorageError, usePilatesStore } from '../store/usePilatesStore';
import { useWorkspaceBrowseState } from '../hooks/useWorkspaceBrowseState';
import { isScheduleDate } from '../schemas/instructorScheduleSchema';
import type {
  InstructorLocation,
  InstructorScheduledClass,
  InstructorScheduleData,
  InstructorScheduleException,
  InstructorScheduleOccurrence,
} from '../types/instructorSchedule';
import {
  addScheduleDays,
  expandInstructorSchedule,
  findInstructorScheduleConflicts,
  formatScheduleDate,
  formatScheduleTime,
  localScheduleDate,
  scheduleDateObject,
  scheduleDateRange,
  scheduleMinutes,
  scheduleWeekStart,
  SCHEDULE_WEEKDAYS,
} from '../utils/instructorSchedule';
import { LightDismissDialog } from './LightDismissDialog';
import { DatedSequencePlanningDialog } from './DatedSequencePlanningDialog';
import { getDatedPlanSourceFingerprint } from '../utils/datedSequencePlanning';
import { lessonContext } from '../features/classJourney/lessonContext';
import { groupComposition } from '../features/classJourney/weeklyGroup';
import type { SavedSequence, SequenceStep } from '../types/pilates';
import {
  buildCompensatingFiftyMinuteDraftForGroupTrend,
  buildSavedSequenceFromCompensatingGroupDraft,
} from '../utils/fourWeekProgressionEngine';
import { verifySequenceAiSafetyAndFidelity } from '../utils/aiSequenceSafetyVerifier';
import { PfBadge } from '../design-system';
import { SpringVisualPills } from './SpringVisualPills';
import { AiSmartScheduleGeneratorCard } from './AiSmartScheduleGeneratorCard';
import '../styles/schedule.css';
import './InstructorScheduleView.css';
import './FlowSchedule.css';
import { ScheduleChangeScopePanel, type ScheduleChangeScope } from './ScheduleChangeScopePanel';
import { resolveClassCardVisualMeta } from '../utils/memberBookingBridge';
import { formatBrandSpringEquivalent } from '../utils/brandSpringConverter';
import { analyzeHistoryLogsForNextClass } from '../utils/historyAdaptiveBridge';
import {
  buildWeeklyScheduledGroupChainReportEntries,
  publishScheduleCarryoverWorkbenchRelay,
  recommendSavedSequencesForFourWeekGroupTrend,
  resolveScheduledGroupChainCarryoverBadge,
  type WeeklyGroupRecommendedSequenceCandidate,
  type WeeklyScheduledGroupChainReportEntry,
  type WeeklyScheduledGroupOccurrenceSlot,
} from '../utils/sessionChainTransitionAnalytics';
import { prefetchSequenceLeadMeshesOffThread } from '../utils/atelierGlbViewportGeometry';
import { copyTextToClipboardSafe } from '../utils/groupSessionSummaryNote';
import {
  buildCoreBalance5MinMatPoint,
  buildCoreBalance5MinMatPointFromRatios,
  formatInstructor5MinMatClosingBriefKo,
} from '../utils/memberHomeCareRecap';
import { buildStudioCareBriefing } from '../utils/studioCarePlaybookEngine';
import { ScheduleWeeklyGroupDetailPanel } from './ScheduleWeeklyGroupDetailPanel';
import { StudioCarePlaybookPanel } from './StudioCarePlaybookPanel';

const LazySequenceGlbRehearsalDialog = lazy(() =>
  import('./SequenceGlbRehearsalDialog').then((m) => ({
    default: m.SequenceGlbRehearsalDialog,
  })),
);

type MoveDraft = {
  classId: string;
  originalDate: string;
  date: string;
  startTime: string;
  endTime: string;
  locationId: string;
  reason: string;
};
type PrepFilterMode = 'all' | 'needs-prep';
const sampleHistoryIds = new Set(INITIAL_HISTORY_LOGS.map((log) => log.id));
type ScheduleBrowseState = {
  selectedDate: string;
  mode: 'day' | 'week';
  prepFilter: PrepFilterMode;
};
const parseScheduleBrowseState = (
  value: unknown,
  defaults: ScheduleBrowseState,
): ScheduleBrowseState => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaults;
  const saved = value as Partial<ScheduleBrowseState>;
  return {
    selectedDate:
      typeof saved.selectedDate === 'string' && isScheduleDate(saved.selectedDate)
        ? saved.selectedDate
        : defaults.selectedDate,
    mode: saved.mode === 'day' || saved.mode === 'week' ? saved.mode : defaults.mode,
    prepFilter:
      saved.prepFilter === 'all' || saved.prepFilter === 'needs-prep'
        ? saved.prepFilter
        : defaults.prepFilter,
  };
};
const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const newLocation = (): InstructorLocation => ({
  id: '',
  alias: '',
  equipmentIds: [],
  propIds: [],
  notes: '',
});
const newClass = (date: string, locationId = ''): InstructorScheduledClass => ({
  id: '',
  title: '',
  participantAlias: '',
  locationId,
  startDate: date,
  startTime: '09:00',
  endTime: '09:50',
  recurrence: 'once',
  weekdays: [],
  notes: '',
});
const exceptionLabel = (item: InstructorScheduleException) =>
  item.kind === 'closed'
    ? `${formatScheduleDate(item.date)} 휴무`
    : `${formatScheduleDate(item.originalDate)} ${item.kind === 'cancel' ? '취소' : `→ ${formatScheduleDate(item.date)} 변경`}`;

export const InstructorScheduleView: React.FC<{ today?: string }> = ({
  today = localScheduleDate(),
}) => {
  const [now] = useLocalMinute();
  const todayMinute = today === localScheduleDate(now) ? now.getHours() * 60 + now.getMinutes() : 0;
  const { scheduleTimeout } = useManagedTimeouts();
  const prefersReduced = useReducedMotion();
  const {
    instructorSchedule: data,
    setInstructorSchedule,
    savedSequences,
    classGroups,
    historyLogs,
    reformerBrand,
    exercises,
    ownedEquipment,
    ownedProps,
    loadSequenceIntoWorkbench,
    loadHistoryIntoWorkbench,
    startBlankSequence,
    applyPresetDraft,
    setActiveTargetGroupId,
    setActiveTab,
    generationError,
    persistenceError,
    datedSequencePlanning,
    assignSequenceToOccurrence,
    setDatedSequencePlanState,
    previewDatedSequencePlanWeekCopy,
    copyDatedSequencePlanWeek,
    loadDatedSequencePlanAsDraft,
    replaceDatedSequencePlanSnapshot,
  } = usePilatesStore(
    useShallow((s) => ({
      instructorSchedule: s.instructorSchedule,
      setInstructorSchedule: s.setInstructorSchedule,
      savedSequences: s.savedSequences,
      classGroups: s.classGroups,
      historyLogs: s.historyLogs,
      reformerBrand: s.reformerBrand,
      exercises: s.exercises,
      ownedEquipment: s.ownedEquipment,
      ownedProps: s.ownedProps,
      loadSequenceIntoWorkbench: s.loadSequenceIntoWorkbench,
      loadHistoryIntoWorkbench: s.loadHistoryIntoWorkbench,
      startBlankSequence: s.startBlankSequence,
      applyPresetDraft: s.applyPresetDraft,
      setActiveTargetGroupId: s.setActiveTargetGroupId,
      setActiveTab: s.setActiveTab,
      generationError: s.generationError,
      persistenceError: s.persistenceError,
      datedSequencePlanning: s.datedSequencePlanning,
      assignSequenceToOccurrence: s.assignSequenceToOccurrence,
      setDatedSequencePlanState: s.setDatedSequencePlanState,
      previewDatedSequencePlanWeekCopy: s.previewDatedSequencePlanWeekCopy,
      copyDatedSequencePlanWeek: s.copyDatedSequencePlanWeek,
      loadDatedSequencePlanAsDraft: s.loadDatedSequencePlanAsDraft,
      replaceDatedSequencePlanSnapshot: s.replaceDatedSequencePlanSnapshot,
    })),
  );
  const exercisesById = useMemo(
    () => new Map(exercises.map((exercise) => [exercise.id, exercise])),
    [exercises],
  );
  const { scheduleRaf } = useManagedRaf();
  const browseDefaults = useMemo<ScheduleBrowseState>(
    () => ({
      selectedDate: today,
      mode: 'day',
      prepFilter: 'all',
    }),
    [today],
  );
  const [browse, setBrowse] = useWorkspaceBrowseState(
    'schedule',
    browseDefaults,
    parseScheduleBrowseState,
  );
  const { selectedDate, mode, prepFilter } = browse;
  const setSelectedDate = (date: string) =>
    setBrowse((previous) => ({ ...previous, selectedDate: date }));
  const setMode = (nextMode: 'day' | 'week') =>
    setBrowse((previous) => ({ ...previous, mode: nextMode }));
  const setPrepFilter = (nextFilter: PrepFilterMode) =>
    setBrowse((previous) => ({ ...previous, prepFilter: nextFilter }));
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [classDraft, setClassDraft] = useState<InstructorScheduledClass | null>(null);
  const [locationsOpen, setLocationsOpen] = useState(false);
  const [locationForClassDate, setLocationForClassDate] = useState<string | null>(null);
  const [locationDraft, setLocationDraft] = useState(newLocation);
  const [moveDraft, setMoveDraft] = useState<MoveDraft | null>(null);
  const [closedDraft, setClosedDraft] = useState<{
    date: string;
    locationId: string;
    reason: string;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState('');
  const [scheduleRehearsalTarget, setScheduleRehearsalTarget] = useState<{
    sequenceTitle: string;
    sequenceSubtitle?: string;
    steps: readonly SequenceStep[];
    targetMinutes: number;
    onStartStage?: () => void;
  } | null>(null);
  const [planningTarget, setPlanningTarget] = useState<{
    date: string;
    mode?: 'day' | 'week' | 'month';
    occurrence?: Pick<InstructorScheduleOccurrence, 'classId' | 'originalDate'>;
  } | null>(null);
  const [changeTarget, setChangeTarget] = useState<{
    row: InstructorScheduleOccurrence;
    classFingerprint: string;
    selectionId: number;
  } | null>(null);
  const changeHeadingRef = useRef<HTMLHeadingElement>(null);
  const changeTriggerRef = useRef<HTMLButtonElement | null>(null);
  const changeSelectionRef = useRef(0);
  const currentChangeClass = changeTarget
    ? data.classes.find((item) => item.id === changeTarget.row.classId)
    : undefined;
  const currentChangeRow = changeTarget
    ? expandInstructorSchedule(data, changeTarget.row.date, changeTarget.row.date).find(
        (item) => item.id === changeTarget.row.id,
      )
    : undefined;
  const changeTargetStale =
    !!changeTarget &&
    (JSON.stringify(currentChangeClass) !== changeTarget.classFingerprint ||
      JSON.stringify(currentChangeRow) !== JSON.stringify(changeTarget.row));
  const weekStripRef = useRef<HTMLDivElement>(null);
  const pendingStripFocus = useRef(false);
  useEffect(() => {
    const strip = weekStripRef.current;
    const selected = strip?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!strip || !selected) return;
    if (pendingStripFocus.current) {
      pendingStripFocus.current = false;
      selected.focus({ preventScroll: true });
    }
    const bounds = strip.getBoundingClientRect();
    const target = selected.getBoundingClientRect();
    if (target.right > bounds.right) strip.scrollLeft += target.right - bounds.right;
    else if (target.left < bounds.left) strip.scrollLeft -= bounds.left - target.left;
  }, [selectedDate]);
  const selectedDayHeadingRef = useRef<HTMLHeadingElement>(null);
  const pendingDayFocus = useRef(false);
  useEffect(() => {
    if (pendingDayFocus.current && mode === 'day' && !planningTarget) {
      pendingDayFocus.current = false;
      selectedDayHeadingRef.current?.focus();
    }
  }, [selectedDate, mode, planningTarget]);
  const classFormRef = useRef<HTMLFormElement | null>(null);
  const locationFormRef = useRef<HTMLFormElement | null>(null);
  const moveFormRef = useRef<HTMLFormElement | null>(null);
  const closedFormRef = useRef<HTMLFormElement | null>(null);
  const unsavedClassDraftRef = useRef<InstructorScheduledClass | null>(null);
  const unsavedLocationDraftRef = useRef<InstructorLocation | null>(null);
  const unsavedClosedDraftRef = useRef<{
    date: string;
    locationId: string;
    reason: string;
  } | null>(null);
  const closedDraftDirtyRef = useRef(false);
  const [classStep, setClassStep] = useState<1 | 2 | 3>(1);
  const classStep1Ref = useRef<HTMLLabelElement | null>(null);
  const classStep2Ref = useRef<HTMLLabelElement | null>(null);
  const classStep3Ref = useRef<HTMLLabelElement | null>(null);
  const navigateClassStep = (next: 1 | 2 | 3) => {
    setClassStep(next);
    const target =
      next === 1
        ? classStep1Ref.current
        : next === 2
          ? classStep2Ref.current
          : classStep3Ref.current;
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? 'instant' : 'smooth',
        block: 'nearest',
      });
    }
    const focusable = target?.querySelector<HTMLElement>('input, select, textarea');
    focusable?.focus({ preventScroll: true });
  };
  const closeNative = (form: HTMLFormElement | null) => {
    const dialog = form?.closest<HTMLDialogElement>('dialog');
    if (dialog?.open) dialog.close();
  };
  const closeClass = (clearSavedDraft = false) => {
    if (clearSavedDraft) {
      unsavedClassDraftRef.current = null;
      setClassStep(1);
    } else if (classDraft && !classDraft.id) {
      unsavedClassDraftRef.current = {
        ...classDraft,
        weekdays: [...classDraft.weekdays],
      };
    }
    closeNative(classFormRef.current);
    setClassDraft(null);
  };
  const openLocations = () => {
    setFormError('');
    setConfirmDelete('');
    const savedLocation = unsavedLocationDraftRef.current;
    if (
      savedLocation &&
      !savedLocation.id &&
      (savedLocation.alias.trim() ||
        savedLocation.notes.trim() ||
        savedLocation.equipmentIds.length > 0 ||
        savedLocation.propIds.length > 0)
    ) {
      setLocationDraft({
        ...savedLocation,
        equipmentIds: [...savedLocation.equipmentIds],
        propIds: [...savedLocation.propIds],
      });
    } else {
      setLocationDraft(newLocation());
    }
    setLocationsOpen(true);
  };
  const closeLocations = (clearSavedDraft = false) => {
    if (clearSavedDraft) {
      unsavedLocationDraftRef.current = null;
    } else if (
      !locationDraft.id &&
      (locationDraft.alias.trim() ||
        locationDraft.notes.trim() ||
        locationDraft.equipmentIds.length > 0 ||
        locationDraft.propIds.length > 0)
    ) {
      unsavedLocationDraftRef.current = {
        ...locationDraft,
        equipmentIds: [...locationDraft.equipmentIds],
        propIds: [...locationDraft.propIds],
      };
    }
    setLocationForClassDate(null);
    closeNative(locationFormRef.current);
    setLocationsOpen(false);
  };
  const closeMove = () => {
    closeNative(moveFormRef.current);
    setMoveDraft(null);
  };
  const openClosed = (defaultDate = selectedDate) => {
    savingScheduleRef.current = false;
    setFormError('');
    const savedClosed = unsavedClosedDraftRef.current;
    if (savedClosed) {
      setClosedDraft({
        date: savedClosed.date || defaultDate,
        locationId: savedClosed.locationId,
        reason: savedClosed.reason,
      });
      return;
    }
    closedDraftDirtyRef.current = false;
    setClosedDraft({
      date: defaultDate,
      locationId: '',
      reason: '',
    });
  };
  const closeClosed = (clearSavedDraft = false) => {
    if (clearSavedDraft) {
      unsavedClosedDraftRef.current = null;
      closedDraftDirtyRef.current = false;
    } else if (
      closedDraft &&
      (closedDraftDirtyRef.current ||
        closedDraft.reason.trim() !== '' ||
        closedDraft.locationId !== '' ||
        closedDraft.date !== selectedDate)
    ) {
      unsavedClosedDraftRef.current = { ...closedDraft };
    }
    closeNative(closedFormRef.current);
    setClosedDraft(null);
  };

  const [highlightedRowId, setHighlightedRowId] = useState<string | null>(null);
  const [copiedScheduleHomeCareRowId, setCopiedScheduleHomeCareRowId] = useState<string | null>(
    null,
  );
  const [scheduleHomeCareFallbackText, setScheduleHomeCareFallbackText] = useState<string | null>(
    null,
  );
  const occurrenceCardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const copyScheduledRow5MinHomeCareBrief = async (params: {
    readonly rowId: string;
    readonly classTitleKo: string;
    readonly sequenceTitleKo?: string;
    readonly hasPlan: boolean;
    readonly dateLabelKo: string;
    readonly point: ReturnType<typeof buildCoreBalance5MinMatPoint>;
  }) => {
    const point = params.point;
    const headlineTitleKo =
      params.sequenceTitleKo &&
      params.sequenceTitleKo.trim() &&
      params.sequenceTitleKo.trim() !== params.classTitleKo.trim()
        ? `${params.classTitleKo} · ${params.sequenceTitleKo}`
        : params.classTitleKo;
    const text = formatInstructor5MinMatClosingBriefKo({
      sequenceTitleKo: headlineTitleKo,
      dateLabelKo: params.dateLabelKo,
      point,
      showComposition: params.hasPlan,
    });
    const ok = await copyTextToClipboardSafe(text);
    setCopiedScheduleHomeCareRowId(ok ? params.rowId : null);
    setScheduleHomeCareFallbackText(ok ? null : text);
    setMessage(
      ok
        ? `'${params.classTitleKo}' 수업 후 5분 매트 복습 안내를 복사했어요.`
        : `'${params.classTitleKo}' 복습 안내를 아래에서 선택해 복사하세요.`,
    );
  };
  const setModeWithReset = (nextMode: 'day' | 'week') => {
    setMode(nextMode);
    setPrepFilter('all');
    setHighlightedRowId(null);
    setCopiedScheduleHomeCareRowId(null);
    setScheduleHomeCareFallbackText(null);
  };
  const start = mode === 'week' ? scheduleWeekStart(selectedDate) : selectedDate;
  const rawEnd = mode === 'week' ? addScheduleDays(start, 6) : start;
  const end = rawEnd > '2199-12-31' ? '2199-12-31' : rawEnd;
  const selectDate = (date: string) => {
    if (isScheduleDate(date)) {
      setSelectedDate(date);
      setPrepFilter('all');
      setHighlightedRowId(null);
      setCopiedScheduleHomeCareRowId(null);
      setScheduleHomeCareFallbackText(null);
    } else setMessage('일정 날짜는 1900년부터 2199년까지 선택해 주세요.');
  };
  const previousDate = addScheduleDays(selectedDate, mode === 'day' ? -1 : -7);
  const nextDate = addScheduleDays(selectedDate, mode === 'day' ? 1 : 7);
  const dates = useMemo(() => scheduleDateRange(start, end), [start, end]);
  const stripStart = scheduleWeekStart(selectedDate);
  const stripEnd =
    addScheduleDays(stripStart, 6) > '2199-12-31' ? '2199-12-31' : addScheduleDays(stripStart, 6);
  const stripDates = useMemo(() => scheduleDateRange(stripStart, stripEnd), [stripStart, stripEnd]);
  const stripRows = useMemo(
    () => expandInstructorSchedule(data, stripStart, stripEnd),
    [data, stripStart, stripEnd],
  );
  const stripConflicts = useMemo(() => findInstructorScheduleConflicts(stripRows), [stripRows]);
  const stripConflictRowIds = useMemo(() => {
    const ids = new Set<string>();
    for (const item of stripConflicts) {
      ids.add(item.leftId);
      ids.add(item.rightId);
    }
    return ids;
  }, [stripConflicts]);
  const selectStripDate = (date: string) => {
    selectDate(date);
    setMode('day');
  };
  const handleStripKey = (event: React.KeyboardEvent<HTMLButtonElement>, date: string) => {
    const target =
      event.key === 'ArrowRight'
        ? addScheduleDays(date, 1)
        : event.key === 'ArrowLeft'
          ? addScheduleDays(date, -1)
          : event.key === 'Home'
            ? stripStart
            : event.key === 'End'
              ? stripEnd
              : null;
    if (!target) return;
    event.preventDefault();
    if (isScheduleDate(target) && target !== selectedDate) {
      pendingStripFocus.current = true;
      selectStripDate(target);
    }
  };
  const rows = useMemo(() => expandInstructorSchedule(data, start, end), [data, start, end]);
  const conflicts = useMemo(() => findInstructorScheduleConflicts(rows), [rows]);
  const conflictRowIds = useMemo(() => {
    const ids = new Set<string>();
    for (const item of conflicts) {
      ids.add(item.leftId);
      ids.add(item.rightId);
    }
    return ids;
  }, [conflicts]);
  const assignments = useMemo(
    () => datedSequencePlanning?.assignments ?? [],
    [datedSequencePlanning],
  );
  const weeklyReportRef = useRef<HTMLDetailsElement>(null);
  const [selectedWeeklyGroupKey, setSelectedWeeklyGroupKey] = useState<string | null>(null);
  const weeklyGroupReportEntries = useMemo(
    () =>
      buildWeeklyScheduledGroupChainReportEntries({
        occurrences: stripRows.map((row) => {
          const {
            datedAssignment: matchedAssign,
            datedContextMatches,
            activeSequence: activePlan,
          } = lessonContext(row, assignments, savedSequences);
          return {
            id: row.id,
            classId: row.classId,
            date: row.date,
            originalDate: row.originalDate,
            startTime: row.startTime,
            endTime: row.endTime,
            title: row.title,
            participantAlias: row.participantAlias,
            linkSavedSequenceId:
              matchedAssign && !datedContextMatches ? undefined : row.linkSavedSequenceId,
            datedSequenceId: datedContextMatches ? matchedAssign?.sequenceSnapshot.id : undefined,
            assignedSequenceTitle: activePlan?.title,
            assignedSteps: activePlan?.steps,
            status: row.status,
          };
        }),
        classGroups,
        historyLogs,
        exercisesById,
        sampleHistoryIds,
        anchorDate: stripEnd,
      }),
    [stripRows, assignments, savedSequences, classGroups, historyLogs, exercisesById, stripEnd],
  );
  const weeklyGroupEntryByRowId = useMemo(() => {
    const map = new Map<string, WeeklyScheduledGroupChainReportEntry>();
    for (const entry of weeklyGroupReportEntries) {
      for (const occId of entry.occurrenceIds) {
        map.set(occId, entry);
      }
    }
    return map;
  }, [weeklyGroupReportEntries]);
  const weeklyGroupRecommendationsByKey = useMemo(() => {
    const map = new Map<string, readonly WeeklyGroupRecommendedSequenceCandidate[]>();
    for (const entry of weeklyGroupReportEntries) {
      const recs = recommendSavedSequencesForFourWeekGroupTrend({
        trend: entry.trend,
        savedSequences,
        exercisesById,
        maxResults: 3,
      });
      if (recs.length > 0) {
        map.set(entry.groupKey, recs);
      }
    }
    return map;
  }, [weeklyGroupReportEntries, savedSequences, exercisesById]);
  const prepByRowId = useMemo(() => {
    const map = new Map<string, OccurrencePrepInfo>();
    for (const row of rows) {
      map.set(
        row.id,
        resolveOccurrencePrepInfo({
          row,
          schedule: data,
          assignments,
          savedSequences,
          exercises,
          hasTimeConflict: conflictRowIds.has(row.id),
        }),
      );
    }
    return map;
  }, [rows, data, assignments, savedSequences, exercises, conflictRowIds]);
  const stripNeedsPrepByDate = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of stripRows) {
      if (row.status !== 'scheduled') continue;
      const info = resolveOccurrencePrepInfo({
        row,
        schedule: data,
        assignments,
        savedSequences,
        exercises,
        hasTimeConflict: stripConflictRowIds.has(row.id),
      });
      if (info.needsPrep) {
        counts.set(row.date, (counts.get(row.date) ?? 0) + 1);
      }
    }
    return counts;
  }, [stripRows, data, assignments, savedSequences, exercises, stripConflictRowIds]);
  const scheduledRows = useMemo(() => rows.filter((row) => row.status === 'scheduled'), [rows]);
  const needsPrepRows = useMemo(
    () => scheduledRows.filter((row) => prepByRowId.get(row.id)?.needsPrep),
    [scheduledRows, prepByRowId],
  );
  const readyScheduledCount = scheduledRows.length - needsPrepRows.length;
  const firstNeedsPrepRow =
    needsPrepRows.find(
      (row) =>
        row.date > today || (row.date === today && scheduleMinutes(row.endTime) > todayMinute),
    ) ??
    needsPrepRows[0] ??
    null;
  const jumpToOccurrence = React.useCallback((id: string) => {
    setHighlightedRowId(id);
    const card = occurrenceCardRefs.current.get(id);
    if (!card) return;
    if (typeof card.scrollIntoView === 'function') {
      card.scrollIntoView({
        behavior: prefersReducedMotion() ? 'instant' : 'smooth',
        block: 'nearest',
      });
    }
    const primaryAction = card.querySelector<HTMLButtonElement>(
      '[data-prep-primary-action="true"]',
    );
    (primaryAction ?? card.querySelector<HTMLButtonElement>('button'))?.focus({
      preventScroll: true,
    });
  }, []);
  const [studioTarget, setStudioTarget] = useState<ReturnType<typeof takeStudioScheduleTarget>>();
  useEffect(() => {
    scheduleRaf(() => {
      const target = takeStudioScheduleTarget();
      if (!target) return;
      setBrowse({ selectedDate: target.date, mode: 'day', prepFilter: 'all' });
      setStudioTarget(target);
    });
  }, [scheduleRaf, setBrowse]);
  useEffect(() => {
    if (!studioTarget || (mode === 'day' && selectedDate !== studioTarget.date)) return;
    // The day list can commit later than the first animation frame after a lazy navigation.
    scheduleRaf(() => {
      if (occurrenceCardRefs.current.has(studioTarget.id)) jumpToOccurrence(studioTarget.id);
      else setMessage('수업 일정이 바뀌었어요. 선택한 날짜를 다시 확인하세요.');
      setStudioTarget(undefined);
    });
  }, [jumpToOccurrence, mode, scheduleRaf, selectedDate, studioTarget]);
  const locationName = (id: string) =>
    data.locations.find((item) => item.id === id)?.alias ?? '장소 미상';
  const commit = (next: InstructorScheduleData, success: string) => {
    const result = setInstructorSchedule(next);
    const storageErr = result.success ? getLastStorageError() : null;
    setMessage(result.success ? (storageErr ?? success) : result.message);
    setFormError(result.success ? '' : result.message);
    return result.success;
  };
  const removeException = (id: string) =>
    commit(
      { ...data, exceptions: data.exceptions.filter((item) => item.id !== id) },
      '원래 일정으로 되돌렸어요.',
    );
  const savingScheduleRef = useRef(false);
  const openClass = (date = selectedDate, createdLocationId?: string) => {
    if (!createdLocationId && !data.locations.length) {
      setLocationForClassDate(date);
      openLocations();
      return;
    }
    const locationId =
      createdLocationId ?? (data.locations.length === 1 ? data.locations[0].id : '');
    savingScheduleRef.current = false;
    setConfirmDelete('');
    setFormError('');
    const savedDraft = unsavedClassDraftRef.current;
    if (
      savedDraft &&
      !savedDraft.id &&
      (savedDraft.title.trim() || savedDraft.participantAlias.trim() || savedDraft.notes.trim())
    ) {
      setClassDraft({
        ...savedDraft,
        startDate: date || savedDraft.startDate,
        locationId: createdLocationId ?? (savedDraft.locationId || locationId),
        weekdays: [...savedDraft.weekdays],
      });
      return;
    }
    setClassStep(1);
    setClassDraft(newClass(date, locationId));
  };
  const editClass = (item: InstructorScheduledClass) => {
    savingScheduleRef.current = false;
    setConfirmDelete('');
    setFormError('');
    setClassStep(1);
    setClassDraft({ ...item, weekdays: [...item.weekdays] });
  };
  const restoreChangeFocus = () => {
    if (changeTriggerRef.current?.isConnected) changeTriggerRef.current.focus();
    else selectedDayHeadingRef.current?.focus();
  };
  const closeChangeScope = () => {
    setChangeTarget(null);
    scheduleRaf(restoreChangeFocus);
  };
  const openChangeScope = (
    row: InstructorScheduleOccurrence,
    base: InstructorScheduledClass,
    trigger: HTMLButtonElement,
  ) => {
    changeTriggerRef.current = trigger;
    setChangeTarget({
      row: structuredClone(row),
      classFingerprint: JSON.stringify(base),
      selectionId: ++changeSelectionRef.current,
    });
    scheduleRaf(() => {
      changeHeadingRef.current?.focus({ preventScroll: true });
      const panel = changeHeadingRef.current?.closest('aside');
      panel?.scrollIntoView?.({
        block:
          panel.getBoundingClientRect().height > window.innerHeight - 104 ? 'start' : 'nearest',
        behavior: 'instant',
      });
    });
  };
  const continueChangeScope = (scope: ScheduleChangeScope) => {
    if (!changeTarget || changeTargetStale || !currentChangeClass || !currentChangeRow) return;
    const target = changeTarget;
    setChangeTarget(null);
    scheduleRaf(() => {
      restoreChangeFocus();
      const latest = usePilatesStore.getState().instructorSchedule;
      const base = latest.classes.find((item) => item.id === target.row.classId);
      const row = expandInstructorSchedule(latest, target.row.date, target.row.date).find(
        (item) => item.id === target.row.id,
      );
      if (
        !base ||
        !row ||
        JSON.stringify(base) !== target.classFingerprint ||
        JSON.stringify(row) !== JSON.stringify(target.row)
      ) {
        setMessage('일정이 바뀌었습니다. 변경하려는 회차를 다시 선택해 주세요.');
        return;
      }
      if (scope === 'series') editClass(base);
      else {
        savingScheduleRef.current = false;
        setFormError('');
        setMoveDraft({
          classId: row.classId,
          originalDate: row.originalDate,
          date: row.date,
          startTime: row.startTime,
          endTime: row.endTime,
          locationId: row.locationId,
          reason: '',
        });
      }
    });
  };
  const saveClass = (event: React.FormEvent) => {
    event.preventDefault();
    if (!classDraft || savingScheduleRef.current) return;
    savingScheduleRef.current = true;
    let saved = false;
    try {
      const item = {
        ...classDraft,
        id: classDraft.id || crypto.randomUUID(),
        ...(classDraft.recurrence === 'once' ? { weekdays: [], untilDate: undefined } : {}),
      };
      saved = commit(
        {
          ...data,
          classes: [...data.classes.filter((value) => value.id !== item.id), item],
        },
        '수업 일정을 저장했어요.',
      );
      if (saved) {
        selectDate(item.startDate);
        closeClass(true);
      }
    } finally {
      if (saved) {
        scheduleTimeout(() => {
          savingScheduleRef.current = false;
        }, 0);
      } else {
        savingScheduleRef.current = false;
      }
    }
  };
  const saveLocation = (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedAlias = locationDraft.alias.trim().toLowerCase().replace(/\s+/g, ' ');
    if (
      !locationDraft.id &&
      normalizedAlias &&
      data.locations.some(
        (loc) => loc.alias.trim().toLowerCase().replace(/\s+/g, ' ') === normalizedAlias,
      )
    ) {
      const duplicateError = '이미 등록된 장소 별칭입니다. 기존 장소를 선택해 수정해 주세요.';
      setFormError(duplicateError);
      setMessage(duplicateError);
      return;
    }
    const item = {
      ...locationDraft,
      id: locationDraft.id || crypto.randomUUID(),
    };
    if (
      commit(
        {
          ...data,
          locations: [...data.locations.filter((value) => value.id !== item.id), item],
        },
        '장소와 준비물을 저장했어요.',
      )
    ) {
      unsavedLocationDraftRef.current = null;
      setLocationDraft(newLocation());
      if (locationForClassDate) {
        closeLocations(true);
        openClass(locationForClassDate, item.id);
      }
    }
  };
  const cancelOccurrence = (row: InstructorScheduleOccurrence) => {
    const exception: InstructorScheduleException = {
      id: crypto.randomUUID(),
      kind: 'cancel',
      classId: row.classId,
      originalDate: row.originalDate,
      reason: '직접 취소',
    };
    commit(
      {
        ...data,
        exceptions: [
          ...data.exceptions.filter(
            (item) =>
              item.kind === 'closed' ||
              item.classId !== row.classId ||
              item.originalDate !== row.originalDate,
          ),
          exception,
        ],
      },
      '이번 수업만 취소했어요. 다음 일정은 그대로예요.',
    );
  };
  const saveMove = (event: React.FormEvent) => {
    event.preventDefault();
    if (!moveDraft || savingScheduleRef.current) return;
    savingScheduleRef.current = true;
    let saved = false;
    try {
      const exception: InstructorScheduleException = {
        ...moveDraft,
        id: crypto.randomUUID(),
        kind: 'reschedule',
      };
      saved = commit(
        {
          ...data,
          exceptions: [
            ...data.exceptions.filter(
              (item) =>
                item.kind === 'closed' ||
                item.classId !== moveDraft.classId ||
                item.originalDate !== moveDraft.originalDate,
            ),
            exception,
          ],
        },
        '이번 수업의 일정을 변경했어요.',
      );
      if (saved) {
        selectDate(moveDraft.date);
        closeMove();
      }
    } finally {
      if (saved) {
        scheduleTimeout(() => {
          savingScheduleRef.current = false;
        }, 0);
      } else {
        savingScheduleRef.current = false;
      }
    }
  };
  const saveClosed = (event: React.FormEvent) => {
    event.preventDefault();
    if (!closedDraft || savingScheduleRef.current) return;
    savingScheduleRef.current = true;
    let saved = false;
    try {
      const exception: InstructorScheduleException = {
        id: crypto.randomUUID(),
        kind: 'closed',
        date: closedDraft.date,
        reason: closedDraft.reason,
        ...(closedDraft.locationId ? { locationId: closedDraft.locationId } : {}),
      };
      saved = commit(
        { ...data, exceptions: [...data.exceptions, exception] },
        '휴무를 등록했어요. 이날은 시간이 겹쳐도 알리지 않아요.',
      );
      if (saved) {
        selectDate(closedDraft.date);
        closeClosed(true);
      }
    } finally {
      if (saved) {
        scheduleTimeout(() => {
          savingScheduleRef.current = false;
        }, 0);
      } else {
        savingScheduleRef.current = false;
      }
    }
  };
  const connectedClass = classDraft?.linkSavedSequenceId
    ? savedSequences.find((item) => item.id === classDraft.linkSavedSequenceId)
    : undefined;
  const plannedTime = connectedClass ? getSequenceDurations(connectedClass.steps) : null;
  const matchingEnd =
    classDraft && plannedTime
      ? endAfter(classDraft.startTime, Math.ceil(plannedTime.totalSec / 60))
      : null;
  const renderTimeFields = (
    draft: { startTime: string; endTime: string },
    onChange: (patch: { startTime?: string; endTime?: string }) => void,
  ) => (
    <div className="schedule-form-grid class-time-inputs">
      <label>
        시작 시각
        <input
          type="time"
          aria-label="시작 시각"
          required
          value={draft.startTime}
          onChange={(e) => onChange({ startTime: e.target.value })}
        />
      </label>
      <label>
        종료 시각
        <input
          type="time"
          aria-label="종료 시각"
          required
          value={draft.endTime}
          onChange={(e) => onChange({ endTime: e.target.value })}
        />
      </label>
    </div>
  );

  const nextWindowEnd =
    addScheduleDays(today, 42) > '2199-12-31' ? '2199-12-31' : addScheduleDays(today, 42);
  const upcomingRows = useMemo(
    () =>
      expandInstructorSchedule(data, today, nextWindowEnd).filter(
        (row) => row.status === 'scheduled',
      ),
    [data, today, nextWindowEnd],
  );
  const nextScheduledRow = upcomingRows.find(
    (row) => row.date > today || scheduleMinutes(row.endTime) > todayMinute,
  );
  const todayRows = upcomingRows.filter((row) => row.date === today);
  const linkedTodayCount = todayRows.filter((row) =>
    Boolean(
      (row.linkSavedSequenceId &&
        savedSequences.some((sequence) => sequence.id === row.linkSavedSequenceId)) ||
      assignments.some(
        (assignment) =>
          assignment.classId === row.classId &&
          assignment.originalDate === row.originalDate &&
          assignment.occurrenceSnapshot.date === row.date,
      ),
    ),
  ).length;
  const upcomingConflicts = useMemo(
    () => findInstructorScheduleConflicts(upcomingRows),
    [upcomingRows],
  );
  const studioCareBriefing = useMemo(
    () =>
      buildStudioCareBriefing({
        selectedDate,
        occurrences: scheduledRows,
        schedule: data,
        classGroups,
        historyLogs,
        savedSequences,
        datedAssignments: assignments,
      }),
    [selectedDate, scheduledRows, data, classGroups, historyLogs, savedSequences, assignments],
  );
  const nextPrepInfo = nextScheduledRow
    ? resolveOccurrencePrepInfo({
        row: nextScheduledRow,
        schedule: data,
        assignments,
        savedSequences,
        exercises,
        hasTimeConflict: upcomingConflicts.some(
          (conflict) =>
            conflict.leftId === nextScheduledRow.id || conflict.rightId === nextScheduledRow.id,
        ),
      })
    : null;

  function makeGroupDraft(
    entry: WeeklyScheduledGroupChainReportEntry,
    slot?: WeeklyScheduledGroupOccurrenceSlot,
  ) {
    const stats = groupComposition(entry);
    if (!stats?.target) return null;
    const firstSlot =
      slot ??
      entry.occurrences.find(
        (item) =>
          item.date > today ||
          (item.date === today && scheduleMinutes(item.startTime) > todayMinute),
      ) ??
      entry.occurrences[0];
    const locationId = stripRows.find((row) => row.id === firstSlot?.id)?.locationId;
    const location = data.locations.find((place) => place.id === locationId);
    const group = classGroups.find((item) => item.id === entry.matchedGroupId);
    if (!location) return null;
    const usable = exercises.filter(
      (exercise) =>
        getExerciseAvailability(exercise, location.equipmentIds, location.propIds).possible,
    );
    const preferredApparatus = getEquipmentFamilies(location.equipmentIds).find((family) =>
      usable.some(
        (exercise) => exercise.apparatus === family && exercise.blockCategory === 'warmup',
      ),
    );
    if (!preferredApparatus) return null;
    const draft = buildCompensatingFiftyMinuteDraftForGroupTrend({
      exercises: usable.filter((exercise) => exercise.apparatus === preferredApparatus),
      groupLabelKo: entry.groupLabelKo,
      trend: entry.trend,
      preferredApparatus,
      baseLevel: group?.defaultLevel ?? '1.0',
      targetMinutes: 50,
    });
    if (
      !draft ||
      exercisesById.get(draft.steps[0]?.exerciseId ?? '')?.blockCategory !== 'warmup' ||
      draft.steps.some((step) => !isRestStep(step) && !exercisesById.has(step.exerciseId)) ||
      !verifySequenceAiSafetyAndFidelity(draft.steps, exercisesById).gates.every(
        (gate) => gate.passed,
      )
    )
      return null;
    const generated = {
      ...draft,
      title: `${entry.groupLabelKo} · ${stats.next} 중심 50분 초안`,
      subtitle: `예상 앞뒤 동작 비율 ${draft.chainAnalytics.anteriorRatioPct}:${draft.chainAnalytics.posteriorRatioPct}`,
    };
    return { generated, stats, firstSlot, group };
  }

  function assignGroupPlan(
    plan: SavedSequence,
    slots: readonly WeeklyScheduledGroupOccurrenceSlot[],
  ) {
    const fingerprint = getDatedPlanSourceFingerprint(plan);
    let count = 0,
      prepared = 0,
      same = 0,
      failed = 0;
    let firstUpdated: string | undefined;
    for (const slot of slots) {
      const assignment = usePilatesStore
        .getState()
        .datedSequencePlanning?.assignments.find(
          (item) => item.classId === slot.classId && item.originalDate === slot.originalDate,
        );
      if (assignment?.state === 'prepared') {
        prepared++;
        continue;
      }
      const row = stripRows.find((item) => item.id === slot.id);
      if (
        !row ||
        row.status !== 'scheduled' ||
        (assignment && !lessonContext(row, [assignment], []).datedContextMatches)
      ) {
        failed++;
        continue;
      }
      if (assignment?.sequenceSnapshot.id === plan.id) {
        same++;
        continue;
      }
      const result = assignment
        ? replaceDatedSequencePlanSnapshot({
            assignmentId: assignment.id,
            sequenceId: plan.id,
            expectedUpdatedAt: assignment.updatedAt,
            expectedOccurrenceSnapshot: assignment.occurrenceSnapshot,
            expectedSourceFingerprint: fingerprint,
          })
        : assignSequenceToOccurrence({
            sequenceId: plan.id,
            classId: slot.classId,
            originalDate: slot.originalDate,
            state: 'draft',
          });
      if (!result.success) failed++;
      else {
        count++;
        firstUpdated ??= slot.id;
      }
    }
    if (firstUpdated) setHighlightedRowId(firstUpdated);
    const summary = [
      `남은 ${slots.length}회 중 ${count}회에 연결했어요.`,
      prepared && `준비 완료 ${prepared}회 유지`,
      same && `이미 연결된 수업 ${same}회`,
      failed && `다시 확인할 수업 ${failed}회`,
    ]
      .filter(Boolean)
      .join(' ');
    return { assignedCount: count, summary };
  }

  function showOccurrence(target: { id: string; date: string }) {
    if (mode === 'day' && target.date !== selectedDate) selectDate(target.date);
    setPrepFilter('all');
    setStudioTarget({ id: target.id, date: target.date });
  }

  return (
    <section
      className="instructor-schedule flow-schedule"
      aria-label="수업 일정"
      style={{ minWidth: 0, paddingBottom: '24px' }}
    >
      <MovementWorkspaceCover
        apparatus="reformer"
        title="수업 일정"
        description="시간표와 수업 준비"
      >
        <button type="button" className="cover-primary-action" onClick={() => openClass()}>
          <Plus size={16} strokeWidth={1.5} /> 수업 추가
        </button>
        <details
          className="flow-schedule-manage"
          onBlur={(event) => {
            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
              event.currentTarget.open = false;
            }
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || !event.currentTarget.open) return;
            event.preventDefault();
            event.stopPropagation();
            event.currentTarget.open = false;
            event.currentTarget.querySelector('summary')?.focus();
          }}
        >
          <summary>
            일정 관리 <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
          </summary>
          <div className="flow-schedule-manage-menu">
            <button type="button" className="btn-secondary" onClick={() => openLocations()}>
              장소 관리
            </button>
            <button type="button" className="btn-secondary" onClick={() => openClosed()}>
              휴무 등록
            </button>
            <CalendarFileButton
              key={`${start}-${end}`}
              source={{ kind: 'instructor', rows: scheduledRows }}
              className="btn-secondary"
              label={mode === 'day' ? '하루 일정 저장' : '주간 일정 저장'}
            />
          </div>
        </details>
      </MovementWorkspaceCover>
      <div className="flow-schedule-overview">
        <section
          className="flow-schedule-next"
          aria-label="다가오는 수업"
          data-testid="schedule-next-class"
          data-phase={data.locations.length ? (nextScheduledRow ? 'upcoming' : 'empty') : 'setup'}
          data-pf-reveal=""
          data-pf-tilt=""
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          <span className="flow-schedule-next-label">
            {!data.locations.length ? (
              <>
                <MapPin size={16} strokeWidth={1.5} aria-hidden="true" /> 수업 장소
              </>
            ) : (
              <>
                <CalendarDays size={16} strokeWidth={1.5} aria-hidden="true" />
                {nextScheduledRow?.date === today &&
                scheduleMinutes(nextScheduledRow.startTime) <= todayMinute
                  ? '진행 중'
                  : '다음 수업'}
              </>
            )}
          </span>
          {!data.locations.length ? (
            <>
              <h2>수업할 장소를 먼저 등록해 주세요</h2>
              <div className="flow-schedule-next-actions">
                <button type="button" className="btn-primary" onClick={openLocations}>
                  첫 장소 등록 <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </>
          ) : nextScheduledRow ? (
            <>
              <h2>
                {formatScheduleTime(nextScheduledRow.startTime)} · {nextScheduledRow.title}
              </h2>
              <p>
                {formatScheduleDate(nextScheduledRow.date)} ·{' '}
                {locationName(nextScheduledRow.locationId)}
                {nextScheduledRow.participantAlias ? ` · ${nextScheduledRow.participantAlias}` : ''}
              </p>
              <div className="flow-schedule-next-actions">
                <span
                  className={`flow-schedule-next-status is-${nextPrepInfo?.status ?? 'unlinked'}`}
                >
                  {nextPrepInfo?.label ?? '계획 준비 필요'}
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    setPlanningTarget({
                      date: nextScheduledRow.date,
                      occurrence: {
                        classId: nextScheduledRow.classId,
                        originalDate: nextScheduledRow.originalDate,
                      },
                    })
                  }
                >
                  이 수업 준비하기 <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <>
              <h2>6주 안에 예정된 수업이 없어요</h2>
            </>
          )}
        </section>
        <div
          className="schedule-today-glance-strip flow-schedule-today"
          data-testid="schedule-today-glance-strip"
          hidden={todayRows.length === 0}
          role="region"
          aria-label="오늘 수업 준비 요약"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          <strong>오늘 예정 수업 {todayRows.length}건</strong>
          <span>수업안 연결 {linkedTodayCount}건</span>
        </div>
      </div>
      {message && (
        <p
          className="status schedule-feedback"
          role="status"
          data-testid="schedule-feedback-banner"
        >
          {message}
        </p>
      )}
      {scheduleHomeCareFallbackText && (
        <textarea
          readOnly
          rows={5}
          data-testid="schedule-homecare-copy-preview"
          aria-label="수업 후 5분 매트 코어 밸런스 복습 안내문 미리보기"
          value={scheduleHomeCareFallbackText}
          style={{
            width: '100%',
            margin: '0 0 12px',
            padding: '8px 10px',
            borderRadius: '10px',
            border: '1px solid rgba(30, 70, 54, 0.22)',
            background: '#FAF8F3',
            color: '#1C1B18',
            fontSize: '0.78rem',
            lineHeight: 1.45,
            resize: 'vertical',
          }}
        />
      )}
      {generationError?.includes('일정') && (
        <p className="schedule-warning" role="alert">
          {generationError}
        </p>
      )}
      <div className="flow-schedule-agenda">
        <div className="schedule-toolbar">
          <div
            className="schedule-view-toggle"
            role="group"
            aria-label="일정 보기"
            onKeyDown={(event) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
              event.preventDefault();
              const buttons = Array.from(
                event.currentTarget.querySelectorAll<HTMLButtonElement>('button'),
              );
              if (buttons.length === 0) return;
              const activeIndex = buttons.indexOf(
                (buttons.includes(event.target as HTMLButtonElement)
                  ? event.target
                  : document.activeElement) as HTMLButtonElement,
              );
              const currentIndex = activeIndex !== -1 ? activeIndex : mode === 'day' ? 0 : 1;
              const nextIndex =
                event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? buttons.length - 1
                    : event.key === 'ArrowRight'
                      ? (currentIndex + 1) % buttons.length
                      : (currentIndex - 1 + buttons.length) % buttons.length;
              setModeWithReset(nextIndex === 0 ? 'day' : 'week');
              buttons[nextIndex]?.focus();
            }}
          >
            <button
              type="button"
              aria-pressed={mode === 'day'}
              onClick={() => setModeWithReset('day')}
            >
              {mode === 'day' && (
                <motion.span
                  layoutId={prefersReduced ? undefined : 'pf-schedule-mode-pill'}
                  className="pf-seg-pill"
                  aria-hidden="true"
                  transition={
                    prefersReduced ? { duration: 0 } : { type: 'spring', duration: 0.24, bounce: 0 }
                  }
                />
              )}
              <span>일간 보기</span>
            </button>
            <button
              type="button"
              aria-pressed={mode === 'week'}
              onClick={() => setModeWithReset('week')}
            >
              {mode === 'week' && (
                <motion.span
                  layoutId={prefersReduced ? undefined : 'pf-schedule-mode-pill'}
                  className="pf-seg-pill"
                  aria-hidden="true"
                  transition={
                    prefersReduced ? { duration: 0 } : { type: 'spring', duration: 0.24, bounce: 0 }
                  }
                />
              )}
              <span>주간 보기</span>
            </button>
          </div>
          <div className="schedule-date-nav" style={{ fontVariantNumeric: 'tabular-nums' }}>
            <button
              type="button"
              className="icon-button"
              aria-label="이전 기간"
              title={mode === 'day' ? '이전 날짜' : '이전 주'}
              disabled={!isScheduleDate(previousDate)}
              onClick={() => selectDate(previousDate)}
            >
              <ChevronLeft size={16} strokeWidth={1.5} />
            </button>
            <label>
              <input
                type="date"
                aria-label="기준 날짜"
                min="1900-01-01"
                max="2199-12-31"
                value={selectedDate}
                style={{ fontVariantNumeric: 'tabular-nums' }}
                onChange={(e) => {
                  if (e.target.value) selectDate(e.target.value);
                }}
              />
            </label>
            <button
              type="button"
              className="icon-button"
              aria-label="다음 기간"
              title={mode === 'day' ? '다음 날짜' : '다음 주'}
              disabled={!isScheduleDate(nextDate)}
              onClick={() => selectDate(nextDate)}
            >
              <ChevronRight size={16} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                selectDate(today);
                setMode('day');
              }}
            >
              오늘로
            </button>
          </div>
        </div>
        <div className="schedule-week-selector">
          <div
            className="schedule-week-strip"
            role="group"
            aria-label="한 주 날짜 선택"
            ref={weekStripRef}
            style={{ gap: '8px', padding: '4px 0 8px', fontVariantNumeric: 'tabular-nums' }}
          >
            {stripDates.map((date) => {
              const count = stripRows.filter(
                (row) => row.date === date && row.status === 'scheduled',
              ).length;
              const needsPrepOnDate = stripNeedsPrepByDate.get(date) ?? 0;
              return (
                <button
                  type="button"
                  key={date}
                  aria-label={`${formatScheduleDate(date)} 예정 ${count}회`}
                  aria-pressed={date === selectedDate}
                  aria-current={date === today ? 'date' : undefined}
                  tabIndex={date === selectedDate ? 0 : -1}
                  data-prep-day-state={
                    count === 0 ? 'empty' : needsPrepOnDate > 0 ? 'needs-prep' : 'ready'
                  }
                  style={{
                    minHeight: '64px',
                    padding: '8px 4px',
                    gap: '4px',
                    borderRadius: '8px',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                  onClick={() => selectStripDate(date)}
                  onKeyDown={(event) => handleStripKey(event, date)}
                >
                  <span className="schedule-weekday" aria-hidden="true">
                    {SCHEDULE_WEEKDAYS[scheduleDateObject(date).getDay()]}
                  </span>
                  <strong aria-hidden="true">{Number(date.slice(8, 10))}</strong>
                  <span className="schedule-week-count" aria-hidden="true">
                    {count ? `${count}회` : '—'}
                    {count > 0 && (
                      <span
                        className={`schedule-week-prep-dot schedule-week-prep-dot-${needsPrepOnDate > 0 ? 'needs-prep' : 'ready'}`}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <p
          className="schedule-summary"
          hidden={mode === 'day' && !conflicts.length}
          aria-live="polite"
          aria-atomic="true"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          <span className="schedule-summary-period">
            {mode === 'day' ? '선택한 날' : '선택한 주'}
          </span>
          {formatScheduleDate(start)}
          {end !== start ? ` – ${formatScheduleDate(end)}` : ''} · 예정 {scheduledRows.length}회
          {conflicts.length > 0 && <strong role="status"> · 시간 겹침 {conflicts.length}건</strong>}
        </p>
        {mode === 'day' && prepFilter === 'all' && (
          <DayTimeline
            rows={scheduledRows}
            conflicts={conflictRowIds}
            highlighted={highlightedRowId}
            isReady={(row) => prepByRowId.get(row.id)?.needsPrep === false}
            onSelect={jumpToOccurrence}
          />
        )}
        {scheduledRows.length > 0 && (
          <details
            className="schedule-prep-bar"
            data-testid="schedule-prep-bar"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            <summary className="schedule-prep-counts">
              <strong>수업 준비 현황</strong>
              <span>
                준비 완료 {readyScheduledCount}회 · 준비 필요 {needsPrepRows.length}회
              </span>
              <span className="pf-schedule-readiness-meter" aria-hidden="true">
                <span
                  className="pf-schedule-readiness-meter__fill"
                  style={{
                    transform: `scaleX(${Math.min(1, Math.max(0, readyScheduledCount / Math.max(1, scheduledRows.length))).toFixed(3)})`,
                  }}
                />
              </span>
              {prepFilter === 'needs-prep' && <span>준비할 수업만 표시</span>}
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <div className="schedule-prep-controls">
              <div
                className="schedule-prep-filter"
                role="group"
                aria-label="수업 준비 상태 필터"
                style={{
                  display: 'inline-flex',
                  gap: '4px',
                  padding: '4px',
                  borderRadius: '10px',
                  background: '#eae8df',
                }}
                onKeyDown={(event) => {
                  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                    return;
                  }
                  event.preventDefault();
                  const buttons = Array.from(
                    event.currentTarget.querySelectorAll<HTMLButtonElement>('button'),
                  );
                  if (buttons.length === 0) return;
                  const activeIndex = buttons.indexOf(
                    (buttons.includes(event.target as HTMLButtonElement)
                      ? event.target
                      : document.activeElement) as HTMLButtonElement,
                  );
                  const currentIndex =
                    activeIndex !== -1 ? activeIndex : prepFilter === 'all' ? 0 : 1;
                  const nextIndex =
                    event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? buttons.length - 1
                        : event.key === 'ArrowRight'
                          ? (currentIndex + 1) % buttons.length
                          : (currentIndex - 1 + buttons.length) % buttons.length;
                  setPrepFilter(nextIndex === 0 ? 'all' : 'needs-prep');
                  setHighlightedRowId(null);
                  buttons[nextIndex]?.focus();
                }}
              >
                <button
                  type="button"
                  className="btn-secondary"
                  aria-pressed={prepFilter === 'all'}
                  style={
                    prepFilter === 'all'
                      ? {
                          background: '#ffffff',
                          borderColor: 'rgba(23, 61, 52, 0.18)',
                          color: '#173d34',
                          fontWeight: 600,
                          borderRadius: '8px',
                        }
                      : {
                          background: 'transparent',
                          borderColor: 'transparent',
                          color: '#586962',
                          borderRadius: '8px',
                        }
                  }
                  onClick={() => {
                    setPrepFilter('all');
                    setHighlightedRowId(null);
                  }}
                >
                  전체 예정 ({scheduledRows.length})
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  aria-pressed={prepFilter === 'needs-prep'}
                  style={
                    prepFilter === 'needs-prep'
                      ? {
                          background: '#ffffff',
                          borderColor: 'rgba(23, 61, 52, 0.18)',
                          color: '#173d34',
                          fontWeight: 600,
                          borderRadius: '8px',
                        }
                      : {
                          background: 'transparent',
                          borderColor: 'transparent',
                          color: '#586962',
                          borderRadius: '8px',
                        }
                  }
                  onClick={() => {
                    setPrepFilter('needs-prep');
                    setHighlightedRowId(null);
                  }}
                >
                  준비 필요 ({needsPrepRows.length})
                </button>
              </div>
              {firstNeedsPrepRow && (
                <button
                  type="button"
                  className="btn-secondary schedule-next-prep-btn"
                  data-testid="schedule-jump-next-prep"
                  onClick={() => jumpToOccurrence(firstNeedsPrepRow.id)}
                >
                  다음 준비할 수업으로 이동
                </button>
              )}
            </div>
          </details>
        )}
        {weeklyGroupReportEntries.length > 0 && (
          <details className="class-weekly-report" ref={weeklyReportRef}>
            <summary>
              반별 4주 기록
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <ScheduleWeeklyGroupDetailPanel
              entries={weeklyGroupReportEntries}
              weekRangeLabelKo={`${formatScheduleDate(stripStart)} – ${formatScheduleDate(stripEnd)}`}
              referenceToday={today}
              referenceTodayMinute={todayMinute}
              selectedGroupKey={selectedWeeklyGroupKey}
              recommendationsByGroupKey={weeklyGroupRecommendationsByKey}
              onSelectGroupKey={setSelectedWeeklyGroupKey}
              onCopySummaryReport={(_reportText, groupLabelKo) =>
                setMessage(`'${groupLabelKo}' 최근 4주 요약을 복사했어요.`)
              }
              onPrefetchSequenceSteps={(sequenceId) => {
                const found = savedSequences.find((seq) => seq.id === sequenceId);
                if (found && found.steps.length > 0) {
                  prefetchSequenceLeadMeshesOffThread({
                    steps: found.steps,
                    exercisesById,
                  });
                }
              }}
              onAssignRecommendedToSlot={({ candidate, slot }) => {
                const plan = savedSequences.find((seq) => seq.id === candidate.sequenceId);
                if (!plan) {
                  setMessage('저장한 수업을 다시 확인하세요.');
                  return;
                }
                const { assignedCount, summary } = assignGroupPlan(plan, [slot]);
                setMessage(
                  getLastStorageError() ??
                    (assignedCount
                      ? `‘${plan.title}’ 수업을 ${slot.weekdayLabelKo}요일 ${slot.startTime}에 연결했어요.`
                      : summary),
                );
              }}
              onAssignRecommendedToRemainingSlots={({ candidate, remainingSlots }) => {
                const plan = savedSequences.find((seq) => seq.id === candidate.sequenceId);
                if (!plan) return { assignedCount: 0, statusKo: '저장한 수업을 다시 확인하세요.' };
                const { assignedCount, summary } = assignGroupPlan(plan, remainingSlots);
                const statusKo = getLastStorageError() ?? `‘${candidate.title}’ · ${summary}`;
                setMessage(statusKo);
                return { assignedCount, statusKo };
              }}
              onGenerateCompensatingFiftyMinDraft={({ entry }) => {
                const draft = makeGroupDraft(entry);
                if (!draft) {
                  setMessage('수업에 쓸 기구와 동작을 확인하세요.');
                  return;
                }
                const { generated, group, stats, firstSlot } = draft;
                const applied = applyPresetDraft(
                  {
                    steps: generated.steps,
                    title: generated.title,
                    subtitle: generated.subtitle,
                    targetMinutes: generated.targetMinutes,
                  },
                  'replace',
                  usePilatesStore.getState(),
                );
                if (!applied.success) {
                  setMessage(applied.message);
                  return;
                }
                if (group) setActiveTargetGroupId(group.id);
                setActiveTab('workbench');
                publishScheduleCarryoverWorkbenchRelay({
                  relayId: `4w-autodraft-${entry.groupKey}-${Date.now()}`,
                  classId: firstSlot?.classId ?? entry.groupKey,
                  classTitle: firstSlot?.title ?? entry.groupLabelKo,
                  scheduledDate: firstSlot?.date ?? selectedDate,
                  matchedGroupId: entry.matchedGroupId ?? entry.groupKey,
                  matchedGroupName: entry.groupLabelKo,
                  priorAnteriorPct: stats.front,
                  priorPosteriorPct: stats.back,
                  priorEfficiencyScore: stats.efficiency,
                  todayFocusChain: generated.compensationTarget,
                  badgeLabelKo: `4주 평균 앞뒤 동작 ${stats.front}:${stats.back}`,
                  loadedSequenceTitleKo: generated.title,
                });
              }}
              onGenerateSaveAndAssignCompensatingFiftyMin={({ entry, remainingSlots }) => {
                const draft = makeGroupDraft(entry, remainingSlots[0]);
                if (!draft || !remainingSlots.length) {
                  const statusKo = '수업에 쓸 기구와 동작을 확인하세요.';
                  setMessage(statusKo);
                  return { savedSequenceId: '', assignedCount: 0, statusKo };
                }
                const plan = {
                  ...buildSavedSequenceFromCompensatingGroupDraft(draft.generated),
                  focusTags: [draft.stats.next],
                };
                usePilatesStore.setState((prev) => ({
                  savedSequences: [plan, ...prev.savedSequences],
                  saveFeedback: `‘${plan.title}’ 수업안을 저장했어요.`,
                }));
                const error = getLastStorageError();
                if (error) {
                  setMessage(error);
                  return { savedSequenceId: '', assignedCount: 0, statusKo: error };
                }
                const { assignedCount, summary } = assignGroupPlan(plan, remainingSlots);
                const statusKo = getLastStorageError() ?? `‘${plan.title}’ 저장 완료 · ${summary}`;
                setMessage(statusKo);
                return { savedSequenceId: plan.id, assignedCount, statusKo };
              }}
              onOpenRecommendedInWorkbench={({ candidate, entry }) => {
                loadSequenceIntoWorkbench(candidate.sequenceId);
                if (
                  entry.matchedGroupId &&
                  classGroups.some((g) => g.id === entry.matchedGroupId)
                ) {
                  setActiveTargetGroupId(entry.matchedGroupId);
                }
                setActiveTab('workbench');
                if (
                  entry.trend.overallAnteriorPct !== null &&
                  entry.trend.overallPosteriorPct !== null &&
                  entry.trend.overallEfficiencyScore !== null
                ) {
                  const firstSlot = entry.occurrences[0];
                  publishScheduleCarryoverWorkbenchRelay({
                    relayId: `4w-rec-${entry.groupKey}-${Date.now()}`,
                    classId: firstSlot?.classId ?? entry.groupKey,
                    classTitle: firstSlot?.title ?? entry.groupLabelKo,
                    scheduledDate: firstSlot?.date ?? selectedDate,
                    matchedGroupId: entry.matchedGroupId ?? entry.groupKey,
                    matchedGroupName: entry.groupLabelKo,
                    priorAnteriorPct: entry.trend.overallAnteriorPct,
                    priorPosteriorPct: entry.trend.overallPosteriorPct,
                    priorEfficiencyScore: entry.trend.overallEfficiencyScore,
                    todayFocusChain: candidate.compensationTarget,
                    badgeLabelKo: `4주 평균 전·후면 ${entry.trend.overallAnteriorPct}:${entry.trend.overallPosteriorPct}`,
                    loadedSequenceTitleKo: candidate.title,
                  });
                }
              }}
              onRehearseRecommended3D={({ candidate, entry }) => {
                const found = savedSequences.find((seq) => seq.id === candidate.sequenceId);
                if (!found) return;
                if (found.steps.length > 0) {
                  prefetchSequenceLeadMeshesOffThread({
                    steps: found.steps,
                    exercisesById,
                  });
                }
                setScheduleRehearsalTarget({
                  sequenceTitle: found.title,
                  sequenceSubtitle: `${entry.groupLabelKo} · ${candidate.fit.fitBadgeKo}`,
                  steps: found.steps,
                  targetMinutes: found.targetMinutes,
                });
              }}
              onJumpToOccurrence={showOccurrence}
            />
          </details>
        )}
        <div className="schedule-agenda-workspace" data-has-change-scope={!!changeTarget}>
          {changeTarget && (
            <ScheduleChangeScopePanel
              key={changeTarget.selectionId}
              occurrence={changeTarget.row}
              headingRef={changeHeadingRef}
              stale={changeTargetStale}
              onCancel={closeChangeScope}
              onContinue={continueChangeScope}
            />
          )}
          <div className={`schedule-days schedule-days-${mode}`}>
            {dates.map((date) => {
              const dayRows = rows.filter((row) => row.date === date);
              const dayScheduledCount = dayRows.filter((row) => row.status === 'scheduled').length;
              const visibleDayRows =
                prepFilter === 'needs-prep'
                  ? dayRows.filter(
                      (row) => row.status === 'scheduled' && prepByRowId.get(row.id)?.needsPrep,
                    )
                  : dayRows;
              const nextScheduledStripCandidate =
                mode === 'day' && dayRows.length === 0
                  ? (stripDates.find(
                      (candidate) =>
                        candidate > date &&
                        stripRows.some(
                          (row) => row.date === candidate && row.status === 'scheduled',
                        ),
                    ) ??
                    stripDates.find(
                      (candidate) =>
                        candidate !== date &&
                        stripRows.some(
                          (row) => row.date === candidate && row.status === 'scheduled',
                        ),
                    ))
                  : undefined;
              const nextScheduledStripCount = nextScheduledStripCandidate
                ? stripRows.filter(
                    (row) => row.date === nextScheduledStripCandidate && row.status === 'scheduled',
                  ).length
                : 0;
              return (
                <section className="schedule-day" key={date} aria-label={formatScheduleDate(date)}>
                  <header>
                    <h2
                      ref={date === selectedDate ? selectedDayHeadingRef : undefined}
                      tabIndex={-1}
                    >
                      {formatScheduleDate(date)}
                      {date === today && <span className="schedule-badge">오늘</span>}
                    </h2>
                    <div className="schedule-day-actions">
                      {mode === 'week' && (
                        <button
                          type="button"
                          className="text-button"
                          aria-label={`${formatScheduleDate(date)} 일간 보기`}
                          onClick={() => {
                            pendingDayFocus.current = true;
                            selectDate(date);
                            setMode('day');
                          }}
                        >
                          이 날짜만 보기
                        </button>
                      )}
                      {(dayRows.length > 0 || mode === 'week') && (
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`${formatScheduleDate(date)} 수업 추가`}
                          onClick={() => openClass(date)}
                        >
                          <Plus size={16} />
                        </button>
                      )}
                    </div>
                  </header>
                  {data.exceptions
                    .filter((item) => item.kind === 'closed' && item.date === date)
                    .map(
                      (item) =>
                        item.kind === 'closed' && (
                          <div key={item.id} className="schedule-closure">
                            <strong>
                              휴무 · {item.locationId ? locationName(item.locationId) : '모든 장소'}
                            </strong>
                            {item.reason && <span>{item.reason}</span>}
                            <button
                              type="button"
                              className="text-button"
                              onClick={() => removeException(item.id)}
                            >
                              휴무 해제
                            </button>
                          </div>
                        ),
                    )}
                  {!dayRows.length && (
                    <div className="schedule-day-empty">
                      <CalendarDays size={25} aria-hidden="true" />
                      <p>등록한 수업이 없습니다.</p>
                      {nextScheduledStripCandidate && (
                        <button
                          type="button"
                          className="btn-secondary schedule-empty-jump-btn"
                          data-testid="schedule-jump-scheduled-day"
                          onClick={() => {
                            pendingDayFocus.current = true;
                            selectStripDate(nextScheduledStripCandidate);
                          }}
                        >
                          이번 주 수업 있는 날 보기 ·{' '}
                          {formatScheduleDate(nextScheduledStripCandidate)} (
                          {nextScheduledStripCount}회)
                        </button>
                      )}
                      {!!data.locations.length && mode === 'day' && (
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => openClass(date)}
                        >
                          <Plus size={15} aria-hidden="true" /> 이 날짜에 수업 추가
                        </button>
                      )}
                    </div>
                  )}
                  {dayRows.length > 0 && visibleDayRows.length === 0 && (
                    <div
                      className="schedule-day-filtered-empty"
                      data-testid="schedule-day-filtered-empty"
                    >
                      <p>
                        {dayScheduledCount > 0
                          ? `이 날짜의 예정 수업 ${dayScheduledCount}회는 모두 준비 완료 상태입니다.`
                          : '이 날짜에는 준비가 필요한 예정 수업이 없습니다.'}
                      </p>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          setPrepFilter('all');
                          setHighlightedRowId(null);
                        }}
                      >
                        전체 수업 보기
                      </button>
                    </div>
                  )}
                  {visibleDayRows.map((row) => {
                    const prepInfo = prepByRowId.get(row.id);
                    const datedAssignment = prepInfo?.datedAssignment;
                    const datedContextMatches = prepInfo?.datedContextMatches ?? false;
                    const linkedSequence = prepInfo?.linkedSequence;
                    const warnings = prepInfo?.warnings ?? [];
                    const clash = conflicts.filter(
                      (item) => item.leftId === row.id || item.rightId === row.id,
                    );
                    const exception = data.exceptions.find(
                      (item) =>
                        item.kind !== 'closed' &&
                        item.classId === row.classId &&
                        item.originalDate === row.originalDate,
                    );
                    const base = data.classes.find((item) => item.id === row.classId);
                    const locationObj = data.locations.find((item) => item.id === row.locationId);
                    const activeSeqForRow = prepInfo?.activeSequence;
                    const visualMeta = resolveClassCardVisualMeta({
                      sequence: activeSeqForRow,
                      exercises,
                      locationEquipmentIds: locationObj?.equipmentIds,
                      title: row.title,
                      fallbackLevel: null,
                    });
                    const hasPlan = visualMeta.isSequenceLinked && !!visualMeta.firstExerciseId;
                    const hasSpring = hasPlan && visualMeta.springSourceLabelKo === '연결 시퀀스';
                    const levelBadgeTone =
                      hasPlan && visualMeta.level === '2.0' ? 'warning' : 'neutral';
                    const isHighlighted = highlightedRowId === row.id;
                    const point =
                      row.status !== 'scheduled'
                        ? null
                        : hasPlan
                          ? buildCoreBalance5MinMatPoint(visualMeta.memberChainBalance, {
                              exercises,
                            })
                          : buildCoreBalance5MinMatPointFromRatios(
                              { anteriorPct: 50, posteriorPct: 50 },
                              { exercises },
                            );
                    const scheduleHomeCarePoint =
                      point && exercisesById.get(point.matchedMatExerciseId)?.apparatus === 'mat'
                        ? point
                        : null;
                    const isScheduleHomeCareCopied = copiedScheduleHomeCareRowId === row.id;
                    const renderScheduleHomeCareCopyBtn = () =>
                      scheduleHomeCarePoint ? (
                        <button
                          type="button"
                          className="btn-secondary"
                          data-testid={`schedule-copy-homecare-btn-${row.id}`}
                          data-chain-focus={hasPlan ? scheduleHomeCarePoint.focusKind : undefined}
                          data-anterior-pct={
                            hasPlan ? String(scheduleHomeCarePoint.anteriorPct) : undefined
                          }
                          data-posterior-pct={
                            hasPlan ? String(scheduleHomeCarePoint.posteriorPct) : undefined
                          }
                          data-copied={String(isScheduleHomeCareCopied)}
                          aria-label={`${row.title} 5분 매트 복습 안내 복사`}
                          style={{ fontVariantNumeric: 'tabular-nums', wordBreak: 'keep-all' }}
                          onClick={() => {
                            void copyScheduledRow5MinHomeCareBrief({
                              rowId: row.id,
                              classTitleKo: row.title,
                              sequenceTitleKo: activeSeqForRow?.title,
                              hasPlan,
                              dateLabelKo: `${formatScheduleDate(row.date)} ${formatScheduleTime(row.startTime)}`,
                              point: scheduleHomeCarePoint,
                            });
                          }}
                        >
                          {isScheduleHomeCareCopied ? (
                            <Check size={15} aria-hidden="true" />
                          ) : (
                            <Copy size={15} aria-hidden="true" />
                          )}{' '}
                          {isScheduleHomeCareCopied ? '5분 복습 복사됨' : '5분 복습 복사'}
                        </button>
                      ) : null;
                    const openOccurrencePlanning = () =>
                      setPlanningTarget({
                        date: row.date,
                        occurrence: {
                          classId: row.classId,
                          originalDate: row.originalDate,
                        },
                      });
                    return (
                      <article
                        ref={(node) => {
                          if (node) occurrenceCardRefs.current.set(row.id, node);
                          else occurrenceCardRefs.current.delete(row.id);
                        }}
                        className={`schedule-class schedule-class-${row.status}${isHighlighted ? ' schedule-class-prep-focus' : ''}`}
                        data-prep-status={row.status === 'scheduled' ? prepInfo?.status : undefined}
                        data-prep-highlighted={isHighlighted ? 'true' : undefined}
                        data-pf-reveal=""
                        data-pf-tilt=""
                        key={row.id}
                        aria-label={`${row.title} ${formatScheduleTime(row.startTime)}`}
                        onPointerEnter={() => {
                          if (row.status !== 'scheduled') return;
                          const candidateSteps = activeSeqForRow?.steps;
                          if (candidateSteps && candidateSteps.length > 0) {
                            prefetchSequenceLeadMeshesOffThread({
                              steps: candidateSteps,
                              exercisesById,
                            });
                          }
                        }}
                      >
                        <div
                          className="schedule-class-top"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          <span className="schedule-class-time">
                            <Clock3 size={16} strokeWidth={1.5} />{' '}
                            {formatScheduleTime(row.startTime)} – {formatScheduleTime(row.endTime)}
                          </span>
                          <div className="schedule-class-badges">
                            {row.status === 'scheduled' && prepInfo && (
                              <span
                                className={`schedule-prep-pill schedule-prep-pill-${prepInfo.status}`}
                              >
                                {prepInfo.label}
                              </span>
                            )}
                            <span className="schedule-badge">
                              {
                                {
                                  scheduled: row.movedFrom ? '변경된 회차' : '예정',
                                  cancelled: '취소',
                                  closed: '휴무',
                                  moved: '이동',
                                }[row.status]
                              }
                            </span>
                          </div>
                        </div>
                        <div
                          className="pf-schedule-card-3d-row"
                          data-testid="schedule-card-3d-preview"
                        >
                          <ClassMotionArtwork
                            firstExerciseId={visualMeta.firstExerciseId}
                            exercises={exercises}
                            fallbackSrc={visualMeta.studio3dThumbUrl}
                            className="pf-schedule-3d-thumb"
                          />
                          <div className="pf-schedule-card-3d-body">
                            <h3>{row.title}</h3>
                            <p
                              className="schedule-class-meta"
                              style={{ fontVariantNumeric: 'tabular-nums' }}
                            >
                              <MapPin size={16} strokeWidth={1.5} aria-hidden="true" />{' '}
                              {locationName(row.locationId)}
                              {row.participantAlias && <span> · {row.participantAlias}</span>}
                              <span className="schedule-duration">
                                {scheduleMinutes(row.endTime) - scheduleMinutes(row.startTime)}분
                              </span>
                            </p>
                            <div className="pf-class-badges-strip" style={{ gap: '4px' }}>
                              <PfBadge
                                tone="neutral"
                                shape="rect"
                                data-testid="schedule-card-apparatus-badge"
                              >
                                {visualMeta.apparatusLabelKo}
                              </PfBadge>
                              <PfBadge
                                tone={levelBadgeTone}
                                shape="rect"
                                data-testid="schedule-card-level-badge"
                              >
                                {hasPlan ? visualMeta.levelBadgeKo : '난이도 미지정'}
                              </PfBadge>
                              {hasSpring && (
                                <span
                                  className="pf-class-spring-wrap"
                                  data-testid="schedule-card-spring-pills"
                                  style={{ borderRadius: '6px' }}
                                >
                                  <small className="pf-class-spring-source">연결한 수업안</small>
                                  <SpringVisualPills springs={visualMeta.springs} />
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        {row.status === 'scheduled' &&
                          (() => {
                            const moveCount = activeSeqForRow
                              ? activeSeqForRow.steps.filter((st) => !isRestStep(st)).length
                              : 0;
                            const convertedSpring =
                              hasSpring && visualMeta.springs
                                ? formatBrandSpringEquivalent(
                                    visualMeta.springs,
                                    reformerBrand,
                                    visualMeta.apparatus === 'mixed'
                                      ? 'reformer'
                                      : visualMeta.apparatus,
                                  )
                                : null;
                            const matchedHistoryLogs = historyLogs.filter(
                              (h) =>
                                !sampleHistoryIds.has(h.id) &&
                                ((row.title && h.groupName && row.title.includes(h.groupName)) ||
                                  (row.participantAlias &&
                                    h.groupName &&
                                    row.participantAlias.includes(h.groupName)) ||
                                  (activeSeqForRow && h.sequenceId === activeSeqForRow.id)),
                            );
                            const recentSignal =
                              matchedHistoryLogs.length > 0
                                ? analyzeHistoryLogsForNextClass(matchedHistoryLogs)
                                : null;
                            const chainCarryoverBadge = resolveScheduledGroupChainCarryoverBadge({
                              classTitle: row.title,
                              participantAlias: row.participantAlias,
                              linkedSequenceId: activeSeqForRow?.id,
                              classGroups,
                              historyLogs,
                              exercisesById,
                              sampleHistoryIds,
                            });
                            return (
                              <details className="class-briefing">
                                <summary>
                                  수업 준비
                                  {moveCount > 0 && <span>{moveCount}동작</span>}
                                  {recentSignal && recentSignal.cautionLabelsKo.length > 0 && (
                                    <span>지난 메모 있음</span>
                                  )}
                                  <ChevronDown size={16} aria-hidden="true" />
                                </summary>
                                <div
                                  className="pf-v70-preclass-briefing"
                                  data-testid="schedule-preclass-briefing-strip"
                                >
                                  <span className="pf-v70-briefing-chip">
                                    {activeSeqForRow
                                      ? `${moveCount}개 동작 (${activeSeqForRow.targetMinutes}분)`
                                      : '수업안 미정'}
                                  </span>
                                  {convertedSpring && !convertedSpring.isNonSpringApparatus && (
                                    <span className="pf-v70-briefing-chip is-spring">
                                      스프링 {convertedSpring.brandShortLabelKo}:{' '}
                                      {convertedSpring.equivalentLabelKo}
                                    </span>
                                  )}
                                  {chainCarryoverBadge &&
                                    (!datedAssignment || datedContextMatches) && (
                                      <button
                                        type="button"
                                        className="pf-v70-briefing-chip"
                                        data-testid="schedule-group-chain-carryover-badge"
                                        data-prior-anterior-pct={String(
                                          chainCarryoverBadge.priorAnteriorPct,
                                        )}
                                        data-prior-posterior-pct={String(
                                          chainCarryoverBadge.priorPosteriorPct,
                                        )}
                                        data-today-focus-chain={chainCarryoverBadge.todayFocusChain}
                                        aria-label={`${row.title} ${chainCarryoverBadge.fullLabelKo} · 수업안 열고 보완 동작 보기`}
                                        onClick={() => {
                                          const hasMatchedGroup = classGroups.some(
                                            (g) => g.id === chainCarryoverBadge.matchedGroupId,
                                          );
                                          let loadedTitle: string;
                                          if (datedAssignment && datedContextMatches) {
                                            const loaded = loadDatedSequencePlanAsDraft(
                                              datedAssignment.id,
                                              datedAssignment.updatedAt,
                                            );
                                            if (!loaded.success) {
                                              setMessage(loaded.message);
                                              return;
                                            }
                                            if (hasMatchedGroup) {
                                              setActiveTargetGroupId(
                                                chainCarryoverBadge.matchedGroupId,
                                              );
                                            }
                                            setActiveTab('workbench');
                                            loadedTitle = datedAssignment.sequenceSnapshot.title;
                                          } else if (!datedAssignment && linkedSequence) {
                                            loadSequenceIntoWorkbench(linkedSequence.id);
                                            if (hasMatchedGroup) {
                                              setActiveTargetGroupId(
                                                chainCarryoverBadge.matchedGroupId,
                                              );
                                            }
                                            setActiveTab('workbench');
                                            loadedTitle = linkedSequence.title;
                                          } else if (
                                            chainCarryoverBadge.latestHistorySequenceId &&
                                            savedSequences.some(
                                              (seq) =>
                                                seq.id ===
                                                chainCarryoverBadge.latestHistorySequenceId,
                                            )
                                          ) {
                                            const fallbackSaved = savedSequences.find(
                                              (seq) =>
                                                seq.id ===
                                                chainCarryoverBadge.latestHistorySequenceId,
                                            )!;
                                            loadSequenceIntoWorkbench(fallbackSaved.id);
                                            if (hasMatchedGroup) {
                                              setActiveTargetGroupId(
                                                chainCarryoverBadge.matchedGroupId,
                                              );
                                            }
                                            setActiveTab('workbench');
                                            loadedTitle = fallbackSaved.title;
                                          } else {
                                            loadHistoryIntoWorkbench(
                                              chainCarryoverBadge.latestHistoryLogId,
                                            );
                                            if (
                                              usePilatesStore.getState().activeSteps.length === 0
                                            ) {
                                              const slotMin = Math.max(
                                                10,
                                                Math.min(
                                                  120,
                                                  scheduleMinutes(row.endTime) -
                                                    scheduleMinutes(row.startTime),
                                                ),
                                              );
                                              startBlankSequence({
                                                targetMinutes: slotMin,
                                                ...(hasMatchedGroup
                                                  ? {
                                                      targetGroupId:
                                                        chainCarryoverBadge.matchedGroupId,
                                                    }
                                                  : {}),
                                              });
                                              usePilatesStore.setState({
                                                activeTitle: row.title,
                                                activeTab: 'workbench',
                                              });
                                            } else {
                                              if (hasMatchedGroup) {
                                                setActiveTargetGroupId(
                                                  chainCarryoverBadge.matchedGroupId,
                                                );
                                              }
                                              setActiveTab('workbench');
                                            }
                                            loadedTitle = usePilatesStore.getState().activeTitle;
                                          }
                                          publishScheduleCarryoverWorkbenchRelay({
                                            relayId: `${row.id}-${Date.now()}`,
                                            classId: row.classId,
                                            classTitle: row.title,
                                            scheduledDate: row.date,
                                            matchedGroupId: chainCarryoverBadge.matchedGroupId,
                                            matchedGroupName: chainCarryoverBadge.matchedGroupName,
                                            priorAnteriorPct: chainCarryoverBadge.priorAnteriorPct,
                                            priorPosteriorPct:
                                              chainCarryoverBadge.priorPosteriorPct,
                                            priorEfficiencyScore:
                                              chainCarryoverBadge.priorEfficiencyScore,
                                            todayFocusChain: chainCarryoverBadge.todayFocusChain,
                                            badgeLabelKo: chainCarryoverBadge.fullLabelKo,
                                            loadedSequenceTitleKo: loadedTitle,
                                          });
                                        }}
                                        style={{
                                          background:
                                            chainCarryoverBadge.todayFocusChain !== 'balanced'
                                              ? '#F6EAE4'
                                              : '#EEF3ED',
                                          color:
                                            chainCarryoverBadge.todayFocusChain !== 'balanced'
                                              ? '#9C4A32'
                                              : '#1E4636',
                                          border:
                                            chainCarryoverBadge.todayFocusChain !== 'balanced'
                                              ? '1px solid rgba(156, 74, 50, 0.32)'
                                              : '1px solid rgba(30, 70, 54, 0.25)',
                                          cursor: 'pointer',
                                          fontWeight: 600,
                                          fontVariantNumeric: 'tabular-nums',
                                        }}
                                      >
                                        {chainCarryoverBadge.fullLabelKo} · 보완 동작 보기 →
                                      </button>
                                    )}
                                  {(() => {
                                    const matchedWeeklyGroup = weeklyGroupEntryByRowId.get(row.id);
                                    if (!matchedWeeklyGroup) return null;
                                    const has4w =
                                      matchedWeeklyGroup.trend.totalSessionsInWindow > 0 &&
                                      matchedWeeklyGroup.trend.overallAnteriorPct !== null &&
                                      matchedWeeklyGroup.trend.overallPosteriorPct !== null;
                                    return (
                                      <button
                                        type="button"
                                        className="pf-v70-briefing-chip"
                                        data-testid={`schedule-card-group-4week-report-chip-${row.id}`}
                                        aria-label={`${matchedWeeklyGroup.groupLabelKo} 주간 반별 4주 요약 패널에서 보기`}
                                        onClick={() => {
                                          if (weeklyReportRef.current)
                                            weeklyReportRef.current.open = true;
                                          setSelectedWeeklyGroupKey(matchedWeeklyGroup.groupKey);
                                          scheduleRaf(() => {
                                            document
                                              .querySelector(
                                                '[data-testid="schedule-weekly-group-detail-panel"]',
                                              )
                                              ?.scrollIntoView?.({
                                                behavior: prefersReducedMotion()
                                                  ? 'instant'
                                                  : 'smooth',
                                                block: 'nearest',
                                              });
                                          });
                                        }}
                                        style={{
                                          background: '#FAF8F3',
                                          color: '#1E4636',
                                          border: '1px solid rgba(30, 70, 54, 0.22)',
                                          cursor: 'pointer',
                                          fontWeight: 600,
                                          fontVariantNumeric: 'tabular-nums',
                                        }}
                                      >
                                        {has4w
                                          ? `4주 평균 ${matchedWeeklyGroup.trend.overallAnteriorPct}:${matchedWeeklyGroup.trend.overallPosteriorPct} · 리포트`
                                          : '반별 4주 리포트'}
                                      </button>
                                    );
                                  })()}
                                  {scheduleHomeCarePoint && (
                                    <span
                                      className="pf-v70-briefing-chip"
                                      data-testid={`schedule-homecare-summary-pill-${row.id}`}
                                      data-chain-focus={
                                        hasPlan ? scheduleHomeCarePoint.focusKind : undefined
                                      }
                                      style={{ fontVariantNumeric: 'tabular-nums' }}
                                    >
                                      {hasPlan
                                        ? scheduleHomeCarePoint.shortSummaryPillKo
                                        : '5분 매트 복습 예시'}{' '}
                                      · {scheduleHomeCarePoint.matchedMatExerciseNameKo}
                                    </span>
                                  )}
                                  {recentSignal && recentSignal.cautionLabelsKo.length > 0 && (
                                    <span className="pf-v70-briefing-chip is-caution">
                                      지난 메모: {recentSignal.cautionLabelsKo[0]}
                                    </span>
                                  )}
                                </div>
                              </details>
                            );
                          })()}
                        {row.movedFrom && (
                          <p className="muted">원래 {formatScheduleDate(row.movedFrom)} 회차</p>
                        )}
                        {row.movedTo && <p>변경 날짜: {formatScheduleDate(row.movedTo)}</p>}
                        {row.reason && row.status !== 'scheduled' && (
                          <p className="muted">{row.reason}</p>
                        )}
                        {row.notes && <p className="schedule-note">{row.notes}</p>}
                        {datedAssignment && (
                          <p className="schedule-note">
                            날짜별 계획: {datedAssignment.sequenceSnapshot.title} ·{' '}
                            {datedAssignment.state === 'prepared' ? '준비 표시' : '작성 중'}
                          </p>
                        )}
                        {clash.map((item) => {
                          const other = rows.find(
                            (value) =>
                              value.id === (item.leftId === row.id ? item.rightId : item.leftId),
                          );
                          return (
                            <p className="schedule-warning" key={`${item.leftId}-${item.rightId}`}>
                              <AlertTriangle size={15} /> 시간 겹침 · {other?.title} (
                              {formatScheduleTime(item.startTime)}–
                              {formatScheduleTime(item.endTime)})
                            </p>
                          );
                        })}
                        {warnings.map((warning) => (
                          <p className="schedule-warning" key={warning}>
                            <AlertTriangle size={15} /> {warning}
                          </p>
                        ))}
                        {row.status === 'scheduled' ? (
                          <div className="schedule-prep-zone" data-testid="schedule-prep-zone">
                            {datedAssignment && datedContextMatches ? (
                              <>
                                <div className="schedule-prep-actions">
                                  <button
                                    type="button"
                                    className="btn-primary"
                                    data-prep-primary-action="true"
                                    onClick={() => {
                                      const result = loadDatedSequencePlanAsDraft(
                                        datedAssignment.id,
                                        datedAssignment.updatedAt,
                                      );
                                      setMessage(result.message);
                                      if (result.success) {
                                        setActiveTab('workbench');
                                      }
                                    }}
                                  >
                                    회차 사본으로 준비
                                  </button>
                                  {prepInfo?.canStartDatedStage && (
                                    <button
                                      type="button"
                                      className="btn-secondary"
                                      onClick={() => {
                                        const result = loadDatedSequencePlanAsDraft(
                                          datedAssignment.id,
                                          datedAssignment.updatedAt,
                                        );
                                        setMessage(result.message);
                                        if (result.success) {
                                          setActiveTab('stage');
                                        }
                                      }}
                                    >
                                      바로 수업 시작
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => {
                                      const nextState =
                                        datedAssignment.state === 'prepared' ? 'draft' : 'prepared';
                                      const result = setDatedSequencePlanState(
                                        datedAssignment.id,
                                        nextState,
                                        datedAssignment.updatedAt,
                                      );
                                      setMessage(result.message);
                                    }}
                                  >
                                    {datedAssignment.state === 'prepared'
                                      ? '준비 표시 해제'
                                      : '준비 완료 표시'}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-secondary"
                                    data-testid={`schedule-3d-rehearsal-btn-${row.id}`}
                                    aria-label={`${row.title} 3D·음성 리허설`}
                                    onPointerEnter={() =>
                                      prefetchSequenceLeadMeshesOffThread({
                                        steps: datedAssignment.sequenceSnapshot.steps,
                                        exercisesById,
                                      })
                                    }
                                    onFocus={() =>
                                      prefetchSequenceLeadMeshesOffThread({
                                        steps: datedAssignment.sequenceSnapshot.steps,
                                        exercisesById,
                                      })
                                    }
                                    onClick={() => {
                                      prefetchSequenceLeadMeshesOffThread({
                                        steps: datedAssignment.sequenceSnapshot.steps,
                                        exercisesById,
                                      });
                                      setScheduleRehearsalTarget({
                                        sequenceTitle: datedAssignment.sequenceSnapshot.title,
                                        sequenceSubtitle: `${formatScheduleDate(row.date)} ${formatScheduleTime(row.startTime)} · ${row.title}`,
                                        steps: datedAssignment.sequenceSnapshot.steps,
                                        targetMinutes:
                                          datedAssignment.sequenceSnapshot.targetMinutes,
                                        onStartStage: prepInfo?.canStartDatedStage
                                          ? () => {
                                              setScheduleRehearsalTarget(null);
                                              const result = loadDatedSequencePlanAsDraft(
                                                datedAssignment.id,
                                                datedAssignment.updatedAt,
                                              );
                                              setMessage(result.message);
                                              if (result.success) setActiveTab('stage');
                                            }
                                          : undefined,
                                      });
                                    }}
                                  >
                                    <Orbit size={15} aria-hidden="true" /> 3D 리허설
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={openOccurrencePlanning}
                                  >
                                    날짜별 계획
                                  </button>
                                  {renderScheduleHomeCareCopyBtn()}
                                </div>
                                {linkedSequence && (
                                  <button
                                    type="button"
                                    className="text-button schedule-base-plan-link"
                                    onClick={() => {
                                      loadSequenceIntoWorkbench(linkedSequence.id);
                                      setActiveTab('workbench');
                                    }}
                                  >
                                    기본 연결 계획 열기
                                  </button>
                                )}
                              </>
                            ) : !datedAssignment && linkedSequence ? (
                              <div className="schedule-prep-actions">
                                <button
                                  type="button"
                                  className="btn-primary"
                                  data-prep-primary-action="true"
                                  onClick={() => {
                                    loadSequenceIntoWorkbench(linkedSequence.id);
                                    setActiveTab('workbench');
                                  }}
                                >
                                  연결 계획 열기
                                </button>
                                {prepInfo?.canStartLinkedStage && (
                                  <button
                                    type="button"
                                    className="btn-secondary schedule-quick-teach-btn"
                                    data-testid="schedule-quick-teach-btn"
                                    onClick={() => {
                                      loadSequenceIntoWorkbench(linkedSequence.id);
                                      setActiveTab('stage');
                                    }}
                                  >
                                    바로 수업 시작
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="btn-secondary"
                                  data-testid={`schedule-3d-rehearsal-btn-${row.id}`}
                                  aria-label={`${row.title} 3D·음성 리허설`}
                                  onPointerEnter={() =>
                                    prefetchSequenceLeadMeshesOffThread({
                                      steps: linkedSequence.steps,
                                      exercisesById,
                                    })
                                  }
                                  onFocus={() =>
                                    prefetchSequenceLeadMeshesOffThread({
                                      steps: linkedSequence.steps,
                                      exercisesById,
                                    })
                                  }
                                  onClick={() => {
                                    prefetchSequenceLeadMeshesOffThread({
                                      steps: linkedSequence.steps,
                                      exercisesById,
                                    });
                                    setScheduleRehearsalTarget({
                                      sequenceTitle: linkedSequence.title,
                                      sequenceSubtitle: `${formatScheduleDate(row.date)} ${formatScheduleTime(row.startTime)} · ${row.title}`,
                                      steps: linkedSequence.steps,
                                      targetMinutes: linkedSequence.targetMinutes,
                                      onStartStage: prepInfo?.canStartLinkedStage
                                        ? () => {
                                            setScheduleRehearsalTarget(null);
                                            loadSequenceIntoWorkbench(linkedSequence.id);
                                            setActiveTab('stage');
                                          }
                                        : undefined,
                                    });
                                  }}
                                >
                                  <Orbit size={15} aria-hidden="true" /> 3D 리허설
                                </button>
                                <button
                                  type="button"
                                  className="btn-secondary"
                                  onClick={openOccurrencePlanning}
                                >
                                  날짜별 계획
                                </button>
                                {renderScheduleHomeCareCopyBtn()}
                              </div>
                            ) : (
                              <>
                                <p className="schedule-next-step-hint">
                                  {datedAssignment && !datedContextMatches
                                    ? '변경된 시간과 장소를 확인하세요.'
                                    : row.linkSavedSequenceId
                                      ? '기본 수업안이 없어요. 다시 선택하세요.'
                                      : savedSequences.length > 0
                                        ? '이번 수업안을 선택하세요.'
                                        : '수업안을 먼저 저장하세요.'}
                                </p>
                                <div className="schedule-prep-actions">
                                  <button
                                    type="button"
                                    className="btn-primary"
                                    data-prep-primary-action="true"
                                    onClick={openOccurrencePlanning}
                                  >
                                    날짜별 계획
                                  </button>
                                  {renderScheduleHomeCareCopyBtn()}
                                  {datedAssignment && linkedSequence && (
                                    <button
                                      type="button"
                                      className="text-button schedule-base-plan-link"
                                      onClick={() => {
                                        loadSequenceIntoWorkbench(linkedSequence.id);
                                        setActiveTab('workbench');
                                      }}
                                    >
                                      기본 연결 계획 열기
                                    </button>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        ) : (
                          linkedSequence && (
                            <button
                              type="button"
                              className="text-button"
                              onClick={() => {
                                loadSequenceIntoWorkbench(linkedSequence.id);
                                setActiveTab('workbench');
                              }}
                            >
                              {datedAssignment ? '기본 연결 계획 열기' : '연결 계획 열기'}
                            </button>
                          )
                        )}
                        <div className="schedule-card-actions">
                          {row.status !== 'scheduled' && datedAssignment && (
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={openOccurrencePlanning}
                            >
                              날짜별 계획
                            </button>
                          )}
                          {(row.status === 'scheduled' || row.status === 'closed') && (
                            <>
                              {row.status === 'scheduled' && (
                                <button
                                  type="button"
                                  className="btn-secondary"
                                  onClick={() => cancelOccurrence(row)}
                                >
                                  이번 수업 취소
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn-secondary"
                                aria-controls={
                                  base?.recurrence === 'weekly'
                                    ? 'schedule-change-scope'
                                    : undefined
                                }
                                aria-expanded={
                                  base?.recurrence === 'weekly'
                                    ? changeTarget?.row.id === row.id
                                    : undefined
                                }
                                onClick={(event) => {
                                  if (base?.recurrence === 'weekly') {
                                    openChangeScope(row, base, event.currentTarget);
                                    return;
                                  }
                                  savingScheduleRef.current = false;
                                  setFormError('');
                                  setMoveDraft({
                                    classId: row.classId,
                                    originalDate: row.originalDate,
                                    date: row.date,
                                    startTime: row.startTime,
                                    endTime: row.endTime,
                                    locationId: row.locationId,
                                    reason: '',
                                  });
                                }}
                              >
                                {base?.recurrence === 'weekly' ? '회차 변경' : '이번 수업 변경'}
                              </button>
                            </>
                          )}
                          {exception && (
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => removeException(exception.id)}
                            >
                              원래 일정 복원
                            </button>
                          )}
                          {base &&
                            !(
                              base.recurrence === 'weekly' &&
                              (row.status === 'scheduled' || row.status === 'closed')
                            ) && (
                              <button
                                type="button"
                                className="text-button"
                                onClick={() => editClass(base)}
                              >
                                {base.recurrence === 'weekly' ? '반복 일정 수정' : '일정 수정'}
                              </button>
                            )}
                        </div>
                      </article>
                    );
                  })}
                </section>
              );
            })}
          </div>
        </div>
      </div>
      <StudioCarePlaybookPanel
        briefing={studioCareBriefing}
        onJumpToOccurrencePrep={({ classId, originalDate }) => {
          const target = scheduledRows.find(
            (r) => r.classId === classId && r.originalDate === originalDate,
          );
          if (target) {
            showOccurrence(target);
          }
        }}
      />
      <aside className="schedule-planning-entry" aria-label="수업 준비 도구">
        <div className="schedule-planning-copy">
          <CalendarDays size={20} aria-hidden="true" />
          <div>
            <strong>날짜별 수업안</strong>
            <p>저장한 원본은 그대로 두고 날짜별 사본을 편집하세요.</p>
          </div>
        </div>
        <div className="schedule-planning-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setPlanningTarget({ date: selectedDate })}
          >
            주간 수업 계획
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setPlanningTarget({ date: selectedDate, mode: 'month' })}
          >
            월간 수업 계획
          </button>
        </div>
      </aside>
      {!!data.classes.length && (
        <details className="schedule-register">
          <summary>전체 일정 관리 · {data.classes.length}개</summary>
          {data.classes.map((item) => (
            <div key={item.id}>
              <span>
                <strong>{item.title}</strong> · {locationName(item.locationId)} ·{' '}
                {item.recurrence === 'weekly'
                  ? `매주 ${item.weekdays.map((day) => SCHEDULE_WEEKDAYS[day]).join('·')} · ${item.startDate}–${item.untilDate}`
                  : item.startDate}
              </span>
              <button type="button" className="btn-secondary" onClick={() => editClass(item)}>
                일정 수정
              </button>
            </div>
          ))}
        </details>
      )}
      {!!data.exceptions.length && (
        <details className="schedule-register">
          <summary>변경·휴무 기록 {data.exceptions.length}개</summary>
          {data.exceptions.map((item) => (
            <div key={item.id}>
              <span>
                {exceptionLabel(item)}
                {item.kind !== 'closed' &&
                  ` · ${data.classes.find((value) => value.id === item.classId)?.title ?? ''}`}
              </span>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => removeException(item.id)}
              >
                {item.kind === 'closed' ? '휴무 해제' : '원래 일정 복원'}
              </button>
            </div>
          ))}
        </details>
      )}

      <details className="flow-schedule-automation" data-testid="schedule-advanced-planning">
        <summary>
          <span>자동 편성·일정 안내</span>
        </summary>
        <div className="flow-schedule-automation-body">
          <AiSmartScheduleGeneratorCard />
          <p className="schedule-storage-note">
            <span>{persistenceError ? '저장 상태 확인 · 백업 권장' : '이 기기에 저장'}</span> 일정
            파일은 날짜와 시간만 담아요. 변경한 뒤에는 새 파일을 받으세요.
          </p>
        </div>
      </details>

      {planningTarget && (
        <DatedSequencePlanningDialog
          onClose={() => setPlanningTarget(null)}
          initialDate={planningTarget.date}
          initialMode={planningTarget.mode}
          onOpenScheduleDate={(date) => {
            pendingDayFocus.current = true;
            selectDate(date);
            setMode('day');
          }}
          initialOccurrence={planningTarget.occurrence}
          schedule={data}
          savedSequences={savedSequences}
          exercises={exercises}
          classGroups={classGroups}
          historyLogs={historyLogs}
          sampleHistoryIds={sampleHistoryIds}
          planning={datedSequencePlanning}
          onAssign={assignSequenceToOccurrence}
          onSetState={setDatedSequencePlanState}
          onPreviewWeekCopy={previewDatedSequencePlanWeekCopy}
          onCopyWeek={copyDatedSequencePlanWeek}
          onLoadDraft={loadDatedSequencePlanAsDraft}
          onReplaceSnapshot={replaceDatedSequencePlanSnapshot}
          onLoadSuccess={() => setActiveTab('workbench')}
        />
      )}

      <LightDismissDialog
        open={!!classDraft}
        onClose={() => closeClass()}
        title="수업 일정"
        subtitle={
          classDraft?.id && classDraft.recurrence !== 'once'
            ? '저장하면 반복 일정 전체가 바뀝니다. 한 번만 바꾸려면 ‘이번 수업 변경’을 선택하세요.'
            : undefined
        }
        maxWidth="680px"
      >
        {classDraft && (
          <form
            ref={classFormRef}
            className="schedule-form"
            onSubmit={saveClass}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && isImeComposing(event)) {
                event.preventDefault();
              }
            }}
          >
            <nav
              className="pf-step-guide-bar"
              aria-label="수업 일정 등록 단계"
              data-testid="schedule-class-step-guide"
            >
              <ol className="pf-step-guide-list">
                {(
                  [
                    { step: 1 as const, label: '제목·장소' },
                    { step: 2 as const, label: '날짜·시간' },
                    { step: 3 as const, label: '수업안' },
                  ] as const
                ).map((item) => (
                  <li key={item.step}>
                    <button
                      type="button"
                      aria-current={classStep === item.step ? 'step' : undefined}
                      className={`pf-step-guide-chip ${classStep === item.step ? 'is-active' : ''}`}
                      onClick={() => navigateClassStep(item.step)}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
            {formError && (
              <p className="schedule-warning" role="alert">
                {formError}
              </p>
            )}
            <label ref={classStep1Ref} onFocusCapture={() => setClassStep(1)}>
              수업 제목
              <input
                required
                maxLength={100}
                value={classDraft.title}
                onChange={(e) => setClassDraft({ ...classDraft, title: e.target.value })}
              />
            </label>
            <label onFocusCapture={() => setClassStep(1)}>
              반·회원 별칭
              <input
                maxLength={100}
                value={classDraft.participantAlias}
                onChange={(e) =>
                  setClassDraft({
                    ...classDraft,
                    participantAlias: e.target.value,
                  })
                }
              />
            </label>
            <label onFocusCapture={() => setClassStep(1)}>
              수업 장소
              <select
                required
                value={classDraft.locationId}
                onChange={(e) => setClassDraft({ ...classDraft, locationId: e.target.value })}
              >
                <option value="">장소 선택</option>
                {data.locations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.alias}
                  </option>
                ))}
              </select>
            </label>
            {!data.locations.length && (
              <p className="schedule-warning">장소 관리에서 장소를 먼저 등록해 주세요.</p>
            )}
            <label ref={classStep2Ref} onFocusCapture={() => setClassStep(2)}>
              시작 날짜
              <input
                type="date"
                required
                value={classDraft.startDate}
                onChange={(e) => setClassDraft({ ...classDraft, startDate: e.target.value })}
              />
            </label>
            {renderTimeFields(classDraft, (patch) => {
              const duration =
                scheduleMinutes(classDraft.endTime) - scheduleMinutes(classDraft.startTime);
              const shiftedEnd =
                !classDraft.id && patch.startTime ? endAfter(patch.startTime, duration) : null;
              setClassDraft({
                ...classDraft,
                ...patch,
                ...(shiftedEnd ? { endTime: shiftedEnd } : {}),
              });
            })}
            <label onFocusCapture={() => setClassStep(2)}>
              반복
              <select
                value={classDraft.recurrence}
                onChange={(e) =>
                  setClassDraft({
                    ...classDraft,
                    recurrence: e.target.value as 'once' | 'weekly',
                    weekdays: classDraft.weekdays.length
                      ? classDraft.weekdays
                      : [scheduleDateObject(classDraft.startDate).getDay()],
                    untilDate: classDraft.untilDate ?? addScheduleDays(classDraft.startDate, 84),
                  })
                }
              >
                <option value="once">한 번</option>
                <option value="weekly">매주</option>
              </select>
            </label>
            {classDraft.recurrence === 'weekly' && (
              <>
                <fieldset className="schedule-fieldset">
                  <legend>반복 요일</legend>
                  <div className="schedule-choices">
                    {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                      <label key={day}>
                        <input
                          type="checkbox"
                          checked={classDraft.weekdays.includes(day)}
                          onChange={() =>
                            setClassDraft({
                              ...classDraft,
                              weekdays: classDraft.weekdays.includes(day)
                                ? classDraft.weekdays.filter((value) => value !== day)
                                : [...classDraft.weekdays, day],
                            })
                          }
                        />
                        {SCHEDULE_WEEKDAYS[day]}요일
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label>
                  반복 종료 날짜
                  <input
                    type="date"
                    required
                    min={classDraft.startDate}
                    value={classDraft.untilDate ?? ''}
                    onChange={(e) =>
                      setClassDraft({
                        ...classDraft,
                        untilDate: e.target.value,
                      })
                    }
                  />
                </label>
              </>
            )}
            <label ref={classStep3Ref} onFocusCapture={() => setClassStep(3)}>
              연결할 수업안
              <select
                value={classDraft.linkSavedSequenceId ?? ''}
                onChange={(e) =>
                  setClassDraft({
                    ...classDraft,
                    linkSavedSequenceId: e.target.value || undefined,
                  })
                }
              >
                <option value="">연결하지 않음</option>
                {classDraft.linkSavedSequenceId &&
                  !savedSequences.some((item) => item.id === classDraft.linkSavedSequenceId) && (
                    <option value={classDraft.linkSavedSequenceId}>
                      삭제된 수업안 · 다시 선택하세요
                    </option>
                  )}
                {savedSequences.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            {plannedTime && plannedTime.totalSec > 0 && (
              <div className="class-lesson-length">
                <span role="status">
                  <Clock3 size={16} aria-hidden="true" />
                  {durationLabel(plannedTime.totalSec)}
                  {plannedTime.restSec > 0 && ` · 휴식 ${durationLabel(plannedTime.restSec)} 포함`}
                </span>
                {matchingEnd && matchingEnd !== classDraft.endTime && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setClassDraft({ ...classDraft, endTime: matchingEnd })}
                  >
                    {matchingEnd} 종료로 맞추기
                  </button>
                )}
              </div>
            )}
            <label>
              일정 메모
              <textarea
                maxLength={2000}
                value={classDraft.notes}
                onChange={(e) => setClassDraft({ ...classDraft, notes: e.target.value })}
              />
            </label>
            <p className="muted">기기 시간 기준 · 당일 종료</p>
            <div className="schedule-actions">
              <button type="submit" className="btn-primary">
                일정 저장
              </button>
              <button type="button" className="btn-secondary" onClick={() => closeClass()}>
                닫기
              </button>
            </div>
            {classDraft.id && (
              <div className="schedule-delete">
                {confirmDelete === classDraft.id ? (
                  <>
                    <p>이 일정과 그 일정의 취소·변경 기록을 삭제할까요?</p>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        if (
                          commit(
                            {
                              ...data,
                              classes: data.classes.filter((item) => item.id !== classDraft.id),
                              exceptions: data.exceptions.filter(
                                (item) => item.kind === 'closed' || item.classId !== classDraft.id,
                              ),
                            },
                            '일정과 연결된 회차 변경 기록을 삭제했습니다.',
                          )
                        )
                          closeClass();
                      }}
                    >
                      일정 삭제 확인
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setConfirmDelete('')}
                    >
                      삭제 취소
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setConfirmDelete(classDraft.id)}
                  >
                    일정 삭제
                  </button>
                )}
              </div>
            )}
          </form>
        )}
      </LightDismissDialog>

      <LightDismissDialog
        open={locationsOpen}
        onClose={() => closeLocations()}
        title="장소 관리"
        subtitle={
          locationForClassDate
            ? '저장하면 수업 날짜와 장소를 채워 드려요.'
            : '장소 별칭과 보유 기구를 입력하세요.'
        }
        maxWidth="720px"
      >
        <div className="schedule-location-list">
          {data.locations.map((item) => (
            <button
              key={item.id}
              type="button"
              className="btn-secondary"
              onClick={() => {
                setLocationDraft({
                  ...item,
                  equipmentIds: [...item.equipmentIds],
                  propIds: [...item.propIds],
                });
                setConfirmDelete('');
              }}
            >
              {item.alias}
            </button>
          ))}
          {locationDraft.id && (
            <button
              type="button"
              className="text-button"
              onClick={() => setLocationDraft(newLocation())}
            >
              새 장소 입력
            </button>
          )}
        </div>
        <form
          ref={locationFormRef}
          className="schedule-form class-location-edit"
          onSubmit={saveLocation}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && isImeComposing(event)) {
              event.preventDefault();
            }
          }}
        >
          {formError && (
            <p className="schedule-warning" role="alert">
              {formError}
            </p>
          )}
          <label>
            장소 별칭
            <input
              required
              maxLength={100}
              value={locationDraft.alias}
              onChange={(e) => setLocationDraft({ ...locationDraft, alias: e.target.value })}
            />
          </label>
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              setLocationDraft({
                ...locationDraft,
                equipmentIds: ownedEquipment.filter(isEquipmentId),
                propIds: ownedProps.filter((id) => id !== 'none'),
              })
            }
          >
            현재 보유 준비물 복사
          </button>
          <fieldset className="schedule-fieldset">
            <legend>장소 기구</legend>
            <div className="equipment-choice-grid">
              {EQUIPMENT_OPTIONS.map((item) => (
                <EquipmentChoice
                  key={item.id}
                  equipmentId={item.id}
                  label={item.labelKo}
                  checked={locationDraft.equipmentIds.includes(item.id)}
                  onChange={() =>
                    setLocationDraft({
                      ...locationDraft,
                      equipmentIds: locationDraft.equipmentIds.includes(item.id)
                        ? locationDraft.equipmentIds.filter((id) => id !== item.id)
                        : [...locationDraft.equipmentIds, item.id],
                    })
                  }
                />
              ))}
            </div>
          </fieldset>
          <details className="class-location-extra">
            <summary>
              소도구 · 메모
              {locationDraft.propIds.length > 0 && (
                <span>소도구 {locationDraft.propIds.length}개</span>
              )}
              {locationDraft.notes.trim() && <span>메모 있음</span>}
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <fieldset className="schedule-fieldset">
              <legend>장소 소도구</legend>
              <div className="equipment-choice-grid">
                {PROP_OPTIONS.filter((item) => item.id !== 'none').map((item) => (
                  <EquipmentChoice
                    key={item.id}
                    equipmentId={item.id as Exclude<typeof item.id, 'none'>}
                    label={item.labelKo}
                    checked={locationDraft.propIds.includes(
                      item.id as Exclude<typeof item.id, 'none'>,
                    )}
                    onChange={() =>
                      setLocationDraft({
                        ...locationDraft,
                        propIds: locationDraft.propIds.includes(
                          item.id as Exclude<typeof item.id, 'none'>,
                        )
                          ? locationDraft.propIds.filter((id) => id !== item.id)
                          : [...locationDraft.propIds, item.id as Exclude<typeof item.id, 'none'>],
                      })
                    }
                  />
                ))}
              </div>
            </fieldset>
            <label>
              장소 메모
              <textarea
                maxLength={2000}
                value={locationDraft.notes}
                onChange={(e) => setLocationDraft({ ...locationDraft, notes: e.target.value })}
              />
            </label>
          </details>
          <div className="schedule-actions">
            <button type="submit" className="btn-primary">
              {locationForClassDate ? '저장 후 수업 추가' : '장소 저장'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => closeLocations()}>
              닫기
            </button>
          </div>
          {locationDraft.id && (
            <div className="schedule-delete">
              {data.classes.some((item) => item.locationId === locationDraft.id) ||
              data.exceptions.some(
                (item) => 'locationId' in item && item.locationId === locationDraft.id,
              ) ? (
                <p className="muted">
                  일정이나 휴무에 사용 중인 장소예요. 장소를 바꾼 뒤 삭제하세요.
                </p>
              ) : confirmDelete === locationDraft.id ? (
                <>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      if (
                        commit(
                          {
                            ...data,
                            locations: data.locations.filter(
                              (item) => item.id !== locationDraft.id,
                            ),
                          },
                          '장소를 삭제했습니다.',
                        )
                      )
                        setLocationDraft(newLocation());
                    }}
                  >
                    장소 삭제 확인
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setConfirmDelete('')}
                  >
                    삭제 취소
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setConfirmDelete(locationDraft.id)}
                >
                  장소 삭제
                </button>
              )}
            </div>
          )}
        </form>
      </LightDismissDialog>

      <LightDismissDialog
        open={!!moveDraft}
        onClose={() => closeMove()}
        title="회차 변경"
        subtitle="원래 반복은 유지하고 선택한 한 회차만 바꿉니다."
        maxWidth="600px"
      >
        {moveDraft && (
          <form ref={moveFormRef} className="schedule-form" onSubmit={saveMove}>
            {formError && (
              <p className="schedule-warning" role="alert">
                {formError}
              </p>
            )}
            <p>원래 회차: {formatScheduleDate(moveDraft.originalDate)}</p>
            <label>
              변경 날짜
              <input
                type="date"
                required
                value={moveDraft.date}
                onChange={(e) => setMoveDraft({ ...moveDraft, date: e.target.value })}
              />
            </label>
            {renderTimeFields(moveDraft, (patch) => setMoveDraft({ ...moveDraft, ...patch }))}
            <label>
              변경 장소
              <select
                required
                value={moveDraft.locationId}
                onChange={(e) => setMoveDraft({ ...moveDraft, locationId: e.target.value })}
              >
                {data.locations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.alias}
                  </option>
                ))}
              </select>
            </label>
            <label>
              변경 메모
              <textarea
                maxLength={2000}
                value={moveDraft.reason}
                onChange={(e) => setMoveDraft({ ...moveDraft, reason: e.target.value })}
              />
            </label>
            <div className="schedule-actions">
              <button type="submit" className="btn-primary">
                회차 변경 저장
              </button>
              <button type="button" className="btn-secondary" onClick={() => closeMove()}>
                닫기
              </button>
            </div>
          </form>
        )}
      </LightDismissDialog>
      <LightDismissDialog
        open={!!closedDraft}
        onClose={() => closeClosed()}
        title="휴무 등록"
        maxWidth="600px"
      >
        {closedDraft && (
          <form ref={closedFormRef} className="schedule-form" onSubmit={saveClosed}>
            {formError && (
              <p className="schedule-warning" role="alert">
                {formError}
              </p>
            )}
            <label>
              휴무 날짜
              <input
                type="date"
                required
                value={closedDraft.date}
                onChange={(e) => {
                  closedDraftDirtyRef.current = true;
                  setClosedDraft({ ...closedDraft, date: e.target.value });
                }}
              />
            </label>
            <label>
              휴무 장소
              <select
                value={closedDraft.locationId}
                onChange={(e) => {
                  closedDraftDirtyRef.current = true;
                  setClosedDraft({ ...closedDraft, locationId: e.target.value });
                }}
              >
                <option value="">모든 장소</option>
                {data.locations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.alias}
                  </option>
                ))}
              </select>
            </label>
            <label>
              휴무 메모
              <textarea
                maxLength={2000}
                value={closedDraft.reason}
                onChange={(e) => {
                  closedDraftDirtyRef.current = true;
                  setClosedDraft({ ...closedDraft, reason: e.target.value });
                }}
              />
            </label>
            <p className="muted">
              해당 날짜의 수업을 휴무로 표시합니다. 원본 일정은 남아 있으며 휴무를 해제하면
              돌아옵니다.
            </p>
            <div className="schedule-actions">
              <button type="submit" className="btn-primary">
                휴무 저장
              </button>
              <button type="button" className="btn-secondary" onClick={() => closeClosed()}>
                닫기
              </button>
            </div>
          </form>
        )}
      </LightDismissDialog>
      {scheduleRehearsalTarget && (
        <Suspense fallback={null}>
          <LazySequenceGlbRehearsalDialog
            open={Boolean(scheduleRehearsalTarget)}
            onClose={() => setScheduleRehearsalTarget(null)}
            sequenceTitle={scheduleRehearsalTarget.sequenceTitle}
            sequenceSubtitle={scheduleRehearsalTarget.sequenceSubtitle}
            steps={scheduleRehearsalTarget.steps}
            exercises={exercises}
            reformerBrand={reformerBrand}
            targetMinutes={scheduleRehearsalTarget.targetMinutes}
            defaultVoiceEnabled
            onStartLiveStage={scheduleRehearsalTarget.onStartStage}
            dataTestId="schedule-sequence-glb-rehearsal"
          />
        </Suspense>
      )}
    </section>
  );
};
