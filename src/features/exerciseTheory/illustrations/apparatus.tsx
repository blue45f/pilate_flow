import { Instructor } from './Instructor';
import {
  Anchor,
  Ground,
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
  type Phase,
  type Point,
} from './elements';

type StrapAction = 'single' | 'diagonal' | 'walk' | 'roll';
function Supine({ phase: t, kind }: Phase & { kind: StrapAction }) {
  const single = kind === 'single';
  const diagonal = kind === 'diagonal';
  const roller = kind === 'roll';
  const walk = kind === 'walk';
  const x = roller ? 176 : 177 - (single || diagonal ? 16 * t : 0);
  const hip: Point = [x, 108];
  const shoulder: Point = [x - 41, 107];
  const hand = swing(shoulder, 41, -80 + 83 * t);
  const elbow = between(shoulder, hand, 0.51);
  const first = walk ? -72 + 34 * t : single ? -61 + 47 * t : -66 + t * 46;
  const ankle: Point = roller
    ? [225, 135]
    : single
      ? between([x + 45, 88], [x + 56, 92], t)
      : swing(hip, 58, first);
  const knee = bend(hip, ankle, 31, 29, -1);
  const otherKnee = single
    ? swing(hip, 30, -90 - 27 * t)
    : walk
      ? swing(hip, 30, -38 - 34 * t)
      : ([x + 17, 81] as const);
  const other = single
    ? offset(otherKnee, 29, 3)
    : walk
      ? swing(hip, 58, -38 - 34 * t)
      : ([x + 43, 108] as const);
  const left: Point = [85, 80];
  const right: Point = [85, 67];
  return (
    <>
      <Ground />
      <g transform="translate(-30 -28) scale(1.23)">
        {roller ? (
          <>
            <Rail a={[x - 66, 129]} b={[x + 16, 129]} color={sage} width={23} />
            <Rail a={[x - 66, 129]} b={[x + 15, 129]} color={pine} dotted width={1.3} />
          </>
        ) : (
          <>
            <Rail a={[67, 137]} b={[245, 137]} color={sand} width={8} />
            <Rail a={[x - 69, 121]} b={[x + 16, 121]} color={sage} width={9} />
            <Rail a={[85, 61]} b={[85, 135]} color={sand} width={6} />
            <Strap from={left} to={ankle} loop angle={-20} />
            {walk && <Strap from={right} to={other} loop angle={-15} />}
            {diagonal && <Strap from={right} to={hand} />}
          </>
        )}
        <Instructor
          hip={hip}
          shoulder={shoulder}
          arm={roller || diagonal ? [elbow, hand, -67 + 74 * t] : [[x - 21, 112], [x - 2, 113], 0]}
          farArm={diagonal ? [[x - 21, 112], [x - 2, 113], 0] : undefined}
          leg={[knee, ankle, roller ? 0 : first - 36]}
          farLeg={roller ? undefined : [otherKnee, other, walk ? -81 - 25 * t : -48]}
        />
        {roller && (
          <>
            <Rail a={[227, 140]} b={hand} color={coral} width={3} />
            <Anchor at={[227, 140]} />
          </>
        )}
        <Anchor at={hip} radius={3.2} />
        {(roller || diagonal) && (
          <>
            <Vector a={[140, 44]} b={[163, 69]} />
            <Anchor at={hand} color={coral} />
          </>
        )}
        {!roller && (
          <>
            <Anchor at={ankle} color={coral} />
            <Vector a={[225, 42]} b={[249, 75]} />
          </>
        )}
        {(single || walk) && <Vector a={[166, 66]} b={[150, 41]} />}
        {walk && (
          <>
            <Anchor at={other} />
            <Rail a={[102, 126]} b={[102, 142]} width={2} color={coral} />
          </>
        )}
      </g>
      <Label>
        {roller
          ? '양손을 내리는 동안 롤러는 가운데에'
          : single
            ? '끈을 건 다리는 멀리 · 반대 무릎은 가까이'
            : walk
              ? '두 다리를 바꿔도 캐리지는 제자리'
              : '오른손과 왼발을 같은 속도로'}
      </Label>
    </>
  );
}

export function SingleStrap(p: Phase) {
  return <Supine {...p} kind="single" />;
}
export function Diagonal(p: Phase) {
  return <Supine {...p} kind="diagonal" />;
}
export function KFeet(p: Phase) {
  return <Supine {...p} kind="walk" />;
}
export function RollerBand(p: Phase) {
  return <Supine {...p} kind="roll" />;
}

