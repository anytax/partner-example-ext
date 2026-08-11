import type { QuestionInput, QuestionAnswer } from '@/lib/anytax/types'
import { inputClass } from './shared'

type Input =
  | Extract<QuestionInput, { type: 'number' }>
  | Extract<QuestionInput, { type: 'amount' }>
type Answer =
  | Extract<QuestionAnswer, { type: 'number' }>
  | Extract<QuestionAnswer, { type: 'amount' }>
  | Extract<QuestionAnswer, { type: 'empty' }>

export function NumberInput({ input, answer }: { input: Input; answer: Answer }) {
  const value = answer.type === 'number' || answer.type === 'amount' ? answer.number : ''
  const isAmount = input.type === 'amount'

  return (
    <div className={isAmount ? 'flex items-center gap-2' : undefined}>
      {isAmount && <span className="text-sm font-medium text-text-secondary">€</span>}
      <input
        name="value"
        type="number"
        step={isAmount ? '0.01' : 'any'}
        required
        defaultValue={value}
        placeholder={input.placeholder?.en ?? (isAmount ? '0.00' : '')}
        className={inputClass}
      />
    </div>
  )
}
