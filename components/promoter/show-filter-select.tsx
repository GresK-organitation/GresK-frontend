"use client"

/** Valor del filtro de producción: todas, solo sin asignar, solo generales o el id de una producción. */
export type ShowFilter = "ALL" | "UNASSIGNED" | "GENERAL" | string

export function matchesShowFilter(
  filter: ShowFilter,
  item: { showId?: string | null; linkStatus?: "UNASSIGNED" | "LINKED" | "GENERAL" },
): boolean {
  if (filter === "ALL") return true
  if (filter === "UNASSIGNED") return item.linkStatus === "UNASSIGNED"
  if (filter === "GENERAL") return item.linkStatus === "GENERAL"
  return item.showId === filter
}

/** Selector "Producción" para listas globales (emails, contratos). */
export function ShowFilterSelect({
  value,
  onChange,
  names,
  className,
}: {
  value: ShowFilter
  onChange: (v: ShowFilter) => void
  names: Map<string, string> | null
  className: string
}) {
  const options = names ? [...names.entries()].sort((a, b) => a[1].localeCompare(b[1], "es")) : []
  return (
    <select aria-label="Filtrar por producción" value={value} onChange={(e) => onChange(e.target.value)} className={className}>
      <option value="ALL">Todas las producciones</option>
      <option value="UNASSIGNED">Sin asignar</option>
      <option value="GENERAL">Generales</option>
      {options.map(([id, name]) => (
        <option key={id} value={id}>{name}</option>
      ))}
    </select>
  )
}
