import type { ApparatusType, DifficultyLevel, PilatesExercise, SequenceStep } from '../types/pilates';
import { optimizeSpringOrderViaWasm64 } from '../wasm/pilatesWasm64Bridge';

export type ReadinessEnergyLevel = 'drained' | 'steady' | 'energized';
export type MuscleTightnessArea = 'neck_shoulder' | 'lower_back' | 'hip_flexor' | 'hamstring_calf' | 'balanced';

export interface DailyReadinessInput {
  sleepHours: number;
  energyLevel: ReadinessEnergyLevel;
  tightnessArea: MuscleTightnessArea;
  availableMinutes: 10 | 20 | 35 | 50;
}

export interface DailyReadinessResult {
  score: number;
  tierLabel: string;
  recommendedSpringMode: 'gentle' | 'standard' | 'progressive';
  recommendedSpringCaption: string;
  recommendedBreathPatternId: string;
  focusZoneLabel: string;
  studioAdvice: string;
}

export interface PilatesBreathPattern {
  id: string;
  title: string;
  inspiredBy: string;
  inhaleSec: number;
  holdSec: number;
  exhaleSec: number;
  restSec: number;
  cueSummary: string;
  recommendedWhen: string;
}

export const PILATES_BREATHWORK_PATTERNS: readonly PilatesBreathPattern[] = [
  {
    id: 'lateral-rib-flow',
    title: '흉곽 측면 호흡 (4-1-6)',
    inspiredBy: 'Lindywell · Breathwrk',
    inhaleSec: 4,
    holdSec: 1,
    exhaleSec: 6,
    restSec: 1,
    cueSummary: '코로 마시며 갈비뼈를 양옆으로 넓히고, 입술을 가볍게 오므려 길게 내쉬며 복부 깊은 곳을 모아 줍니다.',
    recommendedWhen: '수업 시작 첫 3분 센터링 및 코어 연결',
  },
  {
    id: 'hundred-percussive',
    title: '헌드레드 리듬 호흡 (5-0-5)',
    inspiredBy: 'Classical Mat · Forme',
    inhaleSec: 5,
    holdSec: 0,
    exhaleSec: 5,
    restSec: 0,
    cueSummary: '다섯 박자 동안 끊어 마시며 등 뒤쪽까지 채우고, 다섯 박자 동안 내쉬며 견갑 하각을 단단히 지지합니다.',
    recommendedWhen: '몸의 열감을 빠르게 깨우는 웜업·복부 시리즈',
  },
  {
    id: 'parasympathetic-downshift',
    title: '수업 마무리 이완 호흡 (4-2-8)',
    inspiredBy: 'Oura · Othership',
    inhaleSec: 4,
    holdSec: 2,
    exhaleSec: 8,
    restSec: 2,
    cueSummary: '길게 내쉬는 숨에 목과 승모근의 긴장을 바닥으로 내려놓으며 호흡의 속도를 잔잔하게 낮춥니다.',
    recommendedWhen: '쿨다운 스트레칭 및 퇴근 후 저녁 수업 마무리',
  },
] as const;

export function evaluateDailyStudioReadiness(input: DailyReadinessInput): DailyReadinessResult {
  const clampedSleep = Math.max(3, Math.min(10, input.sleepHours));
  const sleepPts = Math.round(((clampedSleep - 3) / 7) * 44);
  const energyPts =
    input.energyLevel === 'energized' ? 38 : input.energyLevel === 'steady' ? 28 : 16;
  const tightnessPts = input.tightnessArea === 'balanced' ? 18 : 12;
  const score = Math.max(25, Math.min(99, sleepPts + energyPts + tightnessPts));

  const focusMap: Record<MuscleTightnessArea, string> = {
    neck_shoulder: '상부 승모근 이완 · 흉추 가동성',
    lower_back: '골반 중립 안정화 · 분절 움직임',
    hip_flexor: '고관절 전면 신장 · 둔근 활성화',
    hamstring_calf: '후면 사슬 신장 · 발목 정렬',
    balanced: '전신 협응 · 코어 지구력',
  };

  if (score < 56 || input.energyLevel === 'drained') {
    return {
      score,
      tierLabel: '부드러운 회복 리듬',
      recommendedSpringMode: 'gentle',
      recommendedSpringCaption: '기본 세팅보다 반 단계 가벼운 스프링 · 호흡과 가동범위 중심',
      recommendedBreathPatternId: 'parasympathetic-downshift',
      focusZoneLabel: focusMap[input.tightnessArea],
      studioAdvice: `오늘은 무리한 고강도 버티기보다 ${input.availableMinutes}분 동안 호흡과 관절의 부드러운 흐름을 깨우는 시퀀스가 가장 잘 맞습니다.`,
    };
  }

  if (score >= 82 && input.energyLevel === 'energized') {
    return {
      score,
      tierLabel: '최상 컨디션 · 정교한 챌린지',
      recommendedSpringMode: 'progressive',
      recommendedSpringCaption: '표준 스프링 + 중심부 제어 심화 변형(롱 레버 · 협응)',
      recommendedBreathPatternId: 'hundred-percussive',
      focusZoneLabel: focusMap[input.tightnessArea],
      studioAdvice: `컨디션이 안정적입니다. ${input.availableMinutes}분 흐름 안에 정점 동작 1~2개를 배치해 협응력과 코어 지지력을 한 단계 끌어올려 보세요.`,
    };
  }

  return {
    score,
    tierLabel: '안정적인 표준 스튜디오 리듬',
    recommendedSpringMode: 'standard',
    recommendedSpringCaption: '표준 스프링 세팅 · 정렬과 일정한 템포 유지',
    recommendedBreathPatternId: 'lateral-rib-flow',
    focusZoneLabel: focusMap[input.tightnessArea],
    studioAdvice: `호흡과 움직임의 속도를 일정하게 맞추며 ${focusMap[input.tightnessArea]} 흐름으로 ${input.availableMinutes}분 수업을 구성해 보세요.`,
  };
}

