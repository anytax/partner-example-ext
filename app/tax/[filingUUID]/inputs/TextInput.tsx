import type { QuestionInput, QuestionAnswer } from '@/lib/anytax/types'
import { inputClass } from './shared'

type Input = Extract<QuestionInput, { type: 'text' }>
type Answer = Extract<QuestionAnswer, { type: 'text' }> | Extract<QuestionAnswer, { type: 'empty' }>

export function TextInput({ input, answer }: { input: Input; answer: Answer }) {
  const value = answer.type === 'text' ? answer.text : ''
  return (
    <input
      name="value"
      type="text"
      required
      defaultValue={value}
      placeholder={input.placeholder?.en ?? ''}
      className={inputClass}
    />
  )
}
