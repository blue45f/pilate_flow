import { Front, Instructor } from './Instructor';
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
  paper,
  pine,
  rope,
  sage,
  sand,
  swing,
  type Phase,
  type Point,
} from './elements';

function FootSaddle({ y }: { y: number }) {
  return (
    <>
      <rect x="86" y="135" width="188" height="12" rx={4} fill={sand} />
      <rect x="145" y="130" width="70" height="6" fill={pine} />
      <Rail a={[180, y + 17]} b={[180, 131]} color={sage} width={9} />
      <Coil from={[159, y + 15]} to={[159, 131]} />
      <Coil from={[201, y + 15]} to={[201, 131]} />
      <path d={`M149 ${y + 19} Q154 ${y} 180 ${y} Q204 ${y} 211 ${y + 19}Z`} fill={pine} />
    </>
  );
}
function FootSide({ heel, angle = 0 }: { heel: Point; angle?: number }) {
  return (
    <g transform={`translate(${heel}) rotate(${angle})`}>
      <path
        d="M-11 -60H16L14 -34Q15 -25 30 -22L65 -13Q76 -10 94 -9Q103 -8 103 -3Q103 2 91 1L75 1Q64 2 50 -1Q33 -6 16 0Q-2 6 -11 1Q-18 -5 -13 -18Z"
        fill="#edb08f"
        stroke="#af684a"
        strokeWidth={1.5}
      />
      <path d="M-9 -17Q-6 -27 3 -21" fill="none" stroke="#b97a57" strokeWidth={2} />
      <path d="M-11 -58H15" stroke={pine} strokeWidth={10} />
      <path
        d="M62 -12Q70 -8 72 -5M86 -9Q90 -7 90 -5"
        fill="none"
        stroke="#ba6d49"
        strokeWidth={1.6}
      />
    </g>
  );
}

export function Arch({ phase: t }: Phase) {
  const y = 79 + 24 * t;
  return (
    <>
      <Ground from={58} to={294} />
      <FootSaddle y={y} />
      <FootSide heel={[143, y + 1]} />
      <Anchor at={[180, y]} color={coral} />
      <Vector a={[220, 24]} b={[220, 55]} />
      <Label>발바닥 가운데와 안장</Label>
    </>
  );
}

export function BallHeel({ phase: t }: Phase) {
  const heel: Point = [107 + 73 * t, 88 - 18 * Math.sin(Math.PI * t)];
  return (
    <>
      <Ground />
      <FootSaddle y={92} />
      <FootSide heel={heel} />
      <Rail a={[180, 18]} b={[180, 90]} color={coral} width={1.8} dotted />
      <Anchor at={[180, 91]} color={coral} />
      <Label>{t < 0.5 ? '발가락 바로 아래' : '뒤꿈치 한가운데'}</Label>
    </>
  );
}

export function KneeLine({ phase: t }: Phase) {
  const y = 98 + 17 * t;
  return (
    <>
      <Ground />
      <FootSaddle y={y} />
      <path d={`M152 36Q154 11 180 14Q211 14 207 45L192 ${y - 21}L168 ${y - 21} Z`} fill={pine} />
      <path
        d={`M168 ${y - 21} L192 ${y - 21} L209 ${y - 7}L205 ${y} H155Q147 ${y - 5} 156 ${y - 11}Z`}
        fill="#efb390"
      />
      {[166, 180, 190, 198, 205].map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy={y - 3 - i * 0.45}
          r={6.5 - i * 0.8}
          fill="#f3b999"
          stroke="#b7784c"
          strokeWidth={1}
        />
      ))}
      <path
        d="M236 10Q222 23 208 23Q192 20 170 27L173 38L207 35L246 20Z"
        fill="#f4b998"
        stroke="#be7753"
        strokeWidth={1.4}
      />
      <Rail a={[180, 29]} b={[180, y - 3]} dotted color={paper} width={2} />
      <Anchor at={[180, 31]} color={t > 0.5 ? pine : coral} radius={5.5} />
      <Anchor at={[180, y - 3]} color={t > 0.5 ? coral : pine} radius={4.2} />
      <Label>앞에서 본 무릎과 둘째 발가락</Label>
    </>
  );
}

