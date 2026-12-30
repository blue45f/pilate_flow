/** World-to-rest transform for carriage translations and Y-axis hinges in Studio Z-up space. */
export interface StudioSurfaceFrame {
  readonly cos: number;
  readonly sin: number;
  readonly dx: number;
  readonly dz: number;
}

/** Half-open source-quad range. One small record covers a moving part with many faces. */
export interface StudioSurfaceSpan {
  readonly start: number;
  readonly end: number;
  readonly frame: StudioSurfaceFrame;
}

export function collectStudioSurfaceSpans(
  quads: readonly { readonly surfaceFrame?: StudioSurfaceFrame }[],
): readonly StudioSurfaceSpan[] | undefined {
  const spans: StudioSurfaceSpan[] = [];
  for (let start = 0; start < quads.length;) {
    const frame = quads[start].surfaceFrame;
    let end = start + 1;
    while (end < quads.length && quads[end].surfaceFrame === frame) ++end;
    if (frame) spans.push({ start, end, frame });
    start = end;
  }
  return spans.length > 0 ? spans : undefined;
}

export function studioHingeSurfaceFrame(
  pivotX: number,
  pivotZ: number,
  cos: number,
  sin: number,
): StudioSurfaceFrame {
  return {
    cos,
    sin,
    dx: pivotX * (1 - cos) + pivotZ * sin,
    dz: pivotZ * (1 - cos) - pivotX * sin,
  };
}

/**
 * A moving surface needs two local coordinates. Keep the 64-byte vertex ABI:
 * on anchored parts only, store each binary wire corner (0,1) as the sign
 * (-,+) and the rest coordinate plus 8 metres as the magnitude. Ordinary
 * worker/line/shadow vertices still carry plain [0,1] UVs. The ±6m range
 * covers the entire apparatus and avoids colliding with the ordinary encoding.
 */
export const STUDIO_SURFACE_OFFSET = 8;
export function writeStudioCorner(
  data: Float32Array,
  offset: number,
  u: number,
  v: number,
  x: number,
  z: number,
  anchor?: StudioSurfaceFrame,
): void {
  if (anchor) {
    const restX = x * anchor.cos - z * anchor.sin + anchor.dx;
    const restZ = x * anchor.sin + z * anchor.cos + anchor.dz;
    data[offset] = (u === 0 ? -1 : 1) * (STUDIO_SURFACE_OFFSET + restX);
    data[offset + 1] = (v === 0 ? -1 : 1) * (STUDIO_SURFACE_OFFSET + restZ);
  } else {
    data[offset] = u;
    data[offset + 1] = v;
  }
}
