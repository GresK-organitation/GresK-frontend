"use client"

import { useState } from "react"
import { useLoad } from "@/hooks/use-load"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EDITORIAL_INPUT,
  EditorialBackLink,
  EmptyBlock,
  PromoterPage,
  SectionHeading,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { getSettlement, calculateSettlement, approveSettlement, voidSettlement } from "@/lib/api/finance"
import type { SettlementResponse } from "@/lib/api/types/finance"
import { SettlementModal } from "@/components/promoter/settlement-modal"
import { amountText, parseAmount, percent } from "@/lib/promoter/expenses"
import { DEAL_TYPE_LABEL, PERCENTAGE_BASE_LABEL, SETTLEMENT_STATUS, hasPercentage, isCommissionMissing } from "@/lib/promoter/settlements"
import { errorMessage } from "@/lib/toast"

function formatMoney(amount: number | null, currency = "EUR") {
  if (amount == null) return "—"
  return new Intl.NumberFormat("es-ES", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount)
}

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })

export default function SettlementDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const { data: settlement, loading, error: loadError, reload, setData } = useLoad(id, () => getSettlement(id))
  const setSettlement = (updated: SettlementResponse) => setData(() => updated)
  const [actionError, setError] = useState<string | null>(null)
  const error = loadError ? "No se pudo cargar la liquidación" : actionError
  const [acting, setActing] = useState(false)
  const [showApproveConfirm, setShowApproveConfirm] = useState(false)
  const [correcting, setCorrecting] = useState(false)
  /** La comisión de venta, solo si al recalcular no está en los gastos. */
  const [commission, setCommission] = useState<string | null>(null)

  /** Hace una acción y enseña su error si falla. */
  async function run(action: () => Promise<void>, fallback: string) {
    try {
      setActing(true)
      setError(null)
      await action()
    } catch (e) {
      if (isCommissionMissing(e)) setCommission(amountText(settlement?.ticketingCommissionDeducted))
      setError(errorMessage(e, fallback))
    } finally {
      setActing(false)
    }
  }

  const recalculate = () => run(async () => {
    if (!settlement) return
    const typed = commission === null ? null : parseAmount(commission)
    if (Number.isNaN(typed)) throw new Error("Escribe la comisión solo con números, por ejemplo 1.250,50.")
    setSettlement(await calculateSettlement(settlement.settlementAgreementId, typed ?? undefined))
    setCommission(null)
  }, "No se pudo volver a calcular.")

  const approve = () => run(async () => {
    setShowApproveConfirm(false)
    if (settlement) setSettlement(await approveSettlement(settlement.id))
  }, "No se pudo aprobar la liquidación.")

  const cancel = () => run(async () => {
    if (!settlement) return
    await voidSettlement(settlement.id)
    reload()
  }, "No se pudo anular la liquidación.")

  const money = (amount: number | null) => formatMoney(amount, settlement?.currency)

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
                <span className={`px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest ${SETTLEMENT_STATUS[settlement.status].className}`}>
                  {SETTLEMENT_STATUS[settlement.status].label}
                </span>
                <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                  {DEAL_TYPE_LABEL[settlement.dealType]}
                </span>
              </div>
              <h1 className="editorial-title font-sans text-[1.65rem] font-black uppercase leading-none tracking-tight text-black sm:text-5xl">
                GRESK <span className="text-[#FF3B00]">{"//"}</span> Liquidación
              </h1>
              <p className="mt-3 text-sm text-black/80">
                {[settlement.artistName, settlement.eventTitle, settlement.eventDate && formatDate(settlement.eventDate)].filter(Boolean).join(" · ")}
              </p>
              <Link
                href={`/promoter/contracts/${settlement.linkedContractId}`}
                className="mt-3 inline-block font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#c42e00]"
              >
                Ver contrato vinculado →
              </Link>
            </div>

            {error && (
              <p role="alert" className="mb-6 border border-[#FF3B00] bg-white p-3 text-sm font-semibold text-black">
                {error}
              </p>
            )}

            <section className="mb-10">
              <SectionHeading index="01" title="Desglose" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Stat label="Taquilla, con IVA" value={money(settlement.grossBoxOffice)} />
                {settlement.vatDeducted > 0 && (
                  <Stat label={`IVA de las entradas (${percent(settlement.ticketVatRate)})`} value={`− ${money(settlement.vatDeducted)}`} />
                )}
                <Stat label="Comisión de venta de entradas" value={`− ${money(settlement.ticketingCommissionDeducted)}`} />
                <Stat label="Taquilla que se reparte" value={money(settlement.netBoxOffice)} />
                <Stat label="Parte garantizada" value={money(settlement.guaranteedComponent)} />
                <Stat label="Parte por porcentaje" value={money(settlement.percentageComponent)} />
                <Stat label="Le toca al artista" value={money(settlement.artistPayableAmount)} inverse />
                {settlement.status !== "VOIDED" && <Stat label="Ya pagado, antes de retenciones" value={money(settlement.paidAmount)} />}
              </div>
              {settlement.overpaidAmount > 0 && (
                <p className="mt-4 border-2 border-[#FF3B00] bg-white p-4 text-sm text-black">
                  <strong>Saldo a tu favor: {money(settlement.overpaidAmount)}.</strong> Los anticipos superan lo que le toca al artista. Pídele la
                  diferencia o descuéntala del próximo contrato.
                </p>
              )}
            </section>

            <section>
              <SectionHeading index="02" title="Términos del acuerdo" />
              <div className={`grid gap-4 p-5 sm:grid-cols-3 ${EDITORIAL_CARD}`}>
                {settlement.guaranteedAmount != null && (
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Garantizado</p>
                    <p className="mt-1 font-sans font-black text-black">{money(settlement.guaranteedAmount)}</p>
                  </div>
                )}
                {settlement.artistPercentage != null && (
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">% artista</p>
                    <p className="mt-1 font-sans font-black text-black">{settlement.artistPercentage}%</p>
                  </div>
                )}
                {hasPercentage(settlement.dealType) && (
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Sobre</p>
                    <p className="mt-1 font-sans font-black text-black">{PERCENTAGE_BASE_LABEL[settlement.percentageBase]}</p>
                  </div>
                )}
                {settlement.revenueThreshold != null && (
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">El % cuenta a partir de</p>
                    <p className="mt-1 font-sans font-black text-black">{money(settlement.revenueThreshold)}</p>
                  </div>
                )}
              </div>
            </section>

            {settlement.status === "DRAFT" && !settlement.saleOver && (
              <p className="mt-10 border border-black bg-white p-4 text-sm text-black">
                <strong>Es una simulación</strong> con las entradas vendidas hasta ahora. Podrás aprobarla cuando empiece el concierto.
              </p>
            )}

            {commission !== null && (
              <label className="mt-10 block max-w-sm">
                <span className="mb-1 block text-sm font-semibold text-black">Comisión de venta de entradas, sin IVA</span>
                <input inputMode="decimal" value={commission} onChange={(e) => setCommission(e.target.value)} className={EDITORIAL_INPUT} />
                <span className="mt-1 block text-sm text-black/65">No está en los gastos de la producción. Escribe 0 si no hay.</span>
              </label>
            )}

            {settlement.agreementActive && settlement.status !== "PAID" && (
              <section className="mt-10 flex flex-wrap items-center gap-3">
                {settlement.status === "DRAFT" && !showApproveConfirm && (
                  <>
                    <button onClick={() => setShowApproveConfirm(true)} disabled={acting || !settlement.saleOver} className={EDITORIAL_BTN_INVERSE}>
                      Aprobar
                    </button>
                    <button onClick={recalculate} disabled={acting} className={EDITORIAL_BTN}>
                      {acting && <Loader2 className="h-4 w-4 animate-spin" />}
                      Volver a calcular
                    </button>
                  </>
                )}
                {showApproveConfirm && (
                  <div className="flex flex-wrap items-center gap-3 border-2 border-black bg-white px-4 py-3">
                    <p className="max-w-xl text-sm text-black">
                      Los plazos pendientes del contrato se cambian por uno solo con lo que falta por pagar. Si ves un error después, podrás
                      corregirla mientras no esté pagada.
                    </p>
                    <button onClick={approve} disabled={acting} className={EDITORIAL_BTN_INVERSE}>Sí, aprobar</button>
                    <button onClick={() => setShowApproveConfirm(false)} className={EDITORIAL_BTN}>Cancelar</button>
                  </div>
                )}
                {!showApproveConfirm && (
                  <button onClick={() => setCorrecting(true)} disabled={acting} className={EDITORIAL_BTN}>
                    Corregir los datos
                  </button>
                )}
                {settlement.status === "APPROVED" && (
                  <button
                    onClick={cancel}
                    disabled={acting}
                    className="inline-flex items-center justify-center gap-2 border-2 border-[#FF3B00] bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00] transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
                  >
                    {acting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Anular liquidación
                  </button>
                )}
              </section>
            )}
            {settlement.status === "VOIDED" && (
              <p className="mt-4 text-sm text-black/65">
                {settlement.agreementActive
                  ? "Los plazos que había antes de aprobarla vuelven a estar pendientes."
                  : "Ya no cuenta: la sustituye otra liquidación de este contrato."}
              </p>
            )}

            {correcting && (
              <SettlementModal
                correcting={settlement}
                onClose={() => setCorrecting(false)}
                onSaved={(corrected) => router.push(`/promoter/finance/settlements/${corrected.id}`)}
              />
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
