import React from 'react';
import { Clock3, Layers, Orbit, Play, Sparkles } from 'lucide-react';

export interface StudioQuickFlowBarProps {
  readonly sequenceTitle: string;
  readonly activeStepCount: number;
  readonly plannedMinutes: number;
  readonly targetMinutes: number;
  readonly springSwitchCount: number;
  readonly canStartLiveStage: boolean;
  readonly is3dRehearsalOpen?: boolean;
  readonly onToggle3dRehearsal?: () => void;
  readonly onAutoBalance50Min?: () => void;
  readonly onStartLiveStage: () => void;
}

export const StudioQuickFlowBar: React.FC<StudioQuickFlowBarProps> = ({
  sequenceTitle,
  activeStepCount,
  plannedMinutes,
  targetMinutes,
  springSwitchCount,
  canStartLiveStage,
  is3dRehearsalOpen = false,
  onToggle3dRehearsal,
  onAutoBalance50Min,
  onStartLiveStage,
}) => {
  const progressPct =
    targetMinutes > 0 ? Math.min(100, Math.round((plannedMinutes / targetMinutes) * 100)) : 0;
  const deltaMinutes = plannedMinutes - targetMinutes;
  const deltaLabel =
    deltaMinutes === 0
      ? '목표 시간 일치'
      : deltaMinutes > 0
        ? `+${deltaMinutes}분 초과`
        : `${Math.abs(deltaMinutes)}분 여유`;

  return (
    <section
      className="pf-atelier-card"
      data-testid="studio-quick-flow-bar"
      aria-label="수업 흐름 요약 및 즉시 티칭 바"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px 16px',
        padding: '14px 16px',
        marginBottom: '12px',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '200px' }}>
        <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#585248' }}>
          빠른 수업 준비 브리프
        </span>
        <strong style={{ fontSize: '1rem', fontWeight: 600, color: '#1C1B18' }}>
          {sequenceTitle || '50분 필라테스 정규 시퀀스'}
        </strong>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 10px',
            borderRadius: '8px',
            background: '#F1EEE6',
            color: '#1C1B18',
            fontSize: '0.8125rem',
            fontWeight: 500,
          }}
          data-testid="quick-flow-duration-pill"
        >
          <Clock3 size={14} strokeWidth={1.6} aria-hidden="true" />
          <span>
            {plannedMinutes}분 / {targetMinutes}분 ({progressPct}% · {deltaLabel})
          </span>
        </span>

        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 10px',
            borderRadius: '8px',
            background: '#F1EEE6',
            color: '#1C1B18',
            fontSize: '0.8125rem',
            fontWeight: 500,
          }}
          data-testid="quick-flow-step-spring-pill"
        >
          <Layers size={14} strokeWidth={1.6} aria-hidden="true" />
          <span>
            동작 {activeStepCount}개 · 스프링 전환 {springSwitchCount}회
          </span>
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        {onToggle3dRehearsal && (
          <button
            type="button"
            className={is3dRehearsalOpen ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
            data-testid="quick-flow-3d-rehearsal-btn"
            aria-pressed={is3dRehearsalOpen}
            disabled={activeStepCount === 0}
            onClick={onToggle3dRehearsal}
          >
            <Orbit size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>{is3dRehearsalOpen ? '3D 리허설 닫기' : '3D 시퀀스 리허설'}</span>
          </button>
        )}
        {onAutoBalance50Min && (
          <button
            type="button"
            className="pf-atelier-btn-secondary"
            data-testid="quick-flow-auto-fit-btn"
            onClick={onAutoBalance50Min}
          >
            <Sparkles size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>{targetMinutes}분 시간 맞춤</span>
          </button>
        )}
        <button
          type="button"
          className="pf-atelier-btn-primary"
          data-testid="quick-flow-start-stage-btn"
          disabled={!canStartLiveStage}
          onClick={onStartLiveStage}
        >
          <Play size={15} strokeWidth={1.7} aria-hidden="true" />
          <span>수업 진행 시작</span>
        </button>
      </div>
    </section>
  );
};
