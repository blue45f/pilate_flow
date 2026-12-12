import { Suspense } from 'react';
import type { SequenceStep } from '../types/pilates';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import { WORLD_PILATES_EXERCISES } from '../data/worldPilatesRepertoire1000';
import {
  ALL_INTERNALIZED_BY_ID,
  ALL_INTERNALIZED_PILATES_EXERCISES,
  inferMovementCareTags,
  MOVEMENT_CARE_TAG_LABELS,
  resolveFullUnifiedExercisePool,
  SPECIALTY_DOMAIN_META,
  SPECIALTY_PILATES_EXERCISES,
  type SpecialtyDomainId,
} from '../data/completePilatesSpecialtyRepertoire';
import {
  getExerciseArtworkFrame,
  hasExerciseArtworkIdentityMismatch,
} from '../utils/exerciseArtworkCache';
import {
  AI_COACH_PRACTICE_STORAGE_KEY,
  analyzeRecordedMotionTimeline,
  buildExerciseAiCoachProfile,
  buildInstantSampleRecordedReport,
  buildNonMedicalCoachObservationNote,
  evaluateSimulatedKinematicFrame,
  LandmarkExcursionNormalizer,
  loadAiCoachPracticeLogs,
  RealTimeKinematicCoachSession,
  saveAiCoachPracticeLog,
  TEMPO_CADENCE_PRESETS,
} from '../utils/realtimeAiCoachEngine';
import {
  analyzeSequenceCompetitorTelemetry,
  buildAutoBalancedUnilateralSteps,
  buildSequenceSrtSubtitles,
  buildStudioPrintableCueSheetMarkdown,
  evaluateFiveAdvisorSequencePanel,
  findJointCareSwapsForSequence,
  generateFiveOrthogonalClassAngles,
} from '../utils/competitorIntelligenceSuite';
import {
  buildAutoSequenceBlueprint,
  buildGeminiLiveVoiceScript,
  buildGeminiNotebookLessonPackMarkdown,
  buildNanoBananaFlowStoryboardPacket,
  parseExternalAiSequenceJson,
} from '../utils/googleAiProSequenceArchitect';
import {
  SKILL_MASTERY_STORAGE_KEY,
  STUDIO_SPOT_STORAGE_KEY,
} from '../utils/competitorStudioOpsAndMastery';
import { initAllStudioTrackAdapters } from '../utils/registerAllStudioAdapters';
import { usePilatesStore } from '../store/usePilatesStore';
import { RealTimeAiCoachStudio } from '../components/RealTimeAiCoachStudio';
import { StudioStrategyAndAnalyticsPanel } from '../components/StudioStrategyAndAnalyticsPanel';
import { SpecialtyRepertoireExplorerModal } from '../components/SpecialtyRepertoireExplorerModal';
import { StudioInteractive3DViewport } from '../components/StudioInteractive3DViewport';
import { StudioSmartToolsRail } from '../components/StudioSmartToolsRail';
import { StudioCommandPalette } from '../components/StudioCommandPalette';
import { YouTubePreviewModal } from '../components/YouTubePreviewModal';
import { SequenceStudioWorkbench } from '../components/SequenceStudioWorkbench';
import { ExerciseAtlasView } from '../components/ExerciseAtlasView';
import { LiveStageView } from '../components/LiveStageView';
import { MemberBookingView } from '../components/MemberBookingView';
import { AtelierStudioOsWorkspace } from '../components/AtelierStudioOsWorkspace';
import { App } from '../App';
import {
  BENCHMARK_14_COMPETITORS,
  CURATED_50MIN_MASTER_PRESETS,
  FOUR_WEEK_PROP_CURRICULUM,
  INSTAGRAM_3D_REELS_CAPTIONS,
  SITUATIONAL_5MIN_CARE_CARDS,
  TRIAL_OBSERVATION_CHECKLIST,
  buildMasterPresetSequenceSteps,
  buildMonthlyPropCurriculumNoticeKo,
  buildPreExpiryRenewalKakaoMessage,
  computeRetentionRevenueDefense,
  deriveSpotPatchFromTrialObservations,
  exportMasterPresetJson,
} from '../data/studioFieldPlaybooksAndPresets';

const PROHIBITED_MEDICAL_REGEX =
  /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;

