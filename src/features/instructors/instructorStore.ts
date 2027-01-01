import {
  LEGACY_STUDIO_INSTRUCTOR_GLB_META,
  STUDIO_INSTRUCTORS,
  type StudioInstructorId,
} from '../../data/blenderStudioGlbManifest';

const preferenceKey = 'pilates-flow.studio.instructor.v1';
type Source = StudioInstructorId | 'legacy';
interface InstructorState {
  active: Source | null;
  loading: StudioInstructorId | null;
  notice: string;
}

export function readInstructorPreference(): StudioInstructorId {
  try {
    const saved = window.localStorage.getItem(preferenceKey);
    if (saved === 'mint' || saved === 'oat') return saved;
  } catch {
    // A private tab can still switch instructors in memory.
  }
  return 'rose';
}

export function instructorUrl(id: Source) {
  const meta = id === 'legacy' ? LEGACY_STUDIO_INSTRUCTOR_GLB_META : STUDIO_INSTRUCTORS[id];
  const base = (import.meta.env?.BASE_URL || '/').replace(/\/$/, '');
  return base + meta.url;
}

function selectionNotice(source: Source, id: StudioInstructorId, initial: boolean): string {
  const notice = source === id ? '' : '선택한 강사를 불러오지 못해 다른 강사로 보여 드려요.';
  if (initial) return notice;
  try {
    window.localStorage.setItem(preferenceKey, id);
    return notice;
  } catch {
    return '이 탭을 닫을 때까지만 선택을 기억해요.';
  }
}

function selectionFailureNotice(hasCurrent: boolean): string {
  return hasCurrent
    ? '강사를 바꾸지 못했어요. 연결을 확인하고 다시 골라 주세요.'
    : '강사 모델을 불러오지 못해 기본 모형으로 보여 드려요.';
}

/** One rig is shared by all open views. Commit a new selection only after decoding it. */
export function createInstructorStore<T>(decode: (bytes: ArrayBuffer) => T) {
  let current: T | null = null;
  let request = 0;
  let pending: Promise<T | null> | null = null;
  let state: InstructorState = { active: null, loading: null, notice: '' };
  const listeners = new Set<() => void>();
  const publish = (next: InstructorState) => {
    state = next;
    for (const notify of listeners) notify();
  };

  function choose(id: StudioInstructorId, initial = false, url?: string) {
    if (pending && state.loading === id && !url) return pending;
    const turn = ++request;
    if (state.active === id && current && !url) {
      pending = null;
      publish({ active: id, loading: null, notice: '' });
      return Promise.resolve(current);
    }
    publish({ ...state, loading: id, notice: '' });
    const sources: Source[] = [id];
    if (initial && !url) {
      if (id !== 'rose') sources.push('rose');
      sources.push('legacy');
    }
    const transaction = async () => {
      for (const source of sources) {
        let next: T;
        try {
          const response = await fetch(url ?? instructorUrl(source));
          if (turn !== request) return current;
          if (!response.ok) continue;
          const bytes = await response.arrayBuffer();
          if (turn !== request) return current;
          next = decode(bytes);
        } catch {
          if (turn !== request) return current;
          continue;
        }
        if (turn !== request) return current;
        current = next;
        const notice = selectionNotice(source, id, initial);
        publish({ active: source, loading: null, notice });
        return current;
      }
      publish({
        ...state,
        loading: null,
        notice: selectionFailureNotice(Boolean(current)),
      });
      return current;
    };
    pending = transaction().finally(() => {
      if (request === turn) pending = null;
    });
    return pending;
  }

  return {
    state: () => state,
    current: () => current,
    subscribe: (notify: () => void) => {
      listeners.add(notify);
      return () => { listeners.delete(notify); };
    },
    load: (url?: string) => {
      if (current) return Promise.resolve(current);
      return pending ?? choose(readInstructorPreference(), true, url);
    },
    select: (id: StudioInstructorId) => choose(id),
    reset: (value: T | null) => {
      request++;
      current = value;
      pending = null;
      publish({ active: value ? 'rose' : null, loading: null, notice: '' });
    },
  };
}
