/** Teaching notes are tied to a reviewed exercise ID, never a guessed search hit. */
export type Concept = 'breath' | 'lever' | 'support' | 'spring' | 'articulation' | 'rotation' | 'side-bend' | 'hinge' | 'balance'
  | 'pelvic-tilt' | 'extension' | 'flexion' | 'heel' | 'slide' | 'reach' | 'roller' | 'ring' | 'scapula' | 'suspension';

export interface LessonSource {
  label: string;
  url: string;
  scope: 'exercise' | 'principle' | 'equipment';
}

export interface MovementLesson {
  concept: Concept;
  /** For a routine, identify exactly which segment its preview illustrates. */
  segment?: string;
  question: string;
  explanation: string;
  anchor: string;
  moving: string;
  phases: readonly [string, string, string];
  check: string;
  cue: string;
  sources: readonly [LessonSource, ...LessonSource[]];
}
