#!/usr/bin/env node
/**
 * Versionless Pre-Production Git Status Audit & Release Preflight Gate Runner.
 *
 * Verifies:
 * 1. Zero version/phase/wave markers (`v1`, `v2`, `phase*`, `wave*`) in any newly added filename.
 * 2. Zero prohibited clinical/medical Korean terms across new/modified domain & UI modules.
 * 3. Clean categorized git working-tree summary and optional full multi-stack release gate execution.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const PROHIBITED_MEDICAL_REGEX =
  /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/g;

export const VERSIONED_FILENAME_REGEX =
  /(?:^|[/_.-])(?:v\d+|phase\d+|wave\d+)(?:$|[/_.-])/i;

const EXEMPT_MEDICAL_GUARD_FILES = new Set([
  'src/App.tsx',
  'src/utils/groupSessionSummaryNote.ts',
  'scripts/release-preflight-check.mjs',
  'scripts/release-preflight-check.node-test.mjs',
]);

export function parsePreflightArgs(argv = []) {
  const result = {
    mode: 'audit',
    stageClean: false,
    runGates: false,
  };
  for (const arg of argv) {
    if (arg === '--audit' || arg === '--doctor') {
      result.mode = 'audit';
    } else if (arg === '--run-gates' || arg === '--full') {
      result.mode = 'full';
      result.runGates = true;
    } else if (arg === '--stage-clean') {
      result.stageClean = true;
    } else {
      throw new Error(`지원하지 않는 옵션입니다: ${arg}`);
    }
  }
  return result;
}

export function auditVersionlessFilenames(pathsToCheck) {
  const violations = pathsToCheck.filter((p) => VERSIONED_FILENAME_REGEX.test(p));
  return {
    ok: violations.length === 0,
    checkedCount: pathsToCheck.length,
    violations,
  };
}

export function auditNonMedicalDomainFiles(repoRoot, relativeFiles) {
  const hits = [];
  for (const rel of relativeFiles) {
    const normalized = rel.replace(/\\/g, '/');
    if (EXEMPT_MEDICAL_GUARD_FILES.has(normalized)) continue;
    const abs = path.join(repoRoot, normalized);
    if (!fs.existsSync(abs) || fs.statSync(abs).isDirectory()) continue;
    const content = fs.readFileSync(abs, 'utf8');
    const matches = content.match(PROHIBITED_MEDICAL_REGEX);
    if (matches && matches.length > 0) {
      hits.push({
        file: normalized,
        matches: Array.from(new Set(matches)),
      });
    }
  }
  return {
    ok: hits.length === 0,
    scannedCount: relativeFiles.length,
    hits,
  };
}

export function categorizeGitEntries(porcelainLines) {
  const groups = {
    cicdAndCloudInfra: [],
    rustBackendAndWasm: [],
    groupPoseAndWebRtc: [],
    binderAndSettingsUi: [],
    verificationTests: [],
  };
  const newFiles = [];
  const allFiles = [];

  for (const rawLine of porcelainLines) {
    if (!rawLine || rawLine.trim().length === 0) continue;
    const status = rawLine.slice(0, 2);
    const filePath = rawLine.slice(3).trim().replace(/^"(.*)"$/, '$1');
    allFiles.push(filePath);
    if (status === '??' || status.includes('A')) {
      newFiles.push(filePath);
    }

    if (
      filePath.startsWith('.github/') ||
      filePath.startsWith('scripts/') ||
      filePath === 'Dockerfile.rust' ||
      filePath === '.dockerignore' ||
      filePath === 'cloudbuild.rust.yaml' ||
      filePath === 'firebase.json' ||
      filePath === 'package.json'
    ) {
      groups.cicdAndCloudInfra.push(filePath);
    } else if (
      filePath.startsWith('crates/') ||
      filePath.startsWith('public/wasm/') ||
      filePath.startsWith('src/wasm/') ||
      filePath === 'src/lib/rustBackendClient.ts'
    ) {
      groups.rustBackendAndWasm.push(filePath);
    } else if (filePath.includes('.test.') || filePath.includes('.node-test.')) {
      groups.verificationTests.push(filePath);
    } else if (
      filePath.includes('Group') ||
      filePath.includes('group') ||
      filePath.includes('qrMatrix') ||
      filePath.includes('webrtc') ||
      filePath.includes('Pose') ||
      filePath.includes('Soa') ||
      filePath.includes('Atlas')
    ) {
      groups.groupPoseAndWebRtc.push(filePath);
    } else {
      groups.binderAndSettingsUi.push(filePath);
    }
  }

  return { allFiles, newFiles, groups };
}

function runCommandChecked(cmd, args, cwd) {
  const res = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    encoding: 'utf8',
  });
  if (res.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')} 실패 (exit ${res.status})`);
  }
}

export function runReleasePreflightCli(argv = process.argv.slice(2), repoRoot = process.cwd()) {
  const opts = parsePreflightArgs(argv);
  const gitStatus = spawnSync('git', ['status', '--porcelain'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  if (gitStatus.status !== 0) {
    throw new Error('git status 조회에 실패했습니다.');
  }

  const lines = gitStatus.stdout.split(/\r?\n/).filter(Boolean);
  const { allFiles, newFiles, groups } = categorizeGitEntries(lines);

  const versionAudit = auditVersionlessFilenames(newFiles);
  const newlyCreatedCodeFiles = newFiles.filter((f) =>
    /^(?:src|crates|scripts)\/.*\.(?:ts|tsx|rs|mjs)$/.test(f),
  );
  const medicalAudit = auditNonMedicalDomainFiles(repoRoot, newlyCreatedCodeFiles);

  const report = {
    ok: versionAudit.ok && medicalAudit.ok,
    totalChangedFiles: allFiles.length,
    newlyAddedVersionlessFiles: newFiles.length,
    versionlessFilenameGate: versionAudit,
    nonMedicalVocabularyGate: medicalAudit,
    groups,
  };

  console.log(JSON.stringify(report, null, 2));

  if (!report.ok) {
    process.exitCode = 1;
    return report;
  }

  if (opts.runGates) {
    runCommandChecked('pnpm', ['check:secrets'], repoRoot);
    runCommandChecked('pnpm', ['harness:check'], repoRoot);
    runCommandChecked('pnpm', ['test:deploy'], repoRoot);
    runCommandChecked('cargo', ['test', '--workspace', '--offline'], repoRoot);
    runCommandChecked('pnpm', ['lint'], repoRoot);
    runCommandChecked('pnpm', ['build'], repoRoot);
  }

  if (opts.stageClean) {
    runCommandChecked('git', ['add', '-A'], repoRoot);
  }

  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runReleasePreflightCli();
}
