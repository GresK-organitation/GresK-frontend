import { expect, test, vi } from "vitest"
import { buildPoster } from "./poster"
import { drawPoster, fitFontSize, initials, loadAvatar, POSTER_H, POSTER_W, posterToBlob, resolveFonts, wrapWords } from "./poster-canvas"

// 10 px por carácter y por cada 10 px de tamaño → ancho = chars * size
const measure = (t: string, size: number) => t.length * size

test("fitFontSize respeta el máximo cuando cabe", () => {
  expect(fitFontSize(measure, "ABC", 1000, 100, 20)).toBe(100)
})

test("fitFontSize reduce hasta que cabe y no baja del mínimo", () => {
  const fitted = fitFontSize(measure, "ABCDEFGHIJ", 500, 100, 20)
  expect(measure("ABCDEFGHIJ", fitted) <= 500).toBe(true)
  expect(fitted >= 20).toBe(true)
  expect(fitFontSize(measure, "A".repeat(100), 100, 100, 20)).toBe(20)
})

test("wrapWords reparte sin superar el ancho y no pierde palabras", () => {
  const words = ["UNO", "DOS", "TRES", "CUATRO", "CINCO"]
  const lines = wrapWords(measure, words, 120, 5)
  expect(lines.flat()).toEqual(words)
  for (const l of lines) expect(l.length === 1 || measure(l.join(" "), 5) <= 120).toBe(true)
})

test("wrapWords deja una palabra demasiado larga en su propia línea", () => {
  const lines = wrapWords(measure, ["A", "SUPERLARGUISIMA", "B"], 50, 5)
  expect(lines).toEqual([["A"], ["SUPERLARGUISIMA"], ["B"]])
})

test("wrapWords con lista vacía devuelve cero líneas", () => {
  expect(wrapWords(measure, [], 100, 5)).toEqual([])
})

test("initials usa hasta dos palabras y tolera vacío", () => {
  expect(initials("claude verify")).toBe("CV")
  expect(initials("Ana")).toBe("A")
  expect(initials("  ")).toBe("?")
})

/** jsdom no pinta: este lienzo apunta lo que se escribe y dónde. */
function fakeCanvas() {
  const texts: { text: string; y: number }[] = []
  const ctx = {
    font: "",
    fillText: (text: string, _x: number, y: number) => texts.push({ text, y }),
    fillRect: vi.fn(), strokeRect: vi.fn(), drawImage: vi.fn(), putImageData: vi.fn(),
    getImageData: () => ({ data: new Uint8ClampedArray([255, 0, 0, 255]) }),
    measureText(text: string) {
      return { width: text.length * Number(/(\d+(\.\d+)?)px/.exec(this.font)![1]) * 0.6 }
    },
  }
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as never)
  return { canvas: document.createElement("canvas"), ctx, texts }
}

const meta = { name: "Ana Belén Ruiz de la Torre", tier: "HABITUAL", year: 2026, eventsCount: 12, avgRating: 4.25, points: 300, nextTierPoints: 500, avatar: null }
const fonts = { sans: "sans", mono: "mono" }

test("el cartel lleva sus datos y nada se sale del lienzo, por muchos artistas que haya", () => {
  const { canvas, texts } = fakeCanvas()
  const shows = Array.from({ length: 60 }, (_, i) => ({
    eventId: `e${i}`, ts: new Date(2026, 1, 1 + i, 21).getTime(), artists: [{ id: `${i % 40}`, name: `Artista número ${i % 40}` }],
  }))
  const discoveries = [{ artistId: "19", at: "2026-01-01" }, { artistId: "18", at: "2026-12-01" }]
  drawPoster(canvas, buildPoster({ shows, discoveries, genres: ["Rock", "Jazz"] }), meta, fonts)

  expect([canvas.width, canvas.height]).toEqual([POSTER_W, POSTER_H])
  const written = texts.map((t) => t.text)
  expect(written).toEqual(expect.arrayContaining(["// CARTEL · 2026", "[ HABITUAL ]", "AB", "12", "4.3★", "300 / 500 PTS", "ROCK  /  JAZZ", "GresK"]))
  expect(written.some((t) => t.includes("LO VISTE ANTES"))).toBe(true)
  expect(Math.max(...texts.map((t) => t.y))).toBeLessThan(POSTER_H)
})

test("sin historial ni nota también se pinta, con la foto en grises si la hay", () => {
  const { canvas, ctx, texts } = fakeCanvas()
  const avatar = Object.defineProperties(new Image(), { naturalWidth: { value: 10 }, naturalHeight: { value: 20 } })
  drawPoster(canvas, buildPoster({ shows: [] }), { ...meta, avgRating: 0, nextTierPoints: 0, avatar }, fonts)
  expect(texts.map((t) => t.text)).toContain("—")
  const [painted] = ctx.putImageData.mock.calls[0]
  expect(painted.data[0]).toBe(painted.data[1])
})

test("una foto que no carga deja paso a las iniciales", async () => {
  expect(await loadAvatar(null)).toBeNull()
  for (const [event, loaded] of [["onload", true], ["onerror", false]] as const) {
    vi.stubGlobal("Image", class { set src(_: string) { queueMicrotask(() => (this as unknown as Record<string, () => void>)[event]()) } })
    expect((await loadAvatar("https://x/y.png")) !== null).toBe(loaded)
  }
})

test("exportar el PNG", async () => {
  const canvas = document.createElement("canvas")
  canvas.toBlob = (done) => done(new Blob(["png"]))
  expect(await posterToBlob(canvas)).toBeInstanceOf(Blob)
  canvas.toBlob = (done) => done(null)
  await expect(posterToBlob(canvas)).rejects.toThrow("No se pudo generar la imagen")
  expect(resolveFonts()).toEqual({ sans: expect.any(String), mono: expect.any(String) })
})
