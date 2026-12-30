import { useId, useState } from 'react';
import type { PilatesExercise } from '../../types/pilates';
import { comparisonFor } from './contextModel';
import { StudioDrawing } from './illustrations/StudioDrawing';
import { ContextDrawing } from './contextDrawing';
import type { Concept } from './types';

const pine = '#285540';
const mint = '#a1bfaa';
const petal = '#f6c4b1';
const coral = '#ae493c';
const sand = '#eee6d8';
const ink = '#44372f';
const paper = '#fffaf3';

function Arrow({
  x,
  y,
  length,
  angle = 0,
  color = coral,
}: {
  x: number;
  y: number;
  length: number;
  angle?: number;
  color?: string;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${angle})`}
      fill="none"
      stroke={color}
      strokeWidth="3"
    >
      <path d={`M0 0H${length}m-7 -5 7 5 -7 5`} />
    </g>
  );
}

function Mark({ x, y, color = pine }: { x: number; y: number; color?: string }) {
  return <circle cx={x} cy={y} r="5" stroke={color} strokeWidth="3" fill={paper} />;
}

function Mat({ y = 140 }: { y?: number }) {
  return <path d={`M25 ${y}H335`} stroke={mint} strokeWidth="6" />;
}

function Torso({ bent = false }: { bent?: boolean }) {
  return (
    <g
      transform={bent ? 'translate(27 1) rotate(20 180 80)' : 'translate(0 0) rotate(0 180 80)'}
      fill={mint}
      stroke={pine}
      strokeWidth="2.4"
    >
      <path d="M180 23C142 24 123 47 130 86Q149 88 180 73Q211 88 230 86C237 47 218 24 180 23Z" />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M143 ${50 + 12 * i}Q180 ${32 + 12 * i} 217 ${50 + 12 * i}`}
          fill="none"
          stroke={paper}
          strokeWidth="4"
        />
      ))}
      <path d="M180 30V74" fill="none" strokeWidth="5" />
    </g>
  );
}

function Breath({ changed }: { changed: boolean }) {
  const scale = changed ? 0.88 : 1.16;
  return (
    <>
      <path d="M164 20Q164 36 117 48L132 143Q180 155 228 143L243 48Q196 36 196 20" fill={sand} />
      <g transform={`translate(180 72) scale(${scale} 1.22) translate(-180 -48)`}>
        <Torso />
      </g>
      <Arrow
        x={changed ? 84 : 111}
        y={91}
        length={31}
        angle={changed ? 0 : 180}
        color={changed ? pine : coral}
      />
      <Arrow
        x={changed ? 276 : 249}
        y={91}
        length={31}
        angle={changed ? 180 : 0}
        color={changed ? pine : coral}
      />
      <text x="180" y="172">
        {changed ? '원래 너비로' : '양옆으로 넓어져요'}
      </text>
    </>
  );
}

function Lever({ changed }: { changed: boolean }) {
  const end = changed ? 286 : 163;
  return (
    <>
      <path d="M74 104L48 147H100Z" fill={mint} stroke={pine} strokeWidth="2" />
      <path d="M27 148H119" stroke={pine} strokeWidth="4" />
      <path d="M51 102H318" stroke={pine} strokeWidth="11" />
      <Mark x={74} y={102} />
      <text x="74" y="169">
        회전축
      </text>
      <g transform={`translate(${end} 0)`}>
        <path d="M0 25V151" stroke={coral} strokeWidth="1.5" strokeDasharray="3 5" />
        <rect
          x="-22"
          y="61"
          width="44"
          height="34"
          rx="7"
          fill={petal}
          stroke={coral}
          strokeWidth="2"
        />
        <text x="0" y="22" fill={coral}>
          같은 무게
        </text>
        <Arrow x={0} y={32} length={21} angle={90} />
      </g>
      <path stroke={coral} strokeWidth="2.7" d={`M74 119v11m0 -5H${end}m0 -5v11`} />
      <text x={(end + 74) / 2} y="147" fill={coral}>
        거리
      </text>
    </>
  );
}

