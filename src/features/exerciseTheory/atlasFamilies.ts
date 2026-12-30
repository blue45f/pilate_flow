import type { PilatesExercise } from '../../types/pilates';
import { ALL_INTERNALIZED_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import { matchesRegisteredInstructions } from './demonstration';

// Group only registered variations that survived the user's filters. A custom
// note may contain '--' and still needs its own row, name and add action.
function familyId(exercise: PilatesExercise): string {
  const [base, variant] = exercise.id.split('--');
  if (!variant || !ALL_INTERNALIZED_BY_ID.has(base)) return exercise.id;
  return matchesRegisteredInstructions(exercise) ? base : exercise.id;
}

const normalized = (name: string) => name.toLowerCase().replace(/[\s·_&-]+/g, '');

export function groupAtlasResults(items: readonly PilatesExercise[], query: string) {
  const candidates = new Map<string, PilatesExercise[]>();
  for (const item of items) {
    const id = familyId(item);
    const group = candidates.get(id);
    if (group) group.push(item);
    else candidates.set(id, [item]);
  }
  const term = normalized(query);
  const rows: PilatesExercise[] = [];
  const choices = new Map<string, readonly PilatesExercise[]>();
  const score = (item: PilatesExercise) => {
    const name = normalized(item.nameKo);
    const en = normalized(item.nameEn);
    if (!term) return 0;
    if (name === term || en === term || normalized(item.id) === term) return 3;
    if (name.startsWith(term) || en.startsWith(term)) return 2;
    return name.includes(term) || en.includes(term) ? 1 : 0;
  };
  for (const [id, group] of candidates) {
    const base = group.find(e => e.id === id);
    if (base && group.length > 1 && !matchesRegisteredInstructions(base)) {
      rows.push(base);
      group.splice(group.indexOf(base), 1);
    }
    const initial = group.find(e => e.id === id) ?? group[0]!;
    const row = term && group.length > 1
      ? group.reduce((best, item) => score(item) > score(best) ? item : best, initial)
      : initial;
    rows.push(row);
    if (group.length > 1) choices.set(row.id, group);
  }
  if (term) {
    const scores = new Map(rows.map(entry => [entry.id, score(entry)]));
    rows.sort((a, b) => scores.get(b.id)! - scores.get(a.id)!);
  }
  return { rows, choices };
}

export function optionName(exercise: PilatesExercise) {
  const title = exercise.nameKo;
  if (!exercise.id.includes('--')) return '기본 동작';
  const divider = title.lastIndexOf(' · ');
  return divider < 0 ? title : title.slice(divider + 3);
}
