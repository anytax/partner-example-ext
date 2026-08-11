import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { demoCredentials, getDemoProfile, getTestEmail } from '@/lib/demo-user'
import { changeTestEmail } from '@/app/actions/whitelabel'
import { TestEmailForm } from '@/app/components/TestEmailForm'
import { AppBrand } from '@/app/components/AppBrand'
import { LogoutButton } from './LogoutButton'
import { AnyTaxButton } from './AnyTaxButton'

export default async function DashboardPage() {
  const session = await getSession()
  if (!session) redirect('/login')

  const user = await getDemoProfile()
  const testEmail = await getTestEmail()

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <AppBrand app="FinanceApp" />
          <div className="flex shrink-0 items-center gap-4">
            <span className="hidden text-sm text-text-secondary sm:block">
              {user.firstName} {user.lastName}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto max-w-6xl space-y-6 p-4 pt-24 lg:p-8 lg:pt-28">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">
            Welcome back, {user.firstName}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Here&apos;s your workspace overview.
          </p>
        </div>

        {/* Mock summary cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: 'Account balance', value: '$24,830.00' },
            { label: 'Pending transactions', value: '3' },
            { label: 'Tax year', value: '2025' },
          ].map((card) => (
            <div
              key={card.label}
              className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-text-secondary">{card.label}</p>
              <p className="text-2xl font-semibold tabular-nums text-text-primary">
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {/* AnyTax entry point */}
        <div className="rounded-2xl bg-brand-primary p-6">
          <h2 className="text-base font-semibold text-brand-dark">Tax filing</h2>

          {!testEmail && (
            <>
              <p className="mt-1 text-sm text-brand-dark/80">
                First, choose which user this session should act as on the AnyTax side.
              </p>
              <TestEmailForm defaultEmail={demoCredentials().email} />
            </>
          )}

          {testEmail && (
            <>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-brand-dark">
                  Testing as {testEmail}
                </span>
                <form action={changeTestEmail}>
                  <button
                    type="submit"
                    className="text-xs font-medium text-brand-dark/70 underline-offset-2 transition-colors hover:text-brand-dark hover:underline"
                  >
                    Change
                  </button>
                </form>
              </div>
              <p className="mt-3 text-sm text-brand-dark/80">
                File your taxes quickly and accurately with AnyTax — directly from your
                FinanceApp account.
              </p>
              <AnyTaxButton />
            </>
          )}
        </div>

        {/* Recent transactions placeholder */}
        <div>
          <h2 className="mb-4 text-base font-semibold text-text-primary">
            Recent transactions
          </h2>
          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-sm">
            {[
              { desc: 'Netflix subscription', date: 'Apr 15', amount: '-$17.99' },
              { desc: 'Salary deposit', date: 'Apr 14', amount: '+$4,200.00' },
              { desc: 'Whole Foods Market', date: 'Apr 12', amount: '-$84.32' },
              { desc: 'AWS invoice', date: 'Apr 10', amount: '-$52.00' },
            ].map((tx) => (
              <div key={tx.desc} className="flex items-center justify-between px-6 py-4">
                <div>
                  <p className="text-sm font-medium text-text-primary">{tx.desc}</p>
                  <p className="text-xs text-text-tertiary">{tx.date}</p>
                </div>
                <span
                  className={`text-sm font-medium tabular-nums ${
                    tx.amount.startsWith('+') ? 'text-emerald-600' : 'text-text-secondary'
                  }`}
                >
                  {tx.amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
