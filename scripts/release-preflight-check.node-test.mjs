import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  auditNonMedicalDomainFiles,
  auditVersionlessFilenames,
  categorizeGitEntries,
  parsePreflightArgs,
} from './release-preflight-check.mjs';

test('parsePreflightArgs defaults safely to non-mutating audit mode and rejects unknown flags', () => {
  assert.deepEqual(parsePreflightArgs([]), {
    mode: 'audit',
    stageClean: false,
    runGates: false,
  });
  assert.deepEqual(parsePreflightArgs(['--run-gates', '--stage-clean']), {
    mode: 'full',
    stageClean: true,
    runGates: true,
  });
  assert.throws(() => parsePreflightArgs(['--force-push']), /지원하지 않는 옵션/);
});

test('auditVersionlessFilenames passes clean versionless files and flags v1/v2/phase/wave markers', () => {
  const clean = auditVersionlessFilenames([
    'crates/pilates-rust-server/src/webrtc_signaling.rs',
    'src/utils/webrtcSignalingClient.ts',
    'src/utils/groupObservationHistoryAnalytics.ts',
    'src/components/GroupObservationHistoryPanel.tsx',
    'scripts/release-preflight-check.mjs',
  ]);
  assert.equal(clean.ok, true);
  assert.deepEqual(clean.violations, []);

  const dirty = auditVersionlessFilenames([
    'src/utils/signaling_v2.ts',
    'src/components/Binder_phase4.tsx',
    'scripts/wave21.mjs',
  ]);
  assert.equal(dirty.ok, false);
  assert.equal(dirty.violations.length, 3);
});

test('auditNonMedicalDomainFiles flags prohibited clinical Korean terms and passes Pilates teaching cues', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-rel-audit-'));
  try {
    fs.writeFileSync(
      path.join(tmpDir, 'cleanCue.ts'),
      'export const cue = "2번 기구 좌우 균형 평균 89.4점 · 골반 수평 정렬 관찰 및 호흡 템포 가이드";',
      'utf8',
    );
    fs.writeFileSync(
      path.join(tmpDir, 'badClinical.ts'),
      'export const bad = "환자 척추 교정 및 통증 제거 처방";',
      'utf8',
    );

    assert.equal(auditNonMedicalDomainFiles(tmpDir, ['cleanCue.ts']).ok, true);
    const failed = auditNonMedicalDomainFiles(tmpDir, ['cleanCue.ts', 'badClinical.ts']);
    assert.equal(failed.ok, false);
    assert.equal(failed.hits.length, 1);
    assert.equal(failed.hits[0].file, 'badClinical.ts');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('categorizeGitEntries groups porcelain lines into release tracks accurately', () => {
  const grouped = categorizeGitEntries([
    ' M .github/workflows/deploy-production.yml',
    '?? crates/pilates-rust-server/src/webrtc_signaling.rs',
    '?? src/utils/webrtcSignalingClient.ts',
    ' M src/components/ClassBinderView.tsx',
    '?? src/test/cloudRunGroupPoseAndWalBackup.test.tsx',
  ]);
  assert.equal(grouped.allFiles.length, 5);
  assert.equal(grouped.newFiles.length, 3);
  assert.equal(grouped.groups.cicdAndCloudInfra.length, 1);
  assert.equal(grouped.groups.rustBackendAndWasm.length, 1);
  assert.equal(grouped.groups.groupPoseAndWebRtc.length, 1);
  assert.equal(grouped.groups.binderAndSettingsUi.length, 1);
  assert.equal(grouped.groups.verificationTests.length, 1);
});
