import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { Copy, Download, Play } from 'lucide-react';
import {
  CURATED_50MIN_MASTER_PRESETS,
  FOUR_WEEK_PROP_CURRICULUM,
  buildMasterPresetSequenceSteps,
  buildMonthlyPropCurriculumNoticeKo,
  exportMasterPresetJson,
  resolveExerciseForMasterBlock,
} from '../../data/studioFieldPlaybooksAndPresets';
import { getActiveSequenceSaveState, usePilatesStore } from '../../store/usePilatesStore';
import { isExerciseAuthoringEligible } from '../../utils/exerciseAuthoring';
import { ensureWorldExercisesInStore } from '../../utils/registerAllStudioAdapters';
import { buildSequenceSimulation } from '../../utils/sequenceSimulation';
import { LessonTimeline } from './LessonTimeline';
import { useStudioActions } from './StudioActions';

const Preview = lazy(() =>
  import('../../components/StudioInteractive3DViewport').then((m) => ({
    default: m.StudioInteractive3DViewport,
  })),
);

type Plan = {
  initialPreset?: string;
  onOpenWorkbench?: () => void;
  onStartLiveStage?: () => void;
};
type Confirmation = {
  expected: ReturnType<typeof usePilatesStore.getState>;
  live: boolean;
};

export function StudioLessons({ initialPreset, onOpenWorkbench, onStartLiveStage }: Plan) {
  const exercises = usePilatesStore((s) => s.exercises);
  const [presetId, choose] = useState(initialPreset);
  const [index, select] = useState(0);
  const [month, setMonth] = useState('다음 달');
  const [confirmation, confirm] = useState<Confirmation>();
  const [showMotion, show] = useState(false);
  const detail = useRef<HTMLDivElement>(null);
  const { notify, copy, feedback, download } = useStudioActions();
  const preset =
    CURATED_50MIN_MASTER_PRESETS.find((p) => p.id === presetId) ?? CURATED_50MIN_MASTER_PRESETS[0]!;
  const parts = useMemo(
    () =>
      preset.blocks.map((block, order) => {
        const found =
          exercises.find((e) => e.id === block.exerciseId) ??
          resolveExerciseForMasterBlock(block, exercises);
        const exercise =
          found?.id === block.exerciseId && isExerciseAuthoringEligible(found) ? found : undefined;
        return {
          id: preset.id + '-' + order,
          kind: 'exercise' as const,
          seconds: block.durationMin * 60,
          name: exercise ? block.nameKo : '동작 확인 필요',
          exercise,
        };
      }),
    [exercises, preset],
  );
  const complete = parts.length > 0 && parts.every((part) => part.exercise);
  const selected = parts[index];
  const block = preset.blocks[index]!;
  const broadcast = preset.stationBroadcastCueSheetKo;

  function apply(live: boolean, expected?: Confirmation['expected']) {
    const state = usePilatesStore.getState();
    if (expected && expected !== state) {
      confirm(undefined);
      notify('작성 중인 수업이 바뀌었어요. 수업안을 다시 확인하세요.');
      return;
    }
    const status = getActiveSequenceSaveState(state);
    if (status === 'cross-tab-conflict' || status === 'save-failed') {
      notify('수업 만들기에서 저장 상태를 먼저 확인하세요.');
      return;
    }
    const hasTitle = !!state.activeTitle.trim() && state.activeTitle.trim() !== '새 수업';
    if (!expected && (hasTitle || state.activeSteps.length || state.activeSubtitle.trim())) {
      confirm({ expected: state, live });
      return;
    }
    confirm(undefined);
    const { steps, resolvedExercises } = buildMasterPresetSequenceSteps(preset, state.exercises);
    if (
      !complete ||
      steps.length !== preset.blocks.length ||
      resolvedExercises.some((exercise, n) => exercise.id !== preset.blocks[n]?.exerciseId)
    ) {
      notify('목록에서 찾을 수 없는 동작이 있어요. 다른 수업안을 선택하세요.');
      return;
    }
    const gate = buildSequenceSimulation(
      steps,
      parts.flatMap((part) => part.exercise ?? []),
      preset.targetMinutes,
    ).gate;
    if (live && !gate.canRehearse) {
      notify('수업 만들기에서 진행할 동작과 시간을 확인하세요.');
      return;
    }
    ensureWorldExercisesInStore(resolvedExercises);
    const store = usePilatesStore.getState();
    const result = store.applyPresetDraft(
      {
        steps,
        title: preset.titleKo,
        subtitle: preset.subtitleKo,
        targetMinutes: preset.targetMinutes,
      },
      'replace',
      store,
    );
    if (!result.success) return notify(result.message);
    if (live && onStartLiveStage) onStartLiveStage();
    else if (onOpenWorkbench) onOpenWorkbench();
    else notify('수업 만들기에 사본을 열었어요.');
  }

  return (
    <div className="studio-tool">
      {feedback}
      <h2>50분 수업안</h2>
      <label className="studio-preset">
        <select
          data-testid="os-master-preset-select"
          aria-label="50분 수업안 선택"
          value={preset.id}
          onChange={(event) => {
            choose(event.target.value);
            select(0);
            confirm(undefined);
            show(false);
            notify('');
          }}
        >
          {CURATED_50MIN_MASTER_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.badgeKo}
            </option>
          ))}
        </select>
      </label>
      <LessonTimeline
        key={preset.id}
        steps={parts}
        currentIndex={index}
        onChange={select}
        onInspect={() => {
          show(true);
          detail.current?.focus();
        }}
        inspectLabel="동작 보기"
      />
      <div ref={detail} tabIndex={-1} className="studio-instruction">
        {selected?.exercise ? (
          <>
            <h3>
              {block.phaseKo} · {block.durationMin}분
            </h3>
            <p>{block.setupKo}</p>
            <p>{block.cueKo}</p>
            {showMotion && (
              <Suspense fallback={<p>동작을 불러오는 중…</p>}>
                <Preview key={selected.exercise.id} exercise={selected.exercise} compact />
              </Suspense>
            )}
          </>
        ) : (
          <p role="alert">목록에 없는 동작이 있어요. 다른 수업안을 선택하세요.</p>
        )}
      </div>

      {confirmation ? (
        <div role="alert" className="studio-confirm">
          <p>
            작성 중인 ‘{confirmation.expected.activeTitle}’의 구성이 바뀝니다. 저장한 원본은 그대로
            남아요.
          </p>
          <div className="studio-actions">
            <button type="button" onClick={() => confirm(undefined)}>
              취소
            </button>
            <button
              type="button"
              className="studio-primary"
              onClick={() => apply(confirmation.live, confirmation.expected)}
            >
              {confirmation.live ? '바꾸고 수업 시작' : '현재 수업 바꾸기'}
            </button>
          </div>
        </div>
      ) : (
        <div className="studio-actions">
          <button
            type="button"
            className="studio-primary"
            disabled={!complete}
            data-testid="os-apply-master-preset-btn"
            onClick={() => apply(false)}
          >
            사본 편집
          </button>
          {onStartLiveStage && (
            <button type="button" disabled={!complete} onClick={() => apply(true)}>
              <Play size={16} aria-hidden />
              수업 시작
            </button>
          )}
        </div>
      )}

      <details className="studio-fold">
        <summary>전체 순서와 준비물</summary>
        <ol className="studio-list">
          {preset.blocks.map((item, n) => (
            <li key={n}>
              <button
                type="button"
                aria-pressed={index === n}
                onClick={() => {
                  select(n);
                  detail.current?.focus();
                }}
              >
                {parts[n]?.name} <small>{item.durationMin}분</small>
              </button>
            </li>
          ))}
        </ol>
        <ul>
          {preset.safetyHighlightsKo.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {broadcast && (
          <>
            <p className="studio-preview">{broadcast}</p>
            <button
              type="button"
              data-testid="os-copy-circuit-broadcast-btn"
              onClick={() => copy(broadcast)}
            >
              교대 안내 복사
            </button>
          </>
        )}
        <div className="studio-actions">
          <button
            type="button"
            disabled={!complete}
            data-testid="os-copy-preset-json-btn"
            onClick={() => copy(exportMasterPresetJson(preset, exercises))}
          >
            <Copy size={16} aria-hidden />
            수업안 복사
          </button>
          <button
            type="button"
            disabled={!complete}
            onClick={() =>
              download(
                preset.id + '.json',
                exportMasterPresetJson(preset, exercises),
                'application/json',
              )
            }
          >
            <Download size={16} aria-hidden />
            JSON 저장
          </button>
        </div>
      </details>
      <details className="studio-fold">
        <summary>4주 소도구 수업 공지</summary>
        <label>
          수업 시기
          <input value={month} onChange={(e) => setMonth(e.target.value)} maxLength={32} />
        </label>
        <ol>
          {FOUR_WEEK_PROP_CURRICULUM.map((item) => (
            <li key={item.weekKo}>
              <strong>
                {item.weekKo} · {item.propKo}
              </strong>{' '}
              {item.apparatusPairingKo}
            </li>
          ))}
        </ol>
        <button
          type="button"
          data-testid="os-copy-4week-notice-btn"
          disabled={!month.trim()}
          onClick={() => copy(buildMonthlyPropCurriculumNoticeKo(month.trim()))}
        >
          <Copy size={16} aria-hidden />
          공지 복사
        </button>
      </details>
    </div>
  );
}
