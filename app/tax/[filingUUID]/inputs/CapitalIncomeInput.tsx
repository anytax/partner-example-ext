import type { QuestionAnswer } from '@/lib/anytax/types'
import { NumericField } from './shared'

type Answer =
  | Extract<QuestionAnswer, { type: 'capitalIncome' }>
  | Extract<QuestionAnswer, { type: 'empty' }>

export function CapitalIncomeInput({ answer }: { answer: Answer }) {
  const ex = answer.type === 'capitalIncome' ? answer : {} as Record<string, unknown>

  return (
    <div className="grid grid-cols-2 gap-3">
      <NumericField name="totalCapitalIncome" label="Total capital income" defaultValue={ex.totalCapitalIncome as number} required />
      <NumericField name="gainsFromShareSales" label="Gains from share sales" defaultValue={ex.gainsFromShareSales as number} required />
      <NumericField name="optionPremiumsAndForwardGains" label="Option premiums & forward gains" defaultValue={ex.optionPremiumsAndForwardGains as number} required />
      <NumericField name="protectedOldSharesGains" label="Protected old shares gains" defaultValue={ex.protectedOldSharesGains as number} required />
      <NumericField name="previousYearsAllowance" label="Previous years allowance" defaultValue={ex.previousYearsAllowance as number} required />
      <NumericField name="substituteAssessmentBasis" label="Substitute assessment basis" defaultValue={ex.substituteAssessmentBasis as number} required />
      <NumericField name="nonCompensatedLoss" label="Non-compensated loss" defaultValue={ex.nonCompensatedLoss as number} required />
      <NumericField name="nonCompensatedLossShares" label="Non-compensated loss (shares)" defaultValue={ex.nonCompensatedLossShares as number} required />
      <NumericField name="forwardTransactionLoss" label="Forward transaction loss" defaultValue={ex.forwardTransactionLoss as number} required />
      <NumericField name="specialLosses" label="Special losses" defaultValue={ex.specialLosses as number} required />
      <NumericField name="saversLumpSumUsed" label="Savers lump sum used" defaultValue={ex.saversLumpSumUsed as number} required />
      <NumericField name="capitalGainsTax" label="Capital gains tax" defaultValue={ex.capitalGainsTax as number} required />
      <NumericField name="solidaritySurcharge" label="Solidarity surcharge" defaultValue={ex.solidaritySurcharge as number} required />
      <NumericField name="churchTaxOnCapitalGains" label="Church tax on capital gains" defaultValue={ex.churchTaxOnCapitalGains as number} required />
      <NumericField name="foreignTaxesCredited" label="Foreign taxes credited" defaultValue={ex.foreignTaxesCredited as number} required />
      <NumericField name="foreignTaxCreditableNotCredited" label="Foreign tax creditable not credited" defaultValue={ex.foreignTaxCreditableNotCredited as number} required />
      <NumericField name="fictitiousForeignWithholding" label="Fictitious foreign withholding" defaultValue={ex.fictitiousForeignWithholding as number} required />
    </div>
  )
}
