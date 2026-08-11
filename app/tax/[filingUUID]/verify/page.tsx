'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { FilingClient, AnytaxError, getIdentityVerificationLink, getIdentityVerificationStatus } from '@/lib/anytax/client'
import type { IdentityVerificationStatus } from '@/lib/anytax/types'
import { TestModeBadge } from '@/app/components/TestModeBadge'

const primaryButton =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-dark px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-brand-dark/10 disabled:text-brand-dark/50'

export default function VerifyPage() {
  const { filingUUID } = useParams<{ filingUUID: string }>()
  const client = new FilingClient(filingUUID)

  const [idStatus, setIdStatus] = useState<IdentityVerificationStatus | null>(null)
  const [verifyLink, setVerifyLink] = useState<string | null>(null)
  const [loadingLink, setLoadingLink] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getIdentityVerificationStatus().then(setIdStatus).catch(() => null)
  }, [])

  async function handleGetLink() {
    setLoadingLink(true)
    setError(null)
    const newTab = window.open('', '_blank')
    try {
      const link = await getIdentityVerificationLink()
      setVerifyLink(link)
      if (newTab) newTab.location.href = link
      else window.open(link, '_blank')
    } catch (err) {
      newTab?.close()
      setError(err instanceof AnytaxError ? err.message : 'Failed to get verification link.')
    } finally {
      setLoadingLink(false)
    }
  }

  async function handleConfirm() {
    setConfirming(true)
    setError(null)
    try {
      await client.confirmFiling()
      setConfirmed(true)
    } catch (err) {
      setError(err instanceof AnytaxError ? err.message : 'Failed to confirm filing.')
    } finally {
      setConfirming(false)
    }
  }

  if (confirmed) {
    return (
      <div className="min-h-screen bg-background p-4 lg:p-8">
        <div className="mx-auto max-w-lg pt-16 text-center">
          <div className="rounded-2xl bg-brand-primary p-8">
            <p className="text-lg font-semibold text-brand-dark">Filing confirmed!</p>
            <p className="mt-1 text-sm text-brand-dark/80">Your filing is now in review.</p>
            <Link href="/tax" className={`mt-4 ${primaryButton}`}>
              Back to scenarios
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-4 lg:p-8">
      <div className="mx-auto max-w-lg space-y-6 pt-10">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={`/tax/${filingUUID}`}
            className="text-sm text-text-secondary transition-colors hover:text-text-primary"
          >
            ← Back to questions
          </Link>
          <TestModeBadge />
        </div>

        <h1 className="text-2xl font-semibold text-text-primary">Identity verification</h1>

        {/* Step 1 */}
        <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-text-primary">Step 1 — Verify your identity</p>
          {idStatus === 'verified' ? (
            <p className="text-sm text-emerald-600">✓ Identity already verified</p>
          ) : (
            <>
              <p className="text-sm text-text-secondary">
                Open the verification link and complete the process in the new tab.
              </p>
              <div className="flex items-center gap-3">
                <button onClick={handleGetLink} disabled={loadingLink} className={primaryButton}>
                  {loadingLink ? 'Opening…' : verifyLink ? 'Reopen verification' : 'Open verification'}
                </button>
                {verifyLink && <span className="text-xs text-emerald-600">Link opened</span>}
              </div>
            </>
          )}
        </div>

        {/* Step 2 */}
        <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-text-primary">Step 2 — Confirm your filing</p>
          <p className="text-sm text-text-secondary">
            Once verification is complete, confirm your filing to send it for review.
          </p>
          <button onClick={handleConfirm} disabled={confirming} className={`self-start ${primaryButton}`}>
            {confirming ? 'Confirming…' : 'Confirm filing'}
          </button>
        </div>

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
