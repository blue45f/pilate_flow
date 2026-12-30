import { SPECIALTY_PILATES_BY_ID } from '../../../data/completePilatesSpecialtyRepertoire';
import { specialtyGuide } from '../../specialtyGuide';
import { observationIds } from '../observation';
import type { RegisteredNotes, Movement } from '../../specialtyGuide/types';
import type { LessonSource, MovementLesson } from '../types';

export type Reading = Omit<MovementLesson, 'phases' | 'cue'> & {
  cue?: string;
  equipmentCheck?: string;
};
export type Course = Readonly<Record<string, Reading>>;

// These seven exact IDs have a separately illustrated lesson. Their variants
// still need their own timing, support or prop instructions.
const illustrated = new Set([
  'specialty-mat-classical-one-leg-circle-control',
  'specialty-mat-classical-the-saw-spiral-reach',
  'specialty-chair-split-chair-reciprocal-seated-footwork',
  'specialty-chair-split-chair-prone-reciprocal-swimming',
  'specialty-chair-split-chair-supine-bridge-alternating-heel-press',
  'specialty-cadillac-cadillac-leg-spring-helicopter-scissors',
  'specialty-mat-home-prop-foamroller-vertical-spine-angel-toetap',
]);

const variantNames = {
  archetype: '',
  'regression-supported': '준비 동작',
  'isometric-hold': '잠깐 멈췄다가 돌아오기',
  'tempo-pulse': '작은 폭으로 반복하기',
  'prop-mini-ball': '미니볼 준비',
} as const;

type Kind = keyof typeof variantNames;
const endings: readonly (readonly [suffix: string, kind: Kind])[] = [
  ['', 'archetype'],
  ['--gentle-prep', 'regression-supported'],
  ['--eccentric-hold', 'isometric-hold'],
  ['--micro-pulse', 'tempo-pulse'],
  ['--miniball-align', 'prop-mini-ball'],
];

// Four guide instructions fit three scrubber positions. Keep the recorded
// order, including an instructor-only timing note after a jump or routine.
function phasesFor(
  steps: readonly string[],
  kind: Kind,
  mode: Movement,
  prepare: boolean,
  equipmentCheck?: string,
  mergeSetup = false,
): MovementLesson['phases'] {
  const [first, second, third, fourth] = steps;
  const start = [
    prepare ? '준비운동을 마친 뒤 강사와 시작 자세를 확인해요.' : '',
    equipmentCheck,
    mode === 'jump' && !first.includes('점프보드 고정') ? '강사와 점프보드 고정을 확인해요.' : '',
    first,
  ]
    .filter(Boolean)
    .join(' ');
  if (!fourth) return [start, second, third];
  if (mergeSetup || kind === 'prop-mini-ball') return [start + ' ' + second, third, fourth];
  if (kind === 'regression-supported') return [start, second + ' ' + third, fourth];
  return [start, second, third + ' ' + fourth];
}

function referenceForVariant(source: LessonSource): LessonSource {
  if (source.scope !== 'exercise') return source;
  return { ...source, scope: 'principle', label: '기본 동작 참고 · ' + source.label };
}

function variationReferences([
  first,
  ...rest
]: MovementLesson['sources']): MovementLesson['sources'] {
  return [referenceForVariant(first), ...rest.map(referenceForVariant)];
}

function section(mode: Movement, kind: Kind, excerpt?: string) {
  const separate = mode !== 'move' && (kind === 'tempo-pulse' || kind === 'isometric-hold');
  const label = separate
    ? mode === 'jump'
      ? '발이 닿은 뒤 강사와 따로 연습'
      : '기본 순서와 따로 연습'
    : mode === 'guided'
      ? '강사와 확인'
      : undefined;
  return [variantNames[kind], label, excerpt].filter(Boolean).join(' · ');
}

export function composeCourse(
  notes: RegisteredNotes,
  readings: Course,
): Readonly<Record<string, MovementLesson>> {
  const lessons: Record<string, MovementLesson> = {};
  // Artwork parent IDs can be shared by unrelated movements. Only project
  // recorded editions of an exact authored ID from this course.
  for (const [root, { equipmentCheck, ...reading }] of Object.entries(readings)) {
    const note = notes[root];
    if (!note) continue;
    const [mode] = note;
    const prepare = SPECIALTY_PILATES_BY_ID.get(root)?.level === '2.0';
    for (const [suffix, kind] of endings) {
      const id = root + suffix;
      const exercise = SPECIALTY_PILATES_BY_ID.get(id);
      if (illustrated.has(id) || exercise?.variationKind !== kind) continue;
      const guide = specialtyGuide(exercise);
      if (!guide) continue;
      const segment = observationIds.has(id)
        ? '강사 시범 · 기본 동작에서 관찰할 부분'
        : section(mode, kind, reading.segment);
      const variant = kind !== 'archetype';
      lessons[id] = {
        ...reading,
        ...(segment && { segment }),
        cue: reading.cue ?? guide.benefit,
        phases: phasesFor(guide.steps, kind, mode, prepare, equipmentCheck, observationIds.has(id)),
        sources: variant ? variationReferences(reading.sources) : reading.sources,
      };
    }
  }
  return lessons;
}
