'use client'

import { useActionState } from 'react'
import { updateWlProfile } from '@/app/actions/whitelabel'
import type { DemoProfile } from '@/lib/demo-user'

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  hint,
}: {
  label: string
  name: string
  defaultValue?: string
  placeholder?: string
  hint?: string
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-text-secondary">{label}</span>
      <input
        name={name}
        defaultValue={defaultValue ?? ''}
        placeholder={placeholder}
        className="block h-12 w-full rounded-lg border border-gray-200 bg-gray-50 px-4 text-sm text-gray-900 placeholder:text-gray-400 transition-colors focus:border-brand-dark focus:outline-none focus-visible:ring-1 focus-visible:ring-brand-dark"
      />
      {hint && <span className="text-xs text-text-tertiary">{hint}</span>}
    </label>
  )
}

/**
 * The data the partner claims to already hold. Editing it here changes exactly
 * what the prefill call sends, which is the point: you can see a value you typed
 * turn up pre-filled inside AnyTax.
 */
export function ProfileForm({ user }: { user: DemoProfile }) {
  const [state, action, pending] = useActionState(updateWlProfile, null)
  const a = user.address

  return (
    <form action={action} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      {state?.error && (
        <p className="mb-4 rounded-md bg-red-50 px-4 py-2 text-sm text-red-600">{state.error}</p>
      )}
      {state?.saved && (
        <p className="mb-4 rounded-md bg-brand-primary-soft px-4 py-2 text-sm text-brand-dark">
          Saved. The next handoff will send these values.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="First name" name="firstName" defaultValue={user.firstName} />
        <Field label="Last name" name="lastName" defaultValue={user.lastName} />
        <Field
          label="Date of birth"
          name="dateOfBirth"
          defaultValue={user.dateOfBirth}
          placeholder="1988-04-12"
          hint="YYYY-MM-DD"
        />
        <Field
          label="Tax ID"
          name="taxId"
          defaultValue={user.taxId ? String(user.taxId) : ''}
          placeholder="12345678901"
          hint="11 digits (Steuer-IdNr)"
        />
        <Field
          label="IBAN"
          name="iban"
          defaultValue={user.iban}
          placeholder="DE89370400440532013000"
        />
      </div>

      <p className="mt-6 mb-3 text-xs font-medium tracking-wide text-text-secondary uppercase">
        Address — all fields together, or none
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Street" name="street" defaultValue={a?.street} placeholder="Chausseestraße" />
        <Field label="House number" name="houseNumber" defaultValue={a?.houseNumber} placeholder="37" />
        <Field label="ZIP code" name="zipCode" defaultValue={a?.zipCode} placeholder="10115" />
        <Field label="City" name="city" defaultValue={a?.city} placeholder="Berlin" />
        <Field label="State" name="state" defaultValue={a?.state} placeholder="Berlin" />
        <Field label="Country" name="country" defaultValue={a?.country} placeholder="Germany" />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-dark px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-dark/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-brand-dark/10 disabled:text-brand-dark/50"
      >
        {pending ? 'Saving…' : 'Save'}
      </button>
    </form>
  )
}
