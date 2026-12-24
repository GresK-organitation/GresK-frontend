/** Qué ha cambiado en un contrato desde que se guardó una versión, dicho en frases cortas. */
import type { ContractType } from "@/lib/api/contracts"
import type { ContractVersion } from "@/lib/api/contract-versions"
import { hasPerformance, longDate, money, toNumber, WITHHOLDING_LABEL, type ContractForm } from "../../components/promoter/contract/form.ts"

const date = (iso: string | null) => (iso ? longDate(iso) : "")
const payments = (list: { percentage: number | null; description: string | null }[]) =>
  list.map((t) => `${t.percentage ?? 0} % ${t.description ?? ""}`.trim()).join(", ")

export function contractDifferences(version: ContractVersion, now: ContractForm, type: ContractType): string[] {
  const out: string[] = []
  const compare = (label: string, before: string | null | undefined, after: string | null | undefined) => {
    if ((before || "") !== (after || "")) out.push(`${label}: ${before || "vacío"} → ${after || "vacío"}`)
  }
  compare("Parte A", version.partyA?.name, now.partyA.name)
  compare("Contraparte", version.partyB?.name, now.partyB.name)
  compare("NIF de la contraparte", version.partyB?.taxId, now.partyB.taxId)
  if (hasPerformance(type)) {
    compare("Recinto", version.performanceDetails?.venue, now.venue)
    compare("Fecha", date(version.performanceDetails?.eventDate ?? null), date(now.eventDate))
    compare("Hora", version.performanceDetails?.showTime, now.showTime)
  }
  const fee = toNumber(now.feeAmount)
  compare("Caché", version.feeAmount === null ? "" : money(version.feeAmount, version.feeCurrency), fee === null ? "" : money(fee, now.feeCurrency))
  compare("Pagos", payments(version.paymentTerms), payments(now.paymentTerms))
  compare("Retención", WITHHOLDING_LABEL[version.withholdingTax?.type ?? "NONE"], WITHHOLDING_LABEL[now.withholdingType])
  // Las versiones antiguas no guardaban estos tres datos: si faltan todos, no se sabe si han cambiado.
  if (version.jurisdiction || version.contractCity || version.contractDate) {
    compare("Jurisdicción", version.jurisdiction, now.jurisdiction)
    compare("Ciudad de firma", version.contractCity, now.contractCity)
    compare("Fecha de firma", date(version.contractDate), date(now.contractDate))
  }

  const old = new Map(version.clauses.map((c) => [c.title, c.content]))
  for (const c of now.clauses) {
    const name = c.title || "sin título"
    if (!old.has(c.title)) out.push(`Cláusula añadida: ${name}`)
    else if (old.get(c.title) !== c.content) out.push(`Cláusula modificada: ${name}`)
    old.delete(c.title)
  }
  for (const title of old.keys()) out.push(`Cláusula quitada: ${title || "sin título"}`)
  return out
}
