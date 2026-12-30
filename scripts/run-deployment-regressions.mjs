import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const ledgerPath = new URL('./deployment-regression-baseline.json', import.meta.url);
const testPattern = /\.(?:test|spec)\.[cm]?[jt]sx?$/;
const objectId = /^[a-f0-9]{40}$/;
// The production quality gate uses ubuntu-latest. Never search an inherited PATH.
const gitExecutable = '/usr/bin/git';

function compareCodeUnits(left, right) {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

export function parseTrackedTests(raw) {
  const tracked = new Map();
  for (const entry of raw.split('\0').filter(Boolean)) {
    const match = /^(\d+) ([a-f0-9]{40}) (\d)\t([\s\S]+)$/.exec(entry);
    if (!match) throw new Error('Invalid Git index entry');
    const [, mode, hash, stage, file] = match;
    if (!testPattern.test(file)) continue;
    if (!/^100(?:644|755)$/.test(mode) || stage !== '0' || tracked.has(file)) {
      throw new Error(`Test must be a uniquely tracked regular file: ${file}`);
    }
    tracked.set(file, hash);
  }
  return tracked;
}

function validateLedger(ledger) {
  if (!objectId.test(ledger.baselineCommit) || !Array.isArray(ledger.required) ||
      !Array.isArray(ledger.nodeOnly) || !ledger.unchangedLegacy ||
      typeof ledger.unchangedLegacy !== 'object' || Array.isArray(ledger.unchangedLegacy)) {
    throw new Error('Invalid deployment regression baseline');
  }
  const required = new Set(ledger.required);
  const nodeOnly = new Set(ledger.nodeOnly);
  if (!required.size || required.size !== ledger.required.length ||
      nodeOnly.size !== ledger.nodeOnly.length) {
    throw new Error('Missing or duplicate required deployment regressions');
  }
  for (const [file, hash] of Object.entries(ledger.unchangedLegacy)) {
    if (!testPattern.test(file) || !objectId.test(hash) ||
        required.has(file) || nodeOnly.has(file)) {
      throw new Error(`Invalid legacy test entry: ${file}`);
    }
  }
  return { required, nodeOnly };
}

function validateDiscovery({ tracked, discovered, required, nodeOnly }) {
  for (const file of [...required, ...nodeOnly]) {
    if (!testPattern.test(file) || !tracked.has(file)) {
      throw new Error(`Required deployment regression missing from Git index: ${file}`);
    }
    if (nodeOnly.has(file) && (required.has(file) || discovered.has(file))) {
      throw new Error(`Node-only regression also selected by Vitest: ${file}`);
    }
  }
  for (const file of discovered) {
    if (!tracked.has(file)) throw new Error(`Untracked Vitest regression: ${file}`);
  }

  for (const file of tracked.keys()) {
    // Never silently accept a configuration exclusion for a tracked test suite.
    if (!nodeOnly.has(file) && !discovered.has(file)) {
      throw new Error(`Tracked Vitest regression not discovered: ${file}`);
    }
  }
}

export function selectTests({ ledger, tracked, discovered, modified = new Set() }) {
  const { required, nodeOnly } = validateLedger(ledger);
  validateDiscovery({ tracked, discovered, required, nodeOnly });

  const vitest = [...tracked]
    .filter(([file, hash]) => !nodeOnly.has(file) &&
      (required.has(file) || modified.has(file) || ledger.unchangedLegacy[file] !== hash))
    .map(([file]) => file)
    .toSorted(compareCodeUnits);
  if (!vitest.length) throw new Error('No Vitest deployment regressions selected');
  return { vitest, node: [...nodeOnly].toSorted(compareCodeUnits) };
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function main() {
  const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8'));
  const options = { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 };
  const tracked = parseTrackedTests(execFileSync(gitExecutable, ['ls-files', '--stage', '-z'], options));
  const modified = new Set(execFileSync(gitExecutable, ['ls-files', '--modified', '-z'], options)
    .split('\0').filter(Boolean));
  const require = createRequire(import.meta.url);
  const vitestCli = path.join(path.dirname(require.resolve('vitest/package.json')), 'vitest.mjs');
  const raw = JSON.parse(execFileSync(process.execPath, [vitestCli, 'list', '--filesOnly', '--json'], options));
  if (!Array.isArray(raw) || raw.some((entry) => typeof entry.file !== 'string')) {
    throw new Error('Invalid Vitest file discovery');
  }
  const normalized = raw.map(({ file }) => path.relative(root, path.resolve(root, file)).split(path.sep).join('/'));
  const discovered = new Set(normalized);
  if (discovered.size !== normalized.length) throw new Error('Duplicate Vitest discovered files');
  const selected = selectTests({ ledger, tracked, discovered, modified });
  console.log(`Deployment regressions: ${selected.vitest.length} Vitest + ${selected.node.length} Node suites (${tracked.size - selected.vitest.length - selected.node.length} unchanged legacy suites not yet promoted).`);
  for (const file of [...selected.vitest, ...selected.node]) console.log(`  ${file}`);
  if (process.argv.includes('--list')) return;
  if (selected.node.length) run(process.execPath, ['--test', ...selected.node]);
  run(process.execPath, [vitestCli, 'run', ...selected.vitest]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
