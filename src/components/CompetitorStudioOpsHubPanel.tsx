import { useId, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardCheck,
  Copy,
  Download,
  Home,
  LayoutGrid,
  MessageCircle,
  Plus,
  RotateCw,
  type LucideIcon,
} from 'lucide-react';
import { APPARATUS_LABELS } from '../data/pilatesCatalog';
import {
  EQUIPMENT_OPTION_BY_ID,
  PROP_OPTION_BY_ID,
  getExerciseAvailability,
} from '../data/equipmentCatalog';
import {
  CURATED_50MIN_MASTER_PRESETS,
  SITUATIONAL_5MIN_CARE_CARDS,
  TRIAL_OBSERVATION_CHECKLIST,
  buildMasterPresetSequenceSteps,
  buildMonthlyPropCurriculumNoticeKo,
  buildPreExpiryRenewalKakaoMessage,
  deriveSpotPatchFromTrialObservations,
  exportMasterPresetJson,
  type RenewalToneMode,
} from '../data/studioFieldPlaybooksAndPresets';
import type { AnatomyVisualZone } from '../data/worldPilatesRepertoire1000';
import { useStudioActions } from '../features/classJourney/StudioActions';
import { usePilatesStore } from '../store/usePilatesStore';
import type { ApparatusType, DifficultyLevel, PilatesExercise } from '../types/pilates';
import {
  HEADREST_PREF_LABELS,
  SPRING_LOAD_PREF_LABELS,
  blankStudioSpot,
  buildBetweenClassHomeworkCard,
  buildMultiApparatusCircuitMatrix,
  buildSubstituteInstructorSpotBriefMarkdown,
  convertCircuitToSequenceSteps,
  hasStudioSpotNote,
  loadSkillMasteryMap,
  readPracticeCounts,
  readStudioSpotBook,
  recordStudioPractice,
  resolvePrimarySequenceExercise,
  resolveSkillProgressionChain,
  saveStudioSpotProfiles,
  studioMovementAllowed,
  type SpotHeadrestPref,
  type SpotSpringLoadPref,
  type StudioCare,
  type StudioMachineSpotProfile,
} from '../utils/competitorStudioOpsAndMastery';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import { getSequenceDurations, isRestStep } from '../utils/sequenceEngine';
import { stepSchema } from '../schemas/cloudBackupSchema';

export interface CompetitorStudioOpsHubPanelProps {
  readonly classTitle: string;
  readonly grouped?: boolean;
  readonly apparatus: ApparatusType | 'mixed';
  readonly level: DifficultyLevel;
  readonly dominantZone: AnatomyVisualZone;
  readonly unifiedExercises: readonly PilatesExercise[];
  readonly onNotify: (msg: string) => void;
}
type Store = ReturnType<typeof usePilatesStore.getState>;
type Draft = Parameters<Store['applyPresetDraft']>[0];
type ClassOptions = Pick<
  CompetitorStudioOpsHubPanelProps,
  'unifiedExercises' | 'level' | 'onNotify'
> & {
  inventory: Pick<Store, 'ownedEquipment' | 'ownedProps' | 'ownedApparatus'>;
};
type Notice = Pick<CompetitorStudioOpsHubPanelProps, 'onNotify'>;

const button = 'pf-intel-suite__btn';
const primary = button + ' is-primary';
const fields: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,200px),1fr))',
  gap: 10,
  minWidth: 0,
};
const field: CSSProperties = {
  width: '100%',
  minWidth: 0,
  minHeight: 44,
  padding: '8px 10px',
  border: '1px solid #d8cec8',
  borderRadius: 8,
  font: 'inherit',
  fontSize: '1rem',
  color: '#202f2b',
  background: '#fff',
};
const summary: CSSProperties = {
  minHeight: 44,
  display: 'flex',
  gap: 10,
  alignItems: 'center',
  cursor: 'pointer',
  color: '#285245',
  fontWeight: 600,
};
const stack: CSSProperties = { display: 'grid', gap: 12, minWidth: 0 };
const preview: CSSProperties = {
  margin: 0,
  padding: 12,
  whiteSpace: 'pre-wrap',
  lineHeight: 1.65,
  background: '#fffbf7',
  borderRadius: 10,
};
const muted: CSSProperties = { margin: 0, color: '#51655e', fontSize: '0.84rem', lineHeight: 1.6 };
const warning: CSSProperties = { ...muted, color: '#a54b43' };
const dataRow: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '4.5em minmax(0,1fr)',
  alignItems: 'start',
  gap: 8,
  paddingBlock: '9px',
  borderBottom: '1px solid #eadfd8',
};
const smallSummary: CSSProperties = { ...summary, display: 'list-item', paddingBlock: 12 };

