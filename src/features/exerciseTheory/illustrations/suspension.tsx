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

export function Squat({ phase: t }: Phase) {
  const foot: Point = [164, 143];
  const hip = between([164, 86], [142, 110], t);
  const shoulder = swing(hip, 42, -90 + 29 * t);
  const knee = bend(hip, foot, 29, 28, -1);
  const anchor: Point = [261, 12];
  const grip = swing(anchor, 75, 154 - 12 * t);
  return (
    <>
      <Ground />
      <Strap from={anchor} to={grip} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        arm={[bend(shoulder, grip, 23, 21, 1), grip]}
        leg={[knee, foot]}
      />
      <Vector a={[131, 76]} b={[107, 106]} />
      <Anchor at={[164, 148]} />
      <Anchor at={hip} color={coral} />
      <Label>발은 제자리 · 엉덩이는 뒤로</Label>
    </>
  );
}

export function Pike({ phase: t }: Phase) {
  const hand: Point = [117, 145];
  const shoulder = swing(hand, 46, -90 - 10 * t);
  const hip = swing(shoulder, 43, -53 * t);
  // The ankle travels along a circle around the upper anchor.
  const anchor: Point = [184, 12];
  const ankle = swing(anchor, 113, 53 + 23 * t);
  return (
    <>
      <Ground />
      <Strap from={anchor} to={ankle} loop angle={33} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        face={-1}
        leg={[between(hip, ankle, 0.52), ankle, 212]}
        arm={[between(shoulder, hand, 0.52), hand, 180]}
      />
      <Anchor at={hand} />
      <Vector a={[157, 46]} b={[157, 21]} />
      <Anchor at={hip} color={coral} />
      <Label>손은 바닥에 · 골반은 위로</Label>
    </>
  );
}

export function HeelBridge({ phase: t }: Phase) {
  const shoulder: Point = [125, 138];
  const hip = swing(shoulder, 42, -23 - t * 6);
  const anchor: Point = [184, 11];
  const heel = swing(anchor, 92, 70 + 13 * t);
  const knee = bend(hip, heel, 30, 29, -1);
  return (
    <>
      <Ground />
      <Strap from={anchor} to={heel} loop />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        leg={[knee, heel, -59]}
        headAngle={-90}
        arm={[[147, 144], [168, 146], 0]}
      />
      <Anchor at={[124, 146]} />
      <Vector a={[221, 126]} b={[193, 126]} />
      <Anchor at={heel} color={coral} />
      <Label>어깨뼈는 매트에 · 뒤꿈치는 몸 쪽으로</Label>
    </>
  );
}

export function ChestPress({ phase: t }: Phase) {
  const foot: Point = [127, 143];
  const lean = -62 + 10 * t;
  const hip = swing(foot, 57, lean);
  const shoulder = swing(hip, 42, lean);
  const anchor: Point = [110, 11];
  const grip = swing(anchor, 119, 30 + 5 * t);
  return (
    <>
      <Ground />
      <Strap from={anchor} to={grip} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        leg={[between(hip, foot, 0.51), foot]}
        arm={[bend(shoulder, grip, 22, 21, 1), grip, -13]}
      />
      <Rail
        a={offset(foot, -7, -1)}
        b={offset(swing(foot, 122, lean), -10, -6)}
        dotted
        width={1.7}
      />
      <Anchor at={foot} />
      <Vector a={[220, 35]} b={[239, 56]} />
      <Anchor at={grip} color={coral} />
      <Label>뒤꿈치에서 머리까지 한 선</Label>
    </>
  );
}

export function Lunge({ phase: t }: Phase) {
  const foot: Point = [203, 143];
  const hip = between([187, 89], [176, 112], t);
  const shoulder = swing(hip, 42, -84 + 12 * t);
  const anchor: Point = [142, 10];
  const back = swing(anchor, 116, 83 + 11 * t);
  const hand = offset(shoulder, 36, 2);
  return (
    <>
      <Ground />
      <Rail a={[228, 34]} b={[228, 148]} color={sand} width={6} />
      <Strap from={anchor} to={back} loop angle={-8} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        leg={[bend(hip, foot, 30, 28, -1), foot]}
        farLeg={[bend(hip, back, 30, 28, -1), back, 206]}
        arm={[bend(shoulder, hand, 22, 21, 1), hand, 0]}
      />
      <Vector a={[145, 86]} b={[116, 86]} />
      <Anchor at={back} color={coral} />
      <Anchor at={[204, 148]} />
      <Label>앞발은 바닥에 · 뒷발은 고리에</Label>
    </>
  );
}

