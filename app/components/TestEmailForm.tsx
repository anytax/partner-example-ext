'use client'

import { useActionState } from 'react'
import { confirmTestEmail } from '@/app/actions/whitelabel'

/**
 * Asks which email the AnyTax flow should act as. Everything downstream —
 * partner login, filings, prefill, SSO — happens for this identity, so it must
 * match the account the tester wants to land in on the AnyTax side.
 */
export function TestEmailForm({ defaultEmail }: { defaultEmail: string }) {
  const [state, action, pending] = useActionState(confirmTestEmail, null)

  return (
    <form action={action} className="mt-4 max-w-xl">
      {state?.error && (
        <p className="mb-3 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">
          {state.error}
        </p>
      )}

      <label htmlFor="wl-test-email" className="text-sm font-medium text-brand-dark">
        Email to test with
      </label>
      <div className="mt-1 flex flex-col gap-2 sm:flex-row">
        <input
          id="wl-test-email"
          name="email"
          type="email"
          required
          defaultValue={defaultEmail}
          placeholder="you@example.com"
          className="block h-12 w-full rounded-lg border border-gray-200 bg-white px-4 text-sm text-gray-900 placeholder:text-gray-400 transition-colors focus:border-brand-dark focus:outline-none focus-visible:ring-1 focus-visible:ring-brand-dark"
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-brand-dark px-5 text-sm font-medium text-white hover:bg-brand-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-brand-dark/10 disabled:text-brand-dark/50"
        >
          {pending ? 'Confirming…' : 'Confirm'}
        </button>
      </div>
      <p className="mt-2 text-xs text-brand-dark/70">
        The whole flow — sign-in, filings, prefill, SSO — acts as this user on the AnyTax side.
        Use an email that matches the account you want to end up in. An unknown email is
        registered as a fresh user automatically.
      </p>
    </form>
  )
}
