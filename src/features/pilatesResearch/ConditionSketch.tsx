import type { StudyDiagram } from './comparisons';

export interface SketchProps {
  kind: StudyDiagram;
  index: number;
  label: string;
}

function Point({ x, y }: { x: number; y: number }) {
  return (
    <circle cx={x} cy={y} r="3.3" stroke="var(--study-accent)" fill="var(--study-highlight)" />
  );
}

// Show the change from the neutral axis. In particular, a knee flexion angle
// is not the interior angle one would draw between the thigh and the shin.
function Angle({ degrees }: { degrees: number }) {
  const radians = (degrees * Math.PI) / 180;
  const x = Math.sin(radians);
  const y = Math.cos(radians);
  return (
    <g transform="translate(29 24)">
      <path d="M0 -17V19" strokeDasharray="2 3" opacity=".65" />
      {degrees > 0 && (
        <path d={`M0 10 A10 10 0 0 0 ${10 * x} ${10 * y}`} stroke="var(--study-accent)" />
      )}
      <line x1={0} y1={0} x2={19 * x} y2={19 * y} strokeWidth="2.5" />
      <Point x={0} y={0} />
    </g>
  );
}

function Chair({ pedal }: { pedal: boolean }) {
  return (
    <>
      <path d="M10 40H63M13 14V40M38 14V40M38 38L60 28" />
      <rect x="10" y="8" width="32" height="6" rx="2" fill="var(--study-pale)" />
      <path d="M51 30L62 25" strokeWidth="4" />
      {pedal ? <Point x={57} y={27} /> : <Point x={26} y={10} />}
    </>
  );
}

function Spring({ y, gold = false }: { y: number; gold?: boolean }) {
  return (
    <path
      transform={`translate(0 ${y})`}
      stroke={gold ? '#956506' : '#a6422c'}
      strokeWidth="2.3"
      d="M8 0H14L17 -4L21 4L25 -4L29 4L33 -4L37 4L41 -4L45 4L49 -4L53 4L56 0H64"
    />
  );
}

function Torso({ kind, index }: Pick<SketchProps, 'kind' | 'index'>) {
  return (
    <>
      <path
        d="M30 3C29 8 20 6 15 12L21 18C24 27 20 33 20 41Q36 47 52 41C52 33 48 27 51 18L57 12C52 6 43 8 42 3"
        fill="var(--study-pale)"
      />
      {kind === 'abs' ? (
        <>
          <rect
            x="28"
            y={index === 0 ? 17 : 31}
            width="16"
            height="9"
            rx="3"
            stroke="var(--study-accent)"
            fill="var(--study-highlight)"
          />
          <path d="M36 18V40M31 29H41" strokeDasharray="1 3" opacity=".65" />
        </>
      ) : index === 0 ? (
        <path
          d="M25 20Q36 23 47 20L46 37Q36 43 26 37Z"
          stroke="var(--study-accent)"
          fill="var(--study-highlight)"
        />
      ) : (
        <>
          <path
            d="M31 13L30 25L29 37M41 13L42 25L43 37"
            stroke="var(--study-accent)"
            strokeWidth="4"
          />
          <path d="M36 9V39" strokeDasharray="1 3" />
        </>
      )}
    </>
  );
}

function Drawing({ kind, index, label }: SketchProps) {
  switch (kind) {
    case 'angle':
      return <Angle degrees={Number.parseFloat(label)} />;
    case 'chair':
      return <Chair pedal={index === 0} />;
    case 'coil':
      return (
        <>
          <path d="M8 10V38M64 10V38" />
          <Spring y={index === 0 ? 24 : 16} />
          {index > 0 && <Spring y={32} gold={index === 1} />}
        </>
      );
    case 'hooks':
    case 'circles': {
      if (kind === 'circles' && index === 0)
        return <path d="M9 34H63V39H9Z" fill="var(--study-highlight)" />;
      const hookY = kind === 'hooks' ? [9, 35][index] : [0, 9, 23][index];
      return (
        <>
          <path
            d={kind === 'hooks' ? 'M27 5V40H52M27 9H36M27 35H36' : 'M27 5V40H52M27 9H36M27 23H36'}
            opacity=".7"
          />
          <Point x={36} y={hookY} />
        </>
      );
    }
    case 'abs':
    case 'torso':
      return <Torso kind={kind} index={index} />;
    case 'direction': {
      // Show both feet viewed from above to avoid reversing the meaning on the other side.
      const angle = [0, 30, -30][index];
      return (
        <>
          {[-1, 1].map((side) => (
            <g key={side} transform={`translate(${36 + side * 17} 39)`}>
              <path d="M0 -35V4" strokeDasharray="2 3" opacity=".65" />
              <g transform={`rotate(${-side * angle} 0 -8)`}>
                <path
                  d="M-5 0C-4 -10 -10 -14 -7 -23C-5 -30 5 -30 7 -23C10 -14 4 -10 5 0Q0 6 -5 0Z"
                  fill="var(--study-pale)"
                />
                <path d="M0 -2V-23M-4 -19L0 -23L4 -19" stroke="var(--study-accent)" />
              </g>
            </g>
          ))}
        </>
      );
    }
    case 'contact':
      return (
        <>
          <path
            d="M30 36Q33 29 28 19C24 11 28 5 35 5Q48 6 44 21L42 36Q36 47 30 36Z"
            fill="var(--study-pale)"
          />
          <path d={`M17 ${[13, 24, 36][index]}h38`} stroke="var(--study-accent)" strokeWidth="4" />
        </>
      );
    case 'mat': {
      const h = Number.parseFloat(label) * 8;
      return (
        <>
          <path d="M6 40H66" />
          <rect x={10} y={39 - h} width={52} height={h} rx={2} fill="var(--study-highlight)" />
        </>
      );
    }
  }
}

// The condition text is the accessible description and the source of all
// angle and thickness values. No body pose or equipment setting is prescribed.
export function ConditionSketch(props: SketchProps) {
  return (
    <svg
      className="study-sketch"
      aria-hidden="true"
      viewBox="0 0 72 48"
      width="72"
      height="48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Drawing {...props} />
    </svg>
  );
}
