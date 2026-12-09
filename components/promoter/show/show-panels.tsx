"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import type { ShowOverview } from "@/lib/api/overview"
import type { ShowResponse } from "@/lib/api/shows"
import type { ContractStatus, ContractType } from "@/lib/api/contracts"
import { unlinkContractEvent } from "@/lib/api/contracts"
import { unlinkEmail } from "@/lib/api/emails"
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUS_STYLE } from "@/lib/contract-status-styles"
import { notifyUnassignedChanged } from "@/lib/api/overview"
import { errorMessage, toast } from "@/lib/toast"
import { RiderChecklistModal } from "@/components/promoter/rider-checklist-modal"
import { getEventChecklist } from "@/lib/api/riders"
import { AgendaEntryModal } from "@/components/promoter/agenda-entry-modal"
import { ShowNegotiations } from "@/components/promoter/show/show-negotiations"
import { LinkPicker } from "@/components/promoter/show/link-picker"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, EmptyBlock } from "@/components/ui/editorial"
import type { ShowTabId } from "@/components/promoter/show/show-tabs"

const TYPE_LABEL: Record<ContractType, string> = {
  PERFORMANCE: "Actuación",
  REPRESENTATION: "Representación",
  TICKETING: "Ticketing",
  PRIVATE_FESTIVAL: "Festival privado",
}

const money = (n: number, cur: string) =>
  `${n.toLocaleString("es-ES", { maximumFractionDigits: 2 })} ${cur === "EUR" ? "€" : cur}`

const dayLabel = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })

const REMOVE_LINK = "text-xs font-semibold text-black/65 underline underline-offset-4 hover:text-[#FF3B00]"

function PanelHeader({ title, note, children }: { title: string; note?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-extrabold text-black">{title}</h2>
        {note && <p className="mt-0.5 text-sm text-black/65">{note}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  )
}

// ── Resumen ───────────────────────────────────────────────────────────────────

export function SummaryTiles({ overview, onOpen }: { overview: ShowOverview; onOpen: (tab: ShowTabId) => void }) {
  const signed = overview.contracts.filter((c) => c.status === "SIGNED").length
  const pending = overview.installments.filter((i) => i.status === "PENDING")
  const pendingTotal = pending.reduce((n, i) => n + i.amount, 0)
  const today = new Date(new Date().toDateString()).getTime()
  const rider = overview.rider
  const tiles: { tab: ShowTabId; label: string; value: string; hint: string; alert?: boolean }[] = [
    {
      tab: "contratos", label: "Contratos", value: String(overview.contracts.length),
      hint: overview.contracts.length === 0 ? "ninguno todavía" : `${signed} firmado${signed === 1 ? "" : "s"}`,
      alert: overview.contracts.length > 0 && signed === 0,
    },
    {
      tab: "pagos", label: "Pagos pendientes", value: pending.length ? money(pendingTotal, pending[0].currency) : "0 €",
      hint: `${pending.length} plazo${pending.length === 1 ? "" : "s"}`,
      alert: pending.some((i) => new Date(`${i.dueDate}T00:00:00`).getTime() < today),
    },
    {
      tab: "tecnica", label: "Rider", value: rider ? `${rider.requiredTotal - rider.requiredUnconfirmed}/${rider.requiredTotal}` : "—",
      hint: rider ? "necesidades confirmadas" : "sin vincular", alert: !!rider && rider.requiredUnconfirmed > 0,
    },
    { tab: "emails", label: "Emails", value: String(overview.emails.length), hint: "de esta producción" },
    { tab: "tareas", label: "Tareas abiertas", value: String(overview.tasks.length), hint: "pendientes" },
  ]
  return (
    <section className="mb-6 grid grid-cols-2 gap-px border border-black bg-black sm:grid-cols-3 lg:grid-cols-5">
      {tiles.map((t) => (
        <button key={t.label} onClick={() => onOpen(t.tab)} className="bg-white p-4 text-left transition-colors hover:bg-[#F4F1EA]">
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">{t.label}</p>
          <p className={`mt-1 text-2xl font-extrabold ${t.alert ? "text-[#FF3B00]" : "text-black"}`}>{t.value}</p>
          <p className="text-xs text-black/65">{t.hint}</p>
        </button>
      ))}
    </section>
  )
}

// ── Contratos ─────────────────────────────────────────────────────────────────

export function ContractsPanel({ show, overview, reload }: { show: ShowResponse; overview: ShowOverview; reload: () => void }) {
  const [picker, setPicker] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const newHref = `/promoter/contracts/new?showId=${show.id}${show.linkedMarketplaceEventId ? `&eventId=${show.linkedMarketplaceEventId}` : ""}`

  async function remove(id: string) {
    setBusyId(id)
    try {
      await unlinkContractEvent(id)
      toast.success("Contrato desvinculado de esta producción.")
      notifyUnassignedChanged()
      reload()
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo desvincular."))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <PanelHeader title="Contratos" note="Todo lo firmado (o por firmar) con artistas y proveedores para esta producción.">
        <button onClick={() => setPicker(true)} className={EDITORIAL_BTN}>Vincular uno existente</button>
        <Link href={newHref} className={EDITORIAL_BTN_INVERSE}>+ Nuevo contrato</Link>
      </PanelHeader>
      {overview.contracts.length === 0 ? (
        <EmptyBlock title="Sin contratos" description="Crea uno nuevo o vincula uno que ya tengas." />
      ) : (
        <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
          {overview.contracts.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <Link href={`/promoter/contracts/${c.id}`} className="min-w-0 flex-1 hover:underline">
                <p className="truncate text-sm font-bold text-black">{c.referenceNumber} · {TYPE_LABEL[c.type as ContractType] ?? c.type}</p>
                <p className="truncate text-xs text-black/65">
                  {c.partyBName ?? "Sin contraparte"}{c.feeAmount != null ? ` · ${money(c.feeAmount, c.feeCurrency ?? "EUR")}` : ""}
                </p>
              </Link>
              <span className={CONTRACT_STATUS_STYLE[c.status as ContractStatus] ?? ""}>
                {CONTRACT_STATUS_LABEL[c.status as ContractStatus] ?? c.status}
              </span>
              <button onClick={() => remove(c.id)} disabled={busyId === c.id} className={REMOVE_LINK}>Quitar</button>
            </li>
          ))}
        </ul>
      )}
      {picker && <LinkPicker kind="contracts" showId={show.id} onClose={() => setPicker(false)} onLinked={reload} />}
    </div>
  )
}

