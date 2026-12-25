"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { PromoterCalendar } from "@/components/promoter/promoter-calendar"
import { RiderChecklistModal } from "@/components/promoter/rider-checklist-modal"
import { DocumentExpiryAlerts } from "@/components/promoter/document-expiry-alerts"
import { AgendaEntryModal } from "@/components/promoter/agenda-entry-modal"
import { pickActiveShows } from "@/components/promoter/next-show-card"
import { NowList } from "@/components/promoter/now-list"
import { AgendaToday } from "@/components/promoter/dashboard/agenda-today"
import { InboxBlock } from "@/components/promoter/dashboard/inbox-block"
import { PaymentsDue } from "@/components/promoter/dashboard/payments-due"
import { WeeklySummary } from "@/components/promoter/dashboard/weekly-summary"
import { ActiveShows } from "@/components/promoter/dashboard/active-shows"
import { BringThemLink } from "@/components/promoter/dashboard/bring-them-link"
import { CustomizePanel, type DashboardPrefs } from "@/components/promoter/dashboard/customize-panel"
import { buildStartSteps, GettingStarted } from "@/components/promoter/dashboard/getting-started"
import { QuickActions } from "@/components/promoter/quick-actions"
import { completeAgendaEntry, deleteAgendaEntry } from "@/lib/api/agenda"
import { buildNowItems } from "@/lib/promoter/now-items"
import { buildShowHealth, type HealthItem } from "@/lib/promoter/show-health"
import { useDashboardData } from "@/hooks/use-dashboard-data"
import { errorMessage, toast } from "@/lib/toast"
import { useLocalPref } from "@/hooks/use-local-pref"
import { EDITORIAL_CARD, EditorialPageTitle, PromoterPage, SectionHeading, SkeletonBlock } from "@/components/ui/editorial"

// ── Bloques configurables ────────────────────────────────────────────────────

const BLOCKS = [
  { id: "ahora", label: "Lo que necesita tu atención" },
  { id: "resumen", label: "Resumen" },
  { id: "agenda", label: "Agenda, calendario y bandeja" },
  { id: "shows", label: "Shows activos" },
  { id: "pagos", label: "Pagos próximos" },
  { id: "bringthem", label: "Bring Them" },
  { id: "docs", label: "Documentación" },
]
const DEFAULT_PREFS: DashboardPrefs = { order: BLOCKS.map((b) => b.id), hidden: [] }
const PREFS_KEY = "gresk_dashboard_prefs_v1"
const SNOOZE_KEY = "gresk_dashboard_snoozed_v1"
const START_DISMISSED_KEY = "gresk_getting_started_dismissed_v1"
const EMPTY_SNOOZE: Record<string, number> = {}

/** Bloques con cabecera numerada (01 /, 02 /…); el resto va sin número. */
const NUMBERED = new Set(["ahora", "agenda", "shows", "pagos", "docs"])

function isTypingTarget(t: EventTarget | null) {
  const el = t as HTMLElement | null
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)
}

// ── Página ──────────────────────────────────────────────────────────────────

