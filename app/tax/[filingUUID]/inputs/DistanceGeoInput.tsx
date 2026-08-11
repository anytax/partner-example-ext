import type { QuestionAnswer } from '@/lib/anytax/types'
import { AddressFields, NumericField } from './shared'

type Answer =
  | Extract<QuestionAnswer, { type: 'distanceGeo' }>
  | Extract<QuestionAnswer, { type: 'empty' }>

export function DistanceGeoInput({ answer }: { answer: Answer }) {
  const from = answer.type === 'distanceGeo' ? answer.from.address : null
  const to = answer.type === 'distanceGeo' ? answer.to.address : null
  const distance = answer.type === 'distanceGeo' ? answer.distance : null

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-medium text-text-primary">From address</p>
        <AddressFields prefix="from" defaultValue={from} />
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-text-primary">To address</p>
        <AddressFields prefix="to" defaultValue={to} />
      </div>
      <NumericField name="distance" label="Distance (km)" defaultValue={distance} required />
    </div>
  )
}
