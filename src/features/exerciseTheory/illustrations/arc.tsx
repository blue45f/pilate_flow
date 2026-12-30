import { Front, Instructor } from './Instructor';
import {
  Anchor,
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
  type Phase,
  type Point,
} from './elements';

// The round padding and the low step support different parts of the body.
function Arc({
  x = 170,
  height = 39,
  face = 1,
  short = false,
}: {
  x?: number;
  height?: number;
  face?: -1 | 1;
  short?: boolean;
}) {
  const y = 147 - height;
  return (
    <g transform={`translate(${x} ${y}) scale(${face} 1)`}>
      <path
        d={`M-39 ${height} Q-34 -1 0 0 Q19 0 28 ${height - 10} H${short ? 36 : 66} V${height} Z`}
        fill="#e9cda7"
        stroke={sand}
        strokeWidth={2}
      />
      <path
        d={`M-39 ${height - 3} Q-34 -1 0 0 Q19 0 28 ${height - 10} H${short ? 36 : 66}`}
        fill="none"
        stroke={sage}
        strokeWidth={6}
      />
      <Rail a={[-9, height - 12]} b={[3, height - 12]} color={pine} width={6} />
    </g>
  );
}

function Recline({
  phase: t,
  kind,
}: Phase & { kind: 'reach' | 'teaser' | 'twist' | 'roll' | 'balls' }) {
  const ball = kind === 'balls';
  const reach = kind === 'reach' || ball;
  const roll = kind === 'roll';
  const teaser = kind === 'teaser';
  const rise = reach ? 0 : t;
  const hip: Point = [185, 126];
  const shoulder = swing(hip, 44, -139 + rise * (teaser ? 22 : 37));
  const armAngle = ball
    ? -84 - 62 * t
    : reach
      ? -74 - 70 * t
      : roll
        ? -143 + 131 * t
        : -19 + 10 * t;
  const elbow = swing(shoulder, 22, armAngle);
  const hand = swing(elbow, 21, armAngle + 1);
  const foot: Point = teaser ? swing(hip, 55, -15 - 33 * t) : [229, 143];
  const knee = bend(hip, foot, 31, 28, -1);
  const rib = between(hip, shoulder, 0.63);
  const grip: Point = [176, 131];
  return (
    <>
      <Ground />
      <g transform="translate(-55 -40) scale(1.28)">
        <Arc x={155} short={ball} />
        <Instructor
          hip={hip}
          shoulder={shoulder}
          headAngle={-76 + rise * 61}
          curve={rise * 5}
          arm={teaser ? [bend(shoulder, grip, 24, 22, -1), grip, 12] : [elbow, hand, armAngle]}
          farArm={roll ? [offset(shoulder, 20, 4), offset(shoulder, 39, -3), -7] : undefined}
          leg={[knee, foot, teaser ? -41 : 0]}
        />
        {ball && (
          <>
            <circle
              cx={hand[0] - 4}
              cy={hand[1] - 2}
              r={5.2}
              stroke={pine}
              strokeWidth={1.2}
              fill="#c5d3b5"
            />
            <circle
              cx={hand[0] + 4}
              cy={hand[1]}
              r={5.2}
              stroke="#965632"
              strokeWidth={1.2}
              fill="#eaba71"
            />
          </>
        )}
        {reach ? (
          <>
            <Anchor at={rib} />
            <path
              d="M173 46Q128 34 101 66"
              fill="none"
              stroke={coral}
              strokeDasharray="3 5"
              strokeWidth="2"
            />
            <Vector a={[108, 58]} b={[96, 72]} />
          </>
        ) : teaser ? (
          <>
            <Anchor at={grip} />
            <Vector a={[113, 85]} b={[131, 61]} />
            <Vector a={[255, 116]} b={[241, 84]} />
          </>
        ) : (
          <>
            <Rail a={rib} b={offset(hip, 6, -2)} width={2.7} color={coral} dotted />
            <Anchor at={rib} color={coral} />
            <Vector a={[109, 70]} b={[129, 48]} />
          </>
        )}
        <Anchor at={hip} />
      </g>
      {!teaser && !reach && (
        <g transform="translate(272 31)">
          <path d="M-17 24Q-15 10 0 10Q15 10 17 24L11 49H-11Z" fill="#ed9777" />
          <Rail a={[-12, 49]} b={[12, 49]} color={pine} width={8} />
          <Vector a={[-14, 22]} b={[11 - 7 * t, 44 - 6 * t]} />
        </g>
      )}
      <Label>
        {ball
          ? '등은 배럴에 · 손은 반원을 따라'
          : teaser
            ? '가슴과 다리를 같은 속도로'
            : reach
              ? '팔이 귀에 다가가도 허리 뒤는 그대로'
              : roll
                ? '오른팔이 지난 뒤 왼쪽으로'
                : '갈비뼈에서 반대 골반 쪽으로'}
      </Label>
    </>
  );
}

