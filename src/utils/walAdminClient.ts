/**
 * Pure in-memory HTTP client for Cloud Run Rust WAL Compaction & PFWS Archive Operations.
 *
 * Security invariants:
 * - Zero `localStorage` or `sessionStorage` writes: admin tokens live strictly in memory.
 * - Rejects path-traversal tokens (`..`, `/`, `\`) client-side before issuing `/api/v1/wal/restore`.
 */

export interface WalAdminStatusResponse {
  readonly ok: boolean;
  readonly engine: string;
  readonly txRevision: number;
  readonly activeWalBytes: number;
  readonly snapshotDir: string;
  readonly compactIntervalSec: number;
  readonly maxWalBytesBeforeCompact: number;
  readonly keepLatest: number;
  readonly adminTokenRequired: boolean;
  readonly snapshots: readonly string[];
  readonly latestExists: boolean;
}

export interface WalSnapshotActionResult {
  readonly ok: boolean;
  readonly snapshotFile: string;
  readonly txRevision: number;
  readonly createdUnixSec: number;
  readonly walPayloadBytes: number;
  readonly envelopeBytes: number;
  readonly framesBefore: number;
  readonly framesAfter: number;
  readonly crc32Hex: string;
  readonly retainedSnapshots: number;
}

export interface WalRestoreActionResult {
  readonly ok: boolean;
  readonly restoredFrom: string;
  readonly txRevision: number;
  readonly createdUnixSec: number;
  readonly verifiedInnerFrames: number;
  readonly crc32Hex: string;
}

export interface WalAdminClientOptions {
  readonly baseUrl?: string;
  readonly adminToken?: string;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

export interface WalSnapshotFilenameMeta {
  readonly filename: string;
  readonly revision: number;
  readonly txRevision: number;
  readonly createdUnixSec: number;
  readonly kstFormatted: string;
}

export interface WalAdminClientErrorInit {
  readonly status?: number;
  readonly isAuthError?: boolean;
  readonly isNetworkError?: boolean;
}

export class WalAdminClientError extends Error {
  public readonly status?: number;
  public readonly isAuthError: boolean;
  public readonly isNetworkError: boolean;

