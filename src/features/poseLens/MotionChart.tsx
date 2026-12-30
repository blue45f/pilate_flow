import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AngleGuide } from './AngleGuide';
import {
  joints,
  type Joint,
  type Motion,
  type Side,
  type Sample,
  sideLabels,
  sides,
  traceSeconds,
} from './motion';

function chartLine(history: readonly Sample[], side: Side, now: number) {
  let path = '';
  let drawing = false;
  for (const sample of history) {
    const angle = sample[side];
    if (angle === null) {
      drawing = false;
      continue;
    }
    const x = 316 - (281 * (now - sample.t)) / traceSeconds;
    const y = 94 - (angle * 82) / 180;
    path += (drawing ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    drawing = true;
  }
  return path;
}

function difference(current: Motion | null, baseline: Motion | null, side: Side, absolute = false) {
  if (!current?.comparable[side] || !baseline?.comparable[side]) return '—';
  const a = current[side].angle;
  const b = baseline[side].angle;
  if (a === null || b === null) return '—';
  const delta = Math.round(a) - Math.round(b);
  if (absolute) return Math.abs(delta) + '°';
  return (delta > 0 ? '+' : '') + delta + '°';
}

function sideGap(motion: Motion | null) {
  return motion?.sideDifference == null ? '—' : motion.sideDifference + '°';
}

export function MotionChart({
  motion,
  reference,
  idle,
  comparison,
  alignedPause = false,
  joint,
  mirrored = false,
  onInspect,
}: {
  joint: Joint;
  mirrored?: boolean;
  onInspect?: (open: boolean) => void;
  motion: Motion | null;
  reference: Motion | null;
  idle: boolean;
  comparison?: Motion | null;
  alignedPause?: boolean;
}) {
  const paired = comparison !== undefined;
  const [inspect, setInspect] = useState(false);
  const hasReading = !idle && sides.some((side) => motion?.[side].angle != null);
  return (
    <div className="pose-chart" data-testid="pose-chart">
      <details
        className="pose-angle-details"
        onToggle={(event) => {
          const open = event.currentTarget.open;
          setInspect(open);
          onInspect?.(open);
        }}
      >
        <summary className="pose-chart__values" data-testid="pose-angle-toggle">
          {sides.map((side) => {
            const reading = motion?.[side];
            const angle = idle ? null : (reading?.angle ?? null);
            const second = idle ? null : (comparison?.[side].angle ?? null);
            return (
              <span className={'pose-side pose-side--' + side} key={side}>
                <span>{sideLabels[side]}</span>
                <strong data-testid={'pose-angle-' + side}>
                  {paired && <small>A</small>}
                  {angle === null ? '—' : Math.round(angle) + '°'}
                </strong>
                {paired && (
                  <strong data-testid={'pose-other-angle-' + side}>
                    <small>B</small>
                    {second === null ? '—' : Math.round(second) + '°'}
                  </strong>
                )}
                {paired && (
                  <small data-testid={'pose-clips-gap-' + side}>
                    A·B 차이{' '}
                    {alignedPause && !idle ? difference(motion, comparison, side, true) : '—'}
                  </small>
                )}
                {reference && (
                  <small>기준 대비 {difference(idle ? null : motion, reference, side)}</small>
                )}
                {!paired && (
                  <span>
                    {reading?.min == null || angle === null ? '—' : reading.count + '회'}
                    {angle !== null &&
                      reading?.last &&
                      ' · ' + reading.last.seconds.toFixed(1) + '초'}
                  </span>
                )}
              </span>
            );
          })}
          <span className="pose-angle-action">
            <span className="sr-only">{joints[joint].label} </span>각도 읽기{' '}
            <ChevronDown size={15} aria-hidden />
          </span>
        </summary>
        {inspect && (
          <AngleGuide
            motion={idle ? null : motion}
            comparison={idle ? undefined : comparison}
            joint={joint}
            mirrored={mirrored}
          />
        )}
      </details>
      {!idle && (
        <div className="pose-chart__difference">
          <div data-testid="pose-side-gap">
            좌우 차이{' '}
            <strong>
              {paired && 'A '}
              {sideGap(motion)}
            </strong>
            {paired && <strong>B {sideGap(comparison)}</strong>}
          </div>
          <span>화면 각도는 촬영 방향과 가림에 따라 달라요.</span>
        </div>
      )}
      {hasReading && !inspect && (
        <>
          {paired && <span className="pose-hint">영상 A · 각도 변화</span>}
          <svg
            className="pose-chart__trace"
            viewBox="0 0 320 118"
            role="img"
            aria-label="최근 12초의 관절 각도 변화, 왼쪽 실선, 오른쪽 점선"
          >
            {[180, 90, 0].map((deg) => {
              const y = 94 - (deg * 82) / 180;
              return (
                <g key={deg}>
                  <line x1="35" x2="316" y1={y} y2={y} stroke="currentColor" opacity="0.15" />
                  <text x="29" y={y + 4} textAnchor="end">
                    {deg}°
                  </text>
                </g>
              );
            })}
            <text x="35" y="112">
              12초 전
            </text>
            <text x="316" y="112" textAnchor="end">
              현재
            </text>
            {motion &&
              sides.map((side) => {
                const angle = motion[side].angle;
                if (angle === null) return null;
                return (
                  <g key={side} className={'pose-side--' + side}>
                    {motion.comparable[side] &&
                      reference?.comparable[side] &&
                      reference[side].angle !== null && (
                        <line
                          x1="35"
                          x2="316"
                          y1={94 - (reference[side].angle * 82) / 180}
                          y2={94 - (reference[side].angle * 82) / 180}
                          stroke="currentColor"
                          opacity="0.45"
                          strokeDasharray="2 4"
                        />
                      )}
                    <path
                      d={chartLine(motion.history, side, motion.t)}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={side === 'right' ? '5 5' : undefined}
                    />
                    <circle cx={316} cy={94 - (angle * 82) / 180} r="3.5" fill="currentColor" />
                  </g>
                );
              })}
          </svg>
        </>
      )}
    </div>
  );
}
