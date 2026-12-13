'use client'

import { useState } from 'react'
import type { Question, QuestionInput as QInput, QuestionAnswer, SubmitValue } from '@/lib/anytax/types'
import { TextInput } from './inputs/TextInput'
import { NumberInput } from './inputs/NumberInput'
import { DateInput } from './inputs/DateInput'
import { BinaryInput } from './inputs/BinaryInput'
import { ChoiceInput } from './inputs/ChoiceInput'
import { MultiSelectInput } from './inputs/MultiSelectInput'
import { DropdownInput } from './inputs/DropdownInput'
import { AddressInput } from './inputs/AddressInput'
import { DistanceGeoInput } from './inputs/DistanceGeoInput'
import { InstancesInput } from './inputs/InstancesInput'
import { AddAnotherInput } from './inputs/AddAnotherInput'
import { WageTaxInput } from './inputs/WageTaxInput'
import { CapitalIncomeInput } from './inputs/CapitalIncomeInput'
import { EurInput, eurValue } from './inputs/EurInput'

// ─── buildValue ───────────────────────────────────────────────────────────────

export function buildValue(question: Question, formData: FormData): SubmitValue {
  const { input } = question
  const type = input.type

  switch (type) {
    case 'text':
      return { type, text: formData.get('value') as string }
    case 'number':
      return { type, number: Number(formData.get('value')) }
    case 'amount':
      return { type, number: Number(formData.get('value')) }
    case 'binary':
      return { type, selected: formData.get('value') as string }
    case 'date':
      return { type, date: formData.get('value') as string }
    case 'dateRange':
      return { type, start: formData.get('start') as string, end: formData.get('end') as string }
    case 'choice':
      return { type, selected: formData.get('value') as string }
    case 'multiSelect':
      return { type, selected: formData.getAll('value') as string[] }
    case 'dropdown':
      return { type, selectedValue: formData.get('value') as string }
    case 'address':
      return {
        type,
        address: {
          street: formData.get('street') as string,
          houseNumber: formData.get('houseNumber') as string,
          houseNumberSuffix: (formData.get('houseNumberSuffix') as string) || null,
          zipCode: formData.get('zipCode') as string,
          city: formData.get('city') as string,
          state: (formData.get('state') as string) || '',
          country: formData.get('country') as string,
          extraInfo: (formData.get('extraInfo') as string) || null,
        },
        geoPlaceAddress: null,
      }
    case 'distanceGeo': {
      const makeAddr = (pfx: string) => ({
        lat: null,
        lng: null,
        geoPlaceAddress: null,
        address: {
          street: formData.get(`${pfx}Street`) as string,
          houseNumber: formData.get(`${pfx}HouseNumber`) as string,
          houseNumberSuffix: (formData.get(`${pfx}HouseNumberSuffix`) as string) || null,
          zipCode: formData.get(`${pfx}ZipCode`) as string,
          city: formData.get(`${pfx}City`) as string,
          state: (formData.get(`${pfx}State`) as string) || '',
          country: formData.get(`${pfx}Country`) as string,
          extraInfo: null,
        },
      })
      return { type, distance: Number(formData.get('distance')), from: makeAddr('from'), to: makeAddr('to') }
    }
    case 'instances':
      return { type, value: Number(formData.get('value')) }
    case 'wageTax': {
      const taxYear = input.taxYear
      const v: Record<string, unknown> = { type, taxYear }
      const strFields = ['taxClass', 'certificationPeriodStart', 'certificationPeriodEnd', 'periodsWithoutWage', 'pensionMonths']
      const allFields = [
        'taxClass', 'certificationPeriodStart', 'certificationPeriodEnd', 'periodsWithoutWage',
        'grossWages', 'incomeTaxWithheld', 'solidaritySurcharge', 'churchTax', 'churchTaxSpouse',
        'pensionIncluded', 'pensionReducedTax', 'multiYearCompensation', 'taxOnReduced',
        'solzOnReduced', 'churchTaxOnReduced', 'churchTaxSpouseReduced', 'shortTimeAllowance',
        'subsetShortTimeAllowance', 'taxFreeWagesDTA', 'taxFreeWagesForeignRelief',
        'commuteAllowanceTaxFree', 'commuteAllowanceFlat', 'taxableCompensationMultiYear',
        'mealSubsidy', 'dualHouseholdSubsidy', 'employerPension', 'employerProfessionalPension',
        'employeePension', 'employeeProfessionalPension', 'employerHealthInsurance',
        'employerPrivateHealthInsurance', 'employerLongTermCare', 'employeeHealthInsurance',
        'employeeNursingCare', 'employeeUnemployment', 'privateHealthCareOrMinimum',
        'pensionAllowanceBase', 'pensionStartYear', 'pensionMonths', 'deathBenefit', 'DTAturkey',
      ]
      for (const f of allFields) {
        const raw = formData.get(f)
        if (raw !== null && raw !== '') {
          v[f] = strFields.includes(f) ? (raw as string) : Number(raw)
        }
      }
      return v as SubmitValue
    }
    case 'capitalIncome': {
      const fields = [
        'totalCapitalIncome', 'gainsFromShareSales', 'optionPremiumsAndForwardGains',
        'protectedOldSharesGains', 'previousYearsAllowance', 'substituteAssessmentBasis',
        'nonCompensatedLoss', 'nonCompensatedLossShares', 'forwardTransactionLoss',
        'specialLosses', 'saversLumpSumUsed', 'capitalGainsTax', 'solidaritySurcharge',
        'churchTaxOnCapitalGains', 'foreignTaxesCredited', 'foreignTaxCreditableNotCredited',
        'fictitiousForeignWithholding',
      ]
      const v: Record<string, unknown> = { type }
      for (const f of fields) {
        const raw = formData.get(f)
        v[f] = raw !== null && raw !== '' ? Number(raw) : 0
      }
      return v as SubmitValue
    }
    case 'eur':
      return eurValue(
        formData.get('eur') as string,
        formData.get('eurStatus') === 'complete' ? 'complete' : 'draft',
      )
    case 'info':
      return { type, acknowledged: true }
    default:
      return { type } as SubmitValue
  }
}

