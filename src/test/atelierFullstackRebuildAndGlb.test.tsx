import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PilatesExercise } from '../types/pilates';
import { parseApparatusDynamicGlb } from '../utils/apparatusDynamicGlbLoader';
import {
  ATELIER_HOLD_SNAP_ELAPSED_MS,
  ATELIER_MOTION_KEYFRAME_PRESETS,
  ATELIER_START_SNAP_ELAPSED_MS,
  buildAtelierSchematicOverlay,
  computeSpringStretchRatio,
  evaluateAtelierMotionPresetAtMs,
  inferDefaultMotionPresetForApparatus,
  matchExerciseToAtelierMotionProfile,
  normalizeSpringTextToToken,
} from '../utils/atelierSchematic3dOverlay';
import { buildGroupStationWorkbenchRecommendations } from '../utils/groupStationSetupRecommender';
import {
  CONSOLIDATED_SETTINGS_SECTIONS,
  PRIMARY_INSTRUCTOR_SURFACES,
  deduplicateSurfaceActions,
  resolveCanonicalSurfaceAction,
} from '../utils/studioSurfaceConsolidation';
import { clearQrSvgCache, encodeQrSvgCached } from '../utils/qrMatrixEncoder';
import { buildGroupSenderJoinUrl } from '../utils/groupWebRtcSender';
import { StudioQuickFlowBar } from '../components/StudioQuickFlowBar';
import { ApparatusLoadDiagramCard } from '../components/ApparatusLoadDiagramCard';
import { GroupStationWorkbenchSetupCard } from '../components/GroupStationWorkbenchSetupCard';
import { StudioFloorLiveTelemetryStrip } from '../components/StudioFloorLiveTelemetryStrip';
import {
  AtelierGlbApparatusViewport,
  type MinimalThreeRuntime,
} from '../components/AtelierGlbApparatusViewport';
import { YouTubePreviewModal } from '../components/YouTubePreviewModal';
import { RealTimeAiCoachStudio } from '../components/RealTimeAiCoachStudio';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';

const PROJECT_ROOT = path.resolve(__dirname, '../..');

