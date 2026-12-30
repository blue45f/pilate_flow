import { Instructor, Front } from './Instructor';
import {
  Anchor,
  Coil,
  Ground,
  Label,
  Rail,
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
const skin = '#edb08a';

function Pedal({
  x,
  y,
  width = 33,
  active = false,
  spring = true,
}: {
  x: number;
  y: number;
  width?: number;
  active?: boolean;
  spring?: boolean;
}) {
  return (
    <>
      {spring && <Coil from={[x, 78]} to={[x, y]} color={sage} />}
      <Rail
        a={[x - width / 2, y + 3]}
        b={[x + width / 2, y + 3]}
        color={active ? coral : pine}
        width={8}
      />
      <Rail
        a={[x - width / 2 + 2, y + 6]}
        b={[x + width / 2 - 2, y + 6]}
        color={active ? '#823022' : '#18362b'}
        width={2}
      />
    </>
  );
}

function Board({ y = 82 }: { y?: number }) {
  return (
    <>
      <rect x="127" y={y} width="106" height={146 - y} rx={4} fill="#ead5b7" />
      <rect x="135" y={y + 4} width="90" height={140 - y} rx={4} fill="#fff6ea" />
      <Rail a={[126, y]} b={[234, y]} color={pine} width={10} />
    </>
  );
}

function Walk({ phase: t, stand = false }: Phase & { stand?: boolean }) {
  const h1 = 140 - 19 * t,
    h2 = 121 + 19 * t;
  const hip: Point = [180, stand ? 80 : 72];
  const hands: readonly [Point, Point] = stand
    ? [
        [131, 47],
        [229, 47],
      ]
    : [
        [143, 71],
        [217, 71],
      ];
  return (
    <>
      <Ground />
      {!stand && <Board y={80} />}
      {stand && <path d="M131 146V33M229 146V33" stroke={sand} strokeWidth={6} />}
      <Pedal x={157} y={h1} active={t < 0.5} spring={!stand} />
      <Pedal x={203} y={h2} active={t >= 0.5} spring={!stand} />
      <Front
        hip={hip}
        arms={[
          [bend([168, hip[1] - 35], hands[0], 22, 21, -1), hands[0], 180],
          [bend([192, hip[1] - 35], hands[1], 22, 21, 1), hands[1], 0],
        ]}
        legs={[
          [
            [162, h1 - 35],
            [163, h1 - 7],
          ],
          [
            [198, h2 - 35],
            [197, h2 - 7],
          ],
        ]}
      />
      <Anchor at={[157, h1 - 2]} radius={3} />
      <Anchor at={[203, h2 - 2]} radius={3} />
      <Vector a={[t < 0.5 ? 105 : 255, 108]} b={[t < 0.5 ? 105 : 255, 135]} />
      <Vector a={[t < 0.5 ? 255 : 105, 135]} b={[t < 0.5 ? 255 : 105, 108]} color={pine} />
      {!stand && <Rail a={[168, 76]} b={[192, 76]} width={2.4} color={sage} />}
      <Label>{stand ? '손은 제자리에 · 발볼은 페달에' : '앉은 자리는 그대로 · 발은 번갈아'}</Label>
    </>
  );
}
export function SeatedWalk({ phase }: Phase) {
  return <Walk phase={phase} />;
}
export function StandingWalk({ phase }: Phase) {
  return <Walk stand phase={phase} />;
}

type Press = 'swim' | 'kneel' | 'bear' | 'side' | 'back' | 'roll';

// Only the two contacts with the moving pedals are enlarged. This is not a view of the whole apparatus.
function Palms({ phase: t, mode }: { phase: number; mode: Press }) {
  const handsOnly = mode === 'roll';
  const rear = mode === 'back';
  const side = mode === 'side';
  const alternating = ['swim', 'bear', 'back'].includes(mode);
  const stroke = mode === 'bear' ? 9 : mode === 'swim' ? 21 : 16;
  const leftY = 116 + (alternating || handsOnly ? (1 - t) * stroke : 0);
  const rightY = 116 + (alternating || !handsOnly ? t * stroke : 0);
  const tilt = mode === 'bear' || handsOnly ? 0 : (leftY - rightY) * 0.45;
  const left: Point = [147, 50 + tilt],
    right: Point = [213, 50 - tilt];
  const lPalm: Point = [138, leftY - 7],
    rPalm: Point = [222, rightY - 7];
  const label = {
    swim: '한 손을 내리면 반대쪽 가슴이 열려요',
    kneel: '한 손은 같은 높이에',
    bear: '두 손이 바뀌어도 가슴은 정면에',
    side: '뒤 페달은 그대로 · 앞 페달만 아래로',
    back: '어깨뼈와 같은 쪽 손이 내려가요',
    roll: '두 손이 같은 높이로 돌아와요',
  }[mode];
  return (
    <>
      <Ground />
      <Pedal x={138} y={leftY} width={67} active={leftY > rightY} spring={false} />
      <Pedal x={222} y={rightY} width={67} active={rightY > leftY} spring={false} />
      {handsOnly ? (
        <g>
          <Rail a={[145, 21]} b={[155, 71]} color={pine} width={14} />
          <Rail a={[215, 21]} b={[215 + 13 * (1 - t), 68]} color={pine} width={14} />
          <Anchor at={[215 + 13 * (1 - t), 68]} color={coral} />
          <Rail a={[210 + 13 * (1 - t), 72]} b={[144, 116]} color={sage} width={2.2} dotted />
        </g>
      ) : (
        <g transform={`rotate(${-tilt * 1.65} 180 50)`}>
          <path d="M145 49Q150 37 180 37T215 49L200 93H160Z" fill="#dc715b" />
          {rear ? (
            <path d="M156 47L172 52L165 68ZM204 47L188 52L195 68Z" fill="#ffd6ae" />
          ) : (
            <path d="M146 48Q180 65 214 48" stroke="#ffdec8" strokeWidth={3} fill="none" />
          )}
          <ellipse cx="180" cy="30" rx="14" ry="16" fill="#593b32" />
          <circle cx="180" cy={rear ? 32 : 17} r="8" fill="#664037" />
          {!rear && <path d="M168 27L185 22L191 28Q191 42 180 45Q168 42 168 27" fill={skin} />}
        </g>
      )}
      {handsOnly ? (
        <>
          <Rail a={[112, 38]} b={lPalm} color={skin} width={11} />
          <Rail a={[248, 38]} b={rPalm} color={skin} width={11} />
        </>
      ) : (
        <>
          <path
            d={`M${left}L${bend(left, lPalm, 41, 37, 1)}L${lPalm}M${right}L${bend(right, rPalm, 41, 37, -1)}L${rPalm}`}
            fill="none"
            stroke={skin}
            strokeWidth={12}
          />
          <Anchor at={left} radius={4} />
          <Anchor at={right} radius={4} />
        </>
      )}
      <Rail a={offset(lPalm, -7, 3)} b={offset(lPalm, 7, 3)} width={8} color={skin} />
      <Rail a={offset(rPalm, -7, 3)} b={offset(rPalm, 7, 3)} width={8} color={skin} />
      <Anchor at={lPalm} color={leftY > rightY ? coral : pine} />
      <Anchor at={rPalm} color={rightY > leftY ? coral : pine} />
      {side && (
        <>
          <Label x={66} y={117}>
            뒤
          </Label>
          <Label x={294} y={117}>
            앞
          </Label>
        </>
      )}
      {!side &&
        (handsOnly && t > 0.5 ? (
          <Rail a={[124, 106]} b={[236, 106]} color={sage} width={2} dotted />
        ) : (
          <Vector a={[leftY > rightY ? 76 : 284, 90]} b={[leftY > rightY ? 76 : 284, 120]} />
        ))}
      <Label>{label}</Label>
    </>
  );
}

export function ProneSwim({ phase }: Phase) {
  return <Palms mode="swim" phase={phase} />;
}
export function KneelingTurn({ phase }: Phase) {
  return <Palms mode="kneel" phase={phase} />;
}
export function HoverPress({ phase }: Phase) {
  return <Palms mode="bear" phase={phase} />;
}
export function ShoulderPress({ phase }: Phase) {
  return <Palms mode="back" phase={phase} />;
}
export function RollPress({ phase }: Phase) {
  return <Palms mode="roll" phase={phase} />;
}
export function SidePress({ phase }: Phase) {
  return <Palms mode="side" phase={phase} />;
}

export function MermaidTurn({ phase: t }: Phase) {
  const shoulder: Point = [184 + 9 * t, 59 + 5 * t];
  const hand: Point = [214, 81 + 6 * t];
  const other = swing(shoulder, 45, -45 + 64 * t);
  return (
    <>
      <Ground />
      <path d="M121 148V99H181L184 148" stroke={sand} strokeWidth={7} fill="none" />
      <Rail a={[120, 94]} b={[180, 94]} width={11} />
      <Pedal x={214} y={hand[1] + 3} width={19} active={t < 0.5} spring={false} />
      <Pedal x={241} y={81} width={19} spring={false} />
      <Instructor
        hip={[155, 81]}
        shoulder={shoulder}
        headAngle={16}
        leg={[
          [165, 111],
          [152, 142],
        ]}
        farLeg={[
          [144, 111],
          [130, 142],
        ]}
        arm={[bend(shoulder, hand, 21, 21, 1), hand, 0]}
        farArm={[between(shoulder, other, 0.5), other, 0]}
      />
      <Anchor at={[152, 89]} />
      <Anchor at={hand} color={coral} />
      <Vector a={[256, 33]} b={[264, 57]} />
      <Label>{t < 0.5 ? '바깥쪽 엉덩이와 한 손' : '가슴을 돌려 두 손을 페달에'}</Label>
    </>
  );
}

export function HeelPedals({ phase: t }: Phase) {
  const a = 138 - 21 * t,
    b = 117 + 21 * t;
  return (
    <>
      <Ground />
      <Rail a={[141, 47]} b={[219, 47]} color="#dc715b" width={30} />
      <Rail a={[129, 48]} b={[231, 48]} color="#fff6ea" width={3} />
      <Anchor at={[142, 48]} />
      <Anchor at={[218, 48]} />
      <Pedal x={141} y={a} width={50} spring={false} active={t < 0.5} />
      <Pedal x={219} y={b} width={50} spring={false} active={t >= 0.5} />
      {[a, b].map((y, i) => (
        <g key={i} transform={`translate(${i ? 219 : 141} ${y - 12})`}>
          <path d="M-12 0L-12 -31Q0 -44 12 -31L11 1Q7 14 0 11Q-8 12 -12 0" fill={skin} />
          <Anchor at={[0, 5]} color={coral} />
          <path d={`M-12 -27L-11 ${66 - y}Q0 ${56 - y} 11 ${66 - y}V-27Z`} fill={pine} />
        </g>
      ))}
      <Vector a={[t < 0.5 ? 90 : 270, 85]} b={[t < 0.5 ? 90 : 270, 116]} />
      <Vector a={[t < 0.5 ? 270 : 90, 116]} b={[t < 0.5 ? 270 : 90, 85]} color={pine} />
      <Label>골반은 나란히 · 뒤꿈치는 번갈아</Label>
    </>
  );
}

export function SplitLunge({ phase: t }: Phase) {
  const support: Point = [175, 90];
  const rear: Point = [224, 118 - 17 * t];
  const hip: Point = [200 - 7 * t, 80 - 19 * t];
  const shoulder = offset(hip, -14, -31);
  const wrist: Point = [157, 59];
  return (
    <g>
      <Ground />
      <path d="M150 146V95H196V146Z" fill={sand} />
      <Rail a={[145, 96]} b={[194, 96]} width={10} />
      <Rail a={[157, 42]} b={[157, 148]} width={5} color={sage} />
      <Rail a={[179, 145]} b={offset(rear, -6, 12)} width={7} color={sand} />
      <Pedal x={218} y={rear[1] + 8} width={24} active spring={false} />
      <Instructor
        hip={hip}
        face={-1}
        shoulder={shoulder}
        arm={[bend(shoulder, wrist, 19, 18, -1), wrist, 173]}
        leg={[bend(hip, support, 25, 24, 1), support]}
        farLeg={[bend(hip, rear, 25, 24, 1), rear, -24]}
      />
      <Anchor at={support} />
      <Anchor at={rear} color={coral} />
      <Vector a={[241, 96]} b={[241, 64]} />
      <Label>앞발은 좌판에 · 뒷발은 페달에</Label>
    </g>
  );
}

export function SideSit({ phase: t }: Phase) {
  const p: Point = [211, 113 + 20 * t];
  return (
    <>
      <Ground />
      <path d="M120 145V91H196V145" fill="none" stroke={sand} strokeWidth={8} />
      <Rail a={[121, 88]} b={[198, 88]} width={9} />
      <Pedal x={217} y={p[1] + 6} width={32} spring={false} active />
      <Pedal x={260} y={115} width={32} spring={false} />
      <Front
        hip={[168, 77]}
        arms={[
          [
            [148, 60],
            [162, 58],
          ],
          [
            [188, 60],
            [174, 58],
          ],
        ]}
        legs={[
          [
            [138, 102],
            [122, 142],
          ],
          [[201, 96], p],
        ]}
      />
      <circle cx={168} cy={56} r={9.5} fill="#f2ad8b" stroke={coral} strokeWidth={1.6} />
      <Anchor at={p} color={coral} />
      <Anchor at={[120, 148]} />
      <Vector a={[239, 86]} b={[239, 107]} />
      <Label>바깥발은 바닥에 · 안쪽 발만 아래로</Label>
    </>
  );
}
