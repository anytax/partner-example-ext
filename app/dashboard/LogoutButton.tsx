'use client'

import { logout } from '@/app/actions/auth'

export function LogoutButton() {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="text-sm text-text-secondary transition-colors hover:text-text-primary"
      >
        Sign out
      </button>
    </form>
  )
}
