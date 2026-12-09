"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { calculateWithholding, type WithholdingKind } from "@/lib/api/finance"

const WITHHOLDING_LABEL: Record<WithholdingKind, string> = {
  NONE: "Sin retención",
  IRPF_DOMESTIC: "IRPF (nacional)",
  IRNR_NON_RESIDENT: "IRNR (no residente)",
  EU_REVERSE_CHARGE: "Inversión del sujeto pasivo (UE)",
}

interface WithholdingCalculatorProps {
  taxBaseAmount: number
  withholdingKind: WithholdingKind
  onWithholdingKindChange: (kind: WithholdingKind) => void
  ratePercentage: string
  onRatePercentageChange: (rate: string) => void
}

export function WithholdingCalculator({
  taxBaseAmount,
  withholdingKind,
  onWithholdingKindChange,
  ratePercentage,
  onRatePercentageChange,
}: WithholdingCalculatorProps) {
  const [calculating, setCalculating] = useState(false)
  const [netAmount, setNetAmount] = useState<number | null>(null)

  useEffect(() => {
    if (withholdingKind === "NONE" || taxBaseAmount <= 0) {
      setNetAmount(null)
      return
    }
    const timer = setTimeout(async () => {
      try {
        setCalculating(true)
        const result = await calculateWithholding({
          taxBaseAmount,
          withholdingKind,
          ratePercentageOverride: ratePercentage.trim() !== "" ? Number(ratePercentage) : undefined,
        })
        onRatePercentageChange(String(result.ratePercentageApplied))
        setNetAmount(result.netAmount)
      } catch {
        setNetAmount(null)
      } finally {
        setCalculating(false)
      }
    }, 400)
    return () => clearTimeout(timer)
    // Solo se recalcula la tasa orientativa al cambiar el tipo o la base — el
    // ratePercentage editado a mano por el usuario no debe disparar otra llamada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [withholdingKind, taxBaseAmount])

  return (
    <div className="space-y-3 bg-[#F4F1EA] p-4">
      <div>
        <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          Retención
        </label>
        <select
          value={withholdingKind}
          onChange={(e) => onWithholdingKindChange(e.target.value as WithholdingKind)}
          className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
        >
          {(Object.keys(WITHHOLDING_LABEL) as WithholdingKind[]).map((k) => (
            <option key={k} value={k}>{WITHHOLDING_LABEL[k]}</option>
          ))}
        </select>
      </div>

      {withholdingKind !== "NONE" && (
        <>
          <div>
            <label className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              % de retención (editable)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={ratePercentage}
              onChange={(e) => onRatePercentageChange(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            />
            <p className="mt-1 text-[11px] text-black/65">
              Tasa orientativa precargada por defecto — puedes ajustarla antes de confirmar.
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-black/30 pt-3 text-sm">
            <span className="font-medium text-black/60">Importe neto estimado</span>
            {calculating ? (
              <Loader2 className="h-4 w-4 animate-spin text-black/60" />
            ) : (
              <span className="font-black text-black">
                {netAmount != null ? `${netAmount.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}€` : "—"}
              </span>
            )}
          </div>
        </>
      )}
    </div>
  )
}
