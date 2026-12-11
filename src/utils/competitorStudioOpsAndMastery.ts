import { APPARATUS_LABELS } from '../data/pilatesCatalog';
import {
  ALL_INTERNALIZED_BY_ID,
  ALL_INTERNALIZED_PILATES_EXERCISES,
  MOVEMENT_CARE_TAG_LABELS,
  SPECIALTY_PILATES_EXERCISES,
  type MovementCareTag,
} from '../data/completePilatesSpecialtyRepertoire';
import type { AnatomyVisualZone } from '../data/worldPilatesRepertoire1000';
import type {
  ApparatusType,
  DifficultyLevel,
  PilatesExercise,
  SequenceStep,
} from '../types/pilates';
import type { CoachMovementPhase } from './realtimeAiCoachEngine';
import { isRestStep } from './sequenceEngine';

// =============================================================================
// 1. TRAINERSTUDIO / MINDBODY / GLOFOX BENCHMARK:
//    8-SPOT STUDIO MACHINE MEMORY & SUBSTITUTE INSTRUCTOR BRIEFING
// =============================================================================

export type SpotSpringLoadPref = 'standard' | 'lighter-support' | 'extra-stability';
export type SpotHeadrestPref = 'standard' | 'up-neck-comfort' | 'flat-neutral';

export interface StudioMachineSpotProfile {
  readonly spotNumber: number;
  readonly memberAliasKo: string;
  readonly springLoadPref: SpotSpringLoadPref;
  readonly headrestPref: SpotHeadrestPref;
  readonly propPadNoteKo: string;
  readonly careFocus: 'none' | MovementCareTag;
}

export const STUDIO_SPOT_STORAGE_KEY = 'pf_studio_spot_memory_v1';

export const SPRING_LOAD_PREF_LABELS: Readonly<Record<SpotSpringLoadPref, string>> = {
  standard: '기본 스프링',
  'lighter-support': '한 단계 가볍게 (관절 부담 완화)',
  'extra-stability': '지지 스프링 추가 (흔들림 보조)',
};

export const HEADREST_PREF_LABELS: Readonly<Record<SpotHeadrestPref, string>> = {
  standard: '기본 헤드레스트',
  'up-neck-comfort': '살짝 올림 (목 편안 · 브리지 시 내림)',
  'flat-neutral': '항상 평평하게 (Flat)',
};

export function createDefaultStudioSpots(): readonly StudioMachineSpotProfile[] {
  return [
    {
      spotNumber: 1,
      memberAliasKo: '1번 기구 (창가 · 기본)',
      springLoadPref: 'standard',
      headrestPref: 'standard',
      propPadNoteKo: '기본 세팅',
      careFocus: 'none',
    },
    {
      spotNumber: 2,
      memberAliasKo: '2번 기구 (손목 편안)',
      springLoadPref: 'lighter-support',
      headrestPref: 'up-neck-comfort',
      propPadNoteKo: '전완 박스 패드 · 논슬립 패드 준비',
      careFocus: 'wrist-friendly',
    },
    {
      spotNumber: 3,
      memberAliasKo: '3번 기구 (허리 중립)',
      springLoadPref: 'extra-stability',
      headrestPref: 'up-neck-comfort',
      propPadNoteKo: '무릎 사이 미니볼 · 시트 웨지 준비',
      careFocus: 'low-back-neutral',
    },
    {
      spotNumber: 4,
      memberAliasKo: '4번 기구 (심화 컨트롤)',
      springLoadPref: 'standard',
      headrestPref: 'flat-neutral',
      propPadNoteKo: '정점 3초 홀드 챌린지 가능',
      careFocus: 'none',
    },
    {
      spotNumber: 5,
      memberAliasKo: '5번 기구 (목 긴장 완화)',
      springLoadPref: 'lighter-support',
      headrestPref: 'up-neck-comfort',
      propPadNoteKo: '컬업 시 헤드다운 대체 안내',
      careFocus: 'neck-friendly',
    },
    {
      spotNumber: 6,
      memberAliasKo: '6번 기구 (비어 있음)',
      springLoadPref: 'standard',
      headrestPref: 'standard',
      propPadNoteKo: '신규 체험 회원 배정 추천 자리',
      careFocus: 'none',
    },
  ];
}

