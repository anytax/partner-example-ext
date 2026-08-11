import type { QuestionInput, QuestionAnswer } from '@/lib/anytax/types'

type Input = Extract<QuestionInput, { type: 'multiSelect' }>
type Answer =
  | Extract<QuestionAnswer, { type: 'multiSelect' }>
  | Extract<QuestionAnswer, { type: 'empty' }>

export function MultiSelectInput({ input, answer }: { input: Input; answer: Answer }) {
  const selectedUUIDs =
    answer.type === 'multiSelect' ? answer.selected.map((s) => s.uuid) : []

  return (
    <div className="flex flex-col gap-2">
      {input.options.map((opt) => (
        <label
          key={opt.uuid}
          className="flex cursor-pointer items-center gap-2 text-sm text-text-primary"
        >
          <input
            type="checkbox"
            name="value"
            value={opt.uuid}
            defaultChecked={selectedUUIDs.includes(opt.uuid)}
            className="accent-brand-dark"
          />
          {opt.label.en}
        </label>
      ))}
    </div>
  )
}
