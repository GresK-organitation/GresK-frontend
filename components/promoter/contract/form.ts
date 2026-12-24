/** Estado del formulario de contrato y reglas que comparten el alta y la ficha. */
import type {
  ContractClause,
  ContractLayout,
  ContractParty,
  ContractResponse,
  ContractType,
  PaymentTerm,
  UpdateContractRequest,
  WithholdingTaxType,
} from "@/lib/api/contracts"

export const TYPE_LABEL: Record<ContractType, string> = {
  PERFORMANCE: "Actuación",
  REPRESENTATION: "Representación",
  TICKETING: "Ticketing",
  PRIVATE_FESTIVAL: "Festival privado",
}

export const WITHHOLDING_LABEL: Record<WithholdingTaxType, string> = {
  NONE: "Sin retención",
  IRPF_DOMESTIC: "IRPF (nacional)",
  IRNR_NON_RESIDENT: "IRNR (no residente)",
  EU_REVERSE_CHARGE: "Inversión del sujeto pasivo (UE)",
}

export const hasPerformance = (type: ContractType) => type === "PERFORMANCE" || type === "PRIVATE_FESTIVAL"

export interface ContractForm {
  partyA: ContractParty
  partyB: ContractParty
  venue: string
  eventDate: string
  showTime: string
  duration: string
  feeAmount: string
  feeCurrency: string
  paymentTerms: PaymentTerm[]
  withholdingType: WithholdingTaxType
  withholdingRate: string
  withholdingReason: string
  clauses: ContractClause[]
  jurisdiction: string
  contractCity: string
  contractDate: string
  artistId: string
  riderId: string
  layout: ContractLayout | null
}

export const EMPTY_PARTY: ContractParty = {
  name: null, taxId: null, address: null, signatoryName: null,
  signatoryRole: null, email: null, country: null, taxResident: true,
}

export const emptyForm = (): ContractForm => ({
  partyA: { ...EMPTY_PARTY }, partyB: { ...EMPTY_PARTY },
  venue: "", eventDate: "", showTime: "", duration: "",
  feeAmount: "", feeCurrency: "EUR", paymentTerms: [],
  withholdingType: "NONE", withholdingRate: "", withholdingReason: "",
  clauses: [], jurisdiction: "", contractCity: "", contractDate: "",
  artistId: "", riderId: "", layout: null,
})

export function fromContract(c: ContractResponse): ContractForm {
  return {
    partyA: c.partyA ?? { ...EMPTY_PARTY },
    partyB: c.partyB ?? { ...EMPTY_PARTY },
    venue: c.performanceDetails?.venue ?? "",
    eventDate: c.performanceDetails?.eventDate ?? "",
    showTime: c.performanceDetails?.showTime ?? "",
    duration: c.performanceDetails?.durationMinutes?.toString() ?? "",
    feeAmount: c.feeAmount?.toString() ?? "",
    feeCurrency: c.feeCurrency ?? "EUR",
    paymentTerms: c.paymentTerms ?? [],
    withholdingType: c.withholdingTax?.type ?? "NONE",
    withholdingRate: c.withholdingTax?.ratePercentage?.toString() ?? "",
    withholdingReason: c.withholdingTax?.exemptionReason ?? "",
    clauses: c.clauses ?? [],
    jurisdiction: c.jurisdiction ?? "",
    contractCity: c.contractCity ?? "",
    contractDate: c.contractDate ?? "",
    artistId: c.linkedArtistId ?? "",
    riderId: c.linkedRiderId ?? "",
    layout: c.layout ?? null,
  }
}

export const toNumber = (s: string) => (Number.isFinite(parseFloat(s)) ? parseFloat(s) : null)

const cents = (n: number) => Math.round(n * 100) / 100

export function withheldAmount(form: ContractForm): number | null {
  const fee = toNumber(form.feeAmount)
  const rate = toNumber(form.withholdingRate)
  return form.withholdingType === "NONE" || fee === null || rate === null ? null : cents((fee * rate) / 100)
}

/** Mientras se escribe, el país puede tener una sola letra: hasta que esté entero no se envía. */
const sendable = (party: ContractParty): ContractParty => ({ ...party, country: party.country?.length === 2 ? party.country : null })

