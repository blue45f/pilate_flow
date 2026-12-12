import React, { useCallback, useEffect, useState } from 'react';
import {
  detectBestGpuAcceleratorTier,
  runFullHardwareBenchmark,
  type ActiveGpuAcceleratorTier,
  type HardwareBenchmarkReport,
} from '../gpu/webgpuComputeSkinningEngine';
import {
  commitSequenceToRustDb,
  probeRustBackendHealth,
  readLocalRustWalStats,
  type RustBackendHealth,
} from '../lib/rustBackendClient';
import {
  getPilatesWasmStatus,
  initPilatesWasm64Bridge,
  type PilatesWasmStatus,
} from '../wasm/pilatesWasm64Bridge';

export interface Wasm64GpuRustTelemetryHudProps {
  readonly compact?: boolean;
  readonly catalogCount?: number;
  readonly lastSoaQueryMs?: number;
}

function formatWasmBadgeLabel(status: PilatesWasmStatus): string {
  if (status.tier === 'wasm64') {
    return 'WASM64 (64비트 메모리 · SIMD128)';
  }
  if (status.tier === 'wasm32') {
    return 'WASM32 초경량 코어 (SIMD128)';
  }
  return 'TypedArray 무할당 폴백';
}

function formatGpuBadgeLabel(tier: ActiveGpuAcceleratorTier): string {
  if (tier === 'webgpu-compute-64') {
    return 'WebGPU 컴퓨트 풀가동 (64-워크그룹)';
  }
  if (tier === 'webgl2-hardware') {
    return 'WebGL2 하드웨어 가속';
  }
  return '소프트웨어 캔버스';
}

function formatRustDbLabel(health: RustBackendHealth | null): string {
  if (health?.mode === 'rust-native-server') {
    return 'Rust 네이티브 서버 (WAL-MVCC)';
  }
  return '브라우저 내장 Rust WASM-WAL DB';
}

