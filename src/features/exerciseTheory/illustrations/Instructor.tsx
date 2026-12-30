import { between, offset, swing, type Point } from './elements';

const skin = '#f3b893';
const shade = '#ce8761';
const hair = '#513933';
const leggings = '#284d43';
const dark = '#183c35';
const shirt = '#d66853';

type Limb = readonly [joint: Point, end: Point, angle?: number];
type Side = -1 | 1;

interface FigureProps {
  hip: Point;
  shoulder: Point;
  arm: Limb;
  leg: Limb;
  farArm?: Limb;
  farLeg?: Limb;
  face?: Side;
  headAngle?: number;
  curve?: number;
  fringe?: boolean;
}

function angle(a: Point, b: Point) {
  return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
}

function Segment({
  a,
  b,
  start,
  end,
  fill,
  contour = 0,
}: {
  a: Point;
  b: Point;
  start: number;
  end: number;
  fill: string;
  contour?: number;
}) {
  const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
  return (
    <g transform={`translate(${a}) rotate(${angle(a, b)})`} fill={fill}>
      <path
        d={`M0 ${-start} Q${d * 0.45} ${-start - contour} ${d} ${-end} A${end} ${end} 0 1 1 ${d} ${end} Q${d * 0.4} ${start + contour * 0.5} 0 ${start} A${start} ${start} 0 1 1 0 ${-start}Z`}
      />
    </g>
  );
}

function Leg({
  hip,
  limb: [knee, ankle, footAngle = 0],
  behind,
  face,
}: {
  hip: Point;
  limb: Limb;
  behind?: boolean;
  face: Side;
}) {
  const color = behind ? dark : leggings;
  return (
    <>
      <g transform={`translate(${ankle}) rotate(${footAngle}) scale(${face} 1)`}>
        <path d="M-3 -3L2 -3Q2 0 5 1L12 3Q14 4 12 6H-2Q-6 6-3 -3" fill={behind ? shade : skin} />
        <path d="M3 4L12 4" stroke="#fff8e6" strokeWidth="2.1" />
      </g>
      <Segment a={knee} b={ankle} start={4.4} end={3} contour={1.9} fill={color} />
      <Segment a={hip} b={knee} start={7.9} end={4.7} fill={color} contour={1.1} />
      {!behind && (
        <>
          <path
            d={`M${between(hip, knee, 0.08)}L${between(hip, knee, 0.81)}`}
            stroke="#5b8173"
            strokeWidth=".9"
            fill="none"
          />
          <circle cx={hip[0]} cy={hip[1]} r={8} fill={color} />
        </>
      )}
    </>
  );
}

function Arm({
  shoulder,
  limb: [elbow, wrist, handAngle],
  behind,
}: {
  shoulder: Point;
  limb: Limb;
  behind?: boolean;
}) {
  const color = behind ? shade : skin;
  return (
    <>
      <Segment a={shoulder} b={elbow} start={4.2} end={3.1} fill={color} />
      <Segment a={elbow} b={wrist} start={3.2} end={2.2} fill={color} contour={0.55} />
      <Segment
        a={wrist}
        b={swing(wrist, 6, handAngle ?? angle(elbow, wrist))}
        start={2.4}
        end={1.7}
        fill={color}
      />
    </>
  );
}

function Portrait({
  at,
  rotation,
  face,
  fringe,
}: {
  at: Point;
  rotation: number;
  face: Side;
  fringe: boolean;
}) {
  return (
    <g transform={`translate(${at}) rotate(${rotation}) scale(${face} 1)`}>
      <circle cx="-7" cy="-6" r={5} fill={hair} />
      <path d="M-11 -6Q-10 -10 -6 -9" stroke="#85635a" strokeWidth={1.25} fill="none" />
      <path d="M-8 -2Q-7 -10 2 -8Q9 -7 8 1L9.5 3L8 3.4Q7.5 8 5 8Q-7 8 -8 -2" fill={skin} />
      <path d="M-2 8Q-11 6 -9 -3C-8 -13 6 -13 8 -5Q6 -6 4 -5L2 -1Q0 2-3 1L-2 8" fill={hair} />
      <path d="M-6 -5Q-3 -9 2 -8" fill="none" stroke="#866057" strokeWidth={1.3} />
      {fringe && <path d="M3 -7Q8 -5 6 -.5L3 -3L1 1L-.5 -4" fill={hair} />}
      <path d="M3 .3L5 .5" stroke={hair} strokeWidth={1.1} />
      <circle cx={2} cy={3} r={1.65} fill="#e58c72" />
      <circle cx={-3} cy={2} r={1.7} fill={skin} />
    </g>
  );
}

