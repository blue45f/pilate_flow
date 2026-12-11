import { APPARATUS_LABELS, POSITION_LABELS } from '../data/pilatesCatalog';
import { getExerciseAnatomyInsight, getProgressionTree } from '../data/worldPilatesRepertoire1000';
import {
  ALL_INTERNALIZED_BY_ID,
  ALL_INTERNALIZED_PILATES_EXERCISES,
  MOVEMENT_CARE_TAG_LABELS,
  inferMovementCareTags,
  type MovementCareTag,
} from '../data/completePilatesSpecialtyRepertoire';
import type { VisualPhaseId } from '../data/movementVisualRigCatalog';
import type { LayerMode, PilatesExercise } from '../types/pilates';
import type { EstimatedPoseLandmarks, PoseAnalysisResult } from './onDevicePoseAnalyzer';

export type CoachMovementPhase = 'setup' | 'concentric' | 'peak-hold' | 'eccentric';

export type BreathAction = 'inhale' | 'exhale' | 'steady';

export type TempoQuality = 'controlled' | 'rushed' | 'steady';

export type TempoPresetId = 'slow-313' | 'flow-212' | 'deep-424' | 'pulse-151';

export interface TempoCadencePreset {
  readonly id: TempoPresetId;
  readonly labelKo: string;
  readonly badgeKo: string;
  readonly concentricSec: number;
  readonly holdSec: number;
  readonly eccentricSec: number;
}

export const TEMPO_CADENCE_PRESETS: Readonly<Record<TempoPresetId, TempoCadencePreset>> = {
  'slow-313': {
    id: 'slow-313',
    labelKo: '정석 컨트롤 (3-1-3초)',
    badgeKo: '3 · 1 · 3s',
    concentricSec: 3,
    holdSec: 1,
    eccentricSec: 3,
  },
  'flow-212': {
    id: 'flow-212',
    labelKo: '유려한 플로우 (2-1-2초)',
    badgeKo: '2 · 1 · 2s',
    concentricSec: 2,
    holdSec: 1,
    eccentricSec: 2,
  },
  'deep-424': {
    id: 'deep-424',
    labelKo: '깊고 느린 복귀 (4-2-4초)',
    badgeKo: '4 · 2 · 4s',
    concentricSec: 4,
    holdSec: 2,
    eccentricSec: 4,
  },
  'pulse-151': {
    id: 'pulse-151',
    labelKo: '경쾌한 리듬·점프 (1.5-0.5-1.5초)',
    badgeKo: '1.5 · 0.5 · 1.5s',
    concentricSec: 1.5,
    holdSec: 0.5,
    eccentricSec: 1.5,
  },
};

export interface BiomechanicalCheckpoint {
  readonly id: string;
  readonly labelKo: string;
  readonly detailKo: string;
  readonly priority: 'safety' | 'alignment' | 'breath';
}

export interface ExerciseAiCoachProfile {
  readonly exerciseId: string;
  readonly nameKo: string;
  readonly apparatusKo: string;
  readonly positionKo: string;
  readonly defaultTempoId: TempoPresetId;
  readonly recommendedReps: number;
  readonly recommendedSets: number;
  readonly isUnilateral: boolean;
  readonly concentricBreath: BreathAction;
  readonly eccentricBreath: BreathAction;
  readonly phaseLabelsKo: Readonly<Record<CoachMovementPhase, string>>;
  readonly breathGuideByPhaseKo: Readonly<Record<CoachMovementPhase, string>>;
  readonly checkpoints: readonly BiomechanicalCheckpoint[];
  readonly voiceScript: {
    readonly setupKo: string;
    readonly concentricCueKo: string;
    readonly holdCueKo: string;
    readonly eccentricCueKo: string;
    readonly rushedWarningKo: string;
    readonly sideSwitchKo: string;
  };
  readonly careTags: readonly MovementCareTag[];
  readonly careTagLabelsKo: readonly string[];
  readonly easierAlternativeId: string | null;
  readonly harderAlternativeId: string | null;
}

export type CoachSimFaultId = 'ideal' | 'rushed-return' | 'shoulder-shrug' | 'pelvis-shift';

export interface CoachSimFaultPreset {
  readonly id: CoachSimFaultId;
  readonly labelKo: string;
  readonly descriptionKo: string;
}

export const COACH_SIM_FAULT_PRESETS: readonly CoachSimFaultPreset[] = [
  {
    id: 'ideal',
    labelKo: '안정적인 호흡·정렬',
    descriptionKo: '목표 속도와 좌우 수평 균형을 고르게 유지하는 상태',
  },
  {
    id: 'rushed-return',
    labelKo: '돌아올 때 빨라짐',
    descriptionKo: '제자리로 돌아올 때 스프링에 끌려 속도가 급해진 상태',
  },
  {
    id: 'shoulder-shrug',
    labelKo: '어깨 으쓱 올라감',
    descriptionKo: '힘을 줄 때 목·어깨가 긴장해 한쪽 어깨가 들린 상태',
  },
  {
    id: 'pelvis-shift',
    labelKo: '골반 한쪽 쏠림',
    descriptionKo: '몸 중심선에서 골반이 한쪽으로 치우친 상태',
  },
];

export interface CompletedRepRecord {
  readonly repNumber: number;
  readonly side: 'both' | 'left' | 'right';
  readonly concentricSec: number;
  readonly eccentricSec: number;
  readonly symmetryScore: number;
  readonly tempoScore: number;
  readonly overallScore: number;
  readonly tempoQuality: TempoQuality;
}

