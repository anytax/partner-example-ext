import type { QuestionAnswer } from '@/lib/anytax/types'
import { TextField } from './shared'

type Answer =
  | Extract<QuestionAnswer, { type: 'address' }>
  | Extract<QuestionAnswer, { type: 'empty' }>

export function AddressInput({ answer }: { answer: Answer }) {
  const addr = answer.type === 'address' ? answer.address : null

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2">
        <TextField name="street" label="Street" defaultValue={addr?.street} required />
      </div>
      <TextField name="houseNumber" label="House number" defaultValue={addr?.houseNumber} required />
      <TextField name="houseNumberSuffix" label="Suffix (optional)" defaultValue={addr?.houseNumberSuffix} />
      <TextField name="zipCode" label="ZIP code" defaultValue={addr?.zipCode} required />
      <TextField name="city" label="City" defaultValue={addr?.city} required />
      <TextField name="state" label="State / province" defaultValue={addr?.state} />
      <TextField name="country" label="Country" defaultValue={addr?.country} required />
      <div className="col-span-2">
        <TextField name="extraInfo" label="Extra info (optional)" defaultValue={addr?.extraInfo} />
      </div>
    </div>
  )
}
