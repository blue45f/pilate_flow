import React, { useEffect, useMemo, useState } from 'react';
import { Archive, Check, Database, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react';
import {
  WalAdminClientError,
  createWalManualSnapshot,
  fetchWalBackupStatus,
  formatByteSizeKo,
  parseSnapshotFilenameMeta,
  restoreWalFromSnapshot,
  type WalAdminStatusResponse,
  type WalRestoreActionResult,
  type WalSnapshotActionResult,
} from '../utils/walAdminClient';

export interface WalBackupAdminCardProps {
  readonly baseUrl?: string;
  readonly customFetch?: typeof fetch;
  readonly defaultAdminToken?: string;
  readonly autoLoadOnMount?: boolean;
  readonly onRestored?: (txRevision: number) => void;
}

type ConnectionBadgeState = 'connected' | 'auth_required' | 'offline';

type LastActionBannerState =
  | { readonly kind: 'created'; readonly result: WalSnapshotActionResult }
  | { readonly kind: 'restored'; readonly result: WalRestoreActionResult };

const PALETTE = {
  oatSurface: '#F8F6F0',
  pureWhite: '#FFFFFF',
  deepForest: '#1E4636',
  terracotta: '#9C4A32',
  inkPrimary: '#1F1B16',
  inkSecondary: '#4E473E',
  forestTintBg: '#EEF3ED',
  forestBorder: 'rgba(30, 70, 54, 0.20)',
  terracottaTintBg: '#F7ECE7',
  terracottaBorder: 'rgba(156, 74, 50, 0.28)',
} as const;

const LATEST_ARCHIVE_VALUE = 'latest.pfws';

function sortArchivesNewestFirst(archives: readonly string[]): string[] {
  const unique = Array.from(
    new Set(
      archives
        .map((item) => item.trim())
        .filter((item) => item.length > 0 && item !== LATEST_ARCHIVE_VALUE),
    ),
  );

  return unique.sort((left, right) => {
    const leftMeta = parseSnapshotFilenameMeta(left);
    const rightMeta = parseSnapshotFilenameMeta(right);
    if (leftMeta && rightMeta) {
      if (rightMeta.createdUnixSec !== leftMeta.createdUnixSec) {
        return rightMeta.createdUnixSec - leftMeta.createdUnixSec;
      }
      if (rightMeta.txRevision !== leftMeta.txRevision) {
        return rightMeta.txRevision - leftMeta.txRevision;
      }
    }
    return right.localeCompare(left);
  });
}

function getConnectionBadgeLabel(state: ConnectionBadgeState): string {
  if (state === 'connected') {
    return 'Cloud Run 연결됨';
  }
  if (state === 'auth_required') {
    return '인증 토큰 필요';
  }
  return '오프라인 대기';
}

export function WalBackupAdminCard({
  baseUrl,
  customFetch,
  defaultAdminToken,
  autoLoadOnMount = true,
  onRestored,
}: WalBackupAdminCardProps): React.ReactElement {
  const [adminToken, setAdminToken] = useState<string>(() => defaultAdminToken ?? '');
  const [connectionState, setConnectionState] =
    useState<ConnectionBadgeState>('offline');
  const [status, setStatus] = useState<WalAdminStatusResponse | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(autoLoadOnMount);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<LastActionBannerState | null>(null);
  const [selectedArchive, setSelectedArchive] =
    useState<string>(LATEST_ARCHIVE_VALUE);
  const [confirmRestoreChecked, setConfirmRestoreChecked] = useState<boolean>(false);

  useEffect(() => {
    if (!autoLoadOnMount) {
      return;
    }
    let cancelled = false;

    const loadInitialStatus = async (): Promise<void> => {
      try {
        const nextStatus = await fetchWalBackupStatus({
          baseUrl,
          adminToken: defaultAdminToken,
          fetchImpl: customFetch,
        });
        if (cancelled) {
          return;
        }
        setStatus(nextStatus);
        setConnectionState('connected');
        setErrorMessage(null);
      } catch (err: unknown) {
        if (cancelled) {
          return;
        }
        if (err instanceof WalAdminClientError && err.isAuthError) {
          setConnectionState('auth_required');
          setErrorMessage('관리자 인증 토큰을 입력한 뒤 상태를 새로고침해 주세요.');
        } else {
          setConnectionState('offline');
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'WAL 아카이브 상태를 아직 불러오지 못했습니다.',
          );
        }
      } finally {
        if (!cancelled) {
          setIsBusy(false);
        }
      }
    };

    void loadInitialStatus();

    return () => {
      cancelled = true;
    };
  }, [autoLoadOnMount, baseUrl, customFetch, defaultAdminToken]);

  const sortedArchives = useMemo(
    () => sortArchivesNewestFirst(status?.snapshots ?? []),
    [status?.snapshots],
  );

  const applyClientError = (err: unknown): void => {
    if (err instanceof WalAdminClientError && err.isAuthError) {
      setConnectionState('auth_required');
      setErrorMessage(err.message);
      return;
    }
    if (err instanceof WalAdminClientError && err.isNetworkError) {
      setConnectionState('offline');
      setErrorMessage(err.message);
      return;
    }
    setErrorMessage(
      err instanceof Error ? err.message : '요청을 처리하는 중 문제가 발생했습니다.',
    );
  };

  const handleRefreshStatus = async (): Promise<void> => {
    setIsBusy(true);
    setErrorMessage(null);
    try {
      const nextStatus = await fetchWalBackupStatus({
        baseUrl,
        adminToken,
        fetchImpl: customFetch,
      });
      setStatus(nextStatus);
      setConnectionState('connected');
    } catch (err: unknown) {
      applyClientError(err);
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateSnapshot = async (): Promise<void> => {
    setIsBusy(true);
    setErrorMessage(null);
    try {
      const created = await createWalManualSnapshot({
        baseUrl,
        adminToken,
        fetchImpl: customFetch,
      });
      setLastAction({ kind: 'created', result: created });
      setConnectionState('connected');

      try {
        const refreshedStatus = await fetchWalBackupStatus({
          baseUrl,
          adminToken,
          fetchImpl: customFetch,
        });
        setStatus(refreshedStatus);
      } catch {
        setStatus((prev) => {
          if (!prev) return prev;
          const nextList = prev.snapshots.includes(created.snapshotFile)
            ? prev.snapshots
            : [created.snapshotFile, ...prev.snapshots];
          return {
            ...prev,
            txRevision: created.txRevision,
            snapshots: nextList,
            latestExists: true,
          };
        });
      }
    } catch (err: unknown) {
      applyClientError(err);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRestoreArchive = async (): Promise<void> => {
    if (!confirmRestoreChecked || isBusy) {
      return;
    }
    setIsBusy(true);
    setErrorMessage(null);
    try {
      const restored = await restoreWalFromSnapshot(selectedArchive, {
        baseUrl,
        adminToken,
        fetchImpl: customFetch,
      });
      setLastAction({ kind: 'restored', result: restored });
      setConfirmRestoreChecked(false);
      setConnectionState('connected');
      onRestored?.(restored.txRevision);

      try {
        const refreshedStatus = await fetchWalBackupStatus({
          baseUrl,
          adminToken,
          fetchImpl: customFetch,
        });
        setStatus(refreshedStatus);
      } catch {
        setStatus((prev) =>
          prev
            ? {
                ...prev,
                txRevision: restored.txRevision,
              }
            : prev,
        );
      }
    } catch (err: unknown) {
      applyClientError(err);
    } finally {
      setIsBusy(false);
    }
  };

  const badgeStyle: React.CSSProperties =
    connectionState === 'connected'
      ? {
          backgroundColor: PALETTE.deepForest,
          color: PALETTE.pureWhite,
          border: `1px solid ${PALETTE.deepForest}`,
        }
      : connectionState === 'auth_required'
        ? {
            backgroundColor: PALETTE.terracotta,
            color: PALETTE.pureWhite,
            border: `1px solid ${PALETTE.terracotta}`,
          }
        : {
            backgroundColor: PALETTE.pureWhite,
            color: PALETTE.deepForest,
            border: `1px solid ${PALETTE.forestBorder}`,
          };

  const isRestoreDisabled =
    !confirmRestoreChecked || isBusy || selectedArchive.trim().length === 0;

  return (
    <div
      data-testid="wal-backup-admin-card"
      style={{
        backgroundColor: PALETTE.oatSurface,
        color: PALETTE.inkPrimary,
        border: `1px solid ${PALETTE.forestBorder}`,
        borderRadius: '16px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        fontSize: '0.875rem',
        fontWeight: 400,
        lineHeight: 1.5,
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
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Database size={16} strokeWidth={1.6} color={PALETTE.deepForest} aria-hidden="true" />
            <h4
              style={{
                margin: 0,
                fontSize: '1rem',
                fontWeight: 600,
                color: PALETTE.deepForest,
              }}
            >
              Cloud Run WAL 압축 스냅샷 · 시점 복원 운영
            </h4>
          </div>
          <p
            style={{
              margin: 0,
              fontSize: '0.8125rem',
              fontWeight: 400,
              color: PALETTE.inkSecondary,
            }}
          >
            공용 태블릿 보안을 위해 관리자 토큰은 브라우저 저장소에 남기지 않고 현재 화면 메모리에만
            유지합니다.
          </p>
        </div>

        <span
          data-testid="wal-admin-connection-badge"
          style={{
            ...badgeStyle,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '5px 12px',
            borderRadius: '999px',
            fontSize: '0.8125rem',
            fontWeight: 500,
            transition:
              'background-color 150ms ease, border-color 150ms ease, color 150ms ease',
          }}
        >
          <ShieldCheck size={13} strokeWidth={1.6} aria-hidden="true" />
          <span>{getConnectionBadgeLabel(connectionState)}</span>
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <input
          type="password"
          autoComplete="off"
          aria-label="WAL 관리자 인증 토큰"
          data-testid="wal-admin-token-input"
          placeholder="PILATES_ADMIN_TOKEN 입력 (설정 시)"
          value={adminToken}
          onChange={(event) => setAdminToken(event.target.value)}
          style={{
            flex: '1 1 200px',
            minHeight: '38px',
            padding: '6px 12px',
            borderRadius: '10px',
            border: `1px solid ${PALETTE.forestBorder}`,
            backgroundColor: PALETTE.pureWhite,
            color: PALETTE.inkPrimary,
            fontSize: '0.8125rem',
            fontWeight: 400,
          }}
        />
        <button
          type="button"
          data-testid="wal-admin-refresh-btn"
          disabled={isBusy}
          onClick={() => {
            void handleRefreshStatus();
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            minHeight: '38px',
            padding: '6px 14px',
            borderRadius: '10px',
            border: `1px solid ${PALETTE.forestBorder}`,
            backgroundColor: PALETTE.pureWhite,
            color: PALETTE.deepForest,
            fontSize: '0.8125rem',
            fontWeight: 500,
            cursor: isBusy ? 'not-allowed' : 'pointer',
          }}
        >
          <RefreshCw size={14} strokeWidth={1.6} aria-hidden="true" />
          <span>상태 새로고침</span>
        </button>

        <button
          type="button"
          data-testid="wal-admin-create-snapshot-btn"
          disabled={isBusy}
          onClick={() => {
            void handleCreateSnapshot();
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            minHeight: '38px',
            padding: '6px 14px',
            borderRadius: '10px',
            border: `1px solid ${PALETTE.deepForest}`,
            backgroundColor: PALETTE.deepForest,
            color: PALETTE.pureWhite,
            fontSize: '0.8125rem',
            fontWeight: 500,
            cursor: isBusy ? 'not-allowed' : 'pointer',
          }}
        >
          <Archive size={14} strokeWidth={1.6} aria-hidden="true" />
          <span>지금 압축 스냅샷 생성</span>
        </button>
      </div>

      <div
        data-testid="wal-admin-metrics-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '8px',
        }}
      >
        <div
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            backgroundColor: PALETTE.pureWhite,
            border: '1px solid rgba(31, 27, 22, 0.10)',
          }}
        >
          <div style={{ fontSize: '0.8125rem', color: PALETTE.inkSecondary }}>
            활성 트랜잭션 리비전
          </div>
          <div
            data-testid="wal-admin-metric-revision"
            style={{ fontSize: '0.9375rem', fontWeight: 600, color: PALETTE.inkPrimary }}
          >
            rev {status ? status.txRevision.toLocaleString('ko-KR') : '-'}
          </div>
        </div>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            backgroundColor: PALETTE.pureWhite,
            border: '1px solid rgba(31, 27, 22, 0.10)',
          }}
        >
          <div style={{ fontSize: '0.8125rem', color: PALETTE.inkSecondary }}>
            현재 WAL 크기 · 주기
          </div>
          <div
            data-testid="wal-admin-metric-bytes"
            style={{ fontSize: '0.9375rem', fontWeight: 600, color: PALETTE.inkPrimary }}
          >
            {status
              ? `${formatByteSizeKo(status.activeWalBytes)} · ${status.compactIntervalSec}초`
              : '확인 대기'}
          </div>
        </div>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            backgroundColor: PALETTE.pureWhite,
            border: '1px solid rgba(31, 27, 22, 0.10)',
          }}
        >
          <div style={{ fontSize: '0.8125rem', color: PALETTE.inkSecondary }}>
            스토리지 마운트 경로
          </div>
          <div
            data-testid="wal-admin-metric-dir"
            style={{ fontSize: '0.875rem', fontWeight: 500, color: PALETTE.inkPrimary }}
          >
            {status?.snapshotDir || '/mnt/wal-archive'}
          </div>
        </div>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            backgroundColor: PALETTE.pureWhite,
            border: '1px solid rgba(31, 27, 22, 0.10)',
          }}
        >
          <div style={{ fontSize: '0.8125rem', color: PALETTE.inkSecondary }}>
            보존 중인 PFWS 파일
          </div>
          <div
            data-testid="wal-admin-metric-retained"
            style={{ fontSize: '0.9375rem', fontWeight: 600, color: PALETTE.inkPrimary }}
          >
            {status ? `${sortedArchives.length} / ${status.keepLatest}개` : '0 / 12개'}
          </div>
        </div>
      </div>

      {lastAction && (
        <div
          data-testid="wal-admin-last-action-banner"
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            backgroundColor: PALETTE.forestTintBg,
            border: `1px solid ${PALETTE.forestBorder}`,
            color: PALETTE.deepForest,
            fontSize: '0.8125rem',
            fontWeight: 500,
          }}
        >
          {lastAction.kind === 'created' ? (
            <span>
              <Check size={13} strokeWidth={1.7} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '4px' }} />
              압축 보관 완료: {lastAction.result.snapshotFile} ({lastAction.result.framesBefore} →{' '}
              {lastAction.result.framesAfter} 프레임 · {formatByteSizeKo(lastAction.result.envelopeBytes)} ·
              CRC32 {lastAction.result.crc32Hex})
            </span>
          ) : (
            <span>
              <Check size={13} strokeWidth={1.7} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '4px' }} />
              시점 복원 완료: {lastAction.result.restoredFrom} (rev{' '}
              {lastAction.result.txRevision.toLocaleString('ko-KR')} · 검증 프레임{' '}
              {lastAction.result.verifiedInnerFrames}개 · CRC32 {lastAction.result.crc32Hex})
            </span>
          )}
        </div>
      )}

      {errorMessage && (
        <div
          data-testid="wal-admin-error-banner"
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            backgroundColor: PALETTE.terracottaTintBg,
            border: `1px solid ${PALETTE.terracottaBorder}`,
            color: PALETTE.terracotta,
            fontSize: '0.8125rem',
            fontWeight: 500,
          }}
        >
          {errorMessage}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          padding: '12px',
          borderRadius: '12px',
          backgroundColor: PALETTE.pureWhite,
          border: '1px solid rgba(31, 27, 22, 0.12)',
        }}
      >
        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: PALETTE.inkPrimary }}>
          이중 CRC32 검증 시점 복원
        </div>

        <select
          aria-label="복원할 PFWS 아카이브 선택"
          data-testid="wal-admin-restore-select"
          value={selectedArchive}
          onChange={(event) => setSelectedArchive(event.target.value)}
          style={{
            minHeight: '38px',
            padding: '6px 10px',
            borderRadius: '8px',
            border: '1px solid rgba(31, 27, 22, 0.18)',
            backgroundColor: PALETTE.pureWhite,
            color: PALETTE.inkPrimary,
            fontSize: '0.8125rem',
            fontWeight: 400,
          }}
        >
          <option value={LATEST_ARCHIVE_VALUE}>latest.pfws (최신 검증 보관본)</option>
          {sortedArchives.map((fileName) => {
            const meta = parseSnapshotFilenameMeta(fileName);
            const label = meta
              ? `${fileName} (rev ${meta.txRevision} · ${meta.kstFormatted})`
              : fileName;
            return (
              <option key={fileName} value={fileName}>
                {label}
              </option>
            );
          })}
        </select>

        <label
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            fontSize: '0.8125rem',
            color: PALETTE.inkSecondary,
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            data-testid="wal-admin-restore-confirm-check"
            checked={confirmRestoreChecked}
            onChange={(event) => setConfirmRestoreChecked(event.target.checked)}
            style={{ marginTop: '3px' }}
          />
          <span>
            현재 메모리·WAL 상태를 선택한 스냅샷 시점으로 교체하는 것을 확인했습니다.
          </span>
        </label>

        <div>
          <button
            type="button"
            data-testid="wal-admin-restore-btn"
            disabled={isRestoreDisabled}
            onClick={() => {
              void handleRestoreArchive();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              minHeight: '38px',
              padding: '6px 14px',
              borderRadius: '10px',
              border: `1px solid ${isRestoreDisabled ? 'rgba(31,27,22,0.16)' : PALETTE.terracotta}`,
              backgroundColor: isRestoreDisabled ? '#EFECE4' : PALETTE.terracotta,
              color: isRestoreDisabled ? '#7A7267' : PALETTE.pureWhite,
              fontSize: '0.8125rem',
              fontWeight: 500,
              cursor: isRestoreDisabled ? 'not-allowed' : 'pointer',
            }}
          >
            <RotateCcw size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>선택 스냅샷 복원</span>
          </button>
        </div>
      </div>
    </div>
  );
}
