import type { QuestionInput, QuestionAnswer } from '@/lib/anytax/types'
import { NumericField, TextField, inputClass, labelClass } from './shared'

type Input = Extract<QuestionInput, { type: 'wageTax' }>
type Answer =
  | Extract<QuestionAnswer, { type: 'wageTax' }>
  | Extract<QuestionAnswer, { type: 'empty' }>

const TAX_CLASSES = ['I', 'II', 'III', 'IV', 'V', 'VI'] as const

export function WageTaxInput({ input, answer }: { input: Input; answer: Answer }) {
  const { taxYear } = input
  const ex = answer.type === 'wageTax' ? answer : {} as Record<string, unknown>

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Tax class *</label>
          <select
            name="taxClass"
            required
            defaultValue={(ex.taxClass as string) ?? ''}
            className={inputClass}
          >
            <option value="" disabled>Select…</option>
            {TAX_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <NumericField
          name="grossWages"
          label="Gross wages (Line 3) *"
          defaultValue={ex.grossWages as number}
          required
        />
        <div>
          <label className={labelClass}>Period start (Line 1) *</label>
          <input
            name="certificationPeriodStart"
            type="date"
            required
            defaultValue={(ex.certificationPeriodStart as string) ?? ''}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Period end (Line 1) *</label>
          <input
            name="certificationPeriodEnd"
            type="date"
            required
            defaultValue={(ex.certificationPeriodEnd as string) ?? ''}
            className={inputClass}
          />
        </div>
      </div>

      <details>
        <summary className="cursor-pointer text-sm text-text-secondary transition-colors hover:text-text-primary">
          Optional fields (tax year {taxYear})
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <TextField name="periodsWithoutWage" label="Periods without wage (Line 2)" defaultValue={ex.periodsWithoutWage as string} />
          <NumericField name="incomeTaxWithheld" label="Income tax withheld (Line 4)" defaultValue={ex.incomeTaxWithheld as number} />
          <NumericField name="solidaritySurcharge" label="Solidarity surcharge (Line 5)" defaultValue={ex.solidaritySurcharge as number} />
          <NumericField name="churchTax" label="Church tax (Line 6)" defaultValue={ex.churchTax as number} />
          <NumericField name="churchTaxSpouse" label="Church tax spouse (Line 7)" defaultValue={ex.churchTaxSpouse as number} />
          <NumericField name="pensionIncluded" label="Pension in line 3 (Line 8)" defaultValue={ex.pensionIncluded as number} />
          <NumericField name="pensionReducedTax" label="Reduced-tax pension (Line 9)" defaultValue={ex.pensionReducedTax as number} />
          {taxYear === 2024 && <NumericField name="multiYearCompensation" label="Multi-year compensation (Line 10)" defaultValue={ex.multiYearCompensation as number} />}
          {taxYear === 2024 && <NumericField name="taxOnReduced" label="Tax on lines 9+10 (Line 11)" defaultValue={ex.taxOnReduced as number} />}
          {taxYear === 2024 && <NumericField name="solzOnReduced" label="SolZ on lines 9+10 (Line 12)" defaultValue={ex.solzOnReduced as number} />}
          {taxYear === 2024 && <NumericField name="churchTaxOnReduced" label="Church tax on 9+10 (Line 13)" defaultValue={ex.churchTaxOnReduced as number} />}
          {taxYear === 2024 && <NumericField name="churchTaxSpouseReduced" label="Church tax spouse on 9+10 (Line 14)" defaultValue={ex.churchTaxSpouseReduced as number} />}
          <NumericField name="shortTimeAllowance" label="Short-time allowance (Line 15)" defaultValue={ex.shortTimeAllowance as number} />
          {taxYear === 2025 && <NumericField name="subsetShortTimeAllowance" label="Kurzarbeitergeld in Line 15 (Line 15a)" defaultValue={ex.subsetShortTimeAllowance as number} />}
          <NumericField name="taxFreeWagesDTA" label="Tax-free wages DTA (Line 16a)" defaultValue={ex.taxFreeWagesDTA as number} />
          <NumericField name="taxFreeWagesForeignRelief" label="Tax-free wages foreign (Line 16b)" defaultValue={ex.taxFreeWagesForeignRelief as number} />
          <NumericField name="commuteAllowanceTaxFree" label="Commute allowance tax-free (Line 17)" defaultValue={ex.commuteAllowanceTaxFree as number} />
          <NumericField name="commuteAllowanceFlat" label="Commute allowance flat (Line 18)" defaultValue={ex.commuteAllowanceFlat as number} />
          {taxYear === 2024 && <NumericField name="taxableCompensationMultiYear" label="Taxable multi-year comp. (Line 19)" defaultValue={ex.taxableCompensationMultiYear as number} />}
          {taxYear === 2025 && <NumericField name="taxableCompensationMultiYear" label="Severance / multi-year in line 3 (Line 10/19)" defaultValue={ex.taxableCompensationMultiYear as number} />}
          <NumericField name="mealSubsidy" label="Meal subsidies (Line 20)" defaultValue={ex.mealSubsidy as number} />
          <NumericField name="dualHouseholdSubsidy" label="Dual household (Line 21)" defaultValue={ex.dualHouseholdSubsidy as number} />
          <NumericField name="employerPension" label="Employer pension RV (Line 22a)" defaultValue={ex.employerPension as number} />
          <NumericField name="employerProfessionalPension" label="Employer occ. pension (Line 22b)" defaultValue={ex.employerProfessionalPension as number} />
          <NumericField name="employeePension" label="Employee pension RV (Line 23a)" defaultValue={ex.employeePension as number} />
          <NumericField name="employeeProfessionalPension" label="Employee occ. pension (Line 23b)" defaultValue={ex.employeeProfessionalPension as number} />
          <NumericField name="employerHealthInsurance" label="Employer health ins. KV (Line 24a)" defaultValue={ex.employerHealthInsurance as number} />
          <NumericField name="employerPrivateHealthInsurance" label="Employer private health (Line 24b)" defaultValue={ex.employerPrivateHealthInsurance as number} />
          <NumericField name="employerLongTermCare" label="Employer long-term care (Line 24c)" defaultValue={ex.employerLongTermCare as number} />
          <NumericField name="employeeHealthInsurance" label="Employee health ins. (Line 25)" defaultValue={ex.employeeHealthInsurance as number} />
          <NumericField name="employeeNursingCare" label="Employee nursing care (Line 26)" defaultValue={ex.employeeNursingCare as number} />
          <NumericField name="employeeUnemployment" label="Employee unemployment (Line 27)" defaultValue={ex.employeeUnemployment as number} />
          <NumericField name="privateHealthCareOrMinimum" label="Private health / minimum (Line 28)" defaultValue={ex.privateHealthCareOrMinimum as number} />
          <NumericField name="pensionAllowanceBase" label="Pension allowance base (Line 29)" defaultValue={ex.pensionAllowanceBase as number} />
          <NumericField name="pensionStartYear" label="Pension calendar year (Line 30)" defaultValue={ex.pensionStartYear as number} />
          <TextField name="pensionMonths" label="Pension months MM-MM (Line 31)" defaultValue={ex.pensionMonths as string} />
          <NumericField name="deathBenefit" label="Death benefit / severance (Line 32)" defaultValue={ex.deathBenefit as number} />
          <NumericField name="DTAturkey" label="DTA Turkey allowance (Line 34)" defaultValue={ex.DTAturkey as number} />
        </div>
      </details>
    </div>
  )
}
