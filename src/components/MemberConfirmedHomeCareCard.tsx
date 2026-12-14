import React, { useMemo, useState } from 'react';
import { Activity, Check, Copy } from 'lucide-react';
import type { PilatesExercise } from '../types/pilates';
import type { MemberBookableSlot } from '../utils/memberBookingBridge';
import {
  buildMemberPostClassRecap,
  formatMemberPostClassRecapCopyTextKo,
  type MemberCoreBalance5MinMatPoint,
} from '../utils/memberHomeCareRecap';

export interface MemberConfirmedHomeCareCardProps {
  readonly slotId: string;
  readonly slot: Pick<MemberBookableSlot, 'title' | 'apparatus' | 'focusTagsKo'> &
    Partial<Pick<MemberBookableSlot, 'memberChainBalance' | 'date'>>;
  readonly slotTitleOverrideKo?: string;
  readonly slotDateOverrideKo?: string;
  readonly exercises: readonly PilatesExercise[];
  readonly isCompleted: boolean;
  readonly testIdPrefix?: 'member-homecare' | 'member-slot-homecare';
  readonly onToggleComplete: (slotId: string, slotTitleKo: string) => void;
  readonly onOpenAiCoach: (point: MemberCoreBalance5MinMatPoint) => void;
  readonly onNotify?: (messageKo: string) => void;
}

