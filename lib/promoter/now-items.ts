import type { NowItem } from "@/components/promoter/now-list"
import type { DashboardData } from "@/hooks/use-dashboard-data"
import { approveDraft, linkEmailToEvent } from "@/lib/api/email"
import { errorMessage, toast } from "@/lib/toast"

const DAY_MS = 86_400_000

/** Lo que se lee para saber qué pide atención. `null` = todavía cargando. */
export type NowData = Pick<
  DashboardData,
  "agendaItems" | "emails" | "drafts" | "shows" | "events" | "pendingRiders" | "installments" | "docAlerts" | "milestones"
> & { now: number; todayStr: string }

export interface NowActions {
  onCompleteTask: (id: string) => void
  onOpenChecklist: (checklist: { eventId: string; eventTitle: string; hasRider: boolean }) => void
  reloadEmails: () => void
}

/** "Ahora": todo lo que la promotora puede resolver hoy, agrupado por show. */
export function buildNowItems(data: NowData, actions: NowActions): NowItem[] {
  return [
    ...taskItems(data, actions),
    ...emailItems(data, actions),
    ...draftItems(data, actions),
    ...holdItems(data),
    ...riderItems(data, actions),
    ...paymentItems(data),
    ...documentItems(data),
    ...milestoneItems(data),
  ]
}

function showOfEvent({ shows }: NowData, eventId: string | null | undefined): string | undefined {
  return eventId ? (shows ?? []).find((s) => s.linkedMarketplaceEventId === eventId)?.name : undefined
}

function taskItems({ agendaItems }: NowData, { onCompleteTask }: NowActions): NowItem[] {
  const items: NowItem[] = []
  for (const t of agendaItems ?? []) {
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
        onAction: () => onCompleteTask(t.id),
      })
    }
  }
  return items
}

function emailItems(data: NowData, { reloadEmails }: NowActions): NowItem[] {
  const items: NowItem[] = []
  const { emails, events } = data
  const eventOptions = (events ?? []).map((e) => ({ value: e.id, label: e.title }))
  const unlinked: NonNullable<NowData["emails"]> = []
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
        group: showOfEvent(data, e.eventId),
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
        group: showOfEvent(data, e.eventId),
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
          linkEmailToEvent(e.id, eventId).then(reloadEmails).catch((err) => toast.error(`No se pudo vincular el email. ${errorMessage(err, "Inténtalo de nuevo.")}`))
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
  return items
}

function draftItems(data: NowData, { reloadEmails }: NowActions): NowItem[] {
  const items: NowItem[] = []
  const { drafts, emails } = data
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
      group: showOfEvent(data, src?.eventId),
      secondary: {
        label: "APROBAR",
        confirm: "Se aprobará y enviará esta respuesta. ¿Continuar?",
        onAction: () => {
          approveDraft(d.id).then(reloadEmails).catch((err) => toast.error(`No se pudo aprobar el borrador. ${errorMessage(err, "Inténtalo de nuevo.")}`))
        },
      },
    })
  }
  return items
}

function holdItems({ shows, now }: NowData): NowItem[] {
  const items: NowItem[] = []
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
  return items
}

function riderItems(data: NowData, { onOpenChecklist }: NowActions): NowItem[] {
  const items: NowItem[] = []
  const { pendingRiders, now } = data
  for (const r of pendingRiders ?? []) {
    const days = (new Date(r.eventDate).getTime() - now) / DAY_MS
    items.push({
      id: `rider-${r.eventId}`,
      urgency: days <= 7 ? 0 : 2,
      kind: "Rider pendiente",
      title: r.eventTitle,
      detail: `${r.unconfirmedRequiredCount} de ${r.totalRequiredCount} sin confirmar`,
      actionLabel: "CHECKLIST",
      onAction: () => onOpenChecklist({ eventId: r.eventId, eventTitle: r.eventTitle, hasRider: true }),
      group: showOfEvent(data, r.eventId),
    })
  }
  return items
}

function paymentItems(data: NowData): NowItem[] {
  const items: NowItem[] = []
  const { installments, todayStr } = data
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
      group: showOfEvent(data, i.linkedEventId),
    })
  }
  return items
}

function documentItems({ docAlerts, now }: NowData): NowItem[] {
  const items: NowItem[] = []
  for (const a of docAlerts ?? []) {
    const days = Math.ceil((new Date(a.expiryDate).getTime() - now) / DAY_MS)
    if (days > 30) continue
    items.push({
      id: `doc-${a.id}`,
      urgency: days < 0 ? 0 : 1,
      kind: days < 0 ? "Documento caducado" : "Documento por caducar",
      title: `${a.bandMemberName} · ${a.artistName}`,
      detail: `Caduca ${new Date(a.expiryDate).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}`,
      actionLabel: "VER",
      href: `/promoter/artists`,
    })
  }
  return items
}

function milestoneItems({ milestones }: NowData): NowItem[] {
  return (milestones ?? []).map((m) => ({
    id: `votes-${m.artistId}-${m.citySlug}-${m.votes}`,
    urgency: 2,
    kind: "Demanda de los fans",
    title: `${m.votes} personas piden a ${m.artistName} en ${m.cityDisplayName}`,
    detail: `Desde el ${new Date(m.reachedAt).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}`,
    actionLabel: "VER",
    href: "/promoter/bring-them",
  }))
}
