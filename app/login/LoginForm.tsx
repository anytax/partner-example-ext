'use client'

import { useActionState } from 'react'
import { login } from '@/app/actions/auth'

const inputClass =
  'block h-12 w-full rounded-lg border border-gray-200 bg-gray-50 px-4 text-sm text-gray-900 placeholder:text-gray-400 transition-colors focus:border-brand-dark focus:outline-none focus-visible:ring-1 focus-visible:ring-brand-dark'

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, null)

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ''} />
      {state?.error && (
        <p className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-600">{state.error}</p>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium text-text-primary">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className={inputClass}
          placeholder="you@example.com"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-medium text-text-primary">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={inputClass}
          placeholder="••••••••"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-2 h-12 w-full rounded-xl bg-brand-primary text-sm font-medium text-brand-dark transition-colors hover:bg-brand-primary/90 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
      >
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
