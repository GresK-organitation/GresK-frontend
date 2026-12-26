import { describe, expect, test } from "vitest"
import type { ArtistDiscoveryDetailResponse, DiscoveryArtistSummaryResponse, SizeTier } from "@/lib/api/types/discovery"
import { artistBlurb, artistReason, shortDate } from "./artist-blurb"
import { levelOfTier } from "./depth"

const artist = (extra = {}) => ({ sizeTier: "GROWING", greskDemandCount: 0, hasUpcomingEvents: false, ...extra }) as DiscoveryArtistSummaryResponse
const detail = (extra = {}) => ({ nextEvent: null, pastEvents: [], bio: null, ...extra }) as unknown as ArtistDiscoveryDetailResponse

test("motivo de la recomendación", () => {
  const reasons = [{ greskDemandCount: 1 }, { sizeTier: "MICRO" }, { sizeTier: "EMERGING" }, {}].map((x) => artistReason(artist(x)))
  expect(reasons).toEqual(["LA COMUNIDAD LO PIDE", "DESCUBRIMIENTO", "EMERGENTE", "NUEVO EN GRESK"])
})

describe("frase de resumen, de lo más concreto a lo menos", () => {
  const eventDate = "2027-01-15T20:00:00Z"

  test("el próximo concierto, con ficha o sin ella", () => {
    expect(artistBlurb(artist(), detail({ nextEvent: { eventDate, venue: "Apolo", city: "Barcelona" } }))).toBe("Toca el 15 ENE en Apolo (Barcelona).")
    const upcoming = { hasUpcomingEvents: true, nextEventDate: eventDate }
    expect(artistBlurb(artist({ ...upcoming, nextEventCity: "Vic" }), null)).toBe("Próximo concierto en Vic el 15 ENE.")
    expect(artistBlurb(artist(upcoming), null)).toBe("Próximo concierto el 15 ENE.")
  })

  test("si no toca, la última nota, la demanda o su biografía", () => {
    const past = { avgOverallRating: 4.25, reviewCount: 1, venue: "Apolo" }
    expect(artistBlurb(artist(), detail({ pastEvents: [{ avgOverallRating: null }, past] }))).toBe("Su último concierto valorado: 4.3★ de 1 reseña en Apolo.")
    expect(artistBlurb(artist({ greskDemandCount: 2 }), null)).toBe("2 personas quieren verle en directo.")
    expect(artistBlurb(artist(), detail({ bio: "Banda de Vic. Tocan rock." }))).toBe("Banda de Vic.")
    expect(artistBlurb(artist(), detail({ bio: "a".repeat(200) }))).toHaveLength(118)
    expect(artistBlurb(artist(), null)).toMatch(/Aún sin conciertos/)
  })
})

test("una fecha ilegible no se enseña", () => expect(shortDate("nada")).toBe(""))

test("profundidad: cuanto más pequeño, más hondo", () => {
  expect(["ESTABLISHED", "GROWING", "EMERGING", "MICRO", "OTRO"].map((t) => levelOfTier(t as SizeTier))).toEqual([0, 1, 2, 3, 3])
})
