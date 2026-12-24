"use client"

import { useCallback, useEffect, useState } from "react"
import { getPromoterDashboard, getPromoterEvents, type PromoterDashboard, type PromoterEvent } from "@/lib/api/promoter"
import { getShows, type ShowResponse } from "@/lib/api/shows"
import { getDocumentExpiryAlerts, type DocumentExpiryAlertResponse } from "@/lib/api/band-members"
import { getPendingRiders, type PendingRiderResponse } from "@/lib/api/riders"
import { getAgendaView, type AgendaViewItem } from "@/lib/api/agenda"
import { getPromoterEmails, getPendingDrafts, getGmailStatus, type DraftReplyResponse, type EmailResponse } from "@/lib/api/emails"
import { getMyArtists } from "@/lib/api/artist"
import { getContract, getContracts, type ContractResponse } from "@/lib/api/contracts"
import { getContractInstallments, type PaymentInstallmentResponse } from "@/lib/api/finance"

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
export function useDashboardData(todayStr: string) {
  const [dashboard, setDashboard] = useState<PromoterDashboard | null>(null)
  const [pendingRiders, setPendingRiders] = useState<PendingRiderResponse[] | null>(null)
  const [emails, setEmails] = useState<EmailResponse[] | null>(null)
  const [drafts, setDrafts] = useState<DraftReplyResponse[] | null>(null)
  const [shows, setShows] = useState<ShowResponse[] | null>(null)
  const [events, setEvents] = useState<PromoterEvent[] | null>(null)
  const [docAlerts, setDocAlerts] = useState<DocumentExpiryAlertResponse[] | null>(null)
  const [agendaItems, setAgendaItems] = useState<AgendaViewItem[] | null>(null)
  const [contracts, setContracts] = useState<ContractResponse[] | null>(null)
  const [installments, setInstallments] = useState<DashboardInstallment[] | null>(null)
  // Datos para "Primeros pasos": null = cargando o no disponible (en ese caso el bloque no se muestra).
  const [gmailConnected, setGmailConnected] = useState<boolean | null>(null)
  const [artistCount, setArtistCount] = useState<number | null>(null)
  const [contractCount, setContractCount] = useState<number | null>(null)

  useEffect(() => {
    getPromoterDashboard().then(setDashboard).catch(console.error)
    getPendingRiders().then(setPendingRiders).catch(() => setPendingRiders([]))
    getPromoterEmails().then(setEmails).catch(() => setEmails([]))
    getPendingDrafts().then(setDrafts).catch(() => setDrafts([]))
    getGmailStatus().then((s) => setGmailConnected(s.connected)).catch(() => setGmailConnected(null))
    getMyArtists().then((a) => setArtistCount(a.length)).catch(() => setArtistCount(null))
    getShows().then(setShows).catch(() => setShows([]))
    getPromoterEvents().then(setEvents).catch(() => setEvents([]))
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
