import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock3,
  Copy,
  LockKeyhole,
  RefreshCw,
  Shuffle,
  SlidersHorizontal,
  Trash2,
  UnlockKeyhole,
} from 'lucide-react';
import type { LayerMode, PilatesExercise, SequenceStep } from '../types/pilates';
import { LightDismissDialog } from './LightDismissDialog';

const SHEET_LAYER_OPTIONS: ReadonlyArray<{ readonly id: LayerMode; readonly label: string }> = [
  { id: 'easy', label: '완화' },
  { id: 'standard', label: '기본' },
  { id: 'hard', label: '심화' },
];

export interface StepQuickActionSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly step: SequenceStep | null;
  readonly exercise: PilatesExercise | null;
  readonly index: number;
  readonly total: number;
  readonly title: string;
  readonly apparatusLabel?: string;
  readonly springLabel?: string;
  readonly durationLabel: string;
  readonly isRest: boolean;
  readonly canMoveUp: boolean;
  readonly canMoveDown: boolean;
  readonly needsReplacement: boolean;
  readonly onChangeLayer: (layer: LayerMode) => void;
  readonly onAdjustDuration: (deltaMinutes: number) => void;
  readonly onOpenDetailEdit: () => void;
  readonly onMoveUp: () => void;
  readonly onMoveDown: () => void;
  readonly onRemix: () => void;
  readonly onDuplicate: () => void;
  readonly onToggleLock: () => void;
  readonly onReplace: () => void;
  readonly onDelete: () => void;
}

