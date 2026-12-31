import type { IllustrationKind } from './contextModel';

const ink = '#373530';
const coral = '#a84032';
const blush = '#f5c0a7';
const green = '#285540';
const sage = '#a7c7b1';
const paper = '#fffaf3';
const ochre = '#b18a5e';

function Point({ x, y, color = green }: { x: number; y: number; color?: string }) {
  return <circle cx={x} cy={y} r={5} fill={paper} stroke={color} strokeWidth={3} />;
}

function Arrow({
  x,
  y,
  length,
  angle,
  color = coral,
}: {
  x: number;
  y: number;
  length: number;
  angle: number;
  color?: string;
}) {
  return (
    <path
      transform={`translate(${x} ${y}) rotate(${angle})`}
      d={`M0 0H${length}m-7 -5 7 5 -7 5`}
      fill="none"
      stroke={color}
      strokeWidth="3"
    />
  );
}

function HeadAlignment({ changed }: { changed: boolean }) {
  const angle = changed ? -22 : 0;
  const lean = (Math.PI * angle) / 180;
  const earX = 153 + 96 * Math.sin(lean);
  const shoulderX = 153 + 65 * Math.sin(lean);
  return (
    <>
      <rect x="99" y="140" width="138" height="11" fill={ochre} rx="4" />
      <path d="M109 151V176M226 151V176" stroke={ochre} strokeWidth="7" />
      <path d="M153 129H241Q253 129 253 140V181" stroke={ink} fill="none" strokeWidth="20" />
      <path d="M153 17V134" stroke={green} strokeDasharray="4 5" strokeWidth="1.8" />
      <g transform={`rotate(${angle} 153 129)`}>
        <path d="M153 65V48" stroke={blush} strokeWidth="14" />
        <path
          d="M139 61Q151 52 165 60Q177 71 168 89L171 124Q154 133 137 124L140 88Q132 72 139 61Z"
          fill={sage}
        />
        <path d="M151 69L157 103L190 121" stroke={blush} strokeWidth="11" fill="none" />
        <path d="M141 30C145 9 173 10 173 30L177 38L173 39Q171 57 154 48L142 47Z" fill={blush} />
        <path d="M173 26Q155 24 152 36L143 45C121 14 168 -3 173 26Z" fill={ink} />
        <circle cx="135" cy="22" r="9" fill={ink} />
        <path d="M165 32H169" stroke={ink} strokeWidth="2" />
        <path d="M153 33V129" stroke={coral} strokeWidth="2.5" strokeDasharray="3 4" />
        <Point x={153} y={33} color={coral} />
        <Point x={153} y={64} color={coral} />
      </g>
      <path
        d={`M${earX + 8} ${129 - 96 * Math.cos(lean)} L240 33 M${shoulderX + 8} ${129 - 65 * Math.cos(lean)} L240 75`}
        stroke={coral}
        strokeWidth="1.5"
        fill="none"
      />
      <text x="269" y="38" fill={coral}>
        귀
      </text>
      <text x="269" y="80" fill={coral}>
        어깨
      </text>
      <Point x={153} y={129} />
      {changed && <Arrow x={107} y={86} length={31} angle={197} />}
    </>
  );
}

function Tower({ changed }: { changed: boolean }) {
  const height = changed ? 37 : 95;
  return (
    <>
      <path stroke={green} strokeWidth="7" fill="none" d="M107 157V18H253V157" />
      {[40, 60, 80, 100, 120, 140].map((y) => (
        <path key={y} d={`M100 ${y}h12 M248 ${y}h12`} stroke={green} strokeWidth="2" />
      ))}
      <path
        d={`M111 ${changed ? 95 : 37}H249`}
        stroke={ochre}
        strokeWidth="2"
        strokeDasharray="4 6"
      />
      <rect x="65" y="154" width="230" height="14" rx="3" fill={sage} />
      <rect x="82" y={height - 5} width="196" height="10" rx="5" fill={ochre} />
      {[-1, 1].map((sign) => (
        <g key={sign} transform={`translate(${180 + 73 * sign} ${height})`}>
          <rect x={-8} y={-10} width="16" height="20" rx="3" fill={coral} />
          <Point x={0} y={0} color={coral} />
          <Arrow x={sign * 48} y={changed ? 57 : -57} length={52} angle={changed ? -90 : 90} />
        </g>
      ))}
      <text x="180" y="136">
        수직으로 움직이는 바
      </text>
    </>
  );
}

