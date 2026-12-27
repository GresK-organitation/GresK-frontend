import { expect, test } from "vitest"
import { ca } from "./ca"
import { es } from "./es"

/** Ruta de cada texto: `culture.items.0.tag`, etc. */
const paths = (value: unknown, at = ""): string[] =>
  typeof value === "object" && value ? Object.entries(value).flatMap(([key, v]) => paths(v, at ? `${at}.${key}` : key)) : [at]
const withoutOptions = (content: typeof es) => ({ ...content, survey: { ...content.survey, options: null } })

test("el catalán tiene los mismos textos que el castellano, listas incluidas", () => {
  expect(paths(withoutOptions(ca))).toEqual(paths(withoutOptions(es)))
})
