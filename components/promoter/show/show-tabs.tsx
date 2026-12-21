"use client"

export type ShowTabId = "resumen" | "gastos" | "cierre" | "ficha" | "contratos" | "tecnica" | "emails" | "documentos" | "tareas" | "actividad"

export const SHOW_TABS: { id: ShowTabId; label: string }[] = [
  { id: "resumen", label: "Resumen" },
  { id: "gastos", label: "Gastos" },
  { id: "cierre", label: "Cierre" },
  { id: "ficha", label: "Cartel y ficha" },
  { id: "contratos", label: "Contratos" },
  { id: "tecnica", label: "Rider" },
  { id: "emails", label: "Emails" },
  { id: "documentos", label: "Documentos" },
  { id: "tareas", label: "Tareas" },
  { id: "actividad", label: "Actividad" },
]

export function isShowTab(v: string | null): v is ShowTabId {
  return !!v && SHOW_TABS.some((t) => t.id === v)
}

/** Pestañas del expediente. Cada una puede llevar un contador (p. ej. nº de contratos). */
export function ShowTabBar({
  active,
  counts,
  onChange,
}: {
  active: ShowTabId
  counts: Partial<Record<ShowTabId, number>>
  onChange: (id: ShowTabId) => void
}) {
  return (
    <div role="tablist" aria-label="Secciones de la producción" className="mb-6 flex gap-2 overflow-x-auto pb-1">
      {SHOW_TABS.map((t) => {
        const on = t.id === active
        const n = counts[t.id]
        return (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={on}
            aria-controls={`panel-${t.id}`}
            onClick={() => onChange(t.id)}
            className={`editorial-tab shrink-0 border border-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest transition-colors ${
              on ? "bg-black text-white" : "bg-white text-black hover:bg-black hover:text-white"
            }`}
          >
            {t.label}
            {n !== undefined && n > 0 && <span className={`ml-2 ${on ? "text-white/70" : "text-black/55"}`}>{n}</span>}
          </button>
        )
      })}
    </div>
  )
}
