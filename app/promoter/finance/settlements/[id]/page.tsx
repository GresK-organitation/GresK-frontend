"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Loader2 } from "lucide-react"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialBackLink,
  EmptyBlock,
  PromoterPage,
  SectionHeading,
  SkeletonBlock,
} from "@/components/ui/editorial"
import {
  getSettlement,
  calculateSettlement,
  approveSettlement,
  voidSettlement,
  type SettlementResponse,
  type SettlementDealType,
  type SettlementStatus,
} from "@/lib/api/finance"

const DEAL_TYPE_LABEL: Record<SettlementDealType, string> = {
  FLAT_FEE: "Caché fijo",
  VERSUS: "Versus (fijo vs. %)",
  DOOR_SPLIT: "Reparto de taquilla (%)",
  GUARANTEED_MIN_PLUS_PERCENTAGE: "Mínimo garantizado + %",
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
  return new Intl.NumberFormat("es-ES", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount)
}

export default function SettlementDetailPage() {
  const { id } = useParams<{ id: string }>()

  const [settlement, setSettlement] = useState<SettlementResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [acting, setActing] = useState(false)
  const [showApproveConfirm, setShowApproveConfirm] = useState(false)

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  async function load() {
    try {
      setLoading(true)
      const data = await getSettlement(id)
      setSettlement(data)
    } catch {
      setError("No se pudo cargar la liquidación")
    } finally {
      setLoading(false)
    }
  }

  async function handleRecalculate() {
    if (!settlement) return
    try {
      setActing(true)
      const updated = await calculateSettlement(settlement.settlementAgreementId)
      setSettlement(updated)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al recalcular")
    } finally {
      setActing(false)
    }
  }

  async function handleApprove() {
    if (!settlement) return
    try {
      setActing(true)
      const updated = await approveSettlement(settlement.id)
      setSettlement(updated)
      setShowApproveConfirm(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al aprobar")
    } finally {
      setActing(false)
    }
  }

  async function handleVoid() {
    if (!settlement) return
    try {
      setActing(true)
      await voidSettlement(settlement.id)
      setSettlement({ ...settlement, status: "VOIDED" })
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al anular")
    } finally {
      setActing(false)
    }
  }

  return (
    <PromoterPage>
        <EditorialBackLink href="/promoter/finance/settlements" label="LIQUIDACIONES" />

        {loading && (
          <div className="space-y-4">
            <SkeletonBlock className="h-24" />
            <SkeletonBlock className="h-48" />
          </div>
        )}

        {error && !settlement && <EmptyBlock title={error} />}

        {settlement && (
          <>
            <div className="mb-8 border-b-2 border-black pb-4 sm:pb-6">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className={`px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest ${STATUS_STYLE[settlement.status]}`}>
                  {STATUS_LABEL[settlement.status]}
                </span>
                <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                  {DEAL_TYPE_LABEL[settlement.dealType]}
                </span>
              </div>
              <h1 className="editorial-title font-sans text-[1.65rem] font-black uppercase leading-none tracking-tight text-black sm:text-5xl">
                GRESK <span className="text-[#FF3B00]">{"//"}</span> Liquidación
              </h1>
              <Link
                href={`/promoter/contracts/${settlement.linkedContractId}`}
                className="mt-3 inline-block font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#FF3B00]"
              >
                Ver contrato vinculado →
              </Link>
            </div>

            {error && (
              <p className="mb-6 border border-[#FF3B00] bg-white p-3 font-mono text-xs uppercase tracking-widest text-[#FF3B00]">
                {error}
              </p>
            )}

            <section className="mb-10">
              <SectionHeading index="01" title="Desglose" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Stat label="Taquilla bruta" value={formatMoney(settlement.grossBoxOffice, settlement.currency)} />
                <Stat label="Taquilla neta" value={formatMoney(settlement.netBoxOffice, settlement.currency)} />
                <Stat label="Comisión ticketing deducida" value={formatMoney(settlement.ticketingCommissionDeducted, settlement.currency)} />
                <Stat label="Componente garantizado" value={formatMoney(settlement.guaranteedComponent, settlement.currency)} />
                <Stat label="Componente porcentual" value={formatMoney(settlement.percentageComponent, settlement.currency)} />
                <Stat label="A pagar al artista" value={formatMoney(settlement.artistPayableAmount, settlement.currency)} inverse />
              </div>
            </section>

            <section>
              <SectionHeading index="02" title="Términos del acuerdo" />
              <div className={`grid gap-4 p-5 sm:grid-cols-3 ${EDITORIAL_CARD}`}>
                {settlement.guaranteedAmount != null && (
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Garantizado</p>
                    <p className="mt-1 font-sans font-black text-black">{formatMoney(settlement.guaranteedAmount, settlement.currency)}</p>
                  </div>
                )}
                {settlement.artistPercentage != null && (
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">% artista</p>
                    <p className="mt-1 font-sans font-black text-black">{settlement.artistPercentage}%</p>
                  </div>
                )}
                {settlement.revenueThreshold != null && (
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Umbral de ingresos</p>
                    <p className="mt-1 font-sans font-black text-black">{formatMoney(settlement.revenueThreshold, settlement.currency)}</p>
                  </div>
                )}
              </div>
            </section>

            {settlement.status !== "PAID" && (
              <section className="mt-10 flex flex-wrap items-center gap-3">
                {settlement.status === "DRAFT" && (
                  <>
                    <button onClick={handleRecalculate} disabled={acting} className={EDITORIAL_BTN}>
                      {acting && <Loader2 className="h-4 w-4 animate-spin" />}
                      Recalcular
                    </button>
                    {!showApproveConfirm ? (
                      <button
                        onClick={() => setShowApproveConfirm(true)}
                        disabled={acting}
                        className={EDITORIAL_BTN_INVERSE}
                      >
                        Aprobar
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3 border-2 border-[#FF3B00] bg-white px-4 py-3">
                        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">
                          Es irreversible y generará un plazo de pago (saldo). ¿Confirmar?
                        </span>
                        <button onClick={handleApprove} disabled={acting} className={EDITORIAL_BTN_INVERSE}>
                          Sí, aprobar
                        </button>
                        <button
                          onClick={() => setShowApproveConfirm(false)}
                          className="font-mono text-xs font-bold uppercase tracking-widest text-black hover:text-[#FF3B00]"
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </>
                )}
                {settlement.status === "APPROVED" && (
                  <button
                    onClick={handleVoid}
                    disabled={acting}
                    className="inline-flex items-center justify-center gap-2 border-2 border-[#FF3B00] bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00] transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
                  >
                    {acting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Anular liquidación
                  </button>
                )}
              </section>
            )}
          </>
        )}
    </PromoterPage>
  )
}

function Stat({ label, value, inverse = false }: { label: string; value: string; inverse?: boolean }) {
  return (
    <div className={`p-5 ${inverse ? "border border-black bg-black text-white" : EDITORIAL_CARD}`}>
      <p className={`font-mono text-[11px] font-bold uppercase tracking-widest ${inverse ? "text-white/60" : "text-black/65"}`}>{label}</p>
      <p className="mt-2 font-sans text-xl font-black">{value}</p>
    </div>
  )
}