export const Wasm64GpuRustTelemetryHud: React.FC<Wasm64GpuRustTelemetryHudProps> = ({
  compact = false,
  catalogCount = 3008,
  lastSoaQueryMs,
}) => {
  const [wasmStatus, setWasmStatus] = useState<PilatesWasmStatus>(() => getPilatesWasmStatus());
  const [gpuTier, setGpuTier] = useState<ActiveGpuAcceleratorTier>(() =>
    detectBestGpuAcceleratorTier(),
  );
  const [rustHealth, setRustHealth] = useState<RustBackendHealth | null>(null);
  const [walStats, setWalStats] = useState(() => readLocalRustWalStats());
  const [benchReport, setBenchReport] = useState<HardwareBenchmarkReport | null>(null);
  const [runningBench, setRunningBench] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const ws = await initPilatesWasm64Bridge();
      const rh = await probeRustBackendHealth();
      if (!cancelled) {
        setWasmStatus(ws);
        setRustHealth(rh);
        setWalStats(readLocalRustWalStats());
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRunBenchmark = useCallback(async () => {
    setRunningBench(true);
    try {
      const report = await runFullHardwareBenchmark(4096);
      await commitSequenceToRustDb({
        id: 'seq-atelier-accel-check',
        title: '아틀리에 초고속 가속 무결성 스냅샷',
        apparatus: 'reformer',
        targetMinutes: 50,
        stepIds: ['footwork-parallel', 'hundred-flow', 'mermaid-cooldown'],
        springs: ['2R 1B', '1R', '1B'],
      });
      const latestHealth = await probeRustBackendHealth();
      setWasmStatus(getPilatesWasmStatus());
      setGpuTier(report.activeGpuTier);
      setRustHealth(latestHealth);
      setWalStats(readLocalRustWalStats());
      setBenchReport(report);
    } finally {
      setRunningBench(false);
    }
  }, []);

  if (compact) {
    return (
      <div
        className="atelier-accel-strip"
        data-testid="wasm64-gpu-rust-hud-compact"
        role="status"
        aria-label="초고속 하드웨어 및 Rust 엔진 가동 상태"
      >
        <span className="atelier-accel-strip__pill">{formatWasmBadgeLabel(wasmStatus)}</span>
        <span className="atelier-accel-strip__pill">{formatGpuBadgeLabel(gpuTier)}</span>
        <span className="atelier-accel-strip__pill">{formatRustDbLabel(rustHealth)}</span>
        {typeof lastSoaQueryMs === 'number' && (
          <span className="atelier-accel-strip__metric">
            {catalogCount.toLocaleString('ko-KR')}종 SoA 검색 {lastSoaQueryMs.toFixed(2)}ms
          </span>
        )}
      </div>
    );
  }

  return (
    <section
      className="atelier-accel-hud"
      data-testid="wasm64-gpu-rust-hud"
      aria-label="초고속 WASM64 · WebGPU · Rust WAL-MVCC 가속 엔진 상태"
    >
      <div className="atelier-accel-hud__header">
        <div>
          <span className="atelier-accel-hud__eyebrow">초경량 시스템 아키텍처</span>
          <h4 className="atelier-accel-hud__title">
            Rust WAL-MVCC · WASM64 SIMD128 · WebGPU 64-워크그룹 가속기
          </h4>
        </div>
        <button
          type="button"
          className="atelier-accel-hud__bench-btn"
          data-testid="run-wasm64-gpu-benchmark-btn"
          disabled={runningBench}
          onClick={() => {
            void handleRunBenchmark();
          }}
        >
          {runningBench
            ? '하드웨어 연산 측정 중...'
            : '고성능 스키닝 · 스프링 최적화 벤치마크 측정'}
        </button>
      </div>

      <div className="atelier-accel-hud__grid">
        <div className="atelier-accel-hud__card">
          <span className="atelier-accel-hud__label">프론트 연산 코어</span>
          <strong className="atelier-accel-hud__value">{formatWasmBadgeLabel(wasmStatus)}</strong>
          <span className="atelier-accel-hud__sub">
            {wasmStatus.ready
              ? `정적 스크래치 ${(wasmStatus.scratchBytes / 1024).toFixed(0)} KB · 바이너리 ${(wasmStatus.binaryBytes / 1024).toFixed(1)} KB`
              : `${catalogCount.toLocaleString('ko-KR')}종 SoA 비트마스크 무할당 인덱스 활성`}
          </span>
        </div>

        <div className="atelier-accel-hud__card">
          <span className="atelier-accel-hud__label">3D GPU 가속기</span>
          <strong className="atelier-accel-hud__value">{formatGpuBadgeLabel(gpuTier)}</strong>
          <span className="atelier-accel-hud__sub">
            {benchReport
              ? `${benchReport.adapterLabel} · 영구 VRAM 스토리지 풀링`
              : '21-본 LBS · 쿼터니언 부피 보존 · 9존 근육 히트맵'}
          </span>
        </div>

        <div className="atelier-accel-hud__card">
          <span className="atelier-accel-hud__label">백엔드 · DB 엔진</span>
          <strong className="atelier-accel-hud__value">{formatRustDbLabel(rustHealth)}</strong>
          <span className="atelier-accel-hud__sub">
            기록된 트랜잭션 {Math.max(rustHealth?.walFrames ?? 0, walStats.totalFrames)}건 · CRC32
            무결성 검증 완료 ({walStats.crcVerifiedFrames}건)
          </span>
        </div>
      </div>

      {benchReport && (
        <div
          className="atelier-accel-hud__report"
          data-testid="wasm64-gpu-benchmark-report"
          aria-live="polite"
        >
          <span>
            4,096 정점 스키닝: <strong>{benchReport.frameTimeMs.toFixed(2)} ms</strong> (
            {benchReport.verticesPerSec.toLocaleString('ko-KR')} 정점/초)
          </span>
          <span>
            스프링 전환 최소화: <strong>{benchReport.springBeforeTransitions}회</strong>에서{' '}
            <strong>{benchReport.springAfterTransitions}회</strong>로 단축
          </span>
          <span>
            WAL 최신 체크섬: <strong>0x{walStats.lastCrc32Hex}</strong>
          </span>
        </div>
      )}
    </section>
  );
};

export default Wasm64GpuRustTelemetryHud;