/** Cuerpo del PUT: reemplaza el contenido. La producción se vincula aparte, así que no va aquí. */
export function toPayload(form: ContractForm, type: ContractType): UpdateContractRequest {
  const perf = hasPerformance(type)
  return {
    partyA: sendable(form.partyA),
    partyB: sendable(form.partyB),
    perfVenue: perf ? form.venue || null : null,
    perfEventDate: perf ? form.eventDate || null : null,
    perfShowTime: perf ? form.showTime || null : null,
    perfDurationMinutes: perf ? toNumber(form.duration) : null,
    feeAmount: toNumber(form.feeAmount),
    feeCurrency: form.feeCurrency,
    paymentTerms: form.paymentTerms,
    withholdingTax: form.withholdingType === "NONE" ? null : {
      type: form.withholdingType,
      ratePercentage: toNumber(form.withholdingRate),
      taxBase: toNumber(form.feeAmount),
      withheldAmount: withheldAmount(form),
      exemptionReason: form.withholdingReason || null,
    },
    clauses: form.clauses.map((c, i) => ({ ...c, order: i + 1 })),
    jurisdiction: form.jurisdiction || null,
    contractCity: form.contractCity || null,
    contractDate: form.contractDate || null,
    linkedArtistId: form.artistId || null,
    linkedRiderId: form.riderId || null,
    layout: form.layout,
  }
}

export const paymentTotal = (terms: PaymentTerm[]) => cents(terms.reduce((n, t) => n + (Number(t.percentage) || 0), 0))

/** Lo imprescindible antes de dar el contrato por enviado. */
export function missingToSend(form: ContractForm, type: ContractType): string[] {
  const missing: (string | false)[] = [
    !form.partyA.name && "el nombre de tu empresa",
    !form.partyB.name && "el nombre de la contraparte",
    hasPerformance(type) && !form.eventDate && "la fecha de la actuación",
    hasPerformance(type) && !form.venue && "el recinto",
    hasPerformance(type) && toNumber(form.feeAmount) === null && "el caché",
    form.paymentTerms.length > 0 && paymentTotal(form.paymentTerms) !== 100 && "que los pagos sumen el 100 %",
    form.clauses.length === 0 && "al menos una cláusula",
    form.clauses.some((c) => !c.content.trim()) && "el texto de todas las cláusulas",
  ]
  return missing.filter((m): m is string => !!m)
}

/** Recomendable, pero no impide enviar. */
export function advisedToSend(form: ContractForm): string[] {
  const advised: (string | false)[] = [
    !form.partyA.taxId && "tu NIF/CIF",
    !form.partyB.taxId && "el NIF/CIF de la contraparte",
    !form.jurisdiction && "la jurisdicción",
  ]
  return advised.filter((m): m is string => !!m)
}

const EU = ["AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "FI", "FR", "GR", "HR", "HU", "IE", "IS", "IT", "LI",
  "LT", "LU", "LV", "MT", "NL", "NO", "PL", "PT", "RO", "SE", "SI", "SK"]

export interface WithholdingSuggestion { type: WithholdingTaxType; rate: string; why: string }

/**
 * Orientación a partir de la residencia y el tipo de NIF de la contraparte. No sustituye a la asesoría:
 * hay convenios, certificados y casos que la app no puede conocer.
 */
export function suggestWithholding(party: ContractParty): WithholdingSuggestion | null {
  const country = (party.country ?? "").toUpperCase()
  if (party.taxResident === false || (country && country !== "ES")) {
    if (!country) return null
    const eu = EU.includes(country)
    return { type: "IRNR_NON_RESIDENT", rate: eu ? "19" : "24", why: `no residente (${eu ? "UE o EEE" : "fuera de la UE"})` }
  }
  const taxId = (party.taxId ?? "").trim().toUpperCase()
  if (!taxId) return null
  // El NIF de una persona física empieza por número o por X, Y, Z.
  return /^[0-9XYZ]/.test(taxId)
    ? { type: "IRPF_DOMESTIC", rate: "15", why: "persona física residente" }
    : { type: "NONE", rate: "", why: "sociedad residente en España" }
}

export const PAYMENT_PLANS: { label: string; terms: [number, string][] }[] = [
  { label: "50 % + 50 %", terms: [[50, "Anticipo a la firma"], [50, "Resto tras la actuación"]] },
  { label: "30 % + 70 %", terms: [[30, "Anticipo a la firma"], [70, "Resto el día de la actuación"]] },
  { label: "100 % tras el show", terms: [[100, "Pago tras la actuación"]] },
]

export function money(amount: number, currency: string) {
  // Con separador de miles siempre, como en el PDF.
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: currency || "EUR", useGrouping: true }).format(amount)
}

export function longDate(iso: string) {
  return new Date(iso.length === 10 ? `${iso}T00:00:00` : iso)
    .toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })
}
