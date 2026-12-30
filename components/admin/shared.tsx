/** Piezas comunes de las pestañas del panel de administración. */

export const CITIES = [
  "Barcelona", "Madrid", "Valencia", "Sevilla", "Bilbao",
  "Zaragoza", "Málaga", "Murcia", "Palma", "Las Palmas",
]

export const STATUS_OPTIONS = ["", "PENDING", "ACTIVE", "SUSPENDED"]

export function statusBadge(status: string) {
  const classes: Record<string, string> = {
    PENDING:   "bg-gray-100 text-gray-600",
    ACTIVE:    "bg-black text-white",
    SUSPENDED: "bg-gray-300 text-gray-800",
    DELETED:   "bg-gray-100 text-gray-500 line-through",
  }
  const labels: Record<string, string> = {
    PENDING:   "Pendiente",
    ACTIVE:    "Activa",
    SUSPENDED: "Suspendida",
    DELETED:   "Eliminada",
  }
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${classes[status] ?? "bg-gray-100 text-gray-500"}`}>
      {labels[status] ?? status}
    </span>
  )
}

export function Pager({ page, pages, disabled, onChange }: {
  page: number
  pages: number
  disabled: boolean
  onChange: (page: number) => void
}) {
  if (pages <= 1) return null
  const button = "rounded-full border border-gray-300 px-4 py-1.5 text-xs font-bold text-gray-700 hover:border-black hover:text-black disabled:opacity-50 transition-all"
  return (
    <nav aria-label="Páginas" className="mt-4 flex items-center justify-end gap-3">
      <button className={button} disabled={disabled || page === 0} onClick={() => onChange(page - 1)}>Anterior</button>
      <span className="text-xs font-medium text-gray-500">Página {page + 1} de {pages}</span>
      <button className={button} disabled={disabled || page + 1 >= pages} onClick={() => onChange(page + 1)}>Siguiente</button>
    </nav>
  )
}
