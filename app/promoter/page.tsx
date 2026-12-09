"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Flame } from "lucide-react"
import { PromoterCalendar } from "@/components/promoter/promoter-calendar"
import { RiderChecklistModal } from "@/components/promoter/rider-checklist-modal"
import { DocumentExpiryAlerts } from "@/components/promoter/document-expiry-alerts"
import { AgendaEntryModal } from "@/components/promoter/agenda-entry-modal"
import { ActiveShowCard, NextShowCard, pickActiveShows } from "@/components/promoter/next-show-card"
import { NowList, type NowItem } from "@/components/promoter/now-list"
import { AgendaToday } from "@/components/promoter/dashboard/agenda-today"
import { InboxBlock } from "@/components/promoter/dashboard/inbox-block"
import { PaymentsDue } from "@/components/promoter/dashboard/payments-due"
import { ShowTimeline } from "@/components/promoter/dashboard/show-timeline"
import { WeeklySummary } from "@/components/promoter/dashboard/weekly-summary"
import { CustomizePanel, type DashboardPrefs } from "@/components/promoter/dashboard/customize-panel"
import { GettingStarted, type StartStep } from "@/components/promoter/dashboard/getting-started"
import { QuickActions } from "@/components/promoter/quick-actions"
import { completeAgendaEntry, deleteAgendaEntry } from "@/lib/api/agenda"
import { approveDraft, linkEmailToEvent } from "@/lib/api/emails"
import { buildShowHealth, type HealthItem } from "@/lib/dashboard/show-health"
import { useDashboardData } from "@/lib/dashboard/use-dashboard-data"
import { errorMessage, toast } from "@/lib/toast"
import { useLocalPref } from "@/lib/dashboard/use-local-pref"
import {
  EDITORIAL_CARD,
  EmptyBlock,
  EditorialPageTitle,
  PromoterPage,
  SectionHeading,
  SkeletonBlock,
} from "@/components/ui/editorial"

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
const DAY_MS = 86_400_000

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
  const { dashboard, shows, events, emails, drafts, pendingRiders, docAlerts, agendaItems, contracts, installments, gmailConnected, artistCount, contractCount } = data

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
  async function handleCompleteTask(id: string) {
    try {
      await completeAgendaEntry(id)
      data.setAgendaItems((prev) => prev && prev.map((item) => (item.id === id ? { ...item, completed: true } : item)))
    } catch (err) {
      toast.error(`No se pudo completar la tarea. ${errorMessage(err, "Inténtalo de nuevo.")}`)
    }
  }

  async function handleDeleteEntry(id: string) {
    try {
      await deleteAgendaEntry(id)
      data.setAgendaItems((prev) => prev && prev.filter((item) => item.id !== id))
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
  const nextShow = activeShows?.[0] ?? null
  const otherShows = useMemo(() => activeShows?.slice(1) ?? [], [activeShows])

  const eventOf = (showId: string) => events?.find((e) => e.showId === showId) ?? null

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
  const nowItems = useMemo<NowItem[]>(() => {
    const items: NowItem[] = []
    const showOfEvent = (eventId: string | null | undefined) =>
      eventId ? (shows ?? []).find((s) => s.linkedMarketplaceEventId === eventId)?.name : undefined
    const eventOptions = (events ?? []).map((e) => ({ value: e.id, label: e.title }))

    for (const t of data.agendaItems ?? []) {
      if (t.type === "TASK" && !t.completed && t.source !== "GRESK_EVENT") {
        items.push({
          id: `task-${t.id}`,
          urgency: 1,
          kind: "Tarea",
          title: t.title,
          detail: t.startAt && !t.allDay
            ? new Date(t.startAt).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })
            : "Hoy",
          actionLabel: "COMPLETAR",
          onAction: () => handleCompleteTask(t.id),
        })
      }
    }

    const unlinked: NonNullable<typeof emails> = []
    for (const e of emails ?? []) {
      if (e.processingStatus === "FAILED" || e.processingStatus === "DEAD_LETTER") {
        items.push({
          id: `email-${e.id}`,
          urgency: 0,
          kind: "La IA no pudo leer este email",
          title: e.subject,
          detail: e.fromAddress,
          actionLabel: "REVISAR",
          href: `/promoter/emails/${e.id}`,
          group: showOfEvent(e.eventId),
        })
      } else if (e.classification === "CAMBIO") {
        items.push({
          id: `email-${e.id}`,
          urgency: 0,
          kind: "Cambio recibido",
          title: e.subject,
          detail: e.fromAddress,
          actionLabel: "REVISAR",
          href: `/promoter/emails/${e.id}`,
          group: showOfEvent(e.eventId),
        })
      } else if (!e.eventId && e.classification && e.classification !== "OTRO") {
        unlinked.push(e)
      }
    }
    for (const e of unlinked.slice(0, 3)) {
      items.push({
        id: `email-${e.id}`,
        urgency: 1,
        kind: "Email sin vincular",
        title: e.subject,
        detail: e.fromAddress,
        actionLabel: "ABRIR",
        href: `/promoter/emails/${e.id}`,
        select: {
          placeholder: "Vincular a…",
          options: eventOptions,
          onSelect: (eventId) => {
            linkEmailToEvent(e.id, eventId).then(data.reloadEmails).catch((err) => toast.error(`No se pudo vincular el email. ${errorMessage(err, "Inténtalo de nuevo.")}`))
          },
        },
      })
    }
    if (unlinked.length > 3) {
      items.push({
        id: "email-unlinked-more",
        urgency: 2,
        kind: "Emails sin vincular",
        title: `${unlinked.length - 3} correos más sin vincular a un evento`,
        actionLabel: "BANDEJA",
        href: "/promoter/emails",
      })
    }

    for (const d of drafts ?? []) {
      if (d.status !== "PENDING_REVIEW") continue
      const src = (emails ?? []).find((e) => e.id === d.emailId)
      items.push({
        id: `draft-${d.id}`,
        urgency: 1,
        kind: "Borrador por aprobar",
        title: d.subject || "Respuesta sin asunto",
        detail: src ? `Para ${src.fromName ?? src.fromAddress}` : undefined,
        actionLabel: "REVISAR",
        href: `/promoter/emails/${d.emailId}`,
        group: showOfEvent(src?.eventId),
        secondary: {
          label: "APROBAR",
          confirm: "Se aprobará y enviará esta respuesta. ¿Continuar?",
          onAction: () => {
            approveDraft(d.id).then(data.reloadEmails).catch((err) => toast.error(`No se pudo aprobar el borrador. ${errorMessage(err, "Inténtalo de nuevo.")}`))
          },
        },
      })
    }

    for (const sh of shows ?? []) {
      if (sh.status !== "OPCION_HOLD" || !sh.holdWindow) continue
      const left = new Date(sh.holdWindow.expiresAt).getTime() - now
      if (sh.holdWindow.expired || left <= 2 * DAY_MS) {
        items.push({
          id: `hold-${sh.id}`,
          urgency: 0,
          kind: sh.holdWindow.expired ? "Opción vencida" : "Opción por vencer",
          title: sh.name,
          detail: sh.holdWindow.expired
            ? "Confirma o libera la fecha"
            : `Vence ${new Date(sh.holdWindow.expiresAt).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}`,
          actionLabel: "ABRIR",
          href: `/promoter/shows/${sh.id}`,
          group: sh.name,
        })
      }
    }

    for (const r of pendingRiders ?? []) {
      const days = (new Date(r.eventDate).getTime() - now) / DAY_MS
      items.push({
        id: `rider-${r.eventId}`,
        urgency: days <= 7 ? 0 : 2,
        kind: "Rider pendiente",
        title: r.eventTitle,
        detail: `${r.unconfirmedRequiredCount} de ${r.totalRequiredCount} sin confirmar`,
        actionLabel: "CHECKLIST",
        onAction: () => setChecklistModal({ eventId: r.eventId, eventTitle: r.eventTitle, hasRider: true }),
        group: showOfEvent(r.eventId),
      })
    }

    for (const i of installments ?? []) {
      if (i.status !== "PENDING") continue
      const days = Math.round((new Date(`${i.dueDate}T00:00:00`).getTime() - new Date(`${todayStr}T00:00:00`).getTime()) / DAY_MS)
      if (days > 3) continue
      items.push({
        id: `pay-${i.id}`,
        urgency: days < 0 ? 0 : 1,
        kind: days < 0 ? "Pago vencido" : "Pago próximo",
        title: `${i.partyBName ?? i.referenceNumber} · ${i.amount.toLocaleString("es-ES")} €`,
        detail: days < 0 ? `Vencido hace ${-days} d` : days === 0 ? "Vence hoy" : `Vence en ${days} d`,
        actionLabel: "VER PAGO",
        href: `/promoter/contracts/${i.contractId}`,
        group: showOfEvent(i.linkedEventId),
      })
    }

    for (const a of docAlerts ?? []) {
      const days = Math.ceil((new Date(a.expiryDate).getTime() - now) / DAY_MS)
      if (days > 30) continue
      items.push({
        id: `doc-${a.id}`,
        urgency: days < 0 ? 0 : 1,
        kind: days < 0 ? "Documento caducado" : "Documento por caducar",
        title: `${a.bandMemberName ?? "Miembro"} · ${a.artistName ?? "Artista"}`,
        detail: `Caduca ${new Date(a.expiryDate).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}`,
        actionLabel: "VER",
        href: `/promoter/artists`,
      })
    }

    return items
    // handleCompleteTask / reloadEmails son estables en la práctica; no se listan para no recalcular en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, todayStr, data.agendaItems, emails, drafts, shows, events, pendingRiders, installments, docAlerts])

  const loadingNow = [agendaItems, emails, drafts, shows, pendingRiders, installments, docAlerts].some((x) => x === null)
  const visibleNow = nowItems.filter((i) => showSnoozed || (snoozed[i.id] ?? 0) <= Date.now())
  const snoozedCount = nowItems.filter((i) => (snoozed[i.id] ?? 0) > Date.now()).length
  const attentionCount = visibleNow.filter((i) => i.urgency === 0 && (snoozed[i.id] ?? 0) <= Date.now()).length

  // Cuenta recién creada: sin producciones, contratos ni emails "Todo al día" sería falso; se invita a empezar.
  const isNewAccount = shows?.length === 0 && contractCount === 0 && emails?.length === 0

  // Primeros pasos: solo se muestran cuando todos los datos se han podido cargar (si no, serían pasos falsos).
  const startSteps: StartStep[] | null =
    gmailConnected === null || artistCount === null || contractCount === null || shows === null
      ? null
      : [
          { key: "gmail", title: "Conecta tu Gmail", description: "Los emails de artistas y proveedores se clasifican y se asignan a cada producción solos.", href: "/promoter/emails/settings", cta: "Conectar Gmail", done: gmailConnected },
          { key: "artist", title: "Añade tu primer artista", description: "Con su ficha podrás reservar fechas, firmar contratos y montar el cartel.", href: "/promoter/artists/new", cta: "Añadir artista", done: artistCount > 0 },
          { key: "show", title: "Crea tu primera producción", description: "Nombre, fecha y recinto bastan para empezar; el resto se completa después.", href: "/promoter/new-event?new=1", cta: "Crear producción", done: shows.length > 0 },
          { key: "contract", title: "Crea un contrato", description: "Vincúlalo a una producción y los pagos y avisos se organizan solos.", href: "/promoter/contracts/new", cta: "Crear contrato", done: contractCount > 0 },
        ]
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
            {activeShows === null ? (
              <SkeletonBlock className="h-48" />
            ) : !nextShow ? (
              <EmptyBlock
                title="Sin shows activos"
                description="Cuando confirmes o abras ventas de un show aparecerá aquí."
                action={{ label: "Crear producción", href: "/promoter/new-event?new=1" }}
              />
            ) : (
              <>
                {/* 1 arriba y 2 abajo, sin separación y con las filas a la misma altura; en móvil, carrusel horizontal. */}
                <div className="flex snap-x snap-mandatory overflow-x-auto sm:grid sm:auto-rows-fr sm:grid-cols-2 sm:overflow-visible">
                  <NextShowCard
                    show={nextShow}
                    event={eventOf(nextShow.id)}
                    pendingRider={null}
                    health={healthByShow[nextShow.id]}
                    className="min-w-[85%] snap-start sm:col-span-2 sm:min-w-0"
                  />
                  {otherShows.slice(0, 2).map((sh, i) => (
                    <div
                      key={sh.id}
                      className={`-ml-px min-w-[85%] snap-start sm:ml-0 sm:-mt-px sm:min-w-0 ${i === 1 ? "sm:-ml-px" : ""} ${
                        otherShows.length === 1 ? "sm:col-span-2" : ""
                      }`}
                    >
                      <ActiveShowCard show={sh} event={eventOf(sh.id)} health={healthByShow[sh.id]} />
                    </div>
                  ))}
                </div>
                <ShowTimeline shows={activeShows} now={now} />
              </>
            )}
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
          <Link
            key={id}
            href="/promoter/bring-them"
            className={`group mb-10 flex items-center justify-between gap-4 p-5 transition-colors hover:bg-black hover:text-white ${EDITORIAL_CARD}`}
          >
            <div className="flex items-center gap-3">
              <Flame className="h-5 w-5 shrink-0" />
              <div>
                <p className="font-sans text-sm font-black uppercase tracking-tight">
                  {dashboard.bringThemLeadsInMyCity}{" "}
                  {dashboard.bringThemLeadsInMyCity === 1 ? "artista con demanda" : "artistas con demanda"} en tu ciudad
                </p>
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest opacity-50">
                  +{dashboard.bringThemNewVotesLast7Days} votos nuevos esta semana
                </p>
              </div>
            </div>
            <span className="shrink-0 font-mono text-xs font-bold uppercase tracking-widest group-hover:text-[#FF3B00]">
              Ver →
            </span>
          </Link>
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
