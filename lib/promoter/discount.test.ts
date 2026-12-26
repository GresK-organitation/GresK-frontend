import { expect, test } from "vitest"
import { isValidDiscount, parseAmount, percentFromPrice, priceFromPercent, suggestedPrice, toInput } from "./discount"

test("parseAmount acepta coma y punto y rechaza lo demás", () => {
  expect(parseAmount("11,34")).toBe(11.34)
  expect(parseAmount(" 11.5 ")).toBe(11.5)
  expect(Number.isNaN(parseAmount(""))).toBe(true)
  expect(Number.isNaN(parseAmount("12abc"))).toBe(true)
  expect(Number.isNaN(parseAmount("-3"))).toBe(true)
})

test("precio y porcentaje se corresponden", () => {
  expect(priceFromPercent(18, 37)).toBe(11.34)
  expect(percentFromPrice(18, 11)).toBe(38.9)
  expect(toInput(11.34)).toBe("11,34")
})

test("solo valen rebajas entre 0 y el precio original", () => {
  expect(isValidDiscount(18, 17.99)).toBe(true)
  expect(isValidDiscount(18, 18)).toBe(false)
  expect(isValidDiscount(18, 0.001)).toBe(false)
  expect(isValidDiscount(18, NaN)).toBe(false)
})

test("la propuesta siempre es una rebaja válida", () => {
  expect(suggestedPrice(18)).toBe(14)
  expect(isValidDiscount(1, suggestedPrice(1))).toBe(true)
})