export interface LiveCoachSnapshot {
  readonly phase: CoachMovementPhase;
  readonly artworkPhase: VisualPhaseId;
  readonly breathAction: BreathAction;
  readonly breathPromptKo: string;
  readonly excursionPct: number;
  readonly currentRep: number;
  readonly targetReps: number;
  readonly currentSet: number;
  readonly targetSets: number;
  readonly activeSide: 'both' | 'left' | 'right';
  readonly symmetryScore: number;
  readonly tempoScore: number;
  readonly formScore: number;
  readonly tempoQuality: TempoQuality;
  readonly lastRepEccentricSec: number | null;
  readonly primaryFeedbackKo: string;
  readonly secondaryFeedbackKo: string;
  readonly recommendedLayer: LayerMode;
  readonly layerReasonKo: string;
  readonly completedReps: readonly CompletedRepRecord[];
  readonly isSetComplete: boolean;
}

export interface AiCoachPracticeLogEntry {
  readonly id: string;
  readonly practicedAt: string;
  readonly exerciseId: string;
  readonly exerciseNameKo: string;
  readonly apparatusKo: string;
  readonly mode: 'camera' | 'simulator' | 'recorded';
  readonly completedReps: number;
  readonly completedSets: number;
  readonly avgFormScore: number;
  readonly avgSymmetryScore: number;
  readonly avgTempoScore: number;
  readonly recommendedLayer: LayerMode;
  readonly summaryNoteKo: string;
}

export const AI_COACH_PRACTICE_STORAGE_KEY = 'pf_ai_coach_practice_logs_v1';

export const AI_COACH_NON_MEDICAL_NOTICE_KO =
  '100% 기기 내(On-Device) 실시간 자세·템포 참고 코칭 · 카메라 영상은 서버로 저장·전송되지 않으며 의학적 판단을 대신하지 않습니다.';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function inferDefaultTempo(exercise: PilatesExercise): TempoPresetId {
  const text = `${exercise.nameKo} ${exercise.nameEn}`;
  if (
    exercise.tempo === 'athletic-burn' ||
    /점프|펄스|비츠|헌드레드|러닝|마운틴|jump|pulse|beat|hundred|running|climber/i.test(text)
  ) {
    return 'pulse-151';
  }
  if (
    /분절|롤업|롤다운|티저|숏스파인|아티큘|articula|roll[\s-]*(?:up|down)|teaser|short[\s-]*spine|eccentric|편심성/i.test(
      text,
    )
  ) {
    return 'deep-424';
  }
  if (exercise.tempo === 'moderate-flow') {
    return 'flow-212';
  }
  return 'slow-313';
}

function parseBreathDirection(breathPattern: string): {
  concentricBreath: BreathAction;
  eccentricBreath: BreathAction;
} {
  const cleaned = breathPattern.trim();
  const arrowParts = cleaned.split(/→|->/);
  if (arrowParts.length >= 2) {
    const first = arrowParts[0]!;
    const second = arrowParts[1]!;
    const firstIsInhale = /들쉬|들이마시|마시며|In\b/i.test(first) && !/^내쉬/.test(first);
    const secondIsExhale = /내쉬|뱉으|Out\b/i.test(second);
    if (firstIsInhale && secondIsExhale) {
      // Check if first part is merely "준비" (setup)
      if (/준비|세팅/.test(first)) {
        return { concentricBreath: 'exhale', eccentricBreath: 'inhale' };
      }
      return { concentricBreath: 'inhale', eccentricBreath: 'exhale' };
    }
  }
  return { concentricBreath: 'exhale', eccentricBreath: 'inhale' };
}

function findGentleOrHarderSwap(exercise: PilatesExercise): {
  easierId: string | null;
  harderId: string | null;
} {
  const tree = getProgressionTree(exercise.id);
  let easierId = tree.easier[0]?.id ?? null;
  let harderId = tree.harder[0]?.id ?? null;

  if (!easierId && exercise.id.includes('--')) {
    const baseId = exercise.id.split('--')[0]!;
    if (ALL_INTERNALIZED_BY_ID.has(baseId) && baseId !== exercise.id) {
      easierId = baseId;
    }
  }
  if (!easierId) {
    const gentlePrepId = `${exercise.id}--gentle-prep`;
    const worldPrepId = `${exercise.id}--var-prep`;
    if (ALL_INTERNALIZED_BY_ID.has(gentlePrepId)) easierId = gentlePrepId;
    else if (ALL_INTERNALIZED_BY_ID.has(worldPrepId)) easierId = worldPrepId;
  }
  if (!harderId) {
    const candidates = [
      `${exercise.id}--eccentric-hold`,
      `${exercise.id}--var-single-leg`,
      `${exercise.id}--var-light-spring`,
      `${exercise.id}--var-pulse`,
      `${exercise.id}--var-hold`,
    ];
    for (const cid of candidates) {
      if (ALL_INTERNALIZED_BY_ID.has(cid)) {
        harderId = cid;
        break;
      }
    }
  }

  // Fallback within same apparatus + blockCategory
  if (!easierId || !harderId) {
    for (const candidate of ALL_INTERNALIZED_PILATES_EXERCISES) {
      if (candidate.id === exercise.id) continue;
      if (
        candidate.apparatus === exercise.apparatus &&
        candidate.blockCategory === exercise.blockCategory
      ) {
        if (!easierId && Number(candidate.level) < Number(exercise.level)) {
          easierId = candidate.id;
        }
        if (!harderId && Number(candidate.level) > Number(exercise.level)) {
          harderId = candidate.id;
        }
        if (easierId && harderId) break;
      }
    }
  }

  return { easierId, harderId };
}

/**
 * Generates a deterministic, biomechanically accurate AI Coach target profile
 * for ANY of the 2,110+ internalized movements or user-authored custom movements.
 */
