import { useRef, useState } from 'react';
import { Check, ChevronRight, ClipboardList, Copy } from 'lucide-react';
import { useManagedTimeouts } from '../hooks/useManagedTimeouts';
import type { StudioCareBriefing } from '../utils/studioCarePlaybookEngine';

interface StudioCarePlaybookPanelProps {
  readonly briefing: StudioCareBriefing;
  readonly onJumpToOccurrencePrep?: (occurrence: {
    readonly classId: string;
    readonly originalDate: string;
  }) => void;
}

export function StudioCarePlaybookPanel({
  briefing,
  onJumpToOccurrencePrep,
}: StudioCarePlaybookPanelProps) {
  const { scheduleTimeout, clearAllTimeouts } = useManagedTimeouts();
  const [selected, choose] = useState('');
  const [edits, setEdits] = useState<Record<string, { original: string; value: string }>>({});
  const [result, setResult] = useState<'copied' | 'manual'>();
  const text = useRef<HTMLTextAreaElement>(null);
  const item = briefing.items.find((entry) => entry.id === selected) ?? briefing.items[0];
  if (!item) return null;
  const original = item.copyableMessageDraftKo;
  const edit = edits[item.id];
  const draft = edit?.original === original ? edit.value : original;
  const target = item.relatedOccurrence;

  async function copy() {
    const field = text.current;
    clearAllTimeouts();
    try {
      if (!navigator.clipboard?.writeText) throw new Error();
      await navigator.clipboard.writeText(draft);
      if (field !== text.current || field?.value !== draft) return;
      setResult('copied');
      scheduleTimeout(() => setResult(undefined), 2200);
    } catch {
      if (field !== text.current || field?.value !== draft) return;
      setResult('manual');
      field.focus();
      field.select();
    }
  }

  return (
    <details className="pf-studio-care-disclosure" data-testid="studio-care-playbook-panel">
      <summary>
        <ClipboardList size={17} aria-hidden />
        <span>수업 메모와 안내</span>
        <span>{briefing.items.length}건</span>
      </summary>
      <div className="pf-studio-care-body">
        {briefing.items.length > 1 && (
          <select
            aria-label="수업과 메모 선택"
            value={item.id}
            onChange={(event) => {
              choose(event.target.value);
              setResult(undefined);
            }}
          >
            {briefing.items.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.category === 'unplanned-class' ? entry.targetLabelKo : entry.badgeKo}
              </option>
            ))}
          </select>
        )}
        <article className="pf-studio-care-card" data-testid="studio-care-active-card">
          <header>
            <strong>{item.targetLabelKo}</strong>
            {target && onJumpToOccurrencePrep && (
              <button
                type="button"
                className="flow-text-button"
                onClick={() => onJumpToOccurrencePrep(target)}
              >
                수업 보기 <ChevronRight size={16} aria-hidden />
              </button>
            )}
          </header>
          <p>{item.rationaleKo}</p>
          <details>
            <summary>{item.instructorNote ? '강사 메모와 준비할 일' : '준비할 일'}</summary>
            {item.instructorNote && <p>{item.instructorNote}</p>}
            <ul>
              {item.checklistKo.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </details>
          <div className="pf-studio-care-draft-box">
            <div>
              <strong>회원 안내 문구</strong>
              <button
                type="button"
                className="flow-text-button"
                disabled={!draft.trim()}
                data-testid="studio-care-copy-draft-btn"
                onClick={copy}
              >
                {result === 'copied' ? (
                  <>
                    <Check size={16} aria-hidden />
                    복사됨
                  </>
                ) : (
                  <>
                    <Copy size={16} aria-hidden />
                    복사
                  </>
                )}
              </button>
            </div>
            <textarea
              ref={text}
              key={item.id}
              aria-label="회원 안내 문구"
              data-testid="studio-care-draft-text"
              rows={4}
              value={draft}
              onChange={(event) => {
                setResult(undefined);
                setEdits({ ...edits, [item.id]: { original, value: event.currentTarget.value } });
              }}
            />
            <div>
              <small role="status">
                {result === 'manual' ? '선택한 문구를 직접 복사하세요.' : briefing.provenanceNoteKo}
              </small>
              {draft !== original && (
                <button
                  type="button"
                  className="flow-text-button"
                  onClick={() => {
                    setEdits({ ...edits, [item.id]: { original, value: original } });
                    setResult(undefined);
                  }}
                >
                  원래 문구
                </button>
              )}
            </div>
          </div>
        </article>
      </div>
    </details>
  );
}
