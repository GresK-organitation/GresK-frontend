"use client"

import { useState } from "react"
import Link from "next/link"
import { Check } from "lucide-react"
import { EDITORIAL_CARD, EmptyBlock } from "@/components/ui/editorial"

export interface NowItem {
  id: string
  /** 0 = urgente (hoy / vencido / fallo), 1 = esta semana, 2 = resto. */
  urgency: 0 | 1 | 2
  kind: string
  title: string
  detail?: string
  actionLabel: string
  href?: string
  onAction?: () => void
  /** Nombre del show al que pertenece; los avisos del mismo show se agrupan. */
  group?: string
  /** Segunda acción en la propia fila (p. ej. aprobar un borrador). */
  secondary?: { label: string; onAction: () => void; confirm?: string }
  /** Selector en la fila (p. ej. vincular un correo a un evento). */
  select?: { placeholder: string; options: { value: string; label: string }[]; onSelect: (value: string) => void }
}

/** Tarjetas visibles de entrada en "Ahora"; el resto se despliega con "Ver N más". */
const MAX_VISIBLE = 5

const ACTION =
  "shrink-0 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#FF3B00] disabled:opacity-40"

function Row({ item, onSnooze }: { item: NowItem; onSnooze?: (id: string) => void }) {
  const [busy, setBusy] = useState(false)

  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 px-5 py-4 ${
        item.urgency === 0 ? "border-[#FF3B00]" : item.urgency === 1 ? "border-black" : "border-transparent"
      }`}
    >
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">{item.kind}</p>
        <p className="truncate text-sm font-bold text-black">{item.title}</p>
        {item.detail && <p className="truncate font-mono text-[11px] uppercase tracking-widest text-black/65">{item.detail}</p>}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1">
        {item.select && (
          <select
            aria-label={item.select.placeholder}
            defaultValue=""
            disabled={busy}
            onChange={(e) => {
              if (!e.target.value) return
              setBusy(true)
              item.select!.onSelect(e.target.value)
            }}
            className="max-w-40 border border-black bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black outline-none focus:bg-[#F4F1EA]"
          >
            <option value="">{item.select.placeholder}</option>
            {item.select.options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        )}

        {item.secondary && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (item.secondary!.confirm && !window.confirm(item.secondary!.confirm)) return
              setBusy(true)
              item.secondary!.onAction()
            }}
            className={ACTION}
          >
            {item.secondary.label}
          </button>
        )}

        {item.href ? (
          <Link href={item.href} className={ACTION}>{item.actionLabel}</Link>
        ) : (
          <button type="button" onClick={item.onAction} className={`${ACTION} inline-flex items-center gap-1`}>
            {item.actionLabel === "COMPLETAR" && <Check className="h-3 w-3" />}{item.actionLabel}
          </button>
        )}

        {onSnooze && (
          <button
            type="button"
            onClick={() => onSnooze(item.id)}
            title="Ocultar hasta mañana"
            className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-black"
          >
            Posponer
          </button>
        )}
      </div>
    </div>
  )
}

/** Lista priorizada de todo lo accionable hoy, con la acción en la propia fila y agrupada por show. */
export function NowList({
  items,
  onSnooze,
  snoozedCount = 0,
  showSnoozed = false,
  onToggleSnoozed,
  emptyTitle = "Todo al día",
  emptyDescription = "Nada pendiente ahora mismo. Buen momento para planificar.",
}: {
  items: NowItem[]
  onSnooze?: (id: string) => void
  snoozedCount?: number
  showSnoozed?: boolean
  onToggleSnoozed?: () => void
  /** En una cuenta nueva "Todo al día" sería falso: se puede sustituir por una invitación a empezar. */
  emptyTitle?: string
  emptyDescription?: string
}) {
  const [expanded, setExpanded] = useState(false)

  // Solo las más importantes a la vista: urgencia primero (el orden de entrada desempata).
  const prioritized = [...items].sort((a, b) => a.urgency - b.urgency)
  const hiddenCount = expanded ? 0 : Math.max(prioritized.length - MAX_VISIBLE, 0)
  const visible = expanded ? prioritized : prioritized.slice(0, MAX_VISIBLE)

  const footer =
    snoozedCount > 0 && onToggleSnoozed ? (
      <button
        type="button"
        onClick={onToggleSnoozed}
        className="mt-3 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65 transition-colors hover:text-black"
      >
        {showSnoozed ? "Ocultar pospuestos" : `${snoozedCount} pospuesto${snoozedCount > 1 ? "s" : ""} hasta mañana`}
      </button>
    ) : null

  const moreToggle =
    prioritized.length > MAX_VISIBLE ? (
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="mt-3 mr-5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:text-[#FF3B00]"
      >
        {expanded ? "Ver solo lo más importante" : `Ver ${hiddenCount} más`}
      </button>
    ) : null

  if (items.length === 0) {
    return (
      <>
        <EmptyBlock title={emptyTitle} description={emptyDescription} />
        {footer}
      </>
    )
  }

  // Agrupa por show (los avisos sin show van en "General") y ordena por la urgencia más alta del grupo.
  const groups = new Map<string, NowItem[]>()
  for (const it of visible) {
    const key = it.group ?? ""
    groups.set(key, [...(groups.get(key) ?? []), it])
  }
  const ordered = [...groups.entries()]
    .map(([name, list]) => ({ name, list: [...list].sort((a, b) => a.urgency - b.urgency) }))
    .sort((a, b) => a.list[0].urgency - b.list[0].urgency || (a.name === "" ? 1 : b.name === "" ? -1 : 0))
  const showHeaders = ordered.some((g) => g.name !== "")

  return (
    <>
      <div className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
        {ordered.map((g) => (
          <div key={g.name || "general"}>
            {showHeaders && (
              <p className="bg-[#F4F1EA] px-5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-black/60">
                {"// "}{g.name || "General"} · {g.list.length}
              </p>
            )}
            <div className="divide-y divide-black/15">
              {g.list.map((item) => (
                <Row key={item.id} item={item} onSnooze={onSnooze} />
              ))}
            </div>
          </div>
        ))}
      </div>
      {moreToggle}
      {footer}
    </>
  )
}
