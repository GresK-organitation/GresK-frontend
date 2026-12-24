/** Respuesta paginada estándar del backend. `size` es el tamaño aplicado (100 como máximo). */
export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  total: number
}