function Ankle({ changed }: { changed: boolean }) {
  return (
    <>
      <g transform={`rotate(${changed ? -26 : 0} 139 81)`}>
        <path d="M210 79L249 160" stroke={sage} strokeWidth="26" />
        <path
          d="M210 72Q228 76 229 91Q223 104 204 98Q168 88 129 97Q99 96 98 82Q98 75 122 73Q166 67 186 61L207 53Z"
          fill={blush}
        />
        <Point x={216} y={88} color={coral} />
      </g>
      <circle cx="139" cy="65" r="15" fill={ochre} />
      <Point x={139} y={80} />
      <path
        d="M216 88A77 77 0 0 0 211 54"
        stroke={coral}
        strokeWidth="2.5"
        strokeDasharray="3 5"
        fill="none"
      />
      <text x="72" y="118">
        발볼
      </text>
      <text x="261" y="32" fill={coral}>
        뒤꿈치
      </text>
      <path d="M90 113L134 86" stroke={green} strokeWidth="1.5" />
    </>
  );
}

function LegRing({ kind, changed }: { kind: 'inside' | 'outside' | 'brace'; changed: boolean }) {
  const outer = kind === 'outside';
  const brace = kind === 'brace';
  const radius = outer ? (changed ? 89 : 74) : changed ? 48 : 64;
  return (
    <>
      <ellipse
        cx={180}
        cy={92}
        rx={radius}
        ry={outer ? 144 - radius : 128 - radius}
        stroke={green}
        fill="none"
        strokeWidth={6}
      />
      {[-1, 1].map((sign) => (
        <g key={sign} transform={`translate(180 92) scale(${sign} 1)`}>
          <rect x={radius - 6} y={-19} width={12} height={38} rx={4} fill={green} />
          {brace ? (
            <Point x={radius} y={0} color={coral} />
          ) : (
            <g transform={`translate(${radius + (outer ? -29 : 29)} 0)`}>
              <path
                d="M-22 2Q-19 -44 0 -55Q24 -49 22 1Q15 35 0 42Q-23 29 -22 2Z"
                fill={sage}
                stroke={green}
                strokeWidth="1.5"
              />
              <path d="M-12 -22Q0 -31 12 -22" stroke={green} strokeWidth="2" fill="none" />
              {changed && (
                <Arrow x={outer ? -12 : 16} y={-65} length={32} angle={outer ? 0 : 180} />
              )}
            </g>
          )}
          {changed && !brace && (
            <Arrow
              x={radius + (outer ? 42 : -37)}
              y={0}
              length={22}
              color={green}
              angle={outer ? 180 : 0}
            />
          )}
        </g>
      ))}
      {brace && changed && (
        <path
          d={`M${188 - radius} 92h${2 * radius - 16}`}
          stroke={coral}
          strokeWidth={3}
          strokeDasharray="3 4"
        />
      )}
    </>
  );
}

