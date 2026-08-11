'use client'

import { useActionState } from 'react'
import { updatePrefillGroup } from '@/app/actions/whitelabel'

export interface SerializedField {
  key: string
  type: 'string' | 'integer' | 'boolean' | 'enum-multi' | 'json'
  /** Current effective value, serialized for the input ('' = omitted). */
  value: string
  /** Selected values for enum-multi fields. */
  selected?: string[]
  enumValues?: string[]
  note?: string
}

const inputClass =
  'block h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-900 placeholder:text-gray-400 transition-colors focus:border-brand-dark focus:outline-none focus-visible:ring-1 focus-visible:ring-brand-dark'

/**
 * One editable demo-figure group. Every row shows the variable key, its type,
 * and an input matching that type; an empty input omits the field from the
 * prefill payload entirely.
 */
export function PrefillGroupForm({
  group,
  title,
  caption,
  fields,
}: {
  group: string
  title: string
  caption: string
  fields: SerializedField[]
}) {
  const [state, action, pending] = useActionState(updatePrefillGroup, null)

  return (
    <details className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-medium text-text-primary">{title}</summary>
      <p className="mt-2 text-xs text-text-tertiary">{caption}</p>

      <form action={action} className="mt-4 space-y-3">
        <input type="hidden" name="group" value={group} />

        {state?.error && (
          <p className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-600">{state.error}</p>
        )}
        {state?.saved && (
          <p className="rounded-md bg-brand-primary-soft px-4 py-2 text-sm text-brand-dark">
            Saved. The next handoff will send these values.
          </p>
        )}

        {fields.map((field) => (
          <div key={field.key} className="flex flex-col gap-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-mono text-xs text-text-primary">{field.key}</span>
              <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                {field.type}
              </span>
              {field.note && <span className="text-[11px] text-text-tertiary">{field.note}</span>}
            </div>

            {field.type === 'boolean' && (
              <select name={field.key} defaultValue={field.value} className={inputClass}>
                <option value="">— omit —</option>
                <option value="true">true</option>
                <option value="false">false</option>
              </select>
            )}

            {field.type === 'enum-multi' && (
              <div className="flex flex-col gap-1.5 rounded-lg border border-gray-200 bg-gray-50 p-3">
                {field.enumValues?.map((option) => (
                  <label key={option} className="flex items-center gap-2 text-xs text-text-primary">
                    <input
                      type="checkbox"
                      name={field.key}
                      value={option}
                      defaultChecked={field.selected?.includes(option)}
                      className="h-4 w-4 rounded border-gray-300 accent-brand-dark"
                    />
                    <span className="font-mono">{option}</span>
                  </label>
                ))}
              </div>
            )}

            {field.type === 'json' && (
              <textarea
                name={field.key}
                defaultValue={field.value}
                rows={2}
                spellCheck={false}
                className={`${inputClass} h-auto py-2 font-mono text-xs`}
              />
            )}

            {(field.type === 'string' || field.type === 'integer') && (
              <input
                name={field.key}
                defaultValue={field.value}
                inputMode={field.type === 'integer' ? 'numeric' : undefined}
                className={inputClass}
              />
            )}
          </div>
        ))}

        <button
          type="submit"
          disabled={pending}
          className="mt-2 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-dark px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-brand-dark/10 disabled:text-brand-dark/50"
        >
          {pending ? 'Saving…' : 'Save'}
        </button>
      </form>
    </details>
  )
}
