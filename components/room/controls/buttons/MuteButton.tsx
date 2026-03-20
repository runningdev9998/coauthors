interface MuteButtonProps {
  isMuted: boolean;
  isSpeaking?: boolean;
  onToggle: () => void;
}

/**
 * Mute/Unmute toggle. Same mic icon always; when muted only a diagonal line overlay (no icon swap, no thickness change).
 */
export default function MuteButton({ isMuted, isSpeaking = false, onToggle }: MuteButtonProps) {
  return (
    <button
      onClick={onToggle}
      title={isMuted ? 'Unmute' : 'Mute'}
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-transparent bg-[var(--Webapp-Orange-Orange-30)] text-[#2C223B] transition-opacity hover:opacity-90 cursor-pointer"
    >
      {isSpeaking && !isMuted && (
        <span
          className="pointer-events-none absolute inset-0 rounded-full outline outline-4 outline-[#FFD7C9] animate-pulse"
          aria-hidden
        />
      )}
      <span className="relative inline-flex h-5 w-5 shrink-0 items-center justify-center">
        <svg
          className="h-5 w-5 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
          />
        </svg>
        {isMuted && (
          <span
            className="absolute inset-0 flex items-center justify-center"
            aria-hidden
          >
            <svg
              className="h-5 w-5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 4l16 16"
              />
            </svg>
          </span>
        )}
      </span>
    </button>
  );
}
