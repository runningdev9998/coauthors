import LoadingSpinner from '../room/controls/icons/LoadingSpinner';

type BugReportState = 'idle' | 'processing' | 'success' | 'error';

/**
 * Footer component
 * Privacy text (warm gray, Work Sans) + Bug report link (orange, underlined).
 * If onBugReportClick is provided, it runs instead of opening mailto (same as the old bug report action).
 * bugReportState === 'processing' esetén egy kis spinner jelenik meg a szöveg mellett.
 */
export default function Footer({
  onBugReportClick,
  bugReportState = 'idle',
}: {
  onBugReportClick?: () => void;
  bugReportState?: BugReportState;
}) {
  return (
    <div className="flex flex-col items-center gap-0.5 bg-white px-6 pt-0 pb-6">
      <p className="font-work-sans text-center text-xs font-normal leading-5 text-[var(--coauthors-Warm-Gray-Gray-40---B,#C6C4C9)] sm:text-sm">
        Your anonymized chat text helps improve the app
      </p>
      {onBugReportClick ? (
        <button
          type="button"
          onClick={onBugReportClick}
          disabled={bugReportState === 'processing'}
          className="bug-report-link cursor-pointer hover:opacity-80 border-0 bg-transparent p-0 inline-flex items-center gap-1 disabled:opacity-70"
        >
          Bug report
          {bugReportState === 'processing' && (
            <LoadingSpinner className="h-3 w-3" />
          )}
        </button>
      ) : (
        <a
          href="mailto:support@example.com?subject=BUG%20report"
          className="bug-report-link cursor-pointer hover:opacity-80"
        >
          Bug report
        </a>
      )}
    </div>
  );
}

