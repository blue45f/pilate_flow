import { z } from 'zod';
import { APPARATUS_LABELS } from '../data/pilatesCatalog';
import {
  ALL_INTERNALIZED_PILATES_EXERCISES,
  MOVEMENT_CARE_TAG_LABELS,
  SPECIALTY_PILATES_BY_ID,
  inferMovementCareTags,
  type MovementCareTag,
} from '../data/completePilatesSpecialtyRepertoire';
import { DEFAULT_OWNED_EQUIPMENT } from '../data/equipmentCatalog';
import type { AnatomyVisualZone } from '../data/worldPilatesRepertoire1000';
import type { LocalPersonalConstraint } from '../types/hierarchy';
import type {
  ApparatusType,
  AutoGenerateCriteria,
  DifficultyLevel,
  PilatesExercise,
  PropType,
  SequenceStep,
} from '../types/pilates';
import type { CoachMovementPhase } from './realtimeAiCoachEngine';
import { matchesRegisteredInstructions } from '../features/exerciseTheory/demonstration';
import { isAutomaticMovement } from './exerciseAuthoring';
import { exerciseMatchesCriteria, isRestStep } from './sequenceEngine';

export type SpotSpringLoadPref = 'standard' | 'lighter-support' | 'extra-stability';
export type SpotHeadrestPref = 'standard' | 'up-neck-comfort' | 'flat-neutral';
export type StudioCare = 'none' | MovementCareTag;

export interface StudioMachineSpotProfile {
  readonly spotNumber: number;
  readonly memberAliasKo: string;
  readonly springLoadPref: SpotSpringLoadPref;
  readonly headrestPref: SpotHeadrestPref;
  readonly propPadNoteKo: string;
  readonly careFocus: StudioCare;
}

export const STUDIO_SPOT_STORAGE_KEY = 'pf_studio_spot_memory_v1';
export const SPRING_LOAD_PREF_LABELS: Readonly<Record<SpotSpringLoadPref, string>> = {
  standard: '기본 설정 확인',
  'lighter-support': '약한 스프링에서 지지력 확인',
  'extra-stability': '지지와 복귀 속도 확인',
};
export const HEADREST_PREF_LABELS: Readonly<Record<SpotHeadrestPref, string>> = {
  standard: '머리 받침 확인',
  'up-neck-comfort': '머리 받침 높이 확인 · 브리지 전 내리기',
  'flat-neutral': '머리 받침 평평하게',
};

export function blankStudioSpot(spotNumber: number): StudioMachineSpotProfile {
  return {
    spotNumber,
    memberAliasKo: '',
    springLoadPref: 'standard',
    headrestPref: 'standard',
    propPadNoteKo: '',
    careFocus: 'none',
  };
}

export function createDefaultStudioSpots(): readonly StudioMachineSpotProfile[] {
  return Array.from({ length: 8 }, (_, index) => blankStudioSpot(index + 1));
}

const spotSchema = z
  .array(
    z
      .object({
        spotNumber: z.number().int().min(1).max(12),
        memberAliasKo: z.string(),
        springLoadPref: z.enum(['standard', 'lighter-support', 'extra-stability']),
        headrestPref: z.enum(['standard', 'up-neck-comfort', 'flat-neutral']),
        propPadNoteKo: z.string(),
        careFocus: z
          .string()
          .refine(
            (value): value is StudioCare =>
              value === 'none' || Object.hasOwn(MOVEMENT_CARE_TAG_LABELS, value),
          ),
      })
      .passthrough(),
  )
  .min(1)
  .max(12)
  .refine((list) => new Set(list.map((spot) => spot.spotNumber)).size === list.length);

/** An unreadable book is never editable as an empty list. */
export function readStudioSpotBook(): {
  raw: string | null;
  list: readonly StudioMachineSpotProfile[];
} | null {
  try {
    const raw = window.localStorage.getItem(STUDIO_SPOT_STORAGE_KEY);
    return {
      raw,
      list: raw === null ? createDefaultStudioSpots() : spotSchema.parse(JSON.parse(raw)),
    };
  } catch {
    return null;
  }
}

export function loadStudioSpotProfiles(): readonly StudioMachineSpotProfile[] {
  return readStudioSpotBook()?.list ?? createDefaultStudioSpots();
}

