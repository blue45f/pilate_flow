import { useState } from 'react';
import { X } from 'lucide-react';
import { useManagedTimeouts } from '../../hooks/useManagedTimeouts';

export function useStudioActions() {
  const [notice, setNotice] = useState('');
  const [manual, setManual] = useState('');
  const { scheduleTimeout, clearAllTimeouts } = useManagedTimeouts();

  const notify = (message: string, fallback = '') => {
    clearAllTimeouts();
    setNotice(message);
    setManual(fallback);
    if (message && !fallback) scheduleTimeout(() => setNotice(''), 4500);
  };

  async function copy(text: string) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error();
      await navigator.clipboard.writeText(text);
      notify('복사했어요.');
    } catch {
      notify('아래 내용을 선택해 복사하세요.', text);
    }
  }

  async function share(title: string, text: string) {
    if (!navigator.share) return copy(text);
    try {
      await navigator.share({ title, text });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      notify('공유 창을 열 수 없어요. 아래 내용을 복사하세요.', text);
    }
  }

  function download(filename: string, text: string, mime = 'text/plain;charset=utf-8') {
    try {
      const anchor = document.createElement('a');
      const url = URL.createObjectURL(new Blob([text], { type: mime }));
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      notify('파일을 만들 수 없어요. 아래 내용을 복사하세요.', text);
    }
  }

  const feedback = notice && (
    <div className="studio-notice" role="status" data-testid="os-status-banner">
      <span>{notice}</span>
      <button
        type="button"
        className="studio-link"
        aria-label="안내 닫기"
        onClick={() => notify('')}
      >
        <X size={18} aria-hidden />
      </button>
      {manual && (
        <textarea
          aria-label="직접 복사할 내용"
          readOnly
          value={manual}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </div>
  );
  return { notify, copy, share, download, feedback };
}
export type StudioActions = ReturnType<typeof useStudioActions>;
