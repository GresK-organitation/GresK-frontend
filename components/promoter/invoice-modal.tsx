"use client"

import { useState } from "react"
import { X, Loader2, AlertCircle, Plus, Trash2 } from "lucide-react"
import { createInvoice, type InvoiceLinePayload, type InvoiceResponse } from "@/lib/api/finance"

interface InvoiceModalProps {
  eventId: string
  onClose: () => void
  onCreated: (invoice: InvoiceResponse) => void
}

const EMPTY_LINE: InvoiceLinePayload = {
  description: "",
  quantity: 1,
  unitPriceAmount: 0,
  taxRatePercentage: 21,
}

const today = new Date().toISOString().slice(0, 10)

export function InvoiceModal({ eventId, onClose, onCreated }: InvoiceModalProps) {
  const [recipientName, setRecipientName] = useState("")
  const [recipientTaxId, setRecipientTaxId] = useState("")
  const [recipientAddress, setRecipientAddress] = useState("")
  const [recipientCountry, setRecipientCountry] = useState("ES")
  const [recipientEmail, setRecipientEmail] = useState("")
  const [issueDate, setIssueDate] = useState(today)
  const [dueDate, setDueDate] = useState(today)
  const [lines, setLines] = useState<InvoiceLinePayload[]>([{ ...EMPTY_LINE }])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function updateLine(index: number, patch: Partial<InvoiceLinePayload>) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)))
  }

  function addLine() {
    setLines((prev) => [...prev, { ...EMPTY_LINE }])
  }

  function removeLine(index: number) {
    setLines((prev) => prev.filter((_, i) => i !== index))
  }

  const isValid =
    recipientName.trim() !== "" &&
    recipientTaxId.trim() !== "" &&
    recipientAddress.trim() !== "" &&
    recipientCountry.trim() !== "" &&
    recipientEmail.trim() !== "" &&
    lines.length > 0 &&
    lines.every((l) => l.description.trim() !== "" && l.quantity > 0 && l.unitPriceAmount >= 0)

  async function handleSubmit() {
    if (!isValid) return
    try {
      setSaving(true)
      setError(null)
      const invoice = await createInvoice({
        linkedEventId: eventId,
        recipientName: recipientName.trim(),
        recipientTaxId: recipientTaxId.trim(),
        recipientAddress: recipientAddress.trim(),
        recipientCountry: recipientCountry.trim(),
        recipientEmail: recipientEmail.trim(),
        lines,
        issueDate,
        dueDate,
      })
      onCreated(invoice)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al crear la factura")
    } finally {
      setSaving(false)
    }
  }

  const total = lines.reduce((acc, l) => {
    const subtotal = l.quantity * l.unitPriceAmount
    return acc + subtotal + subtotal * (l.taxRatePercentage / 100)
  }, 0)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col border-2 border-black bg-white">
        <div className="flex items-start justify-between border-b-2 border-black p-6 pb-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-black/65">
              {"// Facturación"}
            </p>
            <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">Nueva factura de venta</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center border-2 border-black transition-colors hover:bg-black hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="flex items-center gap-2 border border-[#FF3B00] bg-white p-3 font-mono text-xs uppercase tracking-widest text-[#FF3B00]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <p className="font-mono text-[11px] text-black/65">
            La factura se emite directamente al crearla — no se puede editar como borrador.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Nombre / Razón social
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                NIF / CIF
              </label>
              <input
                type="text"
                value={recipientTaxId}
                onChange={(e) => setRecipientTaxId(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Dirección
              </label>
              <input
                type="text"
                value={recipientAddress}
                onChange={(e) => setRecipientAddress(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                País
              </label>
              <input
                type="text"
                value={recipientCountry}
                onChange={(e) => setRecipientCountry(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Email
              </label>
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Fecha de emisión
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Fecha de vencimiento
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Líneas de factura
              </label>
              <button
                type="button"
                onClick={addLine}
                className="flex items-center gap-1 border border-black bg-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
              >
                <Plus className="h-3 w-3" /> Añadir línea
              </button>
            </div>
            <div className="space-y-3">
              {lines.map((line, i) => (
                <div key={i} className="border border-black/30 bg-[#F4F1EA] p-3">
                  <div className="mb-2 flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Descripción"
                      value={line.description}
                      onChange={(e) => updateLine(i, { description: e.target.value })}
                      className="flex-1 border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                    />
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLine(i)}
                        className="shrink-0 border border-black p-2 text-black transition-colors hover:bg-black hover:text-white"
                        aria-label="Quitar línea"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                        Cantidad
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={line.quantity}
                        onChange={(e) => updateLine(i, { quantity: Number(e.target.value) })}
                        className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                        Precio unit. (€)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.unitPriceAmount}
                        onChange={(e) => updateLine(i, { unitPriceAmount: Number(e.target.value) })}
                        className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                        % IVA
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={line.taxRatePercentage}
                        onChange={(e) => updateLine(i, { taxRatePercentage: Number(e.target.value) })}
                        className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-right font-mono text-sm font-black uppercase tracking-widest text-black">
              Total: {total.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}€
            </p>
          </div>

          <button
            onClick={handleSubmit}
            disabled={!isValid || saving}
            className="inline-flex w-full items-center justify-center gap-2 border-2 border-black bg-black px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Emitir factura
          </button>
        </div>
      </div>
    </div>
  )
}
