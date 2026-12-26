"use client"

import { Copy } from "lucide-react"
import type { ShowResponse, ShowStatus } from "@/lib/api/types/show"
import type { ReadinessRequirement } from "@/lib/api/types/overview"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD } from "@/components/ui/editorial"

export type StepKind = "hold" | "confirm" | "openSales" | "start" | "finish" | "settle" | "cancel" | "duplicate" | "celebrated"

interface Step {
  kind: StepKind
  label: string
  title: string
  /** Frase que explica qué pasa al pulsar. */
  hint: string
}

const STEP_BY_STATUS: Partial<Record<ShowStatus, Step>> = {
  BORRADOR: { kind: "confirm", label: "Confirmar producción", title: "Siguiente paso: confirmar", hint: "Fija la fecha y el recinto. Si aún negocias, ponla en opción." },
  OPCION_HOLD: { kind: "confirm", label: "Confirmar producción", title: "Siguiente paso: confirmar", hint: "La fecha está reservada en opción; confírmala antes de que caduque." },
  CONFIRMADO: { kind: "openSales", label: "Abrir venta", title: "Siguiente paso: abrir la venta", hint: "Publica la ficha para que el público pueda comprar entradas." },
  EN_VENTA: { kind: "start", label: "Iniciar directo", title: "Siguiente paso: el día del show", hint: "Activa el control de acceso y el aforo en directo." },
  EN_EJECUCION: { kind: "finish", label: "Finalizar show", title: "Siguiente paso: cerrar el show", hint: "Termina el directo cuando acabe el evento." },
  FINALIZADO: { kind: "settle", label: "Ir al cierre", title: "Siguiente paso: cerrar las cuentas", hint: "Revisa las facturas que faltan y comprueba cuánto has ganado." },
}

const OVERDUE_STATUSES: ShowStatus[] = ["BORRADOR", "OPCION_HOLD", "CONFIRMADO", "EN_VENTA"]

function isOverdue(show: ShowResponse, now: number) {
  if (!show.scheduledDate || !OVERDUE_STATUSES.includes(show.status)) return false
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  return new Date(show.scheduledDate).getTime() < d.getTime()
}

/** Lo que exige cada paso aunque el backend aún no devuelva el expediente (respaldo local). */
function fallbackRequirements(show: ShowResponse): ReadinessRequirement[] {
  switch (show.status) {
    case "BORRADOR":
    case "OPCION_HOLD":
      return [
        { key: "date", label: "Fecha del show", done: !!show.scheduledDate, required: true },
        { key: "venue", label: "Recinto y aforo", done: !!show.venueBooking, required: true },
      ]
    case "CONFIRMADO":
      return [
        { key: "venue", label: "Recinto y aforo", done: !!show.venueBooking, required: true },
        { key: "listing", label: "Ficha pública completa", done: !!show.linkedMarketplaceEventId, required: true },
      ]
    default:
      return []
  }
}

/**
 * Un único botón grande con la siguiente acción y, debajo, qué falta para darla. Sustituye a la fila de
 * botones del mismo peso: lo demás (poner en opción, duplicar, descartar) queda como acciones secundarias.
 */
