import { describe, expect, test } from "vitest"
import { formatPrice } from "./format"
import { photoUrl } from "./image"
import { dayHeading, formatDistance, hhmm, nightHeading, nightIndex, nightPhrase, nightShortLabel, nightStart, untilLabel } from "./night"
import { genreLabel, genreQueryWord, likesLabel, parseNightQuery, PLACEHOLDER_QUERIES } from "./night-query"

const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).getTime()

describe("la noche va de 06:00 a 06:00", () => {
  test("la madrugada es de la noche anterior", () => {
    expect(nightIndex(at(5, 1))).toBe(nightIndex(at(4, 22)))
    expect(nightIndex(at(5, 6))).toBe(nightIndex(at(4, 22)) + 1)
    expect(dayHeading(at(5, 1))).toBe("VIE 4 DIC")
    expect(nightStart(at(5, 1)).getTime()).toBe(at(4, 6))
    expect(nightStart(at(5, 12), 2).getTime()).toBe(at(7, 6))
  })

  test("cómo se nombra cada noche", () => {
    const saturday = new Date(at(5, 6))
    expect([0, 1, 4].map((n) => nightHeading(saturday, n))).toEqual(["Hoy · sáb 5 dic", "Mañana · sáb 5 dic", "sáb 5 dic"])
    expect([0, 1, 4].map((n) => nightPhrase(saturday, n))).toEqual(["hoy", "mañana", "el sábado"])
    expect([0, 1].map((n) => nightShortLabel(saturday, n))).toEqual(["Hoy", "Sáb"])
  })

  test("horas, esperas y distancias", () => {
    expect(hhmm(at(5, 9, 5))).toBe("09:05")
    expect([25, 180, 220, -10].map((min) => untilLabel(at(5, 0) + min * 60_000, at(5, 0)))).toEqual(["25 min", "3 h", "3 h 40", "0 min"])
    expect([formatDistance(347), formatDistance(1540)]).toEqual(["350 m", "1.5 km"])
  })
})

describe("buscador en lenguaje natural", () => {
  test("entiende género, cuándo, precio y cercanía a la vez", () => {
    expect(parseNightQuery("Conciertos de rock cerca de mí esta noche por menos de 20€")).toEqual({
      genre: "ROCK", when: "today", maxPrice: 20, near: true, text: "", tags: ["Cerca de ti", "Rock", "Esta noche", "≤ 20€"], understood: true,
    })
  })

  test("lo que no entiende queda como texto, sin las palabras de relleno", () => {
    expect(parseNightQuery("quiero ver a Rosalía mañana")).toMatchObject({ when: "tomorrow", text: "rosalia" })
    expect(parseNightQuery("Noche de Neón")).toMatchObject({ understood: false, text: "Noche de Neón", tags: [] })
    expect(parseNightQuery("   ")).toMatchObject({ understood: false, text: "" })
  })

  test("gratis y barato son precios", () => {
    expect(parseNightQuery("algo gratis")).toMatchObject({ maxPrice: 0, tags: ["Gratis"] })
    expect(parseNightQuery("jazz barato este finde")).toMatchObject({ genre: "JAZZ", when: "weekend", maxPrice: 15 })
  })

  test("todos los ejemplos que enseña se entienden enteros", () => {
    expect(PLACEHOLDER_QUERIES.map(parseNightQuery).every((q) => q.understood && q.text === "")).toBe(true)
  })

  test("nombres de género", () => {
    expect([genreLabel("ELECTRONIC"), genreLabel("K_POP")]).toEqual(["Electrónica", "K pop"])
    expect([likesLabel("INDIE"), likesLabel("CLASSICAL")]).toEqual(["te gusta el indie", "te gusta la clásica"])
    expect(parseNightQuery(genreQueryWord("HIP_HOP")).genre).toBe("HIP_HOP")
  })
})

test("precios", () => {
  expect([195, 12.5, 0, null].map(formatPrice)).toEqual(["195€", "12.50€", "0€", ""])
})

test("fotos: lo de Cloudinary se recorta y lo de fuera se deja igual", () => {
  const base = "https://res.cloudinary.com/dzfgoh6hu/image/upload"
  const clean = `${base}/c_fill,g_auto,q_auto,f_auto,w_900/events/covers/x`
  expect(photoUrl("/events/covers/x")).toBe(clean)
  expect(photoUrl(`${base}/w_300/r_max/events/covers/x`)).toBe(clean)
  expect(photoUrl("events/x", { w: 200, ar: "4:5" })).toBe(`${base}/c_fill,g_auto,q_auto,f_auto,w_200,ar_4:5/events/x`)
  expect(photoUrl("https://i.scdn.co/x")).toBe("https://i.scdn.co/x")
  expect(photoUrl(`${base}/otra/x`)).toBe(`${base}/otra/x`)
  expect(photoUrl(null)).toBeNull()
  expect(photoUrl("https://gresk.test/images/sin-foto.png")).toBeNull()
})