/** A side view with fixed contacts. Points are hip, shoulder and the ends of each segment. */
export function Instructor({
  hip,
  shoulder,
  arm,
  leg,
  farArm,
  farLeg,
  face = 1,
  headAngle,
  curve = 0,
  fringe = true,
}: FigureProps) {
  const rotation = angle(hip, shoulder) + 90;
  const height = Math.hypot(hip[0] - shoulder[0], hip[1] - shoulder[1]);
  const headTurn = headAngle ?? rotation;
  const head = swing(shoulder, 15, headTurn - 90);
  const farOffset = (p: Point) => offset(p, -3 * face, -1);
  const far = (limb: Limb): Limb => [farOffset(limb[0]), farOffset(limb[1]), limb[2]];
  return (
    <>
      <Arm shoulder={shoulder} limb={farArm ?? far(arm)} behind />
      <Leg hip={hip} limb={farLeg ?? far(leg)} behind face={face} />
      <Segment a={shoulder} b={head} start={4.2} end={3.1} fill={shade} />
      <g transform={`translate(${hip}) rotate(${rotation}) scale(${face} ${height / 40})`}>
        <path
          d={`M-8 2Q-13 -3 -8 -12 Q${curve - 11} -30 -6 -40Q-2 -48 5 -42L8 -36Q13 -31 9 -27Q${curve + 7} -18 8 -11L7 1Z`}
          fill={shirt}
        />
        <path
          d={`M-6 -39 Q${curve - 8} -22 -6 -12`}
          stroke="#a34638"
          strokeWidth={2.2}
          fill="none"
        />
        <path d="M-4 -42Q1 -46 5 -41L9 -35" stroke="#ffd4ba" strokeWidth={1.65} fill="none" />
        <path d="M-10 -11L8 -12L9 1Q-1 13 -9 4Q-12 -4 -10 -11" fill={leggings} />
        <path d="M-9 -9L7 -10" stroke="#6e9b89" strokeWidth={1.6} />
      </g>
      <Leg hip={hip} limb={leg} face={face} />
      <Portrait at={head} face={face} rotation={headTurn} fringe={fringe} />
      <Arm shoulder={shoulder} limb={arm} />
    </>
  );
}

interface FrontProps {
  hip: Point;
  arms: readonly [Limb, Limb];
  legs: readonly [Limb, Limb];
}

export function Front({ hip, arms, legs }: FrontProps) {
  return (
    <>
      <g transform={`translate(${hip})`}>
        <path d="M-4 -37V-49H4V-37" fill={shade} />
        <circle cy={-62} cx={3} r={5} fill={hair} />
        <ellipse cy={-54} rx={10} ry={10.5} fill={hair} />
        <ellipse cy={-52} rx={8} ry={8.5} fill={skin} />
        <path d="M-9 -59Q0 -67 9 -58L9 -51Q5 -54 4 -57Q0 -53 -9 -51" fill={hair} />
        <path
          d="M-4 -52h1M3 -52h1M-1 -47Q0 -46 1 -47"
          stroke={hair}
          strokeWidth={1.25}
          fill="none"
        />
        <path
          d="M-10 -9Q-7 -22 -14 -34Q-14 -42 -5 -40Q0 -36 5 -40Q14 -42 14 -34Q7 -22 10 -9Z"
          fill={shirt}
        />
        <path d="M-10 -39Q0 -24 10 -39" fill="none" stroke="#ffd4ba" strokeWidth={1.6} />
        <path d="M-10 -10H10L12 0Q0 12-12 0Z" fill={leggings} />
        <path d="M-9 -8H9" stroke="#6e9b89" strokeWidth={1.6} />
      </g>
      {([-1, 1] as const).map((side, i) => (
        <g key={side}>
          <Leg hip={offset(hip, side * 6, 0)} limb={legs[i]} face={side} />
          <Arm shoulder={offset(hip, side * 12, -35)} limb={arms[i]} />
        </g>
      ))}
    </>
  );
}
