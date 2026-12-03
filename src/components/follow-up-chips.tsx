export interface FollowUpChipsProps {
  labels: string[];
  onSelect?: (label: string) => void;
  disabled?: boolean;
  className?: string;
}

/** Interactive suggested follow-up prompt chips. */
export function FollowUpChips({
  labels,
  onSelect,
  disabled = false,
  className = "",
}: FollowUpChipsProps) {
  if (labels.length === 0) return null;
  return (
    <div className={`tu-chips ${className}`} role="group" aria-label="Suggested follow-ups">
      {labels.map((label) => (
        <button
          key={label}
          type="button"
          className="tu-chip"
          disabled={disabled}
          onClick={() => onSelect?.(label)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
