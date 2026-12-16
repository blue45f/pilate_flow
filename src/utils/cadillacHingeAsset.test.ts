import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseApparatusDynamicGlb } from './apparatusDynamicGlbLoader';

const ATELIER_ASSET_DIR = resolve(process.cwd(), 'public/models/atelier');

describe('캐딜락 푸시스루 바와 캐노피 연결', () => {
  it.each(['apparatus/cadillac.glb', 'pilates_atelier_apparatus_suite.glb'])(
    '%s에서 바 피벗을 옮기지 않고 양쪽 힌지를 고정 프레임에 연결한다',
    (assetPath) => {
      const bytes = readFileSync(resolve(ATELIER_ASSET_DIR, assetPath));
      const asset = parseApparatusDynamicGlb(Uint8Array.from(bytes).buffer);
      const pivot = asset.pivots.get('cadillac_ptb');
      expect(pivot).toMatchObject({ pivot: [-0.62, 0, 1.94], axis: '+Y', localOrigin: 'pivot' });
      const frame = asset.nodes.get('cadillac_frame');
      expect(frame).toBeDefined();

      for (const sign of [-1, 1]) {
        const nearbyHeights: number[] = [];
        for (const { positionsZup } of frame?.primitives ?? []) {
          for (let index = 0; index < positionsZup.length; index += 3) {
            const [x, y, z] = positionsZup.subarray(index, index + 3);
            if (x === undefined || y === undefined || z === undefined) continue;
            if (Math.abs(x + 0.62) <= 0.027 && Math.abs(y - sign * 0.32) <= 0.026) {
              nearbyHeights.push(z);
            }
          }
        }
        // At each hinge, the fixed frame spans from the moving bar shaft into the upper rail.
        expect(nearbyHeights.some((height) => Math.abs(height - 1.94) <= 0.001)).toBe(true);
        expect(nearbyHeights.some((height) => Math.abs(height - 1.98) <= 0.001)).toBe(true);
      }
    },
  );
});
