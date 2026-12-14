// ─── Shared primitives ────────────────────────────────────────────────────────

export interface TranslationDto {
  en: string
  de: string
}

export interface OptionItem {
  uuid: string
  label: TranslationDto
}

export interface DropdownOptionItem {
  id: string
  label: TranslationDto
  value: string
}

export interface SelectedOption {
  uuid: string
  label: TranslationDto
}

export interface AddressValue {
  street: string
  houseNumber: string
  houseNumberSuffix: string | null
  zipCode: string
  city: string
  state: string
  country: string
  /** Optional code from `GET /api/v1/countries`; when sent, `country` comes back as that country's catalogue name. */
  countryCode?: string
  extraInfo: string | null
}

export interface GeoLocation {
  lat: number | null
  lng: number | null
  address: AddressValue
  geoPlaceAddress: unknown
}

// ─── Validation helpers ────────────────────────────────────────────────────────

export interface BinaryInputValidation {
  yes: { uuid: string }
  no: { uuid: string }
}

export interface NumberValidation {
  min?: number
  max?: number
  isPercentage?: boolean
  validationMode?: string
}

export interface TextValidation {
  validationPreset?: 'iban' | 'bic' | 'taxId' | 'taxNumber'
  pattern?: string
  min?: number
  max?: number
  validationMode?: string
  validationRegex?: string
  isValidationEnabled?: boolean
}

export interface DatePickerValidation {
  validationMode?: string
  dateLimitMin?: string
  dateLimitMax?: string
}

export interface InfoInputValidation {
  continuable: boolean
}

export interface MultiSelectValidation {
  noneOption: string | null
}

// ─── Input types (as received in question.input) ──────────────────────────────

export type QuestionInput =
  | { type: 'text'; placeholder?: TranslationDto | null; validation?: TextValidation }
  | { type: 'number'; placeholder?: TranslationDto | null; validation?: NumberValidation }
  | { type: 'amount'; placeholder?: TranslationDto | null; validation?: NumberValidation }
  | { type: 'binary'; validation: BinaryInputValidation }
  | { type: 'choice'; options: OptionItem[] }
  | { type: 'multiSelect'; options: OptionItem[]; validation?: MultiSelectValidation }
  | { type: 'date'; validation?: DatePickerValidation }
  | { type: 'dateRange'; validation?: DatePickerValidation }
  | { type: 'address' }
  | { type: 'distanceGeo' }
  | { type: 'info'; validation: InfoInputValidation }
  | { type: 'dropdown'; options: DropdownOptionItem[] }
  | { type: 'wageTax'; taxYear: number }
  | { type: 'capitalIncome' }
  | { type: 'eur'; taxYear: number }
  | { type: 'instances' }
  | { type: 'addAnother' }

// ─── Answer types (as received from API) ─────────────────────────────────────

export type QuestionAnswer =
  | { type: 'text'; text: string }
  | { type: 'number'; number: number }
  | { type: 'amount'; number: number }
  | { type: 'binary'; selected: boolean }
  | { type: 'choice'; selected: SelectedOption | null }
  | { type: 'multiSelect'; selected: SelectedOption[] }
  | { type: 'date'; date: string }
  | { type: 'dateRange'; start: string; end: string }
  | { type: 'address'; address: AddressValue; geoPlaceAddress: unknown }
  | { type: 'distanceGeo'; distance: number; from: GeoLocation; to: GeoLocation }
  | { type: 'info'; acknowledged: boolean }
  | { type: 'dropdown'; selectedValue: string }
  | { type: 'instances'; value: number }
  | { type: 'addAnother'; added: boolean }
  | ({ type: 'wageTax' } & Record<string, unknown>)
  | ({ type: 'capitalIncome' } & Record<string, unknown>)
  | EurAnswer
  | { type: 'empty' }

// ─── Submit value types (as sent to PUT /answer) ──────────────────────────────
// Binary/choice/multiSelect send UUIDs (not resolved labels like in responses).

