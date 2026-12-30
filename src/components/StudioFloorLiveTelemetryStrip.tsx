import { Suspense, lazy, useMemo, useState } from 'react';
import { Copy, QrCode, Video } from 'lucide-react';
import { useStudioActions } from '../features/classJourney/StudioActions';
import { loadGroupObservationLocalHistory } from '../utils/groupSessionSummaryNote';
import { fetchWalBackupStatus, formatByteSizeKo } from '../utils/walAdminClient';
import {
  GROUP_STATION_OPTIONS,
  buildGroupSenderJoinUrl,
  sanitizeGroupRoomCode,
  type GroupStationId,
} from '../utils/groupWebRtcSender';
import { encodeQrSvgCached } from '../utils/qrMatrixEncoder';

const GroupCamera = lazy(() =>
  import('./GroupPoseCoachView').then((m) => ({ default: m.GroupPoseCoachView })),
);

export interface StudioFloorLiveTelemetryStripProps {
  readonly roomCode?: string;
  readonly customWalFetch?: typeof fetch;
  readonly onOpenTeleSection?: () => void;
}

export function StudioFloorLiveTelemetryStrip({
  roomCode,
  customWalFetch,
  onOpenTeleSection,
}: StudioFloorLiveTelemetryStripProps) {
  const [station, choose] = useState<GroupStationId | null>(null);
  const [showGroup, setGroup] = useState(false);
  const [storage, setStorage] = useState('');
  const [checking, setChecking] = useState(false);
  const [rooms, setRooms] = useState<Partial<Record<GroupStationId, string>>>({});
  const { copy, feedback } = useStudioActions();
  const active = GROUP_STATION_OPTIONS.find((item) => item.stationId === station);
  const code = active ? (rooms[active.stationId] ?? roomCode ?? active.defaultRoomCode) : '';
  const invitation = useMemo(() => {
    if (!station || !code.trim() || code !== sanitizeGroupRoomCode(code, station)) return null;
    const url = buildGroupSenderJoinUrl({ stationId: station, roomCode: code });
    try {
      return { url, svg: encodeQrSvgCached(url, 4) };
    } catch {
      return { url, svg: null };
    }
  }, [station, code]);
  const localOnly =
    typeof location !== 'undefined' &&
    ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);

  async function checkStorage() {
    setChecking(true);
    try {
      const result = await fetchWalBackupStatus({ fetchImpl: customWalFetch, timeoutMs: 2800 });
      setStorage(
        '백업 ' +
          result.snapshots.length +
          '개 · 변경 기록 ' +
          formatByteSizeKo(result.activeWalBytes),
      );
    } catch {
      setStorage('서버의 백업 상태를 확인할 수 없어요.');
    } finally {
      setChecking(false);
    }
  }

  return (
    <section
      className="studio-tool"
      data-testid="studio-floor-live-telemetry-strip"
      aria-label="그룹 카메라 연결"
    >
      {feedback}
      <h2>그룹 카메라 연결</h2>
      <p>수업에 쓸 기구를 고르고 해당 자리의 휴대폰으로 QR 코드를 읽으세요.</p>
      <div className="studio-modes" role="group" aria-label="카메라를 연결할 기구">
        {GROUP_STATION_OPTIONS.map((entry) => (
          <button
            type="button"
            key={entry.stationId}
            data-testid={'floor-telemetry-qr-btn-' + entry.stationId}
            aria-pressed={entry.stationId === station}
            onClick={() => choose(entry.stationId === station ? null : entry.stationId)}
          >
            <QrCode size={17} aria-hidden />
            {entry.labelKo}
          </button>
        ))}
      </div>
      {active && (
        <div className="studio-qr" data-testid="floor-telemetry-qr-drawer">
          {invitation?.svg && (
            <svg
              role="img"
              aria-label={active.labelKo + ' 연결 QR 코드'}
              data-testid="floor-telemetry-qr-svg"
              viewBox={`0 0 ${invitation.svg.viewBoxSize} ${invitation.svg.viewBoxSize}`}
              shapeRendering="crispEdges"
            >
              <rect width="100%" height="100%" fill="#fff" />
              <path d={invitation.svg.pathD} fill="#202f2b" />
            </svg>
          )}
          <div className="studio-section">
            <label>
              {active.labelKo} 연결 코드
              <input
                autoCapitalize="none"
                maxLength={24}
                value={code}
                onChange={(e) => setRooms({ ...rooms, [active.stationId]: e.target.value })}
              />
            </label>
            {!invitation ? (
              <p role="alert">영문, 숫자, 하이픈, 밑줄만 사용할 수 있어요.</p>
            ) : (
              <>
                {!invitation.svg && <p>QR 코드를 만들 수 없어요. 링크를 복사하세요.</p>}
                {localOnly && <p>현재 주소는 이 기기에서만 열려요.</p>}
                <button type="button" onClick={() => copy(invitation.url)}>
                  <Copy size={17} aria-hidden />
                  연결 링크 복사
                </button>
              </>
            )}
          </div>
        </div>
      )}
      <div className="studio-actions">
        <button
          type="button"
          className="studio-primary"
          aria-expanded={showGroup}
          onClick={() => setGroup(!showGroup)}
        >
          <Video size={17} aria-hidden />
          {showGroup ? '그룹 화면 닫기' : '그룹 화면 열기'}
        </button>
        {onOpenTeleSection && (
          <button
            type="button"
            data-testid="floor-telemetry-open-tele-btn"
            onClick={onOpenTeleSection}
          >
            화상 수업
          </button>
        )}
      </div>
      {showGroup && (
        <>
          <p className="studio-example">
            시작 화면은 연습용입니다. 각 자리에 같은 연결 코드를 입력하고 카메라를 연결하세요.
          </p>
          <Suspense fallback={<p role="status">그룹 화면 준비 중…</p>}>
            <GroupCamera initialFeedMapperOpen />
          </Suspense>
        </>
      )}
      <details className="studio-fold">
        <summary>기기 기록과 백업</summary>
        <p data-testid="floor-telemetry-balance-badge">
          이 기기에 저장한 그룹 기록 {loadGroupObservationLocalHistory().length}건 · 연습 포함
        </p>
        <button type="button" disabled={checking} onClick={checkStorage}>
          백업 상태 확인
        </button>
        <p role="status" data-testid="floor-telemetry-wal-badge">
          {checking ? '확인 중…' : storage}
        </p>
      </details>
    </section>
  );
}
