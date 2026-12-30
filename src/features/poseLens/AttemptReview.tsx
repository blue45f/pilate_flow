import { memo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { reviewState, type Attempt, type Direction } from './attempts';
import { joints, sideLabels, sides, type Joint, type Motion } from './motion';
import type { ClipPlayback } from './useClipPlayback';
import './attempt-review.css';

interface Props {
  joint: Joint;
  primary: readonly Attempt[];
  secondary?: readonly Attempt[];
  current: Motion | null;
  other: Motion | null;
  jump?: ClipPlayback['seekMoments'];
}

function findGroups({ joint, primary, secondary }: Props) {
  const groups = [];
  for (const side of sides) {
    for (const direction of ['closing', 'opening'] as const) {
      const select = (items: readonly Attempt[]) =>
        items
          .filter((a) => a.side === side && a.direction === direction)
          .sort((a, b) => a.turn.t - b.turn.t);
      const a = select(primary);
      const b = secondary && select(secondary);
      if (!a.length && !b?.length) continue;
      const turn = turnLabel(joint, direction);
      groups.push({
        a,
        b,
        turn,
        key: side + '-' + direction,
        label: sideLabels[side] + ' ' + joints[joint].label + ' · ' + turn,
        pair: b ? a.length > 0 && b.length > 0 : a.length > 1,
      });
    }
  }
  return groups;
}
type Group = ReturnType<typeof findGroups>[number];

function turnLabel(joint: Joint, direction: Direction) {
  if (joint === 'knee' || joint === 'elbow')
    return direction === 'closing' ? '굽혔을 때' : '폈을 때';
  return direction === 'closing' ? '작은 각도' : '큰 각도';
}

const y = (angle: number) => 98 - (angle * 88) / 180;

function Line({ attempt, second }: { attempt: Attempt; second: boolean }) {
  const { start, turn, end, trace } = attempt;
  // Each half spans its own source-time interval. Only the three measured
  // events are aligned; the two original durations remain visible below.
  const x = (time: number) => {
    const length = time <= turn.t ? turn.t - start.t : end.t - turn.t;
    return 170 + (134 * (time - turn.t)) / length;
  };
  const path = trace.map((p) => x(p.t).toFixed(1) + ',' + y(p.angle).toFixed(1)).join(' ');
  return (
    <g data-trace={second ? 'second' : 'first'} stroke="currentColor" strokeWidth={2.5}>
      <polyline
        points={path}
        fill="none"
        strokeLinejoin="round"
        strokeDasharray={second ? '5 4' : undefined}
      />
      {second ? (
        <rect
          x={166.5}
          y={y(turn.angle) - 3.5}
          height="7"
          width="7"
          fill="currentColor"
          stroke="none"
        />
      ) : (
        <circle cx="170" cy={y(turn.angle)} r="6" fill="var(--paper)" />
      )}
    </g>
  );
}

const Graph = memo(function Graph({
  first,
  second,
  label,
}: {
  first?: Attempt;
  second?: Attempt;
  label: string;
}) {
  return (
    <svg
      className="pose-review__chart"
      viewBox="0 0 310 126"
      role="img"
      aria-label={label + ' 기준으로 맞춘 왕복 각도 변화'}
    >
      {[180, 90, 0].map((angle) => (
        <g key={angle}>
          <text x="29" y={y(angle) + 4} textAnchor="end">
            {angle}°
          </text>
          <line x1="36" x2="304" y1={y(angle)} y2={y(angle)} stroke="var(--hairline)" />
        </g>
      ))}
      <line
        x1="170"
        x2="170"
        y1="10"
        y2="103"
        stroke="currentColor"
        opacity=".45"
        strokeDasharray="2 3"
      />
      <text x="36" y="119">
        시작
      </text>
      <text x="170" y="119" textAnchor="middle">
        전환
      </text>
      <text x="304" y="119" textAnchor="end">
        복귀
      </text>
      {first && <Line attempt={first} second={false} />}
      {second && <Line attempt={second} second />}
    </svg>
  );
});

function Jump({
  jump,
  first,
  second,
  label,
  turn,
  current,
  other,
}: Pick<Props, 'current' | 'other'> & {
  jump: NonNullable<Props['jump']>;
  first?: Attempt;
  second?: Attempt;
  label: string;
  turn: string;
}) {
  const at = (motion: Motion | null, time: number | undefined) =>
    time === undefined || (motion && Math.abs(motion.t - time) <= 0.001);
  return (
    <div className="pose-row pose-review__seek" role="group" aria-label={label + ' 장면으로 이동'}>
      {(['start', 'turn', 'end'] as const).map((key) => {
        const a = first?.[key].t;
        const b = second?.[key].t;
        return (
          <button
            key={key}
            type="button"
            aria-current={at(current, a) && at(other, b) ? 'true' : undefined}
            onClick={() => jump(a, b)}
          >
            {key === 'start' ? '시작' : key === 'end' ? '복귀' : turn}
          </button>
        );
      })}
    </div>
  );
}

const degrees = (value: Attempt) => Math.round(value.turn.angle);
const tenths = (value: Attempt) => Math.round(10 * (value.end.t - value.start.t));

function Review({
  group,
  current,
  other,
  jump,
}: Pick<Props, 'current' | 'other' | 'jump'> & { group: Group }) {
  const { a, b, turn } = group;
  const [picks, setPicks] = useState<{ first?: number; second?: number }>({});
  const secondPool = b ?? (a.length > 1 ? a : []);
  const second = secondPool.find((item) => item.turn.t === picks.second) ?? secondPool.at(-1);
  const available = b ? a : a.filter((item) => item !== second);
  const first = available.find((item) => item.turn.t === picks.first) ?? available.at(-1);
  const states = [
    first && reviewState(first, current),
    second && reviewState(second, b ? other : current),
  ];
  const hidden = states.includes('changed')
    ? '다시 읽은 각도가 달라 비교값을 숨겼어요.'
    : states.includes('unclear')
      ? '같은 쪽 관절이 분명하게 보이면 다시 표시해요.'
      : '';

  function row(attempt: Attempt, slot: 'first' | 'second') {
    const primary = slot === 'first';
    const label = b ? (primary ? 'A' : 'B') : primary ? '실선' : '점선';
    const pool = primary ? a : secondPool;
    const blocked = b ? undefined : primary ? second : first;
    return (
      <div key={slot} className="pose-review__row" data-trace={slot}>
        <div className="pose-review__values">
          <div className="pose-select">
            <span className="pose-review__key" aria-hidden />
            {b && label}
            {pool.length > (blocked ? 2 : 1) ? (
              <select
                aria-label={label + ' 시도 선택 · 전환 시각'}
                value={attempt.turn.t}
                onChange={(event) =>
                  setPicks({
                    first: first?.turn.t,
                    second: second?.turn.t,
                    [slot]: Number(event.target.value),
                  })
                }
              >
                {pool.map((item) => (
                  <option value={item.turn.t} disabled={item === blocked} key={item.turn.t}>
                    {item.turn.t.toFixed(2)}초
                  </option>
                ))}
              </select>
            ) : (
              <span>
                {!b && <span className="sr-only">{label} </span>}
                {attempt.turn.t.toFixed(2)}초
              </span>
            )}
          </div>
          <strong>{hidden ? '—' : degrees(attempt) + '°'}</strong>
          <span>{hidden ? '—' : (tenths(attempt) / 10).toFixed(1) + '초'}</span>
        </div>
        {jump && !b && (
          <Jump
            jump={jump}
            first={attempt}
            label={label}
            turn={turn}
            current={current}
            other={null}
          />
        )}
      </div>
    );
  }

  return (
    <>
      {hidden ? (
        <p className="pose-review__pause">{hidden}</p>
      ) : (
        <Graph first={first} second={second} label={group.label} />
      )}
      <div className="pose-review__values pose-review__head">
        <span>전환 시각</span>
        <span>각도</span>
        <span>왕복 시간</span>
      </div>
      {first && row(first, 'first')}
      {second && row(second, 'second')}
      {jump && b && (
        <Jump
          jump={jump}
          first={first}
          second={second}
          current={current}
          other={other}
          label={first && second ? 'A와 B' : first ? 'A' : 'B'}
          turn={turn}
        />
      )}
      {first && second ? (
        <div className="pose-review__gap" data-testid="pose-attempt-gap">
          <span>
            전환 각도 차이{' '}
            <strong>{hidden ? '—' : Math.abs(degrees(first) - degrees(second)) + '°'}</strong>
          </span>
          <span>
            왕복 시간 차이{' '}
            <strong>
              {hidden ? '—' : (Math.abs(tenths(first) - tenths(second)) / 10).toFixed(1) + '초'}
            </strong>
          </span>
        </div>
      ) : (
        <p>
          {b
            ? '두 영상에서 같은 쪽이 같은 방향으로 왕복한 구간이 필요해요.'
            : '같은 쪽과 방향에서 뚜렷한 왕복 두 번이 보이면 겹쳐 볼 수 있어요.'}
        </p>
      )}
      <p>
        연속해서 관찰한 구간만 전환점에 맞췄어요. 걸린 시간은 숫자로 봐 주세요. 작은 차이는 추적
        오차일 수 있어요.
        {b && ' 같은 방향으로 찍은 영상끼리 비교하세요.'}
      </p>
    </>
  );
}

export function AttemptReview(props: Props) {
  const groups = findGroups(props);
  const [selection, setSelection] = useState('');
  const group =
    groups.find((item) => item.key === selection) ?? groups.find((item) => item.pair) ?? groups[0];
  if (!group) return null;
  return (
    <details className="pose-details pose-review" data-testid="ai-coach-recorded-pins">
      <summary>
        <span>주요 장면{group.pair && ' · 두 시도 비교'}</span>
        <ChevronDown size={16} aria-hidden />
      </summary>
      <div className="pose-detail-body">
        {groups.length === 1 ? (
          <strong>{group.label}</strong>
        ) : (
          <label className="pose-select">
            <span className="sr-only">관찰한 쪽과 방향</span>
            <select value={group.key} onChange={(event) => setSelection(event.target.value)}>
              {groups.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <Review
          key={group.key}
          group={group}
          current={props.current}
          other={props.other}
          jump={props.jump}
        />
      </div>
    </details>
  );
}
