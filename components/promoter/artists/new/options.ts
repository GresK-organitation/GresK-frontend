/** Listas del alta de artista. */

export const CITIES: string[] = [
  // España
  "Barcelona, ES", "Madrid, ES", "Valencia, ES", "Sevilla, ES",
  "Bilbao, ES", "Málaga, ES", "Palma, ES", "Las Palmas, ES",
  "Zaragoza, ES", "A Coruña, ES", "Alicante, ES", "San Sebastián, ES",
  "Salamanca, ES", "Granada, ES", "Pamplona, ES", "Ibiza, ES",
  "Valladolid, ES", "Murcia, ES", "Tenerife, ES", "Burgos, ES",
  // Europa
  "Lisboa, PT", "Oporto, PT",
  "París, FR", "Berlín, DE", "Múnich, DE",
  "Amsterdam, NL", "Londres, GB", "Roma, IT", "Milán, IT",
  "Bruselas, BE", "Viena, AT", "Estocolmo, SE", "Oslo, NO",
  // Latam
  "Ciudad de México, MX", "Buenos Aires, AR",
  "Bogotá, CO", "Santiago, CL", "Lima, PE", "Medellín, CO",
]

/** Etiqueta y valor del backend; la misma lista que en el alta de producción. */
export const GENRES: { label: string; value: string }[] = [
  { label: "Rock",        value: "ROCK" },
  { label: "Indie",       value: "INDIE" },
  { label: "Pop",         value: "POP" },
  { label: "Electrónica", value: "ELECTRONIC" },
  { label: "Techno",      value: "TECHNO" },
  { label: "House",       value: "HOUSE" },
  { label: "Jazz",        value: "JAZZ" },
  { label: "Hip-Hop",     value: "HIP_HOP" },
  { label: "Metal",       value: "METAL" },
  { label: "Flamenco",    value: "FLAMENCO" },
  { label: "R&B",         value: "R_AND_B" },
  { label: "Punk",        value: "PUNK" },
  { label: "Trap",        value: "TRAP" },
  { label: "Reggaeton",   value: "REGGAETON" },
  { label: "Latin Jazz",  value: "LATIN_JAZZ" },
  { label: "Clásica",     value: "CLASSICAL" },
]

export const STATUS_OPTIONS = [
  { value: "available",   label: "Disponible",  hint: "Puede ser contratado ahora" },
  { value: "negotiating", label: "Negociando",  hint: "En conversaciones activas" },
  { value: "confirmed",   label: "Confirmado",  hint: "Fecha cerrada" },
  { value: "inactive",    label: "Inactivo",    hint: "Sin actividad reciente" },
]

export const TAG_SUGGESTIONS = [
  "directo potente", "rider sencillo", "bilingüe", "gran formato",
  "festival", "íntimo", "banda propia", "DJ set", "acústico",
  "experiencia", "versátil", "exclusividad",
]

const SPOTIFY_GENRE_MAP: [RegExp, string][] = [
  [/latin jazz/i,            "LATIN_JAZZ"],
  [/classical|cl[aá]sica/i,  "CLASSICAL"],
  [/flamenco/i,              "FLAMENCO"],
  [/reggaet[oó]n/i,          "REGGAETON"],
  [/hip.?hop|rap/i,          "HIP_HOP"],
  [/r&b|rhythm.?and.?blues/i,"R_AND_B"],
  [/trap/i,                  "TRAP"],
  [/metal/i,                 "METAL"],
  [/punk/i,                  "PUNK"],
  [/jazz/i,                  "JAZZ"],
  [/house/i,                 "HOUSE"],
  [/techno/i,                "TECHNO"],
  [/electr|edm|synth/i,      "ELECTRONIC"],
  [/indie/i,                 "INDIE"],
  [/pop/i,                   "POP"],
  [/rock/i,                  "ROCK"],
]

/** Traduce los géneros libres de Spotify a los de GresK. */
export function mapSpotifyGenres(spotifyGenres: string[]): string[] {
  const result = new Set<string>()
  for (const g of spotifyGenres) {
    for (const [re, val] of SPOTIFY_GENRE_MAP) {
      if (re.test(g)) { result.add(val); break }
    }
  }
  return Array.from(result)
}
