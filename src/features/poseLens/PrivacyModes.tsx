import type { WebcamPrivacyFilterMode } from '../../utils/telePilatesAndCoPilotEngine';

export function PrivacyModes({
  value,
  change,
  disabled,
}: {
  value: WebcamPrivacyFilterMode;
  change: (mode: WebcamPrivacyFilterMode) => void;
  disabled?: boolean;
}) {
  return (
    <div className="pose-row" role="group" aria-label="영상 표시 방식">
      {(
        [
          ['mirror', '원본'],
          ['silhouette', '윤곽'],
          ['skeleton-only', '관절만'],
        ] as const
      ).map(([mode, label]) => (
        <button
          key={mode}
          type="button"
          data-testid={'ai-coach-privacy-' + mode}
          disabled={disabled}
          aria-pressed={value === mode}
          onClick={() => change(mode)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