export const MemberConfirmedHomeCareCard: React.FC<MemberConfirmedHomeCareCardProps> = ({
  slotId,
  slot,
  slotTitleOverrideKo,
  slotDateOverrideKo,
  exercises,
  isCompleted,
  testIdPrefix = 'member-homecare',
  onToggleComplete,
  onOpenAiCoach,
  onNotify,
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [copyFallbackText, setCopyFallbackText] = useState<string | null>(null);

  const recap = useMemo(
    () => buildMemberPostClassRecap(slot, { exercises }),
    [slot, exercises],
  );
  const pt = recap.coreBalance5MinPoint;
  const resolvedTitleKo = slotTitleOverrideKo ?? slot.title;
  const resolvedDateKo = slotDateOverrideKo ?? slot.date;

  const handleCopy5MinNote = async () => {
    const copyText = formatMemberPostClassRecapCopyTextKo({
      slotTitleKo: resolvedTitleKo,
      slotDateKo: resolvedDateKo,
      recap,
    });

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(copyText);
        setCopied(true);
        setCopyFallbackText(null);
        onNotify?.(`'${resolvedTitleKo}' 5분 매트 복습 노트를 복사했습니다.`);
        return;
      } catch {
        // Fall through to inline copy preview when clipboard permission is blocked
      }
    }

    setCopied(false);
    setCopyFallbackText(copyText);
    onNotify?.(
      `'${resolvedTitleKo}' 5분 매트 복습 노트를 아래 미리보기 상자에 열었습니다. 길게 눌러 복사해 보세요.`,
    );
  };

  const isBalanced = pt.focusKind === 'balanced';

  return (
    <details
      className="pf-member-homecare-card"
      data-testid={`${testIdPrefix}-recap-${slotId}`}
    >
      <summary
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          minHeight: '44px',
          cursor: 'pointer',
          fontWeight: 600,
          fontSize: '0.84rem',
          wordBreak: 'keep-all',
        }}
      >
        <span>
          {recap.headlineKo} ({recap.workedFocusKo})
        </span>
        <span
          data-testid={`${testIdPrefix}-summary-pill-${slotId}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '3px 8px',
            borderRadius: '6px',
            fontSize: '0.75rem',
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            background: isCompleted ? '#EEF3ED' : isBalanced ? '#F2EFE7' : '#FAF4EF',
            color: isCompleted || isBalanced ? '#1E4636' : '#9C4A32',
            border:
              isCompleted || isBalanced
                ? '1px solid rgba(30, 70, 54, 0.2)'
                : '1px solid rgba(156, 74, 50, 0.22)',
          }}
        >
          {isCompleted ? `✓ 5분 복습 완료 · ${pt.anteriorPct}:${pt.posteriorPct}` : pt.shortSummaryPillKo}
        </span>
      </summary>

      <p
        style={{
          margin: '4px 0',
          fontSize: '0.78rem',
          color: '#4c5f55',
          wordBreak: 'keep-all',
        }}
      >
        {recap.hydrationAndRecoveryNoteKo}
      </p>

      <div
        data-testid={`${testIdPrefix}-core-balance-5min-${slotId}`}
        data-chain-focus={pt.focusKind}
        data-anterior-pct={String(pt.anteriorPct)}
        data-posterior-pct={String(pt.posteriorPct)}
        style={{
          margin: '6px 0 8px',
          padding: '10px 12px',
          borderRadius: '10px',
          background: isBalanced ? '#EEF3ED' : '#FAF4EF',
          border: isBalanced
            ? '1px solid rgba(30, 70, 54, 0.2)'
            : '1px solid rgba(156, 74, 50, 0.24)',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          fontVariantNumeric: 'tabular-nums',
          wordBreak: 'keep-all',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px',
          }}
        >
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: isBalanced ? '#1E4636' : '#9C4A32',
            }}
          >
            {pt.badgeKo}
          </span>
          <small
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: '#1E4636',
            }}
          >
            {pt.durationKo}
          </small>
        </div>

        <div
          aria-hidden="true"
          style={{
            display: 'flex',
            width: '100%',
            height: '6px',
            borderRadius: '4px',
            overflow: 'hidden',
            background: '#E8E3D9',
          }}
        >
          <span
            style={{
              width: `${pt.anteriorPct}%`,
              background: '#9C4A32',
            }}
          />
          <span
            style={{
              width: `${pt.posteriorPct}%`,
              background: '#1E4636',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px',
            fontSize: '0.75rem',
            color: '#4F4940',
          }}
        >
          <span>
            앞쪽 속코어 {pt.anteriorPct}% · 뒤쪽 등·엉덩이 {pt.posteriorPct}%
          </span>
          <span style={{ fontWeight: 600, color: '#1E4636' }}>{pt.complementaryFocusKo}</span>
        </div>

        <strong style={{ fontSize: '0.82rem', color: '#1C1B18', fontWeight: 600 }}>
          {pt.routineTitleKo}
        </strong>
        <small style={{ fontSize: '0.76rem', color: '#4F4940', lineHeight: 1.45 }}>
          {pt.pointSummaryKo}
        </small>

        <ul
          style={{
            margin: '2px 0 0',
            paddingLeft: '16px',
            fontSize: '0.75rem',
            color: '#3F3A32',
            lineHeight: 1.45,
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
          }}
        >
          {pt.stepsKo.map((stepLine) => (
            <li key={stepLine}>{stepLine}</li>
          ))}
        </ul>

        <div
          data-testid={`${testIdPrefix}-matched-mat-${slotId}`}
          data-exercise-id={pt.matchedMatExerciseId}
          style={{
            marginTop: '2px',
            padding: '7px 10px',
            borderRadius: '8px',
            background: '#FAF8F3',
            border: '1px solid rgba(30, 70, 54, 0.16)',
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
          }}
        >
          <span style={{ fontSize: '0.76rem', fontWeight: 600, color: '#1E4636' }}>
            자동 연결 매트 동작 · {pt.matchedMatExerciseNameKo}
          </span>
          <small style={{ fontSize: '0.75rem', color: '#4F4940', lineHeight: 1.42 }}>
            호흡 포인트: {pt.matchedMatBreathCueKo}
          </small>
        </div>
      </div>

      <div className="pf-member-homecare-list">
        {recap.homeExercises.map((exItem) => (
          <div key={exItem.titleKo} className="pf-member-homecare-item">
            <strong>{exItem.titleKo}</strong>
            <small style={{ color: '#1f4435', fontWeight: 600, fontSize: '0.75rem' }}>
              {exItem.durationKo}
            </small>
            <span style={{ color: '#516359', fontSize: '0.76rem' }}>{exItem.cueKo}</span>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px',
          marginTop: '8px',
        }}
      >
        <button
          type="button"
          className="pf-member-chip"
          data-testid={`${testIdPrefix}-ai-coach-${slotId}`}
          onClick={() => onOpenAiCoach(pt)}
        >
          <Activity size={14} strokeWidth={1.6} aria-hidden="true" /> 실시간 AI 코치와 홈케어 복습하기
        </button>

        <button
          type="button"
          className="pf-member-chip"
          data-testid={`${testIdPrefix}-copy-5min-${slotId}`}
          onClick={() => {
            void handleCopy5MinNote();
          }}
        >
          <Copy size={14} strokeWidth={1.6} aria-hidden="true" />{' '}
          {copied ? '✓ 5분 복습 노트 복사됨' : '5분 매트 복습 노트 복사'}
        </button>

        <button
          type="button"
          className="pf-member-chip"
          data-testid={`${testIdPrefix}-complete-5min-${slotId}`}
          aria-pressed={isCompleted}
          onClick={() => onToggleComplete(slotId, resolvedTitleKo)}
        >
          <Check size={14} strokeWidth={1.6} aria-hidden="true" />{' '}
          {isCompleted ? '✓ 5분 매트 복습 완료됨' : '5분 매트 복습 완료'}
        </button>
      </div>

      {copyFallbackText && (
        <textarea
          readOnly
          rows={5}
          data-testid={`${testIdPrefix}-copy-preview-${slotId}`}
          aria-label={`${resolvedTitleKo} 5분 매트 복습 노트 미리보기`}
          value={copyFallbackText}
          style={{
            marginTop: '8px',
            width: '100%',
            padding: '8px 10px',
            borderRadius: '8px',
            border: '1px solid rgba(30, 70, 54, 0.22)',
            background: '#FAF8F3',
            color: '#1C1B18',
            fontSize: '0.75rem',
            lineHeight: 1.45,
            resize: 'vertical',
          }}
        />
      )}
    </details>
  );
};
