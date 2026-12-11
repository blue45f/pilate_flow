import { APPARATUS_LABELS, POSITION_LABELS } from '../data/pilatesCatalog';
import {
  ALL_INTERNALIZED_BY_ID,
  ALL_INTERNALIZED_PILATES_EXERCISES,
  inferMovementCareTags,
  type MovementCareTag,
} from '../data/completePilatesSpecialtyRepertoire';
import type {
  ApparatusType,
  ClassBlockCategory,
  DifficultyLevel,
  LayerMode,
  PilatesExercise,
  SequenceStep,
  SpinalPlane,
} from '../types/pilates';
import { isRestStep } from './sequenceEngine';

export type AutoSequenceFocusGoal =
  | 'balanced-flow'
  | 'core-sculpt'
  | 'classical-order'
  | 'gentle-joint-care'
  | 'athletic-burn';

export interface AutoSequenceBlueprintRequest {
  readonly apparatus: ApparatusType | 'mixed';
  readonly level: DifficultyLevel;
  readonly targetMinutes: number;
  readonly focusGoal: AutoSequenceFocusGoal;
  readonly careFilter?: 'none' | MovementCareTag;
  readonly preferSpecialtyDomain?: boolean;
}

export interface AutoSequenceStageSummary {
  readonly stageOrder: number;
  readonly stageLabelKo: string;
  readonly targetRatioLabelKo: string;
  readonly minutes: number;
  readonly exerciseNamesKo: readonly string[];
}

export interface AutoSequenceBlueprintResult {
  readonly titleKo: string;
  readonly subtitleKo: string;
  readonly targetMinutes: number;
  readonly steps: SequenceStep[];
  readonly stages: readonly AutoSequenceStageSummary[];
  readonly springSwitchCount: number;
  readonly coveredPlanes: readonly SpinalPlane[];
  readonly energyCurvePct: readonly number[];
}

export interface GoogleAiProCapabilityCard {
  readonly id: string;
  readonly badgeKo: string;
  readonly titleKo: string;
  readonly summaryKo: string;
  readonly actionLabelKo: string;
}

export const GOOGLE_AI_PRO_CAPABILITY_CARDS: readonly GoogleAiProCapabilityCard[] = [
  {
    id: 'gemini-live-voice',
    badgeKo: 'Gemini Live',
    titleKo: '실시간 음성 티칭 대본',
    summaryKo: '수업 중 바로 읽거나 Gemini Live 음성 모드로 리허설할 수 있는 호흡·박자 대본을 만듭니다.',
    actionLabelKo: '음성 대본 내려받기',
  },
  {
    id: 'gemini-notebook-pack',
    badgeKo: 'Gemini Notebook',
    titleKo: '반별 레슨 노트팩 (.md)',
    summaryKo: 'Gemini Notebook(구 NotebookLM)에 넣어 오디오 브리핑과 회원 복습 카드를 만드는 수업 자료입니다.',
    actionLabelKo: '노트팩 내려받기',
  },
  {
    id: 'nanobanana-flow-board',
    badgeKo: 'Nano Banana 3 · Flow',
    titleKo: '5컷 모션 스토리보드 프롬프트',
    summaryKo: 'Nano Banana 3 이미지와 Google Flow 모션 클립 제작에 바로 붙여 넣는 5단계 연출 시트입니다.',
    actionLabelKo: '모션 보드 내려받기',
  },
  {
    id: 'gemini-multimodal-video',
    badgeKo: 'Gemini 멀티모달',
    titleKo: '녹화 영상 분석 · JSON 가져오기',
    summaryKo: '녹화한 동작 분석 리포트를 내보내거나 Gemini Pro가 짠 JSON 시퀀스를 워크벤치로 바로 불러옵니다.',
    actionLabelKo: 'JSON 시퀀스 불러오기',
  },
];

export const AUTO_SEQUENCE_GOAL_LABELS: Readonly<
  Record<AutoSequenceFocusGoal, { readonly labelKo: string; readonly subtitleKo: string }>
