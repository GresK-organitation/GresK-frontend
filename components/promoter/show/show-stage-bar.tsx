import type { ShowStatus } from "@/lib/api/types/show"

const STAGES: { status: ShowStatus; label: string }[] = [
  { status: "BORRADOR", label: "Borrador" },
  { status: "OPCION_HOLD", label: "Opción" },
  { status: "CONFIRMADO", label: "Confirmado" },
  { status: "EN_VENTA", label: "En venta" },
  { status: "EN_EJECUCION", label: "En directo" },
  { status: "FINALIZADO", label: "Finalizado" },
  { status: "LIQUIDADO", label: "Liquidado" },
]

/** Recorrido de la producción: lo hecho en negro, la etapa actual resaltada y lo que falta en gris. */
export function ShowStageBar({ status }: { status: ShowStatus }) {
  if (status === "CANCELADO") {
    return (
      <div className="mb-6 border border-[#FF3B00] bg-white px-4 py-3 text-sm font-semibold text-[#c42e00]">
        Esta producción está cancelada.
      </div>
    )
  }
  const current = STAGES.findIndex((s) => s.status === status)

  return (
    <ol aria-label="Etapas de la producción" className="mb-6 flex gap-px overflow-x-auto border border-black bg-black">
      {STAGES.map((s, i) => {
        const done = i < current
        const active = i === current
        return (
          <li
            key={s.status}
            aria-current={active ? "step" : undefined}
            className={`flex min-w-[6.5rem] flex-1 items-center gap-2 px-3 py-2.5 text-sm font-semibold ${
              active ? "bg-white font-bold text-black" : done ? "bg-black text-white" : "bg-[#F4F1EA] text-black/55"
            }`}
          >
            {active ? (
              <span aria-hidden className="h-2.5 w-2.5 shrink-0 bg-[#FF3B00]" />
            ) : (
              <span className="font-mono text-[11px]">{done ? "✓" : String(i + 1).padStart(2, "0")}</span>
            )}
            <span className="whitespace-nowrap">{s.label}</span>
          </li>
        )
      })}
    </ol>
  )
}
