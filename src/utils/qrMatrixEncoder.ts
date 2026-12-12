/**
 * Pure TypeScript ISO/IEC 18004 QR Code Matrix Encoder (Byte Mode 0100, ECC Level L, Versions 1..8).
 * Zero external dependencies. Supports UTF-8 payloads up to 192 bytes and single-path SVG rendering.
 */

export interface QrMatrix {
  readonly version: number;
  readonly size: number;
  readonly modules: readonly (readonly boolean[])[];
}

interface QrVersionSpecEccL {
  readonly version: number;
  readonly size: number;
  readonly totalCodewords: number;
  readonly numBlocks: number;
  readonly dataCodewordsPerBlock: number;
  readonly ecCodewordsPerBlock: number;
  readonly alignmentCenters: readonly number[];
  readonly versionInfoBits: number | null;
}

const QR_VERSION_SPECS_ECC_L: readonly QrVersionSpecEccL[] = [
  {
    version: 1,
    size: 21,
    totalCodewords: 26,
    numBlocks: 1,
    dataCodewordsPerBlock: 19,
    ecCodewordsPerBlock: 7,
    alignmentCenters: [],
    versionInfoBits: null,
  },
  {
    version: 2,
    size: 25,
    totalCodewords: 44,
    numBlocks: 1,
    dataCodewordsPerBlock: 34,
    ecCodewordsPerBlock: 10,
    alignmentCenters: [6, 18],
    versionInfoBits: null,
  },
  {
    version: 3,
    size: 29,
    totalCodewords: 70,
    numBlocks: 1,
    dataCodewordsPerBlock: 55,
    ecCodewordsPerBlock: 15,
    alignmentCenters: [6, 22],
    versionInfoBits: null,
  },
  {
    version: 4,
    size: 33,
    totalCodewords: 100,
    numBlocks: 1,
    dataCodewordsPerBlock: 80,
    ecCodewordsPerBlock: 20,
    alignmentCenters: [6, 26],
    versionInfoBits: null,
  },
  {
    version: 5,
    size: 37,
    totalCodewords: 134,
    numBlocks: 1,
    dataCodewordsPerBlock: 108,
    ecCodewordsPerBlock: 26,
    alignmentCenters: [6, 30],
    versionInfoBits: null,
  },
  {
    version: 6,
    size: 41,
    totalCodewords: 172,
    numBlocks: 2,
    dataCodewordsPerBlock: 68,
    ecCodewordsPerBlock: 18,
    alignmentCenters: [6, 34],
    versionInfoBits: null,
  },
  {
    version: 7,
    size: 45,
    totalCodewords: 196,
    numBlocks: 2,
    dataCodewordsPerBlock: 78,
    ecCodewordsPerBlock: 20,
    alignmentCenters: [6, 22, 38],
    versionInfoBits: 0x07c94,
  },
  {
    version: 8,
    size: 49,
    totalCodewords: 242,
    numBlocks: 2,
    dataCodewordsPerBlock: 97,
    ecCodewordsPerBlock: 24,
    alignmentCenters: [6, 24, 42],
    versionInfoBits: 0x085bc,
  },
] as const;

const ECC_LEVEL_L_FORMAT_BITS = 0b01;
const FORMAT_BCH_GENERATOR = 0x537;
const FORMAT_XOR_MASK = 0x5412;
const VERSION_BCH_GENERATOR = 0x1f25;

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(function initGaloisFieldTables(): void {
  let value = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = value;
    GF_LOG[value] = i;
    value <<= 1;
    if ((value & 0x100) !== 0) {
      value ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255] ?? 0;
  }
})();

function gfMultiply(a: number, b: number): number {
  if (a === 0 || b === 0) {
    return 0;
  }
  const logSum = (GF_LOG[a] ?? 0) + (GF_LOG[b] ?? 0);
  return GF_EXP[logSum] ?? 0;
}

function buildReedSolomonGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const root = GF_EXP[i] ?? 1;
    const next = new Uint8Array(poly.length + 1);
    for (let j = 0; j < poly.length; j += 1) {
      const coeff = poly[j] ?? 0;
      next[j] = (next[j] ?? 0) ^ coeff;
      next[j + 1] = (next[j + 1] ?? 0) ^ gfMultiply(coeff, root);
    }
    poly = next;
  }
  return poly;
}

function computeReedSolomonRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const generator = buildReedSolomonGenerator(ecCount);
  const remainder = new Uint8Array(ecCount);

  for (let i = 0; i < data.length; i += 1) {
    const byte = data[i] ?? 0;
    const factor = byte ^ (remainder[0] ?? 0);
    remainder.copyWithin(0, 1);
    remainder[ecCount - 1] = 0;

    if (factor !== 0) {
      for (let j = 0; j < ecCount; j += 1) {
        const genCoeff = generator[j + 1] ?? 0;
        remainder[j] = (remainder[j] ?? 0) ^ gfMultiply(genCoeff, factor);
      }
    }
  }

  return remainder;
}

function encodeUtf8Bytes(text: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text);
  }
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    bytes.push(code & 0xff);
  }
  return new Uint8Array(bytes);
}

function selectVersionSpecForByteLength(byteLength: number): QrVersionSpecEccL {
  for (const spec of QR_VERSION_SPECS_ECC_L) {
    const totalDataCodewords = spec.numBlocks * spec.dataCodewordsPerBlock;
    const maxBytes = totalDataCodewords - 2;
    if (byteLength <= maxBytes) {
      return spec;
    }
  }
  throw new RangeError(
    `QR payload length (${byteLength} UTF-8 bytes) exceeds Version 8-L maximum capacity of 192 bytes.`,
  );
}

function buildDataCodewords(utf8Bytes: Uint8Array, spec: QrVersionSpecEccL): Uint8Array {
  const totalDataCodewords = spec.numBlocks * spec.dataCodewordsPerBlock;
  const totalDataBits = totalDataCodewords * 8;
  const bits: number[] = [];

  const pushBits = (value: number, width: number): void => {
    for (let shift = width - 1; shift >= 0; shift -= 1) {
      bits.push((value >>> shift) & 1);
    }
  };

  pushBits(0b0100, 4);
  pushBits(utf8Bytes.length, 8);

  for (let i = 0; i < utf8Bytes.length; i += 1) {
    pushBits(utf8Bytes[i] ?? 0, 8);
  }

  const terminatorLength = Math.min(4, totalDataBits - bits.length);
  pushBits(0, terminatorLength);

  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const codewords = new Uint8Array(totalDataCodewords);
  const filledCodewords = bits.length >>> 3;
  for (let i = 0; i < filledCodewords; i += 1) {
    let byte = 0;
    for (let b = 0; b < 8; b += 1) {
      byte = (byte << 1) | (bits[i * 8 + b] ?? 0);
    }
    codewords[i] = byte;
  }

  const padBytes = [0xec, 0x11] as const;
  for (let i = filledCodewords; i < totalDataCodewords; i += 1) {
    codewords[i] = padBytes[(i - filledCodewords) % 2] ?? 0xec;
  }

  return codewords;
}

function buildInterleavedCodewords(dataCodewords: Uint8Array, spec: QrVersionSpecEccL): Uint8Array {
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];

  let offset = 0;
  for (let b = 0; b < spec.numBlocks; b += 1) {
    const block = dataCodewords.subarray(offset, offset + spec.dataCodewordsPerBlock);
    offset += spec.dataCodewordsPerBlock;
    dataBlocks.push(block);
    ecBlocks.push(computeReedSolomonRemainder(block, spec.ecCodewordsPerBlock));
  }

  const result = new Uint8Array(spec.totalCodewords);
  let outIndex = 0;

  for (let col = 0; col < spec.dataCodewordsPerBlock; col += 1) {
    for (let b = 0; b < spec.numBlocks; b += 1) {
      result[outIndex] = dataBlocks[b]?.[col] ?? 0;
      outIndex += 1;
    }
  }

  for (let col = 0; col < spec.ecCodewordsPerBlock; col += 1) {
    for (let b = 0; b < spec.numBlocks; b += 1) {
      result[outIndex] = ecBlocks[b]?.[col] ?? 0;
      outIndex += 1;
    }
  }

  return result;
}