export function ArcReach(p: Phase) {
  return <Recline {...p} kind="reach" />;
}
export function ArcTwist(p: Phase) {
  return <Recline {...p} kind="twist" />;
}
export function ArcRoll(p: Phase) {
  return <Recline {...p} kind="roll" />;
}
export function ArcBalls(p: Phase) {
  return <Recline {...p} kind="balls" />;
}
export function ArcTeaser(p: Phase) {
  return <Recline {...p} kind="teaser" />;
}
function Supported({ phase: t, kind }: Phase & { kind: 'bike' | 'hip' }) {
  const bike = kind === 'bike';
  const hip: Point = [170, 96];
  const shoulder: Point = [141, 136];
  const knee = swing(hip, 30, bike ? -101 + 40 * t : -132);
  const ankle = swing(knee, 28, bike ? -96 + 129 * t : -69);
  const other: Snapshot = bike
    ? [swing(hip, 30, -21 - 79 * t), swing(hip, 58, -21 - 79 * t), -49 - t * 48]
    : [swing(hip, 30, -27 + t * 60), swing(hip, 58, -27 + t * 60), -39 + t * 57];
  const hand: Point = bike ? [169, 134] : offset(knee, 1, 4);
  return (
    <>
      <Ground />
      <Arc x={175} short />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        headAngle={-91}
        curve={-9}
        arm={[bike ? [131, 142] : [122, 111], hand, bike ? 5 : -43]}
        leg={[knee, ankle, bike ? -115 + 97 * t : -90]}
        farLeg={other}
      />
      <Anchor at={hip} />
      <Anchor at={hand} />
      {bike ? (
        <>
          <path
            d="M181 38 Q242 36 241 83"
            fill="none"
            stroke={coral}
            strokeWidth={2}
            strokeDasharray="4 5"
          />
          <Vector a={[240, 72]} b={[241, 85]} />
        </>
      ) : (
        <Vector a={[237, 90]} b={[249, 127]} />
      )}
      <Anchor at={other[1]} color={coral} />
      <Label>
        {bike ? '다리만 교차 · 골반은 곡면 위에' : '한쪽 무릎은 가슴으로 · 반대 발은 멀리'}
      </Label>
    </>
  );
}
type Snapshot = readonly [Point, Point, number];
export function ArcBike(p: Phase) {
  return <Supported {...p} kind="bike" />;
}
export function ArcHip(p: Phase) {
  return <Supported {...p} kind="hip" />;
}

export function ArcBridge({ phase: t }: Phase) {
  const shoulder: Point = [111, 138];
  const hip = swing(shoulder, 47, -49 * t);
  const ankle: Point = [190, 99];
  const knee = bend(hip, ankle, 34, 34, -1);
  return (
    <>
      <Ground />
      <Arc x={193} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        curve={4 * t}
        headAngle={-90}
        arm={[[132, 142], [153, 144], 0]}
        leg={[knee, ankle, 12]}
      />
      <Anchor at={shoulder} />
      <Anchor at={ankle} />
      <Anchor at={hip} color={coral} />
      <Vector a={[216, 82]} b={[188, 82]} />
      <Vector a={[114, 113]} b={[114, 82]} />
      <Label>뒤꿈치를 당기듯 딛고 골반 들기</Label>
    </>
  );
}

