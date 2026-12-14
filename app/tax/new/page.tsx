import { redirect } from 'next/navigation'
import { getAnytaxToken } from '@/lib/anytax-session'
import { getSession } from '@/lib/session'
import { getDemoProfile, getPrefillGroupOverrides } from '@/lib/demo-user'
import { buildDemoPrefillPayload } from '@/lib/prefill-demo'

const API_URL = process.env.ANYTAX_API_URL!

export default async function NewFilingPage({
  searchParams,
}: {
  searchParams: Promise<{ scenario?: string }>
}) {
  const { scenario } = await searchParams
  if (!scenario) redirect('/tax')

  const [token, session] = await Promise.all([getAnytaxToken(), getSession()])
  if (!token) redirect('/dashboard')

  const user = session ? await getDemoProfile() : null

  const res = await fetch(`${API_URL}/api/v1/filing`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ scenarioUUID: scenario }),
    cache: 'no-store',
  })

  if (!res.ok) redirect('/tax')

  const data = await res.json()
  const filingUUID = data.data.uuid

  if (user) {
    // Send every prefill group the API accepts, shaped for the new filing's tax year.
    const year = typeof data.data.year === 'number' ? data.data.year : undefined
    await fetch(`${API_URL}/api/v1/answer/${filingUUID}/prefill`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(process.env.ANYTAX_PARTNER_SLUG
          ? { 'X-Partner-Slug': process.env.ANYTAX_PARTNER_SLUG }
          : {}),
      },
      body: JSON.stringify(buildDemoPrefillPayload(user, year, await getPrefillGroupOverrides())),
      cache: 'no-store',
    }).catch(() => {})
  }

  redirect(`/tax/${filingUUID}`)
}
