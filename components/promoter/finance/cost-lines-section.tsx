"use client"

import { useState } from "react"
import { Loader2, Pencil, Trash2 } from "lucide-react"
import { deleteCostLine } from "@/lib/api/finance"
import type { CostLine } from "@/lib/api/types/finance"
import { SectionHeading } from "@/components/ui/editorial"
import { errorMessage, toast } from "@/lib/toast"
import { CostLineModal } from "@/components/promoter/cost-line-modal"
import { BADGE_NEUTRAL, EMPTY_TEXT, ICON_BTN, LABEL, ROW_CARD, SMALL_BTN, SUBCATEGORY_LABEL, formatMoney } from "./event-finance-shared"

/** Líneas de coste del presupuesto. `onChanged` avisa de que el resultado hay que recalcularlo. */
export function CostLinesSection({ planId, costLines, onChange, onChanged }: {
  /** Sin presupuesto solo se enseña el desglose. */
  planId: string | null
  costLines: CostLine[]
  onChange: (update: (prev: CostLine[]) => CostLine[]) => void
  onChanged: () => void
}) {
  const [editingCostLine, setEditingCostLine] = useState<CostLine | "new" | null>(null)
  const [actionId, setActionId] = useState<string | null>(null)

  async function handleDeleteCostLine(costLineId: string) {
    if (!planId) return
    try {
      setActionId(costLineId)
      await deleteCostLine(planId, costLineId)
      onChange((prev) => prev.filter((c) => c.id !== costLineId))
      onChanged()
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo eliminar el coste"))
    } finally {
      setActionId(null)
    }
  }

  return (
    <section>
      <SectionHeading index="02" title="Líneas de coste" />
      {planId && (
        <div className="mb-4 flex justify-end">
          <button onClick={() => setEditingCostLine("new")} className={SMALL_BTN}>
            + Añadir línea
          </button>
        </div>
      )}

      {!planId && (
        <p className={EMPTY_TEXT}>
          El desglose de costes se muestra arriba; la edición detallada de líneas no está
          disponible en esta sesión.
        </p>
      )}

      {planId && costLines.length === 0 && <p className={EMPTY_TEXT}>Sin líneas de coste todavía.</p>}

      {planId && costLines.length > 0 && (
        <div className="space-y-2">
          {costLines.map((line) => (
            <div key={line.id} className={ROW_CARD}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className={BADGE_NEUTRAL}>{line.category === "FIXED" ? "Fijo" : "Variable"}</span>
                  <span className={LABEL}>{SUBCATEGORY_LABEL[line.subcategory] ?? line.subcategory}</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-black">{line.description}</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <p className="font-sans text-sm font-black text-black">
                  {line.category === "FIXED"
                    ? formatMoney(line.budgetedAmount ?? 0, line.currency ?? undefined)
                    : `${line.variablePercentage ?? 0}%`}
                </p>
                <button onClick={() => setEditingCostLine(line)} aria-label="Editar línea" className={ICON_BTN}>
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDeleteCostLine(line.id)}
                  disabled={actionId === line.id}
                  aria-label="Eliminar línea"
                  className={ICON_BTN}
                >
                  {actionId === line.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {planId && editingCostLine && (
        <CostLineModal
          planId={planId}
          costLine={editingCostLine === "new" ? null : editingCostLine}
          onClose={() => setEditingCostLine(null)}
          onSaved={(line) => {
            onChange((prev) => {
              const exists = prev.some((c) => c.id === line.id)
              return exists ? prev.map((c) => (c.id === line.id ? line : c)) : [...prev, line]
            })
            onChanged()
          }}
        />
      )}
    </section>
  )
}