function computeFormatInfoBits(maskId: number): number {
  const data = (ECC_LEVEL_L_FORMAT_BITS << 3) | (maskId & 0b111);
  let rem = data;
  for (let i = 0; i < 10; i += 1) {
    rem = (rem << 1) ^ ((rem >>> 9) * FORMAT_BCH_GENERATOR);
  }
  return ((data << 10) | rem) ^ FORMAT_XOR_MASK;
}

function computeVersionInfoBits(spec: QrVersionSpecEccL): number | null {
  if (spec.version < 7) {
    return null;
  }
  if (spec.versionInfoBits !== null) {
    return spec.versionInfoBits;
  }
  let rem = spec.version;
  for (let i = 0; i < 12; i += 1) {
    rem = (rem << 1) ^ ((rem >>> 11) * VERSION_BCH_GENERATOR);
  }
  return (spec.version << 12) | rem;
}

function createBooleanGrid(size: number): boolean[][] {
  const grid: boolean[][] = [];
  for (let r = 0; r < size; r += 1) {
    grid.push(new Array<boolean>(size).fill(false));
  }
  return grid;
}

function cloneBooleanGrid(grid: readonly (readonly boolean[])[]): boolean[][] {
  return grid.map((row) => [...row]);
}

function setFunctionCell(
  modules: boolean[][],
  isFunction: boolean[][],
  row: number,
  col: number,
  isDark: boolean,
): void {
  const moduleRow = modules[row];
  const fnRow = isFunction[row];
  if (moduleRow && fnRow) {
    moduleRow[col] = isDark;
    fnRow[col] = true;
  }
}

function drawFinderAndSeparator(
  modules: boolean[][],
  isFunction: boolean[][],
  size: number,
  topRow: number,
  leftCol: number,
): void {
  for (let dr = -1; dr <= 7; dr += 1) {
    const r = topRow + dr;
    if (r < 0 || r >= size) continue;
    for (let dc = -1; dc <= 7; dc += 1) {
      const c = leftCol + dc;
      if (c < 0 || c >= size) continue;
      const inFinder = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      const isOuterRing = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const isCenter3x3 = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      const isDark = inFinder && (isOuterRing || isCenter3x3);
      setFunctionCell(modules, isFunction, r, c, isDark);
    }
  }
}

function drawAlignmentPattern(
  modules: boolean[][],
  isFunction: boolean[][],
  centerRow: number,
  centerCol: number,
): void {
  for (let dr = -2; dr <= 2; dr += 1) {
    for (let dc = -2; dc <= 2; dc += 1) {
      const chebyshev = Math.max(Math.abs(dr), Math.abs(dc));
      setFunctionCell(modules, isFunction, centerRow + dr, centerCol + dc, chebyshev !== 1);
    }
  }
}

function drawFormatBits(
  modules: boolean[][],
  isFunction: boolean[][],
  size: number,
  maskId: number,
): void {
  const bits = computeFormatInfoBits(maskId);
  const getBit = (index: number): boolean => ((bits >>> index) & 1) === 1;

  for (let i = 0; i <= 5; i += 1) {
    setFunctionCell(modules, isFunction, i, 8, getBit(i));
  }
  setFunctionCell(modules, isFunction, 7, 8, getBit(6));
  setFunctionCell(modules, isFunction, 8, 8, getBit(7));
  setFunctionCell(modules, isFunction, 8, 7, getBit(8));
  for (let i = 9; i < 15; i += 1) {
    setFunctionCell(modules, isFunction, 8, 14 - i, getBit(i));
  }

  for (let i = 0; i < 8; i += 1) {
    setFunctionCell(modules, isFunction, 8, size - 1 - i, getBit(i));
  }
  for (let i = 8; i < 15; i += 1) {
    setFunctionCell(modules, isFunction, size - 15 + i, 8, getBit(i));
  }

  setFunctionCell(modules, isFunction, size - 8, 8, true);
}