export function NextStepCard({
  show,
  requirements,
  busy,
  now,
  onRun,
}: {
  show: ShowResponse
  /** Requisitos del backend; null = aún no cargados o sin expediente. */
  requirements: ReadinessRequirement[] | null
  busy: boolean
  now: number
  onRun: (kind: StepKind) => void
}) {
  const closed = show.status === "LIQUIDADO" || show.status === "CANCELADO"
  const reqs = requirements ?? fallbackRequirements(show)
  const missingRequired = reqs.filter((r) => !r.done && r.required)
  const missingOptional = reqs.filter((r) => !r.done && !r.required)
  const overdue = isOverdue(show, now)
  const step = STEP_BY_STATUS[show.status]
  const holdExpired = show.status === "OPCION_HOLD" && !!show.holdWindow?.expired
  const canDiscard = ["BORRADOR", "OPCION_HOLD", "CONFIRMADO", "EN_VENTA"].includes(show.status)

  return (
    <section className={`mb-6 ${EDITORIAL_CARD}`} aria-label="Siguiente paso">
      <div className="p-5 md:p-6">
        {closed ? (
          <>
            <h2 className="text-xl font-extrabold text-black">
              {show.status === "LIQUIDADO" ? "Producción liquidada" : "Producción cancelada"}
            </h2>
            <p className="mt-1 text-sm text-black/70">{show.status === "LIQUIDADO" ? "Si queda algún pago, está en Gastos. " : ""}Puedes duplicarla para empezar otra.</p>
          </>
        ) : overdue ? (
          <>
            <h2 className="text-xl font-extrabold text-black">La fecha ya pasó. ¿Se celebró?</h2>
            <p className="mt-1 text-sm text-black/70">
              {show.status === "EN_VENTA"
                ? "Ciérrala para que cuente en tus cifras y puedas hacer cuentas."
                : "Esta producción no llegó a abrir venta: lo normal es descartarla."}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {show.status === "EN_VENTA" && (
                <button onClick={() => onRun("celebrated")} disabled={busy} className={EDITORIAL_BTN_INVERSE}>
                  Sí, se celebró
                </button>
              )}
              <button onClick={() => onRun("cancel")} disabled={busy}
                className={show.status === "EN_VENTA" ? EDITORIAL_BTN : EDITORIAL_BTN_INVERSE}>
                {show.status === "EN_VENTA" ? "No, cancelarla" : "Descartar producción"}
              </button>
            </div>
          </>
        ) : step ? (
          <>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">{step.title}</p>
            <div className="mt-2 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <p className={`max-w-xl text-sm ${holdExpired ? "font-semibold text-[#c42e00]" : "text-black/80"}`}>
                {holdExpired ? "La opción ha caducado: confírmala o descarta la producción para liberar la fecha." : step.hint}
              </p>
              <button
                onClick={() => onRun(step.kind)}
                disabled={busy || missingRequired.length > 0}
                className={`${EDITORIAL_BTN_INVERSE} shrink-0 px-6 py-3 text-base`}
              >
                {step.label}
              </button>
            </div>
            {missingRequired.length > 0 && (
              <p className="mt-3 text-sm font-semibold text-[#c42e00]">
                Para poder hacerlo falta: {missingRequired.map((r) => r.label.toLowerCase()).join(", ")}.
              </p>
            )}
          </>
        ) : null}

        {!closed && !overdue && reqs.length > 0 && (
          <ul className="mt-4 grid gap-x-6 gap-y-1 border-t border-black/15 pt-4 sm:grid-cols-2">
            {reqs.map((r) => (
              <li key={r.key} className="flex items-start gap-2 text-sm">
                <span aria-hidden className={`mt-0.5 font-mono text-xs ${r.done ? "text-black" : r.required ? "text-[#c42e00]" : "text-black/55"}`}>
                  {r.done ? "✓" : "○"}
                </span>
                <span className={r.done ? "text-black" : r.required ? "font-semibold text-black" : "text-black/65"}>
                  {r.label}
                  {!r.done && !r.required && <span className="ml-1 text-black/55">· recomendado</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
        {!closed && !overdue && missingRequired.length === 0 && missingOptional.length > 0 && (
          <p className="mt-3 text-sm text-black/65">Puedes continuar; lo recomendado se puede hacer después.</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-black/15 bg-[#F4F1EA] px-5 py-3 md:px-6">
        {show.status === "BORRADOR" && (
          <button onClick={() => onRun("hold")} disabled={busy} className={EDITORIAL_BTN}>Poner en opción</button>
        )}
        <button onClick={() => onRun("duplicate")} disabled={busy} className={EDITORIAL_BTN}>
          <Copy className="h-4 w-4" /> Duplicar
        </button>
        {canDiscard && !overdue && (
          <button onClick={() => onRun("cancel")} disabled={busy}
            className="ml-auto text-sm font-semibold text-black/65 underline underline-offset-4 hover:text-[#c42e00]">
            {show.status === "EN_VENTA" ? "Cancelar producción" : "Descartar producción"}
          </button>
        )}
      </div>
    </section>
  )
}
