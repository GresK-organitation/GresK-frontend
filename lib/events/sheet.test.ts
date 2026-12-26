import { expect, test } from "vitest"
import { agreement, comparison, countdown, decimal, hasEnded, localTime, longDate, saleState, sortReviews, summarize } from "./sheet"

const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime()
const iso = (d: number, h: number) => new Date(at(d, h)).toISOString()
const event = (status: string, eventDate: string | null = iso(20, 21), availableCapacity = 10) => ({ status, eventDate, availableCapacity })

test("la ficha de terminado llega 8 h después de empezar o al cerrarse", () => {
  expect(hasEnded(event("PUBLISHED"), at(20, 23))).toBe(false)
  expect(hasEnded(event("PUBLISHED"), at(21, 6))).toBe(true)
  expect(hasEnded(event("FINISHED"), at(1, 0))).toBe(true)
  expect(hasEnded(event("CANCELLED"), at(25, 0))).toBe(false)
  expect(hasEnded(event("PUBLISHED", null), at(25, 0))).toBe(false)
})

test("estado de la venta", () => {
  const before = at(20, 20)
  expect(saleState(event("PUBLISHED"), false, before)).toBe("onSale")
  expect(saleState(event("SOLD_OUT"), true, before)).toBe("hasTicket")
  expect(saleState(event("CANCELLED"), true, before)).toBe("cancelled")
  expect(saleState(event("PUBLISHED", null, 0), false, before)).toBe("soldOut")
  expect(saleState(event("DRAFT"), false, before)).toBe("notYet")
})

test("la venta se cierra a la hora de inicio", () => {
  expect(saleState(event("PUBLISHED"), false, at(20, 21))).toBe("started")
  expect(saleState(event("PUBLISHED"), true, at(20, 22))).toBe("hasTicket")
  expect(saleState(event("CANCELLED"), false, at(20, 22))).toBe("cancelled")
  expect(saleState(event("DRAFT"), false, at(20, 22))).toBe("notYet")
})

test("cuenta atrás por días naturales", () => {
  expect(countdown(iso(20, 1), at(19, 23))).toBe("Es mañana")
  expect(countdown(iso(20, 21), at(20, 9))).toBe("Es hoy")
  expect(countdown(iso(20, 21), at(5, 23))).toBe("Faltan 15 días")
  expect(countdown(iso(20, 21), at(20, 22))).toBe("En curso")
})

const review = (note: number, verified = true) => ({
  overallRating: note, artistRating: note, soundRating: 5, ambienceRating: note, venueRating: 4, setlistRating: note,
  attendanceVerification: verified ? "TICKET_VERIFIED" : "UNVERIFIED",
})

test("la nota solo cuenta verificadas, salvo que no haya ninguna", () => {
  const s = summarize([review(5), review(4), review(1, false)])!
  expect(s.count).toBe(2)
  expect(s.average).toBe(4.5)
  expect(s.categories.soundRating).toBe(5)
  expect(s.spread.map((x) => x.count)).toEqual([1, 1, 0, 0, 0])
  expect(summarize([review(2, false)])!.average).toBe(2)
  expect(summarize([])).toBeNull()
})

test("frase que compara tu nota", () => {
  expect(comparison(4, 4.5)).toBe("Medio punto por debajo del resto.")
  expect(comparison(5, 4.9)).toBe("Igual que el resto.")
  expect(comparison(5, 4.0)).toBe("Un punto por encima del resto.")
  expect(comparison(1, 4.2)).toBe("3 puntos por debajo del resto.")
})

test("en qué coincides con el resto", () => {
  const all = (n: number) => ({ artistRating: n, soundRating: n, ambienceRating: n, venueRating: n, setlistRating: n })
  expect(agreement({ ...all(5), venueRating: 4 }, all(4))).toBe("Coincidís en la sala.")
  expect(agreement({ ...all(5), venueRating: 4, soundRating: 4 }, all(4))).toBe("Coincidís en el sonido y la sala.")
  expect(agreement(all(5), all(1))).toBeNull()
  expect(agreement(all(5), all(5))).toBeNull()
})

test("primero quien sigues, luego votos", () => {
  const r = (authorId: string, likeCount: number) => ({ authorId, likeCount, createdAt: "2026-10-17" })
  expect(sortReviews([r("a", 9), r("b", 1), r("c", 20)], new Set(["b"])).map((x) => x.authorId)).toEqual(["b", "c", "a"])
})

test("fecha y hora de la ficha: el año solo si no es el actual", () => {
  expect(longDate(iso(31, 21), at(1, 0))).toBe("Jueves 31 de diciembre")
  expect(longDate(iso(31, 21), new Date(2027, 5, 1).getTime())).toBe("Jueves 31 de diciembre de 2026")
  expect(localTime(iso(31, 21))).toBe("21:00")
  expect(decimal(4.5)).toBe("4,5")
})