export function buildExerciseAiCoachProfile(exercise: PilatesExercise): ExerciseAiCoachProfile {
  const insight = getExerciseAnatomyInsight(exercise);
  const defaultTempoId = inferDefaultTempo(exercise);
  const { concentricBreath, eccentricBreath } = parseBreathDirection(exercise.breathPattern);
  const careTags = inferMovementCareTags(exercise);
  const { easierId, harderId } = findGentleOrHarderSwap(exercise);

  const recommendedReps = exercise.isUnilateral
    ? 8
    : defaultTempoId === 'pulse-151'
      ? 12
      : defaultTempoId === 'deep-424'
        ? 6
        : 10;
  const recommendedSets = exercise.blockCategory === 'warmup' || exercise.blockCategory === 'cooldown' ? 1 : 2;

  const checkpoints: BiomechanicalCheckpoint[] = [];

  if (
    exercise.apparatus === 'reformer' &&
    (exercise.blockCategory === 'bridging' || /숏스파인|short[\s-]*spine/i.test(`${exercise.nameKo} ${exercise.nameEn}`))
  ) {
    checkpoints.push({
      id: 'headrest-flat',
      labelKo: '헤드레스트 평평하게(Flat) 고정',
      detailKo: '골반이 들리는 구간에서 경추 압박이 생기지 않도록 헤드레스트를 완전히 내린 뒤 시작합니다.',
      priority: 'safety',
    });
  } else if (exercise.precautions.trim()) {
    checkpoints.push({
      id: 'precaution-guard',
      labelKo: '관절 보호 세팅 점검',
      detailKo: exercise.precautions.trim(),
      priority: 'safety',
    });
  }

  checkpoints.push({
    id: 'fault-primary',
    labelKo: `${insight.agonistsKo.slice(0, 2).join('·')} 중심 정렬`,
    detailKo: insight.commonFaultsKo[0]?.fixCue ?? exercise.cues[0] ?? '어깨와 골반 수평을 고르게 유지하세요.',
    priority: 'alignment',
  });

  checkpoints.push({
    id: 'breath-cadence',
    labelKo: '호흡·편심성 브레이크 동기화',
    detailKo:
      exercise.breathPattern ||
      '가장 힘을 쓰는 구간에서 길게 내쉬고, 돌아올 때 반동 없이 일정한 속도로 제어합니다.',
    priority: 'breath',
  });

  const concBreathWord = concentricBreath === 'inhale' ? '코로 깊게 들이마시며' : '입으로 가늘게 내쉬며';
  const eccBreathWord = eccentricBreath === 'inhale' ? '코로 들이마시며' : '길게 내쉬며';

  const phaseLabelsKo: Record<CoachMovementPhase, string> = {
    setup: '시작 정렬 준비',
    concentric: concentricBreath === 'inhale' ? '확장 · 들숨 구간' : '수축 · 날숨 구간',
    'peak-hold': '정점 정렬 유지',
    eccentric: '편심성 제어 복귀',
  };

  const breathGuideByPhaseKo: Record<CoachMovementPhase, string> = {
    setup: '코로 가볍게 숨을 채우며 어깨와 골반 중심축을 세웁니다',
    concentric: `${concBreathWord} 목표 근육으로 매끄럽게 밀고 나갑니다`,
    'peak-hold': '숨을 참지 말고 중심선을 길게 유지하며 정점을 지킵니다',
    eccentric: `${eccBreathWord} 반동 없이 시작 위치로 천천히 되돌아옵니다`,
  };

  return {
    exerciseId: exercise.id,
    nameKo: exercise.nameKo,
    apparatusKo: APPARATUS_LABELS[exercise.apparatus].ko,
    positionKo: POSITION_LABELS[exercise.bodyPosition].ko,
    defaultTempoId,
    recommendedReps,
    recommendedSets,
    isUnilateral: exercise.isUnilateral,
    concentricBreath,
    eccentricBreath,
    phaseLabelsKo,
    breathGuideByPhaseKo,
    checkpoints,
    voiceScript: {
      setupKo: `${exercise.nameKo} 준비합니다. ${exercise.cues[0] ?? '어깨와 골반 수평을 맞추고 호흡을 가다듬으세요.'}`,
      concentricCueKo: `${concBreathWord} 반동 없이 길게 움직여 주세요.`,
      holdCueKo: '정점에서 목과 어깨 긴장을 빼고 중심을 단단히 유지합니다.',
      eccentricCueKo: `${eccBreathWord} 스프링과 중력을 버티며 천천히 돌아오세요.`,
      rushedWarningKo: '복귀 속도가 빨라졌어요. 마지막 구간까지 속근육으로 부드럽게 브레이크를 걸어 주세요.',
      sideSwitchKo: '왼쪽 세트를 마쳤습니다. 호흡을 정돈하고 오른쪽 대칭 세트로 이어 갑니다.',
    },
    careTags,
    careTagLabelsKo: careTags.map((t) => MOVEMENT_CARE_TAG_LABELS[t]),
    easierAlternativeId: easierId,
    harderAlternativeId: harderId,
  };
}

/**
 * Extracts a normalized 0..1 movement excursion signal from live camera pose landmarks
 * by tracking vertical/horizontal displacement envelope relative to a rolling window.
 */
export class LandmarkExcursionNormalizer {
  private history: number[] = [];
  private smoothedSignal = 0;

  reset(): void {
    this.history = [];
    this.smoothedSignal = 0;
  }