function Support({ changed }: { changed: boolean }) {
  const width = changed ? 28 : 82;
  return (
    <>
      <rect
        x={180 - width - 17}
        y="18"
        width={width * 2 + 34}
        height="125"
        rx="20"
        fill="#dce9df"
        stroke={pine}
        strokeWidth="2"
        strokeDasharray="4 5"
      />
      {[-1, 1].map((sign) => (
        <g
          key={sign}
          transform={`translate(${180 + width * sign} 46) scale(${sign} 1)`}
          fill={pine}
        >
          <path d="M-13 -4Q8 -15 15 1C20 15 12 26 12 45Q25 86 2 91Q-15 93 -12 74Q-5 39 -12 29Q-23 10 -13 -4Z" />
          {[-12, -4, 3, 9, 14].map((x, i) => (
            <circle key={x} cx={x} cy={-17 + i * 1.65} r={4.6 - i * 0.57} />
          ))}
        </g>
      ))}
      <path d="M180 29V132" stroke={pine} strokeDasharray="3 5" />
      <Mark x={196} y={84} color={coral} />
      <text x="180" y="169">
        발이 받치는 범위
      </text>
    </>
  );
}

function Spring({ changed }: { changed: boolean }) {
  const width = changed ? 117 : 192;
  return (
    <>
      <rect x="34" y="48" width="16" height="85" rx="3" fill={pine} />
      <path d="M50 91h19" stroke={pine} strokeWidth="4" />
      <g transform={`translate(69 91) scale(${width / 180} 1)`}>
        <path
          d={`M0 0${'l5 -16 10 32 5 -16'.repeat(9)}`}
          fill="none"
          stroke={pine}
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
        />
      </g>
      <g transform={`translate(${69 + width} 91)`}>
        <rect
          x="3"
          y="-23"
          width="22"
          height="46"
          rx="7"
          fill={petal}
          stroke={coral}
          strokeWidth="2.5"
        />
        <Arrow x={changed ? 10 : -27} y={-36} length={65} angle={changed ? 180 : 0} />
        <text x="0" y="-53" fill={coral}>
          움직임
        </text>
        <Arrow x={10} y={37} length={changed ? 55 : 93} angle={180} color={pine} />
        <text x="-35" y="62">
          당기는 힘
        </text>
      </g>
    </>
  );
}

function SideBend({ changed }: { changed: boolean }) {
  return (
    <>
      <path
        d="M122 134Q143 113 180 133Q217 113 238 134Q226 173 180 158Q134 173 122 134Z"
        stroke={pine}
        fill={mint}
        strokeWidth="2.5"
      />
      <Torso bent={changed} />
      <path
        d={changed ? 'M132 130Q129 79 159 68' : 'M132 130Q132 114 132 85'}
        stroke={coral}
        strokeWidth="5"
        fill="none"
      />
      <path
        d={changed ? 'M228 130Q229 115 251 104' : 'M228 130Q228 114 228 85'}
        stroke={pine}
        strokeWidth="3"
        fill="none"
      />
      <text x="60" y="98" fill={coral}>
        {changed ? '길어져요' : '왼쪽'}
      </text>
      <text x="296" y="124">
        {changed ? '짧아져요' : '오른쪽'}
      </text>
    </>
  );
}

function Rotation({ changed }: { changed: boolean }) {
  return (
    <>
      <ellipse cx="175" cy="91" rx="96" ry="62" fill="#dae7d8" />
      <path d="M58 97H292" stroke={pine} strokeWidth="6" />
      <g transform={`rotate(${changed ? -29 : 0} 175 91)`}>
        <path d="M60 86H290" stroke={coral} strokeWidth="6" />
        <Mark x={60} y={86} color={coral} />
        <Mark x={290} y={86} color={coral} />
      </g>
      <Mark x={175} y={91} />
      {changed && (
        <path
          d="M247 97Q249 72 236 52"
          stroke={coral}
          strokeDasharray="4 5"
          strokeWidth="2.5"
          fill="none"
        />
      )}
      <text x="104" y="67" fill={coral}>
        움직인 선
      </text>
      <text x="252" y="125">
        기준선
      </text>
    </>
  );
}

