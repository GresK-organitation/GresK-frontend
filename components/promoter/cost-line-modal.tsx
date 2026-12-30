"use client"

import { useEffect, useState } from "react"
import { X, Loader2, AlertCircle } from "lucide-react"
import { addCostLine, updateCostLine } from "@/lib/api/finance"
import type { CostLine, CostCategory, CostSubcategory } from "@/lib/api/types/finance"
import { editorialTabClass } from "@/components/ui/editorial"
import { searchSuppliers, PRICING_UNIT_LABELS } from "@/lib/api/supplier"
import type { SupplierResponse } from "@/lib/api/types/supplier"
import { loadFailed } from "@/lib/toast"

const SUBCATEGORY_LABEL: Record<CostSubcategory, string> = {
  ARTIST_FEE: "Caché artista",
  VENUE_RENTAL: "Alquiler de recinto",
  PRODUCTION: "Producción",
  INSURANCE: "Seguro",
  VAT_TAX: "IVA / impuestos",
  SGAE_ROYALTIES: "Derechos SGAE",
  TICKETING_COMMISSION: "Comisión de venta de entradas",
  BAR_PERCENTAGE: "Porcentaje de barra",
  OTHER: "Otros",
}

interface CostLineModalProps {
  planId: string
  costLine?: CostLine | null
  onClose: () => void
  onSaved: (line: CostLine) => void
}

export function CostLineModal({ planId, costLine, onClose, onSaved }: CostLineModalProps) {
  const [category, setCategory] = useState<CostCategory>(costLine?.category ?? "FIXED")
  const [subcategory, setSubcategory] = useState<CostSubcategory>(costLine?.subcategory ?? "OTHER")
  const [description, setDescription] = useState(costLine?.description ?? "")
  const [budgetedAmount, setBudgetedAmount] = useState(
    costLine?.budgetedAmount != null ? String(costLine.budgetedAmount) : "",
  )
  const [variablePercentage, setVariablePercentage] = useState(
    costLine?.variablePercentage != null ? String(costLine.variablePercentage) : "",
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [suppliers, setSuppliers] = useState<SupplierResponse[]>([])

  // Directorio de proveedores: permite rellenar descripción e importe desde un precio del catálogo.
  useEffect(() => {
    if (costLine) return
    searchSuppliers({ activeOnly: true }).then(setSuppliers).catch(loadFailed("los proveedores"))
  }, [costLine])

  function pickCatalogItem(value: string) {
    const [supplierId, itemId] = value.split("::")
    const supplier = suppliers.find((s) => s.id === supplierId)
    const item = supplier?.catalog.find((c) => c.id === itemId)
    if (!supplier || !item) return
    setCategory("FIXED")
    setSubcategory("PRODUCTION")
    setDescription(`${supplier.name} — ${item.itemName}`)
    setBudgetedAmount(String(item.unitPriceAmount))
  }

  const isValid =
    description.trim().length > 0 &&
    (category === "FIXED" ? budgetedAmount.trim() !== "" : variablePercentage.trim() !== "")

  async function handleSubmit() {
    if (!isValid) return
    try {
      setSaving(true)
      setError(null)
      const payload = {
        category,
        subcategory,
        description: description.trim(),
        budgetedAmount: category === "FIXED" ? Number(budgetedAmount) : null,
        variablePercentage: category === "VARIABLE" ? Number(variablePercentage) : null,
      }
      const saved = costLine
        ? await updateCostLine(planId, costLine.id, payload)
        : await addCostLine(planId, payload)
      onSaved(saved)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al guardar la línea de coste")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="relative flex max-h-[85vh] w-full max-w-md flex-col border-2 border-black bg-white">
        <div className="flex items-start justify-between border-b-2 border-black p-6 pb-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-black/65">
              {"// Presupuesto"}
            </p>
            <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">
              {costLine ? "Editar línea de coste" : "Nueva línea de coste"}
            </h2>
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

          {!costLine && suppliers.some((s) => s.catalog.length > 0) && (
            <label className="block">
              <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Rellenar desde un proveedor (opcional)
              </span>
              <select
                defaultValue=""
                onChange={(e) => e.target.value && pickCatalogItem(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              >
                <option value="">Elegir del directorio…</option>
                {suppliers.filter((s) => s.catalog.length > 0).map((s) => (
                  <optgroup key={s.id} label={s.name}>
                    {s.catalog.map((c) => (
                      <option key={c.id} value={`${s.id}::${c.id}`}>
                        {c.itemName} · {c.unitPriceAmount} {c.unitPriceCurrency} ({PRICING_UNIT_LABELS[c.pricingUnit]})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )}

          <div>
            <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              Tipo
            </span>
            <div className="flex gap-2">
              {(["FIXED", "VARIABLE"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`flex-1 ${editorialTabClass(category === c)}`}
                >
                  {c === "FIXED" ? "Fijo" : "Variable (% taquilla)"}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              Categoría
            </span>
            <select
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value as CostSubcategory)}
              className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            >
              {(Object.keys(SUBCATEGORY_LABEL) as CostSubcategory[]).map((s) => (
                <option key={s} value={s}>{SUBCATEGORY_LABEL[s]}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              Descripción
            </span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Caché DJ principal"
              className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            />
          </label>

          {category === "FIXED" ? (
            <label className="block">
              <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Importe presupuestado (€)
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={budgetedAmount}
                onChange={(e) => setBudgetedAmount(e.target.value)}
                placeholder="0.00"
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </label>
          ) : (
            <label className="block">
              <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                % sobre taquilla bruta
              </span>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={variablePercentage}
                onChange={(e) => setVariablePercentage(e.target.value)}
                placeholder="0.00"
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </label>
          )}

          <button
            onClick={handleSubmit}
            disabled={!isValid || saving}
            className="inline-flex w-full items-center justify-center gap-2 border-2 border-black bg-black px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {costLine ? "Guardar cambios" : "Añadir línea"}
          </button>
        </div>
      </div>
    </div>
  )
}