function ChestLift({ phase: t, heels = false }: Phase & { heels?: boolean }) {
  const hip: Point = [172, 96];
  const shoulder = swing(hip, 44, heels ? 206 : 196 + 25 * t);
  const knee = swing(hip, 30, heels ? 2 - 10 * t : 32);
  const ankle = swing(knee, 29, heels ? 6 - 10 * t : 34);
  const elbow = swing(shoulder, 21, 132 - 22 * t);
  const hand = swing(elbow, 19, 103 - 15 * t);
  return (
    <>
      <Ground />
      <Arc x={172} face={-1} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        face={-1}
        headAngle={heels ? -74 : -79 + 24 * t}
        arm={[elbow, hand, 140]}
        leg={[knee, ankle, -128]}
        farLeg={
          heels ? [offset(knee, 0, 8 - 6 * t), offset(ankle, 0, 16 - 15 * t), -147] : undefined
        }
      />
      <Anchor at={hip} />
      {heels ? (
        <>
          <Vector a={[247, 60]} b={[247, 83]} />
          <Vector a={[247, 133]} b={[247, 111]} />
          <Anchor at={ankle} color={coral} />
        </>
      ) : (
        <>
          <Vector a={[99, 42]} b={[68, 28]} />
          <Vector a={[226, 111]} b={[249, 132]} />
          <Anchor at={shoulder} color={coral} />
        </>
      )}
      <Label>{heels ? '더 높이 들기보다 뒤꿈치를 가까이' : '정수리는 앞으로 · 가슴은 위로'}</Label>
    </>
  );
}
export function ArcSwan(p: Phase) {
  return <ChestLift {...p} />;
}
export function ArcHeel(p: Phase) {
  return <ChestLift {...p} heels />;
}

export function ArcBand({ phase: t }: Phase) {
  const hip: Point = [158, 111];
  const shoulder: Point = [155, 70];
  const knee: Point = [160, 141];
  const elbow = swing(shoulder, 23, 66 + 52 * t);
  const hand = swing(elbow, 22, 68 + 55 * t);
  return (
    <>
      <Ground />
      <Arc x={204} face={1} short />
      <Rail a={[246, 88]} b={hand} width={4} color={coral} />
      <Anchor at={[246, 88]} color={coral} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        headAngle={-6 + 12 * t}
        leg={[knee, [131, 141], 180]}
        arm={[elbow, hand, 78 + 40 * t]}
      />
      <Anchor at={[166, 132]} />
      <Vector a={[161, 118]} b={[124, 118]} />
      <Vector a={[179, 24]} b={[140, 24]} />
      <Anchor at={hand} color={coral} />
      <Label>두 손은 골반 뒤에 두고 고개만 살짝</Label>
    </>
  );
}
function SideArc({ phase: t, orbit = false }: Phase & { orbit?: boolean }) {
  const hip: Point = orbit ? [186, 101] : [175, 91];
  const angle = orbit ? -110 : -106 + 45 * t;
  const heel: Point = [
    245 + 11 * Math.cos(Math.PI * (0.5 + t)),
    81 + 11 * Math.sin(Math.PI * (0.5 + t)),
  ];
  const hands: Point = orbit ? [-30, -10] : [8, -3];
  const localFoot = (p: Point): Point => {
    const d = (angle * Math.PI) / 180,
      x = p[0] - hip[0],
      y = p[1] - hip[1];
    return [x * Math.cos(d) + y * Math.sin(d), -x * Math.sin(d) + y * Math.cos(d)];
  };
  const down = localFoot([224, 139]);
  const high = localFoot(orbit ? heel : [232, 132]);
  return (
    <>
      <Ground />
      <Arc x={orbit ? 158 : 168} height={orbit ? 32 : 43} face={-1} />
      <g transform={`translate(${hip}) rotate(${angle})`}>
        <Front
          hip={[0, 0]}
          arms={[
            [[-31, -33], hands, 120],
            orbit ? [[18, -12], [0, -2], 136] : [[19, -56], [17, -77], -95],
          ]}
          legs={[
            [between([-6, 0], down, 0.5), down, -6],
            [between([6, 0], high, 0.5), high, 17],
          ]}
        />
      </g>
      <Anchor at={hip} />
      {orbit ? (
        <>
          <ellipse
            cx={245}
            cy={81}
            rx={14}
            ry={12}
            fill="none"
            stroke={coral}
            strokeDasharray="4 4"
            strokeWidth={2.3}
          />
          <Anchor at={heel} color={coral} />
          <Vector a={[253, 92]} b={[261, 84]} />
        </>
      ) : (
        <>
          <path
            d="M71 91 Q83 47 111 30"
            stroke={coral}
            strokeDasharray="5 5"
            strokeWidth="2.4"
            fill="none"
          />
          <Vector a={[104, 34]} b={[117, 24]} />
        </>
      )}
      <Label>{orbit ? '골반은 제자리 · 뒤꿈치로 작은 원' : '늘어난 옆구리에서부터 일어나요'}</Label>
    </>
  );
}
export function ArcSide(p: Phase) {
  return <SideArc {...p} />;
}
export function ArcCircle(p: Phase) {
  return <SideArc {...p} orbit />;
}

