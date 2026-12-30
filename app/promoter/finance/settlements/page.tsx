"use client"

import { HelpTip } from "@/components/ui/help-tip"
import { useEffect, useState } from "react"
import Link from "next/link"
import {
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialBackLink,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { getSettlements } from "@/lib/api/finance"
import type { SettlementResponse } from "@/lib/api/types/finance"
import { eur } from "@/lib/promoter/expenses"
import { DEAL_TYPE_LABEL, SETTLEMENT_STATUS } from "@/lib/promoter/settlements"
import { SettlementModal } from "@/components/promoter/settlement-modal"

export default function SettlementsPage() {
  const [settlements, setSettlements] = useState<SettlementResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)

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
                    <span className={`px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest ${SETTLEMENT_STATUS[s.status].className}`}>
                      {SETTLEMENT_STATUS[s.status].label}
                    </span>
                    <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                      {DEAL_TYPE_LABEL[s.dealType]}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-black/60">
                    Artista <span className="font-bold text-black">{s.artistName ?? "Sin nombre"}</span>
                    {s.eventTitle && <> · {s.eventTitle}</>}
                  </p>
                  {s.overpaidAmount > 0 && (
                    <p className="mt-1 text-sm text-black">Le has pagado {eur(s.overpaidAmount, s.currency)} de más</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <div className="text-right">
                    <p className="font-sans text-xl font-black text-black">
                      {eur(s.artistPayableAmount, s.currency)}
                    </p>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">le toca al artista</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-black group-hover:text-[#c42e00]">-&gt;</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </PromoterPage>

      {showModal && (
        <SettlementModal
          onClose={() => setShowModal(false)}
          onSaved={(created) => setSettlements((prev) => [created, ...prev])}
        />
      )}
    </>
  )
}