export function saveStudioSpotProfiles(
  spots: readonly StudioMachineSpotProfile[],
  expectedRaw?: string | null,
): readonly StudioMachineSpotProfile[] {
  if (!spotSchema.safeParse(spots).success) throw new Error('자리 번호와 메모를 확인해 주세요.');
  const storage = window.localStorage;
  if (expectedRaw !== undefined && expectedRaw !== storage.getItem(STUDIO_SPOT_STORAGE_KEY)) {
    throw new Error('다른 화면에서 자리 메모를 바꿨어요. 다시 열어 확인해 주세요.');
  }
  const raw = JSON.stringify(spots);
  storage.setItem(STUDIO_SPOT_STORAGE_KEY, raw);
  if (storage.getItem(STUDIO_SPOT_STORAGE_KEY) !== raw)
    throw new Error('자리 메모를 저장하지 못했어요.');
  return spots;
}

export function hasStudioSpotNote(spot: StudioMachineSpotProfile): boolean {
  return Boolean(
    spot.memberAliasKo.trim() ||
    spot.propPadNoteKo.trim() ||
    spot.careFocus !== 'none' ||
    spot.springLoadPref !== 'standard' ||
    spot.headrestPref !== 'standard',
  );
}

export function buildSubstituteInstructorSpotBriefMarkdown(
  classTitle: string,
  app: ApparatusType | 'mixed',
  spots: readonly StudioMachineSpotProfile[],
): string {
  const lines = [
    '# ' + (classTitle.trim() || '수업') + ' · 자리 메모',
    app === 'mixed' ? '여러 기구' : APPARATUS_LABELS[app].ko,
    '',
  ];
  for (const spot of spots.filter(hasStudioSpotNote)) {
    const details = [
      spot.memberAliasKo.trim(),
      spot.springLoadPref !== 'standard' && SPRING_LOAD_PREF_LABELS[spot.springLoadPref],
      spot.headrestPref !== 'standard' && HEADREST_PREF_LABELS[spot.headrestPref],
      spot.careFocus !== 'none' && MOVEMENT_CARE_TAG_LABELS[spot.careFocus],
      spot.propPadNoteKo.trim(),
    ].filter(Boolean);
    lines.push(`- **${spot.spotNumber}번** · ${details.join(' · ')}`);
  }
  return lines.join('\n');
}

export interface SkillMasteryEntry {
  readonly exerciseId: string;
  readonly exerciseNameKo: string;
  readonly passCount: number;
  readonly bestScore: number;
  readonly updatedAt: string;
}
export const SKILL_MASTERY_STORAGE_KEY = 'pf_aplomb_skill_mastery_v1';
export const STUDIO_PRACTICE_STORAGE_KEY = 'pf_studio_practice_counts_v1';
const scoreMapSchema = z
  .record(
    z
      .object({
        exerciseId: z.string(),
        exerciseNameKo: z.string(),
        passCount: z.number().int().nonnegative(),
        bestScore: z.number().finite(),
        updatedAt: z.string(),
      })
      .passthrough(),
  )
  .refine((rows) => Object.entries(rows).every(([id, row]) => id === row.exerciseId));
const countMapSchema = z.record(z.number().int().nonnegative().safe());

function readScoreMap() {
  try {
    const raw = window.localStorage.getItem(SKILL_MASTERY_STORAGE_KEY);
    return scoreMapSchema.parse(raw === null ? {} : JSON.parse(raw));
  } catch {
    return null;
  }
}

export function loadSkillMasteryMap(): Readonly<Record<string, SkillMasteryEntry>> {
  return readScoreMap() ?? {};
}

/** Manual practice is separate from camera observations, including on upgrades. */
export function readPracticeCounts(): Readonly<Record<string, number>> | null {
  try {
    const raw = window.localStorage.getItem(STUDIO_PRACTICE_STORAGE_KEY);
    return countMapSchema.parse(raw === null ? {} : JSON.parse(raw));
  } catch {
    return null;
  }
}

export function recordStudioPractice(id: string): Readonly<Record<string, number>> | null {
  const previous = readPracticeCounts();
  if (!previous || !id.trim()) return null;
  const next = { ...previous, [id]: (Object.hasOwn(previous, id) ? previous[id] : 0) + 1 };
  if (!Number.isSafeInteger(next[id])) return null;
  try {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(STUDIO_PRACTICE_STORAGE_KEY, raw);
    return window.localStorage.getItem(STUDIO_PRACTICE_STORAGE_KEY) === raw ? next : null;
  } catch {
    return null;
  }
}