function Balance({ changed }: { changed: boolean }) {
  const d = changed ? 54 : 0;
  return (
    <>
      <Mat y={150} />
      <path d="M98 146H262" stroke={pine} strokeWidth="6" />
      <path
        d={`M108 139L${169 + d * 0.5} 93H${191 + d * 0.5}L252 139`}
        stroke={pine}
        strokeWidth="13"
        fill="none"
      />
      <g transform={`translate(${d} 0)`}>
        <circle cx="180" cy="28" r="13" fill={ink} />
        <path d={`M180 55L${180 - d * 0.5} 90`} stroke={mint} strokeWidth="31" />
        <path d={`M141 85L165 54Q180 47 195 54L219 85`} stroke={mint} fill="none" strokeWidth="9" />
        <path d="M180 75V150" stroke={paper} strokeWidth="4" />
        <path d="M180 75V150" stroke={coral} strokeDasharray="4 4" strokeWidth="2.4" />
        <Mark x={180} y={75} color={coral} />
      </g>
      <text x="180" y="172">
        두 발이 받치는 범위
      </text>
    </>
  );
}

function Hinge({ changed }: { changed: boolean }) {
  return (
    <>
      <path d="M142 126H237L246 163" stroke={pine} strokeWidth="18" fill="none" />
      <path
        d={changed ? 'M189 126A47 47 0 0 0 142 79' : 'M189 126A47 47 0 0 0 175 93'}
        stroke={coral}
        strokeWidth="3"
        fill="none"
      />
      <g transform={`rotate(${changed ? 0 : 45} 142 126)`}>
        <path d="M142 126V59" stroke={mint} strokeWidth="28" />
        <circle cx="142" cy="27" r="14" fill={ink} />
      </g>
      <Mark x={142} y={126} color={coral} />
      <text x="75" y="131">
        고관절
      </text>
      <text x="291" y="130">
        허벅지
      </text>
    </>
  );
}

