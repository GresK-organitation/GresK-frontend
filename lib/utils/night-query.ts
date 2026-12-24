import type { MusicGenre } from "@/lib/api/types/discovery"

/**
 * Entiende consultas en lenguaje natural del buscador de Mi Noche, por ejemplo
 * "conciertos de rock cerca de mí esta noche por menos de 20€". Es un intérprete por reglas
 * (instantáneo y sin coste): reconoce género, cuándo, precio y cercanía; lo que sobra se
 * usa como texto libre (artista, sala, ciudad…). Si no reconoce nada, busca el texto tal cual.
 */

export type NightWhen = "any" | "today" | "tomorrow" | "weekend" | "week" | "month"

export interface NightQuery {
  genre: MusicGenre | null
  when: NightWhen
  maxPrice: number | null
  near: boolean
  /** Texto libre que queda tras quitar lo interpretado. */
  text: string
  /** Etiquetas legibles de lo entendido, para mostrárselo al usuario. */
  tags: string[]
  /** `true` si se interpretó algo (género, cuándo, precio o cercanía). */
  understood: boolean
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")

const GENRES: [MusicGenre, string, RegExp][] = [
  ["LATIN_JAZZ", "Latin Jazz", /\blatin jazz\b/],
  ["HIP_HOP", "Hip-Hop", /\b(hip ?hop|rap)\b/],
  ["R_AND_B", "R&B", /\b(r&b|rnb|r and b)\b/],
  ["ELECTRONIC", "Electrónica", /\b(electronica|electronico|electro|edm)\b/],
  ["REGGAETON", "Reggaeton", /\b(reggaeton|reguetón|regueton|perreo)\b/],
  ["CLASSICAL", "Clásica", /\b(clasica|clasico|sinfonico|orquesta)\b/],
  ["TECHNO", "Techno", /\btechno\b/],
  ["HOUSE", "House", /\bhouse\b/],
  ["INDIE", "Indie", /\bindie\b/],
  ["METAL", "Metal", /\bmetal\b/],
  ["TRAP", "Trap", /\btrap\b/],
  ["JAZZ", "Jazz", /\bjazz\b/],
  ["FLAMENCO", "Flamenco", /\bflamenco\b/],
  ["PUNK", "Punk", /\bpunk\b/],
  ["POP", "Pop", /\bpop\b/],
  ["ROCK", "Rock", /\brock\b/],
]

const WHEN: [NightWhen, string, RegExp][] = [
  ["today", "Esta noche", /\b(hoy|esta noche|esta tarde|ahora)\b/],
  ["tomorrow", "Mañana", /\bmanana\b/],
  ["weekend", "Este finde", /\b(este )?(finde|fin de semana)\b/],
  ["week", "Esta semana", /\b(esta semana|proximos dias)\b/],
  ["month", "Este mes", /\b(este mes|proximo mes|proximos 30 dias)\b/],
]

const NEAR = /\b(cerca( de (mi|aqui|donde estoy))?|cercan[oa]s?|alrededor( de mi)?|a mi alrededor|por aqui|por mi zona|en mi zona)\b/
const FREE = /\b(gratis|gratuit[oa]s?|sin coste)\b/
const CHEAP = /\b(barat[oa]s?|economic[oa]s?|low ?cost)\b/
const PRICE = /\b(?:menos de|por menos de|hasta|max(?:imo)?|maximo de|por debajo de|<=?)\s*(\d{1,3})\s*(?:€|eur(?:os)?)?/
const CHEAP_LIMIT = 15

// Palabras de relleno que se descartan del texto libre cuando se ha entendido algo.
const STOP = new Set(
  (
    "conciertos concierto eventos evento musica planes plan algo que hay quiero quieres ver busco buscar dame " +
    "ensename mostrar muestrame de del la el los las un una unos unas para en a mi me por y con sobre " +
    "donde estoy mas menos euros eur cerca cercano cercanos"
  ).split(" "),
)

const EMPTY: NightQuery = { genre: null, when: "any", maxPrice: null, near: false, text: "", tags: [], understood: false }

export function parseNightQuery(raw: string): NightQuery {
  let s = norm(raw).replace(/\s+/g, " ").trim()
  if (!s) return EMPTY
  const tags: string[] = []
  let genre: MusicGenre | null = null
  let when: NightWhen = "any"
  let maxPrice: number | null = null
  let near = false

  for (const [g, label, re] of GENRES) {
    if (re.test(s)) {
      genre = g
      tags.push(label)
      s = s.replace(re, " ")
      break
    }
  }
  for (const [w, label, re] of WHEN) {
    if (re.test(s)) {
      when = w
      tags.push(label)
      s = s.replace(re, " ")
      break
    }
  }
  const price = s.match(PRICE)
  if (price) {
    maxPrice = Number(price[1])
    tags.push(`≤ ${maxPrice}€`)
    s = s.replace(PRICE, " ")
  } else if (FREE.test(s)) {
    maxPrice = 0
    tags.push("Gratis")
    s = s.replace(FREE, " ")
  } else if (CHEAP.test(s)) {
    maxPrice = CHEAP_LIMIT
    tags.push(`Barato · ≤ ${CHEAP_LIMIT}€`)
    s = s.replace(CHEAP, " ")
  }
  if (NEAR.test(s)) {
    near = true
    tags.unshift("Cerca de ti")
    s = s.replace(NEAR, " ")
  }

  const understood = tags.length > 0
  // Si no se entendió nada, el texto se busca tal cual (p. ej. "Noche de Neón").
  const text = understood
    ? s
        .split(" ")
        .filter((w) => w && !STOP.has(w))
        .join(" ")
    : raw.trim()
  return { genre, when, maxPrice, near, text, tags, understood }
}

/** Frases que va mostrando el buscador vacío para enseñar que se le puede hablar con naturalidad. */
export const PLACEHOLDER_QUERIES = [
  "techno este finde",
  "gratis cerca de mí",
  "jazz esta noche",
  "rock hasta 15€",
  "indie mañana",
]

/** Nombre legible de un género ("Electrónica"), o el código tal cual si no se conoce. */
export function genreLabel(genre: string): string {
  const found = GENRES.find(([g]) => g === genre)
  if (found) return found[1]
  return genre.charAt(0) + genre.slice(1).toLowerCase().replace(/_/g, " ")
}

/** "te gusta el indie" / "te gusta la electrónica". */
export function likesLabel(genre: string): string {
  const feminine = genre === "ELECTRONIC" || genre === "CLASSICAL"
  return `te gusta ${feminine ? "la" : "el"} ${genreLabel(genre).toLowerCase()}`
}

/** Palabra que el intérprete reconoce para un género, para construir sugerencias ("hip hop", "r&b"). */
export function genreQueryWord(genre: string): string {
  return genreLabel(genre).toLowerCase().replace(/-/g, " ")
}
