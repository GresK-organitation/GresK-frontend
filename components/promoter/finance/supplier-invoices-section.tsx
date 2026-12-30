"use client"

import { useState } from "react"
import { ShieldAlert, Truck, AlertCircle } from "lucide-react"
import { validateSupplierInvoice, disputeSupplierInvoice, markSupplierInvoicePaid } from "@/lib/api/finance"
import type { CostLine, SupplierInvoiceResponse } from "@/lib/api/types/finance"
import { EDITORIAL_CARD, SectionHeading } from "@/components/ui/editorial"
import { SupplierInvoiceModal } from "@/components/promoter/supplier-invoice-modal"
import { BADGE_ALERT, BADGE_NEUTRAL, BADGE_OUTLINE, BADGE_SOLID, EMPTY_TEXT, ICON_BTN, SMALL_BTN, formatDate, formatMoney } from "./event-finance-shared"
import { errorMessage, toast } from "@/lib/toast"

export function SupplierInvoicesSection({ eventId, costLines, invoices, onChange }: {
  eventId: string
  costLines: CostLine[]
  invoices: SupplierInvoiceResponse[]
  onChange: (update: (prev: SupplierInvoiceResponse[]) => SupplierInvoiceResponse[]) => void
}) {
  const [creating, setCreating] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)

  /** Valida, disputa o paga una factura y la actualiza en la lista. */
  async function run(id: string, action: (id: string) => Promise<SupplierInvoiceResponse>) {
    try {
      setActionId(id)
      const updated = await action(id)
      onChange((prev) => prev.map((i) => (i.id === id ? updated : i)))
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo actualizar la factura"))
    } finally {
      setActionId(null)
    }
  }

  return (
    <section>
      <SectionHeading index="03" title="Facturas de proveedor" />
      <div className="mb-4 flex justify-end">
        <button onClick={() => setCreating(true)} className={SMALL_BTN}>
          + Registrar factura
        </button>
      </div>

      {invoices.length === 0 ? (
        <p className={EMPTY_TEXT}>Sin facturas de proveedor todavía.</p>
      ) : (
        <div className="space-y-2">
          {invoices.map((inv) => (
            <div
              key={inv.id}
              className={`flex flex-wrap items-center justify-between gap-3 p-4 ${
                inv.deviationExceedsThreshold ? "border-2 border-[#FF3B00] bg-white" : EDITORIAL_CARD
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={
                      inv.status === "PAID" ? BADGE_SOLID
                      : inv.status === "DISPUTED" ? BADGE_ALERT
                      : inv.status === "VALIDATED" ? BADGE_OUTLINE
                      : BADGE_NEUTRAL
                    }
                  >
                    {inv.status}
                  </span>
                  <Truck className="h-3.5 w-3.5 text-black/60" />
                  <span className="text-sm font-semibold text-black">{inv.supplierName}</span>
                  {inv.deviationExceedsThreshold && (
                    <span className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">
                      <ShieldAlert className="h-3 w-3" />
                      +{inv.deviationPercentage?.toFixed(1)}% sobre presupuesto
                    </span>
                  )}
                </div>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">
                  Factura {inv.supplierInvoiceNumber} · Vence {formatDate(inv.dueDate)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <p className="font-sans text-sm font-black text-black">{formatMoney(inv.amount + inv.taxAmount, inv.currency)}</p>
                {inv.status === "PENDING_REVIEW" && (
                  <button
                    onClick={() => run(inv.id, validateSupplierInvoice)}
                    disabled={actionId === inv.id}
                    className={SMALL_BTN}
                  >
                    Validar
                  </button>
                )}
                {inv.status === "VALIDATED" && (
                  <button
                    onClick={() => run(inv.id, markSupplierInvoicePaid)}
                    disabled={actionId === inv.id}
                    className={SMALL_BTN}
                  >
                    Pagada
                  </button>
                )}
                {inv.status !== "PAID" && (
                  <button
                    onClick={() => run(inv.id, disputeSupplierInvoice)}
                    disabled={actionId === inv.id}
                    title="Disputar factura"
                    aria-label="Disputar factura"
                    className={ICON_BTN}
                  >
                    <AlertCircle className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {creating && (
        <SupplierInvoiceModal
          eventId={eventId}
          costLines={costLines}
          onClose={() => setCreating(false)}
          onCreated={(inv) => onChange((prev) => [inv, ...prev])}
        />
      )}
    </section>
  )
}
