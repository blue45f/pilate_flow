import { Front, Instructor } from './Instructor';
import {
  Anchor,
  Label,
  Rail,
  Strap,
  Vector,
  bend,
  between,
  coral,
  offset,
  pine,
  sage,
  sand,
  swing,
  type Point,
  type Phase,
} from './elements';

// A side view keeps the carriage movement separate from foot contact.
// A second, perpendicular view shows where the toes and knees point.
function Bed({ x }: { x: number }) {
  return (
    <>
      <Rail a={[37, 106]} b={[235, 106]} width={7} color={sand} />
      <Rail a={[229, 34]} b={[229, 104]} width={6} color={sand} />
      <Rail a={[222, 33]} b={[222, 99]} width={8} />
      <Rail a={[x - 69, 96]} b={[x + 28, 96]} width={7} color={sage} />
      <Rail a={[x - 40, 94]} b={[x - 40, 89]} width={6} />
      <Rail a={[x - 63, 100]} b={[x + 21, 100]} width={3} />
    </>
  );
}

type Action = 'land' | 'run' | 'curl' | 'high' | 'bridge' | 'heel';
type Limb = readonly [Point, Point, number];
function Profile({ action, phase: t, title }: Phase & { action: Action; title: string }) {
  const running = action === 'run';
  const high = action === 'high';

  const bridge = action === 'bridge';
  const heel = action === 'heel';
  const curl = action === 'curl' ? t : 0;
  const land = action === 'land';
  const push = land ? 1 - t : running ? Math.sin(t * Math.PI) : t;
  const x = heel ? 158 : bridge ? 179 - 10 * t : 177 - (land ? 26 : 24) * push;
  const hip: Point = [x, bridge ? 63 : 85];
  const shoulder = offset(hip, bridge ? -35 : -41 + 3 * curl, bridge ? 21 : -1 - 12 * curl);
  function foot(raised: number, back = false): Limb {
    const angle = heel ? -90 + 52 * raised : land ? -90 + 38 * push : -90;
    const gap =
      land || heel
        ? Math.max(
            0,
            13 * Math.cos((angle * Math.PI) / 180) - 6 - 5 * Math.sin((angle * Math.PI) / 180),
          )
        : bridge
          ? 0
          : 11 * push;
    const lower: Point = [212 - gap, heel ? 86 - 7 * raised : 73];
    const ankle = running ? between(lower, [x + 29, 56], raised) : lower;
    const knee = bend(hip, ankle, 30, 28, -1);
    const adjust = (p: Point) => (back ? offset(p, -0.6, -1.5) : p);
    return [adjust(knee), adjust(ankle), angle + raised * (running ? 36 : 0)];
  }
  const active = foot(heel || running ? t : 0);
  const other: Limb | undefined = high
    ? [offset(hip, 1, -29), offset(hip, 2, -57), -74]
    : heel || running
      ? foot(1 - t, true)
      : undefined;
  const elbow = swing(shoulder, 21, action === 'curl' ? -87 + 100 * t : 5);
  const hand = swing(elbow, 19, action === 'curl' ? -88 + 105 * t : 3);
  return (
    <>
      <g transform="translate(-27 -17) scale(1.5)">
        <Bed x={x} />
        {action === 'curl' && (
          <>
            <Rail a={[39, 70]} b={[39, 105]} color={sand} width={4} />
            <Strap from={[39, 70]} to={hand} />
          </>
        )}
        {bridge && <Rail a={[128, 63]} b={[207, 63]} dotted color={sage} width={2} />}
        {high && <Rail a={[x, 10]} b={hip} dotted color={sage} width={2} />}
        <Instructor
          hip={hip}
          shoulder={shoulder}
          curve={curl * 4}
          headAngle={-90 + 32 * curl}
          arm={[elbow, hand, action === 'curl' ? -85 + 100 * t : 0]}
          leg={active}
          farLeg={other}
        />
        <Anchor at={hip} radius={3.2} />
        {high && other && (
          <>
            <Vector a={[x - 13, 48]} b={[x - 13, 18]} />
            <Anchor at={other[1]} radius={3.2} color={coral} />
          </>
        )}
        {bridge && <Vector a={[x + 13, 45]} b={[x - 13, 45]} />}

        {action === 'curl' && (
          <>
            <Vector a={[128, 23]} b={[152, 41]} />
            <Anchor at={hand} radius={3.2} color={coral} />
          </>
        )}
        {running && other && (
          <>
            <Anchor at={active[1]} radius={3.3} />
            <Anchor at={other[1]} radius={3.4} color={coral} />
            <Vector a={[x + 7, 60]} b={[x + 7, 35]} />
          </>
        )}
        {(heel || land) && (
          <>
            <Anchor at={active[1]} radius={3.3} color={coral} />
            {heel && other && <Anchor at={other[1]} radius={3.1} />}
            {heel ? <Vector a={[210, 65]} b={[194, 65]} /> : <Vector a={[188, 42]} b={[214, 42]} />}
          </>
        )}
      </g>
      <Label>{title}</Label>
    </>
  );
}