function Tool({
  group,
  icon: Icon,
  title,
  meta,
  children,
}: {
  group: string;
  icon: LucideIcon;
  title: string;
  meta: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <details
      name={group}
      style={{ borderBottom: '1px solid #eadfd8', minWidth: 0 }}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary style={{ ...summary, minHeight: 58, padding: '7px 2px' }}>
        <Icon size={19} aria-hidden />
        <span style={{ flex: 1 }}>{title}</span>
        <span style={{ ...muted, fontWeight: 500 }}>{meta}</span>
        <ChevronDown
          size={17}
          aria-hidden
          style={{ transform: open ? 'rotate(180deg)' : undefined }}
        />
      </summary>
      <div style={{ ...stack, padding: '5px 2px 20px' }}>{children}</div>
    </details>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="pf-intel-suite__field" style={{ minWidth: 0 }}>
      {label}
      {children}
    </label>
  );
}

function CareChoice({
  value,
  onChange,
  label,
}: {
  value: StudioCare;
  onChange: (value: StudioCare) => void;
  label: string;
}) {
  return (
    <Field label={label}>
      <select
        style={field}
        value={value}
        onChange={(event) => onChange(event.target.value as StudioCare)}
      >
        <option value="none">기본</option>
        <option value="wrist-friendly">손바닥으로 짚는 동작 줄이기</option>
        <option value="neck-friendly">누워서 머리를 들지 않기</option>
        <option value="low-back-neutral">허리 중립 유지</option>
        <option value="prenatal-friendly">산전 수업</option>
        <option value="postnatal-core">산후 수업</option>
      </select>
    </Field>
  );
}
const individualPlan = (care: StudioCare) =>
  care === 'prenatal-friendly' || care === 'postnatal-core';
const individualNote =
  '산전·산후 수업은 자동으로 구성하지 않아요. 담당 강사와 동작을 개별로 정해 주세요.';

function ApplyPlan({
  kind,
  draft,
  exercises,
  onNotify,
}: Notice & {
  kind: 'circuit' | 'preset';
  draft: Draft;
  exercises: readonly PilatesExercise[];
}) {
  const [pending, setPending] = useState<Store | null>(null);
  const steps = usePilatesStore((state) => state.activeSteps);
  const [applied, setApplied] = useState<Store['activeSteps']>();
  const circuit = kind === 'circuit';
  function apply() {
    const current = usePilatesStore.getState();
    if (pending && pending !== current) {
      setPending(null);
      onNotify('수업이나 설정이 바뀌었어요. 내용을 다시 확인해 주세요.');
      return;
    }
    if (
      !draft.steps.length ||
      draft.steps.length !== exercises.length ||
      getSequenceDurations(draft.steps).totalSec !== draft.targetMinutes * 60 ||
      draft.steps.some((step, index) => {
        const ex = exercises[index];
        const active = current.exercises.find((item) => item.id === step.exerciseId);
        return (
          !stepSchema.safeParse(step).success ||
          step.exerciseId !== ex.id ||
          (active &&
            active !== ex &&
            !studioMovementAllowed(active, current, circuit ? '1.0' : current.activeLevel)) ||
          !studioMovementAllowed(ex, current, circuit ? '1.0' : current.activeLevel)
        );
      })
    ) {
      setPending(null);
      onNotify('동작과 보유 기구, 수업 시간을 다시 확인해 주세요.');
      return;
    }
    if (!pending && current.activeSteps.length) {
      setPending(current);
      return;
    }
    setPending(null);
    ensureWorldExercisesInStore(exercises);
    const ready = usePilatesStore.getState();
    const result = ready.applyPresetDraft(draft, 'replace', ready);
    if (result.success) setApplied(usePilatesStore.getState().activeSteps);
    onNotify(
      result.success ? `${draft.targetMinutes}분 구성을 수업 만들기에 불러왔어요.` : result.message,
    );
  }
  if (applied === steps)
    return (
      <p role="status" style={{ ...muted, display: 'flex', alignItems: 'center', gap: 6 }}>
        <Check size={16} aria-hidden />
        {draft.targetMinutes}분 구성을 수업에 반영했어요.
      </p>
    );
  if (!pending)
    return (
      <button
        type="button"
        className={primary}
        data-testid={circuit ? 'apply-circuit-matrix-btn' : 'apply-curated-50min-preset-btn'}
        onClick={apply}
      >
        {circuit ? '40분 순환 운동 불러오기' : '50분 수업 불러오기'}
      </button>
    );
  return (
    <div role="group" aria-label="기존 수업 교체" style={stack}>
      <p style={warning}>
        ‘{pending.activeTitle}’의 동작{' '}
        {pending.activeSteps.filter((step) => !isRestStep(step)).length}개를 새 구성으로 바꿀까요?
      </p>
      <div className="pf-intel-suite__actions">
        <button type="button" className={button} onClick={() => setPending(null)}>
          취소
        </button>
        <button
          type="button"
          className={primary}
          data-testid={`confirm-${kind}-replace-btn`}
          onClick={apply}
        >
          기존 수업 바꾸기
        </button>
      </div>
    </div>
  );
}

