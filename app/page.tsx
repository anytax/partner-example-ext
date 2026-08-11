import Image from 'next/image'
import Link from 'next/link'

const primaryButton =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-dark px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/50 focus-visible:ring-offset-2'

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-sm text-text-secondary">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mt-0.5 h-4 w-4 shrink-0 text-brand-dark"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
      <span>{children}</span>
    </li>
  )
}

/**
 * Public landing page. Renders for everyone — the middleware skips the exact
 * path '/' so neither an active session nor the lack of one redirects it.
 */
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background p-4 lg:p-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl flex-col space-y-6">
        {/* Hero */}
        <header className="flex flex-col items-center pt-8 text-center sm:pt-12">
          <Image
            src="/anytax_logo_with_name_brand.png"
            alt="AnyTax"
            width={280}
            height={59}
            priority
            className="h-12 w-auto sm:h-14"
          />
          <h1 className="mt-6 text-2xl font-semibold text-text-primary sm:text-3xl">
            AnyTax Partner Integration Examples
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-text-secondary">
            Two working reference apps built against the AnyTax Partner API. Pick the
            integration style your product needs and walk through the full flow — from
            partner authentication to a submitted tax return.
          </p>

          {/* Test-mode notice */}
          <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 shrink-0"
            >
              <path d="M10 2v6.5L4.7 17.6A2 2 0 0 0 6.4 21h11.2a2 2 0 0 0 1.7-3.4L14 8.5V2" />
              <path d="M8.5 2h7" />
              <path d="M7 15h10" />
            </svg>
            Test environment — everything here runs against test data and demo partner
            accounts.
          </div>
        </header>

        {/* The two integration styles */}
        <main className="grid grid-cols-1 gap-6 pt-2 sm:grid-cols-2">
          {/* API-only */}
          <section className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-primary text-brand-dark">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <path d="m8 6-6 6 6 6" />
                  <path d="m16 6 6 6-6 6" />
                </svg>
              </span>
              <div>
                <h2 className="text-lg font-semibold text-text-primary">API-only client</h2>
                <p className="text-xs text-text-tertiary">&ldquo;FinanceApp&rdquo; demo</p>
              </div>
            </div>

            <p className="text-sm text-text-secondary">
              The partner keeps their own UI end to end. FinanceApp calls the AnyTax
              Partner API directly for questions, answers, calculation and submission —
              the user never leaves the partner&apos;s product.
            </p>

            <ul className="flex flex-col gap-2">
              <Bullet>Server-side partner authentication and per-user API tokens</Bullet>
              <Bullet>Question flow rendered natively: fetch, answer, skip, jump back</Bullet>
              <Bullet>Live refund calculation refreshed after every answer</Bullet>
              <Bullet>Identity verification and final filing confirmation</Bullet>
            </ul>

            <div className="mt-auto flex flex-col gap-3 pt-2">
              <Link href="/dashboard" className={primaryButton}>
                Open the API-only demo
              </Link>
              <p className="rounded-lg border border-gray-100 bg-surface-tertiary px-3 py-2 text-xs text-text-secondary">
                Full guide: <code className="font-medium">docs/API_INTEGRATION.md</code>. Demo credentials come from{' '}
                <code className="font-medium">.env</code> — defaults{' '}
                <code className="font-medium">demo.user@example.com</code> /{' '}
                <code className="font-medium">password123</code>
              </p>
            </div>
          </section>

          {/* White-label */}
          <section className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-primary text-brand-dark">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M3 9h18" />
                  <path d="M9 21V9" />
                </svg>
              </span>
              <div>
                <h2 className="text-lg font-semibold text-text-primary">
                  White-label integration
                </h2>
                <p className="text-xs text-text-tertiary">&ldquo;PartnerPortal&rdquo; demo</p>
              </div>
            </div>

            <p className="text-sm text-text-secondary">
              The partner authenticates the user server-side, opens and pre-fills a tax
              return, then hands the browser to the partner-branded AnyTax web app via a
              single-use SSO code.
            </p>

            <ul className="flex flex-col gap-2">
              <Bullet>Server-side user provisioning and sign-in against the Partner API</Bullet>
              <Bullet>Opens or reopens the year&apos;s return and pre-fills known profile data</Bullet>
              <Bullet>Single-use SSO code hands off into the partner-branded AnyTax app</Bullet>
              <Bullet>Filing status read back over the API once the user returns</Bullet>
            </ul>

            <div className="mt-auto flex flex-col gap-3 pt-2">
              <Link href="/wl/dashboard" className={primaryButton}>
                Open the white-label demo
              </Link>
              <p className="rounded-lg border border-gray-100 bg-surface-tertiary px-3 py-2 text-xs text-text-secondary">
                One sign-in covers both demos — the flow acts as any email you choose after signing in.
                Full walkthrough: <code className="font-medium">docs/WHITE_LABEL_INTEGRATION.md</code>
              </p>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="mt-auto pb-4 pt-8 text-center text-xs text-text-tertiary">
          Reference implementation only — not a production application.
        </footer>
      </div>
    </div>
  )
}
