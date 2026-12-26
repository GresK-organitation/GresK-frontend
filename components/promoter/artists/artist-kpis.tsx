import { formatEuros } from "@/lib/promoter/artist-filters"
import type { ArtistFilters, portfolioKpis } from "./list-model"

/** Pulso de la cartera. Las cifras que se pueden filtrar son botones. */
export function ArtistKpis({ kpis, filters, onChange }: {
  kpis: ReturnType<typeof portfolioKpis>
  filters: ArtistFilters
  onChange: (change: Partial<ArtistFilters>) => void
}) {
  const negotiating = filters.status === "negotiating"
  return (
    <section
      aria-label="Resumen de la cartera"
      className="mb-6 grid grid-cols-2 gap-px border border-black bg-black lg:grid-cols-4"
    >
      <Kpi
        label="Cartera"
        value={String(kpis.total)}
        hint={`${kpis.active} activos · ${kpis.confirmed} confirmados`}
      />
      <Kpi
        label="En negociación"
        value={String(kpis.negotiating)}
        hint={negotiating ? "filtrando · quitar" : "pulsa para filtrar"}
        active={negotiating}
        onClick={
          kpis.negotiating > 0 || negotiating
            ? () => onChange({ status: negotiating ? "all" : "negotiating" })
            : undefined
        }
      />
      <Kpi
        label="Caché medio"
        value={kpis.avgFee !== null ? formatEuros(kpis.avgFee) : "—"}
        hint={
          kpis.minFee !== null && kpis.maxFee !== null
            ? `${formatEuros(kpis.minFee)}–${formatEuros(kpis.maxFee)}${kpis.noFee > 0 ? ` · ${kpis.noFee} sin caché` : ""}`
            : "sin cachés indicados"
        }
      />
      <Kpi
        label="Fichas incompletas"
        value={String(kpis.incomplete)}
        hint={
          filters.onlyIncomplete
            ? "filtrando · quitar"
            : kpis.incomplete > 0
              ? kpis.incompleteHint
              : "todo al día"
        }
        alert={kpis.incomplete > 0}
        active={filters.onlyIncomplete}
        onClick={kpis.incomplete > 0 || filters.onlyIncomplete ? () => onChange({ onlyIncomplete: !filters.onlyIncomplete }) : undefined}
      />
    </section>
  )
}

function Kpi({
  label,
  value,
  hint,
  alert,
  active,
  onClick,
}: {
  label: string
  value: string
  hint: string
  alert?: boolean
  active?: boolean
  onClick?: () => void
}) {
  const body = (
    <>
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">{label}</p>
      <p className={`mt-1 font-sans text-3xl font-black leading-none ${alert ? "text-[#c42e00]" : "text-black"}`}>
        {value}
      </p>
      <p className="mt-1.5 truncate font-mono text-[11px] uppercase tracking-widest text-black/65">{hint}</p>
    </>
  )
  return onClick ? (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`p-4 text-left transition-colors hover:bg-[#F4F1EA] ${active ? "bg-[#F4F1EA]" : "bg-white"}`}
    >
      {body}
    </button>
  ) : (
    <div className="bg-white p-4">{body}</div>
  )
}
