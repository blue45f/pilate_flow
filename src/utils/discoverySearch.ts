const NON_ALNUM_UNICODE_RE = /[^\p{L}\p{N}]/gu;
const HANGUL_SYLLABLE_RE = /[가-힣]/gu;
const HANGUL_JAMO_ONLY_RE = /^[ᄀ-ᄒ]+$/u;
const WHITESPACE_SPLIT_RE = /\s+/u;

const DISCOVERY_TEXT_CACHE_LIMIT = 32768;
const NORMALIZED_TEXT_CACHE = new Map<string, string>();
const HANGUL_INITIALS_CACHE = new Map<string, string>();

interface ParsedQueryTerm {
  readonly term: string;
  readonly isJamo: boolean;
}

let cachedRawQuery = '';
let cachedParsedTerms: readonly ParsedQueryTerm[] = [];

/** Orthographic discovery only. Never used to merge IDs, normalize safety duplicates or grant eligibility. */
export function normalizeDiscoveryText(value: string): string {
  if (!value) return '';
  const hit = NORMALIZED_TEXT_CACHE.get(value);
  if (hit !== undefined) return hit;
  const computed = value
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(NON_ALNUM_UNICODE_RE, '');
  if (value.length <= 160) {
    if (NORMALIZED_TEXT_CACHE.size >= DISCOVERY_TEXT_CACHE_LIMIT) {
      NORMALIZED_TEXT_CACHE.clear();
    }
    NORMALIZED_TEXT_CACHE.set(value, computed);
  }
  return computed;
}

/** Normalized Hangul uses 21 vowels and 28 endings for each leading consonant. */
function hangulInitials(normalizedField: string): string {
  if (!normalizedField) return '';
  const hit = HANGUL_INITIALS_CACHE.get(normalizedField);
  if (hit !== undefined) return hit;
  const computed = normalizedField.replace(HANGUL_SYLLABLE_RE, (syllable) =>
    String.fromCharCode(0x1100 + Math.floor((syllable.charCodeAt(0) - 0xac00) / (21 * 28))),
  );
  if (normalizedField.length <= 160) {
    if (HANGUL_INITIALS_CACHE.size >= DISCOVERY_TEXT_CACHE_LIMIT) {
      HANGUL_INITIALS_CACHE.clear();
    }
    HANGUL_INITIALS_CACHE.set(normalizedField, computed);
  }
  return computed;
}

function parseQueryTerms(query: string): readonly ParsedQueryTerm[] {
  if (query === cachedRawQuery) return cachedParsedTerms;
  const trimmed = query.trim();
  if (!trimmed) {
    cachedRawQuery = query;
    cachedParsedTerms = [];
    return cachedParsedTerms;
  }
  const rawTokens = trimmed.split(WHITESPACE_SPLIT_RE);
  const parsed: ParsedQueryTerm[] = [];
  for (let i = 0; i < rawTokens.length; i += 1) {
    const norm = normalizeDiscoveryText(rawTokens[i]!);
    if (norm) {
      parsed.push({ term: norm, isJamo: HANGUL_JAMO_ONLY_RE.test(norm) });
    }
  }
  cachedRawQuery = query;
  cachedParsedTerms = parsed;
  return parsed;
}

/** Each query term must match within one original field; fields never create a synthetic joined word. */
export function matchesDiscoverySearch(
  fields: readonly unknown[],
  query: string,
  detailFields: readonly unknown[] = [],
): boolean {
  const terms = parseQueryTerms(query);
  if (terms.length === 0) return true;

  for (let t = 0; t < terms.length; t += 1) {
    const { term, isJamo } = terms[t]!;
    let matched = false;

    for (let i = 0; i < fields.length; i += 1) {
      const raw = fields[i];
      if (typeof raw !== 'string' || raw.length === 0) continue;
      const norm = normalizeDiscoveryText(raw);
      if (!norm) continue;
      if (isJamo ? hangulInitials(norm).includes(term) : norm.includes(term)) {
        matched = true;
        break;
      }
    }

    if (!matched && !isJamo) {
      for (let i = 0; i < detailFields.length; i += 1) {
        const raw = detailFields[i];
        if (typeof raw !== 'string' || raw.length === 0) continue;
        const norm = normalizeDiscoveryText(raw);
        if (norm && norm.includes(term)) {
          matched = true;
          break;
        }
      }
    }

    if (!matched) return false;
  }

  return true;
}
