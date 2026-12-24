import Link from "next/link"
import type { ShowResponse } from "@/lib/api/types/show"

const DAY_MS = 86_400_000
const SPAN_DAYS = 30

/** Línea de tiempo de los próximos 30 días con los shows activos (los holds, en naranja). */
export function ShowTimeline({ shows, now }: { shows: ShowResponse[]; now: number }) {
  const startOfToday = new Date(now)
  startOfToday.setHours(0, 0, 0, 0)
  const start = startOfToday.getTime()

  const marks = shows
    .filter((s) => s.scheduledDate)
    .map((s) => ({ show: s, day: (new Date(s.scheduledDate!).getTime() - start) / DAY_MS }))
    .filter((m) => m.day >= 0 && m.day <= SPAN_DAYS)
  if (marks.length === 0) return null

  return (
    <div className="mt-6" aria-label="Próximos 30 días">
      <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-black/60">{"// Próximos 30 días"}</p>
      <div className="relative h-24 overflow-hidden border border-black bg-white">
        <div className="absolute inset-x-0 top-1/2 h-px bg-black/30" />
        {[0, 7, 14, 21, 28].map((d) => (
          <span
            key={d}
            className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-black/40"
            style={{ left: `${(d / SPAN_DAYS) * 100}%` }}
          >
            <span className="absolute left-1 top-2 whitespace-nowrap font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              {d === 0 ? "Hoy" : new Date(start + d * DAY_MS).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}
            </span>
          </span>
        ))}
        {marks.map(({ show, day }, i) => {
          const hold = show.status === "OPCION_HOLD"
          const left = Math.min(92, Math.max(2, (day / SPAN_DAYS) * 100))
          const above = i % 2 === 0
          return (
            <Link
              key={show.id}
              href={`/promoter/shows/${show.id}`}
              title={`${show.name} · ${new Date(show.scheduledDate!).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}`}
              className="group absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${left}%` }}
            >
              <span className={`block h-3 w-3 border-2 border-black ${hold ? "bg-[#FF3B00]" : "bg-black"} group-hover:scale-125`} />
              <span
                className={`absolute left-1/2 w-28 -translate-x-1/2 truncate text-center font-mono text-[11px] font-bold uppercase tracking-widest ${
                  hold ? "text-[#FF3B00]" : "text-black"
                } ${above ? "-top-6" : "top-5"}`}
              >
                {show.name}
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
