/**
 * Pilates Flow Atelier — 50-Minute Sequence 3D GLB Continuous Rehearsal Timeline & TTS Engine.
 *
 * Walks active `SequenceStep[]` in order, computes cumulative timestamps, apparatus switches,
 * and setup transitions (`resolveStepSetup` + `describeStepTransitionFromPrevious`), maps
 * each step to its matched 3D GLB apparatus keyframe profile (`matchExerciseToAtelierMotionProfile`),
 * and generates Web Speech TTS transition + breath cue briefings.
 */

import type {
  PilatesExercise,
  ReformerBrand,
  SequenceStep,
} from '../types/pilates';
import type { ClassSectionRole } from '../types/sequenceMotion';
import {
  matchExerciseToAtelierMotionProfile,
  type AtelierExerciseMotionMatch,
  type AtelierMotionViewApparatus,
} from './atelierSchematic3dOverlay';
import { reconstructExerciseFromSnapshot } from './hierarchyModel';
import { getStepTiming, isRestStep } from './sequenceEngine';
import { getSequenceStepClassSection } from './sequenceMotionBinding';
import {
  describeStepTransitionFromPrevious,
  resolveStepSetup,
  type StepResolvedSetup,
} from './transitionSummary';

export type RehearsalDwellSec = 4 | 7 | 14;
export type RehearsalVoiceRate = 0.9 | 1.02 | 1.22;
export type RehearsalFilterMode = 'all' | 'transitions-only';

export const REHEARSAL_DWELL_OPTIONS: readonly {
  readonly sec: RehearsalDwellSec;
  readonly labelKo: string;
}[] = [
  { sec: 4, labelKo: '4초 빠른 동선' },
  { sec: 7, labelKo: '7초 1주기(3-1-3)' },
  { sec: 14, labelKo: '14초 2주기 관찰' },
];

export const REHEARSAL_VOICE_RATE_OPTIONS: readonly {
  readonly rate: RehearsalVoiceRate;
  readonly key: 'slow' | 'normal' | 'fast';
  readonly labelKo: string;
}[] = [
  { rate: 0.9, key: 'slow', labelKo: '0.9x 차분' },
  { rate: 1.02, key: 'normal', labelKo: '1.0x 표준' },
  { rate: 1.22, key: 'fast', labelKo: '1.2x 빠름' },
];

const VIEW_APPARATUS_LABELS_KO: Readonly<Record<AtelierMotionViewApparatus, string>> = {
  reformer: '리포머',
  cadillac: '캐딜락',
  chair: '운다 체어',
  barrel: '래더 바렐',
  'spine-corrector': '스파인 코렉터',
  mat: '매트',
};

const SECTION_LABELS_KO: Readonly<Record<ClassSectionRole, string>> = {
  preparation: '준비',
  main: '본운동',
  cooldown: '마무리',
};

export interface SequenceGlbRehearsalFrame {
  readonly frameIndex: number;
  readonly stepIndex: number;
  readonly step: SequenceStep;
  readonly stepNumber: number;
  readonly exercise: PilatesExercise;
  readonly effectiveExercise: PilatesExercise;
  readonly sectionRole: ClassSectionRole;
  readonly sectionLabelKo: string;
  readonly layerLabelKo: string;
  readonly layerCueKo: string;
  readonly viewApparatus: AtelierMotionViewApparatus;
  readonly viewApparatusLabelKo: string;
  readonly previousApparatusLabelKo: string | null;
  readonly hasApparatusSwitch: boolean;
  readonly hasSpringSwitch: boolean;
  readonly hasApparatusOrSpringSwitch: boolean;
  readonly setup: StepResolvedSetup;
  readonly transitionChangesKo: readonly string[];
  readonly unknownSetupNoticeKo: string | null;
  readonly motionMatch: AtelierExerciseMotionMatch;
  readonly plannedDurationSec: number;
  readonly cumulativeStartSec: number;
  readonly cumulativeEndSec: number;
  readonly precedingRestSec: number;
}

export interface SequenceGlbRehearsalPlan {
  readonly frames: readonly SequenceGlbRehearsalFrame[];
  readonly totalPlannedSec: number;
  readonly apparatusSwitchCount: number;
  readonly springSwitchCount: number;
  readonly apparatusOrSpringSwitchCount: number;
  readonly setupTransitionCount: number;
  readonly distinctApparatusLabelsKo: readonly string[];
}

