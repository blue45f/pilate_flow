import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Database, QrCode, Wifi } from 'lucide-react';
import { loadGroupObservationLocalHistory } from '../utils/groupSessionSummaryNote';
import { buildGroupObservationComparisonTimeline } from '../utils/groupObservationHistoryAnalytics';
import { fetchWalBackupStatus, formatByteSizeKo } from '../utils/walAdminClient';
import {
  GROUP_STATION_OPTIONS,
  buildGroupSenderJoinUrl,
  type GroupStationId,
} from '../utils/groupWebRtcSender';
import { encodeQrSvgCached } from '../utils/qrMatrixEncoder';

export interface StudioFloorLiveTelemetryStripProps {
  readonly roomCode?: string;
  readonly customWalFetch?: typeof fetch;
  readonly onOpenTeleSection?: () => void;
}

export const StudioFloorLiveTelemetryStrip: React.FC<StudioFloorLiveTelemetryStripProps> = ({
  roomCode = 'ATELIER-FLOOR',
  customWalFetch,
  onOpenTeleSection,
}) => {
  const [walInfo, setWalInfo] = useState<{
    readonly status: 'checking' | 'connected' | 'local-only';
    readonly txRevision: number;
    readonly activeWalBytes: number;
    readonly snapshotCount: number;
  }>({
    status: 'checking',
    txRevision: 0,
    activeWalBytes: 0,
    snapshotCount: 0,
  });

  const [activeQrStation, setActiveQrStation] = useState<GroupStationId | null>(null);

  useEffect(() => {
    const isJsdom =
      !customWalFetch &&
      typeof navigator !== 'undefined' &&
      /jsdom/i.test(navigator.userAgent);
    if (isJsdom) {
      return;
    }
    let mounted = true;
    void fetchWalBackupStatus({ fetchImpl: customWalFetch, timeoutMs: 2800 })
      .then((res) => {
        if (!mounted) return;
        setWalInfo({
          status: 'connected',
          txRevision: res.txRevision,
          activeWalBytes: res.activeWalBytes,
          snapshotCount: res.snapshots.length,
        });
      })
      .catch(() => {
        if (!mounted) return;
        setWalInfo({
          status: 'local-only',
          txRevision: 0,
          activeWalBytes: 0,
          snapshotCount: 0,
        });
      });
    return () => {
      mounted = false;
    };
  }, [customWalFetch]);

  const observationSummary = useMemo(() => {
    const notes = loadGroupObservationLocalHistory();
    const timeline = buildGroupObservationComparisonTimeline(notes);
    return {
      latestEntry: timeline.entries[0] ?? null,
      stationSummaries: timeline.stationSummaries,
    };
  }, []);

  const qrBundle = useMemo(() => {
    if (!activeQrStation) return null;
    const url = buildGroupSenderJoinUrl({
      stationId: activeQrStation,
      roomCode,
    });
    const svg = encodeQrSvgCached(url, 3);
    const labelKo =
      GROUP_STATION_OPTIONS.find((s) => s.stationId === activeQrStation)?.labelKo ?? '1번 기구';
    return { stationId: activeQrStation, labelKo, url, svg };
  }, [activeQrStation, roomCode]);

  return (
    <section
      className="pf-atelier-card"
      data-testid="studio-floor-live-telemetry-strip"
      aria-label="플로어 기구 실시간 WebRTC 및 Cloud Run WAL 상태 스트립"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        padding: '14px 16px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '4px 10px',
              borderRadius: '8px',
              background: '#EEF3ED',
              color: '#1E4636',
              fontSize: '0.8125rem',
              fontWeight: 500,
            }}
            data-testid="floor-telemetry-wal-badge"
          >
            <Database size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>
              {walInfo.status === 'connected'
                ? `Cloud Run WAL rev.${walInfo.txRevision} · ${formatByteSizeKo(walInfo.activeWalBytes)} (보관본 ${walInfo.snapshotCount}개)`
                : '오프라인 우선 WAL · 로컬 안전 보관'}
            </span>
          </span>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '4px 10px',
              borderRadius: '8px',
              background: '#F1EEE6',
              color: '#1C1B18',
              fontSize: '0.8125rem',
              fontWeight: 500,
            }}
            data-testid="floor-telemetry-balance-badge"
          >
            <Activity size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>
              {observationSummary.latestEntry
                ? `최근 그룹 균형 ${observationSummary.latestEntry.report.overallAvgBalanceScore}점 (${observationSummary.latestEntry.overallTrendBadgeKo})`
                : '1번~4번 기구 실시간 QR 카메라 대기'}
            </span>
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {GROUP_STATION_OPTIONS.map((opt) => {
            const isSel = activeQrStation === opt.stationId;
            return (
              <button
                key={opt.stationId}
                type="button"
                data-testid={`floor-telemetry-qr-btn-${opt.stationId}`}
                className={isSel ? 'pf-atelier-btn-primary' : 'pf-atelier-btn-secondary'}
                style={{ minHeight: '38px', padding: '6px 10px', fontSize: '0.8125rem' }}
                aria-pressed={isSel}
                onClick={() =>
                  setActiveQrStation((prev) => (prev === opt.stationId ? null : opt.stationId))
                }
              >
                <QrCode size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>{opt.labelKo} QR</span>
              </button>
            );
          })}

          {onOpenTeleSection && (
            <button
              type="button"
              className="pf-atelier-btn-secondary"
              data-testid="floor-telemetry-open-tele-btn"
              style={{ minHeight: '38px', padding: '6px 12px', fontSize: '0.8125rem' }}
              onClick={onOpenTeleSection}
            >
              <Wifi size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>4분할 코칭 열기</span>
            </button>
          )}
        </div>
      </div>

      {qrBundle && (
        <div
          data-testid="floor-telemetry-qr-drawer"
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '10px 12px',
            borderRadius: '10px',
            background: '#F8F6F0',
            border: '1px solid rgba(28, 27, 24, 0.08)',
          }}
        >
          <svg
            width="84"
            height="84"
            viewBox={`0 0 ${qrBundle.svg.viewBoxSize} ${qrBundle.svg.viewBoxSize}`}
            data-testid="floor-telemetry-qr-svg"
            aria-label={`${qrBundle.labelKo} 스마트폰 WebRTC 송출 입장 QR`}
            style={{ background: '#FFFFFF', borderRadius: '8px', flexShrink: 0 }}
          >
            <rect
              x="0"
              y="0"
              width={qrBundle.svg.viewBoxSize}
              height={qrBundle.svg.viewBoxSize}
              fill="#FFFFFF"
            />
            <path d={qrBundle.svg.pathD} fill="#1C1B18" />
          </svg>
          <div style={{ flex: '1 1 220px', fontSize: '0.8125rem' }}>
            <strong style={{ color: '#1E4636', fontWeight: 600 }}>
              {qrBundle.labelKo} 스마트폰 카메라 즉시 연결 ({roomCode})
            </strong>
            <div style={{ color: '#585248', wordBreak: 'break-all', marginTop: '3px' }}>
              {qrBundle.url}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
