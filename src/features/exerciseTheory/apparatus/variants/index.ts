import type { MovementLesson } from '../../types';
import { apparatusBaseOnlyIds } from './baseOnly';
import { variationSections } from './sections';
import { referencesFor } from './sources';
import { suffixes, type Variant, type VariationNote } from './types';

function assemble(
  id: string,
  base: MovementLesson,
  variant: Variant,
  note: VariationNote,
): MovementLesson {
  const [stage, question, reason, instruction, changes = {}] = note;
  const [start, action, finish] = base.phases;
  const basicOnly = stage === 'base' || apparatusBaseOnlyIds.has(id);
  const segment = basicOnly
    ? ['기본 동작', base.segment].filter(Boolean).join(' · ')
    : (changes.segment ?? (stage === 'prep' ? '준비 동작' : base.segment));
  const preparation = changes.warmUp ? changes.warmUp + ' ' : '';
  const phases: MovementLesson['phases'] = basicOnly
    ? [`기본 동작 · ${preparation}${start}`, `기본 동작 · ${action}`, `기본 동작 · ${finish}`]
    : [
        preparation + (stage === 'setup' ? instruction : (changes.setup ?? start)),
        stage === 'move' || stage === 'prep' ? instruction : (changes.move ?? action),
        stage === 'finish' ? instruction : (changes.finish ?? finish),
      ];

  return {
    concept: changes.concept ?? base.concept,
    ...(segment && { segment }),
    question,
    explanation: `${reason} ${instruction}`,
    anchor: changes.anchor ?? base.anchor,
    moving: changes.moving ?? base.moving,
    phases,
    check: changes.check ?? base.check,
    cue: changes.cue ?? base.cue,
    sources: referencesFor(base.sources, variant, changes.reference),
  };
}

/** Only reviewed parent and variation pairs are eligible. Do not derive instructions from a name. */
export function buildApparatusVariations(
  lessons: Readonly<Record<string, MovementLesson>>,
): Readonly<Record<string, MovementLesson>> {
  const result: Record<string, MovementLesson> = {};
  for (const section of variationSections) {
    for (const [parentId, notes] of Object.entries(section)) {
      if (!Object.hasOwn(lessons, parentId)) continue;
      for (const variant of suffixes) {
        const note = notes[variant];
        if (!note) continue;
        const id = `${parentId}--var-${variant}`;
        result[id] = assemble(id, lessons[parentId], variant, note);
      }
    }
  }
  return result;
}