function Spine({
  changed,
  type,
}: {
  changed: boolean;
  type: 'articulation' | 'pelvic-tilt' | 'slide' | 'extension' | 'flexion';
}) {
  const prone = type === 'extension';
  const raised = type === 'articulation';
  const sliding = type === 'slide';
  const curl = type === 'flexion';
  const tilt = type === 'pelvic-tilt';
  const lifted = (prone || curl) && changed;
  const hipX = raised ? 170 : 160;
  const hipY = raised ? 80 : 121;
  const shoulderY = lifted ? 87 : 120;
  const footX = sliding && changed ? 305 : raised ? 262 : 239;
  const kneeX = (hipX + footX) / 2;
  const kneeY = raised ? 56 : sliding && changed ? 92 : 53;
  const back = raised
    ? changed
      ? 'M67 120 C118 120 135 119 170 80'
      : 'M67 120 C96 109 142 91 170 80'
    : lifted
      ? 'M75 87 C106 116 117 120 160 121'
      : `M67 120 C106 120 115 ${tilt && !changed ? 94 : 121} 160 121`;
  return (
    <>
      <Mat />
      <path
        d={prone ? 'M160 121H299L321 130' : `M${hipX} ${hipY} L${kneeX} ${kneeY} L${footX} 130 h18`}
        fill="none"
        stroke={pine}
        strokeWidth="15"
      />
      <path d={back} fill="none" stroke={mint} strokeWidth="26" />
      <path
        d={back}
        stroke={raised || lifted ? coral : pine}
        strokeWidth="4"
        strokeDasharray="5 6"
        fill="none"
      />
      <circle cx={lifted ? 47 : 38} cy={lifted ? 67 : 117} r="17" fill={ink} />
      <path d={lifted ? 'M51 70L75 87' : 'M45 117L67 120'} stroke={ink} strokeWidth="8" />
      <Mark x={hipX} y={hipY} />
      {(curl || prone) && (
        <>
          <Mark x={lifted ? 75 : 67} y={shoulderY} color={coral} />
          <Arrow
            x={lifted ? 65 : 56}
            y={lifted ? 60 : 92}
            length={37}
            angle={lifted ? -118 : -90}
          />
          <text x="153" y="35" fill={coral}>
            {prone ? '등을 펴요' : '등을 말아요'}
          </text>
        </>
      )}
      {raised && (
        <>
          <path d={changed ? 'M64 140H116' : 'M64 140H76'} stroke={coral} strokeWidth="6" />
          <text x="108" y="166" fill={coral}>
            매트에 닿는 곳
          </text>
          <Arrow x={165} y={96} length={30} angle={90} />
          <text x="160" y="48">
            골반
          </text>
        </>
      )}
      {sliding && (
        <>
          <path d={`M239 139H${footX}`} stroke={coral} strokeWidth="5" />
          <Mark x={footX} y={130} color={coral} />
          <Arrow x={244} y={156} length={57} />
          <text x="102" y="75">
            골반은 제자리
          </text>
        </>
      )}
      {tilt && (
        <>
          <path
            d="M135 104L176 110"
            transform={`rotate(${changed ? -28 : 8} 160 121)`}
            stroke={coral}
            strokeWidth="6"
          />
          <path d="M116 63V103" stroke={coral} strokeDasharray="4 4" strokeWidth="2" />
          <text x="116" y="49" fill={coral}>
            허리 밑 공간
          </text>
          <text x="121" y="166" fill={coral}>
            {changed ? '좁아져요' : '조금 떠 있어요'}
          </text>
        </>
      )}
    </>
  );
}

function Heel({ changed }: { changed: boolean }) {
  return (
    <>
      <Mat />
      <path d={changed ? 'M123 140H174' : 'M123 140H254'} stroke={coral} strokeWidth="6" />
      <path d={changed ? 'M194 88L185 22' : 'M232 102L232 22'} stroke={mint} strokeWidth="28" />
      <g transform={`rotate(${changed ? -22 : 0} 138 134)`}>
        <path
          d="M118 133Q107 132 113 122Q118 117 146 113Q202 102 216 82L244 84Q269 130 248 133C211 133 194 118 170 133Z"
          fill={petal}
          stroke={pine}
          strokeWidth="2.5"
        />
        <Mark x={231} y={99} />
      </g>
      <Arrow x={278} y={115} angle={-90} length={37} />
      <text x="284" y="60">
        뒤꿈치
      </text>
      <text x="178" y="167" fill={coral}>
        바닥에 닿는 곳
      </text>
    </>
  );
}

function Reach({ changed }: { changed: boolean }) {
  return (
    <>
      <circle cx="180" cy="41" r="20" fill={ink} />
      <circle cx="190" cy="28" r="11" fill={ink} />
      <path d="M140 69Q180 54 220 69L209 142H151Z" stroke={pine} strokeWidth="2" fill="#dce9df" />
      <path d="M140 73L108 98L134 134" stroke={mint} strokeWidth="17" fill="none" />
      <path
        d={changed ? 'M214 59L223 38L226 13' : 'M220 73L252 98L226 134'}
        stroke={petal}
        strokeWidth="17"
        fill="none"
      />
      <path d="M150 73L171 82L163 98Z" fill={pine} />
      <path
        d="M210 73L189 82L197 98Z"
        transform={`translate(${changed ? 4 : 0} ${changed ? -13 : 0}) rotate(${changed ? -24 : 0} 200 84)`}
        fill={coral}
      />
      <path d="M141 144H219" stroke={pine} strokeWidth="9" />
      <text x="180" y="171">
        골반
      </text>
      <text x="298" y="90" fill={coral}>
        어깨뼈
      </text>
      <Arrow x={259} y={60} angle={-90} length={31} />
    </>
  );
}

