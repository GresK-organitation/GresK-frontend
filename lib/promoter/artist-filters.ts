import type { PromoterArtist } from "@/lib/api/types/artist"

/**
 * El caché y los seguidores llegan como texto libre ("800–1.200€", "12.4K").
 * Estos helpers los convierten a número para poder ordenar y filtrar mientras
 * el backend no los guarde de forma estructurada.
 */

/** Rango numérico en euros extraído de un caché libre; null si no hay números. */
export function parseFeeRange(fee: string): { min: number; max: number } | null {
  const matches = fee.match(/(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?/g)
  if (!matches) return null
  const nums = matches.map((m) => Number(m.replace(/\./g, "").replace(",", ".")))
  return { min: Math.min(...nums), max: Math.max(...nums) }
}

/** Seguidores como número ("12.4K" → 12400, "1,2M" → 1200000); 0 si no se entiende. */
export function parseFollowers(followers: string): number {
  const m = followers.trim().toUpperCase().match(/^([\d.,]+)\s*([KM])?$/)
  if (!m) return 0
  const raw = m[1]
  const suffix = m[2]
  const n = suffix
    ? Number(raw.replace(",", "."))
    : Number(raw.replace(/[.,]/g, ""))
  if (Number.isNaN(n)) return 0
  return Math.round(n * (suffix === "M" ? 1_000_000 : suffix === "K" ? 1_000 : 1))
}

type FeeRange = { min: number; max: number }

export const FEE_BUCKETS: { id: string; label: string; test: (r: FeeRange) => boolean }[] = [
  { id: "any", label: "Cualquier caché", test: () => true },
  { id: "lte1000", label: "Hasta 1.000€", test: (r) => r.min <= 1000 },
  { id: "lte2500", label: "Hasta 2.500€", test: (r) => r.min <= 2500 },
  { id: "lte5000", label: "Hasta 5.000€", test: (r) => r.min <= 5000 },
  { id: "gt5000", label: "Más de 5.000€", test: (r) => r.max > 5000 },
]

/** Ciudad de un origen tipo "Barcelona, ES". */
export function originCity(origin: string): string {
  return origin.split(",")[0].trim()
}

/**
 * Caché en euros: la lectura numérica que guarda el backend (`feeMin`/`feeMax`) y,
 * si aún no llega, la que se saca del texto libre.
 */
export function feeRangeOf(
  a: Pick<PromoterArtist, "fee" | "feeMin" | "feeMax">,
): { min: number; max: number } | null {
  if (a.feeMin != null) return { min: a.feeMin, max: a.feeMax ?? a.feeMin }
  return a.fee ? parseFeeRange(a.fee) : null
}

export type MissingField = "caché" | "foto" | "redes" | "biografía"

/** Datos que faltan en la ficha para poder contratar con criterio. */
export function missingFields(
  a: Pick<PromoterArtist, "fee" | "feeMin" | "feeMax" | "imageUrl" | "socialInstagram" | "socialSpotify" | "bio">,
): MissingField[] {
  const missing: MissingField[] = []
  if (!feeRangeOf(a)) missing.push("caché")
  if (!a.imageUrl) missing.push("foto")
  if (!a.socialInstagram && !a.socialSpotify) missing.push("redes")
  if (!a.bio.trim()) missing.push("biografía")
  return missing
}

/** "15 nov" (con el año si no es el actual). */
export function shortDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  })
}

// "always": en es-ES los números de 4 cifras no se agrupan por defecto ("5000"), pero el resto de la app escribe "5.000".
export const formatEuros = (n: number) =>
  `${Math.round(n).toLocaleString("es-ES", { useGrouping: "always" } as Intl.NumberFormatOptions)}€`
