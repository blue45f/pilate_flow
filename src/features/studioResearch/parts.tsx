import { useRef, type ReactNode } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, RotateCcw, Search, X } from 'lucide-react';
import type { PanelProps } from './navigation';

export function Intro({ title, guide, image }: { title: string; guide: string; image: string }) {
  return (
    <div className="research-intro">
      <div>
        <h1 id="research-section-title" tabIndex={-1}>
          {title}
        </h1>
        <p>{guide}</p>
      </div>
      <img src={image} alt="" width={480} height={164} />
    </div>
  );
}

export function SearchBar({
  params,
  change,
  label,
  children,
}: PanelProps & { label: string; children: ReactNode }) {
  const query = params.get('q') ?? '';
  const input = useRef<HTMLInputElement>(null);
  const editing = useRef(false);
  return (
    <div className="research-search" role="search" aria-label="자료 검색과 필터">
      <div className="research-input">
        <Search size={19} aria-hidden />
        <input
          type="search"
          ref={input}
          autoComplete="off"
          aria-label={label}
          placeholder={label}
          value={query}
          maxLength={140}
          onFocus={() => {
            editing.current = false;
          }}
          onChange={(event) => {
            change({ q: event.target.value }, editing.current);
            editing.current = true;
          }}
        />
        {query && (
          <button
            type="button"
            aria-label="검색어 지우기"
            onClick={() => {
              change({ q: '' });
              input.current?.focus();
            }}
          >
            <X size={17} aria-hidden />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

export function ResultCount({ count, unit, note }: { count: number; unit: string; note: string }) {
  return (
    <div className="research-results">
      <h2 id="research-results-title" tabIndex={-1} aria-live="polite" aria-atomic="true">
        {count.toLocaleString('ko-KR')}
        {unit}
      </h2>
      <p>{note}</p>
    </div>
  );
}

export function Empty({ change }: Pick<PanelProps, 'change'>) {
  return (
    <div className="research-empty">
      <p>이 조건에 맞는 자료가 없습니다.</p>
      <button
        className="research-action"
        type="button"
        onClick={() =>
          change({
            q: '',
            category: '',
            topic: '',
            kind: '',
            apparatus: '',
            provider: '',
            access: '',
          })
        }
      >
        <RotateCcw size={16} aria-hidden />
        검색과 필터 지우기
      </button>
    </div>
  );
}

export function Pagination({
  page,
  pages,
  change,
}: {
  page: number;
  pages: number;
  change: PanelProps['change'];
}) {
  if (pages === 1) return null;
  const go = (value: number) => change({ page: value > 1 ? String(value) : '' });
  return (
    <nav className="research-pager" aria-label="자료 목록 페이지">
      <button type="button" disabled={page <= 1} onClick={() => go(page - 1)}>
        <ChevronLeft aria-hidden size={17} />
        이전
      </button>
      <select
        value={page}
        aria-label="이동할 페이지"
        onChange={(event) => go(Number(event.target.value))}
      >
        {Array.from({ length: pages }, (_, i) => (
          <option key={i + 1} value={i + 1}>
            {i + 1} / {pages}
          </option>
        ))}
      </select>
      <button type="button" disabled={page >= pages} onClick={() => go(page + 1)}>
        다음
        <ChevronRight aria-hidden size={17} />
      </button>
    </nav>
  );
}

export function Source({
  href,
  name,
  label = '공식 자료',
}: {
  href: string;
  name: string;
  label?: string;
}) {
  return (
    <a
      className="research-source"
      target="_blank"
      rel="noopener noreferrer"
      href={href}
      aria-label={name + ' ' + label + ' 열기 · 새 창'}
    >
      {label}
      <ArrowUpRight aria-hidden size={16} />
    </a>
  );
}