export function BeanBag({ phase: t }: Phase) {
  const y = 114 - 51 * t;
  return (
    <>
      <Rail a={[68, 38]} b={[292, 38]} color={sand} width={15} />
      <Rail a={[76, 33]} b={[284, 33]} color="#f7d4a3" width={2} />
      <Rail a={[180, 39]} b={[180, y]} color={rope} width={2.6} />
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${180 + s * 50} 38) scale(${s} 1)`}>
          <path d="M-12 50V17Q-29 6 -15 -3Q-9 8 2 6L14 3Q24 15 12 22V50" fill="#e9aa84" />
          {[-1, 0, 1, 2].map((i) => (
            <rect
              key={i}
              x={i * 8 - 6}
              y={-10 + s * t * 2}
              width={8}
              height={19}
              rx={4}
              fill="#f8c5a6"
              stroke="#bc7653"
              strokeWidth={1}
            />
          ))}
          <path
            d="M-26 -8Q-40 14 -20 24M-22 12L-20 24L-32 24"
            fill="none"
            stroke={coral}
            strokeWidth={2.6}
          />
        </g>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <Rail
          key={i}
          a={[166 + i * 4, 30]}
          b={[168 + i * 4, 46]}
          color={i / 8 <= t ? rope : sand}
          width={3.25}
        />
      ))}
      <g transform={`translate(180 ${y})`}>
        <path d="M-8 0H8Q17 6 19 27Q3 33 -19 27Q-18 7 -8 0Z" fill={pine} />
        <Rail a={[-8, 4]} b={[8, 4]} color={sand} width={3} />
        <path d="M-4 8L-10 19M6 9L9 22" fill="none" stroke={sage} strokeWidth={2} />
      </g>
      <Vector a={[220, 133]} b={[220, 99]} />
      <Label>손목을 돌리면 줄이 짧아져요</Label>
    </>
  );
}

function Post({ x = 180 }: { x?: number }) {
  return (
    <>
      <Ground />
      <Rail a={[x, 14]} b={[x, 146]} color={sage} width={6} />
      <Rail a={[x - 48, 13]} b={[x + 48, 13]} width={5} />
      <Rail a={[x - 35, 147]} b={[x + 64, 147]} color={sand} width={6} />
    </>
  );
}

function PolePress({ phase: t, seated }: { phase: number; seated?: boolean }) {
  const hip: Point = seated ? [171, 100] : [162, 85];
  const shoulder = offset(hip, 0, -41);
  const hand = swing(shoulder, 42, (seated ? 3 : 36) + (seated ? 73 : 66) * t);
  return (
    <>
      <Post x={151} />
      {seated && <rect x={153} y={109} width={39} height={38} rx={4} fill={sand} />}
      <Coil from={[199, 14]} to={hand} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        arm={[between(shoulder, hand, 0.51), hand]}
        leg={
          seated
            ? [
                [198, 109],
                [204, 140],
              ]
            : [
                [166, 114],
                [174, 140],
              ]
        }
      />
      <Rail a={offset(hand, -4, 0)} b={offset(hand, 4, 0)} color={rope} width={5} />
      {!seated && [29, 46, 82].map((y) => <Anchor key={y} at={[152, y]} radius={3.5} />)}
      {seated && <Anchor at={[171, 109]} />}
      <Anchor at={hand} color={coral} />
      <Vector a={[225, 71]} b={[211, 99]} />
      <Label>{seated ? '앉은 자리는 그대로 · 손잡이만 아래로' : '기둥에 닿은 세 곳'}</Label>
    </>
  );
}

export function PoleArms({ phase }: Phase) {
  return <PolePress phase={phase} />;
}
export function PoleSeated({ phase }: Phase) {
  return <PolePress phase={phase} seated />;
}

export function PolePlie({ phase: t }: Phase) {
  const hip: Point = [180, 84 + 15 * t];
  const handles: readonly [Point, Point] = [
    [148, 54 + 15 * t],
    [212, 54 + 15 * t],
  ];
  return (
    <>
      <Post />
      <Coil from={[133, 13]} to={handles[0]} />
      <Coil from={[227, 13]} to={handles[1]} />
      <Front
        hip={hip}
        arms={[
          [[150, 70 + 15 * t], handles[0]],
          [[210, 70 + 15 * t], handles[1]],
        ]}
        legs={[
          [
            [170 - 13 * t, 111 + 7 * t],
            [177, 140],
          ],
          [
            [190 + 13 * t, 111 + 7 * t],
            [183, 140],
          ],
        ]}
      />
      <Anchor at={[180, 145]} />
      <Vector a={[153, 101]} b={[137, 118]} />
      <Vector a={[207, 101]} b={[223, 118]} />
      <Label>무릎은 발끝 쪽으로 · 뒤꿈치는 함께</Label>
    </>
  );
}
export function PoleBalance({ phase: t }: Phase) {
  const hip: Point = [180, 83];
  const left = swing([168, 48], 42, 109 + 83 * t);
  const right: Point = [360 - left[0], left[1]];
  return (
    <>
      <Post />
      <Coil from={[133, 13]} to={left} />
      <Coil from={[227, 13]} to={right} />
      <Front
        hip={hip}
        arms={[
          [between([168, 48], left, 0.52), left],
          [between([192, 48], right, 0.52), right],
        ]}
        legs={[
          [
            [177, 112],
            [180, 140],
          ],
          [[199, 91], [196, 115], 45],
        ]}
      />
      <Anchor at={[180, 144]} />
      <path
        d="M144 94Q108 71 118 39L111 46M118 39L123 50M216 94Q252 71 242 39L249 46M242 39L237 50"
        fill="none"
        stroke={coral}
        strokeWidth={2.4}
      />
      <Label>머리와 기둥이 만나는 선</Label>
    </>
  );
}
export function WallRoll({ phase: t }: Phase) {
  const hip: Point = [150, 89];
  const shoulder = swing(hip, 42 - 6 * t, -90 + 57 * t);
  const hand = offset(shoulder, 1, 43);
  return (
    <>
      <Ground />
      <Rail a={[139, 13]} b={[139, 147]} width={7} color={sand} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        curve={-12 * t}
        headAngle={86 * t}
        leg={[
          [159, 116],
          [175, 142],
        ]}
        arm={[bend(shoulder, hand, 22, 21, -1), hand, 88]}
      />
      <Anchor at={[141, 88]} />
      <path
        d="M163 15Q203 17 220 57L209 52M220 57L223 45"
        stroke={coral}
        strokeWidth={2.8}
        fill="none"
      />
      <Anchor at={offset(shoulder, -7, -2)} color={coral} />
      <Label>골반은 벽에 · 머리부터 차례로</Label>
    </>
  );
}
