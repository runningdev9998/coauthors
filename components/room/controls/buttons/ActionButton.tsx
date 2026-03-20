import LoadingSpinner from '../icons/LoadingSpinner';

interface ActionButtonProps {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled: boolean;
  className: string;
  isProcessing: boolean;
}

/**
 * Action button component
 * Reusable button for actions (transcribe, summarize, etc.)
 */
export default function ActionButton({
  label,
  icon,
  onClick,
  disabled,
  className,
  isProcessing,
}: ActionButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      <span className="room-action-icon-box shrink-0">{icon}</span>
      {/* Mobile: icon-only; Desktop: show label next to icon */}
      <span className="shrink-0 hidden sm:inline">{label}</span>
      {isProcessing && <LoadingSpinner className="h-4 w-4 ml-1 shrink-0" />}
    </button>
  );
}
