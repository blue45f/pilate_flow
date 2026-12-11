import React, { useMemo } from 'react';
import { ExerciseMotionArtwork } from './ExerciseMotionArtwork';
import type { VisualPhaseId } from '../data/movementVisualRigCatalog';
import {
  ANATOMY_VISUAL_ZONE_META,
  type AnatomyVisualZone,
} from '../data/worldPilatesRepertoire1000';
import type { PilatesExercise } from '../types/pilates';
import type { CompetitorSequenceTelemetry } from '../utils/competitorIntelligenceSuite';
import { getExerciseArtworkFrame } from '../utils/exerciseArtworkCache';
import '../styles/studio-visual-charts.css';

const SHORT_RADAR_AXIS_KO: Readonly<Record<AnatomyVisualZone, string>> = {
  core: '코어',
  glutes: '둔근·하체',
  spine: '척추·등',
  shoulder: '어깨·상지',
  lateral: '측면·회전',
  hip: '고관절',
};

function parseSpringLoadFactor(springsLabel: string): number {
  const s = (springsLabel || '').toUpperCase();
  if (!s || s.includes('맨몸') || s.includes('BODY')) return 0.42;
  let load = 0;
  const matches = s.matchAll(/(\d+)?\s*([RBGY])/g);
  for (const m of matches) {
    const count = m[1] ? Number(m[1]) : 1;
    const code = m[2];
    const weight = code === 'R' ? 0.34 : code === 'G' ? 0.28 : code === 'B' ? 0.18 : 0.1;
    load += count * weight;
  }
  if (load === 0) {
    if (s.includes('강') || s.includes('HEAVY')) return 0.86;
    if (s.includes('약') || s.includes('LIGHT')) return 0.36;
    return 0.58;
  }
  return Math.max(0.24, Math.min(0.96, load));
}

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

