import { pine, coral, paper, sage, rope, sand, swing, between, type Point } from './geometry';

export function Rail({
  a,
  b,
  color = pine,
  width = 3,
  dotted = false,
}: {
  a: Point;
  b: Point;
  color?: string;
  width?: number;
  dotted?: boolean;
}) {
  return (
    <path
      d={`M${a}L${b}`}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dotted ? '4 5' : undefined}
      fill="none"
    />
  );
}

export function Anchor({
  at,
  radius = 4,
  color = pine,
}: {
  at: Point;
  radius?: number;
  color?: string;
}) {
  return <circle cx={at[0]} cy={at[1]} r={radius} fill={paper} stroke={color} strokeWidth={2.4} />;
}

export function Vector({
  a,
  b,
  color = coral,
  width = 2.8,
}: {
  a: Point;
  b: Point;
  color?: string;
  width?: number;
}) {
  const degrees = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const end1 = swing(b, 8, degrees + 143);
  const end2 = swing(b, 8, degrees - 143);
  return (
    <path d={`M${a}L${b}M${end1}L${b}L${end2}`} stroke={color} fill="none" strokeWidth={width} />
  );
}

export function Ground({
  y = 149,
  from = 54,
  to = 306,
}: {
  y?: number;
  from?: number;
  to?: number;
}) {
  return (
    <>
      <Rail a={[from, y + 2]} b={[to, y + 2]} color="#e1dfd2" width={5} />
      <Rail a={[from, y]} b={[to, y]} color={sage} width={2.5} />
    </>
  );
}

export function Label({
  children,
  x = 180,
  y = 174,
  color = pine,
}: {
  children: string;
  x?: number;
  y?: number;
  color?: string;
}) {
  return (
    <text x={x} y={y} fontWeight="650" fill={color}>
      {children}
    </text>
  );
}

export function Strap({
  from,
  to,
  loop = false,
  angle = 0,
}: {
  from: Point;
  to: Point;
  loop?: boolean;
  angle?: number;
}) {
  return (
    <>
      <Rail a={from} b={to} color={rope} width={2.5} />
      <Rail a={between(from, to, 0.2)} b={between(from, to, 0.28)} color={sand} width={4} />
      <Anchor at={from} radius={3.6} color={rope} />
      <g transform={`translate(${to}) rotate(${angle})`}>
        {loop ? (
          <path d="M-8 -4Q-8 11 0 10Q9 10 8 -4" stroke="#a87648" strokeWidth={4} fill="none" />
        ) : (
          <path d="M-6 0H6" stroke={rope} strokeWidth={5} />
        )}
      </g>
    </>
  );
}

export function Coil({ from, to, color = rope }: { from: Point; to: Point; color?: string }) {
  const turn = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI + 90;
  const points = Array.from({ length: 15 }, (_, i) =>
    swing(between(from, to, (i + 3) / 20), (i % 2 ? 1 : -1) * 2.8, turn),
  );
  return (
    <path
      fill="none"
      stroke={color}
      strokeWidth={1.7}
      d={`M${from}L${between(from, to, 0.11)}L${points.join(' ')}L${between(from, to, 0.89)}L${to}`}
    />
  );
}
