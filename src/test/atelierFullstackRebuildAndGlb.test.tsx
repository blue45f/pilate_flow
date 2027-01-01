import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PilatesExercise, SequenceStep } from '../types/pilates';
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
import {
  buildRehearsalStepVoiceBriefingKo,
  buildSequenceGlbRehearsalPlan,
  createBrowserRehearsalSpeechBridge,
  filterRehearsalFramesByMode,
  formatRehearsalTimestampMMSS,
  resolveNextRehearsalFrameIndex,
} from '../utils/sequenceGlbRehearsalEngine';
import {
  buildGroupStationWorkbenchRecommendations,
  buildLiveStageNextSpringVoiceBriefingKo,
  buildLiveStageTvGroupStationHudModel,
  optimizeGroupStationChainAndSpringOrder,
} from '../utils/groupStationSetupRecommender';
import {
  LIVE_HANDSFREE_COMMAND_GUIDE,
  parseLiveRemoteKey,
  parseLiveVoiceCommand,
} from '../utils/liveHandsfreeController';
import {
  GROUP_OBSERVATION_STORAGE_KEY,
  buildPostClassGroupObservationReport,
  loadGroupObservationLocalHistory,
  saveGroupObservationToLocalHistory,
} from '../utils/groupSessionSummaryNote';
import {
  buildFourWeekGroupChainEfficiencyTrend,
  clearScheduleCarryoverWorkbenchRelay,
  computeSessionChainAndTransitionAnalytics,
  consumePendingBinderSavedFlowFilter,
  evaluateSequenceCarryoverCompensationFit,
  formatFourWeekChainEfficiencySummaryReportKo,
  getScheduleCarryoverWorkbenchRelay,
} from '../utils/sessionChainTransitionAnalytics';
import {
  MEMBER_BOOKING_STORAGE_KEY,
  buildMemberFriendlyChainBalanceGuide,
  buildMemberSlotsForDate,
  createDefaultMemberPass,
  readPersistedMemberBookingState,
  writePersistedMemberBookingState,
} from '../utils/memberBookingBridge';
import {
  MEMBER_COMPANION_STORAGE_KEY,
  buildCoreBalance5MinMatPointFromRatios,
  buildMemberPostClassRecap,
  evaluateSlotComplementFitForMember,
  formatInstructor5MinMatClosingBriefKo,
  formatMemberPostClassRecapCopyTextKo,
  formatMemberWeeklyHomeCareSummaryCopyTextKo,
  pickCoreBalanceMatchedMatExercise,
  readMemberCompanionState,
  summarizeBookedHomeCareCompletion,
  summarizeMemberWeeklyHomeCareAndCoreBalance,
} from '../utils/memberHomeCareRecap';
import {
  buildMemberFeedbackDraft,
  formatMemberFeedbackKakaoText,
  renderMemberFeedbackCardToCanvas,
} from '../utils/memberFeedbackCardGenerator';
import { CurriculumProgressionSheet } from '../components/CurriculumProgressionSheet';
import { GroupObservationHistoryPanel } from '../components/GroupObservationHistoryPanel';
import { LogSessionModal } from '../components/LogSessionModal';
import { MemberFeedbackCardModal } from '../components/MemberFeedbackCardModal';
import { OnePageVisual3DCueSheet } from '../components/OnePageVisual3DCueSheet';
import { ClassCueSheetPreview } from '../features/classCueSheet/ClassCueSheetPreview';
import {
  CONSOLIDATED_SETTINGS_SECTIONS,
  PRIMARY_INSTRUCTOR_SURFACES,
  deduplicateSurfaceActions,
  resolveCanonicalSurfaceAction,
} from '../utils/studioSurfaceConsolidation';
import { clearQrSvgCache, encodeQrSvgCached } from '../utils/qrMatrixEncoder';
import {
  EQUIPMENT_ID_SET,
  EQUIPMENT_OPTION_BY_ID,
  PROP_ID_SET,
  PROP_OPTION_BY_ID,
  getExerciseEquipment,
} from '../data/equipmentCatalog';
import {
  matchesDiscoverySearch,
  normalizeDiscoveryText,
} from '../utils/discoverySearch';
import { analyzeExerciseKinesiology } from '../utils/pilatesKinesiologyIntelligence';
import { inspectSensitiveHealthText } from '../utils/sensitiveHealthPrivacy';
import { buildGroupSenderJoinUrl } from '../utils/groupWebRtcSender';
import { StudioQuickFlowBar } from '../components/StudioQuickFlowBar';
import { ApparatusLoadDiagramCard } from '../components/ApparatusLoadDiagramCard';
import { GroupStationWorkbenchSetupCard } from '../components/GroupStationWorkbenchSetupCard';
import { StudioFloorLiveTelemetryStrip } from '../components/StudioFloorLiveTelemetryStrip';
import {
  AtelierGlbApparatusViewport,
  type MinimalThreeRuntime,
} from '../components/AtelierGlbApparatusViewport';
import {
  buildContactSoftShadowFloorQuad,
  prefetchSequenceLeadMeshesOffThread,
  resolveViewportPrefetchCacheKeyFast,
} from '../utils/atelierGlbViewportGeometry';
import {
  clearTessellationPrefetchCacheForTests,
  getTessellationPrefetchCacheStats,
  hasPrefetchedTessellation,
} from '../utils/atelierWorkerClient';
import {
  classifyExerciseMuscleChains,
  countSequenceSpringChanges,
  recommendZeroSwitchChainOrUnilateralInsertion,
  recommendZeroSwitchMissingSpinalPlaneInsertion,
  summarizeSequenceSpinalAndFlowBalance,
} from '../utils/pilatesKinesiologyIntelligence';
import { ClassBinderView } from '../components/ClassBinderView';
import { InstructorScheduleView } from '../components/InstructorScheduleView';
import { LiveStageView } from '../components/LiveStageView';
import { SequenceGlbRehearsalStudio } from '../components/SequenceGlbRehearsalStudio';
import {
  SequenceQrImportDialog,
  SequenceQrShareDialog,
} from '../components/SequenceQrShareDialog';
import { DatedSequencePlanningDialog } from '../components/DatedSequencePlanningDialog';
import { MemberBookingView } from '../components/MemberBookingView';
import { OfflinePresetPicker } from '../components/OfflinePresetPicker';
import { SequenceStudioWorkbench } from '../components/SequenceStudioWorkbench';
import { StudioCommandPalette } from '../components/StudioCommandPalette';
import { YouTubePreviewModal } from '../components/YouTubePreviewModal';
import { RealTimeAiCoachStudio } from '../components/RealTimeAiCoachStudio';
import { OFFLINE_BLOCK_PRESETS, OFFLINE_CLASS_PRESETS } from '../data/classBlockPresets';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import { usePilatesStore } from '../store/usePilatesStore';
import type { MovementSnapshot } from '../types/hierarchy';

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

  it('builds a 50-minute multi-apparatus 3D rehearsal plan and continuously previews apparatus transitions & keyframes in SequenceGlbRehearsalStudio', () => {
    const baseEx = INITIAL_EXERCISES[0]!;
    const exReformer: PilatesExercise = {
      ...baseEx,
      id: 'reh-reformer-fw',
      nameKo: '리포머 풋워크 패러렐',
      nameEn: 'Reformer Footwork Parallel',
      apparatus: 'reformer',
      blockCategory: 'footwork',
      springs: '2R 1B',
      tempo: 'moderate-flow',
    };
    const exCadillac: PilatesExercise = {
      ...baseEx,
      id: 'reh-cadillac-ptb',
      nameKo: '캐딜락 푸시스루 바 분절',
      nameEn: 'Cadillac Push-Through Articulation',
      apparatus: 'cadillac',
      springs: '1B',
      tempo: 'slow-precise',
      spinalPlanes: ['flexion'],
    };
    const exChair: PilatesExercise = {
      ...baseEx,
      id: 'reh-chair-pike',
      nameKo: '운다 체어 파이크 코어',
      nameEn: 'Wunda Chair Pike Core',
      apparatus: 'chair',
      springs: '1R 1B',
      tempo: 'moderate-flow',
      spinalPlanes: ['flexion'],
    };
    const exSpineCorrector: PilatesExercise = {
      ...baseEx,
      id: 'reh-sc-swan',
      nameKo: '스파인 코렉터 스완 신전',
      nameEn: 'Spine Corrector Swan Extension',
      apparatus: 'barrel',
      requiredEquipment: ['spine-corrector'],
      springs: 'Bodyweight',
      tempo: 'moderate-flow',
      spinalPlanes: ['extension'],
    };
    const exBarrel: PilatesExercise = {
      ...baseEx,
      id: 'reh-barrel-side',
      nameKo: '래더 바렐 사이드 벤드',
      nameEn: 'Ladder Barrel Side Bend',
      apparatus: 'barrel',
      bodyPosition: 'side-lying',
      springs: 'Bodyweight',
      tempo: 'slow-precise',
      spinalPlanes: ['lateral'],
    };
    const exMat: PilatesExercise = {
      ...baseEx,
      id: 'reh-mat-hundred',
      nameKo: '매트 헌드레드 마무리',
      nameEn: 'Mat Hundred Finish',
      apparatus: 'mat',
      springs: 'Bodyweight',
      tempo: 'athletic-burn',
    };

    const exercisesById = new Map<string, PilatesExercise>([
      [exReformer.id, exReformer],
      [exCadillac.id, exCadillac],
      [exChair.id, exChair],
      [exSpineCorrector.id, exSpineCorrector],
      [exBarrel.id, exBarrel],
      [exMat.id, exMat],
    ]);

    const steps: SequenceStep[] = [
      {
        stepId: 'step-1',
        order: 1,
        exerciseId: exReformer.id,
        blockCategory: 'warmup',
        durationMin: 10,
        selectedLayer: 'standard',
        classSection: 'preparation',
      },
      {
        stepId: 'step-rest',
        order: 2,
        exerciseId: '',
        blockCategory: 'warmup',
        durationMin: 2,
        selectedLayer: 'standard',
        kind: 'rest',
      },
      {
        stepId: 'step-2',
        order: 3,
        exerciseId: exCadillac.id,
        blockCategory: 'core',
        durationMin: 9,
        selectedLayer: 'easy',
        classSection: 'main',
        instructorNote: '견갑 하강을 유지하며 바를 밀어냅니다.',
      },
      {
        stepId: 'step-3',
        order: 4,
        exerciseId: exChair.id,
        blockCategory: 'core',
        durationMin: 9,
        selectedLayer: 'hard',
        classSection: 'main',
        customSpringOverride: '2R',
      },
      {
        stepId: 'step-4',
        order: 5,
        exerciseId: exSpineCorrector.id,
        blockCategory: 'upper-body',
        durationMin: 7,
        selectedLayer: 'standard',
        classSection: 'main',
      },
      {
        stepId: 'step-5',
        order: 6,
        exerciseId: exBarrel.id,
        blockCategory: 'core',
        durationMin: 7,
        selectedLayer: 'standard',
        classSection: 'main',
      },
      {
        stepId: 'step-6',
        order: 7,
        exerciseId: exMat.id,
        blockCategory: 'cooldown',
        durationMin: 6,
        selectedLayer: 'standard',
        classSection: 'cooldown',
      },
    ];

    const plan = buildSequenceGlbRehearsalPlan(steps, exercisesById, 'balanced-body');
    expect(plan.frames).toHaveLength(6);
    expect(plan.totalPlannedSec).toBe(50 * 60);
    expect(formatRehearsalTimestampMMSS(plan.totalPlannedSec)).toBe('50:00');
    expect(plan.apparatusSwitchCount).toBe(5);
    expect(plan.distinctApparatusLabelsKo).toEqual([
      '리포머',
      '캐딜락',
      '운다 체어',
      '스파인 코렉터',
      '래더 바렐',
      '매트',
    ]);
    expect(plan.frames[1]?.precedingRestSec).toBe(120);
    expect(plan.frames[1]?.cumulativeStartSec).toBe(12 * 60);
    expect(plan.frames[1]?.hasApparatusSwitch).toBe(true);
    expect(plan.frames[2]?.motionMatch.springToken).toBe('2R');
    expect(resolveNextRehearsalFrameIndex(5, 6, 'next', false)).toEqual({
      nextIndex: 5,
      reachedEnd: true,
    });
    expect(resolveNextRehearsalFrameIndex(5, 6, 'next', true)).toEqual({
      nextIndex: 0,
      reachedEnd: false,
    });

    const glbPath = path.join(
      PROJECT_ROOT,
      'public/models/atelier/pilates_atelier_apparatus_suite.glb',
    );
    const raw = fs.readFileSync(glbPath);
    const parsedGlb = parseApparatusDynamicGlb(
      raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
    );

    vi.useFakeTimers();
    try {
      const onEdit = vi.fn();
      const onReveal = vi.fn();
      const onDetail = vi.fn();
      const onClose = vi.fn();

      render(
        <SequenceGlbRehearsalStudio
          sequenceTitle="50분 전 기구 통합 시퀀스"
          steps={steps}
          exercisesById={exercisesById}
          reformerBrand="balanced-body"
          targetMinutes={50}
          customGlbAsset={parsedGlb}
          onEditStep={onEdit}
          onRevealStep={onReveal}
          onOpenExerciseDetail={onDetail}
          onClose={onClose}
          dataTestId="test-seq-rehearsal"
        />,
      );

      const root = screen.getByTestId('test-seq-rehearsal');
      const canvas = screen.getByTestId('test-seq-rehearsal-viewport-canvas');
      expect(root).toHaveAttribute('data-active-apparatus', 'reformer');
      expect(root).toHaveAttribute('data-sequence-playing', 'playing');
      expect(canvas).toHaveAttribute('data-autoplay', 'playing');
      expect(canvas).toHaveAttribute('data-apparatus', 'reformer');
      expect(screen.getByTestId('test-seq-rehearsal-step-counter')).toHaveTextContent(
        '1 / 6단계 (준비)',
      );
      expect(screen.getByTestId('test-seq-rehearsal-timeline-pill')).toHaveTextContent(
        '00:00–10:00 / 총 50:00 (목표 50분)',
      );

      // Switch dwell to 4s fast flow and verify automatic timer progression to step 2 (Cadillac 0.5x!)
      fireEvent.click(screen.getByTestId('test-seq-rehearsal-dwell-4s'));
      act(() => {
        vi.advanceTimersByTime(4200);
      });

      expect(root).toHaveAttribute('data-active-apparatus', 'cadillac');
      expect(canvas).toHaveAttribute('data-apparatus', 'cadillac');
      expect(canvas).toHaveAttribute('data-motion-preset', 'cadillac-push-through');
      expect(canvas).toHaveAttribute('data-playback-rate', '0.5');
      expect(screen.getByTestId('test-seq-rehearsal-transition-banner')).toHaveTextContent(
        '기구 전환 · 리포머 → 캐딜락',
      );
      expect(screen.getByTestId('test-seq-rehearsal-transition-banner')).toHaveTextContent(
        '직전 휴식 2분 포함',
      );

      // Advance timer again -> Step 3 (Wunda Chair Pike with custom 2R spring override)
      act(() => {
        vi.advanceTimersByTime(4200);
      });
      expect(root).toHaveAttribute('data-active-apparatus', 'chair');
      expect(canvas).toHaveAttribute('data-apparatus', 'chair');
      expect(canvas).toHaveAttribute('data-motion-preset', 'chair-pike');

      // Jump directly via filmstrip chip to Spine Corrector (index 3) and Mat (index 5)
      fireEvent.click(screen.getByTestId('test-seq-rehearsal-step-chip-3'));
      expect(canvas).toHaveAttribute('data-apparatus', 'spine-corrector');
      expect(canvas).toHaveAttribute('data-motion-preset', 'spine-corrector-swan');

      fireEvent.click(screen.getByTestId('test-seq-rehearsal-step-chip-5'));
      expect(canvas).toHaveAttribute('data-apparatus', 'mat');
      expect(canvas).toHaveAttribute('data-playback-rate', '1.5');

      // Verify non-loop stop at final step
      fireEvent.click(screen.getByTestId('test-seq-rehearsal-loop-toggle'));
      act(() => {
        vi.advanceTimersByTime(4200);
      });
      expect(root).toHaveAttribute('data-sequence-playing', 'paused');

      // Action callbacks
      fireEvent.click(screen.getByTestId('test-seq-rehearsal-reveal-step-btn'));
      expect(onReveal).toHaveBeenCalledWith('step-6');
      fireEvent.click(screen.getByTestId('test-seq-rehearsal-edit-step-btn'));
      expect(onEdit).toHaveBeenCalledWith('step-6');
      fireEvent.click(screen.getByTestId('test-seq-rehearsal-open-detail-btn'));
      expect(onDetail).toHaveBeenCalledWith(exMat);
      fireEvent.click(screen.getByTestId('test-seq-rehearsal-close-btn'));
      expect(onClose).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('toggles Sequence 3D Rehearsal Mode directly inside SequenceStudioWorkbench', async () => {
    const firstEx = INITIAL_EXERCISES[0]!;
    const secondEx =
      INITIAL_EXERCISES.find((item) => item.apparatus !== firstEx.apparatus) ??
      INITIAL_EXERCISES[1]!;
    usePilatesStore.setState({
      activeTitle: '워크벤치 50분 3D 리허설 점검',
      activeTargetMinutes: 50,
      activeSteps: [
        {
          stepId: 'wb-step-1',
          order: 1,
          exerciseId: firstEx.id,
          blockCategory: firstEx.blockCategory,
          durationMin: 25,
          selectedLayer: 'standard',
        },
        {
          stepId: 'wb-step-2',
          order: 2,
          exerciseId: secondEx.id,
          blockCategory: secondEx.blockCategory,
          durationMin: 25,
          selectedLayer: 'standard',
        },
      ],
    });

    render(
      <SequenceStudioWorkbench
        onOpenYouTubePreview={() => {}}
        onOpenClipper={() => {}}
        onOpenLogModal={() => {}}
        onOpenInventory={() => {}}
        onStartClass={() => {}}
      />,
    );

    expect(screen.getByTestId('quick-flow-3d-rehearsal-btn')).toHaveTextContent(
      '3D 시퀀스 리허설',
    );
    expect(screen.getByTestId('flow-open-3d-glb-rehearsal-btn')).toHaveTextContent(
      '기구 바꾸기 연습',
    );

    fireEvent.click(screen.getByTestId('quick-flow-3d-rehearsal-btn'));
    const studio = await screen.findByTestId('sequence-glb-rehearsal-studio', {}, { timeout: 8000 });
    expect(studio).toBeInTheDocument();
    expect(screen.getByTestId('sequence-glb-rehearsal-studio-step-counter')).toHaveTextContent(
      '1 / 2단계',
    );

    fireEvent.click(screen.getByTestId('sequence-glb-rehearsal-studio-next-step-btn'));
    expect(screen.getByTestId('sequence-glb-rehearsal-studio-step-counter')).toHaveTextContent(
      '2 / 2단계',
    );

    fireEvent.click(screen.getByTestId('sequence-glb-rehearsal-studio-close-btn'));
    expect(screen.queryByTestId('sequence-glb-rehearsal-studio')).not.toBeInTheDocument();
  });

  it('announces apparatus/spring transitions and breath cues via Web Speech TTS during SequenceGlbRehearsalStudio step transitions', () => {
    const baseEx = INITIAL_EXERCISES[0]!;
    const exReformer: PilatesExercise = {
      ...baseEx,
      id: 'tts-ref',
      nameKo: '리포머 풋워크 패러렐',
      apparatus: 'reformer',
      springs: '2R 1B',
      breathPattern: '내쉬는 숨에 캐리지를 밀어냅니다',
    };
    const exCadillac: PilatesExercise = {
      ...baseEx,
      id: 'tts-cad',
      nameKo: '캐딜락 푸시스루 바',
      apparatus: 'cadillac',
      springs: '1B',
      breathPattern: '마시고 준비, 내쉬며 분절해 내려갑니다',
    };
    const exMap = new Map<string, PilatesExercise>([
      [exReformer.id, exReformer],
      [exCadillac.id, exCadillac],
    ]);
    const steps: SequenceStep[] = [
      {
        stepId: 'tts-s1',
        order: 1,
        exerciseId: exReformer.id,
        blockCategory: 'warmup',
        durationMin: 10,
        selectedLayer: 'standard',
      },
      {
        stepId: 'tts-rest',
        order: 2,
        exerciseId: '',
        blockCategory: 'warmup',
        durationMin: 1,
        selectedLayer: 'standard',
        kind: 'rest',
      },
      {
        stepId: 'tts-s2',
        order: 3,
        exerciseId: exCadillac.id,
        blockCategory: 'core',
        durationMin: 10,
        selectedLayer: 'standard',
      },
    ];

    const plan = buildSequenceGlbRehearsalPlan(steps, exMap, 'balanced-body');
    const script0 = buildRehearsalStepVoiceBriefingKo(plan.frames[0]!);
    const script1 = buildRehearsalStepVoiceBriefingKo(plan.frames[1]!);
    expect(script0).toContain('1번 리포머 풋워크 패러렐');
    expect(script0).toContain('시작 세팅, 리포머');
    expect(script0).toContain('호흡 큐, 내쉬는 숨에 캐리지를 밀어냅니다');
    expect(script1).toContain('직전 휴식 1분 후, 3번 캐딜락 푸시스루 바');
    expect(script1).toContain('기구 전환, 리포머에서 캐딜락');
    expect(script1).toContain('호흡 큐, 마시고 준비, 내쉬며 분절해 내려갑니다');

    const spokenUtterances: Array<{ text: string; lang: string }> = [];
    const cancelSpy = vi.fn();
    const speakSpy = vi.fn((u: SpeechSynthesisUtterance) => {
      spokenUtterances.push({ text: u.text, lang: u.lang });
    });
    const fakeSynth = {
      speak: speakSpy,
      cancel: cancelSpy,
      getVoices: () => [
        {
          name: 'Yuna',
          lang: 'ko-KR',
          localService: true,
          default: true,
          voiceURI: 'ko-KR-Yuna',
        } as SpeechSynthesisVoice,
      ],
    } as unknown as SpeechSynthesis;
    class FakeUtterance {
      text: string;
      lang = '';
      rate = 1;
      voice: SpeechSynthesisVoice | null = null;
      constructor(t: string) {
        this.text = t;
      }
    }
    const bridge = createBrowserRehearsalSpeechBridge(
      fakeSynth,
      FakeUtterance as unknown as typeof SpeechSynthesisUtterance,
    );
    expect(bridge.isAvailable()).toBe(true);

    vi.useFakeTimers();
    try {
      render(
        <SequenceGlbRehearsalStudio
          sequenceTitle="TTS 리허설 검증"
          steps={steps}
          exercisesById={exMap}
          reformerBrand="balanced-body"
          targetMinutes={50}
          speechBridge={bridge}
          onClose={() => {}}
          dataTestId="test-tts-rehearsal"
        />,
      );

      expect(spokenUtterances).toHaveLength(0);

      // Enable Voice Rehearsal -> immediately speaks Step 1 opening setup & breath cue
      fireEvent.click(screen.getByTestId('test-tts-rehearsal-voice-toggle'));
      expect(screen.getByTestId('test-tts-rehearsal')).toHaveAttribute(
        'data-voice-rehearsal',
        'on',
      );
      expect(spokenUtterances).toHaveLength(1);
      expect(spokenUtterances[0]?.lang).toBe('ko-KR');
      expect(spokenUtterances[0]?.text).toContain('1번 리포머 풋워크 패러렐');
      expect(screen.getByTestId('test-tts-rehearsal-voice-caption')).toHaveTextContent(
        '호흡 큐, 내쉬는 숨에 캐리지를 밀어냅니다',
      );

      // Auto-advance timer (default 7s) -> automatically announces Step 3 apparatus/spring switch & breath cue!
      act(() => {
        vi.advanceTimersByTime(7200);
      });
      expect(spokenUtterances).toHaveLength(2);
      expect(spokenUtterances[1]?.text).toContain('기구 전환, 리포머에서 캐딜락');
      expect(spokenUtterances[1]?.text).toContain('호흡 큐, 마시고 준비, 내쉬며 분절해 내려갑니다');

      // Replay current step briefing
      fireEvent.click(screen.getByTestId('test-tts-rehearsal-voice-replay-btn'));
      expect(spokenUtterances).toHaveLength(3);

      // Toggle voice OFF -> cancels active speech
      const cancelBeforeOff = cancelSpy.mock.calls.length;
      fireEvent.click(screen.getByTestId('test-tts-rehearsal-voice-toggle'));
      expect(cancelSpy.mock.calls.length).toBeGreaterThan(cancelBeforeOff);
      expect(screen.getByTestId('test-tts-rehearsal')).toHaveAttribute(
        'data-voice-rehearsal',
        'off',
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('synchronizes compact 3D Apparatus GLB Motion PIP viewer inside LiveStageView across active steps, rest next-step preview, floating PIP, and timer sync', async () => {
    const storePool = usePilatesStore.getState().exercises;
    const reformerEx =
      storePool.find((item) => item.apparatus === 'reformer') ?? storePool[0]!;
    const secondEx =
      storePool.find((item) => item.apparatus === 'cadillac') ??
      storePool.find((item) => item.apparatus !== reformerEx.apparatus) ??
      storePool[1]!;

    usePilatesStore.setState({
      activeSequenceId: 'live-pip-seq-1',
      activeTitle: '라이브 스테이지 3D PIP 동기화 수업',
      activeTargetMinutes: 50,
      activeSteps: [
        {
          stepId: 'live-pip-step-1',
          order: 1,
          exerciseId: reformerEx.id,
          blockCategory: reformerEx.blockCategory,
          durationMin: 10,
          selectedLayer: 'standard',
        },
        {
          stepId: 'live-pip-step-rest',
          order: 2,
          exerciseId: '',
          blockCategory: 'warmup',
          durationMin: 2,
          selectedLayer: 'standard',
          kind: 'rest',
        },
        {
          stepId: 'live-pip-step-2',
          order: 3,
          exerciseId: secondEx.id,
          blockCategory: secondEx.blockCategory,
          durationMin: 10,
          selectedLayer: 'standard',
          customSpringOverride: '1B',
        },
      ],
    });

    render(<LiveStageView onOpenLogModal={vi.fn()} />);

    const toggleBtn = screen.getByTestId('live-stage-glb-pip-toggle');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');

    // 1. Open compact 3D GLB PIP in LiveStageView
    fireEvent.click(toggleBtn);
    const pip = await screen.findByTestId('live-stage-glb-pip');
    expect(pip).toHaveAttribute('data-layout-mode', 'docked');
    expect(pip).toHaveAttribute('data-rest-preview', 'active-step');
    expect(screen.getByTestId('live-stage-glb-pip-title')).toHaveTextContent(reformerEx.nameKo);
    const pipViewport = screen.getByTestId('live-stage-glb-pip-viewport');
    const pipCanvas = screen.getByTestId('live-stage-glb-pip-viewport-canvas');
    expect(pipViewport).toHaveAttribute('data-pip-mode', 'true');
    expect(pipCanvas).toHaveAttribute('data-apparatus', 'reformer');
    expect(pipCanvas).toHaveAttribute('data-autoplay', 'playing');

    // 2. Toggle floating corner PIP & timer-linked playback sync
    fireEvent.click(screen.getByTestId('live-stage-glb-pip-float-toggle'));
    expect(pip).toHaveAttribute('data-layout-mode', 'floating');

    fireEvent.click(screen.getByTestId('live-stage-glb-pip-timer-sync-toggle'));
    // Stage timer is initially paused, so 3D PIP motion pauses in sync!
    expect(pipCanvas).toHaveAttribute('data-autoplay', 'paused');

    // Start class timer -> 3D PIP motion starts automatically in sync!
    fireEvent.click(screen.getByTestId('live-thumb-play-toggle'));
    expect(pipCanvas).toHaveAttribute('data-autoplay', 'playing');
    // Pause class timer -> 3D PIP motion pauses cleanly
    fireEvent.click(screen.getByTestId('live-thumb-play-toggle'));
    expect(pipCanvas).toHaveAttribute('data-autoplay', 'paused');

    // 3. Advance LiveStageView to Step 2 (Rest) -> PIP previews upcoming Step 3 apparatus setup!
    fireEvent.click(screen.getByTestId('live-thumb-next-step'));
    expect(pip).toHaveAttribute('data-rest-preview', 'next-step');
    expect(screen.getByTestId('live-stage-glb-pip-title')).toHaveTextContent(
      `휴식 중 다음 세팅 · ${secondEx.nameKo}`,
    );
    expect(pipCanvas).toHaveAttribute('data-apparatus', secondEx.apparatus);

    // 4. Advance LiveStageView to Step 3 (Active Cadillac/Second apparatus with custom 1B spring)
    fireEvent.click(screen.getByTestId('live-thumb-next-step'));
    expect(pip).toHaveAttribute('data-rest-preview', 'active-step');
    expect(screen.getByTestId('live-stage-glb-pip-title')).toHaveTextContent(secondEx.nameKo);
    expect(screen.getByTestId('live-stage-glb-pip-setup-pill')).toHaveTextContent('1B');

    // 5. Expand full controls inside PIP, then close PIP
    fireEvent.click(screen.getByTestId('live-stage-glb-pip-expand-toggle'));
    expect(pipViewport).toHaveAttribute('data-pip-mode', 'false');

    fireEvent.click(screen.getByTestId('live-stage-glb-pip-close-btn'));
    expect(screen.queryByTestId('live-stage-glb-pip')).not.toBeInTheDocument();
  });

  it('toggles side-by-side 3D Apparatus GLB Motion Viewer inside LiveStageView TV Widescreen Mode across active steps, rest next-step preview, and timer sync', async () => {
    const storePool = usePilatesStore.getState().exercises;
    const reformerEx =
      storePool.find((item) => item.apparatus === 'reformer') ?? storePool[0]!;
    const cadillacEx =
      storePool.find((item) => item.apparatus === 'cadillac') ??
      storePool.find((item) => item.apparatus !== reformerEx.apparatus) ??
      storePool[1]!;

    usePilatesStore.setState({
      activeSequenceId: 'tv-3d-seq-1',
      activeTitle: 'TV 전광판 3D 병렬 미러링 수업',
      activeTargetMinutes: 50,
      activeSteps: [
        {
          stepId: 'tv-3d-step-1',
          order: 1,
          exerciseId: reformerEx.id,
          blockCategory: reformerEx.blockCategory,
          durationMin: 10,
          selectedLayer: 'standard',
        },
        {
          stepId: 'tv-3d-step-rest',
          order: 2,
          exerciseId: '',
          blockCategory: 'warmup',
          durationMin: 2,
          selectedLayer: 'standard',
          kind: 'rest',
        },
        {
          stepId: 'tv-3d-step-2',
          order: 3,
          exerciseId: cadillacEx.id,
          blockCategory: cadillacEx.blockCategory,
          durationMin: 10,
          selectedLayer: 'standard',
          customSpringOverride: '1B',
        },
      ],
    });

    render(<LiveStageView onOpenLogModal={vi.fn()} />);

    // 1. Activate TV Widescreen Mode -> companion board starts with 3D split OFF
    fireEvent.click(screen.getByTestId('live-stage-tv-mode-toggle'));
    const tvBoard = screen.getByTestId('live-stage-tv-companion-board');
    expect(tvBoard).toHaveAttribute('data-tv-3d-split', 'false');
    expect(tvBoard).toHaveAttribute('data-tv-rest-preview', 'active-step');
    expect(screen.getByTestId('live-stage-tv-switch-3d-toggle')).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    // 2. Toggle TV Board Side-by-Side 3D ON
    fireEvent.click(screen.getByTestId('live-stage-tv-3d-toggle'));
    expect(tvBoard).toHaveAttribute('data-tv-3d-split', 'true');
    const tv3dPane = await screen.findByTestId('live-stage-tv-3d-pane');
    expect(tv3dPane).toHaveAttribute('data-exercise-id', reformerEx.id);
    const tv3dViewport = await screen.findByTestId('live-stage-tv-3d-viewport');
    const tv3dCanvas = screen.getByTestId('live-stage-tv-3d-viewport-canvas');
    expect(tv3dViewport).toHaveAttribute('data-pip-mode', 'true');
    expect(tv3dCanvas).toHaveAttribute('data-apparatus', 'reformer');
    expect(tv3dCanvas).toHaveAttribute('data-autoplay', 'playing');

    // 3. Link TV 3D playback to stage timer
    fireEvent.click(screen.getByTestId('live-stage-tv-3d-timer-sync'));
    expect(tv3dCanvas).toHaveAttribute('data-autoplay', 'paused');
    fireEvent.click(screen.getByTestId('live-thumb-play-toggle'));
    expect(tv3dCanvas).toHaveAttribute('data-autoplay', 'playing');
    fireEvent.click(screen.getByTestId('live-thumb-play-toggle'));
    expect(tv3dCanvas).toHaveAttribute('data-autoplay', 'paused');

    // 4. Advance to Rest Step -> TV board & 3D pane preview upcoming Cadillac exercise!
    fireEvent.click(screen.getByTestId('live-thumb-next-step'));
    expect(tvBoard).toHaveAttribute('data-tv-rest-preview', 'next-step');
    expect(tv3dPane).toHaveAttribute('data-exercise-id', cadillacEx.id);
    expect(tv3dCanvas).toHaveAttribute('data-apparatus', cadillacEx.apparatus);

    // 5. Advance to Next Active Step -> restores active-step mode & top switch closes 3D pane
    fireEvent.click(screen.getByTestId('live-thumb-next-step'));
    expect(tvBoard).toHaveAttribute('data-tv-rest-preview', 'active-step');
    expect(tv3dPane).toHaveAttribute('data-exercise-id', cadillacEx.id);

    fireEvent.click(screen.getByTestId('live-stage-tv-switch-3d-toggle'));
    expect(tvBoard).toHaveAttribute('data-tv-3d-split', 'false');
    expect(screen.queryByTestId('live-stage-tv-3d-pane')).not.toBeInTheDocument();
  });

  it('launches zero-copy 50-minute 3D continuous rehearsal + TTS voice rate controls directly from ClassBinderView saved cards, preview modal, and teaching history without mutating Workbench draft or storage', async () => {
    const pool = usePilatesStore.getState().exercises;
    const reformerEx = pool.find((item) => item.apparatus === 'reformer') ?? pool[0]!;
    const cadillacEx =
      pool.find((item) => item.apparatus === 'cadillac') ??
      pool.find((item) => item.apparatus !== reformerEx.apparatus) ??
      pool[1]!;
    const draftEx = pool.find((item) => item.apparatus === 'mat') ?? pool[2]!;

    const savedSeqId = 'saved-zero-copy-3d-seq';
    const historyLogId = 'hist-zero-copy-3d-log';
    const deletedSnapshot: MovementSnapshot = {
      id: 'deleted-chair-pike-snap',
      nameKo: '삭제된 운다 체어 파이크 스냅샷',
      nameEn: 'Deleted Wunda Chair Pike Snapshot',
      apparatus: 'chair',
      blockCategory: 'core',
      spinalPlanes: ['flexion'],
      bodyPosition: 'standing',
      level: '1.5',
      defaultDurationMin: 12,
      isUnilateral: false,
      springs: '1R 1B',
      box: 'none',
      footbar: 'none',
      headrest: 'flat',
      props: ['none'],
      targetMuscles: ['코어'],
      breathPattern: '내쉬며 페달을 끌어올립니다',
      cues: ['정수리부터 꼬리뼈까지 길게 유지'],
      precautions: '',
      layers: { easy: '', standard: '기본 페달 컨트롤', hard: '' },
      capturedAt: '2026-12-10T09:00:00.000Z',
    };

    usePilatesStore.setState({
      activeSequenceId: 'unsaved-workbench-draft-id',
      activeTitle: '작성 중인 미저장 워크벤치 초안',
      activeSubtitle: '절대 덮어쓰면 안 되는 초안',
      activeApparatus: 'mat',
      activeLevel: '1.5',
      activeTargetMinutes: 50,
      activeSteps: [
        {
          stepId: 'unsaved-draft-step-1',
          order: 1,
          exerciseId: draftEx.id,
          blockCategory: draftEx.blockCategory,
          durationMin: 15,
          selectedLayer: 'standard',
        },
      ],
      savedSequences: [
        {
          id: savedSeqId,
          title: '보관함 50분 리포머·캐딜락 시그니처',
          subtitle: '무복사 3D 리허설 점검용',
          apparatus: 'mixed',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['전신'],
          createdAt: '2026-12-11T10:00:00.000Z',
          updatedAt: '2026-12-11T10:00:00.000Z',
          taughtCount: 0,
          steps: [
            {
              stepId: 'saved-s1',
              order: 1,
              exerciseId: reformerEx.id,
              blockCategory: reformerEx.blockCategory,
              durationMin: 25,
              selectedLayer: 'standard',
            },
            {
              stepId: 'saved-s2',
              order: 2,
              exerciseId: cadillacEx.id,
              blockCategory: cadillacEx.blockCategory,
              durationMin: 25,
              selectedLayer: 'standard',
            },
          ],
        },
      ],
      historyLogs: [
        {
          id: historyLogId,
          sequenceId: 'archived-seq',
          sequenceTitle: '지난주 체어 스냅샷 기록 수업',
          groupId: 'grp-1',
          groupName: '오전 A반',
          taughtAt: '2026-12-10T09:00:00.000Z',
          apparatus: 'chair',
          level: '1.5',
          intensity: 'moderate',
          rating: 5,
          actualDurationSec: 3000,
          instructorReflection: '페달 컨트롤 안정적',
          exerciseIds: [deletedSnapshot.id],
          stepsSnapshot: [
            {
              stepId: 'hist-snap-step-1',
              order: 1,
              exerciseId: deletedSnapshot.id,
              blockCategory: 'core',
              durationMin: 20,
              selectedLayer: 'standard',
              exerciseSnapshot: deletedSnapshot,
            },
          ],
        },
      ],
    });

    const beforeState = usePilatesStore.getState();
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    try {
      const { unmount } = render(<ClassBinderView onOpenLogModal={vi.fn()} view="saved" />);
      setItemSpy.mockClear();

      // 1. Launch 3D + TTS rehearsal directly from saved card without copying to Workbench
      fireEvent.click(screen.getByTestId(`binder-saved-3d-rehearsal-btn-${savedSeqId}`));
      const rehearsalStudio = await screen.findByTestId('binder-sequence-glb-rehearsal');
      expect(rehearsalStudio).toHaveAttribute('data-voice-rehearsal', 'on');
      expect(rehearsalStudio).toHaveAttribute('data-voice-rate', '1.02');
      expect(rehearsalStudio).toHaveAttribute('data-active-apparatus', 'reformer');
      expect(screen.getByTestId('binder-sequence-glb-rehearsal-step-counter')).toHaveTextContent(
        '1 / 2단계',
      );

      // Switch TTS voice rate to 0.9x calm and 1.2x fast
      fireEvent.click(screen.getByTestId('binder-sequence-glb-rehearsal-voice-rate-slow'));
      expect(rehearsalStudio).toHaveAttribute('data-voice-rate', '0.9');
      fireEvent.click(screen.getByTestId('binder-sequence-glb-rehearsal-voice-rate-fast'));
      expect(rehearsalStudio).toHaveAttribute('data-voice-rate', '1.22');

      // Advance to Step 2 (Cadillac) inside zero-copy rehearsal modal
      fireEvent.click(screen.getByTestId('binder-sequence-glb-rehearsal-next-step-btn'));
      expect(rehearsalStudio).toHaveAttribute('data-active-apparatus', cadillacEx.apparatus);

      // Verify ZERO store mutations and ZERO storage writes while unsaved Workbench draft stays intact!
      expect(usePilatesStore.getState()).toBe(beforeState);
      expect(usePilatesStore.getState().activeTitle).toBe('작성 중인 미저장 워크벤치 초안');
      expect(setItemSpy).not.toHaveBeenCalled();

      fireEvent.click(screen.getByTestId('binder-sequence-glb-rehearsal-close-btn'));
      expect(screen.queryByTestId('binder-sequence-glb-rehearsal')).not.toBeInTheDocument();

      // 2. Open Saved Sequence Preview Modal and toggle inline 3D rehearsal with zero store/storage mutation
      fireEvent.click(
        screen.getByRole('button', { name: '보관함 50분 리포머·캐딜락 시그니처 미리보기' }),
      );
      fireEvent.click(screen.getByTestId('binder-preview-3d-rehearsal-toggle'));
      const previewRehearsal = await screen.findByTestId('binder-preview-glb-rehearsal');
      expect(previewRehearsal).toHaveAttribute('data-voice-rehearsal', 'on');
      expect(usePilatesStore.getState()).toBe(beforeState);
      expect(setItemSpy).not.toHaveBeenCalled();
      unmount();

      // 3. Open Teaching History view and rehearse historical snapshot (even with deleted catalog exercise!)
      render(<ClassBinderView onOpenLogModal={vi.fn()} view="history" />);
      setItemSpy.mockClear();
      fireEvent.click(screen.getByTestId(`binder-history-3d-rehearsal-btn-${historyLogId}`));
      const historyRehearsal = await screen.findByTestId('binder-sequence-glb-rehearsal');
      expect(historyRehearsal).toHaveAttribute('data-active-apparatus', 'chair');
      expect(screen.getByTestId('binder-sequence-glb-rehearsal-voice-caption')).toHaveTextContent(
        '삭제된 운다 체어 파이크 스냅샷',
      );
      expect(usePilatesStore.getState()).toBe(beforeState);
      expect(setItemSpy).not.toHaveBeenCalled();
    } finally {
      setItemSpy.mockRestore();
    }
  });

  it('supports zero-copy 3D + TTS rehearsal from InstructorScheduleView scheduled classes, SequenceQrImportDialog shared links, and embedded step.exerciseSnapshot plans', async () => {
    const pool = usePilatesStore.getState().exercises;
    const reformerEx = pool.find((item) => item.apparatus === 'reformer') ?? pool[0]!;
    const embeddedBarrelSnapshot: MovementSnapshot = {
      id: 'qr-custom-barrel-side',
      nameKo: 'QR 공유 래더 바렐 사이드 벤드',
      nameEn: 'QR Shared Ladder Barrel Side Bend',
      apparatus: 'barrel',
      blockCategory: 'core',
      spinalPlanes: ['lateral'],
      bodyPosition: 'side-lying',
      level: '1.5',
      defaultDurationMin: 15,
      isUnilateral: true,
      springs: 'Bodyweight',
      box: 'none',
      footbar: 'none',
      headrest: 'flat',
      props: ['none'],
      targetMuscles: ['복사근'],
      breathPattern: '마시며 길어지고 내쉬며 측면 굴곡합니다',
      cues: ['골반 수직 정렬 유지'],
      precautions: '',
      layers: { easy: '', standard: '', hard: '' },
      capturedAt: '2026-12-12T08:00:00.000Z',
    };

    // 1. Direct engine check: buildSequenceGlbRehearsalPlan reconstructs missing step.exerciseSnapshot
    const snapshotPlan = buildSequenceGlbRehearsalPlan(
      [
        {
          stepId: 'snap-only-step',
          order: 1,
          exerciseId: embeddedBarrelSnapshot.id,
          blockCategory: 'core',
          durationMin: 15,
          selectedLayer: 'standard',
          exerciseSnapshot: embeddedBarrelSnapshot,
        },
      ],
      new Map(),
      'balanced-body',
    );
    expect(snapshotPlan.frames).toHaveLength(1);
    expect(snapshotPlan.frames[0]?.viewApparatus).toBe('barrel');
    expect(snapshotPlan.frames[0]?.exercise.nameKo).toBe('QR 공유 래더 바렐 사이드 벤드');

    // 2. InstructorScheduleView scheduled class zero-copy 3D rehearsal
    const scheduleDate = '2026-12-14';
    const linkedSeqId = 'sched-linked-seq-1';
    usePilatesStore.setState({
      activeTitle: '유지되어야 하는 현재 작업대 초안',
      savedSequences: [
        {
          id: linkedSeqId,
          title: '월요일 오전 리포머 정규 50분',
          subtitle: '강사 일정 연결 시퀀스',
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['코어'],
          createdAt: '2026-12-12T08:00:00.000Z',
          updatedAt: '2026-12-12T08:00:00.000Z',
          taughtCount: 0,
          steps: [
            {
              stepId: 'sched-s1',
              order: 1,
              exerciseId: reformerEx.id,
              blockCategory: reformerEx.blockCategory,
              durationMin: 25,
              selectedLayer: 'standard',
            },
          ],
        },
      ],
      instructorSchedule: {
        locations: [
          {
            id: 'loc-main',
            alias: '아틀리에 메인 룸',
            equipmentIds: ['reformer', 'cadillac', 'chair', 'ladder-barrel', 'mat'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-mon-9am',
            title: '월요 모닝 리포머 그룹',
            participantAlias: '오전 그룹',
            locationId: 'loc-main',
            startDate: scheduleDate,
            startTime: '09:00',
            endTime: '09:50',
            recurrence: 'once',
            weekdays: [],
            linkSavedSequenceId: linkedSeqId,
            notes: '',
          },
        ],
        exceptions: [],
      },
    });

    const { unmount } = render(<InstructorScheduleView today={scheduleDate} />);
    const scheduleRehearsalBtn = screen.getByRole('button', {
      name: '월요 모닝 리포머 그룹 3D·음성 리허설',
    });
    fireEvent.click(scheduleRehearsalBtn);
    const scheduleRehearsal = await screen.findByTestId('schedule-sequence-glb-rehearsal');
    expect(scheduleRehearsal).toHaveAttribute('data-active-apparatus', 'reformer');
    expect(scheduleRehearsal).toHaveAttribute('data-voice-rehearsal', 'on');
    expect(usePilatesStore.getState().activeTitle).toBe('유지되어야 하는 현재 작업대 초안');
    unmount();

    // 3. SequenceQrImportDialog pre-import zero-copy 3D rehearsal
    const stateBeforeQr = usePilatesStore.getState();
    render(
      <SequenceQrImportDialog
        sharedSequence={{
          title: '외부 강사 공유 바렐·리포머 시퀀스',
          subtitle: '불러오기 전 3D 미리보기',
          apparatus: 'mixed',
          level: '1.5',
          targetMinutes: 50,
          reformerBrand: 'balanced-body',
          notesIncluded: false,
          restorableMovements: [embeddedBarrelSnapshot],
          steps: [
            {
              stepId: 'qr-step-1',
              order: 1,
              exerciseId: embeddedBarrelSnapshot.id,
              blockCategory: 'core',
              durationMin: 25,
              selectedLayer: 'standard',
              exerciseSnapshot: embeddedBarrelSnapshot,
            },
            {
              stepId: 'qr-step-2',
              order: 2,
              exerciseId: reformerEx.id,
              blockCategory: reformerEx.blockCategory,
              durationMin: 25,
              selectedLayer: 'standard',
            },
          ],
        }}
        onDismiss={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('qr-import-3d-rehearsal-toggle'));
    const qrRehearsal = await screen.findByTestId('qr-import-glb-rehearsal');
    expect(qrRehearsal).toHaveAttribute('data-active-apparatus', 'barrel');
    expect(screen.getByTestId('qr-import-glb-rehearsal-step-counter')).toHaveTextContent(
      '1 / 2단계',
    );
    expect(usePilatesStore.getState()).toBe(stateBeforeQr);
  });

  it('switches 1-tap member-sightline camera angle chips (Front / Side / Top / Default 55mm) on the LiveStageView TV Widescreen 3D viewer', async () => {
    const storePool = usePilatesStore.getState().exercises;
    const reformerEx = storePool.find((item) => item.apparatus === 'reformer') ?? storePool[0]!;

    usePilatesStore.setState({
      activeSequenceId: 'tv-angle-seq',
      activeTitle: 'TV 전광판 3D 회원 시야 앵글 점검',
      activeTargetMinutes: 50,
      activeSteps: [
        {
          stepId: 'tv-angle-step-1',
          order: 1,
          exerciseId: reformerEx.id,
          blockCategory: reformerEx.blockCategory,
          durationMin: 15,
          selectedLayer: 'standard',
        },
      ],
    });

    render(<LiveStageView onOpenLogModal={vi.fn()} />);

    fireEvent.click(screen.getByTestId('live-stage-tv-mode-toggle'));
    fireEvent.click(screen.getByTestId('live-stage-tv-3d-toggle'));

    const tv3dPane = await screen.findByTestId('live-stage-tv-3d-pane');
    const tv3dViewport = await screen.findByTestId('live-stage-tv-3d-viewport');
    const tv3dCanvas = screen.getByTestId('live-stage-tv-3d-viewport-canvas');

    expect(tv3dPane).toHaveAttribute('data-camera-angle', 'auto');
    expect(tv3dViewport).toHaveAttribute('data-camera-preset', 'auto');
    expect(tv3dCanvas).toHaveAttribute('data-yaw', '-38');
    expect(tv3dCanvas).toHaveAttribute('data-pitch', '20');

    // 1. Front (정면) -> yaw 0, pitch 14
    fireEvent.click(screen.getByTestId('live-stage-tv-3d-angle-front'));
    expect(tv3dPane).toHaveAttribute('data-camera-angle', 'front');
    expect(tv3dCanvas).toHaveAttribute('data-camera-preset', 'front');
    expect(tv3dCanvas).toHaveAttribute('data-yaw', '0');
    expect(tv3dCanvas).toHaveAttribute('data-pitch', '14');
    expect(screen.getByTestId('live-stage-tv-3d-sightline-hint')).toHaveTextContent(
      '좌우 어깨·골반 대칭 시야',
    );

    // 2. Side (측면) -> yaw -90, pitch 10
    fireEvent.click(screen.getByTestId('live-stage-tv-3d-angle-side'));
    expect(tv3dPane).toHaveAttribute('data-camera-angle', 'side');
    expect(tv3dCanvas).toHaveAttribute('data-camera-preset', 'side');
    expect(tv3dCanvas).toHaveAttribute('data-yaw', '-90');
    expect(tv3dCanvas).toHaveAttribute('data-pitch', '10');
    expect(screen.getByTestId('live-stage-tv-3d-sightline-hint')).toHaveTextContent(
      '척추 분절·캐리지 가동 시야',
    );

    // 3. Top (상단) -> yaw -90, pitch 68
    fireEvent.click(screen.getByTestId('live-stage-tv-3d-angle-top'));
    expect(tv3dPane).toHaveAttribute('data-camera-angle', 'top');
    expect(tv3dCanvas).toHaveAttribute('data-camera-preset', 'top');
    expect(tv3dCanvas).toHaveAttribute('data-yaw', '-90');
    expect(tv3dCanvas).toHaveAttribute('data-pitch', '68');
    expect(screen.getByTestId('live-stage-tv-3d-sightline-hint')).toHaveTextContent(
      '매트·기구 중심축 조감 시야',
    );

    // 4. Restore Default 55mm Editorial (기본 55mm)
    fireEvent.click(screen.getByTestId('live-stage-tv-3d-angle-auto'));
    expect(tv3dPane).toHaveAttribute('data-camera-angle', 'auto');
    expect(tv3dCanvas).toHaveAttribute('data-camera-preset', 'auto');
    expect(tv3dCanvas).toHaveAttribute('data-yaw', '-38');
    expect(tv3dCanvas).toHaveAttribute('data-pitch', '20');
  });

  it('filters filmstrip and auto-traversal strictly to apparatus/spring switch steps when Transition-Focus Rehearsal Filter is enabled in SequenceGlbRehearsalStudio', () => {
    const baseEx = INITIAL_EXERCISES[0]!;
    const refFootwork: PilatesExercise = {
      ...baseEx,
      id: 'tf-ref-1',
      nameKo: '리포머 풋워크 패러렐',
      apparatus: 'reformer',
      springs: '2R 1B',
    };
    const refTendon: PilatesExercise = {
      ...baseEx,
      id: 'tf-ref-2',
      nameKo: '리포머 텐던 스트레치',
      apparatus: 'reformer',
      springs: '2R 1B',
    };
    const refHundredLight: PilatesExercise = {
      ...baseEx,
      id: 'tf-ref-3',
      nameKo: '리포머 헌드레드 경량 코일',
      apparatus: 'reformer',
      springs: '1B',
    };
    const cadPushThrough: PilatesExercise = {
      ...baseEx,
      id: 'tf-cad-4',
      nameKo: '캐딜락 푸시스루 바',
      apparatus: 'cadillac',
      springs: '1B',
    };
    const cadRollBack: PilatesExercise = {
      ...baseEx,
      id: 'tf-cad-5',
      nameKo: '캐딜락 롤백 유지',
      apparatus: 'cadillac',
      springs: '1B',
    };

    const exMap = new Map<string, PilatesExercise>([
      [refFootwork.id, refFootwork],
      [refTendon.id, refTendon],
      [refHundredLight.id, refHundredLight],
      [cadPushThrough.id, cadPushThrough],
      [cadRollBack.id, cadRollBack],
    ]);

    const steps: SequenceStep[] = [
      {
        stepId: 'tf-s1',
        order: 1,
        exerciseId: refFootwork.id,
        blockCategory: 'warmup',
        durationMin: 10,
        selectedLayer: 'standard',
      },
      {
        stepId: 'tf-s2',
        order: 2,
        exerciseId: refTendon.id,
        blockCategory: 'footwork',
        durationMin: 10,
        selectedLayer: 'standard',
      },
      {
        stepId: 'tf-s3',
        order: 3,
        exerciseId: refHundredLight.id,
        blockCategory: 'core',
        durationMin: 10,
        selectedLayer: 'standard',
      },
      {
        stepId: 'tf-s4',
        order: 4,
        exerciseId: cadPushThrough.id,
        blockCategory: 'core',
        durationMin: 10,
        selectedLayer: 'standard',
      },
      {
        stepId: 'tf-s5',
        order: 5,
        exerciseId: cadRollBack.id,
        blockCategory: 'cooldown',
        durationMin: 10,
        selectedLayer: 'standard',
      },
    ];

    const plan = buildSequenceGlbRehearsalPlan(steps, exMap, 'balanced-body');
    expect(plan.frames).toHaveLength(5);
    expect(plan.apparatusSwitchCount).toBe(1);
    expect(plan.springSwitchCount).toBe(1);
    expect(plan.apparatusOrSpringSwitchCount).toBe(2);
    const filtered = filterRehearsalFramesByMode(plan, 'transitions-only');
    expect(filtered.map((f) => f.step.stepId)).toEqual(['tf-s3', 'tf-s4']);

    vi.useFakeTimers();
    try {
      render(
        <SequenceGlbRehearsalStudio
          sequenceTitle="전환 집중 필터 검증"
          steps={steps}
          exercisesById={exMap}
          reformerBrand="balanced-body"
          targetMinutes={50}
          dataTestId="test-transition-filter"
        />,
      );

      const root = screen.getByTestId('test-transition-filter');
      expect(root).toHaveAttribute('data-rehearsal-filter', 'all');
      expect(root).toHaveAttribute('data-visible-frame-count', '5');

      // Enable Transition-Focus Filter -> snaps immediately to Step 3 (Spring Switch 2R 1B -> 1B)
      fireEvent.click(screen.getByTestId('test-transition-filter-transition-filter-toggle'));
      expect(root).toHaveAttribute('data-rehearsal-filter', 'transitions-only');
      expect(root).toHaveAttribute('data-visible-frame-count', '2');
      expect(root).toHaveAttribute('data-active-step-index', '2');
      expect(screen.getByTestId('test-transition-filter-step-counter')).toHaveTextContent(
        '1 / 2전환 · 3번',
      );
      expect(screen.queryByTestId('test-transition-filter-step-chip-0')).not.toBeInTheDocument();
      expect(screen.getByTestId('test-transition-filter-step-chip-2')).toHaveTextContent(
        '스프링 전환',
      );
      expect(screen.getByTestId('test-transition-filter-step-chip-3')).toHaveTextContent(
        '기구 전환',
      );

      // Auto-advance timer (4s) -> jumps straight to Step 4 (Cadillac Apparatus Switch), skipping non-switch Step 5 on loop!
      fireEvent.click(screen.getByTestId('test-transition-filter-dwell-4s'));
      act(() => {
        vi.advanceTimersByTime(4200);
      });
      expect(root).toHaveAttribute('data-active-step-index', '3');
      expect(root).toHaveAttribute('data-active-apparatus', 'cadillac');
      expect(screen.getByTestId('test-transition-filter-step-counter')).toHaveTextContent(
        '2 / 2전환 · 4번',
      );

      act(() => {
        vi.advanceTimersByTime(4200);
      });
      // Loops cleanly back to Step 3 (skipping Step 5, Step 1, Step 2!)
      expect(root).toHaveAttribute('data-active-step-index', '2');

      // Toggle filter OFF -> restores full 5-step filmstrip while preserving current step focus
      fireEvent.click(screen.getByTestId('test-transition-filter-transition-filter-toggle'));
      expect(root).toHaveAttribute('data-rehearsal-filter', 'all');
      expect(root).toHaveAttribute('data-visible-frame-count', '5');
      expect(screen.getByTestId('test-transition-filter-step-chip-0')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('switches TV Widescreen 3D camera angles via 1~4 number keys and Bluetooth presenter B/V keys while ignoring focused inputs', () => {
    const store = usePilatesStore.getState();
    const reformerEx = store.exercises.find((item) => item.apparatus === 'reformer') ?? store.exercises[0]!;
    const steps: SequenceStep[] = [
      {
        stepId: 'tv-key-1',
        order: 1,
        blockCategory: 'warmup',
        exerciseId: reformerEx.id,
        durationMin: 5,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
    ];

    usePilatesStore.setState({
      activeTitle: '전광판 단축키 검증 수업',
      activeTargetMinutes: 50,
      activeSteps: steps,
    });

    render(<LiveStageView onOpenLogModal={vi.fn()} />);

    fireEvent.click(screen.getByTestId('live-stage-tv-mode-toggle'));
    fireEvent.click(screen.getByTestId('live-stage-tv-3d-toggle'));

    const pane = screen.getByTestId('live-stage-tv-3d-pane');
    expect(pane).toHaveAttribute('data-camera-angle', 'auto');

    fireEvent.keyDown(window, { key: '2' });
    expect(pane).toHaveAttribute('data-camera-angle', 'front');

    fireEvent.keyDown(window, { key: '3' });
    expect(pane).toHaveAttribute('data-camera-angle', 'side');

    fireEvent.keyDown(window, { key: '4' });
    expect(pane).toHaveAttribute('data-camera-angle', 'top');

    fireEvent.keyDown(window, { key: '1' });
    expect(pane).toHaveAttribute('data-camera-angle', 'auto');

    fireEvent.keyDown(window, { key: 'b' });
    expect(pane).toHaveAttribute('data-camera-angle', 'front');

    fireEvent.keyDown(window, { key: 'v' });
    expect(pane).toHaveAttribute('data-camera-angle', 'side');

    const dummyInput = document.createElement('input');
    document.body.appendChild(dummyInput);
    dummyInput.focus();
    fireEvent.keyDown(dummyInput, { key: '1', bubbles: true });
    expect(pane).toHaveAttribute('data-camera-angle', 'side');
    document.body.removeChild(dummyInput);
  });

  it('opens 1-page apparatus & spring transition cheat sheet for print/share and activates SIMD 4x Ultra PBR Boost in AtelierGlbApparatusViewport', async () => {
    const store = usePilatesStore.getState();
    const reformerEx = store.exercises.find((item) => item.apparatus === 'reformer') ?? store.exercises[0]!;
    const cadillacEx = store.exercises.find((item) => item.apparatus === 'cadillac') ?? store.exercises[1]!;
    const byId = new Map(store.exercises.map((item) => [item.id, item]));

    const steps: SequenceStep[] = [
      {
        stepId: 'cs-1',
        order: 1,
        blockCategory: 'warmup',
        exerciseId: reformerEx.id,
        durationMin: 5,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        stepId: 'cs-2',
        order: 2,
        blockCategory: 'lower-body',
        exerciseId: reformerEx.id,
        durationMin: 6,
        selectedLayer: 'standard',
        customSpringOverride: '1R 1B',
      },
      {
        stepId: 'cs-3',
        order: 3,
        blockCategory: 'upper-body',
        exerciseId: cadillacEx.id,
        durationMin: 6,
        selectedLayer: 'standard',
        customSpringOverride: '1Y',
      },
    ];

    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    render(
      <SequenceGlbRehearsalStudio
        sequenceTitle="강사 전환 치트시트 검증"
        steps={steps}
        exercisesById={byId}
        reformerBrand="balanced-body"
        targetMinutes={50}
        dataTestId="test-cheatsheet"
      />,
    );

    fireEvent.click(screen.getByTestId('test-cheatsheet-cheatsheet-toggle'));
    expect(screen.getByTestId('test-cheatsheet-cheatsheet-panel')).toBeInTheDocument();
    const table = screen.getByTestId('test-cheatsheet-cheatsheet-table');
    expect(table).toHaveTextContent('시작 세팅');
    expect(table).toHaveTextContent('스프링 전환');
    expect(table).toHaveTextContent('기구');

    fireEvent.click(screen.getByTestId('test-cheatsheet-cheatsheet-print-btn'));
    expect(printSpy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('test-cheatsheet-cheatsheet-share-btn'));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledTimes(1);
    });
    expect(writeTextMock.mock.calls[0]?.[0]).toContain('[강사용 1페이지 기구·스프링 전환 치트시트]');

    const viewport = screen.getByTestId('test-cheatsheet-viewport');
    expect(viewport).toHaveAttribute('data-quality-tier', 'standard');
    expect(viewport).toHaveAttribute('data-shader-mode', 'studio-pbr');
    expect(viewport).toHaveAttribute('data-contact-shadow', 'ambient-ao');
    const baseQuads = Number(viewport.getAttribute('data-tessellated-quads') ?? '0');
    expect(baseQuads).toBeGreaterThan(0);

    const floorQuad = buildContactSoftShadowFloorQuad('reformer');
    expect(floorQuad.materialRole).toBe('floor-shadow');
    expect(floorQuad.alpha).toBeCloseTo(0.44, 2);

    fireEvent.click(screen.getByTestId('test-cheatsheet-viewport-ultra-boost-toggle'));
    expect(viewport).toHaveAttribute('data-quality-tier', 'ultra-simd-pbr');
    expect(viewport).toHaveAttribute('data-shader-mode', 'studio-ultra-aniso-pbr');
    expect(viewport).toHaveAttribute('data-contact-shadow', 'wgsl-soft-umbra-penumbra');
    const boostedQuads = Number(viewport.getAttribute('data-tessellated-quads') ?? '0');
    expect(boostedQuads).toBe(baseQuads * 4);
    expect(screen.getByTestId('test-cheatsheet-viewport-hud-readout')).toHaveTextContent('탄성');
  });

  it('prefetches upcoming rehearsal transition 4x curved meshes in background worker so stepping forward hits O(1) worker cache', async () => {
    clearTessellationPrefetchCacheForTests();
    const store = usePilatesStore.getState();
    const reformerEx = store.exercises.find((item) => item.apparatus === 'reformer') ?? store.exercises[0]!;
    const cadillacEx = store.exercises.find((item) => item.apparatus === 'cadillac') ?? store.exercises[1]!;
    const chairEx = store.exercises.find((item) => item.apparatus === 'chair') ?? store.exercises[2]!;
    const byId = new Map(store.exercises.map((item) => [item.id, item]));

    const steps: SequenceStep[] = [
      {
        stepId: 'pf-1',
        order: 1,
        blockCategory: 'warmup',
        exerciseId: reformerEx.id,
        durationMin: 6,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        stepId: 'pf-2',
        order: 2,
        blockCategory: 'core',
        exerciseId: cadillacEx.id,
        durationMin: 8,
        selectedLayer: 'standard',
        customSpringOverride: '1B',
      },
      {
        stepId: 'pf-3',
        order: 3,
        blockCategory: 'lower-body',
        exerciseId: chairEx.id,
        durationMin: 8,
        selectedLayer: 'standard',
        customSpringOverride: '2R 1B',
      },
    ];

    render(
      <SequenceGlbRehearsalStudio
        sequenceTitle="워커 백그라운드 4x 프리페치 검증"
        steps={steps}
        exercisesById={byId}
        reformerBrand="balanced-body"
        targetMinutes={50}
        defaultUltraQualityBoost
        dataTestId="test-worker-prefetch"
      />,
    );

    const studio = screen.getByTestId('test-worker-prefetch');
    expect(Number(studio.getAttribute('data-worker-prefetched-steps') ?? '0')).toBeGreaterThanOrEqual(2);

    // Wait for background worker prefetch jobs to populate the 8-slot LRU cache
    await waitFor(() => {
      expect(getTessellationPrefetchCacheStats().prefetchedJobs).toBeGreaterThanOrEqual(2);
    });

    // Advance to Step 2 (Cadillac) -> viewport must serve O(1) prefetched 4x mesh ('worker-hit')!
    fireEvent.click(screen.getByTestId('test-worker-prefetch-next-step-btn'));
    const viewport = screen.getByTestId('test-worker-prefetch-viewport');
    expect(viewport).toHaveAttribute('data-shader-mode', 'studio-ultra-aniso-pbr');
    expect(viewport).toHaveAttribute('data-prefetch-cache', 'worker-hit');
    expect(getTessellationPrefetchCacheStats().lastMainThreadLookupMs).toBeLessThan(0.5);
  });

  it('only shows modeled spring scores and diagrams for recorded Reformer settings, not mat or missing values', async () => {
    const before = usePilatesStore.getState();
    const mat = before.exercises.find((exercise) => exercise.apparatus === 'mat')!;
    const reformer = before.exercises.find((exercise) => exercise.apparatus === 'reformer' &&
      (!exercise.requiredEquipment || exercise.requiredEquipment.join(',') === 'reformer'))!;
    const step = (exercise: PilatesExercise, override: string): SequenceStep => ({
      stepId: 'recorded-spring-boundary', order: 1, exerciseId: exercise.id,
      blockCategory: exercise.blockCategory, durationMin: 5,
      selectedLayer: 'standard', customSpringOverride: override,
    });
    const select = (exercise: PilatesExercise, override: string) => {
      act(() => usePilatesStore.setState({
        activeApparatus: exercise.apparatus, activeSteps: [step(exercise, override)],
      }));
    };
    try {
      select(mat, '3R');
      render(<SequenceStudioWorkbench onOpenYouTubePreview={() => {}} onOpenClipper={() => {}}
        onOpenLogModal={() => {}} onOpenInventory={() => {}} onStartClass={() => {}} />);
      expect(await screen.findByTestId('workbench-recorded-setup-unavailable')).toBeInTheDocument();
      expect(screen.queryByTestId('workbench-rust-grid-harmonic-score')).not.toBeInTheDocument();
      expect(screen.queryByTestId('apparatus-load-diagram-card')).not.toBeInTheDocument();
      const staleMatSteps = [step(mat, '3R'), { ...step(mat, '1B'), stepId: 'second-stale-mat' }];
      const matLookup = new Map([[mat.id, mat]]);
      expect(countSequenceSpringChanges(staleMatSteps, matLookup)).toBe(0);
      expect(summarizeSequenceSpinalAndFlowBalance(staleMatSteps, matLookup).springChangeCount).toBe(0);
      select(reformer, '');
      expect(screen.getByTestId('workbench-recorded-setup-unavailable')).toBeInTheDocument();
      expect(screen.queryByTestId('apparatus-load-diagram-card')).not.toBeInTheDocument();
      select(reformer, '2R + 1B');
      expect(screen.getByTestId('workbench-rust-grid-harmonic-score')).toBeInTheDocument();
      expect(screen.getByTestId('apparatus-load-diagram-card')).toHaveTextContent('기록 표기 2R1B');
      expect(screen.getByTestId('apparatus-load-diagram-card')).toHaveTextContent('실제 장력 미측정');
      expect(screen.getByTestId('apparatus-load-diagram-card')).not.toHaveTextContent(/\d+ N/);
    } finally {
      usePilatesStore.setState({ activeApparatus: before.activeApparatus, activeSteps: before.activeSteps });
    }
  });

  it('displays live Rust 16-shard grid quality scores in SequenceStudioWorkbench and applies 1-tap safe spring transition minimization with Undo', async () => {
    const pool = usePilatesStore.getState().exercises;
    const warmupEx =
      pool.find((ex) => ex.apparatus === 'reformer' && ex.blockCategory === 'warmup') ?? pool[0]!;
    const mainA =
      pool.find((ex) => ex.apparatus === 'reformer' && ex.id !== warmupEx.id) ?? pool[1]!;
    const mainB =
      pool.find(
        (ex) => ex.apparatus === 'reformer' && ex.id !== warmupEx.id && ex.id !== mainA.id,
      ) ?? pool[2]!;
    const mainC =
      pool.find(
        (ex) =>
          ex.apparatus === 'reformer' &&
          ex.id !== warmupEx.id &&
          ex.id !== mainA.id &&
          ex.id !== mainB.id,
      ) ?? pool[3]!;
    const mainD =
      pool.find(
        (ex) =>
          ex.apparatus === 'reformer' &&
          ex.id !== warmupEx.id &&
          ex.id !== mainA.id &&
          ex.id !== mainB.id &&
          ex.id !== mainC.id,
      ) ?? pool[4]!;
    const cooldownEx =
      pool.find((ex) => ex.apparatus === 'reformer' && ex.blockCategory === 'cooldown') ?? pool[5]!;

    const initialSteps: SequenceStep[] = [
      {
        stepId: 'grid-warm',
        order: 1,
        exerciseId: warmupEx.id,
        blockCategory: 'warmup',
        classSection: 'preparation',
        durationMin: 6,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        stepId: 'grid-m1',
        order: 2,
        exerciseId: mainA.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 7,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        stepId: 'grid-m2',
        order: 3,
        exerciseId: mainB.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 7,
        selectedLayer: 'standard',
        customSpringOverride: '1B',
      },
      {
        stepId: 'grid-m3',
        order: 4,
        exerciseId: mainC.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 7,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        stepId: 'grid-m4',
        order: 5,
        exerciseId: mainD.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 7,
        selectedLayer: 'standard',
        customSpringOverride: '1B',
      },
      {
        stepId: 'grid-cool',
        order: 6,
        exerciseId: cooldownEx.id,
        blockCategory: 'cooldown',
        classSection: 'cooldown',
        durationMin: 6,
        selectedLayer: 'standard',
        customSpringOverride: '1Y',
      },
    ];

    usePilatesStore.setState({
      activeSequenceId: 'wb-rust-grid-seq-1',
      activeTitle: '워크벤치 16샤드 그리드 전환 최적화 수업',
      activeApparatus: 'reformer',
      activeTargetMinutes: 50,
      undoStack: [],
      redoStack: [],
      activeSteps: initialSteps,
    });

    render(
      <SequenceStudioWorkbench
        onOpenYouTubePreview={() => {}}
        onOpenClipper={() => {}}
        onOpenLogModal={() => {}}
        onOpenInventory={() => {}}
        onStartClass={() => {}}
      />,
    );

    const bar = await screen.findByTestId('workbench-rust-grid-quality-bar');
    expect(bar).toBeInTheDocument();
    expect(screen.getByTestId('workbench-rust-grid-total-score')).toHaveTextContent('수업 구성 점수');
    expect(screen.getByTestId('workbench-rust-grid-plane-score')).toHaveTextContent('척추 움직임');
    expect(screen.getByTestId('workbench-rust-grid-harmonic-score')).toHaveTextContent(
      '스프링 전환 점수',
    );
    expect(screen.getByTestId('workbench-rust-grid-cache-pill')).toHaveTextContent('분석 결과');

    const optimizeBtn = screen.getByTestId('workbench-rust-grid-optimize-btn');
    expect(optimizeBtn).toHaveTextContent('스프링 전환');
    fireEvent.click(optimizeBtn);

    const optimizedSteps = usePilatesStore.getState().activeSteps;
    // Warm-up first step & cool-down last step MUST be preserved
    expect(optimizedSteps[0]?.stepId).toBe('grid-warm');
    expect(optimizedSteps.at(-1)?.stepId).toBe('grid-cool');
    expect(usePilatesStore.getState().undoStack.length).toBe(1);

    // After 1-tap optimization, optimal pill replaces button
    await waitFor(() => {
      expect(screen.getByTestId('workbench-rust-grid-optimal-pill')).toHaveTextContent(
        '지금 순서를 유지해도 좋아요',
      );
    });

    // Single Undo restores original step order intact
    fireEvent.click(screen.getByRole('button', { name: '마지막 편집 되돌리기' }));
    expect(usePilatesStore.getState().activeSteps.map((st) => st.stepId)).toEqual(
      initialSteps.map((st) => st.stepId),
    );
  });

  it('prefetches upcoming 4x curved meshes off-thread in LiveStageView PIP and TV Widescreen 3D viewer and hits zero-copy worker-vbo cache in < 0.5ms', async () => {
    clearTessellationPrefetchCacheForTests();
    const catalog = usePilatesStore.getState().exercises;
    const reformerPool = catalog.filter((ex) => ex.apparatus === 'reformer');
    const ex1 = reformerPool[0]!;
    const ex2 = reformerPool[1]!;
    const ex3 = reformerPool[2]!;

    const stageSteps: SequenceStep[] = [
      {
        stepId: 'live-pf-1',
        order: 1,
        exerciseId: ex1.id,
        blockCategory: ex1.blockCategory,
        durationMin: 4,
        selectedLayer: 'standard',
        customSpringOverride: '2R1B',
      },
      {
        stepId: 'live-pf-2',
        order: 2,
        exerciseId: ex2.id,
        blockCategory: ex2.blockCategory,
        durationMin: 5,
        selectedLayer: 'standard',
        customSpringOverride: '1R',
      },
      {
        stepId: 'live-pf-3',
        order: 3,
        exerciseId: ex3.id,
        blockCategory: ex3.blockCategory,
        durationMin: 4,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
    ];

    usePilatesStore.setState({
      activeSequenceId: 'live-stage-prefetch-seq',
      activeTitle: '라이브 스테이지 3D 프리페치 검증',
      activeApparatus: 'reformer',
      activeTargetMinutes: 50,
      activeSteps: stageSteps,
    });

    render(<LiveStageView onOpenLogModal={() => {}} />);

    // 1. Open LiveStage 3D PIP and toggle 4x PBR Boost
    fireEvent.click(screen.getByTestId('live-stage-glb-pip-toggle'));
    const pipAside = await screen.findByTestId('live-stage-glb-pip');
    expect(pipAside).toHaveAttribute('data-worker-prefetched-steps', '2');

    fireEvent.click(screen.getByTestId('live-stage-glb-pip-ultra-boost-toggle'));
    const pipViewport = screen.getByTestId('live-stage-glb-pip-viewport');
    expect(pipViewport).toHaveAttribute('data-quality-tier', 'ultra-simd-pbr');
    // Frame 0 uses zero-copy direct-packed Float32Array (no StudioQuadFace[] unpacking)
    expect(['zero-copy-packed-f32', 'zero-copy-worker-vbo']).toContain(
      pipViewport.getAttribute('data-gpu-upload-path'),
    );

    await waitFor(() => {
      expect(getTessellationPrefetchCacheStats().prefetchedJobs).toBeGreaterThanOrEqual(2);
    });

    // Advance LiveStage to Step 2 -> must immediately hit worker-prefetched zero-copy VBO in < 0.5ms!
    fireEvent.click(screen.getByRole('button', { name: '다음 동작' }));
    await waitFor(() => {
      expect(screen.getByTestId('live-stage-glb-pip-viewport')).toHaveAttribute(
        'data-prefetch-cache',
        'worker-hit',
      );
    });
    expect(screen.getByTestId('live-stage-glb-pip-viewport')).toHaveAttribute(
      'data-gpu-upload-path',
      'zero-copy-worker-vbo',
    );
    expect(getTessellationPrefetchCacheStats().lastMainThreadLookupMs).toBeLessThan(0.5);

    // 2. Open TV Widescreen 3D viewer and enable 4x PBR Boost -> Step 3 already prefetched!
    fireEvent.click(screen.getByTestId('live-stage-tv-mode-toggle'));
    fireEvent.click(screen.getByTestId('live-stage-tv-switch-3d-toggle'));
    const tvPane = await screen.findByTestId('live-stage-tv-3d-pane');
    expect(tvPane).toHaveAttribute('data-worker-prefetched-steps', '1');

    fireEvent.click(screen.getByTestId('live-stage-tv-3d-ultra-boost-toggle'));
    await waitFor(() => {
      expect(screen.getByTestId('live-stage-tv-3d-viewport')).toHaveAttribute(
        'data-quality-tier',
        'ultra-simd-pbr',
      );
    });

    // Advance to Step 3 -> TV Widescreen 3D viewport also hits worker-prefetched zero-copy VBO!
    fireEvent.click(screen.getByRole('button', { name: '다음 동작' }));
    await waitFor(() => {
      expect(screen.getByTestId('live-stage-tv-3d-viewport')).toHaveAttribute(
        'data-prefetch-cache',
        'worker-hit',
      );
    });
    expect(screen.getByTestId('live-stage-tv-3d-viewport')).toHaveAttribute(
      'data-gpu-upload-path',
      'zero-copy-worker-vbo',
    );
    expect(getTessellationPrefetchCacheStats().lastMainThreadLookupMs).toBeLessThan(0.5);
  });

  it('inserts a missing spinal movement plane in 1 tap from the Workbench Rust 16-Shard Grid bar with zero extra spring transitions and full Undo', async () => {
    const catalog = usePilatesStore.getState().exercises;
    const byId = new Map(catalog.map((ex) => [ex.id, ex]));
    const flexionOnlyReformer = catalog.filter(
      (ex) =>
        ex.apparatus === 'reformer' &&
        !ex.spinalPlanes.includes('extension') &&
        !ex.spinalPlanes.includes('lateral') &&
        !ex.spinalPlanes.includes('rotation'),
    );
    expect(flexionOnlyReformer.length).toBeGreaterThanOrEqual(4);

    const warmEx = flexionOnlyReformer[0]!;
    const mainA = flexionOnlyReformer[1]!;
    const mainB = flexionOnlyReformer[2]!;
    const coolEx = flexionOnlyReformer[3]!;

    const initialSteps: SequenceStep[] = [
      {
        stepId: 'plane-warm',
        order: 1,
        exerciseId: warmEx.id,
        blockCategory: 'warmup',
        classSection: 'preparation',
        durationMin: 5,
        selectedLayer: 'standard',
        locked: true,
        customSpringOverride: '2R',
      },
      {
        stepId: 'plane-main-1',
        order: 2,
        exerciseId: mainA.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 6,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        stepId: 'plane-main-2',
        order: 3,
        exerciseId: mainB.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 6,
        selectedLayer: 'standard',
        customSpringOverride: '1R',
      },
      {
        stepId: 'plane-cool',
        order: 4,
        exerciseId: coolEx.id,
        blockCategory: 'cooldown',
        classSection: 'cooldown',
        durationMin: 5,
        selectedLayer: 'standard',
        customSpringOverride: '1R',
      },
    ];

    const beforeSummary = summarizeSequenceSpinalAndFlowBalance(initialSteps, byId);
    expect(beforeSummary.coveredPlanesCount).toBeLessThan(4);
    const beforeSpringChanges = countSequenceSpringChanges(initialSteps, byId);

    const rec = recommendZeroSwitchMissingSpinalPlaneInsertion({
      steps: initialSteps,
      exercisesById: byId,
      candidatePool: catalog,
    });
    expect(rec).not.toBeNull();
    expect(rec!.afterSpringChanges).toBeLessThanOrEqual(beforeSpringChanges);

    usePilatesStore.setState({
      activeSequenceId: 'wb-missing-plane-1tap-seq',
      activeTitle: '부족 척추 평면 1탭 무전환 보완 테스트',
      activeApparatus: 'reformer',
      activeTargetMinutes: 50,
      undoStack: [],
      redoStack: [],
      activeSteps: initialSteps,
    });

    render(
      <SequenceStudioWorkbench
        onOpenYouTubePreview={() => {}}
        onOpenClipper={() => {}}
        onOpenLogModal={() => {}}
        onOpenInventory={() => {}}
        onStartClass={() => {}}
      />,
    );

    const fillPlaneBtn = await screen.findByTestId('workbench-rust-grid-fill-plane-btn');
    expect(fillPlaneBtn).toHaveTextContent('보완');
    expect(fillPlaneBtn).toHaveTextContent('추가 교체 없음');
    expect(Number(fillPlaneBtn.getAttribute('data-spring-delta'))).toBeLessThanOrEqual(0);

    fireEvent.click(fillPlaneBtn);

    const updatedSteps = usePilatesStore.getState().activeSteps;
    expect(updatedSteps.length).toBe(initialSteps.length + 1);
    // Warm-up step 0 and Cool-down final step preserved
    expect(updatedSteps[0]?.stepId).toBe('plane-warm');
    expect(updatedSteps.at(-1)?.stepId).toBe('plane-cool');

    const fullMap = new Map(usePilatesStore.getState().exercises.map((ex) => [ex.id, ex]));
    const afterSummary = summarizeSequenceSpinalAndFlowBalance(updatedSteps, fullMap);
    expect(afterSummary.coveredPlanesCount).toBeGreaterThan(beforeSummary.coveredPlanesCount);
    expect(countSequenceSpringChanges(updatedSteps, fullMap)).toBeLessThanOrEqual(
      beforeSpringChanges,
    );

    // Single Undo restores original 4-step sequence cleanly
    fireEvent.click(screen.getByRole('button', { name: '마지막 편집 되돌리기' }));
    expect(usePilatesStore.getState().activeSteps.map((st) => st.stepId)).toEqual(
      initialSteps.map((st) => st.stepId),
    );
  });

  it('prefetches lead 2 sequence step 4x curved meshes on pointer-hover in ClassBinderView and InstructorScheduleView before opening 3D rehearsal modal', async () => {
    const exLead0 = INITIAL_EXERCISES.find((ex) => ex.apparatus === 'reformer')!;
    const exLead1 = INITIAL_EXERCISES.find((ex) => ex.apparatus === 'cadillac')!;
    const exTail2 = INITIAL_EXERCISES.find((ex) => ex.apparatus === 'chair')!;

    const leadSteps: SequenceStep[] = [
      {
        stepId: 'rest-skip-0',
        order: 1,
        kind: 'rest',
        exerciseId: '__rest__',
        blockCategory: 'warmup',
        durationMin: 1,
        selectedLayer: 'standard',
      },
      {
        stepId: 'lead-step-1',
        order: 2,
        exerciseId: exLead0.id,
        blockCategory: exLead0.blockCategory,
        durationMin: 15,
        selectedLayer: 'standard',
      },
      {
        stepId: 'lead-step-2',
        order: 3,
        exerciseId: exLead1.id,
        blockCategory: exLead1.blockCategory,
        durationMin: 17,
        selectedLayer: 'standard',
      },
      {
        stepId: 'tail-step-3',
        order: 4,
        exerciseId: exTail2.id,
        blockCategory: exTail2.blockCategory,
        durationMin: 17,
        selectedLayer: 'standard',
      },
    ];

    const savedSeqId = 'seq-hover-prefetch-binder';
    const prevState = usePilatesStore.getState();

    usePilatesStore.setState({
      savedSequences: [
        {
          id: savedSeqId,
          title: '선행 프리페치 리포머 시퀀스',
          subtitle: '포인터 호버 2단계 4x 곡면 프리페치 검증',
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['코어'],
          taughtCount: 0,
          steps: leadSteps,
          createdAt: '2026-04-20T08:00:00.000Z',
          updatedAt: '2026-04-20T08:00:00.000Z',
        },
        ...prevState.savedSequences,
      ],
      instructorSchedule: {
        ...prevState.instructorSchedule,
        locations: [
          {
            id: 'loc-hover-1',
            alias: '송파 아틀리에 1관',
            equipmentIds: ['reformer', 'cadillac', 'chair', 'mat'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-hover-1',
            title: '오전 리포머 코어 플로우',
            participantAlias: '소그룹 4인',
            locationId: 'loc-hover-1',
            startDate: '2026-12-14',
            startTime: '10:00',
            endTime: '10:50',
            recurrence: 'once',
            weekdays: [],
            linkSavedSequenceId: savedSeqId,
            notes: '',
          },
        ],
        exceptions: [],
      },
    });

    try {
      clearTessellationPrefetchCacheForTests();
      const { unmount: unmountBinder } = render(<ClassBinderView onOpenLogModal={() => {}} />);

      const binderRehearsalBtn = await screen.findByTestId(
        `binder-saved-3d-rehearsal-btn-${savedSeqId}`,
      );
      fireEvent.pointerEnter(binderRehearsalBtn);

      const key0 = resolveViewportPrefetchCacheKeyFast({ exercise: exLead0, autoPlay: true });
      const key1 = resolveViewportPrefetchCacheKeyFast({ exercise: exLead1, autoPlay: true });
      const key2 = resolveViewportPrefetchCacheKeyFast({ exercise: exTail2, autoPlay: true });

      await waitFor(() => {
        expect(hasPrefetchedTessellation(key0)).toBe(true);
        expect(hasPrefetchedTessellation(key1)).toBe(true);
      });
      // Capped strictly at lead 2 non-rest steps while skipping leading rest step
      expect(hasPrefetchedTessellation(key2)).toBe(false);
      expect(getTessellationPrefetchCacheStats().size).toBe(2);

      unmountBinder();

      // Frame-0 mount of 3D rehearsal viewport hits worker cache immediately
      const { unmount: unmountViewport } = render(
        <AtelierGlbApparatusViewport
          exercise={exLead0}
          defaultAutoPlay
          defaultUltraQualityBoost
          dataTestId="binder-prefetched-viewport"
        />,
      );
      const vpRoot = screen.getByTestId('binder-prefetched-viewport');
      expect(vpRoot.getAttribute('data-prefetch-cache')).toBe('worker-hit');
      expect(vpRoot.getAttribute('data-gpu-upload-path')).toBe('zero-copy-worker-vbo');
      unmountViewport();

      // Now verify InstructorScheduleView card hover also prefetches lead 2 steps
      clearTessellationPrefetchCacheForTests();
      expect(getTessellationPrefetchCacheStats().size).toBe(0);

      const { unmount: unmountSchedule } = render(<InstructorScheduleView today="2026-12-14" />);
      const scheduleCard = await screen.findByLabelText('오전 리포머 코어 플로우 오전 10:00');
      fireEvent.pointerEnter(scheduleCard);

      await waitFor(() => {
        expect(hasPrefetchedTessellation(key0)).toBe(true);
        expect(hasPrefetchedTessellation(key1)).toBe(true);
      });
      expect(hasPrefetchedTessellation(key2)).toBe(false);
      unmountSchedule();

      // Direct helper idempotency check
      clearTessellationPrefetchCacheForTests();
      const scheduledKeys = prefetchSequenceLeadMeshesOffThread({
        steps: leadSteps,
        exercisesById: new Map(INITIAL_EXERCISES.map((ex) => [ex.id, ex])),
        maxLeadSteps: 2,
      });
      expect(scheduledKeys).toEqual([key0, key1]);
    } finally {
      usePilatesStore.setState({
        savedSequences: prevState.savedSequences,
        instructorSchedule: prevState.instructorSchedule,
      });
    }
  });

  it('diagnoses skewed anterior/posterior chain or missing unilateral balance in SequenceStudioWorkbench Rust 16-shard quality bar and inserts a 1-tap zero-switch movement with single-step Undo', async () => {
    const fullCatalog = usePilatesStore.getState().exercises;
    const reformerAnteriorBilateral = fullCatalog.filter((ex) => {
      if (ex.apparatus !== 'reformer') return false;
      const c = classifyExerciseMuscleChains(ex);
      return c.anterior && !c.posterior && !c.unilateral;
    });
    const reformerPosteriorBilateral = fullCatalog.filter((ex) => {
      if (ex.apparatus !== 'reformer') return false;
      const c = classifyExerciseMuscleChains(ex);
      return c.posterior && !c.unilateral;
    });
    expect(reformerAnteriorBilateral.length).toBeGreaterThanOrEqual(3);
    expect(reformerPosteriorBilateral.length).toBeGreaterThanOrEqual(2);

    const warmEx =
      reformerAnteriorBilateral.find((ex) => ex.blockCategory === 'warmup') ??
      reformerAnteriorBilateral[0]!;
    const mainA = reformerAnteriorBilateral[1] ?? reformerAnteriorBilateral[0]!;
    const mainB = reformerAnteriorBilateral[2] ?? reformerAnteriorBilateral[0]!;
    const coolEx =
      reformerAnteriorBilateral.find((ex) => ex.blockCategory === 'cooldown') ??
      reformerAnteriorBilateral.at(-1)!;

    const skewedSteps: SequenceStep[] = [
      {
        stepId: 'chain-warm',
        order: 1,
        exerciseId: warmEx.id,
        blockCategory: warmEx.blockCategory,
        durationMin: 8,
        selectedLayer: 'standard',
      },
      {
        stepId: 'chain-main-1',
        order: 2,
        exerciseId: mainA.id,
        blockCategory: mainA.blockCategory,
        durationMin: 14,
        selectedLayer: 'standard',
      },
      {
        stepId: 'chain-main-2',
        order: 3,
        exerciseId: mainB.id,
        blockCategory: mainB.blockCategory,
        durationMin: 14,
        selectedLayer: 'standard',
      },
      {
        stepId: 'chain-cool',
        order: 4,
        exerciseId: coolEx.id,
        blockCategory: coolEx.blockCategory,
        durationMin: 8,
        selectedLayer: 'standard',
      },
    ];

    const fullMap = new Map(fullCatalog.map((ex) => [ex.id, ex]));
    const beforeSummary = summarizeSequenceSpinalAndFlowBalance(skewedSteps, fullMap);
    expect(beforeSummary.chainImbalanceKind).toBe('needs-posterior');
    expect(beforeSummary.posteriorChainCount).toBe(0);

    const beforeSpringChanges = countSequenceSpringChanges(skewedSteps, fullMap);
    const rec = recommendZeroSwitchChainOrUnilateralInsertion({
      steps: skewedSteps,
      exercisesById: fullMap,
      candidatePool: fullCatalog,
    });
    expect(rec).not.toBeNull();
    expect(rec!.imbalanceKind).toBe('needs-posterior');
    expect(rec!.afterSpringChanges - rec!.beforeSpringChanges).toBeLessThanOrEqual(0);
    expect(rec!.afterSpringChanges).toBeLessThanOrEqual(beforeSpringChanges);

    // Also verify unilateral imbalance recommender equips sideMode: 'left-then-right'
    const bilateralOnlySteps: SequenceStep[] = [
      {
        stepId: 'bi-1',
        order: 1,
        exerciseId: reformerAnteriorBilateral[0]!.id,
        blockCategory: reformerAnteriorBilateral[0]!.blockCategory,
        durationMin: 10,
        selectedLayer: 'standard',
      },
      {
        stepId: 'bi-2',
        order: 2,
        exerciseId: reformerPosteriorBilateral[0]!.id,
        blockCategory: reformerPosteriorBilateral[0]!.blockCategory,
        durationMin: 12,
        selectedLayer: 'standard',
      },
      {
        stepId: 'bi-3',
        order: 3,
        exerciseId: reformerAnteriorBilateral[1]!.id,
        blockCategory: reformerAnteriorBilateral[1]!.blockCategory,
        durationMin: 12,
        selectedLayer: 'standard',
      },
      {
        stepId: 'bi-4',
        order: 4,
        exerciseId: reformerPosteriorBilateral[1]!.id,
        blockCategory: reformerPosteriorBilateral[1]!.blockCategory,
        durationMin: 10,
        selectedLayer: 'standard',
      },
    ];
    const uniSummary = summarizeSequenceSpinalAndFlowBalance(bilateralOnlySteps, fullMap);
    expect(uniSummary.chainImbalanceKind).toBe('needs-unilateral');
    const uniRec = recommendZeroSwitchChainOrUnilateralInsertion({
      steps: bilateralOnlySteps,
      exercisesById: fullMap,
      candidatePool: fullCatalog,
    });
    expect(uniRec).not.toBeNull();
    expect(uniRec!.imbalanceKind).toBe('needs-unilateral');
    expect(uniRec!.afterSpringChanges - uniRec!.beforeSpringChanges).toBeLessThanOrEqual(0);
    const insertedUniStep = uniRec!.afterSteps.find((s) => s.stepId === uniRec!.insertedStepId);
    expect(insertedUniStep?.sideMode).toBe('left-then-right');

    const prevActiveSteps = usePilatesStore.getState().activeSteps;
    const prevUndoStack = usePilatesStore.getState().undoStack;
    usePilatesStore.setState({
      activeSteps: skewedSteps,
      ownedEquipment: ['reformer', 'mat'],
      undoStack: [],
      redoStack: [],
    });

    try {
      render(
        <SequenceStudioWorkbench
          onOpenYouTubePreview={() => {}}
          onOpenClipper={() => {}}
          onOpenLogModal={() => {}}
          onOpenInventory={() => {}}
          onStartClass={() => {}}
        />,
      );

      const chainPill = await screen.findByTestId('workbench-rust-grid-chain-pill');
      expect(chainPill.getAttribute('data-chain-imbalance')).toBe('needs-posterior');

      const fillChainBtn = await screen.findByTestId('workbench-rust-grid-fill-chain-btn');
      expect(fillChainBtn.getAttribute('data-imbalance-kind')).toBe('needs-posterior');
      expect(fillChainBtn).toHaveTextContent('보완');
      expect(fillChainBtn).toHaveTextContent('추가 교체 없음');
      expect(Number(fillChainBtn.getAttribute('data-spring-delta'))).toBeLessThanOrEqual(0);

      act(() => {
        fireEvent.click(fillChainBtn);
      });

      const afterSteps = usePilatesStore.getState().activeSteps;
      expect(afterSteps.length).toBe(skewedSteps.length + 1);
      expect(afterSteps[0]?.stepId).toBe('chain-warm');
      expect(afterSteps.at(-1)?.stepId).toBe('chain-cool');
      expect(countSequenceSpringChanges(afterSteps, fullMap)).toBeLessThanOrEqual(
        beforeSpringChanges,
      );

      const afterSummary = summarizeSequenceSpinalAndFlowBalance(afterSteps, fullMap);
      expect(afterSummary.posteriorChainCount).toBeGreaterThan(beforeSummary.posteriorChainCount);

      // Single Undo restores original 4-step sequence cleanly
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: '마지막 편집 되돌리기' }));
      });
      expect(usePilatesStore.getState().activeSteps.map((st) => st.stepId)).toEqual(
        skewedSteps.map((st) => st.stepId),
      );
    } finally {
      usePilatesStore.setState({
        activeSteps: prevActiveSteps,
        undoStack: prevUndoStack,
      });
    }
  });

  it('simultaneously optimizes anterior/posterior chain alternation and inter-apparatus spring transitions in 1 tap from GroupStationWorkbenchSetupCard with single-step Undo', async () => {
    const fullCatalog = usePilatesStore.getState().exercises;
    const refAnt = fullCatalog.find((ex) => {
      if (ex.apparatus !== 'reformer' || ex.blockCategory === 'warmup' || ex.blockCategory === 'cooldown') return false;
      const c = classifyExerciseMuscleChains(ex);
      return c.anterior && !c.posterior;
    })!;
    const refPost = fullCatalog.find((ex) => {
      if (
        ex.apparatus !== 'reformer' ||
        ex.blockCategory === 'warmup' ||
        ex.blockCategory === 'cooldown' ||
        ex.springs !== refAnt.springs
      )
        return false;
      const c = classifyExerciseMuscleChains(ex);
      return c.posterior && !c.anterior;
    }) ?? fullCatalog.find((ex) => {
      if (ex.apparatus !== 'reformer' || ex.blockCategory === 'warmup' || ex.blockCategory === 'cooldown') return false;
      const c = classifyExerciseMuscleChains(ex);
      return c.posterior && !c.anterior;
    })!;
    const chairAnt = fullCatalog.find((ex) => {
      if (ex.apparatus !== 'chair' || ex.blockCategory === 'warmup' || ex.blockCategory === 'cooldown') return false;
      const c = classifyExerciseMuscleChains(ex);
      return c.anterior && !c.posterior;
    })!;
    const chairPost = fullCatalog.find((ex) => {
      if (ex.apparatus !== 'chair' || ex.blockCategory === 'warmup' || ex.blockCategory === 'cooldown') return false;
      const c = classifyExerciseMuscleChains(ex);
      return c.posterior && !c.anterior;
    })!;
    const warmRef = fullCatalog.find((ex) => ex.apparatus === 'reformer' && ex.blockCategory === 'warmup')!;
    const coolChair = fullCatalog.find((ex) => ex.apparatus === 'chair' && ex.blockCategory === 'cooldown') ??
      fullCatalog.find((ex) => ex.blockCategory === 'cooldown')!;

    // Deliberately ping-pong apparatus (reformer -> chair -> reformer -> chair) AND stack Anterior back-to-back then Posterior back-to-back
    const pingPongSteps: SequenceStep[] = [
      {
        stepId: 'gs-warm-0',
        order: 1,
        exerciseId: warmRef.id,
        blockCategory: 'warmup',
        classSection: 'preparation',
        durationMin: 6,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        stepId: 'gs-main-ref-ant',
        order: 2,
        exerciseId: refAnt.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 9,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        stepId: 'gs-main-chair-ant',
        order: 3,
        exerciseId: chairAnt.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 9,
        selectedLayer: 'standard',
        customSpringOverride: '1R',
      },
      {
        stepId: 'gs-main-ref-post',
        order: 4,
        exerciseId: refPost.id,
        blockCategory: 'lower-body',
        classSection: 'main',
        durationMin: 9,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        stepId: 'gs-main-chair-post',
        order: 5,
        exerciseId: chairPost.id,
        blockCategory: 'lower-body',
        classSection: 'main',
        durationMin: 9,
        selectedLayer: 'standard',
        customSpringOverride: '1R',
      },
      {
        stepId: 'gs-cool-5',
        order: 6,
        exerciseId: coolChair.id,
        blockCategory: 'cooldown',
        classSection: 'cooldown',
        durationMin: 8,
        selectedLayer: 'standard',
        customSpringOverride: '1R',
      },
    ];

    const fullMap = new Map(fullCatalog.map((ex) => [ex.id, ex]));
    const plan = optimizeGroupStationChainAndSpringOrder({
      steps: pingPongSteps,
      exercisesById: fullMap,
    });
    expect(plan.canOptimize).toBe(true);
    expect(plan.afterTotalSwitches).toBeLessThan(plan.beforeTotalSwitches);
    expect(plan.afterChainStreakCount).toBeLessThanOrEqual(plan.beforeChainStreakCount);
    expect(plan.afterJointScore).toBeGreaterThan(plan.beforeJointScore);
    expect(plan.optimizedSteps[0]?.stepId).toBe('gs-warm-0');
    expect(plan.optimizedSteps.at(-1)?.stepId).toBe('gs-cool-5');

    const prevActiveSteps = usePilatesStore.getState().activeSteps;
    const prevUndoStack = usePilatesStore.getState().undoStack;
    usePilatesStore.setState({
      activeSteps: pingPongSteps,
      ownedEquipment: ['reformer', 'chair', 'mat'],
      undoStack: [],
      redoStack: [],
    });

    try {
      render(
        <SequenceStudioWorkbench
          onOpenYouTubePreview={() => {}}
          onOpenClipper={() => {}}
          onOpenLogModal={() => {}}
          onOpenInventory={() => {}}
          onStartClass={() => {}}
        />,
      );

      const jointPill = await screen.findByTestId('group-station-joint-balance-pill');
      expect(jointPill.getAttribute('data-can-optimize')).toBe('true');

      const reorderBtn = await screen.findByTestId('group-station-joint-reorder-btn');
      expect(reorderBtn).toHaveTextContent('체인·스프링 동시 1탭 재배치');
      expect(Number(reorderBtn.getAttribute('data-switch-delta'))).toBeGreaterThan(0);

      act(() => {
        fireEvent.click(reorderBtn);
      });

      const reordered = usePilatesStore.getState().activeSteps;
      expect(reordered).toHaveLength(pingPongSteps.length);
      expect(reordered[0]?.stepId).toBe('gs-warm-0');
      expect(reordered.at(-1)?.stepId).toBe('gs-cool-5');

      const afterPlan = optimizeGroupStationChainAndSpringOrder({
        steps: reordered,
        exercisesById: fullMap,
      });
      expect(afterPlan.beforeTotalSwitches).toBe(plan.afterTotalSwitches);
      expect(afterPlan.canOptimize).toBe(false);

      // Single Undo restores exact original 6-step ping-pong order
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: '마지막 편집 되돌리기' }));
      });
      expect(usePilatesStore.getState().activeSteps.map((st) => st.stepId)).toEqual(
        pingPongSteps.map((st) => st.stepId),
      );
    } finally {
      usePilatesStore.setState({
        activeSteps: prevActiveSteps,
        undoStack: prevUndoStack,
      });
    }
  });

  it('renders real-time 4-station anterior/posterior chain activation badge and next spring transition preview HUD in LiveStageView TV Widescreen group class mode and couples viewport floor shadow to carriage/pitch', async () => {
    const fullCatalog = usePilatesStore.getState().exercises;
    const refAnt = fullCatalog.find((ex) => {
      if (ex.apparatus !== 'reformer') return false;
      const c = classifyExerciseMuscleChains(ex);
      return c.anterior && !c.posterior;
    })!;
    const refPost = fullCatalog.find((ex) => {
      if (ex.apparatus !== 'reformer') return false;
      const c = classifyExerciseMuscleChains(ex);
      return c.posterior && !c.anterior;
    })!;

    const stageSteps: SequenceStep[] = [
      {
        stepId: 'tv-hud-step-1',
        order: 1,
        exerciseId: refAnt.id,
        blockCategory: refAnt.blockCategory,
        durationMin: 10,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        stepId: 'tv-hud-step-2',
        order: 2,
        exerciseId: refPost.id,
        blockCategory: refPost.blockCategory,
        durationMin: 10,
        selectedLayer: 'standard',
        customSpringOverride: '1B',
      },
    ];

    const hudModel = buildLiveStageTvGroupStationHudModel({
      activeStep: stageSteps[0]!,
      activeExercise: refAnt,
      upcomingStep: stageSteps[1]!,
      upcomingExercise: refPost,
      remainingSec: 14,
    });
    expect(hudModel.chainKind).toBe('anterior');
    expect(hudModel.chainBadgeKo).toContain('앞쪽 중심');
    expect(hudModel.nextSwitchChanged).toBe(true);
    expect(hudModel.nextSwitchUrgent).toBe(true);
    expect(hudModel.nextSwitchHeadlineKo).toContain('2R → 1B');
    expect(hudModel.stations).toHaveLength(4);

    const prevState = usePilatesStore.getState();
    window.sessionStorage.clear();
    usePilatesStore.setState({
      activeSequenceId: 'tv-group-hud-seq',
      activeTitle: '그룹 4스테이션 전광판 HUD 수업',
      activeSteps: stageSteps,
      activeTargetGroupId: 'grp-tv-4station',
      classGroups: [
        {
          id: 'grp-tv-4station',
          name: '오전 4:1 기구 그룹반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '월·수·금 10:00',
          notes: '',
        },
        ...prevState.classGroups,
      ],
    });

    try {
      const { unmount: unmountStage } = render(<LiveStageView onOpenLogModal={() => {}} />);
      const tvToggle = await screen.findByTestId('live-stage-tv-mode-toggle');
      fireEvent.click(tvToggle);

      const hudRoot = await screen.findByTestId('live-stage-tv-group-station-hud');
      expect(hudRoot.getAttribute('data-chain-kind')).toBe('anterior');
      expect(hudRoot.getAttribute('data-next-spring-changed')).toBe('true');

      const chainBadge = screen.getByTestId('live-stage-tv-active-chain-badge');
      expect(chainBadge).toHaveTextContent('앞쪽 중심');

      const nextSpringHud = screen.getByTestId('live-stage-tv-next-spring-hud');
      expect(nextSpringHud.getAttribute('data-switch-changed')).toBe('true');
      expect(nextSpringHud).toHaveTextContent('2R → 1B');

      const stationGrid = screen.getByTestId('live-stage-tv-group-4station-grid');
      expect(stationGrid).toBeInTheDocument();
      expect(screen.getByTestId('live-stage-tv-station-card-station-1')).toHaveTextContent(
        '1번 기구',
      );
      expect(screen.getByTestId('live-stage-tv-station-card-station-4')).toHaveTextContent(
        '4번 기구',
      );

      // Toggling 4-station HUD button collapses/expands the 4-station cards while keeping top chain & spring HUD
      fireEvent.click(screen.getByTestId('live-stage-tv-group-hud-toggle'));
      expect(screen.queryByTestId('live-stage-tv-group-4station-grid')).toBeNull();
      expect(screen.getByTestId('live-stage-tv-active-chain-badge')).toBeInTheDocument();
      unmountStage();

      // Verify AtelierGlbApparatusViewport dynamic shadow coupling attributes update between Start and Hold snaps
      const { unmount: unmountVp } = render(
        <AtelierGlbApparatusViewport
          exercise={refAnt}
          defaultUltraQualityBoost
          dataTestId="dynamic-shadow-vp"
        />,
      );
      const vp = screen.getByTestId('dynamic-shadow-vp');
      expect(vp.getAttribute('data-contact-shadow')).toBe('wgsl-soft-umbra-penumbra');
      expect(vp.getAttribute('data-shadow-coupling')).toBe('wgsl-carriage-pitch-ellipse');

      fireEvent.click(screen.getByTestId('dynamic-shadow-vp-snap-start-btn'));
      const startShift = Number(vp.getAttribute('data-shadow-shift-x'));
      const startMajor = Number(vp.getAttribute('data-shadow-major-scale'));

      fireEvent.click(screen.getByTestId('dynamic-shadow-vp-snap-hold-btn'));
      const holdShift = Number(vp.getAttribute('data-shadow-shift-x'));
      const holdMajor = Number(vp.getAttribute('data-shadow-major-scale'));

      expect(holdShift).toBeGreaterThan(startShift);
      expect(holdMajor).toBeGreaterThan(startMajor);
      unmountVp();
    } finally {
      usePilatesStore.setState({
        activeSequenceId: prevState.activeSequenceId,
        activeTitle: prevState.activeTitle,
        activeSteps: prevState.activeSteps,
        activeTargetGroupId: prevState.activeTargetGroupId,
        classGroups: prevState.classGroups,
      });
    }
  });

  it('controls LiveStageView TV 4-station HUD fold/expand and instant next-spring-transition TTS briefing via Bluetooth presenter shortcuts (F5/H, S/[/F8) and voice commands', async () => {
    expect(parseLiveRemoteKey({ key: 'F5', code: 'F5' })?.kind).toBe('toggle-tv-station-hud');
    expect(parseLiveRemoteKey({ key: 'h', code: 'KeyH' })?.kind).toBe('toggle-tv-station-hud');
    expect(parseLiveRemoteKey({ key: 's', code: 'KeyS' })?.kind).toBe('speak-next-spring');
    expect(parseLiveRemoteKey({ key: '[', code: 'BracketLeft' })?.kind).toBe('speak-next-spring');
    expect(parseLiveRemoteKey({ key: 'F8', code: 'F8' })?.kind).toBe('speak-next-spring');
    expect(parseLiveVoiceCommand('4스테이션 허드 펼쳐')?.kind).toBe('toggle-tv-station-hud');
    expect(parseLiveVoiceCommand('다음 스프링 안내 읽어 줘')?.kind).toBe('speak-next-spring');
    expect(
      LIVE_HANDSFREE_COMMAND_GUIDE.some((g) => g.categoryKo === 'TV 전광판·음성 브리핑'),
    ).toBe(true);

    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const prevState = usePilatesStore.getState();
    const prevSpeechSynthesis = window.speechSynthesis;
    const prevUtterance = window.SpeechSynthesisUtterance;
    const spokenUtterances: string[] = [];

    class MockUtterance {
      text: string;
      lang = 'ko-KR';
      rate = 1;
      voice: SpeechSynthesisVoice | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    const mockSynth = {
      cancel: vi.fn(),
      speak: vi.fn((u: { text: string }) => {
        spokenUtterances.push(u.text);
      }),
      getVoices: vi.fn(() => [
        {
          name: 'Yuna',
          lang: 'ko-KR',
          localService: true,
          default: true,
          voiceURI: 'Yuna',
        } as SpeechSynthesisVoice,
      ]),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: mockSynth,
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      writable: true,
      value: MockUtterance,
    });

    const steps: SequenceStep[] = [
      {
        kind: 'exercise',
        stepId: 'bt-hud-1',
        order: 1,
        exerciseId: refAnt.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 2,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        kind: 'rest',
        stepId: 'bt-hud-rest',
        order: 2,
        exerciseId: '',
        blockCategory: 'core',
        durationMin: 1,
        selectedLayer: 'standard',
      },
      {
        kind: 'exercise',
        stepId: 'bt-hud-2',
        order: 3,
        exerciseId: refPost.id,
        blockCategory: 'extension',
        classSection: 'main',
        durationMin: 2,
        selectedLayer: 'standard',
        customSpringOverride: '1B',
      },
      {
        kind: 'exercise',
        stepId: 'bt-hud-3',
        order: 4,
        exerciseId: refAnt.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 2,
        selectedLayer: 'standard',
        customSpringOverride: '1Y',
      },
    ];

    usePilatesStore.setState({
      activeSequenceId: 'seq-bt-presenter',
      activeTitle: '블루투스 프레젠터 4스테이션 테스트',
      activeSteps: steps,
      activeTargetGroupId: 'grp-bt-4',
      classGroups: [
        {
          id: 'grp-bt-4',
          name: '오전 4:1 리포머 그룹',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '화·목 10:00',
          notes: '',
        },
      ],
    });

    try {
      const { unmount } = render(<LiveStageView onOpenLogModal={() => {}} />);
      expect(screen.queryByTestId('live-stage-tv-companion-board')).toBeNull();

      // Bluetooth presenter F5 opens TV Widescreen Mode AND expands 4-station HUD grid
      fireEvent.keyDown(window, { key: 'F5', code: 'F5' });
      expect(await screen.findByTestId('live-stage-tv-companion-board')).toBeInTheDocument();
      expect(screen.getByTestId('live-stage-tv-group-4station-grid')).toBeInTheDocument();

      // Pressing H folds 4-station grid while keeping TV Widescreen companion board open
      fireEvent.keyDown(window, { key: 'h', code: 'KeyH' });
      expect(screen.queryByTestId('live-stage-tv-group-4station-grid')).toBeNull();
      expect(screen.getByTestId('live-stage-tv-companion-board')).toBeInTheDocument();

      // Pressing F5 expands 4-station grid back
      fireEvent.keyDown(window, { key: 'F5', code: 'F5' });
      expect(screen.getByTestId('live-stage-tv-group-4station-grid')).toBeInTheDocument();

      // Pressing S triggers instant Next-Spring-Transition Korean TTS playback
      fireEvent.keyDown(window, { key: 's', code: 'KeyS' });
      expect(spokenUtterances.length).toBe(1);
      expect(spokenUtterances[0]).toContain('2R에서 1B로 적혀 있어요');
      expect(spokenUtterances[0]).toContain(refPost.nameKo);
      expect(screen.getByTestId('live-stage-tv-last-spring-tts')).toHaveTextContent(
        '2R에서 1B로 적혀 있어요',
      );

      // Focused input element strictly suppresses presenter shortcut keys
      const tempInput = document.createElement('input');
      document.body.appendChild(tempInput);
      tempInput.focus();
      fireEvent.keyDown(tempInput, { key: 's', code: 'KeyS', bubbles: true });
      expect(spokenUtterances.length).toBe(1);
      document.body.removeChild(tempInput);

      // 1-tap HUD button also triggers TTS playback
      const ttsBtn = screen.getByTestId('live-stage-tv-next-spring-tts-btn');
      expect(ttsBtn.getAttribute('data-shortcut-key')).toBe('S');
      fireEvent.click(ttsBtn);
      expect(spokenUtterances.length).toBe(2);
      expect(ttsBtn.getAttribute('data-tts-count')).toBe('2');

      // Verify formatter handles spring-unchanged case cleanly
      const unchangedBriefing = buildLiveStageNextSpringVoiceBriefingKo(
        buildLiveStageTvGroupStationHudModel({
          activeStep: steps[0]!,
          activeExercise: refAnt,
          upcomingStep: { ...steps[2]!, customSpringOverride: '2R' },
          upcomingExercise: refPost,
          remainingSec: 30,
        }),
      );
      expect(unchangedBriefing).toContain('같은 표기');
      expect(unchangedBriefing).not.toMatch(/유지|같은 장력/);

      // The same presenter and TV paths during a rest must announce the first
      // motion after the rest, never the following movement.
      fireEvent.click(screen.getByTestId('live-thumb-next-step'));
      const restBoard = screen.getByTestId('live-stage-tv-companion-board');
      expect(restBoard).toHaveAttribute('data-tv-rest-preview', 'next-step');
      const restHud = screen.getByTestId('live-stage-tv-next-spring-hud');
      expect(restHud).toHaveTextContent('휴식 뒤 ' + refPost.nameKo);
      expect(restHud).toHaveTextContent('1B');
      expect(restHud).not.toHaveTextContent('1Y');
      expect(restHud).toHaveAttribute('data-switch-urgent', 'false');
      fireEvent.keyDown(window, { key: 's', code: 'KeyS' });
      expect(spokenUtterances).toHaveLength(3);
      expect(spokenUtterances[2]).toContain('휴식 뒤 ' + refPost.nameKo);
      expect(spokenUtterances[2]).toContain('1B');
      expect(spokenUtterances[2]).not.toContain('1Y');

      unmount();
    } finally {
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        writable: true,
        value: prevSpeechSynthesis,
      });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        configurable: true,
        writable: true,
        value: prevUtterance,
      });
      usePilatesStore.setState({
        activeSequenceId: prevState.activeSequenceId,
        activeTitle: prevState.activeTitle,
        activeSteps: prevState.activeSteps,
        activeTargetGroupId: prevState.activeTargetGroupId,
        classGroups: prevState.classGroups,
      });
    }
  });

  it('auto-aggregates executed anterior/posterior chain ratios and apparatus/spring transition efficiency into both post-class Group Observation Summary Notes and Class History Records, and feeds forward into next-class station setup', async () => {
    const exercisesById = new Map(INITIAL_EXERCISES.map((ex) => [ex.id, ex]));
    const refAnt1 =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refAnt2 =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior && ex.id !== refAnt1.id;
      }) ?? refAnt1;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[1]!;

    const sessionSteps: SequenceStep[] = [
      {
        kind: 'exercise',
        stepId: 'post-agg-1',
        order: 1,
        exerciseId: refAnt1.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 4,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        kind: 'exercise',
        stepId: 'post-agg-2',
        order: 2,
        exerciseId: refAnt2.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 4,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        kind: 'exercise',
        stepId: 'post-agg-3',
        order: 3,
        exerciseId: refPost.id,
        blockCategory: 'extension',
        classSection: 'main',
        durationMin: 2,
        selectedLayer: 'standard',
        customSpringOverride: '1B',
      },
    ];

    const analytics = computeSessionChainAndTransitionAnalytics({
      steps: sessionSteps,
      exercisesById,
    });
    expect(analytics.executedExerciseCount).toBe(3);
    expect(analytics.anteriorRatioPct + analytics.posteriorRatioPct).toBe(100);
    expect(analytics.anteriorRatioPct).toBe(80);
    expect(analytics.posteriorRatioPct).toBe(20);
    expect(analytics.chainBalanceFocus).toBe('anterior-dominant');
    expect(analytics.springSwitchCount).toBe(1);
    expect(analytics.apparatusSwitchCount).toBe(0);
    expect(analytics.transitionEfficiencyScore).toBeGreaterThanOrEqual(70);
    expect(analytics.transitionEfficiencyScore).toBeLessThan(100);
    expect(analytics.nextClassChainRecommendationKo).toContain('후면 체인');

    const prevState = usePilatesStore.getState();
    const prevObsRaw = window.localStorage.getItem(GROUP_OBSERVATION_STORAGE_KEY);
    window.localStorage.removeItem(GROUP_OBSERVATION_STORAGE_KEY);

    usePilatesStore.setState({
      activeSequenceId: 'seq-post-class-agg',
      activeTitle: '저녁 4:1 체인·전환 집계 수업',
      activeSteps: sessionSteps,
      activeTargetGroupId: 'grp-evening-4',
      historyLogs: [],
      classGroups: [
        {
          id: 'grp-evening-4',
          name: '저녁 4:1 그룹반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '월·수 19:00',
          notes: '',
        },
      ],
    });

    try {
      const onCloseModal = vi.fn();
      const { unmount: unmountLog } = render(
        <LogSessionModal
          sequenceId="seq-post-class-agg"
          onClose={onCloseModal}
          context={{
            actualDurationSec: 600,
            stepsSnapshot: sessionSteps,
            sequenceTitle: '저녁 4:1 체인·전환 집계 수업',
            taughtStepIds: ['post-agg-1', 'post-agg-2', 'post-agg-3'],
          }}
        />,
      );

      const banner = screen.getByTestId('log-session-chain-efficiency-banner');
      expect(banner.getAttribute('data-anterior-pct')).toBe('80');
      expect(banner.getAttribute('data-posterior-pct')).toBe('20');
      expect(banner.getAttribute('data-group-observation-sync')).toBe('true');

      const submitBtn = screen.getByRole('button', { name: /수업 기록 저장/ });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(onCloseModal).toHaveBeenCalledTimes(1);
      });
      unmountLog();

      // 1) Verify ClassHistoryLog persisted sessionAnalytics
      const savedHistory = usePilatesStore.getState().historyLogs[0];
      expect(savedHistory).toBeDefined();
      expect(savedHistory?.sessionAnalytics?.anteriorRatioPct).toBe(80);
      expect(savedHistory?.sessionAnalytics?.posteriorRatioPct).toBe(20);
      expect(savedHistory?.sessionAnalytics?.transitionEfficiencyScore).toBe(
        analytics.transitionEfficiencyScore,
      );

      // 2) Verify post-class GroupSessionObservationReport persisted sessionAnalytics
      const savedObsReports = loadGroupObservationLocalHistory();
      expect(savedObsReports.length).toBe(1);
      const latestReport = savedObsReports[0]!;
      expect(latestReport.sessionAnalytics?.anteriorRatioPct).toBe(80);
      expect(latestReport.sessionAnalytics?.posteriorRatioPct).toBe(20);
      expect(latestReport.sessionAnalytics?.transitionEfficiencyScore).toBe(
        analytics.transitionEfficiencyScore,
      );
      expect(latestReport.clipboardTextKo).toContain('전·후면 체인 80:20');
      expect(latestReport.markdownReportKo).toContain('전·후면 체인 80:20');

      // 3) Verify GroupObservationHistoryPanel displays persisted chain & transition badge
      const { unmount: unmountObsPanel } = render(<GroupObservationHistoryPanel />);
      const obsBadge = screen.getByTestId(`binder-obs-chain-efficiency-${latestReport.id}`);
      expect(obsBadge.getAttribute('data-anterior-pct')).toBe('80');
      expect(obsBadge).toHaveTextContent('80:20');
      unmountObsPanel();

      // 4) Verify GroupStationWorkbenchSetupCard surfaces closed-loop next-class carryover recommendation
      const { unmount: unmountSetupCard } = render(
        <GroupStationWorkbenchSetupCard
          activeSteps={sessionSteps}
          exercisesById={exercisesById}
        />,
      );
      const carryover = screen.getByTestId('group-station-prev-session-chain-carryover');
      expect(carryover).toHaveTextContent('전면 우세 (80:20)');
      expect(carryover).toHaveTextContent('후면 체인');
      unmountSetupCard();

      // 5) Verify ClassBinderView completed history tab displays persisted chain & transition badge
      usePilatesStore.setState({ activeTab: 'history' });
      const { unmount: unmountBinder } = render(
        <ClassBinderView view="history" onOpenLogModal={() => {}} />,
      );
      const historyBadges = await screen.findAllByTestId('binder-history-chain-efficiency-badge');
      expect(historyBadges[0]?.getAttribute('data-anterior-pct')).toBe('80');
      expect(historyBadges[0]).toHaveTextContent('전·후면 체인 80:20');
      unmountBinder();
    } finally {
      if (prevObsRaw === null) {
        window.localStorage.removeItem(GROUP_OBSERVATION_STORAGE_KEY);
      } else {
        window.localStorage.setItem(GROUP_OBSERVATION_STORAGE_KEY, prevObsRaw);
      }
      usePilatesStore.setState({
        activeTab: prevState.activeTab,
        activeSequenceId: prevState.activeSequenceId,
        activeTitle: prevState.activeTitle,
        activeSteps: prevState.activeSteps,
        activeTargetGroupId: prevState.activeTargetGroupId,
        historyLogs: prevState.historyLogs,
        classGroups: prevState.classGroups,
      });
    }
  });

  it('renders 4-week group anterior/posterior chain ratio stacked bars and apparatus/spring transition efficiency trend SVG in ClassBinderView completed class statistics', async () => {
    const exercisesById = new Map(INITIAL_EXERCISES.map((ex) => [ex.id, ex]));
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const makeAnalytics = (anteriorPct: number, efficiencyScore: number) => ({
      executedExerciseCount: 4,
      executedDurationSec: 1200,
      anteriorStepCount: 2,
      posteriorStepCount: 2,
      coActivationStepCount: 0,
      unilateralStepCount: 1,
      anteriorRatioPct: anteriorPct,
      posteriorRatioPct: 100 - anteriorPct,
      chainBalanceFocus:
        anteriorPct >= 62
          ? ('anterior-dominant' as const)
          : 100 - anteriorPct >= 62
            ? ('posterior-dominant' as const)
            : ('balanced' as const),
      chainBalanceLabelKo: `전·후면 (${anteriorPct}:${100 - anteriorPct})`,
      apparatusSwitchCount: 0,
      springSwitchCount: efficiencyScore >= 90 ? 0 : 2,
      totalTransitionCount: efficiencyScore >= 90 ? 0 : 2,
      chainStreakCount: 0,
      transitionEfficiencyScore: efficiencyScore,
      efficiencyGradeKo:
        efficiencyScore >= 88 ? ('최적 흐름' as const) : ('안정 흐름' as const),
      nextClassChainRecommendationKo: '전·후면 체인 활성 균형 양호',
      summaryLineKo: `전·후면 체인 ${anteriorPct}:${100 - anteriorPct} · 기구·스프링 전환 효율 ${efficiencyScore}점`,
    });

    const anchorDate = new Date('2026-12-14T10:00:00Z');
    const dayMs = 24 * 60 * 60 * 1000;
    const logs = [
      {
        id: 'log-w1-morning',
        sequenceId: 'seq-1',
        sequenceTitle: '3주 전 오전 수업',
        groupId: 'grp-morning',
        groupName: '오전 A반',
        taughtAt: new Date(anchorDate.getTime() - 24 * dayMs).toISOString(),
        apparatus: 'reformer' as const,
        level: '1.5' as const,
        exerciseIds: [refAnt.id, refPost.id],
        rating: 4 as const,
        intensity: 'moderate' as const,
        instructorReflection: '3주 전 기록',
        sessionAnalytics: makeAnalytics(72, 70),
      },
      {
        id: 'log-w3-morning',
        sequenceId: 'seq-2',
        sequenceTitle: '1주 전 오전 수업',
        groupId: 'grp-morning',
        groupName: '오전 A반',
        taughtAt: new Date(anchorDate.getTime() - 9 * dayMs).toISOString(),
        apparatus: 'reformer' as const,
        level: '1.5' as const,
        exerciseIds: [refAnt.id, refPost.id],
        rating: 5 as const,
        intensity: 'moderate' as const,
        instructorReflection: '1주 전 기록',
        sessionAnalytics: makeAnalytics(58, 84),
      },
      {
        id: 'log-w4-morning',
        sequenceId: 'seq-3',
        sequenceTitle: '최근 1주 오전 수업',
        groupId: 'grp-morning',
        groupName: '오전 A반',
        taughtAt: new Date(anchorDate.getTime() - 1 * dayMs).toISOString(),
        apparatus: 'reformer' as const,
        level: '1.5' as const,
        exerciseIds: [refAnt.id, refPost.id],
        rating: 5 as const,
        intensity: 'moderate' as const,
        instructorReflection: '최근 1주 기록',
        sessionAnalytics: makeAnalytics(52, 94),
      },
      {
        id: 'log-w4-evening',
        sequenceId: 'seq-4',
        sequenceTitle: '최근 1주 저녁 수업',
        groupId: 'grp-evening',
        groupName: '저녁 B반',
        taughtAt: new Date(anchorDate.getTime() - 2 * dayMs).toISOString(),
        apparatus: 'reformer' as const,
        level: '1.5' as const,
        exerciseIds: [refPost.id],
        rating: 5 as const,
        intensity: 'intense' as const,
        instructorReflection: '저녁 후면 집중',
        sessionAnalytics: makeAnalytics(30, 88),
      },
    ];

    const morningTrend = buildFourWeekGroupChainEfficiencyTrend({
      logs,
      exercisesById,
      groupId: 'grp-morning',
      now: anchorDate,
    });
    expect(morningTrend.totalSessionsInWindow).toBe(3);
    expect(morningTrend.buckets[0].avgAnteriorPct).toBe(72);
    expect(morningTrend.buckets[3].avgAnteriorPct).toBe(52);
    expect(morningTrend.efficiencyDeltaPt).toBe(24);

    const prevState = usePilatesStore.getState();
    usePilatesStore.setState({
      historyLogs: logs,
      classGroups: [
        {
          id: 'grp-morning',
          name: '오전 A반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '월·수 10:00',
          notes: '',
        },
        {
          id: 'grp-evening',
          name: '저녁 B반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '화·목 19:00',
          notes: '',
        },
      ],
    });

    try {
      const { unmount } = render(
        <ClassBinderView view="history" onOpenLogModal={() => {}} />,
      );
      const chart = await screen.findByTestId('binder-4week-chain-efficiency-chart');
      expect(chart.getAttribute('data-total-sessions')).toBe('4');
      expect(screen.getByTestId('binder-4week-efficiency-line-svg')).toBeInTheDocument();

      // Filter directly to grp-morning via the chart group select
      const groupSelect = screen.getByTestId('binder-4week-group-select');
      fireEvent.change(groupSelect, { target: { value: 'grp-morning' } });
      expect(chart.getAttribute('data-selected-group')).toBe('grp-morning');
      expect(chart.getAttribute('data-total-sessions')).toBe('3');
      expect(chart.getAttribute('data-efficiency-delta')).toBe('24');
      expect(screen.getByTestId('binder-4week-efficiency-delta-badge')).toHaveTextContent(
        '+24점 향상',
      );
      expect(
        screen.getByTestId('binder-4week-chain-row-w1').getAttribute('data-anterior-pct'),
      ).toBe('72');
      expect(
        screen.getByTestId('binder-4week-chain-row-w4').getAttribute('data-anterior-pct'),
      ).toBe('52');

      // Switch to grp-evening
      fireEvent.change(groupSelect, { target: { value: 'grp-evening' } });
      expect(chart.getAttribute('data-total-sessions')).toBe('1');
      expect(
        screen.getByTestId('binder-4week-chain-row-w4').getAttribute('data-anterior-pct'),
      ).toBe('30');
      unmount();
    } finally {
      usePilatesStore.setState({
        historyLogs: prevState.historyLogs,
        classGroups: prevState.classGroups,
      });
    }
  });

  it('embeds non-medical anterior/posterior chain balance and core/alignment coaching summary into MemberFeedbackCardModal preview, Canvas PNG image, and KakaoTalk share text', async () => {
    const exercisesById = new Map(INITIAL_EXERCISES.map((ex) => [ex.id, ex]));
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const steps: SequenceStep[] = [
      {
        kind: 'exercise',
        stepId: 'fb-chain-1',
        order: 1,
        exerciseId: refAnt.id,
        blockCategory: refAnt.blockCategory,
        durationMin: 6,
        selectedLayer: 'standard',
      },
      {
        kind: 'exercise',
        stepId: 'fb-chain-2',
        order: 2,
        exerciseId: refPost.id,
        blockCategory: refPost.blockCategory,
        durationMin: 4,
        selectedLayer: 'standard',
      },
    ];

    const draft = buildMemberFeedbackDraft({
      sequenceTitle: '오늘의 체인 밸런스 리포머',
      steps,
      exercisesById,
      apparatus: 'reformer',
      dateLabel: '2026.12.14 (월)',
    });
    expect(draft.chainAlignmentSummary.anteriorRatioPct).toBe(60);
    expect(draft.chainAlignmentSummary.posteriorRatioPct).toBe(40);
    expect(draft.chainAlignmentSummary.balanceBadgeKo).toContain('전·후면 체인 60:40');
    expect(draft.chainAlignmentSummary.coreAlignmentPointKo.length).toBeGreaterThan(10);

    // Verify KakaoTalk shared text contains the chain balance & alignment section
    const kakaoText = formatMemberFeedbackKakaoText(draft);
    expect(kakaoText).toContain('■ 오늘의 체인 밸런스 & 코어·정렬 포인트');
    expect(kakaoText).toContain('전·후면 체인 60:40');
    expect(kakaoText).toContain(draft.chainAlignmentSummary.coreAlignmentPointKo);

    // Verify Canvas 2D renderer draws the chain balance badge onto the exported card image
    const drawnTexts: string[] = [];
    const fakeCanvas = document.createElement('canvas');
    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textBaseline: 'top',
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      clip: vi.fn(),
      drawImage: vi.fn(),
      fillText: vi.fn((txt: string) => {
        drawnTexts.push(txt);
      }),
      measureText: vi.fn((txt: string) => ({ width: txt.length * 12 })),
    } as unknown as CanvasRenderingContext2D;
    vi.spyOn(fakeCanvas, 'getContext').mockReturnValue(mockCtx);
    await renderMemberFeedbackCardToCanvas(fakeCanvas, draft, {
      imageLoader: async () => null,
    });
    expect(drawnTexts.some((t) => t.includes('전·후면 체인 60:40'))).toBe(true);

    // Verify MemberFeedbackCardModal live preview renders chain alignment card
    const { unmount } = render(
      <MemberFeedbackCardModal
        embedded
        sequenceTitle="오늘의 체인 밸런스 리포머"
        steps={steps}
        exercisesById={exercisesById}
        apparatus="reformer"
        dateLabel="2026.12.14 (월)"
      />,
    );
    const previewStrip = screen.getByTestId('feedback-preview-chain-alignment');
    expect(previewStrip.getAttribute('data-anterior-pct')).toBe('60');
    expect(previewStrip.getAttribute('data-posterior-pct')).toBe('40');
    expect(previewStrip).toHaveTextContent('전·후면 체인 60:40');
    unmount();
  });

  it('inserts a zero-spring-switch deficit chain movement in 1 tap from GroupStationWorkbenchSetupCard carryover banner inside SequenceStudioWorkbench with single-step Undo', async () => {
    const exercisesById = new Map(INITIAL_EXERCISES.map((ex) => [ex.id, ex]));
    const refAnt1 =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost1 =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[1]!;

    const prevObsRaw = window.localStorage.getItem(GROUP_OBSERVATION_STORAGE_KEY);
    window.localStorage.removeItem(GROUP_OBSERVATION_STORAGE_KEY);
    const prevState = usePilatesStore.getState();

    // Seed previous group observation report with anterior-heavy 85:15 -> deficit chain is 'posterior'
    const priorSteps: SequenceStep[] = [
      {
        kind: 'exercise',
        stepId: 'prior-ant-1',
        order: 1,
        exerciseId: refAnt1.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 8.5,
        selectedLayer: 'standard',
        customSpringOverride: '1R 1B',
      },
      {
        kind: 'exercise',
        stepId: 'prior-post-1',
        order: 2,
        exerciseId: refPost1.id,
        blockCategory: 'extension',
        classSection: 'main',
        durationMin: 1.5,
        selectedLayer: 'standard',
        customSpringOverride: '1R 1B',
      },
    ];
    const seededReport = buildPostClassGroupObservationReport({
      sequenceTitle: '직전 전면 집중 그룹 수업',
      executedSteps: priorSteps,
      exercisesById,
    });
    saveGroupObservationToLocalHistory(seededReport);

    // Current new draft starts balanced (1 anterior + 1 posterior on 1R 1B) -> still offers carryover posterior fill!
    const currentDraftSteps: SequenceStep[] = [
      {
        kind: 'exercise',
        stepId: 'cur-draft-1',
        order: 1,
        exerciseId: refAnt1.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 4,
        selectedLayer: 'standard',
        customSpringOverride: '1R 1B',
      },
      {
        kind: 'exercise',
        stepId: 'cur-draft-2',
        order: 2,
        exerciseId: refPost1.id,
        blockCategory: 'extension',
        classSection: 'main',
        durationMin: 4,
        selectedLayer: 'standard',
        customSpringOverride: '1R 1B',
      },
    ];

    usePilatesStore.setState({
      activeSequenceId: 'seq-carryover-1tap',
      activeTitle: '다음 수업 이월 보완 초안',
      activeApparatus: 'reformer',
      activeSteps: currentDraftSteps,
      undoStack: [],
      redoStack: [],
    });

    try {
      const beforeChanges = countSequenceSpringChanges(currentDraftSteps, exercisesById);
      const { unmount } = render(
        <SequenceStudioWorkbench
          onOpenYouTubePreview={() => {}}
          onOpenClipper={() => {}}
          onOpenLogModal={() => {}}
          onOpenInventory={() => {}}
          onStartClass={() => {}}
        />,
      );

      const carryoverBanner = await screen.findByTestId(
        'group-station-prev-session-chain-carryover',
      );
      expect(carryoverBanner.getAttribute('data-carryover-deficit-chain')).toBe('posterior');

      const fillBtn = screen.getByTestId('group-station-carryover-fill-btn');
      expect(fillBtn.getAttribute('data-target-chain')).toBe('posterior');
      expect(Number(fillBtn.getAttribute('data-spring-switch-delta'))).toBeLessThanOrEqual(0);

      const recommendedId = fillBtn.getAttribute('data-recommended-exercise-id') ?? '';
      expect(recommendedId.length).toBeGreaterThan(0);

      act(() => {
        fireEvent.click(fillBtn);
      });

      const afterSteps = usePilatesStore.getState().activeSteps;
      expect(afterSteps.length).toBe(currentDraftSteps.length + 1);
      expect(afterSteps.some((st) => st.exerciseId === recommendedId)).toBe(true);

      const updatedLookup = new Map(usePilatesStore.getState().exercises.map((e) => [e.id, e]));
      const insertedEx = updatedLookup.get(recommendedId);
      if (insertedEx) {
        expect(classifyExerciseMuscleChains(insertedEx).posterior).toBe(true);
      }
      const afterChanges = countSequenceSpringChanges(afterSteps, updatedLookup);
      expect(afterChanges).toBeLessThanOrEqual(beforeChanges);

      // Single-step Undo restores exact 2-step draft
      act(() => {
        usePilatesStore.getState().undoSequence();
      });
      expect(usePilatesStore.getState().activeSteps.map((s) => s.stepId)).toEqual([
        'cur-draft-1',
        'cur-draft-2',
      ]);

      unmount();
    } finally {
      if (prevObsRaw === null) {
        window.localStorage.removeItem(GROUP_OBSERVATION_STORAGE_KEY);
      } else {
        window.localStorage.setItem(GROUP_OBSERVATION_STORAGE_KEY, prevObsRaw);
      }
      usePilatesStore.setState({
        activeSequenceId: prevState.activeSequenceId,
        activeTitle: prevState.activeTitle,
        activeApparatus: prevState.activeApparatus,
        activeSteps: prevState.activeSteps,
        undoStack: prevState.undoStack,
        redoStack: prevState.redoStack,
      });
    }
  });

  it('auto-calibrates 4-week progressive curriculum chain ratios and spring clustering in CurriculumProgressionSheet when selecting a group with recent 4-week imbalance', async () => {
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[1]!;

    const prevState = usePilatesStore.getState();
    const nowIso = new Date().toISOString();

    usePilatesStore.setState({
      classGroups: [
        {
          id: 'grp-ant-skew',
          name: '전면 누적 오전반',
          type: 'group',
          defaultLevel: '1.0',
          scheduleLabel: '월·수 10:00',
          notes: '',
        },
        {
          id: 'grp-post-skew',
          name: '후면 누적 저녁반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '화·목 19:00',
          notes: '',
        },
      ],
      historyLogs: [
        {
          id: 'hist-cal-ant',
          sequenceId: 'seq-cal-1',
          sequenceTitle: '전면 집중 기록',
          groupId: 'grp-ant-skew',
          groupName: '전면 누적 오전반',
          taughtAt: nowIso,
          apparatus: 'reformer',
          level: '1.0',
          exerciseIds: [refAnt.id],
          rating: 4,
          intensity: 'moderate',
          instructorReflection: '전면 위주 진행',
          sessionAnalytics: {
            executedExerciseCount: 5,
            executedDurationSec: 1500,
            anteriorStepCount: 4,
            posteriorStepCount: 1,
            coActivationStepCount: 0,
            unilateralStepCount: 1,
            anteriorRatioPct: 82,
            posteriorRatioPct: 18,
            chainBalanceFocus: 'anterior-dominant',
            chainBalanceLabelKo: '전면 우세 (82:18)',
            apparatusSwitchCount: 0,
            springSwitchCount: 3,
            totalTransitionCount: 3,
            chainStreakCount: 2,
            transitionEfficiencyScore: 68,
            efficiencyGradeKo: '전환 개선 권장',
            nextClassChainRecommendationKo: '후면 체인 보강 권장',
            summaryLineKo: '전·후면 체인 82:18 · 전환 효율 68점',
          },
        },
        {
          id: 'hist-cal-post',
          sequenceId: 'seq-cal-2',
          sequenceTitle: '후면 집중 기록',
          groupId: 'grp-post-skew',
          groupName: '후면 누적 저녁반',
          taughtAt: nowIso,
          apparatus: 'reformer',
          level: '1.5',
          exerciseIds: [refPost.id],
          rating: 5,
          intensity: 'moderate',
          instructorReflection: '후면 위주 진행',
          sessionAnalytics: {
            executedExerciseCount: 5,
            executedDurationSec: 1500,
            anteriorStepCount: 1,
            posteriorStepCount: 4,
            coActivationStepCount: 0,
            unilateralStepCount: 1,
            anteriorRatioPct: 22,
            posteriorRatioPct: 78,
            chainBalanceFocus: 'posterior-dominant',
            chainBalanceLabelKo: '후면 우세 (22:78)',
            apparatusSwitchCount: 0,
            springSwitchCount: 0,
            totalTransitionCount: 0,
            chainStreakCount: 1,
            transitionEfficiencyScore: 94,
            efficiencyGradeKo: '최적 흐름',
            nextClassChainRecommendationKo: '전면 코어 보강 권장',
            summaryLineKo: '전·후면 체인 22:78 · 전환 효율 94점',
          },
        },
      ],
    });

    try {
      const { unmount } = render(<CurriculumProgressionSheet />);
      const banner = screen.getByTestId('curriculum-4week-calibration-banner');
      expect(banner.getAttribute('data-calibration-applied')).toBe('true');
      expect(banner.getAttribute('data-compensation-target')).toBe('posterior');
      expect(banner.getAttribute('data-spring-cluster-boost')).toBe('true');

      const w1PostWhenPosteriorBoost = Number(
        screen.getByTestId('curriculum-week-chain-badge-1').getAttribute('data-posterior-pct'),
      );
      expect(w1PostWhenPosteriorBoost).toBeGreaterThanOrEqual(50);

      // Switch group to grp-post-skew -> flips calibration target to anterior!
      fireEvent.change(screen.getByTestId('curriculum-group-select'), {
        target: { value: 'grp-post-skew' },
      });
      expect(banner.getAttribute('data-compensation-target')).toBe('anterior');
      expect(banner.getAttribute('data-spring-cluster-boost')).toBe('false');

      const w1AntWhenAnteriorBoost = Number(
        screen.getByTestId('curriculum-week-chain-badge-1').getAttribute('data-anterior-pct'),
      );
      expect(w1AntWhenAnteriorBoost).toBeGreaterThanOrEqual(50);
      expect(100 - w1AntWhenAnteriorBoost).toBeLessThan(w1PostWhenPosteriorBoost);
      unmount();
    } finally {
      usePilatesStore.setState({
        classGroups: prevState.classGroups,
        historyLogs: prevState.historyLogs,
      });
    }
  });

  it('displays prior-session anterior/posterior chain ratio and today compensation focus badge on scheduled group class cards in InstructorScheduleView while omitting 1:1 private lessons', async () => {
    const prevState = usePilatesStore.getState();
    const refAnt = INITIAL_EXERCISES[0]!;

    usePilatesStore.setState({
      classGroups: [
        {
          id: 'grp-sched-evening',
          name: '화·목 저녁 그룹반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '화·목 19:00',
          notes: '',
        },
        {
          id: 'grp-sched-private',
          name: '개인 프라이빗 01',
          type: 'private',
          defaultLevel: '1.0',
          scheduleLabel: '월 14:00',
          notes: '',
        },
      ],
      historyLogs: [
        {
          id: 'hist-sched-grp',
          sequenceId: 'seq-sched-1',
          sequenceTitle: '직전 저녁 그룹 수업',
          groupId: 'grp-sched-evening',
          groupName: '화·목 저녁 그룹반',
          taughtAt: '2026-12-12T10:00:00.000Z',
          apparatus: 'reformer',
          level: '1.5',
          exerciseIds: [refAnt.id],
          rating: 5,
          intensity: 'moderate',
          instructorReflection: '전면 집중',
          sessionAnalytics: {
            executedExerciseCount: 4,
            executedDurationSec: 1200,
            anteriorStepCount: 3,
            posteriorStepCount: 1,
            coActivationStepCount: 0,
            unilateralStepCount: 1,
            anteriorRatioPct: 78,
            posteriorRatioPct: 22,
            chainBalanceFocus: 'anterior-dominant',
            chainBalanceLabelKo: '전면 우세 (78:22)',
            apparatusSwitchCount: 0,
            springSwitchCount: 1,
            totalTransitionCount: 1,
            chainStreakCount: 1,
            transitionEfficiencyScore: 86,
            efficiencyGradeKo: '안정 흐름',
            nextClassChainRecommendationKo: '후면 체인 보강 권장',
            summaryLineKo: '전·후면 체인 78:22 · 전환 효율 86점',
          },
        },
        {
          id: 'hist-sched-priv',
          sequenceId: 'seq-sched-2',
          sequenceTitle: '직전 개인 수업',
          groupId: 'grp-sched-private',
          groupName: '개인 프라이빗 01',
          taughtAt: '2026-12-12T05:00:00.000Z',
          apparatus: 'reformer',
          level: '1.0',
          exerciseIds: [refAnt.id],
          rating: 5,
          intensity: 'relaxed',
          instructorReflection: '개인 레슨',
          sessionAnalytics: {
            executedExerciseCount: 3,
            executedDurationSec: 900,
            anteriorStepCount: 3,
            posteriorStepCount: 0,
            coActivationStepCount: 0,
            unilateralStepCount: 0,
            anteriorRatioPct: 90,
            posteriorRatioPct: 10,
            chainBalanceFocus: 'anterior-dominant',
            chainBalanceLabelKo: '전면 우세 (90:10)',
            apparatusSwitchCount: 0,
            springSwitchCount: 0,
            totalTransitionCount: 0,
            chainStreakCount: 2,
            transitionEfficiencyScore: 88,
            efficiencyGradeKo: '최적 흐름',
            nextClassChainRecommendationKo: '후면 체인 보강 권장',
            summaryLineKo: '전·후면 체인 90:10 · 전환 효율 88점',
          },
        },
      ],
      instructorSchedule: {
        ...prevState.instructorSchedule,
        locations: [
          {
            id: 'loc-sched-carry',
            alias: '송파 아틀리에 본관',
            equipmentIds: ['reformer', 'cadillac', 'chair', 'mat'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-sched-grp',
            title: '저녁 4:1 리포머 클래스',
            participantAlias: '화·목 저녁 그룹반',
            locationId: 'loc-sched-carry',
            startDate: '2026-12-14',
            startTime: '19:00',
            endTime: '19:50',
            recurrence: 'once',
            weekdays: [],
            notes: '',
          },
          {
            id: 'cls-sched-priv',
            title: '오후 1:1 개인 레슨',
            participantAlias: '개인 프라이빗 01',
            locationId: 'loc-sched-carry',
            startDate: '2026-12-14',
            startTime: '14:00',
            endTime: '14:50',
            recurrence: 'once',
            weekdays: [],
            notes: '',
          },
        ],
        exceptions: [],
      },
    });

    try {
      const { unmount } = render(<InstructorScheduleView today="2026-12-14" />);
      const carryoverBadges = await screen.findAllByTestId('schedule-group-chain-carryover-badge');
      expect(carryoverBadges).toHaveLength(1);
      expect(carryoverBadges[0]?.getAttribute('data-prior-anterior-pct')).toBe('78');
      expect(carryoverBadges[0]?.getAttribute('data-prior-posterior-pct')).toBe('22');
      expect(carryoverBadges[0]?.getAttribute('data-today-focus-chain')).toBe('posterior');
      expect(carryoverBadges[0]).toHaveTextContent('직전 전·후면 78:22');
      expect(carryoverBadges[0]).toHaveTextContent('오늘 보강: 후면 체인');
      unmount();
    } finally {
      usePilatesStore.setState({
        classGroups: prevState.classGroups,
        historyLogs: prevState.historyLogs,
        instructorSchedule: prevState.instructorSchedule,
      });
    }
  });

  it('renders projected anterior/posterior chain ratios, transition efficiency scores, and per-step chain tags in both OnePageVisual3DCueSheet and ClassCueSheetPreview', () => {
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const cueSteps: SequenceStep[] = [
      {
        kind: 'exercise',
        stepId: 'cue-1',
        order: 1,
        exerciseId: refAnt.id,
        blockCategory: 'core',
        durationMin: 6,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        kind: 'rest',
        stepId: 'cue-rest',
        order: 2,
        exerciseId: '__rest__',
        blockCategory: 'warmup',
        durationMin: 1,
        selectedLayer: 'standard',
      },
      {
        kind: 'exercise',
        stepId: 'cue-2',
        order: 3,
        exerciseId: refPost.id,
        blockCategory: 'extension',
        durationMin: 4,
        selectedLayer: 'standard',
        customSpringOverride: '1B',
      },
    ];

    // 1) Verify OnePageVisual3DCueSheet
    const { unmount: unmount1p } = render(
      <OnePageVisual3DCueSheet
        title="1페이지 체인·전환 큐시트"
        apparatus="reformer"
        level="1.5"
        steps={cueSteps}
        exercises={INITIAL_EXERCISES}
      />,
    );
    const summary1p = screen.getByTestId('visual-1p-chain-efficiency-summary');
    expect(summary1p.getAttribute('data-anterior-pct')).toBe('60');
    expect(summary1p.getAttribute('data-posterior-pct')).toBe('40');
    expect(Number(summary1p.getAttribute('data-efficiency-score'))).toBe(56);
    expect(summary1p).toHaveTextContent('예상 전·후면 60:40');

    const stepTags1p = screen.getAllByTestId('visual-1p-step-chain-tag');
    expect(stepTags1p).toHaveLength(2);
    expect(stepTags1p[0]?.getAttribute('data-chain-kind')).toBe('anterior');
    expect(stepTags1p[1]?.getAttribute('data-chain-kind')).toBe('posterior');
    unmount1p();

    // 2) Verify ClassCueSheetPreview
    const { unmount: unmountCue } = render(
      <ClassCueSheetPreview
        initialFullListOpen
        sourceInput={{
          kind: 'active-draft',
          title: '프로젝션 체인·전환 큐시트',
          apparatus: 'reformer',
          level: '1.5',
          steps: cueSteps,
          exercises: INITIAL_EXERCISES,
        }}
      />,
    );
    const cueSummary = screen.getByTestId('cue-sheet-chain-efficiency-summary');
    expect(cueSummary.getAttribute('data-anterior-pct')).toBe('60');
    expect(cueSummary.getAttribute('data-posterior-pct')).toBe('40');
    expect(Number(cueSummary.getAttribute('data-efficiency-score'))).toBe(56);
    expect(cueSummary).toHaveTextContent('예상 전·후면 60:40');

    expect(
      screen.getByTestId('cue-sheet-current-chain-tag').getAttribute('data-chain-kind'),
    ).toBe('anterior');
    const listChainTags = screen.getAllByTestId('cue-sheet-step-chain-tag');
    expect(listChainTags).toHaveLength(2);
    expect(listChainTags[0]?.getAttribute('data-chain-kind')).toBe('anterior');
    expect(listChainTags[1]?.getAttribute('data-chain-kind')).toBe('posterior');
    unmountCue();
  });

  it('loads the scheduled class sequence into Workbench and proposes a 1-tap zero-switch deficit-chain movement when tapping the prior-session chain carryover badge in InstructorScheduleView', async () => {
    clearScheduleCarryoverWorkbenchRelay();
    const prevState = usePilatesStore.getState();
    const exercisesById = new Map(INITIAL_EXERCISES.map((ex) => [ex.id, ex]));
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const linkedSeqSteps: SequenceStep[] = [
      {
        kind: 'exercise',
        stepId: 'relay-seq-1',
        order: 1,
        exerciseId: refAnt.id,
        blockCategory: 'core',
        classSection: 'main',
        durationMin: 6,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        kind: 'exercise',
        stepId: 'relay-seq-2',
        order: 2,
        exerciseId: refPost.id,
        blockCategory: 'extension',
        classSection: 'main',
        durationMin: 6,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
    ];

    usePilatesStore.setState({
      activeTab: 'schedule',
      activeSequenceId: 'other-draft',
      activeTitle: '다른 작성 중 초안',
      activeSteps: [],
      undoStack: [],
      redoStack: [],
      classGroups: [
        {
          id: 'grp-relay-evening',
          name: '수·금 저녁 그룹반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '수·금 20:00',
          notes: '',
        },
      ],
      savedSequences: [
        {
          id: 'seq-relay-linked',
          title: '저녁 그룹 리포머 정규 시퀀스',
          subtitle: '일정 배지 릴레이 검증',
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['전신'],
          createdAt: '2026-12-12T08:00:00.000Z',
          updatedAt: '2026-12-12T08:00:00.000Z',
          taughtCount: 1,
          steps: linkedSeqSteps,
        },
      ],
      historyLogs: [
        {
          id: 'hist-relay-prior',
          sequenceId: 'seq-relay-linked',
          sequenceTitle: '직전 저녁 그룹 리포머',
          groupId: 'grp-relay-evening',
          groupName: '수·금 저녁 그룹반',
          taughtAt: '2026-12-12T11:00:00.000Z',
          apparatus: 'reformer',
          level: '1.5',
          exerciseIds: [refAnt.id],
          rating: 5,
          intensity: 'moderate',
          instructorReflection: '전면 비중 높음',
          sessionAnalytics: {
            executedExerciseCount: 4,
            executedDurationSec: 1200,
            anteriorStepCount: 3,
            posteriorStepCount: 1,
            coActivationStepCount: 0,
            unilateralStepCount: 1,
            anteriorRatioPct: 80,
            posteriorRatioPct: 20,
            chainBalanceFocus: 'anterior-dominant',
            chainBalanceLabelKo: '전면 우세 (80:20)',
            apparatusSwitchCount: 0,
            springSwitchCount: 0,
            totalTransitionCount: 0,
            chainStreakCount: 2,
            transitionEfficiencyScore: 88,
            efficiencyGradeKo: '최적 흐름',
            nextClassChainRecommendationKo: '후면 체인 보강 권장',
            summaryLineKo: '전·후면 체인 80:20 · 전환 효율 88점',
          },
        },
      ],
      instructorSchedule: {
        ...prevState.instructorSchedule,
        locations: [
          {
            id: 'loc-relay-1',
            alias: '송파 아틀리에 메인룸',
            equipmentIds: ['reformer', 'cadillac', 'chair', 'mat'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-relay-grp',
            title: '저녁 4:1 리포머 정규',
            participantAlias: '수·금 저녁 그룹반',
            locationId: 'loc-relay-1',
            startDate: '2026-12-14',
            startTime: '20:00',
            endTime: '20:50',
            recurrence: 'once',
            weekdays: [],
            linkSavedSequenceId: 'seq-relay-linked',
            notes: '',
          },
        ],
        exceptions: [],
      },
    });

    try {
      const { unmount: unmountSched } = render(<InstructorScheduleView today="2026-12-14" />);
      const carryoverBadge = await screen.findByTestId('schedule-group-chain-carryover-badge');
      expect(carryoverBadge.tagName).toBe('BUTTON');
      expect(carryoverBadge.getAttribute('data-today-focus-chain')).toBe('posterior');

      fireEvent.click(carryoverBadge);
      unmountSched();

      // 1) Sequence loaded into Workbench & activeTab switched to 'workbench'
      const afterTapState = usePilatesStore.getState();
      expect(afterTapState.activeTab).toBe('workbench');
      expect(afterTapState.activeSequenceId).toBe('seq-relay-linked');
      expect(afterTapState.activeTitle).toBe('저녁 그룹 리포머 정규 시퀀스');
      expect(afterTapState.activeTargetGroupId).toBe('grp-relay-evening');
      expect(afterTapState.activeSteps).toHaveLength(2);
      expect(getScheduleCarryoverWorkbenchRelay()?.todayFocusChain).toBe('posterior');

      // 2) Workbench immediately surfaces 1-tap zero-switch deficit posterior chain proposal
      const beforeChanges = countSequenceSpringChanges(afterTapState.activeSteps, exercisesById);
      const { unmount: unmountWb } = render(
        <SequenceStudioWorkbench
          onOpenYouTubePreview={() => {}}
          onOpenClipper={() => {}}
          onOpenLogModal={() => {}}
          onOpenInventory={() => {}}
          onStartClass={() => {}}
        />,
      );

      const relayBanner = await screen.findByTestId('workbench-schedule-carryover-relay-banner');
      expect(relayBanner.getAttribute('data-relay-class-id')).toBe('cls-relay-grp');
      expect(relayBanner.getAttribute('data-focus-chain')).toBe('posterior');
      expect(relayBanner.getAttribute('data-loaded-sequence-title')).toBe(
        '저녁 그룹 리포머 정규 시퀀스',
      );

      const applyBtn = screen.getByTestId('workbench-schedule-carryover-apply-btn');
      expect(applyBtn.getAttribute('data-target-chain')).toBe('posterior');
      expect(Number(applyBtn.getAttribute('data-spring-switch-delta'))).toBeLessThanOrEqual(0);
      const recExerciseId = applyBtn.getAttribute('data-recommended-exercise-id') ?? '';
      expect(recExerciseId.length).toBeGreaterThan(0);

      act(() => {
        fireEvent.click(applyBtn);
      });

      const filledSteps = usePilatesStore.getState().activeSteps;
      expect(filledSteps).toHaveLength(3);
      expect(filledSteps.some((st) => st.exerciseId === recExerciseId)).toBe(true);
      expect(getScheduleCarryoverWorkbenchRelay()).toBeNull();
      expect(screen.queryByTestId('workbench-schedule-carryover-relay-banner')).toBeNull();

      const fullLookup = new Map(usePilatesStore.getState().exercises.map((e) => [e.id, e]));
      expect(countSequenceSpringChanges(filledSteps, fullLookup)).toBeLessThanOrEqual(
        beforeChanges,
      );
      const insertedEx = fullLookup.get(recExerciseId);
      if (insertedEx) {
        expect(classifyExerciseMuscleChains(insertedEx).posterior).toBe(true);
      }

      // Single-step Undo restores exact 2-step loaded sequence
      act(() => {
        usePilatesStore.getState().undoSequence();
      });
      expect(usePilatesStore.getState().activeSteps).toHaveLength(2);
      unmountWb();
    } finally {
      clearScheduleCarryoverWorkbenchRelay();
      usePilatesStore.setState({
        activeTab: prevState.activeTab,
        activeSequenceId: prevState.activeSequenceId,
        activeTitle: prevState.activeTitle,
        activeTargetGroupId: prevState.activeTargetGroupId,
        activeSteps: prevState.activeSteps,
        undoStack: prevState.undoStack,
        redoStack: prevState.redoStack,
        classGroups: prevState.classGroups,
        savedSequences: prevState.savedSequences,
        historyLogs: prevState.historyLogs,
        instructorSchedule: prevState.instructorSchedule,
      });
    }
  });

  it('previews projected anterior/posterior chain ratios, transition efficiency scores, and per-step chain tags in both SequenceQrShareDialog and SequenceQrImportDialog', () => {
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const qrSteps: SequenceStep[] = [
      {
        kind: 'exercise',
        stepId: 'qr-chain-1',
        order: 1,
        exerciseId: refAnt.id,
        blockCategory: 'core',
        durationMin: 6,
        selectedLayer: 'standard',
        customSpringOverride: '2R',
      },
      {
        kind: 'exercise',
        stepId: 'qr-chain-2',
        order: 2,
        exerciseId: refPost.id,
        blockCategory: 'extension',
        durationMin: 4,
        selectedLayer: 'standard',
        customSpringOverride: '1B',
      },
    ];

    // 1) SequenceQrShareDialog preview
    const { unmount: unmountShare } = render(
      <SequenceQrShareDialog
        open
        onClose={() => {}}
        title="QR 공유 체인·효율 미리보기"
        apparatus="reformer"
        level="1.5"
        targetMinutes={50}
        steps={qrSteps}
        exercises={INITIAL_EXERCISES}
      />,
    );
    const shareSummary = screen.getByTestId('qr-share-chain-efficiency-summary');
    expect(shareSummary.getAttribute('data-anterior-pct')).toBe('60');
    expect(shareSummary.getAttribute('data-posterior-pct')).toBe('40');
    expect(Number(shareSummary.getAttribute('data-efficiency-score'))).toBe(56);
    expect(shareSummary.getAttribute('data-total-transitions')).toBe('1');
    expect(shareSummary).toHaveTextContent('예상 전·후면 60:40');
    expect(shareSummary).toHaveTextContent('전환 효율 56점');
    unmountShare();

    // 2) SequenceQrImportDialog pre-import preview + per-step chain tags
    const { unmount: unmountImport } = render(
      <SequenceQrImportDialog
        sharedSequence={{
          title: 'QR 가져오기 체인·효율 미리보기',
          subtitle: '불러오기 전 확인',
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          reformerBrand: 'intopilates',
          notesIncluded: false,
          steps: qrSteps,
        }}
        onDismiss={() => {}}
      />,
    );
    const importSummary = screen.getByTestId('qr-import-chain-efficiency-summary');
    expect(importSummary.getAttribute('data-anterior-pct')).toBe('60');
    expect(importSummary.getAttribute('data-posterior-pct')).toBe('40');
    expect(Number(importSummary.getAttribute('data-efficiency-score'))).toBe(56);
    expect(importSummary).toHaveTextContent('예상 전·후면 60:40');

    const importStepTags = screen.getAllByTestId('qr-import-step-chain-tag');
    expect(importStepTags).toHaveLength(2);
    expect(importStepTags[0]?.getAttribute('data-chain-kind')).toBe('anterior');
    expect(importStepTags[1]?.getAttribute('data-chain-kind')).toBe('posterior');
    unmountImport();
  });

  it('surfaces saved-sequence chain balance & transition efficiency badges and filters high-efficiency / balanced-chain sequences in StudioCommandPalette (Cmd+K)', () => {
    const prevState = usePilatesStore.getState();
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;
    const cadAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'cadillac' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[2]!;

    usePilatesStore.setState({
      savedSequences: [
        {
          id: 'seq-cmdk-low-eff',
          title: '다기구 잦은 전환 전면 시퀀스',
          subtitle: '전환 잦음 · 전면 편중',
          apparatus: 'mixed',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['코어'],
          createdAt: '2026-12-12T08:00:00.000Z',
          updatedAt: '2026-12-12T08:00:00.000Z',
          taughtCount: 0,
          steps: [
            {
              kind: 'exercise',
              stepId: 'low-1',
              order: 1,
              exerciseId: refAnt.id,
              blockCategory: 'core',
              durationMin: 6,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
            {
              kind: 'exercise',
              stepId: 'low-2',
              order: 2,
              exerciseId: cadAnt.id,
              blockCategory: 'core',
              durationMin: 6,
              selectedLayer: 'standard',
              customSpringOverride: '1B',
            },
          ],
        },
        {
          id: 'seq-cmdk-high-eff',
          title: '무전환 고효율 전·후면 균형 리포머',
          subtitle: '동일 스프링 균형 흐름',
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['균형'],
          createdAt: '2026-12-12T09:00:00.000Z',
          updatedAt: '2026-12-12T09:00:00.000Z',
          taughtCount: 0,
          steps: [
            {
              kind: 'exercise',
              stepId: 'high-1',
              order: 1,
              exerciseId: refAnt.id,
              blockCategory: 'core',
              durationMin: 5,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
            {
              kind: 'exercise',
              stepId: 'high-2',
              order: 2,
              exerciseId: refPost.id,
              blockCategory: 'extension',
              durationMin: 5,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
          ],
        },
      ],
    });

    const onLoadSequence = vi.fn();
    const onClose = vi.fn();
    try {
      const { unmount } = render(
        <StudioCommandPalette
          open
          onClose={onClose}
          onNavigateTab={vi.fn()}
          onLoadSequence={onLoadSequence}
          onSwitchPortalRole={vi.fn()}
          onInspectExercise3D={vi.fn()}
          onOpenNewIdea={vi.fn()}
          canStartLiveStage
        />,
      );

      // Both cards initially show chain balance and transition efficiency badges
      const highChainBadge = screen.getByTestId('cmdk-seq-chain-badge-seq-cmdk-high-eff');
      const highEffBadge = screen.getByTestId('cmdk-seq-efficiency-badge-seq-cmdk-high-eff');
      expect(highChainBadge.getAttribute('data-anterior-pct')).toBe('50');
      expect(highChainBadge.getAttribute('data-posterior-pct')).toBe('50');
      expect(highChainBadge.getAttribute('data-chain-focus')).toBe('balanced');
      expect(highEffBadge.getAttribute('data-efficiency-score')).toBe('100');
      expect(highEffBadge.getAttribute('data-high-efficiency')).toBe('true');

      const lowEffBadge = screen.getByTestId('cmdk-seq-efficiency-badge-seq-cmdk-low-eff');
      expect(Number(lowEffBadge.getAttribute('data-efficiency-score'))).toBeLessThan(85);
      expect(lowEffBadge.getAttribute('data-high-efficiency')).toBe('false');

      // 1-tap High-Efficiency filter keeps only >= 85 score sequences
      fireEvent.click(screen.getByTestId('cmdk-seq-filter-high-efficiency'));
      expect(screen.getByTestId('cmdk-seq-card-seq-cmdk-high-eff')).toBeInTheDocument();
      expect(screen.queryByTestId('cmdk-seq-card-seq-cmdk-low-eff')).toBeNull();

      // 1-tap Balanced-Chain filter keeps balanced sequences and excludes 100:0 skewed sequence
      fireEvent.click(screen.getByTestId('cmdk-seq-filter-balanced-chain'));
      expect(screen.getByTestId('cmdk-seq-card-seq-cmdk-high-eff')).toBeInTheDocument();
      expect(screen.queryByTestId('cmdk-seq-card-seq-cmdk-low-eff')).toBeNull();

      // Restore 'all' filter, then pick the high-efficiency sequence
      fireEvent.click(screen.getByTestId('cmdk-seq-filter-all'));
      expect(screen.getByTestId('cmdk-seq-card-seq-cmdk-low-eff')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('cmdk-seq-card-seq-cmdk-high-eff'));
      expect(onLoadSequence).toHaveBeenCalledWith('seq-cmdk-high-eff');
      expect(onClose).toHaveBeenCalledTimes(1);
      unmount();
    } finally {
      usePilatesStore.setState({
        savedSequences: prevState.savedSequences,
      });
    }
  });

  it('surfaces projected chain ratio & transition efficiency badges and filters high-efficiency / balanced-chain templates in OfflinePresetPicker without mutating frozen presets', () => {
    const frozenClassBefore = JSON.stringify(OFFLINE_CLASS_PRESETS);
    const frozenBlockBefore = JSON.stringify(OFFLINE_BLOCK_PRESETS);
    window.sessionStorage.clear();

    const { unmount } = render(<OfflinePresetPicker onApplied={vi.fn()} />);

    expect(screen.getByTestId('preset-chain-efficiency-filter-bar')).toBeInTheDocument();
    const firstPreset = OFFLINE_CLASS_PRESETS[0]!;
    const firstChainBadge = screen.getByTestId(`preset-card-chain-badge-${firstPreset.id}`);
    const firstEffBadge = screen.getByTestId(`preset-card-efficiency-badge-${firstPreset.id}`);
    expect(
      Number(firstChainBadge.getAttribute('data-anterior-pct')) +
        Number(firstChainBadge.getAttribute('data-posterior-pct')),
    ).toBe(100);
    expect(Number(firstEffBadge.getAttribute('data-efficiency-score'))).toBeGreaterThan(0);

    // Select first preset -> preview summary strip renders projected chain ratio & transition efficiency
    fireEvent.click(firstChainBadge.closest('button')!);
    const selectedSummary = screen.getByTestId('preset-selected-chain-efficiency-summary');
    expect(selectedSummary).toHaveTextContent('예상 전·후면');
    expect(selectedSummary).toHaveTextContent('기구·스프링 전환 효율');

    // Filter by High-Efficiency (85+) -> every rendered preset efficiency badge has score >= 85
    fireEvent.click(screen.getByTestId('preset-flow-filter-high-efficiency'));
    expect(screen.getByTestId('preset-flow-filter-high-efficiency')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const highEffBadges = screen.queryAllByTestId(/^preset-card-efficiency-badge-/);
    for (const badge of highEffBadges) {
      expect(Number(badge.getAttribute('data-efficiency-score'))).toBeGreaterThanOrEqual(85);
      expect(badge.getAttribute('data-high-efficiency')).toBe('true');
    }

    // Filter by Balanced-Chain -> every rendered preset chain badge has data-chain-focus='balanced'
    fireEvent.click(screen.getByTestId('preset-flow-filter-balanced-chain'));
    expect(screen.getByTestId('preset-flow-filter-balanced-chain')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const balancedBadges = screen.queryAllByTestId(/^preset-card-chain-badge-/);
    for (const badge of balancedBadges) {
      expect(badge.getAttribute('data-chain-focus')).toBe('balanced');
    }

    // Switch to Block presets tab and restore All filter
    fireEvent.click(screen.getByTestId('preset-flow-filter-all'));
    fireEvent.click(screen.getByRole('button', { name: /^연계 동작 묶음/ }));
    const firstBlock = OFFLINE_BLOCK_PRESETS[0]!;
    expect(screen.getByTestId(`preset-card-chain-badge-${firstBlock.id}`)).toBeInTheDocument();
    expect(screen.getByTestId(`preset-card-efficiency-badge-${firstBlock.id}`)).toBeInTheDocument();

    unmount();
    window.sessionStorage.clear();
    expect(JSON.stringify(OFFLINE_CLASS_PRESETS)).toBe(frozenClassBefore);
    expect(JSON.stringify(OFFLINE_BLOCK_PRESETS)).toBe(frozenBlockBefore);
  });

  it('evaluates and badges prior-session chain carryover compensation fit when selecting saved sequences in DatedSequencePlanningDialog', () => {
    window.sessionStorage.clear();
    const exercisesById = new Map(INITIAL_EXERCISES.map((ex) => [ex.id, ex]));
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const posteriorCompSeq = {
      id: 'seq-dated-post-comp',
      title: '후면 보강 무전환 리포머 50분',
      subtitle: '직전 전면 편중 보완용',
      apparatus: 'reformer' as const,
      level: '1.5' as const,
      targetMinutes: 50 as const,
      focusTags: ['둔근·후면'],
      createdAt: '2026-12-12T08:00:00.000Z',
      updatedAt: '2026-12-12T08:00:00.000Z',
      taughtCount: 0,
      steps: [
        {
          kind: 'exercise' as const,
          stepId: 'dp-post-1',
          order: 1,
          exerciseId: refPost.id,
          blockCategory: 'extension' as const,
          durationMin: 7,
          selectedLayer: 'standard' as const,
          customSpringOverride: '2R',
        },
        {
          kind: 'exercise' as const,
          stepId: 'dp-post-2',
          order: 2,
          exerciseId: refAnt.id,
          blockCategory: 'core' as const,
          durationMin: 3,
          selectedLayer: 'standard' as const,
          customSpringOverride: '2R',
        },
      ],
    };

    const anteriorRepeatSeq = {
      id: 'seq-dated-ant-repeat',
      title: '전면 복부 반복 리포머 50분',
      subtitle: '전면 재편중 시퀀스',
      apparatus: 'reformer' as const,
      level: '1.5' as const,
      targetMinutes: 50 as const,
      focusTags: ['복부'],
      createdAt: '2026-12-12T09:00:00.000Z',
      updatedAt: '2026-12-12T09:00:00.000Z',
      taughtCount: 0,
      steps: [
        {
          kind: 'exercise' as const,
          stepId: 'dp-ant-1',
          order: 1,
          exerciseId: refAnt.id,
          blockCategory: 'core' as const,
          durationMin: 9,
          selectedLayer: 'standard' as const,
          customSpringOverride: '2R',
        },
        {
          kind: 'exercise' as const,
          stepId: 'dp-ant-2',
          order: 2,
          exerciseId: refPost.id,
          blockCategory: 'extension' as const,
          durationMin: 1,
          selectedLayer: 'standard' as const,
          customSpringOverride: '1B',
        },
      ],
    };

    const carryoverStub = {
      matchedGroupId: 'grp-dated-a',
      matchedGroupName: '화·목 오전 그룹반',
      latestHistoryLogId: 'hist-dated-prior',
      priorAnteriorPct: 82,
      priorPosteriorPct: 18,
      priorEfficiencyScore: 88,
      todayFocusChain: 'posterior' as const,
      badgeTextKo: '직전 전·후면 82:18',
      todayFocusPointKo: '오늘 보강: 후면 체인(신전·둔근)',
      fullLabelKo: '직전 전·후면 82:18 · 오늘 보강: 후면 체인(신전·둔근)',
    };
    const compFit = evaluateSequenceCarryoverCompensationFit({
      carryover: carryoverStub,
      sequenceAnalytics: computeSessionChainAndTransitionAnalytics({
        steps: posteriorCompSeq.steps,
        exercisesById,
      }),
    });
    const repeatFit = evaluateSequenceCarryoverCompensationFit({
      carryover: carryoverStub,
      sequenceAnalytics: computeSessionChainAndTransitionAnalytics({
        steps: anteriorRepeatSeq.steps,
        exercisesById,
      }),
    });
    expect(compFit.fitGrade).toBe('optimal');
    expect(repeatFit.fitGrade).toBe('caution');
    expect(compFit.fitScore).toBeGreaterThan(repeatFit.fitScore);

    const onAssign = vi.fn(() => ({ success: true, message: '회차 계획 사본 저장됨' }));
    const { unmount } = render(
      <DatedSequencePlanningDialog
        onClose={vi.fn()}
        initialDate="2026-12-15"
        initialMode="day"
        initialOccurrence={{ classId: 'cls-dated-fit', originalDate: '2026-12-15' }}
        schedule={{
          locations: [
            {
              id: 'loc-dated-1',
              alias: '송파 아틀리에 본관',
              equipmentIds: ['reformer', 'mat'],
              propIds: [],
              notes: '',
            },
          ],
          classes: [
            {
              id: 'cls-dated-fit',
              title: '화요 오전 리포머 정규',
              participantAlias: '화·목 오전 그룹반',
              locationId: 'loc-dated-1',
              startDate: '2026-12-15',
              startTime: '10:00',
              endTime: '10:50',
              recurrence: 'once',
              weekdays: [],
              notes: '',
            },
          ],
          exceptions: [],
        }}
        savedSequences={[posteriorCompSeq, anteriorRepeatSeq]}
        exercises={INITIAL_EXERCISES}
        classGroups={[
          {
            id: 'grp-dated-a',
            name: '화·목 오전 그룹반',
            type: 'group',
          },
        ]}
        historyLogs={[
          {
            id: 'hist-dated-prior',
            sequenceId: 'seq-dated-prior',
            groupId: 'grp-dated-a',
            groupName: '화·목 오전 그룹반',
            taughtAt: '2026-12-12T10:00:00.000Z',
            sessionAnalytics: {
              executedExerciseCount: 4,
              executedDurationSec: 1200,
              anteriorStepCount: 3,
              posteriorStepCount: 1,
              coActivationStepCount: 0,
              unilateralStepCount: 1,
              anteriorRatioPct: 82,
              posteriorRatioPct: 18,
              chainBalanceFocus: 'anterior-dominant',
              chainBalanceLabelKo: '전면 우세 (82:18)',
              apparatusSwitchCount: 0,
              springSwitchCount: 0,
              totalTransitionCount: 0,
              chainStreakCount: 1,
              transitionEfficiencyScore: 88,
              efficiencyGradeKo: '최적 흐름',
              nextClassChainRecommendationKo: '후면 체인 보강 권장',
              summaryLineKo: '전·후면 체인 82:18 · 전환 효율 88점',
            },
          },
        ]}
        onAssign={onAssign}
        onSetState={vi.fn(() => ({ success: true, message: 'ok' }))}
        onPreviewWeekCopy={vi.fn((sourceStartDate: string, targetStartDate: string) => ({
          success: true as const,
          message: 'ok',
          sourceStartDate,
          targetStartDate,
          proposals: [],
          skipped: [],
          conflicts: 0,
        }))}
        onCopyWeek={vi.fn(() => ({ success: true, message: 'ok', added: 0 }))}
        onLoadDraft={vi.fn(() => ({ success: true, message: 'ok' }))}
        onReplaceSnapshot={vi.fn(() => ({ success: true, message: 'ok' }))}
      />,
    );

    const banner = screen.getByTestId('dated-planning-prior-chain-banner');
    expect(banner.getAttribute('data-today-focus-chain')).toBe('posterior');
    expect(banner.getAttribute('data-prior-anterior-pct')).toBe('82');

    const compBadge = screen.getByTestId('dated-planning-seq-fit-badge-seq-dated-post-comp');
    const repeatBadge = screen.getByTestId('dated-planning-seq-fit-badge-seq-dated-ant-repeat');
    expect(compBadge.getAttribute('data-fit-grade')).toBe('optimal');
    expect(repeatBadge.getAttribute('data-fit-grade')).toBe('caution');

    // 1-tap select compensating sequence from fit list -> updates candidate summary fit badge & submits
    fireEvent.click(screen.getByTestId('dated-planning-seq-fit-option-seq-dated-post-comp'));
    const selectedBadge = screen.getByTestId('dated-planning-selected-fit-badge');
    expect(selectedBadge.getAttribute('data-fit-grade')).toBe('optimal');
    expect(selectedBadge).toHaveTextContent('후면 최적 보완');

    fireEvent.click(screen.getByRole('button', { name: '이 날짜에 사본 저장' }));
    expect(onAssign).toHaveBeenCalledWith({
      sequenceId: 'seq-dated-post-comp',
      classId: 'cls-dated-fit',
      originalDate: '2026-12-15',
      state: 'draft',
    });

    unmount();
    window.sessionStorage.clear();
  });

  it('renders member-friendly non-medical front/back core balance guidance tags in MemberBookingView class card details, spot booking dialog, and 360 3D preview drawer', async () => {
    const clinicalForbidden = /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;
    for (const [ant, post] of [
      [50, 50],
      [74, 26],
      [28, 72],
    ] as const) {
      const guide = buildMemberFriendlyChainBalanceGuide({
        anteriorPct: ant,
        posteriorPct: post,
      });
      expect(guide.anteriorPct + guide.posteriorPct).toBe(100);
      expect(clinicalForbidden.test(guide.badgeTagKo)).toBe(false);
      expect(clinicalForbidden.test(guide.friendlyGuideKo)).toBe(false);
    }

    const prevState = usePilatesStore.getState();
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const futureDate = '2099-05-12';
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2099-05-12T07:00:00'));

    usePilatesStore.setState({
      savedSequences: [
        {
          id: 'seq-member-360-balance',
          title: '오전 리포머 코어 밸런스 50분',
          subtitle: '회원 친화 코어 안내',
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['심부 코어'],
          createdAt: '2099-05-01T08:00:00.000Z',
          updatedAt: '2099-05-01T08:00:00.000Z',
          taughtCount: 0,
          steps: [
            {
              kind: 'exercise',
              stepId: 'mb-step-1',
              order: 1,
              exerciseId: refAnt.id,
              blockCategory: 'core',
              durationMin: 5,
              selectedLayer: 'standard',
            },
            {
              kind: 'exercise',
              stepId: 'mb-step-2',
              order: 2,
              exerciseId: refPost.id,
              blockCategory: 'extension',
              durationMin: 5,
              selectedLayer: 'standard',
            },
          ],
        },
      ],
      instructorSchedule: {
        locations: [
          {
            id: 'loc-member-1',
            alias: '송파 아틀리에 1룸',
            equipmentIds: ['reformer', 'mat'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-member-balance-1',
            title: '모닝 리포머 코어 밸런스',
            participantAlias: '소그룹 6인',
            locationId: 'loc-member-1',
            startDate: futureDate,
            startTime: '11:00',
            endTime: '11:50',
            recurrence: 'once',
            weekdays: [],
            linkSavedSequenceId: 'seq-member-360-balance',
            notes: '',
          },
        ],
        exceptions: [],
      },
    });

    try {
      const { unmount } = render(<MemberBookingView />);
      const slotCardTags = screen.getAllByTestId(/^member-slot-chain-balance-tag-/);
      expect(slotCardTags.length).toBeGreaterThanOrEqual(1);
      const cardTag = slotCardTags[0]!;
      expect(cardTag.getAttribute('data-chain-focus')).toBe('balanced');
      expect(cardTag.getAttribute('data-anterior-pct')).toBe('50');
      expect(cardTag.getAttribute('data-posterior-pct')).toBe('50');
      expect(cardTag).toHaveTextContent('동작 구성');
      expect(clinicalForbidden.test(cardTag.textContent ?? '')).toBe(false);

      // Open spot booking sheet -> verify dialog header tag & 360 preview drawer core balance guide
      fireEvent.click(screen.getByRole('button', { name: '모닝 리포머 코어 밸런스 예약하기' }));
      const dialogTag = screen.getByTestId('member-dialog-chain-balance-tag');
      expect(dialogTag.getAttribute('data-chain-focus')).toBe('balanced');
      expect(dialogTag).toHaveTextContent('동작 구성 · 앞뒤 고르게');

      const drawerGuide = screen.getByTestId('member-360-drawer-chain-balance-guide');
      expect(drawerGuide.getAttribute('data-anterior-pct')).toBe('50');
      expect(drawerGuide.getAttribute('data-posterior-pct')).toBe('50');
      expect(drawerGuide).toHaveTextContent('앞쪽 속코어 50% · 뒤쪽 등·엉덩이 50%');
      expect(clinicalForbidden.test(drawerGuide.textContent ?? '')).toBe(false);

      unmount();
    } finally {
      vi.useRealTimers();
      usePilatesStore.setState({
        savedSequences: prevState.savedSequences,
        instructorSchedule: prevState.instructorSchedule,
      });
    }
  });

  it('auto-links a non-medical 5-minute mat core-balance review point to each confirmed booking home-care recap card in buildMemberPostClassRecap and MemberBookingView', () => {
    const clinicalForbidden =
      /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;

    for (const [ant, post, expectedFocus] of [
      [50, 50, 'balanced'],
      [74, 26, 'anterior'],
      [24, 76, 'posterior'],
    ] as const) {
      const recap = buildMemberPostClassRecap({
        title: '리포머 코어 플로우',
        apparatus: 'reformer',
        focusTagsKo: ['심부 코어'],
        memberChainBalance: buildMemberFriendlyChainBalanceGuide({
          anteriorPct: ant,
          posteriorPct: post,
        }),
      });
      expect(recap.homeExercises).toHaveLength(2);
      expect(recap.coreBalance5MinPoint.focusKind).toBe(expectedFocus);
      expect(recap.coreBalance5MinPoint.anteriorPct).toBe(ant);
      expect(recap.coreBalance5MinPoint.posteriorPct).toBe(post);
      expect(recap.coreBalance5MinPoint.durationKo).toBe('5분 매트 복습');
      expect(recap.coreBalance5MinPoint.stepsKo).toHaveLength(2);
      const joined = [
        recap.coreBalance5MinPoint.badgeKo,
        recap.coreBalance5MinPoint.routineTitleKo,
        recap.coreBalance5MinPoint.pointSummaryKo,
        ...recap.coreBalance5MinPoint.stepsKo,
      ].join(' ');
      expect(clinicalForbidden.test(joined)).toBe(false);
    }

    const prevState = usePilatesStore.getState();
    const prevPortalRaw = window.localStorage.getItem(MEMBER_BOOKING_STORAGE_KEY);
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const futureDate = '2099-06-16';
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2099-06-16T07:00:00'));

    usePilatesStore.setState({
      savedSequences: [
        {
          id: 'seq-recap-posterior-focus',
          title: '등·둔근 후면 지지 리포머 50분',
          subtitle: '후면 코어 밸런스',
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['둔근·하지 밸런스'],
          createdAt: '2099-06-01T08:00:00.000Z',
          updatedAt: '2099-06-01T08:00:00.000Z',
          taughtCount: 0,
          steps: [
            {
              kind: 'exercise',
              stepId: 'recap-post-1',
              order: 1,
              exerciseId: refPost.id,
              blockCategory: 'extension',
              durationMin: 8,
              selectedLayer: 'standard',
            },
            {
              kind: 'exercise',
              stepId: 'recap-post-2',
              order: 2,
              exerciseId: refAnt.id,
              blockCategory: 'core',
              durationMin: 2,
              selectedLayer: 'standard',
            },
          ],
        },
      ],
      instructorSchedule: {
        locations: [
          {
            id: 'loc-recap-1',
            alias: '송파 아틀리에 본룸',
            equipmentIds: ['reformer', 'mat'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-recap-post',
            title: '후면 등·둔근 밸런스 리포머',
            participantAlias: '소그룹 6인',
            locationId: 'loc-recap-1',
            startDate: futureDate,
            startTime: '11:00',
            endTime: '11:50',
            recurrence: 'once',
            weekdays: [],
            linkSavedSequenceId: 'seq-recap-posterior-focus',
            notes: '',
          },
        ],
        exceptions: [],
      },
    });

    const expectedSlotId = buildMemberSlotsForDate({
      selectedDate: futureDate,
      schedule: usePilatesStore.getState().instructorSchedule,
      savedSequences: usePilatesStore.getState().savedSequences,
      decisions: {},
      exercises: INITIAL_EXERCISES,
    }).slots[0]!.id;
    writePersistedMemberBookingState({
      pass: {
        ...createDefaultMemberPass(futureDate),
        remainingCount: 6,
        pendingReservedCount: 1,
      },
      slotDecisions: {
        [expectedSlotId]: {
          state: 'BOOKED',
          spotId: 'R2',
          slotTitle: '후면 등·둔근 밸런스 리포머',
          slotDate: futureDate,
          slotTime: '11:00',
          updatedAt: '2099-06-15T10:00:00.000Z',
        },
      },
    });

    try {
      const { unmount } = render(<MemberBookingView />);
      const recapDetails = screen.getByTestId(`member-homecare-recap-${expectedSlotId}`);
      expect(recapDetails).toBeInTheDocument();

      const coreBalanceCard = screen.getByTestId(
        `member-homecare-core-balance-5min-${expectedSlotId}`,
      );
      expect(coreBalanceCard.getAttribute('data-chain-focus')).toBe('posterior');
      expect(coreBalanceCard.getAttribute('data-anterior-pct')).toBe('20');
      expect(coreBalanceCard.getAttribute('data-posterior-pct')).toBe('80');
      expect(coreBalanceCard).toHaveTextContent('5분 매트 복습');
      expect(coreBalanceCard).toHaveTextContent('등·엉덩이 동작이 많아요');
      expect(clinicalForbidden.test(coreBalanceCard.textContent ?? '')).toBe(false);

      unmount();
    } finally {
      vi.useRealTimers();
      if (prevPortalRaw === null) {
        window.localStorage.removeItem(MEMBER_BOOKING_STORAGE_KEY);
      } else {
        window.localStorage.setItem(MEMBER_BOOKING_STORAGE_KEY, prevPortalRaw);
      }
      usePilatesStore.setState({
        savedSequences: prevState.savedSequences,
        instructorSchedule: prevState.instructorSchedule,
      });
    }
  });

  it('summarizes weekly average anterior/posterior chain balance and average transition efficiency score in DatedSequencePlanningDialog week-copy preview', () => {
    window.sessionStorage.clear();
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const seqDay1 = {
      id: 'seq-week-copy-1',
      title: '월요 무전환 균형 리포머',
      subtitle: '50:50 · 전환 0회',
      apparatus: 'reformer' as const,
      level: '1.5' as const,
      targetMinutes: 50 as const,
      focusTags: ['균형'],
      createdAt: '2026-12-12T08:00:00.000Z',
      updatedAt: '2026-12-12T08:00:00.000Z',
      taughtCount: 0,
      steps: [
        {
          kind: 'exercise' as const,
          stepId: 'wc-1a',
          order: 1,
          exerciseId: refAnt.id,
          blockCategory: 'core' as const,
          durationMin: 5,
          selectedLayer: 'standard' as const,
          customSpringOverride: '2R',
        },
        {
          kind: 'exercise' as const,
          stepId: 'wc-1b',
          order: 2,
          exerciseId: refPost.id,
          blockCategory: 'extension' as const,
          durationMin: 5,
          selectedLayer: 'standard' as const,
          customSpringOverride: '2R',
        },
      ],
    };

    const seqDay2 = {
      id: 'seq-week-copy-2',
      title: '수요 전면 코어 리포머',
      subtitle: '70:30 · 스프링 전환 1회',
      apparatus: 'reformer' as const,
      level: '1.5' as const,
      targetMinutes: 50 as const,
      focusTags: ['코어'],
      createdAt: '2026-12-12T09:00:00.000Z',
      updatedAt: '2026-12-12T09:00:00.000Z',
      taughtCount: 0,
      steps: [
        {
          kind: 'exercise' as const,
          stepId: 'wc-2a',
          order: 1,
          exerciseId: refAnt.id,
          blockCategory: 'core' as const,
          durationMin: 7,
          selectedLayer: 'standard' as const,
          customSpringOverride: '2R',
        },
        {
          kind: 'exercise' as const,
          stepId: 'wc-2b',
          order: 2,
          exerciseId: refPost.id,
          blockCategory: 'extension' as const,
          durationMin: 3,
          selectedLayer: 'standard' as const,
          customSpringOverride: '1B',
        },
      ],
    };

    const { unmount } = render(
      <DatedSequencePlanningDialog
        onClose={vi.fn()}
        initialDate="2026-12-14"
        initialMode="week"
        schedule={{
          locations: [
            {
              id: 'loc-wc-1',
              alias: '송파 아틀리에 본관',
              equipmentIds: ['reformer', 'mat'],
              propIds: [],
              notes: '',
            },
          ],
          classes: [
            {
              id: 'cls-wc-mon',
              title: '월요 오전 리포머',
              participantAlias: '오전 A반',
              locationId: 'loc-wc-1',
              startDate: '2026-12-14',
              startTime: '10:00',
              endTime: '10:50',
              recurrence: 'weekly',
              weekdays: [1],
              notes: '',
            },
            {
              id: 'cls-wc-wed',
              title: '수요 오전 리포머',
              participantAlias: '오전 A반',
              locationId: 'loc-wc-1',
              startDate: '2026-12-16',
              startTime: '10:00',
              endTime: '10:50',
              recurrence: 'weekly',
              weekdays: [3],
              notes: '',
            },
          ],
          exceptions: [],
        }}
        savedSequences={[seqDay1, seqDay2]}
        exercises={INITIAL_EXERCISES}
        onAssign={vi.fn(() => ({ success: true, message: 'ok' }))}
        onSetState={vi.fn(() => ({ success: true, message: 'ok' }))}
        onPreviewWeekCopy={vi.fn((sourceStartDate: string, targetStartDate: string) => ({
          success: true as const,
          message: '2개 다음 주 계획 사본을 미리 확인했습니다.',
          sourceStartDate,
          targetStartDate,
          proposals: [
            {
              sourceAssignmentId: 'assign-wc-1',
              classId: 'cls-wc-mon',
              originalDate: '2026-12-21',
              sourceOriginalDate: '2026-12-14',
              occurrenceSnapshot: {
                date: '2026-12-21',
                startTime: '10:00',
                endTime: '10:50',
                locationId: 'loc-wc-1',
              },
              sourceSequenceId: seqDay1.id,
              sourceSequenceUpdatedAt: seqDay1.updatedAt,
              sequenceSnapshot: seqDay1,
            },
            {
              sourceAssignmentId: 'assign-wc-2',
              classId: 'cls-wc-wed',
              originalDate: '2026-12-23',
              sourceOriginalDate: '2026-12-16',
              occurrenceSnapshot: {
                date: '2026-12-23',
                startTime: '10:00',
                endTime: '10:50',
                locationId: 'loc-wc-1',
              },
              sourceSequenceId: seqDay2.id,
              sourceSequenceUpdatedAt: seqDay2.updatedAt,
              sequenceSnapshot: seqDay2,
            },
          ],
          skipped: [],
          conflicts: 0,
        }))}
        onCopyWeek={vi.fn(() => ({ success: true, message: '2개 다음 주 계획을 복사했습니다.', added: 2 }))}
        onLoadDraft={vi.fn(() => ({ success: true, message: 'ok' }))}
        onReplaceSnapshot={vi.fn(() => ({ success: true, message: 'ok' }))}
      />,
    );

    fireEvent.click(screen.getByText('선택한 주를 다음 주로 복사'));
    fireEvent.click(screen.getByRole('button', { name: '다음 주 복사 미리보기' }));

    // Day 1: 50:50, efficiency 100 | Day 2: 70:30, efficiency 56 -> Weekly Avg: 60:40 (balanced), avg efficiency 78 (안정 흐름)
    const weeklySummary = screen.getByTestId('dated-planning-copy-weekly-chain-summary');
    expect(weeklySummary.getAttribute('data-proposal-count')).toBe('2');
    expect(weeklySummary.getAttribute('data-avg-anterior-pct')).toBe('60');
    expect(weeklySummary.getAttribute('data-avg-posterior-pct')).toBe('40');
    expect(weeklySummary.getAttribute('data-avg-efficiency-score')).toBe('78');
    expect(weeklySummary.getAttribute('data-weekly-chain-focus')).toBe('balanced');
    expect(weeklySummary).toHaveTextContent('평균 전·후면 60:40');
    expect(weeklySummary).toHaveTextContent('평균 전환 효율 78점');

    expect(
      screen.getByTestId('dated-planning-copy-proposal-metrics-cls-wc-mon-2026-12-21'),
    ).toHaveTextContent('전·후면 50:50 · 전환 100점');
    expect(
      screen.getByTestId('dated-planning-copy-proposal-metrics-cls-wc-wed-2026-12-23'),
    ).toHaveTextContent('전·후면 70:30 · 전환 56점');

    unmount();
    window.sessionStorage.clear();
  });

  it('renders projected chain ratio & transition efficiency badges on saved cards and filters high-efficiency / balanced-chain sequences in ClassBinderView', () => {
    const prevState = usePilatesStore.getState();
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;
    const cadAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'cadillac' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[2]!;

    usePilatesStore.setState({
      savedSequences: [
        {
          id: 'binder-seq-high-bal',
          title: '바인더 고효율 균형 리포머',
          subtitle: '무전환 50:50 흐름',
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['균형'],
          createdAt: '2026-12-13T09:00:00.000Z',
          updatedAt: '2026-12-13T09:00:00.000Z',
          taughtCount: 0,
          steps: [
            {
              kind: 'exercise',
              stepId: 'bs-hb-1',
              order: 1,
              exerciseId: refAnt.id,
              blockCategory: 'core',
              durationMin: 5,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
            {
              kind: 'exercise',
              stepId: 'bs-hb-2',
              order: 2,
              exerciseId: refPost.id,
              blockCategory: 'extension',
              durationMin: 5,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
          ],
        },
        {
          id: 'binder-seq-low-skew',
          title: '바인더 잦은 전환 전면 집중',
          subtitle: '기구 전환 + 전면 편중',
          apparatus: 'mixed',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['코어'],
          createdAt: '2026-12-13T08:00:00.000Z',
          updatedAt: '2026-12-13T08:00:00.000Z',
          taughtCount: 0,
          steps: [
            {
              kind: 'exercise',
              stepId: 'bs-ls-1',
              order: 1,
              exerciseId: refAnt.id,
              blockCategory: 'core',
              durationMin: 6,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
            {
              kind: 'exercise',
              stepId: 'bs-ls-2',
              order: 2,
              exerciseId: cadAnt.id,
              blockCategory: 'core',
              durationMin: 6,
              selectedLayer: 'standard',
              customSpringOverride: '1B',
            },
          ],
        },
      ],
    });

    try {
      const { unmount } = render(<ClassBinderView onOpenLogModal={vi.fn()} view="saved" />);

      expect(screen.getByTestId('binder-saved-chain-efficiency-filter-bar')).toBeInTheDocument();
      const highChain = screen.getByTestId('binder-saved-chain-badge-binder-seq-high-bal');
      const highEff = screen.getByTestId('binder-saved-efficiency-badge-binder-seq-high-bal');
      expect(highChain.getAttribute('data-anterior-pct')).toBe('50');
      expect(highChain.getAttribute('data-posterior-pct')).toBe('50');
      expect(highChain.getAttribute('data-chain-focus')).toBe('balanced');
      expect(highEff.getAttribute('data-efficiency-score')).toBe('100');
      expect(highEff.getAttribute('data-high-efficiency')).toBe('true');

      const lowChain = screen.getByTestId('binder-saved-chain-badge-binder-seq-low-skew');
      const lowEff = screen.getByTestId('binder-saved-efficiency-badge-binder-seq-low-skew');
      expect(lowChain.getAttribute('data-chain-focus')).toBe('anterior-dominant');
      expect(Number(lowEff.getAttribute('data-efficiency-score'))).toBeLessThan(85);
      expect(lowEff.getAttribute('data-high-efficiency')).toBe('false');

      // 1) Filter by High-Efficiency (85+) -> keeps only binder-seq-high-bal
      fireEvent.click(screen.getByTestId('binder-saved-flow-filter-high-efficiency'));
      expect(screen.getByRole('heading', { name: '바인더 고효율 균형 리포머' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: '바인더 잦은 전환 전면 집중' })).toBeNull();

      // 2) Filter by Balanced-Chain -> keeps only binder-seq-high-bal
      fireEvent.click(screen.getByTestId('binder-saved-flow-filter-balanced-chain'));
      expect(screen.getByRole('heading', { name: '바인더 고효율 균형 리포머' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: '바인더 잦은 전환 전면 집중' })).toBeNull();

      // 3) Reset via '조건 해제' -> restores both saved cards
      fireEvent.click(screen.getByRole('button', { name: '조건 해제' }));
      expect(screen.getByRole('heading', { name: '바인더 잦은 전환 전면 집중' })).toBeInTheDocument();

      // 4) Reusable Blocks Shelf also displays projected chain ratio & transition efficiency badges
      const blockChainBadges = document.querySelectorAll('[data-testid^="binder-block-chain-badge-"]');
      const blockEffBadges = document.querySelectorAll('[data-testid^="binder-block-efficiency-badge-"]');
      expect(blockChainBadges.length).toBeGreaterThan(0);
      expect(blockEffBadges.length).toBeGreaterThan(0);

      unmount();
    } finally {
      usePilatesStore.setState({
        savedSequences: prevState.savedSequences,
      });
    }
  });

  it('connects closed-loop chain balance & transition efficiency across RealTimeAiCoachStudio, DatedSequencePlanningDialog assigned occurrence, SequenceGlbRehearsalStudio cheat sheet, and LiveStageView console', () => {
    const clinicalForbidden =
      /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[1]!;

    // 1) Member 5-min core-balance mat exercise matcher + RealTimeAiCoachStudio banner
    const posteriorRecap = buildMemberPostClassRecap({
      title: '후면 스완·브리지 리포머',
      apparatus: 'reformer',
      focusTagsKo: ['둔근·하지 밸런스'],
      memberChainBalance: buildMemberFriendlyChainBalanceGuide({
        anteriorPct: 25,
        posteriorPct: 75,
      }),
    });
    const matchedMat = pickCoreBalanceMatchedMatExercise(
      INITIAL_EXERCISES,
      posteriorRecap.coreBalance5MinPoint.focusKind,
    );
    expect(matchedMat).not.toBeNull();
    expect(matchedMat!.apparatus).toBe('mat');

    const coachView = render(
      <RealTimeAiCoachStudio
        initialExercise={matchedMat}
        audienceMode="member"
        homeCareCoreBalancePoint={posteriorRecap.coreBalance5MinPoint}
      />,
    );
    const coachBanner = screen.getByTestId('ai-coach-member-core-balance-banner');
    expect(coachBanner.getAttribute('data-chain-focus')).toBe('posterior');
    expect(coachBanner.getAttribute('data-anterior-pct')).toBe('25');
    expect(coachBanner.getAttribute('data-posterior-pct')).toBe('75');
    expect(coachBanner).toHaveTextContent('5분 매트 복습');
    expect(clinicalForbidden.test(coachBanner.textContent ?? '')).toBe(false);
    coachView.unmount();

    // 2) DatedSequencePlanningDialog assigned occurrence chain/efficiency summary
    const assignedSeq = {
      id: 'seq-assigned-bal',
      title: '회차 연결 균형 리포머',
      subtitle: '',
      apparatus: 'reformer' as const,
      level: '1.5' as const,
      targetMinutes: 50,
      focusTags: ['코어'],
      createdAt: '2026-12-10T09:00:00.000Z',
      updatedAt: '2026-12-10T09:00:00.000Z',
      taughtCount: 0,
      steps: [
        {
          kind: 'exercise' as const,
          stepId: 'as-step-1',
          order: 1,
          exerciseId: refAnt.id,
          blockCategory: 'core' as const,
          durationMin: 10,
          selectedLayer: 'standard' as const,
          customSpringOverride: '2R',
        },
        {
          kind: 'exercise' as const,
          stepId: 'as-step-2',
          order: 2,
          exerciseId: refPost.id,
          blockCategory: 'extension' as const,
          durationMin: 10,
          selectedLayer: 'standard' as const,
          customSpringOverride: '2R',
        },
      ],
    };
    const datedView = render(
      <DatedSequencePlanningDialog
        onClose={vi.fn()}
        schedule={{
          locations: [
            {
              id: 'loc-as-1',
              alias: '본룸',
              equipmentIds: ['reformer'],
              propIds: [],
              notes: '',
            },
          ],
          classes: [
            {
              id: 'cls-as-1',
              title: '월요 리포머 A반',
              participantAlias: 'A반',
              locationId: 'loc-as-1',
              startDate: '2026-12-14',
              startTime: '10:00',
              endTime: '10:50',
              recurrence: 'weekly',
              weekdays: [1],
              notes: '',
            },
          ],
          exceptions: [],
        }}
        initialDate="2026-12-14"
        initialMode="day"
        initialOccurrence={{ classId: 'cls-as-1', originalDate: '2026-12-14' }}
        planning={{
          assignments: [
            {
              id: 'assign-as-1',
              classId: 'cls-as-1',
              originalDate: '2026-12-14',
              state: 'prepared',
              createdAt: '2026-12-13T10:00:00.000Z',
              updatedAt: '2026-12-13T10:00:00.000Z',
              occurrenceSnapshot: {
                date: '2026-12-14',
                startTime: '10:00',
                endTime: '10:50',
                locationId: 'loc-as-1',
              },
              sourceSequenceId: assignedSeq.id,
              sourceSequenceUpdatedAt: assignedSeq.updatedAt,
              sequenceSnapshot: assignedSeq,
            },
          ],
        }}
        savedSequences={[assignedSeq]}
        exercises={INITIAL_EXERCISES}
        onAssign={vi.fn(() => ({ success: true, message: 'ok' }))}
        onSetState={vi.fn(() => ({ success: true, message: 'ok' }))}
        onPreviewWeekCopy={vi.fn(() => ({
          success: true as const,
          message: 'ok',
          sourceStartDate: '2026-12-13',
          targetStartDate: '2026-12-20',
          proposals: [],
          skipped: [],
          conflicts: 0,
        }))}
        onCopyWeek={vi.fn(() => ({ success: true, message: 'ok', added: 0 }))}
        onLoadDraft={vi.fn(() => ({ success: true, message: 'ok' }))}
        onReplaceSnapshot={vi.fn(() => ({ success: true, message: 'ok' }))}
      />,
    );
    const assignedSummary = screen.getByTestId('dated-planning-assigned-chain-efficiency');
    expect(assignedSummary.getAttribute('data-anterior-pct')).toBe('50');
    expect(assignedSummary.getAttribute('data-posterior-pct')).toBe('50');
    expect(assignedSummary.getAttribute('data-efficiency-score')).toBe('100');
    datedView.unmount();

    // 3) SequenceGlbRehearsalStudio header pill, active-step chain pill, and 1-page cheat sheet summary
    const exMap = new Map(INITIAL_EXERCISES.map((ex) => [ex.id, ex]));
    const rehearsalView = render(
      <SequenceGlbRehearsalStudio
        sequenceTitle="리허설 체인·전환 검증"
        steps={assignedSeq.steps}
        exercisesById={exMap}
        reformerBrand="balanced-body"
        targetMinutes={50}
        dataTestId="rehearsal-closed-loop"
      />,
    );
    const rehPill = screen.getByTestId('rehearsal-closed-loop-chain-efficiency-pill');
    expect(rehPill.getAttribute('data-anterior-pct')).toBe('50');
    expect(rehPill.getAttribute('data-efficiency-score')).toBe('100');
    expect(screen.getByTestId('rehearsal-closed-loop-active-step-chain-pill')).toHaveAttribute(
      'data-chain-kind',
      'anterior',
    );
    fireEvent.click(screen.getByTestId('rehearsal-closed-loop-cheatsheet-toggle'));
    expect(
      screen.getByTestId('rehearsal-closed-loop-cheatsheet-chain-summary'),
    ).toHaveTextContent('전·후면 체인 50:50 · 기구·스프링 전환 효율 100점');
    rehearsalView.unmount();

    // 4) LiveStageView main instructor tablet console chain/efficiency pill
    const prevStore = usePilatesStore.getState();
    usePilatesStore.setState({
      activeSteps: assignedSeq.steps,
    });
    try {
      const liveView = render(<LiveStageView onOpenLogModal={vi.fn()} />);
      const livePill = screen.getByTestId('live-stage-console-chain-efficiency-pill');
      expect(livePill.getAttribute('data-active-chain')).toBe('anterior');
      expect(livePill.getAttribute('data-anterior-pct')).toBe('50');
      expect(livePill.getAttribute('data-posterior-pct')).toBe('50');
      expect(livePill.getAttribute('data-efficiency-score')).toBe('100');
      liveView.unmount();
    } finally {
      usePilatesStore.setState({
        activeSteps: prevStore.activeSteps,
      });
    }
  });

  it('copies a 1-tap 4-week chain balance & transition efficiency summary report from ClassBinderView history tab across all groups and group-scoped filters', async () => {
    const clinicalForbidden =
      /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[1]!;

    const dayMs = 24 * 60 * 60 * 1000;
    const nowMs = Date.now();
    const prevState = usePilatesStore.getState();
    const prevClipboard = navigator.clipboard;
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    const logs = [
      {
        id: 'log-4w-rep-1',
        sequenceId: 'seq-rep-1',
        sequenceTitle: '3주 전 전면 코어 리포머',
        groupId: 'grp-rep-a',
        groupName: '오전 리포머 A반',
        taughtAt: new Date(nowMs - 22 * dayMs).toISOString(),
        apparatus: 'reformer' as const,
        level: '1.5' as const,
        exerciseIds: [refAnt.id],
        rating: 5 as const,
        intensity: 'moderate' as const,
        instructorReflection: '3주 전 기록',
        stepsSnapshot: [
          {
            kind: 'exercise' as const,
            stepId: 'r1-1',
            order: 1,
            exerciseId: refAnt.id,
            blockCategory: 'core' as const,
            durationMin: 14,
            selectedLayer: 'standard' as const,
            customSpringOverride: '2R',
          },
          {
            kind: 'exercise' as const,
            stepId: 'r1-2',
            order: 2,
            exerciseId: refPost.id,
            blockCategory: 'extension' as const,
            durationMin: 6,
            selectedLayer: 'standard' as const,
            customSpringOverride: '1B',
          },
        ],
      },
      {
        id: 'log-4w-rep-2',
        sequenceId: 'seq-rep-2',
        sequenceTitle: '최근 1주 균형 무전환 리포머',
        groupId: 'grp-rep-a',
        groupName: '오전 리포머 A반',
        taughtAt: new Date(nowMs - 1 * dayMs).toISOString(),
        apparatus: 'reformer' as const,
        level: '1.5' as const,
        exerciseIds: [refAnt.id, refPost.id],
        rating: 5 as const,
        intensity: 'moderate' as const,
        instructorReflection: '최근 1주 기록',
        stepsSnapshot: [
          {
            kind: 'exercise' as const,
            stepId: 'r2-1',
            order: 1,
            exerciseId: refAnt.id,
            blockCategory: 'core' as const,
            durationMin: 10,
            selectedLayer: 'standard' as const,
            customSpringOverride: '2R',
          },
          {
            kind: 'exercise' as const,
            stepId: 'r2-2',
            order: 2,
            exerciseId: refPost.id,
            blockCategory: 'extension' as const,
            durationMin: 10,
            selectedLayer: 'standard' as const,
            customSpringOverride: '2R',
          },
        ],
      },
      {
        id: 'log-4w-rep-3',
        sequenceId: 'seq-rep-3',
        sequenceTitle: '최근 1주 저녁 후면 리포머',
        groupId: 'grp-rep-b',
        groupName: '저녁 리포머 B반',
        taughtAt: new Date(nowMs - 2 * dayMs).toISOString(),
        apparatus: 'reformer' as const,
        level: '1.5' as const,
        exerciseIds: [refPost.id],
        rating: 5 as const,
        intensity: 'intense' as const,
        instructorReflection: '저녁 후면 집중',
        stepsSnapshot: [
          {
            kind: 'exercise' as const,
            stepId: 'r3-1',
            order: 1,
            exerciseId: refPost.id,
            blockCategory: 'extension' as const,
            durationMin: 16,
            selectedLayer: 'standard' as const,
            customSpringOverride: '2R',
          },
          {
            kind: 'exercise' as const,
            stepId: 'r3-2',
            order: 2,
            exerciseId: refAnt.id,
            blockCategory: 'core' as const,
            durationMin: 4,
            selectedLayer: 'standard' as const,
            customSpringOverride: '2R',
          },
        ],
      },
    ];

    usePilatesStore.setState({
      historyLogs: logs,
      classGroups: [
        {
          id: 'grp-rep-a',
          name: '오전 리포머 A반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '월·수 10:00',
          notes: '',
        },
        {
          id: 'grp-rep-b',
          name: '저녁 리포머 B반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '화·목 19:00',
          notes: '',
        },
      ],
    });

    try {
      const exMap = new Map(INITIAL_EXERCISES.map((ex) => [ex.id, ex]));
      const directReport = formatFourWeekChainEfficiencySummaryReportKo({
        trend: buildFourWeekGroupChainEfficiencyTrend({ logs, exercisesById: exMap }),
      });
      expect(directReport).toContain('[필라테스 플로우 · 최근 4주 수업 체인 밸런스 & 전환 효율 요약]');
      expect(clinicalForbidden.test(directReport)).toBe(false);

      const { unmount } = render(<ClassBinderView view="history" onOpenLogModal={() => {}} />);
      const copyBtn = await screen.findByTestId('binder-4week-copy-report-btn');
      expect(copyBtn).not.toBeDisabled();
      expect(copyBtn.getAttribute('data-copied')).toBe('false');

      fireEvent.click(copyBtn);
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalledTimes(1);
      });
      const copiedAllReport = String(writeTextMock.mock.calls[0]?.[0] ?? '');
      expect(copiedAllReport).toContain('대상 그룹: 전체 그룹 통합');
      expect(copiedAllReport).toContain('총 3회 완료 수업');
      expect(copiedAllReport).toContain('4주 평균 전·후면 체인:');
      expect(copiedAllReport).toContain('4주 평균 기구·스프링 전환 효율:');
      expect(copiedAllReport).toContain('다음 주 수업 설계 포인트:');
      expect(clinicalForbidden.test(copiedAllReport)).toBe(false);
      expect(copyBtn.getAttribute('data-copied')).toBe('true');
      expect(screen.getByTestId('binder-4week-copy-report-status')).toHaveTextContent(
        "'전체 그룹 통합' 최근 4주 체인 밸런스·전환 효율 요약 리포트를 클립보드에 복사했습니다.",
      );
      expect(screen.getByTestId('binder-4week-report-preview-text').textContent).toBe(
        copiedAllReport,
      );

      // Switch to grp-rep-a -> copy state resets, then copies group-scoped 4-week report
      fireEvent.change(screen.getByTestId('binder-4week-group-select'), {
        target: { value: 'grp-rep-a' },
      });
      await waitFor(() => {
        expect(copyBtn.getAttribute('data-copied')).toBe('false');
      });
      fireEvent.click(copyBtn);
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalledTimes(2);
      });
      const copiedGroupReport = String(writeTextMock.mock.calls[1]?.[0] ?? '');
      expect(copiedGroupReport).toContain('대상 그룹: 오전 리포머 A반');
      expect(copiedGroupReport).toContain('총 2회 완료 수업');
      expect(clinicalForbidden.test(copiedGroupReport)).toBe(false);

      unmount();
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: prevClipboard,
      });
      usePilatesStore.setState({
        historyLogs: prevState.historyLogs,
        classGroups: prevState.classGroups,
      });
    }
  });

  it('searches high-efficiency and chain-ratio sequences by keyword, ranks 85+ sequences first for Enter load, and relays high-efficiency filter into ClassBinderView from StudioCommandPalette (⌘K)', () => {
    consumePendingBinderSavedFlowFilter();
    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[1]!;
    const cadEx =
      INITIAL_EXERCISES.find((ex) => ex.apparatus === 'cadillac') ?? INITIAL_EXERCISES[2]!;

    const prevState = usePilatesStore.getState();
    usePilatesStore.setState({
      savedSequences: [
        {
          id: 'seq-cmdk-search-low',
          title: '다중 기구 전면 집중 수업',
          subtitle: '',
          apparatus: 'mixed',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['코어'],
          createdAt: '2026-12-13T08:00:00.000Z',
          updatedAt: '2026-12-13T08:00:00.000Z',
          taughtCount: 0,
          steps: [
            {
              kind: 'exercise',
              stepId: 'low-1',
              order: 1,
              exerciseId: refAnt.id,
              blockCategory: 'core',
              durationMin: 8,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
            {
              kind: 'exercise',
              stepId: 'low-2',
              order: 2,
              exerciseId: cadEx.id,
              blockCategory: 'core',
              durationMin: 8,
              selectedLayer: 'standard',
              customSpringOverride: '1B',
            },
            {
              kind: 'exercise',
              stepId: 'low-3',
              order: 3,
              exerciseId: refAnt.id,
              blockCategory: 'core',
              durationMin: 8,
              selectedLayer: 'standard',
              customSpringOverride: '1Y',
            },
          ],
        },
        {
          id: 'seq-cmdk-search-top100',
          title: '시그니처 리포머 원플로우',
          subtitle: '스프링 고정',
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['전신 협응'],
          createdAt: '2026-12-12T08:00:00.000Z',
          updatedAt: '2026-12-12T08:00:00.000Z',
          taughtCount: 0,
          steps: [
            {
              kind: 'exercise',
              stepId: 'top-1',
              order: 1,
              exerciseId: refAnt.id,
              blockCategory: 'core',
              durationMin: 10,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
            {
              kind: 'exercise',
              stepId: 'top-2',
              order: 2,
              exerciseId: refPost.id,
              blockCategory: 'extension',
              durationMin: 10,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
          ],
        },
      ],
    });

    const onLoadSequence = vi.fn();
    const onNavigateTab = vi.fn();
    const onClose = vi.fn();

    try {
      const paletteView = render(
        <StudioCommandPalette
          open
          onClose={onClose}
          onNavigateTab={onNavigateTab}
          onLoadSequence={onLoadSequence}
          onSwitchPortalRole={vi.fn()}
          onInspectExercise3D={vi.fn()}
          onOpenNewIdea={vi.fn()}
          canStartLiveStage
        />,
      );

      expect(screen.getByTestId('cmdk-seq-filter-all')).toHaveTextContent('전체 (2)');
      expect(screen.getByTestId('cmdk-seq-filter-high-efficiency')).toHaveTextContent(
        '고효율 전환 85점+ (1)',
      );
      expect(screen.getByTestId('cmdk-seq-filter-balanced-chain')).toHaveTextContent(
        '전·후면 균형 (1)',
      );

      // 1) Typing '고효율' filters strictly to 85+ sequence and ranks it #1 for Enter key
      const searchInput = screen.getByTestId('studio-command-palette-input');
      fireEvent.change(searchInput, { target: { value: '고효율' } });
      expect(screen.getByTestId('cmdk-seq-card-seq-cmdk-search-top100')).toBeInTheDocument();
      expect(screen.queryByTestId('cmdk-seq-card-seq-cmdk-search-low')).toBeNull();
      fireEvent.keyDown(searchInput, { key: 'Enter' });
      expect(onLoadSequence).toHaveBeenCalledWith('seq-cmdk-search-top100');

      // 2) Typing chain ratio '50:50' also matches the balanced sequence directly
      fireEvent.change(searchInput, { target: { value: '50:50' } });
      expect(screen.getByTestId('cmdk-seq-card-seq-cmdk-search-top100')).toBeInTheDocument();
      expect(
        screen.getByTestId('cmdk-seq-efficiency-badge-seq-cmdk-search-top100'),
      ).toHaveTextContent('전환 0회');

      // 3) Clicking '바인더 고효율 목록' relays high-efficiency filter into ClassBinderView
      fireEvent.click(screen.getByTestId('cmdk-open-binder-flow-filter-btn'));
      expect(onNavigateTab).toHaveBeenCalledWith('binder');
      paletteView.unmount();

      const binderView = render(<ClassBinderView view="saved" onOpenLogModal={() => {}} />);
      expect(
        screen.getByTestId('binder-saved-flow-filter-high-efficiency'),
      ).toHaveAttribute('aria-pressed', 'true');
      expect(
        screen.getByRole('heading', { name: '시그니처 리포머 원플로우' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: '다중 기구 전면 집중 수업' }),
      ).toBeNull();
      binderView.unmount();
    } finally {
      consumePendingBinderSavedFlowFilter();
      usePilatesStore.setState({
        savedSequences: prevState.savedSequences,
      });
    }
  });

  it('copies per-group 4-week chain balance & transition efficiency summary reports in 1 tap from InstructorScheduleView weekly group detail panel while excluding 1:1 private slots', async () => {
    const prevState = usePilatesStore.getState();
    const anteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const posteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[1]!;

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    const prevClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    usePilatesStore.setState({
      classGroups: [
        {
          id: 'grp-sched-4w-core',
          name: '화목 오전 코어반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '화·목 10:00',
          notes: '',
        },
        {
          id: 'grp-sched-4w-post',
          name: '수금 저녁 신전반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '수·금 19:00',
          notes: '',
        },
        {
          id: 'grp-sched-4w-priv',
          name: '박회원 1:1 프라이빗',
          type: 'private',
          defaultLevel: '1.0',
          scheduleLabel: '화 15:00',
          notes: '',
        },
      ],
      historyLogs: [
        {
          id: 'hist-sched-4w-core-1',
          sequenceId: 'seq-sched-4w-core',
          sequenceTitle: '코어반 3주 전 수업',
          groupId: 'grp-sched-4w-core',
          groupName: '화목 오전 코어반',
          taughtAt: '2026-11-26T01:00:00.000Z',
          apparatus: 'reformer',
          level: '1.5',
          exerciseIds: [anteriorEx.id, posteriorEx.id],
          rating: 5,
          intensity: 'moderate',
          instructorReflection: '',
          stepsSnapshot: [
            {
              kind: 'exercise',
              stepId: 'st-c1-1',
              order: 1,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 14,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'st-c1-2',
              order: 2,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 14,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
            {
              kind: 'exercise',
              stepId: 'st-c1-3',
              order: 3,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 8,
              selectedLayer: 'standard',
              customSpringOverride: '1R',
            },
          ],
        },
        {
          id: 'hist-sched-4w-core-2',
          sequenceId: 'seq-sched-4w-core',
          sequenceTitle: '코어반 최근 1주 수업',
          groupId: 'grp-sched-4w-core',
          groupName: '화목 오전 코어반',
          taughtAt: '2026-12-15T01:00:00.000Z',
          apparatus: 'reformer',
          level: '1.5',
          exerciseIds: [anteriorEx.id, posteriorEx.id],
          rating: 5,
          intensity: 'moderate',
          instructorReflection: '',
          stepsSnapshot: [
            {
              kind: 'exercise',
              stepId: 'st-c2-1',
              order: 1,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 15,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'st-c2-2',
              order: 2,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 15,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'st-c2-3',
              order: 3,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 10,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
          ],
        },
        {
          id: 'hist-sched-4w-post-1',
          sequenceId: 'seq-sched-4w-post',
          sequenceTitle: '신전반 최근 1주 수업',
          groupId: 'grp-sched-4w-post',
          groupName: '수금 저녁 신전반',
          taughtAt: '2026-12-16T10:00:00.000Z',
          apparatus: 'reformer',
          level: '1.5',
          exerciseIds: [posteriorEx.id, anteriorEx.id],
          rating: 5,
          intensity: 'intense',
          instructorReflection: '',
          stepsSnapshot: [
            {
              kind: 'exercise',
              stepId: 'st-p1-1',
              order: 1,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 16,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'st-p1-2',
              order: 2,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 16,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'st-p1-3',
              order: 3,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 8,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
          ],
        },
      ],
      instructorSchedule: {
        locations: [
          {
            id: 'loc-sched-4w',
            alias: '메인 리포머 룸',
            equipmentIds: ['reformer'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-sched-4w-core',
            title: '화목 오전 코어반 정규 수업',
            participantAlias: '화목 오전 코어반',
            locationId: 'loc-sched-4w',
            startDate: '2026-12-15',
            untilDate: '2026-12-20',
            startTime: '10:00',
            endTime: '10:50',
            recurrence: 'weekly',
            weekdays: [2, 4],
            notes: '',
          },
          {
            id: 'cls-sched-4w-post',
            title: '수금 저녁 신전반 정규 수업',
            participantAlias: '수금 저녁 신전반',
            locationId: 'loc-sched-4w',
            startDate: '2026-12-16',
            untilDate: '2026-12-20',
            startTime: '19:00',
            endTime: '19:50',
            recurrence: 'weekly',
            weekdays: [3, 5],
            notes: '',
          },
          {
            id: 'cls-sched-4w-priv',
            title: '박회원 1:1 개인 레슨',
            participantAlias: '박회원 1:1 프라이빗',
            locationId: 'loc-sched-4w',
            startDate: '2026-12-15',
            startTime: '15:00',
            endTime: '15:50',
            recurrence: 'once',
            weekdays: [],
            notes: '',
          },
        ],
        exceptions: [],
      },
    });

    try {
      const view = render(<InstructorScheduleView today="2026-12-15" />);
      fireEvent.click(screen.getByRole('button', { name: '주간 보기' }));

      const panel = screen.getByTestId('schedule-weekly-group-detail-panel');
      expect(panel).toBeInTheDocument();

      // Private 1:1 slot is excluded from weekly group detail tabs
      expect(screen.getByTestId('schedule-weekly-group-tab-grp-sched-4w-core')).toBeInTheDocument();
      expect(screen.getByTestId('schedule-weekly-group-tab-grp-sched-4w-post')).toBeInTheDocument();
      expect(screen.queryByTestId('schedule-weekly-group-tab-grp-sched-4w-priv')).toBeNull();

      // Default active group: 화목 오전 코어반 (2 weekly scheduled occurrences, 2 history sessions)
      const chainBadge = screen.getByTestId('schedule-weekly-group-chain-badge');
      expect(Number(chainBadge.getAttribute('data-anterior-pct'))).toBeGreaterThanOrEqual(62);
      expect(chainBadge).toHaveTextContent('몸 앞쪽 동작이 많아요');

      const effBadge = screen.getByTestId('schedule-weekly-group-efficiency-badge');
      expect(effBadge.getAttribute('data-total-sessions')).toBe('2');

      // 1-tap copy report for 화목 오전 코어반
      const copyBtn = screen.getByTestId('schedule-weekly-group-copy-report-btn');
      fireEvent.click(copyBtn);
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalledTimes(1);
      });
      const copiedCoreReport = String(writeTextMock.mock.calls[0]?.[0] ?? '');
      expect(copiedCoreReport).toContain(
        '[반별 4주 기록]',
      );
      expect(copiedCoreReport).toContain('[반별 4주 기록] 화목 오전 코어반');
      expect(copiedCoreReport).toContain('예정 수업 · 화 10:00 · 목 10:00 (이번 주 2회)');
      expect(copiedCoreReport).toContain('4주 평균 앞뒤 동작 비율');
      expect(copiedCoreReport).toContain('기구·스프링 전환 점수');
      expect(copiedCoreReport).toContain('다음 수업에서 살펴볼 부분');
      expect(screen.getByTestId('schedule-weekly-group-copy-report-status')).toHaveTextContent(
        '화목 오전 코어반',
      );
      expect(copyBtn).toHaveTextContent('4주 기록 복사됨');

      // Switching to 수금 저녁 신전반 resets copied button state and updates report to posterior-dominant group
      fireEvent.click(screen.getByTestId('schedule-weekly-group-tab-grp-sched-4w-post'));
      expect(copyBtn).toHaveTextContent('4주 기록 복사');
      expect(screen.queryByTestId('schedule-weekly-group-copy-report-status')).toBeNull();
      expect(screen.getByTestId('schedule-weekly-group-chain-badge')).toHaveTextContent(
        '몸 뒤쪽 동작이 많아요',
      );

      // Simulate clipboard rejection fallback -> automatically opens report preview disclosure
      writeTextMock.mockRejectedValueOnce(new Error('Clipboard denied'));
      fireEvent.click(copyBtn);
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalledTimes(2);
        expect(copyBtn).not.toHaveTextContent('복사됨');
      });
      expect(
        screen.getByTestId('schedule-weekly-group-report-preview-disclosure'),
      ).toHaveAttribute('open');
      expect(screen.getByTestId('schedule-weekly-group-report-preview-text')).toHaveTextContent(
        '[반별 4주 기록] 수금 저녁 신전반',
      );
      expect(screen.getByTestId('schedule-weekly-group-report-preview-text')).toHaveTextContent(
        '예정 수업 · 수 19:00 · 금 19:00 (이번 주 2회)',
      );

      view.unmount();
    } finally {
      if (prevClipboardDescriptor) {
        Object.defineProperty(navigator, 'clipboard', prevClipboardDescriptor);
      }
      localStorage.removeItem('pilates-flow-browse-schedule');
      usePilatesStore.setState({
        classGroups: prevState.classGroups,
        historyLogs: prevState.historyLogs,
        instructorSchedule: prevState.instructorSchedule,
      });
    }
  });

  it('launches zero-copy 3D continuous rehearsal from StudioCommandPalette (Cmd+K) saved sequence cards and Shift+Enter without overwriting the active Workbench draft', async () => {
    const prevState = usePilatesStore.getState();
    const reformerEx =
      INITIAL_EXERCISES.find((ex) => ex.apparatus === 'reformer') ?? INITIAL_EXERCISES[0]!;
    const snapshotOnlyExercise: MovementSnapshot = {
      ...reformerEx,
      id: 'ex-cmdk-snapshot-custom-3d',
      nameKo: '커스텀 스냅샷 리포머 롱스트레치',
      nameEn: 'Custom Snapshot Long Stretch',
      capturedAt: '2026-12-14T02:00:00.000Z',
    };

    usePilatesStore.setState({
      activeSequenceId: 'draft-protected-workbench-id',
      activeTitle: '작성 중인 미저장 워크벤치 초안',
      activeSteps: [
        {
          kind: 'exercise',
          stepId: 'draft-step-keep-1',
          order: 1,
          exerciseId: reformerEx.id,
          blockCategory: 'core',
          durationMin: 7,
          selectedLayer: 'standard',
          customSpringOverride: '2R',
          instructorNote: '절대 덮어쓰면 안 되는 초안 메모',
        },
      ],
      savedSequences: [
        {
          id: 'seq-cmdk-zerocopy-3d',
          title: '⌘K 제로카피 3D 리허설 시퀀스',
          subtitle: '워크벤치 초안 보존 리허설',
          focusTags: ['리포머'],
          taughtCount: 0,
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          createdAt: '2026-12-14T02:00:00.000Z',
          updatedAt: '2026-12-14T02:00:00.000Z',
          steps: [
            {
              kind: 'exercise',
              stepId: 'st-zc-1',
              order: 1,
              exerciseId: reformerEx.id,
              blockCategory: 'core',
              durationMin: 12,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'st-zc-2',
              order: 2,
              exerciseId: snapshotOnlyExercise.id,
              exerciseSnapshot: snapshotOnlyExercise,
              blockCategory: 'core',
              durationMin: 12,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
          ],
        },
        ...prevState.savedSequences,
      ],
    });

    const onLoadSequence = vi.fn();
    const onClose = vi.fn();

    try {
      const view = render(
        <StudioCommandPalette
          open
          onClose={onClose}
          onNavigateTab={vi.fn()}
          onLoadSequence={onLoadSequence}
          onSwitchPortalRole={vi.fn()}
          onInspectExercise3D={vi.fn()}
          onOpenNewIdea={vi.fn()}
          canStartLiveStage
        />,
      );

      const rehearseBtn = screen.getByTestId('cmdk-seq-rehearse-3d-seq-cmdk-zerocopy-3d');
      fireEvent.pointerEnter(rehearseBtn);
      fireEvent.click(rehearseBtn);

      const rehearsalDialog = await screen.findByTestId('cmdk-sequence-glb-rehearsal-dialog');
      expect(rehearsalDialog).toBeInTheDocument();
      expect(rehearsalDialog).toHaveTextContent('⌘K 제로카피 3D 리허설 시퀀스');

      // Zero-copy guarantee: Workbench draft & store remain 100% untouched
      expect(onLoadSequence).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
      const midState = usePilatesStore.getState();
      expect(midState.activeSequenceId).toBe('draft-protected-workbench-id');
      expect(midState.activeTitle).toBe('작성 중인 미저장 워크벤치 초안');
      expect(midState.activeSteps).toHaveLength(1);
      expect(midState.activeSteps[0]?.instructorNote).toBe('절대 덮어쓰면 안 되는 초안 메모');

      // Close modal via close button inside rehearsal studio, then verify Shift+Enter shortcut
      fireEvent.click(screen.getByTestId('cmdk-sequence-glb-rehearsal-close-btn'));
      await waitFor(() => {
        expect(screen.queryByTestId('cmdk-sequence-glb-rehearsal-dialog')).toBeNull();
      });

      const searchInput = screen.getByTestId('studio-command-palette-input');
      fireEvent.change(searchInput, { target: { value: '고효율' } });
      fireEvent.keyDown(searchInput, { key: 'Enter', shiftKey: true });

      expect(await screen.findByTestId('cmdk-sequence-glb-rehearsal-dialog')).toBeInTheDocument();
      expect(onLoadSequence).not.toHaveBeenCalled();
      expect(usePilatesStore.getState().activeTitle).toBe('작성 중인 미저장 워크벤치 초안');

      view.unmount();
    } finally {
      usePilatesStore.setState({
        activeSequenceId: prevState.activeSequenceId,
        activeTitle: prevState.activeTitle,
        activeSteps: prevState.activeSteps,
        savedSequences: prevState.savedSequences,
      });
    }
  });

  it('recommends high-compensation-fit saved sequences for skewed 4-week groups in InstructorScheduleView weekly group detail panel and supports 1-tap occurrence assignment & Workbench relay', async () => {
    const prevState = usePilatesStore.getState();
    const anteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const posteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[1]!;

    usePilatesStore.setState({
      classGroups: [
        {
          id: 'grp-rec-skew',
          name: '월수 오전 코어편중반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '월·수 10:00',
          notes: '',
        },
        {
          id: 'grp-rec-bal',
          name: '화목 오후 균형반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '화·목 14:00',
          notes: '',
        },
      ],
      historyLogs: [
        {
          id: 'hist-rec-skew-1',
          sequenceId: 'seq-old-ant',
          sequenceTitle: '전면 코어 위주 수업',
          groupId: 'grp-rec-skew',
          groupName: '월수 오전 코어편중반',
          taughtAt: '2026-12-12T01:00:00.000Z',
          apparatus: 'reformer',
          level: '1.5',
          exerciseIds: [anteriorEx.id, posteriorEx.id],
          rating: 5,
          intensity: 'moderate',
          instructorReflection: '',
          stepsSnapshot: [
            {
              kind: 'exercise',
              stepId: 'sk-1',
              order: 1,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 18,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'sk-2',
              order: 2,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 18,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'sk-3',
              order: 3,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 8,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
          ],
        },
        {
          id: 'hist-rec-bal-1',
          sequenceId: 'seq-old-bal',
          sequenceTitle: '균형 수업',
          groupId: 'grp-rec-bal',
          groupName: '화목 오후 균형반',
          taughtAt: '2026-12-13T05:00:00.000Z',
          apparatus: 'reformer',
          level: '1.5',
          exerciseIds: [anteriorEx.id, posteriorEx.id],
          rating: 5,
          intensity: 'moderate',
          instructorReflection: '',
          stepsSnapshot: [
            {
              kind: 'exercise',
              stepId: 'bl-1',
              order: 1,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 15,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'bl-2',
              order: 2,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 15,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
          ],
        },
      ],
      savedSequences: [
        {
          id: 'seq-rec-posterior-opt',
          title: '후면 신전·둔근 최적 보완 리포머',
          subtitle: '후면 체인 집중 보강',
          focusTags: ['후면 보강'],
          taughtCount: 2,
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          createdAt: '2026-12-14T01:00:00.000Z',
          updatedAt: '2026-12-14T01:00:00.000Z',
          steps: [
            {
              kind: 'exercise',
              stepId: 'po-1',
              order: 1,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 18,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'po-2',
              order: 2,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 18,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'po-3',
              order: 3,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 8,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
          ],
        },
        {
          id: 'seq-rec-anterior-caution',
          title: '전면 복부 과집중 시퀀스',
          subtitle: '전면 편중 주의',
          focusTags: ['코어'],
          taughtCount: 1,
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          createdAt: '2026-12-14T01:00:00.000Z',
          updatedAt: '2026-12-14T01:00:00.000Z',
          steps: [
            {
              kind: 'exercise',
              stepId: 'ac-1',
              order: 1,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 24,
              selectedLayer: 'standard',
              customSpringOverride: '1R',
            },
            {
              kind: 'exercise',
              stepId: 'ac-2',
              order: 2,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 20,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
          ],
        },
      ],
      instructorSchedule: {
        locations: [
          {
            id: 'loc-rec-4w',
            alias: '리포머 스튜디오 A',
            equipmentIds: ['reformer'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-rec-skew',
            title: '월수 오전 코어편중반 수업',
            participantAlias: '월수 오전 코어편중반',
            locationId: 'loc-rec-4w',
            startDate: '2026-12-14',
            untilDate: '2026-12-20',
            startTime: '10:00',
            endTime: '10:50',
            recurrence: 'weekly',
            weekdays: [1, 3],
            notes: '',
          },
          {
            id: 'cls-rec-bal',
            title: '화목 오후 균형반 수업',
            participantAlias: '화목 오후 균형반',
            locationId: 'loc-rec-4w',
            startDate: '2026-12-15',
            untilDate: '2026-12-20',
            startTime: '14:00',
            endTime: '14:50',
            recurrence: 'weekly',
            weekdays: [2, 4],
            notes: '',
          },
        ],
        exceptions: [],
      },
    });

    try {
      const view = render(<InstructorScheduleView today="2026-12-14" />);
      fireEvent.click(screen.getByRole('button', { name: '주간 보기' }));

      // Active skewed group (월수 오전 코어편중반) displays posterior-compensating recommendation
      const recStrip = screen.getByTestId('schedule-weekly-group-recommendations');
      expect(recStrip).toHaveAttribute('data-compensation-target', 'posterior');
      const optCard = screen.getByTestId('schedule-weekly-group-rec-card-seq-rec-posterior-opt');
      expect(optCard).toHaveAttribute('data-fit-grade', 'optimal');
      expect(Number(optCard.getAttribute('data-fit-score'))).toBeGreaterThanOrEqual(80);
      // Caution sequence worsening anterior skew is filtered out
      expect(
        screen.queryByTestId('schedule-weekly-group-rec-card-seq-rec-anterior-caution'),
      ).toBeNull();

      // 1-tap assign recommended sequence to this week's upcoming slot (월 10:00)
      fireEvent.click(
        screen.getByTestId('schedule-weekly-group-rec-assign-seq-rec-posterior-opt'),
      );
      const assigned = usePilatesStore
        .getState()
        .datedSequencePlanning?.assignments.find(
          (item) =>
            item.classId === 'cls-rec-skew' &&
            (item.originalDate === '2026-12-14' || item.originalDate === '2026-12-16') &&
            item.sequenceSnapshot.title === '후면 신전·둔근 최적 보완 리포머',
        );
      expect(assigned).toBeDefined();

      // Switching to balanced group (화목 오후 균형반, 50:50) hides skewed recommendation strip
      fireEvent.click(screen.getByTestId('schedule-weekly-group-tab-grp-rec-bal'));
      expect(screen.queryByTestId('schedule-weekly-group-recommendations')).toBeNull();

      // Switch back to skewed group and open recommended sequence in Workbench
      fireEvent.click(screen.getByTestId('schedule-weekly-group-tab-grp-rec-skew'));
      fireEvent.click(
        screen.getByTestId('schedule-weekly-group-rec-workbench-seq-rec-posterior-opt'),
      );
      expect(usePilatesStore.getState().activeTab).toBe('workbench');
      expect(usePilatesStore.getState().activeSequenceId).toBe('seq-rec-posterior-opt');
      expect(usePilatesStore.getState().activeTargetGroupId).toBe('grp-rec-skew');

      view.unmount();
    } finally {
      localStorage.removeItem('pilates-flow-browse-schedule');
      usePilatesStore.setState({
        activeTab: prevState.activeTab,
        activeSequenceId: prevState.activeSequenceId,
        activeTitle: prevState.activeTitle,
        activeSteps: prevState.activeSteps,
        activeTargetGroupId: prevState.activeTargetGroupId,
        classGroups: prevState.classGroups,
        historyLogs: prevState.historyLogs,
        savedSequences: prevState.savedSequences,
        instructorSchedule: prevState.instructorSchedule,
        datedSequencePlanning: prevState.datedSequencePlanning,
      });
    }
  });

  it('copies a combined 4-week chain/efficiency summary & 1-to-4-week progressive curriculum report in 1 tap from CurriculumProgressionSheet with clipboard fallback preview', async () => {
    const clinicalForbidden =
      /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;
    const prevState = usePilatesStore.getState();
    const anteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const posteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[1]!;

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    const prevClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    const nowMs = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    usePilatesStore.setState({
      classGroups: [
        {
          id: 'grp-curr-report-1',
          name: '화목 저녁 코어밸런스반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '화·목 19:30',
          notes: '',
        },
      ],
      historyLogs: [
        {
          id: 'hist-curr-rep-1',
          sequenceId: 'seq-curr-hist-1',
          sequenceTitle: '코어밸런스반 최근 수업',
          groupId: 'grp-curr-report-1',
          groupName: '화목 저녁 코어밸런스반',
          taughtAt: new Date(nowMs - 2 * dayMs).toISOString(),
          apparatus: 'reformer',
          level: '1.5',
          exerciseIds: [anteriorEx.id, posteriorEx.id],
          rating: 5,
          intensity: 'moderate',
          instructorReflection: '',
          stepsSnapshot: [
            {
              kind: 'exercise',
              stepId: 'cr-1',
              order: 1,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 18,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'cr-2',
              order: 2,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 18,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'cr-3',
              order: 3,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 8,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
          ],
        },
      ],
    });

    try {
      const view = render(<CurriculumProgressionSheet />);
      const copyBtn = screen.getByTestId('curriculum-copy-4week-report-btn');
      expect(copyBtn).toHaveTextContent('4주 요약·설계안 리포트 복사');

      fireEvent.click(copyBtn);
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalledTimes(1);
      });

      const reportText = String(writeTextMock.mock.calls[0]?.[0] ?? '');
      expect(reportText).toContain(
        '[필라테스 플로우 · 그룹 최근 4주 체인·전환 요약 & 4주 점진 커리큘럼 설계안]',
      );
      expect(reportText).toContain('• 대상 그룹: 화목 저녁 코어밸런스반');
      expect(reportText).toContain('[1] 최근 4주 수업 체인 균형 & 전환 효율 요약');
      expect(reportText).toContain('• 4주 평균 전·후면 체인:');
      expect(reportText).toContain('• 4주 평균 기구·스프링 전환 효율:');
      expect(reportText).toContain('[2] 1~4주차 점진 커리큘럼 설계안');
      expect(reportText).toContain('• 4주 설계 평균:');
      expect(reportText).toContain('1주차');
      expect(reportText).toContain('4주차');
      expect(clinicalForbidden.test(reportText)).toBe(false);

      expect(copyBtn).toHaveTextContent('4주 요약·설계안 복사됨');
      expect(screen.getByTestId('curriculum-copy-report-status')).toHaveTextContent(
        '화목 저녁 코어밸런스반',
      );

      // Switching theme resets copied state cleanly
      fireEvent.change(screen.getByTestId('curriculum-theme-select'), {
        target: { value: 'lower-glute-sculpt' },
      });
      expect(copyBtn).toHaveTextContent('4주 요약·설계안 리포트 복사');

      // Clipboard rejection fallback auto-expands preview drawer
      writeTextMock.mockRejectedValueOnce(new Error('Clipboard blocked'));
      fireEvent.click(copyBtn);
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalledTimes(2);
      });
      expect(screen.getByTestId('curriculum-report-preview-disclosure')).toHaveAttribute('open');
      expect(screen.getByTestId('curriculum-report-preview-text')).toHaveTextContent(
        '하지 정렬 & 둔근 파워 4주 프로그램',
      );

      view.unmount();
    } finally {
      if (prevClipboardDescriptor) {
        Object.defineProperty(navigator, 'clipboard', prevClipboardDescriptor);
      }
      usePilatesStore.setState({
        classGroups: prevState.classGroups,
        historyLogs: prevState.historyLogs,
      });
    }
  });

  it('batch-assigns a recommended compensating sequence across all remaining weekly occurrences of a group in 1 tap while skipping past dates and preserving prepared slots', async () => {
    const prevState = usePilatesStore.getState();
    const anteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const posteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[1]!;

    usePilatesStore.setState({
      classGroups: [
        {
          id: 'grp-batch-rem',
          name: '주4회 오전 코어편중반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '월·화·목·토 10:00',
          notes: '',
        },
      ],
      historyLogs: [
        {
          id: 'hist-batch-rem-1',
          sequenceId: 'seq-batch-old',
          sequenceTitle: '전면 코어 수업',
          groupId: 'grp-batch-rem',
          groupName: '주4회 오전 코어편중반',
          taughtAt: '2026-12-13T01:00:00.000Z',
          apparatus: 'reformer',
          level: '1.5',
          exerciseIds: [anteriorEx.id, posteriorEx.id],
          rating: 5,
          intensity: 'moderate',
          instructorReflection: '',
          stepsSnapshot: [
            {
              kind: 'exercise',
              stepId: 'br-1',
              order: 1,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 20,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'br-2',
              order: 2,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 18,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'br-3',
              order: 3,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 8,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
          ],
        },
      ],
      savedSequences: [
        {
          id: 'seq-batch-post-opt',
          title: '후면 보완 주간 일괄 시퀀스',
          subtitle: '후면 신전 보강',
          focusTags: ['후면'],
          taughtCount: 1,
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          createdAt: '2026-12-14T01:00:00.000Z',
          updatedAt: '2026-12-14T01:00:00.000Z',
          steps: [
            {
              kind: 'exercise',
              stepId: 'bpo-1',
              order: 1,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 20,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'bpo-2',
              order: 2,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 20,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'bpo-3',
              order: 3,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 8,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
          ],
        },
        {
          id: 'seq-batch-prepared-keep',
          title: '토요일 확정 준비 완료 시퀀스',
          subtitle: '기존 확정 계획',
          focusTags: ['균형'],
          taughtCount: 1,
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          createdAt: '2026-12-14T00:00:00.000Z',
          updatedAt: '2026-12-14T00:00:00.000Z',
          steps: [
            {
              kind: 'exercise',
              stepId: 'bpk-1',
              order: 1,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 20,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
            {
              kind: 'exercise',
              stepId: 'bpk-2',
              order: 2,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 20,
              selectedLayer: 'standard',
              customSpringOverride: '1R 1B',
            },
          ],
        },
      ],
      datedSequencePlanning: {
        assignments: [],
      },
      instructorSchedule: {
        locations: [
          {
            id: 'loc-batch-rem',
            alias: '메인 스튜디오',
            equipmentIds: ['reformer'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-batch-rem',
            title: '주4회 오전 코어편중반 정규 수업',
            participantAlias: '주4회 오전 코어편중반',
            locationId: 'loc-batch-rem',
            startDate: '2026-12-14',
            untilDate: '2026-12-20',
            startTime: '10:00',
            endTime: '10:50',
            recurrence: 'weekly',
            weekdays: [1, 2, 4, 6],
            notes: '',
          },
        ],
        exceptions: [],
      },
    });

    // Pre-assign Thursday (draft) and Saturday (prepared)
    usePilatesStore.getState().assignSequenceToOccurrence({
      sequenceId: 'seq-batch-prepared-keep',
      classId: 'cls-batch-rem',
      originalDate: '2026-12-17',
      state: 'draft',
    });
    usePilatesStore.getState().assignSequenceToOccurrence({
      sequenceId: 'seq-batch-prepared-keep',
      classId: 'cls-batch-rem',
      originalDate: '2026-12-19',
      state: 'prepared',
    });

    try {
      // today = Tuesday 2026-12-15 -> Monday 2026-12-14 is past; Tue (15), Thu (17), Sat (19) are 3 remaining slots
      const view = render(<InstructorScheduleView today="2026-12-15" />);
      fireEvent.click(screen.getByRole('button', { name: '주간 보기' }));

      const batchBtn = screen.getByTestId(
        'schedule-weekly-group-rec-assign-all-remaining-seq-batch-post-opt',
      );
      expect(batchBtn).toHaveAttribute('data-remaining-count', '3');
      expect(batchBtn).toHaveTextContent('남은 3회에 연결');

      fireEvent.click(batchBtn);

      const statusBanner = screen.getByTestId('schedule-weekly-group-batch-assign-status');
      expect(statusBanner).toHaveTextContent('남은 3회');
      expect(statusBanner).toHaveTextContent('2회에');
      expect(statusBanner).toHaveTextContent('준비 완료 1회 유지');

      const assignments =
        usePilatesStore.getState().datedSequencePlanning?.assignments ?? [];
      // 1) Past Monday (2026-12-14) skipped
      expect(
        assignments.find((a) => a.originalDate === '2026-12-14'),
      ).toBeUndefined();
      // 2) Remaining unassigned Tuesday (2026-12-15) assigned
      expect(
        assignments.find((a) => a.originalDate === '2026-12-15')?.sequenceSnapshot.title,
      ).toBe('후면 보완 주간 일괄 시퀀스');
      // 3) Remaining draft Thursday (2026-12-17) updated to recommended sequence
      expect(
        assignments.find((a) => a.originalDate === '2026-12-17')?.sequenceSnapshot.title,
      ).toBe('후면 보완 주간 일괄 시퀀스');
      // 4) Remaining prepared Saturday (2026-12-19) preserved untouched
      const satAssign = assignments.find((a) => a.originalDate === '2026-12-19');
      expect(satAssign?.state).toBe('prepared');
      expect(satAssign?.sequenceSnapshot.title).toBe('토요일 확정 준비 완료 시퀀스');

      view.unmount();
    } finally {
      localStorage.removeItem('pilates-flow-browse-schedule');
      usePilatesStore.setState({
        classGroups: prevState.classGroups,
        historyLogs: prevState.historyLogs,
        savedSequences: prevState.savedSequences,
        instructorSchedule: prevState.instructorSchedule,
        datedSequencePlanning: prevState.datedSequencePlanning,
      });
    }
  });

  it('auto-generates a 50-minute deficit-chain compensating sequence draft into Workbench in 1 tap when no suitable saved sequence exists for a skewed 4-week group', async () => {
    const prevState = usePilatesStore.getState();
    const anteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const posteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[1]!;

    usePilatesStore.setState({
      classGroups: [
        {
          id: 'grp-autodraft-skew',
          name: '화목 후면부족 그룹반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '화·목 11:00',
          notes: '',
        },
      ],
      historyLogs: [
        {
          id: 'hist-autodraft-1',
          sequenceId: 'seq-autodraft-old',
          sequenceTitle: '전면 집중 수업',
          groupId: 'grp-autodraft-skew',
          groupName: '화목 후면부족 그룹반',
          taughtAt: '2026-12-13T02:00:00.000Z',
          apparatus: 'reformer',
          level: '1.5',
          exerciseIds: [anteriorEx.id, posteriorEx.id],
          rating: 5,
          intensity: 'moderate',
          instructorReflection: '',
          stepsSnapshot: [
            {
              kind: 'exercise',
              stepId: 'ad-1',
              order: 1,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 22,
              selectedLayer: 'standard',
              customSpringOverride: '1R',
            },
            {
              kind: 'exercise',
              stepId: 'ad-2',
              order: 2,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 18,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
            {
              kind: 'exercise',
              stepId: 'ad-3',
              order: 3,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 6,
              selectedLayer: 'standard',
              customSpringOverride: '1B',
            },
          ],
        },
      ],
      // Only an unsuitable anterior-heavy 'caution' sequence exists -> 0 suitable compensating saved sequences
      savedSequences: [
        {
          id: 'seq-only-unsuitable-ant',
          title: '전면 복부 단독 시퀀스',
          subtitle: '전면 과집중',
          focusTags: ['코어'],
          taughtCount: 0,
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          createdAt: '2026-12-14T01:00:00.000Z',
          updatedAt: '2026-12-14T01:00:00.000Z',
          steps: [
            {
              kind: 'exercise',
              stepId: 'ua-1',
              order: 1,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 25,
              selectedLayer: 'standard',
              customSpringOverride: '1R',
            },
            {
              kind: 'exercise',
              stepId: 'ua-2',
              order: 2,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 25,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
          ],
        },
      ],
      instructorSchedule: {
        locations: [
          {
            id: 'loc-autodraft',
            alias: '리포머 룸 1',
            equipmentIds: ['reformer'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-autodraft',
            title: '화목 후면부족 그룹반 수업',
            participantAlias: '화목 후면부족 그룹반',
            locationId: 'loc-autodraft',
            startDate: '2026-12-15',
            untilDate: '2026-12-20',
            startTime: '11:00',
            endTime: '11:50',
            recurrence: 'weekly',
            weekdays: [2, 4],
            notes: '',
          },
        ],
        exceptions: [],
      },
    });

    try {
      const view = render(<InstructorScheduleView today="2026-12-15" />);
      fireEvent.click(screen.getByRole('button', { name: '주간 보기' }));

      expect(screen.getByTestId('schedule-weekly-group-rec-empty')).toBeInTheDocument();
      const genBtn = screen.getByTestId(
        'schedule-weekly-group-generate-compensating-draft-btn',
      );
      expect(genBtn).toHaveTextContent('몸 뒤쪽 중심 50분 초안 열기');

      fireEvent.click(genBtn);

      const nextState = usePilatesStore.getState();
      expect(nextState.activeTab).toBe('workbench');
      expect(nextState.activeTargetGroupId).toBe('grp-autodraft-skew');
      expect(nextState.activeTargetMinutes).toBe(50);
      expect(nextState.activeTitle).toContain('화목 후면부족 그룹반');
      expect(nextState.activeTitle).toContain('50분 초안');

      const totalMinutes = nextState.activeSteps.reduce(
        (sum, step) => sum + step.durationMin,
        0,
      );
      expect(totalMinutes).toBe(50);

      const exById = new Map(nextState.exercises.map((ex) => [ex.id, ex]));
      const draftPostMinutes = nextState.activeSteps.reduce((acc, st) => {
        const ex = exById.get(st.exerciseId);
        if (!ex) return acc;
        const chains = classifyExerciseMuscleChains(ex);
        return chains.posterior ? acc + st.durationMin : acc;
      }, 0);
      expect(draftPostMinutes).toBeGreaterThanOrEqual(25);

      view.unmount();
    } finally {
      localStorage.removeItem('pilates-flow-browse-schedule');
      usePilatesStore.setState({
        activeTab: prevState.activeTab,
        activeSequenceId: prevState.activeSequenceId,
        activeTitle: prevState.activeTitle,
        activeSubtitle: prevState.activeSubtitle,
        activeTargetMinutes: prevState.activeTargetMinutes,
        activeSteps: prevState.activeSteps,
        activeTargetGroupId: prevState.activeTargetGroupId,
        classGroups: prevState.classGroups,
        historyLogs: prevState.historyLogs,
        savedSequences: prevState.savedSequences,
        instructorSchedule: prevState.instructorSchedule,
      });
    }
  });

  it('auto-generates a 50-minute compensating sequence, saves it to binder storage, and batch-assigns all remaining weekly occurrences in 1 tap from InstructorScheduleView weekly group detail panel', async () => {
    const prevState = usePilatesStore.getState();
    const anteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const posteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[1]!;

    usePilatesStore.setState({
      activeTab: 'schedule',
      classGroups: [
        {
          id: 'grp-oneclick-all',
          name: '수금 후면보강 통합반',
          type: 'group',
          defaultLevel: '1.5',
          scheduleLabel: '월·수·금·토 10:30',
          notes: '',
        },
      ],
      historyLogs: [
        {
          id: 'hist-oneclick-1',
          sequenceId: 'seq-oneclick-old',
          sequenceTitle: '전면 복부 중심 수업',
          groupId: 'grp-oneclick-all',
          groupName: '수금 후면보강 통합반',
          taughtAt: '2026-12-13T02:00:00.000Z',
          apparatus: 'reformer',
          level: '1.5',
          exerciseIds: [anteriorEx.id, posteriorEx.id],
          rating: 5,
          intensity: 'moderate',
          instructorReflection: '',
          stepsSnapshot: [
            {
              kind: 'exercise',
              stepId: 'oc-1',
              order: 1,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 24,
              selectedLayer: 'standard',
              customSpringOverride: '1R',
            },
            {
              kind: 'exercise',
              stepId: 'oc-2',
              order: 2,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 18,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
            {
              kind: 'exercise',
              stepId: 'oc-3',
              order: 3,
              exerciseId: posteriorEx.id,
              blockCategory: 'extension',
              durationMin: 6,
              selectedLayer: 'standard',
              customSpringOverride: '1B',
            },
          ],
        },
      ],
      savedSequences: [
        {
          id: 'seq-oneclick-prepared-sat',
          title: '토요일 기존 준비 완료 전면 시퀀스',
          subtitle: '토요일 확정 계획',
          focusTags: ['코어'],
          taughtCount: 1,
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          createdAt: '2026-12-14T01:00:00.000Z',
          updatedAt: '2026-12-14T01:00:00.000Z',
          steps: [
            {
              kind: 'exercise',
              stepId: 'ops-1',
              order: 1,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 25,
              selectedLayer: 'standard',
              customSpringOverride: '1R',
            },
            {
              kind: 'exercise',
              stepId: 'ops-2',
              order: 2,
              exerciseId: anteriorEx.id,
              blockCategory: 'core',
              durationMin: 25,
              selectedLayer: 'standard',
              customSpringOverride: '2R',
            },
          ],
        },
      ],
      datedSequencePlanning: {
        assignments: [],
      },
      instructorSchedule: {
        locations: [
          {
            id: 'loc-oneclick',
            alias: '리포머 스튜디오 2',
            equipmentIds: ['reformer'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-oneclick',
            title: '수금 후면보강 통합반 정규 수업',
            participantAlias: '수금 후면보강 통합반',
            locationId: 'loc-oneclick',
            startDate: '2026-12-14',
            untilDate: '2026-12-20',
            startTime: '10:30',
            endTime: '11:20',
            recurrence: 'weekly',
            weekdays: [1, 3, 5, 6],
            notes: '',
          },
        ],
        exceptions: [],
      },
    });

    // Pre-mark Saturday (2026-12-19) as 'prepared'
    usePilatesStore.getState().assignSequenceToOccurrence({
      sequenceId: 'seq-oneclick-prepared-sat',
      classId: 'cls-oneclick',
      originalDate: '2026-12-19',
      state: 'prepared',
    });

    try {
      // today = Tuesday 2026-12-15 -> Monday (14) is past; Wed (16), Fri (18), Sat (19) are 3 remaining slots
      const view = render(<InstructorScheduleView today="2026-12-15" />);
      fireEvent.click(screen.getByRole('button', { name: '주간 보기' }));

      expect(screen.getByTestId('schedule-weekly-group-rec-empty')).toBeInTheDocument();
      const oneClickBtn = screen.getByTestId(
        'schedule-weekly-group-generate-save-assign-btn',
      );
      expect(oneClickBtn).toHaveAttribute('data-remaining-count', '3');
      expect(oneClickBtn).toHaveTextContent(
        '50분 수업안 저장 후 3회에 연결',
      );

      const beforeSavedCount = usePilatesStore.getState().savedSequences.length;
      fireEvent.click(oneClickBtn);

      // 1) Stays on schedule view, saves exact 50-min compensating sequence to binder storage
      const afterState = usePilatesStore.getState();
      expect(afterState.activeTab).toBe('schedule');
      expect(afterState.savedSequences).toHaveLength(beforeSavedCount + 1);
      const newlySaved = afterState.savedSequences[0]!;
      expect(newlySaved.title).toContain('수금 후면보강 통합반');
      expect(newlySaved.title).toContain('50분 초안');
      expect(newlySaved.targetMinutes).toBe(50);
      expect(
        newlySaved.steps.reduce((acc, st) => acc + st.durationMin, 0),
      ).toBe(50);

      // 2) Newly saved sequence immediately appears in the panel's recommended list
      expect(screen.queryByTestId('schedule-weekly-group-rec-empty')).toBeNull();
      expect(
        screen.getByTestId(`schedule-weekly-group-rec-card-${newlySaved.id}`),
      ).toBeInTheDocument();

      // 3) Batch-assigns Wed (16) & Fri (18), skips past Mon (14), and preserves prepared Sat (19)
      const statusBanner = screen.getByTestId('schedule-weekly-group-batch-assign-status');
      expect(statusBanner).toHaveTextContent('저장 완료');
      expect(statusBanner).toHaveTextContent('남은 3회');
      expect(statusBanner).toHaveTextContent('2회에 연결했어요');
      expect(statusBanner).toHaveTextContent('준비 완료 1회 유지');

      const assignments = afterState.datedSequencePlanning?.assignments ?? [];
      expect(assignments.find((a) => a.originalDate === '2026-12-14')).toBeUndefined();
      expect(
        assignments.find((a) => a.originalDate === '2026-12-16')?.sourceSequenceId,
      ).toBe(newlySaved.id);
      expect(
        assignments.find((a) => a.originalDate === '2026-12-18')?.sourceSequenceId,
      ).toBe(newlySaved.id);
      const satPrepared = assignments.find((a) => a.originalDate === '2026-12-19');
      expect(satPrepared?.state).toBe('prepared');
      expect(satPrepared?.sourceSequenceId).toBe('seq-oneclick-prepared-sat');

      // 4) Report preview & slot chips immediately reflect the newly assigned weekly plan
      expect(
        screen.getByTestId('schedule-weekly-group-report-preview-text'),
      ).toHaveTextContent('수업안 연결 3/4회');

      view.unmount();
    } finally {
      localStorage.removeItem('pilates-flow-browse-schedule');
      usePilatesStore.setState({
        activeTab: prevState.activeTab,
        classGroups: prevState.classGroups,
        historyLogs: prevState.historyLogs,
        savedSequences: prevState.savedSequences,
        instructorSchedule: prevState.instructorSchedule,
        datedSequencePlanning: prevState.datedSequencePlanning,
      });
    }
  });

  it('launches zero-copy 3D continuous rehearsal directly from CurriculumProgressionSheet 1-to-4-week cards without overwriting the active Workbench draft', async () => {
    const prevState = usePilatesStore.getState();
    const reformerEx =
      INITIAL_EXERCISES.find((ex) => ex.apparatus === 'reformer') ?? INITIAL_EXERCISES[0]!;

    usePilatesStore.setState({
      activeSequenceId: 'draft-protected-curriculum-check',
      activeTitle: '보존되어야 하는 워크벤치 미저장 초안',
      activeSteps: [
        {
          kind: 'exercise',
          stepId: 'curr-keep-1',
          order: 1,
          exerciseId: reformerEx.id,
          blockCategory: 'core',
          durationMin: 10,
          selectedLayer: 'standard',
          customSpringOverride: '2R',
          instructorNote: '커리큘럼 3D 리허설 중에도 보존',
        },
      ],
    });

    try {
      const view = render(<CurriculumProgressionSheet />);
      const week2RehearseBtn = screen.getByTestId('curriculum-rehearse-3d-week-2-btn');
      fireEvent.pointerEnter(week2RehearseBtn);
      fireEvent.click(week2RehearseBtn);

      const rehearsalModal = await screen.findByTestId(
        'curriculum-sequence-glb-rehearsal-dialog',
      );
      expect(rehearsalModal).toBeInTheDocument();

      // Zero-copy guarantee: active Workbench draft remains untouched
      const midState = usePilatesStore.getState();
      expect(midState.activeSequenceId).toBe('draft-protected-curriculum-check');
      expect(midState.activeTitle).toBe('보존되어야 하는 워크벤치 미저장 초안');
      expect(midState.activeSteps).toHaveLength(1);
      expect(midState.activeSteps[0]?.instructorNote).toBe('커리큘럼 3D 리허설 중에도 보존');

      fireEvent.click(
        screen.getByTestId('curriculum-sequence-glb-rehearsal-close-btn'),
      );
      await waitFor(() => {
        expect(
          screen.queryByTestId('curriculum-sequence-glb-rehearsal-dialog'),
        ).toBeNull();
      });

      view.unmount();
    } finally {
      usePilatesStore.setState({
        activeSequenceId: prevState.activeSequenceId,
        activeTitle: prevState.activeTitle,
        activeSteps: prevState.activeSteps,
      });
    }
  });

  it('completes the closed-loop 5-minute mat core-balance recap journey across booking preview, confirmed schedule & my-bookings cards, clipboard/fallback copy, ledger-safe completion persistence, snapshot retention, and AI Coach preloading', async () => {
    const clinicalForbidden =
      /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;

    // 1. Unit verification across anterior, posterior, balanced + clinical term sanitization
    for (const [ant, post, expectedFocus, expectedComplementSubstr] of [
      [78, 22, 'anterior', '등과 엉덩이 움직이기'],
      [22, 78, 'posterior', '복부로 몸통 지지하기'],
      [50, 50, 'balanced', '골반 움직임 살펴보기'],
    ] as const) {
      const recap = buildMemberPostClassRecap(
        {
          title: '아틀리에 밸런스 리포머',
          apparatus: 'reformer',
          focusTagsKo: ['심부 코어'],
          memberChainBalance: buildMemberFriendlyChainBalanceGuide({
            anteriorPct: ant,
            posteriorPct: post,
          }),
        },
        { exercises: INITIAL_EXERCISES },
      );
      const pt = recap.coreBalance5MinPoint;
      expect(pt.focusKind).toBe(expectedFocus);
      expect(pt.shortSummaryPillKo).toContain(`${ant}:${post}`);
      expect(pt.complementaryFocusKo).toContain(expectedComplementSubstr);
      expect(pt.matchedMatExerciseId.length).toBeGreaterThan(0);
      expect(pt.matchedMatExerciseNameKo.length).toBeGreaterThan(0);
      expect(pt.matchedMatBreathCueKo.length).toBeGreaterThan(0);

      const matchedCatalogEx = INITIAL_EXERCISES.find((ex) => ex.id === pt.matchedMatExerciseId);
      expect(matchedCatalogEx?.apparatus).toBe('mat');

      const copyNote = formatMemberPostClassRecapCopyTextKo({
        slotTitleKo: '아틀리에 밸런스 리포머',
        slotDateKo: '2099-07-14',
        recap,
      });
      expect(copyNote).toContain('[5분 매트 복습]');
      expect(copyNote).toContain(pt.matchedMatExerciseNameKo);
      expect(clinicalForbidden.test(copyNote)).toBe(false);
    }

    // Verify clinical term sanitizer cleans synthetic exercise metadata
    const syntheticMedicalMat = {
      ...INITIAL_EXERCISES.find((ex) => ex.apparatus === 'mat')!,
      nameKo: '매트 골반 교정 브리지',
      breathPattern: '통증 제거 호흡 처방',
    };
    const sanitizedRecap = buildMemberPostClassRecap(
      {
        title: '복부 집중 플로우',
        apparatus: 'reformer',
        memberChainBalance: buildMemberFriendlyChainBalanceGuide({
          anteriorPct: 75,
          posteriorPct: 25,
        }),
      },
      { exercises: [syntheticMedicalMat] },
    );
    expect(
      clinicalForbidden.test(sanitizedRecap.coreBalance5MinPoint.matchedMatExerciseNameKo),
    ).toBe(false);
    expect(
      clinicalForbidden.test(sanitizedRecap.coreBalance5MinPoint.matchedMatBreathCueKo),
    ).toBe(false);

    expect(
      summarizeBookedHomeCareCompletion({
        bookedSlotIds: ['s1', 's2'],
        completedHomeCareSlotIds: { s1: '2099-07-14T10:00:00.000Z' },
      }),
    ).toEqual({
      totalBookedCount: 2,
      completedBookedCount: 1,
      allCompleted: false,
      badgeTextKo: '5분 매트 복습 1/2건 완료',
    });

    // 2. Full UI integration journey
    const prevState = usePilatesStore.getState();
    const prevPortalRaw = window.localStorage.getItem(MEMBER_BOOKING_STORAGE_KEY);
    const prevCompanionRaw = window.localStorage.getItem(MEMBER_COMPANION_STORAGE_KEY);
    const originalClipboard = navigator.clipboard;

    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const futureDate = '2099-07-14';
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2099-07-14T07:00:00'));
    window.localStorage.removeItem(MEMBER_COMPANION_STORAGE_KEY);
    writePersistedMemberBookingState({
      pass: {
        ...createDefaultMemberPass(futureDate),
        remainingCount: 8,
        pendingReservedCount: 0,
      },
      slotDecisions: {},
    });

    usePilatesStore.setState({
      savedSequences: [
        {
          id: 'seq-closed-loop-anterior',
          title: '앞쪽 속코어 집중 리포머 50분',
          subtitle: '전면 속코어 강화',
          apparatus: 'reformer',
          level: '1.5',
          targetMinutes: 50,
          focusTags: ['심부 코어'],
          createdAt: '2099-07-01T08:00:00.000Z',
          updatedAt: '2099-07-01T08:00:00.000Z',
          taughtCount: 0,
          steps: [
            {
              kind: 'exercise',
              stepId: 'cl-ant-1',
              order: 1,
              exerciseId: refAnt.id,
              blockCategory: 'core',
              durationMin: 8,
              selectedLayer: 'standard',
            },
            {
              kind: 'exercise',
              stepId: 'cl-ant-2',
              order: 2,
              exerciseId: refPost.id,
              blockCategory: 'extension',
              durationMin: 2,
              selectedLayer: 'standard',
            },
          ],
        },
      ],
      instructorSchedule: {
        locations: [
          {
            id: 'loc-closed-loop-1',
            alias: '송파 아틀리에 프라이빗룸',
            equipmentIds: ['reformer', 'mat'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-homecare-closed-loop',
            title: '앞쪽 속코어 집중 리포머',
            participantAlias: '소그룹 6인',
            locationId: 'loc-closed-loop-1',
            startDate: futureDate,
            startTime: '14:00',
            endTime: '14:50',
            recurrence: 'once',
            weekdays: [],
            linkSavedSequenceId: 'seq-closed-loop-anterior',
            notes: '',
          },
        ],
        exceptions: [],
      },
    });

    const slotId = buildMemberSlotsForDate({
      selectedDate: futureDate,
      schedule: usePilatesStore.getState().instructorSchedule,
      savedSequences: usePilatesStore.getState().savedSequences,
      decisions: {},
      exercises: INITIAL_EXERCISES,
    }).slots[0]!.id;

    try {
      const { unmount } = render(<MemberBookingView />);

      // Surface C: Pre-booking spot dialog shows 5-min mat recap preview
      fireEvent.click(screen.getByRole('button', { name: '앞쪽 속코어 집중 리포머 예약하기' }));
      const dialogPreview = screen.getByTestId('member-dialog-homecare-5min-preview');
      expect(dialogPreview.getAttribute('data-chain-focus')).toBe('anterior');
      expect(dialogPreview).toHaveTextContent('예약 후 복습');
      expect(dialogPreview).toHaveTextContent('5분 매트 · 앞·뒤 80:20');

      // Confirm booking and verify chainBalanceSnapshot persistence
      fireEvent.click(screen.getByTestId('confirm-member-booking-btn'));
      await waitFor(() => {
        expect(screen.getByTestId(`member-homecare-recap-${slotId}`)).toBeInTheDocument();
      });

      const persistedAfterBook = readPersistedMemberBookingState(futureDate);
      expect(persistedAfterBook.slotDecisions[slotId]?.chainBalanceSnapshot).toEqual({
        anteriorPct: 80,
        posteriorPct: 20,
      });

      // Surface A (My Bookings) & Surface B (Schedule Confirmed Card) both render matched mat exercise
      const expectedMat = pickCoreBalanceMatchedMatExercise(INITIAL_EXERCISES, 'anterior')!;
      expect(screen.getByTestId(`member-homecare-matched-mat-${slotId}`)).toHaveAttribute(
        'data-exercise-id',
        expectedMat.id,
      );
      expect(screen.getByTestId(`member-slot-homecare-matched-mat-${slotId}`)).toHaveAttribute(
        'data-exercise-id',
        expectedMat.id,
      );
      expect(screen.getByTestId('member-homecare-completion-progress')).toHaveTextContent(
        '5분 매트 복습 0/1건 완료',
      );

      // 1-tap copy fallback when clipboard throws, then clipboard writeText success
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: vi.fn().mockRejectedValueOnce(new Error('Clipboard blocked')),
        },
      });
      fireEvent.click(screen.getByTestId(`member-homecare-copy-5min-${slotId}`));
      await waitFor(() => {
        const previewArea = screen.getByTestId(
          `member-homecare-copy-preview-${slotId}`,
        ) as HTMLTextAreaElement;
        expect(previewArea.value).toContain('[5분 매트 복습]');
      });

      const writeTextSpy = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: writeTextSpy },
      });
      fireEvent.click(screen.getByTestId(`member-homecare-copy-5min-${slotId}`));
      await waitFor(() => {
        expect(writeTextSpy).toHaveBeenCalledTimes(1);
        expect(
          screen.queryByTestId(`member-homecare-copy-preview-${slotId}`),
        ).not.toBeInTheDocument();
      });

      // 1-tap completion toggle persists ONLY in pf_member_companion_v1 without mutating booking ledger
      const ledgerBeforeComplete = window.localStorage.getItem(MEMBER_BOOKING_STORAGE_KEY);
      fireEvent.click(screen.getByTestId(`member-homecare-complete-5min-${slotId}`));
      expect(window.localStorage.getItem(MEMBER_BOOKING_STORAGE_KEY)).toBe(ledgerBeforeComplete);
      expect(Boolean(readMemberCompanionState().completedHomeCareSlotIds?.[slotId])).toBe(true);
      expect(screen.getByTestId('member-homecare-completion-progress')).toHaveTextContent(
        '5분 매트 복습 1/1건 모두 완료',
      );
      expect(screen.getByTestId(`member-homecare-summary-pill-${slotId}`)).toHaveTextContent(
        '✓ 5분 복습 완료 · 80:20',
      );
      expect(screen.getByTestId(`member-slot-homecare-summary-pill-${slotId}`)).toHaveTextContent(
        '✓ 5분 복습 완료 · 80:20',
      );

      // Snapshot retention: even if the class is removed from instructorSchedule, My Bookings preserves 80:20 anterior recap
      usePilatesStore.setState({
        instructorSchedule: {
          ...usePilatesStore.getState().instructorSchedule,
          classes: [],
        },
      });
      await waitFor(() => {
        const retainedCard = screen.getByTestId(`member-homecare-core-balance-5min-${slotId}`);
        expect(retainedCard.getAttribute('data-chain-focus')).toBe('anterior');
        expect(retainedCard.getAttribute('data-anterior-pct')).toBe('80');
        expect(retainedCard.getAttribute('data-posterior-pct')).toBe('20');
      });

      // Surface D: Launch RealTimeAiCoachStudio with preloaded matched Mat exercise & core-balance banner
      fireEvent.click(screen.getByTestId(`member-homecare-ai-coach-${slotId}`));
      const coachBanner = await screen.findByTestId('ai-coach-member-core-balance-banner');
      expect(coachBanner.getAttribute('data-chain-focus')).toBe('anterior');
      expect(screen.getByTestId('ai-coach-member-core-balance-mat-cue')).toHaveTextContent(
        expectedMat.nameKo,
      );
      expect(screen.getByTestId('ai-coach-active-exercise-name')).toHaveTextContent(
        expectedMat.nameKo,
      );

      unmount();
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: originalClipboard,
      });
      vi.useRealTimers();
      if (prevPortalRaw === null) {
        window.localStorage.removeItem(MEMBER_BOOKING_STORAGE_KEY);
      } else {
        window.localStorage.setItem(MEMBER_BOOKING_STORAGE_KEY, prevPortalRaw);
      }
      if (prevCompanionRaw === null) {
        window.localStorage.removeItem(MEMBER_COMPANION_STORAGE_KEY);
      } else {
        window.localStorage.setItem(MEMBER_COMPANION_STORAGE_KEY, prevCompanionRaw);
      }
      usePilatesStore.setState({
        savedSequences: prevState.savedSequences,
        instructorSchedule: prevState.instructorSchedule,
      });
    }
  });

  it('renders weekly 5-minute mat home-care completion rate and cumulative core-balance summary card on MemberBookingView wallet tab with 1-tap pending completion, summary copy fallback, and AI Coach preloading', async () => {
    const clinicalForbidden =
      /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;

    // Unit verification of summarizeMemberWeeklyHomeCareAndCoreBalance
    const unitSummary = summarizeMemberWeeklyHomeCareAndCoreBalance({
      bookedEntries: [
        {
          slotId: 'wk-1',
          slotDate: '2099-07-14',
          slotTitleKo: '화요 전면 코어 리포머',
          slot: {
            title: '화요 전면 코어 리포머',
            apparatus: 'reformer',
            memberChainBalance: buildMemberFriendlyChainBalanceGuide({
              anteriorPct: 80,
              posteriorPct: 20,
            }),
          },
        },
        {
          slotId: 'wk-2',
          slotDate: '2099-07-16',
          slotTitleKo: '목요 전면 플로우 리포머',
          slot: {
            title: '목요 전면 플로우 리포머',
            apparatus: 'reformer',
            memberChainBalance: buildMemberFriendlyChainBalanceGuide({
              anteriorPct: 70,
              posteriorPct: 30,
            }),
          },
        },
      ],
      weekStartIso: '2099-07-13',
      weekEndIso: '2099-07-19',
      completedHomeCareSlotIds: { 'wk-1': '2099-07-14T13:00:00.000Z' },
      exercises: INITIAL_EXERCISES,
    });
    expect(unitSummary.weeklyBookedCount).toBe(2);
    expect(unitSummary.weeklyCompletedCount).toBe(1);
    expect(unitSummary.weeklyCompletionRatePct).toBe(50);
    expect(unitSummary.cumulativeAnteriorPct).toBe(75);
    expect(unitSummary.cumulativePosteriorPct).toBe(25);
    expect(unitSummary.cumulativeFocusKind).toBe('anterior');
    expect(unitSummary.firstPendingWeeklySlot?.slotId).toBe('wk-2');
    const unitCopy = formatMemberWeeklyHomeCareSummaryCopyTextKo(unitSummary);
    expect(unitCopy).toContain('이번 주 매트 복습');
    expect(clinicalForbidden.test(unitCopy)).toBe(false);

    const prevState = usePilatesStore.getState();
    const prevPortalRaw = window.localStorage.getItem(MEMBER_BOOKING_STORAGE_KEY);
    const prevCompanionRaw = window.localStorage.getItem(MEMBER_COMPANION_STORAGE_KEY);
    const originalClipboard = navigator.clipboard;

    const futureTue = '2099-07-14';
    const futureThu = '2099-07-16';
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2099-07-14T08:00:00'));

    window.localStorage.removeItem(MEMBER_COMPANION_STORAGE_KEY);
    writePersistedMemberBookingState({
      pass: {
        ...createDefaultMemberPass(futureTue),
        remainingCount: 6,
        pendingReservedCount: 2,
      },
      slotDecisions: {
        'wallet-slot-tue': {
          state: 'BOOKED',
          spotId: 'R2',
          slotTitle: '화요 후면 둔근 리포머',
          slotDate: futureTue,
          slotTime: '11:00',
          chainBalanceSnapshot: { anteriorPct: 20, posteriorPct: 80 },
          updatedAt: '2099-07-13T10:00:00.000Z',
        },
        'wallet-slot-thu': {
          state: 'BOOKED',
          spotId: 'R4',
          slotTitle: '목요 후면 신전 리포머',
          slotDate: futureThu,
          slotTime: '14:00',
          chainBalanceSnapshot: { anteriorPct: 30, posteriorPct: 70 },
          updatedAt: '2099-07-13T11:00:00.000Z',
        },
      },
    });

    try {
      const noopOpenSchedule = () => {};
      const view = render(
        <MemberBookingView activeSection="schedule" onOpenSchedule={noopOpenSchedule} />,
      );
      // Strictly hidden on standalone schedule & bookings portal pages
      expect(screen.queryByTestId('member-wallet-weekly-homecare-card')).not.toBeInTheDocument();
      view.rerender(
        <MemberBookingView activeSection="bookings" onOpenSchedule={noopOpenSchedule} />,
      );
      expect(screen.queryByTestId('member-wallet-weekly-homecare-card')).not.toBeInTheDocument();

      // Visible on wallet tab
      view.rerender(
        <MemberBookingView activeSection="wallet" onOpenSchedule={noopOpenSchedule} />,
      );
      const walletCard = screen.getByTestId('member-wallet-weekly-homecare-card');
      expect(walletCard).toBeInTheDocument();

      const rateBadge = screen.getByTestId('member-wallet-weekly-completion-rate');
      expect(rateBadge.getAttribute('data-rate-pct')).toBe('0');
      expect(rateBadge.getAttribute('data-weekly-completed')).toBe('0');
      expect(rateBadge.getAttribute('data-weekly-booked')).toBe('2');

      const cumCard = screen.getByTestId('member-wallet-cumulative-core-balance');
      expect(cumCard.getAttribute('data-chain-focus')).toBe('posterior');
      expect(cumCard.getAttribute('data-anterior-pct')).toBe('25');
      expect(cumCard.getAttribute('data-posterior-pct')).toBe('75');
      expect(clinicalForbidden.test(walletCard.textContent ?? '')).toBe(false);

      // 1-tap complete pending weekly slots directly from wallet without touching booking ledger
      const rawLedgerBefore = window.localStorage.getItem(MEMBER_BOOKING_STORAGE_KEY);
      fireEvent.click(screen.getByTestId('member-wallet-complete-next-btn'));
      expect(window.localStorage.getItem(MEMBER_BOOKING_STORAGE_KEY)).toBe(rawLedgerBefore);
      expect(screen.getByTestId('member-wallet-weekly-completion-rate')).toHaveAttribute(
        'data-rate-pct',
        '50',
      );
      fireEvent.click(screen.getByTestId('member-wallet-complete-next-btn'));
      expect(window.localStorage.getItem(MEMBER_BOOKING_STORAGE_KEY)).toBe(rawLedgerBefore);
      expect(screen.getByTestId('member-wallet-weekly-completion-rate')).toHaveAttribute(
        'data-rate-pct',
        '100',
      );
      expect(screen.queryByTestId('member-wallet-complete-next-btn')).not.toBeInTheDocument();

      // Copy weekly summary: fallback preview when clipboard throws, then writeText success
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: vi.fn().mockRejectedValueOnce(new Error('Blocked')),
        },
      });
      fireEvent.click(screen.getByTestId('member-wallet-copy-summary-btn'));
      await waitFor(() => {
        const fallback = screen.getByTestId(
          'member-wallet-copy-summary-preview',
        ) as HTMLTextAreaElement;
        expect(fallback.value).toContain('이번 주 5분 매트 복습 100% (2/2건 모두 완료)');
      });

      const writeSpy = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: writeSpy },
      });
      fireEvent.click(screen.getByTestId('member-wallet-copy-summary-btn'));
      await waitFor(() => {
        expect(writeSpy).toHaveBeenCalledTimes(1);
        expect(
          screen.queryByTestId('member-wallet-copy-summary-preview'),
        ).not.toBeInTheDocument();
      });

      // 1-tap AI Coach launch preloads complementary anterior Mat exercise for 25:75 posterior week
      const expectedComplementaryMat = pickCoreBalanceMatchedMatExercise(
        INITIAL_EXERCISES,
        'posterior',
      )!;
      fireEvent.click(screen.getByTestId('member-wallet-ai-coach-btn'));
      const coachBanner = await screen.findByTestId('ai-coach-member-core-balance-banner');
      expect(coachBanner.getAttribute('data-chain-focus')).toBe('posterior');
      expect(screen.getByTestId('ai-coach-active-exercise-name')).toHaveTextContent(
        expectedComplementaryMat.nameKo,
      );

      view.unmount();
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: originalClipboard,
      });
      vi.useRealTimers();
      if (prevPortalRaw === null) {
        window.localStorage.removeItem(MEMBER_BOOKING_STORAGE_KEY);
      } else {
        window.localStorage.setItem(MEMBER_BOOKING_STORAGE_KEY, prevPortalRaw);
      }
      if (prevCompanionRaw === null) {
        window.localStorage.removeItem(MEMBER_COMPANION_STORAGE_KEY);
      } else {
        window.localStorage.setItem(MEMBER_COMPANION_STORAGE_KEY, prevCompanionRaw);
      }
      usePilatesStore.setState({
        savedSequences: prevState.savedSequences,
        instructorSchedule: prevState.instructorSchedule,
      });
    }
  });

  it('connects the 5-minute mat core-balance recap across MemberFeedbackCardModal (KakaoTalk, live preview, 4:5 & 9:16 Canvas PNG), LogSessionModal, group observation notes, QR share/import, 1-page & live cue sheets, and LiveStageView finish summary', async () => {
    const clinicalForbidden =
      /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;
    const originalClipboard = navigator.clipboard;
    const prevState = usePilatesStore.getState();

    const refAnt =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const refPost =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== refAnt.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const skewedPosteriorSteps: SequenceStep[] = [
      {
        kind: 'exercise',
        stepId: 'sync-post-1',
        order: 1,
        exerciseId: refPost.id,
        blockCategory: 'extension',
        durationMin: 8,
        selectedLayer: 'standard',
      },
      {
        kind: 'exercise',
        stepId: 'sync-ant-2',
        order: 2,
        exerciseId: refAnt.id,
        blockCategory: 'core',
        durationMin: 2,
        selectedLayer: 'standard',
      },
    ];

    const exMap = new Map(INITIAL_EXERCISES.map((ex) => [ex.id, ex]));

    try {
      // 1. MemberFeedbackCardGenerator: draft + KakaoTalk text + 4:5 & 9:16 Canvas PNG
      const feedbackDraft = buildMemberFeedbackDraft({
        sequenceTitle: '후면 등·둔근 집중 리포머 50분',
        steps: skewedPosteriorSteps,
        exercisesById: exMap,
        apparatus: 'reformer',
        dateLabel: '2026.12.14 (월)',
        unifiedPool: INITIAL_EXERCISES,
        ratio: '4:5',
      });
      expect(feedbackDraft.coreBalance5MinPoint.focusKind).toBe('posterior');
      expect(feedbackDraft.coreBalance5MinPoint.anteriorPct).toBe(20);
      expect(feedbackDraft.coreBalance5MinPoint.posteriorPct).toBe(80);

      const kakaoText = formatMemberFeedbackKakaoText(feedbackDraft);
      expect(kakaoText).toContain('■ 수업 맞춤 5분 매트 코어 밸런스 복습 (20:80)');
      expect(kakaoText).toContain(feedbackDraft.coreBalance5MinPoint.routineTitleKo);
      expect(kakaoText).toContain(feedbackDraft.coreBalance5MinPoint.matchedMatExerciseNameKo);
      expect(clinicalForbidden.test(kakaoText)).toBe(false);

      const fillTextCalls: string[] = [];
      const fakeCanvas = document.createElement('canvas');
      const fakeCtx = {
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        font: '',
        textBaseline: 'top',
        fillRect: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        quadraticCurveTo: vi.fn(),
        closePath: vi.fn(),
        arc: vi.fn(),
        fill: vi.fn(),
        stroke: vi.fn(),
        save: vi.fn(),
        restore: vi.fn(),
        clip: vi.fn(),
        drawImage: vi.fn(),
        fillText: vi.fn((txt: string) => {
          fillTextCalls.push(txt);
        }),
        measureText: vi.fn((txt: string) => ({ width: txt.length * 10 })),
      } as unknown as CanvasRenderingContext2D;
      vi.spyOn(fakeCanvas, 'getContext').mockReturnValue(fakeCtx);

      await renderMemberFeedbackCardToCanvas(fakeCanvas, feedbackDraft, {
        imageLoader: async () => null,
      });
      expect(
        fillTextCalls.some((line) =>
          line.includes(feedbackDraft.coreBalance5MinPoint.shortSummaryPillKo),
        ),
      ).toBe(true);

      fillTextCalls.length = 0;
      await renderMemberFeedbackCardToCanvas(
        fakeCanvas,
        { ...feedbackDraft, ratio: '9:16' },
        { imageLoader: async () => null },
      );
      expect(
        fillTextCalls.some((line) =>
          line.includes(feedbackDraft.coreBalance5MinPoint.shortSummaryPillKo),
        ),
      ).toBe(true);

      // MemberFeedbackCardModal live preview card
      const modalView = render(
        <MemberFeedbackCardModal
          embedded
          sequenceTitle="후면 등·둔근 집중 리포머 50분"
          steps={skewedPosteriorSteps}
          exercises={INITIAL_EXERCISES}
          apparatus="reformer"
          dateLabel="2026.12.14 (월)"
        />,
      );
      const modalMatBlock = screen.getByTestId('feedback-preview-core-balance-5min-mat');
      expect(modalMatBlock).toHaveAttribute('data-chain-focus', 'posterior');
      expect(modalMatBlock).toHaveTextContent(
        feedbackDraft.coreBalance5MinPoint.matchedMatExerciseNameKo,
      );
      modalView.unmount();

      // 2. Group Observation Summary Report + Instructor closing brief formatter
      const groupReport = buildPostClassGroupObservationReport({
        sequenceTitle: '후면 등·둔근 집중 리포머',
        executedSteps: skewedPosteriorSteps,
        exercisesById: exMap,
      });
      expect(groupReport.clipboardTextKo).toContain('회원 5분 매트 복습 연결:');
      expect(groupReport.markdownReportKo).toContain('회원 5분 매트 복습 연결:');
      expect(clinicalForbidden.test(groupReport.clipboardTextKo)).toBe(false);

      const directPoint = buildCoreBalance5MinMatPointFromRatios(
        { anteriorPct: 20, posteriorPct: 80 },
        { exercises: INITIAL_EXERCISES },
      );
      const closingBrief = formatInstructor5MinMatClosingBriefKo({
        sequenceTitleKo: '후면 등·둔근 집중 리포머',
        dateLabelKo: '2026-12-14',
        point: directPoint,
      });
      expect(closingBrief).toContain('[수업 후 5분 매트 복습]');
      expect(clinicalForbidden.test(closingBrief)).toBe(false);

      // 3. LogSessionModal 1-tap closing 5-min mat brief copy
      const writeSpy = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: writeSpy },
      });
      usePilatesStore.setState({
        activeSequenceId: 'seq-log-5min-sync',
        activeTitle: '후면 등·둔근 집중 리포머',
        activeSteps: skewedPosteriorSteps,
        activeApparatus: 'reformer',
      });
      const logView = render(
        <LogSessionModal sequenceId="seq-log-5min-sync" onClose={() => {}} />,
      );
      const logStrip = screen.getByTestId('log-session-homecare-5min-mat-strip');
      expect(logStrip).toHaveAttribute('data-chain-focus', 'posterior');
      fireEvent.click(screen.getByTestId('log-copy-5min-homecare-btn'));
      await waitFor(() => {
        expect(writeSpy).toHaveBeenCalledTimes(1);
        expect(String(writeSpy.mock.calls[0]?.[0] ?? '')).toContain(
          '[수업 후 5분 매트 복습]',
        );
      });
      logView.unmount();

      // 4. QR Share & Import + OnePageVisual3DCueSheet + ClassCueSheetPreview
      const qrShareView = render(
        <SequenceQrShareDialog
          open
          onClose={() => {}}
          title="QR 공유 5분 매트 테스트"
          apparatus="reformer"
          level="1.5"
          targetMinutes={50}
          steps={skewedPosteriorSteps}
          exercises={INITIAL_EXERCISES}
        />,
      );
      expect(
        screen.getByTestId('qr-share-chain-efficiency-summary-5min-mat'),
      ).toHaveAttribute('data-chain-focus', 'posterior');
      qrShareView.unmount();

      const qrImportView = render(
        <SequenceQrImportDialog
          sharedSequence={{
            title: 'QR 가져오기 5분 매트 테스트',
            subtitle: '복습 연동',
            apparatus: 'reformer',
            level: '1.5',
            targetMinutes: 50,
            reformerBrand: 'intopilates',
            notesIncluded: false,
            steps: skewedPosteriorSteps,
          }}
          onDismiss={() => {}}
        />,
      );
      expect(
        screen.getByTestId('qr-import-chain-efficiency-summary-5min-mat'),
      ).toHaveAttribute('data-chain-focus', 'posterior');
      qrImportView.unmount();

      const onePageView = render(
        <OnePageVisual3DCueSheet
          title="1페이지 큐시트 5분 매트"
          apparatus="reformer"
          level="1.5"
          steps={skewedPosteriorSteps}
          exercises={INITIAL_EXERCISES}
        />,
      );
      expect(screen.getByTestId('visual-1p-homecare-5min-mat-badge')).toHaveAttribute(
        'data-chain-focus',
        'posterior',
      );
      onePageView.unmount();

      const liveCueView = render(
        <ClassCueSheetPreview
          sourceInput={{
            title: '진행 큐시트 5분 매트',
            steps: skewedPosteriorSteps,
            exercises: INITIAL_EXERCISES,
            targetMinutes: 50,
          }}
        />,
      );
      expect(screen.getByTestId('cue-sheet-homecare-5min-mat-badge')).toHaveAttribute(
        'data-chain-focus',
        'posterior',
      );
      liveCueView.unmount();

      // 5. LiveStageView finish summary dialog
      const stageView = render(<LiveStageView onOpenLogModal={() => {}} />);
      fireEvent.click(screen.getByRole('button', { name: '종료 / 기록' }));
      const stageFinishMat = await screen.findByTestId('live-stage-finish-homecare-5min-mat');
      expect(stageFinishMat).toHaveAttribute('data-chain-focus', 'posterior');
      expect(stageFinishMat).toHaveTextContent('귀가 전 5분 매트 복습 안내');
      stageView.unmount();
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: originalClipboard,
      });
      usePilatesStore.setState({
        activeSequenceId: prevState.activeSequenceId,
        activeTitle: prevState.activeTitle,
        activeSteps: prevState.activeSteps,
        activeApparatus: prevState.activeApparatus,
      });
    }
  });

  it('recommends and filters complementary next classes in MemberBookingView based on cumulative anterior/posterior core balance without mutating pass or companion ledgers', () => {
    const clinicalGuard =
      /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;

    // 1. Unit math across anterior, posterior, and balanced cumulative profiles
    const posteriorSlot = {
      title: '캐딜락 전신 협응 & 스트레치',
      apparatus: 'cadillac' as const,
      focusTagsKo: ['흉추·견갑 가동성', '햄스트링 이완'],
      memberChainBalance: buildMemberFriendlyChainBalanceGuide({
        anteriorPct: 36,
        posteriorPct: 64,
      }),
    };
    const anteriorSlot = {
      title: '리포머 속코어 집중 플로우',
      apparatus: 'reformer' as const,
      focusTagsKo: ['복횡근', '심부 코어'],
      memberChainBalance: buildMemberFriendlyChainBalanceGuide({
        anteriorPct: 74,
        posteriorPct: 26,
      }),
    };
    const balancedSlot = {
      title: '리포머 호흡 & 골반 정렬',
      apparatus: 'reformer' as const,
      focusTagsKo: ['호흡·골반 정렬'],
      memberChainBalance: buildMemberFriendlyChainBalanceGuide({
        anteriorPct: 50,
        posteriorPct: 50,
      }),
    };

    const fitForAnteriorMember = evaluateSlotComplementFitForMember({
      slot: posteriorSlot,
      cumulativeFocusKind: 'anterior',
      cumulativeAnteriorPct: 76,
      cumulativePosteriorPct: 24,
      balanceSampleCount: 1,
    });
    expect(fitForAnteriorMember.matches).toBe(true);
    expect(fitForAnteriorMember.targetComplementFocus).toBe('posterior');
    expect(fitForAnteriorMember.projectedAnteriorPct).toBe(56);
    expect(fitForAnteriorMember.projectedPosteriorPct).toBe(44);
    expect(fitForAnteriorMember.badgeKo).toBe('등·엉덩이 위주');
    expect(fitForAnteriorMember.projectedBalanceNoteKo).toContain('56:44');
    expect(fitForAnteriorMember.projectedBalanceNoteKo).not.toMatch(clinicalGuard);

    expect(
      evaluateSlotComplementFitForMember({
        slot: anteriorSlot,
        cumulativeFocusKind: 'anterior',
        cumulativeAnteriorPct: 76,
        cumulativePosteriorPct: 24,
        balanceSampleCount: 1,
      }).matches,
    ).toBe(false);

    const fitForPosteriorMember = evaluateSlotComplementFitForMember({
      slot: anteriorSlot,
      cumulativeFocusKind: 'posterior',
      cumulativeAnteriorPct: 28,
      cumulativePosteriorPct: 72,
      balanceSampleCount: 1,
    });
    expect(fitForPosteriorMember.matches).toBe(true);
    expect(fitForPosteriorMember.targetComplementFocus).toBe('anterior');
    expect(fitForPosteriorMember.projectedAnteriorPct).toBe(51);
    expect(fitForPosteriorMember.projectedPosteriorPct).toBe(49);

    const fitForZeroBookings = evaluateSlotComplementFitForMember({
      slot: balancedSlot,
      cumulativeFocusKind: 'balanced',
      cumulativeAnteriorPct: 50,
      cumulativePosteriorPct: 50,
      balanceSampleCount: 0,
    });
    expect(fitForZeroBookings.matches).toBe(true);
    expect(fitForZeroBookings.badgeKo).toBe('앞뒤를 고르게 쓰는 수업');

    // 2. Live MemberBookingView wallet -> schedule 1-tap complement filter loop
    // Pin local clock to 10:00 so evening sample slots (`pm-cadillac`) remain bookable on `todayIso`
    // even when tests execute late at night (20:00-23:59 KST).
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const pinnedMorning = new Date();
    pinnedMorning.setHours(10, 0, 0, 0);
    vi.setSystemTime(pinnedMorning);

    const prevStore = usePilatesStore.getState();
    const todayIso = new Date().toLocaleDateString('sv-SE');
    window.localStorage.removeItem(MEMBER_BOOKING_STORAGE_KEY);
    window.localStorage.removeItem(MEMBER_COMPANION_STORAGE_KEY);

    writePersistedMemberBookingState({
      pass: {
        ...createDefaultMemberPass(todayIso),
        remainingCount: 6,
        pendingReservedCount: 1,
      },
      slotDecisions: {
        'prior-anterior-booked-slot': {
          state: 'BOOKED',
          spotId: 'R2',
          slotTitle: '오전 속코어 플랭크 집중',
          slotDate: todayIso,
          slotTime: '08:00',
          chainBalanceSnapshot: { anteriorPct: 76, posteriorPct: 24 },
          updatedAt: new Date().toISOString(),
        },
      },
    });

    usePilatesStore.setState({
      instructorSchedule: {
        ...prevStore.instructorSchedule,
        classes: [],
        exceptions: [],
      },
    });

    try {
      let openedScheduleFromWallet = false;
      const view = render(
        <MemberBookingView
          activeSection="wallet"
          onOpenSchedule={() => {
            openedScheduleFromWallet = true;
          }}
        />,
      );

      expect(screen.getByTestId('member-wallet-cumulative-core-balance')).toHaveAttribute(
        'data-chain-focus',
        'anterior',
      );
      const beforeLedgerRaw = window.localStorage.getItem(MEMBER_BOOKING_STORAGE_KEY);
      const beforeCompanionRaw = window.localStorage.getItem(MEMBER_COMPANION_STORAGE_KEY);

      fireEvent.click(screen.getByTestId('member-wallet-open-complement-schedule-btn'));
      expect(openedScheduleFromWallet).toBe(true);

      view.rerender(
        <MemberBookingView
          activeSection="schedule"
          onOpenSchedule={() => {
            openedScheduleFromWallet = true;
          }}
        />,
      );

      const complementChip = screen.getByTestId('member-focus-chip-balance-complement');
      expect(complementChip).toHaveAttribute('aria-pressed', 'true');

      // Only the posterior-leaning Cadillac stretch slot (36:64) matches the anterior member's complement filter
      const cadillacSlotId = `sample-slot-${todayIso}-pm-cadillac`;
      const fitBadge = screen.getByTestId(`member-slot-complement-fit-badge-${cadillacSlotId}`);
      expect(fitBadge).toHaveAttribute('data-target-complement', 'posterior');
      expect(fitBadge).toHaveAttribute('data-projected-anterior-pct', '56');
      expect(fitBadge).toHaveAttribute('data-projected-posterior-pct', '44');
      expect(fitBadge).toHaveTextContent('등·엉덩이 위주');
      expect(fitBadge.textContent ?? '').not.toMatch(clinicalGuard);

      expect(screen.queryByTestId(`member-slot-sample-slot-${todayIso}-am-reformer`)).toBeNull();
      expect(window.localStorage.getItem(MEMBER_BOOKING_STORAGE_KEY)).toBe(beforeLedgerRaw);
      expect(window.localStorage.getItem(MEMBER_COMPANION_STORAGE_KEY)).toBe(beforeCompanionRaw);
      view.unmount();
    } finally {
      vi.useRealTimers();
      window.localStorage.removeItem(MEMBER_BOOKING_STORAGE_KEY);
      window.localStorage.removeItem(MEMBER_COMPANION_STORAGE_KEY);
      usePilatesStore.setState({
        instructorSchedule: prevStore.instructorSchedule,
      });
    }
  });

  it('copies 5-minute mat home-care closing briefs in 1 tap from StudioCommandPalette (⌘K) and ClassBinderView (saved & history) without mutating active drafts', async () => {
    const clinicalGuard =
      /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;
    const prevState = usePilatesStore.getState();
    const originalClipboard = navigator.clipboard;
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    const posteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return c.posterior && !c.anterior;
      }) ?? INITIAL_EXERCISES[0]!;

    const testSavedSeq = {
      id: 'seq-phase4-posterior',
      title: '둔근·흉추 신전 시그니처',
      subtitle: '후면 사슬 집중',
      apparatus: posteriorEx.apparatus,
      level: '1.5' as const,
      targetMinutes: 50,
      taughtCount: 1,
      focusTags: ['후면 사슬'],
      steps: [
        {
          stepId: 'p4-step-1',
          order: 1,
          exerciseId: posteriorEx.id,
          blockCategory: posteriorEx.blockCategory,
          durationMin: 10,
          selectedLayer: 'standard' as const,
        },
      ],
      createdAt: '2026-12-10T09:00:00.000Z',
      updatedAt: '2026-12-14T09:00:00.000Z',
    };

    const testHistoryLog = {
      id: 'hist-phase4-posterior',
      sequenceId: testSavedSeq.id,
      sequenceTitle: '저녁 후면 사슬 완료 수업',
      groupId: prevState.classGroups[0]?.id ?? 'grp-default',
      groupName: prevState.classGroups[0]?.name ?? '저녁 A반',
      apparatus: posteriorEx.apparatus,
      level: '1.5' as const,
      taughtAt: '2026-12-13T19:00:00.000Z',
      exerciseIds: [posteriorEx.id],
      stepsSnapshot: testSavedSeq.steps,
      rating: 5 as const,
      intensity: 'moderate' as const,
      instructorReflection: '호흡 연결 안정적',
      sessionAnalytics: computeSessionChainAndTransitionAnalytics({
        steps: testSavedSeq.steps,
        exercisesById: new Map(INITIAL_EXERCISES.map((ex) => [ex.id, ex])),
      }),
    };

    usePilatesStore.setState({
      savedSequences: [testSavedSeq, ...prevState.savedSequences.slice(0, 1)],
      historyLogs: [testHistoryLog, ...prevState.historyLogs.slice(0, 1)],
      activeTitle: '편집 중 초안 보존 확인',
    });
    const draftBefore = usePilatesStore.getState().activeTitle;

    try {
      // 1. StudioCommandPalette (⌘K): search by "5분 매트" and copy 1-tap
      const cmdkView = render(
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
      fireEvent.change(screen.getByTestId('studio-command-palette-input'), {
        target: { value: '5분 매트' },
      });
      const cmdkCopyBtn = screen.getByTestId(`cmdk-seq-copy-homecare-${testSavedSeq.id}`);
      fireEvent.click(cmdkCopyBtn);
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalledTimes(1);
      });
      const cmdkCopiedText = String(writeTextMock.mock.calls[0]?.[0] ?? '');
      expect(cmdkCopiedText).toContain('[수업 후 5분 매트 복습] 둔근·흉추 신전 시그니처');
      expect(cmdkCopiedText).toContain('복부로 몸통 지지하기');
      expect(cmdkCopiedText).not.toMatch(clinicalGuard);
      expect(usePilatesStore.getState().activeTitle).toBe(draftBefore);
      cmdkView.unmount();

      // 2. ClassBinderView saved sequences view
      writeTextMock.mockClear();
      const savedBinderView = render(<ClassBinderView view="saved" onOpenLogModal={() => {}} />);
      fireEvent.click(screen.getByTestId(`binder-saved-copy-homecare-btn-${testSavedSeq.id}`));
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalledTimes(1);
      });
      const savedCopiedText = String(writeTextMock.mock.calls[0]?.[0] ?? '');
      expect(savedCopiedText).toContain('[수업 후 5분 매트 복습] 둔근·흉추 신전 시그니처');
      expect(savedCopiedText).not.toMatch(clinicalGuard);
      savedBinderView.unmount();

      // 3. ClassBinderView history view
      writeTextMock.mockClear();
      const historyBinderView = render(
        <ClassBinderView view="history" onOpenLogModal={() => {}} />,
      );
      fireEvent.click(
        screen.getByTestId(`binder-history-copy-homecare-btn-${testHistoryLog.id}`),
      );
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalledTimes(1);
      });
      const historyCopiedText = String(writeTextMock.mock.calls[0]?.[0] ?? '');
      expect(historyCopiedText).toContain(
        '[수업 후 5분 매트 복습] 저녁 후면 사슬 완료 수업',
      );
      expect(historyCopiedText).not.toMatch(clinicalGuard);
      expect(usePilatesStore.getState().activeTitle).toBe(draftBefore);
      historyBinderView.unmount();
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: originalClipboard,
      });
      usePilatesStore.setState({
        savedSequences: prevState.savedSequences,
        historyLogs: prevState.historyLogs,
        activeTitle: prevState.activeTitle,
      });
    }
  });

  it('preserves behavioral invariance and in-place mutation safety across WeakMap/LRU/RegExp caches', () => {
    // 1. O(1) catalog Set/Map lookups + getExerciseEquipment mutation safety
    expect(EQUIPMENT_ID_SET.has('reformer')).toBe(true);
    expect(PROP_ID_SET.has('magic-circle')).toBe(true);
    expect(EQUIPMENT_OPTION_BY_ID.get('reformer')?.labelKo).toBeTruthy();
    expect(PROP_OPTION_BY_ID.get('magic-circle')?.labelKo).toBeTruthy();

    const mutableEx: PilatesExercise = structuredClone(
      usePilatesStore.getState().exercises[0]!,
    );
    mutableEx.requiredEquipment = undefined;
    mutableEx.apparatus = 'reformer';
    mutableEx.props = ['none'];
    const eqFirst = getExerciseEquipment(mutableEx);
    const eqSecond = getExerciseEquipment(mutableEx);
    expect(eqSecond).toStrictEqual(eqFirst);
    expect(eqFirst.requiredEquipment).toContain('reformer');
    // Caller mutation of returned array must never corrupt the internal WeakMap cache
    eqFirst.requiredEquipment.push('tower');
    expect(getExerciseEquipment(mutableEx).requiredEquipment).toEqual(['reformer']);

    // Mutating in place invalidates signature and recomputes cleanly
    mutableEx.apparatus = 'chair';
    mutableEx.props = ['magic-circle'];
    const eqMutated = getExerciseEquipment(mutableEx);
    expect(eqMutated).not.toBe(eqFirst);
    expect(eqMutated.requiredEquipment).toContain('chair');
    expect(eqMutated.requiredProps).toContain('magic-circle');

    // 2. Muscle chain & kinesiology WeakMap cache hit + in-place mutation safety
    mutableEx.blockCategory = 'core';
    mutableEx.spinalPlanes = ['flexion'];
    mutableEx.targetMuscles = ['복직근'];
    const chainA = classifyExerciseMuscleChains(mutableEx);
    expect(classifyExerciseMuscleChains(mutableEx)).toBe(chainA);
    expect(chainA.anterior).toBe(true);

    const kinA = analyzeExerciseKinesiology(mutableEx);
    expect(analyzeExerciseKinesiology(mutableEx)).toBe(kinA);

    mutableEx.blockCategory = 'extension';
    mutableEx.spinalPlanes = ['extension'];
    mutableEx.targetMuscles = ['척추기립근', '대둔근'];
    const chainB = classifyExerciseMuscleChains(mutableEx);
    const kinB = analyzeExerciseKinesiology(mutableEx);
    expect(chainB).not.toBe(chainA);
    expect(chainB.posterior).toBe(true);
    expect(kinB).not.toBe(kinA);

    // 3. Discovery search bounded cache + Hangul choseong matching
    expect(normalizeDiscoveryText('  리포머   Footwork ')).toBe('리포머footwork');
    expect(matchesDiscoverySearch(['리포머 기본 풋워크', 'Footwork'], '리포머 ㅍㅇㅋ')).toBe(true);
    expect(matchesDiscoverySearch(['캐딜락 롤다운'], '리포머 ㅍㅇㅋ')).toBe(false);

    // 4. Precompiled global regex inspection resets lastIndex deterministically across repeated calls
    for (let i = 0; i < 4; i += 1) {
      const first = inspectSensitiveHealthText('회원 허리 디스크 수술 이력 참고');
      expect(first.hasSensitiveData).toBe(true);
      expect(first.sanitizedText).not.toContain('디스크');
      const clean = inspectSensitiveHealthText('호흡 템포와 견갑 안정 큐잉 유지');
      expect(clean.hasSensitiveData).toBe(false);
    }

    // 5. Pool-cached 5-minute mat exercise selection stays deterministic across focus kinds
    const pool = usePilatesStore.getState().exercises;
    const postMat = pickCoreBalanceMatchedMatExercise(pool, 'posterior');
    const antMat = pickCoreBalanceMatchedMatExercise(pool, 'anterior');
    const balMat = pickCoreBalanceMatchedMatExercise(pool, 'balanced');
    expect(postMat?.apparatus).toBe('mat');
    expect(antMat?.apparatus).toBe('mat');
    expect(balMat?.apparatus).toBe('mat');
    expect(pickCoreBalanceMatchedMatExercise(pool, 'posterior')?.id).toBe(postMat?.id);
  });

  it('copies 5-minute mat home-care closing briefs in 1 tap from InstructorScheduleView daily scheduled class cards across dated, linked, and unlinked occurrences without mutating drafts', async () => {
    const clinicalGuard =
      /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;
    const prevState = usePilatesStore.getState();
    const prevClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    const anteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const posteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== anteriorEx.id;
      }) ?? INITIAL_EXERCISES[1]!;

    const anteriorSeq = {
      id: 'seq-sched-homecare-ant',
      title: '복부 속코어 집중 리포머',
      subtitle: '전면 80:20',
      apparatus: 'reformer' as const,
      level: '1.5' as const,
      targetMinutes: 50,
      focusTags: ['속코어'],
      taughtCount: 1,
      createdAt: '2026-12-10T09:00:00.000Z',
      updatedAt: '2026-12-14T09:00:00.000Z',
      steps: [
        {
          kind: 'exercise' as const,
          stepId: 'sh-ant-1',
          order: 1,
          exerciseId: anteriorEx.id,
          blockCategory: anteriorEx.blockCategory,
          durationMin: 16,
          selectedLayer: 'standard' as const,
        },
        {
          kind: 'exercise' as const,
          stepId: 'sh-post-1',
          order: 2,
          exerciseId: posteriorEx.id,
          blockCategory: posteriorEx.blockCategory,
          durationMin: 4,
          selectedLayer: 'standard' as const,
        },
      ],
    };

    const posteriorSeq = {
      id: 'seq-sched-homecare-post',
      title: '등·둔근 스완 시그니처',
      subtitle: '후면 20:80',
      apparatus: 'reformer' as const,
      level: '1.5' as const,
      targetMinutes: 50,
      focusTags: ['후면 사슬'],
      taughtCount: 1,
      createdAt: '2026-12-10T09:00:00.000Z',
      updatedAt: '2026-12-14T09:00:00.000Z',
      steps: [
        {
          kind: 'exercise' as const,
          stepId: 'sh-post-2',
          order: 1,
          exerciseId: posteriorEx.id,
          blockCategory: posteriorEx.blockCategory,
          durationMin: 16,
          selectedLayer: 'standard' as const,
        },
        {
          kind: 'exercise' as const,
          stepId: 'sh-ant-2',
          order: 2,
          exerciseId: anteriorEx.id,
          blockCategory: anteriorEx.blockCategory,
          durationMin: 4,
          selectedLayer: 'standard' as const,
        },
      ],
    };

    usePilatesStore.setState({
      activeSequenceId: 'draft-keep-untouched',
      activeTitle: '절대 변경되면 안 되는 작업대 초안',
      savedSequences: [anteriorSeq, posteriorSeq],
      datedSequencePlanning: undefined,
      instructorSchedule: {
        locations: [
          {
            id: 'loc-sched-hc',
            alias: '송파 아틀리에 메인룸',
            equipmentIds: ['reformer', 'mat'],
            propIds: [],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-hc-dated',
            title: '오전 코어 그룹반',
            participantAlias: '오전 A반',
            locationId: 'loc-sched-hc',
            startDate: '2026-12-14',
            startTime: '10:00',
            endTime: '10:50',
            recurrence: 'once',
            weekdays: [],
            notes: '',
          },
          {
            id: 'cls-hc-linked',
            title: '오후 신전 그룹반',
            participantAlias: '오후 B반',
            locationId: 'loc-sched-hc',
            startDate: '2026-12-14',
            startTime: '14:00',
            endTime: '14:50',
            recurrence: 'once',
            weekdays: [],
            linkSavedSequenceId: posteriorSeq.id,
            notes: '',
          },
          {
            id: 'cls-hc-unlinked',
            title: '저녁 스완·둔근 스트레치반',
            participantAlias: '저녁 C반',
            locationId: 'loc-sched-hc',
            startDate: '2026-12-14',
            startTime: '19:00',
            endTime: '19:50',
            recurrence: 'once',
            weekdays: [],
            notes: '',
          },
          {
            id: 'cls-hc-cancelled',
            title: '취소된 심야 수업',
            participantAlias: '심야반',
            locationId: 'loc-sched-hc',
            startDate: '2026-12-14',
            startTime: '21:00',
            endTime: '21:50',
            recurrence: 'once',
            weekdays: [],
            notes: '',
          },
        ],
        exceptions: [
          {
            id: 'exc-hc-cancel',
            kind: 'cancel',
            classId: 'cls-hc-cancelled',
            originalDate: '2026-12-14',
            reason: '강사 세미나',
          },
        ],
      },
    });

    const assignRes = usePilatesStore.getState().assignSequenceToOccurrence({
      sequenceId: anteriorSeq.id,
      classId: 'cls-hc-dated',
      originalDate: '2026-12-14',
      state: 'prepared',
    });
    expect(assignRes.success).toBe(true);

    const storeBeforeRender = usePilatesStore.getState();

    try {
      localStorage.removeItem('pilates-flow-browse-schedule');
      sessionStorage.clear();
      const view = render(<InstructorScheduleView today="2026-12-14" />);

      // Cancelled occurrence must NOT render a home-care copy button
      expect(
        screen.queryByTestId('schedule-copy-homecare-btn-cls-hc-cancelled@2026-12-14'),
      ).toBeNull();

      // 1) Dated sequence assignment (80:20 anterior -> posterior complement routine)
      const datedPill = screen.getByTestId(
        'schedule-homecare-summary-pill-cls-hc-dated@2026-12-14',
      );
      expect(datedPill).toHaveAttribute('data-chain-focus', 'anterior');
      expect(datedPill).toHaveTextContent('5분 매트 · 앞·뒤 80:20');

      const datedBtn = screen.getByTestId('schedule-copy-homecare-btn-cls-hc-dated@2026-12-14');
      expect(datedBtn).toHaveAttribute('data-anterior-pct', '80');
      expect(datedBtn).toHaveAttribute('data-posterior-pct', '20');
      expect(datedBtn).toHaveAttribute('data-copied', 'false');

      fireEvent.click(datedBtn);
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalledTimes(1);
      });
      const datedCopied = String(writeTextMock.mock.calls[0]?.[0] ?? '');
      expect(datedCopied).toContain(
        '[수업 후 5분 매트 복습] 오전 코어 그룹반 · 복부 속코어 집중 리포머',
      );
      expect(datedCopied).toContain('12월 14일');
      expect(datedCopied).toContain('5분 매트 복습 · 등과 엉덩이 움직이기');
      expect(datedCopied).not.toMatch(clinicalGuard);
      expect(datedBtn).toHaveAttribute('data-copied', 'true');
      expect(datedBtn).toHaveTextContent('5분 복습 복사됨');
      expect(usePilatesStore.getState()).toBe(storeBeforeRender);

      // 2) Linked base sequence (20:80 posterior -> anterior complement routine)
      const linkedBtn = screen.getByTestId('schedule-copy-homecare-btn-cls-hc-linked@2026-12-14');
      expect(linkedBtn).toHaveAttribute('data-chain-focus', 'posterior');
      expect(linkedBtn).toHaveAttribute('data-anterior-pct', '20');
      expect(linkedBtn).toHaveAttribute('data-posterior-pct', '80');

      fireEvent.click(linkedBtn);
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalledTimes(2);
        expect(linkedBtn).toHaveAttribute('data-copied', 'true');
      });
      const linkedCopied = String(writeTextMock.mock.calls[1]?.[0] ?? '');
      expect(linkedCopied).toContain(
        '[수업 후 5분 매트 복습] 오후 신전 그룹반 · 등·둔근 스완 시그니처',
      );
      expect(linkedCopied).toContain('5분 매트 복습 · 복부로 몸통 지지하기');
      expect(linkedCopied).not.toMatch(clinicalGuard);
      expect(datedBtn).toHaveAttribute('data-copied', 'false');

      // 3) Unlinked scheduled class + clipboard rejection fallback preview
      const prevExecCommand = document.execCommand;
      document.execCommand = vi.fn(() => false);
      try {
        writeTextMock.mockRejectedValueOnce(new Error('Clipboard blocked'));
        const unlinkedBtn = screen.getByTestId(
          'schedule-copy-homecare-btn-cls-hc-unlinked@2026-12-14',
        );
        expect(unlinkedBtn).not.toHaveAttribute('data-chain-focus');
        expect(unlinkedBtn).not.toHaveAttribute('data-anterior-pct');
        fireEvent.click(unlinkedBtn);
        await waitFor(() => {
          expect(writeTextMock).toHaveBeenCalledTimes(3);
        });
        const fallbackPreview = await screen.findByTestId('schedule-homecare-copy-preview');
        expect((fallbackPreview as HTMLTextAreaElement).value).toContain(
          '[수업 후 5분 매트 복습] 저녁 스완·둔근 스트레치반',
        );
        expect((fallbackPreview as HTMLTextAreaElement).value).not.toMatch(clinicalGuard);
        expect((fallbackPreview as HTMLTextAreaElement).value).not.toMatch(/50:50|36:64|64:36/);
        expect(unlinkedBtn).toHaveAttribute('data-copied', 'false');
        expect(usePilatesStore.getState()).toBe(storeBeforeRender);
      } finally {
        document.execCommand = prevExecCommand;
      }

      // Navigating date clears fallback preview cleanly
      fireEvent.click(screen.getByRole('button', { name: '다음 기간' }));
      expect(screen.queryByTestId('schedule-homecare-copy-preview')).toBeNull();

      view.unmount();
    } finally {
      if (prevClipboardDescriptor) {
        Object.defineProperty(navigator, 'clipboard', prevClipboardDescriptor);
      }
      localStorage.removeItem('pilates-flow-browse-schedule');
      sessionStorage.clear();
      usePilatesStore.setState(prevState, true);
    }
  });

  it('copies actual-executed-step 5-minute mat home-care closing briefs in 1 tap from LiveStageView finish summary panel and dynamically flips from planned fallback to executed steps', async () => {
    const clinicalGuard =
      /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;
    const prevState = usePilatesStore.getState();
    const prevClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    const anteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.anterior && !c.posterior;
      }) ?? INITIAL_EXERCISES[0]!;
    const posteriorEx =
      INITIAL_EXERCISES.find((ex) => {
        const c = classifyExerciseMuscleChains(ex);
        return ex.apparatus === 'reformer' && c.posterior && !c.anterior && ex.id !== anteriorEx.id;
      }) ?? INITIAL_EXERCISES[1]!;

    // Full plan: 10m anterior + 40m posterior = 20:80 posterior-dominant
    const plannedSteps: SequenceStep[] = [
      {
        kind: 'exercise',
        stepId: 'ls-exec-step-1-ant',
        order: 1,
        exerciseId: anteriorEx.id,
        blockCategory: anteriorEx.blockCategory,
        durationMin: 10,
        selectedLayer: 'standard',
      },
      {
        kind: 'exercise',
        stepId: 'ls-exec-step-2-post',
        order: 2,
        exerciseId: posteriorEx.id,
        blockCategory: posteriorEx.blockCategory,
        durationMin: 15,
        selectedLayer: 'standard',
      },
      {
        kind: 'exercise',
        stepId: 'ls-exec-step-3-post',
        order: 3,
        exerciseId: posteriorEx.id,
        blockCategory: posteriorEx.blockCategory,
        durationMin: 15,
        selectedLayer: 'standard',
      },
      {
        kind: 'exercise',
        stepId: 'ls-exec-step-4-post',
        order: 4,
        exerciseId: posteriorEx.id,
        blockCategory: posteriorEx.blockCategory,
        durationMin: 10,
        selectedLayer: 'standard',
      },
    ];

    localStorage.removeItem('pf_live_stage_checkpoint_v1');
    sessionStorage.clear();
    usePilatesStore.setState({
      activeSequenceId: 'seq-live-finish-exec',
      activeTitle: '실제 진행 스텝 기준 라이브 수업',
      activeApparatus: 'reformer',
      activeTargetMinutes: 50,
      activeSteps: plannedSteps,
    });
    const activeStepsRefBefore = usePilatesStore.getState().activeSteps;

    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const stageView = render(<LiveStageView onOpenLogModal={vi.fn()} />);

      // 1) At 0:00 (no executed or checked steps yet), finish summary shows planned 4-movement fallback (20:80 posterior)
      fireEvent.click(screen.getByRole('button', { name: '종료 / 기록' }));
      const finishCard0 = await screen.findByTestId('live-stage-finish-homecare-5min-mat');
      expect(finishCard0).toHaveAttribute('data-basis', 'planned-fallback');
      expect(finishCard0).toHaveAttribute('data-executed-movement-count', '0');
      expect(finishCard0).toHaveAttribute('data-planned-movement-count', '4');
      expect(finishCard0).toHaveAttribute('data-chain-focus', 'posterior');
      expect(screen.getByTestId('live-stage-finish-homecare-basis-pill')).toHaveTextContent(
        '계획 4동작 기준',
      );

      // Dismiss review and actually run Step 1 (anterior movement) for 2 seconds
      fireEvent.click(screen.getByRole('button', { name: '계속 확인하기' }));
      fireEvent.click(screen.getByTestId('live-thumb-play-toggle'));
      act(() => {
        vi.advanceTimersByTime(2100);
      });
      fireEvent.click(screen.getByTestId('live-thumb-play-toggle'));

      // 2) Reopen Finish Summary -> dynamically flips to actual executed Step 1 (100:0 anterior -> posterior complement routine!)
      fireEvent.click(screen.getByRole('button', { name: '종료 / 기록' }));
      const finishCardExec = await screen.findByTestId('live-stage-finish-homecare-5min-mat');
      expect(finishCardExec).toHaveAttribute('data-basis', 'executed-steps');
      expect(finishCardExec).toHaveAttribute('data-executed-movement-count', '1');
      expect(finishCardExec).toHaveAttribute('data-planned-movement-count', '4');
      expect(finishCardExec).toHaveAttribute('data-chain-focus', 'anterior');
      expect(finishCardExec).toHaveAttribute('data-anterior-pct', '100');
      expect(finishCardExec).toHaveAttribute('data-posterior-pct', '0');
      expect(screen.getByTestId('live-stage-finish-homecare-basis-pill')).toHaveTextContent(
        '실제 진행 1/4동작 기준',
      );

      // 3) 1-tap copy executed-step 5-minute mat closing brief
      const copyBtn = screen.getByTestId('live-stage-finish-copy-homecare-btn');
      expect(copyBtn).toHaveAttribute('data-copied', 'false');
      expect(copyBtn).toHaveAttribute('data-basis', 'executed-steps');
      fireEvent.click(copyBtn);
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalledTimes(1);
        expect(copyBtn).toHaveAttribute('data-copied', 'true');
      });
      const copiedBrief = String(writeTextMock.mock.calls[0]?.[0] ?? '');
      expect(copiedBrief).toContain(
        '[수업 후 5분 매트 복습] 실제 진행 스텝 기준 라이브 수업',
      );
      expect(copiedBrief).toContain('앞뒤 동작 비율 100:0');
      expect(copiedBrief).toContain('5분 매트 복습 · 등과 엉덩이 움직이기');
      expect(copiedBrief).not.toMatch(clinicalGuard);
      expect(screen.getByTestId('live-stage-finish-homecare-copy-status')).toHaveTextContent(
        '실제 진행 1개 동작 기준 5분 매트 복습 안내문을 복사했습니다.',
      );
      expect(usePilatesStore.getState().activeSteps).toBe(activeStepsRefBefore);

      // 4) Clipboard rejection fallback preview + clean reset on close/reopen
      const prevExecCommand = document.execCommand;
      document.execCommand = vi.fn(() => false);
      try {
        writeTextMock.mockRejectedValueOnce(new Error('Clipboard denied'));
        fireEvent.click(copyBtn);
        await waitFor(() => {
          expect(writeTextMock).toHaveBeenCalledTimes(2);
        });
        const previewTa = await screen.findByTestId('live-stage-finish-homecare-copy-preview');
        expect((previewTa as HTMLTextAreaElement).value).toBe(copiedBrief);
      } finally {
        document.execCommand = prevExecCommand;
      }

      fireEvent.click(screen.getByRole('button', { name: '계속 확인하기' }));
      fireEvent.click(screen.getByRole('button', { name: '종료 / 기록' }));
      expect(screen.getByTestId('live-stage-finish-copy-homecare-btn')).toHaveAttribute(
        'data-copied',
        'false',
      );
      expect(screen.queryByTestId('live-stage-finish-homecare-copy-preview')).toBeNull();

      stageView.unmount();
    } finally {
      vi.useRealTimers();
      if (prevClipboardDescriptor) {
        Object.defineProperty(navigator, 'clipboard', prevClipboardDescriptor);
      }
      localStorage.removeItem('pf_live_stage_checkpoint_v1');
      sessionStorage.clear();
      usePilatesStore.setState(prevState, true);
    }
  });
});
