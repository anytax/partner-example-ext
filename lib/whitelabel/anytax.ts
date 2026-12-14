import 'server-only'

/**
 * AnyTax calls used by the white-label SSO flow.
 *
 * Kept separate from `lib/anytax/*` so each integration model reads as a
 * self-contained example. Everything here runs server-side only: the partner
 * client secret must never reach a browser.
 */

const API_URL = process.env.ANYTAX_API_URL!
const PARTNER_SLUG = process.env.ANYTAX_PARTNER_SLUG!
const PARTNER_SECRET = process.env.ANYTAX_PARTNER_SECRET!
/**
 * Origin of the white-label app, e.g. `https://{slug}.sandbox.anytax.io`.
 * `{slug}` is substituted with the partner slug.
 */
const WHITELABEL_HOST = process.env.ANYTAX_WHITELABEL_HOST!

/** Which step of the flow failed — surfaced in the UI so a demo failure is diagnosable. */
export type FlowStep =
  | 'auth'
  | 'scenarios'
  | 'createFiling'
  | 'prefill'
  | 'navigation'
  | 'sso'

export class WhiteLabelError extends Error {
  constructor(
    message: string,
    public readonly step: FlowStep,
    public readonly status?: number,
  ) {
    super(message)
    this.name = 'WhiteLabelError'
  }
}

/** A filing as it appears nested under a scenario. */
export interface ScenarioFiling {
  uuid: string
  status: string
  progress?: number
}

export interface Scenario {
  uuid: string
  year: number
  /** The return the scenario files: income tax (which can include an EÜR) or the EÜR on its own. */
  formType?: 'ESt' | 'EUER'
  status?: string
  name?: { en?: string; de?: string } | null
  /** The current user's filings for this scenario — returned by /scenarios. */
  filings?: ScenarioFiling[]
}

export interface PrefillWarning {
  /** The field that was not applied; `eur` fields are keyed by their dotted path. */
  key: string
  code: string
  message: string
}

/** Shape returned by the prefill endpoint — the field is `applied`, verified against the live API. */
export interface PrefillResult {
  applied: number
  warnings: PrefillWarning[]
}

function requireEnv() {
  const missing: string[] = (
    [
      ['ANYTAX_API_URL', API_URL],
      ['ANYTAX_PARTNER_SLUG', PARTNER_SLUG],
      ['ANYTAX_PARTNER_SECRET', PARTNER_SECRET],
      ['ANYTAX_WHITELABEL_HOST', WHITELABEL_HOST],
    ] as const
  )
    .filter(([, v]) => !v)
    .map(([k]) => k)

  if (missing.length) {
    throw new WhiteLabelError(`Missing environment variables: ${missing.join(', ')}`, 'auth')
  }
}

async function readError(res: Response): Promise<string> {
  const body = await res.json().catch(() => null)
  return body?.error?.message ?? body?.message ?? `HTTP ${res.status}`
}

/** Partner-authenticated call: credentials travel in the body, never a Bearer token. */
async function partnerPost<T>(path: string, body: Record<string, unknown>, step: FlowStep): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug: PARTNER_SLUG, clientSecret: PARTNER_SECRET, ...body }),
    cache: 'no-store',
  })
  if (!res.ok) throw new WhiteLabelError(await readError(res), step, res.status)
  const json = await res.json()
  return json.data as T
}

/** End-user-authenticated call, using the JWT obtained for that user. */
async function bearer<T>(
  method: string,
  path: string,
  token: string,
  step: FlowStep,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      // The API resolves the acting partner from the request subdomain or this
      // header — never from the JWT. We call a fixed API origin, so the header
      // is the only way prefill provenance ("Pre-filled from {partner}") works.
      ...(PARTNER_SLUG ? { 'X-Partner-Slug': PARTNER_SLUG } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: 'no-store',
  })
  if (!res.ok) throw new WhiteLabelError(await readError(res), step, res.status)
  const json = await res.json()
  return json.data as T
}

interface PartnerAuthData {
  accessToken: string
  user: { id: number }
}

