import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Box,
  Maximize2,
  Minimize2,
  PictureInPicture2,
  Pin,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { APPARATUS_LABELS } from '../data/pilatesCatalog';
import type { PilatesExercise, ReformerBrand, SequenceStep } from '../types/pilates';
import { demonstrationFor } from '../features/exerciseTheory/demonstration';
import type { ApparatusDynamicAsset } from '../utils/apparatusDynamicGlbLoader';
import { buildViewportMeshPrefetchPayload } from '../utils/atelierGlbViewportGeometry';
import { prefetchSimdTessellatedMeshOffThread } from '../utils/atelierWorkerClient';
import { formatBrandSpringEquivalent } from '../utils/brandSpringConverter';
import { computeSpringTransitionDelta } from '../utils/liveStageSensoryCueEngine';
import { isRestStep } from '../utils/sequenceEngine';
import {
  AtelierGlbApparatusViewport,
  type MinimalThreeRuntime,
} from './AtelierGlbApparatusViewport';

export interface LiveStagePrefetchStepTarget {
  readonly step: SequenceStep;
  readonly exercise: PilatesExercise;
}

export interface LiveStageGlbMotionPipProps {
  readonly currentStep: SequenceStep;
  readonly currentExercise?: PilatesExercise;
  readonly currentIsRest: boolean;
  readonly nextStep?: SequenceStep;
  readonly nextExercise?: PilatesExercise;
  readonly upcomingTargets?: readonly LiveStagePrefetchStepTarget[];
  readonly defaultUltraQualityBoost?: boolean;
  readonly stepIndex: number;
  readonly totalSteps: number;
  readonly stageRunning: boolean;
  readonly stagePhaseKo: string;
  readonly reformerBrand: ReformerBrand;
  readonly customGlbAsset?: ApparatusDynamicAsset | null;
  readonly threeRuntime?: MinimalThreeRuntime | null;
  readonly onClose?: () => void;
  readonly dataTestId?: string;
}

