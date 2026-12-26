"use client"

import { errorMessage, toast } from "@/lib/toast"
import { useState } from "react"
import { Trash2, Loader2, Check, X, ArrowLeftRight } from "lucide-react"
import { RIDER_ITEM_CATEGORY_LABELS, FULFILLMENT_SOURCE_LABELS } from "@/lib/api/rider"
import type { RiderLineItem, FulfillmentSource, CreateRiderLineItemPayload } from "@/lib/api/types/rider"

interface RiderLineItemCardProps {
  item: RiderLineItem
  onRemove: () => Promise<void>
  onEdit?: (payload: CreateRiderLineItemPayload) => Promise<void>
  onSetFulfillment: (source: FulfillmentSource) => Promise<void>
  onProposeSubstitution?: (payload: { proposedAlternative: string; notes: string | null }) => Promise<void>
  onDecideSubstitution?: (approve: boolean) => Promise<void>
}

export function RiderLineItemCard({
  item,
  onRemove,
  onEdit,
  onSetFulfillment,
  onProposeSubstitution,
  onDecideSubstitution,
}: RiderLineItemCardProps) {
  const [busy, setBusy] = useState(false)
  const [showSubForm, setShowSubForm] = useState(false)
  const [altText, setAltText] = useState("")
  const [altNotes, setAltNotes] = useState("")
  const [editing, setEditing] = useState<{ description: string; quantity: string; required: boolean; notes: string } | null>(null)

  function saveEdit() {
    if (!editing || !onEdit || !editing.description.trim()) return
    const quantity = parseInt(editing.quantity, 10)
    void run(async () => {
      await onEdit({
        category: item.category,
        description: editing.description.trim(),
        quantity: quantity > 0 ? quantity : 1,
        required: editing.required,
        attributes: item.attributes,
        notes: editing.notes.trim() || null,
      })
      setEditing(null)
    })
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo actualizar el ítem"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3 border border-black bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              {RIDER_ITEM_CATEGORY_LABELS[item.category]}
            </span>
            {item.required && (
              <span className="bg-black px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-white">Obligatorio</span>
            )}
          </div>
          <p className="text-sm font-semibold text-black">{item.description}</p>
          {onEdit && !editing && (
            <button
              type="button"
              onClick={() => setEditing({ description: item.description, quantity: String(item.quantity), required: item.required, notes: item.notes ?? "" })}
              className="text-xs font-semibold underline underline-offset-4"
            >
              Editar
            </button>
          )}
          <div className="mt-0.5 flex flex-wrap gap-x-3 font-mono text-[11px] text-black/65">
            <span>Cantidad: {item.quantity}</span>
            {item.attributes.brand && <span>Marca: {item.attributes.brand}</span>}
            {item.attributes.model && <span>Modelo: {item.attributes.model}</span>}
          </div>
          {item.notes && <p className="mt-1 font-mono text-[11px] text-black/65">{item.notes}</p>}
        </div>
        <button
          onClick={() => run(onRemove)}
          disabled={busy}
          aria-label={`Quitar ${item.description}`}
          className="shrink-0 text-black/60 transition-colors hover:text-[#c42e00] disabled:opacity-40"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </button>
      </div>

      {editing && (
        <form onSubmit={(e) => { e.preventDefault(); saveEdit() }} className="space-y-2 border border-dashed border-black/40 p-3">
          <input aria-label="Qué se necesita" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black" />
          <div className="flex flex-wrap items-center gap-3">
            <input aria-label="Cantidad" type="number" min={1} value={editing.quantity} onChange={(e) => setEditing({ ...editing, quantity: e.target.value })}
              className="w-24 border border-black bg-white px-3 py-2 text-sm text-black" />
            <label className="flex items-center gap-1.5 text-sm text-black">
              <input type="checkbox" checked={editing.required} onChange={(e) => setEditing({ ...editing, required: e.target.checked })} className="accent-black" />
              Obligatorio
            </label>
          </div>
          <input aria-label="Notas" placeholder="Notas" value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black" />
          <div className="flex gap-3">
            <button type="submit" disabled={busy || !editing.description.trim()} className="border border-black bg-black px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">Guardar ítem</button>
            <button type="button" onClick={() => setEditing(null)} className="text-sm font-semibold underline underline-offset-4">Cancelar</button>
          </div>
        </form>
      )}

      {/* Fulfillment */}
      <div className="flex items-center gap-2">
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Quién lo pone</span>
        <select
          aria-label="Quién lo pone"
          value={item.fulfillmentSource}
          onChange={(e) => run(() => onSetFulfillment(e.target.value as FulfillmentSource))}
          disabled={busy}
          className="border border-black bg-white px-3 py-1 font-mono font-mono text-xs font-bold text-black outline-none focus:bg-[#F4F1EA] disabled:opacity-40"
        >
          {(Object.keys(FULFILLMENT_SOURCE_LABELS) as FulfillmentSource[]).map((s) => (
            <option key={s} value={s}>{FULFILLMENT_SOURCE_LABELS[s]}</option>
          ))}
        </select>
      </div>

      {/* Substitution */}
      {onProposeSubstitution && onDecideSubstitution && (
        <div className="border-t border-black/20 pt-3">
          {!item.equivalence && !showSubForm && (
            <button
              onClick={() => setShowSubForm(true)}
              className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#c42e00]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" /> Proponer sustitución
            </button>
          )}

          {!item.equivalence && showSubForm && (
            <div className="space-y-2">
              <input
                aria-label="Alternativa propuesta"
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Alternativa propuesta *"
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
              <input
                aria-label="Notas"
                type="text"
                value={altNotes}
                onChange={(e) => setAltNotes(e.target.value)}
                placeholder="Notas"
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    run(async () => {
                      await onProposeSubstitution({ proposedAlternative: altText, notes: altNotes || null })
                      setShowSubForm(false)
                      setAltText("")
                      setAltNotes("")
                    })
                  }
                  disabled={busy || !altText.trim()}
                  className="border border-black bg-black px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
                >
                  Enviar propuesta
                </button>
                <button
                  onClick={() => setShowSubForm(false)}
                  className="border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white disabled:opacity-50"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {item.equivalence && (
            <div className="border border-black/20 bg-[#F4F1EA] p-3">
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs font-bold text-black">{item.equivalence.proposedAlternative}</p>
                <span
                  className={`px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-widest ${
                    item.equivalence.status === "APPROVED"
                      ? "border border-black bg-black text-white"
                      : item.equivalence.status === "REJECTED"
                        ? "border border-[#FF3B00] bg-white text-[#c42e00]"
                        : "border border-black bg-white text-black"
                  }`}
                >
                  {item.equivalence.status === "PROPOSED" ? "Propuesta" : item.equivalence.status === "APPROVED" ? "Aprobada" : "Rechazada"}
                </span>
              </div>
              {item.equivalence.notes && <p className="mt-1 font-mono text-[11px] text-black/65">{item.equivalence.notes}</p>}
              {item.equivalence.status === "PROPOSED" && (
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => run(() => onDecideSubstitution(true))}
                    disabled={busy}
                    className="flex items-center gap-1 border border-black bg-black px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
                  >
                    <Check className="h-3 w-3" /> Aprobar
                  </button>
                  <button
                    onClick={() => run(() => onDecideSubstitution(false))}
                    disabled={busy}
                    className="flex items-center gap-1 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white disabled:opacity-50 disabled:opacity-40"
                  >
                    <X className="h-3 w-3" /> Rechazar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
