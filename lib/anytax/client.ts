import type {
  Question,
  NavSection,
  SectionQuestion,
  PutAnswerResult,
  OneMoreResult,
  SubmitValue,
  EurAnswer,
  EurPreview,
  FilingResponse,
  IdentityVerificationStatus,
} from './types'

export class AnytaxError extends Error {
  constructor(
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message)
    this.name = 'AnytaxError'
  }
}

export class FilingClient {
  private readonly base: string

  constructor(filingUUID: string) {
    this.base = `/api/anytax/filing/${filingUUID}`
  }

  async getQuestion(params?: {
    next?: string
    back?: string
    q?: string
  }): Promise<Question | null> {
    const qs = new URLSearchParams()
    if (params?.next) qs.set('next', params.next)
    else if (params?.back) qs.set('back', params.back)
    else if (params?.q) qs.set('q', params.q)

    const search = qs.toString()
    const res = await fetch(`${this.base}/question${search ? `?${search}` : ''}`)
    if (res.status === 204) return null
    const data = await res.json()
    if (!res.ok) throw new AnytaxError(data.error ?? `AnyTax error (${res.status})`)
    return data as Question
  }

  async putAnswer(questionUUID: string, value: SubmitValue): Promise<PutAnswerResult> {
    const res = await fetch(`${this.base}/answer/${questionUUID}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value, answered: true }),
    })
    const data = await res.json()
    if (!res.ok) {
      // Read-only filings (409 FILING_READ_ONLY) explain themselves via
      // details.messages (paired en/de paragraphs) — surface those when no
      // plain error message came through.
      const detailMessages = Array.isArray(data.details?.messages)
        ? data.details.messages
            .map((m: { en?: string }) => m?.en)
            .filter(Boolean)
            .join(' ')
        : undefined
      throw new AnytaxError(
        data.error ?? (detailMessages || undefined) ?? `AnyTax error (${res.status})`,
        data.details,
      )
    }
    return data as PutAnswerResult
  }

  async createOneMore(questionUUID: string): Promise<OneMoreResult> {
    const res = await fetch(`${this.base}/answer/${questionUUID}/one-more`, {
      method: 'POST',
    })
    const data = await res.json()
    if (!res.ok) throw new AnytaxError(data.error ?? `AnyTax error (${res.status})`)
    return data as OneMoreResult
  }

  async previewEur(value: EurAnswer): Promise<EurPreview> {
    const res = await fetch(`${this.base}/eur/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value),
    })
    const data = await res.json()
    if (!res.ok) throw new AnytaxError(data.error ?? `AnyTax error (${res.status})`, data.details)
    return data as EurPreview
  }

  async getSections(): Promise<NavSection[]> {
    const res = await fetch(`${this.base}/sections`)
    const data = await res.json()
    if (!res.ok) throw new AnytaxError(data.error ?? `AnyTax error (${res.status})`)
    return data as NavSection[]
  }

  async getSectionQuestions(sectionUUID: string): Promise<SectionQuestion[]> {
    const res = await fetch(`${this.base}/sections/${sectionUUID}`)
    const data = await res.json()
    if (!res.ok) throw new AnytaxError(data.error ?? `AnyTax error (${res.status})`)
    return data as SectionQuestion[]
  }

  async getCalculation(): Promise<number | null> {
    const res = await fetch(`${this.base}/calculation`)
    if (!res.ok) return null
    const data = await res.json()
    return typeof data.total === 'number' ? data.total : null
  }

  async confirmFiling(): Promise<FilingResponse> {
    const res = await fetch(`${this.base}/confirm`, { method: 'POST' })
    const data = await res.json()
    if (!res.ok) throw new AnytaxError(data.error ?? `AnyTax error (${res.status})`)
    return data as FilingResponse
  }

  async deleteFiling(): Promise<void> {
    const res = await fetch(this.base, { method: 'DELETE' })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new AnytaxError(data.error ?? `AnyTax error (${res.status})`)
    }
  }
}

// ─── User-level identity verification ────────────────────────────────────────

export async function getIdentityVerificationLink(): Promise<string> {
  const res = await fetch('/api/anytax/identity-verification/link', { method: 'POST' })
  const data = await res.json()
  if (!res.ok) throw new AnytaxError(data.error ?? `AnyTax error (${res.status})`)
  return data.link as string
}

export async function getIdentityVerificationStatus(): Promise<IdentityVerificationStatus> {
  const res = await fetch('/api/anytax/identity-verification/status', { cache: 'no-store' })
  const data = await res.json()
  if (!res.ok) throw new AnytaxError(data.error ?? `AnyTax error (${res.status})`)
  return data.status as IdentityVerificationStatus
}
