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
  buildExerciseAiCoachProfile,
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
import { initAllStudioTrackAdapters } from '../utils/registerAllStudioAdapters';
import { usePilatesStore } from '../store/usePilatesStore';
import { RealTimeAiCoachStudio } from '../components/RealTimeAiCoachStudio';
import { StudioStrategyAndAnalyticsPanel } from '../components/StudioStrategyAndAnalyticsPanel';
import { SpecialtyRepertoireExplorerModal } from '../components/SpecialtyRepertoireExplorerModal';
import { StudioSmartToolsRail } from '../components/StudioSmartToolsRail';
import { StudioCommandPalette } from '../components/StudioCommandPalette';
import { YouTubePreviewModal } from '../components/YouTubePreviewModal';
import { SequenceStudioWorkbench } from '../components/SequenceStudioWorkbench';
import { ExerciseAtlasView } from '../components/ExerciseAtlasView';
import { LiveStageView } from '../components/LiveStageView';
import { MemberBookingView } from '../components/MemberBookingView';

const PROHIBITED_MEDICAL_REGEX =
  /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;

describe('Complete Internalized Pilates Repertoire (2,175 Unified Movements)', () => {
  it('preserves baseline 158 and 1,752 invariants while expanding to 2,175 unified movements across 9 specialty domains', () => {
    expect(INITIAL_EXERCISES.length).toBe(158);
    expect(WORLD_PILATES_EXERCISES.length).toBe(1752);
    expect(SPECIALTY_PILATES_EXERCISES.length).toBe(423);
    expect(ALL_INTERNALIZED_PILATES_EXERCISES.length).toBe(2175);
    expect(ALL_INTERNALIZED_BY_ID.size).toBe(2175);

    const domainKeys = Object.keys(SPECIALTY_DOMAIN_META) as SpecialtyDomainId[];
    expect(domainKeys.length).toBe(9);
    for (const domain of domainKeys) {
      const domainExercises = SPECIALTY_PILATES_EXERCISES.filter(
        (ex) => ex.specialtyDomain === domain,
      );
      expect(domainExercises.length).toBeGreaterThanOrEqual(20);
    }

    const resolvedPool = resolveFullUnifiedExercisePool(INITIAL_EXERCISES);
    expect(resolvedPool.length).toBe(2175);
  });

  it('maps 100% of all 2,175 movements to canonical 3-phase 3D WebP frames and non-medical Korean metadata', () => {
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

describe('Real-Time AI Movement, Tempo, Rep & Breath Coach Engine', () => {
  beforeEach(() => {
    window.localStorage.removeItem(AI_COACH_PRACTICE_STORAGE_KEY);
  });

  it('builds non-medical biomechanical coaching profiles for every apparatus and unilateral movement', () => {
    const sampleSet = [
      INITIAL_EXERCISES[0],
      SPECIALTY_PILATES_EXERCISES[0],
      SPECIALTY_PILATES_EXERCISES.find((ex) => ex.isUnilateral) ?? INITIAL_EXERCISES[5],
    ];
    for (const ex of sampleSet) {
      const profile = buildExerciseAiCoachProfile(ex);
      expect(profile.exerciseId).toBe(ex.id);
      expect(profile.checkpoints.length).toBeGreaterThanOrEqual(3);
      const voiceText = Object.values(profile.voiceScript).join(' ');
      expect(PROHIBITED_MEDICAL_REGEX.test(voiceText)).toBe(false);
    }
  });

  it('normalizes landmark excursion and counts reps, unilateral side switches, and rushed eccentric returns', () => {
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
    expect(lastExcursion).toBeGreaterThan(0.35);

    const unilateralEx =
      ALL_INTERNALIZED_PILATES_EXERCISES.find((ex) => ex.isUnilateral) ?? INITIAL_EXERCISES[0];
    const profile = buildExerciseAiCoachProfile({ ...unilateralEx, isUnilateral: true });
    const session = new RealTimeKinematicCoachSession(profile, {
      tempoId: 'flow-212',
      targetReps: 2,
      targetSets: 2,
    });

    // Rep 1 with controlled eccentric return
    session.stepFrame(0.1, 0);
    session.stepFrame(0.4, 500);
    session.stepFrame(0.88, 2200);
    session.stepFrame(0.55, 3100);
    const rep1 = session.stepFrame(0.12, 5300);
    expect(rep1.repJustCompleted).not.toBeNull();
    expect(rep1.snapshot.currentRep).toBe(1);
    expect(rep1.repJustCompleted?.tempoQuality).toBe('controlled');

    // Rep 2 with rushed eccentric return (0.3s snap back) -> triggers side switch on targetReps=2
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
      mode: 'simulator',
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

describe('Competitor Intelligence Suite (Telemetry, L/R Pairing, 5-Angle Remix, 5-Advisor Panel, SRT/CueSheet)', () => {
  it('computes muscle balance, pairs unilateral steps, generates 5 remix angles, evaluates 5 advisors, and exports SRT & Markdown', () => {
    const unilateralEx =
      ALL_INTERNALIZED_PILATES_EXERCISES.find((ex) => ex.isUnilateral) ?? INITIAL_EXERCISES[2];
    const steps: SequenceStep[] = [
      {
        stepId: 'st-1',
        order: 1,
        exerciseId: INITIAL_EXERCISES[0].id,
        blockCategory: INITIAL_EXERCISES[0].blockCategory,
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
        exerciseId: INITIAL_EXERCISES[4].id,
        blockCategory: INITIAL_EXERCISES[4].blockCategory,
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
    expect(panel.faultLineKo.length).toBeGreaterThan(5);
    expect(panel.decisionFlipThresholdKo.length).toBeGreaterThan(5);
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
  });
});

describe('End-to-End UI Integration Across All Studio & Member Surfaces', () => {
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
          exerciseId: INITIAL_EXERCISES[0].id,
          blockCategory: INITIAL_EXERCISES[0].blockCategory,
          durationMin: 5,
          selectedLayer: 'standard',
        },
        {
          stepId: 'ui-step-2',
          order: 2,
          exerciseId: INITIAL_EXERCISES[1].id,
          blockCategory: INITIAL_EXERCISES[1].blockCategory,
          durationMin: 5,
          selectedLayer: 'standard',
        },
      ],
    });
  });

  it('renders RealTimeAiCoachStudio in simulator and member modes with live controls', () => {
    render(<RealTimeAiCoachStudio initialExercise={INITIAL_EXERCISES[0]} />);
    expect(screen.getByTestId('realtime-ai-coach-studio')).toBeTruthy();
    expect(screen.getByTestId('ai-coach-active-exercise-name').textContent).toBe(
      INITIAL_EXERCISES[0].nameKo,
    );

    fireEvent.click(screen.getByTestId('ai-coach-open-exercise-picker'));
    expect(screen.getByTestId('ai-coach-exercise-picker')).toBeTruthy();
    fireEvent.change(screen.getByTestId('ai-coach-exercise-search-input'), {
      target: { value: '산전' },
    });

    fireEvent.click(screen.getByTestId('ai-coach-toggle-run'));
    fireEvent.click(screen.getByTestId('ai-coach-reset-btn'));
  });

  it('renders StudioStrategyAndAnalyticsPanel tabs (Telemetry, 5-Angle Remix, 5-Advisor Panel)', () => {
    render(<StudioStrategyAndAnalyticsPanel />);
    expect(screen.getByTestId('studio-strategy-analytics-panel')).toBeTruthy();

    fireEvent.click(screen.getByTestId('intel-tab-remix'));
    expect(screen.getByTestId('intel-export-srt-btn')).toBeTruthy();
    expect(screen.getByTestId('intel-export-cuesheet-btn')).toBeTruthy();

    fireEvent.click(screen.getByTestId('intel-tab-advisors'));
    expect(screen.getByTestId('five-advisor-verdict-box')).toBeTruthy();
  });

  it('renders SpecialtyRepertoireExplorerModal across 9 specialty domains and care filters', () => {
    render(<SpecialtyRepertoireExplorerModal open onClose={() => {}} />);
    expect(screen.getByTestId('specialty-repertoire-explorer-modal')).toBeTruthy();
    fireEvent.click(screen.getByTestId('specialty-domain-chip-prenatal-postnatal'));
    fireEvent.click(screen.getByTestId('specialty-care-chip-prenatal-friendly'));
    expect(screen.queryAllByRole('article').length).toBe(0);
  });

  it('wires Real-Time AI Coach and Strategy Suite across SmartToolsRail, CommandPalette, PreviewModal, Workbench, Atlas, LiveStage, and MemberPortal', async () => {
    // 1. StudioSmartToolsRail
    const rail = render(<StudioSmartToolsRail />);
    expect(screen.getByTestId('rail-btn-realtime-ai-coach')).toBeTruthy();
    expect(screen.getByTestId('rail-btn-strategy-intel')).toBeTruthy();
    rail.unmount();

    // 2. StudioCommandPalette (searches all 2,175 movements when query is typed)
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
    fireEvent.change(cmdInput, { target: { value: '산전' } });
    await waitFor(() => {
      expect(screen.getAllByText(/AI 코치/).length).toBeGreaterThan(0);
    });
    palette.unmount();

    // 3. YouTubePreviewModal
    const preview = render(
      <YouTubePreviewModal exercise={INITIAL_EXERCISES[0]} onClose={() => {}} />,
    );
    expect(screen.getByTestId('detail-open-realtime-ai-coach-btn')).toBeTruthy();
    preview.unmount();

    // 4. SequenceStudioWorkbench (2,175 scope chip + strategy drawer)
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
    expect(screen.getByTestId('workbench-scope-all-2130').textContent).toContain('2,175');
    expect(screen.getByTestId('workbench-strategy-intel-drawer')).toBeTruthy();
    wb.unmount();

    // 5. ExerciseAtlasView (preserves 4 quick-hub buttons while exposing AI Coach & +423 Specialty Explorer)
    const atlas = render(
      <ExerciseAtlasView onOpenYouTubePreview={() => {}} onOpenClipper={() => {}} />,
    );
    expect(screen.getByTestId('atlas-open-ai-coach-btn')).toBeTruthy();
    expect(screen.getByTestId('atlas-open-specialty-btn')).toBeTruthy();
    const quickHub = screen.getByTestId('atlas-quick-hub');
    expect(within(quickHub).getAllByRole('button').length).toBe(4);
    atlas.unmount();

    // 6. LiveStageView
    const stage = render(
      <Suspense fallback={null}>
        <LiveStageView onOpenLogModal={() => {}} />
      </Suspense>,
    );
    expect(screen.getByTestId('live-stage-ai-coach-toggle')).toBeTruthy();
    stage.unmount();

    // 7. MemberBookingView
    const member = render(<MemberBookingView />);
    await act(async () => {
      fireEvent.click(screen.getByTestId('member-open-ai-coach-btn'));
    });
    await waitFor(() => {
      expect(screen.getByTestId('realtime-ai-coach-studio')).toBeTruthy();
    });
    member.unmount();
  });
});