export function ArcHinge({ phase: t }: Phase) {
  const heel: Point = [163, 141];
  const hip: Point = [155 - 13 * t, 84 + 4 * t];
  const shoulder = swing(hip, 42, -90 + 36 * t);
  const rear: Point = [130, 141];
  return (
    <>
      <Ground />
      <Arc x={204} short height={31} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        arm={[offset(shoulder, 4, 20), offset(shoulder, 14, 39), 88]}
        leg={[bend(hip, heel, 30, 29, -1), heel, -42]}
        farLeg={[between(hip, rear, 0.5), rear]}
      />
      <Anchor at={heel} />
      <Anchor at={hip} color={coral} />
      <Vector a={[133, 75]} b={[96, 75]} />
      <Vector a={[183, 14]} b={[207, 35]} />
      <Label>발볼은 경사면에 · 골반은 뒤로</Label>
    </>
  );
}

export function ArcBreathe({ phase: t }: Phase) {
  const elbow = between([31, -54], [36, -20], t);
  const wrist = between([49, -71], [47, -43], t);
  const opposite = (p: Point): Point => [-p[0], p[1]];
  return (
    <>
      <rect
        x="106"
        y="54"
        width="148"
        height="78"
        rx="30"
        fill="#e3c69f"
        stroke={sand}
        strokeWidth="4"
      />
      <rect x="108" y="55" width="144" height="52" rx="20" fill="#abc1ae" />
      <rect
        x="154"
        y="27"
        width="52"
        height="34"
        rx="12"
        fill="#fdf7df"
        stroke={sand}
        strokeWidth="2"
      />
      <Front
        hip={[180, 98]}
        arms={[
          [offset(opposite(elbow), 180, 98), offset(opposite(wrist), 180, 98), -119],
          [offset(elbow, 180, 98), offset(wrist, 180, 98), -61],
        ]}
        legs={[
          [
            [164, 116],
            [161, 144],
          ],
          [
            [196, 116],
            [199, 144],
          ],
        ]}
      />
      <Anchor at={[180, 25]} />
      <Vector a={[98, 38]} b={[98, 72]} />
      <Vector a={[262, 38]} b={[262, 72]} />
      <Label>머리를 쿠션에 두고 팔꿈치 내리기</Label>
    </>
  );
}