export function Landing(p: Phase) {
  return <Profile {...p} action="land" title="발가락에서 발볼을 거쳐 뒤꿈치로" />;
}
export function RunJump(p: Phase) {
  return <Profile {...p} action="run" title="발을 바꿔도 골반은 나란히" />;
}
export function SideJump({ phase: t }: Phase) {
  const x = 145 + 24 * t;
  const ankle: Point = [11, 55 - 12 * t];
  return (
    <>
      <g transform="translate(-27 -17) scale(1.5)">
        <Bed x={x} />
        <g transform={`translate(${x} 80) rotate(-90)`}>
          <Front
            hip={[0, 0]}
            arms={[
              [[-9, -53], [-6, -70], -92],
              [[16, -14], [-6, -8], 150],
            ]}
            legs={[
              [[-7, 26], [-8, 5], 182],
              [bend([6, 0], ankle, 28, 28, -1), ankle],
            ]}
          />
        </g>
        <Anchor at={[x, 80]} radius={3.2} />
        <Vector a={[185, 39]} b={[211, 56]} />
        <Anchor at={[x + ankle[1], 69]} color={coral} radius={3.3} />
      </g>
      <Label>아래 다리는 접고 위쪽 발로 착지</Label>
    </>
  );
}
export function CurlJump(p: Phase) {
  return <Profile {...p} action="curl" title="양팔은 골반 쪽으로 · 윗등은 살짝" />;
}
export function ReachJump(p: Phase) {
  return <Profile {...p} action="high" title="든 다리는 골반에서 천장으로" />;
}
export function BridgeJump(p: Phase) {
  return <Profile {...p} action="bridge" title="발과 윗등을 딛고 높이 지키기" />;
}
export function AnkleJump(p: Phase) {
  return <Profile {...p} action="heel" title="발볼은 그대로 · 뒤꿈치는 번갈아" />;
}