  pushLandmarks(landmarks: EstimatedPoseLandmarks): number {
    if (landmarks.coverageRatio < 0.015) {
      return this.smoothedSignal;
    }
    const shMidY = (landmarks.leftShoulder.y + landmarks.rightShoulder.y) / 2;
    const hipMidY = (landmarks.leftHip.y + landmarks.rightHip.y) / 2;
    const kneeMidY = (landmarks.leftKnee.y + landmarks.rightKnee.y) / 2;
    const torsoSpan = Math.abs(hipMidY - shMidY);
    const legSpan = Math.abs(kneeMidY - hipMidY);
    // Composite kinematic scalar sensitive to squats, bridges, roll-ups, lunges, and arm/torso shifts
    const composite = shMidY * 0.48 + hipMidY * 0.34 + (torsoSpan + legSpan) * 0.18;

    this.history.push(composite);
    if (this.history.length > 90) {
      this.history.shift();
    }
    if (this.history.length < 8) {
      return 0.1;
    }

    const minVal = Math.min(...this.history);
    const maxVal = Math.max(...this.history);
    const span = maxVal - minVal;
    // Require meaningful motion (> 2.2% of frame height) before triggering full excursion
    if (span < 0.022) {
      this.smoothedSignal = this.smoothedSignal * 0.85 + 0.08 * 0.15;
      return this.smoothedSignal;
    }
    const rawNorm = clamp((composite - minVal) / span, 0, 1);
    this.smoothedSignal = this.smoothedSignal * 0.62 + rawNorm * 0.38;
    return this.smoothedSignal;
  }
}

/**
 * Stateful Real-Time AI Movement, Tempo, Rep & Breath Tracker.
 * Handles hysteresis rep counting, eccentric velocity evaluation, symmetry aggregation,
 * and Zing/ReformerFlow-style adaptive layer recommendations.
 */
export class RealTimeKinematicCoachSession {
  private profile: ExerciseAiCoachProfile;
  private tempo: TempoCadencePreset;
  private targetReps: number;
  private targetSets: number;
  private currentRep = 0;
  private currentSet = 1;
  private activeSide: 'both' | 'left' | 'right';
  private phase: CoachMovementPhase = 'setup';
  private reachedPeakInCycle = false;
  private cycleStartMs: number | null = null;
  private peakStartMs: number | null = null;
  private eccentricStartMs: number | null = null;
  private lastExcursion = 0;
  private completedReps: CompletedRepRecord[] = [];
  private symmetryAccumulator: number[] = [];
  private latestSymmetryScore = 96;
  private latestTempoScore = 94;
  private latestTempoQuality: TempoQuality = 'steady';
  private lastRepEccentricSec: number | null = null;
  private primaryFeedbackKo: string;
  private secondaryFeedbackKo: string;

  constructor(
    profile: ExerciseAiCoachProfile,
    options?: {
      tempoId?: TempoPresetId;
      targetReps?: number;
      targetSets?: number;
    },
  ) {
    this.profile = profile;
    this.tempo = TEMPO_CADENCE_PRESETS[options?.tempoId ?? profile.defaultTempoId];
    this.targetReps = Math.max(1, options?.targetReps ?? profile.recommendedReps);
    this.targetSets = Math.max(1, options?.targetSets ?? profile.recommendedSets);
    this.activeSide = profile.isUnilateral ? 'left' : 'both';
    this.primaryFeedbackKo = profile.voiceScript.setupKo;
    this.secondaryFeedbackKo = profile.checkpoints[1]?.detailKo ?? profile.breathGuideByPhaseKo.setup;
  }

  setTempo(tempoId: TempoPresetId): void {
    this.tempo = TEMPO_CADENCE_PRESETS[tempoId];
  }

  setTargets(reps: number, sets: number): void {
    this.targetReps = clamp(Math.round(reps), 1, 50);
    this.targetSets = clamp(Math.round(sets), 1, 10);
  }

  reset(): void {
    this.currentRep = 0;
    this.currentSet = 1;
    this.activeSide = this.profile.isUnilateral ? 'left' : 'both';
    this.phase = 'setup';
    this.reachedPeakInCycle = false;
    this.cycleStartMs = null;
    this.peakStartMs = null;
    this.eccentricStartMs = null;
    this.lastExcursion = 0;
    this.completedReps = [];
    this.symmetryAccumulator = [];
    this.latestSymmetryScore = 96;
    this.latestTempoScore = 94;
    this.latestTempoQuality = 'steady';
    this.lastRepEccentricSec = null;
    this.primaryFeedbackKo = this.profile.voiceScript.setupKo;
    this.secondaryFeedbackKo =
      this.profile.checkpoints[1]?.detailKo ?? this.profile.breathGuideByPhaseKo.setup;
  }