export function OpenChest({ phase: t }: Phase) {
  const center: Point = [180, 90];
  const left = swing(center, 35, 180 + 33 * t);
  const right = swing(center, 35, 33 * t);
  const far: Point = [181, 42];
  const hand = swing(right, 53, -78 + 99 * t);
  return (
    <>
      <Rail a={[105, 20]} b={[255, 20]} width={7} color={sand} />
      <Strap from={[181, 20]} to={far} />
      <path
        d="M158 30A98 98 0 0 1 274 112"
        stroke={sage}
        fill="none"
        strokeDasharray="4 5"
        strokeWidth={2}
      />
      <Rail a={[154, 133]} b={[206, 133]} color={pine} width={19} />
      <Rail a={[141, 133]} b={[219, 133]} color="#b8d5c5" width={3} />
      <Rail a={left} b={right} color="#de7c63" width={22} />
      <Rail a={left} b={far} color="#eba57e" width={10} />
      <Rail a={right} b={hand} color="#efb58e" width={10} />
      <Rail a={left} b={right} color="#fff8ed" width={2} />
      <circle cx={180} cy={90} r="15" fill="#593c32" />
      <circle cx={180} cy={104} r="8" fill="#653e2b" />
      <Anchor at={far} />
      <Anchor at={hand} color={coral} />
      <Vector a={[279, 63]} b={[289, 91]} />
      <Label>위에서 본 어깨선과 골반선</Label>
    </>
  );
}

export function SideWave({ phase: t }: Phase) {
  const hip: Point = [177 + 25 * t, 90 + 6 * t];
  const shoulder: Point = [174 + 6 * t, 53 + 3 * t];
  return (
    <>
      <Ground />
      <Strap from={[125, 12]} to={[148, 26]} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        face={-1}
        headAngle={-10}
        curve={-5 * t}
        leg={[
          [178 + 12 * t, 118],
          [168, 143],
        ]}
        farLeg={[[183 + 10 * t, 118], [186, 143], 0]}
        arm={[[152, 47], [148, 26], -127]}
        farArm={[[146, 52], [144, 26], -87]}
      />
      <path
        d={`M189 48Q${197 + 19 * t} 68 ${hip[0] + 13} ${hip[1]}`}
        stroke={coral}
        strokeWidth={2.5}
        fill="none"
      />
      <Vector a={[225, 93]} b={[253, 93]} />
      <Anchor at={[168, 148]} />
      <Anchor at={[186, 148]} />
      <Label>손과 발은 제자리 · 골반은 옆으로</Label>
    </>
  );
}

export function Rise({ phase: t }: Phase) {
  const foot: Point = [200, 143];
  const hip = between([163, 107], [170, 104], t);
  const shoulder = swing(hip, 42, -90 + 30 * t);
  const nose = offset(swing(shoulder, 15, -90 + 19 * t), 8, 2);
  const palm: Point = [183, 88];
  return (
    <>
      <Ground />
      <path d="M132 145V62M132 116H183V146M132 89H186" fill="none" stroke={sand} strokeWidth={6} />
      <Rail a={[134, 116]} b={[185, 116]} width={9} />
      <Instructor
        hip={hip}
        shoulder={shoulder}
        headAngle={19 * t}
        leg={[bend(hip, foot, 32, 29, -1), foot]}
        arm={[bend(shoulder, palm, 23, 21, 1), palm, 0]}
      />
      <Rail a={nose} b={[nose[0], 145]} color={coral} width={1.4} dotted />
      <Vector a={[200, 37]} b={[225, 47]} />
      <Anchor at={nose} color={coral} radius={3} />
      <Anchor at={foot} />
      <Label>코끝이 발끝 쪽으로</Label>
    </>
  );
}