function Circuit({ unifiedExercises, level, inventory, onNotify }: ClassOptions) {
  const [care, setCare] = useState<StudioCare>('none');
  const plan = useMemo(
    () => buildMultiApparatusCircuitMatrix(level, care, unifiedExercises, inventory),
    [level, care, unifiedExercises, inventory],
  );
  const steps = useMemo(() => convertCircuitToSequenceSteps(plan), [plan]);
  const ladderUnspecified =
    inventory.ownedEquipment.includes('barrel') &&
    !inventory.ownedEquipment.includes('ladder-barrel') &&
    inventory.ownedApparatus.includes('barrel');
  const missing = plan.missingApparatus.map((app) =>
    app === 'barrel' ? '래더 바렐' : APPARATUS_LABELS[app].ko,
  );
  function addLadder() {
    const store = usePilatesStore.getState();
    if (
      store.ownedEquipment.includes('barrel') &&
      !store.ownedEquipment.includes('ladder-barrel')
    ) {
      store.toggleOwnedEquipment('ladder-barrel');
      onNotify('보유 기구에 래더 바렐을 추가했어요.');
    }
  }
  return (
    <div data-testid="multi-apparatus-circuit-section" style={stack}>
      <p style={muted}>
        본운동만 40분이에요. 준비와 마무리는 따로 잡아 주세요. 기구당 10분에 설명과 연습, 휴식,
        이동이 포함돼요.
      </p>
      <CareChoice label="순환 운동 조건" value={care} onChange={setCare} />
      {individualPlan(care) ? (
        <p role="status" style={warning}>
          {individualNote}
        </p>
      ) : missing.length ? (
        <>
          <p role="status" style={warning}>
            {ladderUnspecified && missing.length === 1
              ? '이 수업에는 래더 바렐이 필요해요. 보유한 바렐 종류를 확인해 주세요.'
              : missing.join(' · ') + '에서 사용할 수 있는 기구와 동작 조건을 확인해 주세요.'}
          </p>
          {ladderUnspecified && (
            <button
              type="button"
              className={button}
              data-testid="add-circuit-ladder-barrel-btn"
              onClick={addLadder}
            >
              <Plus size={16} aria-hidden />
              래더 바렐을 보유 기구에 추가
            </button>
          )}
        </>
      ) : (
        <>
          <ol style={{ margin: 0, padding: 0, listStyle: 'none' }} aria-label="기구 순서와 시간">
            {plan.stations.map(
              ({ apparatus, apparatusKo, stationOrder, durationMin, exercise, cueKo }) => (
                <li key={apparatus} style={dataRow}>
                  <span style={{ color: '#285245', fontWeight: 600 }}>
                    {(stationOrder - 1) * durationMin}–{stationOrder * durationMin}분
                  </span>
                  <div>
                    <strong style={{ fontWeight: 600 }}>{apparatusKo}</strong> · {exercise.nameKo}
                    <p style={muted}>
                      {cueKo}
                      {exercise.isUnilateral ? ' 양쪽을 번갈아 해요.' : ''}
                    </p>
                  </div>
                </li>
              ),
            )}
          </ol>
          <ApplyPlan
            key={care}
            kind="circuit"
            onNotify={onNotify}
            exercises={plan.stations.map((item) => item.exercise)}
            draft={{
              title: '네 기구 순환 운동 40분',
              subtitle: '본운동 · 기구당 10분, 준비와 마무리 별도',
              targetMinutes: plan.totalMinutes,
              steps,
            }}
          />
        </>
      )}
    </div>
  );
}