function Ring({ changed }: { changed: boolean }) {
  const radius = changed ? 46 : 64;
  return (
    <>
      <ellipse
        cx="180"
        cy="92"
        rx={radius}
        ry={changed ? 76 : 64}
        fill="none"
        stroke={pine}
        strokeWidth="6"
      />
      {[-1, 1].map((direction) => (
        <g
          key={direction}
          transform={`translate(${180 + radius * direction} 92) scale(${direction} 1)`}
        >
          <rect x="-6" y="-20" width="12" height="40" rx="5" fill={pine} />
          <path
            d="M30 -37 C12 -46 10 -38 10 -8 V13 Q10 31 33 36 H80 V4 H39 L44 -13 Q48 -27 31 -19 Z"
            fill={petal}
          />
          {changed && <Arrow x={-27} y={0} length={17} color={pine} />}
          {changed && <Arrow x={68} y={-46} length={36} angle={180} />}
        </g>
      ))}
    </>
  );
}

function Roller({ changed }: { changed: boolean }) {
  return (
    <>
      <Mat y={154} />
      <circle cx="180" cy="112" r="39" fill={mint} stroke={pine} strokeWidth="3" />
      <circle cx="180" cy="112" r="24" fill={paper} stroke={pine} strokeWidth="2" />
      <path
        d={
          changed
            ? 'M54 53 L94 69 L121 69 H239 L266 69 L306 53'
            : 'M54 143 L94 102 L121 69 H239 L266 102 L306 143'
        }
        fill="none"
        stroke={petal}
        strokeWidth="16"
      />
      <ellipse cx="180" cy="52" rx="71" ry="25" fill={pine} />
      <path d="M158 48Q180 68 202 48" stroke={mint} strokeWidth="6" fill="none" />
      {changed ? (
        <>
          <Arrow x={137} y={111} length={35} angle={180} />
          <Arrow x={223} y={111} length={35} />
        </>
      ) : (
        <>
          <path d="M41 153H70M290 153H319" stroke={coral} strokeWidth="5" />
          <text x="54" y="117">
            손
          </text>
          <text x="306" y="117">
            손
          </text>
        </>
      )}
      <text x="180" y="178">
        폼롤러
      </text>
    </>
  );
}

function Scapula({ changed }: { changed: boolean }) {
  return (
    <>
      <path
        d="M159 15C153 47 78 24 73 71L116 99L129 153Q180 168 231 153L244 99L287 71C282 24 207 47 201 15"
        fill={sand}
      />
      <path d="M180 18V149" stroke={pine} strokeWidth="4" strokeDasharray="3 7" />
      {[-1, 1].map((sign) => (
        <g
          key={sign}
          transform={`translate(${180 + sign * (changed ? 38 : 13)} 55) scale(${sign} 1)`}
        >
          <path
            d="M0 1Q24 13 50 -2L52 17Q30 24 11 69Q1 71 0 1Z"
            stroke={coral}
            fill={petal}
            strokeWidth="2.5"
          />
          <path d="M4 15L42 11" stroke={coral} strokeWidth="3" />
          <Arrow x={changed ? 9 : 75} y={87} angle={changed ? 0 : 180} length={41} />
        </g>
      ))}
    </>
  );
}