// ── Emails ────────────────────────────────────────────────────────────────────

export function EmailsPanel({ show, overview, reload }: { show: ShowResponse; overview: ShowOverview; reload: () => void }) {
  const [picker, setPicker] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  async function remove(id: string) {
    setBusyId(id)
    try {
      await unlinkEmail(id)
      toast.success("Email devuelto a «Sin asignar».")
      notifyUnassignedChanged()
      reload()
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo desvincular."))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <PanelHeader title="Emails" note="Correos de esta producción: cambios, riders, horarios y confirmaciones.">
        <button onClick={() => setPicker(true)} className={EDITORIAL_BTN}>Vincular emails sin asignar</button>
      </PanelHeader>
      <ShowNegotiations showId={show.id} />
      {overview.emails.length === 0 ? (
        <EmptyBlock title="Sin emails" description="Los correos del mismo hilo se vinculan solos; los demás puedes vincularlos aquí." />
      ) : (
        <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
          {overview.emails.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <Link href={`/promoter/emails/${e.id}`} className="min-w-0 flex-1 hover:underline">
                <p className="truncate text-sm font-bold text-black">{e.subject || "(sin asunto)"}</p>
                <p className="truncate text-xs text-black/65">{e.fromName || e.fromAddress} · {dayLabel(e.receivedAt)}</p>
              </Link>
              {e.classification && (
                <span className="border border-black px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black">{e.classification}</span>
              )}
              <button onClick={() => remove(e.id)} disabled={busyId === e.id} className={REMOVE_LINK}>Quitar</button>
            </li>
          ))}
        </ul>
      )}
      {picker && <LinkPicker kind="emails" showId={show.id} onClose={() => setPicker(false)} onLinked={reload} />}
    </div>
  )
}

// ── Rider ───────────────────────────────────────────────────────────

export function TechnicalPanel({ show, overview }: { show: ShowResponse; overview: ShowOverview }) {
  const [checklist, setChecklist] = useState(false)
  const eventId = show.linkedMarketplaceEventId
  const rider = overview.rider
  const [outdated, setOutdated] = useState(false)

  // Al cerrar el checklist se vuelve a mirar, por si se ha actualizado.
  useEffect(() => {
    if (!eventId || !rider || checklist) return
    getEventChecklist(eventId)
      .then((c) => setOutdated(!!c.changes && c.changes.added.length + c.changes.changed.length + c.changes.removed.length > 0))
      .catch(() => setOutdated(false))
  }, [eventId, rider, checklist])

  return (
    <div>
      <PanelHeader title="Rider" note="El rider del artista y qué necesidades están ya confirmadas para este show." />
      {!eventId ? (
        <EmptyBlock title="Primero la ficha pública" description="El rider se vincula a la ficha del show. Complétala en «Cartel y ficha»." />
      ) : rider ? (
        <div className={`${EDITORIAL_CARD} p-5`}>
          <p className="text-2xl font-extrabold text-black">
            {rider.requiredTotal - rider.requiredUnconfirmed} de {rider.requiredTotal}
            <span className="ml-2 text-sm font-normal text-black/65">necesidades obligatorias confirmadas</span>
          </p>
          <div className="mt-3 h-2 w-full border border-black bg-white">
            <div
              className="h-full bg-black"
              style={{ width: `${rider.requiredTotal ? ((rider.requiredTotal - rider.requiredUnconfirmed) / rider.requiredTotal) * 100 : 0}%` }}
            />
          </div>
          {outdated && (
            <p className="mt-3 border border-[#FF3B00] px-3 py-2 text-sm text-black">El rider ha cambiado. Abre el checklist para actualizarlo.</p>
          )}
          <button onClick={() => setChecklist(true)} className={`mt-4 ${EDITORIAL_BTN_INVERSE}`}>Abrir checklist</button>
        </div>
      ) : (
        <div className={`${EDITORIAL_CARD} p-5`}>
          <p className="text-sm text-black/80">Todavía no hay un rider vinculado a esta producción.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button onClick={() => setChecklist(true)} className={EDITORIAL_BTN_INVERSE}>Vincular un rider</button>
            <Link href="/promoter/riders/new?new=1" className={EDITORIAL_BTN}>Crear un rider nuevo</Link>
          </div>
        </div>
      )}
      {checklist && eventId && (
        <RiderChecklistModal eventId={eventId} eventTitle={show.name} hasRider={!!rider} onClose={() => setChecklist(false)} />
      )}
    </div>
  )
}

