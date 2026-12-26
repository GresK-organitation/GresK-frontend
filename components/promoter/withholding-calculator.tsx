"use client"

import { useEffect, useEffectEvent, useState } from "react"
import { Loader2 } from "lucide-react"
import { calculateWithholding } from "@/lib/api/finance"
import type { WithholdingKind } from "@/lib/api/types/finance"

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
  const [result, setResult] = useState<{ key: string; net: number } | null>(null)

  const applies = withholdingKind !== "NONE" && taxBaseAmount > 0
  const key = `${withholdingKind}:${taxBaseAmount}`
  const netAmount = applies && result?.key === key ? result.net : null

  // Solo se pide al cambiar el tipo o la base: la tasa que edita el usuario no lanza otra llamada.
  const calculate = useEffectEvent(async () => {
    setCalculating(true)
    try {
      const res = await calculateWithholding({
        taxBaseAmount,
        withholdingKind,
        ratePercentageOverride: ratePercentage.trim() !== "" ? Number(ratePercentage) : undefined,
      })
      onRatePercentageChange(String(res.ratePercentage))
      setResult({ key, net: res.netAmount })
    } catch {
      setResult(null)
    } finally {
      setCalculating(false)
    }
  })

  useEffect(() => {
    if (!applies) return
    const timer = setTimeout(() => void calculate(), 400)
    return () => clearTimeout(timer)
  }, [applies, key])

  return (
    <div className="space-y-3 bg-[#F4F1EA] p-4">
      <label className="block">
        <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          Retención
        </span>
        <select
          value={withholdingKind}
          onChange={(e) => onWithholdingKindChange(e.target.value as WithholdingKind)}
          className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
        >
          {(Object.keys(WITHHOLDING_LABEL) as WithholdingKind[]).map((k) => (
            <option key={k} value={k}>{WITHHOLDING_LABEL[k]}</option>
          ))}
        </select>
      </label>

      {withholdingKind !== "NONE" && (
        <>
          <label className="block">
            <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              % de retención (editable)
            </span>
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
          </label>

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