export interface RehearsalSpeechBridge {
  readonly isAvailable: () => boolean;
  readonly speak: (textKo: string, rate?: number) => boolean;
  readonly cancel: () => void;
}

export function formatRehearsalTimestampMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function resolveNextRehearsalFrameIndex(
  currentIndex: number,
  totalFrames: number,
  direction: 'next' | 'prev',
  loop: boolean,
): { readonly nextIndex: number; readonly reachedEnd: boolean } {
  if (totalFrames <= 0) {
    return { nextIndex: 0, reachedEnd: true };
  }
  const safeCurrent = Math.max(0, Math.min(totalFrames - 1, currentIndex));
  if (direction === 'prev') {
    if (safeCurrent > 0) {
      return { nextIndex: safeCurrent - 1, reachedEnd: false };
    }
    return loop
      ? { nextIndex: totalFrames - 1, reachedEnd: false }
      : { nextIndex: 0, reachedEnd: false };
  }
  if (safeCurrent + 1 < totalFrames) {
    return { nextIndex: safeCurrent + 1, reachedEnd: false };
  }
  return loop
    ? { nextIndex: 0, reachedEnd: false }
    : { nextIndex: totalFrames - 1, reachedEnd: true };
}

/**
 * Filters rehearsal frames for either the full 50-minute walkthrough ('all') or
 * strictly steps where the apparatus or spring configuration changes ('transitions-only').
 * Falls back safely to the opening frame when a sequence has zero switches.
 */
export function filterRehearsalFramesByMode(
  plan: SequenceGlbRehearsalPlan,
  mode: RehearsalFilterMode,
): readonly SequenceGlbRehearsalFrame[] {
  if (mode === 'all') return plan.frames;
  const switched = plan.frames.filter((frame) => frame.hasApparatusOrSpringSwitch);
  return switched.length > 0 ? switched : plan.frames.slice(0, 1);
}

/**
 * Builds a concise Korean Web Speech TTS script announcing step number, exercise name,
 * apparatus/spring setup transition from the previous step, and the primary breath cue.
 */
export function buildRehearsalStepVoiceBriefingKo(frame: SequenceGlbRehearsalFrame): string {
  const segments: string[] = [];

  const restPrefix =
    frame.precedingRestSec > 0
      ? `직전 휴식 ${Math.max(1, Math.round(frame.precedingRestSec / 60))}분 후, `
      : '';
  segments.push(`${restPrefix}${frame.stepNumber}번 ${frame.exercise.nameKo}.`);

  const nonApparatusChanges = frame.transitionChangesKo.filter(
    (item) => !item.startsWith('기구 '),
  );

  if (frame.hasApparatusSwitch && frame.previousApparatusLabelKo) {
    const springAndSetupTail =
      nonApparatusChanges.length > 0
        ? nonApparatusChanges.join(', ')
        : `스프링 ${frame.setup.springLabelKo}`;
    segments.push(
      `기구 전환, ${frame.previousApparatusLabelKo}에서 ${frame.viewApparatusLabelKo}, ${springAndSetupTail}.`,
    );
  } else if (frame.transitionChangesKo.length > 0) {
    segments.push(`세팅 전환, ${frame.transitionChangesKo.join(', ')}.`);
  } else if (frame.frameIndex === 0) {
    segments.push(
      `시작 세팅, ${frame.viewApparatusLabelKo}, 스프링 ${frame.setup.springLabelKo}.`,
    );
  } else {
    segments.push(
      `기구 유지, ${frame.viewApparatusLabelKo}, 스프링 ${frame.setup.springLabelKo}.`,
    );
  }

  const rawBreath =
    frame.exercise.breathPattern?.trim() ||
    frame.step.instructorNote?.trim() ||
    frame.exercise.cues[0]?.trim() ||
    '내쉬는 숨에 중심 정렬을 길게 유지합니다';
  const cleanBreath = rawBreath.replace(/[.。]+$/u, '');
  segments.push(`호흡 큐, ${cleanBreath}.`);

  return segments.join(' ');
}

function scoreKoreanSpeechVoice(voice: SpeechSynthesisVoice): number {
  const lang = (voice.lang ?? '').replace(/_/g, '-').trim().toLowerCase();
  const name = (voice.name ?? '').trim();
  let score = lang === 'ko-kr' ? 100 : 60;
  if (voice.localService) score += 25;
  if (/(?:premium|enhanced|natural|neural|sunhi|injoon|yuna|sora|유나|소라)/i.test(name)) {
    score += 30;
  }
  return score;
}

