import { expect, test } from "vitest"
import { buildPoster, HEADLINERS, SUPPORT, type PosterShow } from "./poster"

// Fechas a mediodía local: caen siempre en la noche de ese día (la noche empieza a las 06:00).
const day = (d: number, hour = 21) => new Date(2026, 5, d, hour).getTime()
const A = { id: "a", name: "Aurora Negra" }
const B = { id: "b", name: "Bruma" }
const C = { id: "c", name: "Cobre" }
const D = { id: "d", name: "Dromedario" }

const show = (d: number, artists: PosterShow["artists"], extra: Partial<PosterShow> = {}): PosterShow => ({
  eventId: `e${d}`,
  ts: day(d),
  artists,
  ...extra,
})

test("sin historial devuelve un cartel vacío", () => {
  const p = buildPoster({ shows: [] })
  expect(p.empty).toBe(true)
  expect(p.headliners).toEqual([])
  expect(p.totals.nights).toBe(0)
})

test("ordena por veces visto y reparte cabezas, segunda línea y letra pequeña", () => {
  const extra = Array.from({ length: 12 }, (_, i) => ({ id: `x${i}`, name: `Extra ${String(i).padStart(2, "0")}` }))
  const p = buildPoster({
    shows: [show(1, [A, B]), show(2, [A, B]), show(3, [A]), show(4, [C]), show(1, extra, { eventId: "ex" })],
  })
  expect(p.headliners.map((a) => a.name)).toEqual(["Aurora Negra", "Bruma", "Cobre"])
  expect(p.headliners[0].count).toBe(3)
  expect(p.headliners.length).toBe(HEADLINERS)
  expect(p.support.length).toBe(SUPPORT)
  expect(p.totals.artists).toBe(15)
  expect(p.small.length).toBe(15 - HEADLINERS - SUPPORT)
})

test("desempata por valoración media y luego por fecha reciente", () => {
  const p = buildPoster({
    shows: [
      show(1, [A], { rating: 3 }),
      show(2, [B], { rating: 5 }),
      show(3, [C]),
      show(4, [D]),
    ],
  })
  expect(p.headliners.map((a) => a.name)).toEqual(["Bruma", "Aurora Negra", "Dromedario"])
  expect(p.headliners[0].avgRating).toBe(5)
  expect(p.support[0].name).toBe("Cobre")
  expect(p.support[0].avgRating).toBeNull()
})

test("un artista repetido dentro del mismo evento cuenta una vez", () => {
  const p = buildPoster({ shows: [show(1, [A, A, { id: "a", name: "Aurora Negra" }])] })
  expect(p.headliners[0].count).toBe(1)
})

test("evento y diario de la misma noche cuentan una sola vez", () => {
  const p = buildPoster({
    shows: [show(1, [A], { rating: 4 })],
    journal: [{ ts: day(1, 23), artistId: "a", artistName: "Aurora Negra" }],
  })
  expect(p.headliners[0].count).toBe(1)
  expect(p.headliners[0].avgRating).toBe(4)
  expect(p.totals.nights).toBe(1)
})

test("el diario suma conciertos fuera de GresK y se une por nombre sin acentos ni mayúsculas", () => {
  const p = buildPoster({
    shows: [show(1, [A])],
    journal: [
      { ts: day(10), artistName: "AURORA  negra" },
      { ts: day(11), artistName: "Solo Diario" },
      { ts: day(12), artistName: "solo diario" },
    ],
  })
  const aurora = p.headliners.find((a) => a.name === "Aurora Negra")
  expect(aurora?.count).toBe(2)
  const solo = p.headliners.find((a) => a.name === "Solo Diario")
  expect(solo?.count).toBe(2)
  expect(p.totals.artists).toBe(2)
})

test("ignora entradas del diario sin artista", () => {
  const p = buildPoster({ shows: [], journal: [{ ts: day(1), venue: "Sala X" }] })
  expect(p.empty).toBe(true)
  expect(p.totals.nights).toBe(1)
})

test("sello early solo si lo descubriste antes de verlo por primera vez", () => {
  const p = buildPoster({
    shows: [show(10, [A]), show(10, [B], { eventId: "eb" }), show(20, [C])],
    discoveries: [
      { artistId: "a", at: new Date(2026, 5, 5).toISOString() }, // antes de verlo
      { artistId: "b", at: new Date(2026, 5, 15).toISOString() }, // después
      { artistId: "zzz", at: new Date(2026, 5, 1).toISOString() }, // no visto
    ],
  })
  const by = (n: string) => [...p.headliners, ...p.support].find((a) => a.name === n)!
  expect([by("Aurora Negra").discovered, by("Aurora Negra").early]).toEqual([true, true])
  expect([by("Bruma").discovered, by("Bruma").early]).toEqual([true, false])
  expect([by("Cobre").discovered, by("Cobre").early]).toEqual([false, false])
  expect(p.totals.early).toBe(1)
  // La noche del 10 tiene descubrimiento (Aurora); la del 20 no.
  expect(p.nights.map((n) => n.discovery)).toEqual([true, false])
})

test("un concierto de madrugada pertenece a la noche anterior", () => {
  const p = buildPoster({
    shows: [
      { eventId: "e1", ts: new Date(2026, 5, 6, 22).getTime(), artists: [A] },
      { eventId: "e2", ts: new Date(2026, 5, 7, 1).getTime(), artists: [B] },
    ],
  })
  expect(p.totals.nights).toBe(1)
})

test("salas y ciudades: top por frecuencia, sin duplicar por mayúsculas", () => {
  const p = buildPoster({
    shows: [
      show(1, [A], { venue: "Sala Apolo", city: "Barcelona" }),
      show(2, [A], { venue: "sala apolo", city: "Barcelona" }),
      show(3, [B], { venue: "Razzmatazz", city: "Barcelona" }),
      show(4, [C], { venue: "La Riviera", city: "Madrid" }),
      show(5, [D], { venue: "Kapital", city: "Madrid" }),
    ],
  })
  expect(p.venues[0].count).toBe(2)
  expect(p.venues.length).toBe(3)
  expect(p.cities.map((c) => [c.name, c.count])).toEqual([["Barcelona", 3], ["Madrid", 2]])
  expect(p.totals.venues).toBe(5 - 1)
})

test("ignora lo posterior a `now`", () => {
  const p = buildPoster({ shows: [show(1, [A]), show(20, [B])], now: day(10) })
  expect(p.headliners.map((a) => a.name)).toEqual(["Aurora Negra"])
  expect(p.totals.nights).toBe(1)
})

test("pasa los géneros tal cual", () => {
  expect(buildPoster({ shows: [], genres: ["ROCK", "JAZZ"] }).genres).toEqual(["ROCK", "JAZZ"])
})