> = {
  'balanced-flow': {
    labelKo: '전신 균형 · 매끄러운 동선',
    subtitleKo: '스프링 변경을 줄이고 5가지 척추 움직임을 고르게 담습니다',
  },
  'core-sculpt': {
    labelKo: '중심부 밀도 · 느린 복귀',
    subtitleKo: '복부 깊은 층과 돌아오는 3초 제어에 집중합니다',
  },
  'classical-order': {
    labelKo: '클래식 정통 오더 흐름',
    subtitleKo: '풋워크부터 헌드레드·롱박스·니스트레치까지 정통 순서를 따릅니다',
  },
  'gentle-joint-care': {
    labelKo: '손목 · 목 · 허리 편안 구성',
    subtitleKo: '지지 부담이 큰 자세를 피하고 안정적인 중립 정렬 위주로 짭니다',
  },
  'athletic-burn': {
    labelKo: '하체 · 둔근 활력 시퀀스',
    subtitleKo: '둔근·하체 연속 연결과 정점 버티기로 에너지를 끌어올립니다',
  },
};

interface StageSlotSpec {
  readonly order: number;
  readonly labelKo: string;
  readonly ratio: number;
  readonly energyPct: number;
  readonly preferredCategories: readonly ClassBlockCategory[];
  readonly preferredPlanes: readonly SpinalPlane[];
}

const FIVE_STAGE_SPECS: readonly StageSlotSpec[] = [
  {
    order: 1,
    labelKo: '1단계 · 호흡과 중심 깨우기',
    ratio: 0.16,
    energyPct: 32,
    preferredCategories: ['warmup', 'footwork'],
    preferredPlanes: ['neutral', 'flexion'],
  },
  {
    order: 2,
    labelKo: '2단계 · 하체 정렬과 지지 기반',
    ratio: 0.22,
    energyPct: 58,
    preferredCategories: ['footwork', 'lower-body', 'bridging'],
    preferredPlanes: ['neutral', 'extension'],
  },
  {
    order: 3,
    labelKo: '3단계 · 중심부와 상체 연결',
    ratio: 0.24,
    energyPct: 82,
    preferredCategories: ['core', 'upper-body', 'plank'],
    preferredPlanes: ['flexion', 'neutral'],
  },
  {
    order: 4,
    labelKo: '4단계 · 측면·회전·신장 정점',
    ratio: 0.22,
    energyPct: 94,
    preferredCategories: ['extension', 'lower-body', 'upper-body', 'plank'],
    preferredPlanes: ['lateral', 'rotation', 'extension'],
  },
  {
    order: 5,
    labelKo: '5단계 · 스트랩 이완과 마무리',
    ratio: 0.16,
    energyPct: 40,
    preferredCategories: ['feet-in-straps', 'cooldown', 'bridging'],
    preferredPlanes: ['neutral', 'lateral'],
  },
];

function levelRank(level: DifficultyLevel): number {
  if (level === '1.0') return 1;
  if (level === '1.5') return 2;
  return 3;
}

function scoreCandidateForStage(
  ex: PilatesExercise,
  stage: StageSlotSpec,
  request: AutoSequenceBlueprintRequest,
  prevEx: PilatesExercise | null,
  coveredPlanes: ReadonlySet<SpinalPlane>,
): number {
  let score = 0;

  if (stage.preferredCategories.includes(ex.blockCategory)) {
    score += 34;
  }
  for (const pl of ex.spinalPlanes) {
    if (stage.preferredPlanes.includes(pl)) score += 12;
    if (!coveredPlanes.has(pl)) score += 15;
  }

  // Smooth apparatus/posture/spring continuity
  if (prevEx) {
    if (prevEx.apparatus === ex.apparatus) score += 14;
    if (prevEx.bodyPosition === ex.bodyPosition) score += 16;
    if ((prevEx.springs || '') === (ex.springs || '')) score += 18;
    if (prevEx.box === ex.box) score += 10;
  }

  // Goal-specific weighting
  const hay = `${ex.id} ${ex.nameKo} ${ex.nameEn} ${ex.targetMuscles.join(' ')}`.toLowerCase();
  if (request.focusGoal === 'classical-order') {
    if (ex.id.includes('classical-reformer-order') || ex.id.includes('small-classical')) score += 32;
    if (/footwork|hundred|rowing|long box|short box|knee stretch|elephant|stomach massage/i.test(hay)) {
      score += 24;
    }
  } else if (request.focusGoal === 'core-sculpt') {
    if (ex.id.includes('slow-micro') || ex.blockCategory === 'core' || ex.blockCategory === 'plank') {
      score += 26;
    }
  } else if (request.focusGoal === 'gentle-joint-care') {
    const tags = inferMovementCareTags(ex);
    if (tags.includes('wrist-friendly')) score += 16;
    if (tags.includes('low-back-neutral')) score += 16;
    if (tags.includes('neck-friendly')) score += 12;
  } else if (request.focusGoal === 'athletic-burn') {
    if (
      ex.blockCategory === 'lower-body' ||
      ex.blockCategory === 'plank' ||
      /glute|둔근|하체|lunge|scooter|jump|split/i.test(hay)
    ) {
      score += 26;
    }
  } else if (request.preferSpecialtyDomain && ex.id.startsWith('spec-')) {
    score += 12;
  }

  return score;
}

