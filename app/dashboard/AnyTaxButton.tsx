'use client'

import { useTransition, useState } from 'react'
import { connectAnyTax } from '@/app/actions/anytax'

export function AnyTaxButton() {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleClick() {
    startTransition(async () => {
      const result = await connectAnyTax()
      if (result?.error) setError(result.error)
    })
  }

  return (
    <>
      <button
        onClick={handleClick}
        disabled={isPending}
        className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-dark px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-brand-dark/10 disabled:text-brand-dark/50"
      >
        {isPending ? 'Connecting…' : 'File your taxes with AnyTax'}
      </button>
      {error && <p className="mt-2 text-sm text-error">{error}</p>}
    </>
  )
}