export function createBrowserRehearsalSpeechBridge(
  customSynth?: SpeechSynthesis | null,
  customUtteranceCtor?: typeof SpeechSynthesisUtterance | null,
): RehearsalSpeechBridge {
  const resolveSynth = (): SpeechSynthesis | null => {
    if (customSynth !== undefined) return customSynth;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    return window.speechSynthesis ?? null;
  };

  const resolveUtteranceCtor = (): typeof SpeechSynthesisUtterance | null => {
    if (customUtteranceCtor !== undefined) return customUtteranceCtor;
    if (typeof window === 'undefined' || !('SpeechSynthesisUtterance' in window)) return null;
    return window.SpeechSynthesisUtterance ?? null;
  };

  return {
    isAvailable: () => {
      const synth = resolveSynth();
      return Boolean(
        synth && typeof synth.speak === 'function' && typeof synth.cancel === 'function',
      );
    },
    cancel: () => {
      const synth = resolveSynth();
      if (!synth || typeof synth.cancel !== 'function') return;
      try {
        synth.cancel();
      } catch {
        // Ignore browser cancel errors
      }
    },
    speak: (textKo: string, rate = 1.02) => {
      const trimmed = textKo.trim();
      if (!trimmed) return false;
      const synth = resolveSynth();
      if (!synth || typeof synth.speak !== 'function' || typeof synth.cancel !== 'function') {
        return false;
      }
      try {
        synth.cancel();
        let koreanVoice: SpeechSynthesisVoice | undefined;
        if (typeof synth.getVoices === 'function') {
          const voices = synth.getVoices();
          if (Array.isArray(voices) && voices.length > 0) {
            const koVoices = voices.filter((v) =>
              /^ko(?:-|_|$)/i.test((v.lang ?? '').trim()),
            );
            if (koVoices.length > 0) {
              koreanVoice = [...koVoices].sort(
                (a, b) => scoreKoreanSpeechVoice(b) - scoreKoreanSpeechVoice(a),
              )[0];
            }
          }
        }
        const safeRate = Number.isFinite(rate) ? Math.min(1.6, Math.max(0.7, rate)) : 1.02;
        const UtteranceCtor = resolveUtteranceCtor();
        const utterance = UtteranceCtor
          ? new UtteranceCtor(trimmed)
          : ({
              text: trimmed,
              lang: 'ko-KR',
              rate: safeRate,
              voice: null,
            } as unknown as SpeechSynthesisUtterance);
        if (koreanVoice) {
          utterance.voice = koreanVoice;
          utterance.lang = koreanVoice.lang || 'ko-KR';
        } else {
          utterance.lang = 'ko-KR';
        }
        utterance.rate = safeRate;
        synth.speak(utterance);
        return true;
      } catch {
        return false;
      }
    },
  };
}

