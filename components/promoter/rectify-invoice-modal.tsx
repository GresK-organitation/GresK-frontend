"use client"

import { useState } from "react"
import { AlertCircle, Loader2, X } from "lucide-react"
import { rectifyInvoice } from "@/lib/api/finance"
import type { InvoiceResponse } from "@/lib/api/types/finance"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_INPUT } from "@/components/ui/editorial"
import { errorMessage } from "@/lib/toast"

/** Anula una factura emitida. No se puede borrar ni cambiar: se emite otra, rectificativa, que la deja a cero. */
export function RectifyInvoiceModal({ invoice, onClose, onRectified }: {
  invoice: InvoiceResponse
  onClose: () => void
  onRectified: (rectifying: InvoiceResponse) => void
}) {
  const [reason, setReason] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    setSaving(true)
    setError(null)
    try {
      onRectified(await rectifyInvoice(invoice.id, reason.trim()))
      onClose()
    } catch (e) {
      setError(errorMessage(e, "No se pudo anular la factura"))
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="relative w-full max-w-md border-2 border-black bg-white">
        <div className="flex items-start justify-between border-b-2 border-black p-6 pb-4">
          <h2 className="font-sans text-lg font-black tracking-tight text-black">Anular la factura {invoice.invoiceNumber}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center border-2 border-black transition-colors hover:bg-black hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-4 p-6">
          <p className="text-sm text-black/70">
            Una factura emitida no se puede borrar. Se emitirá una factura rectificativa por el mismo importe en negativo, con su propio número.
          </p>
          {error && (
            <p className="flex items-center gap-2 border border-[#FF3B00] bg-white p-3 text-sm text-black">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </p>
          )}
          <label className="block text-sm font-medium text-black">
            Motivo (sale en la factura rectificativa)
            <input
              type="text"
              value={reason}
              maxLength={500}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej. Patrocinio cancelado"
              className={`mt-1.5 ${EDITORIAL_INPUT}`}
            />
          </label>
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={onClose} className={EDITORIAL_BTN}>Cancelar</button>
            <button type="button" onClick={handleSubmit} disabled={saving || !reason.trim()} className={EDITORIAL_BTN_INVERSE}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Emitir rectificativa
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
