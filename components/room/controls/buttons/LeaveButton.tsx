interface LeaveButtonProps {
  onLeave: () => void;
}

/**
 * Leave button. Circular, thin light gray border, orange Log out icon (Webapp Orange 50).
 */
export default function LeaveButton({ onLeave }: LeaveButtonProps) {
  return (
    <button
      onClick={onLeave}
      title="Leave"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white transition-colors hover:bg-gray-50 cursor-pointer"
    >
      <img
        src="/icons/log-out.svg"
        alt="Log out"
        width={20}
        height={20}
        className="shrink-0"
      />
    </button>
  );
}
