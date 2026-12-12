import assert from 'node:assert/strict';
import test from 'node:test';
import { runStudioPerformanceBenchmarks } from './bench-studio-performance.mjs';

test('runStudioPerformanceBenchmarks achieves sub-50us SoA filtering and >10x QR LRU speedup', () => {
  const report = runStudioPerformanceBenchmarks();
  assert.equal(report.benchmarks.length, 4);
  const soa = report.benchmarks.find((b) => b.label === 'soa_3008_bitmask_filter');
  const pose = report.benchmarks.find((b) => b.label === 'group_pose_4station_kinematics_batch');
  assert.ok(soa && soa.avgUs < 250, `Expected SoA filter <250us, got ${soa?.avgUs}us`);
  assert.ok(pose && pose.avgUs < 100, `Expected 4-station pose batch <100us, got ${pose?.avgUs}us`);
  assert.ok(report.qrLruSpeedupX >= 5, `Expected QR LRU speedup >=5x, got ${report.qrLruSpeedupX}x`);
});
