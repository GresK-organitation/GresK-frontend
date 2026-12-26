"use client"

import { useEffect, useState } from "react"
import { X, Loader2, AlertCircle } from "lucide-react"
import { getContracts } from "@/lib/api/contract"
import type { ContractSummaryResponse } from "@/lib/api/types/contract"
import { createSettlementAgreement } from "@/lib/api/finance"
import type { SettlementDealType, SettlementAgreementResponse } from "@/lib/api/types/finance"

const DEAL_TYPE_LABEL: Record<SettlementDealType, string> = {
  FLAT_FEE: "Caché fijo",
  VERSUS: "Versus (fijo vs. %)",
  DOOR_SPLIT: "Reparto de taquilla (%)",
  GUARANTEED_MIN_PLUS_PERCENTAGE: "Mínimo garantizado + %",
}

interface SettlementAgreementModalProps {
  onClose: () => void
  onCreated: (agreement: SettlementAgreementResponse) => void
}

export function SettlementAgreementModal({ onClose, onCreated }: SettlementAgreementModalProps) {
  const [contracts, setContracts] = useState<ContractSummaryResponse[]>([])
  const [loadingContracts, setLoadingContracts] = useState(true)
  const [linkedContractId, setLinkedContractId] = useState("")
  const [dealType, setDealType] = useState<SettlementDealType>("FLAT_FEE")
  const [guaranteedAmount, setGuaranteedAmount] = useState("")
  const [artistPercentage, setArtistPercentage] = useState("")
  const [revenueThreshold, setRevenueThreshold] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getContracts("SIGNED")
      .then(setContracts)
      .catch(() => setContracts([]))
      .finally(() => setLoadingContracts(false))
  }, [])

  const needsGuaranteed = dealType === "FLAT_FEE" || dealType === "VERSUS" || dealType === "GUARANTEED_MIN_PLUS_PERCENTAGE"
  const needsPercentage = dealType === "VERSUS" || dealType === "DOOR_SPLIT" || dealType === "GUARANTEED_MIN_PLUS_PERCENTAGE"
  const needsThreshold = dealType === "GUARANTEED_MIN_PLUS_PERCENTAGE"

  const isValid =
    linkedContractId !== "" &&
    (!needsGuaranteed || guaranteedAmount.trim() !== "") &&
    (!needsPercentage || artistPercentage.trim() !== "") &&
    (!needsThreshold || revenueThreshold.trim() !== "")

  async function handleSubmit() {
    if (!isValid) return
    try {
      setSaving(true)
      setError(null)
      const agreement = await createSettlementAgreement({
        linkedContractId,
        dealType,
        guaranteedAmount: needsGuaranteed ? Number(guaranteedAmount) : undefined,
        artistPercentage: needsPercentage ? Number(artistPercentage) : undefined,
        revenueThreshold: needsThreshold ? Number(revenueThreshold) : undefined,
      })
      onCreated(agreement)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al crear el acuerdo")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="relative flex max-h-[85vh] w-full max-w-lg flex-col border-2 border-black bg-white">
        <div className="flex items-start justify-between border-b-2 border-black p-6 pb-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-black/65">
              {"// Liquidaciones"}
            </p>
            <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">Nueva liquidación</h2>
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

          <p className="font-mono text-[11px] text-black/65">
            El contrato debe estar firmado y tener un evento vinculado, en la misma moneda.
          </p>

          {loadingContracts ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-black/60" />
            </div>
          ) : contracts.length === 0 ? (
            <p className="font-mono text-xs uppercase tracking-widest text-black/60">No tienes contratos firmados todavía.</p>
          ) : (
            <label className="block">
              <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Contrato firmado
              </span>
              <select
                value={linkedContractId}
                onChange={(e) => setLinkedContractId(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              >
                <option value="">Selecciona contrato...</option>
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.referenceNumber} — {c.partyBName ?? "Sin contraparte"}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block">
            <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              Tipo de acuerdo
            </span>
            <select
              value={dealType}
              onChange={(e) => setDealType(e.target.value as SettlementDealType)}
              className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            >
              {(Object.keys(DEAL_TYPE_LABEL) as SettlementDealType[]).map((d) => (
                <option key={d} value={d}>{DEAL_TYPE_LABEL[d]}</option>
              ))}
            </select>
          </label>

          {needsGuaranteed && (
            <label className="block">
              <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Importe garantizado (€)
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={guaranteedAmount}
                onChange={(e) => setGuaranteedAmount(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </label>
          )}

          {needsPercentage && (
            <label className="block">
              <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                % del artista
              </span>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={artistPercentage}
                onChange={(e) => setArtistPercentage(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </label>
          )}

          {needsThreshold && (
            <label className="block">
              <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Umbral de ingresos (€)
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={revenueThreshold}
                onChange={(e) => setRevenueThreshold(e.target.value)}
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
            Crear acuerdo
          </button>
        </div>
      </div>
    </div>
  )
}