describe('Complete Internalized Pilates Repertoire (20 Competitor Domains · 3,000+ Unified Movements)', () => {
  it('preserves baseline 158 and 1,752 invariants while expanding across 20 global competitor domains to 3,000+ unified movements', () => {
    expect(INITIAL_EXERCISES.length).toBe(158);
    expect(WORLD_PILATES_EXERCISES.length).toBe(1752);
    expect(SPECIALTY_PILATES_EXERCISES.length).toBeGreaterThanOrEqual(1250);
    expect(ALL_INTERNALIZED_PILATES_EXERCISES.length).toBeGreaterThanOrEqual(3000);
    expect(ALL_INTERNALIZED_BY_ID.size).toBe(ALL_INTERNALIZED_PILATES_EXERCISES.length);

    const domainKeys = Object.keys(SPECIALTY_DOMAIN_META) as SpecialtyDomainId[];
    expect(domainKeys.length).toBe(20);
    for (const domain of domainKeys) {
      const domainExercises = SPECIALTY_PILATES_EXERCISES.filter(
        (ex) => ex.specialtyDomain === domain,
      );
      expect(domainExercises.length, `domain ${domain} count`).toBeGreaterThanOrEqual(20);
      expect(PROHIBITED_MEDICAL_REGEX.test(SPECIALTY_DOMAIN_META[domain].labelKo)).toBe(false);
      expect(PROHIBITED_MEDICAL_REGEX.test(SPECIALTY_DOMAIN_META[domain].subtitleKo)).toBe(false);
    }

    const resolvedPool = resolveFullUnifiedExercisePool(INITIAL_EXERCISES);
    expect(resolvedPool.length).toBe(ALL_INTERNALIZED_PILATES_EXERCISES.length);
  });

  it('maps 100% of all 3,000+ movements to canonical 3-phase 3D WebP frames and non-medical Korean metadata', () => {
    for (const ex of ALL_INTERNALIZED_PILATES_EXERCISES) {
      expect(
        hasExerciseArtworkIdentityMismatch(ex),
        `artwork identity mismatch for ${ex.id}`,
      ).toBe(false);
      expect(getExerciseArtworkFrame(ex, 'start')?.src, `missing start frame for ${ex.id}`).toMatch(
        /\.webp$/,
      );
      expect(
        getExerciseArtworkFrame(ex, 'middle')?.src,
        `missing middle frame for ${ex.id}`,
      ).toMatch(/\.webp$/);
      expect(getExerciseArtworkFrame(ex, 'end')?.src, `missing end frame for ${ex.id}`).toMatch(
        /\.webp$/,
      );

      const combinedText = [
        ex.nameKo,
        ex.breathPattern,
        ex.precautions,
        ex.layers.easy,
        ex.layers.standard,
        ex.layers.hard,
        ...ex.cues,
      ].join(' ');
      expect(
        PROHIBITED_MEDICAL_REGEX.test(combinedText),
        `prohibited medical term found in ${ex.id}: ${combinedText}`,
      ).toBe(false);
    }
  });

  it('infers care & population tags across prenatal, wrist-friendly, low-back-neutral, bone-safe, and sport movements', () => {
    const tagCoverage = new Set<string>();
    for (const ex of SPECIALTY_PILATES_EXERCISES) {
      const tags = inferMovementCareTags(ex);
      tags.forEach((tag) => {
        expect(MOVEMENT_CARE_TAG_LABELS[tag].length).toBeGreaterThan(1);
        tagCoverage.add(tag);
      });
    }
    expect(tagCoverage.has('wrist-friendly')).toBe(true);
    expect(tagCoverage.has('low-back-neutral')).toBe(true);
    expect(tagCoverage.has('prenatal-friendly')).toBe(true);
    expect(tagCoverage.has('bone-safe-neutral')).toBe(true);
    expect(tagCoverage.has('golf-rotation')).toBe(true);
  });
});

