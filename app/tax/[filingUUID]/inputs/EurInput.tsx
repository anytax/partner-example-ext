'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { AnytaxError, FilingClient } from '@/lib/anytax/client'
import type { EurAnswer, EurPreview, QuestionAnswer } from '@/lib/anytax/types'
import { inputClass, labelClass } from './shared'

type Answer =
  | Extract<QuestionAnswer, { type: 'eur' }>
  | Extract<QuestionAnswer, { type: 'empty' }>

/** The three fields every EÜR save needs, empty. */
const BLANK_EUR = { business: {}, kleinunternehmer: false, amounts: {} }

const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })

function editableFields(answer: Answer): Record<string, unknown> {
  if (answer.type !== 'eur') return BLANK_EUR
  return Object.fromEntries(
    Object.entries(answer).filter(([key]) => key !== 'type' && key !== 'status'),
  )
}

/** The answer to send: the edited fields plus the `type` and `status` the API expects. */
export function eurValue(json: string, status: EurAnswer['status']): EurAnswer {
  let fields: unknown
  try {
    fields = JSON.parse(json)
  } catch {
    throw new AnytaxError('The EÜR must be valid JSON')
  }
  if (typeof fields !== 'object' || fields === null || Array.isArray(fields)) {
    throw new AnytaxError('The EÜR must be a JSON object')
  }
  return { ...fields, type: 'eur', status }
}

/**
 * The Anlage EÜR is one structured answer, not a single field. A real product
 * renders its own form over it; this demo keeps it as editable JSON so every
 * field of the contract stays visible. "Check" calls the preview endpoint,
 * which calculates the EÜR without saving it and lists what still blocks
 * completing it.
 */
export function EurInput({ answer }: { answer: Answer }) {
  const { filingUUID } = useParams<{ filingUUID: string }>()
  const [json, setJson] = useState(() => JSON.stringify(editableFields(answer), null, 2))
  const [preview, setPreview] = useState<EurPreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  async function check() {
    setChecking(true)
    setError(null)
    setPreview(null)
    try {
      setPreview(await new FilingClient(filingUUID).previewEur(eurValue(json, 'draft')))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check the EÜR')
    }
    setChecking(false)
  }

  return (
    <div className="space-y-3">
      <div>
        <label className={labelClass}>Anlage EÜR (JSON)</label>
        <textarea
          name="eur"
          value={json}
          onChange={(e) => setJson(e.target.value)}
          rows={18}
          spellCheck={false}
          className={`${inputClass} h-auto py-2 font-mono text-xs`}
        />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className={labelClass}>Save as</label>
          {/* A draft stays unanswered, so "complete" is the default: the API names what is missing. */}
          <select name="eurStatus" defaultValue="complete" className={`${inputClass} w-auto`}>
            <option value="complete">Complete — file it with the return</option>
            <option value="draft">Draft — finish it later</option>
          </select>
        </div>
        <button
          type="button"
          onClick={check}
          disabled={checking}
          className="inline-flex h-12 items-center justify-center rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-text-primary hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {checking ? 'Checking…' : 'Check'}
        </button>
      </div>

      {error && <p className="text-sm text-error">{error}</p>}

      {preview && (
        <div className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm">
          <dl className="grid grid-cols-3 gap-3">
            {(['income', 'expenses', 'profit'] as const).map((key) => (
              <div key={key}>
                <dt className="text-xs capitalize text-text-tertiary">{key}</dt>
                <dd className="font-medium tabular-nums text-text-primary">
                  {euro.format(preview.totals[key])}
                </dd>
              </div>
            ))}
          </dl>
          {preview.canComplete ? (
            <p className="mt-3 text-emerald-700">Nothing blocks completing this EÜR.</p>
          ) : (
            <p className="mt-3 text-amber-800">
              Still open before it can be completed:{' '}
              <span className="font-mono text-xs">{preview.blockers.join(', ')}</span>
            </p>
          )}
        </div>
      )}
    </div>
  )
}