export function recordSkillMasteryAttempt(
  exercise: Pick<PilatesExercise, 'id' | 'nameKo'>,
  score: number,
  passThreshold = 85,
) {
  const previous = readScoreMap();
  const prev = previous?.[exercise.id];
  const prevPasses = prev?.passCount ?? 0;
  const valid =
    Number.isFinite(score) && score >= 0 && score <= 100 && Number.isFinite(passThreshold);
  const entry: SkillMasteryEntry = {
    ...prev,
    exerciseId: exercise.id,
    exerciseNameKo: exercise.nameKo,
    passCount: prevPasses + Number(valid && score >= passThreshold),
    bestScore: Math.max(prev?.bestScore ?? 0, valid ? Math.round(score) : 0),
    updatedAt: new Date().toISOString(),
  };
  const nextMap: Readonly<Record<string, SkillMasteryEntry>> = {
    ...previous,
    [exercise.id]: entry,
  };
  let stored = false;
  if (previous && valid) {
    try {
      const raw = JSON.stringify(nextMap);
      window.localStorage.setItem(SKILL_MASTERY_STORAGE_KEY, raw);
      stored = window.localStorage.getItem(SKILL_MASTERY_STORAGE_KEY) === raw;
    } catch {
      stored = false;
    }
  }
  return {
    nextMap: stored ? nextMap : (previous ?? {}),
    entry,
    newlyMastered: stored && prevPasses < 2 && entry.passCount >= 2,
    stored,
  };
}

export interface StudioMovementOptions {
  readonly ownedEquipment?: readonly string[];
  readonly ownedApparatus?: readonly ApparatusType[];
  readonly ownedProps?: readonly PropType[];
  readonly excludedExerciseIds?: ReadonlySet<string>;
  readonly localConstraints?: LocalPersonalConstraint;
}

const standardCare = new Set<StudioCare>([
  'none',
  'wrist-friendly',
  'neck-friendly',
  'low-back-neutral',
]);

/** A general class is never used as a substitute for a separately planned life stage. */
export function studioMovementAllowed(
  exercise: PilatesExercise,
  options: StudioMovementOptions,
  level: DifficultyLevel,
  care: StudioCare = 'none',
): boolean {
  if (
    !standardCare.has(care) ||
    options.excludedExerciseIds?.has(exercise.id) ||
    !isAutomaticMovement(exercise) ||
    !matchesRegisteredInstructions(exercise)
  )
    return false;
  const requirements = options.localConstraints;
  if (
    requirements?.avoidBodyPositions?.includes(exercise.bodyPosition) ||
    requirements?.avoidSpinalPlanes?.some((plane) => exercise.spinalPlanes.includes(plane)) ||
    (requirements?.maxLevel && Number(exercise.level) > Number(requirements.maxLevel))
  )
    return false;
  if (requirements?.precautionKeywords?.length) {
    const check = [exercise.precautions, ...exercise.cues, exercise.nameKo, exercise.nameEn]
      .join(' ')
      .toLowerCase();
    if (
      requirements.precautionKeywords.some(
        (keyword) => keyword.trim() && check.includes(keyword.trim().toLowerCase()),
      )
    )
      return false;
  }
  if (SPECIALTY_PILATES_BY_ID.get(exercise.id)?.specialtyDomain === 'prenatal-postnatal')
    return false;
  if (care !== 'none' && !inferMovementCareTags(exercise).includes(care)) return false;
  const criteria: AutoGenerateCriteria = {
    availableEquipment: [...(options.ownedEquipment ?? DEFAULT_OWNED_EQUIPMENT)],
    ownedApparatus: options.ownedApparatus ? [...options.ownedApparatus] : undefined,
    preferredProps: [...(options.ownedProps ?? [])],
    apparatus: 'mixed',
    level,
    focusPreset: 'full-body',
    targetMinutes: 40,
    excludeDaysWindow: 0,
    defaultLayer: 'standard',
  };
  return exerciseMatchesCriteria(exercise, criteria);
}

export function resolvePrimarySequenceExercise(
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): PilatesExercise | undefined {
  for (const step of steps) {
    if (isRestStep(step)) continue;
    const exercise = exercises.find((item) => item.id === step.exerciseId);
    if (exercise) return exercise;
  }
  return undefined;
}

export interface SkillProgressionChain {
  readonly foundation?: PilatesExercise;
  readonly target: PilatesExercise;
  readonly challenge?: PilatesExercise;
  readonly targetPassCount: number;
  readonly statusLabelKo: string;
}

