'use server'

import { redirect } from 'next/navigation'
import { checkDemoCredentials, demoCredentials } from '@/lib/demo-user'
import { createSession, deleteSession } from '@/lib/session'

/**
 * The single sign-in for both demo portals. Credentials come from the
 * environment (DEMO_EMAIL / DEMO_PASSWORD) — no database involved. A `next`
 * field carries the page the visitor was headed to, so signing in returns them
 * there.
 */
export async function login(prevState: { error: string } | null, formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const next = (formData.get('next') as string | null) ?? ''

  if (!email || !password) {
    return { error: 'Email and password are required' }
  }

  if (!checkDemoCredentials(email, password)) {
    return { error: 'Invalid email or password' }
  }

  await createSession('demo', demoCredentials().email)

  // Only ever follow same-origin, rooted paths (open-redirect protection).
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/'
  redirect(safeNext)
}

export async function logout() {
  await deleteSession()
  redirect('/')
}
