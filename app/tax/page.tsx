'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { TestModeBadge } from '@/app/components/TestModeBadge'

interface Filing {
  uuid: string
  status: string
}

interface Scenario {
  uuid: string
  year: number
  formType: 'ESt' | 'EUER'
  status: 'active' | 'review' | 'inactive'
  deadline: string | null
  filings: Filing[]
}

const STATUS_LABEL: Record<string, string> = {
  active: 'Active',
  review: 'Under review',
  inactive: 'Closed',
}

const STATUS_CLASS: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700',
  review: 'bg-amber-50 text-amber-700',
  inactive: 'bg-gray-100 text-text-secondary',
}

const FORM_TYPE_LABEL: Record<string, string> = {
  ESt: 'Income tax return',
  EUER: 'EÜR only',
}

const FILING_STATUS_LABEL: Record<string, string> = {
  inProgress: 'In progress',
  prepared: 'Prepared',
  identityVerified: 'Identity verified',
  inReview: 'In review',
  submitted: 'Submitted',
  processed: 'Processed',
}

const primaryButton =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-dark px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/50 focus-visible:ring-offset-2'

export default function TaxPage() {
  const [scenarios, setScenarios] = useState<Scenario[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  function loadScenarios() {
    fetch('/api/anytax/scenarios')
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error)
        else setScenarios(data)
      })
      .catch(() => setError('Failed to load scenarios'))
  }

  useEffect(() => { loadScenarios() }, [])

  async function handleDelete(filingUUID: string) {
    if (!confirm('Delete this filing? This cannot be undone.')) return
    setDeleting(filingUUID)
    try {
      const res = await fetch(`/api/anytax/filing/${filingUUID}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? `Failed to delete filing (${res.status})`)
      } else {
        loadScenarios()
      }
    } catch {
      setError('Failed to delete filing')
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" className="hidden shrink-0 sm:block" aria-label="AnyTax integration examples home">
              <Image
                src="/anytax_logo_with_name_brand.png"
                alt="AnyTax"
                width={186}
                height={36}
                className="h-9 w-auto"
              />
            </Link>
            <span aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-gray-200 sm:block" />
            <Link
              href="/dashboard"
              className="shrink-0 text-sm text-text-secondary transition-colors hover:text-text-primary"
            >
              ← Dashboard
            </Link>
            <span className="text-text-tertiary">/</span>
            <span className="truncate text-sm font-medium text-text-primary">
              File taxes with AnyTax
            </span>
          </div>
          <TestModeBadge />
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-4 pt-24 lg:p-8 lg:pt-28">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Choose a tax year</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Select the year you want to file for. You can continue an existing filing or start a new one.
          </p>
        </div>

        <div>
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {!scenarios && !error && (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-xl bg-gray-200" />
              ))}
            </div>
          )}

          {scenarios && scenarios.length === 0 && (
            <p className="text-sm text-text-secondary">No tax scenarios available right now.</p>
          )}

          {scenarios && scenarios.length > 0 && (
            <div className="space-y-3">
              {scenarios.map((scenario) => {
                const existingFiling = scenario.filings[0] ?? null
                const isOpen = scenario.status === 'active'

                return (
                  <div
                    key={scenario.uuid}
                    className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-6 py-5 shadow-sm"
                  >
                    <div className="flex items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-semibold tabular-nums text-text-primary">
                            {scenario.year}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${STATUS_CLASS[scenario.status] ?? STATUS_CLASS.inactive}`}
                          >
                            {STATUS_LABEL[scenario.status] ?? scenario.status}
                          </span>
                          <span className="text-xs text-text-tertiary">
                            {FORM_TYPE_LABEL[scenario.formType] ?? scenario.formType}
                          </span>
                        </div>
                        {scenario.deadline && (
                          <p className="mt-0.5 text-xs text-text-tertiary">
                            Deadline:{' '}
                            {new Date(scenario.deadline).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}
                          </p>
                        )}
                        {existingFiling && (
                          <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-brand-primary-soft px-3 py-1 text-xs font-medium text-text-primary">
                            Filing: {FILING_STATUS_LABEL[existingFiling.status] ?? existingFiling.status}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {existingFiling ? (
                        <>
                          <Link href={`/tax/${existingFiling.uuid}`} className={primaryButton}>
                            Continue
                          </Link>
                          <button
                            onClick={() => handleDelete(existingFiling.uuid)}
                            disabled={deleting === existingFiling.uuid}
                            className="inline-flex h-10 items-center justify-center rounded-md border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deleting === existingFiling.uuid ? 'Deleting…' : 'Delete'}
                          </button>
                        </>
                      ) : isOpen ? (
                        <Link href={`/tax/new?scenario=${scenario.uuid}`} className={primaryButton}>
                          Start filing
                        </Link>
                      ) : (
                        <span className="text-sm text-text-tertiary">Unavailable</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
