import type { QuestionInput, QuestionAnswer } from '@/lib/anytax/types'

type Input = Extract<QuestionInput, { type: 'choice' }>
type Answer = Extract<QuestionAnswer, { type: 'choice' }> | Extract<QuestionAnswer, { type: 'empty' }>

export function ChoiceInput({ input, answer }: { input: Input; answer: Answer }) {
  const selectedUUID = answer.type === 'choice' ? answer.selected?.uuid ?? null : null

  return (
    <div className="flex flex-col gap-2">
      {input.options.map((opt) => (
        <label
          key={opt.uuid}
          className="flex cursor-pointer items-center gap-2 text-sm text-text-primary"
        >
          <input
            type="radio"
            name="value"
            value={opt.uuid}
            required
            defaultChecked={selectedUUID === opt.uuid}
            className="accent-brand-dark"
          />
          {opt.label.en}
        </label>
      ))}
    </div>
  )
}
