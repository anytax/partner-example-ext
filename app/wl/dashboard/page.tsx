import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { demoCredentials, getDemoProfile, getPrefillGroupOverrides, getTestEmail } from '@/lib/demo-user'
import { changeTestEmail, getWlOverview } from '@/app/actions/whitelabel'
import {
  PREFILL_GROUP_CATALOG,
  defaultGroupValues,
  type PrefillGroupName,
} from '@/lib/prefill-demo'
import { PrefillGroupForm, type SerializedField } from './PrefillGroupForm'
import { AppBrand } from '@/app/components/AppBrand'
import { ProfileForm } from './ProfileForm'
import { StartFilingButton } from './StartFilingButton'
import { TestEmailForm } from '@/app/components/TestEmailForm'
import { WlLogoutButton } from './WlLogoutButton'

/** A filing counts as done once it has left the user's hands. */
const DONE_STATUSES = ['submitted', 'processed']

/**
 * The partner's own "admin area". Everything here is the partner's product;
 * AnyTax appears only as the handoff.
 *
 * The tax-filing block is gated behind an explicit "email to test with" step:
 * that email is the identity every AnyTax call acts as, and confirming it first
 * keeps the register fallback from silently creating users nobody asked for.
 */
export default async function WlDashboardPage() {
  const session = await getSession()
  if (!session) redirect('/login?next=/wl/dashboard')

  const testEmail = await getTestEmail()
  const profile = await getDemoProfile()
  const overrides = await getPrefillGroupOverrides()
  const { scenarios, error } = testEmail
    ? await getWlOverview()
    : { scenarios: [], error: null }

  function serializeGroup(group: PrefillGroupName): SerializedField[] {
    const effective = overrides[group] ?? defaultGroupValues(group)
    return PREFILL_GROUP_CATALOG[group].map((field) => {
      const value = effective[field.key]
      return {
        key: field.key,
        type: field.type,
        enumValues: field.enumValues ? [...field.enumValues] : undefined,
        note: field.note,
        selected: field.type === 'enum-multi' && Array.isArray(value) ? value.map(String) : undefined,
        value:
          value === undefined || field.type === 'enum-multi'
            ? ''
            : field.type === 'json'
              ? JSON.stringify(value)
              : String(value),
      }
    })
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <AppBrand app="PartnerPortal" />
          <div className="flex shrink-0 items-center gap-4">
            <span className="hidden text-sm text-text-secondary sm:block">{session.email}</span>
            <WlLogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-4 pt-24 lg:p-8 lg:pt-28">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">
            Welcome back, {profile.firstName}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            White-label demo — this page belongs to the partner, not to AnyTax.
          </p>
        </div>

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

              {error && (
                <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">
                  Could not load your returns: {error}
                </p>
              )}

              {!error && scenarios.length === 0 && (
                <p className="mt-3 rounded-md bg-white px-4 py-2 text-sm text-text-secondary">
                  No tax years are open for filing right now.
                </p>
              )}

              {!error && scenarios.length > 0 && (
                <>
                  <p className="mt-3 text-sm text-brand-dark/80">
                    Pick a tax year. We&apos;ll sign you in with our tax partner, open or reopen
                    that year&apos;s return and pre-fill what we already know about you.
                  </p>

                  <div className="mt-4 space-y-3">
                    {scenarios.map((scenario) => {
                      const filing = scenario.filings?.find((f) => f.status !== 'deleted')
                      return (
                        <div
                          key={scenario.uuid}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-5 py-4 shadow-sm"
                        >
                          <div>
                            <p className="text-sm font-medium text-text-primary">
                              Tax year {scenario.year}
                              {scenario.formType === 'EUER' && ' · EÜR only'}
                              {filing && (
                                <span
                                  className={`ml-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                                    DONE_STATUSES.includes(filing.status)
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {filing.status}
                                  {typeof filing.progress === 'number'
                                    ? ` · ${filing.progress}%`
                                    : ''}
                                </span>
                              )}
                            </p>
                            <p className="font-mono text-xs text-text-tertiary">
                              {filing ? filing.uuid : 'no return yet'}
                              {scenario.status !== 'active' && ' · closed for new filings'}
                            </p>
                          </div>
                          {(filing || scenario.status === 'active') && (
                            <StartFilingButton
                              year={scenario.year}
                              scenarioUUID={scenario.uuid}
                              filingUUID={filing?.uuid}
                              variant={filing ? 'secondary' : 'primary'}
                            />
                          )}
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </>
          )}
        </div>

        <div>
          <h2 className="mb-4 text-base font-semibold text-text-primary">
            What we&apos;ll pre-fill for you
          </h2>

          <ProfileForm user={profile} />

          <p className="mt-3 text-xs text-text-tertiary">
            Edit any value, save it, then start the handoff — it is sent to the prefill endpoint and
            appears in the return marked &quot;pre-filled&quot; until you confirm it there. Leave a
            field empty to omit it entirely. Defaults come from the environment; edits are stored in
            a cookie.
          </p>

          <div className="mt-4 space-y-4">
            <PrefillGroupForm
              group="crypto"
              title="Crypto demo figures"
              caption="Synthetic crypto-report values. Every field is editable; an empty field is omitted from the payload. Margin/derivatives fields are sent on 2024 returns only."
              fields={serializeGroup('crypto')}
            />
            <PrefillGroupForm
              group="eur"
              title="EÜR demo figures"
              caption="Synthetic bookkeeping for the Anlage EÜR — in a real integration these come from your accounting records. Every field is editable; an empty field is omitted from the payload. Applied on income-tax returns that include an EÜR."
              fields={serializeGroup('eur')}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
