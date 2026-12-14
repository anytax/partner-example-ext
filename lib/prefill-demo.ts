import type { DemoProfile } from '@/lib/demo-user'

/**
 * The prefill payload both demos send: every field group the prefill endpoint
 * accepts. `personal` comes from the editable demo profile; `eur` (the
 * Anlage EÜR from bookkeeping) and `crypto` are described by the catalog
 * below — typed, defaulted with synthetic figures, and editable in the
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

/** Replaced in `eur` values by the tax year of the return being prefilled. */
const YEAR_TOKEN = '{year}'

export const PREFILL_GROUP_CATALOG: Record<'eur' | 'crypto', readonly PrefillFieldSpec[]> = {
  eur: [
    {
      key: 'business',
      type: 'json',
      default: {
        name: 'Demo Digital Services',
        activity: 'Softwareentwicklung',
        kind: 'freelancer',
        owner: 'person_a',
        closed: 'no',
        propertyWithdrawn: false,
        address: { street: 'Musterstraße', houseNumber: '12', zipCode: '10115', city: 'Berlin' },
      },
      note: 'needs a full address or a taxNumber; activity max. 25 characters',
    },
    { key: 'kleinunternehmer', type: 'boolean', default: false, note: 'decides which amount codes count' },
    {
      key: 'amounts',
      type: 'json',
      default: {
        se_revenue_vat_taxable: 85000,
        se_vat_collected: 16150,
        inc_vat_refund: 500,
        exp_materials: 3000,
        exp_subcontractors: 2000,
        exp_rent_business: 6000,
        exp_it_software: 2400,
        exp_telecom: 600,
        exp_training: 500,
        exp_legal_tax_advisory: 1200,
        exp_advertising: 800,
        exp_office_supplies: 350,
        exp_fees_insurance: 900,
        exp_public_transport: 3000,
        exp_travel_overnight: 1500,
        ent_clients: 800,
        se_input_vat: 1450,
        exp_vat_paid_tax_office: 14200,
      },
      note: 'annual totals by EÜR category code; calculated codes are never sent',
    },
    { key: 'commute', type: 'json', default: { declaredNone: true } },
    {
      key: 'homeOffice',
      type: 'json',
      default: { answer: 'yes', room: 'no', otherWorkplace: 'no', daysYear: 120 },
    },
    { key: 'goodsTaken', type: 'json', default: { answer: 'no' } },
    {
      key: 'assets',
      type: 'json',
      default: [
        {
          id: 'laptop',
          equipmentClass: 'computer_hardware',
          origin: 'new',
          description: 'Laptop',
          purchaseDate: `${YEAR_TOKEN}-03-14`,
          cost: 1200,
          usefulLifeYears: 3,
          businessPct: 100,
        },
        {
          id: 'chair',
          equipmentClass: 'office_furniture',
          origin: 'new',
          description: 'Office chair',
          purchaseDate: `${YEAR_TOKEN}-06-02`,
          cost: 450,
        },
      ],
      note: `each needs a unique id and an origin; ${YEAR_TOKEN} becomes the tax year of the return`,
    },
    {
      key: 'trips',
      type: 'json',
      default: [{ countryEn: null, fullDays: 2, partialDays: 4 }],
      note: 'countryEn null = Germany',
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
  eur: PrefillGroupValues
  crypto: PrefillGroupValues
}

/** The demo's best guess when a caller does not know the return's year: the year that just ended. */
const lastCalendarYear = () => new Date().getFullYear() - 1

/**
 * Build the complete payload: profile-driven `personal`, plus the catalog
 * groups with any dashboard edits (`overrides`) layered over the defaults.
 * Fields the API only accepts on 2024 returns are stripped for other years,
 * and `{year}` in the `eur` values becomes the return's tax year.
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

  const eur = JSON.parse(
    JSON.stringify(groups.eur).replaceAll(YEAR_TOKEN, String(year ?? lastCalendarYear())),
  ) as PrefillGroupValues

  return {
    personal: personalGroup(profile),
    eur,
    crypto: groups.crypto,
  }
}
