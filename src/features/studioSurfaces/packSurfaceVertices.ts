import {
  writeStudioCorner,
  type StudioSurfaceFrame,
  type StudioSurfaceSpan,
} from './studioSurfaceFrame';

export const FLOATS_PER_VERTEX = 16;

/** Shared worker and inline SIMD stream writer. No GPU or map import in the worker. */
export function writePackedStudioVertices(
  outBuf: Float32Array,
  startV: number,
  packedQuadsOut: Float32Array,
  safeQuads: number,
  quadMatIn?: Float32Array,
  surfaceSpans?: readonly StudioSurfaceSpan[],
): { readonly vertexCount: number; readonly addedTriangles: number } {
  let spanIndex = 0;
  let frame: StudioSurfaceFrame | undefined;
  let vertCursor = startV;
  let addedTriangles = 0;
  const cornerUvU = [0, 1, 1, 0] as const;
  const cornerUvV = [0, 0, 1, 1] as const;
  const inv255 = 1 / 255;

  const writeCorner = (
    quadBase: number,
    ci: 0 | 1 | 2 | 3,
    alpha: number,
    roleId: number,
    spec: number,
    emissive: number,
  ) => {
    const src = quadBase + ci * 9;
    const dst = vertCursor * FLOATS_PER_VERTEX;
    outBuf[dst] = packedQuadsOut[src]!;
    outBuf[dst + 1] = packedQuadsOut[src + 1]!;
    outBuf[dst + 2] = packedQuadsOut[src + 2]!;

    const rnx = packedQuadsOut[src + 3]!;
    const rny = packedQuadsOut[src + 4]!;
    const rnz = packedQuadsOut[src + 5]!;
    const nl = Math.hypot(rnx, rny, rnz);
    if (nl > 1e-7) {
      const invNl = 1 / nl;
      outBuf[dst + 3] = rnx * invNl;
      outBuf[dst + 4] = rny * invNl;
      outBuf[dst + 5] = rnz * invNl;
    } else {
      outBuf[dst + 3] = 0;
      outBuf[dst + 4] = 0;
      outBuf[dst + 5] = 1;
    }

    outBuf[dst + 6] = packedQuadsOut[src + 6]! * inv255;
    outBuf[dst + 7] = packedQuadsOut[src + 7]! * inv255;
    outBuf[dst + 8] = packedQuadsOut[src + 8]! * inv255;
    outBuf[dst + 9] = alpha;
    outBuf[dst + 10] = roleId;
    outBuf[dst + 11] = spec;
    outBuf[dst + 12] = emissive;
    outBuf[dst + 13] = 0;
    writeStudioCorner(
      outBuf,
      dst + 14,
      cornerUvU[ci],
      cornerUvV[ci],
      packedQuadsOut[src],
      packedQuadsOut[src + 2],
      frame,
    );
    vertCursor += 1;
  };

  const matQuadCap = quadMatIn ? Math.floor(quadMatIn.length / 4) : 0;

  for (let sqIdx = 0; sqIdx < safeQuads; sqIdx += 1) {
    const srcQi = sqIdx >> 2;
    let alpha = 1;
    let roleId = 0;
    let spec = 0.38;
    let emissive = 0;
    if (quadMatIn && srcQi < matQuadCap) {
      const mOff = srcQi * 4;
      alpha = quadMatIn[mOff]!;
      roleId = quadMatIn[mOff + 1]!;
      spec = quadMatIn[mOff + 2]!;
      emissive = quadMatIn[mOff + 3]!;
    }
    if (alpha < 0.995) continue;
    if (surfaceSpans) {
      while (spanIndex < surfaceSpans.length && srcQi >= surfaceSpans[spanIndex].end) spanIndex++;
      const span = surfaceSpans[spanIndex];
      frame =
        span && srcQi >= span.start && (roleId === 4 || roleId === 5) ? span.frame : undefined;
    }

    const qb = sqIdx * 36;
    const v0x = packedQuadsOut[qb]!;
    const v0y = packedQuadsOut[qb + 1]!;
    const v0z = packedQuadsOut[qb + 2]!;
    const e1x = packedQuadsOut[qb + 9]! - v0x;
    const e1y = packedQuadsOut[qb + 10]! - v0y;
    const e1z = packedQuadsOut[qb + 11]! - v0z;
    const e2x = packedQuadsOut[qb + 18]! - v0x;
    const e2y = packedQuadsOut[qb + 19]! - v0y;
    const e2z = packedQuadsOut[qb + 20]! - v0z;
    const e4x = packedQuadsOut[qb + 27]! - v0x;
    const e4y = packedQuadsOut[qb + 28]! - v0y;
    const e4z = packedQuadsOut[qb + 29]! - v0z;

    const cAx = e1y * e2z - e1z * e2y;
    const cAy = e1z * e2x - e1x * e2z;
    const cAz = e1x * e2y - e1y * e2x;
    const cBx = e2y * e4z - e2z * e4y;
    const cBy = e2z * e4x - e2x * e4z;
    const cBz = e2x * e4y - e2y * e4x;

    if (cAx * cAx + cAy * cAy + cAz * cAz > 1e-18) {
      writeCorner(qb, 0, alpha, roleId, spec, emissive);
      writeCorner(qb, 1, alpha, roleId, spec, emissive);
      writeCorner(qb, 2, alpha, roleId, spec, emissive);
      addedTriangles += 1;
    }
    if (cBx * cBx + cBy * cBy + cBz * cBz > 1e-18) {
      writeCorner(qb, 0, alpha, roleId, spec, emissive);
      writeCorner(qb, 2, alpha, roleId, spec, emissive);
      writeCorner(qb, 3, alpha, roleId, spec, emissive);
      addedTriangles += 1;
    }
  }
  return { vertexCount: vertCursor, addedTriangles };
}
