import { afterEach, describe, expect, it, vi } from 'vitest';
import { getStudioSurfaceMaps } from './studioSurfaceMaps';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('CC0 studio surface maps', () => {
  it('decodes once on a cold start without a network, image decoder or pixel readback', () => {
    const unavailable = vi.fn(() => {
      throw new Error('Restricted canvas');
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(unavailable);
    vi.stubGlobal('fetch', unavailable);
    vi.stubGlobal('createImageBitmap', unavailable);
    const decode = vi.spyOn(globalThis, 'atob');
    const maps = getStudioSurfaceMaps();
    expect(getStudioSurfaceMaps()).toBe(maps);
    expect(decode).toHaveBeenCalledTimes(1);
    expect(unavailable).not.toHaveBeenCalled();
    expect(maps.map(({ width, height }) => [width, height])).toEqual([
      [256, 64],
      [128, 32],
      [64, 16],
      [32, 8],
      [16, 4],
      [8, 2],
      [4, 1],
      [2, 1],
      [1, 1],
    ]);
    expect(maps.reduce((sum, mip) => sum + mip.data.byteLength, 0)).toBe(43694);
  });

  it('retains distinct grain and pores and suppresses the broad seams of the original upholstery', () => {
    const [base] = getStudioSurfaceMaps();
    const board = new Set<number>();
    const cover = new Set<number>();
    const columns = new Float32Array(base.width);
    let covariance = 0;
    for (let i = 0; i < base.data.length; i += 2) {
      board.add(base.data[i]);
      cover.add(base.data[i + 1]);
      columns[(i / 2) % base.width] += base.data[i + 1] / base.height;
      covariance += (base.data[i] - 127.5) * (base.data[i + 1] - 127.5);
    }
    expect(board.size).toBe(16);
    expect(cover.size).toBe(16);
    expect(Math.max(...columns) - Math.min(...columns)).toBeLessThan(24);
    expect(Math.abs(covariance) / (base.width * base.height)).toBeLessThan(180);
  });

  it('averages both channels independently through the last single-row mips', () => {
    const levels = getStudioSurfaceMaps();
    for (let level = 1; level < levels.length; ++level) {
      const parent = levels[level - 1];
      const child = levels[level];
      const expected = new Uint8Array(child.width * child.height * 2);
      for (let i = 0; i < expected.length; i++) {
        const p = Math.floor(i / 2);
        const row = Math.floor(p / child.width) * 2;
        const col = (p % child.width) * 2;
        let sum = 0;
        for (const y of [row, Math.min(row + 1, parent.height - 1)]) {
          for (const x of [col, col + 1]) sum += parent.data[(y * parent.width + x) * 2 + (i % 2)];
        }
        expected[i] = Math.round(sum / 4);
      }
      expect(child.data).toEqual(expected);
    }
    for (const average of levels.at(-1)!.data) {
      expect(average).toBeGreaterThanOrEqual(124);
      expect(average).toBeLessThanOrEqual(131);
    }
  });
});
