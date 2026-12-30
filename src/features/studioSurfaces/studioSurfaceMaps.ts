import packedMaps from '../../assets/surfaces/oak-leather.rg4.b64?raw';

export const SURFACE_WIDTH = 256;
export const SURFACE_HEIGHT = 64;

export interface StudioSurfaceMip {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array<ArrayBuffer>;
}

// Base64 is bundled into the renderer so the very first frame can use the map,
// even when Canvas2D, image decoding or cross-origin requests are restricted.
let cached: readonly StudioSurfaceMip[] | undefined;

export function getStudioSurfaceMaps(): readonly StudioSurfaceMip[] {
  if (cached) return cached;
  const packed = globalThis.atob(packedMaps.trim());
  if (packed.length !== SURFACE_WIDTH * SURFACE_HEIGHT) {
    throw new Error('Invalid studio surface map length');
  }
  const data = new Uint8Array(packed.length * 2);
  for (let i = 0; i < packed.length; ++i) {
    const pair = packed.charCodeAt(i);
    data[2 * i] = (pair >> 4) * 17;
    data[2 * i + 1] = (pair & 15) * 17;
  }

  // The same linear RG8 pyramid on both backends, including the 2×1 and 1×1 tail.
  let previous: StudioSurfaceMip = { width: SURFACE_WIDTH, height: SURFACE_HEIGHT, data };
  const mips = [previous];
  while (previous.width > 1 || previous.height > 1) {
    const width = Math.max(1, previous.width >> 1);
    const height = Math.max(1, previous.height >> 1);
    const pixels = new Uint8Array(width * height * 2);
    const rowStride = previous.width * 2;
    const rowDelta = previous.height === 1 ? 0 : rowStride;
    for (let y = 0; y < height; ++y) {
      for (let x = 0; x < width; ++x) {
        const base = 2 * y * rowStride + x * 4;
        for (let channel = 0; channel < 2; ++channel) {
          const a = base + channel;
          const b = a + rowDelta;
          pixels[(y * width + x) * 2 + channel] = Math.round(
            (previous.data[a] + previous.data[a + 2] + previous.data[b] + previous.data[b + 2]) / 4,
          );
        }
      }
    }
    previous = { width, height, data: pixels };
    mips.push(previous);
  }
  cached = mips;
  return mips;
}
