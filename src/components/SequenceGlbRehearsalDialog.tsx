import React, { useMemo } from 'react';
import type { PilatesExercise, ReformerBrand, SequenceStep } from '../types/pilates';
import type { ApparatusDynamicAsset } from '../utils/apparatusDynamicGlbLoader';
import type { RehearsalSpeechBridge } from '../utils/sequenceGlbRehearsalEngine';
import type { MinimalThreeRuntime } from './AtelierGlbApparatusViewport';
import { LightDismissDialog } from './LightDismissDialog';
import { SequenceGlbRehearsalStudio } from './SequenceGlbRehearsalStudio';

export interface SequenceGlbRehearsalDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly sequenceTitle: string;
  readonly sequenceSubtitle?: string;
  readonly steps: readonly SequenceStep[];
  readonly exercises: readonly PilatesExercise[];
  readonly reformerBrand: ReformerBrand;
  readonly targetMinutes: number;
  readonly defaultVoiceEnabled?: boolean;
  readonly defaultUltraQualityBoost?: boolean;
  readonly customGlbAsset?: ApparatusDynamicAsset | null;
  readonly threeRuntime?: MinimalThreeRuntime | null;
  readonly speechBridge?: RehearsalSpeechBridge | null;
  readonly onOpenCopyInWorkbench?: () => void;
  readonly onStartLiveStage?: () => void;
  readonly dataTestId?: string;
}

export const SequenceGlbRehearsalDialog: React.FC<SequenceGlbRehearsalDialogProps> = ({
  open,
  onClose,
  sequenceTitle,
  sequenceSubtitle,
  steps,
  exercises,
  reformerBrand,
  targetMinutes,
  defaultVoiceEnabled = true,
  defaultUltraQualityBoost = false,
  customGlbAsset,
  threeRuntime,
  speechBridge,
  onOpenCopyInWorkbench,
  onStartLiveStage,
  dataTestId = 'binder-sequence-glb-rehearsal',
}) => {
  const exercisesById = useMemo(
    () => new Map(exercises.map((exercise) => [exercise.id, exercise])),
    [exercises],
  );

  if (!open) return null;

  return (
    <LightDismissDialog
      open={open}
      onClose={onClose}
      title="50분 시퀀스 3D 연속 리허설 · TTS 브리핑"
      subtitle={
        sequenceSubtitle
          ? `${sequenceTitle} · ${sequenceSubtitle} (현재 작업대 초안은 변경되지 않습니다)`
          : `${sequenceTitle} · 작업대로 복사하지 않고 기구 전환과 호흡 큐를 바로 미리 재생합니다`
      }
      maxWidth="1040px"
    >
      <div data-testid={`${dataTestId}-dialog`}>
        <SequenceGlbRehearsalStudio
          sequenceTitle={sequenceTitle}
          steps={steps}
          exercisesById={exercisesById}
          reformerBrand={reformerBrand}
          targetMinutes={targetMinutes}
          defaultVoiceEnabled={defaultVoiceEnabled}
          defaultUltraQualityBoost={defaultUltraQualityBoost}
          customGlbAsset={customGlbAsset}
          threeRuntime={threeRuntime}
          speechBridge={speechBridge}
          onOpenCopyInWorkbench={onOpenCopyInWorkbench}
          onStartLiveStage={onStartLiveStage}
          onClose={onClose}
          dataTestId={dataTestId}
        />
      </div>
    </LightDismissDialog>
  );
};