// ── Pagos y costes ────────────────────────────────────────────────────────────

const INSTALLMENT_STATUS: Record<string, string> = { PENDING: "Pendiente", PAID: "Pagado", CANCELLED: "Anulado" }
const PURPOSE: Record<string, string> = { DEPOSIT: "Anticipo", BALANCE: "Saldo", AD_HOC: "Pago" }

export function PaymentsPanel({ show, overview, simulator }: { show: ShowResponse; overview: ShowOverview; simulator: React.ReactNode }) {
  const eventId = show.linkedMarketplaceEventId
  const today = new Date(new Date().toDateString()).getTime()
  return (
    <div className="space-y-8">
      <div>
        <PanelHeader title="Pagos a artistas" note="Plazos de los contratos de esta producción.">
          {eventId && <Link href={`/promoter/finance/${eventId}`} className={EDITORIAL_BTN}>Ver costes y facturas</Link>}
        </PanelHeader>
        {overview.installments.length === 0 ? (
          <EmptyBlock title="Sin pagos" description="Aparecen cuando un contrato de esta producción tiene plazos de pago." />
        ) : (
          <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
            {overview.installments.map((i) => {
              const late = i.status === "PENDING" && new Date(`${i.dueDate}T00:00:00`).getTime() < today
              return (
                <li key={i.id}>
                  <Link
                    href={`/promoter/contracts/${i.contractId}`}
                    className={`flex flex-wrap items-center justify-between gap-3 border-l-4 px-5 py-4 hover:bg-[#F4F1EA] ${late ? "border-[#FF3B00]" : "border-transparent"}`}
                  >
                    <div>
                      <p className="text-sm font-bold text-black">{PURPOSE[i.purpose] ?? i.purpose} · {money(i.amount, i.currency)}</p>
                      <p className={`text-xs ${late ? "font-semibold text-[#FF3B00]" : "text-black/65"}`}>
                        {late ? "Vencido el " : "Vence el "}{dayLabel(i.dueDate)}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                      {INSTALLMENT_STATUS[i.status] ?? i.status}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      {simulator}
    </div>
  )
}

// ── Tareas ────────────────────────────────────────────────────────────────────

export function TasksPanel({ show, overview, reload }: { show: ShowResponse; overview: ShowOverview; reload: () => void }) {
  const [modal, setModal] = useState(false)
  const eventId = show.linkedMarketplaceEventId
  return (
    <div>
      <PanelHeader title="Tareas" note="Lo que queda por hacer para esta producción.">
        <button
          onClick={() => setModal(true)}
          disabled={!eventId}
          className={EDITORIAL_BTN_INVERSE}
          title={eventId ? undefined : "Las tareas se vinculan a la ficha pública: complétala primero"}
        >
          + Nueva tarea
        </button>
      </PanelHeader>
      {!eventId && (
        <p className="mb-4 text-sm text-black/65">
          Las tareas se vinculan a la ficha pública. Complétala en «Cartel y ficha» para poder crearlas aquí.
        </p>
      )}
      {overview.tasks.length === 0 ? (
        <EmptyBlock title="Sin tareas abiertas" description="Nada pendiente para esta producción." />
      ) : (
        <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
          {overview.tasks.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-4">
              <p className="text-sm font-bold text-black">{t.title}</p>
              <p className="text-xs text-black/65">{t.startAt ? dayLabel(t.startAt) : "Sin fecha"}</p>
            </li>
          ))}
        </ul>
      )}
      {modal && eventId && (
        <AgendaEntryModal linkedEvent={{ id: eventId }} onClose={() => setModal(false)} onCreated={() => { setModal(false); reload() }} />
      )}
    </div>
  )
}
