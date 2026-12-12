import React, { useMemo, useState } from 'react';
import {
  Activity,
  Briefcase,
  Camera,
  Compass,
  GraduationCap,
  Headphones,
  ImageDown,
  Mic,
  MonitorSmartphone,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import { WORLD_PILATES_BY_ID } from '../data/worldPilatesRepertoire1000';
import { ALL_INTERNALIZED_BY_ID } from '../data/completePilatesSpecialtyRepertoire';
import { usePilatesStore } from '../store/usePilatesStore';
import type { ApparatusType, PilatesExercise, SequenceStep } from '../types/pilates';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import { ClientGoalSequenceTunerPanel } from './ClientGoalSequenceTunerPanel';
import { DailyCommuteBriefingPanel } from './DailyCommuteBriefingPanel';
import { DualScreenNfcPanel } from './DualScreenNfcPanel';
import { LessonModeSwitchPanel } from './LessonModeSwitchPanel';
import { LightDismissDialog } from './LightDismissDialog';
import { MemberFeedbackCardModal } from './MemberFeedbackCardModal';
import { MobilePoseCameraGuide } from './MobilePoseCameraGuide';
import { MovementMasteryStudioPanel } from './MovementMasteryStudioPanel';
import { RealTimeAiCoachStudio } from './RealTimeAiCoachStudio';
import { SequenceAudioRehearsalModal } from './SequenceAudioRehearsalModal';
import { SequenceAutoPilotDrawer } from './SequenceAutoPilotDrawer';
import { SmartClassPrepCoachPanel } from './SmartClassPrepCoachPanel';
import { StudioPropAllocatorPanel } from './StudioPropAllocatorPanel';
import { StartupEcosystemMegaHub } from './StartupEcosystemMegaHub';
import { StudioStrategyAndAnalyticsPanel } from './StudioStrategyAndAnalyticsPanel';
import { TeachingVoiceCoachPanel } from './TeachingVoiceCoachPanel';
import '../styles/studio-smart-tools-rail.css';

type ActiveToolModalId =
  | null
  | 'startup-mega-hub'
  | 'realtime-ai-coach'
  | 'strategy-intel'
  | 'smart-coach'
  | 'client-tuner'
  | 'daily-briefing'
  | 'feedback-card'
  | 'autopilot'
  | 'mastery'
  | 'rehearsal'
  | 'role-ops'
  | 'lesson-mode'
  | 'dual-nfc'
  | 'voice-coach'
  | 'pose-mirror';

export interface StudioSmartToolsRailProps {
  readonly onOpenMasteryModal?: () => void;
  readonly masteryButtonLabelKo?: string;
}

export const StudioSmartToolsRail: React.FC<StudioSmartToolsRailProps> = ({
  onOpenMasteryModal,
  masteryButtonLabelKo,
}) => {
  const activeTitle = usePilatesStore((s) => s.activeTitle);
  const activeTargetMinutes = usePilatesStore((s) => s.activeTargetMinutes);
  const activeLevel = usePilatesStore((s) => s.activeLevel);
  const activeApparatus = usePilatesStore((s) => s.activeApparatus);
  const activeSteps = usePilatesStore((s) => s.activeSteps);
  const exercises = usePilatesStore((s) => s.exercises);
  const reformerBrand = usePilatesStore((s) => s.reformerBrand);
  const classGroups = usePilatesStore((s) => s.classGroups);
  const historyLogs = usePilatesStore((s) => s.historyLogs);
  const activeTargetGroupId = usePilatesStore((s) => s.activeTargetGroupId);
  const activeSequenceId = usePilatesStore((s) => s.activeSequenceId);
  const ownedEquipment = usePilatesStore((s) => s.ownedEquipment);
  const ownedProps = usePilatesStore((s) => s.ownedProps);

  const [openModal, setOpenModal] = useState<ActiveToolModalId>(null);

  const combinedExercises = useMemo(() => {
    if (!openModal) return exercises;
    const seen = new Set(exercises.map((e) => e.id));
    const extras: PilatesExercise[] = [];
    for (const ex of ALL_INTERNALIZED_BY_ID.values()) {
      if (!seen.has(ex.id)) extras.push(ex);
    }
    return [...exercises, ...extras];
  }, [exercises, openModal]);

  const exercisesById = useMemo(() => {
    const map = new Map<string, PilatesExercise>();
    if (!openModal) return map;
    for (const ex of ALL_INTERNALIZED_BY_ID.values()) map.set(ex.id, ex);
    for (const ex of exercises) map.set(ex.id, ex);
    return map;
  }, [exercises, openModal]);

  const firstActiveStep = useMemo(
    () => activeSteps.find((step) => step.kind !== 'rest' && Boolean(step.exerciseId)),
    [activeSteps],
  );
  const secondActiveStep = useMemo(() => {
    if (!openModal) return undefined;
    const nonRest = activeSteps.filter((step) => step.kind !== 'rest' && Boolean(step.exerciseId));
    return nonRest[1];
  }, [activeSteps, openModal]);

  const focusExercise = useMemo(() => {
    if (!openModal) return null;
    if (!firstActiveStep) return exercises[0] ?? null;
    return exercisesById.get(firstActiveStep.exerciseId) ?? exercises[0] ?? null;
  }, [firstActiveStep, exercises, exercisesById, openModal]);

  const nextExercise = useMemo(() => {
    if (!openModal || !secondActiveStep) return null;
    return exercisesById.get(secondActiveStep.exerciseId) ?? null;
  }, [secondActiveStep, exercisesById, openModal]);

  const activeNonRestCount = useMemo(
    () => activeSteps.filter((step) => step.kind !== 'rest' && Boolean(step.exerciseId)).length,
    [activeSteps],
  );

  const resolvedApparatus: ApparatusType =
    activeApparatus === 'mixed' ? focusExercise?.apparatus ?? 'reformer' : activeApparatus;

  const registerMissing = (targetSteps: readonly SequenceStep[]) => {
    const missing: PilatesExercise[] = [];
    for (const step of targetSteps) {
      if (!step.exerciseId) continue;
      const found = ALL_INTERNALIZED_BY_ID.get(step.exerciseId) ?? WORLD_PILATES_BY_ID.get(step.exerciseId);
      if (found) missing.push(found);
    }
    if (missing.length > 0) ensureWorldExercisesInStore(missing);
  };

  const formatSpringDisplay = (raw?: string) => {
    const t = raw?.trim() || '';
    return !t || t === 'Bodyweight' ? '맨몸' : t;
  };

  const dualSnapshot = useMemo(
    () => ({
      sequenceTitle: activeTitle || '오늘의 필라테스 수업',
      stepIndex: 0,
      totalSteps: Math.max(1, activeSteps.length),
      exerciseId: focusExercise?.id ?? '',
      exerciseNameKo: focusExercise?.nameKo ?? '수업 준비 동작',
      apparatus: focusExercise?.apparatus ?? resolvedApparatus,
      springs: formatSpringDisplay(
        firstActiveStep?.customSpringOverride || focusExercise?.springs,
      ),
      nextExerciseNameKo: nextExercise?.nameKo ?? '마무리 호흡',
      nextSprings: formatSpringDisplay(
        secondActiveStep?.customSpringOverride || nextExercise?.springs,
      ),
      cueLine: focusExercise?.cues[0] ?? '편안한 호흡으로 척추 정렬을 준비합니다.',
      timerRemainingSec: Math.round((firstActiveStep?.durationMin ?? 4) * 60),
      running: false,
      phaseLabelKo: '수업 준비 중',
    }),
    [
      activeTitle,
      activeSteps.length,
      focusExercise,
      resolvedApparatus,
      firstActiveStep,
      nextExercise,
      secondActiveStep,
    ],
  );

  return (
    <>
      <nav
        className="pf-smart-tools-rail"
        aria-label="강사 스마트 도구 빠른 실행"
        data-testid="studio-smart-tools-rail"
      >
        <button
          type="button"
          className="pf-smart-tool-pill is-accent"
          data-testid="rail-btn-smart-coach"
          onClick={() => setOpenModal('smart-coach')}
        >
          <Compass size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>스마트 추천 코치</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill is-accent"
          data-testid="rail-btn-realtime-ai-coach"
          onClick={() => setOpenModal('realtime-ai-coach')}
        >
          <Activity size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>실시간 AI 동작·호흡 코치</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill is-accent"
          data-testid="rail-btn-startup-mega-hub"
          onClick={() => setOpenModal('startup-mega-hub')}
        >
          <Sparkles size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>맞춤 조합 · 스프링 리본 · 48선</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill"
          data-testid="rail-btn-strategy-intel"
          onClick={() => setOpenModal('strategy-intel')}
        >
          <Users size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>수업 통계 · 5인 자문단</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill"
          data-testid="rail-btn-client-tuner"
          onClick={() => setOpenModal('client-tuner')}
        >
          <ShieldCheck size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>회원 맞춤 튜너</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill"
          data-testid="rail-btn-daily-briefing"
          onClick={() => setOpenModal('daily-briefing')}
        >
          <Radio size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>출근길 수업 브리핑</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill"
          data-testid="rail-btn-feedback-card"
          onClick={() => setOpenModal('feedback-card')}
        >
          <ImageDown size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>회원 피드백 카드</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill"
          data-testid="rail-btn-autopilot"
          onClick={() => setOpenModal('autopilot')}
        >
          <Sparkles size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>중복 없는 자동 편성</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill"
          data-testid="rail-btn-mastery"
          onClick={() => (onOpenMasteryModal ? onOpenMasteryModal() : setOpenModal('mastery'))}
        >
          <GraduationCap size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>{masteryButtonLabelKo ?? '동작 숙지 훈련'}</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill"
          data-testid="rail-btn-rehearsal"
          disabled={activeNonRestCount === 0}
          onClick={() => setOpenModal('rehearsal')}
        >
          <Headphones size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>출근길 이어폰 암기</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill"
          data-testid="rail-btn-role-ops"
          onClick={() => setOpenModal('role-ops')}
        >
          <Briefcase size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>프리랜서 · 교보재 · 경영</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill"
          data-testid="rail-btn-lesson-mode"
          onClick={() => setOpenModal('lesson-mode')}
        >
          <SlidersHorizontal size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>1:1 · 6:1 레슨 맞춤</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill"
          data-testid="rail-btn-dual-nfc"
          onClick={() => setOpenModal('dual-nfc')}
        >
          <MonitorSmartphone size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>듀얼 화면 · NFC</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill"
          data-testid="rail-btn-voice-coach"
          onClick={() => setOpenModal('voice-coach')}
        >
          <Mic size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>티칭 습관 코치</span>
        </button>

        <button
          type="button"
          className="pf-smart-tool-pill"
          data-testid="rail-btn-pose-mirror"
          onClick={() => setOpenModal('pose-mirror')}
        >
          <Camera size={15} strokeWidth={1.6} aria-hidden="true" />
          <span>AI 정렬 거울</span>
        </button>
      </nav>

      {openModal === 'startup-mega-hub' && (
        <LightDismissDialog
          open
          onClose={() => setOpenModal(null)}
          title="아틀리에 스마트 수업 조합 · 컨디션 · 스튜디오 도구함"
          subtitle="5초 맞춤 수업 조합, 스프링 교체 최소화, 흉곽 호흡 페이서, 만석 기구 대체, 홀딩 계산기와 국내외 48선 도감을 통합했습니다"
          maxWidth="1040px"
        >
          <StartupEcosystemMegaHub
            exercises={combinedExercises}
            currentSequenceSteps={activeSteps}
            onApplyComposedExercises={(picked, summaryTitle) => {
              ensureWorldExercisesInStore(picked);
              const nextSteps: SequenceStep[] = picked.map((ex, idx) => ({
                stepId: `composed-${Date.now()}-${idx}`,
                order: idx + 1,
                exerciseId: ex.id,
                blockCategory: ex.blockCategory,
                durationMin: ex.defaultDurationMin || 5,
                selectedLayer: 'standard',
              }));
              usePilatesStore.setState({
                activeTitle: summaryTitle,
                activeSteps: nextSteps,
                saveFeedback: `${summaryTitle}를 현재 수업 보드에 담았습니다.`,
              });
            }}
            onApplyMinimizedSpringSteps={(reordered) => {
              registerMissing(reordered);
              usePilatesStore.setState({
                activeSteps: reordered,
                saveFeedback: '웜업과 마무리를 유지하고 스프링 교체 횟수를 줄였습니다.',
              });
            }}
          />
        </LightDismissDialog>
      )}

      {openModal === 'realtime-ai-coach' && (
        <LightDismissDialog
          open
          onClose={() => setOpenModal(null)}
          title="실시간 AI 동작 · 호흡 · 템포 코치"
          subtitle="온디바이스 자세 정렬 관찰, 편심성 복귀 속도 체크, 자동 횟수 카운트, 한국어 음성 큐를 한 화면에서 지원합니다"
          maxWidth="1040px"
        >
          <RealTimeAiCoachStudio
            initialExercise={focusExercise}
            audienceMode="instructor"
          />
        </LightDismissDialog>
      )}

      {openModal === 'strategy-intel' && (
        <LightDismissDialog
          open
          onClose={() => setOpenModal(null)}
          title="시퀀스 생체역학 통계 · 5각도 리믹스 · 5인 전문 자문단"
          subtitle="6대 근육 비중, 편측 좌우 자동 대칭, 타임스탬프 자막(.srt) 내보내기, 5인 자문단 검증을 한곳에서 실행합니다"
          maxWidth="960px"
        >
          <StudioStrategyAndAnalyticsPanel />
        </LightDismissDialog>
      )}

      {openModal === 'smart-coach' && (
        <LightDismissDialog
          open
          onClose={() => setOpenModal(null)}
          title="수업 분석 × 스마트 다음 동작 추천 코치"
          className="pf-smart-tool-dialog"
        >
          <SmartClassPrepCoachPanel
            activeSteps={activeSteps}
            historyLogs={historyLogs}
            exercises={combinedExercises}
            activeApparatus={activeApparatus}
            activeLevel={activeLevel}
            targetGroupId={activeTargetGroupId}
            ownedEquipment={ownedEquipment}
            ownedProps={ownedProps}
          />
        </LightDismissDialog>
      )}

      {openModal === 'client-tuner' && (
        <LightDismissDialog
          open
          onClose={() => setOpenModal(null)}
          title="회원 체형·컨디션 원탭 시퀀스 튜너"
          className="pf-smart-tool-dialog"
        >
          <ClientGoalSequenceTunerPanel
            steps={activeSteps}
            exercises={combinedExercises}
          />
        </LightDismissDialog>
      )}

      {openModal === 'daily-briefing' && (
        <LightDismissDialog
          open
          onClose={() => setOpenModal(null)}
          title="출근길 당일 수업 1분 연속 오디오 브리핑"
          className="pf-smart-tool-dialog"
        >
          <DailyCommuteBriefingPanel />
        </LightDismissDialog>
      )}

      {openModal === 'feedback-card' && (
        <MemberFeedbackCardModal
          open
          onClose={() => setOpenModal(null)}
          sequenceTitle={activeTitle || '오늘의 필라테스 수업'}
          steps={activeSteps}
          exercises={combinedExercises}
          exercisesById={exercisesById}
          apparatus={activeApparatus}
        />
      )}

      {openModal === 'autopilot' && (
        <SequenceAutoPilotDrawer
          open
          onClose={() => setOpenModal(null)}
          steps={activeSteps}
          exercises={combinedExercises}
          historyLogs={historyLogs}
          classGroups={classGroups}
          activeTitle={activeTitle}
          activeTargetGroupId={activeTargetGroupId}
          activeTargetMinutes={activeTargetMinutes}
          activeLevel={activeLevel}
          activeApparatus={activeApparatus}
          onApplySteps={(payload) => {
            registerMissing(payload.steps);
            usePilatesStore.setState({
              activeSteps: payload.steps,
              ...(payload.title ? { activeTitle: payload.title } : {}),
              ...(payload.subtitle ? { activeSubtitle: payload.subtitle } : {}),
              ...(payload.targetMinutes ? { activeTargetMinutes: payload.targetMinutes } : {}),
              ...(payload.level ? { activeLevel: payload.level } : {}),
              ...(payload.apparatus ? { activeApparatus: payload.apparatus } : {}),
              ...(payload.targetGroupId ? { activeTargetGroupId: payload.targetGroupId } : {}),
            });
          }}
        />
      )}

      {openModal === 'mastery' && (
        <LightDismissDialog
          open
          onClose={() => setOpenModal(null)}
          title="강사 동작 숙지 · 마스터 훈련소"
          className="pf-smart-tool-dialog"
        >
          <MovementMasteryStudioPanel
            exercises={combinedExercises}
            sequenceSteps={activeSteps}
            sequenceTitle={activeTitle || '오늘의 필라테스 수업'}
            initialExerciseId={focusExercise?.id}
          />
        </LightDismissDialog>
      )}

      {openModal === 'rehearsal' && (
        <SequenceAudioRehearsalModal
          open
          onClose={() => setOpenModal(null)}
          sequenceTitle={activeTitle || '수업 시퀀스'}
          steps={activeSteps}
          exercisesById={exercisesById}
        />
      )}

      {openModal === 'role-ops' && (
        <LightDismissDialog
          open
          onClose={() => setOpenModal(null)}
          title="프리랜서 · 1인 · 센터 운영 & 교보재 자동 배분"
          className="pf-smart-tool-dialog"
        >
          <StudioPropAllocatorPanel
            steps={activeSteps}
            exercises={combinedExercises}
            historyLogs={historyLogs}
            activeTitle={activeTitle || '오늘의 필라테스 수업'}
            activeApparatus={activeApparatus}
            onApplyAdaptedSequence={(payload) => {
              registerMissing(payload.steps);
              usePilatesStore.setState({
                activeSteps: payload.steps,
                ...(payload.apparatus ? { activeApparatus: payload.apparatus } : {}),
                saveFeedback: payload.reasonKo,
              });
            }}
          />
        </LightDismissDialog>
      )}

      {openModal === 'lesson-mode' && (
        <LightDismissDialog
          open
          onClose={() => setOpenModal(null)}
          title="1:1 개인 · 6:1 그룹 레슨 맞춤 & 회원 요약 카드"
          className="pf-smart-tool-dialog"
        >
          <LessonModeSwitchPanel
            steps={activeSteps}
            exercises={combinedExercises}
            sequenceTitle={activeTitle || '오늘의 필라테스 수업'}
            brand={reformerBrand}
            onApplyPrivateLayers={(nextSteps) => {
              registerMissing(nextSteps);
              usePilatesStore.setState({ activeSteps: nextSteps });
            }}
            onReplaceStepExercise={(stepId, nextExerciseId) => {
              const store = usePilatesStore.getState();
              const found =
                ALL_INTERNALIZED_BY_ID.get(nextExerciseId) ??
                WORLD_PILATES_BY_ID.get(nextExerciseId);
              if (found) ensureWorldExercisesInStore([found]);
              const idx = store.activeSteps.findIndex((s) => s.stepId === stepId);
              if (idx >= 0) store.replaceStepExercise(idx, nextExerciseId);
            }}
            onOpenCameraGuide={() => setOpenModal('pose-mirror')}
          />
        </LightDismissDialog>
      )}

      {openModal === 'dual-nfc' && (
        <LightDismissDialog
          open
          onClose={() => setOpenModal(null)}
          title="폰 ↔ 큰 화면 듀얼 연동 & 기구 NFC · QR 태그"
          className="pf-smart-tool-dialog"
        >
          <DualScreenNfcPanel
            snapshot={dualSnapshot}
            activeApparatus={resolvedApparatus}
            activeSequenceId={activeSequenceId ?? undefined}
          />
        </LightDismissDialog>
      )}

      {openModal === 'voice-coach' && (
        <LightDismissDialog
          open
          onClose={() => setOpenModal(null)}
          title="온디바이스 강사 티칭 습관 AI 코치"
          className="pf-smart-tool-dialog"
        >
          <TeachingVoiceCoachPanel
            sequenceTitle={activeTitle || '오늘의 필라테스 수업'}
            currentExerciseNameKo={focusExercise?.nameKo}
          />
        </LightDismissDialog>
      )}

      {openModal === 'pose-mirror' && (
        <LightDismissDialog
          open
          onClose={() => setOpenModal(null)}
          title="AI 실시간 정렬 거울 & 좌우 균형 분석"
          className="pf-pose-camera-dialog"
        >
          <MobilePoseCameraGuide exercise={focusExercise} />
        </LightDismissDialog>
      )}
    </>
  );
};
