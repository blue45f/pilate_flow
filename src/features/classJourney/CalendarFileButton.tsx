import { CalendarPlus } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { buildClassCalendar, calendarSlots, type CalendarSource } from './classCalendar';
import './classJourney.css';

interface CalendarFileButtonProps {
  source: CalendarSource;
  label: string;
  className: string;
}

export function CalendarFileButton({ source, label, className }: CalendarFileButtonProps) {
  const inFlight = useRef(false);
  const statusId = useId();
  const [feedback, setFeedback] = useState('');
  const slots = calendarSlots(source);
  if (!slots.length) return null;

  const download = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const text = await buildClassCalendar(source);
      if (!text) return;
      const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
      try {
        const link = document.createElement('a');
        link.href = url;
        link.download = `pilates-${slots[0].date}.ics`;
        link.click();
        setFeedback(`${slots.length}건의 시간만 담았습니다. 변경 사항은 자동 반영되지 않습니다.`);
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      setFeedback('일정 파일을 만들 수 없어요. 브라우저의 다운로드 설정을 확인해 주세요.');
    } finally {
      inFlight.current = false;
    }
  };

  return (
    <div className="class-calendar-file">
      <button
        type="button"
        className={className}
        onClick={download}
        aria-describedby={statusId}
        title="날짜와 시간만 .ics 파일로 저장합니다. 자동 동기화되지 않습니다."
      >
        <CalendarPlus size={16} strokeWidth={1.6} aria-hidden="true" />
        {label}
      </button>
      <small role="status" id={statusId}>
        {feedback}
      </small>
    </div>
  );
}
