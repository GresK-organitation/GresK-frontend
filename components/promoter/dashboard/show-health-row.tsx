import type { HealthItem } from "@/lib/promoter/show-health"

/** Fila de semáforo de un show. `dark` para usarla sobre fondo negro. */
export function ShowHealthRow({ items, dark = false }: { items: HealthItem[]; dark?: boolean }) {
  if (items.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] font-bold uppercase tracking-widest">
      {items.map((i) => {
        const tone =
          i.state === "ok"
            ? dark ? "text-white/70" : "text-black/60"
            : dark ? "text-[#FF3B00]" : "text-[#c42e00]"
        const mark = i.state === "ok" ? "✓" : i.state === "warn" ? "…" : "!"
        return (
          <li key={i.key} title={i.detail} className={tone}>
            {mark} {i.label}
            {i.state !== "ok" && <span className="font-normal normal-case tracking-normal"> · {i.detail.toLowerCase()}</span>}
          </li>
        )
      })}
    </ul>
  )
}