  /**
   * Advances the session state by one frame.
   * @param excursion01 Normalized movement excursion in [0, 1] (0 = start/rest, 1 = peak contraction/extension)
   * @param timestampMs Monotonic timestamp in ms
   * @param poseResult Optional on-device pose symmetry result
   */
  stepFrame(
    excursion01: number,
    timestampMs: number,
    poseResult?: PoseAnalysisResult | null,
  ): { snapshot: LiveCoachSnapshot; repJustCompleted: CompletedRepRecord | null; sideSwitched: boolean } {
    const exc = clamp(excursion01, 0, 1);
    const delta = exc - this.lastExcursion;
    this.lastExcursion = exc;

    if (poseResult && poseResult.landmarks.coverageRatio >= 0.015) {
      this.latestSymmetryScore = poseResult.metrics.balanceScore;
      this.symmetryAccumulator.push(poseResult.metrics.balanceScore);
      if (this.symmetryAccumulator.length > 30) {
        this.symmetryAccumulator.shift();
      }
    }

    let repJustCompleted: CompletedRepRecord | null = null;
    let sideSwitched = false;

    const HIGH_THRESHOLD = 0.74;
    const LOW_THRESHOLD = 0.24;

    if (!this.reachedPeakInCycle) {
      if (exc >= LOW_THRESHOLD && this.cycleStartMs === null) {
        this.cycleStartMs = timestampMs;
        this.phase = 'concentric';
        this.primaryFeedbackKo = this.profile.voiceScript.concentricCueKo;
      } else if (exc >= HIGH_THRESHOLD) {
        this.reachedPeakInCycle = true;
        this.peakStartMs = timestampMs;
        this.eccentricStartMs = null;
        this.phase = 'peak-hold';
        this.primaryFeedbackKo = this.profile.voiceScript.holdCueKo;
      } else if (this.cycleStartMs !== null) {
        this.phase = 'concentric';
      } else {
        this.phase = 'setup';
      }
    } else {
      // Already reached peak -> watch peak-hold then eccentric return
      if (exc < HIGH_THRESHOLD - 0.06 && this.eccentricStartMs === null) {
        this.eccentricStartMs = timestampMs;
        this.phase = 'eccentric';
        this.primaryFeedbackKo = this.profile.voiceScript.eccentricCueKo;
      } else if (exc >= HIGH_THRESHOLD - 0.06 && Math.abs(delta) < 0.03) {
        this.phase = 'peak-hold';
      }

      if (exc <= LOW_THRESHOLD) {
        // Completed 1 full controlled or rushed rep!
        const concEnd = this.peakStartMs ?? timestampMs;
        const concStart = this.cycleStartMs ?? concEnd - this.tempo.concentricSec * 1000;
        const eccStart = this.eccentricStartMs ?? concEnd;

        const concentricSec = Math.max(0.4, Number(((concEnd - concStart) / 1000).toFixed(1)));
        const eccentricSec = Math.max(0.3, Number(((timestampMs - eccStart) / 1000).toFixed(1)));
        this.lastRepEccentricSec = eccentricSec;

        const minControlledEccentric = this.tempo.eccentricSec * 0.65;
        const isRushed = eccentricSec < minControlledEccentric;
        const tempoQuality: TempoQuality = isRushed ? 'rushed' : 'controlled';
        this.latestTempoQuality = tempoQuality;

        const ratio = eccentricSec / Math.max(0.5, this.tempo.eccentricSec);
        const tempoScore = isRushed
          ? Math.round(clamp(58 + ratio * 34, 48, 82))
          : Math.round(clamp(100 - Math.abs(1 - Math.min(ratio, 1.35)) * 22, 84, 100));
        this.latestTempoScore = tempoScore;

        const avgSym =
          this.symmetryAccumulator.length > 0
            ? Math.round(
                this.symmetryAccumulator.reduce((acc, v) => acc + v, 0) /
                  this.symmetryAccumulator.length,
              )
            : this.latestSymmetryScore;

        const overallScore = Math.round(avgSym * 0.54 + tempoScore * 0.46);

        this.currentRep += 1;
        const record: CompletedRepRecord = {
          repNumber: this.currentRep,
          side: this.activeSide,
          concentricSec,
          eccentricSec,
          symmetryScore: avgSym,
          tempoScore,
          overallScore,
          tempoQuality,
        };
        this.completedReps = [...this.completedReps, record];
        repJustCompleted = record;

        // Reset cycle markers
        this.reachedPeakInCycle = false;
        this.cycleStartMs = null;
        this.peakStartMs = null;
        this.eccentricStartMs = null;
        this.symmetryAccumulator = [];
        this.phase = 'setup';

        if (isRushed) {
          this.primaryFeedbackKo = this.profile.voiceScript.rushedWarningKo;
        } else {
          this.primaryFeedbackKo = `${this.currentRep}회 안정적으로 마무리했어요. 호흡을 이어 가세요.`;
        }

        // Advance unilateral side or set when targetReps reached
        if (this.currentRep >= this.targetReps) {
          if (this.profile.isUnilateral && this.activeSide === 'left') {
            this.activeSide = 'right';
            this.currentRep = 0;
            sideSwitched = true;
            this.primaryFeedbackKo = this.profile.voiceScript.sideSwitchKo;
          } else if (this.currentSet < this.targetSets) {
            this.currentSet += 1;
            this.currentRep = 0;
            if (this.profile.isUnilateral) this.activeSide = 'left';
            this.primaryFeedbackKo = `${this.currentSet - 1}세트를 마쳤습니다. 호흡 정돈 후 ${this.currentSet}세트로 들어갑니다.`;
          } else {
            this.primaryFeedbackKo = `목표한 ${this.targetSets}세트를 모두 완주했습니다. 마지막 정렬 호흡으로 마무리하세요.`;
          }
        }
      }
    }

    // Secondary alignment cue prioritizes live pose symmetry observations when present
    if (poseResult && poseResult.metrics.statusLevel !== 'balanced') {
      this.secondaryFeedbackKo =
        poseResult.metrics.coachingCuesKo[0] ??
        this.profile.checkpoints[1]?.detailKo ??
        '좌우 어깨와 골반 높이를 고르게 맞춰 보세요.';
    } else {
      this.secondaryFeedbackKo =
        this.profile.checkpoints[1]?.detailKo ?? this.profile.breathGuideByPhaseKo[this.phase];
    }

    return {
      snapshot: this.getSnapshot(exc),
      repJustCompleted,
      sideSwitched,
    };
  }

