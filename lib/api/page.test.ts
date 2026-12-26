import { expect, test } from "vitest"
import { allPages, totalPages } from "./page"

test("número de páginas a partir del total", () => {
  expect(totalPages({ total: 0, size: 20 })).toBe(1)
  expect(totalPages({ total: 20, size: 20 })).toBe(1)
  expect(totalPages({ total: 21, size: 20 })).toBe(2)
  expect(totalPages({ total: 3, size: 0 })).toBe(3)
})

test("allPages junta las páginas hasta llegar al total", async () => {
  const all = Array.from({ length: 250 }, (_, i) => i)
  const asked: number[] = []
  const items = await allPages(async (page, size) => {
    asked.push(page)
    return { content: all.slice(page * size, (page + 1) * size), page, size, total: all.length }
  })
  expect(items).toEqual(all)
  expect(asked).toEqual([0, 1, 2])
})

test("allPages no se queda pidiendo si el total no cuadra", async () => {
  expect(await allPages(async (page, size) => ({ content: [], page, size, total: 5 }))).toEqual([])
})