export function loadStudioSpotProfiles(): readonly StudioMachineSpotProfile[] {
  if (typeof window === 'undefined') return createDefaultStudioSpots();
  try {
    const raw = window.localStorage.getItem(STUDIO_SPOT_STORAGE_KEY);
    if (!raw) return createDefaultStudioSpots();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return createDefaultStudioSpots();
    return parsed.slice(0, 12) as StudioMachineSpotProfile[];
  } catch {
    return createDefaultStudioSpots();
  }
}

export function saveStudioSpotProfiles(
  spots: readonly StudioMachineSpotProfile[],
): readonly StudioMachineSpotProfile[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STUDIO_SPOT_STORAGE_KEY, JSON.stringify(spots));
    } catch {
      // Ignore storage quota issues
    }
  }
  return spots;
}

export function buildSubstituteInstructorSpotBriefMarkdown(
  classTitle: string,
  apparatus: ApparatusType | 'mixed',
  spots: readonly StudioMachineSpotProfile[],
): string {
  const appKo = apparatus === 'mixed' ? '복합 기구' : APPARATUS_LABELS[apparatus].ko;
  const lines: string[] = [
    `# 강사 인수인계 · 기구 자리별 맞춤 세팅 카드 — ${classTitle || '그룹 수업'}`,
    '',
    `- 사용 기구: ${appKo} (${spots.length}대 기준)`,
    '- 개인정보 보호: 실명·연락처 대신 자리 별칭과 기구 세팅 메모만 기록합니다.',
    '',
    '## 기구 번호별 스프링 · 헤드레스트 · 소도구 준비',
    '',
  ];

  for (const sp of spots) {
    const careKo =
      sp.careFocus === 'none' ? '일반 진행' : MOVEMENT_CARE_TAG_LABELS[sp.careFocus];
    lines.push(
      `- **${sp.spotNumber}번 자리 (${sp.memberAliasKo})**: ${SPRING_LOAD_PREF_LABELS[sp.springLoadPref]} · ${HEADREST_PREF_LABELS[sp.headrestPref]} · 배려 포인트(${careKo}) · 메모: ${sp.propPadNoteKo || '없음'}`,
    );
  }

  return lines.join('\n');
}

// =============================================================================
// 2. APLOMB BENCHMARK:
//    OWNABLE SKILL MASTERY TREE & 2-PASS CERTIFICATION TRACKER
// =============================================================================

export interface SkillMasteryEntry {
  readonly exerciseId: string;
  readonly exerciseNameKo: string;
  readonly passCount: number; // 0 = learning, 1 = 1st pass (>=85), 2+ = mastered!
  readonly bestScore: number;
  readonly updatedAt: string;
}

export interface SkillProgressionChain {
  readonly foundation: PilatesExercise;
  readonly target: PilatesExercise;
  readonly challenge: PilatesExercise;
  readonly targetPassCount: number;
  readonly isMastered: boolean;
  readonly statusLabelKo: string;
}

export const SKILL_MASTERY_STORAGE_KEY = 'pf_aplomb_skill_mastery_v1';

export function loadSkillMasteryMap(): Readonly<Record<string, SkillMasteryEntry>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SKILL_MASTERY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, SkillMasteryEntry>;
  } catch {
    return {};
  }
}

export function recordSkillMasteryAttempt(
  exercise: Pick<PilatesExercise, 'id' | 'nameKo'>,
  score: number,
  passThreshold = 85,
): {
  readonly nextMap: Readonly<Record<string, SkillMasteryEntry>>;
  readonly entry: SkillMasteryEntry;
  readonly newlyMastered: boolean;
} {
  const prevMap = loadSkillMasteryMap();
  const prev = prevMap[exercise.id];
  const passed = score >= passThreshold;
  const prevPasses = prev?.passCount ?? 0;
  const nextPasses = passed ? prevPasses + 1 : prevPasses;

  const entry: SkillMasteryEntry = {
    exerciseId: exercise.id,
    exerciseNameKo: exercise.nameKo,
    passCount: nextPasses,
    bestScore: Math.max(prev?.bestScore ?? 0, Math.round(score)),
    updatedAt: new Date().toISOString(),
  };

  const nextMap: Record<string, SkillMasteryEntry> = {
    ...prevMap,
    [exercise.id]: entry,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SKILL_MASTERY_STORAGE_KEY, JSON.stringify(nextMap));
    } catch {
      // Ignore quota errors
    }
  }

  return {
    nextMap,
    entry,
    newlyMastered: prevPasses < 2 && nextPasses >= 2,
  };
}