// ─── getDummyAnswer ───────────────────────────────────────────────────────────

function getDummyAnswer(question: Question): QuestionAnswer {
  const { input } = question
  const type = input.type
  const taxYear = input.type === 'wageTax' ? input.taxYear : 2024

  switch (type) {
    case 'text': return { type, text: 'Test value' }
    case 'number': return { type, number: 1000 }
    case 'amount': return { type, number: 1250.50 }
    case 'binary': return { type, selected: true }
    case 'date': return { type, date: `${taxYear}-06-15` }
    case 'dateRange': return { type, start: `${taxYear}-01-01`, end: `${taxYear}-12-31` }
    case 'choice': {
      const first = input.options[0]
      return { type, selected: first ? { uuid: first.uuid, label: first.label } : null }
    }
    case 'multiSelect': {
      const first = input.options[0]
      return { type, selected: first ? [{ uuid: first.uuid, label: first.label }] : [] }
    }
    case 'dropdown': {
      const first = input.options[0]
      return { type, selectedValue: first?.value ?? '' }
    }
    case 'address':
      return {
        type,
        address: { street: 'Musterstraße', houseNumber: '1', houseNumberSuffix: null, zipCode: '10115', city: 'Berlin', state: 'Berlin', country: 'Deutschland', extraInfo: null },
        geoPlaceAddress: null,
      }
    case 'distanceGeo':
      return {
        type,
        distance: 15,
        from: { lat: null, lng: null, geoPlaceAddress: null, address: { street: 'Hauptstraße', houseNumber: '1', houseNumberSuffix: null, zipCode: '10115', city: 'Berlin', state: 'Berlin', country: 'Deutschland', extraInfo: null } },
        to: { lat: null, lng: null, geoPlaceAddress: null, address: { street: 'Bahnhofstraße', houseNumber: '5', houseNumberSuffix: null, zipCode: '10243', city: 'Berlin', state: 'Berlin', country: 'Deutschland', extraInfo: null } },
      }
    case 'instances': return { type, value: 1 }
    case 'wageTax':
      return { type, taxClass: 'I', certificationPeriodStart: `${taxYear}-01-01`, certificationPeriodEnd: `${taxYear}-12-31`, grossWages: 52000, incomeTaxWithheld: 8500, solidaritySurcharge: 0 }
    case 'capitalIncome':
      return { type, totalCapitalIncome: 1000, gainsFromShareSales: 0, optionPremiumsAndForwardGains: 0, protectedOldSharesGains: 0, previousYearsAllowance: 0, substituteAssessmentBasis: 0, nonCompensatedLoss: 0, nonCompensatedLossShares: 0, forwardTransactionLoss: 0, specialLosses: 0, saversLumpSumUsed: 801, capitalGainsTax: 263, solidaritySurcharge: 14, churchTaxOnCapitalGains: 0, foreignTaxesCredited: 0, foreignTaxCreditableNotCredited: 0, fictitiousForeignWithholding: 0 }
    case 'eur':
      return {
        type,
        status: 'draft',
        business: {
          name: 'Demo Digital Services',
          activity: 'Softwareentwicklung',
          kind: 'freelancer',
          owner: 'person_a',
          closed: 'no',
          propertyWithdrawn: false,
          address: { street: 'Musterstraße', houseNumber: '12', zipCode: '10115', city: 'Berlin' },
        },
        kleinunternehmer: false,
        amounts: { se_revenue_vat_taxable: 62000, se_vat_collected: 11780, exp_telecom: 600 },
        commute: { declaredNone: true },
        homeOffice: { answer: 'no' },
        goodsTaken: { answer: 'no' },
      }
    default:
      return { type: 'empty' }
  }
}

