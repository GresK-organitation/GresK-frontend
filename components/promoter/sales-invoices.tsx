"use client"

import { useEffect, useState } from "react"
import { downloadInvoicePdf, getEventInvoices, markInvoicePaid } from "@/lib/api/finance"
import type { InvoiceResponse, SalesInvoiceStatus } from "@/lib/api/types/finance"
import { InvoiceModal } from "@/components/promoter/invoice-modal"
import { RectifyInvoiceModal } from "@/components/promoter/rectify-invoice-modal"
import { EDITORIAL_BTN, EDITORIAL_CARD, SkeletonBlock, editorialStatusBadge } from "@/components/ui/editorial"
import { eur } from "@/lib/promoter/expenses"
import { errorMessage, toast } from "@/lib/toast"

const STATUS: Record<SalesInvoiceStatus, { label: string; tone: Parameters<typeof editorialStatusBadge>[0] }> = {
  ISSUED: { label: "Por cobrar", tone: "info" },
  PAID: { label: "Cobrada", tone: "success" },
  CANCELLED: { label: "Anulada", tone: "neutral" },
}
/** Una rectificativa solo queda pendiente si la factura ya estaba cobrada: hay que devolver el dinero. */
const RECTIFYING_LABEL: Record<SalesInvoiceStatus, string> = { ISSUED: "Por devolver", PAID: "Devuelta", CANCELLED: "Rectificativa" }
const ACTION = "text-sm font-medium text-black underline underline-offset-4 hover:text-black/65 disabled:opacity-50"

/** Facturas que emite la promotora (patrocinios, colaboraciones…), no las que recibe. */
export function SalesInvoices({ eventId, onChanged }: {
  eventId: string
  /** Se ha emitido o anulado una: cambian los ingresos del concierto. */
  onChanged?: () => void
}) {
  const [invoices, setInvoices] = useState<InvoiceResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [rectifying, setRectifying] = useState<InvoiceResponse | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getEventInvoices(eventId)
      .then((r) => !cancelled && setInvoices(r))
      .catch((e) => !cancelled && setError(errorMessage(e, "No se pudieron cargar tus facturas.")))
    return () => { cancelled = true }
  }, [eventId])

  async function run(id: string, action: (id: string) => Promise<InvoiceResponse>) {
    setBusy(id)
    try {
      const updated = await action(id)
      setInvoices((prev) => prev && prev.map((i) => (i.id === id ? updated : i)))
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  /** Al rectificar cambian dos facturas: la nueva y la anulada. */
  function reload() {
    onChanged?.()
    getEventInvoices(eventId).then(setInvoices).catch((e) => toast.error(errorMessage(e, "No se pudieron cargar tus facturas.")))
  }

  const rectified = new Set(invoices?.map((i) => i.rectification?.invoiceId))
  const date = (iso: string | null) => iso === null ? "—" : new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-black">Facturas que emites</h2>
          <p className="text-sm text-black/70">Patrocinios, colaboraciones y otros cobros de esta producción.</p>
        </div>
        <button type="button" onClick={() => setCreating(true)} className={EDITORIAL_BTN}>Nueva factura</button>
      </div>

      {error ? (
        <p className="border border-[#FF3B00] bg-white px-4 py-3 text-sm text-black">{error}</p>
      ) : !invoices ? (
        <SkeletonBlock className="h-20" />
      ) : invoices.length === 0 ? (
        <p className={`px-4 py-5 text-sm text-black/70 ${EDITORIAL_CARD}`}>No has emitido ninguna factura.</p>
      ) : (
        <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
          {invoices.map((inv) => (
            <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-black">
              <div>
                <p className="font-bold">{inv.invoiceNumber} · {inv.recipient.name} · {eur(inv.total, inv.currency)}</p>
                <p className="text-black/65">Emitida el {date(inv.issueDate)} · vence el {date(inv.dueDate)}</p>
                {inv.rectification && <p className="text-black/65">Rectifica la {inv.rectification.invoiceNumber}: {inv.rectification.reason}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <span className={editorialStatusBadge(STATUS[inv.status].tone)}>{inv.rectification ? RECTIFYING_LABEL[inv.status] : STATUS[inv.status].label}</span>
                <button type="button" className={ACTION} onClick={() => downloadInvoicePdf(inv).catch((e) => toast.error(errorMessage(e)))}>PDF</button>
                {inv.status === "ISSUED" && (
                  <button type="button" className={ACTION} disabled={busy === inv.id} onClick={() => run(inv.id, markInvoicePaid)}>
                    {inv.rectification ? "Marcar devuelta" : "Marcar cobrada"}
                  </button>
                )}
                {inv.status !== "CANCELLED" && !inv.rectification && !rectified.has(inv.id) && (
                  <button type="button" className={ACTION} disabled={busy === inv.id} onClick={() => setRectifying(inv)}>Anular</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {rectifying && <RectifyInvoiceModal invoice={rectifying} onClose={() => setRectifying(null)} onRectified={reload} />}
      {creating && (
        <InvoiceModal eventId={eventId} onClose={() => setCreating(false)} onCreated={(inv) => { setInvoices((prev) => [inv, ...(prev ?? [])]); onChanged?.() }} />
      )}
    </section>
  )
}
