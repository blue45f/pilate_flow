import type { LessonSource, MovementLesson } from '../../types';
import { matSources } from '../sources';
import { adaptations } from './adaptations';
import { classical } from './classical';
import { controlledReach } from './controlledReach';
import { foundations } from './foundations';
import { fusion } from './fusion';
import { matSeries } from './matSeries';
import { preparations } from './preparations';
import { props } from './props';
import { stability } from './stability';
import { suffixes, type Changes, type MatVariation, type VariationNote } from './types';

const sections = [foundations, matSeries, classical, controlledReach, stability, props, fusion];

const additionalSources: Partial<Record<MatVariation, LessonSource>> = {
  band: matSources.stretch,
  bosu: matSources.bosu,
  circle: matSources.props,
  hold: matSources.breathing,
  loopband: matSources.stretch,
  miniball: matSources.ball,
  'one-arm': matSources.stability,
  prep: matSources.lever,
  roller: matSources.roller,
  rotation: matSources.turn,
  'single-leg': matSources.stability,
  toningball: matSources.lever,
};

// The original demo does not substantiate a new combination of props or a prescribed cadence.
function baseSource(source: LessonSource): LessonSource {
  return source.scope === 'exercise'
    ? { ...source, scope: 'principle', label: '기본 동작 참고 · ' + source.label }
    : source;
}

function references(
  [first, ...rest]: MovementLesson['sources'],
  suffix: MatVariation,
  parentId: string,
): MovementLesson['sources'] {
  const sources: [LessonSource, ...LessonSource[]] = [baseSource(first)];
  for (const item of [...rest, additionalSources[suffix]]) {
    if (item && sources.every(({ url }) => url !== item.url)) sources.push(baseSource(item));
  }
  if (parentId === 'original-mat-side-leg-lift' && suffix === 'miniball') {
    sources.unshift({
      label: '필라테스 애니타임 · 옆으로 누워 두 다리 들기',
      scope: 'exercise',
      url: 'https://www.pilatesanytime.com/class-view/4747/video/Pilates-Go-To-Overball-by-Gia-Calhoun',
    });
  }
  return sources;
}

function phasesFor(
  lesson: MovementLesson,
  [stage, , , step]: VariationNote,
  changes: Changes,
): MovementLesson['phases'] {
  const [start, action, finish] = lesson.phases;
  if (stage === 'base') {
    // Each phase can be opened independently of its explanation.
    return [`기본 동작 · ${start}`, `기본 동작 · ${action}`, `기본 동작 · ${finish}`];
  }
  return [
    stage === 'setup' ? step : (changes.setup ?? start),
    stage === 'move' || stage === 'prep' ? step : (changes.move ?? action),
    stage === 'return' ? step : (changes.finish ?? finish),
  ];
}

function variation(
  parentId: string,
  base: MovementLesson,
  suffix: MatVariation,
  note: VariationNote,
): MovementLesson {
  const [stage, question, principle, instruction, cue] = note;
  const changes: Changes =
    (stage === 'prep' ? preparations[parentId] : adaptations[`${parentId}--var-${suffix}`]) ?? {};
  const segment =
    stage === 'prep'
      ? '준비 동작'
      : stage === 'base'
        ? ['기본 동작', base.segment].filter(Boolean).join(' · ')
        : base.segment;

  return {
    concept: changes.concept ?? base.concept,
    ...(segment && { segment }),
    question,
    explanation: `${principle} ${instruction}`,
    anchor: changes.anchor ?? base.anchor,
    moving: changes.moving ?? base.moving,
    phases: phasesFor(base, note, changes),
    check: changes.check ?? base.check,
    cue: cue ?? base.cue,
    sources: references(base.sources, suffix, parentId),
  };
}

/** Only produce explicitly reviewed IDs, even when called with the entire apparatus catalog. */
export function buildMatVariations(
  lessons: Readonly<Record<string, MovementLesson>>,
): Readonly<Record<string, MovementLesson>> {
  const result: Record<string, MovementLesson> = {};
  for (const section of sections) {
    for (const [parentId, rows] of Object.entries(section)) {
      if (!Object.hasOwn(lessons, parentId)) continue;
      for (const suffix of suffixes) {
        const note = rows[suffix];
        if (note)
          result[`${parentId}--var-${suffix}`] = variation(
            parentId,
            lessons[parentId],
            suffix,
            note,
          );
      }
    }
  }
  return result;
}
