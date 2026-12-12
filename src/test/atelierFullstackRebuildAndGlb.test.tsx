import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { parseApparatusDynamicGlb } from '../utils/apparatusDynamicGlbLoader';
import {
  ATELIER_MOTION_KEYFRAME_PRESETS,
  buildAtelierSchematicOverlay,
  computeSpringStretchRatio,
  evaluateAtelierMotionPresetAtMs,
  inferDefaultMotionPresetForApparatus,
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
  it('parses exported public/models/atelier/pilates_atelier_apparatus_suite.glb cleanly including reformer_springs and barrel_spine_corrector', () => {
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
    expect(parsed.nodes.get('barrel_spine_corrector')?.triangleCount).toBeGreaterThan(300);
    expect(parsed.totalVertices).toBeGreaterThan(4000);
    expect(parsed.totalTriangles).toBeGreaterThan(4000);
  });

  it('evaluates C1-smooth 3-1-3s motion keyframes across Reformer Footwork, Spine Corrector Swan, and Chair Pike', () => {
    expect(ATELIER_MOTION_KEYFRAME_PRESETS.map((p) => p.id)).toEqual([
      'reformer-footwork',
      'spine-corrector-swan',
      'chair-pike',
    ]);
    expect(inferDefaultMotionPresetForApparatus('reformer')).toBe('reformer-footwork');
    expect(inferDefaultMotionPresetForApparatus('spine-corrector')).toBe('spine-corrector-swan');
    expect(inferDefaultMotionPresetForApparatus('chair')).toBe('chair-pike');

    const fwStart = evaluateAtelierMotionPresetAtMs('reformer-footwork', 0);
    const fwMidExtend = evaluateAtelierMotionPresetAtMs('reformer-footwork', 1500);
    const fwHold = evaluateAtelierMotionPresetAtMs('reformer-footwork', 3500);
    const fwMidReturn = evaluateAtelierMotionPresetAtMs('reformer-footwork', 5500);
    const fwWrap = evaluateAtelierMotionPresetAtMs('reformer-footwork', 7000);

    expect(fwStart.phase).toBe('extend');
    expect(fwStart.envelope01).toBe(0);
    expect(fwMidExtend.phase).toBe('extend');
    expect(fwMidExtend.envelope01).toBeCloseTo(0.5, 3);
    expect(fwHold.phase).toBe('hold');
    expect(fwHold.envelope01).toBe(1);
    expect(fwHold.travelCm).toBe(48);
    expect(fwMidReturn.phase).toBe('return');
    expect(fwMidReturn.envelope01).toBeCloseTo(0.5, 3);
    expect(fwWrap.envelope01).toBe(0);

    const swanRest = evaluateAtelierMotionPresetAtMs('spine-corrector-swan', 0);
    const swanPeak = evaluateAtelierMotionPresetAtMs('spine-corrector-swan', 3400);
    expect(swanRest.apparatus).toBe('spine-corrector');
    expect(swanRest.mannequinPitchDeg).toBe(8);
    expect(swanPeak.mannequinPitchDeg).toBe(-22);

    const pikeStart = evaluateAtelierMotionPresetAtMs('chair-pike', 0);
    const pikePeak = evaluateAtelierMotionPresetAtMs('chair-pike', 3200);
    expect(pikeStart.apparatus).toBe('chair');
    expect(pikeStart.pedalDeg).toBe(18);
    expect(pikePeak.pedalDeg).toBe(-20);
    expect(pikePeak.mannequinOffsetZ).toBeGreaterThan(pikeStart.mannequinOffsetZ);
  });

  it('renders AtelierGlbApparatusViewport with real GLB asset, helical spring coil stretch, 3-preset keyframe auto-play toggle, and Three.js WebGL bridge', () => {
    const glbPath = path.join(
      PROJECT_ROOT,
      'public/models/atelier/pilates_atelier_apparatus_suite.glb',
    );
    const raw = fs.readFileSync(glbPath);
    const parsedGlb = parseApparatusDynamicGlb(
      raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
    );
    const sampleExercise = INITIAL_EXERCISES[0]!;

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

    render(
      <AtelierGlbApparatusViewport
        exercise={sampleExercise}
        customGlbAsset={parsedGlb}
        threeRuntime={fakeThree}
        dataTestId="test-glb-viewport"
      />,
    );

    expect(screen.getByTestId('test-glb-viewport-backend-badge')).toHaveTextContent(
      'Three.js GLB WebGL',
    );
    expect(renderSpy).toHaveBeenCalled();

    const canvas = screen.getByTestId('test-glb-viewport-canvas');
    expect(canvas).toHaveAttribute('data-autoplay', 'paused');

    const initialStretch = Number(canvas.getAttribute('data-spring-stretch-ratio'));
    expect(initialStretch).toBeGreaterThan(1.3);

    // 1. Toggle continuous keyframe auto-play ON (Reformer Footwork default)
    fireEvent.click(screen.getByTestId('test-glb-viewport-autoplay-toggle'));
    expect(canvas).toHaveAttribute('data-autoplay', 'playing');
    expect(canvas).toHaveAttribute('data-motion-preset', 'reformer-footwork');
    expect(screen.getByTestId('test-glb-viewport-keyframe-cue-banner')).toHaveTextContent(
      '리포머 풋워크',
    );

    // 2. Switch to Spine Corrector Swan keyframe preset
    fireEvent.click(
      screen.getByTestId('test-glb-viewport-motion-preset-spine-corrector-swan'),
    );
    expect(canvas).toHaveAttribute('data-autoplay', 'playing');
    expect(canvas).toHaveAttribute('data-apparatus', 'spine-corrector');
    expect(canvas).toHaveAttribute('data-motion-preset', 'spine-corrector-swan');
    expect(Number(canvas.getAttribute('data-mannequin-pitch-deg'))).toBeLessThan(0);
    expect(screen.getByTestId('test-glb-viewport-hud-readout')).toHaveTextContent('흉추 신전각');

    // 3. Switch to Chair Pike keyframe preset
    fireEvent.click(screen.getByTestId('test-glb-viewport-motion-preset-chair-pike'));
    expect(canvas).toHaveAttribute('data-autoplay', 'playing');
    expect(canvas).toHaveAttribute('data-apparatus', 'chair');
    expect(canvas).toHaveAttribute('data-motion-preset', 'chair-pike');
    expect(Number(canvas.getAttribute('data-pedal-deg'))).toBeCloseTo(-1.0, 1);
    expect(screen.getByTestId('test-glb-viewport-hud-readout')).toHaveTextContent('페달 상승');

    // 4. Manual travel slider scrub automatically pauses keyframe auto-play
    fireEvent.click(screen.getByTestId('test-glb-viewport-apparatus-reformer'));
    fireEvent.change(screen.getByTestId('test-glb-viewport-travel-slider'), {
      target: { value: '48' },
    });
    expect(canvas).toHaveAttribute('data-autoplay', 'paused');
    const stretchedRatio = Number(canvas.getAttribute('data-spring-stretch-ratio'));
    expect(stretchedRatio).toBeGreaterThan(initialStretch);
    expect(screen.getByTestId('test-glb-viewport-hud-readout')).toHaveTextContent('코일 신축 +');
    expect(screen.getByTestId('test-glb-viewport-hud-readout')).toHaveTextContent('이동 48 cm');

    fireEvent.click(screen.getByTestId('test-glb-viewport-preset-side'));
    expect(canvas).toHaveAttribute('data-yaw', '-90');
  });

  it('wires AtelierGlbApparatusViewport into both Movement Detail Card and RealTimeAiCoachStudio', () => {
    const ex = INITIAL_EXERCISES[0]!;
    const { unmount } = render(
      <YouTubePreviewModal exercise={ex} onClose={() => {}} />,
    );
    expect(screen.getByTestId('movement-card-atelier-glb-viewport')).toBeInTheDocument();
    expect(
      screen.getByTestId('movement-card-atelier-glb-viewport-autoplay-toggle'),
    ).toBeInTheDocument();
    unmount();

    render(<RealTimeAiCoachStudio initialExercise={ex} />);
    fireEvent.click(screen.getByTestId('ai-coach-atelier-glb-toggle'));
    expect(screen.getByTestId('ai-coach-atelier-glb-viewport')).toBeInTheDocument();
    expect(
      screen.getByTestId('ai-coach-atelier-glb-viewport-motion-preset-chair-pike'),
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
