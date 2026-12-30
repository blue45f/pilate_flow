import { useLayoutEffect, useRef } from 'react';
import { joints, sideLabels, sides, type Joint, type Motion, type Side } from './motion';
import type { Point2D } from './projection';
import { guideShape } from './jointOverlay';

const tips: Record<Joint, string> = {
  knee: '무릎을 펴면 두 선 사이의 각이 커져요. 다리를 카메라 쪽으로 돌리면 같은 자세도 달라 보여요.',
  hip: '몸통과 허벅지를 가까이 접을수록 각이 작아져요. 등을 굽혀도 어깨 위치가 달라져 값이 바뀌어요.',
  shoulder: '팔과 몸통이 벌어질수록 각이 커져요. 팔이 안팎으로 돌아간 정도는 알기 어려워요.',
  elbow: '팔꿈치를 펴면 두 선 사이의 각이 커져요. 카메라 쪽으로 손을 뻗으면 팔이 짧아 보여요.',
  ankle:
    '발끝을 정강이 쪽으로 당기면 각이 작아져요. 신발이나 기구에 가리면 발 앞쪽을 찾기 어려워요.',
};

function pointNames(joint: Joint) {
  const {
    label,
    rays: [from, to],
  } = joints[joint];
  return [from, label, to];
}

function missingPoint(sample: Motion | null, joint: Joint, side: Side) {
  if (!sample) return '장면 확인 중';
  if (sample.visibility === 'none') return '사람을 찾지 못했어요.';
  if (sample.visibility === 'multiple') return '여러 사람이 보여요.';
  const problem = sample.issues[side];
  if (!problem || problem.kind === 'unstable') return '점 위치를 다시 확인 중이에요.';
  const name = pointNames(joint)[problem.point];
  switch (problem.kind) {
    case 'unclear':
      return name + ' 위치가 불분명해요.';
    case 'edge':
      return name + ' 위치가 화면 끝에 걸려요.';
    case 'short':
      return name + ' 쪽 선이 너무 짧아요.';
    case 'overlap':
      return '양쪽 ' + name + ' 위치가 겹쳐요.';
  }
}

function Arc({
  sample,
  joint,
  side,
  mirrored,
  slot,
}: {
  sample: Motion | null;
  joint: Joint;
  side: Side;
  mirrored: boolean;
  slot?: 'A' | 'B';
}) {
  const shape = sample && guideShape(sample, joint, side, mirrored);
  const label = [slot, sideLabels[side], joints[joint].label].filter(Boolean).join(' ');
  if (!shape)
    return (
      <div className="pose-angle-missing">
        <b>
          {slot && slot + ' · '}
          {sideLabels[side]}
        </b>
        <span>{missingPoint(sample, joint, side)}</span>
      </div>
    );
  const { center, from, to, sweep } = shape;
  const degrees = sample?.[side].angle ?? shape.degrees;
  const radius = Math.min(20, Math.min(from.length, to.length) * 0.53);
  const pair = ({ x, y }: Point2D) => x + ' ' + y;
  const pointAt = (angle: number) =>
    pair({ x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) });
  const arc = `M${pointAt(from.angle)} A${radius} ${radius} 0 0 ${sweep < 0 ? 0 : 1} ${pointAt(to.angle)}`;
  return (
    <div className={'pose-angle-side pose-side--' + side}>
      <svg
        role="img"
        viewBox="0 0 136 92"
        aria-label={label + ' 화면 각도 ' + Math.round(degrees) + '도'}
        data-testid={'pose-guide-' + (slot ?? 'A') + '-' + side}
      >
        <path d={arc + ' L' + pair(center) + ' Z'} fill="currentColor" opacity=".15" />
        <path d={arc} fill="none" stroke="currentColor" strokeWidth="2" />
        <path
          d={`M${pair(from.end)} L${pair(center)} L${pair(to.end)}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeDasharray={side === 'right' ? '5 3' : undefined}
        />
        <g fill="var(--paper)" stroke="currentColor" strokeWidth="2.5">
          <rect x={from.end.x - 4} y={from.end.y - 4} width="8" height="8" rx="1" />
          <circle cx={center.x} cy={center.y} r="5" fill="currentColor" />
          <path d={`M${to.end.x} ${to.end.y - 5} l5 5 -5 5 -5 -5 Z`} />
        </g>
      </svg>
      {slot && (
        <b>
          {slot} · {sideLabels[side]} {Math.round(degrees)}°
        </b>
      )}
    </div>
  );
}

function viewLimit(sample: Motion | null) {
  if (!sample) return '';
  if (sample.visibility === 'both') {
    if (!sample.comparable.left || !sample.comparable.right)
      return '움직임이 빨라 잠시 차이를 숨겼어요.';
    if (sample.sideDifference === null) return '좌우 선 길이가 크게 달라 차이를 숨겼어요.';
  }
  return '';
}

export function AngleGuide({
  motion,
  comparison,
  joint,
  mirrored,
}: {
  motion: Motion | null;
  comparison?: Motion | null;
  joint: Joint;
  mirrored: boolean;
}) {
  const figure = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    figure.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, []);
  const samples = comparison === undefined ? [motion] : [motion, comparison];
  const visible = samples.some((sample) => sides.some((side) => sample?.[side].angle != null));
  return (
    <figure ref={figure} className="pose-angle-guide" data-testid="pose-angle-guide">
      <div className="pose-angle-key">
        {pointNames(joint).map((name, i) => (
          <span key={name} data-point={i}>
            {name}
          </span>
        ))}
      </div>
      {samples.map((sample, index) => {
        const limit = viewLimit(sample);
        const message = missingPoint(sample, joint, 'left');
        const sameProblem =
          sample?.left.angle == null &&
          sample?.right.angle == null &&
          message === missingPoint(sample, joint, 'right');
        const slot = comparison === undefined ? undefined : index === 0 ? 'A' : 'B';
        return (
          <div key={index} className="pose-angle-pair">
            {sameProblem ? (
              <span className="pose-angle-shared">
                {slot && slot + ' · '}
                {message}
              </span>
            ) : (
              sides.map((side) => (
                <Arc
                  key={side}
                  sample={sample}
                  joint={joint}
                  side={side}
                  mirrored={index === 0 && mirrored}
                  slot={slot}
                />
              ))
            )}
            {limit && (
              <span>
                {slot && slot + ' · '}
                {limit}
              </span>
            )}
          </div>
        );
      })}
      <figcaption>
        {visible && (
          <span className="sr-only">
            {joints[joint].label}에서 {joints[joint].rays.join(' 그리고 ')} 방향으로 이은 두 선
            사이의 작은 각이에요.{' '}
          </span>
        )}
        {visible
          ? tips[joint]
          : '가운데 점에서 양 끝으로 이은 두 선 사이를 재요. 세 점이 분명하고 좌우가 구분되면 숫자가 나타나요.'}
      </figcaption>
    </figure>
  );
}
