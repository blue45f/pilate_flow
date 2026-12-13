#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const manifestPath = path.join(projectRoot, 'crates', 'pilates-wasm-core', 'Cargo.toml');
const outDir = path.join(projectRoot, 'public', 'wasm');
const targetDir = '/tmp/pf-wasm64-build';

const env = {
  ...process.env,
  RUSTUP_HOME: process.env.RUSTUP_HOME || '/Users/hjunkim/.rustup',
  CARGO_HOME: process.env.CARGO_HOME || '/Users/hjunkim/.cargo',
  CARGO_TARGET_DIR: targetDir,
  RUSTFLAGS: '-C opt-level=s -C panic=abort -C strip=symbols -C target-feature=+simd128,+bulk-memory',
  PATH: `/Users/hjunkim/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || ''}`,
};

fs.mkdirSync(outDir, { recursive: true });

console.log('[build-wasm64] Compiling 64-bit WASM64 (wasm64-unknown-unknown + SIMD128)...');
execFileSync(
  'cargo',
  [
    '+nightly',
    'build',
    '--manifest-path',
    manifestPath,
    '--target',
    'wasm64-unknown-unknown',
    '-Z',
    'build-std=core,panic_abort',
    '--release',
    '--offline',
  ],
  { cwd: projectRoot, env, stdio: 'inherit' },
);

console.log('[build-wasm64] Compiling 32-bit WASM32 fallback (wasm32-unknown-unknown + SIMD128)...');
execFileSync(
  'cargo',
  [
    'build',
    '--manifest-path',
    manifestPath,
    '--target',
    'wasm32-unknown-unknown',
    '--release',
    '--offline',
  ],
  { cwd: projectRoot, env, stdio: 'inherit' },
);

const artifacts = [
  {
    label: 'WASM64 (Memory64 + SIMD128)',
    src: path.join(targetDir, 'wasm64-unknown-unknown', 'release', 'pilates_wasm_core.wasm'),
    dst: path.join(outDir, 'pilates_core_wasm64.wasm'),
  },
  {
    label: 'WASM32 (SIMD128 Universal Fallback)',
    src: path.join(targetDir, 'wasm32-unknown-unknown', 'release', 'pilates_wasm_core.wasm'),
    dst: path.join(outDir, 'pilates_core_wasm32.wasm'),
  },
];

for (const item of artifacts) {
  const bytes = fs.readFileSync(item.src);
  if (
    bytes.length < 8 ||
    bytes[0] !== 0x00 ||
    bytes[1] !== 0x61 ||
    bytes[2] !== 0x73 ||
    bytes[3] !== 0x6d
  ) {
    throw new Error(`Invalid WebAssembly binary magic header in ${item.src}`);
  }
  fs.copyFileSync(item.src, item.dst);
  const sha256 = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  console.log(
    `[build-wasm64] ${item.label}: ${(bytes.length / 1024).toFixed(2)} KB (${bytes.length} B) sha256=${sha256} -> ${path.relative(projectRoot, item.dst)}`,
  );
}
