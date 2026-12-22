import assert from "node:assert/strict"
import { test } from "node:test"
import { allPages, totalPages } from "./page.ts"

test("número de páginas a partir del total", () => {
  assert.equal(totalPages({ total: 0, size: 20 }), 1)
  assert.equal(totalPages({ total: 20, size: 20 }), 1)
  assert.equal(totalPages({ total: 21, size: 20 }), 2)
  assert.equal(totalPages({ total: 3, size: 0 }), 3)
})

test("allPages junta las páginas hasta llegar al total", async () => {
  const all = Array.from({ length: 250 }, (_, i) => i)
  const asked: number[] = []
  const items = await allPages(async (page, size) => {
    asked.push(page)
    return { content: all.slice(page * size, (page + 1) * size), page, size, total: all.length }
  })
  assert.deepEqual(items, all)
  assert.deepEqual(asked, [0, 1, 2])
})

test("allPages no se queda pidiendo si el total no cuadra", async () => {
  assert.deepEqual(await allPages(async (page, size) => ({ content: [], page, size, total: 5 })), [])
})
