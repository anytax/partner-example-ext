import type { AddressValue } from '@/lib/anytax/types'

export const inputClass =
  'block h-12 w-full rounded-lg border border-gray-200 bg-gray-50 px-4 text-sm text-gray-900 placeholder:text-gray-400 transition-colors focus:border-brand-dark focus:outline-none focus-visible:ring-1 focus-visible:ring-brand-dark'

export const labelClass = 'block text-xs font-medium text-text-secondary mb-1'

export function NumericField({
  name,
  label,
  defaultValue,
  required = false,
  step,
}: {
  name: string
  label: string
  defaultValue?: number | null
  required?: boolean
  step?: string
}) {
  return (
    <div>
      <label className={labelClass}>{label}{required && ' *'}</label>
      <input
        name={name}
        type="number"
        step={step ?? 'any'}
        required={required}
        defaultValue={defaultValue ?? ''}
        className={inputClass}
      />
    </div>
  )
}

export function TextField({
  name,
  label,
  defaultValue,
  required = false,
}: {
  name: string
  label: string
  defaultValue?: string | null
  required?: boolean
}) {
  return (
    <div>
      <label className={labelClass}>{label}{required && ' *'}</label>
      <input
        name={name}
        type="text"
        required={required}
        defaultValue={defaultValue ?? ''}
        className={inputClass}
      />
    </div>
  )
}

export function AddressFields({
  prefix,
  defaultValue,
}: {
  prefix: string
  defaultValue?: Partial<AddressValue> | null
}) {
  const d = defaultValue ?? {}
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2">
        <TextField name={`${prefix}Street`} label="Street" defaultValue={d.street} required />
      </div>
      <TextField name={`${prefix}HouseNumber`} label="House number" defaultValue={d.houseNumber} required />
      <TextField name={`${prefix}HouseNumberSuffix`} label="Suffix (optional)" defaultValue={d.houseNumberSuffix} />
      <TextField name={`${prefix}ZipCode`} label="ZIP code" defaultValue={d.zipCode} required />
      <TextField name={`${prefix}City`} label="City" defaultValue={d.city} required />
      <TextField name={`${prefix}State`} label="State" defaultValue={d.state} />
      <TextField name={`${prefix}Country`} label="Country" defaultValue={d.country} required />
    </div>
  )
}