function Preset({ unifiedExercises, level, inventory, onNotify }: ClassOptions) {
  const [presetId, select] = useState('preset-joint-gentle-50');
  const preset =
    CURATED_50MIN_MASTER_PRESETS.find((item) => item.id === presetId) ??
    CURATED_50MIN_MASTER_PRESETS[0];
  const { steps, resolvedExercises } = useMemo(
    () => buildMasterPresetSequenceSteps(preset, unifiedExercises),
    [preset, unifiedExercises],
  );
  const { download, feedback } = useStudioActions();
  const available =
    resolvedExercises.length === preset.blocks.length &&
    resolvedExercises.every((item) => unifiedExercises.includes(item));
  const actualMinutes = getSequenceDurations(steps).totalSec / 60;
  const problems = resolvedExercises.map((item, index) => {
    const missing = getExerciseAvailability(item, inventory.ownedEquipment, inventory.ownedProps);
    const needs = [
      ...missing.missingEquipment.map((id) => EQUIPMENT_OPTION_BY_ID.get(id)?.labelKo ?? '기구'),
      ...missing.missingProps.map((id) => PROP_OPTION_BY_ID.get(id)?.labelKo ?? '소도구'),
    ];
    if (needs.length) return needs.join(' · ') + ' 필요';
    if (item.apparatus !== preset.blocks[index].fallbackApparatus) return '기구 확인 필요';
    if (Number(item.level) > Number(level)) return '수업 난이도 초과';
    return studioMovementAllowed(item, inventory, level) ? '' : '강사 확인 필요';
  });
  const canApply = available && actualMinutes === preset.targetMinutes && !problems.some(Boolean);
  return (
    <div data-testid="curated-7-master-presets-bar" style={stack}>
      <Field label="수업 고르기">
        <select style={field} value={preset.id} onChange={(event) => select(event.target.value)}>
          {CURATED_50MIN_MASTER_PRESETS.map((item) => (
            <option value={item.id} key={item.id}>
              {item.badgeKo}
            </option>
          ))}
        </select>
      </Field>
      <p style={muted}>
        {preset.subtitleKo}
        {preset.stationBroadcastCueSheetKo && ' 자리 이동도 각 단계에 포함돼요.'}
      </p>
      {available && actualMinutes === preset.targetMinutes ? (
        <>
          <ol style={{ margin: 0, padding: 0, listStyle: 'none' }} aria-label="수업 순서">
            {preset.blocks.map((block, index) => (
              <li key={block.exerciseId} style={dataRow}>
                <span>{block.durationMin}분</span>
                <div>
                  {block.phaseKo} · {block.nameKo}
                  {problems[index] && <p style={warning}>{problems[index]}</p>}
                </div>
              </li>
            ))}
          </ol>
          <details>
            <summary style={smallSummary}>수업 전 확인</summary>
            {preset.safetyHighlightsKo.map((hint) => (
              <p key={hint} style={muted}>
                {hint}
              </p>
            ))}
            {preset.stationBroadcastCueSheetKo && (
              <p style={preview}>{preset.stationBroadcastCueSheetKo}</p>
            )}
          </details>
          {!canApply && (
            <p style={warning} role="status">
              확인이 필요한 동작이 있어요. 지금은 수업안만 살펴볼 수 있어요.
            </p>
          )}
          <div className="pf-intel-suite__actions">
            {canApply && (
              <ApplyPlan
                kind="preset"
                key={preset.id}
                exercises={resolvedExercises}
                draft={{
                  title: preset.titleKo,
                  subtitle: preset.subtitleKo,
                  targetMinutes: preset.targetMinutes,
                  steps,
                }}
                onNotify={onNotify}
              />
            )}
            <button
              type="button"
              className={button}
              onClick={() =>
                download(
                  preset.titleKo + '.json',
                  exportMasterPresetJson(preset, unifiedExercises),
                  'application/json;charset=utf-8',
                )
              }
            >
              <Download size={16} aria-hidden />
              수업안 저장 (.json)
            </button>
          </div>
          {feedback}
        </>
      ) : (
        <p role="status" style={warning}>
          동작 목록과 수업 시간이 맞는지 확인해 주세요. 지금 수업은 그대로 두었어요.
        </p>
      )}
    </div>
  );
}