export const StepQuickActionSheet: React.FC<StepQuickActionSheetProps> = ({
  open,
  onClose,
  step,
  exercise,
  index,
  title,
  apparatusLabel,
  springLabel,
  durationLabel,
  isRest,
  canMoveUp,
  canMoveDown,
  needsReplacement,
  onChangeLayer,
  onAdjustDuration,
  onOpenDetailEdit,
  onMoveUp,
  onMoveDown,
  onRemix,
  onDuplicate,
  onToggleLock,
  onReplace,
  onDelete,
}) => {
  if (!step) return null;

  const activeLayer: LayerMode = step.selectedLayer ?? 'standard';
  const subtitleParts = [
    `${index + 1}번 동작`,
    apparatusLabel,
    springLabel,
    durationLabel,
    step.locked ? '잠김' : null,
  ].filter(Boolean);

  return (
    <LightDismissDialog
      open={open}
      onClose={onClose}
      variant="sheet"
      maxWidth="500px"
      title={title}
      subtitle={subtitleParts.join(' · ')}
    >
      <div className="pf-step-sheet" data-testid="step-quick-action-sheet">
        {needsReplacement && !step.locked && (
          <button
            type="button"
            className="pf-step-sheet__replace-banner"
            data-testid="step-sheet-replace-btn"
            onClick={() => {
              onClose();
              onReplace();
            }}
          >
            <RefreshCw size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>현재 장소·기구와 다름 · 대체 동작 고르기</span>
          </button>
        )}

        {exercise && !isRest && (
          <section className="pf-step-sheet__section" aria-label="난이도 단계">
            <span className="pf-step-sheet__label">난이도 단계</span>
            <div className="pf-step-sheet__segments" role="group" aria-label={`${title} 단계 선택`}>
              {SHEET_LAYER_OPTIONS.map((opt) => {
                const active = activeLayer === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`pf-step-sheet__seg-btn ${active ? 'is-active' : ''}`}
                    data-testid={`step-sheet-layer-${opt.id}`}
                    aria-pressed={active}
                    disabled={step.locked}
                    onClick={() => onChangeLayer(opt.id)}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="pf-step-sheet__section" aria-label="진행 시간 조절">
          <span className="pf-step-sheet__label">진행 시간 · {durationLabel}</span>
          <div className="pf-step-sheet__duration-row">
            <button
              type="button"
              className="pf-step-sheet__time-btn"
              data-testid="step-sheet-minus-1m"
              disabled={step.locked || step.durationMin <= 1}
              onClick={() => onAdjustDuration(-1)}
            >
              -1분
            </button>
            <button
              type="button"
              className="pf-step-sheet__time-btn"
              data-testid="step-sheet-minus-30s"
              disabled={step.locked || step.durationMin <= 1}
              onClick={() => onAdjustDuration(-0.5)}
            >
              -30초
            </button>
            <button
              type="button"
              className="pf-step-sheet__time-btn is-primary-detail"
              data-testid="step-sheet-detail-btn"
              disabled={step.locked}
              onClick={() => {
                onClose();
                onOpenDetailEdit();
              }}
            >
              <SlidersHorizontal size={14} strokeWidth={1.6} aria-hidden="true" />
              <span>상세</span>
            </button>
            <button
              type="button"
              className="pf-step-sheet__time-btn"
              data-testid="step-sheet-plus-30s"
              disabled={step.locked || step.durationMin >= 20}
              onClick={() => onAdjustDuration(0.5)}
            >
              +30초
            </button>
            <button
              type="button"
              className="pf-step-sheet__time-btn"
              data-testid="step-sheet-plus-1m"
              disabled={step.locked || step.durationMin >= 20}
              onClick={() => onAdjustDuration(1)}
            >
              +1분
            </button>
          </div>
        </section>

        <section className="pf-step-sheet__section" aria-label="순서 및 동작 관리">
          <span className="pf-step-sheet__label">순서 · 동작 편집</span>
          <div className="pf-step-sheet__grid">
            <button
              type="button"
              className="pf-step-sheet__action-btn"
              data-testid="step-sheet-move-up-btn"
              disabled={!canMoveUp}
              onClick={onMoveUp}
            >
              <ArrowUp size={16} strokeWidth={1.6} aria-hidden="true" />
              <span>위로 이동</span>
            </button>
            <button
              type="button"
              className="pf-step-sheet__action-btn"
              data-testid="step-sheet-move-down-btn"
              disabled={!canMoveDown}
              onClick={onMoveDown}
            >
              <ArrowDown size={16} strokeWidth={1.6} aria-hidden="true" />
              <span>아래로 이동</span>
            </button>
            {exercise && !isRest ? (
              <button
                type="button"
                className="pf-step-sheet__action-btn"
                data-testid="step-sheet-remix-btn"
                onClick={() => {
                  onClose();
                  onRemix();
                }}
              >
                <Shuffle size={15} strokeWidth={1.6} aria-hidden="true" />
                <span>10초 변형</span>
              </button>
            ) : (
              <button
                type="button"
                className="pf-step-sheet__action-btn"
                disabled
              >
                <Clock3 size={15} strokeWidth={1.6} aria-hidden="true" />
                <span>휴식 구간</span>
              </button>
            )}
            <button
              type="button"
              className="pf-step-sheet__action-btn"
              data-testid="step-sheet-duplicate-btn"
              onClick={() => {
                onDuplicate();
                onClose();
              }}
            >
              <Copy size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>동작 복제</span>
            </button>
            <button
              type="button"
              className="pf-step-sheet__action-btn"
              data-testid="step-sheet-lock-btn"
              onClick={onToggleLock}
            >
              {step.locked ? (
                <UnlockKeyhole size={15} strokeWidth={1.6} aria-hidden="true" />
              ) : (
                <LockKeyhole size={15} strokeWidth={1.6} aria-hidden="true" />
              )}
              <span>{step.locked ? '잠금 해제' : '순서 잠금'}</span>
            </button>
            <button
              type="button"
              className="pf-step-sheet__action-btn is-danger"
              data-testid="step-sheet-delete-btn"
              disabled={step.locked}
              onClick={() => {
                onDelete();
                onClose();
              }}
            >
              <Trash2 size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>동작 삭제</span>
            </button>
          </div>
        </section>
      </div>
    </LightDismissDialog>
  );
};