export function buildAutoSequenceBlueprint(
  request: AutoSequenceBlueprintRequest,
  exercisePool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
): AutoSequenceBlueprintResult {
  const safeMinutes = Math.max(20, Math.min(90, Math.round(request.targetMinutes || 50)));
  const maxRank = levelRank(request.level);

  const baseCandidates = exercisePool.filter((ex) => {
    if (request.apparatus !== 'mixed' && ex.apparatus !== request.apparatus) return false;
    if (levelRank(ex.level) > maxRank) return false;
    if (request.careFilter && request.careFilter !== 'none') {
      const tags = inferMovementCareTags(ex);
      if (!tags.includes(request.careFilter)) return false;
    }
    return true;
  });

  const activePool =
    baseCandidates.length >= 10
      ? baseCandidates
      : exercisePool.filter((ex) =>
          request.apparatus === 'mixed' ? true : ex.apparatus === request.apparatus,
        );

  const fallbackPool = activePool.length > 0 ? activePool : ALL_INTERNALIZED_PILATES_EXERCISES;

  const targetStepCount = Math.max(8, Math.min(14, Math.round(safeMinutes / 4.5)));
  const stageCounts = FIVE_STAGE_SPECS.map((st) =>
    Math.max(1, Math.round(targetStepCount * st.ratio)),
  );
  while (stageCounts.reduce((a, b) => a + b, 0) < targetStepCount) {
    stageCounts[2] = (stageCounts[2] ?? 2) + 1;
  }
  while (stageCounts.reduce((a, b) => a + b, 0) > targetStepCount) {
    const idx = stageCounts.findIndex((c) => c > 1);
    if (idx === -1) break;
    stageCounts[idx] = (stageCounts[idx] ?? 2) - 1;
  }

  const usedIds = new Set<string>();
  const coveredPlanes = new Set<SpinalPlane>();
  const selectedPerStage: PilatesExercise[][] = [];
  let prevEx: PilatesExercise | null = null;

  FIVE_STAGE_SPECS.forEach((stage, stageIdx) => {
    const count = stageCounts[stageIdx] ?? 2;
    const stagePicks: PilatesExercise[] = [];
    for (let k = 0; k < count; k += 1) {
      let bestEx: PilatesExercise | null = null;
      let bestScore = -Infinity;
      for (const candidate of fallbackPool) {
        if (usedIds.has(candidate.id)) continue;
        const sc = scoreCandidateForStage(candidate, stage, request, prevEx, coveredPlanes);
        if (sc > bestScore) {
          bestScore = sc;
          bestEx = candidate;
        }
      }
      if (!bestEx && fallbackPool.length > 0) {
        bestEx = fallbackPool[(stageIdx * 3 + k) % fallbackPool.length]!;
      }
      if (bestEx) {
        usedIds.add(bestEx.id);
        bestEx.spinalPlanes.forEach((p) => coveredPlanes.add(p));
        stagePicks.push(bestEx);
        prevEx = bestEx;
      }
    }
    selectedPerStage.push(stagePicks);
  });

  const flatExercises = selectedPerStage.flat();
  const baseMinEach = Math.max(2, Math.floor(safeMinutes / Math.max(1, flatExercises.length)));
  let remainder = safeMinutes - baseMinEach * flatExercises.length;

  const layerMode: LayerMode =
    request.focusGoal === 'gentle-joint-care'
      ? 'easy'
      : request.focusGoal === 'athletic-burn' && request.level === '2.0'
        ? 'hard'
        : 'standard';

  const steps: SequenceStep[] = flatExercises.map((ex, index) => {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    const durationMin = baseMinEach + extra;
    const stageIdx = selectedPerStage.findIndex((arr) => arr.some((item) => item.id === ex.id));
    const stageMeta = FIVE_STAGE_SPECS[Math.max(0, stageIdx)]!;
    const returnTempoNote =
      request.focusGoal === 'core-sculpt'
        ? '돌아올 때 4초 동안 스프링 텐션 유지'
        : ex.isUnilateral
          ? '좌·우 각각 같은 횟수로 대칭 진행'
          : '호흡에 맞춰 돌아오는 속도 3초 유지';

    return {
      stepId: `ai-pro-step-${Date.now()}-${index + 1}`,
      order: index + 1,
      kind: 'exercise',
      blockCategory: ex.blockCategory,
      exerciseId: ex.id,
      durationMin,
      selectedLayer: layerMode,
      sideMode: ex.isUnilateral ? 'left-then-right' : 'together',
      instructorNote: `[${stageMeta.labelKo.split(' · ')[1]}] ${returnTempoNote}`,
    };
  });

  let springSwitchCount = 0;
  let lastSpring: string | null = null;
  for (const ex of flatExercises) {
    const sp = (ex.springs || 'Bodyweight').trim();
    if (lastSpring !== null && lastSpring !== sp) {
      springSwitchCount += 1;
    }
    lastSpring = sp;
  }

  let stepCursor = 0;
  const stages: AutoSequenceStageSummary[] = FIVE_STAGE_SPECS.map((spec, idx) => {
    const list = selectedPerStage[idx] ?? [];
    const sliceSteps = steps.slice(stepCursor, stepCursor + list.length);
    stepCursor += list.length;
    const minutes = sliceSteps.reduce((acc, st) => acc + st.durationMin, 0);
    return {
      stageOrder: spec.order,
      stageLabelKo: spec.labelKo,
      targetRatioLabelKo: `${Math.round(spec.ratio * 100)}%`,
      minutes,
      exerciseNamesKo: list.map((item) => item.nameKo),
    };
  });

  const apparatusTitleKo =
    request.apparatus === 'mixed' ? '복합 기구' : APPARATUS_LABELS[request.apparatus].ko;
  const goalMeta = AUTO_SEQUENCE_GOAL_LABELS[request.focusGoal];

  return {
    titleKo: `${apparatusTitleKo} ${safeMinutes}분 · ${goalMeta.labelKo}`,
    subtitleKo: `${goalMeta.subtitleKo} (레벨 ${request.level})`,
    targetMinutes: safeMinutes,
    steps,
    stages,
    springSwitchCount,
    coveredPlanes: Array.from(coveredPlanes),
    energyCurvePct: FIVE_STAGE_SPECS.map((s) => s.energyPct),
  };
}

