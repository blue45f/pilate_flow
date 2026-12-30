import { useEffect, useState } from 'react';

const sections = ['apps', 'studies', 'videos', 'tools'] as const;
export type Section = (typeof sections)[number];

type Key =
  | 'q'
  | 'category'
  | 'topic'
  | 'kind'
  | 'apparatus'
  | 'provider'
  | 'access'
  | 'open'
  | 'page'
  | 'compare'
  | 'mode';
type Change = Partial<Record<Key, string>> & { section?: Section };

export interface PanelProps {
  params: URLSearchParams;
  change: (patch: Change, replace?: boolean) => void;
}

export function currentSection(params: URLSearchParams): Section {
  return sections.find((value) => value === params.get('section')) ?? 'apps';
}

const filters: Key[] = ['q', 'category', 'topic', 'kind', 'apparatus', 'provider', 'access'];
const localKeys: Key[] = [...filters, 'open', 'page', 'mode'];

export function nextParams(previous: URLSearchParams, patch: Change) {
  const next = new URLSearchParams(previous);
  next.set('view', 'research');
  next.set('section', patch.section ?? currentSection(previous));
  if (patch.section) for (const key of localKeys) next.delete(key);
  if (filters.some((key) => key in patch)) next.delete('page');
  if (filters.some((key) => key in patch) || 'page' in patch) next.delete('open');
  for (const [key, value] of Object.entries(patch)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return next;
}

function readLocation() {
  return new URLSearchParams(window.location.search);
}

export function useResearchNavigation(): PanelProps {
  const [params, setParams] = useState(readLocation);
  useEffect(() => {
    function restore() {
      setParams(readLocation());
    }
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  const change: PanelProps['change'] = (patch, replace = false) => {
    const previous = readLocation();
    const next = nextParams(previous, patch);
    if (next.toString() === previous.toString()) return;
    const method = replace ? 'replaceState' : 'pushState';
    window.history[method](window.history.state, '', '?' + next.toString());
    setParams(next);
    if (
      previous.get('mode') !== next.get('mode') ||
      patch.section ||
      ('page' in patch && !('q' in patch))
    ) {
      window.requestAnimationFrame(() => {
        const id = 'page' in patch ? 'research-results-title' : 'research-section-title';
        const target = document.getElementById(id);
        target?.focus({ preventScroll: true });
        if ('page' in patch) target?.scrollIntoView?.({ block: 'start' });
        else window.scrollTo({ top: 0 });
      });
    }
  };
  return { params, change };
}

export function paginate<T>(rows: readonly T[], params: URLSearchParams, perPage = 12) {
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const requested = Number(params.get('page'));
  const page = Number.isSafeInteger(requested) && requested > 0 ? Math.min(pages, requested) : 1;
  const index = (page - 1) * perPage;
  return { page, pages, items: rows.slice(index, index + perPage) };
}
