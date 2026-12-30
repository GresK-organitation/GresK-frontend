/**
 * Lógica de las dos fichas de evento: qué ficha toca, en qué estado está la venta
 * y cómo se resumen las reseñas de un concierto terminado.
 */

/** Un concierto sigue en marcha hasta 8 h después de empezar (igual que en Mi Noche y en el servidor). */
const RUNNING_MS = 8 * 3_600_000
const DAY_MS = 86_400_000

interface EventState {
  status: string
  eventDate: string | null
  availableCapacity?: number | null
}

export function hasEnded(event: EventState, now: number): boolean {
  if (event.status === "CANCELLED") return false
  if (event.status === "FINISHED") return true
  return !!event.eventDate && new Date(event.eventDate).getTime() + RUNNING_MS < now
}

export type SaleState = "onSale" | "hasTicket" | "soldOut" | "cancelled" | "started" | "notYet"

export function saleState(event: EventState, hasTicket: boolean, now: number): SaleState {
  if (event.status === "CANCELLED") return "cancelled"
  if (hasTicket) return "hasTicket"
  // La venta se cierra a la hora de inicio, igual que en el servidor.
  if (event.status !== "DRAFT" && event.eventDate && new Date(event.eventDate).getTime() <= now) return "started"
  if (event.status === "SOLD_OUT" || event.availableCapacity === 0) return "soldOut"
  return event.status === "PUBLISHED" ? "onSale" : "notYet"
}

const midnight = (ts: number) => {
  const d = new Date(ts)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/** "Faltan 15 días", "Es mañana", "Es hoy", "En curso". */
export function countdown(iso: string | null, now: number): string | null {
  if (!iso) return null
  const start = new Date(iso).getTime()
  if (start <= now) return "En curso"
  const days = Math.round((midnight(start) - midnight(now)) / DAY_MS)
  if (days === 0) return "Es hoy"
  return days === 1 ? "Es mañana" : `Faltan ${days} días`
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "Jueves 31 de diciembre" (con año si no es el actual), en hora local. */
export function longDate(iso: string, now: number): string {
  const d = new Date(iso)
  const day = d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }).replace(",", "")
  return capital(d.getFullYear() === new Date(now).getFullYear() ? day : `${day} de ${d.getFullYear()}`)
}

export function localTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", hour12: false })
}

/** "4,5" */
export const decimal = (n: number) => n.toFixed(1).replace(".", ",")

// ── Reseñas ───────────────────────────────────────────────────────────────────

export const CATEGORIES = [
  { key: "artistRating", label: "Artista" },
  { key: "soundRating", label: "Sonido" },
  { key: "ambienceRating", label: "Ambiente" },
  { key: "venueRating", label: "Sala" },
  { key: "setlistRating", label: "Repertorio" },
] as const

export type CategoryKey = (typeof CATEGORIES)[number]["key"]

const NOUNS: Record<CategoryKey, string> = {
  artistRating: "el artista",
  soundRating: "el sonido",
  ambienceRating: "el ambiente",
  venueRating: "la sala",
  setlistRating: "el repertorio",
}

export type Rated = Record<CategoryKey, number> & {
  overallRating: number
  attendanceVerification: string
}

export interface Summary {
  count: number
  average: number
  categories: Record<CategoryKey, number>
  /** Cuántas reseñas por nota, de 5 a 1. */
  spread: { note: number; count: number }[]
}

/**
 * La nota del concierto solo cuenta asistencias verificadas, como la media que guarda el servidor.
 * Si ninguna lo está, cuentan todas. `null` = sin reseñas.
 */
export function summarize(reviews: Rated[]): Summary | null {
  const verified = reviews.filter((r) => r.attendanceVerification === "TICKET_VERIFIED")
  const rows = verified.length > 0 ? verified : reviews
  if (rows.length === 0) return null
  const mean = (pick: (r: Rated) => number) => rows.reduce((sum, r) => sum + pick(r), 0) / rows.length
  return {
    count: rows.length,
    average: mean((r) => r.overallRating),
    categories: Object.fromEntries(CATEGORIES.map(({ key }) => [key, mean((r) => r[key])])) as Record<CategoryKey, number>,
    spread: [5, 4, 3, 2, 1].map((note) => ({ note, count: rows.filter((r) => r.overallRating === note).length })),
  }
}

/** Compara tu nota con la media, en una frase. */
export function comparison(mine: number, average: number): string {
  const diff = mine - average
  const size = Math.abs(diff)
  if (size < 0.25) return "Igual que el resto."
  const where = diff > 0 ? "por encima" : "por debajo"
  if (size < 0.75) return `Medio punto ${where} del resto.`
  const points = Math.round(size)
  return `${points === 1 ? "Un punto" : `${points} puntos`} ${where} del resto.`
}

/** "Coincidís en el sonido y la sala." `null` si en nada, o en todo. */
export function agreement(mine: Record<CategoryKey, number>, average: Record<CategoryKey, number>): string | null {
  const same = CATEGORIES.filter(({ key }) => Math.abs(mine[key] - average[key]) < 0.25).map(({ key }) => NOUNS[key])
  if (same.length === 0 || same.length === CATEGORIES.length) return null
  return `Coincidís en ${same.length === 1 ? same[0] : `${same.slice(0, -1).join(", ")} y ${same[same.length - 1]}`}.`
}

/** Primero la gente que sigues; después, las más votadas y las más recientes. */
export function sortReviews<T extends { authorId?: string | null; likeCount: number; createdAt: string }>(
  reviews: T[],
  following: ReadonlySet<string>,
): T[] {
  const friend = (r: T) => (r.authorId && following.has(r.authorId) ? 1 : 0)
  return [...reviews].sort(
    (a, b) => friend(b) - friend(a) || b.likeCount - a.likeCount || b.createdAt.localeCompare(a.createdAt),
  )
}