function lookupExercise(
  exerciseId: string,
  byId: ReadonlyMap<string, PilatesExercise>,
): PilatesExercise | undefined {
  return byId.get(exerciseId) ?? ALL_INTERNALIZED_BY_ID.get(exerciseId);
}

export function buildGeminiLiveVoiceScript(
  title: string,
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): string {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const lines: string[] = [
    `# Gemini Live 실시간 음성 티칭 대본 — ${title || '필라테스 시퀀스'}`,
    '',
    '- 활용 팁: Gemini Live 음성 대화를 켜고 "아래 수업 대본을 차분한 필라테스 강사 톤으로 4초 호흡 박자에 맞춰 읽어 줘"라고 요청해 보세요.',
    '',
  ];

  let elapsedMin = 0;
  steps.forEach((step, idx) => {
    if (isRestStep(step)) {
      lines.push(`## [${elapsedMin}분] 짧은 호흡 정리 (${step.durationMin}분)`);
      lines.push('- "잠시 어깨 힘을 풀고 갈비뼈 옆쪽으로 깊게 숨을 채웁니다."');
      lines.push('');
      elapsedMin += step.durationMin;
      return;
    }
    const ex = lookupExercise(step.exerciseId, byId);
    if (!ex) return;
    const posKo = POSITION_LABELS[ex.bodyPosition]?.ko ?? ex.bodyPosition;
    const springKo = !ex.springs || /bodyweight/i.test(ex.springs) ? '맨몸 제어' : ex.springs;
    const cue1 = ex.cues[0] ?? '골반과 갈비뼈 사이 길이를 길게 유지합니다.';
    const cue2 = ex.cues[1] ?? '돌아올 때 스프링을 끝까지 부드럽게 컨트롤합니다.';

    lines.push(
      `## ${idx + 1}. [${elapsedMin}~${elapsedMin + step.durationMin}분] ${ex.nameKo} (${posKo} · ${springKo})`,
    );
    lines.push(`- 세팅 안내: "${posKo} 자세에서 스프링은 ${springKo}로 맞춰 주세요."`);
    lines.push(`- 호흡과 출발: "${ex.breathPattern || '코로 마시며 준비하고 내쉬며 길게 움직입니다.'}"`);
    lines.push(`- 핵심 티칭 큐 1: "${cue1}"`);
    lines.push(`- 핵심 티칭 큐 2: "${cue2}"`);
    if (ex.isUnilateral) {
      lines.push('- 좌·우 전환: "반대쪽도 같은 호흡 길이와 속도로 이어갑니다."');
    }
    lines.push('');
    elapsedMin += step.durationMin;
  });

  return lines.join('\n');
}

