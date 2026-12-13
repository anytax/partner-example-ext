'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import {
  clearTestEmail,
  getDemoProfile,
  getPrefillGroupOverrides,
  getTestEmail,
  saveDemoProfile,
  savePrefillGroupOverrides,
  setTestEmail,
  type DemoProfile,
  type PrefillOverrides,
} from '@/lib/demo-user'
import {
  PREFILL_GROUP_CATALOG,
  buildDemoPrefillPayload,
  type PrefillGroupName,
  type PrefillGroupValues,
} from '@/lib/prefill-demo'
import {
  WhiteLabelError,
  buildFilingReturnPath,
  buildSsoRedirectUrl,
  defaultTaxYear,
  findOrCreateFiling,
  listScenarios,
  loginOrRegisterUser,
  mintSsoCode,
  pickScenario,
  prefillFiling,
  type Scenario,
} from '@/lib/whitelabel/anytax'

export interface ActionError {
  error: string
}

// ─── The email under test ────────────────────────────────────────────────────

/**
 * Confirm which email the AnyTax flow should act as. This is the identity sent
 * to the Partner API — it must match the account you intend to use on the
 * AnyTax side, otherwise the register fallback creates a fresh, empty user.
 */
export async function confirmTestEmail(
  _prevState: ActionError | null | undefined,
  formData: FormData,
): Promise<ActionError | undefined> {
  const session = await getSession()
  if (!session) redirect('/login')

  const email = ((formData.get('email') as string) ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Enter a valid email address' }
  }

  await setTestEmail(email)
  revalidatePath('/wl/dashboard')
  revalidatePath('/dashboard')
}

export async function changeTestEmail() {
  await clearTestEmail()
  revalidatePath('/wl/dashboard')
  revalidatePath('/dashboard')
}

// ─── Profile ────────────────────────────────────────────────────────────────

export interface ProfileState {
  error?: string
  saved?: boolean
}

/**
 * Edit the data the partner "already holds" about the user — this is exactly
 * what gets sent to the prefill endpoint. Defaults come from the environment;
 * edits live in a cookie, so clearing browser data returns to the defaults.
 * Empty fields are omitted from the prefill payload entirely.
 */
export async function updateWlProfile(
  _prevState: ProfileState | null | undefined,
  formData: FormData,
): Promise<ProfileState> {
  const session = await getSession()
  if (!session) return { error: 'Not signed in' }

  const text = (name: string) => (formData.get(name) as string | null)?.trim() || ''
  const firstName = text('firstName')
  const lastName = text('lastName')
  if (!firstName || !lastName) return { error: 'First and last name are required' }

  const taxIdRaw = text('taxId')
  if (taxIdRaw && !/^\d{11}$/.test(taxIdRaw)) {
    return { error: 'Tax ID must be exactly 11 digits' }
  }

  const dateOfBirth = text('dateOfBirth')
  if (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
    return { error: 'Date of birth must be YYYY-MM-DD' }
  }

  const address = {
    street: text('street'),
    houseNumber: text('houseNumber'),
    zipCode: text('zipCode'),
    city: text('city'),
    state: text('state'),
    country: text('country'),
  }
  // The API requires the address fields together, so keep it all-or-nothing.
  const addressValues = Object.values(address).filter(Boolean)
  if (addressValues.length && addressValues.length < 6) {
    return { error: 'Fill in every address field, or leave them all empty' }
  }

  const profile: DemoProfile = { firstName, lastName }
  if (dateOfBirth) profile.dateOfBirth = dateOfBirth
  if (taxIdRaw) profile.taxId = Number(taxIdRaw)
  if (text('iban')) profile.iban = text('iban')
  if (addressValues.length === 6) profile.address = address

  await saveDemoProfile(profile)
  revalidatePath('/wl/dashboard')
  return { saved: true }
}

/**
 * Save an edited demo-figure group (EÜR / crypto). Values are
 * validated against the field catalog; empty fields are omitted from the
 * payload entirely. Edits live in a cookie, like the profile.
 */
