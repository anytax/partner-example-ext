import type { QuestionAnswer } from '@/lib/anytax/types'
import { inputClass } from './shared'

type Answer =
  | Extract<QuestionAnswer, { type: 'instances' }>
  | Extract<QuestionAnswer, { type: 'empty' }>

export function InstancesInput({ answer }: { answer: Answer }) {
  const value = answer.type === 'instances' ? answer.value : ''

  return (
    <input
      name="value"
      type="number"
      step="1"
      min="0"
      required
      defaultValue={value}
      className={inputClass}
    />
  )
}