export const SequenceVisualDiagramsBoard: React.FC<SequenceVisualDiagramsBoardProps> = ({
  telemetry,
  targetMinutes,
}) => {
  const radarAxes = useMemo(() => {
    const baseOrder: readonly AnatomyVisualZone[] = [
      'core',
      'glutes',
      'spine',
      'shoulder',
      'lateral',
      'hip',
    ];
    const byZone = new Map(telemetry.muscleDistribution.map((s) => [s.zone, s]));
    const maxPct = Math.max(25, ...telemetry.muscleDistribution.map((s) => s.percentage));

    return baseOrder.map((zone, idx) => {
      const slice = byZone.get(zone);
      const pct = slice?.percentage ?? 10;
      const norm = Math.max(0.22, Math.min(1, pct / maxPct));
      const angle = -Math.PI / 2 + (idx * Math.PI * 2) / 6;
      return {
        zone,
        shortKo: SHORT_RADAR_AXIS_KO[zone],
        fullKo: slice?.labelKo ?? SHORT_RADAR_AXIS_KO[zone],
        percentage: slice?.percentage ?? 0,
        minutes: slice?.minutes ?? 0,
        norm,
        angle,
      };
    });
  }, [telemetry.muscleDistribution]);

  const dominantSlice = useMemo(() => {
    const sorted = [...telemetry.muscleDistribution].sort((a, b) => b.percentage - a.percentage);
    return sorted[0] ?? null;
  }, [telemetry.muscleDistribution]);

  const cx = 132;
  const cy = 108;
  const maxR = 68;

  const buildHexRingPoints = (scale: number): string =>
    radarAxes
      .map((ax) => {
        const x = cx + Math.cos(ax.angle) * maxR * scale;
        const y = cy + Math.sin(ax.angle) * maxR * scale;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const radarPolygonPoints = radarAxes
    .map((ax) => {
      const x = cx + Math.cos(ax.angle) * maxR * ax.norm;
      const y = cy + Math.sin(ax.angle) * maxR * ax.norm;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const waveData = useMemo(() => {
    const plotLeft = 30;
    const plotRight = 344;
    const plotTop = 24;
    const plotBottom = 142;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    const segs = telemetry.flowRibbon;
    if (segs.length === 0) {
      const fallbackPts = [0.25, 0.52, 0.78, 0.88, 0.4].map((v, idx) => ({
        x: plotLeft + (idx / 4) * plotW,
        y: plotBottom - v * plotH,
        springY: plotBottom - (v * 0.82 + 0.1) * plotH,
        label: `${idx + 1}구간`,
      }));
      return {
        plotLeft,
        plotRight,
        plotTop,
        plotBottom,
        energyPts: fallbackPts,
        springPts: fallbackPts.map((p) => ({ x: p.x, y: p.springY })),
      };
    }

    const n = segs.length;
    const energyPts = segs.map((seg, idx) => {
      const u = n === 1 ? 0.5 : idx / (n - 1);
      const archEnvelope = Math.sin(Math.max(0.12, Math.min(0.92, u)) * Math.PI);
      const springLoad = parseSpringLoadFactor(seg.springsLabel);
      const energy01 = Math.max(0.22, Math.min(0.95, archEnvelope * 0.62 + springLoad * 0.38));
      return {
        x: plotLeft + u * plotW,
        y: plotBottom - energy01 * plotH,
        springY: plotBottom - springLoad * plotH,
        label: seg.exerciseNameKo,
      };
    });

    return {
      plotLeft,
      plotRight,
      plotTop,
      plotBottom,
      energyPts,
      springPts: energyPts.map((p) => ({ x: p.x, y: p.springY })),
    };
  }, [telemetry.flowRibbon]);

  const energyCurvePath = buildSmoothSvgCurve(waveData.energyPts);
  const energyAreaPath =
    waveData.energyPts.length >= 2
      ? `${energyCurvePath} L ${waveData.energyPts[waveData.energyPts.length - 1]!.x.toFixed(1)} ${waveData.plotBottom} L ${waveData.energyPts[0]!.x.toFixed(1)} ${waveData.plotBottom} Z`
      : '';
  const springCurvePath = buildSmoothSvgCurve(waveData.springPts);

  const dominantZone: AnatomyVisualZone = dominantSlice?.zone ?? 'core';
  const dominantImgSrc = ANATOMY_VISUAL_ZONE_META[dominantZone].imagePath;

  return (
    <div className="pf-viz-grid" data-testid="studio-visual-diagrams-board">
      <div className="pf-viz-card" data-testid="studio-hex-radar-diagram">
        <div className="pf-viz-card__head">
          <h4 className="pf-viz-card__title">6축 전신 균형 도표 · 주동근 도판</h4>
          <span className="pf-viz-card__meta">
            집중 부위: {dominantSlice ? `${dominantSlice.labelKo} ${dominantSlice.percentage}%` : '코어 중심'}
          </span>
        </div>

        <div className="pf-viz-radar-layout">
          <svg
            className="pf-viz-svg"
            viewBox="0 0 264 216"
            role="img"
            aria-label="6대 근육 부위 시간 비중 육각 레이더 도표"
          >
            {[0.34, 0.67, 1].map((ring) => (
              <polygon
                key={ring}
                points={buildHexRingPoints(ring)}
                fill="none"
                stroke="#D5CFC3"
                strokeWidth={ring === 1 ? '1.2' : '0.9'}
                strokeDasharray={ring === 1 ? undefined : '3 3'}
              />
            ))}
            {radarAxes.map((ax) => {
              const ex = cx + Math.cos(ax.angle) * maxR;
              const ey = cy + Math.sin(ax.angle) * maxR;
              const lx = cx + Math.cos(ax.angle) * (maxR + 24);
              const ly = cy + Math.sin(ax.angle) * (maxR + 19);
              return (
                <g key={ax.zone}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={ex}
                    y2={ey}
                    stroke="#DDD7CB"
                    strokeWidth="1"
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {ax.shortKo}
                  </text>
                </g>
              );
            })}
            <polygon
              points={radarPolygonPoints}
              fill="#355441"
              fillOpacity="0.22"
              stroke="#355441"
              strokeWidth="2"
            />
            {radarAxes.map((ax) => {
              const vx = cx + Math.cos(ax.angle) * maxR * ax.norm;
              const vy = cy + Math.sin(ax.angle) * maxR * ax.norm;
              return (
                <circle
                  key={`${ax.zone}-pt`}
                  cx={vx}
                  cy={vy}
                  r="4"
                  fill="#9C4A32"
                  stroke="#FAF8F4"
                  strokeWidth="1.5"
                />
              );
            })}
          </svg>

          <div className="pf-viz-anatomy-plate">
            <img
              className="pf-viz-anatomy-plate__img"
              src={dominantImgSrc}
              alt={`${dominantSlice?.labelKo ?? '중심 코어'} 해부학 도판`}
              loading="lazy"
            />
            <div className="pf-viz-anatomy-plate__caption">
              <span>{dominantSlice?.labelKo ?? '중심 코어'}</span>
              <span className="pf-viz-anatomy-plate__badge">
                {dominantSlice ? `${dominantSlice.minutes}분` : '핵심'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="pf-viz-card pf-viz-card--dark-stage" data-testid="studio-energy-wave-diagram">
        <div className="pf-viz-card__head">
          <h4 className="pf-viz-card__title">수업 에너지 흐름 · 스프링 장력 파형</h4>
          <span className="pf-viz-card__meta">
            {telemetry.totalActiveMinutes}분 / 목표 {targetMinutes}분
          </span>
        </div>

        <svg
          className="pf-viz-svg"
          viewBox="0 0 364 176"
          role="img"
          aria-label="수업 시간 흐름에 따른 에너지 곡선과 스프링 장력 파형 도표"
        >
          <defs>
            <linearGradient id="pf-sage-wave-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#355441" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#355441" stopOpacity="0.03" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75].map((ratio) => {
            const gy = waveData.plotBottom - ratio * (waveData.plotBottom - waveData.plotTop);
            return (
              <line
                key={ratio}
                x1={waveData.plotLeft}
                y1={gy}
                x2={waveData.plotRight}
                y2={gy}
                stroke="#DFD9CC"
                strokeWidth="1"
                strokeDasharray="3 4"
              />
            );
          })}

          <line
            x1={waveData.plotLeft}
            y1={waveData.plotBottom}
            x2={waveData.plotRight}
            y2={waveData.plotBottom}
            stroke="#9E9789"
            strokeWidth="1.2"
          />

          {energyAreaPath && <path d={energyAreaPath} fill="url(#pf-sage-wave-fill)" />}
          {energyCurvePath && (
            <path
              d={energyCurvePath}
              fill="none"
              stroke="#355441"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          )}
          {springCurvePath && (
            <path
              d={springCurvePath}
              fill="none"
              stroke="#C89D54"
              strokeWidth="2"
              strokeDasharray="5 3"
              strokeLinecap="round"
            />
          )}

          {waveData.energyPts.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r="3.5"
              fill="#355441"
              stroke="#FAF8F4"
              strokeWidth="1.3"
            />
          ))}

          <text x={waveData.plotLeft} y={163} textAnchor="start">
            예열 출발
          </text>
          <text x={(waveData.plotLeft + waveData.plotRight) * 0.5} y={163} textAnchor="middle">
            중반 집중 구간
          </text>
          <text x={waveData.plotRight} y={163} textAnchor="end">
            이완 마무리 ({targetMinutes}분)
          </text>
        </svg>

        <div className="pf-viz-legend-row">
          <span>
            <span className="pf-viz-legend-dot" style={{ backgroundColor: '#355441' }} />
            수업 에너지 곡선
          </span>
          <span>
            <span className="pf-viz-legend-dot" style={{ backgroundColor: '#C89D54' }} />
            스프링 저항 강도
          </span>
          <span>전환 {telemetry.springChangeCount}회 · 평면 {telemetry.coveredPlanes.length}/5</span>
        </div>
      </div>
    </div>
  );
};

export interface CoachKineticSchematicStripProps {
  readonly exercise: PilatesExercise;
  readonly excursionPct: number;
  readonly artworkPhase: VisualPhaseId;
  readonly breathAction: 'inhale' | 'exhale' | 'steady';
  readonly symmetryScore: number;
  readonly tempoScore: number;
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
  symmetryScore,
  tempoScore,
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
          <h4 className="pf-viz-card__title">호흡 다이얼 · 왕복 리듬 파형 · 스프링 장력 도식</h4>
          <span className="pf-viz-card__meta">
            좌우 균형 {symmetryScore}점 · 속도 안정도 {tempoScore}점
          </span>
        </div>

        <svg
          className="pf-viz-svg"
          viewBox="0 0 368 128"
          role="img"
          aria-label="실시간 호흡 다이얼과 왕복 속도 파형 및 스프링 장력 벡터 도식"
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