export function KickBack({ phase: t }: Phase) {
  const hip: Point = [182 - 34 * t, 57];
  const shoulder = offset(hip, -42, 1);
  const ankle: Point = [212 - t * 8, 62 - t * 5];
  const hand = offset(shoulder, 0, 31);
  return (
    <>
      <g transform="translate(-27 -17) scale(1.5)">
        <Bed x={hip[0]} />
        <Rail a={[84, 51]} b={[209, 51]} color={sage} dotted width={2} />
        <Instructor
          hip={hip}
          shoulder={shoulder}
          face={-1}
          arm={[offset(hand, 0, -15), hand, 180]}
          leg={[bend(hip, ankle, 29, 28, 1), ankle, -90]}
          farLeg={[offset(hip, -2, 31), offset(hip, 19, 31), -170]}
        />
        <Anchor at={hand} radius={3.5} />
        <Anchor at={offset(hip, -2, 31)} radius={3.5} />
        <Vector a={[178, 31]} b={[209, 31]} />
        <Anchor at={ankle} color={coral} radius={3.3} />
      </g>
      <Label>한쪽 다리를 밀어도 등 높이는 그대로</Label>
    </>
  );
}
// Looking towards the board. The dashed footprints stay at the landing sites.
type Pattern = 'tap' | 'wide' | 'cross' | 'ball' | 'switch';
function Board({ pattern, phase: t, title }: Phase & { pattern: Pattern; title: string }) {
  const tap = pattern === 'tap';
  const wide = pattern === 'wide';
  const cross = pattern === 'cross';
  const ball = pattern === 'ball';
  const turn = pattern === 'switch';
  const spread = cross ? -16 + 74 * t : turn ? 23 + 35 * t : wide ? 58 : tap ? 35 - 19 * t : 25;
  const x = wide ? 48 + 9 * t : cross ? -3 + 51 * t : turn ? 14 + 33 * t : tap ? 22 - 5 * t : 25;
  const y = ball ? 85 - 31 * t : wide ? 64 + 18 * t : 69;
  const heading = ball ? 0 : cross ? 6 + 18 * t : 23;
  const foot =
    'M-10 12 Q-15 2 -11 -13 C-8 -24 8 -23 12 -14 Q17 -7 9 9 C6 15 9 23 3 27 Q-4 32 -9 24 Q-12 21 -10 12Z';
  return (
    <>
      <rect
        x="74"
        y="8"
        width="212"
        height="115"
        rx="18"
        fill="#f1e1c8"
        stroke={sand}
        strokeWidth="3"
      />
      <rect
        x="80"
        y="14"
        width="200"
        height="103"
        rx="13"
        fill="#f5f3e7"
        stroke={sage}
        strokeWidth="2"
      />
      <Rail a={[180, 16]} b={[180, 115]} color={sage} dotted width={1.4} />
      {([-1, 1] as const).map((side) => {
        const to: Point = [180 + side * spread, ball ? 58 - 28 * t : 48];
        const knee: Point = [180 + side * x, y];
        const target = turn || wide || cross ? 58 : tap ? 35 : 25;
        const base: Point = [180 + side * 20, 138];
        return (
          <g key={side}>
            {!ball && (
              <path
                d={foot}
                transform={`translate(${180 + side * target},48) rotate(${side * 23}) scale(${side},1)`}
                fill="none"
                stroke={sage}
                strokeWidth="2"
                strokeDasharray="3 4"
              />
            )}
            <path
              d={foot}
              transform={`translate(${to}) rotate(${side * heading}) scale(${side},1)`}
              fill="#ffc9a5"
              stroke="#bc805e"
              strokeWidth="1.8"
            />
            <path
              d={`M${base} L${knee} L${offset(to, -side * 5, 14)}`}
              stroke={side === 1 ? pine : '#52766d'}
              strokeWidth="19"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Anchor at={knee} radius={5.5} color={coral} />
            {(wide || turn) && (
              <Vector a={offset(to, side * 18, 11)} b={offset(to, side * 33, -20)} />
            )}
          </g>
        );
      })}
      {ball ? (
        <>
          <circle cx="180" cy={y + 14} r="16" fill="#e2b75f" stroke="#af793b" strokeWidth="2" />
          <path d={`M168 ${y + 14}q4 -12 16 -11`} fill="none" stroke="#fff3cd" strokeWidth="3" />
          <Vector a={[124, 100]} b={[124, 61]} />
          <Vector a={[236, 100]} b={[236, 61]} />
        </>
      ) : tap ? (
        <>
          <Vector a={[96, 89]} b={[131, 89]} />
          <Vector a={[264, 89]} b={[229, 89]} />
        </>
      ) : cross ? (
        <>
          <Vector a={[128, 93]} b={[99, 93]} />
          <Vector a={[232, 93]} b={[261, 93]} />
        </>
      ) : null}
      <Label>{title}</Label>
    </>
  );
}

export function Tap(p: Phase) {
  return <Board {...p} pattern="tap" title="발끝은 벌리고 뒤꿈치만 가까이" />;
}
export function Wide(p: Phase) {
  return <Board {...p} pattern="wide" title="발끝이 향한 쪽으로 무릎 굽히기" />;
}
export function CrossJump(p: Phase) {
  return <Board {...p} pattern="cross" title="엇갈린 두 다리를 벌린 뒤 착지" />;
}
export function BallJump(p: Phase) {
  return <Board {...p} pattern="ball" title="무릎 바로 위 · 공은 두 다리 사이에" />;
}
export function SwitchJump(p: Phase) {
  return <Board {...p} pattern="switch" title="발 간격을 바꿔도 무릎은 발끝 쪽" />;
}
