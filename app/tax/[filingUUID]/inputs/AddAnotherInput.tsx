export function AddAnotherInput({ onChoice }: { onChoice: (added: boolean) => void }) {
  return (
    <div className="flex gap-3">
      <button
        type="button"
        onClick={() => onChoice(true)}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-dark px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/50 focus-visible:ring-offset-2"
      >
        Yes, add another
      </button>
      <button
        type="button"
        onClick={() => onChoice(false)}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-primary-soft px-6 py-2.5 text-sm font-medium text-text-primary hover:bg-brand-primary-soft/90"
      >
        No, I&apos;m done
      </button>
    </div>
  )
}
