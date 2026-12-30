import type { ShowResponse } from "@/lib/api/types/show"
import type { PromoterEvent } from "@/lib/api/types/promoter"
import { SkeletonBlock } from "@/components/ui/editorial"

const DAY_MS = 86_400_000

function Tile({ label, value, hint, alert }: { label: string; value: string; hint?: string; alert?: boolean }) {
  return (
    <div className="bg-white p-4">
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">{label}</p>
      <p className={`mt-1 font-sans text-2xl font-black ${alert ? "text-[#c42e00]" : "text-black"}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-black/65">{hint}</p>}
    </div>
  )
}

/** Franja de 4 cifras de un vistazo sobre los shows activos. */
export function WeeklySummary({
  activeShows,
  events,
  now,
}: {
  activeShows: ShowResponse[] | null
  events: PromoterEvent[] | null
  now: number
}) {
  if (!activeShows || !events) return <SkeletonBlock className="mb-10 h-24" />

  const ids = new Set(activeShows.map((s) => s.id))
  const active = events.filter((e) => e.showId && ids.has(e.showId))
  const sold = active.reduce((n, e) => n + e.ticketsSold, 0)
  const capacity = active.reduce((n, e) => n + e.totalCapacity, 0)
  const revenue = active.reduce((n, e) => n + e.revenue, 0)
  const nextWeek = activeShows.filter((s) => s.scheduledDate && new Date(s.scheduledDate).getTime() - now <= 7 * DAY_MS).length
  const expiring = activeShows.filter(
    (s) => s.status === "OPCION_HOLD" && s.holdWindow && new Date(s.holdWindow.expiresAt).getTime() - now <= 7 * DAY_MS,
  ).length

  return (
    <section aria-label="Resumen" className="mb-10 grid grid-cols-2 gap-px border border-black bg-black md:grid-cols-4">
      <Tile label="Shows en 7 días" value={String(nextWeek)} hint={`de ${activeShows.length} activos en total`} />
      <Tile
        label="Entradas vendidas"
        value={capacity > 0 ? `${sold}/${capacity}` : String(sold)}
        hint={capacity > 0 ? `${Math.round((sold / capacity) * 100)}% del aforo de los shows activos` : "en los shows activos"}
      />
      <Tile label="Ingresos" value={`${Math.round(revenue).toLocaleString("es-ES")} €`} hint="de los shows activos" />
      <Tile label="Opciones por caducar" value={String(expiring)} hint="en los próximos 7 días" alert={expiring > 0} />
    </section>
  )
}
