import type { ShowResponse } from "@/lib/api/types/show"
import type { PromoterEvent } from "@/lib/api/types/promoter"
import type { PendingRiderResponse } from "@/lib/api/types/rider"
import type { ContractResponse } from "@/lib/api/types/contract"
import type { DashboardInstallment } from "@/hooks/use-dashboard-data"

export type HealthState = "ok" | "warn" | "bad"

export interface HealthItem {
  key: string
  label: string
  state: HealthState
  detail: string
}

export interface HealthContext {
  event: PromoterEvent | null
  contracts: ContractResponse[]
  installments: DashboardInstallment[]
  pendingRiders: PendingRiderResponse[]
  /** Fecha de hoy en AAAA-MM-DD (local). */
  todayStr: string
  now: number
}

const DAY_MS = 86_400_000

/** Semáforo de un show: qué está listo y qué le falta (sala, ficha, contrato, pagos, rider, ventas). */
export function buildShowHealth(show: ShowResponse, ctx: HealthContext): HealthItem[] {
  const items: HealthItem[] = []
  const eventId = show.linkedMarketplaceEventId

  items.push({
    key: "sala",
    label: "Sala",
    state: show.venueBooking ? "ok" : "bad",
    detail: show.venueBooking ? show.venueBooking.venueName : "Sin recinto asignado",
  })

  items.push({
    key: "ficha",
    label: "Ficha",
    state: eventId ? "ok" : "bad",
    detail: eventId ? "Ficha de venta creada" : "Sin ficha de venta",
  })

  const linked = eventId ? ctx.contracts.filter((c) => c.linkedEventId === eventId) : []
  if (linked.length === 0) {
    items.push({ key: "contrato", label: "Contrato", state: "bad", detail: "Sin contrato vinculado" })
  } else if (linked.some((c) => c.status === "SIGNED")) {
    items.push({ key: "contrato", label: "Contrato", state: "ok", detail: "Firmado" })
  } else if (linked.some((c) => c.status === "SENT" || c.status === "DELIVERED")) {
    items.push({ key: "contrato", label: "Contrato", state: "warn", detail: "Pendiente de firma" })
  } else {
    items.push({ key: "contrato", label: "Contrato", state: "warn", detail: "En borrador" })
  }

  const plans = eventId ? ctx.installments.filter((i) => i.linkedEventId === eventId && i.status !== "CANCELLED") : []
  if (plans.length > 0) {
    const pending = plans.filter((i) => i.status === "PENDING")
    const overdue = pending.filter((i) => i.dueDate < ctx.todayStr)
    if (overdue.length > 0) {
      items.push({ key: "pagos", label: "Pagos", state: "bad", detail: `${overdue.length} vencido${overdue.length > 1 ? "s" : ""}` })
    } else if (pending.length > 0) {
      items.push({ key: "pagos", label: "Pagos", state: "warn", detail: `${pending.length} pendiente${pending.length > 1 ? "s" : ""}` })
    } else {
      items.push({ key: "pagos", label: "Pagos", state: "ok", detail: "Todo pagado" })
    }
  }

  if (eventId) {
    const rider = ctx.pendingRiders.find((r) => r.eventId === eventId)
    if (rider) {
      const days = show.scheduledDate ? (new Date(show.scheduledDate).getTime() - ctx.now) / DAY_MS : 99
      items.push({
        key: "rider",
        label: "Rider",
        state: days <= 7 ? "bad" : "warn",
        detail: `${rider.unconfirmedRequiredCount} de ${rider.totalRequiredCount} sin confirmar`,
      })
    } else {
      items.push({ key: "rider", label: "Rider", state: "ok", detail: "Sin pendientes" })
    }
  }

  const capacity = ctx.event?.totalCapacity ?? 0
  if (ctx.event && capacity > 0 && (show.status === "EN_VENTA" || show.status === "EN_EJECUCION")) {
    const pct = Math.round((ctx.event.ticketsSold / capacity) * 100)
    const days = show.scheduledDate ? (new Date(show.scheduledDate).getTime() - ctx.now) / DAY_MS : 99
    items.push({
      key: "ventas",
      label: "Ventas",
      state: pct >= 60 ? "ok" : days <= 14 && pct < 30 ? "bad" : "warn",
      detail: `${pct}% vendido`,
    })
  }

  return items
}