export function HalfHangDrawing({ changed }: { changed: boolean }) {
  // Both contacts are present in both drawings. Only the point of
  // attention changes, avoiding a transition to a full hang.
  return (
    <>
      <path d="M36 152V21H323V152" fill="none" stroke="#cabba7" strokeWidth="5" />
      <path d="M39 151H320" stroke={pine} strokeWidth="11" />
      <path d="M242 23V56M255 23V58" stroke={ink} strokeWidth="3" />
      <path d="M187 108L240 63L259 49" fill="none" stroke="#7c9487" strokeWidth="14" />
      <path d="M179 106L253 68L271 52" fill="none" stroke={pine} strokeWidth="18" />
      <path
        d="M189 103Q175 110 159 125Q130 135 102 132"
        fill="none"
        stroke={mint}
        strokeWidth="26"
      />
      <path d="M177 97Q150 124 125 120L105 122Q115 144 167 134L192 116Z" fill={petal} />
      <path d="M97 133L109 134M118 132L178 140L197 141" stroke="#c98563" strokeWidth="10" />
      <circle cx="86" cy="129" r="17" fill="#563b31" />
      <path d="M82 114L89 109L102 119L99 132Q86 132 82 114" fill="#f5bb96" />
      <path
        d="M229 60Q235 81 249 63M241 67Q248 89 264 70"
        fill="none"
        stroke="#c68f51"
        strokeWidth="8"
      />
      <path
        d="M234 71L242 24L250 69M244 73L255 23L264 71"
        fill="none"
        stroke="#976f4f"
        strokeWidth="2.5"
      />
      <path d="M107 145H143" stroke={changed ? '#96bba8' : coral} strokeWidth={changed ? 4 : 7} />
      <ellipse
        cx="248"
        cy="64"
        rx="27"
        ry="25"
        fill="none"
        stroke={changed ? coral : '#e3cdc2'}
        strokeWidth={changed ? 3.5 : 1.6}
        strokeDasharray="6 5"
      />
      <g fill={changed ? pine : coral}>
        <text x="104" y="67" fontWeight="700">
          윗등
        </text>
        <Arrow x={108} y={80} length={35} angle={68} color={changed ? pine : coral} />
      </g>
      <g fill={changed ? coral : pine}>
        <text x="205" y="45" fontWeight="700">
          발목
        </text>
        <Arrow x={194} y={56} length={29} angle={14} color={changed ? coral : pine} />
      </g>
    </>
  );
}

const drawings = {
  suspension: HalfHangDrawing,
  ring: Ring,
  roller: Roller,
  scapula: Scapula,
  breath: Breath,
  lever: Lever,
  support: Support,
  spring: Spring,
  rotation: Rotation,
  'side-bend': SideBend,
  hinge: Hinge,
  balance: Balance,
  heel: Heel,
  reach: Reach,
} as const;

export function Drawing({ topic, changed }: { topic: Concept; changed: boolean }) {
  switch (topic) {
    case 'articulation':
    case 'pelvic-tilt':
    case 'slide':
    case 'flexion':
    case 'extension':
      return <Spine type={topic} changed={changed} />;
    default: {
      const Diagram = drawings[topic];
      return <Diagram changed={changed} />;
    }
  }
}

export function ConceptFigure({ topic, exercise }: { topic: Concept; exercise?: PilatesExercise }) {
  const illustration = useId();
  const [index, setIndex] = useState<0 | 1>(0);
  const concept = comparisonFor(topic, exercise);
  return (
    <figure className="theory-figure">
      <div role="group" aria-label={concept.label + ' 비교'} className="theory-compare">
        {concept.states.map((state, i) => (
          <button
            type="button"
            key={state}
            aria-pressed={index === i}
            aria-controls={illustration}
            onClick={() => setIndex(i ? 1 : 0)}
          >
            {state}
          </button>
        ))}
      </div>
      <svg
        viewBox="0 0 360 186"
        id={illustration}
        role="img"
        aria-label={concept.label + ' · ' + concept.states[index]}
        textAnchor="middle"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill={pine}
      >
        {concept.scene ? (
          <StudioDrawing scene={concept.scene} changed={index === 1} />
        ) : concept.kind ? (
          <ContextDrawing kind={concept.kind} changed={index === 1} />
        ) : (
          <Drawing topic={topic} changed={index === 1} />
        )}
      </svg>
      <figcaption aria-live="polite">{concept.observations[index]}</figcaption>
    </figure>
  );
}
