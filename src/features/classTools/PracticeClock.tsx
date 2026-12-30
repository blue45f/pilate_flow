import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { formatSecondsToMMSS } from '../../utils/sequenceEngine';

const rhythms = {
  breath: {
    title: '호흡',
    first: '들숨',
    second: '날숨',
    options: [
      { label: '3초씩 5번', work: 3, rest: 3, rounds: 5 },
      { label: '4초씩 5번', work: 4, rest: 4, rounds: 5 },
      { label: '5초씩 5번', work: 5, rest: 5, rounds: 5 },
    ],
  },
  pause: {
    title: '휴식',
    first: '쉬는 시간',
    second: '',
    options: [
      { label: '30초', work: 30, rest: 0, rounds: 1 },
      { label: '1분', work: 60, rest: 0, rounds: 1 },
      { label: '2분', work: 120, rest: 0, rounds: 1 },
    ],
  },
  repeat: {
    title: '구간 반복',
    first: '연습',
    second: '휴식',
    options: [
      { label: '30초 연습 · 30초 휴식 × 3', work: 30, rest: 30, rounds: 3 },
      { label: '45초 연습 · 15초 휴식 × 3', work: 45, rest: 15, rounds: 3 },
      { label: '40초 연습 · 20초 휴식 × 4', work: 40, rest: 20, rounds: 4 },
    ],
  },
};
type Rhythm = keyof typeof rhythms;
export interface PracticeEntry {
  title: string;
  seconds: number;
}
interface ClockProps {
  record: (entry: PracticeEntry) => void;
}

function Clock({ kind, option, record }: ClockProps & { kind: Rhythm; option: number }) {
  const rhythm = rhythms[kind];
  const { work, rest, rounds, label } = rhythm.options[option];
  const cycle = work + rest;
  const total = cycle * rounds;
  const [elapsed, setElapsed] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const running = start !== null;
  const done = elapsed >= total;
  useEffect(() => {
    if (start === null) return;
    // Use a monotonic clock. Missed updates must not stretch the interval.
    const update = () => {
      const now = Math.min(total, (performance.now() - start) / 1000);
      setElapsed(now);
      if (now >= total) setStart(null);
    };
    const pause = () => {
      update();
      setStart(null);
    };
    const visibility = () => {
      if (document.hidden) pause();
    };
    const timer = window.setInterval(update, 100);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', pause);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', pause);
    };
  }, [start, total]);

  const at = elapsed % cycle;
  const first = at < work;
  const phase = done ? '완료' : first ? rhythm.first : rhythm.second;
  const amount = first ? at / work : rest ? (cycle - at) / rest : 0;
  const remaining = done ? 0 : Math.ceil((first ? work : cycle) - at);
  return (
    <>
      <div className="ct-clock" data-active={running}>
        <svg viewBox="0 0 200 200" aria-hidden>
          <circle className="ct-clock-base" cx="100" cy="100" r="93" />
          <circle
            className="ct-clock-progress"
            cx="100"
            cy="100"
            r="93"
            pathLength="1"
            strokeDasharray="1"
            strokeDashoffset={elapsed / total}
            transform="rotate(-90 100 100)"
          />
          {kind === 'breath' && (
            <circle
              className="ct-breath"
              cx="100"
              cy="100"
              r="82"
              style={{ transform: 'scale(' + (0.69 + amount * 0.31) + ')' }}
            />
          )}
        </svg>
        <span role="status">{phase}</span>
        <strong role="timer" aria-label="현재 구간 남은 시간">
          {formatSecondsToMMSS(remaining)}
        </strong>
        <small>
          {rounds > 1 &&
            Math.min(rounds, Math.floor(elapsed / cycle) + 1) + ' / ' + rounds + '회 · '}
          전체 {formatSecondsToMMSS(total)}
        </small>
      </div>
      <div className="ct-actions">
        <button
          type="button"
          aria-label="타이머 초기화"
          disabled={!elapsed && !running}
          onClick={() => {
            setElapsed(0);
            setStart(null);
          }}
        >
          <RotateCcw size={18} aria-hidden />
        </button>
        {done ? (
          <button
            type="button"
            className="ct-primary"
            onClick={() => {
              record({ title: rhythm.title + ' · ' + label, seconds: total });
            }}
          >
            연습 기록에 담기
          </button>
        ) : (
          <button
            type="button"
            className="ct-primary"
            onClick={() => {
              const now = performance.now();
              if (start === null) setStart(now - elapsed * 1000);
              else {
                setElapsed(Math.min(total, (now - start) / 1000));
                setStart(null);
              }
            }}
          >
            {running ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
            {running ? '일시정지' : elapsed ? '이어서 시작' : '시작'}
          </button>
        )}
      </div>
    </>
  );
}

export function PracticeClock({ record }: ClockProps) {
  const [kind, setKind] = useState<Rhythm>('breath');
  const [option, setOption] = useState(0);
  return (
    <>
      <div className="ct-fields ct-clock-settings" data-kind={kind}>
        <label>
          종류
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as Rhythm);
              setOption(0);
            }}
          >
            {Object.entries(rhythms).map(([key, item]) => (
              <option key={key} value={key}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          시간
          <select value={option} onChange={(e) => setOption(Number(e.target.value))}>
            {rhythms[kind].options.map((item, i) => (
              <option key={i} value={i}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Clock key={kind + option} {...{ kind, option, record }} />
      {kind === 'breath' && (
        <p>
          박자를 따라가기 불편하면 멈추고 편하게 숨 쉬세요.{' '}
          <a
            href="https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/"
            target="_blank"
            rel="noopener noreferrer"
          >
            호흡 안내 · NHS ↗
          </a>
        </p>
      )}
    </>
  );
}
