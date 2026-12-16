import type { ReactNode } from 'react';
import type { VisualPhaseId } from '../data/movementVisualRigCatalog';
import { MotionPhaseCard } from './MotionPhaseCard';

interface PhaseCopy {
  readonly shortTitleKo: string;
  readonly summaryKo: string;
  readonly breathCueKo: string;
}

interface MotionPhaseComparisonProps {
  readonly figure: string;
  readonly diagramId: string;
  readonly phases: Readonly<Record<VisualPhaseId, PhaseCopy>>;
  readonly labels: Readonly<Record<VisualPhaseId, string>>;
  readonly selectedPhase: VisualPhaseId;
  readonly onSelect?: (phase: VisualPhaseId) => void;
  readonly renderDiagram: (phase: VisualPhaseId) => ReactNode;
}

const ORDER = ['start', 'middle', 'end'] as const;

export function MotionPhaseComparison({
  figure,
  diagramId,
  phases,
  labels,
  selectedPhase,
  onSelect,
  renderDiagram,
}: MotionPhaseComparisonProps) {
  return (
    <div
      className="movement-studio-phase-grid movement-studio-phase-comparison"
      data-testid={`${figure}-triptych-${diagramId}`}
    >
      {ORDER.map((phase) => {
        const { shortTitleKo, summaryKo, breathCueKo } = phases[phase];
        return (
          <MotionPhaseCard
            key={phase}
            phase={phase}
            selected={selectedPhase === phase}
            label={`${labels[phase]}: ${shortTitleKo}`}
            testId={`${figure}-triptych-card-${diagramId}-${phase}`}
            onSelect={onSelect}
          >
            <div className="movement-studio-phase-comparison__heading">
              <strong>{labels[phase]}</strong>
              <span>{shortTitleKo}</span>
            </div>
            {renderDiagram(phase)}
            <p className="movement-studio-phase-comparison__summary">{summaryKo}</p>
            <p className="movement-studio-phase-comparison__breath">{breathCueKo}</p>
          </MotionPhaseCard>
        );
      })}
    </div>
  );
}