export function buildSequenceGlbRehearsalPlan(
  steps: readonly SequenceStep[],
  exercisesById: ReadonlyMap<string, PilatesExercise>,
  reformerBrand: ReformerBrand = 'balanced-body',
): SequenceGlbRehearsalPlan {
  // Build an augmented exercise map that also restores embedded step.exerciseSnapshot entries
  // so historical snapshots, QR-shared plans, and saved sequences rehearse with zero missing steps.
  const augmentedExercises = new Map<string, PilatesExercise>(exercisesById);
  for (const step of steps) {
    if (isRestStep(step)) continue;
    if (!augmentedExercises.has(step.exerciseId) && step.exerciseSnapshot) {
      augmentedExercises.set(
        step.exerciseId,
        reconstructExerciseFromSnapshot(step.exerciseSnapshot),
      );
    }
  }

  const frames: SequenceGlbRehearsalFrame[] = [];
  const seenApparatusLabels: string[] = [];
  let cumulativeSec = 0;
  let pendingRestSec = 0;
  let prevViewApparatus: AtelierMotionViewApparatus | null = null;
  let prevSpringSignature: string | null = null;
  let apparatusSwitchCount = 0;
  let springSwitchCount = 0;
  let apparatusOrSpringSwitchCount = 0;
  let setupTransitionCount = 0;

  for (let stepIndex = 0; stepIndex < steps.length; stepIndex += 1) {
    const step = steps[stepIndex]!;
    const stepDurationSec = getStepTiming(step).totalSec;

    if (isRestStep(step)) {
      pendingRestSec += stepDurationSec;
      cumulativeSec += stepDurationSec;
      continue;
    }

    const exercise = augmentedExercises.get(step.exerciseId);
    if (!exercise) {
      cumulativeSec += stepDurationSec;
      continue;
    }

    const customSprings = step.customSpringOverride?.trim();
    const effectiveExercise: PilatesExercise = customSprings
      ? { ...exercise, springs: customSprings }
      : exercise;

    const motionMatch = matchExerciseToAtelierMotionProfile(effectiveExercise);
    const viewApparatus = motionMatch.apparatus;
    const viewApparatusLabelKo = VIEW_APPARATUS_LABELS_KO[viewApparatus];
    if (!seenApparatusLabels.includes(viewApparatusLabelKo)) {
      seenApparatusLabels.push(viewApparatusLabelKo);
    }

    const previousApparatusLabelKo =
      prevViewApparatus !== null ? VIEW_APPARATUS_LABELS_KO[prevViewApparatus] : null;
    const hasApparatusSwitch =
      prevViewApparatus !== null && prevViewApparatus !== viewApparatus;

    if (hasApparatusSwitch) {
      apparatusSwitchCount += 1;
    }

    const setup = resolveStepSetup(step, exercise, reformerBrand);
    const transition = describeStepTransitionFromPrevious(
      steps,
      stepIndex,
      augmentedExercises,
      reformerBrand,
    );

    const rawChanges = transition?.changes ? [...transition.changes] : [];
    if (
      hasApparatusSwitch &&
      previousApparatusLabelKo &&
      !rawChanges.some((item) => item.startsWith('기구 '))
    ) {
      rawChanges.unshift(`기구 ${previousApparatusLabelKo} → ${viewApparatusLabelKo}`);
    }

    const currentSpringSignature = setup.springLabelKo.trim().toLowerCase();
    const hasSpringSwitch =
      prevSpringSignature !== null &&
      (prevSpringSignature !== currentSpringSignature ||
        rawChanges.some((item) => item.startsWith('스프링')));
    if (hasSpringSwitch) {
      springSwitchCount += 1;
    }

    const hasApparatusOrSpringSwitch = hasApparatusSwitch || hasSpringSwitch;
    if (hasApparatusOrSpringSwitch) {
      apparatusOrSpringSwitchCount += 1;
    }

    if (rawChanges.length > 0) {
      setupTransitionCount += 1;
    }

    const sectionRole = getSequenceStepClassSection(step, steps);
    const selectedLayer = step.selectedLayer ?? 'standard';
    const layerLabelKo =
      selectedLayer === 'easy'
        ? '완화 (Easy)'
        : selectedLayer === 'hard'
          ? '심화 (Hard)'
          : '기본 (Standard)';

    const startSec = cumulativeSec;
    const endSec = cumulativeSec + stepDurationSec;
    cumulativeSec = endSec;

    frames.push({
      frameIndex: frames.length,
      stepIndex,
      stepNumber: stepIndex + 1,
      step,
      exercise,
      effectiveExercise,
      sectionRole,
      sectionLabelKo: SECTION_LABELS_KO[sectionRole],
      layerLabelKo,
      layerCueKo: exercise.layers[selectedLayer] ?? '',
      viewApparatus,
      viewApparatusLabelKo,
      previousApparatusLabelKo,
      hasApparatusSwitch,
      hasSpringSwitch,
      hasApparatusOrSpringSwitch,
      setup,
      transitionChangesKo: rawChanges,
      unknownSetupNoticeKo: transition?.unknownNoticeKo ?? null,
      motionMatch,
      plannedDurationSec: stepDurationSec,
      cumulativeStartSec: startSec,
      cumulativeEndSec: endSec,
      precedingRestSec: pendingRestSec,
    });

    pendingRestSec = 0;
    prevViewApparatus = viewApparatus;
    prevSpringSignature = currentSpringSignature;
  }

  return {
    frames,
    totalPlannedSec: cumulativeSec,
    apparatusSwitchCount,
    springSwitchCount,
    apparatusOrSpringSwitchCount,
    setupTransitionCount,
    distinctApparatusLabelsKo: seenApparatusLabels,
  };
}

export interface TransitionCheatSheetRow {
  readonly rowNumber: number;
  readonly stepNumber: number;
  readonly timeWindowMMSS: string;
  readonly exerciseNameKo: string;
  readonly sectionLabelKo: string;
  readonly transitionBadgeKo: string;
  readonly apparatusSummaryKo: string;
  readonly springSummaryKo: string;
  readonly accessorySummaryKo: string;
  readonly primaryCueKo: string;
}

