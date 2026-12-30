"use client"

import { useState } from "react"
import { X, Loader2, AlertCircle } from "lucide-react"
import { ApiError } from "@/lib/api/client"
import { toDateInput } from "@/lib/utils/date-input"
import { createSupplierInvoice } from "@/lib/api/finance"
import type { CostLine, SupplierInvoiceResponse } from "@/lib/api/types/finance"

interface SupplierInvoiceModalProps {
  eventId: string
  costLines: CostLine[]
  onClose: () => void
  onCreated: (invoice: SupplierInvoiceResponse) => void
}

const today = toDateInput(new Date())

export function SupplierInvoiceModal({
  eventId,
  costLines,
  onClose,
  onCreated,
}: SupplierInvoiceModalProps) {
  const [linkedCostLineId, setLinkedCostLineId] = useState(costLines[0]?.id ?? "")
  const [supplierName, setSupplierName] = useState("")
  const [supplierTaxId, setSupplierTaxId] = useState("")
  const [supplierAddress, setSupplierAddress] = useState("")
  const [supplierCountry, setSupplierCountry] = useState("ES")
  const [supplierEmail, setSupplierEmail] = useState("")
  const [supplierInvoiceNumber, setSupplierInvoiceNumber] = useState("")
  const [amount, setAmount] = useState("")
  const [taxAmount, setTaxAmount] = useState("")
  const [issueDate, setIssueDate] = useState(today)
  const [dueDate, setDueDate] = useState(today)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** Ya hay otra factura con ese número del mismo proveedor: solo se registra si lo confirma. */
  const [duplicate, setDuplicate] = useState(false)
  const [deviationWarning, setDeviationWarning] = useState<number | null>(null)

  const isValid =
    linkedCostLineId !== "" &&
    supplierName.trim() !== "" &&
    supplierTaxId.trim() !== "" &&
    supplierAddress.trim() !== "" &&
    supplierCountry.trim() !== "" &&
    supplierEmail.trim() !== "" &&
    supplierInvoiceNumber.trim() !== "" &&
    amount.trim() !== "" &&
    taxAmount.trim() !== ""

  async function handleSubmit() {
    if (!isValid) return
    try {
      setSaving(true)
      setError(null)
      const invoice = await createSupplierInvoice({
        linkedEventId: eventId,
        linkedCostLineId,
        supplierName: supplierName.trim(),
        supplierTaxId: supplierTaxId.trim(),
        supplierAddress: supplierAddress.trim(),
        supplierCountry: supplierCountry.trim().toUpperCase(),
        supplierEmail: supplierEmail.trim(),
        supplierInvoiceNumber: supplierInvoiceNumber.trim(),
        amount: Number(amount),
        taxAmount: Number(taxAmount),
        issueDate,
        dueDate,
        confirmDuplicate: duplicate,
      })
      onCreated(invoice)
      // La validación de desviación es "soft": el backend siempre devuelve 201
      // aunque exceda el umbral, así que el aviso se muestra tras crear, no como error.
      if (invoice.deviationExceedsThreshold) {
        setDeviationWarning(invoice.deviationPercentage)
      } else {
        onClose()
      }
    } catch (e) {
      setDuplicate(e instanceof ApiError && e.code === "DUPLICATE_SUPPLIER_INVOICE")
      setError(e instanceof Error ? e.message : "Error al registrar la factura")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="relative flex max-h-[90vh] w-full max-w-lg flex-col border-2 border-black bg-white">
        <div className="flex items-start justify-between border-b-2 border-black p-6 pb-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-black/65">
              {"// Presupuesto"}
            </p>
            <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">Registrar factura de proveedor</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center border-2 border-black transition-colors hover:bg-black hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 border border-[#FF3B00] bg-white p-3 font-mono text-xs uppercase tracking-widest text-[#c42e00]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {deviationWarning != null && (
            <div className="flex items-start gap-2 border-2 border-[#FF3B00] bg-white p-3 text-sm text-[#c42e00]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-widest">Factura registrada, pero excede el presupuesto</p>
                <p className="mt-1 font-mono text-[11px]">
                  Se desvía un {deviationWarning.toFixed(1)}% sobre la línea de coste asignada.
                </p>
                <button
                  onClick={onClose}
                  className="mt-3 border border-[#FF3B00] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest transition-colors hover:bg-[#FF3B00] hover:text-black"
                >
                  Entendido
                </button>
              </div>
            </div>
          )}

          {costLines.length === 0 ? (
            <p className="font-mono text-xs uppercase tracking-widest text-black/60">
              Este evento no tiene líneas de coste todavía — añade una en el presupuesto antes
              de registrar una factura de proveedor.
            </p>
          ) : (
            <>
              <label className="block">
                <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                  Línea de coste
                </span>
                <select
                  value={linkedCostLineId}
                  onChange={(e) => setLinkedCostLineId(e.target.value)}
                  className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                >
                  {costLines.map((cl) => (
                    <option key={cl.id} value={cl.id}>{cl.description}</option>
                  ))}
                </select>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                    Proveedor
                  </span>
                  <input
                    type="text"
                    value={supplierName}
                    onChange={(e) => { setSupplierName(e.target.value); setDuplicate(false) }}
                    className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                    NIF / CIF
                  </span>
                  <input
                    type="text"
                    value={supplierTaxId}
                    onChange={(e) => setSupplierTaxId(e.target.value)}
                    className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                    Dirección
                  </span>
                  <input
                    type="text"
                    value={supplierAddress}
                    onChange={(e) => setSupplierAddress(e.target.value)}
                    className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                    País
                  </span>
                  <input
                    type="text"
                    value={supplierCountry}
                    onChange={(e) => setSupplierCountry(e.target.value)}
                    className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                    Email
                  </span>
                  <input
                    type="email"
                    value={supplierEmail}
                    onChange={(e) => setSupplierEmail(e.target.value)}
                    className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                    Nº de factura del proveedor
                  </span>
                  <input
                    type="text"
                    value={supplierInvoiceNumber}
                    onChange={(e) => { setSupplierInvoiceNumber(e.target.value); setDuplicate(false) }}
                    className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                    Importe (€)
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                    Impuesto (€)
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={taxAmount}
                    onChange={(e) => setTaxAmount(e.target.value)}
                    className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                    Fecha de emisión
                  </span>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                    Fecha de vencimiento
                  </span>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                </label>
              </div>

              <button
                onClick={handleSubmit}
                disabled={!isValid || saving || deviationWarning != null}
                className="inline-flex w-full items-center justify-center gap-2 border-2 border-black bg-black px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {duplicate ? "Es otra: registrar igualmente" : "Registrar factura"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
