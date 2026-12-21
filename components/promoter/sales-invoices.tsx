"use client"

import { useEffect, useState } from "react"
import { cancelInvoice, downloadInvoicePdf, getEventInvoices, markInvoicePaid, type InvoiceResponse, type SalesInvoiceStatus } from "@/lib/api/finance"
import { InvoiceModal } from "@/components/promoter/invoice-modal"
import { EDITORIAL_BTN, EDITORIAL_CARD, SkeletonBlock, editorialStatusBadge } from "@/components/ui/editorial"
import { eur } from "@/lib/promoter/expenses"
import { errorMessage, toast } from "@/lib/toast"

const STATUS: Record<SalesInvoiceStatus, { label: string; tone: Parameters<typeof editorialStatusBadge>[0] }> = {
  DRAFT: { label: "Borrador", tone: "neutral" },
  ISSUED: { label: "Por cobrar", tone: "info" },
  PAID: { label: "Cobrada", tone: "success" },
  CANCELLED: { label: "Anulada", tone: "neutral" },
}
const ACTION = "text-sm font-medium text-black underline underline-offset-4 hover:text-black/65 disabled:opacity-50"

/** Facturas que emite la promotora (patrocinios, colaboraciones…), no las que recibe. */
export function SalesInvoices({ eventId }: { eventId: string }) {
  const [invoices, setInvoices] = useState<InvoiceResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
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

  const date = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })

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
                <p className="font-bold">{inv.recipientName} · {eur(inv.total, inv.currency)}</p>
                <p className="text-black/65">Emitida el {date(inv.issueDate)} · vence el {date(inv.dueDate)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <span className={editorialStatusBadge(STATUS[inv.status].tone)}>{STATUS[inv.status].label}</span>
                <button type="button" className={ACTION} onClick={() => downloadInvoicePdf(inv.id, inv.recipientName).catch((e) => toast.error(errorMessage(e)))}>PDF</button>
                {inv.status === "ISSUED" && (
                  <>
                    <button type="button" className={ACTION} disabled={busy === inv.id} onClick={() => run(inv.id, markInvoicePaid)}>Marcar cobrada</button>
                    <button type="button" className={ACTION} disabled={busy === inv.id}
                      onClick={() => window.confirm(`¿Anular la factura de ${inv.recipientName}?`) && run(inv.id, cancelInvoice)}>
                      Anular
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {creating && (
        <InvoiceModal eventId={eventId} onClose={() => setCreating(false)} onCreated={(inv) => setInvoices((prev) => [inv, ...(prev ?? [])])} />
      )}
    </section>
  )
}
