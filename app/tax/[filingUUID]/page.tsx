'use client'

import { useEffect, useMemo, useRef, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { FilingClient, AnytaxError } from '@/lib/anytax/client'
import type { Question, NavSection, SectionQuestion } from '@/lib/anytax/types'
import { TestModeBadge } from '@/app/components/TestModeBadge'
import { QuestionInput, buildValue } from './QuestionInput'

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Empty "info" screens (no display text) are acknowledged automatically and
 * skipped until a renderable question — or the end of the flow — is reached.
 */
async function advancePastEmptyInfo(
  client: FilingClient,
  start: Question | null,
): Promise<Question | null> {
  let q = start
  while (q !== null && q.input.type === 'info' && !q.display.text.en) {
    await client.putAnswer(q.uuid, { type: 'info', acknowledged: true })
    q = await client.getQuestion({ next: q.uuid })
  }
  return q
}

// ─── Sidebar helpers ──────────────────────────────────────────────────────────

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-1 w-full rounded-full bg-gray-200">
      <div
        className="h-1 rounded-full bg-brand-dark transition-all"
        style={{ width: `${value}%` }}
      />
    </div>
  )
}

function QuestionNavItem({
  q,
  isCurrent,
  onJump,
}: {
  q: SectionQuestion
  isCurrent: boolean
  onJump: (uuid: string) => void
}) {
  return (
    <button
      onClick={() => onJump(q.uuid)}
      className={`flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-gray-100 ${
        isCurrent ? 'bg-brand-primary-soft font-medium text-brand-dark' : 'text-text-secondary'
      }`}
    >
      <span
        className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${
          isCurrent ? 'bg-brand-dark' : q.status.answered ? 'bg-emerald-400' : 'bg-gray-300'
        }`}
      />
      <span className="line-clamp-2">{q.display.text.en}</span>
    </button>
  )
}

function SubsectionItem({
  sub,
  client,
  currentQuestionUUID,
  onJump,
  refreshToken,
}: {
  sub: NavSection
  client: FilingClient
  currentQuestionUUID: string | null
  onJump: (uuid: string) => void
  refreshToken: number
}) {
  const [open, setOpen] = useState(false)
  const [questions, setQuestions] = useState<SectionQuestion[] | null>(null)
  // Mirrors `open` so the refresh effect below can read the latest value
  // without re-running (and double-fetching) every time the panel toggles.
  const openRef = useRef(false)

  function fetchQuestions() {
    client.getSectionQuestions(sub.uuid).then((data) => setQuestions(data))
  }

  useEffect(() => {
    if (!openRef.current) return
    client.getSectionQuestions(sub.uuid).then((data) => setQuestions(data))
  }, [refreshToken, client, sub.uuid])

  function toggle() {
    const next = !open
    setOpen(next)
    openRef.current = next
    if (next && !questions) fetchQuestions()
  }

  return (
    <div>
      <button
        onClick={toggle}
        disabled={!sub.enabled}
        className={`w-full rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
          sub.enabled ? 'hover:bg-gray-100' : 'cursor-not-allowed opacity-40'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="truncate font-medium text-text-secondary">{sub.name.en}</span>
          <span className="shrink-0 text-text-tertiary">{sub.progress}%</span>
        </div>
      </button>

      {open && (
        <div className="ml-2 mt-1 space-y-0.5 border-l border-gray-100 pl-2">
          {!questions && <div className="py-1 text-xs text-text-tertiary">Loading…</div>}
          {questions
            ?.filter((q) => !q.isCategoryQuestion)
            .map((q) => (
              <QuestionNavItem
                key={q.uuid}
                q={q}
                isCurrent={q.uuid === currentQuestionUUID}
                onJump={onJump}
              />
            ))}
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FilingPage({
  params,
}: {
  params: Promise<{ filingUUID: string }>
}) {
  const { filingUUID } = use(params)
  const router = useRouter()
  const client = useMemo(() => new FilingClient(filingUUID), [filingUUID])

  const [question, setQuestion] = useState<Question | null>(null)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<{ message: string; reason?: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [calculation, setCalculation] = useState<number | null>(null)

  const [sections, setSections] = useState<NavSection[] | null>(null)
  const [expandedSection, setExpandedSection] = useState<string | null>(null)
  const [sectionQuestions, setSectionQuestions] = useState<Record<string, SectionQuestion[]>>({})
  const [loadingSection, setLoadingSection] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)

  async function refreshCalculation() {
    const total = await client.getCalculation()
    if (total !== null) setCalculation(total)
  }

  async function refreshSections() {
    const data = await client.getSections()
    setSections(data)
  }

  function afterAnswer() {
    refreshCalculation()
    refreshSections()
    setSectionQuestions({})
    setRefreshToken((t) => t + 1)
  }

  async function applyQuestion(q: Question) {
    if (q.input.type === 'info' && !q.display.text.en) {
      await client.putAnswer(q.uuid, { type: 'info', acknowledged: true })
      await loadQuestion({ next: q.uuid })
      return
    }
    setQuestion(q)
  }

  async function loadQuestion(params?: { next?: string; back?: string; q?: string }) {
    setError(null)
    try {
      const q = await advancePastEmptyInfo(client, await client.getQuestion(params))
      if (q === null) { setDone(true); return }
      setQuestion(q)
    } catch (err) {
      setError({ message: err instanceof Error ? err.message : 'Unknown error' })
    }
  }

  useEffect(() => {
    client
      .getQuestion()
      .then((first) => advancePastEmptyInfo(client, first))
      .then((q) => {
        setError(null)
        if (q === null) setDone(true)
        else setQuestion(q)
      })
      .catch((err: unknown) => {
        setError({ message: err instanceof Error ? err.message : 'Unknown error' })
      })

    client.getCalculation().then((total) => {
      if (total !== null) setCalculation(total)
    })

    client.getSections().then((data) => setSections(data))
  }, [client])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!question) return
    setSubmitting(true)
    setError(null)

    try {
      const value = buildValue(question, new FormData(e.currentTarget))
      const result = await client.putAnswer(question.uuid, value)
      if (result.nextQuestion) {
        await applyQuestion(result.nextQuestion)
      } else {
        setDone(true)
      }
      afterAnswer()
    } catch (err) {
      const msg = err instanceof AnytaxError ? err.message : 'Failed to save answer'
      // `details` is an object for most answers and a list of reasons for the EÜR.
      const details: unknown = err instanceof AnytaxError ? err.details : undefined
      const reason = Array.isArray(details)
        ? details.join(', ')
        : (details as { validationReason?: string } | undefined)?.validationReason
      setError({ message: msg, reason })
    }
    setSubmitting(false)
  }

  async function handleBack() {
    if (!question) return
    setError(null)
    try {
      const q = await client.getQuestion({ back: question.uuid })
      if (q !== null) setQuestion(q)
    } catch (err) {
      setError({ message: err instanceof Error ? err.message : 'Unknown error' })
    }
  }

  async function handleSkip() {
    if (!question) return
    await loadQuestion({ next: question.uuid })
  }

  async function handleJump(questionUUID: string) {
    await loadQuestion({ q: questionUUID })
  }

  async function handleAddAnother(added: boolean) {
    if (!question) return
    setSubmitting(true)
    setError(null)
    try {
      await client.putAnswer(question.uuid, { type: 'addAnother', added })
      if (added) {
        const result = await client.createOneMore(question.uuid)
        if (result.question) {
          await applyQuestion(result.question)
          afterAnswer()
          setSubmitting(false)
          return
        }
      }
      await loadQuestion({ next: question.uuid })
      afterAnswer()
    } catch (err) {
      setError({ message: err instanceof Error ? err.message : 'Failed to save' })
    }
    setSubmitting(false)
  }

  async function handleDelete() {
    if (!confirm('Delete this filing? This cannot be undone.')) return
    setDeleting(true)
    try {
      await client.deleteFiling()
      router.push('/tax')
    } catch (err) {
      setError({ message: err instanceof Error ? err.message : 'Failed to delete filing' })
      setDeleting(false)
    }
  }

  async function toggleSection(uuid: string) {
    if (expandedSection === uuid) { setExpandedSection(null); return }
    setExpandedSection(uuid)
    if (sectionQuestions[uuid]) return
    setLoadingSection(uuid)
    try {
      const data = await client.getSectionQuestions(uuid)
      setSectionQuestions((prev) => ({ ...prev, [uuid]: data }))
    } catch { /* silent */ }
    setLoadingSection(null)
  }

  const isAddAnother = question?.input.type === 'addAnother'
  const section = question?.navigation?.section?.name?.en
  const subsection = question?.navigation?.subsection?.name?.en

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" className="hidden shrink-0 lg:block" aria-label="AnyTax integration examples home">
              <Image
                src="/anytax_logo_with_name_brand.png"
                alt="AnyTax"
                width={186}
                height={36}
                className="h-9 w-auto"
              />
            </Link>
            <span aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-gray-200 lg:block" />
            <Link
              href="/tax"
              className="shrink-0 text-sm text-text-secondary transition-colors hover:text-text-primary"
            >
              ← Scenarios
            </Link>
            <span className="text-text-tertiary">/</span>
            <span className="text-sm font-medium text-text-primary">Filing</span>
            <TestModeBadge />
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {calculation !== null && (
              <div
                className={`hidden rounded-md border px-3 py-1.5 text-sm font-medium tabular-nums sm:block ${
                  calculation >= 0
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                {calculation >= 0 ? 'Est. refund' : 'Est. payment'}&nbsp;
                {new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(
                  Math.abs(calculation),
                )}
              </div>
            )}
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {deleting ? 'Deleting…' : 'Delete filing'}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-6 p-4 pt-24 lg:p-8 lg:pt-28">

        {/* Sidebar */}
        <aside className="w-64 shrink-0">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-text-tertiary">
            Sections
          </p>
          {!sections && (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-200" />
              ))}
            </div>
          )}
          {sections && (
            <nav className="space-y-1">
              {sections.map((sec) => {
                const isExpanded = expandedSection === sec.uuid
                const qs = sectionQuestions[sec.uuid]
                const allSubsections = sec.subsections ?? []
                const hasChildren = allSubsections.length > 0

                return (
                  <div key={sec.uuid}>
                    <button
                      onClick={() => toggleSection(sec.uuid)}
                      disabled={!sec.enabled}
                      className={`w-full rounded-lg px-3 py-2 text-left transition-colors ${
                        sec.enabled ? 'hover:bg-gray-100' : 'cursor-not-allowed opacity-40'
                      } ${isExpanded ? 'bg-gray-100' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-text-primary">
                          {sec.name.en}
                        </span>
                        <span className="shrink-0 text-xs text-text-tertiary">{sec.progress}%</span>
                      </div>
                      <ProgressBar value={sec.progress} />
                    </button>

                    {isExpanded && (
                      <div className="ml-3 mt-1 space-y-1 border-l border-gray-200 pl-3">
                        {hasChildren ? (
                          allSubsections.map((sub) => (
                            <SubsectionItem
                              key={sub.uuid}
                              sub={sub}
                              client={client}
                              currentQuestionUUID={question?.uuid ?? null}
                              onJump={handleJump}
                              refreshToken={refreshToken}
                            />
                          ))
                        ) : (
                          <>
                            {loadingSection === sec.uuid && (
                              <div className="py-2 text-xs text-text-tertiary">Loading…</div>
                            )}
                            {qs
                              ?.filter((q) => !q.isCategoryQuestion)
                              .map((q) => (
                                <QuestionNavItem
                                  key={q.uuid}
                                  q={q}
                                  isCurrent={q.uuid === question?.uuid}
                                  onJump={handleJump}
                                />
                              ))}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </nav>
          )}
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1">
          {done && (
            <div className="rounded-2xl bg-brand-primary p-8 text-center">
              <p className="text-lg font-semibold text-brand-dark">All questions answered!</p>
              <p className="mt-1 text-sm text-brand-dark/80">
                Your filing is prepared. Next, verify your identity and confirm the filing.
              </p>
              <div className="mt-4 flex flex-col items-center gap-2">
                <Link
                  href={`/tax/${filingUUID}/verify`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-dark px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/50 focus-visible:ring-offset-2"
                >
                  Continue to identity verification →
                </Link>
                <Link
                  href="/tax"
                  className="text-sm text-brand-dark underline underline-offset-2 hover:text-brand-dark/80"
                >
                  Back to scenarios
                </Link>
              </div>
            </div>
          )}

          {error && !done && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <p>{error.message}</p>
              {error.reason && <p className="mt-0.5 text-xs opacity-75">{error.reason}</p>}
            </div>
          )}

          {!question && !done && !error && (
            <div className="space-y-4">
              <div className="h-5 w-32 animate-pulse rounded bg-gray-200" />
              <div className="h-8 w-3/4 animate-pulse rounded bg-gray-200" />
              <div className="h-10 animate-pulse rounded-md bg-gray-200" />
            </div>
          )}

          {question && !done && (
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              {(section || subsection) && (
                <div className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
                  {[section, subsection].filter(Boolean).join(' › ')}
                </div>
              )}

              <div>
                <h2 className="text-xl font-semibold text-text-primary">
                  {question.display.text.en}
                </h2>
                {question.display.subtitle?.en && (
                  <p className="mt-1 text-sm text-text-secondary">{question.display.subtitle.en}</p>
                )}
                {question.display.tooltip?.en && (
                  <p className="mt-1 text-xs italic text-text-tertiary">
                    {question.display.tooltip.en}
                  </p>
                )}
              </div>

              <QuestionInput question={question} onAddAnother={handleAddAnother} />

              {error && (
                <div className="text-sm text-error">
                  <p>{error.message}</p>
                  {error.reason && <p className="text-xs opacity-75">{error.reason}</p>}
                </div>
              )}

              {!isAddAnother && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-primary-soft px-4 py-2.5 text-sm font-medium text-text-primary hover:bg-brand-primary-soft/90"
                  >
                    ← Back
                  </button>
                  {(question.input.type !== 'info' ||
                    question.input.validation.continuable !== false) && (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-dark px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-brand-dark/10 disabled:text-brand-dark/50"
                    >
                      {submitting
                        ? 'Saving…'
                        : question.input.type === 'info'
                          ? 'Continue'
                          : 'Next →'}
                    </button>
                  )}
                  {question.input.type !== 'info' && (
                    <button
                      type="button"
                      onClick={handleSkip}
                      className="ml-auto text-sm text-text-tertiary transition-colors hover:text-text-secondary"
                    >
                      Skip
                    </button>
                  )}
                </div>
              )}

              {isAddAnother && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-md bg-brand-primary-soft px-4 py-2.5 text-sm font-medium text-text-primary hover:bg-brand-primary-soft/90"
                >
                  ← Back
                </button>
              )}
            </form>
          )}
        </main>
      </div>
    </div>
  )
}