function Pedals({ changed, kind }: { changed: boolean; kind: 'chair' | 'split' | 'singlePedal' }) {
  if (kind !== 'chair')
    return (
      <>
        <rect
          x="63"
          y="29"
          width="234"
          height="133"
          rx="8"
          fill="#f1e3cd"
          stroke={ochre}
          strokeWidth="3"
        />
        {[false, true].map((right) => {
          const alternating = kind === 'split';
          const active = alternating ? right === changed : !right;
          const down = active && (alternating || !changed);
          return (
            <g key={Number(right)} transform={`translate(${right ? 239 : 121} 0)`}>
              <rect
                x={-47}
                y={down ? 113 : 56}
                width="94"
                height="20"
                rx="7"
                fill={active ? green : sage}
              />
              {active && <Arrow x={0} y={down ? 60 : 128} length={42} angle={down ? 90 : -90} />}
            </g>
          );
        })}
        <path d="M180 35V154" stroke={ochre} strokeWidth={2} strokeDasharray="4 6" />
      </>
    );
  const x = changed ? 203 : 239;
  const endY = changed ? 61 : 121;
  const pullAngle = (Math.atan2(34 - endY, 160 - x) * 180) / Math.PI;
  const coil = Array.from({ length: 19 }, (_, i) => {
    const t = i / 18;
    const offset = i > 0 && i < 18 ? (i % 2 ? 6 : -6) : 0;
    return `${160 + t * (x - 160) + offset},${34 + t * (endY - 34)}`;
  });
  return (
    <>
      <path d="M78 152V35H161V152M64 156H285" stroke={ochre} strokeWidth={8} fill="none" />
      <rect x="64" y="18" width="119" height="16" fill={green} rx="7" />
      <path d={`M126 146L${x} ${endY}`} stroke={ochre} strokeWidth={10} />
      <polyline points={coil.join(' ')} fill="none" stroke={green} strokeWidth={2.7} />
      <path d={`M${x} ${endY}h36`} stroke={green} strokeWidth={15} />
      <Point x={126} y={146} />
      <Point x={160} y={34} />
      <Arrow x={x + 8} y={endY - 14} length={27} angle={pullAngle} color={green} />
      <Arrow x={291} y={changed ? 125 : 57} length={58} angle={changed ? -90 : 90} />
      <text x="110" y="87" fontSize="14">
        스프링
      </text>
      <text x="291" y="41" fill={coral} fontSize="14">
        페달
      </text>
    </>
  );
}

type Spot = readonly [x: number, y: number, rx: number, ry: number, angle?: number];

interface SupportMap {
  readonly spots: readonly Spot[];
  readonly outline: string;
  readonly label: string;
  readonly torso: string;
}

// Schematic contact patches seen from above, never inferred pressure or force data.
const planes = {
  seated: {
    spots: [
      [141, 93, 24, 26],
      [219, 93, 24, 26],
    ],
    outline: 'M141 67H219A24 26 0 0 1 219 119H141A24 26 0 0 1 141 67Z',
    label: '양쪽 앉은 자리',
    torso: 'M176 100L126 82L110 30M184 100L234 82L250 30',
  },
  shins: {
    spots: [
      [132, 83, 16, 57],
      [228, 83, 16, 57],
    ],
    outline: 'M116 26H244V140H116Z',
    label: '무릎과 정강이',
    torso: 'M132 38V126M228 38V126',
  },
  knees: {
    spots: [
      [90, 41, 14, 20],
      [270, 41, 14, 20],
      [130, 125, 17, 14],
      [230, 125, 17, 14],
    ],
    outline: 'M76 21H284L247 139H113Z',
    label: '양손과 두 무릎',
    torso: 'M90 41L134 56H226L270 41M180 58V96M130 125L143 98H217L230 125',
  },
  plank: {
    spots: [
      [90, 42, 14, 19],
      [270, 42, 14, 19],
      [154, 139, 13, 8],
      [206, 139, 13, 8],
    ],
    outline: 'M76 23H284L219 147H141Z',
    label: '양손과 발끝',
    torso: 'M90 42L140 47H220L270 42M180 47V96M154 139L151 96H209L206 139',
  },
  elbows: {
    spots: [
      [116, 49, 12, 31],
      [244, 49, 12, 31],
      [153, 136, 15, 8],
      [207, 136, 15, 8],
    ],
    outline: 'M104 18H256L222 144H138Z',
    label: '두 아래팔과 발끝',
    torso: 'M116 58H244M180 58V96M153 136L151 96H209L207 136',
  },
  sideArm: {
    spots: [
      [79, 83, 17, 24],
      [277, 83, 20, 13],
    ],
    outline: 'M62 58L297 70V96L62 108Z',
    label: '아래쪽 팔과 다리',
    torso: 'M79 83H277',
  },
  back: {
    spots: [
      [135, 47, 27, 20, -15],
      [225, 47, 27, 20, 15],
      [180, 118, 48, 22],
    ],
    outline: 'M109 33Q180 4 251 33L228 127Q180 157 132 127Z',
    label: '윗등과 골반',
    torso: 'M114 46H246M180 43V121M137 119H223',
  },
  bridge: {
    spots: [
      [133, 44, 26, 18],
      [227, 44, 26, 18],
      [145, 130, 10, 16],
      [215, 130, 10, 16],
    ],
    outline: 'M107 26H253L225 146H135Z',
    label: '윗등과 두 발',
    torso: 'M116 44H244M180 44V88M145 130V88H215V130',
  },
  side: {
    spots: [
      [134, 79, 41, 17],
      [226, 85, 25, 19],
    ],
    outline: 'M93 62L251 66V104L93 96Z',
    label: '몸통 옆과 골반',
    torso: 'M72 79C121 57 153 82 226 85L289 95',
  },
  front: {
    spots: [
      [146, 71, 26, 28],
      [214, 71, 26, 28],
      [144, 110, 17, 21],
      [216, 110, 17, 21],
    ],
    outline: 'M120 43H240L233 131H127Z',
    label: '골반 앞쪽과 허벅지',
    torso: 'M180 20V68M139 139L146 66H214L221 139',
  },
} as const satisfies Record<string, SupportMap>;

