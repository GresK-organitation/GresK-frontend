import { test } from "node:test"
import assert from "node:assert/strict"
import { agreement, comparison, countdown, hasEnded, saleState, sortReviews, summarize } from "./sheet.ts"

const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime()
const iso = (d: number, h: number) => new Date(at(d, h)).toISOString()
const event = (status: string, eventDate: string | null = iso(20, 21), availableCapacity = 10) => ({ status, eventDate, availableCapacity })

test("la ficha de terminado llega 8 h después de empezar o al cerrarse", () => {
  assert.equal(hasEnded(event("PUBLISHED"), at(20, 23)), false)
  assert.equal(hasEnded(event("PUBLISHED"), at(21, 6)), true)
  assert.equal(hasEnded(event("FINISHED"), at(1, 0)), true)
  assert.equal(hasEnded(event("CANCELLED"), at(25, 0)), false)
  assert.equal(hasEnded(event("PUBLISHED", null), at(25, 0)), false)
})

test("estado de la venta", () => {
  const before = at(20, 20)
  assert.equal(saleState(event("PUBLISHED"), false, before), "onSale")
  assert.equal(saleState(event("SOLD_OUT"), true, before), "hasTicket")
  assert.equal(saleState(event("CANCELLED"), true, before), "cancelled")
  assert.equal(saleState(event("PUBLISHED", null, 0), false, before), "soldOut")
  assert.equal(saleState(event("DRAFT"), false, before), "notYet")
})

test("la venta se cierra a la hora de inicio", () => {
  assert.equal(saleState(event("PUBLISHED"), false, at(20, 21)), "started")
  assert.equal(saleState(event("PUBLISHED"), true, at(20, 22)), "hasTicket")
  assert.equal(saleState(event("CANCELLED"), false, at(20, 22)), "cancelled")
  assert.equal(saleState(event("DRAFT"), false, at(20, 22)), "notYet")
})

test("cuenta atrás por días naturales", () => {
  assert.equal(countdown(iso(20, 1), at(19, 23)), "Es mañana")
  assert.equal(countdown(iso(20, 21), at(20, 9)), "Es hoy")
  assert.equal(countdown(iso(20, 21), at(5, 23)), "Faltan 15 días")
  assert.equal(countdown(iso(20, 21), at(20, 22)), "En curso")
})

const review = (note: number, verified = true) => ({
  overallRating: note, artistRating: note, soundRating: 5, ambienceRating: note, venueRating: 4, setlistRating: note,
  attendanceVerification: verified ? "TICKET_VERIFIED" : "UNVERIFIED",
})

test("la nota solo cuenta verificadas, salvo que no haya ninguna", () => {
  const s = summarize([review(5), review(4), review(1, false)])!
  assert.equal(s.count, 2)
  assert.equal(s.average, 4.5)
  assert.equal(s.categories.soundRating, 5)
  assert.deepEqual(s.spread.map((x) => x.count), [1, 1, 0, 0, 0])
  assert.equal(summarize([review(2, false)])!.average, 2)
  assert.equal(summarize([]), null)
})

test("frase que compara tu nota", () => {
  assert.equal(comparison(4, 4.5), "Medio punto por debajo del resto.")
  assert.equal(comparison(5, 4.9), "Igual que el resto.")
  assert.equal(comparison(5, 4.0), "Un punto por encima del resto.")
  assert.equal(comparison(1, 4.2), "3 puntos por debajo del resto.")
})

test("en qué coincides con el resto", () => {
  const all = (n: number) => ({ artistRating: n, soundRating: n, ambienceRating: n, venueRating: n, setlistRating: n })
  assert.equal(agreement({ ...all(5), venueRating: 4 }, all(4)), "Coincidís en la sala.")
  assert.equal(agreement({ ...all(5), venueRating: 4, soundRating: 4 }, all(4)), "Coincidís en el sonido y la sala.")
  assert.equal(agreement(all(5), all(1)), null)
  assert.equal(agreement(all(5), all(5)), null)
})

test("primero quien sigues, luego votos", () => {
  const r = (authorId: string, likeCount: number) => ({ authorId, likeCount, createdAt: "2026-10-17" })
  assert.deepEqual(sortReviews([r("a", 9), r("b", 1), r("c", 20)], new Set(["b"])).map((x) => x.authorId), ["b", "c", "a"])
})