  getSnapshot(currentExcursion01 = this.lastExcursion): LiveCoachSnapshot {
    const excPct = Math.round(clamp(currentExcursion01, 0, 1) * 100);
    const artworkPhase: VisualPhaseId =
      excPct < 30 ? 'start' : excPct > 68 ? 'end' : 'middle';

    const breathAction: BreathAction =
      this.phase === 'concentric'
        ? this.profile.concentricBreath
        : this.phase === 'eccentric'
          ? this.profile.eccentricBreath
          : 'steady';

    const recent = this.completedReps.slice(-3);
    const avgFormScore =
      recent.length > 0
        ? Math.round(recent.reduce((acc, r) => acc + r.overallScore, 0) / recent.length)
        : Math.round(this.latestSymmetryScore * 0.55 + this.latestTempoScore * 0.45);

    let recommendedLayer: LayerMode = 'standard';
    let layerReasonKo = '호흡 박자와 좌우 균형이 고릅니다. 지금 난이도를 편안하게 이어가세요.';

    const rushedCount = recent.filter((r) => r.tempoQuality === 'rushed').length;
    if (this.latestSymmetryScore < 74 || rushedCount >= 2) {
      recommendedLayer = 'easy';
      layerReasonKo =
        rushedCount >= 2
          ? '돌아올 때 속도가 자주 빨라져 움직임 폭을 조금 줄인 완화(Easy) 단계를 추천합니다.'
          : '좌우 균형이 흔들려 지지 자세가 더 안정적인 완화(Easy) 단계를 추천합니다.';
    } else if (recent.length >= 3 && avgFormScore >= 91 && rushedCount === 0) {
      recommendedLayer = 'hard';
      layerReasonKo =
        '최근 3회 연속 느린 복귀와 좌우 균형(91점 이상)이 안정적이라 심화(Hard) 단계에 도전해 볼 만합니다.';
    }

    const isSetComplete =
      this.currentSet >= this.targetSets &&
      this.currentRep >= this.targetReps &&
      (!this.profile.isUnilateral || this.activeSide === 'right');

    return {
      phase: this.phase,
      artworkPhase,
      breathAction,
      breathPromptKo: this.profile.breathGuideByPhaseKo[this.phase],
      excursionPct: excPct,
      currentRep: this.currentRep,
      targetReps: this.targetReps,
      currentSet: this.currentSet,
      targetSets: this.targetSets,
      activeSide: this.activeSide,
      symmetryScore: this.latestSymmetryScore,
      tempoScore: this.latestTempoScore,
      formScore: avgFormScore,
      tempoQuality: this.latestTempoQuality,
      lastRepEccentricSec: this.lastRepEccentricSec,
      primaryFeedbackKo: this.primaryFeedbackKo,
      secondaryFeedbackKo: this.secondaryFeedbackKo,
      recommendedLayer,
      layerReasonKo,
      completedReps: this.completedReps,
      isSetComplete,
    };
  }
}

/**
 * Generates deterministic normalized excursion + simulated pose frame for 3D Simulator mode.
 */
export function evaluateSimulatedKinematicFrame(
  elapsedSec: number,
  tempo: TempoCadencePreset,
  faultPreset: CoachSimFaultId,
): {
  excursion01: number;
  shoulderTiltDeg: number;
  pelvisTiltDeg: number;
  midlineShift: number;
} {
  const effectiveEccentric =
    faultPreset === 'rushed-return' ? Math.max(0.45, tempo.eccentricSec * 0.36) : tempo.eccentricSec;
  const restPauseSec = 0.6;
  const cycleSec = tempo.concentricSec + tempo.holdSec + effectiveEccentric + restPauseSec;
  const t = ((elapsedSec % cycleSec) + cycleSec) % cycleSec;

  let excursion01: number;
  if (t < restPauseSec) {
    excursion01 = 0.08;
  } else if (t < restPauseSec + tempo.concentricSec) {
    const p = (t - restPauseSec) / tempo.concentricSec;
    // Smooth cosine ease-in-out from 0.08 to 0.92
    excursion01 = 0.08 + 0.84 * (0.5 - 0.5 * Math.cos(Math.PI * p));
  } else if (t < restPauseSec + tempo.concentricSec + tempo.holdSec) {
    excursion01 = 0.92;
  } else {
    const p = (t - restPauseSec - tempo.concentricSec - tempo.holdSec) / effectiveEccentric;
    excursion01 = 0.92 - 0.84 * (0.5 - 0.5 * Math.cos(Math.PI * clamp(p, 0, 1)));
  }

  if (faultPreset === 'shoulder-shrug') {
    return {
      excursion01,
      shoulderTiltDeg: 7.2 * excursion01,
      pelvisTiltDeg: 0.8,
      midlineShift: 0.01,
    };
  }
  if (faultPreset === 'pelvis-shift') {
    return {
      excursion01,
      shoulderTiltDeg: -1.4,
      pelvisTiltDeg: -5.8 * Math.max(0.4, excursion01),
      midlineShift: -0.078 * Math.max(0.4, excursion01),
    };
  }

  return {
    excursion01,
    shoulderTiltDeg: 0.4 * Math.sin(elapsedSec * 1.3),
    pelvisTiltDeg: 0.3 * Math.cos(elapsedSec * 1.1),
    midlineShift: 0,
  };
}

export function buildNonMedicalCoachObservationNote(
  profile: ExerciseAiCoachProfile,
  snapshot: LiveCoachSnapshot,
): string {
  const totalDone = snapshot.completedReps.length;
  const layerKo =
    snapshot.recommendedLayer === 'easy'
      ? '완화(Easy)'
      : snapshot.recommendedLayer === 'hard'
        ? '심화(Hard)'
        : '표준(Standard)';
  return `[AI 코치 관찰 메모] ${profile.nameKo} ${totalDone}회 연습 · 정렬 참고 ${snapshot.symmetryScore}점 · 템포 제어 ${snapshot.tempoScore}점 · 권장 레이어: ${layerKo}`;
}

