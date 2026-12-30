import { useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, X } from 'lucide-react';
import { getEquipmentFamily, isEquipmentId, PROP_ID_SET } from '../data/equipmentCatalog';
import {
  ClassPlan,
  ClassCheck,
  type ApplyClass,
  type Choices,
} from '../features/classTools/ClassPlan';
import {
  MemberNotice,
  PracticeNotes,
  type PracticeRecord,
} from '../features/classTools/ClassNotes';
import { buildClassDraft, isClassDuration } from '../features/classTools/composition';
import { MovementFinder } from '../features/classTools/MovementFinder';
import { PracticeClock } from '../features/classTools/PracticeClock';
import { usePilatesStore } from '../store/usePilatesStore';
import type { DifficultyLevel, PilatesExercise, PropType, SequenceStep } from '../types/pilates';
import { getSequenceDurations } from '../utils/sequenceEngine';
import '../features/classTools/class-tools.css';

const sections = {
  composer: '수업 구성',
  balance: '수업 점검',
  finder: '동작 찾기',
  readiness: '호흡과 타이머',
  habit: '연습 기록',
  studio_ops: '회원 안내문',
};
type Section = keyof typeof sections;
export type StartupHubTabId = Section | 'directory' | 'engine';

export interface StartupEcosystemMegaHubProps {
  exercises: readonly PilatesExercise[];
  currentSequenceSteps?: readonly SequenceStep[];
  availableEquipment?: readonly string[];
  availableProps?: readonly PropType[];
  maxLevel?: DifficultyLevel;
  onApplyComposedExercises?: ApplyClass;
  /** Legacy callers can still pass this. Review is strictly read-only. */
  onApplyMinimizedSpringSteps?: (reordered: SequenceStep[]) => void;
  onSelectExercisePreview?: (exercise: PilatesExercise) => void;
  initialTab?: StartupHubTabId;
  compactInline?: boolean;
  onClose?: () => void;
}

const noSteps: readonly SequenceStep[] = [];
function draftMinutes(steps: readonly SequenceStep[]): Choices['duration'] {
  const value = getSequenceDurations(steps).totalSec / 60;
  return isClassDuration(value) ? value : 50;
}

export function StartupEcosystemMegaHub({
  exercises,
  currentSequenceSteps: steps = noSteps,
  availableEquipment,
  availableProps,
  maxLevel = '2.0',
  onApplyComposedExercises: apply,
  onSelectExercisePreview: preview,
  initialTab = 'composer',
  compactInline,
  onClose,
}: StartupEcosystemMegaHubProps) {
  const owned = usePilatesStore((s) => s.ownedEquipment);
  const ownedProps = usePilatesStore((s) => s.ownedProps);
  const equipment = [...new Set(availableEquipment ?? owned)].filter(
    (id) => isEquipmentId(id) && id !== 'barrel',
  );
  const props = [...new Set(availableProps ?? ownedProps)].filter(
    (id) => PROP_ID_SET.has(id) && id !== 'none',
  );
  const personal = initialTab === 'readiness' && !preview && !apply;
  const [section, select] = useState<Section>(
    initialTab === 'directory' || initialTab === 'engine' ? 'finder' : initialTab,
  );
  const [draft, setDraft] = useState<Choices>(() => ({
    equipment: equipment[0] ?? '',
    level: maxLevel === '1.0' ? '1.0' : '1.5',
    duration: draftMinutes(steps),
    restMinutes: getSequenceDurations(steps).restSec / 60,
    focus: 'full_body',
    prop: 'none',
  }));
  const [record, update] = useState<PracticeRecord>({ entries: [], note: '' });
  const choices: Choices = {
    ...draft,
    level: Number(draft.level) <= Number(maxLevel) ? draft.level : maxLevel,
    equipment: equipment.find((key) => key === draft.equipment) ?? equipment[0] ?? '',
    prop: props.includes(draft.prop) ? draft.prop : 'none',
  };
  const { equipment: id, level, duration, restMinutes, focus, prop } = choices;
  const plan = useMemo(() => {
    if (section !== 'composer' || !id) return;
    return buildClassDraft(exercises, {
      durationMinutes: duration,
      restMinutes,
      apparatus: getEquipmentFamily(id) ?? 'all',
      availableEquipment: [id],
      availableProps: prop === 'none' ? [] : [prop],
      level,
      focusArea: focus,
    });
  }, [section, exercises, id, level, duration, restMinutes, focus, prop]);
  const byId = useMemo(() => new Map(exercises.map((ex) => [ex.id, ex])), [exercises]);
  const currentIds = useMemo(
    () => new Set(steps.map((step) => step.exerciseId).filter(Boolean)),
    [steps],
  );

  return (
    <section
      className="class-tools"
      data-inline={compactInline}
      data-testid="startup-ecosystem-mega-hub"
      aria-label={personal ? '호흡과 연습 기록' : '수업 도구'}
    >
      <header className="ct-nav">
        <label className="ct-picker">
          <select
            aria-label="도구 선택"
            value={section}
            onChange={(e) => select(e.target.value as Section)}
          >
            {Object.entries(sections)
              .filter(([key]) => !personal || key === 'readiness' || key === 'habit')
              .map(([key, title]) => (
                <option key={key} value={key}>
                  {title}
                </option>
              ))}
          </select>
          <ChevronDown size={17} aria-hidden />
        </label>
        <a href="?view=research&section=apps" target="_blank" rel="noopener noreferrer">
          자료실
          <ArrowUpRight size={16} aria-hidden />
        </a>
        {onClose && (
          <button type="button" aria-label="수업 도구 닫기" onClick={onClose}>
            <X size={17} aria-hidden />
          </button>
        )}
      </header>
      {section === 'composer' &&
        (plan ? (
          <ClassPlan
            {...{ plan, choices, equipment, props, maxLevel, apply, preview }}
            change={setDraft}
            current={steps}
          />
        ) : (
          <p role="status">수업에서 쓸 기구와 종류를 먼저 등록해 주세요.</p>
        ))}
      {section === 'balance' && <ClassCheck {...{ steps, byId, preview }} />}
      {section === 'finder' && (
        <MovementFinder {...{ exercises, currentIds, equipment, maxLevel, preview }} />
      )}
      {section === 'readiness' && (
        <PracticeClock
          record={(entry) => {
            update((prev) => ({ ...prev, entries: [...prev.entries, entry] }));
            select('habit');
          }}
        />
      )}
      {section === 'habit' && <PracticeNotes record={record} update={update} />}
      {!personal && (
        <div className="ct-notice" hidden={section !== 'studio_ops'}>
          <MemberNotice />
        </div>
      )}
    </section>
  );
}

export default StartupEcosystemMegaHub;
