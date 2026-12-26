"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ChevronLeft, Loader2, AlertCircle, Calculator, Check, Lock } from "lucide-react"
import { getEvent } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { createEventQuote, getEventQuote, getSupplierSuggestions, assignQuoteLineSupplier, confirmEventQuote } from "@/lib/api/quotation"
import type { EventQuoteResponse, EventQuoteLine, SupplierSuggestion } from "@/lib/api/types/quotation"
import { searchSuppliers } from "@/lib/api/supplier"
import type { SupplierResponse, SupplierCategory } from "@/lib/api/types/supplier"
import { RIDER_ITEM_CATEGORY_LABELS, FULFILLMENT_SOURCE_LABELS } from "@/lib/api/rider"
import type { RiderItemCategory } from "@/lib/api/types/rider"
import { BRUTAL_CARD, BRUTAL_BTN_PRIMARY } from "@/lib/promoter/brutal"

// Best-effort mapping from rider line item categories to supplier categories,
// used to pre-filter the manual assignment dropdown.
const CATEGORY_TO_SUPPLIER: Partial<Record<RiderItemCategory, SupplierCategory>> = {
  SOUND_PA: "SOUND",
  MICROPHONE: "SOUND",
  LIGHTING: "LIGHTING",
  BACKLINE: "BACKLINE_RENTAL",
  STAGE: "STAGING",
  CATERING: "CATERING",
  ACCOMMODATION: "ACCOMMODATION",
  TRANSPORT: "TRANSPORT",
}

/** Lo que se elige para una línea. */
type Choice = { supplierId: string; catalogItemId: string }