export function resolveSkillProgressionChain(
  targetExercise: PilatesExercise,
  masteryMap: Readonly<Record<string, SkillMasteryEntry>>,
  pool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
): SkillProgressionChain {
  const sameBlockApp = pool.filter(
    (ex) =>
      ex.apparatus === targetExercise.apparatus &&
      ex.blockCategory === targetExercise.blockCategory &&
      ex.id !== targetExercise.id,
  );

  const foundation =
    sameBlockApp.find((ex) => ex.level === '1.0') ??
    pool.find((ex) => ex.apparatus === targetExercise.apparatus && ex.level === '1.0') ??
    targetExercise;

  const challenge =
    sameBlockApp.find((ex) => ex.level === '2.0') ??
    sameBlockApp.find((ex) => ex.level === '1.5' && ex.id !== foundation.id) ??
    targetExercise;

  const passCount = masteryMap[targetExercise.id]?.passCount ?? 0;
  const isMastered = passCount >= 2;
  const statusLabelKo = isMastered
    ? '마스터 완료 (2/2 통과)'
    : passCount === 1
      ? '1회 통과 (1/2 · 한 번 더 85점 이상 시 마스터)'
      : '연습 중 (0/2 · 85점 이상 2회 통과 시 마스터)';

  return {
    foundation,
    target: targetExercise,
    challenge,
    targetPassCount: passCount,
    isMastered,
    statusLabelKo,
  };
}

// =============================================================================
// 3. BETWEEN-CLASS 10-MIN WALL & HOME HOMEWORK ASSIGNER
// =============================================================================

export interface HomeRoutineHomeworkCard {
  readonly focusLabelKo: string;
  readonly totalMinutes: number;
  readonly exercises: readonly PilatesExercise[];
  readonly shareTextKo: string;
}

export function buildBetweenClassHomeworkCard(
  classTitle: string,
  dominantZone: AnatomyVisualZone = 'core',
  careFocus: 'none' | MovementCareTag = 'none',
): HomeRoutineHomeworkCard {
  const homeDomains = SPECIALTY_PILATES_EXERCISES.filter(
    (ex) =>
      ex.apparatus === 'mat' &&
      (ex.specialtyDomain === 'wall-home-prop-sculpt' ||
        ex.specialtyDomain === 'senior-desk-daily-reset') &&
      !ex.id.includes('--'),
  );

  const filtered = homeDomains.filter((ex) =>
    careFocus === 'none' ? true : ex.careTags.includes(careFocus),
  );
  const candidates = filtered.length >= 3 ? filtered : homeDomains;

  const zoneMatches = candidates.filter(
    (ex) => ex.anatomyInsight.anatomyVisualZone === dominantZone,
  );
  const warmupPick =
    candidates.find((ex) => ex.blockCategory === 'warmup') ?? candidates[0];
  const mainPick =
    zoneMatches.find((ex) => ex.id !== warmupPick?.id) ??
    candidates.find((ex) => ex.id !== warmupPick?.id) ??
    candidates[0];
  const coolPick =
    candidates.find(
      (ex) =>
        ex.blockCategory === 'cooldown' &&
        ex.id !== warmupPick?.id &&
        ex.id !== mainPick?.id,
    ) ??
    candidates.find((ex) => ex.id !== warmupPick?.id && ex.id !== mainPick?.id) ??
    candidates[0];

  const picked = [warmupPick, mainPick, coolPick].filter(
    (x): x is NonNullable<typeof x> => Boolean(x),
  );

  const zoneNameMap: Readonly<Record<AnatomyVisualZone, string>> = {
    core: '중심 코어 유지',
    glutes: '둔근 · 하체 지지',
    spine: '척추 분절 · 등 펴기',
    shoulder: '어깨 · 날개뼈 이완',
    lateral: '옆구리 · 회전 균형',
    hip: '고관절 · 골반 정렬',
  };

  const focusLabelKo = zoneNameMap[dominantZone];
  const lines: string[] = [
    `[다음 수업 전 10분 홈·월 필라테스 복습 루틴]`,
    `오늘 ‘${classTitle || '필라테스 수업'}’에서 깨운 ${focusLabelKo} 감각을 집에서 기구 없이 10분만 이어가 보세요.`,
    '',
    ...picked.map(
      (ex, idx) =>
        `${idx + 1}. ${ex.nameKo} (약 3분)\n   • 호흡: ${ex.breathPattern}\n   • 포인트: ${ex.cues[0]}`,
    ),
    '',
    '• 체크 방법: 무리해서 횟수를 채우기보다 돌아오는 3초 속도와 편안한 호흡에만 집중해 주세요.',
  ];

  return {
    focusLabelKo,
    totalMinutes: 10,
    exercises: picked,
    shareTextKo: lines.join('\n'),
  };
}

