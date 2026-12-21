import { test } from "node:test"
import assert from "node:assert/strict"
import { isValidDiscount, parseAmount, percentFromPrice, priceFromPercent, suggestedPrice, toInput } from "./discount.ts"

test("parseAmount acepta coma y punto y rechaza lo demás", () => {
  assert.equal(parseAmount("11,34"), 11.34)
  assert.equal(parseAmount(" 11.5 "), 11.5)
  assert.ok(Number.isNaN(parseAmount("")))
  assert.ok(Number.isNaN(parseAmount("12abc")))
  assert.ok(Number.isNaN(parseAmount("-3")))
})

test("precio y porcentaje se corresponden", () => {
  assert.equal(priceFromPercent(18, 37), 11.34)
  assert.equal(percentFromPrice(18, 11), 38.9)
  assert.equal(toInput(11.34), "11,34")
})

test("solo valen rebajas entre 0 y el precio original", () => {
  assert.ok(isValidDiscount(18, 17.99))
  assert.ok(!isValidDiscount(18, 18))
  assert.ok(!isValidDiscount(18, 0.001))
  assert.ok(!isValidDiscount(18, NaN))
})

test("la propuesta siempre es una rebaja válida", () => {
  assert.equal(suggestedPrice(18), 14)
  assert.ok(isValidDiscount(1, suggestedPrice(1)))
})