function Seats({
  classTitle,
  apparatus,
  onNotify,
}: Pick<CompetitorStudioOpsHubPanelProps, 'classTitle' | 'apparatus' | 'onNotify'>) {
  const [book, setBook] = useState(readStudioSpotBook);
  const [number, setNumber] = useState(() => book?.list[0]?.spotNumber ?? 1);
  const [edit, setEdit] = useState<Partial<StudioMachineSpotProfile>>({});
  const [checked, setChecked] = useState<string[]>([]);
  const [problem, setProblem] = useState('');
  const { download, feedback } = useStudioActions();
  const saved = book?.list.find((item) => item.spotNumber === number);
  if (!book || !saved)
    return (
      <p role="alert" style={warning}>
        이 기기에서 자리 메모를 읽지 못했어요. 원본은 그대로 두었어요.
      </p>
    );
  const current = { ...saved, ...edit };
  const observed = deriveSpotPatchFromTrialObservations(checked);
  const additional = observed.propPadNoteKo ?? '';
  const draft = {
    ...current,
    propPadNoteKo: additional
      ? [...new Set([...current.propPadNoteKo.split(' · '), ...additional.split(' · ')])]
          .filter(Boolean)
          .join(' · ')
      : current.propPadNoteKo,
  };
  const dirty = !!checked.length || Object.keys(edit).length > 0;
  const nextNumber = Array.from({ length: 12 }, (_, i) => i + 1).find(
    (n) => !book.list.some((spot) => spot.spotNumber === n),
  );
  const memoCount = book.list.filter(hasStudioSpotNote).length;
  function reset() {
    setChecked([]);
    setEdit({});
    setProblem('');
  }
  function save(list: readonly StudioMachineSpotProfile[], target: number, notice: string) {
    if (!book) return;
    try {
      saveStudioSpotProfiles(list, book.raw);
      setBook({ list, raw: JSON.stringify(list) });
      setNumber(target);
      reset();
      onNotify(notice);
    } catch (error) {
      setProblem(
        error instanceof Error && error.message.startsWith('다른 화면')
          ? error.message
          : '이 기기에 저장하지 못했어요. 메모를 복사한 뒤 저장 공간을 확인해 주세요.',
      );
    }
  }
  return (
    <div data-testid="studio-spot-memory-section" style={stack}>
      <div style={fields}>
        <Field label="자리 고르기">
          <select
            style={field}
            value={number}
            disabled={dirty}
            onChange={(event) => setNumber(Number(event.target.value))}
          >
            {book.list.map((spot) => (
              <option key={spot.spotNumber} value={spot.spotNumber}>
                {spot.spotNumber}번 {spot.memberAliasKo}
              </option>
            ))}
          </select>
        </Field>
        {nextNumber && (
          <button
            type="button"
            className={button}
            style={{ alignSelf: 'end' }}
            data-testid="add-studio-spot-btn"
            disabled={dirty}
            onClick={() =>
              save(
                [...book.list, blankStudioSpot(nextNumber)],
                nextNumber,
                nextNumber + '번 자리를 추가했어요.',
              )
            }
          >
            <Plus size={16} aria-hidden />
            자리 추가
          </button>
        )}
      </div>
      <p style={muted}>실명과 연락처 대신 별칭을 써 주세요. 이 기기에만 저장해요.</p>
      <div data-testid={`studio-spot-card-${number}`} style={stack}>
        <Field label="자리 별칭">
          <input
            style={field}
            value={current.memberAliasKo}
            maxLength={60}
            onChange={(event) => setEdit({ ...edit, memberAliasKo: event.target.value })}
          />
        </Field>
        <Field label="다음 수업에 참고할 내용">
          <textarea
            style={field}
            rows={2}
            value={current.propPadNoteKo}
            onChange={(event) => setEdit({ ...edit, propPadNoteKo: event.target.value })}
          />
        </Field>
        <details>
          <summary style={smallSummary}>스프링과 머리 받침</summary>
          <div style={fields}>
            <Field label="스프링">
              <select
                style={field}
                value={current.springLoadPref}
                onChange={(event) =>
                  setEdit({ ...edit, springLoadPref: event.target.value as SpotSpringLoadPref })
                }
              >
                {Object.entries(SPRING_LOAD_PREF_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="머리 받침">
              <select
                style={field}
                value={current.headrestPref}
                onChange={(event) =>
                  setEdit({ ...edit, headrestPref: event.target.value as SpotHeadrestPref })
                }
              >
                {Object.entries(HEADREST_PREF_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </details>
        <details data-testid="trial-5min-observation-section">
          <summary style={smallSummary}>첫 수업에서 살펴볼 점 · 5분</summary>
          {TRIAL_OBSERVATION_CHECKLIST.map((item) => (
            <label
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                minHeight: 44,
                paddingBlock: 6,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={checked.includes(item.id)}
                onChange={(event) =>
                  setChecked(
                    event.target.checked
                      ? [...checked, item.id]
                      : checked.filter((id) => id !== item.id),
                  )
                }
              />
              <span>
                {item.labelKo}
                {checked.includes(item.id) && (
                  <span style={{ ...muted, display: 'block' }}>{item.mappingHintKo}</span>
                )}
              </span>
            </label>
          ))}
        </details>
        {additional && <p style={preview}>메모에 추가 · {additional}</p>}
      </div>
      {problem && (
        <p role="alert" style={warning}>
          {problem}
        </p>
      )}
      <div className="pf-intel-suite__actions">
        {dirty && (
          <button
            type="button"
            className={button}
            onClick={() => {
              if (problem) {
                const fresh = readStudioSpotBook();
                setBook(fresh);
                setNumber(fresh?.list[0]?.spotNumber ?? 1);
              }
              reset();
            }}
          >
            편집 취소
          </button>
        )}
        <button
          type="button"
          className={primary}
          disabled={!dirty}
          data-testid="apply-trial-observation-btn"
          onClick={() =>
            save(
              book.list.map((item) => (item.spotNumber === number ? draft : item)),
              number,
              number + '번 자리 메모를 저장했어요.',
            )
          }
        >
          <Check size={16} aria-hidden />
          {number}번 메모 저장
        </button>
        {!dirty && (
          <button
            type="button"
            className={button}
            disabled={!memoCount}
            data-testid="export-spot-brief-btn"
            onClick={() =>
              download(
                '수업-자리-메모.md',
                buildSubstituteInstructorSpotBriefMarkdown(classTitle, apparatus, book.list),
                'text/markdown;charset=utf-8',
              )
            }
          >
            <Download size={16} aria-hidden />
            인계용 메모 저장 (.md)
          </button>
        )}
      </div>
      {feedback}
    </div>
  );
}

function Practice({ unifiedExercises, inventory, onNotify }: ClassOptions) {
  const steps = usePilatesStore((state) => state.activeSteps);
  const [selected, select] = useState('');
  const [counts, setCounts] = useState(readPracticeCounts);
  const [previous] = useState(loadSkillMasteryMap);
  const [problem, setProblem] = useState('');
  const choices = useMemo(() => {
    const byId = new Map(unifiedExercises.map((item) => [item.id, item]));
    const ids = [
      ...new Set(steps.filter((step) => !isRestStep(step)).map((step) => step.exerciseId)),
    ];
    return ids.map((id) => byId.get(id)).filter((item): item is PilatesExercise => !!item);
  }, [steps, unifiedExercises]);
  const current =
    choices.find((item) => item.id === selected) ?? resolvePrimarySequenceExercise(steps, choices);
  const chain = useMemo(
    () => current && resolveSkillProgressionChain(current, previous, unifiedExercises, inventory),
    [current, previous, unifiedExercises, inventory],
  );
  if (!current || !chain)
    return <p style={muted}>수업에 동작을 담으면 여기에서 연습 횟수를 남길 수 있어요.</p>;
  const count = counts?.[current.id] ?? 0;
  return (
    <div data-testid="aplomb-skill-mastery-section" style={stack}>
      <Field label="수업에 담은 동작">
        <select
          style={field}
          value={current.id}
          onChange={(event) => {
            select(event.target.value);
            setProblem('');
          }}
        >
          {choices.map((item) => (
            <option key={item.id} value={item.id}>
              {item.nameKo}
            </option>
          ))}
        </select>
      </Field>
      <div className="pf-intel-suite__blueprint-head">
        {counts && <strong role="status">연습 {count}회</strong>}
        <button
          type="button"
          className={primary}
          data-testid="record-skill-pass-btn"
          disabled={!counts}
          onClick={() => {
            const next = recordStudioPractice(current.id);
            if (!next) {
              setProblem('연습 횟수를 저장하지 못했어요.');
              return;
            }
            setCounts(next);
            setProblem('');
            onNotify(`${current.nameKo} 연습 ${next[current.id]}회를 기록했어요.`);
          }}
        >
          <Plus size={16} aria-hidden />
          연습 1회 기록
        </button>
      </div>
      {(!counts || problem) && (
        <p role="alert" style={warning}>
          {problem || '이 기기의 연습 기록을 읽지 못했어요.'}
        </p>
      )}
      <p style={muted}>
        이 기기에서 동작별로 세어요.{' '}
        {chain.targetPassCount > 0 && `${chain.statusLabelKo}는 따로 보관해요.`}
      </p>
      {(chain.foundation || chain.challenge) && (
        <details>
          <summary style={smallSummary}>같은 자세의 다른 동작</summary>
          {chain.foundation && <p>한 단계 쉽게 · {chain.foundation.nameKo}</p>}
          {chain.challenge && <p>한 단계 어렵게 · {chain.challenge.nameKo}</p>}
        </details>
      )}
    </div>
  );
}

function Homework({
  classTitle,
  dominantZone,
  unifiedExercises,
  inventory,
}: Pick<CompetitorStudioOpsHubPanelProps, 'classTitle' | 'dominantZone'> &
  Pick<ClassOptions, 'inventory' | 'unifiedExercises'>) {
  const [care, setCare] = useState<StudioCare>('none');
  const [cardId, select] = useState(SITUATIONAL_5MIN_CARE_CARDS[0].id);
  const card =
    SITUATIONAL_5MIN_CARE_CARDS.find((item) => item.id === cardId) ??
    SITUATIONAL_5MIN_CARE_CARDS[0];
  const { copy, download, feedback } = useStudioActions();
  const homework = useMemo(
    () =>
      buildBetweenClassHomeworkCard(classTitle, dominantZone, care, unifiedExercises, inventory),
    [classTitle, dominantZone, care, unifiedExercises, inventory],
  );
  const text = card.buildMessageKo('회원님');
  return (
    <div data-testid="between-class-homework-section" style={stack}>
      <CareChoice label="매트 복습 조건" value={care} onChange={setCare} />
      {homework.totalMinutes ? (
        <>
          <p style={preview}>{homework.shareTextKo}</p>
          <div className="pf-intel-suite__actions">
            <button
              type="button"
              className={primary}
              data-testid="export-home-routine-btn"
              onClick={() => copy(homework.shareTextKo)}
            >
              <Copy size={16} aria-hidden />
              복습 안내 복사
            </button>
            <button
              type="button"
              className={button}
              onClick={() =>
                download('매트-복습-10분.md', homework.shareTextKo, 'text/markdown;charset=utf-8')
              }
            >
              <Download size={16} aria-hidden />
              파일 저장 (.md)
            </button>
          </div>
        </>
      ) : (
        <p role="status" style={warning}>
          {individualPlan(care)
            ? individualNote
            : '매트가 있는지, 선택한 조건에 맞는 동작이 있는지 확인해 주세요.'}
        </p>
      )}
      {care === 'none' && (
        <details data-testid="situational-5min-kakao-cards">
          <summary style={smallSummary}>짧은 복습 안내 · 1~5분</summary>
          <div style={stack}>
            <Field label="언제 할까요?">
              <select style={field} value={cardId} onChange={(event) => select(event.target.value)}>
                {SITUATIONAL_5MIN_CARE_CARDS.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.badgeKo}
                  </option>
                ))}
              </select>
            </Field>
            <p style={preview}>{text}</p>
            <button
              type="button"
              className={button}
              data-testid={`copy-5min-card-${card.id}`}
              onClick={() => copy(text)}
            >
              <Copy size={16} aria-hidden />
              {card.titleKo} 복사
            </button>
          </div>
        </details>
      )}
      {feedback}
    </div>
  );
}

function MemberNotice() {
  const [tone, select] = useState<RenewalToneMode>('pure-report');
  const [values, setValues] = useState({
    name: '',
    remaining: '',
    slot: '',
    start: '',
    today: '',
    goal: '',
  });
  const { copy, feedback } = useStudioActions();
  const message = buildPreExpiryRenewalKakaoMessage({
    memberCallNameKo: values.name,
    remainingPassLabelKo: values.remaining,
    spotScheduleLabelKo: values.slot,
    masteredSkillNamesKo: [],
    initialSetupMemoryKo: values.start,
    currentSetupProgressKo: values.today,
    nextFourWeekGoalKo: values.goal,
    tone,
  });
  function input(key: keyof typeof values, label: string) {
    return (
      <Field label={label}>
        <input
          value={values[key]}
          maxLength={150}
          style={field}
          onChange={(event) => setValues({ ...values, [key]: event.target.value })}
        />
      </Field>
    );
  }
  return (
    <div data-testid="pre-expiry-renewal-kakao-section" style={stack}>
      <div style={fields}>
        <Field label="안내 목적">
          <select
            style={field}
            value={tone}
            onChange={(event) => select(event.target.value as RenewalToneMode)}
          >
            <option value="pure-report">수업 복습</option>
            <option value="gentle-slot">다음 수업 일정</option>
            <option value="early-benefit">재등록 문의</option>
          </select>
        </Field>
        {input('name', '부를 이름')}
        {input('remaining', '남은 수강권')}
        {input('slot', '수업 시간과 자리')}
      </div>
      <details>
        <summary style={smallSummary}>수업 내용 추가</summary>
        <div style={stack}>
          {input('start', '첫 수업')}
          {input('today', '이번 수업')}
          {input('goal', '다음 목표')}
        </div>
      </details>
      <p style={preview}>{message}</p>
      <button
        type="button"
        className={primary}
        data-testid="copy-pre-expiry-renewal-kakao-btn"
        onClick={() => copy(message)}
      >
        <Copy size={16} aria-hidden />
        회원 안내 복사
      </button>
      {feedback}
    </div>
  );
}

function MonthlyPlan() {
  const [month, setMonth] = useState('다음 달');
  const { copy, feedback } = useStudioActions();
  const message = buildMonthlyPropCurriculumNoticeKo(month);
  return (
    <div style={stack}>
      <Field label="안내할 달">
        <select style={field} value={month} onChange={(event) => setMonth(event.target.value)}>
          <option>다음 달</option>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i}>{i + 1}월</option>
          ))}
        </select>
      </Field>
      <p style={preview}>{message}</p>
      <button
        type="button"
        className={primary}
        data-testid="copy-4week-prop-notice-btn"
        onClick={() => copy(message)}
      >
        <Copy size={16} aria-hidden />
        4주 일정 복사
      </button>
      {feedback}
    </div>
  );
}

