import { useRef, useState } from 'react';
import { Copy } from 'lucide-react';
import { formatSecondsToMMSS } from '../../utils/sequenceEngine';
import type { PracticeEntry } from './PracticeClock';

const notices = {
  '첫 수업 준비':
    '안녕하세요. 첫 수업에는 움직이기 편한 옷을 준비해 주세요. 준비물이나 찾아오는 길이 궁금하시면 편하게 문의해 주세요.',
  '예약 확인':
    '예약하신 날짜와 시간을 한 번 더 확인해 주세요. 예약 내용이 다르게 보이면 알려 주세요.',
  '일정 변경':
    '일정 변경을 원하시면 예약한 수업과 가능한 시간대를 알려 주세요. 변경할 수 있는지 확인한 뒤 답해 드릴게요.',
  '다음 수업 문의':
    '다음 수업에서 연습하고 싶은 동작이나 궁금한 점이 있으신가요? 준비할 때 참고할 수 있도록 미리 알려 주세요.',
};
type Notice = keyof typeof notices;

function EditableCopy({
  label,
  value,
  onChange,
  copyText = value,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  copyText?: string;
}) {
  const text = useRef<HTMLTextAreaElement>(null);
  const [outcome, setOutcome] = useState<{ text: string; ok: boolean }>();
  async function copy() {
    const field = text.current;
    try {
      await navigator.clipboard.writeText(copyText);
      setOutcome({ text: copyText, ok: true });
    } catch {
      if (!field || field !== text.current || field.value !== value) return;
      if (copyText === value) {
        field.focus();
        field.select();
      }
      setOutcome({ text: copyText, ok: false });
    }
  }
  return (
    <>
      <label>
        {label}
        <textarea
          ref={text}
          value={value}
          rows={5}
          onChange={(e) => {
            setOutcome(undefined);
            onChange(e.target.value);
          }}
        />
      </label>
      <button type="button" className="ct-primary" onClick={copy} disabled={!copyText.trim()}>
        <Copy size={16} aria-hidden />
        복사
      </button>
      {outcome?.text === copyText && (
        <>
          <p role="status">
            {outcome.ok
              ? '복사했어요.'
              : '자동으로 복사하지 못했어요. 선택된 내용을 직접 복사하세요.'}
          </p>
          {copyText !== value && !outcome.ok && (
            <textarea
              aria-label="직접 복사할 내용"
              readOnly
              ref={(node) => {
                node?.focus();
                node?.select();
              }}
              value={copyText}
            />
          )}
        </>
      )}
    </>
  );
}

export function MemberNotice() {
  const [choice, select] = useState<Notice>('첫 수업 준비');
  const [drafts, update] = useState(notices);
  return (
    <>
      <label>
        상황
        <select value={choice} onChange={(e) => select(e.target.value as Notice)}>
          {Object.keys(notices).map((key) => (
            <option key={key}>{key}</option>
          ))}
        </select>
      </label>
      <EditableCopy
        key={choice}
        label="보낼 내용"
        value={drafts[choice]}
        onChange={(text) => update({ ...drafts, [choice]: text })}
      />
      <p>복사한 뒤 보낼 곳에 붙여 넣으세요. 회원에게 자동으로 전송되지 않아요.</p>
    </>
  );
}

export interface PracticeRecord {
  entries: PracticeEntry[];
  note: string;
}
export function PracticeNotes({
  record,
  update,
}: {
  record: PracticeRecord;
  update: (data: PracticeRecord) => void;
}) {
  const total = record.entries.reduce((sum, entry) => sum + entry.seconds, 0);
  return (
    <>
      {record.entries.length > 0 ? (
        <div>
          <h3>타이머 합계 {formatSecondsToMMSS(total)}</h3>
          <ol className="ct-list">
            {record.entries.map((entry, i) => (
              <li key={i}>
                <div>
                  <span>{entry.title}</span>
                  <time>{formatSecondsToMMSS(entry.seconds)}</time>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <p>호흡이나 타이머가 끝나면 여기에 기록을 담을 수 있어요.</p>
      )}
      <EditableCopy
        label="연습 메모"
        value={record.note}
        copyText={[
          ...record.entries.map(
            (entry) => entry.title + ' (' + formatSecondsToMMSS(entry.seconds) + ')',
          ),
          record.note,
        ]
          .join('\n')
          .trimEnd()}
        onChange={(note) => update({ ...record, note })}
      />
      <p>도구를 닫으면 기록이 사라져요. 남겨 둘 기록은 미리 복사하세요.</p>
    </>
  );
}