export const LiveStageGlbMotionPip: React.FC<LiveStageGlbMotionPipProps> = ({
  currentStep,
  currentExercise,
  currentIsRest,
  nextStep,
  nextExercise,
  upcomingTargets,
  defaultUltraQualityBoost = false,
  stepIndex,
  totalSteps,
  stageRunning,
  stagePhaseKo,
  reformerBrand,
  customGlbAsset,
  threeRuntime,
  onClose,
  dataTestId = 'live-stage-glb-pip',
}) => {
  const [isFloatingCorner, setIsFloatingCorner] = useState<boolean>(false);
  const [isFullControlsOpen, setIsFullControlsOpen] = useState<boolean>(false);
  const [syncWithStageClock, setSyncWithStageClock] = useState<boolean>(false);
  const [ultraQualityBoost, setUltraQualityBoost] = useState<boolean>(defaultUltraQualityBoost);

  const previewingNextDuringRest = Boolean(
    currentIsRest && nextStep && !isRestStep(nextStep) && nextExercise,
  );

  const selectedExercise: PilatesExercise | null = previewingNextDuringRest
    ? (nextExercise ?? null)
    : currentIsRest
      ? null
      : (currentExercise ?? null);
  const activeTargetExercise = selectedExercise && demonstrationFor(selectedExercise);
  const basic = activeTargetExercise !== selectedExercise;

  const activeSpringOverride: string | undefined = basic ? undefined : previewingNextDuringRest
    ? nextStep?.customSpringOverride
    : currentIsRest
      ? undefined
      : currentStep.customSpringOverride;

  const resolvedPrefetchTargets = useMemo<readonly LiveStagePrefetchStepTarget[]>(() => {
    const out: LiveStagePrefetchStepTarget[] = [];
    const seen = new Set<string>();
    const activePreviewStepId = previewingNextDuringRest ? nextStep?.stepId : currentStep.stepId;

    if (upcomingTargets && upcomingTargets.length > 0) {
      for (const item of upcomingTargets) {
        if (isRestStep(item.step)) continue;
        if (item.step.stepId === activePreviewStepId && upcomingTargets.length > 1) continue;
        if (!seen.has(item.step.stepId)) {
          seen.add(item.step.stepId);
          out.push(item);
        }
        if (out.length >= 2) break;
      }
    }

    if (out.length === 0 && nextStep && !isRestStep(nextStep) && nextExercise) {
      out.push({ step: nextStep, exercise: nextExercise });
    }
    return out;
  }, [currentStep.stepId, nextExercise, nextStep, previewingNextDuringRest, upcomingTargets]);

  useEffect(() => {
    if (resolvedPrefetchTargets.length === 0) return;
    for (const target of resolvedPrefetchTargets) {
      const exercise = demonstrationFor(target.exercise);
      const payload = buildViewportMeshPrefetchPayload({
        exercise,
        springOverride: exercise === target.exercise ? target.step.customSpringOverride : undefined,
        customGlbAsset,
        autoPlay: true,
      });
      if (payload.quadCount > 0) {
        void prefetchSimdTessellatedMeshOffThread({
          cacheKey: payload.cacheKey,
          packedQuadsIn: payload.packedQuadsIn,
          quadMatIn: payload.quadMatIn,
          quadCount: payload.quadCount,
          curvatureStrength: 0.76,
          aoIntensity: 0.52,
        });
      }
    }
  }, [customGlbAsset, resolvedPrefetchTargets]);

  const rawSpringDisplay = useMemo(() => {
    const raw = (activeSpringOverride || activeTargetExercise?.springs || '').trim();
    if (!raw || raw === 'Bodyweight') return '맨몸';
    return raw;
  }, [activeSpringOverride, activeTargetExercise]);

  const brandConvertedLabelKo = useMemo(() => {
    if (!activeTargetExercise) return null;
    const raw = (activeSpringOverride || activeTargetExercise.springs || '').trim();
    if (!raw) return null;
    const converted = formatBrandSpringEquivalent(
      raw,
      reformerBrand,
      activeTargetExercise.apparatus,
    );
    if (converted.isNonSpringApparatus) return null;
    return `${converted.brandShortLabelKo}: ${converted.equivalentLabelKo}`;
  }, [activeSpringOverride, activeTargetExercise, reformerBrand]);

  const nextTransitionBadgeKo = useMemo(() => {
    if (currentIsRest || !nextStep || isRestStep(nextStep) || !nextExercise || !currentExercise) {
      return null;
    }
    const delta = computeSpringTransitionDelta(
      (currentStep.customSpringOverride || currentExercise.springs || '').trim(),
      (nextStep.customSpringOverride || nextExercise.springs || '').trim(),
      currentExercise.apparatus,
      nextExercise.apparatus,
    );
    const apparatusChanged = currentExercise.apparatus !== nextExercise.apparatus;
    if (!apparatusChanged && !delta.changed && stagePhaseKo !== '다음 동작 전환') {
      return null;
    }
    const apparatusPrefix = apparatusChanged
      ? `${APPARATUS_LABELS[currentExercise.apparatus].short} → ${APPARATUS_LABELS[nextExercise.apparatus].short} · `
      : '';
    return `다음: ${nextExercise.nameKo} (${apparatusPrefix}${delta.summaryKo})`;
  }, [currentExercise, currentIsRest, currentStep, nextExercise, nextStep, stagePhaseKo]);

  const effectiveExternalAutoPlay: boolean | undefined = syncWithStageClock
    ? stageRunning
    : undefined;

  return (
    <aside
      className="pf-atelier-card"
      data-testid={dataTestId}
      data-layout-mode={isFloatingCorner ? 'floating' : 'docked'}
      data-rest-preview={
        previewingNextDuringRest ? 'next-step' : currentIsRest ? 'rest-mat' : 'active-step'
      }
      data-step-index={stepIndex}
      data-quality-tier={ultraQualityBoost ? 'ultra-simd-pbr' : 'standard'}
      data-worker-prefetched-steps={String(resolvedPrefetchTargets.length)}
      aria-label="실시간 수업 진행 3D 기구 GLB 모션 PIP 뷰어"
      style={
        isFloatingCorner
          ? {
              position: 'fixed',
              right: '18px',
              bottom: '84px',
              width: 'min(420px, calc(100vw - 28px))',
              zIndex: 48,
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: '14px',
              background: 'rgba(250, 248, 243, 0.98)',
              border: '1.5px solid rgba(30, 70, 54, 0.34)',
              boxShadow: '0 14px 36px rgba(24, 30, 26, 0.22)',
            }
          : {
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              padding: '10px 12px',
              margin: '10px 0',
              borderRadius: '14px',
              background: '#FAF8F3',
              border: '1.5px solid rgba(30, 70, 54, 0.24)',
            }
      }
    >
      {/* Compact PIP Top Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '6px 10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
          <PictureInPicture2 size={15} strokeWidth={1.7} aria-hidden="true" color="#1E4636" />
          <span
            data-testid={`${dataTestId}-step-badge`}
            style={{
              padding: '2px 7px',
              borderRadius: '6px',
              background: '#1E4636',
              color: '#F8F6F0',
              fontSize: '0.75rem',
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {String(stepIndex + 1).padStart(2, '0')} / {String(totalSteps).padStart(2, '0')}
            {stagePhaseKo ? ` · ${stagePhaseKo}` : ''}
          </span>

          <strong
            data-testid={`${dataTestId}-title`}
            style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1C1B18' }}
          >
            {basic ? `기본 동작 · ${activeTargetExercise?.nameKo}` : previewingNextDuringRest
              ? `휴식 중 다음 세팅 · ${nextExercise?.nameKo}`
              : currentIsRest
                ? '중간 휴식 · 매트 호흡 정렬'
                : (currentExercise?.nameKo ?? '현재 동작')}
          </strong>

          {activeTargetExercise && (
            <span
              data-testid={`${dataTestId}-setup-pill`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '2px 8px',
                borderRadius: '6px',
                background: '#EEF3ED',
                color: '#1E4636',
                fontSize: '0.75rem',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <Box size={11} strokeWidth={1.7} aria-hidden="true" />
              <span>
                {APPARATUS_LABELS[activeTargetExercise.apparatus].short} · {rawSpringDisplay}
                {brandConvertedLabelKo ? ` (${brandConvertedLabelKo})` : ''}
              </span>
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
          <button
            type="button"
            className={ultraQualityBoost ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
            data-testid={`${dataTestId}-ultra-boost-toggle`}
            aria-pressed={ultraQualityBoost}
            title="백그라운드 워커 4x 곡면 메시 프리페치 및 WebGPU 제로카피 PBR 부스트를 전환합니다"
            style={{ minHeight: '30px', padding: '3px 8px', fontSize: '0.75rem' }}
            onClick={() => setUltraQualityBoost((v) => !v)}
          >
            <Sparkles size={12} strokeWidth={1.7} aria-hidden="true" />
            <span>{ultraQualityBoost ? '4x PBR 켜짐' : '4x PBR 부스트'}</span>
          </button>

          <button
            type="button"
            className={syncWithStageClock ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
            data-testid={`${dataTestId}-timer-sync-toggle`}
            aria-pressed={syncWithStageClock}
            title="수업 타이머 재생·정지 상태와 3D 모션 재생을 연동합니다"
            style={{ minHeight: '30px', padding: '3px 8px', fontSize: '0.75rem' }}
            onClick={() => setSyncWithStageClock((v) => !v)}
          >
            <RefreshCw size={12} strokeWidth={1.6} aria-hidden="true" />
            <span>{syncWithStageClock ? '타이머 연동 중' : '상시 모션'}</span>
          </button>

          <button
            type="button"
            className={isFloatingCorner ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
            data-testid={`${dataTestId}-float-toggle`}
            aria-pressed={isFloatingCorner}
            style={{ minHeight: '30px', padding: '3px 8px', fontSize: '0.75rem' }}
            onClick={() => setIsFloatingCorner((v) => !v)}
          >
            <Pin size={12} strokeWidth={1.6} aria-hidden="true" />
            <span>{isFloatingCorner ? '인라인 고정' : '플로팅 PIP'}</span>
          </button>

          <button
            type="button"
            className="pf-atelier-btn-secondary"
            data-testid={`${dataTestId}-expand-toggle`}
            aria-pressed={isFullControlsOpen}
            aria-label={isFullControlsOpen ? '컴팩트 PIP 모드로 접기' : '3D 세부 제어 펼치기'}
            style={{ minHeight: '30px', padding: '3px 8px', fontSize: '0.75rem' }}
            onClick={() => setIsFullControlsOpen((v) => !v)}
          >
            {isFullControlsOpen ? (
              <Minimize2 size={12} strokeWidth={1.7} aria-hidden="true" />
            ) : (
              <Maximize2 size={12} strokeWidth={1.7} aria-hidden="true" />
            )}
            <span>{isFullControlsOpen ? '간소화' : '세부 제어'}</span>
          </button>

          {onClose && (
            <button
              type="button"
              className="pf-atelier-btn-secondary"
              data-testid={`${dataTestId}-close-btn`}
              aria-label="3D 기구 PIP 닫기"
              style={{ minHeight: '30px', padding: '3px 7px', fontSize: '0.75rem' }}
              onClick={onClose}
            >
              <X size={13} strokeWidth={1.7} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Upcoming Apparatus / Spring Transition Callout */}
      {nextTransitionBadgeKo && (
        <div
          data-testid={`${dataTestId}-next-transition-pill`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 9px',
            borderRadius: '8px',
            background: stagePhaseKo === '다음 동작 전환' ? '#FAEAE5' : '#F4EFE4',
            color: stagePhaseKo === '다음 동작 전환' ? '#9C4A32' : '#5B4631',
            fontSize: '0.75rem',
            fontWeight: 600,
          }}
        >
          <ArrowLeftRight size={12} strokeWidth={1.7} aria-hidden="true" />
          <span>{nextTransitionBadgeKo}</span>
        </div>
      )}

      {/* Synchronized Compact 3D GLB Motion Viewport */}
      <AtelierGlbApparatusViewport
        exercise={activeTargetExercise}
        initialApparatus={currentIsRest && !previewingNextDuringRest ? 'mat' : undefined}
        springOverride={activeSpringOverride}
        defaultAutoPlay
        externalAutoPlay={effectiveExternalAutoPlay}
        ultraQualityBoost={ultraQualityBoost}
        onUltraQualityBoostChange={setUltraQualityBoost}
        pipMode={!isFullControlsOpen}
        compact
        customGlbAsset={customGlbAsset}
        threeRuntime={threeRuntime}
        dataTestId={`${dataTestId}-viewport`}
      />
    </aside>
  );
};