export async function updatePrefillGroup(
  _prevState: ProfileState | null | undefined,
  formData: FormData,
): Promise<ProfileState> {
  const session = await getSession()
  if (!session) return { error: 'Not signed in' }

  const group = formData.get('group') as PrefillGroupName
  const catalog = PREFILL_GROUP_CATALOG[group]
  if (!catalog) return { error: 'Unknown field group' }

  const values: PrefillGroupValues = {}
  for (const field of catalog) {
    if (field.type === 'enum-multi') {
      const picked = formData
        .getAll(field.key)
        .map(String)
        .filter((v) => field.enumValues?.includes(v))
      if (picked.length) values[field.key] = picked
      continue
    }

    const raw = ((formData.get(field.key) as string | null) ?? '').trim()
    if (!raw) continue

    switch (field.type) {
      case 'string':
        values[field.key] = raw
        break
      case 'integer':
        if (!/^\d+$/.test(raw)) return { error: `${field.key} must be a whole number` }
        values[field.key] = Number(raw)
        break
      case 'boolean':
        if (raw !== 'true' && raw !== 'false') return { error: `${field.key} must be true or false` }
        values[field.key] = raw === 'true'
        break
      case 'json':
        try {
          const parsed = JSON.parse(raw)
          if (typeof parsed !== 'object' || parsed === null) throw new Error('not an object')
          values[field.key] = parsed
        } catch {
          return { error: `${field.key} must be a JSON object or array` }
        }
        break
    }
  }

  // Rebuilt from the catalog so a group the API no longer has does not linger in the cookie.
  const saved = await getPrefillGroupOverrides()
  const overrides: PrefillOverrides = {}
  for (const name of Object.keys(PREFILL_GROUP_CATALOG) as PrefillGroupName[]) {
    if (saved[name]) overrides[name] = saved[name]
  }
  await savePrefillGroupOverrides({ ...overrides, [group]: values })
  revalidatePath('/wl/dashboard')
  return { saved: true }
}

// ─── Overview & handoff ─────────────────────────────────────────────────────

export interface WlOverview {
  scenarios: Scenario[]
  error: string | null
}

/**
 * Which returns the email under test already has. Authenticating as the partner
 * also provisions the user on first contact, which is why this only runs after
 * the email has been explicitly confirmed.
 */
export async function getWlOverview(): Promise<WlOverview> {
  const email = await getTestEmail()
  if (!email) return { scenarios: [], error: null }

  const profile = await getDemoProfile()

  try {
    const { token } = await loginOrRegisterUser({
      email,
      name: profile.firstName,
      surname: profile.lastName,
    })
    // /scenarios already nests the user's filings, so one call covers both.
    return { scenarios: await listScenarios(token), error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not load your returns'
    console.error('[white-label] overview failed:', message)
    return { scenarios: [], error: message }
  }
}

/**
 * The handoff into AnyTax, acting as the confirmed test email.
 *
 * Given a `filingUUID` the user continues that return; otherwise the filing for
 * the chosen scenario is reused when it exists and created when it does not —
 * the API refuses a second filing per scenario, so creating blindly fails once a
 * return is already open.
 *
 * Either way the return is (re-)prefilled and a single-use SSO code is minted
 * last, immediately before the redirect, because it expires in 60 seconds.
 */
export async function startWhiteLabelFiling(
  target: { scenarioUUID?: string; filingUUID?: string } = {},
): Promise<ActionError | undefined> {
  const session = await getSession()
  if (!session) redirect('/login')

  const email = await getTestEmail()
  if (!email) return { error: 'Confirm the email under test first' }

  const profile = await getDemoProfile()
  let redirectUrl: string

  try {
    const { token, userId } = await loginOrRegisterUser({
      email,
      name: profile.firstName,
      surname: profile.lastName,
    })

    // Resolve the scenario first: it carries the year the filing route needs, and
    // its nested filings tell us whether to continue one or open a new return.
    const scenario = await pickScenario(token, {
      scenarioUUID: target.scenarioUUID,
      preferredYear: defaultTaxYear(),
    })
    const targetYear = scenario.year
    const targetUUID =
      target.filingUUID ?? (await findOrCreateFiling(token, scenario)).filingUUID

    // Every group the endpoint accepts: the editable personal profile plus the
    // (also editable) EÜR and crypto demo figures.
    const overrides = await getPrefillGroupOverrides()
    const prefill = await prefillFiling(
      token,
      targetUUID,
      buildDemoPrefillPayload(profile, targetYear, overrides),
    )
    // The call is best effort: whatever the API could not use comes back here, not as an error.
    // Only key and code are logged — a warning's message can quote the value that was sent.
    console.log(
      `[white-label] prefill applied ${prefill.applied}, warnings:`,
      JSON.stringify(prefill.warnings.map(({ key, code }) => ({ key, code }))),
    )

    // The filing route needs year + section + subsection + question; a bare
    // /filing/{uuid} has no page behind it.
    const returnPath = await buildFilingReturnPath(token, targetUUID, targetYear)

    const ssoCode = await mintSsoCode(userId, returnPath)
    redirectUrl = buildSsoRedirectUrl(ssoCode)
  } catch (err) {
    if (err instanceof WhiteLabelError) {
      console.error(`[white-label] step "${err.step}" failed:`, err.message)
      return { error: `Step "${err.step}" failed: ${err.message}` }
    }
    console.error('[white-label] unexpected failure:', err)
    return { error: err instanceof Error ? err.message : 'Unexpected error' }
  }

  // Outside the try block: redirect() signals by throwing, and must not be caught.
  redirect(redirectUrl)
}