export interface SpringRibbonSegment {
  stepIndex: number;
  exerciseId: string;
  title: string;
  springSignature: string;
  estimatedLoadScore: number;
  colorTone: 'feather' | 'sage' | 'amber' | 'terracotta';
  changedFromPrev: boolean;
}

export interface SpringRibbonSummary {
  segments: SpringRibbonSegment[];
  totalTransitions: number;
  smoothnessScore: number;
}

export function normalizeSpringSignature(springText?: string): string {
  const raw = (springText ?? '').trim();
  if (!raw || /bodyweight|none|맨몸|매트/i.test(raw)) return '맨몸 · 매트';
  return raw.replace(/\s+/g, ' ');
}

export function estimateSpringLoadScore(springText?: string): number {
  const s = (springText ?? '').toLowerCase();
  if (!s || s.includes('매트') || s.includes('none') || s.includes('bodyweight') || s.includes('맨몸')) return 1;
  let load = 0;
  const redMatch = s.match(/(\d+)\s*(?:red|빨|r\b)/i);
  const blueMatch = s.match(/(\d+)\s*(?:blue|파|b\b)/i);
  const yellowMatch = s.match(/(\d+)\s*(?:yellow|노|y\b)/i);
  const greenMatch = s.match(/(\d+)\s*(?:green|초|g\b)/i);

  if (redMatch) load += Number(redMatch[1]) * 1.0;
  else if (s.includes('red') || s.includes('빨강') || s.includes('빨')) load += 1.5;

  if (greenMatch) load += Number(greenMatch[1]) * 1.1;
  else if (s.includes('green') || s.includes('초록')) load += 1.1;

  if (blueMatch) load += Number(blueMatch[1]) * 0.5;
  else if (s.includes('blue') || s.includes('파랑') || s.includes('파')) load += 0.5;

  if (yellowMatch) load += Number(yellowMatch[1]) * 0.25;
  else if (s.includes('yellow') || s.includes('노랑') || s.includes('노')) load += 0.25;

  if (load === 0) {
    if (s.includes('heavy') || s.includes('강')) load = 2.6;
    else if (s.includes('light') || s.includes('약') || s.includes('가벼')) load = 0.8;
    else load = 1.5;
  }
  return Math.max(0.5, Math.min(4, Number(load.toFixed(2))));
}

export function buildFormeSpringRibbon(
  steps: readonly SequenceStep[],
  exerciseMap: ReadonlyMap<string, PilatesExercise>,
): SpringRibbonSummary {
  const segments: SpringRibbonSegment[] = [];
  let transitions = 0;
  let prevSig = '';

  steps.forEach((step, idx) => {
    const ex = exerciseMap.get(step.exerciseId);
    const sig = normalizeSpringSignature(step.customSpringOverride ?? ex?.springs);
    const load = estimateSpringLoadScore(sig);
    const changed = idx > 0 && sig !== prevSig;
    if (changed) transitions += 1;
    prevSig = sig;

    const colorTone: SpringRibbonSegment['colorTone'] =
      load <= 0.9 ? 'feather' : load <= 1.7 ? 'sage' : load <= 2.5 ? 'amber' : 'terracotta';

    segments.push({
      stepIndex: idx,
      exerciseId: step.exerciseId,
      title: ex?.nameKo || ex?.nameEn || `동작 ${idx + 1}`,
      springSignature: sig,
      estimatedLoadScore: load,
      colorTone,
      changedFromPrev: changed,
    });
  });

  const maxPossible = Math.max(1, steps.length - 1);
  const ratio = transitions / maxPossible;
  const smoothnessScore = steps.length <= 1 ? 100 : Math.max(35, Math.round((1 - ratio * 0.65) * 100));

  return {
    segments,
    totalTransitions: transitions,
    smoothnessScore,
  };
}

/**
 * Forme-inspired 1-tap spring-transition minimizer:
 * Preserves first step (warm-up opening) and last step (cool-down closing),
 * grouping middle exercises with identical spring signatures together while maintaining original relative order.
 */
export function minimizeSpringTransitions(
  steps: readonly SequenceStep[],
  exerciseMap: ReadonlyMap<string, PilatesExercise>,
): { reorderedSteps: SequenceStep[]; beforeTransitions: number; afterTransitions: number } {
  const before = buildFormeSpringRibbon(steps, exerciseMap).totalTransitions;
  if (steps.length <= 3) {
    return {
      reorderedSteps: [...steps],
      beforeTransitions: before,
      afterTransitions: before,
    };
  }

  const signatures = steps.map((step) =>
    normalizeSpringSignature(
      step.customSpringOverride ?? exerciseMap.get(step.exerciseId)?.springs,
    ),
  );
  const wasmResult = optimizeSpringOrderViaWasm64(signatures);
  const reorderedSteps = wasmResult.order.map((origIdx, idx) => ({
    ...steps[origIdx]!,
    order: idx + 1,
  }));
  const after = buildFormeSpringRibbon(reorderedSteps, exerciseMap).totalTransitions;

  return {
    reorderedSteps,
    beforeTransitions: before,
    afterTransitions: after,
  };
}

