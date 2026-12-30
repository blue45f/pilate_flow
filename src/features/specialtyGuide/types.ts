// "move" has a distinct turning point. A rhythm, jump or teacher-led
// progression must not acquire an automatic stop or a midair pulse.
export type Movement = 'move' | 'rhythm' | 'jump' | 'guided';

export type RegisteredNote = readonly [
  movement: Movement,
  focus: string,
  benefit: string,
  setup: string,
  action: string,
  check: string,
  breath: string,
];

export type RegisteredNotes = Readonly<Record<string, RegisteredNote>>;
