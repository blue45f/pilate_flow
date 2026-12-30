import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { APPARATUS_LABELS, POSITION_LABELS, PROP_LABELS } from '../../data/pilatesCatalog';
import type { ApparatusType, DifficultyLevel, PilatesExercise } from '../../types/pilates';
import { findBusyApparatusSwap } from '../../utils/apparatusAlternative';
import { isAutomaticMovement } from '../../utils/exerciseAuthoring';
import { PageNav } from './PageNav';
import { apparatusName } from './settings';

interface Props {
  exercises: readonly PilatesExercise[];
  currentIds: ReadonlySet<string>;
  equipment: readonly string[];
  maxLevel: DifficultyLevel;
  preview?: (movement: PilatesExercise) => void;
}
function describe(move: PilatesExercise) {
  return [
    apparatusName(move),
    POSITION_LABELS[move.bodyPosition].ko,
    ...move.props.filter((prop) => prop !== 'none').map((prop) => PROP_LABELS[prop].ko),
  ].join(' · ');
}

function Candidate({
  move,
  exercises,
  equipment,
  maxLevel,
  preview,
}: Omit<Props, 'currentIds'> & { move: PilatesExercise }) {
  const choices = (['mat', 'reformer', 'cadillac', 'chair'] as const).filter(
    (id) => equipment.includes(id) && id !== move.apparatus,
  );
  const [selected, setSelected] = useState<ApparatusType>();
  const apparatus = choices.find((id) => id === selected) ?? choices[0];
  const alternative = useMemo(() => {
    if (!apparatus) return null;
    const pool = exercises.filter(
      (ex) =>
        ex.apparatus === apparatus &&
        Number(ex.level) <= Number(maxLevel) &&
        ex.box === 'none' &&
        !ex.id.startsWith('specialty-'),
    );
    return findBusyApparatusSwap(move, pool, apparatus);
  }, [apparatus, exercises, maxLevel, move]);
  return (
    <>
      <div>
        <h3>{move.nameKo}</h3>
        <p>{describe(move)}</p>
        {preview && (
          <button className="ct-link" type="button" onClick={() => preview(move)}>
            동작 보기
            <ChevronRight size={15} aria-hidden />
          </button>
        )}
      </div>
      {!isAutomaticMovement(move) ? (
        <p className="ct-note">수업 전에 강사와 직접 확인할 자료예요.</p>
      ) : !apparatus ? (
        <p>등록된 다른 기구가 없어요.</p>
      ) : (
        <>
          <label>
            다른 기구에서 찾아보기
            <select
              value={apparatus}
              onChange={(e) => setSelected(e.target.value as ApparatusType)}
            >
              {choices.map((id) => (
                <option key={id} value={id}>
                  {APPARATUS_LABELS[id].short}
                </option>
              ))}
            </select>
          </label>
          {alternative ? (
            <div className="ct-alternative">
              <h3>{alternative.nameKo}</h3>
              <p>{describe(alternative)}</p>
              <p>몸을 받치는 곳과 움직이는 방향을 비교해 보세요. 수업에 넣을지는 강사가 정해요.</p>
              {preview && (
                <button type="button" className="ct-link" onClick={() => preview(alternative)}>
                  후보 동작 보기
                  <ChevronRight size={15} aria-hidden />
                </button>
              )}
            </div>
          ) : (
            <p role="status">이 기구에서 소도구 없이 비슷한 움직임을 찾지 못했어요.</p>
          )}
        </>
      )}
    </>
  );
}

const pageSize = 3;
function fold(text: string) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export function MovementFinder({ exercises, currentIds, equipment, maxLevel, preview }: Props) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [page, setPage] = useState(0);
  const [selection, select] = useState('');
  const index = useMemo(
    () =>
      exercises.map((move) => ({
        move,
        terms: fold([move.nameKo, move.nameEn, describe(move), ...move.targetMuscles].join(' ')),
      })),
    [exercises],
  );
  const matches = useMemo(() => {
    const terms = query.split(/\s+/).map(fold).filter(Boolean);
    return index.filter(
      ({ move, terms: label }) =>
        (kind === 'all' ||
          (kind === 'current' ? currentIds.has(move.id) : move.apparatus === kind)) &&
        terms.every((term) => label.includes(term)),
    );
  }, [index, query, kind, currentIds]);
  const current = matches.find(({ move }) => move.id === selection)?.move;
  const total = Math.ceil(matches.length / pageSize);
  const offset = Math.max(0, Math.min(page, total - 1)) * pageSize;
  if (current)
    return (
      <>
        <button type="button" className="ct-link" onClick={() => select('')}>
          <ChevronLeft size={16} aria-hidden />
          검색 결과
        </button>
        <Candidate move={current} {...{ exercises, equipment, maxLevel, preview }} />
      </>
    );
  return (
    <>
      <div className="ct-fields">
        <label>
          동작·부위
          <input
            type="search"
            value={query}
            placeholder="이름이나 부위"
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <label>
          검색 범위
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value);
              setPage(0);
            }}
          >
            <option value="all">전체 동작</option>
            {currentIds.size > 0 && <option value="current">현재 수업</option>}
            {Object.entries(APPARATUS_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label.short}
              </option>
            ))}
          </select>
        </label>
      </div>
      {matches.length === 0 ? (
        <p role="status">검색한 동작이 없어요. 범위나 이름을 바꿔 보세요.</p>
      ) : (
        <>
          <ul className="ct-list" aria-label="동작 검색 결과">
            {matches.slice(offset, offset + pageSize).map(({ move }) => (
              <li key={move.id}>
                <button type="button" onClick={() => select(move.id)}>
                  <span>
                    {move.nameKo}
                    <small>{describe(move)}</small>
                  </span>
                  <ChevronRight size={18} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <PageNav noun="동작" {...{ offset, setPage }} size={pageSize} count={matches.length} />
        </>
      )}
    </>
  );
}
