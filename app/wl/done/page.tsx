import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { getWlOverview } from '@/app/actions/whitelabel'
import { AppBrand } from '@/app/components/AppBrand'

/** A filing counts as done once it has left the user's hands. */
const DONE_STATUSES = ['submitted', 'processed']

/**
 * "You're back from AnyTax" landing page — the page to set as your return URL
 * in the AnyTax partner dashboard.
 *
 * With a return URL set, the white-label app shows a "Back to {partner}" button
 * that ends the AnyTax session and redirects here with `userId`, `filingUUID`
 * and `status` appended. Those parameters travel through the browser, so they
 * only point at a return: the state shown is read back over the partner API.
 */
export default async function WlDonePage({
  searchParams,
}: {
  searchParams: Promise<{ filingUUID?: string }>
}) {
  const { filingUUID: returnedFrom } = await searchParams

  const session = await getSession()
  if (!session) redirect('/login?next=/wl/done')

  const { scenarios, error } = await getWlOverview()
  // Flatten the returns out of their scenarios, newest year first.
  const filings = scenarios.flatMap((scenario) =>
    (scenario.filings ?? [])
      .filter((filing) => filing.status !== 'deleted')
      .map((filing) => ({ ...filing, year: scenario.year })),
  )

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <AppBrand app="PartnerPortal" />
          <Link
            href="/wl/dashboard"
            className="shrink-0 text-sm text-text-secondary transition-colors hover:text-text-primary"
          >
            Back to dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 p-4 pt-24 lg:p-8 lg:pt-28">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Welcome back</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Here is the current state of your tax returns, read back from the partner API.
          </p>
        </div>

        {error && (
          <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {!error && filings.length === 0 && (
          <p className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-text-secondary shadow-sm">
            No returns yet.
          </p>
        )}

        {filings.length > 0 && (
          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-sm">
            {filings.map((filing) => (
              <div key={filing.uuid} className="flex items-center justify-between px-6 py-4">
                <div>
                  <p className="text-sm font-medium text-text-primary">
                    Tax year {filing.year}
                    {filing.uuid === returnedFrom && (
                      <span className="ml-3 inline-flex items-center rounded-full bg-brand-primary-soft px-3 py-1 text-xs font-medium text-text-primary">
                        You just came back from this return
                      </span>
                    )}
                  </p>
                  <p className="font-mono text-xs text-text-tertiary">{filing.uuid}</p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                    DONE_STATUSES.includes(filing.status)
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {filing.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
