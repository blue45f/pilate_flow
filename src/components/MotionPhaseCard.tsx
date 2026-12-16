import '../styles/motion-phase-card.css';
import type { CSSProperties, ReactNode } from 'react';
import type { VisualPhaseId } from '../data/movementVisualRigCatalog';

interface MotionPhaseCardProps {
  readonly label: string;
  readonly phase: VisualPhaseId;
  readonly selected: boolean;
  readonly testId?: string;
  readonly style?: CSSProperties;
  readonly onSelect?: (phase: VisualPhaseId) => void;
  readonly children: ReactNode;
}

/** Keep the diagram and captions readable separately from the full-card action. */
export function MotionPhaseCard({
  label,
  phase,
  selected,
  testId,
  style,
  onSelect,
  children,
}: MotionPhaseCardProps) {
  return (
    <div
      className="movement-studio-phase-card"
      data-testid={testId}
      data-triptych-phase={phase}
      data-selected={selected}
      style={style}
    >
      {onSelect ? (
        <button
          type="button"
          className="movement-studio-phase-card__select"
          aria-label={label}
          aria-pressed={selected}
          onClick={() => onSelect(phase)}
        />
      ) : null}
      {children}
    </div>
  );
}
