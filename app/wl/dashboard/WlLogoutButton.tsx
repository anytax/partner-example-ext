'use client'

import { useTransition } from 'react'
import { logout } from '@/app/actions/auth'

export function WlLogoutButton() {
  const [isPending, startTransition] = useTransition()

  return (
    <button
      onClick={() => startTransition(() => logout())}
      disabled={isPending}
      className="text-sm text-text-secondary transition-colors hover:text-text-primary disabled:opacity-50"
    >
      {isPending ? 'Signing out…' : 'Sign out'}
    </button>
  )
}