export function resolveSkillProgressionChain(
  target: PilatesExercise,
  masteryMap: Readonly<Record<string, SkillMasteryEntry>>,
  pool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
  options: StudioMovementOptions = {},
): SkillProgressionChain {
  const matches = (ex: PilatesExercise) =>
    ex.id !== target.id &&
    ex.apparatus === target.apparatus &&
    ex.blockCategory === target.blockCategory &&
    ex.bodyPosition === target.bodyPosition &&
    !ex.id.includes('--') &&
    !['extension', 'plank'].includes(ex.blockCategory) &&
    ex.spinalPlanes.every((plane) => target.spinalPlanes.includes(plane)) &&
    studioMovementAllowed(ex, options, '1.5');
  const targetPassCount = masteryMap[target.id]?.passCount ?? 0;
  return {
    target,
    foundation: pool.find((ex) => Number(ex.level) < Number(target.level) && matches(ex)),
    challenge: pool.find((ex) => Number(ex.level) > Number(target.level) && matches(ex)),
    targetPassCount,
    statusLabelKo: targetPassCount ? `기존 기록 ${targetPassCount}회` : '기존 기록 없음',
  };
}

export interface HomeRoutineHomeworkCard {
  readonly focusLabelKo: string;
  readonly totalMinutes: number;
  readonly exercises: readonly PilatesExercise[];
  readonly shareTextKo: string;
}

// Each option has a supported start position and needs only a mat.
const homePractice: Readonly<Record<AnatomyVisualZone, string>> = {
  core: 'original-mat-knee-fold',
  hip: 'original-mat-heel-slide',
  shoulder: 'original-mat-seated-arm-reach',
  glutes: 'original-mat-clam',
  lateral: 'original-mat-side-leg-lift',
  spine: 'original-mat-open-book',
};
const homeMinutes = [3, 4, 3];

export function buildBetweenClassHomeworkCard(
  classTitle: string,
  dominantZone: AnatomyVisualZone = 'core',
  careFocus: StudioCare = 'none',
  pool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
  options: StudioMovementOptions = {},
): HomeRoutineHomeworkCard {
  const picked: PilatesExercise[] = [];
  const choices = [
    ['original-mat-rib-breath'],
    [homePractice[dominantZone], 'original-mat-knee-fold', 'original-mat-heel-slide'],
    ['original-mat-seated-arm-reach', 'original-mat-heel-slide'],
  ];
  for (const ids of choices) {
    const selected = ids
      .map((id) => pool.find((ex) => ex.id === id))
      .find(
        (ex) =>
          ex?.apparatus === 'mat' &&
          !picked.includes(ex) &&
          Boolean(ex.cues[0]?.trim()) &&
          studioMovementAllowed(ex, { ...options, ownedProps: [] }, '1.0', careFocus),
      );
    if (!selected) return { focusLabelKo: '', totalMinutes: 0, exercises: [], shareTextKo: '' };
    picked.push(selected);
  }
  const totalMinutes = homeMinutes.reduce((sum, minutes) => sum + minutes, 0);
  const lines = [
    [classTitle.trim(), '매트 복습 ' + totalMinutes + '분'].filter(Boolean).join(' · '),
    '수업에서 해 본 동작만 편하게 연습하세요. 쉬는 시간도 포함돼요.',
    ...picked.map((exercise, index) =>
      [
        `${['준비', '연습', '마무리'][index]} ${homeMinutes[index]}분 · ${exercise.nameKo}${exercise.isUnilateral ? ' (양쪽 합계)' : ''}`,
        exercise.cues[0],
      ].join('\n'),
    ),
    '숨을 편히 쉬고 불편하면 멈춰 주세요.',
  ];
  return {
    focusLabelKo: picked[1]!.nameKo,
    totalMinutes,
    exercises: picked,
    shareTextKo: lines.join('\n\n'),
  };
}

export interface CircuitStationSlot {
  readonly stationOrder: number;
  readonly apparatus: ApparatusType;
  readonly apparatusKo: string;
  readonly exercise: PilatesExercise;
  readonly durationMin: number;
  readonly cueKo: string;
}
export interface MultiApparatusCircuitPlan {
  readonly roundMinutes: number;
  readonly totalMinutes: number;
  readonly stations: readonly CircuitStationSlot[];
  readonly missingApparatus: readonly ApparatusType[];
}

// The ten-minute slot includes setup, instruction, pauses and the change of station.
// Keep the specific equipment and neutral-spine movements fixed across difficulty settings.
const circuitSlots = [
  {
    apparatus: 'reformer',
    equipment: 'reformer',
    ids: ['original-reformer-parallel-footwork', 'original-reformer-supine-arm-press'],
  },
  {
    apparatus: 'chair',
    equipment: 'chair',
    ids: ['original-chair-seated-pedal-press', 'original-chair-seated-knee-lift'],
  },
  {
    apparatus: 'cadillac',
    equipment: 'cadillac',
    ids: ['original-cadillac-table-knee-fold', 'original-cadillac-table-ankle'],
  },
  {
    apparatus: 'barrel',
    equipment: 'ladder-barrel',
    ids: ['original-barrel-standing-hip-extension', 'original-barrel-supported-arm-reach'],
  },
] as const;
const roundMinutes = 10;