/**
 * Step 1 — provision the end user under this partner.
 * Login first; a 404 means we have not seen this user yet, so register them.
 */
export async function loginOrRegisterUser(params: {
  email: string
  name: string
  surname: string
}): Promise<{ token: string; userId: number }> {
  requireEnv()

  let data: PartnerAuthData
  try {
    data = await partnerPost<PartnerAuthData>('/api/v1/partner/users/login', { email: params.email }, 'auth')
  } catch (err) {
    if (!(err instanceof WhiteLabelError) || err.status !== 404) throw err
    data = await partnerPost<PartnerAuthData>(
      '/api/v1/partner/users/register',
      { email: params.email, name: params.name, surname: params.surname },
      'auth',
    )
  }

  return { token: data.accessToken, userId: data.user.id }
}

/**
 * Every scenario relevant to the user, newest year first: active ones (open for
 * new filings) plus any that carry the user's existing returns. A filing pins
 * the scenario version it was created on — after a content republish that
 * version can turn inactive, and hiding it would orphan the user's return.
 */
export async function listScenarios(token: string): Promise<Scenario[]> {
  const scenarios = await bearer<Scenario[]>('GET', '/api/v1/scenarios', token, 'scenarios')
  return scenarios
    .filter(
      (s) =>
        s.status === 'active' ||
        (s.filings ?? []).some((f) => f.status !== 'deleted'),
    )
    .sort((a, b) => b.year - a.year)
}

/**
 * The scenario to file against: the requested one by uuid, else by year, else
 * the newest. Callers pass a uuid once the user has picked a year in the UI.
 *
 * A year can carry two scenarios — the income-tax return and the EÜR on its
 * own. The demo prefills an income-tax return, so it prefers that one.
 */
export async function pickScenario(
  token: string,
  opts: { scenarioUUID?: string; preferredYear?: number } = {},
): Promise<Scenario> {
  const active = await listScenarios(token)
  if (!active.length) throw new WhiteLabelError('No active tax scenario available', 'scenarios')

  if (opts.scenarioUUID) {
    const chosen = active.find((s) => s.uuid === opts.scenarioUUID)
    if (!chosen) throw new WhiteLabelError('That tax year is not available', 'scenarios')
    return chosen
  }
  const incomeTax = active.filter((s) => s.formType !== 'EUER')
  const candidates = incomeTax.length ? incomeTax : active
  return candidates.find((s) => s.year === opts.preferredYear) ?? candidates[0]
}

/**
 * The tax year the demo offers: the year that has just ended, which is what a
 * partner would advertise. Override with WL_TAX_YEAR when testing another year.
 */
export function defaultTaxYear(): number {
  const override = Number(process.env.WL_TAX_YEAR)
  return Number.isInteger(override) ? override : new Date().getFullYear() - 1
}

/** Step 3 — create the filing. */
export async function createFiling(token: string, scenarioUUID: string): Promise<string> {
  const filing = await bearer<{ uuid: string }>('POST', '/api/v1/filing', token, 'createFiling', {
    scenarioUUID,
  })
  return filing.uuid
}

/** Grouped prefill payload, mirroring the API's request body sections. */
export interface PrefillPayload {
  personal?: Record<string, unknown>
  eur?: Record<string, unknown>
  crypto?: Record<string, unknown>
}

/** Step 4 — seed it with what the partner already knows about the user. */
export async function prefillFiling(
  token: string,
  filingUUID: string,
  payload: PrefillPayload,
): Promise<PrefillResult> {
  const result = await bearer<{ prefill: PrefillResult }>(
    'POST',
    `/api/v1/answer/${filingUUID}/prefill`,
    token,
    'prefill',
    payload,
  )
  return result.prefill
}

/**
 * Step 5 — mint the single-use SSO code.
 * Valid for 60 seconds and consumed on first use, so this must be called
 * immediately before the redirect — never cached or pre-generated.
 */
