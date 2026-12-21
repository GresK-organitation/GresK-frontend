/** Respuesta paginada estándar del backend. `size` es el tamaño aplicado (100 como máximo). */
export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  total: number
}

/** Cuántas páginas hay, siempre al menos una. */
export function totalPages({ total, size }: { total: number; size: number }): number {
  return Math.max(1, Math.ceil(total / Math.max(1, size)))
}