function circuitMatch(exercise: PilatesExercise, slot: (typeof circuitSlots)[number]): boolean {
  return (
    slot.ids.some((id) => id === exercise.id) &&
    exercise.apparatus === slot.apparatus &&
    exercise.requiredEquipment?.length === 1 &&
    exercise.requiredEquipment[0] === slot.equipment &&
    exercise.level === '1.0' &&
    exercise.props.every((prop) => prop === 'none') &&
    exercise.spinalPlanes.length === 1 &&
    exercise.spinalPlanes[0] === 'neutral' &&
    !exercise.isCustom &&
    !!exercise.cues[0]?.trim()
  );
}

/** Omitting inventory previews a fully equipped template. Applying it always requires the actual studio inventory. */
export function buildMultiApparatusCircuitMatrix(
  level: DifficultyLevel = '1.0',
  careFocus: StudioCare = 'none',
  pool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
  options: StudioMovementOptions = { ownedEquipment: circuitSlots.map((slot) => slot.equipment) },
): MultiApparatusCircuitPlan {
  const stations: CircuitStationSlot[] = [];
  const missingApparatus: ApparatusType[] = [];
  for (const [index, slot] of circuitSlots.entries()) {
    const exercise = slot.ids
      .map((id) => pool.find((ex) => ex.id === id))
      .find(
        (ex) =>
          ex && circuitMatch(ex, slot) && studioMovementAllowed(ex, options, level, careFocus),
      );
    if (!exercise) {
      missingApparatus.push(slot.apparatus);
      continue;
    }
    stations.push({
      stationOrder: index + 1,
      apparatus: slot.apparatus,
      apparatusKo: slot.apparatus === 'barrel' ? '래더 바렐' : APPARATUS_LABELS[slot.apparatus].ko,
      exercise,
      durationMin: roundMinutes,
      cueKo: exercise.cues[0],
    });
  }
  // Never present the remaining stations as a shorter, complete class.
  if (missingApparatus.length)
    return { roundMinutes, totalMinutes: 0, stations: [], missingApparatus };
  const totalMinutes = stations.reduce((sum, station) => sum + station.durationMin, 0);
  return { roundMinutes, totalMinutes, stations, missingApparatus };
}

export function convertCircuitToSequenceSteps(circuit: MultiApparatusCircuitPlan): SequenceStep[] {
  if (
    circuit.missingApparatus.length ||
    circuit.roundMinutes !== roundMinutes ||
    circuit.stations.length !== circuitSlots.length ||
    circuit.totalMinutes !== circuitSlots.length * roundMinutes ||
    circuit.stations.some(
      (station, index) =>
        station.stationOrder !== index + 1 ||
        station.apparatus !== circuitSlots[index].apparatus ||
        station.durationMin !== roundMinutes ||
        !circuitMatch(station.exercise, circuitSlots[index]) ||
        !isAutomaticMovement(station.exercise) ||
        !matchesRegisteredInstructions(station.exercise),
    )
  )
    return [];
  const created = Date.now();
  return circuit.stations.map((station, index) => ({
    stepId: `circuit-step-${created}-${index + 1}`,
    order: index + 1,
    kind: 'exercise',
    classSection: 'main',
    blockCategory: station.exercise.blockCategory,
    exerciseId: station.exercise.id,
    durationMin: station.durationMin,
    selectedLayer: 'standard',
    sideMode: station.exercise.isUnilateral ? 'left-then-right' : 'together',
    instructorNote: `${station.apparatusKo} ${station.durationMin}분 · 설명과 연습${station.exercise.isUnilateral ? '(양쪽)' : ''}, 휴식, ${index === circuitSlots.length - 1 ? '기구 정리' : '자리 이동'} 포함`,
  }));
}

let sharedAudioCtx: AudioContext | null = null;

export function playStudioBreathMetronomeChime(phase: CoachMovementPhase): void {
  if (typeof window === 'undefined') return;
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return;

  const AudioCtxCtor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtxCtor) return;

  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtxCtor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }

    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();

    // Warm harmonic frequencies matched to movement phase
    const freq =
      phase === 'concentric'
        ? 432
        : phase === 'peak-hold'
          ? 528
          : phase === 'eccentric'
            ? 396
            : 360;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);

    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  } catch {
    // Ignore autoplay-blocked audio contexts
  }
}
