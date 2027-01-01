import { useMemo, useRef, useState } from 'react';
import { ChevronDown, ListPlus, Plus, Shuffle } from 'lucide-react';
import {
  EQUIPMENT_OPTION_BY_ID,
  getExerciseEquipment,
  PROP_OPTION_BY_ID,
} from '../data/equipmentCatalog';
import { POSITION_LABELS } from '../data/pilatesCatalog';
import {
  lessonSuggestions,
  type LessonCatalog,
  type LessonSuggestion,
} from '../features/classTools/lessonSuggestions';
import {
  getActiveSequencePlanningCriteria,
  type PilatesStudioState,
} from '../store/usePilatesStore';
import type { PilatesExercise } from '../types/pilates';
import { formatPlannedMinutes } from '../utils/durationFormat';
import { formatDifficultyMeta } from '../utils/instructorUxHelpers';
import '../features/classTools/lesson-suggestions.css';

interface Props {
  state: PilatesStudioState;
  catalog: LessonCatalog;
  onInsert: (moves: readonly PilatesExercise[]) => boolean;
  onOpenRemix: (move: PilatesExercise) => void;
}

function describe(moves: readonly PilatesExercise[]) {
  const needs = moves.flatMap((move) => {
    const { requiredEquipment, requiredProps } = getExerciseEquipment(move);
    return [
      ...requiredEquipment.map((id) => EQUIPMENT_OPTION_BY_ID.get(id)?.labelKo),
      ...requiredProps.map((id) => PROP_OPTION_BY_ID.get(id)?.labelKo),
    ];
  });
  const level = moves.reduce(
    (max, move) => (Number(move.level) > Number(max) ? move.level : max),
    moves[0].level,
  );
  const positions = [...new Set(moves.map((move) => POSITION_LABELS[move.bodyPosition].ko))];
  return [formatDifficultyMeta(level).labelKo, ...new Set(needs), positions.join(' → ')]
    .filter(Boolean)
    .join(' · ');
}

export function ZeroTransitionNextStrip({
  state,
  catalog,
  onInsert,
  onOpenRemix,
}: Readonly<Props>) {
  const [open, setOpen] = useState(false);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const choices = useMemo(
    () =>
      open ? lessonSuggestions(state, getActiveSequencePlanningCriteria(state), catalog) : null,
    [open, state, catalog],
  );

  const renderChoice = ({ moves, addedSec, totalSec }: LessonSuggestion) => {
    const id = moves.map((move) => move.id).join('-');
    const label = moves.map((move) => move.nameKo).join(' → ');
    const increase = formatPlannedMinutes(addedSec / 60);
    const total = formatPlannedMinutes(totalSec / 60);
    return (
      <li key={id}>
        <button
          type="button"
          data-testid={`${moves.length === 1 ? 'zero-next-chip' : 'golden-combo'}-${id}`}
          onClick={() => {
            if (onInsert(moves) && disclosure.current) {
              disclosure.current.open = false;
              disclosure.current.querySelector('summary')?.focus({ preventScroll: true });
            }
          }}
        >
          <span className="lesson-choice-name">
            <strong>{label}</strong>
            <small>{describe(moves)}</small>
          </span>
          <span className="lesson-choice-time">
            <strong>
              <Plus aria-hidden size={14} />
              {increase} 추가
            </strong>
            <small data-over={totalSec > (choices?.criteria.targetMinutes ?? 0) * 60}>
              총 {total}
            </small>
          </span>
        </button>
      </li>
    );
  };
  const previous = choices?.previous;
  const hasSuggestions = Boolean(choices && (choices.singles.length || choices.groups.length));
  return (
    <details
      ref={disclosure}
      className="lesson-suggestions"
      data-testid="zero-transition-next-strip"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        <ListPlus size={18} aria-hidden />
        동작 추천과 변형
        <ChevronDown size={16} aria-hidden />
      </summary>
      {choices && (
        <div className="lesson-choices">
          {!choices.placement.success && (
            <p>마무리 순서가 잠겨 있어요. 잠금을 풀면 그 앞에 동작을 넣을 수 있어요.</p>
          )}
          {choices.placement.success && !hasSuggestions && (
            <p>지금 수업 조건에 맞는 새 동작이 없어요.</p>
          )}
          {choices.placement.success && hasSuggestions && (
            <>
              <p>
                {previous ? `‘${previous.nameKo}’ 다음에` : '첫 동작으로'}
                {choices.index < state.activeSteps.length ? ' · 마무리 앞에 추가' : ''}
              </p>
              {!!choices.singles.length && (
                <ul aria-label="추천 동작">{choices.singles.map(renderChoice)}</ul>
              )}
              {!!choices.groups.length && (
                <>
                  <p>함께 담기</p>
                  <ul aria-label="동작 묶음">{choices.groups.map(renderChoice)}</ul>
                </>
              )}
            </>
          )}
          {previous && (
            <button
              type="button"
              data-testid="zero-transition-remix-last-btn"
              onClick={() => onOpenRemix(previous)}
            >
              <Shuffle size={15} aria-hidden />
              {previous.nameKo} 변형 만들기
            </button>
          )}
        </div>
      )}
    </details>
  );
}
