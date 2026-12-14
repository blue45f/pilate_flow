#!/usr/bin/env node
/**
 * Pilates Flow Atelier — ₩0 모바일 4:5 기구 카드 5종 + 4초 무음 호흡·리포머 루프 생성기
 *
 * 사용법:
 *   node scripts/generate-mobile-atelier-media.mjs
 *   node scripts/generate-mobile-atelier-media.mjs --nano-reformer /path/to/img.jpg ...
 *   node scripts/generate-mobile-atelier-media.mjs --skip-loop
 *
 * Google Flow / Nano Banana 3 무과금(₩0) 세로 화보가 지정되면 이를 우선 640x800 (4:5)
 * WebP로 최적화하고, 미지정 시 저장소 내 기존 고해상도 스튜디오 화보에서 피사체 중심 크롭한다.
 * 4초 무음 호흡 루프 클립은 로컬 Blender 5.3 + ffmpeg VP9 파이프라인으로 ₩0 생성한다.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const OUTPUT_CARDS_DIR = path.join(REPO_ROOT, 'public/images/atelier-mobile-cards');
const OUTPUT_MEDIA_DIR = path.join(REPO_ROOT, 'public/media/atelier-ambient');
const OUTPUT_LOOP_PATH = path.join(OUTPUT_MEDIA_DIR, 'reformer-breath-loop.webm');

const CARD_SPECS = [
  {
    id: 'reformer',
    flag: '--nano-reformer',
    fallbackSource: path.join(REPO_ROOT, 'public/images/atelier-editorial/reformer-atelier-hero.png'),
    outputFile: 'reformer-portrait.webp',
    position: 'attention',
  },
  {
    id: 'cadillac',
    flag: '--nano-cadillac',
    fallbackSource: path.join(REPO_ROOT, 'public/images/atelier-editorial/cadillac-atelier-hero.png'),
    outputFile: 'cadillac-portrait.webp',
    position: 'attention',
  },
  {
    id: 'chair',
    flag: '--nano-chair',
    fallbackSource: path.join(REPO_ROOT, 'public/images/atelier-editorial/chair-atelier-hero.png'),
    outputFile: 'chair-portrait.webp',
    position: 'attention',
  },
  {
    id: 'barrel',
    flag: '--nano-barrel',
    fallbackSource: path.join(REPO_ROOT, 'public/images/atelier-editorial/barrel-atelier-hero.png'),
    outputFile: 'barrel-portrait.webp',
    position: 'attention',
  },
  {
    id: 'mat',
    flag: '--nano-mat',
    fallbackSource: path.join(REPO_ROOT, 'public/images/atelier-editorial/mat-props-atelier-hero.png'),
    outputFile: 'mat-portrait.webp',
    position: 'attention',
  },
];

function parseArgs(argv) {
  const map = new Map();
  let skipLoop = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--skip-loop') {
      skipLoop = true;
      continue;
    }
    if (arg.startsWith('--') && i + 1 < argv.length) {
      map.set(arg, argv[i + 1]);
      i += 1;
    }
  }
  return { map, skipLoop };
}

async function generatePortraitCards(argMap) {
  fs.mkdirSync(OUTPUT_CARDS_DIR, { recursive: true });
  const results = [];

  for (const spec of CARD_SPECS) {
    const requested = argMap.get(spec.flag);
    const sourcePath =
      requested && fs.existsSync(requested) ? path.resolve(requested) : spec.fallbackSource;
    if (!fs.existsSync(sourcePath)) {
      throw new Error(`Missing editorial source image for ${spec.id}: ${sourcePath}`);
    }

    const outPath = path.join(OUTPUT_CARDS_DIR, spec.outputFile);
    await sharp(sourcePath)
      .resize(640, 800, {
        fit: 'cover',
        position: spec.position,
      })
      .modulate({ saturation: 0.98, brightness: 1.01 })
      .webp({ quality: 82, effort: 6 })
      .toFile(outPath);

    const stat = fs.statSync(outPath);
    const meta = await sharp(outPath).metadata();
    results.push({
      id: spec.id,
      source: requested && fs.existsSync(requested) ? 'nano-banana-3-portrait' : 'studio-editorial-fallback',
      output: path.relative(REPO_ROOT, outPath),
      width: meta.width,
      height: meta.height,
      bytes: stat.size,
    });
  }

  return results;
}

function resolveBinary(candidates) {
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function generateBreathLoopWebm() {
  const blenderBin = resolveBinary([
    '/Users/hjunkim/.local/bin/blender',
    '/Applications/Blender.app/Contents/MacOS/Blender',
  ]);
  const ffmpegBin = resolveBinary(['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/usr/bin/ffmpeg']);
  if (!blenderBin || !ffmpegBin) {
    throw new Error(`Required local media binaries not found (blender=${blenderBin}, ffmpeg=${ffmpegBin})`);
  }

  fs.mkdirSync(OUTPUT_MEDIA_DIR, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pilates-breath-loop-'));
  const halfDir = path.join(tmpDir, 'half');
  const seqDir = path.join(tmpDir, 'seq');
  fs.mkdirSync(halfDir, { recursive: true });
  fs.mkdirSync(seqDir, { recursive: true });

  try {
    const blenderScript = path.join(REPO_ROOT, 'scripts/blender_mcp_atelier_apparatus.py');
    execFileSync(
      blenderBin,
      [
        '--background',
        '--python',
        blenderScript,
        '--',
        '--output-dir',
        'skip',
        '--render-breath-frames-dir',
        halfDir,
      ],
      { stdio: 'pipe' },
    );

    // Mirror 25 half-cycle frames (0..24) into 48 seamless loop frames (0..24..1) @ 12fps = 4.0s
    const halfFrames = fs
      .readdirSync(halfDir)
      .filter((name) => name.endsWith('.png'))
      .sort();
    if (halfFrames.length < 10) {
      throw new Error(`Expected >=10 rendered breath frames, got ${halfFrames.length}`);
    }

    const fullOrder = [...halfFrames, ...halfFrames.slice(1, -1).reverse()];
    fullOrder.forEach((srcName, idx) => {
      const dstName = `frame_${String(idx).padStart(4, '0')}.png`;
      fs.copyFileSync(path.join(halfDir, srcName), path.join(seqDir, dstName));
    });

    const fps = fullOrder.length / 4; // Exact 4.00-second seamless loop
    execFileSync(
      ffmpegBin,
      [
        '-y',
        '-framerate',
        String(fps),
        '-i',
        path.join(seqDir, 'frame_%04d.png'),
        '-vf',
        'minterpolate=fps=24:mi_mode=blend,format=yuv420p',
        '-c:v',
        'libvpx-vp9',
        '-b:v',
        '0',
        '-crf',
        '34',
        '-deadline',
        'good',
        '-cpu-used',
        '2',
        '-row-mt',
        '1',
        '-an',
        OUTPUT_LOOP_PATH,
      ],
      { stdio: 'pipe' },
    );

    const stat = fs.statSync(OUTPUT_LOOP_PATH);
    return {
      output: path.relative(REPO_ROOT, OUTPUT_LOOP_PATH),
      bytes: stat.size,
      halfFrames: halfFrames.length,
      loopFrames: fullOrder.length,
      durationSec: 4.0,
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function main() {
  const { map, skipLoop } = parseArgs(process.argv.slice(2));
  const cards = await generatePortraitCards(map);
  const loop = skipLoop ? null : generateBreathLoopWebm();
  console.log(JSON.stringify({ ok: true, cards, loop }, null, 2));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
