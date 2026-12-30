import { useState } from 'react';
import { CheckCheck, Copy, RotateCcw } from 'lucide-react';
import {
  sanitizeStudioNonMedicalKo,
  type StudioFloorClassSlot,
} from '../../data/studioFieldPlaybooksAndPresets';
import { useStudioPractice } from './studioPractice';
import { useStudioActions } from './StudioActions';

type Props = { onOpenMemberPortal?: () => void; onOpenPreset: (id: string) => void };
export function StudioAttendance({ onOpenMemberPortal, onOpenPreset }: Props) {
  const { state, warning, save, undo } = useStudioPractice();
  const { copy, feedback, notify } = useStudioActions();
  const [name, setName] = useState('');
  const [waiting, setWaiting] = useState('');
  if (!state)
    return (
      <p role="alert">이 기기의 출석 연습 기록을 읽을 수 없어요. 기존 기록은 그대로 두었어요.</p>
    );

  const slot = state.slots.find((s) => s.id === state.selectedSlotId) ?? state.slots[0]!;
  const spot = slot.activeSpots.includes(state.selectedSpotNo)
    ? state.selectedSpotNo
    : slot.activeSpots[0]!;
  const booking = slot.bookings[spot];
  const count = Object.keys(slot.bookings).length;
  const change = (patch: Partial<StudioFloorClassSlot>, message: string, delta = 0) => {
    const ok = save({
      ...state,
      slots: state.slots.map((s) => (s.id === slot.id ? { ...s, ...patch } : s)),
      instructors: state.instructors.map((person) =>
        person.id === slot.instructorId
          ? { ...person, todayCheckedInCount: Math.max(0, person.todayCheckedInCount + delta) }
          : person,
      ),
      activityLog: [slot.timeKo + ' · ' + message, ...state.activityLog.slice(0, 8)],
    });
    if (ok) notify(message);
    return ok;
  };

  function checkIn() {
    if (!booking || booking.checkedIn || booking.passRemaining < slot.deductCredits) return;
    change(
      {
        bookings: {
          ...slot.bookings,
          [spot]: {
            ...booking,
            checkedIn: true,
            passRemaining: booking.passRemaining - slot.deductCredits,
          },
        },
      },
      spot + '번 출석 · ' + slot.deductCredits + '회 차감',
      1,
    );
  }

  function cancel() {
    if (!booking) return;
    const bookings = { ...slot.bookings };
    delete bookings[spot];
    const [next, ...waitlist] = slot.waitlist;
    if (next) bookings[spot] = { ...next, checkedIn: false };
    change(
      { bookings, waitlist },
      spot + '번 예약 취소' + (next ? ' · ' + next.memberAliasKo + ' 배정' : ''),
      booking.checkedIn ? -1 : 0,
    );
  }

  function add(wait: boolean) {
    const memberAliasKo = sanitizeStudioNonMedicalKo((wait ? waiting : name).trim());
    if (!memberAliasKo || (!wait && (booking || count >= slot.capacity))) return;
    if (
      [...Object.values(slot.bookings), ...slot.waitlist].some(
        (item) => item.memberAliasKo === memberAliasKo,
      )
    ) {
      notify('이 수업의 예약이나 대기 명단에 이미 있어요.');
      return;
    }
    const guest = { memberAliasKo, passRemaining: 20 };
    if (wait) {
      if (change({ waitlist: [...slot.waitlist, guest] }, memberAliasKo + ' 대기 등록'))
        setWaiting('');
    } else if (
      change(
        { bookings: { ...slot.bookings, [spot]: { ...guest, checkedIn: false } } },
        spot + '번 · ' + memberAliasKo + ' 배정',
      )
    ) {
      setName('');
    }
  }

  const payExamples = state.instructors.map((person) => {
    const extra = person.perAttendeeWon * person.todayCheckedInCount;
    return (
      person.nameKo +
      ' · 출석 ' +
      person.todayCheckedInCount +
      '명 · 참여 수당 ' +
      extra.toLocaleString('ko-KR') +
      '원'
    );
  });

  return (
    <div className="studio-tool">
      {feedback}
      <h2>출석과 대기 연습</h2>
      <p className="studio-example">
        예시 명단과 20회권으로 연습합니다. 실제 예약과 수강권은 바뀌지 않아요.
      </p>
      {warning && <p role="alert">{warning}</p>}
      <label>
        예시 수업
        <select
          value={slot.id}
          onChange={(e) => {
            const next = state.slots.find((s) => s.id === e.target.value);
            if (!next) return;
            save(
              { ...state, selectedSlotId: next.id, selectedSpotNo: next.activeSpots[0]! },
              false,
            );
            setName('');
            setWaiting('');
            notify('');
          }}
        >
          {state.slots.map((s) => (
            <option key={s.id} data-testid={'os-slot-btn-' + s.id} value={s.id}>
              {s.timeKo} · {s.titleKo}
            </option>
          ))}
        </select>
      </label>
      <div className="studio-heading">
        <h3>
          예약 {count} / {slot.capacity}명
        </h3>
        <small>출석 시 {slot.deductCredits}회 차감</small>
      </div>
      <div className="studio-seats" role="group" aria-label="기구 자리">
        {slot.activeSpots.map((number) => {
          const item = slot.bookings[number];
          return (
            <button
              key={number}
              type="button"
              data-testid={'os-floor-spot-' + number}
              aria-pressed={spot === number}
              onClick={() => {
                if (number !== spot) save({ ...state, selectedSpotNo: number }, false);
                setName('');
                notify('');
              }}
            >
              <strong>{number}번</strong>
              <small>{item ? (item.checkedIn ? '출석' : '예약') : '빈자리'}</small>
            </button>
          );
        })}
      </div>
      <div className="studio-seat-action" data-testid="os-mobile-spot-dock">
        {booking ? (
          <>
            <span>
              {spot}번 · {booking.memberAliasKo} · 남은 {booking.passRemaining}회
            </span>
            {!booking.checkedIn && booking.passRemaining < slot.deductCredits && (
              <p role="alert">남은 횟수가 부족해요.</p>
            )}
            <div className="studio-actions">
              <button
                type="button"
                className="studio-primary"
                data-testid="os-checkin-spot-btn"
                disabled={booking.checkedIn || booking.passRemaining < slot.deductCredits}
                onClick={checkIn}
              >
                <CheckCheck size={17} aria-hidden />
                {booking.checkedIn ? '출석 완료' : '출석 확인'}
              </button>
              <button type="button" data-testid="os-cancel-autopromote-btn" onClick={cancel}>
                {slot.waitlist.length ? '취소 후 대기자 배정' : '예약 취소'}
              </button>
            </div>
          </>
        ) : (
          <form
            className="studio-inline"
            onSubmit={(e) => {
              e.preventDefault();
              add(false);
            }}
          >
            <label>
              {spot}번 자리
              <input
                value={name}
                aria-label="배정할 회원 별칭"
                placeholder="연습용 별칭"
                maxLength={32}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <button
              type="submit"
              data-testid="os-assign-open-spot-btn"
              disabled={!name.trim() || count >= slot.capacity}
            >
              자리 배정
            </button>
          </form>
        )}
        {undo && (
          <button
            type="button"
            className="studio-link"
            data-testid="os-undo-floor-btn"
            onClick={() => {
              if (save(undo, false)) notify('이전 상태로 돌렸어요.');
            }}
          >
            <RotateCcw size={16} aria-hidden />
            실행 취소
          </button>
        )}
      </div>
      <details className="studio-fold">
        <summary>
          대기 {slot.waitlist.length}명
          {slot.waitlist[0] && ' · 다음 ' + slot.waitlist[0].memberAliasKo}
        </summary>
        <ol>
          {slot.waitlist.map((item, n) => (
            <li key={n}>
              {item.memberAliasKo} · 남은 {item.passRemaining}회
            </li>
          ))}
        </ol>
        <form
          className="studio-inline"
          onSubmit={(e) => {
            e.preventDefault();
            add(true);
          }}
        >
          <label>
            대기자
            <input
              value={waiting}
              aria-label="대기자 별칭"
              placeholder="연습용 별칭"
              maxLength={32}
              onChange={(e) => setWaiting(e.target.value)}
            />
          </label>
          <button type="submit" disabled={!waiting.trim()}>
            대기 등록
          </button>
        </form>
      </details>
      <details className="studio-fold">
        <summary>연습 기록과 수당 예시</summary>
        <label>
          예약 마감 메모
          <select
            value={state.cutoffRuleKo}
            onChange={(e) => save({ ...state, cutoffRuleKo: e.target.value })}
          >
            <option value="전일 22:00 자동 마감">전날 밤 10시</option>
            <option value="수업 6시간 전 마감">6시간 전</option>
            <option value="수업 3시간 전 마감">3시간 전</option>
          </select>
        </label>
        {!!state.activityLog.length && (
          <ul>
            {state.activityLog.map((line, n) => (
              <li key={n}>{line.replaceAll('Spot ', '자리 ')}</li>
            ))}
          </ul>
        )}
        <ul>
          {payExamples.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => copy(['출석 연습 · 수당 예시', ...payExamples].join('\n'))}
        >
          <Copy size={16} aria-hidden />
          예시 복사
        </button>
        <div className="studio-actions">
          <button type="button" onClick={() => onOpenPreset(slot.presetId)}>
            50분 수업안 보기
          </button>
          {onOpenMemberPortal && (
            <button type="button" onClick={onOpenMemberPortal}>
              회원 예약 화면
            </button>
          )}
        </div>
      </details>
    </div>
  );
}
