// Server-side AnyTax API client — used only from Next.js route handlers.

import type {
  Question,
  NavSection,
  SectionQuestion,
  EurAnswer,
  EurPreview,
  FilingResponse,
  FilingStatus,
  IdentityVerificationStatus,
  SubmitValue,
  TranslationDto,
} from './types'

// ─── Server-side response types ───────────────────────────────────────────────

export interface UpdateAnswerResponse {
  question: Question
  nextQuestion: Question | null
}

export interface OneMoreResponse {
  success: boolean
  question: Question | null
}

export interface TaxCalculationResponse {
  total: number
}

export interface ScenarioFiling {
  uuid: string
  status: FilingStatus
  statusChangedAt: string
  progress: number
  createdAt: string
  updatedAt: string
}

export interface ScenarioWithFilings {
  uuid: string
  name: TranslationDto | null
  description: TranslationDto | null
  year: number
  /** The return the scenario files: income tax (which can include an EÜR) or the EÜR on its own. */
  formType: 'ESt' | 'EUER'
  version: number
  status: 'active' | 'review' | 'inactive'
  deadline: string | null
  filings: ScenarioFiling[]
}

export interface PrefillWarning {
  /** The field that was not applied; `eur` fields are keyed by their dotted path. */
  key: string
  code: string
  message: string
}

export interface PrefillSummary {
  applied: number
  warnings: PrefillWarning[]
}

export interface PrefillResponse {
  filing: FilingResponse
  prefill: PrefillSummary
}

// ─── Error ────────────────────────────────────────────────────────────────────

export class AnytaxApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = 'AnytaxApiError'
  }
}

export function apiErrorResponse(err: unknown): Response {
  if (err instanceof AnytaxApiError) {
    return Response.json(
      { error: err.message, ...(err.details ? { details: err.details } : {}) },
      { status: err.status },
    )
  }
  return Response.json({ error: 'Internal server error' }, { status: 500 })
}

// ─── Client ───────────────────────────────────────────────────────────────────

const API_BASE = process.env.ANYTAX_API_URL!
const PARTNER_SLUG = process.env.ANYTAX_PARTNER_SLUG

export class AnytaxApiClient {
  constructor(private readonly token: string) {}

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        // The API resolves the acting partner from the request subdomain or this
        // header — never from the JWT. We call a fixed API origin, so the header
        // is the only way prefill provenance ("Pre-filled from {partner}") works.
        ...(PARTNER_SLUG ? { 'X-Partner-Slug': PARTNER_SLUG } : {}),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    })

    if (res.status === 204) return null as T

    const json = await res.json().catch(() => ({}))

    if (!res.ok) {
      const errObj = json.error ?? json.data ?? {}
      // Read-only filings (409 FILING_READ_ONLY) explain themselves via
      // details.messages (paired en/de paragraphs), not validationMessage.
      const detailMessages = Array.isArray(errObj?.details?.messages)
        ? errObj.details.messages
            .map((m: { en?: string }) => m?.en)
            .filter(Boolean)
            .join(' ')
        : undefined
      const message =
        errObj?.details?.validationMessage?.en ??
        (detailMessages || undefined) ??
        errObj?.message ??
        json.message ??
        `AnyTax error (${res.status})`
      throw new AnytaxApiError(message, res.status, errObj?.details)
    }

    return json.data as T
  }

  // ─── Questions ──────────────────────────────────────────────────────────────

  getCurrentQuestion(filingUUID: string): Promise<Question> {
    return this.request('GET', `/api/v1/question/${filingUUID}/current`)
  }

  getNextQuestion(filingUUID: string, currentUUID: string): Promise<Question | null> {
    return this.request('GET', `/api/v1/question/${filingUUID}/next?currentQuestionUUID=${currentUUID}`)
  }

  getPrevQuestion(filingUUID: string, currentUUID: string): Promise<Question | null> {
    return this.request('GET', `/api/v1/question/${filingUUID}/back?currentQuestionUUID=${currentUUID}`)
  }

  getQuestionByUUID(filingUUID: string, questionUUID: string): Promise<Question> {
    return this.request('GET', `/api/v1/question/${filingUUID}/${questionUUID}`)
  }

  getSectionQuestions(filingUUID: string, sectionUUID: string): Promise<SectionQuestion[]> {
    return this.request('GET', `/api/v1/question/${filingUUID}/section/${sectionUUID}`)
  }

  // ─── Answers ────────────────────────────────────────────────────────────────

  putAnswer(filingUUID: string, questionUUID: string, value: SubmitValue): Promise<UpdateAnswerResponse> {
    return this.request('PUT', `/api/v1/answer/${filingUUID}/${questionUUID}?includeNext=true`, { value, answered: true })
  }

  createOneMore(filingUUID: string, questionUUID: string): Promise<OneMoreResponse> {
    return this.request('POST', `/api/v1/answer/${filingUUID}/${questionUUID}/one-more`)
  }

  prefill(filingUUID: string, body: unknown): Promise<PrefillResponse> {
    return this.request('POST', `/api/v1/answer/${filingUUID}/prefill`, body)
  }

  /** Calculates an EÜR answer without saving it: totals plus what still blocks completing it. */
  previewEur(filingUUID: string, value: EurAnswer): Promise<EurPreview> {
    return this.request('POST', `/api/v1/eur/${filingUUID}/preview`, value)
  }

  // ─── Filings ─────────────────────────────────────────────────────────────────

  getFiling(filingUUID: string): Promise<FilingResponse> {
    return this.request('GET', `/api/v1/filing/${filingUUID}`)
  }

  deleteFiling(filingUUID: string): Promise<null> {
    return this.request('DELETE', `/api/v1/filing/${filingUUID}`)
  }

  confirmFiling(filingUUID: string): Promise<FilingResponse> {
    return this.request('POST', `/api/v1/filing/${filingUUID}/confirm`)
  }

  getCalculation(filingUUID: string): Promise<TaxCalculationResponse> {
    return this.request('GET', `/api/v1/filing/${filingUUID}/calculation`)
  }

  getSections(filingUUID: string): Promise<NavSection[]> {
    return this.request('GET', `/api/v1/navigation/sections/${filingUUID}`)
  }

  // ─── Identity verification ──────────────────────────────────────────────────

  getIdentityVerificationLink(): Promise<{ link: string }> {
    return this.request('POST', '/api/v1/user/me/identity-verification/link')
  }

  getIdentityVerificationStatus(): Promise<{ status: IdentityVerificationStatus }> {
    return this.request('GET', '/api/v1/user/me/identity-verification/status')
  }

  // ─── Scenarios ──────────────────────────────────────────────────────────────

  getScenarios(): Promise<ScenarioWithFilings[]> {
    return this.request('GET', '/api/v1/scenarios')
  }
}
