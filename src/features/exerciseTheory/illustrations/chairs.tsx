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
  sage,
  sand,
  swing,
  type Point,
  type Phase,
} from './elements';

function HighChair({
  handle = 55,
  seat = 87,
  pedal,
}: {
  handle?: number;
  seat?: number;
  pedal: Point;
}) {
  return (
    <>
      <Ground />
      <path d={`M125 146V${seat}H175V146Z`} fill="#eedac2" stroke={sand} strokeWidth={5} />
      <Rail a={[121, 23]} b={[121, 144]} width={9} color={sand} />
      <Rail a={[125, 24]} b={[125, seat]} width={6} />
      <Rail a={[125, seat]} b={[177, seat]} width={9} />
      <Rail a={[168, 146]} b={[168, handle]} width={4} color={sage} />
      <Rail a={[157, handle]} b={[179, handle]} width={6} />
      <Rail a={[153, 142]} b={pedal} width={8} color={sand} />
      <Rail a={offset(pedal, -9, 0)} b={offset(pedal, 9, 0)} width={7} />
    </>
  );
}

export function HighPress({ phase: t }: Phase) {
  const pedal: Point = [200 + 2 * t, 115 + 21 * t];
  const shoulder: Point = [141, 38];
  const hip: Point = [141, 78];
  const ankle = offset(pedal, -8, -9);
  const hand: Point = [168, 58];
  return (
    <>
      <HighChair pedal={pedal} handle={62} seat={91} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        leg={[bend(hip, ankle, 38, 35, -1), ankle]}
        arm={[bend(shoulder, hand, 23, 21, 1), hand, 0]}
      />
      <Anchor at={hand} />
      <Anchor at={[130, 52]} />
      <Vector a={[238, 101]} b={[238, 133]} />
      <Anchor at={offset(pedal, 0, -3)} color={coral} />
      <Label>등은 등받이에 · 두 발은 페달에</Label>
    </>
  );
}

export function Climb({ phase: t }: Phase) {
  const foot: Point = [161, 96];
  const hip: Point = [196 - 7 * t, 78 - 14 * t];
  const shoulder = offset(hip, -15, -32);
  const pedal: Point = [210, 129 - 16 * t];
  const rear = offset(pedal, 8, -11);
  const hand: Point = [169, 54];
  return (
    <>
      <HighChair pedal={pedal} handle={58} seat={105} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        face={-1}
        headAngle={-6}
        leg={[bend(hip, foot, 27, 26, 1), foot]}
        farLeg={[bend(hip, rear, 27, 26, 1), rear, -26]}
        arm={[bend(shoulder, hand, 21, 19, 1), hand, 172]}
      />
      <Anchor at={hand} />
      <Anchor at={foot} />
      <Anchor at={hip} color={coral} />
      <Vector a={[238, 89]} b={[238, 57]} />
      <Label>앞발은 시트를 밀고 · 골반은 위로</Label>
    </>
  );
}

export function SideClimb({ phase: t }: Phase) {
  const hip: Point = [188 - 4 * t, 82 - 11 * t];
  const foot: Point = [159, 105];
  const rear: Point = [208, 135 - 14 * t];
  return (
    <>
      <Ground />
      <path d="M126 147V42M126 114H182V147" fill="none" stroke={sand} strokeWidth={7} />
      <Rail a={[139, 115]} b={[183, 115]} width={9} />
      <Rail a={[133, 29]} b={[133, 116]} color={sage} width={5} />
      <Rail a={[180, 146]} b={offset(rear, 3, 9)} width={6} color={sand} />
      <Rail a={offset(rear, -10, 9)} b={offset(rear, 15, 9)} width={8} />
      <Front
        hip={hip}
        arms={[
          [[154, 61], [133, 52], 180],
          [[218, 50 - 11 * t], [238, 48 - 10 * t], 0],
        ]}
        legs={[
          [[148, 81 - 4 * t], foot],
          [[212, 110 - 13 * t], rear, 15],
        ]}
      />
      <Anchor at={foot} />
      <Anchor at={rear} color={coral} />
      <Rail a={offset(hip, -18, -3)} b={offset(hip, 18, -3)} color={sage} width={3} />
      <Vector a={[247, 119]} b={[247, 89]} />
      <Label>골반은 나란히 · 옆 페달은 위로</Label>
    </>
  );
}

