import { PostureAnatomyGuide } from './PostureAnatomyGuide';
import { lessonFor } from '../features/exerciseTheory/theory';
import { useManagedRaf } from '../hooks/useManagedRaf';
import { MovementDiagramReference } from './MovementDiagramReference';
import { StudioClinicalBriefCard } from './StudioClinicalBriefCard';
import { matchesRegisteredInstructions } from '../features/exerciseTheory/demonstration';
import { teachingView } from '../features/exerciseTheory/presentation';
import { AtelierGlbApparatusViewport } from './AtelierGlbApparatusViewport';
import { IntuitiveAnatomyGuideCard } from './IntuitiveAnatomyGuideCard';
import { ProgressionTreeCard } from './ProgressionTreeCard';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import { SpringVisualPills } from './SpringVisualPills';
import { findBusyApparatusSwap } from '../utils/apparatusAlternative';
import React, { Suspense, lazy, useMemo, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock3,
  ChevronDown,
  ExternalLink,
  FileText,
  Info,
  ListPlus,
  BookOpen,
  Plus,
} from 'lucide-react';

const ExerciseTheory = lazy(() => import('../features/exerciseTheory/ExerciseTheory'));
const ExerciseReferences = lazy(() => import('../features/exerciseReferences/ExerciseReferences'));
const LazyRealTimeAiCoachDialog = lazy(() =>
  import('./RealTimeAiCoachStudio').then((m) => ({ default: m.RealTimeAiCoachDialog })),
);
import { APPARATUS_LABELS, POSITION_LABELS } from '../data/pilatesCatalog';
import { formatPlannedMinutes } from '../utils/durationFormat';
import { ExerciseNoteFields } from './ExerciseNoteFields';
import { YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY } from '../data/refreshCatalogGuidance';
import { getMovementProvenance, getMovementVideoLink } from '../data/movementProvenance';
import { normalizeReferenceUrlPolicy } from '../features/referenceLinkPolicyCandidate';
import { EQUIPMENT_OPTIONS, getExerciseEquipment } from '../data/equipmentCatalog';
import { parseYouTubeReference } from '../schemas/pilatesSchema';
import { sourceReferenceSchema } from '../schemas/cloudBackupSchema';
import { usePilatesStore } from '../store/usePilatesStore';
import type { PilatesExercise } from '../types/pilates';
import { formatSecondsToMMSS } from '../utils/sequenceEngine';
import {
  exerciseRevision,
  getExerciseReviewState,
  isExerciseAutoEligible,
} from '../utils/exerciseReview';
import { LightDismissDialog } from './LightDismissDialog';
import type { DialogCloseRequest } from './LightDismissDialog';
import { ExerciseEvidencePanel } from './ExerciseEvidencePanel';
import { ExerciseVideoGallery } from './ExerciseVideoGallery';
import { ExercisePracticeGuide } from './ExercisePracticeGuide';
import { MotionReferencePlayer } from './MotionReferencePlayer';
import { MovementMediaGuidancePanel } from './MovementMediaGuidancePanel';
import '../styles/library.css';
import '../styles/review-usability.css';
import './YouTubeClipModal.css';

export interface YouTubePreviewModalProps {
  exercise: PilatesExercise | null;
  onClose: () => void;
  onAddToSequence?: (exerciseId: string) => { success: boolean; message?: string } | void;
}

interface ReviewDraftStatus {
  baseRevision: string;
  dirty: boolean;
}

export { YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY };

export interface YtPreviewEditDraftEntry {
  exerciseId: string;
  baseRevision: string;
  draft: PilatesExercise;
}

let hasStoredPreviewDraftInSession = false;

const makeInitialDraft = (exercise: PilatesExercise): PilatesExercise => ({
  ...exercise,
  requiredEquipment: [...(exercise.requiredEquipment ?? [exercise.apparatus])],
  props: [...exercise.props],
  cues: [...exercise.cues],
  targetMuscles: [...exercise.targetMuscles],
  spinalPlanes: [...exercise.spinalPlanes],
  layers: { ...exercise.layers },
  youtube: { ...exercise.youtube },
});

function readAllPreviewEditDrafts(): Record<string, YtPreviewEditDraftEntry> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, YtPreviewEditDraftEntry>;
  } catch {
    return {};
  }
}

function readPreviewEditDraft(exercise: PilatesExercise): PilatesExercise | null {
  const map = readAllPreviewEditDrafts();
  const entry = map[exercise.id];
  if (!entry || typeof entry !== 'object' || !entry.draft) return null;
  const baseRev = exerciseRevision(exercise);
  if (entry.baseRevision !== baseRev) return null;
  const normalizedDraft = makeInitialDraft(entry.draft);
  const initialRev = exerciseRevision(makeInitialDraft(exercise));
  if (exerciseRevision(normalizedDraft) === initialRev) return null;
  return normalizedDraft;
}

