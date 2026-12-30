/**
 * Offline transcoder for the CC0 inputs listed in docs/studio-surfaces.md.
 * One byte per texel. No source pixels, sharp or network assets are needed by the browser.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const width = 256;
const height = 64;
const overlap = 8;
const [oak, leather, roughness] = process.argv.slice(2);
if (!oak || !leather || !roughness) {
  throw new Error('Expected Oak Wood Planks, Leather010 Color and Leather010 Roughness JPEGs.');
}

const linear = Float64Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

async function readMap(file, digest, isRoughness = false) {
  const source = await readFile(file);
  if (createHash('sha256').update(source).digest('hex') !== digest) {
    throw new Error('Unexpected CC0 source: ' + file);
  }
  const data = await sharp(source).toColourspace('srgb').removeAlpha().raw().toBuffer();
  return (x, y) => {
    const i = (y * 1024 + x) * 3;
    if (isRoughness) return data[i] / 255;
    return linear[data[i]] * 0.2126 + linear[data[i + 1]] * 0.7152 + linear[data[i + 2]] * 0.0722;
  };
}

const woodLuma = await readMap(
  oak,
  'f715ed3e4346e94f971ef8dd61221ff6cc774886c20f65381e01e1dc0bb0a634',
);
const hideLuma = await readMap(
  leather,
  '66dc4d5b0bec9fe0c1e6394c8eae094d9451a6d16f01f2a812ca8986c924e79f',
);
const rough = await readMap(
  roughness,
  'a9edb46a547146250d4b41e8fa5cd1c74c21789770dc2dfce8fa589b3afe8e6c',
  true,
);

// Blend opposite borders in linear light. The horizontal oak source already tiles.
function tile(sample, tileX) {
  const lerp = (a, b, u) => a + (b - a) * u * u * (3 - 2 * u);
  const row = (x, y) =>
    tileX && x < overlap ? lerp(sample(x + width, y), sample(x, y), x / overlap) : sample(x, y);

  return Float64Array.from({ length: width * height }, (_, i) => {
    const x = i % width;
    const y = Math.floor(i / width);
    return y < overlap ? lerp(row(x, y + height), row(x, y), y / overlap) : row(x, y);
  });
}

function normalize(samples) {
  const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length;
  const variance = samples.reduce((sum, value) => sum + (value - mean) ** 2, 0) / samples.length;
  return samples.map((value) => (value - mean) / Math.sqrt(variance));
}

// Keep a single board and a strip between tufts. Downsample along the grain only.
const board = normalize(
  tile((x, y) => {
    const u = x * 4;
    const v = y + 799;
    return (woodLuma(u, v) + woodLuma(u + 1, v) + woodLuma(u + 2, v) + woodLuma(u + 3, v)) / 4;
  }, false),
);
const hide = normalize(tile((x, y) => hideLuma(x + 144, y + 476), true));
const pore = normalize(tile((x, y) => rough(x + 144, y + 476), true));
// Suppress the broad vertical upholstery seams without smearing pore relief.
// Remove the column bias, then attenuate the local 9x9 average across wrap boundaries.
const combined = hide.map((value, i) => value * 0.54 + pore[i] * 0.46);
const columns = new Float64Array(width);
for (let i = 0; i < combined.length; ++i) columns[i % width] += combined[i] / height;
const residual = combined.map((value, i) => value - columns[i % width]);
const cover = normalize(
  residual.map((value, i) => {
    const x = i % width;
    const y = Math.floor(i / width);
    let sum = 0;
    for (let j = -4; j <= 4; ++j) {
      for (let k = -4; k <= 4; ++k) {
        sum += residual[((y + j + height) % height) * width + ((x + k + width) % width)];
      }
    }
    return value - (sum / 81) * 0.8;
  }),
);

const quantize = (value) => Math.max(0, Math.min(15, Math.round(7.5 + value * 2.7)));
const packed = Buffer.alloc(width * height);
for (let i = 0; i < packed.length; ++i) {
  packed[i] = (quantize(board[i]) << 4) | quantize(cover[i]);
}

const destination = new URL('../../assets/surfaces/', import.meta.url);
await mkdir(destination, { recursive: true });
await writeFile(new URL('oak-leather.rg4.b64', destination), packed.toString('base64') + '\n');