// Plan view of the feet, the axis of the shoulders and the line joining the hands.
function Plan({ phase: t, mode }: Phase & { mode: 'row' | 'pole' | 'lunge' }) {
  const row = mode === 'row';
  const twist = mode === 'lunge';
  const angle = row ? 24 - 48 * t : twist ? -41 * t : 38 * t;
  const c: Point = [177, 90];
  const shoulders = [swing(c, 25, 180 + angle), swing(c, 25, angle)] as const;
  const grip = between([178, 44], [150, 53], t);
  const hands: readonly [Point, Point] = row
    ? [between([135, 47], [142, 94], t), between([212, 94], [219, 47], t)]
    : twist
      ? [offset(grip, -3, 0), offset(grip, 3, 0)]
      : [swing(c, 43, angle - 144), swing(c, 43, angle - 36)];
  return (
    <>
      <rect
        x="118"
        y="8"
        width="118"
        height="143"
        rx="6"
        stroke={sand}
        strokeWidth={4}
        fill="#f5efe1"
      />
      <rect
        x="124"
        y={twist ? 105 : 61}
        width="106"
        height={twist ? 39 : 83}
        rx="7"
        fill="#c6d6c8"
      />
      {twist ? (
        <>
          <Rail a={[155, 92]} b={[129, 57]} width={15} />
          <Rail a={[196, 100]} b={[209, 129]} width={15} />
          <Anchor at={[130, 57]} />
          <Anchor at={[209, 129]} />
        </>
      ) : (
        <>
          <Rail a={[158, 92]} b={[158, 32]} width={15} />
          <Rail a={[196, 92]} b={[196, 32]} width={15} />
          <Anchor at={[158, 29]} />
          <Anchor at={[196, 29]} />
          {!row && <Rail a={[138, 34]} b={[219, 34]} width={5} color={sage} />}
        </>
      )}
      {row && (
        <>
          <Strap from={[99, 24]} to={hands[0]} />
          <Strap from={[255, 24]} to={hands[1]} />
        </>
      )}
      <Rail a={shoulders[0]} b={shoulders[1]} width={28} color="#e98669" />
      {shoulders.map((s, i) => {
        const h = hands[i];
        const elbow = bend(s, h, 26, 24, i ? 1 : -1);
        return (
          <g key={i}>
            <Rail a={s} b={elbow} width={10} color="#edab83" />
            <Rail a={elbow} b={h} width={8} color="#f8c6a8" />
            <Anchor at={h} radius={4} color={coral} />
          </g>
        );
      })}
      <circle cx={c[0]} cy={c[1]} r="15" fill="#493534" />
      <circle cx={c[0] - 4} cy={c[1] + 14} r="8" fill="#573e3b" />
      {!row && !twist && <Rail a={hands[0]} b={hands[1]} width={5} color={pine} />}
      <Vector a={row ? [79, 52] : [255, 69]} b={row ? [79, 96] : twist ? [242, 38] : [268, 101]} />
      {row && <Vector a={[272, 96]} b={[272, 52]} />}
      <Label>
        {row
          ? '한쪽은 당기고 반대쪽은 뻗어요'
          : twist
            ? '앞발을 딛고 가슴만 돌리기'
            : '막대와 어깨가 나란히 돌아요'}
      </Label>
    </>
  );
}
export function KRow(p: Phase) {
  return <Plan {...p} mode="row" />;
}
export function BoxRotate(p: Phase) {
  return <Plan {...p} mode="pole" />;
}
export function GlideTurn(p: Phase) {
  return <Plan {...p} mode="lunge" />;
}
function Platform({ phase: t, kind }: Phase & { kind: 'plank' | 'walk' | 'hinge' }) {
  const plank = kind === 'plank';
  const hinge = kind === 'hinge';
  const hip: Point = plank ? [172, 71] : hinge ? [160 + 10 * t, 90 + 6 * t] : [163, 74];
  const shoulder: Point = plank ? [137, 48] : swing(hip, 39, hinge ? -103 - t * 31 : -106);
  const hand: Point = plank ? [114, 77] : hinge ? [118, 73] : [117, 53];
  const fixed: Point = plank ? [218, 105] : hinge ? [157, 142] : [142, 109];
  const back: Point = plank
    ? [214 - 31 * t, 107]
    : hinge
      ? [192 + 26 * t, 103]
      : [187 + 22 * t, 105];
  const low = hinge ? 110 : 113;
  return (
    <>
      <Ground />
      <Rail a={[82, 130]} b={[266, 130]} width={7} color={sand} />
      <Rail a={[86, 146]} b={[86, 129]} width={8} color={sand} />
      <Rail a={[260, 146]} b={[260, 129]} width={8} color={sand} />
      <Rail a={[104, 127]} b={offset(hand, 0, 4)} color={sage} width={6} />
      <Rail a={offset(hand, -8, 5)} b={offset(hand, 8, 5)} width={8} />
      {!hinge && <Rail a={offset(fixed, -15, 10)} b={offset(fixed, 15, 10)} width={8} />}
      <Rail a={[back[0] - 12, low + 3]} b={[back[0] + 28, low + 3]} width={8} color={sage} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        face={-1}
        arm={[bend(shoulder, hand, 21, 20, -1), hand, -175]}
        leg={[bend(hip, back, 28, 27, 1), back, plank ? -48 : -22]}
        farLeg={[
          plank ? between(hip, fixed, 0.51) : bend(hip, fixed, 29, 28, 1),
          fixed,
          plank ? -41 : 0,
        ]}
      />
      <Anchor at={hand} />
      <Anchor at={fixed} />
      <Anchor color={coral} at={back} />
      {plank ? <Vector a={[191, 37]} b={[164, 48]} /> : <Vector a={[218, 75]} b={[249, 75]} />}
      {hinge && <Vector a={[194, 18]} b={[171, 38]} />}
      <Label>
        {plank
          ? '한 발은 발판에 · 한쪽 무릎만 가까이'
          : hinge
            ? '뒤꿈치는 바닥에 · 앞쪽 고관절 접기'
            : '앞발을 딛고 뒷발만 멀리'}
      </Label>
    </>
  );
}
export function Glide(p: Phase) {
  return <Platform {...p} kind="walk" />;
}
export function GlideHinge(p: Phase) {
  return <Platform {...p} kind="hinge" />;
}
export function GlideKnee(p: Phase) {
  return <Platform {...p} kind="plank" />;
}

