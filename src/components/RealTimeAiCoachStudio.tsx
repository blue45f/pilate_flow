import { useMemo, useState } from 'react';
import {
  Activity,
  Camera,
  ChevronDown,
  Film,
  Plus,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { GroupPoseCoachView } from './GroupPoseCoachView';
import { LightDismissDialog } from './LightDismissDialog';
import { APPARATUS_LABELS, INITIAL_EXERCISES } from '../data/pilatesCatalog';
import { resolveFullUnifiedExercisePool } from '../data/completePilatesSpecialtyRepertoire';
import { usePilatesStore } from '../store/usePilatesStore';
import type { LayerMode, PilatesExercise } from '../types/pilates';
import { matchesDiscoverySearch } from '../utils/discoverySearch';
import { isImeComposing } from '../utils/imeGuard';
import { getOrBuildUltraFastSoaIndex } from '../utils/ultraFastSoaIndex';
import {
  AI_COACH_NON_MEDICAL_NOTICE_KO,
  buildExerciseAiCoachProfile,
  loadAiCoachPracticeLogs,
  saveAiCoachPracticeLog,
} from '../utils/realtimeAiCoachEngine';
import type { WebcamPrivacyFilterMode } from '../utils/telePilatesAndCoPilotEngine';
import type { MemberCoreBalance5MinMatPoint } from '../utils/memberHomeCareRecap';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import { PoseLens } from '../features/poseLens/PoseLens';
import { PracticeStage } from '../features/poseLens/PracticeStage';
import { useCoachMedia } from '../features/poseLens/useCoachMedia';
import { suggestedJoint, type Joint, type Motion } from '../features/poseLens/motion';
import '../styles/realtime-ai-coach.css';
import '../styles/tele-pilates-copilot.css';
import '../features/poseLens/pose-lens.css';

export type CoachMode = 'simulator' | 'camera' | 'recorded';

export interface RealTimeAiCoachStudioProps {
  readonly initialExercise?: PilatesExercise | null;
  readonly initialMode?: CoachMode;
  readonly initialPrivacyMode?: WebcamPrivacyFilterMode;
  readonly activeStepIndex?: number;
  readonly audienceMode?: 'instructor' | 'member';
  readonly homeCareCoreBalancePoint?: MemberCoreBalance5MinMatPoint | null;
  readonly onApplyLayerToStep?: (stepIndex: number, layer: LayerMode) => void;
  readonly onAppendNoteToStep?: (stepIndex: number, noteLine: string) => void;
  readonly onSelectExercise?: (exercise: PilatesExercise) => void;
}

const modes = [
  ['simulator', '시범', Activity],
  ['camera', '카메라', Camera],
  ['recorded', '영상', Film],
] as const;

export function RealTimeAiCoachStudio({
  initialExercise,
  initialMode = 'simulator',
  initialPrivacyMode = 'mirror',
  activeStepIndex,
  audienceMode = 'instructor',
  homeCareCoreBalancePoint: care,
  onApplyLayerToStep,
  onAppendNoteToStep,
  onSelectExercise,
}: RealTimeAiCoachStudioProps) {
  const exercises = usePilatesStore((s) => s.exercises);
  const steps = usePilatesStore((s) => s.activeSteps);
  const append = usePilatesStore((s) => s.appendExerciseToSequence);
  const pool = useMemo(() => resolveFullUnifiedExercisePool(exercises), [exercises]);
  const byId = useMemo(() => new Map(pool.map((item) => [item.id, item])), [pool]);
  const [exercise, setExercise] = useState(
    () => initialExercise ?? exercises[0] ?? INITIAL_EXERCISES[0],
  );
  const profile = useMemo(() => buildExerciseAiCoachProfile(exercise), [exercise]);
  const [mode, setMode] = useState<CoachMode>(initialMode);
  const [joint, setJoint] = useState<Joint>(() => suggestedJoint(exercise));
  const [privacy, setPrivacy] = useState(initialPrivacyMode);
  const [picker, setPicker] = useState(false);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState(false);
  const [message, setMessage] = useState('');
  const [logs, setLogs] = useState(loadAiCoachPracticeLogs);
  const media = useCoachMedia(() => setMode('recorded'));
  const matched = useMemo(() => {
    if (!picker) return [];
    const q = query.trim().toLowerCase();
    if (!q) return pool.slice(0, 36);
    const index = getOrBuildUltraFastSoaIndex(pool);
    const results: PilatesExercise[] = [];
    for (let i = 0; i < pool.length && results.length < 48; i++) {
      const item = pool[i];
      if (
        (q.length >= 2 && index.normalizedBlob[i]?.includes(q)) ||
        matchesDiscoverySearch(
          [
            item.nameKo,
            item.nameEn,
            APPARATUS_LABELS[item.apparatus].ko,
            ...item.targetMuscles,
            ...item.cues,
          ],
          q,
        )
      )
        results.push(item);
    }
    return results;
  }, [picker, query, pool]);

  function switchMode(value: CoachMode) {
    if (mode === value) return;
    setPicker(false);
    setGroup(false);
    setMessage('');
    setMode(value);
    if (value === 'camera') void media.start();
    else media.stop();
  }

  function choose(item: PilatesExercise) {
    if (item.id !== exercise.id) {
      setExercise(item);
      setJoint(suggestedJoint(item));
      setMessage('');
      onSelectExercise?.(item);
    }
    setPicker(false);
    setQuery('');
  }

  function add() {
    ensureWorldExercisesInStore([exercise]);
    const count = usePilatesStore.getState().activeSteps.length;
    append(exercise.id, exercise.blockCategory);
    const current = usePilatesStore.getState();
    setMessage(
      current.activeSteps.length === count + 1
        ? '수업 마지막에 담았습니다.'
        : (current.generationError ?? '수업의 기구와 난이도를 확인하세요.'),
    );
  }

  function save(note: string, motion?: Motion): string {
    const entry = saveAiCoachPracticeLog({
      exerciseId: exercise.id,
      exerciseNameKo: exercise.nameKo,
      apparatusKo: profile.apparatusKo,
      mode,
      completedReps: motion
        ? Math.max(
            motion.left.angle === null ? 0 : motion.left.count,
            motion.right.angle === null ? 0 : motion.right.count,
          )
        : 0,
      completedSets: 0,
      avgFormScore: null,
      avgSymmetryScore: null,
      avgTempoScore: null,
      recommendedLayer: null,
      summaryNoteKo: note,
    });
    const saved = loadAiCoachPracticeLogs();
    setLogs(saved);
    if (
      activeStepIndex !== undefined &&
      onAppendNoteToStep &&
      exercise.id === initialExercise?.id
    ) {
      onAppendNoteToStep(activeStepIndex, note);
      return '현재 수업 메모에 남겼습니다.';
    }
    return saved.some((item) => item.id === entry.id)
      ? '영상은 제외하고 관찰 기록만 저장했습니다.'
      : '저장 공간을 확인하거나 기록을 파일로 받으세요.';
  }
  const alternatives = [profile.easierAlternativeId, profile.harderAlternativeId].map((id) =>
    id ? byId.get(id) : undefined,
  );
  const observing = mode === 'camera' || (mode === 'recorded' && !!media.clip);

  return (
    <section
      className="pf-ai-coach pose-studio"
      aria-label="카메라 분석"
      data-testid="realtime-ai-coach-studio"
    >
      <header className="pose-toolbar">
        <div className="pose-modes" role="group" aria-label="관찰 방식">
          {modes.map(([id, label, Icon]) => (
            <button
              type="button"
              key={id}
              aria-pressed={mode === id}
              data-testid={'ai-coach-mode-' + id}
              onClick={() => switchMode(id)}
            >
              <Icon size={17} aria-hidden />
              {label}
            </button>
          ))}
        </div>
        <span className="pose-local">
          <ShieldCheck size={16} aria-hidden />이 기기에서만 분석
        </span>
      </header>

      {care && (
        <section
          className="pose-care"
          data-testid="ai-coach-member-core-balance-banner"
          data-chain-focus={care.focusKind}
          data-anterior-pct={care.anteriorPct}
          data-posterior-pct={care.posteriorPct}
        >
          <strong>
            {care.badgeKo} · {care.durationKo}
          </strong>
          <span data-testid="ai-coach-member-core-balance-mat-cue">
            {care.complementaryFocusKo} · {care.matchedMatExerciseNameKo} (
            {care.matchedMatBreathCueKo})
          </span>
        </section>
      )}

      <div className="pose-subject">
        <button
          type="button"
          className="pose-exercise"
          aria-expanded={picker}
          data-testid="ai-coach-open-exercise-picker"
          disabled={media.capturing}
          onClick={() => setPicker(!picker)}
        >
          <Search size={17} aria-hidden />
          <strong data-testid="ai-coach-active-exercise-name">{exercise.nameKo}</strong>
          <span>{profile.apparatusKo}</span>
          <ChevronDown size={16} aria-hidden />
        </button>
        {!observing && audienceMode === 'instructor' && (
          <button
            type="button"
            className="pose-add"
            onClick={add}
            data-testid="ai-coach-add-to-sequence"
          >
            <Plus size={16} aria-hidden />
            수업에 담기
          </button>
        )}
      </div>

      {picker && (
        <div className="pf-ai-coach__picker-panel" data-testid="ai-coach-exercise-picker">
          <label className="pf-ai-coach__search-label">
            <Search size={16} aria-hidden />
            <span className="sr-only">동작 검색</span>
            <input
              type="search"
              value={query}
              data-testid="ai-coach-exercise-search-input"
              onChange={(e) => setQuery(e.target.value)}
              placeholder="동작, 기구, 몸 부위"
              onKeyDown={(e) => {
                if (isImeComposing(e)) return;
                if (e.key === 'Enter' && matched[0]) {
                  e.preventDefault();
                  choose(matched[0]);
                }
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setPicker(false);
                }
              }}
            />
          </label>
          <div className="pf-ai-coach__picker-results" role="group" aria-label="동작 검색 결과">
            {matched.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={exercise.id === item.id}
                className="pf-ai-coach__picker-item"
                onClick={() => choose(item)}
              >
                <strong>{item.nameKo}</strong>
                <small>
                  {APPARATUS_LABELS[item.apparatus].ko} ·{' '}
                  {item.targetMuscles.slice(0, 2).join(' · ')}
                </small>
              </button>
            ))}
            {!matched.length && <p>조건에 맞는 동작이 없습니다.</p>}
          </div>
        </div>
      )}

      {media.error && (
        <p className="pose-error" role="alert">
          {media.error}
        </p>
      )}
      {message && (
        <p className="pose-notice" role="status">
          {message}
        </p>
      )}

      {observing ? (
        <PoseLens
          key={exercise.id + '-' + (mode === 'camera' ? media.camera.id : media.clip?.url)}
          joint={joint}
          setJoint={setJoint}
          cameraMode={mode === 'camera'}
          media={media}
          exercise={exercise}
          privacy={privacy}
          setPrivacy={setPrivacy}
          onSave={save}
        />
      ) : (
        <PracticeStage
          key={exercise.id + '-' + mode}
          exercise={exercise}
          profile={profile}
          sample={mode === 'recorded'}
          privacy={privacy}
          setPrivacy={setPrivacy}
          onOpen={media.playClip}
        />
      )}

      <details className="pose-details">
        <summary>
          동작 안내와 주의점
          <ChevronDown size={16} aria-hidden />
        </summary>
        <div className="pose-detail-body">
          <dl>
            {profile.checkpoints.map((p) => (
              <div key={p.id}>
                <dt>{p.labelKo}</dt>
                <dd>{p.detailKo}</dd>
              </div>
            ))}
          </dl>
          {!media.capturing && (
            <div className="pose-row">
              {alternatives.map(
                (item, i) =>
                  item && (
                    <button key={item.id} type="button" onClick={() => choose(item)}>
                      {i === 0 ? '더 쉬운 동작' : '다음 단계'} · {item.nameKo}
                    </button>
                  ),
              )}
              {activeStepIndex !== undefined &&
                onApplyLayerToStep &&
                exercise.id === initialExercise?.id && (
                  <label className="pose-select">
                    수업 난이도
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        onApplyLayerToStep(activeStepIndex, e.target.value as LayerMode);
                        setMessage('현재 수업 단계를 변경했습니다.');
                      }}
                    >
                      <option disabled value="">
                        선택
                      </option>
                      <option value="easy">쉬움</option>
                      <option value="standard">기본</option>
                      <option value="hard">심화</option>
                    </select>
                  </label>
                )}
              {observing && audienceMode === 'instructor' && (
                <button type="button" onClick={add} data-testid="ai-coach-add-to-sequence">
                  <Plus size={16} aria-hidden />
                  수업에 담기
                </button>
              )}
            </div>
          )}
          <p>{AI_COACH_NON_MEDICAL_NOTICE_KO}</p>
        </div>
      </details>
      {mode === 'simulator' && audienceMode === 'instructor' && (
        <details
          className="pose-details"
          onToggle={(e) => {
            if (!e.currentTarget.open) setGroup(false);
          }}
        >
          <summary>
            그룹 연습
            <ChevronDown size={16} aria-hidden />
          </summary>
          <button
            type="button"
            aria-pressed={group}
            data-testid="ai-coach-group-split-toggle"
            onClick={() => setGroup(!group)}
          >
            <Users size={16} aria-hidden />
            {group ? '비교 닫기' : '여러 화면 비교'}
          </button>
          {group && (
            <GroupPoseCoachView
              exerciseNameKo={exercise.nameKo}
              initialPrivacyMode={privacy}
              executedSteps={steps.length ? steps : undefined}
              exercisesById={byId}
              onSaveGroupObservationNote={(report) => setMessage(save(report.singleLineStepMemoKo))}
            />
          )}
        </details>
      )}
      {logs.length > 0 && (
        <details className="pose-details">
          <summary>
            최근 관찰 기록 · {logs.length}
            <ChevronDown size={16} aria-hidden />
          </summary>
          <ol className="pose-logs">
            {logs.slice(0, 6).map((entry) => (
              <li key={entry.id}>
                <strong>{entry.exerciseNameKo}</strong>
                <span>{entry.summaryNoteKo}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}

export interface RealTimeAiCoachDialogProps extends RealTimeAiCoachStudioProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function RealTimeAiCoachDialog({ open, onClose, ...props }: RealTimeAiCoachDialogProps) {
  if (!open) return null;
  return (
    <LightDismissDialog
      open={open}
      onClose={onClose}
      title="카메라 분석"
      maxWidth="1040px"
      className="pose-dialog"
    >
      <RealTimeAiCoachStudio
        key={(props.initialExercise?.id ?? 'default') + '-' + (props.initialMode ?? 'simulator')}
        {...props}
      />
    </LightDismissDialog>
  );
}