export function loadAiCoachPracticeLogs(): readonly AiCoachPracticeLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(AI_COACH_PRACTICE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 30) as AiCoachPracticeLogEntry[];
  } catch {
    return [];
  }
}

export function saveAiCoachPracticeLog(
  entry: Omit<AiCoachPracticeLogEntry, 'id' | 'practicedAt'>,
): AiCoachPracticeLogEntry {
  const full: AiCoachPracticeLogEntry = {
    ...entry,
    id: `coach-log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    practicedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      const prev = loadAiCoachPracticeLogs();
      const next = [full, ...prev].slice(0, 30);
      window.localStorage.setItem(AI_COACH_PRACTICE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return full;
}

export interface RecordedMotionSample {
  readonly timestampSec: number;
  readonly excursion01: number;
  readonly shoulderTiltDeg: number;
  readonly pelvisTiltDeg: number;
  readonly symmetryScore: number;
}

export type RecordedPinKind = 'rushed-return' | 'shoulder-tilt' | 'pelvis-shift' | 'smooth-peak';

export interface RecordedMotionFaultPin {
  readonly id: string;
  readonly timestampSec: number;
  readonly kind: RecordedPinKind;
  readonly severity: 'caution' | 'good';
  readonly badgeKo: string;
  readonly titleKo: string;
  readonly cueKo: string;
  readonly excursionPct: number;
  readonly symmetryScore: number;
}

export interface RecordedVideoAnalysisReport {
  readonly sourceLabelKo: string;
  readonly durationSec: number;
  readonly detectedReps: number;
  readonly overallScore: number;
  readonly avgSymmetryScore: number;
  readonly avgTempoScore: number;
  readonly summaryKo: string;
  readonly pins: readonly RecordedMotionFaultPin[];
  readonly samples: readonly RecordedMotionSample[];
  readonly geminiReviewMarkdown: string;
}

export function analyzeRecordedMotionTimeline(
  profile: ExerciseAiCoachProfile,
  samples: readonly RecordedMotionSample[],
  durationSec: number,
  tempoPreset: TempoCadencePreset,
  sourceLabelKo = '녹화 클립',
): RecordedVideoAnalysisReport {
  const safeDuration = Math.max(2, Number(durationSec.toFixed(1)));
  if (samples.length === 0) {
    return buildInstantSampleRecordedReport(profile, tempoPreset, sourceLabelKo);
  }

  const pins: RecordedMotionFaultPin[] = [];
  let detectedReps = 0;
  let wasAtPeak = false;
  let peakTimestampSec = 0;
  let tempoScoreSum = 0;
  let tempoCount = 0;

  for (let i = 1; i < samples.length; i += 1) {
    const prev = samples[i - 1]!;
    const cur = samples[i]!;
    const dt = Math.max(0.05, cur.timestampSec - prev.timestampSec);
    const velocity = (cur.excursion01 - prev.excursion01) / dt;

    if (!wasAtPeak && cur.excursion01 >= 0.72) {
      wasAtPeak = true;
      peakTimestampSec = cur.timestampSec;
      if (cur.symmetryScore >= 88 && pins.filter((p) => p.kind === 'smooth-peak').length < 2) {
        pins.push({
          id: `pin-peak-${i}`,
          timestampSec: Number(cur.timestampSec.toFixed(1)),
          kind: 'smooth-peak',
          severity: 'good',
          badgeKo: `${cur.timestampSec.toFixed(1)}초 · 정점 안정`,
          titleKo: '정점에서 어깨·골반 수평 유지',
          cueKo: '호흡을 멈추지 않고 갈비뼈와 골반 사이 길이를 잘 유지했습니다.',
          excursionPct: Math.round(cur.excursion01 * 100),
          symmetryScore: cur.symmetryScore,
        });
      }
    } else if (wasAtPeak && cur.excursion01 <= 0.26) {
      wasAtPeak = false;
      detectedReps += 1;
      const returnSec = Math.max(0.3, cur.timestampSec - peakTimestampSec);
      const ratio = Math.min(1.15, returnSec / Math.max(1, tempoPreset.eccentricSec));
      const repTempoScore = Math.round(Math.max(58, Math.min(98, ratio * 94)));
      tempoScoreSum += repTempoScore;
      tempoCount += 1;

      if (returnSec < tempoPreset.eccentricSec * 0.68 || velocity < -0.55) {
        pins.push({
          id: `pin-rush-${i}`,
          timestampSec: Number(cur.timestampSec.toFixed(1)),
          kind: 'rushed-return',
          severity: 'caution',
          badgeKo: `${cur.timestampSec.toFixed(1)}초 · 복귀 빠름`,
          titleKo: `돌아오는 구간이 ${returnSec.toFixed(1)}초로 빨라졌습니다`,
          cueKo: `스프링에 끌려가지 않도록 목표 ${tempoPreset.eccentricSec}초 동안 천천히 버티며 돌아오세요.`,
          excursionPct: Math.round(cur.excursion01 * 100),
          symmetryScore: cur.symmetryScore,
        });
      }
    }

    if (
      Math.abs(cur.shoulderTiltDeg) >= 4.2 &&
      !pins.some((p) => p.kind === 'shoulder-tilt' && Math.abs(p.timestampSec - cur.timestampSec) < 1.6)
    ) {
      pins.push({
        id: `pin-sh-${i}`,
        timestampSec: Number(cur.timestampSec.toFixed(1)),
        kind: 'shoulder-tilt',
        severity: 'caution',
        badgeKo: `${cur.timestampSec.toFixed(1)}초 · 어깨 들림`,
        titleKo: `어깨 높이가 좌우 ${Math.abs(cur.shoulderTiltDeg).toFixed(1)}° 차이 납니다`,
        cueKo: '귀와 어깨 사이를 멀리 두고 겨드랑이 아래로 부드럽게 지지해 보세요.',
        excursionPct: Math.round(cur.excursion01 * 100),
        symmetryScore: cur.symmetryScore,
      });
    }

    if (
      Math.abs(cur.pelvisTiltDeg) >= 3.8 &&
      !pins.some((p) => p.kind === 'pelvis-shift' && Math.abs(p.timestampSec - cur.timestampSec) < 1.6)
    ) {
      pins.push({
        id: `pin-pel-${i}`,
        timestampSec: Number(cur.timestampSec.toFixed(1)),
        kind: 'pelvis-shift',
        severity: 'caution',
        badgeKo: `${cur.timestampSec.toFixed(1)}초 · 골반 쏠림`,
        titleKo: `골반 중심이 ${Math.abs(cur.pelvisTiltDeg).toFixed(1)}° 기울었습니다`,
        cueKo: '양쪽 골반 뼈 높이를 나란히 맞추고 아랫배 중심을 가볍게 잡아 주세요.',
        excursionPct: Math.round(cur.excursion01 * 100),
        symmetryScore: cur.symmetryScore,
      });
    }
  }

  const avgSymmetryScore = Math.round(
    samples.reduce((acc, s) => acc + s.symmetryScore, 0) / Math.max(1, samples.length),
  );
  const avgTempoScore =
    tempoCount > 0 ? Math.round(tempoScoreSum / tempoCount) : Math.max(76, avgSymmetryScore - 4);
  const overallScore = Math.round(avgSymmetryScore * 0.55 + avgTempoScore * 0.45);
  const finalReps = Math.max(1, detectedReps);
  const sortedPins = pins.sort((a, b) => a.timestampSec - b.timestampSec).slice(0, 6);

  const cautionCount = sortedPins.filter((p) => p.severity === 'caution').length;
  const summaryKo =
    cautionCount === 0
      ? `총 ${finalReps}회 움직임 동안 좌우 수평과 돌아오는 속도가 모두 고르게 유지되었습니다.`
      : `총 ${finalReps}회 움직임 중 ${cautionCount}개 구간에서 속도나 좌우 수평을 다듬을 포인트를 찾았습니다. 아래 시간 핀을 눌러 바로 확인해 보세요.`;

  const mdLines: string[] = [
    `# Gemini 멀티모달 동작 영상 리뷰 패킷 — ${profile.nameKo}`,
    '',
    `- 분석 영상: ${sourceLabelKo} (${safeDuration}초 · 감지 횟수 ${finalReps}회)`,
    `- 기구 및 자세: ${profile.apparatusKo} · ${profile.positionKo}`,
    `- 요약 점수: 종합 ${overallScore}점 (좌우 균형 ${avgSymmetryScore}점 · 복귀 속도 ${avgTempoScore}점)`,
    `- 한줄 관찰: ${summaryKo}`,
    '',
    '## 시간대별 자세 다듬기 포인트',
    ...sortedPins.map(
      (pin, idx) =>
        `${idx + 1}. **[${pin.timestampSec.toFixed(1)}초] ${pin.titleKo}** — ${pin.cueKo} (진행도 ${pin.excursionPct}%, 균형 ${pin.symmetryScore}점)`,
    ),
    '',
    '## Gemini Pro 심층 질문 프롬프트',
    `> "위 ${profile.nameKo} 녹화 분석 기록을 바탕으로 다음 세트에서 회원이 가장 먼저 의식할 한 문장 호흡·시선 큐와 다음 단계 완화/심화 동작 2가지를 추천해 줘."`,
  ];

  return {
    sourceLabelKo,
    durationSec: safeDuration,
    detectedReps: finalReps,
    overallScore,
    avgSymmetryScore,
    avgTempoScore,
    summaryKo,
    pins: sortedPins,
    samples,
    geminiReviewMarkdown: mdLines.join('\n'),
  };
}