// =============================================================================
// 4. CLUB PILATES / BOUTIQUE STUDIO 4-STATION MULTI-APPARATUS CIRCUIT PLANNER
// =============================================================================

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
}

export function buildMultiApparatusCircuitMatrix(
  level: DifficultyLevel = '1.5',
  careFocus: 'none' | MovementCareTag = 'none',
  pool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
): MultiApparatusCircuitPlan {
  const stationOrderList: readonly ApparatusType[] = [
    'reformer',
    'chair',
    'cadillac',
    'barrel',
  ];

  const stations: CircuitStationSlot[] = stationOrderList.map((app, idx) => {
    const matches = pool.filter((ex) => {
      if (ex.apparatus !== app) return false;
      if (level === '1.0' && ex.level !== '1.0') return false;
      if (level === '1.5' && ex.level === '2.0') return false;
      if (careFocus !== 'none') {
        const specItem = SPECIALTY_PILATES_EXERCISES.find((s) => s.id === ex.id);
        if (specItem && !specItem.careTags.includes(careFocus)) return false;
      }
      return true;
    });

    const chosen =
      matches.find((ex) => ex.id.startsWith('specialty-')) ??
      matches[0] ??
      pool.find((ex) => ex.apparatus === app) ??
      ALL_INTERNALIZED_PILATES_EXERCISES[idx]!;

    return {
      stationOrder: idx + 1,
      apparatus: app,
      apparatusKo: APPARATUS_LABELS[app].ko,
      exercise: chosen,
      durationMin: 10,
      cueKo: chosen.cues[0] ?? '호흡에 맞춰 돌아오는 속도를 일정하게 유지합니다.',
    };
  });

  return {
    roundMinutes: 10,
    totalMinutes: 50,
    stations,
  };
}

export function convertCircuitToSequenceSteps(
  circuit: MultiApparatusCircuitPlan,
): SequenceStep[] {
  return circuit.stations.map((st, idx) => ({
    stepId: `circuit-step-${Date.now()}-${idx + 1}`,
    order: idx + 1,
    kind: 'exercise',
    blockCategory: st.exercise.blockCategory,
    exerciseId: st.exercise.id,
    durationMin: st.durationMin,
    selectedLayer: 'standard',
    sideMode: st.exercise.isUnilateral ? 'left-then-right' : 'together',
    instructorNote: `[스테이션 ${st.stationOrder} · ${st.apparatusKo}] 10분 순환 서킷`,
  }));
}

// =============================================================================
// 5. WEB AUDIO SINGING-BOWL BREATH & TEMPO METRONOME CHIME (ZERO ASSET)
// =============================================================================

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

export function resolvePrimarySequenceExercise(
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): PilatesExercise {
  const firstStep = steps.find((s) => !isRestStep(s));
  if (firstStep) {
    const found =
      exercises.find((e) => e.id === firstStep.exerciseId) ??
      ALL_INTERNALIZED_BY_ID.get(firstStep.exerciseId);
    if (found) return found;
  }
  return exercises[0] ?? ALL_INTERNALIZED_PILATES_EXERCISES[0]!;
}
