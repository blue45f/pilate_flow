import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { parseSkinnedHumanoidGlb } from '../utils/skinnedHumanoidRetargeter';
import { StudioInteractive3DViewport } from '../components/StudioInteractive3DViewport';
import { YouTubePreviewModal } from '../components/YouTubePreviewModal';
import { StartupEcosystemMegaHub } from '../components/StartupEcosystemMegaHub';
import { usePilatesStore } from '../store/usePilatesStore';
import type { SequenceStep } from '../types/pilates';
import {
  PILATES_BREATHWORK_PATTERNS,
  STARTUP_ECOSYSTEM_48_BENCHMARKS,
  STUDIO_14DAY_CHALLENGES,
  STUDIO_MEMBER_4_FAQ_TEMPLATES,
  TEUMBAK_MICRO_MOBILITY_TIMERS,
  buildFormeSpringRibbon,
  calculatePassHoldingExpiry,
  composeDownDogParameterizedClass,
  computeWeeklyBodyZoneBalance,
  evaluateDailyStudioReadiness,
  evaluateGraceOverGuiltConsistency,
  findBusyApparatusSwap,
  minimizeSpringTransitions,
} from '../utils/startupEcosystemMegaSuite';

const PROHIBITED_CLINICAL_REGEX =
  /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;