function ToolSection({
  group,
  icon,
  title,
  meta,
  children,
  grouped,
}: Parameters<typeof Tool>[0] & { grouped?: boolean }) {
  return grouped ? (
    <Tool group={group} icon={icon} title={title} meta={meta}>
      {children}
    </Tool>
  ) : (
    <>{children}</>
  );
}

export function CompetitorStudioOpsHubPanel(props: CompetitorStudioOpsHubPanelProps) {
  const group = useId();
  const sectionGroup = props.grouped ? group + '-sections' : group;
  const ownedEquipment = usePilatesStore((state) => state.ownedEquipment);
  const ownedApparatus = usePilatesStore((state) => state.ownedApparatus);
  const ownedProps = usePilatesStore((state) => state.ownedProps);
  const inventory = useMemo(
    () => ({ ownedEquipment, ownedApparatus, ownedProps }),
    [ownedEquipment, ownedApparatus, ownedProps],
  );
  const common = { ...props, inventory };
  return (
    <div
      className="pf-intel-suite__auto-wrap"
      data-testid="competitor-studio-ops-hub"
      style={{
        gap: 0,
        minWidth: 0,
        wordBreak: 'keep-all',
        overflowWrap: 'anywhere',
        fontVariantNumeric: 'tabular-nums',
        color: '#202f2b',
        lineHeight: 1.55,
      }}
    >
      <ToolSection
        grouped={props.grouped}
        group={sectionGroup}
        icon={LayoutGrid}
        title="수업안"
        meta="순환 운동 · 50분 수업"
      >
        <Tool group={group} icon={RotateCw} title="네 기구 순환 운동" meta="본운동 40분">
          <Circuit {...common} />
        </Tool>
        <Tool
          group={group}
          icon={LayoutGrid}
          title="50분 수업안"
          meta={CURATED_50MIN_MASTER_PRESETS.length + '가지'}
        >
          <Preset {...common} />
        </Tool>
      </ToolSection>
      <Tool group={sectionGroup} icon={ClipboardCheck} title="자리 메모" meta="첫 수업 · 인계">
        <Seats {...props} />
      </Tool>
      <Tool group={sectionGroup} icon={Check} title="동작 연습" meta="횟수 기록">
        <Practice {...common} />
      </Tool>
      <ToolSection
        grouped={props.grouped}
        group={sectionGroup}
        icon={MessageCircle}
        title="회원 안내"
        meta="복습 · 일정 · 수강권"
      >
        <Tool group={group} icon={Home} title="집에서 복습" meta="매트 10분">
          <Homework {...common} />
        </Tool>
        <Tool group={group} icon={MessageCircle} title="회원 안내" meta="일정 · 수강권">
          <MemberNotice />
        </Tool>
        <Tool group={group} icon={CalendarDays} title="소도구 수업 안내" meta="4주">
          <MonthlyPlan />
        </Tool>
      </ToolSection>
    </div>
  );
}
