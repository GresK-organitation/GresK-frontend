"use client"

import Link from "next/link"
import { ArrowRight, Loader2, RefreshCw } from "lucide-react"
import { EDITORIAL_BTN, EDITORIAL_CARD, editorialStatusBadge } from "@/components/ui/editorial"
import type { Negotiation, NegotiationStatus } from "@/lib/api/types/email"

const STATUS_META: Record<NegotiationStatus, { label: string; tone: "info" | "success" | "warning" | "neutral" }> = {
  OPEN: { label: "En curso", tone: "info" },
  AGREED: { label: "Cerrada", tone: "success" },
  STALLED: { label: "Parada", tone: "warning" },
  UNKNOWN: { label: "Sin concluir", tone: "neutral" },
}

function formatDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""
}

/**
 * Estado de una negociación mantenido por IA: resumen, condiciones vigentes, historial de cambios y
 * puntos abiertos. Es información derivada de los emails: se puede regenerar y conviene contrastarla.
 */
export function NegotiationView({
  negotiation,
  onRefresh,
  refreshing,
  openHref,
}: {
  negotiation: Negotiation
  onRefresh?: () => void
  refreshing?: boolean
  /** Si se indica, enlaza a la conversación (lista de la producción). */
  openHref?: string
}) {
  const status = STATUS_META[negotiation.status]
  return (
    <div className={`overflow-hidden ${EDITORIAL_CARD}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/15 px-6 pb-4 pt-5">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Negociación</p>
          <h3 className="truncate text-base font-bold text-black">{negotiation.subject ?? "Hilo sin asunto"}</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className={editorialStatusBadge(status.tone)}>{status.label}</span>
          {onRefresh && (
            <button onClick={onRefresh} disabled={refreshing} className={EDITORIAL_BTN} aria-label="Actualizar resumen">
              {refreshing ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
              Actualizar
            </button>
          )}
          {openHref && (
            <Link href={openHref} className={EDITORIAL_BTN}>
              Abrir <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      </div>

      <div className="space-y-5 px-6 py-5">
        {negotiation.summary && (
          <p className="text-sm font-medium leading-relaxed text-black/80">{negotiation.summary}</p>
        )}

        {negotiation.terms.length > 0 && (
          <section aria-label="Condiciones vigentes">
            <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Condiciones vigentes</p>
            <dl className="divide-y divide-black/15 border border-black">
              {negotiation.terms.map((t) => (
                <div key={t.key} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                  <dt className="text-sm font-bold text-black">{t.label}</dt>
                  <dd className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-black">{t.value}</span>
                    <span className={editorialStatusBadge(t.status === "AGREED" ? "success" : "neutral")}>
                      {t.status === "AGREED" ? "Acordado" : "Propuesto"}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {negotiation.changes.length > 0 && (
          <section aria-label="Cambios">
            <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Cambios</p>
            <ol className="space-y-2">
              {[...negotiation.changes].reverse().map((c, i) => (
                <li key={`${c.termKey}-${i}`} className="text-sm text-black/80">
                  <span className="font-bold text-black">{c.label}:</span>{" "}
                  {c.from && <span className="text-black/65 line-through">{c.from}</span>}
                  {c.from && " → "}
                  <span className="font-semibold text-black">{c.to}</span>
                  {c.note && <span className="text-black/65"> · {c.note}</span>}
                  {c.at && <span className="ml-2 font-mono text-[11px] text-black/65">{formatDate(c.at)}</span>}
                </li>
              ))}
            </ol>
          </section>
        )}

        {negotiation.openPoints.length > 0 && (
          <section aria-label="Puntos abiertos">
            <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">Por cerrar</p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-black/80">
              {negotiation.openPoints.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </section>
        )}

        <p className="font-mono text-[11px] text-black/65">
          Resumen generado por IA a partir de {negotiation.messageCount} mensajes · actualizado {formatDate(negotiation.updatedAt)}.
          Compruébalo con los emails antes de darlo por cerrado.
        </p>
      </div>
    </div>
  )
}
