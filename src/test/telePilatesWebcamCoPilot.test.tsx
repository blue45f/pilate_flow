import { describe, expect, it, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import {
  POSE_ANALYSIS_HEIGHT,
  POSE_ANALYSIS_WIDTH,
  analyzeSilhouetteRgbaFrame,
  computePoseProtractorAngles,
  createSyntheticPoseFrame,
  evaluatePoseFramingCalibration,
} from '../utils/onDevicePoseAnalyzer';
import {
  DoubleClapImpulseTracker,
  TELE_MEMBER_SIGNAL_PRESETS,
  WEBCAM_REMOTE_COPILOT_BENCHMARKS,
  buildLiveSpotCareMatrixForExercise,
  buildPostClassCoPilotSummaryKakao,
  buildTeleRoomShareUrl,
  buildTelestrationFeedbackKakaoText,
  computeLineTiltDeg,
  computeThreePointAngleDeg,
  createTelePilatesRoomChannel,
  normalizeTeleRoomCode,
  translateApparatusToHomePropSetup,
} from '../utils/telePilatesAndCoPilotEngine';
import { loadStudioSpotProfiles } from '../utils/competitorStudioOpsAndMastery';
import { RealTimeAiCoachStudio } from '../components/RealTimeAiCoachStudio';
import { TelePilatesAndClassCoPilotHub } from '../components/TelePilatesAndClassCoPilotHub';
import { AtelierStudioOsWorkspace } from '../components/AtelierStudioOsWorkspace';
import { MemberBookingView } from '../components/MemberBookingView';

const NON_MEDICAL_GUARD = new RegExp(
  ['진단', '치료', '완치', '치유', '처방', '교정', '환자', '질병'].join('|'),
);

describe('Webcam Vision, Remote/Hybrid Tele-Pilates & Live Class Co-Pilot Engine + UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('evaluates framing calibration and computes joint protractor angles deterministically', () => {
    const synth = createSyntheticPoseFrame(POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT, {
      shoulderTiltDeg: 0,
      pelvisTiltDeg: 0,
      midlineShift: 0,
    });
    const pose = analyzeSilhouetteRgbaFrame(synth, POSE_ANALYSIS_WIDTH, POSE_ANALYSIS_HEIGHT);

    const framing = evaluatePoseFramingCalibration(pose.landmarks);
    expect(framing.status).toBe('ready');
    expect(framing.readinessPct).toBeGreaterThanOrEqual(80);
    expect(framing.labelKo).not.toMatch(NON_MEDICAL_GUARD);

    const offCenter = evaluatePoseFramingCalibration({
      ...pose.landmarks,
      leftShoulder: { x: 0.86, y: 0.28, confidence: 0.9 },
      rightShoulder: { x: 0.92, y: 0.28, confidence: 0.9 },
      spineMid: { x: 0.89, y: 0.42, confidence: 0.9 },
    });
    expect(offCenter.status).toBe('center-body');
    expect(offCenter.readinessPct).toBeLessThan(85);

    const angles = computePoseProtractorAngles(pose.landmarks, pose.metrics);
    expect(angles.spineVerticalDeg).toBeGreaterThanOrEqual(0);
    expect(angles.spineVerticalDeg).toBeLessThan(15);
    expect(angles.leftHipAngleDeg).toBeGreaterThan(120);
    expect(angles.rightHipAngleDeg).toBeGreaterThan(120);
    expect(typeof angles.airGestureRaised).toBe('boolean');
  });

  it('translates all 5 studio apparatuses into home mat & small-prop equivalents cleanly', () => {
    const apparatuses = ['reformer', 'cadillac', 'chair', 'barrel', 'mat'] as const;
    for (const app of apparatuses) {
      const sample =
        INITIAL_EXERCISES.find((e) => e.apparatus === app) ?? {
          ...INITIAL_EXERCISES[0]!,
          apparatus: app,
        };
      const translated = translateApparatusToHomePropSetup(sample);
      expect(translated.homeSetupTitleKo.length).toBeGreaterThan(4);
      expect(translated.primaryPropKo.length).toBeGreaterThan(3);
      expect(translated.zeroPropFallbackKo.length).toBeGreaterThan(5);
      expect(translated.resistanceEquivKo.length).toBeGreaterThan(5);
      expect(translated.alignmentSafetyKo).not.toMatch(NON_MEDICAL_GUARD);
    }
  });

  it('synchronizes instructor broadcast snapshots and silent member signals across peers with clean teardown', async () => {
    expect(normalizeTeleRoomCode('  atelier-07! ')).toBe('ATELIER-07');
    const shareUrl = buildTeleRoomShareUrl('atelier-07', 'https://atelier.example');
    expect(shareUrl).toBe('https://atelier.example/?view=hub&section=tele&teleRoom=ATELIER-07');

    const instructorPeer = createTelePilatesRoomChannel('TEST-ROOM-99');
    const memberPeer = createTelePilatesRoomChannel('TEST-ROOM-99');

    const receivedSnapshots: string[] = [];
    const receivedSignals: string[] = [];

    const offSnap = memberPeer.onInstructorSnapshot((snap) => {
      receivedSnapshots.push(snap.liveCueTickerKo);
    });
    const offSig = instructorPeer.onMemberSignal((sig) => {
      receivedSignals.push(`${sig.memberAliasKo}:${sig.kind}`);
    });

    const ex = INITIAL_EXERCISES[0]!;
    const publishedSnap = instructorPeer.publishInstructorSnapshot({
      classTitleKo: '하이브리드 저녁반',
      stepIndex: 0,
      totalSteps: 5,
      exerciseId: ex.id,
      exerciseNameKo: ex.nameKo,
      apparatus: ex.apparatus,
      studioSpringsKo: ex.springs,
      homeTranslation: translateApparatusToHomePropSetup(ex),
      activeLayer: 'standard',
      activeSideKo: '양쪽',
      breathPhaseKo: '길게 날숨',
      timerRemainingSec: 165,
      running: true,
      liveCueTickerKo: '갈비뼈를 부드럽게 모으며 길게 내쉽니다.',
    });
    expect(publishedSnap.roomCode).toBe('TEST-ROOM-99');

    const sentSig = memberPeer.sendMemberSignal({
      memberAliasKo: '재택 회원 A',
      spotOrLocationKo: '원격 매트',
      privacyMode: 'silhouette',
      kind: 'joint-mod',
      labelKo: TELE_MEMBER_SIGNAL_PRESETS[1]!.labelKo,
      liveBalanceScore: 93,
      completedReps: 5,
    });
    expect(sentSig.roomCode).toBe('TEST-ROOM-99');

    if (instructorPeer.broadcastSupported) {
      await waitFor(() => {
        expect(receivedSnapshots).toContain('갈비뼈를 부드럽게 모으며 길게 내쉽니다.');
        expect(receivedSignals).toContain('재택 회원 A:joint-mod');
      });
    }

    offSnap();
    offSig();
    instructorPeer.close();
    memberPeer.close();
  });

  it('computes 3-point telestration geometry and generates non-medical Kakao feedback notes', () => {
    const rightAngle = computeThreePointAngleDeg(
      { x: 0, y: 1 },
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    );
    expect(rightAngle).toBeCloseTo(90, 0);

    const straightTilt = computeLineTiltDeg({ x: 0.5, y: 0.1 }, { x: 0.5, y: 0.9 });
    expect(straightTilt).toBeCloseTo(0, 1);

    const kakao = buildTelestrationFeedbackKakaoText({
      memberCallNameKo: '김서연 회원님',
      exerciseNameKo: '풋워크',
      symmetryScore: 94,
      tempoScore: 92,
      shapes: [
        {
          id: 's1',
          kind: 'plumb-line',
          timestampSec: 12.4,
          points: [
            { x: 0.5, y: 0.14 },
            { x: 0.52, y: 0.84 },
          ],
          labelKo: '척추 수직축 1.6°',
        },
        {
          id: 's2',
          kind: 'angle-arc',
          timestampSec: 16.0,
          points: [
            { x: 0.42, y: 0.3 },
            { x: 0.45, y: 0.54 },
            { x: 0.48, y: 0.78 },
          ],
          labelKo: '관절 각도 168°',
          computedAngleDeg: 168,
        },
      ],
      primaryCueKo: '뒤꿈치로 풋바를 밀며 골반 중립을 길게 유지해 보세요.',
    });

    expect(kakao).toContain('김서연 회원님');
    expect(kakao).toContain('풋워크');
    expect(kakao).toContain('12.4초');
    expect(kakao).not.toMatch(NON_MEDICAL_GUARD);
  });

  it('detects sharp double-clap impulses while rejecting continuous speech bursts', () => {
    const tracker = new DoubleClapImpulseTracker();
    expect(tracker.pushRmsSample(0.02, 0)).toBe(false);
    expect(tracker.pushRmsSample(0.28, 100)).toBe(false);
    expect(tracker.pushRmsSample(0.02, 160)).toBe(false);
    expect(tracker.pushRmsSample(0.31, 420)).toBe(false);
    expect(tracker.pushRmsSample(0.02, 470)).toBe(true);

    expect(tracker.pushRmsSample(0.32, 600)).toBe(false);
    expect(tracker.pushRmsSample(0.02, 650)).toBe(false);

    tracker.reset();
    expect(tracker.pushRmsSample(0.29, 2000)).toBe(false);
    expect(tracker.pushRmsSample(0.02, 2450)).toBe(false);
    expect(tracker.pushRmsSample(0.29, 2700)).toBe(false);
    expect(tracker.pushRmsSample(0.02, 2750)).toBe(false);
  });

  it('builds 8-spot live care matrix, post-class Kakao summary, and 16 clean benchmarks', () => {
    expect(WEBCAM_REMOTE_COPILOT_BENCHMARKS).toHaveLength(16);
    for (const item of WEBCAM_REMOTE_COPILOT_BENCHMARKS) {
      expect(item.serviceNameKo).not.toMatch(NON_MEDICAL_GUARD);
      expect(item.benchmarkStrengthKo).not.toMatch(NON_MEDICAL_GUARD);
      expect(item.internalizedFeatureKo).not.toMatch(NON_MEDICAL_GUARD);
    }

    const spots = loadStudioSpotProfiles();
    const matrix = buildLiveSpotCareMatrixForExercise(spots, INITIAL_EXERCISES[0]!);
    expect(matrix.length).toBeGreaterThanOrEqual(4);
    for (const row of matrix) {
      expect(row.liveVerbalCueKo).not.toMatch(NON_MEDICAL_GUARD);
    }

    const postKakao = buildPostClassCoPilotSummaryKakao({
      classTitleKo: '리포머 밸런스 50분',
      attendeeCallNameKo: '박지민 회원님',
      completedExerciseNamesKo: ['풋워크', '헌드레드', '피트 인 스트랩'],
      avgSymmetryScore: 95,
      nextClassFocusKo: '흉추 회전 가동성',
    });
    expect(postKakao).toContain('박지민 회원님');
    expect(postKakao).toContain('잠들기 전 5분');
    expect(postKakao).not.toMatch(NON_MEDICAL_GUARD);
  });

  it('renders RealTimeAiCoachStudio privacy filters, protractor HUD, PiP dock, and video telestration tools', () => {
    render(
      <RealTimeAiCoachStudio
        initialExercise={INITIAL_EXERCISES[0]!}
        initialMode="recorded"
        initialPrivacyMode="silhouette"
      />,
    );

    expect(screen.getByTestId('ai-coach-vision-benchmark-strip')).toBeInTheDocument();
    expect(screen.getByTestId('ai-coach-privacy-silhouette')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByTestId('ai-coach-angle-summary')).toHaveTextContent('척추축');

    fireEvent.click(screen.getByTestId('ai-coach-pip-hud-toggle'));
    expect(screen.getByTestId('ai-coach-pip-hud-dock')).toBeInTheDocument();

    expect(screen.getByTestId('ai-coach-telestration-toolbar')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('ai-coach-tele-auto-stamp'));
    expect(screen.getByTestId('ai-coach-tele-clear')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('ai-coach-tele-copy-kakao'));
    fireEvent.click(screen.getByTestId('ai-coach-tele-clear'));
    expect(screen.queryByTestId('ai-coach-tele-clear')).not.toBeInTheDocument();
  });

  it('renders TelePilatesAndClassCoPilotHub 3 subtabs and entry buttons in Studio OS Hub & Member Portal', async () => {
    const { unmount } = render(<TelePilatesAndClassCoPilotHub initialSubTab="tele-room" />);

    expect(screen.getByTestId('tele-pilates-copilot-hub')).toBeInTheDocument();
    expect(screen.getByTestId('tele-home-prop-translator')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('tele-signal-btn-pace-slower'));
    expect(screen.getByTestId('tele-received-signals-log')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('tele-subtab-copilot'));
    expect(screen.getByTestId('copilot-8spot-care-matrix')).toBeInTheDocument();
    expect(screen.getByTestId('copilot-postclass-kakao-card')).toBeInTheDocument();
    expect(screen.getByTestId('copilot-16-benchmark-matrix')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('copilot-simulate-clap-btn'));
    expect(screen.getByTestId('copilot-last-event-banner')).toHaveTextContent('핸즈프리 실행');

    unmount();

    const hubView = render(<AtelierStudioOsWorkspace />);
    const tools = screen.getByTestId('studio-tools');
    if (!tools.hasAttribute('open')) fireEvent.click(tools.querySelector('summary')!);
    const teleTabBtn = screen.getByTestId('os-tab-tele');
    expect(teleTabBtn).toBeVisible();
    fireEvent.click(teleTabBtn);
    await waitFor(() => {
      expect(screen.getByTestId('tele-pilates-copilot-hub')).toBeInTheDocument();
    });
    hubView.unmount();

    render(<MemberBookingView />);
    expect(screen.getByTestId('member-open-tele-room-btn')).toBeInTheDocument();
  });
});