function AssignSupplierControl({ line, currency, onAssigned }: { line: EventQuoteLine; currency: string; onAssigned: (choice: Choice) => Promise<void> }) {
  const [suppliers, setSuppliers] = useState<SupplierResponse[]>([])
  const [loaded, setLoaded] = useState(false)
  const [selected, setSelected] = useState("")
  const [saving, setSaving] = useState(false)

  async function load() {
    if (loaded) return
    const cat = CATEGORY_TO_SUPPLIER[line.category]
    const data = await searchSuppliers({ category: cat, activeOnly: true })
    setSuppliers(data)
    setLoaded(true)
  }

  async function handleAssign() {
    if (!selected) return
    const [supplierId, catalogItemId] = selected.split("::")
    setSaving(true)
    try {
      await onAssigned({ supplierId, catalogItemId })
      setSelected("")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex items-center gap-2">
      <select
        aria-label="Proveedor"
        value={selected}
        onFocus={load}
        onChange={(e) => setSelected(e.target.value)}
        className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-black"
      >
        <option value="">{line.supplierId ? "Cambiar de proveedor…" : "Elegir otro proveedor…"}</option>
        {suppliers.flatMap((s) =>
          s.catalog.filter((item) => item.active && item.unitPriceCurrency === currency).map((item) => (
            <option key={`${s.id}::${item.id}`} value={`${s.id}::${item.id}`}>
              {s.name} — {item.itemName} ({item.unitPriceAmount.toFixed(2)} {item.unitPriceCurrency})
            </option>
          )),
        )}
      </select>
      <button
        onClick={handleAssign}
        disabled={!selected || saving}
        className="rounded-full bg-black px-3 py-1 text-xs font-semibold text-white hover:bg-gray-800 disabled:opacity-40"
      >
        {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : "Asignar"}
      </button>
    </div>
  )
}

export default function EventQuotePage() {
  const { id } = useParams<{ id: string }>()

  const [event, setEvent] = useState<EventResponse | null>(null)
  const [quote, setQuote] = useState<EventQuoteResponse | null>(null)
  const [suggestions, setSuggestions] = useState<SupplierSuggestion[]>([])
  const [assigning, setAssigning] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    Promise.all([
      getEvent(id).catch(() => null),
      getEventQuote(id).catch(() => null),
    ]).then(([e, q]) => {
      setEvent(e)
      setQuote(q)
    }).finally(() => setLoading(false))
  }, [id])

  // Una sugerencia por línea sin proveedor. Si no llegan, se puede elegir a mano igual.
  const quoteId = quote?.id
  useEffect(() => {
    if (quoteId) getSupplierSuggestions(id).then(setSuggestions).catch(() => setSuggestions([]))
  }, [id, quoteId])

  async function handleGenerate() {
    setGenerating(true)
    setError(null)
    try {
      const q = await createEventQuote(id, "EUR")
      setQuote(q)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al generar la cotización")
    } finally {
      setGenerating(false)
    }
  }

  async function assign(choices: (Choice & { lineId: string })[]) {
    setAssigning(true)
    setError(null)
    try {
      // De una en una: cada respuesta trae la cotización entera
      for (const { lineId, supplierId, catalogItemId } of choices) {
        setQuote(await assignQuoteLineSupplier(id, lineId, { supplierId, catalogItemId }))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al asignar el proveedor")
    } finally {
      setAssigning(false)
    }
  }

  async function handleConfirm() {
    setConfirming(true)
    setError(null)
    try {
      const updated = await confirmEventQuote(id)
      setQuote(updated)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al confirmar la cotización")
    } finally {
      setConfirming(false)
    }
  }

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <Loader2 className="h-6 w-6 animate-spin text-gray-600" />
    </div>
  )

  const isConfirmed = quote?.status === "CONFIRMED"
  const pending = isConfirmed ? [] : (quote?.lines.filter((line) => !line.supplierId) ?? [])
  const usable = suggestions.filter((s) => pending.some((line) => line.id === s.lineId))

  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto max-w-4xl px-4 pt-8 pb-16 md:px-8">
        <Link
          href="/promoter/productions"
          className="mb-6 flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-black transition-colors"
        >
          <ChevronLeft className="h-4 w-4" /> Volver a producciones
        </Link>

        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-600">Cotización de producción</p>
            <h1 className="text-3xl font-black text-black">{event?.title ?? "Evento"}</h1>
          </div>
          {quote && (
            <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              isConfirmed ? "bg-black text-white" : "border border-gray-200 text-gray-600"
            }`}>
              {isConfirmed ? "Confirmada" : "Borrador"}
            </span>
          )}
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl bg-gray-50 px-4 py-3 text-sm text-gray-600">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {!quote && (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-black py-20">
            <Calculator className="mb-4 h-10 w-10 text-gray-500" />
            <p className="font-black text-black">Sin cotización</p>
            <p className="mt-1 max-w-sm text-center text-sm text-gray-600">
              Se crea a partir del rider del artista. Tú eliges el proveedor de cada línea; te sugerimos el más barato.
            </p>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className={`mt-5 flex items-center gap-2 px-5 py-2.5 text-sm font-semibold ${BRUTAL_BTN_PRIMARY} disabled:opacity-40`}
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
              Generar cotización
            </button>
          </div>
        )}

        {quote && (
          <div className="space-y-4">
            {quote.lines.length === 0 && (
              <p className="text-sm text-gray-600">Esta cotización no tiene líneas.</p>
            )}
            {pending.length > 0 && (
              <div className={`flex flex-wrap items-center justify-between gap-3 p-5 ${BRUTAL_CARD}`}>
                <p className="text-sm text-gray-600">
                  <span className="font-bold text-black">
                    {pending.length === 1 ? "Falta el proveedor de 1 línea." : `Falta el proveedor de ${pending.length} líneas.`}
                  </span>{" "}
                  Mientras tanto cuentan 0 en el total.
                </p>
                {usable.length > 1 && (
                  <button
                    onClick={() => assign(usable)}
                    disabled={assigning}
                    className="rounded-full border border-black px-4 py-1.5 text-xs font-semibold text-black hover:bg-black hover:text-white disabled:opacity-40"
                  >
                    Usar las {usable.length} sugerencias
                  </button>
                )}
              </div>
            )}
            {quote.lines.map((line) => {
              const suggestion = usable.find((s) => s.lineId === line.id)
              return (
              <div key={line.id} className={`p-5 ${BRUTAL_CARD}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="rounded-full border border-gray-200 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-gray-600">
                        {line.riderType === "TECHNICAL" ? "Técnico" : "Hospitality"}
                      </span>
                      <span className="rounded-full border border-gray-200 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-gray-600">
                        {RIDER_ITEM_CATEGORY_LABELS[line.category]}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-black">
                      {line.quantity > 1 ? `${line.quantity}× ` : ""}{line.description}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-600">{FULFILLMENT_SOURCE_LABELS[line.fulfillmentSource]}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-black text-black">
                      {line.subtotal.toFixed(2)} {quote.currency}
                    </p>
                    {line.unitCostAmount != null && (
                      <p className="text-xs text-gray-600">{line.unitCostAmount.toFixed(2)} {quote.currency} / ud</p>
                    )}
                  </div>
                </div>

                {!isConfirmed && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-3">
                    {suggestion && (
                      <button
                        onClick={() => assign([suggestion])}
                        disabled={assigning}
                        className="rounded-full border border-black px-3 py-1 text-xs font-semibold text-black hover:bg-black hover:text-white disabled:opacity-40"
                      >
                        Usar el más barato: {suggestion.supplierName}, {suggestion.itemName} ({suggestion.unitCostAmount.toFixed(2)} {suggestion.unitCostCurrency})
                      </button>
                    )}
                    <AssignSupplierControl line={line} currency={quote.currency} onAssigned={(choice) => assign([{ ...choice, lineId: line.id }])} />
                  </div>
                )}
              </div>
              )
            })}

            <div className={`flex items-center justify-between p-5 ${BRUTAL_CARD}`}>
              <span className="text-sm font-bold uppercase tracking-widest text-gray-600">Total estimado</span>
              <span className="text-2xl font-black text-black">
                {quote.totalEstimatedCost.toFixed(2)} {quote.currency}
              </span>
            </div>

            {!isConfirmed ? (
              <button
                onClick={handleConfirm}
                disabled={confirming}
                className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold ${BRUTAL_BTN_PRIMARY} disabled:opacity-40`}
              >
                {confirming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Confirmar cotización
              </button>
            ) : (
              <p className="flex items-center gap-1.5 text-xs text-gray-600">
                <Lock className="h-3.5 w-3.5" /> Cotización confirmada — ya no se puede editar.
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