function StandingRow({ phase: t, band = false }: Phase & { band?: boolean }) {
  const hip: Point = band ? [178, 84] : [195 - 17 * t, 99 - 13 * t];
  const shoulder = swing(hip, 40, band ? -95 : -141 + 42 * t);
  const hand = between(band ? [134, 49] : [125, 85], band ? [168, 51] : [165, 61], t);
  const front: Point = band ? [161, 142] : [175, 142];
  const rear: Point = band ? [192, 142] : [251 - 25 * t, 99 + 17 * t];
  const source: Point = band ? [79, 49] : [92, 106];
  return (
    <>
      <Ground />
      {band ? (
        <>
          <Rail a={[77, 21]} b={[77, 147]} color={sand} width={7} />
          <Rail a={source} b={hand} width={4} color={coral} />
          <Anchor at={source} />
        </>
      ) : (
        <>
          <Rail a={[57, 130]} b={[142, 130]} color={sand} width={8} />
          <Rail a={[68, 117]} b={[125, 117]} color={sage} width={9} />
          <Rail a={[92, 103]} b={[92, 129]} color={sand} width={5} />
          <Strap from={source} to={hand} />
        </>
      )}
      <Instructor
        hip={hip}
        shoulder={shoulder}
        face={-1}
        leg={[bend(hip, front, 30, 29, 1), front]}
        farLeg={[bend(hip, rear, 30, 29, 1), rear, band ? 0 : -124]}
        arm={[bend(shoulder, hand, 21, 21, -1), hand, 175]}
        farArm={band ? undefined : [offset(shoulder, 17, 16), offset(shoulder, 29, 28), 33]}
      />
      <Anchor at={front} />
      <Anchor at={hand} color={coral} />
      <Vector a={band ? [117, 26] : [124, 39]} b={band ? [147, 26] : [148, 24]} />
      <Label>{band ? '발은 앞뒤로 · 팔꿈치는 뒤로' : '한 발로 딛고 일어나며 당겨요'}</Label>
    </>
  );
}
export function BandBalance(p: Phase) {
  return <StandingRow {...p} band />;
}
export function KBalance(p: Phase) {
  return <StandingRow {...p} />;
}

export function BandSide({ phase: t }: Phase) {
  const hip: Point = [176, 135 - 13 * t];
  const shoulder: Point = [137, 116 - 7 * t];
  const knee: Point = [207, 141];
  const hand = swing(shoulder, 43, -7 - 61 * t);
  return (
    <>
      <Ground />
      <Rail a={knee} b={hand} color={coral} width={3.5} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        face={1}
        headAngle={-66}
        leg={[knee, [234, 141], 165]}
        arm={[between(shoulder, hand, 0.5), hand, -7 - 61 * t]}
        farArm={[[125, 143], [94, 143], 180]}
      />
      <Anchor at={[125, 143]} />
      <Anchor at={knee} />
      <Anchor at={hand} color={coral} />
      <Vector a={[218, 93]} b={[197, 59]} />
      <Vector a={[83, 131]} b={[83, 96]} />
      <Label>무릎은 밴드 위에 · 손은 사선 위로</Label>
    </>
  );
}