const pelvisBalance: SupportMap = {
  spots: [[180, 105, 30, 19]],
  outline: 'M150 105a30 19 0 1 0 60 0a30 19 0 1 0 -60 0',
  label: '골반 뒤쪽',
  torso: 'M152 105H208M180 103V62',
};
const roundedBack: SupportMap = {
  spots: [[180, 84, 38, 25]],
  outline: 'M142 84a38 25 0 1 0 76 0a38 25 0 1 0 -76 0',
  label: '둥근 등 쪽',
  torso: 'M180 40V128M142 84H218',
};

function Contacts({
  map,
  changed,
  contactLabel = false,
}: {
  map: SupportMap;
  changed: boolean;
  contactLabel?: boolean;
}) {
  return (
    <>
      <path d={map.torso} stroke="#e8dccc" strokeWidth="23" fill="none" />
      <path
        d={map.outline}
        stroke={green}
        strokeDasharray="4 5"
        strokeWidth="2"
        fill={sage}
        fillOpacity=".45"
        opacity={changed ? 1 : 0}
      />
      {map.spots.map(([x, y, rx, ry, angle]) => (
        <g key={`${x},${y}`}>
          <ellipse
            transform={`rotate(${angle ?? 0} ${x} ${y})`}
            cx={x}
            cy={y}
            rx={rx}
            ry={ry}
            fill={green}
          />
          <circle cx={x} cy={y} r={changed ? 3 : 5} fill={paper} />
        </g>
      ))}
      <text x={180} y={172}>
        {changed && !contactLabel ? '지지면' : map.label}
      </text>
    </>
  );
}

function ElasticBand({ changed, loop }: { changed: boolean; loop: boolean }) {
  const gap = changed ? 51 : 93;
  const left = 180 - gap,
    right = 180 + gap;
  return (
    <>
      {loop ? (
        <rect
          x={left - 15}
          y={66}
          width={2 * gap + 30}
          height="50"
          rx="24"
          fill="none"
          stroke={ochre}
          strokeWidth="11"
        />
      ) : (
        <path d={`M${left} 91 H${right}`} stroke={ochre} strokeWidth="12" />
      )}
      <text x="180" y="24" fill={coral}>
        움직임
      </text>
      <text x="180" y="175" fill={green}>
        밴드가 당기는 방향
      </text>
      {[-1, 1].map((side) => {
        const x = 180 + gap * side;
        const moving = changed ? -side : side;
        return (
          <g key={side}>
            <Arrow x={x - moving * 20} y={44} length={40} angle={moving > 0 ? 0 : 180} />
            <circle cx={x} cy={91} r={14} fill={blush} stroke={ink} strokeWidth={2} />
            <Point x={x} y={91} color={green} />
            <Arrow x={x} y={140} length={38} angle={side === 1 ? 180 : 0} color={green} />
          </g>
        );
      })}
    </>
  );
}

