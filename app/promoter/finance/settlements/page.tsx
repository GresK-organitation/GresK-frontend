"use client"

import { HelpTip } from "@/components/ui/help-tip"
import { useEffect, useState } from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import {
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialBackLink,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { getSettlements, calculateSettlement, voidSettlementAgreement } from "@/lib/api/finance"
import type {
  SettlementAgreementResponse,
  SettlementResponse,
  SettlementDealType,
  SettlementStatus,
} from "@/lib/api/types/finance"
import { errorMessage, toast } from "@/lib/toast"
import { SettlementAgreementModal } from "@/components/promoter/settlement-agreement-modal"

const DEAL_TYPE_LABEL: Record<SettlementDealType, string> = {
  FLAT_FEE: "Caché fijo",
  VERSUS: "Versus",
  DOOR_SPLIT: "Reparto de taquilla",
  GUARANTEED_MIN_PLUS_PERCENTAGE: "Mínimo + %",
}

const STATUS_LABEL: Record<SettlementStatus, string> = {
  DRAFT: "Borrador",
  APPROVED: "Aprobada",
  PAID: "Pagada",
  VOIDED: "Anulada",
}

const STATUS_STYLE: Record<SettlementStatus, string> = {
  DRAFT: "border border-black/40 bg-white text-black/60",
  APPROVED: "border border-black bg-white text-black",
  PAID: "border border-black bg-black text-white",
  VOIDED: "border border-[#FF3B00] bg-white text-[#FF3B00]",
}

function formatMoney(amount: number | null, currency = "EUR") {
  if (amount == null) return "—"
  return new Intl.NumberFormat("es-ES", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount)
}

export default function SettlementsPage() {
  const [settlements, setSettlements] = useState<SettlementResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [calculating, setCalculating] = useState(false)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    try {
      setLoading(true)
      const data = await getSettlements()
      setSettlements(data)
    } catch {
      setError("No se pudieron cargar las liquidaciones")
    } finally {
      setLoading(false)
    }
  }

  async function handleCreated(agreement: SettlementAgreementResponse) {
    setCalculating(true)
    try {
      const settlement = await calculateSettlement(agreement.id)
      setSettlements((prev) => [settlement, ...prev])
    } catch (e) {
      // Sin cálculo no sale en la lista: se deshace el acuerdo para poder crearlo otra vez.
      await voidSettlementAgreement(agreement.id).catch(() => {})
      toast.error(errorMessage(e, "No se pudo calcular la liquidación. Créala de nuevo."))
    } finally {
      setCalculating(false)
    }
  }

  return (
    <>
      <PromoterPage>
        <EditorialBackLink href="/promoter/finance" label="FINANZAS" />

        <EditorialPageTitle
          eyebrow="Panel de promotora"
          title="Liquidaciones"
          help={<HelpTip term="liquidacion" />}
          action={
            <button onClick={() => setShowModal(true)} className={EDITORIAL_BTN_INVERSE}>
              + Nueva liquidación
            </button>
          }
        />
        <p className="-mt-4 mb-8 font-mono text-xs text-black/60 sm:-mt-6">
          Reparto de taquilla con artistas a partir de contratos firmados
        </p>

        {calculating && (
          <p className="mb-4 flex items-center gap-2 text-sm text-black/65" role="status">
            <Loader2 className="h-4 w-4 animate-spin" /> Calculando la liquidación…
          </p>
        )}

        {loading && (
          <div className="space-y-4">
            <SkeletonBlock className="h-24" />
            <SkeletonBlock className="h-24" />
          </div>
        )}

        {error && <EmptyBlock title={error} />}

        {!loading && !error && settlements.length === 0 && (
          <EmptyBlock title="Sin liquidaciones" description="Crea la primera a partir de un contrato firmado" />
        )}

        {!loading && !error && settlements.length > 0 && (
          <div className="space-y-4">
            {settlements.map((s) => (
              <Link
                key={s.id}
                href={`/promoter/finance/settlements/${s.id}`}
                className={`group flex items-center justify-between gap-4 p-5 transition-colors hover:bg-[#F4F1EA] ${EDITORIAL_CARD}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest ${STATUS_STYLE[s.status]}`}>
                      {STATUS_LABEL[s.status]}
                    </span>
                    <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                      {DEAL_TYPE_LABEL[s.dealType]}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-black/60">
                    Artista <span className="font-bold text-black">{s.artistName ?? "Sin nombre"}</span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <div className="text-right">
                    <p className="font-sans text-xl font-black text-black">
                      {formatMoney(s.artistPayableAmount, s.currency)}
                    </p>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">a pagar</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-black group-hover:text-[#FF3B00]">-&gt;</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </PromoterPage>

      {showModal && (
        <SettlementAgreementModal
          onClose={() => setShowModal(false)}
          onCreated={handleCreated}
        />
      )}
    </>
  )
}