export interface TransitionCheatSheetModel {
  readonly titleKo: string;
  readonly totalPlannedMMSS: string;
  readonly targetMinutes: number;
  readonly apparatusSwitchCount: number;
  readonly springSwitchCount: number;
  readonly rows: readonly TransitionCheatSheetRow[];
}

/**
 * Builds a concise 1-page instructor apparatus & spring transition cheat sheet
 * covering the opening setup plus every apparatus/spring/accessory switch step.
 */
export function buildTransitionCheatSheetModel(
  sequenceTitle: string,
  plan: SequenceGlbRehearsalPlan,
  targetMinutes: number,
): TransitionCheatSheetModel {
  const keyFrames = plan.frames.filter(
    (frame, idx) =>
      idx === 0 || frame.hasApparatusOrSpringSwitch || frame.transitionChangesKo.length > 0,
  );
  const sourceFrames = keyFrames.length > 0 ? keyFrames : plan.frames.slice(0, 1);

  const rows: TransitionCheatSheetRow[] = sourceFrames.map((frame, index) => {
    const transitionBadgeKo =
      frame.frameIndex === 0
        ? '시작 세팅'
        : frame.hasApparatusSwitch && frame.hasSpringSwitch
          ? '기구 + 스프링 전환'
          : frame.hasApparatusSwitch
            ? '기구 전환'
            : frame.hasSpringSwitch
              ? '스프링 전환'
              : '보조 세팅 전환';

    const apparatusSummaryKo =
      frame.hasApparatusSwitch && frame.previousApparatusLabelKo
        ? `${frame.previousApparatusLabelKo} → ${frame.viewApparatusLabelKo}`
        : frame.viewApparatusLabelKo;

    const springChangeLine = frame.transitionChangesKo.find((line) => line.includes('스프링'));
    const springSummaryKo = springChangeLine ?? frame.setup.springLabelKo;
    const accessorySummaryKo = `${frame.setup.boxLabelKo} · ${frame.setup.footbarLabelKo} · 헤드레스트 ${frame.setup.headrestLabelKo}`;
    const rawCue =
      frame.step.instructorNote?.trim() ||
      frame.effectiveExercise.breathPattern?.trim() ||
      frame.effectiveExercise.cues[0]?.trim() ||
      frame.layerCueKo?.trim() ||
      '호흡과 척추 정렬을 확인하며 전환합니다.';

    return {
      rowNumber: index + 1,
      stepNumber: frame.stepNumber,
      timeWindowMMSS: `${formatRehearsalTimestampMMSS(frame.cumulativeStartSec)}–${formatRehearsalTimestampMMSS(frame.cumulativeEndSec)}`,
      exerciseNameKo: frame.exercise.nameKo,
      sectionLabelKo: frame.sectionLabelKo,
      transitionBadgeKo,
      apparatusSummaryKo,
      springSummaryKo,
      accessorySummaryKo,
      primaryCueKo: rawCue,
    };
  });

  return {
    titleKo: sequenceTitle.trim() || '50분 정규 시퀀스',
    totalPlannedMMSS: formatRehearsalTimestampMMSS(plan.totalPlannedSec),
    targetMinutes,
    apparatusSwitchCount: plan.apparatusSwitchCount,
    springSwitchCount: plan.springSwitchCount,
    rows,
  };
}

/**
 * Formats the 1-page apparatus & spring transition cheat sheet into clean Korean plain text
 * suitable for clipboard copy, KakaoTalk/Slack paste, or Web Share API handoff.
 */
export function formatTransitionCheatSheetTextKo(sheet: TransitionCheatSheetModel): string {
  const header = [
    `[강사용 1페이지 기구·스프링 전환 치트시트] ${sheet.titleKo}`,
    `총 계획 ${sheet.totalPlannedMMSS} (목표 ${sheet.targetMinutes}분) · 기구 전환 ${sheet.apparatusSwitchCount}회 · 스프링 전환 ${sheet.springSwitchCount}회`,
  ];
  const lines = sheet.rows.map(
    (row) =>
      `${row.stepNumber}번 (${row.timeWindowMMSS}) [${row.transitionBadgeKo}] ${row.exerciseNameKo} | ${row.apparatusSummaryKo} · ${row.springSummaryKo} (${row.accessorySummaryKo}) — 큐: ${row.primaryCueKo}`,
  );
  return [...header, ...lines].join('\n');
}
