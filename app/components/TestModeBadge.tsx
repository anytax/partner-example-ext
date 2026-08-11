/**
 * Compact "this is not production" marker shown next to the app name in every
 * header and on both login screens. The full text collapses to "Test only" on
 * small screens.
 */
export function TestModeBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3 w-3 shrink-0"
      >
        {/* Flask */}
        <path d="M10 2v6.5L4.7 17.6A2 2 0 0 0 6.4 21h11.2a2 2 0 0 0 1.7-3.4L14 8.5V2" />
        <path d="M8.5 2h7" />
        <path d="M7 15h10" />
      </svg>
      <span className="hidden sm:inline">Test environment — integration example only</span>
      <span className="sm:hidden">Test only</span>
    </span>
  )
}