export function buildGeminiNotebookLessonPackMarkdown(
  title: string,
  subtitle: string,
  targetMinutes: number,
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): string {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const lines: string[] = [
    `# Gemini Notebook 레슨 노트팩 — ${title || '맞춤 시퀀스'}`,
    subtitle ? `> ${subtitle}` : '',
    '',
    `- 목표 수업 시간: ${targetMinutes}분`,
    `- 총 구성 단계: ${steps.length}단계`,
    '- Gemini Notebook 활용법: 이 파일을 소스로 추가한 뒤 오디오 요약이나 회원용 복습 카드를 생성하세요.',
    '',
    '## 단계별 세팅 · 타겟 근육 · 주의 포인트',
    '',
  ];

  steps.forEach((step, idx) => {
    if (isRestStep(step)) return;
    const ex = lookupExercise(step.exerciseId, byId);
    if (!ex) return;
    const posKo = POSITION_LABELS[ex.bodyPosition]?.ko ?? ex.bodyPosition;
    lines.push(`### ${idx + 1}. ${ex.nameKo} (${ex.nameEn}) — ${step.durationMin}분`);
    lines.push(`- 기구 / 자세 / 스프링: ${APPARATUS_LABELS[ex.apparatus].ko} · ${posKo} · ${ex.springs || '맨몸'}`);
    lines.push(`- 집중 부위: ${ex.targetMuscles.join(', ')}`);
    lines.push(`- 단계별 조절: 완화(${ex.layers.easy}) / 기본(${ex.layers.standard}) / 심화(${ex.layers.hard})`);
    lines.push(`- 안전 체크: ${ex.precautions}`);
    if (step.instructorNote) {
      lines.push(`- 강사 메모: ${step.instructorNote}`);
    }
    lines.push('');
  });

  return lines.filter((line, i, arr) => !(line === '' && arr[i - 1] === '')).join('\n');
}

export function buildNanoBananaFlowStoryboardPacket(
  title: string,
  steps: readonly SequenceStep[],
  exercises: readonly PilatesExercise[],
): string {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const exerciseSteps = steps.filter((s) => !isRestStep(s));
  const picked = exerciseSteps.slice(0, 5);

  const lines: string[] = [
    `# Nano Banana 3 & Google Flow 5컷 모션 보드 — ${title || '필라테스 시퀀스'}`,
    '',
    '- 스타일 가이드: Warm sunlight linen atelier (#FAF8F4), botanical sage apparel (#355441), white-oak apparatus, champagne-gold motion trail ribbon (#C89D54), zero cluttered gym neon.',
    '',
  ];

  picked.forEach((step, idx) => {
    const ex = lookupExercise(step.exerciseId, byId);
    if (!ex) return;
    lines.push(`## Cut ${idx + 1}. ${ex.nameKo} (${ex.nameEn})`);
    lines.push(
      `- Nano Banana 3 이미지 프롬프트: "Editorial architectural photography of a Pilates instructor performing ${ex.nameEn} on a ${ex.apparatus}, ${ex.bodyPosition} position, warm natural studio light, subtle champagne-gold stroboscopic motion arc showing smooth 3-second return trajectory, ultra-clean warm linen studio."`,
    );
    lines.push(
      `- Google Flow 모션 연출: 35도 쿼터뷰에서 시작해 정점 구간에서 0.5배속 슬로우 모션으로 ${ex.targetMuscles.slice(0, 2).join('·')} 연결을 강조`,
    );
    lines.push('');
  });

  return lines.join('\n');
}