function drawVersionBits(
  modules: boolean[][],
  isFunction: boolean[][],
  spec: QrVersionSpecEccL,
): void {
  const versionBits = computeVersionInfoBits(spec);
  if (versionBits === null) return;

  for (let i = 0; i < 18; i += 1) {
    const bit = ((versionBits >>> i) & 1) === 1;
    const nearEdge = spec.size - 11 + (i % 3);
    const index = Math.floor(i / 3);
    setFunctionCell(modules, isFunction, nearEdge, index, bit);
    setFunctionCell(modules, isFunction, index, nearEdge, bit);
  }
}

function populateFunctionPatterns(
  modules: boolean[][],
  isFunction: boolean[][],
  spec: QrVersionSpecEccL,
): void {
  const { size, alignmentCenters } = spec;

  drawFinderAndSeparator(modules, isFunction, size, 0, 0);
  drawFinderAndSeparator(modules, isFunction, size, 0, size - 7);
  drawFinderAndSeparator(modules, isFunction, size, size - 7, 0);

  for (let rIdx = 0; rIdx < alignmentCenters.length; rIdx += 1) {
    for (let cIdx = 0; cIdx < alignmentCenters.length; cIdx += 1) {
      const isTopLeft = rIdx === 0 && cIdx === 0;
      const isTopRight = rIdx === 0 && cIdx === alignmentCenters.length - 1;
      const isBottomLeft = rIdx === alignmentCenters.length - 1 && cIdx === 0;
      if (isTopLeft || isTopRight || isBottomLeft) continue;
      drawAlignmentPattern(
        modules,
        isFunction,
        alignmentCenters[rIdx] ?? 0,
        alignmentCenters[cIdx] ?? 0,
      );
    }
  }

  for (let i = 8; i <= size - 9; i += 1) {
    const isDark = i % 2 === 0;
    if (!isFunction[6]?.[i]) setFunctionCell(modules, isFunction, 6, i, isDark);
    if (!isFunction[i]?.[6]) setFunctionCell(modules, isFunction, i, 6, isDark);
  }

  drawFormatBits(modules, isFunction, size, 0);
  drawVersionBits(modules, isFunction, spec);
}

function placeCodewordsZigzag(
  modules: boolean[][],
  isFunction: boolean[][],
  size: number,
  codewords: Uint8Array,
): void {
  const totalBits = codewords.length * 8;
  let bitIndex = 0;
  let upward = true;

  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5;

    for (let step = 0; step < size; step += 1) {
      const row = upward ? size - 1 - step : step;
      for (let offset = 0; offset < 2; offset += 1) {
        const col = rightCol - offset;
        if (isFunction[row]?.[col]) continue;
        let isDark = false;
        if (bitIndex < totalBits) {
          const byte = codewords[bitIndex >>> 3] ?? 0;
          isDark = ((byte >>> (7 - (bitIndex & 7))) & 1) === 1;
          bitIndex += 1;
        }
        const moduleRow = modules[row];
        if (moduleRow) moduleRow[col] = isDark;
      }
    }
    upward = !upward;
  }
}