export async function mintSsoCode(userId: number, returnPath: string): Promise<string> {
  const data = await partnerPost<{ ssoCode: string }>(
    '/api/v1/partner/sso/token',
    { userId, returnPath },
    'sso',
  )
  return data.ssoCode
}

/** Step 6 — the white-label landing URL the browser gets redirected to. */
export function buildSsoRedirectUrl(ssoCode: string): string {
  const origin = WHITELABEL_HOST.replaceAll('{slug}', PARTNER_SLUG).replace(/\/+$/, '')
  return `${origin}/auth/sso?code=${encodeURIComponent(ssoCode)}`
}

/**
 * Returns the user's filing for this scenario, or creates one.
 *
 * The API rejects a second filing for the same scenario ("Filing already exists"),
 * so an existing one is reused instead of being treated as an error — the user
 * continues where they left off. A return opened on an earlier version of the
 * year's scenario counts too, as long as it files the same kind of return.
 */
export async function findOrCreateFiling(
  token: string,
  scenario: Scenario,
): Promise<{ filingUUID: string; reused: boolean }> {
  // The nested filings include soft-deleted returns; reusing one would make
  // every follow-up call fail with 410 Gone, so they are never candidates.
  const existing = (await listScenarios(token))
    .filter((s) => s.year === scenario.year && s.formType === scenario.formType)
    .flatMap((s) => s.filings ?? [])
    .find((f) => f.status !== 'deleted')
  if (existing) return { filingUUID: existing.uuid, reused: true }

  return { filingUUID: await createFiling(token, scenario.uuid), reused: false }
}

interface NavSection {
  uuid: string
  enabled?: boolean
  subsections?: NavSection[]
}

/** Question UUIDs contained in a section or subsection node. */
async function questionUuidsIn(token: string, filingUUID: string, nodeUUID: string): Promise<string[]> {
  try {
    const questions = await bearer<{ uuid: string }[]>(
      'GET',
      `/api/v1/question/${filingUUID}/section/${nodeUUID}`,
      token,
      'navigation',
    )
    return questions.map((q) => q.uuid)
  } catch {
    return []
  }
}

/**
 * Deep link to where the user should land inside the filing.
 *
 * The app has no page at `/filing/{year}/{filingUUID}` — the route is
 * `/filing/{year}/{filingUUID}/{sectionUuid}/{subsectionUuid}/{questionUuid}`,
 * so a short path 404s. This resolves the current question and locates the
 * section and subsection that actually contain it (the `current` response does
 * not carry them), probing candidates in parallel.
 *
 * Falls back to the first enabled section/subsection, and finally to `/filing`,
 * which is the SSO default — better a valid landing page than a broken deep link.
 */
export async function buildFilingReturnPath(
  token: string,
  filingUUID: string,
  year: number,
): Promise<string> {
  const question = await bearer<{ uuid: string }>(
    'GET',
    `/api/v1/question/${filingUUID}/current`,
    token,
    'navigation',
  )
  const sections = await bearer<NavSection[]>(
    'GET',
    `/api/v1/navigation/sections/${filingUUID}`,
    token,
    'navigation',
  )
  if (!sections.length) return '/filing'

  const enabled = (nodes: NavSection[] = []) => nodes.filter((n) => n.enabled !== false)

  // Which top-level section holds the question?
  const sectionHits = await Promise.all(
    sections.map(async (s) => ((await questionUuidsIn(token, filingUUID, s.uuid)).includes(question.uuid) ? s : null)),
  )
  const section = sectionHits.find(Boolean) ?? enabled(sections)[0] ?? sections[0]

  // And which of its subsections?
  const subs = section.subsections ?? []
  const subHits = await Promise.all(
    subs.map(async (s) => ((await questionUuidsIn(token, filingUUID, s.uuid)).includes(question.uuid) ? s : null)),
  )
  const subsection = subHits.find(Boolean) ?? enabled(subs)[0] ?? subs[0]

  if (!subsection) return '/filing'
  return `/filing/${year}/${filingUUID}/${section.uuid}/${subsection.uuid}/${question.uuid}`
}

export const partnerSlug = () => PARTNER_SLUG
