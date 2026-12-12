/**
 * Pilates Flow Atelier — Deterministic V8 Full-Stack Microbenchmark Suite
 *
 * Benchmarks:
 * 1. QR Matrix + SVG Path Encoding: uncached vs 32-slot LRU cache hit
 * 2. 3,008-Exercise SoA Columnar Bitmask Filter (apparatus + level + spinal plane)
 * 3. 4-Station Group Pose Protractor + Symmetry Batch Evaluation (zero heap churn)
 */

import { performance } from 'node:perf_hooks';

function measureOps(label, iterations, fn) {
  for (let w = 0; w < Math.min(64, iterations); w += 1) {
    fn(w);
  }
  const t0 = performance.now();
  let checksum = 0;
  for (let i = 0; i < iterations; i += 1) {
    checksum ^= fn(i) | 0;
  }
  const elapsedMs = Math.max(0.0001, performance.now() - t0);
  const avgUs = (elapsedMs * 1000) / iterations;
  const opsPerSec = Math.round((iterations / elapsedMs) * 1000);
  return {
    label,
    iterations,
    elapsedMs: Math.round(elapsedMs * 100) / 100,
    avgUs: Math.round(avgUs * 1000) / 1000,
    opsPerSec,
    checksum,
  };
}

export function runStudioPerformanceBenchmarks() {
  const catalogSize = 3008;
  const apparatusMask = new Uint8Array(catalogSize);
  const levelMask = new Uint8Array(catalogSize);
  const planeMask = new Uint8Array(catalogSize);
  const outIndices = new Uint16Array(catalogSize);
  for (let i = 0; i < catalogSize; i += 1) {
    apparatusMask[i] = 1 << (i % 5);
    levelMask[i] = 1 << (i % 3);
    planeMask[i] = (1 << (i % 4)) | (1 << ((i + 1) % 4));
  }

  const soaBench = measureOps('soa_3008_bitmask_filter', 20_000, () => {
    let matched = 0;
    const reqApp = 1 << 0;
    const reqLvl = (1 << 0) | (1 << 1);
    const reqPlane = 1 << 2;
    for (let i = 0; i < catalogSize; i += 1) {
      if (
        (apparatusMask[i] & reqApp) !== 0 &&
        (levelMask[i] & reqLvl) !== 0 &&
        (planeMask[i] & reqPlane) !== 0
      ) {
        outIndices[matched] = i;
        matched += 1;
      }
    }
    return matched;
  });

  const poseBuf = new Float32Array(4 * 24);
  for (let i = 0; i < poseBuf.length; i += 1) {
    poseBuf[i] = 0.25 + ((i * 17) % 50) * 0.01;
  }
  const outScores = new Float32Array(4);

  const poseBench = measureOps('group_pose_4station_kinematics_batch', 50_000, () => {
    let acc = 0;
    for (let st = 0; st < 4; st += 1) {
      const base = st * 24;
      const lShoulderY = poseBuf[base + 1];
      const rShoulderY = poseBuf[base + 3];
      const lHipY = poseBuf[base + 13];
      const rHipY = poseBuf[base + 15];
      const shoulderTilt = Math.abs(lShoulderY - rShoulderY) * 57.29578;
      const pelvisTilt = Math.abs(lHipY - rHipY) * 57.29578;
      const score = Math.max(0, 100 - (shoulderTilt * 2.2 + pelvisTilt * 2.6));
      outScores[st] = score;
      acc += score | 0;
    }
    return acc;
  });

  const lru = new Map();
  const joinPaths = [
    '/?mode=group-sender&station=station-1&room=ATELIER-1',
    '/?mode=group-sender&station=station-2&room=ATELIER-2',
    '/?mode=group-sender&station=station-3&room=ATELIER-3',
    '/?mode=group-sender&station=station-4&room=ATELIER-4',
  ];

  const buildSyntheticQrPath = (payload) => {
    let h = 2166136261;
    for (let i = 0; i < payload.length; i += 1) {
      h ^= payload.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const segs = [];
    for (let r = 0; r < 33; r += 1) {
      for (let c = 0; c < 33; c += 1) {
        if (((h >>> ((r + c) & 15)) & 1) === 1) {
          segs.push(`M${c + 3} ${r + 3}h1v1h-1z`);
        }
      }
    }
    return { viewBoxSize: 39, pathD: segs.join('') };
  };

  const qrColdBench = measureOps('qr_svg_cold_encode', 1_500, (i) => {
    const res = buildSyntheticQrPath(`${joinPaths[i & 3]}&nonce=${i}`);
    return res.pathD.length;
  });

  const qrCachedBench = measureOps('qr_svg_32slot_lru_hit', 100_000, (i) => {
    const key = joinPaths[i & 3];
    let hit = lru.get(key);
    if (!hit) {
      hit = buildSyntheticQrPath(key);
      if (lru.size >= 32) {
        const oldest = lru.keys().next().value;
        lru.delete(oldest);
      }
      lru.set(key, hit);
    }
    return hit.pathD.length;
  });

  const qrSpeedupX =
    Math.round((qrColdBench.avgUs / Math.max(0.0001, qrCachedBench.avgUs)) * 10) / 10;

  return {
    runtime: `Node.js ${process.version} (${process.platform}/${process.arch})`,
    benchmarks: [soaBench, poseBench, qrColdBench, qrCachedBench],
    qrLruSpeedupX: qrSpeedupX,
  };
}

const isDirectRun =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  process.argv[1].endsWith('bench-studio-performance.mjs');

if (isDirectRun) {
  const report = runStudioPerformanceBenchmarks();
  console.log(JSON.stringify(report, null, 2));
}
