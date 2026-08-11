import type { QuestionInput, QuestionAnswer } from '@/lib/anytax/types'

type Input = Extract<QuestionInput, { type: 'binary' }>
type Answer = Extract<QuestionAnswer, { type: 'binary' }> | Extract<QuestionAnswer, { type: 'empty' }>

export function BinaryInput({ input, answer }: { input: Input; answer: Answer }) {
  const { yes, no } = input.validation
  const selectedBool = answer.type === 'binary' ? answer.selected : null
  const selectedUUID =
    selectedBool === true ? yes.uuid : selectedBool === false ? no.uuid : null

  return (
    <div className="flex gap-6">
      {([{ uuid: yes.uuid, label: 'Yes' }, { uuid: no.uuid, label: 'No' }] as const).map(
        ({ uuid, label }) => (
          <label
            key={uuid}
            className="flex cursor-pointer items-center gap-2 text-sm text-text-primary"
          >
            <input
              type="radio"
              name="value"
              value={uuid}
              required
              defaultChecked={selectedUUID === uuid}
              className="accent-brand-dark"
            />
            {label}
          </label>
        ),
      )}
    </div>
  )
}
