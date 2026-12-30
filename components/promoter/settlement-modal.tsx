"use client"

import { useEffect, useState } from "react"
import { X, Loader2, AlertCircle } from "lucide-react"
import { getContracts } from "@/lib/api/contract"
import type { ContractSummaryResponse } from "@/lib/api/types/contract"
import { correctSettlement } from "@/lib/api/finance"
import type { PercentageBase, SettlementDealType, SettlementResponse, SettlementTerms } from "@/lib/api/types/finance"
import { amountText, parseAmount } from "@/lib/promoter/expenses"
import {
  DEAL_TYPE_LABEL,
  PERCENTAGE_BASE_LABEL,
  createSettlement,
  hasGuarantee,
  hasPercentage,
  hasThreshold,
  isCommissionMissing,
  usesCommission,
} from "@/lib/promoter/settlements"
import { errorMessage } from "@/lib/toast"
import { EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"

const FIELD = "w-full border border-black bg-white px-3 py-2 text-base text-black focus:bg-[#F4F1EA]"

/** Crea una liquidación a partir de un contrato firmado o, con `correcting`, sustituye una que estaba mal. */
export function SettlementModal({ correcting, onClose, onSaved }: {
  correcting?: SettlementResponse
  onClose: () => void
  onSaved: (settlement: SettlementResponse) => void
}) {
  const [contracts, setContracts] = useState<ContractSummaryResponse[]>([])
  const [loadingContracts, setLoadingContracts] = useState(!correcting)
  const [linkedContractId, setLinkedContractId] = useState(correcting?.linkedContractId ?? "")
  const [dealType, setDealType] = useState<SettlementDealType>(correcting?.dealType ?? "FLAT_FEE")
  const [percentageBase, setPercentageBase] = useState<PercentageBase>(correcting?.percentageBase ?? "NET_BOX_OFFICE")
  const [guaranteedAmount, setGuaranteedAmount] = useState(amountText(correcting?.guaranteedAmount))
  const [artistPercentage, setArtistPercentage] = useState(amountText(correcting?.artistPercentage))
  const [revenueThreshold, setRevenueThreshold] = useState(amountText(correcting?.revenueThreshold))
  const [commission, setCommission] = useState(correcting && usesCommission(correcting) ? amountText(correcting.ticketingCommissionDeducted) : "")
  /** Al crear solo se pide si no está en los gastos; al corregir, se enseña para poder cambiarla. */
  const [asksCommission, setAsksCommission] = useState(!!correcting)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (correcting) return
    getContracts("SIGNED")
      .then(setContracts)
      .catch(() => setContracts([]))
      .finally(() => setLoadingContracts(false))
  }, [correcting])

  const showCommission = asksCommission && usesCommission({ dealType, percentageBase })
  const isValid =
    linkedContractId !== "" &&
    (!hasGuarantee(dealType) || guaranteedAmount.trim() !== "") &&
    (!hasPercentage(dealType) || artistPercentage.trim() !== "") &&
    (!hasThreshold(dealType) || revenueThreshold.trim() !== "")

  async function handleSubmit() {
    if (!isValid) return
    const amount = (needed: boolean, text: string) => (needed ? parseAmount(text) ?? undefined : undefined)
    const terms: SettlementTerms = {
      dealType,
      guaranteedAmount: amount(hasGuarantee(dealType), guaranteedAmount),
      artistPercentage: amount(hasPercentage(dealType), artistPercentage),
      revenueThreshold: amount(hasThreshold(dealType), revenueThreshold),
      percentageBase: hasPercentage(dealType) ? percentageBase : undefined,
    }
    const ticketingCommission = amount(showCommission, commission)
    if ([terms.guaranteedAmount, terms.artistPercentage, terms.revenueThreshold, ticketingCommission].some(Number.isNaN)) {
      setError("Revisa los importes: escribe solo números, por ejemplo 1.250,50.")
      return
    }
    try {
      setSaving(true)
      setError(null)
      onSaved(correcting
        ? await correctSettlement(correcting.id, { ...terms, ticketingCommission })
        : await createSettlement(linkedContractId, terms, ticketingCommission))
      onClose()
    } catch (e) {
      if (isCommissionMissing(e)) setAsksCommission(true)
      setError(errorMessage(e, "No se pudo guardar la liquidación."))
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
            <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">{correcting ? "Corregir la liquidación" : "Nueva liquidación"}</h2>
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
            <div className="flex items-center gap-2 border border-[#FF3B00] bg-white p-3 text-sm font-semibold text-black" role="alert">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <p className="text-sm text-black/65">
            {correcting
              ? "Se anula la anterior y se calcula otra con estos datos, en borrador. Los pagos ya hechos no se tocan."
              : "El contrato debe estar firmado y tener un evento vinculado, en la misma moneda."}
          </p>

          {correcting ? null : loadingContracts ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-black/60" />
            </div>
          ) : contracts.length === 0 ? (
            <p className="font-mono text-xs uppercase tracking-widest text-black/60">No tienes contratos firmados todavía.</p>
          ) : (
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-black">
                Contrato firmado
              </span>
              <select
                value={linkedContractId}
                onChange={(e) => setLinkedContractId(e.target.value)}
                className={FIELD}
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
            <span className="mb-1 block text-sm font-semibold text-black">
              Tipo de acuerdo
            </span>
            <select
              value={dealType}
              onChange={(e) => setDealType(e.target.value as SettlementDealType)}
              className={FIELD}
            >
              {(Object.keys(DEAL_TYPE_LABEL) as SettlementDealType[]).map((d) => (
                <option key={d} value={d}>{DEAL_TYPE_LABEL[d]}</option>
              ))}
            </select>
          </label>

          {hasGuarantee(dealType) && (
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-black">
                Importe garantizado, sin IVA
              </span>
              <input
                inputMode="decimal"
                value={guaranteedAmount}
                onChange={(e) => setGuaranteedAmount(e.target.value)}
                className={FIELD}
              />
            </label>
          )}

          {hasPercentage(dealType) && (
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-black">
                % del artista
              </span>
              <input
                inputMode="decimal"
                value={artistPercentage}
                onChange={(e) => setArtistPercentage(e.target.value)}
                className={FIELD}
              />
            </label>
          )}

          {hasThreshold(dealType) && (
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-black">
                El porcentaje cuenta a partir de
              </span>
              <input
                inputMode="decimal"
                value={revenueThreshold}
                onChange={(e) => setRevenueThreshold(e.target.value)}
                className={FIELD}
              />
            </label>
          )}

          {hasPercentage(dealType) && (
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-black">Sobre qué va el porcentaje</span>
              <select value={percentageBase} onChange={(e) => setPercentageBase(e.target.value as PercentageBase)} className={FIELD}>
                {(Object.keys(PERCENTAGE_BASE_LABEL) as PercentageBase[]).map((b) => (
                  <option key={b} value={b}>{PERCENTAGE_BASE_LABEL[b]}</option>
                ))}
              </select>
              <span className="mt-1 block text-sm text-black/65">Míralo en el contrato: cambia lo que cobra el artista.</span>
            </label>
          )}

          {showCommission && (
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-black">Comisión de venta de entradas, sin IVA</span>
              <input inputMode="decimal" value={commission} onChange={(e) => setCommission(e.target.value)} className={FIELD} />
              <span className="mt-1 block text-sm text-black/65">
                El total que se queda quien vende las entradas. Escribe 0 si no cobra nada{correcting ? ", o déjalo vacío para usar la de tus gastos" : ""}.
              </span>
            </label>
          )}

          <button
            onClick={handleSubmit}
            disabled={!isValid || saving}
            className={`w-full ${EDITORIAL_BTN_INVERSE}`}
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {correcting ? "Corregir y volver a calcular" : "Crear y calcular"}
          </button>
        </div>
      </div>
    </div>
  )
}
