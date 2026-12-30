import { expect, test, vi } from "vitest"
import type { PromoterArtist } from "@/lib/api/types/artist"
import { buildArtistsCsv, downloadCsv } from "./artist-csv"
import { FEE_BUCKETS, feeRangeOf, formatEuros, missingFields, originCity, parseFeeRange, parseFollowers, shortDate } from "./artist-filters"

const artist = (extra: Partial<PromoterArtist> = {}): PromoterArtist => ({
  id: "a", name: "Aurora", imageUrl: "", genres: ["Rock", "Indie"], origin: "Vic, ES", bio: "", status: "available", fee: "800–1.200€",
  eventsPlayed: 0, avgRating: 0, followers: "12.4K", contact: "a@b.es", tags: [], createdAt: "", spotifyLinked: false, feeMin: null, feeMax: null,
  pendingDocAlerts: 0, openContracts: 0, ...extra,
})

test("lee cachés escritos a mano", () => {
  expect(parseFeeRange("800–1.200€")).toEqual({ min: 800, max: 1200 })
  expect(parseFeeRange("desde 1.500,50 €")).toEqual({ min: 1500.5, max: 1500.5 })
  expect(parseFeeRange("a convenir")).toBeNull()
})

test("el caché numérico del backend manda sobre el texto", () => {
  expect(feeRangeOf(artist({ feeMin: 500 }))).toEqual({ min: 500, max: 500 })
  expect(feeRangeOf(artist())).toEqual({ min: 800, max: 1200 })
  expect(feeRangeOf(artist({ fee: "" }))).toBeNull()
})

test("tramos de caché", () => {
  const matching = (min: number, max: number) => FEE_BUCKETS.filter((b) => b.test({ min, max })).map((b) => b.id)
  expect(matching(800, 6000)).toEqual(["any", "lte1000", "lte2500", "lte5000", "gt5000"])
  expect(matching(3000, 3000)).toEqual(["any", "lte5000"])
})

test("seguidores", () => {
  expect(["12.4K", "1,2M", "3.500", "850", "muchos"].map(parseFollowers)).toEqual([12400, 1200000, 3500, 850, 0])
})

test("lo que falta en la ficha para poder contratar", () => {
  expect(missingFields(artist({ fee: "", bio: " " }))).toEqual(["caché", "foto", "redes", "biografía"])
  expect(missingFields(artist({ imageUrl: "x", bio: "Banda", socialInstagram: "@a" }))).toEqual([])
})

test("textos de ciudad, fecha e importe", () => {
  vi.setSystemTime(new Date(2027, 0, 1))
  expect(originCity("Barcelona, ES")).toBe("Barcelona")
  expect([shortDate("2027-11-15T20:00:00Z"), shortDate("2028-11-15T20:00:00Z"), shortDate("nada")]).toEqual(["15 nov", "15 nov 2028", ""])
  expect(formatEuros(5000.4)).toBe("5.000€")
  vi.useRealTimers()
})

test("el CSV abre bien en Excel y no ejecuta fórmulas", () => {
  const nextGig = { kind: "EVENT" as const, refId: "e", title: "Noche; larga", city: "Vic", date: "2027-01-02T20:00:00Z" }
  const [header, row] = buildArtistsCsv([artist({ name: "=SUMA(A1)", bio: "", nextGig, eventsPlayed: 2, avgRating: 4.25 })]).split("\r\n")
  expect(header.split(";")).toHaveLength(15)
  expect(row).toBe(`'=SUMA(A1);Disponible;Vic, ES;Rock, Indie;800–1.200€;;;"2027-01-02 · Noche; larga (Vic)";12.4K;2;${(4.25).toFixed(1)};a@b.es;;;`)
  expect(buildArtistsCsv([artist({ name: 'La "Banda"' })])).toContain('"La ""Banda""";')
})

test("descargar el CSV crea y libera un enlace", () => {
  URL.createObjectURL = vi.fn(() => "blob:csv")
  URL.revokeObjectURL = vi.fn()
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
  downloadCsv("artistas.csv", "a;b")
  expect(click).toHaveBeenCalledOnce()
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:csv")
})