describe('Atelier Full-Stack Rebuild, 4-Tab Consolidation & Blender GLB 3D Viewport', () => {
  it('parses exported public/models/atelier/pilates_atelier_apparatus_suite.glb cleanly across all 12 articulated nodes', () => {
    const glbPath = path.join(
      PROJECT_ROOT,
      'public/models/atelier/pilates_atelier_apparatus_suite.glb',
    );
    expect(fs.existsSync(glbPath)).toBe(true);
    const raw = fs.readFileSync(glbPath);
    const arrayBuffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
    const parsed = parseApparatusDynamicGlb(arrayBuffer);

    expect(parsed.nodeNames).toEqual(
      expect.arrayContaining([
        'reformer_frame',
        'reformer_springs',
        'reformer_carriage',
        'reformer_footbar',
        'cadillac_frame',
        'cadillac_ptb',
        'chair_frame',
        'chair_pedal',
        'barrel_ladder',
        'barrel_spine_corrector',
        'mat_studio',
        'mannequin_porcelain',
      ]),
    );
    expect(parsed.nodes.get('reformer_springs')?.triangleCount).toBeGreaterThan(2000);
    expect(parsed.nodes.get('cadillac_ptb')?.triangleCount).toBeGreaterThan(50);
    expect(parsed.nodes.get('barrel_ladder')?.triangleCount).toBeGreaterThan(300);
    expect(parsed.nodes.get('barrel_spine_corrector')?.triangleCount).toBeGreaterThan(300);
    expect(parsed.totalVertices).toBeGreaterThan(4000);
    expect(parsed.totalTriangles).toBeGreaterThan(4000);
  });

  it('evaluates C1-smooth 3-1-3s motion keyframes across all 6 apparatus presets and auto-matches catalog exercises & playback rates', () => {
    expect(ATELIER_MOTION_KEYFRAME_PRESETS.map((p) => p.id)).toEqual([
      'reformer-footwork',
      'cadillac-push-through',
      'chair-pike',
      'barrel-side-bend',
      'spine-corrector-swan',
      'mat-hundred-curl',
    ]);
    expect(inferDefaultMotionPresetForApparatus('reformer')).toBe('reformer-footwork');
    expect(inferDefaultMotionPresetForApparatus('cadillac')).toBe('cadillac-push-through');
    expect(inferDefaultMotionPresetForApparatus('chair')).toBe('chair-pike');
    expect(inferDefaultMotionPresetForApparatus('barrel')).toBe('barrel-side-bend');
    expect(inferDefaultMotionPresetForApparatus('spine-corrector')).toBe('spine-corrector-swan');
    expect(inferDefaultMotionPresetForApparatus('mat')).toBe('mat-hundred-curl');

    // Cadillac Push-Through Bar: -18 deg -> +36 deg (54 deg swing)
    const ptbStart = evaluateAtelierMotionPresetAtMs(
      'cadillac-push-through',
      ATELIER_START_SNAP_ELAPSED_MS,
    );
    const ptbPeak = evaluateAtelierMotionPresetAtMs(
      'cadillac-push-through',
      ATELIER_HOLD_SNAP_ELAPSED_MS,
    );
    expect(ptbStart.apparatus).toBe('cadillac');
    expect(ptbStart.ptbDeg).toBe(-18);
    expect(ptbPeak.phase).toBe('hold');
    expect(ptbPeak.ptbDeg).toBe(36);

    // Ladder Barrel Side Bend: 82 deg side-lying roll + -14 -> +18 deg lateral flexion
    const sideBendStart = evaluateAtelierMotionPresetAtMs('barrel-side-bend', 0);
    const sideBendPeak = evaluateAtelierMotionPresetAtMs('barrel-side-bend', 3500);
    expect(sideBendStart.apparatus).toBe('barrel');
    expect(sideBendStart.mannequinRollDeg).toBe(82);
    expect(sideBendStart.lateralBendDeg).toBe(-14);
    expect(sideBendPeak.lateralBendDeg).toBe(18);
    expect(sideBendPeak.mannequinPitchDeg).toBe(-18);

    // Mat Hundred Curl: grounded on mat (-0.32 -> -0.27m) + abdominal curl
    const matRest = evaluateAtelierMotionPresetAtMs('mat-hundred-curl', 0);
    const matHold = evaluateAtelierMotionPresetAtMs('mat-hundred-curl', 3500);
    expect(matRest.apparatus).toBe('mat');
    expect(matRest.mannequinOffsetZ).toBeCloseTo(-0.32, 2);
    expect(matHold.mannequinPitchDeg).toBeLessThan(-20);

    // Catalog auto-matching across apparatus, movement pattern, and playback speed (0.5x / 1x / 1.5x)
    const baseEx = INITIAL_EXERCISES[0]!;
    const slowArticulationCadillac: PilatesExercise = {
      ...baseEx,
      id: 'ex-cadillac-ptb-slow',
      nameKo: '캐딜락 푸시스루 바 척추 분절',
      nameEn: 'Cadillac Push-Through Articulation',
      apparatus: 'cadillac',
      springs: '1B',
      tempo: 'slow-precise',
      spinalPlanes: ['flexion'],
    };
    const cadMatch = matchExerciseToAtelierMotionProfile(slowArticulationCadillac);
    expect(cadMatch.apparatus).toBe('cadillac');
    expect(cadMatch.presetId).toBe('cadillac-push-through');
    expect(cadMatch.recommendedPlaybackRate).toBe(0.5);
    expect(cadMatch.springToken).toBe('1B');

    const dynamicHundredMat: PilatesExercise = {
      ...baseEx,
      id: 'ex-mat-hundred',
      nameKo: '매트 헌드레드 펌핑',
      nameEn: 'Mat Hundred Pumping',
      apparatus: 'mat',
      springs: 'Bodyweight',
      tempo: 'athletic-burn',
    };
    const matMatch = matchExerciseToAtelierMotionProfile(dynamicHundredMat);
    expect(matMatch.apparatus).toBe('mat');
    expect(matMatch.presetId).toBe('mat-hundred-curl');
    expect(matMatch.recommendedPlaybackRate).toBe(1.5);

    const spineCorrectorEx: PilatesExercise = {
      ...baseEx,
      id: 'ex-sc-swan',
      nameKo: '스파인 코렉터 스완',
      nameEn: 'Spine Corrector Swan',
      apparatus: 'barrel',
      requiredEquipment: ['spine-corrector'],
      level: '1.5',
      tempo: 'moderate-flow',
      spinalPlanes: ['extension'],
    };
    const scMatch = matchExerciseToAtelierMotionProfile(spineCorrectorEx);
    expect(scMatch.apparatus).toBe('spine-corrector');
    expect(scMatch.presetId).toBe('spine-corrector-swan');
    expect(scMatch.recommendedPlaybackRate).toBe(1);
  });

  it('renders AtelierGlbApparatusViewport with 6 presets, 0.5x slow toggle, Hold/Start phase snap, catalog speed auto-match, and Three.js bridge', () => {
    const glbPath = path.join(
      PROJECT_ROOT,
      'public/models/atelier/pilates_atelier_apparatus_suite.glb',
    );
    const raw = fs.readFileSync(glbPath);
    const parsedGlb = parseApparatusDynamicGlb(
      raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
    );
    const baseEx: PilatesExercise = {
      ...INITIAL_EXERCISES[0]!,
      id: 'ex-reformer-footwork-std',
      nameKo: '리포머 클래식 풋워크 패러렐',
      nameEn: 'Reformer Classic Footwork Parallel',
      apparatus: 'reformer',
      blockCategory: 'footwork',
      tempo: 'moderate-flow',
      springs: '2R 1B',
    };
    const slowBarrelExercise: PilatesExercise = {
      ...baseEx,
      id: 'ex-ladder-side-bend-slow',
      nameKo: '래더 바렐 사이드 벤드 저속 분절',
      nameEn: 'Ladder Barrel Side Bend Slow',
      apparatus: 'barrel',
      bodyPosition: 'side-lying',
      spinalPlanes: ['lateral'],
      tempo: 'slow-precise',
      springs: 'Bodyweight',
    };

    expect(computeSpringStretchRatio(0)).toBeCloseTo(1.0, 3);
    expect(computeSpringStretchRatio(0.42)).toBeGreaterThan(1.75);

    const renderSpy = vi.fn();
    class FakeScene {
      add(): void {}
    }
    class FakeGroup {
      rotation = { x: 0, y: 0, z: 0 };
      add(): void {}
    }
    class FakeCamera {
      position = { set(): void {} };
      aspect = 1;
      lookAt(): void {}
      updateProjectionMatrix(): void {}
    }
    class FakeDirLight {
      position = { set(): void {} };
    }
    class FakeAmbientLight {}
    class FakeBufferGeometry {
      setAttribute(): void {}
      setIndex(): void {}
      dispose(): void {}
    }
    class FakeFloat32Attr {}
    class FakeMat {
      dispose(): void {}
    }
    class FakeMesh {}
    class FakeRenderer {
      setSize(): void {}
      render = renderSpy;
      dispose(): void {}
    }

    const fakeThree: MinimalThreeRuntime = {
      Scene: FakeScene,
      Group: FakeGroup,
      PerspectiveCamera: FakeCamera,
      DirectionalLight: FakeDirLight,
      AmbientLight: FakeAmbientLight,
      BufferGeometry: FakeBufferGeometry,
      Float32BufferAttribute: FakeFloat32Attr as unknown as MinimalThreeRuntime['Float32BufferAttribute'],
      MeshStandardMaterial: FakeMat as unknown as MinimalThreeRuntime['MeshStandardMaterial'],
      Mesh: FakeMesh as unknown as MinimalThreeRuntime['Mesh'],
      WebGLRenderer: FakeRenderer as unknown as MinimalThreeRuntime['WebGLRenderer'],
    };

    const { rerender } = render(
      <AtelierGlbApparatusViewport
        exercise={baseEx}
        customGlbAsset={parsedGlb}
        threeRuntime={fakeThree}
        dataTestId="test-glb-viewport"
      />,
    );

    expect(screen.getByTestId('test-glb-viewport-backend-badge')).toHaveTextContent(
      'Three.js GLB WebGL',
    );
    expect(screen.getByTestId('test-glb-viewport-auto-match-badge')).toHaveTextContent('자동 매칭');
    expect(renderSpy).toHaveBeenCalled();

    const canvas = screen.getByTestId('test-glb-viewport-canvas');
    expect(canvas).toHaveAttribute('data-autoplay', 'paused');
    expect(canvas).toHaveAttribute('data-playback-rate', '1');

    // 1. Toggle 0.5x slow observation speed ON, back to 1.0x, then 1.5x, then 0.5x
    fireEvent.click(screen.getByTestId('test-glb-viewport-slow-05x-toggle'));
    expect(canvas).toHaveAttribute('data-playback-rate', '0.5');
    expect(screen.getByTestId('test-glb-viewport-hud-readout')).toHaveTextContent('배속 0.5x');

    fireEvent.click(screen.getByTestId('test-glb-viewport-slow-05x-toggle'));
    expect(canvas).toHaveAttribute('data-playback-rate', '1');

    fireEvent.click(screen.getByTestId('test-glb-viewport-speed-1.5x'));
    expect(canvas).toHaveAttribute('data-playback-rate', '1.5');

    fireEvent.click(screen.getByTestId('test-glb-viewport-slow-05x-toggle'));
    expect(canvas).toHaveAttribute('data-playback-rate', '0.5');

    // 2. Switch to Cadillac Push-Through Bar & snap directly to Peak Hold (3,500 ms -> +36.0 deg!)
    fireEvent.click(
      screen.getByTestId('test-glb-viewport-motion-preset-cadillac-push-through'),
    );
    expect(canvas).toHaveAttribute('data-autoplay', 'playing');
    expect(canvas).toHaveAttribute('data-apparatus', 'cadillac');
    expect(Number(canvas.getAttribute('data-ptb-deg'))).toBeCloseTo(9.0, 1);

    fireEvent.click(screen.getByTestId('test-glb-viewport-snap-hold-btn'));
    expect(canvas).toHaveAttribute('data-autoplay', 'paused');
    expect(canvas).toHaveAttribute('data-snapped-target', 'hold');
    expect(canvas).toHaveAttribute('data-motion-phase', 'hold');
    expect(Number(canvas.getAttribute('data-ptb-deg'))).toBeCloseTo(36.0, 1);
    expect(screen.getByTestId('test-glb-viewport-keyframe-cue-banner')).toHaveTextContent(
      '정점 유지(Hold) 고정',
    );

    // 3. Snap to Start Alignment (0 ms -> -18.0 deg!)
    fireEvent.click(screen.getByTestId('test-glb-viewport-snap-start-btn'));
    expect(canvas).toHaveAttribute('data-snapped-target', 'start');
    expect(Number(canvas.getAttribute('data-ptb-deg'))).toBeCloseTo(-18.0, 1);

    // 4. Switch to Chair Pike & snap to Peak Hold (-20.0 deg lifted pedal!)
    fireEvent.click(screen.getByTestId('test-glb-viewport-motion-preset-chair-pike'));
    fireEvent.click(screen.getByTestId('test-glb-viewport-snap-hold-btn'));
    expect(canvas).toHaveAttribute('data-apparatus', 'chair');
    expect(Number(canvas.getAttribute('data-pedal-deg'))).toBeCloseTo(-20.0, 1);

    // 5. Rerendering with a slow-precise Ladder Barrel Side Bend exercise auto-matches preset + 0.5x speed!
    rerender(
      <AtelierGlbApparatusViewport
        exercise={slowBarrelExercise}
        customGlbAsset={parsedGlb}
        threeRuntime={fakeThree}
        dataTestId="test-glb-viewport"
      />,
    );
    expect(canvas).toHaveAttribute('data-apparatus', 'barrel');
    expect(canvas).toHaveAttribute('data-motion-preset', 'barrel-side-bend');
    expect(canvas).toHaveAttribute('data-playback-rate', '0.5');
    expect(screen.getByTestId('test-glb-viewport-auto-match-badge')).toHaveTextContent(
      '래더 바렐 사이드 벤드',
    );
    expect(screen.getByTestId('test-glb-viewport-auto-match-badge')).toHaveTextContent(
      '0.5x 슬로우 정밀 관찰',
    );
  });

  it('wires AtelierGlbApparatusViewport with 6 presets, 0.5x slow toggle, Hold snap, and Coach tempo sync into Movement Detail Card and RealTimeAiCoachStudio', () => {
    const ex = INITIAL_EXERCISES[0]!;
    const { unmount } = render(
      <YouTubePreviewModal exercise={ex} onClose={() => {}} />,
    );
    expect(screen.getByTestId('movement-card-atelier-glb-viewport')).toBeInTheDocument();
    expect(
      screen.getByTestId('movement-card-atelier-glb-viewport-slow-05x-toggle'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('movement-card-atelier-glb-viewport-snap-hold-btn'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId(
        'movement-card-atelier-glb-viewport-motion-preset-mat-hundred-curl',
      ),
    ).toBeInTheDocument();
    unmount();

    render(<RealTimeAiCoachStudio initialExercise={ex} />);
    fireEvent.click(screen.getByTestId('ai-coach-atelier-glb-toggle'));
    expect(screen.getByTestId('ai-coach-atelier-glb-viewport')).toBeInTheDocument();
    expect(
      screen.getByTestId('ai-coach-atelier-glb-viewport-snap-hold-btn'),
    ).toBeInTheDocument();
  });

  it('memoizes QR SVG generation via 32-slot LRU cache and produces identical SVG paths', () => {
    clearQrSvgCache();
    const joinPayload = buildGroupSenderJoinUrl({
      stationId: 'station-2',
      roomCode: 'ATELIER-2',
    });
    const first = encodeQrSvgCached(joinPayload, 3);
    const second = encodeQrSvgCached(joinPayload, 3);
    expect(second).toBe(first);
    expect(second.pathD.length).toBeGreaterThan(64);
  });

  it('consolidates studio surfaces into 4 canonical tabs and deduplicates actions cleanly', () => {
    expect(PRIMARY_INSTRUCTOR_SURFACES).toHaveLength(4);
    expect(CONSOLIDATED_SETTINGS_SECTIONS).toHaveLength(4);
    expect(resolveCanonicalSurfaceAction('topbar-role-hub').targetSurface).toBe('hub');
    expect(resolveCanonicalSurfaceAction('sidebar-movement-library').targetSurface).toBe('studio');

    const deduped = deduplicateSurfaceActions([
      { id: 'a1', label: '운영 허브', trigger: 'nav-hub', isPrimaryCta: true },
      { id: 'a2', label: '상단 허브', trigger: 'topbar-role-hub' },
      { id: 'a3', label: '회원 예약', trigger: 'nav-member' },
    ]);
    expect(deduped).toHaveLength(2);
    expect(deduped[0]?.isPrimaryCta).toBe(true);
  });

  it('renders StudioQuickFlowBar, ApparatusLoadDiagramCard, GroupStationWorkbenchSetupCard, and StudioFloorLiveTelemetryStrip', () => {
    const onStart = vi.fn();
    const onApplyLayer = vi.fn();

    const schematic = buildAtelierSchematicOverlay({
      carriageTravelMeters: 0.4,
      springToken: normalizeSpringTextToToken('2R 1B'),
    });
    expect(schematic.springLoadPercent).toBe(88);

    const rec = buildGroupStationWorkbenchRecommendations([]);
    expect(rec.stations).toHaveLength(4);

    render(
      <div>
        <StudioQuickFlowBar
          sequenceTitle="오전 리포머 중심 정렬 50분"
          activeStepCount={8}
          plannedMinutes={50}
          targetMinutes={50}
          springSwitchCount={2}
          canStartLiveStage
          onStartLiveStage={onStart}
        />
        <ApparatusLoadDiagramCard
          exerciseTitleKo="풋워크 패러렐"
          rawSprings="2R 1B"
          carriageTravelMeters={0.4}
        />
        <GroupStationWorkbenchSetupCard
          customReports={[]}
          onApplyRecommendedLayerToActiveSteps={onApplyLayer}
        />
        <StudioFloorLiveTelemetryStrip roomCode="ATELIER-LIVE" />
      </div>,
    );

    fireEvent.click(screen.getByTestId('quick-flow-start-stage-btn'));
    expect(onStart).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('group-station-apply-steps-btn'));
    expect(onApplyLayer).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('floor-telemetry-qr-btn-station-1'));
    expect(screen.getByTestId('floor-telemetry-qr-svg')).toBeInTheDocument();
  });
});
