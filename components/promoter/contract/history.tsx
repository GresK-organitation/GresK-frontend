"use client"

/** Qué ha pasado con el contrato, en lenguaje llano, y las versiones guardadas. */
import { useCallback, useEffect, useState } from "react"
import { EDITORIAL_BTN, EDITORIAL_CARD } from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { getContractAuditTrail, type ContractAuditEvent, type ContractType } from "@/lib/api/contracts"
import { createContractVersion, getContractVersions, type ContractVersion } from "@/lib/api/contract-versions"
import { errorMessage, loadFailed, toast } from "@/lib/toast"
import { hasPerformance, longDate, money, toNumber, type ContractForm } from "./form"
import { FIELD } from "./fields"

const ACTION_LABEL: Record<string, string> = {
  CREATED: "Contrato creado",
  UPDATED: "Contrato modificado",
  MARKED_SENT: "Marcado como enviado",
  SENT_BY_EMAIL: "Enviado por email",
  SHARE_LINK_REVOKED: "Enlace público anulado",
  REOPENED: "Vuelto a borrador",
  SENT_FOR_SIGNATURE: "Enviado a firma",
  ENVELOPE_DELIVERED: "Entregado al firmante",
  SIGNER_SIGNED: "Un firmante ha firmado",
  SIGNED: "Marcado como firmado",
  DECLINED: "Firma rechazada",
  VOIDED: "Anulado",
  ARCHIVED: "Archivado",
  CANCELLED: "Cancelado",
  PDF_GENERATED: "PDF generado",
  SIGNED_PDF_UPLOADED: "PDF firmado subido",
  SHARE_LINK_GENERATED: "Enlace público creado",
  VERSION_CREATED: "Versión guardada",
  CLONED: "Duplicado",
}

/** Diferencias entre una versión guardada y el contrato tal como está ahora. */
function differences(v: ContractVersion, now: ContractForm, type: ContractType): string[] {
  const out: string[] = []
  const compare = (label: string, before: string, after: string) => {
    if (before !== after) out.push(`${label}: ${before || "vacío"} → ${after || "vacío"}`)
  }
  compare("Parte A", v.partyA?.name ?? "", now.partyA.name ?? "")
  compare("Contraparte", v.partyB?.name ?? "", now.partyB.name ?? "")
  compare("NIF de la contraparte", v.partyB?.taxId ?? "", now.partyB.taxId ?? "")
  if (hasPerformance(type)) {
    compare("Recinto", v.performanceDetails?.venue ?? "", now.venue)
    compare("Fecha", v.performanceDetails?.eventDate ? longDate(v.performanceDetails.eventDate) : "", now.eventDate ? longDate(now.eventDate) : "")
    compare("Hora", v.performanceDetails?.showTime ?? "", now.showTime)
  }
  const fee = toNumber(now.feeAmount)
  const before = v.financialTerms?.feeAmount ?? null
  compare("Caché", before === null ? "" : money(before, v.financialTerms?.feeCurrency ?? "EUR"), fee === null ? "" : money(fee, now.feeCurrency))
  const terms = (list: { percentage: number; description: string }[]) => list.map((t) => `${t.percentage} % ${t.description}`).join(", ")
  compare("Pagos", terms(v.financialTerms?.paymentTerms ?? []), terms(now.paymentTerms))

  const old = new Map(v.clauses.map((c) => [c.title, c.content]))
  for (const c of now.clauses) {
    const name = c.title || "sin título"
    if (!old.has(c.title)) out.push(`Cláusula añadida: ${name}`)
    else if (old.get(c.title) !== c.content) out.push(`Cláusula modificada: ${name}`)
    old.delete(c.title)
  }
  for (const title of old.keys()) out.push(`Cláusula quitada: ${title || "sin título"}`)
  return out
}

export function ContractHistory({ contractId, form, type }: { contractId: string; form: ContractForm; type: ContractType }) {
  const [events, setEvents] = useState<ContractAuditEvent[] | null>(null)
  const [versions, setVersions] = useState<ContractVersion[]>([])
  const [comparing, setComparing] = useState<string | null>(null)
  const [summary, setSummary] = useState("")
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    getContractAuditTrail(contractId).then((e) => setEvents(e.slice().reverse())).catch(loadFailed("la actividad"))
    getContractVersions(contractId).then(setVersions).catch(loadFailed("las versiones"))
  }, [contractId])

  useEffect(load, [load])

  async function saveVersion() {
    setSaving(true)
    try {
      await createContractVersion(contractId, summary || undefined)
      setSummary("")
      load()
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo guardar la versión"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className={`space-y-3 p-5 ${EDITORIAL_CARD}`}>
        <p className="flex items-center gap-2 text-base font-black text-black">Versiones <HelpTip term="version" /></p>
        <div className="flex flex-wrap gap-2">
          <input value={summary} onChange={(e) => setSummary(e.target.value)} aria-label="Qué cambia" placeholder="Qué cambia (opcional)" className={`min-w-48 flex-1 ${FIELD}`} />
          <button type="button" onClick={saveVersion} disabled={saving} className={EDITORIAL_BTN}>Guardar versión</button>
        </div>
        {versions.length === 0 && <p className="text-sm text-black/65">Todavía no hay versiones guardadas.</p>}
        <ul className="divide-y divide-black/15">
          {versions.map((v) => {
            const diff = comparing === v.id ? differences(v, form, type) : null
            return (
              <li key={v.id} className="py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-black">
                    <strong>Versión {v.versionNumber}</strong> · {longDate(v.createdAt)}{v.changeSummary && ` · ${v.changeSummary}`}
                  </p>
                  <button type="button" onClick={() => setComparing(diff ? null : v.id)} aria-expanded={!!diff} className="text-sm font-semibold underline underline-offset-4">
                    {diff ? "Ocultar" : "Comparar con la actual"}
                  </button>
                </div>
                {diff && (
                  <ul className="mt-2 space-y-1 border-l-2 border-black pl-3 text-sm text-black">
                    {diff.length === 0 ? <li>Sin diferencias.</li> : diff.map((d, i) => <li key={i}>{d}</li>)}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <section className={`space-y-3 p-5 ${EDITORIAL_CARD}`}>
        <p className="text-base font-black text-black">Actividad</p>
        {events?.length === 0 && <p className="text-sm text-black/65">Sin actividad registrada.</p>}
        <ul className="divide-y divide-black/15">
          {events?.map((e, i) => (
            <li key={i} className="flex justify-between gap-3 py-2 text-sm text-black">
              <span>{ACTION_LABEL[e.action] ?? e.action}</span>
              <span className="shrink-0 text-black/65">{longDate(e.occurredAt)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