export interface DownDogComposerParams {
  durationMinutes: 15 | 30 | 50;
  apparatus: ApparatusType | 'all';
  level: 'all' | DifficultyLevel;
  focusArea: 'core' | 'lower_body' | 'upper_back' | 'mobility' | 'full_body';
  breathTempo: 'calm' | 'standard' | 'athletic';
}

export function composeDownDogParameterizedClass(
  exercises: readonly PilatesExercise[],
  params: DownDogComposerParams,
): PilatesExercise[] {
  const targetCount = params.durationMinutes === 15 ? 4 : params.durationMinutes === 30 ? 6 : 9;
  let pool = exercises.filter((ex) =>
    params.apparatus === 'all' ? true : ex.apparatus === params.apparatus,
  );
  if (pool.length < targetCount) {
    pool = [...exercises];
  }

  if (params.level !== 'all') {
    const levelFiltered = pool.filter((ex) => ex.level === params.level);
    if (levelFiltered.length >= Math.min(3, targetCount)) {
      pool = levelFiltered;
    }
  }

  const focusKeywords: Record<DownDogComposerParams['focusArea'], string[]> = {
    core: ['복부', '코어', '복직근', '복사근', '중심', 'core', 'ab'],
    lower_body: ['둔근', '하체', '대퇴', '햄스트링', '고관절', '풋워크', 'leg', 'glute', 'footwork'],
    upper_back: ['흉추', '등', '견갑', '어깨', '광배', '스트랩', 'upper-body', 'extension'],
    mobility: ['스트레칭', '분절', '가동성', '머메이드', '스완', '이완', 'cooldown', 'warmup'],
    full_body: ['전신', '협응', '코어', '균형', 'plank'],
  };
  const kws = focusKeywords[params.focusArea];

  const scored = pool.map((ex, idx) => {
    const blob = `${ex.nameKo} ${ex.nameEn} ${ex.blockCategory} ${(ex.targetMuscles ?? []).join(' ')}`.toLowerCase();
    let score = 0;
    for (const kw of kws) {
      if (blob.includes(kw)) score += 12;
    }
    if (params.breathTempo === 'calm' && ex.level === '1.0') score += 6;
    if (params.breathTempo === 'athletic' && ex.level !== '1.0') score += 6;
    score += ((idx * 7) % 5);
    return { ex, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const picked = scored.slice(0, targetCount).map((item) => item.ex);

  const rankLevel = (lv: DifficultyLevel) => (lv === '1.0' ? 1 : lv === '1.5' ? 2 : 3);
  const sortedByDifficulty = [...picked].sort((a, b) => rankLevel(a.level) - rankLevel(b.level));
  if (sortedByDifficulty.length >= 3) {
    const warm = sortedByDifficulty[0]!;
    const cool = sortedByDifficulty[1]!;
    const body = sortedByDifficulty.slice(2);
    return [warm, ...body, cool];
  }
  return sortedByDifficulty;
}

export interface BodyZoneBalanceItem {
  zoneId: 'core' | 'glute_hip' | 'spine_mobility' | 'shoulder_scapula' | 'lower_limb' | 'breath_release';
  label: string;
  count: number;
  sharePercent: number;
  statusLabel: '충분' | '적정' | '보강 권장';
}

export function computeWeeklyBodyZoneBalance(
  exercises: readonly PilatesExercise[],
): BodyZoneBalanceItem[] {
  const zones: Array<{
    zoneId: BodyZoneBalanceItem['zoneId'];
    label: string;
    keywords: string[];
  }> = [
    { zoneId: 'core', label: '심부 코어 · 복부', keywords: ['복부', '코어', '복횡근', '복직근', '복사근', 'hundred', '헌드레드', 'core'] },
    { zoneId: 'glute_hip', label: '둔근 · 고관절', keywords: ['둔근', '고관절', '브릿지', '힙', '사이드', 'glute', 'hip', 'bridging'] },
    { zoneId: 'spine_mobility', label: '척추 분절 · 회전', keywords: ['척추', '분절', '흉추', '롤업', '스완', '머메이드', 'spine', 'extension'] },
    { zoneId: 'shoulder_scapula', label: '견갑 · 상체 지지', keywords: ['견갑', '어깨', '광배', '암', '플랭크', '푸시', 'arm', 'shoulder', 'upper-body'] },
    { zoneId: 'lower_limb', label: '하체 정렬 · 발목', keywords: ['대퇴', '햄스트링', '종아리', '풋워크', '런지', '스쿼트', 'foot', 'leg', 'lower-body'] },
    { zoneId: 'breath_release', label: '호흡 · 이완 스트레칭', keywords: ['호흡', '스트레칭', '이완', '릴리즈', '스트레치', 'stretch', 'cooldown', 'warmup'] },
  ];

  const rawCounts = zones.map((z) => {
    let hit = 0;
    for (const ex of exercises) {
      const text = `${ex.nameKo} ${ex.nameEn} ${ex.blockCategory} ${(ex.targetMuscles ?? []).join(' ')}`.toLowerCase();
      if (z.keywords.some((kw) => text.includes(kw))) {
        hit += 1;
      }
    }
    return { ...z, count: hit };
  });

  const totalHits = Math.max(1, rawCounts.reduce((acc, item) => acc + item.count, 0));
  return rawCounts.map((item) => {
    const sharePercent = Math.round((item.count / totalHits) * 100);
    const statusLabel: BodyZoneBalanceItem['statusLabel'] =
      item.count === 0 || sharePercent < 10 ? '보강 권장' : sharePercent >= 22 ? '충분' : '적정';
    return {
      zoneId: item.zoneId,
      label: item.label,
      count: item.count,
      sharePercent,
      statusLabel,
    };
  });
}

export function findBusyApparatusSwap(
  currentExercise: PilatesExercise,
  allExercises: readonly PilatesExercise[],
  targetApparatus?: ApparatusType,
): PilatesExercise | null {
  const candidates = allExercises.filter(
    (ex) =>
      ex.id !== currentExercise.id &&
      (targetApparatus ? ex.apparatus === targetApparatus : ex.apparatus !== currentExercise.apparatus),
  );
  if (candidates.length === 0) return null;

  const targetMuscles = new Set((currentExercise.targetMuscles ?? []).map((m) => m.toLowerCase()));

  let best: PilatesExercise = candidates[0]!;
  let bestScore = -1;

  for (const cand of candidates) {
    let score = 0;
    if (cand.level === currentExercise.level) score += 15;
    if (cand.blockCategory === currentExercise.blockCategory) score += 10;
    for (const m of cand.targetMuscles ?? []) {
      if (targetMuscles.has(m.toLowerCase())) score += 12;
    }
    if (cand.apparatus === 'mat' && !targetApparatus) score += 3;
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best;
}

export interface MicroMobilityTimerPreset {
  id: string;
  title: string;
  inspiredBy: string;
  totalSec: number;
  workSec: number;
  restSec: number;
  rounds: number;
  movements: readonly string[];
}

export const TEUMBAK_MICRO_MOBILITY_TIMERS: readonly MicroMobilityTimerPreset[] = [
  {
    id: 'desk-neck-thoracic-3m',
    title: '책상 앞 3분 목·흉추 틈새 리셋',
    inspiredBy: '틈박 타이머 · Bend · 콰트',
    totalSec: 180,
    workSec: 45,
    restSec: 15,
    rounds: 3,
    movements: ['견갑 하강 & 턱 당기기 호흡', '의자 시티드 흉추 오픈 회전', '측면 갈비뼈 머메이드 스트레칭'],
  },
  {
    id: 'evening-hip-decompression-3m',
    title: '퇴근 후 3분 고관절·골반 순환',
    inspiredBy: '콰트 · 스트레칭 레전드',
    totalSec: 180,
    workSec: 45,
    restSec: 15,
    rounds: 3,
    movements: ['누워서 골반 시계 방향 틸트', '피겨 포 둔근 외회전 신장', '해피 베이비 호흡 이완'],
  },
  {
    id: 'pre-class-core-ignition-4m',
    title: '수업 직전 4분 코어 깨우기 인터벌',
    inspiredBy: '틈박 타이머 · Seconds Pro',
    totalSec: 240,
    workSec: 40,
    restSec: 20,
    rounds: 4,
    movements: ['흉곽 호흡 임프린트', '토 탭 교차 컨트롤', '숄더 브릿지 분절', '헌드레드 프리뷰 호흡'],
  },
] as const;

export interface GraceConsistencySummary {
  completedDaysCount: number;
  weeklyGoalDays: number;
  achievementRate: number;
  badgeTitle: string;
  encouragementKo: string;
  shareCardText: string;
}

export function evaluateGraceOverGuiltConsistency(
  completedDaysThisWeek: number,
  weeklyGoalDays = 3,
): GraceConsistencySummary {
  const safeGoal = Math.max(1, Math.min(7, weeklyGoalDays));
  const safeDone = Math.max(0, Math.min(7, completedDaysThisWeek));
  const achievementRate = Math.min(100, Math.round((safeDone / safeGoal) * 100));

  let badgeTitle = '첫 매트 시작 스탬프';
  let encouragementKo = '하루를 쉬어도 흐름은 끊기지 않습니다. 오늘 10분 호흡으로 다시 가볍게 이어가 보세요.';

  if (safeDone >= safeGoal) {
    badgeTitle = '이번 주 아틀리에 리듬 완성';
    encouragementKo = `목표한 주 ${safeGoal}회 움직임을 차분하게 채웠습니다. 완벽함보다 꾸준한 리듬이 몸의 정렬을 바꿉니다.`;
  } else if (safeDone > 0) {
    badgeTitle = '우아한 꾸준함 진행 중';
    encouragementKo = `이번 주 벌써 ${safeDone}번 매트 위에 섰습니다. 남은 목표 ${safeGoal - safeDone}회도 죄책감 없이 내 컨디션에 맞춰 채워 보세요.`;
  }

  return {
    completedDaysCount: safeDone,
    weeklyGoalDays: safeGoal,
    achievementRate,
    badgeTitle,
    encouragementKo,
    shareCardText: `[Pilates Flow Atelier] 이번 주 나만의 스튜디오 리듬 ${safeDone}/${safeGoal}회 (${achievementRate}%) · ${badgeTitle}`,
  };
}

export interface Studio14DayChallenge {
  id: string;
  title: string;
  inspiredBy: string;
  dailyMinutes: number;
  targetBadge: string;
  milestones: readonly string[];
}

export const STUDIO_14DAY_CHALLENGES: readonly Studio14DayChallenge[] = [
  {
    id: 'posture-awakening-14d',
    title: '14일 바른 정렬 & 흉곽 호흡 루틴',
    inspiredBy: '챌린저스 · 마이루틴 · Lindywell',
    dailyMinutes: 12,
    targetBadge: '아틀리에 정렬 마스터',
    milestones: ['1~4일: 흉곽 호흡과 골반 중립 감각', '5~9일: 흉추 회전과 견갑 안정화', '10~14일: 전신 협응 스튜디오 플로우'],
  },
  {
    id: 'core-endurance-14d',
    title: '14일 리포머·매트 중심부 탄력 챌린지',
    inspiredBy: 'Forme · BurnFit · 콰트',
    dailyMinutes: 15,
    targetBadge: '센트럴 코어 밸런스',
    milestones: ['1~4일: 심부 복횡근 연결', '5~9일: 하지 분절과 둔근 지지', '10~14일: 롱 레버 컨트롤 완성'],
  },
] as const;

export function calculatePassHoldingExpiry(
  currentExpiryIsoDate: string,
  holdDays: number,
): { nextExpiryIsoDate: string; formattedSummaryKo: string } {
  const safeHold = Math.max(0, Math.min(90, Math.round(holdDays)));
  const parsed = new Date(`${currentExpiryIsoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return {
      nextExpiryIsoDate: currentExpiryIsoDate,
      formattedSummaryKo: '유효한 만료일을 입력해 주세요.',
    };
  }
  parsed.setUTCDate(parsed.getUTCDate() + safeHold);
  const yyyy = parsed.getUTCFullYear();
  const mm = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(parsed.getUTCDate()).padStart(2, '0');
  const nextExpiryIsoDate = `${yyyy}-${mm}-${dd}`;

  return {
    nextExpiryIsoDate,
    formattedSummaryKo: `기존 만료일(${currentExpiryIsoDate})에서 ${safeHold}일 홀딩 반영 시 변경 만료일은 ${nextExpiryIsoDate}입니다.`,
  };
}

export interface StudioMemberFaqTemplate {
  id: string;
  categoryLabel: string;
  title: string;
  inspiredBy: string;
  messageBody: string;
}

export const STUDIO_MEMBER_4_FAQ_TEMPLATES: readonly StudioMemberFaqTemplate[] = [
  {
    id: 'first-visit-guide',
    categoryLabel: '첫 방문 · 준비물',
    title: '첫 수업 준비물 및 도착 안내',
    inspiredBy: '바디코디 · Momence (문의 81% 자동 응대)',
    messageBody:
      '안녕하세요 회원님, 아틀리에 첫 수업을 환영합니다. 미끄럼 방지 토삭스와 움직임이 편한 복장을 준비해 주시고, 체형 및 컨디션 체크를 위해 수업 시작 10분 전까지 여유 있게 도착해 주세요.',
  },
  {
    id: 'waitlist-open-slot',
    categoryLabel: '대기 예약 · 공석 오픈',
    title: '대기 수업 공석 발생 즉시 안내',
    inspiredBy: 'Arketa · 카카오예약 대기 알림',
    messageBody:
      '기다리시던 수업 시간대에 취소 좌석 1자리가 열렸습니다. 앱 예약 탭에서 원탭 확정을 눌러 주시면 대기 1순위로 즉시 좌석이 배정됩니다.',
  },
  {
    id: 'cancel-hold-policy',
    categoryLabel: '변경 · 홀딩 규정',
    title: '수업 변경 마감 및 수강권 홀딩 안내',
    inspiredBy: '루시드 · 똑똑한검진 · 마인드바디',
    messageBody:
      '수업 취소 및 시간 변경은 시작 12시간 전까지 앱에서 횟수 차감 없이 가능합니다. 출장이나 개인 일정으로 장기 휴식이 필요하실 때는 수강권 홀딩 신청 메뉴를 이용해 만료일을 연장하실 수 있습니다.',
  },
  {
    id: 'lapsed-member-care',
    categoryLabel: '안부 · 복귀 케어',
    title: '2주 미방문 회원 따뜻한 안부 메시지',
    inspiredBy: 'Lindywell · Arketa 리텐션',
    messageBody:
      '회원님, 바쁜 한 주 보내고 계신가요? 오랜만에 오셔도 부담 없이 몸을 풀 수 있도록 부드러운 호흡·가동성 중심 시퀀스를 준비해 두었습니다. 편하신 시간에 가볍게 들러 주세요.',
  },
] as const;

export interface StartupBenchmarkEntry {
  id: string;
  name: string;
  origin: '국내' | '해외';
  relation: '직접 경쟁' | '간접·인접 벤처';
  category: string;
  signatureFeature: string;
  internalizedModuleLabel: string;
  targetActionTab: 'composer' | 'readiness' | 'balance' | 'habit' | 'studio_ops';
}

export const STARTUP_ECOSYSTEM_48_BENCHMARKS: readonly StartupBenchmarkEntry[] = [
  { id: 'forme', name: 'Forme Pilates', origin: '해외', relation: '직접 경쟁', category: '리포머 시퀀스 플래너', signatureFeature: '스프링 색상 리본 및 1탭 스프링 교체 최소화', internalizedModuleLabel: '스프링 리본 & 교체 최소화', targetActionTab: 'composer' },
  { id: 'lindywell', name: 'Lindywell', origin: '해외', relation: '직접 경쟁', category: '필라테스 & 호흡 웰니스', signatureFeature: '죄책감 없는 꾸준함(Grace Over Guilt)과 짧은 호흡 루틴', internalizedModuleLabel: '흉곽 호흡 페이서 & 루틴 스탬프', targetActionTab: 'habit' },
  { id: 'downdog', name: 'Down Dog Pilates', origin: '해외', relation: '직접 경쟁', category: '파라미터 시퀀스 조합', signatureFeature: '시간·기구·부위·호흡 템포별 매번 새로운 수업 조합', internalizedModuleLabel: '5초 맞춤 수업 조합기', targetActionTab: 'composer' },
  { id: 'pilatesanytime', name: 'Pilates Anytime', origin: '해외', relation: '직접 경쟁', category: '정통 기구 레퍼토리 아카이브', signatureFeature: '계보·기구·소도구 다중 필터 아카이브', internalizedModuleLabel: '통합 동작 도감 & 미리보기 시트', targetActionTab: 'composer' },
  { id: 'pilatesology', name: 'Pilatesology', origin: '해외', relation: '직접 경쟁', category: '클래식 필라테스 도감', signatureFeature: '클래식 순서 및 스프링 기본값 아카이브', internalizedModuleLabel: '클래식 흐름 & 스프링 배지', targetActionTab: 'composer' },
  { id: 'vbmethod', name: 'VB Method', origin: '해외', relation: '직접 경쟁', category: '부티크 매트·소도구 스튜디오', signatureFeature: '에디토리얼 감성과 집중 부위 짧은 클래스', internalizedModuleLabel: '아틀리에 카드 & 부위 집중 필터', targetActionTab: 'composer' },
  { id: 'pilatesmetrics', name: 'Pilates Metrics', origin: '해외', relation: '직접 경쟁', category: '강사용 체형·진도 기록', signatureFeature: '시각적 회원 진도·정렬 관찰 노트', internalizedModuleLabel: '강사 관찰 큐잉 & 컨디션 기록', targetActionTab: 'readiness' },
  { id: 'saranpilates', name: 'Saran Pilates', origin: '해외', relation: '직접 경쟁', category: '리포머 홈·스튜디오 클래스', signatureFeature: '스프링 강도별 단계적 완화·심화 가이드', internalizedModuleLabel: '완화·기본·심화 1탭 전환', targetActionTab: 'composer' },
  { id: 'clubpilatesgo', name: 'Club Pilates / XPASS', origin: '해외', relation: '직접 경쟁', category: '프랜차이즈 레벨 체계', signatureFeature: '입문·중급·심화 명확한 난이도 등급', internalizedModuleLabel: '3단계 난이도 직관 필터', targetActionTab: 'composer' },
  { id: 'quat', name: '콰트 (Quat)', origin: '국내', relation: '직접 경쟁', category: '홈 필라테스·소도구 구독 벤처', signatureFeature: '소도구 연동 10~15분 부위별 홈 루틴', internalizedModuleLabel: '틈새 홈 루틴 & 소도구 대체', targetActionTab: 'balance' },
  { id: 'bodycodi', name: '바디코디 (Bodycodi)', origin: '국내', relation: '직접 경쟁', category: '국내 필라테스 센터 CRM', signatureFeature: '수강권 만료·홀딩 관리 및 대기 예약', internalizedModuleLabel: '홀딩 만료 계산기 & 대기 알림', targetActionTab: 'studio_ops' },
  { id: 'lucid', name: '루시드 / 브로제이', origin: '국내', relation: '직접 경쟁', category: '부티크 스튜디오 예약 앱', signatureFeature: '간결한 모바일 수업 예약·취소 규정 안내', internalizedModuleLabel: '4대 회원 안내문 원탭 복사', targetActionTab: 'studio_ops' },
  { id: 'udini', name: '우디니 (Udini)', origin: '국내', relation: '직접 경쟁', category: '강사 수업 노트 & 대강 네트워크', signatureFeature: '회원별 인수인계 수업 메모 템플릿', internalizedModuleLabel: '수업 메모 & 운영 인수인계', targetActionTab: 'studio_ops' },
  { id: 'pocketsalon', name: '포켓살롱 / 스튜디오메이트', origin: '국내', relation: '직접 경쟁', category: '예약·수강권 알림톡 자동화', signatureFeature: '미방문 회원 안부 및 재등록 알림', internalizedModuleLabel: '안부 케어 메시지 템플릿', targetActionTab: 'studio_ops' },
  { id: 'tummee', name: 'Tummee', origin: '해외', relation: '간접·인접 벤처', category: '요가·필라테스 시퀀스 빌더', signatureFeature: '동작 카드 드래그 시퀀싱 및 호흡 큐 요약', internalizedModuleLabel: '통합 동작 카드 + 수업 담기', targetActionTab: 'composer' },
  { id: 'arketa', name: 'Arketa', origin: '해외', relation: '간접·인접 벤처', category: '웰니스 스튜디오 올인원 SaaS', signatureFeature: '대기자 자동 승격 및 휴면 회원 복귀 캠페인', internalizedModuleLabel: '공석 오픈 알림 & 복귀 안내', targetActionTab: 'studio_ops' },
  { id: 'momence', name: 'Momence', origin: '해외', relation: '간접·인접 벤처', category: '부티크 피트니스 운영 OS', signatureFeature: '반복 회원 문의 81% 표준 템플릿 응대', internalizedModuleLabel: '단골 문의 4대 표준 안내문', targetActionTab: 'studio_ops' },
  { id: 'mindbody', name: 'Mindbody', origin: '해외', relation: '간접·인접 벤처', category: '글로벌 스튜디오 예약 플랫폼', signatureFeature: '멀티 클래스 정원·출석 현황 보드', internalizedModuleLabel: '스튜디오 정원 & 대기 보드', targetActionTab: 'studio_ops' },
  { id: 'classpass', name: 'ClassPass', origin: '해외', relation: '간접·인접 벤처', category: '유연 멤버십 예약', signatureFeature: '시간대·난이도별 빠른 클래스 탐색', internalizedModuleLabel: '빠른 수업 탐색 필터', targetActionTab: 'studio_ops' },
  { id: 'glofox', name: 'ABC Glofox', origin: '해외', relation: '간접·인접 벤처', category: '부티크 짐 멤버십 앱', signatureFeature: '회원 출석 스탬프 및 멤버십 상태 카드', internalizedModuleLabel: '주간 출석 스탬프 보드', targetActionTab: 'habit' },
  { id: 'mariana', name: 'Mariana Tek', origin: '해외', relation: '간접·인접 벤처', category: '프리미엄 리포머 좌석 예약', signatureFeature: '기구 배정 및 친구 함께 예약 경험', internalizedModuleLabel: '만석 기구 대체 & 좌석 안내', targetActionTab: 'balance' },
  { id: 'wellnessliving', name: 'WellnessLiving', origin: '해외', relation: '간접·인접 벤처', category: '스튜디오 리워드 & 예약', signatureFeature: '꾸준함 리워드 배지 시스템', internalizedModuleLabel: '14일 스튜디오 챌린지 배지', targetActionTab: 'habit' },
  { id: 'bsport', name: 'bsport', origin: '해외', relation: '간접·인접 벤처', category: '유럽 부티크 필라테스 SaaS', signatureFeature: '에디토리얼 톤 예약·강사 워크스페이스', internalizedModuleLabel: '아틀리에 웜 알라바스터 UI', targetActionTab: 'studio_ops' },
  { id: 'eversports', name: 'Eversports', origin: '해외', relation: '간접·인접 벤처', category: '요가·필라테스 스튜디오 허브', signatureFeature: '직관적인 주간 시간표 및 레벨 안내', internalizedModuleLabel: '다음 예정 수업 연결 카드', targetActionTab: 'studio_ops' },
  { id: 'planfit', name: '플랜핏 (Planfit)', origin: '국내', relation: '간접·인접 벤처', category: 'AI 운동 루틴 & 기구 대체', signatureFeature: '만석 기구 발생 시 동일 자극 동작 1탭 교체', internalizedModuleLabel: '만석 기구 1탭 동일 자극 대체', targetActionTab: 'balance' },
  { id: 'burnfit', name: '번핏 (BurnFit)', origin: '국내', relation: '간접·인접 벤처', category: '운동 캘린더 & 부위 볼륨 분석', signatureFeature: '주간 부위별 자극 비중 시각화 및 성장 기록', internalizedModuleLabel: '6대 부위 균형 도표', targetActionTab: 'balance' },
  { id: 'fleek', name: '플릭 (Fleek)', origin: '국내', relation: '간접·인접 벤처', category: '간결한 세트·템포 운동 로그', signatureFeature: '군더더기 없는 세트 기록과 휴식 타이머', internalizedModuleLabel: '수업 단계별 깔끔한 큐 목록', targetActionTab: 'composer' },
  { id: 'challengers', name: '챌린저스 (Challengers)', origin: '국내', relation: '간접·인접 벤처', category: '습관 형성 챌린지 플랫폼', signatureFeature: '2주 단기 목표 달성률과 인증 카드', internalizedModuleLabel: '14일 스튜디오 챌린지 & 공유 카드', targetActionTab: 'habit' },
  { id: 'myroutine', name: '마이루틴 (MyRoutine)', origin: '국내', relation: '간접·인접 벤처', category: '하루 루틴 신호등 트래커', signatureFeature: '시각적 주간 스탬프로 루틴 지속성 강화', internalizedModuleLabel: '주간 아틀리에 스탬프 트래커', targetActionTab: 'habit' },
  { id: 'teumbak', name: '틈박 인터벌 타이머', origin: '국내', relation: '간접·인접 벤처', category: '인터벌·타바타 호흡 타이머', signatureFeature: '운동을 방해하지 않는 직관적 구간 카운트다운', internalizedModuleLabel: '3분 틈새 모빌리티 인터벌 타이머', targetActionTab: 'balance' },
  { id: 'runday', name: '런데이 (RunDay)', origin: '국내', relation: '간접·인접 벤처', category: '보이스 페이서 코칭', signatureFeature: '구간마다 따뜻한 한국어 음성·텍스트 독려', internalizedModuleLabel: '자연스러운 한국어 티칭 큐잉', targetActionTab: 'readiness' },
  { id: 'fiet', name: '피엣 (FIET)', origin: '국내', relation: '간접·인접 벤처', category: '맞춤 체형·홈트 루틴 벤처', signatureFeature: '오늘의 뻐근한 부위 설문 기반 맞춤 루틴', internalizedModuleLabel: '뻐근한 부위 기반 컨디션 체크인', targetActionTab: 'readiness' },
  { id: 'dano', name: '다노 (DANO)', origin: '국내', relation: '간접·인접 벤처', category: '여성 웰니스 습관 코칭', signatureFeature: '무리하지 않는 지속 가능한 바디 포지티브 코칭', internalizedModuleLabel: '부드러운 회복 리듬 가이드', targetActionTab: 'readiness' },
  { id: 'howfit', name: '하우핏 (HowFit)', origin: '국내', relation: '간접·인접 벤처', category: '전면 카메라 실시간 자세 피드백', signatureFeature: '웹캠 관절 오버레이 기반 실시간 동작 가이드', internalizedModuleLabel: '실시간 AI 카메라 동작 코칭', targetActionTab: 'readiness' },
  { id: 'illi', name: '일리 / 스트레칭 레전드', origin: '국내', relation: '간접·인접 벤처', category: '직장인 3분 데스크 스트레칭', signatureFeature: '의자·매트에서 바로 따라 하는 3분 릴리즈', internalizedModuleLabel: '책상 앞 3분 목·흉추 리셋', targetActionTab: 'balance' },
  { id: 'dagym', name: '다짐 (DaGym) / 니짐내짐', origin: '국내', relation: '간접·인접 벤처', category: '피트니스 시설·수강권 탐색', signatureFeature: '투명한 수강권 기간·혜택 요약 카드', internalizedModuleLabel: '수강권 상태 & 홀딩 계산기', targetActionTab: 'studio_ops' },
  { id: 'oura', name: 'Oura Ring Readiness', origin: '해외', relation: '간접·인접 벤처', category: '일일 회복·준비도 점수', signatureFeature: '수면·컨디션 기반 오늘 권장 운동 강도 제안', internalizedModuleLabel: '오늘 컨디션 준비도(0~100) & 권장 스프링', targetActionTab: 'readiness' },
  { id: 'whoop', name: 'WHOOP Strain & Recovery', origin: '해외', relation: '간접·인접 벤처', category: '부하 대 회복 밸런스', signatureFeature: '회복 수준에 맞춘 세션 볼륨 조절', internalizedModuleLabel: '컨디션 연동 스프링 강도 추천', targetActionTab: 'readiness' },
  { id: 'breathwrk', name: 'Breathwrk / Othership', origin: '해외', relation: '간접·인접 벤처', category: '시각적 호흡 페이서', signatureFeature: '들숨·유지·날숨 박자를 시각적 원형 게이지로 안내', internalizedModuleLabel: '필라테스 흉곽 호흡 시각 페이서', targetActionTab: 'readiness' },
  { id: 'bend', name: 'Bend Stretching', origin: '해외', relation: '간접·인접 벤처', category: '미니멀 데일리 스트레칭', signatureFeature: '복잡한 설정 없이 1탭으로 여는 부위별 3분 스트레칭', internalizedModuleLabel: '3분 틈새 모빌리티 루틴', targetActionTab: 'balance' },
  { id: 'pliability', name: 'pliability (구 ROMWOD)', origin: '해외', relation: '간접·인접 벤처', category: '관절 가동성 & 근막 이완', signatureFeature: '긴 날숨과 함께 머무르는 하체·고관절 모빌리티', internalizedModuleLabel: '퇴근 후 고관절 순환 타이머', targetActionTab: 'balance' },
  { id: 'gowod', name: 'GOWOD Mobility', origin: '해외', relation: '간접·인접 벤처', category: '가동성 취약 부위 보완', signatureFeature: '부족한 가동 부위를 우선 채우는 프리 세션 루틴', internalizedModuleLabel: '부족 부위 우선 보강 추천', targetActionTab: 'balance' },
  { id: 'completeanatomy', name: '3D4Medical Complete Anatomy', origin: '해외', relation: '간접·인접 벤처', category: '3D 인체 근육·관절 시각화', signatureFeature: '회전 가능한 3D 인체 조형과 주동근 하이라이트', internalizedModuleLabel: '정밀 스무딩 3D 아틀리에 뷰포트', targetActionTab: 'composer' },
  { id: 'muscleandmotion', name: 'Muscle & Motion Posture', origin: '해외', relation: '간접·인접 벤처', category: '필라테스 3D 생체역학 애니메이션', signatureFeature: '주동근·안정근 역할 구분과 정렬 주의 큐', internalizedModuleLabel: '3D 자세 프레임 & 움직이는 부위 카드', targetActionTab: 'composer' },
  { id: 'kemtai', name: 'Kemtai Computer Vision', origin: '해외', relation: '간접·인접 벤처', category: '브라우저 웹캠 모션 트래킹', signatureFeature: '별도 장비 없이 웹캠으로 관절 각도 피드백', internalizedModuleLabel: '웹캠 실시간 AI 코칭 & 원격 수업', targetActionTab: 'readiness' },
  { id: 'alo', name: 'Alo Moves', origin: '해외', relation: '간접·인접 벤처', category: '에디토리얼 웰니스 스트리밍', signatureFeature: '차분한 모노크롬·웜톤 스튜디오 비주얼 계층', internalizedModuleLabel: '아틀리에 알라바스터 & 세이지 디자인', targetActionTab: 'composer' },
  { id: 'peloton', name: 'Peloton Guide / Strength', origin: '해외', relation: '간접·인접 벤처', category: '실시간 타이머 & 부위 활성화 요약', signatureFeature: '수업 중 남은 구간과 타깃 근육 직관 표시', internalizedModuleLabel: '라이브 스테이지 구간 & 부위 요약', targetActionTab: 'balance' },
  { id: 'applefitness', name: 'Apple Fitness+ Mindful Cooldown', origin: '해외', relation: '간접·인접 벤처', category: '완화·기본·심화 3인 시연 & 쿨다운', signatureFeature: '한 화면에서 완화·기본·심화 변형을 즉시 선택', internalizedModuleLabel: '동작 미리보기 3단 강도 전환 & 마무리 호흡', targetActionTab: 'composer' },
] as const;
