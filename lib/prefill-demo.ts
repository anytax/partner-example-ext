import type { DemoProfile } from '@/lib/demo-user'

/**
 * The prefill payload both demos send: every field group the prefill endpoint
 * accepts. `personal` comes from the editable demo profile; `selfEmployment`
 * and `crypto` are described by the catalog below — typed, defaulted with the
 * same synthetic figures the API reference documents, and editable in the
 * PartnerPortal dashboard (edits live in a cookie).
 */

export type PrefillFieldType = 'string' | 'integer' | 'boolean' | 'enum-multi' | 'json'

export interface PrefillFieldSpec {
  key: string
  type: PrefillFieldType
  /** Allowed values for enum-multi fields. */
  enumValues?: readonly string[]
  /** Demo default; `undefined` means the field is omitted unless filled in. */
  default?: unknown
  /** Short note shown next to the field. */
  note?: string
  /** The API accepts this field on 2024 returns only. */
  year2024Only?: boolean
}

export const PREFILL_GROUP_CATALOG: Record<'selfEmployment' | 'crypto', readonly PrefillFieldSpec[]> = {
  selfEmployment: [
    { key: 'isSelfEmployed', type: 'boolean', default: true, note: 'gates the whole section' },
    { key: 'profession', type: 'string', default: 'Software Developer' },
    { key: 'businessName', type: 'string', default: 'Demo Digital Services' },
    { key: 'businessTaxNumber', type: 'string', default: '27/123/45678' },
    { key: 'revenue', type: 'integer', default: 85000 },
    { key: 'vatReceived', type: 'integer', default: 16150 },
    { key: 'vatRefund', type: 'integer', default: 500 },
    { key: 'costOfGoods', type: 'integer', default: 3000 },
    { key: 'externalServices', type: 'integer', default: 2000 },
    { key: 'rentCosts', type: 'integer', default: 6000 },
    { key: 'separateRoomCosts', type: 'integer', default: 1200 },
    { key: 'workFromHomeDays', type: 'integer', default: 120 },
    { key: 'phoneAndInternet', type: 'integer', default: 600 },
    { key: 'trainingCosts', type: 'integer', default: 500 },
    { key: 'accountingCosts', type: 'integer', default: 1200 },
    { key: 'marketingCosts', type: 'integer', default: 800 },
    { key: 'booksAndSoftware', type: 'integer', default: 350 },
    { key: 'businessInsurance', type: 'integer', default: 900 },
    { key: 'travelCosts', type: 'integer', default: 3000 },
    { key: 'hotelCosts', type: 'integer', default: 1500 },
    { key: 'mealCosts', type: 'integer', default: 800 },
    { key: 'carLeaseCosts', type: 'integer', default: 4800 },
    { key: 'otherCarCosts', type: 'integer', default: 600 },
    {
      key: 'equipmentItems',
      type: 'json',
      default: [{ cost: 1200, depreciationYears: 3 }, { cost: 450 }],
      note: 'array of { cost, depreciationYears? } — each becomes an instance',
    },
    {
      key: 'otherCosts',
      type: 'json',
      default: [{ description: 'Cloud hosting', amount: 2400 }],
      note: 'array of { description, amount }',
    },
  ],
  crypto: [
    {
      key: 'incomeTypes',
      type: 'enum-multi',
      enumValues: [
        'income_from_sale_of_crypto_assets',
        'capital_income_from_crypto',
        'recurring_income_from_crypto',
      ],
      default: [
        'income_from_sale_of_crypto_assets',
        'capital_income_from_crypto',
        'recurring_income_from_crypto',
      ],
    },
    { key: 'saleDescription', type: 'string', default: 'Demo crypto tax report' },
    { key: 'saleRevenue', type: 'integer', default: 125192, note: 'whole euros' },
    { key: 'saleAcquisitionCosts', type: 'integer', default: 131629, note: 'whole euros' },
    { key: 'capitalGainsDomestic', type: 'integer', default: 8000, note: 'whole euros' },
    { key: 'capitalGainsInternational', type: 'integer', default: 4000, note: 'whole euros' },
    {
      key: 'capitalGainsForwardProfit',
      type: 'integer',
      default: 12000,
      note: '2024 returns only',
      year2024Only: true,
    },
    {
      key: 'capitalGainsForwardLoss',
      type: 'integer',
      default: 3000,
      note: '2024 returns only',
      year2024Only: true,
    },
    { key: 'recurringDescription', type: 'string', default: 'Staking and lending rewards' },
    { key: 'recurringRevenue', type: 'integer', default: 690, note: 'whole euros' },
    {
      key: 'capitalIncomeTypes',
      type: 'enum-multi',
      enumValues: [
        'domestic_crypto_capital_income',
        'foreign_crypto_capital_income',
        'crypto_profit_from_forward_transactions',
        'crypto_loss_from_forward_transactions',
      ],
      // No default: when omitted, the API derives the selection from the
      // capital-gains fields — worth demonstrating.
      note: 'omit to let the API derive it',
    },
  ],
}

export type PrefillGroupName = keyof typeof PREFILL_GROUP_CATALOG
export type PrefillGroupValues = Record<string, unknown>

/** The demo defaults of a group, as a plain value object. */
export function defaultGroupValues(group: PrefillGroupName): PrefillGroupValues {
  const values: PrefillGroupValues = {}
  for (const field of PREFILL_GROUP_CATALOG[group]) {
    if (field.default !== undefined) values[field.key] = field.default
  }
  return values
}

function personalGroup(profile: DemoProfile): Record<string, unknown> {
  const personal: Record<string, unknown> = {
    firstName: profile.firstName,
    lastName: profile.lastName,
  }
  if (profile.dateOfBirth) personal.dateOfBirth = profile.dateOfBirth
  if (profile.taxId) personal.taxId = profile.taxId
  if (profile.iban) personal.iban = profile.iban
  if (profile.address) personal.address = profile.address
  return personal
}

export interface PrefillGroups {
  personal: Record<string, unknown>
  selfEmployment: PrefillGroupValues
  crypto: PrefillGroupValues
}

/**
 * Build the complete payload: profile-driven `personal`, plus the catalog
 * groups with any dashboard edits (`overrides`) layered over the defaults.
 * Fields the API only accepts on 2024 returns are stripped for other years.
 */
export function buildDemoPrefillPayload(
  profile: DemoProfile,
  year?: number,
  overrides?: Partial<Record<PrefillGroupName, PrefillGroupValues>>,
): PrefillGroups {
  const groups = {} as Record<PrefillGroupName, PrefillGroupValues>

  for (const group of Object.keys(PREFILL_GROUP_CATALOG) as PrefillGroupName[]) {
    const values = { ...(overrides?.[group] ?? defaultGroupValues(group)) }
    for (const field of PREFILL_GROUP_CATALOG[group]) {
      if (field.year2024Only && year !== 2024) delete values[field.key]
    }
    groups[group] = values
  }

  return {
    personal: personalGroup(profile),
    selfEmployment: groups.selfEmployment,
    crypto: groups.crypto,
  }
}
