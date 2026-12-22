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

/** Todos los resultados de un listado paginado, pidiendo páginas de 100: para desplegables y vistas que filtran en el navegador. */
export async function allPages<T>(getPage: (page: number, size: number) => Promise<PageResponse<T>>): Promise<T[]> {
  const items: T[] = []
  for (let page = 0; ; page++) {
    const { content, total } = await getPage(page, 100)
    items.push(...content)
    if (content.length === 0 || items.length >= total) return items
  }
}
