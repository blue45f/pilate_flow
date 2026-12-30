import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  noun: '동작' | '단계';
  offset: number;
  size: number;
  count: number;
  setPage: (value: number) => void;
}

export function PageNav({ noun, offset, size, count, setPage }: Props) {
  const page = offset / size;
  return (
    <div className="ct-pages">
      {count > size && (
        <button
          type="button"
          aria-label={'이전 ' + noun}
          disabled={!page}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft size={16} aria-hidden />
        </button>
      )}
      <span role="status">
        {offset + 1}–{Math.min(offset + size, count)} / {count.toLocaleString('ko-KR')}
        {noun === '동작' ? '개' : '단계'}
      </span>
      {count > size && (
        <button
          type="button"
          aria-label={'다음 ' + noun}
          disabled={offset + size >= count}
          onClick={() => setPage(page + 1)}
        >
          <ChevronRight size={16} aria-hidden />
        </button>
      )}
    </div>
  );
}