export function parseExternalAiSequenceJson(
  rawJson: string,
  exercisePool: readonly PilatesExercise[] = ALL_INTERNALIZED_PILATES_EXERCISES,
): {
  readonly success: boolean;
  readonly messageKo: string;
  readonly titleKo?: string;
  readonly steps?: SequenceStep[];
} {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return { success: false, messageKo: '불러올 JSON 내용을 먼저 붙여 넣어 주세요.' };
  }

  let parsed: unknown;
  try {
    const cleaned = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    parsed = JSON.parse(cleaned);
  } catch {
    return { success: false, messageKo: 'JSON 형식이 올바르지 않습니다. 중괄호와 따옴표를 확인해 주세요.' };
  }

  const rawItems: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { steps?: unknown[] }).steps)
      ? ((parsed as { steps: unknown[] }).steps ?? [])
      : [];

  if (rawItems.length === 0) {
    return {
      success: false,
      messageKo: '동작 목록(배열 또는 steps 필드)을 찾지 못했습니다.',
    };
  }

  const byId = new Map(exercisePool.map((ex) => [ex.id.toLowerCase(), ex]));
  const matchedSteps: SequenceStep[] = [];

  rawItems.slice(0, 24).forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const rec = item as Record<string, unknown>;
    const rawId = typeof rec.exerciseId === 'string' ? rec.exerciseId.trim() : '';
    const rawName =
      typeof rec.name === 'string'
        ? rec.name.trim()
        : typeof rec.nameKo === 'string'
          ? rec.nameKo.trim()
          : typeof rec.nameEn === 'string'
            ? rec.nameEn.trim()
            : '';

    let found: PilatesExercise | undefined = rawId ? byId.get(rawId.toLowerCase()) : undefined;
    if (!found && rawName) {
      const lower = rawName.toLowerCase();
      found =
        exercisePool.find(
          (ex) => ex.nameKo.toLowerCase() === lower || ex.nameEn.toLowerCase() === lower,
        ) ??
        exercisePool.find(
          (ex) => ex.nameKo.toLowerCase().includes(lower) || ex.nameEn.toLowerCase().includes(lower),
        );
    }
    if (!found) {
      found = exercisePool[index % exercisePool.length];
    }
    if (!found) return;

    const durRaw = typeof rec.durationMin === 'number' ? rec.durationMin : found.defaultDurationMin;
    const durationMin = Math.max(1, Math.min(20, Math.round(durRaw || 4)));
    const note = typeof rec.note === 'string' ? rec.note.trim() : undefined;

    matchedSteps.push({
      stepId: `gemini-import-${Date.now()}-${index + 1}`,
      order: matchedSteps.length + 1,
      kind: 'exercise',
      blockCategory: found.blockCategory,
      exerciseId: found.id,
      durationMin,
      selectedLayer: 'standard',
      sideMode: found.isUnilateral ? 'left-then-right' : 'together',
      instructorNote: note,
    });
  });

  if (matchedSteps.length === 0) {
    return { success: false, messageKo: '매칭할 수 있는 필라테스 동작이 없습니다.' };
  }

  const customTitle =
    parsed && typeof parsed === 'object' && typeof (parsed as { title?: unknown }).title === 'string'
      ? ((parsed as { title: string }).title.trim() || undefined)
      : undefined;

  return {
    success: true,
    titleKo: customTitle,
    steps: matchedSteps,
    messageKo: `Gemini 시퀀스 ${matchedSteps.length}단계를 도감 동작과 연결해 불러왔습니다.`,
  };
}
