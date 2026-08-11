'use server'

import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getDemoProfile, getTestEmail } from '@/lib/demo-user'
import { setAnytaxToken } from '@/lib/anytax-session'

const API_URL = process.env.ANYTAX_API_URL!
const PARTNER_SLUG = process.env.ANYTAX_PARTNER_SLUG!
const PARTNER_SECRET = process.env.ANYTAX_PARTNER_SECRET!

export interface ConnectError {
  error: string
}

export async function connectAnyTax(): Promise<ConnectError> {
  const session = await getSession()
  if (!session) return { error: 'Not authenticated' }

  const email = await getTestEmail()
  if (!email) return { error: 'Confirm the email under test first' }

  const profile = await getDemoProfile()
  const firstName = profile.firstName
  const surname = profile.lastName

  // Try login first
  const loginRes = await fetch(`${API_URL}/api/v1/partner/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      slug: PARTNER_SLUG,
      clientSecret: PARTNER_SECRET,
      email,
    }),
  })

  if (loginRes.ok) {
    const data = await loginRes.json()
    await setAnytaxToken(data.data.accessToken)
    redirect('/tax')
  }

  // User not found — register
  if (loginRes.status === 404) {
    const registerRes = await fetch(`${API_URL}/api/v1/partner/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug: PARTNER_SLUG,
        clientSecret: PARTNER_SECRET,
        email,
        name: firstName,
        surname,
      }),
    })

    if (registerRes.ok) {
      const data = await registerRes.json()
      await setAnytaxToken(data.data.accessToken)
      redirect('/tax')
    }

    const body = await registerRes.json().catch(() => ({}))
    return { error: body.message ?? `Registration failed (${registerRes.status})` }
  }

  const body = await loginRes.json().catch(() => ({}))
  return { error: body.message ?? `Login failed (${loginRes.status})` }
}
