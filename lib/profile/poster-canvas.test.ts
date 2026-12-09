import { test } from "node:test"
import assert from "node:assert/strict"
import { fitFontSize, initials, wrapWords } from "./poster-canvas.ts"

// 10 px por carácter y por cada 10 px de tamaño → ancho = chars * size
const measure = (t: string, size: number) => t.length * size

test("fitFontSize respeta el máximo cuando cabe", () => {
  assert.equal(fitFontSize(measure, "ABC", 1000, 100, 20), 100)
})

test("fitFontSize reduce hasta que cabe y no baja del mínimo", () => {
  const fitted = fitFontSize(measure, "ABCDEFGHIJ", 500, 100, 20)
  assert.ok(measure("ABCDEFGHIJ", fitted) <= 500)
  assert.ok(fitted >= 20)
  assert.equal(fitFontSize(measure, "A".repeat(100), 100, 100, 20), 20)
})

test("wrapWords reparte sin superar el ancho y no pierde palabras", () => {
  const words = ["UNO", "DOS", "TRES", "CUATRO", "CINCO"]
  const lines = wrapWords(measure, words, 120, 5)
  assert.deepEqual(lines.flat(), words)
  for (const l of lines) assert.ok(l.length === 1 || measure(l.join(" "), 5) <= 120)
})

test("wrapWords deja una palabra demasiado larga en su propia línea", () => {
  const lines = wrapWords(measure, ["A", "SUPERLARGUISIMA", "B"], 50, 5)
  assert.deepEqual(lines, [["A"], ["SUPERLARGUISIMA"], ["B"]])
})

test("wrapWords con lista vacía devuelve cero líneas", () => {
  assert.deepEqual(wrapWords(measure, [], 100, 5), [])
})

test("initials usa hasta dos palabras y tolera vacío", () => {
  assert.equal(initials("claude verify"), "CV")
  assert.equal(initials("Ana"), "A")
  assert.equal(initials("  "), "?")
})
