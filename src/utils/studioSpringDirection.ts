import type { ApparatusType } from '../types/pilates';
import type { Universal3DPoseRig, Vec3 } from '../data/universal3dExerciseRigs';

type Rig = Pick<
  Universal3DPoseRig,
  | 'carriageX'
  | 'pedalDeg'
  | 'lPedalDeg'
  | 'rPedalDeg'
  | 'armSpringsFrom'
  | 'rolldownBar'
  | 'rolldownBarAnchorX'
  | 'pushthroughDeg'
  | 'pushthroughSprings'
  | 'pushthroughLoad'
  | 'legSprings'
  | 'sideLegSpring'
  | 'rHand'
  | 'lHand'
  | 'lFoot'
  | 'rFoot'
>;
export interface SpringLine {
  from: Vec3;
  anchor: Vec3;
  part: string;
}

function pedal(deg: number, left: boolean): SpringLine {
  const rad = (deg * Math.PI) / 180;
  const y = left ? -0.075 : 0.075;
  return {
    from: [(-0.4 + Math.cos(rad) * 0.54) * 0.56, y, (0.168 + Math.sin(rad) * 0.54) * 0.56],
    anchor: [-0.34, y, left ? 0.4 : 0.33],
    part: '페달',
  };
}

function paired(a: Vec3, b: Vec3, x: number, y: number, z: number, part: string): SpringLine[] {
  const [left, right] = a[1] <= b[1] ? [a, b] : [b, a];
  return [
    { from: left, anchor: [x, -y, z], part },
    { from: right, anchor: [x, y, z], part },
  ];
}

// Locations describe the rendered springs. They cannot establish load, stiffness,
// joint torque or whether a given setting is appropriate for an individual.
export function springLines(apparatus: ApparatusType, rig: Rig): SpringLine[] {
  if (apparatus === 'reformer' && rig.carriageX !== undefined) {
    return [
      {
        from: [rig.carriageX + 0.47, 0, 0.335],
        anchor: [0.91, 0, 0.335],
        part: '캐리지',
      },
    ];
  }
  if (apparatus === 'chair') {
    const l = rig.lPedalDeg ?? rig.pedalDeg;
    const r = rig.rPedalDeg ?? rig.pedalDeg;
    return [
      ...(l === undefined ? [] : [pedal(l, true)]),
      ...(r === undefined ? [] : [pedal(r, false)]),
    ];
  }
  if (apparatus !== 'cadillac') return [];
  if (rig.rolldownBar) {
    return [
      {
        from: [rig.rolldownBar[0], 0, rig.rolldownBar[1]],
        anchor: [rig.rolldownBarAnchorX ?? 1.05, 0, 1.74],
        part: '롤다운 바',
      },
    ];
  }
  if (rig.pushthroughDeg !== undefined) {
    return (rig.pushthroughSprings ?? []).map(({ from, anchor }) => ({
      from,
      anchor,
      part: rig.pushthroughLoad === 'lower' ? '푸시스루 바 · 하단' : '푸시스루 바 · 상단',
    }));
  }
  if (rig.legSprings) return paired(rig.lFoot, rig.rFoot, -1.05, 0.24, 1.54, '발 고리');
  if (rig.sideLegSpring) {
    const foot = rig.sideLegSpring === 'right' ? rig.rFoot : rig.lFoot;
    return [
      {
        from: foot,
        anchor: [-1.05, rig.sideLegSpring === 'right' ? -0.14 : 0.14, 1.48],
        part: '발 고리',
      },
    ];
  }
  if (rig.armSpringsFrom) {
    const [x, z] = rig.armSpringsFrom;
    return paired(rig.lHand, rig.rHand, x, 0.26, z, '손잡이');
  }
  return [];
}

export function springLength({ from, anchor }: SpringLine): number {
  return Math.hypot(from[0] - anchor[0], from[1] - anchor[1], from[2] - anchor[2]);
}

export function springChange(previous: SpringLine, next: SpringLine) {
  const delta = springLength(next) - springLength(previous);
  if (Math.abs(delta) < 0.0001) return 'steady';
  return delta > 0 ? 'resist' : 'assist';
}

export function springText(before: SpringLine[], after: SpringLine[]) {
  if (!before.length || before.length !== after.length) return;
  const changes = new Set(before.map((line, i) => springChange(line, after[i]!)));
  const part = before[0]!.part;
  if (changes.size > 1)
    return {
      label: '양쪽 길이 변화가 달라요',
      detail:
        '두 쪽을 따로 살펴보세요. 스프링이 늘어나는 쪽은 움직임에 저항하고, 짧아지는 쪽은 그 방향으로 당겨요.',
    };
  if (changes.has('resist'))
    return {
      label: `${part} · 늘어나는 중`,
      detail:
        '스프링이 늘어나면서 움직이는 방향과 반대로 당겨요. 화살표는 스프링이 당기는 쪽이에요.',
    };
  if (changes.has('assist'))
    return {
      label: `${part} · 짧아지는 중`,
      detail:
        '팽팽한 스프링이 짧아지며 지금 방향으로 움직이도록 도와요. 당기는 힘에 속도가 갑자기 빨라지지 않게 해요.',
    };
  return {
    label: `${part} · 길이 유지`,
    detail: '이 구간은 스프링 길이가 거의 같아요. 화살표는 스프링이 당기는 방향만 보여 줘요.',
  };
}
