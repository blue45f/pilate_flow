import type { LessonSource, MovementLesson } from '../../types';
import { equipmentReferences as ref } from '../sources';
import { preparations } from './preparations';
import { changes } from './changes';
import { holds } from './holds';
import { props } from './props';
import { pulses } from './pulses';
import type { Preparation, Variation, VariationNote } from './types';

const extraSource: Partial<Record<Variation, LessonSource>> = {
  band: ref.stretch,
  loopband: ref.stretch,
  circle: ref.props,
  miniball: ref.ball,
  toningball: ref.lever,
  rotation: ref.turn,
  'single-leg': ref.stability,
  'light-spring': ref.gratz,
};

// The named demonstration supports the base, not the added equipment, tempo or transition.
function scopeOf(source: LessonSource): LessonSource {
  return source.scope === 'exercise'
    ? { ...source, label: '기본 동작 참고 · ' + source.label, scope: 'principle' }
    : source;
}

function references(
  [first, ...rest]: MovementLesson['sources'],
  extra?: LessonSource,
): MovementLesson['sources'] {
  const sources: [LessonSource, ...LessonSource[]] = [scopeOf(first), ...rest.map(scopeOf)];
  if (extra && sources.every((s) => s.url !== extra.url)) sources.push(extra);
  return sources;
}

function prepare(base: MovementLesson, note: Preparation): MovementLesson {
  const { start, move, finish, explanation, ...specific } = note;
  return {
    ...base,
    ...specific,
    segment: '준비 동작',
    explanation: explanation + ' ' + move + '.',
    phases: [start ?? base.phases[0], move, finish ?? base.phases[2]],
    sources: references(base.sources),
  };
}

function adapt(base: MovementLesson, row: VariationNote): MovementLesson {
  const [, variation, scope, question, reason, step, cue, setup] = row;
  const [start, middle, end] = base.phases;
  const baseOnly = scope === 'base';
  // The viewer can show an individual phase without its question and explanation.
  const phases: MovementLesson['phases'] = baseOnly
    ? ['기본 동작 · ' + start, '기본 동작 · ' + middle, '기본 동작 · ' + end]
    : [setup ?? start, scope === 'move' ? step : middle, scope === 'finish' ? step : end];
  return {
    ...base,
    ...(baseOnly && { segment: ['기본 동작', base.segment].filter(Boolean).join(' · ') }),
    question,
    explanation: reason + ' ' + step + '.',
    cue,
    phases,
    sources: references(base.sources, extraSource[variation]),
  };
}

export function adaptLessons(
  bases: Readonly<Record<string, MovementLesson>>,
): Readonly<Record<string, MovementLesson>> {
  const result: Record<string, MovementLesson> = {};
  for (const [id, note] of Object.entries(preparations)) {
    result[id + '--var-prep'] = prepare(bases[id], note);
  }
  for (const group of [changes, holds, props, pulses]) {
    for (const row of group) {
      const [id, variation] = row;
      result[id + '--var-' + variation] = adapt(bases[id], row);
    }
  }
  return result;
}