function writePreviewEditDraft(
  exerciseId: string,
  baseRevision: string,
  draft: PilatesExercise,
): void {
  if (typeof window === 'undefined') return;
  try {
    const map = readAllPreviewEditDrafts();
    map[exerciseId] = {
      exerciseId,
      baseRevision,
      draft: makeInitialDraft(draft),
    };
    hasStoredPreviewDraftInSession = true;
    window.sessionStorage.setItem(YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota / security errors
  }
}

function clearPreviewEditDraft(exerciseId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const map = readAllPreviewEditDrafts();
    if (!(exerciseId in map)) return;
    delete map[exerciseId];
    if (Object.keys(map).length === 0) {
      hasStoredPreviewDraftInSession = false;
      window.sessionStorage.removeItem(YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage errors
  }
}

usePilatesStore.subscribe((nextState, prevState) => {
  if (!hasStoredPreviewDraftInSession || nextState.exercises === prevState.exercises) return;
  const map = readAllPreviewEditDrafts();
  const ids = Object.keys(map);
  if (ids.length === 0) {
    hasStoredPreviewDraftInSession = false;
    return;
  }
  for (const id of ids) {
    const wasPresent = prevState.exercises.some((item) => item.id === id);
    const isPresent = nextState.exercises.some((item) => item.id === id);
    if (wasPresent && !isPresent) {
      clearPreviewEditDraft(id);
    }
  }
});

type PreviewStep = 1 | 2 | 'theory' | 'videos';

const PREVIEW_LEVEL_LABELS: Record<PilatesExercise['level'], string> = {
  '1.0': '기초',
  '1.5': '중급',
  '2.0': '심화',
};

const ExercisePlanningNotes: React.FC<{ exercise: PilatesExercise; pending: boolean }> = ({
  exercise,
  pending,
}) => (
  <div className="movement-detail-grid">
    <section>
      <div className="movement-detail-section-title">
        <FileText size={16} />
        <h3>{pending ? '기존 계획 메모 · 근거 미확인' : '내 강사 검토 계획 메모'}</h3>
      </div>
      <p className="movement-detail-disclaimer">
        {pending
          ? '보존된 미검토 메모입니다. 실제 수행 전 출처·기구·몸 상태를 확인하세요.'
          : '내가 확인한 계획 메타데이터입니다. 자격 인증과 개인별 적합성에 대한 외부 검증은 별개입니다.'}
      </p>
      <dl className="movement-notes">
        <div>
          <dt>자세</dt>
          <dd>{POSITION_LABELS[exercise.bodyPosition].ko}</dd>
        </div>
        <div>
          <dt>기존 부위 태그</dt>
          <dd>{exercise.targetMuscles.join(' · ') || '강사 확인 필요'}</dd>
        </div>
        <div>
          <dt>호흡 메모</dt>
          <dd>{exercise.breathPattern || '직접 확인 후 입력'}</dd>
        </div>
        <div>
          <dt>기구 설정 메모</dt>
          <dd>
            {exercise.springs === 'Bodyweight' ? '맨몸' : exercise.springs || '입력되지 않음'}
            <small>제조사·모델·사용자에 맞는 설정과 안전 장치를 직접 확인하세요.</small>
          </dd>
        </div>
      </dl>
      <ul className="movement-cue-list">
        {exercise.cues.map((cue, index) => (
          <li key={index}>{cue}</li>
        ))}
      </ul>
      <p className="movement-review-note">
        <strong>기존 주의 메모</strong>
        {exercise.precautions}
      </p>
    </section>
    <section>
      <div className="movement-detail-section-title">
        <ListPlus size={16} />
        <h3>기존 변형 메모</h3>
      </div>
      <div className="movement-layer">
        <span>부담 줄이기 · 검토할 입력값</span>
        <p>{exercise.layers.easy}</p>
      </div>
      <div className="movement-layer">
        <span>기본 계획 · 검토할 입력값</span>
        <p>{exercise.layers.standard}</p>
      </div>
      <div className="movement-layer">
        <span>확장 · 검토할 입력값</span>
        <p>{exercise.layers.hard}</p>
      </div>
      <p className="muted movement-layer-note">개인별 적용과 난이도는 실제 강사가 결정합니다.</p>
    </section>
  </div>
);

const LocalInstructorReview: React.FC<{
  exercise: PilatesExercise;
  initialRestoredDraft: PilatesExercise | null;
  reviewerAlias: string;
  onReviewerAliasChange: (alias: string) => void;
  editorOpen: boolean;
  onEditorOpenChange: (open: boolean) => void;
  canAddToSequence: boolean;
  onDraftStatusChange: (status: ReviewDraftStatus, draft: PilatesExercise) => void;
  onDraftSaved: (approved: boolean) => void;
}> = ({
  exercise,
  initialRestoredDraft,
  reviewerAlias,
  onReviewerAliasChange,
  editorOpen,
  onEditorOpenChange,
  canAddToSequence,
  onDraftStatusChange,
  onDraftSaved,
}) => {
  const state = getExerciseReviewState(exercise);
  const [allConditionsReviewed, setAllConditionsReviewed] = useState(false);
  const [error, setError] = useState('');
  const editorRef = useRef<HTMLDivElement>(null);
  const [initialDraftRevision] = useState(() => exerciseRevision(makeInitialDraft(exercise)));
  const [fromLibrary] = useState(
    () =>
      matchesRegisteredInstructions(exercise) &&
      !usePilatesStore.getState().exercises.some((item) => item.id === exercise.id),
  );
  const [draft, setDraft] = useState<PilatesExercise>(
    () => initialRestoredDraft ?? makeInitialDraft(exercise),
  );
  const baseRevision = exerciseRevision(exercise);
  const draftChanged = exerciseRevision(draft) !== initialDraftRevision;
  const updateDraft = (next: PilatesExercise) => {
    setDraft(next);
    const isDirty = exerciseRevision(next) !== initialDraftRevision;
    if (isDirty) {
      writePreviewEditDraft(exercise.id, baseRevision, next);
    } else {
      clearPreviewEditDraft(exercise.id);
    }
    onDraftStatusChange({ baseRevision, dirty: isDirty }, next);
    setAllConditionsReviewed(false);
    setError('');
  };
  const flagSection = (section: 'settings' | 'gear' | 'video', message: string) => {
    const area = editorRef.current?.querySelector<HTMLDetailsElement>(`[data-note="${section}"]`);
    if (area) area.open = true;
    setError(message);
  };
  const saveReview = (approve: boolean) => {
    setError('');
    const stored = usePilatesStore.getState().exercises.find((item) => item.id === exercise.id);
    // Preview does not install a record. Only a known, untouched library entry can be added here.
    const current = stored ?? (fromLibrary ? exercise : undefined);
    if (!current || exerciseRevision(current) !== exerciseRevision(exercise)) {
      setError('동작 정보가 바뀌었습니다. 변경된 전체 내용을 다시 확인해 주세요.');
      return;
    }
    if (
      draft.nameKo.trim().length < 2 ||
      !Number.isFinite(draft.defaultDurationMin) ||
      draft.defaultDurationMin < 0.5 ||
      draft.defaultDurationMin > 20
    ) {
      flagSection('settings', '동작 이름은 두 글자 이상, 시간은 30초에서 20분 사이로 적어 주세요.');
      return;
    }
    if (!draft.requiredEquipment?.length || !draft.props.length) {
      flagSection(
        'gear',
        '기구와 소도구를 골라 주세요. 따로 쓰는 소도구가 없으면 ‘소도구 없음’을 고르세요.',
      );
      return;
    }
    const reference = draft.youtube.url.trim() ? parseYouTubeReference(draft.youtube.url) : null;
    if (draft.youtube.url.trim() && !reference) {
      flagSection('video', '유튜브 영상 주소를 확인하거나 비워 주세요.');
      return;
    }
    if (!Number.isFinite(draft.youtube.startSec) || draft.youtube.startSec < 0) {
      flagSection('video', '시작 시간은 0초부터 입력할 수 있어요.');
      return;
    }
    if (
      draft.youtube.endSec !== undefined &&
      (!Number.isFinite(draft.youtube.endSec) || draft.youtube.endSec <= draft.youtube.startSec)
    ) {
      flagSection('video', '끝 시간은 시작 시간보다 뒤로 정해 주세요.');
      return;
    }
    const edited: PilatesExercise = {
      ...current,
      ...draft,
      favoriteTag: current.favoriteTag,
      review: current.review,
      nameKo: draft.nameKo.trim(),
      cues: draft.cues.map((cue) => cue.trim()).filter(Boolean),
      youtube: {
        ...draft.youtube,
        videoId: reference?.videoId || '',
        url: draft.youtube.url.trim(),
      },
    };
    if (approve) {
      const alias = reviewerAlias.trim();
      if (!alias || alias.length > 80) {
        setError('검토한 강사 별칭을 1–80자로 입력해 주세요.');
        return;
      }
      if (!allConditionsReviewed) {
        setError('실제 전체 검토를 마친 경우 확인란을 선택해 주세요.');
        return;
      }
      if (!edited.cues.length || !edited.precautions.trim()) {
        setError('수업에서 건넬 말과 주의할 점을 적어 주세요.');
        return;
      }
      edited.review = {
        status: 'approved',
        reviewerAlias: alias,
        reviewedAt: new Date().toISOString(),
        revision: exerciseRevision(edited),
        scope: 'planning-metadata',
        credentialVerified: false,
      };
    }
    usePilatesStore.setState((store) => ({
      exercises: stored
        ? store.exercises.map((item) => (item.id === current.id ? edited : item))
        : [...store.exercises, edited],
    }));
    clearPreviewEditDraft(exercise.id);
    setDraft(edited);
    onDraftStatusChange({ baseRevision: exerciseRevision(edited), dirty: false }, edited);
    onDraftSaved(approve);
    setAllConditionsReviewed(false);
  };
  const { scheduleRaf } = useManagedRaf();
  const missingNote = !draft.cues.some((cue) => cue.trim())
    ? {
        field: 'cues',
        message: '수업에서 건넬 말을 한 줄 이상 적어 주세요.',
        action: '수업에서 건넬 말 쓰기',
      }
    : !draft.precautions.trim()
      ? {
          field: 'precautions',
          message: '검토를 기록하려면 주의할 점을 먼저 적어 주세요.',
          action: '주의할 점 쓰기',
        }
      : null;
  const reviewRecorded = state === 'approved' && !draftChanged;
  const nextStep = reviewRecorded
    ? canAddToSequence
      ? '검토를 마쳤어요. 수업안에 추가할 수 있어요.'
      : '검토를 마쳤어요.'
    : (missingNote?.message ??
      (!reviewerAlias.trim()
        ? '검토한 강사의 별칭을 적어 주세요.'
        : !allConditionsReviewed
          ? '확인을 마쳤다면 아래에 표시해 주세요.'
          : '이제 검토 기록을 저장할 수 있어요.'));
  const focusMissingNote = () => {
    if (!missingNote) return;
    onEditorOpenChange(true);
    scheduleRaf(() =>
      editorRef.current
        ?.querySelector<HTMLTextAreaElement>(`[data-review-field="${missingNote.field}"]`)
        ?.focus(),
    );
  };
  return (
    <section
      className={`local-instructor-review exercise-memo review-${state}`}
      aria-label="내 강사 검토"
    >
      <form noValidate onSubmit={(event) => event.preventDefault()}>
        <ExerciseNoteFields
          draft={draft}
          onChange={updateDraft}
          editorRef={editorRef}
          showVideo={Boolean(
            initialRestoredDraft &&
            (initialRestoredDraft.youtube.url.trim() ||
              initialRestoredDraft.youtube.startSec ||
              initialRestoredDraft.youtube.endSec),
          )}
        >
          <div className="exercise-memo-actions">
            {error && (
              <p className="library-form-error" role="alert">
                {error}
              </p>
            )}
            <button
              type="button"
              className="btn-primary"
              data-review-action="save-memo"
              onClick={() => saveReview(false)}
            >
              메모 저장
            </button>
          </div>
        </ExerciseNoteFields>
        <details className="exercise-note-more" data-note="approval" open={editorOpen}>
          <summary
            onClick={(event) => {
              event.preventDefault();
              onEditorOpenChange(!editorOpen);
            }}
          >
            내 검토 기록 <ChevronDown size={16} aria-hidden />
          </summary>
          {reviewRecorded && (
            <>
              <h3 className="local-review-approved-label">
                <CheckCircle2 size={16} aria-hidden /> 내 강사 검토 기록
              </h3>
              <dl>
                <div>
                  <dt>강사 별칭</dt>
                  <dd>{exercise.review?.reviewerAlias}</dd>
                </div>
                <div>
                  <dt>기록 시각</dt>
                  <dd>
                    {exercise.review?.reviewedAt
                      ? new Date(exercise.review.reviewedAt).toLocaleString('ko-KR')
                      : ''}
                  </dd>
                </div>
              </dl>
            </>
          )}
          {(state === 'stale' || (state === 'approved' && draftChanged)) && (
            <p>마지막 검토 후 수정한 내용이 있어요. 바뀐 부분을 다시 확인해 주세요.</p>
          )}
          <p>시범과 원문을 보며 자세, 기구 설정, 난이도와 시간, 주의할 점을 확인하세요.</p>
          <div className="local-review-progress" role="status" aria-live="polite">
            <p>{nextStep}</p>
            {!reviewRecorded && missingNote && (
              <button type="button" className="local-review-next-action" onClick={focusMissingNote}>
                {missingNote.action}
              </button>
            )}
          </div>
          <label className="form-field">
            <span>강사 별칭</span>
            <input
              value={reviewerAlias}
              onChange={(event) => {
                onReviewerAliasChange(event.target.value);
                setAllConditionsReviewed(false);
              }}
              maxLength={80}
              autoComplete="off"
              placeholder="실명 대신 별칭을 사용할 수 있어요"
              required
            />
          </label>
          <label className="local-review-consent">
            <input
              type="checkbox"
              checked={allConditionsReviewed}
              onChange={(event) => setAllConditionsReviewed(event.target.checked)}
            />
            동작과 수업 조건을 모두 직접 확인했어요.
          </label>
          <p className="local-review-scope">
            수업 준비용 개인 기록이에요. 자격 인증이나 의학적 승인을 뜻하지 않아요.
          </p>
          <button
            type="button"
            onClick={() => saveReview(true)}
            className="btn-primary"
            disabled={!reviewerAlias.trim() || !allConditionsReviewed}
          >
            <CheckCircle2 size={16} aria-hidden /> 메모와 검토 기록 저장
          </button>
        </details>
      </form>
    </section>
  );
};

const MovementDetails: React.FC<{
  exercise: PilatesExercise;
  onClose: () => void;
  onAddToSequence?: (exerciseId: string) => { success: boolean; message?: string } | void;
  reviewDraftStatus: ReviewDraftStatus | null;
  onDraftStatusChange: (status: ReviewDraftStatus) => void;
}> = ({
  exercise: selectedExercise,
  onClose,
  onAddToSequence,
  reviewDraftStatus,
  onDraftStatusChange,
}) => {
  const exercise = usePilatesStore(
    (store) => store.exercises.find((item) => item.id === selectedExercise.id) || selectedExercise,
  );
  const approved = isExerciseAutoEligible(exercise);
  const activeSteps = usePilatesStore((store) => store.activeSteps);
  const alreadyInSequence = activeSteps.some((step) => step.exerciseId === exercise.id);
  const [restoredDraft, setRestoredDraft] = useState<PilatesExercise | null>(() =>
    readPreviewEditDraft(exercise),
  );
  const [draftRestoredNotice, setDraftRestoredNotice] = useState<boolean>(
    () => restoredDraft !== null,
  );
  const [draftResetVersion, setDraftResetVersion] = useState(0);
  const [previewStep, setPreviewStep] = useState<PreviewStep>(() => (restoredDraft ? 2 : 1));
  const [aiCoachOpen, setAiCoachOpen] = useState(false);
  const [motionLabOpen, setMotionLabOpen] = useState(false);
  const [voiceGuideOpen, setVoiceGuideOpen] = useState(false);
  const [reviewerAlias, setReviewerAlias] = useState('');
  const [reviewEditorOpen, setReviewEditorOpen] = useState(false);
  const latestDraft = useRef<PilatesExercise | null>(restoredDraft);
  const [savedMessage, setSavedMessage] = useState('');
  const [additionError, setAdditionError] = useState('');
  const navRef = useRef<HTMLElement>(null);
  const videoSectionRef = useRef<HTMLElement>(null);
  const lesson = lessonFor(exercise);
  const { demo, observe, illustrate, setup } = teachingView(exercise);
  const showEquipmentTools = !observe && !illustrate && !setup;
  const unsavedDescriptionId = React.useId();
  const currentRevision = exerciseRevision(exercise);
  const hasUnsavedReview =
    reviewDraftStatus?.baseRevision === currentRevision && reviewDraftStatus.dirty;
  const navigatePreviewStep = (nextStep: PreviewStep) => {
    setPreviewStep(nextStep);

    const nav = navRef.current;
    if (nav && !nav.contains(document.activeElement)) {
      nav
        .querySelector<HTMLButtonElement>(`button[data-to="${nextStep}"]`)
        ?.focus({ preventScroll: true });
    }
    nav?.scrollIntoView?.({ block: 'nearest' });
  };
  React.useLayoutEffect(() => {
    if (previewStep === 'videos') videoSectionRef.current?.focus({ preventScroll: true });
  }, [previewStep]);
  const handleResetRestoredDraft = () => {
    clearPreviewEditDraft(exercise.id);
    latestDraft.current = null;
    setSavedMessage('');
    setRestoredDraft(null);
    setDraftRestoredNotice(false);
    setDraftResetVersion((version) => version + 1);
    onDraftStatusChange({ baseRevision: currentRevision, dirty: false });
  };
  const source = getMovementProvenance(exercise);
  const primarySourceResult = sourceReferenceSchema.safeParse(exercise.sourceReference);
  const primarySource = primarySourceResult.success ? primarySourceResult.data : null;
  const hasOptionalVideo = Boolean(exercise.youtube.url.trim());
  const showVideoSource =
    hasOptionalVideo || (!primarySource && !exercise.id.startsWith('ex-custom-own-'));
  const rawLink = getMovementVideoLink(exercise);
  const { startSec, endSec } = exercise.youtube;
  const safeStart = Math.max(0, Math.floor(startSec || 0));
  const safeEnd = endSec && endSec > safeStart ? Math.floor(endSec) : null;
  const linkPolicy = rawLink
    ? normalizeReferenceUrlPolicy(rawLink, {
        startSec: safeStart,
        endSec: safeEnd,
      })
    : null;
  const link = linkPolicy?.canonicalExternalUrl ?? rawLink;
  const storeExercises = usePilatesStore((store) => store.exercises);
  const busySwapCandidate = useMemo(() => {
    if (!showEquipmentTools || exercise.apparatus === 'mat') return null;
    const included = new Set(activeSteps.map((step) => step.exerciseId));
    return findBusyApparatusSwap(exercise, storeExercises.filter((move) => !included.has(move.id)));
  }, [activeSteps, exercise, showEquipmentTools, storeExercises]);

  function addToLesson(item: PilatesExercise) {
    if (!onAddToSequence || hasUnsavedReview || activeSteps.some((step) => step.exerciseId === item.id)) return;
    setAdditionError('');
    if (matchesRegisteredInstructions(item)) ensureWorldExercisesInStore([item]);
    const result = onAddToSequence(item.id);
    if (result && !result.success) {
      setAdditionError(result.message || '동작을 담지 못했어요. 수업 조건을 확인해 주세요.');
      return;
    }
    onClose();
  }

  return (
    <div
      className="movement-detail pf-p07-clean-detail pf-unified-preview-sheet"
      data-preview-step={previewStep}
    >
      <nav
        ref={navRef}
        className="practice-guide-nav"
        aria-label="동작 상세 메뉴"
        data-testid="yt-preview-step-guide"
      >
        <button
          type="button"
          data-to="1"
          aria-label={observe ? '강사 시범 보기' : '동작 따라 하기'}
          aria-current={previewStep === 1 ? 'page' : undefined}
          onClick={() => navigatePreviewStep(1)}
        >
          {observe ? '시범 보기' : '따라 하기'}
        </button>
        <button
          type="button"
          data-to="theory"
          aria-current={previewStep === 'theory' ? 'page' : undefined}
          onClick={() => navigatePreviewStep('theory')}
        >
          <BookOpen size={16} aria-hidden /> 원리
        </button>
        <button
          type="button"
          data-to="videos"
          aria-label="참고 영상"
          aria-current={previewStep === 'videos' ? 'page' : undefined}
          onClick={() => navigatePreviewStep('videos')}
        >
          영상
        </button>
        <button
          type="button"
          data-to="2"
          aria-label="수업 메모 편집"
          aria-current={previewStep === 2 ? 'page' : undefined}
          onClick={() => navigatePreviewStep(2)}
        >
          메모
        </button>
      </nav>
      {(draftRestoredNotice || hasUnsavedReview) && (
        <div className="yt-preview-draft-recovery-banner" data-testid="yt-preview-draft-restored">
          <p className="yt-preview-draft-recovery-copy">
            <span className="yt-preview-draft-recovery-badge">
              {draftRestoredNotice ? '수정 초안 복원됨' : '저장 전 수정 초안'}
            </span>
            <span>
              {draftRestoredNotice
                ? '지난번에 적어 둔 영상 구간과 수업 메모를 불러왔어요.'
                : '이전 내용으로 돌아가려면 초안을 초기화하세요.'}
            </span>
          </p>
          <button
            type="button"
            className="btn-secondary"
            data-testid="yt-preview-draft-reset"
            onClick={handleResetRestoredDraft}
          >
            초안 초기화
          </button>
        </div>
      )}
      {previewStep === 'theory' && (
        <Suspense fallback={<p role="status">그림을 불러오는 중이에요.</p>}>
          <ExerciseTheory
            key={exercise.id}
            exercise={exercise}
            onPractice={() => navigatePreviewStep(1)}
          />
          <ExerciseReferences exercise={exercise} />
        </Suspense>
      )}
      {previewStep === 1 && (
        <div data-detail-step1-section className="pf-detail-step1-stack">
          <ExercisePracticeGuide
            showDemo
            exercise={exercise}
            lesson={lesson}
            onTheory={() => navigatePreviewStep('theory')}
          />
          {showEquipmentTools && (
            <>
              <details className="practice-equipment-view">
                <summary>
                  {exercise.apparatus === 'mat' ? '매트와 소도구 보기' : '기구 자세히 보기'}
                </summary>
                <AtelierGlbApparatusViewport
                  exercise={demo}
                  compact
                  dataTestId="movement-card-atelier-glb-viewport"
                />
              </details>
              <div className="button-row pf-unified-preview-cta-row">
                <button
                  type="button"
                  className="btn-secondary"
                  data-testid="detail-open-realtime-ai-coach-btn"
                  onClick={() => setAiCoachOpen(true)}
                >
                  <Activity size={16} strokeWidth={1.5} aria-hidden="true" />{' '}
                  {demo !== exercise ? '카메라로 기본 동작 보기' : '카메라로 내 동작 보기'}
                </button>
              </div>
            </>
          )}
          {busySwapCandidate && (
            <div className="pf-preview-busy-swap-bar" data-testid="preview-busy-apparatus-swap">
              <div>
                <span className="pf-preview-busy-swap-kicker">기구가 없을 땐 매트에서</span>
                <strong>{busySwapCandidate.nameKo}</strong>
              </div>
              {onAddToSequence && (
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={hasUnsavedReview}
                  aria-describedby={hasUnsavedReview ? unsavedDescriptionId : undefined}
                  onClick={() => addToLesson(busySwapCandidate)}
                >
                  + 대체 동작으로 담기
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {showEquipmentTools && aiCoachOpen && (
        <Suspense fallback={null}>
          <LazyRealTimeAiCoachDialog
            open={aiCoachOpen}
            onClose={() => setAiCoachOpen(false)}
            initialExercise={demo}
          />
        </Suspense>
      )}
      <div hidden={previewStep !== 2}>
        {savedMessage && (
          <p role="status" className="exercise-memo-saved">
            {savedMessage}
          </p>
        )}
        <LocalInstructorReview
          key={`${currentRevision}-${draftResetVersion}`}
          exercise={exercise}
          initialRestoredDraft={restoredDraft}
          reviewerAlias={reviewerAlias}
          onReviewerAliasChange={setReviewerAlias}
          editorOpen={reviewEditorOpen}
          onEditorOpenChange={setReviewEditorOpen}
          canAddToSequence={
            Boolean(onAddToSequence) && !alreadyInSequence && !additionError && !hasUnsavedReview
          }
          onDraftStatusChange={(status, draft) => {
            latestDraft.current = draft;
            setSavedMessage('');
            onDraftStatusChange(status);
          }}
          onDraftSaved={(approved) => {
            latestDraft.current = null;
            setSavedMessage(approved ? '메모와 검토 기록을 저장했어요.' : '메모를 저장했어요.');
            setRestoredDraft(null);
            setDraftRestoredNotice(false);
          }}
        />
      </div>
      {previewStep === 'videos' && (
        <section
          ref={videoSectionRef}
          tabIndex={-1}
          aria-label="영상 자료 모음"
          className="pf-preview-video-jump-target"
        >
          <Suspense fallback={null}>
            <ExerciseReferences exercise={exercise} />
          </Suspense>
          <ExerciseVideoGallery
            initialVisible={3}
            exercise={exercise}
            onUseForNoteDraft={(video) => {
              const base = (hasUnsavedReview && latestDraft.current) || makeInitialDraft(exercise);
              const nextDraft: PilatesExercise = {
                ...base,
                youtube: {
                  ...base.youtube,
                  url: video.watchUrl,
                  videoId: video.videoId,
                  channelName: video.authorName,
                  videoTitle: video.title,
                  startSec: video.startSec ?? 0,
                  ...(video.endSec !== undefined
                    ? { endSec: video.endSec }
                    : { endSec: undefined }),
                },
              };
              const isDirty =
                exerciseRevision(nextDraft) !== exerciseRevision(makeInitialDraft(exercise));
              if (isDirty) {
                writePreviewEditDraft(exercise.id, currentRevision, nextDraft);
              } else {
                clearPreviewEditDraft(exercise.id);
              }
              latestDraft.current = nextDraft;
              setSavedMessage('');
              setRestoredDraft(nextDraft);
              setDraftRestoredNotice(false);
              setDraftResetVersion((v) => v + 1);
              onDraftStatusChange({ baseRevision: currentRevision, dirty: isDirty });
              navigatePreviewStep(2);
            }}
          />
        </section>
      )}
      <div className="pf-preview-secondary-group" aria-label="보조 학습 및 출처 자료">
        <p className="pf-preview-secondary-group__heading pf-shift-left-audit-only">
          상세 가이드 · 내 검토 기록 (필요할 때 펼쳐보기)
        </p>
        {showEquipmentTools && (
          <>
            <details
              className="pf-detail-progressive-drawer"
              data-testid="detail-clinical-diagram-drawer"
            >
              <summary>
                <span>
                  {demo !== exercise ? '기본 동작 준비와 수업 지도 팁' : '기구 준비와 수업 지도 팁'}
                </span>
                <ChevronDown size={14} aria-hidden="true" />
              </summary>
              <div style={{ display: 'grid', gap: '10px', paddingTop: '8px' }}>
                {exercise.nameEn && exercise.nameKo !== exercise.nameEn && (
                  <p lang="en">{exercise.nameEn}</p>
                )}
                <div className="movement-detail-topline">
                  <span className="library-badge">
                    {getExerciseEquipment(demo)
                      .requiredEquipment.map(
                        (id) => EQUIPMENT_OPTIONS.find((item) => item.id === id)?.labelKo || id,
                      )
                      .join(' · ') || APPARATUS_LABELS[exercise.apparatus].ko}
                  </span>
                  {demo.springs && <SpringVisualPills springs={demo.springs} />}
                  <span className="library-badge">{PREVIEW_LEVEL_LABELS[exercise.level]}</span>
                  <span className="library-badge">
                    <Clock3 size={12} /> 계획 {formatPlannedMinutes(exercise.defaultDurationMin)}
                    {exercise.isUnilateral ? ' · 양쪽 포함' : ''}
                  </span>
                  <span className={`library-badge provenance-${source.kind}`}>
                    {primarySource ? '공개 자료를 참고한 내 계획 노트 · 원출처 보존' : source.label}
                  </span>
                </div>
                <StudioClinicalBriefCard exercise={demo} />
                <MovementDiagramReference exercise={demo} />
                {approved ? (
                  <ExercisePlanningNotes exercise={demo} pending={false} />
                ) : (
                  <ExercisePlanningNotes exercise={demo} pending />
                )}
              </div>
            </details>
            <details
              className="pf-detail-progressive-drawer"
              data-testid="detail-posture-anatomy-drawer"
            >
              <summary>
                <span>움직이는 부위와 비슷한 동작</span>
                <ChevronDown size={14} aria-hidden="true" />
              </summary>
              <div style={{ display: 'grid', gap: '10px', paddingTop: '8px' }}>
                <IntuitiveAnatomyGuideCard exercise={demo} />
                <PostureAnatomyGuide exercise={demo} />
                <ProgressionTreeCard
                  exercise={demo}
                  onAddExercise={(target) => {
                    ensureWorldExercisesInStore([target]);
                    usePilatesStore
                      .getState()
                      .appendExerciseToSequence(target.id, target.blockCategory);
                  }}
                />
              </div>
            </details>
            <details
              className="pf-detail-progressive-drawer"
              data-testid="detail-voice-media-drawer"
              onToggle={(event) => setVoiceGuideOpen(event.currentTarget.open)}
            >
              <summary>
                <span>{demo !== exercise ? '기본 동작 소리로 듣기' : '소리로 동작 듣기'}</span>
                <ChevronDown size={14} aria-hidden="true" />
              </summary>
              {voiceGuideOpen && (
                <div style={{ display: 'grid', gap: '10px', paddingTop: '8px' }}>
                  <MovementMediaGuidancePanel key={demo.id} exercise={demo} voiceOnly />
                  <MotionReferencePlayer
                    exercise={demo}
                    exerciseId={demo.id}
                    exerciseName={demo.nameKo}
                  />
                </div>
              )}
            </details>
            <details
              className="pending-instruction-notes pf-detail-progressive-drawer pf-shift-left-audit-only"
              onToggle={(event) => setMotionLabOpen(event.currentTarget.open)}
            >
              <summary>
                <span>
                  <Info size={15} />
                  교차 검증 모션 설계 예시 · 패턴 참고용
                </span>
                <ChevronDown size={15} />
              </summary>
              <MotionReferencePlayer mode="prototype-lab" active={motionLabOpen} />
            </details>
          </>
        )}
        <details className="optional-source-details pf-detail-progressive-drawer">
          <summary>출처·검토 상태 자세히 보기</summary>
          <ExerciseEvidencePanel exercise={exercise} />
          <section className="movement-source-panel">
            <div className="movement-detail-section-title">
              <Info size={16} />
              <h3>자료의 출처와 검토 상태</h3>
            </div>
            {primarySource ? (
              <div className="movement-primary-source">
                <p>
                  공개 자료를 참고해 직접 작성한 별도 계획 노트입니다. 원출처의 확인 상태와 내 강사
                  검토 기록은 서로 다릅니다.
                </p>
                <p className="muted">
                  노트에 보관한 기록이며 현재 출처 대조는 위 근거 패널에서 확인하세요.
                </p>
                <dl className="movement-source-fields">
                  <div>
                    <dt>원출처 제목</dt>
                    <dd>{primarySource.title}</dd>
                  </div>
                  <div>
                    <dt>발행처</dt>
                    <dd>{primarySource.publisher}</dd>
                  </div>
                  <div>
                    <dt>자료 구분</dt>
                    <dd>{primarySource.region === 'kr' ? '국내 후보' : '해외 출처'}</dd>
                  </div>
                  <div>
                    <dt>보관된 출처 확인 상태</dt>
                    <dd>
                      {primarySource.verificationStatus === 'partial-playback-checked'
                        ? '영상 부분 확인 · 동작 구간 미확인'
                        : primarySource.verificationStatus === 'official-source-checked'
                          ? '공식 출처 확인 · 운동 검수와 별개'
                          : '출처 후보 · 영상 품질 미확인'}
                    </dd>
                  </div>
                  <div>
                    <dt>출처 기록</dt>
                    <dd>
                      {primarySource.referenceId} · {primarySource.verifiedAt}
                    </dd>
                  </div>
                </dl>
                <a
                  href={primarySource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                >
                  <ExternalLink size={14} /> 보존된 원출처 열기
                </a>
                <p className="source-note-url">{primarySource.url}</p>
                <p className="muted">
                  원본 링크 전용 · 영상·이미지 복제권과 외부 임베드 허용 미확인. 원본 공개 자료는
                  전문가 미검수·자동 추천 제외 상태를 유지합니다. 관찰 시점을 동작 시작·종료
                  구간으로 옮기지 않았습니다.
                </p>
              </div>
            ) : (
              <>
                <p>{source.description}</p>
                <p className="muted">{source.rights}</p>
                {exercise.sourceReference && (
                  <p className="library-inline-warning">
                    원출처 기록의 형식을 확인해 주세요. 유효하지 않은 주소는 열지 않습니다.
                  </p>
                )}
              </>
            )}
            {source.kind !== 'original' && showVideoSource && (
              <dl className="movement-source-fields">
                <div>
                  <dt>입력된 채널명</dt>
                  <dd>{exercise.youtube.channelName || '등록되지 않음'}</dd>
                </div>
                <div>
                  <dt>입력된 영상 제목</dt>
                  <dd>{exercise.youtube.videoTitle || '등록되지 않음'}</dd>
                </div>
                <div>
                  <dt>참조 구간</dt>
                  <dd>
                    {formatSecondsToMMSS(safeStart)}
                    {safeEnd ? `–${formatSecondsToMMSS(safeEnd)}` : '부터 · 종료 미지정'}
                  </dd>
                </div>
              </dl>
            )}
            {link ? (
              <div className="movement-source-actions">
                <a href={link} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                  <ExternalLink size={14} /> 원본에서 이 구간 열기
                </a>
                <span className="muted">재생을 누르면 YouTube에 연결됩니다.</span>
              </div>
            ) : (
              source.kind !== 'original' &&
              showVideoSource && (
                <p className="library-inline-warning">
                  유효한 영상 링크가 없어 원본을 열 수 없습니다.
                </p>
              )
            )}
          </section>
        </details>
      </div>
      {onAddToSequence && (
        <div className="library-modal-footer">
          {hasUnsavedReview && (
            <p id={unsavedDescriptionId} className="movement-add-feedback" role="status">
              메모를 먼저 저장하면 수업안에 추가할 수 있어요.
            </p>
          )}
          {alreadyInSequence && !hasUnsavedReview && (
            <p className="movement-add-feedback muted" role="status">
              {approved
                ? '이미 현재 수업안에 담은 동작입니다. 창을 닫고 수업 구성을 이어가세요.'
                : '이미 수업안에 담았어요. 필요하면 수업 메모를 남겨 두세요.'}
            </p>
          )}
          {additionError && (
            <p className="movement-add-feedback status error" role="alert">
              {additionError}
            </p>
          )}
          <button
            type="button"
            className="btn-primary"
            disabled={alreadyInSequence || hasUnsavedReview}
            aria-describedby={hasUnsavedReview ? unsavedDescriptionId : undefined}
            onClick={() => addToLesson(exercise)}
          >
            <Plus size={16} />{' '}
            {hasUnsavedReview
              ? '수정 내용 저장 후 추가 가능'
              : alreadyInSequence
                ? '수업안에 추가됨'
                : '수업안에 추가'}
          </button>
        </div>
      )}
    </div>
  );
};

const MovementDetailDialog: React.FC<
  Omit<YouTubePreviewModalProps, 'exercise'> & { exercise: PilatesExercise }
> = ({ exercise, onClose, onAddToSequence }) => {
  const currentExercise = usePilatesStore(
    (store) => store.exercises.find((item) => item.id === exercise.id) || exercise,
  );
  const [reviewDraftStatus, setReviewDraftStatus] = useState<ReviewDraftStatus | null>(() => {
    const restored = readPreviewEditDraft(currentExercise);
    return restored ? { baseRevision: exerciseRevision(currentExercise), dirty: true } : null;
  });
  const [dismissalRevision, setDismissalRevision] = useState<string | null>(null);
  const { scheduleRaf } = useManagedRaf();
  const contentRef = useRef<HTMLDivElement>(null);
  const decisionRef = useRef<HTMLDivElement>(null);
  const lastReviewInput = useRef<HTMLElement | null>(null);
  const deferredClose = useRef<DialogCloseRequest['close'] | null>(null);
  const decisionTitleId = React.useId();
  const decisionDescriptionId = React.useId();
  const currentRevision = exerciseRevision(currentExercise);
  const hasUnsavedReview =
    reviewDraftStatus?.baseRevision === currentRevision && reviewDraftStatus.dirty;
  const showDismissalDecision = dismissalRevision === currentRevision && hasUnsavedReview;
  const focusReview = (save: boolean) => {
    setDismissalRevision(null);
    deferredClose.current = null;
    contentRef.current
      ?.querySelector<HTMLButtonElement>('.practice-guide-nav [data-to="2"]')
      ?.click();
    scheduleRaf(() => {
      const saveButton = contentRef.current?.querySelector<HTMLElement>(
        '[data-review-action="save-memo"]',
      );
      const previousInput = lastReviewInput.current;
      const canReturnToInput =
        previousInput?.isConnected &&
        !previousInput.closest('details:not([open]),[hidden],[inert]');
      const target = !save && canReturnToInput ? previousInput : saveButton;
      target?.focus();
    });
  };
  const beforeClose = (request: DialogCloseRequest) => {
    if (!hasUnsavedReview) return true;
    deferredClose.current = request.close;
    setDismissalRevision(currentRevision);
    scheduleRaf(() => decisionRef.current?.focus());
    return false;
  };
  return (
    <LightDismissDialog
      open
      onClose={onClose}
      onBeforeClose={beforeClose}
      title={currentExercise.nameKo}
      subtitle={`${teachingView(currentExercise).setup?.name ?? APPARATUS_LABELS[currentExercise.apparatus].ko} · ${POSITION_LABELS[currentExercise.bodyPosition].ko} · ${PREVIEW_LEVEL_LABELS[currentExercise.level]} · ${formatPlannedMinutes(currentExercise.defaultDurationMin)}${currentExercise.isUnilateral ? ' (양쪽)' : ''}`}
      className="exercise-practice-dialog"
      maxWidth="1000px"
    >
      <div
        ref={contentRef}
        onFocusCapture={(event) => {
          const target = event.target;
          if (
            target instanceof HTMLElement &&
            target.matches('input,textarea,select') &&
            target.closest('.local-instructor-review')
          )
            lastReviewInput.current = target;
        }}
      >
        {showDismissalDecision && (
          <div
            ref={decisionRef}
            className="movement-dismissal-decision"
            role="group"
            aria-labelledby={decisionTitleId}
            aria-describedby={decisionDescriptionId}
            tabIndex={-1}
          >
            <h3 id={decisionTitleId}>수정 내용을 어떻게 할까요?</h3>
            <p id={decisionDescriptionId}>
              메모를 아직 저장하지 않았어요. ‘버리고 닫기’를 누르면 이번에 고친 내용이 사라져요.
            </p>
            <div className="movement-dismissal-actions">
              <button type="button" className="btn-primary" onClick={() => focusReview(false)}>
                계속 편집
              </button>
              <button type="button" className="btn-secondary" onClick={() => focusReview(true)}>
                메모 저장으로 이동
              </button>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  clearPreviewEditDraft(currentExercise.id);
                  deferredClose.current?.();
                }}
              >
                수정 내용 버리고 닫기
              </button>
            </div>
          </div>
        )}
        <MovementDetails
          key={exercise.id}
          exercise={exercise}
          onClose={onClose}
          onAddToSequence={onAddToSequence}
          reviewDraftStatus={reviewDraftStatus}
          onDraftStatusChange={(status) => {
            setReviewDraftStatus(status);
            if (!status.dirty) {
              setDismissalRevision(null);
              deferredClose.current = null;
            }
          }}
        />
      </div>
    </LightDismissDialog>
  );
};

export const YouTubePreviewModal: React.FC<YouTubePreviewModalProps> = (props) =>
  props.exercise ? (
    <MovementDetailDialog key={props.exercise.id} {...props} exercise={props.exercise} />
  ) : null;
