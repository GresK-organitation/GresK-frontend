/**
 * Helpers de "la noche": una noche va de las 06:00 de un día a las 06:00 del siguiente, así que un
 * concierto a las 01:00 del sábado pertenece a la noche del viernes.
 */

const NIGHT_START_HOUR = 6
const DAY_MS = 86_400_000

function localMidnight(ts: number): number {
  const d = new Date(ts)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/** Índice de la noche (días desde epoch local) a la que pertenece un instante. */
export function nightIndex(ts: number): number {
  return Math.round(localMidnight(ts - NIGHT_START_HOUR * 3_600_000) / DAY_MS)
}

export type NightTab = "today" | "tomorrow" | "later"

/** Pestaña en la que cae un evento respecto a ahora, o null si queda fuera (pasado / > 14 noches). */
export function nightTab(eventTs: number, now: number): NightTab | null {
  const diff = nightIndex(eventTs) - nightIndex(now)
  if (diff < 0 || diff > 14) return null
  return diff === 0 ? "today" : diff === 1 ? "tomorrow" : "later"
}

/** Hora local "21:30". */
export function hhmm(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

/** "VIE 30 OCT" para las cabeceras de día. */
export function dayHeading(ts: number): string {
  return new Date(ts - NIGHT_START_HOUR * 3_600_000)
    .toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" })
    .replace(/\./g, "")
    .toUpperCase()
}

/** "3 h 40" / "25 min" hasta un instante futuro. */
export function untilLabel(ts: number, now: number): string {
  const min = Math.max(0, Math.round((ts - now) / 60_000))
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`
}

export function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1)} km`
}

/** Inicio (06:00) de la noche que está `offset` noches después de la de `now`. */
export function nightStart(now: number, offset = 0): Date {
  const d = new Date(now - NIGHT_START_HOUR * 3_600_000)
  d.setHours(NIGHT_START_HOUR, 0, 0, 0)
  d.setDate(d.getDate() + offset)
  return d
}

/** Nombre corto de una noche para la tira de días: "Hoy", "Mié", "Sáb"… */
export function nightShortLabel(start: Date, offset: number): string {
  if (offset === 0) return "Hoy"
  const w = start.toLocaleDateString("es-ES", { weekday: "short" }).replace(/\./g, "")
  return w.charAt(0).toUpperCase() + w.slice(1, 3)
}

/** Cabecera de una noche en la línea de tiempo: "Hoy · mar 1 dic", "Mañana · mié 2 dic", "sáb 5 dic". */
export function nightHeading(start: Date, offset: number): string {
  const date = start.toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "").replace(",", "")
  if (offset === 0) return `Hoy · ${date}`
  if (offset === 1) return `Mañana · ${date}`
  return date
}

/** "el sábado" / "hoy" / "mañana", para frases del resumen semanal. */
export function nightPhrase(start: Date, offset: number): string {
  if (offset === 0) return "hoy"
  if (offset === 1) return "mañana"
  return `el ${start.toLocaleDateString("es-ES", { weekday: "long" })}`
}