// A one-dimensional spring comparison. The bar's arc and the safety strap
// belong to the movement preview. Equal arrow lengths only indicate direction.
function BarSpring({ lower, changed }: { lower: boolean; changed: boolean }) {
  const anchor = lower ? 162 : 24;
  const direction = lower ? -1 : 1;
  const moving = changed ? -direction : direction;
  const span = changed ? 62 : 112;
  const point = anchor + direction * span;
  const coils = Array.from({ length: 13 }, (_, index) => {
    const x = index === 12 ? 180 : index % 2 === 0 ? 168 : 192;
    const y = anchor + direction * (12 + ((index + 1) * (span - 24)) / 13);
    return `L${x} ${y}`;
  }).join(' ');
  return (
    <>
      <path d={`M151 ${anchor}H209`} stroke={green} strokeWidth={8} />
      <path
        d={`M180 ${anchor}v${direction * 12} ${coils} V${point}`}
        stroke={green}
        strokeWidth="3"
        fill="none"
      />
      <rect x="131" y={point - 7} width="98" height="14" rx="6" fill={ochre} />
      <Point x={180} y={point} color={coral} />
      <text x="89" y={anchor + 5}>
        {lower ? '아래쪽 고정점' : '위쪽 고정점'}
      </text>
      <text x="285" y={anchor + 5} fill={green}>
        당기는 방향
      </text>
      <Arrow x={257} y={point + direction * 5} length={44} angle={lower ? 90 : -90} color={green} />
      <Arrow x={107} y={point - moving * 22} length={44} angle={moving === 1 ? 90 : -90} />
      <text x="54" y={point + 5} fill={coral}>
        바 이동
      </text>
    </>
  );
}

function CenterLine({ changed }: { changed: boolean }) {
  const x = changed ? 245 : 180;
  return (
    <>
      <rect
        x="86"
        y="126"
        width="188"
        height="15"
        rx="7"
        fill={sage}
        stroke={green}
        strokeWidth={2}
      />
      <path d={`M${x} 48V134`} fill="none" stroke={coral} strokeWidth={2.5} strokeDasharray="5 4" />
      <circle cx={x} cy={51} r="14" fill={blush} stroke={coral} strokeWidth="2.5" />
      <Point x={x} y={134} color={coral} />
      <text x={x} y="24" fill={coral}>
        무게중심
      </text>
      <text x="180" y="170">
        받치는 범위
      </text>
    </>
  );
}

function FootSpring({ changed }: { changed: boolean }) {
  const top = changed ? 68 : 104;
  return (
    <>
      <path d="M88 148H272" stroke={ochre} strokeWidth="16" />
      {[140, 220].map((x) => (
        <polyline
          key={x}
          points={Array.from(
            { length: 12 },
            (_, i) => `${x + (i % 2 ? 9 : -9)},${top + ((141 - top) * i) / 11}`,
          ).join(' ')}
          stroke={green}
          strokeWidth="3.5"
          fill="none"
        />
      ))}
      <path d={`M115 ${top}H245`} stroke={green} strokeWidth="14" />
      <path
        transform={`translate(0 ${top})`}
        d="M129 -55L162 -55Q162 -29 186 -27L227 -20Q241 -10 222 -8H144Q123 -9 129 -27Z"
        fill={blush}
      />
      <Arrow x={274} y={changed ? 121 : 47} length={62} angle={changed ? -90 : 90} />
      <Arrow x={104} y={132} length={changed ? 46 : 62} angle={-90} color={green} />
      <text x="180" y="178">
        위로 미는 스프링
      </text>
    </>
  );
}

export function ContextDrawing({ kind, changed }: { kind: IllustrationKind; changed: boolean }) {
  switch (kind) {
    case 'teaserMat':
      return <Contacts map={changed ? pelvisBalance : planes.back} changed contactLabel />;
    case 'rollingMat':
      return <Contacts map={changed ? roundedBack : pelvisBalance} changed contactLabel />;
    case 'band':
    case 'loop':
      return <ElasticBand loop={kind === 'loop'} changed={changed} />;
    case 'upperSpring':
    case 'lowerSpring':
      return <BarSpring lower={kind === 'lowerSpring'} changed={changed} />;
    case 'center':
      return <CenterLine changed={changed} />;
    case 'footSpring':
      return <FootSpring changed={changed} />;
    case 'inside':
    case 'outside':
    case 'brace':
      return <LegRing kind={kind} changed={changed} />;
    case 'tower':
      return <Tower changed={changed} />;
    case 'monkey':
      return <Ankle changed={changed} />;
    case 'neck':
      return <HeadAlignment changed={changed} />;
    case 'singlePedal':
    case 'split':
    case 'chair':
      return <Pedals kind={kind} changed={changed} />;
    default:
      return <Contacts map={planes[kind]} changed={changed} />;
  }
}
