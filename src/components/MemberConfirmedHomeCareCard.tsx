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
    Partial<
      Pick<
        MemberBookableSlot,
        'memberChainBalance' | 'date' | 'isSequenceLinked' | 'firstExerciseId'
      >
    >;
  readonly slotTitleOverrideKo?: string;
  readonly slotDateOverrideKo?: string;
  readonly exercises: readonly PilatesExercise[];
  readonly isCompleted: boolean;
  readonly testIdPrefix?: 'member-homecare' | 'member-slot-homecare';
  readonly onToggleComplete: (slotId: string, slotTitleKo: string) => void;
  readonly onOpenAiCoach: (point: MemberCoreBalance5MinMatPoint, showBalance: boolean) => void;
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

  const recap = useMemo(() => buildMemberPostClassRecap(slot, { exercises }), [slot, exercises]);
  const pt = recap.coreBalance5MinPoint;
  const resolvedTitleKo = slotTitleOverrideKo ?? slot.title;
  const resolvedDateKo = slotDateOverrideKo ?? slot.date;

  const hasRecordedBalance = !!recap.hasRecordedBalance;
  const matchedMat = exercises.find(
    (exercise) => exercise.id === pt.matchedMatExerciseId && exercise.apparatus === 'mat',
  );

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
        onNotify?.(`‘${resolvedTitleKo}’ 복습 내용을 복사했어요.`);
        return;
      } catch {
        // Fall through to inline copy preview when clipboard permission is blocked
      }
    }

    setCopied(false);
    setCopyFallbackText(copyText);
    onNotify?.(`‘${resolvedTitleKo}’ 복습 내용을 아래에서 선택해 복사하세요.`);
  };

  if (!matchedMat) return <p className="muted">복습할 매트 동작을 찾을 수 없어요.</p>;
  return (
    <details className="pf-member-homecare-card" data-testid={`${testIdPrefix}-recap-${slotId}`}>
      <summary>
        <span data-testid={`${testIdPrefix}-summary-pill-${slotId}`}>
          {isCompleted
            ? `✓ 5분 복습 완료${hasRecordedBalance ? ` · ${pt.anteriorPct}:${pt.posteriorPct}` : ''}`
            : pt.durationKo}
        </span>
      </summary>
      <section
        className="class-review"
        data-testid={`${testIdPrefix}-core-balance-5min-${slotId}`}
        data-chain-focus={hasRecordedBalance ? pt.focusKind : undefined}
        data-anterior-pct={hasRecordedBalance ? pt.anteriorPct : undefined}
        data-posterior-pct={hasRecordedBalance ? pt.posteriorPct : undefined}
      >
        {hasRecordedBalance ? (
          <>
            <span>수업 구성 · {pt.badgeKo}</span>
            <div className="class-member-balance" aria-hidden="true">
              <span style={{ width: `${pt.anteriorPct}%` }} />
            </div>
            <strong>{pt.routineTitleKo}</strong>
          </>
        ) : (
          <strong>매트에서 가볍게 복습하기</strong>
        )}
        <ol>
          {pt.stepsKo.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <div data-testid={`${testIdPrefix}-matched-mat-${slotId}`} data-exercise-id={matchedMat.id}>
          <strong>{pt.matchedMatExerciseNameKo}</strong>
          <p>{pt.matchedMatBreathCueKo}</p>
          <p>{pt.pointSummaryKo}</p>
        </div>
        <div className="class-review-actions">
          <button
            type="button"
            className="pf-member-chip"
            data-testid={`${testIdPrefix}-ai-coach-${slotId}`}
            onClick={() => onOpenAiCoach(pt, Boolean(hasRecordedBalance))}
          >
            <Activity size={16} aria-hidden="true" /> 자세 연습
          </button>
          <button
            type="button"
            className="pf-member-chip"
            data-testid={`${testIdPrefix}-copy-5min-${slotId}`}
            onClick={() => void handleCopy5MinNote()}
          >
            <Copy size={16} aria-hidden="true" /> {copied ? '복사했어요' : '내용 복사'}
          </button>
          <button
            type="button"
            className="pf-member-chip"
            data-testid={`${testIdPrefix}-complete-5min-${slotId}`}
            aria-pressed={isCompleted}
            onClick={() => onToggleComplete(slotId, resolvedTitleKo)}
          >
            <Check size={16} aria-hidden="true" /> {isCompleted ? '완료 취소' : '복습 완료'}
          </button>
        </div>
      </section>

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
      <details className="class-review-alternative">
        <summary>짧게 하려면 · {recap.headlineKo}</summary>
        {recap.homeExercises.map((exercise) => (
          <div key={exercise.titleKo}>
            <strong>
              {exercise.titleKo} · {exercise.durationKo}
            </strong>
            <p>{exercise.cueKo}</p>
          </div>
        ))}
        <p>{pt.pointSummaryKo}</p>
      </details>
    </details>
  );
};