export type SubmitValue =
  | { type: 'text'; text: string }
  | { type: 'number'; number: number }
  | { type: 'amount'; number: number }
  | { type: 'binary'; selected: string }
  | { type: 'choice'; selected: string }
  | { type: 'multiSelect'; selected: string[] }
  | { type: 'date'; date: string }
  | { type: 'dateRange'; start: string; end: string }
  | { type: 'address'; address: AddressValue; geoPlaceAddress: null }
  | { type: 'distanceGeo'; distance: number; from: GeoLocation; to: GeoLocation }
  | { type: 'info'; acknowledged: true }
  | { type: 'dropdown'; selectedValue: string }
  | { type: 'instances'; value: number }
  | { type: 'addAnother'; added: boolean }
  | ({ type: 'wageTax' } & Record<string, unknown>)
  | ({ type: 'capitalIncome' } & Record<string, unknown>)
  | EurAnswer

// ─── Anlage EÜR ───────────────────────────────────────────────────────────────

/**
 * The Anlage EÜR is one structured answer: business details, amounts by EÜR
 * category code, year-end allowances, assets and optional sections (see
 * `EurAnswerDto` in the API reference). It stays a `draft` until every
 * allowance is answered; only then does the API accept `complete`.
 */
export type EurAnswer = { type: 'eur'; status: 'draft' | 'complete' } & Record<string, unknown>

/** The part of `POST /api/v1/eur/{filingUUID}/preview` this demo shows. */
export interface EurPreview {
  totals: { income: number; expenses: number; profit: number }
  /** Codes that still block `status: "complete"`, e.g. `commute_unanswered`. */
  blockers: string[]
  canComplete: boolean
}

// ─── Question ─────────────────────────────────────────────────────────────────

export interface QuestionDisplay {
  text: TranslationDto
  subtitle?: TranslationDto | null
  tooltip?: TranslationDto | null
}

export interface QuestionStatus {
  answered: boolean
  complete: boolean
  /**
   * Tax year this answer was pre-filled from (e.g. "y2025"). Present only while
   * the answer is pre-filled and not yet confirmed; cleared once the user
   * confirms or edits. Mutually exclusive with `prefilledFromPartner`.
   */
  prefilledFromYear?: string
  /**
   * Slug of the partner whose prefill populated this answer. Present only while
   * pre-filled and not yet confirmed; cleared once the user confirms or edits.
   * Mutually exclusive with `prefilledFromYear`.
   */
  prefilledFromPartner?: string
  /** Set while the answer holds an unconfirmed value imported from ELSTER. */
  prefilledFromElster?: boolean
}

export interface QuestionNavigation {
  section?: { uuid: string; name: TranslationDto } | null
  subsection?: { uuid: string; name: TranslationDto } | null
}

export interface Question {
  uuid: string
  name: TranslationDto
  display: QuestionDisplay
  input: QuestionInput
  answer: QuestionAnswer
  status: QuestionStatus
  /** Cross-validation messages for the current answer (absent when none apply). */
  validation?: {
    errorMessage?: TranslationDto | null
    warningMessage?: TranslationDto | null
  }
  isCategoryQuestion: boolean
  navigation?: QuestionNavigation
}

// ─── Navigation / sections ────────────────────────────────────────────────────

export interface NavSection {
  uuid: string
  name: TranslationDto
  progress: number
  completed: boolean
  enabled: boolean
  subsections?: NavSection[]
}

export interface SectionQuestion {
  uuid: string
  name: TranslationDto
  display: { text: TranslationDto }
  status: { answered: boolean }
  isCategoryQuestion: boolean
}

// ─── API response shapes ──────────────────────────────────────────────────────

export interface PutAnswerResult {
  nextQuestion?: Question
}

export interface OneMoreResult {
  success: boolean
  question: Question | null
}

// ─── Filing status ────────────────────────────────────────────────────────────

export type FilingStatus =
  | 'inProgress'
  | 'prepared'
  | 'identityVerified'
  | 'inReview'
  | 'submitted'
  | 'processed'
  | 'deleted'

export interface FilingResponse {
  uuid: string
  status: FilingStatus
  statusChangedAt: string
  completed: boolean
  year: number
  isJointFiling: boolean
  firstNamePersonA: string | null
  lastNamePersonA: string | null
  firstNamePersonB: string | null
  lastNamePersonB: string | null
  scenario: {
    uuid: string
    name: TranslationDto | null
    description: TranslationDto | null
    year: number
  }
  createdAt: string
  updatedAt: string
  /** Whether the cross-year prefill prompt has been dismissed (declined or applied). */
  prefillPromptDismissed: boolean
}

// ─── Identity verification ────────────────────────────────────────────────────

export type IdentityVerificationStatus = 'unverified' | 'verified' | 'pending' | 'rejected'
