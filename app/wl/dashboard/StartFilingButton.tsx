'use client'

import { useState, useTransition } from 'react'
import { startWhiteLabelFiling } from '@/app/actions/whitelabel'

/**
 * Hands the user off to AnyTax for one tax year. With `filingUUID` it continues
 * that return; with only `scenarioUUID` it reuses the year's return or opens one.
 */
export function StartFilingButton({
  year,
  scenarioUUID,
  filingUUID,
  variant = 'primary',
}: {
  year: number
  scenarioUUID: string
  filingUUID?: string
  variant?: 'primary' | 'secondary'
}) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleClick() {
    setError(null)
    startTransition(async () => {
      // On success this never returns — the action redirects to the AnyTax host.
      const result = await startWhiteLabelFiling({ scenarioUUID, filingUUID })
      if (result?.error) setError(result.error)
    })
  }

  const label = filingUUID ? `Continue ${year} return` : `Start ${year} return`
  const styles =
    variant === 'primary'
      ? 'bg-brand-dark text-white hover:bg-brand-dark/90'
      : 'bg-brand-primary-soft text-text-primary hover:bg-brand-primary-soft/90'

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={isPending}
        className={`inline-flex h-10 items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${styles}`}
      >
        {isPending ? 'Preparing…' : label}
      </button>
      {isPending && (
        <p className="mt-2 text-sm text-brand-dark">Signing you in and pre-filling your data…</p>
      )}
      {error && <p className="mt-2 text-sm text-error">{error}</p>}
    </div>
  )
}
