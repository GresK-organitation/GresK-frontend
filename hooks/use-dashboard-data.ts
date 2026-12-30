"use client"

import { useCallback, useEffect, useState } from "react"
import { getBringThemMilestones, getPromoterDashboard, getPromoterEvents } from "@/lib/api/promoter"
import type { BringThemMilestone, PromoterDashboard, PromoterEvent } from "@/lib/api/types/promoter"
import { getShows } from "@/lib/api/show"
import type { ShowResponse } from "@/lib/api/types/show"
import { getDocumentExpiryAlerts, getMyArtists } from "@/lib/api/artist"
import type { DocumentExpiryAlertResponse } from "@/lib/api/types/artist"
import { getPendingRiders } from "@/lib/api/rider"
import type { PendingRiderResponse } from "@/lib/api/types/rider"
import { getAgendaView } from "@/lib/api/agenda"
import type { AgendaViewItem } from "@/lib/api/types/agenda"
import { getPromoterEmails, getPendingDrafts, getGmailStatus } from "@/lib/api/email"
import type { DraftReplyResponse, EmailResponse } from "@/lib/api/types/email"
import { getContract, getContracts } from "@/lib/api/contract"
import type { ContractResponse } from "@/lib/api/types/contract"
import { getContractInstallments } from "@/lib/api/finance"
import type { PaymentInstallmentResponse } from "@/lib/api/types/finance"
import { loadFailed } from "@/lib/toast"

/** Plazo de pago con los datos del contrato al que pertenece. */
export interface DashboardInstallment extends PaymentInstallmentResponse {
  contractId: string
  referenceNumber: string
  partyBName: string | null
  linkedEventId: string | null
}

const LIVE_CONTRACT_STATUSES = ["DRAFT", "SENT", "DELIVERED", "SIGNED"]
const MAX_CONTRACTS = 25

/**
 * Carga del dashboard por bloques independientes: cada fuente tiene su propio
 * estado (`null` = cargando) para que un bloque lento o caído no bloquee al resto.
 */
export type DashboardData = ReturnType<typeof useDashboardData>

export function useDashboardData(todayStr: string) {
  const [dashboard, setDashboard] = useState<PromoterDashboard | null>(null)
  const [pendingRiders, setPendingRiders] = useState<PendingRiderResponse[] | null>(null)
  const [emails, setEmails] = useState<EmailResponse[] | null>(null)
  const [drafts, setDrafts] = useState<DraftReplyResponse[] | null>(null)
  const [shows, setShows] = useState<ShowResponse[] | null>(null)
  const [events, setEvents] = useState<PromoterEvent[] | null>(null)
  const [docAlerts, setDocAlerts] = useState<DocumentExpiryAlertResponse[] | null>(null)
  const [milestones, setMilestones] = useState<BringThemMilestone[] | null>(null)
  const [agendaItems, setAgendaItems] = useState<AgendaViewItem[] | null>(null)
  const [contracts, setContracts] = useState<ContractResponse[] | null>(null)
  const [installments, setInstallments] = useState<DashboardInstallment[] | null>(null)
  // Datos para "Primeros pasos": null = cargando o no disponible (en ese caso el bloque no se muestra).
  const [gmailConnected, setGmailConnected] = useState<boolean | null>(null)
  const [artistCount, setArtistCount] = useState<number | null>(null)
  const [contractCount, setContractCount] = useState<number | null>(null)

  useEffect(() => {
    getPromoterDashboard().then(setDashboard).catch(loadFailed("las cifras del panel"))
    getPendingRiders().then(setPendingRiders).catch(() => setPendingRiders([]))
    getPromoterEmails().then(setEmails).catch(() => setEmails([]))
    getPendingDrafts().then(setDrafts).catch(() => setDrafts([]))
    getGmailStatus().then((s) => setGmailConnected(s.connected)).catch(() => setGmailConnected(null))
    getMyArtists().then((a) => setArtistCount(a.length)).catch(() => setArtistCount(null))
    getShows().then(setShows).catch(() => setShows([]))
    getPromoterEvents().then(setEvents).catch(() => setEvents([]))
    getBringThemMilestones().then(setMilestones).catch(() => setMilestones([]))
    getDocumentExpiryAlerts()
      .then((a) => setDocAlerts(a.filter((x) => !x.read)))
      .catch(() => setDocAlerts([]))

    // Contratos vivos → detalle (para su evento vinculado) → calendario de pagos.
    getContracts()
      .then(async (list) => {
        setContractCount(list.length)
        const live = list.filter((c) => LIVE_CONTRACT_STATUSES.includes(c.status)).slice(0, MAX_CONTRACTS)
        const details = (await Promise.all(live.map((c) => getContract(c.id).catch(() => null)))).filter(
          (c): c is ContractResponse => c !== null,
        )
        const plans = await Promise.all(
          details
            .filter((c) => c.status !== "DRAFT")
            .map((c) =>
              getContractInstallments(c.id)
                .then((rows) =>
                  rows.map<DashboardInstallment>((i) => ({
                    ...i,
                    contractId: c.id,
                    referenceNumber: c.referenceNumber,
                    partyBName: c.partyB?.name ?? null,
                    linkedEventId: c.linkedEventId,
                  })),
                )
                .catch(() => [] as DashboardInstallment[]),
            ),
        )
        setContracts(details)
        setInstallments(plans.flat())
      })
      .catch(() => {
        setContracts([])
        setInstallments([])
      })
  }, [])

  useEffect(() => {
    getAgendaView(todayStr, todayStr)
      .then((r) => setAgendaItems(r.items))
      .catch(() => setAgendaItems([]))
  }, [todayStr])

  const reloadAgenda = useCallback(() => {
    getAgendaView(todayStr, todayStr)
      .then((r) => setAgendaItems(r.items))
      .catch(() => {})
  }, [todayStr])

  const reloadEmails = useCallback(() => {
    getPromoterEmails().then(setEmails).catch(() => {})
    getPendingDrafts().then(setDrafts).catch(() => {})
  }, [])

  return {
    dashboard,
    pendingRiders,
    emails,
    setEmails,
    drafts,
    setDrafts,
    shows,
    events,
    docAlerts,
    milestones,
    agendaItems,
    setAgendaItems,
    contracts,
    installments,
    gmailConnected,
    artistCount,
    contractCount,
    reloadAgenda,
    reloadEmails,
  }
}