export function ChairDip({ phase: t }: Phase) {
  const hip: Point = [191, 75 + 15 * t],
    shoulder = offset(hip, -1, -39);
  const hand: Point = [168, 66];
  const pedal: Point = [205, 125 + 15 * t];
  const ankle = offset(pedal, -8, -11);
  return (
    <>
      <HighChair handle={70} pedal={pedal} seat={96} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        arm={[bend(shoulder, hand, 22, 19, 1), hand, 0]}
        leg={[bend(hip, ankle, 25, 24, -1), ankle, 18]}
      />
      <Anchor at={hand} />
      <Anchor at={hip} color={coral} />
      <Vector a={[233, 58]} b={[233, 87]} />
      <Label>손잡이는 그대로 · 몸과 페달은 함께</Label>
    </>
  );
}

export function RaisedHeels({ phase: t }: Phase) {
  const toe: Point = [195, 141];
  const ankle = swing(toe, 14, -37 - 29 * t);
  const hip = offset(ankle, 6, -53);
  const shoulder = offset(hip, 1, -40);
  const hand: Point = [168, 70];
  return (
    <>
      <HighChair pedal={[195, 145]} handle={75} seat={105} />
      <Instructor
        face={-1}
        hip={hip}
        shoulder={shoulder}
        arm={[bend(shoulder, hand, 22, 21, -1), hand, 176]}
        leg={[between(hip, ankle, 0.5), ankle, -10 - 29 * t]}
      />
      <Anchor at={toe} />
      <Anchor at={hand} />
      <Vector a={[233, 139]} b={[233, 109]} />
      <Anchor at={ankle} color={coral} />
      <Label>발볼은 고정 · 뒤꿈치만 들어요</Label>
    </>
  );
}

function ArmChair({ phase: t, kind }: Phase & { kind: 'box' | 'salute' }) {
  const salute = kind === 'salute';
  const hip: Point = [157, 94];
  const shoulder = offset(hip, salute ? 0 : 5, -42);
  const hand = salute ? between([174, 34], [190, 23], t) : between([179, 60], [205, 44], t);
  const anchor: Point = [112, 54];
  return (
    <>
      <Ground />
      <path d="M112 40L129 145H189V107H125" fill="none" stroke={sand} strokeWidth={8} />
      <Rail a={[129, 106]} b={[190, 106]} width={10} />
      <Rail a={[133, 106]} b={[125, 52]} width={9} />
      <Coil from={anchor} to={hand} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        leg={[
          [187, 106],
          [195, 143],
        ]}
        arm={[bend(shoulder, hand, 23, 21, 1), hand, salute ? -33 : -4]}
        farArm={salute ? undefined : [[153, 79], [173, 64], -10]}
      />
      <Anchor at={[157, 104]} />
      <Anchor at={hand} color={coral} />
      <Vector a={salute ? [211, 50] : [194, 73]} b={salute ? [230, 29] : [224, 64]} />
      <Label>{salute ? '이마 앞에서 사선 위로' : '팔은 앞으로 · 스프링은 뒤로 당겨요'}</Label>
    </>
  );
}

export function Salute({ phase }: Phase) {
  return <ArmChair phase={phase} kind="salute" />;
}
export function Boxing({ phase }: Phase) {
  return <ArmChair phase={phase} kind="box" />;
}

export function Spiral({ phase: t }: Phase) {
  const center: Point = [178, 90];
  const hand = between([184, 58], [229, 38], t);
  const shoulders = [swing(center, 31, 180 + 28 * t), swing(center, 31, 28 * t)];
  const still: Point = [137, 130];
  return (
    <>
      <rect
        x={119}
        y={55}
        rx={12}
        width={114}
        height={84}
        fill="#ede5d4"
        stroke={sand}
        strokeWidth={3}
      />
      <Rail a={[107, 50]} b={[107, 137]} width={10} color={sage} />
      <Coil from={[107, 58]} to={hand} />
      <Rail a={shoulders[0]} b={shoulders[1]} color="#df735c" width={22} />
      <Rail a={shoulders[0]} b={still} color="#ebac86" width={11} />
      <path
        d={`M${shoulders[1]}L${bend(shoulders[1], hand, 37, 36, 1)}L${hand}`}
        stroke="#f5bd98"
        strokeWidth={11}
        fill="none"
      />
      <circle cx={180} cy={90} r={17} fill="#553933" />
      <circle cx={175} cy={104} r={8} fill="#694639" />
      <Anchor at={still} />
      <Anchor at={hand} color={coral} />
      <Vector a={[239, 77]} b={[265, 54]} />
      <Label>위에서 본 가슴 방향과 손잡이</Label>
    </>
  );
}