export default function PromoterHomePage() {
  const [now] = useState(() => Date.now())
  const [checklistModal, setChecklistModal] = useState<{ eventId: string; eventTitle: string; hasRider: boolean } | null>(null)
  const [showAgendaModal, setShowAgendaModal] = useState(false)
  const [customizing, setCustomizing] = useState(false)
  const [showSnoozed, setShowSnoozed] = useState(false)
  const [prefsRaw, setPrefs] = useLocalPref<DashboardPrefs>(PREFS_KEY, DEFAULT_PREFS)
  const [snoozed, setSnoozed] = useLocalPref<Record<string, number>>(SNOOZE_KEY, EMPTY_SNOOZE)
  const [startDismissed, setStartDismissed] = useLocalPref<boolean>(START_DISMISSED_KEY, false)

  // Fecha de hoy (local, evita desfase de timezone UTC vs local)
  const todayStr = useMemo(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  }, [])

  const data = useDashboardData(todayStr)
  const { dashboard, shows, events, emails, drafts, pendingRiders, docAlerts, milestones, agendaItems, contracts, installments, gmailConnected, artistCount, contractCount, setAgendaItems, reloadEmails } = data

  const greeting = useMemo(() => {
    const h = new Date().getHours()
    if (h < 12) return "Buenos días"
    if (h < 20) return "Buenas tardes"
    return "Buenas noches"
  }, [])

  const todayLabel = useMemo(
    () => new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }),
    [],
  )

  // Preferencias normalizadas: ignora ids desconocidos y añade al final los bloques nuevos.
  const prefs = useMemo<DashboardPrefs>(() => {
    const known = new Set(BLOCKS.map((b) => b.id))
    const order = prefsRaw.order.filter((id) => known.has(id))
    for (const b of BLOCKS) if (!order.includes(b.id)) order.push(b.id)
    return { order, hidden: prefsRaw.hidden.filter((id) => known.has(id)) }
  }, [prefsRaw])

  // "+ Crear > Nueva tarea" (barra superior) llega aquí con ?nueva-tarea=1: abre el formulario y limpia la URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("nueva-tarea") === "1") {
      setShowAgendaModal(true)
      params.delete("nueva-tarea")
      const qs = params.toString()
      window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""))
    }
  }, [])

  // ── Atajos de teclado: N = nueva tarea (el atajo "/" lo gestiona el buscador global) ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return
      if (e.key === "n" || e.key === "N") {
        e.preventDefault()
        setShowAgendaModal(true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  // ── Acciones ──
  const handleCompleteTask = useCallback(async (id: string) => {
    try {
      await completeAgendaEntry(id)
      setAgendaItems((prev) => prev && prev.map((item) => (item.id === id ? { ...item, completed: true } : item)))
    } catch (err) {
      toast.error(`No se pudo completar la tarea. ${errorMessage(err, "Inténtalo de nuevo.")}`)
    }
  }, [setAgendaItems])

  async function handleDeleteEntry(id: string) {
    try {
      await deleteAgendaEntry(id)
      setAgendaItems((prev) => prev && prev.filter((item) => item.id !== id))
    } catch (err) {
      toast.error(`No se pudo eliminar la entrada. ${errorMessage(err, "Inténtalo de nuevo.")}`)
    }
  }

  function snooze(id: string) {
    const until = new Date()
    until.setDate(until.getDate() + 1)
    until.setHours(8, 0, 0, 0)
    setSnoozed((prev) => {
      const next: Record<string, number> = {}
      for (const [k, v] of Object.entries(prev)) if (v > Date.now()) next[k] = v
      next[id] = until.getTime()
      return next
    })
  }

  // ── Shows activos y su semáforo ──
  const activeShows = useMemo(() => (shows ? pickActiveShows(shows) : null), [shows])

  const healthByShow = useMemo(() => {
    const map: Record<string, HealthItem[]> = {}
    for (const sh of activeShows ?? []) {
      map[sh.id] = buildShowHealth(sh, {
        event: events?.find((e) => e.showId === sh.id) ?? null,
        contracts: contracts ?? [],
        installments: installments ?? [],
        pendingRiders: pendingRiders ?? [],
        todayStr,
        now,
      })
    }
    return map
  }, [activeShows, events, contracts, installments, pendingRiders, todayStr, now])

  // ── "Ahora": todo lo accionable, agrupado por show ──
  const nowItems = useMemo(
    () =>
      buildNowItems(
        { now, todayStr, agendaItems, emails, drafts, shows, events, pendingRiders, installments, docAlerts, milestones },
        { onCompleteTask: handleCompleteTask, onOpenChecklist: setChecklistModal, reloadEmails },
      ),
    [now, todayStr, agendaItems, emails, drafts, shows, events, pendingRiders, installments, docAlerts, milestones, handleCompleteTask, reloadEmails],
  )

  const loadingNow = [agendaItems, emails, drafts, shows, pendingRiders, installments, docAlerts].some((x) => x === null)
  const visibleNow = nowItems.filter((i) => showSnoozed || (snoozed[i.id] ?? 0) <= Date.now())
  const snoozedCount = nowItems.filter((i) => (snoozed[i.id] ?? 0) > Date.now()).length
  const attentionCount = visibleNow.filter((i) => i.urgency === 0 && (snoozed[i.id] ?? 0) <= Date.now()).length

  // Cuenta recién creada: sin producciones, contratos ni emails "Todo al día" sería falso; se invita a empezar.
  const isNewAccount = shows?.length === 0 && contractCount === 0 && emails?.length === 0

  const startSteps = buildStartSteps({ gmailConnected, artistCount, contractCount, showCount: shows?.length ?? null })
  const showStart = !startDismissed && startSteps !== null && startSteps.some((s) => !s.done)

  // ── Render de cada bloque ──
  function renderBlock(id: string, number: string): React.ReactNode {
    switch (id) {
      case "ahora":
        return (
          <section id="ahora" key={id} className="mb-14">
            <SectionHeading
              index={number}
              title="Lo que necesita tu atención"
              note={attentionCount > 0 ? `${attentionCount} ${attentionCount === 1 ? "urgente" : "urgentes"}` : undefined}
            />
            {loadingNow && nowItems.length === 0 ? (
              <SkeletonBlock className="h-32" />
            ) : (
              <NowList
                items={visibleNow}
                onSnooze={snooze}
                snoozedCount={snoozedCount}
                showSnoozed={showSnoozed}
                onToggleSnoozed={() => setShowSnoozed((v) => !v)}
                emptyTitle={isNewAccount ? "Aquí verás lo que necesita tu atención" : undefined}
                emptyDescription={isNewAccount ? "Cuando haya producciones, contratos o emails, lo urgente aparecerá aquí, ordenado." : undefined}
              />
            )}
          </section>
        )

      case "agenda":
        return (
          <section id="hoy" key={id} className="mb-14">
            <SectionHeading index={number} title="Agenda y bandeja" />
            <div className="space-y-6">
              <AgendaToday
                items={agendaItems}
                onAdd={() => setShowAgendaModal(true)}
                onComplete={handleCompleteTask}
                onDelete={handleDeleteEntry}
              />
              <div id="calendario" className={`p-6 md:p-8 ${EDITORIAL_CARD}`}>
                <PromoterCalendar />
              </div>
              <InboxBlock emails={emails} />
            </div>
          </section>
        )

      case "resumen":
        return <WeeklySummary key={id} activeShows={activeShows} events={events} now={now} />

      case "shows":
        return (
          <section key={id} className="mb-14">
            <SectionHeading index={number} title="Shows activos" note={activeShows ? `${activeShows.length} en curso` : undefined} />
            <ActiveShows shows={activeShows} events={events} healthByShow={healthByShow} now={now} />
          </section>
        )

      case "pagos":
        return (
          <section key={id} className="mb-14">
            <SectionHeading index={number} title="Pagos pendientes" note="a artistas · vencidos y próximos 14 días" />
            <PaymentsDue installments={installments} todayStr={todayStr} />
          </section>
        )

      case "bringthem":
        return dashboard?.bringThemLeadsInMyCity ? (
          <BringThemLink
            key={id}
            leads={dashboard.bringThemLeadsInMyCity}
            newVotes={dashboard.bringThemNewVotesLast7Days}
          />
        ) : null

      case "docs":
        return (
          <section key={id} className="mb-14">
            <SectionHeading index={number} title="Documentación" />
            <DocumentExpiryAlerts />
          </section>
        )

      default:
        return null
    }
  }

  let counter = 0
  const rendered = prefs.order
    .filter((id) => !prefs.hidden.includes(id))
    .map((id) => renderBlock(id, NUMBERED.has(id) ? String(++counter).padStart(2, "0") : ""))

  return (
    <>
      <PromoterPage>
        <EditorialPageTitle
          eyebrow={todayLabel}
          title={dashboard?.name ? `${greeting}, ${dashboard.name}` : greeting}
          description={
            isNewAccount
              ? "Bienvenida a GresK. Empieza por los primeros pasos y el panel se irá llenando solo."
              : loadingNow
                ? undefined
                : attentionCount > 0
                  ? `${attentionCount} ${attentionCount === 1 ? "cosa urgente" : "cosas urgentes"} que revisar hoy.`
                  : "Nada urgente. Buen momento para planificar."
          }
          action={
            <button
              onClick={() => setCustomizing((v) => !v)}
              className="self-start text-sm font-semibold text-black/65 underline underline-offset-4 transition-colors hover:text-black sm:self-auto"
            >
              {customizing ? "Cerrar" : "Personalizar inicio"}
            </button>
          }
        />
        <QuickActions onNewTask={() => setShowAgendaModal(true)} />

        {showStart && startSteps && <GettingStarted steps={startSteps} onDismiss={() => setStartDismissed(true)} />}

        {customizing && <CustomizePanel blocks={BLOCKS} prefs={prefs} onChange={setPrefs} />}

        {rendered}
      </PromoterPage>

      {/* Checklist modal */}
      {checklistModal && (
        <RiderChecklistModal
          eventId={checklistModal.eventId}
          eventTitle={checklistModal.eventTitle}
          hasRider={checklistModal.hasRider}
          onClose={() => setChecklistModal(null)}
        />
      )}

      {/* Agenda modal */}
      {showAgendaModal && (
        <AgendaEntryModal
          onClose={() => setShowAgendaModal(false)}
          onCreated={() => {
            setShowAgendaModal(false)
            data.reloadAgenda()
          }}
        />
      )}
    </>
  )
}