  constructor(message: string, init?: WalAdminClientErrorInit) {
    super(message);
    this.name = 'WalAdminClientError';
    this.status = init?.status;
    this.isAuthError = Boolean(init?.isAuthError);
    this.isNetworkError = Boolean(init?.isNetworkError);
  }
}

const DEFAULT_TIMEOUT_MS = 10_000;
const SNAPSHOT_META_PATTERN = /^wal-rev(\d+)-ts(\d+)\.pfws$/;
const SAFE_PFWS_BASENAME_PATTERN = /^[A-Za-z0-9._-]+\.pfws$/;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatUnixSecToKst(unixSec: number): string {
  if (!Number.isFinite(unixSec) || unixSec <= 0) {
    return '시각 확인 전';
  }
  const kstDate = new Date(unixSec * 1000 + KST_OFFSET_MS);
  const year = kstDate.getUTCFullYear();
  const month = pad2(kstDate.getUTCMonth() + 1);
  const day = pad2(kstDate.getUTCDate());
  const hours = pad2(kstDate.getUTCHours());
  const minutes = pad2(kstDate.getUTCMinutes());
  const seconds = pad2(kstDate.getUTCSeconds());
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds} KST`;
}

export function formatByteSizeKo(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  const safeBytes = Math.max(0, bytes);
  if (safeBytes < 1024) {
    return `${Math.round(safeBytes).toLocaleString('ko-KR')} B`;
  }
  const kilobytes = safeBytes / 1024;
  if (kilobytes < 1024) {
    return `${kilobytes.toFixed(1)} KB`;
  }
  const megabytes = kilobytes / 1024;
  if (megabytes < 1024) {
    return `${megabytes.toFixed(1)} MB`;
  }
  const gigabytes = megabytes / 1024;
  return `${gigabytes.toFixed(2)} GB`;
}

export function parseSnapshotFilenameMeta(
  filename: string,
): WalSnapshotFilenameMeta | null {
  if (typeof filename !== 'string') {
    return null;
  }
  const trimmed = filename.trim();
  const match = SNAPSHOT_META_PATTERN.exec(trimmed);
  if (!match) {
    return null;
  }
  const revision = Number.parseInt(match[1]!, 10);
  const createdUnixSec = Number.parseInt(match[2]!, 10);
  if (!Number.isFinite(revision) || !Number.isFinite(createdUnixSec)) {
    return null;
  }
  return {
    filename: trimmed,
    revision,
    txRevision: revision,
    createdUnixSec,
    kstFormatted: formatUnixSecToKst(createdUnixSec),
  };
}

export function validateSnapshotFilename(snapshotFile: string): string {
  if (typeof snapshotFile !== 'string' || snapshotFile.trim().length === 0) {
    throw new WalAdminClientError('복원할 보관본 파일 이름을 선택해 주세요.');
  }
  if (
    snapshotFile.includes('..') ||
    snapshotFile.includes('/') ||
    snapshotFile.includes('\\') ||
    snapshotFile.includes('\0')
  ) {
    throw new WalAdminClientError(
      '경로 탐색 문자가 포함된 보관본 파일 이름은 허용되지 않습니다.',
    );
  }
  const trimmed = snapshotFile.trim();
  if (!SAFE_PFWS_BASENAME_PATTERN.test(trimmed)) {
    throw new WalAdminClientError('유효한 .pfws 보관본 파일 이름만 복원에 사용할 수 있습니다.');
  }
  return trimmed;
}

type JsonRecord = Record<string, unknown>;

function isJsonRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(
  record: JsonRecord,
  keys: readonly string[],
  fallback: string,
): string {
  for (const key of keys) {
    const candidate = record[key];
    if (typeof candidate === 'string') {
      return candidate;
    }
  }
  return fallback;
}

function readNumber(
  record: JsonRecord,
  keys: readonly string[],
  fallback: number,
): number {
  for (const key of keys) {
    const candidate = record[key];
    if (typeof candidate === 'number' && Number.isFinite(candidate)) {
      return candidate;
    }
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      const parsed = Number(candidate);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }
  return fallback;
}

function readBoolean(
  record: JsonRecord,
  keys: readonly string[],
  fallback: boolean,
): boolean {
  for (const key of keys) {
    const candidate = record[key];
    if (typeof candidate === 'boolean') {
      return candidate;
    }
  }
  return fallback;
}

function readStringArray(record: JsonRecord, keys: readonly string[]): string[] {
  for (const key of keys) {
    const candidate = record[key];
    if (Array.isArray(candidate)) {
      return candidate.filter((item): item is string => typeof item === 'string');
    }
  }
  return [];
}

function resolveEndpointUrl(baseUrl: string | undefined, path: string): string {
  const cleanBase = (baseUrl ?? '').trim().replace(/\/+$/, '');
  return `${cleanBase}${path}`;
}

function resolveFetch(customFetch?: typeof fetch): typeof fetch {
  if (customFetch) {
    return customFetch;
  }
  if (typeof globalThis.fetch === 'function') {
    return globalThis.fetch.bind(globalThis);
  }
  throw new WalAdminClientError('현재 실행 환경에서 네트워크 요청 기능을 사용할 수 없습니다.', {
    isNetworkError: true,
  });
}

function buildHeaders(adminToken?: string, hasJsonBody = false): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (hasJsonBody) {
    headers['Content-Type'] = 'application/json';
  }
  const trimmedToken = (adminToken ?? '').trim();
  if (trimmedToken.length > 0) {
    headers.Authorization = `Bearer ${trimmedToken}`;
    headers['x-pilates-admin-token'] = trimmedToken;
  }
  return headers;
}

async function requestWalAdminJson(
  path: string,
  method: 'GET' | 'POST',
  options?: WalAdminClientOptions,
  jsonBody?: JsonRecord,
): Promise<JsonRecord> {
  const fetchFn = resolveFetch(options?.fetchImpl);
  const url = resolveEndpointUrl(options?.baseUrl, path);
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  let response: Response;
  try {
    response = await fetchFn(url, {
      method,
      headers: buildHeaders(options?.adminToken, jsonBody !== undefined),
      body: jsonBody !== undefined ? JSON.stringify(jsonBody) : undefined,
      signal: controller.signal,
    });
  } catch (err: unknown) {
    clearTimeout(timeoutHandle);
    if (err instanceof WalAdminClientError) {
      throw err;
    }
    const isAbort =
      err instanceof Error && (err.name === 'AbortError' || err.message.includes('abort'));
    throw new WalAdminClientError(
      isAbort
        ? 'Cloud Run WAL 응답 시간이 초과되었습니다.'
        : 'Cloud Run WAL 운영 엔드포인트에 연결 대기 중입니다.',
      { isNetworkError: true },
    );
  } finally {
    clearTimeout(timeoutHandle);
  }

  let parsedBody: unknown = null;
  const rawText = await response.text();
  if (rawText.trim().length > 0) {
    try {
      parsedBody = JSON.parse(rawText) as unknown;
    } catch {
      parsedBody = null;
    }
  }

  const record = isJsonRecord(parsedBody) ? parsedBody : {};

  if (!response.ok) {
    const isAuthError = response.status === 401 || response.status === 403;
    const serverMessage = readString(
      record,
      ['error', 'message', 'detail'],
      isAuthError
        ? '관리자 인증 토큰이 필요하거나 일치하지 않습니다.'
        : `WAL 운영 요청을 처리하지 못했습니다 (HTTP ${response.status}).`,
    );
    throw new WalAdminClientError(serverMessage, {
      status: response.status,
      isAuthError,
      isNetworkError: response.status >= 500,
    });
  }

  if (!isJsonRecord(parsedBody)) {
    throw new WalAdminClientError('유효한 JSON 응답을 수신하지 못했습니다.', {
      status: response.status,
    });
  }

  if (record.ok === false) {
    const failureMessage = readString(
      record,
      ['error', 'message', 'detail'],
      'WAL 아카이브 요청이 거부되었습니다.',
    );
    throw new WalAdminClientError(failureMessage, {
      status: response.status,
    });
  }

  return record;
}

export async function fetchWalBackupStatus(
  options?: WalAdminClientOptions,
): Promise<WalAdminStatusResponse> {
  const record = await requestWalAdminJson('/api/v1/wal/status', 'GET', options);
  return {
    ok: readBoolean(record, ['ok'], true),
    engine: readString(record, ['engine'], 'pilates-rust-wal-pfws'),
    txRevision: readNumber(record, ['txRevision', 'tx_revision'], 0),
    activeWalBytes: readNumber(
      record,
      ['activeWalBytes', 'active_wal_bytes', 'walSizeBytes'],
      0,
    ),
    snapshotDir: readString(
      record,
      ['snapshotDir', 'snapshot_dir'],
      '/mnt/wal-archive',
    ),
    compactIntervalSec: readNumber(
      record,
      ['compactIntervalSec', 'compact_interval_sec'],
      300,
    ),
    maxWalBytesBeforeCompact: readNumber(
      record,
      ['maxWalBytesBeforeCompact', 'max_wal_bytes_before_compact'],
      8_388_608,
    ),
    keepLatest: readNumber(record, ['keepLatest', 'keep_latest'], 12),
    adminTokenRequired: readBoolean(
      record,
      ['adminTokenRequired', 'admin_token_required'],
      false,
    ),
    snapshots: readStringArray(record, ['snapshots', 'retainedFiles']),
    latestExists: readBoolean(record, ['latestExists', 'latest_exists'], false),
  };
}

export async function createWalManualSnapshot(
  options?: WalAdminClientOptions,
): Promise<WalSnapshotActionResult> {
  const record = await requestWalAdminJson('/api/v1/wal/snapshot', 'POST', options);
  return {
    ok: readBoolean(record, ['ok'], true),
    snapshotFile: readString(record, ['snapshotFile', 'snapshot_file'], ''),
    txRevision: readNumber(record, ['txRevision', 'tx_revision'], 0),
    createdUnixSec: readNumber(record, ['createdUnixSec', 'created_unix_sec'], 0),
    walPayloadBytes: readNumber(record, ['walPayloadBytes', 'wal_payload_bytes'], 0),
    envelopeBytes: readNumber(record, ['envelopeBytes', 'envelope_bytes'], 0),
    framesBefore: readNumber(record, ['framesBefore', 'frames_before'], 0),
    framesAfter: readNumber(record, ['framesAfter', 'frames_after'], 0),
    crc32Hex: readString(record, ['crc32Hex', 'crc32_hex'], ''),
    retainedSnapshots: readNumber(
      record,
      ['retainedSnapshots', 'retained_snapshots'],
      0,
    ),
  };
}

export async function restoreWalFromSnapshot(
  snapshotFile: string,
  options?: WalAdminClientOptions,
): Promise<WalRestoreActionResult> {
  const validatedSnapshotFile = validateSnapshotFilename(snapshotFile);
  const record = await requestWalAdminJson('/api/v1/wal/restore', 'POST', options, {
    snapshotFile: validatedSnapshotFile,
  });
  return {
    ok: readBoolean(record, ['ok'], true),
    restoredFrom: readString(
      record,
      ['restoredFrom', 'restored_from', 'snapshotFile', 'snapshot_file'],
      validatedSnapshotFile,
    ),
    txRevision: readNumber(record, ['txRevision', 'tx_revision'], 0),
    createdUnixSec: readNumber(record, ['createdUnixSec', 'created_unix_sec'], 0),
    verifiedInnerFrames: readNumber(
      record,
      ['verifiedInnerFrames', 'verified_inner_frames'],
      0,
    ),
    crc32Hex: readString(record, ['crc32Hex', 'crc32_hex'], ''),
  };
}
