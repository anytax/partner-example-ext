import type { QuestionInput, QuestionAnswer } from '@/lib/anytax/types'
import { inputClass } from './shared'

type Input = Extract<QuestionInput, { type: 'dropdown' }>
type Answer =
  | Extract<QuestionAnswer, { type: 'dropdown' }>
  | Extract<QuestionAnswer, { type: 'empty' }>

export function DropdownInput({ input, answer }: { input: Input; answer: Answer }) {
  const selectedValue = answer.type === 'dropdown' ? answer.selectedValue : ''

  return (
    <select name="value" required defaultValue={selectedValue} className={inputClass}>
      <option value="" disabled>
        Select an option…
      </option>
      {input.options.map((opt) => (
        <option key={opt.id} value={opt.value}>
          {opt.label.en}
        </option>
      ))}
    </select>
  )
}
