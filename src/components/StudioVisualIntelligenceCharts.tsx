import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ExerciseMotionArtwork } from './ExerciseMotionArtwork';
import type { VisualPhaseId } from '../data/movementVisualRigCatalog';
import {
  ANATOMY_VISUAL_ZONE_META,
  type AnatomyVisualZone,
} from '../data/worldPilatesRepertoire1000';
import type { PilatesExercise } from '../types/pilates';
import {
  formatPlanTime,
  type CompetitorSequenceTelemetry,
} from '../utils/competitorIntelligenceSuite';
import { getExerciseArtworkFrame } from '../utils/exerciseArtworkCache';
import '../styles/studio-visual-charts.css';

const SHORT_RADAR_AXIS_KO: Readonly<Record<AnatomyVisualZone, string>> = {
  core: '몸통',
  glutes: '엉덩이',
  spine: '등',
  shoulder: '어깨와 팔',
  lateral: '옆구리',
  hip: '고관절',
};

function buildSmoothSvgCurve(pts: readonly { readonly x: number; readonly y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
  let d = `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i]!;
    const p1 = pts[i + 1]!;
    const midX = ((p0.x + p1.x) * 0.5).toFixed(1);
    d += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export interface SequenceVisualDiagramsBoardProps {
  readonly telemetry: CompetitorSequenceTelemetry;
  readonly targetMinutes: number;
}

function clockLabel(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return String(minutes).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}

/** The cursor follows planned seconds, including breaks and unresolved entries. */
export function SequenceVisualDiagramsBoard({
  telemetry,
  targetMinutes,
}: SequenceVisualDiagramsBoardProps) {
  const [cursor, setCursor] = React.useState(0);
  const { timeline, totalSec, muscleDistribution } = telemetry;
  const position = Math.max(0, Math.min(cursor, totalSec - 1));
  const index = timeline.findIndex((entry) => entry.startSec + entry.durationSec > position);
  const slot = timeline[index];
  if (!slot)
    return (
      <p className="pf-plan-empty" data-testid="studio-visual-diagrams-board">
        동작을 담으면 순서와 시간을 볼 수 있어요.
      </p>
    );

  const movement = slot.movement;
  const zone = movement?.zone;
  const start = clockLabel(slot.startSec);
  const end = clockLabel(slot.startSec + slot.durationSec);
  const total = formatPlanTime(totalSec);
  const hasMovement = telemetry.totalActiveMinutes > 0;
  return (
    <div className="pf-plan-charts" data-testid="studio-visual-diagrams-board">
      <section
        className="pf-plan-timeline"
        data-testid="studio-energy-wave-diagram"
        aria-label="수업 시간표"
      >
        <header>
          <strong>{total}</strong>
          <span>
            목표 {formatPlanTime(Math.round(targetMinutes * 60))}
            {telemetry.restSec > 0 && ' · 휴식 ' + formatPlanTime(telemetry.restSec) + ' 포함'}
          </span>
        </header>
        <div className="pf-plan-track">
          <div className="pf-plan-track__segments" aria-hidden>
            {timeline.map((item, i) => (
              <span
                key={item.stepId}
                data-kind={item.kind}
                data-active={i === index}
                style={{ flexGrow: item.durationSec }}
              />
            ))}
          </div>
          <input
            type="range"
            aria-label="시간으로 동작 찾기"
            min={0}
            max={Math.max(1, totalSec - 1)}
            value={position}
            onChange={(event) => setCursor(event.currentTarget.valueAsNumber)}
            aria-valuetext={`${clockLabel(position)} · ${slot.title}`}
          />
        </div>
        <div className="pf-plan-ticks" aria-hidden>
          <span>00:00</span>
          <span>{clockLabel(totalSec)}</span>
        </div>
        <div className="pf-plan-position">
          <button
            type="button"
            aria-label="이전 구간"
            disabled={!index}
            onClick={() => setCursor(timeline[index - 1].startSec)}
          >
            <ChevronLeft size={20} aria-hidden />
          </button>
          <div aria-live="polite" aria-atomic="true" key={slot.stepId}>
            <span>
              {start}–{end} · {index + 1}/{timeline.length}
            </span>
            <strong>{slot.title}</strong>
            {movement && (
              <>
                <span>
                  {movement.apparatusKo} · {movement.positionLabelKo}
                </span>
                {movement.springsLabel && (
                  <span>
                    스프링 · {movement.springsLabel} (
                    {movement.springSource === 'manual' ? '직접 입력' : '동작 안내'})
                  </span>
                )}
              </>
            )}
            {slot.kind === 'missing' && <span>동작 목록에서 다시 골라 주세요.</span>}
          </div>
          <button
            type="button"
            aria-label="다음 구간"
            disabled={index === timeline.length - 1}
            onClick={() => setCursor(timeline[index + 1].startSec)}
          >
            <ChevronRight size={20} aria-hidden />
          </button>
        </div>
      </section>

      {hasMovement && (
        <section
          className="pf-plan-zones"
          data-testid="studio-hex-radar-diagram"
          aria-label="대표 부위별 배정 시간"
        >
          <header>
            <strong>부위별 시간</strong>
            <span>동작별 대표 부위 기준</span>
          </header>
          <div className="pf-plan-zones__body">
            {zone && (
              <img
                src={ANATOMY_VISUAL_ZONE_META[zone].imagePath}
                alt={'현재 동작의 대표 부위 · ' + SHORT_RADAR_AXIS_KO[zone]}
                loading="lazy"
                width={100}
                height={132}
              />
            )}
            <dl>
              {muscleDistribution.map((item) => {
                const proportion = item.minutes / telemetry.totalActiveMinutes;
                return (
                  <div key={item.zone} data-active={zone === item.zone}>
                    <dt>{SHORT_RADAR_AXIS_KO[item.zone]}</dt>
                    <dd>
                      <span className="pf-plan-zone-bar" aria-hidden>
                        <i style={{ width: proportion * 100 + '%' }} />
                      </span>
                      <span>{formatPlanTime(item.minutes * 60)}</span>
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </section>
      )}
    </div>
  );
}

export interface CoachKineticSchematicStripProps {
  readonly exercise: PilatesExercise;
  readonly excursionPct: number;
  readonly artworkPhase: VisualPhaseId;
  readonly breathAction: 'inhale' | 'exhale' | 'steady';
  readonly onSelectPhaseCut?: (phase: VisualPhaseId) => void;
}

const THREE_CUT_PHASES: readonly { readonly id: VisualPhaseId; readonly labelKo: string }[] = [
  { id: 'start', labelKo: '1컷 · 준비 정렬' },
  { id: 'middle', labelKo: '2컷 · 정점 유지' },
  { id: 'end', labelKo: '3컷 · 천천히 복귀' },
];

export const CoachKineticSchematicStrip: React.FC<CoachKineticSchematicStripProps> = ({
  exercise,
  excursionPct,
  artworkPhase,
  breathAction,
  onSelectPhaseCut,
}) => {
  const clampedPct = Math.max(0, Math.min(100, Math.round(excursionPct)));
  const norm = clampedPct / 100;

  const dialRadius = 36;
  const dialCx = 56;
  const dialCy = 66;
  const circumference = 2 * Math.PI * dialRadius;
  const dashOffset = circumference * (1 - Math.max(0.08, norm));

  const waveLeft = 122;
  const waveRight = 354;
  const waveTop = 26;
  const waveBottom = 96;
  const waveW = waveRight - waveLeft;
  const waveH = waveBottom - waveTop;

  const idealWavePts = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 16; i += 1) {
      const u = i / 16;
      const amp = Math.sin(u * Math.PI);
      pts.push({
        x: waveLeft + u * waveW,
        y: waveBottom - amp * waveH,
      });
    }
    return pts;
  }, [waveBottom, waveH, waveLeft, waveW]);

  const idealPath = buildSmoothSvgCurve(idealWavePts);
  const cursorX = waveLeft + norm * waveW;
  const cursorY = waveBottom - Math.sin(norm * Math.PI) * waveH;

  const breathShortKo =
    breathAction === 'inhale' ? '코로 들숨' : breathAction === 'exhale' ? '길게 날숨' : '호흡 유지';
  const springLabel =
    !exercise.springs || /bodyweight/i.test(exercise.springs) ? '맨몸 컨트롤' : exercise.springs;
  const vectorArrowX = 126 + Math.round(norm * 140);

  return (
    <div className="pf-viz-coach-strip" data-testid="coach-kinetic-schematic-strip">
      <div className="pf-viz-spring-vector" data-testid="coach-kinetic-waveform-schematic">
        <div className="pf-viz-card__head">
          <h4 className="pf-viz-card__title">호흡과 동작 리듬</h4>
          <span className="pf-viz-card__meta">시범에 맞춘 리듬</span>
        </div>

        <svg
          className="pf-viz-svg"
          viewBox="0 0 368 128"
          role="img"
          aria-label="시범 호흡, 동작 리듬과 스프링 방향 예시"
        >
          <circle
            cx={dialCx}
            cy={dialCy}
            r={dialRadius}
            fill="#FAF7F0"
            stroke="#DFD9CC"
            strokeWidth="6"
          />
          <circle
            cx={dialCx}
            cy={dialCy}
            r={dialRadius}
            fill="none"
            stroke={breathAction === 'exhale' ? '#9C4A32' : '#355441'}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference.toFixed(1)}
            strokeDashoffset={dashOffset.toFixed(1)}
            transform={`rotate(-90 ${dialCx} ${dialCy})`}
          />
          <text x={dialCx} y={dialCy - 6} textAnchor="middle">
            {clampedPct}%
          </text>
          <text x={dialCx} y={dialCy + 12} textAnchor="middle">
            {breathShortKo}
          </text>

          <line
            x1={waveLeft}
            y1={waveBottom}
            x2={waveRight}
            y2={waveBottom}
            stroke="#C9C2B4"
            strokeWidth="1.2"
          />
          <path
            d={idealPath}
            fill="none"
            stroke="#355441"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <line
            x1={cursorX}
            y1={waveTop}
            x2={cursorX}
            y2={waveBottom}
            stroke="#C89D54"
            strokeWidth="1.4"
            strokeDasharray="3 3"
          />
          <circle
            cx={cursorX}
            cy={cursorY}
            r="5"
            fill="#C89D54"
            stroke="#FAF8F4"
            strokeWidth="1.6"
          />

          <line
            x1={waveLeft}
            y1={114}
            x2={vectorArrowX}
            y2={114}
            stroke="#9C4A32"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <polygon
            points={`${vectorArrowX},109 ${vectorArrowX + 8},114 ${vectorArrowX},119`}
            fill="#9C4A32"
          />
          <text x={vectorArrowX + 14} y={115} textAnchor="start" dominantBaseline="central">
            스프링 {springLabel}
          </text>
        </svg>
      </div>

      <div className="pf-viz-card" data-testid="coach-three-cut-filmstrip">
        <div className="pf-viz-card__head">
          <h4 className="pf-viz-card__title">3단계 모범 자세 도해</h4>
          <span className="pf-viz-card__meta">준비 → 정점 → 복귀</span>
        </div>

        <div className="pf-viz-filmstrip">
          {THREE_CUT_PHASES.map((cut) => {
            const frame = getExerciseArtworkFrame(exercise, cut.id);
            const isActive = artworkPhase === cut.id;
            return (
              <div
                key={cut.id}
                className={`pf-viz-filmstrip__frame ${isActive ? 'is-active' : ''}`.trim()}
                onClick={() => onSelectPhaseCut?.(cut.id)}
                role={onSelectPhaseCut ? 'button' : undefined}
                tabIndex={onSelectPhaseCut ? 0 : undefined}
                onKeyDown={
                  onSelectPhaseCut
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectPhaseCut(cut.id);
                        }
                      }
                    : undefined
                }
              >
                {frame ? (
                  <img
                    className="pf-viz-filmstrip__img"
                    src={frame.src}
                    alt={`${exercise.nameKo} ${cut.labelKo}`}
                    loading="lazy"
                  />
                ) : (
                  <div className="pf-viz-filmstrip__img">
                    <ExerciseMotionArtwork exercise={exercise} />
                  </div>
                )}
                <div className="pf-viz-filmstrip__label">
                  <span>{cut.labelKo}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