export function buildInstantSampleRecordedReport(
  profile: ExerciseAiCoachProfile,
  tempoPreset: TempoCadencePreset,
  sourceLabelKo = '샘플 연습 클립 (12초)',
): RecordedVideoAnalysisReport {
  const durationSec = 12;
  const stepSec = 0.25;
  const samples: RecordedMotionSample[] = [];
  for (let t = 0; t <= durationSec + 0.001; t += stepSec) {
    const faultForRep: CoachSimFaultId =
      t < 4.0 ? 'ideal' : t < 8.0 ? 'shoulder-shrug' : 'rushed-return';
    const sim = evaluateSimulatedKinematicFrame(t, tempoPreset, faultForRep);
    const tiltPenalty = Math.abs(sim.shoulderTiltDeg) * 2.2 + Math.abs(sim.pelvisTiltDeg) * 2.4;
    const symmetryScore = Math.round(Math.max(66, Math.min(98, 96 - tiltPenalty)));
    samples.push({
      timestampSec: Number(t.toFixed(2)),
      excursion01: sim.excursion01,
      shoulderTiltDeg: sim.shoulderTiltDeg,
      pelvisTiltDeg: sim.pelvisTiltDeg,
      symmetryScore,
    });
  }
  return analyzeRecordedMotionTimeline(profile, samples, durationSec, tempoPreset, sourceLabelKo);
}