describe('Real-Time & Recorded Video AI Coach Engine', () => {
  beforeEach(() => {
    window.localStorage.removeItem(AI_COACH_PRACTICE_STORAGE_KEY);
  });

  it('builds non-medical coaching profiles and analyzes recorded motion timelines with fault-timestamp pins', () => {
    const sampleSet = [
      INITIAL_EXERCISES[0]!,
      SPECIALTY_PILATES_EXERCISES[0]!,
      SPECIALTY_PILATES_EXERCISES.find((ex) => ex.isUnilateral) ?? INITIAL_EXERCISES[5]!,
    ];
    for (const ex of sampleSet) {
      const profile = buildExerciseAiCoachProfile(ex);
      expect(profile.exerciseId).toBe(ex.id);
      expect(profile.checkpoints.length).toBeGreaterThanOrEqual(3);
      const voiceText = Object.values(profile.voiceScript).join(' ');
      expect(PROHIBITED_MEDICAL_REGEX.test(voiceText)).toBe(false);

      const recordedReport = buildInstantSampleRecordedReport(
        profile,
        TEMPO_CADENCE_PRESETS['slow-313'],
      );
      expect(recordedReport.detectedReps).toBeGreaterThanOrEqual(1);
      expect(recordedReport.pins.length).toBeGreaterThanOrEqual(1);
      expect(PROHIBITED_MEDICAL_REGEX.test(recordedReport.summaryKo)).toBe(false);
      expect(PROHIBITED_MEDICAL_REGEX.test(recordedReport.geminiReviewMarkdown)).toBe(false);

      const emptyFallback = analyzeRecordedMotionTimeline(
        profile,
        [],
        8,
        TEMPO_CADENCE_PRESETS['flow-212'],
      );
      expect(emptyFallback.pins.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('normalizes landmark excursion and counts reps, unilateral side switches, and rushed returns', () => {
    const normalizer = new LandmarkExcursionNormalizer();
    let lastExcursion = 0;
    for (let i = 0; i < 12; i += 1) {
      const shift = i * 0.03;
      lastExcursion = normalizer.pushLandmarks({
        coverageRatio: 0.25,
        head: { x: 0.5, y: 0.15 + shift, confidence: 0.92 },
        leftShoulder: { x: 0.4, y: 0.25 + shift, confidence: 0.92 },
        rightShoulder: { x: 0.6, y: 0.25 + shift, confidence: 0.92 },
        spineMid: { x: 0.5, y: 0.38 + shift, confidence: 0.92 },
        leftHip: { x: 0.43, y: 0.5 + shift, confidence: 0.92 },
        rightHip: { x: 0.57, y: 0.5 + shift, confidence: 0.92 },
        leftKnee: { x: 0.43, y: 0.72 + shift, confidence: 0.92 },
        rightKnee: { x: 0.57, y: 0.72 + shift, confidence: 0.92 },
      });
    }
    expect(lastExcursion).toBeGreaterThan(0.5);

    const unilateralEx =
      ALL_INTERNALIZED_PILATES_EXERCISES.find((ex) => ex.isUnilateral) ?? INITIAL_EXERCISES[0]!;
    const profile = buildExerciseAiCoachProfile({ ...unilateralEx, isUnilateral: true });
    const session = new RealTimeKinematicCoachSession(profile, {
      tempoId: 'flow-212',
      targetReps: 2,
      targetSets: 2,
    });

    session.stepFrame(0.1, 0);
    session.stepFrame(0.4, 500);
    session.stepFrame(0.88, 2200);
    session.stepFrame(0.55, 3100);
    const rep1 = session.stepFrame(0.12, 5300);
    expect(rep1.repJustCompleted).not.toBeNull();
    expect(rep1.snapshot.currentRep).toBe(1);
    expect(rep1.repJustCompleted?.tempoQuality).toBe('controlled');

    session.stepFrame(0.45, 5600);
    session.stepFrame(0.9, 6800);
    session.stepFrame(0.5, 6950);
    const rep2 = session.stepFrame(0.1, 7100);
    expect(rep2.repJustCompleted).not.toBeNull();
    expect(rep2.repJustCompleted?.tempoQuality).toBe('rushed');
    expect(rep2.sideSwitched).toBe(true);
    expect(rep2.snapshot.activeSide).toBe('right');

    const note = buildNonMedicalCoachObservationNote(profile, rep2.snapshot);
    expect(PROHIBITED_MEDICAL_REGEX.test(note)).toBe(false);

    const simFrame = evaluateSimulatedKinematicFrame(
      1.8,
      TEMPO_CADENCE_PRESETS['slow-313'],
      'shoulder-shrug',
    );
    expect(simFrame.excursion01).toBeGreaterThanOrEqual(0);
    expect(simFrame.excursion01).toBeLessThanOrEqual(1);
    expect(Math.abs(simFrame.shoulderTiltDeg)).toBeGreaterThan(2);

    saveAiCoachPracticeLog({
      exerciseId: profile.exerciseId,
      exerciseNameKo: unilateralEx.nameKo,
      apparatusKo: profile.apparatusKo,
      mode: 'recorded',
      completedReps: 4,
      completedSets: 1,
      avgFormScore: 93,
      avgSymmetryScore: 95,
      avgTempoScore: 94,
      recommendedLayer: 'standard',
      summaryNoteKo: note,
    });
    expect(loadAiCoachPracticeLogs().length).toBe(1);
  });
});

describe('Competitor Intelligence Suite & Google AI Pro Auto-Sequence Architect v2', () => {
  it('computes muscle balance, pairs unilateral steps, solves 5-stage auto sequences, and exports Gemini Pro packets', () => {
    const unilateralEx =
      ALL_INTERNALIZED_PILATES_EXERCISES.find((ex) => ex.isUnilateral) ?? INITIAL_EXERCISES[2]!;
    const steps: SequenceStep[] = [
      {
        stepId: 'st-1',
        order: 1,
        exerciseId: INITIAL_EXERCISES[0]!.id,
        blockCategory: INITIAL_EXERCISES[0]!.blockCategory,
        durationMin: 4,
        selectedLayer: 'standard',
      },
      {
        stepId: 'st-2',
        order: 2,
        exerciseId: unilateralEx.id,
        blockCategory: unilateralEx.blockCategory,
        durationMin: 3,
        selectedLayer: 'standard',
      },
      {
        stepId: 'st-3',
        order: 3,
        exerciseId: INITIAL_EXERCISES[4]!.id,
        blockCategory: INITIAL_EXERCISES[4]!.blockCategory,
        durationMin: 4,
        selectedLayer: 'standard',
      },
    ];

    const pool = resolveFullUnifiedExercisePool(INITIAL_EXERCISES);
    const telemetry = analyzeSequenceCompetitorTelemetry(steps, pool);
    expect(telemetry.muscleDistribution.length).toBe(6);
    expect(telemetry.flowRibbon.length).toBe(3);

    const paired = buildAutoBalancedUnilateralSteps(steps, pool);
    expect(paired.updatedCount).toBeGreaterThanOrEqual(1);
    expect(paired.nextSteps.length).toBe(steps.length);

    const wristSwaps = findJointCareSwapsForSequence(steps, pool, 'wrist-friendly');
    expect(Array.isArray(wristSwaps)).toBe(true);

    const angles = generateFiveOrthogonalClassAngles(
      '리포머 코어 플로우',
      'reformer',
      '1.5',
      telemetry,
    );
    expect(angles.length).toBe(5);
    for (const angle of angles) {
      expect(angle.titleKo.length).toBeGreaterThan(2);
      expect(PROHIBITED_MEDICAL_REGEX.test(angle.transformationSummaryKo)).toBe(false);
    }

    const panel = evaluateFiveAdvisorSequencePanel(50, '1.5', telemetry);
    expect(panel.advisors.length).toBe(5);
    expect(panel.approveCount + panel.cautionCount).toBe(5);
    expect(PROHIBITED_MEDICAL_REGEX.test(panel.synthesizedVerdictKo)).toBe(false);

    const srt = buildSequenceSrtSubtitles('리포머 코어 플로우', steps, pool);
    expect(srt).toContain('00:00:00,000 -->');

    const md = buildStudioPrintableCueSheetMarkdown(
      '리포머 코어 플로우',
      '코어 안정화 · 둔근 밸런스',
      50,
      steps,
      pool,
    );
    expect(md).toContain('# 리포머 코어 플로우');

    // Google AI Pro 5-stage Auto-Sequence Architect v2
    const blueprint = buildAutoSequenceBlueprint(
      {
        apparatus: 'reformer',
        level: '1.5',
        targetMinutes: 50,
        focusGoal: 'classical-order',
        careFilter: 'none',
      },
      pool,
    );
    expect(blueprint.stages.length).toBe(5);
    expect(blueprint.steps.length).toBeGreaterThanOrEqual(8);
    expect(blueprint.steps.reduce((acc, s) => acc + s.durationMin, 0)).toBe(50);
    expect(PROHIBITED_MEDICAL_REGEX.test(blueprint.titleKo + ' ' + blueprint.subtitleKo)).toBe(
      false,
    );

    const liveScript = buildGeminiLiveVoiceScript(blueprint.titleKo, blueprint.steps, pool);
    expect(liveScript).toContain('Gemini Live');
    expect(PROHIBITED_MEDICAL_REGEX.test(liveScript)).toBe(false);

    const notebookPack = buildGeminiNotebookLessonPackMarkdown(
      blueprint.titleKo,
      blueprint.subtitleKo,
      50,
      blueprint.steps,
      pool,
    );
    expect(notebookPack).toContain('Gemini Notebook');
    expect(PROHIBITED_MEDICAL_REGEX.test(notebookPack)).toBe(false);

    const flowBoard = buildNanoBananaFlowStoryboardPacket(blueprint.titleKo, blueprint.steps, pool);
    expect(flowBoard).toContain('Nano Banana 3');

    const imported = parseExternalAiSequenceJson(
      JSON.stringify([
        { nameKo: INITIAL_EXERCISES[0]!.nameKo, durationMin: 5 },
        { nameEn: 'The Hundred', durationMin: 5 },
      ]),
      pool,
    );
    expect(imported.success).toBe(true);
    expect(imported.steps?.length).toBe(2);
  });
});

describe('End-to-End UI Integration Across All Studio, 3D Unslop & Member Surfaces', () => {
  beforeEach(() => {
    initAllStudioTrackAdapters();
    usePilatesStore.setState({
      exercises: INITIAL_EXERCISES,
      activeTitle: '리포머 밸런스 50분',
      activeTargetMinutes: 50,
      activeApparatus: 'reformer',
      activeLevel: '1.5',
      activeSteps: [
        {
          stepId: 'ui-step-1',
          order: 1,
          exerciseId: INITIAL_EXERCISES[0]!.id,
          blockCategory: INITIAL_EXERCISES[0]!.blockCategory,
          durationMin: 5,
          selectedLayer: 'standard',
        },
        {
          stepId: 'ui-step-2',
          order: 2,
          exerciseId: INITIAL_EXERCISES[1]!.id,
          blockCategory: INITIAL_EXERCISES[1]!.blockCategory,
          durationMin: 5,
          selectedLayer: 'standard',
        },
      ],
    });
  });

  it('renders RealTimeAiCoachStudio across 3D, Camera, Recorded Video Slow-Mo, Breath Chime, and 2-Pass Skill Mastery', () => {
    window.localStorage.removeItem(SKILL_MASTERY_STORAGE_KEY);
    render(<RealTimeAiCoachStudio initialExercise={INITIAL_EXERCISES[0]} />);
    expect(screen.getByTestId('realtime-ai-coach-studio')).toBeTruthy();
    expect(screen.getByTestId('coach-kinetic-waveform-schematic')).toBeTruthy();
    expect(screen.getByTestId('coach-three-cut-filmstrip')).toBeTruthy();
    expect(screen.getByTestId('ai-coach-mastery-badge').textContent).toContain('0/2');

    fireEvent.click(screen.getByTestId('ai-coach-metronome-toggle'));
    expect(screen.getByTestId('ai-coach-metronome-toggle').getAttribute('aria-pressed')).toBe('true');

    // Switch to Recorded Video Analysis mode and click a timestamp pin & slow-mo speed
    fireEvent.click(screen.getByTestId('ai-coach-mode-recorded'));
    expect(screen.getByTestId('ai-coach-recorded-panel')).toBeTruthy();
    fireEvent.click(screen.getByTestId('ai-coach-recorded-speed-0.25'));
    fireEvent.click(screen.getByTestId('ai-coach-step-next'));
    const pinGroup = screen.getByTestId('ai-coach-recorded-pins');
    const pinButtons = within(pinGroup).getAllByRole('button');
    expect(pinButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(pinButtons[0]!);

    fireEvent.click(screen.getByTestId('ai-coach-open-exercise-picker'));
    expect(screen.getByTestId('ai-coach-exercise-picker')).toBeTruthy();
    fireEvent.change(screen.getByTestId('ai-coach-exercise-search-input'), {
      target: { value: '월 필라테스' },
    });

    fireEvent.click(screen.getByTestId('ai-coach-toggle-run'));
    fireEvent.click(screen.getByTestId('ai-coach-reset-btn'));
  });

  it('renders StudioStrategyAndAnalyticsPanel diagrams, Google AI Pro Auto-Sequencer, and Competitor Studio Ops Hub (Spot Memory, 2-Pass Mastery, 4-Apparatus Circuit, 10-Min Homework)', () => {
    window.localStorage.removeItem(STUDIO_SPOT_STORAGE_KEY);
    window.localStorage.removeItem(SKILL_MASTERY_STORAGE_KEY);
    render(<StudioStrategyAndAnalyticsPanel />);
    expect(screen.getByTestId('studio-strategy-analytics-panel')).toBeTruthy();
    expect(screen.getByTestId('studio-hex-radar-diagram')).toBeTruthy();
    expect(screen.getByTestId('studio-energy-wave-diagram')).toBeTruthy();

    fireEvent.click(screen.getByTestId('intel-tab-auto-sequence'));
    expect(screen.getByTestId('google-ai-pro-sequence-architect')).toBeTruthy();
    expect(screen.getByTestId('google-ai-pro-benefit-hub')).toBeTruthy();
    fireEvent.click(screen.getByTestId('apply-auto-sequence-btn'));
    expect(usePilatesStore.getState().activeSteps.length).toBeGreaterThanOrEqual(8);

    // Competitor Studio Ops Hub: Spot Machine Memory, 2-Pass Mastery, 4-Apparatus Circuit, Homework
    fireEvent.click(screen.getByTestId('intel-tab-studio-ops'));
    expect(screen.getByTestId('competitor-studio-ops-hub')).toBeTruthy();
    expect(screen.getByTestId('studio-spot-memory-section')).toBeTruthy();
    fireEvent.click(screen.getByTestId('add-studio-spot-btn'));
    fireEvent.click(screen.getByTestId('record-skill-pass-btn'));
    fireEvent.click(screen.getByTestId('record-skill-pass-btn'));
    expect(screen.getByTestId('aplomb-skill-mastery-section').textContent).toContain('마스터 완료');
    fireEvent.click(screen.getByTestId('apply-circuit-matrix-btn'));
    expect(usePilatesStore.getState().activeSteps.length).toBe(4);
    expect(screen.getByTestId('between-class-homework-section')).toBeTruthy();

    fireEvent.click(screen.getByTestId('intel-tab-remix'));
    expect(screen.getByTestId('intel-export-srt-btn')).toBeTruthy();
    expect(screen.getByTestId('intel-export-cuesheet-btn')).toBeTruthy();

    fireEvent.click(screen.getByTestId('intel-tab-advisors'));
    expect(screen.getByTestId('five-advisor-verdict-box')).toBeTruthy();
  });

  it('renders StudioInteractive3DViewport zero-texture matte-sculpt shader and motion-trail ribbon toggle', () => {
    render(<StudioInteractive3DViewport exercise={INITIAL_EXERCISES[0]!} />);
    const viewport = screen.getByTestId('studio-interactive-3d-viewport');
    expect(viewport.getAttribute('data-shader-mode')).toBe('studio-pbr');

    fireEvent.click(screen.getByTestId('studio-3d-matte-sculpt-toggle'));
    expect(viewport.getAttribute('data-shader-mode')).toBe('matte-sculpt');

    fireEvent.click(screen.getByTestId('studio-3d-motion-trail-toggle'));
    expect(viewport.getAttribute('data-motion-trail')).toBe('on');
  });

  it('renders SpecialtyRepertoireExplorerModal across all 20 specialty domains and care filters', () => {
    render(<SpecialtyRepertoireExplorerModal open onClose={() => {}} />);
    expect(screen.getByTestId('specialty-repertoire-explorer-modal')).toBeTruthy();
    fireEvent.click(screen.getByTestId('specialty-domain-chip-stott-basi-precision'));
    fireEvent.click(screen.getByTestId('specialty-domain-chip-wall-home-prop-sculpt'));
    fireEvent.click(screen.getByTestId('specialty-domain-chip-barre-athletic-circuit'));
    fireEvent.click(screen.getByTestId('specialty-domain-chip-senior-desk-daily-reset'));
    fireEvent.click(screen.getByTestId('specialty-care-chip-wrist-friendly'));
    expect(screen.queryAllByRole('article').length).toBe(0);
  });

  it('wires Real-Time AI Coach and Strategy Suite across SmartToolsRail, CommandPalette, PreviewModal, Workbench, Atlas, LiveStage, and MemberPortal', async () => {
    const rail = render(<StudioSmartToolsRail />);
    expect(screen.getByTestId('rail-btn-realtime-ai-coach')).toBeTruthy();
    expect(screen.getByTestId('rail-btn-strategy-intel')).toBeTruthy();
    rail.unmount();

    const palette = render(
      <StudioCommandPalette
        open
        onClose={() => {}}
        onNavigateTab={() => {}}
        onLoadSequence={() => {}}
        onSwitchPortalRole={() => {}}
        onInspectExercise3D={() => {}}
        onOpenNewIdea={() => {}}
        canStartLiveStage
      />,
    );
    const cmdInput = screen.getByTestId('studio-command-palette-input');
    fireEvent.change(cmdInput, { target: { value: '페드오풀' } });
    await waitFor(() => {
      expect(screen.getAllByText(/AI 코치/).length).toBeGreaterThan(0);
    });
    palette.unmount();

    const preview = render(
      <YouTubePreviewModal exercise={INITIAL_EXERCISES[0]!} onClose={() => {}} />,
    );
    expect(screen.getByTestId('detail-open-realtime-ai-coach-btn')).toBeTruthy();
    preview.unmount();

    const wb = render(
      <SequenceStudioWorkbench
        onOpenYouTubePreview={() => {}}
        onOpenClipper={() => {}}
        onOpenLogModal={() => {}}
        onOpenInventory={() => {}}
        onStartClass={() => {}}
      />,
    );
    expect(screen.getByTestId('workbench-repertoire-scope-row')).toBeTruthy();
    expect(screen.getByTestId('workbench-scope-all-2130').textContent).toContain(
      ALL_INTERNALIZED_PILATES_EXERCISES.length.toLocaleString('ko-KR'),
    );
    expect(screen.getByTestId('workbench-strategy-intel-drawer')).toBeTruthy();
    wb.unmount();

    const atlas = render(
      <ExerciseAtlasView onOpenYouTubePreview={() => {}} onOpenClipper={() => {}} />,
    );
    expect(screen.getByTestId('atlas-open-ai-coach-btn')).toBeTruthy();
    expect(screen.getByTestId('atlas-open-specialty-btn')).toBeTruthy();
    const quickHub = screen.getByTestId('atlas-quick-hub');
    expect(within(quickHub).getAllByRole('button').length).toBe(4);
    atlas.unmount();

    const stage = render(
      <Suspense fallback={null}>
        <LiveStageView onOpenLogModal={() => {}} />
      </Suspense>,
    );
    expect(screen.getByTestId('live-stage-ai-coach-toggle')).toBeTruthy();
    stage.unmount();

    const member = render(<MemberBookingView />);
    expect(screen.getByTestId('member-5min-situational-routines')).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByTestId('member-open-ai-coach-btn'));
    });
    await waitFor(() => {
      expect(screen.getByTestId('realtime-ai-coach-studio')).toBeTruthy();
    });
    member.unmount();
  });

  it('verifies all 7 master 50-min presets, 8-item observation checklist, renewal Kakao builder, 4-week prop curriculum, 4 situational 5-min routines, and 14 competitor benchmarks with zero prohibited medical terms', () => {
    const pool = resolveFullUnifiedExercisePool(INITIAL_EXERCISES);
    expect(CURATED_50MIN_MASTER_PRESETS.length).toBe(7);
    for (const preset of CURATED_50MIN_MASTER_PRESETS) {
      const built = buildMasterPresetSequenceSteps(preset, pool);
      expect(built.steps.length).toBe(preset.blocks.length);
      const sumMin = built.steps.reduce((acc, st) => acc + st.durationMin, 0);
      expect(sumMin).toBe(50);
      const exported = exportMasterPresetJson(preset, pool);
      expect(PROHIBITED_MEDICAL_REGEX.test(exported)).toBe(false);
    }

    expect(TRIAL_OBSERVATION_CHECKLIST.length).toBe(8);
    const derived = deriveSpotPatchFromTrialObservations(
      TRIAL_OBSERVATION_CHECKLIST.map((item) => item.id),
      '2번 리포머 체험 회원',
    );
    expect(PROHIBITED_MEDICAL_REGEX.test(derived.summaryRecipeKo)).toBe(false);

    const renewalMsg = buildPreExpiryRenewalKakaoMessage({
      memberCallNameKo: '이지은 회원님',
      remainingPassLabelKo: '만료 2주 전 (잔여 4회)',
      spotScheduleLabelKo: '2번 리포머 · 화/목 저녁 7시',
      masteredSkillNamesKo: ['풋워크 정렬', '헌드레드 코어 유지'],
      initialSetupMemoryKo: '헤드레스트 올림 및 손목 패드 받침',
      currentSetupProgressKo: '헤드레스트 자율 조절 및 3-1-3초 스프링 제어',
      nextFourWeekGoalKo: '스플릿 페달 체어 좌우 균형',
      tone: 'gentle-slot',
    });
    expect(renewalMsg.length).toBeGreaterThan(80);
    expect(PROHIBITED_MEDICAL_REGEX.test(renewalMsg)).toBe(false);

    expect(FOUR_WEEK_PROP_CURRICULUM.length).toBe(4);
    const monthlyNotice = buildMonthlyPropCurriculumNoticeKo('다음 달');
    expect(PROHIBITED_MEDICAL_REGEX.test(monthlyNotice)).toBe(false);

    expect(SITUATIONAL_5MIN_CARE_CARDS.length).toBe(4);
    for (const card of SITUATIONAL_5MIN_CARE_CARDS) {
      const msg = card.buildMessageKo('회원님');
      expect(PROHIBITED_MEDICAL_REGEX.test(msg)).toBe(false);
    }

    expect(INSTAGRAM_3D_REELS_CAPTIONS.length).toBe(3);
    for (const reel of INSTAGRAM_3D_REELS_CAPTIONS) {
      expect(PROHIBITED_MEDICAL_REGEX.test(reel.captionKo)).toBe(false);
    }

    expect(BENCHMARK_14_COMPETITORS.length).toBe(14);
    for (const comp of BENCHMARK_14_COMPETITORS) {
      expect(
        PROHIBITED_MEDICAL_REGEX.test(
          `${comp.nameKo} ${comp.coreStrengthKo} ${comp.internalizedModuleKo}`,
        ),
      ).toBe(false);
    }

    const defense = computeRetentionRevenueDefense(18, 48, 18);
    expect(defense.monthlyRecoveredManwon).toBeGreaterThan(0);
  });

  it('renders AtelierStudioOsWorkspace 4-flow Studio OS Hub and opens from App topbar switcher', async () => {
    window.localStorage.removeItem('pf_atelier_os_floor_v1');
    const os = render(<AtelierStudioOsWorkspace />);
    expect(screen.getByTestId('atelier-studio-os-workspace')).toBeTruthy();

    // Flow 1: Floor check-in, cancel auto-promote, mobile spot dock, and undo
    expect(screen.getByTestId('os-mobile-spot-dock')).toBeTruthy();
    fireEvent.click(screen.getByTestId('os-floor-spot-2'));
    fireEvent.click(screen.getByTestId('os-checkin-spot-btn'));
    fireEvent.click(screen.getByTestId('os-cancel-autopromote-btn'));
    expect(screen.getByTestId('os-undo-floor-btn')).toBeTruthy();
    fireEvent.click(screen.getByTestId('os-undo-floor-btn'));

    // Flow 2: 3D & 7 Master 50-Min Sequences + 4-week curriculum
    fireEvent.click(screen.getByTestId('os-tab-sequences'));
    fireEvent.change(screen.getByTestId('os-master-preset-select'), {
      target: { value: 'preset-golfer-spiral-50' },
    });
    fireEvent.click(screen.getByTestId('os-copy-preset-json-btn'));
    fireEvent.click(screen.getByTestId('os-copy-4week-notice-btn'));

    // Flow 3: Member Dossier — 5-min observation, renewal Kakao + share, 5-min care cards
    fireEvent.click(screen.getByTestId('os-tab-members'));
    fireEvent.click(screen.getByTestId('os-apply-obs-to-spot-btn'));
    fireEvent.click(screen.getByTestId('os-confirm-waiver-btn'));
    fireEvent.click(screen.getByTestId('os-memsub-renewal'));
    expect(screen.getByTestId('os-renewal-kakao-preview').textContent?.length).toBeGreaterThan(50);
    fireEvent.click(screen.getByTestId('os-share-renewal-kakao-btn'));
    fireEvent.click(screen.getByTestId('os-memsub-carecards'));
    fireEvent.click(screen.getByTestId(`os-copy-care-${SITUATIONAL_5MIN_CARE_CARDS[0]!.id}`));

    // Flow 4: Payroll & 14-competitor matrix
    fireEvent.click(screen.getByTestId('os-tab-insights'));
    expect(screen.getByText(/출석 연동 강사 급여/)).toBeTruthy();
    os.unmount();

    // App topbar & mobile 3-mode quick switcher integration
    const app = render(<App />);
    expect(screen.getByTestId('mobile-quick-mode-strip')).toBeTruthy();
    fireEvent.click(screen.getByTestId('mobile-mode-hub-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('atelier-studio-os-workspace')).toBeTruthy();
    });
    app.unmount();
  });
});