// ─── Helpers to narrow answer type ───────────────────────────────────────────

function asAnswer<T extends QuestionAnswer['type']>(
  answer: QuestionAnswer,
  type: T,
): Extract<QuestionAnswer, { type: T }> | Extract<QuestionAnswer, { type: 'empty' }> {
  return (answer.type === type ? answer : { type: 'empty' }) as
    Extract<QuestionAnswer, { type: T }> | Extract<QuestionAnswer, { type: 'empty' }>
}

// ─── QuestionInput orchestrator ───────────────────────────────────────────────

export function QuestionInput({
  question,
  onAddAnother,
}: {
  question: Question
  onAddAnother: (added: boolean) => void
}) {
  const [fillKey, setFillKey] = useState(0)
  const [dummyAnswer, setDummyAnswer] = useState<QuestionAnswer | null>(null)

  const { input } = question
  const answer = dummyAnswer ?? question.answer
  const showFill = input.type !== 'info' && input.type !== 'addAnother'

  function fill() {
    setDummyAnswer(getDummyAnswer(question))
    setFillKey((k) => k + 1)
  }

  function renderInput(inp: QInput, ans: QuestionAnswer) {
    switch (inp.type) {
      case 'text':
        return <TextInput input={inp} answer={asAnswer(ans, 'text')} />
      case 'number':
      case 'amount':
        return <NumberInput input={inp} answer={asAnswer(ans, inp.type)} />
      case 'date':
      case 'dateRange':
        return <DateInput input={inp} answer={asAnswer(ans, inp.type)} />
      case 'binary':
        return <BinaryInput input={inp} answer={asAnswer(ans, 'binary')} />
      case 'choice':
        return <ChoiceInput input={inp} answer={asAnswer(ans, 'choice')} />
      case 'multiSelect':
        return <MultiSelectInput input={inp} answer={asAnswer(ans, 'multiSelect')} />
      case 'dropdown':
        return <DropdownInput input={inp} answer={asAnswer(ans, 'dropdown')} />
      case 'address':
        return <AddressInput answer={asAnswer(ans, 'address')} />
      case 'distanceGeo':
        return <DistanceGeoInput answer={asAnswer(ans, 'distanceGeo')} />
      case 'instances':
        return <InstancesInput answer={asAnswer(ans, 'instances')} />
      case 'addAnother':
        return <AddAnotherInput onChoice={onAddAnother} />
      case 'wageTax':
        return <WageTaxInput input={inp} answer={asAnswer(ans, 'wageTax')} />
      case 'capitalIncome':
        return <CapitalIncomeInput answer={asAnswer(ans, 'capitalIncome')} />
      case 'eur':
        return <EurInput answer={asAnswer(ans, 'eur')} />
      case 'info':
        return null
      default:
        return (
          <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Input type <strong>{(inp as { type: string }).type}</strong> is not yet supported.
          </p>
        )
    }
  }

  return (
    <div className="space-y-1.5">
      {showFill && (
        <button
          type="button"
          onClick={fill}
          className="text-xs text-text-tertiary underline underline-offset-2 transition-colors hover:text-text-secondary"
        >
          fill with dummy data
        </button>
      )}
      <div key={fillKey}>{renderInput(input, answer)}</div>
    </div>
  )
}
