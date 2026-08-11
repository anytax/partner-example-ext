import 'server-only'
import { createHash, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

/**
 * The demo user, shared by both example flows — no database involved.
 *
 * Sign-in credentials and the default profile come from environment variables
 * (all optional — the defaults below work out of the box). Two runtime choices
 * are kept in httpOnly cookies so they survive navigation but reset with the
 * browser data:
 *
 * - the email under test (white-label flow) — the identity sent to the AnyTax
 *   Partner API, which must match the account you want to end up in;
 * - profile edits made in the dashboard form, layered over the env defaults.
 */

export interface DemoAddress {
  street: string
  houseNumber: string
  zipCode: string
  city: string
  state: string
  country: string
}

export interface DemoProfile {
  firstName: string
  lastName: string
  dateOfBirth?: string
  taxId?: number
  iban?: string
  address?: DemoAddress
}

const TEST_EMAIL_COOKIE = 'wl_test_email'
const PROFILE_COOKIE = 'wl_profile'
const PREFILL_GROUPS_COOKIE = 'wl_prefill_groups'

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
}

/** Env var when set and non-empty, otherwise the fallback ('' means "unset"). */
function env(name: string, fallback: string): string {
  const raw = process.env[name]
  if (raw === undefined) return fallback
  return raw.trim()
}

// ─── Sign-in credentials ─────────────────────────────────────────────────────

export function demoCredentials(): { email: string; password: string } {
  return {
    email: env('DEMO_EMAIL', 'demo.user@example.com').toLowerCase(),
    password: env('DEMO_PASSWORD', 'password123'),
  }
}

/** Constant-time comparison; hashing first makes unequal lengths comparable. */
function safeEqual(a: string, b: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(a), digest(b))
}

export function checkDemoCredentials(email: string, password: string): boolean {
  const expected = demoCredentials()
  const emailOk = safeEqual(email.trim().toLowerCase(), expected.email)
  const passwordOk = safeEqual(password, expected.password)
  return emailOk && passwordOk
}

// ─── The email under test ────────────────────────────────────────────────────

/**
 * The email the whole AnyTax flow acts as. Deliberately a separate, explicit
 * choice rather than the sign-in email: it must match the account you intend to
 * use on the AnyTax side, and defaulting it silently would create stray users
 * through the register fallback.
 */
export async function getTestEmail(): Promise<string | null> {
  const jar = await cookies()
  const value = jar.get(TEST_EMAIL_COOKIE)?.value
  return value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null
}

export async function setTestEmail(email: string): Promise<void> {
  const jar = await cookies()
  jar.set(TEST_EMAIL_COOKIE, email.trim().toLowerCase(), COOKIE_OPTS)
}

export async function clearTestEmail(): Promise<void> {
  const jar = await cookies()
  jar.delete(TEST_EMAIL_COOKIE)
}

// ─── Profile (env defaults + cookie overrides) ───────────────────────────────

function envProfile(): DemoProfile {
  const profile: DemoProfile = {
    firstName: env('DEMO_FIRST_NAME', 'Wanda'),
    lastName: env('DEMO_LAST_NAME', 'Lehmann'),
  }

  const dateOfBirth = env('DEMO_DATE_OF_BIRTH', '1988-04-12')
  if (dateOfBirth) profile.dateOfBirth = dateOfBirth

  const taxId = env('DEMO_TAX_ID', '12345678901')
  if (/^\d{11}$/.test(taxId)) profile.taxId = Number(taxId)

  const iban = env('DEMO_IBAN', 'DE89370400440532013000')
  if (iban) profile.iban = iban

  // Address is all-or-nothing, mirroring the prefill API's contract.
  const address: DemoAddress = {
    street: env('DEMO_ADDRESS_STREET', 'Musterstraße'),
    houseNumber: env('DEMO_ADDRESS_HOUSE_NUMBER', '12'),
    zipCode: env('DEMO_ADDRESS_ZIP', '10115'),
    city: env('DEMO_ADDRESS_CITY', 'Berlin'),
    state: env('DEMO_ADDRESS_STATE', 'Berlin'),
    country: env('DEMO_ADDRESS_COUNTRY', 'Germany'),
  }
  if (Object.values(address).every(Boolean)) profile.address = address

  return profile
}

/** The effective profile: env defaults with any dashboard edits layered on top. */
export async function getDemoProfile(): Promise<DemoProfile> {
  const jar = await cookies()
  const raw = jar.get(PROFILE_COOKIE)?.value
  if (!raw) return envProfile()

  try {
    return JSON.parse(raw) as DemoProfile
  } catch {
    return envProfile()
  }
}

export async function saveDemoProfile(profile: DemoProfile): Promise<void> {
  const jar = await cookies()
  jar.set(PROFILE_COOKIE, JSON.stringify(profile), COOKIE_OPTS)
}

// ─── Prefill group overrides (self-employment / crypto demo figures) ─────────

export type PrefillOverrides = Partial<
  Record<'selfEmployment' | 'crypto', Record<string, unknown>>
>

export async function getPrefillGroupOverrides(): Promise<PrefillOverrides> {
  const jar = await cookies()
  const raw = jar.get(PREFILL_GROUPS_COOKIE)?.value
  if (!raw) return {}

  try {
    return JSON.parse(raw) as PrefillOverrides
  } catch {
    return {}
  }
}

export async function savePrefillGroupOverrides(overrides: PrefillOverrides): Promise<void> {
  const jar = await cookies()
  jar.set(PREFILL_GROUPS_COOKIE, JSON.stringify(overrides), COOKIE_OPTS)
}

export async function clearDemoCookies(): Promise<void> {
  const jar = await cookies()
  jar.delete(TEST_EMAIL_COOKIE)
  jar.delete(PROFILE_COOKIE)
  jar.delete(PREFILL_GROUPS_COOKIE)
}
