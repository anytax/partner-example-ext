import type { QuestionInput, QuestionAnswer } from '@/lib/anytax/types'
import { inputClass, labelClass } from './shared'

type Input =
  | Extract<QuestionInput, { type: 'date' }>
  | Extract<QuestionInput, { type: 'dateRange' }>
type Answer =
  | Extract<QuestionAnswer, { type: 'date' }>
  | Extract<QuestionAnswer, { type: 'dateRange' }>
  | Extract<QuestionAnswer, { type: 'empty' }>

export function DateInput({ input, answer }: { input: Input; answer: Answer }) {
  if (input.type === 'dateRange') {
    const start = answer.type === 'dateRange' ? answer.start : ''
    const end = answer.type === 'dateRange' ? answer.end : ''
    return (
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <label className={labelClass}>From</label>
          <input name="start" type="date" required defaultValue={start} className={inputClass} />
        </div>
        <div className="flex-1">
          <label className={labelClass}>To</label>
          <input name="end" type="date" required defaultValue={end} className={inputClass} />
        </div>
      </div>
    )
  }

  const date = answer.type === 'date' ? answer.date : ''
  return (
    <input
      name="value"
      type="date"
      required
      defaultValue={date}
      min={input.validation?.dateLimitMin}
      max={input.validation?.dateLimitMax}
      className={inputClass}
    />
  )
}