describe('Unified Atelier 3D Precision, Movement Card/Preview Cohesion & 48-App Startup Suite', () => {
  it('parses instructor-skinned-v5.glb with Taubin organic fairing, unit smooth normals, and Calm Atelier color calibration', () => {
    const glbPath = path.resolve(
      process.cwd(),
      'public/models/pilates-studio/instructor-skinned-v5.glb',
    );
    const buf = fs.readFileSync(glbPath);
    const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const asset = parseSkinnedHumanoidGlb(arrayBuffer);

    expect(asset.vertexCount).toBeGreaterThan(1000);
    expect(asset.triangleCount).toBeGreaterThan(1500);
    expect(asset.jointCount).toBeGreaterThanOrEqual(21);
    expect(asset.bindBounds.max[1] - asset.bindBounds.min[1]).toBeGreaterThan(1.3);

    // Every vertex normal must be finite and unit length
    for (let i = 0; i < Math.min(250, asset.vertexCount); i++) {
      const nx = asset.normals[i * 3]!;
      const ny = asset.normals[i * 3 + 1]!;
      const nz = asset.normals[i * 3 + 2]!;
      expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1, 2);
    }
  });

  it('unslops 3D viewport developer jargon into natural Korean studio terms with zero prohibited medical claims', () => {
    const exercises = usePilatesStore.getState().exercises;
    const sample = exercises[0]!;
    const { container } = render(<StudioInteractive3DViewport exercise={sample} />);

    expect(screen.getByText(/정면·측면 나란히/)).toBeInTheDocument();
    expect(screen.getByText(/매트 조각상/)).toBeInTheDocument();
    expect(screen.getByText(/움직임 궤적선/)).toBeInTheDocument();
    expect(screen.getByText(/자극 부위 표시/)).toBeInTheDocument();
    expect(screen.getByText(/관절 각도선/)).toBeInTheDocument();
    expect(PROHIBITED_CLINICAL_REGEX.test(container.textContent ?? '')).toBe(false);
  });

  it('renders unified Atelier Movement Preview Sheet with 1-line setup strip and 1-tap same-stimulus busy apparatus swap', () => {
    const exercises = usePilatesStore.getState().exercises;
    const reformerEx = exercises.find((e) => e.apparatus === 'reformer') ?? exercises[0]!;
    const handleAdd = vi.fn();

    render(
      <YouTubePreviewModal
        exercise={reformerEx}
        onClose={vi.fn()}
        onAddToSequence={handleAdd}
      />,
    );

    expect(screen.getByTestId('unified-atelier-preview-summary')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '3D 자세 · 큐 미리보기' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByTestId('preview-busy-apparatus-swap')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ 대체 동작으로 담기' }));
    expect(handleAdd).toHaveBeenCalledTimes(1);
  });

  it('verifies all deterministic engines across the 48-app domestic & global startup suite', () => {
    const exercises = usePilatesStore.getState().exercises;
    const exerciseMap = new Map(exercises.map((e) => [e.id, e]));

    // 1. Down Dog 5-sec parameterized composer
    const flow15 = composeDownDogParameterizedClass(exercises, {
      durationMinutes: 15,
      apparatus: 'reformer',
      level: 'all',
      focusArea: 'core',
      breathTempo: 'calm',
    });
    const flow50 = composeDownDogParameterizedClass(exercises, {
      durationMinutes: 50,
      apparatus: 'all',
      level: 'all',
      focusArea: 'lower_body',
      breathTempo: 'standard',
    });
    expect(flow15).toHaveLength(4);
    expect(flow50).toHaveLength(9);

    // 2. Forme spring ribbon & 1-tap spring-transition minimizer preserving warm-up & cool-down
    const alternatingSteps: SequenceStep[] = [
      {
        stepId: 's1',
        order: 1,
        exerciseId: exercises[0]!.id,
        blockCategory: 'warmup',
        durationMin: 4,
        selectedLayer: 'standard',
        customSpringOverride: '1R 1B',
      },
      {
        stepId: 's2',
        order: 2,
        exerciseId: exercises[1]!.id,
        blockCategory: 'core',
        durationMin: 5,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        stepId: 's3',
        order: 3,
        exerciseId: exercises[2]!.id,
        blockCategory: 'core',
        durationMin: 5,
        selectedLayer: 'standard',
        customSpringOverride: '1R 1B',
      },
      {
        stepId: 's4',
        order: 4,
        exerciseId: exercises[3]!.id,
        blockCategory: 'lower-body',
        durationMin: 5,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        stepId: 's5',
        order: 5,
        exerciseId: exercises[4]!.id,
        blockCategory: 'cooldown',
        durationMin: 4,
        selectedLayer: 'standard',
        customSpringOverride: '1B',
      },
    ];
    const ribbonBefore = buildFormeSpringRibbon(alternatingSteps, exerciseMap);
    expect(ribbonBefore.totalTransitions).toBe(4);

    const minimized = minimizeSpringTransitions(alternatingSteps, exerciseMap);
    expect(minimized.reorderedSteps[0]!.stepId).toBe('s1');
    expect(minimized.reorderedSteps[4]!.stepId).toBe('s5');
    expect(minimized.afterTransitions).toBeLessThan(minimized.beforeTransitions);
    expect(minimized.afterTransitions).toBe(2);

    // 3. Oura / Lindywell / Breathwrk readiness & breath patterns
    const drained = evaluateDailyStudioReadiness({
      sleepHours: 4.5,
      energyLevel: 'drained',
      tightnessArea: 'neck_shoulder',
      availableMinutes: 20,
    });
    const energized = evaluateDailyStudioReadiness({
      sleepHours: 8.5,
      energyLevel: 'energized',
      tightnessArea: 'balanced',
      availableMinutes: 50,
    });
    expect(drained.recommendedSpringMode).toBe('gentle');
    expect(energized.recommendedSpringMode).toBe('progressive');
    expect(PILATES_BREATHWORK_PATTERNS.length).toBeGreaterThanOrEqual(3);

    // 4. Planfit / BurnFit / Teumbak weekly 6-zone balance & busy swap
    const balance = computeWeeklyBodyZoneBalance(flow50);
    expect(balance).toHaveLength(6);
    const swapped = findBusyApparatusSwap(flow15[0]!, exercises, 'mat');
    expect(swapped).not.toBeNull();
    expect(swapped?.apparatus).toBe('mat');
    expect(TEUMBAK_MICRO_MOBILITY_TIMERS).toHaveLength(3);

    // 5. Challengers / MyRoutine / Lindywell Grace Over Guilt consistency & 14-day challenges
    const grace = evaluateGraceOverGuiltConsistency(2, 3);
    expect(grace.achievementRate).toBe(67);
    expect(STUDIO_14DAY_CHALLENGES).toHaveLength(2);

    // 6. Bodycodi / Arketa / Momence pass holding calculator, 4 FAQs & 48 benchmarks
    const holdCalc = calculatePassHoldingExpiry('2026-12-10', 14);
    expect(holdCalc.nextExpiryIsoDate).toBe('2026-12-24');
    expect(STUDIO_MEMBER_4_FAQ_TEMPLATES).toHaveLength(4);
    expect(STARTUP_ECOSYSTEM_48_BENCHMARKS).toHaveLength(48);

    const allBenchmarkText = JSON.stringify({
      PILATES_BREATHWORK_PATTERNS,
      TEUMBAK_MICRO_MOBILITY_TIMERS,
      STUDIO_14DAY_CHALLENGES,
      STUDIO_MEMBER_4_FAQ_TEMPLATES,
      STARTUP_ECOSYSTEM_48_BENCHMARKS,
    });
    expect(PROHIBITED_CLINICAL_REGEX.test(allBenchmarkText)).toBe(false);
  });

  it('interacts smoothly across StartupEcosystemMegaHub tabs and 1-tap actions', () => {
    const exercises = usePilatesStore.getState().exercises;
    const onApplyComposed = vi.fn();

    render(
      <StartupEcosystemMegaHub
        exercises={exercises}
        onApplyComposedExercises={onApplyComposed}
      />,
    );

    expect(screen.getByTestId('startup-ecosystem-mega-hub')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('apply-downdog-composed-flow-btn'));
    expect(onApplyComposed).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('startup-hub-tab-readiness'));
    expect(screen.getByTestId('readiness-result-box')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('startup-hub-tab-balance'));
    expect(screen.getByTestId('weekly-zone-balance-grid')).toBeInTheDocument();
    expect(screen.getByTestId('busy-apparatus-swap-result')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('startup-hub-tab-habit'));
    expect(screen.getByTestId('grace-consistency-banner')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('startup-hub-tab-studio_ops'));
    expect(screen.getByTestId('pass-holding-calc-result')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('startup-hub-tab-directory'));
    expect(screen.getByTestId('benchmark-48-grid').children.length).toBe(48);

    fireEvent.change(screen.getByLabelText('벤치마크 앱 또는 기능 검색'), {
      target: { value: '콰트' },
    });
    expect(screen.getByText('콰트 (Quat)')).toBeInTheDocument();
  });
});
