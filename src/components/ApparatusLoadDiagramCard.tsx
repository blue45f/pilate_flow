import React, { useMemo } from 'react';
import {
  buildAtelierSchematicOverlay,
  normalizeSpringTextToToken,
} from '../utils/atelierSchematic3dOverlay';
import type { LayerMode } from '../types/pilates';

export interface StationLayerBadge {
  readonly stationLabelKo: string;
  readonly layer: LayerMode;
  readonly springHintKo: string;
}

export interface ApparatusLoadDiagramCardProps {
  readonly exerciseTitleKo: string;
  readonly rawSprings?: string;
  readonly carriageTravelMeters?: number;
  readonly stationLayers?: readonly StationLayerBadge[];
}

const LAYER_STYLES: Record<LayerMode, { readonly bg: string; readonly fg: string; readonly label: string }> = {
  easy: { bg: '#EEF3ED', fg: '#1E4636', label: '완화' },
  standard: { bg: '#F1EEE6', fg: '#1C1B18', label: '표준' },
  hard: { bg: '#F7ECE7', fg: '#9C4A32', label: '심화' },
};

export const ApparatusLoadDiagramCard: React.FC<ApparatusLoadDiagramCardProps> = ({
  exerciseTitleKo,
  rawSprings = '1R 1B',
  carriageTravelMeters = 0.38,
  stationLayers = [],
}) => {
  const springToken = useMemo(() => normalizeSpringTextToToken(rawSprings), [rawSprings]);
  const schematic = useMemo(
    () =>
      buildAtelierSchematicOverlay({
        viewWidth: 520,
        viewHeight: 176,
        projection: 'editorial-55mm',
        carriageTravelMeters,
        springToken,
        cadence: { extendSeconds: 3, holdSeconds: 1, returnSeconds: 3 },
      }),
    [carriageTravelMeters, springToken],
  );

  return (
    <section
      className="pf-atelier-card"
      data-testid="apparatus-load-diagram-card"
      aria-label="기구 스프링 부하 및 호흡 리듬 도해"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        padding: '14px 16px',
        marginBottom: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div>
          <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#585248' }}>
            55mm 기구 장력 · 호흡 벡터 도해
          </span>
          <h3 style={{ margin: '2px 0 0', fontSize: '0.9375rem', fontWeight: 600, color: '#1C1B18' }}>
            {exerciseTitleKo} · {springToken} (예상 {schematic.estimatedForceNewtons} N)
          </h3>
        </div>
        <span
          style={{
            padding: '4px 10px',
            borderRadius: '8px',
            background: '#EEF3ED',
            color: '#1E4636',
            fontSize: '0.8125rem',
            fontWeight: 500,
            fontVariantNumeric: 'tabular-nums',
          }}
          data-testid="apparatus-load-tempo-label"
        >
          {schematic.tempoRingArcs.labelKo}
        </span>
      </div>

      <svg
        viewBox={schematic.viewBox}
        role="img"
        aria-label={`${exerciseTitleKo} 스프링 벡터 및 척추 정렬 중심선 도해`}
        data-testid="apparatus-load-diagram-svg"
        style={{
          width: '100%',
          maxHeight: '176px',
          borderRadius: '10px',
          border: '1px solid rgba(28, 27, 24, 0.08)',
          background: '#F8F6F0',
        }}
      >
        <rect x="0" y="0" width="520" height="176" rx="10" fill="#F8F6F0" />
        <line
          x1="28"
          y1="138"
          x2="492"
          y2="138"
          stroke="#D8C3A5"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d={schematic.carriageVectorPathD}
          fill="none"
          stroke="#9C4A32"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d={schematic.spineMeridianPathD}
          fill="none"
          stroke="#1E4636"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1={schematic.pelvisHorizonLine.x1}
          y1={schematic.pelvisHorizonLine.y1}
          x2={schematic.pelvisHorizonLine.x2}
          y2={schematic.pelvisHorizonLine.y2}
          stroke="#5B7065"
          strokeWidth="1.6"
          strokeDasharray="4 3"
        />
        <rect x="24" y="20" width="132" height="8" rx="4" fill="#E3DFD3" />
        <rect
          x="24"
          y="20"
          width={Math.round((schematic.springLoadPercent / 100) * 132)}
          height="8"
          rx="4"
          fill="#9C4A32"
        />
        <text x="24" y="44" fill="#1C1B18" fontSize="13" fontWeight="500">
          장력 부하 {schematic.springLoadPercent}% · {schematic.estimatedForceNewtons} N
        </text>
        <path
          d={schematic.tempoRingArcs.extendPathD}
          fill="none"
          stroke="#1E4636"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d={schematic.tempoRingArcs.holdPathD}
          fill="none"
          stroke="#9C4A32"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d={schematic.tempoRingArcs.returnPathD}
          fill="none"
          stroke="#5B7065"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>

      {stationLayers.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: '8px',
          }}
          data-testid="apparatus-load-station-pills"
        >
          {stationLayers.map((item) => {
            const meta = LAYER_STYLES[item.layer];
            return (
              <div
                key={item.stationLabelKo}
                style={{
                  padding: '8px 10px',
                  borderRadius: '10px',
                  background: meta.bg,
                  color: meta.fg,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  fontSize: '0.8125rem',
                }}
              >
                <strong style={{ fontWeight: 600 }}>
                  {item.stationLabelKo} · {meta.label}
                </strong>
                <span style={{ fontWeight: 400 }}>{item.springHintKo}</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