function shouldInvertForMask(maskId: number, row: number, col: number): boolean {
  switch (maskId) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    case 7:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function applyMaskPattern(
  modules: boolean[][],
  isFunction: readonly (readonly boolean[])[],
  size: number,
  maskId: number,
): void {
  for (let r = 0; r < size; r += 1) {
    const moduleRow = modules[r];
    const fnRow = isFunction[r];
    if (!moduleRow || !fnRow) continue;
    for (let c = 0; c < size; c += 1) {
      if (!fnRow[c] && shouldInvertForMask(maskId, r, c)) {
        moduleRow[c] = !moduleRow[c];
      }
    }
  }
}

function evaluateMaskPenalty(modules: readonly (readonly boolean[])[], size: number): number {
  let penalty = 0;
  for (let r = 0; r < size; r += 1) {
    let runColor = modules[r]?.[0] === true;
    let runLen = 1;
    for (let c = 1; c < size; c += 1) {
      const cell = modules[r]?.[c] === true;
      if (cell === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = cell;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c += 1) {
    let runColor = modules[0]?.[c] === true;
    let runLen = 1;
    for (let r = 1; r < size; r += 1) {
      const cell = modules[r]?.[c] === true;
      if (cell === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = cell;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const color = modules[r]?.[c] === true;
      if (
        (modules[r]?.[c + 1] === true) === color &&
        (modules[r + 1]?.[c] === true) === color &&
        (modules[r + 1]?.[c + 1] === true) === color
      ) {
        penalty += 3;
      }
    }
  }
  let darkCount = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (modules[r]?.[c]) darkCount += 1;
    }
  }
  const total = size * size;
  penalty += Math.ceil(Math.abs(darkCount * 20 - total * 10) / total) * 10;
  return penalty;
}

export function encodeQrMatrix(text: string): QrMatrix {
  const utf8Bytes = encodeUtf8Bytes(text);
  const spec = selectVersionSpecForByteLength(utf8Bytes.length);

  const dataCodewords = buildDataCodewords(utf8Bytes, spec);
  const allCodewords = buildInterleavedCodewords(dataCodewords, spec);

  const baseModules = createBooleanGrid(spec.size);
  const isFunction = createBooleanGrid(spec.size);

  populateFunctionPatterns(baseModules, isFunction, spec);
  placeCodewordsZigzag(baseModules, isFunction, spec.size, allCodewords);

  let bestModules: boolean[][] | null = null;
  let lowestPenalty = Number.POSITIVE_INFINITY;

  for (let maskId = 0; maskId < 8; maskId += 1) {
    const candidate = cloneBooleanGrid(baseModules);
    const fnCopy = cloneBooleanGrid(isFunction);
    applyMaskPattern(candidate, fnCopy, spec.size, maskId);
    drawFormatBits(candidate, fnCopy, spec.size, maskId);

    const penalty = evaluateMaskPenalty(candidate, spec.size);
    if (penalty < lowestPenalty) {
      lowestPenalty = penalty;
      bestModules = candidate;
    }
  }

  const resolvedModules = bestModules ?? baseModules;
  return {
    version: spec.version,
    size: spec.size,
    modules: resolvedModules.map((row) => Object.freeze([...row])),
  };
}

export interface QrSvgRenderResult {
  readonly viewBoxSize: number;
  readonly pathD: string;
}

export function renderQrSvgPathData(
  matrix: QrMatrix,
  quietZoneModules = 3,
): QrSvgRenderResult {
  const pad = Math.max(0, Math.floor(quietZoneModules));
  const viewBoxSize = matrix.size + pad * 2;
  const segments: string[] = [];

  for (let r = 0; r < matrix.size; r += 1) {
    const row = matrix.modules[r];
    if (!row) continue;
    for (let c = 0; c < matrix.size; c += 1) {
      if (row[c]) {
        segments.push(`M${c + pad} ${r + pad}h1v1h-1z`);
      }
    }
  }

  return Object.freeze({
    viewBoxSize,
    pathD: segments.join(''),
  });
}

const QR_SVG_LRU_CAPACITY = 32;
const qrSvgLruCache = new Map<string, QrSvgRenderResult>();

export function encodeQrSvgCached(
  text: string,
  quietZoneModules = 3,
): QrSvgRenderResult {
  const pad = Math.max(0, Math.floor(quietZoneModules));
  const key = `${pad}:${text}`;
  const hit = qrSvgLruCache.get(key);
  if (hit) {
    qrSvgLruCache.delete(key);
    qrSvgLruCache.set(key, hit);
    return hit;
  }
  const computed = renderQrSvgPathData(encodeQrMatrix(text), pad);
  if (qrSvgLruCache.size >= QR_SVG_LRU_CAPACITY) {
    const oldest = qrSvgLruCache.keys().next().value;
    if (oldest !== undefined) {
      qrSvgLruCache.delete(oldest);
    }
  }
  qrSvgLruCache.set(key, computed);
  return computed;
}

export function clearQrSvgCache(): void {
  qrSvgLruCache.clear();
}

export function getQrSvgCacheSize(): number {
  return qrSvgLruCache.size;
}
