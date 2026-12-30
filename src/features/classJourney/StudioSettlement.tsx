import { useMemo, useState } from 'react';
import { Copy, Download, History } from 'lucide-react';
import { INITIAL_HISTORY_LOGS } from '../../data/pilatesCatalog';
import { usePilatesStore } from '../../store/usePilatesStore';
import { formatScheduleDate, localScheduleDate } from '../../utils/instructorSchedule';
import { getTeachingHistoryDateSource } from '../../utils/teachingHistoryDate';
import { useLocalMinute } from './useLocalMinute';
import { useStudioActions } from './StudioActions';

const samples = new Set(INITIAL_HISTORY_LOGS.map((item) => item.id));
const won = (value: number) => value.toLocaleString('ko-KR') + '원';
const whole = (field: string) => /^\d+$/.test(field) && Number.isSafeInteger(Number(field));

function dateKey(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? localScheduleDate(parsed) : '';
}

export function StudioSettlement({ onOpenHistory }: { onOpenHistory?: () => void }) {
  const [now] = useLocalMinute();
  const today = localScheduleDate(now);
  const logs = usePilatesStore((s) => s.historyLogs);
  const [period, setPeriod] = useState('');
  const [group, setGroup] = useState('');
  const [price, setPrice] = useState('');
  const [base, setBase] = useState('');
  const [attendees, setAttendees] = useState('');
  const [extra, setExtra] = useState('');
  const [expiring, setExpiring] = useState('');
  const [pass, setPass] = useState('');
  const [renewals, setRenewals] = useState('');
  const { copy, feedback, download } = useStudioActions();

  const records = useMemo(() => {
    const seen = new Set<string>();
    return logs
      .flatMap((item) => {
        if (samples.has(item.id) || seen.has(item.id)) return [];
        const date = dateKey(getTeachingHistoryDateSource(item));
        if (!date || date > today) return [];
        seen.add(item.id);
        return [{ item, date }];
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [logs, today]);
  const periods = Array.from(
    new Set([today.slice(0, 7), ...records.map((v) => v.date.slice(0, 7))]),
  );
  const month = periods.includes(period) ? period : periods[0]!;
  const monthRows = records.filter(({ date }) => date.startsWith(month));
  const groups = new Map(monthRows.map(({ item }) => [item.groupId, item.groupName]));
  const rows =
    group && groups.has(group) ? monthRows.filter(({ item }) => item.groupId === group) : monthRows;
  const total = Number(base) + Number(price) * rows.length + Number(extra) * Number(attendees);
  const valid =
    rows.length > 0 &&
    whole(price) &&
    (!base || whole(base)) &&
    ((!extra && !attendees) || (whole(extra) && whole(attendees))) &&
    Number.isSafeInteger(total);
  const summary = [
    month + ' 강사료 예상액',
    '기록 ' + rows.length + '회 × ' + won(Number(price)),
    ...(base ? ['기본급 ' + won(Number(base))] : []),
    ...(extra ? ['참여 수당 ' + attendees + '명 × ' + won(Number(extra))] : []),
    '합계 ' + won(total),
  ].join('\n');
  const projected = (Number(pass) * Number(expiring) * Number(renewals)) / 100;
  const canEstimate =
    whole(pass) &&
    whole(expiring) &&
    whole(renewals) &&
    Number(renewals) <= 100 &&
    Number.isSafeInteger(Math.round(projected * 12));

  return (
    <div className="studio-tool">
      {feedback}
      <div className="studio-heading">
        <h2>강사료 계산</h2>
        {onOpenHistory && (
          <button type="button" className="studio-link" onClick={onOpenHistory}>
            <History size={17} aria-hidden />
            진행 기록
          </button>
        )}
      </div>
      <div className="studio-pair">
        <label>
          정산 월
          <select
            value={month}
            onChange={(e) => {
              setPeriod(e.target.value);
              setGroup('');
              setAttendees('');
              setExtra('');
            }}
          >
            {periods.map((value) => (
              <option value={value} key={value}>
                {value.slice(0, 4)}년 {Number(value.slice(-2))}월
              </option>
            ))}
          </select>
        </label>
        {groups.size > 1 && (
          <label>
            수업 그룹
            <select
              value={group}
              onChange={(e) => {
                setGroup(e.target.value);
                setAttendees('');
                setExtra('');
              }}
            >
              <option value="">전체</option>
              {[...groups].map(([key, name]) => (
                <option value={key} key={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {!rows.length ? (
        <p>이달에 직접 남긴 진행 기록이 없어요.</p>
      ) : (
        <>
          <details className="studio-fold">
            <summary>진행 기록 {rows.length}회</summary>
            <ul>
              {rows.map(({ item, date }) => (
                <li key={item.id}>
                  {formatScheduleDate(date)} · {item.sequenceTitle} · {item.groupName}
                </li>
              ))}
            </ul>
          </details>
          <label>
            수업 한 번당 금액(원)
            <input
              type="text"
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value.replaceAll(',', ''))}
            />
          </label>
          <details className="studio-fold">
            <summary>기본급과 참여 수당 {base || extra || attendees ? '· 입력 중' : ''}</summary>
            <label>
              기본급(원)
              <input inputMode="numeric" value={base} onChange={(e) => setBase(e.target.value)} />
            </label>
            <div className="studio-pair">
              <label>
                누적 참여 인원(명)
                <input
                  inputMode="numeric"
                  value={attendees}
                  onChange={(e) => setAttendees(e.target.value)}
                />
              </label>
              <label>
                일인당 수당(원)
                <input
                  inputMode="numeric"
                  value={extra}
                  onChange={(e) => setExtra(e.target.value)}
                />
              </label>
            </div>
          </details>
          <output className="studio-amount" aria-live="polite">
            <span>예상 강사료</span>
            <strong>{valid ? won(total) : '—'}</strong>
            {valid && (
              <small>
                {rows.length}회 × {won(Number(price))}
                {!!base && ' + 기본급 ' + won(Number(base))}
                {!!extra && ' + 참여 수당 ' + won(Number(extra) * Number(attendees))}
              </small>
            )}
          </output>
          {!valid && price && (
            <p role="alert">
              금액과 인원은 정수로 입력하세요. 참여 수당은 인원과 일인당 금액을 모두 적어 주세요.
            </p>
          )}
          <div className="studio-actions">
            <button type="button" disabled={!valid} onClick={() => copy(summary)}>
              <Copy size={17} aria-hidden />
              계산 내역 복사
            </button>
            <button
              type="button"
              disabled={!valid}
              onClick={() => download('강사료-예상액-' + month + '.txt', summary)}
            >
              <Download size={17} aria-hidden />
              파일 저장
            </button>
          </div>
        </>
      )}
      <details className="studio-fold">
        <summary>재등록 매출 예상</summary>
        <div className="studio-pair">
          <label>
            매달 만료 인원(명)
            <input
              inputMode="numeric"
              value={expiring}
              onChange={(e) => setExpiring(e.target.value)}
            />
          </label>
          <label>
            수강권 금액(원)
            <input inputMode="numeric" value={pass} onChange={(e) => setPass(e.target.value)} />
          </label>
        </div>
        <label>
          예상 재등록률(%)
          <input
            inputMode="numeric"
            value={renewals}
            onChange={(e) => setRenewals(e.target.value)}
          />
        </label>
        {canEstimate ? (
          <output>
            예상 월 매출 {won(Math.round(projected))} · 같은 조건으로 1년{' '}
            {won(Math.round(projected * 12))}
          </output>
        ) : (
          <p>금액과 인원은 정수로, 재등록률은 0부터 100까지 입력하세요.</p>
        )}
      </details>
    </div>
  );
}
